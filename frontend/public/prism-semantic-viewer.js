function aa(t,e=()=>""){let r=new Map;for(let s of t){let n=`${e(s)}:${JSON.stringify(s.material)}`;r.has(n)||r.set(n,[]),r.get(n).push(s)}return[...r.values()].map(s=>{let a=s.reduce((b,d)=>b+d.position.length/3,0),n=s.reduce((b,d)=>b+d.indices.length,0),i=new Float32Array(a*3),o=new Float32Array(a*3),c=new Uint32Array(a),l=new Uint32Array(a),u=new Uint32Array(n),f=0,p=0,g=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let b of s){let d=b.position.length/3;i.set(b.position,f*3),o.set(b.normal,f*3),c.set(b.netId,f),l.set(b.objectFeatureId,f);for(let m=0;m<b.indices.length;m+=1)u[p+m]=Number(b.indices[m])+f;b.bounds&&(g[0]=Math.min(g[0],b.bounds[0]),g[1]=Math.min(g[1],b.bounds[1]),g[2]=Math.min(g[2],b.bounds[2]),g[3]=Math.max(g[3],b.bounds[3]),g[4]=Math.max(g[4],b.bounds[4]),g[5]=Math.max(g[5],b.bounds[5])),f+=d,p+=b.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:u,material:s[0].material,groupKey:e(s[0]),bounds:Number.isFinite(g[0])?g:null}})}function Tr(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function ts(t){let e=t?.min||[0,0,0],r=t?.max||[.08,.0016,.05];return[e[0],-r[2],e[1],r[0],-e[2],r[1]]}function Ar(t){let e=t.filter(r=>Array.isArray(r)&&r.length===6);return e.length?e.reduce((r,s)=>[Math.min(r[0],s[0]),Math.min(r[1],s[1]),Math.min(r[2],s[2]),Math.max(r[3],s[3]),Math.max(r[4],s[4]),Math.max(r[5],s[5])],[...e[0]]):null}function Hc(t){let e=t.replace("#","");return[0,2,4].map(r=>parseInt(e.slice(r,r+2),16)/255)}var Mg="#c83434",Eg="#4d7fc4",sa=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function pi(t,e=0){if(t==="F.Cu")return Mg;if(t==="B.Cu")return Eg;let r=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],s=r?Number(r)-1:e;return sa[(s%sa.length+sa.length)%sa.length]}function qc(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...Hc(t.color),1];let r=String(t?.name||""),s=Math.max(0,e.findIndex(a=>a.name===r)-1);return[...Hc(pi(r,s)),1]}var es=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function Wc(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?es.silver:/osp|bare|none/.test(e)?es.copper:es.gold}function Xc(t,e){let r=String(t?.name||"");return!!r&&(r===e[0]?.name||r===e[e.length-1]?.name)}var Yc="prism.viewer_3d.analytic.a0",gi={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},Sg="#2f6b4f",Tg={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},Ag={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},_g={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function Ig(t,e){let r=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(r)?r:Tg[r.toLowerCase()]||(e==="back"?gi["B.Mask"]:gi["F.Mask"])}function Rg(t,e=null){let r=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),s=c=>Number(c.thickness_nm||0)/1e6,n=r.reduce((c,l)=>c+s(l),0)/2,i=0,o=[];for(let c of r){let l=Ag[c.role],u=s(c),f=n-u/2;if(n-=u,!l)continue;let p=String(c.kicad_layer||c.key),g=gi[p];l==="copper"&&(g=pi(p,p==="F.Cu"||p==="B.Cu"?0:i++)),l==="soldermask"&&(g=Ig(e,c.side==="back"?"back":"front")),l==="dielectric"&&(g=c.color||Sg),o.push({id:o.length+1,uid:`layer_${c.key}`,name:p,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+u.toFixed(6),material:c.material_name||_g[l],color:g||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function Ng(t){let e=t?.chunks||[],r=e.filter(a=>String(a.slice_key||"").startsWith("dielectric")),s=null;for(let a of r.length?r:e){let n=a.bounds;if(!n)continue;let i=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(o=>Number(o)/1e6);s=s?[Math.min(s[0],i[0]),Math.min(s[1],i[1]),Math.max(s[2],i[2]),Math.max(s[3],i[3])]:i}return s}var Cg=1,Jc=1073741824;function Bg(t,e){let r=t?.body_bounds,s=t?.affine;if(!r||!s)return null;let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let[p,g]of[[r.min_x_nm,r.min_y_nm],[r.max_x_nm,r.min_y_nm],[r.min_x_nm,r.max_y_nm],[r.max_x_nm,r.max_y_nm]]){let b=(s.m11*p+s.m12*g+Number(s.tx_nm))/1e6,d=(s.m21*p+s.m22*g+Number(s.ty_nm))/1e6;[a,n,i,o]=[Math.min(a,b),Math.min(n,d),Math.max(i,b),Math.max(o,d)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[u,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[a,n,u,i,o,f]}function Qc(t,e=null){let r=Rg(t,e),s=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&s.push({id:s.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let a=Number(t?.stack?.board_thickness_nm||0)/1e6,n=(t?.components||[]).map((c,l)=>({id:l+1,featureId:Cg+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:Bg(c,a)})),i=Ng(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-a/2e3,i[1]/1e3],max:[i[2]/1e3,a/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-a/2,layers:r,copperLayerIds:r.filter(c=>c.role==="copper").map(c=>c.id),nets:s,objectFeatures:[],components:n,tiles:[],barrels:[]}}var bi={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},Og=[.62,.63,.65,1],Pg=[.9,.9,.88,1],Fg=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function $c(t){let e=String(t||"").trim().toLowerCase(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(r){let s=[0,2,4].map(n=>parseInt(r[1].slice(n,n+2),16)),a=r[2]?parseInt(r[2],16)/255:bi.green[3];return[...s.map(n=>+Fg(n).toFixed(4)),+a.toFixed(4)]}return[...bi[e]||bi.green]}function Zc(t){let e=t?.maskColors?.front||"";return{soldermask:{front:$c(e),back:$c(t?.maskColors?.back||e)},paste:[...Og],silkscreen:[...Pg]}}var el=`:host,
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
`;var Lg={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function K(t){return String(t??"").replace(/[&<>"']/g,e=>Lg[e])}var Dg=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,Ug="prism-bundle-cache-a0";var rs="manifest.json",zg="prism.bundle_cache_manifest.a0",Gg="prism-asset-cache",Kg=600*1e3,al=720*60*60*1e3,nl=2*1024*1024*1024;function mi(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let r=Dg.exec(e.pathname);if(!r)return null;let[,s,a,n,i]=r.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${s}/${a}/${n}/${i}${o?`?viewer=${o}`:""}`}function na(t){return`a_${encodeURIComponent(t)}`}function tl(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function Vg(t,e,{maxAgeMs:r=al,maxBytes:s=nl}={}){let a=new Set,n=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=r?n.push([o,c]):a.add(o);n.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of n)i+=Number(c.bytes||0),i>s&&a.add(o);return[...a]}function rl(t,e,r){let s=Number(t?.[e]||0);return s>0&&Number(r?.lastUsed||0)<=s}function sl(t={},e={},r={}){let s={};for(let[a,n]of Object.entries(e))rl(r,a,n)||(s[a]=n);for(let[a,n]of Object.entries(t))rl(r,a,n)||Number(n?.lastUsed||0)>=Number(s[a]?.lastUsed||0)&&(s[a]=n);return s}function Hg(t,e,r,s=Kg){return t.filter(a=>!e.has(a.name)&&!(r-Number(a.lastModified||0)<=s)).map(a=>a.name)}var ia=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=al,maxBytes:r=nl}={}){this.maxAgeMs=e,this.maxBytes=r,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let s=await(await e.getDirectory()).getDirectoryHandle(Ug,{create:!0});if(typeof(await s.getFileHandle(rs,{create:!0})).createWritable!="function")return null;this.directory=s,this.entries=await this.#s();let n=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(n,{timeout:5e3}):setTimeout(n,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),s}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:r=!0,signal:s}={}){let a=mi(e);if(await this.ready,a&&this.directory){let c=await this.read(a);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let n=await fetch(e,{cache:"no-store",signal:s});if(!n.ok)throw new Error(`Failed to load ${e}: ${n.status}`);let i=await n.arrayBuffer(),o=Number(n.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,r&&a&&this.directory&&(!o||o===i.byteLength)&&this.write(a,i),i}async fetchJson(e,r={}){let s=await this.fetchBytes(e,r);return JSON.parse(new TextDecoder().decode(s))}async peekJson(e){let r=mi(e);if(await this.ready,!r||!this.directory)return null;let s=await this.read(r);return s?(this.stats.hits+=1,this.stats.cachedBytes+=s.byteLength,JSON.parse(new TextDecoder().decode(s))):null}async store(e,r){let s=mi(e);await this.ready,s&&this.directory&&await this.write(s,r)}async read(e){let r=this.entries[e];if(!r)return null;try{let s=await(await this.directory.getFileHandle(na(e))).getFile();return s.size!==r.bytes?null:(r.lastUsed=Date.now(),this.scheduleFlush(),await s.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,r){try{let a=await(await this.directory.getFileHandle(na(e),{create:!0})).createWritable();await a.write(r),await a.close(),this.entries[e]={bytes:r.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,r){this.directory&&(this.entries[e]={bytes:r,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let r=[];try{await this.#e(async()=>{this.entries=sl(this.entries,await this.#s(),this.removed),r=Vg(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of r)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(na(i)).catch(()=>{});let s=new Set(Object.keys(this.entries).map(na)),a=[];for await(let i of this.directory.keys()){if(i===rs||s.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);a.push({name:i,lastModified:o?.lastModified||0})}let n=Hg(a,s,e);for(let i of n){let o=tl(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(r.length||n.length)&&await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}return r}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),r=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let s of[...r,...Object.keys(await this.#s())])this.removed[s]=e;for await(let s of this.directory.keys()){if(s===rs)continue;let a=tl(s);a&&(this.removed[a]=e),await this.directory.removeEntry(s).catch(()=>{})}await this.#a({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((r,s)=>r+Number(s.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let r=globalThis.navigator?.locks;return typeof r?.request!="function"?e():r.request(Gg,e)}async#s(){try{let r=await(await(await this.directory.getFileHandle(rs,{create:!0})).getFile()).text();return r?JSON.parse(r).entries||{}:{}}catch{return{}}}async#a(e){let s=await(await this.directory.getFileHandle(rs,{create:!0})).createWritable();await s.write(JSON.stringify({schema:zg,entries:e})),await s.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=sl(this.entries,await this.#s(),this.removed),await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}}};function qg(t,e){if(!e)return t;let r=new URL(t);return r.searchParams.set("viewer",e),r.toString()}function il(t,e,r,s){let a=new URL(r.asset_base||"./",e),n=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:qg(new URL(o,a).toString(),s);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=n[o];if(!(!c||typeof c!="object"))for(let[l,u]of Object.entries(c))c[l]=i(u)}return n}function yi(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var me=(t,e,r)=>Math.max(e,Math.min(r,t)),ca=(t,e,r)=>t+(e-t)*r;function Le(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Wg(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function Ie(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function Xg(t){return Math.hypot(t[0],t[1],t[2])}function et(t){let e=Xg(t)||1;return Ie(t,1/e)}function tt(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function ot(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function ol(t,e){let r=e/2,s=Math.sin(r),a=et(t);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(r)]}function oa(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function wi(t,e){let r=[e[0],e[1],e[2],0],s=[-t[0],-t[1],-t[2],t[3]];return oa(oa(t,r),s).slice(0,3)}function Ot(t,e){let r=new Float32Array(16);for(let s=0;s<4;s+=1)for(let a=0;a<4;a+=1)r[s*4+a]=t[a]*e[s*4]+t[4+a]*e[s*4+1]+t[8+a]*e[s*4+2]+t[12+a]*e[s*4+3];return r}function la(t,e,r){let s=et(Wg(t,e)),a=et(tt(r,s)),n=tt(s,a);return new Float32Array([a[0],n[0],s[0],0,a[1],n[1],s[1],0,a[2],n[2],s[2],0,-ot(a,t),-ot(n,t),-ot(s,t),1])}function cl(t,e,r,s){let a=1/Math.tan(t/2);return new Float32Array([a/e,0,0,0,0,a,0,0,0,0,r/(s-r),-1,0,0,r*s/(s-r),0])}function da(t,e,r,s){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(s-r),0,0,0,1,1])}function vi(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Pt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var ss=class{constructor(e){let r=vi(e),s=Pt(e);this.focus=[...r],this.targetFocus=[...r],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=s*2.8,this.targetDistance=this.distance,this.orthoScale=s*2.15,this.targetOrthoScale=this.orthoScale,this.sceneRadius=s,this.fov=Math.PI/4}update(e){let r=1-Math.exp(-e*14);this.focus=this.focus.map((s,a)=>ca(s,this.targetFocus[a],r)),this.azimuth=dl(this.azimuth,this.targetAzimuth,r),this.polar=dl(this.polar,this.targetPolar,r),this.distance=ca(this.distance,this.targetDistance,r),this.orthoScale=ca(this.orthoScale,this.targetOrthoScale,r),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),r=(s,a,n)=>Math.abs(s-a)<=n;return this.focus.every((s,a)=>r(s,this.targetFocus[a],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&r(this.distance,this.targetDistance,1e-5*e)&&r(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){let e=Math.sin(this.polar),r=Math.cos(this.polar),s=et([e*Math.sin(this.azimuth),-e*Math.cos(this.azimuth),r]),a=et([Math.cos(this.azimuth),Math.sin(this.azimuth),0]),n=et(tt(s,a));return{right:a,up:n,back:s}}matrix(e,r,s=!1,a=1){let n=Math.max(.01,e/Math.max(1,r)),{up:i,back:o}=this.basis(),c=Le(this.focus,Ie(o,this.distance)),l=la(c,this.focus,i),u=s?da(this.orthoScale*a*n,this.orthoScale*a,-this.sceneRadius*40,this.sceneRadius*40):cl(this.fov,n,Math.max(this.sceneRadius*5e-4,this.distance-this.sceneRadius*3.5),this.distance+this.sceneRadius*4.5);return Ot(u,l)}targetMatrix(e,r,s=!1,a=0){let n=(l,u)=>u+(u-l)*a,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,u)=>n(l,this.targetFocus[u]));let o=(l,u)=>u+Math.atan2(Math.sin(u-l),Math.cos(u-l))*a;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,n(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,n(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,r,s);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(r,s)=>Math.abs(r-s)<=Math.max(1e-9,Math.abs(s)*1e-4);return!(this.focus.every((r,s)=>e(r,this.targetFocus[s]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,r){let s=Math.sin(this.targetPolar)<0?-1:1;this.targetAzimuth-=s*e*.006,this.targetPolar=ll(this.targetPolar-r*.006)}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,r,s,a=!1){let{right:n,up:i}=this.basis(),o=a?this.targetOrthoScale/Math.max(1,s):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,s),c=Le(Ie(n,-e*o),Ie(i,r*o));this.targetFocus=Le(this.targetFocus,c)}dolly(e,r=!1){let s=Math.exp(e*.0032);r?this.targetOrthoScale=me(this.targetOrthoScale*s,this.sceneRadius*.008,this.sceneRadius*24):this.targetDistance=me(this.targetDistance*s,this.sceneRadius*.01,this.sceneRadius*48)}frame(e){if(!e)return;let r=Pt(e);this.targetFocus=vi(e),this.targetDistance=Math.max(r*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(r*2.15,this.sceneRadius*.02)}setFocus(e){this.targetFocus=[...e]}setAxis(e,r=!1){e==="z"?(this.targetAzimuth=0,this.targetPolar=r?Math.PI-.015:.015):e==="x"?(this.targetAzimuth=r?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=r?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this.targetAzimuth+=e*Math.PI/2}flip(){this.targetPolar=ll(Math.PI-this.targetPolar)}};function ll(t){return Math.atan2(Math.sin(t),Math.cos(t))}function dl(t,e,r){let s=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+s*r}var ua=class t{static async create(e,r,s={}){let a=await fetch(r,{cache:"default"});if(!a.ok)throw new Error(`Failed to load BoM ${r}: ${a.status}`);let n=await a.json();if(n.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${n.schema||"missing"}`);let i=new t(e,n,s);return i.render(),i}constructor(e,r,s){this.container=e,this.payload=r,this.callbacks=s,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((r.rows||[]).map(a=>[a.id,a])),this.componentIndex=new Map(Object.entries(r.componentIndex||{}))}setSelectionByReference(e,r={}){let s=this.componentIndex.get(e);s&&(this.selectedReference=e,this.selectedRowId=s.rowId,this.renderContent(),r.scroll&&this.container.querySelector(`[data-row-id="${Jg(s.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
      <section class="bom-workspace">
        <header class="bom-toolbar">
          <div>
            <p class="eyebrow">Prism BoM A0</p>
            <h2>Bill of Materials</h2>
            <span data-bom-count>${e.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components</span>
          </div>
          <label class="bom-search">
            <span>Search</span>
            <input id="bom-search" type="search" value="${K(this.query)}" placeholder="Reference, value, footprint, manufacturer..." />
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
            <tr>${r.map(a=>`<th>${K(a)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(a=>this.rowHtml(a,r)).join("")}
          </tbody>
        </table>
      </div>
      ${s?`<aside class="bom-detail">${this.detailHtml(s)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),r=this.payload.rows||[];return e?r.filter(s=>JSON.stringify(s).toLowerCase().includes(e)):r}rowHtml(e,r){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${K(e.id)}">
        ${r.map(a=>{let n=e.fields?.[a]||"";return a==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${K(i)}">${K(i)}</button>
            `).join("")}</td>`:!n&&Yg(a)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${K(n)}">${K(n)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let r=$g(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${K((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(s=>`
          <button class="bom-ref-chip detail ${s===this.selectedReference?"active":""}" data-reference="${K(s)}">${K(s)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${r.map(([s,a])=>`
          <div>
            <dt>${K(s)}</dt>
            <dd>${K(a)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(r=>{r.addEventListener("click",s=>{s.target.closest("[data-reference]")||(this.selectedRowId=r.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(r=>{r.addEventListener("click",s=>{s.stopPropagation();let a=r.dataset.reference;this.setSelectionByReference(a),this.callbacks.onSelectReference?.(a)})})}};function $g(t,e,r){let s=[],a=new Set(["Reference","Qty"].map(xi));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(s.push([i,o]),a.add(xi(i)))}let n=t.canonicalFields||{};for(let i of r){let o=n[i]||"";if(!o)continue;let c=xi(i);a.has(c)||(a.add(c),s.push([i,o]))}return s}function xi(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function Yg(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function Jg(t){return String(t).replace(/["\\]/g,"\\$&")}function ul(t,e=new Map){let r=new Map;for(let a of t||[]){let n=String(a?.designator||"");if(!n)continue;let i=r.get(n)||{reference:n,featureIds:new Set,modelCount:0},o=Number(a?.featureId)||0;o>0&&i.featureIds.add(o),r.set(n,i)}for(let[a,n]of e||[]){let i=r.get(String(a));i&&(i.modelCount=Math.max(i.modelCount,Number(n)||0))}let s=new Map;for(let[a,n]of r)s.set(a,{reference:a,featureIds:[...n.featureIds].sort((i,o)=>i-o),ambiguous:n.featureIds.size>1||n.modelCount>1});return s}function ki(t,e){let r=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],s=[],a=[],n=[],i=new Set,o=new Set;for(let c of r){let l=e.get(c);if(!l){n.push(c);continue}if(l.ambiguous){a.push(c);continue}s.push(c),o.add(c);for(let u of l.featureIds)i.add(u)}return{requested:r,applied:s,ambiguous:a,unknown:n,hiddenFeatureIds:i,hiddenReferences:o}}function fa(t,e){return!!t&&e.has(String(t))}function fl(t,e,r=new Set){let s=new Set([...e||[]].map(String)),a=new Set(r),n=new Set;for(let[i,o]of t){let c=s.has(i)?n:a;for(let l of o.featureIds)c.add(l)}for(let i of a)n.delete(i);return{hiddenFeatureIds:a,shownFeatureIds:n}}function Qg(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function hl(t,e){let r=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:r,retryAt:Number(e)+Qg(r)}}function pl(t,e,r){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(r)}function bl(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function gl(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function ml(t,e,r){r&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!r&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function yl(t,e,r){let s=!!e,a=s&&!!t.isolateNet;return a&&r(),t.showBoard=s,t.savedShowBoard=s,a&&(t.preIsolationShowBoard=null),a}function ha(t){let e=new Set;if(t==null)return e;for(let r of t){let s=Number(r);!Number.isInteger(s)||s<=0||s>4294967295||e.add(s)}return e}var as=64,wl=1,Zg=0,ns=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,is=ha;function vl(t,e=0){let r=0;for(let a of is(t))r=Math.max(r,a);let s=as;for(;s<r+1;)s*=2;return Math.max(s,Math.floor(e)||0)}function xl(t,e,r=null,s=null){let a=Math.max(as,Math.floor(e)||0),n=new Uint32Array(a);n.fill(Zg);let i=0;for(let o of is(t)){let c=s?.get(o)??i;o<a&&(n[o]=r?.length?Mi(r[c%r.length]):wl),i+=1}return n}function kl(t,e){let r=is(e);for(let n of[...t.keys()])r.has(n)||t.delete(n);let s=new Set(t.values()),a=0;for(let n of r)if(!t.has(n)){for(;s.has(a);)a+=1;t.set(n,a),s.add(a)}return t}var Ml=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function hr(t,e){return!Array.isArray(t)||!e?null:t.find(r=>r.name===e||Array.isArray(r.aliases)&&r.aliases.includes(e))||null}function El(t,e){let r=new Set;if(!Array.isArray(t)||!Array.isArray(e))return r;for(let s of e){if(!s)continue;let a=s.netUid&&t.find(i=>i.uid===s.netUid)||s.netName&&hr(t,s.netName),n=Number(a?.id);Number.isInteger(n)&&n>0&&r.add(n)}return r}var _r=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),Sl=`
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
`;function Mi(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(r=>Number.isFinite(Number(r)))?e=t.slice(0,3).map(r=>Math.round(Math.min(1,Math.max(0,Number(r)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(r=>parseInt(t.slice(r,r+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:wl}function Tl(t){let e=1;for(let s of t)for(let a of s?.keys()||[])e=Math.max(e,a+1);let r=new Uint32Array(Math.max(as,t.length*e));return t.forEach((s,a)=>{for(let[n,i]of s||[])Number.isInteger(n)&&n>0&&(r[a*e+n]=i>>>0)}),{stride:e,data:r}}function em(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Al(t){let e=em(t);if(!e||typeof e!="object")return!1;let r=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return r==="INPUT"||r==="TEXTAREA"||r==="SELECT"||e.isContentEditable===!0}function _l(t){return!!(t.metaKey||t.ctrlKey)}var Il=class{_listeners={};addEventListener(t,e){let r=this._listeners;return r[t]===void 0&&(r[t]=[]),r[t].indexOf(e)===-1&&r[t].push(e),this}removeEventListener(t,e){let r=this._listeners[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let r=e.slice(0);for(let s=0,a=r.length;s<a;s++)r[s].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},jt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,r,s={}){if(this._name=t,this._parent=e,this._child=r,this._attributes=s,!e.isOnGraph(r))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},Ei=class extends Il{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let r of this.listParentEdges(t))e.add(r.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let r of this.listChildEdges(t))e.add(r.getChild());return Array.from(e)}disconnectParents(t,e){for(let r of this.listParentEdges(t))(!e||e(r.getParent()))&&r.dispose();return this}_createEdge(t,e,r,s){let a=new jt(t,e,r,s);this._edges.add(a);let n=a.getParent();this._parentEdges.has(n)||this._parentEdges.set(n,new Set),this._parentEdges.get(n).add(a);let i=a.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(a),a}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},Oe=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);for(let r of e)this.remove(r);return e}listRefsByChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);return e}values(){return this.list}},pe=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Ae=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},le=Symbol("attributes"),Ft=Symbol("immutableKeys"),Rl=class Nl extends Il{_disposed=!1;graph;[le];[Ft];constructor(e){super(),this.graph=e,this[Ft]=new Set,this[le]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),r={};for(let s in e){let a=e[s];if(a instanceof Nl){let n=this.graph._createEdge(s,this,a);this[Ft].add(s),r[s]=n}else r[s]=a}return r}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,r){for(let s in this[le]){let a=this[le][s];if(a instanceof jt){let n=a;n.getChild()===e&&this.setRef(s,r,n.getAttributes())}else if(a instanceof Oe)for(let n of a.listRefsByChild(e)){let i=n.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}else if(a instanceof pe){let n=a.getRefByChild(e);if(n){let i=n.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}}else if(a instanceof Ae)for(let n of a.keys()){let i=a.get(n);i.getChild()===e&&this.setRefMap(s,n,r,i.getAttributes())}}return this}get(e){return this[le][e]}set(e,r){return this[le][e]=r,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let r=this[le][e];return r?r.getChild():null}setRef(e,r,s){if(this[Ft].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let a=this[le][e];if(a&&a.dispose(),!r)return this;let n=this.graph._createEdge(e,this,r,s);return this[le][e]=n,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(r=>r.getChild())}addRef(e,r,s){let a=this.graph._createEdge(e,this,r,s);return this.assertRefList(e).add(a),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,r){let s=this.assertRefList(e);if(s instanceof Oe)for(let a of s.listRefsByChild(r))a.dispose();else{let a=s.getRefByChild(r);a&&a.dispose()}return this}assertRefList(e){let r=this[le][e];if(r instanceof Oe||r instanceof pe)return r;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(r=>r.getChild())}getRefMap(e,r){let s=this.assertRefMap(e).get(r);return s?s.getChild():null}setRefMap(e,r,s,a){let n=this.assertRefMap(e),i=n.get(r);if(i&&i.dispose(),!s)return this;a=Object.assign(a||{},{key:r});let o=this.graph._createEdge(e,this,s,{...a,key:r});return n.set(r,o),this.dispatchEvent({type:"change",attribute:e,key:r})}assertRefMap(e){let r=this[le][e];if(r instanceof Ae)return r;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let r=e.getName();if(this[le][r]===e)this[le][r]=null,this[Ft].has(r)&&e.getChild().dispose();else if(this[le][r]instanceof Oe)this[le][r].remove(e);else if(this[le][r]instanceof pe)this[le][r].remove(e);else if(this[le][r]instanceof Ae){let s=this[le][r];for(let a of s.keys())s.get(a)===e&&s.delete(a)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:r})}};var Ll="v4.4.2",Dt="@glb.bin",D=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var tm=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),ct=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var rm=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},xa={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:rm,5126:Float32Array,5130:Float64Array},te=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),r=new Uint8Array(e.length);for(let s=0;s<e.length;s++)r[s]=e.charCodeAt(s);return r}else{let e=t.split(",")[1],r=t.indexOf("base64")>=0;return Buffer.from(e,r?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let a of t)e+=a.byteLength;let r=new Uint8Array(e),s=0;for(let a of t)r.set(a,s),s+=a.byteLength;return r}static pad(t,e=0){let r=this.padNumber(t.byteLength);if(r===t.byteLength)return t;let s=new Uint8Array(r);if(s.set(t),e!==0)for(let a=t.byteLength;a<r;a++)s[a]=e;return s}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let r=t.byteLength;for(;r--;)if(t[r]!==e[r])return!1;return!0}static toView(t,e=0,r=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,r))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var sm=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),r,s;for(;e.byteLength;){if(r=e.getUint16(0,!1),nm(e,r),s=e.getUint8(r+1),s===192||s===193||s===194)return[e.getUint16(r+7,!1),e.getUint16(r+5,!1)];e=new DataView(t.buffer,e.byteOffset+r+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},am=class Dl{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let r=new DataView(e.buffer,e.byteOffset);return te.decodeText(e.slice(12,16))===Dl.PNG_FRIED_CHUNK_NAME?[r.getUint32(32,!1),r.getUint32(36,!1)]:[r.getUint32(16,!1),r.getUint32(20,!1)]}getChannels(e){return 4}},pt=class{static impls={"image/jpeg":new sm,"image/png":new am};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let r=0,s=4,a=this.getSize(t,e);if(!a)return null;for(;a[0]>1||a[1]>1;)r+=a[0]*a[1]*s,a[0]=Math.max(Math.floor(a[0]/2),1),a[1]=Math.max(Math.floor(a[1]/2),1);return r+=1*s,r}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function nm(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Ir=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return pt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},Ai=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function im(){var t=new Ai(3);return Ai!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function Si(t){var e=t[0],r=t[1],s=t[2];return Math.sqrt(e*e+r*r+s*s)}function om(t,e,r){var s=e[0],a=e[1],n=e[2],i=r[3]*s+r[7]*a+r[11]*n+r[15];return i=i||1,t[0]=(r[0]*s+r[4]*a+r[8]*n+r[12])/i,t[1]=(r[1]*s+r[5]*a+r[9]*n+r[13])/i,t[2]=(r[2]*s+r[6]*a+r[10]*n+r[14])/i,t}(function(){var t=im();return function(e,r,s,a,n,i){var o,c;for(r||(r=3),s||(s=0),a?c=Math.min(a*r+s,e.length):c=e.length,o=s;o<c;o+=r)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],n(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Ul(t){let e=zl(),r=t.propertyType==="Node"?[t]:t.listChildren();for(let s of r)s.traverse(a=>{let n=a.getMesh();if(!n)return;let i=cm(n,a.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(_i(i.min,e),_i(i.max,e))});return e}function cm(t,e){let r=zl();for(let s of t.listPrimitives()){let a=s.getAttribute("POSITION"),n=s.getIndices();if(!a)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=n?n.getCount():a.getCount();c<l;c++){let u=n?n.getScalar(c):c;i=a.getElement(u,i),o=om(o,i,e),_i(o,r)}}return r}function _i(t,e){for(let r=0;r<3;r++)e.min[r]=Math.min(t[r],e.min[r]),e.max[r]=Math.max(t[r],e.max[r])}function zl(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Cl="https://null.example",Ti=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Ir.basename(new URL(t,Cl).pathname)}static extension(t){return Ir.extension(new URL(t,Cl).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let r=t.split("/"),s=e.split("/");r.pop();for(let a=0;a<s.length;a++)s[a]!=="."&&(s[a]===".."?r.pop():r.push(s[a]));return r.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function Bl(t){return Object.prototype.toString.call(t)==="[object Object]"}function pr(t){if(Bl(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let r=e.prototype;return!(Bl(r)===!1||Object.hasOwn(r,"isPrototypeOf")===!1)}var lm=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),ka=class Gl{verbosity;static Verbosity=lm;static DEFAULT_INSTANCE=new Gl(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function dm(t){var e=t[0],r=t[1],s=t[2],a=t[3],n=t[4],i=t[5],o=t[6],c=t[7],l=t[8],u=t[9],f=t[10],p=t[11],g=t[12],b=t[13],d=t[14],m=t[15],h=e*i-r*n,y=e*o-s*n,w=r*o-s*i,v=l*b-u*g,x=l*d-f*g,T=u*d-f*b,S=e*T-r*x+s*v,A=n*T-i*x+o*v,N=l*w-u*y+f*h,_=g*w-b*y+d*h;return c*S-a*A+m*N-p*_}function um(t,e,r){var s=e[0],a=e[1],n=e[2],i=e[3],o=e[4],c=e[5],l=e[6],u=e[7],f=e[8],p=e[9],g=e[10],b=e[11],d=e[12],m=e[13],h=e[14],y=e[15],w=r[0],v=r[1],x=r[2],T=r[3];return t[0]=w*s+v*o+x*f+T*d,t[1]=w*a+v*c+x*p+T*m,t[2]=w*n+v*l+x*g+T*h,t[3]=w*i+v*u+x*b+T*y,w=r[4],v=r[5],x=r[6],T=r[7],t[4]=w*s+v*o+x*f+T*d,t[5]=w*a+v*c+x*p+T*m,t[6]=w*n+v*l+x*g+T*h,t[7]=w*i+v*u+x*b+T*y,w=r[8],v=r[9],x=r[10],T=r[11],t[8]=w*s+v*o+x*f+T*d,t[9]=w*a+v*c+x*p+T*m,t[10]=w*n+v*l+x*g+T*h,t[11]=w*i+v*u+x*b+T*y,w=r[12],v=r[13],x=r[14],T=r[15],t[12]=w*s+v*o+x*f+T*d,t[13]=w*a+v*c+x*p+T*m,t[14]=w*n+v*l+x*g+T*h,t[15]=w*i+v*u+x*b+T*y,t}function fm(t,e){var r=e[0],s=e[1],a=e[2],n=e[4],i=e[5],o=e[6],c=e[8],l=e[9],u=e[10];return t[0]=Math.sqrt(r*r+s*s+a*a),t[1]=Math.sqrt(n*n+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+u*u),t}function hm(t,e){var r=new Ai(3);fm(r,e);var s=1/r[0],a=1/r[1],n=1/r[2],i=e[0]*s,o=e[1]*a,c=e[2]*n,l=e[4]*s,u=e[5]*a,f=e[6]*n,p=e[8]*s,g=e[9]*a,b=e[10]*n,d=i+u+b,m=0;return d>0?(m=Math.sqrt(d+1)*2,t[3]=.25*m,t[0]=(f-g)/m,t[1]=(p-c)/m,t[2]=(o-l)/m):i>u&&i>b?(m=Math.sqrt(1+i-u-b)*2,t[3]=(f-g)/m,t[0]=.25*m,t[1]=(o+l)/m,t[2]=(p+c)/m):u>b?(m=Math.sqrt(1+u-i-b)*2,t[3]=(p-c)/m,t[0]=(o+l)/m,t[1]=.25*m,t[2]=(f+g)/m):(m=Math.sqrt(1+b-i-u)*2,t[3]=(o-l)/m,t[0]=(p+c)/m,t[1]=(f+g)/m,t[2]=.25*m),t}var ve=class os{static identity(e){return e}static eq(e,r,s=1e-5){if(e.length!==r.length)return!1;for(let a=0;a<e.length;a++)if(Math.abs(e[a]-r[a])>s)return!1;return!0}static clamp(e,r,s){return e<r?r:e>s?s:e}static decodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return Math.round(os.clamp(e,0,1)*65535);case 5121:return Math.round(os.clamp(e,0,1)*255);case 5122:return Math.round(os.clamp(e,-1,1)*32767);case 5120:return Math.round(os.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,r,s,a){let n=Si([e[0],e[1],e[2]]),i=Si([e[4],e[5],e[6]]),o=Si([e[8],e[9],e[10]]);dm(e)<0&&(n=-n),r[0]=e[12],r[1]=e[13],r[2]=e[14];let c=e.slice(),l=1/n,u=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=u,c[5]*=u,c[6]*=u,c[8]*=f,c[9]*=f,c[10]*=f,hm(s,c),a[0]=n,a[1]=i,a[2]=o}static compose(e,r,s,a){let n=a,i=r[0],o=r[1],c=r[2],l=r[3],u=i+i,f=o+o,p=c+c,g=i*u,b=i*f,d=i*p,m=o*f,h=o*p,y=c*p,w=l*u,v=l*f,x=l*p,T=s[0],S=s[1],A=s[2];return n[0]=(1-(m+y))*T,n[1]=(b+x)*T,n[2]=(d-v)*T,n[3]=0,n[4]=(b-x)*S,n[5]=(1-(g+y))*S,n[6]=(h+w)*S,n[7]=0,n[8]=(d+v)*A,n[9]=(h-w)*A,n[10]=(1-(g+m))*A,n[11]=0,n[12]=e[0],n[13]=e[1],n[14]=e[2],n[15]=1,n}};function pm(t,e){if(!!t!=!!e)return!1;let r=t.getChild(),s=e.getChild();return r===s||r.equals(s)}function bm(t,e){if(!!t!=!!e)return!1;let r=t.values(),s=e.values();if(r.length!==s.length)return!1;for(let a=0;a<r.length;a++){let n=r[a],i=s[a];if(n.getChild()!==i.getChild()&&!n.getChild().equals(i.getChild()))return!1}return!0}function gm(t,e){if(!!t!=!!e)return!1;let r=t.keys(),s=e.keys();if(r.length!==s.length)return!1;for(let a of r){let n=t.get(a),i=e.get(a);if(!!n!=!!i)return!1;let o=n.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function Kl(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let r=0;r<t.length;r++)if(t[r]!==e[r])return!1;return!0}function Vl(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!pr(t)||!pr(e))return t===e;let r=t,s=e,a=0,n=0,i;for(i in r)a++;for(i in s)n++;if(a!==n)return!1;for(i in r){let o=r[i],c=s[i];if(wa(o)&&wa(c)){if(!Kl(o,c))return!1}else if(pr(o)&&pr(c)){if(!Vl(o,c))return!1}else if(o!==c)return!1}return!0}function wa(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var mm="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",ym=999,wm=6,Ol=new Set,vm=function(){let t="";for(let e=0;e<wm;e++)t+=mm.charAt(Math.floor(Math.random()*42));return t},xm=function(){for(let t=0;t<ym;t++){let e=vm();if(!Ol.has(e))return Ol.add(e),e}return""},Ut=t=>t,km=new Set,Ni=class extends Rl{constructor(t,e=""){super(t),this[le].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,Ut)}copy(t,e=Ut){for(let r in this[le]){let s=this[le][r];if(s instanceof jt)this[Ft].has(r)||s.dispose();else if(s instanceof Oe||s instanceof pe)for(let a of s.values())a.dispose();else if(s instanceof Ae)for(let a of s.values())a.dispose()}for(let r in t[le]){let s=this[le][r],a=t[le][r];if(a instanceof jt)this[Ft].has(r)?s.getChild().copy(e(a.getChild()),e):this.setRef(r,e(a.getChild()),a.getAttributes());else if(a instanceof pe||a instanceof Oe)for(let n of a.values())this.addRef(r,e(n.getChild()),n.getAttributes());else if(a instanceof Ae)for(let n of a.keys()){let i=a.get(n);this.setRefMap(r,n,e(i.getChild()),i.getAttributes())}else pr(a)?this[le][r]=JSON.parse(JSON.stringify(a)):Array.isArray(a)||a instanceof ArrayBuffer||ArrayBuffer.isView(a)?this[le][r]=a.slice():this[le][r]=a}return this}equals(t,e=km){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let r in this[le]){if(e.has(r))continue;let s=this[le][r],a=t[le][r];if(s instanceof jt||a instanceof jt){if(!pm(s,a))return!1}else if(s instanceof pe||a instanceof pe||s instanceof Oe||a instanceof Oe){if(!bm(s,a))return!1}else if(s instanceof Ae||a instanceof Ae){if(!gm(s,a))return!1}else if(pr(s)||pr(a)){if(!Vl(s,a))return!1}else if(wa(s)||wa(a)){if(!Kl(s,a))return!1}else if(s!==a)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},Ve=class extends Ni{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Ae})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},Q=class _e extends Ve{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:_e.Type.SCALAR,componentType:_e.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case _e.Type.SCALAR:return 1;case _e.Type.VEC2:return 2;case _e.Type.VEC3:return 3;case _e.Type.VEC4:return 4;case _e.Type.MAT2:return 4;case _e.Type.MAT3:return 9;case _e.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case _e.ComponentType.BYTE:case _e.ComponentType.UNSIGNED_BYTE:return 1;case _e.ComponentType.SHORT:case _e.ComponentType.UNSIGNED_SHORT:return 2;case _e.ComponentType.UNSIGNED_INT:case _e.ComponentType.FLOAT:return 4;case _e.ComponentType.FLOAT16:return 2;case _e.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),a=this.getComponentType();if(this.getMin(e),r)for(let n=0;n<s;n++)e[n]=ve.decodeNormalizedInt(e[n],a);return e}getMin(e){let r=this.getArray(),s=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=1/0;for(let n=0;n<s*a;n+=a)for(let i=0;i<a;i++){let o=r[n+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),a=this.getComponentType();if(this.getMax(e),r)for(let n=0;n<s;n++)e[n]=ve.decodeNormalizedInt(e[n],a);return e}getMax(e){let r=this.get("array"),s=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=-1/0;for(let n=0;n<s*a;n+=a)for(let i=0;i<a;i++){let o=r[n+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return _e.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let r=this.getElementSize(),s=this.getComponentType(),a=this.getArray();return this.getNormalized()?ve.decodeNormalizedInt(a[e*r],s):a[e*r]}setScalar(e,r){let s=this.getElementSize(),a=this.getComponentType(),n=this.getArray();return this.getNormalized()?n[e*s]=ve.encodeNormalizedInt(r,a):n[e*s]=r,this}getElement(e,r){let s=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)s?r[o]=ve.decodeNormalizedInt(i[e*a+o],n):r[o]=i[e*a+o];return r}setElement(e,r){let s=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)s?i[e*a+o]=ve.encodeNormalizedInt(r[o],n):i[e*a+o]=r[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?Mm(e):_e.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function Mm(t){switch(t.constructor){case Float32Array:return Q.ComponentType.FLOAT;case Uint32Array:return Q.ComponentType.UNSIGNED_INT;case Uint16Array:return Q.ComponentType.UNSIGNED_SHORT;case Uint8Array:return Q.ComponentType.UNSIGNED_BYTE;case Int16Array:return Q.ComponentType.SHORT;case Int8Array:return Q.ComponentType.BYTE;case Float64Array:return Q.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return Q.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Hl=class extends Ve{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new pe,samplers:new pe})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},Ci=class extends Ve{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},Ma=class ql extends Ve{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:ql.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},Wl=class extends Ve{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},Ea=class Xl extends Ve{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Xl.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ae=class extends Ni{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},ye=class Ii extends Ve{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:Ii.WrapMode.REPEAT,wrapT:Ii.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:pa,G:ba,B:ga,A:Em}=ct,va=class $l extends Ve{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:$l.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new ye(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new ye(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new ye(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new ye(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new ye(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let r=this.get("baseColorFactor").slice();return r[3]=e,this.set("baseColorFactor",r)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:pa|ba|ga|Em,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:pa|ba|ga,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:pa|ba|ga})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:pa})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:ba|ga})}},Yl=class extends Ve{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new pe})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},Jl=class extends Ve{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new pe})}copy(t,e=Ut){if(e===Ut)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return ve.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),r=this.get("rotation").slice(),s=this.get("scale").slice();return ve.decompose(t,e,r,s),this.set("translation",e).set("rotation",r).set("scale",s)}getWorldTranslation(){let t=[0,0,0];return ve.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return ve.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return ve.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let s=this;s!=null;s=s.getParentNode())t.push(s);let e,r=t.pop().getMatrix();for(;e=t.pop();)um(r,r,e.getMatrix());return r}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let r of t.listParents())r.propertyType==="Scene"&&r.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},cs=class Ql extends Ve{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:Ql.Mode.TRIANGLES,material:null,indices:null,attributes:new Ae,targets:new pe})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,r){return this.setRefMap("attributes",e,r,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},Sm=class extends Ni{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ae})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},Zl=class extends Ve{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new pe})}copy(t,e=Ut){if(e===Ut)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},ed=class extends Ve{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new pe})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},td=class extends Ve{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||pt.extensionToMimeType(Ir.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=pt.extensionToMimeType(Ir.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",te.assertView(t))}getSize(){let t=this.get("image");return t?pt.getSize(t,this.getMimeType()):null}},Bi=class extends Ve{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${Ll}`,version:"2.0"},defaultScene:null,accessors:new pe,animations:new pe,buffers:new pe,cameras:new pe,materials:new pe,meshes:new pe,nodes:new pe,scenes:new pe,skins:new pe,textures:new pe})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=Ut){if(e===Ut)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let r of t.listRefMapKeys("extensions")){let s=t.getExtension(r);this.setExtension(r,e(s))}return this}_addChildOfRoot(t){return t instanceof Zl?this.addRef("scenes",t):t instanceof Jl?this.addRef("nodes",t):t instanceof Ea?this.addRef("cameras",t):t instanceof ed?this.addRef("skins",t):t instanceof Yl?this.addRef("meshes",t):t instanceof va?this.addRef("materials",t):t instanceof td?this.addRef("textures",t):t instanceof Hl?this.addRef("animations",t):t instanceof Q?this.addRef("accessors",t):t instanceof Wl&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},Tm=class Ri{_graph=new Ei;_root=new Bi(this._graph);_logger=ka.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return Ri._GRAPH_DOCUMENTS.get(e)||null}constructor(){Ri._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let r=e.map(s=>s.name);for(let s of e)await s(this,{stack:r});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(r=>r.extensionName===e)}createExtension(e){let r=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(s=>s.extensionName===r)||new e(this)}disposeExtension(e){let r=this.getRoot().listExtensionsUsed().find(s=>s.extensionName===e);r&&r.dispose()}createScene(e=""){return new Zl(this._graph,e)}createNode(e=""){return new Jl(this._graph,e)}createCamera(e=""){return new Ea(this._graph,e)}createSkin(e=""){return new ed(this._graph,e)}createMesh(e=""){return new Yl(this._graph,e)}createPrimitive(){return new cs(this._graph)}createPrimitiveTarget(e=""){return new Sm(this._graph,e)}createMaterial(e=""){return new va(this._graph,e)}createTexture(e=""){return new td(this._graph,e)}createAnimation(e=""){return new Hl(this._graph,e)}createAnimationChannel(e=""){return new Ci(this._graph,e)}createAnimationSampler(e=""){return new Ma(this._graph,e)}createAccessor(e="",r=null){return r||(r=this.getRoot().listBuffers()[0]),new Q(this._graph,e).setBuffer(r)}createBuffer(e=""){return new Wl(this._graph,e)}},fe=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=r=>{let s=r,a=s.target;a instanceof ae&&a.extensionName===this.extensionName&&(s.type==="node:create"&&this._addExtensionProperty(a),s.type==="node:dispose"&&this._removeExtensionProperty(a))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},Am=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let r=this.jsonDoc.json.textures[e.index];if(r.sampler===void 0)return;let s=this.jsonDoc.json.samplers[r.sampler];s.magFilter!==void 0&&t.setMagFilter(s.magFilter),s.minFilter!==void 0&&t.setMinFilter(s.minFilter),s.wrapS!==void 0&&t.setWrapS(s.wrapS),s.wrapT!==void 0&&t.setWrapT(s.wrapT)}},Pl={logger:ka.DEFAULT_INSTANCE,extensions:[],dependencies:{}},_m=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),Im=class{static read(t,e=Pl){let r={...Pl,...e},{json:s}=t,a=new Tm().setLogger(r.logger);this.validate(t,r);let n=new Am(t),i=s.asset,o=a.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),s.extras!==void 0&&a.getRoot().setExtras({...s.extras});let c=s.extensionsUsed||[],l=s.extensionsRequired||[];r.extensions.sort((h,y)=>h.EXTENSION_NAME>y.EXTENSION_NAME?1:-1);for(let h of r.extensions)if(c.includes(h.EXTENSION_NAME)){let y=a.createExtension(h).setRequired(l.includes(h.EXTENSION_NAME)),w=y.prereadTypes.filter(v=>!_m.has(v));w.length&&r.logger.warn(`Preread hooks for some types (${w.join()}), requested by extension ${y.extensionName}, are unsupported. Please file an issue or a PR.`);for(let v of y.readDependencies)y.install(v,r.dependencies[v])}let u=s.buffers||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Buffer")).forEach(h=>h.preread(n,"Buffer")),n.buffers=u.map(h=>{let y=a.createBuffer(h.name);return h.extras&&y.setExtras(h.extras),h.uri&&h.uri.indexOf("__")!==0&&y.setURI(h.uri),y}),n.bufferViewBuffers=(s.bufferViews||[]).map((h,y)=>{if(!n.bufferViews[y]){let w=t.json.buffers[h.buffer],v=w.uri?t.resources[w.uri]:t.resources[Dt],x=h.byteOffset||0;n.bufferViews[y]=te.toView(v,x,h.byteLength)}return n.buffers[h.buffer]});let f=s.accessors||[];n.accessors=f.map(h=>{let y=n.bufferViewBuffers[h.bufferView],w=a.createAccessor(h.name,y).setType(h.type);return h.extras&&w.setExtras(h.extras),h.normalized!==void 0&&w.setNormalized(h.normalized),h.bufferView===void 0||w.setArray(ya(h,n)),w});let p=s.images||[],g=s.textures||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Texture")).forEach(h=>h.preread(n,"Texture")),n.textures=p.map(h=>{let y=a.createTexture(h.name);if(h.extras&&y.setExtras(h.extras),h.bufferView!==void 0){let w=s.bufferViews[h.bufferView],v=t.json.buffers[w.buffer],x=v.uri?t.resources[v.uri]:t.resources[Dt],T=w.byteOffset||0,S=w.byteLength,A=x.slice(T,T+S);y.setImage(A)}else h.uri!==void 0&&(y.setImage(t.resources[h.uri]),h.uri.indexOf("__")!==0&&y.setURI(h.uri));if(h.mimeType!==void 0)y.setMimeType(h.mimeType);else if(h.uri){let w=Ir.extension(h.uri);y.setMimeType(pt.extensionToMimeType(w))}return y}),a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Material")).forEach(h=>h.preread(n,"Material")),n.materials=(s.materials||[]).map(h=>{let y=a.createMaterial(h.name);h.extras&&y.setExtras(h.extras),h.alphaMode!==void 0&&y.setAlphaMode(h.alphaMode),h.alphaCutoff!==void 0&&y.setAlphaCutoff(h.alphaCutoff),h.doubleSided!==void 0&&y.setDoubleSided(h.doubleSided);let w=h.pbrMetallicRoughness||{};if(w.baseColorFactor!==void 0&&y.setBaseColorFactor(w.baseColorFactor),h.emissiveFactor!==void 0&&y.setEmissiveFactor(h.emissiveFactor),w.metallicFactor!==void 0&&y.setMetallicFactor(w.metallicFactor),w.roughnessFactor!==void 0&&y.setRoughnessFactor(w.roughnessFactor),w.baseColorTexture!==void 0){let v=w.baseColorTexture,x=n.textures[g[v.index].source];y.setBaseColorTexture(x),n.setTextureInfo(y.getBaseColorTextureInfo(),v)}if(h.emissiveTexture!==void 0){let v=h.emissiveTexture,x=n.textures[g[v.index].source];y.setEmissiveTexture(x),n.setTextureInfo(y.getEmissiveTextureInfo(),v)}if(h.normalTexture!==void 0){let v=h.normalTexture,x=n.textures[g[v.index].source];y.setNormalTexture(x),n.setTextureInfo(y.getNormalTextureInfo(),v),h.normalTexture.scale!==void 0&&y.setNormalScale(h.normalTexture.scale)}if(h.occlusionTexture!==void 0){let v=h.occlusionTexture,x=n.textures[g[v.index].source];y.setOcclusionTexture(x),n.setTextureInfo(y.getOcclusionTextureInfo(),v),h.occlusionTexture.strength!==void 0&&y.setOcclusionStrength(h.occlusionTexture.strength)}if(w.metallicRoughnessTexture!==void 0){let v=w.metallicRoughnessTexture,x=n.textures[g[v.index].source];y.setMetallicRoughnessTexture(x),n.setTextureInfo(y.getMetallicRoughnessTextureInfo(),v)}return y}),a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Mesh")).forEach(h=>h.preread(n,"Mesh"));let b=s.meshes||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Primitive")).forEach(h=>h.preread(n,"Primitive")),n.meshes=b.map(h=>{let y=a.createMesh(h.name);return h.extras&&y.setExtras(h.extras),h.weights!==void 0&&y.setWeights(h.weights),(h.primitives||[]).forEach(w=>{let v=a.createPrimitive();w.extras&&v.setExtras(w.extras),w.material!==void 0&&v.setMaterial(n.materials[w.material]),w.mode!==void 0&&v.setMode(w.mode);for(let[T,S]of Object.entries(w.attributes||{}))v.setAttribute(T,n.accessors[S]);w.indices!==void 0&&v.setIndices(n.accessors[w.indices]);let x=h.extras&&h.extras.targetNames||[];(w.targets||[]).forEach((T,S)=>{let A=x[S]||S.toString(),N=a.createPrimitiveTarget(A);for(let[_,I]of Object.entries(T))N.setAttribute(_,n.accessors[I]);v.addTarget(N)}),y.addPrimitive(v)}),y}),n.cameras=(s.cameras||[]).map(h=>{let y=a.createCamera(h.name).setType(h.type);if(h.extras&&y.setExtras(h.extras),h.type===Ea.Type.PERSPECTIVE){let w=h.perspective;y.setYFov(w.yfov),y.setZNear(w.znear),w.zfar!==void 0&&y.setZFar(w.zfar),w.aspectRatio!==void 0&&y.setAspectRatio(w.aspectRatio)}else{let w=h.orthographic;y.setZNear(w.znear).setZFar(w.zfar).setXMag(w.xmag).setYMag(w.ymag)}return y});let d=s.nodes||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Node")).forEach(h=>h.preread(n,"Node")),n.nodes=d.map(h=>{let y=a.createNode(h.name);if(h.extras&&y.setExtras(h.extras),h.translation!==void 0&&y.setTranslation(h.translation),h.rotation!==void 0&&y.setRotation(h.rotation),h.scale!==void 0&&y.setScale(h.scale),h.matrix!==void 0){let w=[0,0,0],v=[0,0,0,1],x=[1,1,1];ve.decompose(h.matrix,w,v,x),y.setTranslation(w),y.setRotation(v),y.setScale(x)}return h.weights!==void 0&&y.setWeights(h.weights),y}),n.skins=(s.skins||[]).map(h=>{let y=a.createSkin(h.name);h.extras&&y.setExtras(h.extras),h.inverseBindMatrices!==void 0&&y.setInverseBindMatrices(n.accessors[h.inverseBindMatrices]),h.skeleton!==void 0&&y.setSkeleton(n.nodes[h.skeleton]);for(let w of h.joints)y.addJoint(n.nodes[w]);return y}),d.map((h,y)=>{let w=n.nodes[y];(h.children||[]).forEach(v=>w.addChild(n.nodes[v])),h.mesh!==void 0&&w.setMesh(n.meshes[h.mesh]),h.camera!==void 0&&w.setCamera(n.cameras[h.camera]),h.skin!==void 0&&w.setSkin(n.skins[h.skin])}),n.animations=(s.animations||[]).map(h=>{let y=a.createAnimation(h.name);h.extras&&y.setExtras(h.extras);let w=(h.samplers||[]).map(v=>{let x=a.createAnimationSampler().setInput(n.accessors[v.input]).setOutput(n.accessors[v.output]).setInterpolation(v.interpolation||Ma.Interpolation.LINEAR);return v.extras&&x.setExtras(v.extras),y.addSampler(x),x});return(h.channels||[]).forEach(v=>{let x=a.createAnimationChannel().setSampler(w[v.sampler]).setTargetPath(v.target.path);v.target.node!==void 0&&x.setTargetNode(n.nodes[v.target.node]),v.extras&&x.setExtras(v.extras),y.addChannel(x)}),y});let m=s.scenes||[];return a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Scene")).forEach(h=>h.preread(n,"Scene")),n.scenes=m.map(h=>{let y=a.createScene(h.name);return h.extras&&y.setExtras(h.extras),(h.nodes||[]).map(w=>n.nodes[w]).forEach(w=>y.addChild(w)),y}),s.scene!==void 0&&a.getRoot().setDefaultScene(n.scenes[s.scene]),a.getRoot().listExtensionsUsed().forEach(h=>h.read(n)),f.forEach((h,y)=>{let w=n.accessors[y],v=!!h.sparse,x=!h.bufferView&&!w.getArray();(v||x)&&w.setSparse(!0).setArray(Nm(h,n))}),a}static validate(t,e){let r=t.json;if(r.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${r.asset.version}".`);if(r.extensionsRequired){for(let s of r.extensionsRequired)if(!e.extensions.find(a=>a.EXTENSION_NAME===s))throw new Error(`Missing required extension, "${s}".`)}if(r.extensionsUsed)for(let s of r.extensionsUsed)e.extensions.find(a=>a.EXTENSION_NAME===s)||e.logger.warn(`Missing optional extension, "${s}".`)}};function Rm(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],a=r.json.bufferViews[t.bufferView],n=xa[t.componentType],i=Q.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new n(t.count*i),u=new DataView(s.buffer,s.byteOffset,s.byteLength),f=a.byteStride;for(let p=0;p<t.count;p++)for(let g=0;g<i;g++){let b=c+p*f+g*o,d;switch(t.componentType){case Q.ComponentType.FLOAT:d=u.getFloat32(b,!0);break;case Q.ComponentType.UNSIGNED_INT:d=u.getUint32(b,!0);break;case Q.ComponentType.UNSIGNED_SHORT:d=u.getUint16(b,!0);break;case Q.ComponentType.UNSIGNED_BYTE:d=u.getUint8(b);break;case Q.ComponentType.SHORT:d=u.getInt16(b,!0);break;case Q.ComponentType.BYTE:d=u.getInt8(b);break;case Q.ComponentType.FLOAT16:d=u.getFloat16(b,!0);break;case Q.ComponentType.FLOAT64:d=u.getFloat64(b,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[p*i+g]=d}return l}function ya(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],a=r.json.bufferViews[t.bufferView],n=xa[t.componentType],i=Q.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=i*o;if(a.byteStride!==void 0&&a.byteStride!==c)return Rm(t,e);let l=s.byteOffset+(t.byteOffset||0),u=t.count*i*o;return new n(s.buffer.slice(l,l+u))}function Nm(t,e){let r=xa[t.componentType],s=Q.getElementSize(t.type),a;t.bufferView!==void 0?a=ya(t,e):a=new r(t.count*s);let n=t.sparse;if(!n)return a;let i=n.count,o={...t,...n.indices,count:i,type:"SCALAR"},c={...t,...n.values,count:i},l=ya(o,e),u=ya(c,e);for(let f=0;f<o.count;f++)for(let p=0;p<s;p++)a[l[f]*s+p]=u[f*s+p];return a}var rd=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(rd||{}),Lt=class{_doc;jsonDoc;options;static BufferViewTarget=rd;static BufferViewUsage=tm;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,r){this._doc=t,this.jsonDoc=e,this.options=r;let s=t.getRoot(),a=s.listBuffers().length,n=s.listTextures().length;this.bufferURIGenerator=new Fl(a>1,()=>r.basename||"buffer"),this.imageURIGenerator=new Fl(n>1,i=>Cm(t,i)||r.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let r={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},s=JSON.stringify(r);this.samplerDefIndexMap.has(s)||(this.samplerDefIndexMap.set(s,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(r));let a={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(s)},n=JSON.stringify(a);this.textureDefIndexMap.has(n)||(this.textureDefIndexMap.set(n,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(a));let i={index:this.textureDefIndexMap.get(n)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(r=>r.getName()==="attributes"&&r.getAttributes().key==="POSITION"||r.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,r){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let s=pt.mimeTypeToExtension(r.getMimeType());t.uri=this.imageURIGenerator.createURI(r,s),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,r){let s=this.jsonDoc.resources;if(!(t in s)){s[t]=e;return}if(e===s[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let a=`Resource URI "${t}" already assigned to different data.`;if(!r){this.logger.warn(a);return}throw new Error(a)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let r of this._doc.getGraph().listParentEdges(t)){let{usage:s}=r.getAttributes();if(s)return s;r.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${r.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let r=this._accessorUsageMap.get(t);if(r&&r!==e)throw new Error(`Accessor with usage "${r}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Fl=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let r=this.basename(t);return this.counter[r]=this.counter[r]||1,`${r}_${this.counter[r]++}.${e}`}else return`${this.basename(t)}.${e}`}};function Cm(t,e){let r=t.getGraph().listParentEdges(e).find(s=>s.getParent()!==t.getRoot());return r?r.getName().replace(/texture$/i,""):""}var{BufferViewUsage:ma}=Lt,{UNSIGNED_INT:Bm,UNSIGNED_SHORT:Om,UNSIGNED_BYTE:Pm}=Q.ComponentType,Fm=new Set(["Accessor","Buffer","Material","Mesh"]),jm=class{static write(t,e){let r=t.getGraph(),s=t.getRoot(),a={asset:{generator:`glTF-Transform ${Ll}`,...s.getAsset()},extras:{...s.getExtras()}},n={json:a,resources:{}},i=new Lt(t,n,e),o=e.logger||ka.DEFAULT_INSTANCE,c=new Set(e.extensions.map(d=>d.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(d=>c.has(d.extensionName)).sort((d,m)=>d.extensionName>m.extensionName?1:-1),u=t.getRoot().listExtensionsRequired().filter(d=>c.has(d.extensionName)).sort((d,m)=>d.extensionName>m.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let d of l){let m=d.prewriteTypes.filter(h=>!Fm.has(h));m.length&&o.warn(`Prewrite hooks for some types (${m.join()}), requested by extension ${d.extensionName}, are unsupported. Please file an issue or a PR.`);for(let h of d.writeDependencies)d.install(h,e.dependencies[h])}function f(d,m,h,y){let w=[],v=0;for(let T of d){let S=i.createAccessorDef(T);S.bufferView=a.bufferViews.length;let A=T.getArray(),N=te.pad(te.toView(A));S.byteOffset=v,v+=N.byteLength,w.push(N),i.accessorIndexMap.set(T,a.accessors.length),a.accessors.push(S)}let x={buffer:m,byteOffset:h,byteLength:te.concat(w).byteLength};return y&&(x.target=y),a.bufferViews.push(x),{buffers:w,byteLength:v}}function p(d,m,h){let y=d[0].getCount(),w=0;for(let A of d){let N=i.createAccessorDef(A);N.bufferView=a.bufferViews.length,N.byteOffset=w;let _=A.getElementSize(),I=A.getComponentSize();w+=te.padNumber(_*I),i.accessorIndexMap.set(A,a.accessors.length),a.accessors.push(N)}let v=y*w,x=new ArrayBuffer(v),T=new DataView(x);for(let A=0;A<y;A++){let N=0;for(let _ of d){let I=_.getElementSize(),B=_.getComponentSize(),R=_.getComponentType(),P=_.getArray();for(let O=0;O<I;O++){let F=A*w+N+O*B,G=P[A*I+O];switch(R){case Q.ComponentType.FLOAT:T.setFloat32(F,G,!0);break;case Q.ComponentType.BYTE:T.setInt8(F,G);break;case Q.ComponentType.SHORT:T.setInt16(F,G,!0);break;case Q.ComponentType.UNSIGNED_BYTE:T.setUint8(F,G);break;case Q.ComponentType.UNSIGNED_SHORT:T.setUint16(F,G,!0);break;case Q.ComponentType.UNSIGNED_INT:T.setUint32(F,G,!0);break;case Q.ComponentType.FLOAT16:T.setFloat16(F,G,!0);break;case Q.ComponentType.FLOAT64:T.setFloat64(F,G,!0);break;default:throw new Error("Unexpected component type: "+R)}}N+=te.padNumber(I*B)}}let S={buffer:m,byteOffset:h,byteLength:v,byteStride:w,target:Lt.BufferViewTarget.ARRAY_BUFFER};return a.bufferViews.push(S),{byteLength:v,buffers:[new Uint8Array(x)]}}function g(d,m,h){let y=[],w=0,v=new Map,x=-1/0,T=!1;for(let R of d){let P=i.createAccessorDef(R);a.accessors.push(P),i.accessorIndexMap.set(R,a.accessors.length-1);let O=[],F=[],G=[],J=new Array(R.getElementSize()).fill(0);for(let $=0,q=R.getCount();$<q;$++)if(R.getElement($,G),!ve.eq(G,J,0)){x=Math.max($,x),O.push($);for(let ie=0;ie<G.length;ie++)F.push(G[ie])}let W=O.length,Z={accessorDef:P,count:W};if(v.set(R,Z),W===0)continue;W>R.getCount()/2&&(T=!0);let se=xa[R.getComponentType()];Z.indices=O,Z.values=new se(F)}if(!Number.isFinite(x))return{buffers:y,byteLength:w};T&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let S=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,A=x<255?Pm:x<65535?Om:Bm,N={buffer:m,byteOffset:h+w,byteLength:0};for(let R of d){let P=v.get(R);if(P.count===0)continue;P.indicesByteOffset=N.byteLength;let O=te.pad(te.toView(new S(P.indices)));y.push(O),w+=O.byteLength,N.byteLength+=O.byteLength}a.bufferViews.push(N);let _=a.bufferViews.length-1,I={buffer:m,byteOffset:h+w,byteLength:0};for(let R of d){let P=v.get(R);if(P.count===0)continue;P.valuesByteOffset=I.byteLength;let O=te.pad(te.toView(P.values));y.push(O),w+=O.byteLength,I.byteLength+=O.byteLength}a.bufferViews.push(I);let B=a.bufferViews.length-1;for(let R of d){let P=v.get(R);P.count!==0&&(P.accessorDef.sparse={count:P.count,indices:{bufferView:_,byteOffset:P.indicesByteOffset,componentType:A},values:{bufferView:B,byteOffset:P.valuesByteOffset}})}return{buffers:y,byteLength:w}}if(a.accessors=[],a.bufferViews=[],a.samplers=[],a.textures=[],a.images=s.listTextures().map((d,m)=>{let h=i.createPropertyDef(d);d.getMimeType()&&(h.mimeType=d.getMimeType());let y=d.getImage();return y&&i.createImageData(h,y,d),i.imageIndexMap.set(d,m),h}),l.filter(d=>d.prewriteTypes.includes("Accessor")).forEach(d=>d.prewrite(i,"Accessor")),s.listAccessors().forEach(d=>{let m=i.accessorUsageGroupedByParent,h=i.accessorParents;if(i.accessorIndexMap.has(d))return;let y=i.getAccessorUsage(d);if(i.addAccessorToUsageGroup(d,y),m.has(y)){let w=r.listParents(d).find(v=>v.propertyType!=="Root");h.set(d,w)}}),l.filter(d=>d.prewriteTypes.includes("Buffer")).forEach(d=>d.prewrite(i,"Buffer")),(s.listAccessors().length>0||i.otherBufferViews.size>0||s.listTextures().length>0&&e.format==="GLB")&&s.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");a.buffers=[],s.listBuffers().forEach((d,m)=>{let h=i.createPropertyDef(d),y=i.accessorUsageGroupedByParent,w=d.listParents().filter(_=>_ instanceof Q),v=new Set(w.map(_=>i.accessorParents.get(_))),x=new Map(Array.from(v).map((_,I)=>[_,I])),T={};for(let _ of w){if(i.accessorIndexMap.has(_))continue;let I=i.getAccessorUsage(_),B=I;if(y.has(I)){let R=i.accessorParents.get(_);B+=`:${x.get(R)}`}T[B]||={usage:I,accessors:[]},T[B].accessors.push(_)}let S=[],A=a.buffers.length,N=0;for(let{usage:_,accessors:I}of Object.values(T))if(_===ma.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let B=p(I,A,N);N+=B.byteLength;for(let R of B.buffers)S.push(R)}else if(_===ma.ARRAY_BUFFER)for(let B of I){let R=p([B],A,N);N+=R.byteLength;for(let P of R.buffers)S.push(P)}else if(_===ma.SPARSE){let B=g(I,A,N);N+=B.byteLength;for(let R of B.buffers)S.push(R)}else if(_===ma.ELEMENT_ARRAY_BUFFER){let B=Lt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,R=f(I,A,N,B);N+=R.byteLength;for(let P of R.buffers)S.push(P)}else{let B=f(I,A,N);N+=B.byteLength;for(let R of B.buffers)S.push(R)}if(i.imageBufferViews.length&&m===0){for(let _=0;_<i.imageBufferViews.length;_++)if(a.bufferViews[a.images[_].bufferView].byteOffset=N,N+=i.imageBufferViews[_].byteLength,S.push(i.imageBufferViews[_]),N%8){let I=8-N%8;N+=I,S.push(new Uint8Array(I))}}if(i.otherBufferViews.has(d))for(let _ of i.otherBufferViews.get(d))a.bufferViews.push({buffer:A,byteOffset:N,byteLength:_.byteLength}),i.otherBufferViewsIndexMap.set(_,a.bufferViews.length-1),N+=_.byteLength,S.push(_);if(N){let _;e.format==="GLB"?_=Dt:(_=i.bufferURIGenerator.createURI(d,"bin"),h.uri=_),h.byteLength=N,i.assignResourceURI(_,te.concat(S),!0)}a.buffers.push(h),i.bufferIndexMap.set(d,m)}),s.listAccessors().find(d=>!d.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(d=>d.prewriteTypes.includes("Material")).forEach(d=>d.prewrite(i,"Material")),a.materials=s.listMaterials().map((d,m)=>{let h=i.createPropertyDef(d);if(d.getAlphaMode()!==va.AlphaMode.OPAQUE&&(h.alphaMode=d.getAlphaMode()),d.getAlphaMode()===va.AlphaMode.MASK&&(h.alphaCutoff=d.getAlphaCutoff()),d.getDoubleSided()&&(h.doubleSided=!0),h.pbrMetallicRoughness={},ve.eq(d.getBaseColorFactor(),[1,1,1,1])||(h.pbrMetallicRoughness.baseColorFactor=d.getBaseColorFactor()),ve.eq(d.getEmissiveFactor(),[0,0,0])||(h.emissiveFactor=d.getEmissiveFactor()),d.getRoughnessFactor()!==1&&(h.pbrMetallicRoughness.roughnessFactor=d.getRoughnessFactor()),d.getMetallicFactor()!==1&&(h.pbrMetallicRoughness.metallicFactor=d.getMetallicFactor()),d.getBaseColorTexture()){let y=d.getBaseColorTexture(),w=d.getBaseColorTextureInfo();h.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(y,w)}if(d.getEmissiveTexture()){let y=d.getEmissiveTexture(),w=d.getEmissiveTextureInfo();h.emissiveTexture=i.createTextureInfoDef(y,w)}if(d.getNormalTexture()){let y=d.getNormalTexture(),w=d.getNormalTextureInfo(),v=i.createTextureInfoDef(y,w);d.getNormalScale()!==1&&(v.scale=d.getNormalScale()),h.normalTexture=v}if(d.getOcclusionTexture()){let y=d.getOcclusionTexture(),w=d.getOcclusionTextureInfo(),v=i.createTextureInfoDef(y,w);d.getOcclusionStrength()!==1&&(v.strength=d.getOcclusionStrength()),h.occlusionTexture=v}if(d.getMetallicRoughnessTexture()){let y=d.getMetallicRoughnessTexture(),w=d.getMetallicRoughnessTextureInfo();h.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(y,w)}return i.materialIndexMap.set(d,m),h}),l.filter(d=>d.prewriteTypes.includes("Mesh")).forEach(d=>d.prewrite(i,"Mesh")),a.meshes=s.listMeshes().map((d,m)=>{let h=i.createPropertyDef(d),y=null;return h.primitives=d.listPrimitives().map(w=>{let v={attributes:{}};v.mode=w.getMode();let x=w.getMaterial();x&&(v.material=i.materialIndexMap.get(x)),Object.keys(w.getExtras()).length&&(v.extras=w.getExtras());let T=w.getIndices();T&&(v.indices=i.accessorIndexMap.get(T));for(let S of w.listSemantics())v.attributes[S]=i.accessorIndexMap.get(w.getAttribute(S));for(let S of w.listTargets()){let A={};for(let N of S.listSemantics())A[N]=i.accessorIndexMap.get(S.getAttribute(N));v.targets=v.targets||[],v.targets.push(A)}return w.listTargets().length&&!y&&(y=w.listTargets().map(S=>S.getName())),v}),d.getWeights().length&&(h.weights=d.getWeights()),y&&(h.extras=h.extras||{},h.extras.targetNames=y),i.meshIndexMap.set(d,m),h}),a.cameras=s.listCameras().map((d,m)=>{let h=i.createPropertyDef(d);if(h.type=d.getType(),h.type===Ea.Type.PERSPECTIVE){h.perspective={znear:d.getZNear(),zfar:d.getZFar(),yfov:d.getYFov()};let y=d.getAspectRatio();y!==null&&(h.perspective.aspectRatio=y)}else h.orthographic={znear:d.getZNear(),zfar:d.getZFar(),xmag:d.getXMag(),ymag:d.getYMag()};return i.cameraIndexMap.set(d,m),h}),a.nodes=s.listNodes().map((d,m)=>{let h=i.createPropertyDef(d);return ve.eq(d.getTranslation(),[0,0,0])||(h.translation=d.getTranslation()),ve.eq(d.getRotation(),[0,0,0,1])||(h.rotation=d.getRotation()),ve.eq(d.getScale(),[1,1,1])||(h.scale=d.getScale()),d.getWeights().length&&(h.weights=d.getWeights()),i.nodeIndexMap.set(d,m),h}),a.skins=s.listSkins().map((d,m)=>{let h=i.createPropertyDef(d),y=d.getInverseBindMatrices();y&&(h.inverseBindMatrices=i.accessorIndexMap.get(y));let w=d.getSkeleton();return w&&(h.skeleton=i.nodeIndexMap.get(w)),h.joints=d.listJoints().map(v=>i.nodeIndexMap.get(v)),i.skinIndexMap.set(d,m),h}),s.listNodes().forEach((d,m)=>{let h=a.nodes[m],y=d.getMesh();y&&(h.mesh=i.meshIndexMap.get(y));let w=d.getCamera();w&&(h.camera=i.cameraIndexMap.get(w));let v=d.getSkin();v&&(h.skin=i.skinIndexMap.get(v)),d.listChildren().length>0&&(h.children=d.listChildren().map(x=>i.nodeIndexMap.get(x)))}),a.animations=s.listAnimations().map((d,m)=>{let h=i.createPropertyDef(d),y=new Map;return h.samplers=d.listSamplers().map((w,v)=>{let x=i.createPropertyDef(w);return x.input=i.accessorIndexMap.get(w.getInput()),x.output=i.accessorIndexMap.get(w.getOutput()),x.interpolation=w.getInterpolation(),y.set(w,v),x}),h.channels=d.listChannels().map(w=>{let v=i.createPropertyDef(w);return v.sampler=y.get(w.getSampler()),v.target={node:i.nodeIndexMap.get(w.getTargetNode()),path:w.getTargetPath()},v}),i.animationIndexMap.set(d,m),h}),a.scenes=s.listScenes().map((d,m)=>{let h=i.createPropertyDef(d);return h.nodes=d.listChildren().map(y=>i.nodeIndexMap.get(y)),i.sceneIndexMap.set(d,m),h});let b=s.getDefaultScene();return b&&(a.scene=s.listScenes().indexOf(b)),a.extensionsUsed=l.map(d=>d.extensionName),a.extensionsRequired=u.map(d=>d.extensionName),l.forEach(d=>d.write(i)),Lm(a),n}};function Lm(t){let e=[];for(let r in t){let s=t[r];(Array.isArray(s)&&s.length===0||s===null||s===""||s&&typeof s=="object"&&Object.keys(s).length===0)&&e.push(r)}for(let r of e)delete t[r]}var Dm=class{_logger=ka.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let r=jl(e)?this._binaryToJSON(e):{json:JSON.parse(te.decodeText(e)),resources:{}};return await this._readResourcesExternal(r,this.dirname(t)),this._readResourcesInternal(r),r}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),Im.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(te.assertView(t));this._readResourcesInternal(e);let r=e.json;if(r.buffers&&r.buffers.some(s=>Um(e,s)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(r.images&&r.images.some(s=>zm(e,s)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(te.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return jm.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:r}=await this.writeJSON(t,{format:"GLB"}),s=new Uint32Array([1179937895,2,12]),a=JSON.stringify(e),n=te.pad(te.encodeText(a),32),i=te.toView(new Uint32Array([n.byteLength,1313821514])),o=te.concat([i,n]);s[s.length-1]+=o.byteLength;let c=Object.values(r)[0];if(!c||!c.byteLength)return te.concat([te.toView(s),o]);let l=te.pad(c,0),u=te.toView(new Uint32Array([l.byteLength,5130562])),f=te.concat([u,l]);return s[s.length-1]+=f.byteLength,te.concat([te.toView(s),o,f])}async _readResourcesExternal(t,e){let r=t.json.images||[],s=t.json.buffers||[],a=[...r,...s].map(async n=>{let i=n.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&r.includes(n))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(a)}_readResourcesInternal(t){function e(r){if(r.uri){if(r.uri in t.resources){te.assertView(t.resources[r.uri]);return}if(r.uri.match(/data:/)){let s=`__${xm()}.${Ir.extension(r.uri)}`;t.resources[s]=te.createBufferFromDataURI(r.uri),r.uri=s}}}(t.json.images||[]).forEach(r=>{if(r.bufferView===void 0&&r.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(r)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:r}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(s=>({...s}))),r&&(t.json.buffers=r.map(s=>({...s}))),t}_binaryToJSON(t){if(!jl(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let r=20,s=e[0],a=te.decodeText(te.toView(t,r,s)),n=JSON.parse(a),i=r+s;if(t.byteLength<=i)return{json:n,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:n,resources:{}};let c=o[0],l=te.toView(t,i+8,c);return{json:n,resources:{[Dt]:l}}}};function Um(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function zm(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function jl(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var sd=class extends Dm{_fetchConfig;constructor(t=Ti.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let r=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await r.arrayBuffer());case"text":return r.text()}}resolve(t,e){return Ti.resolve(t,e)}dirname(t){return Ti.dirname(t)}};function Gm(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var br=class{constructor(e,r,s,a){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+r,s),this._littleEndian=a,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),r=this._dataView.getUint32(this._offset+4,this._littleEndian),s=e+2**32*r;return this._offset+=8,s}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let r=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,r}_skip(e){return this._offset+=e,this}_scan(e,r=0){let s=this._offset,a=0;for(;this._dataView.getUint8(this._offset)!==r&&a<e;)a++,this._offset++;return a<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+s,a)}};var KS=new Uint8Array([0]),He=[171,75,84,88,32,50,48,187,13,10,26,10];function ad(t){return new TextDecoder().decode(t)}function Sa(t){let e=new Uint8Array(t.buffer,t.byteOffset,He.length);if(e[0]!==He[0]||e[1]!==He[1]||e[2]!==He[2]||e[3]!==He[3]||e[4]!==He[4]||e[5]!==He[5]||e[6]!==He[6]||e[7]!==He[7]||e[8]!==He[8]||e[9]!==He[9]||e[10]!==He[10]||e[11]!==He[11])throw new Error("Missing KTX 2.0 identifier.");let r=Gm(),s=17*Uint32Array.BYTES_PER_ELEMENT,a=new br(t,He.length,s,!0);r.vkFormat=a._nextUint32(),r.typeSize=a._nextUint32(),r.pixelWidth=a._nextUint32(),r.pixelHeight=a._nextUint32(),r.pixelDepth=a._nextUint32(),r.layerCount=a._nextUint32(),r.faceCount=a._nextUint32(),r.levelCount=a._nextUint32(),r.supercompressionScheme=a._nextUint32();let n=a._nextUint32(),i=a._nextUint32(),o=a._nextUint32(),c=a._nextUint32(),l=a._nextUint64(),u=a._nextUint64(),f=Math.max(r.levelCount,1)*3*8,p=new br(t,He.length+s,f,!0);for(let L=0,V=Math.max(r.levelCount,1);L<V;L++)r.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+p._nextUint64(),p._nextUint64()),uncompressedByteLength:p._nextUint64()});let g=new br(t,n,i,!0);g._skip(4);let b=g._nextUint16(),d=g._nextUint16(),m=g._nextUint16(),h=g._nextUint16(),y=g._nextUint8(),w=g._nextUint8(),v=g._nextUint8(),x=g._nextUint8(),T=[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],S=[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],N={vendorId:b,descriptorType:d,versionNumber:m,colorModel:y,colorPrimaries:w,transferFunction:v,flags:x,texelBlockDimension:T,bytesPlane:S,samples:[]},B=(h/4-6)/4;for(let L=0;L<B;L++){let V={bitOffset:g._nextUint16(),bitLength:g._nextUint8(),channelType:g._nextUint8(),samplePosition:[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};V.channelType&64?(V.sampleLower=g._nextInt32(),V.sampleUpper=g._nextInt32()):(V.sampleLower=g._nextUint32(),V.sampleUpper=g._nextUint32()),N.samples[L]=V}r.dataFormatDescriptor.length=0,r.dataFormatDescriptor.push(N);let R=new br(t,o,c,!0);for(;R._offset<c;){let L=R._nextUint32(),V=R._scan(L),re=ad(V);if(r.keyValue[re]=R._nextUint8Array(L-V.byteLength-1),re.match(/^ktx/i)){let ke=ad(r.keyValue[re]);r.keyValue[re]=ke.substring(0,ke.lastIndexOf("\0"))}let ge=L%4?4-L%4:0;R._skip(ge)}if(u<=0)return r;let P=new br(t,l,u,!0),O=P._nextUint16(),F=P._nextUint16(),G=P._nextUint32(),J=P._nextUint32(),W=P._nextUint32(),Z=P._nextUint32(),se=[];for(let L=0,V=Math.max(r.levelCount,1);L<V;L++)se.push({imageFlags:P._nextUint32(),rgbSliceByteOffset:P._nextUint32(),rgbSliceByteLength:P._nextUint32(),alphaSliceByteOffset:P._nextUint32(),alphaSliceByteLength:P._nextUint32()});let $=l+P._offset,q=$+G,ie=q+J,Ee=ie+W,Me=new Uint8Array(t.buffer,t.byteOffset+$,G),ht=new Uint8Array(t.buffer,t.byteOffset+q,J),We=new Uint8Array(t.buffer,t.byteOffset+ie,W),C=new Uint8Array(t.buffer,t.byteOffset+Ee,Z);return r.globalData={endpointCount:O,selectorCount:F,imageDescs:se,endpointsData:Me,selectorsData:ht,tablesData:We,extendedData:C},r}var zt="EXT_mesh_gpu_instancing",Mt="EXT_mesh_features",Xe="EXT_meshopt_compression",ee="EXT_structural_metadata",Ta="EXT_texture_webp",Aa="EXT_texture_avif",Xm="KHR_accessor_float16",$m="KHR_accessor_float64",Se="KHR_draco_mesh_compression",kt="KHR_lights_punctual",Gt="KHR_materials_anisotropy",Kt="KHR_materials_clearcoat",Vt="KHR_materials_diffuse_transmission",Ht="KHR_materials_dispersion",qt="KHR_materials_emissive_strength",Wt="KHR_materials_ior",Xt="KHR_materials_iridescence",$t="KHR_materials_pbrSpecularGlossiness",Yt="KHR_materials_sheen",Jt="KHR_materials_specular",Qt="KHR_materials_transmission",Rr="KHR_materials_unlit",Zt="KHR_materials_volume",Qe="KHR_materials_variants",nd="KHR_mesh_primitive_restart",id="KHR_mesh_quantization",er="KHR_node_visibility",_a="KHR_texture_basisu",tr="KHR_texture_transform",lt="KHR_xmp_json_ld",Ym=class extends ae{static EXTENSION_NAME=Mt;init(){this.extensionName=Mt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},Jm=class extends ae{static EXTENSION_NAME=Mt;init(){this.extensionName=Mt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new ye(this.graph,"textureInfo");return t.setMinFilter(ye.MagFilter.NEAREST),t.setMagFilter(ye.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},Qm=class extends ae{static EXTENSION_NAME=Mt;init(){this.extensionName=Mt,this.propertyType="Features",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new pe([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},ls=Mt,Di=class extends fe{extensionName=Mt;static EXTENSION_NAME=Mt;createFeatures(){return new Qm(this.document.getGraph())}createFeatureID(){return new Ym(this.document.getGraph())}createFeatureIDTexture(){return new Jm(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,r)=>{(e.primitives||[]).forEach((s,a)=>{this._readPrimitive(t,r,s,a)})}),this}_readPrimitive(t,e,r,s){if(!r.extensions||!r.extensions[ls])return;let a=this.createFeatures(),n=r.extensions[ls];for(let i of n.featureIds){let o=Zm(this.document,this,t,i);a.addFeatureID(o)}t.meshes[e].listPrimitives()[s].setExtension(ls,a)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let r of this.document.getRoot().listMeshes()){let s=e[t.meshIndexMap.get(r)];r.listPrimitives().forEach((a,n)=>{let i=s.primitives[n];this._writePrimitive(t,a,i)})}return this}_writePrimitive(t,e,r){let s=e.getExtension(ls);if(!s)return;let a={featureIds:[]};s.listFeatureIDs().forEach(n=>{a.featureIds.push(ty(this.document,t,n))}),r.extensions=r.extensions||{},r.extensions[ls]=a}};function Zm(t,e,r,s){let a=e.createFeatureID().setFeatureCount(s.featureCount);s.nullFeatureId!==void 0&&a.setNullFeatureID(s.nullFeatureId),s.label!==void 0&&a.setLabel(s.label),s.attribute!==void 0&&a.setAttribute(s.attribute);let n=s.texture;if(n!==void 0){let i=ey(e,r,n);a.setTexture(i)}if(s.propertyTable!==void 0){let i=t.getRoot().getExtension(ee).listPropertyTables();a.setPropertyTable(i[s.propertyTable])}return a}function ey(t,e,r){let s=t.createFeatureIDTexture(),{json:a}=e.jsonDoc;if(r.channels&&s.setChannels(r.channels),r.index!==void 0){let n=a.textures[r.index].source;s.setTexture(e.textures[n]),e.setTextureInfo(s.getTextureInfo(),r)}return s}function ty(t,e,r){let s=t.getRoot(),a={featureCount:r.getFeatureCount()};if(r.getNullFeatureID()!=null&&(a.nullFeatureId=r.getNullFeatureID()),r.getLabel()&&(a.label=r.getLabel()),r.getAttribute()!=null&&(a.attribute=r.getAttribute()),r.getTexture()){let n=r.getTexture(),i=n.getTexture(),o=n.getTextureInfo();a.texture=e.createTextureInfoDef(i,o);let c=n.getChannels();ve.eq(c,[0])||(a.texture.channels=c)}if(r.getPropertyTable()){let n=s.getExtension(ee),i=r.getPropertyTable();a.propertyTable=n.listPropertyTables().indexOf(i)}return a}var Fi="INSTANCE_ATTRIBUTE",ry=class extends ae{static EXTENSION_NAME=zt;init(){this.extensionName=zt,this.propertyType="InstancedMesh",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ae})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:Fi})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},sy=class extends fe{static EXTENSION_NAME=zt;extensionName=zt;prewriteTypes=[D.ACCESSOR];createInstancedMesh(){return new ry(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let s=e.extensions[zt],a=this.createInstancedMesh();for(let n in s.attributes)a.setAttribute(n,t.accessors[s.attributes[n]]);t.nodes[r].setExtension(zt,a)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(Fi);for(let e of this.properties)for(let r of e.listAttributes())t.addAccessorToUsageGroup(r,Fi);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(r=>{let s=r.getExtension(zt);if(s){let a=t.nodeIndexMap.get(r),n=e.json.nodes[a],i={attributes:{}};s.listSemantics().forEach(o=>{let c=s.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),n.extensions=n.extensions||{},n.extensions[zt]=i}}),this}},ay=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function ny(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[Xe].fallback}var{BYTE:iy,SHORT:od,FLOAT:oy}=Q.ComponentType,{encodeNormalizedInt:cd,decodeNormalizedInt:ji}=ve;function cy(t,e,r,s){let{filter:a,bits:n}=s,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(r!=="ATTRIBUTES")return i;if(a!=="NONE"){let o=t.getNormalized()?ly(t):new Float32Array(i.array);switch(a){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=oy,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,n);break;case"OCTAHEDRAL":i.byteStride=n>8?8:4,i.componentType=n>8?od:iy,i.normalized=!0,o=t.getElementSize()===3?uy(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,n);break;case"QUATERNION":i.byteStride=8,i.componentType=od,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,n);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>ji(c,t.getComponentType())),i.max=i.max.map(c=>ji(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>cd(c,i.componentType)),i.max=i.max.map(c=>cd(c,i.componentType)))}else i.byteStride%4&&(i.array=dy(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function ly(t){let e=t.getComponentType(),r=t.getArray(),s=new Float32Array(r.length);for(let a=0;a<r.length;a++)s[a]=ji(r[a],e);return s}function dy(t,e){let r=te.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,s=t.length/e,a=new t.constructor(s*r);for(let n=0;n*e<t.length;n++)for(let i=0;i<e;i++)a[n*r+i]=t[n*e+i];return a}function uy(t){let e=new Float32Array(t.length*4/3);for(let r=0,s=t.length/3;r<s;r++)e[r*4]=t[r*3],e[r*4+1]=t[r*3+1],e[r*4+2]=t[r*3+2];return e}function fy(t,e){return e===Lt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(r=>r instanceof cs&&r.getMode()===cs.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function hy(t,e){let r=e.getGraph().listParentEdges(t).filter(s=>!(s.getParent()instanceof Bi));for(let s of r){let a=s.getName(),n=s.getAttributes().key||"",i=s.getParent().propertyType===D.PRIMITIVE_TARGET;if(a==="indices")return{filter:"NONE"};if(a==="attributes"){if(n==="POSITION")return{filter:"NONE"};if(n==="TEXCOORD_0")return{filter:"NONE"};if(n.startsWith("JOINTS_"))return{filter:"NONE"};if(n.startsWith("WEIGHTS_"))return{filter:"NONE"};if(n==="NORMAL"||n==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(a==="output"){let o=Sd(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(a==="input")return{filter:"NONE"};if(a==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function Sd(t){for(let e of t.listParents())if(e instanceof Ma){for(let r of e.listParents())if(r instanceof Ci)return r.getTargetPath()}return null}var ld={method:"quantize"},Ui=class extends fe{extensionName=Xe;prereadTypes=[D.BUFFER,D.PRIMITIVE];prewriteTypes=[D.BUFFER,D.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=Xe;static EncoderMethod=ay;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=ld;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...ld,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${Xe}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${Xe}]: Missing WASM support.`)}return e===D.BUFFER?this._prereadBuffers(t):e===D.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((r,s)=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let a=r.extensions[Xe],n=a.byteOffset||0,i=a.byteLength||0,o=a.count,c=a.byteStride,l=new Uint8Array(o*c),u=e.json.buffers[a.buffer],f=u.uri?e.resources[u.uri]:e.resources[Dt],p=te.toView(f,n,i);this._decoder.decodeGltfBuffer(l,o,c,p,a.mode,a.filter),t.bufferViews[s]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(r=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let s=r.extensions[Xe],a=t.buffers[s.buffer],n=t.buffers[r.buffer],i=e.json.buffers[r.buffer];ny(i)&&this._decoderFallbackBufferMap.set(n,a)})}read(t){if(!this.isRequired())return this;for(let[e,r]of this._decoderFallbackBufferMap){for(let s of e.listParents())s instanceof Q&&s.swap(e,r);e.dispose()}return this}prewrite(t,e){return e===D.ACCESSOR?this._prewriteAccessors(t):e===D.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,r=this._encoder,s=this._encoderOptions,a=this.document.getGraph(),n=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(n),o=1,c=new Map,l=u=>{for(let f of a.listParents(u)){if(f.propertyType===D.ROOT)continue;let p=c.get(u);return p===void 0&&c.set(u,p=o++),p}return-1};this._encoderFallbackBuffer=n,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let u of this.document.getRoot().listAccessors()){if(Sd(u)==="weights"||u.getSparse())continue;let f=t.getAccessorUsage(u),p=t.accessorUsageGroupedByParent.has(f)?l(u):null,g=fy(u,f),b=s.method==="filter"?hy(u,this.document):{filter:"NONE"},d=cy(u,r,g,b),{array:m,byteStride:h}=d,y=u.getBuffer();if(!y)throw new Error(`${Xe}: Missing buffer for accessor.`);let w=this.document.getRoot().listBuffers().indexOf(y),v=[f,p,g,b.filter,h,w].join(":"),x=this._encoderBufferViews[v],T=this._encoderBufferViewData[v],S=this._encoderBufferViewAccessors[v];(!x||!T)&&(S=this._encoderBufferViewAccessors[v]=[],T=this._encoderBufferViewData[v]=[],x=this._encoderBufferViews[v]={buffer:i,target:Lt.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===Lt.BufferViewUsage.ARRAY_BUFFER?h:void 0,extensions:{[Xe]:{buffer:w,byteOffset:0,byteLength:0,mode:g,filter:b.filter!=="NONE"?b.filter:void 0,byteStride:h,count:0}}});let A=t.createAccessorDef(u);A.componentType=d.componentType,A.normalized=d.normalized,A.byteOffset=x.byteLength,A.min&&d.min&&(A.min=d.min),A.max&&d.max&&(A.max=d.max),t.accessorIndexMap.set(u,e.accessors.length),e.accessors.push(A),S.push(A),T.push(new Uint8Array(m.buffer,m.byteOffset,m.byteLength)),x.byteLength+=m.byteLength,x.extensions.EXT_meshopt_compression.count+=u.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let r in this._encoderBufferViews){let s=this._encoderBufferViews[r],a=this._encoderBufferViewData[r],n=this.document.getRoot().listBuffers()[s.extensions[Xe].buffer],i=t.otherBufferViews.get(n)||[],{count:o,byteStride:c,mode:l}=s.extensions[Xe],u=te.concat(a),f=e.encodeGltfBuffer(u,o,c,l),p=te.pad(f);s.extensions[Xe].byteLength=f.byteLength,a.length=0,a.push(p),i.push(p),t.otherBufferViews.set(n,i)}}write(t){let e=0;for(let n in this._encoderBufferViews){let i=this._encoderBufferViews[n],o=this._encoderBufferViewData[n][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[n];for(let g of l)g.bufferView=c;let u=t.jsonDoc.json.bufferViews[c],f=u.byteOffset||0;Object.assign(u,i),u.byteOffset=e;let p=u.extensions[Xe];p.byteOffset=f,e+=te.padNumber(i.byteLength)}let r=this._encoderFallbackBuffer,s=t.bufferIndexMap.get(r),a=t.jsonDoc.json.buffers[s];return a.byteLength=e,a.extensions={[Xe]:{fallback:!0}},r.dispose(),this}},py=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="StructuralMetadata",this.parentTypes=[D.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new Oe,propertyTextures:new Oe,propertyAttributes:new Oe})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},by=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Ae,enums:new Ae})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},gy=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Ae})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},my=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},yy=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new Oe})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},wy=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},vy=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ae})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},xy=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},ky=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ae})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},My=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new ye(this.graph,"textureInfo");return t.setMinFilter(ye.MagFilter.NEAREST),t.setMagFilter(ye.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Ey=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ae})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Sy=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Ty=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="NodeStructuralMetadata",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},Ay=class extends ae{static EXTENSION_NAME=ee;init(){this.extensionName=ee,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new Oe,propertyAttributes:new Oe})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},_y=class extends fe{extensionName=ee;static EXTENSION_NAME=ee;prewriteTypes=[D.BUFFER];prereadTypes=[D.SCENE];createStructuralMetadata(){return new py(this.document.getGraph())}createSchema(){return new by(this.document.getGraph())}createClass(){return new gy(this.document.getGraph())}createClassProperty(){return new my(this.document.getGraph())}createEnum(){return new yy(this.document.getGraph())}createEnumValue(){return new wy(this.document.getGraph())}createPropertyTable(){return new vy(this.document.getGraph())}createPropertyTableProperty(){return new xy(this.document.getGraph())}createPropertyTexture(){return new ky(this.document.getGraph())}createPropertyTextureProperty(){return new My(this.document.getGraph())}createPropertyAttribute(){return new Ey(this.document.getGraph())}createPropertyAttributeProperty(){return new Sy(this.document.getGraph())}createNodeStructuralMetadata(){return new Ty(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new Ay(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:r}=t.jsonDoc,s=r.extensions[ee],a=Iy(this,t,s);return e.setExtension(ee,a),(r.meshes||[]).forEach((n,i)=>{let o=t.meshes[i].listPrimitives();(n.primitives||[]).forEach((c,l)=>{let u=o[l];this._readPrimitive(a,u,c)})}),(r.nodes||[]).forEach((n,i)=>{this._readNode(t.nodes[i],n)}),this}_readPrimitive(t,e,r){if(!r.extensions||!r.extensions.EXT_structural_metadata)return;let s=this.createMeshPrimitiveStructuralMetadata(),a=r.extensions[ee],n=t.listPropertyTextures(),i=a.propertyTextures||[];for(let l of i){let u=n[l];s.addPropertyTexture(u)}let o=t.listPropertyAttributes(),c=a.propertyAttributes||[];for(let l of c){let u=o[l];s.addPropertyAttribute(u)}e.setExtension(ee,s)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let r=e.extensions[ee],s=this.createNodeStructuralMetadata().setClass(r.class).setProperties(r.properties);t.setExtension(ee,s)}write(t){let e=this.document.getRoot(),r=e.getExtension(ee);if(!r)return this;let s=t.jsonDoc.json,a=zy(t,r);s.extensions=s.extensions||{},s.extensions[ee]=a;let n=e.listMeshes(),i=s.meshes;if(i)for(let l of n){let u=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,p)=>{let g=u.primitives[p];this._writePrimitive(r,f,g)})}let o=e.listNodes(),c=s.nodes;if(c)for(let l of o){let u=t.nodeIndexMap.get(l);this._writeNode(l,c[u])}return this}_writePrimitive(t,e,r){let s=e.getExtension(ee);if(!s)return;let a=t.listPropertyTextures(),n=t.listPropertyAttributes(),i,o,c=s.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let p=a.indexOf(f);if(p>=0)i.push(p);else throw new Error(`${ee}: Invalid property texture in mesh primitive`)}}let l=s.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let p=n.indexOf(f);if(p>=0)o.push(p);else throw new Error(`${ee}: Invalid property attribute in mesh primitive`)}}let u={propertyTextures:i,propertyAttributes:o};r.extensions=r.extensions||{},r.extensions[ee]=u}_writeNode(t,e){let r=t.getExtension("EXT_structural_metadata");r&&(e.extensions=e.extensions||{},e.extensions[ee]={class:r.getClass(),properties:r.getProperties()})}prewrite(t,e){return e===D.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,r=e.getRoot().getExtension(ee);t.jsonDoc.json.bufferViews||=[];for(let s of r.listPropertyTables())for(let a of s.listPropertyValues()){let n=Zy(e,t);n.push(a.getValues());let i=a.getArrayOffsets();i&&n.push(i);let o=a.getStringOffsets();o&&n.push(o)}}};function Iy(t,e,r){let s=t.createStructuralMetadata();if(r.schema!==void 0){let o=Ry(t,r.schema);s.setSchema(o)}else if(r.schemaUri){let o=r.schemaUri;s.setSchemaUri(o)}let a=r.propertyTextures||[];for(let o of a){let c=Py(t,e,o);s.addPropertyTexture(c)}let n=r.propertyTables||[];for(let o of n){let c=jy(t,e,o);s.addPropertyTable(c)}let i=r.propertyAttributes||[];for(let o of i){let c=Dy(t,o);s.addPropertyAttribute(c)}return s}function Ry(t,e){let r=t.createSchema().setId(e.id);e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.version!==void 0&&r.setVersion(e.version);let s=e.classes||{};for(let n of Object.keys(s)){let i=s[n];r.setClass(n,Ny(t,i))}let a=e.enums||{};for(let n of Object.keys(a))r.setEnum(n,By(t,a[n]));return r}function Ny(t,e){let r=t.createClass();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description);let s=e.properties||{};for(let a of Object.keys(s)){let n=Cy(t,s[a]);r.setProperty(a,n)}return r}function Cy(t,e){let r=t.createClassProperty().setType(e.type);return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.componentType!==void 0&&r.setComponentType(e.componentType),e.enumType!==void 0&&r.setEnumType(e.enumType),e.array!==void 0&&r.setArray(e.array),e.count!==void 0&&r.setCount(e.count),e.normalized!==void 0&&r.setNormalized(e.normalized),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),e.required!==void 0&&r.setRequired(e.required),e.noData!==void 0&&r.setNoData(e.noData),e.default!==void 0&&r.setDefault(e.default),r}function By(t,e){let r=t.createEnum();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.valueType!==void 0&&r.setValueType(e.valueType);let s=e.values||{};for(let a of s)r.addEnumValue(Oy(t,a));return r}function Oy(t,e){let r=t.createEnumValue();return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.value!==void 0&&r.setValue(e.value),r}function Py(t,e,r){let s=t.createPropertyTexture();s.setClass(r.class),r.name!==void 0&&s.setName(r.name);let a=r.properties||{};for(let n of Object.keys(a)){let i=Fy(t,e,a[n]);s.setProperty(n,i)}return s}function Fy(t,e,r){let s=t.createPropertyTextureProperty(),a=e.jsonDoc.json.textures||[];r.channels&&s.setChannels(r.channels);let n=a[r.index].source;if(n!==void 0){let i=e.textures[n];s.setTexture(i);let o=s.getTextureInfo();o&&e.setTextureInfo(o,r)}return r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function jy(t,e,r){let s=t.createPropertyTable().setClass(r.class).setCount(r.count);r.name!==void 0&&s.setName(r.name);let a=r.properties||{};for(let n of Object.keys(a)){let i=Ly(t,e,a[n]);s.setProperty(n,i)}return s}function Ly(t,e,r){let s=t.createPropertyTableProperty(),a=Oi(e,r.values);if(s.setValues(a),r.arrayOffsets!==void 0){let n=Oi(e,r.arrayOffsets);s.setArrayOffsets(n)}if(r.stringOffsets!==void 0){let n=Oi(e,r.stringOffsets);s.setStringOffsets(n)}return r.arrayOffsetType!==void 0&&s.setArrayOffsetType(r.arrayOffsetType),r.stringOffsetType!==void 0&&s.setStringOffsetType(r.stringOffsetType),r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function Dy(t,e){let r=t.createPropertyAttribute();r.setClass(e.class),e.name!==void 0&&r.setName(e.name);let s=e.properties||{};for(let a of Object.keys(s)){let n=Uy(t,s[a]);r.setProperty(a,n)}return r}function Uy(t,e){let r=t.createPropertyAttributeProperty();return r.setAttribute(e.attribute),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),r}function zy(t,e){let r={},s=e.getSchema();s&&(r.schema=Gy(s));let a=e.getSchemaUri();a&&(r.schemaUri=a);let n=e.listPropertyTables();if(n.length>0){let c=[];for(let l of n){let u=Wy(t,l);c.push(u)}r.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let u=Jy(t,l);c.push(u)}r.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let u=$y(l);c.push(u)}r.propertyAttributes=c}return r}function Gy(t){let e={id:t.getId()},r=t.listClassKeys();if(r.length>0){e.classes={};for(let a of r){let n=Ky(t.getClass(a));e.classes[a]=n}}let s=t.listEnumKeys();if(s.length>0){e.enums={};for(let a of s){let n=Hy(t.getEnum(a));e.enums[a]=n}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function Ky(t){let e={},r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let a=t.getProperty(s);e.properties[s]=Vy(a)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function Vy(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function Hy(t){let e={values:t.listValues().map(qy)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function qy(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function Wy(t,e){let r={class:e.getClass(),count:e.getCount()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let a of s){let n=Xy(t,e.getProperty(a));r.properties[a]=n}}return r}function Xy(t,e){let r=e.getValues(),s={values:t.otherBufferViewsIndexMap.get(r)};if(e.getArrayOffsets()){let a=e.getArrayOffsets();s.arrayOffsets=t.otherBufferViewsIndexMap.get(a)}if(e.getStringOffsets()){let a=e.getStringOffsets();s.stringOffsets=t.otherBufferViewsIndexMap.get(a)}return e.getArrayOffsetType()!=null&&(s.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(s.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(s.offset=e.getOffset()),e.getScale()!=null&&(s.scale=e.getScale()),e.getMax()!=null&&(s.max=e.getMax()),e.getMin()!=null&&(s.min=e.getMin()),s}function $y(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let a=Yy(t.getProperty(s));e.properties[s]=a}}return e}function Yy(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function Jy(t,e){let r={class:e.getClass()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let a of s){let n=Qy(t,e.getProperty(a));r.properties[a]=n}}return r}function Qy(t,e){let r=e.getTexture(),s=e.getTextureInfo(),a=e.getChannels(),n=t.createTextureInfoDef(r,s);return ve.eq(a,[0])||(n.channels=a),e.getOffset()!=null&&(n.offset=e.getOffset()),e.getScale()!=null&&(n.scale=e.getScale()),e.getMax()!=null&&(n.max=e.getMax()),e.getMin()!=null&&(n.min=e.getMin()),n}function Oi(t,e){let r=t.jsonDoc,s=r.json.buffers||[],a=(r.json.bufferViews||[])[e],n=s[a.buffer],i=n.uri?r.resources[n.uri]:r.resources[Dt],o=a.byteOffset||0,c=a.byteLength;return i.slice(o,o+c)}function Zy(t,e){let r=t.getRoot().listBuffers()[0],s=e.otherBufferViews.get(r);return s||(s=[],e.otherBufferViews.set(r,s)),s}var e0=class{match(t){return t.length>=12&&te.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),r=dd(e,0);if(!r)return null;let s=r.end;for(;r=dd(e,s);)if(r.type==="meta")s=r.start+4;else if(r.type==="iprp"||r.type==="ipco")s=r.start;else{if(r.type==="ispe")return[e.getUint32(r.start+4),e.getUint32(r.start+8)];if(r.type==="mdat")break;s=r.end}return null}getChannels(t){return 4}},t0=class extends fe{extensionName=Aa;prereadTypes=[D.TEXTURE];static EXTENSION_NAME=Aa;static register(){pt.registerFormat("image/avif",new e0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Aa].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/avif"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(a=>{a.source===s&&(a.extensions=a.extensions||{},a.extensions[Aa]={source:a.source},delete a.source)})}}),this}};function dd(t,e){if(t.byteLength<4+e)return null;let r=t.getUint32(e);return t.byteLength<r+e||r<8?null:{type:te.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+r}}var r0=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=te.decodeText(t.slice(0,4)),r=te.decodeText(t.slice(8,12));if(e!=="RIFF"||r!=="WEBP")return null;let s=new DataView(t.buffer,t.byteOffset),a=12;for(;a<s.byteLength;){let n=te.decodeText(new Uint8Array([s.getUint8(a),s.getUint8(a+1),s.getUint8(a+2),s.getUint8(a+3)])),i=s.getUint32(a+4,!0);if(n==="VP8 ")return[s.getInt16(a+14,!0)&16383,s.getInt16(a+16,!0)&16383];if(n==="VP8L"){let o=s.getUint8(a+9),c=s.getUint8(a+10),l=s.getUint8(a+11),u=s.getUint8(a+12);return[1+((c&63)<<8|o),1+((u&15)<<10|l<<2|(c&192)>>6)]}a+=8+i+i%2}return null}getChannels(t){return 4}},s0=class extends fe{extensionName=Ta;prereadTypes=[D.TEXTURE];static EXTENSION_NAME=Ta;static register(){pt.registerFormat("image/webp",new r0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Ta].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/webp"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(a=>{a.source===s&&(a.extensions=a.extensions||{},a.extensions[Ta]={source:a.source},delete a.source)})}}),this}},ud=Xm,a0=class extends fe{extensionName=ud;static EXTENSION_NAME=ud;read(t){return this}write(t){return this}},fd=$m,n0=class extends fe{extensionName=fd;static EXTENSION_NAME=fd;read(t){return this}write(t){return this}},Re,Td,Ad;function i0(t,e){let r=new Re.DecoderBuffer;try{if(r.Init(e,e.length),t.GetEncodedGeometryType(r)!==Re.TRIANGULAR_MESH)throw new Error(`[${Se}] Unknown geometry type.`);let s=new Re.Mesh;if(!t.DecodeBufferToMesh(r,s).ok()||s.ptr===0)throw new Error(`[${Se}] Decoding failure.`);return s}finally{Re.destroy(r)}}function o0(t,e){let r=e.num_faces()*3,s,a;if(e.num_points()<=65534){let n=r*Uint16Array.BYTES_PER_ELEMENT;s=Re._malloc(n),t.GetTrianglesUInt16Array(e,n,s),a=new Uint16Array(Re.HEAPU16.buffer,s,r).slice()}else{let n=r*Uint32Array.BYTES_PER_ELEMENT;s=Re._malloc(n),t.GetTrianglesUInt32Array(e,n,s),a=new Uint32Array(Re.HEAPU32.buffer,s,r).slice()}return Re._free(s),a}function c0(t,e,r,s){let a=Ad[s.componentType],n=Td[s.componentType],i=r.num_components(),o=e.num_points()*i,c=o*n.BYTES_PER_ELEMENT,l=Re._malloc(c);t.GetAttributeDataArrayForAllPoints(e,r,a,c,l);let u=new n(Re.HEAPF32.buffer,l,o).slice();return Re._free(l),u}function l0(t){Re=t,Td={[Q.ComponentType.FLOAT]:Float32Array,[Q.ComponentType.UNSIGNED_INT]:Uint32Array,[Q.ComponentType.UNSIGNED_SHORT]:Uint16Array,[Q.ComponentType.UNSIGNED_BYTE]:Uint8Array,[Q.ComponentType.SHORT]:Int16Array,[Q.ComponentType.BYTE]:Int8Array},Ad={[Q.ComponentType.FLOAT]:Re.DT_FLOAT32,[Q.ComponentType.UNSIGNED_INT]:Re.DT_UINT32,[Q.ComponentType.UNSIGNED_SHORT]:Re.DT_UINT16,[Q.ComponentType.UNSIGNED_BYTE]:Re.DT_UINT8,[Q.ComponentType.SHORT]:Re.DT_INT16,[Q.ComponentType.BYTE]:Re.DT_INT8}}var rt,d0=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),_d={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},hd={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:_d,quantizationVolume:"mesh"};function u0(t){rt=t}function f0(t,e=hd){let r={...hd,...e};r.quantizationBits={..._d,...e.quantizationBits};let s=new rt.MeshBuilder,a=new rt.Mesh,n=new rt.ExpertEncoder(a),i={},o=new rt.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let d of t.listSemantics()){let m=t.getAttribute(d);if(m.getSparse()){l=!0;continue}let h=h0(d),y=p0(s,m.getComponentType(),a,rt[h],m.getCount(),m.getElementSize(),m.getArray());if(y===-1)throw new Error(`Error compressing "${d}" attribute.`);if(i[d]=y,r.quantizationVolume==="mesh"||d!=="POSITION")n.SetAttributeQuantization(y,r.quantizationBits[h]);else if(typeof r.quantizationVolume=="object"){let{quantizationVolume:w}=r,v=Math.max(w.max[0]-w.min[0],w.max[1]-w.min[1],w.max[2]-w.min[2]);n.SetAttributeExplicitQuantization(y,r.quantizationBits[h],m.getElementSize(),w.min,v)}else throw new Error("Invalid quantization volume state.")}let u=t.getIndices();if(!u)throw new Li("Primitive must have indices.");s.AddFacesToMesh(a,u.getCount()/3,u.getArray()),n.SetSpeedOptions(r.encodeSpeed,r.decodeSpeed),n.SetTrackEncodedProperties(!0),r.method===0||c||l?n.SetEncodingMethod(rt.MESH_SEQUENTIAL_ENCODING):n.SetEncodingMethod(rt.MESH_EDGEBREAKER_ENCODING);let f=n.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new Li("Error applying Draco compression.");let p=new Uint8Array(f);for(let d=0;d<f;++d)p[d]=o.GetValue(d);let g=n.GetNumberOfEncodedPoints(),b=n.GetNumberOfEncodedFaces()*3;return rt.destroy(o),rt.destroy(a),rt.destroy(s),rt.destroy(n),{numVertices:g,numIndices:b,data:p,attributeIDs:i}}function h0(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function p0(t,e,r,s,a,n,i){switch(e){case Q.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(r,s,a,n,i);case Q.ComponentType.BYTE:return t.AddInt8Attribute(r,s,a,n,i);case Q.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(r,s,a,n,i);case Q.ComponentType.SHORT:return t.AddInt16Attribute(r,s,a,n,i);case Q.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(r,s,a,n,i);case Q.ComponentType.FLOAT:return t.AddFloatAttribute(r,s,a,n,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var Li=class extends Error{},b0=class extends fe{extensionName=Se;prereadTypes=[D.PRIMITIVE];prewriteTypes=[D.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Se;static EncoderMethod=d0;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,l0(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,u0(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Se}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),r=t.jsonDoc,s=new Map;try{let a=r.json.meshes||[];for(let n of a)for(let i of n.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Se],[c,l]=s.get(o.bufferView)||[];if(!l||!c){let u=r.json.bufferViews[o.bufferView],f=r.json.buffers[u.buffer],p=f.uri?r.resources[f.uri]:r.resources[Dt],g=u.byteOffset||0,b=u.byteLength,d=te.toView(p,g,b);c=new this._decoderModule.Decoder,l=i0(c,d),s.set(o.bufferView,[c,l]),e.debug(`[${Se}] Decompressed ${d.byteLength} bytes.`)}for(let u in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[u]],p=c.GetAttributeByUniqueId(l,o.attributes[u]),g=c0(c,l,p,f);t.accessors[i.attributes[u]].setArray(g)}i.indices!==void 0&&t.accessors[i.indices].setArray(o0(c,l))}}finally{for(let[a,n]of Array.from(s.values()))this._decoderModule.destroy(a),this._decoderModule.destroy(n)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Se}] Please install extension dependency, "draco3d.encoder".`);let r=this.document.getLogger();r.debug(`[${Se}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let s=g0(this.document),a=new Map,n="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?r.warn(`[${Se}]: quantizationVolume=scene requires exactly 1 scene.`):n=Ul(this.document.getRoot().listScenes().pop()));for(let i of Array.from(s.keys())){let o=s.get(i);if(!o)throw new Error("Unexpected primitive.");if(a.has(o)){a.set(o,a.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,u;try{u=f0(i,{...this._encoderOptions,quantizationVolume:n})}catch(g){if(g instanceof Li){r.warn(`[${Se}]: ${g.message} Skipping primitive compression.`);continue}throw g}a.set(o,u);let f=t.createAccessorDef(c);f.count=u.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),u.numVertices>65534&&Q.getComponentSize(f.componentType)<=2?f.componentType=Q.ComponentType.UNSIGNED_INT:u.numVertices>254&&Q.getComponentSize(f.componentType)<=1&&(f.componentType=Q.ComponentType.UNSIGNED_SHORT);for(let g of i.listSemantics()){let b=i.getAttribute(g);if(u.attributeIDs[g]===void 0)continue;let d=t.createAccessorDef(b);d.count=u.numVertices,t.accessorIndexMap.set(b,l.length),l.push(d)}let p=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(p)||t.otherBufferViews.set(p,[]),t.otherBufferViews.get(p).push(u.data)}return r.debug(`[${Se}] Compressed ${s.size} primitives.`),t.extensionData[Se]={primitiveHashMap:s,primitiveEncodingMap:a},this}write(t){let e=t.extensionData[Se];for(let r of this.document.getRoot().listMeshes()){let s=t.jsonDoc.json.meshes[t.meshIndexMap.get(r)];for(let a=0;a<r.listPrimitives().length;a++){let n=r.listPrimitives()[a],i=s.primitives[a],o=e.primitiveHashMap.get(n);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Se]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let r=t.jsonDoc.json;r.extensionsUsed=(r.extensionsUsed||[]).filter(s=>s!==Se),r.extensionsRequired=(r.extensionsRequired||[]).filter(s=>s!==Se)}return this}};function g0(t){let e=t.getLogger(),r=new Set,s=new Set,a=0,n=0;for(let f of t.getRoot().listMeshes())for(let p of f.listPrimitives())p.getIndices()?p.getMode()!==cs.Mode.TRIANGLES?(s.add(p),n++):r.add(p):(s.add(p),a++);a>0&&e.warn(`[${Se}] Skipping Draco compression of ${a} non-indexed primitives.`),n>0&&e.warn(`[${Se}] Skipping Draco compression of ${n} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,u=new Map;for(let f of Array.from(r)){let p=pd(f,o);if(l.has(p)){u.set(f,p);continue}if(c.has(f.getIndices())){let g=f.getIndices(),b=g.clone();o.set(b,t.getRoot().listAccessors().length-1),f.swap(g,b)}for(let g of f.listAttributes())if(c.has(g)){let b=g.clone();o.set(b,t.getRoot().listAccessors().length-1),f.swap(g,b)}p=pd(f,o),l.add(p),u.set(f,p),c.set(f.getIndices(),p);for(let g of f.listAttributes())c.set(g,p)}for(let f of Array.from(c.keys())){let p=new Set(f.listParents().map(g=>g.propertyType));if(p.size!==2||!p.has(D.PRIMITIVE)||!p.has(D.ROOT))throw new Error(`[${Se}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(r)){let p=u.get(f),g=f.getIndices();if(c.get(g)!==p||f.listAttributes().some(b=>c.get(b)!==p))throw new Error(`[${Se}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(s)){let p=f.getIndices();if(c.has(p)||f.listAttributes().some(g=>c.has(g)))throw new Error(`[${Se}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return u}function pd(t,e){let r=[],s=t.getIndices();r.push(e.get(s));for(let a of t.listAttributes())r.push(e.get(a));return r.sort().join("|")}var bd=class Id extends ae{static EXTENSION_NAME=kt;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=kt,this.propertyType="Light",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:Id.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},m0=class extends fe{extensionName=kt;static EXTENSION_NAME=kt;createLight(t=""){return new bd(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let r=(e.json.extensions.KHR_lights_punctual.lights||[]).map(s=>{let a=this.createLight().setName(s.name||"").setType(s.type);return s.extras&&a.setExtras(s.extras),s.color!==void 0&&a.setColor(s.color),s.intensity!==void 0&&a.setIntensity(s.intensity),s.range!==void 0&&a.setRange(s.range),s.spot?.innerConeAngle!==void 0&&a.setInnerConeAngle(s.spot.innerConeAngle),s.spot?.outerConeAngle!==void 0&&a.setOuterConeAngle(s.spot.outerConeAngle),a});return e.json.nodes.forEach((s,a)=>{if(!s.extensions||!s.extensions.KHR_lights_punctual)return;let n=s.extensions[kt];t.nodes[a].setExtension(kt,r[n.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let r=[],s=new Map;for(let a of this.properties){let n=a,i=t.createPropertyDef(a);i.type=n.getType(),ve.eq(n.getColor(),[1,1,1])||(i.color=n.getColor()),n.getIntensity()!==1&&(i.intensity=n.getIntensity()),n.getRange()!=null&&(i.range=n.getRange()),n.getName()&&(i.name=n.getName()),n.getType()===bd.Type.SPOT&&(i.spot={innerConeAngle:n.getInnerConeAngle(),outerConeAngle:n.getOuterConeAngle()}),r.push(i),s.set(n,r.length-1)}return this.document.getRoot().listNodes().forEach(a=>{let n=a.getExtension(kt);if(n){let i=t.nodeIndexMap.get(a),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[kt]={light:s.get(n)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[kt]={lights:r},this}},{R:y0,G:w0,B:v0}=ct,x0=class extends ae{static EXTENSION_NAME=Gt;init(){this.extensionName=Gt,this.propertyType="Anisotropy",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new ye(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:y0|w0|v0})}},k0=class extends fe{static EXTENSION_NAME=Gt;extensionName=Gt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createAnisotropy(){return new x0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[n].setExtension(Gt,i);let o=a.extensions[Gt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[s[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Gt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Gt]=i,s.getAnisotropyStrength()>0&&(i.anisotropyStrength=s.getAnisotropyStrength()),s.getAnisotropyRotation()!==0&&(i.anisotropyRotation=s.getAnisotropyRotation()),s.getAnisotropyTexture()){let o=s.getAnisotropyTexture(),c=s.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:gd,G:md,B:M0}=ct,E0=class extends ae{static EXTENSION_NAME=Kt;init(){this.extensionName=Kt,this.propertyType="Clearcoat",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new ye(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new ye(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new ye(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:gd})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:md})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:gd|md|M0})}},S0=class extends fe{static EXTENSION_NAME=Kt;extensionName=Kt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createClearcoat(){return new E0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[n].setExtension(Kt,i);let o=a.extensions[Kt];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[s[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[s[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[s[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Kt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Kt]=i,i.clearcoatFactor=s.getClearcoatFactor(),i.clearcoatRoughnessFactor=s.getClearcoatRoughnessFactor(),s.getClearcoatTexture()){let o=s.getClearcoatTexture(),c=s.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatRoughnessTexture()){let o=s.getClearcoatRoughnessTexture(),c=s.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatNormalTexture()){let o=s.getClearcoatNormalTexture(),c=s.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),s.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=s.getClearcoatNormalScale())}}}),this}},{R:T0,G:A0,B:_0,A:I0}=ct,R0=class extends ae{static EXTENSION_NAME=Vt;init(){this.extensionName=Vt,this.propertyType="DiffuseTransmission",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new ye(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new ye(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:I0})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:T0|A0|_0})}},N0=class extends fe{extensionName=Vt;static EXTENSION_NAME=Vt;createDiffuseTransmission(){return new R0(this.document.getGraph())}read(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[n].setExtension(Vt,i);let o=a.extensions[Vt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listMaterials()){let s=r.getExtension(Vt);if(!s)continue;let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Vt]=i,i.diffuseTransmissionFactor=s.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=s.getDiffuseTransmissionColorFactor(),s.getDiffuseTransmissionTexture()){let o=s.getDiffuseTransmissionTexture(),c=s.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(s.getDiffuseTransmissionColorTexture()){let o=s.getDiffuseTransmissionColorTexture(),c=s.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},C0=class extends ae{static EXTENSION_NAME=Ht;init(){this.extensionName=Ht,this.propertyType="Dispersion",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},B0=class extends fe{static EXTENSION_NAME=Ht;extensionName=Ht;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createDispersion(){return new C0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let s=this.createDispersion();t.materials[r].setExtension(Ht,s);let a=e.extensions[Ht];a.extras&&s.setExtras(a.extras),a.dispersion!==void 0&&s.setDispersion(a.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Ht);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);n.extensions=n.extensions||{},n.extensions[Ht]=i,i.dispersion=s.getDispersion()}}),this}},O0=class extends ae{static EXTENSION_NAME=qt;init(){this.extensionName=qt,this.propertyType="EmissiveStrength",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},P0=class extends fe{static EXTENSION_NAME=qt;extensionName=qt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createEmissiveStrength(){return new O0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let s=this.createEmissiveStrength();t.materials[r].setExtension(qt,s);let a=e.extensions[qt];a.extras&&s.setExtras(a.extras),a.emissiveStrength!==void 0&&s.setEmissiveStrength(a.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(qt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);n.extensions=n.extensions||{},n.extensions[qt]=i,i.emissiveStrength=s.getEmissiveStrength()}}),this}},F0=class extends ae{static EXTENSION_NAME=Wt;init(){this.extensionName=Wt,this.propertyType="IOR",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},j0=class extends fe{static EXTENSION_NAME=Wt;extensionName=Wt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createIOR(){return new F0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let s=this.createIOR();t.materials[r].setExtension(Wt,s);let a=e.extensions[Wt];a.extras&&s.setExtras(a.extras),a.ior!==void 0&&s.setIOR(a.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Wt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);n.extensions=n.extensions||{},n.extensions[Wt]=i,i.ior=s.getIOR()}}),this}},{R:L0,G:D0}=ct,U0=class extends ae{static EXTENSION_NAME=Xt;init(){this.extensionName=Xt,this.propertyType="Iridescence",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new ye(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new ye(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:L0})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:D0})}},z0=class extends fe{static EXTENSION_NAME=Xt;extensionName=Xt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createIridescence(){return new U0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[n].setExtension(Xt,i);let o=a.extensions[Xt];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[s[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[s[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Xt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Xt]=i,s.getIridescenceFactor()>0&&(i.iridescenceFactor=s.getIridescenceFactor()),s.getIridescenceIOR()!==1.3&&(i.iridescenceIor=s.getIridescenceIOR()),s.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=s.getIridescenceThicknessMinimum()),s.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=s.getIridescenceThicknessMaximum()),s.getIridescenceTexture()){let o=s.getIridescenceTexture(),c=s.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(s.getIridescenceThicknessTexture()){let o=s.getIridescenceThicknessTexture(),c=s.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:yd,G:wd,B:vd,A:xd}=ct,G0=class extends ae{static EXTENSION_NAME=$t;init(){this.extensionName=$t,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new ye(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new ye(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:yd|wd|vd|xd,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:yd|wd|vd|xd})}},K0=class extends fe{static EXTENSION_NAME=$t;extensionName=$t;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createPBRSpecularGlossiness(){return new G0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[n].setExtension($t,i);let o=a.extensions[$t];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[s[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[s[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension($t);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[$t]=i,i.diffuseFactor=s.getDiffuseFactor(),i.specularFactor=s.getSpecularFactor(),i.glossinessFactor=s.getGlossinessFactor(),s.getDiffuseTexture()){let o=s.getDiffuseTexture(),c=s.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularGlossinessTexture()){let o=s.getSpecularGlossinessTexture(),c=s.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:V0,G:H0,B:q0,A:W0}=ct,X0=class extends ae{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="Sheen",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new ye(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new ye(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:V0|H0|q0,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:W0})}},$0=class extends fe{static EXTENSION_NAME=Yt;extensionName=Yt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createSheen(){return new X0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[n].setExtension(Yt,i);let o=a.extensions[Yt];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[s[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[s[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Yt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Yt]=i,i.sheenColorFactor=s.getSheenColorFactor(),i.sheenRoughnessFactor=s.getSheenRoughnessFactor(),s.getSheenColorTexture()){let o=s.getSheenColorTexture(),c=s.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(s.getSheenRoughnessTexture()){let o=s.getSheenRoughnessTexture(),c=s.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Y0,G:J0,B:Q0,A:Z0}=ct,ew=class extends ae{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="Specular",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new ye(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new ye(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Z0})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:Y0|J0|Q0,isColor:!0})}},tw=class extends fe{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createSpecular(){return new ew(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[n].setExtension(Jt,i);let o=a.extensions[Jt];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[s[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[s[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Jt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Jt]=i,s.getSpecularFactor()!==1&&(i.specularFactor=s.getSpecularFactor()),ve.eq(s.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=s.getSpecularColorFactor()),s.getSpecularTexture()){let o=s.getSpecularTexture(),c=s.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularColorTexture()){let o=s.getSpecularColorTexture(),c=s.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:rw}=ct,sw=class extends ae{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="Transmission",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new ye(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:rw})}},aw=class extends fe{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createTransmission(){return new sw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[n].setExtension(Qt,i);let o=a.extensions[Qt];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[s[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Qt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Qt]=i,i.transmissionFactor=s.getTransmissionFactor(),s.getTransmissionTexture()){let o=s.getTransmissionTexture(),c=s.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},nw=class extends ae{static EXTENSION_NAME=Rr;init(){this.extensionName=Rr,this.propertyType="Unlit",this.parentTypes=[D.MATERIAL]}},iw=class extends fe{static EXTENSION_NAME=Rr;extensionName=Rr;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createUnlit(){return new nw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[r].setExtension(Rr,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{if(r.getExtension("KHR_materials_unlit")){let s=t.materialIndexMap.get(r),a=e.json.materials[s];a.extensions=a.extensions||{},a.extensions[Rr]={}}}),this}},ow=class extends ae{static EXTENSION_NAME=Qe;init(){this.extensionName=Qe,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new pe})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},cw=class extends ae{static EXTENSION_NAME=Qe;init(){this.extensionName=Qe,this.propertyType="MappingList",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new pe})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},kd=class extends ae{static EXTENSION_NAME=Qe;init(){this.extensionName=Qe,this.propertyType="Variant",this.parentTypes=["MappingList"]}},lw=class extends fe{extensionName=Qe;static EXTENSION_NAME=Qe;createMappingList(){return new cw(this.document.getGraph())}createVariant(t=""){return new kd(this.document.getGraph(),t)}createMapping(){return new ow(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof kd)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let r=(e.json.extensions.KHR_materials_variants.variants||[]).map(s=>this.createVariant().setName(s.name||""));return(e.json.meshes||[]).forEach((s,a)=>{let n=t.meshes[a];(s.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[Qe];for(let u of l.mappings){let f=this.createMapping();u.material!==void 0&&f.setMaterial(t.materials[u.material]);for(let p of u.variants||[])f.addVariant(r[p]);c.addMapping(f)}n.listPrimitives()[o].setExtension(Qe,c)})}),this}write(t){let e=t.jsonDoc,r=this.listVariants();if(!r.length)return this;let s=[],a=new Map;for(let n of r)a.set(n,s.length),s.push(t.createPropertyDef(n));for(let n of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(n);n.listPrimitives().forEach((o,c)=>{let l=o.getExtension(Qe);if(!l)return;let u=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(p=>{let g=t.createPropertyDef(p),b=p.getMaterial();return b&&(g.material=t.materialIndexMap.get(b)),g.variants=p.listVariants().map(d=>a.get(d)),g});u.extensions=u.extensions||{},u.extensions[Qe]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[Qe]={variants:s},this}},{G:dw}=ct,uw=class extends ae{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="Volume",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new ye(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:dw})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},fw=class extends fe{static EXTENSION_NAME=Zt;extensionName=Zt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createVolume(){return new uw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[n].setExtension(Zt,i);let o=a.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[s[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Zt);if(s){let a=t.materialIndexMap.get(r),n=e.json.materials[a],i=t.createPropertyDef(s);if(n.extensions=n.extensions||{},n.extensions[Zt]=i,s.getThicknessFactor()>0&&(i.thicknessFactor=s.getThicknessFactor()),Number.isFinite(s.getAttenuationDistance())&&(i.attenuationDistance=s.getAttenuationDistance()),ve.eq(s.getAttenuationColor(),[1,1,1])||(i.attenuationColor=s.getAttenuationColor()),s.getThicknessTexture()){let o=s.getThicknessTexture(),c=s.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},hw=class extends fe{extensionName=nd;static EXTENSION_NAME=nd;read(t){return this}write(t){return this}},zi=class extends fe{extensionName=id;static EXTENSION_NAME=id;read(t){return this}write(t){return this}},pw=class extends ae{static EXTENSION_NAME=er;init(){this.extensionName=er,this.propertyType="Visibility",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},bw=class extends fe{static EXTENSION_NAME=er;extensionName=er;createVisibility(){return new pw(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let s=this.createVisibility();t.nodes[r].setExtension(er,s);let a=e.extensions[er];a.visible!==void 0&&s.setVisible(a.visible)}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listNodes()){let s=r.getExtension(er);if(!s)continue;let a=t.nodeIndexMap.get(r),n=e.json.nodes[a];n.extensions=n.extensions||{},n.extensions[er]={visible:s.getVisible()}}return this}};function gw(t){return t.vkFormat>0&&t.vkFormat<=123}function Md(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var mw=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Sa(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Sa(t),r=e.dataFormatDescriptor[0];if(gw(e))return r.samples.length;if(Md(e))switch(r.colorModel){case 163:return r.samples.length===2&&(r.samples[1].channelType&15)===15?4:3;case 166:return(r.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${r.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Sa(t),r=0;if(Md(e)){let s=this.getChannels(t)>3;for(let a=0;a<e.levels.length;a++){let n=e.levels[a];if(n.uncompressedByteLength)r+=n.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,a))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,a))),c=s?16:8;r+=i/4*(o/4)*c}}}else for(let s of e.levels)e.supercompressionScheme===0?r+=s.levelData.byteLength:r+=s.uncompressedByteLength;return r}},yw=class extends fe{static EXTENSION_NAME=_a;extensionName=_a;prereadTypes=[D.TEXTURE];static register(){pt.registerFormat("image/ktx2",new mw)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[_a].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/ktx2"){let s=t.imageIndexMap.get(r);e.json.textures.forEach(a=>{a.source===s&&(a.extensions=a.extensions||{},a.extensions[_a]={source:a.source},delete a.source)})}}),this}},ww=class extends ae{static EXTENSION_NAME=tr;init(){this.extensionName=tr,this.propertyType="Transform",this.parentTypes=[D.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},vw=class extends fe{extensionName=tr;static EXTENSION_NAME=tr;createTransform(){return new ww(this.document.getGraph())}read(t){for(let[e,r]of Array.from(t.textureInfos.entries())){if(!r.extensions||!r.extensions.KHR_texture_transform)continue;let s=this.createTransform(),a=r.extensions[tr];a.offset!==void 0&&s.setOffset(a.offset),a.rotation!==void 0&&s.setRotation(a.rotation),a.scale!==void 0&&s.setScale(a.scale),a.texCoord!==void 0&&s.setTexCoord(a.texCoord),e.setExtension(tr,s)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[r,s]of e){let a=r.getExtension(tr);if(!a)continue;s.extensions=s.extensions||{};let n={},i=ve.eq;i(a.getOffset(),[0,0])||(n.offset=a.getOffset()),a.getRotation()!==0&&(n.rotation=a.getRotation()),i(a.getScale(),[1,1])||(n.scale=a.getScale()),a.getTexCoord()!=null&&(n.texCoord=a.getTexCoord()),s.extensions[tr]=n}return this}},xw=[D.ROOT,D.SCENE,D.NODE,D.MESH,D.MATERIAL,D.TEXTURE,D.ANIMATION],kw=class extends ae{static EXTENSION_NAME=lt;init(){this.extensionName=lt,this.propertyType="Packet",this.parentTypes=xw}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let r={...this.get("properties")};return e?r[t]=e:delete r[t],this.set("properties",r)}toJSONLD(){return{"@context":Pi(this.get("context")),...Pi(this.get("properties"))}}fromJSONLD(t){t=Pi(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${lt}: Missing context for term, "${t}".`)}};function Pi(t){return JSON.parse(JSON.stringify(t))}var Mw=class extends fe{extensionName=lt;static EXTENSION_NAME=lt;createPacket(){return new kw(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[lt];if(!e||!e.packets)return this;let r=t.jsonDoc.json,s=this.document.getRoot(),a=e.packets.map(o=>this.createPacket().fromJSONLD(o)),n=[[r.asset],r.scenes,r.nodes,r.meshes,r.materials,r.images,r.animations],i=[[s],s.listScenes(),s.listNodes(),s.listMeshes(),s.listMaterials(),s.listTextures(),s.listAnimations()];for(let o=0;o<n.length;o++){let c=n[o]||[];for(let l=0;l<c.length;l++){let u=c[l];if(u.extensions&&u.extensions.KHR_xmp_json_ld){let f=u.extensions[lt];i[o][l].setExtension(lt,a[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,r=[];for(let s of this.properties){r.push(s.toJSONLD());for(let a of s.listParents()){let n;switch(a.propertyType){case D.ROOT:n=e.asset;break;case D.SCENE:n=e.scenes[t.sceneIndexMap.get(a)];break;case D.NODE:n=e.nodes[t.nodeIndexMap.get(a)];break;case D.MESH:n=e.meshes[t.meshIndexMap.get(a)];break;case D.MATERIAL:n=e.materials[t.materialIndexMap.get(a)];break;case D.TEXTURE:n=e.images[t.imageIndexMap.get(a)];break;case D.ANIMATION:n=e.animations[t.animationIndexMap.get(a)];break;default:n=null,this.document.getLogger().warn(`[${lt}]: Unsupported parent property, "${a.propertyType}"`);break}n&&(n.extensions=n.extensions||{},n.extensions[lt]={packet:r.length-1})}}return r.length>0&&(e.extensions=e.extensions||{},e.extensions[lt]={packets:r}),this}},Ew=[a0,n0,b0,m0,k0,S0,N0,B0,P0,j0,z0,K0,tw,$0,aw,iw,lw,fw,hw,zi,bw,yw,vw,Mw],WS=[sy,Di,Ui,_y,t0,s0,...Ew];var fT=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(a(t),{}).then(function(g){r=g.instance,r.exports.__wasm_call_ctors(),r.exports.meshopt_encodeVertexVersion(0),r.exports.meshopt_encodeIndexVersion(1)});function a(g){for(var b=new Uint8Array(g.length),d=0;d<g.length;++d){var m=g.charCodeAt(d);b[d]=m>96?m-97:m>64?m-39:m+4}for(var h=0,d=0;d<g.length;++d)b[h++]=b[d]<60?e[b[d]]:(b[d]-60)*64+b[++d];return b.buffer.slice(0,h)}function n(g){if(!g)throw new Error("Assertion failed")}function i(g){return new Uint8Array(g.buffer,g.byteOffset,g.byteLength)}function o(g,b,d,m){var h=r.exports.sbrk,y=h(b.length*4),w=h(d*4),v=new Uint8Array(r.exports.memory.buffer),x=i(b);v.set(x,y),m&&m(y,y,b.length,d);var T=g(w,y,b.length,d);v=new Uint8Array(r.exports.memory.buffer);var S=new Uint32Array(d);new Uint8Array(S.buffer).set(v.subarray(w,w+d*4)),x.set(v.subarray(y,y+b.length*4)),h(y-h(0));for(var A=0;A<b.length;++A)b[A]=S[b[A]];return[S,T]}function c(g,b,d,m){var h=r.exports.sbrk,y=h(d*4),w=h(d*m),v=new Uint8Array(r.exports.memory.buffer);v.set(i(b),w),g(y,w,d,m),v=new Uint8Array(r.exports.memory.buffer);var x=new Uint32Array(d);return new Uint8Array(x.buffer).set(v.subarray(y,y+d*4)),h(y-h(0)),x}function l(g,b,d,m,h){var y=r.exports.sbrk,w=y(b),v=y(m*h),x=new Uint8Array(r.exports.memory.buffer);x.set(i(d),v);var T=g(w,b,v,m,h),S=new Uint8Array(T);return S.set(x.subarray(w,w+T)),y(w-y(0)),S}function u(g){for(var b=0,d=0;d<g.length;++d){var m=g[d];b=b<m?m:b}return b}function f(g,b){if(n(b==2||b==4),b==4)return new Uint32Array(g.buffer,g.byteOffset,g.byteLength/4);var d=new Uint16Array(g.buffer,g.byteOffset,g.byteLength/2);return new Uint32Array(d)}function p(g,b,d,m,h,y,w){var v=r.exports.sbrk,x=v(d*m),T=v(d*y),S=new Uint8Array(r.exports.memory.buffer);S.set(i(b),T),g(x,d,m,h,T,w);var A=new Uint8Array(d*m);return A.set(S.subarray(x,x+d*m)),v(x-v(0)),A}return{ready:s,supported:!0,reorderMesh:function(g,b,d){var m=b?d?r.exports.meshopt_optimizeVertexCacheStrip:r.exports.meshopt_optimizeVertexCache:void 0;return o(r.exports.meshopt_optimizeVertexFetchRemap,g,u(g)+1,m)},reorderPoints:function(g,b){return n(g instanceof Float32Array),n(g.length%b==0),n(b>=3),c(r.exports.meshopt_spatialSortRemap,g,g.length/b,b*4)},encodeVertexBuffer:function(g,b,d){n(d>0&&d<=256),n(d%4==0);var m=r.exports.meshopt_encodeVertexBufferBound(b,d);return l(r.exports.meshopt_encodeVertexBuffer,m,g,b,d)},encodeIndexBuffer:function(g,b,d){n(d==2||d==4),n(b%3==0);var m=f(g,d),h=r.exports.meshopt_encodeIndexBufferBound(b,u(m)+1);return l(r.exports.meshopt_encodeIndexBuffer,h,m,b,4)},encodeIndexSequence:function(g,b,d){n(d==2||d==4);var m=f(g,d),h=r.exports.meshopt_encodeIndexSequenceBound(b,u(m)+1);return l(r.exports.meshopt_encodeIndexSequence,h,m,b,4)},encodeGltfBuffer:function(g,b,d,m){var h={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return n(h[m]),h[m](g,b,d)},encodeFilterOct:function(g,b,d,m){return n(d==4||d==8),n(m>=1&&m<=16),p(r.exports.meshopt_encodeFilterOct,g,b,d,m,16)},encodeFilterQuat:function(g,b,d,m){return n(d==8),n(m>=4&&m<=16),p(r.exports.meshopt_encodeFilterQuat,g,b,d,m,16)},encodeFilterExp:function(g,b,d,m,h){n(d>0&&d%4==0),n(m>=1&&m<=24);var y={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return p(r.exports.meshopt_encodeFilterExp,g,b,d,m,d,h?y[h]:1)}}})();var Ia=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",r=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),s=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var a=WebAssembly.validate(r)?o(e):o(t),n,i=WebAssembly.instantiate(a,{}).then(function(h){n=h.instance,n.exports.__wasm_call_ctors()});function o(h){for(var y=new Uint8Array(h.length),w=0;w<h.length;++w){var v=h.charCodeAt(w);y[w]=v>96?v-97:v>64?v-39:v+4}for(var x=0,w=0;w<h.length;++w)y[x++]=y[w]<60?s[y[w]]:(y[w]-60)*64+y[++w];return y.buffer.slice(0,x)}function c(h,y,w,v,x,T,S){var A=h.exports.sbrk,N=v+3&-4,_=A(N*x),I=A(T.length),B=new Uint8Array(h.exports.memory.buffer);B.set(T,I);var R=y(_,v,x,I,T.length);if(R==0&&S&&S(_,N,x),w.set(B.subarray(_,_+v*x)),A(_-A(0)),R!=0)throw new Error("Malformed buffer data: "+R)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},u={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],p=0;function g(h){var y={object:new Worker(h),pending:0,requests:{}};return y.object.onmessage=function(w){var v=w.data;y.pending-=v.count,y.requests[v.id][v.action](v.value),delete y.requests[v.id]},y}function b(h){for(var y="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(a)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+m.name+";"+c.toString()+m.toString(),w=new Blob([y],{type:"text/javascript"}),v=URL.createObjectURL(w),x=f.length;x<h;++x)f[x]=g(v);for(var x=h;x<f.length;++x)f[x].object.postMessage({});f.length=h,URL.revokeObjectURL(v)}function d(h,y,w,v,x){for(var T=f[0],S=1;S<f.length;++S)f[S].pending<T.pending&&(T=f[S]);return new Promise(function(A,N){var _=new Uint8Array(w),I=++p;T.pending+=h,T.requests[I]={resolve:A,reject:N},T.object.postMessage({id:I,count:h,size:y,source:_,mode:v,filter:x},[_.buffer])})}function m(h){var y=h.data;if(!y.id)return self.close();self.ready.then(function(w){try{var v=new Uint8Array(y.count*y.size);c(w,w.exports[y.mode],v,y.count,y.size,y.source,w.exports[y.filter]),self.postMessage({id:y.id,count:y.count,action:"resolve",value:v},[v.buffer])}catch(x){self.postMessage({id:y.id,count:y.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(h){b(h)},decodeVertexBuffer:function(h,y,w,v,x){c(n,n.exports.meshopt_decodeVertexBuffer,h,y,w,v,n.exports[l[x]])},decodeIndexBuffer:function(h,y,w,v){c(n,n.exports.meshopt_decodeIndexBuffer,h,y,w,v)},decodeIndexSequence:function(h,y,w,v){c(n,n.exports.meshopt_decodeIndexSequence,h,y,w,v)},decodeGltfBuffer:function(h,y,w,v,x,T){c(n,n.exports[u[x]],h,y,w,v,n.exports[l[T]])},decodeGltfBufferAsync:function(h,y,w,v,x){return f.length>0?d(h,y,w,u[v],l[x]):i.then(function(){var T=new Uint8Array(h*y);return c(n,n.exports[u[v]],T,h,y,w,n.exports[l[x]]),T})}}})();var bT=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(a(t),{}).then(function(b){r=b.instance,r.exports.__wasm_call_ctors()});function a(b){for(var d=new Uint8Array(b.length),m=0;m<b.length;++m){var h=b.charCodeAt(m);d[m]=h>96?h-97:h>64?h-39:h+4}for(var y=0,m=0;m<b.length;++m)d[y++]=d[m]<60?e[d[m]]:(d[m]-60)*64+d[++m];return d.buffer.slice(0,y)}function n(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}function o(b,d,m){var h=r.exports.sbrk,y=h(d.length*4),w=h(m*4),v=new Uint8Array(r.exports.memory.buffer),x=i(d);v.set(x,y);var T=b(w,y,d.length,m);v=new Uint8Array(r.exports.memory.buffer);var S=new Uint32Array(m);new Uint8Array(S.buffer).set(v.subarray(w,w+m*4)),x.set(v.subarray(y,y+d.length*4)),h(y-h(0));for(var A=0;A<d.length;++A)d[A]=S[d[A]];return[S,T]}function c(b){for(var d=0,m=0;m<b.length;++m){var h=b[m];d=d<h?h:d}return d}function l(b,d,m,h,y,w,v,x,T){var S=r.exports.sbrk,A=S(4),N=S(m*4),_=S(y*w),I=S(m*4),B=new Uint8Array(r.exports.memory.buffer);B.set(i(h),_),B.set(i(d),I);var R=b(N,I,m,_,y,w,v,x,T,A);B=new Uint8Array(r.exports.memory.buffer);var P=new Uint32Array(R);i(P).set(B.subarray(N,N+R*4));var O=new Float32Array(1);return i(O).set(B.subarray(A,A+4)),S(A-S(0)),[P,O[0]]}function u(b,d,m,h,y,w,v,x,T,S,A,N,_){var I=r.exports.sbrk,B=I(4),R=I(m*4),P=I(y*w),O=I(y*x),F=I(T.length*4),G=I(m*4),J=S?I(y):0,W=new Uint8Array(r.exports.memory.buffer);W.set(i(h),P),W.set(i(v),O),W.set(i(T),F),W.set(i(d),G),S&&W.set(i(S),J);var Z=b(R,G,m,P,y,w,O,x,F,T.length,J,A,N,_,B);W=new Uint8Array(r.exports.memory.buffer);var se=new Uint32Array(Z);i(se).set(W.subarray(R,R+Z*4));var $=new Float32Array(1);return i($).set(W.subarray(B,B+4)),I(B-I(0)),[se,$[0]]}function f(b,d,m,h){var y=r.exports.sbrk,w=y(m*h),v=new Uint8Array(r.exports.memory.buffer);v.set(i(d),w);var x=b(w,m,h);return y(w-y(0)),x}function p(b,d,m,h,y,w,v,x){var T=r.exports.sbrk,S=T(x*4),A=T(m*h),N=T(m*w),_=new Uint8Array(r.exports.memory.buffer);_.set(i(d),A),y&&_.set(i(y),N);var I=b(S,A,m,h,N,w,v,x);_=new Uint8Array(r.exports.memory.buffer);var B=new Uint32Array(I);return i(B).set(_.subarray(S,S+I*4)),T(S-T(0)),B}var g={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:s,supported:!0,compactMesh:function(b){n(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),n(b.length%3==0);var d=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return o(r.exports.meshopt_optimizeVertexFetchRemap,d,c(b)+1)},simplify:function(b,d,m,h,y,w){n(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),n(b.length%3==0),n(d instanceof Float32Array),n(d.length%m==0),n(m>=3),n(h>=0&&h<=b.length),n(h%3==0),n(y>=0);for(var v=0,x=0;x<(w?w.length:0);++x)n(w[x]in g),v|=g[w[x]];var T=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),S=l(r.exports.meshopt_simplify,T,b.length,d,d.length/m,m*4,h,y,v);return S[0]=b instanceof Uint32Array?S[0]:new b.constructor(S[0]),S},simplifyWithAttributes:function(b,d,m,h,y,w,v,x,T,S){n(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),n(b.length%3==0),n(d instanceof Float32Array),n(d.length%m==0),n(m>=3),n(h instanceof Float32Array),n(h.length%y==0),n(y>=0),n(v==null||v instanceof Uint8Array),n(v==null||v.length==d.length/m),n(x>=0&&x<=b.length),n(x%3==0),n(T>=0),n(Array.isArray(w)),n(y>=w.length),n(w.length<=32);for(var A=0;A<w.length;++A)n(w[A]>=0);for(var N=0,A=0;A<(S?S.length:0);++A)n(S[A]in g),N|=g[S[A]];var _=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),I=u(r.exports.meshopt_simplifyWithAttributes,_,b.length,d,d.length/m,m*4,h,y*4,new Float32Array(w),v?new Uint8Array(v):null,x,T,N);return I[0]=b instanceof Uint32Array?I[0]:new b.constructor(I[0]),I},getScale:function(b,d){return n(b instanceof Float32Array),n(b.length%d==0),n(d>=3),f(r.exports.meshopt_simplifyScale,b,b.length/d,d*4)},simplifyPoints:function(b,d,m,h,y,w){return n(b instanceof Float32Array),n(b.length%d==0),n(d>=3),n(m>=0&&m<=b.length/d),h?(n(h instanceof Float32Array),n(h.length%y==0),n(y>=3),n(b.length/d==h.length/y),p(r.exports.meshopt_simplifyPoints,b,b.length/d,d*4,h,y*4,w,m)):p(r.exports.meshopt_simplifyPoints,b,b.length/d,d*4,void 0,0,0,m)}}})();var mT=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(a(t),{}).then(function(b){r=b.instance,r.exports.__wasm_call_ctors()});function a(b){for(var d=new Uint8Array(b.length),m=0;m<b.length;++m){var h=b.charCodeAt(m);d[m]=h>96?h-97:h>64?h-39:h+4}for(var y=0,m=0;m<b.length;++m)d[y++]=d[m]<60?e[d[m]]:(d[m]-60)*64+d[++m];return d.buffer.slice(0,y)}function n(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}var o=48,c=16;function l(b,d){var m=b.meshlets[d*4+0],h=b.meshlets[d*4+1],y=b.meshlets[d*4+2],w=b.meshlets[d*4+3];return{vertices:b.vertices.subarray(m,m+y),triangles:b.triangles.subarray(h,h+w*3)}}function u(b,d,m,h,y,w,v){var x=r.exports.sbrk,T=r.exports.meshopt_buildMeshletsBound(b.length,y,w),S=x(T*c),A=x(T*y*4),N=x(T*w*3),_=x(b.byteLength),I=x(d.byteLength),B=new Uint8Array(r.exports.memory.buffer);B.set(i(b),_),B.set(i(d),I);var R=r.exports.meshopt_buildMeshlets(S,A,N,_,b.length,I,m,h,y,w,v);B=new Uint8Array(r.exports.memory.buffer);for(var P=B.subarray(S,S+R*c),O=new Uint32Array(P.buffer,P.byteOffset,P.byteLength/4).slice(),F=0;F<R;++F){var G=O[F*4+0],J=O[F*4+1],m=O[F*4+2],W=O[F*4+3];r.exports.meshopt_optimizeMeshlet(A+G*4,N+J,W,m)}var Z=O[(R-1)*4+0],se=O[(R-1)*4+1],$=O[(R-1)*4+2],q=O[(R-1)*4+3],ie=Z+$,Ee=se+(q*3+3&-4),Me={meshlets:O,vertices:new Uint32Array(B.buffer,A,ie).slice(),triangles:new Uint8Array(B.buffer,N,Ee*3).slice(),meshletCount:R};return x(S-x(0)),Me}function f(b){var d=new Float32Array(r.exports.memory.buffer,b,o/4);return{centerX:d[0],centerY:d[1],centerZ:d[2],radius:d[3],coneApexX:d[4],coneApexY:d[5],coneApexZ:d[6],coneAxisX:d[7],coneAxisY:d[8],coneAxisZ:d[9],coneCutoff:d[10]}}function p(b,d,m,h){var y=r.exports.sbrk,w=[],v=y(d.byteLength),x=y(b.vertices.byteLength),T=y(b.triangles.byteLength),S=y(o),A=new Uint8Array(r.exports.memory.buffer);A.set(i(d),v),A.set(i(b.vertices),x),A.set(i(b.triangles),T);for(var N=0;N<b.meshletCount;++N){var _=b.meshlets[N*4+0],I=b.meshlets[N*4+0+1],B=b.meshlets[N*4+0+3];r.exports.meshopt_computeMeshletBounds(S,x+_*4,T+I,B,v,m,h),w.push(f(S))}return y(v-y(0)),w}function g(b,d,m,h){var y=r.exports.sbrk,w=y(o),v=y(b.byteLength),x=y(d.byteLength),T=new Uint8Array(r.exports.memory.buffer);T.set(i(b),v),T.set(i(d),x),r.exports.meshopt_computeClusterBounds(w,v,b.length,x,m,h);var S=f(w);return y(w-y(0)),S}return{ready:s,supported:!0,buildMeshlets:function(b,d,m,h,y,w){n(b.length%3==0),n(d instanceof Float32Array),n(d.length%m==0),n(m>=3),n(h<=256||h>0),n(y<=512),n(y%4==0),w=w||0;var v=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return u(v,d,d.length/m,m*4,h,y,w)},computeClusterBounds:function(b,d,m){n(b.length%3==0),n(b.length/3<=512),n(d instanceof Float32Array),n(d.length%m==0),n(m>=3);var h=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return g(h,d,d.length/m,m*4)},computeMeshletBounds:function(b,d,m){return n(b.meshletCount!=0),n(d instanceof Float32Array),n(d.length%m==0),n(m>=3),p(b,d,d.length/m,m*4)},extractMeshlet:function(b,d){return n(d>=0&&d<b.meshletCount),l(b,d)}}})();var Cd=new sd().registerExtensions([Di,Ui,zi]).registerDependencies({"meshopt.decoder":Ia});async function Bd(t,e={}){await Ia.ready;let r;if(e.fetchBytes)r=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);r=new Uint8Array(await c.arrayBuffer())}let s=await Cd.readBinary(r),a=[],n=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let u=n.has(c.getName());u&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=u?c.getName():l,p=c.getMesh();if(p){let g=c.getWorldMatrix();for(let b of p.listPrimitives()){let d=b.getAttribute("POSITION"),m=b.getAttribute("NORMAL"),h=b.getAttribute("_FEATURE_ID_0"),y=b.getAttribute("_FEATURE_ID_1"),w=b.getIndices()?.getArray();if(!d||!w)continue;let v=d.getCount(),x=new Float32Array(v*3),T=new Float32Array(v*3),S=new Uint32Array(v),A=new Uint32Array(v),N=[1/0,1/0,1/0,-1/0,-1/0,-1/0],_=[],I=n.get(f)?.featureId||e.defaultFeatureId||0;for(let R=0;R<v;R+=1)d.getElement(R,_),Sw(x,R*3,_,g),N[0]=Math.min(N[0],x[R*3]),N[1]=Math.min(N[1],x[R*3+1]),N[2]=Math.min(N[2],x[R*3+2]),N[3]=Math.max(N[3],x[R*3]),N[4]=Math.max(N[4],x[R*3+1]),N[5]=Math.max(N[5],x[R*3+2]),m?(m.getElement(R,_),Tw(T,R*3,_,g)):T.set([0,0,1],R*3),S[R]=Number(h?.getScalar(R)||0),A[R]=Number(y?y.getScalar(R)||0:I);let B=b.getMaterial();a.push({position:x,normal:T,netId:S,objectFeatureId:A,indices:w,designator:f,nodeName:c.getName(),meshName:p.getName(),bounds:N,material:B?{name:B.getName(),baseColor:B.getBaseColorFactor(),metallic:B.getMetallicFactor(),roughness:B.getRoughnessFactor(),emissive:B.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let g of c.listChildren())o(g,f)}for(let c of s.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:r.byteLength,primitives:a,componentNodeCounts:i}}function Sw(t,e,r,s){let a=s[0]*r[0]+s[4]*r[1]+s[8]*r[2]+s[12],n=s[1]*r[0]+s[5]*r[1]+s[9]*r[2]+s[13],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2]+s[14];t[e]=a,t[e+1]=-i,t[e+2]=n}function Tw(t,e,r,s){let a=s[0]*r[0]+s[4]*r[1]+s[8]*r[2],n=s[1]*r[0]+s[5]*r[1]+s[9]*r[2],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2],o=Math.hypot(a,n,i)||1;t[e]=a/o,t[e+1]=-i/o,t[e+2]=n/o}function Aw(t){let e=1/0,r=1/0,s=1/0,a=-1/0,n=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],u=t[o+2];c<e&&(e=c),l<r&&(r=l),u<s&&(s=u),c>a&&(a=c),l>n&&(n=l),u>i&&(i=u)}return[e,r,s,a,n,i]}function _w(t,e){let[r,s,a,n,i,o]=t,c=1/0,l=1/0,u=1/0,f=-1/0,p=-1/0,g=-1/0,b=e[0],d=e[1],m=e[2],h=e[3],y=e[4],w=e[5],v=e[6],x=e[7],T=e[8],S=e[9],A=e[10],N=e[11];for(let _=0;_<8;_+=1){let I=_&1?n:r,B=_&2?i:s,R=_&4?o:a,P=b*I+d*B+m*R+h,O=y*I+w*B+v*R+x,F=T*I+S*B+A*R+N;P<c&&(c=P),P>f&&(f=P),O<l&&(l=O),O>p&&(p=O),F<u&&(u=F),F>g&&(g=F)}return[c,l,u,f,p,g]}function Rd(t,e,r,s){if(!t){for(let i=0;i<e;i+=1){let o=i*3;r[o]=0,r[o+1]=s,r[o+2]=0}return}let a=t.getArray();if(a instanceof Float32Array&&a.length===e*3&&!t.getNormalized()){r.set(a);return}let n=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,n);let o=i*3;r[o]=n[0],r[o+1]=n[1],r[o+2]=n[2]}}function Nd(t,e,r){if(!t)return;let s=t.getArray();if(s&&s.length===e&&!t.getNormalized()){for(let a=0;a<e;a+=1)r[a]=s[a]||0;return}for(let a=0;a<e;a+=1)r[a]=Number(t.getScalar(a)||0)}async function Od(t,e={}){await Ia.ready;let r=t instanceof Uint8Array?t:new Uint8Array(t),s=await Cd.readBinary(r),a=e.componentFeatures||new Map,n=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function u(p){if(o.has(p))return o.get(p);let g=p.getAttribute("POSITION"),b=p.getIndices()?.getArray();if(!g||!b)return o.set(p,null),null;let d=p.getAttribute("NORMAL"),m=p.getAttribute("_FEATURE_ID_0"),h=p.getAttribute("_FEATURE_ID_1"),y=g.getCount(),w=new Float32Array(y*3),v=new Float32Array(y*3),x=new Uint32Array(y),T=new Uint32Array(y);Rd(g,y,w,0),Rd(d,y,v,1),Nd(m,y,x),Nd(h,y,T);let S=Nw(p.getMaterial(),e),A=[ds(w),ds(v),ds(x),ds(T),ds(b),y,b.length,JSON.stringify(S)].join(":"),N=i.get(A),_=N;if(!N||!Cw(N.primitive,w,v,x,T,b)){let I=b instanceof Uint32Array?new Uint32Array(b):Uint32Array.from(b);_={primitive:{position:w,normal:v,netId:x,objectFeatureId:T,indices:I,material:S,bounds:null},placements:[]},c.set(_,Aw(w)),i.set(N?`${A}:${i.size}`:A,_)}return o.set(p,_),_}function f(p,g=""){let b=a.has(p.getName());b&&n.set(p.getName(),(n.get(p.getName())||0)+1);let d=b?p.getName():g,m=p.getMesh();if(m){let h=Iw(p.getWorldMatrix());h[11]+=Number(e.zOffset||0);let y=Number(a.get(d)?.featureId||e.defaultFeatureId||0),w=l++;for(let v of m.listPrimitives()){let x=u(v);if(!x)continue;let T=c.get(x),S=T?_w(T,h):Rw(x.primitive.position,h);x.placements.push({rows:h,featureId:y,designator:d,bounds:S,node:w});let A=x.primitive.bounds;x.primitive.bounds=A?[Math.min(A[0],S[0]),Math.min(A[1],S[1]),Math.min(A[2],S[2]),Math.max(A[3],S[3]),Math.max(A[4],S[4]),Math.max(A[5],S[5])]:[...S]}}for(let h of p.listChildren())f(h,d)}for(let p of s.getRoot().listScenes())for(let g of p.listChildren())f(g);return{byteLength:r.byteLength,models:[...i.values()],componentNodeCounts:n}}function Iw(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function Rw(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3){let a=t[s],n=t[s+1],i=t[s+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*a+e[c+1]*n+e[c+2]*i+e[c+3];l<r[o]&&(r[o]=l),l>r[o+3]&&(r[o+3]=l)}}return r}function Nw(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function ds(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,r=2166136261;for(let s=0;s<e.length;s+=1)r^=e[s],r=Math.imul(r,16777619)>>>0;return r.toString(36)}function Cw(t,e,r,s,a,n){let i=(o,c)=>o.length===c.length&&o.every((l,u)=>l===c[u]);return i(t.position,e)&&i(t.normal,r)&&i(t.netId,s)&&i(t.objectFeatureId,a)&&i(t.indices,n)}var Bw=4;function Pd(t,e=Bw){let r=new Map,s=[];for(let n of t){if(n.placements.length<e){for(let o of n.placements)s.push(Ow(n.primitive,o));continue}let i=`${n.placements.map(o=>o.node).join(",")}|${JSON.stringify(n.primitive.material)}`;r.has(i)||r.set(i,[]),r.get(i).push(n)}return{instanced:[...r.values()].map(n=>({primitive:Pw(n.map(i=>i.primitive)),placements:n[0].placements})),baked:aa(s)}}function Ow(t,e){let{rows:r,featureId:s,bounds:a}=e,n=t.position,i=t.normal,o=t.objectFeatureId,c=n.length/3,l=new Float32Array(c*3),u=new Float32Array(c*3),f=new Uint32Array(c),p=r[0],g=r[1],b=r[2],d=r[3],m=r[4],h=r[5],y=r[6],w=r[7],v=r[8],x=r[9],T=r[10],S=r[11],A=s||0;for(let N=0;N<c;N+=1){let _=N*3,I=n[_],B=n[_+1],R=n[_+2],P=i[_],O=i[_+1],F=i[_+2];l[_]=p*I+g*B+b*R+d,l[_+1]=m*I+h*B+y*R+w,l[_+2]=v*I+x*B+T*R+S;let G=p*P+g*O+b*F,J=m*P+h*O+y*F,W=v*P+x*O+T*F,Z=1/(Math.hypot(G,J,W)||1);u[_]=G*Z,u[_+1]=J*Z,u[_+2]=W*Z,f[N]=o[N]||A}return{position:l,normal:u,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...a]}}function Pw(t){if(t.length===1)return t[0];let e=t.reduce((f,p)=>f+p.position.length/3,0),r=t.reduce((f,p)=>f+p.indices.length,0),s=new Float32Array(e*3),a=new Float32Array(e*3),n=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(r),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,u=0;for(let f of t){s.set(f.position,l*3),a.set(f.normal,l*3),n.set(f.netId,l),i.set(f.objectFeatureId,l);for(let p=0;p<f.indices.length;p+=1)o[u+p]=f.indices[p]+l;for(let p=0;p<3;p+=1)c[p]=Math.min(c[p],f.bounds[p]),c[p+3]=Math.max(c[p+3],f.bounds[p+3]);l+=f.position.length/3,u+=f.indices.length}return{position:s,normal:a,netId:n,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var Fw="prism-semantic-viewer-gltf.js";function jw(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Fw}${e?`?v=${e}`:""}`,t)}catch{return null}}var Lw=6e4,rr=null,Gi=!1,Dw=1,Et=new Map;function Fd(t){for(let e of Et.values())clearTimeout(e.timer),e.reject(t);Et.clear()}function Ki(){if(rr){try{rr.terminate()}catch{}rr=null}Et.size&&Fd(new Error("GLTF decode worker terminated"))}function Uw(){if(Gi)return null;if(rr)return rr;let t=jw();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});return e.onmessage=({data:r})=>{let s=Et.get(r.id);s&&(Et.delete(r.id),clearTimeout(s.timer),r.error?s.reject(new Error(r.error)):s.resolve(r))},e.onerror=()=>{Gi=!0;try{e.terminate()}catch{}rr===e&&(rr=null),Fd(new Error("GLTF decode worker failed"))},rr=e,e}catch{return Gi=!0,null}}async function zw(t,e){let r=await Od(t,e),s=Pd(r.models),a=[];for(let n of r.models)for(let i of n.placements)i.designator&&i.bounds&&a.push([i.designator,i.bounds]);return{byteLength:r.byteLength,draws:s,featureBounds:a,componentNodeCounts:[...r.componentNodeCounts.entries()]}}async function jd(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=Uw();if(!s)return zw(r,e);let a=r.byteOffset===0&&r.byteLength===r.buffer.byteLength?r.buffer:r.slice().buffer,n=[];for(let[o,c]of e.componentFeatures||[])n.push([o,{featureId:c.featureId}]);let i=Dw++;return await new Promise((o,c)=>{let l=setTimeout(()=>{Et.has(i)&&(Et.delete(i),Ki(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??Lw);Et.set(i,{resolve:o,reject:c,timer:l});try{s.postMessage({id:i,bytes:a,componentFeatureEntries:n,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[a])}catch(u){Et.delete(i),clearTimeout(l),c(u)}})}var sr=Object.freeze({mm:.5,deg:15}),Vi=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function Hi(t=sr){let e=Number(t?.mm)>0?Number(t.mm):sr.mm,r=Number(t?.deg)>0?Number(t.deg):sr.deg;return{mm:e,deg:r,fineMm:e/10,fineDeg:1}}function Ra(t,e=sr){let r=Hi(e);return{mm:Number(t?.mm)>0?Number(t.mm):r.mm,deg:Number(t?.deg)>0?Number(t.deg):r.deg}}function Ld(t){return Math.round(t*1e9)/1e9+0}function ar(t){let e=Math.hypot(...t.rotation)||1,r=t.rotation.map(a=>a/e),s=[r[3],r[0],r[1],r[2]].find(a=>Math.abs(a)>1e-12)??1;return{translationMm:t.translationMm.map(Ld),rotation:r.map(a=>Ld(s<0?-a:a))}}function Gw(t){let[e,r,s,a]=t.rotation,[n,i,o]=t.translationMm;return[1-2*(r*r+s*s),2*(e*r+s*a),2*(e*s-r*a),0,2*(e*r-s*a),1-2*(e*e+s*s),2*(r*s+e*a),0,2*(e*s+r*a),2*(r*s-e*a),1-2*(e*e+r*r),0,n,i,o,1]}function Dd(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let a=0;a<4;a+=1)r[s*4+a]=t[a]*e[s*4]+t[4+a]*e[s*4+1]+t[8+a]*e[s*4+2]+t[12+a]*e[s*4+3];return r}function Kw(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let r=0;r<3;r+=1)e[12+r]=-(e[r]*t[12]+e[4+r]*t[13]+e[8+r]*t[14]);return e}function qi(t,e){return e>0?Math.round(t/e)*e:t}function Ud(t,e){let r=e[0]**2+e[1]**2;return r<1e-9?0:(t[0]*e[0]+t[1]*e[1])/r}function zd(t,e,r){let s=Math.atan2(e[1]-t[1],e[0]-t[0]),n=Math.atan2(r[1]-t[1],r[0]-t[0])-s;for(;n>Math.PI;)n-=2*Math.PI;for(;n<-Math.PI;)n+=2*Math.PI;return n}function Gd(t,e,r){return ot(t,e)>=0?-r:r}function Kd(t){return Vi.map(e=>wi(t.rotation,e))}function Vd(t,e,r){return{translationMm:t.translationMm.map((s,a)=>s+e[a]*r),rotation:[...t.rotation]}}function Hd(t,e,r,s){let a=ol(e,r),n=t.translationMm.map((o,c)=>o-s[c]);return{translationMm:wi(a,n).map((o,c)=>o+s[c]),rotation:oa(a,t.rotation)}}function qd(t,e){if(e==null)return null;let r=t?.occurrences||[];if(!r.some(a=>a.depth!=null))return r.find(a=>a.path===String(e))??null;let s=`/${String(e).split("/")[1]||""}`;return r.find(a=>a.path===s&&a.depth===1)??null}function Wd(t,e,r){let s=t.occurrences.find(o=>o.path===e);if(!s||s.depth!=null&&s.depth!==1)return t;let a=Gw(r),n=Dd(a,Kw(s.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...ar(r),source:"manual"},worldMatrix:a}:o.path.startsWith(i)?{...o,worldMatrix:Dd(n,o.worldMatrix)}:o)}}function Xd(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return et(tt(t,e))}var Vw=Object.freeze([0,1,1,0]),us=`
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
`,Ze=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Hw(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let r=Array.from(e,Number);if(!r.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(r[3]!==0||r[7]!==0||r[11]!==0||r[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return r}function qw(t){let[e,r,s,,a,n,i,,o,c,l]=t,u=n*l-c*i,f=c*s-r*l,p=r*i-n*s,g=o*i-a*l,b=e*l-o*s,d=a*s-e*i,m=a*c-o*n,h=o*r-e*c,y=e*n-a*r,w=e*u+a*f+o*p;if(w===0)throw new TypeError("An occurrence matrix must be invertible");let v=w<0?-1:1;return[v*u,v*g,v*m,0,v*f,v*b,v*h,0,v*p,v*d,v*y,0,0,0,0,1]}function Ww(t){let e=new Uint32Array(4);for(let r of t||[]){let s=Number(r);!Number.isInteger(s)||s<0||s>=128||(e[s>>>5]|=1<<(s&31)>>>0)}return e}function Na(t,e=[],r=[]){let s=new Float32Array(Math.max(1,t.length)*40),a=new Uint32Array(s.buffer);return t.forEach((n,i)=>{let o=i*40;s.set(n,o),s.set(qw(n),o+16),e[i]&&a.set(Ww(e[i]),o+32),s.set(r[i]||Vw,o+36)}),s}function Wi(t,e){let[r,s,a]=e;return[t[0]*r+t[4]*s+t[8]*a+t[12],t[1]*r+t[5]*s+t[9]*a+t[13],t[2]*r+t[6]*s+t[10]*a+t[14]]}function St(t,e){if(!e)return null;let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<8;s+=1){let a=Wi(t,[e[s&1?3:0],e[s&2?4:1],e[s&4?5:2]]);for(let n=0;n<3;n+=1)r[n]=Math.min(r[n],a[n]),r[n+3]=Math.max(r[n+3],a[n])}return r}function Xi(t){return t.every((e,r)=>e===Ze[r])}var Xw=0,$w=4294901759;function $d(t,e){let r=t>>>0,s=e>>>0;return r===Xw?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:s?"feature":"board",occurrenceIndex:r-1,featureId:s}}function Yd(t){let e=Array.from(t);if(e.length>$w)throw new RangeError("Too many occurrences for the pick target");let r=e.map(Hw),s=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),a=e.map((o,c)=>s(o)&&o.key!=null?String(o.key):String(c));if(new Set(a).size!==a.length)throw new TypeError("Occurrence keys must be unique");let n=e.map(o=>s(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>s(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:r,keys:a,hiddenLayers:n,explode:i}}function Ca(t,e,r){let[s,a,n]=e,i=t[0]*s+t[4]*a+t[8]*n+t[12],o=t[1]*s+t[5]*a+t[9]*n+t[13],c=t[2]*s+t[6]*a+t[10]*n+t[14],l=t[3]*s+t[7]*a+t[11]*n+t[15];return!(l>0)||c<0||c>l?null:{x:r.x+(i/l*.5+.5)*r.width,y:r.y+(.5-o/l*.5)*r.height}}var Ba=0;var Jd=3,$i=4,PT=Object.freeze(["full","board","body","box"]),nr=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function Oa(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,r=e("boxPx",nr.boxPx),s=Math.max(r,e("boardPx",nr.boardPx)),a=Math.max(s,e("fullPx",nr.fullPx)),n=Math.min(1,Math.max(.05,e("keep",nr.keep)));return{fullPx:a,boardPx:s,boxPx:r,keep:n}}function Pa(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[r,s,a,n]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((u,f)=>u+l[f]),o=(c,l)=>c.map((u,f)=>u-l[f]);return[i(n,r),o(n,r),i(n,s),o(n,s),a,o(n,a)]}var fs=class{constructor(e,r,s,a=16777216){this.device=e,this.usage=r|Qd.COPY_SRC|Qd.COPY_DST,this.label=s,this.chunkBytes=a,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let s={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(s,null),s}place(e,r){let{size:s}=e,a=null;if(s<=this.chunkBytes/2)for(let o of this.chunks)o===r||o.dedicated||o.free.forEach((c,l)=>{c.size>=s&&(!a||c.size<a.range.size)&&(a={chunk:o,index:l,range:c})});let n,i;if(a)({chunk:n}=a),i=a.range.offset,a.range.size===s?n.free.splice(a.index,1):n.free[a.index]={offset:i+s,size:a.range.size-s};else{let o=s>this.chunkBytes/2,c=o?s:this.chunkBytes;n={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>s?[{offset:s,size:c-s}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(n),i=0}n.used+=s,n.live.add(e),this.usedBytes+=s,Object.assign(e,{buffer:n.buffer,offset:i,chunk:n})}write(e,r){this.device.queue.writeBuffer(e.buffer,e.offset,r)}free(e){let{chunk:r}=e;if(!(!r||!r.live.has(e))){if(this.release(r,e),e.chunk=null,!r.live.size){this.drop(r);return}!r.dedicated&&r.used<r.size*.5&&this.chunks.length>1&&this.repack(r)}}release(e,r){e.used-=r.size,e.live.delete(r),this.usedBytes-=r.size;let s=e.free,a=s.findIndex(n=>n.offset>r.offset);a<0&&(a=s.length),s.splice(a,0,{offset:r.offset,size:r.size}),a+1<s.length&&s[a].offset+s[a].size===s[a+1].offset&&(s[a].size+=s[a+1].size,s.splice(a+1,1)),a>0&&s[a-1].offset+s[a-1].size===s[a].offset&&(s[a-1].size+=s[a].size,s.splice(a,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let r=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let s of[...e.live]){let a={buffer:s.buffer,offset:s.offset};this.release(e,s),this.place(s,e),r.copyBufferToBuffer(a.buffer,a.offset,s.buffer,s.offset,s.size)}this.device.queue.submit([r.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,r)=>e+r.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},Qd=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Yi=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),Yw={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},Jw=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function be(t){if(!Yi.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function Pe(t){return t.replace(Jw,"")}function Ji(t){return hs(t).map(e=>e.name).join("+")}function hs(t=[]){let e=new Set;for(let r of t){if(!r?.name||!/^[a-z][a-z0-9-]*$/.test(r.name))throw new Error(`Bad shader feature name ${r?.name}`);if(e.has(r.name))throw new Error(`Shader feature ${r.name} given twice`);e.add(r.name)}return[...t].sort((r,s)=>r.name<s.name?-1:r.name>s.name?1:0)}function Qw(t,e="shader"){for(let r of Yi){let s=Qi(t,r).length;if(s!==1)throw new Error(`${e}: hook ${r} appears ${s} times, expected once`)}eu(t,e)}function Zd(t,e=[],r={}){let s=hs(e);if(!s.length)return Pe(t);let a=`${r.family||"shader"}${r.instanced?" (instanced)":""}`;Qw(t,a);let n=t;for(let i of Yi){if(i==="fs-return"){let{start:f,end:p,indent:g,expression:b}=eu(n,a),d=s.reduce((m,h)=>h.fsReturn?h.fsReturn(m,r):m,b);n=`${n.slice(0,f)}${g}return ${d};
${n.slice(p)}`;continue}let o=Yw[i],c=s.map(f=>f[o]?.(r)).filter(Boolean),[l]=Qi(n,i),u=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");n=`${n.slice(0,l.index)}${u}${n.slice(l.index+l[0].length)}`}return Pe(n)}function Qi(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function eu(t,e){let[r]=Qi(t,"fs-return"),s=r.index+r[0].length,a=t.slice(s).match(/^([ \t]*)return (.+);\n/);if(!a)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:r.index,end:s+a[0].length,indent:a[1],expression:a[2]}}var Fa=64,Zw=1,ev=0,Zi=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,ja=ha;function tu(t,e=0){let r=0;for(let n of ja(t))r=Math.max(r,n);let s=Fa,a=r+1;for(;s<a;)s*=2;return Math.max(s,Math.floor(e)||0)}function ru(t,e){let r=Math.max(Fa,Math.floor(e)||0),s=new Uint32Array(r);s.fill(Zw);for(let a of ja(t))a<r&&(s[a]=ev);return s}function tv(t){let e=Number(t.drillWidthMm)||0,r=Number(t.drillHeightMm)||e,s=Math.min(e,r),a=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),n=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(a-s)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(r>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:s/2e3,outerRadius:(s/2+n)/1e3,halfLength:Math.abs(e-r)/2e3,angle:Math.abs(e-r)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function ro(t,e){let r=new Map((e||[]).map(s=>[Number(s.id),Number(s.thickness_mm)||0]));return(t||[]).map(s=>{let a=i=>Math.max(0,(r.get(Number(i))||0)/2-.001),n=s.startZMm>=s.endZMm?1:-1;return{...s,startZMm:s.startZMm+n*a(s.startLayerId),endZMm:s.endZMm-n*a(s.endLayerId)}})}var ps=0,eo=16,to=24,bs=32,su=48,au=Object.freeze({arrayStride:su,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:ps,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:eo,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:to,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:bs,format:"uint32x4"})])}),so=48,La=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,nu=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function iu(t,e,r){let s=new ArrayBuffer(Math.max(r,t.length)*e),a=new DataView(s);return t.forEach((n,i)=>{let o=i*e,c=tv(n);a.setFloat32(o+ps,c.x,!0),a.setFloat32(o+ps+4,c.y,!0),a.setFloat32(o+ps+8,c.drillRadius,!0),a.setFloat32(o+ps+12,c.outerRadius,!0),a.setFloat32(o+eo,c.startZ,!0),a.setFloat32(o+eo+4,c.endZ,!0),a.setFloat32(o+to,c.halfLength,!0),a.setFloat32(o+to+4,c.angle,!0),a.setUint32(o+bs,c.netId,!0),a.setUint32(o+bs+4,c.objectId,!0),a.setUint32(o+bs+8,c.startLayerId,!0),a.setUint32(o+bs+12,c.endLayerId,!0)}),s}function ou(t){return iu(t,su,0)}function cu(t){return iu(t,so,1)}var ao=t=>`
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
`,rv=Object.freeze([.231,.51,.965]),Da=`const LIT_NET = vec3f(${rv.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,lu=`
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

${ao(10)}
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
  let dx = dpdx(input.local);
  let dy = dpdy(input.local);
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
  let dx = dpdx(input.local);
  let dy = dpdy(input.local);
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
`,sv={compare:"always",passOp:"keep"},Ua=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1,depthTest:!0},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"keep",failOp:"keep",depthFailOp:"keep"},read:2,write:0,reference:0,color:!0,depth:!0},solid:{face:sv,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var za=64,no=128,du=48,av=.51,io=6,uu=`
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
${ao(7)}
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
  return vec4f(view.color.rgb * shade, ${av});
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
`,fu=`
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
`;var hu=`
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
${ao(3)}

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
`;var pu=32,oo=.6,nv=`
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
const PING: f32 = ${oo.toFixed(3)};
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
`,Ga=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:pu,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let r=this.device.createShaderModule({label:"highlight",code:nv});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:r,entryPoint:"vs"},fragment:{module:r,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,r){if(this.targets&&this.width===e&&this.height===r)return this.targets;this.destroyTargets();let s=this.device.createTexture({label:"highlight-ids",size:[e,r],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),a=this.device.createTexture({label:"highlight-depth",size:[e,r],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=r,this.targets={ids:s,depth:a,bindGroup:null,bound:null,idsView:s.createView(),depthView:a.createView()},this.targets}bindGroup(e,r){let s=this.targets,a=e||this.noNets;return(!s.bindGroup||s.bound?.nets!==a||s.bound?.netMask!==r)&&(s.bindGroup=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:s.idsView},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:r}}]}),s.bound={nets:a,netMask:r}),s.bindGroup}write({width:e,height:r,ping:s,scale:a,feature:n}){let i=new ArrayBuffer(pu),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,r,1/e,1/r,s,a],0),c[6]=n>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var fo=Object.freeze([.35,-.5,.8,0]);function ov(t){let[e,r,s]=fo,a=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*r+t[i*4+2]*s),n=Math.hypot(...a)||1;return[...a.map(i=>i/n),0]}var ho=20,bt=256,co=112,gr="rg32uint",Nr=bt/4,cv=256,lo={compare:"always",passOp:"zero"},lv={compare:"always",passOp:"replace"},dv={compare:"not-equal",passOp:"keep"},uv={compare:"equal",passOp:"keep"},yu="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",wu=32,vu=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/wu)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,qa=`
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
${yu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Zi}
${ns}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${be("decl")}struct VertexInput {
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
${be("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${be("vs-end")}  return output;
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
${be("fs-begin")}  let kind = u32(draw.flags.x);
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
${be("fs-return")}  return vec4f(aces(lit), alpha);
}
`,fv=Pe(qa),Wa=`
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
${yu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Zi}
${ns}
${be("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${be("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${be("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${be("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${be("fs-return")}  return vec2u(1u, input.objectId);
}
`,hv=Pe(Wa),bo=`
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
${ns}
${be("decl")}${La}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${be("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${vu}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
${be("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${be("fs-begin")}  if (input.visible == 0u) { discard; }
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
${be("fs-return")}  return vec4f(lit, 1.0);
}
`,pv=Pe(bo),go=`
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
${ns}
${be("decl")}${La}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${be("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${vu}  let world = vec3f(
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
${be("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${be("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${be("fs-return")}  return vec2u(1u, input.objectId);
}
`,bv=Pe(go);function mr(t,e){return e.reduce((r,[s,a])=>{if(r.split(s).length!==2)throw new Error(`Shader variant anchor not found once: ${s.slice(0,60)}`);return r.replace(s,()=>a)},t)}var mo=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],Xa=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${Sl}fn netEmphasized(id: u32) -> bool {`]],xu="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",ku=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,yo=mr(qa,[mo,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${us}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...Xa,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Mu=Pe(yo),wo=mr(Wa,[mo,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${us}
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
  }`],[`${be("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${be("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...Xa,[xu,ku]]),Eu=Pe(wo),gv=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,bu="@group(0) @binding(1) var<uniform> draw: Draw;",$a=[bu,`${bu}
${gv}`],Ya=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],Su=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Tu=mr(qa,[$a,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],Ya]),Au=mr(yo,[$a,Su,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],Ya]),_u=mr(Wa,[$a,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],Ya]),Iu=mr(wo,[$a,Su,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],Ya]),Ru=Pe(Tu),Nu=Pe(Au),Cu=Pe(_u),Bu=Pe(Iu),uo=64,mv=6,yv=`${nu}
${us}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function Ou(t,e,r=[]){return mr(t,[mo,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[La,yv],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...r])}var Pu=Ou(bo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...Xa,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),Fu=Ou(go,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...Xa,[xu,ku]]),ju=Pe(Pu),Lu=Pe(Fu),Du=`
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
${us}
${be("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${be("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${be("vs-end")}  return output;
}
`,Uu=`${Du}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${be("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${be("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,zu=Pe(Uu),Gu=`${Du}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${be("fs-begin")}${be("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,Ku=Pe(Gu),vo=`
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
`,gu=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],eA=Object.freeze({main:Mu,pick:Eu,barrel:ju,barrelPick:Lu,box:zu,boxPick:Ku,cull:vo,component:Ru,componentInstanced:Nu,componentPick:Cu,componentPickInstanced:Bu}),Vu=Object.freeze({main:{output:"color",single:qa,instanced:yo,world:["output.world","output.world"]},pick:{output:"pick",single:Wa,instanced:wo,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:bo,instanced:Pu,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:go,instanced:Fu,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Tu,instanced:Au,world:["output.world","output.world"]},componentPick:{output:"pick",single:_u,instanced:Iu,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Uu,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:Gu,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),tA=Object.freeze(Object.keys(Vu));function Ka(t,e,r=[]){let s=Vu[t],a=s?.[e?"instanced":"single"];if(!a)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return Zd(a,r,{family:t,instanced:e,output:s.output,world:s.world[e?1:0]})}var rA=Object.freeze({main:fv,pick:hv,barrel:pv,barrelPick:bv,mainInstanced:Mu,pickInstanced:Eu,barrelInstanced:ju,barrelPickInstanced:Lu,component:Ru,componentInstanced:Nu,componentPick:Cu,componentPickInstanced:Bu,box:zu,boxPick:Ku,cull:vo}),wv=new Float32Array(256),ir=class t{static async create(e,{sampleCount:r=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let a=s.features.has("depth32float-stencil8"),n=await s.requestDevice(a?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,n,{stencil:a,sampleCount:r})}constructor(e,r,{shareFrom:s=null,stencil:a=!1,sampleCount:n=1}={}){if(this.canvas=e,this.device=r,this.shareFrom=s,this.stencil=s?s.stencil:!!a,this.sampleCount=s?s.sampleCount:n===4?4:1,this.activeSampleCount=this.sampleCount,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!s,this.occurrenceBase=0,s?(this.context=s.context,this.format=s.format):(r.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),r.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=cv,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Nr),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=r.createBuffer({size:co,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=s?r.createBuffer({label:"analytic-globals",size:co,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=r.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...Ze]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,Na(this.occurrenceMatrices)),this.barrelRecordBuffer=r.createBuffer({label:"barrel-records",size:so,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=r.createBuffer({label:"component-placements",size:uo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...nr},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],s)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=s[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(co),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(bt/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=Fa,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=as,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),s&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let r=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=r;let s=this.vertexBuffers=[{arrayStride:ho,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,r){let s=this.pipelineLayout,a=this.vertexBuffers,n=(c,l)=>this.makePipeline(s,e,this.format,a,`${c}${r}`,l),i=n("main",{stencil:lo,blend:!1}),o=n("main-blend");return{main:i,mark:this.stencil?n("main-mark",{stencil:lv,blend:!1}):i,blend:o,translucent:n("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?n("mask",{stencil:dv}):o,maskCovered:this.stencil?n("mask-covered",{stencil:uv,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let r=new Uint32Array(e*5);r.set(this.slotArgs);let s=new Uint32Array(e).fill(4);s.set(this.slotClasses),this.slotArgs=r,this.slotClasses=s,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:r.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,r),this.device.queue.writeBuffer(this.classesBuffer,0,s),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,r,s){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=r,this.slotClasses[e]=s,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,r){let s=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return s>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(s,e,r),s}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:r,keys:s,hiddenLayers:a,explode:n}=Yd(e??[Ze]);this.occurrenceMatrices=r,this.occurrenceKeys=s,this.occurrenceHiddenLayers=a,this.occurrenceExplode=n,this.identityOnly=!this.alwaysInstanced&&r.length===1&&Xi(r[0]),this.identityOnly||this.ensureInstancedPipelines(),r.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(r.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),r.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Na(r,a,n)),this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill($i)),this.selectedOccurrence>=r.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((r,s)=>[...e?.[s]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((r,s)=>e?.[s]?[...e[s]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Na(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let r of this.entries)r.innerCopper&&(r.drawClass=mu(r,e),this.setSlot(r.slot,r.indexCount,r.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=Oa({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let r=this.occurrenceMatrices[0];return Xi(r)?e:Ot(e,r)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,r=this.shareFrom?.cull,s=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),a=r?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...s("read-only-storage")},{binding:2,...s("storage")},{binding:3,...s("storage")},{binding:4,...s("storage")},{binding:5,...s("storage")},{binding:6,...s("read-only-storage")}]}),n=r&&{layout:a,classify:r.classify,writeArgs:r.writeArgs};if(!n){let i=this.createShaderModule(vo,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[a]});n={layout:a,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...n,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill($i)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],r=[],s=[];e.forEach(([l,u],f)=>{for(let g of u)r.push(...g,...l);let p=f*4;s.push(p,p+1,p+2,p,p+2,p+3)});let a=new Float32Array(r),n=new Uint16Array(s),i=this.device.createBuffer({label:"box-vertices",size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:n.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,a),this.device.queue.writeBuffer(o,0,n);let c=this.device.createBuffer({size:bt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:n.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(bt/4)},this.setSlot(1,n.length,3)}writeBoxDraw(){let e=this.box.scratch,[r,s,a,n,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([n-r,i-s,o-a,0],4),e.set([r,s,a,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,r){let s=this.cull,a=new Float32Array(s.scratch),n=new Uint32Array(s.scratch);a.fill(0),Pa(r.matrix).forEach((d,m)=>a.set(d,m*4));let i=r.lod;i&&a.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];a.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:u,keep:f}=this.lodThresholds;a.set([i?.pixelScale||0,c,u,f],36);let p=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?Ba+1:0;n.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,p,this.nextSlot],40),n[44]=this.barrels?.instanceCount||0,a[45]=l,this.device.queue.writeBuffer(s.uniform,0,s.scratch),e.clearBuffer(s.counters);let g=e.beginComputePass({label:"cull"});g.setBindGroup(0,s.bindGroup),g.setPipeline(s.classify),g.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),g.setPipeline(s.writeArgs),g.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),g.end();let b=performance.now();return!s.reading&&b-s.readAt>250?(e.copyBufferToBuffer(s.counters,0,s.readback,0,16),s.readAt=b,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let r=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[s,a,n,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:s,board:a-s,body:n-a,box:i,culled:Math.max(0,r-n-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:r,board:s,body:a,box:n}=this.cullCounts;return e===5?r+s+a:e===0?r+s:e===1?r:e===2?(r+s)*(this.barrels?.instanceCount||0):n}gpuMemoryBytes(){let e=0;for(let r of this.entries)e+=(r.vertexAllocation?.size||0)+(r.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let r of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=r?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},r=0,s=0;for(let l of this.entries){let u=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;r+=u,s+=f;let p=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[p]=(e[p]||0)+u+f}let a=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,u)=>l+(u?.size||0),0),n=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,u)=>l+(u?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:r,index:s,geometry:e,barrels:a,occurrences:n,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,r,s=this.sampleCount){let a=this.activeSampleCount;this.activeSampleCount=s;try{let n=this.pipelineLayout,i=Ji(r),o=p=>Ka(p,e,r),c=i?`+${i}`:"",l=s!==this.sampleCount?`-s${s}`:"",u=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),u),pick:this.makePipeline(n,o("pick"),gr,this.vertexBuffers,`pick${u}`),barrel:this.makeBarrelPipeline(n,o("barrel"),this.format,`barrel${u}`,!e),barrelPick:this.makeBarrelPipeline(n,o("barrelPick"),gr,`barrel-pick${u}`,!e)};return e&&(f.box=this.makePipeline(n,o("box"),this.format,gu,`box${c}${l}`),f.boxPick=this.makePipeline(n,o("boxPick"),gr,gu,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:hs(r),key:i,sampleCount:s}),f}finally{this.activeSampleCount=a}}setShaderFeatures(e=[]){let r=hs(e),s=Ji(r);s!==this.shaderFeatureKey&&(this.shaderFeatures=r,this.shaderFeatureKey=s,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,r=this.activeSampleCount||this.sampleCount){let s=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),r===s.sampleCount){if(!this.shaderFeatureKey)return e?s.instancedPipelines:s.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=s.featurePipelineSets.get(i);return o||(o=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(i,o)),o}let a=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${r}`,n=s.featurePipelineSets.get(a);return n||(n=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(a,n)),n}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,r,s){e.setBindGroup(0,r.bindGroup);let a=r.vertexAllocation,n=r.indexAllocation;e.setVertexBuffer(0,a.buffer,a.offset,a.size),e.setIndexBuffer(n.buffer,r.indexFormat,n.offset,n.size),s?e.drawIndexedIndirect(this.argsBuffer,r.slot*20):e.drawIndexed(r.indexCount,r.placementCount||1)}drawBarrels(e,r,s,a){e.setPipeline(r),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),s?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,a)}drawBox(e,r){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(r),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let s=Tl(this.occurrenceEmphasis);this.emphasisStride=s.stride,e=s.data}else this.emphasisStride=0,e=xl(this.emphasizedNetIds,this.netMaskCapacity,Ml,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let s=this.netMaskCapacity;for(;s<e.length;)s*=2;this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()}let r=new Uint32Array(this.netMaskCapacity);r.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,r)}setOccurrenceEmphasis(e,{dimCopper:r=!1}={}){let s=Array.isArray(e)&&e.some(a=>a&&a.size);this.occurrenceEmphasis=s?e.map(a=>a&&a.size?new Map(a):null):null,this.dimCopper=!!r,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=is(e),this.netColorSlots=kl(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let r=vl(this.emphasizedNetIds,this.netMaskCapacity);r!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*bt);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*bt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,r=new Float32Array(e*Nr);r.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=r,this.drawStagingU32=new Uint32Array(r.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let r=1/0,s=-1;for(let a of e)r=Math.min(r,a.drawSlot),s=Math.max(s,a.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,r*bt,this.drawStaging,r*Nr,(s-r+1)*Nr)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,r=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:r,size:bt}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=ru(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=ja(e);let r=tu(this.hiddenFeatureIds,this.featureMaskCapacity);r!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=r,this.featureMaskBuffer=this.createFeatureMaskBuffer(r),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,r=!0){let s={format:this.depthFormat,depthWriteEnabled:r,depthCompare:"greater"};return this.stencil&&e&&(s.stencilFront=e,s.stencilBack=e),s}makePipeline(e,r,s,a,n,i={}){let o=this.createShaderModule(r,n);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:a},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:s,blend:s===gr||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(s)}})}makeBarrelPipeline(e,r,s,a,n=!0){let i=this.createShaderModule(r,a);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...n?[au]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:s,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(s)}})}samplesFor(e){return e===gr?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,r){let s=this.device.createShaderModule({label:`pcb-${r}`,code:e});return typeof s.getCompilationInfo=="function"&&s.getCompilationInfo().then(a=>{let n=[...a.messages||[]];if(n.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${r}`);for(let i of n)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),s}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===r&&this.canvas.height===s)return;this.canvas.width=r,this.canvas.height=s,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let a=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[r,s],format:this.depthFormat,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=a>1?this.device.createTexture({label:"color-msaa",size:[r,s],format:this.format,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=a>1?this.device.createTexture({label:"pick-depth",size:[r,s],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=a>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[r,s],format:gr,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,r){let s=e.position.length/3,a=new ArrayBuffer(s*ho),n=new Uint32Array(a),i=new Uint16Array(a),o=new Int8Array(a),c=xv(e.position);for(let y=0;y<s;y+=1){let w=y*5,v=y*3;kv(i,w*2,e.position,v,c),Mv(o,(w+2)*4,e.normal,v),n[w+3]=e.netId[y]||0,n[w+4]=e.objectFeatureId[y]||0}let l=this.arenas(),u=l.vertex.alloc(a.byteLength);l.vertex.write(u,a);let{indices:f,format:p}=Ev(e.indices,s),g=l.index.alloc(f.byteLength);l.index.write(g,f);let b=this.allocateDrawSlot(),d=this.makeBindGroup(this.drawSlotBuffer,b*bt),m=mu(r,this.innerCopperAtFull),h={...r,drawClass:m,slot:this.allocSlot(e.indices.length,r.placements?mv|r.placements<<3:m),placementCount:r.placements||0,placementBase:0,bounds:e.bounds||r.bounds||null,id:this.nextEntryId++,vertexAllocation:u,indexAllocation:g,quantMin:c.min,quantSize:c.size,indexFormat:p,indexCount:e.indices.length,drawSlot:b,bindGroup:d};return this.entries.push(h),this.bundleCache.clear(),this.invalidate(),h}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new fs(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new fs(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let r=s=>s.chunks.reduce((a,n)=>a+n.free.filter(i=>i.offset+i.size<n.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:r(e.vertex)+r(e.index)}}ghostPipeline(e,r){let s=this.componentPipelines(e),a=r?"ghost":"bakedGhost";if(!s[a]){let n=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=n.sampleCount}=n.pipelineSetKinds.get(e),u=n.activeSampleCount;n.activeSampleCount=l;try{s[a]=n.makePipeline(n.pipelineLayout,Ka(r?"component":"main",i,o),n.format,n.vertexBuffers,`${r?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==n.sampleCount?`-s${l}`:""}`,{stencil:lo,depthWrite:!1})}finally{n.activeSampleCount=u}}return s[a]}componentPipelines(e){let r=this.shareFrom||this,s=r.componentPipelineSets.get(e);if(!s){let{instanced:a,features:n,key:i,sampleCount:o=r.sampleCount}=r.pipelineSetKinds.get(e),c=r.pipelineLayout,l=r.vertexBuffers,u=Ka("component",a,n),f=Ka("componentPick",a,n),p=`${a?"-instanced":""}${i?`+${i}`:""}${o!==r.sampleCount?`-s${o}`:""}`,g=r.activeSampleCount;r.activeSampleCount=o;try{s={main:r.makePipeline(c,u,r.format,l,`component${p}`,{stencil:lo,blend:!1}),blend:r.makePipeline(c,u,r.format,l,`component-blend${p}`),pick:r.makePipeline(c,f,gr,l,`component-pick${p}`)}}finally{r.activeSampleCount=g}r.componentPipelineSets.set(e,s)}return s}addInstancedPrimitives(e){let r=e.map(({primitive:s,placements:a,metadata:n})=>{let i=this.addPrimitive(s,{...n,placements:a.length});return i.placementRecords=a,i});return this.writePlacements(),r}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),r=e.reduce((o,c)=>o+c.placementRecords.length,0),s=new ArrayBuffer(Math.max(1,r)*uo),a=new Float32Array(s),n=new Uint32Array(s),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(uo/4);a.set(c.rows,l),n[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<s.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,s),this.invalidate()}removeEntries(e){if(!e?.length)return;let r=new Set(e.map(s=>s.id));for(let s of e){let a=this.arenas();s.vertexAllocation&&a.vertex.free(s.vertexAllocation),s.indexAllocation&&a.index.free(s.indexAllocation),this.freeDrawSlots.push(s.drawSlot),s.slot!=null&&(this.setSlot(s.slot,0,4),this.freeSlots.push(s.slot))}this.entries=this.entries.filter(s=>!r.has(s.id)),e.some(s=>s.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}dispose(){this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let r=wu,s=[],a=[],n=(d,m,h)=>{let y=s.length/7;for(let w=0;w<r;w+=1){let v=Math.PI*2*(w+.5)/r,x=Math.cos(v),T=Math.sin(v),[S,A,N]=h(x,T);s.push(x,T,m,S,A,N,d)}return y},i=(d,m)=>{for(let h=0;h<r;h+=1){let y=(h+1)%r;a.push(d+h,d+y,m+y,d+h,m+y,m+h)}};for(let d of[0,1]){let m=d?(h,y)=>[-h,-y,0]:(h,y)=>[h,y,0];i(n(d,0,m),n(d,1,m))}for(let[d,m]of[[0,1],[1,-1]]){let h=()=>[0,0,m];i(n(0,d,h),n(2,d,h))}let o=new Float32Array(s),c=new Uint16Array(a),l=ou(e),u=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),p=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(u,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(p,0,l);let g=cu(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:g.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,g);let b=this.device.createBuffer({size:bt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:u,indexBuffer:f,instanceBuffer:p,indexCount:c.length,instanceCount:e.length,drawBuffer:b,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let r=!this.layerOffsetsUploaded,s=Math.min(256,e.length);if(!r){for(let a=0;a<s;a+=1)if(e[a]!==this.lastLayerOffsets[a]){r=!0;break}}if(r){this.lastLayerOffsets.fill(0);for(let a=0;a<s;a+=1)this.lastLayerOffsets[a]=e[a];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:r,layerOffsets:s}=e;this.resize(),this.uploadLayerOffsetsIfChanged(s);let a=this.context.getCurrentTexture().createView(),n=0,i=0,o=!!(e.highlight&&r.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&r.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),u=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{r.forEach((f,p)=>{let g=this.device.createCommandEncoder(),b=!this.identityOnly&&this.encodeCull(g,f),d=g.beginRenderPass({colorAttachments:[this.colorAttachment(a,p===0,p===r.length-1)],depthStencilAttachment:this.depthAttachment()}),m=Ha(f.viewport,this.canvas.width,this.canvas.height);d.setViewport(m.x,m.y,m.width,m.height,0,1),d.setScissorRect(m.x,m.y,m.width,m.height),this.analytic&&(this.analytic.viewport=m);let h=this.encodeDraws(d,f,c);n+=h.triangles,i+=h.draws,d.end(),this.device.queue.submit([g.finish()]),b&&this.readCullCounts()})}finally{this.activeSampleCount=u}this.frameStats={triangles:Math.round(n),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e){let[r]=e.panels,{width:s,height:a}=this.canvas;this.highlightPass||=new Ga(this);let n=this.highlightPass.ensure(s,a),i=Ha(r.viewport,s,a),o=this.canvas.clientWidth?s/this.canvas.clientWidth:1,c=Math.ceil(Av*o),l=this.highlightBox(e),u=l===void 0?i:l&&Rv(l,r.matrix,i,c);if(!u){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let f=this.device.createCommandEncoder({label:"highlight"}),p={view:n.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(p,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let g=f.beginRenderPass({colorAttachments:[{view:n.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:p});g.setViewport(i.x,i.y,i.width,i.height,0,1),g.setScissorRect(u.x,u.y,u.width,u.height),this.analytic&&(this.analytic.viewport=i);let b=this.encodeHighlightIds(g,r,e);g.end(),this.frameStats.highlightDraws=b+1,this.frameStats.highlightPixels=u.width*u.height;let d=e.xray?0:e.selectedFeatureId||0;this.highlightPass.write({width:s,height:a,ping:e.pingAge??99,scale:o,feature:d});let m=f.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});m.setScissorRect(u.x,u.y,u.width,u.height),m.setPipeline(this.highlightPass.pipeline),m.setBindGroup(0,this.highlightPass.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),m.draw(3),m.end(),this.device.queue.submit([f.finish()])}litNets(e){let r=new Set(this.emphasizedNetIds);return e&&r.add(Number(e)),r}selectedEntries(e,r=null){return e?this.entries.filter(s=>s.kind==="component"&&(s.placementRecords?s.placementRecords.some(a=>a.featureId===e):!r||!s.bounds||_v(s.bounds,r))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let r=null;for(let s of this.selectedEntries(e.selectedFeatureId,null)){if(!s.placementRecords||!s.bounds)return;for(let a of s.placementRecords){if(a.featureId!==e.selectedFeatureId)continue;let n=Iv(a.rows,s.bounds);r=r?[0,1,2].map(i=>Math.min(r[i],n[i])).concat([3,4,5].map(i=>Math.max(r[i],n[i]))):n}}return r}encodeHighlightIds(e,r,s){if(this.writeGlobals(r.matrix,s.activeNetId,r.layerId,s.time,s.selectedFeatureId),s.xray){if(!this.analytic)return 0;let o=r.layerId?new Set([r.layerId]):s.visibleLayers;return this.analytic.encodeInto(e,s.layerOffsets,o,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(s.activeNetId),o)})}let{pipelines:a,indirect:n}=this.drawSet(),i=this.selectedEntries(s.selectedFeatureId,s.selectedBox).filter(o=>this.visible(o,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,!1,s.visibleTileIds));for(let o of i)this.writeDraw(o,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,o,n);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let r=[];for(let s of e.visibleLayers||[]){let a=this.analytic.layerZ(Number(s));a!==null&&r.push({layerId:Number(s),offset:e.compareOffsets?.get(s)||e.compareOffsets?.get(Number(s))||[0,0,0],z:a})}return r}encodeFlatLayers(e,r,s,a,n){let i=new Map(s.map(l=>[l.layerId,l])),o={matrix:r,flat:i,isolateNet:a,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,wv,new Set(i.keys()),n,o)}finally{this.innerCopperMode=c}}renderInto(e,r,s){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let a=this.device.createCommandEncoder({label:"inset"}),n={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=a.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:n}),o=Ha(r.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,r,s);return i.end(),this.device.queue.submit([a.finish()]),c}encodeDraws(e,r,{activeNetId:s,selectedFeatureId:a,time:n,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:u,boardOpacity:f,isolateNet:p,compareMode:g=!1,compareOffsets:b=new Map,layerAlphas:d=null,visibleTileIds:m=null,layerOffsets:h=null,xray:y=!1,xrayParts:w=null,selectionOutline:v=!1,interactive:x=!1}){let T=0,S=0,A=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(r.matrix,s,r.layerId,n,v?0:a),this.relief?.ready&&!g)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,r.matrix)};let{pipelines:N,indirect:_,barrelInstances:I}=this.drawSet(),B=!l||!!(s||this.netHighlightActive),R=!!(y&&this.analytic&&!g),P=g||!!b?.size||!!d?.size,O=this.drawStateCache,F=!P&&O!==null&&O.version===this.version&&O.panelLayer===r.layerId&&O.showBoard===o&&O.showComponents===c&&O.hidePaste===B&&O.ghosting===R&&O.componentOpacity===u&&O.boardOpacity===f&&O.isolateNet===p&&O.visibleLayers===i&&O.visibleLayersSize===(i?.size??-1)&&O.visibleTileIds===m&&O.xrayParts===w&&O.layerOffsetsVersion===this.layerOffsetsVersion&&O.indirect===_&&O.shaderFeatureKey===this.shaderFeatureKey&&O.sampleCount===(this.activeSampleCount||this.sampleCount),G,J,W,Z,se=null;if(F)({visibleEntries:G,ghostEntries:J,opaqueEntries:W,blendedEntries:Z,opaqueBundle:se}=O);else{G=this.entries.filter(q=>this.visible(q,r.layerId,i,o,c,u,g,m)&&!(B&&q.boardRole==="paste")&&!(q.side&&this.hiddenBoardLayers?.has(`${q.boardRole}:${q.side}`))),J=R?G.filter(q=>q.kind==="component"&&(!w||!q.placementRecords||q.placementRecords.some(ie=>w.has(ie.featureId)))):[];let $=q=>q.kind==="component"&&u<.999||q.kind==="board"&&q.boardRole!=="paste"&&f<.999||d!=null&&(d.get(q.layerId)??1)<.999;W=G.filter(q=>!Va(q)&&!$(q)&&!(R&&q.kind==="component")).sort((q,ie)=>+!!q.stencilMark-+!!ie.stencilMark),Z=G.filter(q=>(Va(q)||$(q))&&!(R&&q.kind==="component")).sort((q,ie)=>Va(q)-Va(ie));for(let q of G)this.writeDraw(q,s,u,f,p,g,b.get(q.layerId),d?.get(q.layerId)??1);this.flushDraws(G),W.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(se=this.renderBundle(W,r.layerId)),P?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:r.layerId,showBoard:o,showComponents:c,hidePaste:B,ghosting:R,componentOpacity:u,boardOpacity:f,isolateNet:p,visibleLayers:i,visibleLayersSize:i?.size??-1,visibleTileIds:m,xrayParts:w,layerOffsetsVersion:this.layerOffsetsVersion,indirect:_,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:G,ghostEntries:J,opaqueEntries:W,blendedEntries:Z,opaqueBundle:se}}se?e.executeBundles([se]):this.drawEntries(e,W,N,_);for(let $ of G)T+=$.indexCount/3*this.countFor($.drawClass)*($.placementCount||1);if(S+=G.length,this.analytic&&!g&&(A={matrix:this.analyticView(r.matrix),showBoard:o,boardOpacity:f,hidePaste:B,isolateNet:p,panelLayer:r.layerId,assemblyOpacity:l?1:u,hiddenBoardLayers:this.hiddenBoardLayers,xray:y,litNets:y?this.litNets(s):null,interactive:!!x},S+=this.analytic.encodeInto(e,h,r.layerId?new Set([r.layerId]):i,!1,A),S+=this.analytic.encodeBarrels(e,h,A.matrix),S+=this.analytic.encodeArrows(e)),this.analytic&&g){let $=this.analyticFlatLayers({compareMode:g,visibleLayers:i,compareOffsets:b});$.length&&(S+=this.encodeFlatLayers(e,r.matrix,$,p,!1))}if(!g&&this.barrels&&!this.analytic?.hasBarrels()&&(r.layerId===0||i.has(r.layerId))&&(this.writeBarrelDraw(p),this.drawBarrels(e,N.barrel,_,I),T+=this.barrels.indexCount/3*this.countFor(2),S+=1),_&&!g&&(this.drawBox(e,N.box),T+=12*this.countFor(3),S+=1),A&&(S+=this.analytic.encodeGhostBarrels(e),S+=this.analytic.encodeBlended(e,h,r.layerId?new Set([r.layerId]):i,A)),this.drawBlended(e,Z,N,_),J.length)for(let $ of J)e.setPipeline(this.ghostPipeline(N,!!$.placementCount)),this.drawEntry(e,$,_);if(y&&A&&(S+=this.analytic.encodeNetOnTop(e,h,r.layerId?new Set([r.layerId]):i,A)),this.meshOverlay?.shown&&!g){let $=this.meshOverlay.encode(e,this.analyticView(r.matrix),h,r.layerId?new Set([r.layerId]):i);T+=$.triangles,S+=$.draws}return{triangles:T,draws:S}}colorAttachment(e,r=!0,s=!0,a=this.colorTargetView||this.colorTarget?.createView()){let n={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:r?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?n:{...n,view:a,resolveTarget:e,storeOp:s?"discard":"store"}}insetColorView(e,r){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==r){this.insetColor?.texture.destroy();let s=this.device.createTexture({label:"inset-msaa",size:[e,r],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:s,view:s.createView(),width:e,height:r}}return this.insetColor.view}}depthAttachment(e=!1){let a={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),a}drawEntries(e,r,s,a){let n=null;for(let i of r){let o=i.placementCount?this.componentPipelines(s).main:i.stencilMark?s.mark:s.main;o!==n&&(e.setPipeline(o),n=o),this.drawEntry(e,i,a)}}drawBlended(e,r,s,a){for(let n of r)if(n.boardRole==="soldermask"&&n.kind==="board")e.setPipeline(s.mask),this.drawEntry(e,n,a),s.maskCovered&&(e.setPipeline(s.maskCovered),this.drawEntry(e,n,a));else{let i=n.translucent?s.translucent??s.blend:s.blend;e.setPipeline(n.placementCount?this.componentPipelines(s).blend:i),this.drawEntry(e,n,a)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,r,s,a,n,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&s.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?r===0&&s.has(e.layerId):e.kind==="board"?r===0&&a:e.kind==="component"?r===0&&n&&i>.001:r?e.layerId===r:s.has(e.layerId)}writeGlobals(e,r,s,a,n=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,r||0,!0),c.setUint32(68,s||0,!0),c.setFloat32(72,a,!0),c.setFloat32(76,r||this.netHighlightActive?1:0,!0),c.setUint32(80,n||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(fo,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?ov(l):fo,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,r,s,a=1,n=!1,i=!1,o=null,c=1){let l=e.drawSlot*Nr,u=this.drawStaging;u.fill(0,l,l+Nr);let f=e.color||e.material.baseColor;u[l]=f[0],u[l+1]=f[1],u[l+2]=f[2],u[l+3]=f.length>3?f[3]:1,u[l+4]=e.material.metallic||0,u[l+5]=e.material.roughness??.72,u[l+6]=e.opacityScale!=null?s:0,u[l+7]=vv[e.drawClass]??1;let p=Tv(e);u[l+8]=o?.[0]||0,u[l+9]=o?.[1]||0,u[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+p,u[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let g=Number.isFinite(f?.[3])?f[3]:1,b=e.kind==="component"?s*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?a*Sv(e,g):c,d=e.kind==="copper"?1:e.kind==="component"?2:0,m=n?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(u[l+12]=d,u[l+13]=b,u[l+14]=m,u[l+15]=i?1:0,e.placementCount){let w=this.drawStagingU32;w[l+16]=e.placementBase,w[l+17]=e.placementCount}let h=e.quantMin,y=e.quantSize;u[l+20]=h[0],u[l+21]=h[1],u[l+22]=h[2],u[l+24]=y[0],u[l+25]=y[1],u[l+26]=y[2]}writeBarrelDraw(e=!1){let r=this.barrelDrawScratch;r.fill(0),r.set(this.barrelColor,0),r.set([.75,.32,0,0],4),r.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,r)}renderBundle(e,r){let s=this.activeSampleCount||this.sampleCount,{pipelines:a,indirect:n}=this.drawSet(s),{vertex:i,index:o}=this.arenas(),c=`${r}:${n?"indirect":"single"}:${this.shaderFeatureKey}:s${s}:${i.generation}.${o.generation}:${e.map(p=>p.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let u=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:s});this.drawEntries(u,e,a,n);let f=u.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,r,s,a){let n=this.pickSerial.then(()=>this.performPick(e,r,s,a));return this.pickSerial=n.catch(()=>0),n}async performPick(e,r,s,a){this.resize();let n=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s)));this.uploadLayerOffsetsIfChanged(a.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=Ha(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(n,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,a),c.end(),this.readPick(o,n,i)}encodePick(e,r,s){if(this.relief?.ready&&!s.compareMode)return;this.writeGlobals(r.matrix,s.activeNetId,r.layerId,performance.now()/1e3,s.selectedFeatureId);let{pipelines:a,indirect:n,barrelInstances:i}=this.drawSet();e.setPipeline(a.pick);let o=[];for(let c of this.entries)this.visible(c,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,s.compareMode,s.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,s.compareMode,s.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,c,n);if(!s.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(s.isolateNet),this.drawBarrels(e,a.barrelPick,n,i)),n&&!s.compareMode&&this.drawBox(e,a.boxPick),this.analytic&&!s.compareMode){let c=r.layerId?new Set([r.layerId]):s.visibleLayers;this.analytic.encodeInto(e,s.layerOffsets,c,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:s.isolateNet,showBoard:s.showBoard}),this.analytic.encodeBarrels(e,s.layerOffsets,this.analyticView(r.matrix),!0)}if(this.analytic&&s.compareMode){let c=this.analyticFlatLayers(s);c.length&&this.encodeFlatLayers(e,r.matrix,c,s.isolateNet,!0)}}async readPick(e,r,s,a=this){let n=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:r,y:s}},{buffer:n,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await n.mapAsync(GPUMapMode.READ);let i=new DataView(n.getMappedRange()),o=i.getUint32(0,!0),c=i.getUint32(4,!0);if(n.unmap(),a.analytic&&o&2147483648&&c)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:c-1,occurrenceKey:null};let l=$d(o,c);return{...l,occurrenceKey:l.occurrenceIndex>=0?a.occurrenceKeys[l.occurrenceIndex]??null:null}}finally{n.mapState==="mapped"&&n.unmap(),n.destroy()}}},vv=Object.freeze({0:1,1:0,5:2});function xv(t){let e=[1/0,1/0,1/0],r=[-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3)for(let a=0;a<3;a+=1){let n=t[s+a];n<e[a]&&(e[a]=n),n>r[a]&&(r[a]=n)}return Number.isFinite(e[0])?{min:e,size:e.map((s,a)=>r[a]>s?r[a]-s:1)}:{min:[0,0,0],size:[1,1,1]}}function kv(t,e,r,s,a){for(let n=0;n<3;n+=1){let i=(r[s+n]-a.min[n])/a.size[n];t[e+n]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function Mv(t,e,r,s){for(let a=0;a<3;a+=1){let n=Number(r[s+a])||0;t[e+a]=Math.max(-127,Math.min(127,Math.round(n*127)))}t[e+3]=0}function Ev(t,e){if(e<=65536){let r=new Uint16Array(t.length+(t.length&1));return r.set(t),{indices:r,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function Hu(t,e){return t*ho+(t<=65536?(e+(e&1))*2:e*4)}function mu(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function Va(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function Sv(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function Tv(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,s=(e?(e[2]+e[5])*.5:0)<0?-1:1,a=t.boardRole==="silkscreen"?35e-6:18e-6;return s*a}function Ha(t,e,r){let s=Math.max(0,Math.min(e-1,Math.floor(t.x))),a=Math.max(0,Math.min(r-1,Math.floor(t.y)));return{x:s,y:a,width:Math.max(1,Math.min(e-s,Math.floor(t.width))),height:Math.max(1,Math.min(r-a,Math.floor(t.height)))}}var Av=28;function _v(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function Iv(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s of[e[0],e[3]])for(let a of[e[1],e[4]])for(let n of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*s+t[i*4+1]*a+t[i*4+2]*n+t[i*4+3];r[i]=Math.min(r[i],o),r[i+3]=Math.max(r[i+3],o)}return r}function Rv(t,e,r,s=0){let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let p of[t[0],t[3]])for(let g of[t[1],t[4]])for(let b of[t[2],t[5]]){let d=e[3]*p+e[7]*g+e[11]*b+e[15];if(!(d>1e-9))return r;let m=r.x+((e[0]*p+e[4]*g+e[8]*b+e[12])/d+1)*.5*r.width,h=r.y+(1-(e[1]*p+e[5]*g+e[9]*b+e[13])/d)*.5*r.height;a=Math.min(a,m),i=Math.max(i,m),n=Math.min(n,h),o=Math.max(o,h)}let c=Math.max(r.x,Math.floor(a-s)),l=Math.max(r.y,Math.floor(n-s)),u=Math.min(r.x+r.width,Math.ceil(i+s)),f=Math.min(r.y+r.height,Math.ceil(o+s));return u<=c||f<=l?null:{x:c,y:l,width:u-c,height:f-l}}function qu(t){return t*12+2}function Wu(t){let e=[],r=0,s=0,a=0;for(let g=0;g<t.length;g+=1){let b=Math.floor(t[g].samplesMm.length/3);b<2||(e.push(g),r+=b,s+=qu(b),a+=(b-1)*12*6+72)}let n=new Float32Array(Math.max(r,1)*4),i=new ArrayBuffer(Math.max(e.length,1)*32),o=new Uint32Array(i),c=new Float32Array(i),l=new Uint32Array(Math.max(a,3)),u=0,f=0,p=0;return e.forEach((g,b)=>{let d=t[g],m=Math.floor(d.samplesMm.length/3);for(let w=0;w<m;w+=1)n[(u+w)*4]=d.samplesMm[w*3]*.001,n[(u+w)*4+1]=d.samplesMm[w*3+1]*.001,n[(u+w)*4+2]=d.samplesMm[w*3+2]*.001;o[b*8]=u,o[b*8+1]=m,o[b*8+2]=f,o[b*8+3]=b,c[b*8+4]=d.radiusMm*.001;let h=(w,v)=>f+w*12+v%12;for(let w=0;w+1<m;w+=1)for(let v=0;v<12;v+=1)l.set([h(w,v),h(w+1,v),h(w+1,v+1),h(w,v),h(w+1,v+1),h(w,v+1)],p),p+=6;let y=f+m*12;for(let w=0;w<12;w+=1)l.set([y,h(0,w+1),h(0,w)],p),l.set([y+1,h(m-1,w),h(m-1,w+1)],p+3),p+=6;u+=m,f+=qu(m)}),{samples:n,segments:o,indices:l,kept:e,sampleCount:r,vertexCount:s,indexCount:a}}var Cv=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, p0: u32, p1: u32, p2: u32 };
struct Vertex { position: vec4f, normal: vec4f };
`,Bv=`${Cv}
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
`,Ov=`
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
`,Xu=96,Ja=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let r=this.device,s=r.createShaderModule({label:"harness-tubes-compute",code:Bv});this.computeLayout=r.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let a=r.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=r.createComputePipeline({layout:a,compute:{module:s,entryPoint:"framesMain"}}),this.ringsPipeline=r.createComputePipeline({layout:a,compute:{module:s,entryPoint:"ringsMain"}});let n=r.createShaderModule({label:"harness-tubes-draw",code:Ov});this.drawLayout=r.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawPipeline=r.createRenderPipeline({label:"harness-tubes",layout:r.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),vertex:{module:n,entryPoint:"vs",buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"}]}]},fragment:{module:n,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:e.depthStencilState(),multisample:{count:e.sampleCount}}),this.globals=r.createBuffer({label:"harness-tubes-globals",size:Xu,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=r.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(Xu/4)}ensure(e,r,s){let a=this.buffers[e];return a&&a.size>=r?!1:(a?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(r*1.5/4)*4),usage:s}),!0)}setTubes(e,r){let s=Wu(e);if(this.kept=s.kept.map(o=>e[o]),this.counts={segments:s.kept.length,samples:s.sampleCount,vertices:s.vertexCount,indices:s.indexCount},!this.counts.segments){this.dirty=!1;return}let a=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,n=!1;n=this.ensure("samples",s.samples.byteLength,a)||n,n=this.ensure("segments",s.segments.byteLength,a)||n,n=this.ensure("frames",s.samples.byteLength,GPUBufferUsage.STORAGE)||n,n=this.ensure("vertices",this.counts.vertices*32,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||n,this.ensure("indices",s.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let i=this.device.queue;i.writeBuffer(this.buffers.samples,0,s.samples),i.writeBuffer(this.buffers.segments,0,s.segments),i.writeBuffer(this.buffers.indices,0,s.indices),i.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(n||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((o,c)=>({binding:c,resource:{buffer:this.buffers[o]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(r),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let r=new Float32Array(this.counts.segments*4);this.kept.forEach((s,a)=>r.set(e(s),a*4)),(this.ensure("colors",r.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,r)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let r=e.beginComputePass({label:"harness-tubes"});r.setBindGroup(0,this.computeGroup),r.setPipeline(this.framesPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),r.setPipeline(this.ringsPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),r.end(),this.dirty=!1}draw(e,r,s=0){if(!this.counts.segments)return 0;let a=this.globalScratch;return a.fill(0),a.set(r,0),a.set([.35,-.45,.82,0],16),a[20]=s,this.device.queue.writeBuffer(this.globals,0,a),e.setPipeline(this.drawPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),e.drawIndexed(this.counts.indices),this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,r)=>e+r.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var Pv=[0,0,0,1,1,1],Qa=class t{static async create(e){return new t(await ir.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...nr},this.tubes=null,this.tubeVersion=0}setTubes(e,r){!e.length&&!this.tubes||(this.tubes??=new Ja(this.host),this.tubes.setTubes(e,r),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let r=this.assets.get(e);return r||(r=new ir(this.canvas,this.device,{shareFrom:this.host}),r.setLodThresholds(this.lodThresholds),this.assets.set(e,r)),r}standIn(e,r){let s=this.asset(e);return s.standIn||(s.standIn=!0,s.setBoardBounds(Pv),s.setLodOverride(Jd)),s.boxColor=[...r],s}removeAsset(e){let r=this.assets.get(e);r&&(r.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(s=>this.assets.has(s));for(let[s,a]of this.assets)e.has(s)||a.setOccurrences([]);for(let s of this.order)this.assets.get(s).setOccurrences(e.get(s));let r=0;for(let s of this.renderers)s.occurrenceBase=r,r+=s.occurrenceCount;this.occurrenceCount=r}locate(e){for(let r of this.renderers){let s=e-r.occurrenceBase;if(s>=0&&s<r.occurrenceCount)return{renderer:r,local:s}}return null}keyOf(e){let r=this.locate(e);return r?r.renderer.occurrenceKeys[r.local]??null:null}setSelectedOccurrence(e){let r=e>=0?this.locate(e):null;for(let s of this.renderers)s.selectedOccurrence=!s.standIn&&r?.renderer===s?r.local:-1}resize(){this.host.resize()}render(e,r){let s=this.host;s.resize();let a=this.renderers.filter(p=>p.occurrenceCount>0),n=new Map(a.map(p=>[p,r(p)])),i=xo(e.viewport,this.canvas);for(let[p,g]of n)$u(p,g),p.analytic&&(p.analytic.viewport=i);let o=this.device.createCommandEncoder(),c=a.filter(p=>p.encodeCull(o,e));this.tubes?.encodeCompute(o);let l=o.beginRenderPass({colorAttachments:[s.colorAttachment(s.context.getCurrentTexture().createView())],depthStencilAttachment:s.depthAttachment()});Yu(l,e.viewport,this.canvas);let u=0,f=0;for(let p of a){let g=p.encodeDraws(l,e,n.get(p));u+=g.triangles,f+=g.draws}this.tubes?.counts.segments&&(u+=this.tubes.draw(l,e.matrix,performance.now()/1e3),f+=1),l.end(),this.device.queue.submit([o.finish()]);for(let p of c)p.readCullCounts();this.frameStats={triangles:Math.round(u),draws:f}}pick(e,r,s,a){let n=this.host.pickSerial.then(()=>this.performPick(e,r,s,a));return this.host.pickSerial=n.catch(()=>0),n}async performPick(e,r,s,a){let n=this.host;n.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s)));for(let c of this.renderers){if(c.occurrenceCount===0)continue;let l=a(c);$u(c,l),c.analytic&&(c.analytic.viewport=xo(e.viewport,this.canvas));let u=this.device.createCommandEncoder(),f=u.beginRenderPass({colorAttachments:[{view:n.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:n.depthAttachment(!0)});Yu(f,e.viewport,this.canvas),c.encodePick(f,e,l),f.end();let p=await n.readPick(u,i,o,c);if(p.kind==="analytic"||p.occurrenceIndex>=0){let g=p.occurrenceIndex-c.occurrenceBase;return{...p,occurrenceKey:g>=0?c.occurrenceKeys[g]??null:c.occurrenceKeys[0]??null,renderer:c,standIn:!!c.standIn}}}return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1}}gpuMemoryBytes(){let e=0;for(let r of this.renderers)e+=r.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[r,s]of this.assets){let a=s.gpuMemoryBreakdown();delete a.targets,e[r]=a}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=Oa({...this.lodThresholds,...e});for(let r of this.assets.values())r.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let r of this.renderers)if(r.occurrenceCount)for(let s of Object.keys(e))e[s]+=r.cullCounts[s]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}};function $u(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function xo(t,e){let r=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),s=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),a=Math.max(1,Math.min(e.width-r,Math.floor(t.width))),n=Math.max(1,Math.min(e.height-s,Math.floor(t.height)));return{x:r,y:s,width:a,height:n}}function Yu(t,e,r){let s=xo(e,r);t.setViewport(s.x,s.y,s.width,s.height,0,1),t.setScissorRect(s.x,s.y,s.width,s.height)}var Fv=`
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
}`,jv=`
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
}`,Lv=`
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
}`,Dv=`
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
}`,Uv=`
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
}`,zv=`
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
}`,Gv=`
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
}`,Kv=6.2,Vv=4.6,Hv=3.8,en=4*1024*1024,qv=Math.floor(en/6),Ju=qv*6,Za=512*1024,Qu=512*1024,Zu=96,Wv=96,Xv=18,ef=96*1024*1024,$v=2,sn=class t{static async create(e,r){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let a=await s.requestDevice(),n=await fetch(r,{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic manifest: ${n.status}`);let i=await n.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,r),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=Jv(await c.json());return new t(e,a,r,i,l)}constructor(e,r,s,a,n){this.canvas=e,this.device=r,this.manifestUrl=s,this.manifest=a,this.isNativeScene=a.schema==="prism.schematic_vector_a0",this.pages=a.pages||[],this.featuresByPage=n,this.featuresById=new Map;for(let g of Object.values(n))for(let b of g)this.featuresById.set(Number(b.id),b);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=r.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=r.createShaderModule({code:Fv});this.pagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=r.createShaderModule({code:jv});this.edgePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=r.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=r.createShaderModule({code:Lv});this.highlightPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=r.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=r.createShaderModule({code:Dv});this.netFlowPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=r.createBuffer({size:Qu*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(en),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(Qu),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let u=r.createShaderModule({code:Uv});this.vectorPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:u,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:u,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=r.createBuffer({size:en*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=r.createShaderModule({code:zv});this.imagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let p=r.createShaderModule({code:Gv});this.pickPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:p,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:p,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=r.createBuffer({size:Za*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=r.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=r.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=a.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let g of this.pages)this.createPageResource(g)}createSolidTexture(e){let r=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:r},new Uint8Array(e),{bytesPerRow:4},[1,1]),r}createPageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={page:e,uniform:r,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,s),this.updateBindGroup(s)}createImageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={path:e,uniform:r,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,s),this.updateBindGroup(s),s}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let r=this.imageResources.get(e)||this.createImageResource(e);if(r.loaded)return r;let s=`image:${e}`;if(this.loading.has(s))return this.loading.get(s);let a=(async()=>{try{let n=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic image ${e}: ${n.status}`);let i=await n.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),r.texture!==this.placeholder&&r.texture.destroy(),r.texture=c,r.loaded=!0,this.updateBindGroup(r)}finally{this.loading.delete(s)}return r})();return this.loading.set(s,a),a}createEdgeBuffer(){let e=new Map(this.pages.map(n=>[n.id,n])),r=[];for(let n of this.manifest.edges||[]){let i=e.get(n.source),o=e.get(n.target);!i||!o||r.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let s=new Float32Array(r);if(!s.length)return null;let a=this.device.createBuffer({size:s.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(a,0,s),{buffer:a,count:s.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==r||this.canvas.height!==s)&&(this.canvas.width=r,this.canvas.height=s),this.flowCanvas&&(this.flowCanvas.width!==r||this.flowCanvas.height!==s)&&(this.flowCanvas.width=r,this.flowCanvas.height=s)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let r=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),s=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(r,s)}pageNativeDetailThresholds(e){let r=this.nativeDetailThresholds.get(e.id);if(r)return r;let s=Math.max(1,e.sourceWidthMm||e.widthMm),a=Math.max(1,e.sourceHeightMm||e.heightMm),n=s*a,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,n),o=me(1-i*72,.84,1.08),c=me(Math.sqrt(Math.max(s,a)/Math.max(1,Math.min(s,a)))/1.18,.92,1.14),l=me(Kv*o*c,5,7.4),u={enter:l,exit:me(Math.min(l-1.2,Vv*o),3.8,l-.7),prefetch:me(Math.min(l-2,Hv*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,u),u}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let r=this.pageSourcePixelsPerMm(e),s=this.nativeDetailState.get(e.id)===!0,a=this.pageNativeDetailThresholds(e),n=s?a.exit:a.enter,i=r>=n;return i!==s&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let r=this.vectorChunks.get(e.id);return!r?.loaded||!r.segments?.length&&!r.fills?.length?!1:this.visibleNativeImagesReady(e,r)}visibleNativeImagesReady(e,r){if(!r?.images?.length)return!0;let s=this.sourceViewportBounds(e,4),a=!0;for(let n of r.images){if(!Tt(n.bounds,s))continue;(this.imageResources.get(n.path)||this.createImageResource(n.path)).loaded||(a=!1,this.loadImageTexture(n.path).catch(()=>{}))}return a}visiblePages(){let e=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2,s=this.center[0]-e,a=this.center[0]+e,n=this.center[1]-r,i=this.center[1]+r;return this.pages.filter(o=>o.worldX+o.widthMm>=s&&o.worldX<=a&&o.worldY+o.heightMm>=n&&o.worldY<=i)}worldViewportBounds(e=0){let r=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2;return[this.center[0]-r-e,this.center[1]-s-e,this.center[0]+r+e,this.center[1]+s+e]}sourceViewportBounds(e,r=2.5){let s=this.worldViewportBounds(this.scale*8),a=(s[0]-e.worldX)/e.widthMm*e.sourceWidthMm-r,n=(s[1]-e.worldY)/e.heightMm*e.sourceHeightMm-r,i=(s[2]-e.worldX)/e.widthMm*e.sourceWidthMm+r,o=(s[3]-e.worldY)/e.heightMm*e.sourceHeightMm+r;return[Math.max(-r,Math.min(a,i)),Math.max(-r,Math.min(n,o)),Math.min(e.sourceWidthMm+r,Math.max(a,i)),Math.min(e.sourceHeightMm+r,Math.max(n,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(s.setPipeline(this.edgePipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.edgeBuffer.buffer),s.draw(this.edgeBuffer.count)),s.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),u=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=u||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),s.setBindGroup(0,o.bindGroup),s.draw(6);let p=me(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<p*.82&&this.loadPageTexture(i,p).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(s,e),this.drawVisibleVectors(s,e);let a=this.writeNetTrackingOverlay();a&&!this.flowContext&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(a));let n=this.writeNetHighlights(e);return n&&(s.setPipeline(this.highlightPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.highlightBuffer),s.draw(n)),s.end(),this.device.queue.submit([r.finish()]),this.renderFlowOverlay(a),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(e)),s.end(),this.device.queue.submit([r.finish()])}drawVisibleImages(e,r){if(!this.isNativeScene)return;let s=!1;for(let a of r){if(this.domDetailPageIds.has(a.id)||!this.pageNativeDetailReady(a))continue;let n=this.vectorChunks.get(a.id);if(!n?.images?.length)continue;let i=this.sourceViewportBounds(a,4);for(let o of n.images){if(!Tt(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(a,[o.xMm,o.yMm]),u=o.worldSize||this.sourceSizeToWorld(a,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=u[0],f[3]=u[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),s||(e.setPipeline(this.imagePipeline),s=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,r){if(!this.isNativeScene)return 0;let s=this.vectorScratch,a=0,n=0,i=0,o=0,c=!1,l=()=>{if(!a)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:en*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,s,0,a),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let p=Math.floor(a/6);e.setVertexBuffer(0,f),e.draw(p),i+=p,o+=1,a=0},u=f=>f>Ju||f>s.length?(n+=1,!1):((a+f>Ju||a+f>s.length)&&l(),!0);for(let f of r){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let p=this.vectorChunks.get(f.id);if(!p?.segments?.length&&!p?.fills?.length||!this.pageNativeDetailReady(f))continue;p.lastUsedFrame=this.frameSerial;let g=this.sourceViewportBounds(f),b=rf(p.spatial,g);for(let d of b.fills){if(!Tt(d.bounds,g)||!u(18))continue;let m=this.featuresById.get(d.featureId),h=this.activeNetUid&&m?.netUid===this.activeNetUid,w=this.selectedFeatureId===d.featureId?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&ys(m)?of(m,d.kind,d.color):So(m,d.kind,d.color),v=d.worldPoints||d.points.map(x=>this.sourceToWorld(f,x));a=px(s,a,v[0],v[1],v[2],w)}for(let d of b.segments){if(!Tt(d.bounds,g))continue;let m=this.featuresById.get(d.featureId),h=this.activeNetUid&&m?.netUid===this.activeNetUid,y=this.selectedFeatureId===d.featureId,w=y?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&ys(m)?of(m,d.kind,d.color):So(m,d.kind,d.color),v=this.segmentWorldWidth(f,d,m,h||y);for(let x of this.visibleSegmentParts(f,d,m)){if(!u(36))continue;let T=x.worldA||this.sourceToWorld(f,x.a),S=x.worldB||this.sourceToWorld(f,x.b);a=hx(s,a,T,S,v,w)}}}return l(),this.truncatedVectorCount=n,this.vectorTruncated=n>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let r=[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,s=Math.max(0,$v-r);if(!s)return;let a=e.filter(n=>!this.domDetailPageIds.has(n.id)).filter(n=>this.pageHasNativeDetail(n)&&this.pageSourcePixelsPerMm(n)>=this.pageNativeDetailThresholds(n).prefetch).filter(n=>!this.vectorChunks.get(n.id)?.loaded&&!this.vectorChunks.get(n.id)?.promise).sort((n,i)=>{let o=Math.hypot(n.worldX+n.widthMm/2-this.center[0],n.worldY+n.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let n of a)if(this.loadPageVectors(n).catch(()=>{}),s-=1,!s)break}featurePrimitiveBounds(e,r){let s=this.vectorChunks.get(e.id);if(!s?.segments?.length&&!s?.fills?.length)return null;let a=[],n=[];for(let i of s.segments||[])i.featureId===r&&(a.push(i.a[0],i.b[0]),n.push(i.a[1],i.b[1]));for(let i of s.fills||[])if(i.featureId===r)for(let o of i.points||[])a.push(o[0]),n.push(o[1]);return a.length?[Math.min(...a),Math.min(...n),Math.max(...a),Math.max(...n)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let r=(this.featuresByPage[e.id]||[]).filter(s=>s?.kind==="symbol_body"&&s.boundsMm&&!String(s.sourceId||"").includes(":overplot")).map(s=>{let a=this.featurePrimitiveBounds(e,s.id)||s.boundsMm;return[a[0]-.02,a[1]-.02,a[2]+.02,a[3]+.02]}).filter(s=>{let a=s[2]-s[0],n=s[3]-s[1];return Math.max(a,n)<=12&&a*n<=80});return this._symbolClipBounds.set(e.id,r),r}visibleSegmentParts(e,r,s){if(r._visibleParts)return r._visibleParts;let a=String(s?.kind||""),n=String(s?.semanticRole||"");if(a!=="wire"&&n!=="wire")return r._visibleParts=[r],r._visibleParts;let i=[r];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...mx(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=Br(e,o.a),o.worldB=Br(e,o.b);return r._visibleParts=i,r._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),r=String(this.selectedFeatureKey||""),s=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===r&&this.netTrackingCache?.selectedSourceId===s)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let a=new Map(this.pages.map(b=>[b.id,b])),n=this.manifest.netToPages?.[this.activeNetUid]||[],i=n.length?n.map(b=>a.get(b)).filter(Boolean):this.pages.filter(b=>b.netUids?.includes(this.activeNetUid)),o=new Map;for(let b of i.slice(0,Wv)){let d=this.netTrackingAnchorsForPage(b);d.length&&o.set(b.id,d)}let c=[],l=[];for(let[b,d]of o){let m=af(lx(d),"intrasheet",b);c.push(...m),l.push(...m)}let u=[...o.entries()].map(([b,d])=>dx(a.get(b),d,{featureId:e,stableKey:r,sourceId:s})).filter(Boolean);c.push(...af(u,"intersheet",""));let f=l.map((b,d)=>({...b,intrasheetIndex:d})),p=0,g=c.map((b,d)=>{if(b.type!=="intrasheet")return{...b,id:d};let m=p;return p+=1,{...b,id:d,intrasheetIndex:m}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:r,selectedSourceId:s,anchorsByPage:o,segments:g,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let r=this.featuresByPage[e.id]||[],s=[];for(let a of r){if(a.netUid!==this.activeNetUid||!a.boundsMm||!ox(a))continue;let n=a.boundsMm,i=[(n[0]+n[2])/2,(n[1]+n[3])/2],o=this.sourceToWorld(e,i);s.push({pageId:e.id,featureId:Number(a.id||0),stableKey:String(a.stableKey||""),sourceId:String(a.sourceId||a.sourceUid||a.objectId||""),kind:a.kind||a.semanticRole||"",source:i,world:o,bounds:n,priority:cx(a)})}return s.sort((a,n)=>n.priority-a.priority||a.source[1]-n.source[1]||a.source[0]-n.source[0]),s}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let r=this.worldViewportBounds(this.scale*96),s=this.netFlowScratch,a=0,n=0;for(let i of e.segments){if(!Tt(nf(i),r))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,u=bx(s,a,i.a,i.b,c*this.scale,l,n,this.scale);if(u!==a&&(a=u,n+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),a+24>s.length))break}return a?(this.device.queue.writeBuffer(this.netFlowBuffer,0,s,0,a),this.lastNetFlowVertices=a/4,a/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let r=this.netTrackingSegments();if(!r.intrasheetSegments.length)return null;let s=r.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+s)%s;let a=r.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!a)return null;let n=nf(a,14*this.scale);return this.center=[(n[0]+n[2])/2,(n[1]+n[3])/2],this.scale=Math.max((n[2]-n[0])/Math.max(1,this.canvas.width*.36),(n[3]-n[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:a.pageId,segment:a}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let r=this.highlightScratch,s=0,a=0;for(let n of e){let i=this.sourceViewportBounds(n,5);for(let o of this.featuresByPage[n.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Tt(o.boundsMm,i))continue;let c=this.featureWorldBounds(n,o.boundsMm);if(s+16>r.length){a+=1;continue}r[s++]=c[0],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[3],r[s++]=c[2],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[1]}}return this.truncatedHighlightCount=a,s?(this.device.queue.writeBuffer(this.highlightBuffer,0,r,0,s),s/2):0}featureWorldBounds(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm,e.worldX+r[2]/e.sourceWidthMm*e.widthMm,e.worldY+r[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,r,s){return[r/e.sourceWidthMm*e.widthMm,s/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let r=this.vectorChunks.get(e.id);if(r?.loaded)return r;if(r?.promise)return r.promise;let s=(async()=>{try{let a=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!a.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${a.status}`);let n=await a.json(),i=Qv(n.primitives||[]);Zv(e,i);let c=JSON.stringify(n).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:ix(i),unsupported:n.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(a){let n=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:n.count+1,message:a?.message||String(a)}),this.vectorChunks.delete(e.id),a}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:s,segments:[]}),s}evictVectorChunks(e){if(this.residentVectorBytes<=ef)return;let r=new Set(e.map(a=>a.id)),s=[...this.vectorChunks.entries()].filter(([,a])=>a?.loaded).filter(([a])=>!r.has(a)&&a!==this.selectedPageId).sort((a,n)=>(a[1].lastUsedFrame||0)-(n[1].lastUsedFrame||0));for(let[a,n]of s)if(this.vectorChunks.delete(a),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(n.bytes||0)),this.residentVectorBytes<=ef*.82)break}stats(){let e=this.visiblePages(),r=e.map(a=>this.pageSourcePixelsPerMm(a)),s=e.map(a=>this.pageNativeDetailThresholds(a).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(a=>a?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...r)||0).toFixed(2)),nativeThresholdPxPerMm:Number((s.length?Math.min(...s):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,r){let s=`${e.id}:${r}`;if(this.loading.has(s))return this.loading.get(s);let a=this.pageResources.get(e.id);if(!a||a.textureWidth>=r)return;let n=(async()=>{if(!a.svgBlob){let c=await fetch(new URL(Yv(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);a.svgBlob=await c.blob(),this.downloadedBytes+=a.svgBlob.size}let i=a.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),a.textureWidth>=r)return;let l=Math.max(64,Math.round(r*e.heightMm/e.widthMm)),u=new OffscreenCanvas(r,l),f=u.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,r,l),f.drawImage(c,0,0,r,l);let p=await createImageBitmap(u),g=this.device.createTexture({size:[r,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:p},{texture:g},[r,l]),p.close(),a.texture!==this.placeholder&&a.texture.destroy(),a.texture=g,a.textureWidth=r,this.updateBindGroup(a)}finally{URL.revokeObjectURL(o),this.loading.delete(s)}})();return this.loading.set(s,n),n}preloadOverview(){let e=[...this.pages],r=async()=>{for(;e.length;){let s=e.shift();await this.loadPageTexture(s,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},r))}screenToWorld(e,r){let s=this.canvas.getBoundingClientRect(),a=(e-s.left)*this.canvas.width/s.width,n=(r-s.top)*this.canvas.height/s.height;return[this.center[0]+(a-this.canvas.width/2)*this.scale,this.center[1]+(n-this.canvas.height/2)*this.scale]}worldToScreen(e,r){let s=this.canvas.clientWidth/this.canvas.width,a=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*s,((r-this.center[1])/this.scale+this.canvas.height/2)*a]}hitPage(e,r){let[s,a]=this.screenToWorld(e,r);return[...this.pages].reverse().find(n=>s>=n.worldX&&s<=n.worldX+n.widthMm&&a>=n.worldY&&a<=n.worldY+n.heightMm)||null}async pickFeature(e,r){if(!this.isNativeScene)return this.hitFeature(e,r);let s=this.hitPage(e,r);if(!s)return null;if(!this.pageHasNativeDetail(s))return this.hitFeature(e,r);await this.loadPageVectors(s);let a=await this.gpuPickFeature(s,e,r);return a&&!ms(a)?{page:s,feature:a,source:this.clientToSource(s,e,r),native:!0,gpu:!0}:this.hitFeature(e,r)}hitFeature(e,r){let s=this.hitPage(e,r);if(!s)return null;let[a,n]=this.clientToSource(s,e,r),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*s.sourceWidthMm/s.widthMm),o=this.hitResidentVectorFeature(s,a,n,i);if(o)return{page:s,feature:o,source:[a,n],native:!0};let c=this.hitSymbolInterior(s,a,n);if(c)return{page:s,feature:c,source:[a,n],native:!0,interior:!0};let l=(this.featuresByPage[s.id]||[]).filter(u=>{if(ms(u))return!1;let f=u.boundsMm;return f&&a>=f[0]-i&&a<=f[2]+i&&n>=f[1]-i&&n<=f[3]+i}).map(u=>({feature:u,priority:gs(u),area:Math.max(1e-4,(u.boundsMm[2]-u.boundsMm[0])*(u.boundsMm[3]-u.boundsMm[1]))})).sort((u,f)=>f.priority-u.priority||u.area-f.area);return{page:s,feature:l[0]?.feature||null,source:[a,n]}}hitSymbolInterior(e,r,s){let a=null;for(let n of this.featuresByPage[e.id]||[]){let i=String(n?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(n?.sourceId||"").includes(":overplot"))continue;let o=n.boundsMm;if(!o||r<o[0]||r>o[2]||s<o[1]||s>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!a||l<a.score)&&(a={feature:n,score:l})}return a?.feature||null}clientToSource(e,r,s){let[a,n]=this.screenToWorld(r,s);return[(a-e.worldX)/e.widthMm*e.sourceWidthMm,(n-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let r=new ArrayBuffer(Za*12),s=new DataView(r),a=0,n=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],u=rf(o.spatial,l);for(let f of u.images){if(!Tt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||ms(p)||n.push({page:i,image:f,feature:p,priority:gs(p)-5})}for(let f of u.fills){if(!Tt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||ms(p)||n.push({page:i,fill:f,feature:p,priority:gs(p)-2})}for(let f of u.segments){if(!Tt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||ms(p)||n.push({page:i,segment:f,feature:p,priority:gs(p)})}}n.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:u}of n){if(a+6>Za)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),p=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),g=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);a=Eo(s,a,f,p,g,l.featureId),a=Eo(s,a,g,p,b,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(p=>this.sourceToWorld(i,p));a=Eo(s,a,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,u,!1),this.scale*7);for(let p of this.visibleSegmentParts(i,o,u)){if(a+6>Za)break;let g=p.worldA||this.sourceToWorld(i,p.a),b=p.worldB||this.sourceToWorld(i,p.b);a=yx(s,a,g,b,f,o.featureId)}}}return a?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,r,0,a*12),a):0}async gpuPickFeature(e,r,s){if(this.pickPending)return null;let a=this.clientToSource(e,r,s);this._pickSourcePointByPage=new Map([[e.id,a]]);let n=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!n)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((r-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((s-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),u=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});u.setPipeline(this.pickPipeline),u.setBindGroup(0,this.edgeBindGroup),u.setVertexBuffer(0,this.pickVertexBuffer),u.draw(n),u.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,r,s,a){if(!this.isNativeScene)return null;let n=this.vectorChunks.get(e.id);if(!n?.loaded)return null;let i=null;for(let o of n.segments){let c=this.featuresById.get(o.featureId),l=Math.max(a,(o.widthMm||0)*.5+a*.45);if(c)for(let u of this.visibleSegmentParts(e,o,c)){let f=gx([r,s],u.a,u.b);if(f>l)continue;let p=f-gs(c)*.025+(ys(c)?0:8);(!i||p<i.score)&&(i={feature:c,score:p})}}return i?.feature||null}segmentWorldWidth(e,r,s,a){let n=(r.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(n,this.scale*fx(s,r.kind,a))}pan(e,r){let s=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*s,this.center[1]-=r*this.scale*s}zoom(e,r,s){let a=this.screenToWorld(r,s);this.scale=me(this.scale*Math.exp(e*.0015),.015,16);let n=this.screenToWorld(r,s);this.center[0]+=a[0]-n[0],this.center[1]+=a[1]-n[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function Yv(t){return t.thumbnail?.path||t.svg}function Jv(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(s=>[Number(s.id),s])),r={};for(let[s,a]of Object.entries(t.pages||{}))r[s]=a.map(n=>e.get(Number(n))).filter(Boolean);return r}return t.pages||{}}function Qv(t){let e=[],r=[],s=[];for(let a of t){let n=Number(a.featureId||0);if(!n)continue;if(a.kind==="plotimage"&&a.image?.path){let y=a.xMm||0,w=a.yMm||0,v=a.widthMm||0,x=a.heightMm||0;s.push({featureId:n,kind:a.kind,xMm:y,yMm:w,widthMm:v,heightMm:x,bounds:[y,w,y+v,w+x],path:a.image.path});continue}let i=String(a.semanticRole||""),o=a.radiusMm||a.diameterMm/2||0,c=String(a.fill||"").toUpperCase()==="FILLED_SHAPE",l=a.widthMm||a.pen_widthMm||(i==="junction"?.08:.15),u=String(a.lineStyle||a.line_style||"DEFAULT").toUpperCase(),f=a.color||a.strokeColor||a.style?.color||"",p=a.fillColor||a.color||a.style?.color||"",g=(y,w)=>ax(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:u,color:f},y,w),b=a.x1Mm,d=a.y1Mm,m=a.x2Mm,h=a.y2Mm;if(a.trianglesMm?.length){for(let y of a.trianglesMm)Array.isArray(y)&&y.length===3&&r.push({featureId:n,kind:a.kind,color:p,points:y,bounds:cf(y)});if(a.pointsMm?.length>=2){for(let y=1;y<a.pointsMm.length;y+=1)g(a.pointsMm[y-1],a.pointsMm[y]);sf(a)&&g(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}}else if(a.pointsMm?.length>=2){c&&a.pointsMm.length>=3&&sx(r,n,a.kind,a.pointsMm,p);for(let y=1;y<a.pointsMm.length;y+=1)g(a.pointsMm[y-1],a.pointsMm[y]);sf(a)&&g(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}else if(a.polylinesMm?.length){for(let y of a.polylinesMm)if(!(!Array.isArray(y)||y.length<2))for(let w=1;w<y.length;w+=1)g(y[w-1],y[w])}else if(Number.isFinite(b)&&Number.isFinite(d)&&Number.isFinite(m)&&Number.isFinite(h))a.kind==="rect"?(c&&tx(r,n,a.kind,[b,d,m,h],p),g([b,d],[m,d]),g([m,d],[m,h]),g([m,h],[b,h]),g([b,h],[b,d])):g([b,d],[m,h]);else if(Number.isFinite(a.cxMm)&&Number.isFinite(a.cyMm)){let y=a.radiusMm||a.diameterMm/2||.4;c&&rx(r,n,a.kind,[a.cxMm,a.cyMm],y,p),nx(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:u,color:f},[a.cxMm,a.cyMm],y)}else if(a.contoursMm?.length){for(let y of a.contoursMm)if(!(!Array.isArray(y)||y.length<2)){for(let w=1;w<y.length;w+=1)g(y[w-1],y[w]);g(y[y.length-1],y[0])}}else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)?(g([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),g([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm])):g([a.start_xMm,a.start_yMm],[a.end_xMm,a.end_yMm]);else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))g([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),g([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm]);else if(a.boundsMm&&a.kind!=="text"){let[y,w,v,x]=a.boundsMm;g([y,w],[v,w]),g([v,w],[v,x]),g([v,x],[y,x]),g([y,x],[y,w])}}return{segments:e,fills:r,images:s}}function Zv(t,e){for(let r of e.segments||[])r.worldA=Br(t,r.a),r.worldB=Br(t,r.b);for(let r of e.fills||[])r.worldPoints=r.points.map(s=>Br(t,s));for(let r of e.images||[])r.worldOrigin=Br(t,[r.xMm,r.yMm]),r.worldSize=ex(t,r.widthMm,r.heightMm)}function Br(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function ex(t,e,r){return[e/t.sourceWidthMm*t.widthMm,r/t.sourceHeightMm*t.heightMm]}function tx(t,e,r,s,a){let[n,i,o,c]=s;t.push({featureId:e,kind:r,color:a,points:[[n,i],[o,i],[n,c]],bounds:[n,i,o,c]},{featureId:e,kind:r,color:a,points:[[n,c],[o,i],[o,c]],bounds:[n,i,o,c]})}function rx(t,e,r,s,a,n){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:r,color:n,points:[s,[s[0]+Math.cos(c)*a,s[1]+Math.sin(c)*a],[s[0]+Math.cos(l)*a,s[1]+Math.sin(l)*a]],bounds:[s[0]-a,s[1]-a,s[0]+a,s[1]+a]})}}function sx(t,e,r,s,a){let n=s[0],i=cf(s);for(let o=2;o<s.length;o+=1)t.push({featureId:e,kind:r,color:a,points:[n,s[o-1],s[o]],bounds:i})}function ax(t,e,r,s){let a=tf(r,s,e.widthMm||.15),n=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(n)){t.push({...e,a:r,b:s,bounds:a});return}let i=s[0]-r[0],o=s[1]-r[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,u=o/c,f=Math.max(e.widthMm*4,.45),p=n.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],g=0,b=0;for(;g<c;){let d=Math.min(p[b%p.length],c-g);if(b%2===0){let m=[r[0]+l*g,r[1]+u*g],h=[r[0]+l*(g+d),r[1]+u*(g+d)];t.push({...e,a:m,b:h,bounds:tf(m,h,e.widthMm||.15)})}g+=d,b+=1}}function nx(t,e,r,s){for(let n=0;n<32;n+=1){let i=n/32*Math.PI*2,o=(n+1)/32*Math.PI*2;t.push({...e,a:[r[0]+Math.cos(i)*s,r[1]+Math.sin(i)*s],b:[r[0]+Math.cos(o)*s,r[1]+Math.sin(o)*s],bounds:[r[0]-s,r[1]-s,r[0]+s,r[1]+s]})}}function cf(t,e=0){let r=1/0,s=1/0,a=-1/0,n=-1/0;for(let i of t||[])r=Math.min(r,i[0]),s=Math.min(s,i[1]),a=Math.max(a,i[0]),n=Math.max(n,i[1]);return Number.isFinite(r)?[r-e,s-e,a+e,n+e]:[0,0,0,0]}function tf(t,e,r=0){let s=Math.max(.05,r*.5);return[Math.min(t[0],e[0])-s,Math.min(t[1],e[1])-s,Math.max(t[0],e[0])+s,Math.max(t[1],e[1])+s]}function Tt(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function ix(t){let e={cellSize:Xv,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let r of e.segments)ko(e,"segments",r);for(let r of e.fills)ko(e,"fills",r);for(let r of e.images)ko(e,"images",r);return e}function ko(t,e,r){let s=r.bounds;if(!s)return;let a=Math.floor(s[0]/t.cellSize),n=Math.floor(s[2]/t.cellSize),i=Math.floor(s[1]/t.cellSize),o=Math.floor(s[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let u=`${l}:${c}`,f=t.cells.get(u);f||(f={segments:[],fills:[],images:[]},t.cells.set(u,f)),f[e].push(r)}}function rf(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let r=t.queryId,s={segments:[],fills:[],images:[]},a=Math.floor(e[0]/t.cellSize),n=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let u=t.cells.get(`${l}:${c}`);u&&(Mo(u.segments,s.segments,r,"segments"),Mo(u.fills,s.fills,r,"fills"),Mo(u.images,s.images,r,"images"))}return s}function Mo(t,e,r,s){let a=`_${s}QueryId`;for(let n of t)n[a]!==r&&(n[a]=r,e.push(n))}function sf(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let s=t.pointsMm||[];if(s.length>=3){let a=s[0],n=s[s.length-1];return Math.hypot(a[0]-n[0],a[1]-n[1])<1e-6}return!1}function ys(t){return!!t?.netUid}function ox(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||r==="label"||r==="global_label"||r==="hierarchical_label"}function cx(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="global_label"||r==="global_label"?130:e==="hierarchical_label"||r==="hierarchical_label"?125:e==="label"||r==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function lx(t){if(t.length<=Zu)return t;let e=t.slice(0,Zu);return e.sort((r,s)=>r.source[1]-s.source[1]||r.source[0]-s.source[0]),e}function dx(t,e,r={}){if(!t||!e?.length)return null;let s=r.featureId||r.stableKey||r.sourceId?e.find(l=>r.featureId&&Number(l.featureId||0)===Number(r.featureId)||r.stableKey&&l.stableKey===r.stableKey||r.sourceId&&l.sourceId===r.sourceId):null;if(s)return{...s,kind:"selected-net-occurrence",priority:200};let a=e.filter(l=>l.priority>=118).slice(0,16),n=a.length?a:e.slice(0,16),i=0,o=0;for(let l of n)i+=l.world[0],o+=l.world[1];let c=[i/n.length,o/n.length];return{pageId:t.id,featureId:n[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function af(t,e,r){if(!t||t.length<2)return[];let s=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),a=[],n=s.shift();for(;s.length;){let i=0,o=1/0;for(let l=0;l<s.length;l+=1){let u=s[l],f=Math.hypot(u.world[0]-n.world[0],u.world[1]-n.world[1]);f<o&&(o=f,i=l)}let c=s.splice(i,1)[0];a.push({type:e,pageId:r||n.pageId||c.pageId||"",a:n.world,b:c.world,sourceFeatureIds:[n.featureId,c.featureId].filter(Boolean)}),n=c}return a}function nf(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function gs(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"")||e;return s==="pin_number"||s==="pin_name"?120:s==="pin_body"||e==="pin"?110:s==="symbol_reference"||s==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:s==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(s).includes("text")?24:10}function ms(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&r==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let s=t.boundsMm||[];return s[2]-s[0]>150&&s[3]-s[1]>120}return!1}function ux(t){if(!t||typeof t!="string")return null;let r=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!r)return null;let s=r[1],a=r[2]??"ff";return[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255,parseInt(a,16)/255]}function So(t,e,r=""){let s=ux(r||t?.color||"");return t?.kind==="dnp_marker"?s||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:s||(t?.dnp?[.5,.52,.54,.56]:ys(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function of(t,e,r=""){let s=So(t,e,r);return[s[0]*.72,s[1]*.72,s[2]*.72,Math.min(s[3],.38)]}function fx(t,e,r){return r?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:ys(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function tn(t,e,r,s){return t[e++]=r[0],t[e++]=r[1],t[e++]=s[0],t[e++]=s[1],t[e++]=s[2],t[e++]=s[3],e}function hx(t,e,r,s,a,n){let i=lf(r,s,a);if(!i)return e;for(let o of i)e=tn(t,e,o,n);return e}function px(t,e,r,s,a,n){return e=tn(t,e,r,n),e=tn(t,e,s,n),e=tn(t,e,a,n),e}function Cr(t,e,r,s,a){return t[e++]=r[0],t[e++]=r[1],t[e++]=s,t[e++]=a,e}function bx(t,e,r,s,a,n,i,o){let c=s[0]-r[0],l=s[1]-r[1],u=Math.hypot(c,l);if(u<1e-6||e+24>t.length)return e;let f=a*.5,p=c/u,b=-(l/u)*f,d=p*f,m=[r[0]+b,r[1]+d],h=[r[0]-b,r[1]-d],y=[s[0]+b,s[1]+d],w=[s[0]-b,s[1]-d],v=i+u/Math.max(o,1e-6);return e=Cr(t,e,m,i,n),e=Cr(t,e,h,i,n),e=Cr(t,e,y,v,n),e=Cr(t,e,y,v,n),e=Cr(t,e,h,i,n),e=Cr(t,e,w,v,n),e}function lf(t,e,r){let s=e[0]-t[0],a=e[1]-t[1],n=Math.hypot(s,a);if(n<1e-6)return null;let i=r*.5,o=s/n*i,c=a/n*i,l=-a/n*i,u=s/n*i,f=[t[0]-o,t[1]-c],p=[e[0]+o,e[1]+c],g=[f[0]+l,f[1]+u],b=[f[0]-l,f[1]-u],d=[p[0]+l,p[1]+u],m=[p[0]-l,p[1]-u];return[g,b,d,d,b,m]}function gx(t,e,r){let s=r[0]-e[0],a=r[1]-e[1],n=s*s+a*a||1,i=me(((t[0]-e[0])*s+(t[1]-e[1])*a)/n,0,1),o=e[0]+s*i,c=e[1]+a*i;return Math.hypot(t[0]-o,t[1]-c)}function mx(t,e){let[r,s,a,n]=e,[i,o]=t.a,[c,l]=t.b,u=1e-6,f=(p,g)=>({...t,a:p,b:g});if(Math.abs(o-l)<=u){let p=o;if(p<s-u||p>n+u)return[t];let g=Math.min(i,c),b=Math.max(i,c),d=Math.max(g,r),m=Math.min(b,a);if(m<=d+u)return[t];let h=[],y=i<=c;if(g<d-u){let w=y?[g,p]:[d,p],v=y?[d,p]:[g,p];h.push(f(w,v))}if(m<b-u){let w=y?[m,p]:[b,p],v=y?[b,p]:[m,p];h.push(f(w,v))}return h}if(Math.abs(i-c)<=u){let p=i;if(p<r-u||p>a+u)return[t];let g=Math.min(o,l),b=Math.max(o,l),d=Math.max(g,s),m=Math.min(b,n);if(m<=d+u)return[t];let h=[],y=o<=l;if(g<d-u){let w=y?[p,g]:[p,d],v=y?[p,d]:[p,g];h.push(f(w,v))}if(m<b-u){let w=y?[p,m]:[p,b],v=y?[p,b]:[p,m];h.push(f(w,v))}return h}return[t]}function rn(t,e,r,s){let a=e*12;t.setFloat32(a,r[0],!0),t.setFloat32(a+4,r[1],!0),t.setUint32(a+8,s,!0)}function yx(t,e,r,s,a,n){let i=lf(r,s,a);if(!i)return e;for(let o of i)rn(t,e,o,n),e+=1;return e}function Eo(t,e,r,s,a,n){return rn(t,e,r,n),rn(t,e+1,s,n),rn(t,e+2,a,n),e+3}function wx(t,e){let r=Array.isArray(t?.layerIds)?t.layerIds:[];if(r.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(r=[t.startLayerId,t.endLayerId]),r.length<2&&t?.layerMask!=null)try{let s=BigInt(String(t.layerMask));r=e.filter((a,n)=>(s&1n<<BigInt(n))!==0n).map(a=>a.id)}catch{r=[]}return r}function vx(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let r=String(t?.sourceUid||"");return r?`source:${r}`:""}function df(t,e){let r=new Map(t.map((o,c)=>[Number(o.id),c])),s=new Map(t.map(o=>[Number(o.id),o])),a=new Map,n=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=vx(o);if(c){if(n.has(c))continue;n.add(c)}let l=[...new Set(wx(o,t).map(Number))].filter(w=>r.has(w)).sort((w,v)=>r.get(w)-r.get(v));if(l.length<2)continue;let u=l[0],f=l[l.length-1],p=r.get(u),g=r.get(f),b=p===0,d=g===t.length-1,m=b&&d?"thru":b||d?"blind":"buried";i[m]+=1;let h=`${u}:${f}:${m}`,y=a.get(h);if(y){y.count+=1;continue}a.set(h,{startId:u,endId:f,startName:s.get(u)?.name||String(u),endName:s.get(f)?.name||String(f),startIndex:p,endIndex:g,type:m,count:1})}return{counts:i,spans:[...a.values()]}}var ws="http://www.w3.org/2000/svg";var xx=new Set(["script","foreignobject","iframe","object","embed"]),kx=new Set(["href","xlink:href"]),Mx=1,Ex=18,Sx=8,on=class t{static create(e,r,s,a,n={}){return new t(e,r,s,a,n)}constructor(e,r,s,a,n){this.host=e,this.manifestUrl=r,this.manifest=s,this.featuresByPage=a||{},this.callbacks=n,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=Mx,this.maxCachedSvgPages=Ex,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=pf(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=pf(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let r=performance.now(),s=await Promise.allSettled((e||[]).slice(0,Sx).map(a=>this.loadSvgTemplate(a)));this.lastStats.preloadedPages=s.filter(a=>a.status==="fulfilled"&&a.value).length,this.lastStats.preloadMs=performance.now()-r,this.updateCacheStats()}syncWorldPages(e,r,s={}){if(!r)return;this.installWorldHandlers(r);let a=(e||[]).slice(0,s.maxMountedPages||this.maxMountedWorldPages),n=new Set(a.map(i=>i.id));for(let[i,o]of this.mountedPages)n.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of a){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,r);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&n.has(i.id)?this.positionWorldEntry(l,r):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(n),this.host.hidden=a.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(s.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let r=performance.now(),s=this.hasCachedSvg(e),a=await this.loadImportedSvg(e);if(!a)return null;let n=document.createElement("div");n.className="svg-dom-page svg-dom-world-page",n.dataset.pageId=e.id,n.append(a),this.host.append(n);let i=ff(a),o=hf(a),c=uf(a,e,this.featuresByPage[e.id]||[]),l={page:e,container:n,svg:a,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-r,lastUsed:++this.serial,warm:s};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((u,f)=>u+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((u,f)=>u+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(u=>[...u.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let r=await this.loadSvgTemplate(e);return r?r.cloneNode(!0):null}async loadSvgTemplate(e){let r=this.svgUrlForPage(e),s=this.svgCache.get(r);if(s?.template)return s.lastUsed=++this.serial,s.template;if(s?.promise)return s.promise;let a=performance.now(),n=(async()=>{let i=await fetch(r,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),u=l.documentElement;if(!u||u.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;Tx(l,r,e.id);let f=document.importNode(u,!0);f.classList.add("svg-dom-page-svg"),Cx(f);let p=this.svgCache.get(r)||{};return Object.assign(p,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-a,lastUsed:++this.serial}),this.svgCache.set(r,p),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(r,{promise:n,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),n}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,r){let{page:s,container:a}=e,[n,i]=r.worldToScreen(s.worldX,s.worldY),[o,c]=r.worldToScreen(s.worldX+s.widthMm,s.worldY+s.heightMm),l=Math.max(1,o-n),u=Math.max(1,c-i);a.style.transform=`translate3d(${n}px, ${i}px, 0)`,a.style.width=`${l}px`,a.style.height=`${u}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let r=this.host;r.oncontextmenu=s=>s.preventDefault(),r.onpointerdown=s=>{let a=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),i=s.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(s);this.worldDrag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!a&&(s.button===0||s.button===1||s.shiftKey),allowTextSelection:a},a||r.setPointerCapture(s.pointerId)},r.onpointermove=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let a=s.clientX-this.worldDrag.lastX,n=s.clientY-this.worldDrag.lastY;this.worldDrag.lastX=s.clientX,this.worldDrag.lastY=s.clientY,Math.hypot(s.clientX-this.worldDrag.startX,s.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(a,n)},r.onpointerup=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let a=this.worldDrag;if(this.worldDrag=null,a.allowTextSelection||r.releasePointerCapture(s.pointerId),a.button!==0||a.moved)return;let n=s.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,s);else{let i=this.featureAtEvent(s);i?this.selectFeature(i.entry,i.feature,s):this.callbacks.onBlank?.()}},r.ondblclick=s=>{let a=s.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(s),i=n?.entry||this.entryForPoint(s.clientX,s.clientY),o=a?this.selectionFromElement(a):n?this.selectionFromFeature(n.entry,n.feature):this.selected;bf(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!n&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},r.onwheel=s=>{s.preventDefault(),Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65?e.pan(-s.deltaX,-s.deltaY):e.zoom(s.deltaY,s.clientX,s.clientY)}}async focusPage(e,r={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return r.frame!==!1&&this.fitPage(),!0;let s=performance.now(),a=await this.loadImportedSvg(e);if(!a)return!1;let n=document.createElement("div");return n.className="svg-dom-page",n.append(a),this.host.replaceChildren(n),this.host.hidden=!1,this.container=n,this.svg=a,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=ff(a),this.selectionOverlay=hf(a),this.index=uf(a,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:a.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-s,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=r=>r.preventDefault(),e.onpointerdown=r=>{if(!this.active)return;let s=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),a=r.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(r);this.drag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!s&&(r.button===0||r.button===1||r.shiftKey),featureElement:a,allowTextSelection:s},s||e.setPointerCapture(r.pointerId)},e.onpointermove=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=r.clientX-this.drag.lastX,a=r.clientY-this.drag.lastY;this.drag.lastX=r.clientX,this.drag.lastY=r.clientY,Math.hypot(r.clientX-this.drag.startX,r.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=s,this.view.ty+=a,this.applyTransform())},e.onpointerup=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=this.drag;if(this.drag=null,s.allowTextSelection||e.releasePointerCapture(r.pointerId),s.button!==0||s.moved)return;let a=r.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,r);else{let n=this.featureAtEvent(r);n?this.selectFeature(n.entry,n.feature,r):this.callbacks.onBlank?.()}},e.ondblclick=r=>{let s=r.target.closest?.("[data-feature-key]"),a=s?null:this.featureAtEvent(r),n=s?this.selectionFromElement(s):a?this.selectionFromFeature(a.entry,a.feature):this.selected;bf(n)?this.callbacks.onOpenPage?.(n):n?.netUid?this.callbacks.onHighlightNet?.(n.netUid,n):!a&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=r=>{if(r.preventDefault(),!this.active)return;if(Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65){this.view.tx-=r.deltaX,this.view.ty-=r.deltaY,this.applyTransform();return}let s=this.host.getBoundingClientRect(),a=r.clientX-s.left,n=r.clientY-s.top,i=this.screenToSvg(a,n),o=Math.exp(-r.deltaY*.0016);this.view.scale=an(this.view.scale*o,.02,80),this.view.tx=a-i[0]*this.view.scale,this.view.ty=n-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,r){let s=performance.now(),a=this.selectionFromElement(e);if(this.setSelection(a),r){let n=this.host.getBoundingClientRect();a.anchor={x:r.clientX-n.left,y:r.clientY-n.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-s}selectFeature(e,r,s){let a=performance.now(),n=this.selectionFromFeature(e,r);if(this.setSelection(n),s){let i=this.host.getBoundingClientRect();n.anchor={x:s.clientX-i.left,y:s.clientY-i.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-a}selectionFromElement(e){let r=e.dataset.featureKey||"",s=this.entryForElement(e),a=s.index.featureByKey.get(r)||{};return this.selectionFromFeature(s,a,e)}selectionFromFeature(e,r,s=null){let a=r?.stableKey||s?.dataset?.featureKey||"",n=e?.page||this.activePage,i=r?.kind||s?.dataset?.role||s?.dataset?.primitive||"feature",o=r?.netUid||s?.dataset?.netUid||"",c=r?.netName||s?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",sheetName:r?.sheet_name||r?.sheetName||s?.dataset?.sheetName||r?.objectId||"",sheetFile:r?.sheet_file||r?.sheetFile||s?.dataset?.sheetFile||"",feature:r}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||s?.dataset?.pin?{kind:"pin",featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",pinNumber:r?.pinNumber||s?.dataset?.pin||"",pinName:r?.pinName||"",netUid:o,netName:c,feature:r}:i==="symbol_body"||i==="symbol_instance"||i==="component"||s?.dataset?.ref?{kind:"component",featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",netUid:o,netName:c,feature:r}:{kind:o?"feature":i,featureKey:a,sheetInstancePath:r?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:r}}setSelection(e){this.selected=e||null;for(let s of this.host.querySelectorAll(".prism-svg-selected"))s.classList.remove("prism-svg-selected");for(let s of this.host.querySelectorAll("[data-prism-overlay='selection']"))s.replaceChildren();let r=e?.featureKey||"";if(r){for(let s of this.entries()){for(let a of s.index.featureToElements.get(r)||[])a.classList.add("prism-svg-selected");this.drawSelectionOverlay(s,e)}for(let s of this.index.featureToElements.get(r)||[])s.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let r=performance.now();for(let s of this.entries())this.updateEntryHighlight(s);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-r;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-r}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let r=nn(e.svg,e.page),s=document.createElementNS(ws,"rect");s.setAttribute("x",String(r[0])),s.setAttribute("y",String(r[1])),s.setAttribute("width",String(r[2])),s.setAttribute("height",String(r[3])),s.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(s);let n=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of n){let o=Bx(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let s=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(s)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let r=this.entryForPoint(e.clientX,e.clientY);if(!r)return null;let s=this.clientToSvg(r,e.clientX,e.clientY);if(!s)return null;let a=Math.max(.18,5*Px(r)),i=r.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&yf(o)).filter(o=>s[0]>=(o.domBoundsMm||o.boundsMm)[0]-a&&s[0]<=(o.domBoundsMm||o.boundsMm)[2]+a&&s[1]>=(o.domBoundsMm||o.boundsMm)[1]-a&&s[1]<=(o.domBoundsMm||o.boundsMm)[3]+a).map(o=>({feature:o,priority:jx(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:r,feature:i,point:s}:null}entryForPoint(e,r){for(let s of[...this.entries()].reverse()){let a=s.container.getBoundingClientRect();if(e>=a.left&&e<=a.right&&r>=a.top&&r<=a.bottom)return s}if(this.container){let s=this.container.getBoundingClientRect();if(e>=s.left&&e<=s.right&&r>=s.top&&r<=s.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,r,s){if(!e?.container||!e?.svg||!e?.page)return null;let a=e.container.getBoundingClientRect();if(!a.width||!a.height)return null;let n=nn(e.svg,e.page);return[n[0]+(r-a.left)/a.width*n[2],n[1]+(s-a.top)/a.height*n[3]]}drawSelectionOverlay(e,r){if(!e?.selectionOverlay||!r?.featureKey)return;let s=e.index.featureByKey.get(r.featureKey),a=s?.domBoundsMm||s?.boundsMm;if(!a)return;let[n,i,o,c]=a,l=document.createElementNS(ws,"rect");l.setAttribute("x",String(n)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-n))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=nn(this.svg,this.activePage),r=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,s=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,a=this.host.getBoundingClientRect(),n=Math.min(a.width/r,a.height/s)*.92;this.view.scale=an(n,.02,80),this.view.tx=(a.width-r*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(a.height-s*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let r=this.index.featureToElements.get(e.featureKey)||[],s=mf(r);if(!s)return;let a=this.host.getBoundingClientRect(),n=Math.max(1,s[2]-s[0]),i=Math.max(1,s[3]-s[1]),o=Math.min(a.width/n,a.height/i)*.36;this.view.scale=an(o,.04,80),this.view.tx=a.width/2-(s[0]+s[2])/2*this.view.scale,this.view.ty=a.height/2-(s[1]+s[3])/2*this.view.scale,this.applyTransform()}pan(e,r){this.active&&(this.view.tx+=e,this.view.ty+=r,this.applyTransform())}zoom(e,r,s){if(!this.active)return;let a=this.host.getBoundingClientRect(),n=(r??a.left+a.width/2)-a.left,i=(s??a.top+a.height/2)-a.top,o=this.screenToSvg(n,i),c=Math.exp(-e*.0016);this.view.scale=an(this.view.scale*c,.02,80),this.view.tx=n-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,r){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(r-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let r=[...this.mountedPages.entries()].filter(([s])=>!e.has(s)).sort((s,a)=>(s[1].lastUsed||0)-(a[1].lastUsed||0));for(let[s,a]of r){if(this.mountedPages.size<=this.maxMountedWorldPages)break;a.container.remove(),this.mountedPages.delete(s)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,a])=>a?.template);if(e.length<=this.maxCachedSvgPages)return;let r=new Set([...this.mountedPages.values()].map(a=>this.svgUrlForPage(a.page)));this.activePage&&r.add(this.svgUrlForPage(this.activePage));let s=e.filter(([a])=>!r.has(a)).sort((a,n)=>(a[1].lastUsed||0)-(n[1].lastUsed||0));for(let[a]of s){if([...this.svgCache.values()].filter(n=>n?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(a)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(s=>s?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((s,a)=>s+(a.byteLength||0),0);let r=performance?.memory;this.lastStats.heapMb=r?.usedJSHeapSize?r.usedJSHeapSize/1048576:null}};function Tx(t,e,r){for(let n of[...t.querySelectorAll("*")]){if(xx.has(n.localName.toLowerCase())){n.remove();continue}for(let i of[...n.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){n.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&wf(l)){if((c==="href"||c==="xlink:href")&&n.localName.toLowerCase()==="image"&&Dx(l))continue;n.removeAttribute(o);continue}c==="style"&&n.setAttribute(o,zx(l))}}let s=`prism-${To(r)}-`,a=new Map;for(let n of t.querySelectorAll("[id]")){let i=n.getAttribute("id"),o=`${s}${To(i)}`;a.set(i,o),n.setAttribute("id",o)}for(let n of t.querySelectorAll("*"))for(let i of[...n.attributes]){let o=i.name.toLowerCase(),c=i.value||"";kx.has(o)&&(c.startsWith("#")&&a.has(c.slice(1))?c=`#${a.get(c.slice(1))}`:Ux(c)&&(c=new URL(c,e).toString())),c=Gx(c,a),n.setAttribute(i.name,c)}}function uf(t,e,r){let s=new Map,a=new Map,n=new Map,i=[];for(let u of r){let f=Ix(u,e);i.push(f),a.set(f.stableKey,f),n.set(Number(f.id||0),f);for(let p of Rx(f))s.has(p)||s.set(p,[]),s.get(p).push(f)}let o=new Map,c=new Map,l=new Map;for(let u of i)l.set(u.stableKey,u);for(let u of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=Ax(u,s,e);if(f&&!yf(f)||!f&&!Lx(u))continue;let p=Nx(u,e),g=f?.stableKey||p,b=f?.netUid||"",d=f?.netName||"";u.classList.add("prism-feature"),u.dataset.featureKey=g,u.dataset.sourceId=f?.sourceId||u.dataset.uuid||u.dataset.elementKey||"",u.dataset.role=f?.kind||u.dataset.primitive||u.dataset.ref||"feature",f?.id&&(u.dataset.featureId=String(f.id)),b&&(u.dataset.netUid=b),d&&(u.dataset.netName=d),u.id||(u.id=`prism-feature-${To(g)}`),gf(o,g,u),l.set(g,f||{id:0,stableKey:g,kind:u.dataset.role,sourceId:u.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),b&&gf(c,b,u)}for(let[u,f]of o){let p=l.get(u),g=mf(f);p&&g&&(p.domBoundsMm=Ox(p.boundsMm,g))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:n,bySource:s,features:i}}function Ax(t,e,r){let a=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!a.length)return null;let n=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return a.map(i=>({feature:i,score:_x(i,n,r)})).sort((i,o)=>o.score-i.score)[0].feature}function _x(t,e,r){let s=0,a=String(t.kind||"").toLowerCase();return t.sheetInstancePath===r.sheetInstancePath&&(s+=20),t.netUid&&(s+=4),e&&a.includes(e)&&(s+=8),e==="symbol"&&a==="symbol_body"&&(s+=12),(e==="label"||e==="port")&&(a.includes("label")||a.includes("port"))&&(s+=12),e==="sheet"&&a==="sheet"&&(s+=12),a!=="record"&&(s+=2),a.includes("pin")&&(s+=2),s}function Ix(t,e){let r=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:r,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${r}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function Rx(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function Nx(t,e){let r=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",s=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${r}|0|${s}|0`}function Cx(t){let e=document.createElementNS(ws,"style");e.textContent=`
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
  `,t.prepend(e)}function ff(t){let e=document.createElementNS(ws,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function hf(t){let e=document.createElementNS(ws,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function Bx(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let r of[e,...Array.from(e.querySelectorAll?.("*")||[])])r instanceof SVGElement&&(r.removeAttribute("filter"),r.style.pointerEvents="none",r.style.stroke="#18ef52",r.style.fill="none",r.style.opacity="0.98",r.style.vectorEffect="non-scaling-stroke");return e}function mf(t){let e=null;for(let r of t)if(r.getBBox)try{let s=r.getBBox(),a=[s.x,s.y,s.x+s.width,s.y+s.height];e=e?[Math.min(e[0],a[0]),Math.min(e[1],a[1]),Math.max(e[2],a[2]),Math.max(e[3],a[3])]:a}catch{}return e}function Ox(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function nn(t,e){let r=t.getAttribute("viewBox");if(r){let s=r.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s.every(Number.isFinite))return s}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function pf(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function Px(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let r=nn(t.svg,t.page);return Math.max(r[2]/e.width,r[3]/e.height)}function Fx(t){let e=String(t?.kind||"").toLowerCase(),r=String(t?.semanticRole||"").toLowerCase(),s=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||r.includes("page")||e.includes("background")||r.includes("background")||s.includes("background")||s.includes("sheet_header")||s.includes("sheet header")||s.includes("drawing-sheet")}function jx(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function yf(t){if(!t||Fx(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function Lx(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function bf(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function gf(t,e,r){t.has(e)||t.set(e,[]),t.get(e).push(r)}function wf(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function Dx(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function Ux(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function zx(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,r)=>{let s=r.trim().replace(/^['"]|['"]$/g,"");return wf(s)?"none":e})}function Gx(t,e){let r=String(t||"");return r=r.replace(/url\(#([^)]+)\)/g,(s,a)=>e.has(a)?`url(#${e.get(a)})`:s),r=r.replace(/^#(.+)$/,(s,a)=>e.has(a)?`#${e.get(a)}`:s),r}function To(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function an(t,e,r){return Math.max(e,Math.min(r,t))}function kf(t,e,r,s){let{right:a,up:n,back:i}=t.basis(),o=Math.tan(t.fov/2),c=Le(t.focus,Ie(i,t.distance)),l=et(Le(Le(Ie(i,-1),Ie(a,e*o*s)),Ie(n,r*o)));return{origin:c,direction:l}}function Mf(t,e,r){let s=Ef(Array.from(t,Number));if(!s)return null;let a=l=>{let u=[0,1,2,3].map(f=>s[f]*e+s[4+f]*r+s[8+f]*l+s[12+f]);return u.slice(0,3).map(f=>f/u[3])},n=a(1),o=a(0).map((l,u)=>l-n[u]),c=Math.hypot(...o);return c>0?{origin:n,direction:o.map(l=>l/c)}:null}function Ef(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(r)<1e-30?null:e.map(s=>s/r)}function vf(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2]+t[12+r])}function xf(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2])}function Kx(t,e,r){let s=-1/0,a=1/0;for(let n=0;n<3;n+=1){if(Math.abs(e[n])<1e-15){if(t[n]<r[n]||t[n]>r[n+3])return!1;continue}let i=(r[n]-t[n])/e[n],o=(r[n+3]-t[n])/e[n];s=Math.max(s,Math.min(i,o)),a=Math.min(a,Math.max(i,o))}return a>=Math.max(s,0)}function Vx(t,e,r){let s=null;for(let a of t){if(a.bounds&&!Kx(e,r,a.bounds))continue;let n=a.position,i=a.indices,o=i?i.length:n.length/3;for(let c=0;c+2<o;c+=3){let l=(i?i[c]:c)*3,u=(i?i[c+1]:c+1)*3,f=(i?i[c+2]:c+2)*3,p=[n[u]-n[l],n[u+1]-n[l+1],n[u+2]-n[l+2]],g=[n[f]-n[l],n[f+1]-n[l+1],n[f+2]-n[l+2]],b=tt(r,g),d=ot(p,b);if(Math.abs(d)<1e-18)continue;let m=[e[0]-n[l],e[1]-n[l+1],e[2]-n[l+2]],h=ot(m,b)/d;if(h<0||h>1)continue;let y=tt(m,p),w=ot(r,y)/d;if(w<0||h+w>1)continue;let v=ot(g,y)/d;v>1e-12&&(!s||v<s.t)&&(s={t:v,normal:tt(p,g)})}}return s}function Sf(t,e){let r=null;for(let s of t){let a=Ef(s.matrix);if(!a)continue;let n=vf(a,e.origin),i=xf(a,e.direction),o=Vx(s.primitives,n,i);if(!o)continue;let c=vf(s.matrix,Le(n,Ie(i,o.t))),l=Math.hypot(...c.map((p,g)=>p-e.origin[g]));if(r&&l>=r.distance)continue;let u=[a[0],a[4],a[8],0,a[1],a[5],a[9],0,a[2],a[6],a[10],0,0,0,0,1],f=et(xf(u,o.normal));ot(f,e.direction)>0&&(f=Ie(f,-1)),r={key:s.key,point:c,normal:f,distance:l}}return r?{key:r.key,point:r.point,normal:r.normal}:null}function Af(t,e,r=0){return[t/1e3,-e/1e3,r]}function Hx({rotation:t=0,mirror:e=!1,tilt:r=0}){let s=e?[-1,0,0]:[1,0,0],a=[0,1,0],n=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=s.map((b,d)=>i*b+o*a[d]),l=a.map((b,d)=>-o*s[d]+i*b),u=Math.cos(r),f=Math.sin(r),p=n.map((b,d)=>u*b-f*l[d]),g=l.map((b,d)=>f*n[d]+u*b);return{right:c,up:g,back:p}}function _o(t,e,r,s,a=0){let{up:n,back:i}=Hx(t),o=Af(t.center[0],t.center[1],a),c=s*3,l=o.map((p,g)=>p+i[g]*c),u=1/(t.zoom*1e3),f=da(e*u,r*u,-s*40,s*40);return Ot(f,la(l,o,n))}function qx(t,e,r,s){let[a,n,i]=s,o=t[0]*a+t[4]*n+t[8]*i+t[12],c=t[1]*a+t[5]*n+t[9]*i+t[13],l=t[3]*a+t[7]*n+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*r]:null}function vs(t){let e=t[0]*1e3,r=t[3]*1e3,s=-t[4]*1e3,a=-t[1]*1e3;return{box:{x:e,y:s,w:r-e,h:a-s},bottom:t[2]+t[5]<0}}function Io(t,e){return t?e?t[2]:t[5]:0}function _f(t,e,r,s,a){let n=Pt(t),i=_o(e,r,s,n,e.focusZ??0);return qx(i,r,s,Af(a[0],a[1],e.focusZ??0))}var Wx=([t,e,r,s])=>({x:Math.min(t,r),y:Math.min(e,s),w:Math.abs(r-t),h:Math.abs(s-e)}),Ao=t=>[t.x+t.w/2,t.y+t.h/2],Tf=new WeakMap;function Xx(t,e){let r=Tf.get(t);if(r)return r;let s=new Map,a=new Map;for(let c of t.features.values()){if(c.sourceUid&&s.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let u=`${l[1]}\0${l[2]}`;a.has(u)||a.set(u,[]),a.get(u).push(c)}let n=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&n.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:s,padsByFootprintPin:a,bodies:n,objects:i};return Tf.set(t,o),o}function If({scene:t,topology:e},r,s){let a=String(r),n=t.componentFeatures.get(a);if(!n)return null;let i=Xx(t,e),o=t.features.get(Number(n.featureId)),c=i.bodies.get(a),l=o?.bounds?vs(o.bounds).box:c?Wx(c.bbox_mm.map(Number)):null,u=o?.bounds?vs(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(s!=null&&s!==""){let g=(e?.terminals||[]).find(d=>d.designator===a&&String(d.pin)===String(s)),b=g?.pcb_pad_id?i.objects.get(g.pcb_pad_id):null;if(f=b?.source_ids?.[0]&&i.bySource.get(String(b.source_ids[0]))||null,!f){let d=i.padsByFootprintPin.get(`${n.footprint}\0${s}`)||[],m=l?Ao(l):null,h=1/0;for(let y of d){let w=Ao(vs(y.bounds).box),v=m?Math.hypot(w[0]-m[0],w[1]-m[1]):0;v<h&&([h,f]=[v,y])}}}let p=f?.bounds?vs(f.bounds).box:null;return!l&&p&&(l=p,u=vs(f.bounds).bottom),l?{reference:a,pin:f?String(s):null,focus:l,anchor:Ao(p||l),anchorBox:p,bottom:u,surfaceZ:Io(t.runtimeBounds,u)}:null}var cn=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,r,s){this.#e.set(e,{matrix:r,at:s})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let r=[];for(let[s,a]of this.#e)e-a.at>this.ttlMs?this.#e.delete(s):r.push(a.matrix);return r}};var fn=1.5*1024*1024*1024;function Ro(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:fn}function Rf(t,e){if(e.netName||e.netUid){let r=e.netUid&&t.find(s=>s.uid===e.netUid)||e.netName&&hr(t,e.netName);return r?{kind:"net",id:Number(r.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Nf(t,e){if(!t||!e||t.occurrence!=null)return!1;let r=s=>String(s??"");return t.reference||e.reference?r(t.reference)===r(e.reference)&&r(t.pin)===r(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?r(t.netName)===r(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function Cf(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function Bf(t,e){return e&&!t?"enter":!e&&t?"leave":null}function $x(t){return(Array.isArray(t)?t:[]).map((e,r)=>{let s=Mi(e?.color??_r[r%_r.length]);return{key:String(e?.key??r),mark:s,color:`#${(s&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(a=>a&&typeof a.occurrence=="string"&&typeof a.net=="string")}})}function No(){return{selection:null,gpuBudget:null}}var Yx=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),ln=class{#e=null;constructor(e=No()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let r=this.port;r?.takeEcho?.(this.shared.selection)||r&&r.quietly(()=>this.applySelection(r,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(Ro(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,r,s=null){this.port?.setLayerVisible(e,r,s)}applyLayerPreset(e,r=null){this.port?.applyLayerPreset(e,r)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,r,s){this.port?.setBoardLayerVisible(e,r,s)}setSeparation(e,r=null){this.port?.setSeparation(e,r)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,r){return Promise.resolve(this.port?.pickAt(e,r)??null)}projectComponent(e,r){return this.port?.projectComponent(e,r)??null}projectPoint(e,r){return this.port?.projectPoint(e,r)??null}},Jx=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),dn=class extends ln{#e=[];#s=null;#a="pcb";#n=new Set;#o=null;#t=null;#i=!0;#c=null;#l=new Map;#r={shown:null,style:null,selection:null};attach(e,{workspace:r="pcb"}={}){this.#a=r,super.attach(e)}replay(e){this.#o=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#a),this.#s&&e.setHiddenComponents(this.#s),this.shared.gpuBudget!=null&&e.setGpuBudget(Ro(this.shared.gpuBudget)),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#l.size&&this.#h(e),this.#i||e.setClickSelect(!1)}async#f(e,r){await e.loadAnalyticPack(r.bytes,r.options),r.overlay&&e.setAnalyticOverlay(r.overlay),this.#c&&e.setAnalyticRelief(this.#c),r.style&&e.setAnalyticStyle(r.style),r.vectors&&e.setAnalyticVectors(r.vectors)}async#h(e){for(let[r,s]of this.#l)await e.loadMeshPack(s,{key:r});this.port===e&&(this.#r.style&&e.setMeshStyle(this.#r.style),this.#r.shown!=null&&e.setMeshPack(this.#r.shown),this.#r.selection!=null&&e.setMeshSelection(this.#r.selection))}release(){this.#o?.(),this.#o=null}applySelection(e,r){r?.occurrence!=null&&e.selectOccurrence(r.occurrence),r?Cf(e,Rf(e.nets(),r)):e.clearSelection()}setWorkspace(e){this.#a=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let r=this.port;r&&this.#d(r,this.#e)}#d(e,r){let s=El(e.nets(),r),a=e.anyEmphasis();e.setHighlightedNetIds(s);let n=e.anyEmphasis(),i=Bf(a,n);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&n&&e.isolateLitNets()}setHiddenComponents(e){this.#s=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#s)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,r,s){return!!this.port?.renderInset(e,r,s)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let r=this.port;return r?Io(r.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,r){let s=this.port;return s?If(s.insetBoard(),e,r):null}projectInset(e,r,s,a){let n=this.port;return n?_f(n.insetBoard().scene.runtimeBounds,e,r,s,a):null}onSceneChange(e){return this.#n.add(e),()=>this.#n.delete(e)}#u(){for(let e of this.#n)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,r={}){let s=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:s,options:r,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(s,r):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#c=e||null,this.port?.setAnalyticRelief(this.#c)??null}setClickSelect(e){this.#i=e!==!1,this.port?.setClickSelect(this.#i)}analyticProbe(e,r){return this.port?.analyticProbe(e,r)??null}analyticAt(e,r){return this.port?.analyticAt(e,r)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,r={}){let s=e instanceof Uint8Array?e.slice():new Uint8Array(e),a=this.port;if(!a){let i=String(r.key??`mesh ${this.#l.size+1}`);return this.#l.set(i,s),null}let n=await a.loadMeshPack(s,r);return n&&this.#l.set(n.key,s),n}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#r.shown=e??null,this.#r.selection=null,this.port?.setMeshPack(this.#r.shown)??null}setMeshStyle(e){return this.#r.style={...this.#r.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#r.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#r.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,r){return this.port?.meshElementAt(e,r)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,r){let s=!!this.port?.frameMeshElement(e,r);return s&&(this.#r.selection=Number(e)),s}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#l.delete(String(e)),this.#r.shown===String(e)&&(this.#r.shown=null),this.port?.unloadMeshPack(e)}},Qx=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),un=class extends ln{#e=null;#s=null;#a=null;#n=!1;#o=!1;#t=0;#i={...sr};attach(e,{moveAllowed:r=!1}={}){this.#n=!!r,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(Ro(this.shared.gpuBudget)),this.#e&&e.setSystemScene(this.#e),this.#s&&this.#c(e,this.#s),e.setMoveAllowed(this.#n),e.setRouteMode(this.#o),e.setAssemblyExplode(this.#t),e.setMoveSnap({...this.#i}),this.#a!=null&&e.setLabelsVisible(this.#a)}applySelection(e,r){if(!r){e.clearSelection();return}if(e.focusPlacement(r.occurrence)!=="board")return;let s=Rf(e.nets(),r);s.kind==="board"?e.selectBoardContext():Cf(e,s)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#s=Array.isArray(e)?e:[];let r=this.port;return r?this.#c(r,this.#s):[]}#c(e,r){let s=e.anyEmphasis(),a=e.setEmphasisSets($x(r));if(!a)return[];let n=e.anyEmphasis(),i=Bf(s,n);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&n&&e.isolateLitNets(),a}frameNetEmphasis(e=null,r=null){return this.port?.frameNetEmphasis(e,r)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#n=!!e,this.port?.setMoveAllowed(this.#n)}setMoveMode(e,r){this.port?.setMoveMode(e,r)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#o=!!e,this.port?.setRouteMode(this.#o)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#t=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#t)}setMoveSnap(e){this.#i=Ra(e,this.#i),this.port?.setMoveSnap({...this.#i})}pickSurfaceAt(e,r){return this.port?.pickSurfaceAt(e,r)??null}setLabelsVisible(e){this.#a=!!e,this.port?.setLabelsVisible(this.#a)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,r=!1){this.port?.viewAxis(e,r)}};function Of(t){let e=(r,s)=>{for(let a of r)Object.defineProperty(t,a,{configurable:!0,writable:!0,value(...n){return s(this)[a](...n)}})};e(Yx,r=>r.activeMode),e(Jx,r=>r.modes.board),e(Qx,r=>r.modes.system)}var Co=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),st=256,yr=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function Pf(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function xs(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(Pf),[...t]}let e=Co[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Or(t,e=st){let r=xs(t).map(Pf),s=new Float32Array(e*4);for(let a=0;a<e;a++){let n=a/(e-1)*(r.length-1),i=Math.min(r.length-2,Math.floor(n)),o=n-i;for(let c=0;c<3;c++)s[a*4+c]=r[i][c]*(1-o)+r[i+1][c]*o;s[a*4+3]=1}return s}function Bo(t={},e=yr){let r={...e,...t||{}};xs(r.fieldColormap),xs(r.arrowColormap);let s=(a,n)=>{if(!(Number(r[a])>0&&Number(r[a])<=n))throw new RangeError(`${a} must be in (0, ${n}]`);r[a]=Number(r[a])};if(s("arrowDensity",400),s("arrowWidth",.5),s("arrowMinLength",1),!Array.isArray(r.arrowOutline)||r.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return r}var Pr=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Ff.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Y.analyticpack_barrelRecords(this.__wbg_ptr);return As.__wrap(e)}bindingJson(e){let r,s;try{let i=Y.analyticpack_bindingJson(this.__wbg_ptr,e);var a=i[0],n=i[1];if(i[3])throw a=0,n=0,hn(i[2]);return r=a,s=n,Is(a,n)}finally{Y.__wbindgen_free(r,s,1)}}headerJson(){let e,r;try{let n=Y.analyticpack_headerJson(this.__wbg_ptr);var s=n[0],a=n[1];if(n[3])throw s=0,a=0,hn(n[2]);return e=s,r=a,Is(s,a)}finally{Y.__wbindgen_free(e,r,1)}}lowerSlice(e,r){let s=s1(e,Y.__wbindgen_malloc,Y.__wbindgen_realloc),a=Rs,n=Y.analyticpack_lowerSlice(this.__wbg_ptr,s,a,r);if(n[2])throw hn(n[1]);return _s.__wrap(n[0])}constructor(e){let r=r1(e,Y.__wbindgen_malloc),s=Rs,a=Y.analyticpack_new(r,s);if(a[2])throw hn(a[1]);return this.__wbg_ptr=a[0],Ff.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let r=Y.analyticpack_operationNetIndices(this.__wbg_ptr,e);var s=gt(r[0],r[1]).slice();return Y.__wbindgen_free(r[0],r[1]*4,4),s}};Symbol.dispose&&(Pr.prototype[Symbol.dispose]=Pr.prototype.free);var As=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,jf.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,jf.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_barrelrecords_free(e,0)}floats(){let e=Y.barrelrecords_floats(this.__wbg_ptr);var r=pn(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}skipped(){return Y.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Y.barrelrecords_words(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}};Symbol.dispose&&(As.prototype[Symbol.dispose]=As.prototype.free);var _s=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,Lf.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Lf.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Y.loweredslicerecords_batches(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}contourEdgeOperations(){let e=Y.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}contourEdges(){let e=Y.loweredslicerecords_contourEdges(this.__wbg_ptr);var r=pn(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}covers(){let e=Y.loweredslicerecords_covers(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}cutIndices(){let e=Y.loweredslicerecords_cutIndices(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}edgeCuts(){let e=Y.loweredslicerecords_edgeCuts(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}fanVertices(){let e=Y.loweredslicerecords_fanVertices(this.__wbg_ptr);var r=pn(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}outlineEdges(){let e=Y.loweredslicerecords_outlineEdges(this.__wbg_ptr);var r=pn(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}outlineShapes(){let e=Y.loweredslicerecords_outlineShapes(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}shapeCuts(){let e=Y.loweredslicerecords_shapeCuts(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}shapes(){let e=Y.loweredslicerecords_shapes(this.__wbg_ptr);var r=gt(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}statsJson(){let e,r;try{let s=Y.loweredslicerecords_statsJson(this.__wbg_ptr);return e=s[0],r=s[1],Is(s[0],s[1])}finally{Y.__wbindgen_free(e,r,1)}}subtractShapes(){return Y.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(_s.prototype[Symbol.dispose]=_s.prototype.free);function Zx(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,r){throw new Error(Is(e,r))},__wbindgen_cast_0000000000000001:function(e,r){return Is(e,r)},__wbindgen_init_externref_table:function(){let e=Y.__wbindgen_externrefs,r=e.grow(4);e.set(0,void 0),e.set(r+0,void 0),e.set(r+1,null),e.set(r+2,!0),e.set(r+3,!1)}}}}var Ff=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_analyticpack_free(t,1)),jf=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_barrelrecords_free(t,1)),Lf=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_loweredslicerecords_free(t,1));function pn(t,e){return t=t>>>0,e1().subarray(t/4,t/4+e)}function gt(t,e){return t=t>>>0,t1().subarray(t/4,t/4+e)}var ks=null;function e1(){return(ks===null||ks.byteLength===0)&&(ks=new Float32Array(Y.memory.buffer)),ks}function Is(t,e){return n1(t>>>0,e)}var Ms=null;function t1(){return(Ms===null||Ms.byteLength===0)&&(Ms=new Uint32Array(Y.memory.buffer)),Ms}var Es=null;function Ss(){return(Es===null||Es.byteLength===0)&&(Es=new Uint8Array(Y.memory.buffer)),Es}function r1(t,e){let r=e(t.length*1,1)>>>0;return Ss().set(t,r/1),Rs=t.length,r}function s1(t,e,r){if(r===void 0){let o=Ts.encode(t),c=e(o.length,1)>>>0;return Ss().subarray(c,c+o.length).set(o),Rs=o.length,c}let s=t.length,a=e(s,1)>>>0,n=Ss(),i=0;for(;i<s;i++){let o=t.charCodeAt(i);if(o>127)break;n[a+i]=o}if(i!==s){i!==0&&(t=t.slice(i)),a=r(a,s,s=i+t.length*3,1)>>>0;let o=Ss().subarray(a+i,a+s),c=Ts.encodeInto(t,o);i+=c.written,a=r(a,s,i,1)>>>0}return Rs=i,a}function hn(t){let e=Y.__wbindgen_externrefs.get(t);return Y.__externref_table_dealloc(t),e}var bn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});bn.decode();var a1=2146435072,Oo=0;function n1(t,e){return Oo+=e,Oo>=a1&&(bn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),bn.decode(),Oo=e),bn.decode(Ss().subarray(t,t+e))}var Ts=new TextEncoder;"encodeInto"in Ts||(Ts.encodeInto=function(t,e){let r=Ts.encode(t);return e.set(r),{read:t.length,written:r.length}});var Rs=0,i1,o1,Y;function c1(t,e){return o1=t,Y=t.exports,i1=e,ks=null,Ms=null,Es=null,Y.__wbindgen_start(),Y}async function l1(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(a){if(r(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",a);else throw a}let s=await t.arrayBuffer();return await WebAssembly.instantiate(s,e)}else{let s=await WebAssembly.instantiate(t,e);return s instanceof WebAssembly.Instance?{instance:s,module:t}:s}function r(s){switch(s){case"basic":case"cors":case"default":return!0}return!1}}async function Df(t){if(Y!==void 0)return Y;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=Zx();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:r,module:s}=await l1(await t,e);return c1(r,s)}var Uf={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var zf="prism-kicad-analytic.wasm",u1=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),wr=1e3,Po=null;function Fr(){return String(Uf.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function Hf(){let t=Fr();try{return new URL(`${zf}?v=${t}`,import.meta.url)}catch{return`/${zf}?v=${t}`}}function f1(t=Hf()){return Po??=Df({module_or_path:t}).catch(e=>{throw Po=null,e}),Po}function h1(t,e,r=wr){let s=t.lowerSlice(e,r);try{return{shapes:new Uint32Array(s.shapes()),subtractShapes:s.subtractShapes(),fanVertices:new Float32Array(s.fanVertices()),covers:new Uint32Array(s.covers()),batches:new Uint32Array(s.batches()),contourEdges:new Float32Array(s.contourEdges()),contourEdgeOperations:new Uint32Array(s.contourEdgeOperations()),shapeCuts:new Uint32Array(s.shapeCuts()),edgeCuts:new Uint32Array(s.edgeCuts()),cutIndices:new Uint32Array(s.cutIndices()),outlineEdges:new Float32Array(s.outlineEdges()),outlineShapes:new Uint32Array(s.outlineShapes()),stats:JSON.parse(s.statsJson())}}finally{s.free()}}function Ns(){return String(Hf())}async function Cs(t,{wasm:e}={}){await f1(e);let r=new Pr(t instanceof Uint8Array?t:new Uint8Array(t)),s=JSON.parse(r.headerJson());if(!u1.includes(s.schema))throw new Error(`unsupported materialization schema ${s.schema}`);return{header:s,lowerSlice(a,n=wr){return h1(r,a,n)},barrels(){let a=r.barrelRecords();try{return{floats:new Float32Array(a.floats()),words:new Uint32Array(a.words()),skipped:a.skipped()}}finally{a.free()}},binding(a){return JSON.parse(r.bindingJson(a))},netIndices(){return new Uint32Array(r.operationNetIndices(jr(s)))},free(){r.free()}}}function jr(t){return(t.chunks||[]).reduce((e,r)=>e+Number(r.operation_count||0),0)}function p1(t,e){let r=null;for(let s of t.chunks||[]){if(s.slice_key!==e)continue;let a=s.bounds,n=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(i=>i/1e6);r=r?[Math.min(r[0],n[0]),Math.min(r[1],n[1]),Math.max(r[2],n[2]),Math.max(r[3],n[3])]:n}return r}var b1={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},qf=1e-6,Wf=2e-6,Gf=1e-7,Kf={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function g1(t){let e=String(t||"").trim(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(r?[0,2,4].map(a=>parseInt(r[1].slice(a,a+2),16)):Kf[e.toLowerCase()]||Kf["fr4 natural"]).map(a=>a/255),1]}function Xf(t,e,r=0){let s=new Map((e||[]).map(d=>[String(d.name),d])),a=[...t.stack?.slices||[]].sort((d,m)=>d.order-m.order),n=a.filter(d=>d.role==="conductor"),i=d=>Number(s.get(String(d?.kicad_layer||""))?.id||0),o=i(n[0]),c=i(n[n.length-1]),l=[],u=[];for(let d of a){let m=b1[d.role],h=s.get(String(d.kicad_layer||"")),y=p1(t,d.key);if(!m||!h||!y){m&&u.push(d.key);continue}let w=Number(h.z_mm||0)/1e3+r,v=(Number(h.thickness_mm)||Number(d.thickness_nm||0)/1e6)/2e3,x=d.side==="back"||m!=="dielectric"&&m!=="copper"&&w<r,T={key:d.key,role:m,layerId:Number(h.id),side:d.side||null,bounds:y};if(m==="dielectric"){T.color=g1(h.color);let S=[...n].reverse().find(I=>I.order<d.order),A=n.find(I=>I.order>d.order),N=[i(S)||i(A),i(A)||i(S)],_={zTop:w+v,zBottom:w-v};l.push({...T,..._,face:"top",z:w+v-Gf,faceDown:!1,outer:!1,offsetLayers:N}),l.push({...T,..._,face:"bottom",z:w-v+Gf,faceDown:!0,outer:!1,offsetLayers:N})}else if(m==="copper"){let S=n.indexOf(d),A=S===n.length-1&&n.length>1,N=S===0||A,_={...T,bottom:A,outer:N,zTop:w+v,zBottom:w-v,offsetLayers:[Number(h.id),Number(h.id)]};l.push({..._,face:"top",z:w+v,faceDown:!1,mark:N&&!A,walls:!A}),l.push({..._,face:"bottom",z:w-v,faceDown:!0,mark:A,walls:A})}else{let S=m==="silk"?Wf:m==="paste"?qf:0,A=x?c:o;l.push({...T,z:x?w-v-S:w+v+S,faceDown:x,outer:!1,thickness:v*2,offsetLayers:[A,A]})}}m1(l);let f=l.filter(d=>d.role==="dielectric"),p=f.filter(d=>!d.faceDown).sort((d,m)=>m.z-d.z)[0],g=f.filter(d=>d.faceDown).sort((d,m)=>d.z-m.z)[0];for(let d of f)d.skin=d===p||d===g;let b={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((d,m)=>b[d.role]-b[m.role]),{planned:l,unmatched:u}}function m1(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let r=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!r)continue;let s=e.faceDown?-1:1,a=e.faceDown?r.zTop:r.zBottom,n=e.faceDown?r.zBottom:r.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=a+s*o):e.role==="silk"?e.zLow=a+s*(o+Wf):e.z=n+s*qf}}function Do(t,e){let r=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let s=0;s<Math.min(e,t.length);s+=1)r[s]=Number(t[s]);else for(let[s,a]of Object.entries(t||{})){let n=Number(s);Number.isInteger(n)&&n>=0&&n<e&&(r[n]=Number(a))}return r}function Lr(t){let e=1/0,r=-1/0;for(let s of t)Number.isFinite(s)&&(e=Math.min(e,s),r=Math.max(r,s));return Number.isFinite(e)?[e,r]:[0,1]}function mn(t){let e=new Map,r=1e3;for(let s of t.slices||[]){if(!(s.nx>0&&s.ny>0)||s.values.length!==s.nx*s.ny)throw new Error(`grid field slice ${s.slice_key} has ${s.values.length} values for ${s.nx} x ${s.ny} cells`);e.set(s.slice_key,{originMm:[(t.origin_x_m+s.ix0*t.dx_m)*r,(t.origin_y_m+s.iy0*t.dy_m)*r],pitchMm:[t.dx_m*r,t.dy_m*r],width:s.nx,height:s.ny,values:s.values})}return e}function $f(t){let e=new Map;for(let s of t||[])e.has(s.slice_key)||e.set(s.slice_key,[]),e.get(s.slice_key).push(s);let r=new Map;for(let[s,a]of e){let n=Number(a[0].pitch_nm);if(!(n>0)||a.some(p=>Number(p.pitch_nm)!==n))throw new Error(`field tiles of ${s} must share one positive pitch`);let i=Math.min(...a.map(p=>p.origin_nm[0])),o=Math.min(...a.map(p=>p.origin_nm[1])),c=(p,g)=>{let b=(p-g)/n;if(!Number.isInteger(b))throw new Error(`field tile of ${s} is off its pitch grid`);return b},l=Math.max(...a.map(p=>c(p.origin_nm[0],i)+p.width)),u=Math.max(...a.map(p=>c(p.origin_nm[1],o)+p.height)),f=new Float32Array(l*u).fill(Number.NaN);for(let p of a){let g=c(p.origin_nm[0],i),b=c(p.origin_nm[1],o);for(let d=0;d<p.height;d+=1)f.set(p.values.subarray?p.values.subarray(d*p.width,(d+1)*p.width):p.values.slice(d*p.width,(d+1)*p.width),(b+d)*l+g)}r.set(s,{originMm:[i/1e6,o/1e6],pitchMm:n/1e6,width:l,height:u,values:f})}return r}var Fo=8,gn=8,Vf=4294967295,y1=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),jo=16;function w1(t,e,r){let s=null;for(let a=0;t&&a+3<t.length;a+=4){let n=[t[a],t[a+1]],i=[t[a+2],t[a+3]],o=[i[0]-n[0],i[1]-n[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-n[0])*o[0]+(e[1]-n[1])*o[1])/c)),u=Math.hypot(e[0]-n[0]-l*o[0],e[1]-n[1]-l*o[1]);if(u>r||s&&u>=s.distance)continue;let f=Math.sqrt(c),p=[o[1]/f,o[0]/f];s={distance:u,normal:p,offset:(p[0]*n[0]-p[1]*n[1])/1e3}}return s&&{normal:s.normal,offset:s.offset}}function Yf(t,e,r,s=null){let a=(t.stack?.slices||[]).filter(g=>g.role==="conductor").sort((g,b)=>g.order-b.order),n=new Map((r||[]).filter(g=>g.role===void 0||g.role==="copper").map(g=>[g.key,g])),i=g=>{let b=n.get(g.key);if(!b)return null;if(b.zTop!==void 0)return{top:b.zTop,bottom:b.zBottom,layerId:b.layerId};let d=Number(g.thickness_nm||0)/1e9;return b.bottom?{top:b.z+d,bottom:b.z,layerId:b.layerId}:{top:b.z,bottom:b.z-d,layerId:b.layerId}},o=Math.floor(e.floats.length/Fo),c=new ArrayBuffer(o*jo*4),l=new Float32Array(c),u=new Uint32Array(c),f=0,p=e.skipped||0;for(let g=0;g<o;g+=1){let b=e.floats.subarray(g*Fo,(g+1)*Fo),d=e.words.subarray(g*gn,(g+1)*gn),[m,h]=[Math.min(d[1],d[2]),Math.max(d[1],d[2])],y=a.filter(S=>S.order>=m&&S.order<=h&&(d[3]===Vf||S.order>d[3])&&(d[4]===Vf||S.order<d[4])),w=y.length?i(y[0]):null,v=y.length?i(y[y.length-1]):null;if(!w||!v){p+=1;continue}let x=f*jo;l.set([b[0]/1e3,-b[1]/1e3,b[2]/1e3,-b[3],b[4]/1e3,b[5]/1e3,w.top,v.bottom],x),u.set([d[0],w.layerId,v.layerId,d[5]],x+8);let T=d[5]&y1.castellated?w1(s,[b[0],b[1]],b[4]+b[2]):null;l.set(T?[T.normal[0],T.normal[1],T.offset,0]:[0,0,1,0],x+12),f+=1}return{data:c.slice(0,f*jo*4),count:f,skipped:p}}var Lo=12,v1=0,x1=1;function Jf(t,e,r,s=0){let a=(r||[]).filter(g=>g.role==="soldermask").map(g=>Number(g.z_mm)/1e3+s+Math.sign(Number(g.z_mm))*Number(g.thickness_mm||0)/2e3),n=a.length?Math.max(...a):null,i=a.length?Math.min(...a):null,o=t.filter(g=>g.role==="dielectric"&&g.face==="top"&&e.get(g.key)?.contourEdges?.length),c=[],l=(g,b,d,m,h,y)=>{let w=e.get(g.key).contourEdges;for(let v=0;v+3<w.length;v+=4)c.push([w[v],w[v+1],w[v+2],w[v+3],b,d,m,h,y])};for(let g of o)l(g,g.zTop,g.zBottom,g.offsetLayers[0],g.offsetLayers[1],v1);for(let g of t.filter(b=>b.role==="copper"&&b.face==="top")){let b=v=>Math.min(Math.abs(v.zBottom-g.zTop),Math.abs(v.zTop-g.zBottom)),d=[...o].sort((v,x)=>b(v)-b(x))[0];if(!d)continue;let m=g.outer&&!g.bottom,h=g.outer&&g.bottom,y=m&&n!=null?Math.max(n,g.zTop):g.zTop,w=h&&i!=null?Math.min(i,g.zBottom):g.zBottom;l(d,y,w,g.layerId,g.layerId,x1)}let u=new ArrayBuffer(c.length*Lo*4),f=new Float32Array(u),p=new Uint32Array(u);return c.forEach(([g,b,d,m,h,y,w,v,x],T)=>{f.set([g/1e3,-b/1e3,d/1e3,-m/1e3,h,y,0,0],T*Lo),p.set([w,v,x,0],T*Lo+8)}),{data:u,count:c.length}}function Qf(t,e){let r=new Map;for(let o of e||[])for(let c of o?.aliases||[])r.has(String(c))||r.set(String(c),Number(o.id));for(let o of e||[])o?.name&&r.set(String(o.name),Number(o.id));let s=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(s.length+1);s.forEach((u,f)=>{o[f+1]=r.get(u.name??u.key)||r.get(u.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let u=0;u<c.length;u+=1)l[u]=o[c[u]];return l}let a=new Map(s.map(o=>[o.key,o.name])),n=jr(t.header),i=new Uint32Array(n);for(let o=0;o<n;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=r.get(a.get(c)??c)||0)}return i}var Zf={Uint32Array,Float32Array},Bs=".board";function eh(t,e,r){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:r}}function yn(t,e,r,s){return`analytic-lowered-a1/${t}/${e}/${r}/${s}`}function k1(t){let e=[],r=[];for(let[u,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let p=f.constructor.name;if(!Zf[p])throw new TypeError(`cannot cache a ${p} (${u})`);e.push({name:u,kind:p,length:f.length}),r.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let s=Object.fromEntries(Object.entries(t).filter(([,u])=>!ArrayBuffer.isView(u))),a=new TextEncoder().encode(JSON.stringify({fields:e,rest:s})),n=Math.ceil(a.length/4)*4,i=8+n+r.reduce((u,f)=>u+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,a.length,!0),o.set(a,8);let l=8+n;for(let u of r)o.set(u,l),l+=Math.ceil(u.length/4)*4;return o}function wn(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let r=new DataView(e.buffer,e.byteOffset,e.byteLength);if(r.getUint32(0,!0)!==1280527440)return null;let s=r.getUint32(4,!0),a;try{a=JSON.parse(new TextDecoder().decode(e.subarray(8,8+s)))}catch{return null}let n={...a.rest},i=8+Math.ceil(s/4)*4;for(let{name:o,kind:c,length:l}of a.fields){let u=Zf[c];if(!u)return null;let f=l*u.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%u.BYTES_PER_ELEMENT)return null;n[o]=new u(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return n}async function Os(t,{cacheKey:e,wasmKey:r,toleranceNm:s},a){let n=new Map;return!t?.read||!e||await Promise.all(a.map(async i=>{try{let o=await t.read(yn(e,r,s,i)),c=o?wn(o):null;c&&n.set(i,c)}catch{}})),n}function Uo(t,{cacheKey:e,wasmKey:r,toleranceNm:s},a){return!t?.write||!e?Promise.resolve():Promise.all([...a].map(([n,i])=>t.write(yn(e,r,s,n),i instanceof Uint8Array?i:k1(i)).catch(()=>{}))).then(()=>{})}function th(t,e,r){return`analytic-lowered-a1/${t}/${e}/${r}/.complete`}async function rh(t,{cacheKey:e,wasmKey:r,toleranceNm:s}){if(!t?.read||!e)return!1;try{return!!await t.read(th(e,r,s))}catch{return!1}}async function sh(t,{cacheKey:e,wasmKey:r,toleranceNm:s},a=Promise.resolve()){!t?.write||!e||(await a,await t.write(th(e,r,s),new Uint8Array([1])).catch(()=>{}))}var M1="prism-semantic-viewer-lower.js",vn=3;function E1(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${M1}${e?`?v=${e}`:""}`,t)}catch{return null}}function xn(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(vn,Math.max(1,e-1),t))}function S1(t,e,r){let s=Array.from({length:Math.max(1,r)},()=>({keys:[],load:0})),a=new Map(t.map((i,o)=>[i,o])),n=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||a.get(i)-a.get(o));for(let i of n){let o=s.reduce((c,l)=>l.load<c.load?l:c,s[0]);o.keys.push(i),o.load+=e.get(i)||1}return s.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>a.get(o)-a.get(c)))}function ah(t){let e=new Map;for(let r of t?.chunks||[])e.set(r.slice_key,(e.get(r.slice_key)||0)+Number(r.operation_count||0));return e}var zo=new Map;function Ko(t){if(!zo.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);zo.set(t,e)}return zo.get(t)}var Ps=class t{static start(e,r,s=xn(vn)){let a=E1();if(!a||typeof r!="string")return null;let n=[],i=Ko(r);for(let o=0;o<s;o+=1){let c;try{c=new Worker(a,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let p=l.pending.get(f.id);l.pending.delete(f.id),p?.(f)},c.onerror=f=>{f.preventDefault?.(),Go(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,p=>f(p.error?null:p.header)));let u=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:u.buffer,wasmUrl:r,wasmModule:f},[u.buffer])),n.push(l)}return n.length?new t(n):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let r=await e.opened;if(r&&e.alive)return r}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,r={},s=[],a=null){let n=a||await this.host();if(!n)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;n.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),n.worker.postMessage({type:e,id:c,...r},s)})}async steps(e,r=null,s=[]){let a=[];for(let o of this.members)await o.opened&&o.alive&&a.push(o);let n=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!a.length)return null;let u={key:s[l],store:r?.identity??null,copper:n(o,i),mask:n(c,["shapes","subtractShapes"])},f=a[l%a.length];return r&&r.writes.push(this.stored(f,this.nextId,r)),this.ask("step",u,[],f).then(p=>p.step,()=>null)}))}stored(e,r,s){return new Promise(a=>e.pending.set(-r,n=>{for(let[i,o]of n.stored||[])s.adopt(i,o);a()}))}async release(){let e=await this.host();for(let r of this.members)r!==e&&Go(r,"worker released");this.members=e?[e]:[]}async lower(e,r,s=new Map,a=null){if(!e.length)return new Map;let n=await Promise.all(this.members.map(u=>u.opened)),i=this.members.filter((u,f)=>n[f]&&u.alive);if(!i.length)return null;let o=S1(e,s,i.length),c=await Promise.all(o.map((u,f)=>new Promise(p=>{let g=i[f],b=this.nextId++;a&&a.writes.push(this.stored(g,b,a)),g.pending.set(b,d=>p(d.error?null:new Map(Object.entries(d.lowered)))),g.worker.postMessage({type:"lower",id:b,keys:u,toleranceNm:r,store:a?.identity??null})})));if(c.every(u=>u===null))return null;let l=new Map;for(let u of c)for(let[f,p]of u||[])l.set(f,p);return l}close(){for(let e of this.members)Go(e,"worker closed");this.members=[]}};function Go(t,e){t.alive=!1,t.worker.terminate();let r=[...t.pending.values()];t.pending.clear();for(let s of r)s({error:e})}async function nh(t){let e=await t.header();if(!e)return null;let r=jr(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:r})).indices},async binding(s){return(await t.ask("binding",{index:s})).binding},free(){t.close()}}}function ih(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(r){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:r})).binding},free(){e?.close()}}}async function oh(t,e,r,s,{weights:a=new Map,workers:n}={}){if(!e.length)return new Map;let i=Ps.start(t,s,n??xn(e.length));if(!i)return null;try{return await i.lower(e,r,a)}finally{i.close()}}function ch(t,e){let r=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[s,a,n,i,o,c]=[r[4],r[5],r[6],r[7],r[8],r[9]],l=[1/0,1/0,-1/0,-1/0];for(let[u,f]of[[r[10],r[11]],[r[12],r[11]],[r[10],r[13]],[r[12],r[13]]]){let p=s*u+a*f+o,g=n*u+i*f+c;l[0]=Math.min(l[0],p),l[1]=Math.min(l[1],g),l[2]=Math.max(l[2],p),l[3]=Math.max(l[3],g)}return l}function dh(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=t.shapeCuts||new Uint32Array(0),a=t.edgeCuts||new Uint32Array(0),n=t.cutIndices||new Uint32Array(0),i=s.length,o=new Uint32Array(Math.max(1,i+n.length));for(let m=0;m<i;m+=2)o[m]=s[m]+i,o[m+1]=s[m+1];o.set(n,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),u=Math.min(e.length/4,r.length),f=new Uint32Array(Math.max(1,u+l.length)*7),p=new Uint32Array(e.buffer,e.byteOffset,e.length),g=0;for(let m=0;m<u;m+=1){if(r[m]&2147483648)continue;let h=g*7;f[h]=p[m*4],f[h+1]=p[m*4+1],f[h+2]=p[m*4+2],f[h+3]=p[m*4+3],f[h+4]=r[m],f[h+5]=(a[m*2]??0)+i,f[h+6]=a[m*2+1]??0,g+=1}let b=g,d=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let m=0;m<l.length;m+=1){let h=g*7;f[h]=d[m*4],f[h+1]=d[m*4+1],f[h+2]=d[m*4+2],f[h+3]=d[m*4+3],f[h+4]=(1073741824|l[m])>>>0,g+=1}return{edgeWords:f,cutWords:o,regionEdges:b,skirtEdges:g-b}}function Vo(t){return t.edgeWords?t:Object.assign(t,dh(t))}function uh(t,e,r=.05){let s=e.shapes.subarray(0,e.subtractShapes*20),a=t.shapes.length/20,n=new Uint32Array(t.shapes.length+s.length);n.set(t.shapes),n.set(s,t.shapes.length);let i=s.length/20,o=new Float64Array(i*4),[c,l,u,f]=[1/0,1/0,-1/0,-1/0];for(let R=0;R<i;R+=1){let P=ch(s,R);o.set(P,R*4),c=Math.min(c,P[0]),l=Math.min(l,P[1]),u=Math.max(u,P[2]),f=Math.max(f,P[3])}let[p,g]=[Math.floor(c),Math.floor(l)],b=i?Math.floor(u)-p+1:0,d=i?Math.floor(f)-g+1:0,m=(R,P,O)=>Math.min(O-1,Math.max(0,Math.floor(R)-P)),h=new Uint32Array(b*d+1),y=(R,P)=>{let[O,F]=[m(o[R*4],p,b),m(o[R*4+2],p,b)],[G,J]=[m(o[R*4+1],g,d),m(o[R*4+3],g,d)];for(let W=O;W<=F;W+=1)for(let Z=G;Z<=J;Z+=1)P(W*d+Z)};for(let R=0;R<i;R+=1)y(R,P=>{h[P+1]+=1});for(let R=0;R<b*d;R+=1)h[R+1]+=h[R];let w=new Uint32Array(h[b*d]),v=h.slice(0,b*d);for(let R=0;R<i;R+=1)y(R,P=>{w[v[P]++]=R});let x=[],T=[],S=new Uint32Array(i),A=0,N=(R,P,O,F)=>{let G=x.length;if(A+=1,i&&Math.floor(O)>=p&&Math.floor(R)<=p+b-1&&Math.floor(F)>=g&&Math.floor(P)<=g+d-1){let[J,W]=[m(R,p,b),m(O,p,b)],[Z,se]=[m(P,g,d),m(F,g,d)];for(let $=J;$<=W;$+=1)for(let q=Z;q<=se;q+=1){let ie=$*d+q;for(let Ee=h[ie];Ee<h[ie+1];Ee+=1){let Me=w[Ee];S[Me]!==A&&(S[Me]=A,o[Me*4]<=O&&R<=o[Me*4+2]&&o[Me*4+1]<=F&&P<=o[Me*4+3]&&x.push(a+Me))}}}T.push(G,x.length-G)};for(let R=t.subtractShapes;R<a;R+=1){let P=ch(t.shapes,R);N(P[0]-r,P[1]-r,P[2]+r,P[3]+r)}let _=a-t.subtractShapes,I=t.contourEdges||new Float32Array(0);for(let R=0;R+3<I.length;R+=4)N(Math.min(I[R],I[R+2])-r,Math.min(I[R+1],I[R+3])-r,Math.max(I[R],I[R+2])+r,Math.max(I[R+1],I[R+3])+r);let B=dh({...t,shapeCuts:new Uint32Array(T.slice(0,_*2)),edgeCuts:new Uint32Array(T.slice(_*2)),cutIndices:new Uint32Array(x)});return{shapes:n,...B}}function fh(t){let e=[];for(let r of t){if(r.role!=="mask"||r.zLow===void 0)continue;let s=t.find(a=>a.role==="copper"&&a.mark&&a.faceDown===r.faceDown);s&&e.push([r,s])}return e}function kn(t,e){return`step:${t.key}:${e.key}`}function hh(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=[];for(let f=0;f<r.length&&f*4+3<e.length;f+=1)r[f]&2147483648||s.push(f);if(!s.length)return null;let[a,n]=[e[s[0]*4],e[s[0]*4+1]],i=new Float32Array(s.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(s.length*4),l=new Uint32Array(s.length);s.forEach((f,p)=>{let[g,b,d,m]=e.subarray(f*4,f*4+4);i.set([a,n,g,b,d,m],p*6),c.set([g,b,d,m],p*4),l[p]=r[f],o[0]=Math.min(o[0],g,d),o[1]=Math.min(o[1],b,m),o[2]=Math.max(o[2],g,d),o[3]=Math.max(o[3],b,m)});let u=new Uint32Array(6);return u[0]=r[s[0]],u.set(new Uint32Array(Float32Array.from(o).buffer),2),Vo({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:u,batches:new Uint32Array([0,0,s.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var Rn={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function Ho(t){let e=Float32Array.from(t);for(let r=0;r<e.length;r+=1)Number.isFinite(e[r])||(e[r]=3e38);return e}var En=2,A1=[.5,.55,.64],_1=.5,I1=5e-4,R1={mask:"soldermask",silk:"silkscreen",paste:"paste"};function N1(t,e){let r=R1[e.role];return!!(t?.size&&r)&&t.has(B1(r,e.faceDown?"back":"front"))}function C1(t,e){let r=e?.soldermask?.front;return!t.soldermask&&r?.length>=3&&(t.soldermask={color:r,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function B1(t,e){return`${t}:${e}`}var O1=128*1048576,$o=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,r){let s=e.values,a=this.entries.get(s);return a?this.entries.delete(s):a={texture:r(),bytes:e.width*e.height*4},a.used=this.generation,this.entries.set(s,a),a.texture}bytes(){let e=0;for(let r of this.entries.values())e+=r.bytes;return e}trim(){let e=this.bytes();for(let[r,s]of this.entries){if(e<=this.budget)break;s.used!==this.generation&&(s.texture.destroy(),e-=s.bytes,this.entries.delete(r))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},Sn=.3,P1=2.5,F1=6,Fe=8,xe=Fe*Fe,js=512,j1=256,Eh=1536,Tn=15e-5,An=1e-5;function qo(t,e,r,s,a,n,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],u=c[1],f=c[2],p=c[3],g=l>=0?a:e,b=u>=0?n:r,d=f>=0?i:s;if(l*g+u*b+f*d+p<0)return!0}return!1}function wh(t,e,r,s,a,n,i,o,c,l){if(!t||!e)return 1/0;let u=t[0],f=t[1],p=t[3],g=t[4],b=t[5],d=t[7],m=t[8],h=t[9],y=t[11],w=t[12],v=t[13],x=t[15],T=e.width*.5,S=e.height*.5,A=0,N=c-n>l*2?2:1;for(let _=0;_<N;_+=1){let I=_===0?n:c,B=I+l,R=m*I+w,P=h*I+v,O=y*I+x,F=m*B+w,G=h*B+v,J=y*B+x;for(let W=0;W<4;W+=1){let Z=W&1?i:s,se=W&2?o:a,$=p*Z+d*se,q=$+O,ie=$+J;if(!(q>1e-9)||!(ie>1e-9))return 1/0;let Ee=u*Z+g*se,Me=f*Z+b*se,ht=((Ee+F)/ie-(Ee+R)/q)*T,We=((Me+G)/ie-(Me+P)/q)*S,C=Math.hypot(ht,We);C>A&&(A=C)}}if(r?.[3]){let _=1/r[3],I=Math.min(i,Math.max(s,r[0]*_)),B=Math.min(o,Math.max(a,r[1]*_)),R=Math.min(c,Math.max(n,r[2]*_)),P=R+l,O=p*I+d*B,F=O+y*R+x,G=O+y*P+x;if(!(F>1e-9)||!(G>1e-9))return 1/0;let J=u*I+g*B,W=f*I+b*B,Z=((J+m*P+w)/G-(J+m*R+w)/F)*T,se=((W+h*P+v)/G-(W+h*R+v)/F)*S,$=Math.hypot(Z,se);$>A&&(A=$)}return A}function vh(t,e,r,s){if(s<js)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let S=0;S<s;S+=1){let A=(r+S)*7,N=a[A],_=a[A+1],I=a[A+2],B=a[A+3];N<n&&(n=N),I<n&&(n=I),N>o&&(o=N),I>o&&(o=I),_<i&&(i=_),B<i&&(i=B),_>c&&(c=_),B>c&&(c=B)}let l=o-n,u=c-i;if(!(l>1e-6)||!(u>1e-6))return null;let f=Fe/l,p=Fe/u,g=new Uint32Array(xe),b=new Uint8Array(s);for(let S=0;S<s;S+=1){let A=(r+S)*7,N=.5*(a[A]+a[A+2]),_=.5*(a[A+1]+a[A+3]),I=Math.min(Fe-1,Math.max(0,(N-n)*f|0)),R=Math.min(Fe-1,Math.max(0,(_-i)*p|0))*Fe+I;b[S]=R,g[R]+=1}let d=new Uint32Array(xe),m=r;for(let S=0;S<xe;S+=1)d[S]=m,m+=g[S];let h=new Uint32Array(d),y=new Float32Array(xe).fill(1/0),w=new Float32Array(xe).fill(1/0),v=new Float32Array(xe).fill(-1/0),x=new Float32Array(xe).fill(-1/0);for(let S=0;S<s;S+=1){let A=b[S],N=(r+S)*7,_=h[A]*7;h[A]+=1;for(let O=0;O<7;O+=1)e[_+O]=t[N+O];let I=a[N],B=a[N+1],R=a[N+2],P=a[N+3];I<y[A]&&(y[A]=I),R<y[A]&&(y[A]=R),I>v[A]&&(v[A]=I),R>v[A]&&(v[A]=R),B<w[A]&&(w[A]=B),P<w[A]&&(w[A]=P),B>x[A]&&(x[A]=B),P>x[A]&&(x[A]=P)}let T=[];for(let S=0;S<xe;S+=1)g[S]&&T.push({first:d[S],count:g[S],x0:y[S]*.001-Tn,y0:-x[S]*.001-Tn,x1:v[S]*.001+Tn,y1:-w[S]*.001+Tn});return T}function L1(t,e){if(e<j1)return{data:t,tiles:null};let r=za/4,s=new Uint32Array(t.buffer||t,t.byteOffset||0,e*r),a=new Float32Array(t.buffer||t,t.byteOffset||0,e*r),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let I=0;I<e;I+=1){let B=I*r,R=a[B],P=a[B+1];R<n&&(n=R),R>o&&(o=R),P<i&&(i=P),P>c&&(c=P)}let l=o-n,u=c-i;if(!(l>1e-6)||!(u>1e-6))return{data:t,tiles:null};let f=Fe/l,p=Fe/u,g=new Uint32Array(xe),b=new Uint8Array(e);for(let I=0;I<e;I+=1){let B=I*r,R=Math.min(Fe-1,Math.max(0,(a[B]-n)*f|0)),O=Math.min(Fe-1,Math.max(0,(a[B+1]-i)*p|0))*Fe+R;b[I]=O,g[O]+=1}let d=new Uint32Array(xe),m=0;for(let I=0;I<xe;I+=1)d[I]=m,m+=g[I];let h=new Uint32Array(d),y=new ArrayBuffer(e*za),w=new Uint32Array(y),v=new Float32Array(xe).fill(1/0),x=new Float32Array(xe).fill(1/0),T=new Float32Array(xe).fill(1/0),S=new Float32Array(xe).fill(-1/0),A=new Float32Array(xe).fill(-1/0),N=new Float32Array(xe).fill(-1/0);for(let I=0;I<e;I+=1){let B=b[I],R=I*r,P=h[B]*r;h[B]+=1;for(let q=0;q<r;q+=1)w[P+q]=s[R+q];let O=a[R],F=a[R+1],G=a[R+2],J=(a[R+4]+G)*1.02+1e-5,W=a[R+6],Z=a[R+7],se=W<Z?W:Z,$=W>Z?W:Z;O-J<v[B]&&(v[B]=O-J),O+J>S[B]&&(S[B]=O+J),F-J<x[B]&&(x[B]=F-J),F+J>A[B]&&(A[B]=F+J),se<T[B]&&(T[B]=se),$>N[B]&&(N[B]=$)}let _=[];for(let I=0;I<xe;I+=1)g[I]&&_.push({first:d[I],count:g[I],x0:v[I],y0:x[I],z0:T[I],x1:S[I],y1:A[I],z1:N[I]});return{data:y,tiles:_}}function D1(t,e,r,s){if(s<Eh||s%3!==0)return null;let a=s/3,n=1/0,i=1/0,o=-1/0,c=-1/0,l=r*2,u=l+s*2;for(let _=l;_<u;_+=2){let I=t[_],B=t[_+1];I<n&&(n=I),I>o&&(o=I),B<i&&(i=B),B>c&&(c=B)}let f=o-n,p=c-i;if(!(f>1e-6)||!(p>1e-6))return null;let g=Fe/f,b=Fe/p,d=new Uint32Array(xe),m=new Uint8Array(a),h=1/3;for(let _=0;_<a;_+=1){let I=l+_*6,B=(t[I]+t[I+2]+t[I+4])*h,R=(t[I+1]+t[I+3]+t[I+5])*h,P=Math.min(Fe-1,Math.max(0,(B-n)*g|0)),F=Math.min(Fe-1,Math.max(0,(R-i)*b|0))*Fe+P;m[_]=F,d[F]+=1}let y=new Uint32Array(xe),w=r;for(let _=0;_<xe;_+=1)y[_]=w,w+=d[_]*3;let v=new Uint32Array(y),x=new Float32Array(xe).fill(1/0),T=new Float32Array(xe).fill(1/0),S=new Float32Array(xe).fill(-1/0),A=new Float32Array(xe).fill(-1/0);for(let _=0;_<a;_+=1){let I=m[_],B=l+_*6,R=v[I]*2;v[I]+=3;let P=t[B],O=t[B+1],F=t[B+2],G=t[B+3],J=t[B+4],W=t[B+5];e[R]=P,e[R+1]=O,e[R+2]=F,e[R+3]=G,e[R+4]=J,e[R+5]=W;let Z=P<F?P:F;J<Z&&(Z=J);let se=P>F?P:F;J>se&&(se=J);let $=O<G?O:G;W<$&&($=W);let q=O>G?O:G;W>q&&(q=W),Z<x[I]&&(x[I]=Z),se>S[I]&&(S[I]=se),$<T[I]&&(T[I]=$),q>A[I]&&(A[I]=q)}let N=[];for(let _=0;_<xe;_+=1)d[_]&&N.push({firstVertex:y[_],vertexCount:d[_]*3,x0:x[_]*.001-An,y0:-A[_]*.001-An,x1:S[_]*.001+An,y1:-T[_]*.001+An});return N}var xh=new WeakMap,kh=new WeakMap;function Yo(t){let e=xh.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:lu}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},xh.set(t,e)),e}function Sh(t){let e=Yo(t);if(!e.barrelLayout){let r=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:r,buffer:{type:"uniform"}},{binding:1,visibility:r,buffer:{type:"uniform"}},{binding:2,visibility:r,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},{binding:5,visibility:r,buffer:{type:"read-only-storage"}},{binding:6,visibility:r,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:uu}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:fu})}return e}function _n(t,e,r=t.sampleCount||1){let{barrelPipelineLayout:s,barrelModule:a,wallModule:n}=Sh(t.device),i=t.depthFormat,o=(l,u)=>e({label:`analytic-barrel${u?"-pick":""}`,layout:s,vertex:{module:a,entryPoint:"vs_barrel",constants:{PICK_PASS:u?1:0}},fragment:{module:a,entryPoint:u?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:u?1:r}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:s,vertex:{module:n,entryPoint:"vs_wall"},fragment:{module:n,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:Rn}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:s,vertex:{module:a,entryPoint:"vs_barrel_lod"},fragment:{module:a,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:s,vertex:{module:a,entryPoint:"vs_ghost"},fragment:{module:a,entryPoint:"fs_ghost",targets:[{format:t.format,blend:Rn}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:r}}),wallOpaque:c(!1),wallBlend:c(!0)}}function Wo(t,e=t.sampleCount||1){let r=Yo(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:r.layout,module:r.module}}function Jo(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Qo(t){let e=kh.get(t);return e||(e=new Map,kh.set(t,e)),e}function Xo(t,e=t.sampleCount||1){return Qo(t.device).get(Jo(t,e))?.ready||null}function Mh(t,e,r=t.sampleCount||1){let s=Qo(t.device),a=Jo(t,r);return s.get(a)?.ready||s.set(a,{ready:e,promise:Promise.resolve(e)}),e}function In(t,e,r,s){let a=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),n=(o,c,l,u,f=[],p=!1,g="none")=>{let b=Ua[u],d={format:t.depthFormat,depthWriteEnabled:b.depth,depthCompare:b.depth||b.depthTest?"greater":"always"};return t.stencil&&Object.assign(d,{stencilFront:b.face,stencilBack:b.face,stencilReadMask:b.read,stencilWriteMask:b.write}),s({label:`analytic-${o}${r?"-pick":""}`,layout:a,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:r?`${l}_pick`:l,...r?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:b.color?GPUColorWrite.ALL:0,...p&&!r?{blend:Rn}:{}}]},primitive:{topology:"triangle-list",cullMode:g},depthStencil:d,multisample:{count:r?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:n("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:n("shape","vs_shape","fs_shape","shapeAdd"),fan:n("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:n("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:n("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:n("cover","vs_cover","fs_cover","coverAdd"),coverClear:n("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:n("clear","vs_clear","fs_plain_mask","clear"),regionWall:n("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:n("skirt","vs_skirt","fs_skirt","solid"),...r?{}:{shapeLay:n("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:n("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:n("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:n("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:n("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:n("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:n("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:n("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:n("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintLow:n("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:n("region-step","vs_region_step","fs_region_step","coat"),step:n("step","vs_step","fs_step","coat"),clearLay:n("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:n("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:n("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:n("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:n("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:n("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var or=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let r=Yo(this.device);this.layout=r.layout,this.module=r.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=Bo(yr),this.writePalette();let s=Xo(e);this.pipelines=s||Mh(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:_n(e,a=>this.device.createRenderPipeline(a))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new $o(O1),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:hu});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:Rn}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Or(this.style.fieldColormap,st),0),e.set(Or(this.style.arrowColormap,st),st*4),e.set(this.style.arrowOutline,2*st*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=Bo(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Sh(this.device).barrelLayout;let e=this.pipelines.aux||_n(this.renderer,r=>this.device.createRenderPipeline(r),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:no,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(no),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let r=Xo(this.renderer,e);return r||Mh(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:_n(this.renderer,s=>this.device.createRenderPipeline(s),e)},e)}setWalls({data:e,count:r}){this.walls?.buffer.destroy(),this.walls=r?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:r,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,r){if(!this.walls)return 0;let s=this.activeSet().aux;return e.setPipeline(r?s.wallBlend:s.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,r,s={}){if(e&&e===this._lastViewMatrix&&r===this._lastViewLayerOffsets&&s===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=r,this._lastViewContext=s;let a=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(a.fill(0),r){let T=Math.min(256,r.length||0);for(let S=0;S<T;S+=1)a[S]=r[S]||0}let n=!this.layerOffsetsUploaded;if(!n){for(let T=0;T<256;T+=1)if(a[T]!==this.lastLayerOffsets[T]){n=!0;break}}n&&(this.lastLayerOffsets.set(a),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,a));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=G1(e),this.viewMatrix=e,this._frustumPlanes=Pa(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(r){let T=Math.min(256,r.length||0);for(let S=0;S<T;S+=1){let A=r[S]||0;A<c&&(c=A),A>l&&(l=A)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let u=this.renderer.barrelColor||[.55,.35,.16,1];i.set(u,4);let f=this._frameBoardLooks||this.boardLooks(),p=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],g=(s.boardOpacity??1)*(.15+.85*(s.assemblyOpacity??1));i[8]=p[0],i[9]=p[1],i[10]=p[2],i[11]=g;let b=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=b?1:0,o[13]=s.isolateNet||s.xray?1:0,o[14]=this.boardShown(s)?1:0,o[15]=this.boardShown(s)&&(s.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let d=!1;if(r){let T=r.length||0;for(let S=0;S<T;S+=1)if(Math.abs(r[S])>1e-12){d=!0;break}}this.separated=d,o[18]=this.separated?1:0;let m=this.edgePlated?u:p;i[20]=m[0],i[21]=m[1],i[22]=m[2],i[23]=g;let h=f.soldermask?.color||[.06,.16,.11];i[24]=h[0],i[25]=h[1],i[26]=h[2],i[27]=1;let y=this.renderer.canvas,w=y?.height?y.height*.5:0,v=y?.clientHeight>0?Math.max(1,y.height/y.clientHeight):1,x=w>0&&!s.flat?(s.interactive?F1:P1)*v:0;this._lodRadiusPx=x,i[28]=w,i[29]=x,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:r,skipped:s=0}){if(this.barrels?.buffer.destroy(),!r){this.barrels=null,this.renderer.invalidate?.();return}let a=L1(e,r);this.barrels={buffer:this.buffer(new Uint8Array(a.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:r,skipped:s,tiles:a.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,r,s=!1){let a=this.barrels.tiles,n=s?null:this._frustumPlanes;if(!a||!n){e.draw(r,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let u=0;u<a.length;u+=1){let f=a[u];qo(n,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(r,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(r,l,0,c)}encodeBarrels(e,r,s,a=!1){if(!this.barrels)return 0;s&&this.writeView(s,r,this.context);let n=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!a&&this._lodRadiusPx>0&&n.barrelLod&&(e.setPipeline(n.barrelLod),this.drawBarrelTiles(e,io,!1)),e.setPipeline(a?n.barrelPick:n.barrelColor),this.drawBarrelTiles(e,36,a),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,io,!1),1)}buffer(e,r,s){let a=Math.max(16,Math.ceil(e.byteLength/4)*4),n=this.device.createBuffer({label:s,size:a,usage:r|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(n,0,e),n}fieldTexture(e,r,s){let a=this.device.createTexture({label:"analytic-field",size:[e,r],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:a},s,{bytesPerRow:e*4},[e,r]),a}makePipelines(e,r,s=this.samples){return In(Wo(this.renderer,s),e,r,a=>this.device.createRenderPipeline(a))}static hasCachedPipelines(e,r=e.sampleCount||1){return!!Xo(e,r)}static prewarm(e,r=e.sampleCount||1){let s=Jo(e,r),a=Qo(e.device),n=a.get(s);if(n)return n.promise;let i=Wo(e,r),o=u=>e.device.createRenderPipelineAsync(u),c=async u=>Object.fromEntries(await Promise.all(Object.entries(u).map(async([f,p])=>[f,await p]))),l={ready:null,promise:null};return l.promise=Promise.all([c(In(i,e.format,!1,o)),r===(e.sampleCount||1)?c(In(i,"rg32uint",!0,o)):Promise.resolve(null),c(_n(e,o,r))]).then(([u,f,p])=>(l.ready={color:u,pick:f,aux:p},l.ready)).catch(()=>(a.delete(s),null)),a.set(s,l),r>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let r=new Map;this.slices=e.map(c=>this.uploadSlice(c,r));let s=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=s.get(c.layerId)||0;l|=c.faceDown?2:1,s.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&s.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(r),this.makeTwins();let a=e.map(c=>c.z),n=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...n)/1e3,-Math.max(...i)/1e3,Math.min(...a)],[Math.max(...n)/1e3,-Math.min(...i)/1e3,Math.max(...a)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(r=>r.destroy()),this.twinBuffers=[];let e=(r,s)=>{let a={...r,...s,uniform:this.device.createBuffer({label:`analytic-twin-${r.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return a.bindGroup=this.bindGroup(a),a};this.twins=new Map;for(let r of this.slices){if(r.zLow===void 0||r.role!=="mask"&&r.role!=="silk")continue;let s={low:e(r,{z:r.zLow})},a=r.role==="mask"&&this.slices.find(n=>n.role==="copper"&&n.mark&&n.faceDown===r.faceDown);if(a){let n=this.uploadOpenings(a,r,r.step),i=r.faceDown?a.zTop:a.zBottom;s.foot=e(a,{role:"footprint",z:r.z,dilate:I1,mark:!1,walls:!1,zTop:Math.max(r.z,i),zBottom:Math.min(r.z,i),...n})}this.twins.set(r,s)}}uploadOpenings(e,r,s=null){let a=s||uh(e.lowered,r.lowered),n=this.uploadEdges(a,`${e.key}-step`),i=this.buffer(a.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,n.edges,n.cuts),{...n,shapes:i}}uploadSlice(e,r=new Map){let{lowered:s}=e,a=GPUBufferUsage.STORAGE;if(!r.has(s)){let i=[],o=s.fanVertices,c=!1;for(let l=0;l<s.batches.length;l+=5){let[u,f,p,g,b]=s.batches.subarray(l,l+5),d=null;o.length&&p>=Eh&&p%3===0&&(c||(o=new Float32Array(s.fanVertices),c=!0),d=D1(s.fanVertices,o,f,p)),i.push({subtract:u===1,firstVertex:f,vertexCount:p,firstCover:g,coverCount:b,tiles:d})}r.set(s,{shapes:this.buffer(s.shapes,a,`analytic-shapes-${e.key}`),covers:this.buffer(s.covers,a,`analytic-covers-${e.key}`),fans:o.length?this.buffer(o,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:i,...this.uploadEdges(s,e.key)})}let n={...e,...r.get(s),uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:s.shapes.length/20,subtractShapes:s.subtractShapes,field:null};return n.bindGroup=this.bindGroup(n),n}uploadEdges(e,r){let{edgeWords:s,cutWords:a,regionEdges:n,skirtEdges:i}=Vo(e),o=s,c=null,l=null;return(n>=js||i>=js)&&(o=new Uint32Array(s),n>=js&&(c=vh(s,o,0,n)),i>=js&&(l=vh(s,o,n,i))),{edges:this.buffer(o,GPUBufferUsage.STORAGE,`analytic-edges-${r}`),regionEdges:n,skirtEdges:i,regionTiles:c,skirtTiles:l,cuts:this.buffer(a,GPUBufferUsage.STORAGE,`analytic-cuts-${r}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:r,width:s,height:a}=U1(e),n=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(s/256)*256,o=i===s?r:new Uint8Array(i*a);if(o!==r)for(let l=0;l<a;l+=1)o.set(r.subarray(l*s,(l+1)*s),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[s,a],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[s,a]),this.setBoardClip({texture:c,originMm:n,pitchMm:e.pitchMm,width:s,height:a}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let r of this.slices)r.bindGroup=this.bindGroup(r),r.plain&&(r.plain.bindGroup=this.bindGroup(r.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(r=>r.role!==void 0?r.role==="copper"&&r.layerId===Number(e):r.layerId===Number(e))}coversRole(e){let r={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!r&&this.slices.some(s=>s.role===r)}setOperationValues(e,r){this.clearOverlay(),this.valuesBuffer=this.buffer(Ho(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:r},this.rebind()}setFieldRasters(e,r,s=null){this.clearOverlay(!1),s&&(this.valuesBuffer=this.buffer(Ho(s),GPUBufferUsage.STORAGE,"analytic-values"));for(let a of this.slices){let n=e.get(a.key);if(!n)continue;let i=this.fieldCache.texture(n,()=>this.fieldTexture(n.width,n.height,Ho(n.values)));a.field={...n,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:r},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let r of this.slices)r.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let r of Object.values(e))r.bindGroup=this.bindGroup(r);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,r,s=null){let a=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),n=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));a.fill(0);let i=s?.color||e.color;a[0]=i[0],a[1]=i[1],a[2]=i[2],a[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;a[4]=e.z+.5*((r?.[c]||0)+(r?.[l]||0));let u=this.context?.flat?.get(e.layerId);u&&(a[4]=e.z-u.z,a[44]=u.offset[0]||0,a[45]=u.offset[1]||0);let f=e.role===void 0||e.role==="copper";n[5]=f?this.overlay.mode:0;let g=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";n[7]=f?2|(g?1:0):0;let b=f?e.field:null;if(n[6]=b?1:0,b){a[8]=b.originMm[0],a[9]=b.originMm[1];let h=b.pitchMm,y=Array.isArray(h);a[10]=y?h[0]:h,a[11]=y?h[1]:h,n[12]=b.width,n[13]=b.height}a[16]=this.overlay.range[0],a[17]=this.overlay.range[1];let d=e.bounds;if(a[20]=d[0],a[21]=d[1],a[22]=d[2],a[23]=d[3],a[24]=s?.metallic??0,a[25]=s?.roughness??.72,a[26]=e.faceDown??e.bottom?-1:1,a[27]=f?1:0,e.zTop!==void 0){let h=a[4]-e.z;a[28]=e.zBottom+h,a[29]=e.zTop+h}n[30]=e.subtractShapes||0,a[31]=e.dilate||0,this.eye&&(a[32]=this.eye[0],a[33]=this.eye[1],a[34]=this.eye[2],a[35]=this.eye[3]);let m=e.role!=="dielectric"?this.boardClip:null;m&&(a[36]=m.originMm[0],a[37]=m.originMm[1],a[38]=m.pitchMm,a[39]=m.pitchMm,n[40]=m.width,n[41]=m.height,n[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let r of this.renderer.entries||[]){let s=Number(r.layerId);if(r.kind!=="copper"||e.has(s))continue;let a=r.color||r.material?.baseColor;e.set(s,{color:a&&a.length<4?[...a,1]:a,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72})}for(let[r,s]of this.renderer.copperColors||[])e.has(r)||e.set(r,{color:s.length<4?[...s,1]:s,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let r of this.renderer.entries||[]){if(r.kind!=="board"||e[r.boardRole])continue;let s=r.color||r.material?.baseColor;e[r.boardRole]={color:s&&s.length<4?[...s,1]:s,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72}}return C1(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,r,s,a){if(e.role===void 0||e.role==="copper"){let c=r.get(e.layerId);if(!a.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...A1,1-(1-_1)**(1/l)]}}let n=a.boardOpacity??1,i=(c,l)=>{let u=s[c];if(!u)return null;let f=u.color||[1,1,1,1];return{...u,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=n*(.15+.85*(a.assemblyOpacity??1));return e.color?{...s.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=a.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*n*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*n*o):i("paste",c=>c)}slabBackFace(e,r){if(!e.pairedSlab||!this.eye)return!1;let[,,s,a]=this.eye;if(a){let n=s/a,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((r?.[o]||0)+(r?.[c]||0));return e.faceDown?n>e.zTop+l:n<e.zBottom+l}return e.faceDown?s<-1e-6:s>1e-6}encodeInto(e,r,s,a=!1,n={}){this.context=n,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,n.matrix&&this.writeView(n.matrix,r,n);let c=this.activeSet(),l=a?this.pipelines.pick:c.color,f=this.boardShown(n)&&(n.boardOpacity??1)>=.999,p=0;a||this.drawnLayers.fill(0);let g=this.slices;if(!a&&!n.flat&&this.eye){let[,,d,m]=this.eye;(m?d<0:d>0)&&(g=[...this.slices].reverse())}let b=!a&&!n.flat?new Set:null;for(let d of g){let m=d.role===void 0||d.role==="copper";if((m?s&&!s.has(d.layerId):a||d.role!=="dielectric"||!f)||m&&n.xray&&!a||n.onlySlices&&!n.onlySlices.has(d)||m&&!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none"||d.role==="dielectric"&&!d.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(d,n)||!a&&!n.flat&&!n.onlySlices&&m&&this.slabBackFace(d,r))continue;let h=!a&&!n.flat&&(d.walls||m&&d.pairedSlab)&&(!b||!b.has(d.layerId));this.encodeSlice(e,l,d,"opaque",r,this.lookFor(d,i,o,n),h),h&&b&&b.add(d.layerId),!a&&m&&(d.face===(d.bottom?"bottom":"top")||d.pairedSlab)&&(this.drawnLayers[d.layerId]=1),p+=1}return f&&!a&&(p+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),p}layerZ(e){let r=this.slices.filter(s=>(s.role===void 0||s.role==="copper")&&s.layerId===e).map(s=>s.z);return r.length?(Math.min(...r)+Math.max(...r))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,r){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(r)||(r.boardOpacity??1)<.999)return!1;let[,,s,a]=this.eye,n=a?s>this.skin.top:s<0,i=a?s<this.skin.bottom:s>0;return e.faceDown?n:i}encodeBlended(e,r,s,a={}){if(!this.stencil)return 0;this.context=a;let n=a===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=a===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(a),c=o&&(a.boardOpacity??1)<.999,l=0,u=a.xray?this.faintPipelines():this.activeSet().color,f=(d,m)=>{this.behindBoard(d,a)||(this.encodeSlice(e,u,d,m,r,this.lookFor(d,n,i,a)),l+=1)};for(let d of this.slices)c&&d.role==="dielectric"&&(!a.xray||d.skin)&&f(d,"blend");if(c&&(l+=this.encodeWalls(e,!0)),a.xray){let d=this.copperBackToFront(s,{oneFace:!0});this.xrayFaces=d.length;for(let m of d)f(m,"blend");return e.setStencilReference(1),l}let p=o&&(a.assemblyOpacity??1)>.01,g=d=>!N1(a.hiddenBoardLayers,d),b=new Set;for(let d of this.slices){if(d.role!=="mask"||!p||!g(d)||this.behindBoard(d,a))continue;let m=this.twins.get(d);if(!m?.foot){f(d,"mask");continue}let h=this.slices.filter(y=>y.role==="silk"&&y.faceDown===d.faceDown&&g(y)&&!this.behindBoard(y,a));for(let y of h)b.add(y);l+=this.encodeConformal(e,d,m,h,r,y=>this.lookFor(y,n,i,a))}for(let d of this.slices)d.role==="paste"&&g(d)&&!a.hidePaste&&!a.panelLayer&&(!s||s.has(d.offsetLayers?.[0]))&&f(d,"blend");for(let d of this.slices)d.role==="silk"&&p&&g(d)&&!b.has(d)&&f(d,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:r=!1,only:s=null}={}){let a=this.slices.filter(u=>(u.role===void 0||u.role==="copper")&&(!e||e.has(u.layerId))&&!(!u.outer&&u.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,n,i]=this.eye||[0,0,1,1],o=a.length?a.reduce((u,f)=>u+f.z,0)/a.length:0,c=i?n>o:n<0,l=c?"top":"bottom";return a.filter(u=>(!r||!u.face||u.face===l||!a.some(f=>f!==u&&f.layerId===u.layerId&&f.face===l))&&(!s||s.has(u))).sort((u,f)=>c?u.z-f.z:f.z-u.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,r=new Map,s=this.operationNets||[],a=(n,i,o,c,l,u)=>{if(!n)return;let f=e.get(n);f||e.set(n,f=new Set),f.add(i);let p=r.get(n);p?(p[0]=Math.min(p[0],o,l),p[1]=Math.min(p[1],c,u),p[2]=Math.max(p[2],o,l),p[3]=Math.max(p[3],c,u)):r.set(n,[Math.min(o,l),Math.min(c,u),Math.max(o,l),Math.max(c,u)])};for(let n of this.slices){if(!(n.role===void 0||n.role==="copper")||!n.lowered)continue;let{shapes:i,covers:o}=n.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let p=0;p+20<=c.length;p+=20){let g=s[c[p+1]]||0;if(!g)continue;let[b,d,m,h,y,w,v,x,T,S]=[l[p+4],l[p+5],l[p+6],l[p+7],l[p+8],l[p+9],l[p+10],l[p+11],l[p+12],l[p+13]],A=[b*v+d*x,b*T+d*x,b*v+d*S,b*T+d*S],N=[m*v+h*x,m*T+h*x,m*v+h*S,m*T+h*S];a(g,n,Math.min(...A)+y,Math.min(...N)+w,Math.max(...A)+y,Math.max(...N)+w)}let u=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let p=0;p+6<=u.length;p+=6)a(s[u[p]]||0,n,f[p+2],f[p+3],f[p+4],f[p+5])}return this.litIndex={slices:e,extents:r},this.litIndex}litFacingSlices(e,r=null){return new Set(this.copperBackToFront(r,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:r}=this.netIndex(),s=new Set;for(let a of e)for(let n of r.get(a)||[])s.add(n);return s}litExtent(e,r){let{extents:s}=this.netIndex(),a=null;for(let o of e){let c=s.get(o);c&&(a=a?[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[2],c[2]),Math.max(a[3],c[3])]:[...c])}if(!a)return null;let n=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],u=.5*((r?.[c]||0)+(r?.[l]||0));n=Math.min(n,(o.zBottom??o.z)+u),i=Math.max(i,(o.zTop??o.z)+u)}return[a[0]/1e3,-a[3]/1e3,n,a[2]/1e3,-a[1]/1e3,i]}encodeNetOnTop(e,r,s,a={}){if(!this.stencil)return 0;this.context={...a,isolateNet:!0};let n=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(s,{oneFace:!0,only:a.litNets?this.litSlices(a.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),u=i.get(c.layerId),f=this.sliceRect(l,r);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,r,u),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,n,l,"blend",r,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=a,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let r=this.faintBySamples.get(e);if(!r){let s=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),a=In(Wo(this.renderer,e),this.renderer.format,!1,n=>n);r={};for(let[n,i]of Object.entries(a))s.has(n)&&(r[n]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,r)}return r}onTopTwin(e){this.onTopTwins||=new Map;let r=this.onTopTwins.get(e);return r||(r={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},r.bindGroup=this.bindGroup(r),this.onTopTwins.set(e,r)),r}encodeSlice(e,r,s,a,n,i,o=s.walls){let c=this.drawnSlice(s),l=r===this.pipelines.pick?void 0:this.sliceRect(c,n);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,r,c,a,n,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,r){let s=this.viewport,a=this.viewMatrix;if(!s||!a||!e.bounds||this.context?.flat)return;let n=e.offsetLayers,i=n?n[0]:e.layerId,o=n?n[1]:e.layerId,c=.5*((r?.[i]||0)+(r?.[o]||0)),l=e.z+c,u=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,p=(e.zLow??e.z)+c,g=Math.min(l,u,f,p),b=Math.max(l,u,f,p),d=e.bounds,m=d[0]*.001,h=d[2]*.001,y=-d[1]*.001,w=-d[3]*.001,v=a[0],x=a[1],T=a[3],S=a[4],A=a[5],N=a[7],_=a[8],I=a[9],B=a[11],R=a[12],P=a[13],O=a[15],F=s.x,G=s.y,J=.5*s.width,W=.5*s.height,Z=1/0,se=1/0,$=-1/0,q=-1/0;for(let We=0;We<8;We+=1){let C=We&1?h:m,L=We&2?w:y,V=We&4?b:g,re=T*C+N*L+B*V+O;if(!(re>1e-9))return;let ge=1/re,ke=F+((v*C+S*L+_*V+R)*ge+1)*J,Ke=G+(1-(x*C+A*L+I*V+P)*ge)*W;ke<Z&&(Z=ke),ke>$&&($=ke),Ke<se&&(se=Ke),Ke>q&&(q=Ke)}let ie=Math.max(F,Math.floor(Z-En)),Ee=Math.max(G,Math.floor(se-En)),Me=Math.min(F+s.width,Math.ceil($+En)),ht=Math.min(G+s.height,Math.ceil(q+En));return Me<=ie||ht<=Ee?null:{x:ie,y:Ee,width:Me-ie,height:ht-Ee}}encodeSliceIn(e,r,s,a,n,i,o=s.walls){this.writeSlice(s,n,i),e.setBindGroup(0,s.bindGroup);let c=r!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,r,s,a,n,c):this.encodeAddsOnly(e,r,s),a==="opaque"&&o&&this.encodeSlabWalls(e,r,s,n)}drawWallTiles(e,r,s,a,n,i,o,c){let l=this._frustumPlanes,u=o-i;if(!s||!l){if(c>0&&this.wallPixels(u)<c)return;e.draw(r,n,0,a);return}let f=this.viewMatrix,p=this.renderer.canvas,g=this.eye,b=-1,d=0;for(let m=0;m<s.length;m+=1){let h=s[m];qo(l,h.x0,h.y0,i,h.x1,h.y1,o)||c>0&&wh(f,p,g,h.x0,h.y0,i,h.x1,h.y1,o,u)<c||(b>=0&&b+d===h.first?d+=h.count:(d>0&&e.draw(r,d,0,b),b=h.first,d=h.count))}d>0&&e.draw(r,d,0,b)}wallPixels(e){let r=this.viewMatrix,s=this.renderer.canvas;if(!r||!this.extent||!s)return 1/0;if(this._wallPixelsMatrix===r&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[a,n]=this.extent,i=wh(r,s,this.eye,a[0],a[1],a[2],n[0],n[1],n[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==r&&(this._wallPixelsMatrix=r,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let r=this.renderer?.canvas,s=r?.clientHeight>0?Math.max(1,r.height/r.clientHeight):1;return this.context?.interactive?e==="skirt"?1/0:Math.max(Sn,1.5*s):e==="skirt"?s>1?Math.max(Sn,.85*s):Sn:Sn*s}encodeSlabWalls(e,r,s,a=null){let n=s.offsetLayers,i=n?n[0]:s.layerId,o=n?n[1]:s.layerId,c=.5*((a?.[i]||0)+(a?.[o]||0)),l=(s.zBottom??s.z)+c,u=(s.zTop??s.z)+c,f=u-l,p=this.wallMinPixels("region"),g=this.wallMinPixels("skirt");!s.regionTiles&&!s.skirtTiles&&this.wallPixels(f)<Math.min(p,g)||(this.stencil&&e.setStencilReference(0),s.regionEdges&&Number.isFinite(p)&&(e.setPipeline(r.regionWall),this.drawWallTiles(e,6,s.regionTiles,0,s.regionEdges,l,u,p)),s.skirtEdges&&Number.isFinite(g)&&(e.setPipeline(r.skirt),this.drawWallTiles(e,12,s.skirtTiles,s.regionEdges,s.skirtEdges,l,u,g)))}encodeAddsOnly(e,r,s){let a=s.shapeCount-s.subtractShapes;a&&(e.setPipeline(r.shapeAdd),e.draw(6,a,0,s.subtractShapes))}encodeStencilled(e,r,s,a="opaque",n=null,i=!1){let o=(c,l=Ua[c].reference)=>{e.setPipeline(r[c]),e.setStencilReference(l)};this.encodeFill(e,s,o,a,n,i),a==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}encodeFill(e,r,s,a,n=null,i=!1){let o=a==="footprint";r.subtractShapes&&!o&&(s("shapeMask"),e.draw(6,r.subtractShapes,0,0)),o||this.encodeBatches(e,r,!0,s,a,n,i);let c=r.shapeCount-r.subtractShapes;c&&(a==="opaque"?s("shapeAdd",r.mark?33:32):s({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[a]),e.draw(6,c,0,r.subtractShapes)),this.encodeBatches(e,r,!1,s,a,n,i)}encodeConformal(e,r,{low:s,foot:a},n,i,o){let c=[r,s,a,...n,...n.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=z1(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let u=this.encodeConformalIn(e,r,{low:s,foot:a},n,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),u}encodeConformalIn(e,r,{low:s,foot:a},n,i,o){let c=this.activeSet().color,l=T=>Ua[T==="step"||T==="regionStep"?"coat":T],u=(T,S=l(T).reference)=>{e.setPipeline(c[T]),e.setStencilReference(S)},f=(T,S)=>{this.writeSlice(T,i,S),e.setBindGroup(0,T.bindGroup)},p=o(r),g=!this.context?.flat;f(a,p),this.encodeFill(e,a,u,"footprint",i,g),f(r,p),this.encodeFill(e,r,u,"mask",i,g),u("tintHigh"),e.draw(6),e.setBindGroup(0,a.bindGroup);let b=a.offsetLayers,d=b?b[0]:a.layerId,m=b?b[1]:a.layerId,h=.5*((i?.[d]||0)+(i?.[m]||0)),y=(a.zBottom??a.z??0)+h,w=(a.zTop??a.z??0)+h,v=this.wallMinPixels("region"),x=this.wallMinPixels("skirt");a.regionEdges&&Number.isFinite(v)&&(u("regionStep"),this.drawWallTiles(e,6,a.regionTiles,0,a.regionEdges,y,w,a.regionTiles?v:0)),a.skirtEdges&&Number.isFinite(x)&&(a.skirtTiles||this.wallPixels(w-y)>=x)&&(u("step"),this.drawWallTiles(e,12,a.skirtTiles,a.regionEdges,a.skirtEdges,y,w,x)),e.setBindGroup(0,r.bindGroup),u("clearLay"),e.draw(6),f(s,p),this.encodeFill(e,s,u,"mask",i,g),u("tintLow"),e.draw(6),u("clearLay"),e.draw(6);for(let T of n){let S=o(T);f(T,S),this.encodeFill(e,T,u,"onFoot",i,g),u("clear"),e.draw(6);let A=this.twins.get(T)?.low;A&&(f(A,S),this.encodeFill(e,A,u,"offFoot",i,g),u("clear"),e.draw(6))}return e.setBindGroup(0,r.bindGroup),u("clearFoot"),e.draw(6),e.setStencilReference(1),1+n.length}drawFanTiles(e,r,s,a){let n=r.tiles;if(!n||!a)return e.draw(r.vertexCount,1,r.firstVertex,0),r.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<n.length;l+=1){let u=n[l];qo(a,u.x0,u.y0,s,u.x1,u.y1,s)||(i>=0&&i+o===u.firstVertex?o+=u.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=u.firstVertex,o=u.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,r,s,a,n="opaque",i=null,o=!1){let c=r.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,u=r.z||0;if(l&&i){let f=r.offsetLayers,p=f?f[0]:r.layerId,g=f?f[1]:r.layerId;u+=.5*((i[p]||0)+(i[g]||0))}for(let f of r.batches){if(f.subtract!==s||!r.fans||(a("fan"),e.setVertexBuffer(0,r.fans),this.drawFanTiles(e,f,u,l)===0&&f.tiles&&l))continue;!s&&n==="opaque"&&(r.mark||r.role==="dielectric")&&(a("coverMark",r.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let g={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[n];a(s?"coverSubtract":g),e.draw(6,f.coverCount,0,f.firstCover),!s&&(f!==c||n==="footprint")&&(a("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*za),this.walls&&(e+=this.walls.count*du);let r=new Set;for(let s of this.slices.flatMap(a=>a.plain?[a,a.plain]:[a]))for(let a of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])a&&r.add(a);for(let s of r)e+=s.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let r=new Map;for(let s of this.slices){if(s.role!=="dielectric"||!s.lowered)continue;r.has(s.lowered)||r.set(s.lowered,hh(s.lowered));let a=r.get(s.lowered);a&&(s.plain=this.uploadSlice({...s,lowered:a,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let r of this.onTopTwins?.values()||[])r.uniform.destroy();this.onTopTwins=null;for(let r of this.twins?.values()||[])for(let s of Object.values(r))s.uniform.destroy();this.twinBuffers?.forEach(r=>r.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let r of this.slices.flatMap(s=>s.plain?[s,s.plain]:[s]))for(let s of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])s&&e.add(s);for(let r of e)r.destroy();this.fieldCache?.clear(),this.slices=[]}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function U1({data:t,width:e,height:r}){let s=e+2,a=r+2,n=new Uint8Array(s*a);for(let i=0;i<r;i+=1)for(let o=0;o<e;o+=1)if(t[i*e+o])for(let c=0;c<3;c+=1)n.fill(1,(i+c)*s+o,(i+c)*s+o+3);return{data:n,width:s,height:a}}function z1(t){let e=null;for(let r of t){if(r===void 0)return;if(!r)continue;if(!e){e={...r};continue}let s=Math.min(e.x,r.x),a=Math.min(e.y,r.y);e={x:s,y:a,width:Math.max(e.x+e.width,r.x+r.width)-s,height:Math.max(e.y+e.height,r.y+r.height)-a}}return e}function G1(t){let e=K1(Array.from(t,Number));if(!e)return[0,0,-1,0];let r=l=>[0,1,2,3].map(u=>e[u]*l[0]+e[4+u]*l[1]+e[8+u]*l[2]+e[12+u]*l[3]),s=r([0,0,1,0]),a=Math.hypot(s[0],s[1],s[2]);if(Math.abs(s[3])>1e-9*Math.max(a,1e-30))return[s[0]/s[3],s[1]/s[3],s[2]/s[3],1];let n=r([0,0,1,1]),i=r([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-n[l]/n[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function K1(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return r?e.map(s=>s/r):null}function Th(t,e=1536){if(!t||t.length<12)return null;let[r,s,a,n]=[1/0,1/0,-1/0,-1/0];for(let g=0;g+3<t.length;g+=4)r=Math.min(r,t[g],t[g+2]),a=Math.max(a,t[g],t[g+2]),s=Math.min(s,t[g+1],t[g+3]),n=Math.max(n,t[g+1],t[g+3]);let i=1;[r,s,a,n]=[r-i,s-i,a+i,n+i];let o=Math.max(Math.max(a-r,n-s)/e,.02),c=Math.max(1,Math.ceil((a-r)/o)),l=Math.max(1,Math.ceil((n-s)/o)),u=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let g=0;g+3<t.length;g+=4){let[b,d,m,h]=[t[g],t[g+1],t[g+2],t[g+3]];if(d===h)continue;let y=Math.max(0,Math.ceil((Math.min(d,h)-s)/o-.5)),w=Math.min(l-1,Math.floor((Math.max(d,h)-s)/o-.5));for(let v=y;v<=w;v+=1)f[v].push(g)}let p=[];for(let g=0;g<l;g+=1){let b=s+(g+.5)*o;p.length=0;for(let d of f[g]){let[m,h,y,w]=[t[d],t[d+1],t[d+2],t[d+3]];h<=b!=w<=b&&p.push(m+(b-h)/(w-h)*(y-m))}p.sort((d,m)=>d-m);for(let d=0;d+1<p.length;d+=2){let m=Math.max(0,Math.ceil((p[d]-r)/o-.5)),h=Math.min(c-1,Math.floor((p[d+1]-r)/o-.5));h>=m&&u.fill(1,g*c+m,g*c+h+1)}}return{data:u,width:c,height:l,originMm:[r,s],pitchMm:o}}function V1(t,e,r=0){let s=new Map((e||[]).map(a=>[Number(a.id),a]));for(let a of t||[]){let n=s.get(Number(a.layerId));if(a.kind!=="copper"||!n||!a.quantMin||!a.quantSize)continue;let i=a.quantSize[2]===1;return a.quantMin[2]+(i?0:a.quantSize[2]/2)-Number(n.z_mm||0)/1e3}return Number(r||0)/1e3}async function ec({renderer:t,layers:e,colorFor:r,bytes:s,wasm:a,toleranceNm:n,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:u=null,pool:f=null,netIds:p=null}){let g={},b=performance.now(),d=H=>{let ue=performance.now();g[H]=Math.round(ue-b),b=ue},m=l||await Cs(s,{wasm:a}),h=m.lowerSlice?m:null,y=async()=>h??=await Cs(s,{wasm:a});d("open");let w=V1(t.entries,e,c),{planned:v,unmatched:x}=Xf(m.header,e,w),T=new Map(e.map(H=>[Number(H.id),H])),S=performance.now(),A=[...new Set(v.map(H=>H.key))],N=n??wr,_=new Map,I=u?{cacheKey:u.cacheKey,wasmKey:Fr(),toleranceNm:N}:null;if(I){let H=A.filter(ue=>!_.has(ue));for(let[ue,it]of await Os(u.store,I,H))_.set(ue,it);g.cached=A.filter(ue=>_.has(ue)).length}let B=A.filter(H=>!_.has(H)),R=ah(m.header),P=new Set,O=I&&typeof u.store.adopt=="function"&&u.store.enabled!==!1?{identity:I,writes:[],adopt(H,ue){u.store.adopt(yn(I.cacheKey,I.wasmKey,I.toleranceNm,H),ue),P.add(H)}}:null,F=B.length?f?await f.lower(B,N,R,O):await oh(s,B,N,a??Ns(),{weights:R}):new Map;g.lowerIn=B.length?F?"workers":"main":"none";let G=new Map;for(let H of B){let ue=F?.get(H);G.set(H,ue||(await y()).lowerSlice(H,n)),_.set(H,ue?wn(ue):G.get(H))}let J=v.map(H=>({...H,color:H.role==="copper"?r(T.get(H.layerId)):H.color||[1,1,1,1],lowered:_.get(H.key)})),W=fh(J),Z=W.map(([H,ue])=>kn(H,ue)),se=I?await Os(u.store,I,Z):new Map,$=W.filter((H,ue)=>!se.has(Z[ue])),q=$.length&&f?await f.steps($.map(([H,ue])=>[ue.lowered,H.lowered]),O,$.map(([H,ue])=>kn(H,ue))):[],ie=new Map;$.forEach(([H,ue],it)=>{q[it]&&ie.set(kn(H,ue),q[it])}),W.forEach(([H],ue)=>{let it=ie.get(Z[ue]);H.step=se.get(Z[ue])||it&&wn(it)||null}),g.steps=`${se.size} cached, ${ie.size} in workers, ${W.length-se.size-ie.size} here`;let Ee=H=>!!F?.get(H)||ie.has(H),Me=new Map([...G,...ie].filter(([H])=>!(O&&Ee(H)))),ht=I&&Me.size?Uo(u.store,I,Me):Promise.resolve(),We=performance.now()-S;d("lower"),await or.prewarm(t);let C=new or(t);C.setSlices(J),d("slices");let L=J.find(H=>H.role==="dielectric"&&H.lowered?.contourEdges?.length)?.lowered.contourEdges,V=Th(L),re=await m.barrels();C.setBarrels(Yf(m.header,re,J,L)),C.setBoardClipMask(V),d("barrels");let ge=new Set;for(let H=0;H<re.words.length;H+=gn)ge.add(re.words[H]);C.edgePlated=!!m.header.stack?.edge_plating,C.setWalls(Jf(J,_,e,w)),d("walls");let ke=p?null:await m.netIndices?.(),Ke=p||Qf(ke?{header:m.header,netIndices:()=>ke}:m,i);C.setOperationNets(Ke),d("nets");let Sr=Promise.resolve();if(I){let H=ke?Uo(u.store,I,new Map([[Bs,eh(m.header,re,ke)]])):Promise.resolve(),ue=O?[...G.keys(),...ie.keys()].filter(Ee):[];Sr=Promise.all([ht,H,...O?.writes||[]]).then(()=>{if(ue.every(it=>P.has(it)))return sh(u.store,I)})}let xt=new Map;for(let H of o||[])H?.sourceUid&&(xt.has(H.sourceUid)||xt.set(H.sourceUid,[]),xt.get(H.sourceUid).push(H));return d("features"),h&&h!==m&&h.free(),{cacheWrites:Sr,pack:m,analytic:C,unmatched:x,lowerMs:We,timings:g,zOffset:w,operations:jr(m.header),overlay:null,netIds:Ke,featuresBySource:xt,barrelOperations:ge,lowered:_}}async function Nn(t,e){let r=(await t.pack.binding(e))?.source_uid,s=r?t.featuresBySource?.get(r)||[]:[],a=t.netIds?.[e]||0,n=s.find(i=>Number(i.netId)===a)||s[0];return n?Number(n.id):0}async function tc(t,e,r){let s=Jc+e;if(r.features.has(s))return s;let a=await t.pack.binding(e);if(!a)return 0;let n=String(a.refdes||""),i=String(a.pad_number||"");if(n&&!i)return Number(r.componentFeatures.get(n)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(r.features.set(s,{id:s,kind:String(a.source_kind||"copper"),...n?{designator:n}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(a.source_uid||""),bounds:null}),s)}function Ih(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let r=Do(e.values,t.operations),s=e.range||Lr(r);t.analytic.setOperationValues(r,s),t.overlay={...e,values:r,range:s}}else if(e.kind==="field_tiles"){let r=$f(e.tiles),s=e.range||Lr([...r.values()].flatMap(a=>[...Lr(a.values)]));t.analytic.setFieldRasters(r,s),t.overlay={...e,range:s,slices:[...r.keys()]}}else if(e.kind==="field_grid"){let r=mn(e.grid),s=e.range||Lr([...r.values()].flatMap(n=>[...Lr(n.values)])),a=e.values?Do(e.values,t.operations):null;t.analytic.setFieldRasters(r,s,a),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:s,slices:[...r.keys()],barrels:a,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Zo(t,e,r=!1){let[s,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/a-.5,o=(m,h)=>m<0||h<0||m>=t.width||h>=t.height?NaN:t.values[h*t.width+m],[c,l]=[Math.floor(n),Math.floor(i)],[u,f]=[n-c,i-l],p=o(c,l),g=o(c+1,l),b=o(c,l+1),d=o(c+1,l+1);return[p,g,b,d].every(Number.isFinite)?(p*(1-u)+g*u)*(1-f)+(b*(1-u)+d*u)*f:r?NaN:o(Math.floor(n+.5),Math.floor(i+.5))}function H1(t,e,r){let[s,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/a-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-r+1;l<=Math.floor(i)+r;l+=1)for(let u=Math.floor(n)-r+1;u<=Math.floor(n)+r;u+=1){if(u<0||l<0||u>=t.width||l>=t.height)continue;let f=t.values[l*t.width+u],p=(u-n)**2+(l-i)**2;Number.isFinite(f)&&p<c&&([o,c]=[f,p])}return o}function Rh(t){let e=new Map;for(let r of t.analytic.slices){if(!r.field||!(r.role===void 0||r.role==="copper"))continue;let s=e.get(r.layerId);(!s||r.z>s.z)&&e.set(r.layerId,r)}return[...e.values()].map(r=>({slice:r,key:r.key,layerId:r.layerId,cells:r.field.values.reduce((s,a)=>s+(Number.isFinite(a)?1:0),0)}))}function Nh(t,e){if(!e)return 0;let r=(t||[]).find(s=>s?.name===e)||(t||[]).find(s=>(s?.aliases||[]).includes(e));return r&&Number(r.id)||0}var Ah=48,q1=70,_h=2e-6,W1=.95;function X1(t,e,r,{spacingMm:s=null,floor:a=.001,density:n=q1,width:i=.07,minLength:o=.3}={}){let c=t.filter(w=>w.role==="copper"&&e.has(w.key)&&r.has(w.key)&&w.face===(w.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((w,v)=>[Math.min(w[0],v.bounds[0]),Math.min(w[1],v.bounds[1]),Math.max(w[2],v.bounds[2]),Math.max(w[3],v.bounds[3])],[1/0,1/0,-1/0,-1/0]),u=s||Math.max(l[2]-l[0],l[3]-l[1])/n,f=[];for(let w of c){let[v,x]=[e.get(w.key),r.get(w.key)],[T,S,A,N]=w.bounds;for(let _=l[0]+Math.ceil((T-l[0])/u)*u+u/2;_<=A;_+=u)for(let I=l[1]+Math.ceil((S-l[1])/u)*u+u/2;I<=N;I+=u){let B=Zo(v,[_,I],!0),R=Zo(x,[_,I],!0),P=Math.hypot(B,R);P>0&&f.push({face:w,x:_,y:I,jx:B,jy:R,size:P})}}let p=f.map(w=>w.size).sort((w,v)=>w-v),g=p.length?p[p.length-1]:0,b=p.length?p[Math.min(p.length-1,Math.floor(W1*p.length))]:0,d=f.filter(w=>w.size>=a*b),m=new ArrayBuffer(d.length*Ah),h=new Float32Array(m),y=new Uint32Array(m);return d.forEach((w,v)=>{let x=v*(Ah/4),[T,S]=w.face.offsetLayers||[w.face.layerId,w.face.layerId],A=w.face.bottom?-_h:_h,N=Math.min(1,w.size/b),_=.9*u*(o+(1-o)*Math.sqrt(N))/1e3;h.set([w.x/1e3,-w.y/1e3,w.face.z+A,i*u/1e3,w.jx/w.size,-w.jy/w.size,_,N],x),y.set([T,S,0,0],x+8)}),{data:m,count:d.length,spacingMm:u,max:g,reference:b}}function rc(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let r=t.analytic.style,s=X1(t.analytic.slices,mn(e.x),mn(e.y),{density:r.arrowDensity,width:r.arrowWidth,minLength:r.arrowMinLength});return t.analytic.setArrows(s),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:s.max,reference:s.reference,spacingMm:s.spacingMm},{count:s.count,max:s.max,reference:s.reference,spacingMm:s.spacingMm}}function Ch(t,e){let r=t.analytic.style,s=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(n=>r[n]!==s[n])&&t.vectorInput&&rc(t,t.vectorInput),s}function Bh(t,e){for(let r of t?.chunks||[]){let s=Number(r.first_operation_index);if(e>=s&&e<s+Number(r.operation_count||0))return r.slice_key}return null}function Cn(t,e,r,s=null,a=null,n=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||s&&o.key!==s||a&&!a.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],u=o.z+.5*((r?.[c]||0)+(r?.[l]||0)),f=(u-e.origin[2])/e.direction[2];if(!s&&!(f>0)||i&&f>=i.t)continue;let p=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],u],g=[p[0]*1e3,-p[1]*1e3],b=Zo(o.field,g);!Number.isFinite(b)&&n>0&&(b=H1(o.field,g,n)),Number.isFinite(b)&&(i={t:f,value:b,sliceKey:o.key,boardMm:g,world:p})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function sc(t,e,r=null){let s=t.overlay,a=s?.kind==="operation_values"?s.values[e]:s?.barrels?.[e],n=s?.kind!=="operation_values"&&Number.isFinite(a)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=s?.kind==="operation_values"||n?a:r?.value;return n&&(r={...r,sliceKey:"via barrel"}),{operationIndex:e,featureId:await Nn(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:s.quantity,units:s.units}:{},...r?{sliceKey:r.sliceKey,boardMm:r.boardMm,world:r.world}:{}}}var $1=2048,Y1=.22,Oh=2,Ph=1024,Fh=160;function J1(t,e,r){let s=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),a=new Int32Array(e*r),n=0,i=0;for(let o=0;o<s.length;o+=1)Number.isFinite(s[o])&&(a[i++]=o);for(;n<i;){let o=a[n++],c=o%e,l=(o-c)/e;for(let[u,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(u<0||f<0||u>=e||f>=r)continue;let p=f*e+u;Number.isFinite(s[p])||(s[p]=s[o],a[i++]=p)}}return s}function Q1(t,e,r){let[s,a,n,i]=t,o=(n-s)/1e3,c=(i-a)/1e3,l=(s+n)/2e3,u=-(a+i)/2e3,f=r-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*u/c,-e/f,1])}function Z1(t,e=$1){let r=t[2]-t[0],s=t[3]-t[1],a=e/Math.max(r,s,1e-9);return[Math.max(1,Math.round(r*a)),Math.max(1,Math.round(s*a))]}var ek=`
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
`,Bn=`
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
`,mt=64,tk=`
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
${Bn.slice(Bn.indexOf("fn cell("),Bn.indexOf("struct ReliefOut"))}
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
`,rk=`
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
`,On=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:Fh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(Fh),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:Bn.replace("PALETTE",rk).replace("PATCH_SIZE",String(mt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:tk});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=mt+1,r=new Uint16Array(mt*mt*6),s=0;for(let a=0;a<mt;a+=1)for(let n=0;n<mt;n+=1){let i=a*e+n;r.set([i,i+1,i+e,i+e,i+1,i+e+1],s),s+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:r.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,r),this.patchIndexBuffer}computeGrid(){let[e,r]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*r*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let s=this.gridPipeline(),a=this.device.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),n=this.device.createCommandEncoder(),i=n.beginComputePass({label:"relief-grid"});i.setPipeline(s),i.setBindGroup(0,a),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(r/8)),i.end(),this.device.queue.submit([n.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:ek});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:r,netId:s=0,heightShare:a=Y1}={}){let n=this.maskKey,i=this.mask&&n?.slices===this.analytic.slices&&n.nets===this.analytic.netsBuffer&&n.layer===e?.layerId&&n.net===s,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[u,f]=Z1(l);if(o)this.mask=o;else{let y=this.renderMask(e.layerId,l,u,f);this.mask=this.filterMask(y,u,f,s),y.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:s}}let p=J1(c.values,c.width,c.height),g=Float32Array.from(p,y=>Number.isFinite(y)?y:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},g,{bytesPerRow:c.width*4},[c.width,c.height]);let[b,d]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],m=Math.max(l[2]-l[0],l[3]-l[1])/1e3,h=[Math.min(Ph,Math.max(2,Math.ceil((l[2]-l[0])/b*Oh)+1)),Math.min(Ph,Math.max(2,Math.ceil((l[3]-l[1])/d*Oh)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=m*a,this.grid=h,this.vertexCount=(h[0]-1)*(h[1]-1)*6,this.params={field:c,pitch:[b,d],range:r||[0,1]},this.computeGrid(),this.patches=Math.ceil((h[0]-1)/mt)*Math.ceil((h[1]-1)/mt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let r=this.analytic.slices.filter(n=>n.layerId===e.layerId&&(n.role===void 0||n.role==="copper")),s=(r.length?r:[e]).map(n=>n.bounds),a=.05;return[Math.min(...s.map(n=>n[0]))-a,Math.min(...s.map(n=>n[1]))-a,Math.max(...s.map(n=>n[2]))+a,Math.max(...s.map(n=>n[3]))+a]}renderMask(e,r,s,a){let{analytic:n,renderer:i,device:o}=this,c=n.extent,l=(c?.[0][2]??-.01)-.001,u=(c?.[1][2]??.01)+.001,f=Q1(r,l,u),p=o.createTexture({label:"relief-pick",size:[s,a],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),g=o.createTexture({label:"relief-pick-depth",size:[s,a],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),b={view:g.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let d=o.createCommandEncoder(),m=d.beginRenderPass({colorAttachments:[{view:p.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b}),h=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&m.setStencilReference(1),n.encodeInto(m,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=h}return m.end(),o.queue.submit([d.finish()]),g.destroy(),p}filterMask(e,r,s,a){let{device:n}=this,i=n.createTexture({label:"relief-mask",size:[r,s],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=n.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});n.queue.writeBuffer(o,0,new Uint32Array([a>>>0,0,0,0]));let c=this.netPipeline(),l=n.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),u=n.createCommandEncoder(),f=u.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),n.queue.submit([u.finish()]),o.destroy(),i}encode(e,r){return this.ready?(this.writeUniform(r),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(mt*mt*6,this.patches),1):0}writeUniform(e){let r=new Float32Array(this.scratch),s=new Uint32Array(this.scratch);r.set(e,0),r.set(this.boundsMm,16),r.set(this.params.field.originMm,20),r.set(this.params.pitch,22),s[24]=this.params.field.width,s[25]=this.params.field.height,s[26]=this.grid[0],s[27]=this.grid[1],r.set(this.params.range,28),r[30]=this.base,r[31]=this.height,r.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,r,s,a]=this.boundsMm;return[e/1e3,-a/1e3,this.base,s/1e3,-r/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var sk="PRSMSH01",ak="prism.sim.mesh-pack",nk=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Lh(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let r=0;r<8;r+=1)if(e[r]!==sk.charCodeAt(r))return!1;return!0}async function ik(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Lh(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let r=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(r).arrayBuffer()}function ok(t){let e=new Uint8Array(t);if(!Lh(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let r=new DataView(t).getUint32(8,!0),s=JSON.parse(new TextDecoder().decode(e.subarray(12,12+r)));if(s.schema!==ak)throw new Error(`unexpected schema ${s.schema}`);if(s.version!=="a0")throw new Error(`unsupported mesh pack version ${s.version}`);let a=Math.ceil((12+r)/8)*8,n=(x,T,S,A)=>{let N=Number(T?.offset);if(!Number.isInteger(N)||N<0||N%8)throw new Error(`${A}: offset ${T?.offset} is not 8-aligned`);let _=a+N+S*x.BYTES_PER_ELEMENT;if(_>t.byteLength)throw new Error(`${A}: runs past the data (${_} > ${t.byteLength})`);return new x(t,a+N,S)},i=Ds(s.nodes,"nodes"),o=s.triangles||!s.quads?Ds(s.triangles,"triangles"):0,c=s.quads?Ds(s.quads,"quads"):0,l=o+c,u=n(Int32Array,s.nodes,i*2,"nodes"),f=s.triangles?n(Uint32Array,s.triangles,o*3,"triangles"):new Uint32Array(0);Pn(f,i,"triangles");let p=c?n(Uint32Array,s.quads,c*4,"quads"):new Uint32Array(0);Pn(p,i,"quads");let g=(x,T)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${T} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:n(Float32Array,x,l,`${T} ${x.name}`)}},b=(x,T)=>{let S=Ds(x.piece_vertices,`${T} piece_vertices`),A=Ds(x.piece_triangles,`${T} piece_triangles`),N={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:n(Int32Array,x.piece_vertices,S*2,`${T} piece_vertices`),triangles:n(Uint32Array,x.piece_triangles,A*3,`${T} piece_triangles`),element:n(Uint32Array,x.piece_element,A,`${T} piece_element`),piece:x.piece_id?n(Uint32Array,x.piece_id,A,`${T} piece_id`):null,pieceCount:A,vertexCount:S};return Pn(N.triangles,S,`${T} piece_triangles`),Pn(N.element,l,`${T} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(N.exactAreaNm2=Number(x.exact_area_nm2)),N.fields=(x.element_fields||[]).map(_=>g(_,`${T} element field`)),N.elementBase=0,N},d=(s.layers||[]).map((x,T)=>b(x,`layers[${T}] (${x.slice_key}, ${x.net_key})`)),m=s.domain?b({slice_key:"",net_key:"",...s.domain},"domain"):null,h=(s.element_fields||[]).map(x=>g(x,"element field")),y=new Uint32Array(l+1);for(let x=0;x<l;x+=1)y[x+1]=y[x]+(x<o?3:4);let w=new Uint32Array(f.length+p.length);w.set(f,0),w.set(p,f.length);let v=[...new Set(d.map(x=>x.sliceKey))];return{header:s,buffer:t,dataStart:a,nodes:u,triangles:f,quads:p,corners:w,cornerStart:y,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:s.group==null?null:String(s.group),edgeRanges:v.map(x=>({sliceKey:x,first:0,count:l})),layers:d,domain:m,fields:h,markers:(s.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function Ds(t,e){let r=Number(t?.count);if(!Number.isInteger(r)||r<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return r}function Pn(t,e,r){for(let s=0;s<t.length;s+=1)if(t[s]>=e)throw new Error(`${r}: index ${t[s]} at ${s} is out of range (${e})`)}async function Dh(t){return ok(await ik(t))}function jh(t){let e=1/0,r=-1/0;for(let s=0;s<t.length;s+=1){let a=t[s];a<e&&(e=a),a>r&&(r=a)}return e<=r?[e,r]:null}function ck(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:r}=t,s=0;for(let a=0;a+2<r.length;a+=3){let n=2*r[a],i=2*r[a+1],o=2*r[a+2];s+=Math.abs((e[i]-e[n])*(e[o+1]-e[n+1])-(e[o]-e[n])*(e[i+1]-e[n+1]))}return s*5e-13}function Uh(t,e){let{header:r}=t;return{key:e,label:r.label??"",run:r.run??null,pass:r.pass??null,kind:r.kind??null,bundleSha256:r.bundle_sha256??null,producer:r.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((s,a)=>s+a.pieceCount,0),layers:t.layers.map(s=>({sliceKey:s.sliceKey,netKey:s.netKey,pieceTriangles:s.pieceCount,areaMm2:ck(s),fields:(s.fields||[]).map(a=>a.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:Us(t),markers:t.markers.length,summary:r.summary??null}}function Dr(t,e){return t.fields.find(r=>r.name===e)||null}function zh(t,e,{count:r=20,order:s=null}={}){let a=Dr(t,e),n=(s||nk[e]||"descending")==="ascending",i=a?[{values:a.values,base:0,layer:null}]:fk(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(n?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,r))}function Gh(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function Kh(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function lk(t,e){return Kh(t,e).map(r=>[t.nodes[r*2],t.nodes[r*2+1]])}function nc(t,e){if(!(e>=0&&e<t.elementCount))return null;let r=lk(t,e),s={};for(let l of t.fields){let u=l.values[e];s[l.name]=Number.isFinite(u)?u:null}let a=[];for(let l of t.layers){let u=e-(l.elementBase||0);if(!l.fields?.length||u<0||u>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(p=>[p.name,Number.isFinite(p.values[u])?p.values[u]:null]));Object.values(f).some(p=>p!==null)&&a.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let n=r.map(l=>l[0]),i=r.map(l=>l[1]),o=l=>l.reduce((u,f)=>u+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:Kh(t,e),cornersMm:r.map(([l,u])=>[l/1e6,u/1e6]),centroidMm:[o(n),o(i)],boundsMm:[Math.min(...n)/1e6,Math.min(...i)/1e6,Math.max(...n)/1e6,Math.max(...i)/1e6],fields:s,...a.length?{layers:a}:{},units:Object.fromEntries(Us(t).map(l=>[l.name,l.unit]))}}function ac(t,e,r,s,a,n){return(r-t)*(n-e)-(s-e)*(a-t)}function Vh(t,e,r,s,a,n,i,o){let c=ac(t,e,r,s,i,o),l=ac(r,s,a,n,i,o),u=ac(a,n,t,e,i,o),f=c<0||l<0||u<0,p=c>0||l>0||u>0;return!(f&&p)}function dk(t,e,r,s){let a=1/0,n=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<a&&(a=t[x]),t[x]>i&&(i=t[x]),t[x+1]<n&&(n=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(a<=i)||!s)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-a),l=Math.max(1,o-n),u=Math.max(1,Math.sqrt(c*l*2/s)),f=Math.min(4096,Math.max(1,Math.ceil(c/u))),p=Math.min(4096,Math.max(1,Math.ceil(l/u))),g=c/f,b=l/p,d=new Int32Array(s*4),m=new Uint32Array(f*p+1),h=(x,T,S,A)=>Math.min(A-1,Math.max(0,Math.floor((x-T)/S)));for(let x=0;x<s;x+=1){let T=1/0,S=1/0,A=-1/0,N=-1/0;for(let P=r[x];P<r[x+1];P+=1){let O=t[e[P]*2],F=t[e[P]*2+1];O<T&&(T=O),O>A&&(A=O),F<S&&(S=F),F>N&&(N=F)}let _=h(T,a,g,f),I=h(A,a,g,f),B=h(S,n,b,p),R=h(N,n,b,p);d.set([_,I,B,R],x*4);for(let P=B;P<=R;P+=1)for(let O=_;O<=I;O+=1)m[P*f+O+1]+=1}for(let x=1;x<m.length;x+=1)m[x]+=m[x-1];let y=m.slice(),w=m.slice(0,f*p),v=new Uint32Array(y[f*p]);for(let x=0;x<s;x+=1){let[T,S,A,N]=d.subarray(x*4,x*4+4);for(let _=A;_<=N;_+=1)for(let I=T;I<=S;I+=1)v[w[_*f+I]++]=x}return{x0:a,y0:n,sx:g,sy:b,nx:f,ny:p,start:y,cells:v}}function Hh(t,e,r,s=null){t.grid??=dk(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:a,nodes:n,corners:i,cornerStart:o}=t;if(!a.nx)return-1;let c=(e-a.x0)/a.sx,l=(r-a.y0)/a.sy;if(!(c>=0&&l>=0&&c<=a.nx&&l<=a.ny))return-1;let u=Math.min(a.ny-1,Math.floor(l))*a.nx+Math.min(a.nx-1,Math.floor(c));for(let f=a.start[u];f<a.start[u+1];f+=1){let p=a.cells[f],g=o[p],b=i[g]*2;for(let d=g+1;d+1<o[p+1];d+=1){let m=i[d]*2,h=i[d+1]*2;if(Vh(n[b],n[b+1],n[m],n[m+1],n[h],n[h+1],e,r)&&(!s||s(p)))return p}}return-1}function uk(t,e){if(t.byElement)return t.byElement;let r=new Uint32Array(e+1);for(let n=0;n<t.pieceCount;n+=1)r[t.element[n]+1]+=1;for(let n=1;n<r.length;n+=1)r[n]+=r[n-1];let s=r.slice(0,e),a=new Uint32Array(t.pieceCount);for(let n=0;n<t.pieceCount;n+=1)a[s[t.element[n]]++]=n;return t.byElement={start:r,items:a},t.byElement}function qh(t,e,r,s,a){let{start:n,items:i}=uk(e,t.elementCount),o=e.vertices;for(let c=n[r];c<n[r+1];c+=1){let l=i[c],u=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,p=e.triangles[l*3+2]*2;if(Vh(o[u],o[u+1],o[f],o[f+1],o[p],o[p+1],s,a))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function Wh(t){let e=[];for(let r of[...t.layers.map(s=>s.sliceKey),...t.markers.flatMap(s=>s.sliceKeys)])e.includes(r)||e.push(r);return e}function Xh(t){return[...new Set(t.layers.map(e=>e.netKey))]}function $h(t){if(t.length===1)return t[0].pack;let e=t.reduce((h,{pack:y})=>h+y.nodeCount,0),r=t.reduce((h,{pack:y})=>h+y.elementCount,0),s=t.reduce((h,{pack:y})=>h+y.corners.length,0),a=new Int32Array(e*2),n=new Uint32Array(s),i=new Uint32Array(r+1),o=[];for(let{pack:h}of t)for(let y of h.fields)o.some(w=>w.name===y.name)||o.push({name:y.name,unit:y.unit});let c=o.map(({name:h,unit:y})=>({name:h,unit:y,values:new Float32Array(r).fill(NaN)})),l=[],u=[],f=[],p=[],g=0,b=0,d=0;for(let{key:h,pack:y}of t){a.set(y.nodes,g*2);for(let w=0;w<y.corners.length;w+=1)n[d+w]=y.corners[w]+g;for(let w=0;w<y.elementCount;w+=1)i[b+w+1]=d+y.cornerStart[w+1];for(let w of y.fields)c.find(v=>v.name===w.name).values.set(w.values,b);for(let w of y.layers){let v=new Uint32Array(w.element.length);for(let x=0;x<v.length;x+=1)v[x]=w.element[x]+b;l.push({...w,element:v,elementBase:b+w.elementBase,byElement:void 0,source:h})}u.push(...y.markers);for(let w of y.edgeRanges)f.push({...w,first:w.first+b});p.push({key:h,elementBase:b,elementCount:y.elementCount}),g+=y.nodeCount,b+=y.elementCount,d+=y.corners.length}let m=t[0].pack;return{header:{...m.header,label:m.header.group?`group ${m.header.group}`:m.header.label},nodes:a,corners:n,cornerStart:i,nodeCount:e,elementCount:r,group:m.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:u,sources:p}}function fk(t,e){return t.layers.map(r=>({layer:r,field:r.fields?.find(s=>s.name===e)||null})).filter(r=>r.field)}function Us(t){let e=t.fields.map(r=>({name:r.name,unit:r.unit,scope:"element",range:jh(r.values)}));for(let r of t.layers)for(let s of r.fields||[]){let a=e.find(i=>i.name===s.name),n=jh(s.values);a?a.scope==="layer"&&n&&(a.range=a.range?[Math.min(a.range[0],n[0]),Math.max(a.range[1],n[1])]:n):e.push({name:s.name,unit:s.unit,scope:"layer",range:n})}return e}var hk=2e-6,pk=3e-6,Yh=3e38,Fn=4294967295,Jh=192,oc=st,ic=48,bk=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:yr.fieldColormap,range:null,threshold:null});function Ur(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function Qh(t={},e=bk,r=null){let s={...e,...t||{}};if(xs(s.colormap),Ur(s.edgeColor),Ur(s.highlight),Ur(s.copperEdgeColor),s.edges===!0&&(s.edges="copper"),s.edges===!1&&(s.edges="off"),!["off","copper","all"].includes(s.edges))throw new TypeError(`edges must be off, copper or all, not ${s.edges}`);if(!["layers","domain","none"].includes(s.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${s.pieces}`);for(let a of["edgeWidth","edgeFadePx"]){if(!(Number(s[a])>=0&&Number(s[a])<=32))throw new RangeError(`${a} must be in [0, 32]`);s[a]=Number(s[a])}if(s.edgeOpacity=Math.min(1,Math.max(0,Number(s.edgeOpacity))),s.range!=null&&!(Array.isArray(s.range)&&s.range.length===2&&s.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(s.threshold!=null){let{value:a,hide:n="below",field:i=null}=s.threshold;if(!Number.isFinite(Number(a)))throw new TypeError("threshold.value must be a number");if(n!=="below"&&n!=="above")throw new TypeError("threshold.hide is below or above");s.threshold={value:Number(a),hide:n,field:i??null}}if(r){for(let a of[s.colorBy,s.threshold&&(s.threshold.field??s.colorBy)])if(a&&!Us(r).some(n=>n.name===a))throw new Error(`the mesh pack has no element field ${a}`);if(s.threshold&&!(s.threshold.field??s.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return s}function gk(t){let e=_r[t%_r.length],r=[.86,.87,.88];return e.map((s,a)=>s*.3+r[a]*.7)}function mk(t,e){let r=new Map;for(let s of t){let a=(e||[]).filter(u=>u.key===s&&(u.role===void 0||u.role==="copper"));if(!a.length)continue;let n=a[0],i=!!n.bottom,o=i?-1:1,c=i?n.zBottom??Math.min(...a.map(u=>u.z)):n.zTop??Math.max(...a.map(u=>u.z)),l=0;if(n.outer)for(let u of e)(u.role==="mask"||u.role==="paste"||u.role==="silk")&&!!u.faceDown===i&&(l=Math.max(l,o*(u.z-c)));r.set(s,{layerId:Number(n.layerId),face:c,sign:o,coat:l})}return r}var yk=`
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

const PALETTE = ${oc}u;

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
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${st-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${st-1}u);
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
`,wk={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},jn=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=Qh(),this.selected=-1,this.viewScratch=new ArrayBuffer(Jh),this.view=this.device.createBuffer({label:"mesh-view",size:Jh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([Yh,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Or(this.style.colormap,st)}get shown(){return!!this.pack}storage(e,r){let s=this.device.createBuffer({label:r,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(s,0,e.buffer,e.byteOffset,e.byteLength),s}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:r}=this,s=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:s});let a=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),n=e.createShaderModule({label:"mesh",code:yk}),i=(o,c,l,{blend:u=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:a,vertex:{module:n,entryPoint:c},fragment:{module:n,entryPoint:l,targets:[{format:r.format,...u?{blend:wk}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:r.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=Wh(e);let r=Xh(e),s=d=>(this.buffers.push(d),d);this.nodes=s(this.storage(e.nodes,"mesh-nodes"));let a=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);a.set(e.cornerStart,0),a.set(e.corners,e.cornerStart.length),a.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=s(this.storage(a,"mesh-element-data"));let n=vk(e);this.outlineStart=n.start,this.outlineCorners=s(this.storage(n.corners,"mesh-outline-corners")),this.outlineOwners=s(this.storage(n.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(d=>({slot:this.slices.indexOf(d.sliceKey),first:n.start[d.first]*3,count:(n.start[d.first+d.count]-n.start[d.first])*3}));let i=e.layers.map(d=>({...d,tint:gk(r.indexOf(d.netKey))}));if(e.domain)for(let d of this.slices)i.push({...e.domain,sliceKey:d,tint:[.78,.79,.8],domain:!0});let o=i.reduce((d,m)=>d+m.vertices.length,0),c=i.reduce((d,m)=>d+m.triangles.length,0),l=new Int32Array(o),u=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let p=0,g=0;for(let d of i){l.set(d.vertices,p);let m=p/2;for(let y=0;y<d.triangles.length;y+=1)u[g+y]=d.triangles[y]+m;let h=xk(d,e);for(let y=0;y<d.element.length;y+=1)f[g/3+y]=(d.element[y]|h[y]<<29)>>>0;this.layers.push({sliceKey:d.sliceKey,tint:d.tint,domain:!!d.domain,fields:d.domain?[]:d.fields||[],elementBase:d.elementBase||0,first:g,count:d.triangles.length}),p+=d.vertices.length,g+=d.triangles.length}this.pieceVertices=s(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=s(this.storage(u,"mesh-piece-triangles")),this.pieceOwners=s(this.storage(f,"mesh-piece-owners"));let b=[];for(let d of e.markers)for(let m of d.sliceKeys)b.push(d.x*1e-9,-d.y*1e-9,d.radius*1e-9,this.slices.indexOf(m));this.ringCount=b.length/4,this.rings=s(this.storage(Float32Array.from(b),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(ic/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=s(this.device.createBuffer({label:"mesh-table",size:oc*16+Math.max(ic,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let r=Qh(e,this.style,this.pack),s=r.colormap!==this.style.colormap;return this.style=r,s&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Or(this.style.colormap,st),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let r=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],s=r.reduce((o,{field:c})=>o+c.values.length,0),a=new Float32Array(s+4).fill(Yh),n=new Map,i=0;for(let{field:o,layer:c}of r){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(a[i+l]=o.values[l]);n.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(a,"mesh-values"),bases:n,vertexBase:s},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,r){return(r?this.values?.bases.get(`${e}:${r}`):void 0)??Fn}scopeOf(e){return!e||!this.pack?null:Dr(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:r}=this.style;return!e||!this.pack?[0,1]:r||Us(this.pack).find(s=>s.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:r}=this.style;return e?e.field??r:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let r=(s,a,n)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,s,a,n,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:r(this.nodes,this.outlineCorners,this.outlineOwners),pieces:r(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=mk(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(r=>!e.has(r))}sliceZ(e,r,s=!0){let a=this.slicePlacements().get(e);if(!a)return null;let n=r?.[a.layerId]||0;return a.face+n+a.sign*(a.coat+(s?pk:hk))}sliceShown(e,r){let s=this.slicePlacements().get(e);return!!s&&(!r||r.has(s.layerId))}encode(e,r,s,a){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let n=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=ic/4,u=new Set,f=(T,S,A,N,_,I)=>{let B=T*l;o.set([S??0,A??0,N?1:0,0],B),o.set(_,B+4),c.set(I,B+8)};this.slices.forEach((T,S)=>{let A=this.sliceShown(T,a);f(S,this.sliceZ(T,s,!1),this.sliceZ(T,s,!0),A,[0,0,0,0],[Fn,Fn,0,0]),A&&u.add(S)});let p=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,g=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,b=[],d=i.pieces==="none"?"layers":i.pieces,m=i.pieces!=="none",h=m||i.edges!=="off";this.layers.forEach((T,S)=>{let A=this.slices.length+S,N=h&&d===(T.domain?"domain":"layers")&&this.sliceShown(T.sliceKey,a);f(A,this.sliceZ(T.sliceKey,s,!1),0,N,[...T.tint,1],[this.layerBase(S,p),this.layerBase(S,g),T.elementBase,m?1:0]),N&&T.count&&b.push({slot:A,layer:T})}),this.device.queue.writeBuffer(this.table,oc*16,o),this.writeView(r,{colorLayer:p,limitLayer:g});let y=0,w=0;if(b.length){e.setPipeline(n.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:T,layer:S}of b)e.draw(S.count,1,S.first,T),y+=1,w+=S.count/3}let v=i.edges==="all"?this.edgeRanges.filter(T=>u.has(T.slot)&&T.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let T=this.outlineStart[x]*3,S=(this.outlineStart[x+1]-this.outlineStart[x])*3;v=this.pack.edgeRanges.filter(N=>x>=N.first&&x<N.first+N.count).map(N=>({slot:this.slices.indexOf(N.sliceKey),first:T,count:S})).filter(N=>u.has(N.slot))}if(v.length){e.setPipeline(n.elements),e.setBindGroup(0,this.bindGroups.elements);for(let T of v)e.draw(T.count,1,T.first,T.slot),y+=1,w+=T.count/3}return i.markers&&this.ringCount&&u.size&&(e.setPipeline(n.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),y+=1,w+=this.ringCount*2),{draws:y,triangles:w}}writeView(e,{colorLayer:r=null,limitLayer:s=null}={}){let a=new Float32Array(this.viewScratch),n=new Uint32Array(this.viewScratch),{style:i}=this;a.fill(0),a.set(e,0),a.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),a[18]=i.edgeWidth,a[19]=i.edgeFadePx,a.set([...Ur(i.edgeColor),i.edgeOpacity],20),a.set([...Ur(i.highlight),1],24),a.set(this.colorRange(),28),a[30]=i.threshold?.value??0,n[31]=this.selected>=0?this.selected:Fn,n[32]=i.colorBy?r?3:1:0,n[33]=i.threshold?i.threshold.hide==="above"?2:1:0,n[34]=this.fieldBase(r?null:i.colorBy),n[35]=this.fieldBase(s?null:this.thresholdField()),n[36]=this.values?.vertexBase??0,n[37]=s?1:0,n[38]={off:0,copper:1,all:2}[i.edges],n[39]=this.elementBases?.corners??0,a.set([...Ur(i.copperEdgeColor),.95],40),n[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let r of this.buffers)e+=r.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function vk(t){let{corners:e,cornerStart:r,elementCount:s}=t,a=new Uint32Array(s+1);for(let c=0;c<s;c+=1)a[c+1]=a[c]+(r[c+1]-r[c]-2);let n=a[s],i=new Uint32Array(n*3),o=new Uint32Array(n);for(let c=0;c<s;c+=1){let l=r[c],u=r[c+1]-l,f=a[c];if(u===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[p,g,b,d]=e.subarray(l,l+4);i.set([p,g,b],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([p,b,d],f*3),o[f]=(c|3<<29)>>>0}return{start:a,corners:i,owners:o}}function xk(t,e){let{vertices:r,triangles:s,element:a}=t,n=s.length/3,i=new Int32Array(r.length/2),o=new Map;for(let p=0;p<i.length;p+=1){let g=`${r[p*2]},${r[p*2+1]}`,b=o.get(g);b===void 0&&o.set(g,b=o.size),i[p]=b}let c=o.size+1,l=(p,g)=>i[p]<i[g]?i[p]*c+i[g]:i[g]*c+i[p],u=new Map;for(let p=0;p<n;p+=1)for(let g=0;g<3;g+=1){let b=l(s[p*3+(g+1)%3],s[p*3+(g+2)%3]);u.set(b,(u.get(b)||0)+1)}let f=new Uint8Array(n);for(let p=0;p<n;p+=1){let g=a[p];for(let b=0;b<3;b+=1){let d=s[p*3+(b+1)%3],m=s[p*3+(b+2)%3];u.get(l(d,m))===1&&(kk(e,g,r[d*2],r[d*2+1],r[m*2],r[m*2+1])||(f[p]|=1<<b))}}return f}function kk(t,e,r,s,a,n){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,u=t.corners[i+(c+1)%o]*2,[f,p,g,b]=[t.nodes[l],t.nodes[l+1],t.nodes[u],t.nodes[u+1]],d=Math.hypot(g-f,b-p)||1,m=(h,y)=>Math.abs((g-f)*(y-p)-(b-p)*(h-f))/d;if(m(r,s)<=2&&m(a,n)<=2)return!0}return!1}function Zh(t){let e=new Map,r=null,s={},a=-1,n=null,i=d=>{let m=e.get(d);return m?.group?[...e].filter(([,h])=>h.group===m.group).map(([h,y])=>({key:h,pack:y})):[{key:d,pack:m}]},o=()=>{let d=t.renderer();return d?(d.meshOverlay??=new jn(d),d.meshOverlay):null},c=()=>r?n:null,l=d=>{let m=e.get(d);if(!m)return null;let h=Uh(m,d),y=o(),w=m.group?i(d).map(T=>T.key):null,v=d===r||!!(r&&w?.includes(r)),x=v&&y?.pack?Object.fromEntries([...y.slicePlacements()].map(([T,S])=>[T,S.layerId])):null;return{...h,groupMembers:w,shown:v,sliceLayers:x,unmatchedSlices:d===r&&y?y.unmatchedSlices():null}},u=()=>{let d=o(),m=c();if(!d||!m)return[];let h=t.visibleLayers();return d.slices.filter(y=>d.sliceShown(y,h))},f=d=>{let m=o(),h=m?.style.threshold,y=m?.thresholdField();if(!h||!y||!Dr(d,y))return null;let w=Dr(d,y).values;return v=>Gh(h,w[v])},p=(d,m,h=null)=>{let y=nc(d,m);return y?{pack:r,...y,...h?{sliceKey:h}:{}}:null},g=d=>{a=Number.isInteger(d)?d:-1,o()?.setSelection(a)},b=d=>{let m=o();if(r=d!=null&&e.has(String(d))?String(d):null,a=-1,n=r?$h(i(r)):null,!m)return r?l(r):null;if(m.setPack(c()),r)try{m.setStyle(s)}catch{s={},m.setStyle({colorBy:null,threshold:null,range:null})}return r?l(r):null};return{async loadMeshPack(d,{key:m=null}={}){let h=await Dh(d instanceof Uint8Array?d:new Uint8Array(d)),y=String(m??(h.header.label||`mesh ${e.size+1}`));e.set(y,h);let w=r&&h.group&&e.get(r)?.group===h.group;return(y===r||w)&&b(r),l(y)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:b,setMeshStyle(d){s={...s,...d||{}};let m=o();return!m||!c()?{...s}:m.setStyle(d||{})},setMeshSelection:g,meshElement(d){let m=c();return m?p(m,Number(d)):null},meshElementAt(d,m){let h=c(),y=o(),w=h&&y?t.worldRay(d,m):null;if(!w||Math.abs(w.direction[2])<1e-12)return null;let v=t.layerOffsets(),x=u().map(S=>({key:S,t:(y.sliceZ(S,v)-w.origin[2])/w.direction[2]})).filter(S=>S.t>0).sort((S,A)=>S.t-A.t),T=f(h);for(let{key:S,t:A}of x){let N=(w.origin[0]+A*w.direction[0])*1e9,_=-(w.origin[1]+A*w.direction[1])*1e9,I=h.edgeRanges.filter(O=>O.sliceKey===S),R=Hh(h,N,_,O=>I.some(F=>O>=F.first&&O<F.first+F.count)&&(!T||T(O)));if(R<0)continue;let P=h.layers.filter(O=>O.sliceKey===S).map(O=>({layer:O,hit:qh(h,O,R,N,_)})).filter(O=>O.hit).map(({layer:O,hit:F})=>({netKey:O.netKey,piece:F.piece,...O.fields?.length?{fields:Object.fromEntries(O.fields.map(G=>{let J=G.values[R-(O.elementBase||0)];return[G.name,Number.isFinite(J)?J:null]}))}:{}}));return{...p(h,R,S),pointMm:[N/1e6,_/1e6],copper:P}}return null},meshWorst({field:d,count:m=20,order:h=null}={}){let y=c();return y?zh(y,d,{count:m,order:h}):[]},frameMeshElement(d,{context:m=8,spanMm:h=null}={}){let y=c(),w=o(),v=y?nc(y,Number(d)):null,x=y?y.edgeRanges.filter(F=>Number(d)>=F.first&&Number(d)<F.first+F.count).map(F=>F.sliceKey):[],T=u(),S=x.find(F=>T.includes(F))||x[0]||T[0],A=S?w.sliceZ(S,t.layerOffsets()):null;if(!v||A==null)return!1;let[N,_,I,B]=v.boundsMm,R=(h??Math.max(I-N,B-_)*m)/2,[P,O]=v.centroidMm;return t.frame([(P-R)/1e3,-(O+R)/1e3,A,(P+R)/1e3,-(O-R)/1e3,A]),g(v.index),!0},meshMarkers(){let d=c(),m=o();if(!d||!m)return[];let h=t.layerOffsets(),y=new Set(u());return d.markers.map(w=>{let v=w.sliceKeys.find(T=>y.has(T)),x=v?m.sliceZ(v,h):null;return{...w,client:x==null?null:t.project([w.x*1e-9,-w.y*1e-9,x])}})},meshStats(){let d=t.renderer()?.meshOverlay;return{packs:e.size,shown:r,selection:a,gpuMemoryBytes:d?.gpuMemoryBytes()||0,unmatchedSlices:d?.unmatchedSlices()||[],style:d?.pack?d.style:{...s}}},unloadMeshPack(d){let m=String(d);e.delete(m),m===r&&b(null)}}}var Mk=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Ek=30,zs=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),ep=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function zr(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let a=0;a<4;a+=1)r[s*4+a]=t[a]*e[s*4]+t[4+a]*e[s*4+1]+t[8+a]*e[s*4+2]+t[12+a]*e[s*4+3];return r}function Sk([t,e,r]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,r,1]}function Tk([t,e,r]){return[t,0,0,0,0,e,0,0,0,0,r,0,0,0,0,1]}function cc(t,e){return zr(ep,zr(t,e))}function tp(t,e){return zr(t,e||Mk)}function Ln(t,e){let r=e.minMm,s=e.maxMm.map((a,n)=>Math.max(a-r[n],.2));return zr(ep,zr(t,zr(Sk(r),Tk(s))))}function rp(t){let e=Number(t?.[2])||0,r=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+r)/2+0,1]}function sp(t,e,r){return t.restricted?"restricted":!t.assetId||!e?"missing":r==="loaded"?null:r==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":zs[e.status]?e.status:"unknown"}function lc(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function ap(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&lc(e)?"load":"keep"}function np(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function Ak(t,e){if(!t)return[0,0,0];let r=Number(t.depth)||0,s=t.axis||[0,0,0],a=r*Math.max(0,Math.min(1,Number(e)||0))*Ek;return[0,1,2].map(n=>(Number(s[n])||0)*a)}function ip(t,e,r){let s=Ak(e,r);if(!s[0]&&!s[1]&&!s[2])return t;let a=[...t];return a[12]+=s[0],a[13]+=s[1],a[14]+=s[2],a}var dc=[.96,.62,.04,1],cp=[.22,.74,.97,1],lp=.45,_k=new Set(["waypoint","branch-point","auto"]),Ik=new Set(["bend","clearance"]),Gr=t=>Array.isArray(t)?t:[],Dn=t=>Number.isFinite(t),op=t=>!!(t&&t.length>=3&&Dn(t[0])&&Dn(t[1])&&Dn(t[2])),Rk=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...dc];function dp(t){let e=[];for(let r of Gr(t)){let s=r?.harness;if(typeof s=="string")for(let a of Gr(r.segments)){let n=a?.samplesMm;if(!Array.isArray(n)||n.length<6||n.length%3!==0||!n.every(Dn))continue;let i=Number(a.radiusMm);i>0&&e.push({harness:s,id:String(a.id??e.length),samplesMm:[...n],radiusMm:i,color:Rk(a.color),selected:!!a.selected,preview:!!a.preview})}}return e}function up(t){let e=[],r=[];for(let s of Gr(t)){let a=s?.harness;if(typeof a=="string"){for(let n of Gr(s.handles))op(n?.positionMm)&&e.push({harness:a,id:String(n.id??`${a}:handle:${e.length}`),kind:_k.has(n.kind)?n.kind:"waypoint",positionMm:n.positionMm.slice(0,3).map(Number),selected:!!n.selected});for(let n of Gr(s.flags))!op(n?.atMm)||!Ik.has(n.kind)||r.push({harness:a,id:String(n.id??`${a}:flag:${r.length}`),kind:n.kind,atMm:n.atMm.slice(0,3).map(Number),label:String(n.label??"")})}}return{handles:e,flags:r}}function fp(t,e){return JSON.stringify([!!t,Gr(e)])}function hp(t,e,r,s,{right:a,up:n}){if(!(s>0))return[...t];let i=e/s,o=-r/s;return t.map((c,l)=>c+a[l]*i+n[l]*o)}function pp(t,e,r=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=r}function bp({harness:t,target:e,fromMm:r,startPx:s,basis:a,pxPerMm:n}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...r],pointMm:[...r],startPx:[...s],basis:{right:[...a.right],up:[...a.up]},pxPerMm:n,moved:!1}}function gp(t,e,r=3){if(!t||!t.moved&&!pp(t.startPx,e,r))return null;let s=hp(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:s},phase:t.moved?"move":"start"}}function mp(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function Nk(t,e,r){let s=e[0]-t[0],a=e[1]-t[1],n=s*s+a*a,i=n>0?Math.max(0,Math.min(1,((r[0]-t[0])*s+(r[1]-t[1])*a)/n)):0;return{t:i,distance:Math.hypot(t[0]+i*s-r[0],t[1]+i*a-r[1])}}function yp(t,e,r,s,a=5){let n=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),u=l?r([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let p=[c[f*3+3],c[f*3+4],c[f*3+5]],g=r(p);if(u&&g){let{t:b,distance:d}=Nk(u,g,e),m=[0,1,2].map(y=>c[f*3+y]+b*(p[y]-c[f*3+y])),h=a+i.radiusMm*s(m);d<=h&&(!n||d<n.distancePx)&&(n={index:o,sample:f,t:b,pointMm:m,distancePx:d})}u=g}}),n}var Q_=512*1024*1024;var Lp=230,Mc=document,Nt,z,qe,qn,Wn,Xn,ai,ni,wt,Gn,Vs,ut,Be,Ye,Ck,Gs,Hs,Ce,de,ii,oi,$e,Kr,kr,yt,$s,Rt,oe=t=>Mc.querySelector(t),xr=t=>Mc.querySelectorAll(t);function Dp(t=document){Mc=t,Nt=oe("#app"),z=oe("#viewport"),qe=oe("#schematic-viewport"),qn=oe("#schematic-dom-layer"),Wn=oe("#schematic-flow-overlay"),Xn=oe("#bom-view"),ai=oe("#status")||{set textContent(e){}},ni=oe("#viewer-kind")||{set textContent(e){}},wt=oe("#selection")||{set textContent(e){}},Gn=oe("#diagnostics")||{set innerHTML(e){}},Vs=oe("#scene-stats"),ut=oe("#layers"),Be=oe("#search-controls"),Ye=oe("#view-controls"),$e=oe("#stackup-workspace-view"),Ck=oe("#fallback"),Gs=oe("#panel-labels"),Hs=oe("#schematic-labels"),Ce=oe("#axis-gizmo"),de=oe("#selection-card"),ii=oe("#primary-heading"),oi=oe("#primary-description"),Kr=oe("#mode-switch"),kr=oe("#system-labels"),yt=oe("#move-gizmo"),$s=oe("#harness-overlay"),Rt=oe("#system-help"),Nt.classList.add("workspace-pcb")}var Bk=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),Ok={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"};function Up(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function Yr(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:Pk(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function Pk(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function zp(){return{key:"",started:0,from:new Map,current:new Map}}function Gp(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function Kp(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=Up(),E=Yr(),M=null,je=zp(),ne=Gp(),X=Kp(),$n=[],Fk=5e3;var j,ce,ft,U,we,ur=new Map,It=performance.now(),Ue=0,Vr=0,Ys=null,Yn=null,Jn=null,uc=!1,De=!1,bc=null,Js=()=>!0,qs=!0;function Vp(t){let e=new Map((t.components||[]).map(s=>[s.uid,s])),r={};for(let s of t.terminals||[]){let a=s.net_uid;if(!a)continue;let n=e.get(s.component_uid)||{},i={designator:s.designator||n.designator||"",pin:s.pin||"",value:n.value||"",pcb_pad_id:s.pcb_pad_id||"",pcb_pad_source_uid:s.pcb_pad_source_uid||""};r[a]||(r[a]={terminals:[]});let o=r[a].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return r}function jk(t,e=E){if(!t||!e.scene?.features)return 0;let r=t.pcb_pad_source_uid||"";if(!r&&t.pcb_pad_id&&(r=(e.topology?.physical_objects||[]).find(a=>a.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!r)return 0;for(let[s,a]of e.scene.features.entries())if(a.sourceUid===r&&a.kind==="pad")return s;return 0}function Ec(t,e=E){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(r=>r.designator===t)}function Un(t,e){for(let r of Object.keys(t))delete t[r];Object.assign(t,e)}function Hp(){if(Vr&&(cancelAnimationFrame(Vr),Vr=0),window.removeEventListener("keydown",fg),M){for(let t of M.boards.values())t.abort?.abort(),Ws(t);M.scene.dispose(),M=null,E.renderer=null}Ws(),Ki(),E.renderer?.dispose?.(),E.renderer=null,j=null,ce?.dispose?.(),ce=null,ft=null,Ys=null,Js=()=>!0,qs=!0}function qp(){return Ue+=1,Hp(),Un(k,Up()),E=Yr(),Un(je,zp()),Un(ne,Gp()),Un(X,Kp()),$n=[],wc=NaN,vc=NaN,dr=null,U=null,we=null,ur=new Map,It=performance.now(),Ue}function Wp(t){t===Ue&&(Ue+=1,Hp())}function Hr(t){t!==Ue||Vr||(Vr=requestAnimationFrame(e=>{Vr=0,JM(e,t)}))}function Te(t){return t===Ue}async function Xp(t={}){let e=qp(),r={};if(E.topology=t.topology||window.__TOPOLOGY__||{},E.topology&&!E.topology.net_details&&(E.topology.net_details=Vp(E.topology)),E.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},E.viewerReadiness=t.readiness||E.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},Ys=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Jn=typeof t.onContextMenu=="function"?t.onContextMenu:null,Yn=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,Js=typeof t.isActive=="function"?t.isActive:()=>!0,qs=t.workspaceScope!=="3d",E.assetCache=t.assetCache||null,k.gpuBudgetBytes=fn,Dp(t.root||document),!Nt||!z)throw new Error("Semantic viewer shell is missing required DOM nodes");return await FM(e,r,t.onPerformanceEvent),{performance:r,...Sb(e),cameraState(){return U?{focus:[...U.targetFocus],azimuth:U.targetAzimuth,polar:U.targetPolar,distance:U.targetDistance,orthoScale:U.targetOrthoScale}:null},setCameraState(s){if(!U||!s||!Array.isArray(s.focus)||s.focus.length!==3)return!1;let a=[...s.focus,s.azimuth,s.polar,s.distance,s.orthoScale].map(Number);return a.every(Number.isFinite)?([U.targetFocus,U.targetAzimuth,U.targetPolar,U.targetDistance,U.targetOrthoScale]=[a.slice(0,3),...a.slice(3)],U.snap(),E.renderer?.invalidate?.(),!0):!1},...Zh({renderer:()=>Te(e)?E.renderer:null,visibleLayers:()=>k.mode==="3d"?E.visible3dLayers:null,layerOffsets:()=>Ks(),worldRay:hc,frame:s=>U?.frame(s),project:s=>lr(s,Ze)}),selectOccurrence:PM,setHighlightedNetIds(s){E.highlightedNetIds=s,E.renderer?.setEmphasizedNetIds(s)},resize(){E.renderer?.resize(),j?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&Fc()},setWorkspace(s){let a=s==="stackup"?"stackup":"pcb";k.workspace!==a&&og(a)},setHiddenComponents:ng,getComponentReferences(){return[...E.scene.componentFeatures.keys()]},async loadAnalyticPack(s,a={}){if(!E.renderer)return null;let n=performance.now();Ws();let i=Math.round(performance.now()-n),o=++E.analyticGeneration,c=await ec({renderer:E.renderer,layers:E.scene.layers,colorFor:u=>{let f=Zn(u,E);return f.length>=4?f.slice(0,4):[...f,1]},bytes:s,wasm:a.wasm,toleranceNm:a.toleranceNm,nets:E.scene.manifest?.nets,features:E.scene.manifest?.objectFeatures,boardZOffsetMm:E.scene.manifest?.boardZOffsetMm});if(o!==E.analyticGeneration||!E.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return E.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),E.analytic=c,E.analytic.timings={release:i,...E.analytic.timings},wp()},setAnalyticOverlay(s){if(!E.analytic)return null;let a=Ih(E.analytic,s);return E.reliefOptions&&vp(!1),a},setAnalyticRelief(s){return E.reliefOptions=s||null,vp(!0)},setAnalyticVectors(s){return E.analytic?rc(E.analytic,s):null},setAnalyticStyle(s){return E.analytic?Ch(E.analytic,s):null},analyticColormaps(){return{colormaps:Co,defaults:yr}},setClickSelect(s){k.clickSelect=s!==!1},analyticProbe(s,a){if(!E.analytic?.overlay||E.analytic.overlay.kind==="operation_values")return null;let n=hc(s,a);if(!n)return null;let i=k.mode==="3d"?E.visible3dLayers:null,o=Cn(E.analytic,n,Ks(),null,i,1);if(!o)return null;let{quantity:c,units:l}=E.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Cp(o.world)}},async analyticAt(s,a){if(!E.analytic)return null;let n=await dg(s,a);if(n?.kind!=="analytic")return null;let i=hc(s,a);if(!i||E.analytic.overlay?.kind==="operation_values")return sc(E.analytic,n.operationIndex);let o=Ks(),c=Bh(E.analytic.pack.header,n.operationIndex),l=c&&Cn(E.analytic,i,o,c)||Cn(E.analytic,i,o),u=await sc(E.analytic,n.operationIndex,l);return l?{...u,marker:Cp(l.world)}:u},analyticStats:wp,unloadAnalyticPack(){E.analyticGeneration+=1,Ws()},setLodOverride(s){E.renderer?.setLodOverride(s)},projectComponent(s){return ug(E,s,a=>lr(a,Ze))},projectPoint(s){return lr(s,Ze)},setViewMode:Yb,renderInset:iE,insetReady:Hb,releaseInset(s){ei.release(s)},insetBoard:()=>({scene:E.scene,topology:E.topology}),onSceneChange(s){return ti.add(s),()=>ti.delete(s)},insetStats(){return{...Kn,views:ei.size,targets:[he.width,he.height]}},insetSettings(s){return Object.assign(Rp,s||{}),{...Rp}},gpuIdle(){return E.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){OM(),Wp(e)}}}function wp(){let t=E.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function vp(t){let e=E.renderer;if(!e)return null;let r=E.reliefOptions,s=E.analytic?.overlay;if(!r||!s||s.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&U.frame(fr()),e.invalidate?.(),null}let a=Rh(E.analytic).sort((i,o)=>o.cells-i.cells),n=a.find(i=>i.key===r.sliceKey)||a[0];return n?(e.relief??=new On(E.analytic.analytic),e.relief.build(n.slice,{range:s.range,netId:Nh(E.scene.manifest?.nets,s.net),heightShare:r.heightShare}),t&&U.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:n.key,slices:a.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function $p(t,e=E){return M?.boards.get(e.key)===e?(await Lk(t,e)).slice():Yp(t,e)}function Lk(t,e){let r=M.downloads.get(t);return r||(r=Yp(t,e),M.downloads.set(t,r),r.then(()=>M?.downloads.delete(t),()=>M?.downloads.delete(t))),r}async function Yp(t,e){let r=yc(e);if(r)return new Uint8Array(await r(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return new Uint8Array(await s.arrayBuffer())}async function Dk(t,e,r){let s=t.semanticGeometry.assets||{};if(!s.analytic_pack)throw new Error("The analytic bundle names no pack");Ko(Ns());let a=performance.now(),[n,i]=await Promise.all([$p(s.analytic_pack,t),s.stackup?Cb(s.stackup,t).catch(()=>null):null]);if(r.analytic_pack_fetch_ms=performance.now()-a,r.analytic_pack_bytes=n.byteLength,t.loadedBytes+=n.byteLength,!Te(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await rh(t.assetCache,{cacheKey:o,wasmKey:Fr(),toleranceNm:wr}):!1;r.analytic_lowering_cached=c;let l=Ps.start(n,Ns(),c?1:xn(vn));a=performance.now();let u=c?(await Os(t.assetCache,{cacheKey:o,wasmKey:Fr(),toleranceNm:wr},[Bs])).get(Bs):null,f=u&&ih(u,l)||l&&await nh(l)||await Cs(n);if(r.analytic_pack_from_cache=!!u,r.analytic_pack_open_ms=performance.now()-a,r.analytic_pack_hosted=!!f.hosted,!Te(e))return f.free(),l?.close(),!1;let p=f.free.bind(f),g=!1;return f.free=()=>{g||(g=!0,p())},t.analyticSource={bytes:n,pack:f,stackup:i,pool:l,attaching:!1},t.scene.manifest=Qc(f.header,i),!0}async function Jp(t,e,r){let s=e.analyticSource,a=++e.analyticGeneration;e.renderer.stackupLooks=Zc(s.stackup);let n=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:u=>{let f=Zn(u,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:s.bytes,pack:s.pack,nets:e.scene.nets,cache:e.assetCache&&n?{store:e.assetCache,cacheKey:n}:null,pool:s.pool},o=performance.now(),c;s.attaching=!0;try{c=await ec(i)}catch(u){throw s.attaching=!1,Qp(e,s),u}s.attaching=!1;let l=s.pool;if(l&&c.pack.hosted){let u=()=>l.release();c.cacheWrites.then(u,u)}else l?.close();return s.pool=null,e.analyticSource===s&&(e.analyticSource=null),a!==e.analyticGeneration||!Te(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,r.analytic_board_ms=performance.now()-o,r.analytic_board=c.timings,ts(e.scene.manifest.bbox))}function Qp(t=E,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function Ws(t=E){Qp(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var Uk="prism.system_scene.a0",xp="model-proxy",zk=[.42,.45,.5,1],Gk=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function Je(){return M?[...M.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function Zp(t={}){let e=qp();if(Ys=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Jn=typeof t.onContextMenu=="function"?t.onContextMenu:null,Yn=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,Js=typeof t.isActive=="function"?t.isActive:()=>!0,qs=!1,k.gpuBudgetBytes=fn,Dp(t.root||document),!Nt||!z)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let r=await Qa.create(z);return Te(e)?(or.prewarm(r.host),M={scene:r,loadBundle:t.loadBundle,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,baseDescriptor:null,descriptor:null,move:fM(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],harnessSignature:"",harnessDrag:null,harnessClick:null,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},E=Yr({key:""}),U=new ss([-.1,-.1,-.01,.1,.1,.01]),jc(),ig(),rg(),pg(),RM(),ai.textContent="System scene",Hr(e),{...Sb(e),focusPlacement:Yk,selectBoardContext:gc,setEmphasisSets:nM,setSystemScene:Kk,frameNetEmphasis:iM,frameAll:oM,setMoveAllowed:hM,setMoveMode:Qn,setMoveSpace:pb,setRouteMode:TM,previewPose:pM,cancelMove:Nc,getMoveState:()=>M?hb():null,setAssemblyExplode:rM,setMoveSnap:sM,pickSurfaceAt:OE,setLabelsVisible:MM,setHelpVisible:mb,isHelpVisible:()=>!!(Rt&&!Rt.hidden),frameBoard:cM,frameParts:lM,resize(){M?.scene.resize()},setLodOverride(s){for(let a of Je())a.renderer.setLodOverride(s)},viewAxis(s,a=!1){!M||!["x","y","z"].includes(s)||(U.setAxis(s,!!a),M.bounds&&U.frame(M.bounds))},projectPoint(s,a){return Sp(s,a)},projectComponent(s,a){let n=M?.placements.get(String(a));return n?.board?ug(n.board,s,i=>Sp(i,a)):null},dispose(){Wp(e)}}):(r.dispose(),null)}function Kk(t){if(!M)return;if(t?.schema!==Uk)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);M.baseDescriptor=t,M.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],M.showHarnesses=t.showHarnesses!==!1;let e=M.move.target?(t.occurrences||[]).find(s=>s.path===M.move.target):null;e?!M.move.drag&&ub(M.move.preview,e.pose)&&(M.move.preview=null):(M.move.drag=null,M.move.preview=null,M.move.target=null),M.descriptor=fb();let r=new Set;for(let s of t.assets||[]){r.add(s.assetId);let a=M.boards.get(s.assetId),n=ap(a,s);if(n!=="create"){a.asset=s,n==="load"&&Mp(a,Ue);continue}a&&kp(s.assetId);let i=Yr({key:s.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:s,bundleUrl:s.bundleUrl,loadState:"waiting",abort:null}),M.boards.set(s.assetId,i),lc(s)&&Mp(i,Ue)}for(let s of[...M.boards.keys()])r.has(s)||kp(s);qr(),EM(),M.move.enabled&&(Zs({quiet:!0}),vt("sync"))}function kp(t){let e=M.boards.get(t);e?.abort?.abort(),M.boards.delete(t),M.scene.removeAsset(t),e&&(Ws(e),e.renderer=null),E===e&&Sc()}async function Mp(t,e){t.loadState="loading",t.abort=new AbortController;let r=()=>Te(e)&&M?.boards.get(t.key)===t&&!t.abort.signal.aborted;try{let s=await M.loadBundle(t.bundleUrl,t.abort.signal);if(!r())return;t.topology=s.topology||{},t.topology.net_details||(t.topology.net_details=Vp(t.topology)),t.semanticGeometry=s.semanticGeometry||{},t.viewerReadiness=s.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=s.assetCache||null;let a={};if(!await Nb(t,e,a)||!r())return;t.renderer=M.scene.asset(t.key),t.renderer.setBarrels(ro(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),ra(t);let n=await Jp(e,t,a);if(!r())return;t.scene.runtimeBounds=n||ts(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=rp(t.scene.runtimeBounds),t.loadState="loaded",t.performance=a,qr(),Pc(e,t).catch(i=>console.warn("Failed to load components",i))}catch(s){if(!r())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,s),t.loadState="failed",t.error=s?.message||String(s),M.scene.removeAsset(t.key),t.renderer=null,E===t&&Sc(),qr()}}function qr({relabel:t=!0}={}){let e=M?.descriptor;if(!e)return;let r=ci(),s=new Map((e.assets||[]).map(u=>[u.assetId,u])),a=new Map,n=[],i=new Map((e.occurrences||[]).map(u=>[u.path,u])),o=new Map,c=(u,f=new Set)=>{let p=o.get(u.path);if(p)return p;let g,b=u.parent!=null?i.get(u.parent):null;return b&&b!==u&&!f.has(b.path)?g=tp(c(b,new Set(f).add(u.path)),u.localMatrix):g=ip(u.worldMatrix,u.explode,M.explode),o.set(u.path,g),g};for(let u of np(e)){let f=c(u);if(u.kind==="entry"&&!u.restricted){if(!u.boundsMm)continue;let x=Ln(f,u.boundsMm),T=u.group?null:"loading",S=T?`stand-in:${T}`:null;S&&(M.scene.standIn(S,zs[T].color),a.has(S)||a.set(S,[]),a.get(S).push({matrix:x,key:u.path,hiddenLayers:[],explode:null})),n.push({occurrence:u,world:f,rendererId:S,board:null,matrix:x,worldBounds:St(x,[0,0,0,1,1,1]),standIn:T,child:!1,parent:null,group:!!u.group});continue}let p=u.kind!=="board"&&!u.restricted?Vk(u,f):null;if(p){a.has(p.rendererId)||a.set(p.rendererId,[]),a.get(p.rendererId).push({matrix:p.matrix,key:u.path,hiddenLayers:[],explode:null}),n.push({occurrence:u,world:f,rendererId:p.rendererId,board:null,matrix:p.matrix,worldBounds:p.worldBounds,standIn:null,model:!0,child:u.parent!=null,parent:u.parent??null,primitives:p.primitives});continue}if(u.kind==="body"||u.kind==="part")continue;let g=u.assetId?s.get(u.assetId):null,b=u.assetId?M.boards.get(u.assetId):null,d=sp(u,g,b?.loadState),m,h,y,w=g?.bundleToBoard??b?.bundleToBoard;if(!d&&b?.renderer&&w)m=b.key,h=cc(f,w),y=St(h,b.scene.runtimeBounds);else{if(!u.boundsMm)continue;let x=d||"loading";m=`stand-in:${x}`,M.scene.standIn(m,zs[x].color),h=Ln(f,u.boundsMm),y=St(h,[0,0,0,1,1,1])}a.has(m)||a.set(m,[]);let v=d?[]:[...M.hiddenLayers.get(u.path)||[]];a.get(m).push({matrix:h,key:u.path,hiddenLayers:v,explode:d?null:Ac(b,M.separation.get(u.path)||0)}),n.push({occurrence:u,world:f,rendererId:m,board:d?null:b,matrix:h,worldBounds:y,standIn:d,child:u.parent!=null,parent:u.parent??null})}for(let u of M.scene.assets.keys())a.has(u)||a.set(u,[]);M.scene.setOccurrences(a),M.groups=a;let l=M.placements;if(M.placed=n,M.placements=new Map(n.map(u=>[u.occurrence.path,u])),M.standInKey&&!M.placements.has(M.standInKey)&&(M.standInKey=null),M.bodyKey&&!M.placements.has(M.bodyKey)&&(M.bodyKey=null),t||!l)NM();else for(let u of n)u.label=l.get(u.occurrence.path)?.label;M.bounds=Ar(n.map(u=>u.worldBounds)),M.bounds&&(U.sceneRadius=Pt(M.bounds),M.framed||(U.frame(M.bounds),M.snapped||U.snap(),M.snapped=!0,n.some(u=>u.standIn==="loading")||(M.framed=!0)));for(let u of Je())li(u);r!=null&&(M.placements.get(r)?.board===E?k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(r):Sc()),db(),Bt()}function Vk(t,e){let r=t.model;if(!r?.glbKey)return null;let s=Ot(e,r.matrixMm||Ze),a=M.models.get(r.glbKey);if(a||Hk(r.glbKey),a?.state==="ready"){let n=cc(s,Gk);return{rendererId:`model:${r.glbKey}`,matrix:n,primitives:a.primitives,worldBounds:St(n,a.bounds)}}if(r.boundsMm){M.scene.standIn(xp,zk);let n=Ln(s,r.boundsMm);return{rendererId:xp,matrix:n,primitives:null,worldBounds:St(n,[0,0,0,1,1,1])}}return null}async function Hk(t){M.models.set(t,{state:"loading"});let e=Ue;try{let r=await Bd(new URL(`/api/catalog/models/${encodeURIComponent(t)}.glb`,location.href).toString(),{fetchCache:"force-cache"});if(!Te(e)||!M)return;if(!r.primitives.length)throw new Error("no primitives");let s=M.scene.asset(`model:${t}`);s.model=!0,s.setLodOverride(Ba);let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n of r.primitives){for(let i=0;i<3;i+=1)a[i]=Math.min(a[i],n.bounds[i]),a[i+3]=Math.max(a[i+3],n.bounds[i+3]);s.addPrimitive(n,{kind:"component",layerId:0,material:n.material,color:n.material.baseColor})}s.setBoardBounds(a),M.models.set(t,{state:"ready",bounds:a,primitives:r.primitives})}catch(r){console.warn("[prism-semantic-viewer] catalog model failed",t,r),M&&M.models.set(t,{state:"failed"})}M?.descriptor&&qr()}function ci(){return!M||!E.renderer||!eb()?null:E.renderer.occurrenceKeys[k.selectedOccurrence]??null}function Ep(){return M?M.bodyKey??M.standInKey??ci():null}function eb(){return!!(k.selectedFeatureId||k.activeNetId||M?.boardSelected)}function tb(t){if(E===t){M.standInKey=null,M.bodyKey=null;return}let e=De;De=!0;try{ze()}finally{De=e}M.standInKey=null,M.bodyKey=null,E=t,Ge()}function Sc(){ze(),E=Yr({key:""}),Ge()}function qk(t,e){let r=performance.now(),s=Math.max(0,t-It),a=Math.min(.05,(t-It)/1e3);if(It=t,!U)return;U.update(a),M.scene.resize(),we={layerId:0,viewport:{x:0,y:0,width:z.width,height:z.height},matrix:U.matrix(z.width,z.height,!1),lod:Fb(z.height/Math.min(devicePixelRatio||1,2),!1)};let n=Qr(),i=new Map;for(let o of Je()){let c=o.analytic?lb(o):0,l=o.analytic?Zk(o,c):cb(o);o.scene.copperRealism!==Wr(o)&&ra(o),o.renderer.setInnerCopperMode(Bb(!k.showBoard||eM(o),ob(o).size>0)),o.renderer.dimCopper=n;let u=o===E;i.set(o.renderer,{activeNetId:u?k.activeNetId:0,selectedFeatureId:u?k.selectedFeatureId:0,time:t/1e3,layerOffsets:l,visibleLayers:o.visible3dLayers,showBoard:k.showBoard,showComponents:k.showComponents,showPaste:c===0,componentOpacity:me(1-c/.1,0,1),boardOpacity:n?.34:1-c*.72,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:o.visibleTileIds})}M.inputs=i,M.scene.setSelectedOccurrence(E.renderer&&eb()?E.renderer.occurrenceBase+k.selectedOccurrence:-1),BM(t,i,n)&&(M.scene.render(we,o=>i.get(o)||sb(o,t)),hg(),CM()),IM(),gM();for(let o of Je())Ub(t,o);xc(s,performance.now()-r),kc(t),Hr(e)}function rb(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function Wk(t){return{...rb(t),showBoard:!1,showComponents:!0}}function sb(t,e){return t.model?Wk(e):rb(e)}function Xk(t,e){let r=performance.now();return M.scene.pick(we,t,e,s=>M.inputs.get(s)||sb(s,r))}function $k(t){let e=t.occurrenceKey!=null?M.placements.get(t.occurrenceKey):null;if(!e)return ze();let r=e.parent!=null?e.occurrence.path:null,s=ab(t.occurrenceKey);if(!s)return ze();if(s.standIn)return nb(s);if(!s.board){ib(s),gc(r);return}let a=s.board;if(k.isolateNet&&!Jk(a,s.occurrence.path,t.featureId))return ze();tb(a),k.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(s.occurrence.path),t.featureId&&!M.move.enabled?Er(t.featureId,!0):gc(r)}function ab(t){let e=t!=null?M?.placements.get(String(t))??null:null,r=new Set;for(;e?.parent&&!r.has(e.parent);)r.add(e.parent),e=M.placements.get(e.parent)??null;return e??null}function Yk(t){let e=ab(t);return e?e.standIn?(nb(e),"stand-in"):e.board?(tb(e.board),k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(ib(e),"board"):null}function nb(t){let e=De;De=!0;try{ze()}finally{De=e}M.standInKey=t.occurrence.path,M.bodyKey=null,M.move.enabled&&Zs(),De||Ys?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function ib(t){if(!M)return;let e=De;De=!0;try{ze()}finally{De=e}E=Yr({key:""}),Ge(),M.standInKey=null,M.bodyKey=t.occurrence.path,M.move.enabled&&Zs()}function gc(t=null){let e=M?.bodyKey!=null?M.placements.get(M.bodyKey)??null:null,r=k.selectedOccurrence,s=De;De=!0;try{ze()}finally{De=s}k.selectedOccurrence=r,M&&(M.bodyKey=e&&!e.standIn?e.occurrence.path:null,M.boardSelected=!e),di({kind:"board",sourceContext:"3D"},t)}function Jk(t,e,r){let s=Number(t.scene.features.get(Number(r))?.netId)||0;if(!s)return!1;let a=t.renderer.occurrenceKeys.indexOf(e);return a<0?!1:t.renderer.occurrenceEmphasis?.[a]?.has(s)?!0:t===E&&a===k.selectedOccurrence&&s===Number(k.activeNetId)}function Sp(t,e){let r=M?.placements.get(String(e));return r?lr(t,r.matrix):null}function ob(t=E){if(!M)return Xs();let e=new Set(t===E?Xs():[]);for(let r of t.renderer?.occurrenceEmphasis||[])if(r)for(let s of r.keys())e.add(Number(s));return e}function li(t){let e=M.groups.get(t.key)||[],r=new Set;for(let s of t.scene.copperLayers){let a=Number(s.id);e.some(n=>!M.hiddenLayers.get(n.key)?.has(a))&&r.add(a)}if(k.isolateNet){let s=new Set;for(let a of ob(t))for(let n of Lc(a,t))s.add(n);t.visible3dLayers=s.size?new Set([...r].filter(a=>s.has(a))):r}else t.visible3dLayers=r}function Tc(t,e){let r=t??(M.groups.get(E.key)||[]).map(s=>s.key);for(let s of r){let a=new Set(M.hiddenLayers.get(String(s))||[]);e(a,M.placements.get(String(s))?.board),M.hiddenLayers.set(String(s),a)}for(let s of Je()){let a=M.groups.get(s.key)||[];for(let n of a)n.hiddenLayers=[...M.hiddenLayers.get(n.key)||[]];s.renderer.setOccurrenceHiddenLayers(a.map(n=>n.hiddenLayers)),li(s)}Ge(),Bt()}function Qk(){let t=ci();if(t==null||!k.activeNetId)return;let e=Lc(k.activeNetId,E);e.size&&Tc([t],r=>{r.clear();for(let s of E.scene.copperLayers)e.has(Number(s.id))||r.add(Number(s.id))})}function cb(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),r=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((s,a)=>{e[Number(s.id)]=r-a}),t.scene.layerSteps=e,e}function lb(t){let e=(M.groups.get(t.key)||[])[0]?.key;return e==null?0:M.separation.get(e)||0}function Zk(t,e){let r=Ac(t,e)[0],s=`${r}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===s)return t.scene.analyticOffsets;let a=cb(t);for(let n=0;n<a.length;n+=1)t.scene.analyticOffsets[n]=a[n]*r;return t.scene.analyticOffsetSignature=s,t.scene.analyticOffsets}function Ac(t,e){let r=t?.scene.runtimeBounds,s=r?Math.hypot((r[3]-r[0])*1e3,(r[4]-r[1])*1e3):0;return[e*e*me(s*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function eM(t){return(M.groups.get(t.key)||[]).some(e=>(M.separation.get(e.key)||0)>.001)}function tM(t,e){let r=e!=null?[String(e)]:(M.groups.get(E.key)||[]).map(s=>s.key);for(let s of r)M.separation.set(s,t);for(let s of Je()){let a=M.groups.get(s.key)||[];s.renderer.setOccurrenceExplode(a.map(n=>Ac(s,M.separation.get(n.key)||0)))}Bt()}function rM(t){if(!M)return;let e=me(Number(t)||0,0,1);e!==M.explode&&(M.explode=e,qr({relabel:!1}))}function sM(t){M&&(M.move.snap=Ra(t,M.move.snap))}function aM(){return M.placed.map(t=>{let e=M.hiddenLayers.get(t.occurrence.path)||new Set,r=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:M.separation.get(t.occurrence.path)||0,layers:r?r.scene.copperLayers.map(s=>({id:Number(s.id),name:String(s.name),color:fi(ui(s,r)),visible:!e.has(Number(s.id))})):[]}})}function nM(t){return M?(M.emphasisSets=t,db()):null}function db(){if(!M)return[];let t=new Map;for(let[n,i]of M.groups)t.set(n,i.map(()=>null));let e=new Map;for(let n of M.groups.values())n.forEach((i,o)=>e.set(i.key,o));M.emphasisBounds=new Map;let r=M.emphasisSets.map(n=>{let i={key:n.key,color:n.color,lit:0,unresolved:[]},o=[];M.emphasisBounds.set(n.key,o);for(let c of n.members){let l=M.placements.get(c.occurrence),u=l?.board;if(!u){let m=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:m});continue}let f=hr(u.scene.nets,c.net),p=Number(f?.id)||0;if(!p){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let g=t.get(u.key),b=e.get(c.occurrence);if(!g||b==null)continue;g[b]=g[b]||new Map,g[b].has(p)||g[b].set(p,n.mark),i.lit+=1;let d=Tr(f.boundsMm);d&&o.push({occurrence:c.occurrence,box:St(l.matrix,d)})}return i}),s=M.emphasisSets.length>0;for(let n of Je())n.renderer.setOccurrenceEmphasis(s&&t.get(n.key)||null,{dimCopper:s});if(k.isolateNet)for(let n of Je())li(n);let a=JSON.stringify(r)!==JSON.stringify(M.emphasisReport);return M.emphasisReport=r,a&&M.onEmphasis?.(r),r}function iM(t=null,e=null){let r=[];for(let[a,n]of M?.emphasisBounds||[])if(!(t!=null&&a!==String(t)))for(let i of n)(e==null||i.occurrence===e)&&r.push(i.box);let s=Ar(r);return s?(U.frame(s),!0):!1}function oM(){M?.bounds&&U.frame(M.bounds)}function cM(t){let e=M?.placements.get(String(t));return e&&U.frame(e.worldBounds),!!e}function lM(t){let e=[];for(let s of Array.isArray(t)?t:[]){let a=M?.placements.get(String(s?.occurrence));if(a&&!s?.reference){a.worldBounds&&e.push(a.worldBounds);continue}let n=a?.board?.scene.componentFeatures.get(String(s?.reference)),i=n?a.board.scene.features.get(Number(n.featureId))?.bounds:null;i&&e.push(St(a.matrix,i))}let r=Ar(e);return r?(U.frame(r),!0):!1}var _c=.001,dM=90,Tp=["#e5484d","#30a46c","#3e63dd"],fc=["X","Y","Z"],uM="http://www.w3.org/2000/svg";function ub(t,e){if(!t||!e)return!1;let r=ar(t),s=ar(e),a=[...r.translationMm,...r.rotation],n=[...s.translationMm,...s.rotation];return a.every((i,o)=>Math.abs(i-n[o])<1e-6)}function fM(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...sr}}}function fb(){let t=M.baseDescriptor;return!t||!M.move.target||!M.move.preview?t:Wd(t,M.move.target,M.move.preview)}function Qs(){M.baseDescriptor&&(M.descriptor=fb(),qr({relabel:!1}))}function Ic(){let t=M.move.target;return t?M.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function hb(){let t=M.move,e=Ic();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:ar(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function vt(t){M.onMove?.({phase:t,...hb()})}function hM(t){M.move.allowed=!!t,M.move.allowed||Jr(),!M.move.allowed&&M.move.enabled&&Qn(!1)}function Qn(t,{space:e}={}){let r=!!t&&M.move.allowed;r!==M.move.enabled&&(r||bb(),M.move.enabled=r,e&&(M.move.space=e==="local"?"local":"world"),r&&(M.boardSelected=!0,Zs({quiet:!0})),vt("mode"))}function pb(t){M.move.space=t==="local"?"local":"world",vt("mode")}function Rc(){return M.bodyKey??M.standInKey??ci()}function Zs({quiet:t=!1}={}){if(!M)return;let e=Rc(),r=M.move.enabled&&e!=null?qd(M.baseDescriptor,e):null,s=r?.movable===!0&&r.parent==null?r.path:null;s!==M.move.target&&(bb(),M.move.target=s,t||vt("target"))}function bb(){let t=!!M.move.preview;M.move.drag=null,M.move.preview=null,M.move.target=null,t&&Qs()}function pM(t){M?.move.target&&(M.move.preview=t?ar(t):null,Qs(),vt("preview"))}function Nc(){!M||!M.move.preview&&!M.move.drag||(M.move.drag=null,M.move.preview=null,Qs(),vt("cancel"))}function bM(){let t=`${M.move.target}/`,e=Ar(M.placed.filter(r=>r.occurrence.path===M.move.target||r.occurrence.path.startsWith(t)).map(r=>r.worldBounds));return e?[0,1,2].map(r=>(e[r]+e[r+3])/2/_c):null}function cr(t){if(!we)return null;let e=Ca(we.matrix,Ie(t,_c),we.viewport);if(!e)return null;let r=z.getBoundingClientRect();return[e.x*r.width/z.width,e.y*r.height/z.height]}function gM(){let t=yt;if(!t)return;let e=M?.move.enabled?Ic():null,r=e&&typeof e.move=="object"?e.move:null,s=r?M.move.preview??e.pose:null,a=M?.move.enabled&&e&&we?r?.pivot==="origin"?[...s.translationMm]:bM():null,n=a?cr(a):null;if(!n){t.toggleAttribute("hidden",!0),M&&(M.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||mM(t);let{right:i,back:o}=U.basis(),c=cr(Le(a,i)),l=c?Math.hypot(c[0]-n[0],c[1]-n[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let u=dM/l,f=e?M.move.preview??e.pose:null,p=f&&(r||M.move.space==="local")?Kd(f):Vi,g=[];p.forEach((d,m)=>{let h=cr(Le(a,Ie(d,u))),y=t.querySelector(`[data-part="t${m}"]`),w=h&&Math.hypot(h[0]-n[0],h[1]-n[1])>12&&(!r||(r.translate||[]).includes(m));if(y.style.display=w?"":"none",w){let A=y.querySelector("line");A.setAttribute("x1",n[0]),A.setAttribute("y1",n[1]),A.setAttribute("x2",h[0]),A.setAttribute("y2",h[1]),y.querySelector("circle").setAttribute("cx",h[0]),y.querySelector("circle").setAttribute("cy",h[1]),y.querySelector("text").setAttribute("x",h[0]+9),y.querySelector("text").setAttribute("y",h[1]-7)}let v=Xd(d),x=tt(d,v),T=[];for(let A=0;A<=64;A+=1){let N=A/64*Math.PI*2,_=cr(Le(a,Ie(Le(Ie(v,Math.cos(N)),Ie(x,Math.sin(N))),u*.7)));_&&T.push(`${_[0].toFixed(1)},${_[1].toFixed(1)}`)}let S=t.querySelector(`[data-part="r${m}"]`);S.setAttribute("points",T.join(" ")),S.style.display=r&&!(r.rotate||[]).includes(m)?"none":"",g.push({axis:d,pxPerMm:h?[(h[0]-n[0])/u,(h[1]-n[1])/u]:[0,0]})});let b=t.querySelector('[data-part="pivot"]');b.setAttribute("cx",n[0]),b.setAttribute("cy",n[1]),M.gizmo={center:n,pivot:a,handles:g,back:o,limits:r}}function mM(t){let e=(r,s)=>{let a=document.createElementNS(uM,r);for(let[n,i]of Object.entries(s))a.setAttribute(n,i);return a};Tp.forEach((r,s)=>{let a=e("polyline",{"data-part":`r${s}`,class:"ring",stroke:r,fill:"none"}),n=e("title",{});n.textContent=`Rotate about ${fc[s]}`,a.append(n),t.append(a)}),Tp.forEach((r,s)=>{let a=e("g",{"data-part":`t${s}`,class:"arrow",stroke:r,fill:r}),n=e("title",{});n.textContent=`Move along ${fc[s]}`;let i=e("text",{stroke:"none"});i.textContent=fc[s],a.append(n,e("line",{}),e("circle",{r:6}),i),t.append(a)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",yM),t.addEventListener("pointermove",wM),t.addEventListener("pointerup",xM),t.addEventListener("pointercancel",()=>gb())}function yM(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!M||!e||!M.gizmo||!/^[tr][012]$/.test(e))return;let r=Ic();if(!r)return;t.preventDefault(),t.stopPropagation();let s=M.gizmo.limits;if(s&&!((e[0]==="t"?s.translate:s.rotate)||[]).includes(Number(e[1])))return;let a=yt.getBoundingClientRect();M.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:s?.rotateSnapDeg??null,handle:M.gizmo.handles[Number(e[1])],start:[t.clientX-a.left,t.clientY-a.top],startPose:ar(M.move.preview??r.pose),hadPreview:!!M.move.preview,center:M.gizmo.center,pivot:M.gizmo.pivot,back:M.gizmo.back,changed:!1};try{yt.setPointerCapture(t.pointerId)}catch{}}function wM(t){let e=M?.move.drag;if(!e)return;let r=yt.getBoundingClientRect(),s=[t.clientX-r.left,t.clientY-r.top],a=t.shiftKey,n=Hi(M.move.snap),i,o;if(e.kind==="translate"){let c=a?n.fineMm:n.mm,l=qi(Ud([s[0]-e.start[0],s[1]-e.start[1]],e.handle.pxPerMm),c);i=Vd(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(a||c<1?1:0)} mm`}else{let c=Gd(e.handle.axis,e.back,zd(e.center,e.start,s))*180/Math.PI,l=e.snapDeg??(a?n.fineDeg:n.deg),u=qi(c,l);i=Hd(e.startPose,e.handle.axis,u*Math.PI/180,e.pivot),o=`${u>=0?"+":""}${u.toFixed(0)}\xB0`}e.changed=e.changed||!ub(i,e.startPose),M.move.preview=ar(i),vM(o,s),Qs(),vt("preview")}function vM(t,e){let r=yt.querySelector('[data-part="readout"]');r.textContent=t,r.setAttribute("x",e[0]+14),r.setAttribute("y",e[1]-10)}function xM(t){let e=M?.move.drag;e&&(yt.hasPointerCapture?.(t.pointerId)&&yt.releasePointerCapture(t.pointerId),M.move.drag=null,yt.querySelector('[data-part="readout"]').textContent="",e.changed?vt("commit"):e.hadPreview||Nc())}function gb(){let t=M?.move.drag;return t?(M.move.drag=null,M.move.preview=t.hadPreview?t.startPose:null,yt.querySelector('[data-part="readout"]').textContent="",Qs(),vt("cancel"),!0):!1}function kM(t,e){let r=M.move;if(e==="escape"){if(Rt&&!Rt.hidden)Rt.hidden=!0;else if(!Jr()){if(!gb())if(r.preview)Nc();else if(r.enabled)Qn(!1);else return!1}return!0}if(e==="m"&&r.allowed)Qn(!r.enabled);else if(e==="l"&&r.enabled)pb(r.space==="world"?"local":"world");else if(e==="enter"&&r.preview&&!r.drag)vt("commit");else if(t.key==="?")mb(!!Rt?.hidden);else if(e==="a")U.frame(M.bounds||fr());else return!1;return!0}function mb(t){Rt&&(Rt.hidden=!t)}function MM(t){M&&(M.showLabels=!!t,kr&&(kr.hidden=!M.showLabels))}function EM(){if(!M)return;let t=fp(M.showHarnesses,M.harnesses);t!==M.harnessSignature&&(M.harnessSignature=t,M.showHarnesses||Jr(),M.harnessTubes=dp(M.showHarnesses?M.harnesses:[]),M.scene.setTubes(M.harnessTubes,SM),M.harnessOverlay.signature="",Eb(),at.key="")}function SM(t){let e=t.selected?cp:t.color||dc,r=t.preview?lp:Number.isFinite(e[3])?e[3]:1;return[e[0],e[1],e[2],r]}function TM(t){M&&(M.routeMode=!!t,M.routeMode||(Jr(),z?.style.cursor==="grab"&&(z.style.cursor="")))}function yb(t){let{right:e}=U.basis(),r=cr(t),s=cr(Le(t,e));return r&&s?Math.hypot(s[0]-r[0],s[1]-r[1]):0}function mc(t){if(!M?.harnessTubes.length||!we)return null;let e=z.getBoundingClientRect(),r=M.routeMode?10:5,s=yp(M.harnessTubes,[t.clientX-e.left,t.clientY-e.top],cr,yb,r);return s?{tube:M.harnessTubes[s.index],pointMm:s.pointMm}:null}function wb(t,e=!1){M&&(ze(),M.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Cc(t,e){M?.onHarness?.({type:"drag",phase:t,...mp(e)})}function vb(t,e){let r=bp({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:U.basis(),pxPerMm:yb(e.fromMm)});return r.pointerId=t.pointerId,r.capture=e.capture||"canvas",M.harnessDrag=r,r}function xb(t){let e=M?.harnessDrag;if(!e)return!1;let r=gp(e,[t.clientX,t.clientY]);return r&&(M.harnessDrag={...r.drag,pointerId:e.pointerId,capture:e.capture}),r&&M.routeMode&&M.move.allowed&&Cc(r.phase,M.harnessDrag),!0}function kb(t){let e=t?.capture==="overlay"?$s:z;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function Mb(t){let e=M?.harnessDrag;if(!e)return!1;if(kb(e),M.harnessDrag=null,M.routeMode&&M.move.allowed&&e.moved)return Cc("end",e),!0;let r=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return wb(r,t.shiftKey),!0}function Jr(){let t=M?.harnessDrag;return t?(kb(t),M.harnessDrag=null,t.moved&&M.routeMode&&M.move.allowed&&Cc("cancel",t),!0):!1}function AM(t){!M?.routeMode||!z||(z.style.cursor=mc(t)?"grab":"")}var _M="http://www.w3.org/2000/svg";function dt(t,e={}){let r=document.createElementNS(_M,t);for(let[s,a]of Object.entries(e))r.setAttribute(s,a);return r}function Eb(){let t=$s;if(!M||!t)return;if(!M.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),M.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(M.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===M.harnessOverlay.signature)return;let{handles:r,flags:s}=up(M.harnesses),a=[],n=[];for(let i of s){let o=dt("g",{class:`harness-flag ${i.kind}`});o.append(dt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(dt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=dt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),a.push(o),n.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of r){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=dt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(dt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(dt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(dt("circle",{r:6,class:"handle-body auto"})):c.append(dt("circle",{r:6,class:"handle-body"}),dt("circle",{r:2,class:"handle-dot"}));let l=dt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),a.push(c),n.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...a),t.toggleAttribute("hidden",!n.length),M.harnessOverlay={signature:e,items:n}}function IM(){let t=$s;if(!t||!M)return;if(!M.showHarnesses){t.toggleAttribute("hidden",!0);return}Eb();let e=M.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!(!e.length||!we))for(let r of e){let s=cr(r.atMm);r.node.style.display=s?"":"none",s&&r.node.setAttribute("transform",`translate(${s[0].toFixed(1)} ${s[1].toFixed(1)})`)}}function RM(){let t=$s;t&&(t.addEventListener("pointerdown",e=>{let r=e.target.closest?.("[data-harness-handle]");if(!M||!r)return;let s=M.harnessOverlay.items.find(a=>a.key===r.dataset.harnessHandle);if(!(!s||s.positionMm==null)){e.preventDefault(),e.stopPropagation(),vb(e,{harness:s.harness,kind:s.kind,id:s.id,fromMm:s.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{xb(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{Mb(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>Jr()))}function NM(){kr&&(M.labelsDrawn=null,kr.replaceChildren(...M.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let r=document.createElement("strong");r.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(r);let s=t.standIn?zs[t.standIn]?.label:"";if(s){let a=document.createElement("span");a.textContent=s,e.append(a)}return t.label=e,e})))}function CM(){if(!kr||!we)return;if(kr.hidden=!M.showLabels,!M.showLabels){M.labelsDrawn=null;return}let t=z.getBoundingClientRect(),e=Rc(),r=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(we.matrix,",")}`;if(M.labelsDrawn?.placed===M.placed&&M.labelsDrawn.key===r)return;M.labelsDrawn={placed:M.placed,key:r};let s=t.width/Math.max(1,z.width),a=t.height/Math.max(1,z.height);for(let n of M.placed){if(!n.label)continue;let[i,o,,c,l,u]=n.worldBounds,f=Ca(we.matrix,[(i+c)/2,(o+l)/2,u],we.viewport),p=f&&f.x>=0&&f.y>=0&&f.x<=z.width&&f.y<=z.height;n.label.hidden=!p,p&&(n.label.style.transform=`translate(${(f.x*s).toFixed(1)}px, ${(f.y*a).toFixed(1)}px) translate(-50%, -100%)`),n.label.classList.toggle("selected",e===n.occurrence.path)}}var at={scene:null,key:"",matrix:new Float32Array(16),at:0};function BM(t,e,r){let s=we.matrix,a=!1;for(let f=0;f<16;f+=1)if(s[f]!==at.matrix[f]){a=!0;break}if(at.scene!==M.scene&&(at.scene=M.scene,a=!0),a)return at.matrix.set(s),at.key="",at.at=t,!0;let n=[z.width,z.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,M.showLabels,M.explode,r,Wr(),Rc(),M.scene.tubeVersion];for(let f of M.scene.renderers){let p=e.get(f);n.push(f.version,f.occurrenceCount,f.selectedOccurrence,f.dimCopper,f.standIn?f.boxColor.join(","):"",p?[...p.visibleLayers].join(","):"",p?.layerOffsets?Array.prototype.join.call(p.layerOffsets,","):"")}let i=n.join("|"),o=!!(r||k.activeNetId||k.selectedFeatureId),c=i!==at.key,l=o&&t-at.at>=Vb;return c||l||t-at.at>Kb?(at.key=i,at.at=t,!0):!1}function Sb(t){return{isCurrent(){return Te(t)},nets:()=>E.scene.nets,quietly(e){De=!0;try{e()}finally{De=!1}},takeEcho(e){let r=Nf(e,bc);return bc=null,r},selectNet:Uc,selectFeature:Er,selectComponent:zc,clearSelection:ze,anyEmphasis:Qr,showNetProbe:Oc,restoreVisibility:Rb,isolating:()=>k.isolateNet,isolateLitNets:Xr,setNetIsolation:Zr,setGpuBudget(e){k.gpuBudgetBytes=e;for(let r of M?M.boards.values():[E])r.tiersCheckedAt=0},setStatsOverlay:Lb,stats:jb,pickAt(e,r){return dg(e,r)},getViewState:Tb,setLayerVisible:Jb,applyLayerPreset:Qb,setShowBoard:Zb,setShowComponents:eg,setShowPlaceholders:vE,setRealisticColors:ME,setBoardLayerVisible:kE,setSeparation:tg,showNetLayers:Dc}}function OM(){he.depth?.destroy(),Object.assign(he,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),ei.clear(),ti.clear(),dr=null}function Bt(){!Yn||uc||(uc=!0,queueMicrotask(()=>{uc=!1,Yn?.(Tb())}))}function Tb(){let t=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;return{mode:k.mode,layers:E.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:fi(ui(e)),visible:t.has(Number(e.id))})),boardLayers:xE(),showBoard:k.showBoard,showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,realisticColors:k.realisticColors,separation:M?M.separation.get(Ep())||0:k.separation,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||Qr(),...M?{boards:aM(),selectedBoard:Ep()}:{}}}function di(t,e=null){if(M?.move.enabled&&Zs(),De)return;bc=t;let r=M?.bodyKey??(E.renderer&&!E.renderer.identityOnly?E.renderer.occurrenceKeys[k.selectedOccurrence]:null),s=t&&r!=null?{...t,occurrence:r}:t;Ys?.(s&&e?{...s,part:e}:s)}function PM(t){let e=E.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function Bc(t){if(!t||!E.renderer||E.renderer.identityOnly)return t;let e=E.renderer.occurrenceMatrices[k.selectedOccurrence];return e?St(e,t):t}function Ab(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function _b(t,e=E){if(!t)return null;let r=$r(t),s=String(t.padNumber||t.pin||t.pinNumber||""),a=e.scene.nets.find(n=>Number(n.id)===Number(t.netId||0));if(r&&s)return{kind:"terminal",sourceContext:"3D",reference:r,pin:s,netUid:a?.uid,netName:a?.name,netCode:a?Number(a.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(r){let n=Ec(r,e);return{kind:"component",sourceContext:"3D",reference:r,componentUid:n?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return Ab(a,t)}function Ib(){k.showBoard=!0,k.showComponents=!0,Mr(),typeof Ge=="function"&&Ge()}function Qr(){return Xs().size>0||!!M?.emphasisSets.length}function Xs(){let t=new Set(E.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function Oc(){if(!M&&E.analytic){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}bl(k),Mr(),typeof Ge=="function"&&Ge()}function Rb(){gl(k),Mr(),typeof Ge=="function"&&Ge()}async function Nb(t,e,r={}){let s=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,a=performance.now();if(t.semanticGeometry.analytic){if(!await Dk(t,e,r))return!1}else if(s){if(t.scene.manifestUrl=new URL(s,location.href).toString(),t.scene.manifest=await Cb(t.scene.manifestUrl,t),r.scene_manifest_fetch_parse_ms=performance.now()-a,!Te(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},r.scene_manifest_fetch_parse_ms=0;a=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Tr(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Tr(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);r.scene_manifest_index_ms=performance.now()-a;let n=Pb(t);for(let i of n)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function FM(t,e={},r=null){let s=performance.now(),a=E.semanticGeometry.assets?.components_glb,n=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=a&&!E.deferComponents&&!n?$p(a,E).catch(()=>null):null,o=E.semanticGeometry.analytic?ir.create(z).then(f=>(or.prewarm(f),f)):null;if(!await Nb(E,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(E.renderer=o?await o:await ir.create(z),e.webgpu_renderer_create_ms=performance.now()-c,!Te(t)){E.renderer?.dispose?.(),E.renderer=null;return}E.renderer.setBarrels(ro(E.scene.manifest.barrels,E.scene.manifest.layers)),ra(),c=performance.now();let l=await Jp(t,E,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Te(t)||(E.scene.runtimeBounds=l||ts(E.scene.manifest.bbox),U=new ss(E.scene.runtimeBounds),qs&&(await jM(t),!Te(t)||(await LM(t),!Te(t)))))return;c=performance.now(),jc(),ig(),qs&&(NE(),RE()),rg(),pg(),e.controls_and_bindings_ms=performance.now()-c;let u={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(ai.textContent=u[E.viewerReadiness.stage]||"Loading 3D assets",Hr(t),E.semanticGeometry.assets?.components_glb&&!E.deferComponents){let f=performance.now();Pc(t,E,i).then(()=>{Te(t)&&(Ip(l),E.renderer?.invalidate?.(),r?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:E.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:E.loadedBytes}))}).catch(()=>{})}else Ip(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-s}async function jM(t=Ue){let e=E.semanticGeometry.assets?.schematic_native_manifest||E.semanticGeometry.schematic_vector?.path||E.semanticGeometry.schematic_scene?.path,r=E.semanticGeometry.assets?.schematic_manifest||E.semanticGeometry.schematic_world?.path,s=oe("[data-workspace=schematic]");if(!e&&!r){s.disabled=!0,s.title="No schematic world assets are available";return}let a=[e,r].filter(Boolean),n=null;for(let o of a)try{X.manifestUrl=new URL(o,location.href).toString();let c=await sn.create(qe,X.manifestUrl);if(!Te(t))return;j=c,j.setFlowOverlayCanvas(Wn);break}catch(c){if(n=c,j=null,o===r)throw c}if(!j)throw n||new Error("Failed to load schematic viewer assets");X.manifest=j.manifest,X.pages=j.pages,X.byId=new Map(X.pages.map(o=>[o.id,o])),k.selectedPageId=X.pages[0]?.id||"",j.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(X.rendererMode).toLowerCase())&&(ce=on.create(qn,X.manifestUrl,X.manifest,j.featuresByPage,{onSelect:mE,onBlank:ta,onHighlightNet:Xb,onOpenPage:bE,onFallback:o=>{X.domFallbackReason=o,console.warn(o)}}),ce.preloadPages(X.pages)),j.preloadOverview()}async function LM(t=Ue){let e=E.semanticGeometry.assets?.bom||E.semanticGeometry.bom?.path,r=oe("[data-workspace=bom]");if(!e){r&&(r.disabled=!0,r.title="No BoM artifact is available");return}try{let s=await ua.create(Xn,new URL(e,location.href).toString(),{onSelectReference:a=>zc(a,!0)});if(!Te(t))return;ft=s}catch(s){if(!Te(t))return;console.warn(s),r&&(r.disabled=!0,r.title=s?.message||"BoM artifact could not be loaded")}}async function Cb(t,e=E){if(e.assetCache)return e.assetCache.fetchJson(String(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return r.json()}var DM=24*1024*1024,vr={bytes:0,waiting:null};async function UM(t){for(;;){if(vr.bytes===0||vr.bytes+t<=DM){vr.bytes+=t,vr.waiting??=new Promise(e=>requestAnimationFrame(()=>{vr.bytes=0,vr.waiting=null,e()}));return}await vr.waiting}}function zM(t){return Hu(t.position.length/3,t.indices.length)}function Bb(t,e){return t?"all":e?"lit":"none"}function Ob(){return k.mode!=="layer"?E.visible3dLayers:ne.phase==="reveal"?KM(ne.previous,ne.target):E.compareLayers}function Pb(t=E){let e=t.scene.copperLayers.map(r=>Number(r.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function GM(){let t=E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers;return t.size?new Set([...t].map(Number)):Pb()}function KM(...t){let e=new Set;for(let r of t)for(let s of r||[])e.add(Number(s));return e}function fr(t=E){return t.scene.runtimeBounds||ts(t.scene.manifest?.bbox)}function Fb(t,e){let{back:r}=U.basis();return{eye:Le(U.focus,Ie(r,U.distance)),orthographic:e,pixelScale:e?t/Math.max(1e-9,U.orthoScale):t/2/Math.tan(U.fov/2)}}function jb(){if(M)return VM();let t=E.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!E.renderer||E.renderer.identityOnly;return{occurrences:E.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:E.renderer?.frameStats.triangles||0,draws:E.renderer?.frameStats.draws||0,highlightDraws:E.renderer?.frameStats.highlightDraws||0,highlightPixels:E.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:E.renderer?.gpuMemoryBytes()||0,gpuBreakdown:E.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:E.scene.componentTier,componentEvictions:E.scene.componentEvictions,tileEvictions:E.tileEvictions,visibleTileMisses:E.visibleTileMisses||0,cache:E.assetCache?E.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function VM(){let t=Je(),e=t.map(r=>r.scene.componentTier);return{occurrences:M.scene.occurrenceCount||0,lod:M.scene.cullCounts(),triangles:M.scene.frameStats.triangles,draws:M.scene.frameStats.draws,gpuMemoryBytes:M.scene.gpuMemoryBytes(),gpuBreakdown:M.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(r=>r==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((r,s)=>r+s.scene.componentEvictions,0),tileEvictions:t.reduce((r,s)=>r+s.tileEvictions,0),visibleTileMisses:t.reduce((r,s)=>r+(s.visibleTileMisses||0),0),cache:t.find(r=>r.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function Lb(t){k.showStats=!!t,Vs&&(Vs.hidden=!k.showStats),Db()}function Db(){if(!Vs||!k.showStats)return;let t=jb(),{full:e,board:r,body:s,box:a,culled:n}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+r+s+a} visible)`],["Detail",`${e} full \xB7 ${r} board \xB7 ${s} body \xB7 ${a} box \xB7 ${n} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];Vs.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}async function Pc(t=Ue,e=E,r=null){let s=e.semanticGeometry.assets?.components_glb;if(!s||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let a;try{let u=new URL(s,location.href).toString(),f=(r?await r:null)||await(yc(e)?yc(e)(u):fetch(u,{cache:"no-store"}).then(p=>{if(!p.ok)throw new Error(`Failed to load ${u}: ${p.status}`);return p.arrayBuffer()}));if(!Te(t)){e.scene.componentTier="idle";return}a=await jd(f,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3})}catch(u){if(Te(t)){let f=hl(e.scene.componentFailures,performance.now());e.scene.componentFailures=f.failures,e.scene.componentRetryAt=f.retryAt,e.scene.componentTier="failed"}throw u}if(!Te(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:n,byteLength:i,featureBounds:o,componentNodeCounts:c}=a;if(await UM([...n.instanced.map(u=>u.primitive),...n.baked].reduce((u,f)=>u+zM(f),0)),!Te(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[u,f]of o||[]){let p=e.scene.componentFeatures.get(u);p&&WM(p.featureId,f,e)}for(let[u,f]of c||[])e.scene.componentModelCounts.set(u,f);e.hiddenComponentRequest&&ng(e.hiddenComponentRequest);let l=u=>({kind:"component",layerId:0,material:u.material,color:u.material.baseColor});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(n.instanced.map(u=>({primitive:u.primitive,placements:u.placements,metadata:l(u.primitive)}))),...n.baked.map(u=>e.renderer.addPrimitive(u,l(u)))]}function yc(t=E){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function Ub(t,e=E){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let r=e.renderer.cullCounts,s=r.board+r.body>0,a=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(r.full>0||s);a&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&pl(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),a&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&Pc(Ue,e).catch(i=>console.warn("Failed to load components",i));let n=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=n(),!(e.gpuBytes<=k.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>Fk&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=n())}var Ap=4e-4,_p=5e-5,HM={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function Ip(t,e=E){if(!e.renderer)return;let r=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&r.set(i.designator,i);let s=(t?.[5]??8e-4)+_p,a=(t?.[2]??-8e-4)-_p,n=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=r.get(i.designator);if(!c||c.bounds||!l)continue;let[u,f,p,g]=l.bbox_mm.map(Number),b=String(l.layer||"").startsWith("B."),d=[u/1e3,-g/1e3,b?a-Ap:s,p/1e3,-f/1e3,b?a:s+Ap];c.bounds=d,c.placeholder=!0,n.push(qM(d,o))}if(n.length)for(let i of aa(n))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function qM([t,e,r,s,a,n],i){let o=[[[0,0,1],[[t,e,n],[s,e,n],[s,a,n],[t,a,n]]],[[0,0,-1],[[t,a,r],[s,a,r],[s,e,r],[t,e,r]]],[[1,0,0],[[s,e,r],[s,a,r],[s,a,n],[s,e,n]]],[[-1,0,0],[[t,a,r],[t,e,r],[t,e,n],[t,a,n]]],[[0,1,0],[[s,a,r],[t,a,r],[t,a,n],[s,a,n]]],[[0,-1,0],[[t,e,r],[s,e,r],[s,e,n],[t,e,n]]]],c=new Float32Array(72),l=new Float32Array(72),u=new Uint32Array(36);return o.forEach(([f,p],g)=>{p.forEach((d,m)=>{c.set(d,(g*4+m)*3),l.set(f,(g*4+m)*3)});let b=g*4;u.set([b,b+1,b+2,b,b+2,b+3],g*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:u,material:HM,bounds:[t,e,r,s,a,n]}}function WM(t,e,r=E){let s=r.scene.features.get(Number(t));if(!s||!e.length)return;let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n=0;n<e.length;n+=3)a[0]=Math.min(a[0],e[n]),a[1]=Math.min(a[1],e[n+1]),a[2]=Math.min(a[2],e[n+2]),a[3]=Math.max(a[3],e[n]),a[4]=Math.max(a[4],e[n+1]),a[5]=Math.max(a[5],e[n+2]);s.bounds=s.bounds?[Math.min(s.bounds[0],a[0]),Math.min(s.bounds[1],a[1]),Math.min(s.bounds[2],a[2]),Math.max(s.bounds[3],a[3]),Math.max(s.bounds[4],a[4]),Math.max(s.bounds[5],a[5])]:a}function ui(t,e=E){return qc(t,e.scene.copperLayers)}var XM=[.55,.35,.16,.78];function zb(t=E){return Wc(t.topology?.board?.stackup?.copper_finish)}function $M(t,e=E){return Xc(t,e.scene.copperLayers)}var YM=.25;function Wr(t=E){if(!k.realisticColors||k.mode==="layer"||!k.showBoard)return 0;let e=M&&M.boards.get(t.key)===t?lb(t):k.separation;return 1-me(e/YM,0,1)}function Zn(t,e=E){let r=$M(t,e)?zb(e):es.copper;return Gb(ui(t,e),r,Wr(e))}function Gb(t,e,r){return t.map((s,a)=>s+(e[a]-s)*r)}function JM(t,e=Ue){if(e===Ue&&M&&U){qk(t,e);return}if(e!==Ue||!E.renderer||!U)return;if(!Js()&&dr){It=t,Hr(e);return}let r=performance.now(),s=Math.max(0,t-It);if(k.workspace==="schematic"&&j){It=t;let p=j.visiblePages(),g=ce?dE(p):[];j.setDomDetailPageIds(g.map(b=>b.id)),X.visiblePages=j.render(),ce?.syncWorldPages(g,j,{activeNetUid:X.activeNetUid}),bg(),xc(s,performance.now()-r),kc(t),Hr(e);return}let a=Math.min(.05,(t-It)/1e3);It=t,U.update(a),E.renderer.resize();let n=Ks();E.scene.copperRealism!==Wr()&&ra();for(let p of E.renderer.entries)p.layerOffset=n[p.layerId]||0;uE(t),ur=qb(t);let i=fE(t);we={layerId:0,viewport:{x:0,y:0,width:z.width,height:z.height},matrix:U.matrix(z.width,z.height,k.mode==="layer"),lod:Fb(z.height,k.mode==="layer")},E.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=Xs(),c=o.size>0&&!!E.analytic&&!!E.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?aE(t,o):1/0;tE(c?o:null),E.renderer.setInnerCopperMode(Bb(!k.showBoard||k.separation>.001||c,o.size>0));let u=k.mode==="3d"?E.visible3dLayers:Ob(),f={panels:[we],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:n,visibleLayers:u,showBoard:k.showBoard&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?eE:me(1-k.separation/.1,0,1),xrayParts:c?E.xrayParts:null,boardOpacity:c?ZM:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:ur,layerAlphas:i,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c||!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&E.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(dr=f,oE(t,f)){E.renderer.render(f),hg(),PE();for(let p of ti)p()}Ub(t),xc(s,performance.now()-r),kc(t),Hr(e)}var Kb=1e3,Vb=1e3/30,QM=90,ZM=.12,eE=.28;function tE(t){let e=t?[...t].sort((o,c)=>o-c).join(","):"";if(e===E.xrayKey||!E.renderer)return;E.xrayKey=e;let r=ag(),s=ki(E.hiddenComponentRequest||[],r).hiddenFeatureIds;if(!t){E.xrayParts=null,E.renderer.setHiddenFeatureIds(s);return}let a=o=>{let c=fl(r,o,s);E.xrayParts=c.shownFeatureIds,E.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let n=E,i=E.analytic;rE(n,t).then(o=>{E!==n||n.analytic!==i||E.xrayKey!==e||a(o)}).catch(()=>{})}async function rE(t,e){let r=t.analytic;if(!r?.pack||!r.netIds)return[];let s=t.netPartCache||=new Map,a=new Set;return await Promise.all([...e].map(async n=>{let i=s.get(n);i||(i=sE(r,n),s.set(n,i));for(let o of await i)a.add(o)})),a}async function sE(t,e){let r=t.netIds,s=[];for(let n=0;n<r.length;n+=1)r[n]===e&&s.push(Promise.resolve().then(()=>t.pack.binding(n)).catch(()=>null));let a=new Set;for(let n of await Promise.all(s))n?.refdes&&n.pad_number!==void 0&&n.pad_number!==""&&a.add(String(n.refdes));return a}var zn={key:"",at:-1/0};function aE(t,e){let r=`${[...e].sort((s,a)=>s-a).join(",")}|${k.selectedFeatureId||0}`;return r!==zn.key&&(zn.key=r,zn.at=r==="|0"?-1/0:t),(t-zn.at)/1e3}var Ne={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},dr=null,he={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},ei=new cn(3e3),ti=new Set,Kn={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Rp={cullTiles:!0};function nE(t,e){let r=E.renderer;he.canvas||(he.canvas=document.createElement("canvas"),he.context=he.canvas.getContext("webgpu")),!(he.width>=t&&he.height>=e&&he.depth)&&(he.width=Math.max(he.width,t),he.height=Math.max(he.height,e),he.canvas.width=he.width,he.canvas.height=he.height,he.context.configure({device:r.device,format:r.format,alphaMode:"opaque"}),he.depth?.destroy(),he.depth=r.device.createTexture({label:"inset-depth",size:[he.width,he.height],format:r.depthFormat,sampleCount:r.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),he.depthView=he.depth.createView())}function Hb(){return!!(E.renderer&&dr&&k.workspace==="pcb")}function iE(t,e,r="inset"){if(!Hb())return!1;let s=t.clientWidth,a=t.clientHeight;if(!s||!a)return!1;let n=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(s*i),c=Math.round(a*i);nE(o,c);let l=Pt(E.scene.runtimeBounds),u=_o(e,s,a,l,e.focusZ??0);ei.record(r,u,n);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:u,lod:dr.panels[0].lod},p=dr.visibleTileIds,g=E.renderer.renderInto({colorView:he.context.getCurrentTexture().createView(),depthView:he.depthView,width:he.width,height:he.height},f,{...dr,panels:[f],visibleTileIds:p,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(he.canvas,0,0,o,c,0,0,o,c),Kn.frames+=1,Kn.cpuMs+=performance.now()-n,Kn.lastTriangles=g.triangles,!0}function oE(t,e){let r=e.panels[0].matrix,s=!1;for(let f=0;f<16;f+=1)if(r[f]!==Ne.matrix[f]){s=!0;break}if(s){let f=Ne.at>0&&k.mode==="3d"&&!e.compareMode;return e.interactive=f,Ne.matrix.set(r),Ne.key="",Ne.at=t,f&&(Ne.movedAt=t),Ne.interactive=f,!0}k.dragging&&(Ne.movedAt=t);let a=[z.width,z.height,E.renderer.version,E.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,E.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,p])=>`${f}:${p}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),n=!!(e.activeNetId||E.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<oo||!e.xray&&n:!!(n||e.selectedFeatureId))&&t-Ne.at>=Vb;if(!(Ne.interactive&&!k.dragging&&t-Ne.movedAt>=QM||o||a!==Ne.key||!cE(e.visibleTileIds,Ne.tiles)||t-Ne.at>Kb))return!1;let u=Ne.interactive&&k.dragging&&k.mode==="3d"&&!e.compareMode;return e.interactive=u,Ne.interactive=u,Ne.key=a,Ne.tiles=e.visibleTileIds,Ne.at=t,!0}function cE(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function lE(t){if(!j||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=j.pagePixelWidth(t),r=t.heightMm/Math.max(1e-6,j.scale),s=j.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:r,sourcePxPerMm:s,area:e*r}}function dE(t){if(!ce||!j)return[];let e=t||[],r=Math.max(1,qe.clientWidth*qe.clientHeight);return e.map(n=>({page:n,...lE(n)})).filter(n=>n.widthPx>=760&&n.heightPx>=520&&n.area>=r*.36&&n.sourcePxPerMm>=1.25).sort((n,i)=>i.area-n.area).slice(0,1).map(n=>n.page)}function Ks(t=E){let e=fr(t),r=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),s=k.separation*k.separation*me(r*.12,8,25)/1e3,a=`${k.separation}:${s}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===a)return t.scene.layerZOffsets;let n=t.scene.layerZOffsets;n.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{n[Number(o.id)]=(i-c)*s}),t.scene.layerZOffsetSignature=a,n}function qb(t){if(k.mode!=="layer")return je.key="3d",je.current.clear(),new Map;let e=E.scene.copperLayers.filter(m=>E.compareLayers.has(Number(m.id))),r=Math.max(1,e.length),s=z.width/Math.max(1,z.height),a=1;r===2?a=s>=1?2:1:r===3||r===4?a=2:r>4&&(a=Math.ceil(Math.sqrt(r*s)));let n=Math.ceil(r/a),i=fr(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,u=c*1.22,f=e.map((m,h)=>{let y=h%a,w=Math.floor(h/a);return{layer:m,layerId:Number(m.id),column:y,row:w,offset:[(y-(a-1)/2)*l,((n-1)/2-w)*u,0]}}),p=`${a}x${n}:${f.map(m=>m.layerId).join(",")}`;if(p!==je.key){je.key=p,je.started=t,je.from=new Map(je.current);let m=a*o+(a-1)*(l-o),h=n*c+(n-1)*(u-c);U.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],U.targetOrthoScale=Math.max(h,m/s)*1.08}let g=me((t-je.started)/420,0,1),b=1-Math.pow(1-g,3),d=new Map;for(let m of f){let h=je.from.get(m.layerId)||[0,0,0],y=m.offset.map((w,v)=>h[v]+(w-h[v])*b);d.set(m.layerId,y),je.current.set(m.layerId,y)}if(ne.phase==="reveal")for(let m of ne.previous)d.has(Number(m))||d.set(Number(m),ne.previousOffsets.get(Number(m))||[0,0,0]);for(let m of[...je.current.keys()])f.some(h=>h.layerId===m)||je.current.delete(m);return d}function ea(t){let e=new Set([...t].map(Number));if(!(Np(e,E.desiredCompareLayers)&&ne.phase!=="idle")){if(E.desiredCompareLayers=e,Np(e,E.compareLayers)){ne.phase="idle",ne.previous.clear(),ne.target.clear();return}ne.phase="preload",ne.previous=new Set(E.compareLayers),ne.target=new Set(e),ne.previousOffsets=new Map(je.current),ne.started=performance.now()}}function Fc({snap:t=!0}={}){k.mode="layer";let e=GM();E.desiredCompareLayers=new Set(e),!E.compareLayers.size&&e.size&&(E.compareLayers=new Set(e)),ne.phase="idle",ne.previous.clear(),ne.target.clear(),je.key="",U.setAxis("z",!1),E.renderer?.resize(),ur=qb(performance.now()),t&&U.snap()}function uE(t){if(!(k.mode!=="layer"||ne.phase==="idle")){if(ne.phase==="preload"){ne.phase="reveal",ne.started=t,ne.previousOffsets=new Map(je.current),E.compareLayers=new Set(ne.target),je.key="";return}ne.phase==="reveal"&&t-ne.started>=Lp&&(E.compareLayers=new Set(ne.target),ne.phase="idle",ne.previous.clear(),ne.target.clear(),ne.previousOffsets.clear())}}function fE(t){if(k.mode!=="layer"||ne.phase!=="reveal")return null;let e=me((t-ne.started)/Lp,0,1),r=e*e*(3-2*e),s=new Map;for(let a of ne.previous)s.set(Number(a),ne.target.has(Number(a))?1:1-r);for(let a of ne.target)s.set(Number(a),ne.previous.has(Number(a))?1:r);return s}function Np(t,e){if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function jc(){if(k.workspace==="schematic"){pE();return}if(k.workspace==="bom"){hE();return}if(k.workspace==="stackup")return;ni.textContent=E.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",ii.textContent="Layers",oi.textContent="Visibility and compare",oe('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",oe('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;Kr&&(Kr.innerHTML=t),ut.innerHTML=`
    ${Kr?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,Be.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ye.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>`,Ge(),EE()}function hE(){ni.textContent="BoM A0",ii.textContent="Bill of Materials",oi.textContent="Grouped procurement view",oe('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",oe('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=ft?.payload?.counts||{};ut.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,Be.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,Ye.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Be.querySelector("#clear-selection")?.addEventListener("click",ze)}function pE(){ni.textContent=ce?"Schematic SVG DOM":X.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",ii.textContent="Pages",oi.textContent=`${X.pages.length} hierarchy instances`,oe('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",oe('[data-panel="view"] .section-heading span').textContent="World navigation",ut.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${X.pages.map(t=>`
      <button class="page-row ${t.id===k.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${K(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,Be.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ye.innerHTML=`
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
    </div>`,ut.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Ct(t.dataset.page,!0))}),ut.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>Vn(t.dataset.pageAction))}),Be.querySelector("#entity-search").addEventListener("input",t=>{gE(t.target.value)}),Be.querySelector("#frame-selection").addEventListener("click",$b),Be.querySelector("#clear-selection").addEventListener("click",ta),Ye.querySelector("#show-hierarchy").checked=j?.showHierarchy??!0,Ye.querySelector("#show-hierarchy").addEventListener("change",t=>{j.showHierarchy=t.target.checked})}function Ct(t,e){let r=X.byId.get(t);!r||!j||(k.selectedPageId=r.id,k.selectedSchematicFeature=null,j.selectedPageId=r.id,j.selectedFeatureId=0,wt.textContent=JSON.stringify(r,null,2),e&&j.framePage(r),ut.querySelectorAll("[data-page]").forEach(s=>{s.classList.toggle("active",s.dataset.page===r.id)}))}function Vn(t){if(!j)return;if(t==="world"){j.frameWorld();return}let e=Math.max(0,X.pages.findIndex(s=>s.id===k.selectedPageId)),r=null;t==="previous"?r=X.pages[(e-1+X.pages.length)%X.pages.length]:t==="next"?r=X.pages[(e+1)%X.pages.length]:t==="parent"&&(r=X.byId.get(X.pages[e]?.parentId)),r&&Ct(r.id,!0)}function bE(t){if(!t||!j)return;if(ta(),t.kind==="page"&&t.pageId){Ct(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=X.pages.find(n=>n.sheetInstancePath===t.sheetInstancePath)||X.byId.get(k.selectedPageId),r=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),s=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),a=X.pages.find(n=>{if(e&&n.parentId&&n.parentId!==e.id)return!1;let i=String(n.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&n.name===s})||X.pages.find(n=>{let i=String(n.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&n.name===s});a&&Ct(a.id,!0)}function gE(t){let e=Be.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=X.pages.filter(n=>`${n.name} ${n.sheetPath}`.toLowerCase().includes(r)).slice(0,8),a=E.scene.nets.filter(n=>String(n.name).toLowerCase().includes(r)).slice(0,8);e.innerHTML=[...s.map(n=>`<button data-page="${n.id}"><b>${K(n.name)}</b><span>Page ${n.sheetNumber}</span></button>`),...a.map(n=>`<button data-schematic-net="${n.id}"><b>${K(n.name)}</b><span>${(X.manifest.netToPages?.[n.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(n=>{n.addEventListener("click",()=>Ct(n.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(n=>{n.addEventListener("click",()=>Wb(Number(n.dataset.schematicNet),!0))})}function Wb(t,e){let r=E.scene.nets.find(a=>Number(a.id)===t);if(!r||!j)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,j.selectedFeatureId=0,j.selectedFeatureKey="",j.selectedSourceId="",X.activeNetUid=r.uid,j.activeNetUid=r.uid,ce?.setHighlightedNet(r.uid),wt.textContent=JSON.stringify(r,null,2),nt();let s=X.manifest.netToPages?.[r.uid]||[];e&&s.length&&Ct(s[0],!0)}function Xb(t,e=null){let r=E.scene.nets.find(s=>s.uid===t);r&&(k.activeNetId=Number(r.id),X.activeNetUid=r.uid,j&&(j.activeNetUid=r.uid,j.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),j.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",j.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),ce?.setHighlightedNet(r.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),wt.textContent=JSON.stringify(e?{...e,net:r}:r,null,2),nt())}function ta(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,X.activeNetUid="",j&&(j.activeNetUid="",j.selectedFeatureId=0,j.selectedFeatureKey="",j.selectedSourceId=""),ce?.setSelection(null),ce?.setHighlightedNet(""),wt.textContent="No object selected",nt()}function $b(){let t=X.byId.get(k.selectedPageId);t?j.framePage(t):j.frameWorld()}function mE(t){k.selectedPageId=t.sheetInstancePath&&X.pages.find(s=>s.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),j&&(j.selectedPageId=k.selectedPageId,j.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?E.scene.nets.find(s=>s.uid===t.netUid):null,r=t.reference?E.scene.componentFeatures.get(t.reference):null;r&&(k.selectedFeatureId=Number(r.featureId||0),ft?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),wt.textContent=JSON.stringify({...t,net:e,component:r},null,2),nt()}function yE(t){let{page:e,feature:r}=t;if(!r){k.selectedSchematicFeature=null,j.selectedFeatureId=0,Ct(e.id,!1),nt();return}let s=Number(r.id||0);if(k.selectedPageId=e.id,j.selectedPageId=e.id,j.selectedFeatureId=s,k.selectedSchematicFeature={...r,pageId:e.id},k.selectionAnchor=null,r.netUid){let a=E.scene.nets.find(n=>n.uid===r.netUid);if(a){Wb(Number(a.id),!1),k.selectedSchematicFeature={...r,pageId:e.id},j.selectedFeatureId=s;return}}if(r.reference){let a=E.scene.componentFeatures.get(r.reference);if(a){Er(Number(a.featureId),!1),k.selectedSchematicFeature={...r,pageId:e.id},j.selectedFeatureId=s;return}}k.activeNetId=0,k.selectedFeatureId=0,j.activeNetUid="",wt.textContent=JSON.stringify({page:e.name,...r},null,2),nt()}function Mr(){let t=k.isolateNet,e=Be?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let r=de?.querySelector?.("[data-action=isolate]");r?.classList.toggle("active",t),r?.setAttribute("aria-pressed",String(t));let s=Ye?.querySelector?.("#show-board");s&&(s.checked=k.showBoard);let a=Ye?.querySelector?.("#show-components");a&&(a.checked=k.showComponents),Bt()}function wE(){let t=new Set;for(let e of Xs())for(let r of Lc(e))t.add(r);return t}function Lc(t,e=E){let r=new Set,s=e.scene.nets.find(n=>Number(n.id)===Number(t)),a=new Set(e.scene.copperLayers.map(n=>Number(n.id)));for(let n of Object.keys(s?.layerBoundsMm||{})){let i=Number(n);a.has(i)&&r.add(i)}if(!r.size){let n=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of s?.metrics?.layers||[]){let o=n.get(i);o!=null&&r.add(o)}}return r}function Xr(){if(M){for(let e of Je())li(e);return}let t=wE();t.size&&(E.visible3dLayers=new Set(t),k.mode==="layer"?ea(t):(E.compareLayers=new Set(t),E.desiredCompareLayers=new Set(t)))}function Zr(t){let e=!!(t&&Qr()),r=k.isolateNet;if(e&&!k.isolateNet&&!M&&(E.preIsolation3dLayers=new Set(E.visible3dLayers),E.preIsolationCompareLayers=new Set(E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers)),k.isolateNet=e,M)Xr();else if(k.isolateNet)Xr();else if(E.preIsolation3dLayers||E.preIsolationCompareLayers){if(E.preIsolation3dLayers&&(E.visible3dLayers=new Set(E.preIsolation3dLayers)),E.preIsolationCompareLayers){let s=new Set(E.preIsolationCompareLayers);k.mode==="layer"?ea(s):(E.compareLayers=s,E.desiredCompareLayers=new Set(s))}E.preIsolation3dLayers=null,E.preIsolationCompareLayers=null}ml(k,r,e),Mr(),Ge()}function Ge(){(Kr||ut).querySelectorAll("[data-mode]").forEach(r=>{let s=r.dataset.mode===k.mode;r.classList.toggle("active",s),r.setAttribute("aria-pressed",String(s))}),Ye.querySelector("#show-board").checked=k.showBoard,Ye.querySelector("#show-components").checked=k.showComponents,Ye.querySelector("#separation").value=k.separation;let t=ut.querySelector(".layer-list"),e=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;t.innerHTML=E.scene.copperLayers.map((r,s)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${r.id}" ${e.has(Number(r.id))?"checked":""}>
      <span class="swatch" style="background:${fi(ui(r))}"></span>
      <span>${K(r.name)}</span><small>${s+1}</small>
    </label>`).join(""),t.querySelectorAll("[data-layer]").forEach(r=>r.addEventListener("change",()=>{Jb(Number(r.dataset.layer),r.checked)})),Mr()}function Yb(t){t==="layer"?Fc():(k.mode="3d",U.frame(fr()),U.snap(),E.visibleTileIds=new Set),Ge()}function Jb(t,e,r=null){if(M){let s=Number(t);Tc(r==null?null:[r],a=>e?a.delete(s):a.add(s));return}if(k.mode==="3d")e?E.visible3dLayers.add(t):E.visible3dLayers.delete(t);else{let s=new Set(E.desiredCompareLayers);e?s.add(t):s.delete(t),ea(s)}Ge()}function Qb(t,e=null){if(M){Tc(e==null?null:[e],(s,a)=>{let n=a?.scene.copperLayers||[];s.clear(),n.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===n.length-1)||t==="inner"&&o>0&&o<n.length-1||s.add(Number(i.id))})});return}let r=k.mode==="3d"?E.visible3dLayers:new Set;r.clear();for(let[s,a]of E.scene.copperLayers.entries())(t==="all"||t==="outer"&&(s===0||s===E.scene.copperLayers.length-1)||t==="inner"&&s>0&&s<E.scene.copperLayers.length-1)&&r.add(Number(a.id));k.mode!=="3d"&&ea(r),Ge()}function Zb(t){yl(k,t,()=>Zr(!1)),Mr()}function eg(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,Mr()}function vE(t){k.showPlaceholders=!!t;for(let e of M?Je():[E])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);Bt()}function xE(){let t=new Set((E.scene?.layers||[]).map(s=>String(s.name))),e=new Set(k.hiddenBoardLayers),r=s=>{let a=(E.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===s),n=a?.color||a?.material?.baseColor;return n?fi(n):Ok[s]};return Bk.filter(s=>!t.size||t.has(s.name)).map(s=>({...s,color:r(s.role),visible:!e.has(`${s.role}:${s.side}`)}))}function kE(t,e,r){let s=`${t}:${e}`,a=new Set(k.hiddenBoardLayers);r?a.delete(s):a.add(s),k.hiddenBoardLayers=[...a];for(let n of M?Je():[E])n.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);Bt()}function ME(t){k.realisticColors=!!t;for(let e of M?Je():[E])ra(e);Bt()}function ra(t=E){if(!t.renderer)return;let e=new Map(t.scene.layers.map(r=>[Number(r.id),r]));for(let r of t.renderer.entries)r.kind==="copper"&&(r.color=Zn(e.get(Number(r.layerId)),t));t.renderer.copperColors=new Map([...e].map(([r,s])=>[r,Zn(s,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(Gb(XM,[...zb(t).slice(0,3),.78],Wr(t))),t.scene.copperRealism=Wr(t)}function tg(t,e=null){if(M){tM(me(Number(t)||0,0,1),e);return}k.separation=me(Number(t)||0,0,1),Bt()}function EE(){(Kr||ut).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Yb(e.dataset.mode)})),ut.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{Qb(e.dataset.preset)})),Ye.querySelector("#show-board").addEventListener("change",e=>{Zb(e.target.checked)}),Ye.querySelector("#show-components").addEventListener("change",e=>{eg(e.target.checked)}),Ye.querySelector("#separation").addEventListener("input",e=>{tg(e.target.value)}),Be.querySelector("#clear-selection").addEventListener("click",ze),Be.querySelector("#isolate-net").addEventListener("click",()=>{Zr(!k.isolateNet)}),Be.querySelector("#frame-selection").addEventListener("click",Vc),Be.querySelector("#show-net-layers").addEventListener("click",Dc);let t=Be.querySelector("#entity-search");t.addEventListener("input",()=>sg(t.value))}function rg(){xr(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,r=k.activeTab===e&&!Nt.classList.contains("panel-collapsed");k.activeTab=e,Nt.classList.toggle("panel-collapsed",r),xr(".rail-tab").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.tab===e)}),xr(".tab-panel").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.panel===e)})}))}function Dc(){if(M){Qk();return}let t=E.scene.nets.find(s=>Number(s.id)===k.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),r=k.mode==="3d"?E.visible3dLayers:new Set;r.clear();for(let s of E.scene.copperLayers)e.has(s.name)&&r.add(Number(s.id));k.mode!=="3d"&&ea(r),Ge()}function sg(t){let e=Be.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=E.scene.nets.filter(n=>String(n.name).toLowerCase().includes(r)).slice(0,8),a=[...E.scene.componentFeatures.values()].filter(n=>!E.hiddenComponents.has(String(n.designator||""))&&`${n.designator} ${n.value} ${n.footprint}`.toLowerCase().includes(r)).slice(0,6);e.innerHTML=[...s.map(n=>`<button data-net="${n.id}"><b>${K(n.name)}</b><span>${K(n.netClass||"")}</span></button>`),...a.map(n=>`<button data-feature="${n.featureId}"><b>${K(n.designator)}</b><span>${K(n.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(n=>{n.addEventListener("click",()=>Uc(Number(n.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(n=>{n.addEventListener("click",()=>Er(Number(n.dataset.feature),!0))})}function Uc(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let r=E.scene.nets.find(s=>Number(s.id)===t);k.workspace==="schematic"&&r&&j&&(X.activeNetUid=r.uid,j.activeNetUid=r.uid),Oc(),wt.textContent=JSON.stringify(r||{},null,2),nt(),k.isolateNet&&Xr(),e&&r?.boundsMm&&U.frame(Gc(Bc(Tr(r.boundsMm)))),di(Ab(r))}function Er(t,e=!1){let r=E.scene.features.get(t);if(r?.kind==="component"&&fa($r(r),E.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(r?.netId||0);let s=$r(r);s&&ft?.setSelectionByReference(s,{scroll:k.workspace==="bom"});let a=_b(r);a?.kind==="net"||a?.kind==="terminal"&&k.activeNetId?Oc():Ib(),wt.textContent=r?JSON.stringify(r,null,2):"No object selected",nt(),k.isolateNet&&k.activeNetId&&Xr(),e&&r?.bounds&&Kc(r),di(a)}function zc(t,e=!1){if(fa(t,E.hiddenComponents))return;let r=E.scene.componentFeatures.get(t);if(ft?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!r?.featureId)return;Ib(),Er(Number(r.featureId),!1);let s=SE(t);if(s){let{page:a,feature:n}=s;k.selectedPageId=a.id,k.selectedSchematicFeature={...n,pageId:a.id},j&&(j.selectedPageId=a.id,j.selectedFeatureId=Number(n.id||0)),ce?.setSelection?.({kind:"component",featureKey:n.stableKey||"",sheetInstancePath:n.sheetInstancePath||a.sheetInstancePath||"",sourceId:n.sourceId||n.uuid||"",reference:t,feature:n,pageId:a.id}),e&&k.workspace==="schematic"&&(Ct(a.id,!0),ce?.frameSelection?.())}if(e&&k.workspace==="pcb"){let a=E.scene.features.get(Number(r.featureId));a?.bounds&&Kc(a,!0)}nt()}function $r(t){return t?.designator||t?.reference||t?.componentDesignator||""}function ag(t=E){return ul(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function ng(t){E.hiddenComponentRequest=t;let e=ki(t,ag());E.hiddenComponents=e.hiddenReferences,E.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),E.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let r=$r(E.scene.features.get(k.selectedFeatureId));fa(r,E.hiddenComponents)&&ze();let s=Be.querySelector("input");return s?.value&&sg(s.value),e}function Gc(t,e=[...ur.keys()]){if(k.mode!=="layer"||!t)return t;let r=[];for(let s of e){let a=ur.get(Number(s));a&&r.push([t[0]+a[0],t[1]+a[1],0,t[3]+a[0],t[4]+a[1],0])}return r.length?Ar(r):t}function Kc(t,e=!1){if(!t?.bounds)return;let r=Bc(t.bounds),s=e||t.kind==="component"||!!$r(t);if(k.mode==="layer"){let a=E.scene.copperLayers,n=(r[2]+r[5])*.5<0?a[a.length-1]:a[0];U.frame(Gc(r,s&&n?[Number(n.id)]:void 0));return}if(s){let n=(r[2]+r[5])*.5<0,i=U.isBelow();n!==i&&U.setAxis("z",n)}U.frame(r)}function SE(t){if(!t||!j?.featuresByPage)return null;let e=X.byId.get(k.selectedPageId),r=[...e?[e]:[],...(X.pages||[]).filter(a=>a.id!==e?.id)],s=a=>{let n=String(a.kind||"").toLowerCase();return n==="component"||n==="symbol_body"||n==="symbol_instance"?0:n==="symbol_reference"?1:n.startsWith("pin")?2:3};for(let a of r){let n=(j.featuresByPage[a.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>s(i)-s(o));if(n.length)return{page:a,feature:n[0]}}return null}function ze(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=Qr(),e=k.isolateNet;t?e&&Xr():(e&&Zr(!1),Rb()),X.activeNetUid="",j&&(j.activeNetUid=""),ce?.setSelection(null),ce?.setHighlightedNet(""),wt.textContent="No object selected",ft?.clearSelection?.(),nt(),di(null)}function Hn(t){return`<div class="selection-properties">${t.map(([e,r])=>`
    <div class="selection-property">
      <small>${K(e)}</small>
      <strong title="${K(String(r))}">${K(String(r))}</strong>
    </div>`).join("")}</div>`}function ri(t,e,r){return`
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
      <div class="selection-card-title"><small>${K(t)}</small><strong>${K(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function TE(t){let r=(E.topology.net_details?.[t.uid]||{}).terminals||[],s=t.metrics||{},a=Number(s.traceLengthMm||0).toFixed(2),n=s.objectCounts?.via||0,i=r.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",u=r.length?r.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${K(f.designator)}" data-pin="${K(f.pin)}">
        <span class="refdes-col"><strong>${K(f.designator)}</strong></span>
        <span class="pin-col">Pin ${K(f.pin)}</span>
        <span class="val-col" title="${K(f.value||"")}">${K(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${ri("Net",t.name,c)}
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
          <strong title="${K(l)}">${K(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(s.layers||[]).length?s.layers.map(f=>`<span class="layer-badge">${K(f)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${u}
        </div>
      </div>
    </div>`}function AE(t,e=null){let r=Ec(t.designator),s=r?r.value:t.value||"Not specified",a=r?r.footprint:t.footprint||"Not specified",n=r?.parameters||{},i=n.Manufacturer||n.Mfr||"",o=n["Manufacturer Part Number"]||n.MPN||n["Part Number"]||"",c=n.kicad_dnp==="true"||n.DNP==="true"||n.kicad_in_bom==="false",l="";(i||o)&&(l=`
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${K(i)}">${K(i||"-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${K(o)}">${K(o||"-")}</span>
          </div>
        </div>
      </div>`);let u="";return e&&(u=`
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${K(e.pinNumber||e.pin||"")}</span>
            <span title="${K(e.pinName||"")}">${K(e.pinName||"No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${K(e.netName||"")}">${K(e.netName||"Not connected")}</span>
          </div>
        </div>
      </div>`),`
    ${ri("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${Hn([["Value",s],["Footprint",a.split(":").pop()||a]])}
      ${l}
      ${u}
    </div>`}function _E(t,e){let r=String(t.kind||"").toLowerCase(),s=r.startsWith("pin");if(r==="component"||r.includes("symbol"))return`
      ${ri("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${Hn([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${Hn([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let n=s?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${ri(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${Hn(n)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${s?"Pin UUID":"UUID"}</strong></span>
          <span title="${K(t.uuid||t.sourceId||"")}">${K(t.uuid||t.sourceId||"-")}</span>
          <span title="${K(t.objectId||"")}">${K(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${K(e?.name||"Unknown")}</span>
          <span title="${K(t.sheetInstancePath||"")}">${K(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function nt(){if(Bt(),k.workspace==="bom"){de.hidden=!0,de.innerHTML="";return}let t=E.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,r=k.workspace==="schematic"?k.selectedSchematicFeature:null,s=r?X.byId.get(r.pageId):null,a=k.activeNetId?E.scene.nets.find(f=>Number(f.id)===k.activeNetId):null;if(!a&&r&&(r.netUid?a=E.scene.nets.find(f=>f.uid===r.netUid):r.netName&&(a=hr(E.scene.nets,r.netName))),!e&&r){let f=r.reference||r.componentDesignator||r.designator;f&&(e=E.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!a&&!r){de.hidden=!0,de.innerHTML="";return}let n="";if(a)n=TE(a);else if(e){let f=r?.kind?.startsWith("pin")?r:null;n=AE(e,f)}else r&&(n=_E(r,s));de.innerHTML=`
    ${n}
    <div class="selection-card-actions">
      ${a?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,de.hidden=!1;let i=k.workspace==="schematic"?qe:z,o=k.selectionAnchor,c=de.offsetWidth||360,l=de.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),p=Math.max(16,i.clientHeight-l-24);de.style.left=`${me(o.x+18,16,f)}px`,de.style.top=`${me(o.y+18,16,p)}px`}else de.style.left="20px",de.style.top="20px";if(de.querySelector(".selection-card-close").addEventListener("click",ze),de.querySelector("[data-action=frame]").addEventListener("click",Vc),a){let f=de.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{Zr(!k.isolateNet)});let p=de.querySelector("[data-action=net-layers]");p&&p.addEventListener("click",Dc),de.querySelectorAll(".pin-row-interactive").forEach(g=>{g.addEventListener("click",()=>{let b=g.dataset.ref,d=g.dataset.pin;if(!b)return;let y=((E.topology.net_details?.[a.uid]||{}).terminals||[]).find(v=>v.designator===b&&v.pin===d),w=jk(y);w?Er(w,!0):zc(b,!0)})})}let u=de.querySelector(".net-ref-interactive");u&&u.addEventListener("click",()=>{let f=u.dataset.netName;if(!f)return;let p=hr(E.scene.nets,f);p&&Uc(Number(p.id),!0)})}function Vc(){if(k.workspace==="schematic"){$b();return}let t=E.scene.features.get(k.selectedFeatureId);if(t?.bounds)Kc(t);else{let e=E.scene.nets.find(r=>Number(r.id)===k.activeNetId);e?.boundsMm&&U.frame(Gc(Bc(Tr(e.boundsMm))))}}function ig(){z.addEventListener("contextmenu",t=>t.preventDefault()),z.addEventListener("pointerdown",t=>{if(M){M.framed=!0;let e=t.button===0?mc(t):null;if(e&&M.routeMode&&M.move.allowed&&!t.shiftKey){vb(t,{harness:e.tube.harness,kind:"segment",id:e.tube.id,fromMm:e.pointMm}),z.setPointerCapture(t.pointerId);return}M.harnessClick=e}k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",z.setPointerCapture(t.pointerId)}),z.addEventListener("pointermove",t=>{if(M?.harnessDrag&&xb(t))return;if(!k.dragging){AM(t);return}let e=t.clientX-k.lastX,r=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?U.pan(e,r,z.clientHeight,k.mode==="layer"):U.orbit(e,r)}),z.addEventListener("pointerup",async t=>{if(M?.harnessDrag){Mb(t),z.hasPointerCapture?.(t.pointerId)&&z.releasePointerCapture(t.pointerId);return}if(k.dragging=!1,z.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3){M&&(M.harnessClick=null);return}let e=M?.harnessClick||null;if(M&&(M.harnessClick=null),e){wb({harness:e.tube.harness,kind:"segment",id:e.tube.id,pointMm:e.pointMm},t.shiftKey);return}k.clickSelect&&(t.button===0?await Op(t):t.button===2&&await CE(t))}),z.addEventListener("pointercancel",()=>{Jr(),k.dragging=!1,M&&(M.harnessClick=null)}),z.addEventListener("dblclick",async t=>{k.clickSelect&&(M&&mc(t)||(await Op(t),Vc()))}),z.addEventListener("wheel",t=>{M&&(M.framed=!0),t.preventDefault(),Math.abs(t.deltaX)>Math.abs(t.deltaY)*.4?U.pan(-t.deltaX,0,z.clientHeight,k.mode==="layer"):U.dolly(t.deltaY,k.mode==="layer")},{passive:!1}),window.addEventListener("keydown",fg),IE()}function IE(){let t=!1,e,r,s=0,a=0;de.addEventListener("pointerdown",n=>{if(!n.target.closest(".selection-card-head")||n.target.closest(".selection-card-close"))return;t=!0,de.classList.add("dragging");let o=de.getBoundingClientRect();s=o.left,a=o.top,e=n.clientX,r=n.clientY,de.setPointerCapture(n.pointerId),n.stopPropagation()}),de.addEventListener("pointermove",n=>{if(!t)return;let i=n.clientX-e,o=n.clientY-r,c=k.workspace==="schematic"?qe:z,l=de.offsetWidth||360,u=de.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),p=Math.max(16,c.clientHeight-u-24),g=me(s+i,16,f),b=me(a+o,16,p);de.style.left=`${g}px`,de.style.top=`${b}px`,k.selectionAnchor={x:g-18,y:b-18},n.stopPropagation()}),de.addEventListener("pointerup",n=>{t&&(t=!1,de.classList.remove("dragging"),de.releasePointerCapture(n.pointerId),n.stopPropagation())})}function RE(){xr("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>og(t.dataset.workspace))})}function og(t){if(t==="schematic"&&!j||t==="bom"&&!ft)return;k.workspace=t,Nt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Nt.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&si("layers");let e=oe('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let r=t==="schematic",s=t==="bom",a=t==="stackup";if(z.hidden=r||s||a,qe&&(qe.hidden=!r),qn&&(qn.hidden=!r||!ce),Wn&&(Wn.hidden=!r),Xn&&(Xn.hidden=!s),$e&&($e.hidden=!a),Ce.hidden=r||s||a,Gs.hidden=r||s||a,Hs&&(Hs.hidden=!r),xr("[data-workspace]").forEach(n=>{n.classList.toggle("active",n.dataset.workspace===t)}),ai.textContent=s?"Semantic BoM active":r?ce?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":a?"Layer Stackup active":"WebGPU semantic glTF active",r&&!X.fitted&&(j.resize(),j.frameWorld(),X.fitted=!0),!r&&!s&&!a&&(E.renderer?.resize(),k.mode==="layer"&&Fc()),a)try{LE()}catch(n){console.error("Failed to render stackup workspace",n),$e&&($e.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${K(n?.message||String(n))}
          </div>
        `)}jc(),nt()}function NE(){qe.addEventListener("pointerdown",t=>{ce?.worldActive||ce?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,qe.setPointerCapture(t.pointerId))}),qe.addEventListener("pointermove",t=>{if(ce?.worldActive||ce?.active||!k.schematicDragging||!j)return;let e=t.clientX-k.schematicLastX,r=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,j.pan(e,r)}),qe.addEventListener("pointerup",async t=>{if(!(ce?.worldActive||ce?.active)&&(k.schematicDragging=!1,qe.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await j.pickFeature(t.clientX,t.clientY);e?yE(e):ta()}}),qe.addEventListener("dblclick",t=>{if(ce?.worldActive||ce?.active)return;let e=j.hitPage(t.clientX,t.clientY);e&&Ct(e.id,!0)}),qe.addEventListener("wheel",t=>{ce?.worldActive||ce?.active||(t.preventDefault(),j.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Cp(t,e=11,r=32){let s=lr(t,Ze),a=lr([t[0]+1e-4,t[1],t[2]],Ze),n=lr([t[0],t[1]+1e-4,t[2]],Ze);if(!s||!a||!n)return null;let i=Math.max(Math.hypot(a.x-s.x,a.y-s.y),Math.hypot(n.x-s.x,n.y-s.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<r;l++){let u=2*Math.PI*l/r,f=lr([t[0]+o*Math.cos(u),t[1]+o*Math.sin(u),t[2]],Ze);if(!f)return null;c.push(f)}return{centre:s,ring:c}}function hc(t,e){if(!we||!z)return null;let r=z.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,a=1-(e-r.top)/r.height*2;return Mf(we.matrix,s,a)}var Bp=0;async function Op(t){if(!we)return;let e=++Bp,r=z.getBoundingClientRect();k.selectionAnchor={x:t.clientX-r.left,y:t.clientY-r.top};let s=await cg(t);if(e===Bp){if(M){$k(s);return}(s.kind==="feature"||s.kind==="board")&&(k.selectedOccurrence=s.occurrenceIndex),s.featureId?Er(s.featureId,!0):ze()}}async function CE(t){if(!we||!Jn)return;let e=await cg(t),r=M?M.placements.get(e.occurrenceKey)?.board:E;if(!r)return;let s=r.scene.features.get(e.featureId),a=$r(s),n=a?Ec(a,r):null;Jn({clientX:t.clientX,clientY:t.clientY,reference:a||void 0,value:String(n?.value||s?.value||"")||void 0})}function cg(t){let e=z.getBoundingClientRect();return lg((t.clientX-e.left)*z.width/e.width,(t.clientY-e.top)*z.height/e.height)}async function lg(t,e){if(M){let s=await Xk(t,e);if(s?.kind!=="analytic"||!s.renderer)return s;let a=Je().find(i=>i.renderer===s.renderer);if(!a?.analytic)return s;let n=await Nn(a.analytic,s.operationIndex)||await tc(a.analytic,s.operationIndex,a.scene);return{...s,featureId:n||null}}let r=await BE(t,e);if(r?.kind==="analytic"&&E.analytic){let s=await Nn(E.analytic,r.operationIndex)||await tc(E.analytic,r.operationIndex,E.scene);return{...r,featureId:s||null}}return r}function BE(t,e){return E.renderer.pick(we,t,e,{activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,layerOffsets:Ks(),visibleLayers:k.mode==="3d"?E.visible3dLayers:E.compareLayers,showBoard:k.showBoard,showComponents:k.showComponents,componentOpacity:me(1-k.separation/.1,0,1),boardOpacity:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:ur,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null})}async function dg(t,e){if(!we||!(M||E.renderer))return null;let r=z.getBoundingClientRect(),s=await lg((t-r.left)*z.width/r.width,(e-r.top)*z.height/r.height),a=M?M.placements.get(s.occurrenceKey)?.board:E,n=s.featureId&&a?_b(a.scene.features.get(s.featureId),a):null;return{...s,renderer:void 0,selection:n}}function ug(t,e,r){let s=t.scene.componentFeatures.get(String(e)),a=s?t.scene.features.get(Number(s.featureId))?.bounds:null;if(!a)return null;let n=a[2]+a[5]>=0;return r([(a[0]+a[3])/2,(a[1]+a[4])/2,n?a[5]:a[2]])}function lr(t,e){if(!we)return null;let r=Ca(we.matrix,Wi(e,t),we.viewport);if(!r)return null;let s=z.getBoundingClientRect();return{x:s.left+r.x*s.width/z.width,y:s.top+r.y*s.height/z.height}}function OE(t,e){if(!M||!z)return null;let r=z.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,a=1-(e-r.top)/r.height*2,n=kf(U,s,a,r.width/Math.max(r.height,1)),i=M.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=Sf(i,n);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/_c),normal:o.normal,toCamera:n.direction.map(c=>-c)}:null}function fg(t){if(!Js())return;if(Al(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(_l(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),si("search"),Be.querySelector("#entity-search")?.focus();else if(e==="escape")X.activeNetUid?(X.activeNetUid="",k.activeNetId=0,j.activeNetUid="",ce?.setHighlightedNet(""),nt()):ta();else if(e==="~"||t.key==="~"){t.preventDefault();let r=k.selectedSchematicFeature?.netUid;r&&(X.activeNetUid===r?(X.activeNetUid="",k.activeNetId=0,j.activeNetUid="",ce?.setHighlightedNet("")):Xb(r,k.selectedSchematicFeature))}else if(e==="home")j?.frameWorld();else if(e==="[")Vn("previous");else if(e==="]")Vn("next");else if(e==="n"){t.preventDefault();let r=j?.cycleNetIntrasheetLink(t.shiftKey?-1:1);r?.pageId&&(k.selectedPageId=r.pageId,j.selectedPageId=r.pageId,bg())}else if(t.altKey&&e==="arrowup")Vn("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;j?.pan(r,s)}return}if(M&&kM(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),si("search"),Be.querySelector("#entity-search").focus();else if(e==="escape")ze();else if(e==="i"&&k.workspace==="pcb"&&Qr())t.preventDefault(),Zr(!k.isolateNet);else if(e==="home")U.frame(M&&M.bounds||fr());else if(e==="`")Lb(!k.showStats);else if(["x","y","z"].includes(e))U.setAxis(e,t.shiftKey);else if(e==="f")U.flip();else if(e==="r")U.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let r=E.scene.features.get(k.selectedFeatureId);r?.bounds&&U.setFocus([(r.bounds[0]+r.bounds[3])/2,(r.bounds[1]+r.bounds[4])/2,(r.bounds[2]+r.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;U.pan(r,s,z.clientHeight,k.mode==="layer")}}function si(t){k.activeTab=t,Nt.classList.remove("panel-collapsed"),xr(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),xr(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var wc=NaN,vc=NaN,Pp=0,Fp=0;function hg(){if(U.azimuth===wc&&U.polar===vc&&Ce.width===Pp&&Ce.height===Fp)return;wc=U.azimuth,vc=U.polar,Pp=Ce.width,Fp=Ce.height;let t=Ce.getContext("2d");t.clearRect(0,0,Ce.width,Ce.height);let e=[Ce.width/2,Ce.height/2],r=U.basis(),s=[{axis:"x",label:"X",color:"#e23838",vector:[1,0,0]},{axis:"y",label:"Y",color:"#2dbd50",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3157d5",vector:[0,0,1]}],a=[];for(let n of s)for(let i of[-1,1]){let o=n.vector.map(l=>l*i),c=[pc(o,r.right),-pc(o,r.up),pc(o,r.back)];a.push({...n,sign:i,depth:c[2],point:[e[0]+c[0]*34,e[1]+c[1]*34]})}for(let n of s){let i=a.find(o=>o.axis===n.axis&&o.sign===1);t.strokeStyle=n.color,t.lineWidth=2.4,t.beginPath(),t.moveTo(...e),t.lineTo(...i.point),t.stroke()}$n=[];for(let n of a.sort((i,o)=>o.depth-i.depth)){let i=n.sign===1,o=i?13:9;t.beginPath(),t.arc(n.point[0],n.point[1],o,0,Math.PI*2),t.fillStyle=i?n.color:`${n.color}66`,t.fill(),t.lineWidth=2,t.strokeStyle=jE(n.color,i?.45:.58),t.stroke(),i&&(t.fillStyle="#07101c",t.font="700 13px system-ui",t.textAlign="center",t.textBaseline="middle",t.fillText(n.label,n.point[0],n.point[1]+.5)),$n.push({...n,radius:o+5})}}function pg(){!Ce||Ce.dataset.bound==="true"||(Ce.dataset.bound="true",Ce.addEventListener("click",t=>{let e=Ce.width/Ce.clientWidth,r=Ce.height/Ce.clientHeight,s=[t.offsetX*e,t.offsetY*r],a=$n.map(n=>({item:n,distance:Math.hypot(s[0]-n.point[0],s[1]-n.point[1])})).filter(({item:n,distance:i})=>i<=n.radius).sort((n,i)=>n.distance-i.distance)[0]?.item;a&&U.setAxis(a.axis,a.sign<0)}))}function PE(){if(k.mode!=="layer"||!we){Gs.firstChild&&(Gs.textContent="");return}let t=fr(),e=Ob();Gs.innerHTML=E.scene.copperLayers.filter(r=>e.has(Number(r.id))).map(r=>{let s=ur.get(Number(r.id))||[0,0,0],a=FE([t[0]+s[0],t[4]+s[1],0],we.matrix,z.clientWidth,z.clientHeight);return!a||a[0]<-100||a[0]>z.clientWidth+100||a[1]<-100||a[1]>z.clientHeight+100?"":`<span style="left:${a[0]}px;top:${a[1]}px">${K(r.name)}</span>`}).join("")}function bg(){if(k.workspace!=="schematic"||!j){Hs.innerHTML="";return}Hs.innerHTML=X.visiblePages.filter(t=>j.pagePixelWidth(t)>120).map(t=>{let[e,r]=j.worldToScreen(t.worldX+8*j.scale,t.worldY-6*j.scale),s=t.id===k.selectedPageId,n=X.activeNetUid&&t.netUids.includes(X.activeNetUid)?"#18ef52":s?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${r}px;border-left-color:${n}">
        <strong>${K(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function FE(t,e,r,s){let a=t[0],n=t[1],i=t[2],o=e[0]*a+e[4]*n+e[8]*i+e[12],c=e[1]*a+e[5]*n+e[9]*i+e[13],l=e[3]*a+e[7]*n+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*r,(.5-c/l*.5)*s]}function pc(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function jE(t,e){let r=t.replace("#","");return`#${[0,2,4].map(s=>Math.round(parseInt(r.slice(s,s+2),16)*e).toString(16).padStart(2,"0")).join("")}`}function xc(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function jp(t,e){if(!t.length)return 0;let r=[...t].sort((s,a)=>s-a);return r[Math.min(r.length-1,Math.floor((r.length-1)*e))]}function kc(t){if(!Gn||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((n,i)=>n+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((n,i)=>n+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=jp(e.map(n=>n.intervalMs),.95),k.frameCpuP95Ms=jp(e.map(n=>n.cpuMs),.95),k.frames=0,k.fpsAt=t,Db(),k.workspace==="bom"){let n=ft?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",ft?.payload?.schema||"-"],["Grouped rows",n.rows||0],["Components",n.components||0],["DNP components",n.dnpComponents||0],["Extra columns",ft?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Gn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let r=k.workspace==="schematic"&&j?j.stats():null,s=k.workspace==="schematic"&&ce?ce.stats():null,a=k.workspace==="schematic"&&j?ce?.active?[["Renderer","SVG DOM schematic detail"],["Pages",X.pages.length],["Mounted pages",s.mountedPages],["Active page",s.activePage],["DOM nodes",s.domNodes.toLocaleString()],["Indexed features",s.indexedFeatures.toLocaleString()],["Indexed nets",s.indexedNets.toLocaleString()],["SVG cache",`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${s.selectionMs.toFixed(1)} ms`],["Active net",E.scene.nets.find(n=>n.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Tracking verts",r.netFlowVertices.toLocaleString()],["Mount",`${s.mountMs.toFixed(1)} ms`],["Highlight",`${s.highlightMs.toFixed(1)} ms`],["Fallback",s.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",ce?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",X.pages.length],["Visible pages",X.visiblePages.length],["DOM pages",s?s.mountedPages:0],["DOM nodes",s?s.domNodes.toLocaleString():"0"],["Indexed SVG features",s?s.indexedFeatures.toLocaleString():"0"],["SVG cache",s?`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",s?.heapMb?`${s.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",X.manifest.edges?.length||0],["Selected page",X.byId.get(k.selectedPageId)?.name||"-"],["Active net",E.scene.nets.find(n=>n.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Downloaded",`${(j.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(r.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${r.vectorChunks} loaded / ${r.vectorLoads} loading`],["Vector draw",`${r.vectorVertices.toLocaleString()} verts / ${r.vectorDrawChunks} chunks`],["Native detail",`${r.nativeDetailPages} pages @ ${r.nativePxPerMm} / ${r.nativeThresholdPxPerMm} px/mm`],["Vector failures",r.failedVectorChunks],["Truncated",r.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?E.visible3dLayers.size:E.compareLayers.size],["Resident tiles",E.scene.loaded.size],["Loading tiles",E.scene.loading.size],["Failed tiles",E.scene.failed.size],["Triangles",Math.round(E.triangles).toLocaleString()],["Downloaded",`${(E.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(E.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(E.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",E.tileLoads.toLocaleString()],["Tile evictions",E.tileEvictions.toLocaleString()],["Tile scheduler",`${E.tileSchedulerMs.toFixed(2)} ms`],["Active net",E.scene.nets.find(n=>Number(n.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Gn.innerHTML=a.map(([n,i])=>`<dt>${n}</dt><dd>${i}</dd>`).join("")}function fi(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function LE(){if(!$e)return;let t=E.scene.layers||[];if(!t.length){$e.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(C=>["copper","dielectric","paste","silkscreen","soldermask"].includes(C.role)),r=E.topology.board?.stackup||{},s=C=>{if(C==null||C==="")return"None";let L=String(C);return K(L.includes(".")?L.split(".").pop():L)},a=(C,L=4)=>{let V=Number(C);return Number.isFinite(V)&&V>0?V.toFixed(L):"-"},n=(C,L=3)=>{let V=Number(C);return Number.isFinite(V)?V.toFixed(L):"-"},i=C=>{if(C==null||C==="")return"No";if(typeof C=="boolean")return C?"Yes":"No";let L=String(C).trim().toLowerCase(),V=L.includes(".")?L.split(".").pop():L;return["0","false","no","n","off","none"].includes(V)?"No":(["1","true","yes","y","on"].includes(V),"Yes")},o=C=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[C]||String(C||"Layer"),c=C=>C.role!=="dielectric"?"":C.type==="core"?"Core":C.type==="prepreg"||(C.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(C,L=4)=>{let V=Number(C.thickness_mm);return Number.isFinite(V)&&V>0?`${V.toFixed(L)} mm`:"Not specified"},u=C=>{let L=o(C.role),V=String(C.material||"").trim(),re=V&&V.toLowerCase()!==String(C.role||"").toLowerCase();if(C.role==="dielectric"){let ge=[re?V:"",a(C.epsilon_r,3)!=="-"?`\u03B5r ${a(C.epsilon_r,3)}`:"",a(C.loss_tangent,4)!=="-"?`tan \u03B4 ${a(C.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${C.name} \xB7 ${c(C)}`,secondary:ge}}return{primary:[C.name,L,re?V:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,p=0,g=0,b=0;e.forEach(C=>{b+=C.thickness_mm||0,C.role==="copper"?C.name.toLowerCase().includes("gnd")||C.name.toLowerCase().includes("pwr")||C.name.toLowerCase().includes("plane")?p++:f++:C.role==="dielectric"&&g++});let d=E.scene.copperLayers||[],m=0,h=0,y=0,w=[...(E.scene.manifest?.barrels||[]).filter(C=>C.kind==="via"),...[...E.scene.features.values()].filter(C=>C.kind==="via")],v=df(d,w);m=v.counts.thru,h=v.counts.blind,y=v.counts.buried;let x=v.spans,T=30,S=T,A=[],N=new Map(e.map((C,L)=>[C,L])),_=DE(e),I=(C,L)=>{let V=_.get(C.name);if(V!==void 0)return V;let re=Number(C.stack_index);return Number.isFinite(re)?re:L+1e5},B=[...e].sort((C,L)=>{let V=I(C,N.get(C)||0),re=I(L,N.get(L)||0);return V!==re?V-re:(L.z_mm||0)-(C.z_mm||0)});B.forEach(C=>{let L=12;C.role==="dielectric"?L=Math.max(160,Math.min(360,(C.thickness_mm||.1)*140)):C.role==="copper"?L=22:C.role==="soldermask"&&(L=14),A.push({...C,svgY:S,svgHeight:L}),S+=L});let R=800,P=130,O=240,F=P+O+16,G=F+84,J="";A.forEach(C=>{let L=C.color||"#7f7f7f";C.role==="copper"?L=C.color||"#f97316":C.role==="dielectric"?L="#a98d5c":C.role==="paste"?L="#cbd5e1":C.role==="soldermask"?L="#1b4332":C.role==="silkscreen"&&(L="#e2e8f0");let V=d.findIndex(kg=>kg.name===C.name),re=u(C),ge=C.svgY+C.svgHeight/2,ke=!!re.secondary&&C.svgHeight>=38,Ke=ke?ge-5:ge+3,Sr=K(C.id),xt=K(C.name),H=Number.isFinite(Number(C.thickness_mm))&&Number(C.thickness_mm)>0,ue=K(H?l(C):"\u2014"),it=K([re.primary,re.secondary,`Thickness ${l(C)}`].filter(Boolean).join("; "));J+=`
      <g class="stackup-svg-layer" data-layer-id="${Sr}" data-layer-name="${xt}">
        <title>${it}</title>
        <rect x="${P}" y="${C.svgY}" width="${O}" height="${C.svgHeight}" fill="${L}" opacity="0.85" rx="1"/>
        <text x="${P-8}" y="${C.svgY+C.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${C.role==="copper"?V+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${C.svgY+1} H ${F} V ${C.svgY+C.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${ge+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${ue}
        </text>
        <text class="stackup-layer-name" x="${G}" y="${Ke}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${K(re.primary)}
        </text>
        ${ke?`<text class="stackup-layer-metadata" x="${G}" y="${ge+10}" fill="var(--muted)" font-size="8px">${K(re.secondary)}</text>`:""}
      </g>
    `});let W="",Z=A.filter(C=>C.role==="copper");x.forEach((C,L)=>{let V=A.find(H=>H.name===C.startName),re=A.find(H=>H.name===C.endName);if(!V||!re)return;let ge=V.svgY,ke=re.svgY+re.svgHeight,Ke=P+(L+1)*O/(x.length+1),Sr=C.type==="thru"?"Thru":C.type==="blind"?"Blind":"Buried",xt=`var(--stackup-via-${C.type})`;W+=`
      <g class="stackup-svg-via" data-via-type="${C.type}">
        <title>${Sr}: ${C.startName} \u2192 ${C.endName}</title>
        ${Z.map(H=>H.svgY>=V.svgY&&H.svgY<=re.svgY?`<rect x="${Ke-5}" y="${H.svgY}" width="10" height="${H.svgHeight}" fill="${xt}" rx="0.5" />`:"").join("")}
        <rect x="${Ke-2}" y="${ge}" width="4" height="${ke-ge}" fill="${xt}" opacity="0.95" />
        <rect x="${Ke-.75}" y="${ge-1}" width="1.5" height="${ke-ge+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let se=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${R} ${S+10}" width="${R}" height="${S+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${G}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${b.toFixed(4)} millimetres">
        <path d="M 76 ${T} H 68 V ${S} H 76" />
        <text x="68" y="15">Total ${b.toFixed(4)} mm</text>
      </g>
      ${J}
      ${W}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,$="";B.forEach(C=>{let L="silk";C.role==="copper"?L="copper":C.role==="dielectric"?L="dielectric":C.role==="paste"?L="paste":C.role==="soldermask"&&(L="mask");let V=c(C),re=K(C.id),ge=K(C.name),ke=u(C);$+=`
      <tr data-layer-id="${re}" data-layer-name="${ge}" tabindex="0" aria-label="${K(`${ke.primary}; thickness ${l(C)}`)}">
        <td><strong>${ge}</strong></td>
        <td><span class="stackup-badge ${L}">${C.role}</span></td>
        <td>${V||"-"}</td>
        <td>${K(C.material||"-")}</td>
        <td>${C.role==="dielectric"?a(C.epsilon_r,3):"-"}</td>
        <td>${C.role==="dielectric"?a(C.loss_tangent,4):"-"}</td>
        <td>${C.thickness_mm?C.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let q="",ie=E.topology.board?.net_classes||[],Ee=C=>{let L=n(C);return L==="-"?L:`${L} mm`};ie.length?ie.forEach(C=>{q+=`
        <tr>
          <td><strong>${C.name}</strong></td>
          <td>${Ee(C.track_width)}</td>
          <td>${Ee(C.clearance)}</td>
          <td>${Ee(C.diff_pair_width)}</td>
          <td>${Ee(C.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(C.via_diameter))?`${n(C.via_drill)}/${n(C.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):q=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,$e.innerHTML=`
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
          <span>${b.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${d.length} (${f} Sig / ${p} Plane)</span>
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
                ${$}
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
                ${q}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let Me=(C,L)=>{$e.querySelectorAll(".stackup-svg-layer").forEach(V=>{let re=V.dataset.layerId===C;V.classList.toggle("active",re&&L)}),$e.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(V=>{let re=V.dataset.layerId===C;V.classList.toggle("active",re&&L)})},ht=C=>{let L=$e.querySelector(".stackup-diagram-card"),V=$e.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(C)}"]`);if(!L||!V||L.scrollHeight<=L.clientHeight)return;let re=L.getBoundingClientRect(),ge=V.getBoundingClientRect(),ke=L.scrollTop+ge.top-re.top-(L.clientHeight-ge.height)/2,Ke=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;L.scrollTo({top:Math.max(0,ke),behavior:Ke?"auto":"smooth"})},We=(C,{revealDiagram:L=!1}={})=>{C.forEach(V=>{let re=()=>{let ke=V.dataset.layerId;Me(ke,!0),L&&ht(ke)},ge=()=>Me(null,!1);V.addEventListener("mouseenter",re),V.addEventListener("mouseleave",ge),L&&(V.addEventListener("focus",re),V.addEventListener("blur",ge))})};We($e.querySelectorAll(".stackup-svg-layer")),We($e.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function DE(t){let e=t.filter(a=>a.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let s=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((a,n)=>s.set(a,n)),s}function gg({observed:t,intersecting:e,active:r}){return t?!!e:!!r}function mg({shown:t,mounted:e,isCurrent:r}){return!!t&&!!e&&typeof r=="function"&&!r()}function yg(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function wg(t,e,{owner:r,bundleUrl:s,loadBundle:a,now:n=()=>performance.now()}){let i=n(),o={},{signal:c}=e,l=()=>r.owns(e)&&t.isConnected;try{t.renderLoading();let u=n(),{bundle:f,topology:p,semanticGeometry:g,assetCache:b}=await a(s,o,c);if(o.bundle_group_total_ms=n()-u,!l())return;t.renderShell();let d=n(),m=await t.mountViewer({topology:p,semanticGeometry:g,readiness:f.readiness,assetCache:b,signal:c});if(!l()){m?.dispose?.();return}t.publishController(m),o.mount_and_first_frame_ms=n()-d,Object.assign(o,m?.performance||{}),o.reload_to_visible_ms=n()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(u){if(!l())return;t.renderError(u),t.emitError(u)}}function UE(){return`
    <style>
      ${el}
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
  `}async function zE(t,e=null,r="fetch",s=void 0){let a=performance.now(),n=await fetch(t,{cache:"default",signal:s});if(!n.ok)throw new Error(`Failed to load ${t}: ${n.status}`);let i=await n.json();return e&&(e[`${r}_fetch_parse_ms`]=performance.now()-a,e[`${r}_content_length`]=Number(n.headers.get("content-length")||0)),i}async function vg(t,e,r){let s=new URL(t,document.baseURI).toString(),a=new URL(s).searchParams.get("viewer")||"",n=ia.open(),i=await n.peekJson(s).catch(()=>null),o=!!i;i||(i=await zE(s,e,"bundle",r),yi(i)&&n.store(s,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=yi(i)&&n.enabled?n:null;if(i.schema!==Yc)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:il(l,s,i,a),assetCache:c}}var hi=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=yg(),this.reloadQueued=!1,this.reloadSource=null;let e=No();this.modes=Object.freeze({board:new dn(e),system:new un(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let r=e[e.length-1];r&&(this.intersecting=r.isIntersecting,r.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return gg({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,r,s){if(!(!this.isConnected||r===s)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(s==="true");return}if(e==="active"){s==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let r=mg({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!r||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),r=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(r);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await wg(this,r,{owner:this.reloadOwner,bundleUrl:e,loadBundle:vg})}async reloadSystem(e){let{signal:r}=e,s=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let a=await Zp({root:this.shadowRoot,loadBundle:(i,o)=>vg(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{r.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{r.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{r.aborted||this.emitViewState(i)},onEmphasis:i=>{r.aborted||this.emit("emphasis",{results:i})},onMove:i=>{r.aborted||this.emit("move",i)},onHarness:i=>{if(r.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!s()){a?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(a,{moveAllowed:this.getAttribute("move-allowed")==="true"});let n=this.getViewState();n&&this.emitViewState(n),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(a){if(!s())return;this.renderError(a),this.emitError(a)}}emit(e,r){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:r}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=UE()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${K(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:r,readiness:s,assetCache:a=null,signal:n}){return Xp({root:this.shadowRoot,topology:e,semanticGeometry:r,readiness:s,workspaceScope:"3d",assetCache:a,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{n.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{n.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let r=this.getViewState();r&&this.emitViewState(r)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Of(hi.prototype);function xg(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",hi)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;xg();
