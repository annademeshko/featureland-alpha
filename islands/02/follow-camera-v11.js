import * as THREE from 'three';
export const FOLLOW_ZOOM=2.65;
export const WORLD_CAMERA_DISTANCE=55;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function createFollowCamera(camera,controls,center){
 let mode='follow',enter=true,last=null;
 function keepClear(){const offset=camera.position.clone().sub(controls.target),length=offset.length();if(length>.001&&length<WORLD_CAMERA_DISTANCE){camera.position.copy(controls.target).addScaledVector(offset,WORLD_CAMERA_DISTANCE/length);camera.updateMatrixWorld(true)}}
 function select(next){mode=next;enter=next==='follow';last=null;controls.enablePan=next!=='follow';return mode}
 function snap(hero){if(!hero||mode!=='follow')return;const p=hero.root.position.clone().add(V(0,.93,0));controls.target.copy(p);camera.position.copy(p).add(V(3.7,4.4,6.1).setLength(WORLD_CAMERA_DISTANCE));camera.zoom=FOLLOW_ZOOM;camera.lookAt(p);camera.updateProjectionMatrix();controls.update();enter=false;last=p.clone()}
 function update(hero,dt,active){
  if(mode!=='follow'||!hero||!active){if(mode==='follow')enter=true;return}
  const p=hero.root.position.clone().add(V(0,.93,0)),k=1-Math.exp(-4.8*Math.min(.10,Math.max(0,dt)));
  if(enter){const offset=V(3.7,4.4,6.1).setLength(WORLD_CAMERA_DISTANCE);camera.position.lerp(p.clone().add(offset),k);controls.target.lerp(p,k);camera.zoom=THREE.MathUtils.lerp(camera.zoom,FOLLOW_ZOOM,k);camera.updateProjectionMatrix();if(controls.target.distanceTo(p)<.025&&Math.abs(camera.zoom-FOLLOW_ZOOM)<.015){enter=false;last=p.clone()}}
  else{const delta=p.clone().sub(controls.target).multiplyScalar(k);controls.target.add(delta);camera.position.add(delta)}
 }
 return {select,snap,update,keepClear,get mode(){return mode}};
}

