import * as THREE from 'three';
import {clone} from './vendor/three/examples/jsm/utils/SkeletonUtils.js';
const legacyAvatars=[
 {id:'girl',name:'Purple Cat Hoodie Girl',label:'Девушка',url:'/models/player/purple-cat-hoodie-girl.glb',height:1.70},
 {id:'boy',name:'Urban Sentinel',label:'Парень',url:'/models/player/urban-sentinel.glb',height:1.77}
];
function legacyFindMixamo(root,name){let result;root.traverse(o=>{if(o.isBone&&o.name.replace(/[^a-z0-9]/gi,'').toLowerCase().endsWith('mixamorig'+name.toLowerCase()))result=o});return result}
function legacyPrepareAvatar(gltf,meta){
 const visual=clone(gltf.scene),rig=!!legacyFindMixamo(visual,'Hips');if(!rig)throw Error('Missing Mixamo rig '+meta.id);
 visual.updateMatrixWorld(true);
 // Meshy ships a T-pose. Pose shoulders and elbows into a natural relaxed stance.
 for(const side of ['Left','Right']){
  const sign=side==='Left'?1:-1,arm=legacyFindMixamo(visual,side+'Arm'),fore=legacyFindMixamo(visual,side+'ForeArm'),hand=legacyFindMixamo(visual,side+'Hand');
  function aim(bone,child,dir){
   if(!bone||!child)return;visual.updateMatrixWorld(true);
   const from=child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
   const delta=new THREE.Quaternion().setFromUnitVectors(from,dir.normalize()),w=bone.getWorldQuaternion(new THREE.Quaternion()),parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
   bone.quaternion.copy(parent.invert().multiply(delta).multiply(w));visual.updateMatrixWorld(true);
  }
  aim(arm,fore,new THREE.Vector3(sign*.20,-1,.04));aim(fore,hand,new THREE.Vector3(sign*.055,-1,.14));
 }
 const box=new THREE.Box3().setFromObject(visual,true),d=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());const s=meta.height/d.y;
 visual.scale.setScalar(s);visual.position.set(-c.x*s,-box.min.y*s,-c.z*s);
 visual.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=false}});
 return visual;
}
function legacyAvatarIdle(visual){
 const tracks=[],times=[0,1.7,3.4];
 visual.traverse(o=>{if(!o.isBone)return;const q=o.quaternion.clone(),q1=q.clone();if(o===legacyFindMixamo(visual,'Spine1'))q1.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.012));
 tracks.push(new THREE.QuaternionKeyframeTrack(o.uuid+'.quaternion',times,[...q.toArray(),...q1.toArray(),...q.toArray()]));
 tracks.push(new THREE.VectorKeyframeTrack(o.uuid+'.position',[0,3.4],[...o.position.toArray(),...o.position.toArray()]));
 });return new THREE.AnimationClip('Idle',3.4,tracks);
}
function legacyAvatarClips(visual,gltf){
 const hips=legacyFindMixamo(visual,'Hips'),result=[legacyAvatarIdle(visual)];
 for(const src of gltf.animations){const c=src.clone();
 for(const t of c.tracks){const dot=t.name.lastIndexOf('.'),n=t.name.slice(0,dot),o=visual.getObjectByName(n)||visual.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n));if(!o)continue;t.name=o.uuid+t.name.slice(dot);
 // Authored clips already loop in place. Remove only horizontal offset of the hips relative to idle.
 if(o===hips&&t.name.endsWith('.position')){let x=0,z=0,count=t.values.length/3;for(let i=0;i<t.values.length;i+=3){x+=t.values[i];z+=t.values[i+2]}x=x/count-hips.position.x;z=z/count-hips.position.z;for(let i=0;i<t.values.length;i+=3){t.values[i]-=x;t.values[i+2]-=z}}
 }result.push(c)}
 return result;
}

const kit=window.__hatIntegration?.avatarKit;
export const AVATARS=kit?.AVATARS||legacyAvatars;
export const findMixamo=(...a)=>(kit?.findMixamo||legacyFindMixamo)(...a);
export const prepareAvatar=(...a)=>(kit?.prepareAvatar||legacyPrepareAvatar)(...a);
export const avatarIdle=(...a)=>(kit?.avatarIdle||legacyAvatarIdle)(...a);
export const avatarClips=(...a)=>(kit?.avatarClips||legacyAvatarClips)(...a);
