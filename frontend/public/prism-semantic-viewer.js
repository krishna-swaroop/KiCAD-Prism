function Lr(t){return t?JSON.stringify([t.baseColor||null,t.metallic??0,t.roughness??1,t.emissive||null,t.alphaMode||"OPAQUE",t.alphaCutoff??.5,!!t.doubleSided]):""}function Qs(t,e=()=>""){let s=new Map;for(let r of t){let a=`${e(r)}:${Lr(r.material)}`;s.has(a)||s.set(a,[]),s.get(a).push(r)}return[...s.values()].map(r=>{let n=r.reduce((b,d)=>b+d.position.length/3,0),a=r.reduce((b,d)=>b+d.indices.length,0),i=new Float32Array(n*3),o=new Float32Array(n*3),c=new Uint32Array(n),l=new Uint32Array(n),f=new Uint32Array(a),u=0,h=0,y=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let b of r){let d=b.position.length/3;i.set(b.position,u*3),o.set(b.normal,u*3),c.set(b.netId,u),l.set(b.objectFeatureId,u);for(let g=0;g<b.indices.length;g+=1)f[h+g]=Number(b.indices[g])+u;b.bounds&&(y[0]=Math.min(y[0],b.bounds[0]),y[1]=Math.min(y[1],b.bounds[1]),y[2]=Math.min(y[2],b.bounds[2]),y[3]=Math.max(y[3],b.bounds[3]),y[4]=Math.max(y[4],b.bounds[4]),y[5]=Math.max(y[5],b.bounds[5])),u+=d,h+=b.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:f,material:r[0].material,groupKey:e(r[0]),bounds:Number.isFinite(y[0])?y:null}})}function Zs(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function jr(t){let e=t?.min||[0,0,0],s=t?.max||[.08,.0016,.05];return[e[0],-s[2],e[1],s[0],-e[2],s[1]]}function er(t){let e=t.filter(s=>Array.isArray(s)&&s.length===6);return e.length?e.reduce((s,r)=>[Math.min(s[0],r[0]),Math.min(s[1],r[1]),Math.min(s[2],r[2]),Math.max(s[3],r[3]),Math.max(s[4],r[4]),Math.max(s[5],r[5])],[...e[0]]):null}function _d(t){let e=t.replace("#","");return[0,2,4].map(s=>parseInt(e.slice(s,s+2),16)/255)}var Uy="#c83434",Dy="#4d7fc4",ea=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function _o(t,e=0){if(t==="F.Cu")return Uy;if(t==="B.Cu")return Dy;let s=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],r=s?Number(s)-1:e;return ea[(r%ea.length+ea.length)%ea.length]}function Rd(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[..._d(t.color),1];let s=String(t?.name||""),r=Math.max(0,e.findIndex(n=>n.name===s)-1);return[..._d(_o(s,r)),1]}var Fr=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function Cd(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?Fr.silver:/osp|bare|none/.test(e)?Fr.copper:Fr.gold}function Nd(t,e){let s=String(t?.name||"");return!!s&&(s===e[0]?.name||s===e[e.length-1]?.name)}var Od="prism.viewer_3d.analytic.a0",Co={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},zy="#2f6b4f",Gy={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},Ky={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},Vy={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function Hy(t,e){let s=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(s)?s:Gy[s.toLowerCase()]||(e==="back"?Co["B.Mask"]:Co["F.Mask"])}function qy(t,e=null){let s=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),r=c=>Number(c.thickness_nm||0)/1e6,a=s.reduce((c,l)=>c+r(l),0)/2,i=0,o=[];for(let c of s){let l=Ky[c.role],f=r(c),u=a-f/2;if(a-=f,!l)continue;let h=String(c.kicad_layer||c.key),y=Co[h];l==="copper"&&(y=_o(h,h==="F.Cu"||h==="B.Cu"?0:i++)),l==="soldermask"&&(y=Hy(e,c.side==="back"?"back":"front")),l==="dielectric"&&(y=c.color||zy),o.push({id:o.length+1,uid:`layer_${c.key}`,name:h,role:l,z_mm:+u.toFixed(6)||0,thickness_mm:+f.toFixed(6),material:c.material_name||Vy[l],color:y||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function Wy(t){let e=t?.chunks||[],s=e.filter(n=>String(n.slice_key||"").startsWith("dielectric")),r=null;for(let n of s.length?s:e){let a=n.bounds;if(!a)continue;let i=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(o=>Number(o)/1e6);r=r?[Math.min(r[0],i[0]),Math.min(r[1],i[1]),Math.max(r[2],i[2]),Math.max(r[3],i[3])]:i}return r}var Xy=1,Pd=1073741824;function $y(t,e){let s=t?.body_bounds,r=t?.affine;if(!s||!r)return null;let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let[h,y]of[[s.min_x_nm,s.min_y_nm],[s.max_x_nm,s.min_y_nm],[s.min_x_nm,s.max_y_nm],[s.max_x_nm,s.max_y_nm]]){let b=(r.m11*h+r.m12*y+Number(r.tx_nm))/1e6,d=(r.m21*h+r.m22*y+Number(r.ty_nm))/1e6;[n,a,i,o]=[Math.min(n,b),Math.min(a,d),Math.max(i,b),Math.max(o,d)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[f,u]=t.side==="back"?[-l-c,-l]:[l,l+c];return[n,a,f,i,o,u]}function ta(t,e=null){let s=qy(t,e),r=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&r.push({id:r.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let n=Number(t?.stack?.board_thickness_nm||0)/1e6,a=(t?.components||[]).map((c,l)=>({id:l+1,featureId:Xy+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:$y(c,n)})),i=Wy(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-n/2e3,i[1]/1e3],max:[i[2]/1e3,n/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-n/2,layers:s,copperLayerIds:s.filter(c=>c.role==="copper").map(c=>c.id),nets:r,objectFeatures:[],components:a,tiles:[],barrels:[]}}var Ro={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},Yy=[.62,.63,.65,1],Jy=[.9,.9,.88,1],Qy=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function Bd(t){let e=String(t||"").trim().toLowerCase(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(s){let r=[0,2,4].map(a=>parseInt(s[1].slice(a,a+2),16)),n=s[2]?parseInt(s[2],16)/255:Ro.green[3];return[...r.map(a=>+Qy(a).toFixed(4)),+n.toFixed(4)]}return[...Ro[e]||Ro.green]}function Fd(t){let e=t?.maskColors?.front||"";return{soldermask:{front:Bd(e),back:Bd(t?.maskColors?.back||e)},paste:[...Yy],silkscreen:[...Jy]}}var Ld=`:host,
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
`;var e0={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function X(t){return String(t??"").replace(/[&<>"']/g,e=>e0[e])}var t0=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,s0="prism-bundle-cache-a0";var Ur="manifest.json",r0="prism.bundle_cache_manifest.a0",n0="prism-asset-cache",a0=600*1e3,zd=720*60*60*1e3,Gd=2*1024*1024*1024;function No(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let s=t0.exec(e.pathname);if(!s)return null;let[,r,n,a,i]=s.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${r}/${n}/${a}/${i}${o?`?viewer=${o}`:""}`}function sa(t){return`a_${encodeURIComponent(t)}`}function jd(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function i0(t,e,{maxAgeMs:s=zd,maxBytes:r=Gd}={}){let n=new Set,a=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=s?a.push([o,c]):n.add(o);a.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of a)i+=Number(c.bytes||0),i>r&&n.add(o);return[...n]}function Ud(t,e,s){let r=Number(t?.[e]||0);return r>0&&Number(s?.lastUsed||0)<=r}function Dd(t={},e={},s={}){let r={};for(let[n,a]of Object.entries(e))Ud(s,n,a)||(r[n]=a);for(let[n,a]of Object.entries(t))Ud(s,n,a)||Number(a?.lastUsed||0)>=Number(r[n]?.lastUsed||0)&&(r[n]=a);return r}function o0(t,e,s,r=a0){return t.filter(n=>!e.has(n.name)&&!(s-Number(n.lastModified||0)<=r)).map(n=>n.name)}var ra=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=zd,maxBytes:s=Gd}={}){this.maxAgeMs=e,this.maxBytes=s,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let r=await(await e.getDirectory()).getDirectoryHandle(s0,{create:!0});if(typeof(await r.getFileHandle(Ur,{create:!0})).createWritable!="function")return null;this.directory=r,this.entries=await this.#r();let a=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(a,{timeout:5e3}):setTimeout(a,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),r}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:s=!0,signal:r}={}){let n=No(e);if(await this.ready,n&&this.directory){let c=await this.read(n);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let a=await fetch(e,{cache:"default",signal:r});if(!a.ok)throw new Error(`Failed to load ${e}: ${a.status}`);let i=await a.arrayBuffer(),o=Number(a.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,s&&n&&this.directory&&(!o||o===i.byteLength)&&this.write(n,i),i}async fetchJson(e,s={}){let r=await this.fetchBytes(e,s);return JSON.parse(new TextDecoder().decode(r))}async peekJson(e){let s=No(e);if(await this.ready,!s||!this.directory)return null;let r=await this.read(s);return r?(this.stats.hits+=1,this.stats.cachedBytes+=r.byteLength,JSON.parse(new TextDecoder().decode(r))):null}async store(e,s){let r=No(e);await this.ready,r&&this.directory&&await this.write(r,s)}async read(e){let s=this.entries[e];if(!s)return null;try{let r=await(await this.directory.getFileHandle(sa(e))).getFile();return r.size!==s.bytes?null:(s.lastUsed=Date.now(),this.scheduleFlush(),await r.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,s){let r=s instanceof ArrayBuffer?s.slice(0):s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength);try{let a=await(await this.directory.getFileHandle(sa(e),{create:!0})).createWritable();await a.write(r),await a.close(),this.entries[e]={bytes:r.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,s){this.directory&&(this.entries[e]={bytes:s,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let s=[];try{await this.#e(async()=>{this.entries=Dd(this.entries,await this.#r(),this.removed),s=i0(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of s)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(sa(i)).catch(()=>{});let r=new Set(Object.keys(this.entries).map(sa)),n=[];for await(let i of this.directory.keys()){if(i===Ur||r.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);n.push({name:i,lastModified:o?.lastModified||0})}let a=o0(n,r,e);for(let i of a){let o=jd(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(s.length||a.length)&&await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}return s}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),s=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let r of[...s,...Object.keys(await this.#r())])this.removed[r]=e;for await(let r of this.directory.keys()){if(r===Ur)continue;let n=jd(r);n&&(this.removed[n]=e),await this.directory.removeEntry(r).catch(()=>{})}await this.#n({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((s,r)=>s+Number(r.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let s=globalThis.navigator?.locks;return typeof s?.request!="function"?e():s.request(n0,e)}async#r(){try{let s=await(await(await this.directory.getFileHandle(Ur,{create:!0})).getFile()).text();return s?JSON.parse(s).entries||{}:{}}catch{return{}}}async#n(e){let r=await(await this.directory.getFileHandle(Ur,{create:!0})).createWritable();await r.write(JSON.stringify({schema:r0,entries:e})),await r.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=Dd(this.entries,await this.#r(),this.removed),await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}}};function c0(t,e){if(!e)return t;let s=new URL(t);return s.searchParams.set("viewer",e),s.toString()}function Kd(t,e,s,r){let n=new URL(s.asset_base||"./",e),a=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:c0(new URL(o,n).toString(),r);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=a[o];if(!(!c||typeof c!="object"))for(let[l,f]of Object.entries(c))c[l]=i(f)}return a}function Bo(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var he=(t,e,s)=>Math.max(e,Math.min(s,t)),aa=(t,e,s)=>t+(e-t)*s;function Ie(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function ia(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function pe(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function l0(t){return Math.hypot(t[0],t[1],t[2])}function lt(t){let e=l0(t)||1;return pe(t,1/e)}function at(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Ye(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Vd(t,e){let s=e/2,r=Math.sin(s),n=lt(t);return[n[0]*r,n[1]*r,n[2]*r,Math.cos(s)]}function na(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function Oo(t,e){let s=[e[0],e[1],e[2],0],r=[-t[0],-t[1],-t[2],t[3]];return na(na(t,s),r).slice(0,3)}function qt(t,e){let s=new Float32Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function oa(t,e,s){let r=lt(ia(t,e)),n=lt(at(s,r)),a=at(r,n);return new Float32Array([n[0],a[0],r[0],0,n[1],a[1],r[1],0,n[2],a[2],r[2],0,-Ye(n,t),-Ye(a,t),-Ye(r,t),1])}function Hd(t,e,s,r){let n=1/Math.tan(t/2);return new Float32Array([n/e,0,0,0,0,n,0,0,0,0,s/(r-s),-1,0,0,s*r/(r-s),0])}function ca(t,e,s,r){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(r-s),0,0,0,1,1])}function Po(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Wt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var zr=.65,d0=.2,u0=2;function la(t){let e=Number(t);return!Number.isFinite(e)||e<=0?zr:he(e,d0,u0)}var Dr=class{constructor(e){let s=Po(e),r=Wt(e);this.focus=[...s],this.targetFocus=[...s],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=r*2.8,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=r,this.orthographic=!1,this.navigationSensitivity=zr,this._orbitPivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=la(e),this.navigationSensitivity}update(e){let s=1-Math.exp(-e*14);this.focus=this.focus.map((r,n)=>aa(r,this.targetFocus[n],s)),this.azimuth=Xd(this.azimuth,this.targetAzimuth,s),this.polar=Xd(this.polar,this.targetPolar,s),this.distance=aa(this.distance,this.targetDistance,s),this.orthoScale=aa(this.orthoScale,this.targetOrthoScale,s),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),s=(r,n,a)=>Math.abs(r-n)<=a;return this.focus.every((r,n)=>s(r,this.targetFocus[n],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&s(this.distance,this.targetDistance,1e-5*e)&&s(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return qd(this.azimuth,this.polar)}targetBasis(){return qd(this.targetAzimuth,this.targetPolar)}matrix(e,s,r=!1,n=1){let a=Math.max(.01,e/Math.max(1,s)),i=!!(r||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,f=Ie(this.focus,pe(c,l)),u=oa(f,this.focus,o),h=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.05,Math.max(this.distance*.01,this.distance-this.sceneRadius*3.5))),y=i?ca(this.orthoScale*n*a,this.orthoScale*n,-this.sceneRadius*40,this.sceneRadius*40):Hd(this.fov,a,h,this.distance+this.sceneRadius*4.5);return qt(y,u)}setOrthographic(e){let s=!!e;if(this.orthographic===s)return;let r=Math.tan(this.fov/2);s?(this.targetOrthoScale=he(2*this.targetDistance*r,this.sceneRadius*.004,this.sceneRadius*24),this.orthoScale=this.targetOrthoScale):(this.targetDistance=he(this.targetOrthoScale/(2*r),this.sceneRadius*.004,this.sceneRadius*48),this.distance=this.targetDistance),this.orthographic=s,this._orbitPivot=null}screenRay(e,s,r,n,a=!1){let i=Math.max(.01,r/Math.max(1,n)),o=!!(a||this.orthographic),{right:c,up:l,back:f}=this.targetBasis();if(o){let b=this.targetOrthoScale*.5,d=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:Ie(Ie(this.targetFocus,Ie(pe(c,e*b*i),pe(l,s*b))),pe(f,d)),direction:pe(f,-1)}}let u=Math.tan(this.fov/2),h=Ie(this.targetFocus,pe(f,this.targetDistance)),y=lt(Ie(Ie(pe(c,e*u*i),pe(l,s*u)),pe(f,-1)));return{origin:h,direction:y}}planePoint(e,s,r,n,a=!1,i=null,o=null){let c=!!(a||this.orthographic),l=i??this.targetFocus[2],{origin:f,direction:u}=this.screenRay(e,s,r,n,c);if(Math.abs(u[2])>.08){let g=(l-f[2])/u[2],p=Math.max(this.targetDistance*4,this.sceneRadius*8);if(g>0&&g<p){let m=Ie(f,pe(u,g));if(!o||m[0]>=o[0]&&m[0]<=o[3]&&m[1]>=o[1]&&m[1]<=o[4])return m}}if(o)return null;let h=Math.max(.01,r/Math.max(1,n)),{right:y,up:b}=this.targetBasis(),d=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return Ie(this.targetFocus,Ie(pe(y,e*d*h),pe(b,s*d)))}beginOrbitPivot(e,s,r,n,a=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,f=this.planePoint(e,s,r,n,a,l,c);if(!f)return null;let{right:u,up:h,back:y}=this.targetBasis(),b=ia(this.targetFocus,f);return this._orbitPivot={point:f,local:[Ye(b,u),Ye(b,h),Ye(b,y)]},f}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,s,r=!1,n=0){let a=(l,f)=>f+(f-l)*n,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,f)=>a(l,this.targetFocus[f]));let o=(l,f)=>f+Math.atan2(Math.sin(f-l),Math.cos(f-l))*n;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,a(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,a(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,s,r);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(s,r)=>Math.abs(s-r)<=Math.max(1e-9,Math.abs(r)*1e-4);return!(this.focus.every((s,r)=>e(s,this.targetFocus[r]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,s){let r=Math.sin(this.targetPolar)<0?-1:1,n=.006*this.navigationSensitivity;if(this.targetAzimuth-=r*e*n,this.targetPolar=Wd(this.targetPolar-s*n),this._orbitPivot){let{right:a,up:i,back:o}=this.targetBasis(),[c,l,f]=this._orbitPivot.local;this.targetFocus=Ie(this._orbitPivot.point,Ie(Ie(pe(a,c),pe(i,l)),pe(o,f)))}}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,s,r,n=!1){this._orbitPivot=null;let a=!!(n||this.orthographic),{right:i,up:o}=this.targetBasis(),c=(a?this.targetOrthoScale/Math.max(1,r):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,r))*this.navigationSensitivity,l=Ie(pe(i,-e*c),pe(o,s*c));this.targetFocus=Ie(this.targetFocus,l)}dolly(e,s=!1){this._orbitPivot=null;let r=!!(s||this.orthographic),n=Math.exp(e*.0028),a=Math.tan(this.fov/2);r?(this.targetOrthoScale=he(this.targetOrthoScale*n,this.sceneRadius*.004,this.sceneRadius*24),this.targetDistance=he(this.targetOrthoScale/(2*a),this.sceneRadius*.004,this.sceneRadius*48)):(this.targetDistance=he(this.targetDistance*n,this.sceneRadius*.004,this.sceneRadius*48),this.targetOrthoScale=he(2*this.targetDistance*a,this.sceneRadius*.004,this.sceneRadius*24))}dollyAt(e,s,r,n,a,i=!1,o=null){let c=!!(i||this.orthographic),l=c?this.targetOrthoScale:this.targetDistance,f=this.planePoint(s,r,n,a,c,o);this.dolly(e,c);let u=c?this.targetOrthoScale:this.targetDistance;if(!f||!(l>1e-12)||u===l)return;let h=u/l;this.targetFocus=Ie(f,pe(ia(this.targetFocus,f),h))}frame(e){if(!e)return;this._orbitPivot=null;let s=Wt(e);this.targetFocus=Po(e),this.targetDistance=Math.max(s*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=null,this.targetFocus=[...e]}isAlignedWith(e,s=!1,r=.04){let{back:n}=this.targetBasis(),a=s?-1:1;return Ye(n,e==="x"?[a,0,0]:e==="y"?[0,a,0]:[0,0,a])>=1-r}setAxis(e,s=!1){this._orbitPivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=s?Math.PI:0):e==="x"?(this.targetAzimuth=s?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=s?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=null,this.targetPolar=Wd(Math.PI-this.targetPolar)}};function qd(t,e){let s=Math.sin(e),r=Math.cos(e),n=lt([s*Math.sin(t),-s*Math.cos(t),r]),a=lt([Math.cos(t),Math.sin(t),0]),i=lt(at(n,a));return{right:a,up:i,back:n}}function Wd(t){return Math.atan2(Math.sin(t),Math.cos(t))}function Xd(t,e,s){let r=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+r*s}var da=class t{static async create(e,s,r={}){let n=await fetch(s,{cache:"default"});if(!n.ok)throw new Error(`Failed to load BoM ${s}: ${n.status}`);let a=await n.json();if(a.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${a.schema||"missing"}`);let i=new t(e,a,r);return i.render(),i}constructor(e,s,r){this.container=e,this.payload=s,this.callbacks=r,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((s.rows||[]).map(n=>[n.id,n])),this.componentIndex=new Map(Object.entries(s.componentIndex||{}))}setSelectionByReference(e,s={}){let r=this.componentIndex.get(e);r&&(this.selectedReference=e,this.selectedRowId=r.rowId,this.renderContent(),s.scroll&&this.container.querySelector(`[data-row-id="${p0(r.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
      <section class="bom-workspace">
        <header class="bom-toolbar">
          <div>
            <p class="eyebrow">Prism BoM A0</p>
            <h2>Bill of Materials</h2>
            <span data-bom-count>${e.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components</span>
          </div>
          <label class="bom-search">
            <span>Search</span>
            <input id="bom-search" type="search" value="${X(this.query)}" placeholder="Reference, value, footprint, manufacturer..." />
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
            <tr>${s.map(n=>`<th>${X(n)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(n=>this.rowHtml(n,s)).join("")}
          </tbody>
        </table>
      </div>
      ${r?`<aside class="bom-detail">${this.detailHtml(r)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),s=this.payload.rows||[];return e?s.filter(r=>JSON.stringify(r).toLowerCase().includes(e)):s}rowHtml(e,s){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${X(e.id)}">
        ${s.map(n=>{let a=e.fields?.[n]||"";return n==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${X(i)}">${X(i)}</button>
            `).join("")}</td>`:!a&&h0(n)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${X(a)}">${X(a)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let s=f0(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${X((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(r=>`
          <button class="bom-ref-chip detail ${r===this.selectedReference?"active":""}" data-reference="${X(r)}">${X(r)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${s.map(([r,n])=>`
          <div>
            <dt>${X(r)}</dt>
            <dd>${X(n)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(s=>{s.addEventListener("click",r=>{r.target.closest("[data-reference]")||(this.selectedRowId=s.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(s=>{s.addEventListener("click",r=>{r.stopPropagation();let n=s.dataset.reference;this.setSelectionByReference(n),this.callbacks.onSelectReference?.(n)})})}};function f0(t,e,s){let r=[],n=new Set(["Reference","Qty"].map(Fo));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(r.push([i,o]),n.add(Fo(i)))}let a=t.canonicalFields||{};for(let i of s){let o=a[i]||"";if(!o)continue;let c=Fo(i);n.has(c)||(n.add(c),r.push([i,o]))}return r}function Fo(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function h0(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function p0(t){return String(t).replace(/["\\]/g,"\\$&")}function $d(t,e=new Map){let s=new Map;for(let n of t||[]){let a=String(n?.designator||"");if(!a)continue;let i=s.get(a)||{reference:a,featureIds:new Set,modelCount:0},o=Number(n?.featureId)||0;o>0&&i.featureIds.add(o),s.set(a,i)}for(let[n,a]of e||[]){let i=s.get(String(n));i&&(i.modelCount=Math.max(i.modelCount,Number(a)||0))}let r=new Map;for(let[n,a]of s)r.set(n,{reference:n,featureIds:[...a.featureIds].sort((i,o)=>i-o),ambiguous:a.featureIds.size>1||a.modelCount>1});return r}function Lo(t,e){let s=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],r=[],n=[],a=[],i=new Set,o=new Set;for(let c of s){let l=e.get(c);if(!l){a.push(c);continue}if(l.ambiguous){n.push(c);continue}r.push(c),o.add(c);for(let f of l.featureIds)i.add(f)}return{requested:s,applied:r,ambiguous:n,unknown:a,hiddenFeatureIds:i,hiddenReferences:o}}function ua(t,e){return!!t&&e.has(String(t))}function Yd(t,e,s=new Set){let r=new Set([...e||[]].map(String)),n=new Set(s),a=new Set;for(let[i,o]of t){let c=r.has(i)?a:n;for(let l of o.featureIds)c.add(l)}for(let i of n)a.delete(i);return{hiddenFeatureIds:n,shownFeatureIds:a}}function b0(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function Jd(t,e){let s=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:s,retryAt:Number(e)+b0(s)}}function jo(t,e,s){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(s)}function Qd(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function Zd(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function eu(t,e,s){s&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!s&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function tu(t,e,s){let r=!!e,n=r&&!!t.isolateNet;return n&&s(),t.showBoard=r,t.savedShowBoard=r,n&&(t.preIsolationShowBoard=null),n}function fa(t){let e=new Set;if(t==null)return e;for(let s of t){let r=Number(s);!Number.isInteger(r)||r<=0||r>4294967295||e.add(r)}return e}var Gr=64,su=1,g0=0,Kr=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,Vr=fa;function ru(t,e=0){let s=0;for(let n of Vr(t))s=Math.max(s,n);let r=Gr;for(;r<s+1;)r*=2;return Math.max(r,Math.floor(e)||0)}function nu(t,e,s=null,r=null){let n=Math.max(Gr,Math.floor(e)||0),a=new Uint32Array(n);a.fill(g0);let i=0;for(let o of Vr(t)){let c=r?.get(o)??i;o<n&&(a[o]=s?.length?Do(s[c%s.length]):su),i+=1}return a}function au(t,e){let s=Vr(e);for(let a of[...t.keys()])s.has(a)||t.delete(a);let r=new Set(t.values()),n=0;for(let a of s)if(!t.has(a)){for(;r.has(n);)n+=1;t.set(a,n),r.add(n)}return t}var Hr=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function Os(t,e){return!Array.isArray(t)||!e?null:t.find(s=>s.name===e||Array.isArray(s.aliases)&&s.aliases.includes(e))||null}function iu(t,e){let s=new Set;if(!Array.isArray(t)||!Array.isArray(e))return s;for(let r of e){if(!r)continue;let n=r.netUid&&t.find(i=>i.uid===r.netUid)||r.netName&&Os(t,r.netName),a=Number(n?.id);Number.isInteger(a)&&a>0&&s.add(a)}return s}var Uo=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),ou=`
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
`;function Do(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(s=>Number.isFinite(Number(s)))?e=t.slice(0,3).map(s=>Math.round(Math.min(1,Math.max(0,Number(s)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(s=>parseInt(t.slice(s,s+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:su}function cu(t){let e=1;for(let r of t)for(let n of r?.keys()||[])e=Math.max(e,n+1);let s=new Uint32Array(Math.max(Gr,t.length*e));return t.forEach((r,n)=>{for(let[a,i]of r||[])Number.isInteger(a)&&a>0&&(s[n*e+a]=i>>>0)}),{stride:e,data:s}}function m0(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function lu(t){let e=m0(t);if(!e||typeof e!="object")return!1;let s=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return s==="INPUT"||s==="TEXTAREA"||s==="SELECT"||e.isContentEditable===!0}function du(t){return!!(t.metaKey||t.ctrlKey)}var uu=class{_listeners={};addEventListener(t,e){let s=this._listeners;return s[t]===void 0&&(s[t]=[]),s[t].indexOf(e)===-1&&s[t].push(e),this}removeEventListener(t,e){let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let s=e.slice(0);for(let r=0,n=s.length;r<n;r++)s[r].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},$t=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,s,r={}){if(this._name=t,this._parent=e,this._child=s,this._attributes=r,!e.isOnGraph(s))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},zo=class extends uu{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let s of this.listParentEdges(t))e.add(s.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let s of this.listChildEdges(t))e.add(s.getChild());return Array.from(e)}disconnectParents(t,e){for(let s of this.listParentEdges(t))(!e||e(s.getParent()))&&s.dispose();return this}_createEdge(t,e,s,r){let n=new $t(t,e,s,r);this._edges.add(n);let a=n.getParent();this._parentEdges.has(a)||this._parentEdges.set(a,new Set),this._parentEdges.get(a).add(n);let i=n.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(n),n}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},Ve=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);for(let s of e)this.remove(s);return e}listRefsByChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);return e}values(){return this.list}},Ee=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Le=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},ve=Symbol("attributes"),Xt=Symbol("immutableKeys"),fu=class hu extends uu{_disposed=!1;graph;[ve];[Xt];constructor(e){super(),this.graph=e,this[Xt]=new Set,this[ve]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),s={};for(let r in e){let n=e[r];if(n instanceof hu){let a=this.graph._createEdge(r,this,n);this[Xt].add(r),s[r]=a}else s[r]=n}return s}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,s){for(let r in this[ve]){let n=this[ve][r];if(n instanceof $t){let a=n;a.getChild()===e&&this.setRef(r,s,a.getAttributes())}else if(n instanceof Ve)for(let a of n.listRefsByChild(e)){let i=a.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}else if(n instanceof Ee){let a=n.getRefByChild(e);if(a){let i=a.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}}else if(n instanceof Le)for(let a of n.keys()){let i=n.get(a);i.getChild()===e&&this.setRefMap(r,a,s,i.getAttributes())}}return this}get(e){return this[ve][e]}set(e,s){return this[ve][e]=s,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let s=this[ve][e];return s?s.getChild():null}setRef(e,s,r){if(this[Xt].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let n=this[ve][e];if(n&&n.dispose(),!s)return this;let a=this.graph._createEdge(e,this,s,r);return this[ve][e]=a,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(s=>s.getChild())}addRef(e,s,r){let n=this.graph._createEdge(e,this,s,r);return this.assertRefList(e).add(n),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,s){let r=this.assertRefList(e);if(r instanceof Ve)for(let n of r.listRefsByChild(s))n.dispose();else{let n=r.getRefByChild(s);n&&n.dispose()}return this}assertRefList(e){let s=this[ve][e];if(s instanceof Ve||s instanceof Ee)return s;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(s=>s.getChild())}getRefMap(e,s){let r=this.assertRefMap(e).get(s);return r?r.getChild():null}setRefMap(e,s,r,n){let a=this.assertRefMap(e),i=a.get(s);if(i&&i.dispose(),!r)return this;n=Object.assign(n||{},{key:s});let o=this.graph._createEdge(e,this,r,{...n,key:s});return a.set(s,o),this.dispatchEvent({type:"change",attribute:e,key:s})}assertRefMap(e){let s=this[ve][e];if(s instanceof Le)return s;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let s=e.getName();if(this[ve][s]===e)this[ve][s]=null,this[Xt].has(s)&&e.getChild().dispose();else if(this[ve][s]instanceof Ve)this[ve][s].remove(e);else if(this[ve][s]instanceof Ee)this[ve][s].remove(e);else if(this[ve][s]instanceof Le){let r=this[ve][s];for(let n of r.keys())r.get(n)===e&&r.delete(n)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:s})}};var vu="v4.4.2",Jt="@glb.bin",K=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var y0=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),wt=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var w0=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},va={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:w0,5126:Float32Array,5130:Float64Array},ae=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),s=new Uint8Array(e.length);for(let r=0;r<e.length;r++)s[r]=e.charCodeAt(r);return s}else{let e=t.split(",")[1],s=t.indexOf("base64")>=0;return Buffer.from(e,s?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let n of t)e+=n.byteLength;let s=new Uint8Array(e),r=0;for(let n of t)s.set(n,r),r+=n.byteLength;return s}static pad(t,e=0){let s=this.padNumber(t.byteLength);if(s===t.byteLength)return t;let r=new Uint8Array(s);if(r.set(t),e!==0)for(let n=t.byteLength;n<s;n++)r[n]=e;return r}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let s=t.byteLength;for(;s--;)if(t[s]!==e[s])return!1;return!0}static toView(t,e=0,s=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,s))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var v0=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),s,r;for(;e.byteLength;){if(s=e.getUint16(0,!1),M0(e,s),r=e.getUint8(s+1),r===192||r===193||r===194)return[e.getUint16(s+7,!1),e.getUint16(s+5,!1)];e=new DataView(t.buffer,e.byteOffset+s+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},x0=class xu{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let s=new DataView(e.buffer,e.byteOffset);return ae.decodeText(e.slice(12,16))===xu.PNG_FRIED_CHUNK_NAME?[s.getUint32(32,!1),s.getUint32(36,!1)]:[s.getUint32(16,!1),s.getUint32(20,!1)]}getChannels(e){return 4}},St=class{static impls={"image/jpeg":new v0,"image/png":new x0};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let s=0,r=4,n=this.getSize(t,e);if(!n)return null;for(;n[0]>1||n[1]>1;)s+=n[0]*n[1]*r,n[0]=Math.max(Math.floor(n[0]/2),1),n[1]=Math.max(Math.floor(n[1]/2),1);return s+=1*r,s}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function M0(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var tr=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return St.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},Vo=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function k0(){var t=new Vo(3);return Vo!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function Go(t){var e=t[0],s=t[1],r=t[2];return Math.sqrt(e*e+s*s+r*r)}function S0(t,e,s){var r=e[0],n=e[1],a=e[2],i=s[3]*r+s[7]*n+s[11]*a+s[15];return i=i||1,t[0]=(s[0]*r+s[4]*n+s[8]*a+s[12])/i,t[1]=(s[1]*r+s[5]*n+s[9]*a+s[13])/i,t[2]=(s[2]*r+s[6]*n+s[10]*a+s[14])/i,t}(function(){var t=k0();return function(e,s,r,n,a,i){var o,c;for(s||(s=3),r||(r=0),n?c=Math.min(n*s+r,e.length):c=e.length,o=r;o<c;o+=s)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],a(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Mu(t){let e=ku(),s=t.propertyType==="Node"?[t]:t.listChildren();for(let r of s)r.traverse(n=>{let a=n.getMesh();if(!a)return;let i=E0(a,n.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(Ho(i.min,e),Ho(i.max,e))});return e}function E0(t,e){let s=ku();for(let r of t.listPrimitives()){let n=r.getAttribute("POSITION"),a=r.getIndices();if(!n)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=a?a.getCount():n.getCount();c<l;c++){let f=a?a.getScalar(c):c;i=n.getElement(f,i),o=S0(o,i,e),Ho(o,s)}}return s}function Ho(t,e){for(let s=0;s<3;s++)e.min[s]=Math.min(t[s],e.min[s]),e.max[s]=Math.max(t[s],e.max[s])}function ku(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var pu="https://null.example",Ko=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return tr.basename(new URL(t,pu).pathname)}static extension(t){return tr.extension(new URL(t,pu).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let s=t.split("/"),r=e.split("/");s.pop();for(let n=0;n<r.length;n++)r[n]!=="."&&(r[n]===".."?s.pop():s.push(r[n]));return s.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function bu(t){return Object.prototype.toString.call(t)==="[object Object]"}function Ps(t){if(bu(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let s=e.prototype;return!(bu(s)===!1||Object.hasOwn(s,"isPrototypeOf")===!1)}var A0=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),xa=class Su{verbosity;static Verbosity=A0;static DEFAULT_INSTANCE=new Su(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function T0(t){var e=t[0],s=t[1],r=t[2],n=t[3],a=t[4],i=t[5],o=t[6],c=t[7],l=t[8],f=t[9],u=t[10],h=t[11],y=t[12],b=t[13],d=t[14],g=t[15],p=e*i-s*a,m=e*o-r*a,w=s*o-r*i,v=l*b-f*y,x=l*d-u*y,E=f*d-u*b,S=e*E-s*x+r*v,T=a*E-i*x+o*v,R=l*w-f*m+u*p,_=y*w-b*m+d*p;return c*S-n*T+g*R-h*_}function I0(t,e,s){var r=e[0],n=e[1],a=e[2],i=e[3],o=e[4],c=e[5],l=e[6],f=e[7],u=e[8],h=e[9],y=e[10],b=e[11],d=e[12],g=e[13],p=e[14],m=e[15],w=s[0],v=s[1],x=s[2],E=s[3];return t[0]=w*r+v*o+x*u+E*d,t[1]=w*n+v*c+x*h+E*g,t[2]=w*a+v*l+x*y+E*p,t[3]=w*i+v*f+x*b+E*m,w=s[4],v=s[5],x=s[6],E=s[7],t[4]=w*r+v*o+x*u+E*d,t[5]=w*n+v*c+x*h+E*g,t[6]=w*a+v*l+x*y+E*p,t[7]=w*i+v*f+x*b+E*m,w=s[8],v=s[9],x=s[10],E=s[11],t[8]=w*r+v*o+x*u+E*d,t[9]=w*n+v*c+x*h+E*g,t[10]=w*a+v*l+x*y+E*p,t[11]=w*i+v*f+x*b+E*m,w=s[12],v=s[13],x=s[14],E=s[15],t[12]=w*r+v*o+x*u+E*d,t[13]=w*n+v*c+x*h+E*g,t[14]=w*a+v*l+x*y+E*p,t[15]=w*i+v*f+x*b+E*m,t}function _0(t,e){var s=e[0],r=e[1],n=e[2],a=e[4],i=e[5],o=e[6],c=e[8],l=e[9],f=e[10];return t[0]=Math.sqrt(s*s+r*r+n*n),t[1]=Math.sqrt(a*a+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+f*f),t}function R0(t,e){var s=new Vo(3);_0(s,e);var r=1/s[0],n=1/s[1],a=1/s[2],i=e[0]*r,o=e[1]*n,c=e[2]*a,l=e[4]*r,f=e[5]*n,u=e[6]*a,h=e[8]*r,y=e[9]*n,b=e[10]*a,d=i+f+b,g=0;return d>0?(g=Math.sqrt(d+1)*2,t[3]=.25*g,t[0]=(u-y)/g,t[1]=(h-c)/g,t[2]=(o-l)/g):i>f&&i>b?(g=Math.sqrt(1+i-f-b)*2,t[3]=(u-y)/g,t[0]=.25*g,t[1]=(o+l)/g,t[2]=(h+c)/g):f>b?(g=Math.sqrt(1+f-i-b)*2,t[3]=(h-c)/g,t[0]=(o+l)/g,t[1]=.25*g,t[2]=(u+y)/g):(g=Math.sqrt(1+b-i-f)*2,t[3]=(o-l)/g,t[0]=(h+c)/g,t[1]=(u+y)/g,t[2]=.25*g),t}var Re=class qr{static identity(e){return e}static eq(e,s,r=1e-5){if(e.length!==s.length)return!1;for(let n=0;n<e.length;n++)if(Math.abs(e[n]-s[n])>r)return!1;return!0}static clamp(e,s,r){return e<s?s:e>r?r:e}static decodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return Math.round(qr.clamp(e,0,1)*65535);case 5121:return Math.round(qr.clamp(e,0,1)*255);case 5122:return Math.round(qr.clamp(e,-1,1)*32767);case 5120:return Math.round(qr.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,s,r,n){let a=Go([e[0],e[1],e[2]]),i=Go([e[4],e[5],e[6]]),o=Go([e[8],e[9],e[10]]);T0(e)<0&&(a=-a),s[0]=e[12],s[1]=e[13],s[2]=e[14];let c=e.slice(),l=1/a,f=1/i,u=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=f,c[5]*=f,c[6]*=f,c[8]*=u,c[9]*=u,c[10]*=u,R0(r,c),n[0]=a,n[1]=i,n[2]=o}static compose(e,s,r,n){let a=n,i=s[0],o=s[1],c=s[2],l=s[3],f=i+i,u=o+o,h=c+c,y=i*f,b=i*u,d=i*h,g=o*u,p=o*h,m=c*h,w=l*f,v=l*u,x=l*h,E=r[0],S=r[1],T=r[2];return a[0]=(1-(g+m))*E,a[1]=(b+x)*E,a[2]=(d-v)*E,a[3]=0,a[4]=(b-x)*S,a[5]=(1-(y+m))*S,a[6]=(p+w)*S,a[7]=0,a[8]=(d+v)*T,a[9]=(p-w)*T,a[10]=(1-(y+g))*T,a[11]=0,a[12]=e[0],a[13]=e[1],a[14]=e[2],a[15]=1,a}};function C0(t,e){if(!!t!=!!e)return!1;let s=t.getChild(),r=e.getChild();return s===r||s.equals(r)}function N0(t,e){if(!!t!=!!e)return!1;let s=t.values(),r=e.values();if(s.length!==r.length)return!1;for(let n=0;n<s.length;n++){let a=s[n],i=r[n];if(a.getChild()!==i.getChild()&&!a.getChild().equals(i.getChild()))return!1}return!0}function B0(t,e){if(!!t!=!!e)return!1;let s=t.keys(),r=e.keys();if(s.length!==r.length)return!1;for(let n of s){let a=t.get(n),i=e.get(n);if(!!a!=!!i)return!1;let o=a.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function Eu(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let s=0;s<t.length;s++)if(t[s]!==e[s])return!1;return!0}function Au(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!Ps(t)||!Ps(e))return t===e;let s=t,r=e,n=0,a=0,i;for(i in s)n++;for(i in r)a++;if(n!==a)return!1;for(i in s){let o=s[i],c=r[i];if(ya(o)&&ya(c)){if(!Eu(o,c))return!1}else if(Ps(o)&&Ps(c)){if(!Au(o,c))return!1}else if(o!==c)return!1}return!0}function ya(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var O0="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",P0=999,F0=6,gu=new Set,L0=function(){let t="";for(let e=0;e<F0;e++)t+=O0.charAt(Math.floor(Math.random()*42));return t},j0=function(){for(let t=0;t<P0;t++){let e=L0();if(!gu.has(e))return gu.add(e),e}return""},Qt=t=>t,U0=new Set,Xo=class extends fu{constructor(t,e=""){super(t),this[ve].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,Qt)}copy(t,e=Qt){for(let s in this[ve]){let r=this[ve][s];if(r instanceof $t)this[Xt].has(s)||r.dispose();else if(r instanceof Ve||r instanceof Ee)for(let n of r.values())n.dispose();else if(r instanceof Le)for(let n of r.values())n.dispose()}for(let s in t[ve]){let r=this[ve][s],n=t[ve][s];if(n instanceof $t)this[Xt].has(s)?r.getChild().copy(e(n.getChild()),e):this.setRef(s,e(n.getChild()),n.getAttributes());else if(n instanceof Ee||n instanceof Ve)for(let a of n.values())this.addRef(s,e(a.getChild()),a.getAttributes());else if(n instanceof Le)for(let a of n.keys()){let i=n.get(a);this.setRefMap(s,a,e(i.getChild()),i.getAttributes())}else Ps(n)?this[ve][s]=JSON.parse(JSON.stringify(n)):Array.isArray(n)||n instanceof ArrayBuffer||ArrayBuffer.isView(n)?this[ve][s]=n.slice():this[ve][s]=n}return this}equals(t,e=U0){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let s in this[ve]){if(e.has(s))continue;let r=this[ve][s],n=t[ve][s];if(r instanceof $t||n instanceof $t){if(!C0(r,n))return!1}else if(r instanceof Ee||n instanceof Ee||r instanceof Ve||n instanceof Ve){if(!N0(r,n))return!1}else if(r instanceof Le||n instanceof Le){if(!B0(r,n))return!1}else if(Ps(r)||Ps(n)){if(!Au(r,n))return!1}else if(ya(r)||ya(n)){if(!Eu(r,n))return!1}else if(r!==n)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},tt=class extends Xo{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Le})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},ee=class je extends tt{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:je.Type.SCALAR,componentType:je.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case je.Type.SCALAR:return 1;case je.Type.VEC2:return 2;case je.Type.VEC3:return 3;case je.Type.VEC4:return 4;case je.Type.MAT2:return 4;case je.Type.MAT3:return 9;case je.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case je.ComponentType.BYTE:case je.ComponentType.UNSIGNED_BYTE:return 1;case je.ComponentType.SHORT:case je.ComponentType.UNSIGNED_SHORT:return 2;case je.ComponentType.UNSIGNED_INT:case je.ComponentType.FLOAT:return 4;case je.ComponentType.FLOAT16:return 2;case je.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),n=this.getComponentType();if(this.getMin(e),s)for(let a=0;a<r;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMin(e){let s=this.getArray(),r=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=1/0;for(let a=0;a<r*n;a+=n)for(let i=0;i<n;i++){let o=s[a+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),n=this.getComponentType();if(this.getMax(e),s)for(let a=0;a<r;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMax(e){let s=this.get("array"),r=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=-1/0;for(let a=0;a<r*n;a+=n)for(let i=0;i<n;i++){let o=s[a+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return je.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let s=this.getElementSize(),r=this.getComponentType(),n=this.getArray();return this.getNormalized()?Re.decodeNormalizedInt(n[e*s],r):n[e*s]}setScalar(e,s){let r=this.getElementSize(),n=this.getComponentType(),a=this.getArray();return this.getNormalized()?a[e*r]=Re.encodeNormalizedInt(s,n):a[e*r]=s,this}getElement(e,s){let r=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)r?s[o]=Re.decodeNormalizedInt(i[e*n+o],a):s[o]=i[e*n+o];return s}setElement(e,s){let r=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)r?i[e*n+o]=Re.encodeNormalizedInt(s[o],a):i[e*n+o]=s[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?D0(e):je.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function D0(t){switch(t.constructor){case Float32Array:return ee.ComponentType.FLOAT;case Uint32Array:return ee.ComponentType.UNSIGNED_INT;case Uint16Array:return ee.ComponentType.UNSIGNED_SHORT;case Uint8Array:return ee.ComponentType.UNSIGNED_BYTE;case Int16Array:return ee.ComponentType.SHORT;case Int8Array:return ee.ComponentType.BYTE;case Float64Array:return ee.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return ee.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Tu=class extends tt{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new Ee,samplers:new Ee})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},$o=class extends tt{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},Ma=class Iu extends tt{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:Iu.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},_u=class extends tt{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},ka=class Ru extends tt{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Ru.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ce=class extends Xo{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},_e=class qo extends tt{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:qo.WrapMode.REPEAT,wrapT:qo.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:ha,G:pa,B:ba,A:z0}=wt,wa=class Cu extends tt{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Cu.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new _e(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new _e(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new _e(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new _e(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new _e(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let s=this.get("baseColorFactor").slice();return s[3]=e,this.set("baseColorFactor",s)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:ha|pa|ba|z0,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:ha|pa|ba,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:ha|pa|ba})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:ha})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:pa|ba})}},Nu=class extends tt{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new Ee})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},Bu=class extends tt{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new Ee})}copy(t,e=Qt){if(e===Qt)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return Re.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),s=this.get("rotation").slice(),r=this.get("scale").slice();return Re.decompose(t,e,s,r),this.set("translation",e).set("rotation",s).set("scale",r)}getWorldTranslation(){let t=[0,0,0];return Re.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let r=this;r!=null;r=r.getParentNode())t.push(r);let e,s=t.pop().getMatrix();for(;e=t.pop();)I0(s,s,e.getMatrix());return s}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let s of t.listParents())s.propertyType==="Scene"&&s.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},Wr=class Ou extends tt{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:Ou.Mode.TRIANGLES,material:null,indices:null,attributes:new Le,targets:new Ee})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,s){return this.setRefMap("attributes",e,s,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},G0=class extends Xo{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Le})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},Pu=class extends tt{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new Ee})}copy(t,e=Qt){if(e===Qt)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},Fu=class extends tt{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new Ee})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},Lu=class extends tt{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||St.extensionToMimeType(tr.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=St.extensionToMimeType(tr.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",ae.assertView(t))}getSize(){let t=this.get("image");return t?St.getSize(t,this.getMimeType()):null}},Yo=class extends tt{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${vu}`,version:"2.0"},defaultScene:null,accessors:new Ee,animations:new Ee,buffers:new Ee,cameras:new Ee,materials:new Ee,meshes:new Ee,nodes:new Ee,scenes:new Ee,skins:new Ee,textures:new Ee})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=Qt){if(e===Qt)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let s of t.listRefMapKeys("extensions")){let r=t.getExtension(s);this.setExtension(s,e(r))}return this}_addChildOfRoot(t){return t instanceof Pu?this.addRef("scenes",t):t instanceof Bu?this.addRef("nodes",t):t instanceof ka?this.addRef("cameras",t):t instanceof Fu?this.addRef("skins",t):t instanceof Nu?this.addRef("meshes",t):t instanceof wa?this.addRef("materials",t):t instanceof Lu?this.addRef("textures",t):t instanceof Tu?this.addRef("animations",t):t instanceof ee?this.addRef("accessors",t):t instanceof _u&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},K0=class Wo{_graph=new zo;_root=new Yo(this._graph);_logger=xa.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return Wo._GRAPH_DOCUMENTS.get(e)||null}constructor(){Wo._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let s=e.map(r=>r.name);for(let r of e)await r(this,{stack:s});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(s=>s.extensionName===e)}createExtension(e){let s=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(r=>r.extensionName===s)||new e(this)}disposeExtension(e){let s=this.getRoot().listExtensionsUsed().find(r=>r.extensionName===e);s&&s.dispose()}createScene(e=""){return new Pu(this._graph,e)}createNode(e=""){return new Bu(this._graph,e)}createCamera(e=""){return new ka(this._graph,e)}createSkin(e=""){return new Fu(this._graph,e)}createMesh(e=""){return new Nu(this._graph,e)}createPrimitive(){return new Wr(this._graph)}createPrimitiveTarget(e=""){return new G0(this._graph,e)}createMaterial(e=""){return new wa(this._graph,e)}createTexture(e=""){return new Lu(this._graph,e)}createAnimation(e=""){return new Tu(this._graph,e)}createAnimationChannel(e=""){return new $o(this._graph,e)}createAnimationSampler(e=""){return new Ma(this._graph,e)}createAccessor(e="",s=null){return s||(s=this.getRoot().listBuffers()[0]),new ee(this._graph,e).setBuffer(s)}createBuffer(e=""){return new _u(this._graph,e)}},ke=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=s=>{let r=s,n=r.target;n instanceof ce&&n.extensionName===this.extensionName&&(r.type==="node:create"&&this._addExtensionProperty(n),r.type==="node:dispose"&&this._removeExtensionProperty(n))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},V0=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let s=this.jsonDoc.json.textures[e.index];if(s.sampler===void 0)return;let r=this.jsonDoc.json.samplers[s.sampler];r.magFilter!==void 0&&t.setMagFilter(r.magFilter),r.minFilter!==void 0&&t.setMinFilter(r.minFilter),r.wrapS!==void 0&&t.setWrapS(r.wrapS),r.wrapT!==void 0&&t.setWrapT(r.wrapT)}},mu={logger:xa.DEFAULT_INSTANCE,extensions:[],dependencies:{}},H0=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),q0=class{static read(t,e=mu){let s={...mu,...e},{json:r}=t,n=new K0().setLogger(s.logger);this.validate(t,s);let a=new V0(t),i=r.asset,o=n.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),r.extras!==void 0&&n.getRoot().setExtras({...r.extras});let c=r.extensionsUsed||[],l=r.extensionsRequired||[];s.extensions.sort((p,m)=>p.EXTENSION_NAME>m.EXTENSION_NAME?1:-1);for(let p of s.extensions)if(c.includes(p.EXTENSION_NAME)){let m=n.createExtension(p).setRequired(l.includes(p.EXTENSION_NAME)),w=m.prereadTypes.filter(v=>!H0.has(v));w.length&&s.logger.warn(`Preread hooks for some types (${w.join()}), requested by extension ${m.extensionName}, are unsupported. Please file an issue or a PR.`);for(let v of m.readDependencies)m.install(v,s.dependencies[v])}let f=r.buffers||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Buffer")).forEach(p=>p.preread(a,"Buffer")),a.buffers=f.map(p=>{let m=n.createBuffer(p.name);return p.extras&&m.setExtras(p.extras),p.uri&&p.uri.indexOf("__")!==0&&m.setURI(p.uri),m}),a.bufferViewBuffers=(r.bufferViews||[]).map((p,m)=>{if(!a.bufferViews[m]){let w=t.json.buffers[p.buffer],v=w.uri?t.resources[w.uri]:t.resources[Jt],x=p.byteOffset||0;a.bufferViews[m]=ae.toView(v,x,p.byteLength)}return a.buffers[p.buffer]});let u=r.accessors||[];a.accessors=u.map(p=>{let m=a.bufferViewBuffers[p.bufferView],w=n.createAccessor(p.name,m).setType(p.type);return p.extras&&w.setExtras(p.extras),p.normalized!==void 0&&w.setNormalized(p.normalized),p.bufferView===void 0||w.setArray(ma(p,a)),w});let h=r.images||[],y=r.textures||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Texture")).forEach(p=>p.preread(a,"Texture")),a.textures=h.map(p=>{let m=n.createTexture(p.name);if(p.extras&&m.setExtras(p.extras),p.bufferView!==void 0){let w=r.bufferViews[p.bufferView],v=t.json.buffers[w.buffer],x=v.uri?t.resources[v.uri]:t.resources[Jt],E=w.byteOffset||0,S=w.byteLength,T=x.slice(E,E+S);m.setImage(T)}else p.uri!==void 0&&(m.setImage(t.resources[p.uri]),p.uri.indexOf("__")!==0&&m.setURI(p.uri));if(p.mimeType!==void 0)m.setMimeType(p.mimeType);else if(p.uri){let w=tr.extension(p.uri);m.setMimeType(St.extensionToMimeType(w))}return m}),n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Material")).forEach(p=>p.preread(a,"Material")),a.materials=(r.materials||[]).map(p=>{let m=n.createMaterial(p.name);p.extras&&m.setExtras(p.extras),p.alphaMode!==void 0&&m.setAlphaMode(p.alphaMode),p.alphaCutoff!==void 0&&m.setAlphaCutoff(p.alphaCutoff),p.doubleSided!==void 0&&m.setDoubleSided(p.doubleSided);let w=p.pbrMetallicRoughness||{};if(w.baseColorFactor!==void 0&&m.setBaseColorFactor(w.baseColorFactor),p.emissiveFactor!==void 0&&m.setEmissiveFactor(p.emissiveFactor),w.metallicFactor!==void 0&&m.setMetallicFactor(w.metallicFactor),w.roughnessFactor!==void 0&&m.setRoughnessFactor(w.roughnessFactor),w.baseColorTexture!==void 0){let v=w.baseColorTexture,x=a.textures[y[v.index].source];m.setBaseColorTexture(x),a.setTextureInfo(m.getBaseColorTextureInfo(),v)}if(p.emissiveTexture!==void 0){let v=p.emissiveTexture,x=a.textures[y[v.index].source];m.setEmissiveTexture(x),a.setTextureInfo(m.getEmissiveTextureInfo(),v)}if(p.normalTexture!==void 0){let v=p.normalTexture,x=a.textures[y[v.index].source];m.setNormalTexture(x),a.setTextureInfo(m.getNormalTextureInfo(),v),p.normalTexture.scale!==void 0&&m.setNormalScale(p.normalTexture.scale)}if(p.occlusionTexture!==void 0){let v=p.occlusionTexture,x=a.textures[y[v.index].source];m.setOcclusionTexture(x),a.setTextureInfo(m.getOcclusionTextureInfo(),v),p.occlusionTexture.strength!==void 0&&m.setOcclusionStrength(p.occlusionTexture.strength)}if(w.metallicRoughnessTexture!==void 0){let v=w.metallicRoughnessTexture,x=a.textures[y[v.index].source];m.setMetallicRoughnessTexture(x),a.setTextureInfo(m.getMetallicRoughnessTextureInfo(),v)}return m}),n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Mesh")).forEach(p=>p.preread(a,"Mesh"));let b=r.meshes||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Primitive")).forEach(p=>p.preread(a,"Primitive")),a.meshes=b.map(p=>{let m=n.createMesh(p.name);return p.extras&&m.setExtras(p.extras),p.weights!==void 0&&m.setWeights(p.weights),(p.primitives||[]).forEach(w=>{let v=n.createPrimitive();w.extras&&v.setExtras(w.extras),w.material!==void 0&&v.setMaterial(a.materials[w.material]),w.mode!==void 0&&v.setMode(w.mode);for(let[E,S]of Object.entries(w.attributes||{}))v.setAttribute(E,a.accessors[S]);w.indices!==void 0&&v.setIndices(a.accessors[w.indices]);let x=p.extras&&p.extras.targetNames||[];(w.targets||[]).forEach((E,S)=>{let T=x[S]||S.toString(),R=n.createPrimitiveTarget(T);for(let[_,I]of Object.entries(E))R.setAttribute(_,a.accessors[I]);v.addTarget(R)}),m.addPrimitive(v)}),m}),a.cameras=(r.cameras||[]).map(p=>{let m=n.createCamera(p.name).setType(p.type);if(p.extras&&m.setExtras(p.extras),p.type===ka.Type.PERSPECTIVE){let w=p.perspective;m.setYFov(w.yfov),m.setZNear(w.znear),w.zfar!==void 0&&m.setZFar(w.zfar),w.aspectRatio!==void 0&&m.setAspectRatio(w.aspectRatio)}else{let w=p.orthographic;m.setZNear(w.znear).setZFar(w.zfar).setXMag(w.xmag).setYMag(w.ymag)}return m});let d=r.nodes||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Node")).forEach(p=>p.preread(a,"Node")),a.nodes=d.map(p=>{let m=n.createNode(p.name);if(p.extras&&m.setExtras(p.extras),p.translation!==void 0&&m.setTranslation(p.translation),p.rotation!==void 0&&m.setRotation(p.rotation),p.scale!==void 0&&m.setScale(p.scale),p.matrix!==void 0){let w=[0,0,0],v=[0,0,0,1],x=[1,1,1];Re.decompose(p.matrix,w,v,x),m.setTranslation(w),m.setRotation(v),m.setScale(x)}return p.weights!==void 0&&m.setWeights(p.weights),m}),a.skins=(r.skins||[]).map(p=>{let m=n.createSkin(p.name);p.extras&&m.setExtras(p.extras),p.inverseBindMatrices!==void 0&&m.setInverseBindMatrices(a.accessors[p.inverseBindMatrices]),p.skeleton!==void 0&&m.setSkeleton(a.nodes[p.skeleton]);for(let w of p.joints)m.addJoint(a.nodes[w]);return m}),d.map((p,m)=>{let w=a.nodes[m];(p.children||[]).forEach(v=>w.addChild(a.nodes[v])),p.mesh!==void 0&&w.setMesh(a.meshes[p.mesh]),p.camera!==void 0&&w.setCamera(a.cameras[p.camera]),p.skin!==void 0&&w.setSkin(a.skins[p.skin])}),a.animations=(r.animations||[]).map(p=>{let m=n.createAnimation(p.name);p.extras&&m.setExtras(p.extras);let w=(p.samplers||[]).map(v=>{let x=n.createAnimationSampler().setInput(a.accessors[v.input]).setOutput(a.accessors[v.output]).setInterpolation(v.interpolation||Ma.Interpolation.LINEAR);return v.extras&&x.setExtras(v.extras),m.addSampler(x),x});return(p.channels||[]).forEach(v=>{let x=n.createAnimationChannel().setSampler(w[v.sampler]).setTargetPath(v.target.path);v.target.node!==void 0&&x.setTargetNode(a.nodes[v.target.node]),v.extras&&x.setExtras(v.extras),m.addChannel(x)}),m});let g=r.scenes||[];return n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Scene")).forEach(p=>p.preread(a,"Scene")),a.scenes=g.map(p=>{let m=n.createScene(p.name);return p.extras&&m.setExtras(p.extras),(p.nodes||[]).map(w=>a.nodes[w]).forEach(w=>m.addChild(w)),m}),r.scene!==void 0&&n.getRoot().setDefaultScene(a.scenes[r.scene]),n.getRoot().listExtensionsUsed().forEach(p=>p.read(a)),u.forEach((p,m)=>{let w=a.accessors[m],v=!!p.sparse,x=!p.bufferView&&!w.getArray();(v||x)&&w.setSparse(!0).setArray(X0(p,a))}),n}static validate(t,e){let s=t.json;if(s.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${s.asset.version}".`);if(s.extensionsRequired){for(let r of s.extensionsRequired)if(!e.extensions.find(n=>n.EXTENSION_NAME===r))throw new Error(`Missing required extension, "${r}".`)}if(s.extensionsUsed)for(let r of s.extensionsUsed)e.extensions.find(n=>n.EXTENSION_NAME===r)||e.logger.warn(`Missing optional extension, "${r}".`)}};function W0(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],n=s.json.bufferViews[t.bufferView],a=va[t.componentType],i=ee.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new a(t.count*i),f=new DataView(r.buffer,r.byteOffset,r.byteLength),u=n.byteStride;for(let h=0;h<t.count;h++)for(let y=0;y<i;y++){let b=c+h*u+y*o,d;switch(t.componentType){case ee.ComponentType.FLOAT:d=f.getFloat32(b,!0);break;case ee.ComponentType.UNSIGNED_INT:d=f.getUint32(b,!0);break;case ee.ComponentType.UNSIGNED_SHORT:d=f.getUint16(b,!0);break;case ee.ComponentType.UNSIGNED_BYTE:d=f.getUint8(b);break;case ee.ComponentType.SHORT:d=f.getInt16(b,!0);break;case ee.ComponentType.BYTE:d=f.getInt8(b);break;case ee.ComponentType.FLOAT16:d=f.getFloat16(b,!0);break;case ee.ComponentType.FLOAT64:d=f.getFloat64(b,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[h*i+y]=d}return l}function ma(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],n=s.json.bufferViews[t.bufferView],a=va[t.componentType],i=ee.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=i*o;if(n.byteStride!==void 0&&n.byteStride!==c)return W0(t,e);let l=r.byteOffset+(t.byteOffset||0),f=t.count*i*o;return new a(r.buffer.slice(l,l+f))}function X0(t,e){let s=va[t.componentType],r=ee.getElementSize(t.type),n;t.bufferView!==void 0?n=ma(t,e):n=new s(t.count*r);let a=t.sparse;if(!a)return n;let i=a.count,o={...t,...a.indices,count:i,type:"SCALAR"},c={...t,...a.values,count:i},l=ma(o,e),f=ma(c,e);for(let u=0;u<o.count;u++)for(let h=0;h<r;h++)n[l[u]*r+h]=f[u*r+h];return n}var ju=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(ju||{}),Yt=class{_doc;jsonDoc;options;static BufferViewTarget=ju;static BufferViewUsage=y0;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,s){this._doc=t,this.jsonDoc=e,this.options=s;let r=t.getRoot(),n=r.listBuffers().length,a=r.listTextures().length;this.bufferURIGenerator=new yu(n>1,()=>s.basename||"buffer"),this.imageURIGenerator=new yu(a>1,i=>$0(t,i)||s.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let s={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},r=JSON.stringify(s);this.samplerDefIndexMap.has(r)||(this.samplerDefIndexMap.set(r,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(s));let n={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(r)},a=JSON.stringify(n);this.textureDefIndexMap.has(a)||(this.textureDefIndexMap.set(a,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(n));let i={index:this.textureDefIndexMap.get(a)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(s=>s.getName()==="attributes"&&s.getAttributes().key==="POSITION"||s.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,s){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let r=St.mimeTypeToExtension(s.getMimeType());t.uri=this.imageURIGenerator.createURI(s,r),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,s){let r=this.jsonDoc.resources;if(!(t in r)){r[t]=e;return}if(e===r[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let n=`Resource URI "${t}" already assigned to different data.`;if(!s){this.logger.warn(n);return}throw new Error(n)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let s of this._doc.getGraph().listParentEdges(t)){let{usage:r}=s.getAttributes();if(r)return r;s.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${s.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let s=this._accessorUsageMap.get(t);if(s&&s!==e)throw new Error(`Accessor with usage "${s}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},yu=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let s=this.basename(t);return this.counter[s]=this.counter[s]||1,`${s}_${this.counter[s]++}.${e}`}else return`${this.basename(t)}.${e}`}};function $0(t,e){let s=t.getGraph().listParentEdges(e).find(r=>r.getParent()!==t.getRoot());return s?s.getName().replace(/texture$/i,""):""}var{BufferViewUsage:ga}=Yt,{UNSIGNED_INT:Y0,UNSIGNED_SHORT:J0,UNSIGNED_BYTE:Q0}=ee.ComponentType,Z0=new Set(["Accessor","Buffer","Material","Mesh"]),ew=class{static write(t,e){let s=t.getGraph(),r=t.getRoot(),n={asset:{generator:`glTF-Transform ${vu}`,...r.getAsset()},extras:{...r.getExtras()}},a={json:n,resources:{}},i=new Yt(t,a,e),o=e.logger||xa.DEFAULT_INSTANCE,c=new Set(e.extensions.map(d=>d.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(d=>c.has(d.extensionName)).sort((d,g)=>d.extensionName>g.extensionName?1:-1),f=t.getRoot().listExtensionsRequired().filter(d=>c.has(d.extensionName)).sort((d,g)=>d.extensionName>g.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let d of l){let g=d.prewriteTypes.filter(p=>!Z0.has(p));g.length&&o.warn(`Prewrite hooks for some types (${g.join()}), requested by extension ${d.extensionName}, are unsupported. Please file an issue or a PR.`);for(let p of d.writeDependencies)d.install(p,e.dependencies[p])}function u(d,g,p,m){let w=[],v=0;for(let E of d){let S=i.createAccessorDef(E);S.bufferView=n.bufferViews.length;let T=E.getArray(),R=ae.pad(ae.toView(T));S.byteOffset=v,v+=R.byteLength,w.push(R),i.accessorIndexMap.set(E,n.accessors.length),n.accessors.push(S)}let x={buffer:g,byteOffset:p,byteLength:ae.concat(w).byteLength};return m&&(x.target=m),n.bufferViews.push(x),{buffers:w,byteLength:v}}function h(d,g,p){let m=d[0].getCount(),w=0;for(let T of d){let R=i.createAccessorDef(T);R.bufferView=n.bufferViews.length,R.byteOffset=w;let _=T.getElementSize(),I=T.getComponentSize();w+=ae.padNumber(_*I),i.accessorIndexMap.set(T,n.accessors.length),n.accessors.push(R)}let v=m*w,x=new ArrayBuffer(v),E=new DataView(x);for(let T=0;T<m;T++){let R=0;for(let _ of d){let I=_.getElementSize(),N=_.getComponentSize(),C=_.getComponentType(),B=_.getArray();for(let P=0;P<I;P++){let F=T*w+R+P*N,H=B[T*I+P];switch(C){case ee.ComponentType.FLOAT:E.setFloat32(F,H,!0);break;case ee.ComponentType.BYTE:E.setInt8(F,H);break;case ee.ComponentType.SHORT:E.setInt16(F,H,!0);break;case ee.ComponentType.UNSIGNED_BYTE:E.setUint8(F,H);break;case ee.ComponentType.UNSIGNED_SHORT:E.setUint16(F,H,!0);break;case ee.ComponentType.UNSIGNED_INT:E.setUint32(F,H,!0);break;case ee.ComponentType.FLOAT16:E.setFloat16(F,H,!0);break;case ee.ComponentType.FLOAT64:E.setFloat64(F,H,!0);break;default:throw new Error("Unexpected component type: "+C)}}R+=ae.padNumber(I*N)}}let S={buffer:g,byteOffset:p,byteLength:v,byteStride:w,target:Yt.BufferViewTarget.ARRAY_BUFFER};return n.bufferViews.push(S),{byteLength:v,buffers:[new Uint8Array(x)]}}function y(d,g,p){let m=[],w=0,v=new Map,x=-1/0,E=!1;for(let C of d){let B=i.createAccessorDef(C);n.accessors.push(B),i.accessorIndexMap.set(C,n.accessors.length-1);let P=[],F=[],H=[],$=new Array(C.getElementSize()).fill(0);for(let Y=0,te=C.getCount();Y<te;Y++)if(C.getElement(Y,H),!Re.eq(H,$,0)){x=Math.max(Y,x),P.push(Y);for(let W=0;W<H.length;W++)F.push(H[W])}let j=P.length,D={accessorDef:B,count:j};if(v.set(C,D),j===0)continue;j>C.getCount()/2&&(E=!0);let re=va[C.getComponentType()];D.indices=P,D.values=new re(F)}if(!Number.isFinite(x))return{buffers:m,byteLength:w};E&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let S=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,T=x<255?Q0:x<65535?J0:Y0,R={buffer:g,byteOffset:p+w,byteLength:0};for(let C of d){let B=v.get(C);if(B.count===0)continue;B.indicesByteOffset=R.byteLength;let P=ae.pad(ae.toView(new S(B.indices)));m.push(P),w+=P.byteLength,R.byteLength+=P.byteLength}n.bufferViews.push(R);let _=n.bufferViews.length-1,I={buffer:g,byteOffset:p+w,byteLength:0};for(let C of d){let B=v.get(C);if(B.count===0)continue;B.valuesByteOffset=I.byteLength;let P=ae.pad(ae.toView(B.values));m.push(P),w+=P.byteLength,I.byteLength+=P.byteLength}n.bufferViews.push(I);let N=n.bufferViews.length-1;for(let C of d){let B=v.get(C);B.count!==0&&(B.accessorDef.sparse={count:B.count,indices:{bufferView:_,byteOffset:B.indicesByteOffset,componentType:T},values:{bufferView:N,byteOffset:B.valuesByteOffset}})}return{buffers:m,byteLength:w}}if(n.accessors=[],n.bufferViews=[],n.samplers=[],n.textures=[],n.images=r.listTextures().map((d,g)=>{let p=i.createPropertyDef(d);d.getMimeType()&&(p.mimeType=d.getMimeType());let m=d.getImage();return m&&i.createImageData(p,m,d),i.imageIndexMap.set(d,g),p}),l.filter(d=>d.prewriteTypes.includes("Accessor")).forEach(d=>d.prewrite(i,"Accessor")),r.listAccessors().forEach(d=>{let g=i.accessorUsageGroupedByParent,p=i.accessorParents;if(i.accessorIndexMap.has(d))return;let m=i.getAccessorUsage(d);if(i.addAccessorToUsageGroup(d,m),g.has(m)){let w=s.listParents(d).find(v=>v.propertyType!=="Root");p.set(d,w)}}),l.filter(d=>d.prewriteTypes.includes("Buffer")).forEach(d=>d.prewrite(i,"Buffer")),(r.listAccessors().length>0||i.otherBufferViews.size>0||r.listTextures().length>0&&e.format==="GLB")&&r.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");n.buffers=[],r.listBuffers().forEach((d,g)=>{let p=i.createPropertyDef(d),m=i.accessorUsageGroupedByParent,w=d.listParents().filter(_=>_ instanceof ee),v=new Set(w.map(_=>i.accessorParents.get(_))),x=new Map(Array.from(v).map((_,I)=>[_,I])),E={};for(let _ of w){if(i.accessorIndexMap.has(_))continue;let I=i.getAccessorUsage(_),N=I;if(m.has(I)){let C=i.accessorParents.get(_);N+=`:${x.get(C)}`}E[N]||={usage:I,accessors:[]},E[N].accessors.push(_)}let S=[],T=n.buffers.length,R=0;for(let{usage:_,accessors:I}of Object.values(E))if(_===ga.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let N=h(I,T,R);R+=N.byteLength;for(let C of N.buffers)S.push(C)}else if(_===ga.ARRAY_BUFFER)for(let N of I){let C=h([N],T,R);R+=C.byteLength;for(let B of C.buffers)S.push(B)}else if(_===ga.SPARSE){let N=y(I,T,R);R+=N.byteLength;for(let C of N.buffers)S.push(C)}else if(_===ga.ELEMENT_ARRAY_BUFFER){let N=Yt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,C=u(I,T,R,N);R+=C.byteLength;for(let B of C.buffers)S.push(B)}else{let N=u(I,T,R);R+=N.byteLength;for(let C of N.buffers)S.push(C)}if(i.imageBufferViews.length&&g===0){for(let _=0;_<i.imageBufferViews.length;_++)if(n.bufferViews[n.images[_].bufferView].byteOffset=R,R+=i.imageBufferViews[_].byteLength,S.push(i.imageBufferViews[_]),R%8){let I=8-R%8;R+=I,S.push(new Uint8Array(I))}}if(i.otherBufferViews.has(d))for(let _ of i.otherBufferViews.get(d))n.bufferViews.push({buffer:T,byteOffset:R,byteLength:_.byteLength}),i.otherBufferViewsIndexMap.set(_,n.bufferViews.length-1),R+=_.byteLength,S.push(_);if(R){let _;e.format==="GLB"?_=Jt:(_=i.bufferURIGenerator.createURI(d,"bin"),p.uri=_),p.byteLength=R,i.assignResourceURI(_,ae.concat(S),!0)}n.buffers.push(p),i.bufferIndexMap.set(d,g)}),r.listAccessors().find(d=>!d.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(d=>d.prewriteTypes.includes("Material")).forEach(d=>d.prewrite(i,"Material")),n.materials=r.listMaterials().map((d,g)=>{let p=i.createPropertyDef(d);if(d.getAlphaMode()!==wa.AlphaMode.OPAQUE&&(p.alphaMode=d.getAlphaMode()),d.getAlphaMode()===wa.AlphaMode.MASK&&(p.alphaCutoff=d.getAlphaCutoff()),d.getDoubleSided()&&(p.doubleSided=!0),p.pbrMetallicRoughness={},Re.eq(d.getBaseColorFactor(),[1,1,1,1])||(p.pbrMetallicRoughness.baseColorFactor=d.getBaseColorFactor()),Re.eq(d.getEmissiveFactor(),[0,0,0])||(p.emissiveFactor=d.getEmissiveFactor()),d.getRoughnessFactor()!==1&&(p.pbrMetallicRoughness.roughnessFactor=d.getRoughnessFactor()),d.getMetallicFactor()!==1&&(p.pbrMetallicRoughness.metallicFactor=d.getMetallicFactor()),d.getBaseColorTexture()){let m=d.getBaseColorTexture(),w=d.getBaseColorTextureInfo();p.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(m,w)}if(d.getEmissiveTexture()){let m=d.getEmissiveTexture(),w=d.getEmissiveTextureInfo();p.emissiveTexture=i.createTextureInfoDef(m,w)}if(d.getNormalTexture()){let m=d.getNormalTexture(),w=d.getNormalTextureInfo(),v=i.createTextureInfoDef(m,w);d.getNormalScale()!==1&&(v.scale=d.getNormalScale()),p.normalTexture=v}if(d.getOcclusionTexture()){let m=d.getOcclusionTexture(),w=d.getOcclusionTextureInfo(),v=i.createTextureInfoDef(m,w);d.getOcclusionStrength()!==1&&(v.strength=d.getOcclusionStrength()),p.occlusionTexture=v}if(d.getMetallicRoughnessTexture()){let m=d.getMetallicRoughnessTexture(),w=d.getMetallicRoughnessTextureInfo();p.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(m,w)}return i.materialIndexMap.set(d,g),p}),l.filter(d=>d.prewriteTypes.includes("Mesh")).forEach(d=>d.prewrite(i,"Mesh")),n.meshes=r.listMeshes().map((d,g)=>{let p=i.createPropertyDef(d),m=null;return p.primitives=d.listPrimitives().map(w=>{let v={attributes:{}};v.mode=w.getMode();let x=w.getMaterial();x&&(v.material=i.materialIndexMap.get(x)),Object.keys(w.getExtras()).length&&(v.extras=w.getExtras());let E=w.getIndices();E&&(v.indices=i.accessorIndexMap.get(E));for(let S of w.listSemantics())v.attributes[S]=i.accessorIndexMap.get(w.getAttribute(S));for(let S of w.listTargets()){let T={};for(let R of S.listSemantics())T[R]=i.accessorIndexMap.get(S.getAttribute(R));v.targets=v.targets||[],v.targets.push(T)}return w.listTargets().length&&!m&&(m=w.listTargets().map(S=>S.getName())),v}),d.getWeights().length&&(p.weights=d.getWeights()),m&&(p.extras=p.extras||{},p.extras.targetNames=m),i.meshIndexMap.set(d,g),p}),n.cameras=r.listCameras().map((d,g)=>{let p=i.createPropertyDef(d);if(p.type=d.getType(),p.type===ka.Type.PERSPECTIVE){p.perspective={znear:d.getZNear(),zfar:d.getZFar(),yfov:d.getYFov()};let m=d.getAspectRatio();m!==null&&(p.perspective.aspectRatio=m)}else p.orthographic={znear:d.getZNear(),zfar:d.getZFar(),xmag:d.getXMag(),ymag:d.getYMag()};return i.cameraIndexMap.set(d,g),p}),n.nodes=r.listNodes().map((d,g)=>{let p=i.createPropertyDef(d);return Re.eq(d.getTranslation(),[0,0,0])||(p.translation=d.getTranslation()),Re.eq(d.getRotation(),[0,0,0,1])||(p.rotation=d.getRotation()),Re.eq(d.getScale(),[1,1,1])||(p.scale=d.getScale()),d.getWeights().length&&(p.weights=d.getWeights()),i.nodeIndexMap.set(d,g),p}),n.skins=r.listSkins().map((d,g)=>{let p=i.createPropertyDef(d),m=d.getInverseBindMatrices();m&&(p.inverseBindMatrices=i.accessorIndexMap.get(m));let w=d.getSkeleton();return w&&(p.skeleton=i.nodeIndexMap.get(w)),p.joints=d.listJoints().map(v=>i.nodeIndexMap.get(v)),i.skinIndexMap.set(d,g),p}),r.listNodes().forEach((d,g)=>{let p=n.nodes[g],m=d.getMesh();m&&(p.mesh=i.meshIndexMap.get(m));let w=d.getCamera();w&&(p.camera=i.cameraIndexMap.get(w));let v=d.getSkin();v&&(p.skin=i.skinIndexMap.get(v)),d.listChildren().length>0&&(p.children=d.listChildren().map(x=>i.nodeIndexMap.get(x)))}),n.animations=r.listAnimations().map((d,g)=>{let p=i.createPropertyDef(d),m=new Map;return p.samplers=d.listSamplers().map((w,v)=>{let x=i.createPropertyDef(w);return x.input=i.accessorIndexMap.get(w.getInput()),x.output=i.accessorIndexMap.get(w.getOutput()),x.interpolation=w.getInterpolation(),m.set(w,v),x}),p.channels=d.listChannels().map(w=>{let v=i.createPropertyDef(w);return v.sampler=m.get(w.getSampler()),v.target={node:i.nodeIndexMap.get(w.getTargetNode()),path:w.getTargetPath()},v}),i.animationIndexMap.set(d,g),p}),n.scenes=r.listScenes().map((d,g)=>{let p=i.createPropertyDef(d);return p.nodes=d.listChildren().map(m=>i.nodeIndexMap.get(m)),i.sceneIndexMap.set(d,g),p});let b=r.getDefaultScene();return b&&(n.scene=r.listScenes().indexOf(b)),n.extensionsUsed=l.map(d=>d.extensionName),n.extensionsRequired=f.map(d=>d.extensionName),l.forEach(d=>d.write(i)),tw(n),a}};function tw(t){let e=[];for(let s in t){let r=t[s];(Array.isArray(r)&&r.length===0||r===null||r===""||r&&typeof r=="object"&&Object.keys(r).length===0)&&e.push(s)}for(let s of e)delete t[s]}var sw=class{_logger=xa.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let s=wu(e)?this._binaryToJSON(e):{json:JSON.parse(ae.decodeText(e)),resources:{}};return await this._readResourcesExternal(s,this.dirname(t)),this._readResourcesInternal(s),s}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),q0.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(ae.assertView(t));this._readResourcesInternal(e);let s=e.json;if(s.buffers&&s.buffers.some(r=>rw(e,r)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(s.images&&s.images.some(r=>nw(e,r)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(ae.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return ew.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:s}=await this.writeJSON(t,{format:"GLB"}),r=new Uint32Array([1179937895,2,12]),n=JSON.stringify(e),a=ae.pad(ae.encodeText(n),32),i=ae.toView(new Uint32Array([a.byteLength,1313821514])),o=ae.concat([i,a]);r[r.length-1]+=o.byteLength;let c=Object.values(s)[0];if(!c||!c.byteLength)return ae.concat([ae.toView(r),o]);let l=ae.pad(c,0),f=ae.toView(new Uint32Array([l.byteLength,5130562])),u=ae.concat([f,l]);return r[r.length-1]+=u.byteLength,ae.concat([ae.toView(r),o,u])}async _readResourcesExternal(t,e){let s=t.json.images||[],r=t.json.buffers||[],n=[...s,...r].map(async a=>{let i=a.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&s.includes(a))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(n)}_readResourcesInternal(t){function e(s){if(s.uri){if(s.uri in t.resources){ae.assertView(t.resources[s.uri]);return}if(s.uri.match(/data:/)){let r=`__${j0()}.${tr.extension(s.uri)}`;t.resources[r]=ae.createBufferFromDataURI(s.uri),s.uri=r}}}(t.json.images||[]).forEach(s=>{if(s.bufferView===void 0&&s.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(s)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:s}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(r=>({...r}))),s&&(t.json.buffers=s.map(r=>({...r}))),t}_binaryToJSON(t){if(!wu(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let s=20,r=e[0],n=ae.decodeText(ae.toView(t,s,r)),a=JSON.parse(n),i=s+r;if(t.byteLength<=i)return{json:a,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:a,resources:{}};let c=o[0],l=ae.toView(t,i+8,c);return{json:a,resources:{[Jt]:l}}}};function rw(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function nw(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function wu(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var Uu=class extends sw{_fetchConfig;constructor(t=Ko.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let s=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await s.arrayBuffer());case"text":return s.text()}}resolve(t,e){return Ko.resolve(t,e)}dirname(t){return Ko.dirname(t)}};function aw(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var Fs=class{constructor(e,s,r,n){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+s,r),this._littleEndian=n,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),s=this._dataView.getUint32(this._offset+4,this._littleEndian),r=e+2**32*s;return this._offset+=8,r}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let s=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,s}_skip(e){return this._offset+=e,this}_scan(e,s=0){let r=this._offset,n=0;for(;this._dataView.getUint8(this._offset)!==s&&n<e;)n++,this._offset++;return n<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+r,n)}};var GT=new Uint8Array([0]),st=[171,75,84,88,32,50,48,187,13,10,26,10];function Du(t){return new TextDecoder().decode(t)}function Sa(t){let e=new Uint8Array(t.buffer,t.byteOffset,st.length);if(e[0]!==st[0]||e[1]!==st[1]||e[2]!==st[2]||e[3]!==st[3]||e[4]!==st[4]||e[5]!==st[5]||e[6]!==st[6]||e[7]!==st[7]||e[8]!==st[8]||e[9]!==st[9]||e[10]!==st[10]||e[11]!==st[11])throw new Error("Missing KTX 2.0 identifier.");let s=aw(),r=17*Uint32Array.BYTES_PER_ELEMENT,n=new Fs(t,st.length,r,!0);s.vkFormat=n._nextUint32(),s.typeSize=n._nextUint32(),s.pixelWidth=n._nextUint32(),s.pixelHeight=n._nextUint32(),s.pixelDepth=n._nextUint32(),s.layerCount=n._nextUint32(),s.faceCount=n._nextUint32(),s.levelCount=n._nextUint32(),s.supercompressionScheme=n._nextUint32();let a=n._nextUint32(),i=n._nextUint32(),o=n._nextUint32(),c=n._nextUint32(),l=n._nextUint64(),f=n._nextUint64(),u=Math.max(s.levelCount,1)*3*8,h=new Fs(t,st.length+r,u,!0);for(let U=0,q=Math.max(s.levelCount,1);U<q;U++)s.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+h._nextUint64(),h._nextUint64()),uncompressedByteLength:h._nextUint64()});let y=new Fs(t,a,i,!0);y._skip(4);let b=y._nextUint16(),d=y._nextUint16(),g=y._nextUint16(),p=y._nextUint16(),m=y._nextUint8(),w=y._nextUint8(),v=y._nextUint8(),x=y._nextUint8(),E=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],S=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],R={vendorId:b,descriptorType:d,versionNumber:g,colorModel:m,colorPrimaries:w,transferFunction:v,flags:x,texelBlockDimension:E,bytesPlane:S,samples:[]},N=(p/4-6)/4;for(let U=0;U<N;U++){let q={bitOffset:y._nextUint16(),bitLength:y._nextUint8(),channelType:y._nextUint8(),samplePosition:[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};q.channelType&64?(q.sampleLower=y._nextInt32(),q.sampleUpper=y._nextInt32()):(q.sampleLower=y._nextUint32(),q.sampleUpper=y._nextUint32()),R.samples[U]=q}s.dataFormatDescriptor.length=0,s.dataFormatDescriptor.push(R);let C=new Fs(t,o,c,!0);for(;C._offset<c;){let U=C._nextUint32(),q=C._scan(U),se=Du(q);if(s.keyValue[se]=C._nextUint8Array(U-q.byteLength-1),se.match(/^ktx/i)){let me=Du(s.keyValue[se]);s.keyValue[se]=me.substring(0,me.lastIndexOf("\0"))}let oe=U%4?4-U%4:0;C._skip(oe)}if(f<=0)return s;let B=new Fs(t,l,f,!0),P=B._nextUint16(),F=B._nextUint16(),H=B._nextUint32(),$=B._nextUint32(),j=B._nextUint32(),D=B._nextUint32(),re=[];for(let U=0,q=Math.max(s.levelCount,1);U<q;U++)re.push({imageFlags:B._nextUint32(),rgbSliceByteOffset:B._nextUint32(),rgbSliceByteLength:B._nextUint32(),alphaSliceByteOffset:B._nextUint32(),alphaSliceByteLength:B._nextUint32()});let Y=l+B._offset,te=Y+H,W=te+$,ge=W+j,de=new Uint8Array(t.buffer,t.byteOffset+Y,H),le=new Uint8Array(t.buffer,t.byteOffset+te,$),Z=new Uint8Array(t.buffer,t.byteOffset+W,j),O=new Uint8Array(t.buffer,t.byteOffset+ge,D);return s.globalData={endpointCount:P,selectorCount:F,imageDescs:re,endpointsData:de,selectorsData:le,tablesData:Z,extendedData:O},s}var Zt="EXT_mesh_gpu_instancing",jt="EXT_mesh_features",it="EXT_meshopt_compression",ne="EXT_structural_metadata",Ea="EXT_texture_webp",Aa="EXT_texture_avif",uw="KHR_accessor_float16",fw="KHR_accessor_float64",Pe="KHR_draco_mesh_compression",Lt="KHR_lights_punctual",es="KHR_materials_anisotropy",ts="KHR_materials_clearcoat",ss="KHR_materials_diffuse_transmission",rs="KHR_materials_dispersion",ns="KHR_materials_emissive_strength",as="KHR_materials_ior",is="KHR_materials_iridescence",os="KHR_materials_pbrSpecularGlossiness",cs="KHR_materials_sheen",ls="KHR_materials_specular",ds="KHR_materials_transmission",sr="KHR_materials_unlit",us="KHR_materials_volume",dt="KHR_materials_variants",zu="KHR_mesh_primitive_restart",Gu="KHR_mesh_quantization",fs="KHR_node_visibility",Ta="KHR_texture_basisu",hs="KHR_texture_transform",vt="KHR_xmp_json_ld",hw=class extends ce{static EXTENSION_NAME=jt;init(){this.extensionName=jt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},pw=class extends ce{static EXTENSION_NAME=jt;init(){this.extensionName=jt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new _e(this.graph,"textureInfo");return t.setMinFilter(_e.MagFilter.NEAREST),t.setMagFilter(_e.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},bw=class extends ce{static EXTENSION_NAME=jt;init(){this.extensionName=jt,this.propertyType="Features",this.parentTypes=[K.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new Ee([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},Xr=jt,sc=class extends ke{extensionName=jt;static EXTENSION_NAME=jt;createFeatures(){return new bw(this.document.getGraph())}createFeatureID(){return new hw(this.document.getGraph())}createFeatureIDTexture(){return new pw(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,s)=>{(e.primitives||[]).forEach((r,n)=>{this._readPrimitive(t,s,r,n)})}),this}_readPrimitive(t,e,s,r){if(!s.extensions||!s.extensions[Xr])return;let n=this.createFeatures(),a=s.extensions[Xr];for(let i of a.featureIds){let o=gw(this.document,this,t,i);n.addFeatureID(o)}t.meshes[e].listPrimitives()[r].setExtension(Xr,n)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let s of this.document.getRoot().listMeshes()){let r=e[t.meshIndexMap.get(s)];s.listPrimitives().forEach((n,a)=>{let i=r.primitives[a];this._writePrimitive(t,n,i)})}return this}_writePrimitive(t,e,s){let r=e.getExtension(Xr);if(!r)return;let n={featureIds:[]};r.listFeatureIDs().forEach(a=>{n.featureIds.push(yw(this.document,t,a))}),s.extensions=s.extensions||{},s.extensions[Xr]=n}};function gw(t,e,s,r){let n=e.createFeatureID().setFeatureCount(r.featureCount);r.nullFeatureId!==void 0&&n.setNullFeatureID(r.nullFeatureId),r.label!==void 0&&n.setLabel(r.label),r.attribute!==void 0&&n.setAttribute(r.attribute);let a=r.texture;if(a!==void 0){let i=mw(e,s,a);n.setTexture(i)}if(r.propertyTable!==void 0){let i=t.getRoot().getExtension(ne).listPropertyTables();n.setPropertyTable(i[r.propertyTable])}return n}function mw(t,e,s){let r=t.createFeatureIDTexture(),{json:n}=e.jsonDoc;if(s.channels&&r.setChannels(s.channels),s.index!==void 0){let a=n.textures[s.index].source;r.setTexture(e.textures[a]),e.setTextureInfo(r.getTextureInfo(),s)}return r}function yw(t,e,s){let r=t.getRoot(),n={featureCount:s.getFeatureCount()};if(s.getNullFeatureID()!=null&&(n.nullFeatureId=s.getNullFeatureID()),s.getLabel()&&(n.label=s.getLabel()),s.getAttribute()!=null&&(n.attribute=s.getAttribute()),s.getTexture()){let a=s.getTexture(),i=a.getTexture(),o=a.getTextureInfo();n.texture=e.createTextureInfoDef(i,o);let c=a.getChannels();Re.eq(c,[0])||(n.texture.channels=c)}if(s.getPropertyTable()){let a=r.getExtension(ne),i=s.getPropertyTable();n.propertyTable=a.listPropertyTables().indexOf(i)}return n}var Zo="INSTANCE_ATTRIBUTE",ww=class extends ce{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="InstancedMesh",this.parentTypes=[K.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Le})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:Zo})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},vw=class extends ke{static EXTENSION_NAME=Zt;extensionName=Zt;prewriteTypes=[K.ACCESSOR];createInstancedMesh(){return new ww(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let r=e.extensions[Zt],n=this.createInstancedMesh();for(let a in r.attributes)n.setAttribute(a,t.accessors[r.attributes[a]]);t.nodes[s].setExtension(Zt,n)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(Zo);for(let e of this.properties)for(let s of e.listAttributes())t.addAccessorToUsageGroup(s,Zo);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(s=>{let r=s.getExtension(Zt);if(r){let n=t.nodeIndexMap.get(s),a=e.json.nodes[n],i={attributes:{}};r.listSemantics().forEach(o=>{let c=r.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),a.extensions=a.extensions||{},a.extensions[Zt]=i}}),this}},xw=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function Mw(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[it].fallback}var{BYTE:kw,SHORT:Ku,FLOAT:Sw}=ee.ComponentType,{encodeNormalizedInt:Vu,decodeNormalizedInt:ec}=Re;function Ew(t,e,s,r){let{filter:n,bits:a}=r,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(s!=="ATTRIBUTES")return i;if(n!=="NONE"){let o=t.getNormalized()?Aw(t):new Float32Array(i.array);switch(n){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=Sw,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,a);break;case"OCTAHEDRAL":i.byteStride=a>8?8:4,i.componentType=a>8?Ku:kw,i.normalized=!0,o=t.getElementSize()===3?Iw(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,a);break;case"QUATERNION":i.byteStride=8,i.componentType=Ku,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,a);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>ec(c,t.getComponentType())),i.max=i.max.map(c=>ec(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>Vu(c,i.componentType)),i.max=i.max.map(c=>Vu(c,i.componentType)))}else i.byteStride%4&&(i.array=Tw(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function Aw(t){let e=t.getComponentType(),s=t.getArray(),r=new Float32Array(s.length);for(let n=0;n<s.length;n++)r[n]=ec(s[n],e);return r}function Tw(t,e){let s=ae.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,r=t.length/e,n=new t.constructor(r*s);for(let a=0;a*e<t.length;a++)for(let i=0;i<e;i++)n[a*s+i]=t[a*e+i];return n}function Iw(t){let e=new Float32Array(t.length*4/3);for(let s=0,r=t.length/3;s<r;s++)e[s*4]=t[s*3],e[s*4+1]=t[s*3+1],e[s*4+2]=t[s*3+2];return e}function _w(t,e){return e===Yt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(s=>s instanceof Wr&&s.getMode()===Wr.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function Rw(t,e){let s=e.getGraph().listParentEdges(t).filter(r=>!(r.getParent()instanceof Yo));for(let r of s){let n=r.getName(),a=r.getAttributes().key||"",i=r.getParent().propertyType===K.PRIMITIVE_TARGET;if(n==="indices")return{filter:"NONE"};if(n==="attributes"){if(a==="POSITION")return{filter:"NONE"};if(a==="TEXCOORD_0")return{filter:"NONE"};if(a.startsWith("JOINTS_"))return{filter:"NONE"};if(a.startsWith("WEIGHTS_"))return{filter:"NONE"};if(a==="NORMAL"||a==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(n==="output"){let o=cf(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(n==="input")return{filter:"NONE"};if(n==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function cf(t){for(let e of t.listParents())if(e instanceof Ma){for(let s of e.listParents())if(s instanceof $o)return s.getTargetPath()}return null}var Hu={method:"quantize"},rc=class extends ke{extensionName=it;prereadTypes=[K.BUFFER,K.PRIMITIVE];prewriteTypes=[K.BUFFER,K.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=it;static EncoderMethod=xw;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=Hu;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...Hu,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${it}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${it}]: Missing WASM support.`)}return e===K.BUFFER?this._prereadBuffers(t):e===K.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((s,r)=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let n=s.extensions[it],a=n.byteOffset||0,i=n.byteLength||0,o=n.count,c=n.byteStride,l=new Uint8Array(o*c),f=e.json.buffers[n.buffer],u=f.uri?e.resources[f.uri]:e.resources[Jt],h=ae.toView(u,a,i);this._decoder.decodeGltfBuffer(l,o,c,h,n.mode,n.filter),t.bufferViews[r]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(s=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let r=s.extensions[it],n=t.buffers[r.buffer],a=t.buffers[s.buffer],i=e.json.buffers[s.buffer];Mw(i)&&this._decoderFallbackBufferMap.set(a,n)})}read(t){if(!this.isRequired())return this;for(let[e,s]of this._decoderFallbackBufferMap){for(let r of e.listParents())r instanceof ee&&r.swap(e,s);e.dispose()}return this}prewrite(t,e){return e===K.ACCESSOR?this._prewriteAccessors(t):e===K.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,s=this._encoder,r=this._encoderOptions,n=this.document.getGraph(),a=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(a),o=1,c=new Map,l=f=>{for(let u of n.listParents(f)){if(u.propertyType===K.ROOT)continue;let h=c.get(f);return h===void 0&&c.set(f,h=o++),h}return-1};this._encoderFallbackBuffer=a,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let f of this.document.getRoot().listAccessors()){if(cf(f)==="weights"||f.getSparse())continue;let u=t.getAccessorUsage(f),h=t.accessorUsageGroupedByParent.has(u)?l(f):null,y=_w(f,u),b=r.method==="filter"?Rw(f,this.document):{filter:"NONE"},d=Ew(f,s,y,b),{array:g,byteStride:p}=d,m=f.getBuffer();if(!m)throw new Error(`${it}: Missing buffer for accessor.`);let w=this.document.getRoot().listBuffers().indexOf(m),v=[u,h,y,b.filter,p,w].join(":"),x=this._encoderBufferViews[v],E=this._encoderBufferViewData[v],S=this._encoderBufferViewAccessors[v];(!x||!E)&&(S=this._encoderBufferViewAccessors[v]=[],E=this._encoderBufferViewData[v]=[],x=this._encoderBufferViews[v]={buffer:i,target:Yt.USAGE_TO_TARGET[u],byteOffset:0,byteLength:0,byteStride:u===Yt.BufferViewUsage.ARRAY_BUFFER?p:void 0,extensions:{[it]:{buffer:w,byteOffset:0,byteLength:0,mode:y,filter:b.filter!=="NONE"?b.filter:void 0,byteStride:p,count:0}}});let T=t.createAccessorDef(f);T.componentType=d.componentType,T.normalized=d.normalized,T.byteOffset=x.byteLength,T.min&&d.min&&(T.min=d.min),T.max&&d.max&&(T.max=d.max),t.accessorIndexMap.set(f,e.accessors.length),e.accessors.push(T),S.push(T),E.push(new Uint8Array(g.buffer,g.byteOffset,g.byteLength)),x.byteLength+=g.byteLength,x.extensions.EXT_meshopt_compression.count+=f.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let s in this._encoderBufferViews){let r=this._encoderBufferViews[s],n=this._encoderBufferViewData[s],a=this.document.getRoot().listBuffers()[r.extensions[it].buffer],i=t.otherBufferViews.get(a)||[],{count:o,byteStride:c,mode:l}=r.extensions[it],f=ae.concat(n),u=e.encodeGltfBuffer(f,o,c,l),h=ae.pad(u);r.extensions[it].byteLength=u.byteLength,n.length=0,n.push(h),i.push(h),t.otherBufferViews.set(a,i)}}write(t){let e=0;for(let a in this._encoderBufferViews){let i=this._encoderBufferViews[a],o=this._encoderBufferViewData[a][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[a];for(let y of l)y.bufferView=c;let f=t.jsonDoc.json.bufferViews[c],u=f.byteOffset||0;Object.assign(f,i),f.byteOffset=e;let h=f.extensions[it];h.byteOffset=u,e+=ae.padNumber(i.byteLength)}let s=this._encoderFallbackBuffer,r=t.bufferIndexMap.get(s),n=t.jsonDoc.json.buffers[r];return n.byteLength=e,n.extensions={[it]:{fallback:!0}},s.dispose(),this}},Cw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="StructuralMetadata",this.parentTypes=[K.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new Ve,propertyTextures:new Ve,propertyAttributes:new Ve})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},Nw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Le,enums:new Le})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},Bw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Le})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Ow=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},Pw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new Ve})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},Fw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},Lw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Le})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},jw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Uw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Le})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Dw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new _e(this.graph,"textureInfo");return t.setMinFilter(_e.MagFilter.NEAREST),t.setMagFilter(_e.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},zw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Le})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Gw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Kw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="NodeStructuralMetadata",this.parentTypes=[K.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},Vw=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[K.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new Ve,propertyAttributes:new Ve})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},Hw=class extends ke{extensionName=ne;static EXTENSION_NAME=ne;prewriteTypes=[K.BUFFER];prereadTypes=[K.SCENE];createStructuralMetadata(){return new Cw(this.document.getGraph())}createSchema(){return new Nw(this.document.getGraph())}createClass(){return new Bw(this.document.getGraph())}createClassProperty(){return new Ow(this.document.getGraph())}createEnum(){return new Pw(this.document.getGraph())}createEnumValue(){return new Fw(this.document.getGraph())}createPropertyTable(){return new Lw(this.document.getGraph())}createPropertyTableProperty(){return new jw(this.document.getGraph())}createPropertyTexture(){return new Uw(this.document.getGraph())}createPropertyTextureProperty(){return new Dw(this.document.getGraph())}createPropertyAttribute(){return new zw(this.document.getGraph())}createPropertyAttributeProperty(){return new Gw(this.document.getGraph())}createNodeStructuralMetadata(){return new Kw(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new Vw(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:s}=t.jsonDoc,r=s.extensions[ne],n=qw(this,t,r);return e.setExtension(ne,n),(s.meshes||[]).forEach((a,i)=>{let o=t.meshes[i].listPrimitives();(a.primitives||[]).forEach((c,l)=>{let f=o[l];this._readPrimitive(n,f,c)})}),(s.nodes||[]).forEach((a,i)=>{this._readNode(t.nodes[i],a)}),this}_readPrimitive(t,e,s){if(!s.extensions||!s.extensions.EXT_structural_metadata)return;let r=this.createMeshPrimitiveStructuralMetadata(),n=s.extensions[ne],a=t.listPropertyTextures(),i=n.propertyTextures||[];for(let l of i){let f=a[l];r.addPropertyTexture(f)}let o=t.listPropertyAttributes(),c=n.propertyAttributes||[];for(let l of c){let f=o[l];r.addPropertyAttribute(f)}e.setExtension(ne,r)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let s=e.extensions[ne],r=this.createNodeStructuralMetadata().setClass(s.class).setProperties(s.properties);t.setExtension(ne,r)}write(t){let e=this.document.getRoot(),s=e.getExtension(ne);if(!s)return this;let r=t.jsonDoc.json,n=nv(t,s);r.extensions=r.extensions||{},r.extensions[ne]=n;let a=e.listMeshes(),i=r.meshes;if(i)for(let l of a){let f=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((u,h)=>{let y=f.primitives[h];this._writePrimitive(s,u,y)})}let o=e.listNodes(),c=r.nodes;if(c)for(let l of o){let f=t.nodeIndexMap.get(l);this._writeNode(l,c[f])}return this}_writePrimitive(t,e,s){let r=e.getExtension(ne);if(!r)return;let n=t.listPropertyTextures(),a=t.listPropertyAttributes(),i,o,c=r.listPropertyTextures();if(c.length>0){i=[];for(let u of c){let h=n.indexOf(u);if(h>=0)i.push(h);else throw new Error(`${ne}: Invalid property texture in mesh primitive`)}}let l=r.listPropertyAttributes();if(l.length>0){o=[];for(let u of l){let h=a.indexOf(u);if(h>=0)o.push(h);else throw new Error(`${ne}: Invalid property attribute in mesh primitive`)}}let f={propertyTextures:i,propertyAttributes:o};s.extensions=s.extensions||{},s.extensions[ne]=f}_writeNode(t,e){let s=t.getExtension("EXT_structural_metadata");s&&(e.extensions=e.extensions||{},e.extensions[ne]={class:s.getClass(),properties:s.getProperties()})}prewrite(t,e){return e===K.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,s=e.getRoot().getExtension(ne);t.jsonDoc.json.bufferViews||=[];for(let r of s.listPropertyTables())for(let n of r.listPropertyValues()){let a=gv(e,t);a.push(n.getValues());let i=n.getArrayOffsets();i&&a.push(i);let o=n.getStringOffsets();o&&a.push(o)}}};function qw(t,e,s){let r=t.createStructuralMetadata();if(s.schema!==void 0){let o=Ww(t,s.schema);r.setSchema(o)}else if(s.schemaUri){let o=s.schemaUri;r.setSchemaUri(o)}let n=s.propertyTextures||[];for(let o of n){let c=Qw(t,e,o);r.addPropertyTexture(c)}let a=s.propertyTables||[];for(let o of a){let c=ev(t,e,o);r.addPropertyTable(c)}let i=s.propertyAttributes||[];for(let o of i){let c=sv(t,o);r.addPropertyAttribute(c)}return r}function Ww(t,e){let s=t.createSchema().setId(e.id);e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.version!==void 0&&s.setVersion(e.version);let r=e.classes||{};for(let a of Object.keys(r)){let i=r[a];s.setClass(a,Xw(t,i))}let n=e.enums||{};for(let a of Object.keys(n))s.setEnum(a,Yw(t,n[a]));return s}function Xw(t,e){let s=t.createClass();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description);let r=e.properties||{};for(let n of Object.keys(r)){let a=$w(t,r[n]);s.setProperty(n,a)}return s}function $w(t,e){let s=t.createClassProperty().setType(e.type);return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.componentType!==void 0&&s.setComponentType(e.componentType),e.enumType!==void 0&&s.setEnumType(e.enumType),e.array!==void 0&&s.setArray(e.array),e.count!==void 0&&s.setCount(e.count),e.normalized!==void 0&&s.setNormalized(e.normalized),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),e.required!==void 0&&s.setRequired(e.required),e.noData!==void 0&&s.setNoData(e.noData),e.default!==void 0&&s.setDefault(e.default),s}function Yw(t,e){let s=t.createEnum();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.valueType!==void 0&&s.setValueType(e.valueType);let r=e.values||{};for(let n of r)s.addEnumValue(Jw(t,n));return s}function Jw(t,e){let s=t.createEnumValue();return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.value!==void 0&&s.setValue(e.value),s}function Qw(t,e,s){let r=t.createPropertyTexture();r.setClass(s.class),s.name!==void 0&&r.setName(s.name);let n=s.properties||{};for(let a of Object.keys(n)){let i=Zw(t,e,n[a]);r.setProperty(a,i)}return r}function Zw(t,e,s){let r=t.createPropertyTextureProperty(),n=e.jsonDoc.json.textures||[];s.channels&&r.setChannels(s.channels);let a=n[s.index].source;if(a!==void 0){let i=e.textures[a];r.setTexture(i);let o=r.getTextureInfo();o&&e.setTextureInfo(o,s)}return s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function ev(t,e,s){let r=t.createPropertyTable().setClass(s.class).setCount(s.count);s.name!==void 0&&r.setName(s.name);let n=s.properties||{};for(let a of Object.keys(n)){let i=tv(t,e,n[a]);r.setProperty(a,i)}return r}function tv(t,e,s){let r=t.createPropertyTableProperty(),n=Jo(e,s.values);if(r.setValues(n),s.arrayOffsets!==void 0){let a=Jo(e,s.arrayOffsets);r.setArrayOffsets(a)}if(s.stringOffsets!==void 0){let a=Jo(e,s.stringOffsets);r.setStringOffsets(a)}return s.arrayOffsetType!==void 0&&r.setArrayOffsetType(s.arrayOffsetType),s.stringOffsetType!==void 0&&r.setStringOffsetType(s.stringOffsetType),s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function sv(t,e){let s=t.createPropertyAttribute();s.setClass(e.class),e.name!==void 0&&s.setName(e.name);let r=e.properties||{};for(let n of Object.keys(r)){let a=rv(t,r[n]);s.setProperty(n,a)}return s}function rv(t,e){let s=t.createPropertyAttributeProperty();return s.setAttribute(e.attribute),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),s}function nv(t,e){let s={},r=e.getSchema();r&&(s.schema=av(r));let n=e.getSchemaUri();n&&(s.schemaUri=n);let a=e.listPropertyTables();if(a.length>0){let c=[];for(let l of a){let f=dv(t,l);c.push(f)}s.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let f=pv(t,l);c.push(f)}s.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let f=fv(l);c.push(f)}s.propertyAttributes=c}return s}function av(t){let e={id:t.getId()},s=t.listClassKeys();if(s.length>0){e.classes={};for(let n of s){let a=iv(t.getClass(n));e.classes[n]=a}}let r=t.listEnumKeys();if(r.length>0){e.enums={};for(let n of r){let a=cv(t.getEnum(n));e.enums[n]=a}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function iv(t){let e={},s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let n=t.getProperty(r);e.properties[r]=ov(n)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function ov(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function cv(t){let e={values:t.listValues().map(lv)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function lv(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function dv(t,e){let s={class:e.getClass(),count:e.getCount()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let n of r){let a=uv(t,e.getProperty(n));s.properties[n]=a}}return s}function uv(t,e){let s=e.getValues(),r={values:t.otherBufferViewsIndexMap.get(s)};if(e.getArrayOffsets()){let n=e.getArrayOffsets();r.arrayOffsets=t.otherBufferViewsIndexMap.get(n)}if(e.getStringOffsets()){let n=e.getStringOffsets();r.stringOffsets=t.otherBufferViewsIndexMap.get(n)}return e.getArrayOffsetType()!=null&&(r.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(r.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(r.offset=e.getOffset()),e.getScale()!=null&&(r.scale=e.getScale()),e.getMax()!=null&&(r.max=e.getMax()),e.getMin()!=null&&(r.min=e.getMin()),r}function fv(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let n=hv(t.getProperty(r));e.properties[r]=n}}return e}function hv(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function pv(t,e){let s={class:e.getClass()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let n of r){let a=bv(t,e.getProperty(n));s.properties[n]=a}}return s}function bv(t,e){let s=e.getTexture(),r=e.getTextureInfo(),n=e.getChannels(),a=t.createTextureInfoDef(s,r);return Re.eq(n,[0])||(a.channels=n),e.getOffset()!=null&&(a.offset=e.getOffset()),e.getScale()!=null&&(a.scale=e.getScale()),e.getMax()!=null&&(a.max=e.getMax()),e.getMin()!=null&&(a.min=e.getMin()),a}function Jo(t,e){let s=t.jsonDoc,r=s.json.buffers||[],n=(s.json.bufferViews||[])[e],a=r[n.buffer],i=a.uri?s.resources[a.uri]:s.resources[Jt],o=n.byteOffset||0,c=n.byteLength;return i.slice(o,o+c)}function gv(t,e){let s=t.getRoot().listBuffers()[0],r=e.otherBufferViews.get(s);return r||(r=[],e.otherBufferViews.set(s,r)),r}var mv=class{match(t){return t.length>=12&&ae.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),s=qu(e,0);if(!s)return null;let r=s.end;for(;s=qu(e,r);)if(s.type==="meta")r=s.start+4;else if(s.type==="iprp"||s.type==="ipco")r=s.start;else{if(s.type==="ispe")return[e.getUint32(s.start+4),e.getUint32(s.start+8)];if(s.type==="mdat")break;r=s.end}return null}getChannels(t){return 4}},yv=class extends ke{extensionName=Aa;prereadTypes=[K.TEXTURE];static EXTENSION_NAME=Aa;static register(){St.registerFormat("image/avif",new mv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Aa].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/avif"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[Aa]={source:n.source},delete n.source)})}}),this}};function qu(t,e){if(t.byteLength<4+e)return null;let s=t.getUint32(e);return t.byteLength<s+e||s<8?null:{type:ae.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+s}}var wv=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=ae.decodeText(t.slice(0,4)),s=ae.decodeText(t.slice(8,12));if(e!=="RIFF"||s!=="WEBP")return null;let r=new DataView(t.buffer,t.byteOffset),n=12;for(;n<r.byteLength;){let a=ae.decodeText(new Uint8Array([r.getUint8(n),r.getUint8(n+1),r.getUint8(n+2),r.getUint8(n+3)])),i=r.getUint32(n+4,!0);if(a==="VP8 ")return[r.getInt16(n+14,!0)&16383,r.getInt16(n+16,!0)&16383];if(a==="VP8L"){let o=r.getUint8(n+9),c=r.getUint8(n+10),l=r.getUint8(n+11),f=r.getUint8(n+12);return[1+((c&63)<<8|o),1+((f&15)<<10|l<<2|(c&192)>>6)]}n+=8+i+i%2}return null}getChannels(t){return 4}},vv=class extends ke{extensionName=Ea;prereadTypes=[K.TEXTURE];static EXTENSION_NAME=Ea;static register(){St.registerFormat("image/webp",new wv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Ea].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/webp"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[Ea]={source:n.source},delete n.source)})}}),this}},Wu=uw,xv=class extends ke{extensionName=Wu;static EXTENSION_NAME=Wu;read(t){return this}write(t){return this}},Xu=fw,Mv=class extends ke{extensionName=Xu;static EXTENSION_NAME=Xu;read(t){return this}write(t){return this}},ze,lf,df;function kv(t,e){let s=new ze.DecoderBuffer;try{if(s.Init(e,e.length),t.GetEncodedGeometryType(s)!==ze.TRIANGULAR_MESH)throw new Error(`[${Pe}] Unknown geometry type.`);let r=new ze.Mesh;if(!t.DecodeBufferToMesh(s,r).ok()||r.ptr===0)throw new Error(`[${Pe}] Decoding failure.`);return r}finally{ze.destroy(s)}}function Sv(t,e){let s=e.num_faces()*3,r,n;if(e.num_points()<=65534){let a=s*Uint16Array.BYTES_PER_ELEMENT;r=ze._malloc(a),t.GetTrianglesUInt16Array(e,a,r),n=new Uint16Array(ze.HEAPU16.buffer,r,s).slice()}else{let a=s*Uint32Array.BYTES_PER_ELEMENT;r=ze._malloc(a),t.GetTrianglesUInt32Array(e,a,r),n=new Uint32Array(ze.HEAPU32.buffer,r,s).slice()}return ze._free(r),n}function Ev(t,e,s,r){let n=df[r.componentType],a=lf[r.componentType],i=s.num_components(),o=e.num_points()*i,c=o*a.BYTES_PER_ELEMENT,l=ze._malloc(c);t.GetAttributeDataArrayForAllPoints(e,s,n,c,l);let f=new a(ze.HEAPF32.buffer,l,o).slice();return ze._free(l),f}function Av(t){ze=t,lf={[ee.ComponentType.FLOAT]:Float32Array,[ee.ComponentType.UNSIGNED_INT]:Uint32Array,[ee.ComponentType.UNSIGNED_SHORT]:Uint16Array,[ee.ComponentType.UNSIGNED_BYTE]:Uint8Array,[ee.ComponentType.SHORT]:Int16Array,[ee.ComponentType.BYTE]:Int8Array},df={[ee.ComponentType.FLOAT]:ze.DT_FLOAT32,[ee.ComponentType.UNSIGNED_INT]:ze.DT_UINT32,[ee.ComponentType.UNSIGNED_SHORT]:ze.DT_UINT16,[ee.ComponentType.UNSIGNED_BYTE]:ze.DT_UINT8,[ee.ComponentType.SHORT]:ze.DT_INT16,[ee.ComponentType.BYTE]:ze.DT_INT8}}var ht,Tv=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),uf={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},$u={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:uf,quantizationVolume:"mesh"};function Iv(t){ht=t}function _v(t,e=$u){let s={...$u,...e};s.quantizationBits={...uf,...e.quantizationBits};let r=new ht.MeshBuilder,n=new ht.Mesh,a=new ht.ExpertEncoder(n),i={},o=new ht.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let d of t.listSemantics()){let g=t.getAttribute(d);if(g.getSparse()){l=!0;continue}let p=Rv(d),m=Cv(r,g.getComponentType(),n,ht[p],g.getCount(),g.getElementSize(),g.getArray());if(m===-1)throw new Error(`Error compressing "${d}" attribute.`);if(i[d]=m,s.quantizationVolume==="mesh"||d!=="POSITION")a.SetAttributeQuantization(m,s.quantizationBits[p]);else if(typeof s.quantizationVolume=="object"){let{quantizationVolume:w}=s,v=Math.max(w.max[0]-w.min[0],w.max[1]-w.min[1],w.max[2]-w.min[2]);a.SetAttributeExplicitQuantization(m,s.quantizationBits[p],g.getElementSize(),w.min,v)}else throw new Error("Invalid quantization volume state.")}let f=t.getIndices();if(!f)throw new tc("Primitive must have indices.");r.AddFacesToMesh(n,f.getCount()/3,f.getArray()),a.SetSpeedOptions(s.encodeSpeed,s.decodeSpeed),a.SetTrackEncodedProperties(!0),s.method===0||c||l?a.SetEncodingMethod(ht.MESH_SEQUENTIAL_ENCODING):a.SetEncodingMethod(ht.MESH_EDGEBREAKER_ENCODING);let u=a.EncodeToDracoBuffer(!(c||l),o);if(u<=0)throw new tc("Error applying Draco compression.");let h=new Uint8Array(u);for(let d=0;d<u;++d)h[d]=o.GetValue(d);let y=a.GetNumberOfEncodedPoints(),b=a.GetNumberOfEncodedFaces()*3;return ht.destroy(o),ht.destroy(n),ht.destroy(r),ht.destroy(a),{numVertices:y,numIndices:b,data:h,attributeIDs:i}}function Rv(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function Cv(t,e,s,r,n,a,i){switch(e){case ee.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(s,r,n,a,i);case ee.ComponentType.BYTE:return t.AddInt8Attribute(s,r,n,a,i);case ee.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(s,r,n,a,i);case ee.ComponentType.SHORT:return t.AddInt16Attribute(s,r,n,a,i);case ee.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(s,r,n,a,i);case ee.ComponentType.FLOAT:return t.AddFloatAttribute(s,r,n,a,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var tc=class extends Error{},Nv=class extends ke{extensionName=Pe;prereadTypes=[K.PRIMITIVE];prewriteTypes=[K.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Pe;static EncoderMethod=Tv;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,Av(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,Iv(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Pe}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),s=t.jsonDoc,r=new Map;try{let n=s.json.meshes||[];for(let a of n)for(let i of a.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Pe],[c,l]=r.get(o.bufferView)||[];if(!l||!c){let f=s.json.bufferViews[o.bufferView],u=s.json.buffers[f.buffer],h=u.uri?s.resources[u.uri]:s.resources[Jt],y=f.byteOffset||0,b=f.byteLength,d=ae.toView(h,y,b);c=new this._decoderModule.Decoder,l=kv(c,d),r.set(o.bufferView,[c,l]),e.debug(`[${Pe}] Decompressed ${d.byteLength} bytes.`)}for(let f in o.attributes){let u=t.jsonDoc.json.accessors[i.attributes[f]],h=c.GetAttributeByUniqueId(l,o.attributes[f]),y=Ev(c,l,h,u);t.accessors[i.attributes[f]].setArray(y)}i.indices!==void 0&&t.accessors[i.indices].setArray(Sv(c,l))}}finally{for(let[n,a]of Array.from(r.values()))this._decoderModule.destroy(n),this._decoderModule.destroy(a)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Pe}] Please install extension dependency, "draco3d.encoder".`);let s=this.document.getLogger();s.debug(`[${Pe}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let r=Bv(this.document),n=new Map,a="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?s.warn(`[${Pe}]: quantizationVolume=scene requires exactly 1 scene.`):a=Mu(this.document.getRoot().listScenes().pop()));for(let i of Array.from(r.keys())){let o=r.get(i);if(!o)throw new Error("Unexpected primitive.");if(n.has(o)){n.set(o,n.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,f;try{f=_v(i,{...this._encoderOptions,quantizationVolume:a})}catch(y){if(y instanceof tc){s.warn(`[${Pe}]: ${y.message} Skipping primitive compression.`);continue}throw y}n.set(o,f);let u=t.createAccessorDef(c);u.count=f.numIndices,t.accessorIndexMap.set(c,l.length),l.push(u),f.numVertices>65534&&ee.getComponentSize(u.componentType)<=2?u.componentType=ee.ComponentType.UNSIGNED_INT:f.numVertices>254&&ee.getComponentSize(u.componentType)<=1&&(u.componentType=ee.ComponentType.UNSIGNED_SHORT);for(let y of i.listSemantics()){let b=i.getAttribute(y);if(f.attributeIDs[y]===void 0)continue;let d=t.createAccessorDef(b);d.count=f.numVertices,t.accessorIndexMap.set(b,l.length),l.push(d)}let h=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(h)||t.otherBufferViews.set(h,[]),t.otherBufferViews.get(h).push(f.data)}return s.debug(`[${Pe}] Compressed ${r.size} primitives.`),t.extensionData[Pe]={primitiveHashMap:r,primitiveEncodingMap:n},this}write(t){let e=t.extensionData[Pe];for(let s of this.document.getRoot().listMeshes()){let r=t.jsonDoc.json.meshes[t.meshIndexMap.get(s)];for(let n=0;n<s.listPrimitives().length;n++){let a=s.listPrimitives()[n],i=r.primitives[n],o=e.primitiveHashMap.get(a);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Pe]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let s=t.jsonDoc.json;s.extensionsUsed=(s.extensionsUsed||[]).filter(r=>r!==Pe),s.extensionsRequired=(s.extensionsRequired||[]).filter(r=>r!==Pe)}return this}};function Bv(t){let e=t.getLogger(),s=new Set,r=new Set,n=0,a=0;for(let u of t.getRoot().listMeshes())for(let h of u.listPrimitives())h.getIndices()?h.getMode()!==Wr.Mode.TRIANGLES?(r.add(h),a++):s.add(h):(r.add(h),n++);n>0&&e.warn(`[${Pe}] Skipping Draco compression of ${n} non-indexed primitives.`),a>0&&e.warn(`[${Pe}] Skipping Draco compression of ${a} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let u=0;u<i.length;u++)o.set(i[u],u);let c=new Map,l=new Set,f=new Map;for(let u of Array.from(s)){let h=Yu(u,o);if(l.has(h)){f.set(u,h);continue}if(c.has(u.getIndices())){let y=u.getIndices(),b=y.clone();o.set(b,t.getRoot().listAccessors().length-1),u.swap(y,b)}for(let y of u.listAttributes())if(c.has(y)){let b=y.clone();o.set(b,t.getRoot().listAccessors().length-1),u.swap(y,b)}h=Yu(u,o),l.add(h),f.set(u,h),c.set(u.getIndices(),h);for(let y of u.listAttributes())c.set(y,h)}for(let u of Array.from(c.keys())){let h=new Set(u.listParents().map(y=>y.propertyType));if(h.size!==2||!h.has(K.PRIMITIVE)||!h.has(K.ROOT))throw new Error(`[${Pe}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let u of Array.from(s)){let h=f.get(u),y=u.getIndices();if(c.get(y)!==h||u.listAttributes().some(b=>c.get(b)!==h))throw new Error(`[${Pe}] Draco primitives must share all, or no, accessors.`)}for(let u of Array.from(r)){let h=u.getIndices();if(c.has(h)||u.listAttributes().some(y=>c.has(y)))throw new Error(`[${Pe}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return f}function Yu(t,e){let s=[],r=t.getIndices();s.push(e.get(r));for(let n of t.listAttributes())s.push(e.get(n));return s.sort().join("|")}var Ju=class ff extends ce{static EXTENSION_NAME=Lt;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Lt,this.propertyType="Light",this.parentTypes=[K.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:ff.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},Ov=class extends ke{extensionName=Lt;static EXTENSION_NAME=Lt;createLight(t=""){return new Ju(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let s=(e.json.extensions.KHR_lights_punctual.lights||[]).map(r=>{let n=this.createLight().setName(r.name||"").setType(r.type);return r.extras&&n.setExtras(r.extras),r.color!==void 0&&n.setColor(r.color),r.intensity!==void 0&&n.setIntensity(r.intensity),r.range!==void 0&&n.setRange(r.range),r.spot?.innerConeAngle!==void 0&&n.setInnerConeAngle(r.spot.innerConeAngle),r.spot?.outerConeAngle!==void 0&&n.setOuterConeAngle(r.spot.outerConeAngle),n});return e.json.nodes.forEach((r,n)=>{if(!r.extensions||!r.extensions.KHR_lights_punctual)return;let a=r.extensions[Lt];t.nodes[n].setExtension(Lt,s[a.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let s=[],r=new Map;for(let n of this.properties){let a=n,i=t.createPropertyDef(n);i.type=a.getType(),Re.eq(a.getColor(),[1,1,1])||(i.color=a.getColor()),a.getIntensity()!==1&&(i.intensity=a.getIntensity()),a.getRange()!=null&&(i.range=a.getRange()),a.getName()&&(i.name=a.getName()),a.getType()===Ju.Type.SPOT&&(i.spot={innerConeAngle:a.getInnerConeAngle(),outerConeAngle:a.getOuterConeAngle()}),s.push(i),r.set(a,s.length-1)}return this.document.getRoot().listNodes().forEach(n=>{let a=n.getExtension(Lt);if(a){let i=t.nodeIndexMap.get(n),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Lt]={light:r.get(a)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Lt]={lights:s},this}},{R:Pv,G:Fv,B:Lv}=wt,jv=class extends ce{static EXTENSION_NAME=es;init(){this.extensionName=es,this.propertyType="Anisotropy",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new _e(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:Pv|Fv|Lv})}},Uv=class extends ke{static EXTENSION_NAME=es;extensionName=es;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createAnisotropy(){return new jv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[a].setExtension(es,i);let o=n.extensions[es];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[r[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(es);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[es]=i,r.getAnisotropyStrength()>0&&(i.anisotropyStrength=r.getAnisotropyStrength()),r.getAnisotropyRotation()!==0&&(i.anisotropyRotation=r.getAnisotropyRotation()),r.getAnisotropyTexture()){let o=r.getAnisotropyTexture(),c=r.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Qu,G:Zu,B:Dv}=wt,zv=class extends ce{static EXTENSION_NAME=ts;init(){this.extensionName=ts,this.propertyType="Clearcoat",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new _e(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new _e(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new _e(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:Qu})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:Zu})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:Qu|Zu|Dv})}},Gv=class extends ke{static EXTENSION_NAME=ts;extensionName=ts;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createClearcoat(){return new zv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[a].setExtension(ts,i);let o=n.extensions[ts];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[r[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[r[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[r[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ts);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ts]=i,i.clearcoatFactor=r.getClearcoatFactor(),i.clearcoatRoughnessFactor=r.getClearcoatRoughnessFactor(),r.getClearcoatTexture()){let o=r.getClearcoatTexture(),c=r.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatRoughnessTexture()){let o=r.getClearcoatRoughnessTexture(),c=r.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatNormalTexture()){let o=r.getClearcoatNormalTexture(),c=r.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),r.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=r.getClearcoatNormalScale())}}}),this}},{R:Kv,G:Vv,B:Hv,A:qv}=wt,Wv=class extends ce{static EXTENSION_NAME=ss;init(){this.extensionName=ss,this.propertyType="DiffuseTransmission",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new _e(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new _e(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:qv})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:Kv|Vv|Hv})}},Xv=class extends ke{extensionName=ss;static EXTENSION_NAME=ss;createDiffuseTransmission(){return new Wv(this.document.getGraph())}read(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[a].setExtension(ss,i);let o=n.extensions[ss];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listMaterials()){let r=s.getExtension(ss);if(!r)continue;let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ss]=i,i.diffuseTransmissionFactor=r.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=r.getDiffuseTransmissionColorFactor(),r.getDiffuseTransmissionTexture()){let o=r.getDiffuseTransmissionTexture(),c=r.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(r.getDiffuseTransmissionColorTexture()){let o=r.getDiffuseTransmissionColorTexture(),c=r.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},$v=class extends ce{static EXTENSION_NAME=rs;init(){this.extensionName=rs,this.propertyType="Dispersion",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},Yv=class extends ke{static EXTENSION_NAME=rs;extensionName=rs;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createDispersion(){return new $v(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let r=this.createDispersion();t.materials[s].setExtension(rs,r);let n=e.extensions[rs];n.extras&&r.setExtras(n.extras),n.dispersion!==void 0&&r.setDispersion(n.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(rs);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[rs]=i,i.dispersion=r.getDispersion()}}),this}},Jv=class extends ce{static EXTENSION_NAME=ns;init(){this.extensionName=ns,this.propertyType="EmissiveStrength",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},Qv=class extends ke{static EXTENSION_NAME=ns;extensionName=ns;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createEmissiveStrength(){return new Jv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let r=this.createEmissiveStrength();t.materials[s].setExtension(ns,r);let n=e.extensions[ns];n.extras&&r.setExtras(n.extras),n.emissiveStrength!==void 0&&r.setEmissiveStrength(n.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ns);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[ns]=i,i.emissiveStrength=r.getEmissiveStrength()}}),this}},Zv=class extends ce{static EXTENSION_NAME=as;init(){this.extensionName=as,this.propertyType="IOR",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},ex=class extends ke{static EXTENSION_NAME=as;extensionName=as;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createIOR(){return new Zv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let r=this.createIOR();t.materials[s].setExtension(as,r);let n=e.extensions[as];n.extras&&r.setExtras(n.extras),n.ior!==void 0&&r.setIOR(n.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(as);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[as]=i,i.ior=r.getIOR()}}),this}},{R:tx,G:sx}=wt,rx=class extends ce{static EXTENSION_NAME=is;init(){this.extensionName=is,this.propertyType="Iridescence",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new _e(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new _e(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:tx})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:sx})}},nx=class extends ke{static EXTENSION_NAME=is;extensionName=is;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createIridescence(){return new rx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[a].setExtension(is,i);let o=n.extensions[is];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[r[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[r[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(is);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[is]=i,r.getIridescenceFactor()>0&&(i.iridescenceFactor=r.getIridescenceFactor()),r.getIridescenceIOR()!==1.3&&(i.iridescenceIor=r.getIridescenceIOR()),r.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=r.getIridescenceThicknessMinimum()),r.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=r.getIridescenceThicknessMaximum()),r.getIridescenceTexture()){let o=r.getIridescenceTexture(),c=r.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(r.getIridescenceThicknessTexture()){let o=r.getIridescenceThicknessTexture(),c=r.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:ef,G:tf,B:sf,A:rf}=wt,ax=class extends ce{static EXTENSION_NAME=os;init(){this.extensionName=os,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new _e(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new _e(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:ef|tf|sf|rf,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:ef|tf|sf|rf})}},ix=class extends ke{static EXTENSION_NAME=os;extensionName=os;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createPBRSpecularGlossiness(){return new ax(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[a].setExtension(os,i);let o=n.extensions[os];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[r[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[r[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(os);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[os]=i,i.diffuseFactor=r.getDiffuseFactor(),i.specularFactor=r.getSpecularFactor(),i.glossinessFactor=r.getGlossinessFactor(),r.getDiffuseTexture()){let o=r.getDiffuseTexture(),c=r.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularGlossinessTexture()){let o=r.getSpecularGlossinessTexture(),c=r.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:ox,G:cx,B:lx,A:dx}=wt,ux=class extends ce{static EXTENSION_NAME=cs;init(){this.extensionName=cs,this.propertyType="Sheen",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new _e(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new _e(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:ox|cx|lx,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:dx})}},fx=class extends ke{static EXTENSION_NAME=cs;extensionName=cs;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createSheen(){return new ux(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[a].setExtension(cs,i);let o=n.extensions[cs];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[r[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[r[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(cs);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[cs]=i,i.sheenColorFactor=r.getSheenColorFactor(),i.sheenRoughnessFactor=r.getSheenRoughnessFactor(),r.getSheenColorTexture()){let o=r.getSheenColorTexture(),c=r.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(r.getSheenRoughnessTexture()){let o=r.getSheenRoughnessTexture(),c=r.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:hx,G:px,B:bx,A:gx}=wt,mx=class extends ce{static EXTENSION_NAME=ls;init(){this.extensionName=ls,this.propertyType="Specular",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new _e(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new _e(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:gx})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:hx|px|bx,isColor:!0})}},yx=class extends ke{static EXTENSION_NAME=ls;extensionName=ls;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createSpecular(){return new mx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[a].setExtension(ls,i);let o=n.extensions[ls];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[r[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[r[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ls);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ls]=i,r.getSpecularFactor()!==1&&(i.specularFactor=r.getSpecularFactor()),Re.eq(r.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=r.getSpecularColorFactor()),r.getSpecularTexture()){let o=r.getSpecularTexture(),c=r.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularColorTexture()){let o=r.getSpecularColorTexture(),c=r.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:wx}=wt,vx=class extends ce{static EXTENSION_NAME=ds;init(){this.extensionName=ds,this.propertyType="Transmission",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new _e(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:wx})}},xx=class extends ke{static EXTENSION_NAME=ds;extensionName=ds;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createTransmission(){return new vx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[a].setExtension(ds,i);let o=n.extensions[ds];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[r[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ds);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ds]=i,i.transmissionFactor=r.getTransmissionFactor(),r.getTransmissionTexture()){let o=r.getTransmissionTexture(),c=r.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},Mx=class extends ce{static EXTENSION_NAME=sr;init(){this.extensionName=sr,this.propertyType="Unlit",this.parentTypes=[K.MATERIAL]}},kx=class extends ke{static EXTENSION_NAME=sr;extensionName=sr;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createUnlit(){return new Mx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[s].setExtension(sr,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{if(s.getExtension("KHR_materials_unlit")){let r=t.materialIndexMap.get(s),n=e.json.materials[r];n.extensions=n.extensions||{},n.extensions[sr]={}}}),this}},Sx=class extends ce{static EXTENSION_NAME=dt;init(){this.extensionName=dt,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new Ee})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},Ex=class extends ce{static EXTENSION_NAME=dt;init(){this.extensionName=dt,this.propertyType="MappingList",this.parentTypes=[K.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new Ee})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},nf=class extends ce{static EXTENSION_NAME=dt;init(){this.extensionName=dt,this.propertyType="Variant",this.parentTypes=["MappingList"]}},Ax=class extends ke{extensionName=dt;static EXTENSION_NAME=dt;createMappingList(){return new Ex(this.document.getGraph())}createVariant(t=""){return new nf(this.document.getGraph(),t)}createMapping(){return new Sx(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof nf)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let s=(e.json.extensions.KHR_materials_variants.variants||[]).map(r=>this.createVariant().setName(r.name||""));return(e.json.meshes||[]).forEach((r,n)=>{let a=t.meshes[n];(r.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[dt];for(let f of l.mappings){let u=this.createMapping();f.material!==void 0&&u.setMaterial(t.materials[f.material]);for(let h of f.variants||[])u.addVariant(s[h]);c.addMapping(u)}a.listPrimitives()[o].setExtension(dt,c)})}),this}write(t){let e=t.jsonDoc,s=this.listVariants();if(!s.length)return this;let r=[],n=new Map;for(let a of s)n.set(a,r.length),r.push(t.createPropertyDef(a));for(let a of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(a);a.listPrimitives().forEach((o,c)=>{let l=o.getExtension(dt);if(!l)return;let f=t.jsonDoc.json.meshes[i].primitives[c],u=l.listMappings().map(h=>{let y=t.createPropertyDef(h),b=h.getMaterial();return b&&(y.material=t.materialIndexMap.get(b)),y.variants=h.listVariants().map(d=>n.get(d)),y});f.extensions=f.extensions||{},f.extensions[dt]={mappings:u}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[dt]={variants:r},this}},{G:Tx}=wt,Ix=class extends ce{static EXTENSION_NAME=us;init(){this.extensionName=us,this.propertyType="Volume",this.parentTypes=[K.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new _e(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:Tx})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},_x=class extends ke{static EXTENSION_NAME=us;extensionName=us;prereadTypes=[K.MESH];prewriteTypes=[K.MESH];createVolume(){return new Ix(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[a].setExtension(us,i);let o=n.extensions[us];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[r[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(us);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[us]=i,r.getThicknessFactor()>0&&(i.thicknessFactor=r.getThicknessFactor()),Number.isFinite(r.getAttenuationDistance())&&(i.attenuationDistance=r.getAttenuationDistance()),Re.eq(r.getAttenuationColor(),[1,1,1])||(i.attenuationColor=r.getAttenuationColor()),r.getThicknessTexture()){let o=r.getThicknessTexture(),c=r.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},Rx=class extends ke{extensionName=zu;static EXTENSION_NAME=zu;read(t){return this}write(t){return this}},nc=class extends ke{extensionName=Gu;static EXTENSION_NAME=Gu;read(t){return this}write(t){return this}},Cx=class extends ce{static EXTENSION_NAME=fs;init(){this.extensionName=fs,this.propertyType="Visibility",this.parentTypes=[K.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},Nx=class extends ke{static EXTENSION_NAME=fs;extensionName=fs;createVisibility(){return new Cx(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let r=this.createVisibility();t.nodes[s].setExtension(fs,r);let n=e.extensions[fs];n.visible!==void 0&&r.setVisible(n.visible)}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listNodes()){let r=s.getExtension(fs);if(!r)continue;let n=t.nodeIndexMap.get(s),a=e.json.nodes[n];a.extensions=a.extensions||{},a.extensions[fs]={visible:r.getVisible()}}return this}};function Bx(t){return t.vkFormat>0&&t.vkFormat<=123}function af(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var Ox=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Sa(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Sa(t),s=e.dataFormatDescriptor[0];if(Bx(e))return s.samples.length;if(af(e))switch(s.colorModel){case 163:return s.samples.length===2&&(s.samples[1].channelType&15)===15?4:3;case 166:return(s.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${s.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Sa(t),s=0;if(af(e)){let r=this.getChannels(t)>3;for(let n=0;n<e.levels.length;n++){let a=e.levels[n];if(a.uncompressedByteLength)s+=a.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,n))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,n))),c=r?16:8;s+=i/4*(o/4)*c}}}else for(let r of e.levels)e.supercompressionScheme===0?s+=r.levelData.byteLength:s+=r.uncompressedByteLength;return s}},Px=class extends ke{static EXTENSION_NAME=Ta;extensionName=Ta;prereadTypes=[K.TEXTURE];static register(){St.registerFormat("image/ktx2",new Ox)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Ta].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/ktx2"){let r=t.imageIndexMap.get(s);e.json.textures.forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[Ta]={source:n.source},delete n.source)})}}),this}},Fx=class extends ce{static EXTENSION_NAME=hs;init(){this.extensionName=hs,this.propertyType="Transform",this.parentTypes=[K.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},Lx=class extends ke{extensionName=hs;static EXTENSION_NAME=hs;createTransform(){return new Fx(this.document.getGraph())}read(t){for(let[e,s]of Array.from(t.textureInfos.entries())){if(!s.extensions||!s.extensions.KHR_texture_transform)continue;let r=this.createTransform(),n=s.extensions[hs];n.offset!==void 0&&r.setOffset(n.offset),n.rotation!==void 0&&r.setRotation(n.rotation),n.scale!==void 0&&r.setScale(n.scale),n.texCoord!==void 0&&r.setTexCoord(n.texCoord),e.setExtension(hs,r)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[s,r]of e){let n=s.getExtension(hs);if(!n)continue;r.extensions=r.extensions||{};let a={},i=Re.eq;i(n.getOffset(),[0,0])||(a.offset=n.getOffset()),n.getRotation()!==0&&(a.rotation=n.getRotation()),i(n.getScale(),[1,1])||(a.scale=n.getScale()),n.getTexCoord()!=null&&(a.texCoord=n.getTexCoord()),r.extensions[hs]=a}return this}},jx=[K.ROOT,K.SCENE,K.NODE,K.MESH,K.MATERIAL,K.TEXTURE,K.ANIMATION],Ux=class extends ce{static EXTENSION_NAME=vt;init(){this.extensionName=vt,this.propertyType="Packet",this.parentTypes=jx}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let s={...this.get("properties")};return e?s[t]=e:delete s[t],this.set("properties",s)}toJSONLD(){return{"@context":Qo(this.get("context")),...Qo(this.get("properties"))}}fromJSONLD(t){t=Qo(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${vt}: Missing context for term, "${t}".`)}};function Qo(t){return JSON.parse(JSON.stringify(t))}var Dx=class extends ke{extensionName=vt;static EXTENSION_NAME=vt;createPacket(){return new Ux(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[vt];if(!e||!e.packets)return this;let s=t.jsonDoc.json,r=this.document.getRoot(),n=e.packets.map(o=>this.createPacket().fromJSONLD(o)),a=[[s.asset],s.scenes,s.nodes,s.meshes,s.materials,s.images,s.animations],i=[[r],r.listScenes(),r.listNodes(),r.listMeshes(),r.listMaterials(),r.listTextures(),r.listAnimations()];for(let o=0;o<a.length;o++){let c=a[o]||[];for(let l=0;l<c.length;l++){let f=c[l];if(f.extensions&&f.extensions.KHR_xmp_json_ld){let u=f.extensions[vt];i[o][l].setExtension(vt,n[u.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,s=[];for(let r of this.properties){s.push(r.toJSONLD());for(let n of r.listParents()){let a;switch(n.propertyType){case K.ROOT:a=e.asset;break;case K.SCENE:a=e.scenes[t.sceneIndexMap.get(n)];break;case K.NODE:a=e.nodes[t.nodeIndexMap.get(n)];break;case K.MESH:a=e.meshes[t.meshIndexMap.get(n)];break;case K.MATERIAL:a=e.materials[t.materialIndexMap.get(n)];break;case K.TEXTURE:a=e.images[t.imageIndexMap.get(n)];break;case K.ANIMATION:a=e.animations[t.animationIndexMap.get(n)];break;default:a=null,this.document.getLogger().warn(`[${vt}]: Unsupported parent property, "${n.propertyType}"`);break}a&&(a.extensions=a.extensions||{},a.extensions[vt]={packet:s.length-1})}}return s.length>0&&(e.extensions=e.extensions||{},e.extensions[vt]={packets:s}),this}},zx=[xv,Mv,Nv,Ov,Uv,Gv,Xv,Yv,Qv,ex,nx,ix,yx,fx,xx,kx,Ax,_x,Rx,nc,Nx,Px,Lx,Dx],qT=[vw,sc,rc,Hw,yv,vv,...zx];var u_=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(y){s=y.instance,s.exports.__wasm_call_ctors(),s.exports.meshopt_encodeVertexVersion(0),s.exports.meshopt_encodeIndexVersion(1)});function n(y){for(var b=new Uint8Array(y.length),d=0;d<y.length;++d){var g=y.charCodeAt(d);b[d]=g>96?g-97:g>64?g-39:g+4}for(var p=0,d=0;d<y.length;++d)b[p++]=b[d]<60?e[b[d]]:(b[d]-60)*64+b[++d];return b.buffer.slice(0,p)}function a(y){if(!y)throw new Error("Assertion failed")}function i(y){return new Uint8Array(y.buffer,y.byteOffset,y.byteLength)}function o(y,b,d,g){var p=s.exports.sbrk,m=p(b.length*4),w=p(d*4),v=new Uint8Array(s.exports.memory.buffer),x=i(b);v.set(x,m),g&&g(m,m,b.length,d);var E=y(w,m,b.length,d);v=new Uint8Array(s.exports.memory.buffer);var S=new Uint32Array(d);new Uint8Array(S.buffer).set(v.subarray(w,w+d*4)),x.set(v.subarray(m,m+b.length*4)),p(m-p(0));for(var T=0;T<b.length;++T)b[T]=S[b[T]];return[S,E]}function c(y,b,d,g){var p=s.exports.sbrk,m=p(d*4),w=p(d*g),v=new Uint8Array(s.exports.memory.buffer);v.set(i(b),w),y(m,w,d,g),v=new Uint8Array(s.exports.memory.buffer);var x=new Uint32Array(d);return new Uint8Array(x.buffer).set(v.subarray(m,m+d*4)),p(m-p(0)),x}function l(y,b,d,g,p){var m=s.exports.sbrk,w=m(b),v=m(g*p),x=new Uint8Array(s.exports.memory.buffer);x.set(i(d),v);var E=y(w,b,v,g,p),S=new Uint8Array(E);return S.set(x.subarray(w,w+E)),m(w-m(0)),S}function f(y){for(var b=0,d=0;d<y.length;++d){var g=y[d];b=b<g?g:b}return b}function u(y,b){if(a(b==2||b==4),b==4)return new Uint32Array(y.buffer,y.byteOffset,y.byteLength/4);var d=new Uint16Array(y.buffer,y.byteOffset,y.byteLength/2);return new Uint32Array(d)}function h(y,b,d,g,p,m,w){var v=s.exports.sbrk,x=v(d*g),E=v(d*m),S=new Uint8Array(s.exports.memory.buffer);S.set(i(b),E),y(x,d,g,p,E,w);var T=new Uint8Array(d*g);return T.set(S.subarray(x,x+d*g)),v(x-v(0)),T}return{ready:r,supported:!0,reorderMesh:function(y,b,d){var g=b?d?s.exports.meshopt_optimizeVertexCacheStrip:s.exports.meshopt_optimizeVertexCache:void 0;return o(s.exports.meshopt_optimizeVertexFetchRemap,y,f(y)+1,g)},reorderPoints:function(y,b){return a(y instanceof Float32Array),a(y.length%b==0),a(b>=3),c(s.exports.meshopt_spatialSortRemap,y,y.length/b,b*4)},encodeVertexBuffer:function(y,b,d){a(d>0&&d<=256),a(d%4==0);var g=s.exports.meshopt_encodeVertexBufferBound(b,d);return l(s.exports.meshopt_encodeVertexBuffer,g,y,b,d)},encodeIndexBuffer:function(y,b,d){a(d==2||d==4),a(b%3==0);var g=u(y,d),p=s.exports.meshopt_encodeIndexBufferBound(b,f(g)+1);return l(s.exports.meshopt_encodeIndexBuffer,p,g,b,4)},encodeIndexSequence:function(y,b,d){a(d==2||d==4);var g=u(y,d),p=s.exports.meshopt_encodeIndexSequenceBound(b,f(g)+1);return l(s.exports.meshopt_encodeIndexSequence,p,g,b,4)},encodeGltfBuffer:function(y,b,d,g){var p={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return a(p[g]),p[g](y,b,d)},encodeFilterOct:function(y,b,d,g){return a(d==4||d==8),a(g>=1&&g<=16),h(s.exports.meshopt_encodeFilterOct,y,b,d,g,16)},encodeFilterQuat:function(y,b,d,g){return a(d==8),a(g>=4&&g<=16),h(s.exports.meshopt_encodeFilterQuat,y,b,d,g,16)},encodeFilterExp:function(y,b,d,g,p){a(d>0&&d%4==0),a(g>=1&&g<=24);var m={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return h(s.exports.meshopt_encodeFilterExp,y,b,d,g,d,p?m[p]:1)}}})();var ac=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",s=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),r=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var n=WebAssembly.validate(s)?o(e):o(t),a,i=WebAssembly.instantiate(n,{}).then(function(p){a=p.instance,a.exports.__wasm_call_ctors()});function o(p){for(var m=new Uint8Array(p.length),w=0;w<p.length;++w){var v=p.charCodeAt(w);m[w]=v>96?v-97:v>64?v-39:v+4}for(var x=0,w=0;w<p.length;++w)m[x++]=m[w]<60?r[m[w]]:(m[w]-60)*64+m[++w];return m.buffer.slice(0,x)}function c(p,m,w,v,x,E,S){var T=p.exports.sbrk,R=v+3&-4,_=T(R*x),I=T(E.length),N=new Uint8Array(p.exports.memory.buffer);N.set(E,I);var C=m(_,v,x,I,E.length);if(C==0&&S&&S(_,R,x),w.set(N.subarray(_,_+v*x)),T(_-T(0)),C!=0)throw new Error("Malformed buffer data: "+C)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},f={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},u=[],h=0;function y(p){var m={object:new Worker(p),pending:0,requests:{}};return m.object.onmessage=function(w){var v=w.data;m.pending-=v.count,m.requests[v.id][v.action](v.value),delete m.requests[v.id]},m}function b(p){for(var m="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(n)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+c.toString()+g.toString(),w=new Blob([m],{type:"text/javascript"}),v=URL.createObjectURL(w),x=u.length;x<p;++x)u[x]=y(v);for(var x=p;x<u.length;++x)u[x].object.postMessage({});u.length=p,URL.revokeObjectURL(v)}function d(p,m,w,v,x){for(var E=u[0],S=1;S<u.length;++S)u[S].pending<E.pending&&(E=u[S]);return new Promise(function(T,R){var _=new Uint8Array(w),I=++h;E.pending+=p,E.requests[I]={resolve:T,reject:R},E.object.postMessage({id:I,count:p,size:m,source:_,mode:v,filter:x},[_.buffer])})}function g(p){var m=p.data;if(!m.id)return self.close();self.ready.then(function(w){try{var v=new Uint8Array(m.count*m.size);c(w,w.exports[m.mode],v,m.count,m.size,m.source,w.exports[m.filter]),self.postMessage({id:m.id,count:m.count,action:"resolve",value:v},[v.buffer])}catch(x){self.postMessage({id:m.id,count:m.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(p){b(p)},decodeVertexBuffer:function(p,m,w,v,x){c(a,a.exports.meshopt_decodeVertexBuffer,p,m,w,v,a.exports[l[x]])},decodeIndexBuffer:function(p,m,w,v){c(a,a.exports.meshopt_decodeIndexBuffer,p,m,w,v)},decodeIndexSequence:function(p,m,w,v){c(a,a.exports.meshopt_decodeIndexSequence,p,m,w,v)},decodeGltfBuffer:function(p,m,w,v,x,E){c(a,a.exports[f[x]],p,m,w,v,a.exports[l[E]])},decodeGltfBufferAsync:function(p,m,w,v,x){return u.length>0?d(p,m,w,f[v],l[x]):i.then(function(){var E=new Uint8Array(p*m);return c(a,a.exports[f[v]],E,p,m,w,a.exports[l[x]]),E})}}})();var p_=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(b){s=b.instance,s.exports.__wasm_call_ctors()});function n(b){for(var d=new Uint8Array(b.length),g=0;g<b.length;++g){var p=b.charCodeAt(g);d[g]=p>96?p-97:p>64?p-39:p+4}for(var m=0,g=0;g<b.length;++g)d[m++]=d[g]<60?e[d[g]]:(d[g]-60)*64+d[++g];return d.buffer.slice(0,m)}function a(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}function o(b,d,g){var p=s.exports.sbrk,m=p(d.length*4),w=p(g*4),v=new Uint8Array(s.exports.memory.buffer),x=i(d);v.set(x,m);var E=b(w,m,d.length,g);v=new Uint8Array(s.exports.memory.buffer);var S=new Uint32Array(g);new Uint8Array(S.buffer).set(v.subarray(w,w+g*4)),x.set(v.subarray(m,m+d.length*4)),p(m-p(0));for(var T=0;T<d.length;++T)d[T]=S[d[T]];return[S,E]}function c(b){for(var d=0,g=0;g<b.length;++g){var p=b[g];d=d<p?p:d}return d}function l(b,d,g,p,m,w,v,x,E){var S=s.exports.sbrk,T=S(4),R=S(g*4),_=S(m*w),I=S(g*4),N=new Uint8Array(s.exports.memory.buffer);N.set(i(p),_),N.set(i(d),I);var C=b(R,I,g,_,m,w,v,x,E,T);N=new Uint8Array(s.exports.memory.buffer);var B=new Uint32Array(C);i(B).set(N.subarray(R,R+C*4));var P=new Float32Array(1);return i(P).set(N.subarray(T,T+4)),S(T-S(0)),[B,P[0]]}function f(b,d,g,p,m,w,v,x,E,S,T,R,_){var I=s.exports.sbrk,N=I(4),C=I(g*4),B=I(m*w),P=I(m*x),F=I(E.length*4),H=I(g*4),$=S?I(m):0,j=new Uint8Array(s.exports.memory.buffer);j.set(i(p),B),j.set(i(v),P),j.set(i(E),F),j.set(i(d),H),S&&j.set(i(S),$);var D=b(C,H,g,B,m,w,P,x,F,E.length,$,T,R,_,N);j=new Uint8Array(s.exports.memory.buffer);var re=new Uint32Array(D);i(re).set(j.subarray(C,C+D*4));var Y=new Float32Array(1);return i(Y).set(j.subarray(N,N+4)),I(N-I(0)),[re,Y[0]]}function u(b,d,g,p){var m=s.exports.sbrk,w=m(g*p),v=new Uint8Array(s.exports.memory.buffer);v.set(i(d),w);var x=b(w,g,p);return m(w-m(0)),x}function h(b,d,g,p,m,w,v,x){var E=s.exports.sbrk,S=E(x*4),T=E(g*p),R=E(g*w),_=new Uint8Array(s.exports.memory.buffer);_.set(i(d),T),m&&_.set(i(m),R);var I=b(S,T,g,p,R,w,v,x);_=new Uint8Array(s.exports.memory.buffer);var N=new Uint32Array(I);return i(N).set(_.subarray(S,S+I*4)),E(S-E(0)),N}var y={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(b){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0);var d=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return o(s.exports.meshopt_optimizeVertexFetchRemap,d,c(b)+1)},simplify:function(b,d,g,p,m,w){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0),a(d instanceof Float32Array),a(d.length%g==0),a(g>=3),a(p>=0&&p<=b.length),a(p%3==0),a(m>=0);for(var v=0,x=0;x<(w?w.length:0);++x)a(w[x]in y),v|=y[w[x]];var E=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),S=l(s.exports.meshopt_simplify,E,b.length,d,d.length/g,g*4,p,m,v);return S[0]=b instanceof Uint32Array?S[0]:new b.constructor(S[0]),S},simplifyWithAttributes:function(b,d,g,p,m,w,v,x,E,S){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0),a(d instanceof Float32Array),a(d.length%g==0),a(g>=3),a(p instanceof Float32Array),a(p.length%m==0),a(m>=0),a(v==null||v instanceof Uint8Array),a(v==null||v.length==d.length/g),a(x>=0&&x<=b.length),a(x%3==0),a(E>=0),a(Array.isArray(w)),a(m>=w.length),a(w.length<=32);for(var T=0;T<w.length;++T)a(w[T]>=0);for(var R=0,T=0;T<(S?S.length:0);++T)a(S[T]in y),R|=y[S[T]];var _=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),I=f(s.exports.meshopt_simplifyWithAttributes,_,b.length,d,d.length/g,g*4,p,m*4,new Float32Array(w),v?new Uint8Array(v):null,x,E,R);return I[0]=b instanceof Uint32Array?I[0]:new b.constructor(I[0]),I},getScale:function(b,d){return a(b instanceof Float32Array),a(b.length%d==0),a(d>=3),u(s.exports.meshopt_simplifyScale,b,b.length/d,d*4)},simplifyPoints:function(b,d,g,p,m,w){return a(b instanceof Float32Array),a(b.length%d==0),a(d>=3),a(g>=0&&g<=b.length/d),p?(a(p instanceof Float32Array),a(p.length%m==0),a(m>=3),a(b.length/d==p.length/m),h(s.exports.meshopt_simplifyPoints,b,b.length/d,d*4,p,m*4,w,g)):h(s.exports.meshopt_simplifyPoints,b,b.length/d,d*4,void 0,0,0,g)}}})();var g_=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(b){s=b.instance,s.exports.__wasm_call_ctors()});function n(b){for(var d=new Uint8Array(b.length),g=0;g<b.length;++g){var p=b.charCodeAt(g);d[g]=p>96?p-97:p>64?p-39:p+4}for(var m=0,g=0;g<b.length;++g)d[m++]=d[g]<60?e[d[g]]:(d[g]-60)*64+d[++g];return d.buffer.slice(0,m)}function a(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}var o=48,c=16;function l(b,d){var g=b.meshlets[d*4+0],p=b.meshlets[d*4+1],m=b.meshlets[d*4+2],w=b.meshlets[d*4+3];return{vertices:b.vertices.subarray(g,g+m),triangles:b.triangles.subarray(p,p+w*3)}}function f(b,d,g,p,m,w,v){var x=s.exports.sbrk,E=s.exports.meshopt_buildMeshletsBound(b.length,m,w),S=x(E*c),T=x(E*m*4),R=x(E*w*3),_=x(b.byteLength),I=x(d.byteLength),N=new Uint8Array(s.exports.memory.buffer);N.set(i(b),_),N.set(i(d),I);var C=s.exports.meshopt_buildMeshlets(S,T,R,_,b.length,I,g,p,m,w,v);N=new Uint8Array(s.exports.memory.buffer);for(var B=N.subarray(S,S+C*c),P=new Uint32Array(B.buffer,B.byteOffset,B.byteLength/4).slice(),F=0;F<C;++F){var H=P[F*4+0],$=P[F*4+1],g=P[F*4+2],j=P[F*4+3];s.exports.meshopt_optimizeMeshlet(T+H*4,R+$,j,g)}var D=P[(C-1)*4+0],re=P[(C-1)*4+1],Y=P[(C-1)*4+2],te=P[(C-1)*4+3],W=D+Y,ge=re+(te*3+3&-4),de={meshlets:P,vertices:new Uint32Array(N.buffer,T,W).slice(),triangles:new Uint8Array(N.buffer,R,ge*3).slice(),meshletCount:C};return x(S-x(0)),de}function u(b){var d=new Float32Array(s.exports.memory.buffer,b,o/4);return{centerX:d[0],centerY:d[1],centerZ:d[2],radius:d[3],coneApexX:d[4],coneApexY:d[5],coneApexZ:d[6],coneAxisX:d[7],coneAxisY:d[8],coneAxisZ:d[9],coneCutoff:d[10]}}function h(b,d,g,p){var m=s.exports.sbrk,w=[],v=m(d.byteLength),x=m(b.vertices.byteLength),E=m(b.triangles.byteLength),S=m(o),T=new Uint8Array(s.exports.memory.buffer);T.set(i(d),v),T.set(i(b.vertices),x),T.set(i(b.triangles),E);for(var R=0;R<b.meshletCount;++R){var _=b.meshlets[R*4+0],I=b.meshlets[R*4+0+1],N=b.meshlets[R*4+0+3];s.exports.meshopt_computeMeshletBounds(S,x+_*4,E+I,N,v,g,p),w.push(u(S))}return m(v-m(0)),w}function y(b,d,g,p){var m=s.exports.sbrk,w=m(o),v=m(b.byteLength),x=m(d.byteLength),E=new Uint8Array(s.exports.memory.buffer);E.set(i(b),v),E.set(i(d),x),s.exports.meshopt_computeClusterBounds(w,v,b.length,x,g,p);var S=u(w);return m(w-m(0)),S}return{ready:r,supported:!0,buildMeshlets:function(b,d,g,p,m,w){a(b.length%3==0),a(d instanceof Float32Array),a(d.length%g==0),a(g>=3),a(p<=256||p>0),a(m<=512),a(m%4==0),w=w||0;var v=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return f(v,d,d.length/g,g*4,p,m,w)},computeClusterBounds:function(b,d,g){a(b.length%3==0),a(b.length/3<=512),a(d instanceof Float32Array),a(d.length%g==0),a(g>=3);var p=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return y(p,d,d.length/g,g*4)},computeMeshletBounds:function(b,d,g){return a(b.meshletCount!=0),a(d instanceof Float32Array),a(d.length%g==0),a(g>=3),h(b,d,d.length/g,g*4)},extractMeshlet:function(b,d){return a(d>=0&&d<b.meshletCount),l(b,d)}}})();var Gx=new Map([[5123,Uint16Array],[5125,Uint32Array],[5126,Float32Array]]),Kx={SCALAR:1,VEC3:3},Vx=new Set(["POSITION","NORMAL"]);function ic(t){let e=Hx(t);if(!e)return null;let{json:s,bin:r}=e;if(s.extensionsUsed?.length||s.extensionsRequired?.length||(s.buffers||[]).length>1||s.buffers?.[0]?.uri||(s.nodes||[]).some(f=>f.matrix||f.skin!==void 0||f.weights))return null;let n=(s.accessors||[]).map(f=>qx(s,r,f));if(n.includes(null))return null;let a=(s.materials||[]).map(Wx),i=new Map,o=[];for(let f of s.meshes||[]){let u=[];for(let h of f.primitives){let{attributes:y,indices:b,material:d,mode:g=4,targets:p}=h;if(g!==4||p||Object.keys(y).some(w=>!Vx.has(w)))return null;let m=`${y.POSITION},${y.NORMAL},${b},${d}`;i.has(m)||i.set(m,{getAttribute:w=>n[y[w]]||null,getIndices:()=>n[b]||null,getMaterial:()=>a[d]||null}),u.push(i.get(m))}o.push({listPrimitives:()=>u})}let c=(f,u)=>{let h=s.nodes[f],y=Xx(h),b=u?$x(u,y):y;return{getName:()=>h.name||"",getMesh:()=>o[h.mesh]||null,getWorldMatrix:()=>b,listChildren:()=>(h.children||[]).map(d=>c(d,b))}},l=(s.scenes||[]).map(f=>({listChildren:()=>(f.nodes||[]).map(u=>c(u,null))}));return{getRoot:()=>({listScenes:()=>l})}}function Hx(t){let e=new DataView(t.buffer,t.byteOffset,t.byteLength);if(t.byteLength<20||e.getUint32(0,!0)!==1179937895||e.getUint32(4,!0)!==2)return null;let s=null,r=null;for(let n=12;n+8<=t.byteLength;){let a=e.getUint32(n,!0),i=e.getUint32(n+4,!0),o=t.subarray(n+8,n+8+a);if(o.byteLength!==a)return null;i===1313821514?s??=JSON.parse(new TextDecoder().decode(o)):i===5130562&&(r??=o),n+=8+a}return s&&{json:s,bin:r}}function qx(t,e,s){let r=Gx.get(s.componentType),n=Kx[s.type],a=t.bufferViews?.[s.bufferView];if(!r||!n||!a||!e||s.sparse||s.normalized)return null;let i=n*r.BYTES_PER_ELEMENT;if(a.byteStride&&a.byteStride!==i)return null;let o=(a.byteOffset||0)+(s.byteOffset||0);if(o+s.count*i>e.byteLength)return null;let c=null,l=()=>c??=new r(e.slice(o,o+s.count*i).buffer);return{getCount:()=>s.count,getNormalized:()=>!1,getArray:l,getElement(f,u=[]){let h=l(),y=f*n;for(let b=0;b<n;b+=1)u[b]=h[y+b];return u},getScalar(f){return l()[f*n]}}}function Wx(t){let e=t.pbrMetallicRoughness||{};return{getName:()=>t.name||"",getBaseColorFactor:()=>e.baseColorFactor||[1,1,1,1],getMetallicFactor:()=>e.metallicFactor??1,getRoughnessFactor:()=>e.roughnessFactor??1,getEmissiveFactor:()=>t.emissiveFactor||[0,0,0]}}function Xx({translation:[t,e,s]=[0,0,0],rotation:[r,n,a,i]=[0,0,0,1],scale:[o,c,l]=[1,1,1]}){return[(1-2*(n*n+a*a))*o,2*(r*n+i*a)*o,2*(r*a-i*n)*o,0,2*(r*n-i*a)*c,(1-2*(r*r+a*a))*c,2*(n*a+i*r)*c,0,2*(r*a+i*n)*l,2*(n*a-i*r)*l,(1-2*(r*r+n*n))*l,0,t,e,s,1]}function $x(t,e){let s=new Array(16);for(let r=0;r<16;r+=4)for(let n=0;n<4;n+=1)s[r+n]=t[n]*e[r]+t[n+4]*e[r+1]+t[n+8]*e[r+2]+t[n+12]*e[r+3];return s}var Yx=new Uu().registerExtensions([sc,rc,nc]).registerDependencies({"meshopt.decoder":ac});function Jx(t,e,s,r){let n=r[0]*s[0]+r[4]*s[1]+r[8]*s[2]+r[12],a=r[1]*s[0]+r[5]*s[1]+r[9]*s[2]+r[13],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2]+r[14];t[e]=n,t[e+1]=-i,t[e+2]=a}function Qx(t,e,s,r){let n=r[0]*s[0]+r[4]*s[1]+r[8]*s[2],a=r[1]*s[0]+r[5]*s[1]+r[9]*s[2],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2],o=Math.hypot(n,a,i)||1;t[e]=n/o,t[e+1]=-i/o,t[e+2]=a/o}function Zx(t){let e=1/0,s=1/0,r=1/0,n=-1/0,a=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],f=t[o+2];c<e&&(e=c),l<s&&(s=l),f<r&&(r=f),c>n&&(n=c),l>a&&(a=l),f>i&&(i=f)}return[e,s,r,n,a,i]}function e1(t,e){let[s,r,n,a,i,o]=t,c=1/0,l=1/0,f=1/0,u=-1/0,h=-1/0,y=-1/0,b=e[0],d=e[1],g=e[2],p=e[3],m=e[4],w=e[5],v=e[6],x=e[7],E=e[8],S=e[9],T=e[10],R=e[11];for(let _=0;_<8;_+=1){let I=_&1?a:s,N=_&2?i:r,C=_&4?o:n,B=b*I+d*N+g*C+p,P=m*I+w*N+v*C+x,F=E*I+S*N+T*C+R;B<c&&(c=B),B>u&&(u=B),P<l&&(l=P),P>h&&(h=P),F<f&&(f=F),F>y&&(y=F)}return[c,l,f,u,h,y]}function Ia(t,e,s,r){if(!t){for(let i=0;i<e;i+=1){let o=i*3;s[o]=0,s[o+1]=r,s[o+2]=0}return}let n=t.getArray();if(n instanceof Float32Array&&n.length===e*3&&!t.getNormalized()){s.set(n);return}let a=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,a);let o=i*3;s[o]=a[0],s[o+1]=a[1],s[o+2]=a[2]}}function _a(t,e,s){if(!t)return;let r=t.getArray();if(r&&r.length===e&&!t.getNormalized()){for(let n=0;n<e;n+=1)s[n]=r[n]||0;return}for(let n=0;n<e;n+=1)s[n]=Number(t.getScalar(n)||0)}async function hf(t){return await ac.ready,Yx.readBinary(t)}async function pf(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=ic(s)||await hf(s),n=e.componentFeatures||new Map,a=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function f(h){if(o.has(h))return o.get(h);let y=h.getAttribute("POSITION"),b=h.getIndices()?.getArray();if(!y||!b)return o.set(h,null),null;let d=h.getAttribute("NORMAL"),g=h.getAttribute("_FEATURE_ID_0"),p=h.getAttribute("_FEATURE_ID_1"),m=y.getCount(),w=new Float32Array(m*3),v=new Float32Array(m*3),x=new Uint32Array(m),E=new Uint32Array(m);Ia(y,m,w,0),Ia(d,m,v,1),_a(g,m,x),_a(p,m,E);let S=gf(h.getMaterial(),e),T=[$r(w),$r(v),$r(x),$r(E),$r(b),m,b.length,Lr(S)].join(":"),R=i.get(T),_=R;if(!R||!r1(R.primitive,w,v,x,E,b)){let I=b instanceof Uint32Array?new Uint32Array(b):Uint32Array.from(b);_={primitive:{position:w,normal:v,netId:x,objectFeatureId:E,indices:I,material:S,bounds:null},placements:[]},c.set(_,Zx(w)),i.set(R?`${T}:${i.size}`:T,_)}return o.set(h,_),_}function u(h,y=""){let b=n.has(h.getName());b&&a.set(h.getName(),(a.get(h.getName())||0)+1);let d=b?h.getName():y,g=h.getMesh();if(g){let p=t1(h.getWorldMatrix());p[11]+=Number(e.zOffset||0);let m=Number(n.get(d)?.featureId||e.defaultFeatureId||0),w=l++;for(let v of g.listPrimitives()){let x=f(v);if(!x)continue;let E=c.get(x),S=E?e1(E,p):s1(x.primitive.position,p);x.placements.push({rows:p,featureId:m,designator:d,bounds:S,node:w});let T=x.primitive.bounds;x.primitive.bounds=T?[Math.min(T[0],S[0]),Math.min(T[1],S[1]),Math.min(T[2],S[2]),Math.max(T[3],S[3]),Math.max(T[4],S[4]),Math.max(T[5],S[5])]:[...S]}}for(let p of h.listChildren())u(p,d)}for(let h of r.getRoot().listScenes())for(let y of h.listChildren())u(y);return{byteLength:s.byteLength,models:[...i.values()],componentNodeCounts:a}}async function bf(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=ic(s)||await hf(s),n=[];function a(c){let l=c.getMesh();if(l){let f=c.getWorldMatrix();for(let u of l.listPrimitives()){let h=u.getAttribute("POSITION"),y=u.getAttribute("NORMAL"),b=u.getAttribute("_FEATURE_ID_0"),d=u.getAttribute("_FEATURE_ID_1"),g=u.getIndices()?.getArray();if(!h||!g)continue;let p=h.getCount(),m=new Float32Array(p*3),w=new Float32Array(p*3),v=new Float32Array(p*3),x=new Float32Array(p*3),E=new Uint32Array(p),S=new Uint32Array(p);Ia(h,p,m,0),Ia(y,p,w,1),_a(b,p,E),_a(d,p,S),!d&&e.defaultFeatureId&&S.fill(Number(e.defaultFeatureId));let T=[1/0,1/0,1/0,-1/0,-1/0,-1/0],R=[0,0,0];for(let _=0;_<p;_+=1){let I=_*3;R[0]=m[I],R[1]=m[I+1],R[2]=m[I+2],Jx(v,I,R,f);let N=v[I],C=v[I+1],B=v[I+2];N<T[0]&&(T[0]=N),C<T[1]&&(T[1]=C),B<T[2]&&(T[2]=B),N>T[3]&&(T[3]=N),C>T[4]&&(T[4]=C),B>T[5]&&(T[5]=B),y?(R[0]=w[I],R[1]=w[I+1],R[2]=w[I+2],Qx(x,I,R,f)):(x[I]=0,x[I+1]=0,x[I+2]=1)}n.push({position:v,normal:x,netId:E,objectFeatureId:S,indices:g,bounds:T,material:gf(u.getMaterial(),e)})}}for(let f of c.listChildren())a(f)}for(let c of r.getRoot().listScenes())for(let l of c.listChildren())a(l);let i=Qs(n),o=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let c of i)if(c.bounds)for(let l=0;l<3;l+=1)o[l]=Math.min(o[l],c.bounds[l]),o[l+3]=Math.max(o[l+3],c.bounds[l+3]);return{byteLength:s.byteLength,primitives:i,bounds:o}}function t1(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function s1(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3){let n=t[r],a=t[r+1],i=t[r+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*n+e[c+1]*a+e[c+2]*i+e[c+3];l<s[o]&&(s[o]=l),l>s[o+3]&&(s[o+3]=l)}}return s}function gf(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function $r(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,s=2166136261;for(let r=0;r<e.length;r+=1)s^=e[r],s=Math.imul(s,16777619)>>>0;return s.toString(36)}function r1(t,e,s,r,n,a){let i=(o,c)=>o.length===c.length&&o.every((l,f)=>l===c[f]);return i(t.position,e)&&i(t.normal,s)&&i(t.netId,r)&&i(t.objectFeatureId,n)&&i(t.indices,a)}var n1=4;function mf(t,e=n1){let s=new Map,r=[];for(let a of t){if(a.placements.length<e){for(let o of a.placements)r.push(a1(a.primitive,o));continue}let i=`${a.placements.map(o=>o.node).join(",")}|${Lr(a.primitive.material)}`;s.has(i)||s.set(i,[]),s.get(i).push(a)}return{instanced:[...s.values()].map(a=>({primitive:i1(a.map(i=>i.primitive)),placements:a[0].placements})),baked:Qs(r)}}function yf(t){let e=new Map;for(let{placements:s}of t)for(let{designator:r,bounds:n}of s){if(!r||!n)continue;let a=e.get(r);if(!a)e.set(r,[...n]);else for(let i=0;i<3;i+=1)a[i]=Math.min(a[i],n[i]),a[i+3]=Math.max(a[i+3],n[i+3])}return[...e]}function a1(t,e){let{rows:s,featureId:r,bounds:n}=e,a=t.position,i=t.normal,o=t.objectFeatureId,c=a.length/3,l=new Float32Array(c*3),f=new Float32Array(c*3),u=new Uint32Array(c),h=s[0],y=s[1],b=s[2],d=s[3],g=s[4],p=s[5],m=s[6],w=s[7],v=s[8],x=s[9],E=s[10],S=s[11],T=r||0;for(let R=0;R<c;R+=1){let _=R*3,I=a[_],N=a[_+1],C=a[_+2],B=i[_],P=i[_+1],F=i[_+2];l[_]=h*I+y*N+b*C+d,l[_+1]=g*I+p*N+m*C+w,l[_+2]=v*I+x*N+E*C+S;let H=h*B+y*P+b*F,$=g*B+p*P+m*F,j=v*B+x*P+E*F,D=1/(Math.hypot(H,$,j)||1);f[_]=H*D,f[_+1]=$*D,f[_+2]=j*D,u[R]=o[R]||T}return{position:l,normal:f,netId:t.netId,objectFeatureId:u,indices:t.indices,material:t.material,bounds:[...n]}}function i1(t){if(t.length===1)return t[0];let e=t.reduce((u,h)=>u+h.position.length/3,0),s=t.reduce((u,h)=>u+h.indices.length,0),r=new Float32Array(e*3),n=new Float32Array(e*3),a=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(s),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,f=0;for(let u of t){r.set(u.position,l*3),n.set(u.normal,l*3),a.set(u.netId,l),i.set(u.objectFeatureId,l);for(let h=0;h<u.indices.length;h+=1)o[f+h]=u.indices[h]+l;for(let h=0;h<3;h+=1)c[h]=Math.min(c[h],u.bounds[h]),c[h+3]=Math.max(c[h+3],u.bounds[h+3]);l+=u.position.length/3,f+=u.indices.length}return{position:r,normal:n,netId:a,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}function wf(t){let e=[1/0,1/0,1/0],s=[-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3)for(let n=0;n<3;n+=1){let a=t[r+n];a<e[n]&&(e[n]=a),a>s[n]&&(s[n]=a)}return Number.isFinite(e[0])?{min:e,size:e.map((r,n)=>s[n]>r?s[n]-r:1)}:{min:[0,0,0],size:[1,1,1]}}function vf(t,e,s,r,n){for(let a=0;a<3;a+=1){let i=(s[r+a]-n.min[a])/n.size[a];t[e+a]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function xf(t,e,s,r){for(let n=0;n<3;n+=1){let a=Number(s[r+n])||0;t[e+n]=Math.max(-127,Math.min(127,Math.round(a*127)))}t[e+3]=0}function Mf(t,e){if(e<=65536){let s=new Uint16Array(t.length+(t.length&1));return s.set(t),{indices:s,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function oc(t,e){return t*20+(t<=65536?(e+(e&1))*2:e*4)}function rr(t){let e=t.position.length/3,s=new ArrayBuffer(e*20),r=new Uint32Array(s),n=new Uint16Array(s),a=new Int8Array(s),i=wf(t.position);for(let l=0;l<e;l+=1){let f=l*5,u=l*3;vf(n,f*2,t.position,u,i),xf(a,(f+2)*4,t.normal,u),r[f+3]=t.netId[l]||0,r[f+4]=t.objectFeatureId[l]||0}let{indices:o,format:c}=Mf(t.indices,e);return{vertices:s,indices:o,indexFormat:c,quantMin:i.min,quantSize:i.size,indexCount:t.indices.length}}var o1="prism-semantic-viewer-gltf.js",c1=3,l1=6e4;function d1(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${o1}${e?`?v=${e}`:""}`,t)}catch{return null}}function u1(){let t=globalThis.navigator?.hardwareConcurrency||4;return Math.max(1,Math.min(c1,Math.max(1,t-1)))}var Et=[],cc=!1,f1=1;function Ef(t,e){for(let s of t.pending.values())clearTimeout(s.timer),s.reject(e);t.pending.clear()}function Af(){for(;Et.length;){let t=Et.pop();try{t.worker.terminate()}catch{}t.pending.size&&Ef(t,new Error("GLTF decode worker terminated"))}}function h1(t){let e=new Worker(t,{type:"module",name:`prism-gltf-decode-${Et.length}`}),s={worker:e,pending:new Map,alive:!0};e.onmessage=({data:n})=>{let a=s.pending.get(n.id);a&&(s.pending.delete(n.id),clearTimeout(a.timer),n.error?a.reject(new Error(n.error)):a.resolve(n))};let r=n=>{s.alive=!1;try{e.terminate()}catch{}let a=Et.indexOf(s);a>=0&&Et.splice(a,1),Et.length||(cc=!0),Ef(s,n)};return e.onerror=()=>r(new Error("GLTF decode worker failed")),e.onmessageerror=()=>r(new Error("GLTF decode worker message error")),Et.push(s),s}function Tf(){if(cc)return null;let t=d1();if(!t)return null;let e=u1();for(;Et.length<e;)try{h1(t)}catch{if(!Et.length)return cc=!0,null;break}let s=Et.filter(r=>r.alive);return s.length?s.reduce((r,n)=>n.pending.size<r.pending.size?n:r,s[0]):null}function If(t,e,s){let r=f1++;return new Promise((n,a)=>{let i=setTimeout(()=>{t.pending.has(r)&&(t.pending.delete(r),a(new Error("GLTF decode worker timed out")))},l1);t.pending.set(r,{resolve:n,reject:a,timer:i}),t.worker.postMessage({...e,id:r},s)})}async function kf(t,e){let s=await pf(t,e),r=mf(s.models),n=a=>({material:a.material,bounds:a.bounds,packed:rr(a)});return{byteLength:s.byteLength,draws:{instanced:r.instanced.map(a=>({primitive:n(a.primitive),placements:a.placements})),baked:r.baked.map(n)},featureBounds:yf(s.models),componentNodeCounts:[...s.componentNodeCounts.entries()]}}async function Sf(t,e){let s=await bf(t,e);return{byteLength:s.byteLength,bounds:s.bounds,primitives:s.primitives.map(r=>({material:r.material,bounds:r.bounds,position:r.position,indices:r.indices,packed:rr(r)}))}}async function _f(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Tf();if(!r)return kf(s,e);let n=s.slice().buffer,a=[];for(let[i,o]of e.componentFeatures||[])a.push([i,{featureId:o.featureId}]);try{return await If(r,{mode:"components",bytes:n,componentFeatureEntries:a,zOffset:e.zOffset,defaultFeatureId:e.defaultFeatureId},[n])}catch(i){if(i?.message==="GLTF decode worker timed out")throw i;return kf(s,e)}}async function Rf(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Tf();if(!r)return Sf(s,e);let n=s.slice().buffer;try{return await If(r,{mode:"model",bytes:n,defaultFeatureId:e.defaultFeatureId},[n])}catch(a){if(a?.message==="GLTF decode worker timed out")throw a;return Sf(s,e)}}function Cf(t,e){if(!t?.glbKey)return null;if(!t.url)return{key:t.glbKey,url:new URL(`/api/catalog/models/${encodeURIComponent(t.glbKey)}.glb`,e).href};let s=new URL(e),r=new URL(t.url,s);if(r.origin!==s.origin||!["http:","https:","blob:"].includes(r.protocol))throw new Error("Model previews must use a same-origin URL");return{key:`url:${r.href}`,url:r.href}}var ps=Object.freeze({mm:.5,deg:15}),lc=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function dc(t=ps){let e=Number(t?.mm)>0?Number(t.mm):ps.mm,s=Number(t?.deg)>0?Number(t.deg):ps.deg;return{mm:e,deg:s,fineMm:e/10,fineDeg:1}}function Ra(t,e=ps){let s=dc(e);return{mm:Number(t?.mm)>0?Number(t.mm):s.mm,deg:Number(t?.deg)>0?Number(t.deg):s.deg}}function Nf(t){return Math.round(t*1e9)/1e9+0}function bs(t){let e=Math.hypot(...t.rotation)||1,s=t.rotation.map(n=>n/e),r=[s[3],s[0],s[1],s[2]].find(n=>Math.abs(n)>1e-12)??1;return{translationMm:t.translationMm.map(Nf),rotation:s.map(n=>Nf(r<0?-n:n))}}function p1(t){let[e,s,r,n]=t.rotation,[a,i,o]=t.translationMm;return[1-2*(s*s+r*r),2*(e*s+r*n),2*(e*r-s*n),0,2*(e*s-r*n),1-2*(e*e+r*r),2*(s*r+e*n),0,2*(e*r+s*n),2*(s*r-e*n),1-2*(e*e+s*s),0,a,i,o,1]}function Bf(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function uc(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let s=0;s<3;s+=1)e[12+s]=-(e[s]*t[12]+e[4+s]*t[13]+e[8+s]*t[14]);return e}function fc(t,e){return e>0?Math.round(t/e)*e:t}function Of(t,e){let s=e[0]**2+e[1]**2;return s<1e-9?0:(t[0]*e[0]+t[1]*e[1])/s}function Pf(t,e,s){let r=Math.atan2(e[1]-t[1],e[0]-t[0]),a=Math.atan2(s[1]-t[1],s[0]-t[0])-r;for(;a>Math.PI;)a-=2*Math.PI;for(;a<-Math.PI;)a+=2*Math.PI;return a}function Ff(t,e,s){return Ye(t,e)>=0?-s:s}function Lf(t){return lc.map(e=>Oo(t.rotation,e))}function jf(t,e,s){return{translationMm:t.translationMm.map((r,n)=>r+e[n]*s),rotation:[...t.rotation]}}function Uf(t,e,s,r){let n=Vd(e,s),a=t.translationMm.map((o,c)=>o-r[c]);return{translationMm:Oo(n,a).map((o,c)=>o+r[c]),rotation:na(n,t.rotation)}}function Df(t,e){if(e==null)return null;let s=t?.occurrences||[];if(!s.some(n=>n.depth!=null))return s.find(n=>n.path===String(e))??null;let r=`/${String(e).split("/")[1]||""}`;return s.find(n=>n.path===r&&n.depth===1)??null}function zf(t,e,s){let r=t.occurrences.find(o=>o.path===e);if(!r||r.depth!=null&&r.depth!==1)return t;let n=p1(s),a=Bf(n,uc(r.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...bs(s),source:"manual"},worldMatrix:n}:o.path.startsWith(i)?{...o,worldMatrix:Bf(a,o.worldMatrix)}:o)}}function Gf(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return lt(at(t,e))}var b1=Object.freeze([0,1,1,0]),Yr=`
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
`,ut=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function g1(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let s=Array.from(e,Number);if(!s.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(s[3]!==0||s[7]!==0||s[11]!==0||s[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return s}function m1(t){let[e,s,r,,n,a,i,,o,c,l]=t,f=a*l-c*i,u=c*r-s*l,h=s*i-a*r,y=o*i-n*l,b=e*l-o*r,d=n*r-e*i,g=n*c-o*a,p=o*s-e*c,m=e*a-n*s,w=e*f+n*u+o*h;if(w===0)throw new TypeError("An occurrence matrix must be invertible");let v=w<0?-1:1;return[v*f,v*y,v*g,0,v*u,v*b,v*p,0,v*h,v*d,v*m,0,0,0,0,1]}function y1(t){let e=new Uint32Array(4);for(let s of t||[]){let r=Number(s);!Number.isInteger(r)||r<0||r>=128||(e[r>>>5]|=1<<(r&31)>>>0)}return e}function Ca(t,e=[],s=[]){let r=new Float32Array(Math.max(1,t.length)*40),n=new Uint32Array(r.buffer);return t.forEach((a,i)=>{let o=i*40;r.set(a,o),r.set(m1(a),o+16),e[i]&&n.set(y1(e[i]),o+32),r.set(s[i]||b1,o+36)}),r}function hc(t,e){let[s,r,n]=e;return[t[0]*s+t[4]*r+t[8]*n+t[12],t[1]*s+t[5]*r+t[9]*n+t[13],t[2]*s+t[6]*r+t[10]*n+t[14]]}function Ut(t,e){if(!e)return null;let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<8;r+=1){let n=hc(t,[e[r&1?3:0],e[r&2?4:1],e[r&4?5:2]]);for(let a=0;a<3;a+=1)s[a]=Math.min(s[a],n[a]),s[a+3]=Math.max(s[a+3],n[a])}return s}function Na(t){return t.every((e,s)=>e===ut[s])}var w1=0,v1=4294901759;function Kf(t,e){let s=t>>>0,r=e>>>0;return s===w1?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:r?"feature":"board",occurrenceIndex:s-1,featureId:r}}function Vf(t){let e=Array.from(t);if(e.length>v1)throw new RangeError("Too many occurrences for the pick target");let s=e.map(g1),r=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),n=e.map((o,c)=>r(o)&&o.key!=null?String(o.key):String(c));if(new Set(n).size!==n.length)throw new TypeError("Occurrence keys must be unique");let a=e.map(o=>r(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>r(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:s,keys:n,hiddenLayers:a,explode:i}}function Hf(t,e,s,r,n){let a=(o,c)=>o===c||o?.length===c?.length&&o?.every((l,f)=>l===c[f]);return s.length>0&&a(t.occurrenceKeys,s)&&r.every((o,c)=>a(t.occurrenceHiddenLayers?.[c],o))&&n.every((o,c)=>a(t.occurrenceExplode?.[c],o))?e.every((o,c)=>a(t.occurrenceMatrices[c],o))?"none":!t.identityOnly&&!(e.length===1&&Na(e[0]))?"moved":"all":"all"}function Ba(t,e,s){let[r,n,a]=e,i=t[0]*r+t[4]*n+t[8]*a+t[12],o=t[1]*r+t[5]*n+t[9]*a+t[13],c=t[2]*r+t[6]*n+t[10]*a+t[14],l=t[3]*r+t[7]*n+t[11]*a+t[15];return!(l>0)||c<0||c>l?null:{x:s.x+(i/l*.5+.5)*s.width,y:s.y+(.5-o/l*.5)*s.height}}var Oa=0;var qf=3,pc=4,D_=Object.freeze(["full","board","body","box"]),gs=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function Pa(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,s=e("boxPx",gs.boxPx),r=Math.max(s,e("boardPx",gs.boardPx)),n=Math.max(r,e("fullPx",gs.fullPx)),a=Math.min(1,Math.max(.05,e("keep",gs.keep)));return{fullPx:n,boardPx:r,boxPx:s,keep:a}}function Fa(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[s,r,n,a]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((f,u)=>f+l[u]),o=(c,l)=>c.map((f,u)=>f-l[u]);return[i(a,s),o(a,s),i(a,r),o(a,r),n,o(a,n)]}var Jr=class{constructor(e,s,r,n=16777216){this.device=e,this.usage=s|Wf.COPY_SRC|Wf.COPY_DST,this.label=r,this.chunkBytes=n,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let r={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(r,null),r}place(e,s){let{size:r}=e,n=null;if(r<=this.chunkBytes/2)for(let o of this.chunks)o===s||o.dedicated||o.free.forEach((c,l)=>{c.size>=r&&(!n||c.size<n.range.size)&&(n={chunk:o,index:l,range:c})});let a,i;if(n)({chunk:a}=n),i=n.range.offset,n.range.size===r?a.free.splice(n.index,1):a.free[n.index]={offset:i+r,size:n.range.size-r};else{let o=r>this.chunkBytes/2,c=o?r:this.chunkBytes;a={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>r?[{offset:r,size:c-r}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(a),i=0}a.used+=r,a.live.add(e),this.usedBytes+=r,Object.assign(e,{buffer:a.buffer,offset:i,chunk:a})}write(e,s){this.device.queue.writeBuffer(e.buffer,e.offset,s)}free(e){let{chunk:s}=e;if(!(!s||!s.live.has(e))){if(this.release(s,e),e.chunk=null,!s.live.size){this.drop(s);return}!s.dedicated&&s.used<s.size*.5&&this.chunks.length>1&&this.repack(s)}}release(e,s){e.used-=s.size,e.live.delete(s),this.usedBytes-=s.size;let r=e.free,n=r.findIndex(a=>a.offset>s.offset);n<0&&(n=r.length),r.splice(n,0,{offset:s.offset,size:s.size}),n+1<r.length&&r[n].offset+r[n].size===r[n+1].offset&&(r[n].size+=r[n+1].size,r.splice(n+1,1)),n>0&&r[n-1].offset+r[n-1].size===r[n].offset&&(r[n-1].size+=r[n].size,r.splice(n,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let s=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let r of[...e.live]){let n={buffer:r.buffer,offset:r.offset};this.release(e,r),this.place(r,e),s.copyBufferToBuffer(n.buffer,n.offset,r.buffer,r.offset,r.size)}this.device.queue.submit([s.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,s)=>e+s.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},Wf=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var bc=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),x1={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},M1=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Ae(t){if(!bc.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function He(t){return t.replace(M1,"")}function gc(t){return Qr(t).map(e=>e.name).join("+")}function Qr(t=[]){let e=new Set;for(let s of t){if(!s?.name||!/^[a-z][a-z0-9-]*$/.test(s.name))throw new Error(`Bad shader feature name ${s?.name}`);if(e.has(s.name))throw new Error(`Shader feature ${s.name} given twice`);e.add(s.name)}return[...t].sort((s,r)=>s.name<r.name?-1:s.name>r.name?1:0)}function k1(t,e="shader"){for(let s of bc){let r=mc(t,s).length;if(r!==1)throw new Error(`${e}: hook ${s} appears ${r} times, expected once`)}$f(t,e)}function Xf(t,e=[],s={}){let r=Qr(e);if(!r.length)return He(t);let n=`${s.family||"shader"}${s.instanced?" (instanced)":""}`;k1(t,n);let a=t;for(let i of bc){if(i==="fs-return"){let{start:u,end:h,indent:y,expression:b}=$f(a,n),d=r.reduce((g,p)=>p.fsReturn?p.fsReturn(g,s):g,b);a=`${a.slice(0,u)}${y}return ${d};
${a.slice(h)}`;continue}let o=x1[i],c=r.map(u=>u[o]?.(s)).filter(Boolean),[l]=mc(a,i),f=c.map(u=>u.endsWith(`
`)?u:`${u}
`).join("");a=`${a.slice(0,l.index)}${f}${a.slice(l.index+l[0].length)}`}return He(a)}function mc(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function $f(t,e){let[s]=mc(t,"fs-return"),r=s.index+s[0].length,n=t.slice(r).match(/^([ \t]*)return (.+);\n/);if(!n)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:s.index,end:r+n[0].length,indent:n[1],expression:n[2]}}var La=64,S1=1,E1=0,yc=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,ja=fa;function Yf(t,e=0){let s=0;for(let a of ja(t))s=Math.max(s,a);let r=La,n=s+1;for(;r<n;)r*=2;return Math.max(r,Math.floor(e)||0)}function Jf(t,e){let s=Math.max(La,Math.floor(e)||0),r=new Uint32Array(s);r.fill(S1);for(let n of ja(t))n<s&&(r[n]=E1);return r}function A1(t){let e=Number(t.drillWidthMm)||0,s=Number(t.drillHeightMm)||e,r=Math.min(e,s),n=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),a=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(n-r)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(s>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:r/2e3,outerRadius:(r/2+a)/1e3,halfLength:Math.abs(e-s)/2e3,angle:Math.abs(e-s)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function xc(t,e){let s=new Map((e||[]).map(r=>[Number(r.id),Number(r.thickness_mm)||0]));return(t||[]).map(r=>{let n=i=>Math.max(0,(s.get(Number(i))||0)/2-.001),a=r.startZMm>=r.endZMm?1:-1;return{...r,startZMm:r.startZMm+a*n(r.startLayerId),endZMm:r.endZMm-a*n(r.endLayerId)}})}var Zr=0,wc=16,vc=24,en=32,Qf=48,Zf=Object.freeze({arrayStride:Qf,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:Zr,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:wc,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:vc,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:en,format:"uint32x4"})])}),Mc=48,Ua=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,eh=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function th(t,e,s){let r=new ArrayBuffer(Math.max(s,t.length)*e),n=new DataView(r);return t.forEach((a,i)=>{let o=i*e,c=A1(a);n.setFloat32(o+Zr,c.x,!0),n.setFloat32(o+Zr+4,c.y,!0),n.setFloat32(o+Zr+8,c.drillRadius,!0),n.setFloat32(o+Zr+12,c.outerRadius,!0),n.setFloat32(o+wc,c.startZ,!0),n.setFloat32(o+wc+4,c.endZ,!0),n.setFloat32(o+vc,c.halfLength,!0),n.setFloat32(o+vc+4,c.angle,!0),n.setUint32(o+en,c.netId,!0),n.setUint32(o+en+4,c.objectId,!0),n.setUint32(o+en+8,c.startLayerId,!0),n.setUint32(o+en+12,c.endLayerId,!0)}),r}function sh(t){return th(t,Qf,0)}function rh(t){return th(t,Mc,1)}var kc=t=>`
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
`,T1=Object.freeze([.231,.51,.965]),Da=`const LIT_NET = vec3f(${T1.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,nh=`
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
${Da}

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

${kc(10)}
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
`,I1={compare:"always",passOp:"keep"},za=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:I1,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var Ga=64,Sc=128,ah=48,_1=.51,Ec=6,ih=`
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
${Da}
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
${kc(7)}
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
  return vec4f(view.color.rgb * shade, ${_1});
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
`,oh=`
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
`;var ch=`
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
${kc(3)}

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
`;var lh=32,Va=.6,R1=`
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
const PING: f32 = ${Va.toFixed(3)};
${Da}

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
`,Ka=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:lh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let s=this.device.createShaderModule({label:"highlight",code:R1});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,s){if(this.targets&&this.width===e&&this.height===s)return this.targets;this.destroyTargets();let r=this.device.createTexture({label:"highlight-ids",size:[e,s],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),n=this.device.createTexture({label:"highlight-depth",size:[e,s],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=s,this.targets={ids:r,depth:n,bindGroups:new Map,idsView:r.createView(),depthView:n.createView()},this.targets}bindGroup(e,s){let r=this.targets,n=e||this.noNets,a=r.bindGroups.get(n);if(a?.netMask!==s){let i=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:r.idsView},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:s}}]});a={netMask:s,group:i},r.bindGroups.set(n,a)}return a.group}write({width:e,height:s,ping:r,scale:n,feature:a}){let i=new ArrayBuffer(lh),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,s,1/e,1/s,r,n],0),c[6]=a>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var _c=Object.freeze([.35,-.5,.8,0]);function B1(t){let[e,s,r]=_c,n=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*s+t[i*4+2]*r),a=Math.hypot(...n)||1;return[...n.map(i=>i/a),0]}var At=256,Ac=112,Ls="rg32uint",nr=At/4,O1=256,Tc={compare:"always",passOp:"zero"},P1={compare:"always",passOp:"replace"},F1={compare:"not-equal",passOp:"keep"},L1={compare:"equal",passOp:"keep"},hh="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",ph=32,bh=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/ph)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,Xa=`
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
${hh}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${yc}
${Kr}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${Ae("decl")}struct VertexInput {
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
${Ae("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${Ae("vs-end")}  return output;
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
${Ae("fs-begin")}  let kind = u32(draw.flags.x);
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
${Ae("fs-return")}  return vec4f(aces(lit), alpha);
}
`,j1=He(Xa),$a=`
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
${hh}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${yc}
${Kr}
${Ae("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${Ae("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${Ae("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ae("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${Ae("fs-return")}  return vec2u(1u, input.objectId);
}
`,U1=He($a),Cc=`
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
${Kr}
${Ae("decl")}${Ua}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Ae("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${bh}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
${Ae("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Ae("fs-begin")}  if (input.visible == 0u) { discard; }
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
${Ae("fs-return")}  return vec4f(lit, 1.0);
}
`,D1=He(Cc),Nc=`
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
${Kr}
${Ae("decl")}${Ua}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Ae("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${bh}  let world = vec3f(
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
${Ae("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ae("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${Ae("fs-return")}  return vec2u(1u, input.objectId);
}
`,z1=He(Nc);function js(t,e){return e.reduce((s,[r,n])=>{if(s.split(r).length!==2)throw new Error(`Shader variant anchor not found once: ${r.slice(0,60)}`);return s.replace(r,()=>n)},t)}var Bc=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],Ya=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${ou}fn netEmphasized(id: u32) -> bool {`]],gh="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",mh=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,Oc=js(Xa,[Bc,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${Yr}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...Ya,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),yh=He(Oc),Pc=js($a,[Bc,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${Yr}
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
  }`],[`${Ae("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${Ae("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...Ya,[gh,mh]]),wh=He(Pc),G1=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,dh="@group(0) @binding(1) var<uniform> draw: Draw;",Ja=[dh,`${dh}
${G1}`],Qa=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],vh=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],xh=js(Xa,[Ja,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],Qa]),Mh=js(Oc,[Ja,vh,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],Qa]),kh=js($a,[Ja,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],Qa]),Sh=js(Pc,[Ja,vh,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],Qa]),Eh=He(xh),Ah=He(Mh),Th=He(kh),Ih=He(Sh),Ic=64,K1=6,V1=`${eh}
${Yr}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function _h(t,e,s=[]){return js(t,[Bc,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[Ua,V1],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...s])}var Rh=_h(Cc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...Ya,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),Ch=_h(Nc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...Ya,[gh,mh]]),Nh=He(Rh),Bh=He(Ch),Oh=`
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
${Yr}
${Ae("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${Ae("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${Ae("vs-end")}  return output;
}
`,Ph=`${Oh}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Ae("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Ae("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,Fh=He(Ph),Lh=`${Oh}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ae("fs-begin")}${Ae("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,jh=He(Lh),Fc=`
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
`,uh=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],iR=Object.freeze({main:yh,pick:wh,barrel:Nh,barrelPick:Bh,box:Fh,boxPick:jh,cull:Fc,component:Eh,componentInstanced:Ah,componentPick:Th,componentPickInstanced:Ih}),Uh=Object.freeze({main:{output:"color",single:Xa,instanced:Oc,world:["output.world","output.world"]},pick:{output:"pick",single:$a,instanced:Pc,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:Cc,instanced:Rh,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:Nc,instanced:Ch,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:xh,instanced:Mh,world:["output.world","output.world"]},componentPick:{output:"pick",single:kh,instanced:Sh,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Ph,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:Lh,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),oR=Object.freeze(Object.keys(Uh));function Ha(t,e,s=[]){let r=Uh[t],n=r?.[e?"instanced":"single"];if(!n)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return Xf(n,s,{family:t,instanced:e,output:r.output,world:r.world[e?1:0]})}var cR=Object.freeze({main:j1,pick:U1,barrel:D1,barrelPick:z1,mainInstanced:yh,pickInstanced:wh,barrelInstanced:Nh,barrelPickInstanced:Bh,component:Eh,componentInstanced:Ah,componentPick:Th,componentPickInstanced:Ih,box:Fh,boxPick:jh,cull:Fc}),H1=new Float32Array(256),ms=class t{static async create(e,{sampleCount:s=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let n=r.features.has("depth32float-stencil8"),a=await r.requestDevice(n?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,a,{stencil:n,sampleCount:s})}constructor(e,s,{shareFrom:r=null,stencil:n=!1,sampleCount:a=1}={}){if(this.canvas=e,this.device=s,this.shareFrom=r,this.stencil=r?r.stencil:!!n,this.sampleCount=r?r.sampleCount:a===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!r,this.occurrenceBase=0,r?(this.context=r.context,this.format=r.format):(s.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),s.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=O1,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*nr),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=s.createBuffer({size:Ac,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=r?s.createBuffer({label:"analytic-globals",size:Ac,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=s.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...ut]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,Ca(this.occurrenceMatrices)),this.barrelRecordBuffer=s.createBuffer({label:"barrel-records",size:Mc,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=s.createBuffer({label:"component-placements",size:Ic,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.cullStale=!0,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...gs},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],r)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=r[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(Ac),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(At/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=La,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=Gr,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),r&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let s=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=s;let r=this.vertexBuffers=[{arrayStride:20,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,s){let r=this.pipelineLayout,n=this.vertexBuffers,a=(c,l)=>this.makePipeline(r,e,this.format,n,`${c}${s}`,l),i=a("main",{stencil:Tc,blend:!1}),o=a("main-blend");return{main:i,mark:this.stencil?a("main-mark",{stencil:P1,blend:!1}):i,blend:o,translucent:a("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?a("mask",{stencil:F1}):o,maskCovered:this.stencil?a("mask-covered",{stencil:L1,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let s=new Uint32Array(e*5);s.set(this.slotArgs);let r=new Uint32Array(e).fill(4);r.set(this.slotClasses),this.slotArgs=s,this.slotClasses=r,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:s.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,s),this.device.queue.writeBuffer(this.classesBuffer,0,r),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.cullStale=!0,this.bundleCache?.clear()}setSlot(e,s,r){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=s,this.slotClasses[e]=r,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,s){let r=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return r>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(r,e,s),r}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:s,keys:r,hiddenLayers:n,explode:a}=Vf(e??[ut]),i=Hf(this,s,r,n,a);if(i!=="none"){if(this.occurrenceMatrices=s,this.occurrenceKeys=r,this.occurrenceHiddenLayers=n,this.occurrenceExplode=a,this.identityOnly=!this.alwaysInstanced&&s.length===1&&Na(s[0]),this.identityOnly||this.ensureInstancedPipelines(),s.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(s.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),s.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Ca(s,n,a)),i==="moved"){this.invalidate();return}this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(pc)),this.cullStale=!0,this.selectedOccurrence>=s.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((s,r)=>[...e?.[r]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((s,r)=>e?.[r]?[...e[r]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Ca(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let s of this.entries)s.innerCopper&&(s.drawClass=fh(s,e),this.setSlot(s.slot,s.indexCount,s.drawClass));this.cullStale=!0,this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.cullStale=!0,this.invalidate()}setLodThresholds(e){this.lodThresholds=Pa({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let s=this.occurrenceMatrices[0];return Na(s)?e:qt(e,s)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.cullStale=!0,this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,s=this.shareFrom?.cull,r=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),n=s?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...r("read-only-storage")},{binding:2,...r("storage")},{binding:3,...r("storage")},{binding:4,...r("storage")},{binding:5,...r("storage")},{binding:6,...r("read-only-storage")}]}),a=s&&{layout:n,classify:s.classify,writeArgs:s.writeArgs};if(!a){let i=this.createShaderModule(Fc,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[n]});a={layout:n,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...a,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(pc)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],s=[],r=[];e.forEach(([l,f],u)=>{for(let y of f)s.push(...y,...l);let h=u*4;r.push(h,h+1,h+2,h,h+2,h+3)});let n=new Float32Array(s),a=new Uint16Array(r),i=this.device.createBuffer({label:"box-vertices",size:n.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:a.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,n),this.device.queue.writeBuffer(o,0,a);let c=this.device.createBuffer({size:At,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:a.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(At/4)},this.setSlot(1,a.length,3)}writeBoxDraw(){let e=this.box.scratch,[s,r,n,a,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([a-s,i-r,o-n,0],4),e.set([s,r,n,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,s){let r=this.cull,n=new Float32Array(r.scratch),a=new Uint32Array(r.scratch);n.fill(0),Fa(s.matrix).forEach((d,g)=>n.set(d,g*4));let i=s.lod;i&&n.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];n.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:f,keep:u}=this.lodThresholds;n.set([i?.pixelScale||0,c,f,u],36);let h=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?Oa+1:0;a.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,h,this.nextSlot],40),a[44]=this.barrels?.instanceCount||0,n[45]=l,this.device.queue.writeBuffer(r.uniform,0,r.scratch),e.clearBuffer(r.counters);let y=e.beginComputePass({label:"cull"});y.setBindGroup(0,r.bindGroup),y.setPipeline(r.classify),y.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),y.setPipeline(r.writeArgs),y.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),y.end(),this.cullStale=!1;let b=performance.now();return!r.reading&&b-r.readAt>250?(e.copyBufferToBuffer(r.counters,0,r.readback,0,16),r.readAt=b,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let s=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[r,n,a,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:r,board:n-r,body:a-n,box:i,culled:Math.max(0,s-a-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:s,board:r,body:n,box:a}=this.cullCounts;return e===5?s+r+n:e===0?s+r:e===1?s:e===2?(s+r)*(this.barrels?.instanceCount||0):a}targetMemoryBytes(){let e=(this.canvas?.width||0)*(this.canvas?.height||0),s=this.stencil?8:4,r=this.sampleCount||1,n=s*r+(r>1?4*r+s:0)+8;return e*n}gpuMemoryBytes(){let e=0;for(let s of this.entries)s.sharedKey||(e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0));if(!this.shareFrom&&this.sharedAllocations)for(let s of this.sharedAllocations.values())e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let s of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.placementBuffer,this.drawSlotBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=s?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.targetMemoryBytes(),e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},s=0,r=0;for(let l of this.entries){let f=l.vertexAllocation?.size||0,u=l.indexAllocation?.size||0;s+=f,r+=u;let h=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[h]=(e[h]||0)+f+u}let n=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,f)=>l+(f?.size||0),0),a=[this.occurrenceBuffer,this.placementBuffer,this.drawSlotBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,f)=>l+(f?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:s,index:r,geometry:e,barrels:n,occurrences:a,analytic:o,mesh:c,targets:this.targetMemoryBytes(),entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,s,r=this.sampleCount){let n=this.activeSampleCount;this.activeSampleCount=r;try{let a=this.pipelineLayout,i=gc(s),o=h=>Ha(h,e,s),c=i?`+${i}`:"",l=r!==this.sampleCount?`-s${r}`:"",f=`${e?"-instanced":""}${c}${l}`,u={...this.makeMainPipelines(o("main"),f),pick:this.makePipeline(a,o("pick"),Ls,this.vertexBuffers,`pick${f}`),barrel:this.makeBarrelPipeline(a,o("barrel"),this.format,`barrel${f}`,!e),barrelPick:this.makeBarrelPipeline(a,o("barrelPick"),Ls,`barrel-pick${f}`,!e)};return e&&(u.box=this.makePipeline(a,o("box"),this.format,uh,`box${c}${l}`),u.boxPick=this.makePipeline(a,o("boxPick"),Ls,uh,`box-pick${c}${l}`)),this.pipelineSetKinds.set(u,{instanced:e,features:Qr(s),key:i,sampleCount:r}),u}finally{this.activeSampleCount=n}}setShaderFeatures(e=[]){let s=Qr(e),r=gc(s);r!==this.shaderFeatureKey&&(this.shaderFeatures=s,this.shaderFeatureKey=r,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,s=this.activeSampleCount||this.sampleCount){let r=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),s===r.sampleCount){if(!this.shaderFeatureKey)return e?r.instancedPipelines:r.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=r.featurePipelineSets.get(i);return o||(o=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(i,o)),o}let n=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${s}`,a=r.featurePipelineSets.get(n);return a||(a=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(n,a)),a}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,s,r){e.setBindGroup(0,s.bindGroup);let n=s.vertexAllocation,a=s.indexAllocation;e.setVertexBuffer(0,n.buffer,n.offset,n.size),e.setIndexBuffer(a.buffer,s.indexFormat,a.offset,a.size),r?e.drawIndexedIndirect(this.argsBuffer,s.slot*20):e.drawIndexed(s.indexCount,s.placementCount||1)}drawBarrels(e,s,r,n){e.setPipeline(s),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),r?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,n)}drawBox(e,s){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(s),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let r=cu(this.occurrenceEmphasis);this.emphasisStride=r.stride,e=r.data}else this.emphasisStride=0,e=nu(this.emphasizedNetIds,this.netMaskCapacity,Hr,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let r=this.netMaskCapacity;for(;r<e.length;)r*=2;this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()}let s=new Uint32Array(this.netMaskCapacity);s.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,s)}setOccurrenceEmphasis(e,{dimCopper:s=!1}={}){let r=Array.isArray(e)&&e.some(n=>n&&n.size);this.occurrenceEmphasis=r?e.map(n=>n&&n.size?new Map(n):null):null,this.dimCopper=!!s,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=Vr(e),this.netColorSlots=au(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let s=ru(this.emphasizedNetIds,this.netMaskCapacity);s!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*At);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*At,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,s=new Float32Array(e*nr);s.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=s,this.drawStagingU32=new Uint32Array(s.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let s=1/0,r=-1;for(let n of e)s=Math.min(s,n.drawSlot),r=Math.max(r,n.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,s*At,this.drawStaging,s*nr,(r-s+1)*nr)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,s=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:s,size:At}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=Jf(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=ja(e);let s=Yf(this.hiddenFeatureIds,this.featureMaskCapacity);s!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=s,this.featureMaskBuffer=this.createFeatureMaskBuffer(s),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,s=!0){let r={format:this.depthFormat,depthWriteEnabled:s,depthCompare:"greater"};return this.stencil&&e&&(r.stencilFront=e,r.stencilBack=e),r}makePipeline(e,s,r,n,a,i={}){let o=this.createShaderModule(s,a);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:n},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:r,blend:r===Ls||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(r)}})}makeBarrelPipeline(e,s,r,n,a=!0){let i=this.createShaderModule(s,n);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...a?[Zf]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:r,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(r)}})}samplesFor(e){return e===Ls?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,s){let r=this.device.createShaderModule({label:`pcb-${s}`,code:e});return typeof r.getCompilationInfo=="function"&&r.getCompilationInfo().then(n=>{let a=[...n.messages||[]];if(a.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${s}`);for(let i of a)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),r}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===s&&this.canvas.height===r)return;this.canvas.width=s,this.canvas.height=r,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let n=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[s,r],format:this.depthFormat,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=n>1?this.device.createTexture({label:"color-msaa",size:[s,r],format:this.format,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=n>1?this.device.createTexture({label:"pick-depth",size:[s,r],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=n>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[s,r],format:Ls,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,s){let r=this.shareFrom||this,n=s?.shareKey||null,a=this.arenas(),i,o,c,l,f,u,h=null,y=n?r.sharedAllocations?.get(n):null,b=y?null:e.packed||rr(e),d=e.packed?.indexCount??e.indices?.length;if(y&&y.indexCount===d)y.refs+=1,i=y.vertexAllocation,o=y.indexAllocation,c=y.indexFormat,l=y.indexCount,f=y.quantMin,u=y.quantSize,h=n;else{let v=b||e.packed||rr(e);i=a.vertex.alloc(v.vertices.byteLength),a.vertex.write(i,v.vertices),o=a.index.alloc(v.indices.byteLength),a.index.write(o,v.indices),c=v.indexFormat,l=v.indexCount,f=v.quantMin,u=v.quantSize,n&&!y&&(r.sharedAllocations??=new Map,r.sharedAllocations.set(n,{vertexAllocation:i,indexAllocation:o,indexFormat:c,indexCount:l,quantMin:f,quantSize:u,refs:1}),h=n)}let g=this.allocateDrawSlot(),p=this.makeBindGroup(this.drawSlotBuffer,g*At),m=fh(s,this.innerCopperAtFull),w={...s,sharedKey:h,drawClass:m,slot:this.allocSlot(l,s.placements?K1|s.placements<<3:m),placementCount:s.placements||0,placementBase:0,bounds:e.bounds||s.bounds||null,id:this.nextEntryId++,vertexAllocation:i,indexAllocation:o,quantMin:f,quantSize:u,indexFormat:c,indexCount:l,drawSlot:g,bindGroup:p};return this.entries.push(w),this.cullStale=!0,this.bundleCache.clear(),this.invalidate(),w}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new Jr(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new Jr(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let s=r=>r.chunks.reduce((n,a)=>n+a.free.filter(i=>i.offset+i.size<a.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:s(e.vertex)+s(e.index)}}ghostPipeline(e,s){let r=this.componentPipelines(e),n=s?"ghost":"bakedGhost";if(!r[n]){let a=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=a.sampleCount}=a.pipelineSetKinds.get(e),f=a.activeSampleCount;a.activeSampleCount=l;try{r[n]=a.makePipeline(a.pipelineLayout,Ha(s?"component":"main",i,o),a.format,a.vertexBuffers,`${s?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==a.sampleCount?`-s${l}`:""}`,{stencil:Tc,depthWrite:!1})}finally{a.activeSampleCount=f}}return r[n]}componentPipelines(e){let s=this.shareFrom||this,r=s.componentPipelineSets.get(e);if(!r){let{instanced:n,features:a,key:i,sampleCount:o=s.sampleCount}=s.pipelineSetKinds.get(e),c=s.pipelineLayout,l=s.vertexBuffers,f=Ha("component",n,a),u=Ha("componentPick",n,a),h=`${n?"-instanced":""}${i?`+${i}`:""}${o!==s.sampleCount?`-s${o}`:""}`,y=s.activeSampleCount;s.activeSampleCount=o;try{r={main:s.makePipeline(c,f,s.format,l,`component${h}`,{stencil:Tc,blend:!1}),blend:s.makePipeline(c,f,s.format,l,`component-blend${h}`),pick:s.makePipeline(c,u,Ls,l,`component-pick${h}`)}}finally{s.activeSampleCount=y}s.componentPipelineSets.set(e,r)}return r}addInstancedPrimitives(e){let s=e.map(({primitive:r,placements:n,metadata:a})=>{let i=this.addPrimitive(r,{...a,placements:n.length});return i.placementRecords=n,i});return this.writePlacements(),s}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),s=e.reduce((o,c)=>o+c.placementRecords.length,0),r=new ArrayBuffer(Math.max(1,s)*Ic),n=new Float32Array(r),a=new Uint32Array(r),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(Ic/4);n.set(c.rows,l),a[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<r.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,r),this.invalidate()}removeEntries(e){if(!e?.length)return;let s=this.shareFrom||this,r=new Set(e.map(n=>n.id));for(let n of e){let a=this.arenas();if(n.sharedKey&&s.sharedAllocations?.has(n.sharedKey)){let i=s.sharedAllocations.get(n.sharedKey);i.refs-=1,i.refs<=0&&(s.sharedAllocations.delete(n.sharedKey),i.vertexAllocation&&a.vertex.free(i.vertexAllocation),i.indexAllocation&&a.index.free(i.indexAllocation))}else n.vertexAllocation&&a.vertex.free(n.vertexAllocation),n.indexAllocation&&a.index.free(n.indexAllocation);this.freeDrawSlots.push(n.drawSlot),n.slot!=null&&(this.setSlot(n.slot,0,4),this.freeSlots.push(n.slot))}this.entries=this.entries.filter(n=>!r.has(n.id)),e.some(n=>n.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let s=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(s,{timeout:250}):setTimeout(s,16)}dispose(){this.disposed=!0,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let s=ph,r=[],n=[],a=(d,g,p)=>{let m=r.length/7;for(let w=0;w<s;w+=1){let v=Math.PI*2*(w+.5)/s,x=Math.cos(v),E=Math.sin(v),[S,T,R]=p(x,E);r.push(x,E,g,S,T,R,d)}return m},i=(d,g)=>{for(let p=0;p<s;p+=1){let m=(p+1)%s;n.push(d+p,d+m,g+m,d+p,g+m,g+p)}};for(let d of[0,1]){let g=d?(p,m)=>[-p,-m,0]:(p,m)=>[p,m,0];i(a(d,0,g),a(d,1,g))}for(let[d,g]of[[0,1],[1,-1]]){let p=()=>[0,0,g];i(a(0,d,p),a(2,d,p))}let o=new Float32Array(r),c=new Uint16Array(n),l=sh(e),f=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),u=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),h=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(f,0,o),this.device.queue.writeBuffer(u,0,c),this.device.queue.writeBuffer(h,0,l);let y=rh(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:y.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,y);let b=this.device.createBuffer({size:At,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:f,indexBuffer:u,instanceBuffer:h,indexCount:c.length,instanceCount:e.length,drawBuffer:b,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let s=!this.layerOffsetsUploaded,r=Math.min(256,e.length);if(!s){for(let n=0;n<r;n+=1)if(e[n]!==this.lastLayerOffsets[n]){s=!0;break}}if(s){this.lastLayerOffsets.fill(0);for(let n=0;n<r;n+=1)this.lastLayerOffsets[n]=e[n];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:s,layerOffsets:r}=e;this.resize(),this.uploadLayerOffsetsIfChanged(r);let n=this.context.getCurrentTexture().createView(),a=0,i=0,o=!!(e.highlight&&s.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&s.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),f=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{s.forEach((u,h)=>{let y=this.device.createCommandEncoder(),b=!this.identityOnly&&this.encodeCull(y,u),d=y.beginRenderPass({colorAttachments:[this.colorAttachment(n,h===0,h===s.length-1)],depthStencilAttachment:this.depthAttachment()}),g=Wa(u.viewport,this.canvas.width,this.canvas.height);d.setViewport(g.x,g.y,g.width,g.height,0,1),d.setScissorRect(g.x,g.y,g.width,g.height),this.analytic&&(this.analytic.viewport=g);let p=this.encodeDraws(d,u,c);a+=p.triangles,i+=p.draws,d.end(),this.device.queue.submit([y.finish()]),b&&this.readCullCounts()})}finally{this.activeSampleCount=f}this.frameStats={triangles:Math.round(a),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e,s=this){let[r]=e.panels,{width:n,height:a}=this.canvas;s.highlightPass||=new Ka(s);let i=s.highlightPass,o=i.ensure(n,a),c=Wa(r.viewport,n,a),l=this.canvas.clientWidth?n/this.canvas.clientWidth:1,f=Math.ceil($1*l),u=this.highlightBox(e),h=u===void 0?c:u&&Q1(u,this.analyticView(r.matrix),c,f);if(!h){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let y=this.device.createCommandEncoder({label:"highlight"}),b={view:o.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let d=y.beginRenderPass({colorAttachments:[{view:o.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b});d.setViewport(c.x,c.y,c.width,c.height,0,1),d.setScissorRect(h.x,h.y,h.width,h.height),this.analytic&&(this.analytic.viewport=c);let g=this.encodeHighlightIds(d,r,e);d.end(),this.frameStats.highlightDraws=g+1,this.frameStats.highlightPixels=h.width*h.height;let p=e.xray?0:e.selectedFeatureId||0;i.write({width:n,height:a,ping:e.pingAge??99,scale:l,feature:p});let m=y.beginRenderPass({colorAttachments:[{view:s.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});m.setScissorRect(h.x,h.y,h.width,h.height),m.setPipeline(i.pipeline),m.setBindGroup(0,i.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),m.draw(3),m.end(),this.device.queue.submit([y.finish()])}litNets(e){let s=new Set(this.occurrenceEmphasis?this.occurrenceEmphasis[0]?.keys():this.emphasizedNetIds);return e&&s.add(Number(e)),s}selectedEntries(e,s=null){return e?this.entries.filter(r=>r.kind==="component"&&(r.placementRecords?r.placementRecords.some(n=>n.featureId===e):!s||!r.bounds||Y1(r.bounds,s))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let s=null;for(let r of this.selectedEntries(e.selectedFeatureId,null)){if(!r.placementRecords||!r.bounds)return;for(let n of r.placementRecords){if(n.featureId!==e.selectedFeatureId)continue;let a=J1(n.rows,r.bounds);s=s?[0,1,2].map(i=>Math.min(s[i],a[i])).concat([3,4,5].map(i=>Math.max(s[i],a[i]))):a}}return s}encodeHighlightIds(e,s,r){if(this.writeGlobals(s.matrix,r.activeNetId,s.layerId,r.time,r.selectedFeatureId),r.xray){if(!this.analytic)return 0;let o=s.layerId?new Set([s.layerId]):r.visibleLayers;return this.analytic.encodeInto(e,r.layerOffsets,o,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(r.activeNetId),o)})}let{pipelines:n,indirect:a}=this.drawSet(),i=this.selectedEntries(r.selectedFeatureId,r.selectedBox).filter(o=>this.visible(o,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,!1,r.visibleTileIds));for(let o of i)this.writeDraw(o,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,o,a);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let s=[];for(let r of e.visibleLayers||[]){let n=this.analytic.layerZ(Number(r));n!==null&&s.push({layerId:Number(r),offset:e.compareOffsets?.get(r)||e.compareOffsets?.get(Number(r))||[0,0,0],z:n})}return s}encodeFlatLayers(e,s,r,n,a){let i=new Map(r.map(l=>[l.layerId,l])),o={matrix:s,flat:i,isolateNet:n,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,H1,new Set(i.keys()),a,o)}finally{this.innerCopperMode=c}}renderInto(e,s,r){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let n=this.device.createCommandEncoder({label:"inset"}),a={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=n.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:a}),o=Wa(s.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,s,r);return i.end(),this.device.queue.submit([n.finish()]),c}encodeDraws(e,s,{activeNetId:r,selectedFeatureId:n,time:a,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:f,boardOpacity:u,isolateNet:h,compareMode:y=!1,compareOffsets:b=new Map,layerAlphas:d=null,visibleTileIds:g=null,layerOffsets:p=null,xray:m=!1,xrayParts:w=null,selectionOutline:v=!1,interactive:x=!1,quiet:E=!1,haze:S,faintFaces:T,deferNets:R=!1}){let _=0,I=0,N=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(s.matrix,r,s.layerId,a,v?0:n),this.relief?.ready&&!y)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,s.matrix)};let{pipelines:C,indirect:B,barrelInstances:P}=this.drawSet(),F=!l||!!(r||this.netHighlightActive),H=!!(m&&!y),$=y||!!b?.size||!!d?.size,j=this.drawStateCache,D=(le,Z)=>{if(!Z)return le===null;if(!le||le.length!==Z.size)return!1;for(let O=0;O<le.length;O+=1)if(!Z.has(le[O]))return!1;return!0},re=!$&&j!==null&&j.version===this.version&&j.panelLayer===s.layerId&&j.showBoard===o&&j.showComponents===c&&j.hidePaste===F&&j.ghosting===H&&j.componentOpacity===f&&j.boardOpacity===u&&j.isolateNet===h&&D(j.visibleLayers,i)&&j.visibleTileIds===g&&j.xrayParts===w&&j.layerOffsetsVersion===this.layerOffsetsVersion&&j.indirect===B&&j.shaderFeatureKey===this.shaderFeatureKey&&j.sampleCount===(this.activeSampleCount||this.sampleCount),Y,te,W,ge,de=null;if(re)({visibleEntries:Y,ghostEntries:te,opaqueEntries:W,blendedEntries:ge,opaqueBundle:de}=j);else{Y=this.entries.filter(Z=>this.visible(Z,s.layerId,i,o,c,f,y,g)&&!(F&&Z.boardRole==="paste")&&!(Z.side&&this.hiddenBoardLayers?.has(`${Z.boardRole}:${Z.side}`))),te=H?Y.filter(Z=>Z.kind==="component"&&(!w||!Z.placementRecords||Z.placementRecords.some(O=>w.has(O.featureId)))):[];let le=Z=>Z.kind==="component"&&f<.999||Z.kind==="board"&&Z.boardRole!=="paste"&&u<.999||d!=null&&(d.get(Z.layerId)??1)<.999;W=Y.filter(Z=>!qa(Z)&&!le(Z)&&!(H&&Z.kind==="component")).sort((Z,O)=>+!!Z.stencilMark-+!!O.stencilMark),ge=Y.filter(Z=>(qa(Z)||le(Z))&&!(H&&Z.kind==="component")).sort((Z,O)=>qa(Z)-qa(O));for(let Z of Y)this.writeDraw(Z,r,f,u,h,y,b.get(Z.layerId),d?.get(Z.layerId)??1);this.flushDraws(Y),W.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(de=this.renderBundle(W,s.layerId)),$?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:s.layerId,showBoard:o,showComponents:c,hidePaste:F,ghosting:H,componentOpacity:f,boardOpacity:u,isolateNet:h,visibleLayers:i?[...i]:null,visibleTileIds:g,xrayParts:w,layerOffsetsVersion:this.layerOffsetsVersion,indirect:B,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:Y,ghostEntries:te,opaqueEntries:W,blendedEntries:ge,opaqueBundle:de}}de?e.executeBundles([de]):this.drawEntries(e,W,C,B);for(let le of Y)_+=le.indexCount/3*this.countFor(le.drawClass)*(le.placementCount||1);if(I+=Y.length,this.analytic&&!y&&(N={matrix:this.analyticView(s.matrix),showBoard:o,boardOpacity:u,hidePaste:F,isolateNet:h,panelLayer:s.layerId,assemblyOpacity:l?1:f,hiddenBoardLayers:this.hiddenBoardLayers,xray:m,litNets:m?this.litNets(r):null,quiet:E,haze:S,faintFaces:T,interactive:!!x},I+=this.analytic.encodeInto(e,p,s.layerId?new Set([s.layerId]):i,!1,N),I+=this.analytic.encodeBarrels(e,p,N.matrix),I+=this.analytic.encodeArrows(e)),this.analytic&&y){let le=this.analyticFlatLayers({compareMode:y,visibleLayers:i,compareOffsets:b});le.length&&(I+=this.encodeFlatLayers(e,s.matrix,le,h,!1))}if(!y&&this.barrels&&!this.analytic?.hasBarrels()&&(s.layerId===0||i.has(s.layerId))&&(this.writeBarrelDraw(h),this.drawBarrels(e,C.barrel,B,P),_+=this.barrels.indexCount/3*this.countFor(2),I+=1),B&&!y&&(this.drawBox(e,C.box),_+=12*this.countFor(3),I+=1),N&&(I+=this.analytic.encodeGhostBarrels(e),I+=this.analytic.encodeBlended(e,p,s.layerId?new Set([s.layerId]):i,N)),this.drawBlended(e,ge,C,B),te.length)for(let le of te)e.setPipeline(this.ghostPipeline(C,!!le.placementCount)),this.drawEntry(e,le,B);if(N&&(this.netContext=N),m&&N&&!R&&(I+=this.analytic.encodeNetOnTop(e,p,s.layerId?new Set([s.layerId]):i,N)),this.meshOverlay?.shown&&!y){let le=this.meshOverlay.encode(e,this.analyticView(s.matrix),p,s.layerId?new Set([s.layerId]):i);_+=le.triangles,I+=le.draws}return{triangles:_,draws:I}}encodeNets(e,s,{xray:r,visibleLayers:n,layerOffsets:a}){return!r||!this.analytic||!this.netContext?.litNets?.size?0:this.analytic.encodeNetOnTop(e,a,s.layerId?new Set([s.layerId]):n,this.netContext)}picksBody(e){return!!(this.analytic&&e.showBoard&&!e.compareMode&&(e.boardOpacity??1)>=.999)}encodeBodyPick(e,s,r){this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId),this.analytic.encodeBodyPick(e,r.layerOffsets,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:!0,boardOpacity:r.boardOpacity})}colorAttachment(e,s=!0,r=!0,n=this.colorTargetView||this.colorTarget?.createView()){let a={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:s?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?a:{...a,view:n,resolveTarget:e,storeOp:r?"discard":"store"}}insetColorView(e,s){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==s){this.insetColor?.texture.destroy();let r=this.device.createTexture({label:"inset-msaa",size:[e,s],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:r,view:r.createView(),width:e,height:s}}return this.insetColor.view}}depthAttachment(e=!1){let n={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),n}drawEntries(e,s,r,n){let a=null;for(let i of s){let o=i.placementCount?this.componentPipelines(r).main:i.stencilMark?r.mark:r.main;o!==a&&(e.setPipeline(o),a=o),this.drawEntry(e,i,n)}}drawBlended(e,s,r,n){for(let a of s)if(a.boardRole==="soldermask"&&a.kind==="board")e.setPipeline(r.mask),this.drawEntry(e,a,n),r.maskCovered&&(e.setPipeline(r.maskCovered),this.drawEntry(e,a,n));else{let i=a.translucent?r.translucent??r.blend:r.blend;e.setPipeline(a.placementCount?this.componentPipelines(r).blend:i),this.drawEntry(e,a,n)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,s,r,n,a,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&r.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?s===0&&r.has(e.layerId):e.kind==="board"?s===0&&n:e.kind==="component"?s===0&&a&&i>.001:s?e.layerId===s:r.has(e.layerId)}writeGlobals(e,s,r,n,a=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,s||0,!0),c.setUint32(68,r||0,!0),c.setFloat32(72,n,!0),c.setFloat32(76,s||this.netHighlightActive?1:0,!0),c.setUint32(80,a||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(_c,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?B1(l):_c,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,s,r,n=1,a=!1,i=!1,o=null,c=1){let l=e.drawSlot*nr,f=this.drawStaging;f.fill(0,l,l+nr);let u=e.color||e.material.baseColor;f[l]=u[0],f[l+1]=u[1],f[l+2]=u[2],f[l+3]=u.length>3?u[3]:1,f[l+4]=e.material.metallic||0,f[l+5]=e.material.roughness??.72,f[l+6]=e.opacityScale!=null?r:0,f[l+7]=q1[e.drawClass]??1;let h=X1(e);f[l+8]=o?.[0]||0,f[l+9]=o?.[1]||0,f[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+h,f[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let y=Number.isFinite(u?.[3])?u[3]:1,b=e.kind==="component"?r*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?n*W1(e,y):c,d=e.kind==="copper"?1:e.kind==="component"?2:0,g=a?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(f[l+12]=d,f[l+13]=b,f[l+14]=g,f[l+15]=i?1:0,e.placementCount){let w=this.drawStagingU32;w[l+16]=e.placementBase,w[l+17]=e.placementCount}let p=e.quantMin,m=e.quantSize;f[l+20]=p[0],f[l+21]=p[1],f[l+22]=p[2],f[l+24]=m[0],f[l+25]=m[1],f[l+26]=m[2]}writeBarrelDraw(e=!1){let s=this.barrelDrawScratch;s.fill(0),s.set(this.barrelColor,0),s.set([.75,.32,0,0],4),s.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,s)}renderBundle(e,s){let r=this.activeSampleCount||this.sampleCount,{pipelines:n,indirect:a}=this.drawSet(r),{vertex:i,index:o}=this.arenas(),c=`${s}:${a?"indirect":"single"}:${this.shaderFeatureKey}:s${r}:${i.generation}.${o.generation}:${e.map(h=>h.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let f=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:r});this.drawEntries(f,e,n,a);let u=f.finish();return this.bundleCache.set(c,u),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),u}pick(e,s,r,n){let a=this.pickSerial.then(()=>this.performPick(e,s,r,n));return this.pickSerial=a.catch(()=>0),a}async performPick(e,s,r,n){this.resize();let a=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));this.uploadLayerOffsetsIfChanged(n.layerOffsets);let o=this.device.createCommandEncoder();!this.identityOnly&&this.cullStale&&this.encodeCull(o,e);let c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=Wa(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(a,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,n),c.end(),this.readPick(o,a,i)}encodePick(e,s,r){if(this.relief?.ready&&!r.compareMode)return;this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId);let{pipelines:n,indirect:a,barrelInstances:i}=this.drawSet();e.setPipeline(n.pick);let o=[];for(let c of this.entries)this.visible(c,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,r.compareMode,r.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,r.compareMode,r.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,c,a);if(!r.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(r.isolateNet),this.drawBarrels(e,n.barrelPick,a,i)),a&&!r.compareMode&&this.drawBox(e,n.boxPick),this.analytic&&!r.compareMode){let c=s.layerId?new Set([s.layerId]):r.visibleLayers;this.analytic.encodeInto(e,r.layerOffsets,c,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:r.showBoard,quiet:r.quiet}),this.analytic.encodeBarrels(e,r.layerOffsets,this.analyticView(s.matrix),!0)}if(this.analytic&&r.compareMode){let c=this.analyticFlatLayers(r);c.length&&this.encodeFlatLayers(e,s.matrix,c,r.isolateNet,!0)}}async readPickPixel(e,s,r){let n=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:s,y:r}},{buffer:n,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await n.mapAsync(GPUMapMode.READ);let a=new DataView(n.getMappedRange());return[a.getUint32(0,!0),a.getUint32(4,!0)]}finally{n.mapState==="mapped"&&n.unmap(),n.destroy()}}async readPick(e,s,r,n=this){let[a,i]=await this.readPickPixel(e,s,r);return this.decodePickTexel(a,i,n)}decodePickTexel(e,s,r=this){if(r.analytic&&e&2147483648&&s)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:s-1,occurrenceKey:null};let n=Kf(e,s);return{...n,occurrenceKey:n.occurrenceIndex>=0?r.occurrenceKeys[n.occurrenceIndex]??null:null}}},q1=Object.freeze({0:1,1:0,5:2});function fh(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function qa(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function W1(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function X1(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,r=(e?(e[2]+e[5])*.5:0)<0?-1:1,n=t.boardRole==="silkscreen"?35e-6:18e-6;return r*n}function Wa(t,e,s){let r=Math.max(0,Math.min(e-1,Math.floor(t.x))),n=Math.max(0,Math.min(s-1,Math.floor(t.y)));return{x:r,y:n,width:Math.max(1,Math.min(e-r,Math.floor(t.width))),height:Math.max(1,Math.min(s-n,Math.floor(t.height)))}}var $1=28;function Y1(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function J1(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r of[e[0],e[3]])for(let n of[e[1],e[4]])for(let a of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*r+t[i*4+1]*n+t[i*4+2]*a+t[i*4+3];s[i]=Math.min(s[i],o),s[i+3]=Math.max(s[i+3],o)}return s}function Q1(t,e,s,r=0){let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let h of[t[0],t[3]])for(let y of[t[1],t[4]])for(let b of[t[2],t[5]]){let d=e[3]*h+e[7]*y+e[11]*b+e[15];if(!(d>1e-9))return s;let g=s.x+((e[0]*h+e[4]*y+e[8]*b+e[12])/d+1)*.5*s.width,p=s.y+(1-(e[1]*h+e[5]*y+e[9]*b+e[13])/d)*.5*s.height;n=Math.min(n,g),i=Math.max(i,g),a=Math.min(a,p),o=Math.max(o,p)}let c=Math.max(s.x,Math.floor(n-r)),l=Math.max(s.y,Math.floor(a-r)),f=Math.min(s.x+s.width,Math.ceil(i+r)),u=Math.min(s.y+s.height,Math.ceil(o+r));return f<=c||u<=l?null:{x:c,y:l,width:f-c,height:u-l}}function Vh(t,e,s,r){let{right:n,up:a,back:i}=t.basis(),o=Math.tan(t.fov/2),c=Ie(t.focus,pe(i,t.distance)),l=lt(Ie(Ie(pe(i,-1),pe(n,e*o*r)),pe(a,s*o)));return{origin:c,direction:l}}function jc(t,e,s){let r=Za(Array.from(t,Number));if(!r)return null;let n=l=>{let f=[0,1,2,3].map(u=>r[u]*e+r[4+u]*s+r[8+u]*l+r[12+u]);return f.slice(0,3).map(u=>u/f[3])},a=n(1),o=n(0).map((l,f)=>l-a[f]),c=Math.hypot(...o);return c>0?{origin:a,direction:o.map(l=>l/c)}:null}function Za(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(s)<1e-30?null:e.map(r=>r/s)}function Dh(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2]+t[12+s])}function zh(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2])}function Gh(t,e,s){let r=-1/0,n=1/0;for(let a=0;a<3;a+=1){if(Math.abs(e[a])<1e-15){if(t[a]<s[a]||t[a]>s[a+3])return!1;continue}let i=(s[a]-t[a])/e[a],o=(s[a+3]-t[a])/e[a];r=Math.max(r,Math.min(i,o)),n=Math.min(n,Math.max(i,o))}return n>=Math.max(r,0)}var Lc=new WeakMap,Z1=32,eM=16;function tM(t){let e=t.position,s=t.indices,r=Math.floor((s?s.length:e.length/3)/3);if(r<=Z1)return null;let n=new Uint32Array(r),a=new Float32Array(r),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),f=new Float32Array(r),u=new Float32Array(r),h=new Float32Array(r),y=new Float32Array(r);for(let g=0;g<r;g+=1){n[g]=g;let p=g*3,m=(s?s[p]:p)*3,w=(s?s[p+1]:p+1)*3,v=(s?s[p+2]:p+2)*3,x=Math.min(e[m],e[w],e[v]),E=Math.max(e[m],e[w],e[v]),S=Math.min(e[m+1],e[w+1],e[v+1]),T=Math.max(e[m+1],e[w+1],e[v+1]),R=Math.min(e[m+2],e[w+2],e[v+2]),_=Math.max(e[m+2],e[w+2],e[v+2]);a[g]=x,i[g]=S,o[g]=R,c[g]=E,l[g]=T,f[g]=_,u[g]=(x+E)*.5,h[g]=(S+T)*.5,y[g]=(R+_)*.5}let b=[],d=(g,p)=>{let m=1/0,w=1/0,v=1/0,x=-1/0,E=-1/0,S=-1/0,T=1/0,R=1/0,_=1/0,I=-1/0,N=-1/0,C=-1/0;for(let te=g;te<p;te+=1){let W=n[te];a[W]<m&&(m=a[W]),c[W]>x&&(x=c[W]),i[W]<w&&(w=i[W]),l[W]>E&&(E=l[W]),o[W]<v&&(v=o[W]),f[W]>S&&(S=f[W]),u[W]<T&&(T=u[W]),u[W]>I&&(I=u[W]),h[W]<R&&(R=h[W]),h[W]>N&&(N=h[W]),y[W]<_&&(_=y[W]),y[W]>C&&(C=y[W])}let B=b.length,P={box:[m,w,v,x,E,S],start:g,end:p,left:-1,right:-1};if(b.push(P),p-g<=eM)return B;let H=I-T,$=N-R,j=C-_,D=H>=$&&H>=j?u:$>=j?h:y,re=g+p>>1,Y=Array.from(n.subarray(g,p)).sort((te,W)=>D[te]-D[W]);return n.set(Y,g),P.left=d(g,re),P.right=d(re,p),B};return d(0,r),{nodes:b,triOrder:n}}function sM(t){if(Lc.has(t))return Lc.get(t);let e=tM(t);return Lc.set(t,e),e}function Kh(t,e,s,r,n,a){let i=s*3,o=(e?e[i]:i)*3,c=(e?e[i+1]:i+1)*3,l=(e?e[i+2]:i+2)*3,f=[t[c]-t[o],t[c+1]-t[o+1],t[c+2]-t[o+2]],u=[t[l]-t[o],t[l+1]-t[o+1],t[l+2]-t[o+2]],h=at(n,u),y=Ye(f,h);if(Math.abs(y)<1e-18)return a;let b=[r[0]-t[o],r[1]-t[o+1],r[2]-t[o+2]],d=Ye(b,h)/y;if(d<0||d>1)return a;let g=at(b,f),p=Ye(n,g)/y;if(p<0||d+p>1)return a;let m=Ye(u,g)/y;return m>1e-12&&(!a||m<a.t)?{t:m,normal:at(f,u)}:a}function rM(t,e,s){let r=null;for(let n of t){if(n.bounds&&!Gh(e,s,n.bounds))continue;let a=n.position,i=n.indices,o=sM(n);if(!o){let l=Math.floor((i?i.length:a.length/3)/3);for(let f=0;f<l;f+=1)r=Kh(a,i,f,e,s,r);continue}let c=[0];for(;c.length;){let l=o.nodes[c.pop()];if(Gh(e,s,l.box))if(l.left<0)for(let f=l.start;f<l.end;f+=1)r=Kh(a,i,o.triOrder[f],e,s,r);else c.push(l.left,l.right)}}return r}function Hh(t,e){let s=null;for(let r of t){let n=Za(r.matrix);if(!n)continue;let a=Dh(n,e.origin),i=zh(n,e.direction),o=rM(r.primitives,a,i);if(!o)continue;let c=Dh(r.matrix,Ie(a,pe(i,o.t))),l=Math.hypot(...c.map((h,y)=>h-e.origin[y]));if(s&&l>=s.distance)continue;let f=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],u=lt(zh(f,o.normal));Ye(u,e.direction)>0&&(u=pe(u,-1)),s={key:r.key,point:c,normal:u,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function Uc(t,e=12){return t*e+2}function Dc(t,e=12){return(t-1)*e*6+2*e*3}var zc=64*1024*1024;function qh(t,e=zc,s=48){if(!t?.length||!(e>0))return t;let r=f=>{let u=0;for(let h=0;h<f.length;h+=1){let y=Math.floor(f[h].samplesMm.length/3);y>=2&&(u+=Uc(y,f[h].ring??12))}return u*s};if(r(t)<=e)return t;let n=t;for(let f of[12,8,6,4])if(n=n.map(u=>(u.ring??12)>f?{...u,ring:f}:u),r(n)<=e)return n;let a=Math.max(1,Math.floor(e/s)),i=n.reduce((f,u)=>{let h=Math.floor(u.samplesMm.length/3);return h>=2?f+h:f},0),o=n.reduce((f,u)=>f+(Math.floor(u.samplesMm.length/3)>=2?1:0),0),c=Math.max(o*2,Math.floor((a-o*2)/4)),l=Math.min(1,c/Math.max(1,i));return n.map(f=>{let u=Math.floor(f.samplesMm.length/3);if(u<=2)return f;let h=Math.max(2,Math.floor(u*l));if(h>=u)return f;let y=new Float32Array(h*3);for(let b=0;b<h;b+=1){let d=b===h-1?u-1:Math.floor(b*(u-1)/(h-1));y[b*3]=f.samplesMm[d*3],y[b*3+1]=f.samplesMm[d*3+1],y[b*3+2]=f.samplesMm[d*3+2]}return{...f,samplesMm:y}})}function Wh(t,e=null){let s=[],r=0,n=0,a=0;for(let d=0;d<t.length;d+=1){let g=Math.floor(t[d].samplesMm.length/3);g<2||(s.push(d),r+=g,n+=Uc(g,t[d].ring),a+=Dc(g,t[d].ring))}let i=new Float32Array(Math.max(r,1)*4),o=new ArrayBuffer(Math.max(s.length,1)*32),c=new Uint32Array(o),l=new Float32Array(o),f=s.map(d=>`${Math.floor(t[d].samplesMm.length/3)}/${t[d].ring??12}`).join(),u=f===e?null:new Uint32Array(Math.max(a,3)),h=0,y=0,b=0;return s.forEach((d,g)=>{let p=t[d],m=Math.floor(p.samplesMm.length/3);for(let S=0;S<m;S+=1)i[(h+S)*4]=p.samplesMm[S*3]*.001,i[(h+S)*4+1]=p.samplesMm[S*3+1]*.001,i[(h+S)*4+2]=p.samplesMm[S*3+2]*.001;c[g*8]=h,c[g*8+1]=m,c[g*8+2]=y,c[g*8+3]=g,l[g*8+4]=p.radiusMm*.001;let w=p.ring??12;c[g*8+5]=w,p.box&&(l[g*8+6]=p.box.halfMm*.001,l[g*8+7]=nM(p)),h+=m;let v=y;if(y+=Uc(m,w),!u)return;for(let S=0;S+1<m;S+=1){let T=v+S*w;for(let R=0;R<w;R+=1){let _=R+1===w?0:R+1;u[b]=T+R,u[b+1]=T+w+R,u[b+2]=T+w+_,u[b+3]=T+R,u[b+4]=T+w+_,u[b+5]=T+_,b+=6}}let x=v+m*w,E=x-w;for(let S=0;S<w;S+=1){let T=S+1===w?0:S+1;u[b]=x,u[b+1]=v+T,u[b+2]=v+S,u[b+3]=x+1,u[b+4]=E+S,u[b+5]=E+T,b+=6}}),{samples:i,segments:c,indices:u,shape:f,kept:s,sampleCount:r,vertexCount:n,indexCount:a}}var Us=(t,e)=>[t[0]-e[0],t[1]-e[1],t[2]-e[2]],Ds=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2],Xh=(t,e)=>[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],ei=(t,e)=>[t[0]*e,t[1]*e,t[2]*e],ti=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?ei(t,1/e):[0,0,1]};function Gc(t){let e=t.length;return t.map((s,r)=>ti(Us(t[Math.min(r+1,e-1)],t[Math.max(r-1,0)])))}function $h(t){let e=Math.abs(t[0]),s=Math.abs(t[1]),r=Math.abs(t[2]),n=e<=s&&e<=r?[1,0,0]:s<=r?[0,1,0]:[0,0,1];return ti(Xh(t,n))}function Yh(t){let e=Gc(t),s=[$h(e[0])];for(let r=0;r+1<t.length;r+=1){let n=Us(t[r+1],t[r]),a=Ds(n,n),i=s[r];if(a<1e-24){s.push(i);continue}let o=Us(i,ei(n,2/a*Ds(n,i))),c=Us(e[r],ei(n,2/a*Ds(n,e[r]))),l=Us(e[r+1],c),f=Ds(l,l);s.push(ti(f<1e-24?o:Us(o,ei(l,2/f*Ds(l,o)))))}return s}function nM({samplesMm:t,box:e}){let s=ti([t[3]-t[0],t[4]-t[1],t[5]-t[2]]),r=$h(s),n=Us(e.acrossMm,t);return Math.atan2(Ds(n,Xh(s,r)),Ds(n,r))}var Kc=4294967295,aM=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],iM=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, ring: u32, half: f32, turn: f32 }; // half: a box's other half size, 0 for a tube
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,oM=`${iM}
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
`,cM=`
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
`,lM=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f, @location(0) @interpolate(flat) tube: u32 };
@vertex fn vs(@location(0) position: vec4f) -> Out {
  return Out(globals.viewProjection * vec4f(position.xyz, 1.0), bitcast<u32>(position.w));
}
@fragment fn fs(input: Out) -> @location(0) vec2u { return vec2u(${Kc}u, input.tube + 1u); }
`,Jh=160,si=48,dM=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),ri=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let s=this.device,r=s.createShaderModule({label:"harness-tubes-compute",code:oM});this.computeLayout=s.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let n=s.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=s.createComputePipeline({layout:n,compute:{module:r,entryPoint:"framesMain"}}),this.ringsPipeline=s.createComputePipeline({layout:n,compute:{module:r,entryPoint:"ringsMain"}});let a=s.createShaderModule({label:"harness-tubes-draw",code:cM});this.drawLayout=s.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=a,this.drawPipelineLayout=s.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=s.createBuffer({label:"harness-tubes-globals",size:Jh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=s.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(Jh/4)}pipelineFor(e,s){let r=`${e}:${s?1:0}`,n=this.drawPipelines.get(r);return n||(n=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${s?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:si,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,s),multisample:{count:e}}),this.drawPipelines.set(r,n)),n}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,s,r,n=1/0){let a=this.buffers[e];if(a&&a.size>=s)return!1;a?.destroy();let i=Math.max(256,Math.ceil(s*1.5/4)*4),o=Number.isFinite(n)&&s<=n?Math.min(n,i):i;return this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:o,usage:r}),!0}setTubes(e,s){let r=this.device.limits?.maxStorageBufferBindingSize||134217728,n=Math.min(zc,r),a=qh(e,n,si),i=Wh(a,this.shape);if(this.shape=i.shape,this.kept=i.kept.map(u=>a[u]),this.counts={segments:i.kept.length,samples:i.sampleCount,vertices:i.vertexCount,indices:i.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let o=0;for(let u of this.kept){let h=Math.floor(u.samplesMm.length/3),y=Dc(h,u.ring);this.tubeSpans.push({firstIndex:o,indexCount:y}),o+=y}let c=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,l=!1;l=this.ensure("samples",i.samples.byteLength,c,r)||l,l=this.ensure("segments",i.segments.byteLength,c,r)||l,l=this.ensure("frames",i.samples.byteLength,GPUBufferUsage.STORAGE,r)||l,l=this.ensure("vertices",this.counts.vertices*si,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX,n)||l,i.indices&&this.ensure("indices",i.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let f=this.device.queue;f.writeBuffer(this.buffers.samples,0,i.samples),f.writeBuffer(this.buffers.segments,0,i.segments),i.indices&&f.writeBuffer(this.buffers.indices,0,i.indices),f.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(l||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((u,h)=>({binding:h,resource:{buffer:this.buffers[u]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(s),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let s=new Float32Array(this.counts.segments*8),r=[],n=[],a=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);s.set(c,o*8),s[o*8+4]=dM[i.pattern]??0,s[o*8+5]=i.box?1:0;let l=this.tubeSpans[o];l&&a((c[3]??1)<.999?n:r,l)}),this.opaqueRuns=r,this.translucentRuns=n,(this.ensure("colors",s.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,s)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let s=e.beginComputePass({label:"harness-tubes"});s.setBindGroup(0,this.computeGroup),s.setPipeline(this.framesPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),s.setPipeline(this.ringsPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),s.end(),this.dirty=!1}writeGlobals(e,s){let r=this.globalScratch;r.fill(0),r.set(e,0),r.set(Za(Array.from(e,Number))??aM,16),r.set([.35,-.45,.82,0],32),r[36]=s,this.device.queue.writeBuffer(this.globals,0,r)}drawPick(e,s,r){if(!(!this.counts.segments||this.dirty)){if(this.writeGlobals(s,0),!this.pickPipeline){let n=this.device.createShaderModule({label:"harness-tubes-pick",code:lM});this.pickPipeline=this.device.createRenderPipeline({label:"harness-tubes-pick",layout:this.drawPipelineLayout,vertex:{module:n,entryPoint:"vs",buffers:[{arrayStride:si,attributes:[{shaderLocation:0,offset:0,format:"float32x4"}]}]},fragment:{module:n,entryPoint:"fs",targets:[{format:r}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState()})}e.setPipeline(this.pickPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32");for(let n of this.opaqueRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}}draw(e,s,r=0){if(!this.counts.segments)return 0;this.writeGlobals(s,r);let n=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(n,!0));for(let a of this.opaqueRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(n,!1));for(let a of this.translucentRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,s)=>e+s.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var uM=[0,0,0,1,1,1],ni=class t{static async create(e){return new t(await ms.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...gs},this.tubes=null,this.tubeVersion=0}setTubes(e,s){!e.length&&!this.tubes||(this.tubes??=new ri(this.host),this.tubes.setTubes(e,s),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let s=this.assets.get(e);return s||(s=new ms(this.canvas,this.device,{shareFrom:this.host}),s.setLodThresholds(this.lodThresholds),this.assets.set(e,s)),s}standIn(e,s){let r=this.asset(e);return r.standIn||(r.standIn=!0,r.setBoardBounds(uM),r.setLodOverride(qf)),r.boxColor=[...s],r}removeAsset(e){let s=this.assets.get(e);s&&(s.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(r=>this.assets.has(r));for(let[r,n]of this.assets)e.has(r)||n.setOccurrences([]);for(let r of this.order)this.assets.get(r).setOccurrences(e.get(r));let s=0;for(let r of this.renderers)r.occurrenceBase=s,s+=r.occurrenceCount;this.occurrenceCount=s}locate(e){for(let s of this.renderers){let r=e-s.occurrenceBase;if(r>=0&&r<s.occurrenceCount)return{renderer:s,local:r}}return null}keyOf(e){let s=this.locate(e);return s?s.renderer.occurrenceKeys[s.local]??null:null}setSelectedOccurrence(e){let s=e>=0?this.locate(e):null;for(let r of this.renderers)r.selectedOccurrence=!r.standIn&&s?.renderer===r?s.local:-1}resize(){this.host.resize()}render(e,s,{interactive:r=!1}={}){let n=this.host;n.resize();let a=this.renderers.filter(m=>m.occurrenceCount>0),i=new Map(a.map(m=>[m,{...s(m),interactive:!!r}])),o=Vc(e.viewport,this.canvas),c=a.filter(m=>i.get(m).xray&&!i.get(m).quiet).length;for(let[m,w]of i)r&&c&&(w.faintFaces=hM(c)),Qh(m,w),m.analytic&&(m.analytic.viewport=o);let l=!!(r&&n.sampleCount>1&&(n.pickDepthView||n.pickDepth)&&a.every(m=>!m.meshOverlay?.shown&&!m.relief?.ready&&!m.analytic?.arrows)),f=n.activeSampleCount,u=a.map(m=>m.activeSampleCount),h=l?1:n.sampleCount;n.activeSampleCount=h;for(let m of a)m.activeSampleCount=h;let y=this.device.createCommandEncoder(),b=a.filter(m=>m.encodeCull(y,e));this.tubes?.encodeCompute(y);let d=0,g=0;try{let m=y.beginRenderPass({colorAttachments:[n.colorAttachment(n.context.getCurrentTexture().createView())],depthStencilAttachment:n.depthAttachment()});Zh(m,e.viewport,this.canvas);let w=a.some(v=>i.get(v).xray);for(let v of w?bM(a,e.matrix):a){let x=v.encodeDraws(m,e,w?{...i.get(v),deferNets:!0}:i.get(v));d+=x.triangles,g+=x.draws}if(w)for(let v of a)g+=v.encodeNets(m,e,i.get(v));this.tubes?.counts.segments&&(d+=this.tubes.draw(m,e.matrix,performance.now()/1e3),g+=1),m.end()}finally{n.activeSampleCount=f;for(let m=0;m<a.length;m+=1)a[m].activeSampleCount=u[m]}this.device.queue.submit([y.finish()]);for(let m of b)m.readCullCounts();this.frameStats={triangles:Math.round(d),draws:g};let p=r?[]:a.filter(m=>i.get(m).highlight);for(let m of p)m.renderHighlight({...i.get(m),panels:[e]},n);c||n.highlightPass?.destroyTargets()}pick(e,s,r,n){let a=this.host.pickSerial.then(()=>this.performPick(e,s,r,n));return this.host.pickSerial=a.catch(()=>0),a}async performPick(e,s,r,n){let a=this.host;a.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r))),c=[],l=[];for(let m of this.renderers){if(m.occurrenceCount===0)continue;!m.identityOnly&&m.cullStale&&l.push(m);let w=n(m);Qh(m,w),m.analytic&&(m.analytic.viewport=Vc(e.viewport,this.canvas)),m.picksBody(w)&&c.push({kind:"body",renderer:m,draw:v=>m.encodeBodyPick(v,e,w)}),c.push({kind:"asset",renderer:m,draw:v=>m.encodePick(v,e,w)})}this.tubes?.counts.segments&&c.push({kind:"tube",renderer:null,draw:m=>this.tubes.drawPick(m,e.matrix,a.pickTexture.format)});let f=await this.pickTexels(e,i,o,c,l),u=pM(f);if(u<0)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1};let{kind:h,renderer:y}=c[u],[b,d]=f[u];if(h==="tube"){let m=b===Kc?this.tubes.kept[d-1]??null:null;return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:m?"tube":"empty",tube:m,renderer:null,standIn:!1}}if(h==="body")return{occurrenceIndex:y.occurrenceBase,occurrenceKey:y.occurrenceKeys[0]??null,featureId:0,kind:"board",renderer:y,standIn:!1};let g=a.decodePickTexel(b,d,y),p=g.occurrenceIndex-y.occurrenceBase;return{...g,occurrenceKey:p>=0?y.occurrenceKeys[p]??null:y.occurrenceKeys[0]??null,renderer:y,standIn:!!y.standIn}}async pickTexels(e,s,r,n,a=[]){if(!n.length)return[];let i=this.host,o=this.device.createCommandEncoder({label:"scene-pick"});for(let f of a)f.encodeCull(o,e);let c=this.device.createBuffer({label:"pick-readback",size:256*n.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),l=i.pickTexture.createView();n.forEach((f,u)=>{let h=o.beginRenderPass({colorAttachments:[{view:l,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{...i.depthAttachment(!0),depthLoadOp:u?"load":"clear",depthStoreOp:"store"}});Zh(h,e.viewport,this.canvas),h.setScissorRect(s,r,1,1),f.draw(h),h.end(),o.copyTextureToBuffer({texture:i.pickTexture,origin:{x:s,y:r}},{buffer:c,offset:256*u,bytesPerRow:256},{width:1,height:1})}),this.device.queue.submit([o.finish()]);try{await c.mapAsync(GPUMapMode.READ);let f=new DataView(c.getMappedRange());return n.map((u,h)=>[f.getUint32(256*h,!0),f.getUint32(256*h+4,!0)])}finally{c.mapState==="mapped"&&c.unmap(),c.destroy()}}gpuMemoryBytes(){let e=0;for(let r of this.renderers)e+=r.gpuMemoryBytes();e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes();let s=this.host.targetMemoryBytes();return e-Math.max(0,this.renderers.length-1)*s}gpuMemoryBreakdown(){let e={};for(let[s,r]of this.assets){let n=r.gpuMemoryBreakdown();delete n.targets,e[s]=n}return{assets:e,targets:this.host.targetMemoryBytes(),arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=Pa({...this.lodThresholds,...e});for(let s of this.assets.values())s.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let s of this.renderers)if(s.occurrenceCount)for(let r of Object.keys(e))e[r]+=s.cullCounts[r]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}},fM=12;function hM(t){return Math.max(1,Math.floor(fM/t))}function pM(t){return t.findLastIndex(([e])=>e!==0)}function bM(t,e){let s=r=>{let n=r.occurrenceMatrices?.[0];return n?e[3]*n[12]+e[7]*n[13]+e[11]*n[14]+e[15]:0};return t.map(r=>[s(r),r]).sort((r,n)=>n[0]-r[0]).map(([,r])=>r)}function Qh(t,e){typeof t.uploadLayerOffsetsIfChanged=="function"?t.uploadLayerOffsetsIfChanged(e?.layerOffsets):e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function Vc(t,e){let s=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),r=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),n=Math.max(1,Math.min(e.width-s,Math.floor(t.width))),a=Math.max(1,Math.min(e.height-r,Math.floor(t.height)));return{x:s,y:r,width:n,height:a}}function Zh(t,e,s){let r=Vc(e,s);t.setViewport(r.x,r.y,r.width,r.height,0,1),t.setScissorRect(r.x,r.y,r.width,r.height)}var gM=`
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
}`,mM=`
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
}`,yM=`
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
}`,wM=`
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
}`,vM=`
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
}`,xM=`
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
}`,MM=`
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
}`,kM=6.2,SM=4.6,EM=3.8,ii=4*1024*1024,AM=Math.floor(ii/6),ep=AM*6,ai=512*1024,tp=512*1024,sp=96,TM=96,IM=18,rp=96*1024*1024,_M=2,li=class t{static async create(e,s){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let n=await r.requestDevice(),a=await fetch(s,{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic manifest: ${a.status}`);let i=await a.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,s),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=CM(await c.json());return new t(e,n,s,i,l)}constructor(e,s,r,n,a){this.canvas=e,this.device=s,this.manifestUrl=r,this.manifest=n,this.isNativeScene=n.schema==="prism.schematic_vector_a0",this.pages=n.pages||[],this.featuresByPage=a,this.featuresById=new Map;for(let y of Object.values(a))for(let b of y)this.featuresById.set(Number(b.id),b);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=s.createShaderModule({code:gM});this.pagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=s.createShaderModule({code:mM});this.edgePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=s.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=s.createShaderModule({code:yM});this.highlightPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=s.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=s.createShaderModule({code:wM});this.netFlowPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=s.createBuffer({size:tp*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(ii),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(tp),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let f=s.createShaderModule({code:vM});this.vectorPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:f,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=s.createBuffer({size:ii*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let u=s.createShaderModule({code:xM});this.imagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:u,entryPoint:"vs"},fragment:{module:u,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let h=s.createShaderModule({code:MM});this.pickPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:h,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:h,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=s.createBuffer({size:ai*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=s.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=s.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=n.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let y of this.pages)this.createPageResource(y)}createSolidTexture(e){let s=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:s},new Uint8Array(e),{bytesPerRow:4},[1,1]),s}createPageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={page:e,uniform:s,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,r),this.updateBindGroup(r)}createImageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={path:e,uniform:s,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,r),this.updateBindGroup(r),r}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let s=this.imageResources.get(e)||this.createImageResource(e);if(s.loaded)return s;let r=`image:${e}`;if(this.loading.has(r))return this.loading.get(r);let n=(async()=>{try{let a=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic image ${e}: ${a.status}`);let i=await a.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),s.texture!==this.placeholder&&s.texture.destroy(),s.texture=c,s.loaded=!0,this.updateBindGroup(s)}finally{this.loading.delete(r)}return s})();return this.loading.set(r,n),n}createEdgeBuffer(){let e=new Map(this.pages.map(a=>[a.id,a])),s=[];for(let a of this.manifest.edges||[]){let i=e.get(a.source),o=e.get(a.target);!i||!o||s.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let r=new Float32Array(s);if(!r.length)return null;let n=this.device.createBuffer({size:r.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(n,0,r),{buffer:n,count:r.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==s||this.canvas.height!==r)&&(this.canvas.width=s,this.canvas.height=r),this.flowCanvas&&(this.flowCanvas.width!==s||this.flowCanvas.height!==r)&&(this.flowCanvas.width=s,this.flowCanvas.height=r)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let s=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),r=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(s,r)}pageNativeDetailThresholds(e){let s=this.nativeDetailThresholds.get(e.id);if(s)return s;let r=Math.max(1,e.sourceWidthMm||e.widthMm),n=Math.max(1,e.sourceHeightMm||e.heightMm),a=r*n,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,a),o=he(1-i*72,.84,1.08),c=he(Math.sqrt(Math.max(r,n)/Math.max(1,Math.min(r,n)))/1.18,.92,1.14),l=he(kM*o*c,5,7.4),f={enter:l,exit:he(Math.min(l-1.2,SM*o),3.8,l-.7),prefetch:he(Math.min(l-2,EM*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,f),f}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let s=this.pageSourcePixelsPerMm(e),r=this.nativeDetailState.get(e.id)===!0,n=this.pageNativeDetailThresholds(e),a=r?n.exit:n.enter,i=s>=a;return i!==r&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let s=this.vectorChunks.get(e.id);return!s?.loaded||!s.segments?.length&&!s.fills?.length?!1:this.visibleNativeImagesReady(e,s)}visibleNativeImagesReady(e,s){if(!s?.images?.length)return!0;let r=this.sourceViewportBounds(e,4),n=!0;for(let a of s.images){if(!Dt(a.bounds,r))continue;(this.imageResources.get(a.path)||this.createImageResource(a.path)).loaded||(n=!1,this.loadImageTexture(a.path).catch(()=>{}))}return n}visiblePages(){let e=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2,r=this.center[0]-e,n=this.center[0]+e,a=this.center[1]-s,i=this.center[1]+s;return this.pages.filter(o=>o.worldX+o.widthMm>=r&&o.worldX<=n&&o.worldY+o.heightMm>=a&&o.worldY<=i)}worldViewportBounds(e=0){let s=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2;return[this.center[0]-s-e,this.center[1]-r-e,this.center[0]+s+e,this.center[1]+r+e]}sourceViewportBounds(e,s=2.5){let r=this.worldViewportBounds(this.scale*8),n=(r[0]-e.worldX)/e.widthMm*e.sourceWidthMm-s,a=(r[1]-e.worldY)/e.heightMm*e.sourceHeightMm-s,i=(r[2]-e.worldX)/e.widthMm*e.sourceWidthMm+s,o=(r[3]-e.worldY)/e.heightMm*e.sourceHeightMm+s;return[Math.max(-s,Math.min(n,i)),Math.max(-s,Math.min(a,o)),Math.min(e.sourceWidthMm+s,Math.max(n,i)),Math.min(e.sourceHeightMm+s,Math.max(a,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(r.setPipeline(this.edgePipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.edgeBuffer.buffer),r.draw(this.edgeBuffer.count)),r.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),f=!l&&this.pageNativeDetailReady(i),u=this.pageUniformScratch;u[0]=i.worldX,u[1]=i.worldY,u[2]=i.widthMm,u[3]=i.heightMm,u[4]=i.id===this.selectedPageId?1:0,u[5]=c?1:0,u[6]=this.activeNetUid?1:0,u[7]=f||l?1:0,this.device.queue.writeBuffer(o.uniform,0,u),r.setBindGroup(0,o.bindGroup),r.draw(6);let h=he(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<h*.82&&this.loadPageTexture(i,h).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(r,e),this.drawVisibleVectors(r,e);let n=this.writeNetTrackingOverlay();n&&!this.flowContext&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(n));let a=this.writeNetHighlights(e);return a&&(r.setPipeline(this.highlightPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.highlightBuffer),r.draw(a)),r.end(),this.device.queue.submit([s.finish()]),this.renderFlowOverlay(n),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(e)),r.end(),this.device.queue.submit([s.finish()])}drawVisibleImages(e,s){if(!this.isNativeScene)return;let r=!1;for(let n of s){if(this.domDetailPageIds.has(n.id)||!this.pageNativeDetailReady(n))continue;let a=this.vectorChunks.get(n.id);if(!a?.images?.length)continue;let i=this.sourceViewportBounds(n,4);for(let o of a.images){if(!Dt(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(n,[o.xMm,o.yMm]),f=o.worldSize||this.sourceSizeToWorld(n,o.widthMm,o.heightMm),u=this.imageUniformScratch;u[0]=l[0],u[1]=l[1],u[2]=f[0],u[3]=f[1],u[4]=0,u[5]=0,u[6]=0,u[7]=0,this.device.queue.writeBuffer(c.uniform,0,u),r||(e.setPipeline(this.imagePipeline),r=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,s){if(!this.isNativeScene)return 0;let r=this.vectorScratch,n=0,a=0,i=0,o=0,c=!1,l=()=>{if(!n)return;let u=this.vectorBuffers[o];u||(u=this.device.createBuffer({size:ii*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(u)),this.device.queue.writeBuffer(u,0,r,0,n),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let h=Math.floor(n/6);e.setVertexBuffer(0,u),e.draw(h),i+=h,o+=1,n=0},f=u=>u>ep||u>r.length?(a+=1,!1):((n+u>ep||n+u>r.length)&&l(),!0);for(let u of s){if(this.domDetailPageIds.has(u.id)||!this.pageHasNativeDetail(u))continue;let h=this.vectorChunks.get(u.id);if(!h?.segments?.length&&!h?.fills?.length||!this.pageNativeDetailReady(u))continue;h.lastUsedFrame=this.frameSerial;let y=this.sourceViewportBounds(u),b=ap(h.spatial,y);for(let d of b.fills){if(!Dt(d.bounds,y)||!f(18))continue;let g=this.featuresById.get(d.featureId),p=this.activeNetUid&&g?.netUid===this.activeNetUid,w=this.selectedFeatureId===d.featureId?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&rn(g)?lp(g,d.kind,d.color):Xc(g,d.kind,d.color),v=d.worldPoints||d.points.map(x=>this.sourceToWorld(u,x));n=XM(r,n,v[0],v[1],v[2],w)}for(let d of b.segments){if(!Dt(d.bounds,y))continue;let g=this.featuresById.get(d.featureId),p=this.activeNetUid&&g?.netUid===this.activeNetUid,m=this.selectedFeatureId===d.featureId,w=m?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&rn(g)?lp(g,d.kind,d.color):Xc(g,d.kind,d.color),v=this.segmentWorldWidth(u,d,g,p||m);for(let x of this.visibleSegmentParts(u,d,g)){if(!f(36))continue;let E=x.worldA||this.sourceToWorld(u,x.a),S=x.worldB||this.sourceToWorld(u,x.b);n=WM(r,n,E,S,v,w)}}}return l(),this.truncatedVectorCount=a,this.vectorTruncated=a>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let s=[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,r=Math.max(0,_M-s);if(!r)return;let n=e.filter(a=>!this.domDetailPageIds.has(a.id)).filter(a=>this.pageHasNativeDetail(a)&&this.pageSourcePixelsPerMm(a)>=this.pageNativeDetailThresholds(a).prefetch).filter(a=>!this.vectorChunks.get(a.id)?.loaded&&!this.vectorChunks.get(a.id)?.promise).sort((a,i)=>{let o=Math.hypot(a.worldX+a.widthMm/2-this.center[0],a.worldY+a.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let a of n)if(this.loadPageVectors(a).catch(()=>{}),r-=1,!r)break}featurePrimitiveBounds(e,s){let r=this.vectorChunks.get(e.id);if(!r?.segments?.length&&!r?.fills?.length)return null;let n=[],a=[];for(let i of r.segments||[])i.featureId===s&&(n.push(i.a[0],i.b[0]),a.push(i.a[1],i.b[1]));for(let i of r.fills||[])if(i.featureId===s)for(let o of i.points||[])n.push(o[0]),a.push(o[1]);return n.length?[Math.min(...n),Math.min(...a),Math.max(...n),Math.max(...a)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let s=(this.featuresByPage[e.id]||[]).filter(r=>r?.kind==="symbol_body"&&r.boundsMm&&!String(r.sourceId||"").includes(":overplot")).map(r=>{let n=this.featurePrimitiveBounds(e,r.id)||r.boundsMm;return[n[0]-.02,n[1]-.02,n[2]+.02,n[3]+.02]}).filter(r=>{let n=r[2]-r[0],a=r[3]-r[1];return Math.max(n,a)<=12&&n*a<=80});return this._symbolClipBounds.set(e.id,s),s}visibleSegmentParts(e,s,r){if(s._visibleParts)return s._visibleParts;let n=String(r?.kind||""),a=String(r?.semanticRole||"");if(n!=="wire"&&a!=="wire")return s._visibleParts=[s],s._visibleParts;let i=[s];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...JM(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=ir(e,o.a),o.worldB=ir(e,o.b);return s._visibleParts=i,s._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),s=String(this.selectedFeatureKey||""),r=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===s&&this.netTrackingCache?.selectedSourceId===r)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let n=new Map(this.pages.map(b=>[b.id,b])),a=this.manifest.netToPages?.[this.activeNetUid]||[],i=a.length?a.map(b=>n.get(b)).filter(Boolean):this.pages.filter(b=>b.netUids?.includes(this.activeNetUid)),o=new Map;for(let b of i.slice(0,TM)){let d=this.netTrackingAnchorsForPage(b);d.length&&o.set(b.id,d)}let c=[],l=[];for(let[b,d]of o){let g=op(KM(d),"intrasheet",b);c.push(...g),l.push(...g)}let f=[...o.entries()].map(([b,d])=>VM(n.get(b),d,{featureId:e,stableKey:s,sourceId:r})).filter(Boolean);c.push(...op(f,"intersheet",""));let u=l.map((b,d)=>({...b,intrasheetIndex:d})),h=0,y=c.map((b,d)=>{if(b.type!=="intrasheet")return{...b,id:d};let g=h;return h+=1,{...b,id:d,intrasheetIndex:g}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:s,selectedSourceId:r,anchorsByPage:o,segments:y,intrasheetSegments:u},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let s=this.featuresByPage[e.id]||[],r=[];for(let n of s){if(n.netUid!==this.activeNetUid||!n.boundsMm||!zM(n))continue;let a=n.boundsMm,i=[(a[0]+a[2])/2,(a[1]+a[3])/2],o=this.sourceToWorld(e,i);r.push({pageId:e.id,featureId:Number(n.id||0),stableKey:String(n.stableKey||""),sourceId:String(n.sourceId||n.sourceUid||n.objectId||""),kind:n.kind||n.semanticRole||"",source:i,world:o,bounds:a,priority:GM(n)})}return r.sort((n,a)=>a.priority-n.priority||n.source[1]-a.source[1]||n.source[0]-a.source[0]),r}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let s=this.worldViewportBounds(this.scale*96),r=this.netFlowScratch,n=0,a=0;for(let i of e.segments){if(!Dt(cp(i),s))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,f=$M(r,n,i.a,i.b,c*this.scale,l,a,this.scale);if(f!==n&&(n=f,a+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),n+24>r.length))break}return n?(this.device.queue.writeBuffer(this.netFlowBuffer,0,r,0,n),this.lastNetFlowVertices=n/4,n/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let s=this.netTrackingSegments();if(!s.intrasheetSegments.length)return null;let r=s.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+r)%r;let n=s.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!n)return null;let a=cp(n,14*this.scale);return this.center=[(a[0]+a[2])/2,(a[1]+a[3])/2],this.scale=Math.max((a[2]-a[0])/Math.max(1,this.canvas.width*.36),(a[3]-a[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:n.pageId,segment:n}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let s=this.highlightScratch,r=0,n=0;for(let a of e){let i=this.sourceViewportBounds(a,5);for(let o of this.featuresByPage[a.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Dt(o.boundsMm,i))continue;let c=this.featureWorldBounds(a,o.boundsMm);if(r+16>s.length){n+=1;continue}s[r++]=c[0],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[3],s[r++]=c[2],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[1]}}return this.truncatedHighlightCount=n,r?(this.device.queue.writeBuffer(this.highlightBuffer,0,s,0,r),r/2):0}featureWorldBounds(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm,e.worldX+s[2]/e.sourceWidthMm*e.widthMm,e.worldY+s[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,s,r){return[s/e.sourceWidthMm*e.widthMm,r/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let s=this.vectorChunks.get(e.id);if(s?.loaded)return s;if(s?.promise)return s.promise;let r=(async()=>{try{let n=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!n.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${n.status}`);let a=await n.json(),i=NM(a.primitives||[]);BM(e,i);let c=JSON.stringify(a).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:DM(i),unsupported:a.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(n){let a=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:a.count+1,message:n?.message||String(n)}),this.vectorChunks.delete(e.id),n}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:r,segments:[]}),r}evictVectorChunks(e){if(this.residentVectorBytes<=rp)return;let s=new Set(e.map(n=>n.id)),r=[...this.vectorChunks.entries()].filter(([,n])=>n?.loaded).filter(([n])=>!s.has(n)&&n!==this.selectedPageId).sort((n,a)=>(n[1].lastUsedFrame||0)-(a[1].lastUsedFrame||0));for(let[n,a]of r)if(this.vectorChunks.delete(n),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(a.bytes||0)),this.residentVectorBytes<=rp*.82)break}stats(){let e=this.visiblePages(),s=e.map(n=>this.pageSourcePixelsPerMm(n)),r=e.map(n=>this.pageNativeDetailThresholds(n).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(n=>n?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...s)||0).toFixed(2)),nativeThresholdPxPerMm:Number((r.length?Math.min(...r):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,s){let r=`${e.id}:${s}`;if(this.loading.has(r))return this.loading.get(r);let n=this.pageResources.get(e.id);if(!n||n.textureWidth>=s)return;let a=(async()=>{if(!n.svgBlob){let c=await fetch(new URL(RM(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);n.svgBlob=await c.blob(),this.downloadedBytes+=n.svgBlob.size}let i=n.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),n.textureWidth>=s)return;let l=Math.max(64,Math.round(s*e.heightMm/e.widthMm)),f=new OffscreenCanvas(s,l),u=f.getContext("2d",{alpha:!1});u.fillStyle="#ffffff",u.fillRect(0,0,s,l),u.drawImage(c,0,0,s,l);let h=await createImageBitmap(f),y=this.device.createTexture({size:[s,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:h},{texture:y},[s,l]),h.close(),n.texture!==this.placeholder&&n.texture.destroy(),n.texture=y,n.textureWidth=s,this.updateBindGroup(n)}finally{URL.revokeObjectURL(o),this.loading.delete(r)}})();return this.loading.set(r,a),a}preloadOverview(){let e=[...this.pages],s=async()=>{for(;e.length;){let r=e.shift();await this.loadPageTexture(r,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},s))}screenToWorld(e,s){let r=this.canvas.getBoundingClientRect(),n=(e-r.left)*this.canvas.width/r.width,a=(s-r.top)*this.canvas.height/r.height;return[this.center[0]+(n-this.canvas.width/2)*this.scale,this.center[1]+(a-this.canvas.height/2)*this.scale]}worldToScreen(e,s){let r=this.canvas.clientWidth/this.canvas.width,n=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*r,((s-this.center[1])/this.scale+this.canvas.height/2)*n]}hitPage(e,s){let[r,n]=this.screenToWorld(e,s);return[...this.pages].reverse().find(a=>r>=a.worldX&&r<=a.worldX+a.widthMm&&n>=a.worldY&&n<=a.worldY+a.heightMm)||null}async pickFeature(e,s){if(!this.isNativeScene)return this.hitFeature(e,s);let r=this.hitPage(e,s);if(!r)return null;if(!this.pageHasNativeDetail(r))return this.hitFeature(e,s);await this.loadPageVectors(r);let n=await this.gpuPickFeature(r,e,s);return n&&!sn(n)?{page:r,feature:n,source:this.clientToSource(r,e,s),native:!0,gpu:!0}:this.hitFeature(e,s)}hitFeature(e,s){let r=this.hitPage(e,s);if(!r)return null;let[n,a]=this.clientToSource(r,e,s),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*r.sourceWidthMm/r.widthMm),o=this.hitResidentVectorFeature(r,n,a,i);if(o)return{page:r,feature:o,source:[n,a],native:!0};let c=this.hitSymbolInterior(r,n,a);if(c)return{page:r,feature:c,source:[n,a],native:!0,interior:!0};let l=(this.featuresByPage[r.id]||[]).filter(f=>{if(sn(f))return!1;let u=f.boundsMm;return u&&n>=u[0]-i&&n<=u[2]+i&&a>=u[1]-i&&a<=u[3]+i}).map(f=>({feature:f,priority:tn(f),area:Math.max(1e-4,(f.boundsMm[2]-f.boundsMm[0])*(f.boundsMm[3]-f.boundsMm[1]))})).sort((f,u)=>u.priority-f.priority||f.area-u.area);return{page:r,feature:l[0]?.feature||null,source:[n,a]}}hitSymbolInterior(e,s,r){let n=null;for(let a of this.featuresByPage[e.id]||[]){let i=String(a?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(a?.sourceId||"").includes(":overplot"))continue;let o=a.boundsMm;if(!o||s<o[0]||s>o[2]||r<o[1]||r>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!n||l<n.score)&&(n={feature:a,score:l})}return n?.feature||null}clientToSource(e,s,r){let[n,a]=this.screenToWorld(s,r);return[(n-e.worldX)/e.widthMm*e.sourceWidthMm,(a-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let s=new ArrayBuffer(ai*12),r=new DataView(s),n=0,a=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],f=ap(o.spatial,l);for(let u of f.images){if(!Dt(u.bounds,l))continue;let h=this.featuresById.get(u.featureId);!h||sn(h)||a.push({page:i,image:u,feature:h,priority:tn(h)-5})}for(let u of f.fills){if(!Dt(u.bounds,l))continue;let h=this.featuresById.get(u.featureId);!h||sn(h)||a.push({page:i,fill:u,feature:h,priority:tn(h)-2})}for(let u of f.segments){if(!Dt(u.bounds,l))continue;let h=this.featuresById.get(u.featureId);!h||sn(h)||a.push({page:i,segment:u,feature:h,priority:tn(h)})}}a.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:f}of a){if(n+6>ai)break;if(l){let u=this.sourceToWorld(i,[l.xMm,l.yMm]),h=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),y=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);n=Wc(r,n,u,h,y,l.featureId),n=Wc(r,n,y,h,b,l.featureId)}else if(c){let u=c.worldPoints||c.points.map(h=>this.sourceToWorld(i,h));n=Wc(r,n,u[0],u[1],u[2],c.featureId)}else{let u=Math.max(this.segmentWorldWidth(i,o,f,!1),this.scale*7);for(let h of this.visibleSegmentParts(i,o,f)){if(n+6>ai)break;let y=h.worldA||this.sourceToWorld(i,h.a),b=h.worldB||this.sourceToWorld(i,h.b);n=QM(r,n,y,b,u,o.featureId)}}}return n?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,s,0,n*12),n):0}async gpuPickFeature(e,s,r){if(this.pickPending)return null;let n=this.clientToSource(e,s,r);this._pickSourcePointByPage=new Map([[e.id,n]]);let a=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!a)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((s-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((r-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),f=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});f.setPipeline(this.pickPipeline),f.setBindGroup(0,this.edgeBindGroup),f.setVertexBuffer(0,this.pickVertexBuffer),f.draw(a),f.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let u=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),u&&this.featuresById.get(u)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,s,r,n){if(!this.isNativeScene)return null;let a=this.vectorChunks.get(e.id);if(!a?.loaded)return null;let i=null;for(let o of a.segments){let c=this.featuresById.get(o.featureId),l=Math.max(n,(o.widthMm||0)*.5+n*.45);if(c)for(let f of this.visibleSegmentParts(e,o,c)){let u=YM([s,r],f.a,f.b);if(u>l)continue;let h=u-tn(c)*.025+(rn(c)?0:8);(!i||h<i.score)&&(i={feature:c,score:h})}}return i?.feature||null}segmentWorldWidth(e,s,r,n){let a=(s.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(a,this.scale*qM(r,s.kind,n))}pan(e,s){let r=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*r,this.center[1]-=s*this.scale*r}zoom(e,s,r){let n=this.screenToWorld(s,r);this.scale=he(this.scale*Math.exp(e*.0015),.015,16);let a=this.screenToWorld(s,r);this.center[0]+=n[0]-a[0],this.center[1]+=n[1]-a[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function RM(t){return t.thumbnail?.path||t.svg}function CM(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(r=>[Number(r.id),r])),s={};for(let[r,n]of Object.entries(t.pages||{}))s[r]=n.map(a=>e.get(Number(a))).filter(Boolean);return s}return t.pages||{}}function NM(t){let e=[],s=[],r=[];for(let n of t){let a=Number(n.featureId||0);if(!a)continue;if(n.kind==="plotimage"&&n.image?.path){let m=n.xMm||0,w=n.yMm||0,v=n.widthMm||0,x=n.heightMm||0;r.push({featureId:a,kind:n.kind,xMm:m,yMm:w,widthMm:v,heightMm:x,bounds:[m,w,m+v,w+x],path:n.image.path});continue}let i=String(n.semanticRole||""),o=n.radiusMm||n.diameterMm/2||0,c=String(n.fill||"").toUpperCase()==="FILLED_SHAPE",l=n.widthMm||n.pen_widthMm||(i==="junction"?.08:.15),f=String(n.lineStyle||n.line_style||"DEFAULT").toUpperCase(),u=n.color||n.strokeColor||n.style?.color||"",h=n.fillColor||n.color||n.style?.color||"",y=(m,w)=>jM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:f,color:u},m,w),b=n.x1Mm,d=n.y1Mm,g=n.x2Mm,p=n.y2Mm;if(n.trianglesMm?.length){for(let m of n.trianglesMm)Array.isArray(m)&&m.length===3&&s.push({featureId:a,kind:n.kind,color:h,points:m,bounds:dp(m)});if(n.pointsMm?.length>=2){for(let m=1;m<n.pointsMm.length;m+=1)y(n.pointsMm[m-1],n.pointsMm[m]);ip(n)&&y(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}}else if(n.pointsMm?.length>=2){c&&n.pointsMm.length>=3&&LM(s,a,n.kind,n.pointsMm,h);for(let m=1;m<n.pointsMm.length;m+=1)y(n.pointsMm[m-1],n.pointsMm[m]);ip(n)&&y(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}else if(n.polylinesMm?.length){for(let m of n.polylinesMm)if(!(!Array.isArray(m)||m.length<2))for(let w=1;w<m.length;w+=1)y(m[w-1],m[w])}else if(Number.isFinite(b)&&Number.isFinite(d)&&Number.isFinite(g)&&Number.isFinite(p))n.kind==="rect"?(c&&PM(s,a,n.kind,[b,d,g,p],h),y([b,d],[g,d]),y([g,d],[g,p]),y([g,p],[b,p]),y([b,p],[b,d])):y([b,d],[g,p]);else if(Number.isFinite(n.cxMm)&&Number.isFinite(n.cyMm)){let m=n.radiusMm||n.diameterMm/2||.4;c&&FM(s,a,n.kind,[n.cxMm,n.cyMm],m,h),UM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:f,color:u},[n.cxMm,n.cyMm],m)}else if(n.contoursMm?.length){for(let m of n.contoursMm)if(!(!Array.isArray(m)||m.length<2)){for(let w=1;w<m.length;w+=1)y(m[w-1],m[w]);y(m[m.length-1],m[0])}}else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)?(y([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),y([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm])):y([n.start_xMm,n.start_yMm],[n.end_xMm,n.end_yMm]);else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))y([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),y([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm]);else if(n.boundsMm&&n.kind!=="text"){let[m,w,v,x]=n.boundsMm;y([m,w],[v,w]),y([v,w],[v,x]),y([v,x],[m,x]),y([m,x],[m,w])}}return{segments:e,fills:s,images:r}}function BM(t,e){for(let s of e.segments||[])s.worldA=ir(t,s.a),s.worldB=ir(t,s.b);for(let s of e.fills||[])s.worldPoints=s.points.map(r=>ir(t,r));for(let s of e.images||[])s.worldOrigin=ir(t,[s.xMm,s.yMm]),s.worldSize=OM(t,s.widthMm,s.heightMm)}function ir(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function OM(t,e,s){return[e/t.sourceWidthMm*t.widthMm,s/t.sourceHeightMm*t.heightMm]}function PM(t,e,s,r,n){let[a,i,o,c]=r;t.push({featureId:e,kind:s,color:n,points:[[a,i],[o,i],[a,c]],bounds:[a,i,o,c]},{featureId:e,kind:s,color:n,points:[[a,c],[o,i],[o,c]],bounds:[a,i,o,c]})}function FM(t,e,s,r,n,a){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:s,color:a,points:[r,[r[0]+Math.cos(c)*n,r[1]+Math.sin(c)*n],[r[0]+Math.cos(l)*n,r[1]+Math.sin(l)*n]],bounds:[r[0]-n,r[1]-n,r[0]+n,r[1]+n]})}}function LM(t,e,s,r,n){let a=r[0],i=dp(r);for(let o=2;o<r.length;o+=1)t.push({featureId:e,kind:s,color:n,points:[a,r[o-1],r[o]],bounds:i})}function jM(t,e,s,r){let n=np(s,r,e.widthMm||.15),a=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(a)){t.push({...e,a:s,b:r,bounds:n});return}let i=r[0]-s[0],o=r[1]-s[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,f=o/c,u=Math.max(e.widthMm*4,.45),h=a.includes("DOT")?[u*.8,u*.75,u*3,u*.75]:[u*3,u*1.5],y=0,b=0;for(;y<c;){let d=Math.min(h[b%h.length],c-y);if(b%2===0){let g=[s[0]+l*y,s[1]+f*y],p=[s[0]+l*(y+d),s[1]+f*(y+d)];t.push({...e,a:g,b:p,bounds:np(g,p,e.widthMm||.15)})}y+=d,b+=1}}function UM(t,e,s,r){for(let a=0;a<32;a+=1){let i=a/32*Math.PI*2,o=(a+1)/32*Math.PI*2;t.push({...e,a:[s[0]+Math.cos(i)*r,s[1]+Math.sin(i)*r],b:[s[0]+Math.cos(o)*r,s[1]+Math.sin(o)*r],bounds:[s[0]-r,s[1]-r,s[0]+r,s[1]+r]})}}function dp(t,e=0){let s=1/0,r=1/0,n=-1/0,a=-1/0;for(let i of t||[])s=Math.min(s,i[0]),r=Math.min(r,i[1]),n=Math.max(n,i[0]),a=Math.max(a,i[1]);return Number.isFinite(s)?[s-e,r-e,n+e,a+e]:[0,0,0,0]}function np(t,e,s=0){let r=Math.max(.05,s*.5);return[Math.min(t[0],e[0])-r,Math.min(t[1],e[1])-r,Math.max(t[0],e[0])+r,Math.max(t[1],e[1])+r]}function Dt(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function DM(t){let e={cellSize:IM,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let s of e.segments)Hc(e,"segments",s);for(let s of e.fills)Hc(e,"fills",s);for(let s of e.images)Hc(e,"images",s);return e}function Hc(t,e,s){let r=s.bounds;if(!r)return;let n=Math.floor(r[0]/t.cellSize),a=Math.floor(r[2]/t.cellSize),i=Math.floor(r[1]/t.cellSize),o=Math.floor(r[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let f=`${l}:${c}`,u=t.cells.get(f);u||(u={segments:[],fills:[],images:[]},t.cells.set(f,u)),u[e].push(s)}}function ap(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let s=t.queryId,r={segments:[],fills:[],images:[]},n=Math.floor(e[0]/t.cellSize),a=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let f=t.cells.get(`${l}:${c}`);f&&(qc(f.segments,r.segments,s,"segments"),qc(f.fills,r.fills,s,"fills"),qc(f.images,r.images,s,"images"))}return r}function qc(t,e,s,r){let n=`_${r}QueryId`;for(let a of t)a[n]!==s&&(a[n]=s,e.push(a))}function ip(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let r=t.pointsMm||[];if(r.length>=3){let n=r[0],a=r[r.length-1];return Math.hypot(n[0]-a[0],n[1]-a[1])<1e-6}return!1}function rn(t){return!!t?.netUid}function zM(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||s==="label"||s==="global_label"||s==="hierarchical_label"}function GM(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="global_label"||s==="global_label"?130:e==="hierarchical_label"||s==="hierarchical_label"?125:e==="label"||s==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function KM(t){if(t.length<=sp)return t;let e=t.slice(0,sp);return e.sort((s,r)=>s.source[1]-r.source[1]||s.source[0]-r.source[0]),e}function VM(t,e,s={}){if(!t||!e?.length)return null;let r=s.featureId||s.stableKey||s.sourceId?e.find(l=>s.featureId&&Number(l.featureId||0)===Number(s.featureId)||s.stableKey&&l.stableKey===s.stableKey||s.sourceId&&l.sourceId===s.sourceId):null;if(r)return{...r,kind:"selected-net-occurrence",priority:200};let n=e.filter(l=>l.priority>=118).slice(0,16),a=n.length?n:e.slice(0,16),i=0,o=0;for(let l of a)i+=l.world[0],o+=l.world[1];let c=[i/a.length,o/a.length];return{pageId:t.id,featureId:a[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function op(t,e,s){if(!t||t.length<2)return[];let r=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),n=[],a=r.shift();for(;r.length;){let i=0,o=1/0;for(let l=0;l<r.length;l+=1){let f=r[l],u=Math.hypot(f.world[0]-a.world[0],f.world[1]-a.world[1]);u<o&&(o=u,i=l)}let c=r.splice(i,1)[0];n.push({type:e,pageId:s||a.pageId||c.pageId||"",a:a.world,b:c.world,sourceFeatureIds:[a.featureId,c.featureId].filter(Boolean)}),a=c}return n}function cp(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function tn(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"")||e;return r==="pin_number"||r==="pin_name"?120:r==="pin_body"||e==="pin"?110:r==="symbol_reference"||r==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:r==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(r).includes("text")?24:10}function sn(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&s==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let r=t.boundsMm||[];return r[2]-r[0]>150&&r[3]-r[1]>120}return!1}function HM(t){if(!t||typeof t!="string")return null;let s=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!s)return null;let r=s[1],n=s[2]??"ff";return[parseInt(r.slice(0,2),16)/255,parseInt(r.slice(2,4),16)/255,parseInt(r.slice(4,6),16)/255,parseInt(n,16)/255]}function Xc(t,e,s=""){let r=HM(s||t?.color||"");return t?.kind==="dnp_marker"?r||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:r||(t?.dnp?[.5,.52,.54,.56]:rn(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function lp(t,e,s=""){let r=Xc(t,e,s);return[r[0]*.72,r[1]*.72,r[2]*.72,Math.min(r[3],.38)]}function qM(t,e,s){return s?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:rn(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function oi(t,e,s,r){return t[e++]=s[0],t[e++]=s[1],t[e++]=r[0],t[e++]=r[1],t[e++]=r[2],t[e++]=r[3],e}function WM(t,e,s,r,n,a){let i=up(s,r,n);if(!i)return e;for(let o of i)e=oi(t,e,o,a);return e}function XM(t,e,s,r,n,a){return e=oi(t,e,s,a),e=oi(t,e,r,a),e=oi(t,e,n,a),e}function ar(t,e,s,r,n){return t[e++]=s[0],t[e++]=s[1],t[e++]=r,t[e++]=n,e}function $M(t,e,s,r,n,a,i,o){let c=r[0]-s[0],l=r[1]-s[1],f=Math.hypot(c,l);if(f<1e-6||e+24>t.length)return e;let u=n*.5,h=c/f,b=-(l/f)*u,d=h*u,g=[s[0]+b,s[1]+d],p=[s[0]-b,s[1]-d],m=[r[0]+b,r[1]+d],w=[r[0]-b,r[1]-d],v=i+f/Math.max(o,1e-6);return e=ar(t,e,g,i,a),e=ar(t,e,p,i,a),e=ar(t,e,m,v,a),e=ar(t,e,m,v,a),e=ar(t,e,p,i,a),e=ar(t,e,w,v,a),e}function up(t,e,s){let r=e[0]-t[0],n=e[1]-t[1],a=Math.hypot(r,n);if(a<1e-6)return null;let i=s*.5,o=r/a*i,c=n/a*i,l=-n/a*i,f=r/a*i,u=[t[0]-o,t[1]-c],h=[e[0]+o,e[1]+c],y=[u[0]+l,u[1]+f],b=[u[0]-l,u[1]-f],d=[h[0]+l,h[1]+f],g=[h[0]-l,h[1]-f];return[y,b,d,d,b,g]}function YM(t,e,s){let r=s[0]-e[0],n=s[1]-e[1],a=r*r+n*n||1,i=he(((t[0]-e[0])*r+(t[1]-e[1])*n)/a,0,1),o=e[0]+r*i,c=e[1]+n*i;return Math.hypot(t[0]-o,t[1]-c)}function JM(t,e){let[s,r,n,a]=e,[i,o]=t.a,[c,l]=t.b,f=1e-6,u=(h,y)=>({...t,a:h,b:y});if(Math.abs(o-l)<=f){let h=o;if(h<r-f||h>a+f)return[t];let y=Math.min(i,c),b=Math.max(i,c),d=Math.max(y,s),g=Math.min(b,n);if(g<=d+f)return[t];let p=[],m=i<=c;if(y<d-f){let w=m?[y,h]:[d,h],v=m?[d,h]:[y,h];p.push(u(w,v))}if(g<b-f){let w=m?[g,h]:[b,h],v=m?[b,h]:[g,h];p.push(u(w,v))}return p}if(Math.abs(i-c)<=f){let h=i;if(h<s-f||h>n+f)return[t];let y=Math.min(o,l),b=Math.max(o,l),d=Math.max(y,r),g=Math.min(b,a);if(g<=d+f)return[t];let p=[],m=o<=l;if(y<d-f){let w=m?[h,y]:[h,d],v=m?[h,d]:[h,y];p.push(u(w,v))}if(g<b-f){let w=m?[h,g]:[h,b],v=m?[h,b]:[h,g];p.push(u(w,v))}return p}return[t]}function ci(t,e,s,r){let n=e*12;t.setFloat32(n,s[0],!0),t.setFloat32(n+4,s[1],!0),t.setUint32(n+8,r,!0)}function QM(t,e,s,r,n,a){let i=up(s,r,n);if(!i)return e;for(let o of i)ci(t,e,o,a),e+=1;return e}function Wc(t,e,s,r,n,a){return ci(t,e,s,a),ci(t,e+1,r,a),ci(t,e+2,n,a),e+3}function ZM(t,e){let s=Array.isArray(t?.layerIds)?t.layerIds:[];if(s.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(s=[t.startLayerId,t.endLayerId]),s.length<2&&t?.layerMask!=null)try{let r=BigInt(String(t.layerMask));s=e.filter((n,a)=>(r&1n<<BigInt(a))!==0n).map(n=>n.id)}catch{s=[]}return s}function ek(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let s=String(t?.sourceUid||"");return s?`source:${s}`:""}function fp(t,e){let s=new Map(t.map((o,c)=>[Number(o.id),c])),r=new Map(t.map(o=>[Number(o.id),o])),n=new Map,a=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=ek(o);if(c){if(a.has(c))continue;a.add(c)}let l=[...new Set(ZM(o,t).map(Number))].filter(w=>s.has(w)).sort((w,v)=>s.get(w)-s.get(v));if(l.length<2)continue;let f=l[0],u=l[l.length-1],h=s.get(f),y=s.get(u),b=h===0,d=y===t.length-1,g=b&&d?"thru":b||d?"blind":"buried";i[g]+=1;let p=`${f}:${u}:${g}`,m=n.get(p);if(m){m.count+=1;continue}n.set(p,{startId:f,endId:u,startName:r.get(f)?.name||String(f),endName:r.get(u)?.name||String(u),startIndex:h,endIndex:y,type:g,count:1})}return{counts:i,spans:[...n.values()]}}var nn="http://www.w3.org/2000/svg";var tk=new Set(["script","foreignobject","iframe","object","embed"]),sk=new Set(["href","xlink:href"]),rk=1,nk=18,ak=8,fi=class t{static create(e,s,r,n,a={}){return new t(e,s,r,n,a)}constructor(e,s,r,n,a){this.host=e,this.manifestUrl=s,this.manifest=r,this.featuresByPage=n||{},this.callbacks=a,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=rk,this.maxCachedSvgPages=nk,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=gp(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=gp(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let s=performance.now(),r=await Promise.allSettled((e||[]).slice(0,ak).map(n=>this.loadSvgTemplate(n)));this.lastStats.preloadedPages=r.filter(n=>n.status==="fulfilled"&&n.value).length,this.lastStats.preloadMs=performance.now()-s,this.updateCacheStats()}syncWorldPages(e,s,r={}){if(!s)return;this.installWorldHandlers(s);let n=(e||[]).slice(0,r.maxMountedPages||this.maxMountedWorldPages),a=new Set(n.map(i=>i.id));for(let[i,o]of this.mountedPages)a.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of n){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,s);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&a.has(i.id)?this.positionWorldEntry(l,s):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(a),this.host.hidden=n.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(r.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let s=performance.now(),r=this.hasCachedSvg(e),n=await this.loadImportedSvg(e);if(!n)return null;let a=document.createElement("div");a.className="svg-dom-page svg-dom-world-page",a.dataset.pageId=e.id,a.append(n),this.host.append(a);let i=pp(n),o=bp(n),c=hp(n,e,this.featuresByPage[e.id]||[]),l={page:e,container:a,svg:n,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-s,lastUsed:++this.serial,warm:r};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((f,u)=>f+u.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((f,u)=>f+u.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(f=>[...f.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let s=await this.loadSvgTemplate(e);return s?s.cloneNode(!0):null}async loadSvgTemplate(e){let s=this.svgUrlForPage(e),r=this.svgCache.get(s);if(r?.template)return r.lastUsed=++this.serial,r.template;if(r?.promise)return r.promise;let n=performance.now(),a=(async()=>{let i=await fetch(s,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),f=l.documentElement;if(!f||f.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;ik(l,s,e.id);let u=document.importNode(f,!0);u.classList.add("svg-dom-page-svg"),fk(u);let h=this.svgCache.get(s)||{};return Object.assign(h,{template:u,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-n,lastUsed:++this.serial}),this.svgCache.set(s,h),this.pruneSvgCache(),this.updateCacheStats(),u})();return this.svgCache.set(s,{promise:a,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),a}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,s){let{page:r,container:n}=e,[a,i]=s.worldToScreen(r.worldX,r.worldY),[o,c]=s.worldToScreen(r.worldX+r.widthMm,r.worldY+r.heightMm),l=Math.max(1,o-a),f=Math.max(1,c-i);n.style.transform=`translate3d(${a}px, ${i}px, 0)`,n.style.width=`${l}px`,n.style.height=`${f}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let s=this.host;s.oncontextmenu=r=>r.preventDefault(),s.onpointerdown=r=>{let n=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),i=r.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(r);this.worldDrag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!n&&(r.button===0||r.button===1||r.shiftKey),allowTextSelection:n},n||s.setPointerCapture(r.pointerId)},s.onpointermove=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let n=r.clientX-this.worldDrag.lastX,a=r.clientY-this.worldDrag.lastY;this.worldDrag.lastX=r.clientX,this.worldDrag.lastY=r.clientY,Math.hypot(r.clientX-this.worldDrag.startX,r.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(n,a)},s.onpointerup=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let n=this.worldDrag;if(this.worldDrag=null,n.allowTextSelection||s.releasePointerCapture(r.pointerId),n.button!==0||n.moved)return;let a=r.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,r);else{let i=this.featureAtEvent(r);i?this.selectFeature(i.entry,i.feature,r):this.callbacks.onBlank?.()}},s.ondblclick=r=>{let n=r.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(r),i=a?.entry||this.entryForPoint(r.clientX,r.clientY),o=n?this.selectionFromElement(n):a?this.selectionFromFeature(a.entry,a.feature):this.selected;mp(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!a&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},s.onwheel=r=>{r.preventDefault(),Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65?e.pan(-r.deltaX,-r.deltaY):e.zoom(r.deltaY,r.clientX,r.clientY)}}async focusPage(e,s={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return s.frame!==!1&&this.fitPage(),!0;let r=performance.now(),n=await this.loadImportedSvg(e);if(!n)return!1;let a=document.createElement("div");return a.className="svg-dom-page",a.append(n),this.host.replaceChildren(a),this.host.hidden=!1,this.container=a,this.svg=n,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=pp(n),this.selectionOverlay=bp(n),this.index=hp(n,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:n.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-r,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=s=>s.preventDefault(),e.onpointerdown=s=>{if(!this.active)return;let r=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),n=s.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(s);this.drag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!r&&(s.button===0||s.button===1||s.shiftKey),featureElement:n,allowTextSelection:r},r||e.setPointerCapture(s.pointerId)},e.onpointermove=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=s.clientX-this.drag.lastX,n=s.clientY-this.drag.lastY;this.drag.lastX=s.clientX,this.drag.lastY=s.clientY,Math.hypot(s.clientX-this.drag.startX,s.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=r,this.view.ty+=n,this.applyTransform())},e.onpointerup=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=this.drag;if(this.drag=null,r.allowTextSelection||e.releasePointerCapture(s.pointerId),r.button!==0||r.moved)return;let n=s.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,s);else{let a=this.featureAtEvent(s);a?this.selectFeature(a.entry,a.feature,s):this.callbacks.onBlank?.()}},e.ondblclick=s=>{let r=s.target.closest?.("[data-feature-key]"),n=r?null:this.featureAtEvent(s),a=r?this.selectionFromElement(r):n?this.selectionFromFeature(n.entry,n.feature):this.selected;mp(a)?this.callbacks.onOpenPage?.(a):a?.netUid?this.callbacks.onHighlightNet?.(a.netUid,a):!n&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=s=>{if(s.preventDefault(),!this.active)return;if(Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65){this.view.tx-=s.deltaX,this.view.ty-=s.deltaY,this.applyTransform();return}let r=this.host.getBoundingClientRect(),n=s.clientX-r.left,a=s.clientY-r.top,i=this.screenToSvg(n,a),o=Math.exp(-s.deltaY*.0016);this.view.scale=di(this.view.scale*o,.02,80),this.view.tx=n-i[0]*this.view.scale,this.view.ty=a-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,s){let r=performance.now(),n=this.selectionFromElement(e);if(this.setSelection(n),s){let a=this.host.getBoundingClientRect();n.anchor={x:s.clientX-a.left,y:s.clientY-a.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-r}selectFeature(e,s,r){let n=performance.now(),a=this.selectionFromFeature(e,s);if(this.setSelection(a),r){let i=this.host.getBoundingClientRect();a.anchor={x:r.clientX-i.left,y:r.clientY-i.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-n}selectionFromElement(e){let s=e.dataset.featureKey||"",r=this.entryForElement(e),n=r.index.featureByKey.get(s)||{};return this.selectionFromFeature(r,n,e)}selectionFromFeature(e,s,r=null){let n=s?.stableKey||r?.dataset?.featureKey||"",a=e?.page||this.activePage,i=s?.kind||r?.dataset?.role||r?.dataset?.primitive||"feature",o=s?.netUid||r?.dataset?.netUid||"",c=s?.netName||r?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",sheetName:s?.sheet_name||s?.sheetName||r?.dataset?.sheetName||s?.objectId||"",sheetFile:s?.sheet_file||s?.sheetFile||r?.dataset?.sheetFile||"",feature:s}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||r?.dataset?.pin?{kind:"pin",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",pinNumber:s?.pinNumber||r?.dataset?.pin||"",pinName:s?.pinName||"",netUid:o,netName:c,feature:s}:i==="symbol_body"||i==="symbol_instance"||i==="component"||r?.dataset?.ref?{kind:"component",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",netUid:o,netName:c,feature:s}:{kind:o?"feature":i,featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:s}}setSelection(e){this.selected=e||null;for(let r of this.host.querySelectorAll(".prism-svg-selected"))r.classList.remove("prism-svg-selected");for(let r of this.host.querySelectorAll("[data-prism-overlay='selection']"))r.replaceChildren();let s=e?.featureKey||"";if(s){for(let r of this.entries()){for(let n of r.index.featureToElements.get(s)||[])n.classList.add("prism-svg-selected");this.drawSelectionOverlay(r,e)}for(let r of this.index.featureToElements.get(s)||[])r.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let s=performance.now();for(let r of this.entries())this.updateEntryHighlight(r);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-s;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-s}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let s=ui(e.svg,e.page),r=document.createElementNS(nn,"rect");r.setAttribute("x",String(s[0])),r.setAttribute("y",String(s[1])),r.setAttribute("width",String(s[2])),r.setAttribute("height",String(s[3])),r.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(r);let a=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of a){let o=hk(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let r=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(r)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let s=this.entryForPoint(e.clientX,e.clientY);if(!s)return null;let r=this.clientToSvg(s,e.clientX,e.clientY);if(!r)return null;let n=Math.max(.18,5*bk(s)),i=s.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&vp(o)).filter(o=>r[0]>=(o.domBoundsMm||o.boundsMm)[0]-n&&r[0]<=(o.domBoundsMm||o.boundsMm)[2]+n&&r[1]>=(o.domBoundsMm||o.boundsMm)[1]-n&&r[1]<=(o.domBoundsMm||o.boundsMm)[3]+n).map(o=>({feature:o,priority:mk(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:s,feature:i,point:r}:null}entryForPoint(e,s){for(let r of[...this.entries()].reverse()){let n=r.container.getBoundingClientRect();if(e>=n.left&&e<=n.right&&s>=n.top&&s<=n.bottom)return r}if(this.container){let r=this.container.getBoundingClientRect();if(e>=r.left&&e<=r.right&&s>=r.top&&s<=r.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,s,r){if(!e?.container||!e?.svg||!e?.page)return null;let n=e.container.getBoundingClientRect();if(!n.width||!n.height)return null;let a=ui(e.svg,e.page);return[a[0]+(s-n.left)/n.width*a[2],a[1]+(r-n.top)/n.height*a[3]]}drawSelectionOverlay(e,s){if(!e?.selectionOverlay||!s?.featureKey)return;let r=e.index.featureByKey.get(s.featureKey),n=r?.domBoundsMm||r?.boundsMm;if(!n)return;let[a,i,o,c]=n,l=document.createElementNS(nn,"rect");l.setAttribute("x",String(a)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-a))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=ui(this.svg,this.activePage),s=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,r=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,n=this.host.getBoundingClientRect(),a=Math.min(n.width/s,n.height/r)*.92;this.view.scale=di(a,.02,80),this.view.tx=(n.width-s*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(n.height-r*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let s=this.index.featureToElements.get(e.featureKey)||[],r=wp(s);if(!r)return;let n=this.host.getBoundingClientRect(),a=Math.max(1,r[2]-r[0]),i=Math.max(1,r[3]-r[1]),o=Math.min(n.width/a,n.height/i)*.36;this.view.scale=di(o,.04,80),this.view.tx=n.width/2-(r[0]+r[2])/2*this.view.scale,this.view.ty=n.height/2-(r[1]+r[3])/2*this.view.scale,this.applyTransform()}pan(e,s){this.active&&(this.view.tx+=e,this.view.ty+=s,this.applyTransform())}zoom(e,s,r){if(!this.active)return;let n=this.host.getBoundingClientRect(),a=(s??n.left+n.width/2)-n.left,i=(r??n.top+n.height/2)-n.top,o=this.screenToSvg(a,i),c=Math.exp(-e*.0016);this.view.scale=di(this.view.scale*c,.02,80),this.view.tx=a-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,s){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(s-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let s=[...this.mountedPages.entries()].filter(([r])=>!e.has(r)).sort((r,n)=>(r[1].lastUsed||0)-(n[1].lastUsed||0));for(let[r,n]of s){if(this.mountedPages.size<=this.maxMountedWorldPages)break;n.container.remove(),this.mountedPages.delete(r)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,n])=>n?.template);if(e.length<=this.maxCachedSvgPages)return;let s=new Set([...this.mountedPages.values()].map(n=>this.svgUrlForPage(n.page)));this.activePage&&s.add(this.svgUrlForPage(this.activePage));let r=e.filter(([n])=>!s.has(n)).sort((n,a)=>(n[1].lastUsed||0)-(a[1].lastUsed||0));for(let[n]of r){if([...this.svgCache.values()].filter(a=>a?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(n)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(r=>r?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((r,n)=>r+(n.byteLength||0),0);let s=performance?.memory;this.lastStats.heapMb=s?.usedJSHeapSize?s.usedJSHeapSize/1048576:null}};function ik(t,e,s){for(let a of[...t.querySelectorAll("*")]){if(tk.has(a.localName.toLowerCase())){a.remove();continue}for(let i of[...a.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){a.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&xp(l)){if((c==="href"||c==="xlink:href")&&a.localName.toLowerCase()==="image"&&wk(l))continue;a.removeAttribute(o);continue}c==="style"&&a.setAttribute(o,xk(l))}}let r=`prism-${$c(s)}-`,n=new Map;for(let a of t.querySelectorAll("[id]")){let i=a.getAttribute("id"),o=`${r}${$c(i)}`;n.set(i,o),a.setAttribute("id",o)}for(let a of t.querySelectorAll("*"))for(let i of[...a.attributes]){let o=i.name.toLowerCase(),c=i.value||"";sk.has(o)&&(c.startsWith("#")&&n.has(c.slice(1))?c=`#${n.get(c.slice(1))}`:vk(c)&&(c=new URL(c,e).toString())),c=Mk(c,n),a.setAttribute(i.name,c)}}function hp(t,e,s){let r=new Map,n=new Map,a=new Map,i=[];for(let f of s){let u=lk(f,e);i.push(u),n.set(u.stableKey,u),a.set(Number(u.id||0),u);for(let h of dk(u))r.has(h)||r.set(h,[]),r.get(h).push(u)}let o=new Map,c=new Map,l=new Map;for(let f of i)l.set(f.stableKey,f);for(let f of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let u=ok(f,r,e);if(u&&!vp(u)||!u&&!yk(f))continue;let h=uk(f,e),y=u?.stableKey||h,b=u?.netUid||"",d=u?.netName||"";f.classList.add("prism-feature"),f.dataset.featureKey=y,f.dataset.sourceId=u?.sourceId||f.dataset.uuid||f.dataset.elementKey||"",f.dataset.role=u?.kind||f.dataset.primitive||f.dataset.ref||"feature",u?.id&&(f.dataset.featureId=String(u.id)),b&&(f.dataset.netUid=b),d&&(f.dataset.netName=d),f.id||(f.id=`prism-feature-${$c(y)}`),yp(o,y,f),l.set(y,u||{id:0,stableKey:y,kind:f.dataset.role,sourceId:f.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),b&&yp(c,b,f)}for(let[f,u]of o){let h=l.get(f),y=wp(u);h&&y&&(h.domBoundsMm=pk(h.boundsMm,y))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:a,bySource:r,features:i}}function ok(t,e,s){let n=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!n.length)return null;let a=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return n.map(i=>({feature:i,score:ck(i,a,s)})).sort((i,o)=>o.score-i.score)[0].feature}function ck(t,e,s){let r=0,n=String(t.kind||"").toLowerCase();return t.sheetInstancePath===s.sheetInstancePath&&(r+=20),t.netUid&&(r+=4),e&&n.includes(e)&&(r+=8),e==="symbol"&&n==="symbol_body"&&(r+=12),(e==="label"||e==="port")&&(n.includes("label")||n.includes("port"))&&(r+=12),e==="sheet"&&n==="sheet"&&(r+=12),n!=="record"&&(r+=2),n.includes("pin")&&(r+=2),r}function lk(t,e){let s=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:s,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${s}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function dk(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function uk(t,e){let s=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",r=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${s}|0|${r}|0`}function fk(t){let e=document.createElementNS(nn,"style");e.textContent=`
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
  `,t.prepend(e)}function pp(t){let e=document.createElementNS(nn,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function bp(t){let e=document.createElementNS(nn,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function hk(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let s of[e,...Array.from(e.querySelectorAll?.("*")||[])])s instanceof SVGElement&&(s.removeAttribute("filter"),s.style.pointerEvents="none",s.style.stroke="#18ef52",s.style.fill="none",s.style.opacity="0.98",s.style.vectorEffect="non-scaling-stroke");return e}function wp(t){let e=null;for(let s of t)if(s.getBBox)try{let r=s.getBBox(),n=[r.x,r.y,r.x+r.width,r.y+r.height];e=e?[Math.min(e[0],n[0]),Math.min(e[1],n[1]),Math.max(e[2],n[2]),Math.max(e[3],n[3])]:n}catch{}return e}function pk(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function ui(t,e){let s=t.getAttribute("viewBox");if(s){let r=s.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r.every(Number.isFinite))return r}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function gp(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function bk(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let s=ui(t.svg,t.page);return Math.max(s[2]/e.width,s[3]/e.height)}function gk(t){let e=String(t?.kind||"").toLowerCase(),s=String(t?.semanticRole||"").toLowerCase(),r=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||s.includes("page")||e.includes("background")||s.includes("background")||r.includes("background")||r.includes("sheet_header")||r.includes("sheet header")||r.includes("drawing-sheet")}function mk(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function vp(t){if(!t||gk(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function yk(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function mp(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function yp(t,e,s){t.has(e)||t.set(e,[]),t.get(e).push(s)}function xp(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function wk(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function vk(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function xk(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,s)=>{let r=s.trim().replace(/^['"]|['"]$/g,"");return xp(r)?"none":e})}function Mk(t,e){let s=String(t||"");return s=s.replace(/url\(#([^)]+)\)/g,(r,n)=>e.has(n)?`url(#${e.get(n)})`:r),s=s.replace(/^#(.+)$/,(r,n)=>e.has(n)?`#${e.get(n)}`:r),s}function $c(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function di(t,e,s){return Math.max(e,Math.min(s,t))}function kp(t,e,s=0){return[t/1e3,-e/1e3,s]}function kk({rotation:t=0,mirror:e=!1,tilt:s=0}){let r=e?[-1,0,0]:[1,0,0],n=[0,1,0],a=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=r.map((b,d)=>i*b+o*n[d]),l=n.map((b,d)=>-o*r[d]+i*b),f=Math.cos(s),u=Math.sin(s),h=a.map((b,d)=>f*b-u*l[d]),y=l.map((b,d)=>u*a[d]+f*b);return{right:c,up:y,back:h}}function Jc(t,e,s,r,n=0){let{up:a,back:i}=kk(t),o=kp(t.center[0],t.center[1],n),c=r*3,l=o.map((h,y)=>h+i[y]*c),f=1/(t.zoom*1e3),u=ca(e*f,s*f,-r*40,r*40);return qt(u,oa(l,o,a))}function Sk(t,e,s,r){let[n,a,i]=r,o=t[0]*n+t[4]*a+t[8]*i+t[12],c=t[1]*n+t[5]*a+t[9]*i+t[13],l=t[3]*n+t[7]*a+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*s]:null}function an(t){let e=t[0]*1e3,s=t[3]*1e3,r=-t[4]*1e3,n=-t[1]*1e3;return{box:{x:e,y:r,w:s-e,h:n-r},bottom:t[2]+t[5]<0}}function Qc(t,e){return t?e?t[2]:t[5]:0}function Sp(t,e,s,r,n){let a=Wt(t),i=Jc(e,s,r,a,e.focusZ??0);return Sk(i,s,r,kp(n[0],n[1],e.focusZ??0))}var Ek=([t,e,s,r])=>({x:Math.min(t,s),y:Math.min(e,r),w:Math.abs(s-t),h:Math.abs(r-e)}),Yc=t=>[t.x+t.w/2,t.y+t.h/2],Mp=new WeakMap;function Ak(t,e){let s=Mp.get(t);if(s)return s;let r=new Map,n=new Map;for(let c of t.features.values()){if(c.sourceUid&&r.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let f=`${l[1]}\0${l[2]}`;n.has(f)||n.set(f,[]),n.get(f).push(c)}let a=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&a.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:r,padsByFootprintPin:n,bodies:a,objects:i};return Mp.set(t,o),o}function Ep({scene:t,topology:e},s,r){let n=String(s),a=t.componentFeatures.get(n);if(!a)return null;let i=Ak(t,e),o=t.features.get(Number(a.featureId)),c=i.bodies.get(n),l=o?.bounds?an(o.bounds).box:c?Ek(c.bbox_mm.map(Number)):null,f=o?.bounds?an(o.bounds).bottom:String(c?.layer||"").startsWith("B."),u=null;if(r!=null&&r!==""){let y=(e?.terminals||[]).find(d=>d.designator===n&&String(d.pin)===String(r)),b=y?.pcb_pad_id?i.objects.get(y.pcb_pad_id):null;if(u=b?.source_ids?.[0]&&i.bySource.get(String(b.source_ids[0]))||null,!u){let d=i.padsByFootprintPin.get(`${a.footprint}\0${r}`)||[],g=l?Yc(l):null,p=1/0;for(let m of d){let w=Yc(an(m.bounds).box),v=g?Math.hypot(w[0]-g[0],w[1]-g[1]):0;v<p&&([p,u]=[v,m])}}}let h=u?.bounds?an(u.bounds).box:null;return!l&&h&&(l=h,f=an(u.bounds).bottom),l?{reference:n,pin:u?String(r):null,focus:l,anchor:Yc(h||l),anchorBox:h,bottom:f,surfaceZ:Qc(t.runtimeBounds,f)}:null}var hi=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,s,r){this.#e.set(e,{matrix:s,at:r})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let s=[];for(let[r,n]of this.#e)e-n.at>this.ttlMs?this.#e.delete(r):s.push(n.matrix);return s}};var mi=1.5*1024*1024*1024;function Zc(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:mi}function Ap(t,e){if(e.netName||e.netUid){let s=e.netUid&&t.find(r=>r.uid===e.netUid)||e.netName&&Os(t,e.netName);return s?{kind:"net",id:Number(s.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Tp(t,e){if(!t||!e||t.occurrence!=null)return!1;let s=r=>String(r??"");return t.reference||e.reference?s(t.reference)===s(e.reference)&&s(t.pin)===s(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?s(t.netName)===s(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function Ip(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function _p(t,e){return e&&!t?"enter":!e&&t?"leave":null}function Tk(t){return(Array.isArray(t)?t:[]).map((e,s)=>{let r=Do(e?.color??Hr[s%Hr.length]);return{key:String(e?.key??s),mark:r,color:`#${(r&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(n=>n&&typeof n.occurrence=="string"&&typeof n.net=="string")}})}function el(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var Ik=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),pi=class{#e=null;constructor(e=el()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let s=this.port;s?.takeEcho?.(this.shared.selection)||s&&s.quietly(()=>this.applySelection(s,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(Zc(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,s,r=null){this.port?.setLayerVisible(e,s,r)}applyLayerPreset(e,s=null){this.port?.applyLayerPreset(e,s)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,s,r){this.port?.setBoardLayerVisible(e,s,r)}setSeparation(e,s=null){this.port?.setSeparation(e,s)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,s){return Promise.resolve(this.port?.pickAt(e,s)??null)}projectComponent(e,s){return this.port?.projectComponent(e,s)??null}projectPoint(e,s){return this.port?.projectPoint(e,s)??null}},_k=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),bi=class extends pi{#e=[];#r=null;#n="pcb";#o=new Set;#c=null;#t=null;#l=!0;#a=null;#i=new Map;#s={shown:null,style:null,selection:null};attach(e,{workspace:s="pcb"}={}){this.#n=s,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#n),this.#r&&e.setHiddenComponents(this.#r),this.shared.gpuBudget!=null&&e.setGpuBudget(Zc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,s){await e.loadAnalyticPack(s.bytes,s.options),s.overlay&&e.setAnalyticOverlay(s.overlay),this.#a&&e.setAnalyticRelief(this.#a),s.style&&e.setAnalyticStyle(s.style),s.vectors&&e.setAnalyticVectors(s.vectors)}async#h(e){for(let[s,r]of this.#i)await e.loadMeshPack(r,{key:s});this.port===e&&(this.#s.style&&e.setMeshStyle(this.#s.style),this.#s.shown!=null&&e.setMeshPack(this.#s.shown),this.#s.selection!=null&&e.setMeshSelection(this.#s.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,s){s?.occurrence!=null&&e.selectOccurrence(s.occurrence),s?Ip(e,Ap(e.nets(),s)):e.clearSelection()}setWorkspace(e){this.#n=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let s=this.port;s&&this.#d(s,this.#e)}#d(e,s){let r=iu(e.nets(),s),n=e.anyEmphasis();e.setHighlightedNetIds(r);let a=e.anyEmphasis(),i=_p(n,a);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&a&&e.isolateLitNets()}setHiddenComponents(e){this.#r=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#r)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,s,r){return!!this.port?.renderInset(e,s,r)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let s=this.port;return s?Qc(s.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,s){let r=this.port;return r?Ep(r.insetBoard(),e,s):null}projectInset(e,s,r,n){let a=this.port;return a?Sp(a.insetBoard().scene.runtimeBounds,e,s,r,n):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,s={}){let r=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:r,options:s,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(r,s):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#a=e||null,this.port?.setAnalyticRelief(this.#a)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,s){return this.port?.analyticProbe(e,s)??null}analyticAt(e,s){return this.port?.analyticAt(e,s)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,s={}){let r=e instanceof Uint8Array?e.slice():new Uint8Array(e),n=this.port;if(!n){let i=String(s.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,r),null}let a=await n.loadMeshPack(r,s);return a&&this.#i.set(a.key,r),a}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#s.shown=e??null,this.#s.selection=null,this.port?.setMeshPack(this.#s.shown)??null}setMeshStyle(e){return this.#s.style={...this.#s.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#s.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#s.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,s){return this.port?.meshElementAt(e,s)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,s){let r=!!this.port?.frameMeshElement(e,s);return r&&(this.#s.selection=Number(e)),r}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#s.shown===String(e)&&(this.#s.shown=null),this.port?.unloadMeshPack(e)}},Rk=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setHarnessEmphasis","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),gi=class extends pi{#e=null;#r=null;#n=null;#o=!1;#c=!1;#t=null;#l=0;#a={...ps};attach(e,{moveAllowed:s=!1}={}){this.#o=!!s,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(Zc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#r&&this.#i(e,this.#r),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setHarnessEmphasis(this.#t),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#a}),this.#n!=null&&e.setLabelsVisible(this.#n)}applySelection(e,s){if(!s){e.clearSelection();return}if(e.focusPlacement(s.occurrence)!=="board")return;let r=Ap(e.nets(),s);r.kind==="board"?e.selectBoardContext():Ip(e,r)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#r=Array.isArray(e)?e:[];let s=this.port;return s?this.#i(s,this.#r):[]}#i(e,s){let r=e.anyEmphasis(),n=e.setEmphasisSets(Tk(s));if(!n)return[];let a=e.anyEmphasis(),i=_p(r,a);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&a&&e.isolateLitNets(),n}frameNetEmphasis(e=null,s=null){return this.port?.frameNetEmphasis(e,s)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,s){this.port?.setMoveMode(e,s)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setHarnessEmphasis(e){this.#t=e??{},this.port?.setHarnessEmphasis(this.#t)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#a=Ra(e,this.#a),this.port?.setMoveSnap({...this.#a})}pickSurfaceAt(e,s){return this.port?.pickSurfaceAt(e,s)??null}setLabelsVisible(e){this.#n=!!e,this.port?.setLabelsVisible(this.#n)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,s=!1){this.port?.viewAxis(e,s)}};function Rp(t){let e=(s,r)=>{for(let n of s)Object.defineProperty(t,n,{configurable:!0,writable:!0,value(...a){return r(this)[n](...a)}})};e(Ik,s=>s.activeMode),e(_k,s=>s.modes.board),e(Rk,s=>s.modes.system)}var tl=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),pt=256,zs=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function Cp(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function on(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(Cp),[...t]}let e=tl[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function or(t,e=pt){let s=on(t).map(Cp),r=new Float32Array(e*4);for(let n=0;n<e;n++){let a=n/(e-1)*(s.length-1),i=Math.min(s.length-2,Math.floor(a)),o=a-i;for(let c=0;c<3;c++)r[n*4+c]=s[i][c]*(1-o)+s[i+1][c]*o;r[n*4+3]=1}return r}function sl(t={},e=zs){let s={...e,...t||{}};on(s.fieldColormap),on(s.arrowColormap);let r=(n,a)=>{if(!(Number(s[n])>0&&Number(s[n])<=a))throw new RangeError(`${n} must be in (0, ${a}]`);s[n]=Number(s[n])};if(r("arrowDensity",400),r("arrowWidth",.5),r("arrowMinLength",1),!Array.isArray(s.arrowOutline)||s.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return s}var cr=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Np.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Q.analyticpack_barrelRecords(this.__wbg_ptr);return hn.__wrap(e)}bindingJson(e){let s,r;try{let i=Q.analyticpack_bindingJson(this.__wbg_ptr,e);var n=i[0],a=i[1];if(i[3])throw n=0,a=0,yi(i[2]);return s=n,r=a,bn(n,a)}finally{Q.__wbindgen_free(s,r,1)}}headerJson(){let e,s;try{let a=Q.analyticpack_headerJson(this.__wbg_ptr);var r=a[0],n=a[1];if(a[3])throw r=0,n=0,yi(a[2]);return e=r,s=n,bn(r,n)}finally{Q.__wbindgen_free(e,s,1)}}lowerSlice(e,s){let r=Pk(e,Q.__wbindgen_malloc,Q.__wbindgen_realloc),n=gn,a=Q.analyticpack_lowerSlice(this.__wbg_ptr,r,n,s);if(a[2])throw yi(a[1]);return pn.__wrap(a[0])}constructor(e){let s=Ok(e,Q.__wbindgen_malloc),r=gn,n=Q.analyticpack_new(s,r);if(n[2])throw yi(n[1]);return this.__wbg_ptr=n[0],Np.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let s=Q.analyticpack_operationNetIndices(this.__wbg_ptr,e);var r=Tt(s[0],s[1]).slice();return Q.__wbindgen_free(s[0],s[1]*4,4),r}};Symbol.dispose&&(cr.prototype[Symbol.dispose]=cr.prototype.free);var hn=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,Bp.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Bp.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_barrelrecords_free(e,0)}floats(){let e=Q.barrelrecords_floats(this.__wbg_ptr);var s=wi(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}skipped(){return Q.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Q.barrelrecords_words(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}};Symbol.dispose&&(hn.prototype[Symbol.dispose]=hn.prototype.free);var pn=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,Op.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Op.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Q.loweredslicerecords_batches(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}contourEdgeOperations(){let e=Q.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}contourEdges(){let e=Q.loweredslicerecords_contourEdges(this.__wbg_ptr);var s=wi(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}covers(){let e=Q.loweredslicerecords_covers(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}cutIndices(){let e=Q.loweredslicerecords_cutIndices(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}edgeCuts(){let e=Q.loweredslicerecords_edgeCuts(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}fanVertices(){let e=Q.loweredslicerecords_fanVertices(this.__wbg_ptr);var s=wi(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}outlineEdges(){let e=Q.loweredslicerecords_outlineEdges(this.__wbg_ptr);var s=wi(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}outlineShapes(){let e=Q.loweredslicerecords_outlineShapes(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}shapeCuts(){let e=Q.loweredslicerecords_shapeCuts(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}shapes(){let e=Q.loweredslicerecords_shapes(this.__wbg_ptr);var s=Tt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}statsJson(){let e,s;try{let r=Q.loweredslicerecords_statsJson(this.__wbg_ptr);return e=r[0],s=r[1],bn(r[0],r[1])}finally{Q.__wbindgen_free(e,s,1)}}subtractShapes(){return Q.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(pn.prototype[Symbol.dispose]=pn.prototype.free);function Ck(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,s){throw new Error(bn(e,s))},__wbindgen_cast_0000000000000001:function(e,s){return bn(e,s)},__wbindgen_init_externref_table:function(){let e=Q.__wbindgen_externrefs,s=e.grow(4);e.set(0,void 0),e.set(s+0,void 0),e.set(s+1,null),e.set(s+2,!0),e.set(s+3,!1)}}}}var Np=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_analyticpack_free(t,1)),Bp=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_barrelrecords_free(t,1)),Op=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_loweredslicerecords_free(t,1));function wi(t,e){return t=t>>>0,Nk().subarray(t/4,t/4+e)}function Tt(t,e){return t=t>>>0,Bk().subarray(t/4,t/4+e)}var cn=null;function Nk(){return(cn===null||cn.byteLength===0)&&(cn=new Float32Array(Q.memory.buffer)),cn}function bn(t,e){return Lk(t>>>0,e)}var ln=null;function Bk(){return(ln===null||ln.byteLength===0)&&(ln=new Uint32Array(Q.memory.buffer)),ln}var dn=null;function un(){return(dn===null||dn.byteLength===0)&&(dn=new Uint8Array(Q.memory.buffer)),dn}function Ok(t,e){let s=e(t.length*1,1)>>>0;return un().set(t,s/1),gn=t.length,s}function Pk(t,e,s){if(s===void 0){let o=fn.encode(t),c=e(o.length,1)>>>0;return un().subarray(c,c+o.length).set(o),gn=o.length,c}let r=t.length,n=e(r,1)>>>0,a=un(),i=0;for(;i<r;i++){let o=t.charCodeAt(i);if(o>127)break;a[n+i]=o}if(i!==r){i!==0&&(t=t.slice(i)),n=s(n,r,r=i+t.length*3,1)>>>0;let o=un().subarray(n+i,n+r),c=fn.encodeInto(t,o);i+=c.written,n=s(n,r,i,1)>>>0}return gn=i,n}function yi(t){let e=Q.__wbindgen_externrefs.get(t);return Q.__externref_table_dealloc(t),e}var vi=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});vi.decode();var Fk=2146435072,rl=0;function Lk(t,e){return rl+=e,rl>=Fk&&(vi=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),vi.decode(),rl=e),vi.decode(un().subarray(t,t+e))}var fn=new TextEncoder;"encodeInto"in fn||(fn.encodeInto=function(t,e){let s=fn.encode(t);return e.set(s),{read:t.length,written:s.length}});var gn=0,jk,Uk,Q;function Dk(t,e){return Uk=t,Q=t.exports,jk=e,cn=null,ln=null,dn=null,Q.__wbindgen_start(),Q}async function zk(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(n){if(s(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",n);else throw n}let r=await t.arrayBuffer();return await WebAssembly.instantiate(r,e)}else{let r=await WebAssembly.instantiate(t,e);return r instanceof WebAssembly.Instance?{instance:r,module:t}:r}function s(r){switch(r){case"basic":case"cors":case"default":return!0}return!1}}async function Pp(t){if(Q!==void 0)return Q;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=Ck();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:s,module:r}=await zk(await t,e);return Dk(s,r)}var Fp={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var Lp="prism-kicad-analytic.wasm",Kk=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),lr=1e3,nl=null;function mn(){return String(Fp.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function zp(){let t=mn();try{return new URL(`${Lp}?v=${t}`,import.meta.url)}catch{return`/${Lp}?v=${t}`}}function Vk(t=zp()){return nl??=Pp({module_or_path:t}).catch(e=>{throw nl=null,e}),nl}function Hk(t,e,s=lr){let r=t.lowerSlice(e,s);try{return{shapes:new Uint32Array(r.shapes()),subtractShapes:r.subtractShapes(),fanVertices:new Float32Array(r.fanVertices()),covers:new Uint32Array(r.covers()),batches:new Uint32Array(r.batches()),contourEdges:new Float32Array(r.contourEdges()),contourEdgeOperations:new Uint32Array(r.contourEdgeOperations()),shapeCuts:new Uint32Array(r.shapeCuts()),edgeCuts:new Uint32Array(r.edgeCuts()),cutIndices:new Uint32Array(r.cutIndices()),outlineEdges:new Float32Array(r.outlineEdges()),outlineShapes:new Uint32Array(r.outlineShapes()),stats:JSON.parse(r.statsJson())}}finally{r.free()}}function Mi(){return String(zp())}async function Gs(t,{wasm:e}={}){await Vk(e);let s=new cr(t instanceof Uint8Array?t:new Uint8Array(t)),r=JSON.parse(s.headerJson());if(!Kk.includes(r.schema))throw new Error(`unsupported materialization schema ${r.schema}`);return{header:r,lowerSlice(n,a=lr){return Hk(s,n,a)},barrels(){let n=s.barrelRecords();try{return{floats:new Float32Array(n.floats()),words:new Uint32Array(n.words()),skipped:n.skipped()}}finally{n.free()}},binding(n){return JSON.parse(s.bindingJson(n))},netIndices(){return new Uint32Array(s.operationNetIndices(dr(r)))},free(){s.free()}}}function dr(t){return(t.chunks||[]).reduce((e,s)=>e+Number(s.operation_count||0),0)}function qk(t,e){let s=null;for(let r of t.chunks||[]){if(r.slice_key!==e)continue;let n=r.bounds,a=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(i=>i/1e6);s=s?[Math.min(s[0],a[0]),Math.min(s[1],a[1]),Math.max(s[2],a[2]),Math.max(s[3],a[3])]:a}return s}var Wk={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},Gp=1e-6,Kp=2e-6,jp=1e-7,Up={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function Xk(t){let e=String(t||"").trim(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(s?[0,2,4].map(n=>parseInt(s[1].slice(n,n+2),16)):Up[e.toLowerCase()]||Up["fr4 natural"]).map(n=>n/255),1]}function Vp(t,e,s=0){let r=new Map((e||[]).map(d=>[String(d.name),d])),n=[...t.stack?.slices||[]].sort((d,g)=>d.order-g.order),a=n.filter(d=>d.role==="conductor"),i=d=>Number(r.get(String(d?.kicad_layer||""))?.id||0),o=i(a[0]),c=i(a[a.length-1]),l=[],f=[];for(let d of n){let g=Wk[d.role],p=r.get(String(d.kicad_layer||"")),m=qk(t,d.key);if(!g||!p||!m){g&&f.push(d.key);continue}let w=Number(p.z_mm||0)/1e3+s,v=(Number(p.thickness_mm)||Number(d.thickness_nm||0)/1e6)/2e3,x=d.side==="back"||g!=="dielectric"&&g!=="copper"&&w<s,E={key:d.key,role:g,layerId:Number(p.id),side:d.side||null,bounds:m};if(g==="dielectric"){E.color=Xk(p.color);let S=[...a].reverse().find(I=>I.order<d.order),T=a.find(I=>I.order>d.order),R=[i(S)||i(T),i(T)||i(S)],_={zTop:w+v,zBottom:w-v};l.push({...E,..._,face:"top",z:w+v-jp,faceDown:!1,outer:!1,offsetLayers:R}),l.push({...E,..._,face:"bottom",z:w-v+jp,faceDown:!0,outer:!1,offsetLayers:R})}else if(g==="copper"){let S=a.indexOf(d),T=S===a.length-1&&a.length>1,R=S===0||T,_={...E,bottom:T,outer:R,zTop:w+v,zBottom:w-v,offsetLayers:[Number(p.id),Number(p.id)]};l.push({..._,face:"top",z:w+v,faceDown:!1,mark:R&&!T,walls:!T}),l.push({..._,face:"bottom",z:w-v,faceDown:!0,mark:T,walls:T})}else{let S=g==="silk"?Kp:g==="paste"?Gp:0,T=x?c:o;l.push({...E,z:x?w-v-S:w+v+S,faceDown:x,outer:!1,thickness:v*2,offsetLayers:[T,T]})}}$k(l);let u=l.filter(d=>d.role==="dielectric"),h=u.filter(d=>!d.faceDown).sort((d,g)=>g.z-d.z)[0],y=u.filter(d=>d.faceDown).sort((d,g)=>d.z-g.z)[0];for(let d of u)d.skin=d===h||d===y;let b={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((d,g)=>b[d.role]-b[g.role]),{planned:l,unmatched:f}}function cl(t){return t.role==="mask"||t.role==="silk"||t.role==="paste"?!0:t.role==="dielectric"?!!t.skin:!!t.outer}function $k(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let s=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!s)continue;let r=e.faceDown?-1:1,n=e.faceDown?s.zTop:s.zBottom,a=e.faceDown?s.zBottom:s.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=n+r*o):e.role==="silk"?e.zLow=n+r*(o+Kp):e.z=a+r*Gp}}function ll(t,e){let s=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let r=0;r<Math.min(e,t.length);r+=1)s[r]=Number(t[r]);else for(let[r,n]of Object.entries(t||{})){let a=Number(r);Number.isInteger(a)&&a>=0&&a<e&&(s[a]=Number(n))}return s}function ur(t){let e=1/0,s=-1/0;for(let r of t)Number.isFinite(r)&&(e=Math.min(e,r),s=Math.max(s,r));return Number.isFinite(e)?[e,s]:[0,1]}function ki(t){let e=new Map,s=1e3;for(let r of t.slices||[]){if(!(r.nx>0&&r.ny>0)||r.values.length!==r.nx*r.ny)throw new Error(`grid field slice ${r.slice_key} has ${r.values.length} values for ${r.nx} x ${r.ny} cells`);e.set(r.slice_key,{originMm:[(t.origin_x_m+r.ix0*t.dx_m)*s,(t.origin_y_m+r.iy0*t.dy_m)*s],pitchMm:[t.dx_m*s,t.dy_m*s],width:r.nx,height:r.ny,values:r.values})}return e}function Hp(t){let e=new Map;for(let r of t||[])e.has(r.slice_key)||e.set(r.slice_key,[]),e.get(r.slice_key).push(r);let s=new Map;for(let[r,n]of e){let a=Number(n[0].pitch_nm);if(!(a>0)||n.some(h=>Number(h.pitch_nm)!==a))throw new Error(`field tiles of ${r} must share one positive pitch`);let i=Math.min(...n.map(h=>h.origin_nm[0])),o=Math.min(...n.map(h=>h.origin_nm[1])),c=(h,y)=>{let b=(h-y)/a;if(!Number.isInteger(b))throw new Error(`field tile of ${r} is off its pitch grid`);return b},l=Math.max(...n.map(h=>c(h.origin_nm[0],i)+h.width)),f=Math.max(...n.map(h=>c(h.origin_nm[1],o)+h.height)),u=new Float32Array(l*f).fill(Number.NaN);for(let h of n){let y=c(h.origin_nm[0],i),b=c(h.origin_nm[1],o);for(let d=0;d<h.height;d+=1)u.set(h.values.subarray?h.values.subarray(d*h.width,(d+1)*h.width):h.values.slice(d*h.width,(d+1)*h.width),(b+d)*l+y)}s.set(r,{originMm:[i/1e6,o/1e6],pitchMm:a/1e6,width:l,height:f,values:u})}return s}var al=8,xi=8,Dp=4294967295,Yk=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),il=16;function Jk(t,e,s){let r=null;for(let n=0;t&&n+3<t.length;n+=4){let a=[t[n],t[n+1]],i=[t[n+2],t[n+3]],o=[i[0]-a[0],i[1]-a[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-a[0])*o[0]+(e[1]-a[1])*o[1])/c)),f=Math.hypot(e[0]-a[0]-l*o[0],e[1]-a[1]-l*o[1]);if(f>s||r&&f>=r.distance)continue;let u=Math.sqrt(c),h=[o[1]/u,o[0]/u];r={distance:f,normal:h,offset:(h[0]*a[0]-h[1]*a[1])/1e3}}return r&&{normal:r.normal,offset:r.offset}}function qp(t,e,s,r=null){let n=(t.stack?.slices||[]).filter(y=>y.role==="conductor").sort((y,b)=>y.order-b.order),a=new Map((s||[]).filter(y=>y.role===void 0||y.role==="copper").map(y=>[y.key,y])),i=y=>{let b=a.get(y.key);if(!b)return null;if(b.zTop!==void 0)return{top:b.zTop,bottom:b.zBottom,layerId:b.layerId};let d=Number(y.thickness_nm||0)/1e9;return b.bottom?{top:b.z+d,bottom:b.z,layerId:b.layerId}:{top:b.z,bottom:b.z-d,layerId:b.layerId}},o=Math.floor(e.floats.length/al),c=new ArrayBuffer(o*il*4),l=new Float32Array(c),f=new Uint32Array(c),u=0,h=e.skipped||0;for(let y=0;y<o;y+=1){let b=e.floats.subarray(y*al,(y+1)*al),d=e.words.subarray(y*xi,(y+1)*xi),[g,p]=[Math.min(d[1],d[2]),Math.max(d[1],d[2])],m=n.filter(S=>S.order>=g&&S.order<=p&&(d[3]===Dp||S.order>d[3])&&(d[4]===Dp||S.order<d[4])),w=m.length?i(m[0]):null,v=m.length?i(m[m.length-1]):null;if(!w||!v){h+=1;continue}let x=u*il;l.set([b[0]/1e3,-b[1]/1e3,b[2]/1e3,-b[3],b[4]/1e3,b[5]/1e3,w.top,v.bottom],x),f.set([d[0],w.layerId,v.layerId,d[5]],x+8);let E=d[5]&Yk.castellated?Jk(r,[b[0],b[1]],b[4]+b[2]):null;l.set(E?[E.normal[0],E.normal[1],E.offset,0]:[0,0,1,0],x+12),u+=1}return{data:c.slice(0,u*il*4),count:u,skipped:h}}var ol=12,Qk=0,Zk=1;function dl(t,e,s,r=0){let n=(s||[]).filter(d=>d.role==="soldermask").map(d=>Number(d.z_mm)/1e3+r+Math.sign(Number(d.z_mm))*Number(d.thickness_mm||0)/2e3),a=n.length?Math.max(...n):null,i=n.length?Math.min(...n):null,o=t.filter(d=>d.role==="dielectric"&&d.face==="top"),c=o.find(d=>e.get(d.key)?.contourEdges?.length),l=c?e.get(c.key).contourEdges:null,f=[],u=(d,g,p,m,w,v)=>{let x=e.get(d.key)?.contourEdges||l;if(x?.length)for(let E=0;E+3<x.length;E+=4)f.push([x[E],x[E+1],x[E+2],x[E+3],g,p,m,w,v])};for(let d of o)u(d,d.zTop,d.zBottom,d.offsetLayers[0],d.offsetLayers[1],Qk);for(let d of t.filter(g=>g.role==="copper"&&g.face==="top")){let g=E=>Math.min(Math.abs(E.zBottom-d.zTop),Math.abs(E.zTop-d.zBottom)),p=[...o].sort((E,S)=>g(E)-g(S))[0];if(!p)continue;let m=d.outer&&!d.bottom,w=d.outer&&d.bottom,v=m&&a!=null?Math.max(a,d.zTop):d.zTop,x=w&&i!=null?Math.min(i,d.zBottom):d.zBottom;u(p,v,x,d.layerId,d.layerId,Zk)}let h=new ArrayBuffer(f.length*ol*4),y=new Float32Array(h),b=new Uint32Array(h);return f.forEach(([d,g,p,m,w,v,x,E,S],T)=>{y.set([d/1e3,-g/1e3,p/1e3,-m/1e3,w,v,0,0],T*ol),b.set([x,E,S,0],T*ol+8)}),{data:h,count:f.length}}function Wp(t,e){let s=new Map;for(let o of e||[])for(let c of o?.aliases||[])s.has(String(c))||s.set(String(c),Number(o.id));for(let o of e||[])o?.name&&s.set(String(o.name),Number(o.id));let r=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(r.length+1);r.forEach((f,u)=>{o[u+1]=s.get(f.name??f.key)||s.get(f.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let f=0;f<c.length;f+=1)l[f]=o[c[f]];return l}let n=new Map(r.map(o=>[o.key,o.name])),a=dr(t.header),i=new Uint32Array(a);for(let o=0;o<a;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=s.get(n.get(c)??c)||0)}return i}var Xp={Uint8Array,Uint32Array,Float32Array},yn=".board",Ks=".clip",eS=".tier0";function $p(t,e,s){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:s}}function Si(t,e,s,r){return`analytic-lowered-a2/${t}/${e}/${s}/${r}`}function tS(t){let e=[],s=[];for(let[f,u]of Object.entries(t)){if(!ArrayBuffer.isView(u))continue;let h=u.constructor.name;if(!Xp[h])throw new TypeError(`cannot cache a ${h} (${f})`);e.push({name:f,kind:h,length:u.length}),s.push(new Uint8Array(u.buffer,u.byteOffset,u.byteLength))}let r=Object.fromEntries(Object.entries(t).filter(([,f])=>!ArrayBuffer.isView(f))),n=new TextEncoder().encode(JSON.stringify({fields:e,rest:r})),a=Math.ceil(n.length/4)*4,i=8+a+s.reduce((f,u)=>f+Math.ceil(u.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,n.length,!0),o.set(n,8);let l=8+a;for(let f of s)o.set(f,l),l+=Math.ceil(f.length/4)*4;return o}function Vs(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let s=new DataView(e.buffer,e.byteOffset,e.byteLength);if(s.getUint32(0,!0)!==1280527440)return null;let r=s.getUint32(4,!0),n;try{n=JSON.parse(new TextDecoder().decode(e.subarray(8,8+r)))}catch{return null}let a={...n.rest},i=8+Math.ceil(r/4)*4;for(let{name:o,kind:c,length:l}of n.fields){let f=Xp[c];if(!f)return null;let u=l*f.BYTES_PER_ELEMENT;if(i+u>e.length||(e.byteOffset+i)%f.BYTES_PER_ELEMENT)return null;a[o]=new f(e.buffer,e.byteOffset+i,l),i+=Math.ceil(u/4)*4}return a}async function ys(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n){let a=new Map;return!t?.read||!e||await Promise.all(n.map(async i=>{try{let o=await t.read(Si(e,s,r,i)),c=o?Vs(o):null;c&&a.set(i,c)}catch{}})),a}function ws(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n){return!t?.write||!e?Promise.resolve():Promise.all([...n].map(([a,i])=>t.write(Si(e,s,r,a),i instanceof Uint8Array?i:tS(i)).catch(()=>{}))).then(()=>{})}function Yp(t,e,s){return`analytic-lowered-a2/${t}/${e}/${s}/.complete`}function Jp(t,e,s){return`analytic-lowered-a2/${t}/${e}/${s}/${eS}`}async function Qp(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(Jp(e,s,r))}catch{return!1}}async function Zp(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(Jp(e,s,r),new Uint8Array([1])).catch(()=>{}))}async function eb(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(Yp(e,s,r))}catch{return!1}}async function tb(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(Yp(e,s,r),new Uint8Array([1])).catch(()=>{}))}var sS="prism-semantic-viewer-lower.js",sb=3,rS=4,nS=15e3;function rb(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${sS}${e?`?v=${e}`:""}`,t)}catch{return null}}function nb(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(sb,Math.max(1,e-1),t))}function ab(t,e,s){let r=Array.from({length:Math.max(1,s)},()=>({keys:[],load:0})),n=new Map(t.map((i,o)=>[i,o])),a=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||n.get(i)-n.get(o));for(let i of a){let o=r.reduce((c,l)=>l.load<c.load?l:c,r[0]);o.keys.push(i),o.load+=e.get(i)||1}return r.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>n.get(o)-n.get(c)))}function ib(t){let e=new Map;for(let s of t?.chunks||[])e.set(s.slice_key,(e.get(s.slice_key)||0)+Number(s.operation_count||0));return e}var ul=new Map;function xn(t){if(!ul.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);ul.set(t,e)}return ul.get(t)}var fl=class t{static start(e,s,r=nb(sb)){let n=rb();if(!n||typeof s!="string")return null;let a=[],i=xn(s);for(let o=0;o<r;o+=1){let c;try{c=new Worker(n,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:u})=>{let h=l.pending.get(u.id);l.pending.delete(u.id),h?.(u)},c.onerror=u=>{u.preventDefault?.(),vn(l,"worker failed")},l.opened=new Promise(u=>l.pending.set(0,h=>u(h.error?null:h.header)));let f=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(u=>c.postMessage({type:"open",bytes:f.buffer,wasmUrl:s,wasmModule:u},[f.buffer])),a.push(l)}return a.length?new t(a):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let s=await e.opened;if(s&&e.alive)return s}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,s={},r=[],n=null){let a=n||await this.host();if(!a)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;a.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),a.worker.postMessage({type:e,id:c,...s},r)})}async steps(e,s=null,r=[]){let n=[];for(let o of this.members)await o.opened&&o.alive&&n.push(o);let a=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!n.length)return null;let f={key:r[l],store:s?.identity??null,copper:a(o,i),mask:a(c,["shapes","subtractShapes"])},u=n[l%n.length];return s&&s.writes.push(this.stored(u,this.nextId,s)),this.ask("step",f,[],u).then(h=>h.step,()=>null)}))}stored(e,s,r){return new Promise(n=>e.pending.set(-s,a=>{for(let[i,o]of a.stored||[])r.adopt(i,o);n()}))}async release(){let e=await this.host();for(let s of this.members)s!==e&&vn(s,"worker released");this.members=e?[e]:[]}async lower(e,s,r=new Map,n=null,a=null){if(!e.length)return new Map;let i=await Promise.all(this.members.map(u=>u.opened)),o=this.members.filter((u,h)=>i[h]&&u.alive);if(!o.length)return null;let c=ab(e,r,o.length),l=await Promise.all(c.map((u,h)=>new Promise(y=>{let b=o[h],d=this.nextId++;n&&n.writes.push(this.stored(b,d,n)),b.pending.set(d,p=>y(p.error?null:new Map(Object.entries(p.lowered))));let g=a?u.filter(p=>a.has(p)):void 0;b.worker.postMessage({type:"lower",id:d,keys:u,toleranceNm:s,store:n?.identity??null,...g?{edgeKeys:g}:{}})})));if(l.every(u=>u===null))return null;let f=new Map;for(let u of l)for(let[h,y]of u||[])f.set(h,y);return f}close(){for(let e of this.members)vn(e,"worker closed");this.members=[]}};function vn(t,e){t.alive=!1,t.worker.terminate();let s=[...t.pending.values()];t.pending.clear();for(let r of s)r({error:e})}async function hl(t,e,s,r,{weights:n=new Map,workers:a,edgeKeys:i=null}={}){if(!e.length)return new Map;let o=fl.start(t,r,a??nb(e.length));if(!o)return null;try{return await o.lower(e,s,n,null,i)}finally{o.close()}}function ob(t,e){let s=null,r=null,n=()=>r?Promise.resolve(r):(s||(s=Promise.resolve(e()).then(a=>(r=a,a)).finally(()=>{s=null})),s);return{header:t.header,hosted:!0,lazy:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(a){return(await n()).binding(a)},free(){r?.free?.(),r=null}}}var wn=null,aS=6,Mn=class t{static shared(e=Math.max(1,Math.min(rS,(globalThis.navigator?.hardwareConcurrency||4)-1))){if(wn&&!wn.closed)return wn;let s=rb();return s?(wn=new t(s,e),wn):null}constructor(e,s){this.url=e,this.maxWorkers=s,this.members=[],this.nextId=1,this.closed=!1,this.retireTimer=null,this.inFlight=0}ensureWorkers(e,s){let r=Math.min(this.maxWorkers,Math.max(1,e)),n=xn(s);for(;this.members.length<r;){let a;try{a=new Worker(this.url,{type:"module",name:`analytic-global-${this.members.length}`})}catch{break}let i={worker:a,pending:new Map,alive:!0,openPacks:new Map,highQueue:[],normalQueue:[],running:!1,depth:0};a.onmessage=({data:o})=>{let c=i.pending.get(o.id);i.pending.delete(o.id),c?.(o)},a.onerror=o=>{o.preventDefault?.(),vn(i,"worker failed"),this.members=this.members.filter(c=>c!==i)},this.members.push(i)}return this.members.filter(a=>a.alive)}bumpIdle(){this.retireTimer&&clearTimeout(this.retireTimer),!(this.inFlight>0||!this.members.length)&&(this.retireTimer=setTimeout(()=>{this.inFlight===0&&this.retire()},nS))}runOn(e,s,{highPriority:r=!1}={}){return e.depth+=1,new Promise((n,a)=>{let i={fn:s,resolve:n,reject:a};r?e.highQueue.push(i):e.normalQueue.push(i),this._drain(e)})}_drain(e){if(e.running)return;let s=e.highQueue.shift()||e.normalQueue.shift();s&&(e.running=!0,Promise.resolve().then(s.fn).then(r=>s.resolve(r),r=>s.reject(r)).finally(()=>{e.depth=Math.max(0,e.depth-1),e.running=!1,this._drain(e)}))}pickMember(e,s=null){if(s){let r=e.filter(n=>n.openPacks.has(s));if(r.length)return r.reduce((n,a)=>a.depth<n.depth?a:n,r[0])}return e.reduce((r,n)=>n.depth<r.depth?n:r,e[0])}async ensureOpen(e,s,r,n){let a=s||"default",i=e.openPacks.get(a);if(i&&e.alive){e.openPacks.delete(a),e.openPacks.set(a,i);let u=await i;if(u)return u;e.openPacks.delete(a)}if(!r)throw new Error("pack bytes missing for global worker");let o=await xn(n),c=(r instanceof Uint8Array?r:new Uint8Array(r)).slice(),l=new Promise(u=>{e.pending.set(0,h=>u(h.error?null:h.header)),e.worker.postMessage({type:"open",packKey:a,bytes:c.buffer,wasmUrl:n,wasmModule:o},[c.buffer])});for(e.openPacks.set(a,l);e.openPacks.size>aS;){let u=e.openPacks.keys().next().value;e.openPacks.delete(u)}let f=await l;return f||e.openPacks.delete(a),f}async header(e,s,r){let n=this.ensureWorkers(this.maxWorkers,r);if(!n.length)return null;let a=this.pickMember(n,e);this.inFlight+=1;try{return await this.runOn(a,()=>this.ensureOpen(a,e,s,r),{highPriority:!0})}finally{this.inFlight-=1,this.bumpIdle()}}async ask(e,s,r,n,a={},i=[]){let o=n==="clip"||n==="step",c=this.ensureWorkers(o?this.maxWorkers:1,r);if(!c.length)throw new Error("no global lowering worker available");let l=o?this.pickMember(c,null):this.pickMember(c,e),f=e||"default",u=n==="binding"||n==="barrels"||n==="netIndices";this.inFlight+=1;try{return await this.runOn(l,async()=>{for(let h=0;h<2;h+=1){if(!o&&!await this.ensureOpen(l,f,s,r))throw new Error("could not open pack in global worker");try{return await new Promise((y,b)=>{let d=this.nextId++;l.pending.set(d,g=>g.error?b(new Error(g.error)):y(g)),l.worker.postMessage({type:n,id:d,...o?{}:{packKey:f},...a},i)})}catch(y){if(!o&&h===0&&s&&y?.message==="no pack is open"){l.openPacks.delete(f);continue}throw y}}throw new Error("no pack is open")},{highPriority:u})}finally{this.inFlight-=1,this.bumpIdle()}}async lower(e,s,r,n,a,i=new Map,o=null,c=null){if(!n.length)return new Map;let l=this.ensureWorkers(Math.min(this.maxWorkers,n.length),r);if(!l.length)return null;let f=e||"default",u=l.find(b=>b.openPacks.has(f)),h=u&&l.some(b=>b!==u&&b.depth>0)?[u]:l,y=ab(n,i,h.length);this.inFlight+=1;try{let b=await Promise.all(y.map((g,p)=>{let m=h[p%h.length];return this.runOn(m,async()=>{for(let w=0;w<2;w+=1){if(!await this.ensureOpen(m,f,s,r)||!m.alive)return null;let x=await new Promise(E=>{let S=this.nextId++;o&&o.writes.push(new Promise(R=>m.pending.set(-S,_=>{for(let[I,N]of _.stored||[])o.adopt(I,N);R()}))),m.pending.set(S,R=>E(R));let T=c?g.filter(R=>c.has(R)):void 0;m.worker.postMessage({type:"lower",id:S,packKey:f,keys:g,toleranceNm:a,store:o?.identity??null,...T?{edgeKeys:T}:{}})});if(!x.error)return new Map(Object.entries(x.lowered));if(w===0&&s&&x.error==="no pack is open"){m.openPacks.delete(f);continue}return null}return null})}));if(b.every(g=>g===null))return null;let d=new Map;for(let g of b)for(let[p,m]of g||[])d.set(p,m);return d}finally{this.inFlight-=1,this.bumpIdle()}}retire(){this.retireTimer&&clearTimeout(this.retireTimer),this.retireTimer=null;for(let e of this.members)vn(e,"worker retired");this.members=[]}};function pl(t,e,s,r,n){let a=dr(r);return{header:r,hosted:!0,async barrels(){return(await t.ask(e,s,n,"barrels")).barrels},async netIndices(){return(await t.ask(e,s,n,"netIndices",{count:a})).indices},async binding(i){return(await t.ask(e,s,n,"binding",{index:i})).binding},free(){}}}var Ei=class{constructor(){this.entries=new Map}take(e,s){let r=this.entries.get(e);return r||(r={uploaded:s(),users:0},this.entries.set(e,r)),r.users+=1,r.uploaded}release(e){let s=this.entries.get(e);if(s&&(s.users-=1,!s.users)){this.entries.delete(e);for(let r of cb(s.uploaded))r.destroy()}}bytes(e){let s=this.entries.get(e);return s?cb(s.uploaded).reduce((r,n)=>r+n.size,0)/s.users:0}},cb=({shapes:t,covers:e,fans:s,edges:r,cuts:n})=>[t,e,s,r,n].filter(Boolean);function Ai(t,e={holds:0}){e.holds+=1;let s=!1;return{...t,again:()=>Ai(t,e),free(){s||(s=!0,e.holds-=1,e.holds||t.free())}}}var qe=8,Ce=qe*qe,It=512,bl=1536,fr=512,Ti=15e-5,Ii=1e-5,_i=1e-4;function kn(t,e,s,r){if(r<It)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let S=0;S<r;S+=1){let T=(s+S)*7,R=n[T],_=n[T+1],I=n[T+2],N=n[T+3];R<a&&(a=R),I<a&&(a=I),R>o&&(o=R),I>o&&(o=I),_<i&&(i=_),N<i&&(i=N),_>c&&(c=_),N>c&&(c=N)}let l=o-a,f=c-i;if(!(l>1e-6)||!(f>1e-6))return null;let u=qe/l,h=qe/f,y=new Uint32Array(Ce),b=new Uint8Array(r);for(let S=0;S<r;S+=1){let T=(s+S)*7,R=.5*(n[T]+n[T+2]),_=.5*(n[T+1]+n[T+3]),I=Math.min(qe-1,Math.max(0,(R-a)*u|0)),C=Math.min(qe-1,Math.max(0,(_-i)*h|0))*qe+I;b[S]=C,y[C]+=1}let d=new Uint32Array(Ce),g=s;for(let S=0;S<Ce;S+=1)d[S]=g,g+=y[S];let p=new Uint32Array(d),m=new Float32Array(Ce).fill(1/0),w=new Float32Array(Ce).fill(1/0),v=new Float32Array(Ce).fill(-1/0),x=new Float32Array(Ce).fill(-1/0);for(let S=0;S<r;S+=1){let T=b[S],R=(s+S)*7,_=p[T]*7;p[T]+=1;for(let P=0;P<7;P+=1)e[_+P]=t[R+P];let I=n[R],N=n[R+1],C=n[R+2],B=n[R+3];I<m[T]&&(m[T]=I),C<m[T]&&(m[T]=C),I>v[T]&&(v[T]=I),C>v[T]&&(v[T]=C),N<w[T]&&(w[T]=N),B<w[T]&&(w[T]=B),N>x[T]&&(x[T]=N),B>x[T]&&(x[T]=B)}let E=[];for(let S=0;S<Ce;S+=1)y[S]&&E.push({first:d[S],count:y[S],x0:m[S]*.001-Ti,y0:-x[S]*.001-Ti,x1:v[S]*.001+Ti,y1:-w[S]*.001+Ti});return E}function ub(t,e,s,r){if(r<bl||r%3!==0)return null;let n=r/3,a=1/0,i=1/0,o=-1/0,c=-1/0,l=s*2,f=l+r*2;for(let _=l;_<f;_+=2){let I=t[_],N=t[_+1];I<a&&(a=I),I>o&&(o=I),N<i&&(i=N),N>c&&(c=N)}let u=o-a,h=c-i;if(!(u>1e-6)||!(h>1e-6))return null;let y=qe/u,b=qe/h,d=new Uint32Array(Ce),g=new Uint8Array(n),p=1/3;for(let _=0;_<n;_+=1){let I=l+_*6,N=(t[I]+t[I+2]+t[I+4])*p,C=(t[I+1]+t[I+3]+t[I+5])*p,B=Math.min(qe-1,Math.max(0,(N-a)*y|0)),F=Math.min(qe-1,Math.max(0,(C-i)*b|0))*qe+B;g[_]=F,d[F]+=1}let m=new Uint32Array(Ce),w=s;for(let _=0;_<Ce;_+=1)m[_]=w,w+=d[_]*3;let v=new Uint32Array(m),x=new Float32Array(Ce).fill(1/0),E=new Float32Array(Ce).fill(1/0),S=new Float32Array(Ce).fill(-1/0),T=new Float32Array(Ce).fill(-1/0);for(let _=0;_<n;_+=1){let I=g[_],N=l+_*6,C=v[I]*2;v[I]+=3;let B=t[N],P=t[N+1],F=t[N+2],H=t[N+3],$=t[N+4],j=t[N+5];e[C]=B,e[C+1]=P,e[C+2]=F,e[C+3]=H,e[C+4]=$,e[C+5]=j;let D=B<F?B:F;$<D&&(D=$);let re=B>F?B:F;$>re&&(re=$);let Y=P<H?P:H;j<Y&&(Y=j);let te=P>H?P:H;j>te&&(te=j),D<x[I]&&(x[I]=D),re>S[I]&&(S[I]=re),Y<E[I]&&(E[I]=Y),te>T[I]&&(T[I]=te)}let R=[];for(let _=0;_<Ce;_+=1)d[_]&&R.push({firstVertex:m[_],vertexCount:d[_]*3,x0:x[_]*.001-Ii,y0:-T[_]*.001-Ii,x1:S[_]*.001+Ii,y1:-E[_]*.001+Ii});return R}function gl(t,e,s,r,n=null){if(r<fr)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),f=1/0,u=1/0,h=-1/0,y=-1/0;for(let N=0;N<r;N+=1){let C=(s+N)*20,B=a[C+4],P=a[C+5],F=a[C+6],H=a[C+7],$=a[C+8],j=a[C+9],D=a[C+10],re=a[C+11],Y=a[C+12],te=a[C+13],W=B*D+P*re+$,ge=F*D+H*re+j,de=B*Y+P*re+$,le=F*Y+H*re+j,Z=B*D+P*te+$,O=F*D+H*te+j,U=B*Y+P*te+$,q=F*Y+H*te+j,se=W<de?W:de;Z<se&&(se=Z),U<se&&(se=U);let oe=W>de?W:de;Z>oe&&(oe=Z),U>oe&&(oe=U);let me=ge<le?ge:le;O<me&&(me=O),q<me&&(me=q);let Be=ge>le?ge:le;O>Be&&(Be=O),q>Be&&(Be=q),i[N]=se,o[N]=me,c[N]=oe,l[N]=Be,se<f&&(f=se),oe>h&&(h=oe),me<u&&(u=me),Be>y&&(y=Be)}let b=h-f,d=y-u;if(!(b>1e-6)||!(d>1e-6))return null;let g=qe/b,p=qe/d,m=new Uint32Array(Ce),w=new Uint8Array(r);for(let N=0;N<r;N+=1){let C=.5*(i[N]+c[N]),B=.5*(o[N]+l[N]),P=Math.min(qe-1,Math.max(0,(C-f)*g|0)),H=Math.min(qe-1,Math.max(0,(B-u)*p|0))*qe+P;w[N]=H,m[H]+=1}let v=new Uint32Array(Ce),x=s;for(let N=0;N<Ce;N+=1)v[N]=x,x+=m[N];let E=new Uint32Array(v),S=new Float32Array(Ce).fill(1/0),T=new Float32Array(Ce).fill(1/0),R=new Float32Array(Ce).fill(-1/0),_=new Float32Array(Ce).fill(-1/0);for(let N=0;N<r;N+=1){let C=w[N],B=E[C];E[C]+=1,n&&(n[N]=B-s);let P=(s+N)*20,F=B*20;for(let H=0;H<20;H+=1)e[F+H]=t[P+H];i[N]<S[C]&&(S[C]=i[N]),c[N]>R[C]&&(R[C]=c[N]),o[N]<T[C]&&(T[C]=o[N]),l[N]>_[C]&&(_[C]=l[N])}let I=[];for(let N=0;N<Ce;N+=1)m[N]&&I.push({first:v[N],count:m[N],x0:S[N]*.001-_i,y0:-_[N]*.001-_i,x1:R[N]*.001+_i,y1:-T[N]*.001+_i});return I}function fb({data:t,width:e,height:s}){let r=e+2,n=s+2,a=new Uint8Array(r*n);for(let i=0;i<s;i+=1){let o=i*e,c=i*r;for(let l=0;l<e;l+=1)t[o+l]&&(a[c+l]=a[c+l+1]=a[c+l+2]=1)}for(let i=a.length-1;i>=r;i-=1)a[i]|=a[i-r]|(i>=2*r?a[i-2*r]:0);return{data:a,width:r,height:n}}function lb(t,e){let s=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[r,n,a,i,o,c]=[s[4],s[5],s[6],s[7],s[8],s[9]],l=[1/0,1/0,-1/0,-1/0];for(let[f,u]of[[s[10],s[11]],[s[12],s[11]],[s[10],s[13]],[s[12],s[13]]]){let h=r*f+n*u+o,y=a*f+i*u+c;l[0]=Math.min(l[0],h),l[1]=Math.min(l[1],y),l[2]=Math.max(l[2],h),l[3]=Math.max(l[3],y)}return l}function hb(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=t.shapeCuts||new Uint32Array(0),n=t.edgeCuts||new Uint32Array(0),a=t.cutIndices||new Uint32Array(0),i=r.length,o=new Uint32Array(Math.max(1,i+a.length));for(let g=0;g<i;g+=2)o[g]=r[g]+i,o[g+1]=r[g+1];o.set(a,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),f=Math.min(e.length/4,s.length),u=new Uint32Array(Math.max(1,f+l.length)*7),h=new Uint32Array(e.buffer,e.byteOffset,e.length),y=0;for(let g=0;g<f;g+=1){if(s[g]&2147483648)continue;let p=y*7;u[p]=h[g*4],u[p+1]=h[g*4+1],u[p+2]=h[g*4+2],u[p+3]=h[g*4+3],u[p+4]=s[g],u[p+5]=(n[g*2]??0)+i,u[p+6]=n[g*2+1]??0,y+=1}let b=y,d=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let g=0;g<l.length;g+=1){let p=y*7;u[p]=d[g*4],u[p+1]=d[g*4+1],u[p+2]=d[g*4+2],u[p+3]=d[g*4+3],u[p+4]=(1073741824|l[g])>>>0,y+=1}return{edgeWords:u,cutWords:o,regionEdges:b,skirtEdges:y-b}}function pb(t){return t.edgeWords?t:Object.assign(t,hb(t))}function Ri(t,e,s=.05){let r=e.shapes.subarray(0,e.subtractShapes*20),n=t.shapes.length/20,a=new Uint32Array(t.shapes.length+r.length);a.set(t.shapes),a.set(r,t.shapes.length);let i=r.length/20,o=new Float64Array(i*4),[c,l,f,u]=[1/0,1/0,-1/0,-1/0];for(let C=0;C<i;C+=1){let B=lb(r,C);o.set(B,C*4),c=Math.min(c,B[0]),l=Math.min(l,B[1]),f=Math.max(f,B[2]),u=Math.max(u,B[3])}let[h,y]=[Math.floor(c),Math.floor(l)],b=i?Math.floor(f)-h+1:0,d=i?Math.floor(u)-y+1:0,g=(C,B,P)=>Math.min(P-1,Math.max(0,Math.floor(C)-B)),p=new Uint32Array(b*d+1),m=(C,B)=>{let[P,F]=[g(o[C*4],h,b),g(o[C*4+2],h,b)],[H,$]=[g(o[C*4+1],y,d),g(o[C*4+3],y,d)];for(let j=P;j<=F;j+=1)for(let D=H;D<=$;D+=1)B(j*d+D)};for(let C=0;C<i;C+=1)m(C,B=>{p[B+1]+=1});for(let C=0;C<b*d;C+=1)p[C+1]+=p[C];let w=new Uint32Array(p[b*d]),v=p.slice(0,b*d);for(let C=0;C<i;C+=1)m(C,B=>{w[v[B]++]=C});let x=[],E=[],S=new Uint32Array(i),T=0,R=(C,B,P,F)=>{let H=x.length;if(T+=1,i&&Math.floor(P)>=h&&Math.floor(C)<=h+b-1&&Math.floor(F)>=y&&Math.floor(B)<=y+d-1){let[$,j]=[g(C,h,b),g(P,h,b)],[D,re]=[g(B,y,d),g(F,y,d)];for(let Y=$;Y<=j;Y+=1)for(let te=D;te<=re;te+=1){let W=Y*d+te;for(let ge=p[W];ge<p[W+1];ge+=1){let de=w[ge];S[de]!==T&&(S[de]=T,o[de*4]<=P&&C<=o[de*4+2]&&o[de*4+1]<=F&&B<=o[de*4+3]&&x.push(n+de))}}}E.push(H,x.length-H)};for(let C=t.subtractShapes;C<n;C+=1){let B=lb(t.shapes,C);R(B[0]-s,B[1]-s,B[2]+s,B[3]+s)}let _=n-t.subtractShapes,I=t.contourEdges||new Float32Array(0);for(let C=0;C+3<I.length;C+=4)R(Math.min(I[C],I[C+2])-s,Math.min(I[C+1],I[C+3])-s,Math.max(I[C],I[C+2])+s,Math.max(I[C+1],I[C+3])+s);let N=hb({...t,shapeCuts:new Uint32Array(E.slice(0,_*2)),edgeCuts:new Uint32Array(E.slice(_*2)),cutIndices:new Uint32Array(x)});return{shapes:a,...N}}function bb(t,e,s=.05){let r=Ri(t,e,s),{edgeWords:n,cutWords:a,regionEdges:i,skirtEdges:o}=r,c=n,l=null,f=null;return(i>=It||o>=It)&&(c=new Uint32Array(n),i>=It&&(l=kn(n,c,0,i)),o>=It&&(f=kn(n,c,i,o))),{shapes:r.shapes,edgeWords:c,cutWords:a,regionEdges:i,skirtEdges:o,regionTiles:l,skirtTiles:f,edgesRemapped:!0}}function gb(t){let e=[];for(let s of t){if(s.role!=="mask"||s.zLow===void 0)continue;let r=t.find(n=>n.role==="copper"&&n.mark&&n.faceDown===s.faceDown);r&&e.push([s,r])}return e}function Tn(t,e){return`step:${t.key}:${e.key}`}function ml(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=[];for(let u=0;u<s.length&&u*4+3<e.length;u+=1)s[u]&2147483648||r.push(u);if(!r.length)return null;let[n,a]=[e[r[0]*4],e[r[0]*4+1]],i=new Float32Array(r.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(r.length*4),l=new Uint32Array(r.length);r.forEach((u,h)=>{let[y,b,d,g]=e.subarray(u*4,u*4+4);i.set([n,a,y,b,d,g],h*6),c.set([y,b,d,g],h*4),l[h]=s[u],o[0]=Math.min(o[0],y,d),o[1]=Math.min(o[1],b,g),o[2]=Math.max(o[2],y,d),o[3]=Math.max(o[3],b,g)});let f=new Uint32Array(6);return f[0]=s[r[0]],f.set(new Uint32Array(Float32Array.from(o).buffer),2),{shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:f,batches:new Uint32Array([0,0,r.length*3,0,1]),contourEdges:c,contourEdgeOperations:l}}var Fi={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function yl(t){let e=Float32Array.from(t);for(let s=0;s<e.length;s+=1)Number.isFinite(e[s])||(e[s]=3e38);return e}var Ni=2,iS=[.5,.55,.64],oS=.5,cS=.08,lS=5e-4,dS={mask:"soldermask",silk:"silkscreen",paste:"paste"};function xb(t,e){let s=dS[e.role];return!!(t?.size&&s)&&t.has(fS(s,e.faceDown?"back":"front"))}function uS(t,e){let s=e?.soldermask?.front;return!t.soldermask&&s?.length>=3&&(t.soldermask={color:s,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function fS(t,e){return`${t}:${e}`}var hS=128*1048576,xl=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,s){let r=e.values,n=this.entries.get(r);return n?this.entries.delete(r):n={texture:s(),bytes:e.width*e.height*4},n.used=this.generation,this.entries.set(r,n),n.texture}bytes(){let e=0;for(let s of this.entries.values())e+=s.bytes;return e}trim(){let e=this.bytes();for(let[s,r]of this.entries){if(e<=this.budget)break;r.used!==this.generation&&(r.texture.destroy(),e-=r.bytes,this.entries.delete(s))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},In=.3,pS=2.5,bS=3.5,Hs=8,_t=Hs*Hs,gS=256;function _n(t,e,s,r,n,a,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],f=c[1],u=c[2],h=c[3],y=l>=0?n:e,b=f>=0?a:s,d=u>=0?i:r;if(l*y+f*b+u*d+h<0)return!0}return!1}function Mb(t,e,s,r,n,a,i,o,c,l){if(!t||!e)return 1/0;let f=t[0],u=t[1],h=t[3],y=t[4],b=t[5],d=t[7],g=t[8],p=t[9],m=t[11],w=t[12],v=t[13],x=t[15],E=e.width*.5,S=e.height*.5,T=0,R=c-a>l*2?2:1;for(let _=0;_<R;_+=1){let I=_===0?a:c,N=I+l,C=g*I+w,B=p*I+v,P=m*I+x,F=g*N+w,H=p*N+v,$=m*N+x;for(let j=0;j<4;j+=1){let D=j&1?i:r,re=j&2?o:n,Y=h*D+d*re,te=Y+P,W=Y+$;if(!(te>1e-9)||!(W>1e-9))return 1/0;let ge=f*D+y*re,de=u*D+b*re,le=((ge+F)/W-(ge+C)/te)*E,Z=((de+H)/W-(de+B)/te)*S,O=Math.hypot(le,Z);O>T&&(T=O)}}if(s?.[3]){let _=1/s[3],I=Math.min(i,Math.max(r,s[0]*_)),N=Math.min(o,Math.max(n,s[1]*_)),C=Math.min(c,Math.max(a,s[2]*_)),B=C+l,P=h*I+d*N,F=P+m*C+x,H=P+m*B+x;if(!(F>1e-9)||!(H>1e-9))return 1/0;let $=f*I+y*N,j=u*I+b*N,D=(($+g*B+w)/H-($+g*C+w)/F)*E,re=((j+p*B+v)/H-(j+p*C+v)/F)*S,Y=Math.hypot(D,re);Y>T&&(T=Y)}return T}function mS(t,e){if(e<gS)return{data:t,tiles:null};let s=Ga/4,r=new Uint32Array(t.buffer||t,t.byteOffset||0,e*s),n=new Float32Array(t.buffer||t,t.byteOffset||0,e*s),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let I=0;I<e;I+=1){let N=I*s,C=n[N],B=n[N+1];C<a&&(a=C),C>o&&(o=C),B<i&&(i=B),B>c&&(c=B)}let l=o-a,f=c-i;if(!(l>1e-6)||!(f>1e-6))return{data:t,tiles:null};let u=Hs/l,h=Hs/f,y=new Uint32Array(_t),b=new Uint8Array(e);for(let I=0;I<e;I+=1){let N=I*s,C=Math.min(Hs-1,Math.max(0,(n[N]-a)*u|0)),P=Math.min(Hs-1,Math.max(0,(n[N+1]-i)*h|0))*Hs+C;b[I]=P,y[P]+=1}let d=new Uint32Array(_t),g=0;for(let I=0;I<_t;I+=1)d[I]=g,g+=y[I];let p=new Uint32Array(d),m=new ArrayBuffer(e*Ga),w=new Uint32Array(m),v=new Float32Array(_t).fill(1/0),x=new Float32Array(_t).fill(1/0),E=new Float32Array(_t).fill(1/0),S=new Float32Array(_t).fill(-1/0),T=new Float32Array(_t).fill(-1/0),R=new Float32Array(_t).fill(-1/0);for(let I=0;I<e;I+=1){let N=b[I],C=I*s,B=p[N]*s;p[N]+=1;for(let te=0;te<s;te+=1)w[B+te]=r[C+te];let P=n[C],F=n[C+1],H=n[C+2],$=(n[C+4]+H)*1.02+1e-5,j=n[C+6],D=n[C+7],re=j<D?j:D,Y=j>D?j:D;P-$<v[N]&&(v[N]=P-$),P+$>S[N]&&(S[N]=P+$),F-$<x[N]&&(x[N]=F-$),F+$>T[N]&&(T[N]=F+$),re<E[N]&&(E[N]=re),Y>R[N]&&(R[N]=Y)}let _=[];for(let I=0;I<_t;I+=1)y[I]&&_.push({first:d[I],count:y[I],x0:v[I],y0:x[I],z0:E[I],x1:S[I],y1:T[I],z1:R[I]});return{data:m,tiles:_}}var kb=new WeakMap,Sb=new WeakMap,hr=new WeakMap,Bi=new WeakMap;function Ml(t){let e=kb.get(t);return e||(e={geometry:new Ei,layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:nh}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},kb.set(t,e)),e}function Ab(t){let e=Ml(t);if(!e.barrelLayout){let s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"uniform"}},{binding:2,visibility:s,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:s,buffer:{type:"read-only-storage"}},{binding:5,visibility:s,buffer:{type:"read-only-storage"}},{binding:6,visibility:s,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:ih}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:oh})}return e}function Oi(t,e,s=t.sampleCount||1){let{barrelPipelineLayout:r,barrelModule:n,wallModule:a}=Ab(t.device),i=t.depthFormat,o=(l,f)=>e({label:`analytic-barrel${f?"-pick":""}`,layout:r,vertex:{module:n,entryPoint:"vs_barrel",constants:{PICK_PASS:f?1:0}},fragment:{module:n,entryPoint:f?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:f?1:s}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:r,vertex:{module:a,entryPoint:"vs_wall"},fragment:{module:a,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:Fi}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:r,vertex:{module:n,entryPoint:"vs_barrel_lod"},fragment:{module:n,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:r,vertex:{module:n,entryPoint:"vs_ghost"},fragment:{module:n,entryPoint:"fs_ghost",targets:[{format:t.format,blend:Fi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:s}}),wallOpaque:c(!1),wallBlend:c(!0)}}function wl(t,e=t.sampleCount||1){let s=Ml(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:s.layout,module:s.module}}function kl(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Sl(t){let e=Sb.get(t);return e||(e=new Map,Sb.set(t,e)),e}function vl(t,e=t.sampleCount||1){return Sl(t.device).get(kl(t,e))?.ready||null}function Eb(t,e,s=t.sampleCount||1){let r=Sl(t.device),n=kl(t,s);return r.get(n)?.ready||r.set(n,{ready:e,promise:Promise.resolve(e)}),e}function Pi(t,e,s,r){let n=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),a=(o,c,l,f,u=[],h=!1,y="none")=>{let b=za[f],d={format:t.depthFormat,depthWriteEnabled:b.depth,depthCompare:b.depth||b.depthTest?"greater":"always"};return t.stencil&&Object.assign(d,{stencilFront:b.face,stencilBack:b.face,stencilReadMask:b.read,stencilWriteMask:b.write}),r({label:`analytic-${o}${s?"-pick":""}`,layout:n,vertex:{module:t.module,entryPoint:c,buffers:u},fragment:{module:t.module,entryPoint:s?`${l}_pick`:l,...s?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:b.color?GPUColorWrite.ALL:0,...h&&!s?{blend:Fi}:{}}]},primitive:{topology:"triangle-list",cullMode:y},depthStencil:d,multisample:{count:s?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:a("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:a("shape","vs_shape","fs_shape","shapeAdd"),fan:a("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:a("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:a("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:a("cover","vs_cover","fs_cover","coverAdd"),coverClear:a("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:a("clear","vs_clear","fs_plain_mask","clear"),regionWall:a("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:a("skirt","vs_skirt","fs_skirt","solid"),...s?{}:{shapeLay:a("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:a("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:a("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:a("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:a("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:a("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:a("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:a("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:a("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:a("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:a("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:a("region-step","vs_region_step","fs_region_step","coat"),step:a("step","vs_step","fs_step","coat"),clearLay:a("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:a("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:a("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:a("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:a("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:a("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var vs=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let s=Ml(this.device);this.layout=s.layout,this.module=s.module,this.geometry=s.geometry,this.held=new Set,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=sl(zs),this.writePalette();let r=vl(e);this.pipelines=r||Eb(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:Oi(e,n=>this.device.createRenderPipeline(n))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyEdges=this.buffer(new Uint32Array(7),GPUBufferUsage.STORAGE,"analytic-edges-empty"),this.emptyCuts=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-cuts-empty"),this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.detailWalls=new Map,this.detailSteps=new Map,this.lastWallUseAt=0,this.hasInnerSlices=!1,this.innerLoaded=!0,this.innerPending=!1,this.lastInnerUseAt=0,this.outerLayerIds=new Set,this.onRequestInnerSlices=null,this.deferBindGroups=!1,this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new xl(hS),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:ch});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:Fi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(or(this.style.fieldColormap,pt),0),e.set(or(this.style.arrowColormap,pt),pt*4),e.set(this.style.arrowOutline,2*pt*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=sl(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Ab(this.device).barrelLayout;let e=this.pipelines.aux||Oi(this.renderer,s=>this.device.createRenderPipeline(s),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:Sc,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(Sc),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let s=vl(this.renderer,e);return s||Eb(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:Oi(this.renderer,r=>this.device.createRenderPipeline(r),e)},e)}setWalls({data:e,count:s}){this.walls?.buffer.destroy(),this.walls=s?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:s,bindGroup:null}:null,this.walls&&!this.deferBindGroups&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,s){if(!this.walls)return 0;let r=this.activeSet().aux;return e.setPipeline(s?r.wallBlend:r.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,s,r={}){if(e&&e===this._lastViewMatrix&&s===this._lastViewLayerOffsets&&r===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=s,this._lastViewContext=r;let n=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(n.fill(0),s){let E=Math.min(256,s.length||0);for(let S=0;S<E;S+=1)n[S]=s[S]||0}let a=!this.layerOffsetsUploaded;if(!a){for(let E=0;E<256;E+=1)if(n[E]!==this.lastLayerOffsets[E]){a=!0;break}}a&&(this.lastLayerOffsets.set(n),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,n));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=wS(e),this.viewMatrix=e,this._frustumPlanes=Fa(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(s){let E=Math.min(256,s.length||0);for(let S=0;S<E;S+=1){let T=s[S]||0;T<c&&(c=T),T>l&&(l=T)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let f=this.renderer.barrelColor||[.55,.35,.16,1];i.set(f,4);let u=this._frameBoardLooks||this.boardLooks(),h=this.laminateColor()||u.substrate?.color||[.3,.32,.25,1],y=(r.boardOpacity??1)*(.15+.85*(r.assemblyOpacity??1));i[8]=h[0],i[9]=h[1],i[10]=h[2],i[11]=y;let b=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=b?1:0,o[13]=r.isolateNet||r.xray?1:0,o[14]=this.boardShown(r)?1:0,o[15]=this.boardShown(r)&&(r.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let d=!1;if(s){let E=s.length||0;for(let S=0;S<E;S+=1)if(Math.abs(s[S])>1e-12){d=!0;break}}this.separated=d,o[18]=this.separated?1:0;let g=this.edgePlated?f:h;i[20]=g[0],i[21]=g[1],i[22]=g[2],i[23]=y;let p=u.soldermask?.color||[.06,.16,.11];i[24]=p[0],i[25]=p[1],i[26]=p[2],i[27]=1;let m=this.renderer.canvas,w=m?.height?m.height*.5:0,v=m?.clientHeight>0?Math.max(1,m.height/m.clientHeight):1,x=w>0&&!r.flat?(r.interactive?bS:pS)*v:0;this._lodRadiusPx=x,i[28]=w,i[29]=x,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:s,skipped:r=0}){if(this.barrels?.buffer.destroy(),!s){this.barrels=null,this.renderer.invalidate?.();return}let n=mS(e,s);this.barrels={buffer:this.buffer(new Uint8Array(n.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:s,skipped:r,tiles:n.tiles,bindGroup:null},this.deferBindGroups||(this.barrels.bindGroup=this.barrelBindGroup()),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,s,r=!1){let n=this.barrels.tiles,a=r?null:this._frustumPlanes;if(!n||!a){e.draw(s,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let f=0;f<n.length;f+=1){let u=n[f];_n(a,u.x0,u.y0,u.z0+i,u.x1,u.y1,u.z1+o)||(c>=0&&c+l===u.first?l+=u.count:(l>0&&e.draw(s,l,0,c),c=u.first,l=u.count))}l>0&&e.draw(s,l,0,c)}encodeBarrels(e,s,r,n=!1){if(!this.barrels)return 0;r&&this.writeView(r,s,this.context);let a=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!n&&this._lodRadiusPx>0&&a.barrelLod&&(e.setPipeline(a.barrelLod),this.drawBarrelTiles(e,Ec,!1)),e.setPipeline(n?a.barrelPick:a.barrelColor),this.drawBarrelTiles(e,36,n),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,Ec,!1),1)}buffer(e,s,r){let n=Math.max(16,Math.ceil(e.byteLength/4)*4),a=this.device.createBuffer({label:r,size:n,usage:s|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(a,0,e),a}fieldTexture(e,s,r){let n=this.device.createTexture({label:"analytic-field",size:[e,s],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:n},r,{bytesPerRow:e*4},[e,s]),n}makePipelines(e,s,r=this.samples){return Pi(wl(this.renderer,r),e,s,n=>this.device.createRenderPipeline(n))}static hasCachedPipelines(e,s=e.sampleCount||1){return!!vl(e,s)}static prewarm(e,s=e.sampleCount||1){let r=kl(e,s),n=Sl(e.device),a=n.get(r);if(a)return a.promise;let i=wl(e,s),o=f=>e.device.createRenderPipelineAsync(f),c=async f=>Object.fromEntries(await Promise.all(Object.entries(f).map(async([u,h])=>[u,await h]))),l={ready:null,promise:null};return l.promise=Promise.all([c(Pi(i,e.format,!1,o)),s===(e.sampleCount||1)?c(Pi(i,"rg32uint",!0,o)):Promise.resolve(null),c(Oi(e,o,s))]).then(([f,u,h])=>(l.ready={color:f,pick:u,aux:h},l.ready)).catch(()=>(n.delete(r),null)),n.set(r,l),s>1&&t.prewarm(e,1),l.promise}refreshPairedSlabs(){let e=new Map;for(let s of this.slices)if((s.role===void 0||s.role==="copper")&&s.zTop!==void 0&&s.zBottom!==void 0){let r=e.get(s.layerId)||0;r|=s.faceDown?2:1,e.set(s.layerId,r)}for(let s of this.slices)(s.role===void 0||s.role==="copper")&&(s.pairedSlab=e.get(s.layerId)===3)}finalizeSlices(e,s){this.slices=e,this.refreshPairedSlabs(),this.makePlainSlabs(),this.makeTwins();let r=s.map(o=>o.z),n=s.flatMap(o=>[o.bounds[0],o.bounds[2]]),a=s.flatMap(o=>[o.bounds[1],o.bounds[3]]);this.extent=s.length?[[Math.min(...n)/1e3,-Math.max(...a)/1e3,Math.min(...r)],[Math.max(...n)/1e3,-Math.min(...a)/1e3,Math.max(...r)]]:null;let i=s.filter(o=>o.skin);this.skin=i.length===2?{top:Math.max(...i.map(o=>o.z)),bottom:Math.min(...i.map(o=>o.z))}:null,this.renderer.invalidate?.()}async setSlicesSliced(e,s=8){this.releaseSlices();let r=[],n=performance.now();for(let a of e)if(r.push(this.uploadSlice(a)),performance.now()-n>=s){if(await new Promise(i=>setTimeout(i,0)),this.destroyed)return;n=performance.now()}this.finalizeSlices(r,e)}setSlices(e){this.releaseSlices();let s=e.map(r=>this.uploadSlice(r));this.finalizeSlices(s,e)}makeTwins(){let e=(s,r)=>{let n={...s,...r,uniform:this.device.createBuffer({label:`analytic-twin-${s.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return n.bindGroup=this.deferBindGroups?null:this.bindGroup(n),n};this.twins=new Map;for(let s of this.slices){if(s.zLow===void 0||s.role!=="mask"&&s.role!=="silk")continue;let r={low:e(s,{z:s.zLow})},n=s.role==="mask"&&this.slices.find(a=>a.role==="copper"&&a.mark&&a.faceDown===s.faceDown);if(n){let a=s.faceDown?n.zTop:n.zBottom;r.copper=n,r.stepLoaded=!1,r.stepPending=!1,r.foot=e(n,{role:"footprint",z:s.z,dilate:lS,mark:!1,walls:!1,zTop:Math.max(s.z,a),zBottom:Math.min(s.z,a),edges:this.emptyEdges,cuts:this.emptyCuts,regionEdges:0,skirtEdges:0,regionTiles:null,skirtTiles:null}),s.step&&!this.deferWalls&&this.applyMaskStep(s,r,s.step)}this.twins.set(s,r)}}ensureSliceWalls(e){if(!e||e.role!==void 0&&e.role!=="copper")return!1;if(this.lastWallUseAt=performance.now(),e.wallsLoaded)return!0;let s=e.lowered,r=this.detailWalls.get(s);if(r){Object.assign(e,r.uploaded),e.wallsLoaded=!0,e.bindGroup=this.deferBindGroups?null:this.bindGroup(e);let i=this.onTopTwins?.get(e);return i&&(i.uniform.destroy(),this.onTopTwins.delete(e)),!0}if(!s)return!1;let n=this.hold(s,()=>this.uploadEdges(s,e.key,{subMap:e.subMap,addMap:e.addMap,addCount:e.addCount}),"edges");this.detailWalls.set(s,{uploaded:n}),Object.assign(e,n),e.wallsLoaded=!0,e.bindGroup=this.deferBindGroups?null:this.bindGroup(e);let a=this.onTopTwins?.get(e);return a&&(a.uniform.destroy(),this.onTopTwins.delete(e)),!0}applyMaskStep(e,s,r){if(!s?.foot||s.stepLoaded||!r)return!1;let n=s.copper,a=this.uploadOpenings(n,e,r);return Object.assign(s.foot,a),s.foot.bindGroup=this.deferBindGroups?null:this.bindGroup(s.foot),s.stepLoaded=!0,s.stepPending=!1,this.detailSteps.set(e,r),this.lastWallUseAt=performance.now(),this.renderer.invalidate?.(),!0}ensureMaskStep(e,s){if(!s?.foot)return!1;if(this.lastWallUseAt=performance.now(),s.stepLoaded)return!0;let r=s.copper;if(!r)return!1;let n=e.step||this.detailSteps.get(e);return n?this.applyMaskStep(e,s,n):s.stepPending?!1:typeof this.onRequestStep=="function"?(s.stepPending=!0,this.onRequestStep(e,r).then(a=>{a&&this.twins?.get(e)===s?this.applyMaskStep(e,s,a):s.stepPending=!1},()=>{s.stepPending=!1}),!1):!r.lowered||!e.lowered?!1:this.applyMaskStep(e,s,Ri(r.lowered,e.lowered))}evictDetailBuffers(){let e=0;for(let s of this.slices)if(s.wallsLoaded&&s.lowered){let r=this._edgeTag(s.lowered);this.held.has(r)&&(this.geometry.release(r),this.held.delete(r)),s.edges=this.emptyEdges,s.cuts=this.emptyCuts,s.regionEdges=0,s.skirtEdges=0,s.regionTiles=null,s.skirtTiles=null,s.wallsLoaded=!1,s.bindGroup=this.bindGroup(s),e+=1}this.detailWalls.clear();for(let[s,r]of this.twins||[]){if(!r.stepLoaded||!r.copper)continue;let n=this.detailSteps.get(s)||s.step;n&&this.held.has(n)&&(this.geometry.release(n),this.held.delete(n)),r.foot.shapes=r.copper.shapes,r.foot.edges=this.emptyEdges,r.foot.cuts=this.emptyCuts,r.foot.regionEdges=0,r.foot.skirtEdges=0,r.foot.regionTiles=null,r.foot.skirtTiles=null,r.foot.subtractShapeTiles=r.copper.subtractShapeTiles,r.foot.addShapeTiles=r.copper.addShapeTiles,r.foot.bindGroup=this.bindGroup(r.foot),r.stepLoaded=!1,r.stepPending=!1,e+=1}if(this.detailSteps.clear(),e){for(let s of this.onTopTwins?.values()||[])s.uniform.destroy();this.onTopTwins=null,this.renderer.invalidate?.()}return e}uploadOpenings(e,s,r=null){let n=r||Ri(e.lowered,s.lowered);return this.hold(n,()=>({...this.uploadEdges(n,`${e.key}-step`),shapes:this.buffer(n.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`),subtractShapeTiles:null,addShapeTiles:null}))}hold(e,s,r="fill"){let n=r==="fill"?e:this._edgeTag(e);return this.held.has(n)?this.geometry.entries.get(n).uploaded:(this.held.add(n),this.geometry.take(n,s))}_edgeTag(e){let s=Bi.get(e);return s||(s={kind:"edges",source:e},Bi.set(e,s)),s}uploadSlice(e){let{lowered:s}=e,r=e.role===void 0||e.role==="copper",n=GPUBufferUsage.STORAGE,a=this.hold(s,()=>{if(s.prebucketed){let w=[];for(let E=0,S=0;E<s.batches.length;E+=5,S+=1){let[T,R,_,I,N]=s.batches.subarray(E,E+5);w.push({subtract:T===1,firstVertex:R,vertexCount:_,firstCover:I,coverCount:N,tiles:s.batchTiles?.[S]||null})}let v=s.shapes.length/20,x=s.subtractShapes||0;return{shapes:this.buffer(s.shapes,n,`analytic-shapes-${e.key}`),subtractShapeTiles:s.subtractShapeTiles||null,addShapeTiles:s.addShapeTiles||null,covers:this.buffer(s.covers,n,`analytic-covers-${e.key}`),fans:s.fanVertices.length?this.buffer(s.fanVertices,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:w,subMap:null,addMap:null,addCount:v-x}}let c=[],l=s.fanVertices,f=!1;for(let w=0;w<s.batches.length;w+=5){let[v,x,E,S,T]=s.batches.subarray(w,w+5),R=null;l.length&&E>=bl&&E%3===0&&(f||(l=new Float32Array(s.fanVertices),f=!0),R=ub(s.fanVertices,l,x,E)),c.push({subtract:v===1,firstVertex:x,vertexCount:E,firstCover:S,coverCount:T,tiles:R})}let u=s.shapes.length/20,h=s.subtractShapes||0,y=u-h,b=s.shapes,d=null,g=null,p=null,m=null;return(h>=fr||y>=fr)&&(b=new Uint32Array(s.shapes),h>=fr&&(p=new Uint32Array(h),d=gl(s.shapes,b,0,h,p),d||(p=null)),y>=fr&&(m=new Uint32Array(y),g=gl(s.shapes,b,h,y,m),g||(m=null))),{shapes:this.buffer(b,n,`analytic-shapes-${e.key}`),subtractShapeTiles:d,addShapeTiles:g,covers:this.buffer(s.covers,n,`analytic-covers-${e.key}`),fans:l.length?this.buffer(l,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:c,subMap:p,addMap:m,addCount:y}}),i={edges:this.emptyEdges,cuts:this.emptyCuts,regionEdges:0,skirtEdges:0,regionTiles:null,skirtTiles:null,wallsLoaded:!1};r&&!this.deferWalls&&(i={...this.hold(s,()=>this.uploadEdges(s,e.key,{subMap:a.subMap,addMap:a.addMap,addCount:a.addCount}),"edges"),wallsLoaded:!0});let o={...e,...a,...i,uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:s.shapes.length/20,subtractShapes:s.subtractShapes,field:null};return o.bindGroup=this.deferBindGroups?null:this.bindGroup(o),o}uploadEdges(e,s,{subMap:r=null,addMap:n=null,addCount:a=0}={}){if(e.edgesRemapped)return{edges:this.buffer(e.edgeWords,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),regionEdges:e.regionEdges,skirtEdges:e.skirtEdges,regionTiles:e.regionTiles||null,skirtTiles:e.skirtTiles||null,cuts:this.buffer(e.cutWords,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)};let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=pb(e),f=i,u=null,h=null;if((c>=It||l>=It||!!(n&&l>0))&&(f=new Uint32Array(i),c>=It&&(u=kn(i,f,0,c)),l>=It&&(h=kn(i,f,c,l)),n&&l>0))for(let d=c;d<c+l;d+=1){let g=f[d*7+4];if(g&1073741824){let p=g&-1073741825;p<n.length&&(f[d*7+4]=(1073741824|n[p])>>>0)}}let b=o;if((r||n)&&o.length>0){let d=e.shapeCuts?e.shapeCuts.length:a>0&&o.length>=a*2&&o[0]>=a*2?a*2:0;if(n&&d===a*2||r&&o.length>d){if(b=new Uint32Array(o),n&&d===a*2)for(let g=0;g<a;g+=1){let p=n[g];b[p*2]=o[g*2],b[p*2+1]=o[g*2+1]}if(r)for(let g=d;g<b.length;g+=1){let p=o[g];p<r.length&&(b[g]=r[p])}}}return{edges:this.buffer(f,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),regionEdges:c,skirtEdges:l,regionTiles:u,skirtTiles:h,cuts:this.buffer(b,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:s,width:r,height:n}=e.dilated?e:fb(e),a=e.dilated?e.originMm:[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(r/256)*256,o=i===r?s:new Uint8Array(i*n);if(o!==s)for(let l=0;l<n;l+=1)o.set(s.subarray(l*r,(l+1)*r),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[r,n],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[r,n]),this.setBoardClip({texture:c,originMm:a,pitchMm:e.pitchMm,width:r,height:n}),this.boardClip}innerNeeded(e,s=null){if(!this.hasInnerSlices)return!1;if(e?.compareMode||e?.xray&&!e?.quiet||e&&e.showBoard===!1||this.renderer?.innerCopperMode&&this.renderer.innerCopperMode!=="none"||this.separated)return!0;if(s&&s.size&&this.outerLayerIds?.size){let r=!1,n=!1;for(let a of s)this.outerLayerIds.has(a)?r=!0:n=!0;if(n&&!r)return!0}return!1}ensureInnerSlices(){return this.hasInnerSlices?(this.lastInnerUseAt=performance.now(),this.innerLoaded?!0:(this.innerPending||typeof this.onRequestInnerSlices!="function"||(this.innerPending=!0,Promise.resolve(this.onRequestInnerSlices()).then(e=>{this.destroyed||(Array.isArray(e)?this.attachInnerSlices(e):e?.slices?(this.attachInnerSlices(e.slices),e.walls&&this.setWalls(e.walls)):this.innerPending=!1)},()=>{this.innerPending=!1})),!1)):!1}attachInnerSlices(e){if(this.innerLoaded)return this.innerPending=!1,0;let s=[];for(let r of e||[]){let n=this.uploadSlice({...r,tier:1});if(n.role==="dielectric"&&n.lowered){hr.has(n.lowered)||hr.set(n.lowered,ml(n.lowered));let a=hr.get(n.lowered);a&&(n.plain=this.uploadSlice({...n,lowered:a,plain:null,tier:1}))}this.slices.push(n),s.push(n)}this.slices.sort((r,n)=>(r.planIndex??0)-(n.planIndex??0)),this.refreshPairedSlabs();for(let r of this.onTopTwins?.values()||[])r.uniform.destroy();return this.onTopTwins=null,this.litIndex=null,this.innerLoaded=!0,this.innerPending=!1,this.lastInnerUseAt=performance.now(),this.renderer.invalidate?.(),s.length}evictInnerSlices(){if(!this.hasInnerSlices||!this.innerLoaded||this.innerPending)return 0;let e=[],s=[];for(let a of this.slices)a.tier===1?s.push(a):e.push(a);if(!s.length)return 0;let r=new Set;for(let a of e){if(a.lowered){r.add(a.lowered);let i=Bi.get(a.lowered);i&&r.add(i)}a.plain?.lowered&&r.add(a.plain.lowered)}let n=new Set;for(let a of s){if(a.uniform.destroy(),a.plain?.uniform?.destroy(),a.lowered){n.add(a.lowered),this.detailWalls?.delete(a.lowered);let i=Bi.get(a.lowered);i&&n.add(i)}a.plain?.lowered&&n.add(a.plain.lowered)}for(let a of n)!r.has(a)&&this.held.has(a)&&(this.geometry.release(a),this.held.delete(a));for(let a of this.onTopTwins?.values()||[])a.uniform.destroy();return this.onTopTwins=null,this.slices=e,this.refreshPairedSlabs(),this.litIndex=null,this.innerLoaded=!1,this.renderer.invalidate?.(),s.length}setBoardClip(e){if(this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e,!this.deferBindGroups){for(let s of this.slices)s.bindGroup=this.bindGroup(s),s.plain&&(s.plain.bindGroup=this.bindGroup(s.plain));this.renderer.invalidate?.()}}coversLayer(e){return this.slices.some(s=>s.role!==void 0?s.role==="copper"&&s.layerId===Number(e):s.layerId===Number(e))}coversRole(e){let s={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!s&&this.slices.some(r=>r.role===s)}setOperationValues(e,s){this.clearOverlay(),this.valuesBuffer=this.buffer(yl(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:s},this.rebind()}setFieldRasters(e,s,r=null){this.clearOverlay(!1),r&&(this.valuesBuffer=this.buffer(yl(r),GPUBufferUsage.STORAGE,"analytic-values"));for(let n of this.slices){let a=e.get(n.key);if(!a)continue;let i=this.fieldCache.texture(a,()=>this.fieldTexture(a.width,a.height,yl(a.values)));n.field={...a,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:s},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let s of this.slices)s.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.deferBindGroups||this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])e.low&&(e.low.bindGroup=this.bindGroup(e.low)),e.foot&&(e.foot.bindGroup=this.bindGroup(e.foot));this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,s,r=null){let n=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),a=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));n.fill(0);let i=r?.color||e.color;n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;n[4]=e.z+.5*((s?.[c]||0)+(s?.[l]||0));let f=this.context?.flat?.get(e.layerId);f&&(n[4]=e.z-f.z,n[44]=f.offset[0]||0,n[45]=f.offset[1]||0);let u=e.role===void 0||e.role==="copper";a[5]=u?this.overlay.mode:0;let y=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";a[7]=u?2|(y?1:0):0;let b=u?e.field:null;if(a[6]=b?1:0,b){n[8]=b.originMm[0],n[9]=b.originMm[1];let p=b.pitchMm,m=Array.isArray(p);n[10]=m?p[0]:p,n[11]=m?p[1]:p,a[12]=b.width,a[13]=b.height}n[16]=this.overlay.range[0],n[17]=this.overlay.range[1];let d=e.bounds;if(n[20]=d[0],n[21]=d[1],n[22]=d[2],n[23]=d[3],n[24]=r?.metallic??0,n[25]=r?.roughness??.72,n[26]=e.faceDown??e.bottom?-1:1,n[27]=u?1:0,e.zTop!==void 0){let p=n[4]-e.z;n[28]=e.zBottom+p,n[29]=e.zTop+p}a[30]=e.subtractShapes||0,n[31]=e.dilate||0,this.eye&&(n[32]=this.eye[0],n[33]=this.eye[1],n[34]=this.eye[2],n[35]=this.eye[3]);let g=e.role!=="dielectric"?this.boardClip:null;g&&(n[36]=g.originMm[0],n[37]=g.originMm[1],n[38]=g.pitchMm,n[39]=g.pitchMm,a[40]=g.width,a[41]=g.height,a[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let s of this.renderer.entries||[]){let r=Number(s.layerId);if(s.kind!=="copper"||e.has(r))continue;let n=s.color||s.material?.baseColor;e.set(r,{color:n&&n.length<4?[...n,1]:n,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72})}for(let[s,r]of this.renderer.copperColors||[])e.has(s)||e.set(s,{color:r.length<4?[...r,1]:r,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let s of this.renderer.entries||[]){if(s.kind!=="board"||e[s.boardRole])continue;let r=s.color||s.material?.baseColor;e[s.boardRole]={color:r&&r.length<4?[...r,1]:r,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72}}return uS(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,s,r,n){if(e.role===void 0||e.role==="copper"){let c=s.get(e.layerId);if(!n.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...iS,n.quiet?cS:1-(1-(n.haze??oS))**(1/l)]}}let a=n.boardOpacity??1,i=(c,l)=>{let f=r[c];if(!f)return null;let u=f.color||[1,1,1,1];return{...f,color:[u[0],u[1],u[2],l(Number.isFinite(u[3])?u[3]:1)]}};if(e.role==="dielectric"){let c=a*(.15+.85*(n.assemblyOpacity??1));return e.color?{...r.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=n.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*a*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*a*o):i("paste",c=>c)}slabBackFace(e,s){if(!e.pairedSlab||!this.eye)return!1;let[,,r,n]=this.eye;if(n){let a=r/n,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((s?.[o]||0)+(s?.[c]||0));return e.faceDown?a>e.zTop+l:a<e.zBottom+l}return e.faceDown?r<-1e-6:r>1e-6}encodeInto(e,s,r,n=!1,a={}){this.context=a,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,a.matrix&&this.writeView(a.matrix,s,a),!n&&this.innerNeeded(a,r)&&this.ensureInnerSlices();let c=this.activeSet(),l=n?this.pipelines.pick:c.color,u=this.boardShown(a)&&(a.boardOpacity??1)>=.999,h=0;n||this.drawnLayers.fill(0);let y=this.slices;if(!n&&!a.flat&&this.eye){let[,,g,p]=this.eye;(p?g<0:g>0)&&(y=[...this.slices].reverse())}let b=!n&&!a.flat?new Set:null,d=n&&a.quiet?new Set(this.copperBackToFront(r,{oneFace:!0}).slice(-1)):null;for(let g of y){let p=g.role===void 0||g.role==="copper";if((p?r&&!r.has(g.layerId):n||g.role!=="dielectric"||!u)||p&&a.xray&&!n||a.onlySlices&&!a.onlySlices.has(g)||d&&!d.has(g)||p&&!g.outer&&g.role!==void 0&&this.renderer.innerCopperMode==="none"||g.role==="dielectric"&&!g.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(g,a)||!n&&!a.flat&&!a.onlySlices&&p&&this.slabBackFace(g,s))continue;let m=!n&&!a.flat&&(g.walls||p&&g.pairedSlab)&&(!b||!b.has(g.layerId));this.encodeSlice(e,l,g,"opaque",s,this.lookFor(g,i,o,a),m),m&&b&&b.add(g.layerId),!n&&p&&(g.face===(g.bottom?"bottom":"top")||g.pairedSlab)&&(this.drawnLayers[g.layerId]=1),h+=1}return u&&!n&&(h+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),h}encodeBodyPick(e,s,r){this.context=r,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind(),this.writeView(r.matrix,s,r);let[n,a]=[this.copperLooks(),this.boardLooks()];for(let i of this.slices)i.role!=="dielectric"||!i.skin||this.behindBoard(i,r)||this.encodeSlice(e,this.pipelines.pick,i,"opaque",s,this.lookFor(i,n,a,r),!1);this.stencil&&e.setStencilReference(1)}layerZ(e){let s=this.slices.filter(r=>(r.role===void 0||r.role==="copper")&&r.layerId===e).map(r=>r.z);return s.length?(Math.min(...s)+Math.max(...s))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,s){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(s)||(s.boardOpacity??1)<.999)return!1;let[,,r,n]=this.eye,a=n?r>this.skin.top:r<0,i=n?r<this.skin.bottom:r>0;return e.faceDown?a:i}encodeBlended(e,s,r,n={}){if(!this.stencil)return 0;this.context=n;let a=n===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=n===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(n),c=o&&(n.boardOpacity??1)<.999,l=0,f=n.xray?this.faintPipelines():this.activeSet().color,u=(d,g)=>{this.behindBoard(d,n)||(this.encodeSlice(e,f,d,g,s,this.lookFor(d,a,i,n)),l+=1)};this.innerNeeded(n,r)&&this.ensureInnerSlices();for(let d of this.slices)c&&d.role==="dielectric"&&(!n.xray||d.skin)&&u(d,"blend");if(c&&(l+=this.encodeWalls(e,!0)),n.xray){let d=this.copperBackToFront(r,{oneFace:!0}).slice(n.quiet?-1:-(n.faintFaces??1/0));this.xrayFaces=d.length;for(let g of d)u(g,"blend");return e.setStencilReference(1),l}let h=o&&(n.assemblyOpacity??1)>.01,y=d=>!xb(n.hiddenBoardLayers,d),b=new Set;for(let d of this.slices){if(d.role!=="mask"||!h||!y(d)||this.behindBoard(d,n))continue;let g=this.twins.get(d);if(!g?.foot||n.interactive){u(d,"mask");continue}let p=this.slices.filter(m=>m.role==="silk"&&m.faceDown===d.faceDown&&y(m)&&!this.behindBoard(m,n));for(let m of p)b.add(m);l+=this.encodeConformal(e,d,g,p,s,m=>this.lookFor(m,a,i,n))}for(let d of this.slices)d.role==="paste"&&y(d)&&!n.hidePaste&&!n.panelLayer&&(!r||r.has(d.offsetLayers?.[0]))&&u(d,"blend");for(let d of this.slices)d.role==="silk"&&h&&y(d)&&!b.has(d)&&u(d,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:s=!1,only:r=null}={}){let n=this.slices.filter(f=>(f.role===void 0||f.role==="copper")&&(!e||e.has(f.layerId))&&!(!f.outer&&f.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,a,i]=this.eye||[0,0,1,1],o=n.length?n.reduce((f,u)=>f+u.z,0)/n.length:0,c=i?a>o:a<0,l=c?"top":"bottom";return n.filter(f=>(!s||!f.face||f.face===l||!n.some(u=>u!==f&&u.layerId===f.layerId&&u.face===l))&&(!r||r.has(f))).sort((f,u)=>c?f.z-u.z:u.z-f.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,s=new Map,r=this.operationNets||[],n=(a,i,o,c,l,f)=>{if(!a)return;let u=e.get(a);u||e.set(a,u=new Set),u.add(i);let h=s.get(a);h?(h[0]=Math.min(h[0],o,l),h[1]=Math.min(h[1],c,f),h[2]=Math.max(h[2],o,l),h[3]=Math.max(h[3],c,f)):s.set(a,[Math.min(o,l),Math.min(c,f),Math.max(o,l),Math.max(c,f)])};for(let a of this.slices){if(!(a.role===void 0||a.role==="copper")||!a.lowered)continue;let{shapes:i,covers:o}=a.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let h=0;h+20<=c.length;h+=20){let y=r[c[h+1]]||0;if(!y)continue;let[b,d,g,p,m,w,v,x,E,S]=[l[h+4],l[h+5],l[h+6],l[h+7],l[h+8],l[h+9],l[h+10],l[h+11],l[h+12],l[h+13]],T=[b*v+d*x,b*E+d*x,b*v+d*S,b*E+d*S],R=[g*v+p*x,g*E+p*x,g*v+p*S,g*E+p*S];n(y,a,Math.min(...T)+m,Math.min(...R)+w,Math.max(...T)+m,Math.max(...R)+w)}let f=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),u=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let h=0;h+6<=f.length;h+=6)n(r[f[h]]||0,a,u[h+2],u[h+3],u[h+4],u[h+5])}return this.litIndex={slices:e,extents:s},this.litIndex}litFacingSlices(e,s=null){return new Set(this.copperBackToFront(s,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){e?.size&&this.hasInnerSlices&&!this.innerLoaded&&this.ensureInnerSlices();let{slices:s}=this.netIndex(),r=new Set;for(let n of e)for(let a of s.get(n)||[])r.add(a);return r}litExtent(e,s){e?.size&&this.hasInnerSlices&&!this.innerLoaded&&this.ensureInnerSlices();let{extents:r}=this.netIndex(),n=null;for(let o of e){let c=r.get(o);c&&(n=n?[Math.min(n[0],c[0]),Math.min(n[1],c[1]),Math.max(n[2],c[2]),Math.max(n[3],c[3])]:[...c])}if(!n)return null;let a=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],f=.5*((s?.[c]||0)+(s?.[l]||0));a=Math.min(a,(o.zBottom??o.z)+f),i=Math.max(i,(o.zTop??o.z)+f)}return[n[0]/1e3,-n[3]/1e3,a,n[2]/1e3,-n[1]/1e3,i]}encodeNetOnTop(e,s,r,n={}){if(!this.stencil)return 0;this.context={...n,isolateNet:!0};let a=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(r,{oneFace:!0,only:n.litNets?this.litSlices(n.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),f=i.get(c.layerId),u=this.sliceRect(l,s);u!==null&&(u&&e.setScissorRect(u.x,u.y,u.width,u.height),this.writeSlice(l,s,f),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,a,l,"blend",s,!this.context?.flat),u&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=n,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let s=this.faintBySamples.get(e);if(!s){let r=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),n=Pi(wl(this.renderer,e),this.renderer.format,!1,a=>a);s={};for(let[a,i]of Object.entries(n))r.has(a)&&(s[a]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,s)}return s}onTopTwin(e){this.onTopTwins||=new Map;let s=this.onTopTwins.get(e);return s||(s={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},s.bindGroup=this.bindGroup(s),this.onTopTwins.set(e,s)),s}encodeSlice(e,s,r,n,a,i,o=r.walls){let c=this.drawnSlice(r),l=s===this.pipelines.pick?void 0:this.sliceRect(c,a);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,s,c,n,a,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,s){let r=this.viewport,n=this.viewMatrix;if(!r||!n||!e.bounds||this.context?.flat)return;let a=e.offsetLayers,i=a?a[0]:e.layerId,o=a?a[1]:e.layerId,c=.5*((s?.[i]||0)+(s?.[o]||0)),l=e.z+c,f=(e.zBottom??e.z)+c,u=(e.zTop??e.z)+c,h=(e.zLow??e.z)+c,y=Math.min(l,f,u,h),b=Math.max(l,f,u,h),d=e.bounds,g=d[0]*.001,p=d[2]*.001,m=-d[1]*.001,w=-d[3]*.001,v=n[0],x=n[1],E=n[3],S=n[4],T=n[5],R=n[7],_=n[8],I=n[9],N=n[11],C=n[12],B=n[13],P=n[15],F=r.x,H=r.y,$=.5*r.width,j=.5*r.height,D=1/0,re=1/0,Y=-1/0,te=-1/0;for(let Z=0;Z<8;Z+=1){let O=Z&1?p:g,U=Z&2?w:m,q=Z&4?b:y,se=E*O+R*U+N*q+P;if(!(se>1e-9))return;let oe=1/se,me=F+((v*O+S*U+_*q+C)*oe+1)*$,Be=H+(1-(x*O+T*U+I*q+B)*oe)*j;me<D&&(D=me),me>Y&&(Y=me),Be<re&&(re=Be),Be>te&&(te=Be)}let W=Math.max(F,Math.floor(D-Ni)),ge=Math.max(H,Math.floor(re-Ni)),de=Math.min(F+r.width,Math.ceil(Y+Ni)),le=Math.min(H+r.height,Math.ceil(te+Ni));return de<=W||le<=ge?null:{x:W,y:ge,width:de-W,height:le-ge}}encodeSliceIn(e,s,r,n,a,i,o=r.walls){this.writeSlice(r,a,i),e.setBindGroup(0,r.bindGroup);let c=s!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,s,r,n,a,c):this.encodeAddsOnly(e,s,r),n==="opaque"&&o&&this.encodeSlabWalls(e,s,r,a)}drawWallTiles(e,s,r,n,a,i,o,c){let l=this._frustumPlanes,f=o-i;if(!r||!l){if(c>0&&this.wallPixels(f)<c)return;e.draw(s,a,0,n);return}let u=this.viewMatrix,h=this.renderer.canvas,y=this.eye,b=-1,d=0;for(let g=0;g<r.length;g+=1){let p=r[g];_n(l,p.x0,p.y0,i,p.x1,p.y1,o)||c>0&&Mb(u,h,y,p.x0,p.y0,i,p.x1,p.y1,o,f)<c||(b>=0&&b+d===p.first?d+=p.count:(d>0&&e.draw(s,d,0,b),b=p.first,d=p.count))}d>0&&e.draw(s,d,0,b)}wallPixels(e){let s=this.viewMatrix,r=this.renderer.canvas;if(!s||!this.extent||!r)return 1/0;if(this._wallPixelsMatrix===s&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[n,a]=this.extent,i=Mb(s,r,this.eye,n[0],n[1],n[2],a[0],a[1],a[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==s&&(this._wallPixelsMatrix=s,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let s=this.renderer?.canvas,r=s?.clientHeight>0?Math.max(1,s.height/s.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(In,2.5*r):Math.max(In,1.5*r):e==="skirt"?r>1?Math.max(In,.85*r):In:In*r}activeConformalMaskFor(e,s){if(!e?.mark||!this.twins?.size||!this.boardShown(s)||s.xray||(s.assemblyOpacity??1)<=.01)return null;for(let r of this.slices){if(r.role!=="mask"||r.faceDown!==e.faceDown||xb(s.hiddenBoardLayers,r))continue;let n=this.twins.get(r);if(n?.foot&&n.copper===e)return{mask:r,entry:n}}return null}encodeSlabWalls(e,s,r,n=null){if(this._frustumPlanes&&this.extent){let[p,m]=this.extent;if(_n(this._frustumPlanes,p[0],p[1],p[2],m[0],m[1],m[2]))return}let a=r.offsetLayers,i=a?a[0]:r.layerId,o=a?a[1]:r.layerId,c=.5*((n?.[i]||0)+(n?.[o]||0)),l=(r.zBottom??r.z)+c,f=(r.zTop??r.z)+c,u=f-l,h=this.wallMinPixels("region"),y=this.wallMinPixels("skirt"),b=Math.min(h,y),d=this.wallPixels(u),g=this.activeConformalMaskFor(r,this.context||{});if(g){if(this.context?.interactive)return;if(g.entry.stepLoaded===!1){d>=b*.95&&this.ensureMaskStep(g.mask,g.entry);return}}if(r.wallsLoaded===!1){if(this.context?.interactive||d<b*.95||!this.ensureSliceWalls(r))return;e.setBindGroup(0,r.bindGroup)}!r.regionTiles&&!r.skirtTiles&&d<b||(this.lastWallUseAt=performance.now(),this.stencil&&e.setStencilReference(0),r.regionEdges&&Number.isFinite(h)&&(e.setPipeline(s.regionWall),this.drawWallTiles(e,6,r.regionTiles,0,r.regionEdges,l,f,h)),r.skirtEdges&&Number.isFinite(y)&&(e.setPipeline(s.skirt),this.drawWallTiles(e,12,r.skirtTiles,r.regionEdges,r.skirtEdges,l,f,y)))}encodeAddsOnly(e,s,r){let n=r.shapeCount-r.subtractShapes;n&&(e.setPipeline(s.shapeAdd),e.draw(6,n,0,r.subtractShapes))}encodeStencilled(e,s,r,n="opaque",a=null,i=!1){let o=(c,l=za[c].reference)=>{e.setPipeline(s[c]),e.setStencilReference(l)};this.encodeFill(e,r,o,n,a,i),n==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,s,r,n,a,i){if(!s||!i){e.draw(6,n,0,r);return}let o=-1,c=0;for(let l=0;l<s.length;l+=1){let f=s[l];_n(i,f.x0,f.y0,a,f.x1,f.y1,a)||(o>=0&&o+c===f.first?c+=f.count:(c>0&&e.draw(6,c,0,o),o=f.first,c=f.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,s,r,n,a=null,i=!1){let o=n==="footprint",c=i?this._frustumPlanes:null,l=s.z||0;if(c&&a){let u=s.offsetLayers,h=u?u[0]:s.layerId,y=u?u[1]:s.layerId;l+=.5*((a[h]||0)+(a[y]||0))}s.subtractShapes&&!o&&(r("shapeMask"),this.drawShapeTiles(e,s.subtractShapeTiles,0,s.subtractShapes,l,c)),o||this.encodeBatches(e,s,!0,r,n,a,i);let f=s.shapeCount-s.subtractShapes;f&&(n==="opaque"?r("shapeAdd",s.mark?33:32):r({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[n]),this.drawShapeTiles(e,s.addShapeTiles,s.subtractShapes,f,l,c)),this.encodeBatches(e,s,!1,r,n,a,i)}encodeConformal(e,s,{low:r,foot:n},a,i,o){let c=[s,r,n,...a,...a.map(u=>this.twins.get(u)?.low).filter(Boolean)],l=yS(c.map(u=>this.sliceRect(u,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let f=this.encodeConformalIn(e,s,{low:r,foot:n},a,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),f}encodeConformalIn(e,s,{low:r,foot:n},a,i,o){let c=this.activeSet().color,l=I=>za[I==="step"||I==="regionStep"?"coat":I],f=(I,N=l(I).reference)=>{e.setPipeline(c[I]),e.setStencilReference(N)},u=(I,N)=>{this.writeSlice(I,i,N),e.setBindGroup(0,I.bindGroup)},h=o(s),y=!this.context?.flat;u(n,h),this.encodeFill(e,n,f,"footprint",i,y),u(s,h),this.encodeFill(e,s,f,"mask",i,y),f("tintHigh"),e.draw(6),e.setBindGroup(0,n.bindGroup);let b=n.offsetLayers,d=b?b[0]:n.layerId,g=b?b[1]:n.layerId,p=.5*((i?.[d]||0)+(i?.[g]||0)),m=(n.zBottom??n.z??0)+p,w=(n.zTop??n.z??0)+p,v=this.wallMinPixels("region"),x=this.wallMinPixels("skirt"),E=Math.min(v,x),S=this.twins.get(s),T=w-m,R=this.wallPixels(T),_=!S||S.stepLoaded!==!1;S&&S.stepLoaded===!1&&R>=E*.95&&(_=this.ensureMaskStep(s,S),_&&e.setBindGroup(0,n.bindGroup)),_&&n.regionEdges&&Number.isFinite(v)&&(f("regionStep"),this.drawWallTiles(e,6,n.regionTiles,0,n.regionEdges,m,w,n.regionTiles?v:0)),_&&n.skirtEdges&&Number.isFinite(x)&&(n.skirtTiles||R>=x)&&(f("step"),this.drawWallTiles(e,12,n.skirtTiles,n.regionEdges,n.skirtEdges,m,w,x)),e.setBindGroup(0,s.bindGroup),f("tintHighCopper"),e.draw(6),f("clearLay"),e.draw(6),u(r,h),this.encodeFill(e,r,f,"mask",i,y),f("tintLow"),e.draw(6),f("clearLay"),e.draw(6);for(let I of a){let N=o(I);u(I,N),this.encodeFill(e,I,f,"onFoot",i,y),f("clear"),e.draw(6);let C=this.twins.get(I)?.low;C&&(u(C,N),this.encodeFill(e,C,f,"offFoot",i,y),f("clear"),e.draw(6))}return e.setBindGroup(0,s.bindGroup),f("clearFoot"),e.draw(6),e.setStencilReference(1),1+a.length}drawFanTiles(e,s,r,n){let a=s.tiles;if(!a||!n)return e.draw(s.vertexCount,1,s.firstVertex,0),s.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<a.length;l+=1){let f=a[l];_n(n,f.x0,f.y0,r,f.x1,f.y1,r)||(i>=0&&i+o===f.firstVertex?o+=f.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=f.firstVertex,o=f.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,s,r,n,a="opaque",i=null,o=!1){let c=s.batches.findLast(u=>!u.subtract),l=o?this._frustumPlanes:null,f=s.z||0;if(l&&i){let u=s.offsetLayers,h=u?u[0]:s.layerId,y=u?u[1]:s.layerId;f+=.5*((i[h]||0)+(i[y]||0))}for(let u of s.batches){if(u.subtract!==r||!s.fans||(n("fan"),e.setVertexBuffer(0,s.fans),this.drawFanTiles(e,u,f,l)===0&&u.tiles&&l))continue;!r&&a==="opaque"&&(s.mark||s.role==="dielectric")&&(n("coverMark",s.mark?65:64),e.draw(6,u.coverCount,0,u.firstCover));let y={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[a];n(r?"coverSubtract":y),e.draw(6,u.coverCount,0,u.firstCover),!r&&(u!==c||a==="footprint")&&(n("coverClear"),e.draw(6,u.coverCount,0,u.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;e+=this.netsBuffer?.size||0,this.boardClip&&(e+=this.boardClip.width*this.boardClip.height),this.barrels&&(e+=this.barrels.count*Ga),this.walls&&(e+=this.walls.count*ah);for(let s of this.slices)e+=s.uniform.size+(s.plain?.uniform.size||0);for(let s of this.held)e+=this.geometry.bytes(s);return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(){for(let e of this.slices){if(e.role!=="dielectric"||!e.lowered)continue;hr.has(e.lowered)||hr.set(e.lowered,ml(e.lowered));let s=hr.get(e.lowered);s&&(e.plain=this.uploadSlice({...e,lowered:s,plain:null}))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null;for(let e of this.twins?.values()||[])e.low?.uniform?.destroy(),e.foot?.uniform?.destroy();this.twins=new Map;for(let e of this.slices)e.uniform.destroy(),e.plain?.uniform.destroy();for(let e of this.held)this.geometry.release(e);this.held.clear(),this.detailWalls?.clear(),this.detailSteps?.clear(),this.fieldCache?.clear(),this.slices=[],this.innerLoaded=!this.hasInnerSlices,this.innerPending=!1}destroy(){this.destroyed=!0,this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyEdges?.destroy(),this.emptyCuts?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function yS(t){let e=null;for(let s of t){if(s===void 0)return;if(!s)continue;if(!e){e={...s};continue}let r=Math.min(e.x,s.x),n=Math.min(e.y,s.y);e={x:r,y:n,width:Math.max(e.x+e.width,s.x+s.width)-r,height:Math.max(e.y+e.height,s.y+s.height)-n}}return e}function wS(t){let e=vS(Array.from(t,Number));if(!e)return[0,0,-1,0];let s=l=>[0,1,2,3].map(f=>e[f]*l[0]+e[4+f]*l[1]+e[8+f]*l[2]+e[12+f]*l[3]),r=s([0,0,1,0]),n=Math.hypot(r[0],r[1],r[2]);if(Math.abs(r[3])>1e-9*Math.max(n,1e-30))return[r[0]/r[3],r[1]/r[3],r[2]/r[3],1];let a=s([0,0,1,1]),i=s([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-a[l]/a[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function vS(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return s?e.map(r=>r/s):null}function Tb(t,e=1536){if(!t||t.length<12)return null;let[s,r,n,a]=[1/0,1/0,-1/0,-1/0];for(let y=0;y+3<t.length;y+=4)s=Math.min(s,t[y],t[y+2]),n=Math.max(n,t[y],t[y+2]),r=Math.min(r,t[y+1],t[y+3]),a=Math.max(a,t[y+1],t[y+3]);let i=1;[s,r,n,a]=[s-i,r-i,n+i,a+i];let o=Math.max(Math.max(n-s,a-r)/e,.02),c=Math.max(1,Math.ceil((n-s)/o)),l=Math.max(1,Math.ceil((a-r)/o)),f=new Uint8Array(c*l),u=Array.from({length:l},()=>[]);for(let y=0;y+3<t.length;y+=4){let[b,d,g,p]=[t[y],t[y+1],t[y+2],t[y+3]];if(d===p)continue;let m=Math.max(0,Math.ceil((Math.min(d,p)-r)/o-.5)),w=Math.min(l-1,Math.floor((Math.max(d,p)-r)/o-.5));for(let v=m;v<=w;v+=1)u[v].push(y)}let h=[];for(let y=0;y<l;y+=1){let b=r+(y+.5)*o;h.length=0;for(let d of u[y]){let[g,p,m,w]=[t[d],t[d+1],t[d+2],t[d+3]];p<=b!=w<=b&&h.push(g+(b-p)/(w-p)*(m-g))}h.sort((d,g)=>d-g);for(let d=0;d+1<h.length;d+=2){let g=Math.max(0,Math.ceil((h[d]-s)/o-.5)),p=Math.min(c-1,Math.floor((h[d+1]-s)/o-.5));p>=g&&f.fill(1,y*c+g,y*c+p+1)}}return{data:f,width:c,height:l,originMm:[s,r],pitchMm:o}}function xS(t,e,s=0){let r=new Map((e||[]).map(n=>[Number(n.id),n]));for(let n of t||[]){let a=r.get(Number(n.layerId));if(n.kind!=="copper"||!a||!n.quantMin||!n.quantSize)continue;let i=n.quantSize[2]===1;return n.quantMin[2]+(i?0:n.quantSize[2]/2)-Number(a.z_mm||0)/1e3}return Number(s||0)/1e3}async function Al({renderer:t,layers:e,colorFor:s,bytes:r,wasm:n,toleranceNm:a,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:f=null,pool:u=null,globalPool:h=null,packKey:y="",ensureBytes:b=null,cachedClip:d=null,netIds:g=null,copyOf:p=null}){let m={},w=performance.now(),v=G=>{let ie=performance.now();m[G]=Math.round(ie-w),w=ie},x=r||null,E=async()=>x||(b&&(x=await b()),x),S=l||await Gs(await E(),{wasm:n}),T=S.lowerSlice?S:null,R=async()=>T??=await Gs(await E(),{wasm:n});v("open");let _=xS(t.entries,e,c),{planned:I,unmatched:N}=Vp(S.header,e,_);I.forEach((G,ie)=>{G.planIndex=ie});let C=I.filter(cl),B=I.filter(G=>!cl(G)),P=new Map(e.map(G=>[Number(G.id),G])),F=performance.now(),H=[...new Set(C.map(G=>G.key))],$=a??lr,j=p?.lowered||new Map,D=f?{cacheKey:f.cacheKey,wasmKey:mn(),toleranceNm:$}:null;if(D){let G=H.filter(ie=>!j.has(ie));for(let[ie,Te]of await ys(f.store,D,G))j.set(ie,Te);m.cached=H.filter(ie=>j.has(ie)).length}let re=H.filter(G=>!j.has(G)),Y=ib(S.header),te=new Set,W=D&&typeof f.store.adopt=="function"&&f.store.enabled!==!1?{identity:D,writes:[],adopt(G,ie){f.store.adopt(Si(D.cacheKey,D.wasmKey,D.toleranceNm,G),ie),te.add(G)}}:null,ge=new Set(C.filter(G=>G.role===void 0||G.role==="copper").map(G=>G.key)),de=n??Mi(),le=re.length?h?await h.lower(y||D?.cacheKey||"",await E(),de,re,$,Y,W,ge):u?await u.lower(re,$,Y,W,ge):await hl(await E(),re,$,de,{weights:Y,edgeKeys:ge}):new Map;m.lowerIn=re.length?le?"workers":"main":"none";let Z=new Map;for(let G of re){let ie=le?.get(G);Z.set(G,ie||(await R()).lowerSlice(G,a)),j.set(G,ie?Vs(ie):Z.get(G))}let O=C.map(G=>({...G,color:G.role==="copper"?s(P.get(G.layerId)):G.color||[1,1,1,1],lowered:j.get(G.key)})),U=!0,q=gb(O),se=q.map(([G,ie])=>Tn(G,ie)),oe=new Map(p?.steps);if(D&&!U)for(let[G,ie]of await ys(f.store,D,se.filter(Te=>!oe.has(Te))))oe.set(G,ie);let me=U?[]:q.filter((G,ie)=>!oe.has(se[ie])),Be=me.length&&u?await u.steps(me.map(([G,ie])=>[ie.lowered,G.lowered]),W,me.map(([G,ie])=>Tn(G,ie))):[],mt=new Map;me.forEach(([G,ie],Te)=>{Be[Te]&&mt.set(Tn(G,ie),Be[Te])}),q.forEach(([G],ie)=>{let Te=mt.get(se[ie]);G.step=oe.get(se[ie])||Te&&Vs(Te)||null}),m.steps=U?"deferred":`${oe.size} cached, ${mt.size} in workers, ${q.length-oe.size-mt.size} here`;let Cs=G=>!!le?.get(G)||mt.has(G),ct=new Map([...Z,...mt].filter(([G])=>!(W&&Cs(G)))),To=D&&ct.size?ws(f.store,D,ct):Promise.resolve(),Io=performance.now()-F;v("lower"),await vs.prewarm(t);let Ns=p?.steps||new Map,$e=new vs(t);$e.deferBindGroups=!0,$e.deferWalls=U,$e.hasInnerSlices=B.length>0,$e.innerLoaded=B.length===0,$e.outerLayerIds=new Set(C.filter(G=>G.role===void 0||G.role==="copper").map(G=>G.layerId)),$e.onRequestStep=async(G,ie)=>{let Te=Tn(G,ie),Pr=Ns.get(Te);if(Pr)return Pr;if(D){let De=(await ys(f.store,D,[Te])).get(Te);if(De)return Ns.set(Te,De),De}let ye=null;if(h)try{let De=(Js,et)=>Object.fromEntries(et.map(Ht=>[Ht,ArrayBuffer.isView(Js[Ht])?Js[Ht].slice():Js[Ht]])),Zn=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"],Bs=await h.ask(y||D?.cacheKey||"",null,de,"step",{key:Te,store:null,copper:De(ie.lowered,Zn),mask:De(G.lowered,["shapes","subtractShapes"])});Bs?.step&&(ye=Vs(Bs.step),D&&ws(f.store,D,new Map([[Te,Bs.step]])))}catch{ye=null}else if(u?.members?.length)try{let[De]=await u.steps([[ie.lowered,G.lowered]],null,[Te]);De&&(ye=Vs(De),D&&ws(f.store,D,new Map([[Te,De]])))}catch{ye=null}return ye||(ye=bb(ie.lowered,G.lowered),D&&ws(f.store,D,new Map([[Te,ye]]))),Ns.set(Te,ye),ye};let Br=null,Md=p?.loadInner||(()=>Br||(Br=(async()=>{let G=[...new Set(B.map(ye=>ye.key))],ie=G.filter(ye=>!j.has(ye));if(D&&ie.length)for(let[ye,De]of await ys(f.store,D,ie))j.set(ye,De);let Te=G.filter(ye=>!j.has(ye));if(Te.length){let ye=new Set(B.filter(et=>et.role===void 0||et.role==="copper").map(et=>et.key)),De=await E(),Zn=h&&De?await h.lower(y||D?.cacheKey||"",De,de,Te,$,Y,W,ye):u?.members?.length?await u.lower(Te,$,Y,W,ye):De?await hl(De,Te,$,de,{weights:Y,edgeKeys:ye}):null,Bs=new Map;for(let et of Te){let Ht=Zn?.get(et);if(Ht)Bs.set(et,Ht),j.set(et,Vs(Ht));else if(De){let Td=await Gs(De,{wasm:n});try{let Id=Td.lowerSlice(et,a);Bs.set(et,Id),j.set(et,Id)}finally{Td.free()}}}let Js=new Map([...Bs].filter(([et])=>!(W&&Zn?.get(et))));D&&Js.size&&await ws(f.store,D,Js)}return{slices:B.filter(ye=>j.has(ye.key)).map(ye=>({...ye,color:ye.role==="copper"?s(P.get(ye.layerId)):ye.color||[1,1,1,1],lowered:j.get(ye.key)})),walls:dl(I,j,e,_)}})().finally(()=>{Br=null}),Br));$e.onRequestInnerSlices=B.length?Md:null,await $e.setSlicesSliced(O,8),v("slices");let Yn=O.find(G=>G.role==="dielectric"&&G.lowered?.contourEdges?.length)?.lowered.contourEdges,yt=d||p?.clipMask||null,kd=Promise.resolve();if(!yt&&Yn?.length&&(D&&(yt=(await ys(f.store,D,[Ks])).get(Ks)||null),!yt)){if(h)try{yt=(await h.ask(y||D?.cacheKey||"",null,de,"clip",{outline:Yn})).clip}catch{yt=null}yt||(yt=Tb(Yn)),yt&&D&&(kd=ws(f.store,D,new Map([[Ks,yt]])))}let Jn=await S.barrels();$e.setBarrels(qp(S.header,Jn,I,Yn)),$e.setBoardClipMask(yt),v("barrels");let Sd=new Set;for(let G=0;G<Jn.words.length;G+=xi)Sd.add(Jn.words[G]);$e.edgePlated=!!S.header.stack?.edge_plating,$e.setWalls(dl(I,j,e,_)),v("walls");let Or=g?null:await S.netIndices?.(),Ed=g||Wp(Or?{header:S.header,netIndices:()=>Or}:S,i);$e.setOperationNets(Ed),$e.deferBindGroups=!1,$e.rebind(),v("nets");let Ad=Promise.resolve();if(D&&!p){let G=Or?ws(f.store,D,new Map([[yn,$p(S.header,Jn,Or)]])):Promise.resolve(),Te=(W?[...Z.keys(),...mt.keys()].filter(Cs):[]).every(ye=>te.has(ye)),Pr=B.length===0||B.every(ye=>j.has(ye.key));Ad=Promise.all([To,G,kd,...W?.writes||[]]).then(async()=>{if(Te&&Or&&await Zp(f.store,D),Pr&&Te)return tb(f.store,D)})}let Qn=new Map;for(let G of o||[])G?.sourceUid&&(Qn.has(G.sourceUid)||Qn.set(G.sourceUid,[]),Qn.get(G.sourceUid).push(G));return v("features"),T&&T!==S&&T.free(),q.forEach(([G],ie)=>{G.step&&Ns.set(se[ie],G.step)}),{cacheWrites:Ad,pack:S,analytic:$e,unmatched:N,lowerMs:Io,timings:m,zOffset:_,operations:dr(S.header),overlay:null,netIds:Ed,featuresBySource:Qn,barrelOperations:Sd,lowered:j,loadInner:Md,clipMask:yt,steps:Ns}}function Rb(t,e){let s=t.bindingCache||=new Map;if(!s.has(e)){let r=Promise.resolve().then(()=>t.pack.binding(e)).catch(n=>{throw s.delete(e),n});s.set(e,r)}return s.get(e)}async function Li(t,e){let s=(await Rb(t,e))?.source_uid,r=s?t.featuresBySource?.get(s)||[]:[],n=t.netIds?.[e]||0,a=r.find(i=>Number(i.netId)===n)||r[0];return a?Number(a.id):0}async function Tl(t,e,s){let r=Pd+e;if(s.features.has(r))return r;let n=await Rb(t,e);if(!n)return 0;let a=String(n.refdes||""),i=String(n.pad_number||"");if(a&&!i)return Number(s.componentFeatures.get(a)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(s.features.set(r,{id:r,kind:String(n.source_kind||"copper"),...a?{designator:a}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(n.source_uid||""),bounds:null}),r)}function Cb(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let s=ll(e.values,t.operations),r=e.range||ur(s);t.analytic.setOperationValues(s,r),t.overlay={...e,values:s,range:r}}else if(e.kind==="field_tiles"){let s=Hp(e.tiles),r=e.range||ur([...s.values()].flatMap(n=>[...ur(n.values)]));t.analytic.setFieldRasters(s,r),t.overlay={...e,range:r,slices:[...s.keys()]}}else if(e.kind==="field_grid"){let s=ki(e.grid),r=e.range||ur([...s.values()].flatMap(a=>[...ur(a.values)])),n=e.values?ll(e.values,t.operations):null;t.analytic.setFieldRasters(s,r,n),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:r,slices:[...s.keys()],barrels:n,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function El(t,e,s=!1){let[r,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/n-.5,o=(g,p)=>g<0||p<0||g>=t.width||p>=t.height?NaN:t.values[p*t.width+g],[c,l]=[Math.floor(a),Math.floor(i)],[f,u]=[a-c,i-l],h=o(c,l),y=o(c+1,l),b=o(c,l+1),d=o(c+1,l+1);return[h,y,b,d].every(Number.isFinite)?(h*(1-f)+y*f)*(1-u)+(b*(1-f)+d*f)*u:s?NaN:o(Math.floor(a+.5),Math.floor(i+.5))}function MS(t,e,s){let[r,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/n-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-s+1;l<=Math.floor(i)+s;l+=1)for(let f=Math.floor(a)-s+1;f<=Math.floor(a)+s;f+=1){if(f<0||l<0||f>=t.width||l>=t.height)continue;let u=t.values[l*t.width+f],h=(f-a)**2+(l-i)**2;Number.isFinite(u)&&h<c&&([o,c]=[u,h])}return o}function Nb(t){let e=new Map;for(let s of t.analytic.slices){if(!s.field||!(s.role===void 0||s.role==="copper"))continue;let r=e.get(s.layerId);(!r||s.z>r.z)&&e.set(s.layerId,s)}return[...e.values()].map(s=>({slice:s,key:s.key,layerId:s.layerId,cells:s.field.values.reduce((r,n)=>r+(Number.isFinite(n)?1:0),0)}))}function Bb(t,e){if(!e)return 0;let s=(t||[]).find(r=>r?.name===e)||(t||[]).find(r=>(r?.aliases||[]).includes(e));return s&&Number(s.id)||0}var Ib=48,kS=70,_b=2e-6,SS=.95;function ES(t,e,s,{spacingMm:r=null,floor:n=.001,density:a=kS,width:i=.07,minLength:o=.3}={}){let c=t.filter(w=>w.role==="copper"&&e.has(w.key)&&s.has(w.key)&&w.face===(w.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((w,v)=>[Math.min(w[0],v.bounds[0]),Math.min(w[1],v.bounds[1]),Math.max(w[2],v.bounds[2]),Math.max(w[3],v.bounds[3])],[1/0,1/0,-1/0,-1/0]),f=r||Math.max(l[2]-l[0],l[3]-l[1])/a,u=[];for(let w of c){let[v,x]=[e.get(w.key),s.get(w.key)],[E,S,T,R]=w.bounds;for(let _=l[0]+Math.ceil((E-l[0])/f)*f+f/2;_<=T;_+=f)for(let I=l[1]+Math.ceil((S-l[1])/f)*f+f/2;I<=R;I+=f){let N=El(v,[_,I],!0),C=El(x,[_,I],!0),B=Math.hypot(N,C);B>0&&u.push({face:w,x:_,y:I,jx:N,jy:C,size:B})}}let h=u.map(w=>w.size).sort((w,v)=>w-v),y=h.length?h[h.length-1]:0,b=h.length?h[Math.min(h.length-1,Math.floor(SS*h.length))]:0,d=u.filter(w=>w.size>=n*b),g=new ArrayBuffer(d.length*Ib),p=new Float32Array(g),m=new Uint32Array(g);return d.forEach((w,v)=>{let x=v*(Ib/4),[E,S]=w.face.offsetLayers||[w.face.layerId,w.face.layerId],T=w.face.bottom?-_b:_b,R=Math.min(1,w.size/b),_=.9*f*(o+(1-o)*Math.sqrt(R))/1e3;p.set([w.x/1e3,-w.y/1e3,w.face.z+T,i*f/1e3,w.jx/w.size,-w.jy/w.size,_,R],x),m.set([E,S,0,0],x+8)}),{data:g,count:d.length,spacingMm:f,max:y,reference:b}}function Il(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let s=t.analytic.style,r=ES(t.analytic.slices,ki(e.x),ki(e.y),{density:s.arrowDensity,width:s.arrowWidth,minLength:s.arrowMinLength});return t.analytic.setArrows(r),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:r.max,reference:r.reference,spacingMm:r.spacingMm},{count:r.count,max:r.max,reference:r.reference,spacingMm:r.spacingMm}}function Ob(t,e){let s=t.analytic.style,r=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(a=>s[a]!==r[a])&&t.vectorInput&&Il(t,t.vectorInput),r}function Pb(t,e){for(let s of t?.chunks||[]){let r=Number(s.first_operation_index);if(e>=r&&e<r+Number(s.operation_count||0))return s.slice_key}return null}function ji(t,e,s,r=null,n=null,a=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||r&&o.key!==r||n&&!n.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],f=o.z+.5*((s?.[c]||0)+(s?.[l]||0)),u=(f-e.origin[2])/e.direction[2];if(!r&&!(u>0)||i&&u>=i.t)continue;let h=[e.origin[0]+u*e.direction[0],e.origin[1]+u*e.direction[1],f],y=[h[0]*1e3,-h[1]*1e3],b=El(o.field,y);!Number.isFinite(b)&&a>0&&(b=MS(o.field,y,a)),Number.isFinite(b)&&(i={t:u,value:b,sliceKey:o.key,boardMm:y,world:h})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function _l(t,e,s=null){let r=t.overlay,n=r?.kind==="operation_values"?r.values[e]:r?.barrels?.[e],a=r?.kind!=="operation_values"&&Number.isFinite(n)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=r?.kind==="operation_values"||a?n:s?.value;return a&&(s={...s,sliceKey:"via barrel"}),{operationIndex:e,featureId:await Li(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:r.quantity,units:r.units}:{},...s?{sliceKey:s.sliceKey,boardMm:s.boardMm,world:s.world}:{}}}var AS=2048,TS=.22,Fb=2,Lb=1024,jb=160;function IS(t,e,s){let r=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),n=new Int32Array(e*s),a=0,i=0;for(let o=0;o<r.length;o+=1)Number.isFinite(r[o])&&(n[i++]=o);for(;a<i;){let o=n[a++],c=o%e,l=(o-c)/e;for(let[f,u]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(f<0||u<0||f>=e||u>=s)continue;let h=u*e+f;Number.isFinite(r[h])||(r[h]=r[o],n[i++]=h)}}return r}function _S(t,e,s){let[r,n,a,i]=t,o=(a-r)/1e3,c=(i-n)/1e3,l=(r+a)/2e3,f=-(n+i)/2e3,u=s-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/u,0,-2*l/o,-2*f/c,-e/u,1])}function RS(t,e=AS){let s=t[2]-t[0],r=t[3]-t[1],n=e/Math.max(s,r,1e-9);return[Math.max(1,Math.round(s*n)),Math.max(1,Math.round(r*n))]}var CS=`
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
`,Ui=`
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
`,Rt=64,NS=`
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
${Ui.slice(Ui.indexOf("fn cell("),Ui.indexOf("struct ReliefOut"))}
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
`,BS=`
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
`,Di=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:jb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(jb),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:Ui.replace("PALETTE",BS).replace("PATCH_SIZE",String(Rt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:NS});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=Rt+1,s=new Uint16Array(Rt*Rt*6),r=0;for(let n=0;n<Rt;n+=1)for(let a=0;a<Rt;a+=1){let i=n*e+a;s.set([i,i+1,i+e,i+e,i+1,i+e+1],r),r+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:s.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,s),this.patchIndexBuffer}computeGrid(){let[e,s]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*s*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let r=this.gridPipeline(),n=this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),a=this.device.createCommandEncoder(),i=a.beginComputePass({label:"relief-grid"});i.setPipeline(r),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(s/8)),i.end(),this.device.queue.submit([a.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:CS});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:s,netId:r=0,heightShare:n=TS}={}){let a=this.maskKey,i=this.mask&&a?.slices===this.analytic.slices&&a.nets===this.analytic.netsBuffer&&a.layer===e?.layerId&&a.net===r,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[f,u]=RS(l);if(o)this.mask=o;else{let m=this.renderMask(e.layerId,l,f,u);this.mask=this.filterMask(m,f,u,r),m.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:r}}let h=IS(c.values,c.width,c.height),y=Float32Array.from(h,m=>Number.isFinite(m)?m:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},y,{bytesPerRow:c.width*4},[c.width,c.height]);let[b,d]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],g=Math.max(l[2]-l[0],l[3]-l[1])/1e3,p=[Math.min(Lb,Math.max(2,Math.ceil((l[2]-l[0])/b*Fb)+1)),Math.min(Lb,Math.max(2,Math.ceil((l[3]-l[1])/d*Fb)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=g*n,this.grid=p,this.vertexCount=(p[0]-1)*(p[1]-1)*6,this.params={field:c,pitch:[b,d],range:s||[0,1]},this.computeGrid(),this.patches=Math.ceil((p[0]-1)/Rt)*Math.ceil((p[1]-1)/Rt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let s=this.analytic.slices.filter(a=>a.layerId===e.layerId&&(a.role===void 0||a.role==="copper")),r=(s.length?s:[e]).map(a=>a.bounds),n=.05;return[Math.min(...r.map(a=>a[0]))-n,Math.min(...r.map(a=>a[1]))-n,Math.max(...r.map(a=>a[2]))+n,Math.max(...r.map(a=>a[3]))+n]}renderMask(e,s,r,n){let{analytic:a,renderer:i,device:o}=this,c=a.extent,l=(c?.[0][2]??-.01)-.001,f=(c?.[1][2]??.01)+.001,u=_S(s,l,f),h=o.createTexture({label:"relief-pick",size:[r,n],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),y=o.createTexture({label:"relief-pick-depth",size:[r,n],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),b={view:y.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let d=o.createCommandEncoder(),g=d.beginRenderPass({colorAttachments:[{view:h.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b}),p=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(u,0,0,0,0),i.stencil&&g.setStencilReference(1),a.encodeInto(g,null,new Set([e]),!0,{matrix:u,showBoard:!1})}finally{i.innerCopperMode=p}return g.end(),o.queue.submit([d.finish()]),y.destroy(),h}filterMask(e,s,r,n){let{device:a}=this,i=a.createTexture({label:"relief-mask",size:[s,r],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=a.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});a.queue.writeBuffer(o,0,new Uint32Array([n>>>0,0,0,0]));let c=this.netPipeline(),l=a.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),f=a.createCommandEncoder(),u=f.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return u.setPipeline(c),u.setBindGroup(0,l),u.draw(3),u.end(),a.queue.submit([f.finish()]),o.destroy(),i}encode(e,s){return this.ready?(this.writeUniform(s),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(Rt*Rt*6,this.patches),1):0}writeUniform(e){let s=new Float32Array(this.scratch),r=new Uint32Array(this.scratch);s.set(e,0),s.set(this.boundsMm,16),s.set(this.params.field.originMm,20),s.set(this.params.pitch,22),r[24]=this.params.field.width,r[25]=this.params.field.height,r[26]=this.grid[0],r[27]=this.grid[1],s.set(this.params.range,28),s[30]=this.base,s[31]=this.height,s.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,s,r,n]=this.boundsMm;return[e/1e3,-n/1e3,this.base,r/1e3,-s/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var OS="PRSMSH01",PS="prism.sim.mesh-pack",FS=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Db(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let s=0;s<8;s+=1)if(e[s]!==OS.charCodeAt(s))return!1;return!0}async function LS(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Db(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let s=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(s).arrayBuffer()}function jS(t){let e=new Uint8Array(t);if(!Db(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let s=new DataView(t).getUint32(8,!0),r=JSON.parse(new TextDecoder().decode(e.subarray(12,12+s)));if(r.schema!==PS)throw new Error(`unexpected schema ${r.schema}`);if(r.version!=="a0")throw new Error(`unsupported mesh pack version ${r.version}`);let n=Math.ceil((12+s)/8)*8,a=(x,E,S,T)=>{let R=Number(E?.offset);if(!Number.isInteger(R)||R<0||R%8)throw new Error(`${T}: offset ${E?.offset} is not 8-aligned`);let _=n+R+S*x.BYTES_PER_ELEMENT;if(_>t.byteLength)throw new Error(`${T}: runs past the data (${_} > ${t.byteLength})`);return new x(t,n+R,S)},i=Cn(r.nodes,"nodes"),o=r.triangles||!r.quads?Cn(r.triangles,"triangles"):0,c=r.quads?Cn(r.quads,"quads"):0,l=o+c,f=a(Int32Array,r.nodes,i*2,"nodes"),u=r.triangles?a(Uint32Array,r.triangles,o*3,"triangles"):new Uint32Array(0);zi(u,i,"triangles");let h=c?a(Uint32Array,r.quads,c*4,"quads"):new Uint32Array(0);zi(h,i,"quads");let y=(x,E)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${E} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:a(Float32Array,x,l,`${E} ${x.name}`)}},b=(x,E)=>{let S=Cn(x.piece_vertices,`${E} piece_vertices`),T=Cn(x.piece_triangles,`${E} piece_triangles`),R={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:a(Int32Array,x.piece_vertices,S*2,`${E} piece_vertices`),triangles:a(Uint32Array,x.piece_triangles,T*3,`${E} piece_triangles`),element:a(Uint32Array,x.piece_element,T,`${E} piece_element`),piece:x.piece_id?a(Uint32Array,x.piece_id,T,`${E} piece_id`):null,pieceCount:T,vertexCount:S};return zi(R.triangles,S,`${E} piece_triangles`),zi(R.element,l,`${E} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(R.exactAreaNm2=Number(x.exact_area_nm2)),R.fields=(x.element_fields||[]).map(_=>y(_,`${E} element field`)),R.elementBase=0,R},d=(r.layers||[]).map((x,E)=>b(x,`layers[${E}] (${x.slice_key}, ${x.net_key})`)),g=r.domain?b({slice_key:"",net_key:"",...r.domain},"domain"):null,p=(r.element_fields||[]).map(x=>y(x,"element field")),m=new Uint32Array(l+1);for(let x=0;x<l;x+=1)m[x+1]=m[x]+(x<o?3:4);let w=new Uint32Array(u.length+h.length);w.set(u,0),w.set(h,u.length);let v=[...new Set(d.map(x=>x.sliceKey))];return{header:r,buffer:t,dataStart:n,nodes:f,triangles:u,quads:h,corners:w,cornerStart:m,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:r.group==null?null:String(r.group),edgeRanges:v.map(x=>({sliceKey:x,first:0,count:l})),layers:d,domain:g,fields:p,markers:(r.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function Cn(t,e){let s=Number(t?.count);if(!Number.isInteger(s)||s<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return s}function zi(t,e,s){for(let r=0;r<t.length;r+=1)if(t[r]>=e)throw new Error(`${s}: index ${t[r]} at ${r} is out of range (${e})`)}async function zb(t){return jS(await LS(t))}function Ub(t){let e=1/0,s=-1/0;for(let r=0;r<t.length;r+=1){let n=t[r];n<e&&(e=n),n>s&&(s=n)}return e<=s?[e,s]:null}function US(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:s}=t,r=0;for(let n=0;n+2<s.length;n+=3){let a=2*s[n],i=2*s[n+1],o=2*s[n+2];r+=Math.abs((e[i]-e[a])*(e[o+1]-e[a+1])-(e[o]-e[a])*(e[i+1]-e[a+1]))}return r*5e-13}function Gb(t,e){let{header:s}=t;return{key:e,label:s.label??"",run:s.run??null,pass:s.pass??null,kind:s.kind??null,bundleSha256:s.bundle_sha256??null,producer:s.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((r,n)=>r+n.pieceCount,0),layers:t.layers.map(r=>({sliceKey:r.sliceKey,netKey:r.netKey,pieceTriangles:r.pieceCount,areaMm2:US(r),fields:(r.fields||[]).map(n=>n.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:Nn(t),markers:t.markers.length,summary:s.summary??null}}function pr(t,e){return t.fields.find(s=>s.name===e)||null}function Kb(t,e,{count:s=20,order:r=null}={}){let n=pr(t,e),a=(r||FS[e]||"descending")==="ascending",i=n?[{values:n.values,base:0,layer:null}]:KS(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(a?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,s))}function Vb(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function Hb(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function DS(t,e){return Hb(t,e).map(s=>[t.nodes[s*2],t.nodes[s*2+1]])}function Cl(t,e){if(!(e>=0&&e<t.elementCount))return null;let s=DS(t,e),r={};for(let l of t.fields){let f=l.values[e];r[l.name]=Number.isFinite(f)?f:null}let n=[];for(let l of t.layers){let f=e-(l.elementBase||0);if(!l.fields?.length||f<0||f>=l.fields[0].values.length)continue;let u=Object.fromEntries(l.fields.map(h=>[h.name,Number.isFinite(h.values[f])?h.values[f]:null]));Object.values(u).some(h=>h!==null)&&n.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:u})}let a=s.map(l=>l[0]),i=s.map(l=>l[1]),o=l=>l.reduce((f,u)=>f+u,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:Hb(t,e),cornersMm:s.map(([l,f])=>[l/1e6,f/1e6]),centroidMm:[o(a),o(i)],boundsMm:[Math.min(...a)/1e6,Math.min(...i)/1e6,Math.max(...a)/1e6,Math.max(...i)/1e6],fields:r,...n.length?{layers:n}:{},units:Object.fromEntries(Nn(t).map(l=>[l.name,l.unit]))}}function Rl(t,e,s,r,n,a){return(s-t)*(a-e)-(r-e)*(n-t)}function qb(t,e,s,r,n,a,i,o){let c=Rl(t,e,s,r,i,o),l=Rl(s,r,n,a,i,o),f=Rl(n,a,t,e,i,o),u=c<0||l<0||f<0,h=c>0||l>0||f>0;return!(u&&h)}function zS(t,e,s,r){let n=1/0,a=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<n&&(n=t[x]),t[x]>i&&(i=t[x]),t[x+1]<a&&(a=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(n<=i)||!r)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-n),l=Math.max(1,o-a),f=Math.max(1,Math.sqrt(c*l*2/r)),u=Math.min(4096,Math.max(1,Math.ceil(c/f))),h=Math.min(4096,Math.max(1,Math.ceil(l/f))),y=c/u,b=l/h,d=new Int32Array(r*4),g=new Uint32Array(u*h+1),p=(x,E,S,T)=>Math.min(T-1,Math.max(0,Math.floor((x-E)/S)));for(let x=0;x<r;x+=1){let E=1/0,S=1/0,T=-1/0,R=-1/0;for(let B=s[x];B<s[x+1];B+=1){let P=t[e[B]*2],F=t[e[B]*2+1];P<E&&(E=P),P>T&&(T=P),F<S&&(S=F),F>R&&(R=F)}let _=p(E,n,y,u),I=p(T,n,y,u),N=p(S,a,b,h),C=p(R,a,b,h);d.set([_,I,N,C],x*4);for(let B=N;B<=C;B+=1)for(let P=_;P<=I;P+=1)g[B*u+P+1]+=1}for(let x=1;x<g.length;x+=1)g[x]+=g[x-1];let m=g.slice(),w=g.slice(0,u*h),v=new Uint32Array(m[u*h]);for(let x=0;x<r;x+=1){let[E,S,T,R]=d.subarray(x*4,x*4+4);for(let _=T;_<=R;_+=1)for(let I=E;I<=S;I+=1)v[w[_*u+I]++]=x}return{x0:n,y0:a,sx:y,sy:b,nx:u,ny:h,start:m,cells:v}}function Wb(t,e,s,r=null){t.grid??=zS(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:n,nodes:a,corners:i,cornerStart:o}=t;if(!n.nx)return-1;let c=(e-n.x0)/n.sx,l=(s-n.y0)/n.sy;if(!(c>=0&&l>=0&&c<=n.nx&&l<=n.ny))return-1;let f=Math.min(n.ny-1,Math.floor(l))*n.nx+Math.min(n.nx-1,Math.floor(c));for(let u=n.start[f];u<n.start[f+1];u+=1){let h=n.cells[u],y=o[h],b=i[y]*2;for(let d=y+1;d+1<o[h+1];d+=1){let g=i[d]*2,p=i[d+1]*2;if(qb(a[b],a[b+1],a[g],a[g+1],a[p],a[p+1],e,s)&&(!r||r(h)))return h}}return-1}function GS(t,e){if(t.byElement)return t.byElement;let s=new Uint32Array(e+1);for(let a=0;a<t.pieceCount;a+=1)s[t.element[a]+1]+=1;for(let a=1;a<s.length;a+=1)s[a]+=s[a-1];let r=s.slice(0,e),n=new Uint32Array(t.pieceCount);for(let a=0;a<t.pieceCount;a+=1)n[r[t.element[a]]++]=a;return t.byElement={start:s,items:n},t.byElement}function Xb(t,e,s,r,n){let{start:a,items:i}=GS(e,t.elementCount),o=e.vertices;for(let c=a[s];c<a[s+1];c+=1){let l=i[c],f=e.triangles[l*3]*2,u=e.triangles[l*3+1]*2,h=e.triangles[l*3+2]*2;if(qb(o[f],o[f+1],o[u],o[u+1],o[h],o[h+1],r,n))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function $b(t){let e=[];for(let s of[...t.layers.map(r=>r.sliceKey),...t.markers.flatMap(r=>r.sliceKeys)])e.includes(s)||e.push(s);return e}function Yb(t){return[...new Set(t.layers.map(e=>e.netKey))]}function Jb(t){if(t.length===1)return t[0].pack;let e=t.reduce((p,{pack:m})=>p+m.nodeCount,0),s=t.reduce((p,{pack:m})=>p+m.elementCount,0),r=t.reduce((p,{pack:m})=>p+m.corners.length,0),n=new Int32Array(e*2),a=new Uint32Array(r),i=new Uint32Array(s+1),o=[];for(let{pack:p}of t)for(let m of p.fields)o.some(w=>w.name===m.name)||o.push({name:m.name,unit:m.unit});let c=o.map(({name:p,unit:m})=>({name:p,unit:m,values:new Float32Array(s).fill(NaN)})),l=[],f=[],u=[],h=[],y=0,b=0,d=0;for(let{key:p,pack:m}of t){n.set(m.nodes,y*2);for(let w=0;w<m.corners.length;w+=1)a[d+w]=m.corners[w]+y;for(let w=0;w<m.elementCount;w+=1)i[b+w+1]=d+m.cornerStart[w+1];for(let w of m.fields)c.find(v=>v.name===w.name).values.set(w.values,b);for(let w of m.layers){let v=new Uint32Array(w.element.length);for(let x=0;x<v.length;x+=1)v[x]=w.element[x]+b;l.push({...w,element:v,elementBase:b+w.elementBase,byElement:void 0,source:p})}f.push(...m.markers);for(let w of m.edgeRanges)u.push({...w,first:w.first+b});h.push({key:p,elementBase:b,elementCount:m.elementCount}),y+=m.nodeCount,b+=m.elementCount,d+=m.corners.length}let g=t[0].pack;return{header:{...g.header,label:g.header.group?`group ${g.header.group}`:g.header.label},nodes:n,corners:a,cornerStart:i,nodeCount:e,elementCount:s,group:g.group,edgeRanges:u,layers:l,domain:null,fields:c,markers:f,sources:h}}function KS(t,e){return t.layers.map(s=>({layer:s,field:s.fields?.find(r=>r.name===e)||null})).filter(s=>s.field)}function Nn(t){let e=t.fields.map(s=>({name:s.name,unit:s.unit,scope:"element",range:Ub(s.values)}));for(let s of t.layers)for(let r of s.fields||[]){let n=e.find(i=>i.name===r.name),a=Ub(r.values);n?n.scope==="layer"&&a&&(n.range=n.range?[Math.min(n.range[0],a[0]),Math.max(n.range[1],a[1])]:a):e.push({name:r.name,unit:r.unit,scope:"layer",range:a})}return e}var VS=2e-6,HS=3e-6,Qb=3e38,Gi=4294967295,Zb=192,Bl=pt,Nl=48,qS=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:zs.fieldColormap,range:null,threshold:null});function br(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function eg(t={},e=qS,s=null){let r={...e,...t||{}};if(on(r.colormap),br(r.edgeColor),br(r.highlight),br(r.copperEdgeColor),r.edges===!0&&(r.edges="copper"),r.edges===!1&&(r.edges="off"),!["off","copper","all"].includes(r.edges))throw new TypeError(`edges must be off, copper or all, not ${r.edges}`);if(!["layers","domain","none"].includes(r.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${r.pieces}`);for(let n of["edgeWidth","edgeFadePx"]){if(!(Number(r[n])>=0&&Number(r[n])<=32))throw new RangeError(`${n} must be in [0, 32]`);r[n]=Number(r[n])}if(r.edgeOpacity=Math.min(1,Math.max(0,Number(r.edgeOpacity))),r.range!=null&&!(Array.isArray(r.range)&&r.range.length===2&&r.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(r.threshold!=null){let{value:n,hide:a="below",field:i=null}=r.threshold;if(!Number.isFinite(Number(n)))throw new TypeError("threshold.value must be a number");if(a!=="below"&&a!=="above")throw new TypeError("threshold.hide is below or above");r.threshold={value:Number(n),hide:a,field:i??null}}if(s){for(let n of[r.colorBy,r.threshold&&(r.threshold.field??r.colorBy)])if(n&&!Nn(s).some(a=>a.name===n))throw new Error(`the mesh pack has no element field ${n}`);if(r.threshold&&!(r.threshold.field??r.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return r}function WS(t){let e=Uo[t%Uo.length],s=[.86,.87,.88];return e.map((r,n)=>r*.3+s[n]*.7)}function XS(t,e){let s=new Map;for(let r of t){let n=(e||[]).filter(f=>f.key===r&&(f.role===void 0||f.role==="copper"));if(!n.length)continue;let a=n[0],i=!!a.bottom,o=i?-1:1,c=i?a.zBottom??Math.min(...n.map(f=>f.z)):a.zTop??Math.max(...n.map(f=>f.z)),l=0;if(a.outer)for(let f of e)(f.role==="mask"||f.role==="paste"||f.role==="silk")&&!!f.faceDown===i&&(l=Math.max(l,o*(f.z-c)));s.set(r,{layerId:Number(a.layerId),face:c,sign:o,coat:l})}return s}var $S=`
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

const PALETTE = ${Bl}u;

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
`,YS={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},Ki=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=eg(),this.selected=-1,this.viewScratch=new ArrayBuffer(Zb),this.view=this.device.createBuffer({label:"mesh-view",size:Zb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([Qb,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=or(this.style.colormap,pt)}get shown(){return!!this.pack}storage(e,s){let r=this.device.createBuffer({label:s,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(r,0,e.buffer,e.byteOffset,e.byteLength),r}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:s}=this,r=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:r});let n=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),a=e.createShaderModule({label:"mesh",code:$S}),i=(o,c,l,{blend:f=!1,depthWrite:u=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:n,vertex:{module:a,entryPoint:c},fragment:{module:a,entryPoint:l,targets:[{format:s.format,...f?{blend:YS}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:s.depthFormat,depthWriteEnabled:u,depthCompare:"greater-equal"},multisample:{count:s.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=$b(e);let s=Yb(e),r=d=>(this.buffers.push(d),d);this.nodes=r(this.storage(e.nodes,"mesh-nodes"));let n=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);n.set(e.cornerStart,0),n.set(e.corners,e.cornerStart.length),n.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=r(this.storage(n,"mesh-element-data"));let a=JS(e);this.outlineStart=a.start,this.outlineCorners=r(this.storage(a.corners,"mesh-outline-corners")),this.outlineOwners=r(this.storage(a.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(d=>({slot:this.slices.indexOf(d.sliceKey),first:a.start[d.first]*3,count:(a.start[d.first+d.count]-a.start[d.first])*3}));let i=e.layers.map(d=>({...d,tint:WS(s.indexOf(d.netKey))}));if(e.domain)for(let d of this.slices)i.push({...e.domain,sliceKey:d,tint:[.78,.79,.8],domain:!0});let o=i.reduce((d,g)=>d+g.vertices.length,0),c=i.reduce((d,g)=>d+g.triangles.length,0),l=new Int32Array(o),f=new Uint32Array(c),u=new Uint32Array(c/3);this.layers=[];let h=0,y=0;for(let d of i){l.set(d.vertices,h);let g=h/2;for(let m=0;m<d.triangles.length;m+=1)f[y+m]=d.triangles[m]+g;let p=QS(d,e);for(let m=0;m<d.element.length;m+=1)u[y/3+m]=(d.element[m]|p[m]<<29)>>>0;this.layers.push({sliceKey:d.sliceKey,tint:d.tint,domain:!!d.domain,fields:d.domain?[]:d.fields||[],elementBase:d.elementBase||0,first:y,count:d.triangles.length}),h+=d.vertices.length,y+=d.triangles.length}this.pieceVertices=r(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=r(this.storage(f,"mesh-piece-triangles")),this.pieceOwners=r(this.storage(u,"mesh-piece-owners"));let b=[];for(let d of e.markers)for(let g of d.sliceKeys)b.push(d.x*1e-9,-d.y*1e-9,d.radius*1e-9,this.slices.indexOf(g));this.ringCount=b.length/4,this.rings=r(this.storage(Float32Array.from(b),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(Nl/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=r(this.device.createBuffer({label:"mesh-table",size:Bl*16+Math.max(Nl,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let s=eg(e,this.style,this.pack),r=s.colormap!==this.style.colormap;return this.style=s,r&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=or(this.style.colormap,pt),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let s=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],r=s.reduce((o,{field:c})=>o+c.values.length,0),n=new Float32Array(r+4).fill(Qb),a=new Map,i=0;for(let{field:o,layer:c}of s){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(n[i+l]=o.values[l]);a.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(n,"mesh-values"),bases:a,vertexBase:r},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,s){return(s?this.values?.bases.get(`${e}:${s}`):void 0)??Gi}scopeOf(e){return!e||!this.pack?null:pr(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:s}=this.style;return!e||!this.pack?[0,1]:s||Nn(this.pack).find(r=>r.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:s}=this.style;return e?e.field??s:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let s=(r,n,a)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,r,n,a,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:s(this.nodes,this.outlineCorners,this.outlineOwners),pieces:s(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=XS(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(s=>!e.has(s))}sliceZ(e,s,r=!0){let n=this.slicePlacements().get(e);if(!n)return null;let a=s?.[n.layerId]||0;return n.face+a+n.sign*(n.coat+(r?HS:VS))}sliceShown(e,s){let r=this.slicePlacements().get(e);return!!r&&(!s||s.has(r.layerId))}encode(e,s,r,n){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let a=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=Nl/4,f=new Set,u=(E,S,T,R,_,I)=>{let N=E*l;o.set([S??0,T??0,R?1:0,0],N),o.set(_,N+4),c.set(I,N+8)};this.slices.forEach((E,S)=>{let T=this.sliceShown(E,n);u(S,this.sliceZ(E,r,!1),this.sliceZ(E,r,!0),T,[0,0,0,0],[Gi,Gi,0,0]),T&&f.add(S)});let h=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,y=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,b=[],d=i.pieces==="none"?"layers":i.pieces,g=i.pieces!=="none",p=g||i.edges!=="off";this.layers.forEach((E,S)=>{let T=this.slices.length+S,R=p&&d===(E.domain?"domain":"layers")&&this.sliceShown(E.sliceKey,n);u(T,this.sliceZ(E.sliceKey,r,!1),0,R,[...E.tint,1],[this.layerBase(S,h),this.layerBase(S,y),E.elementBase,g?1:0]),R&&E.count&&b.push({slot:T,layer:E})}),this.device.queue.writeBuffer(this.table,Bl*16,o),this.writeView(s,{colorLayer:h,limitLayer:y});let m=0,w=0;if(b.length){e.setPipeline(a.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:E,layer:S}of b)e.draw(S.count,1,S.first,E),m+=1,w+=S.count/3}let v=i.edges==="all"?this.edgeRanges.filter(E=>f.has(E.slot)&&E.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let E=this.outlineStart[x]*3,S=(this.outlineStart[x+1]-this.outlineStart[x])*3;v=this.pack.edgeRanges.filter(R=>x>=R.first&&x<R.first+R.count).map(R=>({slot:this.slices.indexOf(R.sliceKey),first:E,count:S})).filter(R=>f.has(R.slot))}if(v.length){e.setPipeline(a.elements),e.setBindGroup(0,this.bindGroups.elements);for(let E of v)e.draw(E.count,1,E.first,E.slot),m+=1,w+=E.count/3}return i.markers&&this.ringCount&&f.size&&(e.setPipeline(a.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),m+=1,w+=this.ringCount*2),{draws:m,triangles:w}}writeView(e,{colorLayer:s=null,limitLayer:r=null}={}){let n=new Float32Array(this.viewScratch),a=new Uint32Array(this.viewScratch),{style:i}=this;n.fill(0),n.set(e,0),n.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),n[18]=i.edgeWidth,n[19]=i.edgeFadePx,n.set([...br(i.edgeColor),i.edgeOpacity],20),n.set([...br(i.highlight),1],24),n.set(this.colorRange(),28),n[30]=i.threshold?.value??0,a[31]=this.selected>=0?this.selected:Gi,a[32]=i.colorBy?s?3:1:0,a[33]=i.threshold?i.threshold.hide==="above"?2:1:0,a[34]=this.fieldBase(s?null:i.colorBy),a[35]=this.fieldBase(r?null:this.thresholdField()),a[36]=this.values?.vertexBase??0,a[37]=r?1:0,a[38]={off:0,copper:1,all:2}[i.edges],a[39]=this.elementBases?.corners??0,n.set([...br(i.copperEdgeColor),.95],40),a[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let s of this.buffers)e+=s.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function JS(t){let{corners:e,cornerStart:s,elementCount:r}=t,n=new Uint32Array(r+1);for(let c=0;c<r;c+=1)n[c+1]=n[c]+(s[c+1]-s[c]-2);let a=n[r],i=new Uint32Array(a*3),o=new Uint32Array(a);for(let c=0;c<r;c+=1){let l=s[c],f=s[c+1]-l,u=n[c];if(f===3){i.set(e.subarray(l,l+3),u*3),o[u]=(c|7<<29)>>>0;continue}let[h,y,b,d]=e.subarray(l,l+4);i.set([h,y,b],u*3),o[u]=(c|5<<29)>>>0,u+=1,i.set([h,b,d],u*3),o[u]=(c|3<<29)>>>0}return{start:n,corners:i,owners:o}}function QS(t,e){let{vertices:s,triangles:r,element:n}=t,a=r.length/3,i=new Int32Array(s.length/2),o=new Map;for(let h=0;h<i.length;h+=1){let y=`${s[h*2]},${s[h*2+1]}`,b=o.get(y);b===void 0&&o.set(y,b=o.size),i[h]=b}let c=o.size+1,l=(h,y)=>i[h]<i[y]?i[h]*c+i[y]:i[y]*c+i[h],f=new Map;for(let h=0;h<a;h+=1)for(let y=0;y<3;y+=1){let b=l(r[h*3+(y+1)%3],r[h*3+(y+2)%3]);f.set(b,(f.get(b)||0)+1)}let u=new Uint8Array(a);for(let h=0;h<a;h+=1){let y=n[h];for(let b=0;b<3;b+=1){let d=r[h*3+(b+1)%3],g=r[h*3+(b+2)%3];f.get(l(d,g))===1&&(ZS(e,y,s[d*2],s[d*2+1],s[g*2],s[g*2+1])||(u[h]|=1<<b))}}return u}function ZS(t,e,s,r,n,a){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,f=t.corners[i+(c+1)%o]*2,[u,h,y,b]=[t.nodes[l],t.nodes[l+1],t.nodes[f],t.nodes[f+1]],d=Math.hypot(y-u,b-h)||1,g=(p,m)=>Math.abs((y-u)*(m-h)-(b-h)*(p-u))/d;if(g(s,r)<=2&&g(n,a)<=2)return!0}return!1}function tg(t){let e=new Map,s=null,r={},n=-1,a=null,i=d=>{let g=e.get(d);return g?.group?[...e].filter(([,p])=>p.group===g.group).map(([p,m])=>({key:p,pack:m})):[{key:d,pack:g}]},o=()=>{let d=t.renderer();return d?(d.meshOverlay??=new Ki(d),d.meshOverlay):null},c=()=>s?a:null,l=d=>{let g=e.get(d);if(!g)return null;let p=Gb(g,d),m=o(),w=g.group?i(d).map(E=>E.key):null,v=d===s||!!(s&&w?.includes(s)),x=v&&m?.pack?Object.fromEntries([...m.slicePlacements()].map(([E,S])=>[E,S.layerId])):null;return{...p,groupMembers:w,shown:v,sliceLayers:x,unmatchedSlices:d===s&&m?m.unmatchedSlices():null}},f=()=>{let d=o(),g=c();if(!d||!g)return[];let p=t.visibleLayers();return d.slices.filter(m=>d.sliceShown(m,p))},u=d=>{let g=o(),p=g?.style.threshold,m=g?.thresholdField();if(!p||!m||!pr(d,m))return null;let w=pr(d,m).values;return v=>Vb(p,w[v])},h=(d,g,p=null)=>{let m=Cl(d,g);return m?{pack:s,...m,...p?{sliceKey:p}:{}}:null},y=d=>{n=Number.isInteger(d)?d:-1,o()?.setSelection(n)},b=d=>{let g=o();if(s=d!=null&&e.has(String(d))?String(d):null,n=-1,a=s?Jb(i(s)):null,!g)return s?l(s):null;if(g.setPack(c()),s)try{g.setStyle(r)}catch{r={},g.setStyle({colorBy:null,threshold:null,range:null})}return s?l(s):null};return{async loadMeshPack(d,{key:g=null}={}){let p=await zb(d instanceof Uint8Array?d:new Uint8Array(d)),m=String(g??(p.header.label||`mesh ${e.size+1}`));e.set(m,p);let w=s&&p.group&&e.get(s)?.group===p.group;return(m===s||w)&&b(s),l(m)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:b,setMeshStyle(d){r={...r,...d||{}};let g=o();return!g||!c()?{...r}:g.setStyle(d||{})},setMeshSelection:y,meshElement(d){let g=c();return g?h(g,Number(d)):null},meshElementAt(d,g){let p=c(),m=o(),w=p&&m?t.worldRay(d,g):null;if(!w||Math.abs(w.direction[2])<1e-12)return null;let v=t.layerOffsets(),x=f().map(S=>({key:S,t:(m.sliceZ(S,v)-w.origin[2])/w.direction[2]})).filter(S=>S.t>0).sort((S,T)=>S.t-T.t),E=u(p);for(let{key:S,t:T}of x){let R=(w.origin[0]+T*w.direction[0])*1e9,_=-(w.origin[1]+T*w.direction[1])*1e9,I=p.edgeRanges.filter(P=>P.sliceKey===S),C=Wb(p,R,_,P=>I.some(F=>P>=F.first&&P<F.first+F.count)&&(!E||E(P)));if(C<0)continue;let B=p.layers.filter(P=>P.sliceKey===S).map(P=>({layer:P,hit:Xb(p,P,C,R,_)})).filter(P=>P.hit).map(({layer:P,hit:F})=>({netKey:P.netKey,piece:F.piece,...P.fields?.length?{fields:Object.fromEntries(P.fields.map(H=>{let $=H.values[C-(P.elementBase||0)];return[H.name,Number.isFinite($)?$:null]}))}:{}}));return{...h(p,C,S),pointMm:[R/1e6,_/1e6],copper:B}}return null},meshWorst({field:d,count:g=20,order:p=null}={}){let m=c();return m?Kb(m,d,{count:g,order:p}):[]},frameMeshElement(d,{context:g=8,spanMm:p=null}={}){let m=c(),w=o(),v=m?Cl(m,Number(d)):null,x=m?m.edgeRanges.filter(F=>Number(d)>=F.first&&Number(d)<F.first+F.count).map(F=>F.sliceKey):[],E=f(),S=x.find(F=>E.includes(F))||x[0]||E[0],T=S?w.sliceZ(S,t.layerOffsets()):null;if(!v||T==null)return!1;let[R,_,I,N]=v.boundsMm,C=(p??Math.max(I-R,N-_)*g)/2,[B,P]=v.centroidMm;return t.frame([(B-C)/1e3,-(P+C)/1e3,T,(B+C)/1e3,-(P-C)/1e3,T]),y(v.index),!0},meshMarkers(){let d=c(),g=o();if(!d||!g)return[];let p=t.layerOffsets(),m=new Set(f());return d.markers.map(w=>{let v=w.sliceKeys.find(E=>m.has(E)),x=v?g.sliceZ(v,p):null;return{...w,client:x==null?null:t.project([w.x*1e-9,-w.y*1e-9,x])}})},meshStats(){let d=t.renderer()?.meshOverlay;return{packs:e.size,shown:s,selection:n,gpuMemoryBytes:d?.gpuMemoryBytes()||0,unmatchedSlices:d?.unmatchedSlices()||[],style:d?.pack?d.style:{...r}}},unloadMeshPack(d){let g=String(d);e.delete(g),g===s&&b(null)}}}var eE=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),tE=30,Bn=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),sg=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function gr(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function sE([t,e,s]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,s,1]}function rE([t,e,s]){return[t,0,0,0,0,e,0,0,0,0,s,0,0,0,0,1]}function Ol(t,e){return gr(sg,gr(t,e))}function rg(t,e){return gr(t,e||eE)}function Vi(t,e){let s=e.minMm,r=e.maxMm.map((n,a)=>Math.max(n-s[a],.2));return gr(sg,gr(t,gr(sE(s),rE(r))))}function ng(t){let e=Number(t?.[2])||0,s=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+s)/2+0,1]}function ag(t,e,s){return t.restricted?"restricted":!t.assetId||!e?"missing":s==="loaded"?null:s==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":Bn[e.status]?e.status:"unknown"}function Pl(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function ig(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&Pl(e)?"load":"keep"}function og(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function nE(t,e){if(!t)return[0,0,0];let s=Number(t.depth)||0,r=t.axis||[0,0,0],n=s*Math.max(0,Math.min(1,Number(e)||0))*tE;return[0,1,2].map(a=>(Number(r[a])||0)*n)}function cg(t,e,s){let r=nE(e,s);if(!r[0]&&!r[1]&&!r[2])return t;let n=[...t];return n[12]+=r[0],n[13]+=r[1],n[14]+=r[2],n}var dg=[.96,.62,.04,1],aE=[.22,.74,.97,1],iE=.45,oE=new Set(["waypoint","branch-point","auto"]),cE=new Set(["bend","clearance"]),Ct=t=>Array.isArray(t)?t:[],xs=t=>Number.isFinite(t),Hi=t=>!!(t&&t.length>=3&&xs(t[0])&&xs(t[1])&&xs(t[2])),ug=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...dg];function lE(t){let e=s=>xs(s)?s:0;return Ct(t).filter(s=>s?.radiusMm>0&&xs(s.radiusMm)).map(s=>({id:String(s.id??""),xMm:e(s.xMm),yMm:e(s.yMm),radiusMm:s.radiusMm,color:ug(s.color),ringMm:e(s.ringMm),layMm:e(s.layMm),phase:e(s.phase),cover:!!s.cover,...typeof s.pattern=="string"?{pattern:s.pattern}:{},...Array.isArray(s.wires)?{wires:s.wires}:{},...Array.isArray(s.trimMm)?{trimMm:s.trimMm.map(e)}:{},...Array.isArray(s.reachMm)?{reachMm:s.reachMm.map(e)}:{},...Array.isArray(s.endsMm)?{endsMm:s.endsMm.map(r=>Hi(r)?r:null)}:{}}))}var dE=.18,lg=.12;function fg(t,e){let{selected:s,lit:r}=e??{},n=`${t.harness}/${t.strand??t.id}`,a=t.selected||!!(s?.has(n)||s?.has(`${t.harness}/${t.id}`)),i=a?aE:t.color||dg,o=t.preview?iE:xs(i[3])?i[3]:1;if(a)return[i[0],i[1],i[2],o];let c=l=>Ct(t.wires).some(f=>l.has(`${t.harness}/${f}`));return t.cover&&s?.size&&c(s)?o=lg:r&&!(t.strand?r.has(n):!t.cover&&c(r))&&(o=t.cover?lg:dE),[i[0],i[1],i[2],o]}function hg(t){let e=[];for(let s of Ct(t)){let r=s?.harness;if(typeof r=="string")for(let n of Ct(s.segments)){let a=n?.samplesMm;if(!Array.isArray(a)||a.length<6||a.length%3!==0||!a.every(xs))continue;let i=Number(n.radiusMm);i>0&&e.push({harness:r,id:String(n.id??e.length),samplesMm:[...a],radiusMm:i,color:ug(n.color),selected:!!n.selected,preview:!!n.preview,strands:lE(n.strands),nodes:Ct(n.nodes),...Array.isArray(n.leadMm)?{leadMm:n.leadMm.map(o=>xs(o)&&o>0?o:0)}:{},...n.box?.halfMm>0&&Hi(n.box.acrossMm)?{box:{halfMm:Number(n.box.halfMm),acrossMm:n.box.acrossMm}}:{},wires:Ct(n.wires)})}}return e}function pg(t){let e=[],s=[];for(let r of Ct(t)){let n=r?.harness;if(typeof n=="string"){for(let a of Ct(r.handles))Hi(a?.positionMm)&&e.push({harness:n,id:String(a.id??`${n}:handle:${e.length}`),kind:oE.has(a.kind)?a.kind:"waypoint",positionMm:a.positionMm.slice(0,3).map(Number),selected:!!a.selected});for(let a of Ct(r.flags))!Hi(a?.atMm)||!cE.has(a.kind)||s.push({harness:n,id:String(a.id??`${n}:flag:${s.length}`),kind:a.kind,atMm:a.atMm.slice(0,3).map(Number),label:String(a.label??"")})}}return{handles:e,flags:s}}function bg(t,e){return JSON.stringify([!!t,Ct(e)])}var uE=(t,e)=>t.length===e.length&&t.every((s,r)=>Math.abs(s-e[r])<1e-4);function fE(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=[0,1,2,3].reduce((a,i)=>a+t[i*4+n]*e[r*4+i],0);return s}function gg(t,e){let s=new Map,r=new Map((t?.occurrences??[]).map(n=>[n.path,n.harnessMatrix??n.worldMatrix]));for(let n of e?.occurrences??[]){let a=r.get(n.path);a&&n.worldMatrix&&!uE(a,n.worldMatrix)&&s.set(n.path,fE(n.worldMatrix,uc(a)))}return s}function mg(t,e,s){let[r,n,a]=[e[3*s],e[3*s+1],e[3*s+2]];return[0,1,2].map(i=>t[i]*r+t[4+i]*n+t[8+i]*a+t[12+i]-e[3*s+i])}var hE=t=>t*t*(3-2*t);function pE(t,e,s){let r=t.length/3,n=[0];for(let o=1;o<r;o+=1)n.push(n[o-1]+Math.hypot(...[0,1,2].map(c=>t[3*o+c]-t[3*o-3+c])));let a=n[r-1]||1,i=[...t];for(let o=0;o<r;o+=1){let c=hE(n[o]/a);for(let[l,f]of[[e,1-c],[s,c]])l&&f&&mg(l,t,o).forEach((u,h)=>{i[3*o+h]+=f*u})}return i}function yg(t,e){return!e?.size||!Array.isArray(t)?t:t.map(s=>{let r=!1,n=(s.segments??[]).map(a=>{let[i,o]=[0,1].map(l=>e.get(a.ends?.[l])??null);if(!i&&!o)return a;r=!0;let c=(l,f)=>l&&f?f.map((u,h)=>u+mg(l,f,0)[h]):f;return{...a,samplesMm:pE(a.samplesMm,i,o),...a.box?{box:{...a.box,acrossMm:c(i,a.box.acrossMm)}}:{},strands:a.strands?.map(l=>l.endsMm?{...l,endsMm:[c(i,l.endsMm[0]),c(o,l.endsMm[1])]}:l)}});return r?{...s,segments:n}:s})}var qi=class{constructor(e=3){this.atOnce=e,this.waiting=[],this.running=0,this.held=new Set}run(e,s){return new Promise((r,n)=>{this.waiting.push({design:e,task:s,resolve:r,reject:n}),this.next()})}next(){for(;this.running<this.atOnce;){let e=this.waiting.findIndex(({design:r})=>!this.held.has(r));if(e<0)return;let[s]=this.waiting.splice(e,1);this.start(s)}}async start({design:e,task:s,resolve:r,reject:n}){this.running+=1,this.held.add(e);try{await s(),r()}catch(a){n(a)}this.running-=1,this.held.delete(e),this.next()}};var Ll=1e5,bE=10,wg=24,gE=16,mE=12,yE=15,wE=10,Fl=8,vE=2,xE=t=>t<=0?0:t>=1?1:t*t*(3-2*t),vg=(t,e)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),On=t=>t.ringMm>0&&t.layMm>0;function ME(t){let e=[],s=[];for(let d=0;d+2<t.samplesMm.length;d+=3){let g=[t.samplesMm[d],t.samplesMm[d+1],t.samplesMm[d+2]],p=e.length?vg(e[e.length-1],g):0;e.length&&p<1e-6||(s.push(e.length?s[s.length-1]+p:0),e.push(g))}if(e.length<2)return null;let r=s[s.length-1],n=[0,1].map(d=>Math.min(r/4,t.leadMm?.[d]??0)),a=[0,1].map(d=>{let g=d?e[e.length-1]:e[0],p=Math.max(0,...t.strands.map(m=>m.endsMm?.[d]?vg(m.endsMm[d],g):0));return Math.min((r-n[0]-n[1])/3,p?Math.max(yE,1.2*p):wE)}),i=s.map(d=>[d,!0]);for(let d=1;d<=Fl;d+=1)i.push([n[0]+a[0]*d/Fl,!0],[r-n[1]-a[1]*d/Fl,!0]);n.forEach((d,g)=>{d&&i.push([g?r-d:d,!0])});let o=[0,1].map(d=>n[d]||t.strands.some(g=>g.endsMm?.[d])?n[d]+a[d]:0),c=t.strands.filter(On).map(d=>d.layMm);if(c.length)for(let d=Math.min(...c)/mE,g=d;g<r;g+=d)i.push([g,!1]);i.sort((d,g)=>d[0]-g[0]||Number(g[1])-Number(d[1]));let l=[],f=[];for(let[d,g]of i){let p=l.length-1;p>=0&&d-l[p]<.001?f[p]||=g:(l.push(d),f.push(g))}let u=0,h=l.map(d=>{for(;u+2<e.length&&s[u+1]<d;)u+=1;let g=(d-s[u])/(s[u+1]-s[u]);return e[u].map((p,m)=>p+(e[u+1][m]-p)*g)}),y=Gc(h),b=Yh(h);return{points:h,arc:l,coarse:f,length:r,leads:n,fans:a,bare:o,n:b,b:h.map((d,g)=>at(y[g],b[g]))}}function xg(t,e){let s=On(t)?(t.phase||0)+2*Math.PI*e/t.layMm:0;return On(t)?[t.xMm+t.ringMm*Math.cos(s),t.yMm+t.ringMm*Math.sin(s)]:[t.xMm,t.yMm]}var kE=(t,e,[s,r])=>[0,1,2].map(n=>t.points[e][n]+s*t.n[e][n]+r*t.b[e][n]);function SE(t,e,s){let{points:r,arc:n,coarse:a,length:i,leads:o,fans:c,bare:l,n:f,b:u}=t,h=r.length-1,y=s.map((S,T)=>{if(!S)return null;let R=T?h:0,_=S.map((I,N)=>I-r[R][N]);return[f[R],u[R]].map(I=>_[0]*I[0]+_[1]*I[1]+_[2]*I[2])}),b=[0,1].map(S=>Math.max(e.trimMm?.[S]||0,e.cover?l[S]:0)),[d,g]=[b[0],i-b[1]];e.reachMm?[d,g]=e.reachMm[1]?[Math.max(0,i-e.reachMm[1]),i]:[0,Math.min(i,e.reachMm[0])]:g-d<vE&&([d,g]=[i/4,3*i/4]);let p=On(e),m=[],w=(S,T,R,_)=>{let[I,N]=xg(e,S);y.forEach((B,P)=>{let F=B?1-xE(((P?i-S:S)-o[P])/c[P]):0;F&&([I,N]=[I+(B[0]-I)*F,N+(B[1]-N)*F])});let C=(B,P)=>B[T][P]+(B[R][P]-B[T][P])*_;for(let B=0;B<3;B+=1)m.push(C(r,B)+I*C(f,B)+N*C(u,B))},v=S=>{let T=0;for(;T+1<h&&n[T+1]<S;)T+=1;w(S,T,T+1,(S-n[T])/(n[T+1]-n[T]))};d>0&&v(d);let[x,E]=[d>0?d+.001:-1,g<i?g-.001:i+1];for(let S=0;S<=h;S+=1)(p||a[S])&&n[S]>x&&n[S]<E&&w(n[S],S,S,0);return g<i&&v(g),m}var EE=(t,e)=>{let s=t.coarse.filter(Boolean).length;return e.reduce((r,n)=>r+(On(n)?t.arc.length:s),0)};function AE(t){let e=new Map;for(let{tube:r,line:n}of t)n&&[0,n.points.length-1].forEach((a,i)=>{let o=r.nodes?.[i];if(o!=null)for(let c of r.strands){if(c.cover||c.endsMm?.[i])continue;let l=`${o} ${c.id}`;e.set(l,[...e.get(l)??[],kE(n,a,xg(c,n.arc[a]))])}});let s=new Map;for(let[r,n]of e)n.length>1&&s.set(r,[0,1,2].map(a=>n.reduce((i,o)=>i+o[a],0)/n.length));return s}function Mg(t,e=Ll){let s=0,r=t.map(i=>{let o=i.strands?.length?ME(i):null,c=o?EE(o,i.strands):0;return!o||s+c>e?{tube:i,line:null}:(s+=c,{tube:i,line:o})}),n=AE(r),a=[];for(let{tube:i,line:o}of r){if(!o){a.push({...i,ring:i.box?gE:wg,cover:!!i.box,strand:null});continue}for(let c of i.strands){let l=c.cover?[null,null]:[0,1].map(u=>c.endsMm?.[u]??n.get(`${i.nodes?.[u]} ${c.id}`)??null),f=SE(o,c,l);f.length<6||a.push({harness:i.harness,id:i.id,strand:c.cover?null:c.id,wires:c.wires??i.wires,samplesMm:f,radiusMm:c.radiusMm,color:c.color,...c.pattern?{pattern:c.pattern}:{},ring:c.cover?wg:bE,cover:!!c.cover,selected:i.selected,preview:i.preview})}}return{tubes:a,used:s}}function kg(t,e,s,r,{right:n,up:a}){if(!(r>0))return[...t];let i=e/r,o=-s/r;return t.map((c,l)=>c+n[l]*i+a[l]*o)}function Sg(t,e,s=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=s}function Eg({harness:t,target:e,fromMm:s,startPx:r,basis:n,pxPerMm:a}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...s],pointMm:[...s],startPx:[...r],basis:{right:[...n.right],up:[...n.up]},pxPerMm:a,moved:!1}}function Ag(t,e,s=3){if(!t||!t.moved&&!Sg(t.startPx,e,s))return null;let r=kg(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:r},phase:t.moved?"move":"start"}}function Tg(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function TE(t,e,s){let r=e[0]-t[0],n=e[1]-t[1],a=r*r+n*n,i=a>0?Math.max(0,Math.min(1,((s[0]-t[0])*r+(s[1]-t[1])*n)/a)):0;return{t:i,distance:Math.hypot(t[0]+i*r-s[0],t[1]+i*n-s[1])}}function Ig(t,e,s,r,n=5){let a=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),f=l?s([c[0],c[1],c[2]]):null;for(let u=0;u+1<l;u+=1){let h=[c[u*3+3],c[u*3+4],c[u*3+5]],y=s(h);if(f&&y){let{t:b,distance:d}=TE(f,y,e),g=[0,1,2].map(m=>c[u*3+m]+b*(h[m]-c[u*3+m])),p=n+i.radiusMm*r(g);d<=p&&(!a||d<a.distancePx)&&(a={index:o,sample:u,t:b,pointMm:g,distancePx:d})}f=y}}),a}var w3=512*1024*1024;var Xg=230,Ql=document,Kt,V,nt,eo,to,so,po,bo,Ot,$i,jn,Mt,Ge,Xe,IE,Fn,Un,xe,Gl,Me,go,mo,ot,wr,Xs,Nt,Kn,Gt,fe=t=>Ql.querySelector(t),Ws=t=>Ql.querySelectorAll(t);function $g(t=document){Ql=t,Kt=fe("#app"),V=fe("#viewport"),nt=fe("#schematic-viewport"),eo=fe("#schematic-dom-layer"),to=fe("#schematic-flow-overlay"),so=fe("#bom-view"),po=fe("#status")||{set textContent(e){}},bo=fe("#viewer-kind")||{set textContent(e){}},Ot=fe("#selection")||{set textContent(e){}},$i=fe("#diagnostics")||{set innerHTML(e){}},jn=fe("#scene-stats"),Mt=fe("#layers"),Ge=fe("#search-controls"),Xe=fe("#view-controls"),ot=fe("#stackup-workspace-view"),IE=fe("#fallback"),Fn=fe("#panel-labels"),Un=fe("#schematic-labels"),xe=fe("#axis-gizmo"),Gl=fe("#nav-gizmo"),Me=fe("#selection-card"),go=fe("#primary-heading"),mo=fe("#primary-description"),wr=fe("#mode-switch"),Xs=fe("#system-labels"),Nt=fe("#move-gizmo"),Kn=fe("#harness-overlay"),Gt=fe("#system-help"),Kt.classList.add("workspace-pcb")}var _E=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),RE={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},Yg="prism.3d.navigationSensitivity";function CE(){try{let t=globalThis.localStorage?.getItem(Yg);return t==null?zr:la(t)}catch{return zr}}function NE(t){try{globalThis.localStorage?.setItem(Yg,String(t))}catch{}}function Jg(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,navigationSensitivity:CE(),dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function _r(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:BE(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function BE(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function Qg(){return{key:"",started:0,from:new Map,current:new Map}}function Zg(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function em(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=Jg(),A=_r(),M=null,We=Qg(),ue=Zg(),J=em(),ro=[],OE=5e3,tm=3e3,sm=1e3;var z,be,kt,L,we,Is=new Map,zt=performance.now(),Ke=0,vr=0,Vn=null,no=null,ao=null,jl=!1,Je=!1,Kl=null,_s=()=>!0,xr=null,mr=null,Ms=null,kr="",Sr="";function ks(){xr=null,kr="",Sr=""}function yo(){return!xr&&V&&(xr=V.getBoundingClientRect()),xr}function PE(t){if(mr?.disconnect(),Ms?.disconnect(),mr=null,Ms=null,xr=null,kr="",Sr="",!V)return;typeof ResizeObserver=="function"&&(mr=new ResizeObserver(()=>ks()),mr.observe(V)),window.addEventListener("resize",ks,{passive:!0}),window.addEventListener("scroll",ks,{passive:!0,capture:!0});let e=V.closest?.("[aria-hidden]");e&&typeof MutationObserver=="function"&&(Ms=new MutationObserver(()=>{t===Ke&&_s()&&(ks(),Bt(t))}),Ms.observe(e,{attributes:!0,attributeFilter:["aria-hidden","class","style"]}))}var Dn=!0;function rm(t){let e=new Map((t.components||[]).map(r=>[r.uid,r])),s={};for(let r of t.terminals||[]){let n=r.net_uid;if(!n)continue;let a=e.get(r.component_uid)||{},i={designator:r.designator||a.designator||"",pin:r.pin||"",value:a.value||"",pcb_pad_id:r.pcb_pad_id||"",pcb_pad_source_uid:r.pcb_pad_source_uid||""};s[n]||(s[n]={terminals:[]});let o=s[n].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return s}function FE(t,e=A){if(!t||!e.scene?.features)return 0;let s=t.pcb_pad_source_uid||"";if(!s&&t.pcb_pad_id&&(s=(e.topology?.physical_objects||[]).find(n=>n.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!s)return 0;for(let[r,n]of e.scene.features.entries())if(n.sourceUid===s&&n.kind==="pad")return r;return 0}function Zl(t,e=A){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(s=>s.designator===t)}function Wi(t,e){for(let s of Object.keys(t))delete t[s];Object.assign(t,e)}function nm(){if(vr&&(cancelAnimationFrame(vr),vr=0),mr?.disconnect(),Ms?.disconnect(),mr=null,Ms=null,xr=null,kr="",Sr="",window.removeEventListener("resize",ks),window.removeEventListener("scroll",ks,!0),window.removeEventListener("keydown",Ry),M){for(let t of M.boards.values())t.abort?.abort(),zn(t);M.scene.dispose(),M=null,A.renderer=null}zn(),Af(),A.renderer?.dispose?.(),A.renderer=null,z=null,be?.dispose?.(),be=null,kt=null,Vn=null,_s=()=>!0,Dn=!0}function am(){return Ke+=1,nm(),Wi(k,Jg()),A=_r(),Wi(We,Qg()),Wi(ue,Zg()),Wi(J,em()),ro=[],ft=null,As=!1,Mr=!1,Wl=NaN,Xl=NaN,$l="",Ts=null,Fe.at=0,Fe.movedAt=0,Fe.interactive=!1,Fe.key="",L=null,we=null,Is=new Map,zt=performance.now(),Ke}function im(t){t===Ke&&(Ke+=1,nm())}function Bt(t){t!==Ke||vr||(vr=requestAnimationFrame(e=>{vr=0,Z2(e,t)}))}function Oe(t){return t===Ke}async function om(t={}){let e=am(),s={};if(A.topology=t.topology||window.__TOPOLOGY__||{},A.topology&&!A.topology.net_details&&(A.topology.net_details=rm(A.topology)),A.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},A.viewerReadiness=t.readiness||A.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},Vn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,ao=typeof t.onContextMenu=="function"?t.onContextMenu:null,no=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,_s=typeof t.isActive=="function"?t.isActive:()=>!0,Dn=t.workspaceScope!=="3d",A.assetCache=t.assetCache||null,k.gpuBudgetBytes=mi,$g(t.root||document),!Kt||!V)throw new Error("Semantic viewer shell is missing required DOM nodes");return await P2(e,s,t.onPerformanceEvent),{performance:s,...jm(e),cameraState(){return L?{focus:[...L.targetFocus],azimuth:L.targetAzimuth,polar:L.targetPolar,distance:L.targetDistance,orthoScale:L.targetOrthoScale}:null},setCameraState(r){if(!L||!r||!Array.isArray(r.focus)||r.focus.length!==3)return!1;let n=[...r.focus,r.azimuth,r.polar,r.distance,r.orthoScale].map(Number);return n.every(Number.isFinite)?([L.targetFocus,L.targetAzimuth,L.targetPolar,L.targetDistance,L.targetOrthoScale]=[n.slice(0,3),...n.slice(3)],L.snap(),A.renderer?.invalidate?.(),!0):!1},...tg({renderer:()=>Oe(e)?A.renderer:null,visibleLayers:()=>k.mode==="3d"?A.visible3dLayers:null,layerOffsets:()=>Ln(),worldRay:Dl,frame:r=>L?.frame(r),project:r=>Es(r,ut)}),selectOccurrence:O2,setHighlightedNetIds(r){A.highlightedNetIds=r,A.renderer?.setEmphasizedNetIds(r)},resize(){A.renderer?.resize(),z?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&hd()},setWorkspace(r){let n=r==="stackup"?"stackup":"pcb";k.workspace!==n&&Ey(n)},setHiddenComponents:ky,getComponentReferences(){return[...A.scene.componentFeatures.keys()]},async loadAnalyticPack(r,n={}){if(!A.renderer)return null;let a=performance.now();zn();let i=Math.round(performance.now()-a),o=++A.analyticGeneration,c=await Al({renderer:A.renderer,layers:A.scene.layers,colorFor:f=>{let u=co(f,A);return u.length>=4?u.slice(0,4):[...u,1]},bytes:r,wasm:n.wasm,toleranceNm:n.toleranceNm,nets:A.scene.manifest?.nets,features:A.scene.manifest?.objectFeatures,boardZOffsetMm:A.scene.manifest?.boardZOffsetMm});if(o!==A.analyticGeneration||!A.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return A.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),A.analytic=c,A.analytic.timings={release:i,...A.analytic.timings},_g()},setAnalyticOverlay(r){if(!A.analytic)return null;let n=Cb(A.analytic,r);return A.reliefOptions&&Rg(!1),n},setAnalyticRelief(r){return A.reliefOptions=r||null,Rg(!0)},setAnalyticVectors(r){return A.analytic?Il(A.analytic,r):null},setAnalyticStyle(r){return A.analytic?Ob(A.analytic,r):null},analyticColormaps(){return{colormaps:tl,defaults:zs}},setClickSelect(r){k.clickSelect=r!==!1},analyticProbe(r,n){if(!A.analytic?.overlay||A.analytic.overlay.kind==="operation_values")return null;let a=Dl(r,n);if(!a)return null;let i=k.mode==="3d"?A.visible3dLayers:null,o=ji(A.analytic,a,Ln(),null,i,1);if(!o)return null;let{quantity:c,units:l}=A.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Kg(o.world)}},async analyticAt(r,n){if(!A.analytic)return null;let a=await Iy(r,n);if(a?.kind!=="analytic")return null;let i=Dl(r,n);if(!i||A.analytic.overlay?.kind==="operation_values")return _l(A.analytic,a.operationIndex);let o=Ln(),c=Pb(A.analytic.pack.header,a.operationIndex),l=c&&ji(A.analytic,i,o,c)||ji(A.analytic,i,o),f=await _l(A.analytic,a.operationIndex,l);return l?{...f,marker:Kg(l.world)}:f},analyticStats:_g,unloadAnalyticPack(){A.analyticGeneration+=1,zn()},setLodOverride(r){A.renderer?.setLodOverride(r)},projectComponent(r){return _y(A,r,n=>Es(n,ut))},projectPoint(r){return Es(r,ut)},setViewMode:hy,renderInset:nA,insetReady:cy,releaseInset(r){lo.release(r)},insetBoard:()=>({scene:A.scene,topology:A.topology}),onSceneChange(r){return uo.add(r),()=>uo.delete(r)},insetStats(){return{...Yi,views:lo.size,targets:[Se.width,Se.height]}},insetSettings(r){return Object.assign(Dg,r||{}),{...Dg}},gpuIdle(){return A.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){B2(),im(e)}}}function _g(){let t=A.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function Rg(t){let e=A.renderer;if(!e)return null;let s=A.reliefOptions,r=A.analytic?.overlay;if(!s||!r||r.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&L.frame(Rs()),e.invalidate?.(),null}let n=Nb(A.analytic).sort((i,o)=>o.cells-i.cells),a=n.find(i=>i.key===s.sliceKey)||n[0];return a?(e.relief??=new Di(A.analytic.analytic),e.relief.build(a.slice,{range:r.range,netId:Bb(A.scene.manifest?.nets,r.net),heightShare:s.heightShare}),t&&L.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:a.key,slices:n.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function cm(t,e=A){return M?.boards.get(e.key)===e?(await LE(t,e)).slice():lm(t,e)}function LE(t,e){let s=M.downloads.get(t);return s||(s=lm(t,e),M.downloads.set(t,s),s.then(()=>M?.downloads.delete(t),()=>M?.downloads.delete(t))),s}async function lm(t,e){let s=ql(e);if(s)return new Uint8Array(await s(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return new Uint8Array(await r.arrayBuffer())}async function jE(t,e,s){let r=M&&Ue().find(E=>E!==t&&E.bundleUrl===t.bundleUrl&&E.analytic);if(r){let{pack:E,stackup:S}=r.analytic;return t.analyticSource={bytes:null,pack:E.again(),stackup:S,pool:null,globalPool:Mn.shared(),packKey:t.semanticGeometry?.cache_key||"",ensureBytes:null,cachedClip:r.analytic.clipMask||null,attaching:!1,copyOf:r.analytic},t.scene.manifest=ta(E.header,S),!0}let n=t.semanticGeometry.assets||{};if(!n.analytic_pack)throw new Error("The analytic bundle names no pack");let a=t.semanticGeometry.cache_key||"",i=t.assetCache&&a?{cacheKey:a,wasmKey:mn(),toleranceNm:lr}:null,o=n.stackup?Hm(n.stackup,t).catch(()=>null):Promise.resolve(null),c=Mi(),l=a||n.analytic_pack,f=Mn.shared(),u=null,h=()=>(u||(xn(c),u=cm(n.analytic_pack,t).then(E=>(t.loadedBytes+=E.byteLength,E))),u),y=performance.now(),b=i?await ys(t.assetCache,i,[yn,Ks]):new Map,d=b.get(yn)||null,g=b.get(Ks)||null;if((d&&i?await Qp(t.assetCache,i)||await eb(t.assetCache,i):!1)&&d){let E=await o;if(s.analytic_pack_fetch_ms=0,s.analytic_pack_bytes=0,s.analytic_lowering_cached=!0,s.analytic_pack_from_cache=!0,s.analytic_pack_open_ms=performance.now()-y,s.analytic_pack_hosted=!0,!Oe(e))return!1;let S=ob(d,async()=>{let T=await h();if(f){let R=await f.header(l,T,c);if(R)return pl(f,l,T,R,c)}return Gs(T)});return t.analyticSource={bytes:null,pack:Ai(S),stackup:E,pool:null,globalPool:f,packKey:l,ensureBytes:h,cachedClip:g,attaching:!1,copyOf:null},t.scene.manifest=ta(S.header,E),!0}let[m,w]=await Promise.all([h(),o]);if(s.analytic_pack_fetch_ms=performance.now()-y,s.analytic_pack_bytes=m.byteLength,!Oe(e))return!1;s.analytic_lowering_cached=!1,y=performance.now();let v=f?await f.header(l,m,c):null,x=v?pl(f,l,m,v,c):await Gs(m);return s.analytic_pack_from_cache=!1,s.analytic_pack_open_ms=performance.now()-y,s.analytic_pack_hosted=!!x.hosted,Oe(e)?(t.analyticSource={bytes:m,pack:Ai(x),stackup:w,pool:null,globalPool:f,packKey:l,ensureBytes:h,cachedClip:g,attaching:!1,copyOf:null},t.scene.manifest=ta(x.header,w),!0):(x.free(),!1)}async function dm(t,e,s){let r=e.analyticSource,n=++e.analyticGeneration;e.renderer.stackupLooks=Fd(r.stackup);let a=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:f=>{let u=co(f,e);return u.length>=4?u.slice(0,4):[...u,1]},bytes:r.bytes,pack:r.pack,nets:e.scene.nets,cache:e.assetCache&&a?{store:e.assetCache,cacheKey:a}:null,pool:r.pool,globalPool:r.globalPool,packKey:r.packKey,ensureBytes:r.ensureBytes,cachedClip:r.cachedClip,copyOf:r.copyOf},o=performance.now(),c;r.attaching=!0;try{c=await Al(i)}catch(f){throw r.attaching=!1,um(e,r),f}r.attaching=!1;let l=r.pool;if(l&&c.pack.hosted){let f=()=>l.release();c.cacheWrites.then(f,f)}else l?.close();return r.pool=null,e.analyticSource===r&&(e.analyticSource=null),n!==e.analyticGeneration||!Oe(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),c.stackup=r.stackup,e.analytic=c,s.analytic_board_ms=performance.now()-o,s.analytic_board=c.timings,jr(e.scene.manifest.bbox))}function um(t=A,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function zn(t=A){um(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var UE="prism.system_scene.a0",Cg="model-proxy",DE=[.42,.45,.5,1],zE=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function Ue(){return M?[...M.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function fm(t={}){let e=am();if(Vn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,ao=typeof t.onContextMenu=="function"?t.onContextMenu:null,no=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,_s=typeof t.isActive=="function"?t.isActive:()=>!0,Dn=!1,k.gpuBudgetBytes=mi,$g(t.root||document),!Kt||!V)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let s=await ni.create(V);return Oe(e)?(vs.prewarm(s.host),M={scene:s,loadBundle:t.loadBundle,loads:new qi,componentDecodes:new Map,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,onModelError:typeof t.onModelError=="function"?t.onModelError:null,baseDescriptor:null,descriptor:null,move:f2(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnesses:new Map,harnessSignature:"",harnessMoved:"",harnessEmphasis:null,harnessDrag:null,harnessClicked:!1,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},A=_r({key:""}),L=new Dr([-.1,-.1,-.01,.1,.1,.01]),L.setNavigationSensitivity(k.navigationSensitivity),pd(),Sy(),vy(),Cy(),_2(),PE(e),po.textContent="System scene",Bt(e),{...jm(e),focusPlacement:YE,selectBoardContext:Vl,setEmphasisSets:a2,setSystemScene:GE,frameNetEmphasis:i2,frameAll:o2,setMoveAllowed:h2,setMoveMode:oo,setMoveSpace:Em,setRouteMode:E2,setHarnessEmphasis:S2,previewPose:p2,cancelMove:od,getMoveState:()=>M?Sm():null,setAssemblyExplode:s2,setMoveSnap:r2,pickSurfaceAt:NA,setLabelsVisible:k2,setHelpVisible:Im,isHelpVisible:()=>!!(Gt&&!Gt.hidden),frameBoard:c2,frameParts:l2,resize(){ks(),M?.scene.resize(),_s()&&Bt(e)},wake(){ks(),Bt(e)},setLodOverride(r){for(let n of Ue())n.renderer.setLodOverride(r)},viewAxis(r,n=!1){!M||!["x","y","z"].includes(r)||(L.setAxis(r,!!n),M.bounds&&L.frame(M.bounds))},projectPoint(r,n){return Pg(r,n)},projectComponent(r,n){let a=M?.placements.get(String(n));return a?.board?_y(a.board,r,i=>Pg(i,n)):null},dispose(){im(e)}}):(s.dispose(),null)}function GE(t){if(!M)return;if(t?.schema!==UE)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);M.baseDescriptor=t,M.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],M.showHarnesses=t.showHarnesses!==!1;let e=M.move.target?(t.occurrences||[]).find(r=>r.path===M.move.target):null;e?!M.move.drag&&Mm(M.move.preview,e.pose)&&(M.move.preview=null):(M.move.drag=null,M.move.preview=null,M.move.target=null),M.descriptor=km();let s=new Set;for(let r of t.assets||[]){s.add(r.assetId);let n=M.boards.get(r.assetId),a=ig(n,r);if(a!=="create"){n.asset=r,a==="load"&&Bg(n,Ke);continue}n&&Ng(r.assetId);let i=_r({key:r.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:r,bundleUrl:r.bundleUrl,loadState:"waiting",abort:null}),M.boards.set(r.assetId,i),Pl(r)&&Bg(i,Ke)}for(let r of[...M.boards.keys()])s.has(r)||Ng(r);Er(),_m(),M.move.enabled&&(qn({quiet:!0}),Pt("sync"))}function Ng(t){let e=M.boards.get(t);e?.abort?.abort(),M.boards.delete(t),M.scene.removeAsset(t),e&&(zn(e),e.renderer=null),A===e&&ed()}async function Bg(t,e){t.loadState="loading",t.abort=new AbortController,await M.loads.run(t.bundleUrl,()=>KE(t,e))}async function KE(t,e){let s=()=>Oe(e)&&M?.boards.get(t.key)===t&&!t.abort.signal.aborted;if(!(!s()||t.loadState!=="loading"))try{let r=await M.loadBundle(t.bundleUrl,t.abort.signal);if(!s())return;t.topology=r.topology||{},t.topology.net_details||(t.topology.net_details=rm(t.topology)),t.semanticGeometry=r.semanticGeometry||{},t.viewerReadiness=r.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=r.assetCache||null;let n={};if(!await Vm(t,e,n)||!s())return;t.renderer=M.scene.asset(t.key),t.renderer.setBarrels(xc(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),$n(t);let a=await dm(e,t,n);if(!s())return;t.scene.runtimeBounds=a||jr(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=ng(t.scene.runtimeBounds),t.loadState="loaded",t.performance=n,Er(),ko(e,t).catch(i=>console.warn("Failed to load components",i));return}catch(r){if(!s())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,r),t.loadState="failed",t.error=r?.message||String(r),M.scene.removeAsset(t.key),t.renderer=null,A===t&&ed(),Er();return}}function Er({relabel:t=!0,poseOnly:e=!1}={}){let s=M?.descriptor;if(!s)return;let r=wo(),n=new Map((s.assets||[]).map(u=>[u.assetId,u])),a=new Map,i=[],o=new Map((s.occurrences||[]).map(u=>[u.path,u])),c=new Map,l=(u,h=new Set)=>{let y=c.get(u.path);if(y)return y;let b,d=u.parent!=null?o.get(u.parent):null;return d&&d!==u&&!h.has(d.path)?b=rg(l(d,new Set(h).add(u.path)),u.localMatrix):b=cg(u.worldMatrix,u.explode,M.explode),c.set(u.path,b),b};for(let u of og(s)){let h=l(u);if(u.kind==="entry"&&!u.restricted){if(!u.boundsMm)continue;let E=Vi(h,u.boundsMm),S=u.group?null:"loading",T=S?`stand-in:${S}`:null;T&&(M.scene.standIn(T,Bn[S].color),a.has(T)||a.set(T,[]),a.get(T).push({matrix:E,key:u.path,hiddenLayers:[],explode:null})),i.push({occurrence:u,world:h,rendererId:T,board:null,matrix:E,worldBounds:Ut(E,[0,0,0,1,1,1]),standIn:S,child:!1,parent:null,group:!!u.group});continue}let y=u.kind!=="board"&&!u.restricted?VE(u,h):null;if(y){a.has(y.rendererId)||a.set(y.rendererId,[]),a.get(y.rendererId).push({matrix:y.matrix,key:u.path,hiddenLayers:[],explode:null}),i.push({occurrence:u,world:h,rendererId:y.rendererId,board:null,matrix:y.matrix,worldBounds:y.worldBounds,standIn:null,model:!0,child:u.parent!=null,parent:u.parent??null,primitives:y.primitives});continue}if(u.kind==="body"||u.kind==="part")continue;let b=u.assetId?n.get(u.assetId):null,d=u.assetId?M.boards.get(u.assetId):null,g=ag(u,b,d?.loadState),p,m,w,v=b?.bundleToBoard??d?.bundleToBoard;if(!g&&d?.renderer&&v)p=d.key,m=Ol(h,v),w=Ut(m,d.scene.runtimeBounds);else{if(!u.boundsMm)continue;let E=g||"loading";p=`stand-in:${E}`,M.scene.standIn(p,Bn[E].color),m=Vi(h,u.boundsMm),w=Ut(m,[0,0,0,1,1,1])}a.has(p)||a.set(p,[]);let x=g?[]:[...M.hiddenLayers.get(u.path)||[]];a.get(p).push({matrix:m,key:u.path,hiddenLayers:x,explode:g?null:rd(d,M.separation.get(u.path)||0)}),i.push({occurrence:u,world:h,rendererId:p,board:g?null:d,matrix:m,worldBounds:w,standIn:g,child:u.parent!=null,parent:u.parent??null})}for(let u of M.scene.assets.keys())a.has(u)||a.set(u,[]);M.scene.setOccurrences(a),M.groups=a;let f=M.placements;if(M.placed=i,M.placements=new Map(i.map(u=>[u.occurrence.path,u])),M.standInKey&&!M.placements.has(M.standInKey)&&(M.standInKey=null),M.bodyKey&&!M.placements.has(M.bodyKey)&&(M.bodyKey=null),t||!f)R2();else for(let u of i)u.label=f.get(u.occurrence.path)?.label;if(M.bounds=er(i.map(u=>u.worldBounds)),M.bounds&&(L.sceneRadius=Wt(M.bounds),M.framed||(L.frame(M.bounds),M.snapped||L.snap(),M.snapped=!0,i.some(u=>u.standIn==="loading")||(M.framed=!0))),e){kr="",Sr="";return}for(let u of Ue())xo(u);r!=null&&(M.placements.get(r)?.board===A?k.selectedOccurrence=A.renderer.occurrenceKeys.indexOf(r):ed()),xm(),Ft()}function VE(t,e){let s=t.model;if(!s?.glbKey)return null;let r=qt(e,s.matrixMm||ut),n=Cf(s,location.href),a=M.models.get(n.key);if(a||HE(n),a?.state==="ready"){let i=Ol(r,zE);return{rendererId:`model:${n.key}`,matrix:i,primitives:a.primitives,worldBounds:Ut(i,a.bounds)}}if(s.boundsMm){M.scene.standIn(Cg,DE);let i=Vi(r,s.boundsMm);return{rendererId:Cg,matrix:i,primitives:null,worldBounds:Ut(i,[0,0,0,1,1,1])}}return null}async function HE({key:t,url:e}){M.models.set(t,{state:"loading"});let s=Ke;try{let r=await fetch(e,{cache:"force-cache"});if(!r.ok)throw new Error(`Failed to load ${e}: ${r.status}`);let n=new Uint8Array(await r.arrayBuffer()),a=await Rf(n);if(!Oe(s)||!M)return;if(!a.primitives.length)throw new Error("no primitives");let i=M.scene.asset(`model:${t}`);i.model=!0,i.setLodOverride(Oa);let o=a.bounds||[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let c of a.primitives)i.addPrimitive(c,{kind:"component",layerId:0,material:c.material,color:c.material.baseColor});i.setBoardBounds(o),M.models.set(t,{state:"ready",bounds:o,primitives:a.primitives})}catch(r){if(!Oe(s)||!M)return;console.warn("[prism-semantic-viewer] model failed",t,r),M.models.set(t,{state:"failed"}),M.onModelError?.(r)}M?.descriptor&&Er()}function wo(){return!M||!A.renderer||!hm()?null:A.renderer.occurrenceKeys[k.selectedOccurrence]??null}function Og(){return M?M.bodyKey??M.standInKey??wo():null}function hm(){return!!(k.selectedFeatureId||k.activeNetId||M?.boardSelected)}function pm(t){if(A===t){M.standInKey=null,M.bodyKey=null;return}let e=Je;Je=!0;try{Qe()}finally{Je=e}M.standInKey=null,M.bodyKey=null,A=t,Ze()}function ed(){Qe(),A=_r({key:""}),Ze()}function qE(t,e){let s=performance.now(),r=Math.max(0,t-zt),n=Math.min(.05,(t-zt)/1e3);if(zt=t,!L)return;if(!_s()){Ms||Bt(e);return}M.move.stale&&Hn(),L.update(n),M.scene.resize(),we={layerId:0,viewport:{x:0,y:0,width:V.width,height:V.height},matrix:L.matrix(V.width,V.height,!1),lod:$m(V.height/Math.min(devicePixelRatio||1,2),!1)};let a=Cr(),i=io(),o=Ue().filter(f=>f.renderer?.occurrenceCount).length>1?eA:void 0,c=oy(t,i?QE():""),l=new Map;for(let f of Ue()){let u=vo(f);iy(i?u:null,f);let h=f.analytic?vm(f):0,y=f.analytic?e2(f,h):wm(f);f.scene.copperRealism!==Ar(f)&&$n(f),f.renderer.setInnerCopperMode(qm(!k.showBoard||Hl(f)||i&&u.size>0,u.size>0)),f.renderer.dimCopper=a;let b=f===A;l.set(f.renderer,{activeNetId:b?k.activeNetId:0,selectedFeatureId:b?k.selectedFeatureId:0,time:t/1e3,layerOffsets:y,visibleLayers:f.visible3dLayers,showBoard:k.showBoard&&!i,showComponents:k.showComponents,xray:i,quiet:i&&!u.size,haze:o,xrayParts:i?f.xrayParts:null,highlight:i&&u.size>0,pingAge:c,showPaste:h===0,componentOpacity:i?fd:he(1-h/.1,0,1),boardOpacity:i?ay:a?.34:1-h*.72,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:f.visibleTileIds})}M.inputs=l,M.scene.setSelectedOccurrence(A.renderer&&hm()?A.renderer.occurrenceBase+k.selectedOccurrence:-1),N2(t,l,a,i?c:null)&&(M.scene.render(we,f=>l.get(f)||gm(f,t),{interactive:Ne.interactive}),M.scene.host?.prewarmInteractive?.(),yr(),C2()),I2(),g2(),H2(t),Yl(r,performance.now()-s),Jl(t),Bt(e)}function bm(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function WE(t){let e=io();return{...bm(t),showBoard:!1,showComponents:!0,...e?{xray:e,componentOpacity:fd}:{}}}function gm(t,e){return t.model?WE(e):bm(e)}function XE(t,e){let s=performance.now();return M.scene.pick(we,t,e,r=>M.inputs.get(r)||gm(r,s))}function $E(t){let e=t.occurrenceKey!=null?M.placements.get(t.occurrenceKey):null;if(!e)return Qe();let s=e.parent!=null?e.occurrence.path:null,n=e.board&&t.featureId&&!M.move.enabled?e:td(t.occurrenceKey);if(!n)return Qe();if(n.standIn)return mm(n);if(!n.board){ym(n),Vl(s);return}let a=n.board;if(k.isolateNet&&!JE(a,n.occurrence.path,t.featureId))return Qe();pm(a),k.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(n.occurrence.path),t.featureId&&!M.move.enabled?Ys(t.featureId,!0):Vl(s)}function td(t){let e=t!=null?M?.placements.get(String(t))??null:null,s=new Set;for(;e?.parent&&!s.has(e.parent);)s.add(e.parent),e=M.placements.get(e.parent)??null;return e??null}function YE(t){let e=td(t);return e?e.standIn?(mm(e),"stand-in"):e.board?(pm(e.board),k.selectedOccurrence=A.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(ym(e),"board"):null}function mm(t){let e=Je;Je=!0;try{Qe()}finally{Je=e}M.standInKey=t.occurrence.path,M.bodyKey=null,M.move.enabled&&qn(),Je||Vn?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function ym(t){if(!M)return;let e=Je;Je=!0;try{Qe()}finally{Je=e}A=_r({key:""}),Ze(),M.standInKey=null,M.bodyKey=t.occurrence.path,M.move.enabled&&qn()}function Vl(t=null){let e=M?.bodyKey!=null?M.placements.get(M.bodyKey)??null:null,s=k.selectedOccurrence,r=Je;Je=!0;try{Qe()}finally{Je=r}k.selectedOccurrence=s,M&&(M.bodyKey=e&&!e.standIn?e.occurrence.path:null,M.boardSelected=!e),Mo({kind:"board",sourceContext:"3D"},t)}function JE(t,e,s){let r=Number(t.scene.features.get(Number(s))?.netId)||0;if(!r)return!1;let n=t.renderer.occurrenceKeys.indexOf(e);return n<0?!1:t.renderer.occurrenceEmphasis?.[n]?.has(r)?!0:t===A&&n===k.selectedOccurrence&&r===Number(k.activeNetId)}function Pg(t,e){let s=M?.placements.get(String(e));return s?Es(t,s.matrix):null}function vo(t=A){if(!M)return Gn();let e=new Set(t===A?Gn():[]);for(let s of t.renderer?.occurrenceEmphasis||[])if(s)for(let r of s.keys())e.add(Number(r));return e}function io(){return!!M&&Ue().some(t=>t.analytic&&t.renderer?.stencil&&vo(t).size>0)}function QE(){return Ue().map(t=>`${t.key}:${[...vo(t)].sort((e,s)=>e-s).join(",")}`).join("|")}function xo(t){let e=M.groups.get(t.key)||[],s=new Set;for(let r of t.scene.copperLayers){let n=Number(r.id);e.some(a=>!M.hiddenLayers.get(a.key)?.has(n))&&s.add(n)}if(k.isolateNet){let r=new Set;for(let n of vo(t))for(let a of bd(n,t))r.add(a);t.visible3dLayers=r.size?new Set([...s].filter(n=>r.has(n))):s}else t.visible3dLayers=s}function sd(t,e){let s=t??(M.groups.get(A.key)||[]).map(r=>r.key);for(let r of s){let n=new Set(M.hiddenLayers.get(String(r))||[]);e(n,M.placements.get(String(r))?.board),M.hiddenLayers.set(String(r),n)}for(let r of Ue()){let n=M.groups.get(r.key)||[];for(let a of n)a.hiddenLayers=[...M.hiddenLayers.get(a.key)||[]];r.renderer.setOccurrenceHiddenLayers(n.map(a=>a.hiddenLayers)),xo(r)}Ze(),Ft()}function ZE(){let t=wo();if(t==null||!k.activeNetId)return;let e=bd(k.activeNetId,A);e.size&&sd([t],s=>{s.clear();for(let r of A.scene.copperLayers)e.has(Number(r.id))||s.add(Number(r.id))})}function wm(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),s=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((r,n)=>{e[Number(r.id)]=s-n}),t.scene.layerSteps=e,e}function vm(t){let e=(M.groups.get(t.key)||[])[0]?.key;return e==null?0:M.separation.get(e)||0}function e2(t,e){let s=rd(t,e)[0],r=`${s}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===r)return t.scene.analyticOffsets;let n=wm(t);for(let a=0;a<n.length;a+=1)t.scene.analyticOffsets[a]=n[a]*s;return t.scene.analyticOffsetSignature=r,t.scene.analyticOffsets}function rd(t,e){let s=t?.scene.runtimeBounds,r=s?Math.hypot((s[3]-s[0])*1e3,(s[4]-s[1])*1e3):0;return[e*e*he(r*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function Hl(t){return(M.groups.get(t.key)||[]).some(e=>(M.separation.get(e.key)||0)>.001)}function t2(t,e){let s=e!=null?[String(e)]:(M.groups.get(A.key)||[]).map(r=>r.key);for(let r of s)M.separation.set(r,t);for(let r of Ue()){let n=M.groups.get(r.key)||[];r.renderer.setOccurrenceExplode(n.map(a=>rd(r,M.separation.get(a.key)||0)))}Ft()}function s2(t){if(!M)return;let e=he(Number(t)||0,0,1);e!==M.explode&&(M.explode=e,Er({relabel:!1}))}function r2(t){M&&(M.move.snap=Ra(t,M.move.snap))}function n2(){return M.placed.map(t=>{let e=M.hiddenLayers.get(t.occurrence.path)||new Set,s=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:M.separation.get(t.occurrence.path)||0,layers:s?s.scene.copperLayers.map(r=>({id:Number(r.id),name:String(r.name),color:Eo(So(r,s)),visible:!e.has(Number(r.id))})):[]}})}function a2(t){return M?(M.emphasisSets=t,xm()):null}function xm(){if(!M)return[];let t=new Map;for(let[a,i]of M.groups)t.set(a,i.map(()=>null));let e=new Map;for(let a of M.groups.values())a.forEach((i,o)=>e.set(i.key,o));M.emphasisBounds=new Map;let s=M.emphasisSets.map(a=>{let i={key:a.key,color:a.color,lit:0,unresolved:[]},o=[];M.emphasisBounds.set(a.key,o);for(let c of a.members){let l=M.placements.get(c.occurrence),f=l?.board;if(!f){let g=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:g});continue}let u=Os(f.scene.nets,c.net),h=Number(u?.id)||0;if(!h){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let y=t.get(f.key),b=e.get(c.occurrence);if(!y||b==null)continue;y[b]=y[b]||new Map,y[b].has(h)||y[b].set(h,a.mark),i.lit+=1;let d=Zs(u.boundsMm);d&&o.push({occurrence:c.occurrence,box:Ut(l.matrix,d)})}return i}),r=M.emphasisSets.length>0;for(let a of Ue())a.renderer.setOccurrenceEmphasis(r&&t.get(a.key)||null,{dimCopper:r});if(k.isolateNet)for(let a of Ue())xo(a);let n=JSON.stringify(s)!==JSON.stringify(M.emphasisReport);return M.emphasisReport=s,n&&M.onEmphasis?.(s),s}function i2(t=null,e=null){let s=[];for(let[n,a]of M?.emphasisBounds||[])if(!(t!=null&&n!==String(t)))for(let i of a)(e==null||i.occurrence===e)&&s.push(i.box);let r=er(s);return r?(L.frame(r),!0):!1}function o2(){M?.bounds&&L.frame(M.bounds)}function c2(t){let e=M?.placements.get(String(t));return e&&L.frame(e.worldBounds),!!e}function l2(t){let e=[];for(let r of Array.isArray(t)?t:[]){let n=M?.placements.get(String(r?.occurrence));if(n&&!r?.reference){n.worldBounds&&e.push(n.worldBounds);continue}let a=n?.board?.scene.componentFeatures.get(String(r?.reference)),i=a?n.board.scene.features.get(Number(a.featureId))?.bounds:null;i&&e.push(Ut(n.matrix,i))}let s=er(e);return s?(L.frame(s),!0):!1}var nd=.001,d2=90,Fg=["#e5484d","#30a46c","#3e63dd"],Ul=["X","Y","Z"],u2="http://www.w3.org/2000/svg";function Mm(t,e){if(!t||!e)return!1;let s=bs(t),r=bs(e),n=[...s.translationMm,...s.rotation],a=[...r.translationMm,...r.rotation];return n.every((i,o)=>Math.abs(i-a[o])<1e-6)}function f2(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...ps}}}function km(){let t=M.baseDescriptor;return!t||!M.move.target||!M.move.preview?t:zf(t,M.move.target,M.move.preview)}function Hn(){M.move.stale=!1,M.move.drag&&(Ne.dragged=!0),M.baseDescriptor&&(M.descriptor=km(),Er({relabel:!1,poseOnly:!!M.move.drag}),_m())}function ad(){let t=M.move.target;return t?M.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function Sm(){let t=M.move,e=ad();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:bs(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function Pt(t){M.onMove?.({phase:t,...Sm()})}function h2(t){M.move.allowed=!!t,M.move.allowed||Rr(),!M.move.allowed&&M.move.enabled&&oo(!1)}function oo(t,{space:e}={}){let s=!!t&&M.move.allowed;s!==M.move.enabled&&(s||Am(),M.move.enabled=s,e&&(M.move.space=e==="local"?"local":"world"),s&&(M.boardSelected=!0,qn({quiet:!0})),Pt("mode"))}function Em(t){M.move.space=t==="local"?"local":"world",Pt("mode")}function id(){return M.bodyKey??M.standInKey??wo()}function qn({quiet:t=!1}={}){if(!M)return;let e=id(),s=td(e)?.occurrence.path??e,r=M.move.enabled&&s!=null?Df(M.baseDescriptor,s):null,n=r?.movable===!0&&r.parent==null?r.path:null;n!==M.move.target&&(Am(),M.move.target=n,t||Pt("target"))}function Am(){let t=!!M.move.preview;M.move.drag=null,M.move.preview=null,M.move.target=null,t&&Hn()}function p2(t){M?.move.target&&(M.move.preview=t?bs(t):null,Hn(),Pt("preview"))}function od(){!M||!M.move.preview&&!M.move.drag||(M.move.drag=null,M.move.preview=null,Hn(),Pt("cancel"))}function b2(){let t=`${M.move.target}/`,e=er(M.placed.filter(s=>s.occurrence.path===M.move.target||s.occurrence.path.startsWith(t)).map(s=>s.worldBounds));return e?[0,1,2].map(s=>(e[s]+e[s+3])/2/nd):null}function Ss(t){if(!we)return null;let e=Ba(we.matrix,pe(t,nd),we.viewport);if(!e)return null;let s=yo();return[e.x*s.width/V.width,e.y*s.height/V.height]}function g2(){let t=Nt;if(!t)return;let e=M?.move.enabled?ad():null,s=e?yo():null,r=M?.move.preview,n=e&&we?`${e.path}|${M.move.space}|${s?.width||0}x${s?.height||0}|${r?r.translationMm.join(",")+":"+(r.rotationDeg||[]).join(","):""}|${we.matrix.join(",")}`:"hidden";if(n===kr)return;kr=n;let a=e&&typeof e.move=="object"?e.move:null,i=a?M.move.preview??e.pose:null,o=M?.move.enabled&&e&&we?a?.pivot==="origin"?[...i.translationMm]:b2():null,c=o?Ss(o):null;if(!c){t.toggleAttribute("hidden",!0),M&&(M.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||m2(t);let{right:l,back:f}=L.basis(),u=Ss(Ie(o,l)),h=u?Math.hypot(u[0]-c[0],u[1]-c[1]):0;if(!(h>1e-6)){t.toggleAttribute("hidden",!0);return}let y=d2/h,b=e?M.move.preview??e.pose:null,d=b&&(a||M.move.space==="local")?Lf(b):lc,g=[];d.forEach((m,w)=>{let v=Ss(Ie(o,pe(m,y))),x=t.querySelector(`[data-part="t${w}"]`),E=v&&Math.hypot(v[0]-c[0],v[1]-c[1])>12&&(!a||(a.translate||[]).includes(w));if(x.style.display=E?"":"none",E){let I=x.querySelector("line");I.setAttribute("x1",c[0]),I.setAttribute("y1",c[1]),I.setAttribute("x2",v[0]),I.setAttribute("y2",v[1]),x.querySelector("circle").setAttribute("cx",v[0]),x.querySelector("circle").setAttribute("cy",v[1]),x.querySelector("text").setAttribute("x",v[0]+9),x.querySelector("text").setAttribute("y",v[1]-7)}let S=Gf(m),T=at(m,S),R=[];for(let I=0;I<=64;I+=1){let N=I/64*Math.PI*2,C=Ss(Ie(o,pe(Ie(pe(S,Math.cos(N)),pe(T,Math.sin(N))),y*.7)));C&&R.push(`${C[0].toFixed(1)},${C[1].toFixed(1)}`)}let _=t.querySelector(`[data-part="r${w}"]`);_.setAttribute("points",R.join(" ")),_.style.display=a&&!(a.rotate||[]).includes(w)?"none":"",g.push({axis:m,pxPerMm:v?[(v[0]-c[0])/y,(v[1]-c[1])/y]:[0,0]})});let p=t.querySelector('[data-part="pivot"]');p.setAttribute("cx",c[0]),p.setAttribute("cy",c[1]),M.gizmo={center:c,pivot:o,handles:g,back:f,limits:a}}function m2(t){let e=(s,r)=>{let n=document.createElementNS(u2,s);for(let[a,i]of Object.entries(r))n.setAttribute(a,i);return n};Fg.forEach((s,r)=>{let n=e("polyline",{"data-part":`r${r}`,class:"ring",stroke:s,fill:"none"}),a=e("title",{});a.textContent=`Rotate about ${Ul[r]}`,n.append(a),t.append(n)}),Fg.forEach((s,r)=>{let n=e("g",{"data-part":`t${r}`,class:"arrow",stroke:s,fill:s}),a=e("title",{});a.textContent=`Move along ${Ul[r]}`;let i=e("text",{stroke:"none"});i.textContent=Ul[r],n.append(a,e("line",{}),e("circle",{r:6}),i),t.append(n)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",y2),t.addEventListener("pointermove",w2),t.addEventListener("pointerup",x2),t.addEventListener("pointercancel",()=>Tm())}function y2(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!M||!e||!M.gizmo||!/^[tr][012]$/.test(e))return;let s=ad();if(!s)return;t.preventDefault(),t.stopPropagation();let r=M.gizmo.limits;if(r&&!((e[0]==="t"?r.translate:r.rotate)||[]).includes(Number(e[1])))return;let n=Nt.getBoundingClientRect();M.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:r?.rotateSnapDeg??null,handle:M.gizmo.handles[Number(e[1])],start:[t.clientX-n.left,t.clientY-n.top],startPose:bs(M.move.preview??s.pose),hadPreview:!!M.move.preview,center:M.gizmo.center,pivot:M.gizmo.pivot,back:M.gizmo.back,changed:!1};try{Nt.setPointerCapture(t.pointerId)}catch{}}function w2(t){let e=M?.move.drag;if(!e)return;let s=Nt.getBoundingClientRect(),r=[t.clientX-s.left,t.clientY-s.top],n=t.shiftKey,a=dc(M.move.snap),i,o;if(e.kind==="translate"){let c=n?a.fineMm:a.mm,l=fc(Of([r[0]-e.start[0],r[1]-e.start[1]],e.handle.pxPerMm),c);i=jf(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(n||c<1?1:0)} mm`}else{let c=Ff(e.handle.axis,e.back,Pf(e.center,e.start,r))*180/Math.PI,l=e.snapDeg??(n?a.fineDeg:a.deg),f=fc(c,l);i=Uf(e.startPose,e.handle.axis,f*Math.PI/180,e.pivot),o=`${f>=0?"+":""}${f.toFixed(0)}\xB0`}e.changed=e.changed||!Mm(i,e.startPose),M.move.preview=bs(i),v2(o,r),M.move.stale=!0,Pt("preview")}function v2(t,e){let s=Nt.querySelector('[data-part="readout"]');s.textContent=t,s.setAttribute("x",e[0]+14),s.setAttribute("y",e[1]-10)}function x2(t){let e=M?.move.drag;e&&(Nt.hasPointerCapture?.(t.pointerId)&&Nt.releasePointerCapture(t.pointerId),M.move.drag=null,Nt.querySelector('[data-part="readout"]').textContent="",e.changed?Pt("commit"):e.hadPreview||od())}function Tm(){let t=M?.move.drag;return t?(M.move.drag=null,M.move.preview=t.hadPreview?t.startPose:null,Nt.querySelector('[data-part="readout"]').textContent="",Hn(),Pt("cancel"),!0):!1}function M2(t,e){let s=M.move;if(e==="escape"){if(Gt&&!Gt.hidden)Gt.hidden=!0;else if(!Rr()){if(!Tm())if(s.preview)od();else if(s.enabled)oo(!1);else return!1}return!0}if(e==="m"&&s.allowed)oo(!s.enabled);else if(e==="l"&&s.enabled)Em(s.space==="world"?"local":"world");else if(e==="enter"&&s.preview&&!s.drag)Pt("commit");else if(t.key==="?")Im(!!Gt?.hidden);else if(e==="a")L.frame(M.bounds||Rs());else return!1;return!0}function Im(t){Gt&&(Gt.hidden=!t)}function k2(t){M&&(M.showLabels=!!t,Xs&&(Xs.hidden=!M.showLabels))}function _m(){if(!M)return;let t=gg(M.baseDescriptor,M.descriptor),e=JSON.stringify([...t]),r=M.signedHarnesses===M.harnesses&&M.signedShown===M.showHarnesses?M.harnessSignature:bg(M.showHarnesses,M.harnesses);if(M.signedHarnesses=M.harnesses,M.signedShown=M.showHarnesses,r===M.harnessSignature&&e===M.harnessMoved)return;r!==M.harnessSignature&&(M.drawnHarnesses=new Map),M.harnessSignature=r,M.harnessMoved=e,M.showHarnesses||Rr(),M.harnessTubes=[];let n=Ll;for(let a of M.showHarnesses?yg(M.harnesses,t):[]){let i=M.drawnHarnesses.get(a.harness);(i?.entry!==a||i.used>n)&&(i={entry:a,...Mg(hg([a]),n)},M.drawnHarnesses.set(a.harness,i)),n-=i.used;for(let o of i.tubes)M.harnessTubes.push(o)}M.scene.setTubes(M.harnessTubes,Rm),M.harnessOverlay.signature="",Lm(),Ne.key=""}var Rm=t=>fg(t,M.harnessEmphasis);function S2({selected:t=[],lit:e=null}={}){M&&(M.harnessEmphasis={selected:new Set(t),lit:e&&new Set(e)},M.scene.setTubeColors(Rm),Ne.key="")}function E2(t){M&&(M.routeMode=!!t,M.routeMode||(Rr(),V?.style.cursor==="grab"&&(V.style.cursor="")))}function Cm(t){let{right:e}=L.basis(),s=Ss(t),r=Ss(Ie(t,e));return s&&r?Math.hypot(r[0]-s[0],r[1]-s[1]):0}function cd(t){if(!M?.harnessTubes.length||!we)return null;let e=V.getBoundingClientRect(),s=M.routeMode?10:5,r=Ig(M.harnessTubes,[t.clientX-e.left,t.clientY-e.top],Ss,Cm,s);return r?{tube:M.harnessTubes[r.index],pointMm:r.pointMm}:null}function Nm(t,e=!1){M&&(Qe(),M.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function ld(t,e){M?.onHarness?.({type:"drag",phase:t,...Tg(e)})}function Bm(t,e){let s=Eg({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:L.basis(),pxPerMm:Cm(e.fromMm)});return s.pointerId=t.pointerId,s.capture=e.capture||"canvas",M.harnessDrag=s,s}function Om(t){let e=M?.harnessDrag;if(!e)return!1;let s=Ag(e,[t.clientX,t.clientY]);return s&&(M.harnessDrag={...s.drag,pointerId:e.pointerId,capture:e.capture}),s&&M.routeMode&&M.move.allowed&&ld(s.phase,M.harnessDrag),!0}function Pm(t){let e=t?.capture==="overlay"?Kn:V;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function Fm(t){let e=M?.harnessDrag;if(!e)return!1;if(Pm(e),M.harnessDrag=null,M.routeMode&&M.move.allowed&&e.moved)return ld("end",e),!0;let s=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return Nm(s,t.shiftKey),!0}function Rr(){let t=M?.harnessDrag;return t?(Pm(t),M.harnessDrag=null,t.moved&&M.routeMode&&M.move.allowed&&ld("cancel",t),!0):!1}function A2(t){!M?.routeMode||!V||(V.style.cursor=cd(t)?"grab":"")}var T2="http://www.w3.org/2000/svg";function xt(t,e={}){let s=document.createElementNS(T2,t);for(let[r,n]of Object.entries(e))s.setAttribute(r,n);return s}function Lm(){let t=Kn;if(!M||!t)return;if(!M.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),M.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(M.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===M.harnessOverlay.signature)return;let{handles:s,flags:r}=pg(M.harnesses),n=[],a=[];for(let i of r){let o=xt("g",{class:`harness-flag ${i.kind}`});o.append(xt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(xt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=xt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),n.push(o),a.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of s){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=xt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(xt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(xt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(xt("circle",{r:6,class:"handle-body auto"})):c.append(xt("circle",{r:6,class:"handle-body"}),xt("circle",{r:2,class:"handle-dot"}));let l=xt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),n.push(c),a.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...n),t.toggleAttribute("hidden",!a.length),M.harnessOverlay={signature:e,items:a}}function I2(){let t=Kn;if(!t||!M)return;if(!M.showHarnesses){t.toggleAttribute("hidden",!0);return}Lm();let e=M.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!e.length||!we)return;let s=yo(),r=`${M.harnessOverlay.signature}|${s?.width||0}x${s?.height||0}|${we.matrix.join(",")}`;if(r!==Sr){Sr=r;for(let n of e){let a=Ss(n.atMm);n.node.style.display=a?"":"none",a&&n.node.setAttribute("transform",`translate(${a[0].toFixed(1)} ${a[1].toFixed(1)})`)}}}function _2(){let t=Kn;t&&(t.addEventListener("pointerdown",e=>{let s=e.target.closest?.("[data-harness-handle]");if(!M||!s)return;let r=M.harnessOverlay.items.find(n=>n.key===s.dataset.harnessHandle);if(!(!r||r.positionMm==null)){e.preventDefault(),e.stopPropagation(),Bm(e,{harness:r.harness,kind:r.kind,id:r.id,fromMm:r.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{Om(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{Fm(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>Rr()))}function R2(){Xs&&(M.labelsDrawn=null,Xs.replaceChildren(...M.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let s=document.createElement("strong");s.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(s);let r=t.standIn?Bn[t.standIn]?.label:"";if(r){let n=document.createElement("span");n.textContent=r,e.append(n)}return t.label=e,e})))}function C2(){if(!Xs||!we)return;if(Xs.hidden=!M.showLabels,!M.showLabels){M.labelsDrawn=null;return}let t=V.getBoundingClientRect(),e=id(),s=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(we.matrix,",")}`;if(M.labelsDrawn?.placed===M.placed&&M.labelsDrawn.key===s)return;M.labelsDrawn={placed:M.placed,key:s};let r=t.width/Math.max(1,V.width),n=t.height/Math.max(1,V.height);for(let a of M.placed){if(!a.label)continue;let[i,o,,c,l,f]=a.worldBounds,u=Ba(we.matrix,[(i+c)/2,(o+l)/2,f],we.viewport),h=u&&u.x>=0&&u.y>=0&&u.x<=V.width&&u.y<=V.height;a.label.hidden=!h,h&&(a.label.style.transform=`translate(${(u.x*r).toFixed(1)}px, ${(u.y*n).toFixed(1)}px) translate(-50%, -100%)`),a.label.classList.toggle("selected",e===a.occurrence.path)}}var Ne={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function N2(t,e,s,r){let n=we.matrix,a=!1;for(let d=0;d<16;d+=1)if(n[d]!==Ne.matrix[d]){a=!0;break}let i=!1;if(Ne.scene!==M.scene&&(Ne.scene=M.scene,i=!0,a=!0),Ne.dragged&&(a=!0),Ne.dragged=!1,a){let d=!i&&Ne.at>0;return Ne.matrix.set(n),Ne.key="",Ne.at=t,d&&(Ne.movedAt=t),Ne.interactive=d,!0}let o=[V.width,V.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,M.showLabels,M.explode,s,Ar(),id(),M.scene.tubeVersion];for(let d of M.scene.renderers){let g=e.get(d);o.push(d.version,d.occurrenceCount,d.selectedOccurrence,d.dimCopper,d.standIn?d.boxColor.join(","):"",g?[...g.visibleLayers].join(","):"",g?.layerOffsets?Array.prototype.join.call(g.layerOffsets,","):"")}let c=o.join("|"),l=r==null?!!(s||k.activeNetId||k.selectedFeatureId):r<Va,f=c!==Ne.key,u=l&&t-Ne.at>=ry,h=Ne.interactive&&t-Ne.movedAt>=ny;if(!(h||f||u||t-Ne.at>sy))return!1;let b=Ne.interactive&&!h&&k.dragging;return Ne.interactive=b,Ne.key=c,Ne.at=t,!0}function jm(t){return{isCurrent(){return Oe(t)},nets:()=>A.scene.nets,quietly(e){Je=!0;try{e()}finally{Je=!1}},takeEcho(e){let s=Tp(e,Kl);return Kl=null,s},selectNet:md,selectFeature:Ys,selectComponent:yd,clearSelection:Qe,anyEmphasis:Cr,showNetProbe:ud,restoreVisibility:Km,isolating:()=>k.isolateNet,isolateLitNets:Tr,setNetIsolation:Nr,setGpuBudget(e){k.gpuBudgetBytes=e;for(let s of M?M.boards.values():[A])s.tiersCheckedAt=0},setStatsOverlay:Jm,stats:Ym,pickAt(e,s){return Iy(e,s)},getViewState:Um,setLayerVisible:py,applyLayerPreset:by,setShowBoard:gy,setShowComponents:my,setShowPlaceholders:yA,setRealisticColors:xA,setBoardLayerVisible:vA,setSeparation:yy,setNavigationSensitivity:wy,showNetLayers:gd}}function B2(){Se.depth?.destroy(),Object.assign(Se,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),lo.clear(),uo.clear(),Ts=null}function Ft(){!no||jl||(jl=!0,queueMicrotask(()=>{jl=!1,no?.(Um())}))}function Um(){let t=k.mode==="3d"?A.visible3dLayers:A.desiredCompareLayers;return{mode:k.mode,layers:A.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:Eo(So(e)),visible:t.has(Number(e.id))})),boardLayers:wA(),showBoard:k.showBoard,showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,realisticColors:k.realisticColors,separation:M?M.separation.get(Og())||0:k.separation,navigationSensitivity:k.navigationSensitivity,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||Cr(),...M?{boards:n2(),selectedBoard:Og()}:{}}}function Mo(t,e=null){if(M?.move.enabled&&qn(),Je)return;Kl=t;let s=M?.bodyKey??(A.renderer&&!A.renderer.identityOnly?A.renderer.occurrenceKeys[k.selectedOccurrence]:null),r=t&&s!=null?{...t,occurrence:s}:t;Vn?.(r&&e?{...r,part:e}:r)}function O2(t){let e=A.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function dd(t){if(!t||!A.renderer||A.renderer.identityOnly)return t;let e=A.renderer.occurrenceMatrices[k.selectedOccurrence];return e?Ut(e,t):t}function Dm(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function zm(t,e=A){if(!t)return null;let s=Ir(t),r=String(t.padNumber||t.pin||t.pinNumber||""),n=e.scene.nets.find(a=>Number(a.id)===Number(t.netId||0));if(s&&r)return{kind:"terminal",sourceContext:"3D",reference:s,pin:r,netUid:n?.uid,netName:n?.name,netCode:n?Number(n.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(s){let a=Zl(s,e);return{kind:"component",sourceContext:"3D",reference:s,componentUid:a?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return Dm(n,t)}function Gm(){k.showBoard=!0,k.showComponents=!0,$s(),typeof Ze=="function"&&Ze()}function Cr(){return Gn().size>0||!!M?.emphasisSets.length}function Gn(){let t=new Set(A.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function ud(){if(A.analytic||M&&Ue().some(t=>t.analytic)){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}Qd(k),$s(),typeof Ze=="function"&&Ze()}function Km(){Zd(k),$s(),typeof Ze=="function"&&Ze()}async function Vm(t,e,s={}){let r=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,n=performance.now();if(t.semanticGeometry.analytic){if(!await jE(t,e,s))return!1}else if(r){if(t.scene.manifestUrl=new URL(r,location.href).toString(),t.scene.manifest=await Hm(t.scene.manifestUrl,t),s.scene_manifest_fetch_parse_ms=performance.now()-n,!Oe(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},s.scene_manifest_fetch_parse_ms=0;n=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Zs(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Zs(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);s.scene_manifest_index_ms=performance.now()-n;let a=Xm(t);for(let i of a)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function P2(t,e={},s=null){let r=performance.now(),n=A.semanticGeometry.assets?.components_glb,a=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=n&&!A.deferComponents&&!a?cm(n,A).catch(()=>null):null,o=A.semanticGeometry.analytic?ms.create(V).then(u=>(vs.prewarm(u),u)):null;if(!await Vm(A,t,e)){o&&o.then(u=>u?.dispose?.()).catch(()=>{});return}let c=performance.now();if(A.renderer=o?await o:await ms.create(V),e.webgpu_renderer_create_ms=performance.now()-c,!Oe(t)){A.renderer?.dispose?.(),A.renderer=null;return}A.renderer.setBarrels(xc(A.scene.manifest.barrels,A.scene.manifest.layers)),$n(),c=performance.now();let l=await dm(t,A,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Oe(t)||(A.scene.runtimeBounds=l||jr(A.scene.manifest.bbox),L=new Dr(A.scene.runtimeBounds),L.setNavigationSensitivity(k.navigationSensitivity),Dn&&(await F2(t),!Oe(t)||(await L2(t),!Oe(t)))))return;c=performance.now(),pd(),Sy(),Dn&&(_A(),IA()),vy(),Cy(),e.controls_and_bindings_ms=performance.now()-c;let f={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(po.textContent=f[A.viewerReadiness.stage]||"Loading 3D assets",Bt(t),A.semanticGeometry.assets?.components_glb&&!A.deferComponents){let u=performance.now();ko(t,A,i).then(()=>{Oe(t)&&(Ug(l),A.renderer?.invalidate?.(),s?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:A.viewerReadiness.stage,elapsed_ms:performance.now()-u,bytes_loaded:A.loadedBytes}))}).catch(()=>{})}else Ug(l);c=performance.now(),await new Promise(u=>requestAnimationFrame(u)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-r}async function F2(t=Ke){let e=A.semanticGeometry.assets?.schematic_native_manifest||A.semanticGeometry.schematic_vector?.path||A.semanticGeometry.schematic_scene?.path,s=A.semanticGeometry.assets?.schematic_manifest||A.semanticGeometry.schematic_world?.path,r=fe("[data-workspace=schematic]");if(!e&&!s){r.disabled=!0,r.title="No schematic world assets are available";return}let n=[e,s].filter(Boolean),a=null;for(let o of n)try{J.manifestUrl=new URL(o,location.href).toString();let c=await li.create(nt,J.manifestUrl);if(!Oe(t))return;z=c,z.setFlowOverlayCanvas(to);break}catch(c){if(a=c,z=null,o===s)throw c}if(!z)throw a||new Error("Failed to load schematic viewer assets");J.manifest=z.manifest,J.pages=z.pages,J.byId=new Map(J.pages.map(o=>[o.id,o])),k.selectedPageId=J.pages[0]?.id||"",z.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(J.rendererMode).toLowerCase())&&(be=fi.create(eo,J.manifestUrl,J.manifest,z.featuresByPage,{onSelect:bA,onBlank:Xn,onHighlightNet:uy,onOpenPage:hA,onFallback:o=>{J.domFallbackReason=o,console.warn(o)}}),be.preloadPages(J.pages)),z.preloadOverview()}async function L2(t=Ke){let e=A.semanticGeometry.assets?.bom||A.semanticGeometry.bom?.path,s=fe("[data-workspace=bom]");if(!e){s&&(s.disabled=!0,s.title="No BoM artifact is available");return}try{let r=await da.create(so,new URL(e,location.href).toString(),{onSelectReference:n=>yd(n,!0)});if(!Oe(t))return;kt=r}catch(r){if(!Oe(t))return;console.warn(r),s&&(s.disabled=!0,s.title=r?.message||"BoM artifact could not be loaded")}}async function Hm(t,e=A){if(e.assetCache)return e.assetCache.fetchJson(String(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return s.json()}var j2=24*1024*1024,qs={bytes:0,waiting:null};async function U2(t){for(;;){if(qs.bytes===0||qs.bytes+t<=j2){qs.bytes+=t,qs.waiting??=new Promise(e=>requestAnimationFrame(()=>{qs.bytes=0,qs.waiting=null,e()}));return}await qs.waiting}}function D2(t){return t.packed?t.packed.vertices.byteLength+t.packed.indices.byteLength:oc(t.position.length/3,t.indices.length)}function qm(t,e){return t?"all":e?"lit":"none"}function Wm(){return k.mode!=="layer"?A.visible3dLayers:ue.phase==="reveal"?G2(ue.previous,ue.target):A.compareLayers}function Xm(t=A){let e=t.scene.copperLayers.map(s=>Number(s.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function z2(){let t=A.desiredCompareLayers.size?A.desiredCompareLayers:A.compareLayers;return t.size?new Set([...t].map(Number)):Xm()}function G2(...t){let e=new Set;for(let s of t)for(let r of s||[])e.add(Number(r));return e}function Rs(t=A){return t.scene.runtimeBounds||jr(t.scene.manifest?.bbox)}function $m(t,e){let{back:s}=L.basis(),r=!!(e||L.orthographic);return{eye:Ie(L.focus,pe(s,L.distance)),orthographic:r,pixelScale:r?t/Math.max(1e-9,L.orthoScale):t/2/Math.tan(L.fov/2)}}function Ym(){if(M)return K2();let t=A.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!A.renderer||A.renderer.identityOnly;return{occurrences:A.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:A.renderer?.frameStats.triangles||0,draws:A.renderer?.frameStats.draws||0,highlightDraws:A.renderer?.frameStats.highlightDraws||0,highlightPixels:A.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:A.renderer?.gpuMemoryBytes()||0,gpuBreakdown:A.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:A.scene.componentTier,componentEvictions:A.scene.componentEvictions,tileEvictions:A.tileEvictions,visibleTileMisses:A.visibleTileMisses||0,cache:A.assetCache?A.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function K2(){let t=Ue(),e=t.map(s=>s.scene.componentTier);return{occurrences:M.scene.occurrenceCount||0,lod:M.scene.cullCounts(),triangles:M.scene.frameStats.triangles,draws:M.scene.frameStats.draws,gpuMemoryBytes:M.scene.gpuMemoryBytes(),gpuBreakdown:M.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(s=>s==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((s,r)=>s+r.scene.componentEvictions,0),tileEvictions:t.reduce((s,r)=>s+r.tileEvictions,0),visibleTileMisses:t.reduce((s,r)=>s+(r.visibleTileMisses||0),0),cache:t.find(s=>s.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function Jm(t){k.showStats=!!t,jn&&(jn.hidden=!k.showStats),Qm()}function Qm(){if(!jn||!k.showStats)return;let t=Ym(),{full:e,board:s,body:r,box:n,culled:a}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+s+r+n} visible)`],["Detail",`${e} full \xB7 ${s} board \xB7 ${r} body \xB7 ${n} box \xB7 ${a} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];jn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}function V2(t,e,s){let r=M.componentDecodes,n=r.get(t);return n||(n={decoded:s(),taken:new Set},r.set(t,n),n.decoded.catch(()=>{r.get(t)===n&&r.delete(t)})),n.taken.add(e),[...M.boards.values()].some(i=>i.bundleUrl===e.bundleUrl&&!n.taken.has(i)&&(i.loadState==="waiting"||i.loadState==="loading"))||r.delete(t),n.decoded}async function ko(t=Ke,e=A,s=null){let r=e.semanticGeometry.assets?.components_glb;if(!r||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let n;try{let y=new URL(r,location.href).toString(),b=async()=>{let d=(s?await s:null)||await(ql(e)?ql(e)(y):fetch(y,{cache:"no-store"}).then(g=>{if(!g.ok)throw new Error(`Failed to load ${y}: ${g.status}`);return g.arrayBuffer()}));return Oe(t)?_f(d,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3}):null};if(n=await(M?V2(y,e,b):b()),!n){e.scene.componentTier="idle";return}}catch(y){if(Oe(t)){let b=Jd(e.scene.componentFailures,performance.now());e.scene.componentFailures=b.failures,e.scene.componentRetryAt=b.retryAt,e.scene.componentTier="failed"}throw y}if(!Oe(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:a,byteLength:i,featureBounds:o,componentNodeCounts:c}=n,l=e.renderer.shareFrom||e.renderer,f=e.semanticGeometry.assets?.components_glb?new URL(e.semanticGeometry.assets.components_glb,location.href).toString():"";if(!!(f&&l.sharedAllocations?.has(`${f}#inst:0`))||await U2([...a.instanced.map(y=>y.primitive),...a.baked].reduce((y,b)=>y+D2(b),0)),!Oe(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[y,b]of o||[]){let d=e.scene.componentFeatures.get(y);d&&$2(d.featureId,b,e)}for(let[y,b]of c||[])e.scene.componentModelCounts.set(y,b);e.hiddenComponentRequest&&ky(e.hiddenComponentRequest),e.xrayKey=null;let h=(y,b)=>({kind:"component",layerId:0,material:y.material,color:y.material.baseColor,...b?{shareKey:b}:{}});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(a.instanced.map((y,b)=>({primitive:y.primitive,placements:y.placements,metadata:h(y.primitive,f?`${f}#inst:${b}`:null)}))),...a.baked.map((y,b)=>e.renderer.addPrimitive(y,h(y,f?`${f}#baked:${b}`:null)))]}function ql(t=A){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function Zm(t,e,s=!1){return t.scene.componentTier!=="loaded"||!s&&e-t.scene.componentsWantedAt<=OE?!1:(t.renderer.removeEntries(t.scene.componentEntries),t.scene.componentEntries=[],t.scene.componentTier="idle",t.scene.componentEvictions+=1,!0)}function H2(t){if(!M)return;let e=Ue();if(!e.length)return;let s=M.scene.gpuMemoryBytes(),r=k.gpuBudgetBytes;for(let a of e){if(!a.renderer||t-(a.tiersCheckedAt||0)<250)continue;a.tiersCheckedAt=t;let i=a.renderer.cullCounts,o=i.board+i.body>0&&s<r*.9,c=a.renderer.identityOnly&&!a.deferComponents||!a.renderer.identityOnly&&(i.full>0||o);(i.full>0||o&&s<r)&&(a.scene.componentsWantedAt=t),a.scene.componentTier==="failed"&&jo(t,a.scene.componentFailures,a.scene.componentRetryAt)&&(a.scene.componentTier="idle"),c&&a.scene.componentTier==="idle"&&a.semanticGeometry.assets?.components_glb&&ko(Ke,a).catch(l=>console.warn("Failed to load components",l)),a.gpuBytes=a.renderer.gpuMemoryBytes()}s=M.scene.gpuMemoryBytes();let n=450*1024*1024;if(s>n)for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastWallUseAt||0)-(o.analytic?.analytic?.lastWallUseAt||0))){if(s<=n)break;let i=a.analytic?.analytic;!i||t-(i.lastWallUseAt||0)<=5e3||i.evictDetailBuffers?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}if(s>n)for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastInnerUseAt||0)-(o.analytic?.analytic?.lastInnerUseAt||0))){if(s<=n)break;let i=a.analytic?.analytic;!i||!i.innerLoaded||t-(i.lastInnerUseAt||0)<=5e3||Hl(a)||!k.showBoard||io()||a.renderer.innerCopperMode!=="none"||i.evictInnerSlices?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}if(!(s<=r)){for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastWallUseAt||0)-(o.analytic?.analytic?.lastWallUseAt||0))){if(s<=r)break;let i=a.analytic?.analytic;!i||t-(i.lastWallUseAt||0)<=sm||i.evictDetailBuffers?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}if(!(s<=r)){for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastInnerUseAt||0)-(o.analytic?.analytic?.lastInnerUseAt||0))){if(s<=r)break;let i=a.analytic?.analytic;!i||!i.innerLoaded||t-(i.lastInnerUseAt||0)<=tm||Hl(a)||!k.showBoard||io()||a.renderer.innerCopperMode!=="none"||i.evictInnerSlices?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}if(!(s<=r))for(let a of[...e].sort((i,o)=>i.renderer.cullCounts.full-o.renderer.cullCounts.full||i.scene.componentsWantedAt-o.scene.componentsWantedAt)){if(s<=r)break;Zm(a,t)&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}}}}function q2(t,e=A){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let s=e.renderer.cullCounts,r=s.board+s.body>0,n=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(s.full>0||r);n&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&jo(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),n&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&ko(Ke,e).catch(o=>console.warn("Failed to load components",o));let a=()=>e.renderer.gpuMemoryBytes();if(e.gpuBytes=a(),e.gpuBytes<=k.gpuBudgetBytes)return;let i=e.analytic?.analytic;i&&t-(i.lastWallUseAt||0)>sm&&i.evictDetailBuffers?.()&&(e.gpuBytes=a(),e.gpuBytes<=k.gpuBudgetBytes)||i&&i.innerLoaded&&t-(i.lastInnerUseAt||0)>tm&&k.showBoard&&k.separation<=.001&&e.renderer.innerCopperMode==="none"&&i.evictInnerSlices?.()&&(e.gpuBytes=a(),e.gpuBytes<=k.gpuBudgetBytes)||Zm(e,t)&&(e.gpuBytes=a())}var Lg=4e-4,jg=5e-5,W2={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function Ug(t,e=A){if(!e.renderer)return;let s=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&s.set(i.designator,i);let r=(t?.[5]??8e-4)+jg,n=(t?.[2]??-8e-4)-jg,a=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=s.get(i.designator);if(!c||c.bounds||!l)continue;let[f,u,h,y]=l.bbox_mm.map(Number),b=String(l.layer||"").startsWith("B."),d=[f/1e3,-y/1e3,b?n-Lg:r,h/1e3,-u/1e3,b?n:r+Lg];c.bounds=d,c.placeholder=!0,a.push(X2(d,o))}if(a.length)for(let i of Qs(a))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function X2([t,e,s,r,n,a],i){let o=[[[0,0,1],[[t,e,a],[r,e,a],[r,n,a],[t,n,a]]],[[0,0,-1],[[t,n,s],[r,n,s],[r,e,s],[t,e,s]]],[[1,0,0],[[r,e,s],[r,n,s],[r,n,a],[r,e,a]]],[[-1,0,0],[[t,n,s],[t,e,s],[t,e,a],[t,n,a]]],[[0,1,0],[[r,n,s],[t,n,s],[t,n,a],[r,n,a]]],[[0,-1,0],[[t,e,s],[r,e,s],[r,e,a],[t,e,a]]]],c=new Float32Array(72),l=new Float32Array(72),f=new Uint32Array(36);return o.forEach(([u,h],y)=>{h.forEach((d,g)=>{c.set(d,(y*4+g)*3),l.set(u,(y*4+g)*3)});let b=y*4;f.set([b,b+1,b+2,b,b+2,b+3],y*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:f,material:W2,bounds:[t,e,s,r,n,a]}}function $2(t,e,s=A){let r=s.scene.features.get(Number(t));if(!r||!e.length)return;let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let a=0;a<e.length;a+=3)n[0]=Math.min(n[0],e[a]),n[1]=Math.min(n[1],e[a+1]),n[2]=Math.min(n[2],e[a+2]),n[3]=Math.max(n[3],e[a]),n[4]=Math.max(n[4],e[a+1]),n[5]=Math.max(n[5],e[a+2]);r.bounds=r.bounds?[Math.min(r.bounds[0],n[0]),Math.min(r.bounds[1],n[1]),Math.min(r.bounds[2],n[2]),Math.max(r.bounds[3],n[3]),Math.max(r.bounds[4],n[4]),Math.max(r.bounds[5],n[5])]:n}function So(t,e=A){return Rd(t,e.scene.copperLayers)}var Y2=[.55,.35,.16,.78];function ey(t=A){return Cd(t.topology?.board?.stackup?.copper_finish)}function J2(t,e=A){return Nd(t,e.scene.copperLayers)}var Q2=.25;function Ar(t=A){if(!k.realisticColors||k.mode==="layer"||!k.showBoard)return 0;let e=M&&M.boards.get(t.key)===t?vm(t):k.separation;return 1-he(e/Q2,0,1)}function co(t,e=A){let s=J2(t,e)?ey(e):Fr.copper;return ty(So(t,e),s,Ar(e))}function ty(t,e,s){return t.map((r,n)=>r+(e[n]-r)*s)}function Z2(t,e=Ke){if(e===Ke&&M&&L){qE(t,e);return}if(e!==Ke||!A.renderer||!L)return;if(!_s()&&Ts){zt=t,Ms||Bt(e);return}let s=performance.now(),r=Math.max(0,t-zt);if(k.workspace==="schematic"&&z){zt=t;let h=z.visiblePages(),y=be?cA(h):[];z.setDomDetailPageIds(y.map(b=>b.id)),J.visiblePages=z.render(),be?.syncWorldPages(y,z,{activeNetUid:J.activeNetUid}),Ny(),Yl(r,performance.now()-s),Jl(t),Bt(e);return}let n=Math.min(.05,(t-zt)/1e3);zt=t,L.update(n),A.renderer.resize();let a=Ln();A.scene.copperRealism!==Ar()&&$n();for(let h of A.renderer.entries)h.layerOffset=a[h.layerId]||0;lA(t),Is=ly(t);let i=dA(t);we={layerId:0,viewport:{x:0,y:0,width:V.width,height:V.height},matrix:L.matrix(V.width,V.height,k.mode==="layer"),lod:$m(V.height,k.mode==="layer")},A.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=Gn(),c=o.size>0&&!!A.analytic&&!!A.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?oy(t,[...o].sort((h,y)=>h-y).join(",")):1/0;iy(c?o:null),A.renderer.setInnerCopperMode(qm(!k.showBoard||k.separation>.001||c,o.size>0));let f=k.mode==="3d"?A.visible3dLayers:Wm(),u={panels:[we],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:a,visibleLayers:f,showBoard:k.showBoard&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?fd:he(1-k.separation/.1,0,1),xrayParts:c?A.xrayParts:null,boardOpacity:c?ay:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:Is,layerAlphas:i,visibleTileIds:k.mode==="3d"?A.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c||!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&A.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(Ts=u,aA(t,u)){A.renderer.render(u),A.renderer.prewarmInteractive?.(),yr(),PA();for(let h of uo)h()}q2(t),Yl(r,performance.now()-s),Jl(t),Bt(e)}var sy=1e3,ry=1e3/30,ny=24,ay=.12,fd=.28,eA=.22;function iy(t,e=A){let s=t?`x${[...t].sort((o,c)=>o-c).join(",")}`:"";if(s===e.xrayKey||!e.renderer)return;e.xrayKey=s;let r=My(e),n=Lo(e.hiddenComponentRequest||[],r).hiddenFeatureIds;if(!t){e.xrayParts=null,e.renderer.setHiddenFeatureIds(n);return}let a=o=>{let c=Yd(r,o,n);e.xrayParts=c.shownFeatureIds,e.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let i=e.analytic;tA(e,t).then(o=>{!e.renderer||e.analytic!==i||e.xrayKey!==s||a(o)}).catch(()=>{})}async function tA(t,e){let s=t.analytic;if(!s?.pack||!s.netIds)return[];let r=t.netPartCache||=new Map,n=new Set;return await Promise.all([...e].map(async a=>{let i=r.get(a);i||(i=sA(s,a),r.set(a,i));for(let o of await i)n.add(o)})),n}async function sA(t,e){let s=t.netIds,r=[];for(let a=0;a<s.length;a+=1)s[a]===e&&r.push(Promise.resolve().then(()=>t.pack.binding(a)).catch(()=>null));let n=new Set;for(let a of await Promise.all(r))a?.refdes&&a.pad_number!==void 0&&a.pad_number!==""&&n.add(String(a.refdes));return n}var Xi={key:"",at:-1/0};function oy(t,e){let s=`${e}|${k.selectedFeatureId||0}`;return s!==Xi.key&&(Xi.key=s,Xi.at=s==="|0"?-1/0:t),(t-Xi.at)/1e3}var Fe={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},Ts=null,Se={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},lo=new hi(3e3),uo=new Set,Yi={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Dg={cullTiles:!0};function rA(t,e){let s=A.renderer;Se.canvas||(Se.canvas=document.createElement("canvas"),Se.context=Se.canvas.getContext("webgpu")),!(Se.width>=t&&Se.height>=e&&Se.depth)&&(Se.width=Math.max(Se.width,t),Se.height=Math.max(Se.height,e),Se.canvas.width=Se.width,Se.canvas.height=Se.height,Se.context.configure({device:s.device,format:s.format,alphaMode:"opaque"}),Se.depth?.destroy(),Se.depth=s.device.createTexture({label:"inset-depth",size:[Se.width,Se.height],format:s.depthFormat,sampleCount:s.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),Se.depthView=Se.depth.createView())}function cy(){return!!(A.renderer&&Ts&&k.workspace==="pcb")}function nA(t,e,s="inset"){if(!cy())return!1;let r=t.clientWidth,n=t.clientHeight;if(!r||!n)return!1;let a=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(r*i),c=Math.round(n*i);rA(o,c);let l=Wt(A.scene.runtimeBounds),f=Jc(e,r,n,l,e.focusZ??0);lo.record(s,f,a);let u={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:f,lod:Ts.panels[0].lod},h=Ts.visibleTileIds,y=A.renderer.renderInto({colorView:Se.context.getCurrentTexture().createView(),depthView:Se.depthView,width:Se.width,height:Se.height},u,{...Ts,panels:[u],visibleTileIds:h,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(Se.canvas,0,0,o,c,0,0,o,c),Yi.frames+=1,Yi.cpuMs+=performance.now()-a,Yi.lastTriangles=y.triangles,!0}function aA(t,e){let s=e.panels[0].matrix,r=!1;for(let u=0;u<16;u+=1)if(s[u]!==Fe.matrix[u]){r=!0;break}if(r){let u=Fe.at>0&&k.mode==="3d"&&!e.compareMode;return e.interactive=u,Fe.matrix.set(s),Fe.key="",Fe.at=t,u&&(Fe.movedAt=t),Fe.interactive=u,!0}let n=[V.width,V.height,A.renderer.version,A.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,A.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([u,h])=>`${u}:${h}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),a=!!(e.activeNetId||A.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<Va||!e.xray&&a:!!(a||e.selectedFeatureId))&&t-Fe.at>=ry,c=Fe.interactive&&t-Fe.movedAt>=ny;if(!(c||o||n!==Fe.key||!iA(e.visibleTileIds,Fe.tiles)||t-Fe.at>sy))return!1;let f=Fe.interactive&&!c&&k.dragging&&k.mode==="3d"&&!e.compareMode;return e.interactive=f,Fe.interactive=f,Fe.key=n,Fe.tiles=e.visibleTileIds,Fe.at=t,!0}function iA(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function oA(t){if(!z||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=z.pagePixelWidth(t),s=t.heightMm/Math.max(1e-6,z.scale),r=z.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:s,sourcePxPerMm:r,area:e*s}}function cA(t){if(!be||!z)return[];let e=t||[],s=Math.max(1,nt.clientWidth*nt.clientHeight);return e.map(a=>({page:a,...oA(a)})).filter(a=>a.widthPx>=760&&a.heightPx>=520&&a.area>=s*.36&&a.sourcePxPerMm>=1.25).sort((a,i)=>i.area-a.area).slice(0,1).map(a=>a.page)}function Ln(t=A){let e=Rs(t),s=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),r=k.separation*k.separation*he(s*.12,8,25)/1e3,n=`${k.separation}:${r}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===n)return t.scene.layerZOffsets;let a=t.scene.layerZOffsets;a.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{a[Number(o.id)]=(i-c)*r}),t.scene.layerZOffsetSignature=n,a}function ly(t){if(k.mode!=="layer")return We.key="3d",We.current.clear(),new Map;let e=A.scene.copperLayers.filter(g=>A.compareLayers.has(Number(g.id))),s=Math.max(1,e.length),r=V.width/Math.max(1,V.height),n=1;s===2?n=r>=1?2:1:s===3||s===4?n=2:s>4&&(n=Math.ceil(Math.sqrt(s*r)));let a=Math.ceil(s/n),i=Rs(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,f=c*1.22,u=e.map((g,p)=>{let m=p%n,w=Math.floor(p/n);return{layer:g,layerId:Number(g.id),column:m,row:w,offset:[(m-(n-1)/2)*l,((a-1)/2-w)*f,0]}}),h=`${n}x${a}:${u.map(g=>g.layerId).join(",")}`;if(h!==We.key){We.key=h,We.started=t,We.from=new Map(We.current);let g=n*o+(n-1)*(l-o),p=a*c+(a-1)*(f-c);L.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],L.targetOrthoScale=Math.max(p,g/r)*1.08}let y=he((t-We.started)/420,0,1),b=1-Math.pow(1-y,3),d=new Map;for(let g of u){let p=We.from.get(g.layerId)||[0,0,0],m=g.offset.map((w,v)=>p[v]+(w-p[v])*b);d.set(g.layerId,m),We.current.set(g.layerId,m)}if(ue.phase==="reveal")for(let g of ue.previous)d.has(Number(g))||d.set(Number(g),ue.previousOffsets.get(Number(g))||[0,0,0]);for(let g of[...We.current.keys()])u.some(p=>p.layerId===g)||We.current.delete(g);return d}function Wn(t){let e=new Set([...t].map(Number));if(!(zg(e,A.desiredCompareLayers)&&ue.phase!=="idle")){if(A.desiredCompareLayers=e,zg(e,A.compareLayers)){ue.phase="idle",ue.previous.clear(),ue.target.clear();return}ue.phase="preload",ue.previous=new Set(A.compareLayers),ue.target=new Set(e),ue.previousOffsets=new Map(We.current),ue.started=performance.now()}}function hd({snap:t=!0}={}){k.mode="layer";let e=z2();A.desiredCompareLayers=new Set(e),!A.compareLayers.size&&e.size&&(A.compareLayers=new Set(e)),ue.phase="idle",ue.previous.clear(),ue.target.clear(),We.key="",L.setAxis("z",!1),A.renderer?.resize(),Is=ly(performance.now()),t&&L.snap()}function lA(t){if(!(k.mode!=="layer"||ue.phase==="idle")){if(ue.phase==="preload"){ue.phase="reveal",ue.started=t,ue.previousOffsets=new Map(We.current),A.compareLayers=new Set(ue.target),We.key="";return}ue.phase==="reveal"&&t-ue.started>=Xg&&(A.compareLayers=new Set(ue.target),ue.phase="idle",ue.previous.clear(),ue.target.clear(),ue.previousOffsets.clear())}}function dA(t){if(k.mode!=="layer"||ue.phase!=="reveal")return null;let e=he((t-ue.started)/Xg,0,1),s=e*e*(3-2*e),r=new Map;for(let n of ue.previous)r.set(Number(n),ue.target.has(Number(n))?1:1-s);for(let n of ue.target)r.set(Number(n),ue.previous.has(Number(n))?1:s);return r}function zg(t,e){if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function pd(){if(k.workspace==="schematic"){fA();return}if(k.workspace==="bom"){uA();return}if(k.workspace==="stackup")return;bo.textContent=A.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",go.textContent="Layers",mo.textContent="Visibility and compare",fe('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",fe('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;wr&&(wr.innerHTML=t),Mt.innerHTML=`
    ${wr?"":t}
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
    </label>`,Ze(),MA()}function uA(){bo.textContent="BoM A0",go.textContent="Bill of Materials",mo.textContent="Grouped procurement view",fe('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",fe('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=kt?.payload?.counts||{};Mt.innerHTML=`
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
    </div>`,Xe.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Ge.querySelector("#clear-selection")?.addEventListener("click",Qe)}function fA(){bo.textContent=be?"Schematic SVG DOM":J.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",go.textContent="Pages",mo.textContent=`${J.pages.length} hierarchy instances`,fe('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",fe('[data-panel="view"] .section-heading span').textContent="World navigation",Mt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${J.pages.map(t=>`
      <button class="page-row ${t.id===k.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${X(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,Ge.innerHTML=`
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
    </div>`,Mt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Vt(t.dataset.page,!0))}),Mt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>Ji(t.dataset.pageAction))}),Ge.querySelector("#entity-search").addEventListener("input",t=>{pA(t.target.value)}),Ge.querySelector("#frame-selection").addEventListener("click",fy),Ge.querySelector("#clear-selection").addEventListener("click",Xn),Xe.querySelector("#show-hierarchy").checked=z?.showHierarchy??!0,Xe.querySelector("#show-hierarchy").addEventListener("change",t=>{z.showHierarchy=t.target.checked})}function Vt(t,e){let s=J.byId.get(t);!s||!z||(k.selectedPageId=s.id,k.selectedSchematicFeature=null,z.selectedPageId=s.id,z.selectedFeatureId=0,Ot.textContent=JSON.stringify(s,null,2),e&&z.framePage(s),Mt.querySelectorAll("[data-page]").forEach(r=>{r.classList.toggle("active",r.dataset.page===s.id)}))}function Ji(t){if(!z)return;if(t==="world"){z.frameWorld();return}let e=Math.max(0,J.pages.findIndex(r=>r.id===k.selectedPageId)),s=null;t==="previous"?s=J.pages[(e-1+J.pages.length)%J.pages.length]:t==="next"?s=J.pages[(e+1)%J.pages.length]:t==="parent"&&(s=J.byId.get(J.pages[e]?.parentId)),s&&Vt(s.id,!0)}function hA(t){if(!t||!z)return;if(Xn(),t.kind==="page"&&t.pageId){Vt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=J.pages.find(a=>a.sheetInstancePath===t.sheetInstancePath)||J.byId.get(k.selectedPageId),s=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),r=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),n=J.pages.find(a=>{if(e&&a.parentId&&a.parentId!==e.id)return!1;let i=String(a.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&a.name===r})||J.pages.find(a=>{let i=String(a.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&a.name===r});n&&Vt(n.id,!0)}function pA(t){let e=Ge.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=J.pages.filter(a=>`${a.name} ${a.sheetPath}`.toLowerCase().includes(s)).slice(0,8),n=A.scene.nets.filter(a=>String(a.name).toLowerCase().includes(s)).slice(0,8);e.innerHTML=[...r.map(a=>`<button data-page="${a.id}"><b>${X(a.name)}</b><span>Page ${a.sheetNumber}</span></button>`),...n.map(a=>`<button data-schematic-net="${a.id}"><b>${X(a.name)}</b><span>${(J.manifest.netToPages?.[a.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(a=>{a.addEventListener("click",()=>Vt(a.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(a=>{a.addEventListener("click",()=>dy(Number(a.dataset.schematicNet),!0))})}function dy(t,e){let s=A.scene.nets.find(n=>Number(n.id)===t);if(!s||!z)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,z.selectedFeatureId=0,z.selectedFeatureKey="",z.selectedSourceId="",J.activeNetUid=s.uid,z.activeNetUid=s.uid,be?.setHighlightedNet(s.uid),Ot.textContent=JSON.stringify(s,null,2),gt();let r=J.manifest.netToPages?.[s.uid]||[];e&&r.length&&Vt(r[0],!0)}function uy(t,e=null){let s=A.scene.nets.find(r=>r.uid===t);s&&(k.activeNetId=Number(s.id),J.activeNetUid=s.uid,z&&(z.activeNetUid=s.uid,z.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),z.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",z.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),be?.setHighlightedNet(s.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),Ot.textContent=JSON.stringify(e?{...e,net:s}:s,null,2),gt())}function Xn(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,J.activeNetUid="",z&&(z.activeNetUid="",z.selectedFeatureId=0,z.selectedFeatureKey="",z.selectedSourceId=""),be?.setSelection(null),be?.setHighlightedNet(""),Ot.textContent="No object selected",gt()}function fy(){let t=J.byId.get(k.selectedPageId);t?z.framePage(t):z.frameWorld()}function bA(t){k.selectedPageId=t.sheetInstancePath&&J.pages.find(r=>r.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),z&&(z.selectedPageId=k.selectedPageId,z.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?A.scene.nets.find(r=>r.uid===t.netUid):null,s=t.reference?A.scene.componentFeatures.get(t.reference):null;s&&(k.selectedFeatureId=Number(s.featureId||0),kt?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),Ot.textContent=JSON.stringify({...t,net:e,component:s},null,2),gt()}function gA(t){let{page:e,feature:s}=t;if(!s){k.selectedSchematicFeature=null,z.selectedFeatureId=0,Vt(e.id,!1),gt();return}let r=Number(s.id||0);if(k.selectedPageId=e.id,z.selectedPageId=e.id,z.selectedFeatureId=r,k.selectedSchematicFeature={...s,pageId:e.id},k.selectionAnchor=null,s.netUid){let n=A.scene.nets.find(a=>a.uid===s.netUid);if(n){dy(Number(n.id),!1),k.selectedSchematicFeature={...s,pageId:e.id},z.selectedFeatureId=r;return}}if(s.reference){let n=A.scene.componentFeatures.get(s.reference);if(n){Ys(Number(n.featureId),!1),k.selectedSchematicFeature={...s,pageId:e.id},z.selectedFeatureId=r;return}}k.activeNetId=0,k.selectedFeatureId=0,z.activeNetUid="",Ot.textContent=JSON.stringify({page:e.name,...s},null,2),gt()}function $s(){let t=k.isolateNet,e=Ge?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let s=Me?.querySelector?.("[data-action=isolate]");s?.classList.toggle("active",t),s?.setAttribute("aria-pressed",String(t));let r=Xe?.querySelector?.("#show-board");r&&(r.checked=k.showBoard);let n=Xe?.querySelector?.("#show-components");n&&(n.checked=k.showComponents),Ft()}function mA(){let t=new Set;for(let e of Gn())for(let s of bd(e))t.add(s);return t}function bd(t,e=A){let s=new Set,r=e.scene.nets.find(a=>Number(a.id)===Number(t)),n=new Set(e.scene.copperLayers.map(a=>Number(a.id)));for(let a of Object.keys(r?.layerBoundsMm||{})){let i=Number(a);n.has(i)&&s.add(i)}if(!s.size){let a=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of r?.metrics?.layers||[]){let o=a.get(i);o!=null&&s.add(o)}}return s}function Tr(){if(M){for(let e of Ue())xo(e);return}let t=mA();t.size&&(A.visible3dLayers=new Set(t),k.mode==="layer"?Wn(t):(A.compareLayers=new Set(t),A.desiredCompareLayers=new Set(t)))}function Nr(t){let e=!!(t&&Cr()),s=k.isolateNet;if(e&&!k.isolateNet&&!M&&(A.preIsolation3dLayers=new Set(A.visible3dLayers),A.preIsolationCompareLayers=new Set(A.desiredCompareLayers.size?A.desiredCompareLayers:A.compareLayers)),k.isolateNet=e,M)Tr();else if(k.isolateNet)Tr();else if(A.preIsolation3dLayers||A.preIsolationCompareLayers){if(A.preIsolation3dLayers&&(A.visible3dLayers=new Set(A.preIsolation3dLayers)),A.preIsolationCompareLayers){let r=new Set(A.preIsolationCompareLayers);k.mode==="layer"?Wn(r):(A.compareLayers=r,A.desiredCompareLayers=new Set(r))}A.preIsolation3dLayers=null,A.preIsolationCompareLayers=null}eu(k,s,e),$s(),Ze()}function Ze(){(wr||Mt).querySelectorAll("[data-mode]").forEach(r=>{let n=r.dataset.mode===k.mode;r.classList.toggle("active",n),r.setAttribute("aria-pressed",String(n))}),Xe.querySelector("#show-board").checked=k.showBoard,Xe.querySelector("#show-components").checked=k.showComponents,Xe.querySelector("#separation").value=k.separation;let t=Xe.querySelector("#navigation-sensitivity");t&&(t.value=k.navigationSensitivity);let e=Mt.querySelector(".layer-list"),s=k.mode==="3d"?A.visible3dLayers:A.desiredCompareLayers;e.innerHTML=A.scene.copperLayers.map((r,n)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${r.id}" ${s.has(Number(r.id))?"checked":""}>
      <span class="swatch" style="background:${Eo(So(r))}"></span>
      <span>${X(r.name)}</span><small>${n+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(r=>r.addEventListener("change",()=>{py(Number(r.dataset.layer),r.checked)})),$s()}function hy(t){t==="layer"?hd():(k.mode="3d",L.frame(Rs()),L.snap(),A.visibleTileIds=new Set),Ze()}function py(t,e,s=null){if(M){let r=Number(t);sd(s==null?null:[s],n=>e?n.delete(r):n.add(r));return}if(k.mode==="3d")e?A.visible3dLayers.add(t):A.visible3dLayers.delete(t),A.renderer?.invalidate?.();else{let r=new Set(A.desiredCompareLayers);e?r.add(t):r.delete(t),Wn(r)}Ze()}function by(t,e=null){if(M){if(t==="inner"){let r=e!=null?[M.placements.get(String(e))?.board].filter(Boolean):Ue();for(let n of r)n.analytic?.analytic?.ensureInnerSlices?.()}sd(e==null?null:[e],(r,n)=>{let a=n?.scene.copperLayers||[];r.clear(),a.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===a.length-1)||t==="inner"&&o>0&&o<a.length-1||r.add(Number(i.id))})});return}let s=k.mode==="3d"?A.visible3dLayers:new Set;s.clear();for(let[r,n]of A.scene.copperLayers.entries())(t==="all"||t==="outer"&&(r===0||r===A.scene.copperLayers.length-1)||t==="inner"&&r>0&&r<A.scene.copperLayers.length-1)&&s.add(Number(n.id));if(k.mode==="3d"){let r=A.analytic?.analytic;if(r?.hasInnerSlices){let n=r.outerLayerIds;(!n||[...s].some(a=>!n.has(a)))&&r.ensureInnerSlices()}A.renderer?.invalidate?.()}else Wn(s);Ze()}function gy(t){tu(k,t,()=>Nr(!1)),$s()}function my(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,$s()}function yA(t){k.showPlaceholders=!!t;for(let e of M?Ue():[A])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);Ft()}function wA(){let t=new Set((A.scene?.layers||[]).map(r=>String(r.name))),e=new Set(k.hiddenBoardLayers),s=r=>{let n=(A.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===r),a=n?.color||n?.material?.baseColor;return a?Eo(a):RE[r]};return _E.filter(r=>!t.size||t.has(r.name)).map(r=>({...r,color:s(r.role),visible:!e.has(`${r.role}:${r.side}`)}))}function vA(t,e,s){let r=`${t}:${e}`,n=new Set(k.hiddenBoardLayers);s?n.delete(r):n.add(r),k.hiddenBoardLayers=[...n];for(let a of M?Ue():[A])a.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);Ft()}function xA(t){k.realisticColors=!!t;for(let e of M?Ue():[A])$n(e);Ft()}function $n(t=A){if(!t.renderer)return;let e=new Map(t.scene.layers.map(s=>[Number(s.id),s]));for(let s of t.renderer.entries)s.kind==="copper"&&(s.color=co(e.get(Number(s.layerId)),t));t.renderer.copperColors=new Map([...e].map(([s,r])=>[s,co(r,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(ty(Y2,[...ey(t).slice(0,3),.78],Ar(t))),t.scene.copperRealism=Ar(t)}function yy(t,e=null){if(M){t2(he(Number(t)||0,0,1),e);return}k.separation=he(Number(t)||0,0,1),Ft()}function wy(t){let e=la(t);k.navigationSensitivity=e,L?.setNavigationSensitivity(e),NE(e);let s=Xe?.querySelector("#navigation-sensitivity");s&&(s.value=e),Ft()}function MA(){(wr||Mt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{hy(e.dataset.mode)})),Mt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{by(e.dataset.preset)})),Xe.querySelector("#show-board").addEventListener("change",e=>{gy(e.target.checked)}),Xe.querySelector("#show-components").addEventListener("change",e=>{my(e.target.checked)}),Xe.querySelector("#separation").addEventListener("input",e=>{yy(e.target.value)}),Xe.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{wy(e.target.value)}),Ge.querySelector("#clear-selection").addEventListener("click",Qe),Ge.querySelector("#isolate-net").addEventListener("click",()=>{Nr(!k.isolateNet)}),Ge.querySelector("#frame-selection").addEventListener("click",xd),Ge.querySelector("#show-net-layers").addEventListener("click",gd);let t=Ge.querySelector("#entity-search");t.addEventListener("input",()=>xy(t.value))}function vy(){Ws(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,s=k.activeTab===e&&!Kt.classList.contains("panel-collapsed");k.activeTab=e,Kt.classList.toggle("panel-collapsed",s),Ws(".rail-tab").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.tab===e)}),Ws(".tab-panel").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.panel===e)})}))}function gd(){if(M){ZE();return}let t=A.scene.nets.find(r=>Number(r.id)===k.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),s=k.mode==="3d"?A.visible3dLayers:new Set;s.clear();for(let r of A.scene.copperLayers)e.has(r.name)&&s.add(Number(r.id));if(k.mode==="3d"){let r=A.analytic?.analytic;if(r?.hasInnerSlices){let n=r.outerLayerIds;(!n||[...s].some(a=>!n.has(a)))&&r.ensureInnerSlices()}A.renderer?.invalidate?.()}else Wn(s);Ze()}function xy(t){let e=Ge.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=A.scene.nets.filter(a=>String(a.name).toLowerCase().includes(s)).slice(0,8),n=[...A.scene.componentFeatures.values()].filter(a=>!A.hiddenComponents.has(String(a.designator||""))&&`${a.designator} ${a.value} ${a.footprint}`.toLowerCase().includes(s)).slice(0,6);e.innerHTML=[...r.map(a=>`<button data-net="${a.id}"><b>${X(a.name)}</b><span>${X(a.netClass||"")}</span></button>`),...n.map(a=>`<button data-feature="${a.featureId}"><b>${X(a.designator)}</b><span>${X(a.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(a=>{a.addEventListener("click",()=>md(Number(a.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(a=>{a.addEventListener("click",()=>Ys(Number(a.dataset.feature),!0))})}function md(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let s=A.scene.nets.find(r=>Number(r.id)===t);k.workspace==="schematic"&&s&&z&&(J.activeNetUid=s.uid,z.activeNetUid=s.uid),ud(),Ot.textContent=JSON.stringify(s||{},null,2),gt(),k.isolateNet&&Tr(),e&&s?.boundsMm&&L.frame(wd(dd(Zs(s.boundsMm)))),Mo(Dm(s))}function Ys(t,e=!1){let s=A.scene.features.get(t);if(s?.kind==="component"&&ua(Ir(s),A.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(s?.netId||0);let r=Ir(s);r&&kt?.setSelectionByReference(r,{scroll:k.workspace==="bom"});let n=zm(s);n?.kind==="net"||n?.kind==="terminal"&&k.activeNetId?ud():Gm(),Ot.textContent=s?JSON.stringify(s,null,2):"No object selected",gt(),k.isolateNet&&k.activeNetId&&Tr(),e&&s?.bounds&&vd(s),Mo(n)}function yd(t,e=!1){if(ua(t,A.hiddenComponents))return;let s=A.scene.componentFeatures.get(t);if(kt?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!s?.featureId)return;Gm(),Ys(Number(s.featureId),!1);let r=kA(t);if(r){let{page:n,feature:a}=r;k.selectedPageId=n.id,k.selectedSchematicFeature={...a,pageId:n.id},z&&(z.selectedPageId=n.id,z.selectedFeatureId=Number(a.id||0)),be?.setSelection?.({kind:"component",featureKey:a.stableKey||"",sheetInstancePath:a.sheetInstancePath||n.sheetInstancePath||"",sourceId:a.sourceId||a.uuid||"",reference:t,feature:a,pageId:n.id}),e&&k.workspace==="schematic"&&(Vt(n.id,!0),be?.frameSelection?.())}if(e&&k.workspace==="pcb"){let n=A.scene.features.get(Number(s.featureId));n?.bounds&&vd(n,!0)}gt()}function Ir(t){return t?.designator||t?.reference||t?.componentDesignator||""}function My(t=A){return $d(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function ky(t){A.hiddenComponentRequest=t;let e=Lo(t,My());A.hiddenComponents=e.hiddenReferences,A.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),A.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let s=Ir(A.scene.features.get(k.selectedFeatureId));ua(s,A.hiddenComponents)&&Qe();let r=Ge.querySelector("input");return r?.value&&xy(r.value),e}function wd(t,e=[...Is.keys()]){if(k.mode!=="layer"||!t)return t;let s=[];for(let r of e){let n=Is.get(Number(r));n&&s.push([t[0]+n[0],t[1]+n[1],0,t[3]+n[0],t[4]+n[1],0])}return s.length?er(s):t}function vd(t,e=!1){if(!t?.bounds)return;let s=dd(t.bounds),r=e||t.kind==="component"||!!Ir(t);if(k.mode==="layer"){let n=A.scene.copperLayers,a=(s[2]+s[5])*.5<0?n[n.length-1]:n[0];L.frame(wd(s,r&&a?[Number(a.id)]:void 0));return}if(r){let a=(s[2]+s[5])*.5<0,i=L.isBelow();a!==i&&L.setAxis("z",a)}L.frame(s)}function kA(t){if(!t||!z?.featuresByPage)return null;let e=J.byId.get(k.selectedPageId),s=[...e?[e]:[],...(J.pages||[]).filter(n=>n.id!==e?.id)],r=n=>{let a=String(n.kind||"").toLowerCase();return a==="component"||a==="symbol_body"||a==="symbol_instance"?0:a==="symbol_reference"?1:a.startsWith("pin")?2:3};for(let n of s){let a=(z.featuresByPage[n.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>r(i)-r(o));if(a.length)return{page:n,feature:a[0]}}return null}function Qe(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=Cr(),e=k.isolateNet;t?e&&Tr():(e&&Nr(!1),Km()),J.activeNetUid="",z&&(z.activeNetUid=""),be?.setSelection(null),be?.setHighlightedNet(""),Ot.textContent="No object selected",kt?.clearSelection?.(),gt(),Mo(null)}function Qi(t){return`<div class="selection-properties">${t.map(([e,s])=>`
    <div class="selection-property">
      <small>${X(e)}</small>
      <strong title="${X(String(s))}">${X(String(s))}</strong>
    </div>`).join("")}</div>`}function fo(t,e,s){return`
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
      <div class="selection-card-title"><small>${X(t)}</small><strong>${X(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function SA(t){let s=(A.topology.net_details?.[t.uid]||{}).terminals||[],r=t.metrics||{},n=Number(r.traceLengthMm||0).toFixed(2),a=r.objectCounts?.via||0,i=s.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",f=s.length?s.map(u=>`
      <div class="selection-row pin-row-interactive" data-ref="${X(u.designator)}" data-pin="${X(u.pin)}">
        <span class="refdes-col"><strong>${X(u.designator)}</strong></span>
        <span class="pin-col">Pin ${X(u.pin)}</span>
        <span class="val-col" title="${X(u.value||"")}">${X(u.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${fo("Net",t.name,c)}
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
          <strong title="${X(l)}">${X(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(r.layers||[]).length?r.layers.map(u=>`<span class="layer-badge">${X(u)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${f}
        </div>
      </div>
    </div>`}function EA(t,e=null){let s=Zl(t.designator),r=s?s.value:t.value||"Not specified",n=s?s.footprint:t.footprint||"Not specified",a=s?.parameters||{},i=a.Manufacturer||a.Mfr||"",o=a["Manufacturer Part Number"]||a.MPN||a["Part Number"]||"",c=a.kicad_dnp==="true"||a.DNP==="true"||a.kicad_in_bom==="false",l="";(i||o)&&(l=`
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${X(i)}">${X(i||"-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${X(o)}">${X(o||"-")}</span>
          </div>
        </div>
      </div>`);let f="";return e&&(f=`
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${X(e.pinNumber||e.pin||"")}</span>
            <span title="${X(e.pinName||"")}">${X(e.pinName||"No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${X(e.netName||"")}">${X(e.netName||"Not connected")}</span>
          </div>
        </div>
      </div>`),`
    ${fo("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${Qi([["Value",r],["Footprint",n.split(":").pop()||n]])}
      ${l}
      ${f}
    </div>`}function AA(t,e){let s=String(t.kind||"").toLowerCase(),r=s.startsWith("pin");if(s==="component"||s.includes("symbol"))return`
      ${fo("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${Qi([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${Qi([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let a=r?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${fo(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${Qi(a)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${r?"Pin UUID":"UUID"}</strong></span>
          <span title="${X(t.uuid||t.sourceId||"")}">${X(t.uuid||t.sourceId||"-")}</span>
          <span title="${X(t.objectId||"")}">${X(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${X(e?.name||"Unknown")}</span>
          <span title="${X(t.sheetInstancePath||"")}">${X(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function gt(){if(Ft(),k.workspace==="bom"){Me.hidden=!0,Me.innerHTML="";return}let t=A.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,s=k.workspace==="schematic"?k.selectedSchematicFeature:null,r=s?J.byId.get(s.pageId):null,n=k.activeNetId?A.scene.nets.find(u=>Number(u.id)===k.activeNetId):null;if(!n&&s&&(s.netUid?n=A.scene.nets.find(u=>u.uid===s.netUid):s.netName&&(n=Os(A.scene.nets,s.netName))),!e&&s){let u=s.reference||s.componentDesignator||s.designator;u&&(e=A.scene.componentFeatures.get(u)||{designator:u})}if(!e&&!n&&!s){Me.hidden=!0,Me.innerHTML="";return}let a="";if(n)a=SA(n);else if(e){let u=s?.kind?.startsWith("pin")?s:null;a=EA(e,u)}else s&&(a=AA(s,r));Me.innerHTML=`
    ${a}
    <div class="selection-card-actions">
      ${n?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,Me.hidden=!1;let i=k.workspace==="schematic"?nt:V,o=k.selectionAnchor,c=Me.offsetWidth||360,l=Me.offsetHeight||330;if(o){let u=Math.max(16,i.clientWidth-c-24),h=Math.max(16,i.clientHeight-l-24);Me.style.left=`${he(o.x+18,16,u)}px`,Me.style.top=`${he(o.y+18,16,h)}px`}else Me.style.left="20px",Me.style.top="20px";if(Me.querySelector(".selection-card-close").addEventListener("click",Qe),Me.querySelector("[data-action=frame]").addEventListener("click",xd),n){let u=Me.querySelector("[data-action=isolate]");u&&u.addEventListener("click",()=>{Nr(!k.isolateNet)});let h=Me.querySelector("[data-action=net-layers]");h&&h.addEventListener("click",gd),Me.querySelectorAll(".pin-row-interactive").forEach(y=>{y.addEventListener("click",()=>{let b=y.dataset.ref,d=y.dataset.pin;if(!b)return;let m=((A.topology.net_details?.[n.uid]||{}).terminals||[]).find(v=>v.designator===b&&v.pin===d),w=FE(m);w?Ys(w,!0):yd(b,!0)})})}let f=Me.querySelector(".net-ref-interactive");f&&f.addEventListener("click",()=>{let u=f.dataset.netName;if(!u)return;let h=Os(A.scene.nets,u);h&&md(Number(h.id),!0)})}function xd(){if(k.workspace==="schematic"){fy();return}let t=A.scene.features.get(k.selectedFeatureId);if(t?.bounds)vd(t);else{let e=A.scene.nets.find(s=>Number(s.id)===k.activeNetId);e?.boundsMm&&L.frame(wd(dd(Zs(e.boundsMm))))}}function Gg(t){let e=V.getBoundingClientRect(),s=Math.max(1,e.width||V.clientWidth||1),r=Math.max(1,e.height||V.clientHeight||1),n=(t.clientX-e.left)/s*2-1,a=1-(t.clientY-e.top)/r*2;return{ndcX:n,ndcY:a,width:s,height:r}}function Zi(){return M&&M.bounds||Rs()}function Sy(){V.addEventListener("contextmenu",t=>t.preventDefault()),V.addEventListener("pointerdown",t=>{if(M){M.framed=!0;let s=t.button===0&&M.routeMode&&M.move.allowed&&!t.shiftKey?cd(t):null;if(s){Bm(t,{harness:s.tube.harness,kind:"segment",id:s.tube.id,fromMm:s.pointMm}),V.setPointerCapture(t.pointerId);return}}if(k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",k.dragMode==="orbit"&&L){let{ndcX:e,ndcY:s,width:r,height:n}=Gg(t);L.beginOrbitPivot(e,s,r,n,k.mode==="layer",Zi())}else L?.clearOrbitPivot?.();V.setPointerCapture(t.pointerId)}),V.addEventListener("pointermove",t=>{if(M?.harnessDrag&&Om(t))return;if(!k.dragging){A2(t);return}let e=t.clientX-k.lastX,s=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?L.pan(e,s,V.clientHeight,k.mode==="layer"):L.orbit(e,s)}),V.addEventListener("pointerup",async t=>{if(M?.harnessDrag){Fm(t),V.hasPointerCapture?.(t.pointerId)&&V.releasePointerCapture(t.pointerId);return}k.dragging=!1,L?.clearOrbitPivot?.(),V.releasePointerCapture(t.pointerId),!(Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3)&&k.clickSelect&&(t.button===0?await Hg(t):t.button===2&&await RA(t))}),V.addEventListener("pointercancel",()=>{Rr(),k.dragging=!1,L?.clearOrbitPivot?.()}),V.addEventListener("dblclick",async t=>{k.clickSelect&&(M?.harnessClicked||(await Hg(t),k.selectedFeatureId||k.activeNetId?xd():L?.frame(Zi())))}),V.addEventListener("wheel",t=>{if(!L)return;M&&(M.framed=!0),t.preventDefault();let e=k.mode==="layer",s=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,V.clientHeight):1,r=t.deltaX*s,n=t.deltaY*s,{ndcX:a,ndcY:i,width:o,height:c}=Gg(t),l=Zi(),f=l?(l[2]+l[5])*.5:0;if(t.ctrlKey){L.dollyAt(n*3.5,a,i,o,c,e,f);return}if(t.shiftKey||Math.abs(r)>.5&&Math.abs(r)>Math.abs(n)*.35){let u=t.shiftKey&&Math.abs(r)<.5?-n:-r,h=t.shiftKey&&Math.abs(r)<.5?0:-n;L.pan(u,h,V.clientHeight,e)}else L.dollyAt(n,a,i,o,c,e,f)},{passive:!1}),window.addEventListener("keydown",Ry),TA()}function TA(){let t=!1,e,s,r=0,n=0;Me.addEventListener("pointerdown",a=>{if(!a.target.closest(".selection-card-head")||a.target.closest(".selection-card-close"))return;t=!0,Me.classList.add("dragging");let o=Me.getBoundingClientRect();r=o.left,n=o.top,e=a.clientX,s=a.clientY,Me.setPointerCapture(a.pointerId),a.stopPropagation()}),Me.addEventListener("pointermove",a=>{if(!t)return;let i=a.clientX-e,o=a.clientY-s,c=k.workspace==="schematic"?nt:V,l=Me.offsetWidth||360,f=Me.offsetHeight||330,u=Math.max(16,c.clientWidth-l-24),h=Math.max(16,c.clientHeight-f-24),y=he(r+i,16,u),b=he(n+o,16,h);Me.style.left=`${y}px`,Me.style.top=`${b}px`,k.selectionAnchor={x:y-18,y:b-18},a.stopPropagation()}),Me.addEventListener("pointerup",a=>{t&&(t=!1,Me.classList.remove("dragging"),Me.releasePointerCapture(a.pointerId),a.stopPropagation())})}function IA(){Ws("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>Ey(t.dataset.workspace))})}function Ey(t){if(t==="schematic"&&!z||t==="bom"&&!kt)return;k.workspace=t,Kt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Kt.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&ho("layers");let e=fe('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let s=t==="schematic",r=t==="bom",n=t==="stackup";if(V.hidden=s||r||n,nt&&(nt.hidden=!s),eo&&(eo.hidden=!s||!be),to&&(to.hidden=!s),so&&(so.hidden=!r),ot&&(ot.hidden=!n),xe.hidden=s||r||n,Gl&&(Gl.hidden=s||r||n),Fn.hidden=s||r||n,Un&&(Un.hidden=!s),Ws("[data-workspace]").forEach(a=>{a.classList.toggle("active",a.dataset.workspace===t)}),po.textContent=r?"Semantic BoM active":s?be?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":n?"Layer Stackup active":"WebGPU semantic glTF active",s&&!J.fitted&&(z.resize(),z.frameWorld(),J.fitted=!0),!s&&!r&&!n&&(A.renderer?.resize(),k.mode==="layer"&&hd()),n)try{LA()}catch(a){console.error("Failed to render stackup workspace",a),ot&&(ot.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${X(a?.message||String(a))}
          </div>
        `)}pd(),gt()}function _A(){nt.addEventListener("pointerdown",t=>{be?.worldActive||be?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,nt.setPointerCapture(t.pointerId))}),nt.addEventListener("pointermove",t=>{if(be?.worldActive||be?.active||!k.schematicDragging||!z)return;let e=t.clientX-k.schematicLastX,s=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,z.pan(e,s)}),nt.addEventListener("pointerup",async t=>{if(!(be?.worldActive||be?.active)&&(k.schematicDragging=!1,nt.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await z.pickFeature(t.clientX,t.clientY);e?gA(e):Xn()}}),nt.addEventListener("dblclick",t=>{if(be?.worldActive||be?.active)return;let e=z.hitPage(t.clientX,t.clientY);e&&Vt(e.id,!0)}),nt.addEventListener("wheel",t=>{be?.worldActive||be?.active||(t.preventDefault(),z.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Kg(t,e=11,s=32){let r=Es(t,ut),n=Es([t[0]+1e-4,t[1],t[2]],ut),a=Es([t[0],t[1]+1e-4,t[2]],ut);if(!r||!n||!a)return null;let i=Math.max(Math.hypot(n.x-r.x,n.y-r.y),Math.hypot(a.x-r.x,a.y-r.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<s;l++){let f=2*Math.PI*l/s,u=Es([t[0]+o*Math.cos(f),t[1]+o*Math.sin(f),t[2]],ut);if(!u)return null;c.push(u)}return{centre:r,ring:c}}function Dl(t,e){if(!we||!V)return null;let s=V.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,n=1-(e-s.top)/s.height*2;return jc(we.matrix,r,n)}var Vg=0;async function Hg(t){if(!we)return;let e=++Vg,s=V.getBoundingClientRect();k.selectionAnchor={x:t.clientX-s.left,y:t.clientY-s.top};let r=await Ay(t);if(e===Vg){if(M){let n=r.kind==="tube"?r.tube:r.occurrenceKey==null&&r.kind!=="analytic"?cd(t)?.tube:null;M.harnessClicked=!!n,n?Nm({harness:n.harness,kind:n.strand?"wire":"segment",id:n.strand??n.id},t.shiftKey):$E(r);return}(r.kind==="feature"||r.kind==="board")&&(k.selectedOccurrence=r.occurrenceIndex),r.featureId?Ys(r.featureId,!0):Qe()}}async function RA(t){if(!we||!ao)return;let e=await Ay(t),s=M?M.placements.get(e.occurrenceKey)?.board:A;if(!s)return;let r=s.scene.features.get(e.featureId),n=Ir(r),a=n?Zl(n,s):null;ao({clientX:t.clientX,clientY:t.clientY,reference:n||void 0,value:String(a?.value||r?.value||"")||void 0})}function Ay(t){let e=V.getBoundingClientRect();return Ty((t.clientX-e.left)*V.width/e.width,(t.clientY-e.top)*V.height/e.height)}async function Ty(t,e){if(M){let r=await XE(t,e);if(r?.kind!=="analytic"||!r.renderer)return r;let n=Ue().find(i=>i.renderer===r.renderer);if(!n?.analytic)return r;let a=await Li(n.analytic,r.operationIndex)||await Tl(n.analytic,r.operationIndex,n.scene);return{...r,featureId:a||null}}let s=await CA(t,e);if(s?.kind==="analytic"&&A.analytic){let r=await Li(A.analytic,s.operationIndex)||await Tl(A.analytic,s.operationIndex,A.scene);return{...s,featureId:r||null}}return s}function CA(t,e){return A.renderer.pick(we,t,e,{activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,layerOffsets:Ln(),visibleLayers:k.mode==="3d"?A.visible3dLayers:A.compareLayers,showBoard:k.showBoard,showComponents:k.showComponents,componentOpacity:he(1-k.separation/.1,0,1),boardOpacity:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:Is,visibleTileIds:k.mode==="3d"?A.visibleTileIds:null})}async function Iy(t,e){if(!we||!(M||A.renderer))return null;let s=V.getBoundingClientRect(),r=await Ty((t-s.left)*V.width/s.width,(e-s.top)*V.height/s.height),n=M?M.placements.get(r.occurrenceKey)?.board:A,a=r.featureId&&n?zm(n.scene.features.get(r.featureId),n):null;return{...r,renderer:void 0,selection:a}}function _y(t,e,s){let r=t.scene.componentFeatures.get(String(e)),n=r?t.scene.features.get(Number(r.featureId))?.bounds:null;if(!n)return null;let a=n[2]+n[5]>=0;return s([(n[0]+n[3])/2,(n[1]+n[4])/2,a?n[5]:n[2]])}function Es(t,e){if(!we)return null;let s=Ba(we.matrix,hc(e,t),we.viewport);if(!s)return null;let r=V.getBoundingClientRect();return{x:r.left+s.x*r.width/V.width,y:r.top+s.y*r.height/V.height}}function NA(t,e){if(!M||!V)return null;let s=yo()||V.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,n=1-(e-s.top)/s.height*2,a=(we?.matrix?jc(we.matrix,r,n):null)||Vh(L,r,n,s.width/Math.max(s.height,1)),i=M.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=Hh(i,a);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/nd),normal:o.normal,toCamera:a.direction.map(c=>-c)}:null}function Ry(t){if(!_s())return;if(lu(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(du(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),ho("search"),Ge.querySelector("#entity-search")?.focus();else if(e==="escape")J.activeNetUid?(J.activeNetUid="",k.activeNetId=0,z.activeNetUid="",be?.setHighlightedNet(""),gt()):Xn();else if(e==="~"||t.key==="~"){t.preventDefault();let s=k.selectedSchematicFeature?.netUid;s&&(J.activeNetUid===s?(J.activeNetUid="",k.activeNetId=0,z.activeNetUid="",be?.setHighlightedNet("")):uy(s,k.selectedSchematicFeature))}else if(e==="home")z?.frameWorld();else if(e==="[")Ji("previous");else if(e==="]")Ji("next");else if(e==="n"){t.preventDefault();let s=z?.cycleNetIntrasheetLink(t.shiftKey?-1:1);s?.pageId&&(k.selectedPageId=s.pageId,z.selectedPageId=s.pageId,Ny())}else if(t.altKey&&e==="arrowup")Ji("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;z?.pan(s,r)}return}if(M&&M2(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),ho("search"),Ge.querySelector("#entity-search").focus();else if(e==="escape")Qe();else if(e==="i"&&k.workspace==="pcb"&&Cr())t.preventDefault(),Nr(!k.isolateNet);else if(e==="home")L.frame(Zi());else if(e==="`")Jm(!k.showStats);else if(e==="5"&&k.mode==="3d")OA();else if(["x","y","z"].includes(e))L.setAxis(e,t.shiftKey);else if(e==="f")L.flip();else if(e==="r")L.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let s=A.scene.features.get(k.selectedFeatureId);s?.bounds&&L.setFocus([(s.bounds[0]+s.bounds[3])/2,(s.bounds[1]+s.bounds[4])/2,(s.bounds[2]+s.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;L.pan(s,r,V.clientHeight,k.mode==="layer")}}function ho(t){k.activeTab=t,Kt.classList.remove("panel-collapsed"),Ws(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Ws(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var Wl=NaN,Xl=NaN,$l="",ft=null,As=!1,Mr=!1,Pn=96,BA={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function OA(){!L||k.mode==="layer"||L.setOrthographic(!L.orthographic)}function yr(){if(!xe||!L)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(Pn*t),s=ft?`${ft.axis}:${ft.sign}`:"",r=`${t}|${s}|${As?1:0}|${Mr?1:0}`;if(L.azimuth===Wl&&L.polar===Xl&&xe.width===e&&xe.height===e&&r===$l)return;(xe.width!==e||xe.height!==e)&&(xe.width=e,xe.height=e),Wl=L.azimuth,Xl=L.polar,$l=r;let n=xe.getContext("2d");n.setTransform(t,0,0,t,0,0),n.clearRect(0,0,Pn,Pn);let a=Pn/2,i=Pn/2,o=31;n.beginPath(),n.arc(a,i,44,0,Math.PI*2),n.fillStyle=Mr?"rgba(15, 23, 42, 0.42)":As?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",n.fill(),n.lineWidth=1,n.strokeStyle=Mr||As?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",n.stroke();let c=L.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],f=[];for(let b of l)for(let d of[-1,1]){let g=b.vector.map(v=>v*d),p=zl(g,c.right),m=-zl(g,c.up),w=zl(g,c.back);f.push({...b,sign:d,depth:w,point:[a+p*o,i+m*o]})}let u=f.sort((b,d)=>b.depth-d.depth),h=!1,y=()=>{h||(h=!0,n.beginPath(),n.arc(a,i,2.5,0,Math.PI*2),n.fillStyle="rgba(226, 232, 240, 0.72)",n.fill())};ro=[];for(let b of u){b.depth>=0&&y();let d=b.sign===1,g=!!(ft&&ft.axis===b.axis&&ft.sign===b.sign),p=he((b.depth+1)*.5,0,1),m=(d?10.5:8.2)+(g?1.4:0),w=b.point[0]-a,v=b.point[1]-i,x=Math.hypot(w,v);if(x>m*.5&&(d||g||b.depth>.1)){let S=Math.max(0,x-m+1),T=a+w/x*S,R=i+v/x*S;n.save(),n.beginPath(),n.moveTo(a,i),n.lineTo(T,R),n.lineCap="round",n.strokeStyle=b.color,n.lineWidth=d?g?2.8:2.3:1.4,n.globalAlpha=d?.55+p*.45:g?.75:.32*p,n.stroke(),n.restore()}n.save(),n.beginPath(),n.arc(b.point[0],b.point[1],m,0,Math.PI*2),d?(n.globalAlpha=.62+p*.38,n.fillStyle=b.color,n.fill(),n.lineWidth=g?2:1.25,n.strokeStyle=g?"#ffffff":"rgba(15, 23, 42, 0.42)",n.stroke()):(n.globalAlpha=g?.95:.48+p*.42,n.fillStyle=g?b.color:"rgba(15, 23, 42, 0.72)",n.fill(),n.lineWidth=g?2:1.75,n.strokeStyle=g?"#ffffff":b.color,n.stroke()),n.restore();let E=!d&&(g||b.depth>.35);(d||E)&&(n.save(),n.fillStyle="#ffffff",n.font=d?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",n.textAlign="center",n.textBaseline="middle",n.globalAlpha=d?.72+p*.28:g?1:.9,n.fillText(d?b.label:`-${b.label}`,b.point[0],b.point[1]+.5),n.restore()),ro.push({...b,radius:m+4})}y()}function qg(t){let e=xe.getBoundingClientRect(),s=t.clientX-e.left,r=t.clientY-e.top,n=null;for(let a of ro){let i=Math.hypot(s-a.point[0],r-a.point[1]);i>a.radius||(!n||a.depth>n.item.depth+.05||Math.abs(a.depth-n.item.depth)<=.05&&i<n.dist)&&(n={item:a,dist:i})}return n?.item||null}function Cy(){if(!xe||xe.dataset.bound==="true")return;xe.dataset.bound="true";let t=!1,e=!1,s=0,r=0,n=0,a=0;xe.addEventListener("pointerenter",()=>{As=!0,yr()}),xe.addEventListener("pointerleave",()=>{t||(As=!1,ft=null,xe.classList.remove("axis-hover"),xe.title="Click an axis to align \xB7 drag to orbit",yr())}),xe.addEventListener("pointerdown",o=>{o.button!==0||!L||(o.stopPropagation(),t=!0,e=!1,s=n=o.clientX,r=a=o.clientY,As=!0,xe.setPointerCapture?.(o.pointerId))}),xe.addEventListener("pointermove",o=>{if(t&&L){let f=o.clientX-n,u=o.clientY-a;n=o.clientX,a=o.clientY,!e&&Math.hypot(o.clientX-s,o.clientY-r)>=3&&(e=!0,Mr=!0,ft=null,xe.classList.remove("axis-hover"),xe.classList.add("dragging"),L.clearOrbitPivot(),k.dragging=!0),e&&(M&&(M.framed=!0),k.mode==="layer"?L.pan(f,u,V.clientHeight,!0):L.orbit(f,u));return}let c=qg(o);(c?.axis!==ft?.axis||c?.sign!==ft?.sign)&&(ft=c?{axis:c.axis,sign:c.sign}:null,xe.classList.toggle("axis-hover",!!c),xe.title=c?`${BA[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",yr())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,Mr=!1,k.dragging=!1,xe.classList.remove("dragging"),xe.hasPointerCapture?.(o.pointerId)&&xe.releasePointerCapture(o.pointerId);let f=xe.getBoundingClientRect(),u=!c&&o.clientX>=f.left&&o.clientX<=f.right&&o.clientY>=f.top&&o.clientY<=f.bottom;if(As=u,u||(ft=null,xe.classList.remove("axis-hover")),!c&&!l&&L){let h=qg(o);if(h){M&&(M.framed=!0);let y=h.sign<0,b=L.isAlignedWith(h.axis,y);L.setAxis(h.axis,b?!y:y)}}yr()};xe.addEventListener("pointerup",o=>i(o,!1)),xe.addEventListener("pointercancel",o=>i(o,!0))}function PA(){if(k.mode!=="layer"||!we){Fn.firstChild&&(Fn.textContent="");return}let t=Rs(),e=Wm();Fn.innerHTML=A.scene.copperLayers.filter(s=>e.has(Number(s.id))).map(s=>{let r=Is.get(Number(s.id))||[0,0,0],n=FA([t[0]+r[0],t[4]+r[1],0],we.matrix,V.clientWidth,V.clientHeight);return!n||n[0]<-100||n[0]>V.clientWidth+100||n[1]<-100||n[1]>V.clientHeight+100?"":`<span style="left:${n[0]}px;top:${n[1]}px">${X(s.name)}</span>`}).join("")}function Ny(){if(k.workspace!=="schematic"||!z){Un.innerHTML="";return}Un.innerHTML=J.visiblePages.filter(t=>z.pagePixelWidth(t)>120).map(t=>{let[e,s]=z.worldToScreen(t.worldX+8*z.scale,t.worldY-6*z.scale),r=t.id===k.selectedPageId,a=J.activeNetUid&&t.netUids.includes(J.activeNetUid)?"#18ef52":r?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${s}px;border-left-color:${a}">
        <strong>${X(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function FA(t,e,s,r){let n=t[0],a=t[1],i=t[2],o=e[0]*n+e[4]*a+e[8]*i+e[12],c=e[1]*n+e[5]*a+e[9]*i+e[13],l=e[3]*n+e[7]*a+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*s,(.5-c/l*.5)*r]}function zl(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Yl(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function Wg(t,e){if(!t.length)return 0;let s=[...t].sort((r,n)=>r-n);return s[Math.min(s.length-1,Math.floor((s.length-1)*e))]}function Jl(t){if(!$i||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((a,i)=>a+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((a,i)=>a+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=Wg(e.map(a=>a.intervalMs),.95),k.frameCpuP95Ms=Wg(e.map(a=>a.cpuMs),.95),k.frames=0,k.fpsAt=t,Qm(),k.workspace==="bom"){let a=kt?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",kt?.payload?.schema||"-"],["Grouped rows",a.rows||0],["Components",a.components||0],["DNP components",a.dnpComponents||0],["Extra columns",kt?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];$i.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let s=k.workspace==="schematic"&&z?z.stats():null,r=k.workspace==="schematic"&&be?be.stats():null,n=k.workspace==="schematic"&&z?be?.active?[["Renderer","SVG DOM schematic detail"],["Pages",J.pages.length],["Mounted pages",r.mountedPages],["Active page",r.activePage],["DOM nodes",r.domNodes.toLocaleString()],["Indexed features",r.indexedFeatures.toLocaleString()],["Indexed nets",r.indexedNets.toLocaleString()],["SVG cache",`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${r.selectionMs.toFixed(1)} ms`],["Active net",A.scene.nets.find(a=>a.uid===J.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Tracking verts",s.netFlowVertices.toLocaleString()],["Mount",`${r.mountMs.toFixed(1)} ms`],["Highlight",`${r.highlightMs.toFixed(1)} ms`],["Fallback",r.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",be?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",J.pages.length],["Visible pages",J.visiblePages.length],["DOM pages",r?r.mountedPages:0],["DOM nodes",r?r.domNodes.toLocaleString():"0"],["Indexed SVG features",r?r.indexedFeatures.toLocaleString():"0"],["SVG cache",r?`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",r?.heapMb?`${r.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",J.manifest.edges?.length||0],["Selected page",J.byId.get(k.selectedPageId)?.name||"-"],["Active net",A.scene.nets.find(a=>a.uid===J.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Downloaded",`${(z.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(s.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${s.vectorChunks} loaded / ${s.vectorLoads} loading`],["Vector draw",`${s.vectorVertices.toLocaleString()} verts / ${s.vectorDrawChunks} chunks`],["Native detail",`${s.nativeDetailPages} pages @ ${s.nativePxPerMm} / ${s.nativeThresholdPxPerMm} px/mm`],["Vector failures",s.failedVectorChunks],["Truncated",s.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?A.visible3dLayers.size:A.compareLayers.size],["Resident tiles",A.scene.loaded.size],["Loading tiles",A.scene.loading.size],["Failed tiles",A.scene.failed.size],["Triangles",Math.round(A.triangles).toLocaleString()],["Downloaded",`${(A.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(A.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(A.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",A.tileLoads.toLocaleString()],["Tile evictions",A.tileEvictions.toLocaleString()],["Tile scheduler",`${A.tileSchedulerMs.toFixed(2)} ms`],["Active net",A.scene.nets.find(a=>Number(a.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];$i.innerHTML=n.map(([a,i])=>`<dt>${a}</dt><dd>${i}</dd>`).join("")}function Eo(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function LA(){if(!ot)return;let t=A.scene.layers||[];if(!t.length){ot.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(O=>["copper","dielectric","paste","silkscreen","soldermask"].includes(O.role)),s=A.topology.board?.stackup||{},r=O=>{if(O==null||O==="")return"None";let U=String(O);return X(U.includes(".")?U.split(".").pop():U)},n=(O,U=4)=>{let q=Number(O);return Number.isFinite(q)&&q>0?q.toFixed(U):"-"},a=(O,U=3)=>{let q=Number(O);return Number.isFinite(q)?q.toFixed(U):"-"},i=O=>{if(O==null||O==="")return"No";if(typeof O=="boolean")return O?"Yes":"No";let U=String(O).trim().toLowerCase(),q=U.includes(".")?U.split(".").pop():U;return["0","false","no","n","off","none"].includes(q)?"No":(["1","true","yes","y","on"].includes(q),"Yes")},o=O=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[O]||String(O||"Layer"),c=O=>O.role!=="dielectric"?"":O.type==="core"?"Core":O.type==="prepreg"||(O.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(O,U=4)=>{let q=Number(O.thickness_mm);return Number.isFinite(q)&&q>0?`${q.toFixed(U)} mm`:"Not specified"},f=O=>{let U=o(O.role),q=String(O.material||"").trim(),se=q&&q.toLowerCase()!==String(O.role||"").toLowerCase();if(O.role==="dielectric"){let oe=[se?q:"",n(O.epsilon_r,3)!=="-"?`\u03B5r ${n(O.epsilon_r,3)}`:"",n(O.loss_tangent,4)!=="-"?`tan \u03B4 ${n(O.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${O.name} \xB7 ${c(O)}`,secondary:oe}}return{primary:[O.name,U,se?q:""].filter(Boolean).join(" \xB7 "),secondary:""}},u=0,h=0,y=0,b=0;e.forEach(O=>{b+=O.thickness_mm||0,O.role==="copper"?O.name.toLowerCase().includes("gnd")||O.name.toLowerCase().includes("pwr")||O.name.toLowerCase().includes("plane")?h++:u++:O.role==="dielectric"&&y++});let d=A.scene.copperLayers||[],g=0,p=0,m=0,w=[...(A.scene.manifest?.barrels||[]).filter(O=>O.kind==="via"),...[...A.scene.features.values()].filter(O=>O.kind==="via")],v=fp(d,w);g=v.counts.thru,p=v.counts.blind,m=v.counts.buried;let x=v.spans,E=30,S=E,T=[],R=new Map(e.map((O,U)=>[O,U])),_=jA(e),I=(O,U)=>{let q=_.get(O.name);if(q!==void 0)return q;let se=Number(O.stack_index);return Number.isFinite(se)?se:U+1e5},N=[...e].sort((O,U)=>{let q=I(O,R.get(O)||0),se=I(U,R.get(U)||0);return q!==se?q-se:(U.z_mm||0)-(O.z_mm||0)});N.forEach(O=>{let U=12;O.role==="dielectric"?U=Math.max(160,Math.min(360,(O.thickness_mm||.1)*140)):O.role==="copper"?U=22:O.role==="soldermask"&&(U=14),T.push({...O,svgY:S,svgHeight:U}),S+=U});let C=800,B=130,P=240,F=B+P+16,H=F+84,$="";T.forEach(O=>{let U=O.color||"#7f7f7f";O.role==="copper"?U=O.color||"#f97316":O.role==="dielectric"?U="#a98d5c":O.role==="paste"?U="#cbd5e1":O.role==="soldermask"?U="#1b4332":O.role==="silkscreen"&&(U="#e2e8f0");let q=d.findIndex(Ns=>Ns.name===O.name),se=f(O),oe=O.svgY+O.svgHeight/2,me=!!se.secondary&&O.svgHeight>=38,Be=me?oe-5:oe+3,mt=X(O.id),Cs=X(O.name),ct=Number.isFinite(Number(O.thickness_mm))&&Number(O.thickness_mm)>0,To=X(ct?l(O):"\u2014"),Io=X([se.primary,se.secondary,`Thickness ${l(O)}`].filter(Boolean).join("; "));$+=`
      <g class="stackup-svg-layer" data-layer-id="${mt}" data-layer-name="${Cs}">
        <title>${Io}</title>
        <rect x="${B}" y="${O.svgY}" width="${P}" height="${O.svgHeight}" fill="${U}" opacity="0.85" rx="1"/>
        <text x="${B-8}" y="${O.svgY+O.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${O.role==="copper"?q+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${O.svgY+1} H ${F} V ${O.svgY+O.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${oe+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${To}
        </text>
        <text class="stackup-layer-name" x="${H}" y="${Be}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${X(se.primary)}
        </text>
        ${me?`<text class="stackup-layer-metadata" x="${H}" y="${oe+10}" fill="var(--muted)" font-size="8px">${X(se.secondary)}</text>`:""}
      </g>
    `});let j="",D=T.filter(O=>O.role==="copper");x.forEach((O,U)=>{let q=T.find(ct=>ct.name===O.startName),se=T.find(ct=>ct.name===O.endName);if(!q||!se)return;let oe=q.svgY,me=se.svgY+se.svgHeight,Be=B+(U+1)*P/(x.length+1),mt=O.type==="thru"?"Thru":O.type==="blind"?"Blind":"Buried",Cs=`var(--stackup-via-${O.type})`;j+=`
      <g class="stackup-svg-via" data-via-type="${O.type}">
        <title>${mt}: ${O.startName} \u2192 ${O.endName}</title>
        ${D.map(ct=>ct.svgY>=q.svgY&&ct.svgY<=se.svgY?`<rect x="${Be-5}" y="${ct.svgY}" width="10" height="${ct.svgHeight}" fill="${Cs}" rx="0.5" />`:"").join("")}
        <rect x="${Be-2}" y="${oe}" width="4" height="${me-oe}" fill="${Cs}" opacity="0.95" />
        <rect x="${Be-.75}" y="${oe-1}" width="1.5" height="${me-oe+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let re=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${C} ${S+10}" width="${C}" height="${S+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${H}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${b.toFixed(4)} millimetres">
        <path d="M 76 ${E} H 68 V ${S} H 76" />
        <text x="68" y="15">Total ${b.toFixed(4)} mm</text>
      </g>
      ${$}
      ${j}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,Y="";N.forEach(O=>{let U="silk";O.role==="copper"?U="copper":O.role==="dielectric"?U="dielectric":O.role==="paste"?U="paste":O.role==="soldermask"&&(U="mask");let q=c(O),se=X(O.id),oe=X(O.name),me=f(O);Y+=`
      <tr data-layer-id="${se}" data-layer-name="${oe}" tabindex="0" aria-label="${X(`${me.primary}; thickness ${l(O)}`)}">
        <td><strong>${oe}</strong></td>
        <td><span class="stackup-badge ${U}">${O.role}</span></td>
        <td>${q||"-"}</td>
        <td>${X(O.material||"-")}</td>
        <td>${O.role==="dielectric"?n(O.epsilon_r,3):"-"}</td>
        <td>${O.role==="dielectric"?n(O.loss_tangent,4):"-"}</td>
        <td>${O.thickness_mm?O.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let te="",W=A.topology.board?.net_classes||[],ge=O=>{let U=a(O);return U==="-"?U:`${U} mm`};W.length?W.forEach(O=>{te+=`
        <tr>
          <td><strong>${O.name}</strong></td>
          <td>${ge(O.track_width)}</td>
          <td>${ge(O.clearance)}</td>
          <td>${ge(O.diff_pair_width)}</td>
          <td>${ge(O.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(O.via_diameter))?`${a(O.via_drill)}/${a(O.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):te=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,ot.innerHTML=`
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
          <span>${d.length} (${u} Sig / ${h} Plane)</span>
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
          <span>${p}</span>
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
                ${te}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let de=(O,U)=>{ot.querySelectorAll(".stackup-svg-layer").forEach(q=>{let se=q.dataset.layerId===O;q.classList.toggle("active",se&&U)}),ot.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(q=>{let se=q.dataset.layerId===O;q.classList.toggle("active",se&&U)})},le=O=>{let U=ot.querySelector(".stackup-diagram-card"),q=ot.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(O)}"]`);if(!U||!q||U.scrollHeight<=U.clientHeight)return;let se=U.getBoundingClientRect(),oe=q.getBoundingClientRect(),me=U.scrollTop+oe.top-se.top-(U.clientHeight-oe.height)/2,Be=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;U.scrollTo({top:Math.max(0,me),behavior:Be?"auto":"smooth"})},Z=(O,{revealDiagram:U=!1}={})=>{O.forEach(q=>{let se=()=>{let me=q.dataset.layerId;de(me,!0),U&&le(me)},oe=()=>de(null,!1);q.addEventListener("mouseenter",se),q.addEventListener("mouseleave",oe),U&&(q.addEventListener("focus",se),q.addEventListener("blur",oe))})};Z(ot.querySelectorAll(".stackup-svg-layer")),Z(ot.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function jA(t){let e=t.filter(n=>n.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let r=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((n,a)=>r.set(n,a)),r}function By({observed:t,intersecting:e,active:s}){return t?!!e:!!s}function Oy({shown:t,mounted:e,isCurrent:s}){return!!t&&!!e&&typeof s=="function"&&!s()}function Py(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function Fy(t,e,{owner:s,bundleUrl:r,loadBundle:n,now:a=()=>performance.now()}){let i=a(),o={},{signal:c}=e,l=()=>s.owns(e)&&t.isConnected;try{t.renderLoading();let f=a(),{bundle:u,topology:h,semanticGeometry:y,assetCache:b}=await n(r,o,c);if(o.bundle_group_total_ms=a()-f,!l())return;t.renderShell();let d=a(),g=await t.mountViewer({topology:h,semanticGeometry:y,readiness:u.readiness,assetCache:b,signal:c});if(!l()){g?.dispose?.();return}t.publishController(g),o.mount_and_first_frame_ms=a()-d,Object.assign(o,g?.performance||{}),o.reload_to_visible_ms=a()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:u.readiness?.stage||"semantic-ready",readiness_progress:u.readiness?.progress??100,timings:o})}catch(f){if(!l())return;t.renderError(f),t.emitError(f)}}function UA(){return`
    <style>
      ${Ld}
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
  `}async function DA(t,e=null,s="fetch",r=void 0){let n=performance.now(),a=await fetch(t,{cache:"default",signal:r});if(!a.ok)throw new Error(`Failed to load ${t}: ${a.status}`);let i=await a.json();return e&&(e[`${s}_fetch_parse_ms`]=performance.now()-n,e[`${s}_content_length`]=Number(a.headers.get("content-length")||0)),i}async function Ly(t,e,s){let r=new URL(t,document.baseURI).toString(),n=new URL(r).searchParams.get("viewer")||"",a=ra.open(),i=await a.peekJson(r).catch(()=>null),o=!!i;i||(i=await DA(r,e,"bundle",s),Bo(i)&&a.store(r,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=Bo(i)&&a.enabled?a:null;if(i.schema!==Od)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:Kd(l,r,i,n),assetCache:c}}var Ao=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=Py(),this.reloadQueued=!1,this.reloadSource=null;let e=el();this.modes=Object.freeze({board:new bi(e),system:new gi(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let s=e[e.length-1];s&&(this.intersecting=s.isIntersecting,s.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return By({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,s,r){if(!(!this.isConnected||s===r)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(r==="true");return}if(e==="active"){r==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let s=Oy({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!s||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),s=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(s);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await Fy(this,s,{owner:this.reloadOwner,bundleUrl:e,loadBundle:Ly})}async reloadSystem(e){let{signal:s}=e,r=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let n=await fm({root:this.shadowRoot,loadBundle:(i,o)=>Ly(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{s.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{s.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{s.aborted||this.emitViewState(i)},onModelError:i=>{s.aborted||this.emitError(i)},onEmphasis:i=>{s.aborted||this.emit("emphasis",{results:i})},onMove:i=>{s.aborted||this.emit("move",i)},onHarness:i=>{if(s.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!r()){n?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(n,{moveAllowed:this.getAttribute("move-allowed")==="true"});let a=this.getViewState();a&&this.emitViewState(a),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(n){if(!r())return;this.renderError(n),this.emitError(n)}}emit(e,s){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:s}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=UA()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${X(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:s,readiness:r,assetCache:n=null,signal:a}){return om({root:this.shadowRoot,topology:e,semanticGeometry:s,readiness:r,workspaceScope:"3d",assetCache:n,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{a.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{a.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let s=this.getViewState();s&&this.emitViewState(s)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Rp(Ao.prototype);function jy(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",Ao)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;jy();
