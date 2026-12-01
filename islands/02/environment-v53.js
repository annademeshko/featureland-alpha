import {addIslandLife,terraceSites} from './island-life-v53.js';
import {queueBench} from './benches-v53.js';
import * as T from 'three';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
export function buildEnvironment(scene){
 const root=new T.Group();root.name='Island 02 | landscape V0.42';scene.add(root);
 let seed=8831;const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const range=(a,b)=>a+(b-a)*rnd(),tau=Math.PI*2,vec=(x,y,z)=>new T.Vector3(x,y,z);
 const rgb=c=>new T.Color(c), mix=(a,b,t)=>a.clone().lerp(b,t);
 function mat(c,extra={}){return new T.MeshStandardMaterial({color:c,roughness:.94,...extra})}
 function mesh(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;root.add(o);return o}
 function boundary(a){return 1+.035*Math.sin(a*3+.8)+.025*Math.cos(a*5-1.1)+.015*Math.sin(a*9+2)}
 const rx=19.3,rz=17.8,cz=4.0;
 function height(x,z){const r=Math.hypot(x/rx,(z-cz)/rz);const w=T.MathUtils.smoothstep(r,.86,.99);return w*(.18+.22*Math.sin(x*.53+z*.38)+.12*Math.cos(x*.87-z*.55))}
 function geom(v,c,f){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(f);g.computeVertexNormals();return g}
 // A single continuous grassy terrain cap, with colour variation and a flat building footprint.
 const N=144,R=32,v=[],c=[],f=[];const greenA=rgb('#5d7d38'),greenB=rgb('#8ba654'),greenC=rgb('#47672d');
 for(let j=0;j<=R;j++){let r=j/R;for(let i=0;i<N;i++){let a=i*tau/N,b=boundary(a),x=rx*r*b*Math.cos(a),z=cz+rz*r*b*Math.sin(a),y=height(x,z);v.push(x,y,z);let k=.5+.22*Math.sin(x*.68+z*.31)+.14*Math.cos(z*.79-x*.27)+range(-.09,.09),col=mix(greenA,greenB,T.MathUtils.clamp(k,0,1));if(r>.89)col.lerp(greenC,(r-.89)*2.6);c.push(col.r,col.g,col.b)}}
 for(let j=0;j<R;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,d=(j+1)*N+i,e=(j+1)*N+(i+1)%N;f.push(a,d,b,b,d,e)}
 const groundGeo=geom(v,c,f);let guv=[];for(let i=0;i<v.length;i+=3)guv.push(v[i]/1.8,v[i+2]/1.8);groundGeo.setAttribute('uv',new T.Float32BufferAttribute(guv,2));
 function grainTexture(base,light,dark,count=22000){const cv=document.createElement('canvas');cv.width=cv.height=256;const ctx=cv.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);for(let i=0;i<count;i++){ctx.globalAlpha=range(.025,.22);ctx.fillStyle=rnd()<.5?light:dark;ctx.fillRect(rnd()*256,rnd()*256,range(.4,2.6),range(.5,3.8))}ctx.globalAlpha=1;let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
 const meadowTexture=grainTexture('#f4f4e9','#fff','#777b60');
 const ground=mesh(groundGeo,mat(0xffffff,{vertexColors:true,side:T.DoubleSide,map:meadowTexture}));ground.name='Terrain | meadow cap';
 // Rugged layered escarpment; taper toward a broad irregular bottom, not a perfect cylinder.
 const sv=[],sc=[],sf=[],rings=8;const levels=[0,-.28,-1.0,-2.05,-3.35,-4.8,-6.15,-7.0],scales=[1,1.005,.98,.965,.88,.77,.59,.40];
 const rockA=rgb('#777365'),rockB=rgb('#aaa18c'),rockC=rgb('#504e48'),soil=rgb('#665c42');
 for(let j=0;j<rings;j++)for(let i=0;i<N;i++){let a=tau*i/N,b=boundary(a),joint=.033*Math.sin(a*17+1.7*j)+.021*Math.cos(a*31-j*.6),fac=.018*(i%3-1);let r=scales[j]*b+(j?joint+fac:0);let x=rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a),y=levels[j]+(j===0?height(x,z):(.17*Math.sin(a*8+j*.55)+.13*Math.cos(a*19-j*.9)));sv.push(x,y,z);let tone=.46+.27*Math.sin(a*12+.2*j)+range(-.17,.17),col=j===0?soil.clone():mix(rockA,rockB,T.MathUtils.clamp(tone,0,1));if(j===1)col.lerp(soil,.55);if(j===3||j===5)col.lerp(rockC,.22);if(j===7)col.lerp(rockC,.35);sc.push(col.r,col.g,col.b)}
 for(let j=0;j<rings-1;j++)for(let i=0;i<N;i++){let a=j*N+i,b=j*N+(i+1)%N,d=(j+1)*N+i,e=(j+1)*N+(i+1)%N;sf.push(a,b,d,b,e,d)}
 let bottom=sv.length/3;sv.push(0,-7.4,cz);sc.push(rockC.r,rockC.g,rockC.b);for(let i=0;i<N;i++)sf.push(bottom,(rings-1)*N+i,(rings-1)*N+(i+1)%N);
 const cliffGeo=geom(sv,sc,sf).toNonIndexed();cliffGeo.computeVertexNormals();let cuv=[],pp=cliffGeo.attributes.position;for(let i=0;i<pp.count;i++)cuv.push((pp.getX(i)+pp.getZ(i)*.6)/1.9,pp.getY(i)/1.25);cliffGeo.setAttribute('uv',new T.Float32BufferAttribute(cuv,2));const mineralTexture=grainTexture('#ededdf','#fff','#68655e',17000);const cliff=mesh(cliffGeo,mat(0xffffff,{vertexColors:true,side:T.DoubleSide,flatShading:true,map:mineralTexture}));cliff.name='Terrain | stratified cliff';
 // Reusable geometry for rough rocky outcrops and scattered stone.
 const rockG=new T.IcosahedronGeometry(1,1);let rp=rockG.attributes.position;for(let i=0;i<rp.count;i++){let x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i);let t=1+.15*Math.sin(x*12+y*8+z*7)+.07*Math.cos(z*14-x*6);rp.setXYZ(i,x*t,y*t,z*t)}rockG.computeVertexNormals();
 const dummy=new T.Object3D();function inst(g,m,arr,name,cast=true){const o=new T.InstancedMesh(g,m,arr.length);arr.forEach((a,i)=>{dummy.position.set(...a.p);dummy.rotation.set(...a.rot);dummy.scale.set(...a.s);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);if(a.c)o.setColorAt(i,a.c)});o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();if(o.instanceColor)o.instanceColor.needsUpdate=true;o.castShadow=cast;o.receiveShadow=true;root.add(o);o.name=name;return o}
 let rocks=[];for(let i=0;i<88;i++){let a=tau*i/88+range(-.055,.055),r=boundary(a)*range(.93,1.0),x=rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);rocks.push({p:[x,height(x,z)-range(.55,1.25),z],s:[range(.42,1.18),range(.43,1.1),range(.35,.92)],rot:[range(-.7,.7),a,range(-.7,.7)],c:mix(rockA,rockB,rnd())})}
 for(let i=0;i<42;i++){let a=tau*i/42+range(-.08,.08),r=boundary(a)*range(.94,.99);rocks.push({p:[rx*r*Math.cos(a),range(-2.1,-.9),cz+rz*r*Math.sin(a)],s:[range(.7,1.8),range(.9,2.1),range(.7,1.35)],rot:[range(-.8,.8),a,range(-.6,.6)],c:mix(rockA,rockC,rnd()*.5)})}
 rocks=rocks.filter(a=>!(a.p[2]>19.8&&Math.abs(a.p[0])<3.2+a.s[0]*.65&&a.p[1]+Math.max(...a.s)*1.16>.39));
 inst(rockG,mat(0xffffff,{flatShading:true}),rocks,'Cliff | rock outcrops');
 // Textured paths: actual surface texture with irregular grout and scattered sand.
 const cv=document.createElement('canvas');cv.width=cv.height=512;let ctx=cv.getContext('2d');ctx.fillStyle='#c7b89e';ctx.fillRect(0,0,512,512);for(let y=0;y<512;y+=64)for(let x=-64;x<512;x+=128){let xx=x+(y/64%2)*64;ctx.fillStyle=['#d2c5ad','#d0c3ab','#d5c8b1','#cfc1a9'][Math.floor(rnd()*4)];ctx.fillRect(xx+1,y+1,125,61)}for(let i=0;i<15000;i++){ctx.globalAlpha=range(.04,.15);ctx.fillStyle=rnd()<.5?'#766b59':'#f7eedb';ctx.fillRect(rnd()*512,rnd()*512,range(.5,2),range(.5,2))}ctx.globalAlpha=1;
 const paving=new T.CanvasTexture(cv);paving.colorSpace=T.SRGBColorSpace;paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(7,7);paving.anisotropy=4;const path=mat(0xffffff,{map:paving});
 function pathBox(x,z,w,d){const o=mesh(new T.BoxGeometry(w,.055,d),path,x,.032,z);o.castShadow=false;return o}
 // Continuous stone ribbons, with gentle curved junctions and independently scaled UVs.
 const stoneEdge=mat('#b2a48b'),pathTex=paving.clone();pathTex.repeat.set(1,1);pathTex.needsUpdate=true;const ribbonMat=mat(0xffffff,{map:pathTex,side:T.DoubleSide});
 const walks=[];
 function ribbon(points,w,name){const curve=new T.CatmullRomCurve3(points.map(([x,z])=>vec(x,0,z)));const ps=[],uv=[],idx=[],steps=64;for(let i=0;i<=steps;i++){let t=i/steps,p=curve.getPoint(t),d=curve.getTangent(t),nx=-d.z,nz=d.x;for(let j of [-1,1]){let x=p.x+nx*w*.5*j,z=p.z+nz*w*.5*j;ps.push(x,Math.max(.052,height(x,z)+.045),z);uv.push((j+1)*w*.5/2.2,t*curve.getLength()/2.2)}if(i<steps){let a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();walks.push({curve,w});return curve}
 ribbon([[0,17.6],[0,14.2],[0,12.0]],2.8,'Path | arrival');
 ribbon([[0,5.4],[0,4.65],[0,4.1]],3.6,'Path | Hat Lab');
 for(let k of [-1,1])ribbon([[k*2.8,8.7],[k*5.5,9.6],[k*8.0,9.65],[k*10,8.6],[k*10,7.82]],2.35,k<0?'Path | Alfa':'Path | Dodo');
 for(let side of [-1,1])ribbon([[side*12.1,10.1],[side*14.6,8.0],[side*14.7,3.0],[side*13.4,-1.6],[side*10.8,-4.8],[side*7.8,-6.3],[side*6.45,-7.05]],1.32,'Path | coastal promenade');
 ribbon([[-6.45,-7.05],[-4.9,-6.65],[-2.6,-6.90],[0,-7.45],[2.6,-6.90],[4.9,-6.65],[6.45,-7.05]],1.55,'Path | rear terrace');
 // All paths are painted on the same terrain mesh: no overlapping surfaces or z-fighting.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=4096;const ax=atlas.getContext('2d'),size=44,originZ=4,scale=atlas.width/size;
 ax.fillStyle='#76934a';ax.fillRect(0,0,4096,4096);
 for(let j=0;j<48;j++)for(let i=0;i<48;i++){let x=i*4096/48,y=j*4096/48,k=.5+.5*Math.sin(i*.41+j*.29)*Math.cos(j*.37-i*.26);ax.fillStyle='rgba(183,196,109,'+(k*.14)+')';ax.fillRect(x,y,86,86)}
 for(let i=0;i<115000;i++){ax.fillStyle=rnd()<.5?'rgba(49,76,27,.17)':'rgba(198,210,129,.16)';ax.fillRect(rnd()*4096,rnd()*4096,range(.7,2.4),range(.7,3.4))}
 const tileCanvas=document.createElement('canvas');tileCanvas.width=tileCanvas.height=256;const tx=tileCanvas.getContext('2d');tx.fillStyle='#a99c86';tx.fillRect(0,0,256,256);
 for(let j=0;j<4;j++)for(let i=-1;i<3;i++){tx.fillStyle=['#d2c5ae','#d9cdb8','#cfc2ab','#d5c8b2'][Math.floor(rnd()*4)];tx.fillRect(i*128+(j%2)*64+1,j*64+1,126,62)}
 for(let i=0;i<6000;i++){tx.fillStyle=rnd()<.5?'rgba(87,73,56,.10)':'rgba(255,255,245,.16)';tx.fillRect(rnd()*256,rnd()*256,1.5,1.5)}
 const pattern=ax.createPattern(tileCanvas,'repeat');pattern.setTransform(new DOMMatrix().scale(.78));
 const px=x=>(x/size+.5)*4096,py=z=>((z-originZ)/size+.5)*4096;
 function paintPath(w,extra,style){ax.strokeStyle=style;ax.lineWidth=(w.w+extra)*scale;ax.lineJoin=ax.lineCap='round';ax.beginPath();for(let i=0;i<=100;i++){let p=w.curve.getPoint(i/100);if(i===0)ax.moveTo(px(p.x),py(p.z));else ax.lineTo(px(p.x),py(p.z))}ax.stroke()}
 function paintPlaza(r,style){ax.fillStyle=style;ax.beginPath();ax.arc(px(0),py(8.6),r*scale,0,tau);ax.fill()}
 for(const w of walks)paintPath(w,.18,'#b7a78b');paintPlaza(4.75,'#b7a78b');
 for(const w of walks)paintPath(w,0,pattern);paintPlaza(4.65,pattern);
 // Small paved bench pockets connect to the branching walks.
 for(const k of [-1,1]){ax.fillStyle=pattern;ax.beginPath();ax.roundRect(px(k*6.3)-1.18*scale,py(12.1)-1.0*scale,2.36*scale,2.1*scale,.45*scale);ax.fill();let link={curve:new T.CatmullRomCurve3([vec(k*6.3,0,11.7),vec(k*6.3,0,10.7),vec(k*6.3,0,9.6)]),w:1.25};paintPath(link,0,pattern);walks.push(link)}
 for(const b of terraceSites){ax.fillStyle='#b7a78b';ax.beginPath();ax.roundRect(px(b.x)-2.25*scale,py(b.z)-1.1*scale,4.5*scale,2.2*scale,.55*scale);ax.fill();ax.fillStyle=pattern;ax.beginPath();ax.roundRect(px(b.x)-2.16*scale,py(b.z)-1.02*scale,4.32*scale,2.04*scale,.50*scale);ax.fill()}
 const atlasTex=new T.CanvasTexture(atlas);atlasTex.colorSpace=T.SRGBColorSpace;atlasTex.flipY=false;atlasTex.anisotropy=8;let uv2=[];for(let i=0;i<v.length;i+=3)uv2.push(v[i]/size+.5,(v[i+2]-originZ)/size+.5);groundGeo.setAttribute('uv',new T.Float32BufferAttribute(uv2,2));ground.material=mat(0xffffff,{map:atlasTex,side:T.DoubleSide});
 // Small landscaped pockets outside the navigation routes.
 const benches=[],benchVisuals={},benchJobs=[];const wood=mat('#936747'),metal=mat('#393e43'),planterMat=mat('#bcb19b');
 function detailBox(x,y,z,w,h,d,m){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z)}
 for(let k of [-1,1]){
  let x=k*6.3,z=12.1,y=height(x,z);const id=k<0?'benchLeft':'benchRight',start=root.children.length;benches.push({id,x,z,seatY:y+.53,approach:[x,z+.88],yaw:0});for(let a of [-.63,.63])detailBox(x+a,y+.24,z,.12,.48,.46,metal);
  for(let j=0;j<3;j++)detailBox(x,y+.49,z-.17+j*.17,1.65,.08,.15,wood);
  for(let j=0;j<2;j++)detailBox(x,y+.77+j*.15,z-.25,1.65,.11,.07,wood);for(let a of [-.63,.63])detailBox(x+a,y+.69,z-.25,.065,.57,.075,metal);
  benchJobs.push(queueBench(root,'Arrival',id,[x,y,z],0,root.children.slice(start),benchVisuals));
  for(let j=0;j<2;j++){let px=k*(11.8+j*1.2),pz=9.9,y0=height(px,pz);mesh(new T.CylinderGeometry(.40,.34,.31,16),planterMat,px,y0+.155,pz);mesh(new T.CylinderGeometry(.36,.36,.035,16),mat('#62513d'),px,y0+.32,pz);for(let l=0;l<5;l++){let a=l*2.4;let o=mesh(new T.IcosahedronGeometry(.20,1),mat(l%2?'#77954a':'#4d733b'),px+.16*Math.cos(a),y0+.47+.06*(l%2),pz+.16*Math.sin(a));o.scale.set(1,.8,1)}}
  for(let z of [11.9,14.6]){let px=k*2.0,y0=height(px,z);mesh(new T.CylinderGeometry(.075,.10,.55,12),metal,px,y0+.275,z);mesh(new T.CylinderGeometry(.09,.09,.07,12),new T.MeshStandardMaterial({color:'#f5e5be',emissive:'#ffe0a0',emissiveIntensity:.35}),px,y0+.52,z)}
 }
 // Organic trees: branched tapered trunks, many irregular leaf clusters, small leaf cards.
 const bark=mat('#827055'),barkDark=mat('#63523c');const branchG=new T.CylinderGeometry(.55,1,1,8,1);const branchData=[];
 const leafColors=['#38582d','#4c7136','#658946','#789a50','#93aa63'].map(rgb);
 const crowns=[],leaves=[];
 function segment(a,b,r){let d=b.clone().sub(a);let q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.clone().normalize());let e=new T.Euler().setFromQuaternion(q);branchData.push({p:a.clone().add(b).multiplyScalar(.5).toArray(),s:[r,d.length(),r],rot:[e.x,e.y,e.z],c:mix(rgb('#594833'),rgb('#9b805b'),rnd())})}
 const treeSites=[[-9.2,-5.8,1.1],[8.6,-6.4,1.25],[-14.9,-1.8,1.05],[14.8,-1.4,1.05],[-15.0,12.0,1.05],[15.0,12.0,.95],[-8.5,16.3,.90],[8.5,16.3,1.1],[-3.8,-8.1,.85],[4.2,-8.5,.91]];
 for(const [x,z,k] of treeSites){let y=height(x,z),h=range(3.4,4.4)*k,r=range(.19,.27)*k,lean=range(-.35,.35),a=vec(x,y,z),b=vec(x+lean,y+h*.45,z+.13),c=vec(x+lean*.5,y+h*.82,z-.1);segment(a,b,r);segment(b,c,r*.62);segment(c,vec(x+lean*.5,y+h,z-.12),r*.28);
 for(let i=0;i<7;i++){let ang=i*2.399+range(-.22,.22),t=range(.37,.69),p=vec(x+lean*t,y+h*t,z),rr=range(.68,1.26)*k,q=vec(x+Math.cos(ang)*rr,y+h*range(.76,.98),z+Math.sin(ang)*rr);segment(p,q,r*range(.20,.39));for(let j=0;j<5;j++){let ang2=ang+j*2.399,off=range(.23,.70)*k;let cx=q.x+Math.cos(ang2)*off,cy=q.y+range(-.15,.5)*k,cz2=q.z+Math.sin(ang2)*off;let sz=range(.40,.68)*k;crowns.push({p:[cx,cy,cz2],s:[sz*range(.85,1.3),sz*range(.55,.95),sz*range(.8,1.25)],rot:[range(-.4,.4),ang2,range(-.4,.4)],c:leafColors[Math.floor(rnd()*leafColors.length)]});for(let l=0;l<23;l++){let az=range(0,tau),u=range(-.7,.9),v=Math.sqrt(1-u*u),d=sz*range(.78,1.12);leaves.push({p:[cx+Math.cos(az)*v*d,cy+u*d,cz2+Math.sin(az)*v*d],s:[range(.085,.18)*k,range(.07,.14)*k,1],rot:[range(-1.5,1.5),az,range(-2,2)],c:leafColors[Math.floor(rnd()*leafColors.length)]})}}}
 }
 const barkTex=grainTexture('#e0d8c6','#fff','#554335',19000);inst(branchG,mat(0xffffff,{map:barkTex}),branchData,'Trees | tapered trunks and branches');
 const crownG=new T.SphereGeometry(1,12,9);let cp=crownG.attributes.position;for(let i=0;i<cp.count;i++){let x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),t=1+.09*Math.sin(x*9+y*7+z*11);cp.setXYZ(i,x*t,y*t,z*t)}crownG.computeVertexNormals();
 inst(crownG,mat(0xffffff,{roughness:1}),crowns,'Trees | varied leaf masses');
 const leafG=new T.BufferGeometry();leafG.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,-.6,-.15,.08,-.48,.55,.05,0,1,0,.48,.55,.05,.6,-.15,.08,0,0,.2],3));leafG.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);leafG.computeVertexNormals();inst(leafG,mat(0xffffff,{side:T.DoubleSide}),leaves,'Trees | leaf silhouettes',false);
 // Real botanical assets: keep the existing ten navigation-aware planting sites.
 const treeReport={status:'loading',models:[],instances:0,triangles:0};
 const treeTypes=['birch','maple','broadleaf'];
 const assignments=[0,1,2,0,2,1,0,2,0,2];
 const oldTrees=root.children.filter(o=>o.name.startsWith('Trees |'));
 Promise.all(treeTypes.map(async(type,ti)=>{
  const gltf=await new GLTFLoader().loadAsync(new URL('./tree-'+type+'-v41.glb',import.meta.url).href);
  gltf.scene.updateMatrixWorld(true);const parts=[];
  gltf.scene.traverse(n=>{if(n.isMesh&&!(type==='birch'&&/leafs\.001/i.test(n.name))){const g=n.geometry.clone().applyMatrix4(n.matrixWorld);parts.push({g,m:n.material})}});
  if(!parts.length)throw Error('Missing tree geometry '+type);
  const bounds=new T.Box3();for(const part of parts){part.g.computeBoundingBox();bounds.union(part.g.boundingBox)}
  const h=bounds.max.y-bounds.min.y,basePoints=[];
  for(const {g} of parts){const v=g.attributes.position;for(let i=0;i<v.count;i++)if(v.getY(i)<bounds.min.y+h*.045)basePoints.push([v.getX(i),v.getZ(i)])}
  const cx=basePoints.length?basePoints.reduce((s,p)=>s+p[0],0)/basePoints.length:bounds.getCenter(new T.Vector3()).x;
  const cz2=basePoints.length?basePoints.reduce((s,p)=>s+p[1],0)/basePoints.length:bounds.getCenter(new T.Vector3()).z;
  const sites=treeSites.map((s,i)=>({s,i})).filter(a=>assignments[a.i]===ti);
  const group=new T.Group();group.name='Botanical | '+type;let tri=0;
  for(const {g,m} of parts){
   g.translate(-cx,-bounds.min.y,-cz2);g.computeBoundingBox();g.computeBoundingSphere();
   const material=m.clone();material.metalness=0;material.roughness=Math.max(.72,material.roughness||0);material.side=T.DoubleSide;
   if(material.transparent||material.alphaTest>0){material.transparent=false;material.alphaTest=Math.max(.42,material.alphaTest);material.depthWrite=true}
   const batch=new T.InstancedMesh(g,material,sites.length);
   sites.forEach(({s:[x,z,k],i},j)=>{const scale=(4.8*k)/h;dummy.position.set(x,height(x,z)-.012,z);dummy.rotation.set(0,i*2.399+ti*.61,0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();batch.setMatrixAt(j,dummy.matrix)});
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();batch.castShadow=true;batch.receiveShadow=true;group.add(batch);
   tri+=sites.length*(g.index?g.index.count:g.attributes.position.count)/3;
  }
  return {group,type,count:sites.length,tri};
 })).then(results=>{for(const r of results){root.add(r.group);treeReport.models.push(r.type);treeReport.instances+=r.count;treeReport.triangles+=r.tri}oldTrees.forEach(o=>o.visible=false);treeReport.status='ready'}).catch(e=>{treeReport.status='fallback';treeReport.error=String(e);console.warn('Botanical trees',e)});
 // Lawn detail with grouped tufts. Avoid walkable areas and building footprints.
 const pathSamples=walks.map(w=>({w:w.w,points:w.curve.getPoints(Math.max(24,Math.ceil(w.curve.getLength()/.18)))}));
 function isLawn(x,z){if(z>=17.25&&Math.abs(x)<3.55)return false;if(terraceSites.some(b=>Math.abs(x-b.x)<2.25&&Math.abs(z-b.z)<1.2))return false;if(Math.abs(Math.abs(x)-6.3)<1.4&&Math.abs(z-12.1)<1.4)return false;for(const w of pathSamples){if(w.points.some(p=>(x-p.x)**2+(z-p.z)**2<(w.w*.5+.10)**2))return false}if(Math.abs(x)<6.2&&z>-4.8&&z<4.95)return false;if(Math.hypot(x,z-8.6)<4.83)return false;if(Math.abs(x)>6.5&&Math.abs(x)<13.5&&z>2.5&&z<8.1)return false;if(Math.abs(x)<2.0&&z>14.5)return false;if(Math.hypot(x,z+5.82)<.9)return false;return true}
 const bladeV=[],bladeF=[];for(let i=0;i<5;i++){let a=i*2.4,h=range(.35,.9),w=.055,k=bladeV.length/3,x=range(-.15,.15),z=range(-.15,.15);bladeV.push(x-w*Math.cos(a),0,z-w*Math.sin(a),x+w*Math.cos(a),0,z+w*Math.sin(a),x+.18*Math.sin(a),h*.62,z+.18*Math.cos(a),x+.35*Math.sin(a),h,z+.35*Math.cos(a));bladeF.push(k,k+1,k+2,k,k+2,k+3)}
 const bladeG=new T.BufferGeometry();bladeG.setAttribute('position',new T.Float32BufferAttribute(bladeV,3));bladeG.setIndex(bladeF);bladeG.computeVertexNormals();
 const tufts=[],shrubs=[],flowers=[];for(let i=0;i<10000&&tufts.length<2600;i++){let x=range(-rx,rx),z=cz+range(-rz,rz),a=Math.atan2((z-cz)/rz,x/rx);if(Math.hypot(x/rx,(z-cz)/rz)>boundary(a)*.94||!isLawn(x,z))continue;let field=.5+.5*Math.sin(x*.67+z*.43)*Math.cos(z*.81-x*.44);if(rnd()>field*.8+.1)continue;let k=range(.16,.42);tufts.push({p:[x,height(x,z)+.018,z],s:[k,k*range(.85,1.5),k],rot:[0,range(0,tau),0],c:mix(rgb('#536e36'),rgb('#a3b76a'),rnd())});if(rnd()<.014){for(let j=0;j<4;j++)shrubs.push({p:[x+range(-.3,.3),height(x,z)+.16,z+range(-.3,.3)],s:[range(.20,.48),range(.18,.32),range(.20,.43)],rot:[0,range(0,tau),0],c:leafColors[Math.floor(rnd()*4)]})}if(rnd()<.045)flowers.push({p:[x,height(x,z)+.16,z],s:[.045,.06,.045],rot:[0,0,0],c:rgb(rnd()<.6?'#e7d9ad':'#d6b269')})}
 const fallbackGrass=inst(bladeG,mat(0xffffff,{side:T.DoubleSide}),tufts,'Meadow | fallback grass tufts',false);
 const grassReport={status:'loading',source:'Grass Generic Small / BlenderKit',assetBaseId:'178a5199-4133-4670-b78d-bbfabec75bd0',instances:0,triangles:0};
 // Select planted pockets only, including clearance for the full footprint of the patch.
 new GLTFLoader().loadAsync(new URL('./grass-generic-web-v39.glb',import.meta.url).href).then(gltf=>{
  gltf.scene.updateMatrixWorld(true);const meshes=[];gltf.scene.traverse(n=>{if(n.isMesh)meshes.push(n)});
  if(meshes.length!==1)throw new Error('Unexpected grass mesh count');
  const src=meshes[0], geo=src.geometry.clone().applyMatrix4(src.matrixWorld);geo.computeBoundingBox();
  const bb=geo.boundingBox,center=bb.getCenter(new T.Vector3()),size=bb.getSize(new T.Vector3());
  geo.translate(-center.x,-bb.min.y,-center.z);geo.computeBoundingBox();geo.computeBoundingSphere();
  // Preserve the original blade mesh; use a landscape-matched blade gradient instead of the dark baked PBR atlas.
  const pos=geo.getAttribute('position'),colors=new Float32Array(pos.count*3),base=new T.Color('#365a29'),tip=new T.Color('#91b568'),color=new T.Color();
  for(let i=0;i<pos.count;i++){const t=T.MathUtils.clamp(pos.getY(i)/Math.max(.01,size.y),0,1),variation=.5+.5*Math.sin(pos.getX(i)*17+pos.getZ(i)*13);color.copy(base).lerp(tip,Math.min(1,t*.85+variation*.15));colors.set([color.r,color.g,color.b],i*3)}
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.96,metalness:0});
  if(material.transparent){material.transparent=false;material.alphaTest=Math.max(.35,material.alphaTest);material.depthWrite=true}
  const selected=[], cell=.66,radius=Math.hypot(size.x,size.z)/2;
  let seed2=31919;const random=()=>{seed2=(Math.imul(1664525,seed2)+1013904223)>>>0;return seed2/4294967296};
  const land=(x,z)=>{const a=Math.atan2((z-cz)/rz,x/rx);return Math.hypot(x/rx,(z-cz)/rz)<boundary(a)*.977&&isLawn(x,z)};
  function clear(x,z,r){for(let a=0;a<8;a++){const angle=a*tau/8;if(!land(x+Math.cos(angle)*r,z+Math.sin(angle)*r))return false}return true}
  let eligible=0;
  for(let gz=-rz;gz<=rz;gz+=cell)for(let gx=-rx;gx<=rx;gx+=cell){
   const x=gx+(random()-.5)*.32,z=cz+gz+(random()-.5)*.32;if(!land(x,z))continue;eligible++;
   if(treeSites.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<.42))continue;
   const field=.5+.5*Math.sin(x*.48+z*.29)*Math.cos(z*.51-x*.23);
   let k=.48+random()*.14+field*.05;if(!clear(x,z,radius*k+.03)){k=.27+random()*.09;if(!clear(x,z,radius*k+.02))continue}
   const shade=.79+random()*.21;const hscale=.88+field*.58+random()*.27;
   selected.push({p:[x,height(x,z)+.003,z],s:[k,k*hscale,k],rot:[0,random()*tau,0],c:new T.Color(shade,shade,shade*.96)});
  }
  grassReport.eligibleGridCells=eligible;grassReport.plantedGridCells=selected.length;
  if(!selected.length)throw new Error('No valid planting positions');
  const plants=inst(geo,material,selected,'Meadow | BlenderKit Grass Generic Small',false);plants.receiveShadow=true;fallbackGrass.visible=false;
  grassReport.status='ready';grassReport.instances=selected.length;grassReport.triangles=selected.length*(geo.index?geo.index.count:geo.attributes.position.count)/3;
 }).catch(error=>{grassReport.status='fallback';grassReport.error=String(error);console.warn('Grass asset retained fallback:',error)});inst(crownG,mat(0xffffff,{flatShading:true}),shrubs,'Meadow | low shrubs');inst(new T.IcosahedronGeometry(1,0),mat(0xffffff),flowers,'Meadow | tiny flowers',false);
 // Real flowering shrub from BlenderKit, retained original petal, leaf and bark textures.
 const roseReport={status:'loading',source:'Rose Bush / BlenderKit',assetBaseId:'fa97cfcb-c209-4a1f-b81c-143b83ead7be',instances:0,triangles:0};
 new GLTFLoader().loadAsync(new URL('./rose-bush-native-fixed-v42.glb',import.meta.url).href).then(gltf=>{
  gltf.scene.updateMatrixWorld(true);const parts=[],bounds=new T.Box3();
  gltf.scene.traverse(n=>{if(n.isMesh){const g=n.geometry.clone().applyMatrix4(n.matrixWorld);g.computeBoundingBox();bounds.union(g.boundingBox);parts.push({g,m:n.material})}});
  if(!parts.length)throw Error('Rose geometry missing');
  const b=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3()),radius=Math.hypot(b.x,b.z)*.5;
  const candidates=[[-8.0,12.0,.48],[8.0,12.1,.45],[-12.3,9.6,.43],[12.3,9.6,.45],[-7.8,-5.3,.51],[7.8,-5.3,.48],[-4.3,-9.8,.50],[4.5,-10.1,.52],[-15.5,5.1,.48],[15.4,4.6,.47],[-10.2,15.4,.46],[10.7,15.6,.49],[-13.1,-3.7,.46],[13.4,-3.4,.47],[-8.9,0,.49],[9.2,0,.48],[-16.2,10.0,.46],[16.0,10.1,.45]];
  function safe(x,z,r){for(let a=0;a<12;a++){let ang=a*tau/12,px=x+Math.cos(ang)*r,pz=z+Math.sin(ang)*r,theta=Math.atan2((pz-cz)/rz,px/rx);if(Math.hypot(px/rx,(pz-cz)/rz)>boundary(theta)*.965||!isLawn(px,pz))return false}return !treeSites.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<r+.5)}
  const sites=[];
  for(const [x,z,k] of candidates){if(sites.length>=10)break;if(safe(x,z,radius*k+.05))sites.push([x,z,k]);}
  if(sites.length<5){for(let z=-10;z<19&&sites.length<8;z+=1.7)for(let x=-17;x<17&&sites.length<8;x+=1.7){let k=.45;if(safe(x,z,radius*k+.05)&&!sites.some(s=>Math.hypot(x-s[0],z-s[1])<3.4))sites.push([x,z,k]);}}
  if(!sites.length)throw Error('No safe rose sites');
  for(const {g,m} of parts){g.translate(-c.x,-bounds.min.y,-c.z);g.computeBoundingBox();g.computeBoundingSphere();const material=m.clone();material.side=T.DoubleSide;material.metalness=0;if(material.transparent||material.alphaTest>0){material.transparent=false;material.alphaTest=Math.max(.35,material.alphaTest);material.depthWrite=true}
   const placements=sites.map(([x,z,k],i)=>({p:[x,height(x,z)-.005,z],s:[k,k*(.94+(i%3)*.09),k],rot:[0,i*2.399,0]}));
   const batch=inst(g,material,placements,'Botanical | original rose bush',false);batch.receiveShadow=true;roseReport.triangles+=sites.length*(g.index?g.index.count:g.attributes.position.count)/3;
  }
  root.children.filter(o=>o.name==='Meadow | low shrubs'||o.name==='Meadow | tiny flowers').forEach(o=>o.visible=false);
  roseReport.status='ready';roseReport.instances=sites.length;roseReport.sites=sites;
 }).catch(e=>{roseReport.status='fallback';roseReport.error=String(e);console.warn('Rose asset',e)});
 // Ocean water with waves and foam — original BlenderKit PBR maps, adapted for real-time animation.
 const seaReport={source:'Ocean water with waves and foam / BlenderKit',assetBaseId:'d144e644-3e5d-48c0-a336-0da27d14c9df',status:'loading',loaded:0,total:7};
 const makeDefault=(r,g,b)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1,T.RGBAFormat);t.needsUpdate=true;return t};
 const seaUniforms={uTime:{value:0},deep:{value:rgb('#105a83')},shallow:{value:rgb('#43bcb1')},foam:{value:rgb('#f1f9f3')},uMapsReady:{value:0}};
 const maps={uDiffuse:['diffuse',[28,101,127]],uNormal:['normal',[128,128,255]],uBump:['bump',[128,128,128]],uHeight:['height',[128,128,128]],uHeightBig:['height-big',[128,128,128]],uRough:['rough',[100,100,100]],uSpecular:['specular',[128,128,128]]};
 const texLoader=new T.TextureLoader();
 for(const [uniform,[file,pixel]] of Object.entries(maps)){
  seaUniforms[uniform]={value:makeDefault(...pixel)};
  texLoader.loadAsync(new URL('./sea-v40-'+file+'.jpg',import.meta.url).href).then(t=>{
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(uniform==='uDiffuse')t.colorSpace=T.SRGBColorSpace;
   seaUniforms[uniform].value=t;seaReport.loaded++;if(seaReport.loaded===seaReport.total){seaReport.status='ready';seaUniforms.uMapsReady.value=1}
  }).catch(e=>{seaReport.status='fallback';seaReport.error=String(e);console.warn('Ocean texture',file,e)});
 }
 const seaMat=new T.ShaderMaterial({uniforms:seaUniforms,side:T.DoubleSide,vertexShader:`
 varying vec3 vWorld;uniform float uTime;uniform sampler2D uHeightBig;uniform float uMapsReady;
 void main(){vec4 p=modelMatrix*vec4(position,1.);
 float h=texture2D(uHeightBig,p.xz*.075+vec2(uTime*.012,-uTime*.007)).r-.5;
 p.y+=.18*sin(p.x*.48+p.z*.25-uTime*.75)+.09*sin(-p.x*.22+p.z*.76-uTime*.98)+h*.25*uMapsReady;
 vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`
 varying vec3 vWorld;uniform float uTime;uniform vec3 deep,shallow,foam;uniform float uMapsReady;
 uniform sampler2D uDiffuse,uNormal,uBump,uHeight,uHeightBig,uRough,uSpecular;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 float swell(vec2 p){return .18*sin(dot(p,vec2(.48,.25))-uTime*.75)+.09*sin(dot(p,vec2(-.22,.76))-uTime*.98)+.04*sin(dot(p,vec2(1.2,-.93))-uTime*1.4);}
 void main(){
 vec2 p=vWorld.xz;
 vec2 e=vec2(p.x/17.3,(p.y-4.)/15.8);float a=atan(e.y,e.x);float edge=1.+.035*sin(a*3.+.8)+.025*cos(a*5.-1.1)+.015*sin(a*9.+2.)+.022*sin(a*17.+1.2);float d=(length(e)-edge)*16.5;
 // Two moving scales of the actual source texture hide tiling and produce flowing foam.
 vec2 uv=p*.105+vec2(uTime*.016,-uTime*.009);
 vec2 uv2=mat2(.8,-.6,.6,.8)*p*.061+vec2(-uTime*.009,uTime*.012);
 vec3 albedo=texture2D(uDiffuse,uv).rgb;vec3 albedo2=texture2D(uDiffuse,uv2).rgb;
 vec3 n1=texture2D(uNormal,uv).rgb*2.-1.;vec3 n2=texture2D(uNormal,uv2).rgb*2.-1.;
 float bump=texture2D(uBump,uv*1.7).r;float h1=texture2D(uHeight,uv).r;float h2=texture2D(uHeightBig,uv2).r;
 float rough=texture2D(uRough,uv).r;float spec=texture2D(uSpecular,uv).r;
 float w=swell(p),dx=(swell(p+vec2(.04,0))-w)/.04,dz=(swell(p+vec2(0,.04))-w)/.04;
 vec2 detail=(n1.xy*.68+n2.xy*.32)*.38*uMapsReady;vec3 n=normalize(vec3(-dx+detail.x,1.,-dz-detail.y));
 vec3 v=normalize(cameraPosition-vWorld);float fres=pow(1.-clamp(dot(n,v),0.,1.),3.5);
 float shore=1.-smoothstep(-.5,8.,d);vec3 base=mix(deep,shallow,shore*.75);
 vec3 texColor=mix(albedo,albedo2,.34);float lum=dot(texColor,vec3(.2126,.7152,.0722));float whitewater=smoothstep(.24,.68,lum)*uMapsReady;
 vec3 c=mix(base,texColor*.92+.08*base,.52*uMapsReady);c=mix(c,shallow,shore*.30);
 c+=vec3(.02,.055,.06)*(h1+h2+bump-1.5)*uMapsReady;
 c=mix(c,vec3(.49,.73,.85),.065+fres*.58);
 vec3 light=normalize(vec3(-.45,.82,.36));float gloss=mix(40.,mix(90.,12.,rough),uMapsReady);float glint=pow(max(0.,dot(reflect(-light,n),v)),gloss);
 c+=glint*vec3(.45,.50,.47)*(.5+spec*.5);
 float wavePhase=d*2.35-uTime*.8+(noise(p*.38)-.5)*1.5;
 float surf=exp(-pow((d-.45-.30*sin(wavePhase))/.27,2.))*.80+exp(-pow((d-1.65-.34*sin(wavePhase+1.4))/.17,2.))*.45;
 surf*=smoothstep(.15,.70,noise(p*.9+vec2(uTime*.035,0.)));
 c=mix(c,foam,clamp(surf+whitewater*.10,0.,.92));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const water=mesh(new T.PlaneGeometry(300,300,180,180),seaMat,0,-3.25,0);water.rotation.x=-Math.PI/2;water.castShadow=false;water.receiveShadow=false;water.name='Sea | original BlenderKit ocean PBR V40';
 const life=addIslandLife(scene,{root,height,benches,benchVisuals,benchJobs});
 return {root,ground,height,benches,benchVisualsReady:Promise.all(benchJobs),treeSites,entrancePaving:tileCanvas,decorBlocks:life.blocks,update(t){seaUniforms.uTime.value=t;life.update(t)},stats:{benchVisuals,trees:treeSites.length,treeAssets:treeReport,branches:branchData.length,crownClusters:crowns.length,leaves:leaves.length,grassTufts:tufts.length,grassAsset:grassReport,roseAsset:roseReport,rocks:rocks.length,shrubs:shrubs.length,flowers:flowers.length,diameter:[rx*2,rz*2],depth:7.4,paths:9,sea:true,seaAsset:seaReport,benches:benches.length,singleTerrain:true,...life.stats}};
}
