// Featureland profile and time runtime, assembled from canonical tested source 2026-12-02.
export const PROFILE_KEY='featureland.profile.v1';
export function normalizeNickname(value){const s=String(value??'').normalize('NFC').trim().replace(/ +/g,' ');return /^[\p{L}\p{N}][\p{L}\p{M}\p{N}_. -]*$/u.test(s)&&Array.from(s).length>=2&&Array.from(s).length<=24?s:null}
export function createPlayerProfile(storage=globalThis.localStorage){
 let data=null,persisted=true;
 try{const p=JSON.parse(storage.getItem(PROFILE_KEY)||'null');if(p&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/i.test(p.id)&&normalizeNickname(p.nickname)&&Number.isFinite(Date.parse(p.createdAt)))data={id:p.id,nickname:normalizeNickname(p.nickname),avatar:['girl','boy'].includes(p.avatar)?p.avatar:null,createdAt:p.createdAt}}catch{persisted=false}
 const listeners=new Set();
 function save(next){data=next;try{storage.setItem(PROFILE_KEY,JSON.stringify(data));persisted=true}catch{persisted=false}for(const f of listeners)f(snapshot());return snapshot()}
 const snapshot=()=>({profile:data?{...data}:null,persisted});
 return {snapshot,hydrateCloud(p){if(!p||typeof p.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(p.id)||normalizeNickname(p.nickname)!==p.nickname||!(p.avatar===null||['girl','boy'].includes(p.avatar))||!Number.isFinite(Date.parse(p.createdAt)))throw Error('Invalid cloud profile');return save({id:p.id,nickname:p.nickname,avatar:p.avatar,createdAt:p.createdAt})},subscribe(f){listeners.add(f);return()=>listeners.delete(f)},setNickname(value){const nickname=normalizeNickname(value);if(!nickname)throw Error('Используй 2–24 символа: буквы, цифры, пробел, точку, дефис или подчёркивание.');return save(data?{...data,nickname}:{id:crypto.randomUUID(),nickname,avatar:null,createdAt:new Date().toISOString()})},setAvatar(avatar){if(!data||!['girl','boy'].includes(avatar))throw Error('Invalid avatar');return save({...data,avatar})}};
}


const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validOwner=id=>typeof id==='string'&&UUID.test(id);
// Isolated candidate: explicitly attach to a verified permanent account after staging QA.
// No write on module import, no auth client creation, no legacy profile/progress migration.

const fields='user_id,nickname,avatar_id,legacy_profile_id,created_at,updated_at,revision';
const unpack=r=>{if(r.error)throw r.error;return r.data};
const avatar=value=>value===null||['girl','boy'].includes(value);
function validateLocal(profile){
 if(!profile||!validOwner(profile.id)||normalizeNickname(profile.nickname)!==profile.nickname||!avatar(profile.avatar))
  throw Error('Invalid local profile');
 return profile;
}
function validateRow(row,owner){
 if(!row||row.user_id!==owner||!validOwner(row.legacy_profile_id)||normalizeNickname(row.nickname)!==row.nickname||!avatar(row.avatar_id)||!Number.isSafeInteger(row.revision)||row.revision<1||!Number.isFinite(Date.parse(row.created_at))||!Number.isFinite(Date.parse(row.updated_at)))
  throw Error('Invalid cloud profile');
 return row;
}
export function createCloudPlayerProfile({client,owner,active=()=>true}){
 if(!validOwner(owner))throw Error('Invalid profile owner');
 owner=owner.toLowerCase();
 async function ensure(){
  if(!active())throw Error('Profile scope revoked');
  const user=unpack(await client.auth.getUser())?.user;
  if(!active()||user?.id?.toLowerCase()!==owner||user.is_anonymous!==false)throw Error('Permanent account not verified');
 }
 async function load(){
  await ensure();
  const data=unpack(await client.from('player_profiles').select(fields).eq('user_id',owner).maybeSingle());
  if(!active())throw Error('Profile scope revoked');
  return data===null?null:validateRow(data,owner);
 }
 async function create(profile){
  validateLocal(profile);await ensure();
  const r=await client.from('player_profiles').insert({user_id:owner,nickname:profile.nickname,avatar_id:profile.avatar,legacy_profile_id:profile.id}).select(fields).single();
  if(!active())throw Error('Profile scope revoked');
  // A concurrent first write wins. Never overwrite another device on conflict.
  if(r.error?.code==='23505')return {status:'conflict',remote:await load()};
  return {status:'synced',remote:validateRow(unpack(r),owner)};
 }
 async function update(profile,base){
  validateLocal(profile);validateRow(base,owner);
  if(profile.id.toLowerCase()!==base.legacy_profile_id.toLowerCase())throw Error('Profile identity mismatch');
  await ensure();
  if(profile.nickname===base.nickname&&profile.avatar===base.avatar_id)return {status:'unchanged',remote:base};
  const data=unpack(await client.from('player_profiles').update({nickname:profile.nickname,avatar_id:profile.avatar}).eq('user_id',owner).eq('revision',base.revision).select(fields).maybeSingle());
  if(!active())throw Error('Profile scope revoked');
  return data===null?{status:'conflict',remote:await load()}:{status:'synced',remote:validateRow(data,owner)};
 }
 function toLocal(row){
  validateRow(row,owner);
  return {id:row.legacy_profile_id,nickname:row.nickname,avatar:row.avatar_id,createdAt:row.created_at};
 }
 return Object.freeze({load,create,update,toLocal});
}

// Per-account cloud profile synchronization. Local gameplay remains usable on cloud failure.
const same=(a,b)=>a===b||!!a&&!!b&&a.id===b.id&&a.nickname===b.nickname&&a.avatar===b.avatar;
const parse=(s,k)=>{try{return JSON.parse(s.getItem(k)||'null')}catch{return null}};
export function createProfileRuntime({client,owner,profile,storage,local,active,browser}){
 const api=createCloudPlayerProfile({client,owner,active:()=>!stopped&&active()});
 const baseKey='featureland.profile-cloud.v1.'+owner+'.base';
 const conflictKey='featureland.profile-cloud.v1.'+owner+'.conflict';
 let state='pending',stopped=false,pending=null,dirty=true,hydrating=false,mayHydrate=true,conflicted=false,interval;
 const listeners=new Set();
 const emit=s=>{state=s;for(const f of listeners){try{f(s)}catch{}}};
 const current=()=>profile.snapshot().profile;
 const isCurrent=p=>same(p,current())&&same(p,parse(storage,PROFILE_KEY));
 function remember(row){try{local.setItem(baseKey,JSON.stringify(row))}catch{}}
 function backup(p){if(!p)return;try{local.setItem(conflictKey,JSON.stringify({profile:p,at:new Date().toISOString()}))}catch{}}
 function accept(row,draft){
  const next=api.toLocal(row);
  if(!same(draft,next)){
   if(!mayHydrate){backup(draft);conflicted=true;emit('conflict');return false}
   if(draft)backup(draft);
   hydrating=true;try{profile.hydrateCloud(next)}finally{hydrating=false}
  }
  remember(row);return true;
 }
 function ownsBase(row,base){try{return !!base&&api.toLocal(base).id===row.legacy_profile_id&&base.revision===row.revision}catch{return false}}
 async function run(){
  if(stopped||!active()||!dirty||conflicted)return;
  dirty=false;emit('pending');
  try{
   const draft=current(),base=parse(local,baseKey),remote=await api.load();
   if(stopped||!active())return;
   if(!isCurrent(draft)){dirty=same(current(),parse(storage,PROFILE_KEY));if(!dirty)emit('conflict');return}
   if(!remote&&!draft){emit('synced');return}
   if(remote&&same(draft,api.toLocal(remote))){remember(remote);emit('synced');return}
   if(remote&&(!draft||!ownsBase(remote,base)||draft.id!==remote.legacy_profile_id)){
    if(accept(remote,draft))emit('synced');return;
   }
   const result=remote?await api.update(draft,remote):await api.create(draft);
   if(stopped||!active())return;
   if(result.status==='conflict'){
    if(!isCurrent(draft)){dirty=same(current(),parse(storage,PROFILE_KEY));if(!dirty)emit('conflict');return}
    if(result.remote&&accept(result.remote,draft))emit('synced');else if(!result.remote){dirty=true;emit('offline')}
    return;
   }
   remember(result.remote);
   if(!isCurrent(draft)){dirty=same(current(),parse(storage,PROFILE_KEY));if(!dirty)emit('conflict');return}
   emit('synced');
  }catch{if(!stopped&&active()){dirty=true;emit('offline')}}
 }
 function flush(){
  if(stopped||!active())return Promise.resolve();
  if(pending)return pending;
  pending=run().finally(()=>{pending=null;if(dirty&&!stopped&&!conflicted&&state==='pending')queueMicrotask(()=>void flush())});
  return pending;
 }
 const unsubscribe=profile.subscribe(()=>{if(!hydrating&&!stopped){dirty=true;if(!conflicted){emit('pending');void flush()}}});
 const online=()=>{if(dirty)void flush()};
 function start(){
  browser.addEventListener('online',online);
  interval=browser.setInterval(online,15000);
 }
 async function prepare(){
  let timer;
  try{await Promise.race([flush(),new Promise(resolve=>{timer=browser.setTimeout(resolve,4000)})])}
  finally{browser.clearTimeout(timer);mayHydrate=false}
  if(!stopped&&active())start();
 }
 function stop(){if(stopped)return;stopped=true;unsubscribe();browser.removeEventListener('online',online);browser.clearInterval(interval);listeners.clear()}
 return Object.freeze({prepare,flush,stop,snapshot:()=>state,subscribe(f){listeners.add(f);return()=>listeners.delete(f)}});
}

// Approximate foreground playtime, not an authoritative competitive metric.
const prefixFor=owner=>'featureland.playtime.v1.'+owner+'.';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function createPlaytimeRuntime({client,owner,active,browser,local=browser.localStorage,now=()=>browser.performance.now(),newId=()=>browser.crypto.randomUUID()}){
 const doc=browser.document,prefix=prefixFor(owner);
 let session=newId(),elapsed=0,lastPersisted=0,previous=now(),foreground=false,stopped=false,pending=null,timer,flushTimer,started=false;
 const visible=()=>doc.visibilityState==='visible'&&doc.hasFocus();
 const persist=()=>{
  const seconds=Math.min(86400,Math.floor(elapsed/1000));
  if(seconds>lastPersisted)try{local.setItem(prefix+session,String(seconds));lastPersisted=seconds}catch{}
 };
 function sample(next=visible()){
  const t=now();
  // Clamp long scheduling gaps (sleep, suspension or throttled timers).
  if(foreground&&active())elapsed+=Math.max(0,Math.min(10000,t-previous));
  previous=t;foreground=next&&active();persist();
  if(elapsed>=86400000){session=newId();elapsed=0;lastPersisted=0}
 }
 async function upload(){
  if(!active())return;
  try{
   // Each document has a distinct durable queue key, so retries do not duplicate seconds.
   const keys=[];for(let i=0;i<local.length;i++){const k=local.key(i);if(k?.startsWith(prefix))keys.push(k)}
   for(const k of keys.slice(0,30)){
    if(!active())return;
    const id=k.slice(prefix.length),raw=local.getItem(k),seconds=Number(raw);
    if(!uuid.test(id)||!Number.isInteger(seconds)||seconds<1||seconds>86400)continue;
    const r=await client.rpc('record_player_playtime',{p_user_id:owner,p_session_id:id,p_seconds:seconds});
    if(r.error)throw r.error;
    if(active()&&local.getItem(k)===raw)local.removeItem(k);
   }
  }catch{/* Retry account-owned queue on next interval or world load. */}
 }
 function flush(){
  if(!active())return Promise.resolve();
  if(!pending)pending=upload().finally(()=>{pending=null});
  return pending;
 }
 const change=()=>{if(stopped)return;sample();if(!foreground)void flush()};
 const hide=()=>{if(stopped)return;sample(false);void flush()};
 const show=()=>{if(stopped)return;previous=now();foreground=visible()&&active();void flush()};
 const tick=()=>{if(!stopped)sample()};
 function start(){
  if(started||stopped)return;started=true;previous=now();foreground=visible()&&active();
  doc.addEventListener('visibilitychange',change);browser.addEventListener('focus',change);browser.addEventListener('blur',hide);browser.addEventListener('pagehide',hide);browser.addEventListener('pageshow',show);browser.addEventListener('online',flush);
  timer=browser.setInterval(tick,5000);flushTimer=browser.setInterval(()=>{tick();void flush()},60000);void flush();
 }
 function stop(){
  if(stopped)return;if(started)sample(false);stopped=true;browser.clearInterval(timer);browser.clearInterval(flushTimer);
  doc.removeEventListener('visibilitychange',change);browser.removeEventListener('focus',change);browser.removeEventListener('blur',hide);browser.removeEventListener('pagehide',hide);browser.removeEventListener('pageshow',show);browser.removeEventListener('online',flush);void flush();
 }
 return Object.freeze({start,stop,flush});
}
