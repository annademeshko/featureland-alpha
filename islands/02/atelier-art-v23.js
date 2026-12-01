import * as T from 'three';
const cobalt='#2348de',ink='#142348',paper='#f2eee5';
const mat=(c,r=.8,metalness=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness});
function mesh(root,g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;root.add(o);return o}
function box(root,w,h,d,x,y,z,m){return mesh(root,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(root,r,h,x,y,z,m){return mesh(root,new T.CylinderGeometry(r,r,h,48),m,x,y,z)}
function graphic(root,draw,w,h,x,y,z,rot=0){let c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const ctx=c.getContext('2d');draw(ctx,c.width,c.height);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;let o=mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z);o.rotation.y=rot;o.castShadow=false;return o}
function type(ctx,text,x,y,size,color=ink,weight=700){ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui';ctx.fillText(text,x,y)}
export function artDirectAtelier(root){
 const art=new T.Group();art.name='V23 | Exhibition art direction';root.add(art);
 const blue=mat(cobalt,.64), ivory=mat(paper,.82),alu=mat('#a9b1b6',.35,.75),dark=mat(ink,.69),accent=mat('#e93e73',.7);
 let collection=[];root.traverse(o=>{if(o.name.startsWith('Collection display '))collection.push(o)});
 // First six display pieces form three curated pairings, each with one raised hero.
 collection.slice(0,6).forEach((o,i)=>{const p=o.position;let rise=[.095,.00,.00,.15,.12,.00][i];if(rise){cyl(art,.32,rise,p.x,p.y+rise*.5,p.z,i===0?blue:i===3?accent:ivory);o.position.y+=rise}o.rotation.y=[.12,-.28,.38,-.23,.18,-.32][i];});
 // Shelf collection arranged in warm/cool/graphic drops. Keep existing cabinet footprints.
 collection.slice(6).forEach((o,i)=>{o.rotation.y=(i%3-1)*.38;let level=i%4===1?.07:0;if(level){let p=o.position;cyl(art,.245,level,p.x,p.y+level/2,p.z,ivory);o.position.y+=level}});
 // Large editorial masthead: a real world-space graphic, not a web overlay.
 graphic(art,(c,w,h)=>{c.fillStyle=ink;c.fillRect(0,0,w,h);type(c,'HAT LAB',40,h*.69,h*.57,'#f7f5ee',850);type(c,'/ 02',w*.73,h*.60,h*.35,'#99c8ff',800);c.fillStyle='#2348de';c.fillRect(0,h-12,w,12)},4.5,.52,0,3.49,-4.26);
 // Material-library story panels, positioned on the rear cabinet header band.
 for(const [x,k,title,sub,fg,bg] of [[-3.65,'01','THE DROP','COLOUR / SHAPE / CHARACTER',ink,'#f0eee5'],[3.65,'02','MATERIAL LAB','TOUCH / KNIT / MAKE',paper,cobalt]]){
 graphic(art,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);type(c,k,28,54,42,fg,600);type(c,title,28,140,70,fg,850);type(c,sub,30,190,23,fg,650);c.strokeStyle=fg;c.lineWidth=3;c.beginPath();c.moveTo(w-75,22);c.lineTo(w-75,h-20);c.stroke();c.beginPath();c.moveTo(w-100,47);c.lineTo(w-50,47);c.stroke()},2.37,.55,x,2.72,-4.035);
 }
 // Quiet, offset accent signage at the two front ends. Flush to the display faces.
 for(const [x,z,rotation,title,sub] of [[-3.78,2.65,Math.PI/2,'DROP 01','BEANIE CLUB'],[3.78,2.6,-Math.PI/2,'YARN / 16','COLOUR LIBRARY']]){
 graphic(art,(c,w,h)=>{c.fillStyle=paper;c.fillRect(0,0,w,h);c.fillStyle=cobalt;c.fillRect(0,0,22,h);type(c,title,44,h*.47,h*.30,ink,800);type(c,sub,46,h*.78,h*.16,ink,600)},.94,.28,x,.73,z,rotation);
 }
 // Display discs and slim card holders, no freestanding props in the walking route.
 for(const [x,z] of [[-4.45,3.11],[-4.45,-.04],[-4.45,-2.11]]){
 let b=box(art,.28,.055,.18,x+.42,1.065,z+.10,alu);let card=graphic(art,(c,w,h)=>{c.fillStyle=paper;c.fillRect(0,0,w,h);type(c,'HAT / 02',32,80,70,ink);type(c,'FEATURELAND EDITION',32,150,32,cobalt)},.28,.16,x+.42,1.16,z+.16,Math.PI/2);card.rotation.z=-.20;
 }
 // A translucent warm line under shelves, plus focused practical lighting in the world.
 const glow=new T.MeshStandardMaterial({color:'#f7e9d2',emissive:'#ffd7a0',emissiveIntensity:1.35,roughness:.5});
 for(const x of [-3.65,3.65])for(const y of [1.59,2.17])box(art,2.34,.022,.035,x,y,-3.56,glow);
 const lamp=new T.Group();lamp.name='Atelier practical lighting';root.add(lamp);
 for(const [x,z,power,col] of [[-2.2,.65,20,0xffe0b4],[-3.65,-3.05,13,0xffecd5],[3.65,-3.05,13,0xdde9ff],[2.5,.25,10,0xffe9c9]]){
 const l=new T.SpotLight(col,power,6,Math.PI/4,.75,2);l.position.set(x,3.35,z);l.target.position.set(x,1.05,z-.35);lamp.add(l,l.target);
 }
 return {collection:collection.length,graphics:art.children.filter(o=>o.material?.map).length,lights:4};
}
