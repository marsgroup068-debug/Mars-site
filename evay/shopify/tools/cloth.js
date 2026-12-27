// Studio-style garment renders: fabric relief, folds, weave and shadows through SVG lighting filters.
const PAL={black:'#26262a',ivory:'#efe7d9',burgundy:'#7d1a33',camel:'#c0935f',navy:'#26345a',grey:'#8e9095',olive:'#666a48'};
let seed=3;
const lum=h=>{const v=parseInt(h.slice(1),16);return((v>>16)*.3+(v>>8&255)*.59+(v&255)*.11)/255};
const defs=()=>{
 const f=(id,{blur=5.5,relief=13,fx=.02,fy=.0045,fold=.6,sh=[1.5,2.5,3,.35],s=seed})=>`<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
 <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="b"/>
 <feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="2" seed="${s}" result="n0"/><feColorMatrix in="n0" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 0 0 0 -.3" result="n1"/><feGaussianBlur in="n1" stdDeviation="3.2" result="n"/>
 <feComposite in="b" in2="n" operator="arithmetic" k2="${1-fold*.45}" k3="${fold*.45}" result="h"/>
 <feDiffuseLighting in="h" surfaceScale="${relief}" diffuseConstant="1.22" lighting-color="#fffdf8" result="lit"><feDistantLight azimuth="222" elevation="52"/></feDiffuseLighting>
 <feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1=".74" k2=".3" k3=".05" k4="-.025" result="c"/>
 <feTurbulence type="fractalNoise" baseFrequency="1.1 .75" numOctaves="2" seed="8" result="w0"/><feColorMatrix in="w0" type="saturate" values="0" result="w"/>
 <feComposite in="c" in2="w" operator="arithmetic" k1=".22" k2=".89" k3=".035" k4="-.017" result="cw"/>
 <feComposite in="cw" in2="SourceAlpha" operator="in" result="o"/>
 <feDropShadow in="o" dx="${sh[0]}" dy="${sh[1]}" stdDeviation="${sh[2]}" flood-color="#000" flood-opacity="${sh[3]}"/></filter>`;
 return `<defs>${f('body',{})}${f('sleeve',{blur:7,relief:17,fx:.03,fy:.012,fold:.55,sh:[1,2,3,.3],s:11})}${f('lapel',{blur:2.2,relief:4.5,fold:.12,sh:[1.2,2.4,2.2,.5]})}${f('flap',{blur:1.2,relief:3,fold:.1,sh:[.5,1.6,1.2,.45]})}${f('leg',{blur:8,relief:18,fx:.024,fy:.0035,fold:.62,sh:[1,2,3,.3],s:21})}${f('band',{blur:2,relief:5,fold:.1,sh:[0,1.4,1.4,.4]})}${f('silk',{blur:5,relief:14,fx:.03,fy:.01,fold:.8,sh:[0,1,1,.2],s:5})}
 <filter id="soft" x="-30%" y="-400%" width="160%" height="900%"><feGaussianBlur stdDeviation="9"/></filter><filter id="s2" x="-300%" width="700%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`};
// Mirror by coordinates, not by transform, so the light still comes from the same side.
const mp=d=>d.replace(/([MLCQVHZ])([^MLCQVHZ]*)/g,(_,k,a)=>{if(k==='V'||k==='Z')return k+a;const n=(a.match(/-?\d*\.?\d+/g)||[]).map(Number);return k+(k==='H'?300-n[0]:n.map((v,i)=>i%2?v:+(300-v).toFixed(2)).join(' '))});
const mir=s=>s.replace(/ d="([^"]*)"/g,(_,d)=>` d="${mp(d)}"`).replace(/cx="([^"]*)"/g,(_,x)=>`cx="${300-x}"`);
const btn=(x,y,c)=>`<circle cx="${x+.6}" cy="${y+1.4}" r="4.4" fill="#000" opacity=".35"/><circle cx="${x}" cy="${y}" r="4.2" fill="${c}"/><circle cx="${x}" cy="${y}" r="3" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".7"/><path d="M${x-3} ${y-1.6}a3.6 3.6 0 0 1 3.4-2" stroke="#fff" stroke-opacity=".75" stroke-width=".8" fill="none"/>${[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r=".45" fill="#000" opacity=".7"/>`).join('')}`;
function top(kind,c){
 const d=lum(c)<.32,seam=d?'rgba(0,0,0,.6)':'rgba(50,28,12,.42)',hi=d?'rgba(255,255,255,.13)':'rgba(255,255,255,.4)',H=kind==='crop'?238:298,B=kind==='double'?176:184,db=kind==='double',bc=lum(c)>.7?'#5a4636':d?'#3a3a40':'#33251d',o=[];
 const line=(p,w=1)=>`<path d="${p}" fill="none" stroke="${seam}" stroke-width="${w}" stroke-linecap="round"/><path d="${p}" transform="translate(1 .3)" fill="none" stroke="${hi}" stroke-width=".7" stroke-linecap="round"/>`;
 const silk=lum(c)>.7?'#2a2a2d':'#f4efe6';
 // inside back and collar stand, then the top worn under it
 o.push(`<path d="M120 47Q150 26 180 47L186 78L150 ${B}L114 78Z" fill="${c}"/><path d="M120 47Q150 26 180 47L186 78L150 ${B}L114 78Z" fill="#000" opacity=".5"/><path d="M122 45Q150 27 178 45Q150 37 122 45Z" fill="${c}"/>
 <path d="M116 84Q134 98 150 98Q166 98 184 84L176 150L150 ${B+4}L124 150Z" fill="${silk}" filter="url(#silk)"/>`);
 const sl=`M88 62C74 64 68 80 65 104C60 142 53 196 49 ${264}C57 270 70 271 78 267C85 226 97 180 101 146C104 112 100 78 88 62Z`;
 const sv=`<path d="${sl}" fill="${c}" filter="url(#sleeve)"/>${line(`M52 257C60 262 71 263 78 259`,.6)}${[238,245.5,253].map(y=>`<circle cx="${77-(y-238)*.05}" cy="${y}" r="2" fill="${bc}"/>`).join('')}`;
 o.push(sv,mir(sv));
 const e=db?176:156;   // front edge
 const panel=(edge,cut)=>`M126 45C114 52 99 56 84 61C91 84 93 110 94 136C99 160 107 176 107 197${kind==='crop'?`C107 212 105 226 102 ${H}`:`C105 232 96 264 91 ${H}`}C108 ${H+6} ${edge-22} ${H+8} ${cut?`${edge-12} ${H+7}Q${edge} ${H+5} ${edge} ${H-16}`:`${edge} ${H+8}`}L${edge} ${B+12}Q${edge-2} ${B+2} 150 ${B-6}C138 142 124 96 126 45Z`;
 o.push(mir(`<path d="${panel(db?150:154,!db)}" fill="${c}" filter="url(#body)"/>`),`<path d="${panel(e,!db)}" fill="${c}" filter="url(#body)"/>`);
 const dart=line(`M121 142C126 168 126 190 119 ${kind==='crop'?H+4:244}`,.8)+line(`M104 168C113 186 113 206 ${kind==='crop'?109:103} ${H-6}`,.5);o.push(dart,mir(dart));
 if(kind!=='crop'){const p=`<path d="M100 237L133 232.5L133.5 244.5Q117 248 99 249.5Z" fill="${c}" filter="url(#flap)"/>${line('M100 236.4L133 232',.9)}`;o.push(p,mir(p))}
 else{const p=line(`M107 ${H-9}Q124 ${H-3} ${db?170:150} ${H-2}`,.7);o.push(p,mir(line(`M107 ${H-9}Q124 ${H-3} 146 ${H-2}`,.7)))}
 const lap=db?`M125 44C117 58 109 74 104 92L88 82C90 98 95 112 101 124C115 150 134 170 151 ${B+4}C141 146 128 98 125 44Z`:`M125 44C118 56 110 72 106 86L120 92L102 101C110 134 131 164 150 ${B+2}C140 146 128 98 125 44Z`;
 const col=`M124 43C116 53 108 68 104 ${db?90:84}L${db?'121 85':'122 90'}C124 72 126 58 129 48Z`;
 const l=`<path d="${lap}" fill="${c}" filter="url(#lapel)"/><path d="${col}" fill="${c}" filter="url(#lapel)"/>`;
 o.push(mir(l),l);
 if(db)for(const y of[B+16,B+47])o.push(btn(130,y,bc),btn(165,y,bc));else for(const y of kind==='crop'?[B+8,B+32]:[B+8])o.push(btn(150,y,bc));
 return o.join('')}
function bottom(kind,c,under){
 const d=lum(c)<.32,seam=d?'rgba(0,0,0,.6)':'rgba(50,28,12,.4)',hi=d?'rgba(255,255,255,.2)':'rgba(255,255,255,.55)';
 const[o,i,h]={straight:[97,143,434],wide:[68,146,442],slim:[108,140,412]}[kind],m=(o+i)/2,line=(p,w=1)=>`<path d="${p}" fill="none" stroke="${seam}" stroke-width="${w}" stroke-linecap="round"/><path d="${p}" transform="translate(-1 0)" fill="none" stroke="${hi}" stroke-width=".9" stroke-linecap="round"/>`;
 const hipx=kind==='wide'?93:95;
 const leg=`M114 58C102 82 ${hipx} 104 ${hipx-1} 134C${hipx-1} 200 ${o+2} 300 ${o} ${h}Q${m} ${h+7} ${i} ${h}C${i+2} 300 149 220 151 146L152 58Z`;
 const cr=`M129 92C${kind==='slim'?126:122} 170 ${m+3} 300 ${m} ${h+3}`;
 const L=`<path d="${leg}" fill="${c}" filter="url(#leg)"/>`,det=`${line(cr,.8)}${under?'':line('M112 70Q109 90 98.5 104',.9)}${line(`M${o+1} ${h-7}Q${m} ${h} ${i} ${h-7}`,.4)}`;
 return `${mir(L)}${mir(det)}${L}${det}<path d="M150 146C147 170 146 210 146 260" stroke="#000" stroke-opacity=".35" stroke-width="5" fill="none" filter="url(#s2)"/>${line('M151 60V140Q150 150 146 154',.8)}<path d="M114 47Q150 52 186 47L188 61Q150 66 112 61Z" fill="${c}" filter="url(#band)"/>${[124,176].map(x=>`<rect x="${x-1.8}" y="46.5" width="3.6" height="17" rx=".8" fill="${c}" filter="url(#flap)"/>`).join('')}${btn(151,55.5,lum(c)>.7?'#5a4636':'#2c2422')}`}
const fig=(d,c)=>(d.bottom?`<g transform="translate(0 ${d.top?148:0})">${bottom(d.bottom,c,d.top)}</g>`:'')+(d.top?top(d.top,c):'');
const base=d=>d.bottom?({straight:434,wide:442,slim:412}[d.bottom]+(d.top?148:0)):null;
const floor=(d,x=150)=>{const y=base(d);return y?`<ellipse cx="${x+8}" cy="${y+6}" rx="${d.bottom==='wide'?88:66}" ry="7" fill="#000" opacity=".3" filter="url(#soft)"/>`:''};
const cast=(d,c,op=.2)=>`<g transform="translate(13 11)" opacity="${op}" style="filter:brightness(0) blur(11px)">${figFlat(d)}</g>`;
const figFlat=d=>fig(d,'#000000').replace(/ filter="[^"]*"/g,'');
const box=d=>d.top&&d.bottom?[5,6,290,606]:d.top?(d.top==='crop'?[26,8,248,264]:[26,10,248,318]):[42,26,216,440];
module.exports={PAL,defs,fig,floor,cast,box,lum};
