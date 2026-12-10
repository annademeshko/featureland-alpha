/* Featureland FM — shared, optional, same-origin radio. No game/save mutations. */
(()=>{
'use strict';
const telegram=document.getElementById('hubTelegramLink'),footer=telegram?.closest('footer');if(!footer||document.getElementById('fl-radio-launch'))return;
const base=new URL('./',document.currentScript.src),KEY='featureland.radio.v1',PREF='featureland.radio.volume.v1',SETTINGS='featureland.settings.v1';
const read=(store,key)=>{try{return JSON.parse(store.getItem(key)||'null')}catch{return null}};
const write=(store,key,value)=>{try{store.setItem(key,JSON.stringify(value))}catch{}};
const session=read(sessionStorage,KEY)||{},storedVolume=read(localStorage,PREF),number=(n,f,min,max)=>typeof n==='number'&&Number.isFinite(n)?Math.min(max,Math.max(min,n)):f;
const tracks=[
{id:'hotrock',title:'Hotrock',artist:'Kevin MacLeod',source:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100201',file:'hotrock.m4a'},
{id:'rockapalooza',title:'Rockapalooza!',artist:'Shane Ivers',source:'https://www.silvermansound.com/free-music/rockapalooza',file:'rockapalooza.m4a'},
{id:'hustle',title:'Hustle',artist:'Kevin MacLeod',source:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100793',file:'hustle.m4a'}
];
const icon=(path,fill='none')=>'<svg viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const icons={radio:icon('<rect x="3" y="9" width="18" height="12" rx="3"/><path d="M5 9 18 3M7 13h5m-5 4h5"/><circle cx="17" cy="15" r="2"/>'),close:icon('<path d="m6 6 12 12M18 6 6 18"/>'),prev:icon('<path d="M5 5v14m14-14L8 12l11 7z"/>'),next:icon('<path d="M19 5v14M5 5l11 7-11 7z"/>'),play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg>',volume:icon('<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>')};
const button=document.createElement('button');button.type='button';button.id='fl-radio-launch';button.className='fl-radio-launch';button.innerHTML=icons.radio;button.setAttribute('aria-label','Открыть радио Featureland FM');button.title='Featureland FM';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','fl-radio-panel');footer.append(button);
const panel=document.createElement('section');panel.id='fl-radio-panel';panel.className='fl-radio-panel';panel.setAttribute('aria-label','Featureland FM');panel.hidden=true;
panel.innerHTML='<header class="fl-radio-top"><span class="fl-radio-mark">'+icons.radio+'</span><div class="fl-radio-name">Featureland FM<small>Одна частота. Разные миры.</small></div><button type="button" class="fl-radio-close" aria-label="Закрыть радио">'+icons.close+'</button></header><div class="fl-radio-card"><div class="fl-radio-cover" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="#303036"/><circle cx="30" cy="30" r="22.5" fill="none" stroke="#525259" stroke-width=".8"/><circle cx="30" cy="30" r="19" fill="none" stroke="#525259" stroke-width=".7"/><circle cx="30" cy="30" r="15.5" fill="none" stroke="#525259" stroke-width=".8"/><path d="M11 15a24 24 0 0 1 25-10M45 51a24 24 0 0 1-27-1" fill="none" stroke="#a8a6ac" stroke-width="1.2" opacity=".65"/><circle cx="30" cy="30" r="10" fill="#cdeb45"/><circle cx="30" cy="30" r="2" fill="#303036"/></svg></div><div><div class="fl-radio-kicker"><i></i><span data-status>Радио</span></div><strong class="fl-radio-title" data-title></strong><span class="fl-radio-artist" data-artist></span></div></div><div class="fl-radio-progress"><div class="fl-radio-line" aria-hidden="true"><i></i></div><div class="fl-radio-times"><span data-time>0:00</span><span data-duration>–:–</span></div></div><div class="fl-radio-transport"><button type="button" data-prev aria-label="Предыдущий трек">'+icons.prev+'</button><button type="button" data-play class="fl-radio-play" aria-label="Включить радио">'+icons.play+'</button><button type="button" data-next aria-label="Следующий трек">'+icons.next+'</button></div><label class="fl-radio-volume">'+icons.volume+'<input type="range" min="0" max="100" step="1" aria-label="Громкость радио"><output></output></label><p class="fl-radio-error" role="status" hidden></p><details class="fl-radio-credits"><summary>Музыка и авторы</summary><div data-credits></div></details>';
document.body.append(panel);
const $=s=>panel.querySelector(s),playButton=$('[data-play]'),volume=$('input'),error=$('.fl-radio-error'),audio=new Audio();audio.preload='none';
let index=Math.max(0,tracks.findIndex(t=>t.id===session.id)),position=number(session.position,0,0,36000),wanted=session.playing===true,loaded=false,pending=false,blocked=false,revision=0,lastSaved=0,suspended=false,vinylPlaying=false;
volume.value=number(storedVolume,35,0,100);audio.volume=Number(volume.value)/100;
function save(){const t=tracks[index];const pos=loaded&&audio.readyState>=1&&position===0?audio.currentTime:position;write(sessionStorage,KEY,{id:t.id,position:Number.isFinite(pos)?pos:0,playing:wanted});lastSaved=Date.now()}
function sound(){return read(localStorage,SETTINGS)?.sound!==false}
function loading(){return !!document.querySelector('[data-fl-loading]:not([hidden])')||document.body.dataset.portalTransition==='true'}
function unavailable(){return document.body.dataset.gameMode==='interaction'||document.body.dataset.gameMode==='overlay'||!!document.querySelector('dialog[open]')}
function permitted(){return wanted&&sound()&&!document.hidden&&!loading()&&!suspended&&!vinylPlaying&&document.body.dataset.islandActivity!=='drums'}
function fmt(n){return Number.isFinite(n)?Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0'):'–:–'}
function notice(s=''){error.textContent=s;error.hidden=!s}
function paint(){const t=tracks[index],playing=!audio.paused&&!audio.ended;button.dataset.playing=panel.dataset.playing=String(playing);const radioOwnsMusic=String(permitted()&&(playing||pending));if(document.body.dataset.radioPlaying!==radioOwnsMusic)document.body.dataset.radioPlaying=radioOwnsMusic;$('.fl-radio-card').dataset.track=t.id;$('[data-title]').textContent=t.title;$('[data-artist]').textContent=t.artist;$('[data-status]').textContent=playing?'В эфире':!sound()?'Звук выключен':wanted?'Пауза':'Радио';if(playButton.dataset.playing!==String(playing)){playButton.dataset.playing=String(playing);playButton.innerHTML=playing?icons.pause:icons.play;}playButton.setAttribute('aria-label',playing?'Пауза радио':'Включить радио');$('[data-time]').textContent=fmt(loaded&&audio.readyState>=1?audio.currentTime:position);$('[data-duration]').textContent=fmt(audio.duration);$('.fl-radio-line i').style.width=(Number.isFinite(audio.duration)&&audio.duration>0?Math.min(100,100*audio.currentTime/audio.duration):0)+'%';$('output').textContent=volume.value+'%'}
function ensure(){if(loaded)return;loaded=true;audio.src=new URL(tracks[index].file,base).href}
function pause(){revision++;pending=false;audio.pause();save();paint()}
async function resume(){if(!permitted()||pending||!audio.paused)return;ensure();pending=true;const id=++revision;paint();try{await audio.play();if(id!==revision)return;blocked=false;notice();if(!permitted())pause()}catch(e){if(id===revision){blocked=e?.name==='NotAllowedError';if(!blocked){wanted=false;notice('Не удалось воспроизвести трек.');save()}}}finally{if(id===revision)pending=false;paint()}}
function switchTrack(n){pause();index=(n+tracks.length)%tracks.length;position=0;loaded=false;audio.removeAttribute('src');audio.load();blocked=false;notice();save();paint();if(wanted)resume()}
function align(){const t=telegram.getBoundingClientRect(),c=document.querySelector('#viewport .controls')?.getBoundingClientRect();const room=t.right+9+44<=Math.min(innerWidth-8,c&&Math.abs(c.bottom-t.bottom)<55?c.left-8:innerWidth-8);button.classList.toggle('is-above',!room);if(panel.hidden)return;const r=button.getBoundingClientRect(),w=panel.offsetWidth||336;panel.style.setProperty('--rf-left',Math.max(12,Math.min(innerWidth-w-12,r.right-w))+'px');panel.style.setProperty('--rf-bottom',Math.max(12,innerHeight-r.top+10)+'px')}
function toggle(open,focus=false){if(open&&(loading()||unavailable()||button.hidden))return;if(panel.hidden===!open)return;panel.hidden=!open;button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Скрыть радио Featureland FM':'Открыть радио Featureland FM');if(open){align();paint()}else if(focus)button.focus({preventScroll:true})}
function sync(){const busy=loading();if(busy||unavailable())toggle(false);if(button.hidden!==busy){button.hidden=busy;if(!busy)align()}if(!permitted()){if(!audio.paused||pending)pause();else paint()}else if(!blocked)resume()}
button.addEventListener('click',()=>toggle(panel.hidden));$('.fl-radio-close').addEventListener('click',()=>toggle(false,true));
playButton.addEventListener('click',()=>{if(!sound()){notice('Включите звук в настройках игры.');return}if(!audio.paused||pending){wanted=false;pause();return}wanted=true;blocked=false;save();resume()});
$('[data-prev]').addEventListener('click',()=>switchTrack(index-1));$('[data-next]').addEventListener('click',()=>switchTrack(index+1));
volume.addEventListener('input',()=>{audio.volume=Number(volume.value)/100;write(localStorage,PREF,Number(volume.value));paint()});
audio.addEventListener('loadedmetadata',()=>{if(position>0&&position<audio.duration){try{audio.currentTime=position}catch{}}position=0;paint()});
audio.addEventListener('ended',()=>{position=0;switchTrack(index+1)});
audio.addEventListener('error',()=>{if(!loaded)return;wanted=false;pending=false;notice('Трек недоступен. Переключите композицию.');save();paint()});
for(const event of ['playing','pause','durationchange','timeupdate','seeked'])audio.addEventListener(event,()=>{paint();if(event==='timeupdate'&&Date.now()-lastSaved>3000)save()});
for(const track of tracks){const line=document.createElement('div');line.className='fl-radio-credit';line.append(document.createTextNode(track.title+' — '+track.artist+' · '));for(const [label,url] of [['Источник',track.source],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']]){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';line.append(a,document.createTextNode(' '))}line.append(document.createTextNode('· AAC-кодирование'));$('[data-credits]').append(line)}
// The world owns movement key releases, even after focus moves to radio controls.
// Keep native button activation and slider editing local, not WASD or game shortcuts.
for(const root of [panel,button]){
 for(const event of ['pointerdown','click','dblclick','wheel'])root.addEventListener(event,e=>e.stopPropagation());
 root.addEventListener('keydown',e=>{
  const target=e.target;
  const activation=(e.key===' '||e.key==='Enter')&&target.closest?.('button,summary,a');
  const adjustment=target===volume&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key);
  if(activation||adjustment)e.stopPropagation();
 });
}
for(const event of ['pointerup','pointercancel'])volume.addEventListener(event,()=>{if(document.activeElement===volume)volume.blur()});
document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&!button.contains(e.target)){toggle(false);if(e.isTrusted&&wanted&&blocked){blocked=false;resume()}}},{capture:true,passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();toggle(false,true);return}if(e.isTrusted&&wanted&&blocked&&!panel.contains(e.target)){blocked=false;resume()}},true);
window.addEventListener('bublik-vinyl-playback',e=>{vinylPlaying=!!e.detail;sync()});window.addEventListener('featureland:settings',()=>{notice();sync()});window.addEventListener('storage',e=>{if(e.key===SETTINGS||e.key===null)sync()});
document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{suspended=true;pause()});window.addEventListener('pageshow',()=>{suspended=false;sync()});window.addEventListener('resize',align);
const ro=new ResizeObserver(align);ro.observe(footer);ro.observe(telegram);
const mo=new MutationObserver(records=>{if(records.some(r=>r.target.getAttribute(r.attributeName)!==r.oldValue))sync()});mo.observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-game-mode','data-portal-transition','data-island-activity']});for(const el of document.querySelectorAll('[data-fl-loading],dialog'))mo.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['hidden','open']});
paint();sync();
})();
