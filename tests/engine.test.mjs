import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.mjs';
const a=E.makeSpecies(41,'Beast','Plant',[]),b=E.makeSpecies(57,'Construct','Fey',[]);
// Allocation/style tests require a damaging Physical move, independent of which
// animal subtype a seeded catalog expansion happens to select.
for(const sp of [a,b]){
 const strike={...E.MOVE_CATALOG[0],power:50,type:sp.base,effect:null,accuracy:1};
 sp.moves[0]=strike;sp.learnset.push({...strike,learnLevel:1,learnForm:0});
}
const ind=(sp,level=12)=>E.heal(E.makeIndividual(sp,level,0,E.rng(3)),sp);
test('seeded terrain and negative world coordinates stay persistent',()=>{for(let x=-70;x<70;x+=3)for(let y=-40;y<40;y+=4){assert.equal(E.tile('seed',x,y),E.tile('seed',x,y));const c=E.coord(x,y);assert(c.lx>=0&&c.lx<48&&c.ly>=0&&c.ly<36);}assert.notDeepEqual(E.region('a',7,9),E.region('b',7,9));});
test('every ordered type pair produces a valid three-form lineage',()=>{for(const base of E.TYPES)for(const alter of E.TYPES){if(base===alter)continue;const sp=E.makeSpecies(8,base,alter);assert.equal(sp.base,base);assert.equal(sp.alter,alter);assert.equal(sp.forms.length,3);assert.equal(sp.moves.length,4);assert(sp.moves.every(m=>m.speed===undefined&&Number.isFinite(m.power)));}assert.throws(()=>E.makeSpecies(1,'Beast','Beast'));assert.notEqual(E.makeSpecies(1,'Beast','Plant').id,E.makeSpecies(1,'Plant','Beast').id);});
test('form rarity is mutually exclusive: 94%, 5%, 1%',()=>{assert.equal(E.rollForm(()=>.005),2);assert.equal(E.rollForm(()=>.01),1);assert.equal(E.rollForm(()=>.059),1);assert.equal(E.rollForm(()=>.06),0);const r=E.rng(777),counts=[0,0,0];for(let n=0;n<100000;n++)counts[E.rollForm(r)]++;assert(Math.abs(counts[0]/100000-.94)<.003);assert(Math.abs(counts[1]/100000-.05)<.003);assert(Math.abs(counts[2]/100000-.01)<.002);});
test('subtypes use repeated independent 1% checks and do not duplicate',()=>{let values=[.005,.1,.006,.2,.9];assert.equal(E.rollDomains(()=>values.shift()).length,2);assert.deepEqual(E.rollDomains(()=>.01),[]);const out=E.rollDomains(()=>0);assert.equal(out.length,E.DOMAINS.length);assert.equal(new Set(out).size,out.length);});
test('changing cosmetic form cannot change stats, ability or moves',()=>{const i=ind(a);i.form=2;i.appearance=2;const stats=E.stats(i,a),moves=structuredClone(a.moves),ability=a.ability;i.appearance=0;assert.deepEqual(E.stats(i,a),stats);assert.deepEqual(a.moves,moves);assert.equal(a.ability,ability);});
test('attack allocation changes only when the actor acts',()=>{const slow=ind(a),fast=ind(b);a.speed=5;b.speed=100;slow.commit=.1;slow.hp=10000;const before=slow.hp;const expected=E.damage(fast,b,slow,a,b.moves[0],'normal',()=>.5);const log=E.resolveRound(slow,a,fast,b,{move:a.moves[0],style:'normal',commit:.9},{move:b.moves[0],style:'normal',commit:.5},()=>.5);assert.equal(before-slow.hp,expected);assert.equal(slow.commit,.9);assert.equal(log.filter(t=>t.includes('uses')).length,2);});
test('styles alter speed and damage independently of allocation',()=>{const i=ind(a),j=ind(b),m=a.moves[0];assert(E.priority(i,a,m,'agile')>E.priority(i,a,m,'normal'));assert(E.priority(i,a,m,'normal')>E.priority(i,a,m,'strong'));assert(E.damage(i,a,j,b,m,'strong',()=>.5)>E.damage(i,a,j,b,m,'agile',()=>.5));assert.equal(i.commit,.5);});
test('defeated Spirimon cannot act and no Spirimon acts twice per round',()=>{const i=ind(a),j=ind(b);i.hp=0;assert.deepEqual(E.executeAction(i,a,j,b,a.moves[0],'normal',1),[]);i.hp=1;j.hp=1;const log=E.resolveRound(i,a,j,b,{move:a.moves[0],style:'normal',commit:1},{move:b.moves[0],style:'normal',commit:1},()=>.5);assert.equal(log.filter(t=>t.includes('uses')).length,1);});
test('seal success improves with health reduction, status and quality',()=>{const i=ind(a),full=E.sealChance(i,a);i.hp=1;assert(E.sealChance(i,a)>full);const low=E.sealChance(i,a);i.status='sleep';assert(E.sealChance(i,a)>low);assert(E.sealChance(i,a,3)>E.sealChance(i,a,1));});
test('permanent transformations unlock at thresholds; bond variants need bond',()=>{const sp={...a,evolution:'level'},i=ind(sp,15);i.xp=15*18-1;assert(E.gainXP(i,sp,1).evolved);assert.equal(i.form,1);i.level=36;assert(E.gainXP(i,sp,0).evolved);assert.equal(i.form,2);const j=ind(sp,16);j.bond=0;assert(!E.gainXP(j,{...sp,evolution:'bond'},0).evolved);j.bond=60;assert(E.gainXP(j,{...sp,evolution:'bond'},0).evolved);});
test('LLM flavor cannot override stats, types or combat mechanics',()=>{const raw={forms:['One','Two','Three'],description:'Distinct Spirimon',power:99999,base:'Fiend',moves:[],moveNames:['First','Second','Third','Fourth']};const out=E.validateSpecies(raw,a);assert.equal(out.power,a.power);assert.equal(out.base,a.base);assert.equal(out.moves[0].power,a.moves[0].power);assert.equal(out.moves[0].name,'First');assert.throws(()=>E.validateSpecies({forms:['x'],description:'x'},a));});
test('type effectiveness remains bounded and neutral for unspecified relationships',()=>{const defender=E.makeSpecies(8,'Beast','Fey',[]);assert.equal(E.effectiveness({type:'Humanoid'},defender),1);for(const type of E.TYPES){const m=E.effectiveness({type},defender);assert(m>=.5&&m<=2);}});

test('borrowed actions grant equal opponent actions next round, with no recursive debt',()=>{const x=ind(a,50),y=ind(b,50);x.hp=y.hp=10000;const choiceA={move:a.moves[0],style:'normal',commit:.5,borrow:2},choiceB={move:b.moves[0],style:'normal',commit:.5,borrow:0};const one=E.resolveTempoRound(x,a,y,b,choiceA,choiceB,{a:0,b:0},()=>.5);assert.equal(one.actions.a,3);assert.equal(one.actions.b,1);assert.deepEqual(one.nextCredits,{a:0,b:2});const two=E.resolveTempoRound(x,a,y,b,{...choiceA,borrow:0},choiceB,one.nextCredits,()=>.5);assert.equal(two.actions.a,1);assert.equal(two.actions.b,3);assert.deepEqual(two.nextCredits,{a:0,b:0});});
test('additional actions each consume one Stanima',()=>{const x=ind(a,50),y=ind(b,50);x.hp=y.hp=10000;const before=x.pp,m=a.moves[0];E.resolveTempoRound(x,a,y,b,{move:m,style:'normal',commit:.5,borrow:2},{move:b.moves[0],style:'normal',commit:.5},{a:0,b:0},()=>.5);assert.equal(before-x.pp,E.actionCost(m,0)+E.actionCost(m,1)+E.actionCost(m,2));assert.equal(E.actionCost(m,2),1);});
test('unfunded extra actions do not create debt and exhausted pools force Struggle',()=>{const x=ind(a,50),y=ind(b,50);x.hp=y.hp=10000;x.pp=0;x.willpower=0;const out=E.resolveTempoRound(x,a,y,b,{move:a.moves[0],style:'normal',commit:.5,borrow:2},{move:b.moves[0],style:'normal',commit:.5},{a:0,b:0},()=>.5);assert.equal(out.actions.a,1);assert.equal(out.nextCredits.b,0);assert.equal(x.pp,0);assert(out.log.some(t=>t.includes('Struggle')));});
test('both sides may borrow and receive exactly the other side’s funded extras',()=>{const x=ind(a,50),y=ind(b,50);x.hp=y.hp=10000;const out=E.resolveTempoRound(x,a,y,b,{move:a.moves[0],style:'agile',commit:.5,borrow:1},{move:b.moves[0],style:'strong',commit:.5,borrow:2},{a:0,b:0},()=>.5);assert.deepEqual(out.nextCredits,{a:2,b:1});assert.deepEqual(out.actions,{a:2,b:3});});

test('animation events follow actual funded actions and preserve post-action snapshots',()=>{const x=ind(a,50),y=ind(b,50);x.hp=y.hp=10000;const out=E.resolveTempoRound(x,a,y,b,{move:a.moves[0],style:'agile',commit:.5,borrow:1},{move:b.moves[0],style:'strong',commit:.5,borrow:0},{a:0,b:0},()=>.5);assert.equal(out.events.length,out.actions.a+out.actions.b);assert(out.events.every(e=>['a','b'].includes(e.side)&&e.move.name&&Number.isFinite(e.aPP)&&Number.isFinite(e.bHP)));assert.equal(out.events.at(-1).aHP,x.hp);assert.equal(out.events.at(-1).bHP,y.hp);});
test('main trails remain traversable and cliff walls need stairs rather than ordinary walking',()=>{assert(!E.walkable('cliff'));assert(E.walkable('forest'));assert(E.walkable('stairs'));for(let x=-100;x<=100;x++){const t=E.tile('trail-check',x,19);assert(E.walkable(t),'Main east/west trail at '+x);}for(let y=-100;y<=100;y++){const t=E.tile('trail-check',24,y);assert(E.walkable(t),'Main north/south trail at '+y);}});


test('Strong keeps normal critical chance and adds fifteen percentage points to critical damage',()=>{
 const sp={...a,ability:'None',physicalRes:1,spiritualRes:1},m={id:'test-critical',name:'Test',power:100,accuracy:1,kind:'physical',category:'Physical',type:'Beast'};
 function run(style,roll){const actor=ind(sp,50),target=ind(sp,100);target.hp=100000;const before=target.hp;let n=0;const log=E.executeAction(actor,sp,target,sp,m,style,.5,()=>++n===2?roll:.5,1,{realTime:true,prepaid:true});return {damage:before-target.hp,critical:log.some(s=>s.includes('critical hit'))};}
 assert.equal(run('strong',.10).critical,false);assert.equal(run('agile',.10).critical,true);
 assert.equal(run('strong',.04).critical,true);
 assert.ok(Math.abs(run('strong',.04).damage/run('strong',.5).damage-1.65)<.03);
 assert.ok(Math.abs(run('normal',.04).damage/run('normal',.5).damage-1.5)<.03);
});

test('maximum Health halves the level-scaled formula after form bases and before later modifiers',()=>{
 const sp={...a,health:60},u={difficulty:'hard',difficultySide:'player',...ind(sp,10),ivs:{hp:20},evs:{hp:40},rareVariant:false,aspect:'Natural'};
 for(const [form,expected] of [[0,17],[1,19],[2,20]]){u.form=form;const max=E.stats(u,sp).hp;const passiveFree={...sp,passives:{}};assert.ok(max>=expected);assert.equal(E.stats(u,passiveFree).hp,expected);}
 const base={...sp,passives:{}};u.form=0;u.rareVariant=true;assert.equal(E.stats(u,base).hp,17);u.rareVariant=false;u.aspect='Titan';assert.equal(E.stats(u,base).hp,20);
});
test('save migration clamps owned, roaming and saved enemy Health to the new maximum without restoring damage or reviving',()=>{
 const sp=E.makeSpecies('health-migration','Beast','Fey'),u=ind(sp),hurt=ind(sp),fainted=ind(sp),wild=ind(sp),enemy=ind(sp),incoming=ind(sp);u.hp=wild.hp=enemy.hp=incoming.hp=10000;hurt.hp=1;fainted.hp=0;
 const save={settings:{difficulty:'hard'},species:{[sp.id]:sp},spirits:[u,hurt,fainted],roamers:{one:[{ind:wild}]},battle:{enemy,enemyRoster:[enemy]},trade:{incoming},party:[u.id]};E.migrateSaveCreatures(save);
 for(const unit of [u,wild,enemy,incoming])assert.equal(unit.hp,E.stats(unit,sp).hp);assert.equal(hurt.hp,1);assert.equal(fainted.hp,0);const once=JSON.stringify(save);E.migrateSaveCreatures(save);assert.equal(JSON.stringify(save),once);
});
