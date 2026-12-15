import test from 'node:test';
import assert from 'node:assert/strict';
import * as BT from '../battle-text.mjs';
import * as E from '../engine.mjs';
import * as RT from '../realtime-combat.mjs';
import {GameAudio,PROGRESSION_CUES} from '../audio.mjs';
const species={id:'test',forms:['Bud','Bloom','Crown'],base:'Plant',alter:'Fey',health:100,power:40,speed:40,domains:[],moves:[],learnset:[],ability:'None'};
const unit=(id,hp=30,appearance=0)=>({id,hp,appearance,form:appearance,level:16,maxHp:60});
test('trainer voices cover professions, Type specialties, faction patrols and rematch memories',()=>{
 const classes=new Set();for(let n=0;n<200;n++){
  const s={},p=BT.trainerProfile({id:'route-'+n});classes.add(p.trainerClass);
  const before=BT.trainerSpeech(s,p,'before'),end=BT.trainerSpeech(s,p,'end','won'),after=BT.trainerSpeech(s,p,'after','won');
  assert.equal(before.length,1);assert.notDeepEqual(before,end);assert.notDeepEqual(end,after);
  assert.equal(s.trainerEncounters[p.id].meetings,1);assert.match(BT.trainerSpeech(s,p,'before')[0],/remember our last match/);
  assert.doesNotMatch([...before,...end,...after].join(' '),/undefined|\{type\}/);
 }
 assert.equal(classes.size,16);
 for(const type of E.TYPES){const s={},p={id:type,trainerClass:'Type Devotee',specialty:type};assert.match(BT.trainerSpeech(s,p)[0],new RegExp(type));}
 for(const faction of ['ashen-hand','hollow-choir','veil-conclave'])assert.ok(BT.trainerProfile({id:faction+'-guard',faction}).trainerClass);
});
test('ordinary route and competition trainers never interrupt combat with personal banter',()=>{
 for(const identity of [{id:'route-1'},{id:'watcher-1',faction:'ashen-hand'},{id:'temple-1',kind:'temple-trainer'},{id:'championship-1',name:'Iona'}]){
  const battle={trainer:true,dialogueIdentity:identity,enemyRoster:[unit('foe')],rt:{elapsedMs:9000}},ctx={teams:{b:[unit('dead',0),unit('foe',1)]},speciesOf:()=>species};
  assert.equal(BT.keyMomentSpeech(battle,ctx),null);
 }
});
test('rivals, Temple Masters, faction leaders and Champion have limited, persistent key-moment lines',()=>{
 for(const identity of [{id:'rowan',name:'Rowan'},{id:'clan-1',role:'temple-master'},{id:'leader',role:'faction-leader'},{id:'championship-3',name:'Champion Seraphine'}]){
  const battle={trainer:true,dialogueIdentity:identity,enemyRoster:[unit('dead',0),unit('foe',1)],rt:{elapsedMs:9000}},ctx={teams:{b:battle.enemyRoster},speciesOf:()=>species};
  assert.match(BT.keyMomentSpeech(battle,ctx),/“/);assert.equal(BT.keyMomentSpeech(battle,ctx),null);
  battle.rt.elapsedMs+=10000;assert.equal(BT.keyMomentSpeech(battle,ctx),null,'The same last-companion line cannot replay');
  const p=BT.encounterIdentity(battle,ctx.speciesOf);assert.ok(BT.trainerProfile(p).special);assert.ok(BT.trainerSpeech({},p,'before')[0]);
 }
});
test('openings use actual form names and active team members for every Type',()=>{
 for(const type of E.TYPES){const sp={...species,base:type},a=unit('ally',30,1),b=unit('foe',30,2),battle={trainer:true,dialogueIdentity:{id:'student',name:'Sumi',trainerClass:'Student'},enemy:b,enemyRoster:[b],multi:{enemies:[b],allies:[a.id]}};
  assert.deepEqual(BT.battleOpening(battle,()=>sp,[a]).slice(0,3),['Student Sumi wants to battle!','Student Sumi sent out Crown!','Go! Bloom!']);
  battle.trainer=false;assert.equal(BT.battleOpening(battle,()=>sp,[a])[0],'Wild Crown appeared!');
 }
});
test('message feed keeps messages readable, follows a trimmed combat log, and resumes from saved battle time',()=>{
 const b={log:['Bud used Bloom Strike!','Bud uses Bloom Strike: 10 damage.','It’s super effective!']};
 const first=BT.updateBattleMessages(b,100);assert.match(first,/used Bloom Strike.*10 damage.*super effective/);
 b.log.push('Foe Crown fainted!');assert.equal(BT.updateBattleMessages(b,200),first);
 const copy=JSON.parse(JSON.stringify(b));assert.equal(BT.updateBattleMessages(copy,4000),'Foe Crown fainted!');
 copy.log=['Foe Crown fainted!','Go! Bloom!'];BT.updateBattleMessages(copy,4100);assert.equal(copy.textFeed.queue.length,1);
 assert.equal(BT.updateBattleMessages(copy,8000),'Go! Bloom!');
 const text='One very long but readable combat announcement about a Spirimon using a Technique.';
 const pages=BT.messagePages(text,30);assert.equal(pages.join(' '),text);assert.ok(pages.every(p=>p.length<=30));
});
test('busy battles retain important events with a bounded display queue and a complete log',()=>{
 const b={log:Array.from({length:40},(_,n)=>'Update '+n)};b.log.splice(10,0,'Foe Crown fainted!');BT.updateBattleMessages(b,0);
 assert.ok(b.textFeed.queue.length<=12);assert.match(b.message,/fainted/);assert.equal(b.log.length,41);
});
test('real-time deployment, switching and fainting narrate actual combatants without repeated faint announcements',()=>{
 const a=E.heal(E.makeIndividual(species,16,0,E.rng(1)),species),b=E.heal(E.makeIndividual(species,16,1,E.rng(2)),species);
 a.id='a';b.id='b';const ctx={active:{a:[a],b:[]},teams:{a:[a],b:[b]},speciesOf:()=>species,trainerName:'Student Sumi'},state=RT.createRealTimeState();
 const release=RT.deploySpirimon(state,ctx,'b',b);assert.equal(release.ok,true);assert.match(release.log[0],/Student Sumi sent out Bloom/);
 b.hp=0;const result=RT.advanceRealTime(state,100,ctx,()=>.5);assert.equal(result.log.filter(s=>s==='Foe Bloom fainted!').length,1);
 assert.ok(!RT.advanceRealTime(state,100,ctx,()=>.5).log.some(s=>s.includes('fainted')));
 b.hp=1;RT.advanceRealTime(state,100,ctx,()=>.5);b.hp=0;assert.ok(RT.advanceRealTime(state,100,ctx,()=>.5).log.includes('Foe Bloom fainted!'));
});
test('original progression cues use the effects bus, honor mute and can stop cleanly',()=>{
 const audio=new GameAudio(),tones=[],buses=[];audio.tone=(...args)=>tones.push(args);
 audio.ctx={currentTime:12,createGain(){const bus={gain:{cancelScheduledValues(){},setTargetAtTime(){bus.stopped=true;}},connect(target){bus.target=target;}};buses.push(bus);return bus;}};audio.effectsBus={id:'effects'};
 for(const cue of ['level','evolution','reveal']){const sound=audio.progressionCue(cue);assert.ok(tones.length>0);assert.equal(buses.at(-1).target,audio.effectsBus);sound.stop();assert.equal(buses.at(-1).stopped,true);}
 assert.notDeepEqual(PROGRESSION_CUES.level,PROGRESSION_CUES.reveal);const count=tones.length;audio.effectsVolume=0;audio.progressionCue('level');assert.equal(tones.length,count);
 audio.ctx=null;assert.doesNotThrow(()=>audio.progressionCue('reveal').stop());
});
