function Gs(t){return t?JSON.stringify([t.baseColor||null,t.metallic??0,t.roughness??1,t.emissive||null,t.alphaMode||"OPAQUE",t.alphaCutoff??.5,!!t.doubleSided]):""}function ts(t,e=()=>""){let r=new Map;for(let s of t){let a=`${e(s)}:${Gs(s.material)}`;r.has(a)||r.set(a,[]),r.get(a).push(s)}return[...r.values()].map(s=>{let n=s.reduce((h,d)=>h+d.position.length/3,0),a=s.reduce((h,d)=>h+d.indices.length,0),i=new Float32Array(n*3),o=new Float32Array(n*3),c=new Uint32Array(n),l=new Uint32Array(n),u=new Uint32Array(a),f=0,p=0,y=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let h of s){let d=h.position.length/3;i.set(h.position,f*3),o.set(h.normal,f*3),c.set(h.netId,f),l.set(h.objectFeatureId,f);for(let b=0;b<h.indices.length;b+=1)u[p+b]=Number(h.indices[b])+f;h.bounds&&(y[0]=Math.min(y[0],h.bounds[0]),y[1]=Math.min(y[1],h.bounds[1]),y[2]=Math.min(y[2],h.bounds[2]),y[3]=Math.max(y[3],h.bounds[3]),y[4]=Math.max(y[4],h.bounds[4]),y[5]=Math.max(y[5],h.bounds[5])),f+=d,p+=h.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:u,material:s[0].material,groupKey:e(s[0]),bounds:Number.isFinite(y[0])?y:null}})}function rs(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function Ks(t){let e=t?.min||[0,0,0],r=t?.max||[.08,.0016,.05];return[e[0],-r[2],e[1],r[0],-e[2],r[1]]}function ss(t){let e=t.filter(r=>Array.isArray(r)&&r.length===6);return e.length?e.reduce((r,s)=>[Math.min(r[0],s[0]),Math.min(r[1],s[1]),Math.min(r[2],s[2]),Math.max(r[3],s[3]),Math.max(r[4],s[4]),Math.max(r[5],s[5])],[...e[0]]):null}function Qd(t){let e=t.replace("#","");return[0,2,4].map(r=>parseInt(e.slice(r,r+2),16)/255)}var T0="#c83434",I0="#4d7fc4",aa=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function Go(t,e=0){if(t==="F.Cu")return T0;if(t==="B.Cu")return I0;let r=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],s=r?Number(r)-1:e;return aa[(s%aa.length+aa.length)%aa.length]}function Zd(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...Qd(t.color),1];let r=String(t?.name||""),s=Math.max(0,e.findIndex(n=>n.name===r)-1);return[...Qd(Go(r,s)),1]}var ia=Object.freeze({gold:[.83,.69,.37,1],copper:[.76,.47,.28,1]});function eu(t,e){let r=String(t?.name||"");return!!r&&(r===e[0]?.name||r===e[e.length-1]?.name)}var tu="prism.viewer_3d.analytic.a0",Ko={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},_0="#2f6b4f",R0={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},N0={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},C0={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function B0(t,e){let r=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(r)?r:R0[r.toLowerCase()]||(e==="back"?Ko["B.Mask"]:Ko["F.Mask"])}function O0(t,e=null){let r=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),s=c=>Number(c.thickness_nm||0)/1e6,a=r.reduce((c,l)=>c+s(l),0)/2,i=0,o=[];for(let c of r){let l=N0[c.role],u=s(c),f=a-u/2;if(a-=u,!l)continue;let p=String(c.kicad_layer||c.key),y=Ko[p];l==="copper"&&(y=Go(p,p==="F.Cu"||p==="B.Cu"?0:i++)),l==="soldermask"&&(y=B0(e,c.side==="back"?"back":"front")),l==="dielectric"&&(y=c.color||_0),o.push({id:o.length+1,uid:`layer_${c.key}`,name:p,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+u.toFixed(6),material:c.material_name||C0[l],color:y||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function P0(t){let e=t?.chunks||[],r=e.filter(n=>String(n.slice_key||"").startsWith("dielectric")),s=null;for(let n of r.length?r:e){let a=n.bounds;if(!a)continue;let i=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(o=>Number(o)/1e6);s=s?[Math.min(s[0],i[0]),Math.min(s[1],i[1]),Math.max(s[2],i[2]),Math.max(s[3],i[3])]:i}return s}var F0=1,ru=1073741824;function L0(t,e){let r=t?.body_bounds,s=t?.affine;if(!r||!s)return null;let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let[p,y]of[[r.min_x_nm,r.min_y_nm],[r.max_x_nm,r.min_y_nm],[r.min_x_nm,r.max_y_nm],[r.max_x_nm,r.max_y_nm]]){let h=(s.m11*p+s.m12*y+Number(s.tx_nm))/1e6,d=(s.m21*p+s.m22*y+Number(s.ty_nm))/1e6;[n,a,i,o]=[Math.min(n,h),Math.min(a,d),Math.max(i,h),Math.max(o,d)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[u,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[n,a,u,i,o,f]}function oa(t,e=null){let r=O0(t,e),s=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&s.push({id:s.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let n=Number(t?.stack?.board_thickness_nm||0)/1e6,a=(t?.components||[]).map((c,l)=>({id:l+1,featureId:F0+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:L0(c,n)})),i=P0(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-n/2e3,i[1]/1e3],max:[i[2]/1e3,n/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-n/2,layers:r,copperLayerIds:r.filter(c=>c.role==="copper").map(c=>c.id),nets:s,objectFeatures:[],components:a,tiles:[],barrels:[]}}var su=`:host,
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
  touch-action: none;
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

#fit-view {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  /* The gizmo sphere's fill and edge, at rest and under the pointer. */
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.14);
  color: #334155;
  cursor: pointer;
  pointer-events: auto;
}

#fit-view:hover,
#fit-view:focus-visible {
  border-color: rgba(226, 232, 240, 0.34);
  background: rgba(15, 23, 42, 0.28);
  color: #0f172a;
}

#fit-view svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}

#pivot-marker {
  position: absolute;
  top: -15px;
  left: -15px;
  z-index: 1;
  width: 30px;
  height: 30px;
  fill: none;
  stroke: #2563eb;
  stroke-width: 2;
  pointer-events: none;
}

#pivot-marker[hidden] {
  display: none;
}

#pivot-marker .halo {
  stroke: #fff;
  stroke-width: 4.5;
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
`;var U0={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function X(t){return String(t??"").replace(/[&<>"']/g,e=>U0[e])}function ca(t=globalThis.isSecureContext){return new Error(t===!1?"WebGPU is unavailable because this page is not secure. Open it over trusted HTTPS.":"WebGPU is unavailable in this browser")}function nu(t){let e=t?.message||String(t),r=t?.stack?`<details><summary>Details</summary><pre>${X(t.stack)}</pre></details>`:"";return`<div class="box" role="alert"><p>${X(e)}</p>${r}</div>`}var D0=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,z0="prism-bundle-cache-a0";var Vs="manifest.json",G0="prism.bundle_cache_manifest.a0",K0="prism-asset-cache",V0=600*1e3,cu=720*60*60*1e3,lu=2*1024*1024*1024;function Vo(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let r=D0.exec(e.pathname);if(!r)return null;let[,s,n,a,i]=r.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${s}/${n}/${a}/${i}${o?`?viewer=${o}`:""}`}function la(t){return`a_${encodeURIComponent(t)}`}function au(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function H0(t,e,{maxAgeMs:r=cu,maxBytes:s=lu}={}){let n=new Set,a=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=r?a.push([o,c]):n.add(o);a.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of a)i+=Number(c.bytes||0),i>s&&n.add(o);return[...n]}function iu(t,e,r){let s=Number(t?.[e]||0);return s>0&&Number(r?.lastUsed||0)<=s}function ou(t={},e={},r={}){let s={};for(let[n,a]of Object.entries(e))iu(r,n,a)||(s[n]=a);for(let[n,a]of Object.entries(t))iu(r,n,a)||Number(a?.lastUsed||0)>=Number(s[n]?.lastUsed||0)&&(s[n]=a);return s}function q0(t,e,r,s=V0){return t.filter(n=>!e.has(n.name)&&!(r-Number(n.lastModified||0)<=s)).map(n=>n.name)}var da=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=cu,maxBytes:r=lu}={}){this.maxAgeMs=e,this.maxBytes=r,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let s=await(await e.getDirectory()).getDirectoryHandle(z0,{create:!0});if(typeof(await s.getFileHandle(Vs,{create:!0})).createWritable!="function")return null;this.directory=s,this.entries=await this.#s();let a=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(a,{timeout:5e3}):setTimeout(a,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),s}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:r=!0,signal:s}={}){let n=Vo(e);if(await this.ready,n&&this.directory){let c=await this.read(n);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let a=await fetch(e,{cache:"default",signal:s});if(!a.ok)throw new Error(`Failed to load ${e}: ${a.status}`);let i=await a.arrayBuffer(),o=Number(a.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,r&&n&&this.directory&&(!o||o===i.byteLength)&&this.write(n,i),i}async fetchJson(e,r={}){let s=await this.fetchBytes(e,r);return JSON.parse(new TextDecoder().decode(s))}async peekJson(e){let r=Vo(e);if(await this.ready,!r||!this.directory)return null;let s=await this.read(r);return s?(this.stats.hits+=1,this.stats.cachedBytes+=s.byteLength,JSON.parse(new TextDecoder().decode(s))):null}async store(e,r){let s=Vo(e);await this.ready,s&&this.directory&&await this.write(s,r)}async read(e){let r=this.entries[e];if(!r)return null;try{let s=await(await this.directory.getFileHandle(la(e))).getFile();return s.size!==r.bytes?null:(r.lastUsed=Date.now(),this.scheduleFlush(),await s.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,r){let s=r instanceof ArrayBuffer?r.slice(0):r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength);try{let a=await(await this.directory.getFileHandle(la(e),{create:!0})).createWritable();await a.write(s),await a.close(),this.entries[e]={bytes:s.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,r){this.directory&&(this.entries[e]={bytes:r,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let r=[];try{await this.#e(async()=>{this.entries=ou(this.entries,await this.#s(),this.removed),r=H0(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of r)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(la(i)).catch(()=>{});let s=new Set(Object.keys(this.entries).map(la)),n=[];for await(let i of this.directory.keys()){if(i===Vs||s.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);n.push({name:i,lastModified:o?.lastModified||0})}let a=q0(n,s,e);for(let i of a){let o=au(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(r.length||a.length)&&await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}return r}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),r=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let s of[...r,...Object.keys(await this.#s())])this.removed[s]=e;for await(let s of this.directory.keys()){if(s===Vs)continue;let n=au(s);n&&(this.removed[n]=e),await this.directory.removeEntry(s).catch(()=>{})}await this.#n({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((r,s)=>r+Number(s.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let r=globalThis.navigator?.locks;return typeof r?.request!="function"?e():r.request(K0,e)}async#s(){try{let r=await(await(await this.directory.getFileHandle(Vs,{create:!0})).getFile()).text();return r?JSON.parse(r).entries||{}:{}}catch{return{}}}async#n(e){let s=await(await this.directory.getFileHandle(Vs,{create:!0})).createWritable();await s.write(JSON.stringify({schema:G0,entries:e})),await s.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=ou(this.entries,await this.#s(),this.removed),await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}}};function W0(t,e){if(!e)return t;let r=new URL(t);return r.searchParams.set("viewer",e),r.toString()}function du(t,e,r,s){let n=new URL(r.asset_base||"./",e),a=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:W0(new URL(o,n).toString(),s);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=a[o];if(!(!c||typeof c!="object"))for(let[l,u]of Object.entries(c))c[l]=i(u)}return a}function Ho(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var _e=(t,e,r)=>Math.max(e,Math.min(r,t)),fa=(t,e,r)=>t+(e-t)*r;function Se(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function ns(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function he(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function X0(t){return Math.hypot(t[0],t[1],t[2])}function lt(t){let e=X0(t)||1;return he(t,1/e)}function at(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Qe(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function uu(t,e){let r=e/2,s=Math.sin(r),n=lt(t);return[n[0]*s,n[1]*s,n[2]*s,Math.cos(r)]}function ua(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function qo(t,e){let r=[e[0],e[1],e[2],0],s=[-t[0],-t[1],-t[2],t[3]];return ua(ua(t,r),s).slice(0,3)}function Yt(t,e){let r=new Float32Array(16);for(let s=0;s<4;s+=1)for(let n=0;n<4;n+=1)r[s*4+n]=t[n]*e[s*4]+t[4+n]*e[s*4+1]+t[8+n]*e[s*4+2]+t[12+n]*e[s*4+3];return r}function ha(t,e,r){let s=lt(ns(t,e)),n=lt(at(r,s)),a=at(s,n);return new Float32Array([n[0],a[0],s[0],0,n[1],a[1],s[1],0,n[2],a[2],s[2],0,-Qe(n,t),-Qe(a,t),-Qe(s,t),1])}function fu(t,e,r,s){let n=1/Math.tan(t/2);return new Float32Array([n/e,0,0,0,0,n,0,0,0,0,r/(s-r),-1,0,0,r*s/(s-r),0])}function pa(t,e,r,s){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(s-r),0,0,0,1,1])}function Hs(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Jt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var Ws=.65,$0=.2,Y0=2,Wo=2.8,J0=4;function ba(t){let e=Number(t);return!Number.isFinite(e)||e<=0?Ws:_e(e,$0,Y0)}var qs=class{constructor(e){let r=Hs(e),s=Jt(e);this.focus=[...r],this.targetFocus=[...r],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=s*Wo,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=s,this.orthographic=!1,this.navigationSensitivity=Ws,this.contentScale=0,this._orbitPivot=null,this._easePivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=ba(e),this.navigationSensitivity}update(e){let r=1-Math.exp(-e*14),s=ns(this.focus,this.heldFocus(this.basis())),n=ns(this.targetFocus,this.heldFocus(this.targetBasis()));this.azimuth=gu(this.azimuth,this.targetAzimuth,r),this.polar=gu(this.polar,this.targetPolar,r),this.focus=Se(this.heldFocus(this.basis()),s.map((a,i)=>fa(a,n[i],r))),this.distance=fa(this.distance,this.targetDistance,r),this.orthoScale=fa(this.orthoScale,this.targetOrthoScale,r),this.settled()&&this.snap()}heldFocus({right:e,up:r,back:s}){if(!this._easePivot)return[0,0,0];let[n,a,i]=this._easePivot.local;return Se(this._easePivot.point,Se(Se(he(e,n),he(r,a)),he(s,i)))}settled(){let e=Math.max(this.distance,1e-9),r=(s,n,a)=>Math.abs(s-n)<=a;return this.focus.every((s,n)=>r(s,this.targetFocus[n],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&r(this.distance,this.targetDistance,1e-5*e)&&r(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return hu(this.azimuth,this.polar)}targetBasis(){return hu(this.targetAzimuth,this.targetPolar)}matrix(e,r,s=!1,n=1){let a=Math.max(.01,e/Math.max(1,r)),i=!!(s||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,u=Se(this.focus,he(c,l)),f=ha(u,this.focus,o),p=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.05,Math.max(this.distance*.01,this.distance-this.sceneRadius*3.5))),y=i?pa(this.orthoScale*n*a,this.orthoScale*n,-this.sceneRadius*40,this.sceneRadius*40):fu(this.fov,a,p,this.distance+this.sceneRadius*4.5);return Yt(y,f)}setOrthographic(e){let r=!!e;if(this.orthographic===r)return;let s=Math.tan(this.fov/2);r?(this.targetOrthoScale=Math.max(2*this.targetDistance*s,this.sceneRadius*.004),this.orthoScale=this.targetOrthoScale):(this.targetDistance=Math.max(this.targetOrthoScale/(2*s),this.sceneRadius*.004),this.distance=this.targetDistance),this.orthographic=r,this._orbitPivot=this._easePivot=null}screenRay(e,r,s,n,a=!1){let i=Math.max(.01,s/Math.max(1,n)),o=!!(a||this.orthographic),{right:c,up:l,back:u}=this.targetBasis();if(o){let h=this.targetOrthoScale*.5,d=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:Se(Se(this.targetFocus,Se(he(c,e*h*i),he(l,r*h))),he(u,d)),direction:he(u,-1)}}let f=Math.tan(this.fov/2),p=Se(this.targetFocus,he(u,this.targetDistance)),y=lt(Se(Se(he(c,e*f*i),he(l,r*f)),he(u,-1)));return{origin:p,direction:y}}planePoint(e,r,s,n,a=!1,i=null,o=null){let c=!!(a||this.orthographic),l=i??this.targetFocus[2],{origin:u,direction:f}=this.screenRay(e,r,s,n,c);if(Math.abs(f[2])>.08){let b=(l-u[2])/f[2],g=Math.max(this.targetDistance*4,this.sceneRadius*8);if(b>0&&b<g){let m=Se(u,he(f,b));if(!o||m[0]>=o[0]&&m[0]<=o[3]&&m[1]>=o[1]&&m[1]<=o[4])return m}}if(o)return null;let p=Math.max(.01,s/Math.max(1,n)),{right:y,up:h}=this.targetBasis(),d=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return Se(this.targetFocus,Se(he(y,e*d*p),he(h,r*d)))}beginOrbitPivot(e,r,s,n,a=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,u=this.planePoint(e,r,s,n,a,l,c);if(!u)return null;let{right:f,up:p,back:y}=this.targetBasis(),h=ns(this.targetFocus,u);return this._orbitPivot={point:u,local:[Qe(h,f),Qe(h,p),Qe(h,y)]},this._easePivot=this._orbitPivot,u}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,r,s=!1,n=0){let a=(l,u)=>u+(u-l)*n,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,u)=>a(l,this.targetFocus[u]));let o=(l,u)=>u+Math.atan2(Math.sin(u-l),Math.cos(u-l))*n;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,a(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,a(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,r,s);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(r,s)=>Math.abs(r-s)<=Math.max(1e-9,Math.abs(s)*1e-4);return!(this.focus.every((r,s)=>e(r,this.targetFocus[s]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,r){let s=Math.sin(this.targetPolar)<0?-1:1,n=.006*this.navigationSensitivity;this.targetAzimuth-=s*e*n,this.targetPolar=bu(this.targetPolar-r*n),this._orbitPivot&&(this.targetFocus=this.heldFocus(this.targetBasis()))}isBelow(){return Math.cos(this.targetPolar)<0}pivot(){return this._orbitPivot?.point??null}pan(e,r,s,n=!1){this._orbitPivot=null;let a=!!(n||this.orthographic),{right:i,up:o}=this.targetBasis(),c=(a?this.targetOrthoScale:2*this.targetDistance*Math.tan(this.fov/2))/Math.max(1,s),l=Se(he(i,-e*c),he(o,r*c));this.targetFocus=Se(this.targetFocus,l)}dolly(e,r=!1){this._orbitPivot=null;let s=!!(r||this.orthographic),n=Math.exp(e*.0028),a=2*Math.tan(this.fov/2),i=this.sceneRadius*.004,o=this.maxDistance();s?(this.targetOrthoScale=pu(this.targetOrthoScale,n,i,o*a),this.targetDistance=Math.max(this.targetOrthoScale/a,i)):(this.targetDistance=pu(this.targetDistance,n,i,o),this.targetOrthoScale=Math.max(this.targetDistance*a,i))}maxDistance(){return Math.max(this.sceneRadius*Wo*J0,this.contentScale/(2*Math.tan(this.fov/2)))}dollyAt(e,r,s,n,a,i=!1,o=null){let c=!!(i||this.orthographic),l=c?this.targetOrthoScale:this.targetDistance,u=this.planePoint(r,s,n,a,c,o);this.dolly(e,c);let f=c?this.targetOrthoScale:this.targetDistance;if(!u||!(l>1e-12)||f===l)return;let p=f/l;this.targetFocus=Se(u,he(ns(this.targetFocus,u),p))}frame(e){if(!e)return;this._orbitPivot=this._easePivot=null;let r=Jt(e);this.targetFocus=Hs(e),this.targetDistance=Math.max(r*Wo,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=this._easePivot=null,this.targetFocus=[...e]}isAlignedWith(e,r=!1,s=.04){let{back:n}=this.targetBasis(),a=r?-1:1;return Qe(n,e==="x"?[a,0,0]:e==="y"?[0,a,0]:[0,0,a])>=1-s}setAxis(e,r=!1){this._orbitPivot=this._easePivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=r?Math.PI:0):e==="x"?(this.targetAzimuth=r?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=r?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=this._easePivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=this._easePivot=null,this.targetPolar=bu(Math.PI-this.targetPolar)}};function hu(t,e){let r=Math.sin(e),s=Math.cos(e),n=lt([r*Math.sin(t),-r*Math.cos(t),s]),a=lt([Math.cos(t),Math.sin(t),0]),i=lt(at(n,a));return{right:a,up:i,back:n}}function pu(t,e,r,s){return e>1?Math.min(t*e,Math.max(t,s)):Math.max(t*e,Math.min(t,r))}function bu(t){return Math.atan2(Math.sin(t),Math.cos(t))}function gu(t,e,r){let s=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+s*r}function mu(t,e,r,s){let n=Math.max(1,Math.floor(t)||1),a=null;for(let i=1;i<=n;i+=1){let o=Math.ceil(n/i),c=o*i-n,l=1.08*Math.max(s*(o+(o-1)*.22),r*(i+(i-1)*.18)/e),u=a?a.scale*1e-6:0;(!a||l<a.scale-u||l<=a.scale+u&&c<a.empty)&&(a={columns:i,rows:o,empty:c,scale:l})}return{columns:a.columns,rows:a.rows,scale:a.scale,pitchX:r*(1+.18),pitchY:s*(1+.22)}}function Q0(t){return t<700?t<=300?1:1-(t-300)/400:0}var ga=class{constructor(e){this.element=e,this.movedAt=-1/0,this.point=null,e&&e.toggleAttribute("hidden",!0)}show(e,r){this.movedAt=e,this.point=r}update(e,r,s){if(!this.element||this.movedAt===-1/0)return;r&&(this.movedAt=Math.max(this.movedAt,e));let n=Q0(e-this.movedAt),a=n>0?s(this.point):null;this.element.toggleAttribute("hidden",!a),n===0&&(this.movedAt=-1/0),a&&(this.element.style.opacity=String(n),this.element.style.transform=`translate(${a.x}px, ${a.y}px)`)}};var ma=class t{static async create(e,r,s={}){let n=await fetch(r,{cache:"default"});if(!n.ok)throw new Error(`Failed to load BoM ${r}: ${n.status}`);let a=await n.json();if(a.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${a.schema||"missing"}`);let i=new t(e,a,s);return i.render(),i}constructor(e,r,s){this.container=e,this.payload=r,this.callbacks=s,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((r.rows||[]).map(n=>[n.id,n])),this.componentIndex=new Map(Object.entries(r.componentIndex||{}))}setSelectionByReference(e,r={}){let s=this.componentIndex.get(e);s&&(this.selectedReference=e,this.selectedRowId=s.rowId,this.renderContent(),r.scroll&&this.container.querySelector(`[data-row-id="${tw(s.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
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
    `,this.bind()}renderContent(){let e=this.container.querySelector("[data-bom-content]");if(!e){this.render();return}let r=this.filteredRows();e.innerHTML=this.contentHtml(r,this.payload.displayColumns||[]);let s=this.container.querySelector("[data-bom-count]");s&&(s.textContent=`${r.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components`),this.bindContent(e)}contentHtml(e,r){let s=this.rowsById.get(this.selectedRowId);return`
      <div class="bom-table-wrap">
        <table class="bom-table">
          <thead>
            <tr>${r.map(n=>`<th>${X(n)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(n=>this.rowHtml(n,r)).join("")}
          </tbody>
        </table>
      </div>
      ${s?`<aside class="bom-detail">${this.detailHtml(s)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),r=this.payload.rows||[];return e?r.filter(s=>JSON.stringify(s).toLowerCase().includes(e)):r}rowHtml(e,r){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${X(e.id)}">
        ${r.map(n=>{let a=e.fields?.[n]||"";return n==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${X(i)}">${X(i)}</button>
            `).join("")}</td>`:!a&&ew(n)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${X(a)}">${X(a)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let r=Z0(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${X((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(s=>`
          <button class="bom-ref-chip detail ${s===this.selectedReference?"active":""}" data-reference="${X(s)}">${X(s)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${r.map(([s,n])=>`
          <div>
            <dt>${X(s)}</dt>
            <dd>${X(n)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(r=>{r.addEventListener("click",s=>{s.target.closest("[data-reference]")||(this.selectedRowId=r.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(r=>{r.addEventListener("click",s=>{s.stopPropagation();let n=r.dataset.reference;this.setSelectionByReference(n),this.callbacks.onSelectReference?.(n)})})}};function Z0(t,e,r){let s=[],n=new Set(["Reference","Qty"].map(Xo));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(s.push([i,o]),n.add(Xo(i)))}let a=t.canonicalFields||{};for(let i of r){let o=a[i]||"";if(!o)continue;let c=Xo(i);n.has(c)||(n.add(c),s.push([i,o]))}return s}function Xo(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function ew(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function tw(t){return String(t).replace(/["\\]/g,"\\$&")}function yu(t,e=new Map){let r=new Map;for(let n of t||[]){let a=String(n?.designator||"");if(!a)continue;let i=r.get(a)||{reference:a,featureIds:new Set,modelCount:0},o=Number(n?.featureId)||0;o>0&&i.featureIds.add(o),r.set(a,i)}for(let[n,a]of e||[]){let i=r.get(String(n));i&&(i.modelCount=Math.max(i.modelCount,Number(a)||0))}let s=new Map;for(let[n,a]of r)s.set(n,{reference:n,featureIds:[...a.featureIds].sort((i,o)=>i-o),ambiguous:a.featureIds.size>1||a.modelCount>1});return s}function $o(t,e){let r=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],s=[],n=[],a=[],i=new Set,o=new Set;for(let c of r){let l=e.get(c);if(!l){a.push(c);continue}if(l.ambiguous){n.push(c);continue}s.push(c),o.add(c);for(let u of l.featureIds)i.add(u)}return{requested:r,applied:s,ambiguous:n,unknown:a,hiddenFeatureIds:i,hiddenReferences:o}}function ya(t,e){return!!t&&e.has(String(t))}function wu(t,e,r=new Set){let s=new Set([...e||[]].map(String)),n=new Set(r),a=new Set;for(let[i,o]of t){let c=s.has(i)?a:n;for(let l of o.featureIds)c.add(l)}for(let i of n)a.delete(i);return{hiddenFeatureIds:n,shownFeatureIds:a}}function rw(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function vu(t,e){let r=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:r,retryAt:Number(e)+rw(r)}}function Yo(t,e,r){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(r)}function xu(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function ku(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function Mu(t,e,r){r&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!r&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function Su(t,e,r){let s=!!e,n=s&&!!t.isolateNet;return n&&r(),t.showBoard=s,t.savedShowBoard=s,t.boardOverPartial=s,n&&(t.preIsolationShowBoard=null),n}function sw(t,e){return t>0&&t<e}function Eu(t,e,r){return t.showBoard&&(!sw(e,r)||t.boardOverPartial)}function Au(t,e){e&&!t.isolateNet&&(t.boardOverPartial=!1)}var Jo={"3d":{isolation:"preIsolation3dLayers",net:"preNet3dLayers"},layer:{isolation:"preIsolationCompareLayers",net:"preNetCompareLayers"}};function Tu(t,e,r,s){let{isolation:n,net:a}=Jo[e];t[a]||=new Set(r&&t[n]||s)}function Qo(t,e,r){r||(t[Jo[e].net]=null)}function Zo(t,e,r){let{isolation:s,net:n}=Jo[e],a=t[n];return t[n]=null,!a||!r?a||null:(t[s]=a,null)}function wa(t){let e=new Set;if(t==null)return e;for(let r of t){let s=Number(r);!Number.isInteger(s)||s<=0||s>4294967295||e.add(s)}return e}var Xs=64,Iu=1,nw=0,$s=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,Ys=wa;function _u(t,e=0){let r=0;for(let n of Ys(t))r=Math.max(r,n);let s=Xs;for(;s<r+1;)s*=2;return Math.max(s,Math.floor(e)||0)}function Ru(t,e,r=null,s=null){let n=Math.max(Xs,Math.floor(e)||0),a=new Uint32Array(n);a.fill(nw);let i=0;for(let o of Ys(t)){let c=s?.get(o)??i;o<n&&(a[o]=r?.length?tc(r[c%r.length]):Iu),i+=1}return a}function Nu(t,e){let r=Ys(e);for(let a of[...t.keys()])r.has(a)||t.delete(a);let s=new Set(t.values()),n=0;for(let a of r)if(!t.has(a)){for(;s.has(n);)n+=1;t.set(a,n),s.add(n)}return t}var Js=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function Fr(t,e){return!Array.isArray(t)||!e?null:t.find(r=>r.name===e||Array.isArray(r.aliases)&&r.aliases.includes(e))||null}function Cu(t,e){let r=new Set;if(!Array.isArray(t)||!Array.isArray(e))return r;for(let s of e){if(!s)continue;let n=s.netUid&&t.find(i=>i.uid===s.netUid)||s.netName&&Fr(t,s.netName),a=Number(n?.id);Number.isInteger(a)&&a>0&&r.add(a)}return r}var ec=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),Bu=`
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
`;function tc(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(r=>Number.isFinite(Number(r)))?e=t.slice(0,3).map(r=>Math.round(Math.min(1,Math.max(0,Number(r)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(r=>parseInt(t.slice(r,r+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:Iu}function Ou(t){let e=1;for(let s of t)for(let n of s?.keys()||[])e=Math.max(e,n+1);let r=new Uint32Array(Math.max(Xs,t.length*e));return t.forEach((s,n)=>{for(let[a,i]of s||[])Number.isInteger(a)&&a>0&&(r[n*e+a]=i>>>0)}),{stride:e,data:r}}function aw(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Pu(t){let e=aw(t);if(!e||typeof e!="object")return!1;let r=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return r==="INPUT"||r==="TEXTAREA"||r==="SELECT"||e.isContentEditable===!0}function Fu(t){return!!(t.metaKey||t.ctrlKey)}var Lu=class{_listeners={};addEventListener(t,e){let r=this._listeners;return r[t]===void 0&&(r[t]=[]),r[t].indexOf(e)===-1&&r[t].push(e),this}removeEventListener(t,e){let r=this._listeners[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let r=e.slice(0);for(let s=0,n=r.length;s<n;s++)r[s].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},Zt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,r,s={}){if(this._name=t,this._parent=e,this._child=r,this._attributes=s,!e.isOnGraph(r))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},rc=class extends Lu{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let r of this.listParentEdges(t))e.add(r.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let r of this.listChildEdges(t))e.add(r.getChild());return Array.from(e)}disconnectParents(t,e){for(let r of this.listParentEdges(t))(!e||e(r.getParent()))&&r.dispose();return this}_createEdge(t,e,r,s){let n=new Zt(t,e,r,s);this._edges.add(n);let a=n.getParent();this._parentEdges.has(a)||this._parentEdges.set(a,new Set),this._parentEdges.get(a).add(n);let i=n.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(n),n}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},Xe=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);for(let r of e)this.remove(r);return e}listRefsByChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);return e}values(){return this.list}},Ee=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Ue=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},we=Symbol("attributes"),Qt=Symbol("immutableKeys"),ju=class Uu extends Lu{_disposed=!1;graph;[we];[Qt];constructor(e){super(),this.graph=e,this[Qt]=new Set,this[we]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),r={};for(let s in e){let n=e[s];if(n instanceof Uu){let a=this.graph._createEdge(s,this,n);this[Qt].add(s),r[s]=a}else r[s]=n}return r}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,r){for(let s in this[we]){let n=this[we][s];if(n instanceof Zt){let a=n;a.getChild()===e&&this.setRef(s,r,a.getAttributes())}else if(n instanceof Xe)for(let a of n.listRefsByChild(e)){let i=a.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}else if(n instanceof Ee){let a=n.getRefByChild(e);if(a){let i=a.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}}else if(n instanceof Ue)for(let a of n.keys()){let i=n.get(a);i.getChild()===e&&this.setRefMap(s,a,r,i.getAttributes())}}return this}get(e){return this[we][e]}set(e,r){return this[we][e]=r,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let r=this[we][e];return r?r.getChild():null}setRef(e,r,s){if(this[Qt].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let n=this[we][e];if(n&&n.dispose(),!r)return this;let a=this.graph._createEdge(e,this,r,s);return this[we][e]=a,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(r=>r.getChild())}addRef(e,r,s){let n=this.graph._createEdge(e,this,r,s);return this.assertRefList(e).add(n),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,r){let s=this.assertRefList(e);if(s instanceof Xe)for(let n of s.listRefsByChild(r))n.dispose();else{let n=s.getRefByChild(r);n&&n.dispose()}return this}assertRefList(e){let r=this[we][e];if(r instanceof Xe||r instanceof Ee)return r;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(r=>r.getChild())}getRefMap(e,r){let s=this.assertRefMap(e).get(r);return s?s.getChild():null}setRefMap(e,r,s,n){let a=this.assertRefMap(e),i=a.get(r);if(i&&i.dispose(),!s)return this;n=Object.assign(n||{},{key:r});let o=this.graph._createEdge(e,this,s,{...n,key:r});return a.set(r,o),this.dispatchEvent({type:"change",attribute:e,key:r})}assertRefMap(e){let r=this[we][e];if(r instanceof Ue)return r;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let r=e.getName();if(this[we][r]===e)this[we][r]=null,this[Qt].has(r)&&e.getChild().dispose();else if(this[we][r]instanceof Xe)this[we][r].remove(e);else if(this[we][r]instanceof Ee)this[we][r].remove(e);else if(this[we][r]instanceof Ue){let s=this[we][r];for(let n of s.keys())s.get(n)===e&&s.delete(n)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:r})}};var qu="v4.4.2",tr="@glb.bin",V=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var iw=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),vt=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var ow=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},Ta={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:ow,5126:Float32Array,5130:Float64Array},ae=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),r=new Uint8Array(e.length);for(let s=0;s<e.length;s++)r[s]=e.charCodeAt(s);return r}else{let e=t.split(",")[1],r=t.indexOf("base64")>=0;return Buffer.from(e,r?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let n of t)e+=n.byteLength;let r=new Uint8Array(e),s=0;for(let n of t)r.set(n,s),s+=n.byteLength;return r}static pad(t,e=0){let r=this.padNumber(t.byteLength);if(r===t.byteLength)return t;let s=new Uint8Array(r);if(s.set(t),e!==0)for(let n=t.byteLength;n<r;n++)s[n]=e;return s}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let r=t.byteLength;for(;r--;)if(t[r]!==e[r])return!1;return!0}static toView(t,e=0,r=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,r))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var cw=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),r,s;for(;e.byteLength;){if(r=e.getUint16(0,!1),dw(e,r),s=e.getUint8(r+1),s===192||s===193||s===194)return[e.getUint16(r+7,!1),e.getUint16(r+5,!1)];e=new DataView(t.buffer,e.byteOffset+r+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},lw=class Wu{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let r=new DataView(e.buffer,e.byteOffset);return ae.decodeText(e.slice(12,16))===Wu.PNG_FRIED_CHUNK_NAME?[r.getUint32(32,!1),r.getUint32(36,!1)]:[r.getUint32(16,!1),r.getUint32(20,!1)]}getChannels(e){return 4}},At=class{static impls={"image/jpeg":new cw,"image/png":new lw};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let r=0,s=4,n=this.getSize(t,e);if(!n)return null;for(;n[0]>1||n[1]>1;)r+=n[0]*n[1]*s,n[0]=Math.max(Math.floor(n[0]/2),1),n[1]=Math.max(Math.floor(n[1]/2),1);return r+=1*s,r}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function dw(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var as=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return At.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},ac=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function uw(){var t=new ac(3);return ac!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function sc(t){var e=t[0],r=t[1],s=t[2];return Math.sqrt(e*e+r*r+s*s)}function fw(t,e,r){var s=e[0],n=e[1],a=e[2],i=r[3]*s+r[7]*n+r[11]*a+r[15];return i=i||1,t[0]=(r[0]*s+r[4]*n+r[8]*a+r[12])/i,t[1]=(r[1]*s+r[5]*n+r[9]*a+r[13])/i,t[2]=(r[2]*s+r[6]*n+r[10]*a+r[14])/i,t}(function(){var t=uw();return function(e,r,s,n,a,i){var o,c;for(r||(r=3),s||(s=0),n?c=Math.min(n*r+s,e.length):c=e.length,o=s;o<c;o+=r)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],a(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Xu(t){let e=$u(),r=t.propertyType==="Node"?[t]:t.listChildren();for(let s of r)s.traverse(n=>{let a=n.getMesh();if(!a)return;let i=hw(a,n.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(ic(i.min,e),ic(i.max,e))});return e}function hw(t,e){let r=$u();for(let s of t.listPrimitives()){let n=s.getAttribute("POSITION"),a=s.getIndices();if(!n)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=a?a.getCount():n.getCount();c<l;c++){let u=a?a.getScalar(c):c;i=n.getElement(u,i),o=fw(o,i,e),ic(o,r)}}return r}function ic(t,e){for(let r=0;r<3;r++)e.min[r]=Math.min(t[r],e.min[r]),e.max[r]=Math.max(t[r],e.max[r])}function $u(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Du="https://null.example",nc=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return as.basename(new URL(t,Du).pathname)}static extension(t){return as.extension(new URL(t,Du).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let r=t.split("/"),s=e.split("/");r.pop();for(let n=0;n<s.length;n++)s[n]!=="."&&(s[n]===".."?r.pop():r.push(s[n]));return r.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function zu(t){return Object.prototype.toString.call(t)==="[object Object]"}function Lr(t){if(zu(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let r=e.prototype;return!(zu(r)===!1||Object.hasOwn(r,"isPrototypeOf")===!1)}var pw=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),Ia=class Yu{verbosity;static Verbosity=pw;static DEFAULT_INSTANCE=new Yu(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function bw(t){var e=t[0],r=t[1],s=t[2],n=t[3],a=t[4],i=t[5],o=t[6],c=t[7],l=t[8],u=t[9],f=t[10],p=t[11],y=t[12],h=t[13],d=t[14],b=t[15],g=e*i-r*a,m=e*o-s*a,w=r*o-s*i,v=l*h-u*y,x=l*d-f*y,A=u*d-f*h,S=e*A-r*x+s*v,T=a*A-i*x+o*v,R=l*w-u*m+f*g,_=y*w-h*m+d*g;return c*S-n*T+b*R-p*_}function gw(t,e,r){var s=e[0],n=e[1],a=e[2],i=e[3],o=e[4],c=e[5],l=e[6],u=e[7],f=e[8],p=e[9],y=e[10],h=e[11],d=e[12],b=e[13],g=e[14],m=e[15],w=r[0],v=r[1],x=r[2],A=r[3];return t[0]=w*s+v*o+x*f+A*d,t[1]=w*n+v*c+x*p+A*b,t[2]=w*a+v*l+x*y+A*g,t[3]=w*i+v*u+x*h+A*m,w=r[4],v=r[5],x=r[6],A=r[7],t[4]=w*s+v*o+x*f+A*d,t[5]=w*n+v*c+x*p+A*b,t[6]=w*a+v*l+x*y+A*g,t[7]=w*i+v*u+x*h+A*m,w=r[8],v=r[9],x=r[10],A=r[11],t[8]=w*s+v*o+x*f+A*d,t[9]=w*n+v*c+x*p+A*b,t[10]=w*a+v*l+x*y+A*g,t[11]=w*i+v*u+x*h+A*m,w=r[12],v=r[13],x=r[14],A=r[15],t[12]=w*s+v*o+x*f+A*d,t[13]=w*n+v*c+x*p+A*b,t[14]=w*a+v*l+x*y+A*g,t[15]=w*i+v*u+x*h+A*m,t}function mw(t,e){var r=e[0],s=e[1],n=e[2],a=e[4],i=e[5],o=e[6],c=e[8],l=e[9],u=e[10];return t[0]=Math.sqrt(r*r+s*s+n*n),t[1]=Math.sqrt(a*a+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+u*u),t}function yw(t,e){var r=new ac(3);mw(r,e);var s=1/r[0],n=1/r[1],a=1/r[2],i=e[0]*s,o=e[1]*n,c=e[2]*a,l=e[4]*s,u=e[5]*n,f=e[6]*a,p=e[8]*s,y=e[9]*n,h=e[10]*a,d=i+u+h,b=0;return d>0?(b=Math.sqrt(d+1)*2,t[3]=.25*b,t[0]=(f-y)/b,t[1]=(p-c)/b,t[2]=(o-l)/b):i>u&&i>h?(b=Math.sqrt(1+i-u-h)*2,t[3]=(f-y)/b,t[0]=.25*b,t[1]=(o+l)/b,t[2]=(p+c)/b):u>h?(b=Math.sqrt(1+u-i-h)*2,t[3]=(p-c)/b,t[0]=(o+l)/b,t[1]=.25*b,t[2]=(f+y)/b):(b=Math.sqrt(1+h-i-u)*2,t[3]=(o-l)/b,t[0]=(p+c)/b,t[1]=(f+y)/b,t[2]=.25*b),t}var Re=class Qs{static identity(e){return e}static eq(e,r,s=1e-5){if(e.length!==r.length)return!1;for(let n=0;n<e.length;n++)if(Math.abs(e[n]-r[n])>s)return!1;return!0}static clamp(e,r,s){return e<r?r:e>s?s:e}static decodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return Math.round(Qs.clamp(e,0,1)*65535);case 5121:return Math.round(Qs.clamp(e,0,1)*255);case 5122:return Math.round(Qs.clamp(e,-1,1)*32767);case 5120:return Math.round(Qs.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,r,s,n){let a=sc([e[0],e[1],e[2]]),i=sc([e[4],e[5],e[6]]),o=sc([e[8],e[9],e[10]]);bw(e)<0&&(a=-a),r[0]=e[12],r[1]=e[13],r[2]=e[14];let c=e.slice(),l=1/a,u=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=u,c[5]*=u,c[6]*=u,c[8]*=f,c[9]*=f,c[10]*=f,yw(s,c),n[0]=a,n[1]=i,n[2]=o}static compose(e,r,s,n){let a=n,i=r[0],o=r[1],c=r[2],l=r[3],u=i+i,f=o+o,p=c+c,y=i*u,h=i*f,d=i*p,b=o*f,g=o*p,m=c*p,w=l*u,v=l*f,x=l*p,A=s[0],S=s[1],T=s[2];return a[0]=(1-(b+m))*A,a[1]=(h+x)*A,a[2]=(d-v)*A,a[3]=0,a[4]=(h-x)*S,a[5]=(1-(y+m))*S,a[6]=(g+w)*S,a[7]=0,a[8]=(d+v)*T,a[9]=(g-w)*T,a[10]=(1-(y+b))*T,a[11]=0,a[12]=e[0],a[13]=e[1],a[14]=e[2],a[15]=1,a}};function ww(t,e){if(!!t!=!!e)return!1;let r=t.getChild(),s=e.getChild();return r===s||r.equals(s)}function vw(t,e){if(!!t!=!!e)return!1;let r=t.values(),s=e.values();if(r.length!==s.length)return!1;for(let n=0;n<r.length;n++){let a=r[n],i=s[n];if(a.getChild()!==i.getChild()&&!a.getChild().equals(i.getChild()))return!1}return!0}function xw(t,e){if(!!t!=!!e)return!1;let r=t.keys(),s=e.keys();if(r.length!==s.length)return!1;for(let n of r){let a=t.get(n),i=e.get(n);if(!!a!=!!i)return!1;let o=a.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function Ju(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let r=0;r<t.length;r++)if(t[r]!==e[r])return!1;return!0}function Qu(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!Lr(t)||!Lr(e))return t===e;let r=t,s=e,n=0,a=0,i;for(i in r)n++;for(i in s)a++;if(n!==a)return!1;for(i in r){let o=r[i],c=s[i];if(Ea(o)&&Ea(c)){if(!Ju(o,c))return!1}else if(Lr(o)&&Lr(c)){if(!Qu(o,c))return!1}else if(o!==c)return!1}return!0}function Ea(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var kw="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",Mw=999,Sw=6,Gu=new Set,Ew=function(){let t="";for(let e=0;e<Sw;e++)t+=kw.charAt(Math.floor(Math.random()*42));return t},Aw=function(){for(let t=0;t<Mw;t++){let e=Ew();if(!Gu.has(e))return Gu.add(e),e}return""},rr=t=>t,Tw=new Set,lc=class extends ju{constructor(t,e=""){super(t),this[we].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,rr)}copy(t,e=rr){for(let r in this[we]){let s=this[we][r];if(s instanceof Zt)this[Qt].has(r)||s.dispose();else if(s instanceof Xe||s instanceof Ee)for(let n of s.values())n.dispose();else if(s instanceof Ue)for(let n of s.values())n.dispose()}for(let r in t[we]){let s=this[we][r],n=t[we][r];if(n instanceof Zt)this[Qt].has(r)?s.getChild().copy(e(n.getChild()),e):this.setRef(r,e(n.getChild()),n.getAttributes());else if(n instanceof Ee||n instanceof Xe)for(let a of n.values())this.addRef(r,e(a.getChild()),a.getAttributes());else if(n instanceof Ue)for(let a of n.keys()){let i=n.get(a);this.setRefMap(r,a,e(i.getChild()),i.getAttributes())}else Lr(n)?this[we][r]=JSON.parse(JSON.stringify(n)):Array.isArray(n)||n instanceof ArrayBuffer||ArrayBuffer.isView(n)?this[we][r]=n.slice():this[we][r]=n}return this}equals(t,e=Tw){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let r in this[we]){if(e.has(r))continue;let s=this[we][r],n=t[we][r];if(s instanceof Zt||n instanceof Zt){if(!ww(s,n))return!1}else if(s instanceof Ee||n instanceof Ee||s instanceof Xe||n instanceof Xe){if(!vw(s,n))return!1}else if(s instanceof Ue||n instanceof Ue){if(!xw(s,n))return!1}else if(Lr(s)||Lr(n)){if(!Qu(s,n))return!1}else if(Ea(s)||Ea(n)){if(!Ju(s,n))return!1}else if(s!==n)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},rt=class extends lc{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Ue})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},ee=class De extends rt{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:De.Type.SCALAR,componentType:De.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case De.Type.SCALAR:return 1;case De.Type.VEC2:return 2;case De.Type.VEC3:return 3;case De.Type.VEC4:return 4;case De.Type.MAT2:return 4;case De.Type.MAT3:return 9;case De.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case De.ComponentType.BYTE:case De.ComponentType.UNSIGNED_BYTE:return 1;case De.ComponentType.SHORT:case De.ComponentType.UNSIGNED_SHORT:return 2;case De.ComponentType.UNSIGNED_INT:case De.ComponentType.FLOAT:return 4;case De.ComponentType.FLOAT16:return 2;case De.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),n=this.getComponentType();if(this.getMin(e),r)for(let a=0;a<s;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMin(e){let r=this.getArray(),s=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=1/0;for(let a=0;a<s*n;a+=n)for(let i=0;i<n;i++){let o=r[a+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),n=this.getComponentType();if(this.getMax(e),r)for(let a=0;a<s;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMax(e){let r=this.get("array"),s=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=-1/0;for(let a=0;a<s*n;a+=n)for(let i=0;i<n;i++){let o=r[a+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return De.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let r=this.getElementSize(),s=this.getComponentType(),n=this.getArray();return this.getNormalized()?Re.decodeNormalizedInt(n[e*r],s):n[e*r]}setScalar(e,r){let s=this.getElementSize(),n=this.getComponentType(),a=this.getArray();return this.getNormalized()?a[e*s]=Re.encodeNormalizedInt(r,n):a[e*s]=r,this}getElement(e,r){let s=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)s?r[o]=Re.decodeNormalizedInt(i[e*n+o],a):r[o]=i[e*n+o];return r}setElement(e,r){let s=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)s?i[e*n+o]=Re.encodeNormalizedInt(r[o],a):i[e*n+o]=r[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?Iw(e):De.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function Iw(t){switch(t.constructor){case Float32Array:return ee.ComponentType.FLOAT;case Uint32Array:return ee.ComponentType.UNSIGNED_INT;case Uint16Array:return ee.ComponentType.UNSIGNED_SHORT;case Uint8Array:return ee.ComponentType.UNSIGNED_BYTE;case Int16Array:return ee.ComponentType.SHORT;case Int8Array:return ee.ComponentType.BYTE;case Float64Array:return ee.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return ee.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Zu=class extends rt{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new Ee,samplers:new Ee})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},dc=class extends rt{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},_a=class ef extends rt{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:ef.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},tf=class extends rt{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},Ra=class rf extends rt{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:rf.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ce=class extends lc{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Ie=class oc extends rt{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:oc.WrapMode.REPEAT,wrapT:oc.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:va,G:xa,B:ka,A:_w}=vt,Aa=class sf extends rt{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:sf.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Ie(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Ie(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Ie(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Ie(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Ie(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let r=this.get("baseColorFactor").slice();return r[3]=e,this.set("baseColorFactor",r)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:va|xa|ka|_w,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:va|xa|ka,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:va|xa|ka})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:va})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:xa|ka})}},nf=class extends rt{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new Ee})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},af=class extends rt{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new Ee})}copy(t,e=rr){if(e===rr)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return Re.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),r=this.get("rotation").slice(),s=this.get("scale").slice();return Re.decompose(t,e,r,s),this.set("translation",e).set("rotation",r).set("scale",s)}getWorldTranslation(){let t=[0,0,0];return Re.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let s=this;s!=null;s=s.getParentNode())t.push(s);let e,r=t.pop().getMatrix();for(;e=t.pop();)gw(r,r,e.getMatrix());return r}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let r of t.listParents())r.propertyType==="Scene"&&r.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},Zs=class of extends rt{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:of.Mode.TRIANGLES,material:null,indices:null,attributes:new Ue,targets:new Ee})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,r){return this.setRefMap("attributes",e,r,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},Rw=class extends lc{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ue})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},cf=class extends rt{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new Ee})}copy(t,e=rr){if(e===rr)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},lf=class extends rt{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new Ee})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},df=class extends rt{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||At.extensionToMimeType(as.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=At.extensionToMimeType(as.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",ae.assertView(t))}getSize(){let t=this.get("image");return t?At.getSize(t,this.getMimeType()):null}},uc=class extends rt{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${qu}`,version:"2.0"},defaultScene:null,accessors:new Ee,animations:new Ee,buffers:new Ee,cameras:new Ee,materials:new Ee,meshes:new Ee,nodes:new Ee,scenes:new Ee,skins:new Ee,textures:new Ee})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=rr){if(e===rr)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let r of t.listRefMapKeys("extensions")){let s=t.getExtension(r);this.setExtension(r,e(s))}return this}_addChildOfRoot(t){return t instanceof cf?this.addRef("scenes",t):t instanceof af?this.addRef("nodes",t):t instanceof Ra?this.addRef("cameras",t):t instanceof lf?this.addRef("skins",t):t instanceof nf?this.addRef("meshes",t):t instanceof Aa?this.addRef("materials",t):t instanceof df?this.addRef("textures",t):t instanceof Zu?this.addRef("animations",t):t instanceof ee?this.addRef("accessors",t):t instanceof tf&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},Nw=class cc{_graph=new rc;_root=new uc(this._graph);_logger=Ia.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return cc._GRAPH_DOCUMENTS.get(e)||null}constructor(){cc._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let r=e.map(s=>s.name);for(let s of e)await s(this,{stack:r});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(r=>r.extensionName===e)}createExtension(e){let r=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(s=>s.extensionName===r)||new e(this)}disposeExtension(e){let r=this.getRoot().listExtensionsUsed().find(s=>s.extensionName===e);r&&r.dispose()}createScene(e=""){return new cf(this._graph,e)}createNode(e=""){return new af(this._graph,e)}createCamera(e=""){return new Ra(this._graph,e)}createSkin(e=""){return new lf(this._graph,e)}createMesh(e=""){return new nf(this._graph,e)}createPrimitive(){return new Zs(this._graph)}createPrimitiveTarget(e=""){return new Rw(this._graph,e)}createMaterial(e=""){return new Aa(this._graph,e)}createTexture(e=""){return new df(this._graph,e)}createAnimation(e=""){return new Zu(this._graph,e)}createAnimationChannel(e=""){return new dc(this._graph,e)}createAnimationSampler(e=""){return new _a(this._graph,e)}createAccessor(e="",r=null){return r||(r=this.getRoot().listBuffers()[0]),new ee(this._graph,e).setBuffer(r)}createBuffer(e=""){return new tf(this._graph,e)}},ke=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=r=>{let s=r,n=s.target;n instanceof ce&&n.extensionName===this.extensionName&&(s.type==="node:create"&&this._addExtensionProperty(n),s.type==="node:dispose"&&this._removeExtensionProperty(n))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},Cw=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let r=this.jsonDoc.json.textures[e.index];if(r.sampler===void 0)return;let s=this.jsonDoc.json.samplers[r.sampler];s.magFilter!==void 0&&t.setMagFilter(s.magFilter),s.minFilter!==void 0&&t.setMinFilter(s.minFilter),s.wrapS!==void 0&&t.setWrapS(s.wrapS),s.wrapT!==void 0&&t.setWrapT(s.wrapT)}},Ku={logger:Ia.DEFAULT_INSTANCE,extensions:[],dependencies:{}},Bw=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),Ow=class{static read(t,e=Ku){let r={...Ku,...e},{json:s}=t,n=new Nw().setLogger(r.logger);this.validate(t,r);let a=new Cw(t),i=s.asset,o=n.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),s.extras!==void 0&&n.getRoot().setExtras({...s.extras});let c=s.extensionsUsed||[],l=s.extensionsRequired||[];r.extensions.sort((g,m)=>g.EXTENSION_NAME>m.EXTENSION_NAME?1:-1);for(let g of r.extensions)if(c.includes(g.EXTENSION_NAME)){let m=n.createExtension(g).setRequired(l.includes(g.EXTENSION_NAME)),w=m.prereadTypes.filter(v=>!Bw.has(v));w.length&&r.logger.warn(`Preread hooks for some types (${w.join()}), requested by extension ${m.extensionName}, are unsupported. Please file an issue or a PR.`);for(let v of m.readDependencies)m.install(v,r.dependencies[v])}let u=s.buffers||[];n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Buffer")).forEach(g=>g.preread(a,"Buffer")),a.buffers=u.map(g=>{let m=n.createBuffer(g.name);return g.extras&&m.setExtras(g.extras),g.uri&&g.uri.indexOf("__")!==0&&m.setURI(g.uri),m}),a.bufferViewBuffers=(s.bufferViews||[]).map((g,m)=>{if(!a.bufferViews[m]){let w=t.json.buffers[g.buffer],v=w.uri?t.resources[w.uri]:t.resources[tr],x=g.byteOffset||0;a.bufferViews[m]=ae.toView(v,x,g.byteLength)}return a.buffers[g.buffer]});let f=s.accessors||[];a.accessors=f.map(g=>{let m=a.bufferViewBuffers[g.bufferView],w=n.createAccessor(g.name,m).setType(g.type);return g.extras&&w.setExtras(g.extras),g.normalized!==void 0&&w.setNormalized(g.normalized),g.bufferView===void 0||w.setArray(Sa(g,a)),w});let p=s.images||[],y=s.textures||[];n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Texture")).forEach(g=>g.preread(a,"Texture")),a.textures=p.map(g=>{let m=n.createTexture(g.name);if(g.extras&&m.setExtras(g.extras),g.bufferView!==void 0){let w=s.bufferViews[g.bufferView],v=t.json.buffers[w.buffer],x=v.uri?t.resources[v.uri]:t.resources[tr],A=w.byteOffset||0,S=w.byteLength,T=x.slice(A,A+S);m.setImage(T)}else g.uri!==void 0&&(m.setImage(t.resources[g.uri]),g.uri.indexOf("__")!==0&&m.setURI(g.uri));if(g.mimeType!==void 0)m.setMimeType(g.mimeType);else if(g.uri){let w=as.extension(g.uri);m.setMimeType(At.extensionToMimeType(w))}return m}),n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Material")).forEach(g=>g.preread(a,"Material")),a.materials=(s.materials||[]).map(g=>{let m=n.createMaterial(g.name);g.extras&&m.setExtras(g.extras),g.alphaMode!==void 0&&m.setAlphaMode(g.alphaMode),g.alphaCutoff!==void 0&&m.setAlphaCutoff(g.alphaCutoff),g.doubleSided!==void 0&&m.setDoubleSided(g.doubleSided);let w=g.pbrMetallicRoughness||{};if(w.baseColorFactor!==void 0&&m.setBaseColorFactor(w.baseColorFactor),g.emissiveFactor!==void 0&&m.setEmissiveFactor(g.emissiveFactor),w.metallicFactor!==void 0&&m.setMetallicFactor(w.metallicFactor),w.roughnessFactor!==void 0&&m.setRoughnessFactor(w.roughnessFactor),w.baseColorTexture!==void 0){let v=w.baseColorTexture,x=a.textures[y[v.index].source];m.setBaseColorTexture(x),a.setTextureInfo(m.getBaseColorTextureInfo(),v)}if(g.emissiveTexture!==void 0){let v=g.emissiveTexture,x=a.textures[y[v.index].source];m.setEmissiveTexture(x),a.setTextureInfo(m.getEmissiveTextureInfo(),v)}if(g.normalTexture!==void 0){let v=g.normalTexture,x=a.textures[y[v.index].source];m.setNormalTexture(x),a.setTextureInfo(m.getNormalTextureInfo(),v),g.normalTexture.scale!==void 0&&m.setNormalScale(g.normalTexture.scale)}if(g.occlusionTexture!==void 0){let v=g.occlusionTexture,x=a.textures[y[v.index].source];m.setOcclusionTexture(x),a.setTextureInfo(m.getOcclusionTextureInfo(),v),g.occlusionTexture.strength!==void 0&&m.setOcclusionStrength(g.occlusionTexture.strength)}if(w.metallicRoughnessTexture!==void 0){let v=w.metallicRoughnessTexture,x=a.textures[y[v.index].source];m.setMetallicRoughnessTexture(x),a.setTextureInfo(m.getMetallicRoughnessTextureInfo(),v)}return m}),n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Mesh")).forEach(g=>g.preread(a,"Mesh"));let h=s.meshes||[];n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Primitive")).forEach(g=>g.preread(a,"Primitive")),a.meshes=h.map(g=>{let m=n.createMesh(g.name);return g.extras&&m.setExtras(g.extras),g.weights!==void 0&&m.setWeights(g.weights),(g.primitives||[]).forEach(w=>{let v=n.createPrimitive();w.extras&&v.setExtras(w.extras),w.material!==void 0&&v.setMaterial(a.materials[w.material]),w.mode!==void 0&&v.setMode(w.mode);for(let[A,S]of Object.entries(w.attributes||{}))v.setAttribute(A,a.accessors[S]);w.indices!==void 0&&v.setIndices(a.accessors[w.indices]);let x=g.extras&&g.extras.targetNames||[];(w.targets||[]).forEach((A,S)=>{let T=x[S]||S.toString(),R=n.createPrimitiveTarget(T);for(let[_,I]of Object.entries(A))R.setAttribute(_,a.accessors[I]);v.addTarget(R)}),m.addPrimitive(v)}),m}),a.cameras=(s.cameras||[]).map(g=>{let m=n.createCamera(g.name).setType(g.type);if(g.extras&&m.setExtras(g.extras),g.type===Ra.Type.PERSPECTIVE){let w=g.perspective;m.setYFov(w.yfov),m.setZNear(w.znear),w.zfar!==void 0&&m.setZFar(w.zfar),w.aspectRatio!==void 0&&m.setAspectRatio(w.aspectRatio)}else{let w=g.orthographic;m.setZNear(w.znear).setZFar(w.zfar).setXMag(w.xmag).setYMag(w.ymag)}return m});let d=s.nodes||[];n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Node")).forEach(g=>g.preread(a,"Node")),a.nodes=d.map(g=>{let m=n.createNode(g.name);if(g.extras&&m.setExtras(g.extras),g.translation!==void 0&&m.setTranslation(g.translation),g.rotation!==void 0&&m.setRotation(g.rotation),g.scale!==void 0&&m.setScale(g.scale),g.matrix!==void 0){let w=[0,0,0],v=[0,0,0,1],x=[1,1,1];Re.decompose(g.matrix,w,v,x),m.setTranslation(w),m.setRotation(v),m.setScale(x)}return g.weights!==void 0&&m.setWeights(g.weights),m}),a.skins=(s.skins||[]).map(g=>{let m=n.createSkin(g.name);g.extras&&m.setExtras(g.extras),g.inverseBindMatrices!==void 0&&m.setInverseBindMatrices(a.accessors[g.inverseBindMatrices]),g.skeleton!==void 0&&m.setSkeleton(a.nodes[g.skeleton]);for(let w of g.joints)m.addJoint(a.nodes[w]);return m}),d.map((g,m)=>{let w=a.nodes[m];(g.children||[]).forEach(v=>w.addChild(a.nodes[v])),g.mesh!==void 0&&w.setMesh(a.meshes[g.mesh]),g.camera!==void 0&&w.setCamera(a.cameras[g.camera]),g.skin!==void 0&&w.setSkin(a.skins[g.skin])}),a.animations=(s.animations||[]).map(g=>{let m=n.createAnimation(g.name);g.extras&&m.setExtras(g.extras);let w=(g.samplers||[]).map(v=>{let x=n.createAnimationSampler().setInput(a.accessors[v.input]).setOutput(a.accessors[v.output]).setInterpolation(v.interpolation||_a.Interpolation.LINEAR);return v.extras&&x.setExtras(v.extras),m.addSampler(x),x});return(g.channels||[]).forEach(v=>{let x=n.createAnimationChannel().setSampler(w[v.sampler]).setTargetPath(v.target.path);v.target.node!==void 0&&x.setTargetNode(a.nodes[v.target.node]),v.extras&&x.setExtras(v.extras),m.addChannel(x)}),m});let b=s.scenes||[];return n.getRoot().listExtensionsUsed().filter(g=>g.prereadTypes.includes("Scene")).forEach(g=>g.preread(a,"Scene")),a.scenes=b.map(g=>{let m=n.createScene(g.name);return g.extras&&m.setExtras(g.extras),(g.nodes||[]).map(w=>a.nodes[w]).forEach(w=>m.addChild(w)),m}),s.scene!==void 0&&n.getRoot().setDefaultScene(a.scenes[s.scene]),n.getRoot().listExtensionsUsed().forEach(g=>g.read(a)),f.forEach((g,m)=>{let w=a.accessors[m],v=!!g.sparse,x=!g.bufferView&&!w.getArray();(v||x)&&w.setSparse(!0).setArray(Fw(g,a))}),n}static validate(t,e){let r=t.json;if(r.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${r.asset.version}".`);if(r.extensionsRequired){for(let s of r.extensionsRequired)if(!e.extensions.find(n=>n.EXTENSION_NAME===s))throw new Error(`Missing required extension, "${s}".`)}if(r.extensionsUsed)for(let s of r.extensionsUsed)e.extensions.find(n=>n.EXTENSION_NAME===s)||e.logger.warn(`Missing optional extension, "${s}".`)}};function Pw(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],n=r.json.bufferViews[t.bufferView],a=Ta[t.componentType],i=ee.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new a(t.count*i),u=new DataView(s.buffer,s.byteOffset,s.byteLength),f=n.byteStride;for(let p=0;p<t.count;p++)for(let y=0;y<i;y++){let h=c+p*f+y*o,d;switch(t.componentType){case ee.ComponentType.FLOAT:d=u.getFloat32(h,!0);break;case ee.ComponentType.UNSIGNED_INT:d=u.getUint32(h,!0);break;case ee.ComponentType.UNSIGNED_SHORT:d=u.getUint16(h,!0);break;case ee.ComponentType.UNSIGNED_BYTE:d=u.getUint8(h);break;case ee.ComponentType.SHORT:d=u.getInt16(h,!0);break;case ee.ComponentType.BYTE:d=u.getInt8(h);break;case ee.ComponentType.FLOAT16:d=u.getFloat16(h,!0);break;case ee.ComponentType.FLOAT64:d=u.getFloat64(h,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[p*i+y]=d}return l}function Sa(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],n=r.json.bufferViews[t.bufferView],a=Ta[t.componentType],i=ee.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=i*o;if(n.byteStride!==void 0&&n.byteStride!==c)return Pw(t,e);let l=s.byteOffset+(t.byteOffset||0),u=t.count*i*o;return new a(s.buffer.slice(l,l+u))}function Fw(t,e){let r=Ta[t.componentType],s=ee.getElementSize(t.type),n;t.bufferView!==void 0?n=Sa(t,e):n=new r(t.count*s);let a=t.sparse;if(!a)return n;let i=a.count,o={...t,...a.indices,count:i,type:"SCALAR"},c={...t,...a.values,count:i},l=Sa(o,e),u=Sa(c,e);for(let f=0;f<o.count;f++)for(let p=0;p<s;p++)n[l[f]*s+p]=u[f*s+p];return n}var uf=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(uf||{}),er=class{_doc;jsonDoc;options;static BufferViewTarget=uf;static BufferViewUsage=iw;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,r){this._doc=t,this.jsonDoc=e,this.options=r;let s=t.getRoot(),n=s.listBuffers().length,a=s.listTextures().length;this.bufferURIGenerator=new Vu(n>1,()=>r.basename||"buffer"),this.imageURIGenerator=new Vu(a>1,i=>Lw(t,i)||r.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let r={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},s=JSON.stringify(r);this.samplerDefIndexMap.has(s)||(this.samplerDefIndexMap.set(s,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(r));let n={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(s)},a=JSON.stringify(n);this.textureDefIndexMap.has(a)||(this.textureDefIndexMap.set(a,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(n));let i={index:this.textureDefIndexMap.get(a)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(r=>r.getName()==="attributes"&&r.getAttributes().key==="POSITION"||r.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,r){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let s=At.mimeTypeToExtension(r.getMimeType());t.uri=this.imageURIGenerator.createURI(r,s),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,r){let s=this.jsonDoc.resources;if(!(t in s)){s[t]=e;return}if(e===s[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let n=`Resource URI "${t}" already assigned to different data.`;if(!r){this.logger.warn(n);return}throw new Error(n)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let r of this._doc.getGraph().listParentEdges(t)){let{usage:s}=r.getAttributes();if(s)return s;r.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${r.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let r=this._accessorUsageMap.get(t);if(r&&r!==e)throw new Error(`Accessor with usage "${r}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Vu=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let r=this.basename(t);return this.counter[r]=this.counter[r]||1,`${r}_${this.counter[r]++}.${e}`}else return`${this.basename(t)}.${e}`}};function Lw(t,e){let r=t.getGraph().listParentEdges(e).find(s=>s.getParent()!==t.getRoot());return r?r.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Ma}=er,{UNSIGNED_INT:jw,UNSIGNED_SHORT:Uw,UNSIGNED_BYTE:Dw}=ee.ComponentType,zw=new Set(["Accessor","Buffer","Material","Mesh"]),Gw=class{static write(t,e){let r=t.getGraph(),s=t.getRoot(),n={asset:{generator:`glTF-Transform ${qu}`,...s.getAsset()},extras:{...s.getExtras()}},a={json:n,resources:{}},i=new er(t,a,e),o=e.logger||Ia.DEFAULT_INSTANCE,c=new Set(e.extensions.map(d=>d.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(d=>c.has(d.extensionName)).sort((d,b)=>d.extensionName>b.extensionName?1:-1),u=t.getRoot().listExtensionsRequired().filter(d=>c.has(d.extensionName)).sort((d,b)=>d.extensionName>b.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let d of l){let b=d.prewriteTypes.filter(g=>!zw.has(g));b.length&&o.warn(`Prewrite hooks for some types (${b.join()}), requested by extension ${d.extensionName}, are unsupported. Please file an issue or a PR.`);for(let g of d.writeDependencies)d.install(g,e.dependencies[g])}function f(d,b,g,m){let w=[],v=0;for(let A of d){let S=i.createAccessorDef(A);S.bufferView=n.bufferViews.length;let T=A.getArray(),R=ae.pad(ae.toView(T));S.byteOffset=v,v+=R.byteLength,w.push(R),i.accessorIndexMap.set(A,n.accessors.length),n.accessors.push(S)}let x={buffer:b,byteOffset:g,byteLength:ae.concat(w).byteLength};return m&&(x.target=m),n.bufferViews.push(x),{buffers:w,byteLength:v}}function p(d,b,g){let m=d[0].getCount(),w=0;for(let T of d){let R=i.createAccessorDef(T);R.bufferView=n.bufferViews.length,R.byteOffset=w;let _=T.getElementSize(),I=T.getComponentSize();w+=ae.padNumber(_*I),i.accessorIndexMap.set(T,n.accessors.length),n.accessors.push(R)}let v=m*w,x=new ArrayBuffer(v),A=new DataView(x);for(let T=0;T<m;T++){let R=0;for(let _ of d){let I=_.getElementSize(),C=_.getComponentSize(),N=_.getComponentType(),B=_.getArray();for(let P=0;P<I;P++){let F=T*w+R+P*C,H=B[T*I+P];switch(N){case ee.ComponentType.FLOAT:A.setFloat32(F,H,!0);break;case ee.ComponentType.BYTE:A.setInt8(F,H);break;case ee.ComponentType.SHORT:A.setInt16(F,H,!0);break;case ee.ComponentType.UNSIGNED_BYTE:A.setUint8(F,H);break;case ee.ComponentType.UNSIGNED_SHORT:A.setUint16(F,H,!0);break;case ee.ComponentType.UNSIGNED_INT:A.setUint32(F,H,!0);break;case ee.ComponentType.FLOAT16:A.setFloat16(F,H,!0);break;case ee.ComponentType.FLOAT64:A.setFloat64(F,H,!0);break;default:throw new Error("Unexpected component type: "+N)}}R+=ae.padNumber(I*C)}}let S={buffer:b,byteOffset:g,byteLength:v,byteStride:w,target:er.BufferViewTarget.ARRAY_BUFFER};return n.bufferViews.push(S),{byteLength:v,buffers:[new Uint8Array(x)]}}function y(d,b,g){let m=[],w=0,v=new Map,x=-1/0,A=!1;for(let N of d){let B=i.createAccessorDef(N);n.accessors.push(B),i.accessorIndexMap.set(N,n.accessors.length-1);let P=[],F=[],H=[],$=new Array(N.getElementSize()).fill(0);for(let Y=0,te=N.getCount();Y<te;Y++)if(N.getElement(Y,H),!Re.eq(H,$,0)){x=Math.max(Y,x),P.push(Y);for(let W=0;W<H.length;W++)F.push(H[W])}let j=P.length,D={accessorDef:B,count:j};if(v.set(N,D),j===0)continue;j>N.getCount()/2&&(A=!0);let se=Ta[N.getComponentType()];D.indices=P,D.values=new se(F)}if(!Number.isFinite(x))return{buffers:m,byteLength:w};A&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let S=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,T=x<255?Dw:x<65535?Uw:jw,R={buffer:b,byteOffset:g+w,byteLength:0};for(let N of d){let B=v.get(N);if(B.count===0)continue;B.indicesByteOffset=R.byteLength;let P=ae.pad(ae.toView(new S(B.indices)));m.push(P),w+=P.byteLength,R.byteLength+=P.byteLength}n.bufferViews.push(R);let _=n.bufferViews.length-1,I={buffer:b,byteOffset:g+w,byteLength:0};for(let N of d){let B=v.get(N);if(B.count===0)continue;B.valuesByteOffset=I.byteLength;let P=ae.pad(ae.toView(B.values));m.push(P),w+=P.byteLength,I.byteLength+=P.byteLength}n.bufferViews.push(I);let C=n.bufferViews.length-1;for(let N of d){let B=v.get(N);B.count!==0&&(B.accessorDef.sparse={count:B.count,indices:{bufferView:_,byteOffset:B.indicesByteOffset,componentType:T},values:{bufferView:C,byteOffset:B.valuesByteOffset}})}return{buffers:m,byteLength:w}}if(n.accessors=[],n.bufferViews=[],n.samplers=[],n.textures=[],n.images=s.listTextures().map((d,b)=>{let g=i.createPropertyDef(d);d.getMimeType()&&(g.mimeType=d.getMimeType());let m=d.getImage();return m&&i.createImageData(g,m,d),i.imageIndexMap.set(d,b),g}),l.filter(d=>d.prewriteTypes.includes("Accessor")).forEach(d=>d.prewrite(i,"Accessor")),s.listAccessors().forEach(d=>{let b=i.accessorUsageGroupedByParent,g=i.accessorParents;if(i.accessorIndexMap.has(d))return;let m=i.getAccessorUsage(d);if(i.addAccessorToUsageGroup(d,m),b.has(m)){let w=r.listParents(d).find(v=>v.propertyType!=="Root");g.set(d,w)}}),l.filter(d=>d.prewriteTypes.includes("Buffer")).forEach(d=>d.prewrite(i,"Buffer")),(s.listAccessors().length>0||i.otherBufferViews.size>0||s.listTextures().length>0&&e.format==="GLB")&&s.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");n.buffers=[],s.listBuffers().forEach((d,b)=>{let g=i.createPropertyDef(d),m=i.accessorUsageGroupedByParent,w=d.listParents().filter(_=>_ instanceof ee),v=new Set(w.map(_=>i.accessorParents.get(_))),x=new Map(Array.from(v).map((_,I)=>[_,I])),A={};for(let _ of w){if(i.accessorIndexMap.has(_))continue;let I=i.getAccessorUsage(_),C=I;if(m.has(I)){let N=i.accessorParents.get(_);C+=`:${x.get(N)}`}A[C]||={usage:I,accessors:[]},A[C].accessors.push(_)}let S=[],T=n.buffers.length,R=0;for(let{usage:_,accessors:I}of Object.values(A))if(_===Ma.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let C=p(I,T,R);R+=C.byteLength;for(let N of C.buffers)S.push(N)}else if(_===Ma.ARRAY_BUFFER)for(let C of I){let N=p([C],T,R);R+=N.byteLength;for(let B of N.buffers)S.push(B)}else if(_===Ma.SPARSE){let C=y(I,T,R);R+=C.byteLength;for(let N of C.buffers)S.push(N)}else if(_===Ma.ELEMENT_ARRAY_BUFFER){let C=er.BufferViewTarget.ELEMENT_ARRAY_BUFFER,N=f(I,T,R,C);R+=N.byteLength;for(let B of N.buffers)S.push(B)}else{let C=f(I,T,R);R+=C.byteLength;for(let N of C.buffers)S.push(N)}if(i.imageBufferViews.length&&b===0){for(let _=0;_<i.imageBufferViews.length;_++)if(n.bufferViews[n.images[_].bufferView].byteOffset=R,R+=i.imageBufferViews[_].byteLength,S.push(i.imageBufferViews[_]),R%8){let I=8-R%8;R+=I,S.push(new Uint8Array(I))}}if(i.otherBufferViews.has(d))for(let _ of i.otherBufferViews.get(d))n.bufferViews.push({buffer:T,byteOffset:R,byteLength:_.byteLength}),i.otherBufferViewsIndexMap.set(_,n.bufferViews.length-1),R+=_.byteLength,S.push(_);if(R){let _;e.format==="GLB"?_=tr:(_=i.bufferURIGenerator.createURI(d,"bin"),g.uri=_),g.byteLength=R,i.assignResourceURI(_,ae.concat(S),!0)}n.buffers.push(g),i.bufferIndexMap.set(d,b)}),s.listAccessors().find(d=>!d.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(d=>d.prewriteTypes.includes("Material")).forEach(d=>d.prewrite(i,"Material")),n.materials=s.listMaterials().map((d,b)=>{let g=i.createPropertyDef(d);if(d.getAlphaMode()!==Aa.AlphaMode.OPAQUE&&(g.alphaMode=d.getAlphaMode()),d.getAlphaMode()===Aa.AlphaMode.MASK&&(g.alphaCutoff=d.getAlphaCutoff()),d.getDoubleSided()&&(g.doubleSided=!0),g.pbrMetallicRoughness={},Re.eq(d.getBaseColorFactor(),[1,1,1,1])||(g.pbrMetallicRoughness.baseColorFactor=d.getBaseColorFactor()),Re.eq(d.getEmissiveFactor(),[0,0,0])||(g.emissiveFactor=d.getEmissiveFactor()),d.getRoughnessFactor()!==1&&(g.pbrMetallicRoughness.roughnessFactor=d.getRoughnessFactor()),d.getMetallicFactor()!==1&&(g.pbrMetallicRoughness.metallicFactor=d.getMetallicFactor()),d.getBaseColorTexture()){let m=d.getBaseColorTexture(),w=d.getBaseColorTextureInfo();g.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(m,w)}if(d.getEmissiveTexture()){let m=d.getEmissiveTexture(),w=d.getEmissiveTextureInfo();g.emissiveTexture=i.createTextureInfoDef(m,w)}if(d.getNormalTexture()){let m=d.getNormalTexture(),w=d.getNormalTextureInfo(),v=i.createTextureInfoDef(m,w);d.getNormalScale()!==1&&(v.scale=d.getNormalScale()),g.normalTexture=v}if(d.getOcclusionTexture()){let m=d.getOcclusionTexture(),w=d.getOcclusionTextureInfo(),v=i.createTextureInfoDef(m,w);d.getOcclusionStrength()!==1&&(v.strength=d.getOcclusionStrength()),g.occlusionTexture=v}if(d.getMetallicRoughnessTexture()){let m=d.getMetallicRoughnessTexture(),w=d.getMetallicRoughnessTextureInfo();g.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(m,w)}return i.materialIndexMap.set(d,b),g}),l.filter(d=>d.prewriteTypes.includes("Mesh")).forEach(d=>d.prewrite(i,"Mesh")),n.meshes=s.listMeshes().map((d,b)=>{let g=i.createPropertyDef(d),m=null;return g.primitives=d.listPrimitives().map(w=>{let v={attributes:{}};v.mode=w.getMode();let x=w.getMaterial();x&&(v.material=i.materialIndexMap.get(x)),Object.keys(w.getExtras()).length&&(v.extras=w.getExtras());let A=w.getIndices();A&&(v.indices=i.accessorIndexMap.get(A));for(let S of w.listSemantics())v.attributes[S]=i.accessorIndexMap.get(w.getAttribute(S));for(let S of w.listTargets()){let T={};for(let R of S.listSemantics())T[R]=i.accessorIndexMap.get(S.getAttribute(R));v.targets=v.targets||[],v.targets.push(T)}return w.listTargets().length&&!m&&(m=w.listTargets().map(S=>S.getName())),v}),d.getWeights().length&&(g.weights=d.getWeights()),m&&(g.extras=g.extras||{},g.extras.targetNames=m),i.meshIndexMap.set(d,b),g}),n.cameras=s.listCameras().map((d,b)=>{let g=i.createPropertyDef(d);if(g.type=d.getType(),g.type===Ra.Type.PERSPECTIVE){g.perspective={znear:d.getZNear(),zfar:d.getZFar(),yfov:d.getYFov()};let m=d.getAspectRatio();m!==null&&(g.perspective.aspectRatio=m)}else g.orthographic={znear:d.getZNear(),zfar:d.getZFar(),xmag:d.getXMag(),ymag:d.getYMag()};return i.cameraIndexMap.set(d,b),g}),n.nodes=s.listNodes().map((d,b)=>{let g=i.createPropertyDef(d);return Re.eq(d.getTranslation(),[0,0,0])||(g.translation=d.getTranslation()),Re.eq(d.getRotation(),[0,0,0,1])||(g.rotation=d.getRotation()),Re.eq(d.getScale(),[1,1,1])||(g.scale=d.getScale()),d.getWeights().length&&(g.weights=d.getWeights()),i.nodeIndexMap.set(d,b),g}),n.skins=s.listSkins().map((d,b)=>{let g=i.createPropertyDef(d),m=d.getInverseBindMatrices();m&&(g.inverseBindMatrices=i.accessorIndexMap.get(m));let w=d.getSkeleton();return w&&(g.skeleton=i.nodeIndexMap.get(w)),g.joints=d.listJoints().map(v=>i.nodeIndexMap.get(v)),i.skinIndexMap.set(d,b),g}),s.listNodes().forEach((d,b)=>{let g=n.nodes[b],m=d.getMesh();m&&(g.mesh=i.meshIndexMap.get(m));let w=d.getCamera();w&&(g.camera=i.cameraIndexMap.get(w));let v=d.getSkin();v&&(g.skin=i.skinIndexMap.get(v)),d.listChildren().length>0&&(g.children=d.listChildren().map(x=>i.nodeIndexMap.get(x)))}),n.animations=s.listAnimations().map((d,b)=>{let g=i.createPropertyDef(d),m=new Map;return g.samplers=d.listSamplers().map((w,v)=>{let x=i.createPropertyDef(w);return x.input=i.accessorIndexMap.get(w.getInput()),x.output=i.accessorIndexMap.get(w.getOutput()),x.interpolation=w.getInterpolation(),m.set(w,v),x}),g.channels=d.listChannels().map(w=>{let v=i.createPropertyDef(w);return v.sampler=m.get(w.getSampler()),v.target={node:i.nodeIndexMap.get(w.getTargetNode()),path:w.getTargetPath()},v}),i.animationIndexMap.set(d,b),g}),n.scenes=s.listScenes().map((d,b)=>{let g=i.createPropertyDef(d);return g.nodes=d.listChildren().map(m=>i.nodeIndexMap.get(m)),i.sceneIndexMap.set(d,b),g});let h=s.getDefaultScene();return h&&(n.scene=s.listScenes().indexOf(h)),n.extensionsUsed=l.map(d=>d.extensionName),n.extensionsRequired=u.map(d=>d.extensionName),l.forEach(d=>d.write(i)),Kw(n),a}};function Kw(t){let e=[];for(let r in t){let s=t[r];(Array.isArray(s)&&s.length===0||s===null||s===""||s&&typeof s=="object"&&Object.keys(s).length===0)&&e.push(r)}for(let r of e)delete t[r]}var Vw=class{_logger=Ia.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let r=Hu(e)?this._binaryToJSON(e):{json:JSON.parse(ae.decodeText(e)),resources:{}};return await this._readResourcesExternal(r,this.dirname(t)),this._readResourcesInternal(r),r}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),Ow.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(ae.assertView(t));this._readResourcesInternal(e);let r=e.json;if(r.buffers&&r.buffers.some(s=>Hw(e,s)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(r.images&&r.images.some(s=>qw(e,s)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(ae.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return Gw.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:r}=await this.writeJSON(t,{format:"GLB"}),s=new Uint32Array([1179937895,2,12]),n=JSON.stringify(e),a=ae.pad(ae.encodeText(n),32),i=ae.toView(new Uint32Array([a.byteLength,1313821514])),o=ae.concat([i,a]);s[s.length-1]+=o.byteLength;let c=Object.values(r)[0];if(!c||!c.byteLength)return ae.concat([ae.toView(s),o]);let l=ae.pad(c,0),u=ae.toView(new Uint32Array([l.byteLength,5130562])),f=ae.concat([u,l]);return s[s.length-1]+=f.byteLength,ae.concat([ae.toView(s),o,f])}async _readResourcesExternal(t,e){let r=t.json.images||[],s=t.json.buffers||[],n=[...r,...s].map(async a=>{let i=a.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&r.includes(a))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(n)}_readResourcesInternal(t){function e(r){if(r.uri){if(r.uri in t.resources){ae.assertView(t.resources[r.uri]);return}if(r.uri.match(/data:/)){let s=`__${Aw()}.${as.extension(r.uri)}`;t.resources[s]=ae.createBufferFromDataURI(r.uri),r.uri=s}}}(t.json.images||[]).forEach(r=>{if(r.bufferView===void 0&&r.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(r)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:r}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(s=>({...s}))),r&&(t.json.buffers=r.map(s=>({...s}))),t}_binaryToJSON(t){if(!Hu(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let r=20,s=e[0],n=ae.decodeText(ae.toView(t,r,s)),a=JSON.parse(n),i=r+s;if(t.byteLength<=i)return{json:a,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:a,resources:{}};let c=o[0],l=ae.toView(t,i+8,c);return{json:a,resources:{[tr]:l}}}};function Hw(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function qw(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function Hu(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var ff=class extends Vw{_fetchConfig;constructor(t=nc.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let r=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await r.arrayBuffer());case"text":return r.text()}}resolve(t,e){return nc.resolve(t,e)}dirname(t){return nc.dirname(t)}};function Ww(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var jr=class{constructor(e,r,s,n){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+r,s),this._littleEndian=n,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),r=this._dataView.getUint32(this._offset+4,this._littleEndian),s=e+2**32*r;return this._offset+=8,s}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let r=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,r}_skip(e){return this._offset+=e,this}_scan(e,r=0){let s=this._offset,n=0;for(;this._dataView.getUint8(this._offset)!==r&&n<e;)n++,this._offset++;return n<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+s,n)}};var GI=new Uint8Array([0]),st=[171,75,84,88,32,50,48,187,13,10,26,10];function hf(t){return new TextDecoder().decode(t)}function Na(t){let e=new Uint8Array(t.buffer,t.byteOffset,st.length);if(e[0]!==st[0]||e[1]!==st[1]||e[2]!==st[2]||e[3]!==st[3]||e[4]!==st[4]||e[5]!==st[5]||e[6]!==st[6]||e[7]!==st[7]||e[8]!==st[8]||e[9]!==st[9]||e[10]!==st[10]||e[11]!==st[11])throw new Error("Missing KTX 2.0 identifier.");let r=Ww(),s=17*Uint32Array.BYTES_PER_ELEMENT,n=new jr(t,st.length,s,!0);r.vkFormat=n._nextUint32(),r.typeSize=n._nextUint32(),r.pixelWidth=n._nextUint32(),r.pixelHeight=n._nextUint32(),r.pixelDepth=n._nextUint32(),r.layerCount=n._nextUint32(),r.faceCount=n._nextUint32(),r.levelCount=n._nextUint32(),r.supercompressionScheme=n._nextUint32();let a=n._nextUint32(),i=n._nextUint32(),o=n._nextUint32(),c=n._nextUint32(),l=n._nextUint64(),u=n._nextUint64(),f=Math.max(r.levelCount,1)*3*8,p=new jr(t,st.length+s,f,!0);for(let U=0,q=Math.max(r.levelCount,1);U<q;U++)r.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+p._nextUint64(),p._nextUint64()),uncompressedByteLength:p._nextUint64()});let y=new jr(t,a,i,!0);y._skip(4);let h=y._nextUint16(),d=y._nextUint16(),b=y._nextUint16(),g=y._nextUint16(),m=y._nextUint8(),w=y._nextUint8(),v=y._nextUint8(),x=y._nextUint8(),A=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],S=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],R={vendorId:h,descriptorType:d,versionNumber:b,colorModel:m,colorPrimaries:w,transferFunction:v,flags:x,texelBlockDimension:A,bytesPlane:S,samples:[]},C=(g/4-6)/4;for(let U=0;U<C;U++){let q={bitOffset:y._nextUint16(),bitLength:y._nextUint8(),channelType:y._nextUint8(),samplePosition:[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};q.channelType&64?(q.sampleLower=y._nextInt32(),q.sampleUpper=y._nextInt32()):(q.sampleLower=y._nextUint32(),q.sampleUpper=y._nextUint32()),R.samples[U]=q}r.dataFormatDescriptor.length=0,r.dataFormatDescriptor.push(R);let N=new jr(t,o,c,!0);for(;N._offset<c;){let U=N._nextUint32(),q=N._scan(U),re=hf(q);if(r.keyValue[re]=N._nextUint8Array(U-q.byteLength-1),re.match(/^ktx/i)){let ge=hf(r.keyValue[re]);r.keyValue[re]=ge.substring(0,ge.lastIndexOf("\0"))}let oe=U%4?4-U%4:0;N._skip(oe)}if(u<=0)return r;let B=new jr(t,l,u,!0),P=B._nextUint16(),F=B._nextUint16(),H=B._nextUint32(),$=B._nextUint32(),j=B._nextUint32(),D=B._nextUint32(),se=[];for(let U=0,q=Math.max(r.levelCount,1);U<q;U++)se.push({imageFlags:B._nextUint32(),rgbSliceByteOffset:B._nextUint32(),rgbSliceByteLength:B._nextUint32(),alphaSliceByteOffset:B._nextUint32(),alphaSliceByteLength:B._nextUint32()});let Y=l+B._offset,te=Y+H,W=te+$,be=W+j,ue=new Uint8Array(t.buffer,t.byteOffset+Y,H),le=new Uint8Array(t.buffer,t.byteOffset+te,$),Z=new Uint8Array(t.buffer,t.byteOffset+W,j),O=new Uint8Array(t.buffer,t.byteOffset+be,D);return r.globalData={endpointCount:P,selectorCount:F,imageDescs:se,endpointsData:ue,selectorsData:le,tablesData:Z,extendedData:O},r}var sr="EXT_mesh_gpu_instancing",Dt="EXT_mesh_features",it="EXT_meshopt_compression",ne="EXT_structural_metadata",Ca="EXT_texture_webp",Ba="EXT_texture_avif",Zw="KHR_accessor_float16",ev="KHR_accessor_float64",Le="KHR_draco_mesh_compression",Ut="KHR_lights_punctual",nr="KHR_materials_anisotropy",ar="KHR_materials_clearcoat",ir="KHR_materials_diffuse_transmission",or="KHR_materials_dispersion",cr="KHR_materials_emissive_strength",lr="KHR_materials_ior",dr="KHR_materials_iridescence",ur="KHR_materials_pbrSpecularGlossiness",fr="KHR_materials_sheen",hr="KHR_materials_specular",pr="KHR_materials_transmission",is="KHR_materials_unlit",br="KHR_materials_volume",dt="KHR_materials_variants",pf="KHR_mesh_primitive_restart",bf="KHR_mesh_quantization",gr="KHR_node_visibility",Oa="KHR_texture_basisu",mr="KHR_texture_transform",xt="KHR_xmp_json_ld",tv=class extends ce{static EXTENSION_NAME=Dt;init(){this.extensionName=Dt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},rv=class extends ce{static EXTENSION_NAME=Dt;init(){this.extensionName=Dt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Ie(this.graph,"textureInfo");return t.setMinFilter(Ie.MagFilter.NEAREST),t.setMagFilter(Ie.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},sv=class extends ce{static EXTENSION_NAME=Dt;init(){this.extensionName=Dt,this.propertyType="Features",this.parentTypes=[V.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new Ee([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},en=Dt,mc=class extends ke{extensionName=Dt;static EXTENSION_NAME=Dt;createFeatures(){return new sv(this.document.getGraph())}createFeatureID(){return new tv(this.document.getGraph())}createFeatureIDTexture(){return new rv(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,r)=>{(e.primitives||[]).forEach((s,n)=>{this._readPrimitive(t,r,s,n)})}),this}_readPrimitive(t,e,r,s){if(!r.extensions||!r.extensions[en])return;let n=this.createFeatures(),a=r.extensions[en];for(let i of a.featureIds){let o=nv(this.document,this,t,i);n.addFeatureID(o)}t.meshes[e].listPrimitives()[s].setExtension(en,n)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let r of this.document.getRoot().listMeshes()){let s=e[t.meshIndexMap.get(r)];r.listPrimitives().forEach((n,a)=>{let i=s.primitives[a];this._writePrimitive(t,n,i)})}return this}_writePrimitive(t,e,r){let s=e.getExtension(en);if(!s)return;let n={featureIds:[]};s.listFeatureIDs().forEach(a=>{n.featureIds.push(iv(this.document,t,a))}),r.extensions=r.extensions||{},r.extensions[en]=n}};function nv(t,e,r,s){let n=e.createFeatureID().setFeatureCount(s.featureCount);s.nullFeatureId!==void 0&&n.setNullFeatureID(s.nullFeatureId),s.label!==void 0&&n.setLabel(s.label),s.attribute!==void 0&&n.setAttribute(s.attribute);let a=s.texture;if(a!==void 0){let i=av(e,r,a);n.setTexture(i)}if(s.propertyTable!==void 0){let i=t.getRoot().getExtension(ne).listPropertyTables();n.setPropertyTable(i[s.propertyTable])}return n}function av(t,e,r){let s=t.createFeatureIDTexture(),{json:n}=e.jsonDoc;if(r.channels&&s.setChannels(r.channels),r.index!==void 0){let a=n.textures[r.index].source;s.setTexture(e.textures[a]),e.setTextureInfo(s.getTextureInfo(),r)}return s}function iv(t,e,r){let s=t.getRoot(),n={featureCount:r.getFeatureCount()};if(r.getNullFeatureID()!=null&&(n.nullFeatureId=r.getNullFeatureID()),r.getLabel()&&(n.label=r.getLabel()),r.getAttribute()!=null&&(n.attribute=r.getAttribute()),r.getTexture()){let a=r.getTexture(),i=a.getTexture(),o=a.getTextureInfo();n.texture=e.createTextureInfoDef(i,o);let c=a.getChannels();Re.eq(c,[0])||(n.texture.channels=c)}if(r.getPropertyTable()){let a=s.getExtension(ne),i=r.getPropertyTable();n.propertyTable=a.listPropertyTables().indexOf(i)}return n}var pc="INSTANCE_ATTRIBUTE",ov=class extends ce{static EXTENSION_NAME=sr;init(){this.extensionName=sr,this.propertyType="InstancedMesh",this.parentTypes=[V.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ue})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:pc})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},cv=class extends ke{static EXTENSION_NAME=sr;extensionName=sr;prewriteTypes=[V.ACCESSOR];createInstancedMesh(){return new ov(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let s=e.extensions[sr],n=this.createInstancedMesh();for(let a in s.attributes)n.setAttribute(a,t.accessors[s.attributes[a]]);t.nodes[r].setExtension(sr,n)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(pc);for(let e of this.properties)for(let r of e.listAttributes())t.addAccessorToUsageGroup(r,pc);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(r=>{let s=r.getExtension(sr);if(s){let n=t.nodeIndexMap.get(r),a=e.json.nodes[n],i={attributes:{}};s.listSemantics().forEach(o=>{let c=s.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),a.extensions=a.extensions||{},a.extensions[sr]=i}}),this}},lv=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function dv(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[it].fallback}var{BYTE:uv,SHORT:gf,FLOAT:fv}=ee.ComponentType,{encodeNormalizedInt:mf,decodeNormalizedInt:bc}=Re;function hv(t,e,r,s){let{filter:n,bits:a}=s,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(r!=="ATTRIBUTES")return i;if(n!=="NONE"){let o=t.getNormalized()?pv(t):new Float32Array(i.array);switch(n){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=fv,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,a);break;case"OCTAHEDRAL":i.byteStride=a>8?8:4,i.componentType=a>8?gf:uv,i.normalized=!0,o=t.getElementSize()===3?gv(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,a);break;case"QUATERNION":i.byteStride=8,i.componentType=gf,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,a);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>bc(c,t.getComponentType())),i.max=i.max.map(c=>bc(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>mf(c,i.componentType)),i.max=i.max.map(c=>mf(c,i.componentType)))}else i.byteStride%4&&(i.array=bv(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function pv(t){let e=t.getComponentType(),r=t.getArray(),s=new Float32Array(r.length);for(let n=0;n<r.length;n++)s[n]=bc(r[n],e);return s}function bv(t,e){let r=ae.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,s=t.length/e,n=new t.constructor(s*r);for(let a=0;a*e<t.length;a++)for(let i=0;i<e;i++)n[a*r+i]=t[a*e+i];return n}function gv(t){let e=new Float32Array(t.length*4/3);for(let r=0,s=t.length/3;r<s;r++)e[r*4]=t[r*3],e[r*4+1]=t[r*3+1],e[r*4+2]=t[r*3+2];return e}function mv(t,e){return e===er.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(r=>r instanceof Zs&&r.getMode()===Zs.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function yv(t,e){let r=e.getGraph().listParentEdges(t).filter(s=>!(s.getParent()instanceof uc));for(let s of r){let n=s.getName(),a=s.getAttributes().key||"",i=s.getParent().propertyType===V.PRIMITIVE_TARGET;if(n==="indices")return{filter:"NONE"};if(n==="attributes"){if(a==="POSITION")return{filter:"NONE"};if(a==="TEXCOORD_0")return{filter:"NONE"};if(a.startsWith("JOINTS_"))return{filter:"NONE"};if(a.startsWith("WEIGHTS_"))return{filter:"NONE"};if(a==="NORMAL"||a==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(n==="output"){let o=Of(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(n==="input")return{filter:"NONE"};if(n==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function Of(t){for(let e of t.listParents())if(e instanceof _a){for(let r of e.listParents())if(r instanceof dc)return r.getTargetPath()}return null}var yf={method:"quantize"},yc=class extends ke{extensionName=it;prereadTypes=[V.BUFFER,V.PRIMITIVE];prewriteTypes=[V.BUFFER,V.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=it;static EncoderMethod=lv;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=yf;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...yf,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${it}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${it}]: Missing WASM support.`)}return e===V.BUFFER?this._prereadBuffers(t):e===V.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((r,s)=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let n=r.extensions[it],a=n.byteOffset||0,i=n.byteLength||0,o=n.count,c=n.byteStride,l=new Uint8Array(o*c),u=e.json.buffers[n.buffer],f=u.uri?e.resources[u.uri]:e.resources[tr],p=ae.toView(f,a,i);this._decoder.decodeGltfBuffer(l,o,c,p,n.mode,n.filter),t.bufferViews[s]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(r=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let s=r.extensions[it],n=t.buffers[s.buffer],a=t.buffers[r.buffer],i=e.json.buffers[r.buffer];dv(i)&&this._decoderFallbackBufferMap.set(a,n)})}read(t){if(!this.isRequired())return this;for(let[e,r]of this._decoderFallbackBufferMap){for(let s of e.listParents())s instanceof ee&&s.swap(e,r);e.dispose()}return this}prewrite(t,e){return e===V.ACCESSOR?this._prewriteAccessors(t):e===V.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,r=this._encoder,s=this._encoderOptions,n=this.document.getGraph(),a=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(a),o=1,c=new Map,l=u=>{for(let f of n.listParents(u)){if(f.propertyType===V.ROOT)continue;let p=c.get(u);return p===void 0&&c.set(u,p=o++),p}return-1};this._encoderFallbackBuffer=a,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let u of this.document.getRoot().listAccessors()){if(Of(u)==="weights"||u.getSparse())continue;let f=t.getAccessorUsage(u),p=t.accessorUsageGroupedByParent.has(f)?l(u):null,y=mv(u,f),h=s.method==="filter"?yv(u,this.document):{filter:"NONE"},d=hv(u,r,y,h),{array:b,byteStride:g}=d,m=u.getBuffer();if(!m)throw new Error(`${it}: Missing buffer for accessor.`);let w=this.document.getRoot().listBuffers().indexOf(m),v=[f,p,y,h.filter,g,w].join(":"),x=this._encoderBufferViews[v],A=this._encoderBufferViewData[v],S=this._encoderBufferViewAccessors[v];(!x||!A)&&(S=this._encoderBufferViewAccessors[v]=[],A=this._encoderBufferViewData[v]=[],x=this._encoderBufferViews[v]={buffer:i,target:er.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===er.BufferViewUsage.ARRAY_BUFFER?g:void 0,extensions:{[it]:{buffer:w,byteOffset:0,byteLength:0,mode:y,filter:h.filter!=="NONE"?h.filter:void 0,byteStride:g,count:0}}});let T=t.createAccessorDef(u);T.componentType=d.componentType,T.normalized=d.normalized,T.byteOffset=x.byteLength,T.min&&d.min&&(T.min=d.min),T.max&&d.max&&(T.max=d.max),t.accessorIndexMap.set(u,e.accessors.length),e.accessors.push(T),S.push(T),A.push(new Uint8Array(b.buffer,b.byteOffset,b.byteLength)),x.byteLength+=b.byteLength,x.extensions.EXT_meshopt_compression.count+=u.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let r in this._encoderBufferViews){let s=this._encoderBufferViews[r],n=this._encoderBufferViewData[r],a=this.document.getRoot().listBuffers()[s.extensions[it].buffer],i=t.otherBufferViews.get(a)||[],{count:o,byteStride:c,mode:l}=s.extensions[it],u=ae.concat(n),f=e.encodeGltfBuffer(u,o,c,l),p=ae.pad(f);s.extensions[it].byteLength=f.byteLength,n.length=0,n.push(p),i.push(p),t.otherBufferViews.set(a,i)}}write(t){let e=0;for(let a in this._encoderBufferViews){let i=this._encoderBufferViews[a],o=this._encoderBufferViewData[a][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[a];for(let y of l)y.bufferView=c;let u=t.jsonDoc.json.bufferViews[c],f=u.byteOffset||0;Object.assign(u,i),u.byteOffset=e;let p=u.extensions[it];p.byteOffset=f,e+=ae.padNumber(i.byteLength)}let r=this._encoderFallbackBuffer,s=t.bufferIndexMap.get(r),n=t.jsonDoc.json.buffers[s];return n.byteLength=e,n.extensions={[it]:{fallback:!0}},r.dispose(),this}},wv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="StructuralMetadata",this.parentTypes=[V.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new Xe,propertyTextures:new Xe,propertyAttributes:new Xe})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},vv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Ue,enums:new Ue})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},xv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Ue})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},kv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},Mv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new Xe})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},Sv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},Ev=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Av=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Tv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Iv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Ie(this.graph,"textureInfo");return t.setMinFilter(Ie.MagFilter.NEAREST),t.setMagFilter(Ie.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},_v=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Rv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Nv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="NodeStructuralMetadata",this.parentTypes=[V.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},Cv=class extends ce{static EXTENSION_NAME=ne;init(){this.extensionName=ne,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[V.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new Xe,propertyAttributes:new Xe})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},Bv=class extends ke{extensionName=ne;static EXTENSION_NAME=ne;prewriteTypes=[V.BUFFER];prereadTypes=[V.SCENE];createStructuralMetadata(){return new wv(this.document.getGraph())}createSchema(){return new vv(this.document.getGraph())}createClass(){return new xv(this.document.getGraph())}createClassProperty(){return new kv(this.document.getGraph())}createEnum(){return new Mv(this.document.getGraph())}createEnumValue(){return new Sv(this.document.getGraph())}createPropertyTable(){return new Ev(this.document.getGraph())}createPropertyTableProperty(){return new Av(this.document.getGraph())}createPropertyTexture(){return new Tv(this.document.getGraph())}createPropertyTextureProperty(){return new Iv(this.document.getGraph())}createPropertyAttribute(){return new _v(this.document.getGraph())}createPropertyAttributeProperty(){return new Rv(this.document.getGraph())}createNodeStructuralMetadata(){return new Nv(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new Cv(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:r}=t.jsonDoc,s=r.extensions[ne],n=Ov(this,t,s);return e.setExtension(ne,n),(r.meshes||[]).forEach((a,i)=>{let o=t.meshes[i].listPrimitives();(a.primitives||[]).forEach((c,l)=>{let u=o[l];this._readPrimitive(n,u,c)})}),(r.nodes||[]).forEach((a,i)=>{this._readNode(t.nodes[i],a)}),this}_readPrimitive(t,e,r){if(!r.extensions||!r.extensions.EXT_structural_metadata)return;let s=this.createMeshPrimitiveStructuralMetadata(),n=r.extensions[ne],a=t.listPropertyTextures(),i=n.propertyTextures||[];for(let l of i){let u=a[l];s.addPropertyTexture(u)}let o=t.listPropertyAttributes(),c=n.propertyAttributes||[];for(let l of c){let u=o[l];s.addPropertyAttribute(u)}e.setExtension(ne,s)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let r=e.extensions[ne],s=this.createNodeStructuralMetadata().setClass(r.class).setProperties(r.properties);t.setExtension(ne,s)}write(t){let e=this.document.getRoot(),r=e.getExtension(ne);if(!r)return this;let s=t.jsonDoc.json,n=qv(t,r);s.extensions=s.extensions||{},s.extensions[ne]=n;let a=e.listMeshes(),i=s.meshes;if(i)for(let l of a){let u=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,p)=>{let y=u.primitives[p];this._writePrimitive(r,f,y)})}let o=e.listNodes(),c=s.nodes;if(c)for(let l of o){let u=t.nodeIndexMap.get(l);this._writeNode(l,c[u])}return this}_writePrimitive(t,e,r){let s=e.getExtension(ne);if(!s)return;let n=t.listPropertyTextures(),a=t.listPropertyAttributes(),i,o,c=s.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let p=n.indexOf(f);if(p>=0)i.push(p);else throw new Error(`${ne}: Invalid property texture in mesh primitive`)}}let l=s.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let p=a.indexOf(f);if(p>=0)o.push(p);else throw new Error(`${ne}: Invalid property attribute in mesh primitive`)}}let u={propertyTextures:i,propertyAttributes:o};r.extensions=r.extensions||{},r.extensions[ne]=u}_writeNode(t,e){let r=t.getExtension("EXT_structural_metadata");r&&(e.extensions=e.extensions||{},e.extensions[ne]={class:r.getClass(),properties:r.getProperties()})}prewrite(t,e){return e===V.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,r=e.getRoot().getExtension(ne);t.jsonDoc.json.bufferViews||=[];for(let s of r.listPropertyTables())for(let n of s.listPropertyValues()){let a=nx(e,t);a.push(n.getValues());let i=n.getArrayOffsets();i&&a.push(i);let o=n.getStringOffsets();o&&a.push(o)}}};function Ov(t,e,r){let s=t.createStructuralMetadata();if(r.schema!==void 0){let o=Pv(t,r.schema);s.setSchema(o)}else if(r.schemaUri){let o=r.schemaUri;s.setSchemaUri(o)}let n=r.propertyTextures||[];for(let o of n){let c=Dv(t,e,o);s.addPropertyTexture(c)}let a=r.propertyTables||[];for(let o of a){let c=Gv(t,e,o);s.addPropertyTable(c)}let i=r.propertyAttributes||[];for(let o of i){let c=Vv(t,o);s.addPropertyAttribute(c)}return s}function Pv(t,e){let r=t.createSchema().setId(e.id);e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.version!==void 0&&r.setVersion(e.version);let s=e.classes||{};for(let a of Object.keys(s)){let i=s[a];r.setClass(a,Fv(t,i))}let n=e.enums||{};for(let a of Object.keys(n))r.setEnum(a,jv(t,n[a]));return r}function Fv(t,e){let r=t.createClass();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description);let s=e.properties||{};for(let n of Object.keys(s)){let a=Lv(t,s[n]);r.setProperty(n,a)}return r}function Lv(t,e){let r=t.createClassProperty().setType(e.type);return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.componentType!==void 0&&r.setComponentType(e.componentType),e.enumType!==void 0&&r.setEnumType(e.enumType),e.array!==void 0&&r.setArray(e.array),e.count!==void 0&&r.setCount(e.count),e.normalized!==void 0&&r.setNormalized(e.normalized),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),e.required!==void 0&&r.setRequired(e.required),e.noData!==void 0&&r.setNoData(e.noData),e.default!==void 0&&r.setDefault(e.default),r}function jv(t,e){let r=t.createEnum();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.valueType!==void 0&&r.setValueType(e.valueType);let s=e.values||{};for(let n of s)r.addEnumValue(Uv(t,n));return r}function Uv(t,e){let r=t.createEnumValue();return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.value!==void 0&&r.setValue(e.value),r}function Dv(t,e,r){let s=t.createPropertyTexture();s.setClass(r.class),r.name!==void 0&&s.setName(r.name);let n=r.properties||{};for(let a of Object.keys(n)){let i=zv(t,e,n[a]);s.setProperty(a,i)}return s}function zv(t,e,r){let s=t.createPropertyTextureProperty(),n=e.jsonDoc.json.textures||[];r.channels&&s.setChannels(r.channels);let a=n[r.index].source;if(a!==void 0){let i=e.textures[a];s.setTexture(i);let o=s.getTextureInfo();o&&e.setTextureInfo(o,r)}return r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function Gv(t,e,r){let s=t.createPropertyTable().setClass(r.class).setCount(r.count);r.name!==void 0&&s.setName(r.name);let n=r.properties||{};for(let a of Object.keys(n)){let i=Kv(t,e,n[a]);s.setProperty(a,i)}return s}function Kv(t,e,r){let s=t.createPropertyTableProperty(),n=fc(e,r.values);if(s.setValues(n),r.arrayOffsets!==void 0){let a=fc(e,r.arrayOffsets);s.setArrayOffsets(a)}if(r.stringOffsets!==void 0){let a=fc(e,r.stringOffsets);s.setStringOffsets(a)}return r.arrayOffsetType!==void 0&&s.setArrayOffsetType(r.arrayOffsetType),r.stringOffsetType!==void 0&&s.setStringOffsetType(r.stringOffsetType),r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function Vv(t,e){let r=t.createPropertyAttribute();r.setClass(e.class),e.name!==void 0&&r.setName(e.name);let s=e.properties||{};for(let n of Object.keys(s)){let a=Hv(t,s[n]);r.setProperty(n,a)}return r}function Hv(t,e){let r=t.createPropertyAttributeProperty();return r.setAttribute(e.attribute),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),r}function qv(t,e){let r={},s=e.getSchema();s&&(r.schema=Wv(s));let n=e.getSchemaUri();n&&(r.schemaUri=n);let a=e.listPropertyTables();if(a.length>0){let c=[];for(let l of a){let u=Qv(t,l);c.push(u)}r.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let u=rx(t,l);c.push(u)}r.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let u=ex(l);c.push(u)}r.propertyAttributes=c}return r}function Wv(t){let e={id:t.getId()},r=t.listClassKeys();if(r.length>0){e.classes={};for(let n of r){let a=Xv(t.getClass(n));e.classes[n]=a}}let s=t.listEnumKeys();if(s.length>0){e.enums={};for(let n of s){let a=Yv(t.getEnum(n));e.enums[n]=a}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function Xv(t){let e={},r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let n=t.getProperty(s);e.properties[s]=$v(n)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function $v(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function Yv(t){let e={values:t.listValues().map(Jv)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function Jv(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function Qv(t,e){let r={class:e.getClass(),count:e.getCount()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let n of s){let a=Zv(t,e.getProperty(n));r.properties[n]=a}}return r}function Zv(t,e){let r=e.getValues(),s={values:t.otherBufferViewsIndexMap.get(r)};if(e.getArrayOffsets()){let n=e.getArrayOffsets();s.arrayOffsets=t.otherBufferViewsIndexMap.get(n)}if(e.getStringOffsets()){let n=e.getStringOffsets();s.stringOffsets=t.otherBufferViewsIndexMap.get(n)}return e.getArrayOffsetType()!=null&&(s.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(s.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(s.offset=e.getOffset()),e.getScale()!=null&&(s.scale=e.getScale()),e.getMax()!=null&&(s.max=e.getMax()),e.getMin()!=null&&(s.min=e.getMin()),s}function ex(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let n=tx(t.getProperty(s));e.properties[s]=n}}return e}function tx(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function rx(t,e){let r={class:e.getClass()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let n of s){let a=sx(t,e.getProperty(n));r.properties[n]=a}}return r}function sx(t,e){let r=e.getTexture(),s=e.getTextureInfo(),n=e.getChannels(),a=t.createTextureInfoDef(r,s);return Re.eq(n,[0])||(a.channels=n),e.getOffset()!=null&&(a.offset=e.getOffset()),e.getScale()!=null&&(a.scale=e.getScale()),e.getMax()!=null&&(a.max=e.getMax()),e.getMin()!=null&&(a.min=e.getMin()),a}function fc(t,e){let r=t.jsonDoc,s=r.json.buffers||[],n=(r.json.bufferViews||[])[e],a=s[n.buffer],i=a.uri?r.resources[a.uri]:r.resources[tr],o=n.byteOffset||0,c=n.byteLength;return i.slice(o,o+c)}function nx(t,e){let r=t.getRoot().listBuffers()[0],s=e.otherBufferViews.get(r);return s||(s=[],e.otherBufferViews.set(r,s)),s}var ax=class{match(t){return t.length>=12&&ae.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),r=wf(e,0);if(!r)return null;let s=r.end;for(;r=wf(e,s);)if(r.type==="meta")s=r.start+4;else if(r.type==="iprp"||r.type==="ipco")s=r.start;else{if(r.type==="ispe")return[e.getUint32(r.start+4),e.getUint32(r.start+8)];if(r.type==="mdat")break;s=r.end}return null}getChannels(t){return 4}},ix=class extends ke{extensionName=Ba;prereadTypes=[V.TEXTURE];static EXTENSION_NAME=Ba;static register(){At.registerFormat("image/avif",new ax)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Ba].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/avif"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(n=>{n.source===s&&(n.extensions=n.extensions||{},n.extensions[Ba]={source:n.source},delete n.source)})}}),this}};function wf(t,e){if(t.byteLength<4+e)return null;let r=t.getUint32(e);return t.byteLength<r+e||r<8?null:{type:ae.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+r}}var ox=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=ae.decodeText(t.slice(0,4)),r=ae.decodeText(t.slice(8,12));if(e!=="RIFF"||r!=="WEBP")return null;let s=new DataView(t.buffer,t.byteOffset),n=12;for(;n<s.byteLength;){let a=ae.decodeText(new Uint8Array([s.getUint8(n),s.getUint8(n+1),s.getUint8(n+2),s.getUint8(n+3)])),i=s.getUint32(n+4,!0);if(a==="VP8 ")return[s.getInt16(n+14,!0)&16383,s.getInt16(n+16,!0)&16383];if(a==="VP8L"){let o=s.getUint8(n+9),c=s.getUint8(n+10),l=s.getUint8(n+11),u=s.getUint8(n+12);return[1+((c&63)<<8|o),1+((u&15)<<10|l<<2|(c&192)>>6)]}n+=8+i+i%2}return null}getChannels(t){return 4}},cx=class extends ke{extensionName=Ca;prereadTypes=[V.TEXTURE];static EXTENSION_NAME=Ca;static register(){At.registerFormat("image/webp",new ox)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Ca].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/webp"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(n=>{n.source===s&&(n.extensions=n.extensions||{},n.extensions[Ca]={source:n.source},delete n.source)})}}),this}},vf=Zw,lx=class extends ke{extensionName=vf;static EXTENSION_NAME=vf;read(t){return this}write(t){return this}},xf=ev,dx=class extends ke{extensionName=xf;static EXTENSION_NAME=xf;read(t){return this}write(t){return this}},Ge,Pf,Ff;function ux(t,e){let r=new Ge.DecoderBuffer;try{if(r.Init(e,e.length),t.GetEncodedGeometryType(r)!==Ge.TRIANGULAR_MESH)throw new Error(`[${Le}] Unknown geometry type.`);let s=new Ge.Mesh;if(!t.DecodeBufferToMesh(r,s).ok()||s.ptr===0)throw new Error(`[${Le}] Decoding failure.`);return s}finally{Ge.destroy(r)}}function fx(t,e){let r=e.num_faces()*3,s,n;if(e.num_points()<=65534){let a=r*Uint16Array.BYTES_PER_ELEMENT;s=Ge._malloc(a),t.GetTrianglesUInt16Array(e,a,s),n=new Uint16Array(Ge.HEAPU16.buffer,s,r).slice()}else{let a=r*Uint32Array.BYTES_PER_ELEMENT;s=Ge._malloc(a),t.GetTrianglesUInt32Array(e,a,s),n=new Uint32Array(Ge.HEAPU32.buffer,s,r).slice()}return Ge._free(s),n}function hx(t,e,r,s){let n=Ff[s.componentType],a=Pf[s.componentType],i=r.num_components(),o=e.num_points()*i,c=o*a.BYTES_PER_ELEMENT,l=Ge._malloc(c);t.GetAttributeDataArrayForAllPoints(e,r,n,c,l);let u=new a(Ge.HEAPF32.buffer,l,o).slice();return Ge._free(l),u}function px(t){Ge=t,Pf={[ee.ComponentType.FLOAT]:Float32Array,[ee.ComponentType.UNSIGNED_INT]:Uint32Array,[ee.ComponentType.UNSIGNED_SHORT]:Uint16Array,[ee.ComponentType.UNSIGNED_BYTE]:Uint8Array,[ee.ComponentType.SHORT]:Int16Array,[ee.ComponentType.BYTE]:Int8Array},Ff={[ee.ComponentType.FLOAT]:Ge.DT_FLOAT32,[ee.ComponentType.UNSIGNED_INT]:Ge.DT_UINT32,[ee.ComponentType.UNSIGNED_SHORT]:Ge.DT_UINT16,[ee.ComponentType.UNSIGNED_BYTE]:Ge.DT_UINT8,[ee.ComponentType.SHORT]:Ge.DT_INT16,[ee.ComponentType.BYTE]:Ge.DT_INT8}}var ht,bx=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),Lf={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},kf={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:Lf,quantizationVolume:"mesh"};function gx(t){ht=t}function mx(t,e=kf){let r={...kf,...e};r.quantizationBits={...Lf,...e.quantizationBits};let s=new ht.MeshBuilder,n=new ht.Mesh,a=new ht.ExpertEncoder(n),i={},o=new ht.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let d of t.listSemantics()){let b=t.getAttribute(d);if(b.getSparse()){l=!0;continue}let g=yx(d),m=wx(s,b.getComponentType(),n,ht[g],b.getCount(),b.getElementSize(),b.getArray());if(m===-1)throw new Error(`Error compressing "${d}" attribute.`);if(i[d]=m,r.quantizationVolume==="mesh"||d!=="POSITION")a.SetAttributeQuantization(m,r.quantizationBits[g]);else if(typeof r.quantizationVolume=="object"){let{quantizationVolume:w}=r,v=Math.max(w.max[0]-w.min[0],w.max[1]-w.min[1],w.max[2]-w.min[2]);a.SetAttributeExplicitQuantization(m,r.quantizationBits[g],b.getElementSize(),w.min,v)}else throw new Error("Invalid quantization volume state.")}let u=t.getIndices();if(!u)throw new gc("Primitive must have indices.");s.AddFacesToMesh(n,u.getCount()/3,u.getArray()),a.SetSpeedOptions(r.encodeSpeed,r.decodeSpeed),a.SetTrackEncodedProperties(!0),r.method===0||c||l?a.SetEncodingMethod(ht.MESH_SEQUENTIAL_ENCODING):a.SetEncodingMethod(ht.MESH_EDGEBREAKER_ENCODING);let f=a.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new gc("Error applying Draco compression.");let p=new Uint8Array(f);for(let d=0;d<f;++d)p[d]=o.GetValue(d);let y=a.GetNumberOfEncodedPoints(),h=a.GetNumberOfEncodedFaces()*3;return ht.destroy(o),ht.destroy(n),ht.destroy(s),ht.destroy(a),{numVertices:y,numIndices:h,data:p,attributeIDs:i}}function yx(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function wx(t,e,r,s,n,a,i){switch(e){case ee.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(r,s,n,a,i);case ee.ComponentType.BYTE:return t.AddInt8Attribute(r,s,n,a,i);case ee.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(r,s,n,a,i);case ee.ComponentType.SHORT:return t.AddInt16Attribute(r,s,n,a,i);case ee.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(r,s,n,a,i);case ee.ComponentType.FLOAT:return t.AddFloatAttribute(r,s,n,a,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var gc=class extends Error{},vx=class extends ke{extensionName=Le;prereadTypes=[V.PRIMITIVE];prewriteTypes=[V.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Le;static EncoderMethod=bx;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,px(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,gx(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Le}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),r=t.jsonDoc,s=new Map;try{let n=r.json.meshes||[];for(let a of n)for(let i of a.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Le],[c,l]=s.get(o.bufferView)||[];if(!l||!c){let u=r.json.bufferViews[o.bufferView],f=r.json.buffers[u.buffer],p=f.uri?r.resources[f.uri]:r.resources[tr],y=u.byteOffset||0,h=u.byteLength,d=ae.toView(p,y,h);c=new this._decoderModule.Decoder,l=ux(c,d),s.set(o.bufferView,[c,l]),e.debug(`[${Le}] Decompressed ${d.byteLength} bytes.`)}for(let u in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[u]],p=c.GetAttributeByUniqueId(l,o.attributes[u]),y=hx(c,l,p,f);t.accessors[i.attributes[u]].setArray(y)}i.indices!==void 0&&t.accessors[i.indices].setArray(fx(c,l))}}finally{for(let[n,a]of Array.from(s.values()))this._decoderModule.destroy(n),this._decoderModule.destroy(a)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Le}] Please install extension dependency, "draco3d.encoder".`);let r=this.document.getLogger();r.debug(`[${Le}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let s=xx(this.document),n=new Map,a="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?r.warn(`[${Le}]: quantizationVolume=scene requires exactly 1 scene.`):a=Xu(this.document.getRoot().listScenes().pop()));for(let i of Array.from(s.keys())){let o=s.get(i);if(!o)throw new Error("Unexpected primitive.");if(n.has(o)){n.set(o,n.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,u;try{u=mx(i,{...this._encoderOptions,quantizationVolume:a})}catch(y){if(y instanceof gc){r.warn(`[${Le}]: ${y.message} Skipping primitive compression.`);continue}throw y}n.set(o,u);let f=t.createAccessorDef(c);f.count=u.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),u.numVertices>65534&&ee.getComponentSize(f.componentType)<=2?f.componentType=ee.ComponentType.UNSIGNED_INT:u.numVertices>254&&ee.getComponentSize(f.componentType)<=1&&(f.componentType=ee.ComponentType.UNSIGNED_SHORT);for(let y of i.listSemantics()){let h=i.getAttribute(y);if(u.attributeIDs[y]===void 0)continue;let d=t.createAccessorDef(h);d.count=u.numVertices,t.accessorIndexMap.set(h,l.length),l.push(d)}let p=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(p)||t.otherBufferViews.set(p,[]),t.otherBufferViews.get(p).push(u.data)}return r.debug(`[${Le}] Compressed ${s.size} primitives.`),t.extensionData[Le]={primitiveHashMap:s,primitiveEncodingMap:n},this}write(t){let e=t.extensionData[Le];for(let r of this.document.getRoot().listMeshes()){let s=t.jsonDoc.json.meshes[t.meshIndexMap.get(r)];for(let n=0;n<r.listPrimitives().length;n++){let a=r.listPrimitives()[n],i=s.primitives[n],o=e.primitiveHashMap.get(a);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Le]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let r=t.jsonDoc.json;r.extensionsUsed=(r.extensionsUsed||[]).filter(s=>s!==Le),r.extensionsRequired=(r.extensionsRequired||[]).filter(s=>s!==Le)}return this}};function xx(t){let e=t.getLogger(),r=new Set,s=new Set,n=0,a=0;for(let f of t.getRoot().listMeshes())for(let p of f.listPrimitives())p.getIndices()?p.getMode()!==Zs.Mode.TRIANGLES?(s.add(p),a++):r.add(p):(s.add(p),n++);n>0&&e.warn(`[${Le}] Skipping Draco compression of ${n} non-indexed primitives.`),a>0&&e.warn(`[${Le}] Skipping Draco compression of ${a} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,u=new Map;for(let f of Array.from(r)){let p=Mf(f,o);if(l.has(p)){u.set(f,p);continue}if(c.has(f.getIndices())){let y=f.getIndices(),h=y.clone();o.set(h,t.getRoot().listAccessors().length-1),f.swap(y,h)}for(let y of f.listAttributes())if(c.has(y)){let h=y.clone();o.set(h,t.getRoot().listAccessors().length-1),f.swap(y,h)}p=Mf(f,o),l.add(p),u.set(f,p),c.set(f.getIndices(),p);for(let y of f.listAttributes())c.set(y,p)}for(let f of Array.from(c.keys())){let p=new Set(f.listParents().map(y=>y.propertyType));if(p.size!==2||!p.has(V.PRIMITIVE)||!p.has(V.ROOT))throw new Error(`[${Le}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(r)){let p=u.get(f),y=f.getIndices();if(c.get(y)!==p||f.listAttributes().some(h=>c.get(h)!==p))throw new Error(`[${Le}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(s)){let p=f.getIndices();if(c.has(p)||f.listAttributes().some(y=>c.has(y)))throw new Error(`[${Le}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return u}function Mf(t,e){let r=[],s=t.getIndices();r.push(e.get(s));for(let n of t.listAttributes())r.push(e.get(n));return r.sort().join("|")}var Sf=class jf extends ce{static EXTENSION_NAME=Ut;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Ut,this.propertyType="Light",this.parentTypes=[V.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:jf.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},kx=class extends ke{extensionName=Ut;static EXTENSION_NAME=Ut;createLight(t=""){return new Sf(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let r=(e.json.extensions.KHR_lights_punctual.lights||[]).map(s=>{let n=this.createLight().setName(s.name||"").setType(s.type);return s.extras&&n.setExtras(s.extras),s.color!==void 0&&n.setColor(s.color),s.intensity!==void 0&&n.setIntensity(s.intensity),s.range!==void 0&&n.setRange(s.range),s.spot?.innerConeAngle!==void 0&&n.setInnerConeAngle(s.spot.innerConeAngle),s.spot?.outerConeAngle!==void 0&&n.setOuterConeAngle(s.spot.outerConeAngle),n});return e.json.nodes.forEach((s,n)=>{if(!s.extensions||!s.extensions.KHR_lights_punctual)return;let a=s.extensions[Ut];t.nodes[n].setExtension(Ut,r[a.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let r=[],s=new Map;for(let n of this.properties){let a=n,i=t.createPropertyDef(n);i.type=a.getType(),Re.eq(a.getColor(),[1,1,1])||(i.color=a.getColor()),a.getIntensity()!==1&&(i.intensity=a.getIntensity()),a.getRange()!=null&&(i.range=a.getRange()),a.getName()&&(i.name=a.getName()),a.getType()===Sf.Type.SPOT&&(i.spot={innerConeAngle:a.getInnerConeAngle(),outerConeAngle:a.getOuterConeAngle()}),r.push(i),s.set(a,r.length-1)}return this.document.getRoot().listNodes().forEach(n=>{let a=n.getExtension(Ut);if(a){let i=t.nodeIndexMap.get(n),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Ut]={light:s.get(a)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Ut]={lights:r},this}},{R:Mx,G:Sx,B:Ex}=vt,Ax=class extends ce{static EXTENSION_NAME=nr;init(){this.extensionName=nr,this.propertyType="Anisotropy",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Ie(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:Mx|Sx|Ex})}},Tx=class extends ke{static EXTENSION_NAME=nr;extensionName=nr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createAnisotropy(){return new Ax(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[a].setExtension(nr,i);let o=n.extensions[nr];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[s[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(nr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[nr]=i,s.getAnisotropyStrength()>0&&(i.anisotropyStrength=s.getAnisotropyStrength()),s.getAnisotropyRotation()!==0&&(i.anisotropyRotation=s.getAnisotropyRotation()),s.getAnisotropyTexture()){let o=s.getAnisotropyTexture(),c=s.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Ef,G:Af,B:Ix}=vt,_x=class extends ce{static EXTENSION_NAME=ar;init(){this.extensionName=ar,this.propertyType="Clearcoat",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Ie(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Ie(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Ie(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:Ef})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:Af})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:Ef|Af|Ix})}},Rx=class extends ke{static EXTENSION_NAME=ar;extensionName=ar;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createClearcoat(){return new _x(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[a].setExtension(ar,i);let o=n.extensions[ar];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[s[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[s[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[s[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(ar);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[ar]=i,i.clearcoatFactor=s.getClearcoatFactor(),i.clearcoatRoughnessFactor=s.getClearcoatRoughnessFactor(),s.getClearcoatTexture()){let o=s.getClearcoatTexture(),c=s.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatRoughnessTexture()){let o=s.getClearcoatRoughnessTexture(),c=s.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatNormalTexture()){let o=s.getClearcoatNormalTexture(),c=s.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),s.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=s.getClearcoatNormalScale())}}}),this}},{R:Nx,G:Cx,B:Bx,A:Ox}=vt,Px=class extends ce{static EXTENSION_NAME=ir;init(){this.extensionName=ir,this.propertyType="DiffuseTransmission",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Ie(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Ie(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:Ox})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:Nx|Cx|Bx})}},Fx=class extends ke{extensionName=ir;static EXTENSION_NAME=ir;createDiffuseTransmission(){return new Px(this.document.getGraph())}read(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[a].setExtension(ir,i);let o=n.extensions[ir];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listMaterials()){let s=r.getExtension(ir);if(!s)continue;let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[ir]=i,i.diffuseTransmissionFactor=s.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=s.getDiffuseTransmissionColorFactor(),s.getDiffuseTransmissionTexture()){let o=s.getDiffuseTransmissionTexture(),c=s.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(s.getDiffuseTransmissionColorTexture()){let o=s.getDiffuseTransmissionColorTexture(),c=s.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},Lx=class extends ce{static EXTENSION_NAME=or;init(){this.extensionName=or,this.propertyType="Dispersion",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},jx=class extends ke{static EXTENSION_NAME=or;extensionName=or;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createDispersion(){return new Lx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let s=this.createDispersion();t.materials[r].setExtension(or,s);let n=e.extensions[or];n.extras&&s.setExtras(n.extras),n.dispersion!==void 0&&s.setDispersion(n.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(or);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);a.extensions=a.extensions||{},a.extensions[or]=i,i.dispersion=s.getDispersion()}}),this}},Ux=class extends ce{static EXTENSION_NAME=cr;init(){this.extensionName=cr,this.propertyType="EmissiveStrength",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},Dx=class extends ke{static EXTENSION_NAME=cr;extensionName=cr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createEmissiveStrength(){return new Ux(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let s=this.createEmissiveStrength();t.materials[r].setExtension(cr,s);let n=e.extensions[cr];n.extras&&s.setExtras(n.extras),n.emissiveStrength!==void 0&&s.setEmissiveStrength(n.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(cr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);a.extensions=a.extensions||{},a.extensions[cr]=i,i.emissiveStrength=s.getEmissiveStrength()}}),this}},zx=class extends ce{static EXTENSION_NAME=lr;init(){this.extensionName=lr,this.propertyType="IOR",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},Gx=class extends ke{static EXTENSION_NAME=lr;extensionName=lr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createIOR(){return new zx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let s=this.createIOR();t.materials[r].setExtension(lr,s);let n=e.extensions[lr];n.extras&&s.setExtras(n.extras),n.ior!==void 0&&s.setIOR(n.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(lr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);a.extensions=a.extensions||{},a.extensions[lr]=i,i.ior=s.getIOR()}}),this}},{R:Kx,G:Vx}=vt,Hx=class extends ce{static EXTENSION_NAME=dr;init(){this.extensionName=dr,this.propertyType="Iridescence",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Ie(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Ie(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:Kx})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:Vx})}},qx=class extends ke{static EXTENSION_NAME=dr;extensionName=dr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createIridescence(){return new Hx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[a].setExtension(dr,i);let o=n.extensions[dr];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[s[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[s[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(dr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[dr]=i,s.getIridescenceFactor()>0&&(i.iridescenceFactor=s.getIridescenceFactor()),s.getIridescenceIOR()!==1.3&&(i.iridescenceIor=s.getIridescenceIOR()),s.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=s.getIridescenceThicknessMinimum()),s.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=s.getIridescenceThicknessMaximum()),s.getIridescenceTexture()){let o=s.getIridescenceTexture(),c=s.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(s.getIridescenceThicknessTexture()){let o=s.getIridescenceThicknessTexture(),c=s.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Tf,G:If,B:_f,A:Rf}=vt,Wx=class extends ce{static EXTENSION_NAME=ur;init(){this.extensionName=ur,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Ie(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Ie(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:Tf|If|_f|Rf,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:Tf|If|_f|Rf})}},Xx=class extends ke{static EXTENSION_NAME=ur;extensionName=ur;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createPBRSpecularGlossiness(){return new Wx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[a].setExtension(ur,i);let o=n.extensions[ur];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[s[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[s[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(ur);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[ur]=i,i.diffuseFactor=s.getDiffuseFactor(),i.specularFactor=s.getSpecularFactor(),i.glossinessFactor=s.getGlossinessFactor(),s.getDiffuseTexture()){let o=s.getDiffuseTexture(),c=s.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularGlossinessTexture()){let o=s.getSpecularGlossinessTexture(),c=s.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:$x,G:Yx,B:Jx,A:Qx}=vt,Zx=class extends ce{static EXTENSION_NAME=fr;init(){this.extensionName=fr,this.propertyType="Sheen",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Ie(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Ie(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:$x|Yx|Jx,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:Qx})}},e1=class extends ke{static EXTENSION_NAME=fr;extensionName=fr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createSheen(){return new Zx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[a].setExtension(fr,i);let o=n.extensions[fr];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[s[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[s[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(fr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[fr]=i,i.sheenColorFactor=s.getSheenColorFactor(),i.sheenRoughnessFactor=s.getSheenRoughnessFactor(),s.getSheenColorTexture()){let o=s.getSheenColorTexture(),c=s.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(s.getSheenRoughnessTexture()){let o=s.getSheenRoughnessTexture(),c=s.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:t1,G:r1,B:s1,A:n1}=vt,a1=class extends ce{static EXTENSION_NAME=hr;init(){this.extensionName=hr,this.propertyType="Specular",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Ie(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Ie(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:n1})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:t1|r1|s1,isColor:!0})}},i1=class extends ke{static EXTENSION_NAME=hr;extensionName=hr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createSpecular(){return new a1(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[a].setExtension(hr,i);let o=n.extensions[hr];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[s[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[s[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(hr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[hr]=i,s.getSpecularFactor()!==1&&(i.specularFactor=s.getSpecularFactor()),Re.eq(s.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=s.getSpecularColorFactor()),s.getSpecularTexture()){let o=s.getSpecularTexture(),c=s.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularColorTexture()){let o=s.getSpecularColorTexture(),c=s.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:o1}=vt,c1=class extends ce{static EXTENSION_NAME=pr;init(){this.extensionName=pr,this.propertyType="Transmission",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Ie(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:o1})}},l1=class extends ke{static EXTENSION_NAME=pr;extensionName=pr;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createTransmission(){return new c1(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[a].setExtension(pr,i);let o=n.extensions[pr];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[s[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(pr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[pr]=i,i.transmissionFactor=s.getTransmissionFactor(),s.getTransmissionTexture()){let o=s.getTransmissionTexture(),c=s.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},d1=class extends ce{static EXTENSION_NAME=is;init(){this.extensionName=is,this.propertyType="Unlit",this.parentTypes=[V.MATERIAL]}},u1=class extends ke{static EXTENSION_NAME=is;extensionName=is;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createUnlit(){return new d1(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[r].setExtension(is,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{if(r.getExtension("KHR_materials_unlit")){let s=t.materialIndexMap.get(r),n=e.json.materials[s];n.extensions=n.extensions||{},n.extensions[is]={}}}),this}},f1=class extends ce{static EXTENSION_NAME=dt;init(){this.extensionName=dt,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new Ee})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},h1=class extends ce{static EXTENSION_NAME=dt;init(){this.extensionName=dt,this.propertyType="MappingList",this.parentTypes=[V.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new Ee})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},Nf=class extends ce{static EXTENSION_NAME=dt;init(){this.extensionName=dt,this.propertyType="Variant",this.parentTypes=["MappingList"]}},p1=class extends ke{extensionName=dt;static EXTENSION_NAME=dt;createMappingList(){return new h1(this.document.getGraph())}createVariant(t=""){return new Nf(this.document.getGraph(),t)}createMapping(){return new f1(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof Nf)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let r=(e.json.extensions.KHR_materials_variants.variants||[]).map(s=>this.createVariant().setName(s.name||""));return(e.json.meshes||[]).forEach((s,n)=>{let a=t.meshes[n];(s.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[dt];for(let u of l.mappings){let f=this.createMapping();u.material!==void 0&&f.setMaterial(t.materials[u.material]);for(let p of u.variants||[])f.addVariant(r[p]);c.addMapping(f)}a.listPrimitives()[o].setExtension(dt,c)})}),this}write(t){let e=t.jsonDoc,r=this.listVariants();if(!r.length)return this;let s=[],n=new Map;for(let a of r)n.set(a,s.length),s.push(t.createPropertyDef(a));for(let a of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(a);a.listPrimitives().forEach((o,c)=>{let l=o.getExtension(dt);if(!l)return;let u=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(p=>{let y=t.createPropertyDef(p),h=p.getMaterial();return h&&(y.material=t.materialIndexMap.get(h)),y.variants=p.listVariants().map(d=>n.get(d)),y});u.extensions=u.extensions||{},u.extensions[dt]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[dt]={variants:s},this}},{G:b1}=vt,g1=class extends ce{static EXTENSION_NAME=br;init(){this.extensionName=br,this.propertyType="Volume",this.parentTypes=[V.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Ie(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:b1})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},m1=class extends ke{static EXTENSION_NAME=br;extensionName=br;prereadTypes=[V.MESH];prewriteTypes=[V.MESH];createVolume(){return new g1(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[a].setExtension(br,i);let o=n.extensions[br];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[s[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(br);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[br]=i,s.getThicknessFactor()>0&&(i.thicknessFactor=s.getThicknessFactor()),Number.isFinite(s.getAttenuationDistance())&&(i.attenuationDistance=s.getAttenuationDistance()),Re.eq(s.getAttenuationColor(),[1,1,1])||(i.attenuationColor=s.getAttenuationColor()),s.getThicknessTexture()){let o=s.getThicknessTexture(),c=s.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},y1=class extends ke{extensionName=pf;static EXTENSION_NAME=pf;read(t){return this}write(t){return this}},wc=class extends ke{extensionName=bf;static EXTENSION_NAME=bf;read(t){return this}write(t){return this}},w1=class extends ce{static EXTENSION_NAME=gr;init(){this.extensionName=gr,this.propertyType="Visibility",this.parentTypes=[V.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},v1=class extends ke{static EXTENSION_NAME=gr;extensionName=gr;createVisibility(){return new w1(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let s=this.createVisibility();t.nodes[r].setExtension(gr,s);let n=e.extensions[gr];n.visible!==void 0&&s.setVisible(n.visible)}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listNodes()){let s=r.getExtension(gr);if(!s)continue;let n=t.nodeIndexMap.get(r),a=e.json.nodes[n];a.extensions=a.extensions||{},a.extensions[gr]={visible:s.getVisible()}}return this}};function x1(t){return t.vkFormat>0&&t.vkFormat<=123}function Cf(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var k1=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Na(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Na(t),r=e.dataFormatDescriptor[0];if(x1(e))return r.samples.length;if(Cf(e))switch(r.colorModel){case 163:return r.samples.length===2&&(r.samples[1].channelType&15)===15?4:3;case 166:return(r.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${r.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Na(t),r=0;if(Cf(e)){let s=this.getChannels(t)>3;for(let n=0;n<e.levels.length;n++){let a=e.levels[n];if(a.uncompressedByteLength)r+=a.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,n))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,n))),c=s?16:8;r+=i/4*(o/4)*c}}}else for(let s of e.levels)e.supercompressionScheme===0?r+=s.levelData.byteLength:r+=s.uncompressedByteLength;return r}},M1=class extends ke{static EXTENSION_NAME=Oa;extensionName=Oa;prereadTypes=[V.TEXTURE];static register(){At.registerFormat("image/ktx2",new k1)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Oa].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/ktx2"){let s=t.imageIndexMap.get(r);e.json.textures.forEach(n=>{n.source===s&&(n.extensions=n.extensions||{},n.extensions[Oa]={source:n.source},delete n.source)})}}),this}},S1=class extends ce{static EXTENSION_NAME=mr;init(){this.extensionName=mr,this.propertyType="Transform",this.parentTypes=[V.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},E1=class extends ke{extensionName=mr;static EXTENSION_NAME=mr;createTransform(){return new S1(this.document.getGraph())}read(t){for(let[e,r]of Array.from(t.textureInfos.entries())){if(!r.extensions||!r.extensions.KHR_texture_transform)continue;let s=this.createTransform(),n=r.extensions[mr];n.offset!==void 0&&s.setOffset(n.offset),n.rotation!==void 0&&s.setRotation(n.rotation),n.scale!==void 0&&s.setScale(n.scale),n.texCoord!==void 0&&s.setTexCoord(n.texCoord),e.setExtension(mr,s)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[r,s]of e){let n=r.getExtension(mr);if(!n)continue;s.extensions=s.extensions||{};let a={},i=Re.eq;i(n.getOffset(),[0,0])||(a.offset=n.getOffset()),n.getRotation()!==0&&(a.rotation=n.getRotation()),i(n.getScale(),[1,1])||(a.scale=n.getScale()),n.getTexCoord()!=null&&(a.texCoord=n.getTexCoord()),s.extensions[mr]=a}return this}},A1=[V.ROOT,V.SCENE,V.NODE,V.MESH,V.MATERIAL,V.TEXTURE,V.ANIMATION],T1=class extends ce{static EXTENSION_NAME=xt;init(){this.extensionName=xt,this.propertyType="Packet",this.parentTypes=A1}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let r={...this.get("properties")};return e?r[t]=e:delete r[t],this.set("properties",r)}toJSONLD(){return{"@context":hc(this.get("context")),...hc(this.get("properties"))}}fromJSONLD(t){t=hc(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${xt}: Missing context for term, "${t}".`)}};function hc(t){return JSON.parse(JSON.stringify(t))}var I1=class extends ke{extensionName=xt;static EXTENSION_NAME=xt;createPacket(){return new T1(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[xt];if(!e||!e.packets)return this;let r=t.jsonDoc.json,s=this.document.getRoot(),n=e.packets.map(o=>this.createPacket().fromJSONLD(o)),a=[[r.asset],r.scenes,r.nodes,r.meshes,r.materials,r.images,r.animations],i=[[s],s.listScenes(),s.listNodes(),s.listMeshes(),s.listMaterials(),s.listTextures(),s.listAnimations()];for(let o=0;o<a.length;o++){let c=a[o]||[];for(let l=0;l<c.length;l++){let u=c[l];if(u.extensions&&u.extensions.KHR_xmp_json_ld){let f=u.extensions[xt];i[o][l].setExtension(xt,n[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,r=[];for(let s of this.properties){r.push(s.toJSONLD());for(let n of s.listParents()){let a;switch(n.propertyType){case V.ROOT:a=e.asset;break;case V.SCENE:a=e.scenes[t.sceneIndexMap.get(n)];break;case V.NODE:a=e.nodes[t.nodeIndexMap.get(n)];break;case V.MESH:a=e.meshes[t.meshIndexMap.get(n)];break;case V.MATERIAL:a=e.materials[t.materialIndexMap.get(n)];break;case V.TEXTURE:a=e.images[t.imageIndexMap.get(n)];break;case V.ANIMATION:a=e.animations[t.animationIndexMap.get(n)];break;default:a=null,this.document.getLogger().warn(`[${xt}]: Unsupported parent property, "${n.propertyType}"`);break}a&&(a.extensions=a.extensions||{},a.extensions[xt]={packet:r.length-1})}}return r.length>0&&(e.extensions=e.extensions||{},e.extensions[xt]={packets:r}),this}},_1=[lx,dx,vx,kx,Tx,Rx,Fx,jx,Dx,Gx,qx,Xx,i1,e1,l1,u1,p1,m1,y1,wc,v1,M1,E1,I1],qI=[cv,mc,yc,Bv,ix,cx,..._1];var uR=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(n(t),{}).then(function(y){r=y.instance,r.exports.__wasm_call_ctors(),r.exports.meshopt_encodeVertexVersion(0),r.exports.meshopt_encodeIndexVersion(1)});function n(y){for(var h=new Uint8Array(y.length),d=0;d<y.length;++d){var b=y.charCodeAt(d);h[d]=b>96?b-97:b>64?b-39:b+4}for(var g=0,d=0;d<y.length;++d)h[g++]=h[d]<60?e[h[d]]:(h[d]-60)*64+h[++d];return h.buffer.slice(0,g)}function a(y){if(!y)throw new Error("Assertion failed")}function i(y){return new Uint8Array(y.buffer,y.byteOffset,y.byteLength)}function o(y,h,d,b){var g=r.exports.sbrk,m=g(h.length*4),w=g(d*4),v=new Uint8Array(r.exports.memory.buffer),x=i(h);v.set(x,m),b&&b(m,m,h.length,d);var A=y(w,m,h.length,d);v=new Uint8Array(r.exports.memory.buffer);var S=new Uint32Array(d);new Uint8Array(S.buffer).set(v.subarray(w,w+d*4)),x.set(v.subarray(m,m+h.length*4)),g(m-g(0));for(var T=0;T<h.length;++T)h[T]=S[h[T]];return[S,A]}function c(y,h,d,b){var g=r.exports.sbrk,m=g(d*4),w=g(d*b),v=new Uint8Array(r.exports.memory.buffer);v.set(i(h),w),y(m,w,d,b),v=new Uint8Array(r.exports.memory.buffer);var x=new Uint32Array(d);return new Uint8Array(x.buffer).set(v.subarray(m,m+d*4)),g(m-g(0)),x}function l(y,h,d,b,g){var m=r.exports.sbrk,w=m(h),v=m(b*g),x=new Uint8Array(r.exports.memory.buffer);x.set(i(d),v);var A=y(w,h,v,b,g),S=new Uint8Array(A);return S.set(x.subarray(w,w+A)),m(w-m(0)),S}function u(y){for(var h=0,d=0;d<y.length;++d){var b=y[d];h=h<b?b:h}return h}function f(y,h){if(a(h==2||h==4),h==4)return new Uint32Array(y.buffer,y.byteOffset,y.byteLength/4);var d=new Uint16Array(y.buffer,y.byteOffset,y.byteLength/2);return new Uint32Array(d)}function p(y,h,d,b,g,m,w){var v=r.exports.sbrk,x=v(d*b),A=v(d*m),S=new Uint8Array(r.exports.memory.buffer);S.set(i(h),A),y(x,d,b,g,A,w);var T=new Uint8Array(d*b);return T.set(S.subarray(x,x+d*b)),v(x-v(0)),T}return{ready:s,supported:!0,reorderMesh:function(y,h,d){var b=h?d?r.exports.meshopt_optimizeVertexCacheStrip:r.exports.meshopt_optimizeVertexCache:void 0;return o(r.exports.meshopt_optimizeVertexFetchRemap,y,u(y)+1,b)},reorderPoints:function(y,h){return a(y instanceof Float32Array),a(y.length%h==0),a(h>=3),c(r.exports.meshopt_spatialSortRemap,y,y.length/h,h*4)},encodeVertexBuffer:function(y,h,d){a(d>0&&d<=256),a(d%4==0);var b=r.exports.meshopt_encodeVertexBufferBound(h,d);return l(r.exports.meshopt_encodeVertexBuffer,b,y,h,d)},encodeIndexBuffer:function(y,h,d){a(d==2||d==4),a(h%3==0);var b=f(y,d),g=r.exports.meshopt_encodeIndexBufferBound(h,u(b)+1);return l(r.exports.meshopt_encodeIndexBuffer,g,b,h,4)},encodeIndexSequence:function(y,h,d){a(d==2||d==4);var b=f(y,d),g=r.exports.meshopt_encodeIndexSequenceBound(h,u(b)+1);return l(r.exports.meshopt_encodeIndexSequence,g,b,h,4)},encodeGltfBuffer:function(y,h,d,b){var g={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return a(g[b]),g[b](y,h,d)},encodeFilterOct:function(y,h,d,b){return a(d==4||d==8),a(b>=1&&b<=16),p(r.exports.meshopt_encodeFilterOct,y,h,d,b,16)},encodeFilterQuat:function(y,h,d,b){return a(d==8),a(b>=4&&b<=16),p(r.exports.meshopt_encodeFilterQuat,y,h,d,b,16)},encodeFilterExp:function(y,h,d,b,g){a(d>0&&d%4==0),a(b>=1&&b<=24);var m={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return p(r.exports.meshopt_encodeFilterExp,y,h,d,b,d,g?m[g]:1)}}})();var vc=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",r=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),s=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var n=WebAssembly.validate(r)?o(e):o(t),a,i=WebAssembly.instantiate(n,{}).then(function(g){a=g.instance,a.exports.__wasm_call_ctors()});function o(g){for(var m=new Uint8Array(g.length),w=0;w<g.length;++w){var v=g.charCodeAt(w);m[w]=v>96?v-97:v>64?v-39:v+4}for(var x=0,w=0;w<g.length;++w)m[x++]=m[w]<60?s[m[w]]:(m[w]-60)*64+m[++w];return m.buffer.slice(0,x)}function c(g,m,w,v,x,A,S){var T=g.exports.sbrk,R=v+3&-4,_=T(R*x),I=T(A.length),C=new Uint8Array(g.exports.memory.buffer);C.set(A,I);var N=m(_,v,x,I,A.length);if(N==0&&S&&S(_,R,x),w.set(C.subarray(_,_+v*x)),T(_-T(0)),N!=0)throw new Error("Malformed buffer data: "+N)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},u={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],p=0;function y(g){var m={object:new Worker(g),pending:0,requests:{}};return m.object.onmessage=function(w){var v=w.data;m.pending-=v.count,m.requests[v.id][v.action](v.value),delete m.requests[v.id]},m}function h(g){for(var m="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(n)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+b.name+";"+c.toString()+b.toString(),w=new Blob([m],{type:"text/javascript"}),v=URL.createObjectURL(w),x=f.length;x<g;++x)f[x]=y(v);for(var x=g;x<f.length;++x)f[x].object.postMessage({});f.length=g,URL.revokeObjectURL(v)}function d(g,m,w,v,x){for(var A=f[0],S=1;S<f.length;++S)f[S].pending<A.pending&&(A=f[S]);return new Promise(function(T,R){var _=new Uint8Array(w),I=++p;A.pending+=g,A.requests[I]={resolve:T,reject:R},A.object.postMessage({id:I,count:g,size:m,source:_,mode:v,filter:x},[_.buffer])})}function b(g){var m=g.data;if(!m.id)return self.close();self.ready.then(function(w){try{var v=new Uint8Array(m.count*m.size);c(w,w.exports[m.mode],v,m.count,m.size,m.source,w.exports[m.filter]),self.postMessage({id:m.id,count:m.count,action:"resolve",value:v},[v.buffer])}catch(x){self.postMessage({id:m.id,count:m.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(g){h(g)},decodeVertexBuffer:function(g,m,w,v,x){c(a,a.exports.meshopt_decodeVertexBuffer,g,m,w,v,a.exports[l[x]])},decodeIndexBuffer:function(g,m,w,v){c(a,a.exports.meshopt_decodeIndexBuffer,g,m,w,v)},decodeIndexSequence:function(g,m,w,v){c(a,a.exports.meshopt_decodeIndexSequence,g,m,w,v)},decodeGltfBuffer:function(g,m,w,v,x,A){c(a,a.exports[u[x]],g,m,w,v,a.exports[l[A]])},decodeGltfBufferAsync:function(g,m,w,v,x){return f.length>0?d(g,m,w,u[v],l[x]):i.then(function(){var A=new Uint8Array(g*m);return c(a,a.exports[u[v]],A,g,m,w,a.exports[l[x]]),A})}}})();var pR=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(n(t),{}).then(function(h){r=h.instance,r.exports.__wasm_call_ctors()});function n(h){for(var d=new Uint8Array(h.length),b=0;b<h.length;++b){var g=h.charCodeAt(b);d[b]=g>96?g-97:g>64?g-39:g+4}for(var m=0,b=0;b<h.length;++b)d[m++]=d[b]<60?e[d[b]]:(d[b]-60)*64+d[++b];return d.buffer.slice(0,m)}function a(h){if(!h)throw new Error("Assertion failed")}function i(h){return new Uint8Array(h.buffer,h.byteOffset,h.byteLength)}function o(h,d,b){var g=r.exports.sbrk,m=g(d.length*4),w=g(b*4),v=new Uint8Array(r.exports.memory.buffer),x=i(d);v.set(x,m);var A=h(w,m,d.length,b);v=new Uint8Array(r.exports.memory.buffer);var S=new Uint32Array(b);new Uint8Array(S.buffer).set(v.subarray(w,w+b*4)),x.set(v.subarray(m,m+d.length*4)),g(m-g(0));for(var T=0;T<d.length;++T)d[T]=S[d[T]];return[S,A]}function c(h){for(var d=0,b=0;b<h.length;++b){var g=h[b];d=d<g?g:d}return d}function l(h,d,b,g,m,w,v,x,A){var S=r.exports.sbrk,T=S(4),R=S(b*4),_=S(m*w),I=S(b*4),C=new Uint8Array(r.exports.memory.buffer);C.set(i(g),_),C.set(i(d),I);var N=h(R,I,b,_,m,w,v,x,A,T);C=new Uint8Array(r.exports.memory.buffer);var B=new Uint32Array(N);i(B).set(C.subarray(R,R+N*4));var P=new Float32Array(1);return i(P).set(C.subarray(T,T+4)),S(T-S(0)),[B,P[0]]}function u(h,d,b,g,m,w,v,x,A,S,T,R,_){var I=r.exports.sbrk,C=I(4),N=I(b*4),B=I(m*w),P=I(m*x),F=I(A.length*4),H=I(b*4),$=S?I(m):0,j=new Uint8Array(r.exports.memory.buffer);j.set(i(g),B),j.set(i(v),P),j.set(i(A),F),j.set(i(d),H),S&&j.set(i(S),$);var D=h(N,H,b,B,m,w,P,x,F,A.length,$,T,R,_,C);j=new Uint8Array(r.exports.memory.buffer);var se=new Uint32Array(D);i(se).set(j.subarray(N,N+D*4));var Y=new Float32Array(1);return i(Y).set(j.subarray(C,C+4)),I(C-I(0)),[se,Y[0]]}function f(h,d,b,g){var m=r.exports.sbrk,w=m(b*g),v=new Uint8Array(r.exports.memory.buffer);v.set(i(d),w);var x=h(w,b,g);return m(w-m(0)),x}function p(h,d,b,g,m,w,v,x){var A=r.exports.sbrk,S=A(x*4),T=A(b*g),R=A(b*w),_=new Uint8Array(r.exports.memory.buffer);_.set(i(d),T),m&&_.set(i(m),R);var I=h(S,T,b,g,R,w,v,x);_=new Uint8Array(r.exports.memory.buffer);var C=new Uint32Array(I);return i(C).set(_.subarray(S,S+I*4)),A(S-A(0)),C}var y={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:s,supported:!0,compactMesh:function(h){a(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),a(h.length%3==0);var d=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return o(r.exports.meshopt_optimizeVertexFetchRemap,d,c(h)+1)},simplify:function(h,d,b,g,m,w){a(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),a(h.length%3==0),a(d instanceof Float32Array),a(d.length%b==0),a(b>=3),a(g>=0&&g<=h.length),a(g%3==0),a(m>=0);for(var v=0,x=0;x<(w?w.length:0);++x)a(w[x]in y),v|=y[w[x]];var A=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h),S=l(r.exports.meshopt_simplify,A,h.length,d,d.length/b,b*4,g,m,v);return S[0]=h instanceof Uint32Array?S[0]:new h.constructor(S[0]),S},simplifyWithAttributes:function(h,d,b,g,m,w,v,x,A,S){a(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),a(h.length%3==0),a(d instanceof Float32Array),a(d.length%b==0),a(b>=3),a(g instanceof Float32Array),a(g.length%m==0),a(m>=0),a(v==null||v instanceof Uint8Array),a(v==null||v.length==d.length/b),a(x>=0&&x<=h.length),a(x%3==0),a(A>=0),a(Array.isArray(w)),a(m>=w.length),a(w.length<=32);for(var T=0;T<w.length;++T)a(w[T]>=0);for(var R=0,T=0;T<(S?S.length:0);++T)a(S[T]in y),R|=y[S[T]];var _=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h),I=u(r.exports.meshopt_simplifyWithAttributes,_,h.length,d,d.length/b,b*4,g,m*4,new Float32Array(w),v?new Uint8Array(v):null,x,A,R);return I[0]=h instanceof Uint32Array?I[0]:new h.constructor(I[0]),I},getScale:function(h,d){return a(h instanceof Float32Array),a(h.length%d==0),a(d>=3),f(r.exports.meshopt_simplifyScale,h,h.length/d,d*4)},simplifyPoints:function(h,d,b,g,m,w){return a(h instanceof Float32Array),a(h.length%d==0),a(d>=3),a(b>=0&&b<=h.length/d),g?(a(g instanceof Float32Array),a(g.length%m==0),a(m>=3),a(h.length/d==g.length/m),p(r.exports.meshopt_simplifyPoints,h,h.length/d,d*4,g,m*4,w,b)):p(r.exports.meshopt_simplifyPoints,h,h.length/d,d*4,void 0,0,0,b)}}})();var gR=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(n(t),{}).then(function(h){r=h.instance,r.exports.__wasm_call_ctors()});function n(h){for(var d=new Uint8Array(h.length),b=0;b<h.length;++b){var g=h.charCodeAt(b);d[b]=g>96?g-97:g>64?g-39:g+4}for(var m=0,b=0;b<h.length;++b)d[m++]=d[b]<60?e[d[b]]:(d[b]-60)*64+d[++b];return d.buffer.slice(0,m)}function a(h){if(!h)throw new Error("Assertion failed")}function i(h){return new Uint8Array(h.buffer,h.byteOffset,h.byteLength)}var o=48,c=16;function l(h,d){var b=h.meshlets[d*4+0],g=h.meshlets[d*4+1],m=h.meshlets[d*4+2],w=h.meshlets[d*4+3];return{vertices:h.vertices.subarray(b,b+m),triangles:h.triangles.subarray(g,g+w*3)}}function u(h,d,b,g,m,w,v){var x=r.exports.sbrk,A=r.exports.meshopt_buildMeshletsBound(h.length,m,w),S=x(A*c),T=x(A*m*4),R=x(A*w*3),_=x(h.byteLength),I=x(d.byteLength),C=new Uint8Array(r.exports.memory.buffer);C.set(i(h),_),C.set(i(d),I);var N=r.exports.meshopt_buildMeshlets(S,T,R,_,h.length,I,b,g,m,w,v);C=new Uint8Array(r.exports.memory.buffer);for(var B=C.subarray(S,S+N*c),P=new Uint32Array(B.buffer,B.byteOffset,B.byteLength/4).slice(),F=0;F<N;++F){var H=P[F*4+0],$=P[F*4+1],b=P[F*4+2],j=P[F*4+3];r.exports.meshopt_optimizeMeshlet(T+H*4,R+$,j,b)}var D=P[(N-1)*4+0],se=P[(N-1)*4+1],Y=P[(N-1)*4+2],te=P[(N-1)*4+3],W=D+Y,be=se+(te*3+3&-4),ue={meshlets:P,vertices:new Uint32Array(C.buffer,T,W).slice(),triangles:new Uint8Array(C.buffer,R,be*3).slice(),meshletCount:N};return x(S-x(0)),ue}function f(h){var d=new Float32Array(r.exports.memory.buffer,h,o/4);return{centerX:d[0],centerY:d[1],centerZ:d[2],radius:d[3],coneApexX:d[4],coneApexY:d[5],coneApexZ:d[6],coneAxisX:d[7],coneAxisY:d[8],coneAxisZ:d[9],coneCutoff:d[10]}}function p(h,d,b,g){var m=r.exports.sbrk,w=[],v=m(d.byteLength),x=m(h.vertices.byteLength),A=m(h.triangles.byteLength),S=m(o),T=new Uint8Array(r.exports.memory.buffer);T.set(i(d),v),T.set(i(h.vertices),x),T.set(i(h.triangles),A);for(var R=0;R<h.meshletCount;++R){var _=h.meshlets[R*4+0],I=h.meshlets[R*4+0+1],C=h.meshlets[R*4+0+3];r.exports.meshopt_computeMeshletBounds(S,x+_*4,A+I,C,v,b,g),w.push(f(S))}return m(v-m(0)),w}function y(h,d,b,g){var m=r.exports.sbrk,w=m(o),v=m(h.byteLength),x=m(d.byteLength),A=new Uint8Array(r.exports.memory.buffer);A.set(i(h),v),A.set(i(d),x),r.exports.meshopt_computeClusterBounds(w,v,h.length,x,b,g);var S=f(w);return m(w-m(0)),S}return{ready:s,supported:!0,buildMeshlets:function(h,d,b,g,m,w){a(h.length%3==0),a(d instanceof Float32Array),a(d.length%b==0),a(b>=3),a(g<=256||g>0),a(m<=512),a(m%4==0),w=w||0;var v=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return u(v,d,d.length/b,b*4,g,m,w)},computeClusterBounds:function(h,d,b){a(h.length%3==0),a(h.length/3<=512),a(d instanceof Float32Array),a(d.length%b==0),a(b>=3);var g=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return y(g,d,d.length/b,b*4)},computeMeshletBounds:function(h,d,b){return a(h.meshletCount!=0),a(d instanceof Float32Array),a(d.length%b==0),a(b>=3),p(h,d,d.length/b,b*4)},extractMeshlet:function(h,d){return a(d>=0&&d<h.meshletCount),l(h,d)}}})();var R1=new Map([[5123,Uint16Array],[5125,Uint32Array],[5126,Float32Array]]),N1={SCALAR:1,VEC3:3},C1=new Set(["POSITION","NORMAL"]);function xc(t){let e=B1(t);if(!e)return null;let{json:r,bin:s}=e;if(r.extensionsUsed?.length||r.extensionsRequired?.length||(r.buffers||[]).length>1||r.buffers?.[0]?.uri||(r.nodes||[]).some(u=>u.matrix||u.skin!==void 0||u.weights))return null;let n=(r.accessors||[]).map(u=>O1(r,s,u));if(n.includes(null))return null;let a=(r.materials||[]).map(P1),i=new Map,o=[];for(let u of r.meshes||[]){let f=[];for(let p of u.primitives){let{attributes:y,indices:h,material:d,mode:b=4,targets:g}=p;if(b!==4||g||Object.keys(y).some(w=>!C1.has(w)))return null;let m=`${y.POSITION},${y.NORMAL},${h},${d}`;i.has(m)||i.set(m,{getAttribute:w=>n[y[w]]||null,getIndices:()=>n[h]||null,getMaterial:()=>a[d]||null}),f.push(i.get(m))}o.push({listPrimitives:()=>f})}let c=(u,f)=>{let p=r.nodes[u],y=F1(p),h=f?L1(f,y):y;return{getName:()=>p.name||"",getMesh:()=>o[p.mesh]||null,getWorldMatrix:()=>h,listChildren:()=>(p.children||[]).map(d=>c(d,h))}},l=(r.scenes||[]).map(u=>({listChildren:()=>(u.nodes||[]).map(f=>c(f,null))}));return{getRoot:()=>({listScenes:()=>l})}}function B1(t){let e=new DataView(t.buffer,t.byteOffset,t.byteLength);if(t.byteLength<20||e.getUint32(0,!0)!==1179937895||e.getUint32(4,!0)!==2)return null;let r=null,s=null;for(let n=12;n+8<=t.byteLength;){let a=e.getUint32(n,!0),i=e.getUint32(n+4,!0),o=t.subarray(n+8,n+8+a);if(o.byteLength!==a)return null;i===1313821514?r??=JSON.parse(new TextDecoder().decode(o)):i===5130562&&(s??=o),n+=8+a}return r&&{json:r,bin:s}}function O1(t,e,r){let s=R1.get(r.componentType),n=N1[r.type],a=t.bufferViews?.[r.bufferView];if(!s||!n||!a||!e||r.sparse||r.normalized)return null;let i=n*s.BYTES_PER_ELEMENT;if(a.byteStride&&a.byteStride!==i)return null;let o=(a.byteOffset||0)+(r.byteOffset||0);if(o+r.count*i>e.byteLength)return null;let c=null,l=()=>c??=new s(e.slice(o,o+r.count*i).buffer);return{getCount:()=>r.count,getNormalized:()=>!1,getArray:l,getElement(u,f=[]){let p=l(),y=u*n;for(let h=0;h<n;h+=1)f[h]=p[y+h];return f},getScalar(u){return l()[u*n]}}}function P1(t){let e=t.pbrMetallicRoughness||{};return{getName:()=>t.name||"",getBaseColorFactor:()=>e.baseColorFactor||[1,1,1,1],getMetallicFactor:()=>e.metallicFactor??1,getRoughnessFactor:()=>e.roughnessFactor??1,getEmissiveFactor:()=>t.emissiveFactor||[0,0,0]}}function F1({translation:[t,e,r]=[0,0,0],rotation:[s,n,a,i]=[0,0,0,1],scale:[o,c,l]=[1,1,1]}){return[(1-2*(n*n+a*a))*o,2*(s*n+i*a)*o,2*(s*a-i*n)*o,0,2*(s*n-i*a)*c,(1-2*(s*s+a*a))*c,2*(n*a+i*s)*c,0,2*(s*a+i*n)*l,2*(n*a-i*s)*l,(1-2*(s*s+n*n))*l,0,t,e,r,1]}function L1(t,e){let r=new Array(16);for(let s=0;s<16;s+=4)for(let n=0;n<4;n+=1)r[s+n]=t[n]*e[s]+t[n+4]*e[s+1]+t[n+8]*e[s+2]+t[n+12]*e[s+3];return r}var j1=new ff().registerExtensions([mc,yc,wc]).registerDependencies({"meshopt.decoder":vc});function U1(t,e,r,s){let n=s[0]*r[0]+s[4]*r[1]+s[8]*r[2]+s[12],a=s[1]*r[0]+s[5]*r[1]+s[9]*r[2]+s[13],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2]+s[14];t[e]=n,t[e+1]=-i,t[e+2]=a}function D1(t,e,r,s){let n=s[0]*r[0]+s[4]*r[1]+s[8]*r[2],a=s[1]*r[0]+s[5]*r[1]+s[9]*r[2],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2],o=Math.hypot(n,a,i)||1;t[e]=n/o,t[e+1]=-i/o,t[e+2]=a/o}function z1(t){let e=1/0,r=1/0,s=1/0,n=-1/0,a=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],u=t[o+2];c<e&&(e=c),l<r&&(r=l),u<s&&(s=u),c>n&&(n=c),l>a&&(a=l),u>i&&(i=u)}return[e,r,s,n,a,i]}function G1(t,e){let[r,s,n,a,i,o]=t,c=1/0,l=1/0,u=1/0,f=-1/0,p=-1/0,y=-1/0,h=e[0],d=e[1],b=e[2],g=e[3],m=e[4],w=e[5],v=e[6],x=e[7],A=e[8],S=e[9],T=e[10],R=e[11];for(let _=0;_<8;_+=1){let I=_&1?a:r,C=_&2?i:s,N=_&4?o:n,B=h*I+d*C+b*N+g,P=m*I+w*C+v*N+x,F=A*I+S*C+T*N+R;B<c&&(c=B),B>f&&(f=B),P<l&&(l=P),P>p&&(p=P),F<u&&(u=F),F>y&&(y=F)}return[c,l,u,f,p,y]}function Pa(t,e,r,s){if(!t){for(let i=0;i<e;i+=1){let o=i*3;r[o]=0,r[o+1]=s,r[o+2]=0}return}let n=t.getArray();if(n instanceof Float32Array&&n.length===e*3&&!t.getNormalized()){r.set(n);return}let a=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,a);let o=i*3;r[o]=a[0],r[o+1]=a[1],r[o+2]=a[2]}}function Fa(t,e,r){if(!t)return;let s=t.getArray();if(s&&s.length===e&&!t.getNormalized()){for(let n=0;n<e;n+=1)r[n]=s[n]||0;return}for(let n=0;n<e;n+=1)r[n]=Number(t.getScalar(n)||0)}async function Uf(t){return await vc.ready,j1.readBinary(t)}async function Df(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=xc(r)||await Uf(r),n=e.componentFeatures||new Map,a=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function u(p){if(o.has(p))return o.get(p);let y=p.getAttribute("POSITION"),h=p.getIndices()?.getArray();if(!y||!h)return o.set(p,null),null;let d=p.getAttribute("NORMAL"),b=p.getAttribute("_FEATURE_ID_0"),g=p.getAttribute("_FEATURE_ID_1"),m=y.getCount(),w=new Float32Array(m*3),v=new Float32Array(m*3),x=new Uint32Array(m),A=new Uint32Array(m);Pa(y,m,w,0),Pa(d,m,v,1),Fa(b,m,x),Fa(g,m,A);let S=Gf(p.getMaterial(),e),T=[tn(w),tn(v),tn(x),tn(A),tn(h),m,h.length,Gs(S)].join(":"),R=i.get(T),_=R;if(!R||!H1(R.primitive,w,v,x,A,h)){let I=h instanceof Uint32Array?new Uint32Array(h):Uint32Array.from(h);_={primitive:{position:w,normal:v,netId:x,objectFeatureId:A,indices:I,material:S,bounds:null},placements:[]},c.set(_,z1(w)),i.set(R?`${T}:${i.size}`:T,_)}return o.set(p,_),_}function f(p,y=""){let h=n.has(p.getName());h&&a.set(p.getName(),(a.get(p.getName())||0)+1);let d=h?p.getName():y,b=p.getMesh();if(b){let g=K1(p.getWorldMatrix());g[11]+=Number(e.zOffset||0);let m=Number(n.get(d)?.featureId||e.defaultFeatureId||0),w=l++;for(let v of b.listPrimitives()){let x=u(v);if(!x)continue;let A=c.get(x),S=A?G1(A,g):V1(x.primitive.position,g);x.placements.push({rows:g,featureId:m,designator:d,bounds:S,node:w});let T=x.primitive.bounds;x.primitive.bounds=T?[Math.min(T[0],S[0]),Math.min(T[1],S[1]),Math.min(T[2],S[2]),Math.max(T[3],S[3]),Math.max(T[4],S[4]),Math.max(T[5],S[5])]:[...S]}}for(let g of p.listChildren())f(g,d)}for(let p of s.getRoot().listScenes())for(let y of p.listChildren())f(y);return{byteLength:r.byteLength,models:[...i.values()],componentNodeCounts:a}}async function zf(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=xc(r)||await Uf(r),n=[];function a(c){let l=c.getMesh();if(l){let u=c.getWorldMatrix();for(let f of l.listPrimitives()){let p=f.getAttribute("POSITION"),y=f.getAttribute("NORMAL"),h=f.getAttribute("_FEATURE_ID_0"),d=f.getAttribute("_FEATURE_ID_1"),b=f.getIndices()?.getArray();if(!p||!b)continue;let g=p.getCount(),m=new Float32Array(g*3),w=new Float32Array(g*3),v=new Float32Array(g*3),x=new Float32Array(g*3),A=new Uint32Array(g),S=new Uint32Array(g);Pa(p,g,m,0),Pa(y,g,w,1),Fa(h,g,A),Fa(d,g,S),!d&&e.defaultFeatureId&&S.fill(Number(e.defaultFeatureId));let T=[1/0,1/0,1/0,-1/0,-1/0,-1/0],R=[0,0,0];for(let _=0;_<g;_+=1){let I=_*3;R[0]=m[I],R[1]=m[I+1],R[2]=m[I+2],U1(v,I,R,u);let C=v[I],N=v[I+1],B=v[I+2];C<T[0]&&(T[0]=C),N<T[1]&&(T[1]=N),B<T[2]&&(T[2]=B),C>T[3]&&(T[3]=C),N>T[4]&&(T[4]=N),B>T[5]&&(T[5]=B),y?(R[0]=w[I],R[1]=w[I+1],R[2]=w[I+2],D1(x,I,R,u)):(x[I]=0,x[I+1]=0,x[I+2]=1)}n.push({position:v,normal:x,netId:A,objectFeatureId:S,indices:b,bounds:T,material:Gf(f.getMaterial(),e)})}}for(let u of c.listChildren())a(u)}for(let c of s.getRoot().listScenes())for(let l of c.listChildren())a(l);let i=ts(n),o=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let c of i)if(c.bounds)for(let l=0;l<3;l+=1)o[l]=Math.min(o[l],c.bounds[l]),o[l+3]=Math.max(o[l+3],c.bounds[l+3]);return{byteLength:r.byteLength,primitives:i,bounds:o}}function K1(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function V1(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3){let n=t[s],a=t[s+1],i=t[s+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*n+e[c+1]*a+e[c+2]*i+e[c+3];l<r[o]&&(r[o]=l),l>r[o+3]&&(r[o+3]=l)}}return r}function Gf(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function tn(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,r=2166136261;for(let s=0;s<e.length;s+=1)r^=e[s],r=Math.imul(r,16777619)>>>0;return r.toString(36)}function H1(t,e,r,s,n,a){let i=(o,c)=>o.length===c.length&&o.every((l,u)=>l===c[u]);return i(t.position,e)&&i(t.normal,r)&&i(t.netId,s)&&i(t.objectFeatureId,n)&&i(t.indices,a)}var q1=4;function Kf(t,e=q1){let r=new Map,s=[];for(let a of t){if(a.placements.length<e){for(let o of a.placements)s.push(W1(a.primitive,o));continue}let i=`${a.placements.map(o=>o.node).join(",")}|${Gs(a.primitive.material)}`;r.has(i)||r.set(i,[]),r.get(i).push(a)}return{instanced:[...r.values()].map(a=>({primitive:X1(a.map(i=>i.primitive)),placements:a[0].placements})),baked:ts(s)}}function Vf(t){let e=new Map;for(let{placements:r}of t)for(let{designator:s,bounds:n}of r){if(!s||!n)continue;let a=e.get(s);if(!a)e.set(s,[...n]);else for(let i=0;i<3;i+=1)a[i]=Math.min(a[i],n[i]),a[i+3]=Math.max(a[i+3],n[i+3])}return[...e]}function W1(t,e){let{rows:r,featureId:s,bounds:n}=e,a=t.position,i=t.normal,o=t.objectFeatureId,c=a.length/3,l=new Float32Array(c*3),u=new Float32Array(c*3),f=new Uint32Array(c),p=r[0],y=r[1],h=r[2],d=r[3],b=r[4],g=r[5],m=r[6],w=r[7],v=r[8],x=r[9],A=r[10],S=r[11],T=s||0;for(let R=0;R<c;R+=1){let _=R*3,I=a[_],C=a[_+1],N=a[_+2],B=i[_],P=i[_+1],F=i[_+2];l[_]=p*I+y*C+h*N+d,l[_+1]=b*I+g*C+m*N+w,l[_+2]=v*I+x*C+A*N+S;let H=p*B+y*P+h*F,$=b*B+g*P+m*F,j=v*B+x*P+A*F,D=1/(Math.hypot(H,$,j)||1);u[_]=H*D,u[_+1]=$*D,u[_+2]=j*D,f[R]=o[R]||T}return{position:l,normal:u,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...n]}}function X1(t){if(t.length===1)return t[0];let e=t.reduce((f,p)=>f+p.position.length/3,0),r=t.reduce((f,p)=>f+p.indices.length,0),s=new Float32Array(e*3),n=new Float32Array(e*3),a=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(r),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,u=0;for(let f of t){s.set(f.position,l*3),n.set(f.normal,l*3),a.set(f.netId,l),i.set(f.objectFeatureId,l);for(let p=0;p<f.indices.length;p+=1)o[u+p]=f.indices[p]+l;for(let p=0;p<3;p+=1)c[p]=Math.min(c[p],f.bounds[p]),c[p+3]=Math.max(c[p+3],f.bounds[p+3]);l+=f.position.length/3,u+=f.indices.length}return{position:s,normal:n,netId:a,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}function Hf(t){let e=[1/0,1/0,1/0],r=[-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3)for(let n=0;n<3;n+=1){let a=t[s+n];a<e[n]&&(e[n]=a),a>r[n]&&(r[n]=a)}return Number.isFinite(e[0])?{min:e,size:e.map((s,n)=>r[n]>s?r[n]-s:1)}:{min:[0,0,0],size:[1,1,1]}}function qf(t,e,r,s,n){for(let a=0;a<3;a+=1){let i=(r[s+a]-n.min[a])/n.size[a];t[e+a]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function Wf(t,e,r,s){for(let n=0;n<3;n+=1){let a=Number(r[s+n])||0;t[e+n]=Math.max(-127,Math.min(127,Math.round(a*127)))}t[e+3]=0}function Xf(t,e){if(e<=65536){let r=new Uint16Array(t.length+(t.length&1));return r.set(t),{indices:r,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function kc(t,e){return t*20+(t<=65536?(e+(e&1))*2:e*4)}function os(t){let e=t.position.length/3,r=new ArrayBuffer(e*20),s=new Uint32Array(r),n=new Uint16Array(r),a=new Int8Array(r),i=Hf(t.position);for(let l=0;l<e;l+=1){let u=l*5,f=l*3;qf(n,u*2,t.position,f,i),Wf(a,(u+2)*4,t.normal,f),s[u+3]=t.netId[l]||0,s[u+4]=t.objectFeatureId[l]||0}let{indices:o,format:c}=Xf(t.indices,e);return{vertices:r,indices:o,indexFormat:c,quantMin:i.min,quantSize:i.size,indexCount:t.indices.length}}var $1="prism-semantic-viewer-gltf.js",Y1=3,J1=6e4;function Q1(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${$1}${e?`?v=${e}`:""}`,t)}catch{return null}}function Z1(){let t=globalThis.navigator?.hardwareConcurrency||4;return Math.max(1,Math.min(Y1,Math.max(1,t-1)))}var Tt=[],Mc=!1,ek=1;function Jf(t,e){for(let r of t.pending.values())clearTimeout(r.timer),r.reject(e);t.pending.clear()}function Qf(){for(;Tt.length;){let t=Tt.pop();try{t.worker.terminate()}catch{}t.pending.size&&Jf(t,new Error("GLTF decode worker terminated"))}}function tk(t){let e=new Worker(t,{type:"module",name:`prism-gltf-decode-${Tt.length}`}),r={worker:e,pending:new Map,alive:!0};e.onmessage=({data:n})=>{let a=r.pending.get(n.id);a&&(r.pending.delete(n.id),clearTimeout(a.timer),n.error?a.reject(new Error(n.error)):a.resolve(n))};let s=n=>{r.alive=!1;try{e.terminate()}catch{}let a=Tt.indexOf(r);a>=0&&Tt.splice(a,1),Tt.length||(Mc=!0),Jf(r,n)};return e.onerror=()=>s(new Error("GLTF decode worker failed")),e.onmessageerror=()=>s(new Error("GLTF decode worker message error")),Tt.push(r),r}function Zf(){if(Mc)return null;let t=Q1();if(!t)return null;let e=Z1();for(;Tt.length<e;)try{tk(t)}catch{if(!Tt.length)return Mc=!0,null;break}let r=Tt.filter(s=>s.alive);return r.length?r.reduce((s,n)=>n.pending.size<s.pending.size?n:s,r[0]):null}function eh(t,e,r){let s=ek++;return new Promise((n,a)=>{let i=setTimeout(()=>{t.pending.has(s)&&(t.pending.delete(s),a(new Error("GLTF decode worker timed out")))},J1);t.pending.set(s,{resolve:n,reject:a,timer:i}),t.worker.postMessage({...e,id:s},r)})}async function $f(t,e){let r=await Df(t,e),s=Kf(r.models),n=a=>({material:a.material,bounds:a.bounds,packed:os(a)});return{byteLength:r.byteLength,draws:{instanced:s.instanced.map(a=>({primitive:n(a.primitive),placements:a.placements})),baked:s.baked.map(n)},featureBounds:Vf(r.models),componentNodeCounts:[...r.componentNodeCounts.entries()]}}async function Yf(t,e){let r=await zf(t,e);return{byteLength:r.byteLength,bounds:r.bounds,primitives:r.primitives.map(s=>({material:s.material,bounds:s.bounds,position:s.position,indices:s.indices,packed:os(s)}))}}async function th(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=Zf();if(!s)return $f(r,e);let n=r.slice().buffer,a=[];for(let[i,o]of e.componentFeatures||[])a.push([i,{featureId:o.featureId}]);try{return await eh(s,{mode:"components",bytes:n,componentFeatureEntries:a,zOffset:e.zOffset,defaultFeatureId:e.defaultFeatureId},[n])}catch(i){if(i?.message==="GLTF decode worker timed out")throw i;return $f(r,e)}}async function rh(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=Zf();if(!s)return Yf(r,e);let n=r.slice().buffer;try{return await eh(s,{mode:"model",bytes:n,defaultFeatureId:e.defaultFeatureId},[n])}catch(a){if(a?.message==="GLTF decode worker timed out")throw a;return Yf(r,e)}}function sh(t,e){if(!t?.glbKey)return null;if(!t.url)return{key:t.glbKey,url:new URL(`/api/catalog/models/${encodeURIComponent(t.glbKey)}.glb`,e).href};let r=new URL(e),s=new URL(t.url,r);if(s.origin!==r.origin||!["http:","https:","blob:"].includes(s.protocol))throw new Error("Model previews must use a same-origin URL");return{key:`url:${s.href}`,url:s.href}}var yr=Object.freeze({mm:.5,deg:15}),Sc=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function Ec(t=yr){let e=Number(t?.mm)>0?Number(t.mm):yr.mm,r=Number(t?.deg)>0?Number(t.deg):yr.deg;return{mm:e,deg:r,fineMm:e/10,fineDeg:1}}function La(t,e=yr){let r=Ec(e);return{mm:Number(t?.mm)>0?Number(t.mm):r.mm,deg:Number(t?.deg)>0?Number(t.deg):r.deg}}function nh(t){return Math.round(t*1e9)/1e9+0}function wr(t){let e=Math.hypot(...t.rotation)||1,r=t.rotation.map(n=>n/e),s=[r[3],r[0],r[1],r[2]].find(n=>Math.abs(n)>1e-12)??1;return{translationMm:t.translationMm.map(nh),rotation:r.map(n=>nh(s<0?-n:n))}}function rk(t){let[e,r,s,n]=t.rotation,[a,i,o]=t.translationMm;return[1-2*(r*r+s*s),2*(e*r+s*n),2*(e*s-r*n),0,2*(e*r-s*n),1-2*(e*e+s*s),2*(r*s+e*n),0,2*(e*s+r*n),2*(r*s-e*n),1-2*(e*e+r*r),0,a,i,o,1]}function ah(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let n=0;n<4;n+=1)r[s*4+n]=t[n]*e[s*4]+t[4+n]*e[s*4+1]+t[8+n]*e[s*4+2]+t[12+n]*e[s*4+3];return r}function Ac(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let r=0;r<3;r+=1)e[12+r]=-(e[r]*t[12]+e[4+r]*t[13]+e[8+r]*t[14]);return e}function Tc(t,e){return e>0?Math.round(t/e)*e:t}function ih(t,e){let r=e[0]**2+e[1]**2;return r<1e-9?0:(t[0]*e[0]+t[1]*e[1])/r}function oh(t,e,r){let s=Math.atan2(e[1]-t[1],e[0]-t[0]),a=Math.atan2(r[1]-t[1],r[0]-t[0])-s;for(;a>Math.PI;)a-=2*Math.PI;for(;a<-Math.PI;)a+=2*Math.PI;return a}function ch(t,e,r){return Qe(t,e)>=0?-r:r}function lh(t){return Sc.map(e=>qo(t.rotation,e))}function dh(t,e,r){return{translationMm:t.translationMm.map((s,n)=>s+e[n]*r),rotation:[...t.rotation]}}function uh(t,e,r,s){let n=uu(e,r),a=t.translationMm.map((o,c)=>o-s[c]);return{translationMm:qo(n,a).map((o,c)=>o+s[c]),rotation:ua(n,t.rotation)}}function fh(t,e){if(e==null)return null;let r=t?.occurrences||[];if(!r.some(n=>n.depth!=null))return r.find(n=>n.path===String(e))??null;let s=`/${String(e).split("/")[1]||""}`;return r.find(n=>n.path===s&&n.depth===1)??null}function hh(t,e,r){let s=t.occurrences.find(o=>o.path===e);if(!s||s.depth!=null&&s.depth!==1)return t;let n=rk(r),a=ah(n,Ac(s.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...wr(r),source:"manual"},worldMatrix:n}:o.path.startsWith(i)?{...o,worldMatrix:ah(a,o.worldMatrix)}:o)}}function ph(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return lt(at(t,e))}var sk=Object.freeze([0,1,1,0]),rn=`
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
`,ut=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function nk(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let r=Array.from(e,Number);if(!r.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(r[3]!==0||r[7]!==0||r[11]!==0||r[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return r}function ak(t){let[e,r,s,,n,a,i,,o,c,l]=t,u=a*l-c*i,f=c*s-r*l,p=r*i-a*s,y=o*i-n*l,h=e*l-o*s,d=n*s-e*i,b=n*c-o*a,g=o*r-e*c,m=e*a-n*r,w=e*u+n*f+o*p;if(w===0)throw new TypeError("An occurrence matrix must be invertible");let v=w<0?-1:1;return[v*u,v*y,v*b,0,v*f,v*h,v*g,0,v*p,v*d,v*m,0,0,0,0,1]}function ik(t){let e=new Uint32Array(4);for(let r of t||[]){let s=Number(r);!Number.isInteger(s)||s<0||s>=128||(e[s>>>5]|=1<<(s&31)>>>0)}return e}function ja(t,e=[],r=[]){let s=new Float32Array(Math.max(1,t.length)*40),n=new Uint32Array(s.buffer);return t.forEach((a,i)=>{let o=i*40;s.set(a,o),s.set(ak(a),o+16),e[i]&&n.set(ik(e[i]),o+32),s.set(r[i]||sk,o+36)}),s}function Ic(t,e){let[r,s,n]=e;return[t[0]*r+t[4]*s+t[8]*n+t[12],t[1]*r+t[5]*s+t[9]*n+t[13],t[2]*r+t[6]*s+t[10]*n+t[14]]}function zt(t,e){if(!e)return null;let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<8;s+=1){let n=Ic(t,[e[s&1?3:0],e[s&2?4:1],e[s&4?5:2]]);for(let a=0;a<3;a+=1)r[a]=Math.min(r[a],n[a]),r[a+3]=Math.max(r[a+3],n[a])}return r}function Ua(t){return t.every((e,r)=>e===ut[r])}var ok=0,ck=4294901759;function bh(t,e){let r=t>>>0,s=e>>>0;return r===ok?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:s?"feature":"board",occurrenceIndex:r-1,featureId:s}}function gh(t){let e=Array.from(t);if(e.length>ck)throw new RangeError("Too many occurrences for the pick target");let r=e.map(nk),s=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),n=e.map((o,c)=>s(o)&&o.key!=null?String(o.key):String(c));if(new Set(n).size!==n.length)throw new TypeError("Occurrence keys must be unique");let a=e.map(o=>s(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>s(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:r,keys:n,hiddenLayers:a,explode:i}}function mh(t,e,r,s,n){let a=(o,c)=>o===c||o?.length===c?.length&&o?.every((l,u)=>l===c[u]);return r.length>0&&a(t.occurrenceKeys,r)&&s.every((o,c)=>a(t.occurrenceHiddenLayers?.[c],o))&&n.every((o,c)=>a(t.occurrenceExplode?.[c],o))?e.every((o,c)=>a(t.occurrenceMatrices[c],o))?"none":!t.identityOnly&&!(e.length===1&&Ua(e[0]))?"moved":"all":"all"}function sn(t,e,r){let[s,n,a]=e,i=t[0]*s+t[4]*n+t[8]*a+t[12],o=t[1]*s+t[5]*n+t[9]*a+t[13],c=t[2]*s+t[6]*n+t[10]*a+t[14],l=t[3]*s+t[7]*n+t[11]*a+t[15];return!(l>0)||c<0||c>l?null:{x:r.x+(i/l*.5+.5)*r.width,y:r.y+(.5-o/l*.5)*r.height}}var Da=0;var yh=3,_c=4,DR=Object.freeze(["full","board","body","box"]),vr=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function za(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,r=e("boxPx",vr.boxPx),s=Math.max(r,e("boardPx",vr.boardPx)),n=Math.max(s,e("fullPx",vr.fullPx)),a=Math.min(1,Math.max(.05,e("keep",vr.keep)));return{fullPx:n,boardPx:s,boxPx:r,keep:a}}function Ga(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[r,s,n,a]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((u,f)=>u+l[f]),o=(c,l)=>c.map((u,f)=>u-l[f]);return[i(a,r),o(a,r),i(a,s),o(a,s),n,o(a,n)]}var nn=class{constructor(e,r,s,n=16777216){this.device=e,this.usage=r|wh.COPY_SRC|wh.COPY_DST,this.label=s,this.chunkBytes=n,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let s={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(s,null),s}place(e,r){let{size:s}=e,n=null;if(s<=this.chunkBytes/2)for(let o of this.chunks)o===r||o.dedicated||o.free.forEach((c,l)=>{c.size>=s&&(!n||c.size<n.range.size)&&(n={chunk:o,index:l,range:c})});let a,i;if(n)({chunk:a}=n),i=n.range.offset,n.range.size===s?a.free.splice(n.index,1):a.free[n.index]={offset:i+s,size:n.range.size-s};else{let o=s>this.chunkBytes/2,c=o?s:this.chunkBytes;a={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>s?[{offset:s,size:c-s}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(a),i=0}a.used+=s,a.live.add(e),this.usedBytes+=s,Object.assign(e,{buffer:a.buffer,offset:i,chunk:a})}write(e,r){this.device.queue.writeBuffer(e.buffer,e.offset,r)}free(e){let{chunk:r}=e;if(!(!r||!r.live.has(e))){if(this.release(r,e),e.chunk=null,!r.live.size){this.drop(r);return}!r.dedicated&&r.used<r.size*.5&&this.chunks.length>1&&this.repack(r)}}release(e,r){e.used-=r.size,e.live.delete(r),this.usedBytes-=r.size;let s=e.free,n=s.findIndex(a=>a.offset>r.offset);n<0&&(n=s.length),s.splice(n,0,{offset:r.offset,size:r.size}),n+1<s.length&&s[n].offset+s[n].size===s[n+1].offset&&(s[n].size+=s[n+1].size,s.splice(n+1,1)),n>0&&s[n-1].offset+s[n-1].size===s[n].offset&&(s[n-1].size+=s[n].size,s.splice(n,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let r=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let s of[...e.live]){let n={buffer:s.buffer,offset:s.offset};this.release(e,s),this.place(s,e),r.copyBufferToBuffer(n.buffer,n.offset,s.buffer,s.offset,s.size)}this.device.queue.submit([r.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,r)=>e+r.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},wh=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Rc=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),lk={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},dk=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Ae(t){if(!Rc.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function $e(t){return t.replace(dk,"")}function Nc(t){return an(t).map(e=>e.name).join("+")}function an(t=[]){let e=new Set;for(let r of t){if(!r?.name||!/^[a-z][a-z0-9-]*$/.test(r.name))throw new Error(`Bad shader feature name ${r?.name}`);if(e.has(r.name))throw new Error(`Shader feature ${r.name} given twice`);e.add(r.name)}return[...t].sort((r,s)=>r.name<s.name?-1:r.name>s.name?1:0)}function uk(t,e="shader"){for(let r of Rc){let s=Cc(t,r).length;if(s!==1)throw new Error(`${e}: hook ${r} appears ${s} times, expected once`)}xh(t,e)}function vh(t,e=[],r={}){let s=an(e);if(!s.length)return $e(t);let n=`${r.family||"shader"}${r.instanced?" (instanced)":""}`;uk(t,n);let a=t;for(let i of Rc){if(i==="fs-return"){let{start:f,end:p,indent:y,expression:h}=xh(a,n),d=s.reduce((b,g)=>g.fsReturn?g.fsReturn(b,r):b,h);a=`${a.slice(0,f)}${y}return ${d};
${a.slice(p)}`;continue}let o=lk[i],c=s.map(f=>f[o]?.(r)).filter(Boolean),[l]=Cc(a,i),u=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");a=`${a.slice(0,l.index)}${u}${a.slice(l.index+l[0].length)}`}return $e(a)}function Cc(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function xh(t,e){let[r]=Cc(t,"fs-return"),s=r.index+r[0].length,n=t.slice(s).match(/^([ \t]*)return (.+);\n/);if(!n)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:r.index,end:s+n[0].length,indent:n[1],expression:n[2]}}var Ka=64,fk=1,hk=0,Bc=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,Va=wa;function kh(t,e=0){let r=0;for(let a of Va(t))r=Math.max(r,a);let s=Ka,n=r+1;for(;s<n;)s*=2;return Math.max(s,Math.floor(e)||0)}function Mh(t,e){let r=Math.max(Ka,Math.floor(e)||0),s=new Uint32Array(r);s.fill(fk);for(let n of Va(t))n<r&&(s[n]=hk);return s}function pk(t){let e=Number(t.drillWidthMm)||0,r=Number(t.drillHeightMm)||e,s=Math.min(e,r),n=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),a=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(n-s)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(r>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:s/2e3,outerRadius:(s/2+a)/1e3,halfLength:Math.abs(e-r)/2e3,angle:Math.abs(e-r)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function Fc(t,e){let r=new Map((e||[]).map(s=>[Number(s.id),Number(s.thickness_mm)||0]));return(t||[]).map(s=>{let n=i=>Math.max(0,(r.get(Number(i))||0)/2-.001),a=s.startZMm>=s.endZMm?1:-1;return{...s,startZMm:s.startZMm+a*n(s.startLayerId),endZMm:s.endZMm-a*n(s.endLayerId)}})}var on=0,Oc=16,Pc=24,cn=32,Sh=48,Eh=Object.freeze({arrayStride:Sh,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:on,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:Oc,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:Pc,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:cn,format:"uint32x4"})])}),Lc=48,Ha=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,Ah=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function Th(t,e,r){let s=new ArrayBuffer(Math.max(r,t.length)*e),n=new DataView(s);return t.forEach((a,i)=>{let o=i*e,c=pk(a);n.setFloat32(o+on,c.x,!0),n.setFloat32(o+on+4,c.y,!0),n.setFloat32(o+on+8,c.drillRadius,!0),n.setFloat32(o+on+12,c.outerRadius,!0),n.setFloat32(o+Oc,c.startZ,!0),n.setFloat32(o+Oc+4,c.endZ,!0),n.setFloat32(o+Pc,c.halfLength,!0),n.setFloat32(o+Pc+4,c.angle,!0),n.setUint32(o+cn,c.netId,!0),n.setUint32(o+cn+4,c.objectId,!0),n.setUint32(o+cn+8,c.startLayerId,!0),n.setUint32(o+cn+12,c.endLayerId,!0)}),s}function Ih(t){return Th(t,Sh,0)}function _h(t){return Th(t,Lc,1)}var jc=t=>`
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
`,bk=Object.freeze([.231,.51,.965]),Wa=`const LIT_NET = vec3f(${bk.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,Rh=`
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
${Wa}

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

${jc(10)}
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
`,gk={compare:"always",passOp:"keep"},Xa=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:gk,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var ln=64,Uc=144,qa=16,dn=2048,Nh=48,mk=.51,Dc=6,Ch=`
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
${Wa}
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
${jc(7)}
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
  let first = (b.ids.w >> ${qa}u) & 31u;
  let last = (b.ids.w >> ${qa+5}u) & 31u;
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
  return vec4f(view.color.rgb * shade, ${mk});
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
const VIA = ${dn}u;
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
`,Bh=`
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
`;var Oh=`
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
${jc(3)}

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
`;var Ph=32,Ya=.6,yk=`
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
const PING: f32 = ${Ya.toFixed(3)};
${Wa}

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
`,$a=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:Ph,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let r=this.device.createShaderModule({label:"highlight",code:yk});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:r,entryPoint:"vs"},fragment:{module:r,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,r){if(this.targets&&this.width===e&&this.height===r)return this.targets;this.destroyTargets();let s=this.device.createTexture({label:"highlight-ids",size:[e,r],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),n=this.device.createTexture({label:"highlight-depth",size:[e,r],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=r,this.targets={ids:s,depth:n,bindGroups:new Map,idsView:s.createView(),depthView:n.createView()},this.targets}bindGroup(e,r){let s=this.targets,n=e||this.noNets,a=s.bindGroups.get(n);if(a?.netMask!==r){let i=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:s.idsView},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}}]});a={netMask:r,group:i},s.bindGroups.set(n,a)}return a.group}write({width:e,height:r,ping:s,scale:n,feature:a}){let i=new ArrayBuffer(Ph),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,r,1/e,1/r,s,n],0),c[6]=a>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var Vc=Object.freeze([.35,-.5,.8,0]);function xk(t){let[e,r,s]=Vc,n=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*r+t[i*4+2]*s),a=Math.hypot(...n)||1;return[...n.map(i=>i/a),0]}var It=256,zc=112,Ur="rg32uint",cs=It/4,kk=256,Gc={compare:"always",passOp:"zero"},Mk={compare:"always",passOp:"replace"},Sk={compare:"not-equal",passOp:"keep"},Ek={compare:"equal",passOp:"keep"},Uh="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",Dh=32,zh=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/Dh)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,ei=`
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
${Uh}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Bc}
${$s}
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
`,Ak=$e(ei),ti=`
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
${Uh}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Bc}
${$s}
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
`,Tk=$e(ti),qc=`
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
${$s}
${Ae("decl")}${Ha}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Ae("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${zh}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
`,Ik=$e(qc),Wc=`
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
${$s}
${Ae("decl")}${Ha}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Ae("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${zh}  let world = vec3f(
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
`,_k=$e(Wc);function Dr(t,e){return e.reduce((r,[s,n])=>{if(r.split(s).length!==2)throw new Error(`Shader variant anchor not found once: ${s.slice(0,60)}`);return r.replace(s,()=>n)},t)}var Xc=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],ri=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${Bu}fn netEmphasized(id: u32) -> bool {`]],Gh="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",Kh=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,$c=Dr(ei,[Xc,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${rn}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...ri,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Vh=$e($c),Yc=Dr(ti,[Xc,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${rn}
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
${Ae("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...ri,[Gh,Kh]]),Hh=$e(Yc),Rk=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,Fh="@group(0) @binding(1) var<uniform> draw: Draw;",si=[Fh,`${Fh}
${Rk}`],ni=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],qh=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Wh=Dr(ei,[si,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],ni]),Xh=Dr($c,[si,qh,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],ni]),$h=Dr(ti,[si,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],ni]),Yh=Dr(Yc,[si,qh,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],ni]),Jh=$e(Wh),Qh=$e(Xh),Zh=$e($h),ep=$e(Yh),Kc=64,Nk=6,Ck=`${Ah}
${rn}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function tp(t,e,r=[]){return Dr(t,[Xc,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[Ha,Ck],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...r])}var rp=tp(qc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...ri,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),sp=tp(Wc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...ri,[Gh,Kh]]),np=$e(rp),ap=$e(sp),ip=`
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
${rn}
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
`,op=`${ip}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Ae("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Ae("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,cp=$e(op),lp=`${ip}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ae("fs-begin")}${Ae("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,dp=$e(lp),Jc=`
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
`,Lh=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],o8=Object.freeze({main:Vh,pick:Hh,barrel:np,barrelPick:ap,box:cp,boxPick:dp,cull:Jc,component:Jh,componentInstanced:Qh,componentPick:Zh,componentPickInstanced:ep}),up=Object.freeze({main:{output:"color",single:ei,instanced:$c,world:["output.world","output.world"]},pick:{output:"pick",single:ti,instanced:Yc,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:qc,instanced:rp,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:Wc,instanced:sp,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Wh,instanced:Xh,world:["output.world","output.world"]},componentPick:{output:"pick",single:$h,instanced:Yh,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:op,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:lp,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),c8=Object.freeze(Object.keys(up));function Ja(t,e,r=[]){let s=up[t],n=s?.[e?"instanced":"single"];if(!n)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return vh(n,r,{family:t,instanced:e,output:s.output,world:s.world[e?1:0]})}var l8=Object.freeze({main:Ak,pick:Tk,barrel:Ik,barrelPick:_k,mainInstanced:Vh,pickInstanced:Hh,barrelInstanced:np,barrelPickInstanced:ap,component:Jh,componentInstanced:Qh,componentPick:Zh,componentPickInstanced:ep,box:cp,boxPick:dp,cull:Jc}),Bk=new Float32Array(256),xr=class t{static async create(e,{sampleCount:r=4}={}){if(!navigator.gpu)throw ca();let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let n=s.features.has("depth32float-stencil8"),a=await s.requestDevice(n?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,a,{stencil:n,sampleCount:r})}constructor(e,r,{shareFrom:s=null,stencil:n=!1,sampleCount:a=1}={}){if(this.canvas=e,this.device=r,this.shareFrom=s,this.stencil=s?s.stencil:!!n,this.sampleCount=s?s.sampleCount:a===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!s,this.occurrenceBase=0,s?(this.context=s.context,this.format=s.format):(r.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),r.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=kk,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*cs),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=r.createBuffer({size:zc,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=s?r.createBuffer({label:"analytic-globals",size:zc,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=r.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...ut]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,ja(this.occurrenceMatrices)),this.barrelRecordBuffer=r.createBuffer({label:"barrel-records",size:Lc,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=r.createBuffer({label:"component-placements",size:Kc,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.cullStale=!0,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...vr},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],s)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=s[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(zc),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(It/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=Ka,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=Xs,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),s&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let r=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=r;let s=this.vertexBuffers=[{arrayStride:20,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,r){let s=this.pipelineLayout,n=this.vertexBuffers,a=(c,l)=>this.makePipeline(s,e,this.format,n,`${c}${r}`,l),i=a("main",{stencil:Gc,blend:!1}),o=a("main-blend");return{main:i,mark:this.stencil?a("main-mark",{stencil:Mk,blend:!1}):i,blend:o,translucent:a("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?a("mask",{stencil:Sk}):o,maskCovered:this.stencil?a("mask-covered",{stencil:Ek,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let r=new Uint32Array(e*5);r.set(this.slotArgs);let s=new Uint32Array(e).fill(4);s.set(this.slotClasses),this.slotArgs=r,this.slotClasses=s,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:r.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,r),this.device.queue.writeBuffer(this.classesBuffer,0,s),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.cullStale=!0,this.bundleCache?.clear()}setSlot(e,r,s){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=r,this.slotClasses[e]=s,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,r){let s=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return s>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(s,e,r),s}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:r,keys:s,hiddenLayers:n,explode:a}=gh(e??[ut]),i=mh(this,r,s,n,a);if(i!=="none"){if(this.occurrenceMatrices=r,this.occurrenceKeys=s,this.occurrenceHiddenLayers=n,this.occurrenceExplode=a,this.identityOnly=!this.alwaysInstanced&&r.length===1&&Ua(r[0]),this.identityOnly||this.ensureInstancedPipelines(),r.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(r.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),r.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,ja(r,n,a)),i==="moved"){this.invalidate();return}this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(_c)),this.cullStale=!0,this.selectedOccurrence>=r.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((r,s)=>[...e?.[s]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((r,s)=>e?.[s]?[...e[s]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,ja(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let r of this.entries)r.innerCopper&&(r.drawClass=jh(r,e),this.setSlot(r.slot,r.indexCount,r.drawClass));this.cullStale=!0,this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.cullStale=!0,this.invalidate()}setLodThresholds(e){this.lodThresholds=za({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let r=this.occurrenceMatrices[0];return Ua(r)?e:Yt(e,r)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.cullStale=!0,this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,r=this.shareFrom?.cull,s=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),n=r?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...s("read-only-storage")},{binding:2,...s("storage")},{binding:3,...s("storage")},{binding:4,...s("storage")},{binding:5,...s("storage")},{binding:6,...s("read-only-storage")}]}),a=r&&{layout:n,classify:r.classify,writeArgs:r.writeArgs};if(!a){let i=this.createShaderModule(Jc,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[n]});a={layout:n,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...a,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(_c)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],r=[],s=[];e.forEach(([l,u],f)=>{for(let y of u)r.push(...y,...l);let p=f*4;s.push(p,p+1,p+2,p,p+2,p+3)});let n=new Float32Array(r),a=new Uint16Array(s),i=this.device.createBuffer({label:"box-vertices",size:n.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:a.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,n),this.device.queue.writeBuffer(o,0,a);let c=this.device.createBuffer({size:It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:a.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(It/4)},this.setSlot(1,a.length,3)}writeBoxDraw(){let e=this.box.scratch,[r,s,n,a,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([a-r,i-s,o-n,0],4),e.set([r,s,n,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,r){let s=this.cull,n=new Float32Array(s.scratch),a=new Uint32Array(s.scratch);n.fill(0),Ga(r.matrix).forEach((d,b)=>n.set(d,b*4));let i=r.lod;i&&n.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];n.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:u,keep:f}=this.lodThresholds;n.set([i?.pixelScale||0,c,u,f],36);let p=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?Da+1:0;a.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,p,this.nextSlot],40),a[44]=this.barrels?.instanceCount||0,n[45]=l,this.device.queue.writeBuffer(s.uniform,0,s.scratch),e.clearBuffer(s.counters);let y=e.beginComputePass({label:"cull"});y.setBindGroup(0,s.bindGroup),y.setPipeline(s.classify),y.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),y.setPipeline(s.writeArgs),y.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),y.end(),this.cullStale=!1;let h=performance.now();return!s.reading&&h-s.readAt>250?(e.copyBufferToBuffer(s.counters,0,s.readback,0,16),s.readAt=h,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let r=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[s,n,a,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:s,board:n-s,body:a-n,box:i,culled:Math.max(0,r-a-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:r,board:s,body:n,box:a}=this.cullCounts;return e===5?r+s+n:e===0?r+s:e===1?r:e===2?(r+s)*(this.barrels?.instanceCount||0):a}targetMemoryBytes(){let e=(this.canvas?.width||0)*(this.canvas?.height||0),r=this.stencil?8:4,s=this.sampleCount||1,n=r*s+(s>1?4*s+r:0)+8;return e*n}gpuMemoryBytes(){let e=0;for(let r of this.entries)r.sharedKey||(e+=(r.vertexAllocation?.size||0)+(r.indexAllocation?.size||0));if(!this.shareFrom&&this.sharedAllocations)for(let r of this.sharedAllocations.values())e+=(r.vertexAllocation?.size||0)+(r.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let r of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.placementBuffer,this.drawSlotBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=r?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.targetMemoryBytes(),e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},r=0,s=0;for(let l of this.entries){let u=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;r+=u,s+=f;let p=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[p]=(e[p]||0)+u+f}let n=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,u)=>l+(u?.size||0),0),a=[this.occurrenceBuffer,this.placementBuffer,this.drawSlotBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,u)=>l+(u?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:r,index:s,geometry:e,barrels:n,occurrences:a,analytic:o,mesh:c,targets:this.targetMemoryBytes(),entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,r,s=this.sampleCount){let n=this.activeSampleCount;this.activeSampleCount=s;try{let a=this.pipelineLayout,i=Nc(r),o=p=>Ja(p,e,r),c=i?`+${i}`:"",l=s!==this.sampleCount?`-s${s}`:"",u=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),u),pick:this.makePipeline(a,o("pick"),Ur,this.vertexBuffers,`pick${u}`),barrel:this.makeBarrelPipeline(a,o("barrel"),this.format,`barrel${u}`,!e),barrelPick:this.makeBarrelPipeline(a,o("barrelPick"),Ur,`barrel-pick${u}`,!e)};return e&&(f.box=this.makePipeline(a,o("box"),this.format,Lh,`box${c}${l}`),f.boxPick=this.makePipeline(a,o("boxPick"),Ur,Lh,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:an(r),key:i,sampleCount:s}),f}finally{this.activeSampleCount=n}}setShaderFeatures(e=[]){let r=an(e),s=Nc(r);s!==this.shaderFeatureKey&&(this.shaderFeatures=r,this.shaderFeatureKey=s,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,r=this.activeSampleCount||this.sampleCount){let s=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),r===s.sampleCount){if(!this.shaderFeatureKey)return e?s.instancedPipelines:s.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=s.featurePipelineSets.get(i);return o||(o=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(i,o)),o}let n=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${r}`,a=s.featurePipelineSets.get(n);return a||(a=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(n,a)),a}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,r,s){e.setBindGroup(0,r.bindGroup);let n=r.vertexAllocation,a=r.indexAllocation;e.setVertexBuffer(0,n.buffer,n.offset,n.size),e.setIndexBuffer(a.buffer,r.indexFormat,a.offset,a.size),s?e.drawIndexedIndirect(this.argsBuffer,r.slot*20):e.drawIndexed(r.indexCount,r.placementCount||1)}drawBarrels(e,r,s,n){e.setPipeline(r),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),s?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,n)}drawBox(e,r){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(r),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let s=Ou(this.occurrenceEmphasis);this.emphasisStride=s.stride,e=s.data}else this.emphasisStride=0,e=Ru(this.emphasizedNetIds,this.netMaskCapacity,Js,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let s=this.netMaskCapacity;for(;s<e.length;)s*=2;this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()}let r=new Uint32Array(this.netMaskCapacity);r.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,r)}setOccurrenceEmphasis(e,{dimCopper:r=!1}={}){let s=Array.isArray(e)&&e.some(n=>n&&n.size);this.occurrenceEmphasis=s?e.map(n=>n&&n.size?new Map(n):null):null,this.dimCopper=!!r,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=Ys(e),this.netColorSlots=Nu(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let r=_u(this.emphasizedNetIds,this.netMaskCapacity);r!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*It);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,r=new Float32Array(e*cs);r.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=r,this.drawStagingU32=new Uint32Array(r.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let r=1/0,s=-1;for(let n of e)r=Math.min(r,n.drawSlot),s=Math.max(s,n.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,r*It,this.drawStaging,r*cs,(s-r+1)*cs)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,r=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:r,size:It}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=Mh(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=Va(e);let r=kh(this.hiddenFeatureIds,this.featureMaskCapacity);r!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=r,this.featureMaskBuffer=this.createFeatureMaskBuffer(r),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,r=!0){let s={format:this.depthFormat,depthWriteEnabled:r,depthCompare:"greater"};return this.stencil&&e&&(s.stencilFront=e,s.stencilBack=e),s}makePipeline(e,r,s,n,a,i={}){let o=this.createShaderModule(r,a);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:n},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:s,blend:s===Ur||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(s)}})}makeBarrelPipeline(e,r,s,n,a=!0){let i=this.createShaderModule(r,n);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...a?[Eh]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:s,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(s)}})}samplesFor(e){return e===Ur?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,r){let s=this.device.createShaderModule({label:`pcb-${r}`,code:e});return typeof s.getCompilationInfo=="function"&&s.getCompilationInfo().then(n=>{let a=[...n.messages||[]];if(a.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${r}`);for(let i of a)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),s}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===r&&this.canvas.height===s)return;this.canvas.width=r,this.canvas.height=s,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let n=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[r,s],format:this.depthFormat,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=n>1?this.device.createTexture({label:"color-msaa",size:[r,s],format:this.format,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=n>1?this.device.createTexture({label:"pick-depth",size:[r,s],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=n>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[r,s],format:Ur,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,r){let s=this.shareFrom||this,n=r?.shareKey||null,a=this.arenas(),i,o,c,l,u,f,p=null,y=n?s.sharedAllocations?.get(n):null,h=y?null:e.packed||os(e),d=e.packed?.indexCount??e.indices?.length;if(y&&y.indexCount===d)y.refs+=1,i=y.vertexAllocation,o=y.indexAllocation,c=y.indexFormat,l=y.indexCount,u=y.quantMin,f=y.quantSize,p=n;else{let v=h||e.packed||os(e);i=a.vertex.alloc(v.vertices.byteLength),a.vertex.write(i,v.vertices),o=a.index.alloc(v.indices.byteLength),a.index.write(o,v.indices),c=v.indexFormat,l=v.indexCount,u=v.quantMin,f=v.quantSize,n&&!y&&(s.sharedAllocations??=new Map,s.sharedAllocations.set(n,{vertexAllocation:i,indexAllocation:o,indexFormat:c,indexCount:l,quantMin:u,quantSize:f,refs:1}),p=n)}let b=this.allocateDrawSlot(),g=this.makeBindGroup(this.drawSlotBuffer,b*It),m=jh(r,this.innerCopperAtFull),w={...r,sharedKey:p,drawClass:m,slot:this.allocSlot(l,r.placements?Nk|r.placements<<3:m),placementCount:r.placements||0,placementBase:0,bounds:e.bounds||r.bounds||null,id:this.nextEntryId++,vertexAllocation:i,indexAllocation:o,quantMin:u,quantSize:f,indexFormat:c,indexCount:l,drawSlot:b,bindGroup:g};return this.entries.push(w),this.cullStale=!0,this.bundleCache.clear(),this.invalidate(),w}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new nn(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new nn(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let r=s=>s.chunks.reduce((n,a)=>n+a.free.filter(i=>i.offset+i.size<a.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:r(e.vertex)+r(e.index)}}ghostPipeline(e,r){let s=this.componentPipelines(e),n=r?"ghost":"bakedGhost";if(!s[n]){let a=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=a.sampleCount}=a.pipelineSetKinds.get(e),u=a.activeSampleCount;a.activeSampleCount=l;try{s[n]=a.makePipeline(a.pipelineLayout,Ja(r?"component":"main",i,o),a.format,a.vertexBuffers,`${r?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==a.sampleCount?`-s${l}`:""}`,{stencil:Gc,depthWrite:!1})}finally{a.activeSampleCount=u}}return s[n]}componentPipelines(e){let r=this.shareFrom||this,s=r.componentPipelineSets.get(e);if(!s){let{instanced:n,features:a,key:i,sampleCount:o=r.sampleCount}=r.pipelineSetKinds.get(e),c=r.pipelineLayout,l=r.vertexBuffers,u=Ja("component",n,a),f=Ja("componentPick",n,a),p=`${n?"-instanced":""}${i?`+${i}`:""}${o!==r.sampleCount?`-s${o}`:""}`,y=r.activeSampleCount;r.activeSampleCount=o;try{s={main:r.makePipeline(c,u,r.format,l,`component${p}`,{stencil:Gc,blend:!1}),blend:r.makePipeline(c,u,r.format,l,`component-blend${p}`),pick:r.makePipeline(c,f,Ur,l,`component-pick${p}`)}}finally{r.activeSampleCount=y}r.componentPipelineSets.set(e,s)}return s}addInstancedPrimitives(e){let r=e.map(({primitive:s,placements:n,metadata:a})=>{let i=this.addPrimitive(s,{...a,placements:n.length});return i.placementRecords=n,i});return this.writePlacements(),r}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),r=e.reduce((o,c)=>o+c.placementRecords.length,0),s=new ArrayBuffer(Math.max(1,r)*Kc),n=new Float32Array(s),a=new Uint32Array(s),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(Kc/4);n.set(c.rows,l),a[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<s.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,s),this.invalidate()}removeEntries(e){if(!e?.length)return;let r=this.shareFrom||this,s=new Set(e.map(n=>n.id));for(let n of e){let a=this.arenas();if(n.sharedKey&&r.sharedAllocations?.has(n.sharedKey)){let i=r.sharedAllocations.get(n.sharedKey);i.refs-=1,i.refs<=0&&(r.sharedAllocations.delete(n.sharedKey),i.vertexAllocation&&a.vertex.free(i.vertexAllocation),i.indexAllocation&&a.index.free(i.indexAllocation))}else n.vertexAllocation&&a.vertex.free(n.vertexAllocation),n.indexAllocation&&a.index.free(n.indexAllocation);this.freeDrawSlots.push(n.drawSlot),n.slot!=null&&(this.setSlot(n.slot,0,4),this.freeSlots.push(n.slot))}this.entries=this.entries.filter(n=>!s.has(n.id)),e.some(n=>n.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let r=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(r,{timeout:250}):setTimeout(r,16)}dispose(){this.disposed=!0,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let r=Dh,s=[],n=[],a=(d,b,g)=>{let m=s.length/7;for(let w=0;w<r;w+=1){let v=Math.PI*2*(w+.5)/r,x=Math.cos(v),A=Math.sin(v),[S,T,R]=g(x,A);s.push(x,A,b,S,T,R,d)}return m},i=(d,b)=>{for(let g=0;g<r;g+=1){let m=(g+1)%r;n.push(d+g,d+m,b+m,d+g,b+m,b+g)}};for(let d of[0,1]){let b=d?(g,m)=>[-g,-m,0]:(g,m)=>[g,m,0];i(a(d,0,b),a(d,1,b))}for(let[d,b]of[[0,1],[1,-1]]){let g=()=>[0,0,b];i(a(0,d,g),a(2,d,g))}let o=new Float32Array(s),c=new Uint16Array(n),l=Ih(e),u=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),p=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(u,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(p,0,l);let y=_h(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:y.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,y);let h=this.device.createBuffer({size:It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:u,indexBuffer:f,instanceBuffer:p,indexCount:c.length,instanceCount:e.length,drawBuffer:h,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let r=!this.layerOffsetsUploaded,s=Math.min(256,e.length);if(!r){for(let n=0;n<s;n+=1)if(e[n]!==this.lastLayerOffsets[n]){r=!0;break}}if(r){this.lastLayerOffsets.fill(0);for(let n=0;n<s;n+=1)this.lastLayerOffsets[n]=e[n];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:r,layerOffsets:s}=e;this.resize(),this.uploadLayerOffsetsIfChanged(s);let n=this.context.getCurrentTexture().createView(),a=0,i=0,o=!!(e.highlight&&r.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&r.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),u=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{r.forEach((f,p)=>{let y=this.device.createCommandEncoder(),h=!this.identityOnly&&this.encodeCull(y,f),d=y.beginRenderPass({colorAttachments:[this.colorAttachment(n,p===0,p===r.length-1)],depthStencilAttachment:this.depthAttachment()}),b=Za(f.viewport,this.canvas.width,this.canvas.height);d.setViewport(b.x,b.y,b.width,b.height,0,1),d.setScissorRect(b.x,b.y,b.width,b.height),this.analytic&&(this.analytic.viewport=b);let g=this.encodeDraws(d,f,c);a+=g.triangles,i+=g.draws,d.end(),this.device.queue.submit([y.finish()]),h&&this.readCullCounts()})}finally{this.activeSampleCount=u}this.frameStats={triangles:Math.round(a),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e,r=this){let[s]=e.panels,{width:n,height:a}=this.canvas;r.highlightPass||=new $a(r);let i=r.highlightPass,o=i.ensure(n,a),c=Za(s.viewport,n,a),l=this.canvas.clientWidth?n/this.canvas.clientWidth:1,u=Math.ceil(Lk*l),f=this.highlightBox(e),p=f===void 0?c:f&&Dk(f,this.analyticView(s.matrix),c,u);if(!p){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let y=this.device.createCommandEncoder({label:"highlight"}),h={view:o.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(h,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let d=y.beginRenderPass({colorAttachments:[{view:o.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:h});d.setViewport(c.x,c.y,c.width,c.height,0,1),d.setScissorRect(p.x,p.y,p.width,p.height),this.analytic&&(this.analytic.viewport=c);let b=this.encodeHighlightIds(d,s,e);d.end(),this.frameStats.highlightDraws=b+1,this.frameStats.highlightPixels=p.width*p.height;let g=e.xray?0:e.selectedFeatureId||0;i.write({width:n,height:a,ping:e.pingAge??99,scale:l,feature:g});let m=y.beginRenderPass({colorAttachments:[{view:r.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});m.setScissorRect(p.x,p.y,p.width,p.height),m.setPipeline(i.pipeline),m.setBindGroup(0,i.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),m.draw(3),m.end(),this.device.queue.submit([y.finish()])}litNets(e){let r=new Set(this.occurrenceEmphasis?this.occurrenceEmphasis[0]?.keys():this.emphasizedNetIds);return e&&r.add(Number(e)),r}selectedEntries(e,r=null){return e?this.entries.filter(s=>s.kind==="component"&&(s.placementRecords?s.placementRecords.some(n=>n.featureId===e):!r||!s.bounds||jk(s.bounds,r))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let r=null;for(let s of this.selectedEntries(e.selectedFeatureId,null)){if(!s.placementRecords||!s.bounds)return;for(let n of s.placementRecords){if(n.featureId!==e.selectedFeatureId)continue;let a=Uk(n.rows,s.bounds);r=r?[0,1,2].map(i=>Math.min(r[i],a[i])).concat([3,4,5].map(i=>Math.max(r[i],a[i]))):a}}return r}encodeHighlightIds(e,r,s){if(this.writeGlobals(r.matrix,s.activeNetId,r.layerId,s.time,s.selectedFeatureId),s.xray){if(!this.analytic)return 0;let o=r.layerId?new Set([r.layerId]):s.visibleLayers;return this.analytic.encodeInto(e,s.layerOffsets,o,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(s.activeNetId),o)})}let{pipelines:n,indirect:a}=this.drawSet(),i=this.selectedEntries(s.selectedFeatureId,s.selectedBox).filter(o=>this.visible(o,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,!1,s.visibleTileIds));for(let o of i)this.writeDraw(o,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,o,a);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let r=[];for(let s of e.visibleLayers||[]){let n=this.analytic.layerZ(Number(s));n!==null&&r.push({layerId:Number(s),offset:e.compareOffsets?.get(s)||e.compareOffsets?.get(Number(s))||[0,0,0],z:n})}return r}encodeFlatLayers(e,r,s,n,a){let i=new Map(s.map(l=>[l.layerId,l])),o={matrix:r,flat:i,isolateNet:n,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,Bk,new Set(i.keys()),a,o)}finally{this.innerCopperMode=c}}renderInto(e,r,s){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let n=this.device.createCommandEncoder({label:"inset"}),a={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=n.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:a}),o=Za(r.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,r,s);return i.end(),this.device.queue.submit([n.finish()]),c}encodeDraws(e,r,{activeNetId:s,selectedFeatureId:n,time:a,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:u,boardOpacity:f,isolateNet:p,compareMode:y=!1,compareOffsets:h=new Map,layerAlphas:d=null,visibleTileIds:b=null,layerOffsets:g=null,xray:m=!1,xrayParts:w=null,selectionOutline:v=!1,interactive:x=!1,quiet:A=!1,haze:S,faintFaces:T,deferNets:R=!1}){let _=0,I=0,C=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(r.matrix,s,r.layerId,a,v?0:n),this.relief?.ready&&!y)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,r.matrix)};let{pipelines:N,indirect:B,barrelInstances:P}=this.drawSet(),F=!l||!!(s||this.netHighlightActive),H=!!(m&&!y),$=y||!!h?.size||!!d?.size,j=this.drawStateCache,D=(le,Z)=>{if(!Z)return le===null;if(!le||le.length!==Z.size)return!1;for(let O=0;O<le.length;O+=1)if(!Z.has(le[O]))return!1;return!0},se=!$&&j!==null&&j.version===this.version&&j.panelLayer===r.layerId&&j.showBoard===o&&j.showComponents===c&&j.hidePaste===F&&j.ghosting===H&&j.componentOpacity===u&&j.boardOpacity===f&&j.isolateNet===p&&D(j.visibleLayers,i)&&j.visibleTileIds===b&&j.xrayParts===w&&j.layerOffsetsVersion===this.layerOffsetsVersion&&j.indirect===B&&j.shaderFeatureKey===this.shaderFeatureKey&&j.sampleCount===(this.activeSampleCount||this.sampleCount),Y,te,W,be,ue=null;if(se)({visibleEntries:Y,ghostEntries:te,opaqueEntries:W,blendedEntries:be,opaqueBundle:ue}=j);else{Y=this.entries.filter(Z=>this.visible(Z,r.layerId,i,o,c,u,y,b)&&!(F&&Z.boardRole==="paste")&&!(Z.side&&this.hiddenBoardLayers?.has(`${Z.boardRole}:${Z.side}`))),te=H?Y.filter(Z=>Z.kind==="component"&&(!w||!Z.placementRecords||Z.placementRecords.some(O=>w.has(O.featureId)))):[];let le=Z=>Z.kind==="component"&&u<.999||Z.kind==="board"&&Z.boardRole!=="paste"&&f<.999||d!=null&&(d.get(Z.layerId)??1)<.999;W=Y.filter(Z=>!Qa(Z)&&!le(Z)&&!(H&&Z.kind==="component")).sort((Z,O)=>+!!Z.stencilMark-+!!O.stencilMark),be=Y.filter(Z=>(Qa(Z)||le(Z))&&!(H&&Z.kind==="component")).sort((Z,O)=>Qa(Z)-Qa(O));for(let Z of Y)this.writeDraw(Z,s,u,f,p,y,h.get(Z.layerId),d?.get(Z.layerId)??1);this.flushDraws(Y),W.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(ue=this.renderBundle(W,r.layerId)),$?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:r.layerId,showBoard:o,showComponents:c,hidePaste:F,ghosting:H,componentOpacity:u,boardOpacity:f,isolateNet:p,visibleLayers:i?[...i]:null,visibleTileIds:b,xrayParts:w,layerOffsetsVersion:this.layerOffsetsVersion,indirect:B,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:Y,ghostEntries:te,opaqueEntries:W,blendedEntries:be,opaqueBundle:ue}}ue?e.executeBundles([ue]):this.drawEntries(e,W,N,B);for(let le of Y)_+=le.indexCount/3*this.countFor(le.drawClass)*(le.placementCount||1);if(I+=Y.length,this.analytic&&!y&&(C={matrix:this.analyticView(r.matrix),showBoard:o,boardOpacity:f,hidePaste:F,isolateNet:p,panelLayer:r.layerId,assemblyOpacity:l?1:u,hiddenBoardLayers:this.hiddenBoardLayers,xray:m,litNets:m?this.litNets(s):null,quiet:A,haze:S,faintFaces:T,interactive:!!x},I+=this.analytic.encodeInto(e,g,r.layerId?new Set([r.layerId]):i,!1,C),I+=this.analytic.encodeBarrels(e,g,C.matrix),I+=this.analytic.encodeArrows(e)),this.analytic&&y){let le=this.analyticFlatLayers({compareMode:y,visibleLayers:i,compareOffsets:h});le.length&&(I+=this.encodeFlatLayers(e,r.matrix,le,p,!1))}if(!y&&this.barrels&&!this.analytic?.hasBarrels()&&(r.layerId===0||i.has(r.layerId))&&(this.writeBarrelDraw(p),this.drawBarrels(e,N.barrel,B,P),_+=this.barrels.indexCount/3*this.countFor(2),I+=1),B&&!y&&(this.drawBox(e,N.box),_+=12*this.countFor(3),I+=1),C&&(I+=this.analytic.encodeGhostBarrels(e),I+=this.analytic.encodeBlended(e,g,r.layerId?new Set([r.layerId]):i,C)),this.drawBlended(e,be,N,B),te.length)for(let le of te)e.setPipeline(this.ghostPipeline(N,!!le.placementCount)),this.drawEntry(e,le,B);if(C&&(this.netContext=C),m&&C&&!R&&(I+=this.analytic.encodeNetOnTop(e,g,r.layerId?new Set([r.layerId]):i,C)),this.meshOverlay?.shown&&!y){let le=this.meshOverlay.encode(e,this.analyticView(r.matrix),g,r.layerId?new Set([r.layerId]):i);_+=le.triangles,I+=le.draws}return{triangles:_,draws:I}}encodeNets(e,r,{xray:s,visibleLayers:n,layerOffsets:a}){return!s||!this.analytic||!this.netContext?.litNets?.size?0:this.analytic.encodeNetOnTop(e,a,r.layerId?new Set([r.layerId]):n,this.netContext)}picksBody(e){return!!(this.analytic&&e.showBoard&&!e.compareMode&&(e.boardOpacity??1)>=.999)}encodeBodyPick(e,r,s){this.writeGlobals(r.matrix,s.activeNetId,r.layerId,performance.now()/1e3,s.selectedFeatureId),this.analytic.encodeBodyPick(e,s.layerOffsets,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:s.isolateNet,showBoard:!0,boardOpacity:s.boardOpacity})}colorAttachment(e,r=!0,s=!0,n=this.colorTargetView||this.colorTarget?.createView()){let a={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:r?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?a:{...a,view:n,resolveTarget:e,storeOp:s?"discard":"store"}}insetColorView(e,r){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==r){this.insetColor?.texture.destroy();let s=this.device.createTexture({label:"inset-msaa",size:[e,r],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:s,view:s.createView(),width:e,height:r}}return this.insetColor.view}}depthAttachment(e=!1){let n={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),n}drawEntries(e,r,s,n){let a=null;for(let i of r){let o=i.placementCount?this.componentPipelines(s).main:i.stencilMark?s.mark:s.main;o!==a&&(e.setPipeline(o),a=o),this.drawEntry(e,i,n)}}drawBlended(e,r,s,n){for(let a of r)if(a.boardRole==="soldermask"&&a.kind==="board")e.setPipeline(s.mask),this.drawEntry(e,a,n),s.maskCovered&&(e.setPipeline(s.maskCovered),this.drawEntry(e,a,n));else{let i=a.translucent?s.translucent??s.blend:s.blend;e.setPipeline(a.placementCount?this.componentPipelines(s).blend:i),this.drawEntry(e,a,n)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,r,s,n,a,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&s.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?r===0&&s.has(e.layerId):e.kind==="board"?r===0&&n:e.kind==="component"?r===0&&a&&i>.001:r?e.layerId===r:s.has(e.layerId)}writeGlobals(e,r,s,n,a=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,r||0,!0),c.setUint32(68,s||0,!0),c.setFloat32(72,n,!0),c.setFloat32(76,r||this.netHighlightActive?1:0,!0),c.setUint32(80,a||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(Vc,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?xk(l):Vc,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,r,s,n=1,a=!1,i=!1,o=null,c=1){let l=e.drawSlot*cs,u=this.drawStaging;u.fill(0,l,l+cs);let f=e.color||e.material.baseColor;u[l]=f[0],u[l+1]=f[1],u[l+2]=f[2],u[l+3]=f.length>3?f[3]:1,u[l+4]=e.material.metallic||0,u[l+5]=e.material.roughness??.72,u[l+6]=e.opacityScale!=null?s:0,u[l+7]=Ok[e.drawClass]??1;let p=Fk(e);u[l+8]=o?.[0]||0,u[l+9]=o?.[1]||0,u[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+p,u[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let y=Number.isFinite(f?.[3])?f[3]:1,h=e.kind==="component"?s*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?n*Pk(e,y):c,d=e.kind==="copper"?1:e.kind==="component"?2:0,b=a?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(u[l+12]=d,u[l+13]=h,u[l+14]=b,u[l+15]=i?1:0,e.placementCount){let w=this.drawStagingU32;w[l+16]=e.placementBase,w[l+17]=e.placementCount}let g=e.quantMin,m=e.quantSize;u[l+20]=g[0],u[l+21]=g[1],u[l+22]=g[2],u[l+24]=m[0],u[l+25]=m[1],u[l+26]=m[2]}writeBarrelDraw(e=!1){let r=this.barrelDrawScratch;r.fill(0),r.set(this.barrelColor,0),r.set([.75,.32,0,0],4),r.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,r)}renderBundle(e,r){let s=this.activeSampleCount||this.sampleCount,{pipelines:n,indirect:a}=this.drawSet(s),{vertex:i,index:o}=this.arenas(),c=`${r}:${a?"indirect":"single"}:${this.shaderFeatureKey}:s${s}:${i.generation}.${o.generation}:${e.map(p=>p.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let u=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:s});this.drawEntries(u,e,n,a);let f=u.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,r,s,n){let a=this.pickSerial.then(async()=>{if(n.xray){let i=await this.performPick(e,r,s,{...n,isolateNet:!0,showComponents:!1});if(i.kind==="analytic")return i}return this.performPick(e,r,s,n)});return this.pickSerial=a.catch(()=>0),a}async performPick(e,r,s,n){this.resize();let a=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s)));this.uploadLayerOffsetsIfChanged(n.layerOffsets);let o=this.device.createCommandEncoder();!this.identityOnly&&this.cullStale&&this.encodeCull(o,e);let c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=Za(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(a,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,n),c.end(),this.readPick(o,a,i)}encodePick(e,r,s){if(this.relief?.ready&&!s.compareMode)return;this.writeGlobals(r.matrix,s.activeNetId,r.layerId,performance.now()/1e3,s.selectedFeatureId);let{pipelines:n,indirect:a,barrelInstances:i}=this.drawSet();e.setPipeline(n.pick);let o=[];for(let c of this.entries)this.visible(c,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,s.compareMode,s.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,s.compareMode,s.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,c,a);if(!s.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(s.isolateNet),this.drawBarrels(e,n.barrelPick,a,i)),a&&!s.compareMode&&this.drawBox(e,n.boxPick),this.analytic&&!s.compareMode){let c=r.layerId?new Set([r.layerId]):s.visibleLayers;this.analytic.encodeInto(e,s.layerOffsets,c,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:s.isolateNet,showBoard:s.showBoard,quiet:s.quiet}),this.analytic.encodeBarrels(e,s.layerOffsets,this.analyticView(r.matrix),!0)}if(this.analytic&&s.compareMode){let c=this.analyticFlatLayers(s);c.length&&this.encodeFlatLayers(e,r.matrix,c,s.isolateNet,!0)}}async readPickPixel(e,r,s){let n=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:r,y:s}},{buffer:n,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await n.mapAsync(GPUMapMode.READ);let a=new DataView(n.getMappedRange());return[a.getUint32(0,!0),a.getUint32(4,!0)]}finally{n.mapState==="mapped"&&n.unmap(),n.destroy()}}async readPick(e,r,s,n=this){let[a,i]=await this.readPickPixel(e,r,s);return this.decodePickTexel(a,i,n)}decodePickTexel(e,r,s=this){if(s.analytic&&e&2147483648&&r)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:r-1,occurrenceKey:null};let n=bh(e,r);return{...n,occurrenceKey:n.occurrenceIndex>=0?s.occurrenceKeys[n.occurrenceIndex]??null:null}}},Ok=Object.freeze({0:1,1:0,5:2});function jh(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function Qa(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function Pk(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function Fk(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,s=(e?(e[2]+e[5])*.5:0)<0?-1:1,n=t.boardRole==="silkscreen"?35e-6:18e-6;return s*n}function Za(t,e,r){let s=Math.max(0,Math.min(e-1,Math.floor(t.x))),n=Math.max(0,Math.min(r-1,Math.floor(t.y)));return{x:s,y:n,width:Math.max(1,Math.min(e-s,Math.floor(t.width))),height:Math.max(1,Math.min(r-n,Math.floor(t.height)))}}var Lk=28;function jk(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function Uk(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s of[e[0],e[3]])for(let n of[e[1],e[4]])for(let a of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*s+t[i*4+1]*n+t[i*4+2]*a+t[i*4+3];r[i]=Math.min(r[i],o),r[i+3]=Math.max(r[i+3],o)}return r}function Dk(t,e,r,s=0){let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let p of[t[0],t[3]])for(let y of[t[1],t[4]])for(let h of[t[2],t[5]]){let d=e[3]*p+e[7]*y+e[11]*h+e[15];if(!(d>1e-9))return r;let b=r.x+((e[0]*p+e[4]*y+e[8]*h+e[12])/d+1)*.5*r.width,g=r.y+(1-(e[1]*p+e[5]*y+e[9]*h+e[13])/d)*.5*r.height;n=Math.min(n,b),i=Math.max(i,b),a=Math.min(a,g),o=Math.max(o,g)}let c=Math.max(r.x,Math.floor(n-s)),l=Math.max(r.y,Math.floor(a-s)),u=Math.min(r.x+r.width,Math.ceil(i+s)),f=Math.min(r.y+r.height,Math.ceil(o+s));return u<=c||f<=l?null:{x:c,y:l,width:u-c,height:f-l}}function gp(t,e,r,s){let{right:n,up:a,back:i}=t.basis(),o=Math.tan(t.fov/2),c=Se(t.focus,he(i,t.distance)),l=lt(Se(Se(he(i,-1),he(n,e*o*s)),he(a,r*o)));return{origin:c,direction:l}}function Zc(t,e,r){let s=ai(Array.from(t,Number));if(!s)return null;let n=l=>{let u=[0,1,2,3].map(f=>s[f]*e+s[4+f]*r+s[8+f]*l+s[12+f]);return u.slice(0,3).map(f=>f/u[3])},a=n(1),o=n(0).map((l,u)=>l-a[u]),c=Math.hypot(...o);return c>0?{origin:a,direction:o.map(l=>l/c)}:null}function ai(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(r)<1e-30?null:e.map(s=>s/r)}function fp(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2]+t[12+r])}function hp(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2])}function pp(t,e,r){let s=-1/0,n=1/0;for(let a=0;a<3;a+=1){if(Math.abs(e[a])<1e-15){if(t[a]<r[a]||t[a]>r[a+3])return!1;continue}let i=(r[a]-t[a])/e[a],o=(r[a+3]-t[a])/e[a];s=Math.max(s,Math.min(i,o)),n=Math.min(n,Math.max(i,o))}return n>=Math.max(s,0)}var Qc=new WeakMap,zk=32,Gk=16;function Kk(t){let e=t.position,r=t.indices,s=Math.floor((r?r.length:e.length/3)/3);if(s<=zk)return null;let n=new Uint32Array(s),a=new Float32Array(s),i=new Float32Array(s),o=new Float32Array(s),c=new Float32Array(s),l=new Float32Array(s),u=new Float32Array(s),f=new Float32Array(s),p=new Float32Array(s),y=new Float32Array(s);for(let b=0;b<s;b+=1){n[b]=b;let g=b*3,m=(r?r[g]:g)*3,w=(r?r[g+1]:g+1)*3,v=(r?r[g+2]:g+2)*3,x=Math.min(e[m],e[w],e[v]),A=Math.max(e[m],e[w],e[v]),S=Math.min(e[m+1],e[w+1],e[v+1]),T=Math.max(e[m+1],e[w+1],e[v+1]),R=Math.min(e[m+2],e[w+2],e[v+2]),_=Math.max(e[m+2],e[w+2],e[v+2]);a[b]=x,i[b]=S,o[b]=R,c[b]=A,l[b]=T,u[b]=_,f[b]=(x+A)*.5,p[b]=(S+T)*.5,y[b]=(R+_)*.5}let h=[],d=(b,g)=>{let m=1/0,w=1/0,v=1/0,x=-1/0,A=-1/0,S=-1/0,T=1/0,R=1/0,_=1/0,I=-1/0,C=-1/0,N=-1/0;for(let te=b;te<g;te+=1){let W=n[te];a[W]<m&&(m=a[W]),c[W]>x&&(x=c[W]),i[W]<w&&(w=i[W]),l[W]>A&&(A=l[W]),o[W]<v&&(v=o[W]),u[W]>S&&(S=u[W]),f[W]<T&&(T=f[W]),f[W]>I&&(I=f[W]),p[W]<R&&(R=p[W]),p[W]>C&&(C=p[W]),y[W]<_&&(_=y[W]),y[W]>N&&(N=y[W])}let B=h.length,P={box:[m,w,v,x,A,S],start:b,end:g,left:-1,right:-1};if(h.push(P),g-b<=Gk)return B;let H=I-T,$=C-R,j=N-_,D=H>=$&&H>=j?f:$>=j?p:y,se=b+g>>1,Y=Array.from(n.subarray(b,g)).sort((te,W)=>D[te]-D[W]);return n.set(Y,b),P.left=d(b,se),P.right=d(se,g),B};return d(0,s),{nodes:h,triOrder:n}}function Vk(t){if(Qc.has(t))return Qc.get(t);let e=Kk(t);return Qc.set(t,e),e}function bp(t,e,r,s,n,a){let i=r*3,o=(e?e[i]:i)*3,c=(e?e[i+1]:i+1)*3,l=(e?e[i+2]:i+2)*3,u=[t[c]-t[o],t[c+1]-t[o+1],t[c+2]-t[o+2]],f=[t[l]-t[o],t[l+1]-t[o+1],t[l+2]-t[o+2]],p=at(n,f),y=Qe(u,p);if(Math.abs(y)<1e-18)return a;let h=[s[0]-t[o],s[1]-t[o+1],s[2]-t[o+2]],d=Qe(h,p)/y;if(d<0||d>1)return a;let b=at(h,u),g=Qe(n,b)/y;if(g<0||d+g>1)return a;let m=Qe(f,b)/y;return m>1e-12&&(!a||m<a.t)?{t:m,normal:at(u,f)}:a}function Hk(t,e,r){let s=null;for(let n of t){if(n.bounds&&!pp(e,r,n.bounds))continue;let a=n.position,i=n.indices,o=Vk(n);if(!o){let l=Math.floor((i?i.length:a.length/3)/3);for(let u=0;u<l;u+=1)s=bp(a,i,u,e,r,s);continue}let c=[0];for(;c.length;){let l=o.nodes[c.pop()];if(pp(e,r,l.box))if(l.left<0)for(let u=l.start;u<l.end;u+=1)s=bp(a,i,o.triOrder[u],e,r,s);else c.push(l.left,l.right)}}return s}function mp(t,e){let r=null;for(let s of t){let n=ai(s.matrix);if(!n)continue;let a=fp(n,e.origin),i=hp(n,e.direction),o=Hk(s.primitives,a,i);if(!o)continue;let c=fp(s.matrix,Se(a,he(i,o.t))),l=Math.hypot(...c.map((p,y)=>p-e.origin[y]));if(r&&l>=r.distance)continue;let u=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],f=lt(hp(u,o.normal));Qe(f,e.direction)>0&&(f=he(f,-1)),r={key:s.key,point:c,normal:f,distance:l}}return r?{key:r.key,point:r.point,normal:r.normal}:null}function el(t,e=12){return t*e+2}function tl(t,e=12){return(t-1)*e*6+2*e*3}var rl=64*1024*1024;function yp(t,e=rl,r=48){if(!t?.length||!(e>0))return t;let s=u=>{let f=0;for(let p=0;p<u.length;p+=1){let y=Math.floor(u[p].samplesMm.length/3);y>=2&&(f+=el(y,u[p].ring??12))}return f*r};if(s(t)<=e)return t;let n=t;for(let u of[12,8,6,4])if(n=n.map(f=>(f.ring??12)>u?{...f,ring:u}:f),s(n)<=e)return n;let a=Math.max(1,Math.floor(e/r)),i=n.reduce((u,f)=>{let p=Math.floor(f.samplesMm.length/3);return p>=2?u+p:u},0),o=n.reduce((u,f)=>u+(Math.floor(f.samplesMm.length/3)>=2?1:0),0),c=Math.max(o*2,Math.floor((a-o*2)/4)),l=Math.min(1,c/Math.max(1,i));return n.map(u=>{let f=Math.floor(u.samplesMm.length/3);if(f<=2)return u;let p=Math.max(2,Math.floor(f*l));if(p>=f)return u;let y=new Float32Array(p*3);for(let h=0;h<p;h+=1){let d=h===p-1?f-1:Math.floor(h*(f-1)/(p-1));y[h*3]=u.samplesMm[d*3],y[h*3+1]=u.samplesMm[d*3+1],y[h*3+2]=u.samplesMm[d*3+2]}return{...u,samplesMm:y}})}function wp(t,e=null){let r=[],s=0,n=0,a=0;for(let d=0;d<t.length;d+=1){let b=Math.floor(t[d].samplesMm.length/3);b<2||(r.push(d),s+=b,n+=el(b,t[d].ring),a+=tl(b,t[d].ring))}let i=new Float32Array(Math.max(s,1)*4),o=new ArrayBuffer(Math.max(r.length,1)*32),c=new Uint32Array(o),l=new Float32Array(o),u=r.map(d=>`${Math.floor(t[d].samplesMm.length/3)}/${t[d].ring??12}`).join(),f=u===e?null:new Uint32Array(Math.max(a,3)),p=0,y=0,h=0;return r.forEach((d,b)=>{let g=t[d],m=Math.floor(g.samplesMm.length/3);for(let S=0;S<m;S+=1)i[(p+S)*4]=g.samplesMm[S*3]*.001,i[(p+S)*4+1]=g.samplesMm[S*3+1]*.001,i[(p+S)*4+2]=g.samplesMm[S*3+2]*.001;c[b*8]=p,c[b*8+1]=m,c[b*8+2]=y,c[b*8+3]=b,l[b*8+4]=g.radiusMm*.001;let w=g.ring??12;c[b*8+5]=w,g.box&&(l[b*8+6]=g.box.halfMm*.001,l[b*8+7]=qk(g)),p+=m;let v=y;if(y+=el(m,w),!f)return;for(let S=0;S+1<m;S+=1){let T=v+S*w;for(let R=0;R<w;R+=1){let _=R+1===w?0:R+1;f[h]=T+R,f[h+1]=T+w+R,f[h+2]=T+w+_,f[h+3]=T+R,f[h+4]=T+w+_,f[h+5]=T+_,h+=6}}let x=v+m*w,A=x-w;for(let S=0;S<w;S+=1){let T=S+1===w?0:S+1;f[h]=x,f[h+1]=v+T,f[h+2]=v+S,f[h+3]=x+1,f[h+4]=A+S,f[h+5]=A+T,h+=6}}),{samples:i,segments:c,indices:f,shape:u,kept:r,sampleCount:s,vertexCount:n,indexCount:a}}var zr=(t,e)=>[t[0]-e[0],t[1]-e[1],t[2]-e[2]],Gr=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2],vp=(t,e)=>[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],ii=(t,e)=>[t[0]*e,t[1]*e,t[2]*e],oi=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?ii(t,1/e):[0,0,1]};function sl(t){let e=t.length;return t.map((r,s)=>oi(zr(t[Math.min(s+1,e-1)],t[Math.max(s-1,0)])))}function xp(t){let e=Math.abs(t[0]),r=Math.abs(t[1]),s=Math.abs(t[2]),n=e<=r&&e<=s?[1,0,0]:r<=s?[0,1,0]:[0,0,1];return oi(vp(t,n))}function kp(t){let e=sl(t),r=[xp(e[0])];for(let s=0;s+1<t.length;s+=1){let n=zr(t[s+1],t[s]),a=Gr(n,n),i=r[s];if(a<1e-24){r.push(i);continue}let o=zr(i,ii(n,2/a*Gr(n,i))),c=zr(e[s],ii(n,2/a*Gr(n,e[s]))),l=zr(e[s+1],c),u=Gr(l,l);r.push(oi(u<1e-24?o:zr(o,ii(l,2/u*Gr(l,o)))))}return r}function qk({samplesMm:t,box:e}){let r=oi([t[3]-t[0],t[4]-t[1],t[5]-t[2]]),s=xp(r),n=zr(e.acrossMm,t);return Math.atan2(Gr(n,vp(r,s)),Gr(n,s))}var nl=4294967295,Wk=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],Xk=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, ring: u32, half: f32, turn: f32 }; // half: a box's other half size, 0 for a tube
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,$k=`${Xk}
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
`,Yk=`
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
`,Jk=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f, @location(0) @interpolate(flat) tube: u32 };
@vertex fn vs(@location(0) position: vec4f) -> Out {
  return Out(globals.viewProjection * vec4f(position.xyz, 1.0), bitcast<u32>(position.w));
}
@fragment fn fs(input: Out) -> @location(0) vec2u { return vec2u(${nl}u, input.tube + 1u); }
`,Mp=160,ci=48,Qk=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),li=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let r=this.device,s=r.createShaderModule({label:"harness-tubes-compute",code:$k});this.computeLayout=r.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let n=r.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=r.createComputePipeline({layout:n,compute:{module:s,entryPoint:"framesMain"}}),this.ringsPipeline=r.createComputePipeline({layout:n,compute:{module:s,entryPoint:"ringsMain"}});let a=r.createShaderModule({label:"harness-tubes-draw",code:Yk});this.drawLayout=r.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=a,this.drawPipelineLayout=r.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=r.createBuffer({label:"harness-tubes-globals",size:Mp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=r.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(Mp/4)}pipelineFor(e,r){let s=`${e}:${r?1:0}`,n=this.drawPipelines.get(s);return n||(n=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${r?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:ci,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,r),multisample:{count:e}}),this.drawPipelines.set(s,n)),n}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,r,s,n=1/0){let a=this.buffers[e];if(a&&a.size>=r)return!1;a?.destroy();let i=Math.max(256,Math.ceil(r*1.5/4)*4),o=Number.isFinite(n)&&r<=n?Math.min(n,i):i;return this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:o,usage:s}),!0}setTubes(e,r){let s=this.device.limits?.maxStorageBufferBindingSize||134217728,n=Math.min(rl,s),a=yp(e,n,ci),i=wp(a,this.shape);if(this.shape=i.shape,this.kept=i.kept.map(f=>a[f]),this.counts={segments:i.kept.length,samples:i.sampleCount,vertices:i.vertexCount,indices:i.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let o=0;for(let f of this.kept){let p=Math.floor(f.samplesMm.length/3),y=tl(p,f.ring);this.tubeSpans.push({firstIndex:o,indexCount:y}),o+=y}let c=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,l=!1;l=this.ensure("samples",i.samples.byteLength,c,s)||l,l=this.ensure("segments",i.segments.byteLength,c,s)||l,l=this.ensure("frames",i.samples.byteLength,GPUBufferUsage.STORAGE,s)||l,l=this.ensure("vertices",this.counts.vertices*ci,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX,n)||l,i.indices&&this.ensure("indices",i.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let u=this.device.queue;u.writeBuffer(this.buffers.samples,0,i.samples),u.writeBuffer(this.buffers.segments,0,i.segments),i.indices&&u.writeBuffer(this.buffers.indices,0,i.indices),u.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(l||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((f,p)=>({binding:p,resource:{buffer:this.buffers[f]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(r),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let r=new Float32Array(this.counts.segments*8),s=[],n=[],a=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);r.set(c,o*8),r[o*8+4]=Qk[i.pattern]??0,r[o*8+5]=i.box?1:0;let l=this.tubeSpans[o];l&&a((c[3]??1)<.999?n:s,l)}),this.opaqueRuns=s,this.translucentRuns=n,(this.ensure("colors",r.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,r)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let r=e.beginComputePass({label:"harness-tubes"});r.setBindGroup(0,this.computeGroup),r.setPipeline(this.framesPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),r.setPipeline(this.ringsPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),r.end(),this.dirty=!1}writeGlobals(e,r){let s=this.globalScratch;s.fill(0),s.set(e,0),s.set(ai(Array.from(e,Number))??Wk,16),s.set([.35,-.45,.82,0],32),s[36]=r,this.device.queue.writeBuffer(this.globals,0,s)}drawPick(e,r,s){if(!(!this.counts.segments||this.dirty)){if(this.writeGlobals(r,0),!this.pickPipeline){let n=this.device.createShaderModule({label:"harness-tubes-pick",code:Jk});this.pickPipeline=this.device.createRenderPipeline({label:"harness-tubes-pick",layout:this.drawPipelineLayout,vertex:{module:n,entryPoint:"vs",buffers:[{arrayStride:ci,attributes:[{shaderLocation:0,offset:0,format:"float32x4"}]}]},fragment:{module:n,entryPoint:"fs",targets:[{format:s}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState()})}e.setPipeline(this.pickPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32");for(let n of this.opaqueRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}}draw(e,r,s=0){if(!this.counts.segments)return 0;this.writeGlobals(r,s);let n=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(n,!0));for(let a of this.opaqueRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(n,!1));for(let a of this.translucentRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,r)=>e+r.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var Zk=[0,0,0,1,1,1],di=class t{static async create(e){return new t(await xr.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...vr},this.tubes=null,this.tubeVersion=0}setTubes(e,r){!e.length&&!this.tubes||(this.tubes??=new li(this.host),this.tubes.setTubes(e,r),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let r=this.assets.get(e);return r||(r=new xr(this.canvas,this.device,{shareFrom:this.host}),r.setLodThresholds(this.lodThresholds),this.assets.set(e,r)),r}standIn(e,r){let s=this.asset(e);return s.standIn||(s.standIn=!0,s.setBoardBounds(Zk),s.setLodOverride(yh)),s.boxColor=[...r],s}removeAsset(e){let r=this.assets.get(e);r&&(r.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(s=>this.assets.has(s));for(let[s,n]of this.assets)e.has(s)||n.setOccurrences([]);for(let s of this.order)this.assets.get(s).setOccurrences(e.get(s));let r=0;for(let s of this.renderers)s.occurrenceBase=r,r+=s.occurrenceCount;this.occurrenceCount=r}locate(e){for(let r of this.renderers){let s=e-r.occurrenceBase;if(s>=0&&s<r.occurrenceCount)return{renderer:r,local:s}}return null}keyOf(e){let r=this.locate(e);return r?r.renderer.occurrenceKeys[r.local]??null:null}setSelectedOccurrence(e){let r=e>=0?this.locate(e):null;for(let s of this.renderers)s.selectedOccurrence=!s.standIn&&r?.renderer===s?r.local:-1}resize(){this.host.resize()}render(e,r,{interactive:s=!1}={}){let n=this.host;n.resize();let a=this.renderers.filter(m=>m.occurrenceCount>0),i=new Map(a.map(m=>[m,{...r(m),interactive:!!s}])),o=al(e.viewport,this.canvas),c=a.filter(m=>i.get(m).xray&&!i.get(m).quiet).length;for(let[m,w]of i)s&&c&&(w.faintFaces=tM(c)),Sp(m,w),m.analytic&&(m.analytic.viewport=o);let l=!!(s&&n.sampleCount>1&&(n.pickDepthView||n.pickDepth)&&a.every(m=>!m.meshOverlay?.shown&&!m.relief?.ready&&!m.analytic?.arrows)),u=n.activeSampleCount,f=a.map(m=>m.activeSampleCount),p=l?1:n.sampleCount;n.activeSampleCount=p;for(let m of a)m.activeSampleCount=p;let y=this.device.createCommandEncoder(),h=a.filter(m=>m.encodeCull(y,e));this.tubes?.encodeCompute(y);let d=0,b=0;try{let m=y.beginRenderPass({colorAttachments:[n.colorAttachment(n.context.getCurrentTexture().createView())],depthStencilAttachment:n.depthAttachment()});Ep(m,e.viewport,this.canvas);let w=a.some(v=>i.get(v).xray);for(let v of w?sM(a,e.matrix):a){let x=v.encodeDraws(m,e,w?{...i.get(v),deferNets:!0}:i.get(v));d+=x.triangles,b+=x.draws}if(w)for(let v of a)b+=v.encodeNets(m,e,i.get(v));this.tubes?.counts.segments&&(d+=this.tubes.draw(m,e.matrix,performance.now()/1e3),b+=1),m.end()}finally{n.activeSampleCount=u;for(let m=0;m<a.length;m+=1)a[m].activeSampleCount=f[m]}this.device.queue.submit([y.finish()]);for(let m of h)m.readCullCounts();this.frameStats={triangles:Math.round(d),draws:b};let g=s?[]:a.filter(m=>i.get(m).highlight);for(let m of g)m.renderHighlight({...i.get(m),panels:[e]},n);c||n.highlightPass?.destroyTargets()}pick(e,r,s,n){let a=this.host.pickSerial.then(()=>this.performPick(e,r,s,n));return this.host.pickSerial=a.catch(()=>0),a}async performPick(e,r,s,n){let a=this.host;a.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s))),c=[],l=[];for(let m of this.renderers){if(m.occurrenceCount===0)continue;!m.identityOnly&&m.cullStale&&l.push(m);let w=n(m);Sp(m,w),m.analytic&&(m.analytic.viewport=al(e.viewport,this.canvas)),m.picksBody(w)&&c.push({kind:"body",renderer:m,draw:v=>m.encodeBodyPick(v,e,w)}),c.push({kind:"asset",renderer:m,draw:v=>m.encodePick(v,e,w)})}this.tubes?.counts.segments&&c.push({kind:"tube",renderer:null,draw:m=>this.tubes.drawPick(m,e.matrix,a.pickTexture.format)});let u=await this.pickTexels(e,i,o,c,l),f=rM(u);if(f<0)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1};let{kind:p,renderer:y}=c[f],[h,d]=u[f];if(p==="tube"){let m=h===nl?this.tubes.kept[d-1]??null:null;return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:m?"tube":"empty",tube:m,renderer:null,standIn:!1}}if(p==="body")return{occurrenceIndex:y.occurrenceBase,occurrenceKey:y.occurrenceKeys[0]??null,featureId:0,kind:"board",renderer:y,standIn:!1};let b=a.decodePickTexel(h,d,y),g=b.occurrenceIndex-y.occurrenceBase;return{...b,occurrenceKey:g>=0?y.occurrenceKeys[g]??null:y.occurrenceKeys[0]??null,renderer:y,standIn:!!y.standIn}}async pickTexels(e,r,s,n,a=[]){if(!n.length)return[];let i=this.host,o=this.device.createCommandEncoder({label:"scene-pick"});for(let u of a)u.encodeCull(o,e);let c=this.device.createBuffer({label:"pick-readback",size:256*n.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),l=i.pickTexture.createView();n.forEach((u,f)=>{let p=o.beginRenderPass({colorAttachments:[{view:l,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{...i.depthAttachment(!0),depthLoadOp:f?"load":"clear",depthStoreOp:"store"}});Ep(p,e.viewport,this.canvas),p.setScissorRect(r,s,1,1),u.draw(p),p.end(),o.copyTextureToBuffer({texture:i.pickTexture,origin:{x:r,y:s}},{buffer:c,offset:256*f,bytesPerRow:256},{width:1,height:1})}),this.device.queue.submit([o.finish()]);try{await c.mapAsync(GPUMapMode.READ);let u=new DataView(c.getMappedRange());return n.map((f,p)=>[u.getUint32(256*p,!0),u.getUint32(256*p+4,!0)])}finally{c.mapState==="mapped"&&c.unmap(),c.destroy()}}gpuMemoryBytes(){let e=0;for(let s of this.renderers)e+=s.gpuMemoryBytes();e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes();let r=this.host.targetMemoryBytes();return e-Math.max(0,this.renderers.length-1)*r}gpuMemoryBreakdown(){let e={};for(let[r,s]of this.assets){let n=s.gpuMemoryBreakdown();delete n.targets,e[r]=n}return{assets:e,targets:this.host.targetMemoryBytes(),arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=za({...this.lodThresholds,...e});for(let r of this.assets.values())r.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let r of this.renderers)if(r.occurrenceCount)for(let s of Object.keys(e))e[s]+=r.cullCounts[s]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}},eM=12;function tM(t){return Math.max(1,Math.floor(eM/t))}function rM(t){return t.findLastIndex(([e])=>e!==0)}function sM(t,e){let r=s=>{let n=s.occurrenceMatrices?.[0];return n?e[3]*n[12]+e[7]*n[13]+e[11]*n[14]+e[15]:0};return t.map(s=>[r(s),s]).sort((s,n)=>n[0]-s[0]).map(([,s])=>s)}function Sp(t,e){typeof t.uploadLayerOffsetsIfChanged=="function"?t.uploadLayerOffsetsIfChanged(e?.layerOffsets):e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function al(t,e){let r=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),s=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),n=Math.max(1,Math.min(e.width-r,Math.floor(t.width))),a=Math.max(1,Math.min(e.height-s,Math.floor(t.height)));return{x:r,y:s,width:n,height:a}}function Ep(t,e,r){let s=al(e,r);t.setViewport(s.x,s.y,s.width,s.height,0,1),t.setScissorRect(s.x,s.y,s.width,s.height)}var nM=`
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
}`,aM=`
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
}`,iM=`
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
}`,oM=`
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
}`,cM=`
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
}`,lM=`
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
}`,dM=`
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
}`,uM=6.2,fM=4.6,hM=3.8,fi=4*1024*1024,pM=Math.floor(fi/6),Ap=pM*6,ui=512*1024,Tp=512*1024,Ip=96,bM=96,gM=18,_p=96*1024*1024,mM=2,bi=class t{static async create(e,r){if(!navigator.gpu)throw ca();let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let n=await s.requestDevice(),a=await fetch(r,{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic manifest: ${a.status}`);let i=await a.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,r),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=wM(await c.json());return new t(e,n,r,i,l)}constructor(e,r,s,n,a){this.canvas=e,this.device=r,this.manifestUrl=s,this.manifest=n,this.isNativeScene=n.schema==="prism.schematic_vector_a0",this.pages=n.pages||[],this.featuresByPage=a,this.featuresById=new Map;for(let y of Object.values(a))for(let h of y)this.featuresById.set(Number(h.id),h);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=r.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=r.createShaderModule({code:nM});this.pagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=r.createShaderModule({code:aM});this.edgePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=r.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=r.createShaderModule({code:iM});this.highlightPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=r.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=r.createShaderModule({code:oM});this.netFlowPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=r.createBuffer({size:Tp*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(fi),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(Tp),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let u=r.createShaderModule({code:cM});this.vectorPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:u,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:u,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=r.createBuffer({size:fi*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=r.createShaderModule({code:lM});this.imagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let p=r.createShaderModule({code:dM});this.pickPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:p,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:p,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=r.createBuffer({size:ui*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=r.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=r.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=n.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let y of this.pages)this.createPageResource(y)}createSolidTexture(e){let r=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:r},new Uint8Array(e),{bytesPerRow:4},[1,1]),r}createPageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={page:e,uniform:r,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,s),this.updateBindGroup(s)}createImageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={path:e,uniform:r,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,s),this.updateBindGroup(s),s}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let r=this.imageResources.get(e)||this.createImageResource(e);if(r.loaded)return r;let s=`image:${e}`;if(this.loading.has(s))return this.loading.get(s);let n=(async()=>{try{let a=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic image ${e}: ${a.status}`);let i=await a.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),r.texture!==this.placeholder&&r.texture.destroy(),r.texture=c,r.loaded=!0,this.updateBindGroup(r)}finally{this.loading.delete(s)}return r})();return this.loading.set(s,n),n}createEdgeBuffer(){let e=new Map(this.pages.map(a=>[a.id,a])),r=[];for(let a of this.manifest.edges||[]){let i=e.get(a.source),o=e.get(a.target);!i||!o||r.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let s=new Float32Array(r);if(!s.length)return null;let n=this.device.createBuffer({size:s.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(n,0,s),{buffer:n,count:s.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==r||this.canvas.height!==s)&&(this.canvas.width=r,this.canvas.height=s),this.flowCanvas&&(this.flowCanvas.width!==r||this.flowCanvas.height!==s)&&(this.flowCanvas.width=r,this.flowCanvas.height=s)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let r=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),s=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(r,s)}pageNativeDetailThresholds(e){let r=this.nativeDetailThresholds.get(e.id);if(r)return r;let s=Math.max(1,e.sourceWidthMm||e.widthMm),n=Math.max(1,e.sourceHeightMm||e.heightMm),a=s*n,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,a),o=_e(1-i*72,.84,1.08),c=_e(Math.sqrt(Math.max(s,n)/Math.max(1,Math.min(s,n)))/1.18,.92,1.14),l=_e(uM*o*c,5,7.4),u={enter:l,exit:_e(Math.min(l-1.2,fM*o),3.8,l-.7),prefetch:_e(Math.min(l-2,hM*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,u),u}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let r=this.pageSourcePixelsPerMm(e),s=this.nativeDetailState.get(e.id)===!0,n=this.pageNativeDetailThresholds(e),a=s?n.exit:n.enter,i=r>=a;return i!==s&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let r=this.vectorChunks.get(e.id);return!r?.loaded||!r.segments?.length&&!r.fills?.length?!1:this.visibleNativeImagesReady(e,r)}visibleNativeImagesReady(e,r){if(!r?.images?.length)return!0;let s=this.sourceViewportBounds(e,4),n=!0;for(let a of r.images){if(!Gt(a.bounds,s))continue;(this.imageResources.get(a.path)||this.createImageResource(a.path)).loaded||(n=!1,this.loadImageTexture(a.path).catch(()=>{}))}return n}visiblePages(){let e=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2,s=this.center[0]-e,n=this.center[0]+e,a=this.center[1]-r,i=this.center[1]+r;return this.pages.filter(o=>o.worldX+o.widthMm>=s&&o.worldX<=n&&o.worldY+o.heightMm>=a&&o.worldY<=i)}worldViewportBounds(e=0){let r=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2;return[this.center[0]-r-e,this.center[1]-s-e,this.center[0]+r+e,this.center[1]+s+e]}sourceViewportBounds(e,r=2.5){let s=this.worldViewportBounds(this.scale*8),n=(s[0]-e.worldX)/e.widthMm*e.sourceWidthMm-r,a=(s[1]-e.worldY)/e.heightMm*e.sourceHeightMm-r,i=(s[2]-e.worldX)/e.widthMm*e.sourceWidthMm+r,o=(s[3]-e.worldY)/e.heightMm*e.sourceHeightMm+r;return[Math.max(-r,Math.min(n,i)),Math.max(-r,Math.min(a,o)),Math.min(e.sourceWidthMm+r,Math.max(n,i)),Math.min(e.sourceHeightMm+r,Math.max(a,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(s.setPipeline(this.edgePipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.edgeBuffer.buffer),s.draw(this.edgeBuffer.count)),s.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),u=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=u||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),s.setBindGroup(0,o.bindGroup),s.draw(6);let p=_e(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<p*.82&&this.loadPageTexture(i,p).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(s,e),this.drawVisibleVectors(s,e);let n=this.writeNetTrackingOverlay();n&&!this.flowContext&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(n));let a=this.writeNetHighlights(e);return a&&(s.setPipeline(this.highlightPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.highlightBuffer),s.draw(a)),s.end(),this.device.queue.submit([r.finish()]),this.renderFlowOverlay(n),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(e)),s.end(),this.device.queue.submit([r.finish()])}drawVisibleImages(e,r){if(!this.isNativeScene)return;let s=!1;for(let n of r){if(this.domDetailPageIds.has(n.id)||!this.pageNativeDetailReady(n))continue;let a=this.vectorChunks.get(n.id);if(!a?.images?.length)continue;let i=this.sourceViewportBounds(n,4);for(let o of a.images){if(!Gt(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(n,[o.xMm,o.yMm]),u=o.worldSize||this.sourceSizeToWorld(n,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=u[0],f[3]=u[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),s||(e.setPipeline(this.imagePipeline),s=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,r){if(!this.isNativeScene)return 0;let s=this.vectorScratch,n=0,a=0,i=0,o=0,c=!1,l=()=>{if(!n)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:fi*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,s,0,n),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let p=Math.floor(n/6);e.setVertexBuffer(0,f),e.draw(p),i+=p,o+=1,n=0},u=f=>f>Ap||f>s.length?(a+=1,!1):((n+f>Ap||n+f>s.length)&&l(),!0);for(let f of r){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let p=this.vectorChunks.get(f.id);if(!p?.segments?.length&&!p?.fills?.length||!this.pageNativeDetailReady(f))continue;p.lastUsedFrame=this.frameSerial;let y=this.sourceViewportBounds(f),h=Np(p.spatial,y);for(let d of h.fills){if(!Gt(d.bounds,y)||!u(18))continue;let b=this.featuresById.get(d.featureId),g=this.activeNetUid&&b?.netUid===this.activeNetUid,w=this.selectedFeatureId===d.featureId?[.24,.58,1,1]:g?[.06,1,.24,1]:this.activeNetUid&&hn(b)?Pp(b,d.kind,d.color):ll(b,d.kind,d.color),v=d.worldPoints||d.points.map(x=>this.sourceToWorld(f,x));n=FM(s,n,v[0],v[1],v[2],w)}for(let d of h.segments){if(!Gt(d.bounds,y))continue;let b=this.featuresById.get(d.featureId),g=this.activeNetUid&&b?.netUid===this.activeNetUid,m=this.selectedFeatureId===d.featureId,w=m?[.24,.58,1,1]:g?[.06,1,.24,1]:this.activeNetUid&&hn(b)?Pp(b,d.kind,d.color):ll(b,d.kind,d.color),v=this.segmentWorldWidth(f,d,b,g||m);for(let x of this.visibleSegmentParts(f,d,b)){if(!u(36))continue;let A=x.worldA||this.sourceToWorld(f,x.a),S=x.worldB||this.sourceToWorld(f,x.b);n=PM(s,n,A,S,v,w)}}}return l(),this.truncatedVectorCount=a,this.vectorTruncated=a>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let r=[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,s=Math.max(0,mM-r);if(!s)return;let n=e.filter(a=>!this.domDetailPageIds.has(a.id)).filter(a=>this.pageHasNativeDetail(a)&&this.pageSourcePixelsPerMm(a)>=this.pageNativeDetailThresholds(a).prefetch).filter(a=>!this.vectorChunks.get(a.id)?.loaded&&!this.vectorChunks.get(a.id)?.promise).sort((a,i)=>{let o=Math.hypot(a.worldX+a.widthMm/2-this.center[0],a.worldY+a.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let a of n)if(this.loadPageVectors(a).catch(()=>{}),s-=1,!s)break}featurePrimitiveBounds(e,r){let s=this.vectorChunks.get(e.id);if(!s?.segments?.length&&!s?.fills?.length)return null;let n=[],a=[];for(let i of s.segments||[])i.featureId===r&&(n.push(i.a[0],i.b[0]),a.push(i.a[1],i.b[1]));for(let i of s.fills||[])if(i.featureId===r)for(let o of i.points||[])n.push(o[0]),a.push(o[1]);return n.length?[Math.min(...n),Math.min(...a),Math.max(...n),Math.max(...a)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let r=(this.featuresByPage[e.id]||[]).filter(s=>s?.kind==="symbol_body"&&s.boundsMm&&!String(s.sourceId||"").includes(":overplot")).map(s=>{let n=this.featurePrimitiveBounds(e,s.id)||s.boundsMm;return[n[0]-.02,n[1]-.02,n[2]+.02,n[3]+.02]}).filter(s=>{let n=s[2]-s[0],a=s[3]-s[1];return Math.max(n,a)<=12&&n*a<=80});return this._symbolClipBounds.set(e.id,r),r}visibleSegmentParts(e,r,s){if(r._visibleParts)return r._visibleParts;let n=String(s?.kind||""),a=String(s?.semanticRole||"");if(n!=="wire"&&a!=="wire")return r._visibleParts=[r],r._visibleParts;let i=[r];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...UM(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=ds(e,o.a),o.worldB=ds(e,o.b);return r._visibleParts=i,r._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),r=String(this.selectedFeatureKey||""),s=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===r&&this.netTrackingCache?.selectedSourceId===s)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let n=new Map(this.pages.map(h=>[h.id,h])),a=this.manifest.netToPages?.[this.activeNetUid]||[],i=a.length?a.map(h=>n.get(h)).filter(Boolean):this.pages.filter(h=>h.netUids?.includes(this.activeNetUid)),o=new Map;for(let h of i.slice(0,bM)){let d=this.netTrackingAnchorsForPage(h);d.length&&o.set(h.id,d)}let c=[],l=[];for(let[h,d]of o){let b=Bp(NM(d),"intrasheet",h);c.push(...b),l.push(...b)}let u=[...o.entries()].map(([h,d])=>CM(n.get(h),d,{featureId:e,stableKey:r,sourceId:s})).filter(Boolean);c.push(...Bp(u,"intersheet",""));let f=l.map((h,d)=>({...h,intrasheetIndex:d})),p=0,y=c.map((h,d)=>{if(h.type!=="intrasheet")return{...h,id:d};let b=p;return p+=1,{...h,id:d,intrasheetIndex:b}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:r,selectedSourceId:s,anchorsByPage:o,segments:y,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let r=this.featuresByPage[e.id]||[],s=[];for(let n of r){if(n.netUid!==this.activeNetUid||!n.boundsMm||!_M(n))continue;let a=n.boundsMm,i=[(a[0]+a[2])/2,(a[1]+a[3])/2],o=this.sourceToWorld(e,i);s.push({pageId:e.id,featureId:Number(n.id||0),stableKey:String(n.stableKey||""),sourceId:String(n.sourceId||n.sourceUid||n.objectId||""),kind:n.kind||n.semanticRole||"",source:i,world:o,bounds:a,priority:RM(n)})}return s.sort((n,a)=>a.priority-n.priority||n.source[1]-a.source[1]||n.source[0]-a.source[0]),s}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let r=this.worldViewportBounds(this.scale*96),s=this.netFlowScratch,n=0,a=0;for(let i of e.segments){if(!Gt(Op(i),r))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,u=LM(s,n,i.a,i.b,c*this.scale,l,a,this.scale);if(u!==n&&(n=u,a+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),n+24>s.length))break}return n?(this.device.queue.writeBuffer(this.netFlowBuffer,0,s,0,n),this.lastNetFlowVertices=n/4,n/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let r=this.netTrackingSegments();if(!r.intrasheetSegments.length)return null;let s=r.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+s)%s;let n=r.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!n)return null;let a=Op(n,14*this.scale);return this.center=[(a[0]+a[2])/2,(a[1]+a[3])/2],this.scale=Math.max((a[2]-a[0])/Math.max(1,this.canvas.width*.36),(a[3]-a[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:n.pageId,segment:n}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let r=this.highlightScratch,s=0,n=0;for(let a of e){let i=this.sourceViewportBounds(a,5);for(let o of this.featuresByPage[a.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Gt(o.boundsMm,i))continue;let c=this.featureWorldBounds(a,o.boundsMm);if(s+16>r.length){n+=1;continue}r[s++]=c[0],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[3],r[s++]=c[2],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[1]}}return this.truncatedHighlightCount=n,s?(this.device.queue.writeBuffer(this.highlightBuffer,0,r,0,s),s/2):0}featureWorldBounds(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm,e.worldX+r[2]/e.sourceWidthMm*e.widthMm,e.worldY+r[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,r,s){return[r/e.sourceWidthMm*e.widthMm,s/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let r=this.vectorChunks.get(e.id);if(r?.loaded)return r;if(r?.promise)return r.promise;let s=(async()=>{try{let n=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!n.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${n.status}`);let a=await n.json(),i=vM(a.primitives||[]);xM(e,i);let c=JSON.stringify(a).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:IM(i),unsupported:a.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(n){let a=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:a.count+1,message:n?.message||String(n)}),this.vectorChunks.delete(e.id),n}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:s,segments:[]}),s}evictVectorChunks(e){if(this.residentVectorBytes<=_p)return;let r=new Set(e.map(n=>n.id)),s=[...this.vectorChunks.entries()].filter(([,n])=>n?.loaded).filter(([n])=>!r.has(n)&&n!==this.selectedPageId).sort((n,a)=>(n[1].lastUsedFrame||0)-(a[1].lastUsedFrame||0));for(let[n,a]of s)if(this.vectorChunks.delete(n),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(a.bytes||0)),this.residentVectorBytes<=_p*.82)break}stats(){let e=this.visiblePages(),r=e.map(n=>this.pageSourcePixelsPerMm(n)),s=e.map(n=>this.pageNativeDetailThresholds(n).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(n=>n?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...r)||0).toFixed(2)),nativeThresholdPxPerMm:Number((s.length?Math.min(...s):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,r){let s=`${e.id}:${r}`;if(this.loading.has(s))return this.loading.get(s);let n=this.pageResources.get(e.id);if(!n||n.textureWidth>=r)return;let a=(async()=>{if(!n.svgBlob){let c=await fetch(new URL(yM(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);n.svgBlob=await c.blob(),this.downloadedBytes+=n.svgBlob.size}let i=n.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),n.textureWidth>=r)return;let l=Math.max(64,Math.round(r*e.heightMm/e.widthMm)),u=new OffscreenCanvas(r,l),f=u.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,r,l),f.drawImage(c,0,0,r,l);let p=await createImageBitmap(u),y=this.device.createTexture({size:[r,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:p},{texture:y},[r,l]),p.close(),n.texture!==this.placeholder&&n.texture.destroy(),n.texture=y,n.textureWidth=r,this.updateBindGroup(n)}finally{URL.revokeObjectURL(o),this.loading.delete(s)}})();return this.loading.set(s,a),a}preloadOverview(){let e=[...this.pages],r=async()=>{for(;e.length;){let s=e.shift();await this.loadPageTexture(s,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},r))}screenToWorld(e,r){let s=this.canvas.getBoundingClientRect(),n=(e-s.left)*this.canvas.width/s.width,a=(r-s.top)*this.canvas.height/s.height;return[this.center[0]+(n-this.canvas.width/2)*this.scale,this.center[1]+(a-this.canvas.height/2)*this.scale]}worldToScreen(e,r){let s=this.canvas.clientWidth/this.canvas.width,n=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*s,((r-this.center[1])/this.scale+this.canvas.height/2)*n]}hitPage(e,r){let[s,n]=this.screenToWorld(e,r);return[...this.pages].reverse().find(a=>s>=a.worldX&&s<=a.worldX+a.widthMm&&n>=a.worldY&&n<=a.worldY+a.heightMm)||null}async pickFeature(e,r){if(!this.isNativeScene)return this.hitFeature(e,r);let s=this.hitPage(e,r);if(!s)return null;if(!this.pageHasNativeDetail(s))return this.hitFeature(e,r);await this.loadPageVectors(s);let n=await this.gpuPickFeature(s,e,r);return n&&!fn(n)?{page:s,feature:n,source:this.clientToSource(s,e,r),native:!0,gpu:!0}:this.hitFeature(e,r)}hitFeature(e,r){let s=this.hitPage(e,r);if(!s)return null;let[n,a]=this.clientToSource(s,e,r),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*s.sourceWidthMm/s.widthMm),o=this.hitResidentVectorFeature(s,n,a,i);if(o)return{page:s,feature:o,source:[n,a],native:!0};let c=this.hitSymbolInterior(s,n,a);if(c)return{page:s,feature:c,source:[n,a],native:!0,interior:!0};let l=(this.featuresByPage[s.id]||[]).filter(u=>{if(fn(u))return!1;let f=u.boundsMm;return f&&n>=f[0]-i&&n<=f[2]+i&&a>=f[1]-i&&a<=f[3]+i}).map(u=>({feature:u,priority:un(u),area:Math.max(1e-4,(u.boundsMm[2]-u.boundsMm[0])*(u.boundsMm[3]-u.boundsMm[1]))})).sort((u,f)=>f.priority-u.priority||u.area-f.area);return{page:s,feature:l[0]?.feature||null,source:[n,a]}}hitSymbolInterior(e,r,s){let n=null;for(let a of this.featuresByPage[e.id]||[]){let i=String(a?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(a?.sourceId||"").includes(":overplot"))continue;let o=a.boundsMm;if(!o||r<o[0]||r>o[2]||s<o[1]||s>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!n||l<n.score)&&(n={feature:a,score:l})}return n?.feature||null}clientToSource(e,r,s){let[n,a]=this.screenToWorld(r,s);return[(n-e.worldX)/e.widthMm*e.sourceWidthMm,(a-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let r=new ArrayBuffer(ui*12),s=new DataView(r),n=0,a=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],u=Np(o.spatial,l);for(let f of u.images){if(!Gt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||fn(p)||a.push({page:i,image:f,feature:p,priority:un(p)-5})}for(let f of u.fills){if(!Gt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||fn(p)||a.push({page:i,fill:f,feature:p,priority:un(p)-2})}for(let f of u.segments){if(!Gt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||fn(p)||a.push({page:i,segment:f,feature:p,priority:un(p)})}}a.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:u}of a){if(n+6>ui)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),p=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),y=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),h=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);n=cl(s,n,f,p,y,l.featureId),n=cl(s,n,y,p,h,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(p=>this.sourceToWorld(i,p));n=cl(s,n,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,u,!1),this.scale*7);for(let p of this.visibleSegmentParts(i,o,u)){if(n+6>ui)break;let y=p.worldA||this.sourceToWorld(i,p.a),h=p.worldB||this.sourceToWorld(i,p.b);n=DM(s,n,y,h,f,o.featureId)}}}return n?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,r,0,n*12),n):0}async gpuPickFeature(e,r,s){if(this.pickPending)return null;let n=this.clientToSource(e,r,s);this._pickSourcePointByPage=new Map([[e.id,n]]);let a=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!a)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((r-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((s-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),u=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});u.setPipeline(this.pickPipeline),u.setBindGroup(0,this.edgeBindGroup),u.setVertexBuffer(0,this.pickVertexBuffer),u.draw(a),u.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,r,s,n){if(!this.isNativeScene)return null;let a=this.vectorChunks.get(e.id);if(!a?.loaded)return null;let i=null;for(let o of a.segments){let c=this.featuresById.get(o.featureId),l=Math.max(n,(o.widthMm||0)*.5+n*.45);if(c)for(let u of this.visibleSegmentParts(e,o,c)){let f=jM([r,s],u.a,u.b);if(f>l)continue;let p=f-un(c)*.025+(hn(c)?0:8);(!i||p<i.score)&&(i={feature:c,score:p})}}return i?.feature||null}segmentWorldWidth(e,r,s,n){let a=(r.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(a,this.scale*OM(s,r.kind,n))}pan(e,r){let s=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*s,this.center[1]-=r*this.scale*s}zoom(e,r,s){let n=this.screenToWorld(r,s);this.scale=_e(this.scale*Math.exp(e*.0015),.015,16);let a=this.screenToWorld(r,s);this.center[0]+=n[0]-a[0],this.center[1]+=n[1]-a[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function yM(t){return t.thumbnail?.path||t.svg}function wM(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(s=>[Number(s.id),s])),r={};for(let[s,n]of Object.entries(t.pages||{}))r[s]=n.map(a=>e.get(Number(a))).filter(Boolean);return r}return t.pages||{}}function vM(t){let e=[],r=[],s=[];for(let n of t){let a=Number(n.featureId||0);if(!a)continue;if(n.kind==="plotimage"&&n.image?.path){let m=n.xMm||0,w=n.yMm||0,v=n.widthMm||0,x=n.heightMm||0;s.push({featureId:a,kind:n.kind,xMm:m,yMm:w,widthMm:v,heightMm:x,bounds:[m,w,m+v,w+x],path:n.image.path});continue}let i=String(n.semanticRole||""),o=n.radiusMm||n.diameterMm/2||0,c=String(n.fill||"").toUpperCase()==="FILLED_SHAPE",l=n.widthMm||n.pen_widthMm||(i==="junction"?.08:.15),u=String(n.lineStyle||n.line_style||"DEFAULT").toUpperCase(),f=n.color||n.strokeColor||n.style?.color||"",p=n.fillColor||n.color||n.style?.color||"",y=(m,w)=>AM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:u,color:f},m,w),h=n.x1Mm,d=n.y1Mm,b=n.x2Mm,g=n.y2Mm;if(n.trianglesMm?.length){for(let m of n.trianglesMm)Array.isArray(m)&&m.length===3&&r.push({featureId:a,kind:n.kind,color:p,points:m,bounds:Fp(m)});if(n.pointsMm?.length>=2){for(let m=1;m<n.pointsMm.length;m+=1)y(n.pointsMm[m-1],n.pointsMm[m]);Cp(n)&&y(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}}else if(n.pointsMm?.length>=2){c&&n.pointsMm.length>=3&&EM(r,a,n.kind,n.pointsMm,p);for(let m=1;m<n.pointsMm.length;m+=1)y(n.pointsMm[m-1],n.pointsMm[m]);Cp(n)&&y(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}else if(n.polylinesMm?.length){for(let m of n.polylinesMm)if(!(!Array.isArray(m)||m.length<2))for(let w=1;w<m.length;w+=1)y(m[w-1],m[w])}else if(Number.isFinite(h)&&Number.isFinite(d)&&Number.isFinite(b)&&Number.isFinite(g))n.kind==="rect"?(c&&MM(r,a,n.kind,[h,d,b,g],p),y([h,d],[b,d]),y([b,d],[b,g]),y([b,g],[h,g]),y([h,g],[h,d])):y([h,d],[b,g]);else if(Number.isFinite(n.cxMm)&&Number.isFinite(n.cyMm)){let m=n.radiusMm||n.diameterMm/2||.4;c&&SM(r,a,n.kind,[n.cxMm,n.cyMm],m,p),TM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:u,color:f},[n.cxMm,n.cyMm],m)}else if(n.contoursMm?.length){for(let m of n.contoursMm)if(!(!Array.isArray(m)||m.length<2)){for(let w=1;w<m.length;w+=1)y(m[w-1],m[w]);y(m[m.length-1],m[0])}}else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)?(y([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),y([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm])):y([n.start_xMm,n.start_yMm],[n.end_xMm,n.end_yMm]);else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))y([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),y([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm]);else if(n.boundsMm&&n.kind!=="text"){let[m,w,v,x]=n.boundsMm;y([m,w],[v,w]),y([v,w],[v,x]),y([v,x],[m,x]),y([m,x],[m,w])}}return{segments:e,fills:r,images:s}}function xM(t,e){for(let r of e.segments||[])r.worldA=ds(t,r.a),r.worldB=ds(t,r.b);for(let r of e.fills||[])r.worldPoints=r.points.map(s=>ds(t,s));for(let r of e.images||[])r.worldOrigin=ds(t,[r.xMm,r.yMm]),r.worldSize=kM(t,r.widthMm,r.heightMm)}function ds(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function kM(t,e,r){return[e/t.sourceWidthMm*t.widthMm,r/t.sourceHeightMm*t.heightMm]}function MM(t,e,r,s,n){let[a,i,o,c]=s;t.push({featureId:e,kind:r,color:n,points:[[a,i],[o,i],[a,c]],bounds:[a,i,o,c]},{featureId:e,kind:r,color:n,points:[[a,c],[o,i],[o,c]],bounds:[a,i,o,c]})}function SM(t,e,r,s,n,a){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:r,color:a,points:[s,[s[0]+Math.cos(c)*n,s[1]+Math.sin(c)*n],[s[0]+Math.cos(l)*n,s[1]+Math.sin(l)*n]],bounds:[s[0]-n,s[1]-n,s[0]+n,s[1]+n]})}}function EM(t,e,r,s,n){let a=s[0],i=Fp(s);for(let o=2;o<s.length;o+=1)t.push({featureId:e,kind:r,color:n,points:[a,s[o-1],s[o]],bounds:i})}function AM(t,e,r,s){let n=Rp(r,s,e.widthMm||.15),a=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(a)){t.push({...e,a:r,b:s,bounds:n});return}let i=s[0]-r[0],o=s[1]-r[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,u=o/c,f=Math.max(e.widthMm*4,.45),p=a.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],y=0,h=0;for(;y<c;){let d=Math.min(p[h%p.length],c-y);if(h%2===0){let b=[r[0]+l*y,r[1]+u*y],g=[r[0]+l*(y+d),r[1]+u*(y+d)];t.push({...e,a:b,b:g,bounds:Rp(b,g,e.widthMm||.15)})}y+=d,h+=1}}function TM(t,e,r,s){for(let a=0;a<32;a+=1){let i=a/32*Math.PI*2,o=(a+1)/32*Math.PI*2;t.push({...e,a:[r[0]+Math.cos(i)*s,r[1]+Math.sin(i)*s],b:[r[0]+Math.cos(o)*s,r[1]+Math.sin(o)*s],bounds:[r[0]-s,r[1]-s,r[0]+s,r[1]+s]})}}function Fp(t,e=0){let r=1/0,s=1/0,n=-1/0,a=-1/0;for(let i of t||[])r=Math.min(r,i[0]),s=Math.min(s,i[1]),n=Math.max(n,i[0]),a=Math.max(a,i[1]);return Number.isFinite(r)?[r-e,s-e,n+e,a+e]:[0,0,0,0]}function Rp(t,e,r=0){let s=Math.max(.05,r*.5);return[Math.min(t[0],e[0])-s,Math.min(t[1],e[1])-s,Math.max(t[0],e[0])+s,Math.max(t[1],e[1])+s]}function Gt(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function IM(t){let e={cellSize:gM,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let r of e.segments)il(e,"segments",r);for(let r of e.fills)il(e,"fills",r);for(let r of e.images)il(e,"images",r);return e}function il(t,e,r){let s=r.bounds;if(!s)return;let n=Math.floor(s[0]/t.cellSize),a=Math.floor(s[2]/t.cellSize),i=Math.floor(s[1]/t.cellSize),o=Math.floor(s[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let u=`${l}:${c}`,f=t.cells.get(u);f||(f={segments:[],fills:[],images:[]},t.cells.set(u,f)),f[e].push(r)}}function Np(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let r=t.queryId,s={segments:[],fills:[],images:[]},n=Math.floor(e[0]/t.cellSize),a=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let u=t.cells.get(`${l}:${c}`);u&&(ol(u.segments,s.segments,r,"segments"),ol(u.fills,s.fills,r,"fills"),ol(u.images,s.images,r,"images"))}return s}function ol(t,e,r,s){let n=`_${s}QueryId`;for(let a of t)a[n]!==r&&(a[n]=r,e.push(a))}function Cp(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let s=t.pointsMm||[];if(s.length>=3){let n=s[0],a=s[s.length-1];return Math.hypot(n[0]-a[0],n[1]-a[1])<1e-6}return!1}function hn(t){return!!t?.netUid}function _M(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||r==="label"||r==="global_label"||r==="hierarchical_label"}function RM(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="global_label"||r==="global_label"?130:e==="hierarchical_label"||r==="hierarchical_label"?125:e==="label"||r==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function NM(t){if(t.length<=Ip)return t;let e=t.slice(0,Ip);return e.sort((r,s)=>r.source[1]-s.source[1]||r.source[0]-s.source[0]),e}function CM(t,e,r={}){if(!t||!e?.length)return null;let s=r.featureId||r.stableKey||r.sourceId?e.find(l=>r.featureId&&Number(l.featureId||0)===Number(r.featureId)||r.stableKey&&l.stableKey===r.stableKey||r.sourceId&&l.sourceId===r.sourceId):null;if(s)return{...s,kind:"selected-net-occurrence",priority:200};let n=e.filter(l=>l.priority>=118).slice(0,16),a=n.length?n:e.slice(0,16),i=0,o=0;for(let l of a)i+=l.world[0],o+=l.world[1];let c=[i/a.length,o/a.length];return{pageId:t.id,featureId:a[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function Bp(t,e,r){if(!t||t.length<2)return[];let s=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),n=[],a=s.shift();for(;s.length;){let i=0,o=1/0;for(let l=0;l<s.length;l+=1){let u=s[l],f=Math.hypot(u.world[0]-a.world[0],u.world[1]-a.world[1]);f<o&&(o=f,i=l)}let c=s.splice(i,1)[0];n.push({type:e,pageId:r||a.pageId||c.pageId||"",a:a.world,b:c.world,sourceFeatureIds:[a.featureId,c.featureId].filter(Boolean)}),a=c}return n}function Op(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function un(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"")||e;return s==="pin_number"||s==="pin_name"?120:s==="pin_body"||e==="pin"?110:s==="symbol_reference"||s==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:s==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(s).includes("text")?24:10}function fn(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&r==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let s=t.boundsMm||[];return s[2]-s[0]>150&&s[3]-s[1]>120}return!1}function BM(t){if(!t||typeof t!="string")return null;let r=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!r)return null;let s=r[1],n=r[2]??"ff";return[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255,parseInt(n,16)/255]}function ll(t,e,r=""){let s=BM(r||t?.color||"");return t?.kind==="dnp_marker"?s||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:s||(t?.dnp?[.5,.52,.54,.56]:hn(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function Pp(t,e,r=""){let s=ll(t,e,r);return[s[0]*.72,s[1]*.72,s[2]*.72,Math.min(s[3],.38)]}function OM(t,e,r){return r?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:hn(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function hi(t,e,r,s){return t[e++]=r[0],t[e++]=r[1],t[e++]=s[0],t[e++]=s[1],t[e++]=s[2],t[e++]=s[3],e}function PM(t,e,r,s,n,a){let i=Lp(r,s,n);if(!i)return e;for(let o of i)e=hi(t,e,o,a);return e}function FM(t,e,r,s,n,a){return e=hi(t,e,r,a),e=hi(t,e,s,a),e=hi(t,e,n,a),e}function ls(t,e,r,s,n){return t[e++]=r[0],t[e++]=r[1],t[e++]=s,t[e++]=n,e}function LM(t,e,r,s,n,a,i,o){let c=s[0]-r[0],l=s[1]-r[1],u=Math.hypot(c,l);if(u<1e-6||e+24>t.length)return e;let f=n*.5,p=c/u,h=-(l/u)*f,d=p*f,b=[r[0]+h,r[1]+d],g=[r[0]-h,r[1]-d],m=[s[0]+h,s[1]+d],w=[s[0]-h,s[1]-d],v=i+u/Math.max(o,1e-6);return e=ls(t,e,b,i,a),e=ls(t,e,g,i,a),e=ls(t,e,m,v,a),e=ls(t,e,m,v,a),e=ls(t,e,g,i,a),e=ls(t,e,w,v,a),e}function Lp(t,e,r){let s=e[0]-t[0],n=e[1]-t[1],a=Math.hypot(s,n);if(a<1e-6)return null;let i=r*.5,o=s/a*i,c=n/a*i,l=-n/a*i,u=s/a*i,f=[t[0]-o,t[1]-c],p=[e[0]+o,e[1]+c],y=[f[0]+l,f[1]+u],h=[f[0]-l,f[1]-u],d=[p[0]+l,p[1]+u],b=[p[0]-l,p[1]-u];return[y,h,d,d,h,b]}function jM(t,e,r){let s=r[0]-e[0],n=r[1]-e[1],a=s*s+n*n||1,i=_e(((t[0]-e[0])*s+(t[1]-e[1])*n)/a,0,1),o=e[0]+s*i,c=e[1]+n*i;return Math.hypot(t[0]-o,t[1]-c)}function UM(t,e){let[r,s,n,a]=e,[i,o]=t.a,[c,l]=t.b,u=1e-6,f=(p,y)=>({...t,a:p,b:y});if(Math.abs(o-l)<=u){let p=o;if(p<s-u||p>a+u)return[t];let y=Math.min(i,c),h=Math.max(i,c),d=Math.max(y,r),b=Math.min(h,n);if(b<=d+u)return[t];let g=[],m=i<=c;if(y<d-u){let w=m?[y,p]:[d,p],v=m?[d,p]:[y,p];g.push(f(w,v))}if(b<h-u){let w=m?[b,p]:[h,p],v=m?[h,p]:[b,p];g.push(f(w,v))}return g}if(Math.abs(i-c)<=u){let p=i;if(p<r-u||p>n+u)return[t];let y=Math.min(o,l),h=Math.max(o,l),d=Math.max(y,s),b=Math.min(h,a);if(b<=d+u)return[t];let g=[],m=o<=l;if(y<d-u){let w=m?[p,y]:[p,d],v=m?[p,d]:[p,y];g.push(f(w,v))}if(b<h-u){let w=m?[p,b]:[p,h],v=m?[p,h]:[p,b];g.push(f(w,v))}return g}return[t]}function pi(t,e,r,s){let n=e*12;t.setFloat32(n,r[0],!0),t.setFloat32(n+4,r[1],!0),t.setUint32(n+8,s,!0)}function DM(t,e,r,s,n,a){let i=Lp(r,s,n);if(!i)return e;for(let o of i)pi(t,e,o,a),e+=1;return e}function cl(t,e,r,s,n,a){return pi(t,e,r,a),pi(t,e+1,s,a),pi(t,e+2,n,a),e+3}function zM(t,e){let r=Array.isArray(t?.layerIds)?t.layerIds:[];if(r.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(r=[t.startLayerId,t.endLayerId]),r.length<2&&t?.layerMask!=null)try{let s=BigInt(String(t.layerMask));r=e.filter((n,a)=>(s&1n<<BigInt(a))!==0n).map(n=>n.id)}catch{r=[]}return r}function GM(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let r=String(t?.sourceUid||"");return r?`source:${r}`:""}function jp(t,e){let r=new Map(t.map((o,c)=>[Number(o.id),c])),s=new Map(t.map(o=>[Number(o.id),o])),n=new Map,a=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=GM(o);if(c){if(a.has(c))continue;a.add(c)}let l=[...new Set(zM(o,t).map(Number))].filter(w=>r.has(w)).sort((w,v)=>r.get(w)-r.get(v));if(l.length<2)continue;let u=l[0],f=l[l.length-1],p=r.get(u),y=r.get(f),h=p===0,d=y===t.length-1,b=h&&d?"thru":h||d?"blind":"buried";i[b]+=1;let g=`${u}:${f}:${b}`,m=n.get(g);if(m){m.count+=1;continue}n.set(g,{startId:u,endId:f,startName:s.get(u)?.name||String(u),endName:s.get(f)?.name||String(f),startIndex:p,endIndex:y,type:b,count:1})}return{counts:i,spans:[...n.values()]}}var pn="http://www.w3.org/2000/svg";var KM=new Set(["script","foreignobject","iframe","object","embed"]),VM=new Set(["href","xlink:href"]),HM=1,qM=18,WM=8,yi=class t{static create(e,r,s,n,a={}){return new t(e,r,s,n,a)}constructor(e,r,s,n,a){this.host=e,this.manifestUrl=r,this.manifest=s,this.featuresByPage=n||{},this.callbacks=a,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=HM,this.maxCachedSvgPages=qM,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=Gp(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=Gp(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let r=performance.now(),s=await Promise.allSettled((e||[]).slice(0,WM).map(n=>this.loadSvgTemplate(n)));this.lastStats.preloadedPages=s.filter(n=>n.status==="fulfilled"&&n.value).length,this.lastStats.preloadMs=performance.now()-r,this.updateCacheStats()}syncWorldPages(e,r,s={}){if(!r)return;this.installWorldHandlers(r);let n=(e||[]).slice(0,s.maxMountedPages||this.maxMountedWorldPages),a=new Set(n.map(i=>i.id));for(let[i,o]of this.mountedPages)a.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of n){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,r);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&a.has(i.id)?this.positionWorldEntry(l,r):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(a),this.host.hidden=n.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(s.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let r=performance.now(),s=this.hasCachedSvg(e),n=await this.loadImportedSvg(e);if(!n)return null;let a=document.createElement("div");a.className="svg-dom-page svg-dom-world-page",a.dataset.pageId=e.id,a.append(n),this.host.append(a);let i=Dp(n),o=zp(n),c=Up(n,e,this.featuresByPage[e.id]||[]),l={page:e,container:a,svg:n,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-r,lastUsed:++this.serial,warm:s};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((u,f)=>u+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((u,f)=>u+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(u=>[...u.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let r=await this.loadSvgTemplate(e);return r?r.cloneNode(!0):null}async loadSvgTemplate(e){let r=this.svgUrlForPage(e),s=this.svgCache.get(r);if(s?.template)return s.lastUsed=++this.serial,s.template;if(s?.promise)return s.promise;let n=performance.now(),a=(async()=>{let i=await fetch(r,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),u=l.documentElement;if(!u||u.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;XM(l,r,e.id);let f=document.importNode(u,!0);f.classList.add("svg-dom-page-svg"),eS(f);let p=this.svgCache.get(r)||{};return Object.assign(p,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-n,lastUsed:++this.serial}),this.svgCache.set(r,p),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(r,{promise:a,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),a}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,r){let{page:s,container:n}=e,[a,i]=r.worldToScreen(s.worldX,s.worldY),[o,c]=r.worldToScreen(s.worldX+s.widthMm,s.worldY+s.heightMm),l=Math.max(1,o-a),u=Math.max(1,c-i);n.style.transform=`translate3d(${a}px, ${i}px, 0)`,n.style.width=`${l}px`,n.style.height=`${u}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let r=this.host;r.oncontextmenu=s=>s.preventDefault(),r.onpointerdown=s=>{let n=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),i=s.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(s);this.worldDrag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!n&&(s.button===0||s.button===1||s.shiftKey),allowTextSelection:n},n||r.setPointerCapture(s.pointerId)},r.onpointermove=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let n=s.clientX-this.worldDrag.lastX,a=s.clientY-this.worldDrag.lastY;this.worldDrag.lastX=s.clientX,this.worldDrag.lastY=s.clientY,Math.hypot(s.clientX-this.worldDrag.startX,s.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(n,a)},r.onpointerup=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let n=this.worldDrag;if(this.worldDrag=null,n.allowTextSelection||r.releasePointerCapture(s.pointerId),n.button!==0||n.moved)return;let a=s.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,s);else{let i=this.featureAtEvent(s);i?this.selectFeature(i.entry,i.feature,s):this.callbacks.onBlank?.()}},r.ondblclick=s=>{let n=s.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(s),i=a?.entry||this.entryForPoint(s.clientX,s.clientY),o=n?this.selectionFromElement(n):a?this.selectionFromFeature(a.entry,a.feature):this.selected;Kp(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!a&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},r.onwheel=s=>{s.preventDefault(),Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65?e.pan(-s.deltaX,-s.deltaY):e.zoom(s.deltaY,s.clientX,s.clientY)}}async focusPage(e,r={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return r.frame!==!1&&this.fitPage(),!0;let s=performance.now(),n=await this.loadImportedSvg(e);if(!n)return!1;let a=document.createElement("div");return a.className="svg-dom-page",a.append(n),this.host.replaceChildren(a),this.host.hidden=!1,this.container=a,this.svg=n,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=Dp(n),this.selectionOverlay=zp(n),this.index=Up(n,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:n.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-s,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=r=>r.preventDefault(),e.onpointerdown=r=>{if(!this.active)return;let s=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),n=r.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(r);this.drag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!s&&(r.button===0||r.button===1||r.shiftKey),featureElement:n,allowTextSelection:s},s||e.setPointerCapture(r.pointerId)},e.onpointermove=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=r.clientX-this.drag.lastX,n=r.clientY-this.drag.lastY;this.drag.lastX=r.clientX,this.drag.lastY=r.clientY,Math.hypot(r.clientX-this.drag.startX,r.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=s,this.view.ty+=n,this.applyTransform())},e.onpointerup=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=this.drag;if(this.drag=null,s.allowTextSelection||e.releasePointerCapture(r.pointerId),s.button!==0||s.moved)return;let n=r.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,r);else{let a=this.featureAtEvent(r);a?this.selectFeature(a.entry,a.feature,r):this.callbacks.onBlank?.()}},e.ondblclick=r=>{let s=r.target.closest?.("[data-feature-key]"),n=s?null:this.featureAtEvent(r),a=s?this.selectionFromElement(s):n?this.selectionFromFeature(n.entry,n.feature):this.selected;Kp(a)?this.callbacks.onOpenPage?.(a):a?.netUid?this.callbacks.onHighlightNet?.(a.netUid,a):!n&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=r=>{if(r.preventDefault(),!this.active)return;if(Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65){this.view.tx-=r.deltaX,this.view.ty-=r.deltaY,this.applyTransform();return}let s=this.host.getBoundingClientRect(),n=r.clientX-s.left,a=r.clientY-s.top,i=this.screenToSvg(n,a),o=Math.exp(-r.deltaY*.0016);this.view.scale=gi(this.view.scale*o,.02,80),this.view.tx=n-i[0]*this.view.scale,this.view.ty=a-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,r){let s=performance.now(),n=this.selectionFromElement(e);if(this.setSelection(n),r){let a=this.host.getBoundingClientRect();n.anchor={x:r.clientX-a.left,y:r.clientY-a.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-s}selectFeature(e,r,s){let n=performance.now(),a=this.selectionFromFeature(e,r);if(this.setSelection(a),s){let i=this.host.getBoundingClientRect();a.anchor={x:s.clientX-i.left,y:s.clientY-i.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-n}selectionFromElement(e){let r=e.dataset.featureKey||"",s=this.entryForElement(e),n=s.index.featureByKey.get(r)||{};return this.selectionFromFeature(s,n,e)}selectionFromFeature(e,r,s=null){let n=r?.stableKey||s?.dataset?.featureKey||"",a=e?.page||this.activePage,i=r?.kind||s?.dataset?.role||s?.dataset?.primitive||"feature",o=r?.netUid||s?.dataset?.netUid||"",c=r?.netName||s?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",sheetName:r?.sheet_name||r?.sheetName||s?.dataset?.sheetName||r?.objectId||"",sheetFile:r?.sheet_file||r?.sheetFile||s?.dataset?.sheetFile||"",feature:r}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||s?.dataset?.pin?{kind:"pin",featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",pinNumber:r?.pinNumber||s?.dataset?.pin||"",pinName:r?.pinName||"",netUid:o,netName:c,feature:r}:i==="symbol_body"||i==="symbol_instance"||i==="component"||s?.dataset?.ref?{kind:"component",featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",netUid:o,netName:c,feature:r}:{kind:o?"feature":i,featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:r}}setSelection(e){this.selected=e||null;for(let s of this.host.querySelectorAll(".prism-svg-selected"))s.classList.remove("prism-svg-selected");for(let s of this.host.querySelectorAll("[data-prism-overlay='selection']"))s.replaceChildren();let r=e?.featureKey||"";if(r){for(let s of this.entries()){for(let n of s.index.featureToElements.get(r)||[])n.classList.add("prism-svg-selected");this.drawSelectionOverlay(s,e)}for(let s of this.index.featureToElements.get(r)||[])s.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let r=performance.now();for(let s of this.entries())this.updateEntryHighlight(s);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-r;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-r}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let r=mi(e.svg,e.page),s=document.createElementNS(pn,"rect");s.setAttribute("x",String(r[0])),s.setAttribute("y",String(r[1])),s.setAttribute("width",String(r[2])),s.setAttribute("height",String(r[3])),s.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(s);let a=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of a){let o=tS(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let s=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(s)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let r=this.entryForPoint(e.clientX,e.clientY);if(!r)return null;let s=this.clientToSvg(r,e.clientX,e.clientY);if(!s)return null;let n=Math.max(.18,5*sS(r)),i=r.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&qp(o)).filter(o=>s[0]>=(o.domBoundsMm||o.boundsMm)[0]-n&&s[0]<=(o.domBoundsMm||o.boundsMm)[2]+n&&s[1]>=(o.domBoundsMm||o.boundsMm)[1]-n&&s[1]<=(o.domBoundsMm||o.boundsMm)[3]+n).map(o=>({feature:o,priority:aS(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:r,feature:i,point:s}:null}entryForPoint(e,r){for(let s of[...this.entries()].reverse()){let n=s.container.getBoundingClientRect();if(e>=n.left&&e<=n.right&&r>=n.top&&r<=n.bottom)return s}if(this.container){let s=this.container.getBoundingClientRect();if(e>=s.left&&e<=s.right&&r>=s.top&&r<=s.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,r,s){if(!e?.container||!e?.svg||!e?.page)return null;let n=e.container.getBoundingClientRect();if(!n.width||!n.height)return null;let a=mi(e.svg,e.page);return[a[0]+(r-n.left)/n.width*a[2],a[1]+(s-n.top)/n.height*a[3]]}drawSelectionOverlay(e,r){if(!e?.selectionOverlay||!r?.featureKey)return;let s=e.index.featureByKey.get(r.featureKey),n=s?.domBoundsMm||s?.boundsMm;if(!n)return;let[a,i,o,c]=n,l=document.createElementNS(pn,"rect");l.setAttribute("x",String(a)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-a))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=mi(this.svg,this.activePage),r=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,s=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,n=this.host.getBoundingClientRect(),a=Math.min(n.width/r,n.height/s)*.92;this.view.scale=gi(a,.02,80),this.view.tx=(n.width-r*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(n.height-s*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let r=this.index.featureToElements.get(e.featureKey)||[],s=Hp(r);if(!s)return;let n=this.host.getBoundingClientRect(),a=Math.max(1,s[2]-s[0]),i=Math.max(1,s[3]-s[1]),o=Math.min(n.width/a,n.height/i)*.36;this.view.scale=gi(o,.04,80),this.view.tx=n.width/2-(s[0]+s[2])/2*this.view.scale,this.view.ty=n.height/2-(s[1]+s[3])/2*this.view.scale,this.applyTransform()}pan(e,r){this.active&&(this.view.tx+=e,this.view.ty+=r,this.applyTransform())}zoom(e,r,s){if(!this.active)return;let n=this.host.getBoundingClientRect(),a=(r??n.left+n.width/2)-n.left,i=(s??n.top+n.height/2)-n.top,o=this.screenToSvg(a,i),c=Math.exp(-e*.0016);this.view.scale=gi(this.view.scale*c,.02,80),this.view.tx=a-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,r){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(r-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let r=[...this.mountedPages.entries()].filter(([s])=>!e.has(s)).sort((s,n)=>(s[1].lastUsed||0)-(n[1].lastUsed||0));for(let[s,n]of r){if(this.mountedPages.size<=this.maxMountedWorldPages)break;n.container.remove(),this.mountedPages.delete(s)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,n])=>n?.template);if(e.length<=this.maxCachedSvgPages)return;let r=new Set([...this.mountedPages.values()].map(n=>this.svgUrlForPage(n.page)));this.activePage&&r.add(this.svgUrlForPage(this.activePage));let s=e.filter(([n])=>!r.has(n)).sort((n,a)=>(n[1].lastUsed||0)-(a[1].lastUsed||0));for(let[n]of s){if([...this.svgCache.values()].filter(a=>a?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(n)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(s=>s?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((s,n)=>s+(n.byteLength||0),0);let r=performance?.memory;this.lastStats.heapMb=r?.usedJSHeapSize?r.usedJSHeapSize/1048576:null}};function XM(t,e,r){for(let a of[...t.querySelectorAll("*")]){if(KM.has(a.localName.toLowerCase())){a.remove();continue}for(let i of[...a.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){a.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&Wp(l)){if((c==="href"||c==="xlink:href")&&a.localName.toLowerCase()==="image"&&oS(l))continue;a.removeAttribute(o);continue}c==="style"&&a.setAttribute(o,lS(l))}}let s=`prism-${dl(r)}-`,n=new Map;for(let a of t.querySelectorAll("[id]")){let i=a.getAttribute("id"),o=`${s}${dl(i)}`;n.set(i,o),a.setAttribute("id",o)}for(let a of t.querySelectorAll("*"))for(let i of[...a.attributes]){let o=i.name.toLowerCase(),c=i.value||"";VM.has(o)&&(c.startsWith("#")&&n.has(c.slice(1))?c=`#${n.get(c.slice(1))}`:cS(c)&&(c=new URL(c,e).toString())),c=dS(c,n),a.setAttribute(i.name,c)}}function Up(t,e,r){let s=new Map,n=new Map,a=new Map,i=[];for(let u of r){let f=JM(u,e);i.push(f),n.set(f.stableKey,f),a.set(Number(f.id||0),f);for(let p of QM(f))s.has(p)||s.set(p,[]),s.get(p).push(f)}let o=new Map,c=new Map,l=new Map;for(let u of i)l.set(u.stableKey,u);for(let u of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=$M(u,s,e);if(f&&!qp(f)||!f&&!iS(u))continue;let p=ZM(u,e),y=f?.stableKey||p,h=f?.netUid||"",d=f?.netName||"";u.classList.add("prism-feature"),u.dataset.featureKey=y,u.dataset.sourceId=f?.sourceId||u.dataset.uuid||u.dataset.elementKey||"",u.dataset.role=f?.kind||u.dataset.primitive||u.dataset.ref||"feature",f?.id&&(u.dataset.featureId=String(f.id)),h&&(u.dataset.netUid=h),d&&(u.dataset.netName=d),u.id||(u.id=`prism-feature-${dl(y)}`),Vp(o,y,u),l.set(y,f||{id:0,stableKey:y,kind:u.dataset.role,sourceId:u.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),h&&Vp(c,h,u)}for(let[u,f]of o){let p=l.get(u),y=Hp(f);p&&y&&(p.domBoundsMm=rS(p.boundsMm,y))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:a,bySource:s,features:i}}function $M(t,e,r){let n=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!n.length)return null;let a=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return n.map(i=>({feature:i,score:YM(i,a,r)})).sort((i,o)=>o.score-i.score)[0].feature}function YM(t,e,r){let s=0,n=String(t.kind||"").toLowerCase();return t.sheetInstancePath===r.sheetInstancePath&&(s+=20),t.netUid&&(s+=4),e&&n.includes(e)&&(s+=8),e==="symbol"&&n==="symbol_body"&&(s+=12),(e==="label"||e==="port")&&(n.includes("label")||n.includes("port"))&&(s+=12),e==="sheet"&&n==="sheet"&&(s+=12),n!=="record"&&(s+=2),n.includes("pin")&&(s+=2),s}function JM(t,e){let r=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:r,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${r}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function QM(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function ZM(t,e){let r=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",s=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${r}|0|${s}|0`}function eS(t){let e=document.createElementNS(pn,"style");e.textContent=`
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
  `,t.prepend(e)}function Dp(t){let e=document.createElementNS(pn,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function zp(t){let e=document.createElementNS(pn,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function tS(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let r of[e,...Array.from(e.querySelectorAll?.("*")||[])])r instanceof SVGElement&&(r.removeAttribute("filter"),r.style.pointerEvents="none",r.style.stroke="#18ef52",r.style.fill="none",r.style.opacity="0.98",r.style.vectorEffect="non-scaling-stroke");return e}function Hp(t){let e=null;for(let r of t)if(r.getBBox)try{let s=r.getBBox(),n=[s.x,s.y,s.x+s.width,s.y+s.height];e=e?[Math.min(e[0],n[0]),Math.min(e[1],n[1]),Math.max(e[2],n[2]),Math.max(e[3],n[3])]:n}catch{}return e}function rS(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function mi(t,e){let r=t.getAttribute("viewBox");if(r){let s=r.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s.every(Number.isFinite))return s}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function Gp(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function sS(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let r=mi(t.svg,t.page);return Math.max(r[2]/e.width,r[3]/e.height)}function nS(t){let e=String(t?.kind||"").toLowerCase(),r=String(t?.semanticRole||"").toLowerCase(),s=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||r.includes("page")||e.includes("background")||r.includes("background")||s.includes("background")||s.includes("sheet_header")||s.includes("sheet header")||s.includes("drawing-sheet")}function aS(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function qp(t){if(!t||nS(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function iS(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function Kp(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function Vp(t,e,r){t.has(e)||t.set(e,[]),t.get(e).push(r)}function Wp(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function oS(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function cS(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function lS(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,r)=>{let s=r.trim().replace(/^['"]|['"]$/g,"");return Wp(s)?"none":e})}function dS(t,e){let r=String(t||"");return r=r.replace(/url\(#([^)]+)\)/g,(s,n)=>e.has(n)?`url(#${e.get(n)})`:s),r=r.replace(/^#(.+)$/,(s,n)=>e.has(n)?`#${e.get(n)}`:s),r}function dl(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function gi(t,e,r){return Math.max(e,Math.min(r,t))}function $p(t,e,r=0){return[t/1e3,-e/1e3,r]}function uS({rotation:t=0,mirror:e=!1,tilt:r=0}){let s=e?[-1,0,0]:[1,0,0],n=[0,1,0],a=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=s.map((h,d)=>i*h+o*n[d]),l=n.map((h,d)=>-o*s[d]+i*h),u=Math.cos(r),f=Math.sin(r),p=a.map((h,d)=>u*h-f*l[d]),y=l.map((h,d)=>f*a[d]+u*h);return{right:c,up:y,back:p}}function fl(t,e,r,s,n=0){let{up:a,back:i}=uS(t),o=$p(t.center[0],t.center[1],n),c=s*3,l=o.map((p,y)=>p+i[y]*c),u=1/(t.zoom*1e3),f=pa(e*u,r*u,-s*40,s*40);return Yt(f,ha(l,o,a))}function fS(t,e,r,s){let[n,a,i]=s,o=t[0]*n+t[4]*a+t[8]*i+t[12],c=t[1]*n+t[5]*a+t[9]*i+t[13],l=t[3]*n+t[7]*a+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*r]:null}function bn(t){let e=t[0]*1e3,r=t[3]*1e3,s=-t[4]*1e3,n=-t[1]*1e3;return{box:{x:e,y:s,w:r-e,h:n-s},bottom:t[2]+t[5]<0}}function hl(t,e){return t?e?t[2]:t[5]:0}function Yp(t,e,r,s,n){let a=Jt(t),i=fl(e,r,s,a,e.focusZ??0);return fS(i,r,s,$p(n[0],n[1],e.focusZ??0))}var hS=([t,e,r,s])=>({x:Math.min(t,r),y:Math.min(e,s),w:Math.abs(r-t),h:Math.abs(s-e)}),ul=t=>[t.x+t.w/2,t.y+t.h/2],Xp=new WeakMap;function pS(t,e){let r=Xp.get(t);if(r)return r;let s=new Map,n=new Map;for(let c of t.features.values()){if(c.sourceUid&&s.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let u=`${l[1]}\0${l[2]}`;n.has(u)||n.set(u,[]),n.get(u).push(c)}let a=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&a.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:s,padsByFootprintPin:n,bodies:a,objects:i};return Xp.set(t,o),o}function Jp({scene:t,topology:e},r,s){let n=String(r),a=t.componentFeatures.get(n);if(!a)return null;let i=pS(t,e),o=t.features.get(Number(a.featureId)),c=i.bodies.get(n),l=o?.bounds?bn(o.bounds).box:c?hS(c.bbox_mm.map(Number)):null,u=o?.bounds?bn(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(s!=null&&s!==""){let y=(e?.terminals||[]).find(d=>d.designator===n&&String(d.pin)===String(s)),h=y?.pcb_pad_id?i.objects.get(y.pcb_pad_id):null;if(f=h?.source_ids?.[0]&&i.bySource.get(String(h.source_ids[0]))||null,!f){let d=i.padsByFootprintPin.get(`${a.footprint}\0${s}`)||[],b=l?ul(l):null,g=1/0;for(let m of d){let w=ul(bn(m.bounds).box),v=b?Math.hypot(w[0]-b[0],w[1]-b[1]):0;v<g&&([g,f]=[v,m])}}}let p=f?.bounds?bn(f.bounds).box:null;return!l&&p&&(l=p,u=bn(f.bounds).bottom),l?{reference:n,pin:f?String(s):null,focus:l,anchor:ul(p||l),anchorBox:p,bottom:u,surfaceZ:hl(t.runtimeBounds,u)}:null}var wi=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,r,s){this.#e.set(e,{matrix:r,at:s})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let r=[];for(let[s,n]of this.#e)e-n.at>this.ttlMs?this.#e.delete(s):r.push(n.matrix);return r}};var Mi=1.5*1024*1024*1024;function pl(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:Mi}function Qp(t,e){if(e.netName||e.netUid){let r=e.netUid&&t.find(s=>s.uid===e.netUid)||e.netName&&Fr(t,e.netName);return r?{kind:"net",id:Number(r.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Zp(t,e){if(!t||!e||t.occurrence!=null)return!1;let r=s=>String(s??"");return t.reference||e.reference?r(t.reference)===r(e.reference)&&r(t.pin)===r(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?r(t.netName)===r(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function eb(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function tb(t,e){return e&&!t?"enter":!e&&t?"leave":null}function bS(t){return(Array.isArray(t)?t:[]).map((e,r)=>{let s=tc(e?.color??Js[r%Js.length]);return{key:String(e?.key??r),mark:s,color:`#${(s&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(n=>n&&typeof n.occurrence=="string"&&typeof n.net=="string")}})}function bl(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var gS=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setShowVias","setRealisticColors","setBoardAppearance","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),vi=class{#e=null;constructor(e=bl()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let r=this.port;r?.takeEcho?.(this.shared.selection)||r&&r.quietly(()=>this.applySelection(r,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(pl(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,r,s=null){this.port?.setLayerVisible(e,r,s)}applyLayerPreset(e,r=null){this.port?.applyLayerPreset(e,r)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setShowVias(e){this.port?.setShowVias(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardAppearance(e){this.port?.setBoardAppearance(e)}setBoardLayerVisible(e,r,s){this.port?.setBoardLayerVisible(e,r,s)}setSeparation(e,r=null){this.port?.setSeparation(e,r)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,r){return Promise.resolve(this.port?.pickAt(e,r)??null)}projectComponent(e,r){return this.port?.projectComponent(e,r)??null}projectPoint(e,r){return this.port?.projectPoint(e,r)??null}},mS=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),xi=class extends vi{#e=[];#s=null;#n="pcb";#o=new Set;#c=null;#t=null;#l=!0;#a=null;#i=new Map;#r={shown:null,style:null,selection:null};attach(e,{workspace:r="pcb"}={}){this.#n=r,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#n),this.#s&&e.setHiddenComponents(this.#s),this.shared.gpuBudget!=null&&e.setGpuBudget(pl(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,r){await e.loadAnalyticPack(r.bytes,r.options),r.overlay&&e.setAnalyticOverlay(r.overlay),this.#a&&e.setAnalyticRelief(this.#a),r.style&&e.setAnalyticStyle(r.style),r.vectors&&e.setAnalyticVectors(r.vectors)}async#h(e){for(let[r,s]of this.#i)await e.loadMeshPack(s,{key:r});this.port===e&&(this.#r.style&&e.setMeshStyle(this.#r.style),this.#r.shown!=null&&e.setMeshPack(this.#r.shown),this.#r.selection!=null&&e.setMeshSelection(this.#r.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,r){r?.occurrence!=null&&e.selectOccurrence(r.occurrence),r?eb(e,Qp(e.nets(),r)):e.clearSelection()}setWorkspace(e){this.#n=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let r=this.port;r&&this.#d(r,this.#e)}#d(e,r){let s=Cu(e.nets(),r),n=e.anyEmphasis();e.setHighlightedNetIds(s);let a=e.anyEmphasis(),i=tb(n,a);i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&a&&e.isolateLitNets()}setHiddenComponents(e){this.#s=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#s)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,r,s){return!!this.port?.renderInset(e,r,s)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let r=this.port;return r?hl(r.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,r){let s=this.port;return s?Jp(s.insetBoard(),e,r):null}projectInset(e,r,s,n){let a=this.port;return a?Yp(a.insetBoard().scene.runtimeBounds,e,r,s,n):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,r={}){let s=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:s,options:r,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(s,r):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#a=e||null,this.port?.setAnalyticRelief(this.#a)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,r){return this.port?.analyticProbe(e,r)??null}analyticAt(e,r){return this.port?.analyticAt(e,r)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,r={}){let s=e instanceof Uint8Array?e.slice():new Uint8Array(e),n=this.port;if(!n){let i=String(r.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,s),null}let a=await n.loadMeshPack(s,r);return a&&this.#i.set(a.key,s),a}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#r.shown=e??null,this.#r.selection=null,this.port?.setMeshPack(this.#r.shown)??null}setMeshStyle(e){return this.#r.style={...this.#r.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#r.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#r.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,r){return this.port?.meshElementAt(e,r)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,r){let s=!!this.port?.frameMeshElement(e,r);return s&&(this.#r.selection=Number(e)),s}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#r.shown===String(e)&&(this.#r.shown=null),this.port?.unloadMeshPack(e)}},yS=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setHarnessEmphasis","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),ki=class extends vi{#e=null;#s=null;#n=null;#o=!1;#c=!1;#t=null;#l=0;#a={...yr};attach(e,{moveAllowed:r=!1}={}){this.#o=!!r,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(pl(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#s&&this.#i(e,this.#s),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setHarnessEmphasis(this.#t),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#a}),this.#n!=null&&e.setLabelsVisible(this.#n)}applySelection(e,r){if(!r){e.clearSelection();return}if(e.focusPlacement(r.occurrence)!=="board")return;let s=Qp(e.nets(),r);s.kind==="board"?e.selectBoardContext():eb(e,s)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#s=Array.isArray(e)?e:[];let r=this.port;return r?this.#i(r,this.#s):[]}#i(e,r){let s=e.anyEmphasis(),n=e.setEmphasisSets(bS(r));if(!n)return[];let a=e.anyEmphasis(),i=tb(s,a);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&a&&e.isolateLitNets(),n}frameNetEmphasis(e=null,r=null){return this.port?.frameNetEmphasis(e,r)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,r){this.port?.setMoveMode(e,r)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setHarnessEmphasis(e){this.#t=e??{},this.port?.setHarnessEmphasis(this.#t)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#a=La(e,this.#a),this.port?.setMoveSnap({...this.#a})}pickSurfaceAt(e,r){return this.port?.pickSurfaceAt(e,r)??null}setLabelsVisible(e){this.#n=!!e,this.port?.setLabelsVisible(this.#n)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,r=!1){this.port?.viewAxis(e,r)}};function rb(t){let e=(r,s)=>{for(let n of r)Object.defineProperty(t,n,{configurable:!0,writable:!0,value(...a){return s(this)[n](...a)}})};e(gS,r=>r.activeMode),e(mS,r=>r.modes.board),e(yS,r=>r.modes.system)}var gl=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),pt=256,Kr=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function sb(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function gn(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(sb),[...t]}let e=gl[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function us(t,e=pt){let r=gn(t).map(sb),s=new Float32Array(e*4);for(let n=0;n<e;n++){let a=n/(e-1)*(r.length-1),i=Math.min(r.length-2,Math.floor(a)),o=a-i;for(let c=0;c<3;c++)s[n*4+c]=r[i][c]*(1-o)+r[i+1][c]*o;s[n*4+3]=1}return s}function ml(t={},e=Kr){let r={...e,...t||{}};gn(r.fieldColormap),gn(r.arrowColormap);let s=(n,a)=>{if(!(Number(r[n])>0&&Number(r[n])<=a))throw new RangeError(`${n} must be in (0, ${a}]`);r[n]=Number(r[n])};if(s("arrowDensity",400),s("arrowWidth",.5),s("arrowMinLength",1),!Array.isArray(r.arrowOutline)||r.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return r}var fs=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,nb.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Q.analyticpack_barrelRecords(this.__wbg_ptr);return kn.__wrap(e)}bindingJson(e){let r,s;try{let i=Q.analyticpack_bindingJson(this.__wbg_ptr,e);var n=i[0],a=i[1];if(i[3])throw n=0,a=0,Si(i[2]);return r=n,s=a,Sn(n,a)}finally{Q.__wbindgen_free(r,s,1)}}headerJson(){let e,r;try{let a=Q.analyticpack_headerJson(this.__wbg_ptr);var s=a[0],n=a[1];if(a[3])throw s=0,n=0,Si(a[2]);return e=s,r=n,Sn(s,n)}finally{Q.__wbindgen_free(e,r,1)}}lowerSlice(e,r){let s=MS(e,Q.__wbindgen_malloc,Q.__wbindgen_realloc),n=En,a=Q.analyticpack_lowerSlice(this.__wbg_ptr,s,n,r);if(a[2])throw Si(a[1]);return Mn.__wrap(a[0])}constructor(e){let r=kS(e,Q.__wbindgen_malloc),s=En,n=Q.analyticpack_new(r,s);if(n[2])throw Si(n[1]);return this.__wbg_ptr=n[0],nb.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let r=Q.analyticpack_operationNetIndices(this.__wbg_ptr,e);var s=_t(r[0],r[1]).slice();return Q.__wbindgen_free(r[0],r[1]*4,4),s}};Symbol.dispose&&(fs.prototype[Symbol.dispose]=fs.prototype.free);var kn=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,ab.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,ab.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_barrelrecords_free(e,0)}floats(){let e=Q.barrelrecords_floats(this.__wbg_ptr);var r=Ei(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}skipped(){return Q.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Q.barrelrecords_words(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}};Symbol.dispose&&(kn.prototype[Symbol.dispose]=kn.prototype.free);var Mn=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,ib.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,ib.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Q.loweredslicerecords_batches(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}contourEdgeOperations(){let e=Q.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}contourEdges(){let e=Q.loweredslicerecords_contourEdges(this.__wbg_ptr);var r=Ei(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}covers(){let e=Q.loweredslicerecords_covers(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}cutIndices(){let e=Q.loweredslicerecords_cutIndices(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}edgeCuts(){let e=Q.loweredslicerecords_edgeCuts(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}fanVertices(){let e=Q.loweredslicerecords_fanVertices(this.__wbg_ptr);var r=Ei(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}outlineEdges(){let e=Q.loweredslicerecords_outlineEdges(this.__wbg_ptr);var r=Ei(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}outlineShapes(){let e=Q.loweredslicerecords_outlineShapes(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}shapeCuts(){let e=Q.loweredslicerecords_shapeCuts(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}shapes(){let e=Q.loweredslicerecords_shapes(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}statsJson(){let e,r;try{let s=Q.loweredslicerecords_statsJson(this.__wbg_ptr);return e=s[0],r=s[1],Sn(s[0],s[1])}finally{Q.__wbindgen_free(e,r,1)}}subtractShapes(){return Q.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(Mn.prototype[Symbol.dispose]=Mn.prototype.free);function wS(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,r){throw new Error(Sn(e,r))},__wbindgen_cast_0000000000000001:function(e,r){return Sn(e,r)},__wbindgen_init_externref_table:function(){let e=Q.__wbindgen_externrefs,r=e.grow(4);e.set(0,void 0),e.set(r+0,void 0),e.set(r+1,null),e.set(r+2,!0),e.set(r+3,!1)}}}}var nb=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_analyticpack_free(t,1)),ab=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_barrelrecords_free(t,1)),ib=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_loweredslicerecords_free(t,1));function Ei(t,e){return t=t>>>0,vS().subarray(t/4,t/4+e)}function _t(t,e){return t=t>>>0,xS().subarray(t/4,t/4+e)}var mn=null;function vS(){return(mn===null||mn.byteLength===0)&&(mn=new Float32Array(Q.memory.buffer)),mn}function Sn(t,e){return ES(t>>>0,e)}var yn=null;function xS(){return(yn===null||yn.byteLength===0)&&(yn=new Uint32Array(Q.memory.buffer)),yn}var wn=null;function vn(){return(wn===null||wn.byteLength===0)&&(wn=new Uint8Array(Q.memory.buffer)),wn}function kS(t,e){let r=e(t.length*1,1)>>>0;return vn().set(t,r/1),En=t.length,r}function MS(t,e,r){if(r===void 0){let o=xn.encode(t),c=e(o.length,1)>>>0;return vn().subarray(c,c+o.length).set(o),En=o.length,c}let s=t.length,n=e(s,1)>>>0,a=vn(),i=0;for(;i<s;i++){let o=t.charCodeAt(i);if(o>127)break;a[n+i]=o}if(i!==s){i!==0&&(t=t.slice(i)),n=r(n,s,s=i+t.length*3,1)>>>0;let o=vn().subarray(n+i,n+s),c=xn.encodeInto(t,o);i+=c.written,n=r(n,s,i,1)>>>0}return En=i,n}function Si(t){let e=Q.__wbindgen_externrefs.get(t);return Q.__externref_table_dealloc(t),e}var Ai=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});Ai.decode();var SS=2146435072,yl=0;function ES(t,e){return yl+=e,yl>=SS&&(Ai=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),Ai.decode(),yl=e),Ai.decode(vn().subarray(t,t+e))}var xn=new TextEncoder;"encodeInto"in xn||(xn.encodeInto=function(t,e){let r=xn.encode(t);return e.set(r),{read:t.length,written:r.length}});var En=0,AS,TS,Q;function IS(t,e){return TS=t,Q=t.exports,AS=e,mn=null,yn=null,wn=null,Q.__wbindgen_start(),Q}async function _S(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(n){if(r(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",n);else throw n}let s=await t.arrayBuffer();return await WebAssembly.instantiate(s,e)}else{let s=await WebAssembly.instantiate(t,e);return s instanceof WebAssembly.Instance?{instance:s,module:t}:s}function r(s){switch(s){case"basic":case"cors":case"default":return!0}return!1}}async function ob(t){if(Q!==void 0)return Q;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=wS();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:r,module:s}=await _S(await t,e);return IS(r,s)}var cb={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var lb="prism-kicad-analytic.wasm",NS=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),hs=1e3,wl=null;function Tn(){return String(cb.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function hb(){let t=Tn();try{return new URL(`${lb}?v=${t}`,import.meta.url)}catch{return`/${lb}?v=${t}`}}function CS(t=hb()){return wl??=ob({module_or_path:t}).catch(e=>{throw wl=null,e}),wl}function BS(t,e,r=hs){let s=t.lowerSlice(e,r);try{return{shapes:new Uint32Array(s.shapes()),subtractShapes:s.subtractShapes(),fanVertices:new Float32Array(s.fanVertices()),covers:new Uint32Array(s.covers()),batches:new Uint32Array(s.batches()),contourEdges:new Float32Array(s.contourEdges()),contourEdgeOperations:new Uint32Array(s.contourEdgeOperations()),shapeCuts:new Uint32Array(s.shapeCuts()),edgeCuts:new Uint32Array(s.edgeCuts()),cutIndices:new Uint32Array(s.cutIndices()),outlineEdges:new Float32Array(s.outlineEdges()),outlineShapes:new Uint32Array(s.outlineShapes()),stats:JSON.parse(s.statsJson())}}finally{s.free()}}function Ii(){return String(hb())}async function Vr(t,{wasm:e}={}){await CS(e);let r=new fs(t instanceof Uint8Array?t:new Uint8Array(t)),s=JSON.parse(r.headerJson());if(!NS.includes(s.schema))throw new Error(`unsupported materialization schema ${s.schema}`);return{header:s,lowerSlice(n,a=hs){return BS(r,n,a)},barrels(){let n=r.barrelRecords();try{return{floats:new Float32Array(n.floats()),words:new Uint32Array(n.words()),skipped:n.skipped()}}finally{n.free()}},binding(n){return JSON.parse(r.bindingJson(n))},netIndices(){return new Uint32Array(r.operationNetIndices(ps(s)))},free(){r.free()}}}function ps(t){return(t.chunks||[]).reduce((e,r)=>e+Number(r.operation_count||0),0)}function OS(t,e){let r=null;for(let s of t.chunks||[]){if(s.slice_key!==e)continue;let n=s.bounds,a=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(i=>i/1e6);r=r?[Math.min(r[0],a[0]),Math.min(r[1],a[1]),Math.max(r[2],a[2]),Math.max(r[3],a[3])]:a}return r}var PS={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},pb=1e-6,bb=2e-6,db=1e-7,ub={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function FS(t){let e=String(t||"").trim(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(r?[0,2,4].map(n=>parseInt(r[1].slice(n,n+2),16)):ub[e.toLowerCase()]||ub["fr4 natural"]).map(n=>n/255),1]}function gb(t,e,r=0){let s=new Map((e||[]).map(d=>[String(d.name),d])),n=[...t.stack?.slices||[]].sort((d,b)=>d.order-b.order),a=n.filter(d=>d.role==="conductor"),i=d=>Number(s.get(String(d?.kicad_layer||""))?.id||0),o=i(a[0]),c=i(a[a.length-1]),l=[],u=[];for(let d of n){let b=PS[d.role],g=s.get(String(d.kicad_layer||"")),m=OS(t,d.key);if(!b||!g||!m){b&&u.push(d.key);continue}let w=Number(g.z_mm||0)/1e3+r,v=(Number(g.thickness_mm)||Number(d.thickness_nm||0)/1e6)/2e3,x=d.side==="back"||b!=="dielectric"&&b!=="copper"&&w<r,A={key:d.key,role:b,layerId:Number(g.id),side:d.side||null,bounds:m};if(b==="dielectric"){A.color=FS(g.color);let S=[...a].reverse().find(I=>I.order<d.order),T=a.find(I=>I.order>d.order),R=[i(S)||i(T),i(T)||i(S)],_={zTop:w+v,zBottom:w-v};l.push({...A,..._,face:"top",z:w+v-db,faceDown:!1,outer:!1,offsetLayers:R}),l.push({...A,..._,face:"bottom",z:w-v+db,faceDown:!0,outer:!1,offsetLayers:R})}else if(b==="copper"){let S=a.indexOf(d),T=S===a.length-1&&a.length>1,R=S===0||T,_={...A,bottom:T,outer:R,zTop:w+v,zBottom:w-v,offsetLayers:[Number(g.id),Number(g.id)]};l.push({..._,face:"top",z:w+v,faceDown:!1,mark:R&&!T,walls:!T}),l.push({..._,face:"bottom",z:w-v,faceDown:!0,mark:T,walls:T})}else{let S=b==="silk"?bb:b==="paste"?pb:0,T=x?c:o;l.push({...A,z:x?w-v-S:w+v+S,faceDown:x,outer:!1,thickness:v*2,offsetLayers:[T,T]})}}LS(l);let f=l.filter(d=>d.role==="dielectric"),p=f.filter(d=>!d.faceDown).sort((d,b)=>b.z-d.z)[0],y=f.filter(d=>d.faceDown).sort((d,b)=>d.z-b.z)[0];for(let d of f)d.skin=d===p||d===y;let h={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((d,b)=>h[d.role]-h[b.role]),{planned:l,unmatched:u}}function kl(t){return t.role==="mask"||t.role==="silk"||t.role==="paste"?!0:t.role==="dielectric"?!!t.skin:!!t.outer}function LS(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let r=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!r)continue;let s=e.faceDown?-1:1,n=e.faceDown?r.zTop:r.zBottom,a=e.faceDown?r.zBottom:r.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=n+s*o):e.role==="silk"?e.zLow=n+s*(o+bb):e.z=a+s*pb}}function Ml(t,e){let r=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let s=0;s<Math.min(e,t.length);s+=1)r[s]=Number(t[s]);else for(let[s,n]of Object.entries(t||{})){let a=Number(s);Number.isInteger(a)&&a>=0&&a<e&&(r[a]=Number(n))}return r}function bs(t){let e=1/0,r=-1/0;for(let s of t)Number.isFinite(s)&&(e=Math.min(e,s),r=Math.max(r,s));return Number.isFinite(e)?[e,r]:[0,1]}function _i(t){let e=new Map,r=1e3;for(let s of t.slices||[]){if(!(s.nx>0&&s.ny>0)||s.values.length!==s.nx*s.ny)throw new Error(`grid field slice ${s.slice_key} has ${s.values.length} values for ${s.nx} x ${s.ny} cells`);e.set(s.slice_key,{originMm:[(t.origin_x_m+s.ix0*t.dx_m)*r,(t.origin_y_m+s.iy0*t.dy_m)*r],pitchMm:[t.dx_m*r,t.dy_m*r],width:s.nx,height:s.ny,values:s.values})}return e}function mb(t){let e=new Map;for(let s of t||[])e.has(s.slice_key)||e.set(s.slice_key,[]),e.get(s.slice_key).push(s);let r=new Map;for(let[s,n]of e){let a=Number(n[0].pitch_nm);if(!(a>0)||n.some(p=>Number(p.pitch_nm)!==a))throw new Error(`field tiles of ${s} must share one positive pitch`);let i=Math.min(...n.map(p=>p.origin_nm[0])),o=Math.min(...n.map(p=>p.origin_nm[1])),c=(p,y)=>{let h=(p-y)/a;if(!Number.isInteger(h))throw new Error(`field tile of ${s} is off its pitch grid`);return h},l=Math.max(...n.map(p=>c(p.origin_nm[0],i)+p.width)),u=Math.max(...n.map(p=>c(p.origin_nm[1],o)+p.height)),f=new Float32Array(l*u).fill(Number.NaN);for(let p of n){let y=c(p.origin_nm[0],i),h=c(p.origin_nm[1],o);for(let d=0;d<p.height;d+=1)f.set(p.values.subarray?p.values.subarray(d*p.width,(d+1)*p.width):p.values.slice(d*p.width,(d+1)*p.width),(h+d)*l+y)}r.set(s,{originMm:[i/1e6,o/1e6],pitchMm:a/1e6,width:l,height:u,values:f})}return r}var An=8,Ti=8,fb=4294967295,jS=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024,via:dn}),vl=16;function US(t,e,r){let s=null;for(let n=0;t&&n+3<t.length;n+=4){let a=[t[n],t[n+1]],i=[t[n+2],t[n+3]],o=[i[0]-a[0],i[1]-a[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-a[0])*o[0]+(e[1]-a[1])*o[1])/c)),u=Math.hypot(e[0]-a[0]-l*o[0],e[1]-a[1]-l*o[1]);if(u>r||s&&u>=s.distance)continue;let f=Math.sqrt(c),p=[o[1]/f,o[0]/f];s={distance:u,normal:p,offset:(p[0]*a[0]-p[1]*a[1])/1e3}}return s&&{normal:s.normal,offset:s.offset}}function yb(t,e,r,s=null){let n=(t.stack?.slices||[]).filter(h=>h.role==="conductor").sort((h,d)=>h.order-d.order),a=new Map((r||[]).filter(h=>h.role===void 0||h.role==="copper").map(h=>[h.key,h])),i=h=>{let d=a.get(h.key);if(!d)return null;if(d.zTop!==void 0)return{top:d.zTop,bottom:d.zBottom,layerId:d.layerId};let b=Number(h.thickness_nm||0)/1e9;return d.bottom?{top:d.z+b,bottom:d.z,layerId:d.layerId}:{top:d.z,bottom:d.z-b,layerId:d.layerId}},o=Math.floor(e.floats.length/An),c=new ArrayBuffer(o*vl*4),l=new Float32Array(c),u=new Uint32Array(c),f=0,p=e.skipped||0;for(let h=0;h<o;h+=1){let d=e.floats.subarray(h*An,(h+1)*An),b=e.words.subarray(h*Ti,(h+1)*Ti),[g,m]=[Math.min(b[1],b[2]),Math.max(b[1],b[2])],w=n.filter(R=>R.order>=g&&R.order<=m&&(b[3]===fb||R.order>b[3])&&(b[4]===fb||R.order<b[4])),v=w.length?i(w[0]):null,x=w.length?i(w[w.length-1]):null;if(!v||!x){p+=1;continue}let A=f*vl;l.set([d[0]/1e3,-d[1]/1e3,d[2]/1e3,-d[3],d[4]/1e3,d[5]/1e3,v.top,x.bottom],A);let S=n.indexOf(w[0])|n.indexOf(w[w.length-1])<<5;u.set([b[0],v.layerId,x.layerId,b[5]|S<<qa],A+8);let T=b[5]&jS.castellated?US(s,[d[0],d[1]],d[4]+d[2]):null;l.set(T?[T.normal[0],T.normal[1],T.offset,0]:[0,0,1,0],A+12),f+=1}let y=n.map(h=>a.get(h.key)?.layerId??null);return{data:c.slice(0,f*vl*4),count:f,skipped:p,layers:y}}var xl=12,DS=0,zS=1;function Sl(t,e,r,s=0){let n=(r||[]).filter(d=>d.role==="soldermask").map(d=>Number(d.z_mm)/1e3+s+Math.sign(Number(d.z_mm))*Number(d.thickness_mm||0)/2e3),a=n.length?Math.max(...n):null,i=n.length?Math.min(...n):null,o=t.filter(d=>d.role==="dielectric"&&d.face==="top"),c=o.find(d=>e.get(d.key)?.contourEdges?.length),l=c?e.get(c.key).contourEdges:null,u=[],f=(d,b,g,m,w,v)=>{let x=e.get(d.key)?.contourEdges||l;if(x?.length)for(let A=0;A+3<x.length;A+=4)u.push([x[A],x[A+1],x[A+2],x[A+3],b,g,m,w,v])};for(let d of o)f(d,d.zTop,d.zBottom,d.offsetLayers[0],d.offsetLayers[1],DS);for(let d of t.filter(b=>b.role==="copper"&&b.face==="top")){let b=A=>Math.min(Math.abs(A.zBottom-d.zTop),Math.abs(A.zTop-d.zBottom)),g=[...o].sort((A,S)=>b(A)-b(S))[0];if(!g)continue;let m=d.outer&&!d.bottom,w=d.outer&&d.bottom,v=m&&a!=null?Math.max(a,d.zTop):d.zTop,x=w&&i!=null?Math.min(i,d.zBottom):d.zBottom;f(g,v,x,d.layerId,d.layerId,zS)}let p=new ArrayBuffer(u.length*xl*4),y=new Float32Array(p),h=new Uint32Array(p);return u.forEach(([d,b,g,m,w,v,x,A,S],T)=>{y.set([d/1e3,-b/1e3,g/1e3,-m/1e3,w,v,0,0],T*xl),h.set([x,A,S,0],T*xl+8)}),{data:p,count:u.length}}function wb(t,e){let r=new Map;for(let o of e||[])for(let c of o?.aliases||[])r.has(String(c))||r.set(String(c),Number(o.id));for(let o of e||[])o?.name&&r.set(String(o.name),Number(o.id));let s=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(s.length+1);s.forEach((u,f)=>{o[f+1]=r.get(u.name??u.key)||r.get(u.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let u=0;u<c.length;u+=1)l[u]=o[c[u]];return l}let n=new Map(s.map(o=>[o.key,o.name])),a=ps(t.header),i=new Uint32Array(a);for(let o=0;o<a;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=r.get(n.get(c)??c)||0)}return i}var vb={Uint8Array,Uint32Array,Float32Array},In=".board",Hr=".clip",GS=".tier0";function xb(t,e,r){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:r}}function Ri(t,e,r,s){return`analytic-lowered-a2/${t}/${e}/${r}/${s}`}function KS(t){let e=[],r=[];for(let[u,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let p=f.constructor.name;if(!vb[p])throw new TypeError(`cannot cache a ${p} (${u})`);e.push({name:u,kind:p,length:f.length}),r.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let s=Object.fromEntries(Object.entries(t).filter(([,u])=>!ArrayBuffer.isView(u))),n=new TextEncoder().encode(JSON.stringify({fields:e,rest:s})),a=Math.ceil(n.length/4)*4,i=8+a+r.reduce((u,f)=>u+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,n.length,!0),o.set(n,8);let l=8+a;for(let u of r)o.set(u,l),l+=Math.ceil(u.length/4)*4;return o}function qr(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let r=new DataView(e.buffer,e.byteOffset,e.byteLength);if(r.getUint32(0,!0)!==1280527440)return null;let s=r.getUint32(4,!0),n;try{n=JSON.parse(new TextDecoder().decode(e.subarray(8,8+s)))}catch{return null}let a={...n.rest},i=8+Math.ceil(s/4)*4;for(let{name:o,kind:c,length:l}of n.fields){let u=vb[c];if(!u)return null;let f=l*u.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%u.BYTES_PER_ELEMENT)return null;a[o]=new u(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return a}async function kr(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n){let a=new Map;return!t?.read||!e||await Promise.all(n.map(async i=>{try{let o=await t.read(Ri(e,r,s,i)),c=o?qr(o):null;c&&a.set(i,c)}catch{}})),a}function Mr(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n){return!t?.write||!e?Promise.resolve():Promise.all([...n].map(([a,i])=>t.write(Ri(e,r,s,a),i instanceof Uint8Array?i:KS(i)).catch(()=>{}))).then(()=>{})}function kb(t,e,r){return`analytic-lowered-a2/${t}/${e}/${r}/.complete`}function Mb(t,e,r){return`analytic-lowered-a2/${t}/${e}/${r}/${GS}`}async function Sb(t,{cacheKey:e,wasmKey:r,toleranceNm:s}){if(!t?.read||!e)return!1;try{return!!await t.read(Mb(e,r,s))}catch{return!1}}async function Eb(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(Mb(e,r,s),new Uint8Array([1])).catch(()=>{}))}async function Ab(t,{cacheKey:e,wasmKey:r,toleranceNm:s}){if(!t?.read||!e)return!1;try{return!!await t.read(kb(e,r,s))}catch{return!1}}async function Tb(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(kb(e,r,s),new Uint8Array([1])).catch(()=>{}))}var VS="prism-semantic-viewer-lower.js",Ib=3,HS=4,qS=15e3;function _b(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${VS}${e?`?v=${e}`:""}`,t)}catch{return null}}function Rb(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(Ib,Math.max(1,e-1),t))}function Nb(t,e,r){let s=Array.from({length:Math.max(1,r)},()=>({keys:[],load:0})),n=new Map(t.map((i,o)=>[i,o])),a=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||n.get(i)-n.get(o));for(let i of a){let o=s.reduce((c,l)=>l.load<c.load?l:c,s[0]);o.keys.push(i),o.load+=e.get(i)||1}return s.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>n.get(o)-n.get(c)))}function Cb(t){let e=new Map;for(let r of t?.chunks||[])e.set(r.slice_key,(e.get(r.slice_key)||0)+Number(r.operation_count||0));return e}var El=new Map;function Nn(t){if(!El.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);El.set(t,e)}return El.get(t)}var Al=class t{static start(e,r,s=Rb(Ib)){let n=_b();if(!n||typeof r!="string")return null;let a=[],i=Nn(r);for(let o=0;o<s;o+=1){let c;try{c=new Worker(n,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let p=l.pending.get(f.id);l.pending.delete(f.id),p?.(f)},c.onerror=f=>{f.preventDefault?.(),Rn(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,p=>f(p.error?null:p.header)));let u=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:u.buffer,wasmUrl:r,wasmModule:f},[u.buffer])),a.push(l)}return a.length?new t(a):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let r=await e.opened;if(r&&e.alive)return r}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,r={},s=[],n=null){let a=n||await this.host();if(!a)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;a.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),a.worker.postMessage({type:e,id:c,...r},s)})}async steps(e,r=null,s=[]){let n=[];for(let o of this.members)await o.opened&&o.alive&&n.push(o);let a=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!n.length)return null;let u={key:s[l],store:r?.identity??null,copper:a(o,i),mask:a(c,["shapes","subtractShapes"])},f=n[l%n.length];return r&&r.writes.push(this.stored(f,this.nextId,r)),this.ask("step",u,[],f).then(p=>p.step,()=>null)}))}stored(e,r,s){return new Promise(n=>e.pending.set(-r,a=>{for(let[i,o]of a.stored||[])s.adopt(i,o);n()}))}async release(){let e=await this.host();for(let r of this.members)r!==e&&Rn(r,"worker released");this.members=e?[e]:[]}async lower(e,r,s=new Map,n=null,a=null){if(!e.length)return new Map;let i=await Promise.all(this.members.map(f=>f.opened)),o=this.members.filter((f,p)=>i[p]&&f.alive);if(!o.length)return null;let c=Nb(e,s,o.length),l=await Promise.all(c.map((f,p)=>new Promise(y=>{let h=o[p],d=this.nextId++;n&&n.writes.push(this.stored(h,d,n)),h.pending.set(d,g=>y(g.error?null:new Map(Object.entries(g.lowered))));let b=a?f.filter(g=>a.has(g)):void 0;h.worker.postMessage({type:"lower",id:d,keys:f,toleranceNm:r,store:n?.identity??null,...b?{edgeKeys:b}:{}})})));if(l.every(f=>f===null))return null;let u=new Map;for(let f of l)for(let[p,y]of f||[])u.set(p,y);return u}close(){for(let e of this.members)Rn(e,"worker closed");this.members=[]}};function Rn(t,e){t.alive=!1,t.worker.terminate();let r=[...t.pending.values()];t.pending.clear();for(let s of r)s({error:e})}async function Tl(t,e,r,s,{weights:n=new Map,workers:a,edgeKeys:i=null}={}){if(!e.length)return new Map;let o=Al.start(t,s,a??Rb(e.length));if(!o)return null;try{return await o.lower(e,r,n,null,i)}finally{o.close()}}function Bb(t,e){let r=null,s=null,n=()=>s?Promise.resolve(s):(r||(r=Promise.resolve(e()).then(a=>(s=a,a)).finally(()=>{r=null})),r);return{header:t.header,hosted:!0,lazy:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(a){return(await n()).binding(a)},free(){s?.free?.(),s=null}}}var _n=null,WS=6,Cn=class t{static shared(e=Math.max(1,Math.min(HS,(globalThis.navigator?.hardwareConcurrency||4)-1))){if(_n&&!_n.closed)return _n;let r=_b();return r?(_n=new t(r,e),_n):null}constructor(e,r){this.url=e,this.maxWorkers=r,this.members=[],this.nextId=1,this.closed=!1,this.retireTimer=null,this.inFlight=0}ensureWorkers(e,r){let s=Math.min(this.maxWorkers,Math.max(1,e)),n=Nn(r);for(;this.members.length<s;){let a;try{a=new Worker(this.url,{type:"module",name:`analytic-global-${this.members.length}`})}catch{break}let i={worker:a,pending:new Map,alive:!0,openPacks:new Map,highQueue:[],normalQueue:[],running:!1,depth:0};a.onmessage=({data:o})=>{let c=i.pending.get(o.id);i.pending.delete(o.id),c?.(o)},a.onerror=o=>{o.preventDefault?.(),Rn(i,"worker failed"),this.members=this.members.filter(c=>c!==i)},this.members.push(i)}return this.members.filter(a=>a.alive)}bumpIdle(){this.retireTimer&&clearTimeout(this.retireTimer),!(this.inFlight>0||!this.members.length)&&(this.retireTimer=setTimeout(()=>{this.inFlight===0&&this.retire()},qS))}runOn(e,r,{highPriority:s=!1}={}){return e.depth+=1,new Promise((n,a)=>{let i={fn:r,resolve:n,reject:a};s?e.highQueue.push(i):e.normalQueue.push(i),this._drain(e)})}_drain(e){if(e.running)return;let r=e.highQueue.shift()||e.normalQueue.shift();r&&(e.running=!0,Promise.resolve().then(r.fn).then(s=>r.resolve(s),s=>r.reject(s)).finally(()=>{e.depth=Math.max(0,e.depth-1),e.running=!1,this._drain(e)}))}pickMember(e,r=null){if(r){let s=e.filter(n=>n.openPacks.has(r));if(s.length)return s.reduce((n,a)=>a.depth<n.depth?a:n,s[0])}return e.reduce((s,n)=>n.depth<s.depth?n:s,e[0])}async ensureOpen(e,r,s,n){let a=r||"default",i=e.openPacks.get(a);if(i&&e.alive){e.openPacks.delete(a),e.openPacks.set(a,i);let f=await i;if(f)return f;e.openPacks.delete(a)}if(!s)throw new Error("pack bytes missing for global worker");let o=await Nn(n),c=(s instanceof Uint8Array?s:new Uint8Array(s)).slice(),l=new Promise(f=>{e.pending.set(0,p=>f(p.error?null:p.header)),e.worker.postMessage({type:"open",packKey:a,bytes:c.buffer,wasmUrl:n,wasmModule:o},[c.buffer])});for(e.openPacks.set(a,l);e.openPacks.size>WS;){let f=e.openPacks.keys().next().value;e.openPacks.delete(f)}let u=await l;return u||e.openPacks.delete(a),u}async header(e,r,s){let n=this.ensureWorkers(this.maxWorkers,s);if(!n.length)return null;let a=this.pickMember(n,e);this.inFlight+=1;try{return await this.runOn(a,()=>this.ensureOpen(a,e,r,s),{highPriority:!0})}finally{this.inFlight-=1,this.bumpIdle()}}async ask(e,r,s,n,a={},i=[]){let o=n==="clip"||n==="step",c=this.ensureWorkers(o?this.maxWorkers:1,s);if(!c.length)throw new Error("no global lowering worker available");let l=o?this.pickMember(c,null):this.pickMember(c,e),u=e||"default",f=n==="binding"||n==="barrels"||n==="netIndices";this.inFlight+=1;try{return await this.runOn(l,async()=>{for(let p=0;p<2;p+=1){if(!o&&!await this.ensureOpen(l,u,r,s))throw new Error("could not open pack in global worker");try{return await new Promise((y,h)=>{let d=this.nextId++;l.pending.set(d,b=>b.error?h(new Error(b.error)):y(b)),l.worker.postMessage({type:n,id:d,...o?{}:{packKey:u},...a},i)})}catch(y){if(!o&&p===0&&r&&y?.message==="no pack is open"){l.openPacks.delete(u);continue}throw y}}throw new Error("no pack is open")},{highPriority:f})}finally{this.inFlight-=1,this.bumpIdle()}}async lower(e,r,s,n,a,i=new Map,o=null,c=null){if(!n.length)return new Map;let l=this.ensureWorkers(Math.min(this.maxWorkers,n.length),s);if(!l.length)return null;let u=e||"default",f=l.find(h=>h.openPacks.has(u)),p=f&&l.some(h=>h!==f&&h.depth>0)?[f]:l,y=Nb(n,i,p.length);this.inFlight+=1;try{let h=await Promise.all(y.map((b,g)=>{let m=p[g%p.length];return this.runOn(m,async()=>{for(let w=0;w<2;w+=1){if(!await this.ensureOpen(m,u,r,s)||!m.alive)return null;let x=await new Promise(A=>{let S=this.nextId++;o&&o.writes.push(new Promise(R=>m.pending.set(-S,_=>{for(let[I,C]of _.stored||[])o.adopt(I,C);R()}))),m.pending.set(S,R=>A(R));let T=c?b.filter(R=>c.has(R)):void 0;m.worker.postMessage({type:"lower",id:S,packKey:u,keys:b,toleranceNm:a,store:o?.identity??null,...T?{edgeKeys:T}:{}})});if(!x.error)return new Map(Object.entries(x.lowered));if(w===0&&r&&x.error==="no pack is open"){m.openPacks.delete(u);continue}return null}return null})}));if(h.every(b=>b===null))return null;let d=new Map;for(let b of h)for(let[g,m]of b||[])d.set(g,m);return d}finally{this.inFlight-=1,this.bumpIdle()}}retire(){this.retireTimer&&clearTimeout(this.retireTimer),this.retireTimer=null;for(let e of this.members)Rn(e,"worker retired");this.members=[]}};function Il(t,e,r,s,n){let a=ps(s);return{header:s,hosted:!0,async barrels(){return(await t.ask(e,r,n,"barrels")).barrels},async netIndices(){return(await t.ask(e,r,n,"netIndices",{count:a})).indices},async binding(i){return(await t.ask(e,r,n,"binding",{index:i})).binding},free(){}}}var Ni=class{constructor(){this.entries=new Map}take(e,r){let s=this.entries.get(e);return s||(s={uploaded:r(),users:0},this.entries.set(e,s)),s.users+=1,s.uploaded}release(e){let r=this.entries.get(e);if(r&&(r.users-=1,!r.users)){this.entries.delete(e);for(let s of Ob(r.uploaded))s.destroy()}}bytes(e){let r=this.entries.get(e);return r?Ob(r.uploaded).reduce((s,n)=>s+n.size,0)/r.users:0}},Ob=({shapes:t,covers:e,fans:r,edges:s,cuts:n})=>[t,e,r,s,n].filter(Boolean);function Ci(t,e={holds:0}){e.holds+=1;let r=!1;return{...t,again:()=>Ci(t,e),free(){r||(r=!0,e.holds-=1,e.holds||t.free())}}}var Ye=8,Ne=Ye*Ye,Rt=512,_l=1536,gs=512,Bi=15e-5,Oi=1e-5,Pi=1e-4;function Bn(t,e,r,s){if(s<Rt)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let S=0;S<s;S+=1){let T=(r+S)*7,R=n[T],_=n[T+1],I=n[T+2],C=n[T+3];R<a&&(a=R),I<a&&(a=I),R>o&&(o=R),I>o&&(o=I),_<i&&(i=_),C<i&&(i=C),_>c&&(c=_),C>c&&(c=C)}let l=o-a,u=c-i;if(!(l>1e-6)||!(u>1e-6))return null;let f=Ye/l,p=Ye/u,y=new Uint32Array(Ne),h=new Uint8Array(s);for(let S=0;S<s;S+=1){let T=(r+S)*7,R=.5*(n[T]+n[T+2]),_=.5*(n[T+1]+n[T+3]),I=Math.min(Ye-1,Math.max(0,(R-a)*f|0)),N=Math.min(Ye-1,Math.max(0,(_-i)*p|0))*Ye+I;h[S]=N,y[N]+=1}let d=new Uint32Array(Ne),b=r;for(let S=0;S<Ne;S+=1)d[S]=b,b+=y[S];let g=new Uint32Array(d),m=new Float32Array(Ne).fill(1/0),w=new Float32Array(Ne).fill(1/0),v=new Float32Array(Ne).fill(-1/0),x=new Float32Array(Ne).fill(-1/0);for(let S=0;S<s;S+=1){let T=h[S],R=(r+S)*7,_=g[T]*7;g[T]+=1;for(let P=0;P<7;P+=1)e[_+P]=t[R+P];let I=n[R],C=n[R+1],N=n[R+2],B=n[R+3];I<m[T]&&(m[T]=I),N<m[T]&&(m[T]=N),I>v[T]&&(v[T]=I),N>v[T]&&(v[T]=N),C<w[T]&&(w[T]=C),B<w[T]&&(w[T]=B),C>x[T]&&(x[T]=C),B>x[T]&&(x[T]=B)}let A=[];for(let S=0;S<Ne;S+=1)y[S]&&A.push({first:d[S],count:y[S],x0:m[S]*.001-Bi,y0:-x[S]*.001-Bi,x1:v[S]*.001+Bi,y1:-w[S]*.001+Bi});return A}function Lb(t,e,r,s){if(s<_l||s%3!==0)return null;let n=s/3,a=1/0,i=1/0,o=-1/0,c=-1/0,l=r*2,u=l+s*2;for(let _=l;_<u;_+=2){let I=t[_],C=t[_+1];I<a&&(a=I),I>o&&(o=I),C<i&&(i=C),C>c&&(c=C)}let f=o-a,p=c-i;if(!(f>1e-6)||!(p>1e-6))return null;let y=Ye/f,h=Ye/p,d=new Uint32Array(Ne),b=new Uint8Array(n),g=1/3;for(let _=0;_<n;_+=1){let I=l+_*6,C=(t[I]+t[I+2]+t[I+4])*g,N=(t[I+1]+t[I+3]+t[I+5])*g,B=Math.min(Ye-1,Math.max(0,(C-a)*y|0)),F=Math.min(Ye-1,Math.max(0,(N-i)*h|0))*Ye+B;b[_]=F,d[F]+=1}let m=new Uint32Array(Ne),w=r;for(let _=0;_<Ne;_+=1)m[_]=w,w+=d[_]*3;let v=new Uint32Array(m),x=new Float32Array(Ne).fill(1/0),A=new Float32Array(Ne).fill(1/0),S=new Float32Array(Ne).fill(-1/0),T=new Float32Array(Ne).fill(-1/0);for(let _=0;_<n;_+=1){let I=b[_],C=l+_*6,N=v[I]*2;v[I]+=3;let B=t[C],P=t[C+1],F=t[C+2],H=t[C+3],$=t[C+4],j=t[C+5];e[N]=B,e[N+1]=P,e[N+2]=F,e[N+3]=H,e[N+4]=$,e[N+5]=j;let D=B<F?B:F;$<D&&(D=$);let se=B>F?B:F;$>se&&(se=$);let Y=P<H?P:H;j<Y&&(Y=j);let te=P>H?P:H;j>te&&(te=j),D<x[I]&&(x[I]=D),se>S[I]&&(S[I]=se),Y<A[I]&&(A[I]=Y),te>T[I]&&(T[I]=te)}let R=[];for(let _=0;_<Ne;_+=1)d[_]&&R.push({firstVertex:m[_],vertexCount:d[_]*3,x0:x[_]*.001-Oi,y0:-T[_]*.001-Oi,x1:S[_]*.001+Oi,y1:-A[_]*.001+Oi});return R}function Rl(t,e,r,s,n=null){if(s<gs)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(s),o=new Float32Array(s),c=new Float32Array(s),l=new Float32Array(s),u=1/0,f=1/0,p=-1/0,y=-1/0;for(let C=0;C<s;C+=1){let N=(r+C)*20,B=a[N+4],P=a[N+5],F=a[N+6],H=a[N+7],$=a[N+8],j=a[N+9],D=a[N+10],se=a[N+11],Y=a[N+12],te=a[N+13],W=B*D+P*se+$,be=F*D+H*se+j,ue=B*Y+P*se+$,le=F*Y+H*se+j,Z=B*D+P*te+$,O=F*D+H*te+j,U=B*Y+P*te+$,q=F*Y+H*te+j,re=W<ue?W:ue;Z<re&&(re=Z),U<re&&(re=U);let oe=W>ue?W:ue;Z>oe&&(oe=Z),U>oe&&(oe=U);let ge=be<le?be:le;O<ge&&(ge=O),q<ge&&(ge=q);let Be=be>le?be:le;O>Be&&(Be=O),q>Be&&(Be=q),i[C]=re,o[C]=ge,c[C]=oe,l[C]=Be,re<u&&(u=re),oe>p&&(p=oe),ge<f&&(f=ge),Be>y&&(y=Be)}let h=p-u,d=y-f;if(!(h>1e-6)||!(d>1e-6))return null;let b=Ye/h,g=Ye/d,m=new Uint32Array(Ne),w=new Uint8Array(s);for(let C=0;C<s;C+=1){let N=.5*(i[C]+c[C]),B=.5*(o[C]+l[C]),P=Math.min(Ye-1,Math.max(0,(N-u)*b|0)),H=Math.min(Ye-1,Math.max(0,(B-f)*g|0))*Ye+P;w[C]=H,m[H]+=1}let v=new Uint32Array(Ne),x=r;for(let C=0;C<Ne;C+=1)v[C]=x,x+=m[C];let A=new Uint32Array(v),S=new Float32Array(Ne).fill(1/0),T=new Float32Array(Ne).fill(1/0),R=new Float32Array(Ne).fill(-1/0),_=new Float32Array(Ne).fill(-1/0);for(let C=0;C<s;C+=1){let N=w[C],B=A[N];A[N]+=1,n&&(n[C]=B-r);let P=(r+C)*20,F=B*20;for(let H=0;H<20;H+=1)e[F+H]=t[P+H];i[C]<S[N]&&(S[N]=i[C]),c[C]>R[N]&&(R[N]=c[C]),o[C]<T[N]&&(T[N]=o[C]),l[C]>_[N]&&(_[N]=l[C])}let I=[];for(let C=0;C<Ne;C+=1)m[C]&&I.push({first:v[C],count:m[C],x0:S[C]*.001-Pi,y0:-_[C]*.001-Pi,x1:R[C]*.001+Pi,y1:-T[C]*.001+Pi});return I}function jb({data:t,width:e,height:r}){let s=e+2,n=r+2,a=new Uint8Array(s*n);for(let i=0;i<r;i+=1){let o=i*e,c=i*s;for(let l=0;l<e;l+=1)t[o+l]&&(a[c+l]=a[c+l+1]=a[c+l+2]=1)}for(let i=a.length-1;i>=s;i-=1)a[i]|=a[i-s]|(i>=2*s?a[i-2*s]:0);return{data:a,width:s,height:n}}function Pb(t,e){let r=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[s,n,a,i,o,c]=[r[4],r[5],r[6],r[7],r[8],r[9]],l=[1/0,1/0,-1/0,-1/0];for(let[u,f]of[[r[10],r[11]],[r[12],r[11]],[r[10],r[13]],[r[12],r[13]]]){let p=s*u+n*f+o,y=a*u+i*f+c;l[0]=Math.min(l[0],p),l[1]=Math.min(l[1],y),l[2]=Math.max(l[2],p),l[3]=Math.max(l[3],y)}return l}function Ub(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=t.shapeCuts||new Uint32Array(0),n=t.edgeCuts||new Uint32Array(0),a=t.cutIndices||new Uint32Array(0),i=s.length,o=new Uint32Array(Math.max(1,i+a.length));for(let b=0;b<i;b+=2)o[b]=s[b]+i,o[b+1]=s[b+1];o.set(a,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),u=Math.min(e.length/4,r.length),f=new Uint32Array(Math.max(1,u+l.length)*7),p=new Uint32Array(e.buffer,e.byteOffset,e.length),y=0;for(let b=0;b<u;b+=1){if(r[b]&2147483648)continue;let g=y*7;f[g]=p[b*4],f[g+1]=p[b*4+1],f[g+2]=p[b*4+2],f[g+3]=p[b*4+3],f[g+4]=r[b],f[g+5]=(n[b*2]??0)+i,f[g+6]=n[b*2+1]??0,y+=1}let h=y,d=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let b=0;b<l.length;b+=1){let g=y*7;f[g]=d[b*4],f[g+1]=d[b*4+1],f[g+2]=d[b*4+2],f[g+3]=d[b*4+3],f[g+4]=(1073741824|l[b])>>>0,y+=1}return{edgeWords:f,cutWords:o,regionEdges:h,skirtEdges:y-h}}function Db(t){return t.edgeWords?t:Object.assign(t,Ub(t))}function Fi(t,e,r=.05){let s=e.shapes.subarray(0,e.subtractShapes*20),n=t.shapes.length/20,a=new Uint32Array(t.shapes.length+s.length);a.set(t.shapes),a.set(s,t.shapes.length);let i=s.length/20,o=new Float64Array(i*4),[c,l,u,f]=[1/0,1/0,-1/0,-1/0];for(let N=0;N<i;N+=1){let B=Pb(s,N);o.set(B,N*4),c=Math.min(c,B[0]),l=Math.min(l,B[1]),u=Math.max(u,B[2]),f=Math.max(f,B[3])}let[p,y]=[Math.floor(c),Math.floor(l)],h=i?Math.floor(u)-p+1:0,d=i?Math.floor(f)-y+1:0,b=(N,B,P)=>Math.min(P-1,Math.max(0,Math.floor(N)-B)),g=new Uint32Array(h*d+1),m=(N,B)=>{let[P,F]=[b(o[N*4],p,h),b(o[N*4+2],p,h)],[H,$]=[b(o[N*4+1],y,d),b(o[N*4+3],y,d)];for(let j=P;j<=F;j+=1)for(let D=H;D<=$;D+=1)B(j*d+D)};for(let N=0;N<i;N+=1)m(N,B=>{g[B+1]+=1});for(let N=0;N<h*d;N+=1)g[N+1]+=g[N];let w=new Uint32Array(g[h*d]),v=g.slice(0,h*d);for(let N=0;N<i;N+=1)m(N,B=>{w[v[B]++]=N});let x=[],A=[],S=new Uint32Array(i),T=0,R=(N,B,P,F)=>{let H=x.length;if(T+=1,i&&Math.floor(P)>=p&&Math.floor(N)<=p+h-1&&Math.floor(F)>=y&&Math.floor(B)<=y+d-1){let[$,j]=[b(N,p,h),b(P,p,h)],[D,se]=[b(B,y,d),b(F,y,d)];for(let Y=$;Y<=j;Y+=1)for(let te=D;te<=se;te+=1){let W=Y*d+te;for(let be=g[W];be<g[W+1];be+=1){let ue=w[be];S[ue]!==T&&(S[ue]=T,o[ue*4]<=P&&N<=o[ue*4+2]&&o[ue*4+1]<=F&&B<=o[ue*4+3]&&x.push(n+ue))}}}A.push(H,x.length-H)};for(let N=t.subtractShapes;N<n;N+=1){let B=Pb(t.shapes,N);R(B[0]-r,B[1]-r,B[2]+r,B[3]+r)}let _=n-t.subtractShapes,I=t.contourEdges||new Float32Array(0);for(let N=0;N+3<I.length;N+=4)R(Math.min(I[N],I[N+2])-r,Math.min(I[N+1],I[N+3])-r,Math.max(I[N],I[N+2])+r,Math.max(I[N+1],I[N+3])+r);let C=Ub({...t,shapeCuts:new Uint32Array(A.slice(0,_*2)),edgeCuts:new Uint32Array(A.slice(_*2)),cutIndices:new Uint32Array(x)});return{shapes:a,...C}}function zb(t,e,r=.05){let s=Fi(t,e,r),{edgeWords:n,cutWords:a,regionEdges:i,skirtEdges:o}=s,c=n,l=null,u=null;return(i>=Rt||o>=Rt)&&(c=new Uint32Array(n),i>=Rt&&(l=Bn(n,c,0,i)),o>=Rt&&(u=Bn(n,c,i,o))),{shapes:s.shapes,edgeWords:c,cutWords:a,regionEdges:i,skirtEdges:o,regionTiles:l,skirtTiles:u,edgesRemapped:!0}}function Gb(t){let e=[];for(let r of t){if(r.role!=="mask"||r.zLow===void 0)continue;let s=t.find(n=>n.role==="copper"&&n.mark&&n.faceDown===r.faceDown);s&&e.push([r,s])}return e}function Pn(t,e){return`step:${t.key}:${e.key}`}function Nl(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=[];for(let f=0;f<r.length&&f*4+3<e.length;f+=1)r[f]&2147483648||s.push(f);if(!s.length)return null;let[n,a]=[e[s[0]*4],e[s[0]*4+1]],i=new Float32Array(s.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(s.length*4),l=new Uint32Array(s.length);s.forEach((f,p)=>{let[y,h,d,b]=e.subarray(f*4,f*4+4);i.set([n,a,y,h,d,b],p*6),c.set([y,h,d,b],p*4),l[p]=r[f],o[0]=Math.min(o[0],y,d),o[1]=Math.min(o[1],h,b),o[2]=Math.max(o[2],y,d),o[3]=Math.max(o[3],h,b)});let u=new Uint32Array(6);return u[0]=r[s[0]],u.set(new Uint32Array(Float32Array.from(o).buffer),2),{shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:u,batches:new Uint32Array([0,0,s.length*3,0,1]),contourEdges:c,contourEdgeOperations:l}}var Kb=(t,e)=>`${Math.round(t*1e3)},${Math.round(e*1e3)}`;function Vb(t,e){let r=new Set;for(let s=0;s+e<=t.length;s+=e)r.add(Kb(t[s],t[s+1]));return r}function Hb(t,e,r){let s=new Map,n=new Map,a=(o,c,l)=>{let u=o.get(c);u||o.set(c,u=new Set),u.add(Number(l))},i=new Set;for(let o of t){if(!(o.role===void 0||o.role==="copper")||!o.lowered||i.has(o.lowered))continue;i.add(o.lowered);let{shapes:c,covers:l,batches:u,subtractShapes:f=0}=o.lowered,p=new Uint32Array(c.buffer,c.byteOffset,c.byteLength/4),y=new Float32Array(c.buffer,c.byteOffset,c.byteLength/4);for(let h=f*20;h+20<=p.length;h+=20){let d=e[p[h+1]];d&&a(r.has(Kb(y[h+8],y[h+9]))?n:s,d,o.layerId)}for(let h=0;u&&h+5<=u.length;h+=5){let[d,,,b,g]=u.subarray(h,h+5);if(!d)for(let m=b;m<b+g;m+=1){let w=e[l[m*6]];w&&a(s,w,o.layerId)}}}for(let[o,c]of n)s.has(o)||s.set(o,c);return s}var Gi={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function Cl(t){let e=Float32Array.from(t);for(let r=0;r<e.length;r+=1)Number.isFinite(e[r])||(e[r]=3e38);return e}var ji=2,XS=[.5,.55,.64],$S=.5,YS=.08;function JS(t,e){return!t||!e?4294967295:t.reduce((r,s,n)=>s!==null&&e.has(s)?r|1<<n:r,0)>>>0}var QS=5e-4,ZS={mask:"soldermask",silk:"silkscreen",paste:"paste"};function Yb(t,e){let r=ZS[e.role];return!!(t?.size&&r)&&t.has(tE(r,e.faceDown?"back":"front"))}function eE(t,e){let r=(n,a)=>({color:n.front,back:n.back||n.front,...a}),s=e?.soldermask;return!t.soldermask&&s?.front?.length>=3&&(t.soldermask=r(s,{metallic:0,roughness:.6})),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.front?.length>=3&&(t.silkscreen=r(e.silkscreen,{metallic:0,roughness:.8})),t}function tE(t,e){return`${t}:${e}`}var rE=128*1048576,Pl=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,r){let s=e.values,n=this.entries.get(s);return n?this.entries.delete(s):n={texture:r(),bytes:e.width*e.height*4},n.used=this.generation,this.entries.set(s,n),n.texture}bytes(){let e=0;for(let r of this.entries.values())e+=r.bytes;return e}trim(){let e=this.bytes();for(let[r,s]of this.entries){if(e<=this.budget)break;s.used!==this.generation&&(s.texture.destroy(),e-=s.bytes,this.entries.delete(r))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},Fn=.3,sE=2.5,nE=3.5,Xr=8,Nt=Xr*Xr,aE=256;function Ln(t,e,r,s,n,a,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],u=c[1],f=c[2],p=c[3],y=l>=0?n:e,h=u>=0?a:r,d=f>=0?i:s;if(l*y+u*h+f*d+p<0)return!0}return!1}function Jb(t,e,r,s,n,a,i,o,c,l){if(!t||!e)return 1/0;let u=t[0],f=t[1],p=t[3],y=t[4],h=t[5],d=t[7],b=t[8],g=t[9],m=t[11],w=t[12],v=t[13],x=t[15],A=e.width*.5,S=e.height*.5,T=0,R=c-a>l*2?2:1;for(let _=0;_<R;_+=1){let I=_===0?a:c,C=I+l,N=b*I+w,B=g*I+v,P=m*I+x,F=b*C+w,H=g*C+v,$=m*C+x;for(let j=0;j<4;j+=1){let D=j&1?i:s,se=j&2?o:n,Y=p*D+d*se,te=Y+P,W=Y+$;if(!(te>1e-9)||!(W>1e-9))return 1/0;let be=u*D+y*se,ue=f*D+h*se,le=((be+F)/W-(be+N)/te)*A,Z=((ue+H)/W-(ue+B)/te)*S,O=Math.hypot(le,Z);O>T&&(T=O)}}if(r?.[3]){let _=1/r[3],I=Math.min(i,Math.max(s,r[0]*_)),C=Math.min(o,Math.max(n,r[1]*_)),N=Math.min(c,Math.max(a,r[2]*_)),B=N+l,P=p*I+d*C,F=P+m*N+x,H=P+m*B+x;if(!(F>1e-9)||!(H>1e-9))return 1/0;let $=u*I+y*C,j=f*I+h*C,D=(($+b*B+w)/H-($+b*N+w)/F)*A,se=((j+g*B+v)/H-(j+g*N+v)/F)*S,Y=Math.hypot(D,se);Y>T&&(T=Y)}return T}function iE(t,e){if(e<aE)return{data:t,tiles:null};let r=ln/4,s=new Uint32Array(t.buffer||t,t.byteOffset||0,e*r),n=new Float32Array(t.buffer||t,t.byteOffset||0,e*r),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let I=0;I<e;I+=1){let C=I*r,N=n[C],B=n[C+1];N<a&&(a=N),N>o&&(o=N),B<i&&(i=B),B>c&&(c=B)}let l=o-a,u=c-i;if(!(l>1e-6)||!(u>1e-6))return{data:t,tiles:null};let f=Xr/l,p=Xr/u,y=new Uint32Array(Nt),h=new Uint8Array(e);for(let I=0;I<e;I+=1){let C=I*r,N=Math.min(Xr-1,Math.max(0,(n[C]-a)*f|0)),P=Math.min(Xr-1,Math.max(0,(n[C+1]-i)*p|0))*Xr+N;h[I]=P,y[P]+=1}let d=new Uint32Array(Nt),b=0;for(let I=0;I<Nt;I+=1)d[I]=b,b+=y[I];let g=new Uint32Array(d),m=new ArrayBuffer(e*ln),w=new Uint32Array(m),v=new Float32Array(Nt).fill(1/0),x=new Float32Array(Nt).fill(1/0),A=new Float32Array(Nt).fill(1/0),S=new Float32Array(Nt).fill(-1/0),T=new Float32Array(Nt).fill(-1/0),R=new Float32Array(Nt).fill(-1/0);for(let I=0;I<e;I+=1){let C=h[I],N=I*r,B=g[C]*r;g[C]+=1;for(let te=0;te<r;te+=1)w[B+te]=s[N+te];let P=n[N],F=n[N+1],H=n[N+2],$=(n[N+4]+H)*1.02+1e-5,j=n[N+6],D=n[N+7],se=j<D?j:D,Y=j>D?j:D;P-$<v[C]&&(v[C]=P-$),P+$>S[C]&&(S[C]=P+$),F-$<x[C]&&(x[C]=F-$),F+$>T[C]&&(T[C]=F+$),se<A[C]&&(A[C]=se),Y>R[C]&&(R[C]=Y)}let _=[];for(let I=0;I<Nt;I+=1)y[I]&&_.push({first:d[I],count:y[I],x0:v[I],y0:x[I],z0:A[I],x1:S[I],y1:T[I],z1:R[I]});return{data:m,tiles:_}}var Qb=new WeakMap,Zb=new WeakMap,ms=new WeakMap,Ui=new WeakMap;function Fl(t){let e=Qb.get(t);return e||(e={geometry:new Ni,layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:Rh}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},Qb.set(t,e)),e}function tg(t){let e=Fl(t);if(!e.barrelLayout){let r=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:r,buffer:{type:"uniform"}},{binding:1,visibility:r,buffer:{type:"uniform"}},{binding:2,visibility:r,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},{binding:5,visibility:r,buffer:{type:"read-only-storage"}},{binding:6,visibility:r,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:Ch}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:Bh})}return e}function Di(t,e,r=t.sampleCount||1){let{barrelPipelineLayout:s,barrelModule:n,wallModule:a}=tg(t.device),i=t.depthFormat,o=(l,u)=>e({label:`analytic-barrel${["","-pick","-ghost-pick"][u]}`,layout:s,vertex:{module:n,entryPoint:"vs_barrel",constants:{PICK_PASS:u}},fragment:{module:n,entryPoint:u?"fs_barrel_pick":"fs_barrel",constants:u?{PICK_PASS:u}:void 0,targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:u!==2,depthCompare:u===2?"equal":"greater"},multisample:{count:u?1:r}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:s,vertex:{module:a,entryPoint:"vs_wall"},fragment:{module:a,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:Gi}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}});return{barrelColor:o(t.format,0),barrelLod:e({label:"analytic-barrel-lod",layout:s,vertex:{module:n,entryPoint:"vs_barrel_lod"},fragment:{module:n,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}}),barrelPick:o("rg32uint",1),ghostPick:o("rg32uint",2),ghost:e({label:"analytic-ghost-barrel",layout:s,vertex:{module:n,entryPoint:"vs_ghost"},fragment:{module:n,entryPoint:"fs_ghost",targets:[{format:t.format,blend:Gi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:r}}),wallOpaque:c(!1),wallBlend:c(!0)}}function Bl(t,e=t.sampleCount||1){let r=Fl(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:r.layout,module:r.module}}function Ll(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function jl(t){let e=Zb.get(t);return e||(e=new Map,Zb.set(t,e)),e}function Ol(t,e=t.sampleCount||1){return jl(t.device).get(Ll(t,e))?.ready||null}function eg(t,e,r=t.sampleCount||1){let s=jl(t.device),n=Ll(t,r);return s.get(n)?.ready||s.set(n,{ready:e,promise:Promise.resolve(e)}),e}function zi(t,e,r,s){let n=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),a=(o,c,l,u,f=[],p=!1,y="none")=>{let h=Xa[u],d={format:t.depthFormat,depthWriteEnabled:h.depth,depthCompare:h.depth||h.depthTest?"greater":"always"};return t.stencil&&Object.assign(d,{stencilFront:h.face,stencilBack:h.face,stencilReadMask:h.read,stencilWriteMask:h.write}),s({label:`analytic-${o}${r?"-pick":""}`,layout:n,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:r?`${l}_pick`:l,...r?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:h.color?GPUColorWrite.ALL:0,...p&&!r?{blend:Gi}:{}}]},primitive:{topology:"triangle-list",cullMode:y},depthStencil:d,multisample:{count:r?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:a("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:a("shape","vs_shape","fs_shape","shapeAdd"),fan:a("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:a("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:a("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:a("cover","vs_cover","fs_cover","coverAdd"),coverClear:a("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:a("clear","vs_clear","fs_plain_mask","clear"),regionWall:a("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:a("skirt","vs_skirt","fs_skirt","solid"),...r?{}:{shapeLay:a("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:a("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:a("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:a("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:a("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:a("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:a("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:a("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:a("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:a("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:a("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:a("region-step","vs_region_step","fs_region_step","coat"),step:a("step","vs_step","fs_step","coat"),clearLay:a("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:a("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:a("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:a("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:a("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:a("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var Sr=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let r=Fl(this.device);this.layout=r.layout,this.module=r.module,this.geometry=r.geometry,this.held=new Set,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=ml(Kr),this.writePalette();let s=Ol(e);this.pipelines=s||eg(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:Di(e,n=>this.device.createRenderPipeline(n))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyEdges=this.buffer(new Uint32Array(7),GPUBufferUsage.STORAGE,"analytic-edges-empty"),this.emptyCuts=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-cuts-empty"),this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.detailWalls=new Map,this.detailSteps=new Map,this.lastWallUseAt=0,this.hasInnerSlices=!1,this.innerLoaded=!0,this.innerPending=!1,this.lastInnerUseAt=0,this.outerLayerIds=new Set,this.onRequestInnerSlices=null,this.deferBindGroups=!1,this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Pl(rE),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:Oh});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:Gi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(us(this.style.fieldColormap,pt),0),e.set(us(this.style.arrowColormap,pt),pt*4),e.set(this.style.arrowOutline,2*pt*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=ml(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=tg(this.device).barrelLayout;let e=this.pipelines.aux||Di(this.renderer,r=>this.device.createRenderPipeline(r),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:Uc,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(Uc),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let r=Ol(this.renderer,e);return r||eg(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:Di(this.renderer,s=>this.device.createRenderPipeline(s),e)},e)}setWalls({data:e,count:r}){this.walls?.buffer.destroy(),this.walls=r?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:r,bindGroup:null}:null,this.walls&&!this.deferBindGroups&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,r){if(!this.walls)return 0;let s=this.activeSet().aux;return e.setPipeline(r?s.wallBlend:s.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,r,s={}){if(e&&e===this._lastViewMatrix&&r===this._lastViewLayerOffsets&&s===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=r,this._lastViewContext=s;let n=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(n.fill(0),r){let A=Math.min(256,r.length||0);for(let S=0;S<A;S+=1)n[S]=r[S]||0}let a=!this.layerOffsetsUploaded;if(!a){for(let A=0;A<256;A+=1)if(n[A]!==this.lastLayerOffsets[A]){a=!0;break}}a&&(this.lastLayerOffsets.set(n),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,n));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=cE(e),this.viewMatrix=e,this._frustumPlanes=Ga(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(r){let A=Math.min(256,r.length||0);for(let S=0;S<A;S+=1){let T=r[S]||0;T<c&&(c=T),T>l&&(l=T)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let u=this.renderer.barrelColor||[.55,.35,.16,1];i.set(u,4);let f=this._frameBoardLooks||this.boardLooks(),p=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],y=(s.boardOpacity??1)*(.15+.85*(s.assemblyOpacity??1));i[8]=p[0],i[9]=p[1],i[10]=p[2],i[11]=y;let h=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=h?1:0,o[13]=s.isolateNet||s.xray?1:0,o[14]=this.boardShown(s)?1:0,o[15]=this.boardShown(s)&&(s.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let d=!1;if(r){let A=r.length||0;for(let S=0;S<A;S+=1)if(Math.abs(r[S])>1e-12){d=!0;break}}this.separated=d,o[18]=this.separated?1:0,o[19]=JS(this.barrels?.layers,this._visibleLayers);let b=this.edgePlated?u:p;i[20]=b[0],i[21]=b[1],i[22]=b[2],i[23]=y;let g=f.soldermask?.color||[.06,.16,.11];i[24]=g[0],i[25]=g[1],i[26]=g[2],i[27]=1,i.set((f.soldermask?.back||g).slice(0,3),32),i[35]=1;let m=this.renderer.canvas,w=m?.height?m.height*.5:0,v=m?.clientHeight>0?Math.max(1,m.height/m.clientHeight):1,x=w>0&&!s.flat?(s.interactive?nE:sE)*v:0;this._lodRadiusPx=x,i[28]=w,i[29]=x,i[30]=this.viasHidden?1:0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:r,skipped:s=0,layers:n=null}){if(this.barrels?.buffer.destroy(),!r){this.barrels=null,this.renderer.invalidate?.();return}let a=iE(e,r);this.barrels={buffer:this.buffer(new Uint8Array(a.data),GPUBufferUsage.STORAGE,"analytic-barrels"),data:a.data,count:r,skipped:s,layers:n,tiles:a.tiles,bindGroup:null},this.deferBindGroups||(this.barrels.bindGroup=this.barrelBindGroup()),this.renderer.invalidate?.()}markVias(e){if(!this.barrels)return;let r=new Uint32Array(this.barrels.data);for(let s=8;s<r.length;s+=ln/4)e.has(r[s])&&(r[s+3]|=dn);this.device.queue.writeBuffer(this.barrels.buffer,0,r),this.renderer.invalidate?.()}setViasHidden(e){this.viasHidden=!!e,this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,r,s=!1){let n=this.barrels.tiles,a=s?null:this._frustumPlanes;if(!n||!a){e.draw(r,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let u=0;u<n.length;u+=1){let f=n[u];Ln(a,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(r,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(r,l,0,c)}encodeBarrels(e,r,s,n=!1){if(!this.barrels)return 0;s&&this.writeView(s,r,this.context);let a=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!n&&this._lodRadiusPx>0&&a.barrelLod&&(e.setPipeline(a.barrelLod),this.drawBarrelTiles(e,Dc,!1)),e.setPipeline(n?a.barrelPick:a.barrelColor),this.drawBarrelTiles(e,36,n),n&&this.separated&&(e.setPipeline(a.ghostPick),this.drawBarrelTiles(e,36,n)),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,Dc,!1),1)}buffer(e,r,s){let n=Math.max(16,Math.ceil(e.byteLength/4)*4),a=this.device.createBuffer({label:s,size:n,usage:r|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(a,0,e),a}fieldTexture(e,r,s){let n=this.device.createTexture({label:"analytic-field",size:[e,r],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:n},s,{bytesPerRow:e*4},[e,r]),n}makePipelines(e,r,s=this.samples){return zi(Bl(this.renderer,s),e,r,n=>this.device.createRenderPipeline(n))}static hasCachedPipelines(e,r=e.sampleCount||1){return!!Ol(e,r)}static prewarm(e,r=e.sampleCount||1){let s=Ll(e,r),n=jl(e.device),a=n.get(s);if(a)return a.promise;let i=Bl(e,r),o=u=>e.device.createRenderPipelineAsync(u),c=async u=>Object.fromEntries(await Promise.all(Object.entries(u).map(async([f,p])=>[f,await p]))),l={ready:null,promise:null};return l.promise=Promise.all([c(zi(i,e.format,!1,o)),r===(e.sampleCount||1)?c(zi(i,"rg32uint",!0,o)):Promise.resolve(null),c(Di(e,o,r))]).then(([u,f,p])=>(l.ready={color:u,pick:f,aux:p},l.ready)).catch(()=>(n.delete(s),null)),n.set(s,l),r>1&&t.prewarm(e,1),l.promise}refreshPairedSlabs(){let e=new Map;for(let r of this.slices)if((r.role===void 0||r.role==="copper")&&r.zTop!==void 0&&r.zBottom!==void 0){let s=e.get(r.layerId)||0;s|=r.faceDown?2:1,e.set(r.layerId,s)}for(let r of this.slices)(r.role===void 0||r.role==="copper")&&(r.pairedSlab=e.get(r.layerId)===3)}finalizeSlices(e,r){this.slices=e,this.refreshPairedSlabs(),this.makePlainSlabs(),this.makeTwins();let s=r.map(o=>o.z),n=r.flatMap(o=>[o.bounds[0],o.bounds[2]]),a=r.flatMap(o=>[o.bounds[1],o.bounds[3]]);this.extent=r.length?[[Math.min(...n)/1e3,-Math.max(...a)/1e3,Math.min(...s)],[Math.max(...n)/1e3,-Math.min(...a)/1e3,Math.max(...s)]]:null;let i=r.filter(o=>o.skin);this.skin=i.length===2?{top:Math.max(...i.map(o=>o.z)),bottom:Math.min(...i.map(o=>o.z))}:null,this.renderer.invalidate?.()}async setSlicesSliced(e,r=8){this.releaseSlices();let s=[],n=performance.now();for(let a of e)if(s.push(this.uploadSlice(a)),performance.now()-n>=r){if(await new Promise(i=>setTimeout(i,0)),this.destroyed)return;n=performance.now()}this.finalizeSlices(s,e)}setSlices(e){this.releaseSlices();let r=e.map(s=>this.uploadSlice(s));this.finalizeSlices(r,e)}makeTwins(){let e=(r,s)=>{let n={...r,...s,uniform:this.device.createBuffer({label:`analytic-twin-${r.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return n.bindGroup=this.deferBindGroups?null:this.bindGroup(n),n};this.twins=new Map;for(let r of this.slices){if(r.zLow===void 0||r.role!=="mask"&&r.role!=="silk")continue;let s={low:e(r,{z:r.zLow})},n=r.role==="mask"&&this.slices.find(a=>a.role==="copper"&&a.mark&&a.faceDown===r.faceDown);if(n){let a=r.faceDown?n.zTop:n.zBottom;s.copper=n,s.stepLoaded=!1,s.stepPending=!1,s.foot=e(n,{role:"footprint",z:r.z,dilate:QS,mark:!1,walls:!1,zTop:Math.max(r.z,a),zBottom:Math.min(r.z,a),edges:this.emptyEdges,cuts:this.emptyCuts,regionEdges:0,skirtEdges:0,regionTiles:null,skirtTiles:null}),r.step&&!this.deferWalls&&this.applyMaskStep(r,s,r.step)}this.twins.set(r,s)}}ensureSliceWalls(e){if(!e||e.role!==void 0&&e.role!=="copper")return!1;if(this.lastWallUseAt=performance.now(),e.wallsLoaded)return!0;let r=e.lowered,s=this.detailWalls.get(r);if(s){Object.assign(e,s.uploaded),e.wallsLoaded=!0,e.bindGroup=this.deferBindGroups?null:this.bindGroup(e);let i=this.onTopTwins?.get(e);return i&&(i.uniform.destroy(),this.onTopTwins.delete(e)),!0}if(!r)return!1;let n=this.hold(r,()=>this.uploadEdges(r,e.key,{subMap:e.subMap,addMap:e.addMap,addCount:e.addCount}),"edges");this.detailWalls.set(r,{uploaded:n}),Object.assign(e,n),e.wallsLoaded=!0,e.bindGroup=this.deferBindGroups?null:this.bindGroup(e);let a=this.onTopTwins?.get(e);return a&&(a.uniform.destroy(),this.onTopTwins.delete(e)),!0}applyMaskStep(e,r,s){if(!r?.foot||r.stepLoaded||!s)return!1;let n=r.copper,a=this.uploadOpenings(n,e,s);return Object.assign(r.foot,a),r.foot.bindGroup=this.deferBindGroups?null:this.bindGroup(r.foot),r.stepLoaded=!0,r.stepPending=!1,this.detailSteps.set(e,s),this.lastWallUseAt=performance.now(),this.renderer.invalidate?.(),!0}ensureMaskStep(e,r){if(!r?.foot)return!1;if(this.lastWallUseAt=performance.now(),r.stepLoaded)return!0;let s=r.copper;if(!s)return!1;let n=e.step||this.detailSteps.get(e);return n?this.applyMaskStep(e,r,n):r.stepPending?!1:typeof this.onRequestStep=="function"?(r.stepPending=!0,this.onRequestStep(e,s).then(a=>{a&&this.twins?.get(e)===r?this.applyMaskStep(e,r,a):r.stepPending=!1},()=>{r.stepPending=!1}),!1):!s.lowered||!e.lowered?!1:this.applyMaskStep(e,r,Fi(s.lowered,e.lowered))}evictDetailBuffers(){let e=0;for(let r of this.slices)if(r.wallsLoaded&&r.lowered){let s=this._edgeTag(r.lowered);this.held.has(s)&&(this.geometry.release(s),this.held.delete(s)),r.edges=this.emptyEdges,r.cuts=this.emptyCuts,r.regionEdges=0,r.skirtEdges=0,r.regionTiles=null,r.skirtTiles=null,r.wallsLoaded=!1,r.bindGroup=this.bindGroup(r),e+=1}this.detailWalls.clear();for(let[r,s]of this.twins||[]){if(!s.stepLoaded||!s.copper)continue;let n=this.detailSteps.get(r)||r.step;n&&this.held.has(n)&&(this.geometry.release(n),this.held.delete(n)),s.foot.shapes=s.copper.shapes,s.foot.edges=this.emptyEdges,s.foot.cuts=this.emptyCuts,s.foot.regionEdges=0,s.foot.skirtEdges=0,s.foot.regionTiles=null,s.foot.skirtTiles=null,s.foot.subtractShapeTiles=s.copper.subtractShapeTiles,s.foot.addShapeTiles=s.copper.addShapeTiles,s.foot.bindGroup=this.bindGroup(s.foot),s.stepLoaded=!1,s.stepPending=!1,e+=1}if(this.detailSteps.clear(),e){for(let r of this.onTopTwins?.values()||[])r.uniform.destroy();this.onTopTwins=null,this.renderer.invalidate?.()}return e}uploadOpenings(e,r,s=null){let n=s||Fi(e.lowered,r.lowered);return this.hold(n,()=>({...this.uploadEdges(n,`${e.key}-step`),shapes:this.buffer(n.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`),subtractShapeTiles:null,addShapeTiles:null}))}hold(e,r,s="fill"){let n=s==="fill"?e:this._edgeTag(e);return this.held.has(n)?this.geometry.entries.get(n).uploaded:(this.held.add(n),this.geometry.take(n,r))}_edgeTag(e){let r=Ui.get(e);return r||(r={kind:"edges",source:e},Ui.set(e,r)),r}uploadSlice(e){let{lowered:r}=e,s=e.role===void 0||e.role==="copper",n=GPUBufferUsage.STORAGE,a=this.hold(r,()=>{if(r.prebucketed){let w=[];for(let A=0,S=0;A<r.batches.length;A+=5,S+=1){let[T,R,_,I,C]=r.batches.subarray(A,A+5);w.push({subtract:T===1,firstVertex:R,vertexCount:_,firstCover:I,coverCount:C,tiles:r.batchTiles?.[S]||null})}let v=r.shapes.length/20,x=r.subtractShapes||0;return{shapes:this.buffer(r.shapes,n,`analytic-shapes-${e.key}`),subtractShapeTiles:r.subtractShapeTiles||null,addShapeTiles:r.addShapeTiles||null,covers:this.buffer(r.covers,n,`analytic-covers-${e.key}`),fans:r.fanVertices.length?this.buffer(r.fanVertices,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:w,subMap:null,addMap:null,addCount:v-x}}let c=[],l=r.fanVertices,u=!1;for(let w=0;w<r.batches.length;w+=5){let[v,x,A,S,T]=r.batches.subarray(w,w+5),R=null;l.length&&A>=_l&&A%3===0&&(u||(l=new Float32Array(r.fanVertices),u=!0),R=Lb(r.fanVertices,l,x,A)),c.push({subtract:v===1,firstVertex:x,vertexCount:A,firstCover:S,coverCount:T,tiles:R})}let f=r.shapes.length/20,p=r.subtractShapes||0,y=f-p,h=r.shapes,d=null,b=null,g=null,m=null;return(p>=gs||y>=gs)&&(h=new Uint32Array(r.shapes),p>=gs&&(g=new Uint32Array(p),d=Rl(r.shapes,h,0,p,g),d||(g=null)),y>=gs&&(m=new Uint32Array(y),b=Rl(r.shapes,h,p,y,m),b||(m=null))),{shapes:this.buffer(h,n,`analytic-shapes-${e.key}`),subtractShapeTiles:d,addShapeTiles:b,covers:this.buffer(r.covers,n,`analytic-covers-${e.key}`),fans:l.length?this.buffer(l,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:c,subMap:g,addMap:m,addCount:y}}),i={edges:this.emptyEdges,cuts:this.emptyCuts,regionEdges:0,skirtEdges:0,regionTiles:null,skirtTiles:null,wallsLoaded:!1};s&&!this.deferWalls&&(i={...this.hold(r,()=>this.uploadEdges(r,e.key,{subMap:a.subMap,addMap:a.addMap,addCount:a.addCount}),"edges"),wallsLoaded:!0});let o={...e,...a,...i,uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:r.shapes.length/20,subtractShapes:r.subtractShapes,field:null};return o.bindGroup=this.deferBindGroups?null:this.bindGroup(o),o}uploadEdges(e,r,{subMap:s=null,addMap:n=null,addCount:a=0}={}){if(e.edgesRemapped)return{edges:this.buffer(e.edgeWords,GPUBufferUsage.STORAGE,`analytic-edges-${r}`),regionEdges:e.regionEdges,skirtEdges:e.skirtEdges,regionTiles:e.regionTiles||null,skirtTiles:e.skirtTiles||null,cuts:this.buffer(e.cutWords,GPUBufferUsage.STORAGE,`analytic-cuts-${r}`)};let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=Db(e),u=i,f=null,p=null;if((c>=Rt||l>=Rt||!!(n&&l>0))&&(u=new Uint32Array(i),c>=Rt&&(f=Bn(i,u,0,c)),l>=Rt&&(p=Bn(i,u,c,l)),n&&l>0))for(let d=c;d<c+l;d+=1){let b=u[d*7+4];if(b&1073741824){let g=b&-1073741825;g<n.length&&(u[d*7+4]=(1073741824|n[g])>>>0)}}let h=o;if((s||n)&&o.length>0){let d=e.shapeCuts?e.shapeCuts.length:a>0&&o.length>=a*2&&o[0]>=a*2?a*2:0;if(n&&d===a*2||s&&o.length>d){if(h=new Uint32Array(o),n&&d===a*2)for(let b=0;b<a;b+=1){let g=n[b];h[g*2]=o[b*2],h[g*2+1]=o[b*2+1]}if(s)for(let b=d;b<h.length;b+=1){let g=o[b];g<s.length&&(h[b]=s[g])}}}return{edges:this.buffer(u,GPUBufferUsage.STORAGE,`analytic-edges-${r}`),regionEdges:c,skirtEdges:l,regionTiles:f,skirtTiles:p,cuts:this.buffer(h,GPUBufferUsage.STORAGE,`analytic-cuts-${r}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:r,width:s,height:n}=e.dilated?e:jb(e),a=e.dilated?e.originMm:[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(s/256)*256,o=i===s?r:new Uint8Array(i*n);if(o!==r)for(let l=0;l<n;l+=1)o.set(r.subarray(l*s,(l+1)*s),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[s,n],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[s,n]),this.setBoardClip({texture:c,originMm:a,pitchMm:e.pitchMm,width:s,height:n}),this.boardClip}innerNeeded(e,r=null){if(!this.hasInnerSlices)return!1;if(e?.compareMode||e?.xray&&!e?.quiet||e&&e.showBoard===!1||this.renderer?.innerCopperMode&&this.renderer.innerCopperMode!=="none"||this.separated)return!0;if(r&&r.size&&this.outerLayerIds?.size){let s=!1,n=!1;for(let a of r)this.outerLayerIds.has(a)?s=!0:n=!0;if(n&&!s)return!0}return!1}ensureInnerSlices(){return this.hasInnerSlices?(this.lastInnerUseAt=performance.now(),this.innerLoaded?!0:(this.innerPending||typeof this.onRequestInnerSlices!="function"||(this.innerPending=!0,Promise.resolve(this.onRequestInnerSlices()).then(e=>{this.destroyed||(Array.isArray(e)?this.attachInnerSlices(e):e?.slices?(this.attachInnerSlices(e.slices),e.walls&&this.setWalls(e.walls)):this.innerPending=!1)},()=>{this.innerPending=!1})),!1)):!1}attachInnerSlices(e){if(this.innerLoaded)return this.innerPending=!1,0;let r=[];for(let s of e||[]){let n=this.uploadSlice({...s,tier:1});if(n.role==="dielectric"&&n.lowered){ms.has(n.lowered)||ms.set(n.lowered,Nl(n.lowered));let a=ms.get(n.lowered);a&&(n.plain=this.uploadSlice({...n,lowered:a,plain:null,tier:1}))}this.slices.push(n),r.push(n)}this.slices.sort((s,n)=>(s.planIndex??0)-(n.planIndex??0)),this.refreshPairedSlabs();for(let s of this.onTopTwins?.values()||[])s.uniform.destroy();return this.onTopTwins=null,this.litIndex=null,this.innerLoaded=!0,this.innerPending=!1,this.lastInnerUseAt=performance.now(),this.renderer.invalidate?.(),this.onInnerSlices?.(),r.length}evictInnerSlices(){if(!this.hasInnerSlices||!this.innerLoaded||this.innerPending)return 0;let e=[],r=[];for(let a of this.slices)a.tier===1?r.push(a):e.push(a);if(!r.length)return 0;let s=new Set;for(let a of e){if(a.lowered){s.add(a.lowered);let i=Ui.get(a.lowered);i&&s.add(i)}a.plain?.lowered&&s.add(a.plain.lowered)}let n=new Set;for(let a of r){if(a.uniform.destroy(),a.plain?.uniform?.destroy(),a.lowered){n.add(a.lowered),this.detailWalls?.delete(a.lowered);let i=Ui.get(a.lowered);i&&n.add(i)}a.plain?.lowered&&n.add(a.plain.lowered)}for(let a of n)!s.has(a)&&this.held.has(a)&&(this.geometry.release(a),this.held.delete(a));for(let a of this.onTopTwins?.values()||[])a.uniform.destroy();return this.onTopTwins=null,this.slices=e,this.refreshPairedSlabs(),this.litIndex=null,this.innerLoaded=!1,this.renderer.invalidate?.(),r.length}setBoardClip(e){if(this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e,!this.deferBindGroups){for(let r of this.slices)r.bindGroup=this.bindGroup(r),r.plain&&(r.plain.bindGroup=this.bindGroup(r.plain));this.renderer.invalidate?.()}}coversLayer(e){return this.slices.some(r=>r.role!==void 0?r.role==="copper"&&r.layerId===Number(e):r.layerId===Number(e))}coversRole(e){let r={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!r&&this.slices.some(s=>s.role===r)}setOperationValues(e,r){this.clearOverlay(),this.valuesBuffer=this.buffer(Cl(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:r},this.rebind()}setFieldRasters(e,r,s=null){this.clearOverlay(!1),s&&(this.valuesBuffer=this.buffer(Cl(s),GPUBufferUsage.STORAGE,"analytic-values"));for(let n of this.slices){let a=e.get(n.key);if(!a)continue;let i=this.fieldCache.texture(a,()=>this.fieldTexture(a.width,a.height,Cl(a.values)));n.field={...a,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:r},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let r of this.slices)r.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.layerIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.deferBindGroups||this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])e.low&&(e.low.bindGroup=this.bindGroup(e.low)),e.foot&&(e.foot.bindGroup=this.bindGroup(e.foot));this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,r,s=null){let n=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),a=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));n.fill(0);let i=s?.color||e.color;n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;n[4]=e.z+.5*((r?.[c]||0)+(r?.[l]||0));let u=this.context?.flat?.get(e.layerId);u&&(n[4]=e.z-u.z,n[44]=u.offset[0]||0,n[45]=u.offset[1]||0);let f=e.role===void 0||e.role==="copper";a[5]=f?this.overlay.mode:0;let y=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";a[7]=f?2|(y?1:0):0;let h=f?e.field:null;if(a[6]=h?1:0,h){n[8]=h.originMm[0],n[9]=h.originMm[1];let g=h.pitchMm,m=Array.isArray(g);n[10]=m?g[0]:g,n[11]=m?g[1]:g,a[12]=h.width,a[13]=h.height}n[16]=this.overlay.range[0],n[17]=this.overlay.range[1];let d=e.bounds;if(n[20]=d[0],n[21]=d[1],n[22]=d[2],n[23]=d[3],n[24]=s?.metallic??0,n[25]=s?.roughness??.72,n[26]=e.faceDown??e.bottom?-1:1,n[27]=f?1:0,e.zTop!==void 0){let g=n[4]-e.z;n[28]=e.zBottom+g,n[29]=e.zTop+g}a[30]=e.subtractShapes||0,n[31]=e.dilate||0,this.eye&&(n[32]=this.eye[0],n[33]=this.eye[1],n[34]=this.eye[2],n[35]=this.eye[3]);let b=e.role!=="dielectric"?this.boardClip:null;b&&(n[36]=b.originMm[0],n[37]=b.originMm[1],n[38]=b.pitchMm,n[39]=b.pitchMm,a[40]=b.width,a[41]=b.height,a[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let r of this.renderer.entries||[]){let s=Number(r.layerId);if(r.kind!=="copper"||e.has(s))continue;let n=r.color||r.material?.baseColor;e.set(s,{color:n&&n.length<4?[...n,1]:n,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72})}for(let[r,s]of this.renderer.copperColors||[])e.has(r)||e.set(r,{color:s.length<4?[...s,1]:s,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let r of this.renderer.entries||[]){if(r.kind!=="board"||e[r.boardRole])continue;let s=r.color||r.material?.baseColor;e[r.boardRole]={color:s&&s.length<4?[...s,1]:s,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72}}return eE(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,r,s,n){if(e.role===void 0||e.role==="copper"){let c=r.get(e.layerId);if(!n.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...XS,n.quiet?YS:1-(1-(n.haze??$S))**(1/l)]}}let a=n.boardOpacity??1,i=(c,l)=>{let u=s[c];if(!u)return null;let f=e.faceDown&&u.back||u.color||[1,1,1,1];return{...u,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=a*(.15+.85*(n.assemblyOpacity??1));return e.color?{...s.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=n.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*a*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*a*o):i("paste",c=>c)}slabBackFace(e,r){if(!e.pairedSlab||!this.eye)return!1;let[,,s,n]=this.eye;if(n){let a=s/n,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((r?.[o]||0)+(r?.[c]||0));return e.faceDown?a>e.zTop+l:a<e.zBottom+l}return e.faceDown?s<-1e-6:s>1e-6}encodeInto(e,r,s,n=!1,a={}){this.context=a,this._visibleLayers=s,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,a.matrix&&this.writeView(a.matrix,r,a),!n&&this.innerNeeded(a,s)&&this.ensureInnerSlices();let c=this.activeSet(),l=n?this.pipelines.pick:c.color,f=this.boardShown(a)&&(a.boardOpacity??1)>=.999,p=0;n||this.drawnLayers.fill(0);let y=this.slices;if(!n&&!a.flat&&this.eye){let[,,b,g]=this.eye;(g?b<0:b>0)&&(y=[...this.slices].reverse())}let h=!n&&!a.flat?new Set:null,d=n&&a.quiet?new Set(this.copperBackToFront(s,{oneFace:!0}).slice(-1)):null;for(let b of y){let g=b.role===void 0||b.role==="copper";if((g?s&&!s.has(b.layerId):n||b.role!=="dielectric"||!f)||g&&a.xray&&!n||a.onlySlices&&!a.onlySlices.has(b)||d&&!d.has(b)||g&&!b.outer&&b.role!==void 0&&this.renderer.innerCopperMode==="none"||b.role==="dielectric"&&!b.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(b,a)||!n&&!a.flat&&!a.onlySlices&&g&&this.slabBackFace(b,r))continue;let m=!n&&!a.flat&&(b.walls||g&&b.pairedSlab)&&(!h||!h.has(b.layerId));this.encodeSlice(e,l,b,"opaque",r,this.lookFor(b,i,o,a),m),m&&h&&h.add(b.layerId),!n&&g&&(b.face===(b.bottom?"bottom":"top")||b.pairedSlab)&&(this.drawnLayers[b.layerId]=1),p+=1}return f&&!n&&(p+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),p}encodeBodyPick(e,r,s){this.context=s,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind(),this.writeView(s.matrix,r,s);let[n,a]=[this.copperLooks(),this.boardLooks()];for(let i of this.slices)i.role!=="dielectric"||!i.skin||this.behindBoard(i,s)||this.encodeSlice(e,this.pipelines.pick,i,"opaque",r,this.lookFor(i,n,a,s),!1);this.stencil&&e.setStencilReference(1)}layerZ(e){let r=this.slices.filter(s=>(s.role===void 0||s.role==="copper")&&s.layerId===e).map(s=>s.z);return r.length?(Math.min(...r)+Math.max(...r))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,r){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(r)||(r.boardOpacity??1)<.999)return!1;let[,,s,n]=this.eye,a=n?s>this.skin.top:s<0,i=n?s<this.skin.bottom:s>0;return e.faceDown?a:i}encodeBlended(e,r,s,n={}){if(!this.stencil)return 0;this.context=n;let a=n===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=n===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(n),c=o&&(n.boardOpacity??1)<.999,l=0,u=n.xray?this.faintPipelines():this.activeSet().color,f=(d,b)=>{this.behindBoard(d,n)||(this.encodeSlice(e,u,d,b,r,this.lookFor(d,a,i,n)),l+=1)};this.innerNeeded(n,s)&&this.ensureInnerSlices();for(let d of this.slices)c&&d.role==="dielectric"&&(!n.xray||d.skin)&&f(d,"blend");if(c&&(l+=this.encodeWalls(e,!0)),n.xray){let d=this.copperBackToFront(s,{oneFace:!0}).slice(n.quiet?-1:-(n.faintFaces??1/0));this.xrayFaces=d.length;for(let b of d)f(b,"blend");return e.setStencilReference(1),l}let p=o&&(n.assemblyOpacity??1)>.01,y=d=>!Yb(n.hiddenBoardLayers,d),h=new Set;for(let d of this.slices){if(d.role!=="mask"||!p||!y(d)||this.behindBoard(d,n))continue;let b=this.twins.get(d),g=b?.foot&&s&&!s.has(b.foot.layerId);if(!b?.foot||g||n.interactive){f(d,"mask");continue}let m=this.slices.filter(w=>w.role==="silk"&&w.faceDown===d.faceDown&&y(w)&&!this.behindBoard(w,n));for(let w of m)h.add(w);l+=this.encodeConformal(e,d,b,m,r,w=>this.lookFor(w,a,i,n))}for(let d of this.slices)d.role==="paste"&&y(d)&&!n.hidePaste&&!n.panelLayer&&(!s||s.has(d.offsetLayers?.[0]))&&f(d,"blend");for(let d of this.slices)d.role==="silk"&&p&&y(d)&&!h.has(d)&&f(d,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:r=!1,only:s=null}={}){let n=this.slices.filter(u=>(u.role===void 0||u.role==="copper")&&(!e||e.has(u.layerId))&&!(!u.outer&&u.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,a,i]=this.eye||[0,0,1,1],o=n.length?n.reduce((u,f)=>u+f.z,0)/n.length:0,c=i?a>o:a<0,l=c?"top":"bottom";return n.filter(u=>(!r||!u.face||u.face===l||!n.some(f=>f!==u&&f.layerId===u.layerId&&f.face===l))&&(!s||s.has(u))).sort((u,f)=>c?u.z-f.z:f.z-u.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,r=new Map,s=this.operationNets||[],n=(a,i,o,c,l,u)=>{if(!a)return;let f=e.get(a);f||e.set(a,f=new Set),f.add(i);let p=r.get(a);p?(p[0]=Math.min(p[0],o,l),p[1]=Math.min(p[1],c,u),p[2]=Math.max(p[2],o,l),p[3]=Math.max(p[3],c,u)):r.set(a,[Math.min(o,l),Math.min(c,u),Math.max(o,l),Math.max(c,u)])};for(let a of this.slices){if(!(a.role===void 0||a.role==="copper")||!a.lowered)continue;let{shapes:i,covers:o}=a.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let p=0;p+20<=c.length;p+=20){let y=s[c[p+1]]||0;if(!y)continue;let[h,d,b,g,m,w,v,x,A,S]=[l[p+4],l[p+5],l[p+6],l[p+7],l[p+8],l[p+9],l[p+10],l[p+11],l[p+12],l[p+13]],T=[h*v+d*x,h*A+d*x,h*v+d*S,h*A+d*S],R=[b*v+g*x,b*A+g*x,b*v+g*S,b*A+g*S];n(y,a,Math.min(...T)+m,Math.min(...R)+w,Math.max(...T)+m,Math.max(...R)+w)}let u=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let p=0;p+6<=u.length;p+=6)n(s[u[p]]||0,a,f[p+2],f[p+3],f[p+4],f[p+5])}return this.litIndex={slices:e,extents:r},this.litIndex}netLayers(e){return!this.layerIndex&&this.hasInnerSlices&&!this.innerLoaded?(this.ensureInnerSlices(),new Set):(this.layerIndex||=Hb(this.slices,this.operationNets||[],this.holeCentres||new Set),this.layerIndex.get(Number(e))||new Set)}litFacingSlices(e,r=null){return new Set(this.copperBackToFront(r,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){e?.size&&this.hasInnerSlices&&!this.innerLoaded&&this.ensureInnerSlices();let{slices:r}=this.netIndex(),s=new Set;for(let n of e)for(let a of r.get(n)||[])s.add(a);return s}litExtent(e,r){e?.size&&this.hasInnerSlices&&!this.innerLoaded&&this.ensureInnerSlices();let{extents:s}=this.netIndex(),n=null;for(let o of e){let c=s.get(o);c&&(n=n?[Math.min(n[0],c[0]),Math.min(n[1],c[1]),Math.max(n[2],c[2]),Math.max(n[3],c[3])]:[...c])}if(!n)return null;let a=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],u=.5*((r?.[c]||0)+(r?.[l]||0));a=Math.min(a,(o.zBottom??o.z)+u),i=Math.max(i,(o.zTop??o.z)+u)}return[n[0]/1e3,-n[3]/1e3,a,n[2]/1e3,-n[1]/1e3,i]}encodeNetOnTop(e,r,s,n={}){if(!this.stencil)return 0;this.context={...n,isolateNet:!0};let a=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(s,{oneFace:!0,only:n.litNets?this.litSlices(n.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),u=i.get(c.layerId),f=this.sliceRect(l,r);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,r,u),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,a,l,"blend",r,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=n,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let r=this.faintBySamples.get(e);if(!r){let s=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),n=zi(Bl(this.renderer,e),this.renderer.format,!1,a=>a);r={};for(let[a,i]of Object.entries(n))s.has(a)&&(r[a]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,r)}return r}onTopTwin(e){this.onTopTwins||=new Map;let r=this.onTopTwins.get(e);return r||(r={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},r.bindGroup=this.bindGroup(r),this.onTopTwins.set(e,r)),r}encodeSlice(e,r,s,n,a,i,o=s.walls){let c=this.drawnSlice(s),l=r===this.pipelines.pick?void 0:this.sliceRect(c,a);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,r,c,n,a,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,r){let s=this.viewport,n=this.viewMatrix;if(!s||!n||!e.bounds||this.context?.flat)return;let a=e.offsetLayers,i=a?a[0]:e.layerId,o=a?a[1]:e.layerId,c=.5*((r?.[i]||0)+(r?.[o]||0)),l=e.z+c,u=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,p=(e.zLow??e.z)+c,y=Math.min(l,u,f,p),h=Math.max(l,u,f,p),d=e.bounds,b=d[0]*.001,g=d[2]*.001,m=-d[1]*.001,w=-d[3]*.001,v=n[0],x=n[1],A=n[3],S=n[4],T=n[5],R=n[7],_=n[8],I=n[9],C=n[11],N=n[12],B=n[13],P=n[15],F=s.x,H=s.y,$=.5*s.width,j=.5*s.height,D=1/0,se=1/0,Y=-1/0,te=-1/0;for(let Z=0;Z<8;Z+=1){let O=Z&1?g:b,U=Z&2?w:m,q=Z&4?h:y,re=A*O+R*U+C*q+P;if(!(re>1e-9))return;let oe=1/re,ge=F+((v*O+S*U+_*q+N)*oe+1)*$,Be=H+(1-(x*O+T*U+I*q+B)*oe)*j;ge<D&&(D=ge),ge>Y&&(Y=ge),Be<se&&(se=Be),Be>te&&(te=Be)}let W=Math.max(F,Math.floor(D-ji)),be=Math.max(H,Math.floor(se-ji)),ue=Math.min(F+s.width,Math.ceil(Y+ji)),le=Math.min(H+s.height,Math.ceil(te+ji));return ue<=W||le<=be?null:{x:W,y:be,width:ue-W,height:le-be}}encodeSliceIn(e,r,s,n,a,i,o=s.walls){this.writeSlice(s,a,i),e.setBindGroup(0,s.bindGroup);let c=r!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,r,s,n,a,c):this.encodeAddsOnly(e,r,s),n==="opaque"&&o&&this.encodeSlabWalls(e,r,s,a)}drawWallTiles(e,r,s,n,a,i,o,c){let l=this._frustumPlanes,u=o-i;if(!s||!l){if(c>0&&this.wallPixels(u)<c)return;e.draw(r,a,0,n);return}let f=this.viewMatrix,p=this.renderer.canvas,y=this.eye,h=-1,d=0;for(let b=0;b<s.length;b+=1){let g=s[b];Ln(l,g.x0,g.y0,i,g.x1,g.y1,o)||c>0&&Jb(f,p,y,g.x0,g.y0,i,g.x1,g.y1,o,u)<c||(h>=0&&h+d===g.first?d+=g.count:(d>0&&e.draw(r,d,0,h),h=g.first,d=g.count))}d>0&&e.draw(r,d,0,h)}wallPixels(e){let r=this.viewMatrix,s=this.renderer.canvas;if(!r||!this.extent||!s)return 1/0;if(this._wallPixelsMatrix===r&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[n,a]=this.extent,i=Jb(r,s,this.eye,n[0],n[1],n[2],a[0],a[1],a[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==r&&(this._wallPixelsMatrix=r,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let r=this.renderer?.canvas,s=r?.clientHeight>0?Math.max(1,r.height/r.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(Fn,2.5*s):Math.max(Fn,1.5*s):e==="skirt"?s>1?Math.max(Fn,.85*s):Fn:Fn*s}activeConformalMaskFor(e,r){if(!e?.mark||!this.twins?.size||!this.boardShown(r)||r.xray||(r.assemblyOpacity??1)<=.01)return null;for(let s of this.slices){if(s.role!=="mask"||s.faceDown!==e.faceDown||Yb(r.hiddenBoardLayers,s))continue;let n=this.twins.get(s);if(n?.foot&&n.copper===e)return{mask:s,entry:n}}return null}encodeSlabWalls(e,r,s,n=null){if(this._frustumPlanes&&this.extent){let[g,m]=this.extent;if(Ln(this._frustumPlanes,g[0],g[1],g[2],m[0],m[1],m[2]))return}let a=s.offsetLayers,i=a?a[0]:s.layerId,o=a?a[1]:s.layerId,c=.5*((n?.[i]||0)+(n?.[o]||0)),l=(s.zBottom??s.z)+c,u=(s.zTop??s.z)+c,f=u-l,p=this.wallMinPixels("region"),y=this.wallMinPixels("skirt"),h=Math.min(p,y),d=this.wallPixels(f),b=this.activeConformalMaskFor(s,this.context||{});if(b){if(this.context?.interactive)return;if(b.entry.stepLoaded===!1){d>=h*.95&&this.ensureMaskStep(b.mask,b.entry);return}}if(s.wallsLoaded===!1){if(this.context?.interactive||d<h*.95||!this.ensureSliceWalls(s))return;e.setBindGroup(0,s.bindGroup)}!s.regionTiles&&!s.skirtTiles&&d<h||(this.lastWallUseAt=performance.now(),this.stencil&&e.setStencilReference(0),s.regionEdges&&Number.isFinite(p)&&(e.setPipeline(r.regionWall),this.drawWallTiles(e,6,s.regionTiles,0,s.regionEdges,l,u,p)),s.skirtEdges&&Number.isFinite(y)&&(e.setPipeline(r.skirt),this.drawWallTiles(e,12,s.skirtTiles,s.regionEdges,s.skirtEdges,l,u,y)))}encodeAddsOnly(e,r,s){let n=s.shapeCount-s.subtractShapes;n&&(e.setPipeline(r.shapeAdd),e.draw(6,n,0,s.subtractShapes))}encodeStencilled(e,r,s,n="opaque",a=null,i=!1){let o=(c,l=Xa[c].reference)=>{e.setPipeline(r[c]),e.setStencilReference(l)};this.encodeFill(e,s,o,n,a,i),n==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,r,s,n,a,i){if(!r||!i){e.draw(6,n,0,s);return}let o=-1,c=0;for(let l=0;l<r.length;l+=1){let u=r[l];Ln(i,u.x0,u.y0,a,u.x1,u.y1,a)||(o>=0&&o+c===u.first?c+=u.count:(c>0&&e.draw(6,c,0,o),o=u.first,c=u.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,r,s,n,a=null,i=!1){let o=n==="footprint",c=i?this._frustumPlanes:null,l=r.z||0;if(c&&a){let f=r.offsetLayers,p=f?f[0]:r.layerId,y=f?f[1]:r.layerId;l+=.5*((a[p]||0)+(a[y]||0))}r.subtractShapes&&!o&&(s("shapeMask"),this.drawShapeTiles(e,r.subtractShapeTiles,0,r.subtractShapes,l,c)),o||this.encodeBatches(e,r,!0,s,n,a,i);let u=r.shapeCount-r.subtractShapes;u&&(n==="opaque"?s("shapeAdd",r.mark?33:32):s({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[n]),this.drawShapeTiles(e,r.addShapeTiles,r.subtractShapes,u,l,c)),this.encodeBatches(e,r,!1,s,n,a,i)}encodeConformal(e,r,{low:s,foot:n},a,i,o){let c=[r,s,n,...a,...a.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=oE(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let u=this.encodeConformalIn(e,r,{low:s,foot:n},a,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),u}encodeConformalIn(e,r,{low:s,foot:n},a,i,o){let c=this.activeSet().color,l=I=>Xa[I==="step"||I==="regionStep"?"coat":I],u=(I,C=l(I).reference)=>{e.setPipeline(c[I]),e.setStencilReference(C)},f=(I,C)=>{this.writeSlice(I,i,C),e.setBindGroup(0,I.bindGroup)},p=o(r),y=!this.context?.flat;f(n,p),this.encodeFill(e,n,u,"footprint",i,y),f(r,p),this.encodeFill(e,r,u,"mask",i,y),u("tintHigh"),e.draw(6),e.setBindGroup(0,n.bindGroup);let h=n.offsetLayers,d=h?h[0]:n.layerId,b=h?h[1]:n.layerId,g=.5*((i?.[d]||0)+(i?.[b]||0)),m=(n.zBottom??n.z??0)+g,w=(n.zTop??n.z??0)+g,v=this.wallMinPixels("region"),x=this.wallMinPixels("skirt"),A=Math.min(v,x),S=this.twins.get(r),T=w-m,R=this.wallPixels(T),_=!S||S.stepLoaded!==!1;S&&S.stepLoaded===!1&&R>=A*.95&&(_=this.ensureMaskStep(r,S),_&&e.setBindGroup(0,n.bindGroup)),_&&n.regionEdges&&Number.isFinite(v)&&(u("regionStep"),this.drawWallTiles(e,6,n.regionTiles,0,n.regionEdges,m,w,n.regionTiles?v:0)),_&&n.skirtEdges&&Number.isFinite(x)&&(n.skirtTiles||R>=x)&&(u("step"),this.drawWallTiles(e,12,n.skirtTiles,n.regionEdges,n.skirtEdges,m,w,x)),e.setBindGroup(0,r.bindGroup),u("tintHighCopper"),e.draw(6),u("clearLay"),e.draw(6),f(s,p),this.encodeFill(e,s,u,"mask",i,y),u("tintLow"),e.draw(6),u("clearLay"),e.draw(6);for(let I of a){let C=o(I);f(I,C),this.encodeFill(e,I,u,"onFoot",i,y),u("clear"),e.draw(6);let N=this.twins.get(I)?.low;N&&(f(N,C),this.encodeFill(e,N,u,"offFoot",i,y),u("clear"),e.draw(6))}return e.setBindGroup(0,r.bindGroup),u("clearFoot"),e.draw(6),e.setStencilReference(1),1+a.length}drawFanTiles(e,r,s,n){let a=r.tiles;if(!a||!n)return e.draw(r.vertexCount,1,r.firstVertex,0),r.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<a.length;l+=1){let u=a[l];Ln(n,u.x0,u.y0,s,u.x1,u.y1,s)||(i>=0&&i+o===u.firstVertex?o+=u.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=u.firstVertex,o=u.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,r,s,n,a="opaque",i=null,o=!1){let c=r.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,u=r.z||0;if(l&&i){let f=r.offsetLayers,p=f?f[0]:r.layerId,y=f?f[1]:r.layerId;u+=.5*((i[p]||0)+(i[y]||0))}for(let f of r.batches){if(f.subtract!==s||!r.fans||(n("fan"),e.setVertexBuffer(0,r.fans),this.drawFanTiles(e,f,u,l)===0&&f.tiles&&l))continue;!s&&a==="opaque"&&(r.mark||r.role==="dielectric")&&(n("coverMark",r.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let y={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[a];n(s?"coverSubtract":y),e.draw(6,f.coverCount,0,f.firstCover),!s&&(f!==c||a==="footprint")&&(n("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;e+=this.netsBuffer?.size||0,this.boardClip&&(e+=this.boardClip.width*this.boardClip.height),this.barrels&&(e+=this.barrels.count*ln),this.walls&&(e+=this.walls.count*Nh);for(let r of this.slices)e+=r.uniform.size+(r.plain?.uniform.size||0);for(let r of this.held)e+=this.geometry.bytes(r);return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(){for(let e of this.slices){if(e.role!=="dielectric"||!e.lowered)continue;ms.has(e.lowered)||ms.set(e.lowered,Nl(e.lowered));let r=ms.get(e.lowered);r&&(e.plain=this.uploadSlice({...e,lowered:r,plain:null}))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null;for(let e of this.twins?.values()||[])e.low?.uniform?.destroy(),e.foot?.uniform?.destroy();this.twins=new Map;for(let e of this.slices)e.uniform.destroy(),e.plain?.uniform.destroy();for(let e of this.held)this.geometry.release(e);this.held.clear(),this.detailWalls?.clear(),this.detailSteps?.clear(),this.fieldCache?.clear(),this.slices=[],this.innerLoaded=!this.hasInnerSlices,this.innerPending=!1}destroy(){this.destroyed=!0,this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyEdges?.destroy(),this.emptyCuts?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function oE(t){let e=null;for(let r of t){if(r===void 0)return;if(!r)continue;if(!e){e={...r};continue}let s=Math.min(e.x,r.x),n=Math.min(e.y,r.y);e={x:s,y:n,width:Math.max(e.x+e.width,r.x+r.width)-s,height:Math.max(e.y+e.height,r.y+r.height)-n}}return e}function cE(t){let e=lE(Array.from(t,Number));if(!e)return[0,0,-1,0];let r=l=>[0,1,2,3].map(u=>e[u]*l[0]+e[4+u]*l[1]+e[8+u]*l[2]+e[12+u]*l[3]),s=r([0,0,1,0]),n=Math.hypot(s[0],s[1],s[2]);if(Math.abs(s[3])>1e-9*Math.max(n,1e-30))return[s[0]/s[3],s[1]/s[3],s[2]/s[3],1];let a=r([0,0,1,1]),i=r([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-a[l]/a[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function lE(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return r?e.map(s=>s/r):null}var zl={Green:[20,51,36],Red:[181,19,21],Blue:[2,59,162],Purple:[32,2,53],Black:[11,11,11],White:[245,245,245],Yellow:[194,195,0]},Ul={copper:[184,115,50],silver:[213,213,213],tin:[160,160,160]},Gl=Object.freeze({soldermask:Object.freeze(Object.keys(zl)),silkscreen:Object.freeze(Object.keys(zl)),finish:Object.freeze(["ENIG","ENEPIG","HAL SnPb","HAL lead-free","Hard gold","Immersion tin","Immersion nickel","Immersion silver","Immersion gold","HT_OSP","OSP"])}),Dl={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},dE=[.62,.63,.65,1],uE=[.9,.9,.88,1],fE=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4},Un=t=>[...t.map(e=>e/255),1];function rg(t){let e=String(t||"").trim().toLowerCase(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(r){let s=[0,2,4].map(a=>parseInt(r[1].slice(a,a+2),16)),n=r[2]?parseInt(r[2],16)/255:Dl.green[3];return[...s.map(a=>+fE(a).toFixed(4)),+n.toFixed(4)]}return[...Dl[e]||Dl.green]}function sg(t){let e=String(t||"").trim(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);if(r)return Un([0,2,4].map(n=>parseInt(r[1].slice(n,n+2),16)));let s=Gl.silkscreen.find(n=>n.toLowerCase()===e.toLowerCase());return s?Un(zl[s]):[...uE]}function hE(t){let e=String(t||"").trim();return/OSP$/.test(e)?Un(Ul.copper):/^HAL|(tin|nickel)$/.test(e)?Un(Ul.tin):/silver$/.test(e)?Un(Ul.silver):[...ia.gold]}function Ki(t){let e=String(t||"").trim();return/^not specified$/i.test(e)?"":e}function ag(t){let e=r=>Ki(t?.layers?.find(s=>s.name===r)?.color);return{front:e("F.SilkS"),back:e("B.SilkS")}}function Kl(t,e=null){let r=e?.soldermask||t?.maskColors?.front||"",s=e?.soldermask||t?.maskColors?.back||r,n=ag(t);return{soldermask:{front:rg(r),back:rg(s)},paste:[...dE],silkscreen:{front:sg(e?.silkscreen||n.front),back:sg(e?.silkscreen||n.back)}}}function ig(t,e=null){return hE(e?.finish||t?.settings?.copperFinish)}function Vl(){return{soldermask:null,silkscreen:null,finish:null}}function og(t,e){let r=e?{...t}:Vl();for(let[s,n]of Object.entries(Gl))e&&s in e&&(r[s]=n.includes(e[s])?e[s]:null);return r}function ng(t,e){let r=s=>(/^#[0-9a-f]{8}$/i.test(s)?s.slice(0,7):s)||"Not specified";return!t&&!e?null:r(t)===r(e)?r(t):`${r(t)} / ${r(e)}`}function cg(t,e){let r=t?.maskColors||{},s=ag(t),n={soldermask:ng(Ki(r.front),Ki(r.back||r.front)),silkscreen:ng(s.front,s.back),finish:Ki(t?.settings?.copperFinish)||null};return Object.fromEntries(Object.entries(Gl).map(([a,i])=>[a,{board:n[a],value:e[a],presets:[...i]}]))}function lg(t,e=1536){if(!t||t.length<12)return null;let[r,s,n,a]=[1/0,1/0,-1/0,-1/0];for(let y=0;y+3<t.length;y+=4)r=Math.min(r,t[y],t[y+2]),n=Math.max(n,t[y],t[y+2]),s=Math.min(s,t[y+1],t[y+3]),a=Math.max(a,t[y+1],t[y+3]);let i=1;[r,s,n,a]=[r-i,s-i,n+i,a+i];let o=Math.max(Math.max(n-r,a-s)/e,.02),c=Math.max(1,Math.ceil((n-r)/o)),l=Math.max(1,Math.ceil((a-s)/o)),u=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let y=0;y+3<t.length;y+=4){let[h,d,b,g]=[t[y],t[y+1],t[y+2],t[y+3]];if(d===g)continue;let m=Math.max(0,Math.ceil((Math.min(d,g)-s)/o-.5)),w=Math.min(l-1,Math.floor((Math.max(d,g)-s)/o-.5));for(let v=m;v<=w;v+=1)f[v].push(y)}let p=[];for(let y=0;y<l;y+=1){let h=s+(y+.5)*o;p.length=0;for(let d of f[y]){let[b,g,m,w]=[t[d],t[d+1],t[d+2],t[d+3]];g<=h!=w<=h&&p.push(b+(h-g)/(w-g)*(m-b))}p.sort((d,b)=>d-b);for(let d=0;d+1<p.length;d+=2){let b=Math.max(0,Math.ceil((p[d]-r)/o-.5)),g=Math.min(c-1,Math.floor((p[d+1]-r)/o-.5));g>=b&&u.fill(1,y*c+b,y*c+g+1)}}return{data:u,width:c,height:l,originMm:[r,s],pitchMm:o}}function pE(t,e,r=0){let s=new Map((e||[]).map(n=>[Number(n.id),n]));for(let n of t||[]){let a=s.get(Number(n.layerId));if(n.kind!=="copper"||!a||!n.quantMin||!n.quantSize)continue;let i=n.quantSize[2]===1;return n.quantMin[2]+(i?0:n.quantSize[2]/2)-Number(a.z_mm||0)/1e3}return Number(r||0)/1e3}async function ql({renderer:t,layers:e,colorFor:r,bytes:s,wasm:n,toleranceNm:a,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:u=null,pool:f=null,globalPool:p=null,packKey:y="",ensureBytes:h=null,cachedClip:d=null,netIds:b=null,copyOf:g=null}){let m={},w=performance.now(),v=G=>{let ie=performance.now();m[G]=Math.round(ie-w),w=ie},x=s||null,A=async()=>x||(h&&(x=await h()),x),S=l||await Vr(await A(),{wasm:n}),T=S.lowerSlice?S:null,R=async()=>T??=await Vr(await A(),{wasm:n});v("open");let _=pE(t.entries,e,c),{planned:I,unmatched:C}=gb(S.header,e,_);I.forEach((G,ie)=>{G.planIndex=ie});let N=I.filter(kl),B=I.filter(G=>!kl(G)),P=new Map(e.map(G=>[Number(G.id),G])),F=performance.now(),H=[...new Set(N.map(G=>G.key))],$=a??hs,j=g?.lowered||new Map,D=u?{cacheKey:u.cacheKey,wasmKey:Tn(),toleranceNm:$}:null;if(D){let G=H.filter(ie=>!j.has(ie));for(let[ie,Te]of await kr(u.store,D,G))j.set(ie,Te);m.cached=H.filter(ie=>j.has(ie)).length}let se=H.filter(G=>!j.has(G)),Y=Cb(S.header),te=new Set,W=D&&typeof u.store.adopt=="function"&&u.store.enabled!==!1?{identity:D,writes:[],adopt(G,ie){u.store.adopt(Ri(D.cacheKey,D.wasmKey,D.toleranceNm,G),ie),te.add(G)}}:null,be=new Set(N.filter(G=>G.role===void 0||G.role==="copper").map(G=>G.key)),ue=n??Ii(),le=se.length?p?await p.lower(y||D?.cacheKey||"",await A(),ue,se,$,Y,W,be):f?await f.lower(se,$,Y,W,be):await Tl(await A(),se,$,ue,{weights:Y,edgeKeys:be}):new Map;m.lowerIn=se.length?le?"workers":"main":"none";let Z=new Map;for(let G of se){let ie=le?.get(G);Z.set(G,ie||(await R()).lowerSlice(G,a)),j.set(G,ie?qr(ie):Z.get(G))}let O=N.map(G=>({...G,color:G.role==="copper"?r(P.get(G.layerId)):G.color||[1,1,1,1],lowered:j.get(G.key)})),U=!0,q=Gb(O),re=q.map(([G,ie])=>Pn(G,ie)),oe=new Map(g?.steps);if(D&&!U)for(let[G,ie]of await kr(u.store,D,re.filter(Te=>!oe.has(Te))))oe.set(G,ie);let ge=U?[]:q.filter((G,ie)=>!oe.has(re[ie])),Be=ge.length&&f?await f.steps(ge.map(([G,ie])=>[ie.lowered,G.lowered]),W,ge.map(([G,ie])=>Pn(G,ie))):[],yt=new Map;ge.forEach(([G,ie],Te)=>{Be[Te]&&yt.set(Pn(G,ie),Be[Te])}),q.forEach(([G],ie)=>{let Te=yt.get(re[ie]);G.step=oe.get(re[ie])||Te&&qr(Te)||null}),m.steps=U?"deferred":`${oe.size} cached, ${yt.size} in workers, ${q.length-oe.size-yt.size} here`;let Br=G=>!!le?.get(G)||yt.has(G),ct=new Map([...Z,...yt].filter(([G])=>!(W&&Br(G)))),Do=D&&ct.size?Mr(u.store,D,ct):Promise.resolve(),zo=performance.now()-F;v("lower"),await Sr.prewarm(t);let Or=g?.steps||new Map,We=new Sr(t);We.deferBindGroups=!0,We.deferWalls=U,We.hasInnerSlices=B.length>0,We.innerLoaded=B.length===0,We.outerLayerIds=new Set(N.filter(G=>G.role===void 0||G.role==="copper").map(G=>G.layerId)),We.onRequestStep=async(G,ie)=>{let Te=Pn(G,ie),zs=Or.get(Te);if(zs)return zs;if(D){let ze=(await kr(u.store,D,[Te])).get(Te);if(ze)return Or.set(Te,ze),ze}let me=null;if(p)try{let ze=(es,tt)=>Object.fromEntries(tt.map($t=>[$t,ArrayBuffer.isView(es[$t])?es[$t].slice():es[$t]])),na=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"],Pr=await p.ask(y||D?.cacheKey||"",null,ue,"step",{key:Te,store:null,copper:ze(ie.lowered,na),mask:ze(G.lowered,["shapes","subtractShapes"])});Pr?.step&&(me=qr(Pr.step),D&&Mr(u.store,D,new Map([[Te,Pr.step]])))}catch{me=null}else if(f?.members?.length)try{let[ze]=await f.steps([[ie.lowered,G.lowered]],null,[Te]);ze&&(me=qr(ze),D&&Mr(u.store,D,new Map([[Te,ze]])))}catch{me=null}return me||(me=zb(ie.lowered,G.lowered),D&&Mr(u.store,D,new Map([[Te,me]]))),Or.set(Te,me),me};let js=null,Hd=g?.loadInner||(()=>js||(js=(async()=>{let G=[...new Set(B.map(me=>me.key))],ie=G.filter(me=>!j.has(me));if(D&&ie.length)for(let[me,ze]of await kr(u.store,D,ie))j.set(me,ze);let Te=G.filter(me=>!j.has(me));if(Te.length){let me=new Set(B.filter(tt=>tt.role===void 0||tt.role==="copper").map(tt=>tt.key)),ze=await A(),na=p&&ze?await p.lower(y||D?.cacheKey||"",ze,ue,Te,$,Y,W,me):f?.members?.length?await f.lower(Te,$,Y,W,me):ze?await Tl(ze,Te,$,ue,{weights:Y,edgeKeys:me}):null,Pr=new Map;for(let tt of Te){let $t=na?.get(tt);if($t)Pr.set(tt,$t),j.set(tt,qr($t));else if(ze){let Yd=await Vr(ze,{wasm:n});try{let Jd=Yd.lowerSlice(tt,a);Pr.set(tt,Jd),j.set(tt,Jd)}finally{Yd.free()}}}let es=new Map([...Pr].filter(([tt])=>!(W&&na?.get(tt))));D&&es.size&&await Mr(u.store,D,es)}return{slices:B.filter(me=>j.has(me.key)).map(me=>({...me,color:me.role==="copper"?r(P.get(me.layerId)):me.color||[1,1,1,1],lowered:j.get(me.key)})),walls:Sl(I,j,e,_)}})().finally(()=>{js=null}),js));We.onRequestInnerSlices=B.length?Hd:null,await We.setSlicesSliced(O,8),v("slices");let ra=O.find(G=>G.role==="dielectric"&&G.lowered?.contourEdges?.length)?.lowered.contourEdges,wt=d||g?.clipMask||null,qd=Promise.resolve();if(!wt&&ra?.length&&(D&&(wt=(await kr(u.store,D,[Hr])).get(Hr)||null),!wt)){if(p)try{wt=(await p.ask(y||D?.cacheKey||"",null,ue,"clip",{outline:ra})).clip}catch{wt=null}wt||(wt=lg(ra)),wt&&D&&(qd=Mr(u.store,D,new Map([[Hr,wt]])))}let Us=await S.barrels();We.setBarrels(yb(S.header,Us,I,ra)),We.holeCentres=Vb(Us.floats,An),We.setBoardClipMask(wt),v("barrels");let Wd=new Set;for(let G=0;G<Us.words.length;G+=Ti)Wd.add(Us.words[G]);We.edgePlated=!!S.header.stack?.edge_plating,We.setWalls(Sl(I,j,e,_)),v("walls");let Ds=b?null:await S.netIndices?.(),Xd=b||wb(Ds?{header:S.header,netIndices:()=>Ds}:S,i);We.setOperationNets(Xd),We.deferBindGroups=!1,We.rebind(),v("nets");let $d=Promise.resolve();if(D&&!g){let G=Ds?Mr(u.store,D,new Map([[In,xb(S.header,Us,Ds)]])):Promise.resolve(),Te=(W?[...Z.keys(),...yt.keys()].filter(Br):[]).every(me=>te.has(me)),zs=B.length===0||B.every(me=>j.has(me.key));$d=Promise.all([Do,G,qd,...W?.writes||[]]).then(async()=>{if(Te&&Ds&&await Eb(u.store,D),zs&&Te)return Tb(u.store,D)})}let sa=new Map;for(let G of o||[])G?.sourceUid&&(sa.has(G.sourceUid)||sa.set(G.sourceUid,[]),sa.get(G.sourceUid).push(G));return v("features"),T&&T!==S&&T.free(),q.forEach(([G],ie)=>{G.step&&Or.set(re[ie],G.step)}),{cacheWrites:$d,pack:S,analytic:We,unmatched:C,lowerMs:zo,timings:m,zOffset:_,operations:ps(S.header),overlay:null,netIds:Xd,featuresBySource:sa,barrelOperations:Wd,lowered:j,loadInner:Hd,clipMask:wt,steps:Or}}function fg(t,e){let r=t.bindingCache||=new Map;if(!r.has(e)){let s=Promise.resolve().then(()=>t.pack.binding(e)).catch(n=>{throw r.delete(e),n});r.set(e,s)}return r.get(e)}async function Vi(t,e){let r=(await fg(t,e))?.source_uid,s=r?t.featuresBySource?.get(r)||[]:[],n=t.netIds?.[e]||0,a=s.find(i=>Number(i.netId)===n)||s[0];return a?Number(a.id):0}async function Wl(t,e,r){let s=ru+e;if(r.features.has(s))return s;let n=await fg(t,e);if(!n)return 0;let a=String(n.refdes||""),i=String(n.pad_number||"");if(a&&!i)return Number(r.componentFeatures.get(a)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(r.features.set(s,{id:s,kind:String(n.source_kind||"copper"),...a?{designator:a}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(n.source_uid||""),bounds:null}),s)}function hg(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let r=Ml(e.values,t.operations),s=e.range||bs(r);t.analytic.setOperationValues(r,s),t.overlay={...e,values:r,range:s}}else if(e.kind==="field_tiles"){let r=mb(e.tiles),s=e.range||bs([...r.values()].flatMap(n=>[...bs(n.values)]));t.analytic.setFieldRasters(r,s),t.overlay={...e,range:s,slices:[...r.keys()]}}else if(e.kind==="field_grid"){let r=_i(e.grid),s=e.range||bs([...r.values()].flatMap(a=>[...bs(a.values)])),n=e.values?Ml(e.values,t.operations):null;t.analytic.setFieldRasters(r,s,n),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:s,slices:[...r.keys()],barrels:n,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Hl(t,e,r=!1){let[s,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/n-.5,o=(b,g)=>b<0||g<0||b>=t.width||g>=t.height?NaN:t.values[g*t.width+b],[c,l]=[Math.floor(a),Math.floor(i)],[u,f]=[a-c,i-l],p=o(c,l),y=o(c+1,l),h=o(c,l+1),d=o(c+1,l+1);return[p,y,h,d].every(Number.isFinite)?(p*(1-u)+y*u)*(1-f)+(h*(1-u)+d*u)*f:r?NaN:o(Math.floor(a+.5),Math.floor(i+.5))}function bE(t,e,r){let[s,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/n-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-r+1;l<=Math.floor(i)+r;l+=1)for(let u=Math.floor(a)-r+1;u<=Math.floor(a)+r;u+=1){if(u<0||l<0||u>=t.width||l>=t.height)continue;let f=t.values[l*t.width+u],p=(u-a)**2+(l-i)**2;Number.isFinite(f)&&p<c&&([o,c]=[f,p])}return o}function pg(t){let e=new Map;for(let r of t.analytic.slices){if(!r.field||!(r.role===void 0||r.role==="copper"))continue;let s=e.get(r.layerId);(!s||r.z>s.z)&&e.set(r.layerId,r)}return[...e.values()].map(r=>({slice:r,key:r.key,layerId:r.layerId,cells:r.field.values.reduce((s,n)=>s+(Number.isFinite(n)?1:0),0)}))}function bg(t,e){if(!e)return 0;let r=(t||[]).find(s=>s?.name===e)||(t||[]).find(s=>(s?.aliases||[]).includes(e));return r&&Number(r.id)||0}var dg=48,gE=70,ug=2e-6,mE=.95;function yE(t,e,r,{spacingMm:s=null,floor:n=.001,density:a=gE,width:i=.07,minLength:o=.3}={}){let c=t.filter(w=>w.role==="copper"&&e.has(w.key)&&r.has(w.key)&&w.face===(w.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((w,v)=>[Math.min(w[0],v.bounds[0]),Math.min(w[1],v.bounds[1]),Math.max(w[2],v.bounds[2]),Math.max(w[3],v.bounds[3])],[1/0,1/0,-1/0,-1/0]),u=s||Math.max(l[2]-l[0],l[3]-l[1])/a,f=[];for(let w of c){let[v,x]=[e.get(w.key),r.get(w.key)],[A,S,T,R]=w.bounds;for(let _=l[0]+Math.ceil((A-l[0])/u)*u+u/2;_<=T;_+=u)for(let I=l[1]+Math.ceil((S-l[1])/u)*u+u/2;I<=R;I+=u){let C=Hl(v,[_,I],!0),N=Hl(x,[_,I],!0),B=Math.hypot(C,N);B>0&&f.push({face:w,x:_,y:I,jx:C,jy:N,size:B})}}let p=f.map(w=>w.size).sort((w,v)=>w-v),y=p.length?p[p.length-1]:0,h=p.length?p[Math.min(p.length-1,Math.floor(mE*p.length))]:0,d=f.filter(w=>w.size>=n*h),b=new ArrayBuffer(d.length*dg),g=new Float32Array(b),m=new Uint32Array(b);return d.forEach((w,v)=>{let x=v*(dg/4),[A,S]=w.face.offsetLayers||[w.face.layerId,w.face.layerId],T=w.face.bottom?-ug:ug,R=Math.min(1,w.size/h),_=.9*u*(o+(1-o)*Math.sqrt(R))/1e3;g.set([w.x/1e3,-w.y/1e3,w.face.z+T,i*u/1e3,w.jx/w.size,-w.jy/w.size,_,R],x),m.set([A,S,0,0],x+8)}),{data:b,count:d.length,spacingMm:u,max:y,reference:h}}function Xl(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let r=t.analytic.style,s=yE(t.analytic.slices,_i(e.x),_i(e.y),{density:r.arrowDensity,width:r.arrowWidth,minLength:r.arrowMinLength});return t.analytic.setArrows(s),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:s.max,reference:s.reference,spacingMm:s.spacingMm},{count:s.count,max:s.max,reference:s.reference,spacingMm:s.spacingMm}}function gg(t,e){let r=t.analytic.style,s=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(a=>r[a]!==s[a])&&t.vectorInput&&Xl(t,t.vectorInput),s}function mg(t,e){for(let r of t?.chunks||[]){let s=Number(r.first_operation_index);if(e>=s&&e<s+Number(r.operation_count||0))return r.slice_key}return null}function Hi(t,e,r,s=null,n=null,a=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||s&&o.key!==s||n&&!n.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],u=o.z+.5*((r?.[c]||0)+(r?.[l]||0)),f=(u-e.origin[2])/e.direction[2];if(!s&&!(f>0)||i&&f>=i.t)continue;let p=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],u],y=[p[0]*1e3,-p[1]*1e3],h=Hl(o.field,y);!Number.isFinite(h)&&a>0&&(h=bE(o.field,y,a)),Number.isFinite(h)&&(i={t:f,value:h,sliceKey:o.key,boardMm:y,world:p})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function $l(t,e,r=null){let s=t.overlay,n=s?.kind==="operation_values"?s.values[e]:s?.barrels?.[e],a=s?.kind!=="operation_values"&&Number.isFinite(n)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=s?.kind==="operation_values"||a?n:r?.value;return a&&(r={...r,sliceKey:"via barrel"}),{operationIndex:e,featureId:await Vi(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:s.quantity,units:s.units}:{},...r?{sliceKey:r.sliceKey,boardMm:r.boardMm,world:r.world}:{}}}async function yg({pack:t,barrelOperations:e}){let r=[...e],s=await Promise.all(r.map(n=>Promise.resolve().then(()=>t.binding(n)).catch(()=>null)));return new Set(r.filter((n,a)=>s[a]?.source_kind==="via"))}var wE=2048,vE=.22,wg=2,vg=1024,xg=160;function xE(t,e,r){let s=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),n=new Int32Array(e*r),a=0,i=0;for(let o=0;o<s.length;o+=1)Number.isFinite(s[o])&&(n[i++]=o);for(;a<i;){let o=n[a++],c=o%e,l=(o-c)/e;for(let[u,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(u<0||f<0||u>=e||f>=r)continue;let p=f*e+u;Number.isFinite(s[p])||(s[p]=s[o],n[i++]=p)}}return s}function kE(t,e,r){let[s,n,a,i]=t,o=(a-s)/1e3,c=(i-n)/1e3,l=(s+a)/2e3,u=-(n+i)/2e3,f=r-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*u/c,-e/f,1])}function ME(t,e=wE){let r=t[2]-t[0],s=t[3]-t[1],n=e/Math.max(r,s,1e-9);return[Math.max(1,Math.round(r*n)),Math.max(1,Math.round(s*n))]}var SE=`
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
`,qi=`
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
`,Ct=64,EE=`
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
${qi.slice(qi.indexOf("fn cell("),qi.indexOf("struct ReliefOut"))}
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
`,AE=`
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
`,Wi=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:xg,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(xg),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:qi.replace("PALETTE",AE).replace("PATCH_SIZE",String(Ct))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:EE});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=Ct+1,r=new Uint16Array(Ct*Ct*6),s=0;for(let n=0;n<Ct;n+=1)for(let a=0;a<Ct;a+=1){let i=n*e+a;r.set([i,i+1,i+e,i+e,i+1,i+e+1],s),s+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:r.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,r),this.patchIndexBuffer}computeGrid(){let[e,r]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*r*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let s=this.gridPipeline(),n=this.device.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),a=this.device.createCommandEncoder(),i=a.beginComputePass({label:"relief-grid"});i.setPipeline(s),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(r/8)),i.end(),this.device.queue.submit([a.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:SE});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:r,netId:s=0,heightShare:n=vE}={}){let a=this.maskKey,i=this.mask&&a?.slices===this.analytic.slices&&a.nets===this.analytic.netsBuffer&&a.layer===e?.layerId&&a.net===s,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[u,f]=ME(l);if(o)this.mask=o;else{let m=this.renderMask(e.layerId,l,u,f);this.mask=this.filterMask(m,u,f,s),m.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:s}}let p=xE(c.values,c.width,c.height),y=Float32Array.from(p,m=>Number.isFinite(m)?m:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},y,{bytesPerRow:c.width*4},[c.width,c.height]);let[h,d]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],b=Math.max(l[2]-l[0],l[3]-l[1])/1e3,g=[Math.min(vg,Math.max(2,Math.ceil((l[2]-l[0])/h*wg)+1)),Math.min(vg,Math.max(2,Math.ceil((l[3]-l[1])/d*wg)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=b*n,this.grid=g,this.vertexCount=(g[0]-1)*(g[1]-1)*6,this.params={field:c,pitch:[h,d],range:r||[0,1]},this.computeGrid(),this.patches=Math.ceil((g[0]-1)/Ct)*Math.ceil((g[1]-1)/Ct),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let r=this.analytic.slices.filter(a=>a.layerId===e.layerId&&(a.role===void 0||a.role==="copper")),s=(r.length?r:[e]).map(a=>a.bounds),n=.05;return[Math.min(...s.map(a=>a[0]))-n,Math.min(...s.map(a=>a[1]))-n,Math.max(...s.map(a=>a[2]))+n,Math.max(...s.map(a=>a[3]))+n]}renderMask(e,r,s,n){let{analytic:a,renderer:i,device:o}=this,c=a.extent,l=(c?.[0][2]??-.01)-.001,u=(c?.[1][2]??.01)+.001,f=kE(r,l,u),p=o.createTexture({label:"relief-pick",size:[s,n],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),y=o.createTexture({label:"relief-pick-depth",size:[s,n],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),h={view:y.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(h,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let d=o.createCommandEncoder(),b=d.beginRenderPass({colorAttachments:[{view:p.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:h}),g=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&b.setStencilReference(1),a.encodeInto(b,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=g}return b.end(),o.queue.submit([d.finish()]),y.destroy(),p}filterMask(e,r,s,n){let{device:a}=this,i=a.createTexture({label:"relief-mask",size:[r,s],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=a.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});a.queue.writeBuffer(o,0,new Uint32Array([n>>>0,0,0,0]));let c=this.netPipeline(),l=a.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),u=a.createCommandEncoder(),f=u.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),a.queue.submit([u.finish()]),o.destroy(),i}encode(e,r){return this.ready?(this.writeUniform(r),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(Ct*Ct*6,this.patches),1):0}writeUniform(e){let r=new Float32Array(this.scratch),s=new Uint32Array(this.scratch);r.set(e,0),r.set(this.boundsMm,16),r.set(this.params.field.originMm,20),r.set(this.params.pitch,22),s[24]=this.params.field.width,s[25]=this.params.field.height,s[26]=this.grid[0],s[27]=this.grid[1],r.set(this.params.range,28),r[30]=this.base,r[31]=this.height,r.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,r,s,n]=this.boundsMm;return[e/1e3,-n/1e3,this.base,s/1e3,-r/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var TE="PRSMSH01",IE="prism.sim.mesh-pack",_E=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Mg(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let r=0;r<8;r+=1)if(e[r]!==TE.charCodeAt(r))return!1;return!0}async function RE(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Mg(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let r=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(r).arrayBuffer()}function NE(t){let e=new Uint8Array(t);if(!Mg(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let r=new DataView(t).getUint32(8,!0),s=JSON.parse(new TextDecoder().decode(e.subarray(12,12+r)));if(s.schema!==IE)throw new Error(`unexpected schema ${s.schema}`);if(s.version!=="a0")throw new Error(`unsupported mesh pack version ${s.version}`);let n=Math.ceil((12+r)/8)*8,a=(x,A,S,T)=>{let R=Number(A?.offset);if(!Number.isInteger(R)||R<0||R%8)throw new Error(`${T}: offset ${A?.offset} is not 8-aligned`);let _=n+R+S*x.BYTES_PER_ELEMENT;if(_>t.byteLength)throw new Error(`${T}: runs past the data (${_} > ${t.byteLength})`);return new x(t,n+R,S)},i=Dn(s.nodes,"nodes"),o=s.triangles||!s.quads?Dn(s.triangles,"triangles"):0,c=s.quads?Dn(s.quads,"quads"):0,l=o+c,u=a(Int32Array,s.nodes,i*2,"nodes"),f=s.triangles?a(Uint32Array,s.triangles,o*3,"triangles"):new Uint32Array(0);Xi(f,i,"triangles");let p=c?a(Uint32Array,s.quads,c*4,"quads"):new Uint32Array(0);Xi(p,i,"quads");let y=(x,A)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${A} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:a(Float32Array,x,l,`${A} ${x.name}`)}},h=(x,A)=>{let S=Dn(x.piece_vertices,`${A} piece_vertices`),T=Dn(x.piece_triangles,`${A} piece_triangles`),R={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:a(Int32Array,x.piece_vertices,S*2,`${A} piece_vertices`),triangles:a(Uint32Array,x.piece_triangles,T*3,`${A} piece_triangles`),element:a(Uint32Array,x.piece_element,T,`${A} piece_element`),piece:x.piece_id?a(Uint32Array,x.piece_id,T,`${A} piece_id`):null,pieceCount:T,vertexCount:S};return Xi(R.triangles,S,`${A} piece_triangles`),Xi(R.element,l,`${A} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(R.exactAreaNm2=Number(x.exact_area_nm2)),R.fields=(x.element_fields||[]).map(_=>y(_,`${A} element field`)),R.elementBase=0,R},d=(s.layers||[]).map((x,A)=>h(x,`layers[${A}] (${x.slice_key}, ${x.net_key})`)),b=s.domain?h({slice_key:"",net_key:"",...s.domain},"domain"):null,g=(s.element_fields||[]).map(x=>y(x,"element field")),m=new Uint32Array(l+1);for(let x=0;x<l;x+=1)m[x+1]=m[x]+(x<o?3:4);let w=new Uint32Array(f.length+p.length);w.set(f,0),w.set(p,f.length);let v=[...new Set(d.map(x=>x.sliceKey))];return{header:s,buffer:t,dataStart:n,nodes:u,triangles:f,quads:p,corners:w,cornerStart:m,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:s.group==null?null:String(s.group),edgeRanges:v.map(x=>({sliceKey:x,first:0,count:l})),layers:d,domain:b,fields:g,markers:(s.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function Dn(t,e){let r=Number(t?.count);if(!Number.isInteger(r)||r<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return r}function Xi(t,e,r){for(let s=0;s<t.length;s+=1)if(t[s]>=e)throw new Error(`${r}: index ${t[s]} at ${s} is out of range (${e})`)}async function Sg(t){return NE(await RE(t))}function kg(t){let e=1/0,r=-1/0;for(let s=0;s<t.length;s+=1){let n=t[s];n<e&&(e=n),n>r&&(r=n)}return e<=r?[e,r]:null}function CE(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:r}=t,s=0;for(let n=0;n+2<r.length;n+=3){let a=2*r[n],i=2*r[n+1],o=2*r[n+2];s+=Math.abs((e[i]-e[a])*(e[o+1]-e[a+1])-(e[o]-e[a])*(e[i+1]-e[a+1]))}return s*5e-13}function Eg(t,e){let{header:r}=t;return{key:e,label:r.label??"",run:r.run??null,pass:r.pass??null,kind:r.kind??null,bundleSha256:r.bundle_sha256??null,producer:r.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((s,n)=>s+n.pieceCount,0),layers:t.layers.map(s=>({sliceKey:s.sliceKey,netKey:s.netKey,pieceTriangles:s.pieceCount,areaMm2:CE(s),fields:(s.fields||[]).map(n=>n.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:zn(t),markers:t.markers.length,summary:r.summary??null}}function ys(t,e){return t.fields.find(r=>r.name===e)||null}function Ag(t,e,{count:r=20,order:s=null}={}){let n=ys(t,e),a=(s||_E[e]||"descending")==="ascending",i=n?[{values:n.values,base:0,layer:null}]:FE(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(a?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,r))}function Tg(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function Ig(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function BE(t,e){return Ig(t,e).map(r=>[t.nodes[r*2],t.nodes[r*2+1]])}function Jl(t,e){if(!(e>=0&&e<t.elementCount))return null;let r=BE(t,e),s={};for(let l of t.fields){let u=l.values[e];s[l.name]=Number.isFinite(u)?u:null}let n=[];for(let l of t.layers){let u=e-(l.elementBase||0);if(!l.fields?.length||u<0||u>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(p=>[p.name,Number.isFinite(p.values[u])?p.values[u]:null]));Object.values(f).some(p=>p!==null)&&n.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let a=r.map(l=>l[0]),i=r.map(l=>l[1]),o=l=>l.reduce((u,f)=>u+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:Ig(t,e),cornersMm:r.map(([l,u])=>[l/1e6,u/1e6]),centroidMm:[o(a),o(i)],boundsMm:[Math.min(...a)/1e6,Math.min(...i)/1e6,Math.max(...a)/1e6,Math.max(...i)/1e6],fields:s,...n.length?{layers:n}:{},units:Object.fromEntries(zn(t).map(l=>[l.name,l.unit]))}}function Yl(t,e,r,s,n,a){return(r-t)*(a-e)-(s-e)*(n-t)}function _g(t,e,r,s,n,a,i,o){let c=Yl(t,e,r,s,i,o),l=Yl(r,s,n,a,i,o),u=Yl(n,a,t,e,i,o),f=c<0||l<0||u<0,p=c>0||l>0||u>0;return!(f&&p)}function OE(t,e,r,s){let n=1/0,a=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<n&&(n=t[x]),t[x]>i&&(i=t[x]),t[x+1]<a&&(a=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(n<=i)||!s)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-n),l=Math.max(1,o-a),u=Math.max(1,Math.sqrt(c*l*2/s)),f=Math.min(4096,Math.max(1,Math.ceil(c/u))),p=Math.min(4096,Math.max(1,Math.ceil(l/u))),y=c/f,h=l/p,d=new Int32Array(s*4),b=new Uint32Array(f*p+1),g=(x,A,S,T)=>Math.min(T-1,Math.max(0,Math.floor((x-A)/S)));for(let x=0;x<s;x+=1){let A=1/0,S=1/0,T=-1/0,R=-1/0;for(let B=r[x];B<r[x+1];B+=1){let P=t[e[B]*2],F=t[e[B]*2+1];P<A&&(A=P),P>T&&(T=P),F<S&&(S=F),F>R&&(R=F)}let _=g(A,n,y,f),I=g(T,n,y,f),C=g(S,a,h,p),N=g(R,a,h,p);d.set([_,I,C,N],x*4);for(let B=C;B<=N;B+=1)for(let P=_;P<=I;P+=1)b[B*f+P+1]+=1}for(let x=1;x<b.length;x+=1)b[x]+=b[x-1];let m=b.slice(),w=b.slice(0,f*p),v=new Uint32Array(m[f*p]);for(let x=0;x<s;x+=1){let[A,S,T,R]=d.subarray(x*4,x*4+4);for(let _=T;_<=R;_+=1)for(let I=A;I<=S;I+=1)v[w[_*f+I]++]=x}return{x0:n,y0:a,sx:y,sy:h,nx:f,ny:p,start:m,cells:v}}function Rg(t,e,r,s=null){t.grid??=OE(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:n,nodes:a,corners:i,cornerStart:o}=t;if(!n.nx)return-1;let c=(e-n.x0)/n.sx,l=(r-n.y0)/n.sy;if(!(c>=0&&l>=0&&c<=n.nx&&l<=n.ny))return-1;let u=Math.min(n.ny-1,Math.floor(l))*n.nx+Math.min(n.nx-1,Math.floor(c));for(let f=n.start[u];f<n.start[u+1];f+=1){let p=n.cells[f],y=o[p],h=i[y]*2;for(let d=y+1;d+1<o[p+1];d+=1){let b=i[d]*2,g=i[d+1]*2;if(_g(a[h],a[h+1],a[b],a[b+1],a[g],a[g+1],e,r)&&(!s||s(p)))return p}}return-1}function PE(t,e){if(t.byElement)return t.byElement;let r=new Uint32Array(e+1);for(let a=0;a<t.pieceCount;a+=1)r[t.element[a]+1]+=1;for(let a=1;a<r.length;a+=1)r[a]+=r[a-1];let s=r.slice(0,e),n=new Uint32Array(t.pieceCount);for(let a=0;a<t.pieceCount;a+=1)n[s[t.element[a]]++]=a;return t.byElement={start:r,items:n},t.byElement}function Ng(t,e,r,s,n){let{start:a,items:i}=PE(e,t.elementCount),o=e.vertices;for(let c=a[r];c<a[r+1];c+=1){let l=i[c],u=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,p=e.triangles[l*3+2]*2;if(_g(o[u],o[u+1],o[f],o[f+1],o[p],o[p+1],s,n))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function Cg(t){let e=[];for(let r of[...t.layers.map(s=>s.sliceKey),...t.markers.flatMap(s=>s.sliceKeys)])e.includes(r)||e.push(r);return e}function Bg(t){return[...new Set(t.layers.map(e=>e.netKey))]}function Og(t){if(t.length===1)return t[0].pack;let e=t.reduce((g,{pack:m})=>g+m.nodeCount,0),r=t.reduce((g,{pack:m})=>g+m.elementCount,0),s=t.reduce((g,{pack:m})=>g+m.corners.length,0),n=new Int32Array(e*2),a=new Uint32Array(s),i=new Uint32Array(r+1),o=[];for(let{pack:g}of t)for(let m of g.fields)o.some(w=>w.name===m.name)||o.push({name:m.name,unit:m.unit});let c=o.map(({name:g,unit:m})=>({name:g,unit:m,values:new Float32Array(r).fill(NaN)})),l=[],u=[],f=[],p=[],y=0,h=0,d=0;for(let{key:g,pack:m}of t){n.set(m.nodes,y*2);for(let w=0;w<m.corners.length;w+=1)a[d+w]=m.corners[w]+y;for(let w=0;w<m.elementCount;w+=1)i[h+w+1]=d+m.cornerStart[w+1];for(let w of m.fields)c.find(v=>v.name===w.name).values.set(w.values,h);for(let w of m.layers){let v=new Uint32Array(w.element.length);for(let x=0;x<v.length;x+=1)v[x]=w.element[x]+h;l.push({...w,element:v,elementBase:h+w.elementBase,byElement:void 0,source:g})}u.push(...m.markers);for(let w of m.edgeRanges)f.push({...w,first:w.first+h});p.push({key:g,elementBase:h,elementCount:m.elementCount}),y+=m.nodeCount,h+=m.elementCount,d+=m.corners.length}let b=t[0].pack;return{header:{...b.header,label:b.header.group?`group ${b.header.group}`:b.header.label},nodes:n,corners:a,cornerStart:i,nodeCount:e,elementCount:r,group:b.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:u,sources:p}}function FE(t,e){return t.layers.map(r=>({layer:r,field:r.fields?.find(s=>s.name===e)||null})).filter(r=>r.field)}function zn(t){let e=t.fields.map(r=>({name:r.name,unit:r.unit,scope:"element",range:kg(r.values)}));for(let r of t.layers)for(let s of r.fields||[]){let n=e.find(i=>i.name===s.name),a=kg(s.values);n?n.scope==="layer"&&a&&(n.range=n.range?[Math.min(n.range[0],a[0]),Math.max(n.range[1],a[1])]:a):e.push({name:s.name,unit:s.unit,scope:"layer",range:a})}return e}var LE=2e-6,jE=3e-6,Pg=3e38,$i=4294967295,Fg=192,Zl=pt,Ql=48,UE=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:Kr.fieldColormap,range:null,threshold:null});function ws(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function Lg(t={},e=UE,r=null){let s={...e,...t||{}};if(gn(s.colormap),ws(s.edgeColor),ws(s.highlight),ws(s.copperEdgeColor),s.edges===!0&&(s.edges="copper"),s.edges===!1&&(s.edges="off"),!["off","copper","all"].includes(s.edges))throw new TypeError(`edges must be off, copper or all, not ${s.edges}`);if(!["layers","domain","none"].includes(s.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${s.pieces}`);for(let n of["edgeWidth","edgeFadePx"]){if(!(Number(s[n])>=0&&Number(s[n])<=32))throw new RangeError(`${n} must be in [0, 32]`);s[n]=Number(s[n])}if(s.edgeOpacity=Math.min(1,Math.max(0,Number(s.edgeOpacity))),s.range!=null&&!(Array.isArray(s.range)&&s.range.length===2&&s.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(s.threshold!=null){let{value:n,hide:a="below",field:i=null}=s.threshold;if(!Number.isFinite(Number(n)))throw new TypeError("threshold.value must be a number");if(a!=="below"&&a!=="above")throw new TypeError("threshold.hide is below or above");s.threshold={value:Number(n),hide:a,field:i??null}}if(r){for(let n of[s.colorBy,s.threshold&&(s.threshold.field??s.colorBy)])if(n&&!zn(r).some(a=>a.name===n))throw new Error(`the mesh pack has no element field ${n}`);if(s.threshold&&!(s.threshold.field??s.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return s}function DE(t){let e=ec[t%ec.length],r=[.86,.87,.88];return e.map((s,n)=>s*.3+r[n]*.7)}function zE(t,e){let r=new Map;for(let s of t){let n=(e||[]).filter(u=>u.key===s&&(u.role===void 0||u.role==="copper"));if(!n.length)continue;let a=n[0],i=!!a.bottom,o=i?-1:1,c=i?a.zBottom??Math.min(...n.map(u=>u.z)):a.zTop??Math.max(...n.map(u=>u.z)),l=0;if(a.outer)for(let u of e)(u.role==="mask"||u.role==="paste"||u.role==="silk")&&!!u.faceDown===i&&(l=Math.max(l,o*(u.z-c)));r.set(s,{layerId:Number(a.layerId),face:c,sign:o,coat:l})}return r}var GE=`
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

const PALETTE = ${Zl}u;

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
`,KE={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},Yi=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=Lg(),this.selected=-1,this.viewScratch=new ArrayBuffer(Fg),this.view=this.device.createBuffer({label:"mesh-view",size:Fg,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([Pg,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=us(this.style.colormap,pt)}get shown(){return!!this.pack}storage(e,r){let s=this.device.createBuffer({label:r,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(s,0,e.buffer,e.byteOffset,e.byteLength),s}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:r}=this,s=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:s});let n=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),a=e.createShaderModule({label:"mesh",code:GE}),i=(o,c,l,{blend:u=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:n,vertex:{module:a,entryPoint:c},fragment:{module:a,entryPoint:l,targets:[{format:r.format,...u?{blend:KE}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:r.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=Cg(e);let r=Bg(e),s=d=>(this.buffers.push(d),d);this.nodes=s(this.storage(e.nodes,"mesh-nodes"));let n=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);n.set(e.cornerStart,0),n.set(e.corners,e.cornerStart.length),n.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=s(this.storage(n,"mesh-element-data"));let a=VE(e);this.outlineStart=a.start,this.outlineCorners=s(this.storage(a.corners,"mesh-outline-corners")),this.outlineOwners=s(this.storage(a.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(d=>({slot:this.slices.indexOf(d.sliceKey),first:a.start[d.first]*3,count:(a.start[d.first+d.count]-a.start[d.first])*3}));let i=e.layers.map(d=>({...d,tint:DE(r.indexOf(d.netKey))}));if(e.domain)for(let d of this.slices)i.push({...e.domain,sliceKey:d,tint:[.78,.79,.8],domain:!0});let o=i.reduce((d,b)=>d+b.vertices.length,0),c=i.reduce((d,b)=>d+b.triangles.length,0),l=new Int32Array(o),u=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let p=0,y=0;for(let d of i){l.set(d.vertices,p);let b=p/2;for(let m=0;m<d.triangles.length;m+=1)u[y+m]=d.triangles[m]+b;let g=HE(d,e);for(let m=0;m<d.element.length;m+=1)f[y/3+m]=(d.element[m]|g[m]<<29)>>>0;this.layers.push({sliceKey:d.sliceKey,tint:d.tint,domain:!!d.domain,fields:d.domain?[]:d.fields||[],elementBase:d.elementBase||0,first:y,count:d.triangles.length}),p+=d.vertices.length,y+=d.triangles.length}this.pieceVertices=s(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=s(this.storage(u,"mesh-piece-triangles")),this.pieceOwners=s(this.storage(f,"mesh-piece-owners"));let h=[];for(let d of e.markers)for(let b of d.sliceKeys)h.push(d.x*1e-9,-d.y*1e-9,d.radius*1e-9,this.slices.indexOf(b));this.ringCount=h.length/4,this.rings=s(this.storage(Float32Array.from(h),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(Ql/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=s(this.device.createBuffer({label:"mesh-table",size:Zl*16+Math.max(Ql,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let r=Lg(e,this.style,this.pack),s=r.colormap!==this.style.colormap;return this.style=r,s&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=us(this.style.colormap,pt),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let r=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],s=r.reduce((o,{field:c})=>o+c.values.length,0),n=new Float32Array(s+4).fill(Pg),a=new Map,i=0;for(let{field:o,layer:c}of r){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(n[i+l]=o.values[l]);a.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(n,"mesh-values"),bases:a,vertexBase:s},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,r){return(r?this.values?.bases.get(`${e}:${r}`):void 0)??$i}scopeOf(e){return!e||!this.pack?null:ys(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:r}=this.style;return!e||!this.pack?[0,1]:r||zn(this.pack).find(s=>s.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:r}=this.style;return e?e.field??r:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let r=(s,n,a)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,s,n,a,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:r(this.nodes,this.outlineCorners,this.outlineOwners),pieces:r(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=zE(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(r=>!e.has(r))}sliceZ(e,r,s=!0){let n=this.slicePlacements().get(e);if(!n)return null;let a=r?.[n.layerId]||0;return n.face+a+n.sign*(n.coat+(s?jE:LE))}sliceShown(e,r){let s=this.slicePlacements().get(e);return!!s&&(!r||r.has(s.layerId))}encode(e,r,s,n){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let a=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=Ql/4,u=new Set,f=(A,S,T,R,_,I)=>{let C=A*l;o.set([S??0,T??0,R?1:0,0],C),o.set(_,C+4),c.set(I,C+8)};this.slices.forEach((A,S)=>{let T=this.sliceShown(A,n);f(S,this.sliceZ(A,s,!1),this.sliceZ(A,s,!0),T,[0,0,0,0],[$i,$i,0,0]),T&&u.add(S)});let p=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,y=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,h=[],d=i.pieces==="none"?"layers":i.pieces,b=i.pieces!=="none",g=b||i.edges!=="off";this.layers.forEach((A,S)=>{let T=this.slices.length+S,R=g&&d===(A.domain?"domain":"layers")&&this.sliceShown(A.sliceKey,n);f(T,this.sliceZ(A.sliceKey,s,!1),0,R,[...A.tint,1],[this.layerBase(S,p),this.layerBase(S,y),A.elementBase,b?1:0]),R&&A.count&&h.push({slot:T,layer:A})}),this.device.queue.writeBuffer(this.table,Zl*16,o),this.writeView(r,{colorLayer:p,limitLayer:y});let m=0,w=0;if(h.length){e.setPipeline(a.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:A,layer:S}of h)e.draw(S.count,1,S.first,A),m+=1,w+=S.count/3}let v=i.edges==="all"?this.edgeRanges.filter(A=>u.has(A.slot)&&A.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let A=this.outlineStart[x]*3,S=(this.outlineStart[x+1]-this.outlineStart[x])*3;v=this.pack.edgeRanges.filter(R=>x>=R.first&&x<R.first+R.count).map(R=>({slot:this.slices.indexOf(R.sliceKey),first:A,count:S})).filter(R=>u.has(R.slot))}if(v.length){e.setPipeline(a.elements),e.setBindGroup(0,this.bindGroups.elements);for(let A of v)e.draw(A.count,1,A.first,A.slot),m+=1,w+=A.count/3}return i.markers&&this.ringCount&&u.size&&(e.setPipeline(a.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),m+=1,w+=this.ringCount*2),{draws:m,triangles:w}}writeView(e,{colorLayer:r=null,limitLayer:s=null}={}){let n=new Float32Array(this.viewScratch),a=new Uint32Array(this.viewScratch),{style:i}=this;n.fill(0),n.set(e,0),n.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),n[18]=i.edgeWidth,n[19]=i.edgeFadePx,n.set([...ws(i.edgeColor),i.edgeOpacity],20),n.set([...ws(i.highlight),1],24),n.set(this.colorRange(),28),n[30]=i.threshold?.value??0,a[31]=this.selected>=0?this.selected:$i,a[32]=i.colorBy?r?3:1:0,a[33]=i.threshold?i.threshold.hide==="above"?2:1:0,a[34]=this.fieldBase(r?null:i.colorBy),a[35]=this.fieldBase(s?null:this.thresholdField()),a[36]=this.values?.vertexBase??0,a[37]=s?1:0,a[38]={off:0,copper:1,all:2}[i.edges],a[39]=this.elementBases?.corners??0,n.set([...ws(i.copperEdgeColor),.95],40),a[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let r of this.buffers)e+=r.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function VE(t){let{corners:e,cornerStart:r,elementCount:s}=t,n=new Uint32Array(s+1);for(let c=0;c<s;c+=1)n[c+1]=n[c]+(r[c+1]-r[c]-2);let a=n[s],i=new Uint32Array(a*3),o=new Uint32Array(a);for(let c=0;c<s;c+=1){let l=r[c],u=r[c+1]-l,f=n[c];if(u===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[p,y,h,d]=e.subarray(l,l+4);i.set([p,y,h],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([p,h,d],f*3),o[f]=(c|3<<29)>>>0}return{start:n,corners:i,owners:o}}function HE(t,e){let{vertices:r,triangles:s,element:n}=t,a=s.length/3,i=new Int32Array(r.length/2),o=new Map;for(let p=0;p<i.length;p+=1){let y=`${r[p*2]},${r[p*2+1]}`,h=o.get(y);h===void 0&&o.set(y,h=o.size),i[p]=h}let c=o.size+1,l=(p,y)=>i[p]<i[y]?i[p]*c+i[y]:i[y]*c+i[p],u=new Map;for(let p=0;p<a;p+=1)for(let y=0;y<3;y+=1){let h=l(s[p*3+(y+1)%3],s[p*3+(y+2)%3]);u.set(h,(u.get(h)||0)+1)}let f=new Uint8Array(a);for(let p=0;p<a;p+=1){let y=n[p];for(let h=0;h<3;h+=1){let d=s[p*3+(h+1)%3],b=s[p*3+(h+2)%3];u.get(l(d,b))===1&&(qE(e,y,r[d*2],r[d*2+1],r[b*2],r[b*2+1])||(f[p]|=1<<h))}}return f}function qE(t,e,r,s,n,a){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,u=t.corners[i+(c+1)%o]*2,[f,p,y,h]=[t.nodes[l],t.nodes[l+1],t.nodes[u],t.nodes[u+1]],d=Math.hypot(y-f,h-p)||1,b=(g,m)=>Math.abs((y-f)*(m-p)-(h-p)*(g-f))/d;if(b(r,s)<=2&&b(n,a)<=2)return!0}return!1}function jg(t){let e=new Map,r=null,s={},n=-1,a=null,i=d=>{let b=e.get(d);return b?.group?[...e].filter(([,g])=>g.group===b.group).map(([g,m])=>({key:g,pack:m})):[{key:d,pack:b}]},o=()=>{let d=t.renderer();return d?(d.meshOverlay??=new Yi(d),d.meshOverlay):null},c=()=>r?a:null,l=d=>{let b=e.get(d);if(!b)return null;let g=Eg(b,d),m=o(),w=b.group?i(d).map(A=>A.key):null,v=d===r||!!(r&&w?.includes(r)),x=v&&m?.pack?Object.fromEntries([...m.slicePlacements()].map(([A,S])=>[A,S.layerId])):null;return{...g,groupMembers:w,shown:v,sliceLayers:x,unmatchedSlices:d===r&&m?m.unmatchedSlices():null}},u=()=>{let d=o(),b=c();if(!d||!b)return[];let g=t.visibleLayers();return d.slices.filter(m=>d.sliceShown(m,g))},f=d=>{let b=o(),g=b?.style.threshold,m=b?.thresholdField();if(!g||!m||!ys(d,m))return null;let w=ys(d,m).values;return v=>Tg(g,w[v])},p=(d,b,g=null)=>{let m=Jl(d,b);return m?{pack:r,...m,...g?{sliceKey:g}:{}}:null},y=d=>{n=Number.isInteger(d)?d:-1,o()?.setSelection(n)},h=d=>{let b=o();if(r=d!=null&&e.has(String(d))?String(d):null,n=-1,a=r?Og(i(r)):null,!b)return r?l(r):null;if(b.setPack(c()),r)try{b.setStyle(s)}catch{s={},b.setStyle({colorBy:null,threshold:null,range:null})}return r?l(r):null};return{async loadMeshPack(d,{key:b=null}={}){let g=await Sg(d instanceof Uint8Array?d:new Uint8Array(d)),m=String(b??(g.header.label||`mesh ${e.size+1}`));e.set(m,g);let w=r&&g.group&&e.get(r)?.group===g.group;return(m===r||w)&&h(r),l(m)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:h,setMeshStyle(d){s={...s,...d||{}};let b=o();return!b||!c()?{...s}:b.setStyle(d||{})},setMeshSelection:y,meshElement(d){let b=c();return b?p(b,Number(d)):null},meshElementAt(d,b){let g=c(),m=o(),w=g&&m?t.worldRay(d,b):null;if(!w||Math.abs(w.direction[2])<1e-12)return null;let v=t.layerOffsets(),x=u().map(S=>({key:S,t:(m.sliceZ(S,v)-w.origin[2])/w.direction[2]})).filter(S=>S.t>0).sort((S,T)=>S.t-T.t),A=f(g);for(let{key:S,t:T}of x){let R=(w.origin[0]+T*w.direction[0])*1e9,_=-(w.origin[1]+T*w.direction[1])*1e9,I=g.edgeRanges.filter(P=>P.sliceKey===S),N=Rg(g,R,_,P=>I.some(F=>P>=F.first&&P<F.first+F.count)&&(!A||A(P)));if(N<0)continue;let B=g.layers.filter(P=>P.sliceKey===S).map(P=>({layer:P,hit:Ng(g,P,N,R,_)})).filter(P=>P.hit).map(({layer:P,hit:F})=>({netKey:P.netKey,piece:F.piece,...P.fields?.length?{fields:Object.fromEntries(P.fields.map(H=>{let $=H.values[N-(P.elementBase||0)];return[H.name,Number.isFinite($)?$:null]}))}:{}}));return{...p(g,N,S),pointMm:[R/1e6,_/1e6],copper:B}}return null},meshWorst({field:d,count:b=20,order:g=null}={}){let m=c();return m?Ag(m,d,{count:b,order:g}):[]},frameMeshElement(d,{context:b=8,spanMm:g=null}={}){let m=c(),w=o(),v=m?Jl(m,Number(d)):null,x=m?m.edgeRanges.filter(F=>Number(d)>=F.first&&Number(d)<F.first+F.count).map(F=>F.sliceKey):[],A=u(),S=x.find(F=>A.includes(F))||x[0]||A[0],T=S?w.sliceZ(S,t.layerOffsets()):null;if(!v||T==null)return!1;let[R,_,I,C]=v.boundsMm,N=(g??Math.max(I-R,C-_)*b)/2,[B,P]=v.centroidMm;return t.frame([(B-N)/1e3,-(P+N)/1e3,T,(B+N)/1e3,-(P-N)/1e3,T]),y(v.index),!0},meshMarkers(){let d=c(),b=o();if(!d||!b)return[];let g=t.layerOffsets(),m=new Set(u());return d.markers.map(w=>{let v=w.sliceKeys.find(A=>m.has(A)),x=v?b.sliceZ(v,g):null;return{...w,client:x==null?null:t.project([w.x*1e-9,-w.y*1e-9,x])}})},meshStats(){let d=t.renderer()?.meshOverlay;return{packs:e.size,shown:r,selection:n,gpuMemoryBytes:d?.gpuMemoryBytes()||0,unmatchedSlices:d?.unmatchedSlices()||[],style:d?.pack?d.style:{...s}}},unloadMeshPack(d){let b=String(d);e.delete(b),b===r&&h(null)}}}var WE=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),XE=30,Gn=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),Ug=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function vs(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let n=0;n<4;n+=1)r[s*4+n]=t[n]*e[s*4]+t[4+n]*e[s*4+1]+t[8+n]*e[s*4+2]+t[12+n]*e[s*4+3];return r}function $E([t,e,r]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,r,1]}function YE([t,e,r]){return[t,0,0,0,0,e,0,0,0,0,r,0,0,0,0,1]}function ed(t,e){return vs(Ug,vs(t,e))}function Dg(t,e){return vs(t,e||WE)}function Ji(t,e){let r=e.minMm,s=e.maxMm.map((n,a)=>Math.max(n-r[a],.2));return vs(Ug,vs(t,vs($E(r),YE(s))))}function zg(t){let e=Number(t?.[2])||0,r=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+r)/2+0,1]}function Gg(t,e,r){return t.restricted?"restricted":!t.assetId||!e?"missing":r==="loaded"?null:r==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":Gn[e.status]?e.status:"unknown"}function td(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function Kg(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&td(e)?"load":"keep"}function Vg(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function JE(t,e){if(!t)return[0,0,0];let r=Number(t.depth)||0,s=t.axis||[0,0,0],n=r*Math.max(0,Math.min(1,Number(e)||0))*XE;return[0,1,2].map(a=>(Number(s[a])||0)*n)}function Hg(t,e,r){let s=JE(e,r);if(!s[0]&&!s[1]&&!s[2])return t;let n=[...t];return n[12]+=s[0],n[13]+=s[1],n[14]+=s[2],n}var Wg=[.96,.62,.04,1],QE=[.22,.74,.97,1],ZE=.45,e2=new Set(["waypoint","branch-point","auto"]),t2=new Set(["bend","clearance"]),Bt=t=>Array.isArray(t)?t:[],Er=t=>Number.isFinite(t),Qi=t=>!!(t&&t.length>=3&&Er(t[0])&&Er(t[1])&&Er(t[2])),Xg=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...Wg];function r2(t){let e=r=>Er(r)?r:0;return Bt(t).filter(r=>r?.radiusMm>0&&Er(r.radiusMm)).map(r=>({id:String(r.id??""),xMm:e(r.xMm),yMm:e(r.yMm),radiusMm:r.radiusMm,color:Xg(r.color),ringMm:e(r.ringMm),layMm:e(r.layMm),phase:e(r.phase),cover:!!r.cover,...typeof r.pattern=="string"?{pattern:r.pattern}:{},...Array.isArray(r.wires)?{wires:r.wires}:{},...Array.isArray(r.trimMm)?{trimMm:r.trimMm.map(e)}:{},...Array.isArray(r.reachMm)?{reachMm:r.reachMm.map(e)}:{},...Array.isArray(r.endsMm)?{endsMm:r.endsMm.map(s=>Qi(s)?s:null)}:{}}))}var s2=.18,qg=.12;function $g(t,e){let{selected:r,lit:s}=e??{},n=`${t.harness}/${t.strand??t.id}`,a=t.selected||!!(r?.has(n)||r?.has(`${t.harness}/${t.id}`)),i=a?QE:t.color||Wg,o=t.preview?ZE:Er(i[3])?i[3]:1;if(a)return[i[0],i[1],i[2],o];let c=l=>Bt(t.wires).some(u=>l.has(`${t.harness}/${u}`));return t.cover&&r?.size&&c(r)?o=qg:s&&!(t.strand?s.has(n):!t.cover&&c(s))&&(o=t.cover?qg:s2),[i[0],i[1],i[2],o]}function Yg(t){let e=[];for(let r of Bt(t)){let s=r?.harness;if(typeof s=="string")for(let n of Bt(r.segments)){let a=n?.samplesMm;if(!Array.isArray(a)||a.length<6||a.length%3!==0||!a.every(Er))continue;let i=Number(n.radiusMm);i>0&&e.push({harness:s,id:String(n.id??e.length),samplesMm:[...a],radiusMm:i,color:Xg(n.color),selected:!!n.selected,preview:!!n.preview,strands:r2(n.strands),nodes:Bt(n.nodes),...Array.isArray(n.leadMm)?{leadMm:n.leadMm.map(o=>Er(o)&&o>0?o:0)}:{},...n.box?.halfMm>0&&Qi(n.box.acrossMm)?{box:{halfMm:Number(n.box.halfMm),acrossMm:n.box.acrossMm}}:{},wires:Bt(n.wires)})}}return e}function Jg(t){let e=[],r=[];for(let s of Bt(t)){let n=s?.harness;if(typeof n=="string"){for(let a of Bt(s.handles))Qi(a?.positionMm)&&e.push({harness:n,id:String(a.id??`${n}:handle:${e.length}`),kind:e2.has(a.kind)?a.kind:"waypoint",positionMm:a.positionMm.slice(0,3).map(Number),selected:!!a.selected});for(let a of Bt(s.flags))!Qi(a?.atMm)||!t2.has(a.kind)||r.push({harness:n,id:String(a.id??`${n}:flag:${r.length}`),kind:a.kind,atMm:a.atMm.slice(0,3).map(Number),label:String(a.label??"")})}}return{handles:e,flags:r}}function Qg(t,e){return JSON.stringify([!!t,Bt(e)])}var n2=(t,e)=>t.length===e.length&&t.every((r,s)=>Math.abs(r-e[s])<1e-4);function a2(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let n=0;n<4;n+=1)r[s*4+n]=[0,1,2,3].reduce((a,i)=>a+t[i*4+n]*e[s*4+i],0);return r}function Zg(t,e){let r=new Map,s=new Map((t?.occurrences??[]).map(n=>[n.path,n.harnessMatrix??n.worldMatrix]));for(let n of e?.occurrences??[]){let a=s.get(n.path);a&&n.worldMatrix&&!n2(a,n.worldMatrix)&&r.set(n.path,a2(n.worldMatrix,Ac(a)))}return r}function em(t,e,r){let[s,n,a]=[e[3*r],e[3*r+1],e[3*r+2]];return[0,1,2].map(i=>t[i]*s+t[4+i]*n+t[8+i]*a+t[12+i]-e[3*r+i])}var i2=t=>t*t*(3-2*t);function o2(t,e,r){let s=t.length/3,n=[0];for(let o=1;o<s;o+=1)n.push(n[o-1]+Math.hypot(...[0,1,2].map(c=>t[3*o+c]-t[3*o-3+c])));let a=n[s-1]||1,i=[...t];for(let o=0;o<s;o+=1){let c=i2(n[o]/a);for(let[l,u]of[[e,1-c],[r,c]])l&&u&&em(l,t,o).forEach((f,p)=>{i[3*o+p]+=u*f})}return i}function tm(t,e){return!e?.size||!Array.isArray(t)?t:t.map(r=>{let s=!1,n=(r.segments??[]).map(a=>{let[i,o]=[0,1].map(l=>e.get(a.ends?.[l])??null);if(!i&&!o)return a;s=!0;let c=(l,u)=>l&&u?u.map((f,p)=>f+em(l,u,0)[p]):u;return{...a,samplesMm:o2(a.samplesMm,i,o),...a.box?{box:{...a.box,acrossMm:c(i,a.box.acrossMm)}}:{},strands:a.strands?.map(l=>l.endsMm?{...l,endsMm:[c(i,l.endsMm[0]),c(o,l.endsMm[1])]}:l)}});return s?{...r,segments:n}:r})}var Zi=class{constructor(e=3){this.atOnce=e,this.waiting=[],this.running=0,this.held=new Set}run(e,r){return new Promise((s,n)=>{this.waiting.push({design:e,task:r,resolve:s,reject:n}),this.next()})}next(){for(;this.running<this.atOnce;){let e=this.waiting.findIndex(({design:s})=>!this.held.has(s));if(e<0)return;let[r]=this.waiting.splice(e,1);this.start(r)}}async start({design:e,task:r,resolve:s,reject:n}){this.running+=1,this.held.add(e);try{await r(),s()}catch(a){n(a)}this.running-=1,this.held.delete(e),this.next()}};var sd=1e5,c2=10,rm=24,l2=16,d2=12,u2=15,f2=10,rd=8,h2=2,p2=t=>t<=0?0:t>=1?1:t*t*(3-2*t),sm=(t,e)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),Kn=t=>t.ringMm>0&&t.layMm>0;function b2(t){let e=[],r=[];for(let d=0;d+2<t.samplesMm.length;d+=3){let b=[t.samplesMm[d],t.samplesMm[d+1],t.samplesMm[d+2]],g=e.length?sm(e[e.length-1],b):0;e.length&&g<1e-6||(r.push(e.length?r[r.length-1]+g:0),e.push(b))}if(e.length<2)return null;let s=r[r.length-1],n=[0,1].map(d=>Math.min(s/4,t.leadMm?.[d]??0)),a=[0,1].map(d=>{let b=d?e[e.length-1]:e[0],g=Math.max(0,...t.strands.map(m=>m.endsMm?.[d]?sm(m.endsMm[d],b):0));return Math.min((s-n[0]-n[1])/3,g?Math.max(u2,1.2*g):f2)}),i=r.map(d=>[d,!0]);for(let d=1;d<=rd;d+=1)i.push([n[0]+a[0]*d/rd,!0],[s-n[1]-a[1]*d/rd,!0]);n.forEach((d,b)=>{d&&i.push([b?s-d:d,!0])});let o=[0,1].map(d=>n[d]||t.strands.some(b=>b.endsMm?.[d])?n[d]+a[d]:0),c=t.strands.filter(Kn).map(d=>d.layMm);if(c.length)for(let d=Math.min(...c)/d2,b=d;b<s;b+=d)i.push([b,!1]);i.sort((d,b)=>d[0]-b[0]||Number(b[1])-Number(d[1]));let l=[],u=[];for(let[d,b]of i){let g=l.length-1;g>=0&&d-l[g]<.001?u[g]||=b:(l.push(d),u.push(b))}let f=0,p=l.map(d=>{for(;f+2<e.length&&r[f+1]<d;)f+=1;let b=(d-r[f])/(r[f+1]-r[f]);return e[f].map((g,m)=>g+(e[f+1][m]-g)*b)}),y=sl(p),h=kp(p);return{points:p,arc:l,coarse:u,length:s,leads:n,fans:a,bare:o,n:h,b:p.map((d,b)=>at(y[b],h[b]))}}function nm(t,e){let r=Kn(t)?(t.phase||0)+2*Math.PI*e/t.layMm:0;return Kn(t)?[t.xMm+t.ringMm*Math.cos(r),t.yMm+t.ringMm*Math.sin(r)]:[t.xMm,t.yMm]}var g2=(t,e,[r,s])=>[0,1,2].map(n=>t.points[e][n]+r*t.n[e][n]+s*t.b[e][n]);function m2(t,e,r){let{points:s,arc:n,coarse:a,length:i,leads:o,fans:c,bare:l,n:u,b:f}=t,p=s.length-1,y=r.map((S,T)=>{if(!S)return null;let R=T?p:0,_=S.map((I,C)=>I-s[R][C]);return[u[R],f[R]].map(I=>_[0]*I[0]+_[1]*I[1]+_[2]*I[2])}),h=[0,1].map(S=>Math.max(e.trimMm?.[S]||0,e.cover?l[S]:0)),[d,b]=[h[0],i-h[1]];e.reachMm?[d,b]=e.reachMm[1]?[Math.max(0,i-e.reachMm[1]),i]:[0,Math.min(i,e.reachMm[0])]:b-d<h2&&([d,b]=[i/4,3*i/4]);let g=Kn(e),m=[],w=(S,T,R,_)=>{let[I,C]=nm(e,S);y.forEach((B,P)=>{let F=B?1-p2(((P?i-S:S)-o[P])/c[P]):0;F&&([I,C]=[I+(B[0]-I)*F,C+(B[1]-C)*F])});let N=(B,P)=>B[T][P]+(B[R][P]-B[T][P])*_;for(let B=0;B<3;B+=1)m.push(N(s,B)+I*N(u,B)+C*N(f,B))},v=S=>{let T=0;for(;T+1<p&&n[T+1]<S;)T+=1;w(S,T,T+1,(S-n[T])/(n[T+1]-n[T]))};d>0&&v(d);let[x,A]=[d>0?d+.001:-1,b<i?b-.001:i+1];for(let S=0;S<=p;S+=1)(g||a[S])&&n[S]>x&&n[S]<A&&w(n[S],S,S,0);return b<i&&v(b),m}var y2=(t,e)=>{let r=t.coarse.filter(Boolean).length;return e.reduce((s,n)=>s+(Kn(n)?t.arc.length:r),0)};function w2(t){let e=new Map;for(let{tube:s,line:n}of t)n&&[0,n.points.length-1].forEach((a,i)=>{let o=s.nodes?.[i];if(o!=null)for(let c of s.strands){if(c.cover||c.endsMm?.[i])continue;let l=`${o} ${c.id}`;e.set(l,[...e.get(l)??[],g2(n,a,nm(c,n.arc[a]))])}});let r=new Map;for(let[s,n]of e)n.length>1&&r.set(s,[0,1,2].map(a=>n.reduce((i,o)=>i+o[a],0)/n.length));return r}function am(t,e=sd){let r=0,s=t.map(i=>{let o=i.strands?.length?b2(i):null,c=o?y2(o,i.strands):0;return!o||r+c>e?{tube:i,line:null}:(r+=c,{tube:i,line:o})}),n=w2(s),a=[];for(let{tube:i,line:o}of s){if(!o){a.push({...i,ring:i.box?l2:rm,cover:!!i.box,strand:null});continue}for(let c of i.strands){let l=c.cover?[null,null]:[0,1].map(f=>c.endsMm?.[f]??n.get(`${i.nodes?.[f]} ${c.id}`)??null),u=m2(o,c,l);u.length<6||a.push({harness:i.harness,id:i.id,strand:c.cover?null:c.id,wires:c.wires??i.wires,samplesMm:u,radiusMm:c.radiusMm,color:c.color,...c.pattern?{pattern:c.pattern}:{},ring:c.cover?rm:c2,cover:!!c.cover,selected:i.selected,preview:i.preview})}}return{tubes:a,used:r}}function im(t,e,r,s,{right:n,up:a}){if(!(s>0))return[...t];let i=e/s,o=-r/s;return t.map((c,l)=>c+n[l]*i+a[l]*o)}function om(t,e,r=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=r}function cm({harness:t,target:e,fromMm:r,startPx:s,basis:n,pxPerMm:a}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...r],pointMm:[...r],startPx:[...s],basis:{right:[...n.right],up:[...n.up]},pxPerMm:a,moved:!1}}function lm(t,e,r=3){if(!t||!t.moved&&!om(t.startPx,e,r))return null;let s=im(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:s},phase:t.moved?"move":"start"}}function dm(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function v2(t,e,r){let s=e[0]-t[0],n=e[1]-t[1],a=s*s+n*n,i=a>0?Math.max(0,Math.min(1,((r[0]-t[0])*s+(r[1]-t[1])*n)/a)):0;return{t:i,distance:Math.hypot(t[0]+i*s-r[0],t[1]+i*n-r[1])}}function um(t,e,r,s,n=5){let a=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),u=l?r([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let p=[c[f*3+3],c[f*3+4],c[f*3+5]],y=r(p);if(u&&y){let{t:h,distance:d}=v2(u,y,e),b=[0,1,2].map(m=>c[f*3+m]+h*(p[m]-c[f*3+m])),g=n+i.radiusMm*s(b);d<=g&&(!a||d<a.distancePx)&&(a={index:o,sample:f,t:h,pointMm:b,distancePx:d})}u=y}}),a}var NN=512*1024*1024;var Nm=230,xd=document,qt,K,nt,co,lo,uo,Mo,So,Lt,so,qn,Mt,Ve,Je,x2,Hn,Wn,ve,cd,kd,xe,Eo,Ao,ot,Ms,Jr,Ot,Jn,Ht,de=t=>xd.querySelector(t),Yr=t=>xd.querySelectorAll(t);function Cm(t=document){xd=t,qt=de("#app"),K=de("#viewport"),nt=de("#schematic-viewport"),co=de("#schematic-dom-layer"),lo=de("#schematic-flow-overlay"),uo=de("#bom-view"),Mo=de("#status")||{set textContent(e){}},So=de("#viewer-kind")||{set textContent(e){}},Lt=de("#selection")||{set textContent(e){}},so=de("#diagnostics")||{set innerHTML(e){}},qn=de("#scene-stats"),Mt=de("#layers"),Ve=de("#search-controls"),Je=de("#view-controls"),ot=de("#stackup-workspace-view"),x2=de("#fallback"),Hn=de("#panel-labels"),Wn=de("#schematic-labels"),ve=de("#axis-gizmo"),cd=de("#nav-gizmo"),kd=new ga(de("#pivot-marker")),xe=de("#selection-card"),Eo=de("#primary-heading"),Ao=de("#primary-description"),Ms=de("#mode-switch"),Jr=de("#system-labels"),Ot=de("#move-gizmo"),Jn=de("#harness-overlay"),Ht=de("#system-help"),qt.classList.add("workspace-pcb")}var k2=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),M2={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},Bm="prism.3d.navigationSensitivity";function S2(){try{let t=globalThis.localStorage?.getItem(Bm);return t==null?Ws:ba(t)}catch{return Ws}}function E2(t){try{globalThis.localStorage?.setItem(Bm,String(t))}catch{}}function Om(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,showVias:!0,realisticColors:!0,appearance:Vl(),hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,boardOverPartial:!1,separation:0,navigationSensitivity:S2(),dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function Cs(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:A2(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,preNet3dLayers:null,preNetCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,stackup:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function A2(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function Pm(){return{key:"",started:0,from:new Map,current:new Map,fit:null}}function Fm(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function Lm(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var M=Om(),E=Cs(),k=null,Oe=Pm(),fe=Fm(),J=Lm(),fo=[],T2=5e3,jm=3e3,Um=1e3;var z,pe,St,L,ye,Qr=new Map,Vt=performance.now(),qe=0,Ss=0,Qn=null,ho=null,po=null,nd=!1,Ze=!1,ld=null,Nr=()=>!0,Es=null,xs=null,Ar=null,Ts="",Is="";function Tr(){Es=null,Ts="",Is=""}function To(){return!Es&&K&&(Es=K.getBoundingClientRect()),Es}function I2(t){if(xs?.disconnect(),Ar?.disconnect(),xs=null,Ar=null,Es=null,Ts="",Is="",!K)return;typeof ResizeObserver=="function"&&(xs=new ResizeObserver(()=>Tr()),xs.observe(K)),window.addEventListener("resize",Tr,{passive:!0}),window.addEventListener("scroll",Tr,{passive:!0,capture:!0});let e=K.closest?.("[aria-hidden]");e&&typeof MutationObserver=="function"&&(Ar=new MutationObserver(()=>{t===qe&&Nr()&&(Tr(),Pt(t))}),Ar.observe(e,{attributes:!0,attributeFilter:["aria-hidden","class","style"]}))}var Xn=!0;function Dm(t){let e=new Map((t.components||[]).map(s=>[s.uid,s])),r={};for(let s of t.terminals||[]){let n=s.net_uid;if(!n)continue;let a=e.get(s.component_uid)||{},i={designator:s.designator||a.designator||"",pin:s.pin||"",value:a.value||"",pcb_pad_id:s.pcb_pad_id||"",pcb_pad_source_uid:s.pcb_pad_source_uid||""};r[n]||(r[n]={terminals:[]});let o=r[n].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return r}function _2(t,e=E){if(!t||!e.scene?.features)return 0;let r=t.pcb_pad_source_uid||"";if(!r&&t.pcb_pad_id&&(r=(e.topology?.physical_objects||[]).find(n=>n.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!r)return 0;for(let[s,n]of e.scene.features.entries())if(n.sourceUid===r&&n.kind==="pad")return s;return 0}function Md(t,e=E){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(r=>r.designator===t)}function eo(t,e){for(let r of Object.keys(t))delete t[r];Object.assign(t,e)}function zm(){if(Ss&&(cancelAnimationFrame(Ss),Ss=0),xs?.disconnect(),Ar?.disconnect(),xs=null,Ar=null,Es=null,Ts="",Is="",window.removeEventListener("resize",Tr),window.removeEventListener("scroll",Tr,!0),window.removeEventListener("keydown",y0),k){for(let t of k.boards.values())t.abort?.abort(),$n(t);k.scene.dispose(),k=null,E.renderer=null}$n(),Qf(),E.renderer?.dispose?.(),E.renderer=null,z=null,pe?.dispose?.(),pe=null,St=null,Qn=null,Nr=()=>!0,Xn=!0}function Gm(){return qe+=1,zm(),eo(M,Om()),E=Cs(),eo(Oe,Pm()),eo(fe,Fm()),eo(J,Lm()),fo=[],ft=null,Rr=!1,As=!1,gd=NaN,md=NaN,yd="",Ft=null,je.at=0,je.movedAt=0,je.interactive=!1,je.key="",L=null,ye=null,Qr=new Map,Vt=performance.now(),qe}function Km(t){t===qe&&(qe+=1,zm())}function Pt(t){t!==qe||Ss||(Ss=requestAnimationFrame(e=>{Ss=0,WA(e,t)}))}function Pe(t){return t===qe}async function Vm(t={}){let e=Gm(),r={};if(E.topology=t.topology||window.__TOPOLOGY__||{},E.topology&&!E.topology.net_details&&(E.topology.net_details=Dm(E.topology)),E.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},E.viewerReadiness=t.readiness||E.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},Qn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,po=typeof t.onContextMenu=="function"?t.onContextMenu:null,ho=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,Nr=typeof t.isActive=="function"?t.isActive:()=>!0,Xn=t.workspaceScope!=="3d",E.assetCache=t.assetCache||null,M.gpuBudgetBytes=Mi,Cm(t.root||document),!qt||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");return await _A(e,r,t.onPerformanceEvent),{performance:r,...xy(e),cameraState(){return L?{focus:[...L.targetFocus],azimuth:L.targetAzimuth,polar:L.targetPolar,distance:L.targetDistance,orthoScale:L.targetOrthoScale}:null},setCameraState(s){if(!L||!s||!Array.isArray(s.focus)||s.focus.length!==3)return!1;let n=[...s.focus,s.azimuth,s.polar,s.distance,s.orthoScale].map(Number);return n.every(Number.isFinite)?([L.targetFocus,L.targetAzimuth,L.targetPolar,L.targetDistance,L.targetOrthoScale]=[n.slice(0,3),...n.slice(3)],L.snap(),E.renderer?.invalidate?.(),!0):!1},...jg({renderer:()=>Pe(e)?E.renderer:null,visibleLayers:()=>M.mode==="3d"?E.visible3dLayers:null,layerOffsets:()=>ao(),worldRay:id,frame:s=>L?.frame(s),project:s=>_r(s,ut)}),selectOccurrence:IA,setHighlightedNetIds(s){E.highlightedNetIds=s,E.renderer?.setEmphasizedNetIds(s)},resize(){E.renderer?.resize(),z?.resize(),M.workspace==="pcb"&&M.mode==="layer"&&Fd()},setWorkspace(s){let n=s==="stackup"?"stackup":"pcb";M.workspace!==n&&h0(n)},setHiddenComponents:d0,getComponentReferences(){return[...E.scene.componentFeatures.keys()]},async loadAnalyticPack(s,n={}){if(!E.renderer)return null;let a=performance.now();$n();let i=Math.round(performance.now()-a),o=++E.analyticGeneration,c=await ql({renderer:E.renderer,layers:E.scene.layers,colorFor:u=>{let f=mo(u,E);return f.length>=4?f.slice(0,4):[...f,1]},bytes:s,wasm:n.wasm,toleranceNm:n.toleranceNm,nets:E.scene.manifest?.nets,features:E.scene.manifest?.objectFeatures,boardZOffsetMm:E.scene.manifest?.boardZOffsetMm});if(o!==E.analyticGeneration||!E.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return E.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),E.analytic=c,jd(E),E.analytic.timings={release:i,...E.analytic.timings},fm()},setAnalyticOverlay(s){if(!E.analytic)return null;let n=hg(E.analytic,s);return E.reliefOptions&&hm(!1),n},setAnalyticRelief(s){return E.reliefOptions=s||null,hm(!0)},setAnalyticVectors(s){return E.analytic?Xl(E.analytic,s):null},setAnalyticStyle(s){return E.analytic?gg(E.analytic,s):null},analyticColormaps(){return{colormaps:gl,defaults:Kr}},setClickSelect(s){M.clickSelect=s!==!1},analyticProbe(s,n){if(!E.analytic?.overlay||E.analytic.overlay.kind==="operation_values")return null;let a=id(s,n);if(!a)return null;let i=M.mode==="3d"?E.visible3dLayers:null,o=Hi(E.analytic,a,ao(),null,i,1);if(!o)return null;let{quantity:c,units:l}=E.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Am(o.world)}},async analyticAt(s,n){if(!E.analytic)return null;let a=await g0(s,n);if(a?.kind!=="analytic")return null;let i=id(s,n);if(!i||E.analytic.overlay?.kind==="operation_values")return $l(E.analytic,a.operationIndex);let o=ao(),c=mg(E.analytic.pack.header,a.operationIndex),l=c&&Hi(E.analytic,i,o,c)||Hi(E.analytic,i,o),u=await $l(E.analytic,a.operationIndex,l);return l?{...u,marker:Am(l.world)}:u},analyticStats:fm,unloadAnalyticPack(){E.analyticGeneration+=1,$n()},setLodOverride(s){E.renderer?.setLodOverride(s)},projectComponent(s){return m0(E,s,n=>_r(n,ut))},projectPoint(s){return _r(s,ut)},setViewMode:Zy,renderInset:QA,insetReady:Vy,releaseInset(s){yo.release(s)},insetBoard:()=>({scene:E.scene,topology:E.topology}),onSceneChange(s){return wo.add(s),()=>wo.delete(s)},insetStats(){return{...no,views:yo.size,targets:[Me.width,Me.height]}},insetSettings(s){return Object.assign(Mm,s||{}),{...Mm}},gpuIdle(){return E.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){TA(),Km(e)}}}function fm(){let t=E.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function hm(t){let e=E.renderer;if(!e)return null;let r=E.reliefOptions,s=E.analytic?.overlay;if(!r||!s||s.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&L.frame(Wt()),e.invalidate?.(),null}let n=pg(E.analytic).sort((i,o)=>o.cells-i.cells),a=n.find(i=>i.key===r.sliceKey)||n[0];return a?(e.relief??=new Wi(E.analytic.analytic),e.relief.build(a.slice,{range:s.range,netId:bg(E.scene.manifest?.nets,s.net),heightShare:r.heightShare}),t&&L.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:a.key,slices:n.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function Hm(t,e=E){return k?.boards.get(e.key)===e?(await R2(t,e)).slice():qm(t,e)}function R2(t,e){let r=k.downloads.get(t);return r||(r=qm(t,e),k.downloads.set(t,r),r.then(()=>k?.downloads.delete(t),()=>k?.downloads.delete(t))),r}async function qm(t,e){let r=fd(e);if(r)return new Uint8Array(await r(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return new Uint8Array(await s.arrayBuffer())}async function N2(t,e,r){let s=k&&Fe().find(A=>A!==t&&A.bundleUrl===t.bundleUrl&&A.analytic);if(s){let{pack:A,stackup:S}=s.analytic;return t.analyticSource={bytes:null,pack:A.again(),stackup:S,pool:null,globalPool:Cn.shared(),packKey:t.semanticGeometry?.cache_key||"",ensureBytes:null,cachedClip:s.analytic.clipMask||null,attaching:!1,copyOf:s.analytic},t.stackup=S,t.scene.manifest=oa(A.header,S),!0}let n=t.semanticGeometry.assets||{};if(!n.analytic_pack)throw new Error("The analytic bundle names no pack");let a=t.semanticGeometry.cache_key||"",i=t.assetCache&&a?{cacheKey:a,wasmKey:Tn(),toleranceNm:hs}:null,o=n.stackup?Iy(n.stackup,t).catch(()=>null):Promise.resolve(null),c=Ii(),l=a||n.analytic_pack,u=Cn.shared(),f=null,p=()=>(f||(Nn(c),f=Hm(n.analytic_pack,t).then(A=>(t.loadedBytes+=A.byteLength,A))),f),y=performance.now(),h=i?await kr(t.assetCache,i,[In,Hr]):new Map,d=h.get(In)||null,b=h.get(Hr)||null;if((d&&i?await Sb(t.assetCache,i)||await Ab(t.assetCache,i):!1)&&d){let A=await o;if(r.analytic_pack_fetch_ms=0,r.analytic_pack_bytes=0,r.analytic_lowering_cached=!0,r.analytic_pack_from_cache=!0,r.analytic_pack_open_ms=performance.now()-y,r.analytic_pack_hosted=!0,!Pe(e))return!1;let S=Bb(d,async()=>{let T=await p();if(u){let R=await u.header(l,T,c);if(R)return Il(u,l,T,R,c)}return Vr(T)});return t.analyticSource={bytes:null,pack:Ci(S),stackup:A,pool:null,globalPool:u,packKey:l,ensureBytes:p,cachedClip:b,attaching:!1,copyOf:null},t.stackup=A,t.scene.manifest=oa(S.header,A),!0}let[m,w]=await Promise.all([p(),o]);if(r.analytic_pack_fetch_ms=performance.now()-y,r.analytic_pack_bytes=m.byteLength,!Pe(e))return!1;r.analytic_lowering_cached=!1,y=performance.now();let v=u?await u.header(l,m,c):null,x=v?Il(u,l,m,v,c):await Vr(m);return r.analytic_pack_from_cache=!1,r.analytic_pack_open_ms=performance.now()-y,r.analytic_pack_hosted=!!x.hosted,Pe(e)?(t.analyticSource={bytes:m,pack:Ci(x),stackup:w,pool:null,globalPool:u,packKey:l,ensureBytes:p,cachedClip:b,attaching:!1,copyOf:null},t.stackup=w,t.scene.manifest=oa(x.header,w),!0):(x.free(),!1)}async function Wm(t,e,r){let s=e.analyticSource,n=++e.analyticGeneration;e.renderer.stackupLooks=Kl(e.stackup,M.appearance);let a=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:u=>{let f=mo(u,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:s.bytes,pack:s.pack,nets:e.scene.nets,cache:e.assetCache&&a?{store:e.assetCache,cacheKey:a}:null,pool:s.pool,globalPool:s.globalPool,packKey:s.packKey,ensureBytes:s.ensureBytes,cachedClip:s.cachedClip,copyOf:s.copyOf},o=performance.now(),c;s.attaching=!0;try{c=await ql(i)}catch(u){throw s.attaching=!1,Xm(e,s),u}s.attaching=!1;let l=s.pool;if(l&&c.pack.hosted){let u=()=>l.release();c.cacheWrites.then(u,u)}else l?.close();return s.pool=null,e.analyticSource===s&&(e.analyticSource=null),n!==e.analyticGeneration||!Pe(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),c.stackup=s.stackup,e.analytic=c,jd(e),c.analytic.onInnerSlices=()=>uT(e),M.isolateNet&&Cr(),r.analytic_board_ms=performance.now()-o,r.analytic_board=c.timings,Ks(e.scene.manifest.bbox))}function Xm(t=E,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function $n(t=E){Xm(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var C2="prism.system_scene.a0",pm="model-proxy",B2=[.42,.45,.5,1],O2=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function Fe(){return k?[...k.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function $m(t={}){let e=Gm();if(Qn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,po=typeof t.onContextMenu=="function"?t.onContextMenu:null,ho=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,Nr=typeof t.isActive=="function"?t.isActive:()=>!0,Xn=!1,M.gpuBudgetBytes=Mi,Cm(t.root||document),!qt||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let r=await di.create(K);return Pe(e)?(Sr.prewarm(r.host),k={scene:r,loadBundle:t.loadBundle,loads:new Zi,componentDecodes:new Map,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,onModelError:typeof t.onModelError=="function"?t.onModelError:null,baseDescriptor:null,descriptor:null,move:iA(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnesses:new Map,harnessSignature:"",harnessMoved:"",harnessEmphasis:null,harnessDrag:null,harnessClicked:!1,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,preNetHiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},E=Cs({key:""}),L=new qs([-.1,-.1,-.01,.1,.1,.01]),L.setNavigationSensitivity(M.navigationSensitivity),Ld(),f0(),o0(),w0(),MA(),I2(e),Mo.textContent="System scene",Pt(e),{...xy(e),focusPlacement:K2,selectBoardContext:dd,setEmphasisSets:Z2,setSystemScene:P2,frameNetEmphasis:eA,frameAll:tA,setMoveAllowed:oA,setMoveMode:go,setMoveSpace:cy,setRouteMode:wA,setHarnessEmphasis:yA,previewPose:cA,cancelMove:Rd,getMoveState:()=>k?oy():null,setAssemblyExplode:Y2,setMoveSnap:J2,pickSurfaceAt:IT,setLabelsVisible:mA,setHelpVisible:uy,isHelpVisible:()=>!!(Ht&&!Ht.hidden),frameBoard:rA,frameParts:sA,resize(){Tr(),k?.scene.resize(),Nr()&&Pt(e)},wake(){Tr(),Pt(e)},setLodOverride(s){for(let n of Fe())n.renderer.setLodOverride(s)},viewAxis(s,n=!1){!k||!["x","y","z"].includes(s)||(L.setAxis(s,!!n),k.bounds&&L.frame(k.bounds))},projectPoint(s,n){return ym(s,n)},projectComponent(s,n){let a=k?.placements.get(String(n));return a?.board?m0(a.board,s,i=>ym(i,n)):null},dispose(){Km(e)}}):(r.dispose(),null)}function P2(t){if(!k)return;if(t?.schema!==C2)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);k.baseDescriptor=t,k.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],k.showHarnesses=t.showHarnesses!==!1;let e=k.move.target?(t.occurrences||[]).find(s=>s.path===k.move.target):null;e?!k.move.drag&&ay(k.move.preview,e.pose)&&(k.move.preview=null):(k.move.drag=null,k.move.preview=null,k.move.target=null),k.descriptor=iy();let r=new Set;for(let s of t.assets||[]){r.add(s.assetId);let n=k.boards.get(s.assetId),a=Kg(n,s);if(a!=="create"){n.asset=s,a==="load"&&gm(n,qe);continue}n&&bm(s.assetId);let i=Cs({key:s.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:s,bundleUrl:s.bundleUrl,loadState:"waiting",abort:null}),k.boards.set(s.assetId,i),td(s)&&gm(i,qe)}for(let s of[...k.boards.keys()])r.has(s)||bm(s);_s(),fy(),k.move.enabled&&(ea({quiet:!0}),jt("sync"))}function bm(t){let e=k.boards.get(t);e?.abort?.abort(),k.boards.delete(t),k.scene.removeAsset(t),e&&($n(e),e.renderer=null),E===e&&Sd()}async function gm(t,e){t.loadState="loading",t.abort=new AbortController,await k.loads.run(t.bundleUrl,()=>F2(t,e))}async function F2(t,e){let r=()=>Pe(e)&&k?.boards.get(t.key)===t&&!t.abort.signal.aborted;if(!(!r()||t.loadState!=="loading"))try{let s=await k.loadBundle(t.bundleUrl,t.abort.signal);if(!r())return;t.topology=s.topology||{},t.topology.net_details||(t.topology.net_details=Dm(t.topology)),t.semanticGeometry=s.semanticGeometry||{},t.viewerReadiness=s.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=s.assetCache||null;let n={};if(!await Ty(t,e,n)||!r())return;t.renderer=k.scene.asset(t.key),t.renderer.setBarrels(Fc(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(M.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(M.showPlaceholders),Ls(t);let a=await Wm(e,t,n);if(!r())return;t.scene.runtimeBounds=a||Ks(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=zg(t.scene.runtimeBounds),t.loadState="loaded",t.performance=n,_s(),Bo(e,t).catch(i=>console.warn("Failed to load components",i));return}catch(s){if(!r())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,s),t.loadState="failed",t.error=s?.message||String(s),k.scene.removeAsset(t.key),t.renderer=null,E===t&&Sd(),_s();return}}function _s({relabel:t=!0,poseOnly:e=!1}={}){let r=k?.descriptor;if(!r)return;let s=Io(),n=new Map((r.assets||[]).map(f=>[f.assetId,f])),a=new Map,i=[],o=new Map((r.occurrences||[]).map(f=>[f.path,f])),c=new Map,l=(f,p=new Set)=>{let y=c.get(f.path);if(y)return y;let h,d=f.parent!=null?o.get(f.parent):null;return d&&d!==f&&!p.has(d.path)?h=Dg(l(d,new Set(p).add(f.path)),f.localMatrix):h=Hg(f.worldMatrix,f.explode,k.explode),c.set(f.path,h),h};for(let f of Vg(r)){let p=l(f);if(f.kind==="entry"&&!f.restricted){if(!f.boundsMm)continue;let A=Ji(p,f.boundsMm),S=f.group?null:"loading",T=S?`stand-in:${S}`:null;T&&(k.scene.standIn(T,Gn[S].color),a.has(T)||a.set(T,[]),a.get(T).push({matrix:A,key:f.path,hiddenLayers:[],explode:null})),i.push({occurrence:f,world:p,rendererId:T,board:null,matrix:A,worldBounds:zt(A,[0,0,0,1,1,1]),standIn:S,child:!1,parent:null,group:!!f.group});continue}let y=f.kind!=="board"&&!f.restricted?L2(f,p):null;if(y){a.has(y.rendererId)||a.set(y.rendererId,[]),a.get(y.rendererId).push({matrix:y.matrix,key:f.path,hiddenLayers:[],explode:null}),i.push({occurrence:f,world:p,rendererId:y.rendererId,board:null,matrix:y.matrix,worldBounds:y.worldBounds,standIn:null,model:!0,child:f.parent!=null,parent:f.parent??null,primitives:y.primitives});continue}if(f.kind==="body"||f.kind==="part")continue;let h=f.assetId?n.get(f.assetId):null,d=f.assetId?k.boards.get(f.assetId):null,b=Gg(f,h,d?.loadState),g,m,w,v=h?.bundleToBoard??d?.bundleToBoard;if(!b&&d?.renderer&&v)g=d.key,m=ed(p,v),w=zt(m,d.scene.runtimeBounds);else{if(!f.boundsMm)continue;let A=b||"loading";g=`stand-in:${A}`,k.scene.standIn(g,Gn[A].color),m=Ji(p,f.boundsMm),w=zt(m,[0,0,0,1,1,1])}a.has(g)||a.set(g,[]);let x=b?[]:[...k.hiddenLayers.get(f.path)||[]];a.get(g).push({matrix:m,key:f.path,hiddenLayers:x,explode:b?null:Ad(d,k.separation.get(f.path)||0)}),i.push({occurrence:f,world:p,rendererId:g,board:b?null:d,matrix:m,worldBounds:w,standIn:b,child:f.parent!=null,parent:f.parent??null})}for(let f of k.scene.assets.keys())a.has(f)||a.set(f,[]);k.scene.setOccurrences(a),k.groups=a;let u=k.placements;if(k.placed=i,k.placements=new Map(i.map(f=>[f.occurrence.path,f])),k.standInKey&&!k.placements.has(k.standInKey)&&(k.standInKey=null),k.bodyKey&&!k.placements.has(k.bodyKey)&&(k.bodyKey=null),t||!u)SA();else for(let f of i)f.label=u.get(f.occurrence.path)?.label;if(k.bounds=ss(i.map(f=>f.worldBounds)),k.bounds&&(L.sceneRadius=Jt(k.bounds),k.framed||(L.frame(k.bounds),k.snapped||L.snap(),k.snapped=!0,i.some(f=>f.standIn==="loading")||(k.framed=!0))),e){Ts="",Is="";return}for(let f of Fe())Ro(f);s!=null&&(k.placements.get(s)?.board===E?M.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(s):Sd()),ny(),mt()}function L2(t,e){let r=t.model;if(!r?.glbKey)return null;let s=Yt(e,r.matrixMm||ut),n=sh(r,location.href),a=k.models.get(n.key);if(a||j2(n),a?.state==="ready"){let i=ed(s,O2);return{rendererId:`model:${n.key}`,matrix:i,primitives:a.primitives,worldBounds:zt(i,a.bounds)}}if(r.boundsMm){k.scene.standIn(pm,B2);let i=Ji(s,r.boundsMm);return{rendererId:pm,matrix:i,primitives:null,worldBounds:zt(i,[0,0,0,1,1,1])}}return null}async function j2({key:t,url:e}){k.models.set(t,{state:"loading"});let r=qe;try{let s=await fetch(e,{cache:"force-cache"});if(!s.ok)throw new Error(`Failed to load ${e}: ${s.status}`);let n=new Uint8Array(await s.arrayBuffer()),a=await rh(n);if(!Pe(r)||!k)return;if(!a.primitives.length)throw new Error("no primitives");let i=k.scene.asset(`model:${t}`);i.model=!0,i.setLodOverride(Da);let o=a.bounds||[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let c of a.primitives)i.addPrimitive(c,{kind:"component",layerId:0,material:c.material,color:c.material.baseColor});i.setBoardBounds(o),k.models.set(t,{state:"ready",bounds:o,primitives:a.primitives})}catch(s){if(!Pe(r)||!k)return;console.warn("[prism-semantic-viewer] model failed",t,s),k.models.set(t,{state:"failed"}),k.onModelError?.(s)}k?.descriptor&&_s()}function Io(){return!k||!E.renderer||!Ym()?null:E.renderer.occurrenceKeys[M.selectedOccurrence]??null}function mm(){return k?k.bodyKey??k.standInKey??Io():null}function Ym(){return!!(M.selectedFeatureId||M.activeNetId||k?.boardSelected)}function Jm(t){if(E===t){k.standInKey=null,k.bodyKey=null;return}let e=Ze;Ze=!0;try{et()}finally{Ze=e}k.standInKey=null,k.bodyKey=null,E=t,He()}function Sd(){et(),E=Cs({key:""}),He()}function U2(t,e){let r=performance.now(),s=Math.max(0,t-Vt),n=Math.min(.05,(t-Vt)/1e3);if(Vt=t,!L)return;if(!Nr()){Ar||Pt(e);return}k.move.stale&&Zn(),L.update(n),k.scene.resize(),ye={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:L.matrix(K.width,K.height,!1),lod:Ny(K.height/Math.min(devicePixelRatio||1,2),!1)};let a=Os(),i=bo(),o=Fe().filter(u=>u.renderer?.occurrenceCount).length>1?XA:void 0,c=Ky(t,i?H2():""),l=new Map;for(let u of Fe()){let f=_o(u);Gy(i?f:null,u);let p=u.analytic?sy(u):0,y=u.analytic?X2(u,p):ry(u);u.scene.copperRealism!==Rs(u)&&Ls(u),u.renderer.setInnerCopperMode(_y(!Et(u)||ud(u)||i&&f.size>0,f.size>0)),u.renderer.dimCopper=a;let h=u===E;l.set(u.renderer,{activeNetId:h?M.activeNetId:0,selectedFeatureId:h?M.selectedFeatureId:0,time:t/1e3,layerOffsets:y,visibleLayers:u.visible3dLayers,showBoard:Et(u)&&!i,showComponents:M.showComponents,xray:i,quiet:i&&!f.size,haze:o,xrayParts:i?u.xrayParts:null,highlight:i&&f.size>0,pingAge:c,showPaste:p===0,componentOpacity:i?Pd:_e(1-p/.1,0,1),boardOpacity:i?zy:a?.34:1-p*.72,isolateNet:M.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:u.visibleTileIds})}k.inputs=l,k.scene.setSelectedOccurrence(E.renderer&&Ym()?E.renderer.occurrenceBase+M.selectedOccurrence:-1),AA(t,l,a,i?c:null)&&(k.scene.render(ye,u=>l.get(u)||Zm(u,t),{interactive:Ce.interactive}),k.scene.host?.prewarmInteractive?.(),ks(),EA()),kA(),dA(),u0(t),UA(t),wd(s,performance.now()-r),vd(t),Pt(e)}function Qm(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function D2(t){let e=bo();return{...Qm(t),showBoard:!1,showComponents:!0,...e?{xray:e,componentOpacity:Pd}:{}}}function Zm(t,e){return t.model?D2(e):Qm(e)}function z2(t,e){let r=performance.now();return k.scene.pick(ye,t,e,s=>k.inputs.get(s)||Zm(s,r))}function G2(t){let e=t.occurrenceKey!=null?k.placements.get(t.occurrenceKey):null;if(!e)return et();let r=e.parent!=null?e.occurrence.path:null,n=e.board&&t.featureId&&!k.move.enabled?e:Ed(t.occurrenceKey);if(!n)return et();if(n.standIn)return ey(n);if(!n.board){ty(n),dd(r);return}let a=n.board;if(M.isolateNet&&!V2(a,n.occurrence.path,t.featureId))return et();Jm(a),M.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(n.occurrence.path),t.featureId&&!k.move.enabled?Zr(t.featureId,!0):dd(r)}function Ed(t){let e=t!=null?k?.placements.get(String(t))??null:null,r=new Set;for(;e?.parent&&!r.has(e.parent);)r.add(e.parent),e=k.placements.get(e.parent)??null;return e??null}function K2(t){let e=Ed(t);return e?e.standIn?(ey(e),"stand-in"):e.board?(Jm(e.board),M.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(ty(e),"board"):null}function ey(t){let e=Ze;Ze=!0;try{et()}finally{Ze=e}k.standInKey=t.occurrence.path,k.bodyKey=null,k.move.enabled&&ea(),Ze||Qn?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function ty(t){if(!k)return;let e=Ze;Ze=!0;try{et()}finally{Ze=e}E=Cs({key:""}),He(),k.standInKey=null,k.bodyKey=t.occurrence.path,k.move.enabled&&ea()}function dd(t=null){let e=k?.bodyKey!=null?k.placements.get(k.bodyKey)??null:null,r=M.selectedOccurrence,s=Ze;Ze=!0;try{et()}finally{Ze=s}M.selectedOccurrence=r,k&&(k.bodyKey=e&&!e.standIn?e.occurrence.path:null,k.boardSelected=!e),Co({kind:"board",sourceContext:"3D"},t)}function V2(t,e,r){let s=Number(t.scene.features.get(Number(r))?.netId)||0;if(!s)return!1;let n=t.renderer.occurrenceKeys.indexOf(e);return n<0?!1:t.renderer.occurrenceEmphasis?.[n]?.has(s)?!0:t===E&&n===M.selectedOccurrence&&s===Number(M.activeNetId)}function ym(t,e){let r=k?.placements.get(String(e));return r?_r(t,r.matrix):null}function _o(t=E){if(!k)return Yn();let e=new Set(t===E?Yn():[]);for(let r of t.renderer?.occurrenceEmphasis||[])if(r)for(let s of r.keys())e.add(Number(s));return e}function bo(){return!!k&&Fe().some(t=>t.analytic&&t.renderer?.stencil&&_o(t).size>0)}function H2(){return Fe().map(t=>`${t.key}:${[..._o(t)].sort((e,r)=>e-r).join(",")}`).join("|")}function Ro(t){let e=k.groups.get(t.key)||[],r=new Set;for(let s of t.scene.copperLayers){let n=Number(s.id);e.some(a=>!k.hiddenLayers.get(a.key)?.has(n))&&r.add(n)}if(M.isolateNet){let s=new Set;for(let n of _o(t))for(let a of Fo(n,t))s.add(a);t.visible3dLayers=s.size?new Set([...r].filter(n=>s.has(n))):r}else t.visible3dLayers=r}function No(t,e){let r=t??(k.groups.get(E.key)||[]).map(s=>s.key);for(let s of r){let n=new Set(k.hiddenLayers.get(String(s))||[]);e(n,k.placements.get(String(s))?.board),k.hiddenLayers.set(String(s),n)}for(let s of Fe()){let n=k.groups.get(s.key)||[];for(let a of n)a.hiddenLayers=[...k.hiddenLayers.get(a.key)||[]];s.renderer.setOccurrenceHiddenLayers(n.map(a=>a.hiddenLayers)),Ro(s)}He(),mt()}function q2(){let t=Io();if(t==null||!M.activeNetId)return;let e=Fo(M.activeNetId,E);E.netLayersFor=e.size?null:M.activeNetId,e.size&&(k.preNetHiddenLayers.has(t)||k.preNetHiddenLayers.set(t,new Set(k.hiddenLayers.get(t)||[])),No([t],r=>{r.clear();for(let s of E.scene.copperLayers)e.has(Number(s.id))||r.add(Number(s.id))}))}function W2(){let t=new Map(k.preNetHiddenLayers);k.preNetHiddenLayers.clear();for(let[e,r]of t)No([e],s=>{s.clear();for(let n of r)s.add(n)})}function ry(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),r=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((s,n)=>{e[Number(s.id)]=r-n}),t.scene.layerSteps=e,e}function sy(t){let e=(k.groups.get(t.key)||[])[0]?.key;return e==null?0:k.separation.get(e)||0}function X2(t,e){let r=Ad(t,e)[0],s=`${r}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===s)return t.scene.analyticOffsets;let n=ry(t);for(let a=0;a<n.length;a+=1)t.scene.analyticOffsets[a]=n[a]*r;return t.scene.analyticOffsetSignature=s,t.scene.analyticOffsets}function Ad(t,e){let r=t?.scene.runtimeBounds,s=r?Math.hypot((r[3]-r[0])*1e3,(r[4]-r[1])*1e3):0;return[e*e*_e(s*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function ud(t){return(k.groups.get(t.key)||[]).some(e=>(k.separation.get(e.key)||0)>.001)}function $2(t,e){let r=e!=null?[String(e)]:(k.groups.get(E.key)||[]).map(s=>s.key);for(let s of r)k.separation.set(s,t);for(let s of Fe()){let n=k.groups.get(s.key)||[];s.renderer.setOccurrenceExplode(n.map(a=>Ad(s,k.separation.get(a.key)||0)))}mt()}function Y2(t){if(!k)return;let e=_e(Number(t)||0,0,1);e!==k.explode&&(k.explode=e,_s({relabel:!1}))}function J2(t){k&&(k.move.snap=La(t,k.move.snap))}function Q2(){return k.placed.map(t=>{let e=k.hiddenLayers.get(t.occurrence.path)||new Set,r=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:k.separation.get(t.occurrence.path)||0,layers:r?r.scene.copperLayers.map(s=>({id:Number(s.id),name:String(s.name),color:jo(Oo(s,r)),visible:!e.has(Number(s.id))})):[]}})}function Z2(t){return k?(k.emphasisSets=t,ny()):null}function ny(){if(!k)return[];let t=new Map;for(let[a,i]of k.groups)t.set(a,i.map(()=>null));let e=new Map;for(let a of k.groups.values())a.forEach((i,o)=>e.set(i.key,o));k.emphasisBounds=new Map;let r=k.emphasisSets.map(a=>{let i={key:a.key,color:a.color,lit:0,unresolved:[]},o=[];k.emphasisBounds.set(a.key,o);for(let c of a.members){let l=k.placements.get(c.occurrence),u=l?.board;if(!u){let b=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:b});continue}let f=Fr(u.scene.nets,c.net),p=Number(f?.id)||0;if(!p){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let y=t.get(u.key),h=e.get(c.occurrence);if(!y||h==null)continue;y[h]=y[h]||new Map,y[h].has(p)||y[h].set(p,a.mark),i.lit+=1;let d=rs(f.boundsMm);d&&o.push({occurrence:c.occurrence,box:zt(l.matrix,d)})}return i}),s=k.emphasisSets.length>0;for(let a of Fe())a.renderer.setOccurrenceEmphasis(s&&t.get(a.key)||null,{dimCopper:s});if(M.isolateNet)for(let a of Fe())Ro(a);let n=JSON.stringify(r)!==JSON.stringify(k.emphasisReport);return k.emphasisReport=r,n&&k.onEmphasis?.(r),r}function eA(t=null,e=null){let r=[];for(let[n,a]of k?.emphasisBounds||[])if(!(t!=null&&n!==String(t)))for(let i of a)(e==null||i.occurrence===e)&&r.push(i.box);let s=ss(r);return s?(L.frame(s),!0):!1}function tA(){k?.bounds&&L.frame(k.bounds)}function rA(t){let e=k?.placements.get(String(t));return e&&L.frame(e.worldBounds),!!e}function sA(t){let e=[];for(let s of Array.isArray(t)?t:[]){let n=k?.placements.get(String(s?.occurrence));if(n&&!s?.reference){n.worldBounds&&e.push(n.worldBounds);continue}let a=n?.board?.scene.componentFeatures.get(String(s?.reference)),i=a?n.board.scene.features.get(Number(a.featureId))?.bounds:null;i&&e.push(zt(n.matrix,i))}let r=ss(e);return r?(L.frame(r),!0):!1}var Td=.001,nA=90,wm=["#e5484d","#30a46c","#3e63dd"],ad=["X","Y","Z"],aA="http://www.w3.org/2000/svg";function ay(t,e){if(!t||!e)return!1;let r=wr(t),s=wr(e),n=[...r.translationMm,...r.rotation],a=[...s.translationMm,...s.rotation];return n.every((i,o)=>Math.abs(i-a[o])<1e-6)}function iA(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...yr}}}function iy(){let t=k.baseDescriptor;return!t||!k.move.target||!k.move.preview?t:hh(t,k.move.target,k.move.preview)}function Zn(){k.move.stale=!1,k.move.drag&&(Ce.dragged=!0),k.baseDescriptor&&(k.descriptor=iy(),_s({relabel:!1,poseOnly:!!k.move.drag}),fy())}function Id(){let t=k.move.target;return t?k.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function oy(){let t=k.move,e=Id();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:wr(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function jt(t){k.onMove?.({phase:t,...oy()})}function oA(t){k.move.allowed=!!t,k.move.allowed||Bs(),!k.move.allowed&&k.move.enabled&&go(!1)}function go(t,{space:e}={}){let r=!!t&&k.move.allowed;r!==k.move.enabled&&(r||ly(),k.move.enabled=r,e&&(k.move.space=e==="local"?"local":"world"),r&&(k.boardSelected=!0,ea({quiet:!0})),jt("mode"))}function cy(t){k.move.space=t==="local"?"local":"world",jt("mode")}function _d(){return k.bodyKey??k.standInKey??Io()}function ea({quiet:t=!1}={}){if(!k)return;let e=_d(),r=Ed(e)?.occurrence.path??e,s=k.move.enabled&&r!=null?fh(k.baseDescriptor,r):null,n=s?.movable===!0&&s.parent==null?s.path:null;n!==k.move.target&&(ly(),k.move.target=n,t||jt("target"))}function ly(){let t=!!k.move.preview;k.move.drag=null,k.move.preview=null,k.move.target=null,t&&Zn()}function cA(t){k?.move.target&&(k.move.preview=t?wr(t):null,Zn(),jt("preview"))}function Rd(){!k||!k.move.preview&&!k.move.drag||(k.move.drag=null,k.move.preview=null,Zn(),jt("cancel"))}function lA(){let t=`${k.move.target}/`,e=ss(k.placed.filter(r=>r.occurrence.path===k.move.target||r.occurrence.path.startsWith(t)).map(r=>r.worldBounds));return e?[0,1,2].map(r=>(e[r]+e[r+3])/2/Td):null}function Ir(t){if(!ye)return null;let e=sn(ye.matrix,he(t,Td),ye.viewport);if(!e)return null;let r=To();return[e.x*r.width/K.width,e.y*r.height/K.height]}function dA(){let t=Ot;if(!t)return;let e=k?.move.enabled?Id():null,r=e?To():null,s=k?.move.preview,n=e&&ye?`${e.path}|${k.move.space}|${r?.width||0}x${r?.height||0}|${s?s.translationMm.join(",")+":"+(s.rotationDeg||[]).join(","):""}|${ye.matrix.join(",")}`:"hidden";if(n===Ts)return;Ts=n;let a=e&&typeof e.move=="object"?e.move:null,i=a?k.move.preview??e.pose:null,o=k?.move.enabled&&e&&ye?a?.pivot==="origin"?[...i.translationMm]:lA():null,c=o?Ir(o):null;if(!c){t.toggleAttribute("hidden",!0),k&&(k.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||uA(t);let{right:l,back:u}=L.basis(),f=Ir(Se(o,l)),p=f?Math.hypot(f[0]-c[0],f[1]-c[1]):0;if(!(p>1e-6)){t.toggleAttribute("hidden",!0);return}let y=nA/p,h=e?k.move.preview??e.pose:null,d=h&&(a||k.move.space==="local")?lh(h):Sc,b=[];d.forEach((m,w)=>{let v=Ir(Se(o,he(m,y))),x=t.querySelector(`[data-part="t${w}"]`),A=v&&Math.hypot(v[0]-c[0],v[1]-c[1])>12&&(!a||(a.translate||[]).includes(w));if(x.style.display=A?"":"none",A){let I=x.querySelector("line");I.setAttribute("x1",c[0]),I.setAttribute("y1",c[1]),I.setAttribute("x2",v[0]),I.setAttribute("y2",v[1]),x.querySelector("circle").setAttribute("cx",v[0]),x.querySelector("circle").setAttribute("cy",v[1]),x.querySelector("text").setAttribute("x",v[0]+9),x.querySelector("text").setAttribute("y",v[1]-7)}let S=ph(m),T=at(m,S),R=[];for(let I=0;I<=64;I+=1){let C=I/64*Math.PI*2,N=Ir(Se(o,he(Se(he(S,Math.cos(C)),he(T,Math.sin(C))),y*.7)));N&&R.push(`${N[0].toFixed(1)},${N[1].toFixed(1)}`)}let _=t.querySelector(`[data-part="r${w}"]`);_.setAttribute("points",R.join(" ")),_.style.display=a&&!(a.rotate||[]).includes(w)?"none":"",b.push({axis:m,pxPerMm:v?[(v[0]-c[0])/y,(v[1]-c[1])/y]:[0,0]})});let g=t.querySelector('[data-part="pivot"]');g.setAttribute("cx",c[0]),g.setAttribute("cy",c[1]),k.gizmo={center:c,pivot:o,handles:b,back:u,limits:a}}function uA(t){let e=(r,s)=>{let n=document.createElementNS(aA,r);for(let[a,i]of Object.entries(s))n.setAttribute(a,i);return n};wm.forEach((r,s)=>{let n=e("polyline",{"data-part":`r${s}`,class:"ring",stroke:r,fill:"none"}),a=e("title",{});a.textContent=`Rotate about ${ad[s]}`,n.append(a),t.append(n)}),wm.forEach((r,s)=>{let n=e("g",{"data-part":`t${s}`,class:"arrow",stroke:r,fill:r}),a=e("title",{});a.textContent=`Move along ${ad[s]}`;let i=e("text",{stroke:"none"});i.textContent=ad[s],n.append(a,e("line",{}),e("circle",{r:6}),i),t.append(n)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",fA),t.addEventListener("pointermove",hA),t.addEventListener("pointerup",bA),t.addEventListener("pointercancel",()=>dy())}function fA(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!k||!e||!k.gizmo||!/^[tr][012]$/.test(e))return;let r=Id();if(!r)return;t.preventDefault(),t.stopPropagation();let s=k.gizmo.limits;if(s&&!((e[0]==="t"?s.translate:s.rotate)||[]).includes(Number(e[1])))return;let n=Ot.getBoundingClientRect();k.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:s?.rotateSnapDeg??null,handle:k.gizmo.handles[Number(e[1])],start:[t.clientX-n.left,t.clientY-n.top],startPose:wr(k.move.preview??r.pose),hadPreview:!!k.move.preview,center:k.gizmo.center,pivot:k.gizmo.pivot,back:k.gizmo.back,changed:!1};try{Ot.setPointerCapture(t.pointerId)}catch{}}function hA(t){let e=k?.move.drag;if(!e)return;let r=Ot.getBoundingClientRect(),s=[t.clientX-r.left,t.clientY-r.top],n=t.shiftKey,a=Ec(k.move.snap),i,o;if(e.kind==="translate"){let c=n?a.fineMm:a.mm,l=Tc(ih([s[0]-e.start[0],s[1]-e.start[1]],e.handle.pxPerMm),c);i=dh(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(n||c<1?1:0)} mm`}else{let c=ch(e.handle.axis,e.back,oh(e.center,e.start,s))*180/Math.PI,l=e.snapDeg??(n?a.fineDeg:a.deg),u=Tc(c,l);i=uh(e.startPose,e.handle.axis,u*Math.PI/180,e.pivot),o=`${u>=0?"+":""}${u.toFixed(0)}\xB0`}e.changed=e.changed||!ay(i,e.startPose),k.move.preview=wr(i),pA(o,s),k.move.stale=!0,jt("preview")}function pA(t,e){let r=Ot.querySelector('[data-part="readout"]');r.textContent=t,r.setAttribute("x",e[0]+14),r.setAttribute("y",e[1]-10)}function bA(t){let e=k?.move.drag;e&&(Ot.hasPointerCapture?.(t.pointerId)&&Ot.releasePointerCapture(t.pointerId),k.move.drag=null,Ot.querySelector('[data-part="readout"]').textContent="",e.changed?jt("commit"):e.hadPreview||Rd())}function dy(){let t=k?.move.drag;return t?(k.move.drag=null,k.move.preview=t.hadPreview?t.startPose:null,Ot.querySelector('[data-part="readout"]').textContent="",Zn(),jt("cancel"),!0):!1}function gA(t,e){let r=k.move;if(e==="escape")return Ht&&!Ht.hidden?Ht.hidden=!0:Bs()||dy()||(r.preview?Rd():r.enabled&&go(!1)),!0;if(e==="m"&&r.allowed)go(!r.enabled);else if(e==="l"&&r.enabled)cy(r.space==="world"?"local":"world");else if(e==="enter"&&r.preview&&!r.drag)jt("commit");else if(t.key==="?")uy(!!Ht?.hidden);else if(e==="a")L.frame(k.bounds||Wt());else return!1;return!0}function uy(t){Ht&&(Ht.hidden=!t)}function mA(t){k&&(k.showLabels=!!t,Jr&&(Jr.hidden=!k.showLabels))}function fy(){if(!k)return;let t=Zg(k.baseDescriptor,k.descriptor),e=JSON.stringify([...t]),s=k.signedHarnesses===k.harnesses&&k.signedShown===k.showHarnesses?k.harnessSignature:Qg(k.showHarnesses,k.harnesses);if(k.signedHarnesses=k.harnesses,k.signedShown=k.showHarnesses,s===k.harnessSignature&&e===k.harnessMoved)return;s!==k.harnessSignature&&(k.drawnHarnesses=new Map),k.harnessSignature=s,k.harnessMoved=e,k.showHarnesses||Bs(),k.harnessTubes=[];let n=sd;for(let a of k.showHarnesses?tm(k.harnesses,t):[]){let i=k.drawnHarnesses.get(a.harness);(i?.entry!==a||i.used>n)&&(i={entry:a,...am(Yg([a]),n)},k.drawnHarnesses.set(a.harness,i)),n-=i.used;for(let o of i.tubes)k.harnessTubes.push(o)}k.scene.setTubes(k.harnessTubes,hy),k.harnessOverlay.signature="",vy(),Ce.key=""}var hy=t=>$g(t,k.harnessEmphasis);function yA({selected:t=[],lit:e=null}={}){k&&(k.harnessEmphasis={selected:new Set(t),lit:e&&new Set(e)},k.scene.setTubeColors(hy),Ce.key="")}function wA(t){k&&(k.routeMode=!!t,k.routeMode||(Bs(),K?.style.cursor==="grab"&&(K.style.cursor="")))}function py(t){let{right:e}=L.basis(),r=Ir(t),s=Ir(Se(t,e));return r&&s?Math.hypot(s[0]-r[0],s[1]-r[1]):0}function Nd(t){if(!k?.harnessTubes.length||!ye)return null;let e=K.getBoundingClientRect(),r=k.routeMode?10:5,s=um(k.harnessTubes,[t.clientX-e.left,t.clientY-e.top],Ir,py,r);return s?{tube:k.harnessTubes[s.index],pointMm:s.pointMm}:null}function by(t,e=!1){k&&(et(),k.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Cd(t,e){k?.onHarness?.({type:"drag",phase:t,...dm(e)})}function gy(t,e){let r=cm({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:L.basis(),pxPerMm:py(e.fromMm)});return r.pointerId=t.pointerId,r.capture=e.capture||"canvas",k.harnessDrag=r,r}function my(t){let e=k?.harnessDrag;if(!e)return!1;let r=lm(e,[t.clientX,t.clientY]);return r&&(k.harnessDrag={...r.drag,pointerId:e.pointerId,capture:e.capture}),r&&k.routeMode&&k.move.allowed&&Cd(r.phase,k.harnessDrag),!0}function yy(t){let e=t?.capture==="overlay"?Jn:K;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function wy(t){let e=k?.harnessDrag;if(!e)return!1;if(yy(e),k.harnessDrag=null,k.routeMode&&k.move.allowed&&e.moved)return Cd("end",e),!0;let r=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return by(r,t.shiftKey),!0}function Bs(){let t=k?.harnessDrag;return t?(yy(t),k.harnessDrag=null,t.moved&&k.routeMode&&k.move.allowed&&Cd("cancel",t),!0):!1}function vA(t){!k?.routeMode||!K||(K.style.cursor=Nd(t)?"grab":"")}var xA="http://www.w3.org/2000/svg";function kt(t,e={}){let r=document.createElementNS(xA,t);for(let[s,n]of Object.entries(e))r.setAttribute(s,n);return r}function vy(){let t=Jn;if(!k||!t)return;if(!k.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),k.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(k.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===k.harnessOverlay.signature)return;let{handles:r,flags:s}=Jg(k.harnesses),n=[],a=[];for(let i of s){let o=kt("g",{class:`harness-flag ${i.kind}`});o.append(kt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(kt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=kt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),n.push(o),a.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of r){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=kt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(kt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(kt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(kt("circle",{r:6,class:"handle-body auto"})):c.append(kt("circle",{r:6,class:"handle-body"}),kt("circle",{r:2,class:"handle-dot"}));let l=kt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),n.push(c),a.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...n),t.toggleAttribute("hidden",!a.length),k.harnessOverlay={signature:e,items:a}}function kA(){let t=Jn;if(!t||!k)return;if(!k.showHarnesses){t.toggleAttribute("hidden",!0);return}vy();let e=k.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!e.length||!ye)return;let r=To(),s=`${k.harnessOverlay.signature}|${r?.width||0}x${r?.height||0}|${ye.matrix.join(",")}`;if(s!==Is){Is=s;for(let n of e){let a=Ir(n.atMm);n.node.style.display=a?"":"none",a&&n.node.setAttribute("transform",`translate(${a[0].toFixed(1)} ${a[1].toFixed(1)})`)}}}function MA(){let t=Jn;t&&(t.addEventListener("pointerdown",e=>{let r=e.target.closest?.("[data-harness-handle]");if(!k||!r)return;let s=k.harnessOverlay.items.find(n=>n.key===r.dataset.harnessHandle);if(!(!s||s.positionMm==null)){e.preventDefault(),e.stopPropagation(),gy(e,{harness:s.harness,kind:s.kind,id:s.id,fromMm:s.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{my(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{wy(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>Bs()))}function SA(){Jr&&(k.labelsDrawn=null,Jr.replaceChildren(...k.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let r=document.createElement("strong");r.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(r);let s=t.standIn?Gn[t.standIn]?.label:"";if(s){let n=document.createElement("span");n.textContent=s,e.append(n)}return t.label=e,e})))}function EA(){if(!Jr||!ye)return;if(Jr.hidden=!k.showLabels,!k.showLabels){k.labelsDrawn=null;return}let t=K.getBoundingClientRect(),e=_d(),r=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(ye.matrix,",")}`;if(k.labelsDrawn?.placed===k.placed&&k.labelsDrawn.key===r)return;k.labelsDrawn={placed:k.placed,key:r};let s=t.width/Math.max(1,K.width),n=t.height/Math.max(1,K.height);for(let a of k.placed){if(!a.label)continue;let[i,o,,c,l,u]=a.worldBounds,f=sn(ye.matrix,[(i+c)/2,(o+l)/2,u],ye.viewport),p=f&&f.x>=0&&f.y>=0&&f.x<=K.width&&f.y<=K.height;a.label.hidden=!p,p&&(a.label.style.transform=`translate(${(f.x*s).toFixed(1)}px, ${(f.y*n).toFixed(1)}px) translate(-50%, -100%)`),a.label.classList.toggle("selected",e===a.occurrence.path)}}var Ce={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function AA(t,e,r,s){let n=ye.matrix,a=!1;for(let d=0;d<16;d+=1)if(n[d]!==Ce.matrix[d]){a=!0;break}let i=!1;if(Ce.scene!==k.scene&&(Ce.scene=k.scene,i=!0,a=!0),Ce.dragged&&(a=!0),Ce.dragged=!1,a){let d=!i&&Ce.at>0;return Ce.matrix.set(n),Ce.key="",Ce.at=t,d&&(Ce.movedAt=t),Ce.interactive=d,!0}let o=[K.width,K.height,M.showBoard,M.showComponents,M.isolateNet,M.activeNetId,M.selectedFeatureId,M.selectedOccurrence,k.showLabels,k.explode,r,Rs(),_d(),k.scene.tubeVersion];for(let d of k.scene.renderers){let b=e.get(d);o.push(d.version,d.occurrenceCount,d.selectedOccurrence,d.dimCopper,d.standIn?d.boxColor.join(","):"",b?[...b.visibleLayers].join(","):"",b?.showBoard,b?.layerOffsets?Array.prototype.join.call(b.layerOffsets,","):"")}let c=o.join("|"),l=s==null?!!(r||M.activeNetId||M.selectedFeatureId):s<Ya,u=c!==Ce.key,f=l&&t-Ce.at>=Uy,p=Ce.interactive&&t-Ce.movedAt>=Dy;if(!(p||u||f||t-Ce.at>jy))return!1;let h=Ce.interactive&&!p&&M.dragging;return Ce.interactive=h,Ce.key=c,Ce.at=t,!0}function xy(t){return{isCurrent(){return Pe(t)},nets:()=>E.scene.nets,quietly(e){Ze=!0;try{e()}finally{Ze=!1}},takeEcho(e){let r=Zp(e,ld);return ld=null,r},selectNet:Ud,selectFeature:Zr,selectComponent:Dd,clearSelection:et,anyEmphasis:Os,showNetProbe:Od,restoreVisibility:Ay,isolating:()=>M.isolateNet,isolateLitNets:Cr,setNetIsolation:Fs,setGpuBudget(e){M.gpuBudgetBytes=e;for(let r of k?k.boards.values():[E])r.tiersCheckedAt=0},setStatsOverlay:By,stats:Cy,pickAt(e,r){return g0(e,r)},getViewState:ky,setLayerVisible:e0,applyLayerPreset:r0,setShowBoard:s0,setShowComponents:n0,setShowPlaceholders:fT,setShowVias:hT,setRealisticColors:gT,setBoardAppearance:mT,setBoardLayerVisible:bT,setSeparation:a0,setNavigationSensitivity:i0,showNetLayers:Lo}}function TA(){Me.depth?.destroy(),Object.assign(Me,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),yo.clear(),wo.clear(),Ft=null}function mt(){!ho||nd||(nd=!0,queueMicrotask(()=>{nd=!1,ho?.(ky())}))}function ky(){let t=M.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;return{mode:M.mode,layers:E.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:jo(Oo(e)),visible:t.has(Number(e.id))})),boardLayers:pT(),showBoard:Et(),showComponents:M.showComponents,showPlaceholders:M.showPlaceholders,showVias:M.showVias,realisticColors:M.realisticColors,appearance:cg(E.stackup,M.appearance),separation:k?k.separation.get(mm())||0:M.separation,navigationSensitivity:M.navigationSensitivity,isolateNet:M.isolateNet,hasNet:!!M.activeNetId||Os(),...k?{boards:Q2(),selectedBoard:mm()}:{}}}function Co(t,e=null){if(k?.move.enabled&&ea(),Ze)return;ld=t;let r=k?.bodyKey??(E.renderer&&!E.renderer.identityOnly?E.renderer.occurrenceKeys[M.selectedOccurrence]:null),s=t&&r!=null?{...t,occurrence:r}:t;Qn?.(s&&e?{...s,part:e}:s)}function IA(t){let e=E.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(M.selectedOccurrence=e)}function Bd(t){if(!t||!E.renderer||E.renderer.identityOnly)return t;let e=E.renderer.occurrenceMatrices[M.selectedOccurrence];return e?zt(e,t):t}function My(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function Sy(t,e=E){if(!t)return null;let r=Ns(t),s=String(t.padNumber||t.pin||t.pinNumber||""),n=e.scene.nets.find(a=>Number(a.id)===Number(t.netId||0));if(r&&s)return{kind:"terminal",sourceContext:"3D",reference:r,pin:s,netUid:n?.uid,netName:n?.name,netCode:n?Number(n.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(r){let a=Md(r,e);return{kind:"component",sourceContext:"3D",reference:r,componentUid:a?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return My(n,t)}function Ey(){M.showBoard=!0,M.showComponents=!0,Ps(),typeof He=="function"&&He()}function Os(){return Yn().size>0||!!k?.emphasisSets.length}function Yn(){let t=new Set(E.highlightedNetIds);return M.activeNetId&&t.add(Number(M.activeNetId)),t}function Od(){if(E.analytic||k&&Fe().some(t=>t.analytic)){(M.showBoard||M.showComponents)&&(M.savedShowBoard=M.showBoard,M.savedShowComponents=M.showComponents);return}xu(M),Ps(),typeof He=="function"&&He()}function Ay(){ku(M),Qy(),Ps(),typeof He=="function"&&He()}async function Ty(t,e,r={}){let s=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,n=performance.now();if(t.semanticGeometry.analytic){if(!await N2(t,e,r))return!1}else if(s){if(t.scene.manifestUrl=new URL(s,location.href).toString(),t.scene.manifest=await Iy(t.scene.manifestUrl,t),r.scene_manifest_fetch_parse_ms=performance.now()-n,!Pe(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},r.scene_manifest_fetch_parse_ms=0;n=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:rs(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:rs(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);r.scene_manifest_index_ms=performance.now()-n;let a=PA(t);for(let i of a)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function _A(t,e={},r=null){let s=performance.now(),n=E.semanticGeometry.assets?.components_glb,a=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=n&&!E.deferComponents&&!a?Hm(n,E).catch(()=>null):null,o=E.semanticGeometry.analytic?xr.create(K).then(f=>(Sr.prewarm(f),f)):null;if(!await Ty(E,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(E.renderer=o?await o:await xr.create(K),e.webgpu_renderer_create_ms=performance.now()-c,!Pe(t)){E.renderer?.dispose?.(),E.renderer=null;return}E.renderer.setBarrels(Fc(E.scene.manifest.barrels,E.scene.manifest.layers)),Ls(),c=performance.now();let l=await Wm(t,E,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Pe(t)||(E.scene.runtimeBounds=l||Ks(E.scene.manifest.bbox),L=new qs(E.scene.runtimeBounds),L.setNavigationSensitivity(M.navigationSensitivity),Xn&&(await RA(t),!Pe(t)||(await NA(t),!Pe(t)))))return;c=performance.now(),Ld(),f0(),Xn&&(ET(),ST()),o0(),w0(),e.controls_and_bindings_ms=performance.now()-c;let u={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Mo.textContent=u[E.viewerReadiness.stage]||"Loading 3D assets",Pt(t),E.semanticGeometry.assets?.components_glb&&!E.deferComponents){let f=performance.now();Bo(t,E,i).then(()=>{Pe(t)&&(km(l),E.renderer?.invalidate?.(),r?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:E.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:E.loadedBytes}))}).catch(()=>{})}else km(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-s}async function RA(t=qe){let e=E.semanticGeometry.assets?.schematic_native_manifest||E.semanticGeometry.schematic_vector?.path||E.semanticGeometry.schematic_scene?.path,r=E.semanticGeometry.assets?.schematic_manifest||E.semanticGeometry.schematic_world?.path,s=de("[data-workspace=schematic]");if(!e&&!r){s.disabled=!0,s.title="No schematic world assets are available";return}let n=[e,r].filter(Boolean),a=null;for(let o of n)try{J.manifestUrl=new URL(o,location.href).toString();let c=await bi.create(nt,J.manifestUrl);if(!Pe(t))return;z=c,z.setFlowOverlayCanvas(lo);break}catch(c){if(a=c,z=null,o===r)throw c}if(!z)throw a||new Error("Failed to load schematic viewer assets");J.manifest=z.manifest,J.pages=z.pages,J.byId=new Map(J.pages.map(o=>[o.id,o])),M.selectedPageId=J.pages[0]?.id||"",z.selectedPageId=M.selectedPageId,!["native","legacy","webgpu"].includes(String(J.rendererMode).toLowerCase())&&(pe=yi.create(co,J.manifestUrl,J.manifest,z.featuresByPage,{onSelect:lT,onBlank:ta,onHighlightNet:Wy,onOpenPage:oT,onFallback:o=>{J.domFallbackReason=o,console.warn(o)}}),pe.preloadPages(J.pages)),z.preloadOverview()}async function NA(t=qe){let e=E.semanticGeometry.assets?.bom||E.semanticGeometry.bom?.path,r=de("[data-workspace=bom]");if(!e){r&&(r.disabled=!0,r.title="No BoM artifact is available");return}try{let s=await ma.create(uo,new URL(e,location.href).toString(),{onSelectReference:n=>Dd(n,!0)});if(!Pe(t))return;St=s}catch(s){if(!Pe(t))return;console.warn(s),r&&(r.disabled=!0,r.title=s?.message||"BoM artifact could not be loaded")}}async function Iy(t,e=E){if(e.assetCache)return e.assetCache.fetchJson(String(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return r.json()}var CA=24*1024*1024,$r={bytes:0,waiting:null};async function BA(t){for(;;){if($r.bytes===0||$r.bytes+t<=CA){$r.bytes+=t,$r.waiting??=new Promise(e=>requestAnimationFrame(()=>{$r.bytes=0,$r.waiting=null,e()}));return}await $r.waiting}}function OA(t){return t.packed?t.packed.vertices.byteLength+t.packed.indices.byteLength:kc(t.position.length/3,t.indices.length)}function _y(t,e){return t?"all":e?"lit":"none"}function Ry(){return M.mode!=="layer"?E.visible3dLayers:fe.phase==="reveal"?FA(fe.previous,fe.target):E.compareLayers}function PA(t=E){return new Set(t.scene.copperLayers.map(e=>Number(e.id)).filter(Number.isFinite))}function FA(...t){let e=new Set;for(let r of t)for(let s of r||[])e.add(Number(s));return e}function Wt(t=E){return t.scene.runtimeBounds||Ks(t.scene.manifest?.bbox)}function Ny(t,e){let{back:r}=L.basis(),s=!!(e||L.orthographic);return{eye:Se(L.focus,he(r,L.distance)),orthographic:s,pixelScale:s?t/Math.max(1e-9,L.orthoScale):t/2/Math.tan(L.fov/2)}}function Cy(){if(k)return LA();let t=E.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!E.renderer||E.renderer.identityOnly;return{occurrences:E.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:E.renderer?.frameStats.triangles||0,draws:E.renderer?.frameStats.draws||0,highlightDraws:E.renderer?.frameStats.highlightDraws||0,highlightPixels:E.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:E.renderer?.gpuMemoryBytes()||0,gpuBreakdown:E.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:M.gpuBudgetBytes,componentTier:E.scene.componentTier,componentEvictions:E.scene.componentEvictions,tileEvictions:E.tileEvictions,visibleTileMisses:E.visibleTileMisses||0,cache:E.assetCache?E.assetCache.summary():{enabled:!1},frameIntervalMs:M.frameIntervalMs,frameIntervalP95Ms:M.frameIntervalP95Ms,frameCpuMs:M.frameCpuMs,frameCpuP95Ms:M.frameCpuP95Ms,fps:M.fps}}function LA(){let t=Fe(),e=t.map(r=>r.scene.componentTier);return{occurrences:k.scene.occurrenceCount||0,lod:k.scene.cullCounts(),triangles:k.scene.frameStats.triangles,draws:k.scene.frameStats.draws,gpuMemoryBytes:k.scene.gpuMemoryBytes(),gpuBreakdown:k.scene.gpuMemoryBreakdown(),gpuBudgetBytes:M.gpuBudgetBytes,componentTier:`${e.filter(r=>r==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((r,s)=>r+s.scene.componentEvictions,0),tileEvictions:t.reduce((r,s)=>r+s.tileEvictions,0),visibleTileMisses:t.reduce((r,s)=>r+(s.visibleTileMisses||0),0),cache:t.find(r=>r.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:M.frameIntervalMs,frameIntervalP95Ms:M.frameIntervalP95Ms,frameCpuMs:M.frameCpuMs,frameCpuP95Ms:M.frameCpuP95Ms,fps:M.fps}}function By(t){M.showStats=!!t,qn&&(qn.hidden=!M.showStats),Oy()}function Oy(){if(!qn||!M.showStats)return;let t=Cy(),{full:e,board:r,body:s,box:n,culled:a}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+r+s+n} visible)`],["Detail",`${e} full \xB7 ${r} board \xB7 ${s} body \xB7 ${n} box \xB7 ${a} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];qn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}function jA(t,e,r){let s=k.componentDecodes,n=s.get(t);return n||(n={decoded:r(),taken:new Set},s.set(t,n),n.decoded.catch(()=>{s.get(t)===n&&s.delete(t)})),n.taken.add(e),[...k.boards.values()].some(i=>i.bundleUrl===e.bundleUrl&&!n.taken.has(i)&&(i.loadState==="waiting"||i.loadState==="loading"))||s.delete(t),n.decoded}async function Bo(t=qe,e=E,r=null){let s=e.semanticGeometry.assets?.components_glb;if(!s||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let n;try{let y=new URL(s,location.href).toString(),h=async()=>{let d=(r?await r:null)||await(fd(e)?fd(e)(y):fetch(y,{cache:"no-store"}).then(b=>{if(!b.ok)throw new Error(`Failed to load ${y}: ${b.status}`);return b.arrayBuffer()}));return Pe(t)?th(d,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3}):null};if(n=await(k?jA(y,e,h):h()),!n){e.scene.componentTier="idle";return}}catch(y){if(Pe(t)){let h=vu(e.scene.componentFailures,performance.now());e.scene.componentFailures=h.failures,e.scene.componentRetryAt=h.retryAt,e.scene.componentTier="failed"}throw y}if(!Pe(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:a,byteLength:i,featureBounds:o,componentNodeCounts:c}=n,l=e.renderer.shareFrom||e.renderer,u=e.semanticGeometry.assets?.components_glb?new URL(e.semanticGeometry.assets.components_glb,location.href).toString():"";if(!!(u&&l.sharedAllocations?.has(`${u}#inst:0`))||await BA([...a.instanced.map(y=>y.primitive),...a.baked].reduce((y,h)=>y+OA(h),0)),!Pe(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[y,h]of o||[]){let d=e.scene.componentFeatures.get(y);d&&KA(d.featureId,h,e)}for(let[y,h]of c||[])e.scene.componentModelCounts.set(y,h);e.hiddenComponentRequest&&d0(e.hiddenComponentRequest),e.xrayKey=null;let p=(y,h)=>({kind:"component",layerId:0,material:y.material,color:y.material.baseColor,...h?{shareKey:h}:{}});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(a.instanced.map((y,h)=>({primitive:y.primitive,placements:y.placements,metadata:p(y.primitive,u?`${u}#inst:${h}`:null)}))),...a.baked.map((y,h)=>e.renderer.addPrimitive(y,p(y,u?`${u}#baked:${h}`:null)))]}function fd(t=E){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function Py(t,e,r=!1){return t.scene.componentTier!=="loaded"||!r&&e-t.scene.componentsWantedAt<=T2?!1:(t.renderer.removeEntries(t.scene.componentEntries),t.scene.componentEntries=[],t.scene.componentTier="idle",t.scene.componentEvictions+=1,!0)}function UA(t){if(!k)return;let e=Fe();if(!e.length)return;let r=k.scene.gpuMemoryBytes(),s=M.gpuBudgetBytes;for(let a of e){if(!a.renderer||t-(a.tiersCheckedAt||0)<250)continue;a.tiersCheckedAt=t;let i=a.renderer.cullCounts,o=i.board+i.body>0&&r<s*.9,c=a.renderer.identityOnly&&!a.deferComponents||!a.renderer.identityOnly&&(i.full>0||o);(i.full>0||o&&r<s)&&(a.scene.componentsWantedAt=t),a.scene.componentTier==="failed"&&Yo(t,a.scene.componentFailures,a.scene.componentRetryAt)&&(a.scene.componentTier="idle"),c&&a.scene.componentTier==="idle"&&a.semanticGeometry.assets?.components_glb&&Bo(qe,a).catch(l=>console.warn("Failed to load components",l)),a.gpuBytes=a.renderer.gpuMemoryBytes()}r=k.scene.gpuMemoryBytes();let n=450*1024*1024;if(r>n)for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastWallUseAt||0)-(o.analytic?.analytic?.lastWallUseAt||0))){if(r<=n)break;let i=a.analytic?.analytic;!i||t-(i.lastWallUseAt||0)<=5e3||i.evictDetailBuffers?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),r=k.scene.gpuMemoryBytes())}if(r>n)for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastInnerUseAt||0)-(o.analytic?.analytic?.lastInnerUseAt||0))){if(r<=n)break;let i=a.analytic?.analytic;!i||!i.innerLoaded||t-(i.lastInnerUseAt||0)<=5e3||ud(a)||!Et(a)||bo()||a.renderer.innerCopperMode!=="none"||i.evictInnerSlices?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),r=k.scene.gpuMemoryBytes())}if(!(r<=s)){for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastWallUseAt||0)-(o.analytic?.analytic?.lastWallUseAt||0))){if(r<=s)break;let i=a.analytic?.analytic;!i||t-(i.lastWallUseAt||0)<=Um||i.evictDetailBuffers?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),r=k.scene.gpuMemoryBytes())}if(!(r<=s)){for(let a of[...e].sort((i,o)=>(i.analytic?.analytic?.lastInnerUseAt||0)-(o.analytic?.analytic?.lastInnerUseAt||0))){if(r<=s)break;let i=a.analytic?.analytic;!i||!i.innerLoaded||t-(i.lastInnerUseAt||0)<=jm||ud(a)||!Et(a)||bo()||a.renderer.innerCopperMode!=="none"||i.evictInnerSlices?.()&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),r=k.scene.gpuMemoryBytes())}if(!(r<=s))for(let a of[...e].sort((i,o)=>i.renderer.cullCounts.full-o.renderer.cullCounts.full||i.scene.componentsWantedAt-o.scene.componentsWantedAt)){if(r<=s)break;Py(a,t)&&(a.gpuBytes=a.renderer.gpuMemoryBytes(),r=k.scene.gpuMemoryBytes())}}}}function DA(t,e=E){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let r=e.renderer.cullCounts,s=r.board+r.body>0,n=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(r.full>0||s);n&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&Yo(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),n&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&Bo(qe,e).catch(o=>console.warn("Failed to load components",o));let a=()=>e.renderer.gpuMemoryBytes();if(e.gpuBytes=a(),e.gpuBytes<=M.gpuBudgetBytes)return;let i=e.analytic?.analytic;i&&t-(i.lastWallUseAt||0)>Um&&i.evictDetailBuffers?.()&&(e.gpuBytes=a(),e.gpuBytes<=M.gpuBudgetBytes)||i&&i.innerLoaded&&t-(i.lastInnerUseAt||0)>jm&&Et(e)&&M.separation<=.001&&e.renderer.innerCopperMode==="none"&&i.evictInnerSlices?.()&&(e.gpuBytes=a(),e.gpuBytes<=M.gpuBudgetBytes)||Py(e,t)&&(e.gpuBytes=a())}var vm=4e-4,xm=5e-5,zA={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function km(t,e=E){if(!e.renderer)return;let r=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&r.set(i.designator,i);let s=(t?.[5]??8e-4)+xm,n=(t?.[2]??-8e-4)-xm,a=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=r.get(i.designator);if(!c||c.bounds||!l)continue;let[u,f,p,y]=l.bbox_mm.map(Number),h=String(l.layer||"").startsWith("B."),d=[u/1e3,-y/1e3,h?n-vm:s,p/1e3,-f/1e3,h?n:s+vm];c.bounds=d,c.placeholder=!0,a.push(GA(d,o))}if(a.length)for(let i of ts(a))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function GA([t,e,r,s,n,a],i){let o=[[[0,0,1],[[t,e,a],[s,e,a],[s,n,a],[t,n,a]]],[[0,0,-1],[[t,n,r],[s,n,r],[s,e,r],[t,e,r]]],[[1,0,0],[[s,e,r],[s,n,r],[s,n,a],[s,e,a]]],[[-1,0,0],[[t,n,r],[t,e,r],[t,e,a],[t,n,a]]],[[0,1,0],[[s,n,r],[t,n,r],[t,n,a],[s,n,a]]],[[0,-1,0],[[t,e,r],[s,e,r],[s,e,a],[t,e,a]]]],c=new Float32Array(72),l=new Float32Array(72),u=new Uint32Array(36);return o.forEach(([f,p],y)=>{p.forEach((d,b)=>{c.set(d,(y*4+b)*3),l.set(f,(y*4+b)*3)});let h=y*4;u.set([h,h+1,h+2,h,h+2,h+3],y*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:u,material:zA,bounds:[t,e,r,s,n,a]}}function KA(t,e,r=E){let s=r.scene.features.get(Number(t));if(!s||!e.length)return;let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let a=0;a<e.length;a+=3)n[0]=Math.min(n[0],e[a]),n[1]=Math.min(n[1],e[a+1]),n[2]=Math.min(n[2],e[a+2]),n[3]=Math.max(n[3],e[a]),n[4]=Math.max(n[4],e[a+1]),n[5]=Math.max(n[5],e[a+2]);s.bounds=s.bounds?[Math.min(s.bounds[0],n[0]),Math.min(s.bounds[1],n[1]),Math.min(s.bounds[2],n[2]),Math.max(s.bounds[3],n[3]),Math.max(s.bounds[4],n[4]),Math.max(s.bounds[5],n[5])]:n}function Oo(t,e=E){return Zd(t,e.scene.copperLayers)}var VA=[.55,.35,.16,.78];function Fy(t=E){return ig(t.stackup,M.appearance)}function HA(t,e=E){return eu(t,e.scene.copperLayers)}var qA=.25;function Rs(t=E){if(!M.realisticColors||M.mode==="layer"||!Et(t))return 0;let e=k&&k.boards.get(t.key)===t?sy(t):M.separation;return 1-_e(e/qA,0,1)}function mo(t,e=E){let r=HA(t,e)?Fy(e):ia.copper;return Ly(Oo(t,e),r,Rs(e))}function Ly(t,e,r){return t.map((s,n)=>s+(e[n]-s)*r)}function WA(t,e=qe){if(e===qe&&k&&L){U2(t,e);return}if(e!==qe||!E.renderer||!L)return;if(!Nr()&&Ft){Vt=t,Ar||Pt(e);return}let r=performance.now(),s=Math.max(0,t-Vt);if(M.workspace==="schematic"&&z){Vt=t;let p=z.visiblePages(),y=pe?rT(p):[];z.setDomDetailPageIds(y.map(h=>h.id)),J.visiblePages=z.render(),pe?.syncWorldPages(y,z,{activeNetUid:J.activeNetUid}),v0(),wd(s,performance.now()-r),vd(t),Pt(e);return}let n=Math.min(.05,(t-Vt)/1e3);Vt=t,L.update(n),E.renderer.resize();let a=ao();E.scene.copperRealism!==Rs()&&Ls();for(let p of E.renderer.entries)p.layerOffset=a[p.layerId]||0;sT(t),Qr=Hy(t);let i=nT(t);ye={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:L.matrix(K.width,K.height,M.mode==="layer"),lod:Ny(K.height,M.mode==="layer")},E.renderer.selectedOccurrence=M.selectedFeatureId||M.activeNetId?M.selectedOccurrence:-1;let o=Yn(),c=o.size>0&&!!E.analytic&&!!E.renderer.stencil&&M.mode==="3d",l=M.mode==="3d"?Ky(t,[...o].sort((p,y)=>p-y).join(",")):1/0;Gy(c?o:null),E.renderer.setInnerCopperMode(_y(!Et()||M.separation>.001||c,o.size>0));let u=M.mode==="3d"?E.visible3dLayers:Ry(),f={panels:[ye],activeNetId:M.activeNetId,selectedFeatureId:M.selectedFeatureId,time:t/1e3,layerOffsets:a,visibleLayers:u,showBoard:Et()&&!c,showComponents:M.showComponents,showPaste:M.separation===0,componentOpacity:c?Pd:_e(1-M.separation/.1,0,1),xrayParts:c?E.xrayParts:null,boardOpacity:c?zy:o.size?.34:1-M.separation*.72,isolateNet:M.isolateNet,compareMode:M.mode==="layer",compareOffsets:Qr,layerAlphas:i,visibleTileIds:M.mode==="3d"?E.visibleTileIds:null,xray:c,highlight:M.mode==="3d"&&(c||!!M.selectedFeatureId),selectionOutline:M.mode==="3d",selectedBox:M.selectedFeatureId&&E.scene.features.get(Number(M.selectedFeatureId))?.bounds||null,pingAge:l};if(Ft=f,ZA(t,f)){E.renderer.render(f),E.renderer.prewarmInteractive?.(),ks(),NT();for(let p of wo)p()}u0(t),DA(t),wd(s,performance.now()-r),vd(t),Pt(e)}var jy=1e3,Uy=1e3/30,Dy=24,zy=.12,Pd=.28,XA=.22;function Gy(t,e=E){let r=t?`x${[...t].sort((o,c)=>o-c).join(",")}`:"";if(r===e.xrayKey||!e.renderer)return;e.xrayKey=r;let s=l0(e),n=$o(e.hiddenComponentRequest||[],s).hiddenFeatureIds;if(!t){e.xrayParts=null,e.renderer.setHiddenFeatureIds(n);return}let a=o=>{let c=wu(s,o,n);e.xrayParts=c.shownFeatureIds,e.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let i=e.analytic;$A(e,t).then(o=>{!e.renderer||e.analytic!==i||e.xrayKey!==r||a(o)}).catch(()=>{})}async function $A(t,e){let r=t.analytic;if(!r?.pack||!r.netIds)return[];let s=t.netPartCache||=new Map,n=new Set;return await Promise.all([...e].map(async a=>{let i=s.get(a);i||(i=YA(r,a),s.set(a,i));for(let o of await i)n.add(o)})),n}async function YA(t,e){let r=t.netIds,s=[];for(let a=0;a<r.length;a+=1)r[a]===e&&s.push(Promise.resolve().then(()=>t.pack.binding(a)).catch(()=>null));let n=new Set;for(let a of await Promise.all(s))a?.refdes&&a.pad_number!==void 0&&a.pad_number!==""&&n.add(String(a.refdes));return n}var to={key:"",at:-1/0};function Ky(t,e){let r=`${e}|${M.selectedFeatureId||0}`;return r!==to.key&&(to.key=r,to.at=r==="|0"?-1/0:t),(t-to.at)/1e3}var je={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},Ft=null,Me={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},yo=new wi(3e3),wo=new Set,no={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Mm={cullTiles:!0};function JA(t,e){let r=E.renderer;Me.canvas||(Me.canvas=document.createElement("canvas"),Me.context=Me.canvas.getContext("webgpu")),!(Me.width>=t&&Me.height>=e&&Me.depth)&&(Me.width=Math.max(Me.width,t),Me.height=Math.max(Me.height,e),Me.canvas.width=Me.width,Me.canvas.height=Me.height,Me.context.configure({device:r.device,format:r.format,alphaMode:"opaque"}),Me.depth?.destroy(),Me.depth=r.device.createTexture({label:"inset-depth",size:[Me.width,Me.height],format:r.depthFormat,sampleCount:r.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),Me.depthView=Me.depth.createView())}function Vy(){return!!(E.renderer&&Ft&&M.workspace==="pcb")}function QA(t,e,r="inset"){if(!Vy())return!1;let s=t.clientWidth,n=t.clientHeight;if(!s||!n)return!1;let a=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(s*i),c=Math.round(n*i);JA(o,c);let l=Jt(E.scene.runtimeBounds),u=fl(e,s,n,l,e.focusZ??0);yo.record(r,u,a);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:u,lod:Ft.panels[0].lod},p=Ft.visibleTileIds,y=E.renderer.renderInto({colorView:Me.context.getCurrentTexture().createView(),depthView:Me.depthView,width:Me.width,height:Me.height},f,{...Ft,panels:[f],visibleTileIds:p,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(Me.canvas,0,0,o,c,0,0,o,c),no.frames+=1,no.cpuMs+=performance.now()-a,no.lastTriangles=y.triangles,!0}function ZA(t,e){let r=e.panels[0].matrix,s=!1;for(let f=0;f<16;f+=1)if(r[f]!==je.matrix[f]){s=!0;break}if(s){let f=je.at>0&&M.mode==="3d"&&!e.compareMode;return e.interactive=f,je.matrix.set(r),je.key="",je.at=t,f&&(je.movedAt=t),je.interactive=f,!0}let n=[K.width,K.height,E.renderer.version,E.renderer.selectedOccurrence,M.workspace,M.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,E.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,p])=>`${f}:${p}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),a=!!(e.activeNetId||E.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<Ya||!e.xray&&a:!!(a||e.selectedFeatureId))&&t-je.at>=Uy,c=je.interactive&&t-je.movedAt>=Dy;if(!(c||o||n!==je.key||!eT(e.visibleTileIds,je.tiles)||t-je.at>jy))return!1;let u=je.interactive&&!c&&M.dragging&&M.mode==="3d"&&!e.compareMode;return e.interactive=u,je.interactive=u,je.key=n,je.tiles=e.visibleTileIds,je.at=t,!0}function eT(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function tT(t){if(!z||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=z.pagePixelWidth(t),r=t.heightMm/Math.max(1e-6,z.scale),s=z.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:r,sourcePxPerMm:s,area:e*r}}function rT(t){if(!pe||!z)return[];let e=t||[],r=Math.max(1,nt.clientWidth*nt.clientHeight);return e.map(a=>({page:a,...tT(a)})).filter(a=>a.widthPx>=760&&a.heightPx>=520&&a.area>=r*.36&&a.sourcePxPerMm>=1.25).sort((a,i)=>i.area-a.area).slice(0,1).map(a=>a.page)}function ao(t=E){let e=Wt(t),r=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),s=M.separation*M.separation*_e(r*.12,8,25)/1e3,n=`${M.separation}:${s}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===n)return t.scene.layerZOffsets;let a=t.scene.layerZOffsets;a.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{a[Number(o.id)]=(i-c)*s}),t.scene.layerZOffsetSignature=n,a}function Hy(t){if(M.mode!=="layer")return L.contentScale=2.4*E.scene.layerZOffsets.reduce((h,d)=>Math.max(h,Math.abs(d)),0),Oe.key="3d",Oe.current.clear(),new Map;let e=E.scene.copperLayers.filter(h=>E.compareLayers.has(Number(h.id))),r=K.width/Math.max(1,K.height),s=Wt(),{columns:n,rows:a,scale:i,pitchX:o,pitchY:c}=mu(e.length,r,s[3]-s[0],s[4]-s[1]);L.contentScale=i;let l=e.map((h,d)=>{let b=d%n,g=Math.floor(d/n);return{layer:h,layerId:Number(h.id),column:b,row:g,offset:[(b-(n-1)/2)*o,((a-1)/2-g)*c,0]}}),u=`${n}x${a}:${l.map(h=>h.layerId).join(",")}`;if(u!==Oe.key)Oe.key=u,Oe.started=t,Oe.from=new Map(Oe.current),hd(s,i,r);else if(Oe.fit?.aspect!==r){let{focus:h,scale:d}=Oe.fit;L.targetOrthoScale===d&&L.targetFocus.every((b,g)=>b===h[g])?hd(s,i,r):Oe.fit={focus:h,scale:i,aspect:r}}let f=_e((t-Oe.started)/420,0,1),p=1-Math.pow(1-f,3),y=new Map;for(let h of l){let d=Oe.from.get(h.layerId)||[0,0,0],b=h.offset.map((g,m)=>d[m]+(g-d[m])*p);y.set(h.layerId,b),Oe.current.set(h.layerId,b)}if(fe.phase==="reveal")for(let h of fe.previous)y.has(Number(h))||y.set(Number(h),fe.previousOffsets.get(Number(h))||[0,0,0]);for(let h of[...Oe.current.keys()])l.some(d=>d.layerId===h)||Oe.current.delete(h);return y}function hd(t,e,r){let s=Hs(t);L.targetFocus=[...s],L.targetOrthoScale=e,Oe.fit={focus:s,scale:e,aspect:r}}function pd(){if(L)if(M.mode==="layer"&&Oe.fit){let{scale:t,aspect:e}=Oe.fit;hd(Wt(),t,e)}else L.frame(bd())}function Po(t){let e=new Set([...t].map(Number));if(!(Sm(e,E.desiredCompareLayers)&&fe.phase!=="idle")){if(E.desiredCompareLayers=e,Sm(e,E.compareLayers)){fe.phase="idle",fe.previous.clear(),fe.target.clear();return}fe.phase="preload",fe.previous=new Set(E.compareLayers),fe.target=new Set(e),fe.previousOffsets=new Map(Oe.current),fe.started=performance.now()}}function Fd({snap:t=!0}={}){M.mode="layer";let e=new Set(E.desiredCompareLayers);E.compareLayers=e,fe.phase="idle",fe.previous.clear(),fe.target.clear(),Oe.key="",L.setAxis("z",!1),E.renderer?.resize(),Qr=Hy(performance.now()),t&&L.snap()}function sT(t){if(!(M.mode!=="layer"||fe.phase==="idle")){if(fe.phase==="preload"){fe.phase="reveal",fe.started=t,fe.previousOffsets=new Map(Oe.current),E.compareLayers=new Set(fe.target),Oe.key="";return}fe.phase==="reveal"&&t-fe.started>=Nm&&(E.compareLayers=new Set(fe.target),fe.phase="idle",fe.previous.clear(),fe.target.clear(),fe.previousOffsets.clear())}}function nT(t){if(M.mode!=="layer"||fe.phase!=="reveal")return null;let e=_e((t-fe.started)/Nm,0,1),r=e*e*(3-2*e),s=new Map;for(let n of fe.previous)s.set(Number(n),fe.target.has(Number(n))?1:1-r);for(let n of fe.target)s.set(Number(n),fe.previous.has(Number(n))?1:r);return s}function Sm(t,e){if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function Ld(){if(M.workspace==="schematic"){iT();return}if(M.workspace==="bom"){aT();return}if(M.workspace==="stackup")return;So.textContent=E.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Eo.textContent="Layers",Ao.textContent="Visibility and compare",de('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",de('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;Ms&&(Ms.innerHTML=t),Mt.innerHTML=`
    ${Ms?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,Ve.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,Je.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,He(),yT()}function aT(){So.textContent="BoM A0",Eo.textContent="Bill of Materials",Ao.textContent="Grouped procurement view",de('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",de('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=St?.payload?.counts||{};Mt.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,Ve.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,Je.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Ve.querySelector("#clear-selection")?.addEventListener("click",et)}function iT(){So.textContent=pe?"Schematic SVG DOM":J.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Eo.textContent="Pages",Ao.textContent=`${J.pages.length} hierarchy instances`,de('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",de('[data-panel="view"] .section-heading span').textContent="World navigation",Mt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${J.pages.map(t=>`
      <button class="page-row ${t.id===M.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${X(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,Ve.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,Je.innerHTML=`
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
    </div>`,Mt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Xt(t.dataset.page,!0))}),Mt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>io(t.dataset.pageAction))}),Ve.querySelector("#entity-search").addEventListener("input",t=>{cT(t.target.value)}),Ve.querySelector("#frame-selection").addEventListener("click",Xy),Ve.querySelector("#clear-selection").addEventListener("click",ta),Je.querySelector("#show-hierarchy").checked=z?.showHierarchy??!0,Je.querySelector("#show-hierarchy").addEventListener("change",t=>{z.showHierarchy=t.target.checked})}function Xt(t,e){let r=J.byId.get(t);!r||!z||(M.selectedPageId=r.id,M.selectedSchematicFeature=null,z.selectedPageId=r.id,z.selectedFeatureId=0,Lt.textContent=JSON.stringify(r,null,2),e&&z.framePage(r),Mt.querySelectorAll("[data-page]").forEach(s=>{s.classList.toggle("active",s.dataset.page===r.id)}))}function io(t){if(!z)return;if(t==="world"){z.frameWorld();return}let e=Math.max(0,J.pages.findIndex(s=>s.id===M.selectedPageId)),r=null;t==="previous"?r=J.pages[(e-1+J.pages.length)%J.pages.length]:t==="next"?r=J.pages[(e+1)%J.pages.length]:t==="parent"&&(r=J.byId.get(J.pages[e]?.parentId)),r&&Xt(r.id,!0)}function oT(t){if(!t||!z)return;if(ta(),t.kind==="page"&&t.pageId){Xt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=J.pages.find(a=>a.sheetInstancePath===t.sheetInstancePath)||J.byId.get(M.selectedPageId),r=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),s=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),n=J.pages.find(a=>{if(e&&a.parentId&&a.parentId!==e.id)return!1;let i=String(a.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&a.name===s})||J.pages.find(a=>{let i=String(a.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&a.name===s});n&&Xt(n.id,!0)}function cT(t){let e=Ve.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=J.pages.filter(a=>`${a.name} ${a.sheetPath}`.toLowerCase().includes(r)).slice(0,8),n=E.scene.nets.filter(a=>String(a.name).toLowerCase().includes(r)).slice(0,8);e.innerHTML=[...s.map(a=>`<button data-page="${a.id}"><b>${X(a.name)}</b><span>Page ${a.sheetNumber}</span></button>`),...n.map(a=>`<button data-schematic-net="${a.id}"><b>${X(a.name)}</b><span>${(J.manifest.netToPages?.[a.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(a=>{a.addEventListener("click",()=>Xt(a.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(a=>{a.addEventListener("click",()=>qy(Number(a.dataset.schematicNet),!0))})}function qy(t,e){let r=E.scene.nets.find(n=>Number(n.id)===t);if(!r||!z)return;M.activeNetId=t,M.selectedFeatureId=0,M.selectedSchematicFeature=null,z.selectedFeatureId=0,z.selectedFeatureKey="",z.selectedSourceId="",J.activeNetUid=r.uid,z.activeNetUid=r.uid,pe?.setHighlightedNet(r.uid),Lt.textContent=JSON.stringify(r,null,2),gt();let s=J.manifest.netToPages?.[r.uid]||[];e&&s.length&&Xt(s[0],!0)}function Wy(t,e=null){let r=E.scene.nets.find(s=>s.uid===t);r&&(M.activeNetId=Number(r.id),J.activeNetUid=r.uid,z&&(z.activeNetUid=r.uid,z.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),z.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",z.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),pe?.setHighlightedNet(r.uid),e&&(M.selectedSchematicFeature={...e,pageId:M.selectedPageId}),Lt.textContent=JSON.stringify(e?{...e,net:r}:r,null,2),gt())}function ta(){M.activeNetId=0,M.selectedFeatureId=0,M.selectedSchematicFeature=null,J.activeNetUid="",z&&(z.activeNetUid="",z.selectedFeatureId=0,z.selectedFeatureKey="",z.selectedSourceId=""),pe?.setSelection(null),pe?.setHighlightedNet(""),Lt.textContent="No object selected",gt()}function Xy(){let t=J.byId.get(M.selectedPageId);t?z.framePage(t):z.frameWorld()}function lT(t){M.selectedPageId=t.sheetInstancePath&&J.pages.find(s=>s.sheetInstancePath===t.sheetInstancePath)?.id||M.selectedPageId,M.selectedFeatureId=0,M.selectedSchematicFeature={...t,pageId:M.selectedPageId},t.anchor&&(M.selectionAnchor=t.anchor),z&&(z.selectedPageId=M.selectedPageId,z.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?E.scene.nets.find(s=>s.uid===t.netUid):null,r=t.reference?E.scene.componentFeatures.get(t.reference):null;r&&(M.selectedFeatureId=Number(r.featureId||0),St?.setSelectionByReference(t.reference,{scroll:M.workspace==="bom"})),Lt.textContent=JSON.stringify({...t,net:e,component:r},null,2),gt()}function dT(t){let{page:e,feature:r}=t;if(!r){M.selectedSchematicFeature=null,z.selectedFeatureId=0,Xt(e.id,!1),gt();return}let s=Number(r.id||0);if(M.selectedPageId=e.id,z.selectedPageId=e.id,z.selectedFeatureId=s,M.selectedSchematicFeature={...r,pageId:e.id},M.selectionAnchor=null,r.netUid){let n=E.scene.nets.find(a=>a.uid===r.netUid);if(n){qy(Number(n.id),!1),M.selectedSchematicFeature={...r,pageId:e.id},z.selectedFeatureId=s;return}}if(r.reference){let n=E.scene.componentFeatures.get(r.reference);if(n){Zr(Number(n.featureId),!1),M.selectedSchematicFeature={...r,pageId:e.id},z.selectedFeatureId=s;return}}M.activeNetId=0,M.selectedFeatureId=0,z.activeNetUid="",Lt.textContent=JSON.stringify({page:e.name,...r},null,2),gt()}function Ps(){let t=M.isolateNet,e=Ve?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let r=xe?.querySelector?.("[data-action=isolate]");r?.classList.toggle("active",t),r?.setAttribute("aria-pressed",String(t));let s=Je?.querySelector?.("#show-board");s&&(s.checked=Et());let n=Je?.querySelector?.("#show-components");n&&(n.checked=M.showComponents),mt()}function $y(){let t=new Set;for(let e of Yn())for(let r of Fo(e))t.add(r);return t}function Fo(t,e=E){let r=e.analytic?.analytic.netLayers(t);if(r?.size)return new Set(r);let s=new Set,n=e.scene.nets.find(i=>Number(i.id)===Number(t)),a=new Set(e.scene.copperLayers.map(i=>Number(i.id)));for(let i of Object.keys(n?.layerBoundsMm||{})){let o=Number(i);a.has(o)&&s.add(o)}if(!s.size){let i=new Map(e.scene.copperLayers.map(o=>[o.name,Number(o.id)]));for(let o of n?.metrics?.layers||[]){let c=i.get(o);c!=null&&s.add(c)}}return s}function Cr(){if(k){for(let e of Fe())Ro(e);return}let t=$y();Yy(t.size?t:E.preIsolation3dLayers,t.size?t:E.preIsolationCompareLayers),He()}function Yy(t,e){t&&(E.visible3dLayers=new Set(t)),e&&Jy(e)}function Jy(t){if(M.mode==="layer"){Po(t);return}E.compareLayers=new Set(t),E.desiredCompareLayers=new Set(t)}function Et(t=E){return Eu(M,t.visible3dLayers.size,t.scene.copperLayers.length)}function uT(t){M.isolateNet&&Cr();let e=t.netLayersFor;t.netLayersFor=null,e&&t===E&&e===M.activeNetId&&Lo()}function Qy(){if(k){W2();return}let t=Zo(E,"3d",M.isolateNet),e=Zo(E,"layer",M.isolateNet);t&&(E.visible3dLayers=t),e&&Jy(e),(t||e)&&E.renderer?.invalidate?.()}function Fs(t){let e=!!(t&&Os()),r=M.isolateNet;e&&!M.isolateNet&&!k&&(E.preIsolation3dLayers=new Set(E.visible3dLayers),E.preIsolationCompareLayers=new Set(E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers)),M.isolateNet=e,k||M.isolateNet?Cr():(E.preIsolation3dLayers||E.preIsolationCompareLayers)&&(Yy(E.preIsolation3dLayers,E.preIsolationCompareLayers),E.preIsolation3dLayers=null,E.preIsolationCompareLayers=null),Mu(M,r,e),Ps(),He()}function He(){Au(M,(k?Fe():[E]).every(s=>s.visible3dLayers.size>=s.scene.copperLayers.length)),(Ms||Mt).querySelectorAll("[data-mode]").forEach(s=>{let n=s.dataset.mode===M.mode;s.classList.toggle("active",n),s.setAttribute("aria-pressed",String(n))}),Je.querySelector("#show-board").checked=Et(),Je.querySelector("#show-components").checked=M.showComponents,Je.querySelector("#separation").value=M.separation;let t=Je.querySelector("#navigation-sensitivity");t&&(t.value=M.navigationSensitivity);let e=Mt.querySelector(".layer-list"),r=M.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;e.innerHTML=E.scene.copperLayers.map((s,n)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${s.id}" ${r.has(Number(s.id))?"checked":""}>
      <span class="swatch" style="background:${jo(Oo(s))}"></span>
      <span>${X(s.name)}</span><small>${n+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(s=>s.addEventListener("change",()=>{e0(Number(s.dataset.layer),s.checked)})),Ps()}function Zy(t){t==="layer"?Fd():(M.mode="3d",L.frame(Wt()),L.snap(),E.visibleTileIds=new Set),He()}function e0(t,e,r=null){if(k){let s=Number(t);t0(r),No(r==null?null:[r],n=>e?n.delete(s):n.add(s));return}if(Qo(E,M.mode,M.isolateNet),M.mode==="3d")e?E.visible3dLayers.add(t):E.visible3dLayers.delete(t),E.renderer?.invalidate?.();else{let s=new Set(E.desiredCompareLayers);e?s.add(t):s.delete(t),Po(s)}He()}function t0(t){t==null?k.preNetHiddenLayers.clear():k.preNetHiddenLayers.delete(String(t))}function r0(t,e=null){if(k){if(t0(e),t==="inner"){let s=e!=null?[k.placements.get(String(e))?.board].filter(Boolean):Fe();for(let n of s)n.analytic?.analytic?.ensureInnerSlices?.()}No(e==null?null:[e],(s,n)=>{let a=n?.scene.copperLayers||[];s.clear(),a.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===a.length-1)||t==="inner"&&o>0&&o<a.length-1||s.add(Number(i.id))})});return}Qo(E,M.mode,M.isolateNet);let r=M.mode==="3d"?E.visible3dLayers:new Set;r.clear();for(let[s,n]of E.scene.copperLayers.entries())(t==="all"||t==="outer"&&(s===0||s===E.scene.copperLayers.length-1)||t==="inner"&&s>0&&s<E.scene.copperLayers.length-1)&&r.add(Number(n.id));if(M.mode==="3d"){let s=E.analytic?.analytic;if(s?.hasInnerSlices){let n=s.outerLayerIds;(!n||[...r].some(a=>!n.has(a)))&&s.ensureInnerSlices()}E.renderer?.invalidate?.()}else Po(r);He()}function s0(t){Su(M,t,()=>Fs(!1)),He()}function n0(t){M.showComponents=!!t,M.savedShowComponents=M.showComponents,Ps()}function fT(t){M.showPlaceholders=!!t;for(let e of k?Fe():[E])e.renderer?.setPlaceholdersVisible(M.showPlaceholders);mt()}function hT(t){M.showVias=!!t;for(let e of k?Fe():[E])jd(e);mt()}function jd(t){let e=t.analytic;e&&(e.analytic.setViasHidden(!M.showVias),!(M.showVias||e.viasRead)&&(e.viasRead=!0,yg(e).then(r=>{t.analytic===e&&e.analytic.markVias(r)})))}function pT(){let t=new Set((E.scene?.layers||[]).map(s=>String(s.name))),e=new Set(M.hiddenBoardLayers),r=s=>{let n=(E.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===s),a=n?.color||n?.material?.baseColor;return a?jo(a):M2[s]};return k2.filter(s=>!t.size||t.has(s.name)).map(s=>({...s,color:r(s.role),visible:!e.has(`${s.role}:${s.side}`)}))}function bT(t,e,r){let s=`${t}:${e}`,n=new Set(M.hiddenBoardLayers);r?n.delete(s):n.add(s),M.hiddenBoardLayers=[...n];for(let a of k?Fe():[E])a.renderer?.setHiddenBoardLayers(M.hiddenBoardLayers);mt()}function gT(t){M.realisticColors=!!t;for(let e of k?Fe():[E])Ls(e);mt()}function mT(t){M.appearance=og(M.appearance,t);for(let e of k?Fe():[E])e.renderer&&(e.renderer.stackupLooks=Kl(e.stackup,M.appearance)),Ls(e);mt()}function Ls(t=E){if(!t.renderer)return;let e=new Map(t.scene.layers.map(r=>[Number(r.id),r]));for(let r of t.renderer.entries)r.kind==="copper"&&(r.color=mo(e.get(Number(r.layerId)),t));t.renderer.copperColors=new Map([...e].map(([r,s])=>[r,mo(s,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(Ly(VA,[...Fy(t).slice(0,3),.78],Rs(t))),t.scene.copperRealism=Rs(t)}function a0(t,e=null){if(k){$2(_e(Number(t)||0,0,1),e);return}M.separation=_e(Number(t)||0,0,1),mt()}function i0(t){let e=ba(t);M.navigationSensitivity=e,L?.setNavigationSensitivity(e),E2(e);let r=Je?.querySelector("#navigation-sensitivity");r&&(r.value=e),mt()}function yT(){(Ms||Mt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Zy(e.dataset.mode)})),Mt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{r0(e.dataset.preset)})),Je.querySelector("#show-board").addEventListener("change",e=>{s0(e.target.checked)}),Je.querySelector("#show-components").addEventListener("change",e=>{n0(e.target.checked)}),Je.querySelector("#separation").addEventListener("input",e=>{a0(e.target.value)}),Je.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{i0(e.target.value)}),Ve.querySelector("#clear-selection").addEventListener("click",et),Ve.querySelector("#isolate-net").addEventListener("click",()=>{Fs(!M.isolateNet)}),Ve.querySelector("#frame-selection").addEventListener("click",Kd),Ve.querySelector("#show-net-layers").addEventListener("click",Lo);let t=Ve.querySelector("#entity-search");t.addEventListener("input",()=>c0(t.value))}function o0(){Yr(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,r=M.activeTab===e&&!qt.classList.contains("panel-collapsed");M.activeTab=e,qt.classList.toggle("panel-collapsed",r),Yr(".rail-tab").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.tab===e)}),Yr(".tab-panel").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.panel===e)})}))}function Lo(){if(k){q2();return}let t=M.activeNetId?Fo(M.activeNetId):$y();E.netLayersFor=t.size?null:M.activeNetId,t.size&&(Tu(E,M.mode,M.isolateNet,M.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers),M.mode==="3d"?(E.visible3dLayers=t,E.renderer?.invalidate?.()):Po(t),He())}function c0(t){let e=Ve.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=E.scene.nets.filter(a=>String(a.name).toLowerCase().includes(r)).slice(0,8),n=[...E.scene.componentFeatures.values()].filter(a=>!E.hiddenComponents.has(String(a.designator||""))&&`${a.designator} ${a.value} ${a.footprint}`.toLowerCase().includes(r)).slice(0,6);e.innerHTML=[...s.map(a=>`<button data-net="${a.id}"><b>${X(a.name)}</b><span>${X(a.netClass||"")}</span></button>`),...n.map(a=>`<button data-feature="${a.featureId}"><b>${X(a.designator)}</b><span>${X(a.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(a=>{a.addEventListener("click",()=>Ud(Number(a.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(a=>{a.addEventListener("click",()=>Zr(Number(a.dataset.feature),!0))})}function Ud(t,e){e&&(M.selectionAnchor=null),M.activeNetId=t,M.selectedFeatureId=0;let r=E.scene.nets.find(s=>Number(s.id)===t);M.workspace==="schematic"&&r&&z&&(J.activeNetUid=r.uid,z.activeNetUid=r.uid),Od(),Lt.textContent=JSON.stringify(r||{},null,2),gt(),M.isolateNet&&Cr(),e&&r?.boundsMm&&L.frame(zd(Bd(rs(r.boundsMm)))),Co(My(r))}function Zr(t,e=!1){let r=E.scene.features.get(t);if(r?.kind==="component"&&ya(Ns(r),E.hiddenComponents))return;e&&(M.selectionAnchor=null),M.selectedFeatureId=t,M.activeNetId=Number(r?.netId||0);let s=Ns(r);s&&St?.setSelectionByReference(s,{scroll:M.workspace==="bom"});let n=Sy(r);n?.kind==="net"||n?.kind==="terminal"&&M.activeNetId?Od():Ey(),Lt.textContent=r?JSON.stringify(r,null,2):"No object selected",gt(),M.isolateNet&&M.activeNetId&&Cr(),e&&r?.bounds&&Gd(r),Co(n)}function Dd(t,e=!1){if(ya(t,E.hiddenComponents))return;let r=E.scene.componentFeatures.get(t);if(St?.setSelectionByReference(t,{scroll:M.workspace==="bom"}),!r?.featureId)return;Ey(),Zr(Number(r.featureId),!1);let s=wT(t);if(s){let{page:n,feature:a}=s;M.selectedPageId=n.id,M.selectedSchematicFeature={...a,pageId:n.id},z&&(z.selectedPageId=n.id,z.selectedFeatureId=Number(a.id||0)),pe?.setSelection?.({kind:"component",featureKey:a.stableKey||"",sheetInstancePath:a.sheetInstancePath||n.sheetInstancePath||"",sourceId:a.sourceId||a.uuid||"",reference:t,feature:a,pageId:n.id}),e&&M.workspace==="schematic"&&(Xt(n.id,!0),pe?.frameSelection?.())}if(e&&M.workspace==="pcb"){let n=E.scene.features.get(Number(r.featureId));n?.bounds&&Gd(n,!0)}gt()}function Ns(t){return t?.designator||t?.reference||t?.componentDesignator||""}function l0(t=E){return yu(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function d0(t){E.hiddenComponentRequest=t;let e=$o(t,l0());E.hiddenComponents=e.hiddenReferences,E.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),E.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let r=Ns(E.scene.features.get(M.selectedFeatureId));ya(r,E.hiddenComponents)&&et();let s=Ve.querySelector("input");return s?.value&&c0(s.value),e}function zd(t,e=[...Qr.keys()]){if(M.mode!=="layer"||!t)return t;let r=[];for(let s of e){let n=Qr.get(Number(s));n&&r.push([t[0]+n[0],t[1]+n[1],0,t[3]+n[0],t[4]+n[1],0])}return r.length?ss(r):t}function Gd(t,e=!1){if(!t?.bounds)return;let r=Bd(t.bounds),s=e||t.kind==="component"||!!Ns(t);if(M.mode==="layer"){let n=E.scene.copperLayers,a=(r[2]+r[5])*.5<0?n[n.length-1]:n[0];L.frame(zd(r,s&&a?[Number(a.id)]:void 0));return}if(s){let a=(r[2]+r[5])*.5<0,i=L.isBelow();a!==i&&L.setAxis("z",a)}L.frame(r)}function wT(t){if(!t||!z?.featuresByPage)return null;let e=J.byId.get(M.selectedPageId),r=[...e?[e]:[],...(J.pages||[]).filter(n=>n.id!==e?.id)],s=n=>{let a=String(n.kind||"").toLowerCase();return a==="component"||a==="symbol_body"||a==="symbol_instance"?0:a==="symbol_reference"?1:a.startsWith("pin")?2:3};for(let n of r){let a=(z.featuresByPage[n.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>s(i)-s(o));if(a.length)return{page:n,feature:a[0]}}return null}function et(){M.activeNetId=0,M.selectedFeatureId=0,M.selectedSchematicFeature=null,M.selectionAnchor=null;let t=Os(),e=M.isolateNet;t?(Qy(),e?Cr():He()):(e&&Fs(!1),Ay()),J.activeNetUid="",z&&(z.activeNetUid=""),pe?.setSelection(null),pe?.setHighlightedNet(""),Lt.textContent="No object selected",St?.clearSelection?.(),gt(),Co(null)}function oo(t){return`<div class="selection-properties">${t.map(([e,r])=>`
    <div class="selection-property">
      <small>${X(e)}</small>
      <strong title="${X(String(r))}">${X(String(r))}</strong>
    </div>`).join("")}</div>`}function vo(t,e,r){return`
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
      <div class="selection-card-title"><small>${X(t)}</small><strong>${X(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function vT(t){let r=(E.topology.net_details?.[t.uid]||{}).terminals||[],s=t.metrics||{},n=Number(s.traceLengthMm||0).toFixed(2),a=s.objectCounts?.via||0,i=r.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",u=r.length?r.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${X(f.designator)}" data-pin="${X(f.pin)}">
        <span class="refdes-col"><strong>${X(f.designator)}</strong></span>
        <span class="pin-col">Pin ${X(f.pin)}</span>
        <span class="val-col" title="${X(f.value||"")}">${X(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${vo("Net",t.name,c)}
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
          ${(s.layers||[]).length?s.layers.map(f=>`<span class="layer-badge">${X(f)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${u}
        </div>
      </div>
    </div>`}function xT(t,e=null){let r=Md(t.designator),s=r?r.value:t.value||"Not specified",n=r?r.footprint:t.footprint||"Not specified",a=r?.parameters||{},i=a.Manufacturer||a.Mfr||"",o=a["Manufacturer Part Number"]||a.MPN||a["Part Number"]||"",c=a.kicad_dnp==="true"||a.DNP==="true"||a.kicad_in_bom==="false",l="";(i||o)&&(l=`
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
      </div>`);let u="";return e&&(u=`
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
    ${vo("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${oo([["Value",s],["Footprint",n.split(":").pop()||n]])}
      ${l}
      ${u}
    </div>`}function kT(t,e){let r=String(t.kind||"").toLowerCase(),s=r.startsWith("pin");if(r==="component"||r.includes("symbol"))return`
      ${vo("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${oo([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${oo([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let a=s?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${vo(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${oo(a)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${s?"Pin UUID":"UUID"}</strong></span>
          <span title="${X(t.uuid||t.sourceId||"")}">${X(t.uuid||t.sourceId||"-")}</span>
          <span title="${X(t.objectId||"")}">${X(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${X(e?.name||"Unknown")}</span>
          <span title="${X(t.sheetInstancePath||"")}">${X(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function gt(){if(mt(),M.workspace==="bom"){xe.hidden=!0,xe.innerHTML="";return}let t=E.scene.features.get(M.selectedFeatureId),e=t?.kind==="component"?t:null,r=M.workspace==="schematic"?M.selectedSchematicFeature:null,s=r?J.byId.get(r.pageId):null,n=M.activeNetId?E.scene.nets.find(f=>Number(f.id)===M.activeNetId):null;if(!n&&r&&(r.netUid?n=E.scene.nets.find(f=>f.uid===r.netUid):r.netName&&(n=Fr(E.scene.nets,r.netName))),!e&&r){let f=r.reference||r.componentDesignator||r.designator;f&&(e=E.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!n&&!r){xe.hidden=!0,xe.innerHTML="";return}let a="";if(n)a=vT(n);else if(e){let f=r?.kind?.startsWith("pin")?r:null;a=xT(e,f)}else r&&(a=kT(r,s));xe.innerHTML=`
    ${a}
    <div class="selection-card-actions">
      ${n?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${M.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,xe.hidden=!1;let i=M.workspace==="schematic"?nt:K,o=M.selectionAnchor,c=xe.offsetWidth||360,l=xe.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),p=Math.max(16,i.clientHeight-l-24);xe.style.left=`${_e(o.x+18,16,f)}px`,xe.style.top=`${_e(o.y+18,16,p)}px`}else xe.style.left="20px",xe.style.top="20px";if(xe.querySelector(".selection-card-close").addEventListener("click",et),xe.querySelector("[data-action=frame]").addEventListener("click",Kd),n){let f=xe.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{Fs(!M.isolateNet)});let p=xe.querySelector("[data-action=net-layers]");p&&p.addEventListener("click",Lo),xe.querySelectorAll(".pin-row-interactive").forEach(y=>{y.addEventListener("click",()=>{let h=y.dataset.ref,d=y.dataset.pin;if(!h)return;let m=((E.topology.net_details?.[n.uid]||{}).terminals||[]).find(v=>v.designator===h&&v.pin===d),w=_2(m);w?Zr(w,!0):Dd(h,!0)})})}let u=xe.querySelector(".net-ref-interactive");u&&u.addEventListener("click",()=>{let f=u.dataset.netName;if(!f)return;let p=Fr(E.scene.nets,f);p&&Ud(Number(p.id),!0)})}function Kd(){if(M.workspace==="schematic"){Xy();return}let t=E.scene.features.get(M.selectedFeatureId);if(t?.bounds)Gd(t);else{let e=E.scene.nets.find(r=>Number(r.id)===M.activeNetId);e?.boundsMm&&L.frame(zd(Bd(rs(e.boundsMm))))}}function Em(t){let e=K.getBoundingClientRect(),r=Math.max(1,e.width||K.clientWidth||1),s=Math.max(1,e.height||K.clientHeight||1),n=(t.clientX-e.left)/r*2-1,a=1-(t.clientY-e.top)/s*2;return{ndcX:n,ndcY:a,width:r,height:s}}function bd(){return k&&k.bounds||Wt()}function ro(t){return t.pointerType==="touch"&&!t.isPrimary}function xo(){M.mode==="3d"&&kd?.show(performance.now(),L.pivot())}function u0(t){kd?.update(t,M.dragging&&M.mode==="3d",e=>M.mode==="3d"&&ye?sn(ye.matrix,e??L.focus,{x:0,y:0,width:K.clientWidth,height:K.clientHeight}):null)}function f0(){de("#fit-view")?.addEventListener("click",pd),K.addEventListener("contextmenu",t=>t.preventDefault()),K.addEventListener("pointerdown",t=>{if(!ro(t)){if(k){k.framed=!0;let r=t.button===0&&k.routeMode&&k.move.allowed&&!t.shiftKey?Nd(t):null;if(r){gy(t,{harness:r.tube.harness,kind:"segment",id:r.tube.id,fromMm:r.pointMm}),K.setPointerCapture(t.pointerId);return}}if(M.dragging=!0,M.lastX=t.clientX,M.lastY=t.clientY,M.pointerStartX=t.clientX,M.pointerStartY=t.clientY,M.dragMode=M.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",M.dragMode==="orbit"&&L){let{ndcX:e,ndcY:r,width:s,height:n}=Em(t);L.beginOrbitPivot(e,r,s,n,M.mode==="layer",bd())}else L?.clearOrbitPivot?.();K.setPointerCapture(t.pointerId)}}),K.addEventListener("pointermove",t=>{if(ro(t)||k?.harnessDrag&&my(t))return;if(!M.dragging){vA(t);return}let e=t.clientX-M.lastX,r=t.clientY-M.lastY;M.lastX=t.clientX,M.lastY=t.clientY,M.dragMode==="pan"?L.pan(e,r,K.clientHeight,M.mode==="layer"):L.orbit(e,r),Math.hypot(t.clientX-M.pointerStartX,t.clientY-M.pointerStartY)>=3&&xo()}),K.addEventListener("pointerup",async t=>{if(!ro(t)){if(k?.harnessDrag){wy(t),K.hasPointerCapture?.(t.pointerId)&&K.releasePointerCapture(t.pointerId);return}M.dragging=!1,L?.clearOrbitPivot?.(),K.releasePointerCapture(t.pointerId),!(Math.hypot(t.clientX-M.pointerStartX,t.clientY-M.pointerStartY)>=3)&&M.clickSelect&&(t.button===0?await Im(t):t.button===2&&await AT(t))}}),K.addEventListener("pointercancel",t=>{ro(t)||(Bs(),M.dragging=!1,L?.clearOrbitPivot?.())}),K.addEventListener("dblclick",async t=>{M.clickSelect&&(k?.harnessClicked||(await Im(t),M.selectedFeatureId||M.activeNetId?Kd():pd()))}),K.addEventListener("wheel",t=>{if(!L)return;k&&(k.framed=!0),t.preventDefault();let e=M.mode==="layer",r=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,K.clientHeight):1,s=t.deltaX*r,n=t.deltaY*r,{ndcX:a,ndcY:i,width:o,height:c}=Em(t),l=bd(),u=l?(l[2]+l[5])*.5:0;if(t.ctrlKey){L.dollyAt(n*3.5,a,i,o,c,e,u);return}if(t.shiftKey||Math.abs(s)>.5&&Math.abs(s)>Math.abs(n)*.35){let f=t.shiftKey&&Math.abs(s)<.5?-n:-s,p=t.shiftKey&&Math.abs(s)<.5?0:-n;L.pan(f,p,K.clientHeight,e),xo()}else L.dollyAt(n,a,i,o,c,e,u)},{passive:!1}),window.addEventListener("keydown",y0),MT()}function MT(){let t=!1,e,r,s=0,n=0;xe.addEventListener("pointerdown",a=>{if(!a.target.closest(".selection-card-head")||a.target.closest(".selection-card-close"))return;t=!0,xe.classList.add("dragging");let o=xe.getBoundingClientRect();s=o.left,n=o.top,e=a.clientX,r=a.clientY,xe.setPointerCapture(a.pointerId),a.stopPropagation()}),xe.addEventListener("pointermove",a=>{if(!t)return;let i=a.clientX-e,o=a.clientY-r,c=M.workspace==="schematic"?nt:K,l=xe.offsetWidth||360,u=xe.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),p=Math.max(16,c.clientHeight-u-24),y=_e(s+i,16,f),h=_e(n+o,16,p);xe.style.left=`${y}px`,xe.style.top=`${h}px`,M.selectionAnchor={x:y-18,y:h-18},a.stopPropagation()}),xe.addEventListener("pointerup",a=>{t&&(t=!1,xe.classList.remove("dragging"),xe.releasePointerCapture(a.pointerId),a.stopPropagation())})}function ST(){Yr("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>h0(t.dataset.workspace))})}function h0(t){if(t==="schematic"&&!z||t==="bom"&&!St)return;M.workspace=t,qt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),qt.classList.add(`workspace-${t}`),(t==="schematic"&&(M.activeTab==="view"||M.activeTab==="inspect"||M.activeTab==="stats")||t==="bom"||t==="stackup")&&ko("layers");let e=de('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let r=t==="schematic",s=t==="bom",n=t==="stackup";if(K.hidden=r||s||n,nt&&(nt.hidden=!r),co&&(co.hidden=!r||!pe),lo&&(lo.hidden=!r),uo&&(uo.hidden=!s),ot&&(ot.hidden=!n),ve.hidden=r||s||n,cd&&(cd.hidden=r||s||n),Hn.hidden=r||s||n,Wn&&(Wn.hidden=!r),Yr("[data-workspace]").forEach(a=>{a.classList.toggle("active",a.dataset.workspace===t)}),Mo.textContent=s?"Semantic BoM active":r?pe?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":n?"Layer Stackup active":"WebGPU semantic glTF active",r&&!J.fitted&&(z.resize(),z.frameWorld(),J.fitted=!0),!r&&!s&&!n&&(E.renderer?.resize(),M.mode==="layer"&&Fd()),n)try{BT()}catch(a){console.error("Failed to render stackup workspace",a),ot&&(ot.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${X(a?.message||String(a))}
          </div>
        `)}Ld(),gt()}function ET(){nt.addEventListener("pointerdown",t=>{pe?.worldActive||pe?.active||(M.schematicDragging=!0,M.schematicLastX=t.clientX,M.schematicLastY=t.clientY,M.schematicStartX=t.clientX,M.schematicStartY=t.clientY,nt.setPointerCapture(t.pointerId))}),nt.addEventListener("pointermove",t=>{if(pe?.worldActive||pe?.active||!M.schematicDragging||!z)return;let e=t.clientX-M.schematicLastX,r=t.clientY-M.schematicLastY;M.schematicLastX=t.clientX,M.schematicLastY=t.clientY,z.pan(e,r)}),nt.addEventListener("pointerup",async t=>{if(!(pe?.worldActive||pe?.active)&&(M.schematicDragging=!1,nt.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-M.schematicStartX,t.clientY-M.schematicStartY)<3)){let e=await z.pickFeature(t.clientX,t.clientY);e?dT(e):ta()}}),nt.addEventListener("dblclick",t=>{if(pe?.worldActive||pe?.active)return;let e=z.hitPage(t.clientX,t.clientY);e&&Xt(e.id,!0)}),nt.addEventListener("wheel",t=>{pe?.worldActive||pe?.active||(t.preventDefault(),z.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Am(t,e=11,r=32){let s=_r(t,ut),n=_r([t[0]+1e-4,t[1],t[2]],ut),a=_r([t[0],t[1]+1e-4,t[2]],ut);if(!s||!n||!a)return null;let i=Math.max(Math.hypot(n.x-s.x,n.y-s.y),Math.hypot(a.x-s.x,a.y-s.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<r;l++){let u=2*Math.PI*l/r,f=_r([t[0]+o*Math.cos(u),t[1]+o*Math.sin(u),t[2]],ut);if(!f)return null;c.push(f)}return{centre:s,ring:c}}function id(t,e){if(!ye||!K)return null;let r=K.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,n=1-(e-r.top)/r.height*2;return Zc(ye.matrix,s,n)}var Tm=0;async function Im(t){if(!Vd())return;let e=++Tm,r=K.getBoundingClientRect();M.selectionAnchor={x:t.clientX-r.left,y:t.clientY-r.top};let s=await p0(t);if(e===Tm){if(k){let n=s.kind==="tube"?s.tube:s.occurrenceKey==null&&s.kind!=="analytic"?Nd(t)?.tube:null;k.harnessClicked=!!n,n?by({harness:n.harness,kind:n.strand?"wire":"segment",id:n.strand??n.id},t.shiftKey):G2(s);return}(s.kind==="feature"||s.kind==="board")&&(M.selectedOccurrence=s.occurrenceIndex),s.featureId?Zr(s.featureId,!0):et()}}async function AT(t){if(!Vd()||!po)return;let e=await p0(t),r=k?k.placements.get(e.occurrenceKey)?.board:E;if(!r)return;let s=r.scene.features.get(e.featureId),n=Ns(s),a=n?Md(n,r):null;po({clientX:t.clientX,clientY:t.clientY,reference:n||void 0,value:String(a?.value||s?.value||"")||void 0})}function Vd(){return!!(ye&&(k||E.renderer&&Ft))}function p0(t){let e=K.getBoundingClientRect();return b0((t.clientX-e.left)*K.width/e.width,(t.clientY-e.top)*K.height/e.height)}async function b0(t,e){if(k){let s=await z2(t,e);if(s?.kind!=="analytic"||!s.renderer)return s;let n=Fe().find(i=>i.renderer===s.renderer);if(!n?.analytic)return s;let a=await Vi(n.analytic,s.operationIndex)||await Wl(n.analytic,s.operationIndex,n.scene);return{...s,featureId:a||null}}let r=await TT(t,e);if(r?.kind==="analytic"&&E.analytic){let s=await Vi(E.analytic,r.operationIndex)||await Wl(E.analytic,r.operationIndex,E.scene);return{...r,featureId:s||null}}return r}function TT(t,e){return E.renderer.pick(ye,t,e,Ft)}async function g0(t,e){if(!Vd())return null;let r=K.getBoundingClientRect(),s=await b0((t-r.left)*K.width/r.width,(e-r.top)*K.height/r.height),n=k?k.placements.get(s.occurrenceKey)?.board:E,a=s.featureId&&n?Sy(n.scene.features.get(s.featureId),n):null;return{...s,renderer:void 0,selection:a}}function m0(t,e,r){let s=t.scene.componentFeatures.get(String(e)),n=s?t.scene.features.get(Number(s.featureId))?.bounds:null;if(!n)return null;let a=n[2]+n[5]>=0;return r([(n[0]+n[3])/2,(n[1]+n[4])/2,a?n[5]:n[2]])}function _r(t,e){if(!ye)return null;let r=sn(ye.matrix,Ic(e,t),ye.viewport);if(!r)return null;let s=K.getBoundingClientRect();return{x:s.left+r.x*s.width/K.width,y:s.top+r.y*s.height/K.height}}function IT(t,e){if(!k||!K)return null;let r=To()||K.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,n=1-(e-r.top)/r.height*2,a=(ye?.matrix?Zc(ye.matrix,s,n):null)||gp(L,s,n,r.width/Math.max(r.height,1)),i=k.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=mp(i,a);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/Td),normal:o.normal,toCamera:a.direction.map(c=>-c)}:null}function y0(t){if(!Nr())return;if(Pu(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(Fu(t))return;let e=t.key.toLowerCase();if(M.workspace==="schematic"){if(e==="/")t.preventDefault(),ko("search"),Ve.querySelector("#entity-search")?.focus();else if(e==="escape")J.activeNetUid?(J.activeNetUid="",M.activeNetId=0,z.activeNetUid="",pe?.setHighlightedNet(""),gt()):ta();else if(e==="~"||t.key==="~"){t.preventDefault();let r=M.selectedSchematicFeature?.netUid;r&&(J.activeNetUid===r?(J.activeNetUid="",M.activeNetId=0,z.activeNetUid="",pe?.setHighlightedNet("")):Wy(r,M.selectedSchematicFeature))}else if(e==="home")z?.frameWorld();else if(e==="[")io("previous");else if(e==="]")io("next");else if(e==="n"){t.preventDefault();let r=z?.cycleNetIntrasheetLink(t.shiftKey?-1:1);r?.pageId&&(M.selectedPageId=r.pageId,z.selectedPageId=r.pageId,v0())}else if(t.altKey&&e==="arrowup")io("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;z?.pan(r,s)}return}if(k&&gA(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),ko("search"),Ve.querySelector("#entity-search").focus();else if(e==="escape")et();else if(e==="i"&&M.workspace==="pcb"&&Os())t.preventDefault(),Fs(!M.isolateNet);else if(e==="home")pd();else if(e==="`")By(!M.showStats);else if(e==="5"&&M.mode==="3d")RT();else if(["x","y","z"].includes(e))L.setAxis(e,t.shiftKey);else if(e==="f"&&!k)L.flip();else if(e==="r")L.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let r=E.scene.features.get(M.selectedFeatureId);r?.bounds&&L.setFocus([(r.bounds[0]+r.bounds[3])/2,(r.bounds[1]+r.bounds[4])/2,(r.bounds[2]+r.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;L.pan(r,s,K.clientHeight,M.mode==="layer"),xo()}}function ko(t){M.activeTab=t,qt.classList.remove("panel-collapsed"),Yr(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Yr(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var gd=NaN,md=NaN,yd="",ft=null,Rr=!1,As=!1,Vn=96,_T={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function RT(){!L||M.mode==="layer"||L.setOrthographic(!L.orthographic)}function ks(){if(!ve||!L)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(Vn*t),r=ft?`${ft.axis}:${ft.sign}`:"",s=`${t}|${r}|${Rr?1:0}|${As?1:0}`;if(L.azimuth===gd&&L.polar===md&&ve.width===e&&ve.height===e&&s===yd)return;(ve.width!==e||ve.height!==e)&&(ve.width=e,ve.height=e),gd=L.azimuth,md=L.polar,yd=s;let n=ve.getContext("2d");n.setTransform(t,0,0,t,0,0),n.clearRect(0,0,Vn,Vn);let a=Vn/2,i=Vn/2,o=31;n.beginPath(),n.arc(a,i,44,0,Math.PI*2),n.fillStyle=As?"rgba(15, 23, 42, 0.42)":Rr?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",n.fill(),n.lineWidth=1,n.strokeStyle=As||Rr?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",n.stroke();let c=L.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],u=[];for(let h of l)for(let d of[-1,1]){let b=h.vector.map(v=>v*d),g=od(b,c.right),m=-od(b,c.up),w=od(b,c.back);u.push({...h,sign:d,depth:w,point:[a+g*o,i+m*o]})}let f=u.sort((h,d)=>h.depth-d.depth),p=!1,y=()=>{p||(p=!0,n.beginPath(),n.arc(a,i,2.5,0,Math.PI*2),n.fillStyle="rgba(226, 232, 240, 0.72)",n.fill())};fo=[];for(let h of f){h.depth>=0&&y();let d=h.sign===1,b=!!(ft&&ft.axis===h.axis&&ft.sign===h.sign),g=_e((h.depth+1)*.5,0,1),m=(d?10.5:8.2)+(b?1.4:0),w=h.point[0]-a,v=h.point[1]-i,x=Math.hypot(w,v);if(x>m*.5&&(d||b||h.depth>.1)){let S=Math.max(0,x-m+1),T=a+w/x*S,R=i+v/x*S;n.save(),n.beginPath(),n.moveTo(a,i),n.lineTo(T,R),n.lineCap="round",n.strokeStyle=h.color,n.lineWidth=d?b?2.8:2.3:1.4,n.globalAlpha=d?.55+g*.45:b?.75:.32*g,n.stroke(),n.restore()}n.save(),n.beginPath(),n.arc(h.point[0],h.point[1],m,0,Math.PI*2),d?(n.globalAlpha=.62+g*.38,n.fillStyle=h.color,n.fill(),n.lineWidth=b?2:1.25,n.strokeStyle=b?"#ffffff":"rgba(15, 23, 42, 0.42)",n.stroke()):(n.globalAlpha=b?.95:.48+g*.42,n.fillStyle=b?h.color:"rgba(15, 23, 42, 0.72)",n.fill(),n.lineWidth=b?2:1.75,n.strokeStyle=b?"#ffffff":h.color,n.stroke()),n.restore();let A=!d&&(b||h.depth>.35);(d||A)&&(n.save(),n.fillStyle="#ffffff",n.font=d?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",n.textAlign="center",n.textBaseline="middle",n.globalAlpha=d?.72+g*.28:b?1:.9,n.fillText(d?h.label:`-${h.label}`,h.point[0],h.point[1]+.5),n.restore()),fo.push({...h,radius:m+4})}y()}function _m(t){let e=ve.getBoundingClientRect(),r=t.clientX-e.left,s=t.clientY-e.top,n=null;for(let a of fo){let i=Math.hypot(r-a.point[0],s-a.point[1]);i>a.radius||(!n||a.depth>n.item.depth+.05||Math.abs(a.depth-n.item.depth)<=.05&&i<n.dist)&&(n={item:a,dist:i})}return n?.item||null}function w0(){if(!ve||ve.dataset.bound==="true")return;ve.dataset.bound="true";let t=!1,e=!1,r=0,s=0,n=0,a=0;ve.addEventListener("pointerenter",()=>{Rr=!0,ks()}),ve.addEventListener("pointerleave",()=>{t||(Rr=!1,ft=null,ve.classList.remove("axis-hover"),ve.title="Click an axis to align \xB7 drag to orbit",ks())}),ve.addEventListener("pointerdown",o=>{o.button!==0||!L||(o.stopPropagation(),t=!0,e=!1,r=n=o.clientX,s=a=o.clientY,Rr=!0,ve.setPointerCapture?.(o.pointerId))}),ve.addEventListener("pointermove",o=>{if(t&&L){let u=o.clientX-n,f=o.clientY-a;n=o.clientX,a=o.clientY,!e&&Math.hypot(o.clientX-r,o.clientY-s)>=3&&(e=!0,As=!0,ft=null,ve.classList.remove("axis-hover"),ve.classList.add("dragging"),L.clearOrbitPivot(),M.dragging=!0),e&&(k&&(k.framed=!0),M.mode==="layer"?L.pan(u,f,K.clientHeight,!0):L.orbit(u,f),xo());return}let c=_m(o);(c?.axis!==ft?.axis||c?.sign!==ft?.sign)&&(ft=c?{axis:c.axis,sign:c.sign}:null,ve.classList.toggle("axis-hover",!!c),ve.title=c?`${_T[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",ks())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,As=!1,M.dragging=!1,ve.classList.remove("dragging"),ve.hasPointerCapture?.(o.pointerId)&&ve.releasePointerCapture(o.pointerId);let u=ve.getBoundingClientRect(),f=!c&&o.clientX>=u.left&&o.clientX<=u.right&&o.clientY>=u.top&&o.clientY<=u.bottom;if(Rr=f,f||(ft=null,ve.classList.remove("axis-hover")),!c&&!l&&L){let p=_m(o);if(p){k&&(k.framed=!0);let y=p.sign<0,h=L.isAlignedWith(p.axis,y);L.setAxis(p.axis,h?!y:y)}}ks()};ve.addEventListener("pointerup",o=>i(o,!1)),ve.addEventListener("pointercancel",o=>i(o,!0))}function NT(){if(M.mode!=="layer"||!ye){Hn.firstChild&&(Hn.textContent="");return}let t=Wt(),e=Ry();Hn.innerHTML=E.scene.copperLayers.filter(r=>e.has(Number(r.id))).map(r=>{let s=Qr.get(Number(r.id))||[0,0,0],n=CT([t[0]+s[0],t[4]+s[1],0],ye.matrix,K.clientWidth,K.clientHeight);return!n||n[0]<-100||n[0]>K.clientWidth+100||n[1]<-100||n[1]>K.clientHeight+100?"":`<span style="left:${n[0]}px;top:${n[1]}px">${X(r.name)}</span>`}).join("")}function v0(){if(M.workspace!=="schematic"||!z){Wn.innerHTML="";return}Wn.innerHTML=J.visiblePages.filter(t=>z.pagePixelWidth(t)>120).map(t=>{let[e,r]=z.worldToScreen(t.worldX+8*z.scale,t.worldY-6*z.scale),s=t.id===M.selectedPageId,a=J.activeNetUid&&t.netUids.includes(J.activeNetUid)?"#18ef52":s?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${r}px;border-left-color:${a}">
        <strong>${X(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function CT(t,e,r,s){let n=t[0],a=t[1],i=t[2],o=e[0]*n+e[4]*a+e[8]*i+e[12],c=e[1]*n+e[5]*a+e[9]*i+e[13],l=e[3]*n+e[7]*a+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*r,(.5-c/l*.5)*s]}function od(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function wd(t,e){M.frameSamples.push({intervalMs:t,cpuMs:e}),M.frameSamples.length>180&&M.frameSamples.shift()}function Rm(t,e){if(!t.length)return 0;let r=[...t].sort((s,n)=>s-n);return r[Math.min(r.length-1,Math.floor((r.length-1)*e))]}function vd(t){if(!so||(M.frames+=1,t-M.fpsAt<=500))return;M.fps=M.frames*1e3/(t-M.fpsAt);let e=M.frameSamples;if(M.frameIntervalMs=e.length?e.reduce((a,i)=>a+i.intervalMs,0)/e.length:0,M.frameCpuMs=e.length?e.reduce((a,i)=>a+i.cpuMs,0)/e.length:0,M.frameIntervalP95Ms=Rm(e.map(a=>a.intervalMs),.95),M.frameCpuP95Ms=Rm(e.map(a=>a.cpuMs),.95),M.frames=0,M.fpsAt=t,Oy(),M.workspace==="bom"){let a=St?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",St?.payload?.schema||"-"],["Grouped rows",a.rows||0],["Components",a.components||0],["DNP components",a.dnpComponents||0],["Extra columns",St?.payload?.extraColumns?.length||0],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]];so.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let r=M.workspace==="schematic"&&z?z.stats():null,s=M.workspace==="schematic"&&pe?pe.stats():null,n=M.workspace==="schematic"&&z?pe?.active?[["Renderer","SVG DOM schematic detail"],["Pages",J.pages.length],["Mounted pages",s.mountedPages],["Active page",s.activePage],["DOM nodes",s.domNodes.toLocaleString()],["Indexed features",s.indexedFeatures.toLocaleString()],["Indexed nets",s.indexedNets.toLocaleString()],["SVG cache",`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${s.selectionMs.toFixed(1)} ms`],["Active net",E.scene.nets.find(a=>a.uid===J.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Tracking verts",r.netFlowVertices.toLocaleString()],["Mount",`${s.mountMs.toFixed(1)} ms`],["Highlight",`${s.highlightMs.toFixed(1)} ms`],["Fallback",s.fallbackReason||"-"],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]]:[["Renderer",pe?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",J.pages.length],["Visible pages",J.visiblePages.length],["DOM pages",s?s.mountedPages:0],["DOM nodes",s?s.domNodes.toLocaleString():"0"],["Indexed SVG features",s?s.indexedFeatures.toLocaleString():"0"],["SVG cache",s?`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",s?.heapMb?`${s.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",J.manifest.edges?.length||0],["Selected page",J.byId.get(M.selectedPageId)?.name||"-"],["Active net",E.scene.nets.find(a=>a.uid===J.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Downloaded",`${(z.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(r.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${r.vectorChunks} loaded / ${r.vectorLoads} loading`],["Vector draw",`${r.vectorVertices.toLocaleString()} verts / ${r.vectorDrawChunks} chunks`],["Native detail",`${r.nativeDetailPages} pages @ ${r.nativePxPerMm} / ${r.nativeThresholdPxPerMm} px/mm`],["Vector failures",r.failedVectorChunks],["Truncated",r.truncatedVectors],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",M.mode==="3d"?"3D":"Layer Compare"],["Visible layers",M.mode==="3d"?E.visible3dLayers.size:E.compareLayers.size],["Resident tiles",E.scene.loaded.size],["Loading tiles",E.scene.loading.size],["Failed tiles",E.scene.failed.size],["Triangles",Math.round(E.triangles).toLocaleString()],["Downloaded",`${(E.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(E.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(E.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",E.tileLoads.toLocaleString()],["Tile evictions",E.tileEvictions.toLocaleString()],["Tile scheduler",`${E.tileSchedulerMs.toFixed(2)} ms`],["Active net",E.scene.nets.find(a=>Number(a.id)===M.activeNetId)?.name||"-"],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]];so.innerHTML=n.map(([a,i])=>`<dt>${a}</dt><dd>${i}</dd>`).join("")}function jo(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function BT(){if(!ot)return;let t=E.scene.layers||[];if(!t.length){ot.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(O=>["copper","dielectric","paste","silkscreen","soldermask"].includes(O.role)),r=E.topology.board?.stackup||{},s=O=>{if(O==null||O==="")return"None";let U=String(O);return X(U.includes(".")?U.split(".").pop():U)},n=(O,U=4)=>{let q=Number(O);return Number.isFinite(q)&&q>0?q.toFixed(U):"-"},a=(O,U=3)=>{let q=Number(O);return Number.isFinite(q)?q.toFixed(U):"-"},i=O=>{if(O==null||O==="")return"No";if(typeof O=="boolean")return O?"Yes":"No";let U=String(O).trim().toLowerCase(),q=U.includes(".")?U.split(".").pop():U;return["0","false","no","n","off","none"].includes(q)?"No":(["1","true","yes","y","on"].includes(q),"Yes")},o=O=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[O]||String(O||"Layer"),c=O=>O.role!=="dielectric"?"":O.type==="core"?"Core":O.type==="prepreg"||(O.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(O,U=4)=>{let q=Number(O.thickness_mm);return Number.isFinite(q)&&q>0?`${q.toFixed(U)} mm`:"Not specified"},u=O=>{let U=o(O.role),q=String(O.material||"").trim(),re=q&&q.toLowerCase()!==String(O.role||"").toLowerCase();if(O.role==="dielectric"){let oe=[re?q:"",n(O.epsilon_r,3)!=="-"?`\u03B5r ${n(O.epsilon_r,3)}`:"",n(O.loss_tangent,4)!=="-"?`tan \u03B4 ${n(O.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${O.name} \xB7 ${c(O)}`,secondary:oe}}return{primary:[O.name,U,re?q:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,p=0,y=0,h=0;e.forEach(O=>{h+=O.thickness_mm||0,O.role==="copper"?O.name.toLowerCase().includes("gnd")||O.name.toLowerCase().includes("pwr")||O.name.toLowerCase().includes("plane")?p++:f++:O.role==="dielectric"&&y++});let d=E.scene.copperLayers||[],b=0,g=0,m=0,w=[...(E.scene.manifest?.barrels||[]).filter(O=>O.kind==="via"),...[...E.scene.features.values()].filter(O=>O.kind==="via")],v=jp(d,w);b=v.counts.thru,g=v.counts.blind,m=v.counts.buried;let x=v.spans,A=30,S=A,T=[],R=new Map(e.map((O,U)=>[O,U])),_=OT(e),I=(O,U)=>{let q=_.get(O.name);if(q!==void 0)return q;let re=Number(O.stack_index);return Number.isFinite(re)?re:U+1e5},C=[...e].sort((O,U)=>{let q=I(O,R.get(O)||0),re=I(U,R.get(U)||0);return q!==re?q-re:(U.z_mm||0)-(O.z_mm||0)});C.forEach(O=>{let U=12;O.role==="dielectric"?U=Math.max(160,Math.min(360,(O.thickness_mm||.1)*140)):O.role==="copper"?U=22:O.role==="soldermask"&&(U=14),T.push({...O,svgY:S,svgHeight:U}),S+=U});let N=800,B=130,P=240,F=B+P+16,H=F+84,$="";T.forEach(O=>{let U=O.color||"#7f7f7f";O.role==="copper"?U=O.color||"#f97316":O.role==="dielectric"?U="#a98d5c":O.role==="paste"?U="#cbd5e1":O.role==="soldermask"?U="#1b4332":O.role==="silkscreen"&&(U="#e2e8f0");let q=d.findIndex(Or=>Or.name===O.name),re=u(O),oe=O.svgY+O.svgHeight/2,ge=!!re.secondary&&O.svgHeight>=38,Be=ge?oe-5:oe+3,yt=X(O.id),Br=X(O.name),ct=Number.isFinite(Number(O.thickness_mm))&&Number(O.thickness_mm)>0,Do=X(ct?l(O):"\u2014"),zo=X([re.primary,re.secondary,`Thickness ${l(O)}`].filter(Boolean).join("; "));$+=`
      <g class="stackup-svg-layer" data-layer-id="${yt}" data-layer-name="${Br}">
        <title>${zo}</title>
        <rect x="${B}" y="${O.svgY}" width="${P}" height="${O.svgHeight}" fill="${U}" opacity="0.85" rx="1"/>
        <text x="${B-8}" y="${O.svgY+O.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${O.role==="copper"?q+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${O.svgY+1} H ${F} V ${O.svgY+O.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${oe+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${Do}
        </text>
        <text class="stackup-layer-name" x="${H}" y="${Be}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${X(re.primary)}
        </text>
        ${ge?`<text class="stackup-layer-metadata" x="${H}" y="${oe+10}" fill="var(--muted)" font-size="8px">${X(re.secondary)}</text>`:""}
      </g>
    `});let j="",D=T.filter(O=>O.role==="copper");x.forEach((O,U)=>{let q=T.find(ct=>ct.name===O.startName),re=T.find(ct=>ct.name===O.endName);if(!q||!re)return;let oe=q.svgY,ge=re.svgY+re.svgHeight,Be=B+(U+1)*P/(x.length+1),yt=O.type==="thru"?"Thru":O.type==="blind"?"Blind":"Buried",Br=`var(--stackup-via-${O.type})`;j+=`
      <g class="stackup-svg-via" data-via-type="${O.type}">
        <title>${yt}: ${O.startName} \u2192 ${O.endName}</title>
        ${D.map(ct=>ct.svgY>=q.svgY&&ct.svgY<=re.svgY?`<rect x="${Be-5}" y="${ct.svgY}" width="10" height="${ct.svgHeight}" fill="${Br}" rx="0.5" />`:"").join("")}
        <rect x="${Be-2}" y="${oe}" width="4" height="${ge-oe}" fill="${Br}" opacity="0.95" />
        <rect x="${Be-.75}" y="${oe-1}" width="1.5" height="${ge-oe+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let se=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${N} ${S+10}" width="${N}" height="${S+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${H}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${h.toFixed(4)} millimetres">
        <path d="M 76 ${A} H 68 V ${S} H 76" />
        <text x="68" y="15">Total ${h.toFixed(4)} mm</text>
      </g>
      ${$}
      ${j}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,Y="";C.forEach(O=>{let U="silk";O.role==="copper"?U="copper":O.role==="dielectric"?U="dielectric":O.role==="paste"?U="paste":O.role==="soldermask"&&(U="mask");let q=c(O),re=X(O.id),oe=X(O.name),ge=u(O);Y+=`
      <tr data-layer-id="${re}" data-layer-name="${oe}" tabindex="0" aria-label="${X(`${ge.primary}; thickness ${l(O)}`)}">
        <td><strong>${oe}</strong></td>
        <td><span class="stackup-badge ${U}">${O.role}</span></td>
        <td>${q||"-"}</td>
        <td>${X(O.material||"-")}</td>
        <td>${O.role==="dielectric"?n(O.epsilon_r,3):"-"}</td>
        <td>${O.role==="dielectric"?n(O.loss_tangent,4):"-"}</td>
        <td>${O.thickness_mm?O.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let te="",W=E.topology.board?.net_classes||[],be=O=>{let U=a(O);return U==="-"?U:`${U} mm`};W.length?W.forEach(O=>{te+=`
        <tr>
          <td><strong>${O.name}</strong></td>
          <td>${be(O.track_width)}</td>
          <td>${be(O.clearance)}</td>
          <td>${be(O.diff_pair_width)}</td>
          <td>${be(O.diff_pair_gap)}</td>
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
          <span>${d.length} (${f} Sig / ${p} Plane)</span>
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
          <span>${g}</span>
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
  `;let ue=(O,U)=>{ot.querySelectorAll(".stackup-svg-layer").forEach(q=>{let re=q.dataset.layerId===O;q.classList.toggle("active",re&&U)}),ot.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(q=>{let re=q.dataset.layerId===O;q.classList.toggle("active",re&&U)})},le=O=>{let U=ot.querySelector(".stackup-diagram-card"),q=ot.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(O)}"]`);if(!U||!q||U.scrollHeight<=U.clientHeight)return;let re=U.getBoundingClientRect(),oe=q.getBoundingClientRect(),ge=U.scrollTop+oe.top-re.top-(U.clientHeight-oe.height)/2,Be=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;U.scrollTo({top:Math.max(0,ge),behavior:Be?"auto":"smooth"})},Z=(O,{revealDiagram:U=!1}={})=>{O.forEach(q=>{let re=()=>{let ge=q.dataset.layerId;ue(ge,!0),U&&le(ge)},oe=()=>ue(null,!1);q.addEventListener("mouseenter",re),q.addEventListener("mouseleave",oe),U&&(q.addEventListener("focus",re),q.addEventListener("blur",oe))})};Z(ot.querySelectorAll(".stackup-svg-layer")),Z(ot.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function OT(t){let e=t.filter(n=>n.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let s=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((n,a)=>s.set(n,a)),s}function x0({observed:t,intersecting:e,active:r}){return t?!!e:!!r}function k0({shown:t,mounted:e,isCurrent:r}){return!!t&&!!e&&typeof r=="function"&&!r()}function M0(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function S0(t,e,{owner:r,bundleUrl:s,loadBundle:n,now:a=()=>performance.now()}){let i=a(),o={},{signal:c}=e,l=()=>r.owns(e)&&t.isConnected;try{t.renderLoading();let u=a(),{bundle:f,topology:p,semanticGeometry:y,assetCache:h}=await n(s,o,c);if(o.bundle_group_total_ms=a()-u,!l())return;t.renderShell();let d=a(),b=await t.mountViewer({topology:p,semanticGeometry:y,readiness:f.readiness,assetCache:h,signal:c});if(!l()){b?.dispose?.();return}t.publishController(b),o.mount_and_first_frame_ms=a()-d,Object.assign(o,b?.performance||{}),o.reload_to_visible_ms=a()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(u){if(!l())return;t.renderError(u),t.emitError(u)}}function PT(){return`
    <style>
      ${su}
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
        <svg id="pivot-marker" viewBox="-15 -15 30 30" hidden aria-hidden="true"><path class="halo" d="M-14 0H-3M3 0H14M0-14V-3M0 3V14M-8 0A8 8 0 1 0 8 0A8 8 0 1 0-8 0"/><path d="M-14 0H-3M3 0H14M0-14V-3M0 3V14M-8 0A8 8 0 1 0 8 0A8 8 0 1 0-8 0"/></svg>
        <div id="selection-card" hidden></div>
        <div id="nav-gizmo">
          <canvas id="axis-gizmo" width="192" height="192" title="Click an axis to align \xB7 drag to orbit"></canvas>
          <button id="fit-view" type="button" title="Fit (Home)" aria-label="Fit">
            <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 1H1V5M9 1H13V5M13 9V13H9M5 13H1V9"/></svg>
          </button>
        </div>
        <dl id="scene-stats" hidden></dl>
        <div id="system-labels" hidden></div>
        <svg id="move-gizmo" hidden aria-hidden="true"></svg>
        <svg id="harness-overlay" hidden aria-hidden="true"></svg>
        <dl id="system-help" hidden aria-label="Keyboard shortcuts">
          <h2>Keyboard</h2>
          <dt><kbd>Home</kbd> <kbd>A</kbd> <kbd>F</kbd></dt><dd>Frame every board</dd>
          <dt><kbd>Double-click</kbd></dt><dd>Select and frame</dd>
          <dt><kbd>X</kbd> <kbd>Y</kbd> <kbd>Z</kbd></dt><dd>Look along an axis (Shift: from the other side)</dd>
          <dt><kbd>5</kbd></dt><dd>Toggle Perspective / Orthographic projection</dd>
          <dt><kbd>R</kbd></dt><dd>Turn the view a quarter</dd>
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
  `}async function FT(t,e=null,r="fetch",s=void 0){let n=performance.now(),a=await fetch(t,{cache:"default",signal:s});if(!a.ok)throw new Error(`Failed to load ${t}: ${a.status}`);let i=await a.json();return e&&(e[`${r}_fetch_parse_ms`]=performance.now()-n,e[`${r}_content_length`]=Number(a.headers.get("content-length")||0)),i}async function E0(t,e,r){let s=new URL(t,document.baseURI).toString(),n=new URL(s).searchParams.get("viewer")||"",a=da.open(),i=await a.peekJson(s).catch(()=>null),o=!!i;i||(i=await FT(s,e,"bundle",r),Ho(i)&&a.store(s,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=Ho(i)&&a.enabled?a:null;if(i.schema!==tu)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:du(l,s,i,n),assetCache:c}}var Uo=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=M0(),this.reloadQueued=!1,this.reloadSource=null;let e=bl();this.modes=Object.freeze({board:new xi(e),system:new ki(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let r=e[e.length-1];r&&(this.intersecting=r.isIntersecting,r.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return x0({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,r,s){if(!(!this.isConnected||r===s)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(s==="true");return}if(e==="active"){s==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let r=k0({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!r||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),r=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(r);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await S0(this,r,{owner:this.reloadOwner,bundleUrl:e,loadBundle:E0})}async reloadSystem(e){let{signal:r}=e,s=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let n=await $m({root:this.shadowRoot,loadBundle:(i,o)=>E0(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{r.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{r.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{r.aborted||this.emitViewState(i)},onModelError:i=>{r.aborted||this.emitError(i)},onEmphasis:i=>{r.aborted||this.emit("emphasis",{results:i})},onMove:i=>{r.aborted||this.emit("move",i)},onHarness:i=>{if(r.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!s()){n?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(n,{moveAllowed:this.getAttribute("move-allowed")==="true"});let a=this.getViewState();a&&this.emitViewState(a),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(n){if(!s())return;this.renderError(n),this.emitError(n)}}emit(e,r){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:r}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=PT()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        .box{box-sizing:border-box;max-width:100%;max-height:100%;overflow:auto;background:#111827;border:1px solid #374151;padding:16px}
        p{margin:0;color:#fecaca}
        details{margin-top:12px;color:#94a3b8}
        pre{margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
      </style>
      <div class="error">${nu(e)}</div>
    `}mountViewer({topology:e,semanticGeometry:r,readiness:s,assetCache:n=null,signal:a}){return Vm({root:this.shadowRoot,topology:e,semanticGeometry:r,readiness:s,workspaceScope:"3d",assetCache:n,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{a.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{a.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let r=this.getViewState();r&&this.emitViewState(r)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};rb(Uo.prototype);function A0(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",Uo)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;A0();
