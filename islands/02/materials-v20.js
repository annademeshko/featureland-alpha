import * as T from 'three';
import {woolMaps as baseMaps,woodStone} from './materials-v18.js';
export {woodStone};
const cache=new Map(),N=512;
function canvas(){const c=document.createElement('canvas');c.width=c.height=N;return c;}
function makeTexture(c,color){let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t;}
export function woolMaps(kind='rib',region='body'){
 const key=kind+region;if(cache.has(key))return cache.get(key);
 // Knit stitch structure is separate from the original monument's fine-grain wool.
 // The original scan is retained as a low-amplitude microtexture, not stretched into ribs.
 const src=baseMaps(kind,region),a=canvas(),n=canvas(),ax=a.getContext('2d'),nx=n.getContext('2d');
 ax.drawImage(src.map.image,0,0,N,N);nx.drawImage(src.normalMap.image,0,0,N,N);
 const albedo=ax.getImageData(0,0,N,N),norm=nx.getImageData(0,0,N,N);
 const map=makeTexture(a,true),normalMap=makeTexture(n,false);
 const result={map,normalMap,height:src.height};cache.set(key,result);
 const loader=new T.TextureLoader();
 loader.load('./knit-monument-albedo-v19.png',source=>{
  const c=canvas(),cx=c.getContext('2d');cx.drawImage(source.image,0,0,N,N);const d=cx.getImageData(0,0,N,N).data;
  const im=ax.createImageData(N,N);
  for(let i=0;i<d.length;i+=4){let x=(i/4)%N,y=Math.floor(i/4/N),phase=x/N*Math.PI*8;let grain=(d[i]-128)*.32+3*Math.sin(x*.119+y*.071);let wale=(region==='cuff'?12:8)*Math.cos(phase+.025*Math.sin(y*.18));let v=T.MathUtils.clamp(48+albedo.data[i]*.77+grain+wale,0,255);im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}
  ax.putImageData(im,0,0);map.needsUpdate=true;source.dispose();
 });
 loader.load('./knit-monument-normal-v19.png',source=>{
  const c=canvas(),cx=c.getContext('2d');cx.drawImage(source.image,0,0,N,N);const d=cx.getImageData(0,0,N,N).data,im=nx.createImageData(N,N);
  for(let i=0;i<d.length;i+=4){let x=(norm.data[i]/127.5-1)*.95+(d[i]/127.5-1)*.24+Math.sin((i/4%N)/N*Math.PI*8)*(region==='cuff'?.075:.045),y=(norm.data[i+1]/127.5-1)*.95+(d[i+1]/127.5-1)*.24,z=Math.max(.3,norm.data[i+2]/127.5-1),l=Math.hypot(x,y,z);im.data[i]=(x/l*.5+.5)*255;im.data[i+1]=(y/l*.5+.5)*255;im.data[i+2]=(z/l*.5+.5)*255;im.data[i+3]=255;}
  nx.putImageData(im,0,0);normalMap.needsUpdate=true;source.dispose();
 });
 return result;
}
