import * as TUTORIAL from '../tutorials.mjs';
import {restoreDomainRegistry,discoverCustomDomain} from '../domains.mjs';
import {enemySpeech} from '../npc-dialogue.mjs';
import {battleRewards,participantRewards} from '../battle-rewards.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as E from '../engine.mjs';
const source=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
const extract=name=>{const start=source.indexOf('function '+name+'('),end=source.slice(start+1).search(/\n(?:async )?function /);return source.slice(start,end<0?source.length:start+1+end);};
function harness(){
 const state=E.newGame('level-dialog'),species=[0,1,2].map(n=>E.makeSpecies('level-dialog-'+n,'Beast','Fey'));
 for(const sp of species){sp.evolution='level';state.species[sp.id]=sp;}
 const units=species.map((sp,n)=>({...E.heal(E.makeIndividual(sp,4,0,E.rng(n)),sp),id:'ally-'+n,xp:71}));state.spirits=units;state.party=units.map(u=>u.id);
 const dialogs=[],toasts=[],details=[],transforms=[];let saves=0;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const h=vm.createContext({audio:{progressionCue:()=>{}},battleClosingDialogue:()=>false,cloneScene:()=>null,queueBattleIntroduction(){},requestStartupFullscreen(){},sceneFadeUntil:0,performance,requestsHTML:()=>'',TUTORIAL,restoreDomainRegistry,discoverCustomDomain,enemySpeech,encounterAftermath:()=>'',E,battleRewards,participantRewards,s:state,battle:{ally:units[0].id,enemy:{level:10},participants:units.map(u=>u.id),trainer:false},SE:{gainSealerXP(){},bondRecovery(){}},esc,spOf:ind=>state.species[ind.species],sprite:(sp,form)=>'<canvas data-species="'+sp.id+'" data-form="'+form+'"></canvas>',action:(type,text,value='')=>'<button data-action="'+type+'" data-value="'+value+'">'+text+'</button>',safe:()=>true,showModal:(title,html,options)=>dialogs.push({title,html,options}),toast:text=>toasts.push(text),detail:id=>details.push(id),transformSpirit:(...args)=>transforms.push(args),save:()=>saves++,render(){},endCombatState(){},questState:()=>({}),renown(){},awardBattleEquipment(){},removeRoamer(){},ensurePlayerOnPath(){},note(){}});
 vm.runInContext(['gainSpirimonXP','levelUpHTML','showTrainingAdvancement','training','shareOffering','recordBattleQuestProgress','winBattle'].map(extract).join('\n'),h);
 return {h,state,species,units,dialogs,toasts,details,transforms,saves:()=>saves,eval:code=>vm.runInContext(code,h)};
}
test('battle level-up dialog includes teammates even when the lead does not level',()=>{
 const t=harness();t.units[0].level=20;t.units[0].form=t.units[0].appearance=1;t.units[0].xp=0;t.eval('winBattle()');
 const dialog=t.dialogs.at(-1);assert.equal(dialog.title,'Level up!');assert.equal((dialog.html.match(/class="level-up-card"/g)||[]).length,2);
 for(const n of [1,2]){assert.match(dialog.html,new RegExp(t.species[n].forms[0]));assert.equal(t.units[n].level,5);}assert.match(dialog.html,/Level 4 → 5/);assert.equal(t.units[0].level,20);assert.match(dialog.html,/120 total experience/);assert.match(dialog.html,/Continue exploring/);assert.equal(t.h.battle,null);
});
test('training shows a persistent level-up dialog instead of only a toast',()=>{
 const t=harness(),coins=t.state.inventory.coins;t.h.battle=null;t.eval("training('ally-0')");const dialog=t.dialogs.at(-1);
 assert.equal(dialog.title,'Level up!');assert.equal(dialog.options.kind,'level-up');assert.match(dialog.html,/Level 4 → 5/);assert.match(dialog.html,/data-action="detail" data-value="ally-0"/);assert.equal(t.toasts.length,0);assert.equal(t.state.inventory.coins,coins-25);assert.equal(t.saves(),1);
});
test('multiple levels, transformations and learned Techniques appear in the same advancement card',()=>{
 const t=harness(),ind=t.units[0],sp=t.species[0];ind.level=15;ind.xp=269;ind.bond=80;sp.learnset.push({...sp.moves[0],id:'new-dialog-move',name:'Dawn <Lance>',learnLevel:16});
 t.h.battle=null;t.eval("training('ally-0')");const dialog=t.dialogs.at(-1);assert.equal(dialog.title,'Level up!');assert.match(dialog.html,/Level 15 → 16/);assert.match(dialog.html,/Transformed:/);assert.ok(dialog.html.includes(sp.forms[0])&&dialog.html.includes(sp.forms[1]));assert.match(dialog.html,/Dawn &lt;Lance&gt;/);assert.equal(ind.form,1);assert.equal(t.transforms.length,1);
 const fresh=harness();fresh.h.amount=4*18+5*18+6*18+1;fresh.units[0].xp=0;const change=fresh.eval('gainSpirimonXP(s.spirits[0],spOf(s.spirits[0]),amount)');fresh.h.change=change;assert.equal(change.levels,3);assert.match(fresh.eval('levelUpHTML([change])'),/Level 4 → 7/);
});
test('ordinary XP gains keep normal results and never announce a false level-up',()=>{
 const t=harness();for(const unit of t.units){unit.level=20;unit.form=unit.appearance=1;unit.xp=0;}t.eval('winBattle()');assert.equal(t.dialogs.at(-1).title,'A bond grows stronger.');assert.doesNotMatch(t.dialogs.at(-1).html,/level-up-card/);
 const train=harness();train.units[0].xp=0;train.h.battle=null;train.eval("training('ally-0')");assert.equal(train.dialogs.length,0);assert.deepEqual(train.details,['ally-0']);assert.equal(train.toasts.length,1);
});
test('a bond transformation also shows its new form without claiming a level was gained',()=>{
 const t=harness(),ind=t.units[0],sp=t.species[0];t.h.battle=null;sp.evolution='bond';ind.level=16;ind.xp=0;ind.bond=55;t.eval("shareOffering('ally-0')");assert.equal(t.dialogs.at(-1).title,'A new form awakens.');assert.match(t.dialogs.at(-1).html,/Transformed:/);assert.doesNotMatch(t.dialogs.at(-1).html,/Level 16 → 16/);assert.equal(ind.level,16);
});

test('actual victory divides defeated-team XP among participants and reports it in the dialog',()=>{
 const t=harness();for(const u of t.units){u.level=20;u.form=u.appearance=1;u.xp=0;}
 const foes=[10,20,30].map((level,n)=>({id:'defeated-'+n,level,hp:0}));t.h.battle.trainer=true;t.h.battle.enemyRoster=foes;t.h.battle.enemy=foes[2];
 const reward=battleRewards(t.h.battle,t.state.rank),expected=t.units.map((u,n)=>{const copy=structuredClone(u);E.gainXP(copy,t.species[n],reward.xp/3);return copy;}),coins=t.state.inventory.coins;let sealerXP=0;t.h.SE.gainSealerXP=(_s,xp)=>sealerXP=xp;
 t.eval('winBattle()');for(const [n,u]of t.units.entries()){assert.equal(u.level,expected[n].level);assert.equal(u.xp,expected[n].xp);}assert.equal(t.state.inventory.coins,coins+reward.coins);assert.equal(sealerXP,330);assert.match(t.dialogs.at(-1).html,/1050 total experience/);
});

test('unrelated trainer wins cannot complete Rowan’s quest or award his friendship',()=>{
 for(const sealerKey of ['trainer:ordinary','faction:ashen-hand','clan:verdant-circle','facility:arena']){
  const t=harness();Object.assign(t.h.battle,{trainer:true,sealerKey});t.eval('winBattle()');
  assert.equal(t.state.quests.rival,false);assert.equal(t.state.friendships['rival-0,0'],undefined);assert.equal(t.state.challengers,undefined);
 }
});
test('guild and approaching Rowan victories update rival objectives before quest advancement and award friendship once',()=>{
 for(const identity of [{sealerKey:'rowan'},{sealerKey:'challenger:rival'},{challenger:'rival'}]){
  const t=harness(),quest=E.questTemplates().find(q=>q.id==='rival-training');t.state.questLog={[quest.id]:{stage:1,baseline:0}};
  t.h.questState=()=>t.state.questLog;t.h.challengerState=()=>t.state.challengers??={};Object.assign(t.h.battle,{trainer:true,...identity});const match=structuredClone(t.h.battle);
  t.eval('winBattle()');assert.equal(t.state.challengers.rivalWins,1);assert.equal(t.state.questLog[quest.id].stage,quest.steps.length);assert.equal(t.state.quests.rival,true);assert.equal(t.state.friendships['rival-0,0'],8);
  t.h.battle=match;t.eval('winBattle()');assert.equal(t.state.challengers.rivalWins,2);assert.equal(t.state.friendships['rival-0,0'],8);
 }
});
test('hostile agent victory completes an accepted quest immediately without counting as Rowan',()=>{
 const t=harness(),quest=E.questTemplates().find(q=>q.id==='safe-trails');t.state.questLog={[quest.id]:{stage:0,baseline:0}};t.h.questState=()=>t.state.questLog;t.h.challengerState=()=>t.state.challengers??={};Object.assign(t.h.battle,{trainer:true,challenger:'villain'});
 t.eval('winBattle()');assert.equal(t.state.challengers.villainWins,1);assert.equal(t.state.questLog[quest.id].stage,1);assert.equal(t.state.quests.rival,false);
});
test('rival journal shows Rowan progress rather than unrelated total wins and retains earned legacy completion',()=>{
 const t=harness();t.state.wins=57;t.h.challengerState=()=>t.state.challengers??={};vm.runInContext(extract('journalHTML'),t.h);
 assert.match(t.eval('journalHTML()'),/0 Rowan victories/);assert.doesNotMatch(t.eval('journalHTML()'),/57 victories/);t.state.quests.rival=true;assert.match(t.eval('journalHTML()'),/quest-complete[^]*A friendly rivalry[^]*Completed/);
});
test('targeted training awards the chosen EVs, stops at either cap and cannot spend Coin in battle',()=>{
 const t=harness(),u=t.units[0];t.h.battle=null;u.xp=0;
 for(const key of E.STAT_KEYS){t.state.inventory.coins=100;t.eval("training('ally-0','"+key+"')");assert.equal(u.evs[key],8);assert.equal(t.state.inventory.coins,75);}
 u.evs.might=251;t.state.inventory.coins=100;t.eval("training('ally-0','might')");assert.equal(u.evs.might,252);const coins=t.state.inventory.coins;t.eval("training('ally-0','might')");assert.equal(t.state.inventory.coins,coins);
 u.evs={hp:252,might:252,defense:0,power:0,resistance:0,speed:5};t.eval("training('ally-0','speed')");assert.equal(u.evs.speed,6);assert.equal(E.geneticProfile(u).total,510);const capped=t.state.inventory.coins;t.eval("training('ally-0','power')");assert.equal(t.state.inventory.coins,capped);
 t.h.battle={};u.evs.power=0;t.eval("training('ally-0','power')");assert.equal(u.evs.power,0);assert.equal(t.state.inventory.coins,capped);
});

test('all evolving battle participants animate only after rewards are saved and battle is cleared',()=>{
 const t=harness();
 for(const u of t.units){u.level=15;u.xp=269;u.bond=80;}
 t.h.transformSpirit=(sp,from,to)=>{assert.equal(t.h.battle,null);assert.equal(t.saves(),1);assert.equal(t.dialogs.length,1);t.transforms.push([sp,from,to]);};
 t.eval('winBattle()');assert.equal(t.transforms.length,3);
 assert.deepEqual(t.transforms.map(([sp,from,to])=>[sp.id,from,to]),t.species.map(sp=>[sp.id,0,1]));
});
test('final form evolution uses the unlocked form even when wearing an earlier cosmetic appearance',()=>{
 const t=harness(),u=t.units[0];u.level=35;u.form=1;u.appearance=0;u.xp=629;u.bond=80;
 t.eval('winBattle()');assert.equal(u.form,2);assert.deepEqual(t.transforms[0],[t.species[0],1,2]);
});
test('battle evolution accepts every Type pair and every Domain, including generated species',()=>{
 const domains=['Life','Death','Fate','Void','Spirit','Psionic','Nature','Storm','Magic'];
 for(const base of E.TYPES)for(const alter of E.TYPES.filter(type=>type!==base))for(const form of [0,1]){
  const t=harness(),sp=E.makeSpecies('evolution-'+base+alter,base,alter,domains),u=t.units[0];
  sp.evolution='level';t.state.species[sp.id]=sp;u.species=sp.id;u.form=form;u.appearance=0;u.level=form?35:15;u.xp=u.level*18-1;u.bond=80;
  t.eval('winBattle()');assert.equal(u.form,form+1,base+'/'+alter);assert.deepEqual(t.transforms[0],[sp,form,form+1]);
 }
});

test('advancement dialogue names the attained level and plays one cue for a whole battle',()=>{
 const t=harness(),sounds=[];t.h.audio.progressionCue=name=>sounds.push(name);t.eval('winBattle()');
 assert.deepEqual(sounds,['level']);assert.match(t.dialogs.at(-1).html,/grew to level 5!/);
 t.h.changes=[];t.eval('levelUpHTML(changes)');assert.deepEqual(sounds,['level'],'Rendering cannot replay a sound');
 const quiet=harness();quiet.h.audio.progressionCue=()=>{throw Error('No false level-up cue');};for(const u of quiet.units){u.level=20;u.form=u.appearance=1;u.xp=0;}quiet.eval('winBattle()');
});
