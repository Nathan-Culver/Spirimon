import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as E from '../engine.mjs';
import * as W from '../world.mjs';
import * as SW from '../spiritual-world.mjs';
import * as FC from '../faction-campaigns.mjs';
import {regionalLegendSite} from '../legend-sites.mjs';
import {waitingEnemies} from '../npc-world.mjs';
import {sectorAreas,areaAt,forestMaze,chooseAreaSize,settlementDistrict} from '../world-plan.mjs';
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
function findAreas(seed,kind){const out=new Map();for(let sx=-10;sx<=10;sx++)for(let sy=-10;sy<=10;sy++)for(const a of sectorAreas(seed,sx,sy))if(a.kind===kind&&!out.has(a.size))out.set(a.size,a);return out;}
test('feature size weights decrease and never generate partial or overlapping areas',()=>{
 assert.deepEqual([0,.6,.85,.95].map(r=>chooseAreaSize(r).size),[1,4,16,32]);assert.deepEqual([0,.6,.85,.95].map(r=>chooseAreaSize(r,true).size),[1,4,12,16]);
 const counts={water:{},forest:{},settlement:{}};
 for(let sx=-10;sx<10;sx++)for(let sy=-10;sy<10;sy++){
  const areas=sectorAreas('distribution',sx,sy);assert.deepEqual(sectorAreas('distribution',sx,sy),areas);
  for(const a of areas){counts[a.kind][a.size]=(counts[a.kind][a.size]||0)+1;assert.equal(a.width*a.height,a.size);
   for(let y=a.ay;y<a.ay+a.height;y++)for(let x=a.ax;x<a.ax+a.width;x++)assert.equal(areaAt('distribution',x,y)?.key,a.key);
   for(const b of areas)if(b!==a)assert.ok(a.ax+a.width<b.ax||b.ax+b.width<a.ax||a.ay+a.height<b.ay||b.ay+b.height<a.ay,'Features need a grassland gap');
  }
 }
 for(const [kind,rows]of Object.entries(counts)){const sizes=kind==='settlement'?[1,4,12,16]:[1,4,16,32];for(let n=1;n<sizes.length;n++)assert.ok(rows[sizes[n-1]]>rows[sizes[n]],kind+' size frequencies');}
});
test('water areas of every size contain only water, including former roads and every map border',()=>{
 E.useRegionHistory(null,null);const seed='water-crossings',areas=findAreas(seed,'water');assert.deepEqual([...areas.keys()].sort((a,b)=>a-b),[1,4,16,32]);
 for(const area of areas.values())for(let cy=area.ay;cy<area.ay+area.height;cy++)for(let cx=area.ax;cx<area.ax+area.width;cx++){
  const reg=E.region(seed,cx,cy);assert.equal(reg.waterArea,true);assert.equal(reg.areaSize,area.size);assert.equal(reg.town,false);
  for(let y=0;y<36;y++)for(let x=0;x<48;x++)assert.equal(E.tile(seed,cx*48+x,cy*36+y),'water');
  assert.equal(E.caveEntrance(seed,cx,cy),null);assert.deepEqual(E.npcs(seed,cx,cy),[]);assert.deepEqual(SW.shrinesForRegion(seed,cx,cy),[]);const swimmers=waitingEnemies(E.newGame(seed),cx,cy);assert.ok(swimmers.length<=2);for(const n of swimmers){assert.equal(n.swimming,true);assert.equal(E.tile(seed,n.x,n.y),'water');}
 }
 for(const area of areas.values()){const site=regionalLegendSite(seed,area.ax,area.ay);assert.equal(E.tile(seed,site.x,site.y),'water');}
 assert.equal(E.walkable('water'),false);assert.equal(E.walkable('water',true),true);
});
test('every forest grass tile reaches all four aligned exits without a straight dirt-road bypass',()=>{
 const seed='connected-forest';let shapes=0;
 for(const area of findAreas(seed,'forest').values())for(let cy=area.ay;cy<area.ay+area.height;cy++)for(let cx=area.ax;cx<area.ax+area.width;cx++){
  const maze=forestMaze(seed,cx,cy),seen=new Set(),queue=[[0,18]];
  for(let n=0;n<queue.length;n++){const [x,y]=queue[n],key=y*48+x;if(x<0||x>=48||y<0||y>=36||seen.has(key)||!maze[key])continue;seen.add(key);assert.equal(E.tile(seed,cx*48+x,cy*36+y),'grass');for(const [dx,dy]of directions)queue.push([x+dx,y+dy]);}
  assert.equal(seen.size,maze.reduce((sum,v)=>sum+v,0));for(const [x,y]of [[0,18],[47,18],[24,0],[24,35]])assert.ok(seen.has(y*48+x));
  assert.ok(Array.from({length:48},(_,x)=>maze[18*48+x]).some(v=>!v),'The old horizontal road must not bypass the maze');
  for(const [x,y]of [[-1,18],[48,18],[24,-1],[24,36]])assert.ok(E.walkable(E.tile(seed,cx*48+x,cy*36+y)));
  assert.deepEqual(SW.shrinesForRegion(seed,cx,cy),[]);assert.equal(E.caveEntrance(seed,cx,cy),null);shapes++;
 }
 assert.ok(shapes>=53);
});
test('small natural groves survive in ordinary regions while main roads stay clear',()=>{
 let trees=0;for(let cy=-8;cy<=8;cy++)for(let cx=-8;cx<=8;cx++){
  const r=E.region('small-groves',cx,cy);if(r.town||r.waterArea||r.forestArea)continue;
  for(let y=0;y<36;y+=3)for(let x=0;x<48;x+=3)if(E.tile('small-groves',cx*48+x,cy*36+y)==='tree')trees++;
  assert.ok(E.walkable(E.tile('small-groves',cx*48+24,cy*36+19)));
 }
 assert.ok(trees>30);
});
test('settlement categories have appropriate extra services, farms, residents and furnished interiors',()=>{
 const seed='settlement-services',kinds=new Set(),districts=new Set();
 for(const a of findAreas(seed,'settlement').values())for(let y=a.ay;y<a.ay+a.height;y++)for(let x=a.ax;x<a.ax+a.width;x++){
  const buildings=W.buildings(x,y,seed);districts.add(settlementDistrict(a,x,y));for(const b of buildings)kinds.add(b.kind);
  assert.ok(buildings.some(b=>b.kind==='inn'));assert.ok(buildings.some(b=>b.kind==='forge'));
  if(settlementDistrict(a,x,y)==='farms'||a.size===1)assert.ok(W.townFeatures(x,y,seed).some(f=>f.kind==='crop'));
 }
 for(const kind of ['tavern','farm','barn','market']){
  assert.ok(kinds.has(kind),kind+' must actually generate');const room={kind,id:kind+'-test',x:7,y:9},seen=new Set(),queue=[[7,9]];
  for(let n=0;n<queue.length;n++){const [x,y]=queue[n],key=x+','+y;if(seen.has(key)||!W.roomWalkable(kind,x,y))continue;seen.add(key);for(const [dx,dy]of directions)queue.push([x+dx,y+dy]);}
  assert.ok(seen.has('7,10'));assert.ok(W.roomFurnishings(kind).length>=4);assert.ok(W.roomNPCs(room).length);
  for(const npc of W.roomNPCs(room))assert.ok(directions.some(([dx,dy])=>seen.has((npc.x+dx)+','+(npc.y+dy))));
 }
 assert.ok(districts.has('market'));assert.ok(districts.has('farms'));
});
test('water travel never relocates a swimming player onto land after a battle',()=>{
 const source=readFileSync(new URL('../app.mjs',import.meta.url),'utf8'),start=source.indexOf('function ensurePlayerOnPath('),end=source.indexOf('\nfunction ',start+1),s={seed:'swimmer',player:{x:25,y:18}},h=vm.createContext({s,E:{tile:()=> 'water',walkable:E.walkable},abilityReady:()=>false,buildingSpriteBlocked:()=>false});
 vm.runInContext(source.slice(start,end)+'\nensurePlayerOnPath()',h);assert.deepEqual(s.player,{x:25,y:18});
});
test('faction camps are placed beyond forests and water instead of blocking maze corridors',()=>{
 const seed='camp-routing',water=findAreas(seed,'water').get(4),forest=findAreas(seed,'forest').get(4);
 for(const a of [water,forest]){const s=E.newGame(seed);s.player={x:a.ax*48+24,y:a.ay*36+18};const site=FC.site(s,'ashen-hand'),r=E.region(seed,site.cx,site.cy);assert.equal(r.forestArea,false);assert.equal(r.waterArea,false);assert.ok(E.walkable(E.tile(seed,site.x,site.y+1)));}
});

test('districts share one travel destination and cannot repeatedly trigger town-entry rivals',()=>{
 const source=readFileSync(new URL('../app.mjs',import.meta.url),'utf8'),extract=name=>{const start=source.indexOf('function '+name+'('),end=source.indexOf('\nfunction ',start+1);return source.slice(start,end);};
 const s={seed:'districts',steps:10,spirits:[{}],regions:{a:{key:'1,1',settlementKey:'1,1',town:true,visited:true},b:{key:'1,2',settlementKey:'1,1',town:true,visited:true},c:{key:'3,3',settlementKey:'3,3',town:true,visited:true}}};let rolls=0;
 const h=vm.createContext({s,battle:null,modal:null,challengerState:()=>({rivalMatches:0,villainMatches:0}),E:{challengerRoll(){rolls++;return null;}}});
 vm.runInContext(extract('visitedSettlements')+'\n'+extract('challengeAtTransition'),h);assert.equal(h.visitedSettlements().length,2);assert.equal(h.visitedSettlements()[0].key,'1,1');
 assert.equal(h.challengeAtTransition(s.regions.a,s.regions.b),false);assert.equal(rolls,0);h.challengeAtTransition(s.regions.a,{key:'0,1',town:false});assert.equal(rolls,1);
});
