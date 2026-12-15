import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as E from '../engine.mjs';
import {lineOfSight} from '../npc-dialogue.mjs';
import {trainerCanTraverse} from '../npc-world.mjs';

const app=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
function extract(name){const start=app.indexOf('function '+name+'('),end=app.indexOf('\nfunction ',start+1);return app.slice(start,end).replace(/\nlet challengerApproach=null;$/,'');}
function harness(npc={id:'watcher',name:'Lookout',role:'villain',x:10,y:10,face:'down'}){
 const calls={battles:[],modals:[],toasts:[],wild:0},team=[{id:'enemy',level:3,hp:10}],ally={id:'ally',level:3,hp:10};
 const s={seed:'trainer-sight',player:{x:10,y:15},starter:true,steps:20,roamers:{},waitingEnemies:{one:[npc]},sealer:{},settings:{}};
 const people=[npc],blocked=new Set(),props=new Set(),reg={key:'0,0',cx:0,cy:0,danger:1,minLevel:1,town:true};
 const h=vm.createContext({s,E:{...E,tile:(_,x,y)=>blocked.has(x+','+y)?'tree':'path',region:()=>reg,encounterChance:()=>1},
  SE:{concealmentProfile:()=>({strength:.5})},W:{buildings:()=>[]},BT:{encounterIdentity:({encounterNPC})=>({...encounterNPC,title:encounterNPC.name}),trainerSpeech:()=>['Stand and face my Spirimon!']},
  party:()=>ally.hp>0?[ally]:[],lead:()=>ally.hp>0?ally:null,currentRegion:()=>reg,challengerTeam:()=>team,firstRivalMatch:()=>false,
  townNPCs:(cx,cy)=>people.filter(n=>{const c=E.coord(n.x,n.y);return c.cx===cx&&c.cy===cy;}),
  buildingSpriteBlocked:(x,y)=>props.has(x+','+y),document:{hidden:false,querySelector:()=>({width:480,height:320})},performance:{now:()=>0},lineOfSight,trainerCanTraverse,
  battle:null,modal:null,view:'explore',challengerApproach:null,queuedStep:[1,0],keys:new Set(['down']),npcWander:new Map(),
  spOf:()=>({}),save(){},render(){},toast:line=>calls.toasts.push(line),showModal:(...args)=>calls.modals.push(args),
  startBattle:(enemy,roamer,trainer,options)=>{calls.battles.push({enemy,trainer,options});h.battle={log:[],trainer,sealerKey:options.sealerId};},configureEnemyRoster(){},
  walkAnim:null,lastStep:0,companionTrail:[],running:false,abilityReady:()=>false,caveEntranceHere:()=>null,swimmingAt:()=>false,
  discoverRegion(){},nearbyRoamer:()=>{calls.wild++;throw Error('Sight must preempt wild encounters');},
 });
 vm.runInContext(['challengerState','approachEntry','challengerPath','startChallenger','resumePendingChallenger','advanceChallenger','beginChallenger','checkEnemySight','beginMapChallenge','wanderNPCs','move'].map(extract).join('\n'),h);
 return {h,s,npc,people,blocked,props,calls,ally};
}

test('enemy trainers in all four directions walk up, stop beside the player and automatically start one battle',()=>{
 for(const [face,x,y]of [['up',10,5],['down',10,15],['left',5,10],['right',15,10]]){
  const {h,s,npc,calls}=harness({id:'watcher',name:'Lookout',role:'trainer',x:10,y:10,face});s.player={x,y};
  assert.equal(h.checkEnemySight(),true);assert.equal(calls.battles.length,0);assert.equal(h.keys.size,0);assert.equal(h.queuedStep,null);
  assert.ok(h.challengerApproach.path.length>0);assert.match(calls.toasts[0],/Stand and face/);
  h.npcWander.set(npc.id,{x:10,y:10,homeX:10,homeY:10,next:0,face});h.wanderNPCs(10000);assert.equal(h.npcWander.get(npc.id).next,0);
  for(let time=350;time<=1800;time+=230)h.advanceChallenger(time);
  assert.equal(Math.abs(npc.x-x)+Math.abs(npc.y-y),1);assert.equal(calls.battles.length,1);assert.equal(calls.modals.length,0);
  assert.equal(calls.battles[0].options.npc.id,npc.id);assert.equal(calls.battles[0].options.introShown,true);
  assert.equal(h.battle.encounterNPC.id,npc.id);assert.equal(s.challengers.pending,null);assert.equal(h.challengerApproach,null);
  h.advanceChallenger(3000);assert.equal(calls.battles.length,1);
 }
});

test('sight respects facing, range, terrain, buildings and NPC blockers, including across map borders',()=>{
 const cases=[
  t=>{t.s.player.x++;},t=>{t.npc.face='up';},t=>{t.s.player.y=17;},
  t=>t.blocked.add('10,12'),t=>t.props.add('10,12'),
  t=>t.people.push({id:'resident',role:'resident',x:10,y:12}),
  t=>{Object.assign(t.npc,{x:46,y:10,face:'right'});t.s.player={x:51,y:10};t.people.push({id:'resident',role:'resident',x:49,y:10});},
 ];
 for(const setup of cases){const t=harness();setup(t);assert.equal(t.h.checkEnemySight(),undefined);assert.equal(t.h.challengerApproach,null);}
 const t=harness();Object.assign(t.npc,{x:46,y:10,face:'right'});t.s.player={x:51,y:10};assert.equal(t.h.checkEnemySight(),true);
});

test('defeated trainers, escape grace, safe screens and teams without conscious Spirimon do not trigger',()=>{
 const cases=[t=>{t.s.npcBattles={watcher:{defeated:true}};},t=>{t.s.npcBattles={watcher:{graceUntilStep:21}};},
  t=>{t.h.modal='menu';},t=>{t.s.interior={};},t=>{t.h.view='atlas';},t=>{t.ally.hp=0;},t=>{t.npc.role='resident';}];
 for(const setup of cases){const t=harness();setup(t);assert.equal(t.h.checkEnemySight(),undefined);assert.equal(t.h.challengerApproach,null);}
 const t=harness();t.s.npcBattles={watcher:{graceUntilStep:20}};assert.equal(t.h.checkEnemySight(),true);
});

test('walking into sight starts the approach before a wild encounter can interrupt it',()=>{
 const {h,s,calls}=harness();s.player={x:9,y:15};h.move(1,0);
 assert.equal(s.player.x,10);assert.equal(s.steps,21);assert.ok(h.challengerApproach);assert.equal(calls.wild,0);
 const before={...s.player};h.move(1,0);assert.deepEqual(s.player,before);
});

test('patrol wandering preserves its configured facing before its first walking step',()=>{
 const {h,npc}=harness();npc.face='left';h.wanderNPCs(0);assert.equal(h.npcWander.get(npc.id).face,'left');
});

test('a saved trainer approach resumes and starts its retained battle automatically',()=>{
 const {h,s,npc,calls}=harness();assert.equal(h.checkEnemySight(),true);const retained=s.challengers.pending.team;
 h.challengerApproach=null;h.resumePendingChallenger(1000);
 for(let time=1350;time<=3000;time+=230)h.advanceChallenger(time);
 assert.equal(calls.battles.length,1);assert.equal(calls.battles[0].enemy,retained[0]);assert.equal(h.battle.encounterNPC.id,npc.id);assert.equal(calls.modals.length,0);
});

test('dungeon guards walk up and start battle automatically after their spotted line',()=>{
 const guard={id:'guard',kind:'faction-guard',name:'Temple lookout',x:5,y:5,face:'down'},room={id:'camp',faction:'ashen-hand',level:1,x:5,y:9};
 const calls={battles:0,toasts:[]},h=vm.createContext({s:{cave:room,steps:20},document:{hidden:false},view:'explore',battle:null,modal:null,dungeonApproach:null,
  party:()=>[{hp:10}],dungeonState:()=>({clues:[]}),dungeonMap:()=>({}),caveObjects:()=>[],currentDungeonFeatures:()=>[guard],
  E:{caveWalkable:()=>true},FC:{campaign:()=>({complete:false})},lineOfSight,performance:{now:()=>0},BT:{trainerSpeech:()=>['You shall go no farther!']},
  queuedStep:[0,1],keys:new Set(['down']),save(){},toast:line=>calls.toasts.push(line),
  startDungeonEnemyBattle:()=>{calls.battles++;h.dungeonApproach=null;h.battle={};},
 });
 vm.runInContext(['checkDungeonEnemySight','advanceDungeonEnemy'].map(extract).join('\n'),h);
 assert.equal(h.checkDungeonEnemySight(),true);assert.match(calls.toasts[0],/You shall go no farther/);assert.equal(h.keys.size,0);
 for(let time=350;time<=1500;time+=230)h.advanceDungeonEnemy(time);
 assert.equal(calls.battles,1);assert.equal(h.s.dungeonGuards['camp|1'].guard.y,8);assert.equal(h.dungeonApproach,null);
});

test('swimming trainers detect swimmers in every direction and swim up to start battle',()=>{
 for(const [face,x,y]of [['up',10,5],['down',10,15],['left',5,10],['right',15,10]]){
  const {h,s,calls}=harness({id:'swimmer',name:'Aoi',role:'trainer',swimming:true,x:10,y:10,face});s.player={x,y};h.E.tile=()=> 'water';
  assert.equal(h.checkEnemySight(),true);assert.equal(h.challengerApproach.swimming,true);
  h.challengerApproach=null;h.resumePendingChallenger(0);assert.equal(h.challengerApproach.swimming,true);
  for(let time=350;time<=2000;time+=230)h.advanceChallenger(time);
  assert.equal(calls.battles.length,1);assert.equal(h.battle.encounterNPC.swimming,true);assert.equal(h.battle.challenger,'trainer');
 }
});

test('water and land trainers stay on their own terrain and cannot challenge across a shore',()=>{
 const water=harness({id:'swimmer',name:'Aoi',role:'trainer',swimming:true,x:10,y:10,face:'down'});
 water.h.E.tile=(_,x,y)=>y===12?'path':'water';assert.equal(water.h.checkEnemySight(),undefined);
 water.h.E.tile=(_,x,y)=>y===15?'path':'water';assert.equal(water.h.checkEnemySight(),undefined);
 water.h.E.tile=(_,x,y)=>x===10&&y!==12?'water':'path';assert.equal(water.h.challengerPath(water.npc,water.s.player).length,0);
 const land=harness();land.h.E.tile=(_,x,y)=>y===15?'water':'path';assert.equal(land.h.checkEnemySight(),undefined);
});

test('swimmers wander within water outside towns and stop at the shore',()=>{
 const {h,npc}=harness({id:'swimmer',name:'Aoi',role:'trainer',swimming:true,patrolKind:'water',x:10,y:10,face:'down'}),math=Object.create(Math);math.random=()=>.5;h.Math=math;h.E.region=()=>({town:false});h.E.tile=()=> 'water';
 h.npcWander.set(npc.id,{x:10,y:10,homeX:10,homeY:10,next:0});h.wanderNPCs(10000);assert.equal(h.npcWander.get(npc.id).x,9);
 h.npcWander.set(npc.id,{x:10,y:10,homeX:10,homeY:10,next:0});h.E.tile=(_,x)=>x===9?'path':'water';h.wanderNPCs(20000);assert.equal(h.npcWander.get(npc.id).x,10);
});


test('ordinary route trainer battles have their own identity and cannot count as faction-agent victories',()=>{
 const {h,s,calls}=harness({id:'trail-trainer-1',name:'Aoi',role:'trainer',x:10,y:10,face:'down'});
 assert.equal(h.checkEnemySight(),true);for(let time=350;time<=2000;time+=230)h.advanceChallenger(time);
 assert.equal(h.battle.challenger,'trainer');assert.equal(calls.battles[0].options.sealerId,'trainer:trail-trainer-1');
 assert.equal(s.challengers.trainerMatches,1);assert.equal(s.challengers.villainMatches,0);
 vm.runInContext(extract('recordBattleQuestProgress'),h);h.recordBattleQuestProgress(h.battle);assert.equal(s.challengers.villainWins,0);assert.equal(s.challengers.rivalWins,undefined);
});
