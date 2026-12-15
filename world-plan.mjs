// All extents count 48 x 36 tile map squares, rather than individual tiles.
export const WORLD_LAYOUT_REVISION=2;
export const AREA_SIZE_WEIGHTS=Object.freeze([{size:1,weight:60},{size:4,weight:25},{size:16,weight:10},{size:32,weight:5}]);
export const SETTLEMENT_SIZE_WEIGHTS=Object.freeze([{kind:'hamlet',size:1,weight:60},{kind:'village',size:4,weight:25},{kind:'town',size:12,weight:10},{kind:'city',size:16,weight:5}]);
export const SECTOR_SIZE=12;
const hash=(...parts)=>{let h=2166136261;for(const c of parts.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function random(seed){let a=seed;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
export function chooseAreaSize(roll,settlement=false){let value=Math.min(.999999999,Math.max(0,roll))*100;for(const entry of settlement?SETTLEMENT_SIZE_WEIGHTS:AREA_SIZE_WEIGHTS){if(value<entry.weight)return entry;value-=entry.weight;}}
function dimensions(size,r){let pair=size===1?[1,1]:size===4?[2,2]:size===12?[4,3]:size===16?[4,4]:[8,4];return r()<.5?pair:pair.reverse();}
const sectors=new Map();
const overlaps=(a,b,gap=1)=>a.ax<b.ax+b.width+gap&&a.ax+a.width+gap>b.ax&&a.ay<b.ay+b.height+gap&&a.ay+a.height+gap>b.ay;
export function sectorAreas(seed,sx,sy){
 const key=seed+'|'+sx+','+sy;if(sectors.has(key))return sectors.get(key);
 const r=random(hash(seed,'world-layout-v2',sx,sy)),areas=[];
 const add=(kind,profile,ax,ay,width,height)=>areas.push(Object.freeze({kind,settlementKind:profile.kind||null,size:profile.size,ax,ay,width,height,key:kind+':'+ax+','+ay,revision:WORLD_LAYOUT_REVISION}));
 if(sx===0&&sy===0)add('settlement',SETTLEMENT_SIZE_WEIGHTS[0],0,0,1,1);
 const kinds=sx===0&&sy===0?['water','forest','water','forest','forest']:['settlement','water','forest','water','forest','forest'];
 for(const kind of kinds){const profile=chooseAreaSize(r(),kind==='settlement'),[width,height]=dimensions(profile.size,r);
  // A grassland border separates features in adjacent sectors. Whole features
  // are accepted or rejected, so an overlap can never shave a 32-square sea.
  for(let attempt=0;attempt<100;attempt++){
   const ax=sx*SECTOR_SIZE+1+Math.floor(r()*(SECTOR_SIZE-width-1)),ay=sy*SECTOR_SIZE+1+Math.floor(r()*(SECTOR_SIZE-height-1));
   const candidate={ax,ay,width,height};if(areas.some(a=>overlaps(candidate,a)))continue;
   add(kind,profile,ax,ay,width,height);break;
  }
 }
 const frozen=Object.freeze(areas);if(sectors.size>512)sectors.clear();sectors.set(key,frozen);return frozen;
}
export function areaAt(seed,cx,cy){return sectorAreas(seed,Math.floor(cx/SECTOR_SIZE),Math.floor(cy/SECTOR_SIZE)).find(a=>cx>=a.ax&&cx<a.ax+a.width&&cy>=a.ay&&cy<a.ay+a.height)||null;}
export function settlementAt(seed,cx,cy){const area=areaAt(seed,cx,cy);return area?.kind==='settlement'?area:null;}
export function settlementDistrict(area,cx,cy){if(!area||area.size===1)return 'hamlet';const x=cx-area.ax,y=cy-area.ay;if(!x&&!y)return 'center';if(y===area.height-1)return 'farms';return ['residential','market','crafts','gardens'][(x+y*area.width)%4];}
const mazes=new Map();
export function forestMaze(seed,cx,cy){
 const key=seed+'|'+cx+','+cy;if(mazes.has(key))return mazes.get(key);
 const cols=12,rows=9,r=random(hash(seed,'forest-maze-v2',cx,cy)),tiles=new Uint8Array(48*36),visited=new Set([0]),stack=[[0,0]];
 const carve=(x,y)=>{for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)if(x+dx>0&&x+dx<47&&y+dy>0&&y+dy<35)tiles[(y+dy)*48+x+dx]=1;};
 carve(2,2);
 while(stack.length){const [x,y]=stack.at(-1),next=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[x+dx,y+dy]).filter(([nx,ny])=>nx>=0&&nx<cols&&ny>=0&&ny<rows&&!visited.has(ny*cols+nx));
  if(!next.length){stack.pop();continue;}const [nx,ny]=next[Math.floor(r()*next.length)];visited.add(ny*cols+nx);stack.push([nx,ny]);
  const ax=x*4+2,ay=y*4+2,bx=nx*4+2,by=ny*4+2;
  for(let xx=Math.min(ax,bx);xx<=Math.max(ax,bx);xx++)for(let yy=Math.min(ay,by);yy<=Math.max(ay,by);yy++)carve(xx,yy);
 }
 // Every neighboring map agrees on the same two-tile border opening.
 // The center clearing keeps navigation targets and saved positions usable.
 for(let x=0;x<=3;x++)for(let y=18;y<=19;y++)tiles[y*48+x]=1;
 for(let x=46;x<48;x++)for(let y=18;y<=19;y++)tiles[y*48+x]=1;
 for(let y=0;y<=3;y++)for(let x=24;x<=27;x++)tiles[y*48+x]=1;
 for(let y=34;y<36;y++)for(let x=24;x<=27;x++)tiles[y*48+x]=1;
 for(let y=18;y<=19;y++)for(let x=24;x<=27;x++)tiles[y*48+x]=1;
 if(mazes.size>256)mazes.clear();mazes.set(key,tiles);return tiles;
}
export function forestPath(seed,cx,cy,lx,ly){return !!forestMaze(seed,cx,cy)[ly*48+lx];}
