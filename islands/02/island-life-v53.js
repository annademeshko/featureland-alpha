import * as T from 'three';
import {queueBench} from './benches-v53.js';
const tau=2*Math.PI;
export const terraceSites=[{id:'benchLoop',x:-6.45,z:-7.05,yaw:Math.PI,name:'Лавочка Loop'},{id:'benchRibbon',x:6.45,z:-7.05,yaw:Math.PI,name:'Лавочка Ribbon'},{id:'benchHorizon',x:0,z:-8.65,yaw:Math.PI,name:'Лавочка Horizon'}];
export function addIslandLife(scene,environment){
 const root=new T.Group();root.name='V24 | Living island';environment.root.add(root);
 let seed=511;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},range=(a,b)=>a+(b-a)*rnd();
 const mat=(c,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color:c,roughness,metalness});
 const blue=mat('#2348de',.52),ash=mat('#b99972',.82),steel=mat('#566677',.38,.75),chalk=mat('#e3ddcc',.9),coral=mat('#f36b4a',.61),plant=mat('#638849',.94);
 function mesh(g,m,x=0,y=0,z=0,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 function box(w,h,d,x,y,z,m,parent=root){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
 function cylinder(r1,r2,h,x,y,z,m,parent=root,n=28){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z,parent)}
 function tube(points,r,m,parent=root,segments=40){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,9,false),m,0,0,0,parent)}
 const blocks=[];
 for(let i=0;i<terraceSites.length;i++){const site=terraceSites[i],{x,z}=site,y=environment.height(x,z),g=new T.Group();g.name='Design seat | '+site.id;g.position.set(x,y,z);g.rotation.y=site.yaw;root.add(g);
 // The three seats share exact seat height and accessible approach but differ in form and construction.
 if(i===0){
  for(const q of [-.82,.82]){let path=[ [q,.12,.22],[q,.04,-.15],[q,.13,-.40],[q,.53,-.48],[q,.97,-.32],[q,1.02,-.10],[q,.84,.10] ];tube(path,.067,blue,g,28)}
  for(let j=0;j<7;j++)box(1.85,.065,.075,0,.49,-.23+j*.075,ash,g);
  for(let j=0;j<4;j++)box(1.85,.09,.055,0,.70+j*.09,-.32,ash,g);
 }else if(i===1){
  // Folded aluminium side shells and a continuous timber seat.
  for(const q of [-.78,.78]){let shape=new T.Shape();shape.moveTo(-.32,.04);shape.lineTo(.31,.04);shape.lineTo(.27,.13);shape.lineTo(-.05,.43);shape.lineTo(-.31,.50);shape.lineTo(-.40,.45);shape.lineTo(-.21,.35);shape.lineTo(.09,.13);shape.lineTo(-.32,.13);shape.closePath();let o=mesh(new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3,steps:1}),coral,q,.0,0,g);o.rotation.y=Math.PI/2}
  for(let j=0;j<6;j++)box(1.9,.068,.081,0,.49,-.23+j*.084,ash,g);
  for(const q of [-.73,.73])tube([[q,.42,-.18],[q,.66,-.36],[q,.99,-.32]],.032,steel,g,12);
  box(1.85,.28,.065,0,.86,-.32,coral,g);
 }else{
  // Monumental curved timber ribbon with exposed cobalt supports.
  for(const q of [-.70,.70]){box(.22,.43,.46,q,.25,0,blue,g)}
  for(let j=0;j<7;j++){let p=[];for(let k=0;k<=20;k++){let u=k/20;p.push([-1.05+2.1*u,.49+.025*Math.cos(u*tau),-.24+j*.08+.06*Math.cos((u-.5)*Math.PI)])}tube(p,.043,ash,g,24)}
  for(let j=0;j<3;j++){let p=[];for(let k=0;k<=20;k++){let u=k/20;p.push([-1.05+2.1*u,.72+j*.105,-.31+.06*Math.cos((u-.5)*Math.PI)])}tube(p,.043,ash,g,24)}
  for(const q of [-.7,.7])tube([[q,.45,-.19],[q,.69,-.29],[q,.96,-.26]],.032,steel,g,12);
 }
 environment.benchJobs.push(queueBench(g,['Loop','Ribbon','Horizon'][i],site.id,[0,0,0],0,g.children.slice(),environment.benchVisuals));
 environment.benches.push({...site,seatY:y+.53,approach:[x,z-.96]});blocks.push([x-1.12,x+1.12,z-.34,z+.47]);
 // Little asymmetric side tables and low planted bowls, out of the seat approach.
 const side=i===1?1:-1,px=x+side*1.75,pz=z+.12,py=environment.height(px,pz);cylinder(.31,.25,.36,px,py+.18,pz,chalk);cylinder(.40,.40,.06,px,py+.39,pz,i===1?coral:blue);
 blocks.push([px-.43,px+.43,pz-.43,pz+.43]);
 const bx=x-side*1.8,bz=z+.3,by=environment.height(bx,bz);cylinder(.42,.32,.34,bx,by+.17,bz,chalk);cylinder(.37,.37,.024,bx,by+.35,bz,mat('#625140'));
 for(let j=0;j<8;j++){let a=j*2.4,o=mesh(new T.SphereGeometry(.15,7,5),plant,bx+.21*Math.cos(a),by+.46+.09*Math.sin(a*2),bz+.21*Math.sin(a));o.scale.set(1,.64,1.4);o.rotation.y=a}
 blocks.push([bx-.45,bx+.45,bz-.45,bz+.45]);
 }
 // Featureland design object in the rear garden: a faceted star on a circular plinth.
 const sx=0,sz=-5.82,sy=environment.height(sx,sz);
 cylinder(.64,.72,.16,sx,sy+.08,sz,chalk);
 const star=new T.Shape();for(let i=0;i<8;i++){let a=i*Math.PI/4+Math.PI/2,r=i%2?.26:.80,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)star.moveTo(x,y);else star.lineTo(x,y)}star.closePath();
 const sculpture=mesh(new T.ExtrudeGeometry(star,{depth:.14,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045}),blue,sx,sy+1.00,sz);sculpture.rotation.y=Math.PI*.12;
 blocks.push([sx-.75,sx+.75,sz-.75,sz+.75]);
 // Small directional wayfinding objects, not barriers.
 function sign(x,z,caption){let y=environment.height(x,z);cylinder(.036,.055,1.0,x,y+.50,z,steel);const c=document.createElement('canvas');c.width=512;c.height=160;const cx=c.getContext('2d');cx.fillStyle='#2348de';cx.fillRect(0,0,512,160);cx.fillStyle='#fff';cx.font='800 40px system-ui';cx.fillText(caption,24,72);cx.font='500 23px system-ui';cx.fillText('FEATURELAND / 02',24,117);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let o=mesh(new T.BoxGeometry(.83,.26,.035),[blue,blue,blue,blue,new T.MeshBasicMaterial({map:tex}),new T.MeshBasicMaterial({map:tex})],x,y+.91,z);o.rotation.y=Math.PI/2;blocks.push([x-.12,x+.12,z-.12,z+.12])}
 sign(-14.1,8.65,'К МОРЮ →');sign(14.1,8.65,'К МОРЮ ←');
 // Animated stylized sailboats on the water, real tapered hull and curved sails.
 const boats=[],seaY=-3.25,waterWhite=mat('#f4f4e9',.7),hullMat=mat('#193c69',.55),deckMat=mat('#d3ad76',.83);
 function makeBoat(i){const group=new T.Group();group.name='Sea | sailing boat '+(i+1);root.add(group);
 const v=[],idx=[],rows=[[-1.9,.03,.10],[-1.3,.44,.17],[-.25,.62,.20],[.72,.53,.17],[1.58,.30,.12],[1.97,.01,.15]];
 for(let j=0;j<rows.length;j++){const [z,w,h]=rows[j];v.push(-w,h,z,-w*.67,-.25,z,0,-.43,z,w*.67,-.25,z,w,h,z);if(j){for(let k=0;k<4;k++){const a=(j-1)*5+k,b=j*5+k;idx.push(a,b,a+1,a+1,b,b+1)}}}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();let hull=mesh(geo,new T.MeshStandardMaterial({color:i===0?'#214c8a':'#c84f39',side:T.DoubleSide,roughness:.54}),0,0,0,group);
 let shape=new T.Shape();shape.moveTo(0,-1.9);for(let [z,w] of rows)shape.lineTo(w,z);for(let [z,w] of rows.slice().reverse())shape.lineTo(-w,z);shape.closePath();let deck=mesh(new T.ShapeGeometry(shape),deckMat,0,.20,0,group);deck.rotation.x=-Math.PI/2;
 cylinder(.042,.055,3.15,0,1.78,.10,steel,group,12);
 box(.11,.08,1.85,0,.67,-.85,steel,group);
 function sail(main){let v=[],uv=[],ix=[],N=14;for(let y=0;y<=N;y++){let t=y/N,H=main?2.52:2.13,span=(1-t)*(main?1.68:1.08);for(let j=0;j<=N;j++){let u=j/N,z=(main?.06:.15)+(main?-1:1)*u*span,x=(main?.23:.15)*Math.sin(Math.PI*u)*Math.sin(Math.PI*t);v.push(x,.75+t*H,z);uv.push(u,t);if(y<N&&j<N){let a=y*(N+1)+j,b=a+N+1;ix.push(a,b,a+1,a+1,b,b+1)}}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();let c=document.createElement('canvas');c.width=128;c.height=256;let ctx=c.getContext('2d');ctx.fillStyle='#f2eee1';ctx.fillRect(0,0,128,256);ctx.fillStyle=i===0?'#2348de':'#f36b4a';ctx.fillRect(0,182,128,18);ctx.fillStyle='rgba(80,90,95,.13)';ctx.fillRect(0,76,128,1);ctx.fillRect(0,148,128,1);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;mesh(g,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.91}),0,0,0,group)}
 sail(true);sail(false);group.scale.setScalar(i===0?1.0:.72);
 const wake=new T.Group();wake.name='Sea | trailing wake';root.add(wake);
 for(let j=0;j<2;j++){let points=[];for(let k=0;k<=20;k++){let u=k/20;points.push(new T.Vector3((j?-1:1)*(.25+1.45*u),.018,-1.5-5*u))}let g=new T.BufferGeometry().setFromPoints(points);let o=new T.Line(g,new T.LineBasicMaterial({color:'#d8f3ee',transparent:true,opacity:.48}));wake.add(o)}
 boats.push({group,wake,angle:i===0?.9:3.8,r:i===0?28:34,speed:i===0?.021:.014});}
 makeBoat(0);makeBoat(1);
 // Cloud cards have varied silhouette and soft internal shading. Layers at several distances.
 const cloudTex=[];for(let k=0;k<4;k++){const c=document.createElement('canvas');c.width=768;c.height=384;const cx=c.getContext('2d');for(let j=0;j<24;j++){let u=j/23,x=100+u*560+range(-30,30),y=200+range(-49,38)-48*Math.sin(u*Math.PI),r=range(54,110)*(0.7+.3*Math.sin(u*Math.PI));const gr=cx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,252,0.88)');gr.addColorStop(.42,'rgba(249,252,255,0.65)');gr.addColorStop(.7,'rgba(225,239,249,0.32)');gr.addColorStop(1,'rgba(210,232,246,0)');cx.fillStyle=gr;cx.fillRect(x-r,y-r,2*r,2*r)}let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;cloudTex.push(tex)}
 const clouds=[];for(let j=0;j<3;j++){let n=[16,24,22][j];for(let i=0;i<n;i++){let a=(i+range(-.25,.25))*tau/n+j*.37,r=range([27,46,73][j],[38,65,106][j]),y=range([-1.8,6,14][j],[4.0,12.5,24][j]);let o=new T.Sprite(new T.SpriteMaterial({map:cloudTex[(i+j)%4],transparent:true,depthWrite:false,opacity:[.44,.70,.77][j],toneMapped:false,fog:false}));o.position.set(Math.cos(a)*r,y,4+Math.sin(a)*r);let w=range([13,18,22][j],[22,30,39][j]);o.scale.set(w,w*range(.30,.43),1);root.add(o);clouds.push({o,x:o.position.x,y,z:o.position.z,a,layer:j});}}
 function update(t){for(const b of boats){let a=b.angle+t*b.speed,x=Math.cos(a)*b.r,z=4+Math.sin(a)*b.r;let heading=Math.atan2(-Math.sin(a),Math.cos(a));b.group.position.set(x,seaY+.11*Math.sin(t*.75+a),z);b.group.rotation.set(.036*Math.sin(t*.8+a),heading,.046*Math.cos(t*.6+a),'YXZ');b.wake.position.set(x,seaY+.024,z);b.wake.rotation.y=heading;}
 for(const c of clouds){c.o.position.set(c.x+Math.sin(t*.025+c.a)*1.6,c.y+.28*Math.sin(t*.04+c.a),c.z+Math.cos(t*.019+c.a)*1.4)}}
 update(0);return {root,blocks,update,stats:{designerBenches:3,sailboats:boats.length,clouds:clouds.length}};
}
