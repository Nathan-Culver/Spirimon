// Mechanically pack authored front/rear cutouts; never synthesize artwork.
// Input is a private JSON manifest of image_gen source sheets and references.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {ROSTER} from '../roster.mjs';
import {BATTLE_BACK_ART} from '../battle-art.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const jobs=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const expected='zephyrfang silkclasp kestrelveil astraveil runemoth reinroot hollowbloom barrowgron basilgore onyxflare tundraglen'.split(' ').sort();
assert.deepEqual(jobs.map(j=>j.id).sort(),expected,'Only the eleven selected lineages may change');
const hash=b=>createHash('sha256').update(b).digest('hex');
const magick=(args,input)=>execFileSync('magick',args,{input,maxBuffer:64*1024*1024});
function decode(file){
 const [w,h]=magick([file,'-format','%w %h','info:']).toString().trim().split(' ').map(Number);
 return {w,h,data:magick([file,'-depth','8','RGBA:-'])};
}
function bounds(image,left=0,right=image.w,threshold=31){
 let l=right,t=image.h,r=left,b=0,count=0;
 for(let y=0;y<image.h;y++)for(let x=left;x<right;x++)if(image.data[(y*image.w+x)*4+3]>threshold){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);count++;}
 assert.ok(count>100,'Empty sprite zone');return {box:[l,t,r,b],count};
}
function region(image,[l,t,r,b]){
 const bytes=Buffer.alloc((r-l)*(b-t)*4);
 for(let y=t;y<b;y++)image.data.copy(bytes,(y-t)*(r-l)*4,(y*image.w+l)*4,(y*image.w+r)*4);
 return bytes;
}
function blit(atlas,pixels,w,h,x,y){
 for(let row=0;row<h;row++)pixels.copy(atlas,((y+row)*768+x)*4,row*w*4,(row+1)*w*4);
}
function split(image){
 // The authored views can cross the nominal midpoint. Find the actual empty
 // columns so a tail is never sliced merely because it crosses an equal half.
 const start=Math.floor(image.w*.4),end=Math.ceil(image.w*.6),runs=[];let begin=null;
 for(let x=start;x<=end;x++){
  let solid=false;if(x<end)for(let y=0;y<image.h&&!solid;y++)solid=image.data[(y*image.w+x)*4+3]>31;
  if(!solid&&x<end){if(begin===null)begin=x;}else if(begin!==null){if(x-begin>=3)runs.push([begin,x]);begin=null;}
 }
 assert.ok(runs.length,'No transparent separator between the two authored views');
 runs.sort((a,b)=>Math.abs((a[0]+a[1])/2-image.w/2)-Math.abs((b[0]+b[1])/2-image.w/2));
 return Math.floor((runs[0][0]+runs[0][1])/2);
}
const source=fs.readFileSync(path.join(root,'roster.mjs'),'utf8'),match=source.match(/const SOURCE_ROSTER=(\[.*?\]);/s);
const rows=JSON.parse(match[1]),plans=JSON.parse(fs.readFileSync(path.join(root,'roster-plan.json'),'utf8'));
const audit=JSON.parse(fs.readFileSync(path.join(root,'docs/rear-atlas-audit.json'),'utf8'));
const observations={
 zephyrfang:{bodyPlan:'rooted',limbs:{legs:4,arms:0,wings:0,tentacles:0},manipulators:0},
 silkclasp:{bodyPlan:'biped',limbs:{legs:2,arms:4,wings:2,tentacles:0},manipulators:4},
 kestrelveil:{bodyPlan:'quadruped',limbs:{legs:4,arms:0,wings:2,tentacles:0},manipulators:0},
 astraveil:{bodyPlan:'quadruped',limbs:{legs:4,arms:0,wings:0,tentacles:0},manipulators:0},
 runemoth:{bodyPlan:'amorphous',limbs:{legs:0,arms:0,wings:2,tentacles:0},manipulators:0},
 reinroot:{bodyPlan:'quadruped',limbs:{legs:4,arms:0,wings:0,tentacles:0},manipulators:0},
 hollowbloom:{bodyPlan:'biped',limbs:{legs:2,arms:2,wings:0,tentacles:0},manipulators:2},
 barrowgron:{bodyPlan:'biped',limbs:{legs:2,arms:2,wings:0,tentacles:0},manipulators:2},
 basilgore:{bodyPlan:'quadruped',limbs:{legs:4,arms:0,wings:0,tentacles:0},manipulators:0},
 onyxflare:{bodyPlan:'quadruped',limbs:{legs:4,arms:0,wings:0,tentacles:0},manipulators:0},
 tundraglen:{bodyPlan:'biped',limbs:{legs:2,arms:2,wings:0,tentacles:0},manipulators:2}
};
const report={revision:8,generator:'OpenAI image_gen',approvedForms:11,excludedForms:['Gelamour'],unchangedForms:[1,2],lineages:[]};
for(const job of jobs){
 const row=rows.find(r=>r.id===job.id),old=ROSTER.find(r=>r.id===job.id),image=decode(job.path),cut=split(image);
 const front=decode(path.join(root,row.atlas)),previousRear=BATTLE_BACK_ART[job.id],rear=decode(path.join(root,previousRear));
 assert.deepEqual([front.w,front.h,rear.w,rear.h],[768,256,768,256]);
 const prior=audit.records.find(r=>r.id===job.id),zoneStart=Math.floor((prior.forms[1].bounds[2]+prior.forms[2].bounds[0])/2);
 const frontBytes=Buffer.from(front.data),rearBytes=Buffer.from(rear.data);
 for(let y=0;y<256;y++){frontBytes.fill(0,(y*768+512)*4,(y*768+768)*4);rearBytes.fill(0,(y*768+zoneStart)*4,(y*768+768)*4);}
 const boxes=[],viewReports=[];
 for(const [index,left,right,target,start,width]of [[0,0,cut,frontBytes,512,256],[1,cut,image.w,rearBytes,zoneStart,768-zoneStart]]){
  const {box}=bounds(image,left,right);assert.ok(box[0]>left&&box[1]>0&&box[2]<right&&box[3]<image.h,job.id+' clipped source view '+index);
  const [l,t,r,b]=box,boxWithPadding=[Math.max(left,l-3),Math.max(0,t-3),Math.min(right,r+3),Math.min(image.h,b+3)];
  const [x0,y0,x1,y1]=boxWithPadding,scale=Math.min(232/(x1-x0),232/(y1-y0),(width-16)/(x1-x0));
  const w=Math.max(1,Math.round((x1-x0)*scale)),h=Math.max(1,Math.round((y1-y0)*scale));
  const resized=magick([job.path,'-crop',`${x1-x0}x${y1-y0}+${x0}+${y0}`,'+repage','-filter','Lanczos','-resize',`${w}x${h}!`,'-depth','8','RGBA:-']);
  blit(target,resized,w,h,start+Math.floor((width-w)/2),246-h);boxes.push(boxWithPadding);
  viewReports.push({view:index===0?'front':'rear',width:w,height:h});
 }
 const atlas=`./assets/roster/${job.id}-v8.webp`,rearAtlas=`./assets/battle-back-v8/${job.id}.webp`;
 for(const [name,data]of [[atlas,frontBytes],[rearAtlas,rearBytes]]){
  const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});
  magick(['-size','768x256','-depth','8','RGBA:-','-define','webp:lossless=true','-define','webp:exact=true',file],data);
 }
 const savedFront=decode(path.join(root,atlas)),savedRear=decode(path.join(root,rearAtlas));
 const unchanged=[];
 for(let f=0;f<2;f++){
  const box=[f*256,0,(f+1)*256,256];assert.deepEqual(region(front,box),region(savedFront,box),job.id+' changed an earlier front form');
  const [x,y,w,h]=prior.forms[f].frame,backBox=[x,y,x+w,y+h];assert.deepEqual(region(rear,backBox),region(savedRear,backBox),job.id+' changed an earlier rear form');
  unchanged.push({form:f+1,frontPixelsSha256:hash(region(savedFront,box)),rearPixelsSha256:hash(region(savedRear,backBox))});
 }
 const formAnatomy=structuredClone(old.formAnatomy||[old.anatomy,old.anatomy,old.anatomy]);
 Object.assign(formAnatomy[2],observations[job.id],{source:'image-analysis',confidence:.95,evidence:'approved-form3-v8',rigFromAnatomy:true});
 if(job.id==='kestrelveil')formAnatomy[2].traits=formAnatomy[2].traits.filter(t=>!['bone','talons'].includes(t));
 if(job.id==='silkclasp')formAnatomy[2].traits=[...new Set([...formAnatomy[2].traits,'wings'])];
 for(const record of [row,plans.find(p=>p.id===job.id)]){
  Object.assign(record,{atlas,artRevision:8,formAnatomy:structuredClone(formAnatomy),proceduralArt:false});
  if(record.formDescriptions)record.formDescriptions[2]=job.detail;
 }
 report.lineages.push({id:job.id,name:job.name,forms:[3],action:'revised',adjustment:job.detail,atlas,previousAtlas:old.atlas,
  atlasSha256:hash(fs.readFileSync(path.join(root,atlas))),rearAtlas,previousRearAtlas:previousRear,rearSha256:hash(fs.readFileSync(path.join(root,rearAtlas))),
  sourceFile:path.basename(job.path),sourceSha256:hash(fs.readFileSync(job.path)),referenceLibraryFileId:job.reference.library_file_id,referenceVersion:job.reference.current_version_number,
  referenceSha256:hash(fs.readFileSync(job.reference.workspace_path)),sourceBoxes:boxes,views:viewReports,unchangedFormsVerified:[1,2],unchangedPixels:unchanged,prompt:job.prompt});
 console.log(job.name+': front + rear packed; Forms 1 and 2 decoded pixels unchanged');
}
fs.writeFileSync(path.join(root,'roster.mjs'),source.replace(match[1],JSON.stringify(rows)));
fs.writeFileSync(path.join(root,'roster-plan.json'),JSON.stringify(plans,null,2)+'\n');
fs.writeFileSync(path.join(root,'docs/roster-art-review-v8.json'),JSON.stringify(report,null,2)+'\n');
