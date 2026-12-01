import * as THREE from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const key=(x,y)=>x+','+y;
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export function findNode(model,name){let found;const n=norm(name);model.traverse(o=>{if(!found&&norm(o.name)===n)found=o});return found}
function capsuleDistance(p,c,dir,half=.29){
 const dx=p.x-c.x,dz=p.z-c.z,t=clamp(dx*dir.x+dz*dir.z,-half,half);
 return Math.hypot(dx-dir.x*t,dz-dir.z*t);
}
function chairGap(p,c){if(!c||Math.abs(p.y-.7)>.45)return Infinity;return Math.hypot(Math.max(0,Math.abs(p.x-c.x)-.32),Math.max(0,Math.abs(p.z-c.z)-.30))}
function canAdvance(before,after,dist,r){const a=dist(before),b=dist(after);return b>=r||b>a+.0001}
export class Grid{
 constructor(data){this.step=data.step;this.nodes=new Map(data.nodes.map(([x,y,h,zone,rest,mask])=>[key(x,y),{x,y,h,zone,rest,mask,id:key(x,y)}]));this.all=[...this.nodes.values()];this.start=this.nodes.get(key(...data.start))}
 point(n){return new THREE.Vector3(n.x*this.step,n.h,-n.y*this.step)}
 nearest(x,z,pred=()=>true){let best,dist=Infinity;for(const n of this.all){if(!pred(n))continue;const d=(n.x*this.step-x)**2+(-n.y*this.step-z)**2;if(d<dist){dist=d;best=n}}return best}
 neighbors(n){const out=[];for(let i=0;i<dirs.length;i++){if(n.mask!==undefined&&!(n.mask&(1<<i)))continue;const [dx,dy]=dirs[i],q=this.nodes.get(key(n.x+dx,n.y+dy));if(q&&(!this.blocked||!this.blocked(this.point(q))))out.push(q)}return out}
 line(a,b){
  if(Math.abs(a.h-b.h)>.015)return false;
  const dx=b.x-a.x,dy=b.y-a.y,n=Math.max(Math.abs(dx),Math.abs(dy))*4;
  if(!n)return true;
  let last=a;
  for(let i=1;i<=n;i++){const x=Math.round(a.x+dx*i/n),y=Math.round(a.y+dy*i/n),q=this.nodes.get(key(x,y));
   if(!q||Math.abs(q.h-a.h)>.015||this.blocked?.(this.point(q)))return false;
   if(q!==last){if(!this.neighbors(last).includes(q))return false;last=q}
  }
  return last===b;
 }
 simplify(path){
  const out=[path[0]];let i=0;
  while(i<path.length-1){let j=i+1;
   // Stair risers remain individual, flat portions use furthest unobstructed straight segment.
   if(Math.abs(path[i].h-path[j].h)<.015){
    for(let k=i+2;k<path.length;k++){if(Math.abs(path[k].h-path[i].h)>.015)break;if(this.line(path[i],path[k]))j=k}
   }
   out.push(path[j]);i=j;
  }
  return out;
 }
 segmentSafe(a,b){
  const count=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*8));let prev=null;
  for(let i=0;i<=count;i++){const t=i/count,q=this.nodes.get(key(Math.round(a.x+(b.x-a.x)*t),Math.round(a.y+(b.y-a.y)*t)));
   if(!q||Math.abs(q.h-a.h)>.025||this.blocked?.(this.point(q))||prev&&prev!==q&&!this.neighbors(prev).includes(q))return false;prev=q;
  }return true;
 }
 fromPosition(path,pos){
  if(!path?.length)return path;
  const start={x:pos.x/this.step,y:-pos.z/this.step,h:pos.y,zone:path[0].zone};let j=0;
  for(let i=0;i<path.length;i++){if(Math.abs(path[i].h-start.h)>.025)break;if(this.segmentSafe(start,path[i]))j=i}
  const tail=path.slice(j);if(this.point(start).distanceTo(this.point(tail[0]))<.008)return tail;return [start,...tail];
 }
 smooth(path){
  if(path.length<3)return path;
  const out=[path[0]];
  const valid=(a,b)=>{
   const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*8));let last=null;
   for(let j=0;j<=steps;j++){
    const t=j/steps,q=this.nodes.get(key(Math.round(a.x+(b.x-a.x)*t),Math.round(a.y+(b.y-a.y)*t)));
    if(!q||Math.abs(q.h-a.h)>.015||this.blocked?.(this.point(q))||last&&last!==q&&!this.neighbors(last).includes(q))return false;last=q;
   }return true;
  };
  for(let i=1;i<path.length-1;i++){
   const a=path[i-1],b=path[i],c=path[i+1],u=new THREE.Vector2(b.x-a.x,b.y-a.y),v=new THREE.Vector2(c.x-b.x,c.y-b.y);
   if(Math.abs(a.h-b.h)>.015||Math.abs(c.h-b.h)>.015||u.length()<.01||v.length()<.01||u.clone().normalize().dot(v.clone().normalize())>.999){out.push(b);continue}
   let curve=null;
   for(const radius of [4,3,2,1]){
    const d=Math.min(radius,u.length()*.37,v.length()*.37),A=new THREE.Vector2(b.x,b.y).addScaledVector(u.clone().normalize(),-d),C=new THREE.Vector2(b.x,b.y).addScaledVector(v.clone().normalize(),d);
    const pts=[],count=Math.max(3,Math.ceil(d*1.5));
    for(let j=0;j<=count;j++){const t=j/count,k=1-t;pts.push({x:k*k*A.x+2*k*t*b.x+t*t*C.x,y:k*k*A.y+2*k*t*b.y+t*t*C.y,h:b.h,zone:b.zone})}
    if(valid(out[out.length-1],pts[0])&&pts.every((q,j)=>!j||valid(pts[j-1],q))&&valid(pts[pts.length-1],c)){curve=pts;break}
   }
   if(curve)out.push(...curve);else out.push(b);
  }
  out.push(path[path.length-1]);return out;
 }
 route(start,end,raw=false){if(!start||!end)return null;const heuristic=n=>Math.hypot(n.x-end.x,n.y-end.y),open=[start],inOpen=new Set([start.id]),g=new Map([[start.id,0]]),from=new Map();while(open.length){let i=0;for(let j=1;j<open.length;j++)if(g.get(open[j].id)+heuristic(open[j])<g.get(open[i].id)+heuristic(open[i]))i=j;const n=open.splice(i,1)[0];inOpen.delete(n.id);if(n===end){let p=[n];while(from.has(p[0].id))p.unshift(from.get(p[0].id));this.rawLength=p.length;return raw?p:this.simplify(p)}for(const q of this.neighbors(n)){const v=g.get(n.id)+Math.hypot(q.x-n.x,q.y-n.y)+Math.abs(q.h-n.h)*3;if(v>=(g.get(q.id)??Infinity))continue;g.set(q.id,v);from.set(q.id,n);if(!inOpen.has(q.id)){open.push(q);inOpen.add(q.id)}}}return null}
}
