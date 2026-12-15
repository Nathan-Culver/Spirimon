import {shrinesForRegion} from './spiritual-world.mjs';
import {calendarPhase} from './spiritual-core.mjs';
import * as E from './engine.mjs';
import * as W from './world.mjs';
const factions=['ashen-hand','hollow-choir','veil-conclave'];
const names={'ashen-hand':'Ashen Hand lookout','hollow-choir':'Hollow Choir cantor','veil-conclave':'Veil Conclave observer'};
const populationRevision=2;
const directions=[['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]];
const travelerNames=['Aoi','Haru','Nori','Kaede','Toma','Yui','Kenta','Mio','Rei','Chiyo','Sora','Isao','Rin','Nao','Shun','Aki'];
const classes={forest:['Trail Scout','Beekeeper','Gardener','Mist Walker'],route:['Courier','Cartographer','Student','Trail Scout','Stonecutter'],water:['Swimmer']};
export function trainerCanTraverse(tile,swimming=false){return swimming?tile==='water':E.walkable(tile);}
function populationCount(kind,r){const roll=r();return kind==='water'?(roll<.35?0:roll<.85?1:2):kind==='forest'?(roll<.2?0:roll<.75?1:2):(roll<.15?0:roll<.65?1:roll<.95?2:3);}
function trailCandidates(seed,cx,cy,kind,r){
 const grid=Array.from({length:36},(_,y)=>Array.from({length:48},(_,x)=>E.tile(seed,cx*48+x,cy*36+y)));
 const legal=(x,y)=>x>=0&&x<48&&y>=0&&y<36&&trainerCanTraverse(grid[y][x],kind==='water');
 const candidates=[];
 for(let ly=4;ly<32;ly++)for(let lx=4;lx<44;lx++){
  if(!legal(lx,ly)||kind==='route'&&grid[ly][lx]!=='path')continue;
  // A second lane stays open beside each trainer in the two-wide forest maze.
  if(directions.filter(([,dx,dy])=>legal(lx+dx,ly+dy)).length<3)continue;
  const faces=directions.filter(([,dx,dy])=>[1,2,3].every(step=>legal(lx+dx*step,ly+dy*step)));
  if(!faces.length)continue;
  candidates.push({lx,ly,face:faces[Math.floor(r()*faces.length)][0],order:r()});
 }
 return candidates.sort((a,b)=>a.order-b.order);
}
export function waitingEnemies(save,cx,cy){
 if(!cx&&!cy)return [];
 const reg=E.region(save.seed,cx,cy),town=reg.town,kind=reg.waterArea?'water':reg.forestArea?'forest':'route';
 save.waitingEnemies??={};save.waitingEnemyPhases??={};save.waitingEnemyVersions??={};
 const key=cx+','+cy,currentPhase=calendarPhase(save.playTime||0).key;
 const cached=save.waitingEnemies[key],savedPhase=save.waitingEnemyPhases[key];
 // Finish an already accepted approach even if dusk or dawn arrives en route.
 const pendingId=save.challengers?.pending?.npc?.id;
 if(cached&&(pendingId&&cached.some(n=>n.id===pendingId)||(town?savedPhase===currentPhase:save.waitingEnemyVersions[key]===populationRevision)))return cached;
 const phase=town?currentPhase:'wilderness';
 const r=E.rng(E.hash(save.seed,'waiting-enemy',cx,cy,...(town?[phase]:[])));
 const out=!town&&cached?[...cached]:[],count=town?1+Math.floor(r()*3):Math.max(out.length,populationCount(kind,r)),buildings=town?W.buildings(cx,cy,save.seed):[];
 if(!count){save.waitingEnemyVersions[key]=populationRevision;save.waitingEnemyPhases[key]=phase;return save.waitingEnemies[key]=[];}
 const reserved=[...shrinesForRegion(save.seed,cx,cy,'normal'),E.caveEntrance(save.seed,cx,cy),...Object.values(save.factionCampaigns||{}).map(c=>c.site)].filter(Boolean);
 const locals=E.npcs(save.seed,cx,cy),candidates=town?[]:trailCandidates(save.seed,cx,cy,kind,r);
 // Crossroad posts give clear sight lines. Other open plots are fallbacks.
 if(town)for(let offset=8;offset<=14;offset++)for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])candidates.push({lx:24+dx*offset,ly:18+dy*offset,face:dx>0?'left':dx<0?'right':dy>0?'up':'down',order:r()});
 candidates.sort((a,b)=>a.order-b.order);
 if(town)for(let ly=3;ly<33;ly++)for(let lx=3;lx<45;lx++)candidates.push({lx,ly,face:['up','down','left','right'][E.hash(save.seed,key,phase,lx,ly)%4]});
 for(const {lx,ly,face}of candidates){
  if(out.length>=count)break;
  const x=cx*48+lx,y=cy*36+ly;
  if(reserved.some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)<4)||!trainerCanTraverse(E.tile(save.seed,x,y),kind==='water')||buildings.some(b=>W.buildingFootprintBlocked(b,x,y)||Math.abs(b.doorX-x)+Math.abs(b.doorY-y)<3)||town&&W.featureFootprintBlocked(lx,ly,cx,cy,save.seed)||locals.some(n=>Math.abs(n.x-x)+Math.abs(n.y-y)<3)||out.some(n=>Math.abs(n.x-x)+Math.abs(n.y-y)<(town?4:10))||save.player&&Math.abs(save.player.x-x)+Math.abs(save.player.y-y)<7)continue;
  if(town){const faction=factions[Math.floor(r()*factions.length)],id='watcher-'+key+'-'+phase+'-'+out.length;out.push({id,name:names[faction],role:'villain',faction,x,y,face});}
  else{const id='trail-trainer-'+key+'-'+out.length,trainerClass=classes[kind][Math.floor(r()*classes[kind].length)],name=travelerNames[Math.floor(r()*travelerNames.length)];out.push({id,name,trainerClass,role:'trainer',patrolKind:kind,swimming:kind==='water',x,y,face});}
  if(out.length===count)break;
 }
 // Retired patrol records must not prevent the new patrol from challenging.
 if(town)for(const n of cached||[]){if(save.npcBattles)delete save.npcBattles[n.id];if(save.enemyConversations)delete save.enemyConversations[n.id];}
 save.waitingEnemyVersions[key]=populationRevision;save.waitingEnemyPhases[key]=phase;return save.waitingEnemies[key]=out;
}
