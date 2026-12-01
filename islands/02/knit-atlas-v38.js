import * as T from 'three';
const cache=new Map(),N=512,cell=64;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=x=>{x=clamp(x);return x*x*(3-2*x)};
function canvas(){const c=document.createElement('canvas');c.width=c.height=N;return c}
function texture(c,color){let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;return t}
export function knitAtlas(kind='rib',region='body'){
const key=kind+'/'+region;if(cache.has(key))return cache.get(key);
const isRib=kind==='rib'||region==='cuff',fine=kind==='fine',smooth=kind==='smooth';
const c=canvas(),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#555555';x.fillRect(0,0,N,N);x.lineCap='round';x.lineJoin='round';
// A single continuous interlocking loop per course, with narrow recesses between wales.
// Raised knit wales alternate with the recessed reverse stitch in rib fabric.
function yarn(p,width,depth){for(let k=0;k<=20;k++){let t=k/20,h=Math.round(87+depth*149*Math.sqrt(Math.max(0,1-(1-t)*(1-t))));x.lineWidth=width*(1-.96*t);x.strokeStyle='rgb('+h+','+h+','+h+')';x.stroke(p)}}
for(let j=-2;j<10;j++)for(let i=-2;i<10;i++){
 const w=cell,h=cell,cx=(i+.5)*w,cy=(j+.50)*h;
 const reverse=isRib&&((i%2+2)%2===1),d=reverse?.76:1;
 const width=(reverse?.42:smooth?.44:fine?.43:.47)*w;
 const p=new Path2D(),bend=.018*Math.sin((i%8)*Math.PI*.5+(j%8)*Math.PI*.25);
 {
  p.moveTo(cx-w*.42,cy-h*.55);p.bezierCurveTo(cx-w*.29,cy-h*.56,cx-w*.29,cy-h*.13,cx-w*.13,cy+h*.37);p.bezierCurveTo(cx-w*.065,cy+h*.64,cx+w*(.06+bend),cy+h*.64,cx+w*.13,cy+h*.37);p.bezierCurveTo(cx+w*.29,cy-h*.13,cx+w*.29,cy-h*.56,cx+w*.42,cy-h*.55);
 }
 yarn(p,width,d);
}
let raw=x.getImageData(0,0,N,N).data;const base=new Float32Array(N*N),H=new Float32Array(N*N);
for(let j=0;j<base.length;j++)base[j]=raw[j*4]/255;
const A=canvas(),a=A.getContext('2d'),ai=a.createImageData(N,N),B=canvas(),b=B.getContext('2d'),bi=b.createImageData(N,N);
const get=(x,y)=>base[((y+N)%N)*N+((x+N)%N)];
for(let y=0;y<N;y++)for(let i=0;i<N;i++){
 let idx=y*N+i,v=(get(i,y)*4+(get(i-1,y)+get(i+1,y)+get(i,y-1)+get(i,y+1))*2+get(i-1,y-1)+get(i+1,y-1)+get(i-1,y+1)+get(i+1,y+1))/16;
 const u=i/cell,q=y/cell,raised=isRib?(.5+.5*Math.sin(Math.PI*u)):1;
 const twist=(Math.sin(2*Math.PI*(q*7+u*2+.10*Math.sin(q*Math.PI*2)))*.008+Math.sin(2*Math.PI*(q*11-u*4))*.0035)*ss((v-.35)/.35);
 const grain=(Math.sin(i*2.37+y*1.93)*Math.sin(i*.83-y*2.11))*.004;
 H[idx]=clamp(v*(isRib?.84:.94)+(isRib?.12*raised:0)+twist+grain);
 const occlusion=ss((v-.32)/.55);let val=clamp(198+42*occlusion+(twist+grain)*220-(isRib?5*(1-raised):0),0,255);
 ai.data[idx*4]=ai.data[idx*4+1]=ai.data[idx*4+2]=val;ai.data[idx*4+3]=255;
}
for(let y=0;y<N;y++)for(let i=0;i<N;i++){let j=y*N+i,dx=H[y*N+(i+1)%N]-H[y*N+(i+N-1)%N],dy=H[((y+1)%N)*N+i]-H[((y+N-1)%N)*N+i];const k=smooth?2.1:fine?3.1:3.8,nx=-dx*k,ny=dy*k,l=Math.hypot(nx,ny,1);bi.data[j*4]=(nx/l*.5+.5)*255;bi.data[j*4+1]=(ny/l*.5+.5)*255;bi.data[j*4+2]=1/l*.5*255+127.5;bi.data[j*4+3]=255}
a.putImageData(ai,0,0);b.putImageData(bi,0,0);
function height(u,v){let xx=((u%1+1)%1)*N,yy=((1-v%1+1)%1)*N;let i=Math.floor(xx)%N,j=Math.floor(yy)%N,fx=xx-Math.floor(xx),fy=yy-Math.floor(yy);return (H[j*N+i]*(1-fx)+H[j*N+(i+1)%N]*fx)*(1-fy)+(H[((j+1)%N)*N+i]*(1-fx)+H[((j+1)%N)*N+(i+1)%N]*fx)*fy}
const out={map:texture(A,true),normalMap:texture(B,false),height};cache.set(key,out);return out;
}
