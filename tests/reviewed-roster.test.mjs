import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ROSTER} from '../roster.mjs';
import {GENERATION_REFERENCES} from '../generation-references.mjs';
import {LEGENDS,legendProfile,applyLegendArtwork} from '../legendary-roster.mjs';
import {battleBackSource,BATTLE_BACK_ART,rearReferenceAtlas} from '../battle-art.mjs';
import {companionRig} from '../companion-animation.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name,import.meta.url),'utf8'));
const names=read('approved-form-names.json'),review=read('roster-art-review-v7.json');

test('approved names reach every current roster and generation reference',()=>{
 assert.equal(names.general.length,150);assert.equal(names.legendary.length,12);
 for(const entry of names.general){
  const row=ROSTER[entry.number-1],reference=GENERATION_REFERENCES.find(r=>r.id===row.id);
  assert.equal(row.id,entry.id);assert.equal(row.forms[2],entry.after);
  assert.deepEqual(reference.forms,row.forms);assert.equal(reference.atlas,row.atlas);
  for(const name of row.forms)assert.match(name,/^[A-Za-z]+$/);
 }
 for(const profile of LEGENDS){
  assert.equal(legendProfile(profile.legacyName),profile);assert.equal(legendProfile(profile.key),profile);
  const sp=applyLegendArtwork({},profile);assert.equal(sp.name,profile.forms[2]);
  for(const name of sp.forms){assert.match(name,/^[A-Za-z]+$/);assert.ok(names.legendary.some(n=>n.after===name));}
 }
});

test('all 47 approved forms retain PDF fronts and select matching authored rear art',()=>{
 assert.equal(review.lineages.length,26);let changed=0;
 for(const entry of review.lineages){
  const row=ROSTER.find(r=>r.id===entry.id),bytes=readFileSync(new URL('../'+entry.atlas,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.atlasSha256);
  for(let form=0;form<3;form++){
   const view=battleBackSource({...row,id:'roster-'+row.id},form);
   assert.equal(view.source,BATTLE_BACK_ART[row.id]);
   assert.ok(view.frame,'Every Form uses its audited rear rectangle');
   if(entry.forms.includes(form+1))changed++;
  }
 }
 assert.equal(changed,47);
 const gossamer=ROSTER.find(r=>r.id==='gossamerwisp');assert.equal(companionRig(gossamer,2).arms,4);
 assert.equal(companionRig(ROSTER.find(r=>r.id==='seralotus'),2).kind,'quadruped');
});

test('authored rear coverage matches all reviewed changes and the exact approved front designs',()=>{
 const rear=read('reviewed-rear-art-v7.json');
 assert.equal(rear.forms,47);assert.equal(rear.lineages.length,26);
 for(const entry of review.lineages){
  const replacement=rear.lineages.find(r=>r.id===entry.id);
  assert.deepEqual(replacement.forms,entry.forms);
  assert.equal(replacement.frontAtlas,entry.atlas);
  assert.equal(replacement.frontSha256,entry.atlasSha256);
  assert.deepEqual(replacement.unchangedFormsVerified,entry.unchangedCellsVerified);
  const bytes=readFileSync(new URL('../'+replacement.rearAtlas,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),replacement.rearSha256);
 }
});

test('the eleven selected final forms select matching revision 8 front and rear art',()=>{
 const approved=read('roster-art-review-v8.json');
 const expected='astraveil barrowgron basilgore hollowbloom kestrelveil onyxflare reinroot runemoth silkclasp tundraglen zephyrfang'.split(' ');
 assert.deepEqual(approved.lineages.map(r=>r.id).sort(),expected);
 assert.equal(approved.approvedForms,11);assert.deepEqual(approved.excludedForms,['Gelamour']);
 for(const entry of approved.lineages){
  const row=ROSTER.find(r=>r.id===entry.id);
  assert.equal(row.atlas,entry.atlas);assert.equal(row.artRevision,8);assert.deepEqual(entry.forms,[3]);
  assert.equal(rearReferenceAtlas(row.id),row.atlas);
  assert.equal(battleBackSource(row,2).source,entry.rearAtlas);
  assert.equal(battleBackSource({...row,atlas:entry.previousAtlas},2),null,'Never combine old fronts with the new backs');
  for(const [asset,digest]of [[entry.atlas,entry.atlasSha256],[entry.rearAtlas,entry.rearSha256]]){
   const bytes=readFileSync(new URL('../'+asset,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,asset);
  }
  assert.deepEqual(entry.unchangedFormsVerified,[1,2]);
  assert.deepEqual(entry.unchangedPixels.map(p=>p.form),[1,2]);
 }
 const excluded=ROSTER.find(r=>r.forms[2]==='Gelamour');
 assert.equal(excluded.atlas,'./assets/roster/gelmirth-v4.webp');assert.equal(excluded.artRevision,4);
});

test('revised final-form companions use their observed limbs rather than old squat rigs',()=>{
 for(const id of ['hollowbloom','barrowgron','tundraglen']){
  const sp=ROSTER.find(r=>r.id===id),rig=companionRig(sp,2);
  assert.equal(rig.kind,'biped',id);assert.equal(rig.arms,2);assert.equal(rig.legs,2);
 }
 const moth=companionRig(ROSTER.find(r=>r.id==='silkclasp'),2);
 assert.equal(moth.arms,4);assert.equal(moth.legs,2);
 const root=companionRig(ROSTER.find(r=>r.id==='zephyrfang'),2);assert.equal(root.legs,4);
 const flow=companionRig(ROSTER.find(r=>r.id==='runemoth'),2);assert.equal(flow.kind,'flow');assert.equal(flow.legs,0);assert.equal(flow.arms,0);
});
