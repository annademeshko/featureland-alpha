import * as T from 'three';
import {createSoftFollowYaw} from './camera-input-v030.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),damp=(k,dt)=>1-Math.exp(-k*Math.min(.1,dt));
// Adapted from cinematic-camera-v56.js: same optical framing, stable player-relative orbit,
// triangle-aware near-plane clearance, slow obstacle-release and independent smoothing.
export function createCampusCamera(canvas,sweep){
 const camera=new T.PerspectiveCamera(58,1,.055,160),focus=V(),pivot=V(),smooth=V(),heading=V(),desired=V();
 let yaw=Math.PI,initialized=false,drag=null,clearance=4.35,stable=4.35,manualHold=0,orbitRevision=0,centerRequested=false;const keys=new Set();let activeInput=()=>false;
 const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),softFollow=createSoftFollowYaw();
 function resize(w,h){camera.aspect=w/Math.max(1,h);camera.fov=camera.aspect<.8?62:58;camera.updateProjectionMatrix()}
 function reset(){softFollow.reset();initialized=false;drag=null;manualHold=0;keys.clear();centerRequested=false;orbitRevision++}
 function update(hero,dt,location,obstacles,active=true){if(!hero||!active)return;const p=hero.root.position,fresh=!initialized,stableDesktop=hero.controlMode==='follow';if(fresh){yaw=hero.root.rotation.y;smooth.copy(p);initialized=true}else{smooth.x=T.MathUtils.lerp(smooth.x,p.x,damp(11,dt));smooth.z=T.MathUtils.lerp(smooth.z,p.z,damp(11,dt));smooth.y=T.MathUtils.lerp(smooth.y,p.y,damp(5.0,dt))}
 if(!fresh){manualHold=Math.max(0,manualHold-dt);if(activeInput()&&!document.querySelector('dialog[open]')){const side=+(keys.has('KeyL'))-+(keys.has('KeyJ'));if(side){yaw-=side*1.65*Math.min(.10,dt);manualHold=.75;orbitRevision++}if(centerRequested){centerRequested=false;yaw=hero.root.rotation.y;manualHold=.35;orbitRevision++}}else{keys.clear();centerRequested=false}if(hero.controlMode==='directional'&&!drag&&manualHold===0){const error=angle(hero.root.rotation.y,yaw);yaw+=T.MathUtils.clamp(error*damp(3.2,dt),-1.65*dt,1.65*dt)}}
 if(stableDesktop&&!fresh){const moving=(hero.manualSteering||!!hero.navigationTarget)&&(hero.state?.speed??0)>.16;yaw=softFollow.step(yaw,hero.root.rotation.y,moving,dt,!!drag||manualHold>0||!activeInput())}else softFollow.reset();
 heading.set(Math.sin(yaw),0,Math.cos(yaw));const mobile=camera.aspect<.8,indoor=location==='interior',dist=indoor?(mobile?3.05:2.75):(mobile?4.7:stableDesktop?5.15:4.35),height=indoor?1.72:(mobile?2.35:stableDesktop?2.8:2.10);
 pivot.copy(smooth).add(V(0,1.22,0));desired.copy(smooth).addScaledVector(heading,-dist).add(V(0,height,0));
 // If the wall is immediately behind the player, prefer a clear shoulder angle.
 let allowed=sweep(pivot,desired);if(indoor&&!stableDesktop&&allowed<1.55){const initial=allowed,side=V(-heading.z,0,heading.x);for(const sign of [-1,1]){const candidate=smooth.clone().addScaledVector(heading,-dist*.48).addScaledVector(side,sign*dist*.82).add(V(0,height,0)),safe=sweep(pivot,candidate);if(safe>allowed+.18&&safe>initial+.25){allowed=safe;desired.copy(candidate)}}}
 const offset=desired.clone().sub(pivot),len=offset.length();clearance=allowed;
 if(fresh)stable=allowed;else if(allowed<stable)stable=allowed;else stable=T.MathUtils.lerp(stable,allowed,damp(2.6,dt));
 desired.copy(pivot).addScaledVector(offset,Math.min(stable,len)/len);
 const ahead=indoor?.28:T.MathUtils.lerp(.30,1.55,T.MathUtils.smoothstep(stable,1.55,2.85)),target=smooth.clone().addScaledVector(heading,ahead).add(V(0,indoor?.95:1.30,0));
 if(fresh||stableDesktop){camera.position.copy(desired);focus.copy(target)}else{camera.position.lerp(desired,damp(7.0,dt));focus.lerp(target,damp(6.0,dt));const v=camera.position.clone().sub(pivot),l=v.length();if(l>.01){const safe=sweep(pivot,camera.position);if(safe<l)camera.position.copy(pivot).addScaledVector(v,safe/l)}}
 camera.lookAt(focus);camera.updateMatrixWorld(true)}
 function bind(isActive){activeInput=isActive;const can=()=>isActive()&&!document.querySelector('dialog[open], #panel:not([hidden])');window.addEventListener('keydown',e=>{if(!can()||e.target?.matches?.('input,textarea,select,[contenteditable=true]')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Home'){e.preventDefault();if(!e.repeat)centerRequested=true}else if(['KeyJ','KeyL'].includes(e.code)){e.preventDefault();keys.add(e.code)}});window.addEventListener('keyup',e=>keys.delete(e.code));const clear=()=>{keys.clear();drag=null;centerRequested=false};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});canvas.addEventListener('pointerdown',e=>{if(!isActive()||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||!isActive())return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true;yaw-=dx*.007;manualHold=1.35;orbitRevision++;drag.x=e.clientX;drag.y=e.clientY});const end=e=>{if(drag?.id===e.pointerId){if(drag.moved)manualHold=1.35;drag=null}};for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end)}
 return {camera,resize,reset,update,bind,get clearance(){return clearance},get yaw(){return yaw},get orbitRevision(){return orbitRevision},get manualOrbit(){return !!drag||manualHold>0}};
}
// Personal islands use existing collision boxes (nav z is negated), rather than Campus mesh BVH.
// Same five-offset near-plane sweep, same camera constants and delayed release.
export function createHeadingCamera(canvas){
 let obstacles=[];const ray=new T.Ray(),box=new T.Box3(),hit=V();
 function sweep(from,to){
  const dir=to.clone().sub(from),len=dir.length();if(len<.01)return len;dir.divideScalar(len);
  const right=V(-dir.z,0,dir.x).normalize(),vertical=right.clone().cross(dir).normalize();let limit=len;
  for(const [x,y] of [[0,0],[.16,0],[-.16,0],[0,.16],[0,-.16]]){
   const o=from.clone().addScaledVector(right,x).addScaledVector(vertical,y);ray.set(o,dir);
   for(const b of obstacles){if(!b||b.length<6||!b.every(Number.isFinite))continue;
    box.min.set(b[0],b[4],-b[3]);box.max.set(b[1],b[5],-b[2]);if(box.containsPoint(o))continue;
    const h=ray.intersectBox(box,hit);if(h){const distance=h.distanceTo(o);if(distance<=len)limit=Math.min(limit,Math.max(.24,distance-.22));}
   }
  }return limit;
 }
 const c=createCampusCamera(canvas,sweep);
 return {camera:c.camera,resize:c.resize,reset:c.reset,bind:c.bind,update(hero,dt,location,boxes,active=true){obstacles=boxes||[];c.update(hero,dt,location,boxes,active)},get yaw(){return c.yaw},get clearance(){return c.clearance},get orbitRevision(){return c.orbitRevision},get manualOrbit(){return c.manualOrbit}};
}
