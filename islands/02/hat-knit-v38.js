import * as T from 'three';
import {knitAtlas} from './knit-atlas-v38.js';
export const styles=[['Fisherman','Fisherman'],['Classic','Classic'],['Slouch','Slouch'],['Pom','С помпоном'],['Skullcap','Skullcap'],['Utility','Workwear'],['Docker','Docker'],['Cable','Косы'],['Watchcap','Watch Cap'],['Brioche','Бриошь'],['TallCuff','Tall Cuff'],['MiniRoll','Mini Roll'],['Pointed','Pointed'],['BeanieHood','Soft Crown']];
const P={
Fisherman:[.98,1.01,.99,.93,.78,.51,.05],Classic:[1,1,.985,.95,.84,.56,.04],Slouch:[1,1,.99,.99,.96,.74,.04],Pom:[1,1,.96,.91,.78,.55,.04],Skullcap:[.95,1,.98,.88,.71,.47,.04],Utility:[1,1.025,1.025,1,.89,.58,.04],Docker:[1,1.045,1.025,.93,.74,.44,.04],Cable:[1,1,.97,.90,.8,.55,.04],Watchcap:[1,1,.96,.87,.76,.52,.04],Brioche:[1,1.04,1.045,1.01,.9,.67,.04],TallCuff:[1,1.025,1,.94,.86,.65,.04],MiniRoll:[.94,1.03,.99,.94,.78,.51,.04],Pointed:[1,.98,.91,.75,.52,.27,.015],BeanieHood:[1,1.01,1.055,1.08,1.02,.81,.04]};
export const heights={Fisherman:1.10,Classic:1.47,Slouch:1.95,Pom:1.45,Skullcap:.85,Utility:1.2,Docker:.92,Cable:1.53,Watchcap:1.28,Brioche:1.40,TallCuff:1.57,MiniRoll:.79,Pointed:1.91,BeanieHood:1.62};
const times=[0,.16,.32,.53,.72,.89,1];
export const profiles=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v.map((x,i)=>[times[i],x])]));
const cuffs={Fisherman:.36,Classic:.27,Slouch:.21,Pom:.27,Skullcap:0,Utility:.35,Docker:.53,Cable:.25,Watchcap:.39,Brioche:.32,TallCuff:.48,MiniRoll:.49,Pointed:.19,BeanieHood:.13};
function radius(style,t){let p=profiles[style]||profiles.Classic;t=T.MathUtils.clamp(t,0,1);let j=p.findIndex(a=>a[0]>=t);if(j<1)j=1;let [a,b]=[p[j-1],p[j]],u=(t-a[0])/(b[0]-a[0]);if(j===p.length-1&&style!=='Pointed')return Math.max(.001,a[1]*Math.sqrt(Math.max(0,1-u))*(1+.12*u));let m0=(b[1]-(p[j-2]||a)[1])/(b[0]-(p[j-2]||a)[0]),m1=((p[j+1]||b)[1]-a[1])/((p[j+1]||b)[0]-a[0]),d=b[0]-a[0];return Math.max(.003,(2*u*u*u-3*u*u+1)*a[1]+(u*u*u-2*u*u+u)*m0*d+(-2*u*u*u+3*u*u)*b[1]+(u*u*u-u*u)*m1*d)}
export function createKnittedHat(TS,s,r,palette,attachPins,detailLevel='auto'){
const style=profiles[s.style]?s.style:'Classic',h=heights[style]*r,cuff=cuffs[style],g=new T.Group();const count=style==='Brioche'?24:style==='Cable'?36:s.texture==='fine'?48:s.texture==='smooth'?36:32;const detail=detailLevel==='high'||detailLevel==='auto'&&r>.5;
const wales=s.texture==='fine'?112:s.texture==='smooth'?144:style==='Brioche'?72:style==='Cable'?80:88;
const bodyAtlas=knitAtlas(s.texture,'body'),cuffAtlas=knitAtlas(s.texture,'cuff');
const arc=[0];let prev=radius(style,0);for(let i=1;i<=256;i++){let q=radius(style,i/256);arc.push(arc.at(-1)+Math.hypot(q-prev,heights[style]/256));prev=q;}
const courseCount=Math.max(12,Math.round(arc.at(-1)*wales/(Math.PI*2)*(s.texture==='smooth'?1.06:s.texture==='fine'?.94:.85)));
const uScale=wales/8,vScale=courseCount/8;
function arcUV(t){let f=T.MathUtils.clamp(t,0,1)*256,i=Math.min(255,Math.floor(f));return T.MathUtils.lerp(arc[i],arc[i+1],f-i)/arc.at(-1)*vScale}
const color=palette[s.color]?.[1]||'#2348de',accentColor=palette[s.accent]?.[1]||'#eee5d4';
function material(c,region){const maps=region==='cuff'?cuffAtlas:bodyAtlas;return new T.MeshPhysicalMaterial({color:c,map:maps.map,normalMap:maps.normalMap,normalScale:new T.Vector2(.78,.78),roughness:.96,metalness:0,sheen:.44,sheenColor:new T.Color(c).lerp(new T.Color('#e0d9cf'),.16),sheenRoughness:1,specularIntensity:.13,side:T.DoubleSide,envMapIntensity:.40})}
const bodyMat=material(color,'body'),accent=material(accentColor,'body'),cuffMat=material(s.pattern==='cuff'?accentColor:color,'cuff');
const tau=Math.PI*2;
function point(t,a,off=0,isCuff=false){let v=radius(style,t),rib=s.texture==='smooth'?.001:s.texture==='fine'?.0025:.0045;let k=1+rib*Math.cos(count*a+.13*Math.sin(t*18))+(style==='Cable'?.026*Math.cos(12*a+2.7*Math.sin(t*17))+.009*Math.cos(24*a-3*Math.sin(t*17)):style==='Brioche'?.027*Math.cos(24*a+.10*Math.sin(t*18)):0);let q=T.MathUtils.clamp(t/Math.max(cuff,.001),0,1),edge=Math.min(1,Math.min(q,1-q)/.14);let extra=isCuff?.026+.052*Math.sqrt(Math.max(0,1-(1-edge)*(1-edge)))+.007*Math.sin(Math.PI*q):0;let R=r*(v*k+extra+((isCuff||s.texture==='rib')?.008*Math.sin(wales*.5*a)*Math.pow(isCuff?Math.max(0,Math.sin(Math.PI*q)):Math.max(0,1-t),.55):0))+off;return new T.Vector3(Math.cos(a)*R,h*t,Math.sin(a)*R+(style==='Slouch'?.24*h*t*t:0))}
function surface(from,to,isCuff){const N=detail?Math.min(320,wales*4):96,M=detail?Math.min(176,Math.max(24,Math.ceil(courseCount*4*(to-from)))):Math.max(12,Math.ceil(courseCount*.8*(to-from)));let v=[],uv=[],idx=[],geom=new T.BufferGeometry();const atlas=isCuff?cuffAtlas:bodyAtlas;
for(let j=0;j<=M;j++){let t=T.MathUtils.lerp(from,to,j/M);for(let i=0;i<=N;i++){let a=i/N*tau,u=i/N*uScale+(style==='Cable'&&!isCuff?.07*Math.sin(t*17)*Math.sin(a*12):0),vv=arcUV(t),p=point(t,a,0,isCuff);
if(detail){const taper=T.MathUtils.smoothstep(t,0,.025)*(1-T.MathUtils.smoothstep(t,.94,1)),relief=(atlas.height(u,vv)-.48)*r*(s.texture==='smooth'?.0005:s.texture==='fine'?.0014:.0030)*taper;p.x+=Math.cos(a)*relief;p.z+=Math.sin(a)*relief;}
v.push(...p.toArray());uv.push(u,vv)}}
for(let j=0;j<M;j++){let start=idx.length;for(let i=0;i<N;i++){let a=j*(N+1)+i,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1)}let t=T.MathUtils.lerp(from,to,(j+.5)/M);let mi=!isCuff&&s.pattern==='stripe'&&(t>.40&&t<.49||t>.65&&t<.72)?1:0,prev=geom.groups.at(-1);if(prev&&prev.materialIndex===mi)prev.count+=idx.length-start;else geom.addGroup(start,idx.length-start,mi)}
geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();const ns=geom.attributes.normal,q=new T.Vector3(),p=new T.Vector3();for(let j=0;j<=M;j++){let a=j*(N+1),b=a+N;q.fromBufferAttribute(ns,a);p.fromBufferAttribute(ns,b);q.add(p).normalize();ns.setXYZ(a,q.x,q.y,q.z);ns.setXYZ(b,q.x,q.y,q.z)}ns.needsUpdate=true;
let m=new T.Mesh(geom,isCuff?[cuffMat,cuffMat]:[bodyMat,accent]);m.castShadow=true;m.receiveShadow=true;m.name='Knitted hat shell';g.add(m);return m}
surface(0,1,false);if(cuff)surface(0,cuff,true);
// Rounded fold and crown seams are real geometry, independent of the fabric normal.
function tube(points,rr,material,name,closed=false){let curve=new T.CatmullRomCurve3(points,closed,'centripetal');let m=new T.Mesh(new T.TubeGeometry(curve,Math.max(16,points.length*2),rr,6,closed),material);m.name=name;m.castShadow=true;g.add(m)}
const seam=bodyMat.clone();seam.color.multiplyScalar(.96);seam.normalMap=null;seam.map=null;const cuffSeam=cuffMat.clone();cuffSeam.color.multiplyScalar(.67);cuffSeam.normalMap=null;cuffSeam.map=null;
if(cuff){
 for(const [t,sign] of [[0,-1],[cuff,1]]){
  const N=detail?Math.min(320,wales*4):96,M=detail?10:5,vs=[],uvs=[],ix=[];
  for(let j=0;j<=M;j++){const u=j/M;for(let i=0;i<=N;i++){
   const a=i/N*tau,inner=point(t,a,0,false),outer=point(t,a,0,true),p=inner.lerp(outer,u);
   p.y+=sign*r*.012*Math.sin(Math.PI*u);vs.push(...p.toArray());uvs.push(i/N*uScale,arcUV(t)+sign*(1-u)*.11);
  }}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){let a=j*(N+1)+i,b=a+N+1;ix.push(a,b,a+1,a+1,b,b+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(ix);geo.computeVertexNormals();const m=new T.Mesh(geo,cuffMat);m.name='Knitted hat shell';m.castShadow=true;g.add(m);
 }
}
// The decreases are subtle yarn seams, not decorative dark piping.
if(detail&&s.texture!=='smooth')for(let j=0;j<5;j++){let a=j*tau/5+.16;let pts=Array.from({length:20},(_,i)=>point(.72+.25*i/19,a+.055*Math.sin(i/19*Math.PI),r*.0015,false));tube(pts,r*.0010,seam,'Crown decrease seam')}
// Fine soft fiber tips, merged into one inexpensive line mesh (only close-up).
if(detail&&s.texture!=='smooth'){let v=[],seed=73;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};for(let i=0;i<1500;i++){let t=.02+random()*.94,a=random()*tau,isCuff=cuff>0&&t<cuff;let p=point(t,a,r*.002,isCuff),q=point(t+(.002+random()*.008),a+(random()-.5)*.025,r*(.003+random()*.004),isCuff);v.push(...p.toArray(),...q.toArray())}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));let m=new T.LineBasicMaterial({color:new T.Color(color).lerp(new T.Color('#f3eddf'),.26),transparent:true,opacity:.065,depthWrite:false});g.add(new T.LineSegments(geo,m))}
if(style==='Pom'||s.detail==='pom'){let pg=new T.IcosahedronGeometry(r*.28,3);let p=pg.attributes.position;for(let i=0;i<p.count;i++){let v=new T.Vector3().fromBufferAttribute(p,i);v.multiplyScalar(1+.055*Math.sin(v.x*650+v.y*280+v.z*390));p.setXYZ(i,...v.toArray())}pg.computeVertexNormals();let m=new T.Mesh(pg,accent);m.position.y=h+r*.15;m.castShadow=true;g.add(m);
if(detail){const v=[],n=1500,ga=Math.PI*(3-Math.sqrt(5));for(let j=0;j<n;j++){let y=1-2*(j+.5)/n,a=j*ga,rho=Math.sqrt(1-y*y);let d=new T.Vector3(Math.cos(a)*rho,y,Math.sin(a)*rho);let len=r*(.012+.027*(.5+.5*Math.sin(j*12.37)));let p=d.clone().multiplyScalar(r*.276).add(m.position),q=p.clone().addScaledVector(d,len);q.x+=r*.009*Math.sin(j*2.7);v.push(...p.toArray(),...q.toArray())}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:new T.Color(accentColor).lerp(new T.Color('#fff8e8'),.16),transparent:true,opacity:.42,depthWrite:false})))}
}
if(s.detail==='patch'){let m=new T.Mesh(new T.BoxGeometry(r*.40,r*.17,r*.028),new T.MeshStandardMaterial({color:'#d9c8a5',roughness:1}));let t=cuff?cuff*.49:.20;m.position.copy(point(t,Math.PI/2,r*.025,!!cuff));g.add(m)}
// Align decoration mounts to the actual smooth, folded silhouette.
const mountProfile=Array.from({length:41},(_,i)=>{let t=i/40;return [t,radius(style,t)+(cuff&&t<cuff?.055:0)]});attachPins(g,{...s,style},mountProfile,h,r);return g
}
