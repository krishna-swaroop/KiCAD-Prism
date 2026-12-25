function Ea(t,e=()=>""){let r=new Map;for(let s of t){let n=`${e(s)}:${JSON.stringify(s.material)}`;r.has(n)||r.set(n,[]),r.get(n).push(s)}return[...r.values()].map(s=>{let a=s.reduce((h,u)=>h+u.position.length/3,0),n=s.reduce((h,u)=>h+u.indices.length,0),i=new Float32Array(a*3),o=new Float32Array(a*3),c=new Uint32Array(a),l=new Uint32Array(a),d=new Uint32Array(n),f=0,b=0,m=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let h of s){let u=h.position.length/3;i.set(h.position,f*3),o.set(h.normal,f*3),c.set(h.netId,f),l.set(h.objectFeatureId,f);for(let g=0;g<h.indices.length;g+=1)d[b+g]=Number(h.indices[g])+f;h.bounds&&(m[0]=Math.min(m[0],h.bounds[0]),m[1]=Math.min(m[1],h.bounds[1]),m[2]=Math.min(m[2],h.bounds[2]),m[3]=Math.max(m[3],h.bounds[3]),m[4]=Math.max(m[4],h.bounds[4]),m[5]=Math.max(m[5],h.bounds[5])),f+=u,b+=h.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:s[0].material,groupKey:e(s[0]),bounds:Number.isFinite(m[0])?m:null}})}function Pr(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function hs(t){let e=t?.min||[0,0,0],r=t?.max||[.08,.0016,.05];return[e[0],-r[2],e[1],r[0],-e[2],r[1]]}function Fr(t){let e=t.filter(r=>Array.isArray(r)&&r.length===6);return e.length?e.reduce((r,s)=>[Math.min(r[0],s[0]),Math.min(r[1],s[1]),Math.min(r[2],s[2]),Math.max(r[3],s[3]),Math.max(r[4],s[4]),Math.max(r[5],s[5])],[...e[0]]):null}function Ll(t){let e=t.replace("#","");return[0,2,4].map(r=>parseInt(e.slice(r,r+2),16)/255)}var Wm="#c83434",Xm="#4d7fc4",Ma=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function Wi(t,e=0){if(t==="F.Cu")return Wm;if(t==="B.Cu")return Xm;let r=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],s=r?Number(r)-1:e;return Ma[(s%Ma.length+Ma.length)%Ma.length]}function jl(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...Ll(t.color),1];let r=String(t?.name||""),s=Math.max(0,e.findIndex(a=>a.name===r)-1);return[...Ll(Wi(r,s)),1]}var Aa=Object.freeze({gold:[.83,.69,.37,1],copper:[.76,.47,.28,1]});function Dl(t,e){let r=String(t?.name||"");return!!r&&(r===e[0]?.name||r===e[e.length-1]?.name)}function ps(...t){for(let e of t)if(e!=null&&e!=="")return e}function Ul(t){let e=String(t).trim().toLowerCase();return e.includes(".")?e.split(".").pop():e}function $m(t){if(t==null||t==="")return"None";let e=String(t).trim();return e?e.includes(".")?e.split(".").pop():e:"None"}function Xi(t){if(t==null||t==="")return"No";if(typeof t=="boolean")return t?"Yes":"No";let e=Ul(t);return["0","false","no","n","off","none"].includes(e)?"No":(["1","true","yes","y","on"].includes(e),"Yes")}function Ym(t){if(t==null||t==="")return"No";if(typeof t=="boolean")return t?"Yes":"No";let e=Ul(t);return["0","false","no","n","off","none"].includes(e)?"No":e==="bevelled"||e==="beveled"?"Yes, Bevelled":"Yes"}function zl({stackup:t=null,topology:e=null,manifest:r=null,analyticHeader:s=null}={}){let a=t?.settings||null,n=e?.board?.stackup||null,i=s?.stack||r?.stackup||null,o=ps(a?.copperFinish,a?.copper_finish,n?.copper_finish,n?.copperFinish,i?.copper_finish),c=ps(a?.edgeConnector,a?.edge_connector,n?.edge_connector,n?.edgeConnector),l=ps(a?.castellatedPads,a?.castellated_pads,n?.castellated_pads,n?.castellatedPads),d=ps(a?.edgePlating,a?.edge_plating,n?.edge_plating,n?.edgePlating,i?.edge_plating),f=ps(a?.dielectricConstraints,a?.dielectric_constraints,n?.dielectric_constraints,n?.dielectricConstraints,n?.impedance_controlled,i?.impedance_controlled);return{copperFinish:$m(o),edgeConnector:Ym(c),castellatedPads:Xi(l),edgePlating:Xi(d),impedanceControl:Xi(f)}}function Lr(t,e){if(t!=null&&t!==""){let r=Number(t);if(Number.isFinite(r))return r}if(e!=null&&e!==""){let r=Number(e);if(Number.isFinite(r))return r/1e6}}function $i(t){if(!Array.isArray(t))return[];let e=[];for(let r of t){let s=String(r?.name||"").trim();s&&e.push({name:s,track_width:Lr(r.track_width??r.trackWidth,r.track_width_nm),clearance:Lr(r.clearance,r.clearance_nm),diff_pair_width:Lr(r.diff_pair_width??r.diffPairWidth,r.diff_pair_width_nm),diff_pair_gap:Lr(r.diff_pair_gap??r.diffPairGap,r.diff_pair_gap_nm),via_diameter:Lr(r.via_diameter??r.viaDiameter,r.via_diameter_nm),via_drill:Lr(r.via_drill??r.viaDrill,r.via_drill_nm)})}return e}function Gl({topology:t=null,manifest:e=null,analyticHeader:r=null}={}){for(let s of[t?.board?.net_classes,e?.netClasses,r?.net_classes])if(Array.isArray(s)&&s.length)return $i(s);return[]}var Kl="prism.viewer_3d.analytic.a0",Yi={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},Jm="#2f6b4f",Qm={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},Zm={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},ey={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function ty(t,e){let r=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(r)?r:Qm[r.toLowerCase()]||(e==="back"?Yi["B.Mask"]:Yi["F.Mask"])}function ry(t,e=null){let r=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),s=c=>Number(c.thickness_nm||0)/1e6,n=r.reduce((c,l)=>c+s(l),0)/2,i=0,o=[];for(let c of r){let l=Zm[c.role],d=s(c),f=n-d/2;if(n-=d,!l)continue;let b=String(c.kicad_layer||c.key),m=Yi[b];l==="copper"&&(m=Wi(b,b==="F.Cu"||b==="B.Cu"?0:i++)),l==="soldermask"&&(m=ty(e,c.side==="back"?"back":"front")),l==="dielectric"&&(m=c.color||Jm),o.push({id:o.length+1,uid:`layer_${c.key}`,name:b,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||ey[l],color:m||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function sy(t){let e=t?.chunks||[],r=e.filter(a=>String(a.slice_key||"").startsWith("dielectric")),s=null;for(let a of r.length?r:e){let n=a.bounds;if(!n)continue;let i=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(o=>Number(o)/1e6);s=s?[Math.min(s[0],i[0]),Math.min(s[1],i[1]),Math.max(s[2],i[2]),Math.max(s[3],i[3])]:i}return s}var ay=1,bs=1073741824;function ny(t,e){let r=t?.body_bounds,s=t?.affine;if(!r||!s)return null;let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let[b,m]of[[r.min_x_nm,r.min_y_nm],[r.max_x_nm,r.min_y_nm],[r.min_x_nm,r.max_y_nm],[r.max_x_nm,r.max_y_nm]]){let h=(s.m11*b+s.m12*m+Number(s.tx_nm))/1e6,u=(s.m21*b+s.m22*m+Number(s.ty_nm))/1e6;[a,n,i,o]=[Math.min(a,h),Math.min(n,u),Math.max(i,h),Math.max(o,u)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[a,n,d,i,o,f]}function Vl(t,e=null){let r=ry(t,e),s=[{id:0,uid:"",name:"",netClass:""}];for(let f of t?.nets||[])f?.name&&s.push({id:s.length,uid:String(f.key||f.name),name:String(f.name),netClass:String(f.net_class||""),aliases:[]});let a=Number(t?.stack?.board_thickness_nm||0)/1e6,n=(t?.components||[]).map((f,b)=>({id:b+1,featureId:ay+b,uid:String(f.source_uid||""),designator:String(f.refdes||""),footprint:String(f.footprint||""),side:f.side||null,nodeIndex:null,meshNames:[],boundsMm:ny(f,a)})),i=sy(t),o=i?{min:[i[0]/1e3,-a/2e3,i[1]/1e3],max:[i[2]/1e3,a/2e3,i[3]/1e3]}:null,c=$i(t?.net_classes),l=t?.stack||null,d=l?{...l.copper_finish!==void 0?{copper_finish:l.copper_finish}:{},...l.edge_plating!==void 0?{edge_plating:l.edge_plating}:{},...l.impedance_controlled!==void 0?{impedance_controlled:l.impedance_controlled}:{}}:null;return{schema:"prism.analytic_scene.a0",bbox:o,componentsZOffsetMm:-a/2,layers:r,copperLayerIds:r.filter(f=>f.role==="copper").map(f=>f.id),nets:s,netClasses:c,...d&&Object.keys(d).length?{stackup:d}:{},objectFeatures:[],components:n,tiles:[],barrels:[]}}var Hl=`:host,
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
`;var oy={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function G(t){return String(t??"").replace(/[&<>"']/g,e=>oy[e])}function _a(t=globalThis.isSecureContext){return new Error(t===!1?"WebGPU is unavailable because this page is not secure. Open it over trusted HTTPS.":"WebGPU is unavailable in this browser")}function ql(t){let e=t?.message||String(t),r=t?.stack?`<details><summary>Details</summary><pre>${G(t.stack)}</pre></details>`:"";return`<div class="box" role="alert"><p>${G(e)}</p>${r}</div>`}var cy=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,ly="prism-bundle-cache-a0";var gs="manifest.json",dy="prism.bundle_cache_manifest.a0",uy="prism-asset-cache",fy=600*1e3,Yl=720*60*60*1e3,Jl=2*1024*1024*1024;function Ji(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let r=cy.exec(e.pathname);if(!r)return null;let[,s,a,n,i]=r.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${s}/${a}/${n}/${i}${o?`?viewer=${o}`:""}`}function Ta(t){return`a_${encodeURIComponent(t)}`}function Wl(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function hy(t,e,{maxAgeMs:r=Yl,maxBytes:s=Jl}={}){let a=new Set,n=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=r?n.push([o,c]):a.add(o);n.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of n)i+=Number(c.bytes||0),i>s&&a.add(o);return[...a]}function Xl(t,e,r){let s=Number(t?.[e]||0);return s>0&&Number(r?.lastUsed||0)<=s}function $l(t={},e={},r={}){let s={};for(let[a,n]of Object.entries(e))Xl(r,a,n)||(s[a]=n);for(let[a,n]of Object.entries(t))Xl(r,a,n)||Number(n?.lastUsed||0)>=Number(s[a]?.lastUsed||0)&&(s[a]=n);return s}function py(t,e,r,s=fy){return t.filter(a=>!e.has(a.name)&&!(r-Number(a.lastModified||0)<=s)).map(a=>a.name)}var Ia=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=Yl,maxBytes:r=Jl}={}){this.maxAgeMs=e,this.maxBytes=r,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let s=await(await e.getDirectory()).getDirectoryHandle(ly,{create:!0});if(typeof(await s.getFileHandle(gs,{create:!0})).createWritable!="function")return null;this.directory=s,this.entries=await this.#s();let n=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(n,{timeout:5e3}):setTimeout(n,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),s}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:r=!0,signal:s}={}){let a=Ji(e);if(await this.ready,a&&this.directory){let b=await this.read(a);if(b)return this.stats.hits+=1,this.stats.cachedBytes+=b.byteLength,b;this.stats.misses+=1}else this.stats.bypassed+=1;let n=await fetch(e,{cache:"default",signal:s});if(!n.ok)throw new Error(`Failed to load ${e}: ${n.status}`);let i=await n.arrayBuffer(),o=Number(n.headers.get("content-length")||0),c=(n.headers.get("content-encoding")||"").split(",").map(b=>b.trim().toLowerCase()).some(b=>b&&b!=="identity");this.stats.networkBytes+=i.byteLength;let l=Number(n.headers.get("x-prism-decoded-length")||0),d=i.byteLength>0&&i.byteLength<=this.maxBytes,f=c?l===i.byteLength:!o||o===i.byteLength;return r&&a&&this.directory&&d&&f&&this.write(a,i),i}async fetchJson(e,r={}){let s=await this.fetchBytes(e,r);return JSON.parse(new TextDecoder().decode(s))}async peekJson(e){let r=Ji(e);if(await this.ready,!r||!this.directory)return null;let s=await this.read(r);return s?(this.stats.hits+=1,this.stats.cachedBytes+=s.byteLength,JSON.parse(new TextDecoder().decode(s))):null}async store(e,r){let s=Ji(e);await this.ready,s&&this.directory&&await this.write(s,r)}async read(e){let r=this.entries[e];if(!r)return null;try{let s=await(await this.directory.getFileHandle(Ta(e))).getFile();return s.size!==r.bytes?null:(r.lastUsed=Date.now(),this.scheduleFlush(),await s.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,r){let s=r instanceof ArrayBuffer?r.slice(0):r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength);try{let n=await(await this.directory.getFileHandle(Ta(e),{create:!0})).createWritable();await n.write(s),await n.close(),this.entries[e]={bytes:s.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,r){this.directory&&(this.entries[e]={bytes:r,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let r=[];try{await this.#e(async()=>{this.entries=$l(this.entries,await this.#s(),this.removed),r=hy(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of r)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(Ta(i)).catch(()=>{});let s=new Set(Object.keys(this.entries).map(Ta)),a=[];for await(let i of this.directory.keys()){if(i===gs||s.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);a.push({name:i,lastModified:o?.lastModified||0})}let n=py(a,s,e);for(let i of n){let o=Wl(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(r.length||n.length)&&await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}return r}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),r=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let s of[...r,...Object.keys(await this.#s())])this.removed[s]=e;for await(let s of this.directory.keys()){if(s===gs)continue;let a=Wl(s);a&&(this.removed[a]=e),await this.directory.removeEntry(s).catch(()=>{})}await this.#a({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((r,s)=>r+Number(s.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let r=globalThis.navigator?.locks;return typeof r?.request!="function"?e():r.request(uy,e)}async#s(){try{let r=await(await(await this.directory.getFileHandle(gs,{create:!0})).getFile()).text();return r?JSON.parse(r).entries||{}:{}}catch{return{}}}async#a(e){let s=await(await this.directory.getFileHandle(gs,{create:!0})).createWritable();await s.write(JSON.stringify({schema:dy,entries:e})),await s.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=$l(this.entries,await this.#s(),this.removed),await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}}};function by(t,e){if(!e)return t;let r=new URL(t);return r.searchParams.set("viewer",e),r.toString()}function Ql(t,e,r,s){let a=new URL(r.asset_base||"./",e),n=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:by(new URL(o,a).toString(),s);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=n[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return n}function Qi(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var Ae=(t,e,r)=>Math.max(e,Math.min(r,t)),Na=(t,e,r)=>t+(e-t)*r;function we(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function jr(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function fe(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function gy(t){return Math.hypot(t[0],t[1],t[2])}function st(t){let e=gy(t)||1;return fe(t,1/e)}function ot(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function We(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Zl(t,e){let r=e/2,s=Math.sin(r),a=st(t);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(r)]}function Ra(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function Zi(t,e){let r=[e[0],e[1],e[2],0],s=[-t[0],-t[1],-t[2],t[3]];return Ra(Ra(t,r),s).slice(0,3)}function Dt(t,e){let r=new Float32Array(16);for(let s=0;s<4;s+=1)for(let a=0;a<4;a+=1)r[s*4+a]=t[a]*e[s*4]+t[4+a]*e[s*4+1]+t[8+a]*e[s*4+2]+t[12+a]*e[s*4+3];return r}function Ca(t,e,r){let s=st(jr(t,e)),a=st(ot(r,s)),n=ot(s,a);return new Float32Array([a[0],n[0],s[0],0,a[1],n[1],s[1],0,a[2],n[2],s[2],0,-We(a,t),-We(n,t),-We(s,t),1])}function ed(t,e,r,s){let a=1/Math.tan(t/2);return new Float32Array([a/e,0,0,0,0,a,0,0,0,0,r/(s-r),-1,0,0,r*s/(s-r),0])}function Ba(t,e,r,s){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(s-r),0,0,0,1,1])}function ms(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Ut(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var vs=.65,my=.2,yy=2,eo=2.8,vy=4;function Oa(t){let e=Number(t);return!Number.isFinite(e)||e<=0?vs:Ae(e,my,yy)}var ys=class{constructor(e){let r=ms(e),s=Ut(e);this.focus=[...r],this.targetFocus=[...r],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=s*eo,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=s,this.orthographic=!1,this.navigationSensitivity=vs,this.contentScale=0,this._orbitPivot=null,this._easePivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=Oa(e),this.navigationSensitivity}update(e){let r=1-Math.exp(-e*14),s=jr(this.focus,this.heldFocus(this.basis())),a=jr(this.targetFocus,this.heldFocus(this.targetBasis()));this.azimuth=ad(this.azimuth,this.targetAzimuth,r),this.polar=ad(this.polar,this.targetPolar,r),this.focus=we(this.heldFocus(this.basis()),s.map((n,i)=>Na(n,a[i],r))),this.distance=Na(this.distance,this.targetDistance,r),this.orthoScale=Na(this.orthoScale,this.targetOrthoScale,r),this.settled()&&this.snap()}heldFocus({right:e,up:r,back:s}){if(!this._easePivot)return[0,0,0];let[a,n,i]=this._easePivot.local;return we(this._easePivot.point,we(we(fe(e,a),fe(r,n)),fe(s,i)))}settled(){let e=Math.max(this.distance,1e-9),r=(s,a,n)=>Math.abs(s-a)<=n;return this.focus.every((s,a)=>r(s,this.targetFocus[a],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&r(this.distance,this.targetDistance,1e-5*e)&&r(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return td(this.azimuth,this.polar)}targetBasis(){return td(this.targetAzimuth,this.targetPolar)}matrix(e,r,s=!1,a=1){let n=Math.max(.01,e/Math.max(1,r)),i=!!(s||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,d=we(this.focus,fe(c,l)),f=Ca(d,this.focus,o),b=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.05,Math.max(this.distance*.01,this.distance-this.sceneRadius*3.5))),m=i?Ba(this.orthoScale*a*n,this.orthoScale*a,-this.sceneRadius*40,this.sceneRadius*40):ed(this.fov,n,b,this.distance+this.sceneRadius*4.5);return Dt(m,f)}setOrthographic(e){let r=!!e;if(this.orthographic===r)return;let s=Math.tan(this.fov/2);r?(this.targetOrthoScale=Math.max(2*this.targetDistance*s,this.sceneRadius*.004),this.orthoScale=this.targetOrthoScale):(this.targetDistance=Math.max(this.targetOrthoScale/(2*s),this.sceneRadius*.004),this.distance=this.targetDistance),this.orthographic=r,this._orbitPivot=this._easePivot=null}screenRay(e,r,s,a,n=!1){let i=Math.max(.01,s/Math.max(1,a)),o=!!(n||this.orthographic),{right:c,up:l,back:d}=this.targetBasis();if(o){let h=this.targetOrthoScale*.5,u=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:we(we(this.targetFocus,we(fe(c,e*h*i),fe(l,r*h))),fe(d,u)),direction:fe(d,-1)}}let f=Math.tan(this.fov/2),b=we(this.targetFocus,fe(d,this.targetDistance)),m=st(we(we(fe(c,e*f*i),fe(l,r*f)),fe(d,-1)));return{origin:b,direction:m}}planePoint(e,r,s,a,n=!1,i=null,o=null){let c=!!(n||this.orthographic),l=i??this.targetFocus[2],{origin:d,direction:f}=this.screenRay(e,r,s,a,c);if(Math.abs(f[2])>.08){let g=(l-d[2])/f[2],p=Math.max(this.targetDistance*4,this.sceneRadius*8);if(g>0&&g<p){let y=we(d,fe(f,g));if(!o||y[0]>=o[0]&&y[0]<=o[3]&&y[1]>=o[1]&&y[1]<=o[4])return y}}if(o)return null;let b=Math.max(.01,s/Math.max(1,a)),{right:m,up:h}=this.targetBasis(),u=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return we(this.targetFocus,we(fe(m,e*u*b),fe(h,r*u)))}beginOrbitPivot(e,r,s,a,n=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,d=this.planePoint(e,r,s,a,n,l,c);if(!d)return null;let{right:f,up:b,back:m}=this.targetBasis(),h=jr(this.targetFocus,d);return this._orbitPivot={point:d,local:[We(h,f),We(h,b),We(h,m)]},this._easePivot=this._orbitPivot,d}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,r,s=!1,a=0){let n=(l,d)=>d+(d-l)*a,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>n(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*a;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,n(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,n(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,r,s);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(r,s)=>Math.abs(r-s)<=Math.max(1e-9,Math.abs(s)*1e-4);return!(this.focus.every((r,s)=>e(r,this.targetFocus[s]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,r){let s=Math.sin(this.targetPolar)<0?-1:1,a=.006*this.navigationSensitivity;this.targetAzimuth-=s*e*a,this.targetPolar=sd(this.targetPolar-r*a),this._orbitPivot&&(this.targetFocus=this.heldFocus(this.targetBasis()))}isBelow(){return Math.cos(this.targetPolar)<0}pivot(){return this._orbitPivot?.point??null}pan(e,r,s,a=!1){this._orbitPivot=null;let n=!!(a||this.orthographic),{right:i,up:o}=this.targetBasis(),c=(n?this.targetOrthoScale:2*this.targetDistance*Math.tan(this.fov/2))/Math.max(1,s),l=we(fe(i,-e*c),fe(o,r*c));this.targetFocus=we(this.targetFocus,l)}dolly(e,r=!1){this._orbitPivot=null;let s=!!(r||this.orthographic),a=Math.exp(e*.0028),n=2*Math.tan(this.fov/2),i=this.sceneRadius*.004,o=this.maxDistance();s?(this.targetOrthoScale=rd(this.targetOrthoScale,a,i,o*n),this.targetDistance=Math.max(this.targetOrthoScale/n,i)):(this.targetDistance=rd(this.targetDistance,a,i,o),this.targetOrthoScale=Math.max(this.targetDistance*n,i))}maxDistance(){return Math.max(this.sceneRadius*eo*vy,this.contentScale/(2*Math.tan(this.fov/2)))}dollyAt(e,r,s,a,n,i=!1,o=null){let c=!!(i||this.orthographic),l=c?this.targetOrthoScale:this.targetDistance,d=this.planePoint(r,s,a,n,c,o);this.dolly(e,c);let f=c?this.targetOrthoScale:this.targetDistance;if(!d||!(l>1e-12)||f===l)return;let b=f/l;this.targetFocus=we(d,fe(jr(this.targetFocus,d),b))}frame(e){if(!e)return;this._orbitPivot=this._easePivot=null;let r=Ut(e);this.targetFocus=ms(e),this.targetDistance=Math.max(r*eo,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=this._easePivot=null,this.targetFocus=[...e]}isAlignedWith(e,r=!1,s=.04){let{back:a}=this.targetBasis(),n=r?-1:1;return We(a,e==="x"?[n,0,0]:e==="y"?[0,n,0]:[0,0,n])>=1-s}setAxis(e,r=!1){this._orbitPivot=this._easePivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=r?Math.PI:0):e==="x"?(this.targetAzimuth=r?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=r?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=this._easePivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=this._easePivot=null,this.targetPolar=sd(Math.PI-this.targetPolar)}};function td(t,e){let r=Math.sin(e),s=Math.cos(e),a=st([r*Math.sin(t),-r*Math.cos(t),s]),n=st([Math.cos(t),Math.sin(t),0]),i=st(ot(a,n));return{right:n,up:i,back:a}}function rd(t,e,r,s){return e>1?Math.min(t*e,Math.max(t,s)):Math.max(t*e,Math.min(t,r))}function sd(t){return Math.atan2(Math.sin(t),Math.cos(t))}function ad(t,e,r){let s=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+s*r}function nd(t,e,r,s){let a=Math.max(1,Math.floor(t)||1),n=null;for(let i=1;i<=a;i+=1){let o=Math.ceil(a/i),c=o*i-a,l=1.08*Math.max(s*(o+(o-1)*.22),r*(i+(i-1)*.18)/e),d=n?n.scale*1e-6:0;(!n||l<n.scale-d||l<=n.scale+d&&c<n.empty)&&(n={columns:i,rows:o,empty:c,scale:l})}return{columns:n.columns,rows:n.rows,scale:n.scale,pitchX:r*(1+.18),pitchY:s*(1+.22)}}function wy(t){return t<700?t<=300?1:1-(t-300)/400:0}var Pa=class{constructor(e){this.element=e,this.movedAt=-1/0,this.point=null,e&&e.toggleAttribute("hidden",!0)}show(e,r){this.movedAt=e,this.point=r}update(e,r,s){if(!this.element||this.movedAt===-1/0)return;r&&(this.movedAt=Math.max(this.movedAt,e));let a=wy(e-this.movedAt),n=a>0?s(this.point):null;this.element.toggleAttribute("hidden",!n),a===0&&(this.movedAt=-1/0),n&&(this.element.style.opacity=String(a),this.element.style.transform=`translate(${n.x}px, ${n.y}px)`)}};var Fa=class t{static async create(e,r,s={}){let a=await fetch(r,{cache:"default"});if(!a.ok)throw new Error(`Failed to load BoM ${r}: ${a.status}`);let n=await a.json();if(n.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${n.schema||"missing"}`);let i=new t(e,n,s);return i.render(),i}constructor(e,r,s){this.container=e,this.payload=r,this.callbacks=s,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((r.rows||[]).map(a=>[a.id,a])),this.componentIndex=new Map(Object.entries(r.componentIndex||{}))}setSelectionByReference(e,r={}){let s=this.componentIndex.get(e);s&&(this.selectedReference=e,this.selectedRowId=s.rowId,this.renderContent(),r.scroll&&this.container.querySelector(`[data-row-id="${Sy(s.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
      <section class="bom-workspace">
        <header class="bom-toolbar">
          <div>
            <p class="eyebrow">Prism BoM A0</p>
            <h2>Bill of Materials</h2>
            <span data-bom-count>${e.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components</span>
          </div>
          <label class="bom-search">
            <span>Search</span>
            <input id="bom-search" type="search" value="${G(this.query)}" placeholder="Reference, value, footprint, manufacturer..." />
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
            <tr>${r.map(a=>`<th>${G(a)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(a=>this.rowHtml(a,r)).join("")}
          </tbody>
        </table>
      </div>
      ${s?`<aside class="bom-detail">${this.detailHtml(s)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),r=this.payload.rows||[];return e?r.filter(s=>JSON.stringify(s).toLowerCase().includes(e)):r}rowHtml(e,r){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${G(e.id)}">
        ${r.map(a=>{let n=e.fields?.[a]||"";return a==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${G(i)}">${G(i)}</button>
            `).join("")}</td>`:!n&&ky(a)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${G(n)}">${G(n)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let r=xy(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${G((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(s=>`
          <button class="bom-ref-chip detail ${s===this.selectedReference?"active":""}" data-reference="${G(s)}">${G(s)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${r.map(([s,a])=>`
          <div>
            <dt>${G(s)}</dt>
            <dd>${G(a)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(r=>{r.addEventListener("click",s=>{s.target.closest("[data-reference]")||(this.selectedRowId=r.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(r=>{r.addEventListener("click",s=>{s.stopPropagation();let a=r.dataset.reference;this.setSelectionByReference(a),this.callbacks.onSelectReference?.(a)})})}};function xy(t,e,r){let s=[],a=new Set(["Reference","Qty"].map(to));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(s.push([i,o]),a.add(to(i)))}let n=t.canonicalFields||{};for(let i of r){let o=n[i]||"";if(!o)continue;let c=to(i);a.has(c)||(a.add(c),s.push([i,o]))}return s}function to(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function ky(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function Sy(t){return String(t).replace(/["\\]/g,"\\$&")}function id(t,e=new Map){let r=new Map;for(let a of t||[]){let n=String(a?.designator||"");if(!n)continue;let i=r.get(n)||{reference:n,featureIds:new Set,modelCount:0},o=Number(a?.featureId)||0;o>0&&i.featureIds.add(o),r.set(n,i)}for(let[a,n]of e||[]){let i=r.get(String(a));i&&(i.modelCount=Math.max(i.modelCount,Number(n)||0))}let s=new Map;for(let[a,n]of r)s.set(a,{reference:a,featureIds:[...n.featureIds].sort((i,o)=>i-o),ambiguous:n.featureIds.size>1||n.modelCount>1});return s}function ro(t,e){let r=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],s=[],a=[],n=[],i=new Set,o=new Set;for(let c of r){let l=e.get(c);if(!l){n.push(c);continue}if(l.ambiguous){a.push(c);continue}s.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:r,applied:s,ambiguous:a,unknown:n,hiddenFeatureIds:i,hiddenReferences:o}}function La(t,e){return!!t&&e.has(String(t))}function od(t,e,r=new Set){let s=new Set([...e||[]].map(String)),a=new Set(r),n=new Set;for(let[i,o]of t){let c=s.has(i)?n:a;for(let l of o.featureIds)c.add(l)}for(let i of a)n.delete(i);return{hiddenFeatureIds:a,shownFeatureIds:n}}function My(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function cd(t,e){let r=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:r,retryAt:Number(e)+My(r)}}function ld(t,e,r){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(r)}function dd(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function ud(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function fd(t,e,r){r&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!r&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function hd(t,e,r){let s=!!e,a=s&&!!t.isolateNet;return a&&r(),t.showBoard=s,t.savedShowBoard=s,t.boardOverPartial=s,a&&(t.preIsolationShowBoard=null),a}function Ey(t,e){return t>0&&t<e}function pd(t,e,r){return t.showBoard&&(!Ey(e,r)||t.boardOverPartial)}function bd(t,e){e&&!t.isolateNet&&(t.boardOverPartial=!1)}var so={"3d":{isolation:"preIsolation3dLayers",net:"preNet3dLayers"},layer:{isolation:"preIsolationCompareLayers",net:"preNetCompareLayers"}};function gd(t,e,r,s){let{isolation:a,net:n}=so[e];t[n]||=new Set(r&&t[a]||s)}function ao(t,e,r){r||(t[so[e].net]=null)}function no(t,e,r){let{isolation:s,net:a}=so[e],n=t[a];return t[a]=null,!n||!r?n||null:(t[s]=n,null)}function ja(t){let e=new Set;if(t==null)return e;for(let r of t){let s=Number(r);!Number.isInteger(s)||s<=0||s>4294967295||e.add(s)}return e}var ws=64,md=1,Ay=0,xs=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,ks=ja;function yd(t,e=0){let r=0;for(let a of ks(t))r=Math.max(r,a);let s=ws;for(;s<r+1;)s*=2;return Math.max(s,Math.floor(e)||0)}function vd(t,e,r=null,s=null){let a=Math.max(ws,Math.floor(e)||0),n=new Uint32Array(a);n.fill(Ay);let i=0;for(let o of ks(t)){let c=s?.get(o)??i;o<a&&(n[o]=r?.length?io(r[c%r.length]):md),i+=1}return n}function wd(t,e){let r=ks(e);for(let n of[...t.keys()])r.has(n)||t.delete(n);let s=new Set(t.values()),a=0;for(let n of r)if(!t.has(n)){for(;s.has(a);)a+=1;t.set(n,a),s.add(a)}return t}var xd=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function vr(t,e){return!Array.isArray(t)||!e?null:t.find(r=>r.name===e||Array.isArray(r.aliases)&&r.aliases.includes(e))||null}function kd(t,e){let r=new Set;if(!Array.isArray(t)||!Array.isArray(e))return r;for(let s of e){if(!s)continue;let a=s.netUid&&t.find(i=>i.uid===s.netUid)||s.netName&&vr(t,s.netName),n=Number(a?.id);Number.isInteger(n)&&n>0&&r.add(n)}return r}var Dr=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),Sd=`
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
`;function io(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(r=>Number.isFinite(Number(r)))?e=t.slice(0,3).map(r=>Math.round(Math.min(1,Math.max(0,Number(r)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(r=>parseInt(t.slice(r,r+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:md}function Md(t){let e=1;for(let s of t)for(let a of s?.keys()||[])e=Math.max(e,a+1);let r=new Uint32Array(Math.max(ws,t.length*e));return t.forEach((s,a)=>{for(let[n,i]of s||[])Number.isInteger(n)&&n>0&&(r[a*e+n]=i>>>0)}),{stride:e,data:r}}function _y(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Ed(t){let e=_y(t);if(!e||typeof e!="object")return!1;let r=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return r==="INPUT"||r==="TEXTAREA"||r==="SELECT"||e.isContentEditable===!0}function Ad(t){return!!(t.metaKey||t.ctrlKey)}function _d({isCurrent:t,isActive:e,onFrame:r,invalidate:s,requestFrame:a=o=>requestAnimationFrame(o),cancelFrame:n=o=>cancelAnimationFrame(o),now:i=()=>performance.now()}){let o=0,c=l=>!t(l)||o?!1:(o=a(d=>{o=0,r(d,l)}),!0);return{get pending(){return!!o},schedule:c,cancel(){o&&(n(o),o=0)},shouldPause(l){return!e()&&!!l},wake(l){return!t(l)||!e()?!1:(s?.(i()),c(l),!0)}}}var Td=class{_listeners={};addEventListener(t,e){let r=this._listeners;return r[t]===void 0&&(r[t]=[]),r[t].indexOf(e)===-1&&r[t].push(e),this}removeEventListener(t,e){let r=this._listeners[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let r=e.slice(0);for(let s=0,a=r.length;s<a;s++)r[s].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},Gt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,r,s={}){if(this._name=t,this._parent=e,this._child=r,this._attributes=s,!e.isOnGraph(r))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},oo=class extends Td{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let r of this.listParentEdges(t))e.add(r.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let r of this.listChildEdges(t))e.add(r.getChild());return Array.from(e)}disconnectParents(t,e){for(let r of this.listParentEdges(t))(!e||e(r.getParent()))&&r.dispose();return this}_createEdge(t,e,r,s){let a=new Gt(t,e,r,s);this._edges.add(a);let n=a.getParent();this._parentEdges.has(n)||this._parentEdges.set(n,new Set),this._parentEdges.get(n).add(a);let i=a.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(a),a}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},Ve=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);for(let r of e)this.remove(r);return e}listRefsByChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);return e}values(){return this.list}},xe=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Oe=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},be=Symbol("attributes"),zt=Symbol("immutableKeys"),Id=class Rd extends Td{_disposed=!1;graph;[be];[zt];constructor(e){super(),this.graph=e,this[zt]=new Set,this[be]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),r={};for(let s in e){let a=e[s];if(a instanceof Rd){let n=this.graph._createEdge(s,this,a);this[zt].add(s),r[s]=n}else r[s]=a}return r}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,r){for(let s in this[be]){let a=this[be][s];if(a instanceof Gt){let n=a;n.getChild()===e&&this.setRef(s,r,n.getAttributes())}else if(a instanceof Ve)for(let n of a.listRefsByChild(e)){let i=n.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}else if(a instanceof xe){let n=a.getRefByChild(e);if(n){let i=n.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}}else if(a instanceof Oe)for(let n of a.keys()){let i=a.get(n);i.getChild()===e&&this.setRefMap(s,n,r,i.getAttributes())}}return this}get(e){return this[be][e]}set(e,r){return this[be][e]=r,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let r=this[be][e];return r?r.getChild():null}setRef(e,r,s){if(this[zt].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let a=this[be][e];if(a&&a.dispose(),!r)return this;let n=this.graph._createEdge(e,this,r,s);return this[be][e]=n,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(r=>r.getChild())}addRef(e,r,s){let a=this.graph._createEdge(e,this,r,s);return this.assertRefList(e).add(a),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,r){let s=this.assertRefList(e);if(s instanceof Ve)for(let a of s.listRefsByChild(r))a.dispose();else{let a=s.getRefByChild(r);a&&a.dispose()}return this}assertRefList(e){let r=this[be][e];if(r instanceof Ve||r instanceof xe)return r;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(r=>r.getChild())}getRefMap(e,r){let s=this.assertRefMap(e).get(r);return s?s.getChild():null}setRefMap(e,r,s,a){let n=this.assertRefMap(e),i=n.get(r);if(i&&i.dispose(),!s)return this;a=Object.assign(a||{},{key:r});let o=this.graph._createEdge(e,this,s,{...a,key:r});return n.set(r,o),this.dispatchEvent({type:"change",attribute:e,key:r})}assertRefMap(e){let r=this[be][e];if(r instanceof Oe)return r;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let r=e.getName();if(this[be][r]===e)this[be][r]=null,this[zt].has(r)&&e.getChild().dispose();else if(this[be][r]instanceof Ve)this[be][r].remove(e);else if(this[be][r]instanceof xe)this[be][r].remove(e);else if(this[be][r]instanceof Oe){let s=this[be][r];for(let a of s.keys())s.get(a)===e&&s.delete(a)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:r})}};var Ld="v4.4.2",Vt="@glb.bin",D=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var Ty=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),ht=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var Iy=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},qa={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:Iy,5126:Float32Array,5130:Float64Array},ae=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),r=new Uint8Array(e.length);for(let s=0;s<e.length;s++)r[s]=e.charCodeAt(s);return r}else{let e=t.split(",")[1],r=t.indexOf("base64")>=0;return Buffer.from(e,r?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let a of t)e+=a.byteLength;let r=new Uint8Array(e),s=0;for(let a of t)r.set(a,s),s+=a.byteLength;return r}static pad(t,e=0){let r=this.padNumber(t.byteLength);if(r===t.byteLength)return t;let s=new Uint8Array(r);if(s.set(t),e!==0)for(let a=t.byteLength;a<r;a++)s[a]=e;return s}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let r=t.byteLength;for(;r--;)if(t[r]!==e[r])return!1;return!0}static toView(t,e=0,r=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,r))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var Ry=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),r,s;for(;e.byteLength;){if(r=e.getUint16(0,!1),Cy(e,r),s=e.getUint8(r+1),s===192||s===193||s===194)return[e.getUint16(r+7,!1),e.getUint16(r+5,!1)];e=new DataView(t.buffer,e.byteOffset+r+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},Ny=class jd{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let r=new DataView(e.buffer,e.byteOffset);return ae.decodeText(e.slice(12,16))===jd.PNG_FRIED_CHUNK_NAME?[r.getUint32(32,!1),r.getUint32(36,!1)]:[r.getUint32(16,!1),r.getUint32(20,!1)]}getChannels(e){return 4}},xt=class{static impls={"image/jpeg":new Ry,"image/png":new Ny};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let r=0,s=4,a=this.getSize(t,e);if(!a)return null;for(;a[0]>1||a[1]>1;)r+=a[0]*a[1]*s,a[0]=Math.max(Math.floor(a[0]/2),1),a[1]=Math.max(Math.floor(a[1]/2),1);return r+=1*s,r}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function Cy(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Ur=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return xt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},uo=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function By(){var t=new uo(3);return uo!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function co(t){var e=t[0],r=t[1],s=t[2];return Math.sqrt(e*e+r*r+s*s)}function Oy(t,e,r){var s=e[0],a=e[1],n=e[2],i=r[3]*s+r[7]*a+r[11]*n+r[15];return i=i||1,t[0]=(r[0]*s+r[4]*a+r[8]*n+r[12])/i,t[1]=(r[1]*s+r[5]*a+r[9]*n+r[13])/i,t[2]=(r[2]*s+r[6]*a+r[10]*n+r[14])/i,t}(function(){var t=By();return function(e,r,s,a,n,i){var o,c;for(r||(r=3),s||(s=0),a?c=Math.min(a*r+s,e.length):c=e.length,o=s;o<c;o+=r)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],n(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Dd(t){let e=Ud(),r=t.propertyType==="Node"?[t]:t.listChildren();for(let s of r)s.traverse(a=>{let n=a.getMesh();if(!n)return;let i=Py(n,a.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(fo(i.min,e),fo(i.max,e))});return e}function Py(t,e){let r=Ud();for(let s of t.listPrimitives()){let a=s.getAttribute("POSITION"),n=s.getIndices();if(!a)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=n?n.getCount():a.getCount();c<l;c++){let d=n?n.getScalar(c):c;i=a.getElement(d,i),o=Oy(o,i,e),fo(o,r)}}return r}function fo(t,e){for(let r=0;r<3;r++)e.min[r]=Math.min(t[r],e.min[r]),e.max[r]=Math.max(t[r],e.max[r])}function Ud(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Nd="https://null.example",lo=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Ur.basename(new URL(t,Nd).pathname)}static extension(t){return Ur.extension(new URL(t,Nd).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let r=t.split("/"),s=e.split("/");r.pop();for(let a=0;a<s.length;a++)s[a]!=="."&&(s[a]===".."?r.pop():r.push(s[a]));return r.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function Cd(t){return Object.prototype.toString.call(t)==="[object Object]"}function wr(t){if(Cd(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let r=e.prototype;return!(Cd(r)===!1||Object.hasOwn(r,"isPrototypeOf")===!1)}var Fy=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),Wa=class zd{verbosity;static Verbosity=Fy;static DEFAULT_INSTANCE=new zd(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function Ly(t){var e=t[0],r=t[1],s=t[2],a=t[3],n=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],f=t[10],b=t[11],m=t[12],h=t[13],u=t[14],g=t[15],p=e*i-r*n,y=e*o-s*n,v=r*o-s*i,w=l*h-d*m,x=l*u-f*m,A=d*u-f*h,E=e*A-r*x+s*w,_=n*A-i*x+o*w,R=l*v-d*y+f*p,T=m*v-h*y+u*p;return c*E-a*_+g*R-b*T}function jy(t,e,r){var s=e[0],a=e[1],n=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],f=e[8],b=e[9],m=e[10],h=e[11],u=e[12],g=e[13],p=e[14],y=e[15],v=r[0],w=r[1],x=r[2],A=r[3];return t[0]=v*s+w*o+x*f+A*u,t[1]=v*a+w*c+x*b+A*g,t[2]=v*n+w*l+x*m+A*p,t[3]=v*i+w*d+x*h+A*y,v=r[4],w=r[5],x=r[6],A=r[7],t[4]=v*s+w*o+x*f+A*u,t[5]=v*a+w*c+x*b+A*g,t[6]=v*n+w*l+x*m+A*p,t[7]=v*i+w*d+x*h+A*y,v=r[8],w=r[9],x=r[10],A=r[11],t[8]=v*s+w*o+x*f+A*u,t[9]=v*a+w*c+x*b+A*g,t[10]=v*n+w*l+x*m+A*p,t[11]=v*i+w*d+x*h+A*y,v=r[12],w=r[13],x=r[14],A=r[15],t[12]=v*s+w*o+x*f+A*u,t[13]=v*a+w*c+x*b+A*g,t[14]=v*n+w*l+x*m+A*p,t[15]=v*i+w*d+x*h+A*y,t}function Dy(t,e){var r=e[0],s=e[1],a=e[2],n=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(r*r+s*s+a*a),t[1]=Math.sqrt(n*n+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function Uy(t,e){var r=new uo(3);Dy(r,e);var s=1/r[0],a=1/r[1],n=1/r[2],i=e[0]*s,o=e[1]*a,c=e[2]*n,l=e[4]*s,d=e[5]*a,f=e[6]*n,b=e[8]*s,m=e[9]*a,h=e[10]*n,u=i+d+h,g=0;return u>0?(g=Math.sqrt(u+1)*2,t[3]=.25*g,t[0]=(f-m)/g,t[1]=(b-c)/g,t[2]=(o-l)/g):i>d&&i>h?(g=Math.sqrt(1+i-d-h)*2,t[3]=(f-m)/g,t[0]=.25*g,t[1]=(o+l)/g,t[2]=(b+c)/g):d>h?(g=Math.sqrt(1+d-i-h)*2,t[3]=(b-c)/g,t[0]=(o+l)/g,t[1]=.25*g,t[2]=(f+m)/g):(g=Math.sqrt(1+h-i-d)*2,t[3]=(o-l)/g,t[0]=(b+c)/g,t[1]=(f+m)/g,t[2]=.25*g),t}var _e=class Ss{static identity(e){return e}static eq(e,r,s=1e-5){if(e.length!==r.length)return!1;for(let a=0;a<e.length;a++)if(Math.abs(e[a]-r[a])>s)return!1;return!0}static clamp(e,r,s){return e<r?r:e>s?s:e}static decodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return Math.round(Ss.clamp(e,0,1)*65535);case 5121:return Math.round(Ss.clamp(e,0,1)*255);case 5122:return Math.round(Ss.clamp(e,-1,1)*32767);case 5120:return Math.round(Ss.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,r,s,a){let n=co([e[0],e[1],e[2]]),i=co([e[4],e[5],e[6]]),o=co([e[8],e[9],e[10]]);Ly(e)<0&&(n=-n),r[0]=e[12],r[1]=e[13],r[2]=e[14];let c=e.slice(),l=1/n,d=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=f,c[9]*=f,c[10]*=f,Uy(s,c),a[0]=n,a[1]=i,a[2]=o}static compose(e,r,s,a){let n=a,i=r[0],o=r[1],c=r[2],l=r[3],d=i+i,f=o+o,b=c+c,m=i*d,h=i*f,u=i*b,g=o*f,p=o*b,y=c*b,v=l*d,w=l*f,x=l*b,A=s[0],E=s[1],_=s[2];return n[0]=(1-(g+y))*A,n[1]=(h+x)*A,n[2]=(u-w)*A,n[3]=0,n[4]=(h-x)*E,n[5]=(1-(m+y))*E,n[6]=(p+v)*E,n[7]=0,n[8]=(u+w)*_,n[9]=(p-v)*_,n[10]=(1-(m+g))*_,n[11]=0,n[12]=e[0],n[13]=e[1],n[14]=e[2],n[15]=1,n}};function zy(t,e){if(!!t!=!!e)return!1;let r=t.getChild(),s=e.getChild();return r===s||r.equals(s)}function Gy(t,e){if(!!t!=!!e)return!1;let r=t.values(),s=e.values();if(r.length!==s.length)return!1;for(let a=0;a<r.length;a++){let n=r[a],i=s[a];if(n.getChild()!==i.getChild()&&!n.getChild().equals(i.getChild()))return!1}return!0}function Ky(t,e){if(!!t!=!!e)return!1;let r=t.keys(),s=e.keys();if(r.length!==s.length)return!1;for(let a of r){let n=t.get(a),i=e.get(a);if(!!n!=!!i)return!1;let o=n.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function Gd(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let r=0;r<t.length;r++)if(t[r]!==e[r])return!1;return!0}function Kd(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!wr(t)||!wr(e))return t===e;let r=t,s=e,a=0,n=0,i;for(i in r)a++;for(i in s)n++;if(a!==n)return!1;for(i in r){let o=r[i],c=s[i];if(Va(o)&&Va(c)){if(!Gd(o,c))return!1}else if(wr(o)&&wr(c)){if(!Kd(o,c))return!1}else if(o!==c)return!1}return!0}function Va(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var Vy="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",Hy=999,qy=6,Bd=new Set,Wy=function(){let t="";for(let e=0;e<qy;e++)t+=Vy.charAt(Math.floor(Math.random()*42));return t},Xy=function(){for(let t=0;t<Hy;t++){let e=Wy();if(!Bd.has(e))return Bd.add(e),e}return""},Ht=t=>t,$y=new Set,bo=class extends Id{constructor(t,e=""){super(t),this[be].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,Ht)}copy(t,e=Ht){for(let r in this[be]){let s=this[be][r];if(s instanceof Gt)this[zt].has(r)||s.dispose();else if(s instanceof Ve||s instanceof xe)for(let a of s.values())a.dispose();else if(s instanceof Oe)for(let a of s.values())a.dispose()}for(let r in t[be]){let s=this[be][r],a=t[be][r];if(a instanceof Gt)this[zt].has(r)?s.getChild().copy(e(a.getChild()),e):this.setRef(r,e(a.getChild()),a.getAttributes());else if(a instanceof xe||a instanceof Ve)for(let n of a.values())this.addRef(r,e(n.getChild()),n.getAttributes());else if(a instanceof Oe)for(let n of a.keys()){let i=a.get(n);this.setRefMap(r,n,e(i.getChild()),i.getAttributes())}else wr(a)?this[be][r]=JSON.parse(JSON.stringify(a)):Array.isArray(a)||a instanceof ArrayBuffer||ArrayBuffer.isView(a)?this[be][r]=a.slice():this[be][r]=a}return this}equals(t,e=$y){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let r in this[be]){if(e.has(r))continue;let s=this[be][r],a=t[be][r];if(s instanceof Gt||a instanceof Gt){if(!zy(s,a))return!1}else if(s instanceof xe||a instanceof xe||s instanceof Ve||a instanceof Ve){if(!Gy(s,a))return!1}else if(s instanceof Oe||a instanceof Oe){if(!Ky(s,a))return!1}else if(wr(s)||wr(a)){if(!Kd(s,a))return!1}else if(Va(s)||Va(a)){if(!Gd(s,a))return!1}else if(s!==a)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},Qe=class extends bo{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Oe})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},Z=class Pe extends Qe{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:Pe.Type.SCALAR,componentType:Pe.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case Pe.Type.SCALAR:return 1;case Pe.Type.VEC2:return 2;case Pe.Type.VEC3:return 3;case Pe.Type.VEC4:return 4;case Pe.Type.MAT2:return 4;case Pe.Type.MAT3:return 9;case Pe.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case Pe.ComponentType.BYTE:case Pe.ComponentType.UNSIGNED_BYTE:return 1;case Pe.ComponentType.SHORT:case Pe.ComponentType.UNSIGNED_SHORT:return 2;case Pe.ComponentType.UNSIGNED_INT:case Pe.ComponentType.FLOAT:return 4;case Pe.ComponentType.FLOAT16:return 2;case Pe.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),a=this.getComponentType();if(this.getMin(e),r)for(let n=0;n<s;n++)e[n]=_e.decodeNormalizedInt(e[n],a);return e}getMin(e){let r=this.getArray(),s=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=1/0;for(let n=0;n<s*a;n+=a)for(let i=0;i<a;i++){let o=r[n+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),a=this.getComponentType();if(this.getMax(e),r)for(let n=0;n<s;n++)e[n]=_e.decodeNormalizedInt(e[n],a);return e}getMax(e){let r=this.get("array"),s=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=-1/0;for(let n=0;n<s*a;n+=a)for(let i=0;i<a;i++){let o=r[n+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return Pe.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let r=this.getElementSize(),s=this.getComponentType(),a=this.getArray();return this.getNormalized()?_e.decodeNormalizedInt(a[e*r],s):a[e*r]}setScalar(e,r){let s=this.getElementSize(),a=this.getComponentType(),n=this.getArray();return this.getNormalized()?n[e*s]=_e.encodeNormalizedInt(r,a):n[e*s]=r,this}getElement(e,r){let s=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)s?r[o]=_e.decodeNormalizedInt(i[e*a+o],n):r[o]=i[e*a+o];return r}setElement(e,r){let s=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)s?i[e*a+o]=_e.encodeNormalizedInt(r[o],n):i[e*a+o]=r[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?Yy(e):Pe.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function Yy(t){switch(t.constructor){case Float32Array:return Z.ComponentType.FLOAT;case Uint32Array:return Z.ComponentType.UNSIGNED_INT;case Uint16Array:return Z.ComponentType.UNSIGNED_SHORT;case Uint8Array:return Z.ComponentType.UNSIGNED_BYTE;case Int16Array:return Z.ComponentType.SHORT;case Int8Array:return Z.ComponentType.BYTE;case Float64Array:return Z.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return Z.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Vd=class extends Qe{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new xe,samplers:new xe})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},go=class extends Qe{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},Xa=class Hd extends Qe{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:Hd.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},qd=class extends Qe{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},$a=class Wd extends Qe{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Wd.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ie=class extends bo{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Me=class ho extends Qe{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:ho.WrapMode.REPEAT,wrapT:ho.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:Da,G:Ua,B:za,A:Jy}=ht,Ha=class Xd extends Qe{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Xd.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Me(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Me(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Me(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Me(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Me(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let r=this.get("baseColorFactor").slice();return r[3]=e,this.set("baseColorFactor",r)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:Da|Ua|za|Jy,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:Da|Ua|za,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:Da|Ua|za})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:Da})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:Ua|za})}},$d=class extends Qe{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new xe})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},Yd=class extends Qe{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new xe})}copy(t,e=Ht){if(e===Ht)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return _e.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),r=this.get("rotation").slice(),s=this.get("scale").slice();return _e.decompose(t,e,r,s),this.set("translation",e).set("rotation",r).set("scale",s)}getWorldTranslation(){let t=[0,0,0];return _e.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return _e.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return _e.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let s=this;s!=null;s=s.getParentNode())t.push(s);let e,r=t.pop().getMatrix();for(;e=t.pop();)jy(r,r,e.getMatrix());return r}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let r of t.listParents())r.propertyType==="Scene"&&r.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},Ms=class Jd extends Qe{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:Jd.Mode.TRIANGLES,material:null,indices:null,attributes:new Oe,targets:new xe})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,r){return this.setRefMap("attributes",e,r,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},Qy=class extends bo{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Oe})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},Qd=class extends Qe{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new xe})}copy(t,e=Ht){if(e===Ht)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},Zd=class extends Qe{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new xe})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},eu=class extends Qe{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||xt.extensionToMimeType(Ur.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=xt.extensionToMimeType(Ur.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",ae.assertView(t))}getSize(){let t=this.get("image");return t?xt.getSize(t,this.getMimeType()):null}},mo=class extends Qe{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${Ld}`,version:"2.0"},defaultScene:null,accessors:new xe,animations:new xe,buffers:new xe,cameras:new xe,materials:new xe,meshes:new xe,nodes:new xe,scenes:new xe,skins:new xe,textures:new xe})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=Ht){if(e===Ht)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let r of t.listRefMapKeys("extensions")){let s=t.getExtension(r);this.setExtension(r,e(s))}return this}_addChildOfRoot(t){return t instanceof Qd?this.addRef("scenes",t):t instanceof Yd?this.addRef("nodes",t):t instanceof $a?this.addRef("cameras",t):t instanceof Zd?this.addRef("skins",t):t instanceof $d?this.addRef("meshes",t):t instanceof Ha?this.addRef("materials",t):t instanceof eu?this.addRef("textures",t):t instanceof Vd?this.addRef("animations",t):t instanceof Z?this.addRef("accessors",t):t instanceof qd&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},Zy=class po{_graph=new oo;_root=new mo(this._graph);_logger=Wa.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return po._GRAPH_DOCUMENTS.get(e)||null}constructor(){po._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let r=e.map(s=>s.name);for(let s of e)await s(this,{stack:r});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(r=>r.extensionName===e)}createExtension(e){let r=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(s=>s.extensionName===r)||new e(this)}disposeExtension(e){let r=this.getRoot().listExtensionsUsed().find(s=>s.extensionName===e);r&&r.dispose()}createScene(e=""){return new Qd(this._graph,e)}createNode(e=""){return new Yd(this._graph,e)}createCamera(e=""){return new $a(this._graph,e)}createSkin(e=""){return new Zd(this._graph,e)}createMesh(e=""){return new $d(this._graph,e)}createPrimitive(){return new Ms(this._graph)}createPrimitiveTarget(e=""){return new Qy(this._graph,e)}createMaterial(e=""){return new Ha(this._graph,e)}createTexture(e=""){return new eu(this._graph,e)}createAnimation(e=""){return new Vd(this._graph,e)}createAnimationChannel(e=""){return new go(this._graph,e)}createAnimationSampler(e=""){return new Xa(this._graph,e)}createAccessor(e="",r=null){return r||(r=this.getRoot().listBuffers()[0]),new Z(this._graph,e).setBuffer(r)}createBuffer(e=""){return new qd(this._graph,e)}},ve=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=r=>{let s=r,a=s.target;a instanceof ie&&a.extensionName===this.extensionName&&(s.type==="node:create"&&this._addExtensionProperty(a),s.type==="node:dispose"&&this._removeExtensionProperty(a))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},e0=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let r=this.jsonDoc.json.textures[e.index];if(r.sampler===void 0)return;let s=this.jsonDoc.json.samplers[r.sampler];s.magFilter!==void 0&&t.setMagFilter(s.magFilter),s.minFilter!==void 0&&t.setMinFilter(s.minFilter),s.wrapS!==void 0&&t.setWrapS(s.wrapS),s.wrapT!==void 0&&t.setWrapT(s.wrapT)}},Od={logger:Wa.DEFAULT_INSTANCE,extensions:[],dependencies:{}},t0=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),r0=class{static read(t,e=Od){let r={...Od,...e},{json:s}=t,a=new Zy().setLogger(r.logger);this.validate(t,r);let n=new e0(t),i=s.asset,o=a.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),s.extras!==void 0&&a.getRoot().setExtras({...s.extras});let c=s.extensionsUsed||[],l=s.extensionsRequired||[];r.extensions.sort((p,y)=>p.EXTENSION_NAME>y.EXTENSION_NAME?1:-1);for(let p of r.extensions)if(c.includes(p.EXTENSION_NAME)){let y=a.createExtension(p).setRequired(l.includes(p.EXTENSION_NAME)),v=y.prereadTypes.filter(w=>!t0.has(w));v.length&&r.logger.warn(`Preread hooks for some types (${v.join()}), requested by extension ${y.extensionName}, are unsupported. Please file an issue or a PR.`);for(let w of y.readDependencies)y.install(w,r.dependencies[w])}let d=s.buffers||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Buffer")).forEach(p=>p.preread(n,"Buffer")),n.buffers=d.map(p=>{let y=a.createBuffer(p.name);return p.extras&&y.setExtras(p.extras),p.uri&&p.uri.indexOf("__")!==0&&y.setURI(p.uri),y}),n.bufferViewBuffers=(s.bufferViews||[]).map((p,y)=>{if(!n.bufferViews[y]){let v=t.json.buffers[p.buffer],w=v.uri?t.resources[v.uri]:t.resources[Vt],x=p.byteOffset||0;n.bufferViews[y]=ae.toView(w,x,p.byteLength)}return n.buffers[p.buffer]});let f=s.accessors||[];n.accessors=f.map(p=>{let y=n.bufferViewBuffers[p.bufferView],v=a.createAccessor(p.name,y).setType(p.type);return p.extras&&v.setExtras(p.extras),p.normalized!==void 0&&v.setNormalized(p.normalized),p.bufferView===void 0||v.setArray(Ka(p,n)),v});let b=s.images||[],m=s.textures||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Texture")).forEach(p=>p.preread(n,"Texture")),n.textures=b.map(p=>{let y=a.createTexture(p.name);if(p.extras&&y.setExtras(p.extras),p.bufferView!==void 0){let v=s.bufferViews[p.bufferView],w=t.json.buffers[v.buffer],x=w.uri?t.resources[w.uri]:t.resources[Vt],A=v.byteOffset||0,E=v.byteLength,_=x.slice(A,A+E);y.setImage(_)}else p.uri!==void 0&&(y.setImage(t.resources[p.uri]),p.uri.indexOf("__")!==0&&y.setURI(p.uri));if(p.mimeType!==void 0)y.setMimeType(p.mimeType);else if(p.uri){let v=Ur.extension(p.uri);y.setMimeType(xt.extensionToMimeType(v))}return y}),a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Material")).forEach(p=>p.preread(n,"Material")),n.materials=(s.materials||[]).map(p=>{let y=a.createMaterial(p.name);p.extras&&y.setExtras(p.extras),p.alphaMode!==void 0&&y.setAlphaMode(p.alphaMode),p.alphaCutoff!==void 0&&y.setAlphaCutoff(p.alphaCutoff),p.doubleSided!==void 0&&y.setDoubleSided(p.doubleSided);let v=p.pbrMetallicRoughness||{};if(v.baseColorFactor!==void 0&&y.setBaseColorFactor(v.baseColorFactor),p.emissiveFactor!==void 0&&y.setEmissiveFactor(p.emissiveFactor),v.metallicFactor!==void 0&&y.setMetallicFactor(v.metallicFactor),v.roughnessFactor!==void 0&&y.setRoughnessFactor(v.roughnessFactor),v.baseColorTexture!==void 0){let w=v.baseColorTexture,x=n.textures[m[w.index].source];y.setBaseColorTexture(x),n.setTextureInfo(y.getBaseColorTextureInfo(),w)}if(p.emissiveTexture!==void 0){let w=p.emissiveTexture,x=n.textures[m[w.index].source];y.setEmissiveTexture(x),n.setTextureInfo(y.getEmissiveTextureInfo(),w)}if(p.normalTexture!==void 0){let w=p.normalTexture,x=n.textures[m[w.index].source];y.setNormalTexture(x),n.setTextureInfo(y.getNormalTextureInfo(),w),p.normalTexture.scale!==void 0&&y.setNormalScale(p.normalTexture.scale)}if(p.occlusionTexture!==void 0){let w=p.occlusionTexture,x=n.textures[m[w.index].source];y.setOcclusionTexture(x),n.setTextureInfo(y.getOcclusionTextureInfo(),w),p.occlusionTexture.strength!==void 0&&y.setOcclusionStrength(p.occlusionTexture.strength)}if(v.metallicRoughnessTexture!==void 0){let w=v.metallicRoughnessTexture,x=n.textures[m[w.index].source];y.setMetallicRoughnessTexture(x),n.setTextureInfo(y.getMetallicRoughnessTextureInfo(),w)}return y}),a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Mesh")).forEach(p=>p.preread(n,"Mesh"));let h=s.meshes||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Primitive")).forEach(p=>p.preread(n,"Primitive")),n.meshes=h.map(p=>{let y=a.createMesh(p.name);return p.extras&&y.setExtras(p.extras),p.weights!==void 0&&y.setWeights(p.weights),(p.primitives||[]).forEach(v=>{let w=a.createPrimitive();v.extras&&w.setExtras(v.extras),v.material!==void 0&&w.setMaterial(n.materials[v.material]),v.mode!==void 0&&w.setMode(v.mode);for(let[A,E]of Object.entries(v.attributes||{}))w.setAttribute(A,n.accessors[E]);v.indices!==void 0&&w.setIndices(n.accessors[v.indices]);let x=p.extras&&p.extras.targetNames||[];(v.targets||[]).forEach((A,E)=>{let _=x[E]||E.toString(),R=a.createPrimitiveTarget(_);for(let[T,N]of Object.entries(A))R.setAttribute(T,n.accessors[N]);w.addTarget(R)}),y.addPrimitive(w)}),y}),n.cameras=(s.cameras||[]).map(p=>{let y=a.createCamera(p.name).setType(p.type);if(p.extras&&y.setExtras(p.extras),p.type===$a.Type.PERSPECTIVE){let v=p.perspective;y.setYFov(v.yfov),y.setZNear(v.znear),v.zfar!==void 0&&y.setZFar(v.zfar),v.aspectRatio!==void 0&&y.setAspectRatio(v.aspectRatio)}else{let v=p.orthographic;y.setZNear(v.znear).setZFar(v.zfar).setXMag(v.xmag).setYMag(v.ymag)}return y});let u=s.nodes||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Node")).forEach(p=>p.preread(n,"Node")),n.nodes=u.map(p=>{let y=a.createNode(p.name);if(p.extras&&y.setExtras(p.extras),p.translation!==void 0&&y.setTranslation(p.translation),p.rotation!==void 0&&y.setRotation(p.rotation),p.scale!==void 0&&y.setScale(p.scale),p.matrix!==void 0){let v=[0,0,0],w=[0,0,0,1],x=[1,1,1];_e.decompose(p.matrix,v,w,x),y.setTranslation(v),y.setRotation(w),y.setScale(x)}return p.weights!==void 0&&y.setWeights(p.weights),y}),n.skins=(s.skins||[]).map(p=>{let y=a.createSkin(p.name);p.extras&&y.setExtras(p.extras),p.inverseBindMatrices!==void 0&&y.setInverseBindMatrices(n.accessors[p.inverseBindMatrices]),p.skeleton!==void 0&&y.setSkeleton(n.nodes[p.skeleton]);for(let v of p.joints)y.addJoint(n.nodes[v]);return y}),u.map((p,y)=>{let v=n.nodes[y];(p.children||[]).forEach(w=>v.addChild(n.nodes[w])),p.mesh!==void 0&&v.setMesh(n.meshes[p.mesh]),p.camera!==void 0&&v.setCamera(n.cameras[p.camera]),p.skin!==void 0&&v.setSkin(n.skins[p.skin])}),n.animations=(s.animations||[]).map(p=>{let y=a.createAnimation(p.name);p.extras&&y.setExtras(p.extras);let v=(p.samplers||[]).map(w=>{let x=a.createAnimationSampler().setInput(n.accessors[w.input]).setOutput(n.accessors[w.output]).setInterpolation(w.interpolation||Xa.Interpolation.LINEAR);return w.extras&&x.setExtras(w.extras),y.addSampler(x),x});return(p.channels||[]).forEach(w=>{let x=a.createAnimationChannel().setSampler(v[w.sampler]).setTargetPath(w.target.path);w.target.node!==void 0&&x.setTargetNode(n.nodes[w.target.node]),w.extras&&x.setExtras(w.extras),y.addChannel(x)}),y});let g=s.scenes||[];return a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Scene")).forEach(p=>p.preread(n,"Scene")),n.scenes=g.map(p=>{let y=a.createScene(p.name);return p.extras&&y.setExtras(p.extras),(p.nodes||[]).map(v=>n.nodes[v]).forEach(v=>y.addChild(v)),y}),s.scene!==void 0&&a.getRoot().setDefaultScene(n.scenes[s.scene]),a.getRoot().listExtensionsUsed().forEach(p=>p.read(n)),f.forEach((p,y)=>{let v=n.accessors[y],w=!!p.sparse,x=!p.bufferView&&!v.getArray();(w||x)&&v.setSparse(!0).setArray(a0(p,n))}),a}static validate(t,e){let r=t.json;if(r.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${r.asset.version}".`);if(r.extensionsRequired){for(let s of r.extensionsRequired)if(!e.extensions.find(a=>a.EXTENSION_NAME===s))throw new Error(`Missing required extension, "${s}".`)}if(r.extensionsUsed)for(let s of r.extensionsUsed)e.extensions.find(a=>a.EXTENSION_NAME===s)||e.logger.warn(`Missing optional extension, "${s}".`)}};function s0(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],a=r.json.bufferViews[t.bufferView],n=qa[t.componentType],i=Z.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new n(t.count*i),d=new DataView(s.buffer,s.byteOffset,s.byteLength),f=a.byteStride;for(let b=0;b<t.count;b++)for(let m=0;m<i;m++){let h=c+b*f+m*o,u;switch(t.componentType){case Z.ComponentType.FLOAT:u=d.getFloat32(h,!0);break;case Z.ComponentType.UNSIGNED_INT:u=d.getUint32(h,!0);break;case Z.ComponentType.UNSIGNED_SHORT:u=d.getUint16(h,!0);break;case Z.ComponentType.UNSIGNED_BYTE:u=d.getUint8(h);break;case Z.ComponentType.SHORT:u=d.getInt16(h,!0);break;case Z.ComponentType.BYTE:u=d.getInt8(h);break;case Z.ComponentType.FLOAT16:u=d.getFloat16(h,!0);break;case Z.ComponentType.FLOAT64:u=d.getFloat64(h,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[b*i+m]=u}return l}function Ka(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],a=r.json.bufferViews[t.bufferView],n=qa[t.componentType],i=Z.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=i*o;if(a.byteStride!==void 0&&a.byteStride!==c)return s0(t,e);let l=s.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new n(s.buffer.slice(l,l+d))}function a0(t,e){let r=qa[t.componentType],s=Z.getElementSize(t.type),a;t.bufferView!==void 0?a=Ka(t,e):a=new r(t.count*s);let n=t.sparse;if(!n)return a;let i=n.count,o={...t,...n.indices,count:i,type:"SCALAR"},c={...t,...n.values,count:i},l=Ka(o,e),d=Ka(c,e);for(let f=0;f<o.count;f++)for(let b=0;b<s;b++)a[l[f]*s+b]=d[f*s+b];return a}var tu=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(tu||{}),Kt=class{_doc;jsonDoc;options;static BufferViewTarget=tu;static BufferViewUsage=Ty;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,r){this._doc=t,this.jsonDoc=e,this.options=r;let s=t.getRoot(),a=s.listBuffers().length,n=s.listTextures().length;this.bufferURIGenerator=new Pd(a>1,()=>r.basename||"buffer"),this.imageURIGenerator=new Pd(n>1,i=>n0(t,i)||r.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let r={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},s=JSON.stringify(r);this.samplerDefIndexMap.has(s)||(this.samplerDefIndexMap.set(s,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(r));let a={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(s)},n=JSON.stringify(a);this.textureDefIndexMap.has(n)||(this.textureDefIndexMap.set(n,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(a));let i={index:this.textureDefIndexMap.get(n)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(r=>r.getName()==="attributes"&&r.getAttributes().key==="POSITION"||r.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,r){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let s=xt.mimeTypeToExtension(r.getMimeType());t.uri=this.imageURIGenerator.createURI(r,s),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,r){let s=this.jsonDoc.resources;if(!(t in s)){s[t]=e;return}if(e===s[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let a=`Resource URI "${t}" already assigned to different data.`;if(!r){this.logger.warn(a);return}throw new Error(a)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let r of this._doc.getGraph().listParentEdges(t)){let{usage:s}=r.getAttributes();if(s)return s;r.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${r.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let r=this._accessorUsageMap.get(t);if(r&&r!==e)throw new Error(`Accessor with usage "${r}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Pd=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let r=this.basename(t);return this.counter[r]=this.counter[r]||1,`${r}_${this.counter[r]++}.${e}`}else return`${this.basename(t)}.${e}`}};function n0(t,e){let r=t.getGraph().listParentEdges(e).find(s=>s.getParent()!==t.getRoot());return r?r.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Ga}=Kt,{UNSIGNED_INT:i0,UNSIGNED_SHORT:o0,UNSIGNED_BYTE:c0}=Z.ComponentType,l0=new Set(["Accessor","Buffer","Material","Mesh"]),d0=class{static write(t,e){let r=t.getGraph(),s=t.getRoot(),a={asset:{generator:`glTF-Transform ${Ld}`,...s.getAsset()},extras:{...s.getExtras()}},n={json:a,resources:{}},i=new Kt(t,n,e),o=e.logger||Wa.DEFAULT_INSTANCE,c=new Set(e.extensions.map(u=>u.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let u of l){let g=u.prewriteTypes.filter(p=>!l0.has(p));g.length&&o.warn(`Prewrite hooks for some types (${g.join()}), requested by extension ${u.extensionName}, are unsupported. Please file an issue or a PR.`);for(let p of u.writeDependencies)u.install(p,e.dependencies[p])}function f(u,g,p,y){let v=[],w=0;for(let A of u){let E=i.createAccessorDef(A);E.bufferView=a.bufferViews.length;let _=A.getArray(),R=ae.pad(ae.toView(_));E.byteOffset=w,w+=R.byteLength,v.push(R),i.accessorIndexMap.set(A,a.accessors.length),a.accessors.push(E)}let x={buffer:g,byteOffset:p,byteLength:ae.concat(v).byteLength};return y&&(x.target=y),a.bufferViews.push(x),{buffers:v,byteLength:w}}function b(u,g,p){let y=u[0].getCount(),v=0;for(let _ of u){let R=i.createAccessorDef(_);R.bufferView=a.bufferViews.length,R.byteOffset=v;let T=_.getElementSize(),N=_.getComponentSize();v+=ae.padNumber(T*N),i.accessorIndexMap.set(_,a.accessors.length),a.accessors.push(R)}let w=y*v,x=new ArrayBuffer(w),A=new DataView(x);for(let _=0;_<y;_++){let R=0;for(let T of u){let N=T.getElementSize(),C=T.getComponentSize(),I=T.getComponentType(),P=T.getArray();for(let O=0;O<N;O++){let L=_*v+R+O*C,z=P[_*N+O];switch(I){case Z.ComponentType.FLOAT:A.setFloat32(L,z,!0);break;case Z.ComponentType.BYTE:A.setInt8(L,z);break;case Z.ComponentType.SHORT:A.setInt16(L,z,!0);break;case Z.ComponentType.UNSIGNED_BYTE:A.setUint8(L,z);break;case Z.ComponentType.UNSIGNED_SHORT:A.setUint16(L,z,!0);break;case Z.ComponentType.UNSIGNED_INT:A.setUint32(L,z,!0);break;case Z.ComponentType.FLOAT16:A.setFloat16(L,z,!0);break;case Z.ComponentType.FLOAT64:A.setFloat64(L,z,!0);break;default:throw new Error("Unexpected component type: "+I)}}R+=ae.padNumber(N*C)}}let E={buffer:g,byteOffset:p,byteLength:w,byteStride:v,target:Kt.BufferViewTarget.ARRAY_BUFFER};return a.bufferViews.push(E),{byteLength:w,buffers:[new Uint8Array(x)]}}function m(u,g,p){let y=[],v=0,w=new Map,x=-1/0,A=!1;for(let I of u){let P=i.createAccessorDef(I);a.accessors.push(P),i.accessorIndexMap.set(I,a.accessors.length-1);let O=[],L=[],z=[],V=new Array(I.getElementSize()).fill(0);for(let ee=0,Y=I.getCount();ee<Y;ee++)if(I.getElement(ee,z),!_e.eq(z,V,0)){x=Math.max(ee,x),O.push(ee);for(let H=0;H<z.length;H++)L.push(z[H])}let q=O.length,$={accessorDef:P,count:q};if(w.set(I,$),q===0)continue;q>I.getCount()/2&&(A=!0);let re=qa[I.getComponentType()];$.indices=O,$.values=new re(L)}if(!Number.isFinite(x))return{buffers:y,byteLength:v};A&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let E=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,_=x<255?c0:x<65535?o0:i0,R={buffer:g,byteOffset:p+v,byteLength:0};for(let I of u){let P=w.get(I);if(P.count===0)continue;P.indicesByteOffset=R.byteLength;let O=ae.pad(ae.toView(new E(P.indices)));y.push(O),v+=O.byteLength,R.byteLength+=O.byteLength}a.bufferViews.push(R);let T=a.bufferViews.length-1,N={buffer:g,byteOffset:p+v,byteLength:0};for(let I of u){let P=w.get(I);if(P.count===0)continue;P.valuesByteOffset=N.byteLength;let O=ae.pad(ae.toView(P.values));y.push(O),v+=O.byteLength,N.byteLength+=O.byteLength}a.bufferViews.push(N);let C=a.bufferViews.length-1;for(let I of u){let P=w.get(I);P.count!==0&&(P.accessorDef.sparse={count:P.count,indices:{bufferView:T,byteOffset:P.indicesByteOffset,componentType:_},values:{bufferView:C,byteOffset:P.valuesByteOffset}})}return{buffers:y,byteLength:v}}if(a.accessors=[],a.bufferViews=[],a.samplers=[],a.textures=[],a.images=s.listTextures().map((u,g)=>{let p=i.createPropertyDef(u);u.getMimeType()&&(p.mimeType=u.getMimeType());let y=u.getImage();return y&&i.createImageData(p,y,u),i.imageIndexMap.set(u,g),p}),l.filter(u=>u.prewriteTypes.includes("Accessor")).forEach(u=>u.prewrite(i,"Accessor")),s.listAccessors().forEach(u=>{let g=i.accessorUsageGroupedByParent,p=i.accessorParents;if(i.accessorIndexMap.has(u))return;let y=i.getAccessorUsage(u);if(i.addAccessorToUsageGroup(u,y),g.has(y)){let v=r.listParents(u).find(w=>w.propertyType!=="Root");p.set(u,v)}}),l.filter(u=>u.prewriteTypes.includes("Buffer")).forEach(u=>u.prewrite(i,"Buffer")),(s.listAccessors().length>0||i.otherBufferViews.size>0||s.listTextures().length>0&&e.format==="GLB")&&s.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");a.buffers=[],s.listBuffers().forEach((u,g)=>{let p=i.createPropertyDef(u),y=i.accessorUsageGroupedByParent,v=u.listParents().filter(T=>T instanceof Z),w=new Set(v.map(T=>i.accessorParents.get(T))),x=new Map(Array.from(w).map((T,N)=>[T,N])),A={};for(let T of v){if(i.accessorIndexMap.has(T))continue;let N=i.getAccessorUsage(T),C=N;if(y.has(N)){let I=i.accessorParents.get(T);C+=`:${x.get(I)}`}A[C]||={usage:N,accessors:[]},A[C].accessors.push(T)}let E=[],_=a.buffers.length,R=0;for(let{usage:T,accessors:N}of Object.values(A))if(T===Ga.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let C=b(N,_,R);R+=C.byteLength;for(let I of C.buffers)E.push(I)}else if(T===Ga.ARRAY_BUFFER)for(let C of N){let I=b([C],_,R);R+=I.byteLength;for(let P of I.buffers)E.push(P)}else if(T===Ga.SPARSE){let C=m(N,_,R);R+=C.byteLength;for(let I of C.buffers)E.push(I)}else if(T===Ga.ELEMENT_ARRAY_BUFFER){let C=Kt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,I=f(N,_,R,C);R+=I.byteLength;for(let P of I.buffers)E.push(P)}else{let C=f(N,_,R);R+=C.byteLength;for(let I of C.buffers)E.push(I)}if(i.imageBufferViews.length&&g===0){for(let T=0;T<i.imageBufferViews.length;T++)if(a.bufferViews[a.images[T].bufferView].byteOffset=R,R+=i.imageBufferViews[T].byteLength,E.push(i.imageBufferViews[T]),R%8){let N=8-R%8;R+=N,E.push(new Uint8Array(N))}}if(i.otherBufferViews.has(u))for(let T of i.otherBufferViews.get(u))a.bufferViews.push({buffer:_,byteOffset:R,byteLength:T.byteLength}),i.otherBufferViewsIndexMap.set(T,a.bufferViews.length-1),R+=T.byteLength,E.push(T);if(R){let T;e.format==="GLB"?T=Vt:(T=i.bufferURIGenerator.createURI(u,"bin"),p.uri=T),p.byteLength=R,i.assignResourceURI(T,ae.concat(E),!0)}a.buffers.push(p),i.bufferIndexMap.set(u,g)}),s.listAccessors().find(u=>!u.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(u=>u.prewriteTypes.includes("Material")).forEach(u=>u.prewrite(i,"Material")),a.materials=s.listMaterials().map((u,g)=>{let p=i.createPropertyDef(u);if(u.getAlphaMode()!==Ha.AlphaMode.OPAQUE&&(p.alphaMode=u.getAlphaMode()),u.getAlphaMode()===Ha.AlphaMode.MASK&&(p.alphaCutoff=u.getAlphaCutoff()),u.getDoubleSided()&&(p.doubleSided=!0),p.pbrMetallicRoughness={},_e.eq(u.getBaseColorFactor(),[1,1,1,1])||(p.pbrMetallicRoughness.baseColorFactor=u.getBaseColorFactor()),_e.eq(u.getEmissiveFactor(),[0,0,0])||(p.emissiveFactor=u.getEmissiveFactor()),u.getRoughnessFactor()!==1&&(p.pbrMetallicRoughness.roughnessFactor=u.getRoughnessFactor()),u.getMetallicFactor()!==1&&(p.pbrMetallicRoughness.metallicFactor=u.getMetallicFactor()),u.getBaseColorTexture()){let y=u.getBaseColorTexture(),v=u.getBaseColorTextureInfo();p.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(y,v)}if(u.getEmissiveTexture()){let y=u.getEmissiveTexture(),v=u.getEmissiveTextureInfo();p.emissiveTexture=i.createTextureInfoDef(y,v)}if(u.getNormalTexture()){let y=u.getNormalTexture(),v=u.getNormalTextureInfo(),w=i.createTextureInfoDef(y,v);u.getNormalScale()!==1&&(w.scale=u.getNormalScale()),p.normalTexture=w}if(u.getOcclusionTexture()){let y=u.getOcclusionTexture(),v=u.getOcclusionTextureInfo(),w=i.createTextureInfoDef(y,v);u.getOcclusionStrength()!==1&&(w.strength=u.getOcclusionStrength()),p.occlusionTexture=w}if(u.getMetallicRoughnessTexture()){let y=u.getMetallicRoughnessTexture(),v=u.getMetallicRoughnessTextureInfo();p.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(y,v)}return i.materialIndexMap.set(u,g),p}),l.filter(u=>u.prewriteTypes.includes("Mesh")).forEach(u=>u.prewrite(i,"Mesh")),a.meshes=s.listMeshes().map((u,g)=>{let p=i.createPropertyDef(u),y=null;return p.primitives=u.listPrimitives().map(v=>{let w={attributes:{}};w.mode=v.getMode();let x=v.getMaterial();x&&(w.material=i.materialIndexMap.get(x)),Object.keys(v.getExtras()).length&&(w.extras=v.getExtras());let A=v.getIndices();A&&(w.indices=i.accessorIndexMap.get(A));for(let E of v.listSemantics())w.attributes[E]=i.accessorIndexMap.get(v.getAttribute(E));for(let E of v.listTargets()){let _={};for(let R of E.listSemantics())_[R]=i.accessorIndexMap.get(E.getAttribute(R));w.targets=w.targets||[],w.targets.push(_)}return v.listTargets().length&&!y&&(y=v.listTargets().map(E=>E.getName())),w}),u.getWeights().length&&(p.weights=u.getWeights()),y&&(p.extras=p.extras||{},p.extras.targetNames=y),i.meshIndexMap.set(u,g),p}),a.cameras=s.listCameras().map((u,g)=>{let p=i.createPropertyDef(u);if(p.type=u.getType(),p.type===$a.Type.PERSPECTIVE){p.perspective={znear:u.getZNear(),zfar:u.getZFar(),yfov:u.getYFov()};let y=u.getAspectRatio();y!==null&&(p.perspective.aspectRatio=y)}else p.orthographic={znear:u.getZNear(),zfar:u.getZFar(),xmag:u.getXMag(),ymag:u.getYMag()};return i.cameraIndexMap.set(u,g),p}),a.nodes=s.listNodes().map((u,g)=>{let p=i.createPropertyDef(u);return _e.eq(u.getTranslation(),[0,0,0])||(p.translation=u.getTranslation()),_e.eq(u.getRotation(),[0,0,0,1])||(p.rotation=u.getRotation()),_e.eq(u.getScale(),[1,1,1])||(p.scale=u.getScale()),u.getWeights().length&&(p.weights=u.getWeights()),i.nodeIndexMap.set(u,g),p}),a.skins=s.listSkins().map((u,g)=>{let p=i.createPropertyDef(u),y=u.getInverseBindMatrices();y&&(p.inverseBindMatrices=i.accessorIndexMap.get(y));let v=u.getSkeleton();return v&&(p.skeleton=i.nodeIndexMap.get(v)),p.joints=u.listJoints().map(w=>i.nodeIndexMap.get(w)),i.skinIndexMap.set(u,g),p}),s.listNodes().forEach((u,g)=>{let p=a.nodes[g],y=u.getMesh();y&&(p.mesh=i.meshIndexMap.get(y));let v=u.getCamera();v&&(p.camera=i.cameraIndexMap.get(v));let w=u.getSkin();w&&(p.skin=i.skinIndexMap.get(w)),u.listChildren().length>0&&(p.children=u.listChildren().map(x=>i.nodeIndexMap.get(x)))}),a.animations=s.listAnimations().map((u,g)=>{let p=i.createPropertyDef(u),y=new Map;return p.samplers=u.listSamplers().map((v,w)=>{let x=i.createPropertyDef(v);return x.input=i.accessorIndexMap.get(v.getInput()),x.output=i.accessorIndexMap.get(v.getOutput()),x.interpolation=v.getInterpolation(),y.set(v,w),x}),p.channels=u.listChannels().map(v=>{let w=i.createPropertyDef(v);return w.sampler=y.get(v.getSampler()),w.target={node:i.nodeIndexMap.get(v.getTargetNode()),path:v.getTargetPath()},w}),i.animationIndexMap.set(u,g),p}),a.scenes=s.listScenes().map((u,g)=>{let p=i.createPropertyDef(u);return p.nodes=u.listChildren().map(y=>i.nodeIndexMap.get(y)),i.sceneIndexMap.set(u,g),p});let h=s.getDefaultScene();return h&&(a.scene=s.listScenes().indexOf(h)),a.extensionsUsed=l.map(u=>u.extensionName),a.extensionsRequired=d.map(u=>u.extensionName),l.forEach(u=>u.write(i)),u0(a),n}};function u0(t){let e=[];for(let r in t){let s=t[r];(Array.isArray(s)&&s.length===0||s===null||s===""||s&&typeof s=="object"&&Object.keys(s).length===0)&&e.push(r)}for(let r of e)delete t[r]}var f0=class{_logger=Wa.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let r=Fd(e)?this._binaryToJSON(e):{json:JSON.parse(ae.decodeText(e)),resources:{}};return await this._readResourcesExternal(r,this.dirname(t)),this._readResourcesInternal(r),r}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),r0.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(ae.assertView(t));this._readResourcesInternal(e);let r=e.json;if(r.buffers&&r.buffers.some(s=>h0(e,s)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(r.images&&r.images.some(s=>p0(e,s)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(ae.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return d0.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:r}=await this.writeJSON(t,{format:"GLB"}),s=new Uint32Array([1179937895,2,12]),a=JSON.stringify(e),n=ae.pad(ae.encodeText(a),32),i=ae.toView(new Uint32Array([n.byteLength,1313821514])),o=ae.concat([i,n]);s[s.length-1]+=o.byteLength;let c=Object.values(r)[0];if(!c||!c.byteLength)return ae.concat([ae.toView(s),o]);let l=ae.pad(c,0),d=ae.toView(new Uint32Array([l.byteLength,5130562])),f=ae.concat([d,l]);return s[s.length-1]+=f.byteLength,ae.concat([ae.toView(s),o,f])}async _readResourcesExternal(t,e){let r=t.json.images||[],s=t.json.buffers||[],a=[...r,...s].map(async n=>{let i=n.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&r.includes(n))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(a)}_readResourcesInternal(t){function e(r){if(r.uri){if(r.uri in t.resources){ae.assertView(t.resources[r.uri]);return}if(r.uri.match(/data:/)){let s=`__${Xy()}.${Ur.extension(r.uri)}`;t.resources[s]=ae.createBufferFromDataURI(r.uri),r.uri=s}}}(t.json.images||[]).forEach(r=>{if(r.bufferView===void 0&&r.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(r)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:r}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(s=>({...s}))),r&&(t.json.buffers=r.map(s=>({...s}))),t}_binaryToJSON(t){if(!Fd(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let r=20,s=e[0],a=ae.decodeText(ae.toView(t,r,s)),n=JSON.parse(a),i=r+s;if(t.byteLength<=i)return{json:n,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:n,resources:{}};let c=o[0],l=ae.toView(t,i+8,c);return{json:n,resources:{[Vt]:l}}}};function h0(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function p0(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function Fd(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var ru=class extends f0{_fetchConfig;constructor(t=lo.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let r=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await r.arrayBuffer());case"text":return r.text()}}resolve(t,e){return lo.resolve(t,e)}dirname(t){return lo.dirname(t)}};function b0(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var xr=class{constructor(e,r,s,a){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+r,s),this._littleEndian=a,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),r=this._dataView.getUint32(this._offset+4,this._littleEndian),s=e+2**32*r;return this._offset+=8,s}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let r=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,r}_skip(e){return this._offset+=e,this}_scan(e,r=0){let s=this._offset,a=0;for(;this._dataView.getUint8(this._offset)!==r&&a<e;)a++,this._offset++;return a<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+s,a)}};var RA=new Uint8Array([0]),Ze=[171,75,84,88,32,50,48,187,13,10,26,10];function su(t){return new TextDecoder().decode(t)}function Ya(t){let e=new Uint8Array(t.buffer,t.byteOffset,Ze.length);if(e[0]!==Ze[0]||e[1]!==Ze[1]||e[2]!==Ze[2]||e[3]!==Ze[3]||e[4]!==Ze[4]||e[5]!==Ze[5]||e[6]!==Ze[6]||e[7]!==Ze[7]||e[8]!==Ze[8]||e[9]!==Ze[9]||e[10]!==Ze[10]||e[11]!==Ze[11])throw new Error("Missing KTX 2.0 identifier.");let r=b0(),s=17*Uint32Array.BYTES_PER_ELEMENT,a=new xr(t,Ze.length,s,!0);r.vkFormat=a._nextUint32(),r.typeSize=a._nextUint32(),r.pixelWidth=a._nextUint32(),r.pixelHeight=a._nextUint32(),r.pixelDepth=a._nextUint32(),r.layerCount=a._nextUint32(),r.faceCount=a._nextUint32(),r.levelCount=a._nextUint32(),r.supercompressionScheme=a._nextUint32();let n=a._nextUint32(),i=a._nextUint32(),o=a._nextUint32(),c=a._nextUint32(),l=a._nextUint64(),d=a._nextUint64(),f=Math.max(r.levelCount,1)*3*8,b=new xr(t,Ze.length+s,f,!0);for(let de=0,B=Math.max(r.levelCount,1);de<B;de++)r.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+b._nextUint64(),b._nextUint64()),uncompressedByteLength:b._nextUint64()});let m=new xr(t,n,i,!0);m._skip(4);let h=m._nextUint16(),u=m._nextUint16(),g=m._nextUint16(),p=m._nextUint16(),y=m._nextUint8(),v=m._nextUint8(),w=m._nextUint8(),x=m._nextUint8(),A=[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],E=[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],R={vendorId:h,descriptorType:u,versionNumber:g,colorModel:y,colorPrimaries:v,transferFunction:w,flags:x,texelBlockDimension:A,bytesPlane:E,samples:[]},C=(p/4-6)/4;for(let de=0;de<C;de++){let B={bitOffset:m._nextUint16(),bitLength:m._nextUint8(),channelType:m._nextUint8(),samplePosition:[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};B.channelType&64?(B.sampleLower=m._nextInt32(),B.sampleUpper=m._nextInt32()):(B.sampleLower=m._nextUint32(),B.sampleUpper=m._nextUint32()),R.samples[de]=B}r.dataFormatDescriptor.length=0,r.dataFormatDescriptor.push(R);let I=new xr(t,o,c,!0);for(;I._offset<c;){let de=I._nextUint32(),B=I._scan(de),K=su(B);if(r.keyValue[K]=I._nextUint8Array(de-B.byteLength-1),K.match(/^ktx/i)){let te=su(r.keyValue[K]);r.keyValue[K]=te.substring(0,te.lastIndexOf("\0"))}let W=de%4?4-de%4:0;I._skip(W)}if(d<=0)return r;let P=new xr(t,l,d,!0),O=P._nextUint16(),L=P._nextUint16(),z=P._nextUint32(),V=P._nextUint32(),q=P._nextUint32(),$=P._nextUint32(),re=[];for(let de=0,B=Math.max(r.levelCount,1);de<B;de++)re.push({imageFlags:P._nextUint32(),rgbSliceByteOffset:P._nextUint32(),rgbSliceByteLength:P._nextUint32(),alphaSliceByteOffset:P._nextUint32(),alphaSliceByteLength:P._nextUint32()});let ee=l+P._offset,Y=ee+z,H=Y+V,ue=H+q,Se=new Uint8Array(t.buffer,t.byteOffset+ee,z),ze=new Uint8Array(t.buffer,t.byteOffset+Y,V),Fe=new Uint8Array(t.buffer,t.byteOffset+H,q),Le=new Uint8Array(t.buffer,t.byteOffset+ue,$);return r.globalData={endpointCount:O,selectorCount:L,imageDescs:re,endpointsData:Se,selectorsData:ze,tablesData:Fe,extendedData:Le},r}var qt="EXT_mesh_gpu_instancing",Rt="EXT_mesh_features",tt="EXT_meshopt_compression",se="EXT_structural_metadata",Ja="EXT_texture_webp",Qa="EXT_texture_avif",x0="KHR_accessor_float16",k0="KHR_accessor_float64",Ce="KHR_draco_mesh_compression",It="KHR_lights_punctual",Wt="KHR_materials_anisotropy",Xt="KHR_materials_clearcoat",$t="KHR_materials_diffuse_transmission",Yt="KHR_materials_dispersion",Jt="KHR_materials_emissive_strength",Qt="KHR_materials_ior",Zt="KHR_materials_iridescence",er="KHR_materials_pbrSpecularGlossiness",tr="KHR_materials_sheen",rr="KHR_materials_specular",sr="KHR_materials_transmission",zr="KHR_materials_unlit",ar="KHR_materials_volume",at="KHR_materials_variants",au="KHR_mesh_primitive_restart",nu="KHR_mesh_quantization",nr="KHR_node_visibility",Za="KHR_texture_basisu",ir="KHR_texture_transform",pt="KHR_xmp_json_ld",S0=class extends ie{static EXTENSION_NAME=Rt;init(){this.extensionName=Rt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},M0=class extends ie{static EXTENSION_NAME=Rt;init(){this.extensionName=Rt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Me(this.graph,"textureInfo");return t.setMinFilter(Me.MagFilter.NEAREST),t.setMagFilter(Me.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},E0=class extends ie{static EXTENSION_NAME=Rt;init(){this.extensionName=Rt,this.propertyType="Features",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new xe([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},Es=Rt,So=class extends ve{extensionName=Rt;static EXTENSION_NAME=Rt;createFeatures(){return new E0(this.document.getGraph())}createFeatureID(){return new S0(this.document.getGraph())}createFeatureIDTexture(){return new M0(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,r)=>{(e.primitives||[]).forEach((s,a)=>{this._readPrimitive(t,r,s,a)})}),this}_readPrimitive(t,e,r,s){if(!r.extensions||!r.extensions[Es])return;let a=this.createFeatures(),n=r.extensions[Es];for(let i of n.featureIds){let o=A0(this.document,this,t,i);a.addFeatureID(o)}t.meshes[e].listPrimitives()[s].setExtension(Es,a)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let r of this.document.getRoot().listMeshes()){let s=e[t.meshIndexMap.get(r)];r.listPrimitives().forEach((a,n)=>{let i=s.primitives[n];this._writePrimitive(t,a,i)})}return this}_writePrimitive(t,e,r){let s=e.getExtension(Es);if(!s)return;let a={featureIds:[]};s.listFeatureIDs().forEach(n=>{a.featureIds.push(T0(this.document,t,n))}),r.extensions=r.extensions||{},r.extensions[Es]=a}};function A0(t,e,r,s){let a=e.createFeatureID().setFeatureCount(s.featureCount);s.nullFeatureId!==void 0&&a.setNullFeatureID(s.nullFeatureId),s.label!==void 0&&a.setLabel(s.label),s.attribute!==void 0&&a.setAttribute(s.attribute);let n=s.texture;if(n!==void 0){let i=_0(e,r,n);a.setTexture(i)}if(s.propertyTable!==void 0){let i=t.getRoot().getExtension(se).listPropertyTables();a.setPropertyTable(i[s.propertyTable])}return a}function _0(t,e,r){let s=t.createFeatureIDTexture(),{json:a}=e.jsonDoc;if(r.channels&&s.setChannels(r.channels),r.index!==void 0){let n=a.textures[r.index].source;s.setTexture(e.textures[n]),e.setTextureInfo(s.getTextureInfo(),r)}return s}function T0(t,e,r){let s=t.getRoot(),a={featureCount:r.getFeatureCount()};if(r.getNullFeatureID()!=null&&(a.nullFeatureId=r.getNullFeatureID()),r.getLabel()&&(a.label=r.getLabel()),r.getAttribute()!=null&&(a.attribute=r.getAttribute()),r.getTexture()){let n=r.getTexture(),i=n.getTexture(),o=n.getTextureInfo();a.texture=e.createTextureInfoDef(i,o);let c=n.getChannels();_e.eq(c,[0])||(a.texture.channels=c)}if(r.getPropertyTable()){let n=s.getExtension(se),i=r.getPropertyTable();a.propertyTable=n.listPropertyTables().indexOf(i)}return a}var wo="INSTANCE_ATTRIBUTE",I0=class extends ie{static EXTENSION_NAME=qt;init(){this.extensionName=qt,this.propertyType="InstancedMesh",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Oe})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:wo})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},R0=class extends ve{static EXTENSION_NAME=qt;extensionName=qt;prewriteTypes=[D.ACCESSOR];createInstancedMesh(){return new I0(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let s=e.extensions[qt],a=this.createInstancedMesh();for(let n in s.attributes)a.setAttribute(n,t.accessors[s.attributes[n]]);t.nodes[r].setExtension(qt,a)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(wo);for(let e of this.properties)for(let r of e.listAttributes())t.addAccessorToUsageGroup(r,wo);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(r=>{let s=r.getExtension(qt);if(s){let a=t.nodeIndexMap.get(r),n=e.json.nodes[a],i={attributes:{}};s.listSemantics().forEach(o=>{let c=s.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),n.extensions=n.extensions||{},n.extensions[qt]=i}}),this}},N0=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function C0(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[tt].fallback}var{BYTE:B0,SHORT:iu,FLOAT:O0}=Z.ComponentType,{encodeNormalizedInt:ou,decodeNormalizedInt:xo}=_e;function P0(t,e,r,s){let{filter:a,bits:n}=s,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(r!=="ATTRIBUTES")return i;if(a!=="NONE"){let o=t.getNormalized()?F0(t):new Float32Array(i.array);switch(a){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=O0,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,n);break;case"OCTAHEDRAL":i.byteStride=n>8?8:4,i.componentType=n>8?iu:B0,i.normalized=!0,o=t.getElementSize()===3?j0(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,n);break;case"QUATERNION":i.byteStride=8,i.componentType=iu,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,n);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>xo(c,t.getComponentType())),i.max=i.max.map(c=>xo(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>ou(c,i.componentType)),i.max=i.max.map(c=>ou(c,i.componentType)))}else i.byteStride%4&&(i.array=L0(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function F0(t){let e=t.getComponentType(),r=t.getArray(),s=new Float32Array(r.length);for(let a=0;a<r.length;a++)s[a]=xo(r[a],e);return s}function L0(t,e){let r=ae.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,s=t.length/e,a=new t.constructor(s*r);for(let n=0;n*e<t.length;n++)for(let i=0;i<e;i++)a[n*r+i]=t[n*e+i];return a}function j0(t){let e=new Float32Array(t.length*4/3);for(let r=0,s=t.length/3;r<s;r++)e[r*4]=t[r*3],e[r*4+1]=t[r*3+1],e[r*4+2]=t[r*3+2];return e}function D0(t,e){return e===Kt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(r=>r instanceof Ms&&r.getMode()===Ms.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function U0(t,e){let r=e.getGraph().listParentEdges(t).filter(s=>!(s.getParent()instanceof mo));for(let s of r){let a=s.getName(),n=s.getAttributes().key||"",i=s.getParent().propertyType===D.PRIMITIVE_TARGET;if(a==="indices")return{filter:"NONE"};if(a==="attributes"){if(n==="POSITION")return{filter:"NONE"};if(n==="TEXCOORD_0")return{filter:"NONE"};if(n.startsWith("JOINTS_"))return{filter:"NONE"};if(n.startsWith("WEIGHTS_"))return{filter:"NONE"};if(n==="NORMAL"||n==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(a==="output"){let o=Mu(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(a==="input")return{filter:"NONE"};if(a==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function Mu(t){for(let e of t.listParents())if(e instanceof Xa){for(let r of e.listParents())if(r instanceof go)return r.getTargetPath()}return null}var cu={method:"quantize"},Mo=class extends ve{extensionName=tt;prereadTypes=[D.BUFFER,D.PRIMITIVE];prewriteTypes=[D.BUFFER,D.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=tt;static EncoderMethod=N0;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=cu;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...cu,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${tt}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${tt}]: Missing WASM support.`)}return e===D.BUFFER?this._prereadBuffers(t):e===D.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((r,s)=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let a=r.extensions[tt],n=a.byteOffset||0,i=a.byteLength||0,o=a.count,c=a.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[a.buffer],f=d.uri?e.resources[d.uri]:e.resources[Vt],b=ae.toView(f,n,i);this._decoder.decodeGltfBuffer(l,o,c,b,a.mode,a.filter),t.bufferViews[s]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(r=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let s=r.extensions[tt],a=t.buffers[s.buffer],n=t.buffers[r.buffer],i=e.json.buffers[r.buffer];C0(i)&&this._decoderFallbackBufferMap.set(n,a)})}read(t){if(!this.isRequired())return this;for(let[e,r]of this._decoderFallbackBufferMap){for(let s of e.listParents())s instanceof Z&&s.swap(e,r);e.dispose()}return this}prewrite(t,e){return e===D.ACCESSOR?this._prewriteAccessors(t):e===D.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,r=this._encoder,s=this._encoderOptions,a=this.document.getGraph(),n=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(n),o=1,c=new Map,l=d=>{for(let f of a.listParents(d)){if(f.propertyType===D.ROOT)continue;let b=c.get(d);return b===void 0&&c.set(d,b=o++),b}return-1};this._encoderFallbackBuffer=n,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(Mu(d)==="weights"||d.getSparse())continue;let f=t.getAccessorUsage(d),b=t.accessorUsageGroupedByParent.has(f)?l(d):null,m=D0(d,f),h=s.method==="filter"?U0(d,this.document):{filter:"NONE"},u=P0(d,r,m,h),{array:g,byteStride:p}=u,y=d.getBuffer();if(!y)throw new Error(`${tt}: Missing buffer for accessor.`);let v=this.document.getRoot().listBuffers().indexOf(y),w=[f,b,m,h.filter,p,v].join(":"),x=this._encoderBufferViews[w],A=this._encoderBufferViewData[w],E=this._encoderBufferViewAccessors[w];(!x||!A)&&(E=this._encoderBufferViewAccessors[w]=[],A=this._encoderBufferViewData[w]=[],x=this._encoderBufferViews[w]={buffer:i,target:Kt.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===Kt.BufferViewUsage.ARRAY_BUFFER?p:void 0,extensions:{[tt]:{buffer:v,byteOffset:0,byteLength:0,mode:m,filter:h.filter!=="NONE"?h.filter:void 0,byteStride:p,count:0}}});let _=t.createAccessorDef(d);_.componentType=u.componentType,_.normalized=u.normalized,_.byteOffset=x.byteLength,_.min&&u.min&&(_.min=u.min),_.max&&u.max&&(_.max=u.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(_),E.push(_),A.push(new Uint8Array(g.buffer,g.byteOffset,g.byteLength)),x.byteLength+=g.byteLength,x.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let r in this._encoderBufferViews){let s=this._encoderBufferViews[r],a=this._encoderBufferViewData[r],n=this.document.getRoot().listBuffers()[s.extensions[tt].buffer],i=t.otherBufferViews.get(n)||[],{count:o,byteStride:c,mode:l}=s.extensions[tt],d=ae.concat(a),f=e.encodeGltfBuffer(d,o,c,l),b=ae.pad(f);s.extensions[tt].byteLength=f.byteLength,a.length=0,a.push(b),i.push(b),t.otherBufferViews.set(n,i)}}write(t){let e=0;for(let n in this._encoderBufferViews){let i=this._encoderBufferViews[n],o=this._encoderBufferViewData[n][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[n];for(let m of l)m.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],f=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let b=d.extensions[tt];b.byteOffset=f,e+=ae.padNumber(i.byteLength)}let r=this._encoderFallbackBuffer,s=t.bufferIndexMap.get(r),a=t.jsonDoc.json.buffers[s];return a.byteLength=e,a.extensions={[tt]:{fallback:!0}},r.dispose(),this}},z0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="StructuralMetadata",this.parentTypes=[D.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new Ve,propertyTextures:new Ve,propertyAttributes:new Ve})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},G0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Oe,enums:new Oe})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},K0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Oe})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},V0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},H0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new Ve})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},q0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},W0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Oe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},X0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},$0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Oe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Y0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Me(this.graph,"textureInfo");return t.setMinFilter(Me.MagFilter.NEAREST),t.setMagFilter(Me.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},J0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Oe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Q0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Z0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="NodeStructuralMetadata",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},ev=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new Ve,propertyAttributes:new Ve})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},tv=class extends ve{extensionName=se;static EXTENSION_NAME=se;prewriteTypes=[D.BUFFER];prereadTypes=[D.SCENE];createStructuralMetadata(){return new z0(this.document.getGraph())}createSchema(){return new G0(this.document.getGraph())}createClass(){return new K0(this.document.getGraph())}createClassProperty(){return new V0(this.document.getGraph())}createEnum(){return new H0(this.document.getGraph())}createEnumValue(){return new q0(this.document.getGraph())}createPropertyTable(){return new W0(this.document.getGraph())}createPropertyTableProperty(){return new X0(this.document.getGraph())}createPropertyTexture(){return new $0(this.document.getGraph())}createPropertyTextureProperty(){return new Y0(this.document.getGraph())}createPropertyAttribute(){return new J0(this.document.getGraph())}createPropertyAttributeProperty(){return new Q0(this.document.getGraph())}createNodeStructuralMetadata(){return new Z0(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new ev(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:r}=t.jsonDoc,s=r.extensions[se],a=rv(this,t,s);return e.setExtension(se,a),(r.meshes||[]).forEach((n,i)=>{let o=t.meshes[i].listPrimitives();(n.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(a,d,c)})}),(r.nodes||[]).forEach((n,i)=>{this._readNode(t.nodes[i],n)}),this}_readPrimitive(t,e,r){if(!r.extensions||!r.extensions.EXT_structural_metadata)return;let s=this.createMeshPrimitiveStructuralMetadata(),a=r.extensions[se],n=t.listPropertyTextures(),i=a.propertyTextures||[];for(let l of i){let d=n[l];s.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=a.propertyAttributes||[];for(let l of c){let d=o[l];s.addPropertyAttribute(d)}e.setExtension(se,s)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let r=e.extensions[se],s=this.createNodeStructuralMetadata().setClass(r.class).setProperties(r.properties);t.setExtension(se,s)}write(t){let e=this.document.getRoot(),r=e.getExtension(se);if(!r)return this;let s=t.jsonDoc.json,a=pv(t,r);s.extensions=s.extensions||{},s.extensions[se]=a;let n=e.listMeshes(),i=s.meshes;if(i)for(let l of n){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,b)=>{let m=d.primitives[b];this._writePrimitive(r,f,m)})}let o=e.listNodes(),c=s.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,r){let s=e.getExtension(se);if(!s)return;let a=t.listPropertyTextures(),n=t.listPropertyAttributes(),i,o,c=s.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let b=a.indexOf(f);if(b>=0)i.push(b);else throw new Error(`${se}: Invalid property texture in mesh primitive`)}}let l=s.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let b=n.indexOf(f);if(b>=0)o.push(b);else throw new Error(`${se}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};r.extensions=r.extensions||{},r.extensions[se]=d}_writeNode(t,e){let r=t.getExtension("EXT_structural_metadata");r&&(e.extensions=e.extensions||{},e.extensions[se]={class:r.getClass(),properties:r.getProperties()})}prewrite(t,e){return e===D.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,r=e.getRoot().getExtension(se);t.jsonDoc.json.bufferViews||=[];for(let s of r.listPropertyTables())for(let a of s.listPropertyValues()){let n=Av(e,t);n.push(a.getValues());let i=a.getArrayOffsets();i&&n.push(i);let o=a.getStringOffsets();o&&n.push(o)}}};function rv(t,e,r){let s=t.createStructuralMetadata();if(r.schema!==void 0){let o=sv(t,r.schema);s.setSchema(o)}else if(r.schemaUri){let o=r.schemaUri;s.setSchemaUri(o)}let a=r.propertyTextures||[];for(let o of a){let c=cv(t,e,o);s.addPropertyTexture(c)}let n=r.propertyTables||[];for(let o of n){let c=dv(t,e,o);s.addPropertyTable(c)}let i=r.propertyAttributes||[];for(let o of i){let c=fv(t,o);s.addPropertyAttribute(c)}return s}function sv(t,e){let r=t.createSchema().setId(e.id);e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.version!==void 0&&r.setVersion(e.version);let s=e.classes||{};for(let n of Object.keys(s)){let i=s[n];r.setClass(n,av(t,i))}let a=e.enums||{};for(let n of Object.keys(a))r.setEnum(n,iv(t,a[n]));return r}function av(t,e){let r=t.createClass();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description);let s=e.properties||{};for(let a of Object.keys(s)){let n=nv(t,s[a]);r.setProperty(a,n)}return r}function nv(t,e){let r=t.createClassProperty().setType(e.type);return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.componentType!==void 0&&r.setComponentType(e.componentType),e.enumType!==void 0&&r.setEnumType(e.enumType),e.array!==void 0&&r.setArray(e.array),e.count!==void 0&&r.setCount(e.count),e.normalized!==void 0&&r.setNormalized(e.normalized),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),e.required!==void 0&&r.setRequired(e.required),e.noData!==void 0&&r.setNoData(e.noData),e.default!==void 0&&r.setDefault(e.default),r}function iv(t,e){let r=t.createEnum();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.valueType!==void 0&&r.setValueType(e.valueType);let s=e.values||{};for(let a of s)r.addEnumValue(ov(t,a));return r}function ov(t,e){let r=t.createEnumValue();return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.value!==void 0&&r.setValue(e.value),r}function cv(t,e,r){let s=t.createPropertyTexture();s.setClass(r.class),r.name!==void 0&&s.setName(r.name);let a=r.properties||{};for(let n of Object.keys(a)){let i=lv(t,e,a[n]);s.setProperty(n,i)}return s}function lv(t,e,r){let s=t.createPropertyTextureProperty(),a=e.jsonDoc.json.textures||[];r.channels&&s.setChannels(r.channels);let n=a[r.index].source;if(n!==void 0){let i=e.textures[n];s.setTexture(i);let o=s.getTextureInfo();o&&e.setTextureInfo(o,r)}return r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function dv(t,e,r){let s=t.createPropertyTable().setClass(r.class).setCount(r.count);r.name!==void 0&&s.setName(r.name);let a=r.properties||{};for(let n of Object.keys(a)){let i=uv(t,e,a[n]);s.setProperty(n,i)}return s}function uv(t,e,r){let s=t.createPropertyTableProperty(),a=yo(e,r.values);if(s.setValues(a),r.arrayOffsets!==void 0){let n=yo(e,r.arrayOffsets);s.setArrayOffsets(n)}if(r.stringOffsets!==void 0){let n=yo(e,r.stringOffsets);s.setStringOffsets(n)}return r.arrayOffsetType!==void 0&&s.setArrayOffsetType(r.arrayOffsetType),r.stringOffsetType!==void 0&&s.setStringOffsetType(r.stringOffsetType),r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function fv(t,e){let r=t.createPropertyAttribute();r.setClass(e.class),e.name!==void 0&&r.setName(e.name);let s=e.properties||{};for(let a of Object.keys(s)){let n=hv(t,s[a]);r.setProperty(a,n)}return r}function hv(t,e){let r=t.createPropertyAttributeProperty();return r.setAttribute(e.attribute),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),r}function pv(t,e){let r={},s=e.getSchema();s&&(r.schema=bv(s));let a=e.getSchemaUri();a&&(r.schemaUri=a);let n=e.listPropertyTables();if(n.length>0){let c=[];for(let l of n){let d=wv(t,l);c.push(d)}r.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=Mv(t,l);c.push(d)}r.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=kv(l);c.push(d)}r.propertyAttributes=c}return r}function bv(t){let e={id:t.getId()},r=t.listClassKeys();if(r.length>0){e.classes={};for(let a of r){let n=gv(t.getClass(a));e.classes[a]=n}}let s=t.listEnumKeys();if(s.length>0){e.enums={};for(let a of s){let n=yv(t.getEnum(a));e.enums[a]=n}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function gv(t){let e={},r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let a=t.getProperty(s);e.properties[s]=mv(a)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function mv(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function yv(t){let e={values:t.listValues().map(vv)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function vv(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function wv(t,e){let r={class:e.getClass(),count:e.getCount()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let a of s){let n=xv(t,e.getProperty(a));r.properties[a]=n}}return r}function xv(t,e){let r=e.getValues(),s={values:t.otherBufferViewsIndexMap.get(r)};if(e.getArrayOffsets()){let a=e.getArrayOffsets();s.arrayOffsets=t.otherBufferViewsIndexMap.get(a)}if(e.getStringOffsets()){let a=e.getStringOffsets();s.stringOffsets=t.otherBufferViewsIndexMap.get(a)}return e.getArrayOffsetType()!=null&&(s.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(s.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(s.offset=e.getOffset()),e.getScale()!=null&&(s.scale=e.getScale()),e.getMax()!=null&&(s.max=e.getMax()),e.getMin()!=null&&(s.min=e.getMin()),s}function kv(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let a=Sv(t.getProperty(s));e.properties[s]=a}}return e}function Sv(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function Mv(t,e){let r={class:e.getClass()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let a of s){let n=Ev(t,e.getProperty(a));r.properties[a]=n}}return r}function Ev(t,e){let r=e.getTexture(),s=e.getTextureInfo(),a=e.getChannels(),n=t.createTextureInfoDef(r,s);return _e.eq(a,[0])||(n.channels=a),e.getOffset()!=null&&(n.offset=e.getOffset()),e.getScale()!=null&&(n.scale=e.getScale()),e.getMax()!=null&&(n.max=e.getMax()),e.getMin()!=null&&(n.min=e.getMin()),n}function yo(t,e){let r=t.jsonDoc,s=r.json.buffers||[],a=(r.json.bufferViews||[])[e],n=s[a.buffer],i=n.uri?r.resources[n.uri]:r.resources[Vt],o=a.byteOffset||0,c=a.byteLength;return i.slice(o,o+c)}function Av(t,e){let r=t.getRoot().listBuffers()[0],s=e.otherBufferViews.get(r);return s||(s=[],e.otherBufferViews.set(r,s)),s}var _v=class{match(t){return t.length>=12&&ae.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),r=lu(e,0);if(!r)return null;let s=r.end;for(;r=lu(e,s);)if(r.type==="meta")s=r.start+4;else if(r.type==="iprp"||r.type==="ipco")s=r.start;else{if(r.type==="ispe")return[e.getUint32(r.start+4),e.getUint32(r.start+8)];if(r.type==="mdat")break;s=r.end}return null}getChannels(t){return 4}},Tv=class extends ve{extensionName=Qa;prereadTypes=[D.TEXTURE];static EXTENSION_NAME=Qa;static register(){xt.registerFormat("image/avif",new _v)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Qa].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/avif"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(a=>{a.source===s&&(a.extensions=a.extensions||{},a.extensions[Qa]={source:a.source},delete a.source)})}}),this}};function lu(t,e){if(t.byteLength<4+e)return null;let r=t.getUint32(e);return t.byteLength<r+e||r<8?null:{type:ae.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+r}}var Iv=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=ae.decodeText(t.slice(0,4)),r=ae.decodeText(t.slice(8,12));if(e!=="RIFF"||r!=="WEBP")return null;let s=new DataView(t.buffer,t.byteOffset),a=12;for(;a<s.byteLength;){let n=ae.decodeText(new Uint8Array([s.getUint8(a),s.getUint8(a+1),s.getUint8(a+2),s.getUint8(a+3)])),i=s.getUint32(a+4,!0);if(n==="VP8 ")return[s.getInt16(a+14,!0)&16383,s.getInt16(a+16,!0)&16383];if(n==="VP8L"){let o=s.getUint8(a+9),c=s.getUint8(a+10),l=s.getUint8(a+11),d=s.getUint8(a+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}a+=8+i+i%2}return null}getChannels(t){return 4}},Rv=class extends ve{extensionName=Ja;prereadTypes=[D.TEXTURE];static EXTENSION_NAME=Ja;static register(){xt.registerFormat("image/webp",new Iv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Ja].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/webp"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(a=>{a.source===s&&(a.extensions=a.extensions||{},a.extensions[Ja]={source:a.source},delete a.source)})}}),this}},du=x0,Nv=class extends ve{extensionName=du;static EXTENSION_NAME=du;read(t){return this}write(t){return this}},uu=k0,Cv=class extends ve{extensionName=uu;static EXTENSION_NAME=uu;read(t){return this}write(t){return this}},je,Eu,Au;function Bv(t,e){let r=new je.DecoderBuffer;try{if(r.Init(e,e.length),t.GetEncodedGeometryType(r)!==je.TRIANGULAR_MESH)throw new Error(`[${Ce}] Unknown geometry type.`);let s=new je.Mesh;if(!t.DecodeBufferToMesh(r,s).ok()||s.ptr===0)throw new Error(`[${Ce}] Decoding failure.`);return s}finally{je.destroy(r)}}function Ov(t,e){let r=e.num_faces()*3,s,a;if(e.num_points()<=65534){let n=r*Uint16Array.BYTES_PER_ELEMENT;s=je._malloc(n),t.GetTrianglesUInt16Array(e,n,s),a=new Uint16Array(je.HEAPU16.buffer,s,r).slice()}else{let n=r*Uint32Array.BYTES_PER_ELEMENT;s=je._malloc(n),t.GetTrianglesUInt32Array(e,n,s),a=new Uint32Array(je.HEAPU32.buffer,s,r).slice()}return je._free(s),a}function Pv(t,e,r,s){let a=Au[s.componentType],n=Eu[s.componentType],i=r.num_components(),o=e.num_points()*i,c=o*n.BYTES_PER_ELEMENT,l=je._malloc(c);t.GetAttributeDataArrayForAllPoints(e,r,a,c,l);let d=new n(je.HEAPF32.buffer,l,o).slice();return je._free(l),d}function Fv(t){je=t,Eu={[Z.ComponentType.FLOAT]:Float32Array,[Z.ComponentType.UNSIGNED_INT]:Uint32Array,[Z.ComponentType.UNSIGNED_SHORT]:Uint16Array,[Z.ComponentType.UNSIGNED_BYTE]:Uint8Array,[Z.ComponentType.SHORT]:Int16Array,[Z.ComponentType.BYTE]:Int8Array},Au={[Z.ComponentType.FLOAT]:je.DT_FLOAT32,[Z.ComponentType.UNSIGNED_INT]:je.DT_UINT32,[Z.ComponentType.UNSIGNED_SHORT]:je.DT_UINT16,[Z.ComponentType.UNSIGNED_BYTE]:je.DT_UINT8,[Z.ComponentType.SHORT]:je.DT_INT16,[Z.ComponentType.BYTE]:je.DT_INT8}}var ct,Lv=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),_u={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},fu={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:_u,quantizationVolume:"mesh"};function jv(t){ct=t}function Dv(t,e=fu){let r={...fu,...e};r.quantizationBits={..._u,...e.quantizationBits};let s=new ct.MeshBuilder,a=new ct.Mesh,n=new ct.ExpertEncoder(a),i={},o=new ct.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let u of t.listSemantics()){let g=t.getAttribute(u);if(g.getSparse()){l=!0;continue}let p=Uv(u),y=zv(s,g.getComponentType(),a,ct[p],g.getCount(),g.getElementSize(),g.getArray());if(y===-1)throw new Error(`Error compressing "${u}" attribute.`);if(i[u]=y,r.quantizationVolume==="mesh"||u!=="POSITION")n.SetAttributeQuantization(y,r.quantizationBits[p]);else if(typeof r.quantizationVolume=="object"){let{quantizationVolume:v}=r,w=Math.max(v.max[0]-v.min[0],v.max[1]-v.min[1],v.max[2]-v.min[2]);n.SetAttributeExplicitQuantization(y,r.quantizationBits[p],g.getElementSize(),v.min,w)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new ko("Primitive must have indices.");s.AddFacesToMesh(a,d.getCount()/3,d.getArray()),n.SetSpeedOptions(r.encodeSpeed,r.decodeSpeed),n.SetTrackEncodedProperties(!0),r.method===0||c||l?n.SetEncodingMethod(ct.MESH_SEQUENTIAL_ENCODING):n.SetEncodingMethod(ct.MESH_EDGEBREAKER_ENCODING);let f=n.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new ko("Error applying Draco compression.");let b=new Uint8Array(f);for(let u=0;u<f;++u)b[u]=o.GetValue(u);let m=n.GetNumberOfEncodedPoints(),h=n.GetNumberOfEncodedFaces()*3;return ct.destroy(o),ct.destroy(a),ct.destroy(s),ct.destroy(n),{numVertices:m,numIndices:h,data:b,attributeIDs:i}}function Uv(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function zv(t,e,r,s,a,n,i){switch(e){case Z.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(r,s,a,n,i);case Z.ComponentType.BYTE:return t.AddInt8Attribute(r,s,a,n,i);case Z.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(r,s,a,n,i);case Z.ComponentType.SHORT:return t.AddInt16Attribute(r,s,a,n,i);case Z.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(r,s,a,n,i);case Z.ComponentType.FLOAT:return t.AddFloatAttribute(r,s,a,n,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var ko=class extends Error{},Gv=class extends ve{extensionName=Ce;prereadTypes=[D.PRIMITIVE];prewriteTypes=[D.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Ce;static EncoderMethod=Lv;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,Fv(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,jv(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Ce}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),r=t.jsonDoc,s=new Map;try{let a=r.json.meshes||[];for(let n of a)for(let i of n.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Ce],[c,l]=s.get(o.bufferView)||[];if(!l||!c){let d=r.json.bufferViews[o.bufferView],f=r.json.buffers[d.buffer],b=f.uri?r.resources[f.uri]:r.resources[Vt],m=d.byteOffset||0,h=d.byteLength,u=ae.toView(b,m,h);c=new this._decoderModule.Decoder,l=Bv(c,u),s.set(o.bufferView,[c,l]),e.debug(`[${Ce}] Decompressed ${u.byteLength} bytes.`)}for(let d in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[d]],b=c.GetAttributeByUniqueId(l,o.attributes[d]),m=Pv(c,l,b,f);t.accessors[i.attributes[d]].setArray(m)}i.indices!==void 0&&t.accessors[i.indices].setArray(Ov(c,l))}}finally{for(let[a,n]of Array.from(s.values()))this._decoderModule.destroy(a),this._decoderModule.destroy(n)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Ce}] Please install extension dependency, "draco3d.encoder".`);let r=this.document.getLogger();r.debug(`[${Ce}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let s=Kv(this.document),a=new Map,n="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?r.warn(`[${Ce}]: quantizationVolume=scene requires exactly 1 scene.`):n=Dd(this.document.getRoot().listScenes().pop()));for(let i of Array.from(s.keys())){let o=s.get(i);if(!o)throw new Error("Unexpected primitive.");if(a.has(o)){a.set(o,a.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=Dv(i,{...this._encoderOptions,quantizationVolume:n})}catch(m){if(m instanceof ko){r.warn(`[${Ce}]: ${m.message} Skipping primitive compression.`);continue}throw m}a.set(o,d);let f=t.createAccessorDef(c);f.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),d.numVertices>65534&&Z.getComponentSize(f.componentType)<=2?f.componentType=Z.ComponentType.UNSIGNED_INT:d.numVertices>254&&Z.getComponentSize(f.componentType)<=1&&(f.componentType=Z.ComponentType.UNSIGNED_SHORT);for(let m of i.listSemantics()){let h=i.getAttribute(m);if(d.attributeIDs[m]===void 0)continue;let u=t.createAccessorDef(h);u.count=d.numVertices,t.accessorIndexMap.set(h,l.length),l.push(u)}let b=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(b)||t.otherBufferViews.set(b,[]),t.otherBufferViews.get(b).push(d.data)}return r.debug(`[${Ce}] Compressed ${s.size} primitives.`),t.extensionData[Ce]={primitiveHashMap:s,primitiveEncodingMap:a},this}write(t){let e=t.extensionData[Ce];for(let r of this.document.getRoot().listMeshes()){let s=t.jsonDoc.json.meshes[t.meshIndexMap.get(r)];for(let a=0;a<r.listPrimitives().length;a++){let n=r.listPrimitives()[a],i=s.primitives[a],o=e.primitiveHashMap.get(n);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Ce]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let r=t.jsonDoc.json;r.extensionsUsed=(r.extensionsUsed||[]).filter(s=>s!==Ce),r.extensionsRequired=(r.extensionsRequired||[]).filter(s=>s!==Ce)}return this}};function Kv(t){let e=t.getLogger(),r=new Set,s=new Set,a=0,n=0;for(let f of t.getRoot().listMeshes())for(let b of f.listPrimitives())b.getIndices()?b.getMode()!==Ms.Mode.TRIANGLES?(s.add(b),n++):r.add(b):(s.add(b),a++);a>0&&e.warn(`[${Ce}] Skipping Draco compression of ${a} non-indexed primitives.`),n>0&&e.warn(`[${Ce}] Skipping Draco compression of ${n} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,d=new Map;for(let f of Array.from(r)){let b=hu(f,o);if(l.has(b)){d.set(f,b);continue}if(c.has(f.getIndices())){let m=f.getIndices(),h=m.clone();o.set(h,t.getRoot().listAccessors().length-1),f.swap(m,h)}for(let m of f.listAttributes())if(c.has(m)){let h=m.clone();o.set(h,t.getRoot().listAccessors().length-1),f.swap(m,h)}b=hu(f,o),l.add(b),d.set(f,b),c.set(f.getIndices(),b);for(let m of f.listAttributes())c.set(m,b)}for(let f of Array.from(c.keys())){let b=new Set(f.listParents().map(m=>m.propertyType));if(b.size!==2||!b.has(D.PRIMITIVE)||!b.has(D.ROOT))throw new Error(`[${Ce}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(r)){let b=d.get(f),m=f.getIndices();if(c.get(m)!==b||f.listAttributes().some(h=>c.get(h)!==b))throw new Error(`[${Ce}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(s)){let b=f.getIndices();if(c.has(b)||f.listAttributes().some(m=>c.has(m)))throw new Error(`[${Ce}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function hu(t,e){let r=[],s=t.getIndices();r.push(e.get(s));for(let a of t.listAttributes())r.push(e.get(a));return r.sort().join("|")}var pu=class Tu extends ie{static EXTENSION_NAME=It;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=It,this.propertyType="Light",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:Tu.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},Vv=class extends ve{extensionName=It;static EXTENSION_NAME=It;createLight(t=""){return new pu(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let r=(e.json.extensions.KHR_lights_punctual.lights||[]).map(s=>{let a=this.createLight().setName(s.name||"").setType(s.type);return s.extras&&a.setExtras(s.extras),s.color!==void 0&&a.setColor(s.color),s.intensity!==void 0&&a.setIntensity(s.intensity),s.range!==void 0&&a.setRange(s.range),s.spot?.innerConeAngle!==void 0&&a.setInnerConeAngle(s.spot.innerConeAngle),s.spot?.outerConeAngle!==void 0&&a.setOuterConeAngle(s.spot.outerConeAngle),a});return e.json.nodes.forEach((s,a)=>{if(!s.extensions||!s.extensions.KHR_lights_punctual)return;let n=s.extensions[It];t.nodes[a].setExtension(It,r[n.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let r=[],s=new Map;for(let a of this.properties){let n=a,i=t.createPropertyDef(a);i.type=n.getType(),_e.eq(n.getColor(),[1,1,1])||(i.color=n.getColor()),n.getIntensity()!==1&&(i.intensity=n.getIntensity()),n.getRange()!=null&&(i.range=n.getRange()),n.getName()&&(i.name=n.getName()),n.getType()===pu.Type.SPOT&&(i.spot={innerConeAngle:n.getInnerConeAngle(),outerConeAngle:n.getOuterConeAngle()}),r.push(i),s.set(n,r.length-1)}return this.document.getRoot().listNodes().forEach(a=>{let n=a.getExtension(It);if(n){let i=t.nodeIndexMap.get(a),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[It]={light:s.get(n)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[It]={lights:r},this}},{R:Hv,G:qv,B:Wv}=ht,Xv=class extends ie{static EXTENSION_NAME=Wt;init(){this.extensionName=Wt,this.propertyType="Anisotropy",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Me(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:Hv|qv|Wv})}},$v=class extends ve{static EXTENSION_NAME=Wt;extensionName=Wt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createAnisotropy(){return new Xv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[n].setExtension(Wt,i);let o=a.extensions[Wt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[s[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Wt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Wt]=i,s.getAnisotropyStrength()>0&&(i.anisotropyStrength=s.getAnisotropyStrength()),s.getAnisotropyRotation()!==0&&(i.anisotropyRotation=s.getAnisotropyRotation()),s.getAnisotropyTexture()){let o=s.getAnisotropyTexture(),c=s.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:bu,G:gu,B:Yv}=ht,Jv=class extends ie{static EXTENSION_NAME=Xt;init(){this.extensionName=Xt,this.propertyType="Clearcoat",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Me(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Me(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Me(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:bu})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:gu})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:bu|gu|Yv})}},Qv=class extends ve{static EXTENSION_NAME=Xt;extensionName=Xt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createClearcoat(){return new Jv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[n].setExtension(Xt,i);let o=a.extensions[Xt];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[s[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[s[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[s[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Xt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Xt]=i,i.clearcoatFactor=s.getClearcoatFactor(),i.clearcoatRoughnessFactor=s.getClearcoatRoughnessFactor(),s.getClearcoatTexture()){let o=s.getClearcoatTexture(),c=s.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatRoughnessTexture()){let o=s.getClearcoatRoughnessTexture(),c=s.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatNormalTexture()){let o=s.getClearcoatNormalTexture(),c=s.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),s.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=s.getClearcoatNormalScale())}}}),this}},{R:Zv,G:ew,B:tw,A:rw}=ht,sw=class extends ie{static EXTENSION_NAME=$t;init(){this.extensionName=$t,this.propertyType="DiffuseTransmission",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Me(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Me(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:rw})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:Zv|ew|tw})}},aw=class extends ve{extensionName=$t;static EXTENSION_NAME=$t;createDiffuseTransmission(){return new sw(this.document.getGraph())}read(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[n].setExtension($t,i);let o=a.extensions[$t];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listMaterials()){let s=r.getExtension($t);if(!s)continue;let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[$t]=i,i.diffuseTransmissionFactor=s.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=s.getDiffuseTransmissionColorFactor(),s.getDiffuseTransmissionTexture()){let o=s.getDiffuseTransmissionTexture(),c=s.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(s.getDiffuseTransmissionColorTexture()){let o=s.getDiffuseTransmissionColorTexture(),c=s.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},nw=class extends ie{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="Dispersion",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},iw=class extends ve{static EXTENSION_NAME=Yt;extensionName=Yt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createDispersion(){return new nw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let s=this.createDispersion();t.materials[r].setExtension(Yt,s);let a=e.extensions[Yt];a.extras&&s.setExtras(a.extras),a.dispersion!==void 0&&s.setDispersion(a.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Yt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);n.extensions=n.extensions||{},n.extensions[Yt]=i,i.dispersion=s.getDispersion()}}),this}},ow=class extends ie{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="EmissiveStrength",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},cw=class extends ve{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createEmissiveStrength(){return new ow(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let s=this.createEmissiveStrength();t.materials[r].setExtension(Jt,s);let a=e.extensions[Jt];a.extras&&s.setExtras(a.extras),a.emissiveStrength!==void 0&&s.setEmissiveStrength(a.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Jt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);n.extensions=n.extensions||{},n.extensions[Jt]=i,i.emissiveStrength=s.getEmissiveStrength()}}),this}},lw=class extends ie{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="IOR",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},dw=class extends ve{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createIOR(){return new lw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let s=this.createIOR();t.materials[r].setExtension(Qt,s);let a=e.extensions[Qt];a.extras&&s.setExtras(a.extras),a.ior!==void 0&&s.setIOR(a.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Qt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);n.extensions=n.extensions||{},n.extensions[Qt]=i,i.ior=s.getIOR()}}),this}},{R:uw,G:fw}=ht,hw=class extends ie{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="Iridescence",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Me(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Me(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:uw})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:fw})}},pw=class extends ve{static EXTENSION_NAME=Zt;extensionName=Zt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createIridescence(){return new hw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[n].setExtension(Zt,i);let o=a.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[s[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[s[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Zt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Zt]=i,s.getIridescenceFactor()>0&&(i.iridescenceFactor=s.getIridescenceFactor()),s.getIridescenceIOR()!==1.3&&(i.iridescenceIor=s.getIridescenceIOR()),s.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=s.getIridescenceThicknessMinimum()),s.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=s.getIridescenceThicknessMaximum()),s.getIridescenceTexture()){let o=s.getIridescenceTexture(),c=s.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(s.getIridescenceThicknessTexture()){let o=s.getIridescenceThicknessTexture(),c=s.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:mu,G:yu,B:vu,A:wu}=ht,bw=class extends ie{static EXTENSION_NAME=er;init(){this.extensionName=er,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Me(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Me(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:mu|yu|vu|wu,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:mu|yu|vu|wu})}},gw=class extends ve{static EXTENSION_NAME=er;extensionName=er;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createPBRSpecularGlossiness(){return new bw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[n].setExtension(er,i);let o=a.extensions[er];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[s[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[s[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(er);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[er]=i,i.diffuseFactor=s.getDiffuseFactor(),i.specularFactor=s.getSpecularFactor(),i.glossinessFactor=s.getGlossinessFactor(),s.getDiffuseTexture()){let o=s.getDiffuseTexture(),c=s.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularGlossinessTexture()){let o=s.getSpecularGlossinessTexture(),c=s.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:mw,G:yw,B:vw,A:ww}=ht,xw=class extends ie{static EXTENSION_NAME=tr;init(){this.extensionName=tr,this.propertyType="Sheen",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Me(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Me(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:mw|yw|vw,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:ww})}},kw=class extends ve{static EXTENSION_NAME=tr;extensionName=tr;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createSheen(){return new xw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[n].setExtension(tr,i);let o=a.extensions[tr];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[s[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[s[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(tr);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[tr]=i,i.sheenColorFactor=s.getSheenColorFactor(),i.sheenRoughnessFactor=s.getSheenRoughnessFactor(),s.getSheenColorTexture()){let o=s.getSheenColorTexture(),c=s.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(s.getSheenRoughnessTexture()){let o=s.getSheenRoughnessTexture(),c=s.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Sw,G:Mw,B:Ew,A:Aw}=ht,_w=class extends ie{static EXTENSION_NAME=rr;init(){this.extensionName=rr,this.propertyType="Specular",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Me(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Me(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Aw})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:Sw|Mw|Ew,isColor:!0})}},Tw=class extends ve{static EXTENSION_NAME=rr;extensionName=rr;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createSpecular(){return new _w(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[n].setExtension(rr,i);let o=a.extensions[rr];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[s[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[s[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(rr);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[rr]=i,s.getSpecularFactor()!==1&&(i.specularFactor=s.getSpecularFactor()),_e.eq(s.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=s.getSpecularColorFactor()),s.getSpecularTexture()){let o=s.getSpecularTexture(),c=s.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularColorTexture()){let o=s.getSpecularColorTexture(),c=s.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Iw}=ht,Rw=class extends ie{static EXTENSION_NAME=sr;init(){this.extensionName=sr,this.propertyType="Transmission",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Me(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:Iw})}},Nw=class extends ve{static EXTENSION_NAME=sr;extensionName=sr;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createTransmission(){return new Rw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[n].setExtension(sr,i);let o=a.extensions[sr];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[s[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(sr);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[sr]=i,i.transmissionFactor=s.getTransmissionFactor(),s.getTransmissionTexture()){let o=s.getTransmissionTexture(),c=s.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},Cw=class extends ie{static EXTENSION_NAME=zr;init(){this.extensionName=zr,this.propertyType="Unlit",this.parentTypes=[D.MATERIAL]}},Bw=class extends ve{static EXTENSION_NAME=zr;extensionName=zr;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createUnlit(){return new Cw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[r].setExtension(zr,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{if(r.getExtension("KHR_materials_unlit")){let s=t.materialIndexMap.get(r),a=e.json.materials[s];a.extensions=a.extensions||{},a.extensions[zr]={}}}),this}},Ow=class extends ie{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new xe})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},Pw=class extends ie{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="MappingList",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new xe})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},xu=class extends ie{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="Variant",this.parentTypes=["MappingList"]}},Fw=class extends ve{extensionName=at;static EXTENSION_NAME=at;createMappingList(){return new Pw(this.document.getGraph())}createVariant(t=""){return new xu(this.document.getGraph(),t)}createMapping(){return new Ow(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof xu)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let r=(e.json.extensions.KHR_materials_variants.variants||[]).map(s=>this.createVariant().setName(s.name||""));return(e.json.meshes||[]).forEach((s,a)=>{let n=t.meshes[a];(s.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[at];for(let d of l.mappings){let f=this.createMapping();d.material!==void 0&&f.setMaterial(t.materials[d.material]);for(let b of d.variants||[])f.addVariant(r[b]);c.addMapping(f)}n.listPrimitives()[o].setExtension(at,c)})}),this}write(t){let e=t.jsonDoc,r=this.listVariants();if(!r.length)return this;let s=[],a=new Map;for(let n of r)a.set(n,s.length),s.push(t.createPropertyDef(n));for(let n of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(n);n.listPrimitives().forEach((o,c)=>{let l=o.getExtension(at);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(b=>{let m=t.createPropertyDef(b),h=b.getMaterial();return h&&(m.material=t.materialIndexMap.get(h)),m.variants=b.listVariants().map(u=>a.get(u)),m});d.extensions=d.extensions||{},d.extensions[at]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[at]={variants:s},this}},{G:Lw}=ht,jw=class extends ie{static EXTENSION_NAME=ar;init(){this.extensionName=ar,this.propertyType="Volume",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Me(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:Lw})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},Dw=class extends ve{static EXTENSION_NAME=ar;extensionName=ar;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createVolume(){return new jw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[n].setExtension(ar,i);let o=a.extensions[ar];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[s[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(ar);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[ar]=i,s.getThicknessFactor()>0&&(i.thicknessFactor=s.getThicknessFactor()),Number.isFinite(s.getAttenuationDistance())&&(i.attenuationDistance=s.getAttenuationDistance()),_e.eq(s.getAttenuationColor(),[1,1,1])||(i.attenuationColor=s.getAttenuationColor()),s.getThicknessTexture()){let o=s.getThicknessTexture(),c=s.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},Uw=class extends ve{extensionName=au;static EXTENSION_NAME=au;read(t){return this}write(t){return this}},Eo=class extends ve{extensionName=nu;static EXTENSION_NAME=nu;read(t){return this}write(t){return this}},zw=class extends ie{static EXTENSION_NAME=nr;init(){this.extensionName=nr,this.propertyType="Visibility",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},Gw=class extends ve{static EXTENSION_NAME=nr;extensionName=nr;createVisibility(){return new zw(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let s=this.createVisibility();t.nodes[r].setExtension(nr,s);let a=e.extensions[nr];a.visible!==void 0&&s.setVisible(a.visible)}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listNodes()){let s=r.getExtension(nr);if(!s)continue;let a=t.nodeIndexMap.get(r),n=e.json.nodes[a];n.extensions=n.extensions||{},n.extensions[nr]={visible:s.getVisible()}}return this}};function Kw(t){return t.vkFormat>0&&t.vkFormat<=123}function ku(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var Vw=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Ya(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Ya(t),r=e.dataFormatDescriptor[0];if(Kw(e))return r.samples.length;if(ku(e))switch(r.colorModel){case 163:return r.samples.length===2&&(r.samples[1].channelType&15)===15?4:3;case 166:return(r.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${r.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Ya(t),r=0;if(ku(e)){let s=this.getChannels(t)>3;for(let a=0;a<e.levels.length;a++){let n=e.levels[a];if(n.uncompressedByteLength)r+=n.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,a))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,a))),c=s?16:8;r+=i/4*(o/4)*c}}}else for(let s of e.levels)e.supercompressionScheme===0?r+=s.levelData.byteLength:r+=s.uncompressedByteLength;return r}},Hw=class extends ve{static EXTENSION_NAME=Za;extensionName=Za;prereadTypes=[D.TEXTURE];static register(){xt.registerFormat("image/ktx2",new Vw)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Za].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/ktx2"){let s=t.imageIndexMap.get(r);e.json.textures.forEach(a=>{a.source===s&&(a.extensions=a.extensions||{},a.extensions[Za]={source:a.source},delete a.source)})}}),this}},qw=class extends ie{static EXTENSION_NAME=ir;init(){this.extensionName=ir,this.propertyType="Transform",this.parentTypes=[D.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},Ww=class extends ve{extensionName=ir;static EXTENSION_NAME=ir;createTransform(){return new qw(this.document.getGraph())}read(t){for(let[e,r]of Array.from(t.textureInfos.entries())){if(!r.extensions||!r.extensions.KHR_texture_transform)continue;let s=this.createTransform(),a=r.extensions[ir];a.offset!==void 0&&s.setOffset(a.offset),a.rotation!==void 0&&s.setRotation(a.rotation),a.scale!==void 0&&s.setScale(a.scale),a.texCoord!==void 0&&s.setTexCoord(a.texCoord),e.setExtension(ir,s)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[r,s]of e){let a=r.getExtension(ir);if(!a)continue;s.extensions=s.extensions||{};let n={},i=_e.eq;i(a.getOffset(),[0,0])||(n.offset=a.getOffset()),a.getRotation()!==0&&(n.rotation=a.getRotation()),i(a.getScale(),[1,1])||(n.scale=a.getScale()),a.getTexCoord()!=null&&(n.texCoord=a.getTexCoord()),s.extensions[ir]=n}return this}},Xw=[D.ROOT,D.SCENE,D.NODE,D.MESH,D.MATERIAL,D.TEXTURE,D.ANIMATION],$w=class extends ie{static EXTENSION_NAME=pt;init(){this.extensionName=pt,this.propertyType="Packet",this.parentTypes=Xw}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let r={...this.get("properties")};return e?r[t]=e:delete r[t],this.set("properties",r)}toJSONLD(){return{"@context":vo(this.get("context")),...vo(this.get("properties"))}}fromJSONLD(t){t=vo(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${pt}: Missing context for term, "${t}".`)}};function vo(t){return JSON.parse(JSON.stringify(t))}var Yw=class extends ve{extensionName=pt;static EXTENSION_NAME=pt;createPacket(){return new $w(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[pt];if(!e||!e.packets)return this;let r=t.jsonDoc.json,s=this.document.getRoot(),a=e.packets.map(o=>this.createPacket().fromJSONLD(o)),n=[[r.asset],r.scenes,r.nodes,r.meshes,r.materials,r.images,r.animations],i=[[s],s.listScenes(),s.listNodes(),s.listMeshes(),s.listMaterials(),s.listTextures(),s.listAnimations()];for(let o=0;o<n.length;o++){let c=n[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let f=d.extensions[pt];i[o][l].setExtension(pt,a[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,r=[];for(let s of this.properties){r.push(s.toJSONLD());for(let a of s.listParents()){let n;switch(a.propertyType){case D.ROOT:n=e.asset;break;case D.SCENE:n=e.scenes[t.sceneIndexMap.get(a)];break;case D.NODE:n=e.nodes[t.nodeIndexMap.get(a)];break;case D.MESH:n=e.meshes[t.meshIndexMap.get(a)];break;case D.MATERIAL:n=e.materials[t.materialIndexMap.get(a)];break;case D.TEXTURE:n=e.images[t.imageIndexMap.get(a)];break;case D.ANIMATION:n=e.animations[t.animationIndexMap.get(a)];break;default:n=null,this.document.getLogger().warn(`[${pt}]: Unsupported parent property, "${a.propertyType}"`);break}n&&(n.extensions=n.extensions||{},n.extensions[pt]={packet:r.length-1})}}return r.length>0&&(e.extensions=e.extensions||{},e.extensions[pt]={packets:r}),this}},Jw=[Nv,Cv,Gv,Vv,$v,Qv,aw,iw,cw,dw,pw,gw,Tw,kw,Nw,Bw,Fw,Dw,Uw,Eo,Gw,Hw,Ww,Yw],OA=[R0,So,Mo,tv,Tv,Rv,...Jw];var Z_=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(a(t),{}).then(function(m){r=m.instance,r.exports.__wasm_call_ctors(),r.exports.meshopt_encodeVertexVersion(0),r.exports.meshopt_encodeIndexVersion(1)});function a(m){for(var h=new Uint8Array(m.length),u=0;u<m.length;++u){var g=m.charCodeAt(u);h[u]=g>96?g-97:g>64?g-39:g+4}for(var p=0,u=0;u<m.length;++u)h[p++]=h[u]<60?e[h[u]]:(h[u]-60)*64+h[++u];return h.buffer.slice(0,p)}function n(m){if(!m)throw new Error("Assertion failed")}function i(m){return new Uint8Array(m.buffer,m.byteOffset,m.byteLength)}function o(m,h,u,g){var p=r.exports.sbrk,y=p(h.length*4),v=p(u*4),w=new Uint8Array(r.exports.memory.buffer),x=i(h);w.set(x,y),g&&g(y,y,h.length,u);var A=m(v,y,h.length,u);w=new Uint8Array(r.exports.memory.buffer);var E=new Uint32Array(u);new Uint8Array(E.buffer).set(w.subarray(v,v+u*4)),x.set(w.subarray(y,y+h.length*4)),p(y-p(0));for(var _=0;_<h.length;++_)h[_]=E[h[_]];return[E,A]}function c(m,h,u,g){var p=r.exports.sbrk,y=p(u*4),v=p(u*g),w=new Uint8Array(r.exports.memory.buffer);w.set(i(h),v),m(y,v,u,g),w=new Uint8Array(r.exports.memory.buffer);var x=new Uint32Array(u);return new Uint8Array(x.buffer).set(w.subarray(y,y+u*4)),p(y-p(0)),x}function l(m,h,u,g,p){var y=r.exports.sbrk,v=y(h),w=y(g*p),x=new Uint8Array(r.exports.memory.buffer);x.set(i(u),w);var A=m(v,h,w,g,p),E=new Uint8Array(A);return E.set(x.subarray(v,v+A)),y(v-y(0)),E}function d(m){for(var h=0,u=0;u<m.length;++u){var g=m[u];h=h<g?g:h}return h}function f(m,h){if(n(h==2||h==4),h==4)return new Uint32Array(m.buffer,m.byteOffset,m.byteLength/4);var u=new Uint16Array(m.buffer,m.byteOffset,m.byteLength/2);return new Uint32Array(u)}function b(m,h,u,g,p,y,v){var w=r.exports.sbrk,x=w(u*g),A=w(u*y),E=new Uint8Array(r.exports.memory.buffer);E.set(i(h),A),m(x,u,g,p,A,v);var _=new Uint8Array(u*g);return _.set(E.subarray(x,x+u*g)),w(x-w(0)),_}return{ready:s,supported:!0,reorderMesh:function(m,h,u){var g=h?u?r.exports.meshopt_optimizeVertexCacheStrip:r.exports.meshopt_optimizeVertexCache:void 0;return o(r.exports.meshopt_optimizeVertexFetchRemap,m,d(m)+1,g)},reorderPoints:function(m,h){return n(m instanceof Float32Array),n(m.length%h==0),n(h>=3),c(r.exports.meshopt_spatialSortRemap,m,m.length/h,h*4)},encodeVertexBuffer:function(m,h,u){n(u>0&&u<=256),n(u%4==0);var g=r.exports.meshopt_encodeVertexBufferBound(h,u);return l(r.exports.meshopt_encodeVertexBuffer,g,m,h,u)},encodeIndexBuffer:function(m,h,u){n(u==2||u==4),n(h%3==0);var g=f(m,u),p=r.exports.meshopt_encodeIndexBufferBound(h,d(g)+1);return l(r.exports.meshopt_encodeIndexBuffer,p,g,h,4)},encodeIndexSequence:function(m,h,u){n(u==2||u==4);var g=f(m,u),p=r.exports.meshopt_encodeIndexSequenceBound(h,d(g)+1);return l(r.exports.meshopt_encodeIndexSequence,p,g,h,4)},encodeGltfBuffer:function(m,h,u,g){var p={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return n(p[g]),p[g](m,h,u)},encodeFilterOct:function(m,h,u,g){return n(u==4||u==8),n(g>=1&&g<=16),b(r.exports.meshopt_encodeFilterOct,m,h,u,g,16)},encodeFilterQuat:function(m,h,u,g){return n(u==8),n(g>=4&&g<=16),b(r.exports.meshopt_encodeFilterQuat,m,h,u,g,16)},encodeFilterExp:function(m,h,u,g,p){n(u>0&&u%4==0),n(g>=1&&g<=24);var y={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return b(r.exports.meshopt_encodeFilterExp,m,h,u,g,u,p?y[p]:1)}}})();var en=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",r=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),s=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var a=WebAssembly.validate(r)?o(e):o(t),n,i=WebAssembly.instantiate(a,{}).then(function(p){n=p.instance,n.exports.__wasm_call_ctors()});function o(p){for(var y=new Uint8Array(p.length),v=0;v<p.length;++v){var w=p.charCodeAt(v);y[v]=w>96?w-97:w>64?w-39:w+4}for(var x=0,v=0;v<p.length;++v)y[x++]=y[v]<60?s[y[v]]:(y[v]-60)*64+y[++v];return y.buffer.slice(0,x)}function c(p,y,v,w,x,A,E){var _=p.exports.sbrk,R=w+3&-4,T=_(R*x),N=_(A.length),C=new Uint8Array(p.exports.memory.buffer);C.set(A,N);var I=y(T,w,x,N,A.length);if(I==0&&E&&E(T,R,x),v.set(C.subarray(T,T+w*x)),_(T-_(0)),I!=0)throw new Error("Malformed buffer data: "+I)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],b=0;function m(p){var y={object:new Worker(p),pending:0,requests:{}};return y.object.onmessage=function(v){var w=v.data;y.pending-=w.count,y.requests[w.id][w.action](w.value),delete y.requests[w.id]},y}function h(p){for(var y="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(a)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+c.toString()+g.toString(),v=new Blob([y],{type:"text/javascript"}),w=URL.createObjectURL(v),x=f.length;x<p;++x)f[x]=m(w);for(var x=p;x<f.length;++x)f[x].object.postMessage({});f.length=p,URL.revokeObjectURL(w)}function u(p,y,v,w,x){for(var A=f[0],E=1;E<f.length;++E)f[E].pending<A.pending&&(A=f[E]);return new Promise(function(_,R){var T=new Uint8Array(v),N=++b;A.pending+=p,A.requests[N]={resolve:_,reject:R},A.object.postMessage({id:N,count:p,size:y,source:T,mode:w,filter:x},[T.buffer])})}function g(p){var y=p.data;if(!y.id)return self.close();self.ready.then(function(v){try{var w=new Uint8Array(y.count*y.size);c(v,v.exports[y.mode],w,y.count,y.size,y.source,v.exports[y.filter]),self.postMessage({id:y.id,count:y.count,action:"resolve",value:w},[w.buffer])}catch(x){self.postMessage({id:y.id,count:y.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(p){h(p)},decodeVertexBuffer:function(p,y,v,w,x){c(n,n.exports.meshopt_decodeVertexBuffer,p,y,v,w,n.exports[l[x]])},decodeIndexBuffer:function(p,y,v,w){c(n,n.exports.meshopt_decodeIndexBuffer,p,y,v,w)},decodeIndexSequence:function(p,y,v,w){c(n,n.exports.meshopt_decodeIndexSequence,p,y,v,w)},decodeGltfBuffer:function(p,y,v,w,x,A){c(n,n.exports[d[x]],p,y,v,w,n.exports[l[A]])},decodeGltfBufferAsync:function(p,y,v,w,x){return f.length>0?u(p,y,v,d[w],l[x]):i.then(function(){var A=new Uint8Array(p*y);return c(n,n.exports[d[w]],A,p,y,v,n.exports[l[x]]),A})}}})();var rT=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(a(t),{}).then(function(h){r=h.instance,r.exports.__wasm_call_ctors()});function a(h){for(var u=new Uint8Array(h.length),g=0;g<h.length;++g){var p=h.charCodeAt(g);u[g]=p>96?p-97:p>64?p-39:p+4}for(var y=0,g=0;g<h.length;++g)u[y++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,y)}function n(h){if(!h)throw new Error("Assertion failed")}function i(h){return new Uint8Array(h.buffer,h.byteOffset,h.byteLength)}function o(h,u,g){var p=r.exports.sbrk,y=p(u.length*4),v=p(g*4),w=new Uint8Array(r.exports.memory.buffer),x=i(u);w.set(x,y);var A=h(v,y,u.length,g);w=new Uint8Array(r.exports.memory.buffer);var E=new Uint32Array(g);new Uint8Array(E.buffer).set(w.subarray(v,v+g*4)),x.set(w.subarray(y,y+u.length*4)),p(y-p(0));for(var _=0;_<u.length;++_)u[_]=E[u[_]];return[E,A]}function c(h){for(var u=0,g=0;g<h.length;++g){var p=h[g];u=u<p?p:u}return u}function l(h,u,g,p,y,v,w,x,A){var E=r.exports.sbrk,_=E(4),R=E(g*4),T=E(y*v),N=E(g*4),C=new Uint8Array(r.exports.memory.buffer);C.set(i(p),T),C.set(i(u),N);var I=h(R,N,g,T,y,v,w,x,A,_);C=new Uint8Array(r.exports.memory.buffer);var P=new Uint32Array(I);i(P).set(C.subarray(R,R+I*4));var O=new Float32Array(1);return i(O).set(C.subarray(_,_+4)),E(_-E(0)),[P,O[0]]}function d(h,u,g,p,y,v,w,x,A,E,_,R,T){var N=r.exports.sbrk,C=N(4),I=N(g*4),P=N(y*v),O=N(y*x),L=N(A.length*4),z=N(g*4),V=E?N(y):0,q=new Uint8Array(r.exports.memory.buffer);q.set(i(p),P),q.set(i(w),O),q.set(i(A),L),q.set(i(u),z),E&&q.set(i(E),V);var $=h(I,z,g,P,y,v,O,x,L,A.length,V,_,R,T,C);q=new Uint8Array(r.exports.memory.buffer);var re=new Uint32Array($);i(re).set(q.subarray(I,I+$*4));var ee=new Float32Array(1);return i(ee).set(q.subarray(C,C+4)),N(C-N(0)),[re,ee[0]]}function f(h,u,g,p){var y=r.exports.sbrk,v=y(g*p),w=new Uint8Array(r.exports.memory.buffer);w.set(i(u),v);var x=h(v,g,p);return y(v-y(0)),x}function b(h,u,g,p,y,v,w,x){var A=r.exports.sbrk,E=A(x*4),_=A(g*p),R=A(g*v),T=new Uint8Array(r.exports.memory.buffer);T.set(i(u),_),y&&T.set(i(y),R);var N=h(E,_,g,p,R,v,w,x);T=new Uint8Array(r.exports.memory.buffer);var C=new Uint32Array(N);return i(C).set(T.subarray(E,E+N*4)),A(E-A(0)),C}var m={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:s,supported:!0,compactMesh:function(h){n(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),n(h.length%3==0);var u=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return o(r.exports.meshopt_optimizeVertexFetchRemap,u,c(h)+1)},simplify:function(h,u,g,p,y,v){n(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),n(h.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(p>=0&&p<=h.length),n(p%3==0),n(y>=0);for(var w=0,x=0;x<(v?v.length:0);++x)n(v[x]in m),w|=m[v[x]];var A=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h),E=l(r.exports.meshopt_simplify,A,h.length,u,u.length/g,g*4,p,y,w);return E[0]=h instanceof Uint32Array?E[0]:new h.constructor(E[0]),E},simplifyWithAttributes:function(h,u,g,p,y,v,w,x,A,E){n(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),n(h.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(p instanceof Float32Array),n(p.length%y==0),n(y>=0),n(w==null||w instanceof Uint8Array),n(w==null||w.length==u.length/g),n(x>=0&&x<=h.length),n(x%3==0),n(A>=0),n(Array.isArray(v)),n(y>=v.length),n(v.length<=32);for(var _=0;_<v.length;++_)n(v[_]>=0);for(var R=0,_=0;_<(E?E.length:0);++_)n(E[_]in m),R|=m[E[_]];var T=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h),N=d(r.exports.meshopt_simplifyWithAttributes,T,h.length,u,u.length/g,g*4,p,y*4,new Float32Array(v),w?new Uint8Array(w):null,x,A,R);return N[0]=h instanceof Uint32Array?N[0]:new h.constructor(N[0]),N},getScale:function(h,u){return n(h instanceof Float32Array),n(h.length%u==0),n(u>=3),f(r.exports.meshopt_simplifyScale,h,h.length/u,u*4)},simplifyPoints:function(h,u,g,p,y,v){return n(h instanceof Float32Array),n(h.length%u==0),n(u>=3),n(g>=0&&g<=h.length/u),p?(n(p instanceof Float32Array),n(p.length%y==0),n(y>=3),n(h.length/u==p.length/y),b(r.exports.meshopt_simplifyPoints,h,h.length/u,u*4,p,y*4,v,g)):b(r.exports.meshopt_simplifyPoints,h,h.length/u,u*4,void 0,0,0,g)}}})();var aT=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(a(t),{}).then(function(h){r=h.instance,r.exports.__wasm_call_ctors()});function a(h){for(var u=new Uint8Array(h.length),g=0;g<h.length;++g){var p=h.charCodeAt(g);u[g]=p>96?p-97:p>64?p-39:p+4}for(var y=0,g=0;g<h.length;++g)u[y++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,y)}function n(h){if(!h)throw new Error("Assertion failed")}function i(h){return new Uint8Array(h.buffer,h.byteOffset,h.byteLength)}var o=48,c=16;function l(h,u){var g=h.meshlets[u*4+0],p=h.meshlets[u*4+1],y=h.meshlets[u*4+2],v=h.meshlets[u*4+3];return{vertices:h.vertices.subarray(g,g+y),triangles:h.triangles.subarray(p,p+v*3)}}function d(h,u,g,p,y,v,w){var x=r.exports.sbrk,A=r.exports.meshopt_buildMeshletsBound(h.length,y,v),E=x(A*c),_=x(A*y*4),R=x(A*v*3),T=x(h.byteLength),N=x(u.byteLength),C=new Uint8Array(r.exports.memory.buffer);C.set(i(h),T),C.set(i(u),N);var I=r.exports.meshopt_buildMeshlets(E,_,R,T,h.length,N,g,p,y,v,w);C=new Uint8Array(r.exports.memory.buffer);for(var P=C.subarray(E,E+I*c),O=new Uint32Array(P.buffer,P.byteOffset,P.byteLength/4).slice(),L=0;L<I;++L){var z=O[L*4+0],V=O[L*4+1],g=O[L*4+2],q=O[L*4+3];r.exports.meshopt_optimizeMeshlet(_+z*4,R+V,q,g)}var $=O[(I-1)*4+0],re=O[(I-1)*4+1],ee=O[(I-1)*4+2],Y=O[(I-1)*4+3],H=$+ee,ue=re+(Y*3+3&-4),Se={meshlets:O,vertices:new Uint32Array(C.buffer,_,H).slice(),triangles:new Uint8Array(C.buffer,R,ue*3).slice(),meshletCount:I};return x(E-x(0)),Se}function f(h){var u=new Float32Array(r.exports.memory.buffer,h,o/4);return{centerX:u[0],centerY:u[1],centerZ:u[2],radius:u[3],coneApexX:u[4],coneApexY:u[5],coneApexZ:u[6],coneAxisX:u[7],coneAxisY:u[8],coneAxisZ:u[9],coneCutoff:u[10]}}function b(h,u,g,p){var y=r.exports.sbrk,v=[],w=y(u.byteLength),x=y(h.vertices.byteLength),A=y(h.triangles.byteLength),E=y(o),_=new Uint8Array(r.exports.memory.buffer);_.set(i(u),w),_.set(i(h.vertices),x),_.set(i(h.triangles),A);for(var R=0;R<h.meshletCount;++R){var T=h.meshlets[R*4+0],N=h.meshlets[R*4+0+1],C=h.meshlets[R*4+0+3];r.exports.meshopt_computeMeshletBounds(E,x+T*4,A+N,C,w,g,p),v.push(f(E))}return y(w-y(0)),v}function m(h,u,g,p){var y=r.exports.sbrk,v=y(o),w=y(h.byteLength),x=y(u.byteLength),A=new Uint8Array(r.exports.memory.buffer);A.set(i(h),w),A.set(i(u),x),r.exports.meshopt_computeClusterBounds(v,w,h.length,x,g,p);var E=f(v);return y(v-y(0)),E}return{ready:s,supported:!0,buildMeshlets:function(h,u,g,p,y,v){n(h.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(p<=256||p>0),n(y<=512),n(y%4==0),v=v||0;var w=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return d(w,u,u.length/g,g*4,p,y,v)},computeClusterBounds:function(h,u,g){n(h.length%3==0),n(h.length/3<=512),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3);var p=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return m(p,u,u.length/g,g*4)},computeMeshletBounds:function(h,u,g){return n(h.meshletCount!=0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),b(h,u,u.length/g,g*4)},extractMeshlet:function(h,u){return n(u>=0&&u<h.meshletCount),l(h,u)}}})();var Nu=new ru().registerExtensions([So,Mo,Eo]).registerDependencies({"meshopt.decoder":en});async function Cu(t,e={}){await en.ready;let r;if(e.fetchBytes)r=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);r=new Uint8Array(await c.arrayBuffer())}let s=await Nu.readBinary(r),a=[],n=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=n.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=d?c.getName():l,b=c.getMesh();if(b){let m=c.getWorldMatrix();for(let h of b.listPrimitives()){let u=h.getAttribute("POSITION"),g=h.getAttribute("NORMAL"),p=h.getAttribute("_FEATURE_ID_0"),y=h.getAttribute("_FEATURE_ID_1"),v=h.getIndices()?.getArray();if(!u||!v)continue;let w=u.getCount(),x=new Float32Array(w*3),A=new Float32Array(w*3),E=new Uint32Array(w),_=new Uint32Array(w),R=[1/0,1/0,1/0,-1/0,-1/0,-1/0],T=[],N=n.get(f)?.featureId||e.defaultFeatureId||0;for(let I=0;I<w;I+=1)u.getElement(I,T),Qw(x,I*3,T,m),R[0]=Math.min(R[0],x[I*3]),R[1]=Math.min(R[1],x[I*3+1]),R[2]=Math.min(R[2],x[I*3+2]),R[3]=Math.max(R[3],x[I*3]),R[4]=Math.max(R[4],x[I*3+1]),R[5]=Math.max(R[5],x[I*3+2]),g?(g.getElement(I,T),Zw(A,I*3,T,m)):A.set([0,0,1],I*3),E[I]=Number(p?.getScalar(I)||0),_[I]=Number(y?y.getScalar(I)||0:N);let C=h.getMaterial();a.push({position:x,normal:A,netId:E,objectFeatureId:_,indices:v,designator:f,nodeName:c.getName(),meshName:b.getName(),bounds:R,material:C?{name:C.getName(),baseColor:C.getBaseColorFactor(),metallic:C.getMetallicFactor(),roughness:C.getRoughnessFactor(),emissive:C.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let m of c.listChildren())o(m,f)}for(let c of s.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:r.byteLength,primitives:a,componentNodeCounts:i}}function Qw(t,e,r,s){let a=s[0]*r[0]+s[4]*r[1]+s[8]*r[2]+s[12],n=s[1]*r[0]+s[5]*r[1]+s[9]*r[2]+s[13],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2]+s[14];t[e]=a,t[e+1]=-i,t[e+2]=n}function Zw(t,e,r,s){let a=s[0]*r[0]+s[4]*r[1]+s[8]*r[2],n=s[1]*r[0]+s[5]*r[1]+s[9]*r[2],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2],o=Math.hypot(a,n,i)||1;t[e]=a/o,t[e+1]=-i/o,t[e+2]=n/o}function ex(t){let e=1/0,r=1/0,s=1/0,a=-1/0,n=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<r&&(r=l),d<s&&(s=d),c>a&&(a=c),l>n&&(n=l),d>i&&(i=d)}return[e,r,s,a,n,i]}function tx(t,e){let[r,s,a,n,i,o]=t,c=1/0,l=1/0,d=1/0,f=-1/0,b=-1/0,m=-1/0,h=e[0],u=e[1],g=e[2],p=e[3],y=e[4],v=e[5],w=e[6],x=e[7],A=e[8],E=e[9],_=e[10],R=e[11];for(let T=0;T<8;T+=1){let N=T&1?n:r,C=T&2?i:s,I=T&4?o:a,P=h*N+u*C+g*I+p,O=y*N+v*C+w*I+x,L=A*N+E*C+_*I+R;P<c&&(c=P),P>f&&(f=P),O<l&&(l=O),O>b&&(b=O),L<d&&(d=L),L>m&&(m=L)}return[c,l,d,f,b,m]}function Iu(t,e,r,s){if(!t){for(let i=0;i<e;i+=1){let o=i*3;r[o]=0,r[o+1]=s,r[o+2]=0}return}let a=t.getArray();if(a instanceof Float32Array&&a.length===e*3&&!t.getNormalized()){r.set(a);return}let n=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,n);let o=i*3;r[o]=n[0],r[o+1]=n[1],r[o+2]=n[2]}}function Ru(t,e,r){if(!t)return;let s=t.getArray();if(s&&s.length===e&&!t.getNormalized()){for(let a=0;a<e;a+=1)r[a]=s[a]||0;return}for(let a=0;a<e;a+=1)r[a]=Number(t.getScalar(a)||0)}async function Bu(t,e={}){await en.ready;let r=t instanceof Uint8Array?t:new Uint8Array(t),s=await Nu.readBinary(r),a=e.componentFeatures||new Map,n=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(b){if(o.has(b))return o.get(b);let m=b.getAttribute("POSITION"),h=b.getIndices()?.getArray();if(!m||!h)return o.set(b,null),null;let u=b.getAttribute("NORMAL"),g=b.getAttribute("_FEATURE_ID_0"),p=b.getAttribute("_FEATURE_ID_1"),y=m.getCount(),v=new Float32Array(y*3),w=new Float32Array(y*3),x=new Uint32Array(y),A=new Uint32Array(y);Iu(m,y,v,0),Iu(u,y,w,1),Ru(g,y,x),Ru(p,y,A);let E=ax(b.getMaterial(),e),_=[As(v),As(w),As(x),As(A),As(h),y,h.length,JSON.stringify(E)].join(":"),R=i.get(_),T=R;if(!R||!nx(R.primitive,v,w,x,A,h)){let N=h instanceof Uint32Array?new Uint32Array(h):Uint32Array.from(h);T={primitive:{position:v,normal:w,netId:x,objectFeatureId:A,indices:N,material:E,bounds:null},placements:[]},c.set(T,ex(v)),i.set(R?`${_}:${i.size}`:_,T)}return o.set(b,T),T}function f(b,m=""){let h=a.has(b.getName());h&&n.set(b.getName(),(n.get(b.getName())||0)+1);let u=h?b.getName():m,g=b.getMesh();if(g){let p=rx(b.getWorldMatrix());p[11]+=Number(e.zOffset||0);let y=Number(a.get(u)?.featureId||e.defaultFeatureId||0),v=l++;for(let w of g.listPrimitives()){let x=d(w);if(!x)continue;let A=c.get(x),E=A?tx(A,p):sx(x.primitive.position,p);x.placements.push({rows:p,featureId:y,designator:u,bounds:E,node:v});let _=x.primitive.bounds;x.primitive.bounds=_?[Math.min(_[0],E[0]),Math.min(_[1],E[1]),Math.min(_[2],E[2]),Math.max(_[3],E[3]),Math.max(_[4],E[4]),Math.max(_[5],E[5])]:[...E]}}for(let p of b.listChildren())f(p,u)}for(let b of s.getRoot().listScenes())for(let m of b.listChildren())f(m);return{byteLength:r.byteLength,models:[...i.values()],componentNodeCounts:n}}function rx(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function sx(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3){let a=t[s],n=t[s+1],i=t[s+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*a+e[c+1]*n+e[c+2]*i+e[c+3];l<r[o]&&(r[o]=l),l>r[o+3]&&(r[o+3]=l)}}return r}function ax(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function As(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,r=2166136261;for(let s=0;s<e.length;s+=1)r^=e[s],r=Math.imul(r,16777619)>>>0;return r.toString(36)}function nx(t,e,r,s,a,n){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,r)&&i(t.netId,s)&&i(t.objectFeatureId,a)&&i(t.indices,n)}var ix=4;function Ou(t,e=ix){let r=new Map,s=[];for(let n of t){if(n.placements.length<e){for(let o of n.placements)s.push(ox(n.primitive,o));continue}let i=`${n.placements.map(o=>o.node).join(",")}|${JSON.stringify(n.primitive.material)}`;r.has(i)||r.set(i,[]),r.get(i).push(n)}return{instanced:[...r.values()].map(n=>({primitive:cx(n.map(i=>i.primitive)),placements:n[0].placements})),baked:Ea(s)}}function ox(t,e){let{rows:r,featureId:s,bounds:a}=e,n=t.position,i=t.normal,o=t.objectFeatureId,c=n.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),f=new Uint32Array(c),b=r[0],m=r[1],h=r[2],u=r[3],g=r[4],p=r[5],y=r[6],v=r[7],w=r[8],x=r[9],A=r[10],E=r[11],_=s||0;for(let R=0;R<c;R+=1){let T=R*3,N=n[T],C=n[T+1],I=n[T+2],P=i[T],O=i[T+1],L=i[T+2];l[T]=b*N+m*C+h*I+u,l[T+1]=g*N+p*C+y*I+v,l[T+2]=w*N+x*C+A*I+E;let z=b*P+m*O+h*L,V=g*P+p*O+y*L,q=w*P+x*O+A*L,$=1/(Math.hypot(z,V,q)||1);d[T]=z*$,d[T+1]=V*$,d[T+2]=q*$,f[R]=o[R]||_}return{position:l,normal:d,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...a]}}function cx(t){if(t.length===1)return t[0];let e=t.reduce((f,b)=>f+b.position.length/3,0),r=t.reduce((f,b)=>f+b.indices.length,0),s=new Float32Array(e*3),a=new Float32Array(e*3),n=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(r),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let f of t){s.set(f.position,l*3),a.set(f.normal,l*3),n.set(f.netId,l),i.set(f.objectFeatureId,l);for(let b=0;b<f.indices.length;b+=1)o[d+b]=f.indices[b]+l;for(let b=0;b<3;b+=1)c[b]=Math.min(c[b],f.bounds[b]),c[b+3]=Math.max(c[b+3],f.bounds[b+3]);l+=f.position.length/3,d+=f.indices.length}return{position:s,normal:a,netId:n,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var lx="prism-semantic-viewer-gltf.js";function dx(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${lx}${e?`?v=${e}`:""}`,t)}catch{return null}}var ux=6e4,or=null,tn=!1,fx=1,Nt=new Map;function Fu(t){for(let e of Nt.values())clearTimeout(e.timer),e.reject(t);Nt.clear()}function Ao(){if(or){try{or.terminate()}catch{}or=null}Nt.size&&Fu(new Error("GLTF decode worker terminated"))}function hx(){if(tn)return null;if(or)return or;let t=dx();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});e.onmessage=({data:s})=>{let a=Nt.get(s.id);a&&(Nt.delete(s.id),clearTimeout(a.timer),s.error?a.reject(new Error(s.error)):a.resolve(s))};let r=s=>{tn=!0;try{e.terminate()}catch{}or===e&&(or=null),Fu(s)};return e.onerror=()=>r(new Error("GLTF decode worker failed")),e.onmessageerror=()=>r(new Error("GLTF decode worker message error")),or=e,e}catch{return tn=!0,null}}async function Pu(t,e){let r=await Bu(t,e),s=Ou(r.models),a=[];for(let n of r.models)for(let i of n.placements)i.designator&&i.bounds&&a.push([i.designator,i.bounds]);return{byteLength:r.byteLength,draws:s,featureBounds:a,componentNodeCounts:[...r.componentNodeCounts.entries()]}}async function Lu(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=hx();if(!s)return Pu(r,e);let a=r.slice().buffer,n=[];for(let[o,c]of e.componentFeatures||[])n.push([o,{featureId:c.featureId}]);let i=fx++;try{return await new Promise((o,c)=>{let l=setTimeout(()=>{Nt.has(i)&&(Nt.delete(i),Ao(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??ux);Nt.set(i,{resolve:o,reject:c,timer:l});try{s.postMessage({id:i,bytes:a,componentFeatureEntries:n,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[a])}catch(d){Nt.delete(i),clearTimeout(l),c(d)}})}catch(o){if(tn)return Pu(r,e);throw o}}function ju(t,e){if(!t?.glbKey)return null;if(!t.url)return{key:t.glbKey,url:new URL(`/api/catalog/models/${encodeURIComponent(t.glbKey)}.glb`,e).href};let r=new URL(e),s=new URL(t.url,r);if(s.origin!==r.origin||!["http:","https:","blob:"].includes(s.protocol))throw new Error("Model previews must use a same-origin URL");return{key:`url:${s.href}`,url:s.href}}var cr=Object.freeze({mm:.5,deg:15}),_o=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function To(t=cr){let e=Number(t?.mm)>0?Number(t.mm):cr.mm,r=Number(t?.deg)>0?Number(t.deg):cr.deg;return{mm:e,deg:r,fineMm:e/10,fineDeg:1}}function rn(t,e=cr){let r=To(e);return{mm:Number(t?.mm)>0?Number(t.mm):r.mm,deg:Number(t?.deg)>0?Number(t.deg):r.deg}}function Du(t){return Math.round(t*1e9)/1e9+0}function lr(t){let e=Math.hypot(...t.rotation)||1,r=t.rotation.map(a=>a/e),s=[r[3],r[0],r[1],r[2]].find(a=>Math.abs(a)>1e-12)??1;return{translationMm:t.translationMm.map(Du),rotation:r.map(a=>Du(s<0?-a:a))}}function px(t){let[e,r,s,a]=t.rotation,[n,i,o]=t.translationMm;return[1-2*(r*r+s*s),2*(e*r+s*a),2*(e*s-r*a),0,2*(e*r-s*a),1-2*(e*e+s*s),2*(r*s+e*a),0,2*(e*s+r*a),2*(r*s-e*a),1-2*(e*e+r*r),0,n,i,o,1]}function Uu(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let a=0;a<4;a+=1)r[s*4+a]=t[a]*e[s*4]+t[4+a]*e[s*4+1]+t[8+a]*e[s*4+2]+t[12+a]*e[s*4+3];return r}function bx(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let r=0;r<3;r+=1)e[12+r]=-(e[r]*t[12]+e[4+r]*t[13]+e[8+r]*t[14]);return e}function Io(t,e){return e>0?Math.round(t/e)*e:t}function zu(t,e){let r=e[0]**2+e[1]**2;return r<1e-9?0:(t[0]*e[0]+t[1]*e[1])/r}function Gu(t,e,r){let s=Math.atan2(e[1]-t[1],e[0]-t[0]),n=Math.atan2(r[1]-t[1],r[0]-t[0])-s;for(;n>Math.PI;)n-=2*Math.PI;for(;n<-Math.PI;)n+=2*Math.PI;return n}function Ku(t,e,r){return We(t,e)>=0?-r:r}function Vu(t){return _o.map(e=>Zi(t.rotation,e))}function Hu(t,e,r){return{translationMm:t.translationMm.map((s,a)=>s+e[a]*r),rotation:[...t.rotation]}}function qu(t,e,r,s){let a=Zl(e,r),n=t.translationMm.map((o,c)=>o-s[c]);return{translationMm:Zi(a,n).map((o,c)=>o+s[c]),rotation:Ra(a,t.rotation)}}function Wu(t,e){if(e==null)return null;let r=t?.occurrences||[];if(!r.some(a=>a.depth!=null))return r.find(a=>a.path===String(e))??null;let s=`/${String(e).split("/")[1]||""}`;return r.find(a=>a.path===s&&a.depth===1)??null}function Xu(t,e,r){let s=t.occurrences.find(o=>o.path===e);if(!s||s.depth!=null&&s.depth!==1)return t;let a=px(r),n=Uu(a,bx(s.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...lr(r),source:"manual"},worldMatrix:a}:o.path.startsWith(i)?{...o,worldMatrix:Uu(n,o.worldMatrix)}:o)}}function $u(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return st(ot(t,e))}var gx=Object.freeze([0,1,1,0]),_s=`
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
`,nt=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function mx(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let r=Array.from(e,Number);if(!r.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(r[3]!==0||r[7]!==0||r[11]!==0||r[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return r}function yx(t){let[e,r,s,,a,n,i,,o,c,l]=t,d=n*l-c*i,f=c*s-r*l,b=r*i-n*s,m=o*i-a*l,h=e*l-o*s,u=a*s-e*i,g=a*c-o*n,p=o*r-e*c,y=e*n-a*r,v=e*d+a*f+o*b;if(v===0)throw new TypeError("An occurrence matrix must be invertible");let w=v<0?-1:1;return[w*d,w*m,w*g,0,w*f,w*h,w*p,0,w*b,w*u,w*y,0,0,0,0,1]}function vx(t){let e=new Uint32Array(4);for(let r of t||[]){let s=Number(r);!Number.isInteger(s)||s<0||s>=128||(e[s>>>5]|=1<<(s&31)>>>0)}return e}function sn(t,e=[],r=[]){let s=new Float32Array(Math.max(1,t.length)*40),a=new Uint32Array(s.buffer);return t.forEach((n,i)=>{let o=i*40;s.set(n,o),s.set(yx(n),o+16),e[i]&&a.set(vx(e[i]),o+32),s.set(r[i]||gx,o+36)}),s}function Ro(t,e){let[r,s,a]=e;return[t[0]*r+t[4]*s+t[8]*a+t[12],t[1]*r+t[5]*s+t[9]*a+t[13],t[2]*r+t[6]*s+t[10]*a+t[14]]}function Ct(t,e){if(!e)return null;let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<8;s+=1){let a=Ro(t,[e[s&1?3:0],e[s&2?4:1],e[s&4?5:2]]);for(let n=0;n<3;n+=1)r[n]=Math.min(r[n],a[n]),r[n+3]=Math.max(r[n+3],a[n])}return r}function No(t){return t.every((e,r)=>e===nt[r])}var wx=0,xx=4294901759;function Yu(t,e){let r=t>>>0,s=e>>>0;return r===wx?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:s?"feature":"board",occurrenceIndex:r-1,featureId:s}}function Ju(t){let e=Array.from(t);if(e.length>xx)throw new RangeError("Too many occurrences for the pick target");let r=e.map(mx),s=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),a=e.map((o,c)=>s(o)&&o.key!=null?String(o.key):String(c));if(new Set(a).size!==a.length)throw new TypeError("Occurrence keys must be unique");let n=e.map(o=>s(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>s(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:r,keys:a,hiddenLayers:n,explode:i}}function Ts(t,e,r){let[s,a,n]=e,i=t[0]*s+t[4]*a+t[8]*n+t[12],o=t[1]*s+t[5]*a+t[9]*n+t[13],c=t[2]*s+t[6]*a+t[10]*n+t[14],l=t[3]*s+t[7]*a+t[11]*n+t[15];return!(l>0)||c<0||c>l?null:{x:r.x+(i/l*.5+.5)*r.width,y:r.y+(.5-o/l*.5)*r.height}}var an=0;var Qu=3,Co=4,ST=Object.freeze(["full","board","body","box"]),dr=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function nn(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,r=e("boxPx",dr.boxPx),s=Math.max(r,e("boardPx",dr.boardPx)),a=Math.max(s,e("fullPx",dr.fullPx)),n=Math.min(1,Math.max(.05,e("keep",dr.keep)));return{fullPx:a,boardPx:s,boxPx:r,keep:n}}function on(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[r,s,a,n]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,f)=>d+l[f]),o=(c,l)=>c.map((d,f)=>d-l[f]);return[i(n,r),o(n,r),i(n,s),o(n,s),a,o(n,a)]}var Is=class{constructor(e,r,s,a=16777216){this.device=e,this.usage=r|Zu.COPY_SRC|Zu.COPY_DST,this.label=s,this.chunkBytes=a,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let s={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(s,null),s}place(e,r){let{size:s}=e,a=null;if(s<=this.chunkBytes/2)for(let o of this.chunks)o===r||o.dedicated||o.free.forEach((c,l)=>{c.size>=s&&(!a||c.size<a.range.size)&&(a={chunk:o,index:l,range:c})});let n,i;if(a)({chunk:n}=a),i=a.range.offset,a.range.size===s?n.free.splice(a.index,1):n.free[a.index]={offset:i+s,size:a.range.size-s};else{let o=s>this.chunkBytes/2,c=o?s:this.chunkBytes;n={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>s?[{offset:s,size:c-s}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(n),i=0}n.used+=s,n.live.add(e),this.usedBytes+=s,Object.assign(e,{buffer:n.buffer,offset:i,chunk:n})}write(e,r){this.device.queue.writeBuffer(e.buffer,e.offset,r)}free(e){let{chunk:r}=e;if(!(!r||!r.live.has(e))){if(this.release(r,e),e.chunk=null,!r.live.size){this.drop(r);return}!r.dedicated&&r.used<r.size*.5&&this.chunks.length>1&&this.repack(r)}}release(e,r){e.used-=r.size,e.live.delete(r),this.usedBytes-=r.size;let s=e.free,a=s.findIndex(n=>n.offset>r.offset);a<0&&(a=s.length),s.splice(a,0,{offset:r.offset,size:r.size}),a+1<s.length&&s[a].offset+s[a].size===s[a+1].offset&&(s[a].size+=s[a+1].size,s.splice(a+1,1)),a>0&&s[a-1].offset+s[a-1].size===s[a].offset&&(s[a-1].size+=s[a].size,s.splice(a,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let r=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let s of[...e.live]){let a={buffer:s.buffer,offset:s.offset};this.release(e,s),this.place(s,e),r.copyBufferToBuffer(a.buffer,a.offset,s.buffer,s.offset,s.size)}this.device.queue.submit([r.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,r)=>e+r.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},Zu=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Bo=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),kx={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},Sx=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function ke(t){if(!Bo.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function He(t){return t.replace(Sx,"")}function Oo(t){return Rs(t).map(e=>e.name).join("+")}function Rs(t=[]){let e=new Set;for(let r of t){if(!r?.name||!/^[a-z][a-z0-9-]*$/.test(r.name))throw new Error(`Bad shader feature name ${r?.name}`);if(e.has(r.name))throw new Error(`Shader feature ${r.name} given twice`);e.add(r.name)}return[...t].sort((r,s)=>r.name<s.name?-1:r.name>s.name?1:0)}function Mx(t,e="shader"){for(let r of Bo){let s=Po(t,r).length;if(s!==1)throw new Error(`${e}: hook ${r} appears ${s} times, expected once`)}tf(t,e)}function ef(t,e=[],r={}){let s=Rs(e);if(!s.length)return He(t);let a=`${r.family||"shader"}${r.instanced?" (instanced)":""}`;Mx(t,a);let n=t;for(let i of Bo){if(i==="fs-return"){let{start:f,end:b,indent:m,expression:h}=tf(n,a),u=s.reduce((g,p)=>p.fsReturn?p.fsReturn(g,r):g,h);n=`${n.slice(0,f)}${m}return ${u};
${n.slice(b)}`;continue}let o=kx[i],c=s.map(f=>f[o]?.(r)).filter(Boolean),[l]=Po(n,i),d=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");n=`${n.slice(0,l.index)}${d}${n.slice(l.index+l[0].length)}`}return He(n)}function Po(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function tf(t,e){let[r]=Po(t,"fs-return"),s=r.index+r[0].length,a=t.slice(s).match(/^([ \t]*)return (.+);\n/);if(!a)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:r.index,end:s+a[0].length,indent:a[1],expression:a[2]}}var cn=64,Ex=1,Ax=0,Fo=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,ln=ja;function rf(t,e=0){let r=0;for(let n of ln(t))r=Math.max(r,n);let s=cn,a=r+1;for(;s<a;)s*=2;return Math.max(s,Math.floor(e)||0)}function sf(t,e){let r=Math.max(cn,Math.floor(e)||0),s=new Uint32Array(r);s.fill(Ex);for(let a of ln(t))a<r&&(s[a]=Ax);return s}function _x(t){let e=Number(t.drillWidthMm)||0,r=Number(t.drillHeightMm)||e,s=Math.min(e,r),a=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),n=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(a-s)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(r>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:s/2e3,outerRadius:(s/2+n)/1e3,halfLength:Math.abs(e-r)/2e3,angle:Math.abs(e-r)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function Do(t,e){let r=new Map((e||[]).map(s=>[Number(s.id),Number(s.thickness_mm)||0]));return(t||[]).map(s=>{let a=i=>Math.max(0,(r.get(Number(i))||0)/2-.001),n=s.startZMm>=s.endZMm?1:-1;return{...s,startZMm:s.startZMm+n*a(s.startLayerId),endZMm:s.endZMm-n*a(s.endLayerId)}})}var Ns=0,Lo=16,jo=24,Cs=32,af=48,nf=Object.freeze({arrayStride:af,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:Ns,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:Lo,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:jo,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:Cs,format:"uint32x4"})])}),Uo=48,dn=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,of=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function cf(t,e,r){let s=new ArrayBuffer(Math.max(r,t.length)*e),a=new DataView(s);return t.forEach((n,i)=>{let o=i*e,c=_x(n);a.setFloat32(o+Ns,c.x,!0),a.setFloat32(o+Ns+4,c.y,!0),a.setFloat32(o+Ns+8,c.drillRadius,!0),a.setFloat32(o+Ns+12,c.outerRadius,!0),a.setFloat32(o+Lo,c.startZ,!0),a.setFloat32(o+Lo+4,c.endZ,!0),a.setFloat32(o+jo,c.halfLength,!0),a.setFloat32(o+jo+4,c.angle,!0),a.setUint32(o+Cs,c.netId,!0),a.setUint32(o+Cs+4,c.objectId,!0),a.setUint32(o+Cs+8,c.startLayerId,!0),a.setUint32(o+Cs+12,c.endLayerId,!0)}),s}function lf(t){return cf(t,af,0)}function df(t){return cf(t,Uo,1)}var zo=t=>`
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
`,Tx=Object.freeze([.231,.51,.965]),un=`const LIT_NET = vec3f(${Tx.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,uf=`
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
${un}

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

${zo(10)}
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
`,Ix={compare:"always",passOp:"keep"},fn=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:Ix,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var Sr=64,Go=144,kr=16,ur=2048,ff=48,Rx=.51,Ko=6,hf=`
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
${un}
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
${zo(7)}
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
  let first = (b.ids.w >> ${kr}u) & 31u;
  let last = (b.ids.w >> ${kr+5}u) & 31u;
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
  return vec4f(view.color.rgb * shade, ${Rx});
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
const VIA = ${ur}u;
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
`,pf=`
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
`;var bf=`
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
${zo(3)}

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
`;var gf=32,Vo=.6,Nx=`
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
const PING: f32 = ${Vo.toFixed(3)};
${un}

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
`,hn=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:gf,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let r=this.device.createShaderModule({label:"highlight",code:Nx});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:r,entryPoint:"vs"},fragment:{module:r,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,r){if(this.targets&&this.width===e&&this.height===r)return this.targets;this.destroyTargets();let s=this.device.createTexture({label:"highlight-ids",size:[e,r],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),a=this.device.createTexture({label:"highlight-depth",size:[e,r],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=r,this.targets={ids:s,depth:a,bindGroup:null,bound:null,idsView:s.createView(),depthView:a.createView()},this.targets}bindGroup(e,r){let s=this.targets,a=e||this.noNets;return(!s.bindGroup||s.bound?.nets!==a||s.bound?.netMask!==r)&&(s.bindGroup=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:s.idsView},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:r}}]}),s.bound={nets:a,netMask:r}),s.bindGroup}write({width:e,height:r,ping:s,scale:a,feature:n}){let i=new ArrayBuffer(gf),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,r,1/e,1/r,s,a],0),c[6]=n>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var Xo=Object.freeze([.35,-.5,.8,0]);function Bx(t){let[e,r,s]=Xo,a=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*r+t[i*4+2]*s),n=Math.hypot(...a)||1;return[...a.map(i=>i/n),0]}var $o=20,kt=256,Ho=112,Mr="rg32uint",Gr=kt/4,Ox=256,qo={compare:"always",passOp:"zero"},Px={compare:"always",passOp:"replace"},Fx={compare:"not-equal",passOp:"keep"},Lx={compare:"equal",passOp:"keep"},wf="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",xf=32,kf=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/xf)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,mn=`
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
${wf}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Fo}
${xs}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${ke("decl")}struct VertexInput {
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
${ke("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${ke("vs-end")}  return output;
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
${ke("fs-begin")}  let kind = u32(draw.flags.x);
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
${ke("fs-return")}  return vec4f(aces(lit), alpha);
}
`,jx=He(mn),yn=`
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
${wf}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Fo}
${xs}
${ke("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${ke("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${ke("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${ke("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${ke("fs-return")}  return vec2u(1u, input.objectId);
}
`,Dx=He(yn),Jo=`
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
${xs}
${ke("decl")}${dn}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${ke("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${kf}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
${ke("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${ke("fs-begin")}  if (input.visible == 0u) { discard; }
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
${ke("fs-return")}  return vec4f(lit, 1.0);
}
`,Ux=He(Jo),Qo=`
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
${xs}
${ke("decl")}${dn}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${ke("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${kf}  let world = vec3f(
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
${ke("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${ke("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${ke("fs-return")}  return vec2u(1u, input.objectId);
}
`,zx=He(Qo);function Er(t,e){return e.reduce((r,[s,a])=>{if(r.split(s).length!==2)throw new Error(`Shader variant anchor not found once: ${s.slice(0,60)}`);return r.replace(s,()=>a)},t)}var Zo=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],vn=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${Sd}fn netEmphasized(id: u32) -> bool {`]],Sf="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",Mf=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,ec=Er(mn,[Zo,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${_s}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...vn,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Ef=He(ec),tc=Er(yn,[Zo,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${_s}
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
  }`],[`${ke("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${ke("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...vn,[Sf,Mf]]),Af=He(tc),Gx=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,mf="@group(0) @binding(1) var<uniform> draw: Draw;",wn=[mf,`${mf}
${Gx}`],xn=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],_f=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Tf=Er(mn,[wn,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],xn]),If=Er(ec,[wn,_f,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],xn]),Rf=Er(yn,[wn,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],xn]),Nf=Er(tc,[wn,_f,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],xn]),Cf=He(Tf),Bf=He(If),Of=He(Rf),Pf=He(Nf),Wo=64,Kx=6,Vx=`${of}
${_s}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function Ff(t,e,r=[]){return Er(t,[Zo,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[dn,Vx],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...r])}var Lf=Ff(Jo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...vn,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),jf=Ff(Qo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...vn,[Sf,Mf]]),Df=He(Lf),Uf=He(jf),zf=`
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
${_s}
${ke("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${ke("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${ke("vs-end")}  return output;
}
`,Gf=`${zf}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${ke("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${ke("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,Kf=He(Gf),Vf=`${zf}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${ke("fs-begin")}${ke("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,Hf=He(Vf),rc=`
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
`,yf=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],KT=Object.freeze({main:Ef,pick:Af,barrel:Df,barrelPick:Uf,box:Kf,boxPick:Hf,cull:rc,component:Cf,componentInstanced:Bf,componentPick:Of,componentPickInstanced:Pf}),qf=Object.freeze({main:{output:"color",single:mn,instanced:ec,world:["output.world","output.world"]},pick:{output:"pick",single:yn,instanced:tc,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:Jo,instanced:Lf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:Qo,instanced:jf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Tf,instanced:If,world:["output.world","output.world"]},componentPick:{output:"pick",single:Rf,instanced:Nf,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Gf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:Vf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),VT=Object.freeze(Object.keys(qf));function pn(t,e,r=[]){let s=qf[t],a=s?.[e?"instanced":"single"];if(!a)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return ef(a,r,{family:t,instanced:e,output:s.output,world:s.world[e?1:0]})}var HT=Object.freeze({main:jx,pick:Dx,barrel:Ux,barrelPick:zx,mainInstanced:Ef,pickInstanced:Af,barrelInstanced:Df,barrelPickInstanced:Uf,component:Cf,componentInstanced:Bf,componentPick:Of,componentPickInstanced:Pf,box:Kf,boxPick:Hf,cull:rc}),Hx=new Float32Array(256),fr=class t{static async create(e,{sampleCount:r=4}={}){if(!navigator.gpu)throw _a();let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let a=s.features.has("depth32float-stencil8"),n=await s.requestDevice(a?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,n,{stencil:a,sampleCount:r})}constructor(e,r,{shareFrom:s=null,stencil:a=!1,sampleCount:n=1}={}){if(this.canvas=e,this.device=r,this.shareFrom=s,this.stencil=s?s.stencil:!!a,this.sampleCount=s?s.sampleCount:n===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!s,this.occurrenceBase=0,s?(this.context=s.context,this.format=s.format):(r.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),r.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=Ox,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Gr),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=r.createBuffer({size:Ho,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=s?r.createBuffer({label:"analytic-globals",size:Ho,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=r.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...nt]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,sn(this.occurrenceMatrices)),this.barrelRecordBuffer=r.createBuffer({label:"barrel-records",size:Uo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=r.createBuffer({label:"component-placements",size:Wo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...dr},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],s)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=s[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(Ho),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(kt/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=cn,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=ws,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),s&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let r=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=r;let s=this.vertexBuffers=[{arrayStride:$o,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,r){let s=this.pipelineLayout,a=this.vertexBuffers,n=(c,l)=>this.makePipeline(s,e,this.format,a,`${c}${r}`,l),i=n("main",{stencil:qo,blend:!1}),o=n("main-blend");return{main:i,mark:this.stencil?n("main-mark",{stencil:Px,blend:!1}):i,blend:o,translucent:n("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?n("mask",{stencil:Fx}):o,maskCovered:this.stencil?n("mask-covered",{stencil:Lx,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let r=new Uint32Array(e*5);r.set(this.slotArgs);let s=new Uint32Array(e).fill(4);s.set(this.slotClasses),this.slotArgs=r,this.slotClasses=s,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:r.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,r),this.device.queue.writeBuffer(this.classesBuffer,0,s),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,r,s){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=r,this.slotClasses[e]=s,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,r){let s=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return s>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(s,e,r),s}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:r,keys:s,hiddenLayers:a,explode:n}=Ju(e??[nt]);this.occurrenceMatrices=r,this.occurrenceKeys=s,this.occurrenceHiddenLayers=a,this.occurrenceExplode=n,this.identityOnly=!this.alwaysInstanced&&r.length===1&&No(r[0]),this.identityOnly||this.ensureInstancedPipelines(),r.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(r.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),r.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,sn(r,a,n)),this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(Co)),this.selectedOccurrence>=r.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((r,s)=>[...e?.[s]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((r,s)=>e?.[s]?[...e[s]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,sn(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let r of this.entries)r.innerCopper&&(r.drawClass=vf(r,e),this.setSlot(r.slot,r.indexCount,r.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=nn({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let r=this.occurrenceMatrices[0];return No(r)?e:Dt(e,r)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,r=this.shareFrom?.cull,s=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),a=r?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...s("read-only-storage")},{binding:2,...s("storage")},{binding:3,...s("storage")},{binding:4,...s("storage")},{binding:5,...s("storage")},{binding:6,...s("read-only-storage")}]}),n=r&&{layout:a,classify:r.classify,writeArgs:r.writeArgs};if(!n){let i=this.createShaderModule(rc,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[a]});n={layout:a,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...n,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(Co)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],r=[],s=[];e.forEach(([l,d],f)=>{for(let m of d)r.push(...m,...l);let b=f*4;s.push(b,b+1,b+2,b,b+2,b+3)});let a=new Float32Array(r),n=new Uint16Array(s),i=this.device.createBuffer({label:"box-vertices",size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:n.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,a),this.device.queue.writeBuffer(o,0,n);let c=this.device.createBuffer({size:kt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:n.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(kt/4)},this.setSlot(1,n.length,3)}writeBoxDraw(){let e=this.box.scratch,[r,s,a,n,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([n-r,i-s,o-a,0],4),e.set([r,s,a,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,r){let s=this.cull,a=new Float32Array(s.scratch),n=new Uint32Array(s.scratch);a.fill(0),on(r.matrix).forEach((u,g)=>a.set(u,g*4));let i=r.lod;i&&a.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];a.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:f}=this.lodThresholds;a.set([i?.pixelScale||0,c,d,f],36);let b=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?an+1:0;n.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,b,this.nextSlot],40),n[44]=this.barrels?.instanceCount||0,a[45]=l,this.device.queue.writeBuffer(s.uniform,0,s.scratch),e.clearBuffer(s.counters);let m=e.beginComputePass({label:"cull"});m.setBindGroup(0,s.bindGroup),m.setPipeline(s.classify),m.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),m.setPipeline(s.writeArgs),m.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),m.end();let h=performance.now();return!s.reading&&h-s.readAt>250?(e.copyBufferToBuffer(s.counters,0,s.readback,0,16),s.readAt=h,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let r=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[s,a,n,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:s,board:a-s,body:n-a,box:i,culled:Math.max(0,r-n-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:r,board:s,body:a,box:n}=this.cullCounts;return e===5?r+s+a:e===0?r+s:e===1?r:e===2?(r+s)*(this.barrels?.instanceCount||0):n}gpuMemoryBytes(){let e=0;for(let r of this.entries)e+=(r.vertexAllocation?.size||0)+(r.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let r of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=r?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},r=0,s=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;r+=d,s+=f;let b=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[b]=(e[b]||0)+d+f}let a=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),n=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:r,index:s,geometry:e,barrels:a,occurrences:n,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,r,s=this.sampleCount){let a=this.activeSampleCount;this.activeSampleCount=s;try{let n=this.pipelineLayout,i=Oo(r),o=b=>pn(b,e,r),c=i?`+${i}`:"",l=s!==this.sampleCount?`-s${s}`:"",d=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(n,o("pick"),Mr,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(n,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(n,o("barrelPick"),Mr,`barrel-pick${d}`,!e)};return e&&(f.box=this.makePipeline(n,o("box"),this.format,yf,`box${c}${l}`),f.boxPick=this.makePipeline(n,o("boxPick"),Mr,yf,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:Rs(r),key:i,sampleCount:s}),f}finally{this.activeSampleCount=a}}setShaderFeatures(e=[]){let r=Rs(e),s=Oo(r);s!==this.shaderFeatureKey&&(this.shaderFeatures=r,this.shaderFeatureKey=s,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,r=this.activeSampleCount||this.sampleCount){let s=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),r===s.sampleCount){if(!this.shaderFeatureKey)return e?s.instancedPipelines:s.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=s.featurePipelineSets.get(i);return o||(o=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(i,o)),o}let a=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${r}`,n=s.featurePipelineSets.get(a);return n||(n=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(a,n)),n}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,r,s){e.setBindGroup(0,r.bindGroup);let a=r.vertexAllocation,n=r.indexAllocation;e.setVertexBuffer(0,a.buffer,a.offset,a.size),e.setIndexBuffer(n.buffer,r.indexFormat,n.offset,n.size),s?e.drawIndexedIndirect(this.argsBuffer,r.slot*20):e.drawIndexed(r.indexCount,r.placementCount||1)}drawBarrels(e,r,s,a){e.setPipeline(r),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),s?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,a)}drawBox(e,r){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(r),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let s=Md(this.occurrenceEmphasis);this.emphasisStride=s.stride,e=s.data}else this.emphasisStride=0,e=vd(this.emphasizedNetIds,this.netMaskCapacity,xd,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let s=this.netMaskCapacity;for(;s<e.length;)s*=2;this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()}let r=new Uint32Array(this.netMaskCapacity);r.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,r)}setOccurrenceEmphasis(e,{dimCopper:r=!1}={}){let s=Array.isArray(e)&&e.some(a=>a&&a.size);this.occurrenceEmphasis=s?e.map(a=>a&&a.size?new Map(a):null):null,this.dimCopper=!!r,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=ks(e),this.netColorSlots=wd(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let r=yd(this.emphasizedNetIds,this.netMaskCapacity);r!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*kt);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*kt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,r=new Float32Array(e*Gr);r.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=r,this.drawStagingU32=new Uint32Array(r.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let r=1/0,s=-1;for(let a of e)r=Math.min(r,a.drawSlot),s=Math.max(s,a.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,r*kt,this.drawStaging,r*Gr,(s-r+1)*Gr)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,r=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:r,size:kt}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=sf(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=ln(e);let r=rf(this.hiddenFeatureIds,this.featureMaskCapacity);r!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=r,this.featureMaskBuffer=this.createFeatureMaskBuffer(r),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,r=!0){let s={format:this.depthFormat,depthWriteEnabled:r,depthCompare:"greater"};return this.stencil&&e&&(s.stencilFront=e,s.stencilBack=e),s}makePipeline(e,r,s,a,n,i={}){let o=this.createShaderModule(r,n);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:a},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:s,blend:s===Mr||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(s)}})}makeBarrelPipeline(e,r,s,a,n=!0){let i=this.createShaderModule(r,a);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...n?[nf]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:s,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(s)}})}samplesFor(e){return e===Mr?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,r){let s=this.device.createShaderModule({label:`pcb-${r}`,code:e});return typeof s.getCompilationInfo=="function"&&s.getCompilationInfo().then(a=>{let n=[...a.messages||[]];if(n.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${r}`);for(let i of n)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),s}resize(){if(this.disposed)return;let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===r&&this.canvas.height===s)return;this.canvas.width=r,this.canvas.height=s,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let a=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[r,s],format:this.depthFormat,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=a>1?this.device.createTexture({label:"color-msaa",size:[r,s],format:this.format,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=a>1?this.device.createTexture({label:"pick-depth",size:[r,s],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=a>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[r,s],format:Mr,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,r){let s=e.position.length/3,a=new ArrayBuffer(s*$o),n=new Uint32Array(a),i=new Uint16Array(a),o=new Int8Array(a),c=Wx(e.position);for(let y=0;y<s;y+=1){let v=y*5,w=y*3;Xx(i,v*2,e.position,w,c),$x(o,(v+2)*4,e.normal,w),n[v+3]=e.netId[y]||0,n[v+4]=e.objectFeatureId[y]||0}let l=this.arenas(),d=l.vertex.alloc(a.byteLength);l.vertex.write(d,a);let{indices:f,format:b}=Yx(e.indices,s),m=l.index.alloc(f.byteLength);l.index.write(m,f);let h=this.allocateDrawSlot(),u=this.makeBindGroup(this.drawSlotBuffer,h*kt),g=vf(r,this.innerCopperAtFull),p={...r,drawClass:g,slot:this.allocSlot(e.indices.length,r.placements?Kx|r.placements<<3:g),placementCount:r.placements||0,placementBase:0,bounds:e.bounds||r.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:m,quantMin:c.min,quantSize:c.size,indexFormat:b,indexCount:e.indices.length,drawSlot:h,bindGroup:u};return this.entries.push(p),this.bundleCache.clear(),this.invalidate(),p}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new Is(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new Is(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let r=s=>s.chunks.reduce((a,n)=>a+n.free.filter(i=>i.offset+i.size<n.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:r(e.vertex)+r(e.index)}}ghostPipeline(e,r){let s=this.componentPipelines(e),a=r?"ghost":"bakedGhost";if(!s[a]){let n=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=n.sampleCount}=n.pipelineSetKinds.get(e),d=n.activeSampleCount;n.activeSampleCount=l;try{s[a]=n.makePipeline(n.pipelineLayout,pn(r?"component":"main",i,o),n.format,n.vertexBuffers,`${r?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==n.sampleCount?`-s${l}`:""}`,{stencil:qo,depthWrite:!1})}finally{n.activeSampleCount=d}}return s[a]}componentPipelines(e){let r=this.shareFrom||this,s=r.componentPipelineSets.get(e);if(!s){let{instanced:a,features:n,key:i,sampleCount:o=r.sampleCount}=r.pipelineSetKinds.get(e),c=r.pipelineLayout,l=r.vertexBuffers,d=pn("component",a,n),f=pn("componentPick",a,n),b=`${a?"-instanced":""}${i?`+${i}`:""}${o!==r.sampleCount?`-s${o}`:""}`,m=r.activeSampleCount;r.activeSampleCount=o;try{s={main:r.makePipeline(c,d,r.format,l,`component${b}`,{stencil:qo,blend:!1}),blend:r.makePipeline(c,d,r.format,l,`component-blend${b}`),pick:r.makePipeline(c,f,Mr,l,`component-pick${b}`)}}finally{r.activeSampleCount=m}r.componentPipelineSets.set(e,s)}return s}addInstancedPrimitives(e){let r=e.map(({primitive:s,placements:a,metadata:n})=>{let i=this.addPrimitive(s,{...n,placements:a.length});return i.placementRecords=a,i});return this.writePlacements(),r}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),r=e.reduce((o,c)=>o+c.placementRecords.length,0),s=new ArrayBuffer(Math.max(1,r)*Wo),a=new Float32Array(s),n=new Uint32Array(s),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(Wo/4);a.set(c.rows,l),n[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<s.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,s),this.invalidate()}removeEntries(e){if(!e?.length)return;let r=new Set(e.map(s=>s.id));for(let s of e){let a=this.arenas();s.vertexAllocation&&a.vertex.free(s.vertexAllocation),s.indexAllocation&&a.index.free(s.indexAllocation),this.freeDrawSlots.push(s.drawSlot),s.slot!=null&&(this.setSlot(s.slot,0,4),this.freeSlots.push(s.slot))}this.entries=this.entries.filter(s=>!r.has(s.id)),e.some(s=>s.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let r=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(r,{timeout:250}):setTimeout(r,16)}dispose(){if(!this.disposed){this.disposed=!0,this.highlightPass?.dispose?.(),this.highlightPass=null,this.meshOverlay?.destroy?.(),this.meshOverlay=null,this.relief?.destroy?.(),this.relief=null,this.analytic?.destroy?.(),this.analytic=null,this.shareFrom?.disposed?this.entries=[]:this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy?.(),this.colorTarget?.destroy?.(),this.pickDepth!==this.depth&&this.pickDepth?.destroy?.(),this.insetColor?.texture?.destroy?.(),this.pickTexture?.destroy?.(),this.featureMaskBuffer?.destroy?.(),this.netMaskBuffer?.destroy?.(),this.globalBuffer?.destroy?.(),this.analyticGlobalBuffer?.destroy?.(),this.layerOffsetBuffer?.destroy?.(),this.placementBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.netMaskBuffer=null,this.globalBuffer=null,this.analyticGlobalBuffer=null,this.layerOffsetBuffer=null,this.placementBuffer=null,this.occurrenceBuffer=null,this.barrelRecordBuffer=null,this.listBuffer=null,this.argsBuffer=null,this.classesBuffer=null,this.drawSlotBuffer=null,this.drawStateCache=null,this.bundleCache.clear(),this.shareFrom||(this.context?.unconfigure?.(),this.device?.destroy?.())}}setBarrels(e){if(!e?.length)return;let r=xf,s=[],a=[],n=(u,g,p)=>{let y=s.length/7;for(let v=0;v<r;v+=1){let w=Math.PI*2*(v+.5)/r,x=Math.cos(w),A=Math.sin(w),[E,_,R]=p(x,A);s.push(x,A,g,E,_,R,u)}return y},i=(u,g)=>{for(let p=0;p<r;p+=1){let y=(p+1)%r;a.push(u+p,u+y,g+y,u+p,g+y,g+p)}};for(let u of[0,1]){let g=u?(p,y)=>[-p,-y,0]:(p,y)=>[p,y,0];i(n(u,0,g),n(u,1,g))}for(let[u,g]of[[0,1],[1,-1]]){let p=()=>[0,0,g];i(n(0,u,p),n(2,u,p))}let o=new Float32Array(s),c=new Uint16Array(a),l=lf(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),b=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(b,0,l);let m=df(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:m.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,m);let h=this.device.createBuffer({size:kt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:f,instanceBuffer:b,indexCount:c.length,instanceCount:e.length,drawBuffer:h,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let r=!this.layerOffsetsUploaded,s=Math.min(256,e.length);if(!r){for(let a=0;a<s;a+=1)if(e[a]!==this.lastLayerOffsets[a]){r=!0;break}}if(r){this.lastLayerOffsets.fill(0);for(let a=0;a<s;a+=1)this.lastLayerOffsets[a]=e[a];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){if(this.disposed)return;let{panels:r,layerOffsets:s}=e;this.resize(),this.uploadLayerOffsetsIfChanged(s);let a=this.context.getCurrentTexture().createView(),n=0,i=0,o=!!(e.highlight&&r.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&r.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),d=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{r.forEach((f,b)=>{let m=this.device.createCommandEncoder(),h=!this.identityOnly&&this.encodeCull(m,f),u=m.beginRenderPass({colorAttachments:[this.colorAttachment(a,b===0,b===r.length-1)],depthStencilAttachment:this.depthAttachment()}),g=gn(f.viewport,this.canvas.width,this.canvas.height);u.setViewport(g.x,g.y,g.width,g.height,0,1),u.setScissorRect(g.x,g.y,g.width,g.height),this.analytic&&(this.analytic.viewport=g);let p=this.encodeDraws(u,f,c);n+=p.triangles,i+=p.draws,u.end(),this.device.queue.submit([m.finish()]),h&&this.readCullCounts()})}finally{this.activeSampleCount=d}this.frameStats={triangles:Math.round(n),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e){let[r]=e.panels,{width:s,height:a}=this.canvas;this.highlightPass||=new hn(this);let n=this.highlightPass.ensure(s,a),i=gn(r.viewport,s,a),o=this.canvas.clientWidth?s/this.canvas.clientWidth:1,c=Math.ceil(Zx*o),l=this.highlightBox(e),d=l===void 0?i:l&&r1(l,r.matrix,i,c);if(!d){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let f=this.device.createCommandEncoder({label:"highlight"}),b={view:n.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let m=f.beginRenderPass({colorAttachments:[{view:n.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b});m.setViewport(i.x,i.y,i.width,i.height,0,1),m.setScissorRect(d.x,d.y,d.width,d.height),this.analytic&&(this.analytic.viewport=i);let h=this.encodeHighlightIds(m,r,e);m.end(),this.frameStats.highlightDraws=h+1,this.frameStats.highlightPixels=d.width*d.height;let u=e.xray?0:e.selectedFeatureId||0;this.highlightPass.write({width:s,height:a,ping:e.pingAge??99,scale:o,feature:u});let g=f.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});g.setScissorRect(d.x,d.y,d.width,d.height),g.setPipeline(this.highlightPass.pipeline),g.setBindGroup(0,this.highlightPass.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),g.draw(3),g.end(),this.device.queue.submit([f.finish()])}litNets(e){let r=new Set(this.emphasizedNetIds);return e&&r.add(Number(e)),r}selectedEntries(e,r=null){return e?this.entries.filter(s=>s.kind==="component"&&(s.placementRecords?s.placementRecords.some(a=>a.featureId===e):!r||!s.bounds||e1(s.bounds,r))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let r=null;for(let s of this.selectedEntries(e.selectedFeatureId,null)){if(!s.placementRecords||!s.bounds)return;for(let a of s.placementRecords){if(a.featureId!==e.selectedFeatureId)continue;let n=t1(a.rows,s.bounds);r=r?[0,1,2].map(i=>Math.min(r[i],n[i])).concat([3,4,5].map(i=>Math.max(r[i],n[i]))):n}}return r}encodeHighlightIds(e,r,s){if(this.writeGlobals(r.matrix,s.activeNetId,r.layerId,s.time,s.selectedFeatureId),s.xray){if(!this.analytic)return 0;let o=r.layerId?new Set([r.layerId]):s.visibleLayers;return this.analytic.encodeInto(e,s.layerOffsets,o,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(s.activeNetId),o)})}let{pipelines:a,indirect:n}=this.drawSet(),i=this.selectedEntries(s.selectedFeatureId,s.selectedBox).filter(o=>this.visible(o,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,!1,s.visibleTileIds));for(let o of i)this.writeDraw(o,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,o,n);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let r=[];for(let s of e.visibleLayers||[]){let a=this.analytic.layerZ(Number(s));a!==null&&r.push({layerId:Number(s),offset:e.compareOffsets?.get(s)||e.compareOffsets?.get(Number(s))||[0,0,0],z:a})}return r}encodeFlatLayers(e,r,s,a,n){let i=new Map(s.map(l=>[l.layerId,l])),o={matrix:r,flat:i,isolateNet:a,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,Hx,new Set(i.keys()),n,o)}finally{this.innerCopperMode=c}}renderInto(e,r,s){if(this.disposed)return{triangles:0,draws:0};if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let a=this.device.createCommandEncoder({label:"inset"}),n={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=a.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:n}),o=gn(r.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,r,s);return i.end(),this.device.queue.submit([a.finish()]),c}encodeDraws(e,r,{activeNetId:s,selectedFeatureId:a,time:n,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:f,isolateNet:b,compareMode:m=!1,compareOffsets:h=new Map,layerAlphas:u=null,visibleTileIds:g=null,layerOffsets:p=null,xray:y=!1,xrayParts:v=null,selectionOutline:w=!1,interactive:x=!1}){let A=0,E=0,_=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(r.matrix,s,r.layerId,n,w?0:a),this.relief?.ready&&!m)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,r.matrix)};let{pipelines:R,indirect:T,barrelInstances:N}=this.drawSet(),C=!l||!!(s||this.netHighlightActive),I=!!(y&&this.analytic&&!m),P=m||!!h?.size||!!u?.size,O=this.drawStateCache,L=(Y,H)=>{if(!H)return Y===null;if(!Y||Y.length!==H.size)return!1;for(let ue=0;ue<Y.length;ue+=1)if(!H.has(Y[ue]))return!1;return!0},z=!P&&O!==null&&O.version===this.version&&O.panelLayer===r.layerId&&O.showBoard===o&&O.showComponents===c&&O.hidePaste===C&&O.ghosting===I&&O.componentOpacity===d&&O.boardOpacity===f&&O.isolateNet===b&&L(O.visibleLayers,i)&&O.visibleTileIds===g&&O.xrayParts===v&&O.layerOffsetsVersion===this.layerOffsetsVersion&&O.indirect===T&&O.shaderFeatureKey===this.shaderFeatureKey&&O.sampleCount===(this.activeSampleCount||this.sampleCount),V,q,$,re,ee=null;if(z)({visibleEntries:V,ghostEntries:q,opaqueEntries:$,blendedEntries:re,opaqueBundle:ee}=O);else{V=this.entries.filter(H=>this.visible(H,r.layerId,i,o,c,d,m,g)&&!(C&&H.boardRole==="paste")&&!(H.side&&this.hiddenBoardLayers?.has(`${H.boardRole}:${H.side}`))),q=I?V.filter(H=>H.kind==="component"&&(!v||!H.placementRecords||H.placementRecords.some(ue=>v.has(ue.featureId)))):[];let Y=H=>H.kind==="component"&&d<.999||H.kind==="board"&&H.boardRole!=="paste"&&f<.999||u!=null&&(u.get(H.layerId)??1)<.999;$=V.filter(H=>!bn(H)&&!Y(H)&&!(I&&H.kind==="component")).sort((H,ue)=>+!!H.stencilMark-+!!ue.stencilMark),re=V.filter(H=>(bn(H)||Y(H))&&!(I&&H.kind==="component")).sort((H,ue)=>bn(H)-bn(ue));for(let H of V)this.writeDraw(H,s,d,f,b,m,h.get(H.layerId),u?.get(H.layerId)??1);this.flushDraws(V),$.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(ee=this.renderBundle($,r.layerId)),P?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:r.layerId,showBoard:o,showComponents:c,hidePaste:C,ghosting:I,componentOpacity:d,boardOpacity:f,isolateNet:b,visibleLayers:i?[...i]:null,visibleTileIds:g,xrayParts:v,layerOffsetsVersion:this.layerOffsetsVersion,indirect:T,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:V,ghostEntries:q,opaqueEntries:$,blendedEntries:re,opaqueBundle:ee}}ee?e.executeBundles([ee]):this.drawEntries(e,$,R,T);for(let Y of V)A+=Y.indexCount/3*this.countFor(Y.drawClass)*(Y.placementCount||1);if(E+=V.length,this.analytic&&!m&&(_={matrix:this.analyticView(r.matrix),showBoard:o,boardOpacity:f,hidePaste:C,isolateNet:b,panelLayer:r.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:y,litNets:y?this.litNets(s):null,interactive:!!x},E+=this.analytic.encodeInto(e,p,r.layerId?new Set([r.layerId]):i,!1,_),E+=this.analytic.encodeBarrels(e,p,_.matrix),y||(E+=this.analytic.encodeArrows(e))),this.analytic&&m){let Y=this.analyticFlatLayers({compareMode:m,visibleLayers:i,compareOffsets:h});Y.length&&(E+=this.encodeFlatLayers(e,r.matrix,Y,b,!1))}if(!m&&this.barrels&&!this.analytic?.hasBarrels()&&(r.layerId===0||i.has(r.layerId))&&(this.writeBarrelDraw(b),this.drawBarrels(e,R.barrel,T,N),A+=this.barrels.indexCount/3*this.countFor(2),E+=1),T&&!m&&(this.drawBox(e,R.box),A+=12*this.countFor(3),E+=1),_&&(E+=this.analytic.encodeGhostBarrels(e),E+=this.analytic.encodeBlended(e,p,r.layerId?new Set([r.layerId]):i,_)),this.drawBlended(e,re,R,T),q.length)for(let Y of q)e.setPipeline(this.ghostPipeline(R,!!Y.placementCount)),this.drawEntry(e,Y,T);if(y&&_&&(E+=this.analytic.encodeNetOnTop(e,p,r.layerId?new Set([r.layerId]):i,_),E+=this.analytic.encodeArrows(e)),this.meshOverlay?.shown&&!m){let Y=this.meshOverlay.encode(e,this.analyticView(r.matrix),p,r.layerId?new Set([r.layerId]):i);A+=Y.triangles,E+=Y.draws}return{triangles:A,draws:E}}colorAttachment(e,r=!0,s=!0,a=this.colorTargetView||this.colorTarget?.createView()){let n={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:r?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?n:{...n,view:a,resolveTarget:e,storeOp:s?"discard":"store"}}insetColorView(e,r){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==r){this.insetColor?.texture.destroy();let s=this.device.createTexture({label:"inset-msaa",size:[e,r],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:s,view:s.createView(),width:e,height:r}}return this.insetColor.view}}depthAttachment(e=!1){let a={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),a}drawEntries(e,r,s,a){let n=null;for(let i of r){let o=i.placementCount?this.componentPipelines(s).main:i.stencilMark?s.mark:s.main;o!==n&&(e.setPipeline(o),n=o),this.drawEntry(e,i,a)}}drawBlended(e,r,s,a){for(let n of r)if(n.boardRole==="soldermask"&&n.kind==="board")e.setPipeline(s.mask),this.drawEntry(e,n,a),s.maskCovered&&(e.setPipeline(s.maskCovered),this.drawEntry(e,n,a));else{let i=n.translucent?s.translucent??s.blend:s.blend;e.setPipeline(n.placementCount?this.componentPipelines(s).blend:i),this.drawEntry(e,n,a)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,r,s,a,n,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&s.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?r===0&&s.has(e.layerId):e.kind==="board"?r===0&&a:e.kind==="component"?r===0&&n&&i>.001:r?e.layerId===r:s.has(e.layerId)}writeGlobals(e,r,s,a,n=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,r||0,!0),c.setUint32(68,s||0,!0),c.setFloat32(72,a,!0),c.setFloat32(76,r||this.netHighlightActive?1:0,!0),c.setUint32(80,n||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(Xo,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?Bx(l):Xo,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,r,s,a=1,n=!1,i=!1,o=null,c=1){let l=e.drawSlot*Gr,d=this.drawStaging;d.fill(0,l,l+Gr);let f=e.color||e.material.baseColor;d[l]=f[0],d[l+1]=f[1],d[l+2]=f[2],d[l+3]=f.length>3?f[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?s:0,d[l+7]=qx[e.drawClass]??1;let b=Qx(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+b,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let m=Number.isFinite(f?.[3])?f[3]:1,h=e.kind==="component"?s*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?a*Jx(e,m):c,u=e.kind==="copper"?1:e.kind==="component"?2:0,g=n?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=u,d[l+13]=h,d[l+14]=g,d[l+15]=i?1:0,e.placementCount){let v=this.drawStagingU32;v[l+16]=e.placementBase,v[l+17]=e.placementCount}let p=e.quantMin,y=e.quantSize;d[l+20]=p[0],d[l+21]=p[1],d[l+22]=p[2],d[l+24]=y[0],d[l+25]=y[1],d[l+26]=y[2]}writeBarrelDraw(e=!1){let r=this.barrelDrawScratch;r.fill(0),r.set(this.barrelColor,0),r.set([.75,.32,0,0],4),r.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,r)}renderBundle(e,r){let s=this.activeSampleCount||this.sampleCount,{pipelines:a,indirect:n}=this.drawSet(s),{vertex:i,index:o}=this.arenas(),c=`${r}:${n?"indirect":"single"}:${this.shaderFeatureKey}:s${s}:${i.generation}.${o.generation}:${e.map(b=>b.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:s});this.drawEntries(d,e,a,n);let f=d.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,r,s,a){let n=this.pickSerial.then(async()=>{if(a.xray){let i=await this.performPick(e,r,s,{...a,isolateNet:!0,showComponents:!1});if(i.kind==="analytic")return i}return this.performPick(e,r,s,a)});return this.pickSerial=n.catch(()=>0),n}async performPick(e,r,s,a){if(this.disposed)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty"};this.resize();let n=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s)));this.uploadLayerOffsetsIfChanged(a.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=gn(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(n,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,a),c.end(),this.readPick(o,n,i)}encodePick(e,r,s){if(this.relief?.ready&&!s.compareMode)return;this.writeGlobals(r.matrix,s.activeNetId,r.layerId,performance.now()/1e3,s.selectedFeatureId);let{pipelines:a,indirect:n,barrelInstances:i}=this.drawSet();e.setPipeline(a.pick);let o=[];for(let c of this.entries)this.visible(c,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,s.compareMode,s.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,s.compareMode,s.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,c,n);if(!s.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(s.isolateNet),this.drawBarrels(e,a.barrelPick,n,i)),n&&!s.compareMode&&this.drawBox(e,a.boxPick),this.analytic&&!s.compareMode){let c=r.layerId?new Set([r.layerId]):s.visibleLayers;this.analytic.encodeInto(e,s.layerOffsets,c,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:s.isolateNet,showBoard:s.showBoard}),this.analytic.encodeBarrels(e,s.layerOffsets,this.analyticView(r.matrix),!0)}if(this.analytic&&s.compareMode){let c=this.analyticFlatLayers(s);c.length&&this.encodeFlatLayers(e,r.matrix,c,s.isolateNet,!0)}}async readPick(e,r,s,a=this){if(this.disposed)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty"};let n=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:r,y:s}},{buffer:n,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{if(await n.mapAsync(GPUMapMode.READ),this.disposed)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty"};let i=new DataView(n.getMappedRange()),o=i.getUint32(0,!0),c=i.getUint32(4,!0);if(n.unmap(),a.analytic&&o&2147483648&&c)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:c-1,occurrenceKey:null};let l=Yu(o,c);return{...l,occurrenceKey:l.occurrenceIndex>=0?a.occurrenceKeys[l.occurrenceIndex]??null:null}}catch(i){if(this.disposed)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty"};throw i}finally{n.mapState==="mapped"&&n.unmap(),n.destroy()}}},qx=Object.freeze({0:1,1:0,5:2});function Wx(t){let e=[1/0,1/0,1/0],r=[-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3)for(let a=0;a<3;a+=1){let n=t[s+a];n<e[a]&&(e[a]=n),n>r[a]&&(r[a]=n)}return Number.isFinite(e[0])?{min:e,size:e.map((s,a)=>r[a]>s?r[a]-s:1)}:{min:[0,0,0],size:[1,1,1]}}function Xx(t,e,r,s,a){for(let n=0;n<3;n+=1){let i=(r[s+n]-a.min[n])/a.size[n];t[e+n]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function $x(t,e,r,s){for(let a=0;a<3;a+=1){let n=Number(r[s+a])||0;t[e+a]=Math.max(-127,Math.min(127,Math.round(n*127)))}t[e+3]=0}function Yx(t,e){if(e<=65536){let r=new Uint16Array(t.length+(t.length&1));return r.set(t),{indices:r,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function Wf(t,e){return t*$o+(t<=65536?(e+(e&1))*2:e*4)}function vf(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function bn(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function Jx(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function Qx(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,s=(e?(e[2]+e[5])*.5:0)<0?-1:1,a=t.boardRole==="silkscreen"?35e-6:18e-6;return s*a}function gn(t,e,r){let s=Math.max(0,Math.min(e-1,Math.floor(t.x))),a=Math.max(0,Math.min(r-1,Math.floor(t.y)));return{x:s,y:a,width:Math.max(1,Math.min(e-s,Math.floor(t.width))),height:Math.max(1,Math.min(r-a,Math.floor(t.height)))}}var Zx=28;function e1(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function t1(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s of[e[0],e[3]])for(let a of[e[1],e[4]])for(let n of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*s+t[i*4+1]*a+t[i*4+2]*n+t[i*4+3];r[i]=Math.min(r[i],o),r[i+3]=Math.max(r[i+3],o)}return r}function r1(t,e,r,s=0){let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let b of[t[0],t[3]])for(let m of[t[1],t[4]])for(let h of[t[2],t[5]]){let u=e[3]*b+e[7]*m+e[11]*h+e[15];if(!(u>1e-9))return r;let g=r.x+((e[0]*b+e[4]*m+e[8]*h+e[12])/u+1)*.5*r.width,p=r.y+(1-(e[1]*b+e[5]*m+e[9]*h+e[13])/u)*.5*r.height;a=Math.min(a,g),i=Math.max(i,g),n=Math.min(n,p),o=Math.max(o,p)}let c=Math.max(r.x,Math.floor(a-s)),l=Math.max(r.y,Math.floor(n-s)),d=Math.min(r.x+r.width,Math.ceil(i+s)),f=Math.min(r.y+r.height,Math.ceil(o+s));return d<=c||f<=l?null:{x:c,y:l,width:d-c,height:f-l}}function Xf(t){return t*12+2}function $f(t){let e=[],r=0,s=0,a=0;for(let m=0;m<t.length;m+=1){let h=Math.floor(t[m].samplesMm.length/3);h<2||(e.push(m),r+=h,s+=Xf(h),a+=(h-1)*12*6+72)}let n=new Float32Array(Math.max(r,1)*4),i=new ArrayBuffer(Math.max(e.length,1)*32),o=new Uint32Array(i),c=new Float32Array(i),l=new Uint32Array(Math.max(a,3)),d=0,f=0,b=0;return e.forEach((m,h)=>{let u=t[m],g=Math.floor(u.samplesMm.length/3);for(let v=0;v<g;v+=1)n[(d+v)*4]=u.samplesMm[v*3]*.001,n[(d+v)*4+1]=u.samplesMm[v*3+1]*.001,n[(d+v)*4+2]=u.samplesMm[v*3+2]*.001;o[h*8]=d,o[h*8+1]=g,o[h*8+2]=f,o[h*8+3]=h,c[h*8+4]=u.radiusMm*.001;let p=(v,w)=>f+v*12+w%12;for(let v=0;v+1<g;v+=1)for(let w=0;w<12;w+=1)l.set([p(v,w),p(v+1,w),p(v+1,w+1),p(v,w),p(v+1,w+1),p(v,w+1)],b),b+=6;let y=f+g*12;for(let v=0;v<12;v+=1)l.set([y,p(0,v+1),p(0,v)],b),l.set([y+1,p(g-1,v),p(g-1,v+1)],b+3),b+=6;d+=g,f+=Xf(g)}),{samples:n,segments:o,indices:l,kept:e,sampleCount:r,vertexCount:s,indexCount:a}}var a1=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, p0: u32, p1: u32, p2: u32 };
struct Vertex { position: vec4f, normal: vec4f };
`,n1=`${a1}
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
`,i1=`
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
`,Yf=96,kn=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let r=this.device,s=r.createShaderModule({label:"harness-tubes-compute",code:n1});this.computeLayout=r.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let a=r.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=r.createComputePipeline({layout:a,compute:{module:s,entryPoint:"framesMain"}}),this.ringsPipeline=r.createComputePipeline({layout:a,compute:{module:s,entryPoint:"ringsMain"}});let n=r.createShaderModule({label:"harness-tubes-draw",code:i1});this.drawLayout=r.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawPipeline=r.createRenderPipeline({label:"harness-tubes",layout:r.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),vertex:{module:n,entryPoint:"vs",buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"}]}]},fragment:{module:n,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:e.depthStencilState(),multisample:{count:e.sampleCount}}),this.globals=r.createBuffer({label:"harness-tubes-globals",size:Yf,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=r.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(Yf/4)}ensure(e,r,s){let a=this.buffers[e];return a&&a.size>=r?!1:(a?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(r*1.5/4)*4),usage:s}),!0)}setTubes(e,r){let s=$f(e);if(this.kept=s.kept.map(o=>e[o]),this.counts={segments:s.kept.length,samples:s.sampleCount,vertices:s.vertexCount,indices:s.indexCount},!this.counts.segments){this.dirty=!1;return}let a=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,n=!1;n=this.ensure("samples",s.samples.byteLength,a)||n,n=this.ensure("segments",s.segments.byteLength,a)||n,n=this.ensure("frames",s.samples.byteLength,GPUBufferUsage.STORAGE)||n,n=this.ensure("vertices",this.counts.vertices*32,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||n,this.ensure("indices",s.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let i=this.device.queue;i.writeBuffer(this.buffers.samples,0,s.samples),i.writeBuffer(this.buffers.segments,0,s.segments),i.writeBuffer(this.buffers.indices,0,s.indices),i.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(n||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((o,c)=>({binding:c,resource:{buffer:this.buffers[o]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(r),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let r=new Float32Array(this.counts.segments*4);this.kept.forEach((s,a)=>r.set(e(s),a*4)),(this.ensure("colors",r.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,r)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let r=e.beginComputePass({label:"harness-tubes"});r.setBindGroup(0,this.computeGroup),r.setPipeline(this.framesPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),r.setPipeline(this.ringsPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),r.end(),this.dirty=!1}draw(e,r,s=0){if(!this.counts.segments)return 0;let a=this.globalScratch;return a.fill(0),a.set(r,0),a.set([.35,-.45,.82,0],16),a[20]=s,this.device.queue.writeBuffer(this.globals,0,a),e.setPipeline(this.drawPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),e.drawIndexed(this.counts.indices),this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,r)=>e+r.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var o1=[0,0,0,1,1,1],Sn=class t{static async create(e){return new t(await fr.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...dr},this.tubes=null,this.tubeVersion=0}setTubes(e,r){!e.length&&!this.tubes||(this.tubes??=new kn(this.host),this.tubes.setTubes(e,r),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let r=this.assets.get(e);return r||(r=new fr(this.canvas,this.device,{shareFrom:this.host}),r.setLodThresholds(this.lodThresholds),this.assets.set(e,r)),r}standIn(e,r){let s=this.asset(e);return s.standIn||(s.standIn=!0,s.setBoardBounds(o1),s.setLodOverride(Qu)),s.boxColor=[...r],s}removeAsset(e){let r=this.assets.get(e);r&&(r.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(s=>this.assets.has(s));for(let[s,a]of this.assets)e.has(s)||a.setOccurrences([]);for(let s of this.order)this.assets.get(s).setOccurrences(e.get(s));let r=0;for(let s of this.renderers)s.occurrenceBase=r,r+=s.occurrenceCount;this.occurrenceCount=r}locate(e){for(let r of this.renderers){let s=e-r.occurrenceBase;if(s>=0&&s<r.occurrenceCount)return{renderer:r,local:s}}return null}keyOf(e){let r=this.locate(e);return r?r.renderer.occurrenceKeys[r.local]??null:null}setSelectedOccurrence(e){let r=e>=0?this.locate(e):null;for(let s of this.renderers)s.selectedOccurrence=!s.standIn&&r?.renderer===s?r.local:-1}resize(){this.host.resize()}render(e,r,{interactive:s=!1}={}){if(this.disposed||this.host.disposed)return;let a=this.host;a.resize();let n=this.renderers.filter(g=>g.occurrenceCount>0),i=new Map(n.map(g=>[g,{...r(g),interactive:!!s}])),o=sc(e.viewport,this.canvas);for(let[g,p]of i)Jf(g,p),g.analytic&&(g.analytic.viewport=o);let c=!!(s&&a.sampleCount>1&&!this.tubes?.counts.segments&&(a.pickDepthView||a.pickDepth)&&n.every(g=>!g.meshOverlay?.shown&&!g.relief?.ready&&!g.analytic?.arrows)),l=a.activeSampleCount,d=n.map(g=>g.activeSampleCount),f=c?1:a.sampleCount;a.activeSampleCount=f;for(let g of n)g.activeSampleCount=f;let b=this.device.createCommandEncoder(),m=n.filter(g=>g.encodeCull(b,e));this.tubes?.encodeCompute(b);let h=0,u=0;try{let g=b.beginRenderPass({colorAttachments:[a.colorAttachment(a.context.getCurrentTexture().createView())],depthStencilAttachment:a.depthAttachment()});Qf(g,e.viewport,this.canvas);for(let p of n){let y=p.encodeDraws(g,e,i.get(p));h+=y.triangles,u+=y.draws}this.tubes?.counts.segments&&(h+=this.tubes.draw(g,e.matrix,performance.now()/1e3),u+=1),g.end()}finally{a.activeSampleCount=l;for(let g=0;g<n.length;g+=1)n[g].activeSampleCount=d[g]}this.device.queue.submit([b.finish()]);for(let g of m)g.readCullCounts();this.frameStats={triangles:Math.round(h),draws:u}}pick(e,r,s,a){let n=this.host.pickSerial.then(()=>this.performPick(e,r,s,a));return this.host.pickSerial=n.catch(()=>0),n}async performPick(e,r,s,a){let n=()=>({occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1}),i=this.host;if(this.disposed||i.disposed)return n();i.resize();let o=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s)));for(let l of this.renderers){if(this.disposed||i.disposed)return n();if(l.disposed||l.occurrenceCount===0)continue;let d=a(l);Jf(l,d),l.analytic&&(l.analytic.viewport=sc(e.viewport,this.canvas));let f=this.device.createCommandEncoder(),b=f.beginRenderPass({colorAttachments:[{view:i.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:i.depthAttachment(!0)});Qf(b,e.viewport,this.canvas),l.encodePick(b,e,d),b.end();let m=await i.readPick(f,o,c,l);if(this.disposed||i.disposed)return n();if(!l.disposed&&(m.kind==="analytic"||m.occurrenceIndex>=0)){let h=m.occurrenceIndex-l.occurrenceBase;return{...m,occurrenceKey:h>=0?l.occurrenceKeys[h]??null:l.occurrenceKeys[0]??null,renderer:l,standIn:!!l.standIn}}}return n()}gpuMemoryBytes(){let e=0;for(let r of this.renderers)e+=r.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[r,s]of this.assets){let a=s.gpuMemoryBreakdown();delete a.targets,e[r]=a}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=nn({...this.lodThresholds,...e});for(let r of this.assets.values())r.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let r of this.renderers)if(r.occurrenceCount)for(let s of Object.keys(e))e[s]+=r.cullCounts[s]||0;return e}dispose(){if(!this.disposed){this.disposed=!0,this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.disposed||(this.host.context?.unconfigure?.(),this.device.destroy?.())}}};function Jf(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function sc(t,e){let r=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),s=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),a=Math.max(1,Math.min(e.width-r,Math.floor(t.width))),n=Math.max(1,Math.min(e.height-s,Math.floor(t.height)));return{x:r,y:s,width:a,height:n}}function Qf(t,e,r){let s=sc(e,r);t.setViewport(s.x,s.y,s.width,s.height,0,1),t.setScissorRect(s.x,s.y,s.width,s.height)}var c1=`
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
}`,l1=`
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
}`,d1=`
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
}`,u1=`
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
}`,f1=`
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
}`,h1=`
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
}`,p1=`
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
}`,b1=6.2,g1=4.6,m1=3.8,En=4*1024*1024,y1=Math.floor(En/6),Zf=y1*6,Mn=512*1024,eh=512*1024,th=96,v1=96,w1=18,rh=96*1024*1024,x1=2,Tn=class t{static async create(e,r){if(!navigator.gpu)throw _a();let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let a=await s.requestDevice(),n=await fetch(r,{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic manifest: ${n.status}`);let i=await n.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,r),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=S1(await c.json());return new t(e,a,r,i,l)}constructor(e,r,s,a,n){this.canvas=e,this.device=r,this.manifestUrl=s,this.manifest=a,this.isNativeScene=a.schema==="prism.schematic_vector_a0",this.pages=a.pages||[],this.featuresByPage=n,this.featuresById=new Map;for(let m of Object.values(n))for(let h of m)this.featuresById.set(Number(h.id),h);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=r.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=r.createShaderModule({code:c1});this.pagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=r.createShaderModule({code:l1});this.edgePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=r.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=r.createShaderModule({code:d1});this.highlightPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=r.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=r.createShaderModule({code:u1});this.netFlowPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=r.createBuffer({size:eh*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(En),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(eh),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=r.createShaderModule({code:f1});this.vectorPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=r.createBuffer({size:En*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=r.createShaderModule({code:h1});this.imagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let b=r.createShaderModule({code:p1});this.pickPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:b,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:b,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=r.createBuffer({size:Mn*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=r.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=r.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=a.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let m of this.pages)this.createPageResource(m)}createSolidTexture(e){let r=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:r},new Uint8Array(e),{bytesPerRow:4},[1,1]),r}createPageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={page:e,uniform:r,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,s),this.updateBindGroup(s)}createImageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={path:e,uniform:r,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,s),this.updateBindGroup(s),s}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let r=this.imageResources.get(e)||this.createImageResource(e);if(r.loaded)return r;let s=`image:${e}`;if(this.loading.has(s))return this.loading.get(s);let a=(async()=>{try{let n=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic image ${e}: ${n.status}`);let i=await n.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),r.texture!==this.placeholder&&r.texture.destroy(),r.texture=c,r.loaded=!0,this.updateBindGroup(r)}finally{this.loading.delete(s)}return r})();return this.loading.set(s,a),a}createEdgeBuffer(){let e=new Map(this.pages.map(n=>[n.id,n])),r=[];for(let n of this.manifest.edges||[]){let i=e.get(n.source),o=e.get(n.target);!i||!o||r.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let s=new Float32Array(r);if(!s.length)return null;let a=this.device.createBuffer({size:s.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(a,0,s),{buffer:a,count:s.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==r||this.canvas.height!==s)&&(this.canvas.width=r,this.canvas.height=s),this.flowCanvas&&(this.flowCanvas.width!==r||this.flowCanvas.height!==s)&&(this.flowCanvas.width=r,this.flowCanvas.height=s)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let r=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),s=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(r,s)}pageNativeDetailThresholds(e){let r=this.nativeDetailThresholds.get(e.id);if(r)return r;let s=Math.max(1,e.sourceWidthMm||e.widthMm),a=Math.max(1,e.sourceHeightMm||e.heightMm),n=s*a,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,n),o=Ae(1-i*72,.84,1.08),c=Ae(Math.sqrt(Math.max(s,a)/Math.max(1,Math.min(s,a)))/1.18,.92,1.14),l=Ae(b1*o*c,5,7.4),d={enter:l,exit:Ae(Math.min(l-1.2,g1*o),3.8,l-.7),prefetch:Ae(Math.min(l-2,m1*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let r=this.pageSourcePixelsPerMm(e),s=this.nativeDetailState.get(e.id)===!0,a=this.pageNativeDetailThresholds(e),n=s?a.exit:a.enter,i=r>=n;return i!==s&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let r=this.vectorChunks.get(e.id);return!r?.loaded||!r.segments?.length&&!r.fills?.length?!1:this.visibleNativeImagesReady(e,r)}visibleNativeImagesReady(e,r){if(!r?.images?.length)return!0;let s=this.sourceViewportBounds(e,4),a=!0;for(let n of r.images){if(!Bt(n.bounds,s))continue;(this.imageResources.get(n.path)||this.createImageResource(n.path)).loaded||(a=!1,this.loadImageTexture(n.path).catch(()=>{}))}return a}visiblePages(){let e=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2,s=this.center[0]-e,a=this.center[0]+e,n=this.center[1]-r,i=this.center[1]+r;return this.pages.filter(o=>o.worldX+o.widthMm>=s&&o.worldX<=a&&o.worldY+o.heightMm>=n&&o.worldY<=i)}worldViewportBounds(e=0){let r=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2;return[this.center[0]-r-e,this.center[1]-s-e,this.center[0]+r+e,this.center[1]+s+e]}sourceViewportBounds(e,r=2.5){let s=this.worldViewportBounds(this.scale*8),a=(s[0]-e.worldX)/e.widthMm*e.sourceWidthMm-r,n=(s[1]-e.worldY)/e.heightMm*e.sourceHeightMm-r,i=(s[2]-e.worldX)/e.widthMm*e.sourceWidthMm+r,o=(s[3]-e.worldY)/e.heightMm*e.sourceHeightMm+r;return[Math.max(-r,Math.min(a,i)),Math.max(-r,Math.min(n,o)),Math.min(e.sourceWidthMm+r,Math.max(a,i)),Math.min(e.sourceHeightMm+r,Math.max(n,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(s.setPipeline(this.edgePipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.edgeBuffer.buffer),s.draw(this.edgeBuffer.count)),s.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),s.setBindGroup(0,o.bindGroup),s.draw(6);let b=Ae(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<b*.82&&this.loadPageTexture(i,b).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(s,e),this.drawVisibleVectors(s,e);let a=this.writeNetTrackingOverlay();a&&!this.flowContext&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(a));let n=this.writeNetHighlights(e);return n&&(s.setPipeline(this.highlightPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.highlightBuffer),s.draw(n)),s.end(),this.device.queue.submit([r.finish()]),this.renderFlowOverlay(a),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(e)),s.end(),this.device.queue.submit([r.finish()])}drawVisibleImages(e,r){if(!this.isNativeScene)return;let s=!1;for(let a of r){if(this.domDetailPageIds.has(a.id)||!this.pageNativeDetailReady(a))continue;let n=this.vectorChunks.get(a.id);if(!n?.images?.length)continue;let i=this.sourceViewportBounds(a,4);for(let o of n.images){if(!Bt(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(a,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(a,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=d[0],f[3]=d[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),s||(e.setPipeline(this.imagePipeline),s=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,r){if(!this.isNativeScene)return 0;let s=this.vectorScratch,a=0,n=0,i=0,o=0,c=!1,l=()=>{if(!a)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:En*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,s,0,a),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let b=Math.floor(a/6);e.setVertexBuffer(0,f),e.draw(b),i+=b,o+=1,a=0},d=f=>f>Zf||f>s.length?(n+=1,!1):((a+f>Zf||a+f>s.length)&&l(),!0);for(let f of r){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let b=this.vectorChunks.get(f.id);if(!b?.segments?.length&&!b?.fills?.length||!this.pageNativeDetailReady(f))continue;b.lastUsedFrame=this.frameSerial;let m=this.sourceViewportBounds(f),h=ah(b.spatial,m);for(let u of h.fills){if(!Bt(u.bounds,m)||!d(18))continue;let g=this.featuresById.get(u.featureId),p=this.activeNetUid&&g?.netUid===this.activeNetUid,v=this.selectedFeatureId===u.featureId?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&Ps(g)?ch(g,u.kind,u.color):oc(g,u.kind,u.color),w=u.worldPoints||u.points.map(x=>this.sourceToWorld(f,x));a=U1(s,a,w[0],w[1],w[2],v)}for(let u of h.segments){if(!Bt(u.bounds,m))continue;let g=this.featuresById.get(u.featureId),p=this.activeNetUid&&g?.netUid===this.activeNetUid,y=this.selectedFeatureId===u.featureId,v=y?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&Ps(g)?ch(g,u.kind,u.color):oc(g,u.kind,u.color),w=this.segmentWorldWidth(f,u,g,p||y);for(let x of this.visibleSegmentParts(f,u,g)){if(!d(36))continue;let A=x.worldA||this.sourceToWorld(f,x.a),E=x.worldB||this.sourceToWorld(f,x.b);a=D1(s,a,A,E,w,v)}}}return l(),this.truncatedVectorCount=n,this.vectorTruncated=n>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let r=[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,s=Math.max(0,x1-r);if(!s)return;let a=e.filter(n=>!this.domDetailPageIds.has(n.id)).filter(n=>this.pageHasNativeDetail(n)&&this.pageSourcePixelsPerMm(n)>=this.pageNativeDetailThresholds(n).prefetch).filter(n=>!this.vectorChunks.get(n.id)?.loaded&&!this.vectorChunks.get(n.id)?.promise).sort((n,i)=>{let o=Math.hypot(n.worldX+n.widthMm/2-this.center[0],n.worldY+n.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let n of a)if(this.loadPageVectors(n).catch(()=>{}),s-=1,!s)break}featurePrimitiveBounds(e,r){let s=this.vectorChunks.get(e.id);if(!s?.segments?.length&&!s?.fills?.length)return null;let a=[],n=[];for(let i of s.segments||[])i.featureId===r&&(a.push(i.a[0],i.b[0]),n.push(i.a[1],i.b[1]));for(let i of s.fills||[])if(i.featureId===r)for(let o of i.points||[])a.push(o[0]),n.push(o[1]);return a.length?[Math.min(...a),Math.min(...n),Math.max(...a),Math.max(...n)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let r=(this.featuresByPage[e.id]||[]).filter(s=>s?.kind==="symbol_body"&&s.boundsMm&&!String(s.sourceId||"").includes(":overplot")).map(s=>{let a=this.featurePrimitiveBounds(e,s.id)||s.boundsMm;return[a[0]-.02,a[1]-.02,a[2]+.02,a[3]+.02]}).filter(s=>{let a=s[2]-s[0],n=s[3]-s[1];return Math.max(a,n)<=12&&a*n<=80});return this._symbolClipBounds.set(e.id,r),r}visibleSegmentParts(e,r,s){if(r._visibleParts)return r._visibleParts;let a=String(s?.kind||""),n=String(s?.semanticRole||"");if(a!=="wire"&&n!=="wire")return r._visibleParts=[r],r._visibleParts;let i=[r];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...K1(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=Vr(e,o.a),o.worldB=Vr(e,o.b);return r._visibleParts=i,r._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),r=String(this.selectedFeatureKey||""),s=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===r&&this.netTrackingCache?.selectedSourceId===s)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let a=new Map(this.pages.map(h=>[h.id,h])),n=this.manifest.netToPages?.[this.activeNetUid]||[],i=n.length?n.map(h=>a.get(h)).filter(Boolean):this.pages.filter(h=>h.netUids?.includes(this.activeNetUid)),o=new Map;for(let h of i.slice(0,v1)){let u=this.netTrackingAnchorsForPage(h);u.length&&o.set(h.id,u)}let c=[],l=[];for(let[h,u]of o){let g=ih(P1(u),"intrasheet",h);c.push(...g),l.push(...g)}let d=[...o.entries()].map(([h,u])=>F1(a.get(h),u,{featureId:e,stableKey:r,sourceId:s})).filter(Boolean);c.push(...ih(d,"intersheet",""));let f=l.map((h,u)=>({...h,intrasheetIndex:u})),b=0,m=c.map((h,u)=>{if(h.type!=="intrasheet")return{...h,id:u};let g=b;return b+=1,{...h,id:u,intrasheetIndex:g}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:r,selectedSourceId:s,anchorsByPage:o,segments:m,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let r=this.featuresByPage[e.id]||[],s=[];for(let a of r){if(a.netUid!==this.activeNetUid||!a.boundsMm||!B1(a))continue;let n=a.boundsMm,i=[(n[0]+n[2])/2,(n[1]+n[3])/2],o=this.sourceToWorld(e,i);s.push({pageId:e.id,featureId:Number(a.id||0),stableKey:String(a.stableKey||""),sourceId:String(a.sourceId||a.sourceUid||a.objectId||""),kind:a.kind||a.semanticRole||"",source:i,world:o,bounds:n,priority:O1(a)})}return s.sort((a,n)=>n.priority-a.priority||a.source[1]-n.source[1]||a.source[0]-n.source[0]),s}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let r=this.worldViewportBounds(this.scale*96),s=this.netFlowScratch,a=0,n=0;for(let i of e.segments){if(!Bt(oh(i),r))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=z1(s,a,i.a,i.b,c*this.scale,l,n,this.scale);if(d!==a&&(a=d,n+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),a+24>s.length))break}return a?(this.device.queue.writeBuffer(this.netFlowBuffer,0,s,0,a),this.lastNetFlowVertices=a/4,a/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let r=this.netTrackingSegments();if(!r.intrasheetSegments.length)return null;let s=r.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+s)%s;let a=r.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!a)return null;let n=oh(a,14*this.scale);return this.center=[(n[0]+n[2])/2,(n[1]+n[3])/2],this.scale=Math.max((n[2]-n[0])/Math.max(1,this.canvas.width*.36),(n[3]-n[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:a.pageId,segment:a}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let r=this.highlightScratch,s=0,a=0;for(let n of e){let i=this.sourceViewportBounds(n,5);for(let o of this.featuresByPage[n.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Bt(o.boundsMm,i))continue;let c=this.featureWorldBounds(n,o.boundsMm);if(s+16>r.length){a+=1;continue}r[s++]=c[0],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[3],r[s++]=c[2],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[1]}}return this.truncatedHighlightCount=a,s?(this.device.queue.writeBuffer(this.highlightBuffer,0,r,0,s),s/2):0}featureWorldBounds(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm,e.worldX+r[2]/e.sourceWidthMm*e.widthMm,e.worldY+r[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,r,s){return[r/e.sourceWidthMm*e.widthMm,s/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let r=this.vectorChunks.get(e.id);if(r?.loaded)return r;if(r?.promise)return r.promise;let s=(async()=>{try{let a=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!a.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${a.status}`);let n=await a.json(),i=M1(n.primitives||[]);E1(e,i);let c=JSON.stringify(n).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:C1(i),unsupported:n.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(a){let n=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:n.count+1,message:a?.message||String(a)}),this.vectorChunks.delete(e.id),a}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:s,segments:[]}),s}evictVectorChunks(e){if(this.residentVectorBytes<=rh)return;let r=new Set(e.map(a=>a.id)),s=[...this.vectorChunks.entries()].filter(([,a])=>a?.loaded).filter(([a])=>!r.has(a)&&a!==this.selectedPageId).sort((a,n)=>(a[1].lastUsedFrame||0)-(n[1].lastUsedFrame||0));for(let[a,n]of s)if(this.vectorChunks.delete(a),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(n.bytes||0)),this.residentVectorBytes<=rh*.82)break}stats(){let e=this.visiblePages(),r=e.map(a=>this.pageSourcePixelsPerMm(a)),s=e.map(a=>this.pageNativeDetailThresholds(a).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(a=>a?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...r)||0).toFixed(2)),nativeThresholdPxPerMm:Number((s.length?Math.min(...s):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,r){let s=`${e.id}:${r}`;if(this.loading.has(s))return this.loading.get(s);let a=this.pageResources.get(e.id);if(!a||a.textureWidth>=r)return;let n=(async()=>{if(!a.svgBlob){let c=await fetch(new URL(k1(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);a.svgBlob=await c.blob(),this.downloadedBytes+=a.svgBlob.size}let i=a.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),a.textureWidth>=r)return;let l=Math.max(64,Math.round(r*e.heightMm/e.widthMm)),d=new OffscreenCanvas(r,l),f=d.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,r,l),f.drawImage(c,0,0,r,l);let b=await createImageBitmap(d),m=this.device.createTexture({size:[r,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:b},{texture:m},[r,l]),b.close(),a.texture!==this.placeholder&&a.texture.destroy(),a.texture=m,a.textureWidth=r,this.updateBindGroup(a)}finally{URL.revokeObjectURL(o),this.loading.delete(s)}})();return this.loading.set(s,n),n}preloadOverview(){let e=[...this.pages],r=async()=>{for(;e.length;){let s=e.shift();await this.loadPageTexture(s,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},r))}screenToWorld(e,r){let s=this.canvas.getBoundingClientRect(),a=(e-s.left)*this.canvas.width/s.width,n=(r-s.top)*this.canvas.height/s.height;return[this.center[0]+(a-this.canvas.width/2)*this.scale,this.center[1]+(n-this.canvas.height/2)*this.scale]}worldToScreen(e,r){let s=this.canvas.clientWidth/this.canvas.width,a=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*s,((r-this.center[1])/this.scale+this.canvas.height/2)*a]}hitPage(e,r){let[s,a]=this.screenToWorld(e,r);return[...this.pages].reverse().find(n=>s>=n.worldX&&s<=n.worldX+n.widthMm&&a>=n.worldY&&a<=n.worldY+n.heightMm)||null}async pickFeature(e,r){if(!this.isNativeScene)return this.hitFeature(e,r);let s=this.hitPage(e,r);if(!s)return null;if(!this.pageHasNativeDetail(s))return this.hitFeature(e,r);await this.loadPageVectors(s);let a=await this.gpuPickFeature(s,e,r);return a&&!Os(a)?{page:s,feature:a,source:this.clientToSource(s,e,r),native:!0,gpu:!0}:this.hitFeature(e,r)}hitFeature(e,r){let s=this.hitPage(e,r);if(!s)return null;let[a,n]=this.clientToSource(s,e,r),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*s.sourceWidthMm/s.widthMm),o=this.hitResidentVectorFeature(s,a,n,i);if(o)return{page:s,feature:o,source:[a,n],native:!0};let c=this.hitSymbolInterior(s,a,n);if(c)return{page:s,feature:c,source:[a,n],native:!0,interior:!0};let l=(this.featuresByPage[s.id]||[]).filter(d=>{if(Os(d))return!1;let f=d.boundsMm;return f&&a>=f[0]-i&&a<=f[2]+i&&n>=f[1]-i&&n<=f[3]+i}).map(d=>({feature:d,priority:Bs(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,f)=>f.priority-d.priority||d.area-f.area);return{page:s,feature:l[0]?.feature||null,source:[a,n]}}hitSymbolInterior(e,r,s){let a=null;for(let n of this.featuresByPage[e.id]||[]){let i=String(n?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(n?.sourceId||"").includes(":overplot"))continue;let o=n.boundsMm;if(!o||r<o[0]||r>o[2]||s<o[1]||s>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!a||l<a.score)&&(a={feature:n,score:l})}return a?.feature||null}clientToSource(e,r,s){let[a,n]=this.screenToWorld(r,s);return[(a-e.worldX)/e.widthMm*e.sourceWidthMm,(n-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let r=new ArrayBuffer(Mn*12),s=new DataView(r),a=0,n=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=ah(o.spatial,l);for(let f of d.images){if(!Bt(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||Os(b)||n.push({page:i,image:f,feature:b,priority:Bs(b)-5})}for(let f of d.fills){if(!Bt(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||Os(b)||n.push({page:i,fill:f,feature:b,priority:Bs(b)-2})}for(let f of d.segments){if(!Bt(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||Os(b)||n.push({page:i,segment:f,feature:b,priority:Bs(b)})}}n.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of n){if(a+6>Mn)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),m=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),h=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);a=ic(s,a,f,b,m,l.featureId),a=ic(s,a,m,b,h,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(b=>this.sourceToWorld(i,b));a=ic(s,a,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let b of this.visibleSegmentParts(i,o,d)){if(a+6>Mn)break;let m=b.worldA||this.sourceToWorld(i,b.a),h=b.worldB||this.sourceToWorld(i,b.b);a=V1(s,a,m,h,f,o.featureId)}}}return a?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,r,0,a*12),a):0}async gpuPickFeature(e,r,s){if(this.pickPending)return null;let a=this.clientToSource(e,r,s);this._pickSourcePointByPage=new Map([[e.id,a]]);let n=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!n)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((r-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((s-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(n),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,r,s,a){if(!this.isNativeScene)return null;let n=this.vectorChunks.get(e.id);if(!n?.loaded)return null;let i=null;for(let o of n.segments){let c=this.featuresById.get(o.featureId),l=Math.max(a,(o.widthMm||0)*.5+a*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let f=G1([r,s],d.a,d.b);if(f>l)continue;let b=f-Bs(c)*.025+(Ps(c)?0:8);(!i||b<i.score)&&(i={feature:c,score:b})}}return i?.feature||null}segmentWorldWidth(e,r,s,a){let n=(r.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(n,this.scale*j1(s,r.kind,a))}pan(e,r){let s=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*s,this.center[1]-=r*this.scale*s}zoom(e,r,s){let a=this.screenToWorld(r,s);this.scale=Ae(this.scale*Math.exp(e*.0015),.015,16);let n=this.screenToWorld(r,s);this.center[0]+=a[0]-n[0],this.center[1]+=a[1]-n[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function k1(t){return t.thumbnail?.path||t.svg}function S1(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(s=>[Number(s.id),s])),r={};for(let[s,a]of Object.entries(t.pages||{}))r[s]=a.map(n=>e.get(Number(n))).filter(Boolean);return r}return t.pages||{}}function M1(t){let e=[],r=[],s=[];for(let a of t){let n=Number(a.featureId||0);if(!n)continue;if(a.kind==="plotimage"&&a.image?.path){let y=a.xMm||0,v=a.yMm||0,w=a.widthMm||0,x=a.heightMm||0;s.push({featureId:n,kind:a.kind,xMm:y,yMm:v,widthMm:w,heightMm:x,bounds:[y,v,y+w,v+x],path:a.image.path});continue}let i=String(a.semanticRole||""),o=a.radiusMm||a.diameterMm/2||0,c=String(a.fill||"").toUpperCase()==="FILLED_SHAPE",l=a.widthMm||a.pen_widthMm||(i==="junction"?.08:.15),d=String(a.lineStyle||a.line_style||"DEFAULT").toUpperCase(),f=a.color||a.strokeColor||a.style?.color||"",b=a.fillColor||a.color||a.style?.color||"",m=(y,v)=>R1(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},y,v),h=a.x1Mm,u=a.y1Mm,g=a.x2Mm,p=a.y2Mm;if(a.trianglesMm?.length){for(let y of a.trianglesMm)Array.isArray(y)&&y.length===3&&r.push({featureId:n,kind:a.kind,color:b,points:y,bounds:lh(y)});if(a.pointsMm?.length>=2){for(let y=1;y<a.pointsMm.length;y+=1)m(a.pointsMm[y-1],a.pointsMm[y]);nh(a)&&m(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}}else if(a.pointsMm?.length>=2){c&&a.pointsMm.length>=3&&I1(r,n,a.kind,a.pointsMm,b);for(let y=1;y<a.pointsMm.length;y+=1)m(a.pointsMm[y-1],a.pointsMm[y]);nh(a)&&m(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}else if(a.polylinesMm?.length){for(let y of a.polylinesMm)if(!(!Array.isArray(y)||y.length<2))for(let v=1;v<y.length;v+=1)m(y[v-1],y[v])}else if(Number.isFinite(h)&&Number.isFinite(u)&&Number.isFinite(g)&&Number.isFinite(p))a.kind==="rect"?(c&&_1(r,n,a.kind,[h,u,g,p],b),m([h,u],[g,u]),m([g,u],[g,p]),m([g,p],[h,p]),m([h,p],[h,u])):m([h,u],[g,p]);else if(Number.isFinite(a.cxMm)&&Number.isFinite(a.cyMm)){let y=a.radiusMm||a.diameterMm/2||.4;c&&T1(r,n,a.kind,[a.cxMm,a.cyMm],y,b),N1(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},[a.cxMm,a.cyMm],y)}else if(a.contoursMm?.length){for(let y of a.contoursMm)if(!(!Array.isArray(y)||y.length<2)){for(let v=1;v<y.length;v+=1)m(y[v-1],y[v]);m(y[y.length-1],y[0])}}else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)?(m([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),m([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm])):m([a.start_xMm,a.start_yMm],[a.end_xMm,a.end_yMm]);else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))m([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),m([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm]);else if(a.boundsMm&&a.kind!=="text"){let[y,v,w,x]=a.boundsMm;m([y,v],[w,v]),m([w,v],[w,x]),m([w,x],[y,x]),m([y,x],[y,v])}}return{segments:e,fills:r,images:s}}function E1(t,e){for(let r of e.segments||[])r.worldA=Vr(t,r.a),r.worldB=Vr(t,r.b);for(let r of e.fills||[])r.worldPoints=r.points.map(s=>Vr(t,s));for(let r of e.images||[])r.worldOrigin=Vr(t,[r.xMm,r.yMm]),r.worldSize=A1(t,r.widthMm,r.heightMm)}function Vr(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function A1(t,e,r){return[e/t.sourceWidthMm*t.widthMm,r/t.sourceHeightMm*t.heightMm]}function _1(t,e,r,s,a){let[n,i,o,c]=s;t.push({featureId:e,kind:r,color:a,points:[[n,i],[o,i],[n,c]],bounds:[n,i,o,c]},{featureId:e,kind:r,color:a,points:[[n,c],[o,i],[o,c]],bounds:[n,i,o,c]})}function T1(t,e,r,s,a,n){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:r,color:n,points:[s,[s[0]+Math.cos(c)*a,s[1]+Math.sin(c)*a],[s[0]+Math.cos(l)*a,s[1]+Math.sin(l)*a]],bounds:[s[0]-a,s[1]-a,s[0]+a,s[1]+a]})}}function I1(t,e,r,s,a){let n=s[0],i=lh(s);for(let o=2;o<s.length;o+=1)t.push({featureId:e,kind:r,color:a,points:[n,s[o-1],s[o]],bounds:i})}function R1(t,e,r,s){let a=sh(r,s,e.widthMm||.15),n=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(n)){t.push({...e,a:r,b:s,bounds:a});return}let i=s[0]-r[0],o=s[1]-r[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,f=Math.max(e.widthMm*4,.45),b=n.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],m=0,h=0;for(;m<c;){let u=Math.min(b[h%b.length],c-m);if(h%2===0){let g=[r[0]+l*m,r[1]+d*m],p=[r[0]+l*(m+u),r[1]+d*(m+u)];t.push({...e,a:g,b:p,bounds:sh(g,p,e.widthMm||.15)})}m+=u,h+=1}}function N1(t,e,r,s){for(let n=0;n<32;n+=1){let i=n/32*Math.PI*2,o=(n+1)/32*Math.PI*2;t.push({...e,a:[r[0]+Math.cos(i)*s,r[1]+Math.sin(i)*s],b:[r[0]+Math.cos(o)*s,r[1]+Math.sin(o)*s],bounds:[r[0]-s,r[1]-s,r[0]+s,r[1]+s]})}}function lh(t,e=0){let r=1/0,s=1/0,a=-1/0,n=-1/0;for(let i of t||[])r=Math.min(r,i[0]),s=Math.min(s,i[1]),a=Math.max(a,i[0]),n=Math.max(n,i[1]);return Number.isFinite(r)?[r-e,s-e,a+e,n+e]:[0,0,0,0]}function sh(t,e,r=0){let s=Math.max(.05,r*.5);return[Math.min(t[0],e[0])-s,Math.min(t[1],e[1])-s,Math.max(t[0],e[0])+s,Math.max(t[1],e[1])+s]}function Bt(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function C1(t){let e={cellSize:w1,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let r of e.segments)ac(e,"segments",r);for(let r of e.fills)ac(e,"fills",r);for(let r of e.images)ac(e,"images",r);return e}function ac(t,e,r){let s=r.bounds;if(!s)return;let a=Math.floor(s[0]/t.cellSize),n=Math.floor(s[2]/t.cellSize),i=Math.floor(s[1]/t.cellSize),o=Math.floor(s[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=`${l}:${c}`,f=t.cells.get(d);f||(f={segments:[],fills:[],images:[]},t.cells.set(d,f)),f[e].push(r)}}function ah(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let r=t.queryId,s={segments:[],fills:[],images:[]},a=Math.floor(e[0]/t.cellSize),n=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=t.cells.get(`${l}:${c}`);d&&(nc(d.segments,s.segments,r,"segments"),nc(d.fills,s.fills,r,"fills"),nc(d.images,s.images,r,"images"))}return s}function nc(t,e,r,s){let a=`_${s}QueryId`;for(let n of t)n[a]!==r&&(n[a]=r,e.push(n))}function nh(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let s=t.pointsMm||[];if(s.length>=3){let a=s[0],n=s[s.length-1];return Math.hypot(a[0]-n[0],a[1]-n[1])<1e-6}return!1}function Ps(t){return!!t?.netUid}function B1(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||r==="label"||r==="global_label"||r==="hierarchical_label"}function O1(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="global_label"||r==="global_label"?130:e==="hierarchical_label"||r==="hierarchical_label"?125:e==="label"||r==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function P1(t){if(t.length<=th)return t;let e=t.slice(0,th);return e.sort((r,s)=>r.source[1]-s.source[1]||r.source[0]-s.source[0]),e}function F1(t,e,r={}){if(!t||!e?.length)return null;let s=r.featureId||r.stableKey||r.sourceId?e.find(l=>r.featureId&&Number(l.featureId||0)===Number(r.featureId)||r.stableKey&&l.stableKey===r.stableKey||r.sourceId&&l.sourceId===r.sourceId):null;if(s)return{...s,kind:"selected-net-occurrence",priority:200};let a=e.filter(l=>l.priority>=118).slice(0,16),n=a.length?a:e.slice(0,16),i=0,o=0;for(let l of n)i+=l.world[0],o+=l.world[1];let c=[i/n.length,o/n.length];return{pageId:t.id,featureId:n[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function ih(t,e,r){if(!t||t.length<2)return[];let s=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),a=[],n=s.shift();for(;s.length;){let i=0,o=1/0;for(let l=0;l<s.length;l+=1){let d=s[l],f=Math.hypot(d.world[0]-n.world[0],d.world[1]-n.world[1]);f<o&&(o=f,i=l)}let c=s.splice(i,1)[0];a.push({type:e,pageId:r||n.pageId||c.pageId||"",a:n.world,b:c.world,sourceFeatureIds:[n.featureId,c.featureId].filter(Boolean)}),n=c}return a}function oh(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function Bs(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"")||e;return s==="pin_number"||s==="pin_name"?120:s==="pin_body"||e==="pin"?110:s==="symbol_reference"||s==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:s==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(s).includes("text")?24:10}function Os(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&r==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let s=t.boundsMm||[];return s[2]-s[0]>150&&s[3]-s[1]>120}return!1}function L1(t){if(!t||typeof t!="string")return null;let r=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!r)return null;let s=r[1],a=r[2]??"ff";return[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255,parseInt(a,16)/255]}function oc(t,e,r=""){let s=L1(r||t?.color||"");return t?.kind==="dnp_marker"?s||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:s||(t?.dnp?[.5,.52,.54,.56]:Ps(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function ch(t,e,r=""){let s=oc(t,e,r);return[s[0]*.72,s[1]*.72,s[2]*.72,Math.min(s[3],.38)]}function j1(t,e,r){return r?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:Ps(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function An(t,e,r,s){return t[e++]=r[0],t[e++]=r[1],t[e++]=s[0],t[e++]=s[1],t[e++]=s[2],t[e++]=s[3],e}function D1(t,e,r,s,a,n){let i=dh(r,s,a);if(!i)return e;for(let o of i)e=An(t,e,o,n);return e}function U1(t,e,r,s,a,n){return e=An(t,e,r,n),e=An(t,e,s,n),e=An(t,e,a,n),e}function Kr(t,e,r,s,a){return t[e++]=r[0],t[e++]=r[1],t[e++]=s,t[e++]=a,e}function z1(t,e,r,s,a,n,i,o){let c=s[0]-r[0],l=s[1]-r[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let f=a*.5,b=c/d,h=-(l/d)*f,u=b*f,g=[r[0]+h,r[1]+u],p=[r[0]-h,r[1]-u],y=[s[0]+h,s[1]+u],v=[s[0]-h,s[1]-u],w=i+d/Math.max(o,1e-6);return e=Kr(t,e,g,i,n),e=Kr(t,e,p,i,n),e=Kr(t,e,y,w,n),e=Kr(t,e,y,w,n),e=Kr(t,e,p,i,n),e=Kr(t,e,v,w,n),e}function dh(t,e,r){let s=e[0]-t[0],a=e[1]-t[1],n=Math.hypot(s,a);if(n<1e-6)return null;let i=r*.5,o=s/n*i,c=a/n*i,l=-a/n*i,d=s/n*i,f=[t[0]-o,t[1]-c],b=[e[0]+o,e[1]+c],m=[f[0]+l,f[1]+d],h=[f[0]-l,f[1]-d],u=[b[0]+l,b[1]+d],g=[b[0]-l,b[1]-d];return[m,h,u,u,h,g]}function G1(t,e,r){let s=r[0]-e[0],a=r[1]-e[1],n=s*s+a*a||1,i=Ae(((t[0]-e[0])*s+(t[1]-e[1])*a)/n,0,1),o=e[0]+s*i,c=e[1]+a*i;return Math.hypot(t[0]-o,t[1]-c)}function K1(t,e){let[r,s,a,n]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,f=(b,m)=>({...t,a:b,b:m});if(Math.abs(o-l)<=d){let b=o;if(b<s-d||b>n+d)return[t];let m=Math.min(i,c),h=Math.max(i,c),u=Math.max(m,r),g=Math.min(h,a);if(g<=u+d)return[t];let p=[],y=i<=c;if(m<u-d){let v=y?[m,b]:[u,b],w=y?[u,b]:[m,b];p.push(f(v,w))}if(g<h-d){let v=y?[g,b]:[h,b],w=y?[h,b]:[g,b];p.push(f(v,w))}return p}if(Math.abs(i-c)<=d){let b=i;if(b<r-d||b>a+d)return[t];let m=Math.min(o,l),h=Math.max(o,l),u=Math.max(m,s),g=Math.min(h,n);if(g<=u+d)return[t];let p=[],y=o<=l;if(m<u-d){let v=y?[b,m]:[b,u],w=y?[b,u]:[b,m];p.push(f(v,w))}if(g<h-d){let v=y?[b,g]:[b,h],w=y?[b,h]:[b,g];p.push(f(v,w))}return p}return[t]}function _n(t,e,r,s){let a=e*12;t.setFloat32(a,r[0],!0),t.setFloat32(a+4,r[1],!0),t.setUint32(a+8,s,!0)}function V1(t,e,r,s,a,n){let i=dh(r,s,a);if(!i)return e;for(let o of i)_n(t,e,o,n),e+=1;return e}function ic(t,e,r,s,a,n){return _n(t,e,r,n),_n(t,e+1,s,n),_n(t,e+2,a,n),e+3}var Hr=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,uh.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Q.analyticpack_barrelRecords(this.__wbg_ptr);return zs.__wrap(e)}bindingJson(e){let r,s;try{let i=Q.analyticpack_bindingJson(this.__wbg_ptr,e);var a=i[0],n=i[1];if(i[3])throw a=0,n=0,In(i[2]);return r=a,s=n,Ks(a,n)}finally{Q.__wbindgen_free(r,s,1)}}headerJson(){let e,r;try{let n=Q.analyticpack_headerJson(this.__wbg_ptr);var s=n[0],a=n[1];if(n[3])throw s=0,a=0,In(n[2]);return e=s,r=a,Ks(s,a)}finally{Q.__wbindgen_free(e,r,1)}}lowerSlice(e,r){let s=$1(e,Q.__wbindgen_malloc,Q.__wbindgen_realloc),a=Vs,n=Q.analyticpack_lowerSlice(this.__wbg_ptr,s,a,r);if(n[2])throw In(n[1]);return Gs.__wrap(n[0])}constructor(e){let r=X1(e,Q.__wbindgen_malloc),s=Vs,a=Q.analyticpack_new(r,s);if(a[2])throw In(a[1]);return this.__wbg_ptr=a[0],uh.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let r=Q.analyticpack_operationNetIndices(this.__wbg_ptr,e);var s=St(r[0],r[1]).slice();return Q.__wbindgen_free(r[0],r[1]*4,4),s}};Symbol.dispose&&(Hr.prototype[Symbol.dispose]=Hr.prototype.free);var zs=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,fh.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,fh.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_barrelrecords_free(e,0)}floats(){let e=Q.barrelrecords_floats(this.__wbg_ptr);var r=Rn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}skipped(){return Q.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Q.barrelrecords_words(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}};Symbol.dispose&&(zs.prototype[Symbol.dispose]=zs.prototype.free);var Gs=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,hh.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,hh.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Q.loweredslicerecords_batches(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}contourEdgeOperations(){let e=Q.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}contourEdges(){let e=Q.loweredslicerecords_contourEdges(this.__wbg_ptr);var r=Rn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}covers(){let e=Q.loweredslicerecords_covers(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}cutIndices(){let e=Q.loweredslicerecords_cutIndices(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}edgeCuts(){let e=Q.loweredslicerecords_edgeCuts(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}fanVertices(){let e=Q.loweredslicerecords_fanVertices(this.__wbg_ptr);var r=Rn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}outlineEdges(){let e=Q.loweredslicerecords_outlineEdges(this.__wbg_ptr);var r=Rn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}outlineShapes(){let e=Q.loweredslicerecords_outlineShapes(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}shapeCuts(){let e=Q.loweredslicerecords_shapeCuts(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}shapes(){let e=Q.loweredslicerecords_shapes(this.__wbg_ptr);var r=St(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),r}statsJson(){let e,r;try{let s=Q.loweredslicerecords_statsJson(this.__wbg_ptr);return e=s[0],r=s[1],Ks(s[0],s[1])}finally{Q.__wbindgen_free(e,r,1)}}subtractShapes(){return Q.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(Gs.prototype[Symbol.dispose]=Gs.prototype.free);function H1(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,r){throw new Error(Ks(e,r))},__wbindgen_cast_0000000000000001:function(e,r){return Ks(e,r)},__wbindgen_init_externref_table:function(){let e=Q.__wbindgen_externrefs,r=e.grow(4);e.set(0,void 0),e.set(r+0,void 0),e.set(r+1,null),e.set(r+2,!0),e.set(r+3,!1)}}}}var uh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_analyticpack_free(t,1)),fh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_barrelrecords_free(t,1)),hh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_loweredslicerecords_free(t,1));function Rn(t,e){return t=t>>>0,q1().subarray(t/4,t/4+e)}function St(t,e){return t=t>>>0,W1().subarray(t/4,t/4+e)}var Fs=null;function q1(){return(Fs===null||Fs.byteLength===0)&&(Fs=new Float32Array(Q.memory.buffer)),Fs}function Ks(t,e){return J1(t>>>0,e)}var Ls=null;function W1(){return(Ls===null||Ls.byteLength===0)&&(Ls=new Uint32Array(Q.memory.buffer)),Ls}var js=null;function Ds(){return(js===null||js.byteLength===0)&&(js=new Uint8Array(Q.memory.buffer)),js}function X1(t,e){let r=e(t.length*1,1)>>>0;return Ds().set(t,r/1),Vs=t.length,r}function $1(t,e,r){if(r===void 0){let o=Us.encode(t),c=e(o.length,1)>>>0;return Ds().subarray(c,c+o.length).set(o),Vs=o.length,c}let s=t.length,a=e(s,1)>>>0,n=Ds(),i=0;for(;i<s;i++){let o=t.charCodeAt(i);if(o>127)break;n[a+i]=o}if(i!==s){i!==0&&(t=t.slice(i)),a=r(a,s,s=i+t.length*3,1)>>>0;let o=Ds().subarray(a+i,a+s),c=Us.encodeInto(t,o);i+=c.written,a=r(a,s,i,1)>>>0}return Vs=i,a}function In(t){let e=Q.__wbindgen_externrefs.get(t);return Q.__externref_table_dealloc(t),e}var Nn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});Nn.decode();var Y1=2146435072,cc=0;function J1(t,e){return cc+=e,cc>=Y1&&(Nn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),Nn.decode(),cc=e),Nn.decode(Ds().subarray(t,t+e))}var Us=new TextEncoder;"encodeInto"in Us||(Us.encodeInto=function(t,e){let r=Us.encode(t);return e.set(r),{read:t.length,written:r.length}});var Vs=0,Q1,Z1,Q;function ek(t,e){return Z1=t,Q=t.exports,Q1=e,Fs=null,Ls=null,js=null,Q.__wbindgen_start(),Q}async function tk(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(a){if(r(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",a);else throw a}let s=await t.arrayBuffer();return await WebAssembly.instantiate(s,e)}else{let s=await WebAssembly.instantiate(t,e);return s instanceof WebAssembly.Instance?{instance:s,module:t}:s}function r(s){switch(s){case"basic":case"cors":case"default":return!0}return!1}}async function ph(t){if(Q!==void 0)return Q;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=H1();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:r,module:s}=await tk(await t,e);return ek(r,s)}var bh={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var gh="prism-kicad-analytic.wasm",sk=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),Ar=1e3,lc=null;function qr(){return String(bh.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function wh(){let t=qr();try{return new URL(`${gh}?v=${t}`,import.meta.url)}catch{return`/${gh}?v=${t}`}}function ak(t=wh()){return lc??=ph({module_or_path:t}).catch(e=>{throw lc=null,e}),lc}function nk(t,e,r=Ar){let s=t.lowerSlice(e,r);try{return{shapes:new Uint32Array(s.shapes()),subtractShapes:s.subtractShapes(),fanVertices:new Float32Array(s.fanVertices()),covers:new Uint32Array(s.covers()),batches:new Uint32Array(s.batches()),contourEdges:new Float32Array(s.contourEdges()),contourEdgeOperations:new Uint32Array(s.contourEdgeOperations()),shapeCuts:new Uint32Array(s.shapeCuts()),edgeCuts:new Uint32Array(s.edgeCuts()),cutIndices:new Uint32Array(s.cutIndices()),outlineEdges:new Float32Array(s.outlineEdges()),outlineShapes:new Uint32Array(s.outlineShapes()),stats:JSON.parse(s.statsJson())}}finally{s.free()}}function qs(){return String(wh())}function ik(t,e){let r=new Set;if(!e)return[];for(let s of e)try{let a=t.bindingJson(s);if(!a||!a.includes('"pad_number"')&&!a.includes("\\u"))continue;let n=JSON.parse(a);n?.refdes&&n.pad_number!==void 0&&n.pad_number!==""&&r.add(String(n.refdes))}catch{}return[...r]}async function Ws(t,{wasm:e}={}){await ak(e);let r=new Hr(t instanceof Uint8Array?t:new Uint8Array(t)),s=JSON.parse(r.headerJson());if(!sk.includes(s.schema))throw new Error(`unsupported materialization schema ${s.schema}`);return{header:s,lowerSlice(a,n=Ar){return nk(r,a,n)},barrels(){let a=r.barrelRecords();try{return{floats:new Float32Array(a.floats()),words:new Uint32Array(a.words()),skipped:a.skipped()}}finally{a.free()}},binding(a){return JSON.parse(r.bindingJson(a))},netParts(a){return ik(r,a)},netIndices(){return new Uint32Array(r.operationNetIndices(Wr(s)))},free(){r.free()}}}function Wr(t){return(t.chunks||[]).reduce((e,r)=>e+Number(r.operation_count||0),0)}function ok(t,e){let r=null;for(let s of t.chunks||[]){if(s.slice_key!==e)continue;let a=s.bounds,n=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(i=>i/1e6);r=r?[Math.min(r[0],n[0]),Math.min(r[1],n[1]),Math.max(r[2],n[2]),Math.max(r[3],n[3])]:n}return r}var ck={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},xh=1e-6,kh=2e-6,mh=1e-7,yh={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function lk(t){let e=String(t||"").trim(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(r?[0,2,4].map(a=>parseInt(r[1].slice(a,a+2),16)):yh[e.toLowerCase()]||yh["fr4 natural"]).map(a=>a/255),1]}function Sh(t,e,r=0){let s=new Map((e||[]).map(u=>[String(u.name),u])),a=[...t.stack?.slices||[]].sort((u,g)=>u.order-g.order),n=a.filter(u=>u.role==="conductor"),i=u=>Number(s.get(String(u?.kicad_layer||""))?.id||0),o=i(n[0]),c=i(n[n.length-1]),l=[],d=[];for(let u of a){let g=ck[u.role],p=s.get(String(u.kicad_layer||"")),y=ok(t,u.key);if(!g||!p||!y){g&&d.push(u.key);continue}let v=Number(p.z_mm||0)/1e3+r,w=(Number(p.thickness_mm)||Number(u.thickness_nm||0)/1e6)/2e3,x=u.side==="back"||g!=="dielectric"&&g!=="copper"&&v<r,A={key:u.key,role:g,layerId:Number(p.id),side:u.side||null,bounds:y};if(g==="dielectric"){A.color=lk(p.color);let E=[...n].reverse().find(N=>N.order<u.order),_=n.find(N=>N.order>u.order),R=[i(E)||i(_),i(_)||i(E)],T={zTop:v+w,zBottom:v-w};l.push({...A,...T,face:"top",z:v+w-mh,faceDown:!1,outer:!1,offsetLayers:R}),l.push({...A,...T,face:"bottom",z:v-w+mh,faceDown:!0,outer:!1,offsetLayers:R})}else if(g==="copper"){let E=n.indexOf(u),_=E===n.length-1&&n.length>1,R=E===0||_,T={...A,bottom:_,outer:R,zTop:v+w,zBottom:v-w,offsetLayers:[Number(p.id),Number(p.id)]};l.push({...T,face:"top",z:v+w,faceDown:!1,mark:R&&!_,walls:!_}),l.push({...T,face:"bottom",z:v-w,faceDown:!0,mark:_,walls:_})}else{let E=g==="silk"?kh:g==="paste"?xh:0,_=x?c:o;l.push({...A,z:x?v-w-E:v+w+E,faceDown:x,outer:!1,thickness:w*2,offsetLayers:[_,_]})}}dk(l);let f=l.filter(u=>u.role==="dielectric"),b=f.filter(u=>!u.faceDown).sort((u,g)=>g.z-u.z)[0],m=f.filter(u=>u.faceDown).sort((u,g)=>u.z-g.z)[0];for(let u of f)u.skin=u===b||u===m;let h={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((u,g)=>h[u.role]-h[g.role]),{planned:l,unmatched:d}}function dk(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let r=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!r)continue;let s=e.faceDown?-1:1,a=e.faceDown?r.zTop:r.zBottom,n=e.faceDown?r.zBottom:r.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=a+s*o):e.role==="silk"?e.zLow=a+s*(o+kh):e.z=n+s*xh}}function fc(t,e){let r=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let s=0;s<Math.min(e,t.length);s+=1)r[s]=Number(t[s]);else for(let[s,a]of Object.entries(t||{})){let n=Number(s);Number.isInteger(n)&&n>=0&&n<e&&(r[n]=Number(a))}return r}function Xr(t){let e=1/0,r=-1/0;for(let s of t)Number.isFinite(s)&&(e=Math.min(e,s),r=Math.max(r,s));return Number.isFinite(e)?[e,r]:[0,1]}function Cn(t){let e=new Map,r=1e3;for(let s of t.slices||[]){if(!(s.nx>0&&s.ny>0)||s.values.length!==s.nx*s.ny)throw new Error(`grid field slice ${s.slice_key} has ${s.values.length} values for ${s.nx} x ${s.ny} cells`);e.set(s.slice_key,{originMm:[(t.origin_x_m+s.ix0*t.dx_m)*r,(t.origin_y_m+s.iy0*t.dy_m)*r],pitchMm:[t.dx_m*r,t.dy_m*r],width:s.nx,height:s.ny,values:s.values})}return e}function Mh(t){let e=new Map;for(let s of t||[])e.has(s.slice_key)||e.set(s.slice_key,[]),e.get(s.slice_key).push(s);let r=new Map;for(let[s,a]of e){let n=Number(a[0].pitch_nm);if(!(n>0)||a.some(b=>Number(b.pitch_nm)!==n))throw new Error(`field tiles of ${s} must share one positive pitch`);let i=Math.min(...a.map(b=>b.origin_nm[0])),o=Math.min(...a.map(b=>b.origin_nm[1])),c=(b,m)=>{let h=(b-m)/n;if(!Number.isInteger(h))throw new Error(`field tile of ${s} is off its pitch grid`);return h},l=Math.max(...a.map(b=>c(b.origin_nm[0],i)+b.width)),d=Math.max(...a.map(b=>c(b.origin_nm[1],o)+b.height)),f=new Float32Array(l*d).fill(Number.NaN);for(let b of a){let m=c(b.origin_nm[0],i),h=c(b.origin_nm[1],o);for(let u=0;u<b.height;u+=1)f.set(b.values.subarray?b.values.subarray(u*b.width,(u+1)*b.width):b.values.slice(u*b.width,(u+1)*b.width),(h+u)*l+m)}r.set(s,{originMm:[i/1e6,o/1e6],pitchMm:n/1e6,width:l,height:d,values:f})}return r}var Hs=8,hr=8,vh=4294967295,Bn=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024,via:ur}),dc=16;function uk(t,e,r){let s=null;for(let a=0;t&&a+3<t.length;a+=4){let n=[t[a],t[a+1]],i=[t[a+2],t[a+3]],o=[i[0]-n[0],i[1]-n[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-n[0])*o[0]+(e[1]-n[1])*o[1])/c)),d=Math.hypot(e[0]-n[0]-l*o[0],e[1]-n[1]-l*o[1]);if(d>r||s&&d>=s.distance)continue;let f=Math.sqrt(c),b=[o[1]/f,o[0]/f];s={distance:d,normal:b,offset:(b[0]*n[0]-b[1]*n[1])/1e3}}return s&&{normal:s.normal,offset:s.offset}}function Eh(t,e,r,s=null){let a=(t.stack?.slices||[]).filter(h=>h.role==="conductor").sort((h,u)=>h.order-u.order),n=new Map((r||[]).filter(h=>h.role===void 0||h.role==="copper").map(h=>[h.key,h])),i=h=>{let u=n.get(h.key);if(!u)return null;if(u.zTop!==void 0)return{top:u.zTop,bottom:u.zBottom,layerId:u.layerId};let g=Number(h.thickness_nm||0)/1e9;return u.bottom?{top:u.z+g,bottom:u.z,layerId:u.layerId}:{top:u.z,bottom:u.z-g,layerId:u.layerId}},o=Math.floor(e.floats.length/Hs),c=new ArrayBuffer(o*dc*4),l=new Float32Array(c),d=new Uint32Array(c),f=0,b=e.skipped||0;for(let h=0;h<o;h+=1){let u=e.floats.subarray(h*Hs,(h+1)*Hs),g=e.words.subarray(h*hr,(h+1)*hr),[p,y]=[Math.min(g[1],g[2]),Math.max(g[1],g[2])],v=a.filter(R=>R.order>=p&&R.order<=y&&(g[3]===vh||R.order>g[3])&&(g[4]===vh||R.order<g[4])),w=v.length?i(v[0]):null,x=v.length?i(v[v.length-1]):null;if(!w||!x){b+=1;continue}let A=f*dc;l.set([u[0]/1e3,-u[1]/1e3,u[2]/1e3,-u[3],u[4]/1e3,u[5]/1e3,w.top,x.bottom],A);let E=a.indexOf(v[0])|a.indexOf(v[v.length-1])<<5;d.set([g[0],w.layerId,x.layerId,g[5]|E<<kr],A+8);let _=g[5]&Bn.castellated?uk(s,[u[0],u[1]],u[4]+u[2]):null;l.set(_?[_.normal[0],_.normal[1],_.offset,0]:[0,0,1,0],A+12),f+=1}let m=a.map(h=>n.get(h.key)?.layerId??null);return{data:c.slice(0,f*dc*4),count:f,skipped:b,layers:m}}var uc=12,fk=0,hk=1;function Ah(t,e,r,s=0){let a=(r||[]).filter(m=>m.role==="soldermask").map(m=>Number(m.z_mm)/1e3+s+Math.sign(Number(m.z_mm))*Number(m.thickness_mm||0)/2e3),n=a.length?Math.max(...a):null,i=a.length?Math.min(...a):null,o=t.filter(m=>m.role==="dielectric"&&m.face==="top"&&e.get(m.key)?.contourEdges?.length),c=[],l=(m,h,u,g,p,y)=>{let v=e.get(m.key).contourEdges;for(let w=0;w+3<v.length;w+=4)c.push([v[w],v[w+1],v[w+2],v[w+3],h,u,g,p,y])};for(let m of o)l(m,m.zTop,m.zBottom,m.offsetLayers[0],m.offsetLayers[1],fk);for(let m of t.filter(h=>h.role==="copper"&&h.face==="top")){let h=w=>Math.min(Math.abs(w.zBottom-m.zTop),Math.abs(w.zTop-m.zBottom)),u=[...o].sort((w,x)=>h(w)-h(x))[0];if(!u)continue;let g=m.outer&&!m.bottom,p=m.outer&&m.bottom,y=g&&n!=null?Math.max(n,m.zTop):m.zTop,v=p&&i!=null?Math.min(i,m.zBottom):m.zBottom;l(u,y,v,m.layerId,m.layerId,hk)}let d=new ArrayBuffer(c.length*uc*4),f=new Float32Array(d),b=new Uint32Array(d);return c.forEach(([m,h,u,g,p,y,v,w,x],A)=>{f.set([m/1e3,-h/1e3,u/1e3,-g/1e3,p,y,0,0],A*uc),b.set([v,w,x,0],A*uc+8)}),{data:d,count:c.length}}function _h(t,e){let r=new Map;for(let o of e||[])for(let c of o?.aliases||[])r.has(String(c))||r.set(String(c),Number(o.id));for(let o of e||[])o?.name&&r.set(String(o.name),Number(o.id));let s=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(s.length+1);s.forEach((d,f)=>{o[f+1]=r.get(d.name??d.key)||r.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let a=new Map(s.map(o=>[o.key,o.name])),n=Wr(t.header),i=new Uint32Array(n);for(let o=0;o<n;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=r.get(a.get(c)??c)||0)}return i}var pk=Sr/4;function bk(t,e){let r=Array.isArray(t?.layerIds)?t.layerIds:[];if(r.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(r=[t.startLayerId,t.endLayerId]),r.length<2&&t?.layerMask!=null)try{let s=BigInt(String(t.layerMask));r=e.filter((a,n)=>(s&1n<<BigInt(n))!==0n).map(a=>a.id)}catch{r=[]}return r}function gk(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let r=String(t?.sourceUid||"");return r?`source:${r}`:""}function mk(t,e){let r=(t?.stack?.slices||[]).filter(i=>i.role==="conductor").sort((i,o)=>i.order-o.order),s=new Map,a=new Map;for(let i of e||[])i?.sliceKey&&s.set(String(i.sliceKey),Number(i.id)),i?.name&&a.set(String(i.name),Number(i.id));let n=r.map((i,o)=>{if(i.key&&s.has(String(i.key)))return s.get(String(i.key));let c=String(i.kicad_layer||i.key||"");if(c&&a.has(c))return a.get(c);let l=e?.[o];return l!=null?Number(l.id):null});return{conductors:r,layerIds:n}}function Th(t,e){if(!t||!Array.isArray(e)||e.length<2)return[];let r=t.viaOperationIds instanceof Set?t.viaOperationIds:null,s=t.barrelWords,a=[];if(s&&s.length>=hr){let c=t.pack?.header||t.header||null,{conductors:l,layerIds:d}=mk(c,e);for(let f=0;f+hr<=s.length;f+=hr){let b=s[f],m=s[f+5];if((m&Bn.unplated)!==0||(r?!r.has(b):(m&ur)===0))continue;let h=Math.min(s[f+1],s[f+2]),u=Math.max(s[f+1],s[f+2]),g=[];if(l.length)for(let p=0;p<l.length;p+=1)l[p].order>=h&&l[p].order<=u&&d[p]!=null&&g.push(d[p]);else for(let p=h;p<=u&&p<e.length;p+=1)p>=0&&e[p]?.id!=null&&g.push(Number(e[p].id));g.length<2||a.push({objectFeatureId:bs+b,kind:"via",startLayerId:g[0],endLayerId:g[g.length-1],layerIds:g})}return a}let n=t.analytic?.barrels||t.barrels;if(!n?.data||!n.count)return[];let i=new Uint32Array(n.data),o=Array.isArray(n.layers)&&n.layers.length?n.layers:e.map(c=>Number(c.id));for(let c=0;c<n.count;c+=1){let l=c*pk;if(l+12>i.length)break;let d=i[l+8],f=i[l+9],b=i[l+10],m=i[l+11];if((m&Bn.unplated)!==0||(r?!r.has(d):(m&ur)===0))continue;let h=m>>>kr&31,u=m>>>kr+5&31,g=Math.min(h,u),p=Math.max(h,u),y=[];for(let w=g;w<=p&&w<o.length;w+=1)o[w]!=null&&y.push(Number(o[w]));let v=y.length>=2?y:[f,b];v.length<2||a.push({objectFeatureId:bs+d,kind:"via",startLayerId:v[0],endLayerId:v[v.length-1],layerIds:v})}return a}function Ih(t,e){let r=new Map(t.map((o,c)=>[Number(o.id),c])),s=new Map(t.map(o=>[Number(o.id),o])),a=new Map,n=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=[...new Set(bk(o,t).map(Number))].filter(v=>r.has(v)).sort((v,w)=>r.get(v)-r.get(w));if(c.length<2)continue;let l=gk(o);if(l){if(n.has(l))continue;n.add(l)}let d=c[0],f=c[c.length-1],b=r.get(d),m=r.get(f),h=b===0,u=m===t.length-1,g=h&&u?"thru":h||u?"blind":"buried";i[g]+=1;let p=`${d}:${f}:${g}`,y=a.get(p);if(y){y.count+=1;continue}a.set(p,{startId:d,endId:f,startName:s.get(d)?.name||String(d),endName:s.get(f)?.name||String(f),startIndex:b,endIndex:m,type:g,count:1})}return{counts:i,spans:[...a.values()]}}var Xs="http://www.w3.org/2000/svg";var yk=new Set(["script","foreignobject","iframe","object","embed"]),vk=new Set(["href","xlink:href"]),wk=1,xk=18,kk=8,Fn=class t{static create(e,r,s,a,n={}){return new t(e,r,s,a,n)}constructor(e,r,s,a,n){this.host=e,this.manifestUrl=r,this.manifest=s,this.featuresByPage=a||{},this.callbacks=n,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=wk,this.maxCachedSvgPages=xk,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=Bh(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=Bh(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let r=performance.now(),s=await Promise.allSettled((e||[]).slice(0,kk).map(a=>this.loadSvgTemplate(a)));this.lastStats.preloadedPages=s.filter(a=>a.status==="fulfilled"&&a.value).length,this.lastStats.preloadMs=performance.now()-r,this.updateCacheStats()}syncWorldPages(e,r,s={}){if(!r)return;this.installWorldHandlers(r);let a=(e||[]).slice(0,s.maxMountedPages||this.maxMountedWorldPages),n=new Set(a.map(i=>i.id));for(let[i,o]of this.mountedPages)n.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of a){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,r);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&n.has(i.id)?this.positionWorldEntry(l,r):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(n),this.host.hidden=a.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(s.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let r=performance.now(),s=this.hasCachedSvg(e),a=await this.loadImportedSvg(e);if(!a)return null;let n=document.createElement("div");n.className="svg-dom-page svg-dom-world-page",n.dataset.pageId=e.id,n.append(a),this.host.append(n);let i=Nh(a),o=Ch(a),c=Rh(a,e,this.featuresByPage[e.id]||[]),l={page:e,container:n,svg:a,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-r,lastUsed:++this.serial,warm:s};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,f)=>d+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,f)=>d+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let r=await this.loadSvgTemplate(e);return r?r.cloneNode(!0):null}async loadSvgTemplate(e){let r=this.svgUrlForPage(e),s=this.svgCache.get(r);if(s?.template)return s.lastUsed=++this.serial,s.template;if(s?.promise)return s.promise;let a=performance.now(),n=(async()=>{let i=await fetch(r,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;Sk(l,r,e.id);let f=document.importNode(d,!0);f.classList.add("svg-dom-page-svg"),Ik(f);let b=this.svgCache.get(r)||{};return Object.assign(b,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-a,lastUsed:++this.serial}),this.svgCache.set(r,b),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(r,{promise:n,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),n}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,r){let{page:s,container:a}=e,[n,i]=r.worldToScreen(s.worldX,s.worldY),[o,c]=r.worldToScreen(s.worldX+s.widthMm,s.worldY+s.heightMm),l=Math.max(1,o-n),d=Math.max(1,c-i);a.style.transform=`translate3d(${n}px, ${i}px, 0)`,a.style.width=`${l}px`,a.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let r=this.host;r.oncontextmenu=s=>s.preventDefault(),r.onpointerdown=s=>{let a=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),i=s.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(s);this.worldDrag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!a&&(s.button===0||s.button===1||s.shiftKey),allowTextSelection:a},a||r.setPointerCapture(s.pointerId)},r.onpointermove=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let a=s.clientX-this.worldDrag.lastX,n=s.clientY-this.worldDrag.lastY;this.worldDrag.lastX=s.clientX,this.worldDrag.lastY=s.clientY,Math.hypot(s.clientX-this.worldDrag.startX,s.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(a,n)},r.onpointerup=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let a=this.worldDrag;if(this.worldDrag=null,a.allowTextSelection||r.releasePointerCapture(s.pointerId),a.button!==0||a.moved)return;let n=s.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,s);else{let i=this.featureAtEvent(s);i?this.selectFeature(i.entry,i.feature,s):this.callbacks.onBlank?.()}},r.ondblclick=s=>{let a=s.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(s),i=n?.entry||this.entryForPoint(s.clientX,s.clientY),o=a?this.selectionFromElement(a):n?this.selectionFromFeature(n.entry,n.feature):this.selected;Oh(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!n&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},r.onwheel=s=>{s.preventDefault(),Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65?e.pan(-s.deltaX,-s.deltaY):e.zoom(s.deltaY,s.clientX,s.clientY)}}async focusPage(e,r={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return r.frame!==!1&&this.fitPage(),!0;let s=performance.now(),a=await this.loadImportedSvg(e);if(!a)return!1;let n=document.createElement("div");return n.className="svg-dom-page",n.append(a),this.host.replaceChildren(n),this.host.hidden=!1,this.container=n,this.svg=a,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=Nh(a),this.selectionOverlay=Ch(a),this.index=Rh(a,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:a.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-s,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=r=>r.preventDefault(),e.onpointerdown=r=>{if(!this.active)return;let s=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),a=r.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(r);this.drag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!s&&(r.button===0||r.button===1||r.shiftKey),featureElement:a,allowTextSelection:s},s||e.setPointerCapture(r.pointerId)},e.onpointermove=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=r.clientX-this.drag.lastX,a=r.clientY-this.drag.lastY;this.drag.lastX=r.clientX,this.drag.lastY=r.clientY,Math.hypot(r.clientX-this.drag.startX,r.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=s,this.view.ty+=a,this.applyTransform())},e.onpointerup=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=this.drag;if(this.drag=null,s.allowTextSelection||e.releasePointerCapture(r.pointerId),s.button!==0||s.moved)return;let a=r.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,r);else{let n=this.featureAtEvent(r);n?this.selectFeature(n.entry,n.feature,r):this.callbacks.onBlank?.()}},e.ondblclick=r=>{let s=r.target.closest?.("[data-feature-key]"),a=s?null:this.featureAtEvent(r),n=s?this.selectionFromElement(s):a?this.selectionFromFeature(a.entry,a.feature):this.selected;Oh(n)?this.callbacks.onOpenPage?.(n):n?.netUid?this.callbacks.onHighlightNet?.(n.netUid,n):!a&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=r=>{if(r.preventDefault(),!this.active)return;if(Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65){this.view.tx-=r.deltaX,this.view.ty-=r.deltaY,this.applyTransform();return}let s=this.host.getBoundingClientRect(),a=r.clientX-s.left,n=r.clientY-s.top,i=this.screenToSvg(a,n),o=Math.exp(-r.deltaY*.0016);this.view.scale=On(this.view.scale*o,.02,80),this.view.tx=a-i[0]*this.view.scale,this.view.ty=n-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,r){let s=performance.now(),a=this.selectionFromElement(e);if(this.setSelection(a),r){let n=this.host.getBoundingClientRect();a.anchor={x:r.clientX-n.left,y:r.clientY-n.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-s}selectFeature(e,r,s){let a=performance.now(),n=this.selectionFromFeature(e,r);if(this.setSelection(n),s){let i=this.host.getBoundingClientRect();n.anchor={x:s.clientX-i.left,y:s.clientY-i.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-a}selectionFromElement(e){let r=e.dataset.featureKey||"",s=this.entryForElement(e),a=s.index.featureByKey.get(r)||{};return this.selectionFromFeature(s,a,e)}selectionFromFeature(e,r,s=null){let a=r?.stableKey||s?.dataset?.featureKey||"",n=e?.page||this.activePage,i=r?.kind||s?.dataset?.role||s?.dataset?.primitive||"feature",o=r?.netUid||s?.dataset?.netUid||"",c=r?.netName||s?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",sheetName:r?.sheet_name||r?.sheetName||s?.dataset?.sheetName||r?.objectId||"",sheetFile:r?.sheet_file||r?.sheetFile||s?.dataset?.sheetFile||"",feature:r}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||s?.dataset?.pin?{kind:"pin",featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",pinNumber:r?.pinNumber||s?.dataset?.pin||"",pinName:r?.pinName||"",netUid:o,netName:c,feature:r}:i==="symbol_body"||i==="symbol_instance"||i==="component"||s?.dataset?.ref?{kind:"component",featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",netUid:o,netName:c,feature:r}:{kind:o?"feature":i,featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:r}}setSelection(e){this.selected=e||null;for(let s of this.host.querySelectorAll(".prism-svg-selected"))s.classList.remove("prism-svg-selected");for(let s of this.host.querySelectorAll("[data-prism-overlay='selection']"))s.replaceChildren();let r=e?.featureKey||"";if(r){for(let s of this.entries()){for(let a of s.index.featureToElements.get(r)||[])a.classList.add("prism-svg-selected");this.drawSelectionOverlay(s,e)}for(let s of this.index.featureToElements.get(r)||[])s.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let r=performance.now();for(let s of this.entries())this.updateEntryHighlight(s);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-r;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-r}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let r=Pn(e.svg,e.page),s=document.createElementNS(Xs,"rect");s.setAttribute("x",String(r[0])),s.setAttribute("y",String(r[1])),s.setAttribute("width",String(r[2])),s.setAttribute("height",String(r[3])),s.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(s);let n=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of n){let o=Rk(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let s=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(s)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let r=this.entryForPoint(e.clientX,e.clientY);if(!r)return null;let s=this.clientToSvg(r,e.clientX,e.clientY);if(!s)return null;let a=Math.max(.18,5*Ck(r)),i=r.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&Lh(o)).filter(o=>s[0]>=(o.domBoundsMm||o.boundsMm)[0]-a&&s[0]<=(o.domBoundsMm||o.boundsMm)[2]+a&&s[1]>=(o.domBoundsMm||o.boundsMm)[1]-a&&s[1]<=(o.domBoundsMm||o.boundsMm)[3]+a).map(o=>({feature:o,priority:Ok(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:r,feature:i,point:s}:null}entryForPoint(e,r){for(let s of[...this.entries()].reverse()){let a=s.container.getBoundingClientRect();if(e>=a.left&&e<=a.right&&r>=a.top&&r<=a.bottom)return s}if(this.container){let s=this.container.getBoundingClientRect();if(e>=s.left&&e<=s.right&&r>=s.top&&r<=s.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,r,s){if(!e?.container||!e?.svg||!e?.page)return null;let a=e.container.getBoundingClientRect();if(!a.width||!a.height)return null;let n=Pn(e.svg,e.page);return[n[0]+(r-a.left)/a.width*n[2],n[1]+(s-a.top)/a.height*n[3]]}drawSelectionOverlay(e,r){if(!e?.selectionOverlay||!r?.featureKey)return;let s=e.index.featureByKey.get(r.featureKey),a=s?.domBoundsMm||s?.boundsMm;if(!a)return;let[n,i,o,c]=a,l=document.createElementNS(Xs,"rect");l.setAttribute("x",String(n)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-n))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=Pn(this.svg,this.activePage),r=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,s=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,a=this.host.getBoundingClientRect(),n=Math.min(a.width/r,a.height/s)*.92;this.view.scale=On(n,.02,80),this.view.tx=(a.width-r*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(a.height-s*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let r=this.index.featureToElements.get(e.featureKey)||[],s=Fh(r);if(!s)return;let a=this.host.getBoundingClientRect(),n=Math.max(1,s[2]-s[0]),i=Math.max(1,s[3]-s[1]),o=Math.min(a.width/n,a.height/i)*.36;this.view.scale=On(o,.04,80),this.view.tx=a.width/2-(s[0]+s[2])/2*this.view.scale,this.view.ty=a.height/2-(s[1]+s[3])/2*this.view.scale,this.applyTransform()}pan(e,r){this.active&&(this.view.tx+=e,this.view.ty+=r,this.applyTransform())}zoom(e,r,s){if(!this.active)return;let a=this.host.getBoundingClientRect(),n=(r??a.left+a.width/2)-a.left,i=(s??a.top+a.height/2)-a.top,o=this.screenToSvg(n,i),c=Math.exp(-e*.0016);this.view.scale=On(this.view.scale*c,.02,80),this.view.tx=n-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,r){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(r-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let r=[...this.mountedPages.entries()].filter(([s])=>!e.has(s)).sort((s,a)=>(s[1].lastUsed||0)-(a[1].lastUsed||0));for(let[s,a]of r){if(this.mountedPages.size<=this.maxMountedWorldPages)break;a.container.remove(),this.mountedPages.delete(s)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,a])=>a?.template);if(e.length<=this.maxCachedSvgPages)return;let r=new Set([...this.mountedPages.values()].map(a=>this.svgUrlForPage(a.page)));this.activePage&&r.add(this.svgUrlForPage(this.activePage));let s=e.filter(([a])=>!r.has(a)).sort((a,n)=>(a[1].lastUsed||0)-(n[1].lastUsed||0));for(let[a]of s){if([...this.svgCache.values()].filter(n=>n?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(a)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(s=>s?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((s,a)=>s+(a.byteLength||0),0);let r=performance?.memory;this.lastStats.heapMb=r?.usedJSHeapSize?r.usedJSHeapSize/1048576:null}};function Sk(t,e,r){for(let n of[...t.querySelectorAll("*")]){if(yk.has(n.localName.toLowerCase())){n.remove();continue}for(let i of[...n.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){n.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&jh(l)){if((c==="href"||c==="xlink:href")&&n.localName.toLowerCase()==="image"&&Fk(l))continue;n.removeAttribute(o);continue}c==="style"&&n.setAttribute(o,jk(l))}}let s=`prism-${hc(r)}-`,a=new Map;for(let n of t.querySelectorAll("[id]")){let i=n.getAttribute("id"),o=`${s}${hc(i)}`;a.set(i,o),n.setAttribute("id",o)}for(let n of t.querySelectorAll("*"))for(let i of[...n.attributes]){let o=i.name.toLowerCase(),c=i.value||"";vk.has(o)&&(c.startsWith("#")&&a.has(c.slice(1))?c=`#${a.get(c.slice(1))}`:Lk(c)&&(c=new URL(c,e).toString())),c=Dk(c,a),n.setAttribute(i.name,c)}}function Rh(t,e,r){let s=new Map,a=new Map,n=new Map,i=[];for(let d of r){let f=Ak(d,e);i.push(f),a.set(f.stableKey,f),n.set(Number(f.id||0),f);for(let b of _k(f))s.has(b)||s.set(b,[]),s.get(b).push(f)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=Mk(d,s,e);if(f&&!Lh(f)||!f&&!Pk(d))continue;let b=Tk(d,e),m=f?.stableKey||b,h=f?.netUid||"",u=f?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=m,d.dataset.sourceId=f?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=f?.kind||d.dataset.primitive||d.dataset.ref||"feature",f?.id&&(d.dataset.featureId=String(f.id)),h&&(d.dataset.netUid=h),u&&(d.dataset.netName=u),d.id||(d.id=`prism-feature-${hc(m)}`),Ph(o,m,d),l.set(m,f||{id:0,stableKey:m,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),h&&Ph(c,h,d)}for(let[d,f]of o){let b=l.get(d),m=Fh(f);b&&m&&(b.domBoundsMm=Nk(b.boundsMm,m))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:n,bySource:s,features:i}}function Mk(t,e,r){let a=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!a.length)return null;let n=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return a.map(i=>({feature:i,score:Ek(i,n,r)})).sort((i,o)=>o.score-i.score)[0].feature}function Ek(t,e,r){let s=0,a=String(t.kind||"").toLowerCase();return t.sheetInstancePath===r.sheetInstancePath&&(s+=20),t.netUid&&(s+=4),e&&a.includes(e)&&(s+=8),e==="symbol"&&a==="symbol_body"&&(s+=12),(e==="label"||e==="port")&&(a.includes("label")||a.includes("port"))&&(s+=12),e==="sheet"&&a==="sheet"&&(s+=12),a!=="record"&&(s+=2),a.includes("pin")&&(s+=2),s}function Ak(t,e){let r=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:r,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${r}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function _k(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function Tk(t,e){let r=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",s=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${r}|0|${s}|0`}function Ik(t){let e=document.createElementNS(Xs,"style");e.textContent=`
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
  `,t.prepend(e)}function Nh(t){let e=document.createElementNS(Xs,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function Ch(t){let e=document.createElementNS(Xs,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function Rk(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let r of[e,...Array.from(e.querySelectorAll?.("*")||[])])r instanceof SVGElement&&(r.removeAttribute("filter"),r.style.pointerEvents="none",r.style.stroke="#18ef52",r.style.fill="none",r.style.opacity="0.98",r.style.vectorEffect="non-scaling-stroke");return e}function Fh(t){let e=null;for(let r of t)if(r.getBBox)try{let s=r.getBBox(),a=[s.x,s.y,s.x+s.width,s.y+s.height];e=e?[Math.min(e[0],a[0]),Math.min(e[1],a[1]),Math.max(e[2],a[2]),Math.max(e[3],a[3])]:a}catch{}return e}function Nk(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function Pn(t,e){let r=t.getAttribute("viewBox");if(r){let s=r.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s.every(Number.isFinite))return s}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function Bh(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function Ck(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let r=Pn(t.svg,t.page);return Math.max(r[2]/e.width,r[3]/e.height)}function Bk(t){let e=String(t?.kind||"").toLowerCase(),r=String(t?.semanticRole||"").toLowerCase(),s=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||r.includes("page")||e.includes("background")||r.includes("background")||s.includes("background")||s.includes("sheet_header")||s.includes("sheet header")||s.includes("drawing-sheet")}function Ok(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function Lh(t){if(!t||Bk(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function Pk(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function Oh(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function Ph(t,e,r){t.has(e)||t.set(e,[]),t.get(e).push(r)}function jh(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function Fk(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function Lk(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function jk(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,r)=>{let s=r.trim().replace(/^['"]|['"]$/g,"");return jh(s)?"none":e})}function Dk(t,e){let r=String(t||"");return r=r.replace(/url\(#([^)]+)\)/g,(s,a)=>e.has(a)?`url(#${e.get(a)})`:s),r=r.replace(/^#(.+)$/,(s,a)=>e.has(a)?`#${e.get(a)}`:s),r}function hc(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function On(t,e,r){return Math.max(e,Math.min(r,t))}function zh(t,e,r,s){let{right:a,up:n,back:i}=t.basis(),o=Math.tan(t.fov/2),c=we(t.focus,fe(i,t.distance)),l=st(we(we(fe(i,-1),fe(a,e*o*s)),fe(n,r*o)));return{origin:c,direction:l}}function Gh(t,e,r){let s=Kh(Array.from(t,Number));if(!s)return null;let a=l=>{let d=[0,1,2,3].map(f=>s[f]*e+s[4+f]*r+s[8+f]*l+s[12+f]);return d.slice(0,3).map(f=>f/d[3])},n=a(1),o=a(0).map((l,d)=>l-n[d]),c=Math.hypot(...o);return c>0?{origin:n,direction:o.map(l=>l/c)}:null}function Kh(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(r)<1e-30?null:e.map(s=>s/r)}function Dh(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2]+t[12+r])}function Uh(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2])}function Uk(t,e,r){let s=-1/0,a=1/0;for(let n=0;n<3;n+=1){if(Math.abs(e[n])<1e-15){if(t[n]<r[n]||t[n]>r[n+3])return!1;continue}let i=(r[n]-t[n])/e[n],o=(r[n+3]-t[n])/e[n];s=Math.max(s,Math.min(i,o)),a=Math.min(a,Math.max(i,o))}return a>=Math.max(s,0)}function zk(t,e,r){let s=null;for(let a of t){if(a.bounds&&!Uk(e,r,a.bounds))continue;let n=a.position,i=a.indices,o=i?i.length:n.length/3;for(let c=0;c+2<o;c+=3){let l=(i?i[c]:c)*3,d=(i?i[c+1]:c+1)*3,f=(i?i[c+2]:c+2)*3,b=[n[d]-n[l],n[d+1]-n[l+1],n[d+2]-n[l+2]],m=[n[f]-n[l],n[f+1]-n[l+1],n[f+2]-n[l+2]],h=ot(r,m),u=We(b,h);if(Math.abs(u)<1e-18)continue;let g=[e[0]-n[l],e[1]-n[l+1],e[2]-n[l+2]],p=We(g,h)/u;if(p<0||p>1)continue;let y=ot(g,b),v=We(r,y)/u;if(v<0||p+v>1)continue;let w=We(m,y)/u;w>1e-12&&(!s||w<s.t)&&(s={t:w,normal:ot(b,m)})}}return s}function Vh(t,e){let r=null;for(let s of t){let a=Kh(s.matrix);if(!a)continue;let n=Dh(a,e.origin),i=Uh(a,e.direction),o=zk(s.primitives,n,i);if(!o)continue;let c=Dh(s.matrix,we(n,fe(i,o.t))),l=Math.hypot(...c.map((b,m)=>b-e.origin[m]));if(r&&l>=r.distance)continue;let d=[a[0],a[4],a[8],0,a[1],a[5],a[9],0,a[2],a[6],a[10],0,0,0,0,1],f=st(Uh(d,o.normal));We(f,e.direction)>0&&(f=fe(f,-1)),r={key:s.key,point:c,normal:f,distance:l}}return r?{key:r.key,point:r.point,normal:r.normal}:null}function qh(t,e,r=0){return[t/1e3,-e/1e3,r]}function Gk({rotation:t=0,mirror:e=!1,tilt:r=0}){let s=e?[-1,0,0]:[1,0,0],a=[0,1,0],n=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=s.map((h,u)=>i*h+o*a[u]),l=a.map((h,u)=>-o*s[u]+i*h),d=Math.cos(r),f=Math.sin(r),b=n.map((h,u)=>d*h-f*l[u]),m=l.map((h,u)=>f*n[u]+d*h);return{right:c,up:m,back:b}}function bc(t,e,r,s,a=0){let{up:n,back:i}=Gk(t),o=qh(t.center[0],t.center[1],a),c=s*3,l=o.map((b,m)=>b+i[m]*c),d=1/(t.zoom*1e3),f=Ba(e*d,r*d,-s*40,s*40);return Dt(f,Ca(l,o,n))}function Kk(t,e,r,s){let[a,n,i]=s,o=t[0]*a+t[4]*n+t[8]*i+t[12],c=t[1]*a+t[5]*n+t[9]*i+t[13],l=t[3]*a+t[7]*n+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*r]:null}function $s(t){let e=t[0]*1e3,r=t[3]*1e3,s=-t[4]*1e3,a=-t[1]*1e3;return{box:{x:e,y:s,w:r-e,h:a-s},bottom:t[2]+t[5]<0}}function gc(t,e){return t?e?t[2]:t[5]:0}function Wh(t,e,r,s,a){let n=Ut(t),i=bc(e,r,s,n,e.focusZ??0);return Kk(i,r,s,qh(a[0],a[1],e.focusZ??0))}var Vk=([t,e,r,s])=>({x:Math.min(t,r),y:Math.min(e,s),w:Math.abs(r-t),h:Math.abs(s-e)}),pc=t=>[t.x+t.w/2,t.y+t.h/2],Hh=new WeakMap;function Hk(t,e){let r=Hh.get(t);if(r)return r;let s=new Map,a=new Map;for(let c of t.features.values()){if(c.sourceUid&&s.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;a.has(d)||a.set(d,[]),a.get(d).push(c)}let n=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&n.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:s,padsByFootprintPin:a,bodies:n,objects:i};return Hh.set(t,o),o}function Xh({scene:t,topology:e},r,s){let a=String(r),n=t.componentFeatures.get(a);if(!n)return null;let i=Hk(t,e),o=t.features.get(Number(n.featureId)),c=i.bodies.get(a),l=o?.bounds?$s(o.bounds).box:c?Vk(c.bbox_mm.map(Number)):null,d=o?.bounds?$s(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(s!=null&&s!==""){let m=(e?.terminals||[]).find(u=>u.designator===a&&String(u.pin)===String(s)),h=m?.pcb_pad_id?i.objects.get(m.pcb_pad_id):null;if(f=h?.source_ids?.[0]&&i.bySource.get(String(h.source_ids[0]))||null,!f){let u=i.padsByFootprintPin.get(`${n.footprint}\0${s}`)||[],g=l?pc(l):null,p=1/0;for(let y of u){let v=pc($s(y.bounds).box),w=g?Math.hypot(v[0]-g[0],v[1]-g[1]):0;w<p&&([p,f]=[w,y])}}}let b=f?.bounds?$s(f.bounds).box:null;return!l&&b&&(l=b,d=$s(f.bounds).bottom),l?{reference:a,pin:f?String(s):null,focus:l,anchor:pc(b||l),anchorBox:b,bottom:d,surfaceZ:gc(t.runtimeBounds,d)}:null}var Ln=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,r,s){this.#e.set(e,{matrix:r,at:s})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let r=[];for(let[s,a]of this.#e)e-a.at>this.ttlMs?this.#e.delete(s):r.push(a.matrix);return r}};var zn=1.5*1024*1024*1024;function mc(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:zn}function $h(t,e){if(e.netName||e.netUid){let r=e.netUid&&t.find(s=>s.uid===e.netUid)||e.netName&&vr(t,e.netName);return r?{kind:"net",id:Number(r.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Yh(t,e){if(!t||!e||t.occurrence!=null)return!1;let r=s=>String(s??"");return t.reference||e.reference?r(t.reference)===r(e.reference)&&r(t.pin)===r(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?r(t.netName)===r(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function Jh(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function Qh(t,e){return e&&!t?"enter":!e&&t?"leave":null}function qk(t){return(Array.isArray(t)?t:[]).map((e,r)=>{let s=io(e?.color??Dr[r%Dr.length]);return{key:String(e?.key??r),mark:s,color:`#${(s&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(a=>a&&typeof a.occurrence=="string"&&typeof a.net=="string")}})}function yc(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var Wk=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setShowVias","setRealisticColors","setBoardAppearance","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),jn=class{#e=null;constructor(e=yc()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let r=this.port;r?.takeEcho?.(this.shared.selection)||r&&r.quietly(()=>this.applySelection(r,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(mc(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,r,s=null){this.port?.setLayerVisible(e,r,s)}applyLayerPreset(e,r=null){this.port?.applyLayerPreset(e,r)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setShowVias(e){this.port?.setShowVias(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardAppearance(e){this.port?.setBoardAppearance(e)}setBoardLayerVisible(e,r,s){this.port?.setBoardLayerVisible(e,r,s)}setSeparation(e,r=null){this.port?.setSeparation(e,r)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,r){return Promise.resolve(this.port?.pickAt(e,r)??null)}projectComponent(e,r){return this.port?.projectComponent(e,r)??null}projectPoint(e,r){return this.port?.projectPoint(e,r)??null}},Xk=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),Dn=class extends jn{#e=[];#s=null;#a="pcb";#n=new Set;#o=null;#t=null;#i=!0;#c=null;#l=new Map;#r={shown:null,style:null,selection:null};attach(e,{workspace:r="pcb"}={}){this.#a=r,super.attach(e)}replay(e){this.#o=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#a),this.#s&&e.setHiddenComponents(this.#s),this.shared.gpuBudget!=null&&e.setGpuBudget(mc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#l.size&&this.#h(e),this.#i||e.setClickSelect(!1)}async#f(e,r){await e.loadAnalyticPack(r.bytes,r.options),r.overlay&&e.setAnalyticOverlay(r.overlay),this.#c&&e.setAnalyticRelief(this.#c),r.style&&e.setAnalyticStyle(r.style),r.vectors&&e.setAnalyticVectors(r.vectors)}async#h(e){for(let[r,s]of this.#l)await e.loadMeshPack(s,{key:r});this.port===e&&(this.#r.style&&e.setMeshStyle(this.#r.style),this.#r.shown!=null&&e.setMeshPack(this.#r.shown),this.#r.selection!=null&&e.setMeshSelection(this.#r.selection))}release(){this.#o?.(),this.#o=null}applySelection(e,r){r?.occurrence!=null&&e.selectOccurrence(r.occurrence),r?Jh(e,$h(e.nets(),r)):e.clearSelection()}setWorkspace(e){this.#a=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let r=this.port;r&&this.#d(r,this.#e)}#d(e,r){let s=kd(e.nets(),r),a=e.anyEmphasis();e.setHighlightedNetIds(s);let n=e.anyEmphasis(),i=Qh(a,n);i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&n&&e.isolateLitNets()}setHiddenComponents(e){this.#s=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#s)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,r,s){return!!this.port?.renderInset(e,r,s)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let r=this.port;return r?gc(r.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,r){let s=this.port;return s?Xh(s.insetBoard(),e,r):null}projectInset(e,r,s,a){let n=this.port;return n?Wh(n.insetBoard().scene.runtimeBounds,e,r,s,a):null}onSceneChange(e){return this.#n.add(e),()=>this.#n.delete(e)}#u(){for(let e of this.#n)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,r={}){let s=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:s,options:r,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(s,r):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#c=e||null,this.port?.setAnalyticRelief(this.#c)??null}setClickSelect(e){this.#i=e!==!1,this.port?.setClickSelect(this.#i)}analyticProbe(e,r){return this.port?.analyticProbe(e,r)??null}analyticAt(e,r){return this.port?.analyticAt(e,r)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,r={}){let s=e instanceof Uint8Array?e.slice():new Uint8Array(e),a=this.port;if(!a){let i=String(r.key??`mesh ${this.#l.size+1}`);return this.#l.set(i,s),null}let n=await a.loadMeshPack(s,r);return n&&this.#l.set(n.key,s),n}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#r.shown=e??null,this.#r.selection=null,this.port?.setMeshPack(this.#r.shown)??null}setMeshStyle(e){return this.#r.style={...this.#r.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#r.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#r.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,r){return this.port?.meshElementAt(e,r)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,r){let s=!!this.port?.frameMeshElement(e,r);return s&&(this.#r.selection=Number(e)),s}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#l.delete(String(e)),this.#r.shown===String(e)&&(this.#r.shown=null),this.port?.unloadMeshPack(e)}},$k=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),Un=class extends jn{#e=null;#s=null;#a=null;#n=!1;#o=!1;#t=0;#i={...cr};attach(e,{moveAllowed:r=!1}={}){this.#n=!!r,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(mc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#s&&this.#c(e,this.#s),e.setMoveAllowed(this.#n),e.setRouteMode(this.#o),e.setAssemblyExplode(this.#t),e.setMoveSnap({...this.#i}),this.#a!=null&&e.setLabelsVisible(this.#a)}applySelection(e,r){if(!r){e.clearSelection();return}if(e.focusPlacement(r.occurrence)!=="board")return;let s=$h(e.nets(),r);s.kind==="board"?e.selectBoardContext():Jh(e,s)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#s=Array.isArray(e)?e:[];let r=this.port;return r?this.#c(r,this.#s):[]}#c(e,r){let s=e.anyEmphasis(),a=e.setEmphasisSets(qk(r));if(!a)return[];let n=e.anyEmphasis(),i=Qh(s,n);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&n&&e.isolateLitNets(),a}frameNetEmphasis(e=null,r=null){return this.port?.frameNetEmphasis(e,r)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#n=!!e,this.port?.setMoveAllowed(this.#n)}setMoveMode(e,r){this.port?.setMoveMode(e,r)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#o=!!e,this.port?.setRouteMode(this.#o)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#t=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#t)}setMoveSnap(e){this.#i=rn(e,this.#i),this.port?.setMoveSnap({...this.#i})}pickSurfaceAt(e,r){return this.port?.pickSurfaceAt(e,r)??null}setLabelsVisible(e){this.#a=!!e,this.port?.setLabelsVisible(this.#a)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,r=!1){this.port?.viewAxis(e,r)}};function Zh(t){let e=(r,s)=>{for(let a of r)Object.defineProperty(t,a,{configurable:!0,writable:!0,value(...n){return s(this)[a](...n)}})};e(Wk,r=>r.activeMode),e(Xk,r=>r.modes.board),e($k,r=>r.modes.system)}var vc=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),lt=256,_r=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function ep(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function Ys(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(ep),[...t]}let e=vc[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function $r(t,e=lt){let r=Ys(t).map(ep),s=new Float32Array(e*4);for(let a=0;a<e;a++){let n=a/(e-1)*(r.length-1),i=Math.min(r.length-2,Math.floor(n)),o=n-i;for(let c=0;c<3;c++)s[a*4+c]=r[i][c]*(1-o)+r[i+1][c]*o;s[a*4+3]=1}return s}function wc(t={},e=_r){let r={...e,...t||{}};Ys(r.fieldColormap),Ys(r.arrowColormap);let s=(a,n)=>{if(!(Number(r[a])>0&&Number(r[a])<=n))throw new RangeError(`${a} must be in (0, ${n}]`);r[a]=Number(r[a])};if(s("arrowDensity",400),s("arrowWidth",.5),s("arrowMinLength",1),!Array.isArray(r.arrowOutline)||r.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return r}var tp={Uint32Array,Float32Array},Js=".board";function rp(t,e,r){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:r}}function Gn(t,e,r,s){return`analytic-lowered-a1/${t}/${e}/${r}/${s}`}function Yk(t){let e=[],r=[];for(let[d,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let b=f.constructor.name;if(!tp[b])throw new TypeError(`cannot cache a ${b} (${d})`);e.push({name:d,kind:b,length:f.length}),r.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let s=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),a=new TextEncoder().encode(JSON.stringify({fields:e,rest:s})),n=Math.ceil(a.length/4)*4,i=8+n+r.reduce((d,f)=>d+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,a.length,!0),o.set(a,8);let l=8+n;for(let d of r)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function Kn(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let r=new DataView(e.buffer,e.byteOffset,e.byteLength);if(r.getUint32(0,!0)!==1280527440)return null;let s=r.getUint32(4,!0),a;try{a=JSON.parse(new TextDecoder().decode(e.subarray(8,8+s)))}catch{return null}let n={...a.rest},i=8+Math.ceil(s/4)*4;for(let{name:o,kind:c,length:l}of a.fields){let d=tp[c];if(!d)return null;let f=l*d.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;n[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return n}async function Qs(t,{cacheKey:e,wasmKey:r,toleranceNm:s},a){let n=new Map;return!t?.read||!e||await Promise.all(a.map(async i=>{try{let o=await t.read(Gn(e,r,s,i)),c=o?Kn(o):null;c&&n.set(i,c)}catch{}})),n}function xc(t,{cacheKey:e,wasmKey:r,toleranceNm:s},a){return!t?.write||!e?Promise.resolve():Promise.all([...a].map(([n,i])=>t.write(Gn(e,r,s,n),i instanceof Uint8Array?i:Yk(i)).catch(()=>{}))).then(()=>{})}function sp(t,e,r){return`analytic-lowered-a1/${t}/${e}/${r}/.complete`}async function ap(t,{cacheKey:e,wasmKey:r,toleranceNm:s}){if(!t?.read||!e)return!1;try{return!!await t.read(sp(e,r,s))}catch{return!1}}async function np(t,{cacheKey:e,wasmKey:r,toleranceNm:s},a=Promise.resolve()){!t?.write||!e||(await a,await t.write(sp(e,r,s),new Uint8Array([1])).catch(()=>{}))}var Jk="prism-semantic-viewer-lower.js",Vn=3;function Qk(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Jk}${e?`?v=${e}`:""}`,t)}catch{return null}}function Hn(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(Vn,Math.max(1,e-1),t))}function Zk(t,e,r){let s=Array.from({length:Math.max(1,r)},()=>({keys:[],load:0})),a=new Map(t.map((i,o)=>[i,o])),n=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||a.get(i)-a.get(o));for(let i of n){let o=s.reduce((c,l)=>l.load<c.load?l:c,s[0]);o.keys.push(i),o.load+=e.get(i)||1}return s.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>a.get(o)-a.get(c)))}function ip(t){let e=new Map;for(let r of t?.chunks||[])e.set(r.slice_key,(e.get(r.slice_key)||0)+Number(r.operation_count||0));return e}var kc=new Map;function Mc(t){if(!kc.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);kc.set(t,e)}return kc.get(t)}var Zs=class t{static start(e,r,s=Hn(Vn)){let a=Qk();if(!a||typeof r!="string")return null;let n=[],i=Mc(r);for(let o=0;o<s;o+=1){let c;try{c=new Worker(a,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let b=l.pending.get(f.id);l.pending.delete(f.id),b?.(f)},c.onerror=f=>{f.preventDefault?.(),Sc(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,b=>f(b.error?null:b.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:r,wasmModule:f},[d.buffer])),n.push(l)}return n.length?new t(n):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let r=await e.opened;if(r&&e.alive)return r}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,r={},s=[],a=null){let n=a||await this.host();if(!n)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;n.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),n.worker.postMessage({type:e,id:c,...r},s)})}async steps(e,r=null,s=[]){let a=[];for(let o of this.members)await o.opened&&o.alive&&a.push(o);let n=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!a.length)return null;let d={key:s[l],store:r?.identity??null,copper:n(o,i),mask:n(c,["shapes","subtractShapes"])},f=a[l%a.length];return r&&r.writes.push(this.stored(f,this.nextId,r)),this.ask("step",d,[],f).then(b=>b.step,()=>null)}))}stored(e,r,s){return new Promise(a=>e.pending.set(-r,n=>{for(let[i,o]of n.stored||[])s.adopt(i,o);a()}))}async release(){let e=await this.host();for(let r of this.members)r!==e&&Sc(r,"worker released");this.members=e?[e]:[]}async lower(e,r,s=new Map,a=null){if(!e.length)return new Map;let n=await Promise.all(this.members.map(d=>d.opened)),i=this.members.filter((d,f)=>n[f]&&d.alive);if(!i.length)return null;let o=Zk(e,s,i.length),c=await Promise.all(o.map((d,f)=>new Promise(b=>{let m=i[f],h=this.nextId++;a&&a.writes.push(this.stored(m,h,a)),m.pending.set(h,u=>b(u.error?null:new Map(Object.entries(u.lowered)))),m.worker.postMessage({type:"lower",id:h,keys:d,toleranceNm:r,store:a?.identity??null})})));if(c.every(d=>d===null))return null;let l=new Map;for(let d of c)for(let[f,b]of d||[])l.set(f,b);return l}close(){for(let e of this.members)Sc(e,"worker closed");this.members=[]}};function Sc(t,e){t.alive=!1,t.worker.terminate();let r=[...t.pending.values()];t.pending.clear();for(let s of r)s({error:e})}function op(t){return t?t instanceof Uint32Array?t.slice():Uint32Array.from(t):new Uint32Array(0)}async function cp(t){let e=await t.header();if(!e)return null;let r=Wr(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:r})).indices},async binding(s){return(await t.ask("binding",{index:s})).binding},async netParts(s){let a=op(s);return a.length?(await t.ask("netParts",{ops:a},[a.buffer])).parts:[]},free(){t.close()}}}function lp(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(r){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:r})).binding},async netParts(r){if(!e)throw new Error("no worker holds the pack");let s=op(r);return s.length?(await e.ask("netParts",{ops:s},[s.buffer])).parts:[]},free(){e?.close()}}}async function dp(t,e,r,s,{weights:a=new Map,workers:n}={}){if(!e.length)return new Map;let i=Zs.start(t,s,n??Hn(e.length));if(!i)return null;try{return await i.lower(e,r,a)}finally{i.close()}}function up(t,e){let r=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[s,a,n,i,o,c]=[r[4],r[5],r[6],r[7],r[8],r[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,f]of[[r[10],r[11]],[r[12],r[11]],[r[10],r[13]],[r[12],r[13]]]){let b=s*d+a*f+o,m=n*d+i*f+c;l[0]=Math.min(l[0],b),l[1]=Math.min(l[1],m),l[2]=Math.max(l[2],b),l[3]=Math.max(l[3],m)}return l}function hp(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=t.shapeCuts||new Uint32Array(0),a=t.edgeCuts||new Uint32Array(0),n=t.cutIndices||new Uint32Array(0),i=s.length,o=new Uint32Array(Math.max(1,i+n.length));for(let g=0;g<i;g+=2)o[g]=s[g]+i,o[g+1]=s[g+1];o.set(n,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,r.length),f=new Uint32Array(Math.max(1,d+l.length)*7),b=new Uint32Array(e.buffer,e.byteOffset,e.length),m=0;for(let g=0;g<d;g+=1){if(r[g]&2147483648)continue;let p=m*7;f[p]=b[g*4],f[p+1]=b[g*4+1],f[p+2]=b[g*4+2],f[p+3]=b[g*4+3],f[p+4]=r[g],f[p+5]=(a[g*2]??0)+i,f[p+6]=a[g*2+1]??0,m+=1}let h=m,u=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let g=0;g<l.length;g+=1){let p=m*7;f[p]=u[g*4],f[p+1]=u[g*4+1],f[p+2]=u[g*4+2],f[p+3]=u[g*4+3],f[p+4]=(1073741824|l[g])>>>0,m+=1}return{edgeWords:f,cutWords:o,regionEdges:h,skirtEdges:m-h}}function Ec(t){return t.edgeWords?t:Object.assign(t,hp(t))}function pp(t,e,r=.05){let s=e.shapes.subarray(0,e.subtractShapes*20),a=t.shapes.length/20,n=new Uint32Array(t.shapes.length+s.length);n.set(t.shapes),n.set(s,t.shapes.length);let i=s.length/20,o=new Float64Array(i*4),[c,l,d,f]=[1/0,1/0,-1/0,-1/0];for(let I=0;I<i;I+=1){let P=up(s,I);o.set(P,I*4),c=Math.min(c,P[0]),l=Math.min(l,P[1]),d=Math.max(d,P[2]),f=Math.max(f,P[3])}let[b,m]=[Math.floor(c),Math.floor(l)],h=i?Math.floor(d)-b+1:0,u=i?Math.floor(f)-m+1:0,g=(I,P,O)=>Math.min(O-1,Math.max(0,Math.floor(I)-P)),p=new Uint32Array(h*u+1),y=(I,P)=>{let[O,L]=[g(o[I*4],b,h),g(o[I*4+2],b,h)],[z,V]=[g(o[I*4+1],m,u),g(o[I*4+3],m,u)];for(let q=O;q<=L;q+=1)for(let $=z;$<=V;$+=1)P(q*u+$)};for(let I=0;I<i;I+=1)y(I,P=>{p[P+1]+=1});for(let I=0;I<h*u;I+=1)p[I+1]+=p[I];let v=new Uint32Array(p[h*u]),w=p.slice(0,h*u);for(let I=0;I<i;I+=1)y(I,P=>{v[w[P]++]=I});let x=[],A=[],E=new Uint32Array(i),_=0,R=(I,P,O,L)=>{let z=x.length;if(_+=1,i&&Math.floor(O)>=b&&Math.floor(I)<=b+h-1&&Math.floor(L)>=m&&Math.floor(P)<=m+u-1){let[V,q]=[g(I,b,h),g(O,b,h)],[$,re]=[g(P,m,u),g(L,m,u)];for(let ee=V;ee<=q;ee+=1)for(let Y=$;Y<=re;Y+=1){let H=ee*u+Y;for(let ue=p[H];ue<p[H+1];ue+=1){let Se=v[ue];E[Se]!==_&&(E[Se]=_,o[Se*4]<=O&&I<=o[Se*4+2]&&o[Se*4+1]<=L&&P<=o[Se*4+3]&&x.push(a+Se))}}}A.push(z,x.length-z)};for(let I=t.subtractShapes;I<a;I+=1){let P=up(t.shapes,I);R(P[0]-r,P[1]-r,P[2]+r,P[3]+r)}let T=a-t.subtractShapes,N=t.contourEdges||new Float32Array(0);for(let I=0;I+3<N.length;I+=4)R(Math.min(N[I],N[I+2])-r,Math.min(N[I+1],N[I+3])-r,Math.max(N[I],N[I+2])+r,Math.max(N[I+1],N[I+3])+r);let C=hp({...t,shapeCuts:new Uint32Array(A.slice(0,T*2)),edgeCuts:new Uint32Array(A.slice(T*2)),cutIndices:new Uint32Array(x)});return{shapes:n,...C}}function bp(t){let e=[];for(let r of t){if(r.role!=="mask"||r.zLow===void 0)continue;let s=t.find(a=>a.role==="copper"&&a.mark&&a.faceDown===r.faceDown);s&&e.push([r,s])}return e}function qn(t,e){return`step:${t.key}:${e.key}`}function gp(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=[];for(let f=0;f<r.length&&f*4+3<e.length;f+=1)r[f]&2147483648||s.push(f);if(!s.length)return null;let[a,n]=[e[s[0]*4],e[s[0]*4+1]],i=new Float32Array(s.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(s.length*4),l=new Uint32Array(s.length);s.forEach((f,b)=>{let[m,h,u,g]=e.subarray(f*4,f*4+4);i.set([a,n,m,h,u,g],b*6),c.set([m,h,u,g],b*4),l[b]=r[f],o[0]=Math.min(o[0],m,u),o[1]=Math.min(o[1],h,g),o[2]=Math.max(o[2],m,u),o[3]=Math.max(o[3],h,g)});let d=new Uint32Array(6);return d[0]=r[s[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),Ec({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,s.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var mp=(t,e)=>`${Math.round(t*1e3)},${Math.round(e*1e3)}`;function yp(t,e){let r=new Set;for(let s=0;s+e<=t.length;s+=e)r.add(mp(t[s],t[s+1]));return r}function vp(t,e,r){let s=new Map,a=new Map,n=(o,c,l)=>{let d=o.get(c);d||o.set(c,d=new Set),d.add(Number(l))},i=new Set;for(let o of t){if(!(o.role===void 0||o.role==="copper")||!o.lowered||i.has(o.lowered))continue;i.add(o.lowered);let{shapes:c,covers:l,batches:d,subtractShapes:f=0}=o.lowered,b=new Uint32Array(c.buffer,c.byteOffset,c.byteLength/4),m=new Float32Array(c.buffer,c.byteOffset,c.byteLength/4);for(let h=f*20;h+20<=b.length;h+=20){let u=e[b[h+1]];u&&n(r.has(mp(m[h+8],m[h+9]))?a:s,u,o.layerId)}for(let h=0;d&&h+5<=d.length;h+=5){let[u,,,g,p]=d.subarray(h,h+5);if(!u)for(let y=g;y<g+p;y+=1){let v=e[l[y*6]];v&&n(s,v,o.layerId)}}}for(let[o,c]of a)s.has(o)||s.set(o,c);return s}var ti={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function Ac(t){let e=Float32Array.from(t);for(let r=0;r<e.length;r+=1)Number.isFinite(e[r])||(e[r]=3e38);return e}var Xn=2,eS=[.5,.55,.64],tS=.5;function rS(t,e){return!t||!e?4294967295:t.reduce((r,s,a)=>s!==null&&e.has(s)?r|1<<a:r,0)>>>0}var sS=5e-4,aS={mask:"soldermask",silk:"silkscreen",paste:"paste"};function nS(t,e){let r=aS[e.role];return!!(t?.size&&r)&&t.has(oS(r,e.faceDown?"back":"front"))}function iS(t,e){let r=(a,n)=>({color:a.front,back:a.back||a.front,...n}),s=e?.soldermask;return!t.soldermask&&s?.front?.length>=3&&(t.soldermask=r(s,{metallic:0,roughness:.6})),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.front?.length>=3&&(t.silkscreen=r(e.silkscreen,{metallic:0,roughness:.8})),t}function oS(t,e){return`${t}:${e}`}var cS=128*1048576,Ic=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,r){let s=e.values,a=this.entries.get(s);return a?this.entries.delete(s):a={texture:r(),bytes:e.width*e.height*4},a.used=this.generation,this.entries.set(s,a),a.texture}bytes(){let e=0;for(let r of this.entries.values())e+=r.bytes;return e}trim(){let e=this.bytes();for(let[r,s]of this.entries){if(e<=this.budget)break;s.used!==this.generation&&(s.texture.destroy(),e-=s.bytes,this.entries.delete(r))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},ta=.3,lS=2.5,dS=3.5,Be=8,he=Be*Be,ra=512,uS=256,Rp=1536,sa=512,$n=15e-5,Yn=1e-5,Jn=1e-4;function Qn(t,e,r,s,a,n,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],f=c[2],b=c[3],m=l>=0?a:e,h=d>=0?n:r,u=f>=0?i:s;if(l*m+d*h+f*u+b<0)return!0}return!1}function Mp(t,e,r,s,a,n,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],f=t[1],b=t[3],m=t[4],h=t[5],u=t[7],g=t[8],p=t[9],y=t[11],v=t[12],w=t[13],x=t[15],A=e.width*.5,E=e.height*.5,_=0,R=c-n>l*2?2:1;for(let T=0;T<R;T+=1){let N=T===0?n:c,C=N+l,I=g*N+v,P=p*N+w,O=y*N+x,L=g*C+v,z=p*C+w,V=y*C+x;for(let q=0;q<4;q+=1){let $=q&1?i:s,re=q&2?o:a,ee=b*$+u*re,Y=ee+O,H=ee+V;if(!(Y>1e-9)||!(H>1e-9))return 1/0;let ue=d*$+m*re,Se=f*$+h*re,ze=((ue+L)/H-(ue+I)/Y)*A,Fe=((Se+z)/H-(Se+P)/Y)*E,Le=Math.hypot(ze,Fe);Le>_&&(_=Le)}}if(r?.[3]){let T=1/r[3],N=Math.min(i,Math.max(s,r[0]*T)),C=Math.min(o,Math.max(a,r[1]*T)),I=Math.min(c,Math.max(n,r[2]*T)),P=I+l,O=b*N+u*C,L=O+y*I+x,z=O+y*P+x;if(!(L>1e-9)||!(z>1e-9))return 1/0;let V=d*N+m*C,q=f*N+h*C,$=((V+g*P+v)/z-(V+g*I+v)/L)*A,re=((q+p*P+w)/z-(q+p*I+w)/L)*E,ee=Math.hypot($,re);ee>_&&(_=ee)}return _}function Ep(t,e,r,s){if(s<ra)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let E=0;E<s;E+=1){let _=(r+E)*7,R=a[_],T=a[_+1],N=a[_+2],C=a[_+3];R<n&&(n=R),N<n&&(n=N),R>o&&(o=R),N>o&&(o=N),T<i&&(i=T),C<i&&(i=C),T>c&&(c=T),C>c&&(c=C)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let f=Be/l,b=Be/d,m=new Uint32Array(he),h=new Uint8Array(s);for(let E=0;E<s;E+=1){let _=(r+E)*7,R=.5*(a[_]+a[_+2]),T=.5*(a[_+1]+a[_+3]),N=Math.min(Be-1,Math.max(0,(R-n)*f|0)),I=Math.min(Be-1,Math.max(0,(T-i)*b|0))*Be+N;h[E]=I,m[I]+=1}let u=new Uint32Array(he),g=r;for(let E=0;E<he;E+=1)u[E]=g,g+=m[E];let p=new Uint32Array(u),y=new Float32Array(he).fill(1/0),v=new Float32Array(he).fill(1/0),w=new Float32Array(he).fill(-1/0),x=new Float32Array(he).fill(-1/0);for(let E=0;E<s;E+=1){let _=h[E],R=(r+E)*7,T=p[_]*7;p[_]+=1;for(let O=0;O<7;O+=1)e[T+O]=t[R+O];let N=a[R],C=a[R+1],I=a[R+2],P=a[R+3];N<y[_]&&(y[_]=N),I<y[_]&&(y[_]=I),N>w[_]&&(w[_]=N),I>w[_]&&(w[_]=I),C<v[_]&&(v[_]=C),P<v[_]&&(v[_]=P),C>x[_]&&(x[_]=C),P>x[_]&&(x[_]=P)}let A=[];for(let E=0;E<he;E+=1)m[E]&&A.push({first:u[E],count:m[E],x0:y[E]*.001-$n,y0:-x[E]*.001-$n,x1:w[E]*.001+$n,y1:-v[E]*.001+$n});return A}function fS(t,e){if(e<uS)return{data:t,tiles:null};let r=Sr/4,s=new Uint32Array(t.buffer||t,t.byteOffset||0,e*r),a=new Float32Array(t.buffer||t,t.byteOffset||0,e*r),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let N=0;N<e;N+=1){let C=N*r,I=a[C],P=a[C+1];I<n&&(n=I),I>o&&(o=I),P<i&&(i=P),P>c&&(c=P)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let f=Be/l,b=Be/d,m=new Uint32Array(he),h=new Uint8Array(e);for(let N=0;N<e;N+=1){let C=N*r,I=Math.min(Be-1,Math.max(0,(a[C]-n)*f|0)),O=Math.min(Be-1,Math.max(0,(a[C+1]-i)*b|0))*Be+I;h[N]=O,m[O]+=1}let u=new Uint32Array(he),g=0;for(let N=0;N<he;N+=1)u[N]=g,g+=m[N];let p=new Uint32Array(u),y=new ArrayBuffer(e*Sr),v=new Uint32Array(y),w=new Float32Array(he).fill(1/0),x=new Float32Array(he).fill(1/0),A=new Float32Array(he).fill(1/0),E=new Float32Array(he).fill(-1/0),_=new Float32Array(he).fill(-1/0),R=new Float32Array(he).fill(-1/0);for(let N=0;N<e;N+=1){let C=h[N],I=N*r,P=p[C]*r;p[C]+=1;for(let Y=0;Y<r;Y+=1)v[P+Y]=s[I+Y];let O=a[I],L=a[I+1],z=a[I+2],V=(a[I+4]+z)*1.02+1e-5,q=a[I+6],$=a[I+7],re=q<$?q:$,ee=q>$?q:$;O-V<w[C]&&(w[C]=O-V),O+V>E[C]&&(E[C]=O+V),L-V<x[C]&&(x[C]=L-V),L+V>_[C]&&(_[C]=L+V),re<A[C]&&(A[C]=re),ee>R[C]&&(R[C]=ee)}let T=[];for(let N=0;N<he;N+=1)m[N]&&T.push({first:u[N],count:m[N],x0:w[N],y0:x[N],z0:A[N],x1:E[N],y1:_[N],z1:R[N]});return{data:y,tiles:T}}function hS(t,e,r,s){if(s<Rp||s%3!==0)return null;let a=s/3,n=1/0,i=1/0,o=-1/0,c=-1/0,l=r*2,d=l+s*2;for(let T=l;T<d;T+=2){let N=t[T],C=t[T+1];N<n&&(n=N),N>o&&(o=N),C<i&&(i=C),C>c&&(c=C)}let f=o-n,b=c-i;if(!(f>1e-6)||!(b>1e-6))return null;let m=Be/f,h=Be/b,u=new Uint32Array(he),g=new Uint8Array(a),p=1/3;for(let T=0;T<a;T+=1){let N=l+T*6,C=(t[N]+t[N+2]+t[N+4])*p,I=(t[N+1]+t[N+3]+t[N+5])*p,P=Math.min(Be-1,Math.max(0,(C-n)*m|0)),L=Math.min(Be-1,Math.max(0,(I-i)*h|0))*Be+P;g[T]=L,u[L]+=1}let y=new Uint32Array(he),v=r;for(let T=0;T<he;T+=1)y[T]=v,v+=u[T]*3;let w=new Uint32Array(y),x=new Float32Array(he).fill(1/0),A=new Float32Array(he).fill(1/0),E=new Float32Array(he).fill(-1/0),_=new Float32Array(he).fill(-1/0);for(let T=0;T<a;T+=1){let N=g[T],C=l+T*6,I=w[N]*2;w[N]+=3;let P=t[C],O=t[C+1],L=t[C+2],z=t[C+3],V=t[C+4],q=t[C+5];e[I]=P,e[I+1]=O,e[I+2]=L,e[I+3]=z,e[I+4]=V,e[I+5]=q;let $=P<L?P:L;V<$&&($=V);let re=P>L?P:L;V>re&&(re=V);let ee=O<z?O:z;q<ee&&(ee=q);let Y=O>z?O:z;q>Y&&(Y=q),$<x[N]&&(x[N]=$),re>E[N]&&(E[N]=re),ee<A[N]&&(A[N]=ee),Y>_[N]&&(_[N]=Y)}let R=[];for(let T=0;T<he;T+=1)u[T]&&R.push({firstVertex:y[T],vertexCount:u[T]*3,x0:x[T]*.001-Yn,y0:-_[T]*.001-Yn,x1:E[T]*.001+Yn,y1:-A[T]*.001+Yn});return R}function Ap(t,e,r,s,a=null){if(s<sa)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(s),o=new Float32Array(s),c=new Float32Array(s),l=new Float32Array(s),d=1/0,f=1/0,b=-1/0,m=-1/0;for(let C=0;C<s;C+=1){let I=(r+C)*20,P=n[I+4],O=n[I+5],L=n[I+6],z=n[I+7],V=n[I+8],q=n[I+9],$=n[I+10],re=n[I+11],ee=n[I+12],Y=n[I+13],H=P*$+O*re+V,ue=L*$+z*re+q,Se=P*ee+O*re+V,ze=L*ee+z*re+q,Fe=P*$+O*Y+V,Le=L*$+z*Y+q,de=P*ee+O*Y+V,B=L*ee+z*Y+q,K=H<Se?H:Se;Fe<K&&(K=Fe),de<K&&(K=de);let W=H>Se?H:Se;Fe>W&&(W=Fe),de>W&&(W=de);let te=ue<ze?ue:ze;Le<te&&(te=Le),B<te&&(te=B);let ce=ue>ze?ue:ze;Le>ce&&(ce=Le),B>ce&&(ce=B),i[C]=K,o[C]=te,c[C]=W,l[C]=ce,K<d&&(d=K),W>b&&(b=W),te<f&&(f=te),ce>m&&(m=ce)}let h=b-d,u=m-f;if(!(h>1e-6)||!(u>1e-6))return null;let g=Be/h,p=Be/u,y=new Uint32Array(he),v=new Uint8Array(s);for(let C=0;C<s;C+=1){let I=.5*(i[C]+c[C]),P=.5*(o[C]+l[C]),O=Math.min(Be-1,Math.max(0,(I-d)*g|0)),z=Math.min(Be-1,Math.max(0,(P-f)*p|0))*Be+O;v[C]=z,y[z]+=1}let w=new Uint32Array(he),x=r;for(let C=0;C<he;C+=1)w[C]=x,x+=y[C];let A=new Uint32Array(w),E=new Float32Array(he).fill(1/0),_=new Float32Array(he).fill(1/0),R=new Float32Array(he).fill(-1/0),T=new Float32Array(he).fill(-1/0);for(let C=0;C<s;C+=1){let I=v[C],P=A[I];A[I]+=1,a&&(a[C]=P-r);let O=(r+C)*20,L=P*20;for(let z=0;z<20;z+=1)e[L+z]=t[O+z];i[C]<E[I]&&(E[I]=i[C]),c[C]>R[I]&&(R[I]=c[C]),o[C]<_[I]&&(_[I]=o[C]),l[C]>T[I]&&(T[I]=l[C])}let N=[];for(let C=0;C<he;C+=1)y[C]&&N.push({first:w[C],count:y[C],x0:E[C]*.001-Jn,y0:-T[C]*.001-Jn,x1:R[C]*.001+Jn,y1:-_[C]*.001+Jn});return N}var _p=new WeakMap,Tp=new WeakMap;function Rc(t){let e=_p.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:uf}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},_p.set(t,e)),e}function Np(t){let e=Rc(t);if(!e.barrelLayout){let r=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:r,buffer:{type:"uniform"}},{binding:1,visibility:r,buffer:{type:"uniform"}},{binding:2,visibility:r,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},{binding:5,visibility:r,buffer:{type:"read-only-storage"}},{binding:6,visibility:r,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:hf}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:pf})}return e}function Zn(t,e,r=t.sampleCount||1){let{barrelPipelineLayout:s,barrelModule:a,wallModule:n}=Np(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${["","-pick","-ghost-pick"][d]}`,layout:s,vertex:{module:a,entryPoint:"vs_barrel",constants:{PICK_PASS:d}},fragment:{module:a,entryPoint:d?"fs_barrel_pick":"fs_barrel",constants:d?{PICK_PASS:d}:void 0,targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:d!==2,depthCompare:d===2?"equal":"greater"},multisample:{count:d?1:r}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:s,vertex:{module:n,entryPoint:"vs_wall"},fragment:{module:n,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:ti}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}});return{barrelColor:o(t.format,0),barrelLod:e({label:"analytic-barrel-lod",layout:s,vertex:{module:a,entryPoint:"vs_barrel_lod"},fragment:{module:a,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}}),barrelPick:o("rg32uint",1),ghostPick:o("rg32uint",2),ghost:e({label:"analytic-ghost-barrel",layout:s,vertex:{module:a,entryPoint:"vs_ghost"},fragment:{module:a,entryPoint:"fs_ghost",targets:[{format:t.format,blend:ti}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:r}}),wallOpaque:c(!1),wallBlend:c(!0)}}function _c(t,e=t.sampleCount||1){let r=Rc(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:r.layout,module:r.module}}function Nc(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Cc(t){let e=Tp.get(t);return e||(e=new Map,Tp.set(t,e)),e}function Tc(t,e=t.sampleCount||1){return Cc(t.device).get(Nc(t,e))?.ready||null}function Ip(t,e,r=t.sampleCount||1){let s=Cc(t.device),a=Nc(t,r);return s.get(a)?.ready||s.set(a,{ready:e,promise:Promise.resolve(e)}),e}function ei(t,e,r,s){let a=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),n=(o,c,l,d,f=[],b=!1,m="none")=>{let h=fn[d],u={format:t.depthFormat,depthWriteEnabled:h.depth,depthCompare:h.depth||h.depthTest?"greater":"always"};return t.stencil&&Object.assign(u,{stencilFront:h.face,stencilBack:h.face,stencilReadMask:h.read,stencilWriteMask:h.write}),s({label:`analytic-${o}${r?"-pick":""}`,layout:a,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:r?`${l}_pick`:l,...r?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:h.color?GPUColorWrite.ALL:0,...b&&!r?{blend:ti}:{}}]},primitive:{topology:"triangle-list",cullMode:m},depthStencil:u,multisample:{count:r?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:n("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:n("shape","vs_shape","fs_shape","shapeAdd"),fan:n("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:n("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:n("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:n("cover","vs_cover","fs_cover","coverAdd"),coverClear:n("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:n("clear","vs_clear","fs_plain_mask","clear"),regionWall:n("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:n("skirt","vs_skirt","fs_skirt","solid"),...r?{}:{shapeLay:n("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:n("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:n("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:n("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:n("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:n("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:n("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:n("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:n("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:n("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:n("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:n("region-step","vs_region_step","fs_region_step","coat"),step:n("step","vs_step","fs_step","coat"),clearLay:n("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:n("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:n("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:n("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:n("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:n("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var pr=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let r=Rc(this.device);this.layout=r.layout,this.module=r.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=wc(_r),this.writePalette();let s=Tc(e);this.pipelines=s||Ip(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:Zn(e,a=>this.device.createRenderPipeline(a))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Ic(cS),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:bf});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:ti}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set($r(this.style.fieldColormap,lt),0),e.set($r(this.style.arrowColormap,lt),lt*4),e.set(this.style.arrowOutline,2*lt*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=wc(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Np(this.device).barrelLayout;let e=this.pipelines.aux||Zn(this.renderer,r=>this.device.createRenderPipeline(r),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:Go,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(Go),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let r=Tc(this.renderer,e);return r||Ip(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:Zn(this.renderer,s=>this.device.createRenderPipeline(s),e)},e)}setWalls({data:e,count:r}){this.walls?.buffer.destroy(),this.walls=r?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:r,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,r){if(!this.walls)return 0;let s=this.activeSet().aux;return e.setPipeline(r?s.wallBlend:s.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,r,s={}){if(e&&e===this._lastViewMatrix&&r===this._lastViewLayerOffsets&&s===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=r,this._lastViewContext=s;let a=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(a.fill(0),r){let A=Math.min(256,r.length||0);for(let E=0;E<A;E+=1)a[E]=r[E]||0}let n=!this.layerOffsetsUploaded;if(!n){for(let A=0;A<256;A+=1)if(a[A]!==this.lastLayerOffsets[A]){n=!0;break}}n&&(this.lastLayerOffsets.set(a),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,a));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=gS(e),this.viewMatrix=e,this._frustumPlanes=on(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(r){let A=Math.min(256,r.length||0);for(let E=0;E<A;E+=1){let _=r[E]||0;_<c&&(c=_),_>l&&(l=_)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let f=this._frameBoardLooks||this.boardLooks(),b=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],m=(s.boardOpacity??1)*(.15+.85*(s.assemblyOpacity??1));i[8]=b[0],i[9]=b[1],i[10]=b[2],i[11]=m;let h=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=h?1:0,o[13]=s.isolateNet||s.xray?1:0,o[14]=this.boardShown(s)?1:0,o[15]=this.boardShown(s)&&(s.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let u=!1;if(r){let A=r.length||0;for(let E=0;E<A;E+=1)if(Math.abs(r[E])>1e-12){u=!0;break}}this.separated=u,o[18]=this.separated?1:0,o[19]=rS(this.barrels?.layers,this._visibleLayers);let g=this.edgePlated?d:b;i[20]=g[0],i[21]=g[1],i[22]=g[2],i[23]=m;let p=f.soldermask?.color||[.06,.16,.11];i[24]=p[0],i[25]=p[1],i[26]=p[2],i[27]=1,i.set((f.soldermask?.back||p).slice(0,3),32),i[35]=1;let y=this.renderer.canvas,v=y?.height?y.height*.5:0,w=y?.clientHeight>0?Math.max(1,y.height/y.clientHeight):1,x=v>0&&!s.flat?(s.interactive?dS:lS)*w:0;this._lodRadiusPx=x,i[28]=v,i[29]=x,i[30]=this.viasHidden?1:0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:r,skipped:s=0,layers:a=null}){if(this.barrels?.buffer.destroy(),!r){this.barrels=null,this.renderer.invalidate?.();return}let n=fS(e,r);this.barrels={buffer:this.buffer(new Uint8Array(n.data),GPUBufferUsage.STORAGE,"analytic-barrels"),data:n.data,count:r,skipped:s,layers:a,tiles:n.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}markVias(e){if(!this.barrels)return;let r=new Uint32Array(this.barrels.data);for(let s=8;s<r.length;s+=Sr/4)e.has(r[s])&&(r[s+3]|=ur);this.device.queue.writeBuffer(this.barrels.buffer,0,r),this.renderer.invalidate?.()}setViasHidden(e){this.viasHidden=!!e,this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,r,s=!1){let a=this.barrels.tiles,n=s?null:this._frustumPlanes;if(!a||!n){e.draw(r,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<a.length;d+=1){let f=a[d];Qn(n,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(r,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(r,l,0,c)}encodeBarrels(e,r,s,a=!1){if(!this.barrels)return 0;s&&this.writeView(s,r,this.context);let n=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!a&&this._lodRadiusPx>0&&n.barrelLod&&(e.setPipeline(n.barrelLod),this.drawBarrelTiles(e,Ko,!1)),e.setPipeline(a?n.barrelPick:n.barrelColor),this.drawBarrelTiles(e,36,a),a&&this.separated&&(e.setPipeline(n.ghostPick),this.drawBarrelTiles(e,36,a)),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,Ko,!1),1)}buffer(e,r,s){let a=Math.max(16,Math.ceil(e.byteLength/4)*4),n=this.device.createBuffer({label:s,size:a,usage:r|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(n,0,e),n}fieldTexture(e,r,s){let a=this.device.createTexture({label:"analytic-field",size:[e,r],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:a},s,{bytesPerRow:e*4},[e,r]),a}makePipelines(e,r,s=this.samples){return ei(_c(this.renderer,s),e,r,a=>this.device.createRenderPipeline(a))}static hasCachedPipelines(e,r=e.sampleCount||1){return!!Tc(e,r)}static prewarm(e,r=e.sampleCount||1){let s=Nc(e,r),a=Cc(e.device),n=a.get(s);if(n)return n.promise;let i=_c(e,r),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([f,b])=>[f,await b]))),l={ready:null,promise:null};return l.promise=Promise.all([c(ei(i,e.format,!1,o)),r===(e.sampleCount||1)?c(ei(i,"rg32uint",!0,o)):Promise.resolve(null),c(Zn(e,o,r))]).then(([d,f,b])=>(l.ready={color:d,pick:f,aux:b},l.ready)).catch(()=>(a.delete(s),null)),a.set(s,l),r>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let r=new Map;this.slices=e.map(c=>this.uploadSlice(c,r));let s=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=s.get(c.layerId)||0;l|=c.faceDown?2:1,s.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&s.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(r),this.makeTwins();let a=e.map(c=>c.z),n=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...n)/1e3,-Math.max(...i)/1e3,Math.min(...a)],[Math.max(...n)/1e3,-Math.min(...i)/1e3,Math.max(...a)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(r=>r.destroy()),this.twinBuffers=[];let e=(r,s)=>{let a={...r,...s,uniform:this.device.createBuffer({label:`analytic-twin-${r.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return a.bindGroup=this.bindGroup(a),a};this.twins=new Map;for(let r of this.slices){if(r.zLow===void 0||r.role!=="mask"&&r.role!=="silk")continue;let s={low:e(r,{z:r.zLow})},a=r.role==="mask"&&this.slices.find(n=>n.role==="copper"&&n.mark&&n.faceDown===r.faceDown);if(a){let n=this.uploadOpenings(a,r,r.step),i=r.faceDown?a.zTop:a.zBottom;s.foot=e(a,{role:"footprint",z:r.z,dilate:sS,mark:!1,walls:!1,zTop:Math.max(r.z,i),zBottom:Math.min(r.z,i),...n})}this.twins.set(r,s)}}uploadOpenings(e,r,s=null){let a=s||pp(e.lowered,r.lowered),n=this.uploadEdges(a,`${e.key}-step`),i=this.buffer(a.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,n.edges,n.cuts),{...n,shapes:i,subtractShapeTiles:null,addShapeTiles:null}}uploadSlice(e,r=new Map){let{lowered:s}=e,a=GPUBufferUsage.STORAGE;if(!r.has(s)){let i=[],o=s.fanVertices,c=!1;for(let p=0;p<s.batches.length;p+=5){let[y,v,w,x,A]=s.batches.subarray(p,p+5),E=null;o.length&&w>=Rp&&w%3===0&&(c||(o=new Float32Array(s.fanVertices),c=!0),E=hS(s.fanVertices,o,v,w)),i.push({subtract:y===1,firstVertex:v,vertexCount:w,firstCover:x,coverCount:A,tiles:E})}let l=s.shapes.length/20,d=s.subtractShapes||0,f=l-d,b=s.shapes,m=null,h=null,u=null,g=null;(d>=sa||f>=sa)&&(b=new Uint32Array(s.shapes),d>=sa&&(u=new Uint32Array(d),m=Ap(s.shapes,b,0,d,u),m||(u=null)),f>=sa&&(g=new Uint32Array(f),h=Ap(s.shapes,b,d,f,g),h||(g=null))),r.set(s,{shapes:this.buffer(b,a,`analytic-shapes-${e.key}`),subtractShapeTiles:m,addShapeTiles:h,covers:this.buffer(s.covers,a,`analytic-covers-${e.key}`),fans:o.length?this.buffer(o,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:i,...this.uploadEdges(s,e.key,{subMap:u,addMap:g,addCount:f})})}let n={...e,...r.get(s),uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:s.shapes.length/20,subtractShapes:s.subtractShapes,field:null};return n.bindGroup=this.bindGroup(n),n}uploadEdges(e,r,{subMap:s=null,addMap:a=null,addCount:n=0}={}){let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=Ec(e),d=i,f=null,b=null;if((c>=ra||l>=ra||!!(a&&l>0))&&(d=new Uint32Array(i),c>=ra&&(f=Ep(i,d,0,c)),l>=ra&&(b=Ep(i,d,c,l)),a&&l>0))for(let u=c;u<c+l;u+=1){let g=d[u*7+4];if(g&1073741824){let p=g&-1073741825;p<a.length&&(d[u*7+4]=(1073741824|a[p])>>>0)}}let h=o;if((s||a)&&o.length>0){let u=e.shapeCuts?e.shapeCuts.length:n>0&&o.length>=n*2&&o[0]>=n*2?n*2:0;if(a&&u===n*2||s&&o.length>u){if(h=new Uint32Array(o),a&&u===n*2)for(let g=0;g<n;g+=1){let p=a[g];h[p*2]=o[g*2],h[p*2+1]=o[g*2+1]}if(s)for(let g=u;g<h.length;g+=1){let p=o[g];p<s.length&&(h[g]=s[p])}}}return{edges:this.buffer(d,GPUBufferUsage.STORAGE,`analytic-edges-${r}`),regionEdges:c,skirtEdges:l,regionTiles:f,skirtTiles:b,cuts:this.buffer(h,GPUBufferUsage.STORAGE,`analytic-cuts-${r}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:r,width:s,height:a}=pS(e),n=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(s/256)*256,o=i===s?r:new Uint8Array(i*a);if(o!==r)for(let l=0;l<a;l+=1)o.set(r.subarray(l*s,(l+1)*s),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[s,a],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[s,a]),this.setBoardClip({texture:c,originMm:n,pitchMm:e.pitchMm,width:s,height:a}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let r of this.slices)r.bindGroup=this.bindGroup(r),r.plain&&(r.plain.bindGroup=this.bindGroup(r.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(r=>r.role!==void 0?r.role==="copper"&&r.layerId===Number(e):r.layerId===Number(e))}coversRole(e){let r={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!r&&this.slices.some(s=>s.role===r)}setOperationValues(e,r){this.clearOverlay(),this.valuesBuffer=this.buffer(Ac(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:r},this.rebind()}setFieldRasters(e,r,s=null){this.clearOverlay(!1),s&&(this.valuesBuffer=this.buffer(Ac(s),GPUBufferUsage.STORAGE,"analytic-values"));for(let a of this.slices){let n=e.get(a.key);if(!n)continue;let i=this.fieldCache.texture(n,()=>this.fieldTexture(n.width,n.height,Ac(n.values)));a.field={...n,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:r},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let r of this.slices)r.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.layerIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let r of Object.values(e))r.bindGroup=this.bindGroup(r);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,r,s=null){let a=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),n=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));a.fill(0);let i=s?.color||e.color;a[0]=i[0],a[1]=i[1],a[2]=i[2],a[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;a[4]=e.z+.5*((r?.[c]||0)+(r?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(a[4]=e.z-d.z,a[44]=d.offset[0]||0,a[45]=d.offset[1]||0);let f=e.role===void 0||e.role==="copper";n[5]=f?this.overlay.mode:0;let m=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";n[7]=f?2|(m?1:0):0;let h=f?e.field:null;if(n[6]=h?1:0,h){a[8]=h.originMm[0],a[9]=h.originMm[1];let p=h.pitchMm,y=Array.isArray(p);a[10]=y?p[0]:p,a[11]=y?p[1]:p,n[12]=h.width,n[13]=h.height}a[16]=this.overlay.range[0],a[17]=this.overlay.range[1];let u=e.bounds;if(a[20]=u[0],a[21]=u[1],a[22]=u[2],a[23]=u[3],a[24]=s?.metallic??0,a[25]=s?.roughness??.72,a[26]=e.faceDown??e.bottom?-1:1,a[27]=f?1:0,e.zTop!==void 0){let p=a[4]-e.z;a[28]=e.zBottom+p,a[29]=e.zTop+p}n[30]=e.subtractShapes||0,a[31]=e.dilate||0,this.eye&&(a[32]=this.eye[0],a[33]=this.eye[1],a[34]=this.eye[2],a[35]=this.eye[3]);let g=e.role!=="dielectric"?this.boardClip:null;g&&(a[36]=g.originMm[0],a[37]=g.originMm[1],a[38]=g.pitchMm,a[39]=g.pitchMm,n[40]=g.width,n[41]=g.height,n[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let r of this.renderer.entries||[]){let s=Number(r.layerId);if(r.kind!=="copper"||e.has(s))continue;let a=r.color||r.material?.baseColor;e.set(s,{color:a&&a.length<4?[...a,1]:a,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72})}for(let[r,s]of this.renderer.copperColors||[])e.has(r)||e.set(r,{color:s.length<4?[...s,1]:s,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let r of this.renderer.entries||[]){if(r.kind!=="board"||e[r.boardRole])continue;let s=r.color||r.material?.baseColor;e[r.boardRole]={color:s&&s.length<4?[...s,1]:s,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72}}return iS(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,r,s,a){if(e.role===void 0||e.role==="copper"){let c=r.get(e.layerId);if(!a.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...eS,1-(1-tS)**(1/l)]}}let n=a.boardOpacity??1,i=(c,l)=>{let d=s[c];if(!d)return null;let f=e.faceDown&&d.back||d.color||[1,1,1,1];return{...d,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=n*(.15+.85*(a.assemblyOpacity??1));return e.color?{...s.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=a.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*n*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*n*o):i("paste",c=>c)}slabBackFace(e,r){if(!e.pairedSlab||!this.eye)return!1;let[,,s,a]=this.eye;if(a){let n=s/a,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((r?.[o]||0)+(r?.[c]||0));return e.faceDown?n>e.zTop+l:n<e.zBottom+l}return e.faceDown?s<-1e-6:s>1e-6}encodeInto(e,r,s,a=!1,n={}){this.context=n,this._visibleLayers=s,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,n.matrix&&this.writeView(n.matrix,r,n);let c=this.activeSet(),l=a?this.pipelines.pick:c.color,f=this.boardShown(n)&&(n.boardOpacity??1)>=.999,b=0;a||this.drawnLayers.fill(0);let m=this.slices;if(!a&&!n.flat&&this.eye){let[,,u,g]=this.eye;(g?u<0:u>0)&&(m=[...this.slices].reverse())}let h=!a&&!n.flat?new Set:null;for(let u of m){let g=u.role===void 0||u.role==="copper";if((g?s&&!s.has(u.layerId):a||u.role!=="dielectric"||!f)||g&&n.xray&&!a||n.onlySlices&&!n.onlySlices.has(u)||g&&!u.outer&&u.role!==void 0&&this.renderer.innerCopperMode==="none"||u.role==="dielectric"&&!u.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(u,n)||!a&&!n.flat&&!n.onlySlices&&g&&this.slabBackFace(u,r))continue;let p=!a&&!n.flat&&(u.walls||g&&u.pairedSlab)&&(!h||!h.has(u.layerId));this.encodeSlice(e,l,u,"opaque",r,this.lookFor(u,i,o,n),p),p&&h&&h.add(u.layerId),!a&&g&&(u.face===(u.bottom?"bottom":"top")||u.pairedSlab)&&(this.drawnLayers[u.layerId]=1),b+=1}return f&&!a&&(b+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),b}layerZ(e){let r=this.slices.filter(s=>(s.role===void 0||s.role==="copper")&&s.layerId===e).map(s=>s.z);return r.length?(Math.min(...r)+Math.max(...r))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,r){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(r)||(r.boardOpacity??1)<.999)return!1;let[,,s,a]=this.eye,n=a?s>this.skin.top:s<0,i=a?s<this.skin.bottom:s>0;return e.faceDown?n:i}encodeBlended(e,r,s,a={}){if(!this.stencil)return 0;this.context=a;let n=a===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=a===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(a),c=o&&(a.boardOpacity??1)<.999,l=0,d=a.xray?this.faintPipelines():this.activeSet().color,f=(u,g)=>{this.behindBoard(u,a)||(this.encodeSlice(e,d,u,g,r,this.lookFor(u,n,i,a)),l+=1)};for(let u of this.slices)c&&u.role==="dielectric"&&(!a.xray||u.skin)&&f(u,"blend");if(c&&(l+=this.encodeWalls(e,!0)),a.xray){let u=this.copperBackToFront(s,{oneFace:!0});this.xrayFaces=u.length;for(let g of u)f(g,"blend");return e.setStencilReference(1),l}let b=o&&(a.assemblyOpacity??1)>.01,m=u=>!nS(a.hiddenBoardLayers,u),h=new Set;for(let u of this.slices){if(u.role!=="mask"||!b||!m(u)||this.behindBoard(u,a))continue;let g=this.twins.get(u),p=g?.foot&&s&&!s.has(g.foot.layerId);if(!g?.foot||p||a.interactive){f(u,"mask");continue}let y=this.slices.filter(v=>v.role==="silk"&&v.faceDown===u.faceDown&&m(v)&&!this.behindBoard(v,a));for(let v of y)h.add(v);l+=this.encodeConformal(e,u,g,y,r,v=>this.lookFor(v,n,i,a))}for(let u of this.slices)u.role==="paste"&&m(u)&&!a.hidePaste&&!a.panelLayer&&(!s||s.has(u.offsetLayers?.[0]))&&f(u,"blend");for(let u of this.slices)u.role==="silk"&&b&&m(u)&&!h.has(u)&&f(u,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:r=!1,only:s=null}={}){let a=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,n,i]=this.eye||[0,0,1,1],o=a.length?a.reduce((d,f)=>d+f.z,0)/a.length:0,c=i?n>o:n<0,l=c?"top":"bottom";return a.filter(d=>(!r||!d.face||d.face===l||!a.some(f=>f!==d&&f.layerId===d.layerId&&f.face===l))&&(!s||s.has(d))).sort((d,f)=>c?d.z-f.z:f.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,r=new Map,s=this.operationNets||[],a=(n,i,o,c,l,d)=>{if(!n)return;let f=e.get(n);f||e.set(n,f=new Set),f.add(i);let b=r.get(n);b?(b[0]=Math.min(b[0],o,l),b[1]=Math.min(b[1],c,d),b[2]=Math.max(b[2],o,l),b[3]=Math.max(b[3],c,d)):r.set(n,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let n of this.slices){if(!(n.role===void 0||n.role==="copper")||!n.lowered)continue;let{shapes:i,covers:o}=n.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let b=0;b+20<=c.length;b+=20){let m=s[c[b+1]]||0;if(!m)continue;let[h,u,g,p,y,v,w,x,A,E]=[l[b+4],l[b+5],l[b+6],l[b+7],l[b+8],l[b+9],l[b+10],l[b+11],l[b+12],l[b+13]],_=[h*w+u*x,h*A+u*x,h*w+u*E,h*A+u*E],R=[g*w+p*x,g*A+p*x,g*w+p*E,g*A+p*E];a(m,n,Math.min(..._)+y,Math.min(...R)+v,Math.max(..._)+y,Math.max(...R)+v)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let b=0;b+6<=d.length;b+=6)a(s[d[b]]||0,n,f[b+2],f[b+3],f[b+4],f[b+5])}return this.litIndex={slices:e,extents:r},this.litIndex}netLayers(e){return this.layerIndex||=vp(this.slices,this.operationNets||[],this.holeCentres||new Set),this.layerIndex.get(Number(e))||new Set}litFacingSlices(e,r=null){return new Set(this.copperBackToFront(r,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:r}=this.netIndex(),s=new Set;for(let a of e)for(let n of r.get(a)||[])s.add(n);return s}litExtent(e,r){let{extents:s}=this.netIndex(),a=null;for(let o of e){let c=s.get(o);c&&(a=a?[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[2],c[2]),Math.max(a[3],c[3])]:[...c])}if(!a)return null;let n=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((r?.[c]||0)+(r?.[l]||0));n=Math.min(n,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[a[0]/1e3,-a[3]/1e3,n,a[2]/1e3,-a[1]/1e3,i]}encodeNetOnTop(e,r,s,a={}){if(!this.stencil)return 0;this.context={...a,isolateNet:!0};let n=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(s,{oneFace:!0,only:a.litNets?this.litSlices(a.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),f=this.sliceRect(l,r);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,r,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,n,l,"blend",r,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),this.drawnLayers[c.layerId]=1,o+=1)}return e.setStencilReference(1),this.context=a,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let r=this.faintBySamples.get(e);if(!r){let s=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),a=ei(_c(this.renderer,e),this.renderer.format,!1,n=>n);r={};for(let[n,i]of Object.entries(a))s.has(n)&&(r[n]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,r)}return r}onTopTwin(e){this.onTopTwins||=new Map;let r=this.onTopTwins.get(e);return r||(r={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})},r.bindGroup=this.bindGroup(r),this.onTopTwins.set(e,r)),r}encodeSlice(e,r,s,a,n,i,o=s.walls){let c=this.drawnSlice(s),l=r===this.pipelines.pick?void 0:this.sliceRect(c,n);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,r,c,a,n,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,r){let s=this.viewport,a=this.viewMatrix;if(!s||!a||!e.bounds||this.context?.flat)return;let n=e.offsetLayers,i=n?n[0]:e.layerId,o=n?n[1]:e.layerId,c=.5*((r?.[i]||0)+(r?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,b=(e.zLow??e.z)+c,m=Math.min(l,d,f,b),h=Math.max(l,d,f,b),u=e.bounds,g=u[0]*.001,p=u[2]*.001,y=-u[1]*.001,v=-u[3]*.001,w=a[0],x=a[1],A=a[3],E=a[4],_=a[5],R=a[7],T=a[8],N=a[9],C=a[11],I=a[12],P=a[13],O=a[15],L=s.x,z=s.y,V=.5*s.width,q=.5*s.height,$=1/0,re=1/0,ee=-1/0,Y=-1/0;for(let Fe=0;Fe<8;Fe+=1){let Le=Fe&1?p:g,de=Fe&2?v:y,B=Fe&4?h:m,K=A*Le+R*de+C*B+O;if(!(K>1e-9))return;let W=1/K,te=L+((w*Le+E*de+T*B+I)*W+1)*V,ce=z+(1-(x*Le+_*de+N*B+P)*W)*q;te<$&&($=te),te>ee&&(ee=te),ce<re&&(re=ce),ce>Y&&(Y=ce)}let H=Math.max(L,Math.floor($-Xn)),ue=Math.max(z,Math.floor(re-Xn)),Se=Math.min(L+s.width,Math.ceil(ee+Xn)),ze=Math.min(z+s.height,Math.ceil(Y+Xn));return Se<=H||ze<=ue?null:{x:H,y:ue,width:Se-H,height:ze-ue}}encodeSliceIn(e,r,s,a,n,i,o=s.walls){this.writeSlice(s,n,i),e.setBindGroup(0,s.bindGroup);let c=r!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,r,s,a,n,c):this.encodeAddsOnly(e,r,s),a==="opaque"&&o&&this.encodeSlabWalls(e,r,s,n)}drawWallTiles(e,r,s,a,n,i,o,c){let l=this._frustumPlanes,d=o-i;if(!s||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(r,n,0,a);return}let f=this.viewMatrix,b=this.renderer.canvas,m=this.eye,h=-1,u=0;for(let g=0;g<s.length;g+=1){let p=s[g];Qn(l,p.x0,p.y0,i,p.x1,p.y1,o)||c>0&&Mp(f,b,m,p.x0,p.y0,i,p.x1,p.y1,o,d)<c||(h>=0&&h+u===p.first?u+=p.count:(u>0&&e.draw(r,u,0,h),h=p.first,u=p.count))}u>0&&e.draw(r,u,0,h)}wallPixels(e){let r=this.viewMatrix,s=this.renderer.canvas;if(!r||!this.extent||!s)return 1/0;if(this._wallPixelsMatrix===r&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[a,n]=this.extent,i=Mp(r,s,this.eye,a[0],a[1],a[2],n[0],n[1],n[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==r&&(this._wallPixelsMatrix=r,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let r=this.renderer?.canvas,s=r?.clientHeight>0?Math.max(1,r.height/r.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(ta,2.5*s):Math.max(ta,1.5*s):e==="skirt"?s>1?Math.max(ta,.85*s):ta:ta*s}encodeSlabWalls(e,r,s,a=null){let n=s.offsetLayers,i=n?n[0]:s.layerId,o=n?n[1]:s.layerId,c=.5*((a?.[i]||0)+(a?.[o]||0)),l=(s.zBottom??s.z)+c,d=(s.zTop??s.z)+c,f=d-l,b=this.wallMinPixels("region"),m=this.wallMinPixels("skirt");!s.regionTiles&&!s.skirtTiles&&this.wallPixels(f)<Math.min(b,m)||(this.stencil&&e.setStencilReference(0),s.regionEdges&&Number.isFinite(b)&&(e.setPipeline(r.regionWall),this.drawWallTiles(e,6,s.regionTiles,0,s.regionEdges,l,d,b)),s.skirtEdges&&Number.isFinite(m)&&(e.setPipeline(r.skirt),this.drawWallTiles(e,12,s.skirtTiles,s.regionEdges,s.skirtEdges,l,d,m)))}encodeAddsOnly(e,r,s){let a=s.shapeCount-s.subtractShapes;a&&(e.setPipeline(r.shapeAdd),e.draw(6,a,0,s.subtractShapes))}encodeStencilled(e,r,s,a="opaque",n=null,i=!1){let o=(c,l=fn[c].reference)=>{e.setPipeline(r[c]),e.setStencilReference(l)};this.encodeFill(e,s,o,a,n,i),a==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,r,s,a,n,i){if(!r||!i){e.draw(6,a,0,s);return}let o=-1,c=0;for(let l=0;l<r.length;l+=1){let d=r[l];Qn(i,d.x0,d.y0,n,d.x1,d.y1,n)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,r,s,a,n=null,i=!1){let o=a==="footprint",c=i?this._frustumPlanes:null,l=r.z||0;if(c&&n){let f=r.offsetLayers,b=f?f[0]:r.layerId,m=f?f[1]:r.layerId;l+=.5*((n[b]||0)+(n[m]||0))}r.subtractShapes&&!o&&(s("shapeMask"),this.drawShapeTiles(e,r.subtractShapeTiles,0,r.subtractShapes,l,c)),o||this.encodeBatches(e,r,!0,s,a,n,i);let d=r.shapeCount-r.subtractShapes;d&&(a==="opaque"?s("shapeAdd",r.mark?33:32):s({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[a]),this.drawShapeTiles(e,r.addShapeTiles,r.subtractShapes,d,l,c)),this.encodeBatches(e,r,!1,s,a,n,i)}encodeConformal(e,r,{low:s,foot:a},n,i,o){let c=[r,s,a,...n,...n.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=bS(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,r,{low:s,foot:a},n,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,r,{low:s,foot:a},n,i,o){let c=this.activeSet().color,l=A=>fn[A==="step"||A==="regionStep"?"coat":A],d=(A,E=l(A).reference)=>{e.setPipeline(c[A]),e.setStencilReference(E)},f=(A,E)=>{this.writeSlice(A,i,E),e.setBindGroup(0,A.bindGroup)},b=o(r),m=!this.context?.flat;f(a,b),this.encodeFill(e,a,d,"footprint",i,m),f(r,b),this.encodeFill(e,r,d,"mask",i,m),d("tintHigh"),e.draw(6),e.setBindGroup(0,a.bindGroup);let h=a.offsetLayers,u=h?h[0]:a.layerId,g=h?h[1]:a.layerId,p=.5*((i?.[u]||0)+(i?.[g]||0)),y=(a.zBottom??a.z??0)+p,v=(a.zTop??a.z??0)+p,w=this.wallMinPixels("region"),x=this.wallMinPixels("skirt");a.regionEdges&&Number.isFinite(w)&&(d("regionStep"),this.drawWallTiles(e,6,a.regionTiles,0,a.regionEdges,y,v,a.regionTiles?w:0)),a.skirtEdges&&Number.isFinite(x)&&(a.skirtTiles||this.wallPixels(v-y)>=x)&&(d("step"),this.drawWallTiles(e,12,a.skirtTiles,a.regionEdges,a.skirtEdges,y,v,x)),e.setBindGroup(0,r.bindGroup),d("tintHighCopper"),e.draw(6),d("clearLay"),e.draw(6),f(s,b),this.encodeFill(e,s,d,"mask",i,m),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let A of n){let E=o(A);f(A,E),this.encodeFill(e,A,d,"onFoot",i,m),d("clear"),e.draw(6);let _=this.twins.get(A)?.low;_&&(f(_,E),this.encodeFill(e,_,d,"offFoot",i,m),d("clear"),e.draw(6))}return e.setBindGroup(0,r.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+n.length}drawFanTiles(e,r,s,a){let n=r.tiles;if(!n||!a)return e.draw(r.vertexCount,1,r.firstVertex,0),r.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<n.length;l+=1){let d=n[l];Qn(a,d.x0,d.y0,s,d.x1,d.y1,s)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,r,s,a,n="opaque",i=null,o=!1){let c=r.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,d=r.z||0;if(l&&i){let f=r.offsetLayers,b=f?f[0]:r.layerId,m=f?f[1]:r.layerId;d+=.5*((i[b]||0)+(i[m]||0))}for(let f of r.batches){if(f.subtract!==s||!r.fans||(a("fan"),e.setVertexBuffer(0,r.fans),this.drawFanTiles(e,f,d,l)===0&&f.tiles&&l))continue;!s&&n==="opaque"&&(r.mark||r.role==="dielectric")&&(a("coverMark",r.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let m={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[n];a(s?"coverSubtract":m),e.draw(6,f.coverCount,0,f.firstCover),!s&&(f!==c||n==="footprint")&&(a("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*Sr),this.walls&&(e+=this.walls.count*ff);let r=new Set;for(let s of this.slices.flatMap(a=>a.plain?[a,a.plain]:[a]))for(let a of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])a&&r.add(a);for(let s of r)e+=s.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let r=new Map;for(let s of this.slices){if(s.role!=="dielectric"||!s.lowered)continue;r.has(s.lowered)||r.set(s.lowered,gp(s.lowered));let a=r.get(s.lowered);a&&(s.plain=this.uploadSlice({...s,lowered:a,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let r of this.onTopTwins?.values()||[])r.uniform.destroy();this.onTopTwins=null;for(let r of this.twins?.values()||[])for(let s of Object.values(r))s.uniform.destroy();this.twinBuffers?.forEach(r=>r.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let r of this.slices.flatMap(s=>s.plain?[s,s.plain]:[s]))for(let s of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])s&&e.add(s);for(let r of e)r.destroy();this.fieldCache?.clear(),this.slices=[]}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function pS({data:t,width:e,height:r}){let s=e+2,a=r+2,n=new Uint8Array(s*a);for(let i=0;i<r;i+=1)for(let o=0;o<e;o+=1)if(t[i*e+o])for(let c=0;c<3;c+=1)n.fill(1,(i+c)*s+o,(i+c)*s+o+3);return{data:n,width:s,height:a}}function bS(t){let e=null;for(let r of t){if(r===void 0)return;if(!r)continue;if(!e){e={...r};continue}let s=Math.min(e.x,r.x),a=Math.min(e.y,r.y);e={x:s,y:a,width:Math.max(e.x+e.width,r.x+r.width)-s,height:Math.max(e.y+e.height,r.y+r.height)-a}}return e}function gS(t){let e=mS(Array.from(t,Number));if(!e)return[0,0,-1,0];let r=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),s=r([0,0,1,0]),a=Math.hypot(s[0],s[1],s[2]);if(Math.abs(s[3])>1e-9*Math.max(a,1e-30))return[s[0]/s[3],s[1]/s[3],s[2]/s[3],1];let n=r([0,0,1,1]),i=r([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-n[l]/n[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function mS(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return r?e.map(s=>s/r):null}var Pc={Green:[20,51,36],Red:[181,19,21],Blue:[2,59,162],Purple:[32,2,53],Black:[11,11,11],White:[245,245,245],Yellow:[194,195,0]},Bc={copper:[184,115,50],silver:[213,213,213],tin:[160,160,160]},Fc=Object.freeze({soldermask:Object.freeze(Object.keys(Pc)),silkscreen:Object.freeze(Object.keys(Pc)),finish:Object.freeze(["ENIG","ENEPIG","HAL SnPb","HAL lead-free","Hard gold","Immersion tin","Immersion nickel","Immersion silver","Immersion gold","HT_OSP","OSP"])}),Oc={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},yS=[.62,.63,.65,1],vS=[.9,.9,.88,1],wS=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4},na=t=>[...t.map(e=>e/255),1];function Cp(t){let e=String(t||"").trim().toLowerCase(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(r){let s=[0,2,4].map(n=>parseInt(r[1].slice(n,n+2),16)),a=r[2]?parseInt(r[2],16)/255:Oc.green[3];return[...s.map(n=>+wS(n).toFixed(4)),+a.toFixed(4)]}return[...Oc[e]||Oc.green]}function Bp(t){let e=String(t||"").trim(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);if(r)return na([0,2,4].map(a=>parseInt(r[1].slice(a,a+2),16)));let s=Fc.silkscreen.find(a=>a.toLowerCase()===e.toLowerCase());return s?na(Pc[s]):[...vS]}function xS(t){let e=String(t||"").trim();return/OSP$/.test(e)?na(Bc.copper):/^HAL|(tin|nickel)$/.test(e)?na(Bc.tin):/silver$/.test(e)?na(Bc.silver):[...Aa.gold]}function ri(t){let e=String(t||"").trim();return/^not specified$/i.test(e)?"":e}function Pp(t){let e=r=>ri(t?.layers?.find(s=>s.name===r)?.color);return{front:e("F.SilkS"),back:e("B.SilkS")}}function Lc(t,e=null){let r=e?.soldermask||t?.maskColors?.front||"",s=e?.soldermask||t?.maskColors?.back||r,a=Pp(t);return{soldermask:{front:Cp(r),back:Cp(s)},paste:[...yS],silkscreen:{front:Bp(e?.silkscreen||a.front),back:Bp(e?.silkscreen||a.back)}}}function Fp(t,e=null){return xS(e?.finish||t?.settings?.copperFinish)}function jc(){return{soldermask:null,silkscreen:null,finish:null}}function Lp(t,e){let r=e?{...t}:jc();for(let[s,a]of Object.entries(Fc))e&&s in e&&(r[s]=a.includes(e[s])?e[s]:null);return r}function Op(t,e){let r=s=>(/^#[0-9a-f]{8}$/i.test(s)?s.slice(0,7):s)||"Not specified";return!t&&!e?null:r(t)===r(e)?r(t):`${r(t)} / ${r(e)}`}function jp(t,e){let r=t?.maskColors||{},s=Pp(t),a={soldermask:Op(ri(r.front),ri(r.back||r.front)),silkscreen:Op(s.front,s.back),finish:ri(t?.settings?.copperFinish)||null};return Object.fromEntries(Object.entries(Fc).map(([n,i])=>[n,{board:a[n],value:e[n],presets:[...i]}]))}function Dp(t,e=1536){if(!t||t.length<12)return null;let[r,s,a,n]=[1/0,1/0,-1/0,-1/0];for(let m=0;m+3<t.length;m+=4)r=Math.min(r,t[m],t[m+2]),a=Math.max(a,t[m],t[m+2]),s=Math.min(s,t[m+1],t[m+3]),n=Math.max(n,t[m+1],t[m+3]);let i=1;[r,s,a,n]=[r-i,s-i,a+i,n+i];let o=Math.max(Math.max(a-r,n-s)/e,.02),c=Math.max(1,Math.ceil((a-r)/o)),l=Math.max(1,Math.ceil((n-s)/o)),d=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let m=0;m+3<t.length;m+=4){let[h,u,g,p]=[t[m],t[m+1],t[m+2],t[m+3]];if(u===p)continue;let y=Math.max(0,Math.ceil((Math.min(u,p)-s)/o-.5)),v=Math.min(l-1,Math.floor((Math.max(u,p)-s)/o-.5));for(let w=y;w<=v;w+=1)f[w].push(m)}let b=[];for(let m=0;m<l;m+=1){let h=s+(m+.5)*o;b.length=0;for(let u of f[m]){let[g,p,y,v]=[t[u],t[u+1],t[u+2],t[u+3]];p<=h!=v<=h&&b.push(g+(h-p)/(v-p)*(y-g))}b.sort((u,g)=>u-g);for(let u=0;u+1<b.length;u+=2){let g=Math.max(0,Math.ceil((b[u]-r)/o-.5)),p=Math.min(c-1,Math.floor((b[u+1]-r)/o-.5));p>=g&&d.fill(1,m*c+g,m*c+p+1)}}return{data:d,width:c,height:l,originMm:[r,s],pitchMm:o}}function kS(t,e,r=0){let s=new Map((e||[]).map(a=>[Number(a.id),a]));for(let a of t||[]){let n=s.get(Number(a.layerId));if(a.kind!=="copper"||!n||!a.quantMin||!a.quantSize)continue;let i=a.quantSize[2]===1;return a.quantMin[2]+(i?0:a.quantSize[2]/2)-Number(n.z_mm||0)/1e3}return Number(r||0)/1e3}async function Uc({renderer:t,layers:e,colorFor:r,bytes:s,wasm:a,toleranceNm:n,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:f=null,netIds:b=null}){let m={},h=performance.now(),u=X=>{let ne=performance.now();m[X]=Math.round(ne-h),h=ne},g=l||await Ws(s,{wasm:a}),p=g.lowerSlice?g:null,y=async()=>p??=await Ws(s,{wasm:a});u("open");let v=kS(t.entries,e,c),{planned:w,unmatched:x}=Sh(g.header,e,v),A=new Map(e.map(X=>[Number(X.id),X])),E=performance.now(),_=[...new Set(w.map(X=>X.key))],R=n??Ar,T=new Map,N=d?{cacheKey:d.cacheKey,wasmKey:qr(),toleranceNm:R}:null;if(N){let X=_.filter(ne=>!T.has(ne));for(let[ne,ft]of await Qs(d.store,N,X))T.set(ne,ft);m.cached=_.filter(ne=>T.has(ne)).length}let C=_.filter(X=>!T.has(X)),I=ip(g.header),P=new Set,O=N&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:N,writes:[],adopt(X,ne){d.store.adopt(Gn(N.cacheKey,N.wasmKey,N.toleranceNm,X),ne),P.add(X)}}:null,L=C.length?f?await f.lower(C,R,I,O):await dp(s,C,R,a??qs(),{weights:I}):new Map;m.lowerIn=C.length?L?"workers":"main":"none";let z=new Map;for(let X of C){let ne=L?.get(X);z.set(X,ne||(await y()).lowerSlice(X,n)),T.set(X,ne?Kn(ne):z.get(X))}let V=w.map(X=>({...X,color:X.role==="copper"?r(A.get(X.layerId)):X.color||[1,1,1,1],lowered:T.get(X.key)})),q=bp(V),$=q.map(([X,ne])=>qn(X,ne)),re=N?await Qs(d.store,N,$):new Map,ee=q.filter((X,ne)=>!re.has($[ne])),Y=ee.length&&f?await f.steps(ee.map(([X,ne])=>[ne.lowered,X.lowered]),O,ee.map(([X,ne])=>qn(X,ne))):[],H=new Map;ee.forEach(([X,ne],ft)=>{Y[ft]&&H.set(qn(X,ne),Y[ft])}),q.forEach(([X],ne)=>{let ft=H.get($[ne]);X.step=re.get($[ne])||ft&&Kn(ft)||null}),m.steps=`${re.size} cached, ${H.size} in workers, ${q.length-re.size-H.size} here`;let ue=X=>!!L?.get(X)||H.has(X),Se=new Map([...z,...H].filter(([X])=>!(O&&ue(X)))),ze=N&&Se.size?xc(d.store,N,Se):Promise.resolve(),Fe=performance.now()-E;u("lower");let Le=(X=null)=>(X?.destroy(),p&&p!==g&&p.free(),l||g.free(),null);if(await pr.prewarm(t),t.disposed)return Le();let de=new pr(t);de.setSlices(V),u("slices");let B=V.find(X=>X.role==="dielectric"&&X.lowered?.contourEdges?.length)?.lowered.contourEdges,K=Dp(B),W=await g.barrels();if(t.disposed)return Le(de);de.setBarrels(Eh(g.header,W,V,B)),de.holeCentres=yp(W.floats,Hs),de.setBoardClipMask(K),u("barrels");let te=new Set;for(let X=0;X<W.words.length;X+=hr)te.add(W.words[X]);de.edgePlated=!!g.header.stack?.edge_plating,de.setWalls(Ah(V,T,e,v)),u("walls");let ce=b?null:await g.netIndices?.();if(t.disposed)return Le(de);let Je=b||_h(ce?{header:g.header,netIndices:()=>ce}:g,i);de.setOperationNets(Je),u("nets");let wt=Promise.resolve();if(N){let X=ce?xc(d.store,N,new Map([[Js,rp(g.header,W,ce)]])):Promise.resolve(),ne=O?[...z.keys(),...H.keys()].filter(ue):[];wt=Promise.all([ze,X,...O?.writes||[]]).then(()=>{if(ne.every(ft=>P.has(ft)))return np(d.store,N)})}let jt=new Map;for(let X of o||[])X?.sourceUid&&(jt.has(X.sourceUid)||jt.set(X.sourceUid,[]),jt.get(X.sourceUid).push(X));return u("features"),p&&p!==g&&p.free(),{cacheWrites:wt,pack:g,analytic:de,unmatched:x,lowerMs:Fe,timings:m,zOffset:v,operations:Wr(g.header),overlay:null,netIds:Je,featuresBySource:jt,barrelOperations:te,barrelWords:W.words,lowered:T}}async function si(t,e){let r=(await t.pack.binding(e))?.source_uid,s=r?t.featuresBySource?.get(r)||[]:[],a=t.netIds?.[e]||0,n=s.find(i=>Number(i.netId)===a)||s[0];return n?Number(n.id):0}async function zc(t,e,r){let s=bs+e;if(r.features.has(s))return s;let a=await t.pack.binding(e);if(!a)return 0;let n=String(a.refdes||""),i=String(a.pad_number||"");if(n&&!i)return Number(r.componentFeatures.get(n)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(r.features.set(s,{id:s,kind:String(a.source_kind||"copper"),...n?{designator:n}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(a.source_uid||""),bounds:null}),s)}function Gp(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let r=fc(e.values,t.operations),s=e.range||Xr(r);t.analytic.setOperationValues(r,s),t.overlay={...e,values:r,range:s}}else if(e.kind==="field_tiles"){let r=Mh(e.tiles),s=e.range||Xr([...r.values()].flatMap(a=>[...Xr(a.values)]));t.analytic.setFieldRasters(r,s),t.overlay={...e,range:s,slices:[...r.keys()]}}else if(e.kind==="field_grid"){let r=Cn(e.grid),s=e.range||Xr([...r.values()].flatMap(n=>[...Xr(n.values)])),a=e.values?fc(e.values,t.operations):null;t.analytic.setFieldRasters(r,s,a),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:s,slices:[...r.keys()],barrels:a,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Dc(t,e,r=!1){let[s,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/a-.5,o=(g,p)=>g<0||p<0||g>=t.width||p>=t.height?NaN:t.values[p*t.width+g],[c,l]=[Math.floor(n),Math.floor(i)],[d,f]=[n-c,i-l],b=o(c,l),m=o(c+1,l),h=o(c,l+1),u=o(c+1,l+1);return[b,m,h,u].every(Number.isFinite)?(b*(1-d)+m*d)*(1-f)+(h*(1-d)+u*d)*f:r?NaN:o(Math.floor(n+.5),Math.floor(i+.5))}function SS(t,e,r){let[s,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/a-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-r+1;l<=Math.floor(i)+r;l+=1)for(let d=Math.floor(n)-r+1;d<=Math.floor(n)+r;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let f=t.values[l*t.width+d],b=(d-n)**2+(l-i)**2;Number.isFinite(f)&&b<c&&([o,c]=[f,b])}return o}function Kp(t){let e=new Map;for(let r of t.analytic.slices){if(!r.field||!(r.role===void 0||r.role==="copper"))continue;let s=e.get(r.layerId);(!s||r.z>s.z)&&e.set(r.layerId,r)}return[...e.values()].map(r=>({slice:r,key:r.key,layerId:r.layerId,cells:r.field.values.reduce((s,a)=>s+(Number.isFinite(a)?1:0),0)}))}function Vp(t,e){if(!e)return 0;let r=(t||[]).find(s=>s?.name===e)||(t||[]).find(s=>(s?.aliases||[]).includes(e));return r&&Number(r.id)||0}var Up=48,MS=70,zp=2e-6,ES=.95;function AS(t,e,r,{spacingMm:s=null,floor:a=.001,density:n=MS,width:i=.07,minLength:o=.3}={}){let c=t.filter(v=>v.role==="copper"&&e.has(v.key)&&r.has(v.key)&&v.face===(v.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((v,w)=>[Math.min(v[0],w.bounds[0]),Math.min(v[1],w.bounds[1]),Math.max(v[2],w.bounds[2]),Math.max(v[3],w.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=s||Math.max(l[2]-l[0],l[3]-l[1])/n,f=[];for(let v of c){let[w,x]=[e.get(v.key),r.get(v.key)],[A,E,_,R]=v.bounds;for(let T=l[0]+Math.ceil((A-l[0])/d)*d+d/2;T<=_;T+=d)for(let N=l[1]+Math.ceil((E-l[1])/d)*d+d/2;N<=R;N+=d){let C=Dc(w,[T,N],!0),I=Dc(x,[T,N],!0),P=Math.hypot(C,I);P>0&&f.push({face:v,x:T,y:N,jx:C,jy:I,size:P})}}let b=f.map(v=>v.size).sort((v,w)=>v-w),m=b.length?b[b.length-1]:0,h=b.length?b[Math.min(b.length-1,Math.floor(ES*b.length))]:0,u=f.filter(v=>v.size>=a*h),g=new ArrayBuffer(u.length*Up),p=new Float32Array(g),y=new Uint32Array(g);return u.forEach((v,w)=>{let x=w*(Up/4),[A,E]=v.face.offsetLayers||[v.face.layerId,v.face.layerId],_=v.face.bottom?-zp:zp,R=Math.min(1,v.size/h),T=.9*d*(o+(1-o)*Math.sqrt(R))/1e3;p.set([v.x/1e3,-v.y/1e3,v.face.z+_,i*d/1e3,v.jx/v.size,-v.jy/v.size,T,R],x),y.set([A,E,0,0],x+8)}),{data:g,count:u.length,spacingMm:d,max:m,reference:h}}function Gc(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let r=t.analytic.style,s=AS(t.analytic.slices,Cn(e.x),Cn(e.y),{density:r.arrowDensity,width:r.arrowWidth,minLength:r.arrowMinLength});return t.analytic.setArrows(s),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:s.max,reference:s.reference,spacingMm:s.spacingMm},{count:s.count,max:s.max,reference:s.reference,spacingMm:s.spacingMm}}function Hp(t,e){let r=t.analytic.style,s=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(n=>r[n]!==s[n])&&t.vectorInput&&Gc(t,t.vectorInput),s}function qp(t,e){for(let r of t?.chunks||[]){let s=Number(r.first_operation_index);if(e>=s&&e<s+Number(r.operation_count||0))return r.slice_key}return null}function ai(t,e,r,s=null,a=null,n=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||s&&o.key!==s||a&&!a.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((r?.[c]||0)+(r?.[l]||0)),f=(d-e.origin[2])/e.direction[2];if(!s&&!(f>0)||i&&f>=i.t)continue;let b=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],d],m=[b[0]*1e3,-b[1]*1e3],h=Dc(o.field,m);!Number.isFinite(h)&&n>0&&(h=SS(o.field,m,n)),Number.isFinite(h)&&(i={t:f,value:h,sliceKey:o.key,boardMm:m,world:b})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function Kc(t,e,r=null){let s=t.overlay,a=s?.kind==="operation_values"?s.values[e]:s?.barrels?.[e],n=s?.kind!=="operation_values"&&Number.isFinite(a)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=s?.kind==="operation_values"||n?a:r?.value;return n&&(r={...r,sliceKey:"via barrel"}),{operationIndex:e,featureId:await si(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:s.quantity,units:s.units}:{},...r?{sliceKey:r.sliceKey,boardMm:r.boardMm,world:r.world}:{}}}async function Wp({pack:t,barrelOperations:e}){let r=[...e],s=await Promise.all(r.map(a=>Promise.resolve().then(()=>t.binding(a)).catch(()=>null)));return new Set(r.filter((a,n)=>s[n]?.source_kind==="via"))}async function Xp(t,e){let r=t.netIds;if(typeof t.pack?.netParts=="function"){let n=0;for(let o=0;o<r.length;o+=1)r[o]===e&&(n+=1);if(!n)return new Set;let i=new Uint32Array(n);for(let o=0,c=0;o<r.length;o+=1)r[o]===e&&(i[c++]=o);try{return new Set(await t.pack.netParts(i))}catch{return new Set}}let s=[];for(let n=0;n<r.length;n+=1)r[n]===e&&s.push(Promise.resolve().then(()=>t.pack.binding(n)).catch(()=>null));let a=new Set;for(let n of await Promise.all(s))n?.refdes&&n.pad_number!==void 0&&n.pad_number!==""&&a.add(String(n.refdes));return a}var _S=2048,TS=.22,$p=2,Yp=1024,Jp=160;function IS(t,e,r){let s=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),a=new Int32Array(e*r),n=0,i=0;for(let o=0;o<s.length;o+=1)Number.isFinite(s[o])&&(a[i++]=o);for(;n<i;){let o=a[n++],c=o%e,l=(o-c)/e;for(let[d,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||f<0||d>=e||f>=r)continue;let b=f*e+d;Number.isFinite(s[b])||(s[b]=s[o],a[i++]=b)}}return s}function RS(t,e,r){let[s,a,n,i]=t,o=(n-s)/1e3,c=(i-a)/1e3,l=(s+n)/2e3,d=-(a+i)/2e3,f=r-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*d/c,-e/f,1])}function NS(t,e=_S){let r=t[2]-t[0],s=t[3]-t[1],a=e/Math.max(r,s,1e-9);return[Math.max(1,Math.round(r*a)),Math.max(1,Math.round(s*a))]}var CS=`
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
`,ni=`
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
`,Mt=64,BS=`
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
${ni.slice(ni.indexOf("fn cell("),ni.indexOf("struct ReliefOut"))}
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
`,OS=`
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
`,ii=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:Jp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(Jp),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:ni.replace("PALETTE",OS).replace("PATCH_SIZE",String(Mt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:BS});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=Mt+1,r=new Uint16Array(Mt*Mt*6),s=0;for(let a=0;a<Mt;a+=1)for(let n=0;n<Mt;n+=1){let i=a*e+n;r.set([i,i+1,i+e,i+e,i+1,i+e+1],s),s+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:r.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,r),this.patchIndexBuffer}computeGrid(){let[e,r]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*r*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let s=this.gridPipeline(),a=this.device.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),n=this.device.createCommandEncoder(),i=n.beginComputePass({label:"relief-grid"});i.setPipeline(s),i.setBindGroup(0,a),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(r/8)),i.end(),this.device.queue.submit([n.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:CS});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:r,netId:s=0,heightShare:a=TS}={}){let n=this.maskKey,i=this.mask&&n?.slices===this.analytic.slices&&n.nets===this.analytic.netsBuffer&&n.layer===e?.layerId&&n.net===s,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,f]=NS(l);if(o)this.mask=o;else{let y=this.renderMask(e.layerId,l,d,f);this.mask=this.filterMask(y,d,f,s),y.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:s}}let b=IS(c.values,c.width,c.height),m=Float32Array.from(b,y=>Number.isFinite(y)?y:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},m,{bytesPerRow:c.width*4},[c.width,c.height]);let[h,u]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],g=Math.max(l[2]-l[0],l[3]-l[1])/1e3,p=[Math.min(Yp,Math.max(2,Math.ceil((l[2]-l[0])/h*$p)+1)),Math.min(Yp,Math.max(2,Math.ceil((l[3]-l[1])/u*$p)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=g*a,this.grid=p,this.vertexCount=(p[0]-1)*(p[1]-1)*6,this.params={field:c,pitch:[h,u],range:r||[0,1]},this.computeGrid(),this.patches=Math.ceil((p[0]-1)/Mt)*Math.ceil((p[1]-1)/Mt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let r=this.analytic.slices.filter(n=>n.layerId===e.layerId&&(n.role===void 0||n.role==="copper")),s=(r.length?r:[e]).map(n=>n.bounds),a=.05;return[Math.min(...s.map(n=>n[0]))-a,Math.min(...s.map(n=>n[1]))-a,Math.max(...s.map(n=>n[2]))+a,Math.max(...s.map(n=>n[3]))+a]}renderMask(e,r,s,a){let{analytic:n,renderer:i,device:o}=this,c=n.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,f=RS(r,l,d),b=o.createTexture({label:"relief-pick",size:[s,a],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),m=o.createTexture({label:"relief-pick-depth",size:[s,a],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),h={view:m.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(h,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=o.createCommandEncoder(),g=u.beginRenderPass({colorAttachments:[{view:b.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:h}),p=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&g.setStencilReference(1),n.encodeInto(g,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=p}return g.end(),o.queue.submit([u.finish()]),m.destroy(),b}filterMask(e,r,s,a){let{device:n}=this,i=n.createTexture({label:"relief-mask",size:[r,s],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=n.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});n.queue.writeBuffer(o,0,new Uint32Array([a>>>0,0,0,0]));let c=this.netPipeline(),l=n.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=n.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),n.queue.submit([d.finish()]),o.destroy(),i}encode(e,r){return this.ready?(this.writeUniform(r),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(Mt*Mt*6,this.patches),1):0}writeUniform(e){let r=new Float32Array(this.scratch),s=new Uint32Array(this.scratch);r.set(e,0),r.set(this.boundsMm,16),r.set(this.params.field.originMm,20),r.set(this.params.pitch,22),s[24]=this.params.field.width,s[25]=this.params.field.height,s[26]=this.grid[0],s[27]=this.grid[1],r.set(this.params.range,28),r[30]=this.base,r[31]=this.height,r.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,r,s,a]=this.boundsMm;return[e/1e3,-a/1e3,this.base,s/1e3,-r/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var PS="PRSMSH01",FS="prism.sim.mesh-pack",LS=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Zp(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let r=0;r<8;r+=1)if(e[r]!==PS.charCodeAt(r))return!1;return!0}async function jS(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Zp(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let r=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(r).arrayBuffer()}function DS(t){let e=new Uint8Array(t);if(!Zp(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let r=new DataView(t).getUint32(8,!0),s=JSON.parse(new TextDecoder().decode(e.subarray(12,12+r)));if(s.schema!==FS)throw new Error(`unexpected schema ${s.schema}`);if(s.version!=="a0")throw new Error(`unsupported mesh pack version ${s.version}`);let a=Math.ceil((12+r)/8)*8,n=(x,A,E,_)=>{let R=Number(A?.offset);if(!Number.isInteger(R)||R<0||R%8)throw new Error(`${_}: offset ${A?.offset} is not 8-aligned`);let T=a+R+E*x.BYTES_PER_ELEMENT;if(T>t.byteLength)throw new Error(`${_}: runs past the data (${T} > ${t.byteLength})`);return new x(t,a+R,E)},i=ia(s.nodes,"nodes"),o=s.triangles||!s.quads?ia(s.triangles,"triangles"):0,c=s.quads?ia(s.quads,"quads"):0,l=o+c,d=n(Int32Array,s.nodes,i*2,"nodes"),f=s.triangles?n(Uint32Array,s.triangles,o*3,"triangles"):new Uint32Array(0);oi(f,i,"triangles");let b=c?n(Uint32Array,s.quads,c*4,"quads"):new Uint32Array(0);oi(b,i,"quads");let m=(x,A)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${A} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:n(Float32Array,x,l,`${A} ${x.name}`)}},h=(x,A)=>{let E=ia(x.piece_vertices,`${A} piece_vertices`),_=ia(x.piece_triangles,`${A} piece_triangles`),R={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:n(Int32Array,x.piece_vertices,E*2,`${A} piece_vertices`),triangles:n(Uint32Array,x.piece_triangles,_*3,`${A} piece_triangles`),element:n(Uint32Array,x.piece_element,_,`${A} piece_element`),piece:x.piece_id?n(Uint32Array,x.piece_id,_,`${A} piece_id`):null,pieceCount:_,vertexCount:E};return oi(R.triangles,E,`${A} piece_triangles`),oi(R.element,l,`${A} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(R.exactAreaNm2=Number(x.exact_area_nm2)),R.fields=(x.element_fields||[]).map(T=>m(T,`${A} element field`)),R.elementBase=0,R},u=(s.layers||[]).map((x,A)=>h(x,`layers[${A}] (${x.slice_key}, ${x.net_key})`)),g=s.domain?h({slice_key:"",net_key:"",...s.domain},"domain"):null,p=(s.element_fields||[]).map(x=>m(x,"element field")),y=new Uint32Array(l+1);for(let x=0;x<l;x+=1)y[x+1]=y[x]+(x<o?3:4);let v=new Uint32Array(f.length+b.length);v.set(f,0),v.set(b,f.length);let w=[...new Set(u.map(x=>x.sliceKey))];return{header:s,buffer:t,dataStart:a,nodes:d,triangles:f,quads:b,corners:v,cornerStart:y,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:s.group==null?null:String(s.group),edgeRanges:w.map(x=>({sliceKey:x,first:0,count:l})),layers:u,domain:g,fields:p,markers:(s.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function ia(t,e){let r=Number(t?.count);if(!Number.isInteger(r)||r<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return r}function oi(t,e,r){for(let s=0;s<t.length;s+=1)if(t[s]>=e)throw new Error(`${r}: index ${t[s]} at ${s} is out of range (${e})`)}async function eb(t){return DS(await jS(t))}function Qp(t){let e=1/0,r=-1/0;for(let s=0;s<t.length;s+=1){let a=t[s];a<e&&(e=a),a>r&&(r=a)}return e<=r?[e,r]:null}function US(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:r}=t,s=0;for(let a=0;a+2<r.length;a+=3){let n=2*r[a],i=2*r[a+1],o=2*r[a+2];s+=Math.abs((e[i]-e[n])*(e[o+1]-e[n+1])-(e[o]-e[n])*(e[i+1]-e[n+1]))}return s*5e-13}function tb(t,e){let{header:r}=t;return{key:e,label:r.label??"",run:r.run??null,pass:r.pass??null,kind:r.kind??null,bundleSha256:r.bundle_sha256??null,producer:r.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((s,a)=>s+a.pieceCount,0),layers:t.layers.map(s=>({sliceKey:s.sliceKey,netKey:s.netKey,pieceTriangles:s.pieceCount,areaMm2:US(s),fields:(s.fields||[]).map(a=>a.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:oa(t),markers:t.markers.length,summary:r.summary??null}}function Jr(t,e){return t.fields.find(r=>r.name===e)||null}function rb(t,e,{count:r=20,order:s=null}={}){let a=Jr(t,e),n=(s||LS[e]||"descending")==="ascending",i=a?[{values:a.values,base:0,layer:null}]:VS(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(n?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,r))}function sb(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function ab(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function zS(t,e){return ab(t,e).map(r=>[t.nodes[r*2],t.nodes[r*2+1]])}function Hc(t,e){if(!(e>=0&&e<t.elementCount))return null;let r=zS(t,e),s={};for(let l of t.fields){let d=l.values[e];s[l.name]=Number.isFinite(d)?d:null}let a=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(b=>[b.name,Number.isFinite(b.values[d])?b.values[d]:null]));Object.values(f).some(b=>b!==null)&&a.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let n=r.map(l=>l[0]),i=r.map(l=>l[1]),o=l=>l.reduce((d,f)=>d+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:ab(t,e),cornersMm:r.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(n),o(i)],boundsMm:[Math.min(...n)/1e6,Math.min(...i)/1e6,Math.max(...n)/1e6,Math.max(...i)/1e6],fields:s,...a.length?{layers:a}:{},units:Object.fromEntries(oa(t).map(l=>[l.name,l.unit]))}}function Vc(t,e,r,s,a,n){return(r-t)*(n-e)-(s-e)*(a-t)}function nb(t,e,r,s,a,n,i,o){let c=Vc(t,e,r,s,i,o),l=Vc(r,s,a,n,i,o),d=Vc(a,n,t,e,i,o),f=c<0||l<0||d<0,b=c>0||l>0||d>0;return!(f&&b)}function GS(t,e,r,s){let a=1/0,n=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<a&&(a=t[x]),t[x]>i&&(i=t[x]),t[x+1]<n&&(n=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(a<=i)||!s)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-a),l=Math.max(1,o-n),d=Math.max(1,Math.sqrt(c*l*2/s)),f=Math.min(4096,Math.max(1,Math.ceil(c/d))),b=Math.min(4096,Math.max(1,Math.ceil(l/d))),m=c/f,h=l/b,u=new Int32Array(s*4),g=new Uint32Array(f*b+1),p=(x,A,E,_)=>Math.min(_-1,Math.max(0,Math.floor((x-A)/E)));for(let x=0;x<s;x+=1){let A=1/0,E=1/0,_=-1/0,R=-1/0;for(let P=r[x];P<r[x+1];P+=1){let O=t[e[P]*2],L=t[e[P]*2+1];O<A&&(A=O),O>_&&(_=O),L<E&&(E=L),L>R&&(R=L)}let T=p(A,a,m,f),N=p(_,a,m,f),C=p(E,n,h,b),I=p(R,n,h,b);u.set([T,N,C,I],x*4);for(let P=C;P<=I;P+=1)for(let O=T;O<=N;O+=1)g[P*f+O+1]+=1}for(let x=1;x<g.length;x+=1)g[x]+=g[x-1];let y=g.slice(),v=g.slice(0,f*b),w=new Uint32Array(y[f*b]);for(let x=0;x<s;x+=1){let[A,E,_,R]=u.subarray(x*4,x*4+4);for(let T=_;T<=R;T+=1)for(let N=A;N<=E;N+=1)w[v[T*f+N]++]=x}return{x0:a,y0:n,sx:m,sy:h,nx:f,ny:b,start:y,cells:w}}function ib(t,e,r,s=null){t.grid??=GS(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:a,nodes:n,corners:i,cornerStart:o}=t;if(!a.nx)return-1;let c=(e-a.x0)/a.sx,l=(r-a.y0)/a.sy;if(!(c>=0&&l>=0&&c<=a.nx&&l<=a.ny))return-1;let d=Math.min(a.ny-1,Math.floor(l))*a.nx+Math.min(a.nx-1,Math.floor(c));for(let f=a.start[d];f<a.start[d+1];f+=1){let b=a.cells[f],m=o[b],h=i[m]*2;for(let u=m+1;u+1<o[b+1];u+=1){let g=i[u]*2,p=i[u+1]*2;if(nb(n[h],n[h+1],n[g],n[g+1],n[p],n[p+1],e,r)&&(!s||s(b)))return b}}return-1}function KS(t,e){if(t.byElement)return t.byElement;let r=new Uint32Array(e+1);for(let n=0;n<t.pieceCount;n+=1)r[t.element[n]+1]+=1;for(let n=1;n<r.length;n+=1)r[n]+=r[n-1];let s=r.slice(0,e),a=new Uint32Array(t.pieceCount);for(let n=0;n<t.pieceCount;n+=1)a[s[t.element[n]]++]=n;return t.byElement={start:r,items:a},t.byElement}function ob(t,e,r,s,a){let{start:n,items:i}=KS(e,t.elementCount),o=e.vertices;for(let c=n[r];c<n[r+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,b=e.triangles[l*3+2]*2;if(nb(o[d],o[d+1],o[f],o[f+1],o[b],o[b+1],s,a))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function cb(t){let e=[];for(let r of[...t.layers.map(s=>s.sliceKey),...t.markers.flatMap(s=>s.sliceKeys)])e.includes(r)||e.push(r);return e}function lb(t){return[...new Set(t.layers.map(e=>e.netKey))]}function db(t){if(t.length===1)return t[0].pack;let e=t.reduce((p,{pack:y})=>p+y.nodeCount,0),r=t.reduce((p,{pack:y})=>p+y.elementCount,0),s=t.reduce((p,{pack:y})=>p+y.corners.length,0),a=new Int32Array(e*2),n=new Uint32Array(s),i=new Uint32Array(r+1),o=[];for(let{pack:p}of t)for(let y of p.fields)o.some(v=>v.name===y.name)||o.push({name:y.name,unit:y.unit});let c=o.map(({name:p,unit:y})=>({name:p,unit:y,values:new Float32Array(r).fill(NaN)})),l=[],d=[],f=[],b=[],m=0,h=0,u=0;for(let{key:p,pack:y}of t){a.set(y.nodes,m*2);for(let v=0;v<y.corners.length;v+=1)n[u+v]=y.corners[v]+m;for(let v=0;v<y.elementCount;v+=1)i[h+v+1]=u+y.cornerStart[v+1];for(let v of y.fields)c.find(w=>w.name===v.name).values.set(v.values,h);for(let v of y.layers){let w=new Uint32Array(v.element.length);for(let x=0;x<w.length;x+=1)w[x]=v.element[x]+h;l.push({...v,element:w,elementBase:h+v.elementBase,byElement:void 0,source:p})}d.push(...y.markers);for(let v of y.edgeRanges)f.push({...v,first:v.first+h});b.push({key:p,elementBase:h,elementCount:y.elementCount}),m+=y.nodeCount,h+=y.elementCount,u+=y.corners.length}let g=t[0].pack;return{header:{...g.header,label:g.header.group?`group ${g.header.group}`:g.header.label},nodes:a,corners:n,cornerStart:i,nodeCount:e,elementCount:r,group:g.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:d,sources:b}}function VS(t,e){return t.layers.map(r=>({layer:r,field:r.fields?.find(s=>s.name===e)||null})).filter(r=>r.field)}function oa(t){let e=t.fields.map(r=>({name:r.name,unit:r.unit,scope:"element",range:Qp(r.values)}));for(let r of t.layers)for(let s of r.fields||[]){let a=e.find(i=>i.name===s.name),n=Qp(s.values);a?a.scope==="layer"&&n&&(a.range=a.range?[Math.min(a.range[0],n[0]),Math.max(a.range[1],n[1])]:n):e.push({name:s.name,unit:s.unit,scope:"layer",range:n})}return e}var HS=2e-6,qS=3e-6,ub=3e38,ci=4294967295,fb=192,Wc=lt,qc=48,WS=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:_r.fieldColormap,range:null,threshold:null});function Qr(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function hb(t={},e=WS,r=null){let s={...e,...t||{}};if(Ys(s.colormap),Qr(s.edgeColor),Qr(s.highlight),Qr(s.copperEdgeColor),s.edges===!0&&(s.edges="copper"),s.edges===!1&&(s.edges="off"),!["off","copper","all"].includes(s.edges))throw new TypeError(`edges must be off, copper or all, not ${s.edges}`);if(!["layers","domain","none"].includes(s.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${s.pieces}`);for(let a of["edgeWidth","edgeFadePx"]){if(!(Number(s[a])>=0&&Number(s[a])<=32))throw new RangeError(`${a} must be in [0, 32]`);s[a]=Number(s[a])}if(s.edgeOpacity=Math.min(1,Math.max(0,Number(s.edgeOpacity))),s.range!=null&&!(Array.isArray(s.range)&&s.range.length===2&&s.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(s.threshold!=null){let{value:a,hide:n="below",field:i=null}=s.threshold;if(!Number.isFinite(Number(a)))throw new TypeError("threshold.value must be a number");if(n!=="below"&&n!=="above")throw new TypeError("threshold.hide is below or above");s.threshold={value:Number(a),hide:n,field:i??null}}if(r){for(let a of[s.colorBy,s.threshold&&(s.threshold.field??s.colorBy)])if(a&&!oa(r).some(n=>n.name===a))throw new Error(`the mesh pack has no element field ${a}`);if(s.threshold&&!(s.threshold.field??s.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return s}function XS(t){let e=Dr[t%Dr.length],r=[.86,.87,.88];return e.map((s,a)=>s*.3+r[a]*.7)}function $S(t,e){let r=new Map;for(let s of t){let a=(e||[]).filter(d=>d.key===s&&(d.role===void 0||d.role==="copper"));if(!a.length)continue;let n=a[0],i=!!n.bottom,o=i?-1:1,c=i?n.zBottom??Math.min(...a.map(d=>d.z)):n.zTop??Math.max(...a.map(d=>d.z)),l=0;if(n.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));r.set(s,{layerId:Number(n.layerId),face:c,sign:o,coat:l})}return r}var YS=`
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

const PALETTE = ${Wc}u;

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
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${lt-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${lt-1}u);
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
`,JS={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},li=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=hb(),this.selected=-1,this.viewScratch=new ArrayBuffer(fb),this.view=this.device.createBuffer({label:"mesh-view",size:fb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([ub,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=$r(this.style.colormap,lt)}get shown(){return!!this.pack}storage(e,r){let s=this.device.createBuffer({label:r,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(s,0,e.buffer,e.byteOffset,e.byteLength),s}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:r}=this,s=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:s});let a=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),n=e.createShaderModule({label:"mesh",code:YS}),i=(o,c,l,{blend:d=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:a,vertex:{module:n,entryPoint:c},fragment:{module:n,entryPoint:l,targets:[{format:r.format,...d?{blend:JS}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:r.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=cb(e);let r=lb(e),s=u=>(this.buffers.push(u),u);this.nodes=s(this.storage(e.nodes,"mesh-nodes"));let a=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);a.set(e.cornerStart,0),a.set(e.corners,e.cornerStart.length),a.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=s(this.storage(a,"mesh-element-data"));let n=QS(e);this.outlineStart=n.start,this.outlineCorners=s(this.storage(n.corners,"mesh-outline-corners")),this.outlineOwners=s(this.storage(n.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(u=>({slot:this.slices.indexOf(u.sliceKey),first:n.start[u.first]*3,count:(n.start[u.first+u.count]-n.start[u.first])*3}));let i=e.layers.map(u=>({...u,tint:XS(r.indexOf(u.netKey))}));if(e.domain)for(let u of this.slices)i.push({...e.domain,sliceKey:u,tint:[.78,.79,.8],domain:!0});let o=i.reduce((u,g)=>u+g.vertices.length,0),c=i.reduce((u,g)=>u+g.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let b=0,m=0;for(let u of i){l.set(u.vertices,b);let g=b/2;for(let y=0;y<u.triangles.length;y+=1)d[m+y]=u.triangles[y]+g;let p=ZS(u,e);for(let y=0;y<u.element.length;y+=1)f[m/3+y]=(u.element[y]|p[y]<<29)>>>0;this.layers.push({sliceKey:u.sliceKey,tint:u.tint,domain:!!u.domain,fields:u.domain?[]:u.fields||[],elementBase:u.elementBase||0,first:m,count:u.triangles.length}),b+=u.vertices.length,m+=u.triangles.length}this.pieceVertices=s(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=s(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=s(this.storage(f,"mesh-piece-owners"));let h=[];for(let u of e.markers)for(let g of u.sliceKeys)h.push(u.x*1e-9,-u.y*1e-9,u.radius*1e-9,this.slices.indexOf(g));this.ringCount=h.length/4,this.rings=s(this.storage(Float32Array.from(h),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(qc/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=s(this.device.createBuffer({label:"mesh-table",size:Wc*16+Math.max(qc,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let r=hb(e,this.style,this.pack),s=r.colormap!==this.style.colormap;return this.style=r,s&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=$r(this.style.colormap,lt),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let r=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],s=r.reduce((o,{field:c})=>o+c.values.length,0),a=new Float32Array(s+4).fill(ub),n=new Map,i=0;for(let{field:o,layer:c}of r){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(a[i+l]=o.values[l]);n.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(a,"mesh-values"),bases:n,vertexBase:s},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,r){return(r?this.values?.bases.get(`${e}:${r}`):void 0)??ci}scopeOf(e){return!e||!this.pack?null:Jr(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:r}=this.style;return!e||!this.pack?[0,1]:r||oa(this.pack).find(s=>s.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:r}=this.style;return e?e.field??r:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let r=(s,a,n)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,s,a,n,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:r(this.nodes,this.outlineCorners,this.outlineOwners),pieces:r(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=$S(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(r=>!e.has(r))}sliceZ(e,r,s=!0){let a=this.slicePlacements().get(e);if(!a)return null;let n=r?.[a.layerId]||0;return a.face+n+a.sign*(a.coat+(s?qS:HS))}sliceShown(e,r){let s=this.slicePlacements().get(e);return!!s&&(!r||r.has(s.layerId))}encode(e,r,s,a){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let n=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=qc/4,d=new Set,f=(A,E,_,R,T,N)=>{let C=A*l;o.set([E??0,_??0,R?1:0,0],C),o.set(T,C+4),c.set(N,C+8)};this.slices.forEach((A,E)=>{let _=this.sliceShown(A,a);f(E,this.sliceZ(A,s,!1),this.sliceZ(A,s,!0),_,[0,0,0,0],[ci,ci,0,0]),_&&d.add(E)});let b=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,m=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,h=[],u=i.pieces==="none"?"layers":i.pieces,g=i.pieces!=="none",p=g||i.edges!=="off";this.layers.forEach((A,E)=>{let _=this.slices.length+E,R=p&&u===(A.domain?"domain":"layers")&&this.sliceShown(A.sliceKey,a);f(_,this.sliceZ(A.sliceKey,s,!1),0,R,[...A.tint,1],[this.layerBase(E,b),this.layerBase(E,m),A.elementBase,g?1:0]),R&&A.count&&h.push({slot:_,layer:A})}),this.device.queue.writeBuffer(this.table,Wc*16,o),this.writeView(r,{colorLayer:b,limitLayer:m});let y=0,v=0;if(h.length){e.setPipeline(n.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:A,layer:E}of h)e.draw(E.count,1,E.first,A),y+=1,v+=E.count/3}let w=i.edges==="all"?this.edgeRanges.filter(A=>d.has(A.slot)&&A.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let A=this.outlineStart[x]*3,E=(this.outlineStart[x+1]-this.outlineStart[x])*3;w=this.pack.edgeRanges.filter(R=>x>=R.first&&x<R.first+R.count).map(R=>({slot:this.slices.indexOf(R.sliceKey),first:A,count:E})).filter(R=>d.has(R.slot))}if(w.length){e.setPipeline(n.elements),e.setBindGroup(0,this.bindGroups.elements);for(let A of w)e.draw(A.count,1,A.first,A.slot),y+=1,v+=A.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(n.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),y+=1,v+=this.ringCount*2),{draws:y,triangles:v}}writeView(e,{colorLayer:r=null,limitLayer:s=null}={}){let a=new Float32Array(this.viewScratch),n=new Uint32Array(this.viewScratch),{style:i}=this;a.fill(0),a.set(e,0),a.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),a[18]=i.edgeWidth,a[19]=i.edgeFadePx,a.set([...Qr(i.edgeColor),i.edgeOpacity],20),a.set([...Qr(i.highlight),1],24),a.set(this.colorRange(),28),a[30]=i.threshold?.value??0,n[31]=this.selected>=0?this.selected:ci,n[32]=i.colorBy?r?3:1:0,n[33]=i.threshold?i.threshold.hide==="above"?2:1:0,n[34]=this.fieldBase(r?null:i.colorBy),n[35]=this.fieldBase(s?null:this.thresholdField()),n[36]=this.values?.vertexBase??0,n[37]=s?1:0,n[38]={off:0,copper:1,all:2}[i.edges],n[39]=this.elementBases?.corners??0,a.set([...Qr(i.copperEdgeColor),.95],40),n[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let r of this.buffers)e+=r.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function QS(t){let{corners:e,cornerStart:r,elementCount:s}=t,a=new Uint32Array(s+1);for(let c=0;c<s;c+=1)a[c+1]=a[c]+(r[c+1]-r[c]-2);let n=a[s],i=new Uint32Array(n*3),o=new Uint32Array(n);for(let c=0;c<s;c+=1){let l=r[c],d=r[c+1]-l,f=a[c];if(d===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[b,m,h,u]=e.subarray(l,l+4);i.set([b,m,h],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([b,h,u],f*3),o[f]=(c|3<<29)>>>0}return{start:a,corners:i,owners:o}}function ZS(t,e){let{vertices:r,triangles:s,element:a}=t,n=s.length/3,i=new Int32Array(r.length/2),o=new Map;for(let b=0;b<i.length;b+=1){let m=`${r[b*2]},${r[b*2+1]}`,h=o.get(m);h===void 0&&o.set(m,h=o.size),i[b]=h}let c=o.size+1,l=(b,m)=>i[b]<i[m]?i[b]*c+i[m]:i[m]*c+i[b],d=new Map;for(let b=0;b<n;b+=1)for(let m=0;m<3;m+=1){let h=l(s[b*3+(m+1)%3],s[b*3+(m+2)%3]);d.set(h,(d.get(h)||0)+1)}let f=new Uint8Array(n);for(let b=0;b<n;b+=1){let m=a[b];for(let h=0;h<3;h+=1){let u=s[b*3+(h+1)%3],g=s[b*3+(h+2)%3];d.get(l(u,g))===1&&(eM(e,m,r[u*2],r[u*2+1],r[g*2],r[g*2+1])||(f[b]|=1<<h))}}return f}function eM(t,e,r,s,a,n){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[f,b,m,h]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],u=Math.hypot(m-f,h-b)||1,g=(p,y)=>Math.abs((m-f)*(y-b)-(h-b)*(p-f))/u;if(g(r,s)<=2&&g(a,n)<=2)return!0}return!1}function pb(t){let e=new Map,r=null,s={},a=-1,n=null,i=u=>{let g=e.get(u);return g?.group?[...e].filter(([,p])=>p.group===g.group).map(([p,y])=>({key:p,pack:y})):[{key:u,pack:g}]},o=()=>{let u=t.renderer();return u?(u.meshOverlay??=new li(u),u.meshOverlay):null},c=()=>r?n:null,l=u=>{let g=e.get(u);if(!g)return null;let p=tb(g,u),y=o(),v=g.group?i(u).map(A=>A.key):null,w=u===r||!!(r&&v?.includes(r)),x=w&&y?.pack?Object.fromEntries([...y.slicePlacements()].map(([A,E])=>[A,E.layerId])):null;return{...p,groupMembers:v,shown:w,sliceLayers:x,unmatchedSlices:u===r&&y?y.unmatchedSlices():null}},d=()=>{let u=o(),g=c();if(!u||!g)return[];let p=t.visibleLayers();return u.slices.filter(y=>u.sliceShown(y,p))},f=u=>{let g=o(),p=g?.style.threshold,y=g?.thresholdField();if(!p||!y||!Jr(u,y))return null;let v=Jr(u,y).values;return w=>sb(p,v[w])},b=(u,g,p=null)=>{let y=Hc(u,g);return y?{pack:r,...y,...p?{sliceKey:p}:{}}:null},m=u=>{a=Number.isInteger(u)?u:-1,o()?.setSelection(a)},h=u=>{let g=o();if(r=u!=null&&e.has(String(u))?String(u):null,a=-1,n=r?db(i(r)):null,!g)return r?l(r):null;if(g.setPack(c()),r)try{g.setStyle(s)}catch{s={},g.setStyle({colorBy:null,threshold:null,range:null})}return r?l(r):null};return{async loadMeshPack(u,{key:g=null}={}){let p=await eb(u instanceof Uint8Array?u:new Uint8Array(u)),y=String(g??(p.header.label||`mesh ${e.size+1}`));e.set(y,p);let v=r&&p.group&&e.get(r)?.group===p.group;return(y===r||v)&&h(r),l(y)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:h,setMeshStyle(u){s={...s,...u||{}};let g=o();return!g||!c()?{...s}:g.setStyle(u||{})},setMeshSelection:m,meshElement(u){let g=c();return g?b(g,Number(u)):null},meshElementAt(u,g){let p=c(),y=o(),v=p&&y?t.worldRay(u,g):null;if(!v||Math.abs(v.direction[2])<1e-12)return null;let w=t.layerOffsets(),x=d().map(E=>({key:E,t:(y.sliceZ(E,w)-v.origin[2])/v.direction[2]})).filter(E=>E.t>0).sort((E,_)=>E.t-_.t),A=f(p);for(let{key:E,t:_}of x){let R=(v.origin[0]+_*v.direction[0])*1e9,T=-(v.origin[1]+_*v.direction[1])*1e9,N=p.edgeRanges.filter(O=>O.sliceKey===E),I=ib(p,R,T,O=>N.some(L=>O>=L.first&&O<L.first+L.count)&&(!A||A(O)));if(I<0)continue;let P=p.layers.filter(O=>O.sliceKey===E).map(O=>({layer:O,hit:ob(p,O,I,R,T)})).filter(O=>O.hit).map(({layer:O,hit:L})=>({netKey:O.netKey,piece:L.piece,...O.fields?.length?{fields:Object.fromEntries(O.fields.map(z=>{let V=z.values[I-(O.elementBase||0)];return[z.name,Number.isFinite(V)?V:null]}))}:{}}));return{...b(p,I,E),pointMm:[R/1e6,T/1e6],copper:P}}return null},meshWorst({field:u,count:g=20,order:p=null}={}){let y=c();return y?rb(y,u,{count:g,order:p}):[]},frameMeshElement(u,{context:g=8,spanMm:p=null}={}){let y=c(),v=o(),w=y?Hc(y,Number(u)):null,x=y?y.edgeRanges.filter(L=>Number(u)>=L.first&&Number(u)<L.first+L.count).map(L=>L.sliceKey):[],A=d(),E=x.find(L=>A.includes(L))||x[0]||A[0],_=E?v.sliceZ(E,t.layerOffsets()):null;if(!w||_==null)return!1;let[R,T,N,C]=w.boundsMm,I=(p??Math.max(N-R,C-T)*g)/2,[P,O]=w.centroidMm;return t.frame([(P-I)/1e3,-(O+I)/1e3,_,(P+I)/1e3,-(O-I)/1e3,_]),m(w.index),!0},meshMarkers(){let u=c(),g=o();if(!u||!g)return[];let p=t.layerOffsets(),y=new Set(d());return u.markers.map(v=>{let w=v.sliceKeys.find(A=>y.has(A)),x=w?g.sliceZ(w,p):null;return{...v,client:x==null?null:t.project([v.x*1e-9,-v.y*1e-9,x])}})},meshStats(){let u=t.renderer()?.meshOverlay;return{packs:e.size,shown:r,selection:a,gpuMemoryBytes:u?.gpuMemoryBytes()||0,unmatchedSlices:u?.unmatchedSlices()||[],style:u?.pack?u.style:{...s}}},unloadMeshPack(u){let g=String(u);e.delete(g),g===r&&h(null)}}}var tM=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),rM=30,ca=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),bb=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function Zr(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let a=0;a<4;a+=1)r[s*4+a]=t[a]*e[s*4]+t[4+a]*e[s*4+1]+t[8+a]*e[s*4+2]+t[12+a]*e[s*4+3];return r}function sM([t,e,r]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,r,1]}function aM([t,e,r]){return[t,0,0,0,0,e,0,0,0,0,r,0,0,0,0,1]}function Xc(t,e){return Zr(bb,Zr(t,e))}function gb(t,e){return Zr(t,e||tM)}function di(t,e){let r=e.minMm,s=e.maxMm.map((a,n)=>Math.max(a-r[n],.2));return Zr(bb,Zr(t,Zr(sM(r),aM(s))))}function mb(t){let e=Number(t?.[2])||0,r=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+r)/2+0,1]}function yb(t,e,r){return t.restricted?"restricted":!t.assetId||!e?"missing":r==="loaded"?null:r==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":ca[e.status]?e.status:"unknown"}function $c(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function vb(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&$c(e)?"load":"keep"}function wb(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function nM(t,e){if(!t)return[0,0,0];let r=Number(t.depth)||0,s=t.axis||[0,0,0],a=r*Math.max(0,Math.min(1,Number(e)||0))*rM;return[0,1,2].map(n=>(Number(s[n])||0)*a)}function xb(t,e,r){let s=nM(e,r);if(!s[0]&&!s[1]&&!s[2])return t;let a=[...t];return a[12]+=s[0],a[13]+=s[1],a[14]+=s[2],a}var Yc=[.96,.62,.04,1],Sb=[.22,.74,.97,1],Mb=.45,iM=new Set(["waypoint","branch-point","auto"]),oM=new Set(["bend","clearance"]),es=t=>Array.isArray(t)?t:[],ui=t=>Number.isFinite(t),kb=t=>!!(t&&t.length>=3&&ui(t[0])&&ui(t[1])&&ui(t[2])),cM=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...Yc];function Eb(t){let e=[];for(let r of es(t)){let s=r?.harness;if(typeof s=="string")for(let a of es(r.segments)){let n=a?.samplesMm;if(!Array.isArray(n)||n.length<6||n.length%3!==0||!n.every(ui))continue;let i=Number(a.radiusMm);i>0&&e.push({harness:s,id:String(a.id??e.length),samplesMm:[...n],radiusMm:i,color:cM(a.color),selected:!!a.selected,preview:!!a.preview})}}return e}function Ab(t){let e=[],r=[];for(let s of es(t)){let a=s?.harness;if(typeof a=="string"){for(let n of es(s.handles))kb(n?.positionMm)&&e.push({harness:a,id:String(n.id??`${a}:handle:${e.length}`),kind:iM.has(n.kind)?n.kind:"waypoint",positionMm:n.positionMm.slice(0,3).map(Number),selected:!!n.selected});for(let n of es(s.flags))!kb(n?.atMm)||!oM.has(n.kind)||r.push({harness:a,id:String(n.id??`${a}:flag:${r.length}`),kind:n.kind,atMm:n.atMm.slice(0,3).map(Number),label:String(n.label??"")})}}return{handles:e,flags:r}}function _b(t,e){return JSON.stringify([!!t,es(e)])}function Tb(t,e,r,s,{right:a,up:n}){if(!(s>0))return[...t];let i=e/s,o=-r/s;return t.map((c,l)=>c+a[l]*i+n[l]*o)}function Ib(t,e,r=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=r}function Rb({harness:t,target:e,fromMm:r,startPx:s,basis:a,pxPerMm:n}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...r],pointMm:[...r],startPx:[...s],basis:{right:[...a.right],up:[...a.up]},pxPerMm:n,moved:!1}}function Nb(t,e,r=3){if(!t||!t.moved&&!Ib(t.startPx,e,r))return null;let s=Tb(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:s},phase:t.moved?"move":"start"}}function Cb(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function lM(t,e,r){let s=e[0]-t[0],a=e[1]-t[1],n=s*s+a*a,i=n>0?Math.max(0,Math.min(1,((r[0]-t[0])*s+(r[1]-t[1])*a)/n)):0;return{t:i,distance:Math.hypot(t[0]+i*s-r[0],t[1]+i*a-r[1])}}function Bb(t,e,r,s,a=5){let n=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),d=l?r([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let b=[c[f*3+3],c[f*3+4],c[f*3+5]],m=r(b);if(d&&m){let{t:h,distance:u}=lM(d,m,e),g=[0,1,2].map(y=>c[f*3+y]+h*(b[y]-c[f*3+y])),p=a+i.radiusMm*s(g);u<=p&&(!n||u<n.distancePx)&&(n={index:o,sample:f,t:h,pointMm:g,distancePx:u})}d=m}}),n}var a8=512*1024*1024;var Zb=230,pl=document,Pt,U,et,wi,xi,ki,Bi,Oi,_t,bi,ua,yt,De,qe,dM,da,fa,me,tl,bl,ye,Pi,Fi,rt,rs,Nr,Et,ma,Ot,oe=t=>pl.querySelector(t),Rr=t=>pl.querySelectorAll(t);function eg(t=document){pl=t,Pt=oe("#app"),U=oe("#viewport"),et=oe("#schematic-viewport"),wi=oe("#schematic-dom-layer"),xi=oe("#schematic-flow-overlay"),ki=oe("#bom-view"),Bi=oe("#status")||{set textContent(e){}},Oi=oe("#viewer-kind")||{set textContent(e){}},_t=oe("#selection")||{set textContent(e){}},bi=oe("#diagnostics")||{set innerHTML(e){}},ua=oe("#scene-stats"),yt=oe("#layers"),De=oe("#search-controls"),qe=oe("#view-controls"),rt=oe("#stackup-workspace-view"),dM=oe("#fallback"),da=oe("#panel-labels"),fa=oe("#schematic-labels"),me=oe("#axis-gizmo"),tl=oe("#nav-gizmo"),bl=new Pa(oe("#pivot-marker")),ye=oe("#selection-card"),Pi=oe("#primary-heading"),Fi=oe("#primary-description"),rs=oe("#mode-switch"),Nr=oe("#system-labels"),Et=oe("#move-gizmo"),ma=oe("#harness-overlay"),Ot=oe("#system-help"),Pt.classList.add("workspace-pcb")}var uM=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),fM={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},tg="prism.3d.navigationSensitivity";function hM(){try{let t=globalThis.localStorage?.getItem(tg);return t==null?vs:Oa(t)}catch{return vs}}function pM(t){try{globalThis.localStorage?.setItem(tg,String(t))}catch{}}function rg(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,showVias:!0,realisticColors:!0,appearance:jc(),hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,boardOverPartial:!1,separation:0,navigationSensitivity:hM(),dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function os(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:bM(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,preNet3dLayers:null,preNetCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,stackup:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function bM(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function sg(){return{key:"",started:0,from:new Map,current:new Map,fit:null}}function ag(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function ng(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=rg(),M=os(),S=null,Re=sg(),le=ag(),J=ng(),Si=[],gM=5e3;var j,pe,vt,F,Ee,Cr=new Map,mt=performance.now(),$e=0,ya=null,Mi=null,Ei=null,Jc=!1,Xe=!1,rl=null,va=()=>!0,ha=!0,wa=_d({isCurrent:t=>t===$e,isActive:()=>va(),onFrame:(t,e)=>CE(t,e),invalidate(t){if(M.renderer?.invalidate?.(),Ie.key="",S){for(let e of Ke())e.renderer?.invalidate?.();Te.key=""}mt=t}});function ig(t){let e=new Map((t.components||[]).map(s=>[s.uid,s])),r={};for(let s of t.terminals||[]){let a=s.net_uid;if(!a)continue;let n=e.get(s.component_uid)||{},i={designator:s.designator||n.designator||"",pin:s.pin||"",value:n.value||"",pcb_pad_id:s.pcb_pad_id||"",pcb_pad_source_uid:s.pcb_pad_source_uid||""};r[a]||(r[a]={terminals:[]});let o=r[a].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return r}function mM(t,e=M){if(!t||!e.scene?.features)return 0;let r=t.pcb_pad_source_uid||"";if(!r&&t.pcb_pad_id&&(r=(e.topology?.physical_objects||[]).find(a=>a.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!r)return 0;for(let[s,a]of e.scene.features.entries())if(a.sourceUid===r&&a.kind==="pad")return s;return 0}function gl(t,e=M){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(r=>r.designator===t)}function fi(t,e){for(let r of Object.keys(t))delete t[r];Object.assign(t,e)}function og(){if(wa.cancel(),window.removeEventListener("keydown",Fm),S){for(let t of S.boards.values())t.abort?.abort(),ba(t);S.scene.dispose(),S=null,M.renderer=null}ba(),bE(),Object.assign(Te,{scene:null,key:"",at:0,movedAt:0,interactive:!1}),Ao(),M.renderer?.dispose?.(),M.renderer=null,j=null,pe?.dispose?.(),pe=null,vt=null,ya=null,va=()=>!0,ha=!0}function cg(){return $e+=1,og(),fi(k,rg()),M=os(),fi(Re,sg()),fi(le,ag()),fi(J,ng()),Si=[],it=null,mr=!1,ss=!1,ll=NaN,dl=NaN,ul="",At=null,Ie.at=0,Ie.movedAt=0,Ie.interactive=!1,Ie.key="",F=null,Ee=null,Cr=new Map,mt=performance.now(),$e}function lg(t){t===$e&&($e+=1,og())}function pa(t){wa.schedule(t)}function Ne(t){return t===$e}async function dg(t={}){let e=cg(),r={};if(M.topology=t.topology||window.__TOPOLOGY__||{},M.topology&&!M.topology.net_details&&(M.topology.net_details=ig(M.topology)),M.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},M.viewerReadiness=t.readiness||M.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},ya=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Ei=typeof t.onContextMenu=="function"?t.onContextMenu:null,Mi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,va=typeof t.isActive=="function"?t.isActive:()=>!0,ha=t.workspaceScope!=="3d",M.assetCache=t.assetCache||null,k.gpuBudgetBytes=zn,eg(t.root||document),!Pt||!U)throw new Error("Semantic viewer shell is missing required DOM nodes");return await mE(e,r,t.onPerformanceEvent),{performance:r,...zg(e),cameraState(){return F?{focus:[...F.targetFocus],azimuth:F.targetAzimuth,polar:F.targetPolar,distance:F.targetDistance,orthoScale:F.targetOrthoScale}:null},setCameraState(s){if(!F||!s||!Array.isArray(s.focus)||s.focus.length!==3)return!1;let a=[...s.focus,s.azimuth,s.polar,s.distance,s.orthoScale].map(Number);return a.every(Number.isFinite)?([F.targetFocus,F.targetAzimuth,F.targetPolar,F.targetDistance,F.targetOrthoScale]=[a.slice(0,3),...a.slice(3)],F.snap(),M.renderer?.invalidate?.(),!0):!1},...pb({renderer:()=>Ne(e)?M.renderer:null,visibleLayers:()=>k.mode==="3d"?M.visible3dLayers:null,layerOffsets:()=>mi(),worldRay:Zc,frame:s=>F?.frame(s),project:s=>gr(s,nt)}),selectOccurrence:gE,setHighlightedNetIds(s){M.highlightedNetIds=s,M.renderer?.setEmphasizedNetIds(s)},resize(){M.renderer?.resize(),j?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&_l()},setWorkspace(s){let a=s==="stackup"?"stackup":"pcb";k.workspace!==a&&Nm(a)},setHiddenComponents:Tm,getComponentReferences(){return[...M.scene.componentFeatures.keys()]},async loadAnalyticPack(s,a={}){if(!M.renderer)return null;let n=performance.now();ba();let i=Math.round(performance.now()-n),o=++M.analyticGeneration,c=await Uc({renderer:M.renderer,layers:M.scene.layers,colorFor:d=>{let f=_i(d,M);return f.length>=4?f.slice(0,4):[...f,1]},bytes:s,wasm:a.wasm,toleranceNm:a.toleranceNm,nets:M.scene.manifest?.nets,features:M.scene.manifest?.objectFeatures,boardZOffsetMm:M.scene.manifest?.boardZOffsetMm});if(!c||o!==M.analyticGeneration||!Ne(e)||!M.renderer)return c?.analytic?.destroy?.(),c?.pack?.free?.(),null;let l=performance.now();return M.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),M.analytic=c,Il(M),k.workspace==="stackup"&&Hi(),M.analytic.timings={release:i,...M.analytic.timings},Ob()},setAnalyticOverlay(s){if(!M.analytic)return null;let a=Gp(M.analytic,s);return M.reliefOptions&&Pb(!1),a},setAnalyticRelief(s){return M.reliefOptions=s||null,Pb(!0)},setAnalyticVectors(s){return M.analytic?Gc(M.analytic,s):null},setAnalyticStyle(s){return M.analytic?Hp(M.analytic,s):null},analyticColormaps(){return{colormaps:vc,defaults:_r}},setClickSelect(s){k.clickSelect=s!==!1},analyticProbe(s,a){if(!M.analytic?.overlay||M.analytic.overlay.kind==="operation_values")return null;let n=Zc(s,a);if(!n)return null;let i=k.mode==="3d"?M.visible3dLayers:null,o=ai(M.analytic,n,mi(),null,i,1);if(!o)return null;let{quantity:c,units:l}=M.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Xb(o.world)}},async analyticAt(s,a){if(!M.analytic)return null;let n=await Om(s,a);if(n?.kind!=="analytic")return null;let i=Zc(s,a);if(!i||M.analytic.overlay?.kind==="operation_values")return Kc(M.analytic,n.operationIndex);let o=mi(),c=qp(M.analytic.pack.header,n.operationIndex),l=c&&ai(M.analytic,i,o,c)||ai(M.analytic,i,o),d=await Kc(M.analytic,n.operationIndex,l);return l?{...d,marker:Xb(l.world)}:d},analyticStats:Ob,unloadAnalyticPack(){M.analyticGeneration+=1,ba()},setLodOverride(s){M.renderer?.setLodOverride(s)},projectComponent(s){return Pm(M,s,a=>gr(a,nt))},projectPoint(s){return gr(s,nt)},setViewMode:gm,renderInset:DE,insetReady:om,releaseInset(s){Ti.release(s)},insetBoard:()=>({scene:M.scene,topology:M.topology}),onSceneChange(s){return Ii.add(s),()=>Ii.delete(s)},insetStats(){return{...gi,views:Ti.size,targets:[ge.width,ge.height]}},insetSettings(s){return Object.assign(Hb,s||{}),{...Hb}},gpuIdle(){return M.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){lg(e)}}}function Ob(){let t=M.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function Pb(t){let e=M.renderer;if(!e)return null;let r=M.reliefOptions,s=M.analytic?.overlay;if(!r||!s||s.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&F.frame(Ft()),e.invalidate?.(),null}let a=Kp(M.analytic).sort((i,o)=>o.cells-i.cells),n=a.find(i=>i.key===r.sliceKey)||a[0];return n?(e.relief??=new ii(M.analytic.analytic),e.relief.build(n.slice,{range:s.range,netId:Vp(M.scene.manifest?.nets,s.net),heightShare:r.heightShare}),t&&F.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:n.key,slices:a.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function ug(t,e=M){return S?.boards.get(e.key)===e?(await yM(t,e)).slice():fg(t,e)}function yM(t,e){let r=S.downloads.get(t);return r||(r=fg(t,e),S.downloads.set(t,r),r.then(()=>S?.downloads.delete(t),()=>S?.downloads.delete(t))),r}async function fg(t,e){let r=nl(e);if(r)return new Uint8Array(await r(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return new Uint8Array(await s.arrayBuffer())}async function vM(t,e,r){let s=t.semanticGeometry.assets||{};if(!s.analytic_pack)throw new Error("The analytic bundle names no pack");Mc(qs());let a=performance.now(),[n,i]=await Promise.all([ug(s.analytic_pack,t),s.stackup?Xg(s.stackup,t).catch(()=>null):null]);if(r.analytic_pack_fetch_ms=performance.now()-a,r.analytic_pack_bytes=n.byteLength,t.loadedBytes+=n.byteLength,!Ne(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await ap(t.assetCache,{cacheKey:o,wasmKey:qr(),toleranceNm:Ar}):!1;r.analytic_lowering_cached=c;let l=Zs.start(n,qs(),c?1:Hn(Vn));a=performance.now();let d=c?(await Qs(t.assetCache,{cacheKey:o,wasmKey:qr(),toleranceNm:Ar},[Js])).get(Js):null,f=d&&lp(d,l)||l&&await cp(l)||await Ws(n);if(r.analytic_pack_from_cache=!!d,r.analytic_pack_open_ms=performance.now()-a,r.analytic_pack_hosted=!!f.hosted,!Ne(e))return f.free(),l?.close(),!1;let b=f.free.bind(f),m=!1;return f.free=()=>{m||(m=!0,b())},t.analyticSource={bytes:n,pack:f,pool:l,attaching:!1},t.stackup=i,t.scene.manifest=Vl(f.header,i),!0}async function hg(t,e,r){let s=e.analyticSource,a=++e.analyticGeneration;e.renderer.stackupLooks=Lc(e.stackup,k.appearance);let n=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let f=_i(d,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:s.bytes,pack:s.pack,nets:e.scene.nets,cache:e.assetCache&&n?{store:e.assetCache,cacheKey:n}:null,pool:s.pool},o=performance.now(),c;s.attaching=!0;try{c=await Uc(i)}catch(d){throw s.attaching=!1,pg(e,s),d}s.attaching=!1;let l=s.pool;if(l&&c?.pack?.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return s.pool=null,e.analyticSource===s&&(e.analyticSource=null),!c||a!==e.analyticGeneration||!Ne(t)||!e.renderer?(c?.analytic?.destroy?.(),(c?.pack||s.pack)?.free?.(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,Il(e),e===M&&k.workspace==="stackup"&&Hi(),k.isolateNet&&Br(),r.analytic_board_ms=performance.now()-o,r.analytic_board=c.timings,hs(e.scene.manifest.bbox))}function pg(t=M,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function ba(t=M){pg(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var wM="prism.system_scene.a0",Fb="model-proxy",xM=[.42,.45,.5,1],kM=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function Ke(){return S?[...S.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function bg(t={}){let e=cg();if(ya=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Ei=typeof t.onContextMenu=="function"?t.onContextMenu:null,Mi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,va=typeof t.isActive=="function"?t.isActive:()=>!0,ha=!1,k.gpuBudgetBytes=zn,eg(t.root||document),!Pt||!U)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let r=await Sn.create(U);return Ne(e)?(pr.prewarm(r.host),S={scene:r,loadBundle:t.loadBundle,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,onModelError:typeof t.onModelError=="function"?t.onModelError:null,baseDescriptor:null,descriptor:null,move:WM(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],harnessSignature:"",harnessDrag:null,harnessClick:null,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,preNetHiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},M=os({key:""}),F=new ys([-.1,-.1,-.01,.1,.1,.01]),F.setNavigationSensitivity(k.navigationSensitivity),Tl(),Rm(),Em(),Lm(),uE(),Bi.textContent="System scene",pa(e),{...zg(e),focusPlacement:RM,selectBoardContext:sl,setEmphasisSets:UM,setSystemScene:SM,frameNetEmphasis:zM,frameAll:GM,setMoveAllowed:XM,setMoveMode:Ai,setMoveSpace:Rg,setRouteMode:oE,previewPose:$M,cancelMove:kl,getMoveState:()=>S?Ig():null,setAssemblyExplode:LM,setMoveSnap:jM,pickSurfaceAt:p2,setLabelsVisible:aE,setHelpVisible:Bg,isHelpVisible:()=>!!(Ot&&!Ot.hidden),frameBoard:KM,frameParts:VM,resize(){S?.scene.resize()},setLodOverride(s){for(let a of Ke())a.renderer.setLodOverride(s)},viewAxis(s,a=!1){!S||!["x","y","z"].includes(s)||(F.setAxis(s,!!a),S.bounds&&F.frame(S.bounds))},projectPoint(s,a){return Ub(s,a)},projectComponent(s,a){let n=S?.placements.get(String(a));return n?.board?Pm(n.board,s,i=>Ub(i,a)):null},dispose(){lg(e)}}):(r.dispose(),null)}function SM(t){if(!S)return;if(t?.schema!==wM)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);S.baseDescriptor=t,S.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],S.showHarnesses=t.showHarnesses!==!1;let e=S.move.target?(t.occurrences||[]).find(s=>s.path===S.move.target):null;e?!S.move.drag&&_g(S.move.preview,e.pose)&&(S.move.preview=null):(S.move.drag=null,S.move.preview=null,S.move.target=null),S.descriptor=Tg();let r=new Set;for(let s of t.assets||[]){r.add(s.assetId);let a=S.boards.get(s.assetId),n=vb(a,s);if(n!=="create"){a.asset=s,n==="load"&&jb(a,$e);continue}a&&Lb(s.assetId);let i=os({key:s.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:s,bundleUrl:s.bundleUrl,loadState:"waiting",abort:null}),S.boards.set(s.assetId,i),$c(s)&&jb(i,$e)}for(let s of[...S.boards.keys()])r.has(s)||Lb(s);as(),nE(),S.move.enabled&&(ka({quiet:!0}),Tt("sync"))}function Lb(t){let e=S.boards.get(t);e?.abort?.abort(),S.boards.delete(t),S.scene.removeAsset(t),e&&(ba(e),e.renderer=null),M===e&&ml()}async function jb(t,e){t.loadState="loading",t.abort=new AbortController;let r=()=>Ne(e)&&S?.boards.get(t.key)===t&&!t.abort.signal.aborted;try{let s=await S.loadBundle(t.bundleUrl,t.abort.signal);if(!r())return;t.topology=s.topology||{},t.topology.net_details||(t.topology.net_details=ig(t.topology)),t.semanticGeometry=s.semanticGeometry||{},t.viewerReadiness=s.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=s.assetCache||null;let a={};if(!await Wg(t,e,a)||!r())return;t.renderer=S.scene.asset(t.key),t.renderer.setBarrels(Do(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),fs(t);let n=await hg(e,t,a);if(!r())return;t.scene.runtimeBounds=n||hs(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=mb(t.scene.runtimeBounds),t.loadState="loaded",t.performance=a,as(),Al(e,t).catch(i=>console.warn("Failed to load components",i))}catch(s){if(!r())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,s),t.loadState="failed",t.error=s?.message||String(s),S.scene.removeAsset(t.key),t.renderer=null,M===t&&ml(),as()}}function as({relabel:t=!0}={}){let e=S?.descriptor;if(!e)return;let r=Li(),s=new Map((e.assets||[]).map(d=>[d.assetId,d])),a=new Map,n=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,f=new Set)=>{let b=o.get(d.path);if(b)return b;let m,h=d.parent!=null?i.get(d.parent):null;return h&&h!==d&&!f.has(h.path)?m=gb(c(h,new Set(f).add(d.path)),d.localMatrix):m=xb(d.worldMatrix,d.explode,S.explode),o.set(d.path,m),m};for(let d of wb(e)){let f=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm)continue;let x=di(f,d.boundsMm),A=d.group?null:"loading",E=A?`stand-in:${A}`:null;E&&(S.scene.standIn(E,ca[A].color),a.has(E)||a.set(E,[]),a.get(E).push({matrix:x,key:d.path,hiddenLayers:[],explode:null})),n.push({occurrence:d,world:f,rendererId:E,board:null,matrix:x,worldBounds:Ct(x,[0,0,0,1,1,1]),standIn:A,child:!1,parent:null,group:!!d.group});continue}let b=d.kind!=="board"&&!d.restricted?MM(d,f):null;if(b){a.has(b.rendererId)||a.set(b.rendererId,[]),a.get(b.rendererId).push({matrix:b.matrix,key:d.path,hiddenLayers:[],explode:null}),n.push({occurrence:d,world:f,rendererId:b.rendererId,board:null,matrix:b.matrix,worldBounds:b.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:b.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let m=d.assetId?s.get(d.assetId):null,h=d.assetId?S.boards.get(d.assetId):null,u=yb(d,m,h?.loadState),g,p,y,v=m?.bundleToBoard??h?.bundleToBoard;if(!u&&h?.renderer&&v)g=h.key,p=Xc(f,v),y=Ct(p,h.scene.runtimeBounds);else{if(!d.boundsMm)continue;let x=u||"loading";g=`stand-in:${x}`,S.scene.standIn(g,ca[x].color),p=di(f,d.boundsMm),y=Ct(p,[0,0,0,1,1,1])}a.has(g)||a.set(g,[]);let w=u?[]:[...S.hiddenLayers.get(d.path)||[]];a.get(g).push({matrix:p,key:d.path,hiddenLayers:w,explode:u?null:yl(h,S.separation.get(d.path)||0)}),n.push({occurrence:d,world:f,rendererId:g,board:u?null:h,matrix:p,worldBounds:y,standIn:u,child:d.parent!=null,parent:d.parent??null})}for(let d of S.scene.assets.keys())a.has(d)||a.set(d,[]);S.scene.setOccurrences(a),S.groups=a;let l=S.placements;if(S.placed=n,S.placements=new Map(n.map(d=>[d.occurrence.path,d])),S.standInKey&&!S.placements.has(S.standInKey)&&(S.standInKey=null),S.bodyKey&&!S.placements.has(S.bodyKey)&&(S.bodyKey=null),t||!l)fE();else for(let d of n)d.label=l.get(d.occurrence.path)?.label;S.bounds=Fr(n.map(d=>d.worldBounds)),S.bounds&&(F.sceneRadius=Ut(S.bounds),S.framed||(F.frame(S.bounds),S.snapped||F.snap(),S.snapped=!0,n.some(d=>d.standIn==="loading")||(S.framed=!0)));for(let d of Ke())ji(d);r!=null&&(S.placements.get(r)?.board===M?k.selectedOccurrence=M.renderer.occurrenceKeys.indexOf(r):ml()),Ag(),ut()}function MM(t,e){let r=t.model;if(!r?.glbKey)return null;let s=Dt(e,r.matrixMm||nt),a=ju(r,location.href),n=S.models.get(a.key);if(n||EM(a),n?.state==="ready"){let i=Xc(s,kM);return{rendererId:`model:${a.key}`,matrix:i,primitives:n.primitives,worldBounds:Ct(i,n.bounds)}}if(r.boundsMm){S.scene.standIn(Fb,xM);let i=di(s,r.boundsMm);return{rendererId:Fb,matrix:i,primitives:null,worldBounds:Ct(i,[0,0,0,1,1,1])}}return null}async function EM({key:t,url:e}){S.models.set(t,{state:"loading"});let r=$e;try{let s=await Cu(e,{fetchCache:"force-cache"});if(!Ne(r)||!S)return;if(!s.primitives.length)throw new Error("no primitives");let a=S.scene.asset(`model:${t}`);a.model=!0,a.setLodOverride(an);let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i of s.primitives){for(let o=0;o<3;o+=1)n[o]=Math.min(n[o],i.bounds[o]),n[o+3]=Math.max(n[o+3],i.bounds[o+3]);a.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor})}a.setBoardBounds(n),S.models.set(t,{state:"ready",bounds:n,primitives:s.primitives})}catch(s){if(!Ne(r)||!S)return;console.warn("[prism-semantic-viewer] model failed",t,s),S.models.set(t,{state:"failed"}),S.onModelError?.(s)}S?.descriptor&&as()}function Li(){return!S||!M.renderer||!gg()?null:M.renderer.occurrenceKeys[k.selectedOccurrence]??null}function Db(){return S?S.bodyKey??S.standInKey??Li():null}function gg(){return!!(k.selectedFeatureId||k.activeNetId||S?.boardSelected)}function mg(t){if(M===t){S.standInKey=null,S.bodyKey=null;return}let e=Xe;Xe=!0;try{Ye()}finally{Xe=e}S.standInKey=null,S.bodyKey=null,M=t,Ue()}function ml(){Ye(),M=os({key:""}),Ue()}function AM(t,e){if(!F)return;if(wa.shouldPause(Te.scene===S.scene&&Te.at>0)){mt=t;return}let r=performance.now(),s=Math.max(0,t-mt),a=Math.min(.05,Math.max(0,(t-mt)/1e3));mt=t,F.update(a),S.scene.resize(),Ee={layerId:0,viewport:{x:0,y:0,width:U.width,height:U.height},matrix:F.matrix(U.width,U.height,!1),lod:Jg(U.height/Math.min(devicePixelRatio||1,2),!1)};let n=ls(),i=new Map;for(let o of Ke()){let c=o.analytic?Eg(o):0,l=o.analytic?OM(o,c):Mg(o);o.scene.copperRealism!==ns(o)&&fs(o),o.renderer.setInnerCopperMode($g(!yr(o)||PM(o),Sg(o).size>0)),o.renderer.dimCopper=n;let d=o===M;i.set(o.renderer,{activeNetId:d?k.activeNetId:0,selectedFeatureId:d?k.selectedFeatureId:0,time:t/1e3,layerOffsets:l,visibleLayers:o.visible3dLayers,showBoard:yr(o),showComponents:k.showComponents,showPaste:c===0,componentOpacity:Ae(1-c/.1,0,1),boardOpacity:n?.34:1-c*.72,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:o.visibleTileIds})}S.inputs=i,S.scene.setSelectedOccurrence(M.renderer&&gg()?M.renderer.occurrenceBase+k.selectedOccurrence:-1),pE(t,i,n)&&(S.scene.render(Ee,o=>i.get(o)||vg(o,t),{interactive:Te.interactive}),S.scene.host?.prewarmInteractive?.(),ts(),hE()),dE(),JM(),Im(t);for(let o of Ke())tm(t,o);fl(s,performance.now()-r),hl(t),pa(e)}function yg(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function _M(t){return{...yg(t),showBoard:!1,showComponents:!0}}function vg(t,e){return t.model?_M(e):yg(e)}function TM(t,e){let r=performance.now();return S.scene.pick(Ee,t,e,s=>S.inputs.get(s)||vg(s,r))}function IM(t){let e=t.occurrenceKey!=null?S.placements.get(t.occurrenceKey):null;if(!e)return Ye();let r=e.parent!=null?e.occurrence.path:null,s=wg(t.occurrenceKey);if(!s)return Ye();if(s.standIn)return xg(s);if(!s.board){kg(s),sl(r);return}let a=s.board;if(k.isolateNet&&!NM(a,s.occurrence.path,t.featureId))return Ye();mg(a),k.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(s.occurrence.path),t.featureId&&!S.move.enabled?Or(t.featureId,!0):sl(r)}function wg(t){let e=t!=null?S?.placements.get(String(t))??null:null,r=new Set;for(;e?.parent&&!r.has(e.parent);)r.add(e.parent),e=S.placements.get(e.parent)??null;return e??null}function RM(t){let e=wg(t);return e?e.standIn?(xg(e),"stand-in"):e.board?(mg(e.board),k.selectedOccurrence=M.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(kg(e),"board"):null}function xg(t){let e=Xe;Xe=!0;try{Ye()}finally{Xe=e}S.standInKey=t.occurrence.path,S.bodyKey=null,S.move.enabled&&ka(),Xe||ya?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function kg(t){if(!S)return;let e=Xe;Xe=!0;try{Ye()}finally{Xe=e}M=os({key:""}),Ue(),S.standInKey=null,S.bodyKey=t.occurrence.path,S.move.enabled&&ka()}function sl(t=null){let e=S?.bodyKey!=null?S.placements.get(S.bodyKey)??null:null,r=k.selectedOccurrence,s=Xe;Xe=!0;try{Ye()}finally{Xe=s}k.selectedOccurrence=r,S&&(S.bodyKey=e&&!e.standIn?e.occurrence.path:null,S.boardSelected=!e),Ui({kind:"board",sourceContext:"3D"},t)}function NM(t,e,r){let s=Number(t.scene.features.get(Number(r))?.netId)||0;if(!s)return!1;let a=t.renderer.occurrenceKeys.indexOf(e);return a<0?!1:t.renderer.occurrenceEmphasis?.[a]?.has(s)?!0:t===M&&a===k.selectedOccurrence&&s===Number(k.activeNetId)}function Ub(t,e){let r=S?.placements.get(String(e));return r?gr(t,r.matrix):null}function Sg(t=M){if(!S)return ga();let e=new Set(t===M?ga():[]);for(let r of t.renderer?.occurrenceEmphasis||[])if(r)for(let s of r.keys())e.add(Number(s));return e}function ji(t){let e=S.groups.get(t.key)||[],r=new Set;for(let s of t.scene.copperLayers){let a=Number(s.id);e.some(n=>!S.hiddenLayers.get(n.key)?.has(a))&&r.add(a)}if(k.isolateNet){let s=new Set;for(let a of Sg(t))for(let n of Ki(a,t))s.add(n);t.visible3dLayers=s.size?new Set([...r].filter(a=>s.has(a))):r}else t.visible3dLayers=r}function Di(t,e){let r=t??(S.groups.get(M.key)||[]).map(s=>s.key);for(let s of r){let a=new Set(S.hiddenLayers.get(String(s))||[]);e(a,S.placements.get(String(s))?.board),S.hiddenLayers.set(String(s),a)}for(let s of Ke()){let a=S.groups.get(s.key)||[];for(let n of a)n.hiddenLayers=[...S.hiddenLayers.get(n.key)||[]];s.renderer.setOccurrenceHiddenLayers(a.map(n=>n.hiddenLayers)),ji(s)}Ue(),ut()}function CM(){let t=Li();if(t==null||!k.activeNetId)return;let e=Ki(k.activeNetId,M);e.size&&(S.preNetHiddenLayers.has(t)||S.preNetHiddenLayers.set(t,new Set(S.hiddenLayers.get(t)||[])),Di([t],r=>{r.clear();for(let s of M.scene.copperLayers)e.has(Number(s.id))||r.add(Number(s.id))}))}function BM(){let t=new Map(S.preNetHiddenLayers);S.preNetHiddenLayers.clear();for(let[e,r]of t)Di([e],s=>{s.clear();for(let a of r)s.add(a)})}function Mg(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),r=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((s,a)=>{e[Number(s.id)]=r-a}),t.scene.layerSteps=e,e}function Eg(t){let e=(S.groups.get(t.key)||[])[0]?.key;return e==null?0:S.separation.get(e)||0}function OM(t,e){let r=yl(t,e)[0],s=`${r}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===s)return t.scene.analyticOffsets;let a=Mg(t);for(let n=0;n<a.length;n+=1)t.scene.analyticOffsets[n]=a[n]*r;return t.scene.analyticOffsetSignature=s,t.scene.analyticOffsets}function yl(t,e){let r=t?.scene.runtimeBounds,s=r?Math.hypot((r[3]-r[0])*1e3,(r[4]-r[1])*1e3):0;return[e*e*Ae(s*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function PM(t){return(S.groups.get(t.key)||[]).some(e=>(S.separation.get(e.key)||0)>.001)}function FM(t,e){let r=e!=null?[String(e)]:(S.groups.get(M.key)||[]).map(s=>s.key);for(let s of r)S.separation.set(s,t);for(let s of Ke()){let a=S.groups.get(s.key)||[];s.renderer.setOccurrenceExplode(a.map(n=>yl(s,S.separation.get(n.key)||0)))}ut()}function LM(t){if(!S)return;let e=Ae(Number(t)||0,0,1);e!==S.explode&&(S.explode=e,as({relabel:!1}))}function jM(t){S&&(S.move.snap=rn(t,S.move.snap))}function DM(){return S.placed.map(t=>{let e=S.hiddenLayers.get(t.occurrence.path)||new Set,r=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:S.separation.get(t.occurrence.path)||0,layers:r?r.scene.copperLayers.map(s=>({id:Number(s.id),name:String(s.name),color:Vi(zi(s,r)),visible:!e.has(Number(s.id))})):[]}})}function UM(t){return S?(S.emphasisSets=t,Ag()):null}function Ag(){if(!S)return[];let t=new Map;for(let[n,i]of S.groups)t.set(n,i.map(()=>null));let e=new Map;for(let n of S.groups.values())n.forEach((i,o)=>e.set(i.key,o));S.emphasisBounds=new Map;let r=S.emphasisSets.map(n=>{let i={key:n.key,color:n.color,lit:0,unresolved:[]},o=[];S.emphasisBounds.set(n.key,o);for(let c of n.members){let l=S.placements.get(c.occurrence),d=l?.board;if(!d){let g=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:g});continue}let f=vr(d.scene.nets,c.net),b=Number(f?.id)||0;if(!b){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let m=t.get(d.key),h=e.get(c.occurrence);if(!m||h==null)continue;m[h]=m[h]||new Map,m[h].has(b)||m[h].set(b,n.mark),i.lit+=1;let u=Pr(f.boundsMm);u&&o.push({occurrence:c.occurrence,box:Ct(l.matrix,u)})}return i}),s=S.emphasisSets.length>0;for(let n of Ke())n.renderer.setOccurrenceEmphasis(s&&t.get(n.key)||null,{dimCopper:s});if(k.isolateNet)for(let n of Ke())ji(n);let a=JSON.stringify(r)!==JSON.stringify(S.emphasisReport);return S.emphasisReport=r,a&&S.onEmphasis?.(r),r}function zM(t=null,e=null){let r=[];for(let[a,n]of S?.emphasisBounds||[])if(!(t!=null&&a!==String(t)))for(let i of n)(e==null||i.occurrence===e)&&r.push(i.box);let s=Fr(r);return s?(F.frame(s),!0):!1}function GM(){S?.bounds&&F.frame(S.bounds)}function KM(t){let e=S?.placements.get(String(t));return e&&F.frame(e.worldBounds),!!e}function VM(t){let e=[];for(let s of Array.isArray(t)?t:[]){let a=S?.placements.get(String(s?.occurrence));if(a&&!s?.reference){a.worldBounds&&e.push(a.worldBounds);continue}let n=a?.board?.scene.componentFeatures.get(String(s?.reference)),i=n?a.board.scene.features.get(Number(n.featureId))?.bounds:null;i&&e.push(Ct(a.matrix,i))}let r=Fr(e);return r?(F.frame(r),!0):!1}var vl=.001,HM=90,zb=["#e5484d","#30a46c","#3e63dd"],Qc=["X","Y","Z"],qM="http://www.w3.org/2000/svg";function _g(t,e){if(!t||!e)return!1;let r=lr(t),s=lr(e),a=[...r.translationMm,...r.rotation],n=[...s.translationMm,...s.rotation];return a.every((i,o)=>Math.abs(i-n[o])<1e-6)}function WM(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...cr}}}function Tg(){let t=S.baseDescriptor;return!t||!S.move.target||!S.move.preview?t:Xu(t,S.move.target,S.move.preview)}function xa(){S.baseDescriptor&&(S.descriptor=Tg(),as({relabel:!1}))}function wl(){let t=S.move.target;return t?S.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function Ig(){let t=S.move,e=wl();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:lr(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function Tt(t){S.onMove?.({phase:t,...Ig()})}function XM(t){S.move.allowed=!!t,S.move.allowed||cs(),!S.move.allowed&&S.move.enabled&&Ai(!1)}function Ai(t,{space:e}={}){let r=!!t&&S.move.allowed;r!==S.move.enabled&&(r||Ng(),S.move.enabled=r,e&&(S.move.space=e==="local"?"local":"world"),r&&(S.boardSelected=!0,ka({quiet:!0})),Tt("mode"))}function Rg(t){S.move.space=t==="local"?"local":"world",Tt("mode")}function xl(){return S.bodyKey??S.standInKey??Li()}function ka({quiet:t=!1}={}){if(!S)return;let e=xl(),r=S.move.enabled&&e!=null?Wu(S.baseDescriptor,e):null,s=r?.movable===!0&&r.parent==null?r.path:null;s!==S.move.target&&(Ng(),S.move.target=s,t||Tt("target"))}function Ng(){let t=!!S.move.preview;S.move.drag=null,S.move.preview=null,S.move.target=null,t&&xa()}function $M(t){S?.move.target&&(S.move.preview=t?lr(t):null,xa(),Tt("preview"))}function kl(){!S||!S.move.preview&&!S.move.drag||(S.move.drag=null,S.move.preview=null,xa(),Tt("cancel"))}function YM(){let t=`${S.move.target}/`,e=Fr(S.placed.filter(r=>r.occurrence.path===S.move.target||r.occurrence.path.startsWith(t)).map(r=>r.worldBounds));return e?[0,1,2].map(r=>(e[r]+e[r+3])/2/vl):null}function br(t){if(!Ee)return null;let e=Ts(Ee.matrix,fe(t,vl),Ee.viewport);if(!e)return null;let r=U.getBoundingClientRect();return[e.x*r.width/U.width,e.y*r.height/U.height]}function JM(){let t=Et;if(!t)return;let e=S?.move.enabled?wl():null,r=e&&typeof e.move=="object"?e.move:null,s=r?S.move.preview??e.pose:null,a=S?.move.enabled&&e&&Ee?r?.pivot==="origin"?[...s.translationMm]:YM():null,n=a?br(a):null;if(!n){t.toggleAttribute("hidden",!0),S&&(S.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||QM(t);let{right:i,back:o}=F.basis(),c=br(we(a,i)),l=c?Math.hypot(c[0]-n[0],c[1]-n[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=HM/l,f=e?S.move.preview??e.pose:null,b=f&&(r||S.move.space==="local")?Vu(f):_o,m=[];b.forEach((u,g)=>{let p=br(we(a,fe(u,d))),y=t.querySelector(`[data-part="t${g}"]`),v=p&&Math.hypot(p[0]-n[0],p[1]-n[1])>12&&(!r||(r.translate||[]).includes(g));if(y.style.display=v?"":"none",v){let _=y.querySelector("line");_.setAttribute("x1",n[0]),_.setAttribute("y1",n[1]),_.setAttribute("x2",p[0]),_.setAttribute("y2",p[1]),y.querySelector("circle").setAttribute("cx",p[0]),y.querySelector("circle").setAttribute("cy",p[1]),y.querySelector("text").setAttribute("x",p[0]+9),y.querySelector("text").setAttribute("y",p[1]-7)}let w=$u(u),x=ot(u,w),A=[];for(let _=0;_<=64;_+=1){let R=_/64*Math.PI*2,T=br(we(a,fe(we(fe(w,Math.cos(R)),fe(x,Math.sin(R))),d*.7)));T&&A.push(`${T[0].toFixed(1)},${T[1].toFixed(1)}`)}let E=t.querySelector(`[data-part="r${g}"]`);E.setAttribute("points",A.join(" ")),E.style.display=r&&!(r.rotate||[]).includes(g)?"none":"",m.push({axis:u,pxPerMm:p?[(p[0]-n[0])/d,(p[1]-n[1])/d]:[0,0]})});let h=t.querySelector('[data-part="pivot"]');h.setAttribute("cx",n[0]),h.setAttribute("cy",n[1]),S.gizmo={center:n,pivot:a,handles:m,back:o,limits:r}}function QM(t){let e=(r,s)=>{let a=document.createElementNS(qM,r);for(let[n,i]of Object.entries(s))a.setAttribute(n,i);return a};zb.forEach((r,s)=>{let a=e("polyline",{"data-part":`r${s}`,class:"ring",stroke:r,fill:"none"}),n=e("title",{});n.textContent=`Rotate about ${Qc[s]}`,a.append(n),t.append(a)}),zb.forEach((r,s)=>{let a=e("g",{"data-part":`t${s}`,class:"arrow",stroke:r,fill:r}),n=e("title",{});n.textContent=`Move along ${Qc[s]}`;let i=e("text",{stroke:"none"});i.textContent=Qc[s],a.append(n,e("line",{}),e("circle",{r:6}),i),t.append(a)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",ZM),t.addEventListener("pointermove",eE),t.addEventListener("pointerup",rE),t.addEventListener("pointercancel",()=>Cg())}function ZM(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!S||!e||!S.gizmo||!/^[tr][012]$/.test(e))return;let r=wl();if(!r)return;t.preventDefault(),t.stopPropagation();let s=S.gizmo.limits;if(s&&!((e[0]==="t"?s.translate:s.rotate)||[]).includes(Number(e[1])))return;let a=Et.getBoundingClientRect();S.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:s?.rotateSnapDeg??null,handle:S.gizmo.handles[Number(e[1])],start:[t.clientX-a.left,t.clientY-a.top],startPose:lr(S.move.preview??r.pose),hadPreview:!!S.move.preview,center:S.gizmo.center,pivot:S.gizmo.pivot,back:S.gizmo.back,changed:!1};try{Et.setPointerCapture(t.pointerId)}catch{}}function eE(t){let e=S?.move.drag;if(!e)return;let r=Et.getBoundingClientRect(),s=[t.clientX-r.left,t.clientY-r.top],a=t.shiftKey,n=To(S.move.snap),i,o;if(e.kind==="translate"){let c=a?n.fineMm:n.mm,l=Io(zu([s[0]-e.start[0],s[1]-e.start[1]],e.handle.pxPerMm),c);i=Hu(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(a||c<1?1:0)} mm`}else{let c=Ku(e.handle.axis,e.back,Gu(e.center,e.start,s))*180/Math.PI,l=e.snapDeg??(a?n.fineDeg:n.deg),d=Io(c,l);i=qu(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!_g(i,e.startPose),S.move.preview=lr(i),tE(o,s),xa(),Tt("preview")}function tE(t,e){let r=Et.querySelector('[data-part="readout"]');r.textContent=t,r.setAttribute("x",e[0]+14),r.setAttribute("y",e[1]-10)}function rE(t){let e=S?.move.drag;e&&(Et.hasPointerCapture?.(t.pointerId)&&Et.releasePointerCapture(t.pointerId),S.move.drag=null,Et.querySelector('[data-part="readout"]').textContent="",e.changed?Tt("commit"):e.hadPreview||kl())}function Cg(){let t=S?.move.drag;return t?(S.move.drag=null,S.move.preview=t.hadPreview?t.startPose:null,Et.querySelector('[data-part="readout"]').textContent="",xa(),Tt("cancel"),!0):!1}function sE(t,e){let r=S.move;if(e==="escape"){if(Ot&&!Ot.hidden)Ot.hidden=!0;else if(!cs()){if(!Cg())if(r.preview)kl();else if(r.enabled)Ai(!1);else return!1}return!0}if(e==="m"&&r.allowed)Ai(!r.enabled);else if(e==="l"&&r.enabled)Rg(r.space==="world"?"local":"world");else if(e==="enter"&&r.preview&&!r.drag)Tt("commit");else if(t.key==="?")Bg(!!Ot?.hidden);else if(e==="a")F.frame(S.bounds||Ft());else return!1;return!0}function Bg(t){Ot&&(Ot.hidden=!t)}function aE(t){S&&(S.showLabels=!!t,Nr&&(Nr.hidden=!S.showLabels))}function nE(){if(!S)return;let t=_b(S.showHarnesses,S.harnesses);t!==S.harnessSignature&&(S.harnessSignature=t,S.showHarnesses||cs(),S.harnessTubes=Eb(S.showHarnesses?S.harnesses:[]),S.scene.setTubes(S.harnessTubes,iE),S.harnessOverlay.signature="",Ug(),Te.key="")}function iE(t){let e=t.selected?Sb:t.color||Yc,r=t.preview?Mb:Number.isFinite(e[3])?e[3]:1;return[e[0],e[1],e[2],r]}function oE(t){S&&(S.routeMode=!!t,S.routeMode||(cs(),U?.style.cursor==="grab"&&(U.style.cursor="")))}function Og(t){let{right:e}=F.basis(),r=br(t),s=br(we(t,e));return r&&s?Math.hypot(s[0]-r[0],s[1]-r[1]):0}function al(t){if(!S?.harnessTubes.length||!Ee)return null;let e=U.getBoundingClientRect(),r=S.routeMode?10:5,s=Bb(S.harnessTubes,[t.clientX-e.left,t.clientY-e.top],br,Og,r);return s?{tube:S.harnessTubes[s.index],pointMm:s.pointMm}:null}function Pg(t,e=!1){S&&(Ye(),S.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Sl(t,e){S?.onHarness?.({type:"drag",phase:t,...Cb(e)})}function Fg(t,e){let r=Rb({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:F.basis(),pxPerMm:Og(e.fromMm)});return r.pointerId=t.pointerId,r.capture=e.capture||"canvas",S.harnessDrag=r,r}function Lg(t){let e=S?.harnessDrag;if(!e)return!1;let r=Nb(e,[t.clientX,t.clientY]);return r&&(S.harnessDrag={...r.drag,pointerId:e.pointerId,capture:e.capture}),r&&S.routeMode&&S.move.allowed&&Sl(r.phase,S.harnessDrag),!0}function jg(t){let e=t?.capture==="overlay"?ma:U;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function Dg(t){let e=S?.harnessDrag;if(!e)return!1;if(jg(e),S.harnessDrag=null,S.routeMode&&S.move.allowed&&e.moved)return Sl("end",e),!0;let r=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return Pg(r,t.shiftKey),!0}function cs(){let t=S?.harnessDrag;return t?(jg(t),S.harnessDrag=null,t.moved&&S.routeMode&&S.move.allowed&&Sl("cancel",t),!0):!1}function cE(t){!S?.routeMode||!U||(U.style.cursor=al(t)?"grab":"")}var lE="http://www.w3.org/2000/svg";function gt(t,e={}){let r=document.createElementNS(lE,t);for(let[s,a]of Object.entries(e))r.setAttribute(s,a);return r}function Ug(){let t=ma;if(!S||!t)return;if(!S.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),S.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(S.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===S.harnessOverlay.signature)return;let{handles:r,flags:s}=Ab(S.harnesses),a=[],n=[];for(let i of s){let o=gt("g",{class:`harness-flag ${i.kind}`});o.append(gt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(gt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=gt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),a.push(o),n.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of r){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=gt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(gt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(gt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(gt("circle",{r:6,class:"handle-body auto"})):c.append(gt("circle",{r:6,class:"handle-body"}),gt("circle",{r:2,class:"handle-dot"}));let l=gt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),a.push(c),n.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...a),t.toggleAttribute("hidden",!n.length),S.harnessOverlay={signature:e,items:n}}function dE(){let t=ma;if(!t||!S)return;if(!S.showHarnesses){t.toggleAttribute("hidden",!0);return}Ug();let e=S.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!(!e.length||!Ee))for(let r of e){let s=br(r.atMm);r.node.style.display=s?"":"none",s&&r.node.setAttribute("transform",`translate(${s[0].toFixed(1)} ${s[1].toFixed(1)})`)}}function uE(){let t=ma;t&&(t.addEventListener("pointerdown",e=>{let r=e.target.closest?.("[data-harness-handle]");if(!S||!r)return;let s=S.harnessOverlay.items.find(a=>a.key===r.dataset.harnessHandle);if(!(!s||s.positionMm==null)){e.preventDefault(),e.stopPropagation(),Fg(e,{harness:s.harness,kind:s.kind,id:s.id,fromMm:s.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{Lg(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{Dg(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>cs()))}function fE(){Nr&&(S.labelsDrawn=null,Nr.replaceChildren(...S.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let r=document.createElement("strong");r.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(r);let s=t.standIn?ca[t.standIn]?.label:"";if(s){let a=document.createElement("span");a.textContent=s,e.append(a)}return t.label=e,e})))}function hE(){if(!Nr||!Ee)return;if(Nr.hidden=!S.showLabels,!S.showLabels){S.labelsDrawn=null;return}let t=U.getBoundingClientRect(),e=xl(),r=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(Ee.matrix,",")}`;if(S.labelsDrawn?.placed===S.placed&&S.labelsDrawn.key===r)return;S.labelsDrawn={placed:S.placed,key:r};let s=t.width/Math.max(1,U.width),a=t.height/Math.max(1,U.height);for(let n of S.placed){if(!n.label)continue;let[i,o,,c,l,d]=n.worldBounds,f=Ts(Ee.matrix,[(i+c)/2,(o+l)/2,d],Ee.viewport),b=f&&f.x>=0&&f.y>=0&&f.x<=U.width&&f.y<=U.height;n.label.hidden=!b,b&&(n.label.style.transform=`translate(${(f.x*s).toFixed(1)}px, ${(f.y*a).toFixed(1)}px) translate(-50%, -100%)`),n.label.classList.toggle("selected",e===n.occurrence.path)}}var Te={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function pE(t,e,r){let s=Ee.matrix,a=!1;for(let h=0;h<16;h+=1)if(s[h]!==Te.matrix[h]){a=!0;break}let n=!1;if(Te.scene!==S.scene&&(Te.scene=S.scene,n=!0,a=!0),a){let h=!n&&Te.at>0;return Te.matrix.set(s),Te.key="",Te.at=t,h&&(Te.movedAt=t),Te.interactive=h,!0}let i=[U.width,U.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,S.showLabels,S.explode,r,ns(),xl(),S.scene.tubeVersion];for(let h of S.scene.renderers){let u=e.get(h);i.push(h.version,h.occurrenceCount,h.selectedOccurrence,h.dimCopper,h.standIn?h.boxColor.join(","):"",u?[...u.visibleLayers].join(","):"",u?.showBoard,u?.layerOffsets?Array.prototype.join.call(u.layerOffsets,","):"")}let o=i.join("|"),c=!!(r||k.activeNetId||k.selectedFeatureId),l=o!==Te.key,d=c&&t-Te.at>=nm,f=Te.interactive&&t-Te.movedAt>=im;if(!(f||l||d||t-Te.at>am))return!1;let m=Te.interactive&&!f&&k.dragging;return Te.interactive=m,Te.key=o,Te.at=t,!0}function zg(t){return{isCurrent(){return Ne(t)},wake(){return wa.wake(t)},nets:()=>M.scene.nets,quietly(e){Xe=!0;try{e()}finally{Xe=!1}},takeEcho(e){let r=Yh(e,rl);return rl=null,r},selectNet:Nl,selectFeature:Or,selectComponent:Cl,clearSelection:Ye,anyEmphasis:ls,showNetProbe:El,restoreVisibility:qg,isolating:()=>k.isolateNet,isolateLitNets:Br,setNetIsolation:us,setGpuBudget(e){k.gpuBudgetBytes=e;for(let r of S?S.boards.values():[M])r.tiersCheckedAt=0},setStatsOverlay:Zg,stats:Qg,pickAt(e,r){return Om(e,r)},getViewState:Gg,setLayerVisible:mm,applyLayerPreset:vm,setShowBoard:wm,setShowComponents:xm,setShowPlaceholders:QE,setShowVias:ZE,setRealisticColors:r2,setBoardAppearance:s2,setBoardLayerVisible:t2,setSeparation:Sm,setNavigationSensitivity:Mm,showNetLayers:Rl}}function bE(){ge.context?.unconfigure?.(),ge.depth?.destroy(),Object.assign(ge,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),Ti.clear(),Ii.clear(),At=null}function ut(){!Mi||Jc||(Jc=!0,queueMicrotask(()=>{Jc=!1,Mi?.(Gg())}))}function Gg(){let t=k.mode==="3d"?M.visible3dLayers:M.desiredCompareLayers;return{mode:k.mode,layers:M.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:Vi(zi(e)),visible:t.has(Number(e.id))})),boardLayers:e2(),showBoard:yr(),showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,showVias:k.showVias,realisticColors:k.realisticColors,appearance:jp(M.stackup,k.appearance),separation:S?S.separation.get(Db())||0:k.separation,navigationSensitivity:k.navigationSensitivity,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||ls(),...S?{boards:DM(),selectedBoard:Db()}:{}}}function Ui(t,e=null){if(S?.move.enabled&&ka(),Xe)return;rl=t;let r=S?.bodyKey??(M.renderer&&!M.renderer.identityOnly?M.renderer.occurrenceKeys[k.selectedOccurrence]:null),s=t&&r!=null?{...t,occurrence:r}:t;ya?.(s&&e?{...s,part:e}:s)}function gE(t){let e=M.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function Ml(t){if(!t||!M.renderer||M.renderer.identityOnly)return t;let e=M.renderer.occurrenceMatrices[k.selectedOccurrence];return e?Ct(e,t):t}function Kg(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function Vg(t,e=M){if(!t)return null;let r=is(t),s=String(t.padNumber||t.pin||t.pinNumber||""),a=e.scene.nets.find(n=>Number(n.id)===Number(t.netId||0));if(r&&s)return{kind:"terminal",sourceContext:"3D",reference:r,pin:s,netUid:a?.uid,netName:a?.name,netCode:a?Number(a.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(r){let n=gl(r,e);return{kind:"component",sourceContext:"3D",reference:r,componentUid:n?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return Kg(a,t)}function Hg(){k.showBoard=!0,k.showComponents=!0,ds(),typeof Ue=="function"&&Ue()}function ls(){return ga().size>0||!!S?.emphasisSets.length}function ga(){let t=new Set(M.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function El(){if(!S&&M.analytic){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}dd(k),ds(),typeof Ue=="function"&&Ue()}function qg(){ud(k),bm(),ds(),typeof Ue=="function"&&Ue()}async function Wg(t,e,r={}){let s=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,a=performance.now();if(t.semanticGeometry.analytic){if(!await vM(t,e,r))return!1}else if(s){if(t.scene.manifestUrl=new URL(s,location.href).toString(),t.scene.manifest=await Xg(t.scene.manifestUrl,t),r.scene_manifest_fetch_parse_ms=performance.now()-a,!Ne(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},r.scene_manifest_fetch_parse_ms=0;a=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Pr(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Pr(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);r.scene_manifest_index_ms=performance.now()-a;let n=SE(t);for(let i of n)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function mE(t,e={},r=null){let s=performance.now(),a=M.semanticGeometry.assets?.components_glb,n=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=a&&!M.deferComponents&&!n?ug(a,M).catch(()=>null):null,o=M.semanticGeometry.analytic?fr.create(U).then(f=>(pr.prewarm(f),f)):null;if(!await Wg(M,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(M.renderer=o?await o:await fr.create(U),e.webgpu_renderer_create_ms=performance.now()-c,!Ne(t)){M.renderer?.dispose?.(),M.renderer=null;return}M.renderer.setBarrels(Do(M.scene.manifest.barrels,M.scene.manifest.layers)),fs(),c=performance.now();let l=await hg(t,M,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Ne(t)||(M.scene.runtimeBounds=l||hs(M.scene.manifest.bbox),F=new ys(M.scene.runtimeBounds),F.setNavigationSensitivity(k.navigationSensitivity),ha&&(await yE(t),!Ne(t)||(await vE(t),!Ne(t)))))return;c=performance.now(),Tl(),Rm(),ha&&(u2(),d2()),Em(),Lm(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Bi.textContent=d[M.viewerReadiness.stage]||"Loading 3D assets",pa(t),M.semanticGeometry.assets?.components_glb&&!M.deferComponents){let f=performance.now();Al(t,M,i).then(()=>{Ne(t)&&(Vb(l),M.renderer?.invalidate?.(),r?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:M.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:M.loadedBytes}))}).catch(()=>{})}else Vb(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-s}async function yE(t=$e){let e=M.semanticGeometry.assets?.schematic_native_manifest||M.semanticGeometry.schematic_vector?.path||M.semanticGeometry.schematic_scene?.path,r=M.semanticGeometry.assets?.schematic_manifest||M.semanticGeometry.schematic_world?.path,s=oe("[data-workspace=schematic]");if(!e&&!r){s.disabled=!0,s.title="No schematic world assets are available";return}let a=[e,r].filter(Boolean),n=null;for(let o of a)try{J.manifestUrl=new URL(o,location.href).toString();let c=await Tn.create(et,J.manifestUrl);if(!Ne(t))return;j=c,j.setFlowOverlayCanvas(xi);break}catch(c){if(n=c,j=null,o===r)throw c}if(!j)throw n||new Error("Failed to load schematic viewer assets");J.manifest=j.manifest,J.pages=j.pages,J.byId=new Map(J.pages.map(o=>[o.id,o])),k.selectedPageId=J.pages[0]?.id||"",j.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(J.rendererMode).toLowerCase())&&(pe=Fn.create(wi,J.manifestUrl,J.manifest,j.featuresByPage,{onSelect:YE,onBlank:Sa,onHighlightNet:dm,onOpenPage:XE,onFallback:o=>{J.domFallbackReason=o,console.warn(o)}}),pe.preloadPages(J.pages)),j.preloadOverview()}async function vE(t=$e){let e=M.semanticGeometry.assets?.bom||M.semanticGeometry.bom?.path,r=oe("[data-workspace=bom]");if(!e){r&&(r.disabled=!0,r.title="No BoM artifact is available");return}try{let s=await Fa.create(ki,new URL(e,location.href).toString(),{onSelectReference:a=>Cl(a,!0)});if(!Ne(t))return;vt=s}catch(s){if(!Ne(t))return;console.warn(s),r&&(r.disabled=!0,r.title=s?.message||"BoM artifact could not be loaded")}}async function Xg(t,e=M){if(e.assetCache)return e.assetCache.fetchJson(String(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return r.json()}var wE=24*1024*1024,Ir={bytes:0,waiting:null};async function xE(t){for(;;){if(Ir.bytes===0||Ir.bytes+t<=wE){Ir.bytes+=t,Ir.waiting??=new Promise(e=>requestAnimationFrame(()=>{Ir.bytes=0,Ir.waiting=null,e()}));return}await Ir.waiting}}function kE(t){return Wf(t.position.length/3,t.indices.length)}function $g(t,e){return t?"all":e?"lit":"none"}function Yg(){return k.mode!=="layer"?M.visible3dLayers:le.phase==="reveal"?ME(le.previous,le.target):M.compareLayers}function SE(t=M){return new Set(t.scene.copperLayers.map(e=>Number(e.id)).filter(Number.isFinite))}function ME(...t){let e=new Set;for(let r of t)for(let s of r||[])e.add(Number(s));return e}function Ft(t=M){return t.scene.runtimeBounds||hs(t.scene.manifest?.bbox)}function Jg(t,e){let{back:r}=F.basis(),s=!!(e||F.orthographic);return{eye:we(F.focus,fe(r,F.distance)),orthographic:s,pixelScale:s?t/Math.max(1e-9,F.orthoScale):t/2/Math.tan(F.fov/2)}}function Qg(){if(S)return EE();let t=M.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!M.renderer||M.renderer.identityOnly;return{occurrences:M.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:M.renderer?.frameStats.triangles||0,draws:M.renderer?.frameStats.draws||0,highlightDraws:M.renderer?.frameStats.highlightDraws||0,highlightPixels:M.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:M.renderer?.gpuMemoryBytes()||0,gpuBreakdown:M.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:M.scene.componentTier,componentEvictions:M.scene.componentEvictions,tileEvictions:M.tileEvictions,visibleTileMisses:M.visibleTileMisses||0,cache:M.assetCache?M.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function EE(){let t=Ke(),e=t.map(r=>r.scene.componentTier);return{occurrences:S.scene.occurrenceCount||0,lod:S.scene.cullCounts(),triangles:S.scene.frameStats.triangles,draws:S.scene.frameStats.draws,gpuMemoryBytes:S.scene.gpuMemoryBytes(),gpuBreakdown:S.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(r=>r==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((r,s)=>r+s.scene.componentEvictions,0),tileEvictions:t.reduce((r,s)=>r+s.tileEvictions,0),visibleTileMisses:t.reduce((r,s)=>r+(s.visibleTileMisses||0),0),cache:t.find(r=>r.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function Zg(t){k.showStats=!!t,ua&&(ua.hidden=!k.showStats),em()}function em(){if(!ua||!k.showStats)return;let t=Qg(),{full:e,board:r,body:s,box:a,culled:n}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+r+s+a} visible)`],["Detail",`${e} full \xB7 ${r} board \xB7 ${s} body \xB7 ${a} box \xB7 ${n} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];ua.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}async function Al(t=$e,e=M,r=null){let s=e.semanticGeometry.assets?.components_glb;if(!s||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let a;try{let d=new URL(s,location.href).toString(),f=(r?await r:null)||await(nl(e)?nl(e)(d):fetch(d,{cache:"no-store"}).then(b=>{if(!b.ok)throw new Error(`Failed to load ${d}: ${b.status}`);return b.arrayBuffer()}));if(!Ne(t)){e.scene.componentTier="idle";return}a=await Lu(f,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3})}catch(d){if(Ne(t)){let f=cd(e.scene.componentFailures,performance.now());e.scene.componentFailures=f.failures,e.scene.componentRetryAt=f.retryAt,e.scene.componentTier="failed"}throw d}if(!Ne(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:n,byteLength:i,featureBounds:o,componentNodeCounts:c}=a;if(await xE([...n.instanced.map(d=>d.primitive),...n.baked].reduce((d,f)=>d+kE(f),0)),!Ne(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[d,f]of o||[]){let b=e.scene.componentFeatures.get(d);b&&TE(b.featureId,f,e)}for(let[d,f]of c||[])e.scene.componentModelCounts.set(d,f);e.hiddenComponentRequest&&Tm(e.hiddenComponentRequest);let l=d=>({kind:"component",layerId:0,material:d.material,color:d.material.baseColor});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(n.instanced.map(d=>({primitive:d.primitive,placements:d.placements,metadata:l(d.primitive)}))),...n.baked.map(d=>e.renderer.addPrimitive(d,l(d)))]}function nl(t=M){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function tm(t,e=M){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let r=e.renderer.cullCounts,s=r.board+r.body>0,a=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(r.full>0||s);a&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&ld(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),a&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&Al($e,e).catch(i=>console.warn("Failed to load components",i));let n=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=n(),!(e.gpuBytes<=k.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>gM&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=n())}var Gb=4e-4,Kb=5e-5,AE={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function Vb(t,e=M){if(!e.renderer)return;let r=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&r.set(i.designator,i);let s=(t?.[5]??8e-4)+Kb,a=(t?.[2]??-8e-4)-Kb,n=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=r.get(i.designator);if(!c||c.bounds||!l)continue;let[d,f,b,m]=l.bbox_mm.map(Number),h=String(l.layer||"").startsWith("B."),u=[d/1e3,-m/1e3,h?a-Gb:s,b/1e3,-f/1e3,h?a:s+Gb];c.bounds=u,c.placeholder=!0,n.push(_E(u,o))}if(n.length)for(let i of Ea(n))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function _E([t,e,r,s,a,n],i){let o=[[[0,0,1],[[t,e,n],[s,e,n],[s,a,n],[t,a,n]]],[[0,0,-1],[[t,a,r],[s,a,r],[s,e,r],[t,e,r]]],[[1,0,0],[[s,e,r],[s,a,r],[s,a,n],[s,e,n]]],[[-1,0,0],[[t,a,r],[t,e,r],[t,e,n],[t,a,n]]],[[0,1,0],[[s,a,r],[t,a,r],[t,a,n],[s,a,n]]],[[0,-1,0],[[t,e,r],[s,e,r],[s,e,n],[t,e,n]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([f,b],m)=>{b.forEach((u,g)=>{c.set(u,(m*4+g)*3),l.set(f,(m*4+g)*3)});let h=m*4;d.set([h,h+1,h+2,h,h+2,h+3],m*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:AE,bounds:[t,e,r,s,a,n]}}function TE(t,e,r=M){let s=r.scene.features.get(Number(t));if(!s||!e.length)return;let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n=0;n<e.length;n+=3)a[0]=Math.min(a[0],e[n]),a[1]=Math.min(a[1],e[n+1]),a[2]=Math.min(a[2],e[n+2]),a[3]=Math.max(a[3],e[n]),a[4]=Math.max(a[4],e[n+1]),a[5]=Math.max(a[5],e[n+2]);s.bounds=s.bounds?[Math.min(s.bounds[0],a[0]),Math.min(s.bounds[1],a[1]),Math.min(s.bounds[2],a[2]),Math.max(s.bounds[3],a[3]),Math.max(s.bounds[4],a[4]),Math.max(s.bounds[5],a[5])]:a}function zi(t,e=M){return jl(t,e.scene.copperLayers)}var IE=[.55,.35,.16,.78];function rm(t=M){return Fp(t.stackup,k.appearance)}function RE(t,e=M){return Dl(t,e.scene.copperLayers)}var NE=.25;function ns(t=M){if(!k.realisticColors||k.mode==="layer"||!yr(t))return 0;let e=S&&S.boards.get(t.key)===t?Eg(t):k.separation;return 1-Ae(e/NE,0,1)}function _i(t,e=M){let r=RE(t,e)?rm(e):Aa.copper;return sm(zi(t,e),r,ns(e))}function sm(t,e,r){return t.map((s,a)=>s+(e[a]-s)*r)}function CE(t,e=$e){if(e===$e&&S&&F){AM(t,e);return}if(e!==$e||!M.renderer||!F)return;if(wa.shouldPause(At)){mt=t;return}let r=performance.now(),s=Math.max(0,t-mt);if(k.workspace==="schematic"&&j){mt=t;let b=j.visiblePages(),m=pe?KE(b):[];j.setDomDetailPageIds(m.map(h=>h.id)),J.visiblePages=j.render(),pe?.syncWorldPages(m,j,{activeNetUid:J.activeNetUid}),jm(),fl(s,performance.now()-r),hl(t),pa(e);return}let a=Math.min(.05,Math.max(0,(t-mt)/1e3));mt=t,F.update(a),M.renderer.resize();let n=mi();M.scene.copperRealism!==ns()&&fs();for(let b of M.renderer.entries)b.layerOffset=n[b.layerId]||0;VE(t),Cr=cm(t);let i=HE(t);Ee={layerId:0,viewport:{x:0,y:0,width:U.width,height:U.height},matrix:F.matrix(U.width,U.height,k.mode==="layer"),lod:Jg(U.height,k.mode==="layer")},M.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=ga(),c=o.size>0&&!!M.analytic&&!!M.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?LE(t,o):1/0;PE(c?o:null),M.renderer.setInnerCopperMode($g(!yr()||k.separation>.001||c,o.size>0));let d=k.mode==="3d"?M.visible3dLayers:Yg(),f={panels:[Ee],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:n,visibleLayers:d,showBoard:yr()&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?OE:Ae(1-k.separation/.1,0,1),xrayParts:c?M.xrayParts:null,boardOpacity:c?BE:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:Cr,layerAlphas:i,visibleTileIds:k.mode==="3d"?M.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c?!M.analytic.overlay:!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&M.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(At=f,UE(t,f)){M.renderer.render(f),M.renderer.prewarmInteractive?.(),ts(),m2();for(let b of Ii)b()}Im(t),tm(t),fl(s,performance.now()-r),hl(t),pa(e)}var am=1e3,nm=1e3/30,im=24,BE=.12,OE=.28;function PE(t){let e=t?[...t].sort((o,c)=>o-c).join(","):"";if(e===M.xrayKey||!M.renderer)return;M.xrayKey=e;let r=_m(),s=ro(M.hiddenComponentRequest||[],r).hiddenFeatureIds;if(!t){M.xrayParts=null,M.renderer.setHiddenFeatureIds(s);return}let a=o=>{let c=od(r,o,s);M.xrayParts=c.shownFeatureIds,M.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let n=M,i=M.analytic;FE(n,t).then(o=>{M!==n||n.analytic!==i||M.xrayKey!==e||a(o)}).catch(()=>{})}async function FE(t,e){let r=t.analytic;if(!r?.pack||!r.netIds)return[];let s=t.netPartCache||=new Map,a=new Set;return await Promise.all([...e].map(async n=>{let i=s.get(n);i||(i=Xp(r,n),s.set(n,i));for(let o of await i)a.add(o)})),a}var hi={key:"",at:-1/0};function LE(t,e){let r=`${[...e].sort((s,a)=>s-a).join(",")}|${k.selectedFeatureId||0}`;return r!==hi.key&&(hi.key=r,hi.at=r==="|0"?-1/0:t),(t-hi.at)/1e3}var Ie={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},At=null,ge={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},Ti=new Ln(3e3),Ii=new Set,gi={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Hb={cullTiles:!0};function jE(t,e){let r=M.renderer;ge.canvas||(ge.canvas=document.createElement("canvas"),ge.context=ge.canvas.getContext("webgpu")),!(ge.width>=t&&ge.height>=e&&ge.depth)&&(ge.width=Math.max(ge.width,t),ge.height=Math.max(ge.height,e),ge.canvas.width=ge.width,ge.canvas.height=ge.height,ge.context.configure({device:r.device,format:r.format,alphaMode:"opaque"}),ge.depth?.destroy(),ge.depth=r.device.createTexture({label:"inset-depth",size:[ge.width,ge.height],format:r.depthFormat,sampleCount:r.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),ge.depthView=ge.depth.createView())}function om(){return!!(M.renderer&&At&&k.workspace==="pcb")}function DE(t,e,r="inset"){if(!om())return!1;let s=t.clientWidth,a=t.clientHeight;if(!s||!a)return!1;let n=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(s*i),c=Math.round(a*i);jE(o,c);let l=Ut(M.scene.runtimeBounds),d=bc(e,s,a,l,e.focusZ??0);Ti.record(r,d,n);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:At.panels[0].lod},b=At.visibleTileIds,m=M.renderer.renderInto({colorView:ge.context.getCurrentTexture().createView(),depthView:ge.depthView,width:ge.width,height:ge.height},f,{...At,panels:[f],visibleTileIds:b,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(ge.canvas,0,0,o,c,0,0,o,c),gi.frames+=1,gi.cpuMs+=performance.now()-n,gi.lastTriangles=m.triangles,!0}function UE(t,e){let r=e.panels[0].matrix,s=!1;for(let f=0;f<16;f+=1)if(r[f]!==Ie.matrix[f]){s=!0;break}if(s){let f=Ie.at>0&&k.mode==="3d"&&!e.compareMode;return e.interactive=f,Ie.matrix.set(r),Ie.key="",Ie.at=t,f&&(Ie.movedAt=t),Ie.interactive=f,!0}let a=[U.width,U.height,M.renderer.version,M.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,M.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,b])=>`${f}:${b}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),n=!!(e.activeNetId||M.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<Vo||!e.xray&&n:!!(n||e.selectedFeatureId))&&t-Ie.at>=nm,c=Ie.interactive&&t-Ie.movedAt>=im;if(!(c||o||a!==Ie.key||!zE(e.visibleTileIds,Ie.tiles)||t-Ie.at>am))return!1;let d=Ie.interactive&&!c&&k.dragging&&k.mode==="3d"&&!e.compareMode;return e.interactive=d,Ie.interactive=d,Ie.key=a,Ie.tiles=e.visibleTileIds,Ie.at=t,!0}function zE(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function GE(t){if(!j||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=j.pagePixelWidth(t),r=t.heightMm/Math.max(1e-6,j.scale),s=j.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:r,sourcePxPerMm:s,area:e*r}}function KE(t){if(!pe||!j)return[];let e=t||[],r=Math.max(1,et.clientWidth*et.clientHeight);return e.map(n=>({page:n,...GE(n)})).filter(n=>n.widthPx>=760&&n.heightPx>=520&&n.area>=r*.36&&n.sourcePxPerMm>=1.25).sort((n,i)=>i.area-n.area).slice(0,1).map(n=>n.page)}function mi(t=M){let e=Ft(t),r=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),s=k.separation*k.separation*Ae(r*.12,8,25)/1e3,a=`${k.separation}:${s}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===a)return t.scene.layerZOffsets;let n=t.scene.layerZOffsets;n.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{n[Number(o.id)]=(i-c)*s}),t.scene.layerZOffsetSignature=a,n}function cm(t){if(k.mode!=="layer")return F.contentScale=2.4*M.scene.layerZOffsets.reduce((h,u)=>Math.max(h,Math.abs(u)),0),Re.key="3d",Re.current.clear(),new Map;let e=M.scene.copperLayers.filter(h=>M.compareLayers.has(Number(h.id))),r=U.width/Math.max(1,U.height),s=Ft(),{columns:a,rows:n,scale:i,pitchX:o,pitchY:c}=nd(e.length,r,s[3]-s[0],s[4]-s[1]);F.contentScale=i;let l=e.map((h,u)=>{let g=u%a,p=Math.floor(u/a);return{layer:h,layerId:Number(h.id),column:g,row:p,offset:[(g-(a-1)/2)*o,((n-1)/2-p)*c,0]}}),d=`${a}x${n}:${l.map(h=>h.layerId).join(",")}`;if(d!==Re.key)Re.key=d,Re.started=t,Re.from=new Map(Re.current),il(s,i,r);else if(Re.fit?.aspect!==r){let{focus:h,scale:u}=Re.fit;F.targetOrthoScale===u&&F.targetFocus.every((g,p)=>g===h[p])?il(s,i,r):Re.fit={focus:h,scale:i,aspect:r}}let f=Ae((t-Re.started)/420,0,1),b=1-Math.pow(1-f,3),m=new Map;for(let h of l){let u=Re.from.get(h.layerId)||[0,0,0],g=h.offset.map((p,y)=>u[y]+(p-u[y])*b);m.set(h.layerId,g),Re.current.set(h.layerId,g)}if(le.phase==="reveal")for(let h of le.previous)m.has(Number(h))||m.set(Number(h),le.previousOffsets.get(Number(h))||[0,0,0]);for(let h of[...Re.current.keys()])l.some(u=>u.layerId===h)||Re.current.delete(h);return m}function il(t,e,r){let s=ms(t);F.targetFocus=[...s],F.targetOrthoScale=e,Re.fit={focus:s,scale:e,aspect:r}}function ol(){if(F)if(k.mode==="layer"&&Re.fit){let{scale:t,aspect:e}=Re.fit;il(Ft(),t,e)}else F.frame(cl())}function Gi(t){let e=new Set([...t].map(Number));if(!(qb(e,M.desiredCompareLayers)&&le.phase!=="idle")){if(M.desiredCompareLayers=e,qb(e,M.compareLayers)){le.phase="idle",le.previous.clear(),le.target.clear();return}le.phase="preload",le.previous=new Set(M.compareLayers),le.target=new Set(e),le.previousOffsets=new Map(Re.current),le.started=performance.now()}}function _l({snap:t=!0}={}){k.mode="layer";let e=new Set(M.desiredCompareLayers);M.compareLayers=e,le.phase="idle",le.previous.clear(),le.target.clear(),Re.key="",F.setAxis("z",!1),M.renderer?.resize(),Cr=cm(performance.now()),t&&F.snap()}function VE(t){if(!(k.mode!=="layer"||le.phase==="idle")){if(le.phase==="preload"){le.phase="reveal",le.started=t,le.previousOffsets=new Map(Re.current),M.compareLayers=new Set(le.target),Re.key="";return}le.phase==="reveal"&&t-le.started>=Zb&&(M.compareLayers=new Set(le.target),le.phase="idle",le.previous.clear(),le.target.clear(),le.previousOffsets.clear())}}function HE(t){if(k.mode!=="layer"||le.phase!=="reveal")return null;let e=Ae((t-le.started)/Zb,0,1),r=e*e*(3-2*e),s=new Map;for(let a of le.previous)s.set(Number(a),le.target.has(Number(a))?1:1-r);for(let a of le.target)s.set(Number(a),le.previous.has(Number(a))?1:r);return s}function qb(t,e){if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function Tl(){if(k.workspace==="schematic"){WE();return}if(k.workspace==="bom"){qE();return}if(k.workspace==="stackup")return;Oi.textContent=M.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Pi.textContent="Layers",Fi.textContent="Visibility and compare",oe('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",oe('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;rs&&(rs.innerHTML=t),yt.innerHTML=`
    ${rs?"":t}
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
    </div>`,qe.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,Ue(),a2()}function qE(){Oi.textContent="BoM A0",Pi.textContent="Bill of Materials",Fi.textContent="Grouped procurement view",oe('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",oe('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=vt?.payload?.counts||{};yt.innerHTML=`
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
    </div>`,qe.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,De.querySelector("#clear-selection")?.addEventListener("click",Ye)}function WE(){Oi.textContent=pe?"Schematic SVG DOM":J.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Pi.textContent="Pages",Fi.textContent=`${J.pages.length} hierarchy instances`,oe('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",oe('[data-panel="view"] .section-heading span').textContent="World navigation",yt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${J.pages.map(t=>`
      <button class="page-row ${t.id===k.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${G(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,De.innerHTML=`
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
    </div>`,yt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Lt(t.dataset.page,!0))}),yt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>yi(t.dataset.pageAction))}),De.querySelector("#entity-search").addEventListener("input",t=>{$E(t.target.value)}),De.querySelector("#frame-selection").addEventListener("click",um),De.querySelector("#clear-selection").addEventListener("click",Sa),qe.querySelector("#show-hierarchy").checked=j?.showHierarchy??!0,qe.querySelector("#show-hierarchy").addEventListener("change",t=>{j.showHierarchy=t.target.checked})}function Lt(t,e){let r=J.byId.get(t);!r||!j||(k.selectedPageId=r.id,k.selectedSchematicFeature=null,j.selectedPageId=r.id,j.selectedFeatureId=0,_t.textContent=JSON.stringify(r,null,2),e&&j.framePage(r),yt.querySelectorAll("[data-page]").forEach(s=>{s.classList.toggle("active",s.dataset.page===r.id)}))}function yi(t){if(!j)return;if(t==="world"){j.frameWorld();return}let e=Math.max(0,J.pages.findIndex(s=>s.id===k.selectedPageId)),r=null;t==="previous"?r=J.pages[(e-1+J.pages.length)%J.pages.length]:t==="next"?r=J.pages[(e+1)%J.pages.length]:t==="parent"&&(r=J.byId.get(J.pages[e]?.parentId)),r&&Lt(r.id,!0)}function XE(t){if(!t||!j)return;if(Sa(),t.kind==="page"&&t.pageId){Lt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=J.pages.find(n=>n.sheetInstancePath===t.sheetInstancePath)||J.byId.get(k.selectedPageId),r=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),s=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),a=J.pages.find(n=>{if(e&&n.parentId&&n.parentId!==e.id)return!1;let i=String(n.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&n.name===s})||J.pages.find(n=>{let i=String(n.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&n.name===s});a&&Lt(a.id,!0)}function $E(t){let e=De.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=J.pages.filter(n=>`${n.name} ${n.sheetPath}`.toLowerCase().includes(r)).slice(0,8),a=M.scene.nets.filter(n=>String(n.name).toLowerCase().includes(r)).slice(0,8);e.innerHTML=[...s.map(n=>`<button data-page="${n.id}"><b>${G(n.name)}</b><span>Page ${n.sheetNumber}</span></button>`),...a.map(n=>`<button data-schematic-net="${n.id}"><b>${G(n.name)}</b><span>${(J.manifest.netToPages?.[n.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(n=>{n.addEventListener("click",()=>Lt(n.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(n=>{n.addEventListener("click",()=>lm(Number(n.dataset.schematicNet),!0))})}function lm(t,e){let r=M.scene.nets.find(a=>Number(a.id)===t);if(!r||!j)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,j.selectedFeatureId=0,j.selectedFeatureKey="",j.selectedSourceId="",J.activeNetUid=r.uid,j.activeNetUid=r.uid,pe?.setHighlightedNet(r.uid),_t.textContent=JSON.stringify(r,null,2),dt();let s=J.manifest.netToPages?.[r.uid]||[];e&&s.length&&Lt(s[0],!0)}function dm(t,e=null){let r=M.scene.nets.find(s=>s.uid===t);r&&(k.activeNetId=Number(r.id),J.activeNetUid=r.uid,j&&(j.activeNetUid=r.uid,j.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),j.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",j.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),pe?.setHighlightedNet(r.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),_t.textContent=JSON.stringify(e?{...e,net:r}:r,null,2),dt())}function Sa(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,J.activeNetUid="",j&&(j.activeNetUid="",j.selectedFeatureId=0,j.selectedFeatureKey="",j.selectedSourceId=""),pe?.setSelection(null),pe?.setHighlightedNet(""),_t.textContent="No object selected",dt()}function um(){let t=J.byId.get(k.selectedPageId);t?j.framePage(t):j.frameWorld()}function YE(t){k.selectedPageId=t.sheetInstancePath&&J.pages.find(s=>s.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),j&&(j.selectedPageId=k.selectedPageId,j.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?M.scene.nets.find(s=>s.uid===t.netUid):null,r=t.reference?M.scene.componentFeatures.get(t.reference):null;r&&(k.selectedFeatureId=Number(r.featureId||0),vt?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),_t.textContent=JSON.stringify({...t,net:e,component:r},null,2),dt()}function JE(t){let{page:e,feature:r}=t;if(!r){k.selectedSchematicFeature=null,j.selectedFeatureId=0,Lt(e.id,!1),dt();return}let s=Number(r.id||0);if(k.selectedPageId=e.id,j.selectedPageId=e.id,j.selectedFeatureId=s,k.selectedSchematicFeature={...r,pageId:e.id},k.selectionAnchor=null,r.netUid){let a=M.scene.nets.find(n=>n.uid===r.netUid);if(a){lm(Number(a.id),!1),k.selectedSchematicFeature={...r,pageId:e.id},j.selectedFeatureId=s;return}}if(r.reference){let a=M.scene.componentFeatures.get(r.reference);if(a){Or(Number(a.featureId),!1),k.selectedSchematicFeature={...r,pageId:e.id},j.selectedFeatureId=s;return}}k.activeNetId=0,k.selectedFeatureId=0,j.activeNetUid="",_t.textContent=JSON.stringify({page:e.name,...r},null,2),dt()}function ds(){let t=k.isolateNet,e=De?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let r=ye?.querySelector?.("[data-action=isolate]");r?.classList.toggle("active",t),r?.setAttribute("aria-pressed",String(t));let s=qe?.querySelector?.("#show-board");s&&(s.checked=yr());let a=qe?.querySelector?.("#show-components");a&&(a.checked=k.showComponents),ut()}function fm(){let t=new Set;for(let e of ga())for(let r of Ki(e))t.add(r);return t}function Ki(t,e=M){let r=e.analytic?.analytic.netLayers(t);if(r?.size)return new Set(r);let s=new Set,a=e.scene.nets.find(i=>Number(i.id)===Number(t)),n=new Set(e.scene.copperLayers.map(i=>Number(i.id)));for(let i of Object.keys(a?.layerBoundsMm||{})){let o=Number(i);n.has(o)&&s.add(o)}if(!s.size){let i=new Map(e.scene.copperLayers.map(o=>[o.name,Number(o.id)]));for(let o of a?.metrics?.layers||[]){let c=i.get(o);c!=null&&s.add(c)}}return s}function Br(){if(S){for(let e of Ke())ji(e);return}let t=fm();hm(t.size?t:M.preIsolation3dLayers,t.size?t:M.preIsolationCompareLayers),Ue()}function hm(t,e){t&&(M.visible3dLayers=new Set(t)),e&&pm(e)}function pm(t){if(k.mode==="layer"){Gi(t);return}M.compareLayers=new Set(t),M.desiredCompareLayers=new Set(t)}function yr(t=M){return pd(k,t.visible3dLayers.size,t.scene.copperLayers.length)}function bm(){if(S){BM();return}let t=no(M,"3d",k.isolateNet),e=no(M,"layer",k.isolateNet);t&&(M.visible3dLayers=t),e&&pm(e),(t||e)&&M.renderer?.invalidate?.()}function us(t){let e=!!(t&&ls()),r=k.isolateNet;e&&!k.isolateNet&&!S&&(M.preIsolation3dLayers=new Set(M.visible3dLayers),M.preIsolationCompareLayers=new Set(M.desiredCompareLayers.size?M.desiredCompareLayers:M.compareLayers)),k.isolateNet=e,S||k.isolateNet?Br():(M.preIsolation3dLayers||M.preIsolationCompareLayers)&&(hm(M.preIsolation3dLayers,M.preIsolationCompareLayers),M.preIsolation3dLayers=null,M.preIsolationCompareLayers=null),fd(k,r,e),ds(),Ue()}function Ue(){bd(k,(S?Ke():[M]).every(s=>s.visible3dLayers.size>=s.scene.copperLayers.length)),(rs||yt).querySelectorAll("[data-mode]").forEach(s=>{let a=s.dataset.mode===k.mode;s.classList.toggle("active",a),s.setAttribute("aria-pressed",String(a))}),qe.querySelector("#show-board").checked=yr(),qe.querySelector("#show-components").checked=k.showComponents,qe.querySelector("#separation").value=k.separation;let t=qe.querySelector("#navigation-sensitivity");t&&(t.value=k.navigationSensitivity);let e=yt.querySelector(".layer-list"),r=k.mode==="3d"?M.visible3dLayers:M.desiredCompareLayers;e.innerHTML=M.scene.copperLayers.map((s,a)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${s.id}" ${r.has(Number(s.id))?"checked":""}>
      <span class="swatch" style="background:${Vi(zi(s))}"></span>
      <span>${G(s.name)}</span><small>${a+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(s=>s.addEventListener("change",()=>{mm(Number(s.dataset.layer),s.checked)})),ds()}function gm(t){t==="layer"?_l():(k.mode="3d",F.frame(Ft()),F.snap(),M.visibleTileIds=new Set),Ue()}function mm(t,e,r=null){if(S){let s=Number(t);ym(r),Di(r==null?null:[r],a=>e?a.delete(s):a.add(s));return}if(ao(M,k.mode,k.isolateNet),k.mode==="3d")e?M.visible3dLayers.add(t):M.visible3dLayers.delete(t),M.renderer?.invalidate?.();else{let s=new Set(M.desiredCompareLayers);e?s.add(t):s.delete(t),Gi(s)}Ue()}function ym(t){t==null?S.preNetHiddenLayers.clear():S.preNetHiddenLayers.delete(String(t))}function vm(t,e=null){if(S){ym(e),Di(e==null?null:[e],(s,a)=>{let n=a?.scene.copperLayers||[];s.clear(),n.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===n.length-1)||t==="inner"&&o>0&&o<n.length-1||s.add(Number(i.id))})});return}ao(M,k.mode,k.isolateNet);let r=k.mode==="3d"?M.visible3dLayers:new Set;r.clear();for(let[s,a]of M.scene.copperLayers.entries())(t==="all"||t==="outer"&&(s===0||s===M.scene.copperLayers.length-1)||t==="inner"&&s>0&&s<M.scene.copperLayers.length-1)&&r.add(Number(a.id));k.mode==="3d"?M.renderer?.invalidate?.():Gi(r),Ue()}function wm(t){hd(k,t,()=>us(!1)),Ue()}function xm(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,ds()}function QE(t){k.showPlaceholders=!!t;for(let e of S?Ke():[M])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);ut()}function ZE(t){k.showVias=!!t;for(let e of S?Ke():[M])Il(e);ut()}function km(t){let e=t?.analytic;return e?e.viaOperationIds?Promise.resolve(e.viaOperationIds):e.barrelOperations?.size?(e.viaOperationsPromise||(e.viasRead=!0,e.viaOperationsPromise=Wp(e).then(r=>t.analytic!==e?null:(e.viaOperationIds=r,e.analytic.markVias(r),k.workspace==="stackup"&&t===M&&Hi(),r))),e.viaOperationsPromise):(e.viasRead=!0,e.viaOperationIds=new Set,Promise.resolve(e.viaOperationIds)):null}function Il(t){let e=t.analytic;e&&(e.analytic.setViasHidden(!k.showVias),!(k.showVias||e.viasRead)&&km(t))}function e2(){let t=new Set((M.scene?.layers||[]).map(s=>String(s.name))),e=new Set(k.hiddenBoardLayers),r=s=>{let a=(M.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===s),n=a?.color||a?.material?.baseColor;return n?Vi(n):fM[s]};return uM.filter(s=>!t.size||t.has(s.name)).map(s=>({...s,color:r(s.role),visible:!e.has(`${s.role}:${s.side}`)}))}function t2(t,e,r){let s=`${t}:${e}`,a=new Set(k.hiddenBoardLayers);r?a.delete(s):a.add(s),k.hiddenBoardLayers=[...a];for(let n of S?Ke():[M])n.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);ut()}function r2(t){k.realisticColors=!!t;for(let e of S?Ke():[M])fs(e);ut()}function s2(t){k.appearance=Lp(k.appearance,t);for(let e of S?Ke():[M])e.renderer&&(e.renderer.stackupLooks=Lc(e.stackup,k.appearance)),fs(e);ut()}function fs(t=M){if(!t.renderer)return;let e=new Map(t.scene.layers.map(r=>[Number(r.id),r]));for(let r of t.renderer.entries)r.kind==="copper"&&(r.color=_i(e.get(Number(r.layerId)),t));t.renderer.copperColors=new Map([...e].map(([r,s])=>[r,_i(s,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(sm(IE,[...rm(t).slice(0,3),.78],ns(t))),t.scene.copperRealism=ns(t)}function Sm(t,e=null){if(S){FM(Ae(Number(t)||0,0,1),e);return}k.separation=Ae(Number(t)||0,0,1),ut()}function Mm(t){let e=Oa(t);k.navigationSensitivity=e,F?.setNavigationSensitivity(e),pM(e);let r=qe?.querySelector("#navigation-sensitivity");r&&(r.value=e),ut()}function a2(){(rs||yt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{gm(e.dataset.mode)})),yt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{vm(e.dataset.preset)})),qe.querySelector("#show-board").addEventListener("change",e=>{wm(e.target.checked)}),qe.querySelector("#show-components").addEventListener("change",e=>{xm(e.target.checked)}),qe.querySelector("#separation").addEventListener("input",e=>{Sm(e.target.value)}),qe.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{Mm(e.target.value)}),De.querySelector("#clear-selection").addEventListener("click",Ye),De.querySelector("#isolate-net").addEventListener("click",()=>{us(!k.isolateNet)}),De.querySelector("#frame-selection").addEventListener("click",Pl),De.querySelector("#show-net-layers").addEventListener("click",Rl);let t=De.querySelector("#entity-search");t.addEventListener("input",()=>Am(t.value))}function Em(){Rr(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,r=k.activeTab===e&&!Pt.classList.contains("panel-collapsed");k.activeTab=e,Pt.classList.toggle("panel-collapsed",r),Rr(".rail-tab").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.tab===e)}),Rr(".tab-panel").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.panel===e)})}))}function Rl(){if(S){CM();return}let t=k.activeNetId?Ki(k.activeNetId):fm();t.size&&(gd(M,k.mode,k.isolateNet,k.mode==="3d"?M.visible3dLayers:M.desiredCompareLayers),k.mode==="3d"?(M.visible3dLayers=t,M.renderer?.invalidate?.()):Gi(t),Ue())}function Am(t){let e=De.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=M.scene.nets.filter(n=>String(n.name).toLowerCase().includes(r)).slice(0,8),a=[...M.scene.componentFeatures.values()].filter(n=>!M.hiddenComponents.has(String(n.designator||""))&&`${n.designator} ${n.value} ${n.footprint}`.toLowerCase().includes(r)).slice(0,6);e.innerHTML=[...s.map(n=>`<button data-net="${n.id}"><b>${G(n.name)}</b><span>${G(n.netClass||"")}</span></button>`),...a.map(n=>`<button data-feature="${n.featureId}"><b>${G(n.designator)}</b><span>${G(n.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(n=>{n.addEventListener("click",()=>Nl(Number(n.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(n=>{n.addEventListener("click",()=>Or(Number(n.dataset.feature),!0))})}function Nl(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let r=M.scene.nets.find(s=>Number(s.id)===t);k.workspace==="schematic"&&r&&j&&(J.activeNetUid=r.uid,j.activeNetUid=r.uid),El(),_t.textContent=JSON.stringify(r||{},null,2),dt(),k.isolateNet&&Br(),e&&r?.boundsMm&&F.frame(Bl(Ml(Pr(r.boundsMm)))),Ui(Kg(r))}function Or(t,e=!1){let r=M.scene.features.get(t);if(r?.kind==="component"&&La(is(r),M.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(r?.netId||0);let s=is(r);s&&vt?.setSelectionByReference(s,{scroll:k.workspace==="bom"});let a=Vg(r);a?.kind==="net"||a?.kind==="terminal"&&k.activeNetId?El():Hg(),_t.textContent=r?JSON.stringify(r,null,2):"No object selected",dt(),k.isolateNet&&k.activeNetId&&Br(),e&&r?.bounds&&Ol(r),Ui(a)}function Cl(t,e=!1){if(La(t,M.hiddenComponents))return;let r=M.scene.componentFeatures.get(t);if(vt?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!r?.featureId)return;Hg(),Or(Number(r.featureId),!1);let s=n2(t);if(s){let{page:a,feature:n}=s;k.selectedPageId=a.id,k.selectedSchematicFeature={...n,pageId:a.id},j&&(j.selectedPageId=a.id,j.selectedFeatureId=Number(n.id||0)),pe?.setSelection?.({kind:"component",featureKey:n.stableKey||"",sheetInstancePath:n.sheetInstancePath||a.sheetInstancePath||"",sourceId:n.sourceId||n.uuid||"",reference:t,feature:n,pageId:a.id}),e&&k.workspace==="schematic"&&(Lt(a.id,!0),pe?.frameSelection?.())}if(e&&k.workspace==="pcb"){let a=M.scene.features.get(Number(r.featureId));a?.bounds&&Ol(a,!0)}dt()}function is(t){return t?.designator||t?.reference||t?.componentDesignator||""}function _m(t=M){return id(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function Tm(t){M.hiddenComponentRequest=t;let e=ro(t,_m());M.hiddenComponents=e.hiddenReferences,M.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),M.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let r=is(M.scene.features.get(k.selectedFeatureId));La(r,M.hiddenComponents)&&Ye();let s=De.querySelector("input");return s?.value&&Am(s.value),e}function Bl(t,e=[...Cr.keys()]){if(k.mode!=="layer"||!t)return t;let r=[];for(let s of e){let a=Cr.get(Number(s));a&&r.push([t[0]+a[0],t[1]+a[1],0,t[3]+a[0],t[4]+a[1],0])}return r.length?Fr(r):t}function Ol(t,e=!1){if(!t?.bounds)return;let r=Ml(t.bounds),s=e||t.kind==="component"||!!is(t);if(k.mode==="layer"){let a=M.scene.copperLayers,n=(r[2]+r[5])*.5<0?a[a.length-1]:a[0];F.frame(Bl(r,s&&n?[Number(n.id)]:void 0));return}if(s){let n=(r[2]+r[5])*.5<0,i=F.isBelow();n!==i&&F.setAxis("z",n)}F.frame(r)}function n2(t){if(!t||!j?.featuresByPage)return null;let e=J.byId.get(k.selectedPageId),r=[...e?[e]:[],...(J.pages||[]).filter(a=>a.id!==e?.id)],s=a=>{let n=String(a.kind||"").toLowerCase();return n==="component"||n==="symbol_body"||n==="symbol_instance"?0:n==="symbol_reference"?1:n.startsWith("pin")?2:3};for(let a of r){let n=(j.featuresByPage[a.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>s(i)-s(o));if(n.length)return{page:a,feature:n[0]}}return null}function Ye(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=ls(),e=k.isolateNet;t?(bm(),e?Br():Ue()):(e&&us(!1),qg()),J.activeNetUid="",j&&(j.activeNetUid=""),pe?.setSelection(null),pe?.setHighlightedNet(""),_t.textContent="No object selected",vt?.clearSelection?.(),dt(),Ui(null)}function vi(t){return`<div class="selection-properties">${t.map(([e,r])=>`
    <div class="selection-property">
      <small>${G(e)}</small>
      <strong title="${G(String(r))}">${G(String(r))}</strong>
    </div>`).join("")}</div>`}function Ri(t,e,r){return`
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
      <div class="selection-card-title"><small>${G(t)}</small><strong>${G(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function i2(t){let r=(M.topology.net_details?.[t.uid]||{}).terminals||[],s=t.metrics||{},a=Number(s.traceLengthMm||0).toFixed(2),n=s.objectCounts?.via||0,i=r.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=r.length?r.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${G(f.designator)}" data-pin="${G(f.pin)}">
        <span class="refdes-col"><strong>${G(f.designator)}</strong></span>
        <span class="pin-col">Pin ${G(f.pin)}</span>
        <span class="val-col" title="${G(f.value||"")}">${G(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${Ri("Net",t.name,c)}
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
          <strong title="${G(l)}">${G(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(s.layers||[]).length?s.layers.map(f=>`<span class="layer-badge">${G(f)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${d}
        </div>
      </div>
    </div>`}function o2(t,e=null){let r=gl(t.designator),s=r?r.value:t.value||"Not specified",a=r?r.footprint:t.footprint||"Not specified",n=r?.parameters||{},i=n.Manufacturer||n.Mfr||"",o=n["Manufacturer Part Number"]||n.MPN||n["Part Number"]||"",c=n.kicad_dnp==="true"||n.DNP==="true"||n.kicad_in_bom==="false",l="";(i||o)&&(l=`
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${G(i)}">${G(i||"-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${G(o)}">${G(o||"-")}</span>
          </div>
        </div>
      </div>`);let d="";return e&&(d=`
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${G(e.pinNumber||e.pin||"")}</span>
            <span title="${G(e.pinName||"")}">${G(e.pinName||"No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${G(e.netName||"")}">${G(e.netName||"Not connected")}</span>
          </div>
        </div>
      </div>`),`
    ${Ri("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${vi([["Value",s],["Footprint",a.split(":").pop()||a]])}
      ${l}
      ${d}
    </div>`}function c2(t,e){let r=String(t.kind||"").toLowerCase(),s=r.startsWith("pin");if(r==="component"||r.includes("symbol"))return`
      ${Ri("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${vi([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${vi([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let n=s?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${Ri(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${vi(n)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${s?"Pin UUID":"UUID"}</strong></span>
          <span title="${G(t.uuid||t.sourceId||"")}">${G(t.uuid||t.sourceId||"-")}</span>
          <span title="${G(t.objectId||"")}">${G(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${G(e?.name||"Unknown")}</span>
          <span title="${G(t.sheetInstancePath||"")}">${G(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function dt(){if(ut(),k.workspace==="bom"){ye.hidden=!0,ye.innerHTML="";return}let t=M.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,r=k.workspace==="schematic"?k.selectedSchematicFeature:null,s=r?J.byId.get(r.pageId):null,a=k.activeNetId?M.scene.nets.find(f=>Number(f.id)===k.activeNetId):null;if(!a&&r&&(r.netUid?a=M.scene.nets.find(f=>f.uid===r.netUid):r.netName&&(a=vr(M.scene.nets,r.netName))),!e&&r){let f=r.reference||r.componentDesignator||r.designator;f&&(e=M.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!a&&!r){ye.hidden=!0,ye.innerHTML="";return}let n="";if(a)n=i2(a);else if(e){let f=r?.kind?.startsWith("pin")?r:null;n=o2(e,f)}else r&&(n=c2(r,s));ye.innerHTML=`
    ${n}
    <div class="selection-card-actions">
      ${a?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,ye.hidden=!1;let i=k.workspace==="schematic"?et:U,o=k.selectionAnchor,c=ye.offsetWidth||360,l=ye.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),b=Math.max(16,i.clientHeight-l-24);ye.style.left=`${Ae(o.x+18,16,f)}px`,ye.style.top=`${Ae(o.y+18,16,b)}px`}else ye.style.left="20px",ye.style.top="20px";if(ye.querySelector(".selection-card-close").addEventListener("click",Ye),ye.querySelector("[data-action=frame]").addEventListener("click",Pl),a){let f=ye.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{us(!k.isolateNet)});let b=ye.querySelector("[data-action=net-layers]");b&&b.addEventListener("click",Rl),ye.querySelectorAll(".pin-row-interactive").forEach(m=>{m.addEventListener("click",()=>{let h=m.dataset.ref,u=m.dataset.pin;if(!h)return;let y=((M.topology.net_details?.[a.uid]||{}).terminals||[]).find(w=>w.designator===h&&w.pin===u),v=mM(y);v?Or(v,!0):Cl(h,!0)})})}let d=ye.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let f=d.dataset.netName;if(!f)return;let b=vr(M.scene.nets,f);b&&Nl(Number(b.id),!0)})}function Pl(){if(k.workspace==="schematic"){um();return}let t=M.scene.features.get(k.selectedFeatureId);if(t?.bounds)Ol(t);else{let e=M.scene.nets.find(r=>Number(r.id)===k.activeNetId);e?.boundsMm&&F.frame(Bl(Ml(Pr(e.boundsMm))))}}function Wb(t){let e=U.getBoundingClientRect(),r=Math.max(1,e.width||U.clientWidth||1),s=Math.max(1,e.height||U.clientHeight||1),a=(t.clientX-e.left)/r*2-1,n=1-(t.clientY-e.top)/s*2;return{ndcX:a,ndcY:n,width:r,height:s}}function cl(){return S&&S.bounds||Ft()}function pi(t){return t.pointerType==="touch"&&!t.isPrimary}function Ni(){k.mode==="3d"&&bl?.show(performance.now(),F.pivot())}function Im(t){bl?.update(t,k.dragging&&k.mode==="3d",e=>k.mode==="3d"&&Ee?Ts(Ee.matrix,e??F.focus,{x:0,y:0,width:U.clientWidth,height:U.clientHeight}):null)}function Rm(){oe("#fit-view")?.addEventListener("click",ol),U.addEventListener("contextmenu",t=>t.preventDefault()),U.addEventListener("pointerdown",t=>{if(!pi(t)){if(S){S.framed=!0;let e=t.button===0?al(t):null;if(e&&S.routeMode&&S.move.allowed&&!t.shiftKey){Fg(t,{harness:e.tube.harness,kind:"segment",id:e.tube.id,fromMm:e.pointMm}),U.setPointerCapture(t.pointerId);return}S.harnessClick=e}if(k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",k.dragMode==="orbit"&&F){let{ndcX:e,ndcY:r,width:s,height:a}=Wb(t);F.beginOrbitPivot(e,r,s,a,k.mode==="layer",cl())}else F?.clearOrbitPivot?.();U.setPointerCapture(t.pointerId)}}),U.addEventListener("pointermove",t=>{if(pi(t)||S?.harnessDrag&&Lg(t))return;if(!k.dragging){cE(t);return}let e=t.clientX-k.lastX,r=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?F.pan(e,r,U.clientHeight,k.mode==="layer"):F.orbit(e,r),Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3&&Ni()}),U.addEventListener("pointerup",async t=>{if(pi(t))return;if(S?.harnessDrag){Dg(t),U.hasPointerCapture?.(t.pointerId)&&U.releasePointerCapture(t.pointerId);return}if(k.dragging=!1,F?.clearOrbitPivot?.(),U.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3){S&&(S.harnessClick=null);return}let e=S?.harnessClick||null;if(S&&(S.harnessClick=null),e){Pg({harness:e.tube.harness,kind:"segment",id:e.tube.id,pointMm:e.pointMm},t.shiftKey);return}k.clickSelect&&(t.button===0?await Yb(t):t.button===2&&await f2(t))}),U.addEventListener("pointercancel",t=>{pi(t)||(cs(),k.dragging=!1,F?.clearOrbitPivot?.(),S&&(S.harnessClick=null))}),U.addEventListener("dblclick",async t=>{k.clickSelect&&(S&&al(t)||(await Yb(t),k.selectedFeatureId||k.activeNetId?Pl():ol()))}),U.addEventListener("wheel",t=>{if(!F)return;S&&(S.framed=!0),t.preventDefault();let e=k.mode==="layer",r=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,U.clientHeight):1,s=t.deltaX*r,a=t.deltaY*r,{ndcX:n,ndcY:i,width:o,height:c}=Wb(t),l=cl(),d=l?(l[2]+l[5])*.5:0;if(t.ctrlKey){F.dollyAt(a*3.5,n,i,o,c,e,d);return}if(t.shiftKey||Math.abs(s)>.5&&Math.abs(s)>Math.abs(a)*.35){let f=t.shiftKey&&Math.abs(s)<.5?-a:-s,b=t.shiftKey&&Math.abs(s)<.5?0:-a;F.pan(f,b,U.clientHeight,e),Ni()}else F.dollyAt(a,n,i,o,c,e,d)},{passive:!1}),window.addEventListener("keydown",Fm),l2()}function l2(){let t=!1,e,r,s=0,a=0;ye.addEventListener("pointerdown",n=>{if(!n.target.closest(".selection-card-head")||n.target.closest(".selection-card-close"))return;t=!0,ye.classList.add("dragging");let o=ye.getBoundingClientRect();s=o.left,a=o.top,e=n.clientX,r=n.clientY,ye.setPointerCapture(n.pointerId),n.stopPropagation()}),ye.addEventListener("pointermove",n=>{if(!t)return;let i=n.clientX-e,o=n.clientY-r,c=k.workspace==="schematic"?et:U,l=ye.offsetWidth||360,d=ye.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),b=Math.max(16,c.clientHeight-d-24),m=Ae(s+i,16,f),h=Ae(a+o,16,b);ye.style.left=`${m}px`,ye.style.top=`${h}px`,k.selectionAnchor={x:m-18,y:h-18},n.stopPropagation()}),ye.addEventListener("pointerup",n=>{t&&(t=!1,ye.classList.remove("dragging"),ye.releasePointerCapture(n.pointerId),n.stopPropagation())})}function d2(){Rr("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>Nm(t.dataset.workspace))})}function Nm(t){if(t==="schematic"&&!j||t==="bom"&&!vt)return;k.workspace=t,Pt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Pt.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&Ci("layers");let e=oe('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let r=t==="schematic",s=t==="bom",a=t==="stackup";if(U.hidden=r||s||a,et&&(et.hidden=!r),wi&&(wi.hidden=!r||!pe),xi&&(xi.hidden=!r),ki&&(ki.hidden=!s),rt&&(rt.hidden=!a),me.hidden=r||s||a,tl&&(tl.hidden=r||s||a),da.hidden=r||s||a,fa&&(fa.hidden=!r),Rr("[data-workspace]").forEach(n=>{n.classList.toggle("active",n.dataset.workspace===t)}),Bi.textContent=s?"Semantic BoM active":r?pe?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":a?"Layer Stackup active":"WebGPU semantic glTF active",r&&!J.fitted&&(j.resize(),j.frameWorld(),J.fitted=!0),!r&&!s&&!a&&(M.renderer?.resize(),k.mode==="layer"&&_l()),a)try{Hi()}catch(n){console.error("Failed to render stackup workspace",n),rt&&(rt.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${G(n?.message||String(n))}
          </div>
        `)}Tl(),dt()}function u2(){et.addEventListener("pointerdown",t=>{pe?.worldActive||pe?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,et.setPointerCapture(t.pointerId))}),et.addEventListener("pointermove",t=>{if(pe?.worldActive||pe?.active||!k.schematicDragging||!j)return;let e=t.clientX-k.schematicLastX,r=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,j.pan(e,r)}),et.addEventListener("pointerup",async t=>{if(!(pe?.worldActive||pe?.active)&&(k.schematicDragging=!1,et.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await j.pickFeature(t.clientX,t.clientY);e?JE(e):Sa()}}),et.addEventListener("dblclick",t=>{if(pe?.worldActive||pe?.active)return;let e=j.hitPage(t.clientX,t.clientY);e&&Lt(e.id,!0)}),et.addEventListener("wheel",t=>{pe?.worldActive||pe?.active||(t.preventDefault(),j.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Xb(t,e=11,r=32){let s=gr(t,nt),a=gr([t[0]+1e-4,t[1],t[2]],nt),n=gr([t[0],t[1]+1e-4,t[2]],nt);if(!s||!a||!n)return null;let i=Math.max(Math.hypot(a.x-s.x,a.y-s.y),Math.hypot(n.x-s.x,n.y-s.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<r;l++){let d=2*Math.PI*l/r,f=gr([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],nt);if(!f)return null;c.push(f)}return{centre:s,ring:c}}function Zc(t,e){if(!Ee||!U)return null;let r=U.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,a=1-(e-r.top)/r.height*2;return Gh(Ee.matrix,s,a)}var $b=0;async function Yb(t){if(!Fl())return;let e=++$b,r=U.getBoundingClientRect();k.selectionAnchor={x:t.clientX-r.left,y:t.clientY-r.top};let s=await Cm(t);if(e===$b){if(S){IM(s);return}(s.kind==="feature"||s.kind==="board")&&(k.selectedOccurrence=s.occurrenceIndex),s.featureId?Or(s.featureId,!0):Ye()}}async function f2(t){if(!Fl()||!Ei)return;let e=await Cm(t),r=S?S.placements.get(e.occurrenceKey)?.board:M;if(!r)return;let s=r.scene.features.get(e.featureId),a=is(s),n=a?gl(a,r):null;Ei({clientX:t.clientX,clientY:t.clientY,reference:a||void 0,value:String(n?.value||s?.value||"")||void 0})}function Fl(){return!!(Ee&&(S||M.renderer&&At))}function Cm(t){let e=U.getBoundingClientRect();return Bm((t.clientX-e.left)*U.width/e.width,(t.clientY-e.top)*U.height/e.height)}async function Bm(t,e){if(S){let s=await TM(t,e);if(s?.kind!=="analytic"||!s.renderer)return s;let a=Ke().find(i=>i.renderer===s.renderer);if(!a?.analytic)return s;let n=await si(a.analytic,s.operationIndex)||await zc(a.analytic,s.operationIndex,a.scene);return{...s,featureId:n||null}}let r=await h2(t,e);if(r?.kind==="analytic"&&M.analytic){let s=await si(M.analytic,r.operationIndex)||await zc(M.analytic,r.operationIndex,M.scene);return{...r,featureId:s||null}}return r}function h2(t,e){return M.renderer.pick(Ee,t,e,At)}async function Om(t,e){if(!Fl())return null;let r=U.getBoundingClientRect(),s=await Bm((t-r.left)*U.width/r.width,(e-r.top)*U.height/r.height),a=S?S.placements.get(s.occurrenceKey)?.board:M,n=s.featureId&&a?Vg(a.scene.features.get(s.featureId),a):null;return{...s,renderer:void 0,selection:n}}function Pm(t,e,r){let s=t.scene.componentFeatures.get(String(e)),a=s?t.scene.features.get(Number(s.featureId))?.bounds:null;if(!a)return null;let n=a[2]+a[5]>=0;return r([(a[0]+a[3])/2,(a[1]+a[4])/2,n?a[5]:a[2]])}function gr(t,e){if(!Ee)return null;let r=Ts(Ee.matrix,Ro(e,t),Ee.viewport);if(!r)return null;let s=U.getBoundingClientRect();return{x:s.left+r.x*s.width/U.width,y:s.top+r.y*s.height/U.height}}function p2(t,e){if(!S||!U)return null;let r=U.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,a=1-(e-r.top)/r.height*2,n=zh(F,s,a,r.width/Math.max(r.height,1)),i=S.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=Vh(i,n);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/vl),normal:o.normal,toCamera:n.direction.map(c=>-c)}:null}function Fm(t){if(!va())return;if(Ed(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(Ad(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),Ci("search"),De.querySelector("#entity-search")?.focus();else if(e==="escape")J.activeNetUid?(J.activeNetUid="",k.activeNetId=0,j.activeNetUid="",pe?.setHighlightedNet(""),dt()):Sa();else if(e==="~"||t.key==="~"){t.preventDefault();let r=k.selectedSchematicFeature?.netUid;r&&(J.activeNetUid===r?(J.activeNetUid="",k.activeNetId=0,j.activeNetUid="",pe?.setHighlightedNet("")):dm(r,k.selectedSchematicFeature))}else if(e==="home")j?.frameWorld();else if(e==="[")yi("previous");else if(e==="]")yi("next");else if(e==="n"){t.preventDefault();let r=j?.cycleNetIntrasheetLink(t.shiftKey?-1:1);r?.pageId&&(k.selectedPageId=r.pageId,j.selectedPageId=r.pageId,jm())}else if(t.altKey&&e==="arrowup")yi("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;j?.pan(r,s)}return}if(S&&sE(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),Ci("search"),De.querySelector("#entity-search").focus();else if(e==="escape")Ye();else if(e==="i"&&k.workspace==="pcb"&&ls())t.preventDefault(),us(!k.isolateNet);else if(e==="home")ol();else if(e==="`")Zg(!k.showStats);else if(e==="5"&&k.mode==="3d")g2();else if(["x","y","z"].includes(e))F.setAxis(e,t.shiftKey);else if(e==="f")F.flip();else if(e==="r")F.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let r=M.scene.features.get(k.selectedFeatureId);r?.bounds&&F.setFocus([(r.bounds[0]+r.bounds[3])/2,(r.bounds[1]+r.bounds[4])/2,(r.bounds[2]+r.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;F.pan(r,s,U.clientHeight,k.mode==="layer"),Ni()}}function Ci(t){k.activeTab=t,Pt.classList.remove("panel-collapsed"),Rr(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Rr(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var ll=NaN,dl=NaN,ul="",it=null,mr=!1,ss=!1,la=96,b2={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function g2(){!F||k.mode==="layer"||F.setOrthographic(!F.orthographic)}function ts(){if(!me||!F)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(la*t),r=it?`${it.axis}:${it.sign}`:"",s=`${t}|${r}|${mr?1:0}|${ss?1:0}`;if(F.azimuth===ll&&F.polar===dl&&me.width===e&&me.height===e&&s===ul)return;(me.width!==e||me.height!==e)&&(me.width=e,me.height=e),ll=F.azimuth,dl=F.polar,ul=s;let a=me.getContext("2d");a.setTransform(t,0,0,t,0,0),a.clearRect(0,0,la,la);let n=la/2,i=la/2,o=31;a.beginPath(),a.arc(n,i,44,0,Math.PI*2),a.fillStyle=ss?"rgba(15, 23, 42, 0.42)":mr?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",a.fill(),a.lineWidth=1,a.strokeStyle=ss||mr?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",a.stroke();let c=F.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],d=[];for(let h of l)for(let u of[-1,1]){let g=h.vector.map(w=>w*u),p=el(g,c.right),y=-el(g,c.up),v=el(g,c.back);d.push({...h,sign:u,depth:v,point:[n+p*o,i+y*o]})}let f=d.sort((h,u)=>h.depth-u.depth),b=!1,m=()=>{b||(b=!0,a.beginPath(),a.arc(n,i,2.5,0,Math.PI*2),a.fillStyle="rgba(226, 232, 240, 0.72)",a.fill())};Si=[];for(let h of f){h.depth>=0&&m();let u=h.sign===1,g=!!(it&&it.axis===h.axis&&it.sign===h.sign),p=Ae((h.depth+1)*.5,0,1),y=(u?10.5:8.2)+(g?1.4:0),v=h.point[0]-n,w=h.point[1]-i,x=Math.hypot(v,w);if(x>y*.5&&(u||g||h.depth>.1)){let E=Math.max(0,x-y+1),_=n+v/x*E,R=i+w/x*E;a.save(),a.beginPath(),a.moveTo(n,i),a.lineTo(_,R),a.lineCap="round",a.strokeStyle=h.color,a.lineWidth=u?g?2.8:2.3:1.4,a.globalAlpha=u?.55+p*.45:g?.75:.32*p,a.stroke(),a.restore()}a.save(),a.beginPath(),a.arc(h.point[0],h.point[1],y,0,Math.PI*2),u?(a.globalAlpha=.62+p*.38,a.fillStyle=h.color,a.fill(),a.lineWidth=g?2:1.25,a.strokeStyle=g?"#ffffff":"rgba(15, 23, 42, 0.42)",a.stroke()):(a.globalAlpha=g?.95:.48+p*.42,a.fillStyle=g?h.color:"rgba(15, 23, 42, 0.72)",a.fill(),a.lineWidth=g?2:1.75,a.strokeStyle=g?"#ffffff":h.color,a.stroke()),a.restore();let A=!u&&(g||h.depth>.35);(u||A)&&(a.save(),a.fillStyle="#ffffff",a.font=u?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",a.textAlign="center",a.textBaseline="middle",a.globalAlpha=u?.72+p*.28:g?1:.9,a.fillText(u?h.label:`-${h.label}`,h.point[0],h.point[1]+.5),a.restore()),Si.push({...h,radius:y+4})}m()}function Jb(t){let e=me.getBoundingClientRect(),r=t.clientX-e.left,s=t.clientY-e.top,a=null;for(let n of Si){let i=Math.hypot(r-n.point[0],s-n.point[1]);i>n.radius||(!a||n.depth>a.item.depth+.05||Math.abs(n.depth-a.item.depth)<=.05&&i<a.dist)&&(a={item:n,dist:i})}return a?.item||null}function Lm(){if(!me||me.dataset.bound==="true")return;me.dataset.bound="true";let t=!1,e=!1,r=0,s=0,a=0,n=0;me.addEventListener("pointerenter",()=>{mr=!0,ts()}),me.addEventListener("pointerleave",()=>{t||(mr=!1,it=null,me.classList.remove("axis-hover"),me.title="Click an axis to align \xB7 drag to orbit",ts())}),me.addEventListener("pointerdown",o=>{o.button!==0||!F||(o.stopPropagation(),t=!0,e=!1,r=a=o.clientX,s=n=o.clientY,mr=!0,me.setPointerCapture?.(o.pointerId))}),me.addEventListener("pointermove",o=>{if(t&&F){let d=o.clientX-a,f=o.clientY-n;a=o.clientX,n=o.clientY,!e&&Math.hypot(o.clientX-r,o.clientY-s)>=3&&(e=!0,ss=!0,it=null,me.classList.remove("axis-hover"),me.classList.add("dragging"),F.clearOrbitPivot(),k.dragging=!0),e&&(S&&(S.framed=!0),k.mode==="layer"?F.pan(d,f,U.clientHeight,!0):F.orbit(d,f),Ni());return}let c=Jb(o);(c?.axis!==it?.axis||c?.sign!==it?.sign)&&(it=c?{axis:c.axis,sign:c.sign}:null,me.classList.toggle("axis-hover",!!c),me.title=c?`${b2[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",ts())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,ss=!1,k.dragging=!1,me.classList.remove("dragging"),me.hasPointerCapture?.(o.pointerId)&&me.releasePointerCapture(o.pointerId);let d=me.getBoundingClientRect(),f=!c&&o.clientX>=d.left&&o.clientX<=d.right&&o.clientY>=d.top&&o.clientY<=d.bottom;if(mr=f,f||(it=null,me.classList.remove("axis-hover")),!c&&!l&&F){let b=Jb(o);if(b){S&&(S.framed=!0);let m=b.sign<0,h=F.isAlignedWith(b.axis,m);F.setAxis(b.axis,h?!m:m)}}ts()};me.addEventListener("pointerup",o=>i(o,!1)),me.addEventListener("pointercancel",o=>i(o,!0))}function m2(){if(k.mode!=="layer"||!Ee){da.firstChild&&(da.textContent="");return}let t=Ft(),e=Yg();da.innerHTML=M.scene.copperLayers.filter(r=>e.has(Number(r.id))).map(r=>{let s=Cr.get(Number(r.id))||[0,0,0],a=y2([t[0]+s[0],t[4]+s[1],0],Ee.matrix,U.clientWidth,U.clientHeight);return!a||a[0]<-100||a[0]>U.clientWidth+100||a[1]<-100||a[1]>U.clientHeight+100?"":`<span style="left:${a[0]}px;top:${a[1]}px">${G(r.name)}</span>`}).join("")}function jm(){if(k.workspace!=="schematic"||!j){fa.innerHTML="";return}fa.innerHTML=J.visiblePages.filter(t=>j.pagePixelWidth(t)>120).map(t=>{let[e,r]=j.worldToScreen(t.worldX+8*j.scale,t.worldY-6*j.scale),s=t.id===k.selectedPageId,n=J.activeNetUid&&t.netUids.includes(J.activeNetUid)?"#18ef52":s?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${r}px;border-left-color:${n}">
        <strong>${G(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function y2(t,e,r,s){let a=t[0],n=t[1],i=t[2],o=e[0]*a+e[4]*n+e[8]*i+e[12],c=e[1]*a+e[5]*n+e[9]*i+e[13],l=e[3]*a+e[7]*n+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*r,(.5-c/l*.5)*s]}function el(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function fl(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function Qb(t,e){if(!t.length)return 0;let r=[...t].sort((s,a)=>s-a);return r[Math.min(r.length-1,Math.floor((r.length-1)*e))]}function hl(t){if(!bi||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((n,i)=>n+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((n,i)=>n+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=Qb(e.map(n=>n.intervalMs),.95),k.frameCpuP95Ms=Qb(e.map(n=>n.cpuMs),.95),k.frames=0,k.fpsAt=t,em(),k.workspace==="bom"){let n=vt?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",vt?.payload?.schema||"-"],["Grouped rows",n.rows||0],["Components",n.components||0],["DNP components",n.dnpComponents||0],["Extra columns",vt?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];bi.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let r=k.workspace==="schematic"&&j?j.stats():null,s=k.workspace==="schematic"&&pe?pe.stats():null,a=k.workspace==="schematic"&&j?pe?.active?[["Renderer","SVG DOM schematic detail"],["Pages",J.pages.length],["Mounted pages",s.mountedPages],["Active page",s.activePage],["DOM nodes",s.domNodes.toLocaleString()],["Indexed features",s.indexedFeatures.toLocaleString()],["Indexed nets",s.indexedNets.toLocaleString()],["SVG cache",`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${s.selectionMs.toFixed(1)} ms`],["Active net",M.scene.nets.find(n=>n.uid===J.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Tracking verts",r.netFlowVertices.toLocaleString()],["Mount",`${s.mountMs.toFixed(1)} ms`],["Highlight",`${s.highlightMs.toFixed(1)} ms`],["Fallback",s.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",pe?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",J.pages.length],["Visible pages",J.visiblePages.length],["DOM pages",s?s.mountedPages:0],["DOM nodes",s?s.domNodes.toLocaleString():"0"],["Indexed SVG features",s?s.indexedFeatures.toLocaleString():"0"],["SVG cache",s?`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",s?.heapMb?`${s.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",J.manifest.edges?.length||0],["Selected page",J.byId.get(k.selectedPageId)?.name||"-"],["Active net",M.scene.nets.find(n=>n.uid===J.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Downloaded",`${(j.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(r.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${r.vectorChunks} loaded / ${r.vectorLoads} loading`],["Vector draw",`${r.vectorVertices.toLocaleString()} verts / ${r.vectorDrawChunks} chunks`],["Native detail",`${r.nativeDetailPages} pages @ ${r.nativePxPerMm} / ${r.nativeThresholdPxPerMm} px/mm`],["Vector failures",r.failedVectorChunks],["Truncated",r.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?M.visible3dLayers.size:M.compareLayers.size],["Resident tiles",M.scene.loaded.size],["Loading tiles",M.scene.loading.size],["Failed tiles",M.scene.failed.size],["Triangles",Math.round(M.triangles).toLocaleString()],["Downloaded",`${(M.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(M.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(M.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",M.tileLoads.toLocaleString()],["Tile evictions",M.tileEvictions.toLocaleString()],["Tile scheduler",`${M.tileSchedulerMs.toFixed(2)} ms`],["Active net",M.scene.nets.find(n=>Number(n.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];bi.innerHTML=a.map(([n,i])=>`<dt>${n}</dt><dd>${i}</dd>`).join("")}function Vi(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function Hi(){if(!rt)return;let t=M.scene.layers||[];if(!t.length){rt.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(B=>["copper","dielectric","paste","silkscreen","soldermask"].includes(B.role)),r=M.analytic?.pack?.header||M.analyticSource?.pack?.header||null,s=zl({stackup:M.stackup,topology:M.topology,manifest:M.scene.manifest,analyticHeader:r}),a=(B,K=4)=>{let W=Number(B);return Number.isFinite(W)&&W>0?W.toFixed(K):"-"},n=(B,K=3)=>{if(B==null||B==="")return"-";let W=Number(B);return Number.isFinite(W)?W.toFixed(K):"-"},i=B=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[B]||String(B||"Layer"),o=B=>B.role!=="dielectric"?"":B.type==="core"?"Core":B.type==="prepreg"||(B.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",c=(B,K=4)=>{let W=Number(B.thickness_mm);return Number.isFinite(W)&&W>0?`${W.toFixed(K)} mm`:"Not specified"},l=B=>{let K=i(B.role),W=String(B.material||"").trim(),te=W&&W.toLowerCase()!==String(B.role||"").toLowerCase();if(B.role==="dielectric"){let ce=[te?W:"",a(B.epsilon_r,3)!=="-"?`\u03B5r ${a(B.epsilon_r,3)}`:"",a(B.loss_tangent,4)!=="-"?`tan \u03B4 ${a(B.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${B.name} \xB7 ${o(B)}`,secondary:ce}}return{primary:[B.name,K,te?W:""].filter(Boolean).join(" \xB7 "),secondary:""}},d=0,f=0,b=0,m=0;e.forEach(B=>{m+=B.thickness_mm||0,B.role==="copper"?B.name.toLowerCase().includes("gnd")||B.name.toLowerCase().includes("pwr")||B.name.toLowerCase().includes("plane")?f++:d++:B.role==="dielectric"&&b++});let h=M.scene.copperLayers||[],u=!1,g=[];M.analytic?(M.analytic.viaOperationIds||(M.analytic.barrelOperations?.size?(u=!0,km(M)):(M.analytic.viasRead=!0,M.analytic.viaOperationIds=new Set)),M.analytic.viaOperationIds&&(g=Th(M.analytic,h))):M.semanticGeometry?.analytic&&(u=!0);let p=[...g,...(M.scene.manifest?.barrels||[]).filter(B=>B.kind==="via"),...[...M.scene.features.values()].filter(B=>B.kind==="via")],y=Ih(h,p),v=y.counts.thru,w=y.counts.blind,x=y.counts.buried,A=y.spans,E=B=>u?"\u2014":String(B),_=30,R=_,T=[],N=new Map(e.map((B,K)=>[B,K])),C=v2(e),I=(B,K)=>{let W=C.get(B.name);if(W!==void 0)return W;let te=Number(B.stack_index);return Number.isFinite(te)?te:K+1e5},P=[...e].sort((B,K)=>{let W=I(B,N.get(B)||0),te=I(K,N.get(K)||0);return W!==te?W-te:(K.z_mm||0)-(B.z_mm||0)});P.forEach(B=>{let K=12;B.role==="dielectric"?K=Math.max(160,Math.min(360,(B.thickness_mm||.1)*140)):B.role==="copper"?K=22:B.role==="soldermask"&&(K=14),T.push({...B,svgY:R,svgHeight:K}),R+=K});let O=800,L=130,z=240,V=L+z+16,q=V+84,$="";T.forEach(B=>{let K=B.color||"#7f7f7f";B.role==="copper"?K=B.color||"#f97316":B.role==="dielectric"?K="#a98d5c":B.role==="paste"?K="#cbd5e1":B.role==="soldermask"?K="#1b4332":B.role==="silkscreen"&&(K="#e2e8f0");let W=h.findIndex(qm=>qm.name===B.name),te=l(B),ce=B.svgY+B.svgHeight/2,Je=!!te.secondary&&B.svgHeight>=38,wt=Je?ce-5:ce+3,jt=G(B.id),X=G(B.name),ne=Number.isFinite(Number(B.thickness_mm))&&Number(B.thickness_mm)>0,ft=G(ne?c(B):"\u2014"),Hm=G([te.primary,te.secondary,`Thickness ${c(B)}`].filter(Boolean).join("; "));$+=`
      <g class="stackup-svg-layer" data-layer-id="${jt}" data-layer-name="${X}">
        <title>${Hm}</title>
        <rect x="${L}" y="${B.svgY}" width="${z}" height="${B.svgHeight}" fill="${K}" opacity="0.85" rx="1"/>
        <text x="${L-8}" y="${B.svgY+B.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${B.role==="copper"?W+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${V+6} ${B.svgY+1} H ${V} V ${B.svgY+B.svgHeight-1} H ${V+6}" />
        <text class="stackup-layer-thickness" x="${V+10}" y="${ce+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${ft}
        </text>
        <text class="stackup-layer-name" x="${q}" y="${wt}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${G(te.primary)}
        </text>
        ${Je?`<text class="stackup-layer-metadata" x="${q}" y="${ce+10}" fill="var(--muted)" font-size="8px">${G(te.secondary)}</text>`:""}
      </g>
    `});let re="",ee=T.filter(B=>B.role==="copper");A.forEach((B,K)=>{let W=T.find(ne=>ne.name===B.startName),te=T.find(ne=>ne.name===B.endName);if(!W||!te)return;let ce=W.svgY,Je=te.svgY+te.svgHeight,wt=L+(K+1)*z/(A.length+1),jt=B.type==="thru"?"Thru":B.type==="blind"?"Blind":"Buried",X=`var(--stackup-via-${B.type})`;re+=`
      <g class="stackup-svg-via" data-via-type="${B.type}">
        <title>${jt}: ${B.startName} \u2192 ${B.endName}</title>
        ${ee.map(ne=>ne.svgY>=W.svgY&&ne.svgY<=te.svgY?`<rect x="${wt-5}" y="${ne.svgY}" width="10" height="${ne.svgHeight}" fill="${X}" rx="0.5" />`:"").join("")}
        <rect x="${wt-2}" y="${ce}" width="4" height="${Je-ce}" fill="${X}" opacity="0.95" />
        <rect x="${wt-.75}" y="${ce-1}" width="1.5" height="${Je-ce+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let Y=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${O} ${R+10}" width="${O}" height="${R+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${V+10}" y="15">Thickness</text>
        <text x="${q}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${m.toFixed(4)} millimetres">
        <path d="M 76 ${_} H 68 V ${R} H 76" />
        <text x="68" y="15">Total ${m.toFixed(4)} mm</text>
      </g>
      ${$}
      ${re}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,H="";P.forEach(B=>{let K="silk";B.role==="copper"?K="copper":B.role==="dielectric"?K="dielectric":B.role==="paste"?K="paste":B.role==="soldermask"&&(K="mask");let W=o(B),te=G(B.id),ce=G(B.name),Je=l(B);H+=`
      <tr data-layer-id="${te}" data-layer-name="${ce}" tabindex="0" aria-label="${G(`${Je.primary}; thickness ${c(B)}`)}">
        <td><strong>${ce}</strong></td>
        <td><span class="stackup-badge ${K}">${B.role}</span></td>
        <td>${W||"-"}</td>
        <td>${G(B.material||"-")}</td>
        <td>${B.role==="dielectric"?a(B.epsilon_r,3):"-"}</td>
        <td>${B.role==="dielectric"?a(B.loss_tangent,4):"-"}</td>
        <td>${B.thickness_mm?B.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let ue="",Se=Gl({topology:M.topology,manifest:M.scene.manifest,analyticHeader:r}),ze=B=>{let K=n(B);return K==="-"?K:`${K} mm`};Se.length?Se.forEach(B=>{ue+=`
        <tr>
          <td><strong>${G(B.name)}</strong></td>
          <td>${ze(B.track_width)}</td>
          <td>${ze(B.clearance)}</td>
          <td>${ze(B.diff_pair_width)}</td>
          <td>${ze(B.diff_pair_gap)}</td>
          <td>${B.via_diameter!=null&&Number.isFinite(Number(B.via_diameter))?`${n(B.via_drill)}/${n(B.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):ue=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,rt.innerHTML=`
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${Y}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${m.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${h.length} (${d} Sig / ${f} Plane)</span>
        </div>
        <div class="stackup-summary-card">
          <label>Dielectrics</label>
          <span>${b} Layers</span>
        </div>
        <div class="stackup-summary-card">
          <label>Thru Vias</label>
          <span>${E(v)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Blind Vias</label>
          <span>${E(w)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Buried Vias</label>
          <span>${E(x)}</span>
        </div>
      </div>
      <span class="stackup-section-title stackup-section-heading">Fabrication</span>
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Copper Finish</label>
          <span>${G(s.copperFinish)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Connector</label>
          <span>${G(s.edgeConnector)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Castellated Holes</label>
          <span>${G(s.castellatedPads)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Plating</label>
          <span>${G(s.edgePlating)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Impedance Control</label>
          <span>${G(s.impedanceControl)}</span>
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
                ${H}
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
                ${ue}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let Fe=(B,K)=>{rt.querySelectorAll(".stackup-svg-layer").forEach(W=>{let te=W.dataset.layerId===B;W.classList.toggle("active",te&&K)}),rt.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(W=>{let te=W.dataset.layerId===B;W.classList.toggle("active",te&&K)})},Le=B=>{let K=rt.querySelector(".stackup-diagram-card"),W=rt.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(B)}"]`);if(!K||!W||K.scrollHeight<=K.clientHeight)return;let te=K.getBoundingClientRect(),ce=W.getBoundingClientRect(),Je=K.scrollTop+ce.top-te.top-(K.clientHeight-ce.height)/2,wt=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;K.scrollTo({top:Math.max(0,Je),behavior:wt?"auto":"smooth"})},de=(B,{revealDiagram:K=!1}={})=>{B.forEach(W=>{let te=()=>{let Je=W.dataset.layerId;Fe(Je,!0),K&&Le(Je)},ce=()=>Fe(null,!1);W.addEventListener("mouseenter",te),W.addEventListener("mouseleave",ce),K&&(W.addEventListener("focus",te),W.addEventListener("blur",ce))})};de(rt.querySelectorAll(".stackup-svg-layer")),de(rt.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function v2(t){let e=t.filter(a=>a.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let s=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((a,n)=>s.set(a,n)),s}function Dm({observed:t,intersecting:e,active:r}){return t?!!e:!!r}function Um({shown:t,mounted:e,isCurrent:r}){return!!t&&!!e&&typeof r=="function"&&!r()}function zm(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function Gm(t,e,{owner:r,bundleUrl:s,loadBundle:a,now:n=()=>performance.now()}){let i=n(),o={},{signal:c}=e,l=()=>r.owns(e)&&t.isConnected;try{t.renderLoading();let d=n(),{bundle:f,topology:b,semanticGeometry:m,assetCache:h}=await a(s,o,c);if(o.bundle_group_total_ms=n()-d,!l())return;t.renderShell();let u=n(),g=await t.mountViewer({topology:b,semanticGeometry:m,readiness:f.readiness,assetCache:h,signal:c});if(!l()){g?.dispose?.();return}t.publishController(g),o.mount_and_first_frame_ms=n()-u,Object.assign(o,g?.performance||{}),o.reload_to_visible_ms=n()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function w2(){return`
    <style>
      ${Hl}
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
  `}async function x2(t,e=null,r="fetch",s=void 0){let a=performance.now(),n=await fetch(t,{cache:"default",signal:s});if(!n.ok)throw new Error(`Failed to load ${t}: ${n.status}`);let i=await n.json();return e&&(e[`${r}_fetch_parse_ms`]=performance.now()-a,e[`${r}_content_length`]=Number(n.headers.get("content-length")||0)),i}async function Km(t,e,r){let s=new URL(t,document.baseURI).toString(),a=new URL(s).searchParams.get("viewer")||"",n=Ia.open(),i=await n.peekJson(s).catch(()=>null),o=!!i;i||(i=await x2(s,e,"bundle",r),Qi(i)&&n.store(s,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=Qi(i)&&n.enabled?n:null;if(i.schema!==Kl)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:Ql(l,s,i,a),assetCache:c}}var qi=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=zm(),this.reloadQueued=!1,this.reloadSource=null;let e=yc();this.modes=Object.freeze({board:new Dn(e),system:new Un(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let r=e[e.length-1];r&&(this.intersecting=r.isIntersecting,r.isIntersecting&&(this.queueReload(),this.mounted?.attachedPort?.wake?.()))}),this.visibilityObserver.observe(this))}get shown(){return Dm({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,r,s){if(!(!this.isConnected||r===s)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(s==="true");return}if(e==="active"){s==="true"&&(this.queueReload(),this.mounted?.attachedPort?.wake?.());return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let r=Um({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!r||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),r=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(r);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await Gm(this,r,{owner:this.reloadOwner,bundleUrl:e,loadBundle:Km})}async reloadSystem(e){let{signal:r}=e,s=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let a=await bg({root:this.shadowRoot,loadBundle:(i,o)=>Km(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{r.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{r.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{r.aborted||this.emitViewState(i)},onModelError:i=>{r.aborted||this.emitError(i)},onEmphasis:i=>{r.aborted||this.emit("emphasis",{results:i})},onMove:i=>{r.aborted||this.emit("move",i)},onHarness:i=>{if(r.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!s()){a?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(a,{moveAllowed:this.getAttribute("move-allowed")==="true"});let n=this.getViewState();n&&this.emitViewState(n),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(a){if(!s())return;this.renderError(a),this.emitError(a)}}emit(e,r){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:r}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=w2()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        .box{box-sizing:border-box;max-width:100%;max-height:100%;overflow:auto;background:#111827;border:1px solid #374151;padding:16px}
        p{margin:0;color:#fecaca}
        details{margin-top:12px;color:#94a3b8}
        pre{margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
      </style>
      <div class="error">${ql(e)}</div>
    `}mountViewer({topology:e,semanticGeometry:r,readiness:s,assetCache:a=null,signal:n}){return dg({root:this.shadowRoot,topology:e,semanticGeometry:r,readiness:s,workspaceScope:"3d",assetCache:a,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{n.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{n.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let r=this.getViewState();r&&this.emitViewState(r)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Zh(qi.prototype);function Vm(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",qi)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;Vm();
