import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
let bundle;
const models=()=>bundle??=(new GLTFLoader().loadAsync(new URL('./hatlab-benches-v53.glb',import.meta.url).href).then(g=>g.scene));
export function queueBench(parent,key,id,position,yaw,fallback,report){
 report[id]={variant:key,status:'loading'};
 return models().then(scene=>{
  const asset=scene.getObjectByName(key);if(!asset)throw new Error('Missing furniture variant '+key);
  const copy=asset.clone(true);copy.name='V53 natural bench | '+id;copy.position.set(...position);copy.rotation.y=yaw;
  let meshes=0,triangles=0;copy.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  if(!meshes)throw new Error('Empty furniture variant '+key);
  parent.add(copy);for(const o of fallback)o.removeFromParent();
  report[id]={variant:key,status:'ready',meshes,triangles};return report[id];
 }).catch(e=>{report[id]={variant:key,status:'fallback',error:String(e)};console.error('V53 bench asset',id,e);return report[id]});
}
