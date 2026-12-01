// A camera-relative analogue movement pad. No simulated keyboard events.
export function mountTouchMovement(viewport){
 const el=document.createElement('div');el.className='fl-touch-move';el.setAttribute('aria-label','Управление персонажем');
 el.innerHTML='<button type="button" class="fl-stick" aria-label="Джойстик: удерживайте и перемещайте палец"><span class="fl-stick-axis" aria-hidden="true"></span><span class="fl-stick-knob" aria-hidden="true"></span></button><span class="fl-stick-label">ДВИЖЕНИЕ</span>';
 viewport.append(el);const pad=el.querySelector('button'),knob=el.querySelector('.fl-stick-knob');
 let pointer=null,x=0,y=0;
 const allowed=()=>document.body.dataset.gameMode==='world'&&!document.querySelector('dialog[open]')&&document.body.dataset.worldPaused!=='true';
 function reset(){const id=pointer;pointer=null;x=y=0;knob.style.transform='translate(-50%,-50%)';el.classList.remove('is-active');if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id)}
 function point(e){const b=pad.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,r=b.width*.35,mag=Math.hypot(dx,dy),n=Math.min(1,mag/r),a=mag?dx/mag:0,c=mag?dy/mag:0;knob.style.transform='translate(calc(-50% + '+(a*n*r)+'px),calc(-50% + '+(c*n*r)+'px))';const v=n<.14?0:(n-.14)/.86;x=a*v;y=-c*v}
 pad.addEventListener('pointerdown',e=>{if(pointer!==null||!allowed()||e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;pad.setPointerCapture(pointer);el.classList.add('is-active');point(e)});
 pad.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;if(!allowed()){reset();return}e.preventDefault();e.stopPropagation();point(e)});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{if(e.pointerId===pointer)reset()});
 window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 new MutationObserver(()=>{if(!allowed())reset()}).observe(document.body,{attributes:true,attributeFilter:['data-game-mode','data-world-paused']});
 return {get vector(){return allowed()?{x,y}:{x:0,y:0}},reset};
}
