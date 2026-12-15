import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.mjs';
import {DAY_MS} from '../spiritual-core.mjs';
import {waitingEnemies,trainerCanTraverse} from '../npc-world.mjs';
import {lineOfSight} from '../npc-dialogue.mjs';
import {drawSwimming} from '../field-animations.mjs';
import {trainerSpeech,trainerProfile} from '../battle-text.mjs';

const directions=[[1,0],[-1,0],[0,1],[0,-1]],seed='trainer-population',save=E.newGame(seed),samples={forest:[],water:[],route:[]};
for(let cy=-20;cy<=20;cy++)for(let cx=-20;cx<=20;cx++){
 const reg=E.region(seed,cx,cy),kind=reg.town?null:reg.waterArea?'water':reg.forestArea?'forest':'route';
 if(kind&&samples[kind].length<100)samples[kind].push({cx,cy,group:waitingEnemies(save,cx,cy)});
}

test('forests, routes and water have modest random trainer populations with some empty maps',()=>{
 for(const [kind,rows]of Object.entries(samples)){
  assert.ok(rows.length>=80);const counts=rows.map(r=>r.group.length),max=kind==='route'?3:2;
  assert.ok(counts.every(n=>n>=0&&n<=max));assert.ok(counts.includes(0));assert.ok(counts.includes(1));assert.ok(counts.includes(max));
  const average=counts.reduce((a,b)=>a+b,0)/counts.length;assert.ok(average>.4&&average<1.7,kind+' density');
  for(const {cx,cy,group}of rows){
   assert.equal(waitingEnemies(save,cx,cy),group);
   for(const n of group){
    assert.equal(n.role,'trainer');assert.equal(n.patrolKind,kind);assert.equal(n.swimming,kind==='water');
    assert.equal(E.coord(n.x,n.y).cx,cx);assert.equal(E.coord(n.x,n.y).cy,cy);assert.ok(trainerCanTraverse(E.tile(seed,n.x,n.y),n.swimming));
    if(kind==='forest')assert.equal(E.tile(seed,n.x,n.y),'grass');if(kind==='route')assert.equal(E.tile(seed,n.x,n.y),'path');
    assert.ok(n.x-cx*48>=4&&n.x-cx*48<44);assert.ok(n.y-cy*36>=4&&n.y-cy*36<32);
    for(const other of group)if(other!==n)assert.ok(Math.abs(n.x-other.x)+Math.abs(n.y-other.y)>=10);
    const [dx,dy]={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[n.face];
    assert.ok(lineOfSight(n,{x:n.x+dx*3,y:n.y+dy*3},(x,y)=>!trainerCanTraverse(E.tile(seed,x,y),n.swimming)));
   }
  }
 }
 assert.deepEqual(waitingEnemies(save,0,0),[]);
});

test('standing trainers leave every forest and route exit connected',()=>{
 for(const kind of ['forest','route'])for(const {cx,cy,group}of samples[kind]){
  if(!group.length)continue;
  const occupied=new Set(group.map(n=>(n.y-cy*36)*48+n.x-cx*48)),seen=new Set(),queue=[[0,18]];
  for(let i=0;i<queue.length;i++){
   const [x,y]=queue[i],key=y*48+x;if(x<0||x>=48||y<0||y>=36||seen.has(key)||occupied.has(key)||!E.walkable(E.tile(seed,cx*48+x,cy*36+y)))continue;
   seen.add(key);for(const [dx,dy]of directions)queue.push([x+dx,y+dy]);
  }
  for(const [x,y]of [[47,18],[24,0],[24,35]])assert.ok(seen.has(y*48+x),kind+' exit at '+cx+','+cy);
 }
});

test('wilderness trainers and defeated records persist through reload and day/night changes',()=>{
 const s=structuredClone(save),chosen=samples.water.find(r=>r.group.length),n=s.waitingEnemies[chosen.cx+','+chosen.cy][0];
 s.npcBattles={[n.id]:{defeated:true,outcome:'won'}};const before=structuredClone(s.waitingEnemies);s.playTime=DAY_MS;
 for(const rows of Object.values(samples))for(const {cx,cy}of rows)waitingEnemies(s,cx,cy);
 assert.deepEqual(s.waitingEnemies,before);assert.equal(s.npcBattles[n.id].defeated,true);
});

test('existing journeys gain additional trainers without resetting progress or an accepted approach',()=>{
 const {cx,cy,group}=samples.route.find(r=>r.group.length>=2),key=cx+','+cy,s=E.newGame(seed),legacy={...group[0],id:'watcher-'+key};
 s.waitingEnemies={[key]:[legacy]};s.waitingEnemyPhases={[key]:'wilderness'};s.npcBattles={[legacy.id]:{defeated:true}};s.wins=12;s.inventory.coins=731;
 s.challengers={pending:{npc:{id:legacy.id},team:[{id:'retained-team'}]}};
 assert.equal(waitingEnemies(s,cx,cy),s.waitingEnemies[key]);assert.equal(s.waitingEnemyVersions[key],undefined);
 s.challengers.pending=null;const upgraded=waitingEnemies(s,cx,cy);assert.ok(upgraded.length>=2);assert.equal(upgraded[0],legacy);
 assert.equal(s.npcBattles[legacy.id].defeated,true);assert.equal(s.wins,12);assert.equal(s.inventory.coins,731);assert.equal(waitingEnemies(s,cx,cy),upgraded);
 const oldEmpty=E.newGame(seed);oldEmpty.waitingEnemies={[key]:[]};oldEmpty.waitingEnemyPhases={[key]:'wilderness'};assert.ok(waitingEnemies(oldEmpty,cx,cy).length>=2);
});

test('swimmers use the existing clipped character artwork and ripples, retaining their trainer role',()=>{
 const drawn=[],clips=[],ripples=[],c={save(){},restore(){},beginPath(){},clip(){},rect:(...v)=>clips.push(v),ellipse:(...v)=>ripples.push(v),stroke(){}};
 drawSwimming(c,(...v)=>drawn.push(v),20,30,'left',true,400,null,'trainer');
 assert.equal(drawn[0][3],'trainer');assert.equal(drawn[0][5],'left');assert.equal(clips.length,1);assert.equal(ripples.length,2);
 drawSwimming(c,(...v)=>drawn.push(v),20,30,'down',false,400,null);assert.equal(drawn[1][3],'player');
 const identity=trainerProfile({id:'swimmer-test',name:'Aoi',trainerClass:'Swimmer'}),s={};
 assert.equal(identity.title,'Swimmer Aoi');assert.match(trainerSpeech(s,identity,'spotted')[0],/swim|water|waves|ripples/i);
 assert.notEqual(trainerSpeech(s,identity,'end')[0],trainerSpeech(s,identity,'after')[0]);
});
