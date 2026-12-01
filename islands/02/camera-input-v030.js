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
