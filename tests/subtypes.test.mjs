import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../engine.mjs';
import {TYPE_SUBTYPES,CREATURE_TYPES,findSubtype,subtypesFor} from '../creature-catalog.mjs';
import {buildDesign,migrateSpecies} from '../anatomy.mjs';
import {generationPrompt,imageFormPrompt,assertGenerationObservation,completeGenerationDesign} from '../generation-policy.mjs';
import {observationPrompt} from '../generation-prompts.mjs';
import {passivePool} from '../classification-passives.mjs';
import {registerDomain} from '../domains.mjs';
import {TYPE_MOVES} from '../moves.mjs';
import {ROSTER} from '../roster.mjs';
import {animationProfile} from '../move-animations.mjs';
import {subtypeCatalogHTML,subtypeNamesHTML,subtypePlannerHTML} from '../subtype-view.mjs';
import {statusChance,statusDuration} from '../classification-status.mjs';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const action=(id,text)=>'<button data-action="'+id+'">'+text+'</button>';

test('every Type has a searchable unique subtype catalog with broad animal coverage',()=>{
 assert.equal(CREATURE_TYPES.length,13);assert.ok(TYPE_SUBTYPES.Beast.length>=1100);
 for(const type of CREATURE_TYPES){const rows=TYPE_SUBTYPES[type];assert.ok(rows.length>=60,type);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);for(const row of rows){assert.equal(row.type,type);assert.ok(row.name&&row.plan&&row.traits.length);}}
 for(const name of ['shade','wraith','ghost','phantom','geist','poltergeist','zombie','ghast','wight','ghoul','skeleton','lich'])assert.ok(findSubtype('Undead',name),name);
 for(const name of ['sprite','nymph','faerie','dryad'])assert.ok(findSubtype('Fey',name),name);
 for(const name of ['hummingbird','blue whale','sponge','comb jelly','tardigrade','velvet worm','tunicate','lancelet','rotifer','tyrannosaurus','platypus'])assert.ok(findSubtype('Beast',name),name);
 assert.deepEqual(subtypesFor('__proto__'),[]);assert.equal(findSubtype('Dragon','red fox'),null);
});

test('both subtype choices are independently seeded, persisted and present in every generation prompt',()=>{
 let count=0;
 for(const base of CREATURE_TYPES)for(const alter of CREATURE_TYPES)if(base!==alter){
  const sp=E.makeSpecies('subtype-pair-'+base+alter,base,alter),again=E.makeSpecies(sp.seed,base,alter);
  assert.deepEqual(sp.subtypes,again.subtypes);assert.equal(sp.subtypes.base.type,base);assert.equal(sp.subtypes.alter.type,alter);
  assert.ok(findSubtype(base,sp.subtypes.base.id));assert.ok(findSubtype(alter,sp.subtypes.alter.id));
  assert.equal(sp.design.reference.id,sp.subtypes.base.id);assert.equal(sp.design.modifier.subtype,sp.subtypes.alter.id);
  const restored=JSON.parse(JSON.stringify(sp));migrateSpecies(restored);assert.deepEqual(restored.subtypes,sp.subtypes);
  assert.deepEqual(restored.design.identity.subtypes,sp.subtypes);
  assert.ok(generationPrompt(sp).includes(sp.subtypes.alter.id));assert.ok(generationPrompt(sp,[],{compact:true}).includes(sp.subtypes.alter.id));
  for(let form=0;form<3;form++)assert.ok(imageFormPrompt(sp,form).includes(sp.subtypes.alter.id));
  assert.ok(observationPrompt(sp).includes(sp.subtypes.base.id));count++;
 }
 assert.equal(count,156);
 const bases=new Set(),seconds=new Set();for(let seed=0;seed<180;seed++){const d=buildDesign(seed,'Beast','Undead');bases.add(d.subtypes.base.id);seconds.add(d.subtypes.alter.id);}assert.ok(bases.size>80);assert.ok(seconds.size>65);
});

test('explicit choices override only random selection and cannot change Type, stat budgets or selected identities',()=>{
 const selected=E.makeSpecies('wolf-wraith','Beast','Undead',[],{base:'gray wolf',alter:'wraith'});
 assert.equal(selected.subtypes.base.id,'gray-wolf');assert.equal(selected.subtypes.alter.id,'wraith');
 assert.equal(selected.design.reference.name,'gray wolf');assert.match(selected.design.modifier.description,/wraith/);
 assert.ok(selected.generationProfile.baseStatTotal>=306&&selected.generationProfile.baseStatTotal<=336);
 assert.throws(()=>E.makeSpecies('bad','Beast','Undead',[],{base:'lich'}),/Invalid base subtype/);
 assert.throws(()=>E.makeSpecies('bad','Beast','Beast'),/distinct/);
 const changed=structuredClone(selected);changed.design.subtypes.alter.id='skeleton';assert.throws(()=>completeGenerationDesign(changed),/cannot be changed/);
 const raw={forms:['One','Two','Three'],description:'A wolf transformed by a wraith.',subtypes:{base:{id:'lion'},alter:{id:'skeleton'}}};
 assert.deepEqual(E.validateSpecies(raw,selected).subtypes,selected.subtypes);
});

test('Dragon anatomy distinguishes winged dragons, wyverns, wyrms and lindworms',()=>{
 const expected={ 'western dragon':[4,2],wyvern:[2,2],amphiptere:[0,2],lindworm:[2,0],wyrm:[0,0],drake:[4,0],'eastern long dragon':[4,0] };
 for(const [name,[legs,wings]]of Object.entries(expected)){
  const sp=E.makeSpecies('body-'+name,'Dragon','Construct',[],{base:name,alter:'stone golem'});
  assert.equal(sp.anatomy.limbs.legs,legs,name);assert.equal(sp.anatomy.limbs.wings,wings,name);assert.equal(sp.anatomy.limbs.arms,0,name);
 }
 assert.equal(findSubtype('Beast','Komodo dragon').type,'Beast');assert.equal(findSubtype('Monstrosity','wyvern'),null);
});

test('restored Dragon participates in damage, resistance, suppression, passives and technique learning',()=>{
 const defender={base:'Dragon',alter:'Undead',domains:[]};
 assert.equal(E.effectiveness({type:'Giant'},defender),2);assert.equal(E.effectiveness({type:'Beast'},defender),.75);
 assert.equal(E.effectiveness({type:'Dragon'},{base:'Elemental',alter:'Elemental',domains:[]}),2);
 assert.equal(E.effectiveness({type:'Dragon'},{base:'Construct',alter:'Construct',domains:[]}),.75);
 assert.equal(passivePool('Dragon').length,16);assert.equal(TYPE_MOVES.Dragon.length,11);
 const sp=E.makeSpecies('dragon-play','Dragon','Ooze');assert.ok(sp.passives.Dragon);assert.ok(sp.learnset.some(m=>m.type==='Dragon'));
 assert.ok(sp.learnset.every(m=>Number.isFinite(m.power)));
 assert.equal(registerDomain('Dragon'),null);assert.equal(registerDomain('dragon'),null);
 assert.equal(animationProfile({id:'dragon-test',type:'Dragon',name:'Wyrm Pulse',power:40,kind:'spiritual'}).color,'#64b6ad');
 const plainDragon={base:'Dragon',alter:'Monstrosity',domains:[],moves:[]};
 assert.equal(statusChance(.5,'sleep',plainDragon,{}),.45);
 assert.equal(statusDuration(10,'sleep',plainDragon,{}),9);
 assert.equal(statusChance(.5,'sleep',plainDragon,{suppressedTypes:['Dragon']}),.5);
 for(const effect of ['burn','freeze','poison','paralysis'])assert.equal(statusChance(.5,effect,plainDragon,{}),.5);
});

test('finished amphiptere is available for offline Dragon encounters and migrates without rewriting individuals',()=>{
 const row=ROSTER.find(r=>r.id==='tempestrill');assert.equal(row.base,'Dragon');assert.equal(row.alter,'Elemental');assert.equal(row.atlas,'./assets/roster/tempestrill-v5.webp');
 const old={...E.makeSpecies('old','Monstrosity','Elemental'),id:'roster-tempestrill'};const individual={id:'kept',species:old.id,level:31,xp:73,bond:66,form:2,ivs:{hp:31},evs:{might:42},moveIds:['monstrosity-0'],moveCooldowns:{'monstrosity-0':5000}};
 const before=JSON.stringify(individual),bases=[old.health,old.might,old.defense,old.energyPower,old.resistance,old.speed];
 migrateSpecies(old);assert.equal(old.base,'Dragon');assert.equal(JSON.stringify(individual),before);assert.deepEqual([old.health,old.might,old.defense,old.energyPower,old.resistance,old.speed],bases);
 const once=JSON.stringify(old);migrateSpecies(old);assert.equal(JSON.stringify(old),once);
 const legacy=E.makeSpecies('finished-old','Beast','Fey');delete legacy.subtypes;delete legacy.subtypeRevision;delete legacy.design.subtypes;migrateSpecies(legacy);assert.equal(legacy.subtypes,undefined);
});

test('artwork review rejects missing selected-subtype integration and exposes the complete searchable catalog',()=>{
 const sp=E.makeSpecies('review-subtypes','Dragon','Undead');assert.throws(()=>assertGenerationObservation(sp,{typeIntegration:true}),/subtypes/);
 const html=subtypeCatalogHTML('Undead',{esc:escape,action});for(const name of ['wraith','poltergeist','lich'])assert.ok(html.includes(name));
 assert.match(subtypeNamesHTML('Beast','wolf',escape),/gray wolf/);assert.doesNotMatch(subtypeNamesHTML('Beast','wolf',escape),/blue whale/);
 assert.match(subtypePlannerHTML({esc:escape,action}),/Random subtype/);
 const audit=JSON.parse(readFileSync(new URL('../docs/subtype-catalog-audit.json',import.meta.url),'utf8'));assert.equal(audit.total,Object.values(TYPE_SUBTYPES).reduce((n,rows)=>n+rows.length,0));assert.equal(audit.orderedPairs,156);
});
