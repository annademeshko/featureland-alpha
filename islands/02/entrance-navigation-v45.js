// Entrance geometry contract, matching the Blender v45 asset in world coordinates.
export const entrance={centerZ:22.5,top:.60,rampStart:17.4,rampEnd:20.8,deckStart:20.55,deckEnd:25.8,halfWidth:3.25,radius:.65,spawnZ:24.75};
const clamp=t=>Math.max(0,Math.min(1,t));
export function entranceHeight(z){return z>=entrance.deckStart?entrance.top:.012+(.60-.012)*clamp((z-entrance.rampStart)/(entrance.rampEnd-entrance.rampStart))}
export function entranceFree(x,z){
 if(z<entrance.rampStart)return false;
 if(z<=entrance.rampEnd){const t=clamp((z-entrance.rampStart)/(20.78-entrance.rampStart));if(Math.abs(x)<=1.42+1.52*t-.25)return true}
 const margin=.27,w=entrance.halfWidth-margin,r=entrance.radius-margin,front=entrance.deckStart+margin,back=entrance.deckEnd-margin;
 if(z<front||z>back)return false;
 const dx=Math.max(0,Math.abs(x)-(w-r)),dz=Math.max(0,front+r-z,z-(back-r));return dx*dx+dz*dz<=r*r;
}
export const entranceObstacles=[[-1.637,-1.019,21.928,23.072],[1.019,1.637,21.928,23.072],...[-1,1].flatMap(k=>[21.12,25.10].map(z=>[k*2.77-.11,k*2.77+.11,z-.11,z+.11]))];
