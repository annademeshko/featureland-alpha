// Same per-direction gesture anchor as Campus V030; null revision preserves legacy input.
export function createDirectionAnchor(){
 let anchor=null,signature='',lastRevision=null;
 function reset(){anchor=null;signature='';lastRevision=null}
 function resolve(live,ix,iz,keyboard,revision){
  if(revision==null||Math.hypot(ix,iz)<.02){reset();return live}
  const next=keyboard?'key:'+ix+','+iz:'touch';
  if(!anchor||signature!==next||lastRevision!==revision){anchor=live.clone();signature=next;lastRevision=revision}
  return anchor.clone()
 }
 return {resolve,reset};
}

// Shared mode contract for both bundled Bublik and the standalone Hat renderer.
// The raw Hat module cannot import the bundled account/settings graph.
const validMode=v=>['follow','classic','directional'].includes(v)?v:'follow';
export function createControlPreference(onChange){
 const key='featureland.settings.v1';
 const read=()=>{try{return validMode(JSON.parse(localStorage.getItem(key)||'null')?.controlMode)}catch{return 'follow'}};
 let mode=read();
 const apply=v=>{const next=validMode(v);if(next!==mode){mode=next;onChange?.(mode)}};
 window.addEventListener('featureland:settings',e=>apply(e.detail?.controlMode??read()));
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read())});
 return {get mode(){return mode}};
}
// Keep auto-follow from rotating a held direction; reverse is avatar-relative.
export function createPlayerIntent(){
 let anchor=null,signature='',lastRevision=null;
 const reset=()=>{anchor=null;signature='';lastRevision=null};
 function resolve({mode,live,ix,iz,keyboard,revision,yaw,velocity,run,dt}){
  const v=live.clone(),forward=v.clone().set(Math.sin(yaw),0,Math.cos(yaw));
  // Default desktop: a direction is relative to the visible camera, not previous motion or hero yaw.
  if(mode==='follow'&&keyboard){reset();const f=live.clone(),right=v.clone().set(-f.z,0,f.x);return {vector:f.multiplyScalar(iz).addScaledVector(right,ix),reverse:false,directed:false,turn:0,active:!!(ix||iz)}}
  if(mode==='directional'&&keyboard){
   reset();const turn=ix,angle=yaw-turn*(iz?(run?1.65:2.05):2.5)*dt;
   return {vector:v.set(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(iz),reverse:iz<0,directed:true,yaw:angle,turn,active:!!(ix||iz)};
  }
  if(Math.hypot(ix,iz)<.02){reset();return {vector:v.set(0,0,0),reverse:false,directed:false,turn:0,active:false}}
  const reverse=mode==='follow'&&keyboard&&iz===-1&&ix===0,next=keyboard?'key:'+ix+','+iz:'touch';
  if(mode==='classic'||revision==null){reset();anchor=reverse?forward:live.clone()}
  else if(!anchor||lastRevision!==revision){anchor=reverse?forward:live.clone()}
  else if(signature!==next){
   const last=signature.match(/^key:([+-]?\d+),([+-]?\d+)$/);
   if(reverse)anchor=forward;
   else if(keyboard&&iz===1&&last&&Number(last[2])===1)anchor=velocity?.length()>.05?velocity.clone().normalize():forward;
   else anchor=live.clone();
  }
  signature=next;lastRevision=revision;
  const f=anchor.clone(),right=v.clone().set(-f.z,0,f.x);
  return {vector:f.multiplyScalar(iz).addScaledVector(right,ix),reverse,directed:false,turn:0,active:true};
 }
 return {resolve,reset};
}
