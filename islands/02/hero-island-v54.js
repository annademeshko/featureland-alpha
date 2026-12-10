import * as THREE from 'three';
import {createPlayerIntent,createControlPreference} from './camera-input-v030.js';
import {mountTouchMovement} from './touch-movement-v11.js';
import {Grid,findNode} from './navigation-bublik-v11.js';
import {prepareAvatar,avatarClips,findMixamo} from './avatar-adapter-v08.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
export function createHero({scene,gltf,avatar,nav,camera,getCamera=()=>camera,getHeadingRevision=()=>null,canvas,obstacles=[],agents=()=>[],floorHeight=null}){
 let grid=new Grid(nav);const root=new THREE.Group();root.name='Featureland player';scene.add(root);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const shadowCtx=shadowCanvas.getContext('2d'),shadowGradient=shadowCtx.createRadialGradient(32,32,2,32,32,31);shadowGradient.addColorStop(0,'rgba(40,23,50,.34)');shadowGradient.addColorStop(.45,'rgba(40,23,50,.22)');shadowGradient.addColorStop(1,'rgba(40,23,50,0)');shadowCtx.fillStyle=shadowGradient;shadowCtx.fillRect(0,0,64,64);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(.82,.58),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));shadow.name='Player contact shadow';shadow.rotation.x=-Math.PI/2;shadow.position.y=.018;shadow.renderOrder=1;root.add(shadow);
 const sticks=['Left','Right'].map(side=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.012,.017,.36,10),new THREE.MeshStandardMaterial({color:'#dcb88b',roughness:.65}));mesh.name=side+' drumstick';mesh.visible=false;root.add(mesh);return {side,mesh}});let restPose=[],visual,mixer,actions={},current=null,mode='Idle',bones=[],hand=null,authored=[],avatarId=null;
 function play(n){const a=actions[n];if(!a||a===current)return;a.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();current?.crossFadeTo(a,.16,false);current=a;mode=n}
 const spawn=grid.start||grid.nearest(0,13.4);root.position.copy(grid.point(spawn));root.rotation.y=Math.PI;
 function setAvatar(g,meta){
  if(visual){mixer.stopAllAction();mixer.uncacheRoot(visual);root.remove(visual)}
  visual=prepareAvatar(g,meta);root.add(visual);mixer=new THREE.AnimationMixer(visual);actions={};current=null;
  for(const clip of avatarClips(visual,g))actions[clip.name]=mixer.clipAction(clip);if(!actions.Walking||!actions.Running)throw Error('Missing canonical locomotion clips');
  bones=['RightArm','RightForeArm'].map(n=>findMixamo(visual,n));hand=findMixamo(visual,'RightHand');authored=bones.map(o=>o?.quaternion.clone());avatarId=meta.id;
  play('Idle');mixer.update(0);root.updateMatrixWorld(true);restPose=[];visual.traverse(o=>{if(o.isBone)restPose.push({o,q:o.quaternion.clone(),p:o.position.clone()})});
 }
 setAvatar(gltf,avatar);
 const touch=mountTouchMovement(canvas.parentElement);
 const keys=new Set(),allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
 const directionAnchor=createPlayerIntent();let manualSteering=false,backMotion=false;let locked=false,route=[],routeGoal=null,replan=0,target=null,grip=null,gripWeight=0,lastError=null,blocked=0;const state={clips:Object.keys(actions),mode,position:root.position.toArray(),locked:false,handError:null,avatar:avatarId,blocked:0,zone:'main'};
 function clear(){directionAnchor.reset();keys.clear();touch.reset();manualSteering=false;backMotion=false}const preference=createControlPreference(()=>clear());window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});window.addEventListener('keydown',e=>{if(document.body.dataset.portalTransition==='true'||document.body.dataset.worldPaused==='true'||!allowed.has(e.code)||e.target.matches?.('input,textarea,select')||document.querySelector('dialog[open], #panel:not([hidden])'))return;if(!locked){e.preventDefault();keys.add(e.code)}});window.addEventListener('keyup',e=>keys.delete(e.code));
 function solve(goal,weight){if(!hand||bones.some(b=>!b))return;root.updateMatrixWorld(true);const raw=bones.map(b=>b.quaternion.clone());for(let it=0;it<7;it++){for(const bone of [...bones].reverse()){const p=bone.getWorldPosition(V()),a=hand.getWorldPosition(V()).sub(p),b=goal.clone().sub(p);if(a.lengthSq()<1e-7||b.lengthSq()<1e-7)continue;const delta=Q().setFromUnitVectors(a.normalize(),b.normalize()),w=bone.getWorldQuaternion(Q()),parent=bone.parent.getWorldQuaternion(Q());bone.quaternion.copy(parent.invert().multiply(delta).multiply(w));bone.updateWorldMatrix(false,true);}}for(let i=0;i<bones.length;i++)bones[i].quaternion.slerp(raw[i],1-weight);root.updateMatrixWorld(true);lastError=hand.getWorldPosition(V()).distanceTo(goal)}
 const radius=.23;
 function nodeAt(x,z){return grid.nodes.get(Math.round(x/grid.step)+','+Math.round(-z/grid.step))}
 function obstacleGap(p,h){let gap=Infinity;for(const b of obstacles){if(b[5]<=h+.055||b[4]>=h+1.62)continue;const dx=Math.max(b[0]-p.x,0,p.x-b[1]),dz=Math.max(b[2]+p.z,0,-p.z-b[3]);gap=Math.min(gap,Math.hypot(dx,dz))}return gap}
 function agentGap(p){let gap=Infinity;for(const a of agents()){if(!a?.position||Math.abs(a.position.y-p.y)>.65)continue;gap=Math.min(gap,Math.hypot(a.position.x-p.x,a.position.z-p.z)-(a.radius??.30))}return gap}
 function bodySafe(p,n,from,fromNode){const prev=obstacleGap(from,fromNode?.h??from.y),next=obstacleGap(p,n.h),oldAgent=agentGap(from),newAgent=agentGap(p);return (next>=radius-.002||next>prev+.00005)&&(newAgent>=.29||newAgent>oldAgent+.00005)}
 function edge(a,b){if(!a||!b)return false;if(a===b)return true;if(!grid.neighbors(a).includes(b))return false;const dx=b.x-a.x,dy=b.y-a.y;if(dx&&dy&&(!grid.nodes.has((a.x+dx)+','+a.y)||!grid.nodes.has(a.x+','+(a.y+dy))))return false;return true}
 function floorAt(n,x,z){if(floorHeight)return floorHeight(x,z);let y=n.h,weight=0;for(const q of grid.neighbors(n)){if(Math.abs(q.h-n.h)<.03)continue;const dx=q.x-n.x,dy=q.y-n.y;if(dx&&dy)continue;const f=((x/grid.step-n.x)*dx+(-z/grid.step-n.y)*dy);if(f>0&&f>weight){weight=f;y=n.h+(q.h-n.h)*Math.min(.5,f)}}return y}
 function safePosition(position){if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return null;const [x,y,z]=position,n=nodeAt(x,z);if(!n)return null;const h=floorAt(n,x,z);if(!Number.isFinite(h)||Math.abs(h-y)>.28)return null;const p=V(x,h,z);if(obstacleGap(p,h)<radius-.002||agentGap(p)<.29)return null;return p.toArray()}
 function restorePosition(position,yaw){const p=safePosition(position);if(!p||!Number.isFinite(yaw))return false;locked=false;target=null;grip=null;route=[];routeGoal=null;clear();root.position.set(...p);root.rotation.y=yaw;play('Idle');mixer.update(0);state.position=root.position.toArray();state.mode='Idle';state.locked=false;state.route=[];state.zone=nodeAt(p[0],p[2])?.zone||'main';root.updateMatrixWorld(true);return true}
 function attempt(dx,dz){const from=root.position.clone(),a=nodeAt(from.x,from.z),p=from.clone().add(V(dx,0,dz)),b=nodeAt(p.x,p.z);if(!edge(a,b))return false;p.y=floorAt(b,p.x,p.z);if(!bodySafe(p,b,from,a))return false;root.position.x=p.x;root.position.z=p.z;root.position.y=p.y;return true}
 function move(dx,dz,slide){const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));let moved=false;for(let j=0;j<count;j++){const x=dx/count,z=dz/count;if(attempt(x,z)){moved=true;continue}if(slide){const first=Math.abs(x)>Math.abs(z)?[[x,0],[0,z]]:[[0,z],[x,0]];let ok=false;for(const [a,b] of first)if(Math.hypot(a,b)>.00001&&attempt(a,b)){ok=true;moved=true}if(ok)continue}blocked++;break}return moved}
 function walkTo(x,z){if(locked)return false;const a=nodeAt(root.position.x,root.position.z)||grid.nearest(root.position.x,root.position.z),free=n=>{const p=grid.point(n);return agentGap(p)>=.29&&obstacleGap(p,n.h)>=radius-.002};const b=grid.nearest(x,z,n=>Math.hypot(n.x*grid.step-x,-n.y*grid.step-z)<.48&&free(n));const old=grid.blocked;grid.blocked=p=>agentGap(p)<.29||obstacleGap(p,p.y)<radius-.002;const path=grid.route(a,b,false);grid.blocked=old;if(!path)return false;route=path.map(n=>grid.point(n));if(route[0]?.distanceTo(root.position)<.001)route.shift();routeGoal={x,z};replan=0;return true}

 // Plan from the actual navigable position, using the existing collision-aware grid.
 function portalPlan(x,z){
  if(locked)return null;const a=nodeAt(root.position.x,root.position.z),safe=n=>{const p=grid.point(n);return agentGap(p)>=.29&&obstacleGap(p,n.h)>=radius-.002};
  const b=grid.nearest(x,z,n=>Math.hypot(n.x*grid.step-x,-n.y*grid.step-z)<.22&&safe(n));
  const old=grid.blocked;grid.blocked=p=>agentGap(p)<.29||obstacleGap(p,p.y)<radius-.002;
  let plan;try{const nodes=grid.route(a,b,false);plan=nodes?grid.fromPosition(nodes,root.position).map(n=>{const p=grid.point(n);return [p.x,p.z]}):null}finally{grid.blocked=old}
  if(!plan)return null;plan.push([x,z]);return plan.filter((p,i)=>!i||Math.hypot(p[0]-plan[i-1][0],p[1]-plan[i-1][1])>.008);
 }
 function portalMove(x,z,dt,finalYaw){
  dt=Math.max(0,Math.min(.065,dt));const p=root.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),arrived=d<.012,final=Number.isFinite(finalYaw),desired=arrived&&final?finalYaw:Math.atan2(dx,dz);
  if(arrived&&!final)return {reached:true,moved:0,turning:false,error:0,position:p.toArray(),yaw:root.rotation.y};
  let error=Math.atan2(Math.sin(desired-root.rotation.y),Math.cos(desired-root.rotation.y));
  root.rotation.y+=THREE.MathUtils.clamp(error*(1-Math.exp(-14*dt)),-6*dt,6*dt);
  error=Math.atan2(Math.sin(desired-root.rotation.y),Math.cos(desired-root.rotation.y));const turning=Math.abs(error)>(arrived&&final?.035:.10);
  const before=p.clone();if(!turning&&!arrived){const step=Math.min(d,1.65*dt);move(dx/d*step,dz/d*step,false)}
  const moved=Math.hypot(p.x-before.x,p.z-before.z);play(moved>.0001?'Walking':'Idle');mixer.update(dt);
  state.position=p.toArray();state.mode=mode;root.updateMatrixWorld(true);
  return {reached:Math.hypot(x-p.x,z-p.z)<.012&&(!final||Math.abs(Math.atan2(Math.sin(finalYaw-root.rotation.y),Math.cos(finalYaw-root.rotation.y)))<=.035),moved,turning,error,position:p.toArray(),yaw:root.rotation.y};
 }
 function face(p,dt){const a=Math.atan2(p.x-root.position.x,p.z-root.position.z),d=Math.atan2(Math.sin(a-root.rotation.y),Math.cos(a-root.rotation.y));root.rotation.y+=d*(1-Math.exp(-16*dt));}
 function update(dt){if(document.querySelector('dialog[open]')){clear();route=[];routeGoal=null;play('Idle');mixer.update(Math.min(.06,Math.max(0,dt)));return}dt=Math.min(.12,Math.max(0,dt));let moving=false,run=false;for(let i=0;i<bones.length;i++)if(bones[i]&&authored[i])bones[i].quaternion.copy(authored[i]);
 if(!locked){let dx=0,dz=0,up=keys.has('KeyW')||keys.has('ArrowUp'),down=keys.has('KeyS')||keys.has('ArrowDown'),left=keys.has('KeyA')||keys.has('ArrowLeft'),right=keys.has('KeyD')||keys.has('ArrowRight');const live=getCamera().getWorldDirection(V());live.y=0;live.normalize();const stick=touch.vector,keyboard=(up||down||left||right),ix=keyboard?+right-+left:stick.x,iz=keyboard?+up-+down:stick.y;run=keys.has('ShiftLeft')||keys.has('ShiftRight')||(!keyboard&&Math.hypot(ix,iz)>.94);
 const intent=directionAnchor.resolve({mode:preference.mode,live,ix,iz,keyboard,revision:getHeadingRevision(),yaw:root.rotation.y,run,dt}),v=intent.vector;
 manualSteering=intent.active;backMotion=manualSteering&&intent.reverse;if(manualSteering){route=[];routeGoal=null;if(intent.directed)root.rotation.y=intent.yaw;const intensity=keyboard?1:Math.min(1,v.length());v.normalize();const speed=(backMotion?1:run?3.15:1.65)*intensity;dx=v.x*speed*dt;dz=v.z*speed*dt;moving=v.lengthSq()>.001&&move(dx,dz,true);if(moving&&!intent.directed)face(root.position.clone().addScaledVector(v,backMotion?-1:1),dt)}
 else if(route.length){const p=route[0],v=p.clone().sub(root.position);v.y=0;const l=v.length();if(l<.035){route.shift();if(!route.length)routeGoal=null}else{face(p,dt);const step=Math.min(l,2.0*dt);moving=move(v.x/l*step,v.z/l*step,false);if(!moving){replan+=dt;if(replan>.65){const goal=routeGoal;route=[];routeGoal=null;if(goal)walkTo(goal.x,goal.z)}}else replan=0}}
 }else{backMotion=false;if(target)face(target,dt)}
 play(moving?(run&&!backMotion?'Running':'Walking'):'Idle');if(current&&mode==='Walking'){if(backMotion&&current.time<.001)current.time=current.getClip().duration-.001;current.setEffectiveTimeScale(backMotion?-.6:1)}mixer.update(dt);for(let i=0;i<bones.length;i++)if(bones[i])authored[i]=bones[i].quaternion.clone();if(grip)solve(grip,gripWeight);else lastError=null;
 state.position=root.position.toArray();state.mode=mode;state.controlMode=preference.mode;state.backMotion=backMotion;state.avatar=avatarId;state.locked=locked;state.handError=lastError;state.blocked=blocked;state.route=route.map(p=>p.toArray());state.zone=nodeAt(root.position.x,root.position.z)?.zone||'off-nav';}
 function seatedStep(position,yaw,seatY,blend,hit=-1,hitAge=1){
 root.position.copy(position);root.rotation.y=yaw;root.updateMatrixWorld(true);
 const k=Math.max(0,Math.min(1,blend));mixer.stopAllAction();current=null;
 for(const r of restPose){r.o.quaternion.copy(r.q);r.o.position.copy(r.p)}root.updateMatrixWorld(true);
 const f=V(Math.sin(yaw),0,Math.cos(yaw)),side=V(Math.cos(yaw),0,-Math.sin(yaw)),hips=findMixamo(visual,'Hips');
 function aim(name,child,dir){const a=findMixamo(visual,name),b=findMixamo(visual,child);if(!a||!b)return;root.updateMatrixWorld(true);const from=b.getWorldPosition(V()).sub(a.getWorldPosition(V())).normalize();const q=new THREE.Quaternion().setFromUnitVectors(from,dir.normalize()),w=a.getWorldQuaternion(Q()),parent=a.parent.getWorldQuaternion(Q());const target=parent.invert().multiply(q).multiply(w);a.quaternion.slerp(target,k);root.updateMatrixWorld(true)}
 if(hips){const wp=hips.getWorldPosition(V()),target=wp.clone();target.y=THREE.MathUtils.lerp(wp.y,seatY+.09,k);hips.position.copy(hips.parent.worldToLocal(target));root.updateMatrixWorld(true)}
 for(const name of ['Left','Right']){const sign=name==='Left'?1:-1;
 aim(name+'UpLeg',name+'Leg',f.clone().addScaledVector(side,sign*.13).add(V(0,-.12,0)));
 aim(name+'Leg',name+'Foot',f.clone().multiplyScalar(.12).add(V(0,-1,0)));
 aim(name+'Foot',name+'ToeBase',f.clone().add(V(0,-.06,0)));
 const strike=hit>=0&&((hit%2===0)===(name==='Right'))?Math.max(0,1-hitAge/.22):0;
 aim(name+'Arm',name+'ForeArm',f.clone().multiplyScalar(hit>=0?.50:.17).addScaledVector(side,sign*.18).add(V(0,-.80+strike*.24,0)));
 aim(name+'ForeArm',name+'Hand',f.clone().multiplyScalar(.80).add(V(0,-.27-strike*.65,0)));
 }
 for(const st of sticks){st.mesh.visible=hit>=0&&k>.65;const hand=findMixamo(visual,st.side+'Hand');if(!st.mesh.visible||!hand)continue;const point=hand.getWorldPosition(V());const strike=((hit%2===0)===(st.side==='Right'))?Math.max(0,1-hitAge/.22):0;const direction=f.clone().add(V(0,.32-strike*.95,0)).normalize();const tip=point.clone().addScaledVector(direction,.11);st.mesh.position.copy(root.worldToLocal(tip));const local=direction.clone().applyQuaternion(root.getWorldQuaternion(Q()).invert());st.mesh.quaternion.setFromUnitVectors(V(0,1,0),local)}state.position=root.position.toArray();state.mode='Seated';state.locked=true;shadow.visible=k<.15;
}
 return {root,state,update,walkTo,safePosition,restorePosition,portalPlan,portalMove,seatedStep,endSeated(){for(const st of sticks)st.mesh.visible=false;for(const r of restPose){r.o.quaternion.copy(r.q);r.o.position.copy(r.p)}current=null;play('Idle');mixer.update(0);shadow.visible=true;state.mode='Idle'},scriptedStep(position,yaw,dt,walking=true){root.position.copy(position);root.rotation.y=yaw;play(walking?'Walking':'Idle');mixer.update(Math.min(.06,Math.max(0,dt)));state.position=root.position.toArray();state.mode=mode;root.updateMatrixWorld(true)},get controlMode(){return preference.mode},get manualSteering(){return manualSteering},get grid(){return grid},relocate({scene:nextScene,nav:nextNav,obstacles:nextObstacles=[],agents:nextAgents=()=>[],position,yaw=Math.PI}){locked=false;target=null;grip=null;route=[];routeGoal=null;clear();play('Idle');grid=new Grid(nextNav);obstacles=nextObstacles;agents=nextAgents;const n=grid.nearest(position[0],position[2],n=>Math.abs(n.h-position[1])<.15)||grid.start||grid.nearest(position[0],position[2]);nextScene.add(root);root.position.copy(grid.point(n));root.rotation.y=yaw;state.position=root.position.toArray();state.route=[];state.zone=n.zone;state.locked=false;root.updateMatrixWorld(true)},halt(){clear();route=[];routeGoal=null;play('Idle')},setAvatar(g,meta){if(locked)return false;route=[];routeGoal=null;clear();setAvatar(g,meta);state.avatar=avatarId;state.clips=Object.keys(actions);return true},lock(p){locked=true;route=[];routeGoal=null;clear();target=p?.clone();},unlock(){locked=false;target=null;grip=null;clear()},grip(p,w=1){grip=p?.clone()||null;gripWeight=w},get hand(){return hand}};
}

