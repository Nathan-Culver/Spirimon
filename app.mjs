import * as BT from './battle-text.mjs';
import {subtypeCatalogHTML,subtypeNamesHTML,subtypePlannerHTML,subtypeOptionsHTML,subtypePreviewHTML} from './subtype-view.mjs';
import {visibleViewportBounds} from './visible-viewport.mjs';
import {fitDialoguePages,paintDialoguePage} from './dialogue-pages.mjs';
import {npcBattleSpriteHTML,renderNPCBattleSprites} from './npc-battle-sprites.mjs';
import * as HOME from './home-server-ui.mjs';
import {GENERATION_REVIEW} from './generation-review.mjs';
import {generationPrompt} from './generation-policy.mjs';
import {GENERATION_REFERENCES} from './generation-references.mjs';
import * as QOL from './qol.mjs';
import {techniqueMotion,encounterMusic} from './battle-presentation.mjs';
import {battlePose,BATTLE_EFFECT_MS} from './battle-sprite-animation.mjs';
import {followingCompanionFacing,followingCompanionFlip} from './companion-animation.mjs';
import {screenEffects,drawIllustratedEffect,drawEmitter,drawBattleFlash,prepareBattleEvents,warmTechniqueArtwork} from './battle-effects.mjs';
import * as TUTORIAL from './tutorials.mjs';
import {npcOpening,lineOfSight,guardPosition} from './npc-dialogue.mjs';
import {waitingEnemies,trainerCanTraverse} from './npc-world.mjs';
import {DIFFICULTIES,difficultyDescription} from './difficulty.mjs';
import {registerDomain,restoreDomainRegistry,discoverCustomDomain} from './domains.mjs';
import * as TP from './temple-philosophies.mjs';
import * as FC from './faction-campaigns.mjs';
import {LEGENDS,legendProfile,applyLegendArtwork} from './legendary-roster.mjs';
import {nativeSaveAPI,readNativeJourney} from './native-save.mjs';
import {regionalLegendSite} from './legend-sites.mjs';
import {battleRewards,participantRewards} from './battle-rewards.mjs';
import {decodeSavePayload,readLinkedSave,writeLinkedSave,selectStartupSave} from './save-files.mjs';
import {createBattleSession} from './battle-session.mjs';
import {createBattleView} from './battle-view.mjs';
import {DAMAGE_NUMBER_MS,drawDamageNumbers} from './damage-numbers.mjs';
import {SACRED_ASSETS,drawCaveEntrance} from './sacred-art.mjs';
import {battleStageLayout} from './battle-layout.mjs';
import {drawDungeonAtlasTile,drawDungeonProp,dungeonArtworkReady,dungeonFeatureSprite,dungeonDecoration,drawDungeonLight} from './dungeon-atlas.mjs';
import {updateMapCamera,movementProgress} from './map-camera.mjs';
import {sceneryDepth,caveFootprint,caveRimBlocked} from './scenery.mjs';
import * as SE from './spiritual-energy.mjs';
import * as ST from './support-techniques.mjs';
import * as SW from './spiritual-world.mjs';
import * as CO from './cooperative-techniques.mjs';
import * as RT from './realtime-combat.mjs';
import {sealingGestureChoice} from './sealing-gesture.mjs';
import * as CP from './classification-passives.mjs';
import {realTimeStatusHTML,seconds,damageDelayLabels} from './realtime-ui.mjs';
import {completeProceduralSpecies,acceptGeneratedArtwork,atlasSprites} from './creature-browser.mjs';
import {syncCapabilities,applyVisualObservation,applyLineageObservations,individualSpecies,fieldCapabilityAvailable} from './anatomy.mjs';
import {certifyRenderedAnatomy} from './creature-visuals.mjs';
import * as BAI from './battle-ai.mjs';
import {companionSize,canSteed,canWaterMount,drawMounted} from './steed.mjs';
import {drawFieldAnimation,drawSwimming,drawWaterMount} from './field-animations.mjs';
import * as Q from './equipment.mjs';
import * as AI from './ai-providers.mjs';
import {transformSpirit,transformationActive} from './transformation.mjs';
import * as O from './offerings.mjs';
import {audio} from './audio.mjs';
import {ROSTER,ART} from './roster.mjs';
import * as DEX from './spiridex.mjs';
import {spiridexPage,spiridexDetail} from './spiridex-view.mjs';
import {preloadImages,readyImage} from './asset-loader.mjs';
import {MYSTERY_STATIC,MYSTERY_WALK} from './placeholder-art.mjs';
import * as W from './world.mjs';
import * as E from './engine.mjs';
import * as A from './adventure-systems.mjs';
import * as EP from './environment-puzzles.mjs';
import {periodicDamage} from './classification-status.mjs';
import {drawInteriorScene,INTERIOR_ATLAS,MATERIAL_ATLAS,TOWN_ATLAS} from './interior-assets.mjs';
import {drawTechnique} from './move-animations.mjs';
import {creatureArtworkSource,damageNumberAnchor,drawSpirit,drawBattleSpirit,drawCompanion,drawAspectAura,drawPerson,drawTile,drawBuilding,drawTownDecor,drawTree,drawWell,drawTownBuilding,drawTownFeatures,renderSpiritCanvases} from './sprites.mjs';
const $=q=>document.querySelector(q);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const action=(name,label,value='',cls='btn')=>'<button class="'+cls+'" data-action="'+name+'" data-value="'+esc(value)+'">'+label+'</button>';
const chip=type=>'<span class="chip type-chip" style="--type:'+E.COLORS[type]+'">'+esc(type)+'</span>';
const sprite=(sp,form=0,size=128,individual=null)=>'<canvas width="'+size+'" height="'+size+'" data-species="'+esc(sp.id)+'" data-form="'+form+'" data-aspect="'+esc(individual?.aspect||'Natural')+'" data-radiant="'+(individual?.rareVariant?'true':'false')+'" role="img" aria-label="'+esc(sp.forms[form])+'"></canvas>';
const libraryDirty=new Set();
let fieldAnimation=null,spiritMoveReturn=null;
const dexView={search:'',status:'all',type:'all',page:0};let dexReturnId=null;
function animateField(kind,x,y,duration=620){fieldAnimation={kind,x,y,start:performance.now(),duration};}
let db,s,library={},view='explore',battle=null,selectedMove=0,movePreviewKey=null,style='normal',commit=.5,modal=null,toastTimer,saveTimer,keys=new Set(),lastStep=0,lastTime=performance.now(),ritual=null,queue=[],busy=false,aiStatus=null,starterChoices=[],starterBase='Beast',search='',filter='all',loaded=false,mapCamera=null,walkAnim=null,companionTrail=[],queuedStep=null,running=false,actionBusy=false,battleMode='main';
const battleSession=createBattleSession({getBattle:()=>battle,getState:()=>s,party,spOf,persistentEnemySealer});
const battleView=createBattleView({getBattle:()=>battle,getState:()=>s,getMode:()=>battleMode,realTimeContext,spOf,battleMoves,sealButtonHTML,xpHTML,party,activeBattleAlly,esc,action});
const PLAYTEST=new URLSearchParams(location.search).has('playtest');
const PLAYTEST_KEY=(new URLSearchParams(location.search).get('playtest')||'').replace(/[^a-z0-9-]/gi,'').slice(0,40);
const DB_NAME=PLAYTEST?'spirimon-playtest-v1'+(PLAYTEST_KEY?'-'+PLAYTEST_KEY:''):'spirimon-v1';
function openDB(){return new Promise((resolve,reject)=>{
 let settled=false,req;
 const finish=(error,value)=>{if(settled){if(value)value.close();return;}settled=true;clearTimeout(timer);error?reject(error):resolve(value);};
 const timer=setTimeout(()=>finish(new Error('Browser save storage did not respond. Close other Spirimon tabs, then retry. Your save has not been changed.')),10000);
 try{req=indexedDB.open(DB_NAME,1);}catch(error){finish(error);return;}
 req.onupgradeneeded=()=>{if(settled){req.transaction.abort();return;}req.result.createObjectStore('saves');req.result.createObjectStore('library',{keyPath:'id'});};
 req.onsuccess=()=>finish(null,req.result);
 req.onerror=()=>finish(req.error||new Error('Browser save storage could not open.'));
 req.onblocked=()=>startupStatus('Waiting for another Spirimon tab to release save storage…');
});}
function dbRead(store,method,key){return new Promise((resolve,reject)=>{
 let settled=false;
 const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve(value);};
 const timer=setTimeout(()=>finish(new Error('Reading your saved journey timed out. Close other Spirimon tabs, then retry. Your save has not been changed.')),10000);
 try{const tx=db.transaction(store),os=tx.objectStore(store),req=method==='getAll'?os.getAll():os.get(key);
 req.onsuccess=()=>finish(null,req.result);req.onerror=()=>finish(req.error||new Error('Saved journey could not be read.'));
 tx.onabort=()=>finish(tx.error||new Error('Saved journey read was interrupted.'));tx.onerror=()=>finish(tx.error||new Error('Saved journey could not be read.'));
 }catch(error){finish(error);}
});}
function dbGet(store,key){return db?dbRead(store,'get',key):Promise.resolve(volatileStores[store].get(key));}
function dbAll(store){return db?dbRead(store,'getAll'):Promise.resolve([...volatileStores[store].values()]);}
function dbPut(store,value,key){if(!db){volatileStores[store].set(key??value.id,value);return Promise.resolve();}return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite'),os=tx.objectStore(store);key===undefined?os.put(value):os.put(value,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
let deviceSaveHandle=null,deviceWriteBusy=false,deviceWritePending=false,deviceSaveBlocked=false,startupSaveWarning=null,nativeSaveLinked=false;
const volatileStores={saves:new Map(),library:new Map()};
function savePayload(){return{format:'spirimon-backup',version:E.VERSION,exportedAt:new Date().toISOString(),save:{...s,battle,generationQueue:queue},library:Object.values(library)};}
async function writeDeviceSave(){
 if((!deviceSaveHandle&&!nativeSaveLinked)||deviceSaveBlocked||deviceWriteBusy){if(deviceWriteBusy)deviceWritePending=true;return false;}
 deviceWriteBusy=true;
 try{if(nativeSaveLinked)return !!(await nativeSaveAPI().write({text:JSON.stringify(savePayload())})).saved;return await writeLinkedSave(deviceSaveHandle,savePayload());}
 catch(error){console.warn('Device save failed',error);return false;}
 finally{deviceWriteBusy=false;if(deviceWritePending){deviceWritePending=false;void writeDeviceSave();}}
}
async function chooseDeviceSave(){
 const native=nativeSaveAPI();
 if(native){
  const previousBlock=deviceSaveBlocked;deviceSaveBlocked=true;
  try{const selected=await native.choose();if(selected.cancelled){deviceSaveBlocked=previousBlock;return;}
   const existing=await native.read();if(existing.exists){const data=decodeSavePayload(existing.text);if(s)await dbPut('saves',structuredClone(s),'before-device-load');await applySavePayload(data);}
   if(!s)throw Error('This folder has no saved journey. Choose the folder containing your save.');
   nativeSaveLinked=true;deviceSaveBlocked=false;await writeDeviceSave();toast('Device folder linked. Your journey loads from this file and saves automatically.');
  }catch(error){toast('Device file paused: '+error.message);}
  return;
 }
 if(!('showSaveFilePicker'in window)&&!('showDirectoryPicker'in window)){toast('This browser cannot link a folder for automatic saving. Use Export backup to save a file on your device.');return;}
 try{
  const handle='showDirectoryPicker'in window?await window.showDirectoryPicker({mode:'readwrite'}):await window.showSaveFilePicker({suggestedName:'spirimon-save.json',types:[{description:'Spirimon save',accept:{'application/json':['.json']}}]});
  if(await handle.requestPermission({mode:'readwrite'})!=='granted')return;
  let existing=null;
  try{const file=handle.kind==='directory'?await handle.getFileHandle('spirimon-save.json'):handle,contents=await file.getFile();if(contents.size)existing=decodeSavePayload(await contents.text());}
  catch(error){if(error.name!=='NotFoundError')throw error;}
  if(existing){await dbPut('saves',structuredClone(s),'before-device-load');await applySavePayload(existing);}
  deviceSaveHandle=handle;deviceSaveBlocked=false;await dbPut('saves',handle,'device-file-handle');
  if(await writeDeviceSave())toast(existing?'Existing device journey loaded. Automatic file saving enabled.':'Device save linked. Automatic file saving enabled.');
  else toast('File selected, but writing failed. Browser recovery remains available.');
 }catch(error){if(error.name!=='AbortError')toast('Cannot link save file: '+error.message);}
}
async function restoreDeviceSaveHandle(){try{const handle=await dbGet('saves','device-file-handle');if(handle?.kind==='file'||handle?.kind==='directory')deviceSaveHandle=handle;}catch(err){console.warn('Cannot restore file permission',err);}}
async function loadInitialJourney(){
 const native=nativeSaveAPI();window.spirimonCanReconnectSave=!!native;let nativeInitial=null,nativeError=null;
 if(native){try{nativeSaveLinked=!!(await native.status()).linked;if(nativeSaveLinked)nativeInitial=await readNativeJourney(native);}catch(error){nativeError=error;}}
 try{db=await openDB();}catch(error){if(!nativeInitial)throw error;db=null;}
 if(nativeInitial)return {...nativeInitial.payload,source:nativeInitial.source,warning:nativeInitial.warning};
 await restoreDeviceSaveHandle();window.spirimonCanReconnectSave=!!deviceSaveHandle||!!native;
 const initial=await selectStartupSave({handle:deviceSaveHandle,readBrowser:async()=>({save:await dbGet('saves','main'),library:await dbAll('library')})});
 if(nativeError){if(!initial.save)throw nativeError;return {...initial,source:'recovery',writeBlocked:true,warning:'Device file could not load: '+nativeError.message+' Browser recovery opened; file writing is paused.'};}
 return initial;
}
window.spirimonReconnectSave=async()=>{try{if(nativeSaveAPI()){await chooseDeviceSave();if(nativeSaveLinked&&!deviceSaveBlocked)location.reload();}else if(deviceSaveHandle&&await deviceSaveHandle.requestPermission({mode:'readwrite'})==='granted')location.reload();}catch(error){toast(error.message);}};
async function persist(){
 if(!loaded||persisting)return;persisting=true;saveError='';const previousSuccess=s.lastSuccessfulSave,previousLast=s.lastSave;let recoverySaved=false,wrote=false;
 try{DEX.syncSpiridex(s);s.battle=battle;s.generationQueue=queue;wrote=await writeDeviceSave();fileSaveFailed=!!(deviceSaveHandle||nativeSaveLinked)&&!wrote;s.lastSuccessfulSave=Date.now();s.lastSave=s.lastSuccessfulSave;if(wrote)s.lastDeviceSave=s.lastSuccessfulSave;
 await dbPut('saves',structuredClone(s),'main');recoverySaved=true;for(const id of [...libraryDirty]){await dbPut('library',structuredClone(library[id]));libraryDirty.delete(id);}
 if(!lastRecoveryAt||Date.now()-lastRecoveryAt>=300000){const ring=(await dbGet('saves','recovery-ring'))||[];ring.unshift({id:'recovery-'+Date.now(),at:Date.now(),save:structuredClone(s)});await dbPut('saves',ring.slice(0,5),'recovery-ring');lastRecoveryAt=Date.now();}
 const status=$('#save-status');if(status)status.innerHTML='<i></i> '+(wrote?'Saved to device file':fileSaveFailed||deviceSaveBlocked?'Browser recovery · reconnect device file':'Browser recovery saved');
 }catch(err){if(!recoverySaved&&!wrote){s.lastSuccessfulSave=previousSuccess;s.lastSave=previousLast;}saveError='Save failed · export a backup';const status=$('#save-status');if(status)status.textContent=saveError;console.error(err);}finally{persisting=false;refreshSaveFeedback();}
}

function save(){DEX.syncSpiridex(s);clearTimeout(saveTimer);const status=$('#save-status');if(status)status.textContent='Saving…';saveTimer=setTimeout(persist,350);}
function register(sp){E.refreshTechniques(sp);s.species[sp.id]=sp;library[sp.id]=sp;libraryDirty.add(sp.id);globalThis.spirimonSpecies=s.species;return sp;}
function toast(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
function note(msg){s.notes.unshift(msg);s.notes=s.notes.slice(0,100);save();}
const DAY_MS=35*60000,NIGHT_MS=25*60000,DAY_CYCLE_MS=DAY_MS+NIGHT_MS;
function isNight(){return !!s.cave||(s.playTime||0)%DAY_CYCLE_MS>=DAY_MS;}
function mapWeather(){
 const reg=currentRegion(),phase=Math.floor((s.playTime||0)/(7*60000)),v=E.hash(s.seed,'weather',reg.key,phase)%1000;
 const kind=v<330?'rain':v<405?'snow':v<505?'wind':v<560?'heat':v<670?'fog':'clear';
 const h=E.hash(s.seed,'weather-options',reg.key,phase);
 return {kind,wind:kind==='wind'||((kind==='rain'||kind==='snow')&&h%3===0),lightning:(kind==='rain'||kind==='snow')&&Math.floor(h/7)%6===0,hail:kind==='rain'&&Math.floor(h/19)%8===0,heavy:kind==='snow'&&Math.floor(h/31)%3===0,phase};
}
function drawAtmosphere(ctx,width,height,time){
 const weather=mapWeather(),night=isNight();
 ctx.save();
 if(weather.kind==='snow'&&weather.heavy){ctx.fillStyle='#e8f2f54d';ctx.fillRect(0,0,width,height);}
 if(night){ctx.fillStyle='#06152c99';ctx.fillRect(0,0,width,height);}else{const cycle=(s.playTime||0)%DAY_CYCLE_MS;if(cycle>DAY_MS-180000){ctx.fillStyle='#c86e3629';ctx.fillRect(0,0,width,height);}}
 if(weather.kind==='heat'){ctx.fillStyle='#e9923326';ctx.fillRect(0,0,width,height);}
 if(weather.kind==='fog'){ctx.fillStyle='#cbd8d2a0';ctx.fillRect(0,0,width,height);for(let i=0;i<9;i++){ctx.fillStyle='#edf3e936';ctx.fillRect((i*127+time*.009)%(width+120)-120,(i*71)%height,140,24);}}
 if(weather.kind==='rain'||weather.kind==='snow'){
 const snow=weather.kind==='snow',count=snow?(weather.heavy?165:85):180;
 ctx.strokeStyle=snow?'#f8fcffcc':'#a8d4ed99';ctx.fillStyle='#f5faffdf';ctx.lineWidth=1;
 for(let i=0;i<count;i++){const x=(i*71+time*(snow?.012:(weather.wind?.15:.05)))%width,y=(i*131+time*(snow?.025:.16))%height;if(snow)ctx.fillRect(x,y,weather.heavy?3:2,weather.heavy?3:2);else{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(weather.wind?9:3),y+11);ctx.stroke();}}
 if(weather.hail){ctx.fillStyle='#f7fcff';for(let i=0;i<55;i++)ctx.fillRect((i*97+time*.12)%width,(i*79+time*.22)%height,3,3);}
 }
 if(weather.kind==='wind'||weather.wind){ctx.strokeStyle='#dbece76b';for(let i=0;i<18;i++){const x=(i*113+time*.12)%width,y=(i*57)%height;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+25,y-3);ctx.stroke();}}
 if(weather.lightning&&time%11000<110){audio.thunder?.(Math.floor(time/11000));ctx.fillStyle='#e9f5ffae';ctx.fillRect(0,0,width,height);}
 ctx.restore();
 const badge=document.querySelector('#map-atmosphere')||document.createElement('div');
 if(!badge.id){badge.id='map-atmosphere';badge.className='map-atmosphere';document.querySelector('.map-location')?.appendChild(badge);}
 const label={rain:'Rain',snow:weather.heavy?'Heavy snow':'Snow',wind:'High winds',heat:'Heat wave',fog:'Heavy fog',clear:'Clear'}[weather.kind];
 const text=(night?'🌙 Night':'☀ Day')+' · '+label+(weather.lightning?' ⚡':'')+(weather.hail?' Hail':'')+(weather.wind&&weather.kind!=='wind'?' Gusts':'');
 if(badge.textContent!==text)badge.textContent=text;
}
function currentRegion(){const c=E.coord(s.player.x,s.player.y);return s.regions[c.cx+','+c.cy]||E.region(s.seed,c.cx,c.cy);}
function safe(){if(battle||s.cave)return false;if(s.interior||SW.nearbyShrine(s))return true;const c=E.coord(s.player.x,s.player.y);return currentRegion().town&&Math.abs(c.lx-24)<10&&Math.abs(c.ly-18)<8;}
function party(){return (battle?.allowedAllies||s.party).map(id=>s.spirits.find(i=>i.id===id)).filter(Boolean);}
function lead(){const q=SE.ensureSealer(s);return party().find(i=>i.id===q.leadId&&i.hp>0)||party().find(i=>i.hp>0);}
function spOf(i){E.ensureIndividualPassives(s.species[i.species],i);const sp=individualSpecies(s.species[i.species],i),equipped=i.moveIds?{...sp,moves:E.equippedMoves(i,sp)}:sp;E.migrateResources(i,equipped);return equipped;}
function activeBattleAlly(){const ids=battle?.multi?.allies||[battle?.ally];return s.spirits.find(i=>i.id===(battle?.controlledAlly||battle?.ally)&&i.hp>0&&ids.includes(i.id))||s.spirits.find(i=>ids.includes(i.id)&&i.hp>0)||s.spirits.find(i=>i.id===battle?.ally);}
function battleMoves(i){const sp=spOf(i);if(i.pendingMove)return [i.pendingMove];if(i.lockedMove&&E.canUseMove(i,sp,i.lockedMove))return [i.lockedMove];const moves=E.equippedMoves(i,sp);return moves.some(m=>E.canUseMove(i,sp,m,battle?(['self','ally','allAllies'].includes(E.moveTarget(m))?sp:spOf(battle.multi?.enemies?.[battle.enemyTargetSelection||0]||battle.enemy)):null))?moves:[{...E.STRUGGLE,type:sp.base}];}
function leadSwimmer(){const unit=party().find(i=>i.id===s.sealer?.leadId&&i.hp>0);return unit&&fieldCapabilityAvailable(spOf(unit),'swim',unit)&&canWaterMount(spOf(unit),unit.appearance)?unit:null;}
function swimmingAt(x,y){return !s.cave&&!s.interior&&E.tile(s.seed,Math.round(x),Math.round(y))==='water';}
function leadSteed(){const unit=party().find(i=>i.id===s.sealer?.leadId&&i.hp>0);return unit&&fieldCapabilityAvailable(spOf(unit),'steed',unit)?unit:null;}
function toggleSteed(){if(battle||modal||s.cave||s.interior||view!=='explore'||swimmingAt(s.player.x,s.player.y))return;
 if(s.mountedSteed){s.mountedSteed=null;companionTrail.length=0;save();render();return;}
 const unit=leadSteed();if(!unit)return toast('Your lead Spirimon cannot safely carry a rider in this form.');
 if(!fieldRelease('steed','traverse:steed'))return toast('Not enough Spiritual Energy to manifest your mount.');s.mountedSteed=unit.id;animateField('steed',s.player.x,s.player.y);companionTrail.length=0;walkAnim=null;queuedStep=null;save();render();
}
function validSteed(){const unit=leadSteed();if(!unit||s.mountedSteed!==unit.id){s.mountedSteed=null;return null;}return unit;}
function fieldCapability(kind){if(kind==='steed')return !!leadSteed();return party().filter(i=>i.hp>0).some(i=>fieldCapabilityAvailable(spOf(i),kind,i));}
function fieldSkill(kind){return fieldCapability(kind);}
function abilityReady(kind){return fieldCapability(kind);}
function visitedSettlements(){const places=new Map();for(const reg of Object.values(s.regions).filter(r=>r.visited&&r.town)){const key=reg.settlementKey||reg.key;if(!places.has(key)||reg.key===key)places.set(key,reg);}return [...places.values()];}
function fieldTravel(kind,key){
 if(battle||s.interior)return toast('Field travel is unavailable here.');
 if(s.cave&&kind!=='dig')return toast('Reach the surface before using this travel capability.');
 if(!fieldSkill(kind))return toast('No attuned Spirimon can use '+kind+'.');
 const towns=visitedSettlements(),destination=kind==='dig'?(towns.find(r=>r.key===s.lastTown)||towns[0]):s.regions[key];
 if(!destination?.visited||!destination.town)return toast('Choose a previously visited town.');
 if(!fieldRelease(kind,'travel:'+kind))return toast('Not enough Energy to release a capable Spirimon.');
 if(s.cave)delete s.cave;s.player.x=destination.cx*48+24;s.player.y=destination.cy*36+18;
 walkAnim=null;queuedStep=null;companionTrail.length=0;animateField(kind,s.player.x,s.player.y,850);discoverRegion();save();render();toast('Your Spirimon carries you to '+destination.name+'.');
}
function fieldMenu(){const options=['fly','teleport','dig','swim','push','cleave','crush','steed'].map(k=>'<p><b>'+k.toUpperCase()+'</b> · '+((['push','cleave','crush'].includes(k)?fieldCapability(k):fieldSkill(k))?'Ready':'No eligible Spirimon')+'</p>');const towns=visitedSettlements();showModal('Spirimon field abilities.',options.join('')+action('field-ritual-menu','Cooperative field rituals')+'<div class="btn-row">'+(fieldSkill('dig')?action('field-use','Dig · Return to town','dig'):'')+'<span>Swim · Enter water to swim yourself (one-quarter walking speed; double encounters), or ride your capable lead Spirimon.</span>'+(leadSteed()?action('steed-toggle',s.mountedSteed?'Dismount':'Mount lead Spirimon','','btn primary'):'')+'</div><p>Fly or Teleport to a visited town:</p><div class="btn-row">'+towns.flatMap(t=>['fly','teleport'].filter(fieldSkill).map(k=>action('field-use',k.toUpperCase()+' · '+esc(t.name),k+':'+t.key))).join('')+'</div>');}
function speciesFor(reg,r){
 const base=E.pick(reg.biome.types,r),alter=E.pick(E.TYPES.filter(t=>t!==base),r);
 const finished=Object.values(library).filter(p=>!p.legendary&&hasFinishedArtwork(p));
 const pair=finished.filter(p=>p.base===base&&p.alter===alter),sameBase=finished.filter(p=>p.base===base),biome=finished.filter(p=>reg.biome.types.includes(p.base));
 const pool=pair.length?pair:sameBase.length?sameBase:biome.length?biome:finished;
 if(!pool.length)throw Error('No completed Spirimon artwork is available.');
 const known=pool.filter(p=>s.seen.includes(p.id)),familiar=known.length&&r()<.9;
 // New designs stay in the generation queue until all three images are finished.
 if(s.settings.aiEnabled&&(!pair.length||!familiar))queueFresh(reg,r);
 const undiscovered=pool.filter(p=>!s.seen.includes(p.id));return register(E.pick(familiar?known:undiscovered.length?undiscovered:pool,r));
}
function roamerArtworkReady(roamer){return !!(roamer?.active&&hasFinishedArtwork(s.species[roamer.ind?.species]));}

function equipWildItem(ind,sp){E.applyUnitDifficulty(ind,sp,s.settings?.difficulty||'normal','enemy');if(!Q.heldEquipment(ind)&&E.hash(ind.id,'wild-held')%100<12){ind.heldItem=Q.generateHeldItem(s.seed+'|wild-item|'+ind.id,{level:ind.level,eligibleFor:sp,source:'Wild Spirimon'});E.heal(ind,sp);}return ind;}
function ensureRegion(cx,cy){const reg=E.region(s.seed,cx,cy);if(s.regions[reg.key])return s.regions[reg.key];Object.assign(reg,E.encounterRange(s.seed,cx,cy,s.townsVisited?.length||0));reg.danger=reg.minLevel;const r=E.rng(E.hash(s.seed,'ecosystem',cx,cy));s.regions[reg.key]={...reg,visited:false};const roam=[];for(let n=0;n<7;n++){const sp=speciesFor(reg,r);let x,y;for(let k=0;k<100;k++){x=cx*48+4+Math.floor(r()*40);y=cy*36+4+Math.floor(r()*28);const c=E.coord(x,y);if(E.walkable(E.tile(s.seed,x,y),reg.waterArea)&&(!reg.town||Math.abs(c.lx-24)>10||Math.abs(c.ly-18)>8))break;}const form=E.rollForm(r),level=E.encounterLevel(reg,r);const ind=equipWildItem(E.heal(E.makeIndividual(sp,level,form,r),sp),sp);roam.push({id:'r-'+reg.key+'-'+n,x,y,ind,active:true});}if(cx===0&&cy===0&&roam.length){roam[0].x=34;roam[0].y=18;}s.roamers[reg.key]=roam;return reg;}
function spawnRegionLoot(reg){s.drops??=[];const key='loot-'+reg.key;s.regionLoot??={};if(s.regionLoot[key])return;s.regionLoot[key]=true;if(E.hash(s.seed,'region-loot-roll',reg.key)%100>=5)return;const r=E.rng(E.hash(s.seed,'region-loot-position',reg.key));for(let attempt=0;attempt<90;attempt++){const x=reg.cx*48+3+Math.floor(r()*42),y=reg.cy*36+3+Math.floor(r()*30),tile=E.tile(s.seed,x,y),c=E.coord(x,y);if(!E.walkable(tile)||reg.town&&Math.abs(c.lx-24)<12&&Math.abs(c.ly-18)<10)continue;const items={};const choices=['seals','offerings','tonics','ethers'];items[choices[Math.floor(r()*choices.length)]]=1+Math.floor(r()*2);s.drops.push({x,y,items,worldLoot:true,heldSeed:s.seed+'|cache|'+reg.key,heldEvent:'cache-item-'+reg.key,heldLevel:reg.danger});note('A hidden supply cache can be found somewhere in '+reg.name+'.');break;}}
function discoverRegion(){SW.rememberShrineVisit(s);rememberVisibleShrines();const c=E.coord(s.player.x,s.player.y);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)ensureRegion(c.cx+dx,c.cy+dy);const reg=s.regions[c.cx+','+c.cy];if(!reg.visited){reg.visited=true;SE.gainSealerXP(s,20,'region:'+reg.key);spawnRegionLoot(reg);if(reg.town&&reg.key!=='0,0'){s.townsVisited??=[];const settlementKey=reg.settlementKey||reg.key;if(!s.townsVisited.includes(settlementKey))s.townsVisited.push(settlementKey);}note('Discovered '+reg.name+' in '+reg.biome.name+'.');for(const q of E.questTemplates()){const record=questState()[q.id];if(record&&typeof record==='object')s.questLog[q.id]=E.advanceQuest(s,q,record);}toast(reg.name+' · '+reg.biome.name);}save();}
function discover(sp,form=0){const first=!(s.seen||[]).includes(sp.id),changed=DEX.recordSpiridexEncounter(s,sp,form,currentRegion().name);if(first){const newDomain=discoverCustomDomain(s,sp,E.rng(E.hash(s.seed,sp.id,'new-domain')));if(newDomain){E.refreshTechniques(sp);register(sp);note('New Domain discovered: '+newDomain.name+'.');}const pair=sp.base+'>'+sp.alter;s.history??={};s.history[pair]??=[];if(!s.history[pair].includes(sp.id))s.history[pair].push(sp.id);note('Encountered '+sp.forms[form]+' ('+sp.base+' → '+sp.alter+').');}else if(changed)save();}
const npcWander=new Map();
function townNPCs(cx,cy){return [...E.npcs(s.seed,cx,cy),...waitingEnemies(s,cx,cy)].map(n=>{const state=npcWander.get(n.id);return state?{...n,x:state.x,y:state.y,face:state.face||'down',walk:state.walk}:n;});}
function wanderNPCs(now){if(s.interior||s.cave||modal||battle||view!=='explore')return;const p=E.coord(s.player.x,s.player.y),camera=document.querySelector('#world'),cw=camera?.width||480,ch=camera?.height||320,halfX=Math.ceil(cw/64)+6,halfY=Math.ceil(ch/64)+6;for(let cy=Math.floor((s.player.y-halfY)/36);cy<=Math.floor((s.player.y+halfY)/36);cy++)for(let cx=Math.floor((s.player.x-halfX)/48);cx<=Math.floor((s.player.x+halfX)/48);cx++){const group=townNPCs(cx,cy);for(const n of group){if(['villain','trainer'].includes(n.role)&&(s.npcBattles?.[n.id]?.defeated||challengerApproach?.npcId===n.id))continue;if(Math.abs(n.x-s.player.x)>halfX+3||Math.abs(n.y-s.player.y)>halfY+3)continue;let state=npcWander.get(n.id);if(!state){state={x:n.x,y:n.y,homeX:n.x,homeY:n.y,face:n.face||'down',next:now+4500+Math.random()*6000,walk:null};npcWander.set(n.id,state);}state.homeX??=state.x;state.homeY??=state.y;if(now<state.next)continue;state.next=now+6000+Math.random()*9000;if(Math.random()<.35)continue;const dirs=[[0,1],[1,0],[-1,0],[0,-1]],d=dirs[Math.floor(Math.random()*dirs.length)],nx=state.x+d[0],ny=state.y+d[1];if(Math.abs(nx-state.homeX)>3||Math.abs(ny-state.homeY)>3||!trainerCanTraverse(E.tile(s.seed,nx,ny),n.swimming)||n.patrolKind==='route'&&E.tile(s.seed,nx,ny)!=='path'||E.coord(nx,ny).cx!==cx||E.coord(nx,ny).cy!==cy||buildingSpriteBlocked(nx,ny)||(nx===s.player.x&&ny===s.player.y)||group.some(other=>other.id!==n.id&&other.x===nx&&other.y===ny)||(s.roamers[cx+','+cy]||[]).some(r=>r.active&&r.x===nx&&r.y===ny)||W.buildings(cx,cy,s.seed).some(b=>b.doorX===nx&&b.doorY===ny))continue;state.walk={x:state.x,y:state.y,start:now,duration:450};state.face=d[0]<0?'left':d[0]>0?'right':d[1]<0?'up':'down';state.x=nx;state.y=ny;}}}
function nearbyNPC(){if(s.interior)return W.roomNPCs(s.interior).find(n=>Math.abs(n.x-s.interior.x)+Math.abs(n.y-s.interior.y)<=1);const c=E.coord(s.player.x,s.player.y);return [c,[{cx:c.cx-1,cy:c.cy},{cx:c.cx+1,cy:c.cy},{cx:c.cx,cy:c.cy-1},{cx:c.cx,cy:c.cy+1}]].flatMap(v=>Array.isArray(v)?v:[v]).flatMap(region=>townNPCs(region.cx,region.cy)).find(n=>Math.abs(n.x-s.player.x)+Math.abs(n.y-s.player.y)===1);}
function nearbyRoamer(){if(s.interior)return null;const c=E.coord(s.player.x,s.player.y);return(s.roamers[c.cx+','+c.cy]||[]).filter(n=>roamerArtworkReady(n)&&Math.abs(n.x-s.player.x)+Math.abs(n.y-s.player.y)<=2).sort((a,b)=>(Math.abs(a.x-s.player.x)+Math.abs(a.y-s.player.y))-(Math.abs(b.x-s.player.x)+Math.abs(b.y-s.player.y)))[0];}
function removeRoamer(id){for(const group of Object.values(s.roamers)){const r=group.find(x=>x.id===id);if(r)r.active=false;}}
function hint(){if(s.cave?.temple)return TP.trialObjective(s,s.cave);if(!battle&&!s.cave&&!s.interior&&s.factionCampaigns&&FC.nearbySite(s))return 'E · Enter faction compound';if(!battle&&SW.nearbyShrine(s))return 'E · Shrine communion · Spiritual instruction';if(s.cave?.faction)return FC.CHAPTERS[s.cave.level]+' · '+FC.objective(s,s.cave.faction,s.cave.level);if(s.cave)return 'Night · Explore the cave and locate its exits';if(caveEntranceHere())return 'E · Enter cave';if(!s.starter)return'Your first bond awaits at the guild';if(!s.cave&&!s.interior){const p=E.coord(s.player.x,s.player.y),b=E.region(s.seed,p.cx,p.cy).town&&W.buildings(p.cx,p.cy,s.seed).find(b=>b.doorX===s.player.x&&b.doorY+1===s.player.y);if(b)return'↑ / E · Enter '+b.name;}const n=nearbyNPC();if(n)return'E · Talk to '+n.name;const r=nearbyRoamer();if(r)return'E · Approach '+spOf(r.ind).forms[r.ind.appearance];if(s.drops.some(d=>d.x===s.player.x&&d.y===s.player.y))return'E · Retrieve your dropped supplies';return safe()?'A safe place · Rest, train, and attune':'The wild is calling · Follow a trail';}
function xpHTML(ind){if(!ind||!s.spirits.some(i=>i.id===ind.id))return '';const max=Math.max(1,ind.level*18),xp=Math.max(0,ind.xp||0),pct=Math.min(100,xp/max*100);return '<div class="xp-meter" role="progressbar" aria-label="Experience to next level" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+Math.min(xp,max)+'"><i style="width:'+pct+'%"></i></div><div class="health-label xp-label"><span>XP'+('')+'</span><span>'+(xp+' / '+max)+'</span></div>';}
function hpHTML(ind,sp){const st=E.stats(ind,sp),max=st.hp,pct=Math.max(0,ind.hp/max*100),stamina=ind.pp??st.pp,willpower=ind.willpower??st.willpower;return '<div class="health '+(pct<25?'critical':pct<50?'low':'')+'"><i style="width:'+pct+'%"></i></div><div class="health-label"><span>'+(ind.status?esc(ind.status.toUpperCase()):'HP')+'</span><span>'+ind.hp+' / '+max+'</span></div><div class="pp-meter"><i style="width:'+Math.min(100,(st.pp?stamina/st.pp*100:0))+'%"></i></div><div class="health-label"><span>STAMINA</span><span>'+stamina+' / '+st.pp+'</span></div><div class="willpower-meter"><i style="width:'+Math.min(100,(st.willpower?willpower/st.willpower*100:0))+'%"></i></div><div class="health-label willpower-label"><span>WILLPOWER</span><span>'+willpower+' / '+st.willpower+'</span></div>'+xpHTML(ind);}

function partyHTML(){const members=party();return'<section class="panel party-panel"><div class="section-label">ATTUNED SPIRIMON <small>'+members.length+' / 6</small></div><div class="party-list">'+members.map((i,n)=>{const sp=spOf(i);return'<button class="party-item" data-action="detail" data-value="'+i.id+'">'+sprite(sp,i.appearance,80,i)+'<div class="party-info"><div class="party-name"><span>'+esc(sp.forms[i.appearance])+'</span><small>Lv. '+i.level+'</small></div><div class="party-types">'+esc(sp.base)+' / '+esc(sp.alter)+(n===0?' · LEAD':'')+'</div>'+hpHTML(i,sp)+'</div></button><div class="party-order">'+(n?action('party-up','↑',i.id,'btn small'):'')+(n<members.length-1?action('party-down','↓',i.id,'btn small'):'')+'</div>';}).join('')+Array.from({length:6-members.length},()=>'<div class="empty-slot"><span>◇</span> An unspoken bond</div>').join('')+'</div>'+action('view','Manage tattoos →','spirits','btn ghost party-manage')+'</section>';}
function miniMapHTML(){const c=E.coord(s.player.x,s.player.y),cells=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const key=(c.cx+dx)+','+(c.cy+dy),r=s.regions[key];cells.push('<button type="button" class="mini-cell '+(!dx&&!dy?'here':'')+'" data-action="mini-region" data-value="'+key+'" title="'+(r?.visited?esc(r.name):'Unexplored')+'" style="background:'+(r?.visited?r.biome.color:'#24312d')+'" '+(!r?.visited?'disabled':'')+'>'+(!dx&&!dy?'◆':r?.town&&r.visited?'⌂':'')+'</button>');}return '<div class="mini-map" aria-label="Explored regions"><div class="mini-grid">'+cells.join('')+'</div>'+action('view','Full map','atlas','btn small')+'</div>';}
function exploreHTML(){const reg=currentRegion(),location=s.cave?dungeonInfo(s.cave):{label:reg.name,biome:(PLAYTEST?'PLAYTEST · ':'')+reg.biome.name.toUpperCase()},visited=Object.values(s.regions).filter(r=>r.visited).length;return spiritualEnergyHTML(s.sealer,'Sealer')+'<div class="page-heading"><div><div class="eyebrow">YOUR JOURNEY, UNWRITTEN</div><h1>The wild is calling.</h1><p>Follow a trail. Find a Spirimon. Make a bond.</p></div><span class="pill gold">◇ &nbsp; Rank '+s.rank+' · '+rankName()+'</span></div><div class="explore-layout"><div><div class="world-frame"><canvas id="world" width="960" height="640" tabindex="0" aria-label="Explorable procedural world. Use arrow keys or WASD to move, E to interact."></canvas><div class="map-location"><small id="map-biome">'+esc(location.biome)+'</small><strong id="map-location">'+esc(location.label)+'</strong></div><div class="map-controls">'+(leadSteed()?action('steed-toggle',s.mountedSteed?'DISMOUNT':'MOUNT','','btn small'):'')+' '+action('companion-interact','COMPANION','','btn small')+' '+action('adventure-menu','PATH','','btn small')+' '+action('game-menu','MENU','','btn small')+' '+action('view','SPIRIMON','spirits','btn small spirimon-quick')+' '+action('bag','BAG','','btn small')+'</div><div class="map-compass"><small>N</small><b>✧</b></div>'+miniMapHTML()+'<div class="dpad">'+['up','left','right','down'].map((d,i)=>action('step',['↑','←','→','↓'][i],d,'')).join('')+'</div><div class="map-hint" id="map-hint">'+esc(hint())+'</div>'+'<div class="map-coords" id="map-coords"></div></div><div class="world-toolbar"><div class="controls"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move <span>·</span><kbd>E</kbd> interact <span>·</span><kbd>B</kbd> bag</div><div>'+action('bag','Bag','','btn ghost small')+'</div></div><div class="stat-strip"><div class="stat-block"><span class="stat-icon">♧</span><div><strong>'+s.seen.length+'</strong><small>Spirimon discovered</small></div></div><div class="stat-block"><span class="stat-icon">◇</span><div><strong>'+s.spirits.length+'</strong><small>Bonds sealed</small></div></div><div class="stat-block"><span class="stat-icon">⌖</span><div><strong>'+visited+'</strong><small>Regions explored</small></div></div><div class="stat-block"><span class="stat-icon">◉</span><div><strong>'+s.inventory.coins+'</strong><small>Coin</small></div></div></div></div><aside class="right-column">'+partyHTML()+'<section class="field-note"><div class="eyebrow">A SEALER’S FIELD NOTE</div><h3>Not every bond begins in battle.</h3><p>Approach a roaming Spirimon with an offering. A little patience can turn a wary encounter into a willing companion.</p></section><section class="panel quest-preview"><div class="section-label">ON YOUR PATH <small>OPTIONAL</small></div><h3>'+(s.quests.discovery?'Beyond the familiar':'First impressions')+'</h3><p>'+(s.quests.discovery?'Visit three regions, then speak to Scholar Elin.':'Discover five Spirimon species, then visit Scholar Elin.')+'</p><div class="progress-line"><i style="width:'+Math.min(100,(s.quests.discovery?visited/3:s.seen.length/5)*100)+'%"></i></div></section></aside></div>';}
function rankName(){return['','Initiate','Wayfarer','Binder','Warden','Spiritkeeper','Elder'][Math.min(6,s.rank)];}
function render(){if(!loaded)return;const fade=sceneFadeSnapshot();if(battle?.lesson?.practice)TUTORIAL.prepareBattlePractice(s,battle);DEX.syncSpiridex(s);for(const u of battle?.multi?.enemies||[])if(!DEX.hasSpiridexForm(s,u.species,u.appearance))discover(spOf(u),u.appearance);clearUnifiedGesture();refreshTravelMusic();globalThis.spirimonSpecies=s.species;$('#main').innerHTML=view==='explore'?(battle?battleHTML():exploreHTML()):view==='spirits'?collectionHTML():view==='spiridex'?spiridexHTML():view==='atlas'?atlasHTML():journalHTML();document.querySelectorAll('.nav-button[data-action="view"]').forEach(b=>b.classList.toggle('active',b.dataset.value===view));$('#footer-seed').textContent='WORLD '+s.seed+' · LOCAL FIRST';$('.player-avatar').textContent=s.player.name.slice(0,1).toUpperCase();applyLayout();renderSpiritCanvases();if(battle&&view==='explore')drawBattle();renderBattleTutorial();refreshTargetFeedback();finishSceneFade(fade);}
function showModal(title,body,options={}){keys.clear();modal=options.kind||'generic';document.body.classList.add('modal-open');$('#modal-root').innerHTML='<div class="modal-overlay"><section class="modal '+(options.wide?'wide ':'')+(options.kind==='game-menu'?'game-menu':options.kind==='item-recipient'?'item-recipient':'')+'" role="dialog" tabindex="-1" data-modal-kind="'+esc(options.kind||'generic')+'" aria-modal="true" aria-label="'+esc(title)+'">'+(options.lock?'':action('close','×','','modal-close'))+'<div class="eyebrow">SPIRIMON · '+esc(options.label||'THE SEALER’S FRONTIER')+'</div><h2>'+esc(title)+'</h2>'+body+'</section></div>';renderSpiritCanvases($('#modal-root'));(options.kind==='welcome'?$('#modal-root .modal'):$('#modal-root button:not(.modal-close),#modal-root input'))?.focus({preventScroll:true});syncVisibleViewport();}
function closeModal(){const dexFocus=modal==='spiridex'?dexReturnId:null;O.cancelOffering();refreshTravelMusic();queuedStep=null;ritual=null;modal=null;document.body.classList.remove('modal-open');$('#modal-root').innerHTML='';keys.clear();if(view==='explore')$('#world')?.focus({preventScroll:true});else if(dexFocus)[...document.querySelectorAll('[data-action="spiridex-entry"]')].find(b=>b.dataset.value===dexFocus)?.focus({preventScroll:true});}
function starters(){showModal('Your first seal awaits.','<p>Welcome to Mossveil Crossing. You begin with no Spirimon. Find a roaming Spirimon, earn its trust through patience or an offering, then stabilize its tattoo seal.</p><div class="welcome-name"><label for="sealer-name">Your sealer’s name</label><div class="name-entry"><input id="sealer-name" maxlength="24" placeholder="Your name" autocomplete="nickname" enterkeyhint="done">'+action('begin-journey','Begin exploring','','btn primary')+'</div></div>',{lock:true,kind:'welcome'});}
function chooseStarter(id){const sp=s.species[id];if(!sp||s.starter)return;s.player.name=$('#sealer-name')?.value.trim().slice(0,24)||'Sealer';const i=E.heal(E.makeIndividual(sp,1),sp);i.bond=25;s.spirits.push(i);s.party.push(i.id);SE.ensureSealer(s);SE.autoAssignSupport(s);s.starter=true;discover(sp,i.appearance);closeModal();save();render();toast(sp.forms[0]+' is now attuned. Walk with WASD; press E to interact.');note('Formed the first bond with '+sp.forms[0]+'.');}
function spiridexHTML(){return spiridexPage(s,ROSTER,dexView,{esc,action,sprite,types:E.TYPES});}
function spiridexEntry(id,form){
 const entry=DEX.spiridexEntries(s,ROSTER).find(row=>row.id===id);if(!entry)return;
 dexReturnId=id;const content=spiridexDetail(entry,form,{esc,action,sprite,chip});showModal(content.title,content.body,{wide:true,kind:'spiridex'});
 const buttons=[...document.querySelectorAll('[data-action="spiridex-form"]')];buttons.find(b=>b.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true});
}

function battleStatsHTML(ind,sp){
 const st=E.stats(ind,sp);
 return '<div class="detail-stats battle-stat-grid" aria-label="Battle stats">'+E.STAT_KEYS.map(key=>'<div><strong>'+st[key]+'</strong><small>'+E.STAT_LABELS[key]+'</small></div>').join('')+'</div>';
}
function geneticsHTML(ind,sp){
 const {ivs,evs,total}=E.geneticProfile(ind),base=E.speciesBaseStats(sp,ind.form),nature=E.NATURES[ind.nature]||E.NATURES.Hardy;
 return '<section class="genetics-panel"><h3>Individual growth</h3><p>'+esc(ind.nature)+' Nature · '+(nature[0]?'+10% '+E.STAT_SHORT[nature[0]]+' / −10% '+E.STAT_SHORT[nature[1]]:'Neutral stats')+'</p><table class="genetics-table"><thead><tr><th>Stat</th><th>Base</th><th>IV / 31</th><th>EV / 252</th></tr></thead><tbody>'+E.STAT_KEYS.map(key=>'<tr><th scope="row">'+E.STAT_LABELS[key]+'</th><td>'+base[key]+'</td><td>'+ivs[key]+'</td><td>'+evs[key]+'</td></tr>').join('')+'</tbody></table><p>EVs: '+total+' / 510 · '+(510-total)+' remaining. Every 4 EVs contribute to the level-scaled formula. IVs are fixed; EVs grow through defeated opponents and targeted training. Stats recalculate automatically when level, form or EVs change.</p></section>';
}
function trainingMenu(id){
 if(battle)return toast('Finish the battle first.');if(!safe())return toast('Train at a town or guild.');
 const ind=s.spirits.find(u=>u.id===id);if(!ind)return;const profile=E.geneticProfile(ind);
 showModal('Targeted EV training',geneticsHTML(ind,spOf(ind))+'<p>25 Coin: +8 EVs in your chosen stat, experience and +3 bond. EV gains stop at 252 per stat and 510 overall.</p><div class="btn-row">'+E.STAT_KEYS.map(key=>'<button class="btn" data-action="ev-train" data-value="'+id+'|'+key+'" '+(profile.total>=510||profile.evs[key]>=252?'disabled':'')+'>'+E.STAT_LABELS[key]+'</button>').join('')+'</div>');
}

function detail(id){const i=s.spirits.find(i=>i.id===id);if(!i)return;const sp=spOf(i),st=E.stats(i,sp);spiritMoveReturn=null;showModal(sp.forms[i.appearance],'<div class="detail-top spirit-detail-top"><div class="spirit-portrait">'+sprite(sp,i.appearance,320,i)+'</div><div><div class="pill gold">Level '+i.level+' · Form '+(i.form+1)+'</div><div style="margin:10px 0">'+chip(sp.base)+chip(sp.alter)+sp.domains.map(d=>'<span class="chip">'+esc(d)+'</span>').join('')+'</div><p>'+esc(i.nature)+' · '+esc(sp.temperament)+'</p><p>Ability: '+esc(sp.ability)+'<br><span class="tiny">'+esc(({Steadfast:'Reduce incoming damage while guarded.',Wildheart:'Stronger physical moves.',Soulweave:'Stronger spiritual moves.','Second Wind':'Recover health once per battle when badly hurt.',Pressure:'Opposing Techniques cost 1 additional Stamina or Willpower per use.'})[sp.ability])+'</span><br>Bond '+i.bond+' · '+(s.party.includes(id)?'Attuned':'Resting in a tattoo')+'</p></div></div>'+artworkStatusHTML(sp)+'<p>'+esc(sp.description)+'</p>'+battleStatsHTML(i,sp)+geneticsHTML(i,sp)+hpHTML(i,sp)+(!battle?spiritRestorationHTML(i):'')+'<p>Aspect: '+esc(i.aspect||'Natural')+' · Equipment: '+esc(Q.heldEquipment(i)?.name||'None')+'</p><p class="tiny" style="margin-top:10px">Physical resistance: '+(sp.physicalRes<1?'Resistant':'Normal')+' · Spiritual resistance: '+(sp.spiritualRes<1?'Resistant':'Normal')+'<br>Next transformation: '+(i.form===2?'Final form unlocked':'level '+(i.form===0?16:36)+(sp.evolution==='bond'?' and bond 60':''))+' · XP '+i.xp+' / '+i.level*18+'</p><div class="subheading">APPEARANCE · COSMETIC ONLY</div><div class="form-row">'+sp.forms.map((f,n)=>'<button data-action="appearance" data-value="'+id+':'+n+'" '+(n>i.form?'disabled':'')+' class="'+(i.appearance===n?'selected':'')+'">'+sprite(sp,n,192)+'<small>'+(n>i.form?'Locked':esc(f))+'</small></button>').join('')+'</div>'+progressionHTML(i,sp)+spiritMovesHTML(i,sp)+'<div class="btn-row">'+action('spirit-favorite',i.favorite?'★ Favorited':'☆ Favorite',i.id)+action('attune',s.party.includes(id)?'Unattune':'Attune Spirimon',id)+action('lead','Make lead Spirimon',id)+action('train','Train · 25 Coin',id)+action('energy-restore-menu','Use learned support',id)+action('passive-menu','Innate passives',id)+action('bond','Share offering',id)+action('learn-menu','Practice techniques',id)+action('transformation-menu','Alternative form',id)+action('equipment-menu','Held equipment')+'</div><p class="help-line">Design: '+(sp.source==='local-llm'?'local AI model':sp.atlas?'original shared lineage':'validated local lineage')+' · Art: '+(sp.atlas?'original three-form sprite set':creatureArtworkSource(sp,i.appearance)?'completed creature artwork':'awaiting finished artwork · mystery form')+'</p>');}
function spiritMovesHTML(individual,sp){
 return '<div class="subheading">EQUIPPED TECHNIQUES</div><div class="move-list spirit-move-list">'+E.equippedMoves(individual,sp).map((move,index)=>{const timing=RT.moveTiming(move,individual,sp),resource=E.moveCategory(move)==='Physical'?'Stamina':'Willpower';return '<button type="button" data-action="spirit-move-info" data-value="'+esc(individual.id+'|'+index)+'" aria-label="'+esc('View details for '+move.name)+'"><span>'+esc(move.name)+'<small> · '+esc(E.moveCategory(move))+'</small></span><small>Power '+timing.power+' · '+resource+' +'+E.moveBaseValue(move)+' · '+resource+' / use '+E.moveCost(move)+' · '+timing.timing.toUpperCase()+' '+seconds(timing.cooldownMs)+'</small><span class="move-info-chevron" aria-hidden="true">›</span></button>';}).join('')+'</div>';
}
function spiritMoveInfo(value){
 const split=value.lastIndexOf('|'),id=value.slice(0,split),index=Number(value.slice(split+1)),individual=s.spirits.find(i=>i.id===id);if(split<0||!individual||!Number.isInteger(index)||index<0)return;
 const sp=spOf(individual),move=E.equippedMoves(individual,sp)[index];if(!move)return;
 const profile=RT.moveTiming(move,individual,sp),lore=E.moveLore(move),category=E.moveCategory(move),resource=category==='Physical'?'Stamina':'Willpower';
 const target={opponent:'One enemy',self:'Self',ally:'One ally',allOpponents:'All enemies',allAllies:'All allies',field:'Battlefield'}[E.moveTarget(move)]||'One enemy';
 const effects=(Array.isArray(move.effect)?move.effect:[move.effect]).filter(Boolean).map(effect=>String(effect).replace(/(boost|lower)(Might|Power|Defense|Resistance|Speed)/,(_,verb,key)=>verb+' '+E.STAT_LABELS[key.toLowerCase()]).replace(/([a-z])([A-Z])/g,'$1 $2')).join(', ')||'None';
 spiritMoveReturn={id,index,scrollTop:$('.modal')?.scrollTop||0};
 const facts=[...(move.techniqueSource?[['Tradition',move.techniqueSource.scope+' · '+move.techniqueSource.key]]:[]),['Category',category],['Type',move.type||'—'],['Domain',move.domain||'None'],['Power',profile.power],['Scaling','Level and battle stats · no scaling cap'],['Accuracy',Math.round(profile.accuracy*100)+'%'],['Target',target],['Resource cost',E.moveCost(move)+' '+resource],['Pool bonus','+'+E.moveBaseValue(move)+' '+resource],['Cooldown',profile.timing.toUpperCase()+' · '+seconds(profile.cooldownMs)],['Cast time',profile.castMs?seconds(profile.castMs):'Instant'],['Effects',effects+(profile.healingFraction<1?' · Restores '+Math.round(profile.healingFraction*100)+'% maximum Health':'')]];
 if(profile.timing==='gcd'&&profile.localCooldownMs>0)facts.push(['Technique recast',seconds(profile.localCooldownMs)]);
 showModal(move.name,'<p class="move-info-description">'+esc(lore.description)+'</p>'+(lore.disruptionText?'<p>'+esc(lore.disruptionText)+'</p>':'')+'<p>'+esc(lore.context)+'</p>'+(lore.balanceText?'<p>'+esc(lore.balanceText)+'</p>':'')+'<p class="help-line">For '+esc(sp.forms[individual.appearance])+' · Level '+individual.level+' · Normal style</p><dl class="move-info-grid">'+facts.map(([label,text])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(text)+'</dd></div>').join('')+'</dl><div class="btn-row">'+action('spirit-move-back','Back to Spirimon',id,'btn primary')+'</div>',{kind:'move-info'});
}
function spiritMoveBack(id){
 const previous=spiritMoveReturn;detail(id);const dialog=$('.modal');if(previous?.id===id&&dialog){dialog.scrollTop=previous.scrollTop;[...dialog.querySelectorAll('[data-action="spirit-move-info"]')].find(button=>button.dataset.value===id+'|'+previous.index)?.focus({preventScroll:true});}
}

function attune(id){if(battle)return toast('Finish the battle first.');if(!safe())return toast('Change attunement at a town or guild.');if(s.party.includes(id)){if(id===s.sealer?.leadId)return toast('Choose a different lead before storing this Spirimon.');if(s.party.length===1)return toast('Keep at least one Spirimon attuned.');s.party=s.party.filter(x=>x!==id);}else{if(s.party.length>=6)return toast('Six Spirimon are already attuned.');s.party.push(id);}SE.ensureSealer(s);SE.autoAssignSupport(s);save();detail(id);render();}
function gainSpirimonXP(individual,species,amount){
 const previousLevel=individual.level,previousForm=individual.form;
 return {...E.gainXP(individual,species,amount),individual,species,previousLevel,previousForm};
}
function levelUpHTML(changes){
 const leveled=changes.filter(change=>change.levels||change.evolved);if(!leveled.length)return '';
 return '<div class="level-up-list">'+leveled.map(change=>{const {individual:i,species:sp}=change;return '<article class="level-up-card" aria-label="'+esc(sp.forms[i.appearance])+(change.levels?' leveled up':' transformed')+'">'+sprite(sp,i.appearance,96,i)+'<div><h3>'+esc(sp.forms[i.appearance])+'</h3><p class="level-up-level"><strong>Level '+change.previousLevel+(change.levels?' → '+i.level:'')+'</strong></p>'+(change.levels?'<p class="level-up-announcement">'+esc(sp.forms[change.previousForm])+' grew to level '+i.level+'!</p>':'')+(change.evolved?'<p>Transformed: '+esc(sp.forms[change.previousForm])+' → '+esc(sp.forms[i.form])+'.</p>':'')+(change.learned?.length?'<p>New techniques: '+change.learned.map(move=>esc(move.name)).join(', ')+'. Practice at a safe place to equip them.</p>':'')+'</div></article>';}).join('')+'</div>';
}
function showTrainingAdvancement(change){
 if(!change.levels&&!change.evolved)return false;
 if(change.levels)audio.progressionCue('level');
 showModal(change.levels?'Level up!':'A new form awakens.',levelUpHTML([change])+'<div class="btn-row">'+action('detail','Continue',change.individual.id,'btn primary')+'</div>',{kind:'level-up'});return true;
}
function training(id,key='might'){if(battle)return toast('Finish the battle first.');if(!E.STAT_KEYS.includes(key))return;if(!safe())return toast('Train at a town or guild.');if(s.inventory.coins<25)return toast('Training costs 25 Coin.');const i=s.spirits.find(x=>x.id===id);if(!i)return;const profile=E.geneticProfile(i);if(profile.total>=510||profile.evs[key]>=252)return toast('That EV training limit has been reached.');s.inventory.coins-=25;E.awardEVs(i,spOf(i),{[key]:8});i.bond=Math.min(100,i.bond+3);const result=gainSpirimonXP(i,spOf(i),Math.max(1,Math.ceil(Math.max(70,i.level*10)/2)));if(result.evolved)transformSpirit(spOf(i),result.previousForm,i.form);save();render();if(showTrainingAdvancement(result))return;detail(id);toast(result.learned?.length?'Techniques unlocked: '+result.learned.map(m=>m.name).join(', '):result.evolved?'A new transformation awakens!':result.levels?'Training complete. Level '+i.level+'.':'Training awards EVs and strengthens your bond.');}
function shareOffering(id){if(battle)return;if(s.inventory.offerings<1)return toast('You need an offering.');const i=s.spirits.find(x=>x.id===id);if(!i)return;s.inventory.offerings--;i.bond=Math.min(100,i.bond+12);SE.bondRecovery(s,i);const result=gainSpirimonXP(i,spOf(i),0);if(result.evolved)transformSpirit(spOf(i),result.previousForm,i.form);save();render();if(showTrainingAdvancement(result))return;detail(id);toast(result.learned?.length?'Transformation techniques unlocked: '+result.learned.map(m=>m.name).join(', '):result.evolved?'Your bond awakens a new transformation.':'Your bond deepens.');}
function rest(){if(battle||!SW.nearbyShrine(s))return toast('Visit a Shrine to restore your team.');const result=SE.beginRecovery(s,'restore',{shrineId:SW.nearbyShrine(s).id,safe:true});if(!result.ok)return toast(result.reason);questEvent('heal');s.safe={x:s.player.x,y:s.player.y};save();render();toast('Your attuned Spirimon are fully restored. This is now your recovery point.');}

function journalHTML(){const visited=Object.values(s.regions).filter(r=>r.visited).length,quests=[['discovery','First impressions','Discover five different Spirimon species, then report to Scholar Elin.',s.seen.length+'/5 species · Reward: 50 renown'],['rival','A friendly rivalry','Defeat Rowan in a guild match or roadside challenge.',(s.challengers?.rivalWins||0)+' Rowan victories'+' · Reward: guild rank progress'],['explorer','Beyond the familiar','Visit three regions and share your findings with Scholar Elin.',visited+'/3 regions · Reward: 50 renown']];return'<div class="page-heading"><div><div class="eyebrow">NO DESTINY REQUIRED</div><h1>A journey of your own.</h1><p>Small promises, familiar faces, and whatever lies around the next bend.</p></div><span class="pill">Rank '+s.rank+' · '+s.rankXP+' / '+s.rank*100+' renown</span></div><div class="journal-grid"><div class="panel">'+requestsHTML()+'<div class="section-label">GUILD NOTICES <small>ALL OPTIONAL</small></div>'+quests.map(([id,title,desc,progress])=>'<div class="quest '+(s.quests[id]?'quest-complete':'')+'"><h3>'+(s.quests[id]?'✓ ':'')+title+'</h3><p>'+desc+'</p><small>'+(s.quests[id]?'Completed':progress)+'</small></div>').join('')+'<div class="subheading">PEOPLE YOU KNOW</div>'+['Keeper Iona','Tavi','Rowan','Scholar Elin'].map((name,n)=>{const role=['keeper','merchant','rival','scholar'][n],value=Object.entries(s.friendships).filter(([k])=>k.startsWith(role)).reduce((sum,[,v])=>sum+v,0);return'<div class="friend-row"><span>'+name+'</span><span class="muted">'+(value>15?'Friend':value>3?'Acquaintance':'New face')+' · '+value+'</span></div>';}).join('')+'</div><div class="panel"><div class="section-label">FIELD JOURNAL</div>'+s.notes.slice(0,18).map(n=>'<p class="journal-entry">'+esc(n)+'</p>').join('')+'</div></div>';}

function buildingSpriteBlocked(x,y){if(s.factionCampaigns&&FC.campFootprintBlocked(s,x,y))return true;
 const p=E.coord(x,y),entrance=E.caveEntrance(s.seed,p.cx,p.cy);
 if(entrance&&caveRimBlocked(entrance,x,y))return true;
 if(SW.shrinesForRegion(s.seed,p.cx,p.cy).some(shrine=>shrine.x===x&&shrine.y===y))return true;
 if(!E.region(s.seed,p.cx,p.cy).town)return false;
 return W.buildings(p.cx,p.cy,s.seed).some(b=>W.buildingFootprintBlocked(b,x,y))||W.featureFootprintBlocked(p.lx,p.ly,p.cx,p.cy,s.seed);
}
function caveEntranceHere(x=s.player.x,y=s.player.y){return E.caveEntranceAt(s.seed,x,y);}
const dungeonLayouts=new Map();
function dungeonLayout(room){if(room.temple&&!room.philosophy){const t=currentTemple();room.philosophy=t.philosophy;room.templeSeed=t.seed;}const key=s.seed+'|'+room.id+'|'+room.level;if(!dungeonLayouts.has(key)){if(dungeonLayouts.size>=96)dungeonLayouts.delete(dungeonLayouts.keys().next().value);if(room.temple){dungeonLayouts.set(key,TP.trialLayout(room));return dungeonLayouts.get(key);}if(room.faction){dungeonLayouts.set(key,FC.layout(s.seed,room.faction,room.level));return dungeonLayouts.get(key);}const map=E.caveMap(s.seed,room.id,room.level),floorKey=room.id+'|'+room.level;dungeonLayouts.set(key,{map,objects:EP.puzzleObjects(map,s.seed,floorKey,E.hash),features:EP.dungeonFeatures(map,s.seed,floorKey,E.hash,room.level),secret:EP.secretPassage(map,s.seed,floorKey,E.hash)});}return dungeonLayouts.get(key);}
function baseDungeonMap(room){return dungeonLayout(room).map;}
function dungeonMap(room){if(room.temple)return TP.trialMap(s,room,dungeonLayout(room).map);const layout=dungeonLayout(room),map=layout.map,state=s.dungeonState?.[room.id+'|'+room.level],passage=layout.secret;if(!state?.secretRevealed||!passage)return map;const grid=[...map.grid];grid[passage.y]=[...grid[passage.y]];grid[passage.y][passage.x]='floor';return {...map,grid};}
function caveObjects(room,map){s.caveChanges??={};const key=room.id+'|'+room.level,changes=s.caveChanges[key]||{};const base=dungeonLayout(room).objects;return EP.resolvedObjects(base,changes);}
function caveObstacle(x,y,dx,dy){const room=s.cave,map=dungeonMap(room),objects=caveObjects(room,map),obj=objects.find(o=>o.x===x&&o.y===y);if(!obj)return false;const key=room.id+'|'+room.level;s.caveChanges??={};s.caveChanges[key]??={};const changes=s.caveChanges[key];if(fieldCapability(obj.kind)&&fieldRelease(obj.kind,key+'|'+obj.id)){animateField(obj.kind,room.x,room.y);if(obj.kind==='push'){const nx=x+dx,ny=y+dy;if(E.caveWalkable(map,nx,ny)&&!objects.some(o=>o!==obj&&o.x===nx&&o.y===ny)&&!(nx===room.x&&ny===room.y)){const next=objects.map(o=>o===obj?{...o,x:nx,y:ny}:o);if(EP.reachableExits(map,next,{x:room.x,y:room.y})){changes[obj.id]={x:nx,y:ny};toast('Your Spirimon pushes the boulder.');}else{changes[obj.id]=null;toast('Your Spirimon shifts the boulder clear of the passage.');}}else{changes[obj.id]=null;toast('Your Spirimon moves the boulder off the trail.');}}else{changes[obj.id]=null;toast(obj.kind==='cleave'?'Your Spirimon cuts through the growth.':'Your Spirimon shatters the stone.');}}else{changes[obj.id]=null;toast(obj.kind==='push'?'You find a lever and roll the boulder aside.':obj.kind==='cleave'?'You untangle the roots using the old maintenance tools.':'You discover a fault line and dismantle the brittle barrier.');}if(room.temple)dungeonState(room).shortcuts=(dungeonState(room).shortcuts||0)+1;save();render();return true;}
function resetExplorationMotion(){walkAnim=null;queuedStep=null;companionTrail.length=0;keys.clear();}
function caveEnter(entrance){if(battle||modal||!entrance)return;s.mountedSteed=null;s.cave={id:entrance.id,depth:entrance.depth,level:0,x:1,y:1,outside:{x:s.player.x,y:s.player.y}};resetExplorationMotion();save();render();toast('You enter the cave. It is always night here.');}
function caveLeave(){const outside=s.cave.outside;delete s.cave;s.player.x=outside.x;s.player.y=outside.y;resetExplorationMotion();save();render();toast('You emerge into the open air.');}
function explorationStatusPulse(delta=0){
 const team=party();if(team.length&&!team.some(u=>u.hp>0))return loseBattle();
 const unit=lead();if(!unit||unit.hp<=0)return;
 unit.realtimeNow=s.sealer.clockMs;const result=RT.advanceExplorationAfflictions(unit,spOf(unit),delta);
 if(result.damage&&!unit.hp){s.mountedSteed=null;if(!team.some(u=>u.hp>0))return loseBattle();toast('Your following Spirimon collapses from its affliction. Use a recovery item.');}
}
function caveMove(dx,dy){if(dungeonApproach||modal||battle||view!=='explore')return;const room=s.cave,map=dungeonMap(room),x=room.x+dx,y=room.y+dy;if(walkAnim&&performance.now()-walkAnim.start<walkAnim.duration){queuedStep=[dx,dy];return;}if(!E.caveWalkable(map,x,y))return;if((room.faction||room.temple)&&currentDungeonFeatures().some(f=>['faction-guard','faction-leader','temple-guard','temple-master'].includes(f.kind)&&f.x===x&&f.y===y))return;if(caveObstacle(x,y,dx,dy))return;s.player.face=dx<0?'left':dx>0?'right':dy<0?'up':'down';companionTrail.push({x:room.x,y:room.y,face:s.player.face});if(companionTrail.length>24)companionTrail.shift();walkAnim={x:room.x,y:room.y,start:performance.now(),duration:running||keys.has('shift')?100:170};lastStep=performance.now();room.x=x;room.y=y;s.steps++;dungeonTileEvent();if(checkDungeonEnemySight()){save();render();return;}const tile=map.grid[y][x];if(tile==='up'){if(room.level===0)return caveLeave();room.level--;resetExplorationMotion();const above=dungeonMap(room),entry=above.exits.find(e=>e.kind==='down');room.x=entry.x;room.y=entry.y;toast('You ascend to cave level '+(room.level+1));}else if(tile==='down'){if(room.faction&&!FC.canAdvance(s,room.faction,room.level)){toast(FC.objective(s,room.faction,room.level));save();render();return;}if(room.faction)FC.campaign(s,room.faction).furthest=Math.min(3,Math.max(FC.campaign(s,room.faction).furthest,room.level+1));if(room.temple&&!TP.canAdvanceTrial(s,room)){toast(TP.trialObjective(s,room));save();render();return;}if(room.level+1>=room.depth)return caveLeave();room.level++;resetExplorationMotion();room.x=1;room.y=1;toast('You descend to cave level '+(room.level+1));}else if(tile==='exit')return caveLeave();else if(!room.faction&&!room.temple&&s.steps>(s.sanctuaryUntilStep||0)&&party().length&&s.steps>8&&Math.random()<E.encounterChance('cave')*SE.encounterMultiplier(s.sealer,currentRegion().danger+s.cave.level*3)){const reg=currentRegion(),sp=speciesFor(reg,Math.random),ind=E.heal(E.makeIndividual(sp,E.encounterLevel(reg)+room.level*3,E.rollForm()),sp);startBattle(ind);}save();render();}
function dungeonInfo(room){
 if(room.temple)return {label:room.philosophy+' · '+(room.level+1)+' / '+room.depth,biome:'NIGHT · CLAN TEMPLE',hint:TP.trialObjective(s,room)};
 if(room.faction)return {label:FC.CHAPTERS[room.level]+' · '+(room.level+1)+' / '+room.depth,biome:'NIGHT · '+A.FACTIONS.find(f=>f.id===room.faction).name.replace(/^The /,'').toUpperCase(),hint:FC.objective(s,room.faction,room.level)};
 return {label:(room.temple?'Temple':'Cave')+' · Floor '+(room.level+1)+' / '+room.depth,biome:'NIGHT · UNDERGROUND',hint:room.temple?'Temple floor '+(room.level+1)+'/6 · explore, clear obstacles, and reach the stairs':'Approach obstacles to use innate capabilities or alternative mechanisms'};
}
function drawCave(canvas,time){
 const rect=canvas.getBoundingClientRect(),width=Math.max(240,Math.round(rect.width/2)),height=Math.max(160,Math.round(rect.height/2));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const ctx=canvas.getContext('2d'),room=s.cave,map=dungeonMap(room),size=32;
 const progress=walkAnim?movementProgress(time,walkAnim.start,walkAnim.duration):1;
 const moving=!!walkAnim&&progress<1;
 const vx=moving?walkAnim.x+(room.x-walkAnim.x)*progress:room.x,vy=moving?walkAnim.y+(room.y-walkAnim.y)*progress:room.y;
 mapCamera=updateMapCamera(mapCamera,{x:vx*size+16,y:vy*size+16,width,height,scene:'cave:'+room.id+':'+room.level,bounds:{width:map.width*size,height:map.height*size}});
 const ox=-mapCamera.left,oy=-mapCamera.top;
 ctx.imageSmoothingEnabled=false;ctx.fillStyle='#080b13';ctx.fillRect(0,0,width,height);
 if(!dungeonArtworkReady()){ctx.fillStyle='#d5ccb1';ctx.font='10px monospace';ctx.fillText('Preparing dungeon artwork…',12,24);return;}
 const atlasBiome=E.hash(s.seed,room.id,room.level)%4;
 const objects=caveObjects(room,map),features=currentDungeonFeatures(room),state=dungeonState(room),queue=[],lights=[];
 const occupied=new Set([...objects,...features,...map.exits].map(o=>o.x+','+o.y));
 const wallAt=(x,y)=>map.grid[y]?.[x]==='wall';
 const place=(name,px,py,w=32,h=w,z=py+31)=>queue.push({z,draw:()=>drawDungeonProp(ctx,name,px+(32-w)/2,py+32-h,w,h)});
 for(let y=0;y<map.height;y++)for(let x=0;x<map.width;x++){
  const t=map.grid[y][x],px=Math.round(ox+x*size),py=Math.round(oy+y*size);
  if(px<-size||py<-size||px>width||py>height)continue;
  const h=E.hash(s.seed,room.id,room.level,x,y),wall=t==='wall';
  let kind;
  if(t==='up'||t==='down'||t==='exit')kind=t==='exit'?15:14;
  else if(wall){
   const below=y+1<map.height&&map.grid[y+1][x]!=='wall';
   const left=x>0&&map.grid[y][x-1]!=='wall';
   const right=x+1<map.width&&map.grid[y][x+1]!=='wall';
   kind=below?(left?8:right?9:6):(left||right?7:10+h%2);
  }else kind=h%37===0?12:h%29===0?13:h%13===0?5:h%11===0?4:h%7===0?3:h%5===0?2:h%3===0?1:0;
  const neighbors={north:wall?map.grid[y-1]?.[x]&&!wallAt(x,y-1):wallAt(x,y-1),south:map.grid[y+1]?.[x]&&!wallAt(x,y+1),west:wall?map.grid[y]?.[x-1]&&!wallAt(x-1,y):wallAt(x-1,y),east:map.grid[y]?.[x+1]&&!wallAt(x+1,y)};
  drawDungeonAtlasTile(ctx,atlasBiome,kind,px,py,{tileX:x,tileY:y,temple:!!room.temple,neighbors});
  if(t==='up'||t==='down'||t==='exit')drawDungeonProp(ctx,t==='down'?'stairs-down':t==='exit'?'exit':'stairs-up',px,py,32,32);
  const nearWall=wall?!!neighbors.south:wallAt(x,y-1)||wallAt(x-1,y)||wallAt(x+1,y);
  const decor=dungeonDecoration(h,{wall,nearWall,temple:!!room.temple,occupied:occupied.has(x+','+y)||t!=='floor'&&!wall});
  if(decor){const small=['bones','rubble','mushrooms'].includes(decor),w=small?20:decor==='torch'?22:28;place(decor,px,py,w,decor==='stalagmites'?34:w);if(decor==='torch'||decor==='mushrooms')lights.push({x:px+16,y:py+20,cool:decor==='mushrooms',radius:decor==='torch'?40:24});}
 }
 for(const obj of objects){
  const px=ox+obj.x*size,py=oy+obj.y*size;if(px<-32||py<-32||px>width||py>height)continue;
  place(obj.kind==='push'?'boulder':obj.kind==='cleave'?'roots':'crystal',px,py,34,obj.kind==='crush'?40:34);
 }
 for(const f of features){
  const px=ox+f.x*size,py=oy+f.y*size;if(px<-32||py<-32||px>width||py>height)continue;
  if(['faction-guard','faction-leader','temple-guard','temple-master'].includes(f.kind)){queue.push({z:py+30,draw:()=>drawPerson(ctx,px,py-5,'villain',time,f.face||'down',!!f.walk&&time-f.walk.start<230)});continue;}const asset=room.temple?TP.trialSprite(f,state):f.kind.startsWith('faction-')?FC.featureSprite(f,state):dungeonFeatureSprite(f,state);
  if(f.kind==='rune'||f.kind==='hazard'){
   drawDungeonProp(ctx,asset,px,py,32,32);
   if(f.kind==='rune'&&(state.solved||f.order<state.runeStep))lights.push({x:px+16,y:py+16,cool:f.order!==0,radius:23});
  }else place(asset,px,py,32,f.kind==='inscription'||f.kind==='secret'?40:32);
 }
 const follower=lead();
 if(follower&&companionTrail.length>=2){
  const step=companionTrail.length-2,from=companionTrail[step],to=companionTrail[step+1]||from;
  if(from&&to){const fx=from.x+(to.x-from.x)*(moving?progress:1),fy=from.y+(to.y-from.y)*(moving?progress:1);
   const face=to.x<from.x?'left':to.x>from.x?'right':to.y<from.y?'up':'down';
   const sp=spOf(follower),sz=companionSize(sp,follower.appearance).size*2;
   queue.push({z:oy+fy*size+30,draw:()=>{drawAspectAura(ctx,follower,ox+fx*size+16-sz/2,oy+fy*size+30-sz,sz);drawCompanion(ctx,sp,follower.appearance,ox+fx*size+16-sz/2,oy+fy*size+30-sz,sz,followingCompanionFacing(face,moving,time),moving,progress,followingCompanionFlip(face,moving,time));}});
  }
 }
 queue.push({z:oy+vy*size+30,draw:()=>drawPerson(ctx,ox+vx*size,oy+vy*size-5,'player',time,s.player.face,moving,adventureState().appearance)});
 queue.sort((a,b)=>a.z-b.z);for(const item of queue)item.draw();
 for(const light of lights)drawDungeonLight(ctx,light.x,light.y,time,light);
 if(fieldAnimation){const a=fieldAnimation,elapsed=time-a.start;if(elapsed<a.duration)drawFieldAnimation(ctx,a.kind,ox+a.x*size,oy+a.y*size,elapsed,a.duration);else fieldAnimation=null;}
 drawSpiritualPerception(ctx,x=>ox+x*size,y=>oy+y*size);
 const label=$('#map-location'),biome=$('#map-biome'),hint=$('#map-hint');
 const info=dungeonInfo(room);if(label)label.textContent=info.label;
 if(biome)biome.textContent=info.biome;
 if(hint)hint.textContent=info.hint;
}
function move(dx,dy){if(s.mountedSteed)validSteed();if(s.cave)return caveMove(dx,dy);if(s.interior)return moveInside(dx,dy);if(modal||battle||challengerApproach||view!=='explore'||!s.starter)return;if(walkAnim&&performance.now()-walkAnim.start<walkAnim.duration){queuedStep=[dx,dy];return;}const x=s.player.x+dx,y=s.player.y+dy;s.player.face=dx<0?'left':dx>0?'right':dy<0?'up':'down';const c=E.coord(x,y);const door=E.region(s.seed,c.cx,c.cy).town&&W.buildings(c.cx,c.cy,s.seed).find(b=>b.doorX===x&&b.doorY===y);if(door&&dy===-1)return enterBuilding(door);const n=townNPCs(c.cx,c.cy).find(n=>n.x===x&&n.y===y);if(n)return;const caveEntry=caveEntranceHere(x,y);if(caveEntry)return caveEnter(caveEntry);const targetTile=E.tile(s.seed,x,y),terrainBlocked=targetTile!=='water'&&!E.walkable(targetTile,abilityReady('swim'),abilityReady('climb')),propBlocked=buildingSpriteBlocked(x,y);if(terrainBlocked||propBlocked)return;const water=targetTile==='water',wasWater=swimmingAt(s.player.x,s.player.y);if(water&&s.mountedSteed)s.mountedSteed=null;const waterMount=water?leadSwimmer():null;if(water&&!wasWater)animateField('swim',s.player.x,s.player.y);if(!water&&wasWater)animateField('swim',x,y);if(targetTile==='rock'&&!fieldRelease('climb','traverse:climb'))return toast('Not enough Energy to release a climber.');if(targetTile==='rock')animateField('climb',x,y);if(!['water','rock'].includes(targetTile)&&s.sealer.fieldTask?.key?.startsWith('traverse:'))delete s.sealer.fieldTask;companionTrail.push({x:s.player.x,y:s.player.y,face:s.player.face});if(companionTrail.length>24)companionTrail.shift();walkAnim={x:s.player.x,y:s.player.y,start:performance.now(),duration:water?(waterMount?(running||keys.has('shift')?95:170):680):s.mountedSteed?95:(running||keys.has('shift')?100:170)};lastStep=performance.now();const oldRegion=currentRegion();s.player.x=x;s.player.y=y;s.steps++;discoverRegion();if(E.coord(x,y).cx!==oldRegion.cx||E.coord(x,y).cy!==oldRegion.cy){if(challengeAtTransition(oldRegion,currentRegion()))return;}if(currentRegion().town)s.lastTown=currentRegion().key;if(checkEnemySight())return;const roamer=nearbyRoamer();if(roamer&&roamer.x===x&&roamer.y===y){approach(roamer);return;}if(!s.interior&&s.steps>(s.sanctuaryUntilStep||0)&&s.steps>8&&(targetTile==='grass'||isNight()||water)&&Math.random()<E.encounterChance(targetTile,isNight(),water)*SE.encounterMultiplier(s.sealer,currentRegion().danger)){const reg=currentRegion(),sp=speciesFor(reg,Math.random),form=E.rollForm();const ind=E.heal(E.makeIndividual(sp,E.encounterLevel(reg),form),sp);if(party().length)startBattle(ind);else{const encounter={id:'first-wild-'+s.steps,x,y,ind,active:true};(s.roamers[reg.key]||(s.roamers[reg.key]=[])).push(encounter);approach(encounter);}return;}$('#map-hint').textContent=hint();$('#map-location').textContent=currentRegion().name;$('#map-biome').textContent=(PLAYTEST?'PLAYTEST · ':'')+currentRegion().biome.name.toUpperCase();save();}
function interact(){if(modal||battle||!s.starter)return;if(s.cave){const t=dungeonMap(s.cave).grid[s.cave.y][s.cave.x];if(t==='up'&&s.cave.level===0||t==='exit')return caveLeave();return dungeonInteract();}const shrine=SW.nearbyShrine(s);if(shrine)return spiritualRecoveryMenu();const camp=FC.nearbySite(s);if(camp)return factionCampEntrance(camp.id);const point=E.coord(s.player.x,s.player.y),presence=A.legendAt(s.seed,point.cx,point.cy,isNight(),mapWeather().kind);if(presence){const site=legendSite(point.cx,point.cy);if(Math.abs(site.x-s.player.x)+Math.abs(site.y-s.player.y)<=2)return legendaryRitual();}const entrance=caveEntranceHere();if(entrance)return caveEnter(entrance);const pos=E.coord(s.player.x,s.player.y),door=!s.interior&&W.buildings(pos.cx,pos.cy,s.seed).find(b=>b.doorX===s.player.x&&b.doorY===s.player.y-1);if(door)return enterBuilding(door);const drop=s.drops.find(d=>Math.abs(d.x-s.player.x)+Math.abs(d.y-s.player.y)<=1);if(drop){let found=null;if(drop.heldSeed){found=Q.awardHeldItem(heldState(),drop.heldSeed,drop.heldEvent,{level:drop.heldLevel||1,source:'Hidden supply cache'});if(found)note('Recovered Held Item: '+found.name);}for(const key of['seals','offerings','tonics','ethers','spiritDraughts'])s.inventory[key]+=drop.items[key]||0;s.drops=s.drops.filter(d=>d!==drop);save();render();toast(found?'Recovered '+found.name+' and supplies.':'Recovered your dropped supplies.');return;}const n=nearbyNPC();if(n)return talk(n);const r=nearbyRoamer();if(r)return approach(r);if(safe())return showModal('A moment to breathe.','<p>The guild lamps are lit. Adjust your tattoos or prepare for the next trail. Visit a Shrine to restore your Spirimon.</p><div class="btn-row">'+action('collection-close','Manage tattoos')+'</div>');toast('Move closer to a person or roaming Spirimon, then press E.');}
function approach(roamer){if(!roamerArtworkReady(roamer))return toast('This Spirimon’s artwork is not ready yet.');const sp=spOf(roamer.ind);discover(sp,roamer.ind.appearance);showModal('A Spirimon watches you.','<div class="detail-top">'+sprite(sp,roamer.ind.appearance,180)+'<div><h3>'+esc(sp.forms[roamer.ind.appearance])+'</h3>'+chip(sp.base)+chip(sp.alter)+'<p>Level '+roamer.ind.level+' · '+esc(sp.temperament)+'</p></div></div>'+artworkStatusHTML(sp)+'<p>'+esc(sp.description)+'</p><p style="margin-top:12px">You could challenge it, or give it a reason to trust you.</p><div class="btn-row">'+(lead()?action('wild-battle','Challenge',roamer.id,'btn primary'):'')+(s.spirits.length===0?action('free-first-seal','Seal as your first Spirimon · FREE',roamer.id,'btn primary'):'')+(!roamer.offeringAttempted?action('offer','Prepare an offering',roamer.id):'<p>Cooperation attempt already used.</p>')+(s.spirits.length?((s.inventory.seals>0?action('field-seal','Seal catalyst · '+Math.round(QOL.itemSealQuote(roamer.ind,sp,s.inventory.quality).chance*100)+'% · 0 SE',roamer.id+'|item'):'')+(SE.sealingTechnique(s.sealer)&&SE.sealInvestment(s.sealer,roamer.ind,sp).ok?action('field-seal','Spirit Sealing · '+SE.sealInvestment(s.sealer,roamer.ind,sp).cost+' SE',roamer.id+'|support'):'')):'')+action('close','Leave in peace','','btn ghost')+'</div>');save();}
function fieldSeal(value,approved=false){
 if(battle)return;const [id,mode]=value.split('|'),roamer=findRoamer(id);if(!roamer||!roamer.active||Math.abs(roamer.x-s.player.x)+Math.abs(roamer.y-s.player.y)>2)return toast('Approach a nearby wild Spirimon.');
 const item=mode==='item',u=roamer.ind,sp=spOf(u),q=SE.ensureSealer(s),quote=item?QOL.itemSealQuote(u,sp,s.inventory.quality):SE.sealInvestment(q,u,sp);
 if(item&&!(s.inventory.seals>0))return toast('No seal catalysts remain.');if(!quote.ok)return toast(quote.reason);
 if(!item&&SE.vowViolation(q,'seal',{extra:0})&&!approved)return warnVow(()=>fieldSeal(value,true));
 const result=item?{ok:true,success:Math.random()<quote.chance}:SE.commitSeal(q,u,sp,1,0,Math.random,{breakVow:approved});if(!result.ok)return toast(result.reason);if(item)s.inventory.seals--;
 if(result.success){closeModal();capture(u,roamer.id);save();render();}else{save();approach(roamer);toast('The seal breaks. '+(item?'One catalyst spent.':result.cost+' SE spent.'));}
}
function findRoamer(id){return Object.values(s.roamers).flat().find(r=>r.id===id);}
function applyTrialEnergyPenalty(kind='trial'){
 const result=SE.trialFailurePenalty(SE.ensureSealer(s),kind);save();refreshExplorationEnergy();return result;
}
function cooperate(id){const r=findRoamer(id);if(!r?.active)return;const sp=spOf(r.ind),sealingEnergy=0;audio.setScene('offering');O.prepareOffering({roamer:r,sp:{...sp,form:r.ind.form},energyCost:sealingEnergy,penalizeFailure:applyTrialEnergyPenalty,commitEnergy:()=>SE.spendEnergy(s.sealer,sealingEnergy),inventory:s.inventory,settings:s.settings,persist,notice:toast,open:(title,html)=>showModal(title,html,{kind:'offering'}),onSuccess:()=>{questEvent('offerings');capture(structuredClone(r.ind),id);closeModal();save();render();},onFailure:message=>{save();refreshTravelMusic();showModal('The offering ends.','<p>'+esc(message)+' You can try another offering, or challenge this Spirimon in battle.</p><div class="btn-row">'+(lead()?action('wild-battle','Challenge',id):'')+action('close','Leave')+'</div>');}});}
function sealPulse(){}
function newSealProfile(ind){const sp=spOf(ind),st=E.stats(ind,sp);const measurement=(v,unit)=>v==null?'Not yet recorded':esc(String(v))+' '+unit;showModal('New Spirimon discovered · '+sp.forms[ind.appearance],'<div class="detail-top">'+sprite(sp,ind.appearance,180)+'<div><h3>'+esc(sp.forms[ind.appearance])+'</h3>'+chip(sp.base)+chip(sp.alter)+'<p>Level '+ind.level+' · '+esc(ind.nature)+'</p><p>Height: '+measurement(sp.height,'')+'<br>Weight: '+measurement(sp.weight,'')+'</p></div></div>'+battleStatsHTML(ind,sp)+geneticsHTML(ind,sp)+'<p>Stamina '+st.pp+' · Willpower '+st.willpower+'</p><div class="subheading">BEHAVIOR</div><p>Temperament: '+esc(sp.temperament||'Unknown')+' · Nature: '+esc(ind.nature)+'<br>Ability: '+esc(sp.ability||'Unknown')+'</p><div class="subheading">FIELD DESCRIPTION</div><p>'+esc(sp.description||'No field description recorded.')+'</p><p class="help-line">Height and weight will appear when recorded in the species field guide.</p><div class="btn-row">'+action('close','Continue exploring','','btn primary')+action('view','View Spirimon collection','spirits')+'</div>',{wide:true});}
function capture(ind,roamer){const sp=spOf(ind);if(s.spirits.some(i=>i.id===ind.id))return;const firstOfSpecies=!s.spirits.some(i=>i.species===ind.species);ind.bond=25;E.applyUnitDifficulty(ind,sp,s.settings?.difficulty||'normal','player');E.heal(ind,sp);s.spirits.push(ind);if(s.party.length<6)s.party.push(ind.id);SE.ensureSealer(s);SE.autoAssignSupport(s);s.captured++;discover(sp,ind.appearance);for(const q of E.questTemplates()){const record=questState()[q.id];if(record&&typeof record==='object')s.questLog[q.id]=E.advanceQuest(s,q,record);}if(roamer)removeRoamer(roamer);note('Sealed a bond with '+sp.forms[ind.appearance]+'.');renown(20);if(s.spirits.length===1&&!challengerState().firstTriggered){challengerState().firstTriggered=true;queueMicrotask(()=>{if(!battle&&!modal)startChallenger('rival');});}save();toast(sp.forms[ind.appearance]+' is sealed into a new tattoo.');if(firstOfSpecies)queueMicrotask(()=>{if(!modal)newSealProfile(ind);});}
function renown(value){s.rankXP+=value;while(s.rank<6&&s.rankXP>=s.rank*100){s.rankXP-=s.rank*100;s.rank++;note('Earned guild rank '+s.rank+': '+rankName()+'.');}}
function talk(n){s.friendships[n.id]??=0;const intro=s.friendships[n.id]>15?'It’s good to see you again, '+s.player.name+'. ':'';let body='';if(n.role==='resident')body='<p>Come in, traveler. Our doors are open to sealers. Spirimon respond to patience: offer food, watch their mood, and let trust grow before attempting a seal.</p><div class="btn-row">'+action('chat','Share a story',n.id)+'</div>';if(n.role==='keeper')body='<p>'+esc(intro)+'A seal is a promise, not a prison. There’s room for many bonds beneath your skin, but six can travel with you, and three can fight together.</p><div class="btn-row">'+action('collection-close','Attune tattoos')+action('chat','Share a story',n.id)+'</div>';
if(n.role==='merchant')body=shopSuppliesHTML(n);
if(n.role==='villain'||n.role==='trainer'){const record=s.npcBattles?.[n.id];body=BT.trainerSpeech(s,n,record?'after':'before',record?.outcome||'won').map(line=>'<p>'+esc(line)+'</p>').join('')+(!record?.defeated?action('map-challenge','Face this Sealer',n.id):'');}
if(n.role==='rival')body=(s.trainerEncounters?.rowan||s.trainerEncounters?.['challenger:rival']?BT.trainerSpeech(s,{id:s.trainerEncounters.rowan?'rowan':'challenger:rival',name:'Rowan'},'after',s.trainerEncounters.rowan?.outcome||s.trainerEncounters['challenger:rival']?.outcome).map(line=>'<p>'+esc(line)+'</p>').join(''):'')+'<p>'+esc(intro)+'I’ve been training. Ready for a friendly match? Guild matches follow your rank, so neither of us gets too comfortable.</p><div class="btn-row">'+action('trainer','Battle Rowan','','btn primary')+action('npc-trade','Trade Spirimon')+action('chat','Share a story',n.id)+'</div>';
if(n.role==='scholar')body='<p>'+esc(intro)+'Each Spirimon is a question the world hasn’t answered yet. Bring me your discoveries; I’ll help fund the next expedition.</p><div class="btn-row">'+action('claim','Report five species','discovery')+action('claim','Report three regions','explorer')+action('chat','Share a story',n.id)+'</div>';if(['merchant','scholar'].includes(n.role))body+='<div class="btn-row">'+action('held-shop','Browse Held Items')+'</div>';if(['keeper','scholar','resident','rival','merchant'].includes(n.role))body+='<div class="modal-section">'+action('quest-board','View local requests',n.role)+'</div>';s.activeNPC=n;const opening=['villain','trainer'].includes(n.role)?[]:npcOpening(s,n);body=opening.map(line=>'<p>'+esc(line)+'</p>').join('')+body;save();showModal(['villain','trainer'].includes(n.role)?BT.trainerProfile(n).title:n.name,body+(['keeper','scholar'].includes(n.role)?'<div class="btn-row">'+action('support-trainer','Spiritual instruction',n.id)+action('support-prepare','Prepare support')+'</div>':''),{label:n.role==='merchant'?'TRAIL SUPPLIES':'A FAMILIAR FACE'});}
function chat(id){const last=s.chatSteps?.[id]??-100;if(s.steps-last<10)return toast('You’ve caught up for now. Come back after exploring.');s.chatSteps??={};s.chatSteps[id]=s.steps;s.friendships[id]=(s.friendships[id]||0)+4;renown(5);note('Shared a story with '+s.activeNPC.name+'.');save();toast('Your friendship with '+s.activeNPC.name+' grows.');}
function buy(item){const quote=QOL.purchaseQuote(s.inventory,item,$('[data-shop-quantity="'+item+'"]')?.value);if(!quote.ok)return toast('Not enough Coin, or maximum seal quality reached.');s.inventory.coins-=quote.total;s.inventory[item]=(s.inventory[item]||0)+quote.count;save();talk(s.activeNPC);render();toast('Purchased '+quote.count+' · '+QOL.SUPPLIES[item][0]);}
function claim(which){const ready=which==='discovery'?s.seen.length>=5:Object.values(s.regions).filter(r=>r.visited).length>=3;if(s.quests[which])return toast('You’ve already received this reward.');if(!ready)return toast('Keep exploring. Your discoveries will be here when you return.');s.quests[which]=true;awardEquipment('report-item-'+which,'Scholar’s reward',s.rank*10,'Uncommon');renown(50);note('Completed '+(which==='discovery'?'First impressions':'Beyond the familiar')+'.');save();talk(s.activeNPC);render();toast('Report accepted. +50 renown.');}
function tradeSpirit(){if(battle||!safe())return;const spare=s.spirits.filter(i=>!s.party.includes(i.id));if(!spare.length)return toast('Keep a Spirimon in reserve to offer Rowan a trade.');const offer=spare[0],sp=speciesFor(currentRegion(),Math.random),incoming=E.heal(E.makeIndividual(sp,Math.max(3,offer.level)),sp);s.trade={out:offer.id,incoming};showModal('A fair exchange.','<p>Rowan offers '+esc(sp.forms[0])+' (Lv. '+incoming.level+') for your reserve '+esc(spOf(offer).forms[offer.appearance])+'.</p><div style="text-align:center">'+sprite(sp,0,160)+'</div><div class="btn-row">'+action('confirm-trade','Accept trade','','btn primary')+action('close','Keep my Spirimon','','btn ghost')+'</div>');}
function bag(){showModal('Ready for the trail.','<p>Your supplies travel with you. Tavi sells more in town.</p><div class="bag-grid"><div><strong>'+s.inventory.seals+'</strong><small>Seal catalysts</small></div><div><strong>'+s.inventory.offerings+'</strong><small>Offerings</small></div><div><strong>'+s.inventory.tonics+'</strong><small>Tonics</small></div></div><p style="margin-top:20px">Herbs: '+(s.inventory.herbs||0)+' · Incense: '+(s.inventory.incense||0)+' · Ore: '+(s.inventory.ore||0)+'<br>Coin: '+s.inventory.coins+' · Seal quality: '+['','Standard','Refined','Masterwork'][s.inventory.quality]+'</p><div class="btn-row">'+action('tonic','Choose tonic recipient')+action('ether','Restore Stamina and Willpower · '+(s.inventory.ethers||0))+action('spiritual-draught','Restore Sealer Energy · '+(s.inventory.spiritDraughts||0))+action('purifier','Remove Conditions · '+(s.inventory.purifiers||0))+action('revival','Revive Spirimon · '+(s.inventory.revivalDraughts||0))+action('equipment-menu','Held Item inventory')+action('held-item-menu','Use Held Item')+action('export','Export save backup','','btn ghost')+'</div><p class="help-line">Tonics restore 75% Health; Soul draughts restore 85% Stamina and Willpower. Purifying salves remove all Conditions; Revival draughts revive at 75% Health. Items cost no Spiritual Energy. During battle, using one takes your action.</p>');}
function useTonic(){itemRecipientMenu('tonic');}

function questState(){s.questLog??={};return s.questLog;}
function adventureState(){s.adventure??={crests:[],bosses:[],legends:[],champion:false,charms:{},appearance:{skin:1,outfit:0,hair:0},arcade:0};A.competitionState(s.adventure);s.adventure.training??={};s.adventure.variants??={};return s.adventure;}
function adventureMenu(){const a=adventureState(),next=A.nextClan(a.crests),eligible=A.championshipEligibility(a.crests,s.rank,a.guildTrials,a.champion).ok;showModal('The Sealer’s Path','<p>Earn all eight Clan Crests, defeat the faction leaders and enter the Grand Championship.</p><p>Clan Crests: '+a.crests.length+'/8 · Faction leaders: '+a.bosses.length+'/3 · Legends overcome: '+a.legends.length+' · '+(a.champion?'Champion of the Seals · '+a.titleDefenses+' title defenses':'Aspiring Sealer')+'</p><p>Next Clan: '+esc(next?.name||'All Crests earned')+'</p><div class="btn-row">'+action('guild-trials','Guild trials')+action('temple-rematches','Clan rematches')+action('temple-enter','Explore Clan Temple','','btn primary')+action('faction-story','Investigate hostile faction')+action('legend-ritual','Perform legendary ritual')+action('championship',eligible?'Grand Championship':'Championship requirements')+action('equipment-menu','Spirimon charms')+action('appearance-menu','Appearance')+action('specialty-menu','Training specialties')+action('rare-variants','Rare variants')+action('interior-menu','Explore buildings')+action('multi-arena','Multi-Spirimon arena')+action('facility-menu','Battle facility')+action('arcade-menu','Side activities')+'</div>');}
function encounterState(){const a=adventureState();a.encounters??={};return a.encounters;}
function templeDungeonInteract(){
 const room=s.cave,feature=currentDungeonFeatures().filter(f=>Math.abs(f.x-room.x)+Math.abs(f.y-room.y)<=1).sort((a,b)=>Math.abs(a.x-room.x)+Math.abs(a.y-room.y)-Math.abs(b.x-room.x)-Math.abs(b.y-room.y))[0];
 if(!feature)return toast(TP.trialObjective(s,room));const result=TP.interactTrial(s,room,feature);if(result.failed){const penalty=applyTrialEnergyPenalty();result.message+=' Lost '+penalty.amount+' Spiritual Energy (10% of maximum).';}
 if(result.battle){if(room.level===5)clanChallenge();else adventureBattle('temple-trainer',room.temple+'|'+room.level,Math.max(3,currentTemple().level-3));return;}
 toast(result.message);save();render();
}
function currentTemple(){const a=adventureState(),p=E.coord(s.player.x,s.player.y),base=A.templeAt(s.seed,p.cx,p.cy),slot=Math.min(7,a.crests.length);return {...base,id:'clan-'+slot,crest:A.CLANS[slot].crest,level:Math.max(6+slot*7,s.rank*3+slot*5+5),sequence:slot};}
function templeInterior(){
 const a=adventureState();if(a.crests.length>=8)return adventureMenu();const t=currentTemple(),count=Math.min(6,3+Math.floor(a.crests.length/3));
 showModal(t.name+' · '+t.philosophy,'<p>Explore six physical dungeon floors, solve environmental obstacles with Spirimon capabilities or alternate mechanisms, defeat two Temple Sealers, and challenge the Master.</p><p>Entry: the next Temple is open without a Guild rank minimum. Battles require at least one conscious, attuned Spirimon. Prepare a team around level '+t.level+'; this is a recommendation, not an entry lock.</p><p>Regional Temple '+(t.sequence+1)+'/8 · Master level '+t.level+' · Master team of '+count+' · Up to 3 manifested per side. Additional manifestations cost Spiritual Energy.</p><p>'+esc(TP.PHILOSOPHY_RULES[t.philosophy].puzzle)+'</p><p>'+esc(TP.PHILOSOPHY_RULES[t.philosophy].combat)+'</p><p>Retreat preserves trial progress. Wrong trial responses cost 10% of maximum Spiritual Energy. Restore your team at a Shrine before returning.</p><div class="btn-row">'+action('temple-map-enter','Enter Temple Dungeon','','btn primary')+action('adventure-menu','Return')+'</div>');
}
function factionTypes(id){return {'ashen-hand':['Fiend','Construct','Elemental'],'hollow-choir':['Undead','Fey'],'veil-conclave':['Aberration','Ooze','Celestial']}[id]||[];}
function factionCampEntrance(id){const faction=A.FACTIONS.find(f=>f.id===id);showModal(faction.name+' compound','<p>'+esc(faction.motive)+'. Scout the trail, recover supplies, disable the binding array and confront '+esc(faction.leader)+'. You can retreat; physical changes and victories persist. Tripwires and misread sigils strengthen later foes; rescuing captives weakens the leader.</p>'+action('enter-faction','Enter compound',id)+action('close','Prepare first'));}
function enterFactionCamp(id){
 const faction=A.FACTIONS.find(f=>f.id===id),site=FC.site(s,id);if(battle||s.interior||Math.abs(site.x-s.player.x)+Math.abs(site.y-s.player.y)>2)return;
 if(adventureState().crests.length<Math.floor(faction.level/14))return toast('Earn '+Math.floor(faction.level/14)+' Clan Crests before entering this guarded compound.');
 const campaign=FC.campaign(s,id);closeModal();s.mountedSteed=null;s.cave={id:'faction-'+id,faction:id,depth:4,level:campaign.furthest||0,x:1,y:1,outside:{x:s.player.x,y:s.player.y}};resetExplorationMotion();save();render();
}
function factionDungeonInteract(){
 const room=s.cave,features=currentDungeonFeatures().filter(f=>Math.abs(f.x-room.x)+Math.abs(f.y-room.y)<=1).sort((a,b)=>Math.abs(a.x-room.x)+Math.abs(a.y-room.y)-Math.abs(b.x-room.x)-Math.abs(b.y-room.y));
 if(!features.length)return toast(FC.objective(s,room.faction,room.level));const result=FC.interact(s,room.faction,room.level,features[0]);
 if(result.battle){const profile=result.battle;prepareCompetitionBattle(profile.kind,profile.id,{...profile,types:factionTypes(room.faction)});return;}
 if(features[0].kind==='faction-control'){const key=room.id+'|'+room.level;s.caveChanges??={};s.caveChanges[key]??={};for(const object of caveObjects(room,dungeonMap(room)))s.caveChanges[key][object.id]=null;animateField('push',room.x,room.y);}
 toast(result.message);save();render();
}
function drawAdventureWaypoint(ctx,px,py){
 const target=s.adventure?.waypoint;if(!target)return;const tx=px(target.x)+16,ty=py(target.y)+16,w=ctx.canvas.width,h=ctx.canvas.height,margin=24,off=tx<margin||ty<margin||tx>w-margin||ty>h-margin;
 const dx=tx-w/2,dy=ty-h/2,ratio=Math.min((w/2-margin)/Math.max(1,Math.abs(dx)),(h/2-margin)/Math.max(1,Math.abs(dy))),x=off?w/2+dx*ratio:tx,y=off?h/2+dy*ratio:ty;
 ctx.save();ctx.strokeStyle='#f4d477';ctx.lineWidth=2;ctx.fillStyle='#ffe3a0';if(off){ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-7);ctx.lineTo(-7,7);ctx.closePath();ctx.fill();ctx.rotate(-Math.atan2(dy,dx));ctx.translate(-x,-y);}else{ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.stroke();}
 ctx.font='bold 10px monospace';ctx.textAlign='center';const title=(off?'→ ':'')+target.title+(off?' · '+Math.round(Math.hypot(target.x-s.player.x,target.y-s.player.y))+' tiles':''),width=Math.min(w-16,ctx.measureText(title).width+10),labelX=Math.max(width/2+4,Math.min(w-width/2-4,x)),labelY=y<45?y+22:y-22;ctx.fillStyle='#102328ee';ctx.fillRect(labelX-width/2,labelY-10,width,16);ctx.fillStyle='#ffe3a0';ctx.fillText(title,labelX,labelY+2,width-8);ctx.restore();
}

function factionCampaign(){
 const a=adventureState(),f=A.FACTIONS.find(f=>!a.bosses.includes(f.id));if(!f)return showModal('Faction campaigns complete','<p>All three command sanctuaries have been liberated. Your camp changes and recovered supplies remain recorded.</p>'+action('adventure-menu','Return'));
 const campaign=FC.campaign(s,f.id),site=FC.site(s,f.id),required=Math.floor(f.level/14);
 showModal(f.name+' · '+FC.CHAPTERS[campaign.furthest],'<p>'+esc(f.motive)+'.</p><p>'+esc(FC.objective(s,f.id,campaign.furthest))+'</p><p>Travel to the camp at '+site.x+', '+site.y+'. Investigations, supplies, the binding array, and the leader are physical locations inside the compound. Progress persists when you retreat. Visible tripwires and misread sigils raise alerts, strengthening later foes. Freeing captive Spirimon weakens the leader.</p><p>Recommended level '+f.level+' · Requires '+required+' Clan Crests.</p>'+action('track-faction','Track camp',f.id)+action('adventure-menu','Return'));save();
}
function legendaryRitual(){if(s.cave||s.interior)return toast('Seek the regional disturbance outdoors.');const p=E.coord(s.player.x,s.player.y),legend=A.legendAt(s.seed,p.cx,p.cy,isNight(),mapWeather().kind);if(!legend)return legendChallenge();if(s.spirits.some(u=>u.species==='legendary-'+legend.id))return toast('You have already formed this legendary bond.');const site=legendSite(p.cx,p.cy);if(Math.abs(site.x-s.player.x)+Math.abs(site.y-s.player.y)>2)return showModal(legend.title,'<p>A disturbance gathers at '+site.x+', '+site.y+'. Travel there to perform the rite.</p>'+action('track-legend','Track disturbance',p.cx+','+p.cy));if(!legend.available)return toast('The ritual requires the proper weather and hour.');const sp=legendarySpecies(legend.id);if(!hasFinishedArtwork(sp)){if(s.settings.aiEnabled)queueFresh(currentRegion(),Math.random,true,sp);save();return showModal(legend.title,artworkStatusHTML(sp)+'<p>The binding rite will be available when its finished artwork is ready. No ritual Energy has been spent.</p>');}const key='ritual-'+legend.id,e=encounterState(),stage=e[key]||0;const steps=['Trace the ancient seal','Offer your Spirimon bond','Align the celestial sigils','Face the awakened legend'];showModal(legend.title+' · Binding Rite','<p>'+steps[Math.min(stage,3)]+'</p><p>Ritual stage '+(Math.min(stage,3)+1)+' of 4. The seal remembers each completed stage.</p><div class="btn-row">'+(stage<3?action('ritual-stage','Complete ritual stage · '+Math.ceil(SE.energyCost(s.sealer,5+stage*3,{kind:'ritual'}))+' SE',key,'btn primary'):action('ritual-boss','Enter the legendary arena',legend.id,'btn primary'))+action('adventure-menu','Withdraw')+'</div>');}
function battleFacility(){
 const a=adventureState(),ready=party().some(u=>u.hp>0),level=competitionPartyLevel(),season=Math.floor(Date.now()/(7*24*60*60*1000));a.facilityWins??=0;a.facilityRecords??={};
 showModal('Competitive Battle Facilities','<p>Entry: at least one conscious, attuned Spirimon. No Guild rank or Crest minimum. Opening opponents begin around level 12–16 and scale up to your team; each card previews the actual next match.</p><p>Wins advance the circuit; defeat or leaving ends the attempt. Consecutive rounds retain the last round’s remaining Health, resources and Spiritual Energy. Prepare at a Shrine before starting a circuit.</p>'+A.FACILITY_TYPES.map(f=>{
  const c=A.previewFacilityMatch(a,f.id,level,s.seed,season),run=a.facilityRuns[f.id],round=run?.status==='active'?run.round:0,limits=[c.rules.noItems?'Consumables prohibited':'Consumables allowed',c.rules.noSupport?'Sealer support prohibited':'Sealer support allowed'];
  return '<div class="modal-section"><b>'+esc(f.name)+'</b> · '+esc(f.rule)+'<p>Next opponent level '+c.level+' · Team of '+c.teamSize+' · Up to '+c.rules.maxActive+' manifested per side · '+esc(c.modifier)+'</p><p>'+limits.join(' · ')+' · Round '+(round+1)+' / '+f.rounds+' · Best '+(a.facilityBest[f.id]||0)+'</p>'+(f.id==='draft'&&s.party.length?'<p>Before entry, choose '+Math.min(3,s.party.length)+' of your '+s.party.length+' attuned Spirimon for the Draft team.</p>':'')+(ready?action('facility-battle',run?.status==='active'?'Continue '+f.name:'Enter '+f.name,f.id,'btn primary'):'<p>Bond with and attune a conscious Spirimon before entering.</p>')+'</div>';
 }).join('')+action('adventure-menu','Return'));
}
function adventureBattle(kind,id,level){
 if(!party().some(u=>u.hp>0))return toast('Attune a conscious Spirimon first.');const room=s.cave?.temple?s.cave:null,philosophy=room?.philosophy;
 if(room)level+=TP.trialMistakes(s,room);
 const reg=currentRegion(),r=E.rng(E.hash(s.seed,'adventure',kind,id,s.wins)),sp=kind==='legend'?legendarySpecies(id):speciesFor(reg,r);
 if(!hasFinishedArtwork(sp))return showModal(sp.forms[0],artworkStatusHTML(sp)+'<p>The encounter is available when its finished artwork is ready.</p>');
 const make=(species)=>{const u=E.heal(E.makeIndividual(species,level,philosophy==='Transformation'?0:level>=36?2:level>=16?1:0,r),species);if(philosophy)u.battlePhilosophy=philosophy;return u;};
 startBattle(make(sp),null,kind!=='legend',{sealerId:'adventure:'+kind+':'+id});if(!battle)return;
 battle.adventure={kind,id};battle.philosophy=philosophy;
 if(kind!=='legend'){const count=kind==='faction'?4:kind==='clan'?Math.min(6,3+Math.floor(adventureState().crests.length/3)):2;configureEnemyRoster([battle.enemy,...Array.from({length:count-1},()=>make(speciesFor(reg,r)))]);}
 battle.boss={phase:0,shield:kind==='legend'?2:1};battle.log.unshift(philosophy?philosophy+': '+TP.PHILOSOPHY_RULES[philosophy].combat:'A decisive '+kind+' challenge begins!');save();render();
}
function clanChallenge(){
 const room=s.cave,t=currentTemple();if(!room?.temple||room.temple!==t.id||room.level!==5||!currentDungeonFeatures().some(f=>f.kind==='temple-master'&&Math.abs(f.x-room.x)+Math.abs(f.y-room.y)<=1))return toast('Reach and approach the Master in the physical Temple.');
 if(TP.trialState(s,room).victory)return;adventureBattle('clan',t.id,t.level);
}
function factionChallenge(){const id=s.cave?.faction,f=A.FACTIONS.find(f=>f.id===id);if(!f||s.cave.level!==3)return factionCampaign();if(!currentDungeonFeatures().some(n=>n.kind==='faction-leader'&&Math.abs(n.x-s.cave.x)+Math.abs(n.y-s.cave.y)<=1))return toast('Approach the leader in the command sanctuary.');if(adventureState().bosses.includes(id))return toast('This faction has already been overcome.');const feature=currentDungeonFeatures().find(n=>n.kind==='faction-leader'),profile=FC.interact(s,id,3,feature).battle;if(profile)prepareCompetitionBattle(profile.kind,profile.id,{...profile,types:factionTypes(id)});}
function legendChallenge(){
 const a=adventureState(),p=E.coord(s.player.x,s.player.y),legend=A.legendAt(s.seed,p.cx,p.cy,isNight(),mapWeather().kind);
 if(!legend)return toast('No legendary presence is known in this region. Explore distant wilds.');
 if(s.spirits.some(u=>u.species==='legendary-'+legend.id))return toast('You have already formed this legendary bond.');
 const site=legendSite(p.cx,p.cy);if(s.cave||s.interior||Math.abs(site.x-s.player.x)+Math.abs(site.y-s.player.y)>2||(encounterState()['ritual-'+legend.id]||0)<3)return legendaryRitual();
 if(!legend.available)return toast('The ancient Spirimon waits for different weather or darkness.');
 adventureBattle('legend',legend.id,legend.level);
}
function heldState(){return Q.heldItemState(s);}
function awardEquipment(eventId,source,level=1,rarity=null){const item=Q.awardHeldItem(heldState(),s.seed+'|'+eventId,eventId,{source,level,...(rarity?{rarity}:{})});if(item){if(battle){battle.itemFinds??=[];battle.itemFinds.push(item.name);}note('Found Held Item: '+item.name+' · '+item.rarity);toast('Held Item acquired: '+item.name);}return item;}
let heldRecipient='',heldCategory='all',heldSearch='',heldEligible=false;
function itemIcon(item){return {'Weapons and shields':'⚔','Armor and clothing':'▣','Magical foci and relics':'✦','Tools and utility gear':'⚙','Charms and talismans':'◈','Consumables':'●'}[item.category]||'◈';}
function heldCard(item,buttons='',extra=''){return '<article class="held-card rarity-'+(Q.ITEM_RARITIES.includes(item.rarity)?item.rarity.toLowerCase():'legacy')+'"><div class="held-card-title"><span class="held-icon" aria-hidden="true">'+itemIcon(item)+'</span><div><b>'+esc(item.name)+'</b><small>'+esc(item.rarity||'Legacy')+' · '+esc(item.category||'Charms and talismans')+'</small></div></div>'+(item.lore?'<p class="held-lore">'+esc(item.lore)+'</p>':'')+'<p>'+esc(Q.heldItemDescription(item))+'</p><small>'+esc(item.requires?.types?.length?'Requires '+item.requires.types.join(' or ')+' in either type position':item.requires?.domains?.length?'Requires '+item.requires.domains.join(' or ')+' Domain':'Universal equipment')+'</small>'+extra+'<div class="btn-row">'+buttons+'</div></article>';}
function equipmentMenu(){
 const state=heldState(),ind=s.spirits.find(i=>i.id===heldRecipient)||party()[0]||s.spirits[0];heldRecipient=ind?.id||'';
 const current=ind?Q.heldEquipment(ind):null,stock=Object.values(state.inventory).filter(r=>r.count>0&&(heldCategory==='all'||r.item.category===heldCategory)&&(!heldSearch||r.item.name.toLowerCase().includes(heldSearch))&&(!heldEligible||ind&&Q.canEquipHeldItem(r.item,spOf(ind)).ok)).sort((a,b)=>Q.ITEM_RARITIES.indexOf(b.item.rarity)-Q.ITEM_RARITIES.indexOf(a.item.rarity)||a.item.name.localeCompare(b.item.name));
 showModal('Held Items','<p>One Held Item per Spirimon. Most are universal. Visible grasping anatomy unlocks specialized equipment without increasing item bonuses. Equip at safe places; activate through Bag during battle.</p><div class="held-toolbar"><label>Spirimon <select id="held-recipient">'+s.spirits.map(i=>'<option value="'+i.id+'" '+(i.id===heldRecipient?'selected':'')+'>'+esc(spOf(i).forms[i.appearance])+' · Lv.'+i.level+'</option>').join('')+'</select></label><label>Category <select id="held-category"><option value="all">All categories</option>'+Q.ITEM_CATEGORIES.map(c=>'<option '+(heldCategory===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label><label>Search <input id="held-search" value="'+esc(heldSearch)+'" placeholder="Item name"></label><label><input type="checkbox" id="held-eligible" '+(heldEligible?'checked':'')+'> Eligible equipment only</label></div>'+(current?'<h3>Equipped</h3>'+heldCard(current,action('held-equip','Unequip',heldRecipient+'|none')):'<p>No Held Item equipped.</p>')+'<h3>Inventory · '+stock.reduce((n,r)=>n+r.count,0)+' item(s)</h3><div class="held-catalog">'+stock.map(({item,count})=>{const eligibility=ind?Q.canEquipHeldItem(item,spOf(ind)):{ok:false,reason:'Choose a Spirimon.'};return heldCard(item,action('held-favorite',state.favorites?.includes(item.id)?'★ Favorited':'☆ Favorite',item.id)+(eligibility.ok?action('held-equip','Equip',heldRecipient+'|'+item.id):'')+action('held-inspect','Details',item.id)+(safe()&&!battle&&!state.favorites?.includes(item.id)?action('held-sell','Sell · '+Math.max(1,Math.floor((item.cost||50)*.35))+' Coin',item.id):''),(ind&&eligibility.ok?comparisonHTML(ind,item):'')+'<p class="held-stock">Owned: '+count+(eligibility.ok?'':' · '+esc(eligibility.reason))+'</p>');}).join('')+'</div>'+(!stock.length?'<p>Find items in treasure, earn rewards, or visit a Held Item merchant.</p>':''),{wide:true});
}
function heldInspect(id){const record=heldState().inventory[id],item=record?.item||s.spirits.map(i=>Q.heldEquipment(i)).find(x=>x?.id===id);if(!item)return;showModal(item.name,heldCard(item,action('equipment-menu','Return to inventory'),'<p>Source: '+esc(item.source||'Original equipment')+'</p>'),{wide:true});}
function currentHeldShop(){const state=heldState(),specialist=['forge','herbalist','archive'].includes(s.interior?.kind)?s.interior.kind:'general';return Q.heldShop(state,s.seed,currentRegion().key,s.rank,specialist);}
function heldShopMenu(){if(battle||!safe())return toast('Visit a town merchant to purchase Held Items.');const offers=currentHeldShop();showModal('Held Item merchant','<p>'+s.inventory.coins+' Coin · Regional stock persists in your save. Guild advancement reveals new stock.</p><div class="held-catalog">'+offers.map(o=>heldCard(o.item,o.remaining>0?'<label>Quantity <input type="number" min="1" max="'+o.remaining+'" value="1" data-held-quantity="'+o.item.id+'" data-price="'+o.item.cost+'"></label><p data-held-total="'+o.item.id+'">Total: '+o.item.cost+' Coin</p>'+action('held-shop-buy','Buy',o.item.id):'<span>Sold out</span>','<p>Owned: '+(heldState().inventory[o.item.id]?.count||0)+' · In stock: '+o.remaining+'</p>')).join('')+'</div>'+action('equipment-menu','Your equipment'),{wide:true});save();}
function heldItemMenu(){
 if(!battle)return equipmentMenu();if(actionBusy||battle.pendingSwitch)return;const actor=activeBattleAlly(),item=Q.heldEquipment(actor,spOf(actor));if(!item)return toast('This Spirimon has no compatible Held Item.');
 const activation=Q.heldItemActivation(actor,spOf(actor));let controls='';
 if(activation.ok){const kind=E.moveTarget(activation.move),friendly=['self','ally','allAllies'].includes(kind),targets=battle.multi?(friendly?battle.multi.allies.map(id=>s.spirits.find(i=>i.id===id)):battle.multi.enemies):[friendly?actor:battle.enemy];
 controls=targets.map((target,n)=>({target,n})).filter(({target})=>target?.hp>0&&(kind!=='self'||target.id===actor.id)).map(({target,n})=>action('held-activate','Use on '+esc(spOf(target).forms[target.appearance]),actor.id+'|'+n)).join('');if(['self','field','allAllies','allOpponents'].includes(kind))controls=action('held-activate','Activate '+esc(activation.move.name),actor.id+'|'+(friendly&&battle.multi?battle.multi.allies.indexOf(actor.id):0));
 }
 showModal('Bag · '+spOf(actor).forms[actor.appearance],heldCard(item,controls,'<p>'+esc(activation.ok?'Activation uses this Spirimon’s normal action. Its four equipped techniques stay unchanged.':activation.reason)+'</p>')+action('close','Return to battle'),{wide:true});
}
function activateHeldFromBag(value){if(!battle?.rt)return;const [id,target]=value.split('|');if(activeBattleAlly()?.id!==id)return;closeModal();return submitRealTimeAction({type:'heldItem',targetIndex:Number(target)||0,commit});}
function awardBattleEquipment(won){
 const state=heldState(),kind=won.adventure?.kind,id=won.adventure?.id;
 if(['clan','faction','legend','championship'].includes(kind))awardEquipment('boss-item-'+kind+'-'+id,kind+' victory',won.enemy.level,kind==='legend'||kind==='championship'?'Relic':'Epic');
 else if(!won.trainer){const eventId='wild-item-'+won.enemy.id;if(E.hash(s.seed,eventId)%100<28)awardEquipment(eventId,'Wild battle spoils',won.enemy.level);const worn=Q.heldEquipment(won.enemy);if(worn&&!state.claims['dropped-'+won.enemy.id]){state.claims['dropped-'+won.enemy.id]=worn.id;Q.addHeldItem(state,worn);won.itemFinds??=[];won.itemFinds.push(worn.name);note('Recovered '+worn.name+' from the wild encounter.');}}
 else if(kind==='facility'){const wins=adventureState().facilityRecords?.[id]||0;if(wins%3===0)awardEquipment('facility-item-'+id+'-'+wins,'Facility milestone',won.enemy.level,'Rare');}
}

function appearanceMenu(){const a=adventureState();showModal('Customize your Sealer','<p>Choose your character’s appearance. Changes persist in your save.</p><div class="btn-row">'+['skin','outfit','hair'].map(k=>action('appearance-change','Change '+k,k)).join('')+'</div>');}
function interiorMenu(){const e=encounterState(),type=e['building-type']||'guild',room=e['building-room']||0;const rooms={guild:['Foyer','Training Hall','Healing Wing','Archive','Master Office','Roof Garden'],market:['Shopfront','Workshop','Storeroom','Cellar','Merchant Office','Hidden Vault'],inn:['Reception','Common Room','Kitchen','Guest Rooms','Attic','Secret Passage']};const names=rooms[type];showModal(type.toUpperCase()+' · '+names[room],'<p>Explore each connected chamber. Secrets and supplies are hidden within the buildings.</p><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">'+names.map((name,n)=>'<button data-action="interior-step" data-value="'+n+'" '+(Math.abs(n%3-room%3)+Math.abs(Math.floor(n/3)-Math.floor(room/3))>1?'disabled':'')+' style="min-height:75px;'+(n===room?'outline:3px solid gold;':'')+'">'+(n===room?'◆ ':'')+esc(name)+'</button>').join('')+'</div><div class="btn-row">'+['guild','market','inn'].map(k=>action('interior-type',k,k)).join('')+action('interior-search','Search room')+action('adventure-menu','Exit building')+'</div>');}
function multiArenaMenu(){
 const profile=A.multiArenaProfile(s.rank),ready=party().some(u=>u.hp>0);
 showModal('Multi-Spirimon arena','<p>Entry: at least one conscious, attuned Spirimon. No Guild rank or Crest minimum.</p><p>Opposing team: '+profile.teamSize+' Spirimon at levels '+profile.minLevel+'–'+profile.maxLevel+' · Up to '+profile.maxActive+' manifested per side. Prepare multiple companions around level '+profile.maxLevel+' before challenging this full team.</p><p>Your lead manifests free. Releasing additional allies costs Spiritual Energy. Defeat uses the normal Shrine recovery rules.</p>'+(ready?action('multi-arena-fight','Enter arena','','btn primary'):'<p>Bond with and attune a conscious Spirimon first.</p>')+action('adventure-menu','Prepare first'));
}
function multiArena(){
 if(!party().some(u=>u.hp>0))return toast('Attune a conscious Spirimon before entering the arena.');
 const profile=A.multiArenaProfile(s.rank),r=E.rng(E.hash(s.seed,'multi-arena',s.wins)),foes=profile.levels.map(level=>{const sp=speciesFor(currentRegion(),r);return BAI.prepareOpponent(E.heal(E.makeIndividual(sp,level,0,r),sp),sp,s.rank,r);});startBattle(foes[0],null,true,{sealerId:'facility:multi'});if(!battle)return;configureEnemyRoster(foes);battle.log.push('Up to three creatures per side. Release additional allies when you choose.');save();render();
}
function transformationMenu(id){const i=s.spirits.find(x=>x.id===id);if(!i)return;showModal('Aspects · '+esc(spOf(i).forms[i.appearance]),'<p>Unlock an aspect once, then change freely at safe places. An aspect changes combat behavior and its aura; your lineage and chosen appearance remain yours.</p><div class="aspect-catalog">'+Object.entries(Q.ASPECTS).map(([name,a])=>{const eligible=Q.aspectEligibility(i,name);return '<article class="'+(i.aspect===name?'selected':'')+'"><b>'+esc(name)+(i.aspect===name?' · Active':'')+'</b><p>'+esc(a.desc)+'</p><small>'+(eligible.ok?(eligible.cost?'Unlock · '+eligible.cost+' Coin':'Unlocked'):esc(eligible.reason))+'</small>'+action('transform-aspect',i.aspect===name?'Active':eligible.cost?'Unlock and awaken':'Awaken',id+'|'+name)+'</article>';}).join('')+'</div>');}
function reconcileEquipmentStats(i,before){const now=E.stats(i,spOf(i));i.hp=Math.max(0,Math.min(i.hp,now.hp));E.normalizeResources(i,spOf(i));}

function specialtyMenu(){const a=adventureState();showModal('Spirimon Training Specialties','<p>Assign a permanent training focus to a bonded Spirimon for 100 Coin. Each focus strengthens a different approach.</p>'+party().map(i=>'<div class="modal-section"><b>'+esc(spOf(i).forms[i.appearance])+'</b> · '+esc(i.specialty||'Untrained')+'<div class="btn-row">'+['Guardian','Striker','Mystic','Sprinter'].map(k=>action('specialty-train',k,i.id+'|'+k)).join('')+'</div></div>').join(''));}
function rareVariantMenu(){const a=adventureState();showModal('Rare Spirimon Variants','<p>Each Spirimon has a persistent rare signature. Discover variants through exploration and training.</p>'+s.spirits.slice(0,30).map(i=>'<p>'+esc(spOf(i).forms[i.appearance])+' · '+(i.rareVariant?'✦ Radiant variant':'Standard')+'</p>').join(''));}
function arcadeMenu(){sideActivity=null;const a=adventureState(),records=a.activityRecords||{};showModal('Guild side activities','<p>Observation, rhythm practice, regional jobs and nighttime festivals. No Coin entry fee. Failed activities cost 10% of maximum Spiritual Energy; rewards follow skill and completed work.</p>'+Object.entries(records).map(([kind,r])=>'<p>'+esc(kind)+': '+r.wins+' successes / '+r.attempts+' attempts · Best '+Math.round(r.best*100)+'%</p>').join('')+'<div class="btn-row">'+action('activity-start','Sigil observation','observation')+action('activity-start','Rhythm practice','rhythm')+action('regional-jobs','Regional jobs')+(currentRegion().town&&isNight()?action('activity-start','Lantern Festival','festival'):'')+action('adventure-menu','Return')+'</div>');}

function questBoard(role){
 const quests=E.questTemplates().filter(q=>q.role===role),log=questState();
 for(const q of quests)if(log[q.id]&&typeof log[q.id]==='object')log[q.id]=E.advanceQuest(s,q,log[q.id]);
 showModal('Local requests','<p>Accept requests from locals, complete their objectives in order, then return for your reward. Higher-tier requests require guild rank.</p>'+quests.map(q=>{
 const record=log[q.id],completed=record==='completed',active=record&&typeof record==='object',eligible=E.questEligible(s,q),stage=E.questStage(s,q,record);
 const step=q.steps[Math.min(stage.index,q.steps.length-1)],requirements=q.requirements?.rank?' · Guild rank '+q.requirements.rank+' required':'';
 const progress=completed?'Completed':stage.complete?'Ready to claim':active?'Stage '+(stage.index+1)+'/'+q.steps.length+' · '+stage.progress+'/'+step.count+' '+step.goal:'Not accepted';
 return '<div class="modal-section"><b>'+esc(q.title)+'</b><p>'+esc(q.difficulty)+' · '+q.steps.length+' stage(s)'+esc(requirements)+'</p><p>'+esc(q.description)+'</p><p>'+esc(progress)+'</p><p>Reward: '+Object.entries(q.reward).map(([k,v])=>v+' '+esc(k)).join(' · ')+' · Procedural Held Item</p><div class="btn-row">'+(completed?'Completed':!record?(eligible?action('quest-accept','Accept request',q.id):'Locked · Reach rank '+q.requirements.rank):stage.complete?action('quest-claim','Claim reward',q.id):'In progress')+'</div></div>';
 }).join(''));save();
}
function questAction(id,claim=false){
 const q=E.questTemplates().find(x=>x.id===id);if(!q)return;
 const log=questState();
 if(claim){
  const giver=s.questGivers?.[id];if(giver&&s.activeNPC?.id!==giver.id)return toast('Return to '+giver.name+' in '+giver.region+'.');
  if(!log[id]||typeof log[id]!=='object')return;
  log[id]=E.advanceQuest(s,q,log[id]);
  if(!E.questStage(s,q,log[id]).complete)return;
  for(const [item,amount] of Object.entries(q.reward)){if(item==='coins')s.inventory.coins+=amount;else s.inventory[item]=(s.inventory[item]||0)+amount;}
  awardEquipment('quest-item-'+id,'Quest: '+q.title,Math.max(5,s.rank*10),q.requirements?.rank>=4?'Epic':q.requirements?.rank>=2?'Rare':'Uncommon');log[id]='completed';SE.gainSealerXP(s,40,'quest:'+id);SE.awardAttribute(s.sealer,'quest:'+id,{attribute:'control',points:1});const learnedSupport=SE.learnSupport(s,'quest:'+id,'Quest discovery');if(learnedSupport)note('Learned '+learnedSupport.name);note('Completed quest: '+q.title);save();questBoard(q.role);return;
 }
 if(log[id]||!E.questEligible(s,q))return;
 log[id]={stage:0,baseline:E.questMetric(s,q.steps[0].goal)};s.questGivers??={};if(s.activeNPC)s.questGivers[id]={...s.activeNPC,region:currentRegion().name,x:s.interior?.outside?.x??s.activeNPC.x,y:s.interior?.outside?.y??s.activeNPC.y};
 note('Accepted quest: '+q.title);save();questBoard(q.role);
}
function questEvent(goal){s.questCounters??={};s.questCounters[goal]=(s.questCounters[goal]||0)+1;for(const q of E.questTemplates()){const record=questState()[q.id];if(record&&typeof record==='object')s.questLog[q.id]=E.advanceQuest(s,q,record);}}
function challengerState(){s.challengers??={rivalMatches:0,villainMatches:0,rivalLevel:0,villainLevel:0,villainWins:0,firstTriggered:false,lastTransition:''};return s.challengers;}
function challengeAtTransition(oldRegion,newRegion){if(!s.spirits.length||battle||s.interior||modal)return false;const state=challengerState();const oldTown=oldRegion?.town,newTown=newRegion?.town;if(!oldTown&&!newTown)return false;if(oldTown&&newTown&&(oldRegion.settlementKey||oldRegion.key)===(newRegion.settlementKey||newRegion.key))return false;const transition=oldRegion.key+'>'+newRegion.key;if(state.lastTransition===transition)return false;state.lastTransition=transition;const kind=E.challengerRoll(s.seed,s.steps,transition,state.rivalMatches+state.villainMatches);if(!kind)return false;if(kind==='villain'&&Math.random()>SE.encounterMultiplier(s.sealer,newRegion.danger))return false;startChallenger(kind);return true;}
function firstRivalMatch(){const q=challengerState();return !(q.rivalMatches||q.rivalWins||s.npcSealers?.rowan||s.npcSealers?.['challenger:rival']);}
function challengerTeam(kind,level,count,reg){
 const introductory=kind==='rival'&&firstRivalMatch();
 const size=introductory?1:E.challengerTeamSize(count,level);
 const team=[];
 for(let n=0;n<size;n++){
  const r=E.rng(E.hash(s.seed,'challenger-team',kind,n,Math.floor(count/2)));
  const sp=speciesFor(reg,r);
  const lv=introductory?1:Math.max(reg.minLevel||reg.danger||1,level+(n%3===0?1:0));
  const form=lv>=36?2:lv>=16?1:0;
  team.push(E.heal(E.makeIndividual(sp,lv,form,r),sp));
 }
 return team;
}
let challengerApproach=null;
function approachEntry(kind){
 const x=s.player.x,y=s.player.y;
 const sides=[[x-7,y],[x+7,y],[x,y-5],[x,y+5]];
 const candidates=sides.flatMap(([sx,sy],side)=>{const a=[];for(let radius=0;radius<=4;radius++)for(const offset of radius===0?[0]:[-radius,radius]){
 const tx=side<2?sx: sx+offset,ty=side<2?sy+offset:sy;
 if(Math.abs(tx-x)+Math.abs(ty-y)<4)continue;
 if(E.walkable(E.tile(s.seed,tx,ty),true,true)&&!buildingSpriteBlocked(tx,ty))a.push({x:tx,y:ty,score:radius*3+Math.abs(tx-x)+Math.abs(ty-y)});
 }return a;});
 candidates.sort((a,b)=>a.score-b.score);
 return candidates[0]||{x:x-5,y};
}
function challengerPath(from,to){
 const queue=[from],visited=new Set([from.x+','+from.y]),previous=new Map(),dirs=[[0,1],[1,0],[-1,0],[0,-1]];
 const goal=p=>Math.abs(p.x-to.x)+Math.abs(p.y-to.y)<=1;
 let found=null;
 for(let head=0;head<queue.length&&head<450;head++){
  const p=queue[head];if(goal(p)){found=p;break;}
  for(const [dx,dy] of dirs){const x=p.x+dx,y=p.y+dy,key=x+','+y;if(visited.has(key)||Math.abs(x-from.x)>15||Math.abs(y-from.y)>12||!(from.role?trainerCanTraverse(E.tile(s.seed,x,y),from.swimming):E.walkable(E.tile(s.seed,x,y),true,true))||buildingSpriteBlocked(x,y))continue;visited.add(key);previous.set(key,p);queue.push({x,y});}
 }
 if(!found)return [];
 const path=[];for(let p=found;p&&!(p.x===from.x&&p.y===from.y);p=previous.get(p.x+','+p.y))path.unshift(p);
 return path;
}
function startChallenger(kind){
 if(!lead()||battle||challengerApproach||challengerState().pending)return;
 const state=challengerState(),reg=currentRegion(),levels=party().map(i=>i.level),average=levels.reduce((a,b)=>a+b,0)/Math.max(1,levels.length),previous=state[kind+'Level']||0,introductory=kind==='rival'&&firstRivalMatch(),level=introductory?1:E.challengerLevel(average,reg.minLevel||reg.danger||1,previous),count=state[kind+'Matches']||0,team=challengerTeam(kind,level,count,reg),dialogue=E.CHALLENGER_DIALOGUE[kind]||E.CHALLENGER_DIALOGUE.villain,speech=dialogue[E.hash(s.seed,kind,count,reg.key)%dialogue.length];
 state[kind+'Matches']=count+1;state[kind+'Level']=level;
 state.pending={kind,team,enemy:team[0],introductory,dialogue:introductory?'Let’s start gently. My Spirimon is level one—I’ll hold back while you get used to battling.':speech};
 const entry=approachEntry(kind),path=challengerPath(entry,s.player);
 challengerApproach={kind,x:entry.x,y:entry.y,path,stepAt:performance.now()+350,started:performance.now(),face:'down'};
 queuedStep=null;keys.clear();save();render();
}
function resumePendingChallenger(time){
 const pending=challengerState().pending;if(!pending||challengerApproach||battle||modal||s.cave||s.interior||view!=='explore')return;
 const saved=pending.npc&&Object.values(s.waitingEnemies||{}).flat().find(n=>n.id===pending.npc.id),entry=saved||approachEntry(pending.kind);
 challengerApproach={kind:pending.kind,npcId:pending.npc?.id,x:entry.x,y:entry.y,path:challengerPath(entry,s.player),stepAt:time+350,started:time,face:entry.face||'down',role:entry.role,swimming:!!entry.swimming};queuedStep=null;keys.clear();
}
function advanceChallenger(time){
 if(!challengerApproach)resumePendingChallenger(time);
 const a=challengerApproach;if(!a||battle||modal)return;
 if(time<a.stepAt)return;
 if(a.path.length){const next=a.path.shift();a.face=next.x>a.x?'right':next.x<a.x?'left':next.y>a.y?'down':'up';a.x=next.x;a.y=next.y;if(a.npcId){npcWander.set(a.npcId,{x:a.x,y:a.y,face:a.face});for(const group of Object.values(s.waitingEnemies||{})){const n=group.find(n=>n.id===a.npcId);if(n)Object.assign(n,{x:a.x,y:a.y,face:a.face});}}a.stepAt=time+230;return;}
 if(Math.abs(a.x-s.player.x)+Math.abs(a.y-s.player.y)>2&&time-a.started<9000){a.path=challengerPath({x:a.x,y:a.y,role:a.role,swimming:a.swimming},s.player);a.stepAt=time+230;if(a.path.length)return;}
 challengerApproach=null;
 const pending=challengerState().pending;if(!pending)return;
 if(pending.npc)return beginChallenger();
 showModal(a.kind==='rival'?'Rowan challenges you!':'An enemy agent confronts you!','<p>'+esc(pending.dialogue)+'</p><p>'+pending.team.length+' Spirimon · Levels '+pending.team.map(i=>i.level).join(', ')+'</p><div class="btn-row">'+action('challenger-fight','Face the challenge','','btn primary')+'</div>',{lock:true,kind:'challenge'});
}
function beginChallenger(){const pending=challengerState().pending;if(!pending)return;challengerState().pending=null;challengerApproach=null;startBattle(pending.team[0],null,true,{sealerId:pending.npc?.role==='trainer'?'trainer:'+pending.npc.id:'challenger:'+pending.kind,npc:pending.npc,introShown:true});if(battle){battle.challenger=pending.kind;battle.encounterNPC=pending.npc;if(pending.npc)battle.dialogueIdentity=pending.npc;configureEnemyRoster(pending.team);if(pending.introductory){battle.introductoryRival=true;for(const u of battle.enemyRoster)u.introductoryRival=true;}battle.teamTotal=pending.team.length;battle.log=[pending.npc?(pending.npc.title||pending.npc.name)+' challenges you!':pending.kind==='rival'?'Rowan challenges you!':'An enemy agent challenges you!',...battle.log];save();render();}}
function startBattle(enemy,roamer=null,trainer=false,options={}){
 const mapSnapshot=trainer?cloneScene():null;
 s.mountedSteed=null;
 if(!party().length)return toast('Form your first bond before challenging a Spirimon.');
 closeModal();const q=SE.ensureSealer(s);SE.beginSealerBattle(q);SE.autoAssignSupport(s);delete q.fieldTask;party().forEach(i=>{E.applyUnitDifficulty(i,spOf(i),s.settings?.difficulty||'normal','player');E.resetCombat(i);});enemy=structuredClone(enemy);E.applyUnitDifficulty(enemy,spOf(enemy),s.settings?.difficulty||'normal','enemy');E.resetCombat(enemy);
 if(!trainer)equipWildItem(enemy,spOf(enemy));else BAI.prepareOpponent(enemy,spOf(enemy),s.rank,E.rng(E.hash(s.seed,enemy.id,'loadout')));
 discover(spOf(enemy),enemy.appearance);battle={enemy,enemyRoster:[enemy],ally:lead()?.id||s.party[0],roamer,trainer,round:1,log:[trainer?'A Sealer challenges you.':'Wild '+spOf(enemy).forms[enemy.appearance]+' appeared!'],rt:RT.createRealTimeState(q.clockMs),multi:{allies:[],enemies:[],reserves:[enemy],orders:{}},participants:[],rtAnimations:[]};
 battle.introShown=!!options.introShown;battle.sealerKey=options.sealerId||'trainer:'+enemy.species;if(trainer){battle.dialogueIdentity=options.npc||{id:battle.sealerKey,name:/rowan|rival/.test(battle.sealerKey)?'Rowan':'Opposing Sealer'};}battle.enemySealer=trainer?persistentEnemySealer(battle.sealerKey,[enemy]):null;
 const ctx=realTimeContext(),climate=s.cave?null:mapWeather().kind,weather=climate==='heat'?'sun':climate==='clear'?null:climate;E.bindBattlefield(ctx.teams.a,ctx.teams.b,{weather,ambientWeather:weather});RT.deploySpirimon(battle.rt,ctx,'b',enemy);
 const first=party().find(i=>i.id===q.leadId&&i.hp>0)||party().filter(i=>i.hp>0).sort((a,b)=>SE.manifestationCost(q,a,spOf(a))-SE.manifestationCost(q,b,spOf(b)))[0];
 if(first){const result=RT.deploySpirimon(battle.rt,ctx,'a',first);if(result.ok)battle.participants.push(first.id);}
 applyRealTimeContext(ctx);ensureRealTimeBattle();commit=first?.commit??.5;style='normal';selectedMove=0;movePreviewKey=null;battleMode=ctx.active.a.length?'main':'deploy';view='explore';TUTORIAL.beginBattleLesson(s,battle);battle.dialogueGate=true;save();render();queueBattleIntroduction(battle,mapSnapshot);
}
function trainerBattle(){if(firstRivalMatch()){closeModal();startChallenger('rival');return;}const r=E.rng(E.hash(s.seed,'rowan',s.rank,s.wins)),sp=speciesFor(currentRegion(),r);startBattle(E.heal(E.makeIndividual(sp,4+s.rank*3,0,r),sp),null,true,{sealerId:'rowan'});}

function combatTagsHTML(i){return battleView.combatTagsHTML(...arguments);}
function doubleHUDsHTML(){return battleView.doubleHUDsHTML(...arguments);}

function battleHTML(){if(!battle)return '';if(!battle.rt||battle.rt.version!==2)ensureRealTimeBattle();return realTimeBattleHTML();}


function currentBattleLayout(canvas=$('#battle-canvas')){
 return battleStageLayout({height:canvas?.height||550,compact:globalThis.matchMedia?.('(pointer:coarse), (max-width:1024px), (max-height:600px)').matches||false,multi:!!battle?.multi,
  allies:(battle?.multi?.allies||[battle?.ally]).map(id=>s.spirits.find(i=>i.id===id)),enemies:battle?.multi?.enemies||[battle?.enemy]});
}
function positionBattleHUDs(canvas,layout){
 const stage=canvas.parentElement;if(!stage)return;
 const signature=[layout.compact,canvas.height,...['a','b'].flatMap(side=>layout[side].map(p=>side+p.slot))].join('|');
 if(stage.dataset.battleLayout===signature)return;stage.dataset.battleLayout=signature;
 stage.classList.toggle('compact-battle-scene',layout.compact);stage.classList.toggle('short-battle-stage',stage.getBoundingClientRect().height<180);
 for(const panel of stage.querySelectorAll('.classic-hud')){
  const side=panel.classList.contains('ally')?'a':'b',slot=Number(panel.className.match(/slot-(\d+)/)?.[1]||0),point=layout[side].find(p=>p.slot===slot);
  panel.hidden=!point;if(!point||!layout.compact)continue;panel.dataset.battleCount=layout[side].length;
  for(const [key,value]of Object.entries(point.hud))panel.style.setProperty('--battle-hud-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),value+'%');
 }
 stage.style.setProperty('--battle-log-top',layout.b.length===3?'40%':'3%');
 stage.style.setProperty('--battle-log-left',layout.b.length===3?'2%':'auto');
 stage.style.setProperty('--battle-log-right',layout.b.length===3?'auto':'2%');
}
function reducedBattleMotion(){return s.settings.battleEffects==='reduced'||s.settings.battleEffects!=='full'&&!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
function drawBattle(anim=null){
 const canvas=$('#battle-canvas');if(!canvas||!battle)return;const rect=canvas.getBoundingClientRect(),H=Math.max(240,Math.round(1000*rect.height/Math.max(1,rect.width)));if(canvas.height!==H)canvas.height=H;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const now=battle.damageVisualMs??battle.rt?.elapsedMs??0,reduced=reducedBattleMotion(),frame=screenEffects(battle.rtAnimations||[],now,{reduced});battle.visualFrame=frame;
 c.save();c.translate(frame.x,frame.y);c.filter=frame.invert?'invert('+frame.invert+')':'none';
 const reg=currentRegion(),ash=reg.biome.kind==='ash',fen=reg.biome.kind==='fen';
 const colors=ash?['#c4b77c','#b1a765','#9d9656','#8f8849']:fen?['#9bc6aa','#7bb797','#5c9c7c','#4d8968']:['#c1f49a','#a5e677','#89d461','#74c34e'];
 c.fillStyle=colors[0];c.fillRect(-8,-8,1016,H+16);
 for(let band=0;band<20;band++){c.fillStyle=colors[Math.min(3,Math.floor(band/6))];c.fillRect(0,Math.floor(band*H/20),1000,Math.ceil(H/20));for(let n=0;n<9;n++){c.fillStyle=band%2?'#d5e8a51c':'#285d2f14';c.fillRect((n*137+band*39)%1000,band*H/20+8,75+band*4,3);}}
 const platform=(x,y,rx,ry)=>{c.fillStyle=ash?'#8e7851':fen?'#47795d':'#5d8e42';c.beginPath();c.ellipse(x,y,rx,ry+6,0,0,Math.PI*2);c.fill();c.fillStyle=ash?'#c8b785':fen?'#97bd8e':'#b7c881';c.beginPath();c.ellipse(x,y-5,rx-4,ry,0,0,Math.PI*2);c.fill();c.fillStyle=ash?'#aa9a67':fen?'#5d9a70':'#82ae57';for(let n=0;n<70;n++){const r=E.rng(E.hash(x,n)),a=r()*Math.PI*2,d=Math.sqrt(r());c.fillRect(x+Math.cos(a)*d*(rx-12),y-5+Math.sin(a)*d*(ry-6),3+Math.floor(r()*6),2);}c.fillStyle='#477f3e';for(let n=0;n<32;n++){const a=n*Math.PI*2/32,xx=x+Math.cos(a)*(rx-4),yy=y-5+Math.sin(a)*ry;c.fillRect(xx,yy-3,2,6);}};
 const layout=currentBattleLayout(canvas);positionBattleHUDs(canvas,layout);
 for(const side of ['b','a'])for(const point of layout[side])platform(point.x,point.ground,point.rx,point.ry);
 c.filter='none';c.fillStyle='rgba(8,7,30,'+frame.dim+')';c.fillRect(-8,-8,1016,H+16);
 canvas.parentElement?.style.setProperty('--battle-focus-opacity',String(1-frame.dim*.5));
 c.filter=frame.invert?'invert('+frame.invert+')':'none';
 for(const side of ['b','a'])for(const point of layout[side]){
  const unit=(side==='a'?(battle.multi?.allies||[battle.ally]).map(id=>s.spirits.find(i=>i.id===id)):battle.multi?.enemies||[battle.enemy])[point.slot];
  if(!unit)continue;
  warmTechniqueArtwork(battle,unit.id,()=>battleMoves(unit));
  const motionEvent=(battle.rtAnimations||[]).filter(e=>e.actor===unit.id&&e.at<=now&&now-e.at<600).at(-1),age=motionEvent?now-motionEvent.at:-1;
  const hit=(battle.damageReactions||[]).filter(e=>e.target===unit.id&&e.at<=now).at(-1),pose=battlePose(motionEvent?.move,age,{side,time:now,hitAge:hit?now-hit.at:-1,reduced});
  const motion=motionEvent&&!reduced?techniqueMotion(motionEvent.move,side,age,point.size):{x:0,y:0};
  const {x,ground,size,rx,ry}=point,offset=anim?.side===side&&(anim.actor??0)===point.slot?anim.offset:0;
  drawAspectAura(c,unit,x-size/2,ground-size,size);
  drawBattleSpirit(c,spOf(unit),unit.appearance,x-size/2+offset+motion.x,ground-size+motion.y,size,side,pose);
 }
 c.restore();
}

function battleTeams(){return battleSession.battleTeams(...arguments);}

function enemyOnly(message){if(!battle)return;if(message)battle.log.push(message);battle.message=message||battle.message;save();render();}

function recoverAtShrine(){
 const shrine=SW.blackoutShrine(s);s.player.x=shrine.x;s.player.y=shrine.y+1;s.player.face='up';s.safe={x:s.player.x,y:s.player.y};s.lastShrine={id:shrine.id,x:shrine.x,y:shrine.y};delete s.interior;delete s.cave;s.mountedSteed=null;view='explore';challengerApproach=null;resetExplorationMotion();
 return {...SE.blackoutRecovery(s,shrine.id),shrineName:shrine.name};
}
function drawnBattle(){if(battleClosingDialogue('draw',drawnBattle))return;recordCompetitionDefeat();endCombatState();battle=null;const recovery=recoverAtShrine();save();render();showModal('Both bonds fall quiet.','<p>Both teams were overcome together. You blacked out and woke at '+esc(recovery.shrineName)+'. Your attuned Spirimon are restored.'+(recovery.waitedMs?' You rested until the Shrine renewed at the next day/night transition.':'')+' There is no victory reward or defeat penalty; this Shrine is used until its next reset.</p>'+action('close','Continue'));}

function endCombatState(){if(!battle)return;E.awardBattleEVs(battle,s.spirits,spOf);view='explore';s.sanctuaryUntilStep=Math.max(s.sanctuaryUntilStep||0,(s.steps||0)+8);TUTORIAL.endBattleLesson(s,battle);SE.endSealerBattle(s.sealer);if(battle.enemySealer){SE.endSealerBattle(battle.enemySealer);battle.enemySealer.lastSeenClock=s.sealer.clockMs;}const teams=battleTeams();for(const u of [...teams.allies,...teams.enemies]){if(battle.rt)RT.preserveAfflictions(battle.rt,u);else E.resetCombat(u);}}

function advanceBossPhase(){if(!battle?.boss||battle.enemy.hp<=0)return;const boss=battle.boss,max=E.stats(battle.enemy,spOf(battle.enemy)).hp,ratio=battle.enemy.hp/max;if(boss.phase===0&&ratio<=.65){boss.phase=1;boss.shield=Math.max(0,boss.shield-1);battle.enemy.ward=true;battle.enemy.pp=Math.min(E.stats(battle.enemy,spOf(battle.enemy)).pp,(battle.enemy.pp||0)+15);battle.log.push('The arena seal erupts! The boss raises a ward and restores 15 Stamina.');}else if(boss.phase===1&&ratio<=.3){boss.phase=2;boss.shield=0;battle.enemy.battleStyle='strong';battle.enemy.status=null;battle.log.push('FINAL PHASE: the boss shatters its ward and fights without restraint!');}battle.message=battle.log.at(-1);}

function recordBattleQuestProgress(won){
 if(!won.trainer)return;
 const rival=won.challenger==='rival'||['rowan','challenger:rival'].includes(won.sealerKey);
 if(rival){const state=challengerState();state.rivalWins=(state.rivalWins||0)+1;if(!s.quests.rival){s.quests.rival=true;s.friendships['rival-0,0']=(s.friendships['rival-0,0']||0)+8;}}
 if(won.challenger==='villain'||won.sealerKey==='challenger:villain'){const state=challengerState();state.villainWins=(state.villainWins||0)+1;}
}
function winBattle(){if(battleClosingDialogue('won',winBattle))return;endCombatState();const won=battle,aftermath=encounterAftermath(battle,'won'),ally=s.spirits.find(i=>i.id===won.ally),sp=spOf(ally),rewards=battleRewards(won,s.rank),xp=rewards.xp,shares=participantRewards(won,s.spirits,xp),advancements=[];for(const share of shares){const member=s.spirits.find(u=>u.id===share.id),change=gainSpirimonXP(member,spOf(member),share.xp);advancements.push(change);member.bond=Math.min(100,member.bond+4);}const result=advancements.find(r=>r.evolved||r.levels)||advancements[0]||{};if(advancements.some(change=>change.levels))audio.progressionCue('level');s.wins++;recordBattleQuestProgress(won);SE.gainSealerXP(s,rewards.sealerXP);if(won.adventure){SE.trainSealer(s,'victory:'+won.adventure.kind+':'+won.adventure.id,{ritual:true});const learned=SE.learnSupport(s,'victory:'+won.adventure.kind+':'+won.adventure.id,'Encounter discovery');if(learned)note('Discovered support technique: '+learned.name);}if(won.adventure){const a=adventureState(),{kind,id}=won.adventure;if(s.cave?.temple)TP.recordTrialVictory(s,kind,id);if(kind==='faction'||kind==='faction-guard')FC.recordVictory(s,kind,id);if(kind==='temple-trainer')note('Temple Sealer defeated. The physical stair seal opens!');if(kind==='clan'&&!a.crests.includes(id)){a.templeRecords??={};a.templeRecords[id]={philosophy:won.philosophy||s.cave?.philosophy,templeSeed:s.cave?.templeSeed};if(s.cave?.temple===id)caveLeave();a.crests.push(id);note('Earned '+A.CLANS.find(c=>c.id===id)?.crest+'!');}if(kind==='faction'&&!a.bosses.includes(id)){a.bosses.push(id);s.inventory.coins+=200;note('Defeated a hostile faction leader!');}if(kind==='legend'&&!a.legends.includes(id)){a.legends.push(id);s.inventory.ethers=(s.inventory.ethers||0)+3;note('An ancient legend has been overcome!');}if(kind==='facility'){a.facilityWins=(a.facilityWins||0)+1;a.facilityRecords??={};const facilityId=A.FACILITY_TYPES.some(f=>f.id===id)?id:'arena';a.facilityRecords[facilityId]=(a.facilityRecords[facilityId]||0)+1;s.inventory.coins+=A.facilityChallenge(facilityId,a.facilityRecords[facilityId],s.seed).reward;note('Won ranked facility match '+a.facilityWins+'!');}if(kind==='guild-trial'&&!a.guildTrials.includes(id)){a.guildTrials.push(id);note('Completed Guild trial: '+id);}if(kind==='facility'){const progress=A.recordFacilityResult(a,id,true);const run=a.facilityRuns[id];if(run){run.vitality=Object.fromEntries(party().map(u=>[u.id,{hp:u.hp,pp:u.pp,willpower:u.willpower}]));run.energy=s.sealer.energy;}if(progress.complete)note('Facility circuit complete!');}if(kind==='championship'){const progress=A.recordChampionshipResult(a,true);if(progress.complete){s.inventory.coins+=1000;note('You are Champion of the Seals!');}else note('Championship match won. Continue to '+A.CHAMPIONSHIP_STAGES[a.championship.stage].name+'.');}}for(const q of E.questTemplates()){const record=questState()[q.id];if(record&&typeof record==='object')s.questLog[q.id]=E.advanceQuest(s,q,record);}const reward=rewards.coins;if(reward)s.inventory.coins+=reward;renown(won.trainer?45:12);awardBattleEquipment(won);if(won.roamer)removeRoamer(won.roamer);battle=null;ensurePlayerOnPath();note('Won '+(won.trainer?'a guild match':'a wild battle')+' with '+sp.forms[ally.appearance]+'.');save();render();showModal(advancements.some(change=>change.levels)?'Level up!':advancements.some(change=>change.evolved)?'A new form awakens.':'A bond grows stronger.',aftermath+levelUpHTML(advancements)+(advancements.some(change=>change.levels||change.evolved)?'':'<div style="text-align:center">'+sprite(sp,ally.appearance,180)+'</div>')+(won.trainer?'<p>'+esc(s.player?.name||'You')+' got '+reward+' Coin for winning!</p>':'')+'<p>You earned '+xp+' total experience, divided among '+shares.length+' participant(s): '+shares.map(share=>esc(spOf(s.spirits.find(u=>u.id===share.id)).forms[s.spirits.find(u=>u.id===share.id).appearance])+' +'+share.xp+' XP').join(', ')+'.'+(won.itemFinds?.length?' Held Items: '+won.itemFinds.map(esc).join(', ')+'.':'')+(result.evolved?' Previous forms remain available as cosmetic appearances.':'')+(!result.levels&&!result.evolved&&result.learned?.length?' New techniques unlocked: '+result.learned.map(m=>esc(m.name)).join(', ')+'. Practice at a safe place to equip them.':'')+'</p><div class="btn-row">'+(['facility','championship'].includes(won.adventure?.kind)?action('competition-continue','Continue competition',won.adventure.kind):'')+action('close','Continue exploring','','btn primary')+'</div>');for(const change of advancements)if(change.evolved)transformSpirit(change.species,change.previousForm,change.individual.form);}
function loseBattle(){if(battleClosingDialogue('lost',loseBattle))return;const aftermath=encounterAftermath(battle,'lost');recordCompetitionDefeat();endCombatState();const items={seals:Math.floor(s.inventory.seals/3),offerings:Math.floor(s.inventory.offerings/3),tonics:Math.floor(s.inventory.tonics/3),ethers:Math.floor((s.inventory.ethers||0)/3)};for(const k of Object.keys(items))s.inventory[k]-=items[k];items.spiritDraughts=Math.floor((s.inventory.spiritDraughts||0)/3);s.inventory.spiritDraughts-=items.spiritDraughts;s.drops.push({x:s.player.x,y:s.player.y,items});const cost=Math.min(s.inventory.coins,20+s.rank*5);s.inventory.coins-=cost;battle=null;const recovery=recoverAtShrine();save();render();showModal('You blacked out.',aftermath+'<p>'+esc(s.player?.name||'You')+' has no Spirimon left that can battle! '+esc(s.player?.name||'You')+' blacked out!</p><p>You woke at '+esc(recovery.shrineName)+'. Your attuned Spirimon are restored.'+(recovery.waitedMs?' You rested until the Shrine renewed at the next day/night transition.':'')+' Recovery cost '+cost+' Coin. Your dropped supplies are waiting where you fell; press E nearby to retrieve them.</p><div class="btn-row">'+action('close','Continue your journey','','btn primary')+'</div>');}
function battleSeal(extra=battle?.sealExtra||0,targetId=null,approved=false,item=false){
 if(!battle||battle.trainer||battle.rt.paused||battle.lesson||(!item&&battle.rules?.noSupport)||(item&&battle.rules?.noItems))return;const target=targetId?battle.multi.enemies.find(u=>u.id===targetId):battle.multi.enemies[battle.enemyTargetSelection||0]||battle.enemy;if(!target||target.hp<=0)return toast('Select a living wild Spirimon.');
 if(item&&s.inventory.seals<1)return toast('No seal catalysts remain.');const quote=item?QOL.itemSealQuote(target,spOf(target),s.inventory.quality):SE.sealInvestment(s.sealer,target,spOf(target),1,extra);if(!quote.ok)return toast(quote.reason||'This attempt costs '+quote.cost+' Spiritual Energy.');if(!item&&SE.vowViolation(s.sealer,'seal',{extra:quote.extra})&&!approved)return warnVow(()=>battleSeal(extra,targetId,true));if(!claimRealTimeUtility(3500))return;if(approved)SE.breakVow(s.sealer,true);
 const result=item?{...quote,success:Math.random()<quote.chance}:SE.commitSeal(s.sealer,target,spOf(target),1,extra,Math.random,{breakVow:approved});if(!result.ok)return toast(result.reason);if(item)s.inventory.seals--;battle.sealExtra=0;RT.synchronizeTimers(battle.rt,realTimeContext());
 if(result.success){if(battle.adventure?.kind==='legend'){const a=adventureState();if(!a.legends.includes(battle.adventure.id))a.legends.push(battle.adventure.id);}const roamer=battle.roamer;endCombatState();battle=null;capture(target,roamer);save();render();showModal('Spirimon Sealed!','<p>Gotcha! '+esc(spOf(target).forms[target.appearance])+' was Sealed!</p><div style="text-align:center">'+sprite(spOf(target),target.appearance,180)+'</div>'+action('close','Continue exploring'));}else{battle.log.push('The seal breaks. '+(item?'One catalyst was spent; no Spiritual Energy.':result.cost+' Spiritual Energy was spent.'));save();render();}
}

function profile(){const q=SE.ensureSealer(s);showModal(s.player.name+', '+rankName(),spiritualEnergyHTML(q)+'<p>Sealer level '+q.level+' · XP '+q.xp+' / '+(80+q.level*20)+'<br>Guild rank '+s.rank+' · '+s.wins+' victories<br>Lead: '+esc(s.spirits.find(u=>u.id===q.leadId)?spOf(s.spirits.find(u=>u.id===q.leadId)).forms[s.spirits.find(u=>u.id===q.leadId).appearance]:'None')+' · free manifestation<br>Training milestones '+q.training+' · Ritual discoveries '+q.rituals.length+'</p><p>At zero Energy: 15% base exhaustion, reduced by bond. Any positive Energy removes it. The lead can always be released.</p><div class="btn-row">'+action('support-prepare','Prepare support')+action('spiritual-recovery','Commune / Meditate')+action('field-ritual-menu','Cooperative rituals')+'</div><label for="rename">Sealer name</label><input id="rename" value="'+esc(s.player.name)+'" maxlength="24"><div class="btn-row">'+action('rename','Save name')+'</div>');}

function exportSave(){const payload=savePayload(),blob=new Blob([JSON.stringify(payload)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='spirimon-'+s.seed+'-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Save backup exported.');}
async function applySavePayload(data){
 cancelArtworkGeneration();s=E.resetForWorldLayout(data.save);queue=s.generationQueue||[];SE.ensureSealer(s);heldState();
 library={};libraryDirty.clear();for(const sp of data.library||[])if(sp?.id){E.migrateSpecies(sp);library[sp.id]=sp;libraryDirty.add(sp.id);}
 if(s.interior)W.normalizeInteriorPosition(s.interior);installRoster();normalizeWildPopulation();battle=s.battle||null;
 if(battle)ensureRealTimeBattle();if(!battle&&!s.interior&&!s.cave)ensurePlayerOnPath();closeModal();discoverRegion();save();render();
}
async function importSave(file){
 if(!file)return;if(file.size>150*1024*1024)return toast('Backup is too large.');
 try{const data=decodeSavePayload(await file.text());await dbPut('saves',structuredClone(s),'before-import');await applySavePayload(data);await persist();toast('Backup restored. Your previous world was kept as a recovery save.');}
 catch(error){toast('Could not import: '+error.message);}
}
function changeDifficulty(mode){if(battle)return toast('Change difficulty outside battle.');E.applyWorldDifficulty(s,mode);resetExplorationMotion();save();render();settings();toast(difficultyDescription(s.settings.difficulty));}

let pendingSubtypePlan=null;
function showSubtypeCatalog(type='Beast'){showModal('Types & subtypes',subtypeCatalogHTML(type,{esc,action}),{wide:true});}
function showSubtypePlanner(){showModal('Plan a new lineage',subtypePlannerHTML({esc,action}),{wide:true});}
function previewSubtypeLineage(){
 try{const base=$('#subtype-plan-base-type')?.value,alter=$('#subtype-plan-alter-type')?.value;
  pendingSubtypePlan=E.makeSpecies(E.hash(s.seed,'subtype-plan',Date.now(),Math.random()),base,alter,undefined,{base:$('#subtype-plan-base')?.value,alter:$('#subtype-plan-alter')?.value});
  showModal('Lineage concept',subtypePreviewHTML(pendingSubtypePlan,{esc,action}),{wide:true});
 }catch(error){toast(error.message);}
}
function queueSubtypeLineage(){if(!pendingSubtypePlan)return;if(!s.settings.aiEnabled)return toast('Enable and connect artwork generation in Options first.');if(queueFresh(currentRegion(),Math.random,true,pendingSubtypePlan)){pendingSubtypePlan=null;closeModal();toast('Lineage queued with its chosen subtypes.');}}
document.addEventListener('input',event=>{if(event.target.id==='subtype-catalog-search'){const out=$('#subtype-catalog-results');if(out)out.innerHTML=subtypeNamesHTML($('#subtype-catalog-type')?.value,event.target.value,esc);}});
document.addEventListener('change',event=>{
 if(event.target.id==='subtype-catalog-type'){const out=$('#subtype-catalog-results');if(out)out.innerHTML=subtypeNamesHTML(event.target.value,$('#subtype-catalog-search')?.value,esc);}
 for(const role of ['base','alter'])if(event.target.id==='subtype-plan-'+role+'-type'){const select=$('#subtype-plan-'+role);if(select)select.innerHTML=subtypeOptionsHTML(event.target.value,esc);}
});

function settings(){showModal('Your world. Your device.',qolSettingsHTML()+'<div class="btn-row">'+action('generation-review','Review new generation designs')+action('subtype-catalog','Types & subtypes')+'</div>'+'<div class="modal-section"><h3>Difficulty</h3><p>'+esc(difficultyDescription(s.settings.difficulty))+'</p><div class="btn-row">'+Object.entries(DIFFICULTIES).map(([key,p])=>action('difficulty',p.name+(s.settings.difficulty===key?' · Selected':''),key)).join('')+'</div><p>Change outside battle. Health percentages and used Shrine records are preserved.</p></div><p>Link a device folder for automatic saving and loading. Installed desktop and Android apps remember your selected folder independently of browser storage. Browsers without persistent file access can use Export backup. Browser recovery remains a safety copy.</p><label for="battle-effects-setting">Battle effects</label><select id="battle-effects-setting"><option value="auto">Automatic · follow device motion preference</option><option value="full">Full animation effects</option><option value="reduced">Reduced motion and flashes</option></select><label for="layout-setting">Play layout</label><select id="layout-setting"><option value="auto">Automatic · emulator controls on phones</option><option value="emulator">Emulator · landscape touch controls</option><option value="desktop">Desktop · full-window map</option></select><div class="btn-row">'+action('fullscreen','Fullscreen / landscape')+'</div><div class="btn-row">'+action('calibrate','Calibrate audio / input')+action('music-toggle',s.settings.musicEnabled===false?'Enable music':'Mute music')+'</div><p class="help-line">Saved input offset: '+(s.settings.inputOffsetMs||0)+'ms. Perfect ±45ms · Good ±90ms · Fair ±150ms.</p><div class="btn-row">'+action('choose-device-save','Link device save file')+action('export','Save file / Export backup')+'<label class="btn" style="margin:0;cursor:pointer">Import backup<input type="file" id="import-file" accept=".json" hidden></label>'+action('restore-backup','Restore previous world','','btn ghost')+'</div><div class="modal-section"><p><a class="btn ghost" href="'+(globalThis.__spirimonPackaged?'https://nathan-culver.github.io/Spirimon/Spirimon.html':'./Spirimon.html')+'" download="Spirimon.html">Download game page</a></p><p class="help-line">Includes game code, world artwork, fonts and built-in creature portraits for offline play.</p><p class="help-line">For the optional local AI companion, download the full source package from the project folder.</p></div><div class="modal-section"><h3>AI Provider · automatic switching</h3><div class="btn-row">'+action('home-server','Set up / connect home AI server')+'</div><p class="help-line">Test each connection, choose a model and fallback. Text and offline providers create creature designs. Finished images require OpenAI or a connected image companion and a vision model. Unfinished Spirimon keep the mystery sprite; waiting alone does not create images.</p><label for="ai-provider">Primary provider</label><select id="ai-provider"><option value="auto">Automatic · first available</option><option value="companion">Spirimon companion · text + sprites</option><option value="openai">OpenAI · design + sprites + inspection</option><option value="ollama">Windows Ollama · text</option><option value="device">Android on-device · WebGPU text</option><option value="gemini">Gemini cloud · text</option><option value="procedural">Procedural · offline</option></select><label for="ai-fallback">Fallback</label><select id="ai-fallback"><option value="procedural">Procedural · offline</option><option value="companion">Spirimon companion</option><option value="openai">OpenAI · paid API</option><option value="ollama">Windows Ollama</option><option value="device">Android on-device</option><option value="gemini">Gemini cloud</option></select><label for="ai-companion-url">Companion service address</label><input id="ai-companion-url" type="url" placeholder="http://127.0.0.1:4317" value="'+esc(s.settings.companionUrl||'')+'"><label for="ai-companion-token">Companion pairing token (Home AI server can remember this device)</label><input id="ai-companion-token" type="password" autocomplete="off" placeholder="Required for a remote service"><p class="help-line">OpenAI: connect a key below, or set OPENAI_API_KEY on the companion service, select OpenAI, then test the provider. Your API key stays on the service. On a phone, enter your service’s HTTPS address and pairing token. OpenAI uses paid API credits; a lineage may require up to six image requests plus design and inspection calls. <a href="https://github.com/Nathan-Culver/Spirimon/blob/main/docs/openai-generation.md" target="_blank" rel="noopener">Setup instructions</a></p><label for="ai-openai-key">OpenAI API key (optional · send once to paired service)</label><input id="ai-openai-key" type="password" autocomplete="off" placeholder="Leave blank if the service already has a key"><div class="btn-row">'+action('connect-openai','Connect OpenAI key')+'</div><p class="help-line">A pairing token is required to send a key. The field clears after connecting; the key stays in the running companion’s memory and is never saved in the game. Reconnect after restarting the service, or configure its server key.</p><label for="ai-ollama-url">Ollama API URL (HTTPS relay required for a remote Windows PC)</label><input id="ai-ollama-url" placeholder="https://your-private-relay.example" value="'+esc(s.settings.ollamaUrl||'http://localhost:11434')+'"><label for="ai-cloud-key">Gemini API key (session only; never saved)</label><input id="ai-cloud-key" type="password" autocomplete="off" placeholder="Enter only when using Gemini"><label for="ai-provider-model">Model for selected provider</label><select id="ai-provider-model"><option value="">Test connection to discover models</option></select><div class="btn-row">'+action('ai-test-provider','Test provider')+action('ai-test-auto','Test automatic selection')+'</div><div id="ai-provider-status" class="settings-status">Not tested. Browser-based AI needs WebGPU; Windows Ollama needs a secure reachable URL.</div></div><div class="modal-section"><h3>Free local AI</h3><p style="margin-top:8px">The optional companion connects to Ollama for Spirimon designs and a local Stable Diffusion WebUI API for sprites. Without models, the completed original roster and your saved AI lineages keep the game playable.</p><label><input type="checkbox" id="ai-enabled" '+(s.settings.aiEnabled?'checked':'')+'> Generate future discoveries with AI</label><label for="ai-model">Installed text model</label><select id="ai-model"><option value="">Detect installed models first</option></select><label for="ai-vision-model">Artwork inspection model</label><select id="ai-vision-model"><option value="">Automatic · detect a vision model</option></select><div class="btn-row">'+action('check-ai','Check companion')+action('generate-now','Queue a new lineage')+action('resume-generation','Retry paused artwork')+action('inspect-anatomy','Inspect collection anatomy')+'</div><div id="ai-status" class="settings-status">Companion: '+(aiStatus?esc(aiStatus.message):'not checked')+'<br>Queue: '+queue.length+' lineages'+(busy?' · generating':'')+'</div><p class="help-line">New lineages require three validated sprites. Existing species retain their identities. Artwork inspection can verify anatomical equipment eligibility.</p></div><div class="modal-section"><h3>Begin another world</h3><p>Your species library stays. Export your current save first; a recovery copy is also retained.</p><label for="new-seed">World seed (optional)</label><input id="new-seed" maxlength="40" placeholder="A word, number, or leave blank"><div class="btn-row">'+action('new-world','Prepare a new world','','btn danger')+'</div></div>',{kind:'settings'});if(aiStatus?.models)fillModels();$('#battle-effects-setting').value=s.settings.battleEffects||'auto';$('#layout-setting').value=s.settings.layout||'auto';$('#ai-provider').value=s.settings.aiProvider||'auto';$('#ai-fallback').value=s.settings.aiFallback||'procedural';$('#ai-cloud-key').value=aiSessionKey;$('#ai-companion-token').value=currentCompanionToken();}
let aiSessionKey='',aiCompanionToken='',aiCompanionOrigin='';let aiProviderResult=null,activeGenerationId=null,artworkAbort=null;
function currentCompanionToken(){try{return aiCompanionOrigin===AI.companionURL(s.settings)?aiCompanionToken:'';}catch{return '';}}
let homePairingRemembered=false,homeServerStatus='Not checked.',homeServerTesting=false;
function homeServerSetup(){showModal('Your home AI server',HOME.homeServerHTML({url:s.settings.companionUrl||'',token:currentCompanionToken(),remember:homePairingRemembered,status:homeServerStatus},esc),{kind:'home-server'});}
async function restoreHomeServerPairing(){
 try{const record=await dbGet('saves',HOME.HOME_PAIRING_KEY);if(!record)return;const pair=HOME.parseHomePairing(record);if(!s.settings.companionUrl)s.settings.companionUrl=pair.origin;if(AI.companionURL(s.settings)!==pair.origin)return;aiCompanionToken=pair.token;aiCompanionOrigin=pair.origin;homePairingRemembered=true;}catch{homePairingRemembered=false;}
}
async function importHomeServerPairing(file){
 if(!file)return;try{if(file.size>10000)throw Error('This pairing file is too large.');const pair=HOME.parseHomePairing(await file.text());$('#home-server-url').value=pair.origin;$('#home-server-token').value=pair.token;$('#home-server-status').textContent='Pairing details loaded. Press Connect and test to contact this server.';}catch(error){toast(error.message);}finally{if($('#home-pair-file'))$('#home-pair-file').value='';}
}
async function connectHomeServer(){
 if(homeServerTesting)return false;const out=$('#home-server-status');let origin;
 try{
  origin=AI.companionURL({companionUrl:$('#home-server-url')?.value.trim()||''});
  const token=$('#home-server-token')?.value.trim()||'',remember=!!$('#home-server-remember')?.checked;
  if(token.length<24)throw Error('Import your private pairing file or enter its pairing token (at least 24 characters).');
  homeServerTesting=true;if(out)out.textContent='Checking your computer…';
  const config={...s.settings,companionUrl:origin},health=await AI.companionRequest(config,'/api/health',{token,timeoutMs:15000});
  if(health.name!=='Spirimon home companion')throw Error('This address is not the Spirimon home server. Update the source folder on your computer.');
  // Commit only after the service authenticates. A valid host with a missing API
  // key stays paired so its key can be connected from the existing Options UI.
  if(origin!==aiCompanionOrigin)cancelArtworkGeneration({requeue:true});
  s.settings.companionUrl=origin;aiCompanionOrigin=origin;aiCompanionToken=token;aiProviderResult=null;homePairingRemembered=remember;
  let pairingNotice='';
  try{if(remember&&!db)throw Error('Device storage is unavailable.');await dbPut('saves',remember?JSON.parse(HOME.homePairingFile(origin,token)):null,HOME.HOME_PAIRING_KEY);}catch{homePairingRemembered=false;pairingNotice=' Pairing works for this session, but saved pairing could not be updated on this device.';if($('#home-server-remember'))$('#home-server-remember').checked=false;}save();
  if(!health.openaiConfigured){homeServerStatus='Computer connected. Add your API key using server:setup on that computer, restart server:home, then test again. Options also supports a session-only key connection.'+pairingNotice;if(out)out.textContent=homeServerStatus;return false;}
  if(out)out.textContent='Computer connected. Checking OpenAI model access…';
  const status=await AI.probe('openai',config,{companionToken:token});aiProviderResult={type:'openai',status,errors:[]};
  homeServerStatus='Connected · OpenAI model access found · '+(health.supportsJobs?'Tunnel-friendly generation ready.':'Update the companion for tunnel-friendly generation.')+' Connection tests do not verify a paid image request.'+pairingNotice;
  if(out)out.textContent=homeServerStatus;return true;
 }catch(error){homeServerStatus=HOME.homeConnectionHelp(error);if(out)out.textContent=homeServerStatus;return false;}finally{homeServerTesting=false;}
}
async function enableHomeServer(){if(!await connectHomeServer())return;s.settings.aiProvider='openai';s.settings.aiEnabled=true;save();homeServerStatus+=' AI discoveries enabled; generation uses API credits.';if($('#home-server-status'))$('#home-server-status').textContent=homeServerStatus;toast('OpenAI discoveries enabled.');}
async function forgetHomeServer(){
 cancelArtworkGeneration({requeue:true});aiCompanionToken='';aiCompanionOrigin='';homePairingRemembered=false;aiProviderResult=null;
 if(s.settings.aiProvider==='openai'||s.settings.aiFallback==='openai')s.settings.aiEnabled=false;save();
 let forgotten=true;try{await dbPut('saves',null,HOME.HOME_PAIRING_KEY);}catch{forgotten=false;}
 homeServerStatus=forgotten?'Pairing forgotten on this device. Your computer’s API key and other devices are unchanged.':'Disconnected for this session, but the saved pairing could not be removed. Keep this device private and try Forget again.';homeServerSetup();
}
function exportHomeServerPairing(){
 try{const content=HOME.homePairingFile($('#home-server-url')?.value||s.settings.companionUrl,$('#home-server-token')?.value||currentCompanionToken()),url=URL.createObjectURL(new Blob([content],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='spirimon-private-connection.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Private pairing file exported. Keep it private; it grants server access.');}catch(error){toast(error.message);}
}
async function connectOpenAI(){const field=$('#ai-openai-key'),out=$('#ai-provider-status'),apiKey=field?.value.trim();if(!apiKey)return toast('Enter an OpenAI API key or test the key already configured on your service.');try{if(!currentCompanionToken())throw Error('Enter your companion pairing token first.');if(out)out.textContent='Connecting OpenAI key to your paired service…';const status=await AI.companionRequest(s.settings,'/api/openai/connect',{token:currentCompanionToken(),body:{apiKey},timeoutMs:20000});s.settings.aiProvider='openai';aiProviderResult={type:'openai',status,errors:[]};save();if($('#ai-provider'))$('#ai-provider').value='openai';if(out)out.textContent=status.message;const models=$('#ai-provider-model');if(models)models.innerHTML=(status.models||[]).map(model=>'<option value="'+esc(model)+'">'+esc(model)+'</option>').join('');toast('OpenAI connected. Enable AI generation when ready.');}catch(error){if(out)out.textContent='Connection failed: '+error.message;}finally{if(field)field.value='';}}
async function testProvider(auto=false){const out=$('#ai-provider-status');if(out)out.textContent='Testing connections…';try{const selected=s.settings.aiProvider||'auto';const result=auto||selected==='auto'?await AI.choose(s.settings,{gemini:aiSessionKey,companionToken:currentCompanionToken()}):{type:selected,status:await AI.probe(selected,s.settings,{gemini:aiSessionKey,companionToken:currentCompanionToken()}),errors:[]};aiProviderResult=result;const models=result.status.models||[];if(out)out.textContent='Active: '+AI.LABELS[result.type]+' · '+result.status.message+(result.errors?.length?' · Unavailable: '+result.errors.join('; '):'');const select=$('#ai-provider-model');if(select){select.innerHTML=models.map(m=>'<option value="'+esc(m)+'">'+esc(m)+'</option>').join('')||'<option value="">No models found</option>';select.value=s.settings.aiModels?.[result.type]||models[0]||'';}return result;}catch(e){if(out)out.textContent='Connection failed: '+e.message;return null;}}
function fillModels(){const select=$('#ai-model');if(!select)return;select.innerHTML=(aiStatus.models||[]).map(m=>'<option '+(m===s.settings.model?'selected':'')+'>'+esc(m)+'</option>').join('')||'<option value="">No text models installed</option>';const vision=$('#ai-vision-model');if(vision){vision.innerHTML='<option value="">Automatic · detect a vision model</option>'+(aiStatus.visionModels||[]).map(m=>'<option value="'+esc(m)+'">'+esc(m)+'</option>').join('');vision.value=s.settings.visionModel||'';}}
async function checkAI(){const out=$('#ai-status');if(out)out.textContent='Checking companion service…';try{aiStatus=await AI.companionRequest(s.settings,'/api/status',{token:currentCompanionToken(),timeoutMs:15000});aiStatus.message=(aiStatus.models.length?'Text models ready':'No Ollama model found')+' · '+(aiStatus.imageReady?'Image API ready':'Local image API not connected');fillModels();if(out)out.textContent=aiStatus.message+' · queue '+queue.length;}catch(err){aiStatus={message:err.message+' Run the companion or check its HTTPS address and pairing token.',models:[],imageReady:false};if(out){out.textContent=aiStatus.message;out.classList.add('error');}}}

function cancelArtworkGeneration({requeue=false}={}){if(requeue&&activeGenerationId&&!queue.includes(activeGenerationId))queue.unshift(activeGenerationId);artworkAbort?.abort();artworkAbort=null;activeGenerationId=null;busy=false;}
function resumeArtworkGeneration(){for(const sp of [...Object.values(library),...Object.values(s.species),...Object.values(s.generationPlans||{})])if(sp.artworkJob?.paused){sp.artworkJob.paused=false;sp.artworkJob.retryAfter=0;}save();return processQueue();}
function generationReviewMenu(){
 showModal('New generation · six-lineage review','<p>18 Forms illustrate the updated design rules. These are review examples; they have not been added to wild encounters. Normal generation still requires completed artwork and independent image validation.</p>'+GENERATION_REVIEW.map(row=>'<article class="generation-review-card"><h3>'+esc(row.forms[1])+'</h3><p>'+chip(row.base)+chip(row.alter)+' '+row.domains.map(esc).join(' · ')+' · '+esc(row.role)+'</p><img src="'+row.atlas+'" alt="'+esc(row.forms.join(', '))+' — three distinct Forms" width="768" height="256" loading="lazy"><p>'+row.forms.map(esc).join(' → ')+'</p><ol>'+row.formDescriptions.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ol></article>').join('')+'<div class="btn-row">'+action('settings','Back to options')+'</div>',{wide:true});
}

async function processQueue(){
 if(busy||!s.settings.aiEnabled)return;
 queueOwnedArtwork();
 const next=queue.findIndex(id=>{const sp=s.species[id]||library[id]||s.generationPlans?.[id];return !sp?.artworkJob?.paused&&(!sp?.artworkJob?.retryAfter||sp.artworkJob.retryAfter<=Date.now());});
 if(next<0)return;
 const [id]=queue.splice(next,1),original=s.species[id]||library[id]||s.generationPlans?.[id],repair=!!(s.species[id]||library[id]);
 if(!original){save();return;}
 if(repair&&hasFinishedArtwork(original)){delete s.generationPlans?.[id];save();return;}
 const world=s,controller=new AbortController();artworkAbort=controller;busy=true;activeGenerationId=id;let paidGeneration=false;
 original.artworkJob={state:'generating',message:'Creating finished artwork for all three forms.'};refreshArtworkStatus();
 try{
  const route=await AI.choose(s.settings,{gemini:aiSessionKey,companionToken:currentCompanionToken()});if(s!==world||controller.signal.aborted)return;let sp;paidGeneration=route.type==='openai';const fullProvider=route.type==='companion'||route.type==='openai';
  if(repair){
   const visionModel=(route.type==='companion'?s.settings.visionModel:null)||route.status.visionModels?.[0];
   if(!fullProvider||!route.status.imageReady||!visionModel)throw Object.assign(Error('Finished artwork needs OpenAI or a connected image companion and a vision model. '+(route.errors||[]).join('; ')),{retryable:s.settings.aiProvider==='openai'?false:undefined});
   const model=s.settings.aiModels?.[route.type]||(route.type==='companion'?s.settings.model:null)||route.status.models[0];if(!model)throw Error('Choose an installed text model in Settings.');
   const existing=Object.values(library).filter(p=>p.id!==id);
   const data=await AI.companionRequest(s.settings,route.type==='openai'?'/api/openai/generate':'/api/generate',{token:currentCompanionToken(),body:{species:original,model,visionModel,repair:true,existing:existing.slice(-150).map(p=>({id:p.id,forms:p.forms,description:p.description,visualValidation:p.visualValidation,design:{identity:p.design?.identity}}))},signal:controller.signal});
   if(data.visualValidation?.status!=='vision-verified')throw Error(data.visualValidation?.reason||'The image companion did not return finished, verified artwork.');
   // Artwork completion must retain the owned lineage and all its gameplay data.
   sp=structuredClone(s.species[id]||library[id]||original);await acceptGeneratedArtwork(sp,data,existing);
   if(!hasFinishedArtwork(sp))throw Error('All three finished form images are required.');
  }else if(route.type==='procedural')sp=completeProceduralSpecies({...original,id:'offline-'+original.id},Object.values(library));
  else if(!fullProvider){
   const model=s.settings.aiModels?.[route.type]||route.status.models[0];if(!model)throw Error('No text model available');
   const prompt=generationPrompt(original,Object.values(library),{compact:route.type==='device'});
   const response=await AI.text(route.type,{...s.settings,model,aiModels:{...s.settings.aiModels,[route.type]:model}},prompt,aiSessionKey),data=JSON.parse(response.replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g,''));
   sp=E.validateSpecies(data,original);sp.id='ai-'+original.id+'-'+E.hash(data.forms.join(''));sp.source='ai-text-'+route.type;completeProceduralSpecies(sp,Object.values(library));
  }else{
   const model=s.settings.aiModels?.[route.type]||(route.type==='companion'?s.settings.model:null)||route.status.models[0];if(!model)throw Error('Choose an installed text model in Settings.');
   const existing=Object.values(library).slice(-150).map(p=>({id:p.id,forms:p.forms,description:p.description,visualValidation:p.visualValidation,design:{identity:p.design?.identity}}));
   const visionModel=(route.type==='companion'?s.settings.visionModel:null)||route.status.visionModels?.[0];
   const data=await AI.companionRequest(s.settings,route.type==='openai'?'/api/openai/generate':'/api/generate',{token:currentCompanionToken(),body:{species:original,model,visionModel,existing},signal:controller.signal});
   sp=E.validateSpecies(data,original);sp.id='ai-'+original.id+'-'+E.hash(data.forms.join(''));await acceptGeneratedArtwork(sp,data,Object.values(library));
  }
  if(s!==world||controller.signal.aborted)return;
  sp.artworkJob={state:hasFinishedArtwork(sp)?'ready':'unavailable',message:hasFinishedArtwork(sp)?'Finished artwork ready.':'Design prepared; finished artwork is unavailable. The mystery sprite remains until images are supplied.'};
  register(sp);delete s.generationPlans[id];note((repair?'Artwork completed for ':'New lineage designed: ')+sp.forms[0]+'. '+sp.artworkJob.message);save();refreshArtworkStatus();globalThis.spirimonArtLoaded?.();toast(repair?'Your Spirimon’s artwork is ready.':hasFinishedArtwork(sp)?'A new complete lineage is ready.':'New design prepared; finished artwork is unavailable.');
 }catch(error){if(s!==world||controller.signal.aborted)return;original.artworkJob={state:'unavailable',message:error.message+(paidGeneration?' Use Retry paused artwork in Options to try again.':''),paused:paidGeneration||error.retryable===false,retryAfter:Date.now()+60000};if(!queue.includes(id))queue.push(id);note('Artwork unavailable for '+original.forms[0]+': '+error.message);save();refreshArtworkStatus();}finally{if(artworkAbort===controller){artworkAbort=null;busy=false;activeGenerationId=null;if(modal==='settings')settings();}}
}
function drawTallGrass(c,x,y,seed,time,disturbance=0,foreground=false){
 const r=E.rng(seed),wind=Math.sin(time/650+seed%19)*1.2;
 for(let n=0;n<9;n++){
  const bx=x+3+Math.floor(r()*27),by=y+12+Math.floor(r()*18);
  const height=11+Math.floor(r()*11),sway=wind+Math.sin(time/190+n*2+seed%11)*disturbance*5;
  if(foreground&&by<y+20)continue;
  c.strokeStyle=n%3===0?'#a3c75a':n%3===1?'#568e38':'#36753b';
  c.lineWidth=n%4===0?3:2;c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+sway*.45,by-height*.6,bx+sway+(n%3-1)*3,by-height);c.stroke();
  c.fillStyle='#b5d76b';c.fillRect(Math.round(bx+sway),Math.round(by-height),2,3);
 }
 c.lineWidth=1;
}
function wanderSpirits(now){if(s.interior||modal||battle||view!=='explore')return;const pos=E.coord(s.player.x,s.player.y),group=s.roamers[pos.cx+','+pos.cy]||[];for(const r of group){if(!roamerArtworkReady(r))continue;if(!r.wanderNext)r.wanderNext=now+3500+Math.random()*4500;if(now<r.wanderNext)continue;r.wanderNext=now+4500+Math.random()*6500;if(Math.random()<.3)continue;if(s.sealer.senses?.concealment&&Math.hypot(r.x-s.player.x,r.y-s.player.y)<6&&Math.random()>SE.encounterMultiplier(s.sealer,r.ind.level))continue;const dirs=[[1,0],[-1,0],[0,1],[0,-1]],d=dirs[Math.floor(Math.random()*dirs.length)],nx=r.x+d[0],ny=r.y+d[1],next=E.coord(nx,ny);if(next.cx!==pos.cx||next.cy!==pos.cy||!E.walkable(E.tile(s.seed,nx,ny),E.region(s.seed,pos.cx,pos.cy).waterArea)||buildingSpriteBlocked(nx,ny)||Math.abs(nx-s.player.x)+Math.abs(ny-s.player.y)<=1||townNPCs(pos.cx,pos.cy).some(n=>n.x===nx&&n.y===ny)||(E.region(s.seed,pos.cx,pos.cy).town&&W.buildings(pos.cx,pos.cy,s.seed).some(b=>b.doorX===nx&&b.doorY===ny))||group.some(o=>o!==r&&roamerArtworkReady(o)&&o.x===nx&&o.y===ny))continue;r.wanderFrom={x:r.x,y:r.y,start:now,duration:420};r.face=d[0]<0?'left':d[0]>0?'right':d[1]<0?'up':'down';r.x=nx;r.y=ny;}}
function drawWorld(time){
 const canvas=$('#world');if(!canvas||view!=='explore'||battle)return;
 if(s.cave){drawCave(canvas,time);return;}if(s.interior){drawInterior(canvas,time);return;}
 if(!readyImage(ART.terrain)||!readyImage(ART.world)||!readyImage(ART.sealer)||!readyImage(TOWN_ATLAS))return;
 const rect=canvas.getBoundingClientRect(),scale=document.body.classList.contains('emulator-mode')?1.5:2;
 const width=Math.max(240,Math.round(rect.width/scale)),height=Math.max(160,Math.round(rect.height/scale));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const elapsed=walkAnim?movementProgress(time,walkAnim.start,walkAnim.duration):1;
 const vx=walkAnim?walkAnim.x+(s.player.x-walkAnim.x)*elapsed:s.player.x,vy=walkAnim?walkAnim.y+(s.player.y-walkAnim.y)*elapsed:s.player.y;
 mapCamera=updateMapCamera(mapCamera,{x:vx*32+16,y:vy*32+16,width,height,scene:'world:'+s.seed});
 const cols=width/32,rows=height/32,ox=mapCamera.left/32,oy=mapCamera.top/32;
 const px=x=>Math.round(x*32)-mapCamera.left,py=y=>Math.round(y*32)-mapCamera.top;
 for(let y=Math.floor(oy)-2;y<=Math.ceil(oy+rows)+1;y++)for(let x=Math.floor(ox)-2;x<=Math.ceil(ox+cols)+1;x++){
 const reg=E.region(s.seed,Math.floor(x/48),Math.floor(y/36)),terrain=E.tile(s.seed,x,y),local=E.coord(x,y);drawTile(c,terrain,px(x),py(y),E.hash(s.seed,x,y),reg.biome.kind,{neighbors:[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>E.tile(s.seed,x+dx,y+dy)),town:reg.town&&Math.abs(local.lx-24)<22&&Math.abs(local.ly-18)<15});if(terrain==='grass'){const distance=Math.hypot(x-vx,y-vy),disturbance=walkAnim&&elapsed<1?Math.max(0,1.8-distance):0;drawTallGrass(c,px(x),py(y),E.hash(s.seed,x,y),time,disturbance);}}


 const pc=E.coord(s.player.x,s.player.y),people=[];
 const visible=(x,y,w=32,h=32)=>x+w>=-48&&y+h>=-48&&x<=width+48&&y<=height+48;
 const nearRegions=[];for(let cy=Math.floor((oy-6)/36);cy<=Math.floor((oy+rows+6)/36);cy++)for(let cx=Math.floor((ox-6)/48);cx<=Math.floor((ox+cols+6)/48);cx++)nearRegions.push({cx,cy});
 for(const {cx,cy} of nearRegions){
  const reg=E.region(s.seed,cx,cy);
  people.push(...townNPCs(cx,cy));

 }
 const moving=!!walkAnim&&elapsed<1;
 const actors=[];
 for(let ty=Math.floor(oy)-3;ty<=Math.ceil(oy+rows)+3;ty++)for(let tx=Math.floor(ox)-3;tx<=Math.ceil(ox+cols)+3;tx++){
 if(E.tile(s.seed,tx,ty)!=='tree')continue;
 const x=px(tx),y=py(ty);if(!visible(x-16,y-48,64,80))continue;const seed=E.hash(s.seed,tx,ty),biome=E.region(s.seed,Math.floor(tx/48),Math.floor(ty/36)).biome.kind;
 actors.push({y:sceneryDepth({y:ty}),draw:()=>drawTree(c,x,y,seed,biome)});
 }
 for(const {cx,cy} of nearRegions){
 const entrance=E.caveEntrance(s.seed,cx,cy);
 if(entrance&&visible(px(entrance.x)-64,py(entrance.y)-112,160,144)){
 const biome=E.region(s.seed,cx,cy).biome.kind;
 actors.push({y:sceneryDepth(caveFootprint(entrance)),draw:()=>drawCaveEntrance(c,px(entrance.x),py(entrance.y),biome)});
 }
 for(const shrine of SW.shrinesForRegion(s.seed,cx,cy)){
 if(!visible(px(shrine.x)-96,py(shrine.y)-128,192,192))continue;
 actors.push({y:sceneryDepth(shrine),draw:()=>SW.drawShrine(c,px(shrine.x),py(shrine.y),!SE.recoveryAvailable(s,'commune',shrine.id).ok,shrine.kind||0)});
 }
 if(!E.region(s.seed,cx,cy).town)continue;
 for(const f of W.townFeatures(cx,cy,s.seed)){
 if(!visible(px(cx*48+f.x)-96,py(cy*36+f.y)-128,Math.max(192,f.w*32+64),Math.max(192,f.h*32+64)))continue;
 actors.push({y:cy*36+sceneryDepth(f),draw:()=>drawTownFeatures(c,cx,cy,px,py,f)});
 }
 if(visible(px(cx*48+27)-64,py(cy*36+18)-64,160,160))actors.push({y:cy*36+sceneryDepth(W.PLAZA_FEATURES[0]),draw:()=>drawWell(c,px(cx*48+27),py(cy*36+18))});
 if(visible(px(cx*48+33)-64,py(cy*36+14)-64,192,192))actors.push({y:cy*36+sceneryDepth(W.PLAZA_FEATURES[1]),draw:()=>drawTownDecor(c,px(cx*48+33),py(cy*36+14))});
 }

 for(const {cx,cy} of nearRegions){
 if(!E.region(s.seed,cx,cy).town)continue;
 for(const b of W.buildings(cx,cy,s.seed)){const x=px(b.footX),y=py(b.footY);
 if(!visible(x-96,y-180,Math.max(240,b.w*32+96),240))continue;
 actors.push({y:sceneryDepth({y:b.footY,h:b.h}),draw:()=>drawTownBuilding(c,b,x,y)});
 }}

 for(const n of people){if(n.id===challengerApproach?.npcId)continue;const w=n.walk,progress=w?Math.min(1,(time-w.start)/w.duration):1,nx=w&&progress<1?w.x+(n.x-w.x)*progress:n.x,ny=w&&progress<1?w.y+(n.y-w.y)*progress:n.y;if(!visible(px(nx)-24,py(ny)-48,80,96))continue;actors.push({y:ny,draw:()=>{const x=px(nx),y=py(ny);if(n.swimming)drawSwimming(c,drawPerson,x,y-5,n.face||'down',progress<1,time,null,n.role);else drawPerson(c,x,y-5,n.role,time,n.face||'down',progress<1);if(Math.abs(n.x-s.player.x)+Math.abs(n.y-s.player.y)<=2){c.fillStyle='#fff5bd';c.strokeStyle='#4f4430';c.font='bold 10px monospace';c.textAlign='center';c.strokeText('!',x+16,y-8);c.fillText('!',x+16,y-8);}}});}
 if(!s.mountedSteed&&!swimmingAt(vx,vy)&&s.party.length&&s.spirits.length){const companion=lead(),step=companionTrail.length-3;if(companion&&step>=0){const from=companionTrail[step],to=companionTrail[step+1]||from;if(from&&to){const fx=from.x+(to.x-from.x)*(moving?elapsed:1),fy=from.y+(to.y-from.y)*(moving?elapsed:1),face=to.x<from.x?'left':to.x>from.x?'right':to.y<from.y?'up':'down';const size=companionSize(spOf(companion),companion.appearance).size*2;if(visible(px(fx)+16-size/2,py(fy)+30-size,size,size))actors.push({y:fy,draw:()=>{drawAspectAura(c,companion,px(fx)+16-size/2,py(fy)+30-size,size);drawCompanion(c,spOf(companion),companion.appearance,px(fx)+16-size/2,py(fy)+30-size,size,followingCompanionFacing(face,moving,time),moving,elapsed,followingCompanionFlip(face,moving,time));}});}}}
 for(let cy=pc.cy-1;cy<=pc.cy+1;cy++)for(let cx=pc.cx-1;cx<=pc.cx+1;cx++)for(const r of s.roamers[cx+','+cy]||[]){if(!roamerArtworkReady(r))continue;const a=r.wanderFrom,t=a?Math.min(1,(time-a.start)/a.duration):1,rx=a&&t<1?a.x+(r.x-a.x)*t:r.x,ry=a&&t<1?a.y+(r.y-a.y)*t:r.y,x=px(rx),y=py(ry);if(x<-70||x>width+50||y<-70||y>height+50)continue;actors.push({y:ry,draw:()=>{c.save();try{const sp=spOf(r.ind);drawSpirit(c,sp,r.ind.appearance,x-13,y-29+(t<1?-Math.abs(Math.sin(t*Math.PI))*4:0),58,r.face==='left',{face:r.face||'down',moving:t<1,progress:t});}catch(e){console.warn('Wild Spirimon drawing failed',r.id,e);}finally{c.restore();}}});}
 if(challengerApproach){const a=challengerApproach;actors.push({y:a.y,draw:()=>{if(a.swimming||swimmingAt(a.x,a.y))drawSwimming(c,drawPerson,px(a.x),py(a.y)-5,a.face,true,time,null,a.role||'villain');else drawPerson(c,px(a.x),py(a.y)-5,a.role||(a.kind==='rival'?'rival':'villain'),time,a.face,true);c.fillStyle='#fff5bd';c.font='bold 11px monospace';c.textAlign='center';c.fillText('!',px(a.x)+15,py(a.y)-15);}});}
 actors.push({y:vy,draw:()=>{const steed=s.mountedSteed&&validSteed(),water=swimmingAt(vx,vy)||swimmingAt(s.player.x,s.player.y),swimmer=water&&leadSwimmer();if(water&&swimmer)drawWaterMount(c,drawMounted,drawCompanion,drawPerson,spOf(swimmer),swimmer.appearance,px(vx),py(vy)-5,s.player.face,moving,elapsed,time,adventureState().appearance);else if(water)drawSwimming(c,drawPerson,px(vx),py(vy)-5,s.player.face,moving,time,adventureState().appearance);else if(steed)drawMounted(c,drawCompanion,drawPerson,spOf(steed),steed.appearance,px(vx),py(vy)-5,s.player.face,moving,elapsed,time,adventureState().appearance);else drawPerson(c,px(vx),py(vy)-5,'player',moving?elapsed*1000:0,s.player.face,moving,adventureState().appearance);}});
 for(const camp of FC.knownSites(s)){const x=px(camp.x),y=py(camp.y);if(visible(x-64,y-104,160,144))actors.push({y:camp.y,draw:()=>{drawBuilding(c,x-64,y-64,false,'home');c.fillStyle=camp.complete?'#7aa667':'#9a394b';c.fillRect(x-38,y-24,14,22);c.fillStyle='#d6b976';c.fillRect(x-40,y-30,2,46);}});}
 actors.sort((a,b)=>a.y-b.y);for(const actor of actors)actor.draw();
 if(fieldAnimation){const a=fieldAnimation,elapsed=time-a.start;if(elapsed<a.duration)drawFieldAnimation(c,a.kind,px(a.x),py(a.y),elapsed,a.duration);else fieldAnimation=null;}
 if(E.tile(s.seed,Math.round(vx),Math.round(vy))==='grass')drawTallGrass(c,px(Math.round(vx)),py(Math.round(vy))+7,E.hash(s.seed,Math.round(vx),Math.round(vy),'front'),time,moving?1.5:0,true);
 drawAtmosphere(c,width,height,time);drawSpiritualPerception(c,px,py);drawAdventureWaypoint(c,px,py);
 for(let i=0;i<7;i++){c.globalAlpha=.22;c.fillStyle=i%2?'#ffdfd5':'#f9efb8';c.fillRect((i*137+time*.006)%width,(i*83+Math.sin(time/1400+i)*10)%height,2,1);}c.globalAlpha=1;
 const coords=$('#map-coords');if(coords)coords.textContent=s.player.x+' / '+s.player.y;const hintNode=$('#map-hint');if(hintNode){const nextHint=hint();if(hintNode.textContent!==nextHint)hintNode.textContent=nextHint;}
}
let lastWorldPaint=0,lastWorldSimulation=0;
function tick(time){if(transformationActive()){lastTime=time;requestAnimationFrame(tick);return;}if(loaded)refreshTravelMusic();const delta=Math.min(1000,time-lastTime);lastTime=time;if(loaded){if(!battle&&!document.hidden&&!modal&&view==='explore'){s.playTime+=delta;SE.advanceSpiritualClock(s,delta,{exploring:true});explorationStatusPulse(delta);refreshExplorationEnergy();}if(battle?.rt){try{advanceRealTimeBattle(Math.min(250,delta),time);}catch(error){battle.rt.paused=true;console.error('Real-time battle paused after an error',error);toast('Battle paused: '+error.message);}}if(!modal&&!battle&&!challengerApproach&&view==='explore'&&time-lastStep>=(walkAnim?.duration||(swimmingAt(s.player.x,s.player.y)?leadSwimmer()?(running||keys.has('shift')?95:170):680:s.mountedSteed?95:170))){const key=[...keys].find(k=>['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k));if(!key&&queuedStep){const next=queuedStep;queuedStep=null;move(...next);}if(key){queuedStep=null;const dir={w:[0,-1],arrowup:[0,-1],a:[-1,0],arrowleft:[-1,0],s:[0,1],arrowdown:[0,1],d:[1,0],arrowright:[1,0]}[key];move(...dir);lastStep=time;}}if(sideActivity){const waiting=time<sideActivity.start,node=$('#activity-countdown');if(node)node.textContent=waiting?'Starting in '+Math.ceil((sideActivity.start-time)/1000)+'…':'Go!';document.querySelectorAll('[data-action=activity-answer],[data-action=activity-tap]').forEach(b=>b.disabled=waiting);const meter=$('#activity-meter');if(meter)meter.value=waiting?0:((time-sideActivity.start)%1600)/1600;}if(ritual){ritual.progress=(Math.sin((time-ritual.start)/(s.settings.timing==='slow'?1800:950)*Math.PI)+1)/2;const cursor=$('#ritual-cursor');if(cursor)cursor.style.left=ritual.progress*99+'%';}try{advanceChallenger(time);advanceDungeonEnemy(time);if(time-lastWorldSimulation>=120){lastWorldSimulation=time;wanderSpirits(time);try{wanderNPCs(time);checkEnemySight();}catch(npcErr){console.error('NPC wandering failed',npcErr);}}renderBattleTutorial();if(time-lastWorldPaint>=30||!lastWorldPaint){lastWorldPaint=time;drawWorld(time);}}catch(err){if(!window.lastWorldFrameError||time-window.lastWorldFrameError>5000){console.error('Spirimon world frame failed; preserving previous frame',err);window.lastWorldFrameError=time;}}}requestAnimationFrame(tick);}
document.addEventListener('click',async ev=>{if(ev.target.classList.contains('modal-overlay')){if(modal&&modal!=='welcome'&&modal!=='challenge')closeModal();return;}const btn=ev.target.closest('[data-action]');if(!btn||btn.disabled||actionBusy)return;ev.preventDefault();const a=btn.dataset.action,v=btn.dataset.value;switch(a){

case'spiritual-arts':spiritualArtsMenu();break;
case'attribute-add':{if(battle)return;const r=SE.allocateAttribute(s.sealer,v);if(!r.ok)return toast(r.reason);SE.ensureSealer(s);save();spiritualArtsMenu();break;}
case'attribute-retrain':{const r=SE.retrainAttributes(s.sealer,s.inventory,{safe:safe(),battle:!!battle});if(!r.ok)return toast(r.reason);SE.ensureSealer(s);save();spiritualArtsMenu();break;}
case'vow-select':{const r=SE.selectVow(s.sealer,v,{safe:safe(),battle:!!battle});if(!r.ok)return toast(r.reason);save();spiritualArtsMenu();break;}
case'vow-confirm':{const next=vowContinuation;vowContinuation=null;closeModal();if(next)next();break;}
case'sense-toggle':toggleSpiritualSense(v);break;
case'sense-train':trainSpiritualSense(v);break;
case'support-start':{const result=SE.chooseStartingSupport(s,v);if(!result.ok)return toast(result.reason);save();if(result.complete){closeModal();render();toast('Two techniques learned. Open Support to prepare assignments.');}else startingSupportMenu();break;}
case'support-prepare':supportPreparation();break;
case'support-member':supportPreparation(v);break;
case'support-assign':case'support-remove':{const [member,id]=v.split('|'),result=SE.assignSupport(s,member,id,{remove:a==='support-remove',battle:!!battle});if(!result.ok)return toast(result.reason);save();supportPreparation(member);break;}
case'support-replace':{const [member,id]=v.split('|'),result=SE.assignSupport(s,member,id,{replaceId:s.sealer.assignments[member]?.[0],battle:!!battle});if(!result.ok)return toast(result.reason);save();supportPreparation(member);break;}
case'support-float':{const result=SE.assignSupport(s,null,v,{floating:true,battle:!!battle});if(!result.ok)return toast(result.reason);save();supportPreparation();break;}
case'support-trainer':supportTrainerMenu(v||'guild');break;
case'support-learn':{if(battle||!safe())return;const [source,n]=v.split('|'),q=s.sealer,key='trainer:'+source+':'+SE.calendarPhase(s.playTime).key+':'+n,cost=25+q.level*3;if(q.discoveries['learn:'+key])return toast('Already learned.');if(s.inventory.coins<cost)return toast('Not enough Coin.');const t=SE.learnSupport(s,key,'Spiritual instruction',{primary:ST.SUPPORT_EFFECTS[n]?n:null,basic:!!ST.SUPPORT_EFFECTS[n]});if(t){s.inventory.coins-=cost;SE.trainSealer(s,key);save();supportTrainerMenu(source);}break;}
case'cooperative-learn':{if(battle||!safe())return;const cost=v==='triune'?90:60;if(!['triune','united'].includes(v)||s.sealer.advanced.includes(v))return toast('Already learned.');if(s.inventory.coins<cost)return toast('Not enough Coin.');s.inventory.coins-=cost;s.sealer.advanced.push(v);SE.trainSealer(s,'cooperative:'+v);save();supportTrainerMenu();break;}
case'energy-restore-menu':energyRestorationMenu(v);break;
case'field-support-use':useSupportAction(v);break;
case'item-seal':battleSeal(0,v,false,true);break;
case'field-seal':fieldSeal(v);break;
case'purifier':itemRecipientMenu('purifier');break;
case'revival':itemRecipientMenu('revival');break;
case'spiritual-recovery':spiritualRecoveryMenu();break;
case'spiritual-meditate':performSpiritualRecovery('meditate');break;
case'spiritual-commune':performSpiritualRecovery('commune');break;
case'spiritual-draught':useSpiritualDraught();break;
case'field-ritual-menu':fieldRitualMenu();break;
case'field-ritual':performFieldRitual(v,Number(btn.dataset.energyExtra)||0);break;
case'rt-release':releaseBattleMember(v);break;
case'rt-withdraw':withdrawBattleMember(v);break;
case'support-use':useSupportAction(v,Number(btn.dataset.energyExtra)||0);break;
case'cooperative-menu':if(battle){battleMode='coop';closeModal();render();}break;
case'cooperative-use':useCooperativeAction(v);break;
case'free-first-seal':{const r=findRoamer(v);if(!r?.active||s.spirits.length!==0){toast('The free first seal is no longer available.');break;}capture(structuredClone(r.ind),r.id);closeModal();render();toast('Your first Spirimon is sealed and attuned — no offerings spent!');break;}
 case'begin-journey':s.player.name=$('#sealer-name')?.value.trim().slice(0,24)||'Sealer';s.starter=true;closeModal();save();render();startingSupportMenu();break;
case'emu-a':interact();break;
case'emu-b':if(modal)closeModal();break;
case'difficulty':changeDifficulty(v);break;
case'tutorial':tutorialMenu(v);break;
case'lesson-next':advanceBattleTutorial();break;
case'lesson-skip':advanceBattleTutorial(true);break;
case'game-menu':gameMenu();break;
case'save-now':await persist();closeModal();toast(deviceSaveHandle||nativeSaveLinked?'Save requested. Check file permission if browser recovery is shown.':'Saved to browser recovery. Use Save file / Export backup for a device file.');break;
case'battle-dialogue-page':turnBattleDialoguePage(Number(v));break;
case'battle-dialogue-next':advanceBattleDialogue(v);break;
case'fullscreen':await enterFullscreen();break;
case'portrait-play':s.settings.portraitAllowed=true;applyLayout();save();break;
case'view':if(battle&&v!=='explore')return toast('Finish the encounter first.');closeModal();view=v;render();break;
case'spiridex-entry':spiridexEntry(v);break;
case'spiridex-form':{const split=v.lastIndexOf('|');spiridexEntry(v.slice(0,split),Number(v.slice(split+1)));break;}
case'spiridex-back':closeModal();[...document.querySelectorAll('[data-action="spiridex-entry"]')].find(b=>b.dataset.value===dexReturnId)?.focus({preventScroll:true});break;
case'spiridex-page':dexView.page=Math.max(0,dexView.page+Number(v||0));render();document.querySelector('.spiridex-results')?.scrollIntoView({block:'start'});break;
case'spiridex-reset':Object.assign(dexView,{search:'',status:'all',type:'all',page:0});render();$('#dex-search')?.focus();break;
case'item-recipient':{const [kind,id]=v.split('|');itemRecipientMenu(kind,id);break;}
case'item-confirm':{const [kind,id]=v.split('|');confirmItem(kind,id);break;}
case'preset-mode':if(battle){if(unifiedTap){clearTimeout(unifiedTap.timer);unifiedTap=null;}battle.useSavedPreset=!battle.useSavedPreset;render();}break;
case'spirit-favorite':{const u=s.spirits.find(u=>u.id===v);if(u){u.favorite=!u.favorite;save();detail(v);}break;}
case'team-save':saveTeam();break;
case'team-load':{const team=s.savedTeams?.[Number(v)],r=QOL.applyTeam(s,team?.members,{safe:safe(),battle:!!battle});if(!r.ok)return toast(r.reason);SE.autoAssignSupport(s);s.mountedSteed=null;save();render();toast('Team loaded: '+team.name);break;}
case'team-delete':s.savedTeams.splice(Number(v),1);save();render();break;
case'held-favorite':{const state=heldState();state.favorites??=[];state.favorites=state.favorites.includes(v)?state.favorites.filter(id=>id!==v):[...state.favorites,v];save();equipmentMenu();break;}
case'atlas-pan':{const [dx,dy]=v.split(',').map(Number);const c=atlasCenter();atlasView.x=c.x+dx;atlasView.y=c.y+dy;render();break;}
case'atlas-home':atlasView.x=null;atlasView.y=null;render();break;
case'atlas-zoom':atlasView.radius=Math.max(1,Math.min(7,atlasView.radius+Number(v)));render();break;
case'atlas-find':{const r=s.regions[v];if(r){atlasView.x=r.cx;atlasView.y=r.cy;render();}break;}
case'atlas-pin':addAtlasPin(v);break;
case'pin-remove':s.mapPins=(s.mapPins||[]).filter(p=>p.id!==v);save();render();break;
case'track-place':{const target=placeByKey(v);if(target){adventureState().waypoint=target;closeModal();view='explore';save();render();}break;}
case'track-clear':delete adventureState().waypoint;save();render();break;
case'recovery-list':await recoveryMenu();break;
case'recovery-load':await loadRecovery(v);break;
case'controls-reset':for(const k of ['controlSize','controlOpacity','padX','padY','buttonsX','buttonsY','leftHanded','gestureSensitivity','toggleRun'])delete s.settings[k];running=false;save();applyLayout();settings();break;
case'close':closeModal();break;
case'starter':chooseStarter(v);break;
case'step':move(...{up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[v]);break;
case'interact':interact();break;
case'detail':detail(v);break;
case'spirit-move-info':spiritMoveInfo(v);break;
case'spirit-move-back':spiritMoveBack(v);break;
case'rt-pick-target':selectRealTimeTarget(v);break;
case'unified-held':battle.controlledAlly=v;submitRealTimeAction({type:'heldItem'});break;
case'passive-menu':passiveMenu(v);break;
case'passive-study':studyPassive(v);break;
case'passive-equip':equipPassive(v);break;
case'attune':attune(v);break;
case'lead':{const result=SE.changeLead(s,v,{safe:safe(),battle:!!battle});if(!result.ok)return toast(result.reason);s.party=[v,...s.party.filter(x=>x!==v)];save();detail(v);render();break;}
case'learn-menu':learnMenu(v);break;
case'learn-slot':{const[id,slot]=v.split(':');learnMenu(id,Number(slot));break;}
case'learn-move':{const[id,slot,moveId]=v.split('|');const i=s.spirits.find(x=>x.id===id),sp=spOf(i);if(!i||!safe()||!Number.isInteger(Number(slot))||Number(slot)<0||Number(slot)>=sp.moves.length||!E.availableTechniques(i,sp).some(m=>m.id===moveId))break;i.moveIds=E.equippedMoves(i,sp).map(m=>m.id);i.unlockedMoves??=[];for(const known of i.moveIds)if(!i.unlockedMoves.includes(known))i.unlockedMoves.push(known);i.moveIds[Number(slot)]=moveId;E.normalizeResources(i,sp);save();detail(id);break;}
case'appearance':{if(battle)return toast('Change appearance outside battle.');const[id,n]=v.split(':'),i=s.spirits.find(x=>x.id===id);if(i&&Number(n)<=i.form){const previous=i.appearance;i.appearance=Number(n);save();detail(id);render();transformSpirit(spOf(i),previous,i.appearance);}break;}
case'train':trainingMenu(v);break;
case'ev-train':{const [id,key]=v.split('|');training(id,key);break;}
case'bond':shareOffering(v);break;
case'rest':rest();break;
case'rest-close':closeModal();rest();break;
case'collection-close':closeModal();view='spirits';render();break;
case'bag':bag();break;
case'offer':cooperate(v,true);break;
case'observe':cooperate(v,false);break;
case'wild-battle':{const r=findRoamer(v);if(r?.active)startBattle(r.ind,v);break;}
case'seal-pulse':sealPulse();break;
case'dungeon-fight':startDungeonEnemyBattle();break;
case'map-challenge':{const n=s.activeNPC;if(n?.id===v){closeModal();beginMapChallenge(n);}break;}
case'chat':chat(v);break;
case'buy':buy(v);break;
case'claim':claim(v);break;
case'trainer':trainerBattle();break;
case'challenger-fight':beginChallenger();break;
case'steed-toggle':closeModal();toggleSteed();break;
case'companion-interact':{const i=lead();if(!i)return; const rewardKey=i.id+':'+SE.calendarPhase(s.playTime).key;if(!s.sealer.bondRewards[rewardKey]){i.bond=Math.min(100,(i.bond||0)+1);SE.bondRecovery(s,i);}save();showModal('A moment with your companion','<p>'+esc(spOf(i).forms[i.appearance])+' stays close and responds to your attention. Bond '+i.bond+'/100.</p>');break;}
case'adventure-menu':adventureMenu();break;
case'temple-enter':templeInterior();break;
case'temple-map-enter':{const t=currentTemple();closeModal();s.cave={id:'temple-'+t.id+'-'+t.region.cx+'-'+t.region.cy,temple:t.id,philosophy:t.philosophy,templeSeed:t.seed,depth:6,level:0,x:1,y:1,outside:{x:s.player.x,y:s.player.y}};s.mountedSteed=null;resetExplorationMotion();save();render();break;}






case'track-faction':{const site=FC.site(s,v);adventureState().waypoint={...site,kind:'faction',id:v,title:A.FACTIONS.find(f=>f.id===v).name+' camp'};closeModal();view='explore';save();render();break;}
case'enter-faction':enterFactionCamp(v);break;
case'track-legend':{const [cx,cy]=v.split(',').map(Number),site=legendSite(cx,cy);adventureState().waypoint={...site,kind:'legend',title:'Legendary disturbance'};closeModal();save();render();break;}
case'faction-story':factionCampaign();break;
case'faction-boss':factionChallenge();break;
case'legend-ritual':legendaryRitual();break;
case'ritual-stage':{if(SE.vowViolation(s.sealer,'ritual'))return warnVow(()=>performLegendaryRitualStage(v,true));performLegendaryRitualStage(v);break;}
case'ritual-boss':legendChallenge();break;
case'interior-menu':interiorMenu();break;
case'interior-type':{const e=encounterState();e['building-type']=v;e['building-room']=0;save();interiorMenu();break;}
case'interior-step':{const e=encounterState(),p=e['building-room']||0,n=Number(v);if(Math.abs(n%3-p%3)+Math.abs(Math.floor(n/3)-Math.floor(p/3))===1){e['building-room']=n;save();}interiorMenu();break;}
case'interior-search':{const e=encounterState(),key='searched-'+(e['building-type']||'guild')+'-'+(e['building-room']||0);if(e[key])toast('You already searched this chamber.');else{e[key]=true;s.inventory.coins+=10+E.hash(s.seed,key)%25;save();toast('You discovered a cache of Coin!');}interiorMenu();break;}
case'multi-arena':multiArenaMenu();break;
case'multi-arena-fight':multiArena();break;
case'transformation-menu':transformationMenu(v);break;
case'transform-aspect':{const [id,name]=v.split('|'),i=s.spirits.find(x=>x.id===id);if(!i||battle||!safe())return toast('Awaken aspects at a safe place.');const before=E.stats(i,spOf(i)),result=Q.unlockAspect(i,name,s.inventory);if(!result.ok)return toast(result.reason);reconcileEquipmentStats(i,before);save();transformationMenu(id);renderSpiritCanvases();break;}
case'specialty-menu':specialtyMenu();break;
case'rare-variants':rareVariantMenu();break;
case'specialty-train':{const [id,k]=v.split('|'),i=s.spirits.find(x=>x.id===id);if(!i||s.inventory.coins<100)return toast('Training requires 100 Coin.');s.inventory.coins-=100;i.specialty=k;save();specialtyMenu();break;}
case'facility-menu':battleFacility();break;
case'facility-battle':startFacilityMatch(v);break;
case'clan-challenge':clanChallenge();break;
case'faction-challenge':factionChallenge();break;
case'legend-challenge':legendChallenge();break;
case'championship':championshipMenu();break;
case'championship-fight':startChampionshipMatch();break;
case'guild-trials':guildTrialsMenu();break;
case'guild-trial':startGuildTrial(v);break;
case'temple-rematches':templeRematches();break;
case'temple-rematch':startTempleRematch(v);break;
case'competition-continue':if(v==='championship')championshipMenu();else battleFacility();break;
case'facility-draft':toggleDraftMember(v);break;
case'equipment-menu':equipmentMenu();break;
case'held-shop':heldShopMenu();break;
case'held-shop-buy':{if(battle||!safe())return;const offers=currentHeldShop(),offer=offers.find(o=>o.item.id===v),qty=Math.max(1,Math.floor(Number($('[data-held-quantity="'+v+'"]')?.value)||1));if(!offer||qty>offer.remaining||qty*offer.item.cost>s.inventory.coins)return toast('Check quantity, stock and Coin.');let result;for(let n=0;n<qty;n++)result=Q.buyHeldItem(heldState(),offers,v,s.inventory);if(!result.ok)return toast(result.reason);save();heldShopMenu();toast('Purchased '+result.item.name);break;}
case'held-equip':{if(battle||!safe())return toast('Change Held Items at a safe place.');const [id,itemId]=v.split('|'),i=s.spirits.find(x=>x.id===id);if(!i)return;const before=E.stats(i,spOf(i)),result=Q.equipOwnedHeldItem(i,itemId==='none'?null:itemId,heldState(),spOf(i));if(!result.ok)return toast(result.reason);reconcileEquipmentStats(i,before);save();equipmentMenu();break;}
case'held-inspect':heldInspect(v);break;
case'held-sell':{if(battle||!safe())return toast('Sell equipment in town.');if(heldState().favorites?.includes(v))return toast('Unfavorite this item before selling it.');const result=Q.sellHeldItem(heldState(),v,s.inventory);if(!result.ok)return toast(result.reason);save();equipmentMenu();toast('Sold for '+result.value+' Coin.');break;}
case'held-item-menu':heldItemMenu();break;
case'held-activate':await activateHeldFromBag(v);break;
case'appearance-menu':appearanceMenu();break;
case'appearance-change':{const a=adventureState(),opts=A.playerLooks();a.appearance[v]=(a.appearance[v]+1)%opts[({skin:'colors',outfit:'outfits',hair:'hair'})[v]].length;save();appearanceMenu();break;}
case'arcade-menu':arcadeMenu();break;
case'activity-start':beginSideActivity(v);break;
case'activity-answer':finishSideActivity(v);break;
case'activity-tap':finishSideActivity();break;
case'regional-jobs':regionalJobMenu();break;
case'regional-job-accept':{const a=adventureState(),job=a.regionalJobOffer;if(job&&job.id===v&&!a.regionalJob&&!a.regionalJobClaims[v]){a.regionalJob={...job,baseline:regionalJobMetric(job.kind),returnTo:{x:s.player.x,y:s.player.y,title:'Regional job board · '+currentRegion().name}};save();regionalJobMenu();}break;}
case'regional-job-claim':{const a=adventureState(),job=a.regionalJob;if(job&&regionalJobMetric(job.kind)-job.baseline>=job.target&&!a.regionalJobClaims[job.id]){a.regionalJobClaims[job.id]=true;s.inventory.coins+=job.reward;delete a.regionalJob;save();regionalJobMenu();toast('Regional work completed.');}break;}
case'regional-job-cancel':delete adventureState().regionalJob;save();regionalJobMenu();break;
case'quest-board':questBoard(v);break;
case'quest-accept':questAction(v,false);break;
case'quest-claim':questAction(v,true);break;
case'npc-trade':tradeSpirit();break;
case'confirm-trade':{if(!s.trade)return;const{out,incoming}=s.trade;if(s.party.includes(out))return;const outgoing=s.spirits.find(i=>i.id===out);if(outgoing&&Q.heldEquipment(outgoing))Q.equipOwnedHeldItem(outgoing,null,heldState(),spOf(outgoing));s.spirits=s.spirits.filter(i=>i.id!==out);E.applyUnitDifficulty(incoming,spOf(incoming),s.settings?.difficulty||'normal','player');s.spirits.push(incoming);discover(spOf(incoming),incoming.appearance);delete s.trade;save();closeModal();render();toast('The exchange is complete. A new Spirimon rests in your tattoos.');break;}
case'trade-items':if(s.inventory.seals<3)return toast('You need three seal catalysts.');s.inventory.seals-=3;s.inventory.tonics++;save();talk(s.activeNPC);render();toast('Trade complete.');break;
case'battle-main':movePreviewKey=null;battleMode='main';render();break;
case'battle-bag':movePreviewKey=null;battleMode='bag';render();break;
case'battle-record':showModal('Battle record.','<div class="battle-record-list">'+battle.log.slice(-25).map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>');break;
case'yield':{if(!battle||battle.encounterNPC||battle.challenger==='villain'||String(battle.adventure?.kind||'').startsWith('faction'))return;const leave=()=>{const aftermath=encounterAftermath(battle,'fled');recordCompetitionDefeat();endCombatState();battle=null;view='explore';save();render();if(aftermath)showModal('Match conceded.',aftermath+action('close','Continue exploring'));else toast('You concede the friendly match.');};if(!battleClosingDialogue('fled',leave))leave();break;}
case'style':style=v;render();break;
case'ether':useEther();break;
case'rt-pause':if(battle?.rt){battle.rt.paused=!battle.rt.paused;save();render();}break;
case'unified-seal':if(unifiedSuppressClick&&ev.detail!==0){unifiedSuppressClick=false;break;}unifiedSuppressClick=false;battleSeal(battle?.sealExtra||0,v);break;
case'unified-move':{if(s.settings.instantTap&&!unifiedSuppressClick){if(battle?.useSavedPreset){const p=s.settings?.movePresets?.[v]||{};useUnifiedMove(v,p.style||'normal',p.commit??.5,p.extraMoves||0);}else useUnifiedMove(v);break;}if(unifiedSuppressClick){unifiedSuppressClick=false;break;}const now=performance.now();if(unifiedTap&&unifiedTap.value===v&&now-unifiedTap.at<330){clearTimeout(unifiedTap.timer);unifiedTap=null;const preset=s.settings?.movePresets?.[v]||{};useUnifiedMove(v,preset.style||'normal',preset.commit??.5,preset.extraMoves||0);}else{if(unifiedTap){clearTimeout(unifiedTap.timer);useUnifiedMove(unifiedTap.value,'normal',.5,0);}const pending={value:v,at:now};pending.timer=setTimeout(()=>{if(unifiedTap===pending){unifiedTap=null;useUnifiedMove(v,'normal',.5,0);}},330);unifiedTap=pending;}break;}
case'rt-actor':if(battle?.rt&&(battle.multi?.allies||[battle.ally]).includes(v)){battle.controlledAlly=v;selectedMove=0;render();}break;
case'rt-auto':break;
case'rt-info':if(battle?.rt){const actor=activeBattleAlly(),move=battleMoves(actor)[Number(v)||0],p=RT.moveTiming(move,actor,spOf(actor),style);showModal(move.name,'<p>'+esc(E.moveLore(move).description)+'</p>'+(E.moveLore(move).balanceText?'<p>'+esc(E.moveLore(move).balanceText)+'</p>':'')+(E.moveLore(move).disruptionText?'<p>'+esc(E.moveLore(move).disruptionText)+'</p>':'')+'<p>Power '+p.power+' · '+p.timing.toUpperCase()+' '+seconds(p.cooldownMs)+' · Local recast '+seconds(p.localCooldownMs)+' · Cast '+seconds(p.castMs)+' · Recovery '+seconds(p.recoveryMs)+'</p><p>Damage grows with level and battle stats at every level. Healing uses maximum Health; status durations stay bounded.</p><p>Combat continues while this window is open.</p>');}break;
case'omega-act':useOmegaAction();break;
case'battle-seal':battleSeal();break;
case'battle-switch':if(battle?.rt){battleMode='deploy';closeModal();render();}break;
case'switch-to':releaseBattleMember(v);break;
case'tonic':useTonic();break;
case'support':if(battle?.rt){battleMode='support';closeModal();render();}break;
case'flee':if(!battle||actionBusy)return;if(battle.rt&&!claimRealTimeUtility(3500))return;{const ally=s.spirits.find(i=>i.id===battle.ally),enemy=battle.enemy;const aSpeed=ally?.hp>0?E.stats(ally,spOf(ally)).speed:20,eSpeed=E.stats(enemy,spOf(enemy)).speed;const chance=Math.max(.2,Math.min(.9,.55+(aSpeed-eSpeed)/Math.max(40,eSpeed)*.35+(battle.escapeAttempts||0)*.12));if(Math.random()<chance){const leave=()=>{const aftermath=encounterAftermath(battle,'fled');recordCompetitionDefeat();endCombatState();battle=null;view='explore';ensurePlayerOnPath();save();render();if(aftermath)showModal('You escape.',aftermath+action('close','Continue exploring'));else toast('You escaped the battle.');};if(!battleClosingDialogue('fled',leave))leave();}else{battle.escapeAttempts=(battle.escapeAttempts||0)+1;await enemyOnly('Your attempt to escape failed!');}}break;
case'settings':settings();break;
case'generation-review':generationReviewMenu();break;
case'profile':profile();break;
case'rename':s.player.name=$('#rename').value.trim().slice(0,24)||'Sealer';save();closeModal();render();break;
case'export':exportSave();break;
case'choose-device-save':await chooseDeviceSave();break;
case'calibrate':O.calibrateInput({settings:s.settings,persist,open:(title,html)=>showModal(title,html,{kind:'calibration'})});break;
case'music-toggle':s.settings.musicEnabled=s.settings.musicEnabled===false;audio.setEnabled(s.settings.musicEnabled);save();settings();break;
case'check-ai':await checkAI();break;
case'home-server':homeServerSetup();break;
case'home-connect':await connectHomeServer();break;
case'home-enable':await enableHomeServer();break;
case'home-forget':await forgetHomeServer();break;
case'home-export':exportHomeServerPairing();break;
case'connect-openai':await connectOpenAI();break;
case'ai-test-provider':await testProvider(false);break;
case'ai-test-auto':await testProvider(true);break;
case'inspect-anatomy':{inspectCollectionAnatomy();break;}
case'resume-generation':{if(!s.settings.aiEnabled)return toast('Enable AI generation first.');resumeArtworkGeneration();break;}
case'subtype-catalog':showSubtypeCatalog();break;
case'subtype-planner':showSubtypePlanner();break;
case'subtype-preview':previewSubtypeLineage();break;
case'subtype-queue':queueSubtypeLineage();break;
case'generate-now':{if(!s.settings.aiEnabled)return toast('Enable AI generation first.');queueFresh(currentRegion(),Math.random,true);toast('Lineage queued. All three forms must finish before entering the AI library.');processQueue();break;}
case'new-world':{if(battle)return toast('Finish the battle first.');s.pendingSeed=$('#new-seed').value.trim();showModal('Start a new journey?','<p>Your current world will be retained as a recovery copy. Export a backup too if you want to keep it permanently. Your shared Spirimon library stays available.</p><div class="btn-row">'+action('confirm-new','Start new world','','btn danger')+action('export','Export current world')+action('close','Cancel','','btn ghost')+'</div>');break;}
case'confirm-new':{await dbPut('saves',structuredClone(s),'before-import');const seed=s.pendingSeed;cancelArtworkGeneration();s=E.newGame(seed||undefined);installRoster();battle=null;queue=[];view='explore';closeModal();discoverRegion();introduceFirstEncounter();render();starters();save();break;}
case'restore-backup':{const backup=await dbGet('saves','before-import');if(!backup)return toast('No recovery world is stored yet.');const current=structuredClone(s);cancelArtworkGeneration();s=E.resetForWorldLayout(backup);queue=s.generationQueue||[];E.migrateSaveCreatures(s);installRoster();normalizeWildPopulation();battle=s.battle||null;if(battle)ensureRealTimeBattle();await dbPut('saves',current,'before-import');closeModal();discoverRegion();save();render();toast('Previous world restored.');break;}
case'interact':interact();break;
case'mini-region':{const r=s.regions[v];if(r?.visited)showModal(r.name,'<p>'+esc(r.biome.name)+' · Level '+r.danger+'+ · Region '+esc(v)+'</p><p>Explore this region from the world map.</p>');break;}
case'field-menu':fieldMenu();break;
case'field-use':{const [kind,key]=v.split(':');closeModal();fieldTravel(kind,key);break;}
case'party-up':{if(!safe())return toast('Reorder your team at a safe place.');const n=s.party.indexOf(v);if(n>0&&!battle){[s.party[n-1],s.party[n]]=[s.party[n],s.party[n-1]];save();render();}break;}
case'party-down':{if(!safe())return toast('Reorder your team at a safe place.');const n=s.party.indexOf(v);if(n>=0&&n<s.party.length-1&&!battle){[s.party[n+1],s.party[n]]=[s.party[n],s.party[n+1]];save();render();}break;}
case'region-info':regionInfo(v);break;
}});
document.addEventListener('input',ev=>{if(ev.target.id==='dex-search'){const pos=ev.target.selectionStart;dexView.search=ev.target.value;dexView.page=0;render();$('#dex-search').focus();$('#dex-search').setSelectionRange(pos,pos);}if(ev.target.id==='commitment')commit=Number(ev.target.value)/100;if(ev.target.id==='spirit-search'){const pos=ev.target.selectionStart;search=ev.target.value.toLowerCase();render();$('#spirit-search').focus();$('#spirit-search').setSelectionRange(pos,pos);}});
document.addEventListener('change',ev=>{if(ev.target.id==='home-pair-file')importHomeServerPairing(ev.target.files[0]);if(ev.target.id==='battle-effects-setting'){s.settings.battleEffects=ev.target.value;save();}if(ev.target.id==='dex-status'||ev.target.id==='dex-type'){dexView[ev.target.id==='dex-status'?'status':'type']=ev.target.value;dexView.page=0;render();$('#'+ev.target.id)?.focus();}if(ev.target.id==='held-recipient'){heldRecipient=ev.target.value;equipmentMenu();}if(ev.target.id==='held-category'){heldCategory=ev.target.value;equipmentMenu();}if(ev.target.id==='battle-target'&&battle){battle.targetSelection=Number(ev.target.value);}if(ev.target.id==='rt-enemy-target'){battle.enemyTargetSelection=Number(ev.target.value);}if(ev.target.id==='rt-ally-target'){battle.allyTargetSelection=Number(ev.target.value);}if(ev.target.id==='support-target'&&battle){battle.supportTargetId=ev.target.value;render();}if(ev.target.id==='rt-style'){style=ev.target.value;render();}if(ev.target.id==='layout-setting'){s.settings.layout=ev.target.value;applyLayout();save();}if(ev.target.id==='starter-base'){s.player.name=$('#sealer-name').value||'Sealer';starterBase=ev.target.value;starters();}if(ev.target.id==='spirit-filter'){filter=ev.target.value;render();}if(ev.target.id==='timing-setting'){s.settings.timing=ev.target.value;save();}if(ev.target.id==='import-file')importSave(ev.target.files[0]);if(ev.target.id==='ai-provider'){s.settings.aiProvider=ev.target.value;aiProviderResult=null;save();}if(ev.target.id==='ai-fallback'){s.settings.aiFallback=ev.target.value;save();}if(ev.target.id==='ai-ollama-url'){s.settings.ollamaUrl=ev.target.value.trim();save();}if(ev.target.id==='ai-cloud-key'){aiSessionKey=ev.target.value;}if(ev.target.id==='ai-companion-token'){homePairingRemembered=false;void dbPut('saves',null,HOME.HOME_PAIRING_KEY);aiCompanionToken=ev.target.value;aiCompanionOrigin=AI.companionURL(s.settings);aiProviderResult=null;}if(ev.target.id==='ai-companion-url'){try{AI.companionURL({companionUrl:ev.target.value});s.settings.companionUrl=ev.target.value.trim();homePairingRemembered=false;void dbPut('saves',null,HOME.HOME_PAIRING_KEY);aiCompanionToken='';aiCompanionOrigin='';if($('#ai-companion-token'))$('#ai-companion-token').value='';aiProviderResult=null;save();}catch(error){toast(error.message);ev.target.value=s.settings.companionUrl||'';}}if(ev.target.id==='ai-provider-model'&&aiProviderResult){s.settings.aiModels??={};s.settings.aiModels[aiProviderResult.type]=ev.target.value;save();}if(ev.target.id==='ai-enabled'){s.settings.aiEnabled=ev.target.checked;save();if(ev.target.checked)testProvider(false);else{cancelArtworkGeneration({requeue:true});save();}}if(ev.target.id==='ai-model'){s.settings.model=ev.target.value;save();}if(ev.target.id==='ai-vision-model'){s.settings.visionModel=ev.target.value;save();}});
document.addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(['INPUT','SELECT','TEXTAREA'].includes(ev.target.tagName)&&ev.target.type!=='range')return;if(k==='escape'){if(modal==='battle-dialogue'||modal==='starter'||modal==='welcome'||modal==='replacement'||modal==='challenge')return;closeModal();return;}if(modal){if(ritual&&(k===' '||k==='enter')){ev.preventDefault();sealPulse();}return;}if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))ev.preventDefault();keys.add(k);if(ev.repeat)return;const walkKeys={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowleft:[-1,0],arrowdown:[0,1],arrowright:[1,0]};if(walkKeys[k]){move(...walkKeys[k]);return;}if(k==='e'||k==='enter')interact();if(k==='b')bag();if(['1','2','3','4','5'].includes(k)&&!battle){view=['explore','spirits','atlas','journal','spiridex'][Number(k)-1];render();}});
document.addEventListener('keyup',ev=>keys.delete(ev.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();running=false;queuedStep=null;});document.addEventListener('visibilitychange',()=>{keys.clear();persist();});window.addEventListener('pagehide',()=>persist());
function startupStatus(message){window.dispatchEvent(new CustomEvent('spirimon-startup',{detail:message}));}
async function boot(){try{startupStatus('Opening saved journey…');startupStatus('Reading saved Spirimon…');const initial=await loadInitialJourney();deviceSaveBlocked=!!initial.writeBlocked;startupSaveWarning=initial.warning||null;for(const sp of initial.library||[])library[sp.id]=sp;s=E.resetForWorldLayout(initial.save||E.newGame());if(initial.save&&s!==initial.save)startupSaveWarning='The new world layout is ready. Your journey has been reset, as requested.';s.species??={};s.spirits=Array.isArray(s.spirits)?s.spirits:[];s.roamers??={};for(const [key,group]of Object.entries(s.roamers))if(!Array.isArray(group))s.roamers[key]=[];s.regions??={};s.inventory??={};s.settings??={};await restoreHomeServerPairing();E.migrateSaveCreatures(s);for(const sp of Object.values(library))E.migrateSpecies(sp);const rename=value=>typeof value==='string'?value.replace(/\bspirits?\b/gi,'Spirimon'):value;s.notes=(s.notes||[]).map(rename);battle=s.battle||null;if(battle){battle.log=(battle.log||[]).map(rename);battle.message=rename(battle.message);}queue=s.generationQueue||[];SE.ensureSealer(s);s.inventory.ethers??=3;s.inventory.herbs??=3;s.inventory.incense??=2;s.inventory.ore??=2;heldState();audio.setEnabled(s.settings.musicEnabled!==false);audio.setVolumes(s.settings.musicVolume??1,s.settings.effectsVolume??1);startupStatus('Preparing Spirimon and world…');installRoster();normalizeWildPopulation();for(const i of s.spirits){const sp=s.species[i.species];if(sp)i.pp??=E.stats(i,sp).pp;}upgradeWildLevels();globalThis.spirimonSpecies=s.species;discoverRegion();introduceFirstEncounter();if(!battle)ensurePlayerOnPath();if(s.interior)W.normalizeInteriorPosition(s.interior);startupStatus('Loading world and mystery artwork (0 / 6)…');await preloadImages([...Object.values(ART),MYSTERY_STATIC,MYSTERY_WALK,...SACRED_ASSETS],(done,total)=>startupStatus('Loading world and mystery artwork ('+done+' / '+total+')…'));loaded=true;requestStartupFullscreen();if(battle){ensureRealTimeBattle();if(battle.dialogueGate)queueBattleIntroduction(battle,null);}SE.autoAssignSupport(s);render();if(!s.starter)starters();else if(!battle&&s.sealer.startingChosen.length<2)startingSupportMenu();if(s.settings.aiEnabled){queueFresh(currentRegion(),Math.random,true);checkAI().then(()=>{processQueue();if(aiStatus?.visionModels?.length)inspectCollectionAnatomy();});}globalThis.spirimonArtLoaded=()=>{renderNPCBattleSprites();renderSpiritCanvases();if(battle)drawBattle();};requestAnimationFrame(tick);setInterval(persist,15000);setInterval(processQueue,5000);window.dispatchEvent(new Event('spirimon-ready'));if(startupSaveWarning)toast(startupSaveWarning);}catch(err){loaded=false;window.dispatchEvent(new CustomEvent('spirimon-startup-error',{detail:err.message||String(err)}));console.error(err);}}
boot();

function useEther(){itemRecipientMenu('ether');}

let visibleViewportBaseline={width:0,height:0};
function syncVisibleViewport(){
 const viewport=window.visualViewport,root=document.documentElement,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight;
 const editing=!!document.activeElement?.matches?.('input:not([type="range"]),textarea,[contenteditable="true"]');
 if(Math.abs(visibleViewportBaseline.width-width)>2||!editing)visibleViewportBaseline={width,height:innerHeight};
 const bounds=visibleViewportBounds({width,height,offsetTop:viewport?.offsetTop,offsetLeft:viewport?.offsetLeft,layoutHeight:innerHeight,baselineHeight:visibleViewportBaseline.height,editing});
 root.style.setProperty('--game-vh',bounds.height+'px');root.style.setProperty('--game-vw',bounds.width+'px');
 root.style.setProperty('--game-top',bounds.top+'px');root.style.setProperty('--game-left',bounds.left+'px');
 document.body.classList.toggle('keyboard-open',bounds.keyboardOpen);
}
// Keep the input and its confirmation inside the visible area as the keyboard moves.
document.addEventListener('focusin',syncVisibleViewport);document.addEventListener('focusout',()=>requestAnimationFrame(syncVisibleViewport));
document.addEventListener('keydown',ev=>{if(ev.target.id==='sealer-name'&&ev.key==='Enter'){ev.preventDefault();$('#modal-root [data-action="begin-journey"]')?.click();}});
window.visualViewport?.addEventListener('resize',syncVisibleViewport);window.visualViewport?.addEventListener('scroll',syncVisibleViewport);
function applyLayout(){syncVisibleViewport();applyPreferences();const mobile=s.settings.layout==='emulator'||s.settings.layout!=='desktop'&&(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0);document.body.classList.toggle('emulator-mode',mobile);document.body.classList.toggle('exploring',view==='explore'&&!battle);document.body.classList.toggle('battling',!!battle);document.body.classList.toggle('portrait-allowed',!!s.settings.portraitAllowed);if(!$('#emulator-shell')){const shell=document.createElement('div');shell.id='emulator-shell';shell.innerHTML='<div class="emulator-controls"><div class="emu-pad"><span class="emu-pad-center"></span><button data-hold="up" aria-label="Move up">▲</button><button data-hold="left" aria-label="Move left">◀</button><button data-hold="right" aria-label="Move right">▶</button><button data-hold="down" aria-label="Move down">▼</button></div><div class="emu-ab">'+'<button data-action="emu-b" data-run="true" aria-label="Run, hold B">B</button>'+action('emu-a','A','','')+'</div><div class="emu-menu">'+action('game-menu','MENU','','')+action('view','SPIRIMON','spirits','spirimon-quick')+action('bag','BAG','','')+action('fullscreen','⛶','','')+'</div></div>'+action('view','← Return to game','explore','mobile-return')+'<div class="portrait-prompt"><div class="rotate-icon">▱ ↻</div><h2>A world worth turning for.</h2><p>Rotate your phone sideways for the full Spirimon experience, with emulator-style controls.</p>'+action('fullscreen','Play in landscape','','btn primary')+'<div style="margin-top:12px">'+action('portrait-play','Continue in portrait','','btn ghost')+'</div></div>';document.body.appendChild(shell);}}
async function enterFullscreen(){try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();if(screen.orientation?.lock)await screen.orientation.lock('landscape');}catch{toast('Rotate your phone sideways to play in landscape.');}}
document.addEventListener('pointerdown',ev=>{const button=ev.target.closest('[data-hold]');if(!button){if(ev.target.closest('[data-run]')){ev.preventDefault();running=s.settings.toggleRun?!running:true;ev.target.closest('[data-run]').setAttribute('aria-pressed',String(running));}return;}ev.preventDefault();const dir=button.dataset.hold,key={up:'w',left:'a',right:'d',down:'s'}[dir];button.setPointerCapture?.(ev.pointerId);button.classList.add('held');move(...{up:[0,-1],left:[-1,0],right:[1,0],down:[0,1]}[dir]);keys.add(key);});
function releaseTouch(ev){if(ev.target.closest('[data-run]')&&!s.settings.toggleRun)running=false;const button=ev.target.closest('[data-hold]');if(button){keys.delete({up:'w',left:'a',right:'d',down:'s'}[button.dataset.hold]);button.classList.remove('held');}}
document.addEventListener('pointerup',releaseTouch);document.addEventListener('pointercancel',()=>{keys.clear();running=false;document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));});window.addEventListener('resize',()=>{if(loaded){applyLayout();if(battle&&view==='explore')render();}});

function installRoster(){
 s.tutorial??={battleStarted:s.spirits.length>0,battleComplete:s.spirits.length>0};restoreDomainRegistry(s);E.applyWorldDifficulty(s,s.settings?.difficulty||'normal');
 E.useRegionHistory(s.seed,s.regions??={});
 s.rosterRevision=8;
 for(const originalRow of ROSTER){const reference=GENERATION_REFERENCES.find(r=>r.id===originalRow.id),row=reference?{...originalRow,description:reference.description}:originalRow;const id='roster-'+row.id,old=s.species[id]||library[id];let sp;
  if(old)sp=E.migrateSpecies(old);
  else{sp={...E.makeSpecies(id,row.base,row.alter,row.domains),id,name:row.forms[1],forms:row.forms,description:row.description,body:row.description,anatomy:row.anatomy,legacyTypes:row.legacyTypes,atlas:row.atlas,proceduralArt:!!row.proceduralArt,source:'original-roster'};delete sp.design;sp.learnset=[];sp.moveRevision=0;syncCapabilities(sp);}
  // Refresh shared form names and artwork without replacing individual progress.
  sp.name=row.forms[1];sp.forms=[...row.forms];
  if(row.atlas){sp.atlas=row.atlas;sp.artRevision=row.artRevision||1;sp.proceduralArt=false;sp.description=row.description;sp.body=row.description;delete sp.sprites;if(!row.subtypes){delete sp.subtypes;delete sp.subtypeRevision;}}
  if(row.typeRevision){sp.base=row.base;sp.alter=row.alter;sp.typeRevision=row.typeRevision;E.migrateSpecies(sp);}
  if(row.subtypes){sp.subtypes=structuredClone(row.subtypes);sp.subtypeRevision=row.subtypeRevision;}
  if(row.formAnatomy){sp.formAnatomy=structuredClone(row.formAnatomy);sp.anatomy=sp.formAnatomy[0];syncCapabilities(sp);}
  if(row.formData)sp.formData=structuredClone(row.formData);
  if(row.evolutionRevision)sp.evolutionRevision=row.evolutionRevision;
  if(!sp.atlas&&sp.sprites?.length!==3)sp.proceduralArt=true;
  if(sp.proceduralArt)certifyRenderedAnatomy(sp);register(sp);
 }
 for(const sp of Object.values(s.species)){
  E.migrateSpecies(sp);const stored=library[sp.id];
  if(sp.legendary){const profile=LEGENDS.find(p=>p.key===sp.legendaryProfile||p.legacyName===sp.name||p.name===sp.name);if(profile){sp.name=profile.name;sp.forms=[...profile.forms];}}
  if(!hasFinishedArtwork(sp)&&hasFinishedArtwork(stored)&&sp.base===stored.base&&sp.alter===stored.alter){for(const key of ['atlas','sprites','proceduralArt','visualValidation','artRevision','formAnatomy'])if(stored[key]!==undefined)sp[key]=structuredClone(stored[key]);}
  if(!sp.atlas&&sp.sprites?.length!==3)sp.proceduralArt=true;register(sp);
 }

 for(const sp of Object.values(s.species))if(sp.legendary&&sp.id.startsWith('legendary-legend-'))legendarySpecies(sp.id.slice('legendary-'.length));

}

function tutorialMenu(tab='start'){
 const selected=TUTORIAL.TUTORIAL_TABS.find(t=>t[0]===tab)||TUTORIAL.TUTORIAL_TABS[0];
 showModal('Sealer’s handbook','<nav class="tutorial-tabs" role="tablist" aria-label="Gameplay topics">'+TUTORIAL.TUTORIAL_TABS.map(t=>'<button class="btn" role="tab" aria-selected="'+(t===selected)+'" data-action="tutorial" data-value="'+t[0]+'">'+esc(t[1])+'</button>').join('')+'</nav><article role="tabpanel" class="tutorial-page"><h3>'+esc(selected[1])+'</h3><p>'+esc(selected[2])+'</p>'+(selected[0]==='commitment'?'<table><tr><th>Attack split</th><th>Offense</th><th>Defense</th></tr><tr><td>0% (defensive)</td><td>25%</td><td>175%</td></tr><tr><td>50% (tap)</td><td>100%</td><td>100%</td></tr><tr><td>100% (aggressive)</td><td>175%</td><td>25%</td></tr></table>':'')+'</article>'+action('game-menu','Back to Menu'),{wide:true,kind:'tutorial'});
}
function renderBattleTutorial(){
 let root=document.getElementById('battle-tutorial');document.querySelectorAll('.tutorial-highlight').forEach(el=>el.classList.remove('tutorial-highlight'));
 if(!battle?.lesson||battle.dialogueGate||view!=='explore'){root?.remove();return;}
 const step=TUTORIAL.BATTLE_LESSON[battle.lesson.stage];if(!step)return;
 if(!root){root=document.createElement('aside');root.id='battle-tutorial';root.setAttribute('role','region');root.setAttribute('aria-label','First battle lesson');document.body.appendChild(root);}
 if(root.dataset.stage!==String(battle.lesson.stage)){root.dataset.stage=battle.lesson.stage;root.innerHTML='<small>FIRST BATTLE · '+(battle.lesson.stage+1)+' / '+TUTORIAL.BATTLE_LESSON.length+' · '+(step.practice?'WAITING FOR YOUR COMMAND':'TIME PAUSED')+'</small><h3>'+esc(step.title)+'</h3><p>'+esc(step.text)+'</p>'+(battle.lesson.stage===2||battle.lesson.stage===3?'<div class="gesture-example">↑ Strong · ↓ Agile<br>← Agile + commitment · Strong + commitment →<br>Tap: 50% attack / 50% defense</div>':'')+'<div class="btn-row">'+(!step.practice?action('lesson-next',battle.lesson.stage===TUTORIAL.BATTLE_LESSON.length-1?'Continue battle':'Next'): '<span>Choose an available Technique below.</span>')+action('lesson-skip','Skip lesson','','btn ghost')+'</div>';}
 document.querySelector(step.selector)?.classList.add('tutorial-highlight');
}
function advanceBattleTutorial(skip=false){if(TUTORIAL.advanceBattleLesson(s,battle,{skip})){save();render();}}
let dungeonApproach=null;
function checkDungeonEnemySight(){
 const room=s.cave;if(document.hidden||view!=='explore'||!room||!room.faction&&!room.temple||dungeonApproach||battle||modal||!party().some(u=>u.hp>0))return;
 const state=dungeonState(),map=dungeonMap(room),objects=caveObjects(room,map),guards=currentDungeonFeatures().filter(f=>['faction-guard','faction-leader','temple-guard','temple-master'].includes(f.kind));
 for(const guard of guards){
  if(room.temple?state.victory:guard.kind==='faction-leader'?FC.campaign(s,room.faction).complete:state.guard)continue;
  if(room.faction&&(room.level===0&&state.clues.filter(n=>n<3).length<3||room.level===2&&!state.arrayDisabled))continue;
  if(s.steps<(s.dungeonEnemyGrace?.[room.id+'|'+room.level]||0))continue;
  if(!lineOfSight(guard,room,(x,y)=>!E.caveWalkable(map,x,y)||objects.some(o=>o.x===x&&o.y===y)||guards.some(g=>g!==guard&&g.x===x&&g.y===y),6))continue;
  const dx=Math.sign(room.x-guard.x),dy=Math.sign(room.y-guard.y),path=[];let x=guard.x,y=guard.y;while(Math.abs(x-room.x)+Math.abs(y-room.y)>1){x+=dx;y+=dy;path.push({x,y});}
  dungeonApproach={room:room.id,level:room.level,guard,path,stepAt:performance.now()+350,speech:BT.trainerSpeech(s,{id:room.id+':'+guard.id,name:guard.name,faction:room.faction,role:guard.kind},'spotted')};queuedStep=null;keys.clear();toast(guard.name+': '+dungeonApproach.speech[0]);save();return true;
 }
}
function advanceDungeonEnemy(time){
 const a=dungeonApproach;if(!a||battle||modal)return;if(!s.cave||s.cave.id!==a.room||s.cave.level!==a.level){dungeonApproach=null;return;}if(time<a.stepAt)return;
 if(a.path.length){const next=a.path.shift(),key=a.room+'|'+a.level;s.dungeonGuards??={};s.dungeonGuards[key]??={};s.dungeonGuards[key][a.guard.id]={...next,face:a.guard.face||'down',walk:{x:a.guard.x,y:a.guard.y,start:time}};a.guard={...a.guard,...next};a.stepAt=time+230;save();return;}
 startDungeonEnemyBattle();
}
function startDungeonEnemyBattle(){
 const a=dungeonApproach;if(!a||!s.cave||a.room!==s.cave.id||a.level!==s.cave.level)return;dungeonApproach=null;closeModal();const room=s.cave,feature=currentDungeonFeatures().find(f=>f.id===a.guard.id);if(!feature)return;
 if(room.faction){const profile=FC.interact(s,room.faction,room.level,feature).battle;if(profile)prepareCompetitionBattle(profile.kind,profile.id,{...profile,types:factionTypes(room.faction)});}
 else{const result=TP.interactTrial(s,room,feature);if(result.battle){if(room.level===5)clanChallenge();else adventureBattle('temple-trainer',room.temple+'|'+room.level,Math.max(3,currentTemple().level-3));}}
 if(battle){battle.introShown=true;battle.encounterNPC={id:room.id+':'+feature.id,name:feature.name,faction:room.faction,role:feature.kind};}
}
function checkEnemySight(){
 if(s.cave)return checkDungeonEnemySight();
 if(document.hidden||battle||modal||challengerApproach||s.interior||view!=='explore'||!party().some(u=>u.hp>0))return;
 const p=E.coord(s.player.x,s.player.y),range=s.sealer?.senses?.concealment?Math.max(2,Math.floor(6*(1-SE.concealmentProfile(s.sealer).strength))):6;
 for(let cy=p.cy-1;cy<=p.cy+1;cy++)for(let cx=p.cx-1;cx<=p.cx+1;cx++)for(const n of townNPCs(cx,cy)){
  if(!['villain','trainer'].includes(n.role)||Math.abs(n.x-s.player.x)+Math.abs(n.y-s.player.y)>range||!!n.swimming!==(E.tile(s.seed,s.player.x,s.player.y)==='water'))continue;const record=s.npcBattles?.[n.id];if(record?.defeated||s.steps<(record?.graceUntilStep||0))continue;
  if(lineOfSight(n,s.player,(x,y)=>{const c=E.coord(x,y);return !trainerCanTraverse(E.tile(s.seed,x,y),n.swimming)||buildingSpriteBlocked(x,y)||townNPCs(c.cx,c.cy).some(other=>other.id!==n.id&&other.x===x&&other.y===y);},range)&&beginMapChallenge(n))return true;
 }
}
function beginMapChallenge(n){
 if(!n||battle||challengerApproach||challengerState().pending||!party().some(u=>u.hp>0)||s.npcBattles?.[n.id]?.defeated)return;
 const path=challengerPath(n,s.player);if(!path.length&&Math.abs(n.x-s.player.x)+Math.abs(n.y-s.player.y)>1)return;
 const kind=n.role==='trainer'?'trainer':'villain';startChallenger(kind);if(!challengerState().pending)return;const identity=BT.encounterIdentity({encounterNPC:n,trainer:true,enemyRoster:challengerState().pending.team},spOf),speech=BT.trainerSpeech(s,identity,'spotted');toast(identity.title+': '+speech[0]);Object.assign(challengerState().pending,{npc:identity,dialogue:speech.join(' ')});
 challengerApproach={kind,npcId:n.id,x:n.x,y:n.y,path,stepAt:performance.now()+350,started:performance.now(),face:n.face,role:n.role,swimming:!!n.swimming};queuedStep=null;keys.clear();save();render();return true;
}
function encounterAftermath(won,outcome){
 if(!won?.trainer)return '';if(s.cave?.temple||s.cave?.faction){s.dungeonEnemyGrace??={};s.dungeonEnemyGrace[s.cave.id+'|'+s.cave.level]=s.steps+8;}
 if(won.encounterNPC){s.npcBattles??={};s.npcBattles[won.encounterNPC.id]={defeated:outcome==='won',graceUntilStep:s.steps+8,outcome};}
 const identity=BT.encounterIdentity(won,spOf);BT.trainerSpeech(s,identity,'end',outcome);return '';
}

function gameMenu(){showModal('Sealer’s satchel.','<p class="menu-player">'+esc(s.player.name)+' · '+rankName()+' · '+s.inventory.coins+' Coin</p><div class="menu-save">'+saveFeedbackHTML()+'</div><div class="menu-grid">'+action('view','SPIRIMON','spirits')+action('view','SPIRIDEX','spiridex')+action('bag','BAG')+action('view','MAP','atlas')+action('field-menu','FIELD CAPABILITIES')+action('view','JOURNAL','journal')+action('profile','SEALER')+action('spiritual-arts','SPIRITUAL ARTS')+action('support-prepare','SUPPORT')+action('energy-restore-menu','USE SUPPORT')+action('spiritual-recovery','COMMUNE / MEDITATE')+action('field-ritual-menu','RITUALS')+action('tutorial','TUTORIAL')+action('settings','OPTIONS')+action('save-now','SAVE')+action('close','RETURN','','btn primary')+'</div><p class="help-line">WASD / arrows: walk · Shift: run · E: interact<br>On touch: hold a direction; hold B to run.</p>',{kind:'game-menu',wide:true});}


function normalizeWildPopulation(){
 if(!s.roamers||typeof s.roamers!=='object')s.roamers={};s.artworkBackfilled??={};
 for(const [key,group]of Object.entries(s.roamers)){
  if(!Array.isArray(group)){s.roamers[key]=[];continue;}
  const valid=group.filter(r=>r&&r.ind&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&s.species[r.ind.species]),active=valid.filter(roamerArtworkReady);
  if(active.length>7){const keep=new Set(active.slice(0,7));for(const r of active)if(!keep.has(r))r.active=false;}
  s.roamers[key]=valid.filter(r=>r.active||!String(r.id).startsWith('nearby-')&&!String(r.id).startsWith('visible-'));
  // Retain unfinished saved individuals, but provide visible, finished encounters.
  if(s.artworkBackfilled[key]||!valid.some(r=>r.active&&!roamerArtworkReady(r)))continue;
  const [cx,cy]=key.split(',').map(Number);if(!Number.isInteger(cx)||!Number.isInteger(cy))continue;
  const reg=s.regions[key]||E.region(s.seed,cx,cy),r=E.rng(E.hash(s.seed,'artwork-backfill',key));
  for(let slot=active.length;slot<7;slot++){
   let position;for(let attempt=0;attempt<120;attempt++){const x=cx*48+4+Math.floor(r()*40),y=cy*36+4+Math.floor(r()*28);if(E.walkable(E.tile(s.seed,x,y))&&!buildingSpriteBlocked(x,y)&&Math.abs(x-s.player.x)+Math.abs(y-s.player.y)>2&&!s.roamers[key].some(o=>roamerArtworkReady(o)&&o.x===x&&o.y===y)){position={x,y};break;}}
   if(!position)continue;
   const sp=speciesFor(reg,r),ind=equipWildItem(E.heal(E.makeIndividual(sp,E.encounterLevel(reg,r),E.rollForm(r),r),sp),sp);
   s.roamers[key].push({id:'art-backfill-'+key+'-'+slot,...position,ind,active:true});
  }
  s.artworkBackfilled[key]=true;
 }
}

function introduceFirstEncounter(){if(s.spirits.length)return;const existing=(s.roamers['0,0']||[]).some(r=>roamerArtworkReady(r)&&Math.abs(r.x-s.player.x)<=5&&Math.abs(r.y-s.player.y)<=4);if(existing)return;const sp=speciesFor(currentRegion(),Math.random);s.roamers['0,0'].push({id:'first-bond',x:26,y:20,active:true,ind:E.heal(E.makeIndividual(sp,1),sp)});s.firstEncounterPlaced=true;save();}

function ensurePlayerOnPath(){if((E.tile(s.seed,s.player.x,s.player.y)==='water'||E.walkable(E.tile(s.seed,s.player.x,s.player.y),abilityReady('swim'),abilityReady('climb')))&&!buildingSpriteBlocked(s.player.x,s.player.y))return;for(let radius=1;radius<18;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)if(E.walkable(E.tile(s.seed,s.player.x+dx,s.player.y+dy))&&!buildingSpriteBlocked(s.player.x+dx,s.player.y+dy)){s.player.x+=dx;s.player.y+=dy;walkAnim=null;return;}}

function enterBuilding(building){if(modal||battle)return;s.mountedSteed=null;s.interior=W.makeInterior(building);s.interior.trail=[{x:s.interior.x,y:s.interior.y,face:'down'}];resetExplorationMotion();save();render();toast(building.name);}
function moveInside(dx,dy){if(modal||battle||view!=='explore')return;const room=s.interior,x=room.x+dx,y=room.y+dy;room.face=dx<0?'left':dx>0?'right':dy<0?'up':'down';const npc=W.roomNPCs(room).find(n=>n.x===x&&n.y===y);if(npc)return;if(!W.roomWalkable(room.kind,x,y))return;if(y===10&&x===7){s.player.x=room.outside.x;s.player.y=room.outside.y;s.player.face='down';delete s.interior;resetExplorationMotion();save();render();return;}room.trail??=[];room.trail.push({x:room.x,y:room.y,face:room.face});if(room.trail.length>24)room.trail.shift();room.walkStart=performance.now();room.walkDuration=running||keys.has('shift')?100:170;room.x=x;room.y=y;s.steps++;lastStep=performance.now();save();$('#map-hint').textContent=hint();}
function drawInterior(canvas,time){
 if(!readyImage(INTERIOR_ATLAS)||!readyImage(MATERIAL_ATLAS)||!readyImage(ART.sealer))return;
 const rect=canvas.getBoundingClientRect(),width=Math.max(320,Math.round(rect.width/2)),height=Math.max(200,Math.round(rect.height/2));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const c=canvas.getContext('2d'),room=s.interior,unit=32,roomWidth=W.ROOM_W*unit,roomHeight=W.ROOM_H*unit;
 c.imageSmoothingEnabled=false;c.fillStyle='#211d22';c.fillRect(0,0,width,height);
 const walking=Number.isFinite(room.walkStart)&&time-room.walkStart<room.walkDuration;
 const progress=walking?movementProgress(time,room.walkStart,room.walkDuration):1;
 const prev=room.trail?.at(-1),px=prev&&walking?prev.x+(room.x-prev.x)*progress:room.x,py=prev&&walking?prev.y+(room.y-prev.y)*progress:room.y;
 mapCamera=updateMapCamera(mapCamera,{x:px*unit+16,y:py*unit+16,width,height,scene:room,bounds:{width:roomWidth,height:roomHeight}});
 const ox=-mapCamera.left,oy=-mapCamera.top;
 const actors=W.roomNPCs(room).map(n=>({z:n.y+1,draw:()=>drawPerson(c,ox+n.x*unit,oy+n.y*unit,n.role,time)}));
 const follower=lead();
 if(follower){
  const trail=room.trail?.length?room.trail:[{x:room.x,y:room.y+1,face:room.face}];
  const step=Math.max(0,trail.length-3),from=trail[step],next=trail[step+1]||from;
  const fx=from.x+(next.x-from.x)*(walking?progress:1),fy=from.y+(next.y-from.y)*(walking?progress:1);
  const dx=next.x-from.x,dy=next.y-from.y,travelFace=dx<0?'left':dx>0?'right':dy<0?'up':dy>0?'down':room.face;
  const face=followingCompanionFacing(travelFace,walking,time);
  actors.push({z:fy+1,draw:()=>{const size=companionSize(spOf(follower),follower.appearance).size*2;drawAspectAura(c,follower,ox+fx*unit+16-size/2,oy+fy*unit+30-size,size);drawCompanion(c,spOf(follower),follower.appearance,ox+fx*unit+16-size/2,oy+fy*unit+30-size,size,face,walking,progress,followingCompanionFlip(travelFace,walking,time));}});
 }
 actors.push({z:py+1,draw:()=>drawPerson(c,ox+px*unit,oy+py*unit,'player',time,room.face,walking,adventureState().appearance)});
 drawInteriorScene(c,room,ox,oy,time,actors);drawSpiritualPerception(c,x=>ox+x*32,y=>oy+y*32);
 const location=$('#map-location'),biome=$('#map-biome');if(location)location.textContent=room.name;if(biome)biome.textContent=currentRegion().name.toUpperCase()+' · INTERIOR';
}

function hasFinishedArtwork(sp){const source=value=>typeof value==='string'&&value.trim().length>0;return !!(source(sp?.atlas)||sp&&!sp.proceduralArt&&sp.visualValidation?.status!=='procedural-verified'&&sp.visualValidation?.semanticSource!=='renderer-geometry'&&sp.sprites?.length===3&&[0,1,2].every(form=>source(sp.sprites[form])));}
function artworkStatusText(sp){
 if(hasFinishedArtwork(sp))return '';
 if(sp.artworkJob?.state==='generating'&&activeGenerationId===sp.id)return 'Artwork: creating finished images for all three forms.';
 if(sp.artworkJob?.state==='unavailable')return 'Artwork unavailable: '+sp.artworkJob.message;
 if(s.settings.aiEnabled&&queue.includes(sp.id))return 'Artwork queued for this Spirimon. Connect OpenAI or an image companion with a vision model.';
 return 'Artwork unavailable: this lineage has no finished images. Waiting will not load an image. Connect OpenAI or an image companion, or export your save for artwork repair.';
}
function artworkStatusHTML(sp){const text=artworkStatusText(sp);return text?'<p class="help-line" role="status" data-artwork-status="'+esc(sp.id)+'">'+esc(text)+'</p>':'';}
function refreshArtworkStatus(){for(const node of document.querySelectorAll('[data-artwork-status]')){const sp=s.species[node.dataset.artworkStatus];if(sp)node.textContent=artworkStatusText(sp);}}
function queueOwnedArtwork(){
 const owned=[...new Set(s.spirits.map(i=>i.species))],ownedIds=new Set(owned);
 const others=[...(battle?.multi?.enemies||[]),battle?.enemy,s.trade?.incoming,...Object.values(s.roamers||{}).flat().filter(r=>r?.active).map(r=>r.ind)].filter(Boolean).map(i=>i.species);
 for(const id of [...new Set([...others,...(s.seen||[])])].reverse()){const sp=s.species[id];if(sp&&!ownedIds.has(id)&&!hasFinishedArtwork(sp))queueFresh(null,Math.random,true,sp);}
 for(const id of owned.reverse()){const sp=s.species[id];if(sp&&!hasFinishedArtwork(sp))queueFresh(null,Math.random,true,sp);}
 // Text-only future designs remain repairable when an image provider connects later.
 for(const sp of Object.values(library))if(!hasFinishedArtwork(sp))queueFresh(null,Math.random,false,sp);
}

function queueFresh(reg,r=Math.random,force=false,prototype=null){
 s.generationPlans??={};
 if(prototype){
  const id=prototype.id;if(hasFinishedArtwork(prototype)||activeGenerationId===id)return false;
  if(queue.includes(id)){if(force){queue.splice(queue.indexOf(id),1);queue.unshift(id);}return false;}
  if(!force&&queue.length>=3)return false;
  s.generationPlans[id]=structuredClone(prototype);if(force)queue.unshift(id);else queue.push(id);save();return true;
 }
 if(queue.length>=3)return false;
 const base=E.pick(reg.biome.types,r),alter=E.pick(E.TYPES.filter(t=>t!==base),r),plan=E.makeSpecies(E.hash(s.seed,'ai-plan',Date.now(),r()),base,alter);s.generationPlans[plan.id]=plan;queue.push(plan.id);save();return true;
}

function learnMenu(id,slot=null){
 if(!safe())return toast('Practice at a safe place.');const i=s.spirits.find(x=>x.id===id);if(!i)return;const sp=spOf(i),available=E.availableTechniques(i,sp);
 showModal('Practice a technique.',slot===null?'<p>Choose the technique slot to replace.</p><div class="btn-row">'+E.equippedMoves(i,sp).map((m,n)=>action('learn-slot',esc(m.name),id+':'+n)).join('')+'</div>':'<p>Choose a technique learned through levels, transformation, or earlier practice.</p><div class="learn-grid">'+available.map(m=>{
  const timing=RT.moveTiming(m,i,sp),recast=timing.timing==='gcd'&&timing.localCooldownMs>0?' · Technique recast '+seconds(timing.localCooldownMs):'';
  return action('learn-move',esc(m.name)+'<small>'+m.type+(m.domain?' · '+m.domain:'')+' · Power '+m.power+' · '+timing.timing.toUpperCase()+' '+seconds(timing.cooldownMs)+' CD'+recast+'</small>',id+'|'+slot+'|'+m.id);
 }).join('')+'</div>');
}
function upgradeWildLevels(){if(s.levelRevision===3)return;s.townsVisited??=Object.values(s.regions).filter(r=>r.visited&&r.town&&r.key!=='0,0').map(r=>r.key);for(const reg of Object.values(s.regions)){Object.assign(reg,E.encounterRange(s.seed,reg.cx,reg.cy,s.townsVisited.length));reg.danger=reg.minLevel;for(const r of s.roamers[reg.key]||[]){r.ind.level=E.encounterLevel(reg,E.rng(E.hash(s.seed,r.id,'rebalance')));E.heal(r.ind,spOf(r.ind));}}s.levelRevision=3;}

document.addEventListener('pointerdown',()=>audio.unlock().catch(()=>{}),{once:true});document.addEventListener('keydown',()=>audio.unlock().catch(()=>{}),{once:true});

async function inspectCollectionAnatomy(){
 try{const type=s.settings.aiProvider==='openai'?'openai':'companion',status=await AI.probe(type,s.settings,{companionToken:currentCompanionToken()}),visionModel=(type==='companion'?s.settings.visionModel:null)||status.visionModels?.[0];if(!visionModel)return toast('Connect an artwork inspection model, then test the provider.');
 const species=[...new Set(s.spirits.map(i=>i.species))].map(id=>s.species[id]).filter(sp=>sp.atlas&&!sp.capabilities?.verified);let checked=0;
 for(const sp of species){const sprites=await atlasSprites(sp);let data;try{data=await AI.companionRequest(s.settings,type==='openai'?'/api/openai/analyze':'/api/analyze',{token:currentCompanionToken(),body:{species:sp,sprites,visionModel}});}catch(error){note('Anatomy remains unverified for '+sp.forms[0]+': '+error.message);continue;}const observations=data.visualValidation?.observations;if(observations?.length!==3)throw Error('Incomplete anatomy inspection');applyLineageObservations(sp,observations);sp.visualValidation=data.visualValidation;register(sp);checked++;save();}
 toast('Verified anatomical records for '+checked+' lineages.');
 }catch(error){toast('Anatomy inspection: '+error.message);}
}

// Live battles use the saved simulation clock.
function realTimeContext(){return battleSession.realTimeContext(...arguments);}
function ensureRealTimeBattle(){return battleSession.ensureRealTimeBattle(...arguments);}
function submitRealTimeAction(choice){
 if(!battle?.rt)return {ok:false,reason:'No battle'};const actor=activeBattleAlly();if(!actor||!battle.multi.allies.includes(actor.id))return {ok:false,reason:'Release a Spirimon first'};
 const ctx=realTimeContext(),practice=battle.lesson?.practice&&choice.type==='move';if(practice)battle.rt.paused=false;const result=RT.scheduleAction(battle.rt,ctx,actor,choice);if(practice)battle.rt.paused=true;
 if(!result.ok){toast(result.reason+(result.remainingMs?' · '+seconds(result.remainingMs):''));return result;}
 battle.participants=[...new Set([...(battle.participants||[]),actor.id])];if(choice.type==='move')TUTORIAL.advanceBattleLesson(s,battle,{action:true});closeModal();save();render();return result;
}
function claimRealTimeUtility(duration){
 if(battle.rt.paused)return false;if((battle.utilityReadyAt||0)>battle.rt.elapsedMs){toast('Sealer action cooldown · '+seconds(battle.utilityReadyAt-battle.rt.elapsedMs));return false;}battle.utilityReadyAt=battle.rt.elapsedMs+duration;return true;
}

function unifiedBattleActionsHTML(){return battleView.unifiedBattleActionsHTML(...arguments);}
function realTimeBattleHTML(){return battleView.realTimeBattleHTML(...arguments);}

let lastRealTimeUi=0,lastRealTimeDraw=0;
function refreshRealTimeUI(){
 if(!battle?.rt)return;
 const moment=BT.keyMomentSpeech(battle,realTimeContext());if(moment)battle.log.push(moment);
 const speech=document.querySelector('#battle-speech'),message=BT.updateBattleMessages(battle,battle.rt.elapsedMs,speech?Math.max(12,Math.floor(speech.clientWidth/7)*Math.max(1,Math.floor((speech.parentElement.clientHeight-12)/16))):150);if(speech&&speech.textContent!==message)speech.textContent=message;
 const grid=document.querySelector('#unified-action-grid');
 if(grid){
  if(unifiedGesture&&(!unifiedGesture.button.isConnected||!grid.contains(unifiedGesture.button)))clearUnifiedGesture();
  refreshUnifiedActions(grid,unifiedBattleActionsHTML(),unifiedGesture?.button);
 }
 for(const box of document.querySelectorAll('[data-rt-status-container]')){const ctx=realTimeContext(),u=[...ctx.teams.a,...ctx.teams.b].find(u=>u.id===box.dataset.rtStatusContainer);if(u)box.innerHTML=realTimeStatusHTML(battle.rt,u,esc);}
}
let unifiedGesture=null,unifiedSuppressClick=false,unifiedTap=null;
function refreshUnifiedActions(grid,html,held=null){
 if(html.includes('class="command-deck"')){
  const template=grid.ownerDocument.createElement('template');template.innerHTML=html;
  for(const incoming of template.content.children){let target=grid.querySelector('.'+incoming.className);if(!target){target=incoming.cloneNode(false);grid.append(target);}for(const attr of incoming.attributes)target.setAttribute(attr.name,attr.value);refreshUnifiedActions(target,incoming.innerHTML,held&&target.contains(held)?held:null);}
  return;
 }

 if(!held&&grid.dataset.signature===html)return;
 const template=grid.ownerDocument.createElement('template');template.innerHTML=html;
 const key=node=>node.dataset.unifiedMove?'move:'+node.dataset.unifiedMove:node.dataset.unifiedSeal?'seal:'+node.dataset.unifiedSeal:[node.dataset.action||node.tagName,node.dataset.value||'',node.querySelector('b')?.textContent||''].join('|');
 const existing=new Map();for(const node of grid.children){const id=key(node);if(!existing.has(id))existing.set(id,[]);existing.get(id).push(node);}
 const desired=[];
 for(const incoming of template.content.children){
  const node=existing.get(key(incoming))?.shift()||incoming;
  if(node!==incoming&&node!==held&&node.outerHTML!==incoming.outerHTML){
   for(const attr of [...node.attributes])if(!incoming.hasAttribute(attr.name))node.removeAttribute(attr.name);
   for(const attr of incoming.attributes)if(node.getAttribute(attr.name)!==attr.value)node.setAttribute(attr.name,attr.value);
   if(node.innerHTML!==incoming.innerHTML)node.innerHTML=incoming.innerHTML;
  }
  desired.push(node);
 }
 const keep=new Set(desired);if(held)keep.add(held);
 for(const node of [...grid.children])if(!keep.has(node))node.remove();
 if(held){
  // Preserve capture while adding ready actions.
  for(const node of desired)if(node.parentElement!==grid)grid.append(node);
  if(grid.querySelector('button'))for(const node of grid.querySelectorAll('.ua-wait'))node.remove();
 }else{
  let cursor=grid.firstElementChild;for(const node of desired){if(node!==cursor)grid.insertBefore(node,cursor);cursor=node.nextElementSibling;}
 }
 // Reconcile after release.
 grid.dataset.signature=held?'':html;
}
function clearUnifiedGesture(){
 const g=unifiedGesture;unifiedGesture=null;if(!g)return;
 delete g.button.dataset.gesturePreview;g.line?.remove();
 if(g.kind==='seal'){unifiedSuppressClick=true;g.button.innerHTML=g.originalHTML;}
 try{if(g.button.hasPointerCapture?.(g.pointerId))g.button.releasePointerCapture(g.pointerId);}catch{}
}

function useUnifiedMove(value,gestureStyle='normal',gestureCommit=.5,extraMoves=0){
 if(!battle?.rt||battle.rt.paused&&!battle.lesson?.practice)return;
 const [id,index]=value.split('|'),actor=s.spirits.find(u=>u.id===id);
 if(!actor||!battle.multi.allies.includes(id))return;
 const move=battleMoves(actor)[Number(index)];if(!move)return;
 const previous=battle.controlledAlly;battle.controlledAlly=id;selectedMove=Number(index);
 const result=submitRealTimeAction({type:'move',move,style:gestureStyle,commit:gestureCommit,extraMoves:Math.max(0,Math.min(2,Math.floor(extraMoves))),targetIndex:realTimeTargetIndex(move,actor)});
 if(!result?.ok)battle.controlledAlly=previous;else if(gestureStyle!=='normal'||extraMoves){s.settings.movePresets??={};s.settings.movePresets[value]={style:gestureStyle,commit:gestureCommit,extraMoves};save();}
}
function unifiedGestureChoice(dx,dy){
 const ax=Math.abs(dx),ay=Math.abs(dy),diagonal=ax>22&&ay>22&&Math.min(ax,ay)/Math.max(ax,ay)>.42;
 const style=diagonal?(dx<0?'agile':'strong'):ax>ay?(dx<0?'agile':'strong'):(dy<0?'strong':'agile');
 // All diagonals repeat; upward diagonals also scale attack commitment.
 const extraMoves=diagonal?Math.min(2,Math.max(1,Math.floor(Math.hypot(dx,dy)/85))):0;
 const commit=diagonal?(dy<0?Math.min(1,Math.hypot(dx,dy)/110):.5):ax>ay?Math.min(1,ax/110):.5;
 return {style,commit,moveCount:extraMoves,diagonal};
}
function drawGestureLine(g,dx=0,dy=0){
 if(!g.line){
  g.line=document.createElement('div');g.line.className='gesture-line';g.line.setAttribute('aria-hidden','true');
  Object.assign(g.line.style,{left:g.x+'px',top:g.y+'px'});document.body.append(g.line);
 }
 Object.assign(g.line.style,{width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'});
}
function previewUnifiedMove(button,dx,dy){
 if(Math.hypot(dx,dy)<18*(s.settings.gestureSensitivity||1)){delete button.dataset.gesturePreview;return;}
 const p=unifiedGestureChoice(dx/(s.settings.gestureSensitivity||1),dy/(s.settings.gestureSensitivity||1)),arrow=p.diagonal?(dy<0?(dx<0?'↖':'↗'):(dx<0?'↙':'↘')):Math.abs(dx)>Math.abs(dy)?(dx<0?'←':'→'):(dy<0?'↑':'↓');
 button.dataset.gesturePreview=arrow+' '+p.style.toUpperCase()+'\n'+[p.moveCount?'+'+p.moveCount+' extra Technique'+(p.moveCount>1?'s':''):'','ATK '+Math.round(p.commit*100)+'% / DEF '+Math.round((1-p.commit)*100)+'% · stats '+(.25+p.commit*1.5).toFixed(2)+'× / '+(1.75-p.commit*1.5).toFixed(2)+'×'].filter(Boolean).join(' · ');
}
function sealQuote(p){return p.base+' + '+p.extra+' = '+p.cost+' SE · '+Math.round(p.chance*100)+'%';}
function sealButtonHTML(){
 const target=battle.multi.enemies[battle.enemyTargetSelection||0]||battle.enemy;
 if(!target||target.hp<=0||battle.trainer||battle.rt.paused||(battle.utilityReadyAt||0)>battle.rt.elapsedMs||battle.rules?.noSupport)return '';
 const base=SE.sealInvestment(s.sealer,target,spOf(target),1,0);if(!base.ok)return '';
 const p=SE.sealInvestment(s.sealer,target,spOf(target),1,battle.sealExtra||0);
 return '<button class="unified-action ua-seal" data-action="unified-seal" data-value="'+esc(target.id)+'" data-unified-seal="'+esc(target.id)+'" title="Tap to seal; slide right for Energy, up to cancel. Arrows adjust; Enter seals. Failure spends invested SE."><b>Spirit Sealing</b><small data-seal-quote>'+sealQuote(p)+'</small><small>Tap · slide right +Energy · up cancel</small></button>';
}
function previewSeal(g,choice){
 const target=battle?.multi.enemies.find(u=>u.id===g.value&&u.hp>0);if(!target)return;
 const p=SE.sealInvestment(s.sealer,target,spOf(target),1,choice.extra);
 g.button.querySelector('b').textContent=choice.cancelled?'Cancel seal':'Release to seal';
 g.button.querySelector('[data-seal-quote]').textContent=choice.cancelled?'No Energy spent':sealQuote(p)+(p.ok?'':' · Insufficient Energy');
}
document.addEventListener('pointerdown',ev=>{
 const button=ev.target.closest?.('[data-unified-move], [data-unified-seal]');if(!button||button.disabled||unifiedGesture||ev.isPrimary===false||ev.button>0)return;
 unifiedSuppressClick=false;
 unifiedGesture={button,x:ev.clientX,y:ev.clientY,value:button.dataset.unifiedMove,pointerId:ev.pointerId};
 if(button.dataset.unifiedSeal){
  const target=battle?.multi.enemies.find(u=>u.id===button.dataset.unifiedSeal&&u.hp>0);if(!target){unifiedGesture=null;return;}
  const p=SE.sealInvestment(s.sealer,target,spOf(target),1,0);
  Object.assign(unifiedGesture,{kind:'seal',value:target.id,battle,maximum:SE.outputLimit(s.sealer),originalHTML:button.innerHTML});
  ev.preventDefault();
 }
 drawGestureLine(unifiedGesture);
 try{button.setPointerCapture?.(ev.pointerId);}catch{clearUnifiedGesture();}
});
document.addEventListener('pointermove',ev=>{
 const g=unifiedGesture;if(!g||g.pointerId!==ev.pointerId)return;
 drawGestureLine(g,ev.clientX-g.x,ev.clientY-g.y);
 if(g.kind==='seal'){previewSeal(g,sealingGestureChoice(ev.clientX-g.x,ev.clientY-g.y,g.maximum));return;}
 previewUnifiedMove(g.button,ev.clientX-g.x,ev.clientY-g.y);
});
document.addEventListener('pointerup',ev=>{
 const g=unifiedGesture;if(!g||g.pointerId!==ev.pointerId)return;clearUnifiedGesture();
 const dx=ev.clientX-g.x,dy=ev.clientY-g.y;
 if(g.kind==='seal'){const choice=sealingGestureChoice(dx,dy,g.maximum);if(!choice.cancelled&&battle===g.battle)battleSeal(choice.extra,g.value);return;}
 delete g.button.dataset.gesturePreview;
 if(Math.hypot(dx,dy)<18*(s.settings.gestureSensitivity||1))return;
 unifiedSuppressClick=true;
 const choice=unifiedGestureChoice(dx/(s.settings.gestureSensitivity||1),dy/(s.settings.gestureSensitivity||1));
 useUnifiedMove(g.value,choice.style,choice.commit,choice.moveCount);
});
document.addEventListener('pointercancel',ev=>{if(unifiedGesture?.pointerId===ev.pointerId)clearUnifiedGesture();});
document.addEventListener('lostpointercapture',ev=>{if(unifiedGesture?.pointerId===ev.pointerId)clearUnifiedGesture();});
window.addEventListener('blur',()=>{clearUnifiedGesture();if(unifiedTap){clearTimeout(unifiedTap.timer);unifiedTap=null;}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearUnifiedGesture();if(unifiedTap){clearTimeout(unifiedTap.timer);unifiedTap=null;}}});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&unifiedGesture){ev.preventDefault();clearUnifiedGesture();return;}
 const button=ev.target.closest?.('[data-unified-seal]');if(!button||!battle)return;
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(ev.key))return;ev.preventDefault();
 const target=battle.multi.enemies.find(u=>u.id===button.dataset.unifiedSeal&&u.hp>0);if(!target)return;
 const base=SE.sealInvestment(s.sealer,target,spOf(target),1,0),max=SE.outputLimit(s.sealer);
 battle.sealExtra=ev.key==='Escape'?0:Math.max(0,Math.min(max,(battle.sealExtra||0)+(['ArrowRight','ArrowUp'].includes(ev.key)?1:-1)*(ev.shiftKey?5:1)));
 const p=SE.sealInvestment(s.sealer,target,spOf(target),1,battle.sealExtra);
 button.querySelector('[data-seal-quote]').textContent=sealQuote(p);
 unifiedSuppressClick=false;
});

function collectDamageNumbers(layout){
 const canvas=document.querySelector?.('#battle-canvas'),state=battle.rt,events=state.damageEvents||[];state.damageEvents=[];
 battle.damageReactions=[...(battle.damageReactions||[]),...events.map(e=>({target:e.target,at:e.at+300}))].filter(e=>state.elapsedMs-e.at<600).slice(-48);
 battle.damageNumbers=(battle.damageNumbers||[]).filter(n=>state.elapsedMs-n.at<DAMAGE_NUMBER_MS);
 if(!canvas||!layout)return;
 for(const event of events){
  if(event.side!=='b')continue;
  const point=layout.b.find(p=>p.id===event.target),unit=battleTeams().enemies.find(u=>u.id===event.target);
  if(!point||!unit)continue;
  const anchor=damageNumberAnchor(spOf(unit),unit.appearance,point),count=battle.damageNumbers.filter(n=>n.target===unit.id&&event.at-n.at<450).length;
  anchor.y-=count*anchor.headSize*.8;
  battle.damageNumbers.push({...event,...anchor,width:canvas.width,height:canvas.height});
 }
 battle.damageNumbers=battle.damageNumbers.slice(-64);
}
function advanceRealTimeBattle(delta,time){
 if(!battle?.rt||document.hidden||battle.dialogueGate||performance.now()<sceneFadeUntil)return;
 if(battle.damageEnding){
  battle.damageVisualMs+=delta;drawBattle();drawRealTimeEffects();
  if(battle.damageVisualMs>=battle.damageEnding){delete battle.damageEnding;delete battle.damageVisualMs;battle.damageNumbers=[];battle.rt.paused=false;finishRealTimeEncounter();}
  return;
 }
 if(battle.rt.paused)return;
 const canvas=document.querySelector?.('#battle-canvas'),damageLayout=canvas?currentBattleLayout(canvas):null;
 const original=battle,rosterBefore=battle.multi.allies.join('|')+';'+battle.multi.enemies.map(u=>u.id).join('|'),state=battle.rt,ctx=realTimeContext(),previous=state.elapsedMs,result=RT.advanceRealTime(state,delta,ctx);
 s.sealer.clockMs=state.elapsedMs;if(battle.enemySealer){battle.enemySealer.clockMs=state.elapsedMs;battle.enemySealer.lastSeenClock=state.elapsedMs;}s.playTime=(s.playTime||0)+(state.elapsedMs-previous);
 applyRealTimeContext(ctx);if(result.log.length){battle.log.push(...result.log);battle.log=battle.log.slice(-150);battle.message=battle.log.at(-1);}
 const visualEvents=prepareBattleEvents(result.events,damageLayout,battle.lastVisualFlashAt,E.moveTarget);battle.lastVisualFlashAt=visualEvents.lastFlashAt;
 battle.rtAnimations.push(...visualEvents.events);battle.rtAnimations=battle.rtAnimations.filter(e=>state.elapsedMs-e.at<BATTLE_EFFECT_MS).slice(-18);
 const tactics=runEnemySealer(ctx);collectDamageNumbers(damageLayout);
 for(const actor of ctx.active.b){if(actor.hp<=0||tactics?.hold?.includes(actor.id))continue;const clock=RT.unitClock(state,actor);if(state.elapsedMs<clock.aiAt)continue;clock.aiAt=state.elapsedMs+180;
  const opponents=ctx.active.a.filter(u=>u.hp>0);if(!opponents.length)continue;
  const decision=BAI.chooseBattleAction(actor,{realTime:true,speciesOf:spOf,opponents,allies:ctx.active.b,team:ctx.teams.b,reserves:[],enemyReserves:ctx.teams.a.filter(u=>u.hp>0&&!ctx.active.a.includes(u)),canUse:c=>RT.actionAvailability(state,actor,spOf(actor),c).ok});
  if(decision)RT.scheduleAction(state,ctx,actor,decision);
 }
 applyRealTimeContext(ctx);if(battle.boss)advanceBossPhase();finishRealTimeEncounter();if(battle!==original)return;if(rosterBefore!==battle.multi.allies.join('|')+';'+battle.multi.enemies.map(u=>u.id).join('|'))render();
 if(time-lastRealTimeUi>100){lastRealTimeUi=time;refreshRealTimeUI();refreshSpiritualBattleUI();}
 if(time-lastRealTimeDraw>33){lastRealTimeDraw=time;drawBattle();drawRealTimeEffects();}
}
function drawRealTimeEffects(){
 if(!battle?.rt)return;const canvas=$('#battle-canvas');if(!canvas)return;const c=canvas.getContext('2d'),ctx=realTimeContext(),visualNow=battle.damageVisualMs??battle.rt.elapsedMs,reduced=reducedBattleMotion(),effectLayout=currentBattleLayout(canvas),frame=battle.visualFrame||screenEffects([],visualNow);
 c.save();c.translate(frame.x,frame.y);let particleBudget=reduced?32:160;
 for(const event of battle.rtAnimations||[]){
  const age=visualNow-event.at;if(age<0||age>=BATTLE_EFFECT_MS)continue;
  const from=event.visualFrom||effectLayout[event.side].find(p=>p.id===event.actor)?.effect;if(!from)continue;
  const move={...event.move,target:E.moveTarget(event.move)},friendly=['self','ally','allAllies'].includes(move.target),other=friendly?event.side:event.side==='a'?'b':'a';
  const points=event.visualTargets?.length?event.visualTargets:effectLayout[other].filter(p=>move.target==='allAllies'||move.target==='allOpponents'||p.id===(move.target==='self'?event.actor:event.target)).map(p=>p.effect);
  for(const to of points){
   drawIllustratedEffect(c,move,age,from,to,canvas.width,canvas.height,{reduced});
   // The original scored animation stays above the illustrated artwork.
   drawTechnique(c,move,Math.min(1,age/600),from,to,canvas.width,canvas.height);
   if(particleBudget>0)particleBudget-=drawEmitter(c,move,age,from,move.target==='self'?from:to,canvas.width,canvas.height,{reduced,limit:Math.min(40,particleBudget)});
  }
 }c.restore();drawBattleFlash(c,frame,canvas.width,canvas.height);
 drawDamageNumbers(c,battle.damageNumbers,battle.damageVisualMs??battle.rt.elapsedMs,canvas.width,canvas.height);
 const layout=currentBattleLayout(canvas),now=battle.rt.elapsedMs;
 for(const side of ['a','b'])for(const point of layout[side]){
  const unit=ctx.active[side].find(u=>u.id===point.id),clock=unit&&battle.rt.units?.[unit.id],labels=damageDelayLabels(clock,now);if(!labels.length)continue;
  c.save();const fontSize=Math.max(14,Math.min(19,canvas.height*.035));c.font='bold '+fontSize+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
  const widest=Math.max(...labels.map(text=>c.measureText(text).width)),x=Math.max(widest/2+8,Math.min(canvas.width-widest/2-8,point.effect.x)),y=Math.max(20,Math.min(canvas.height-labels.length*(fontSize+5),point.effect.y-28));
  c.globalAlpha=Math.min(1,(clock.delayNotice.until-now)/250);c.lineWidth=4;c.strokeStyle='#17202c';c.fillStyle='#ffe3a1';
  labels.forEach((text,n)=>{c.strokeText(text,x,y+n*(fontSize+5));c.fillText(text,x,y+n*(fontSize+5));});c.restore();
 }
}

function realTimeTargetIndex(move,actor){
 if(['self','ally','allAllies'].includes(E.moveTarget(move)))return battle.allyTargetSelection??Math.max(0,(battle.multi?.allies||[battle.ally]).indexOf(actor.id));
 return battle.enemyTargetSelection||0;
}


function spiritualEnergyHTML(q,label='Sealer'){return battleView.spiritualEnergyHTML(...arguments);}
function refreshExplorationEnergy(){if(!s?.sealer)return;for(const box of document.querySelectorAll('[data-sealer-meter="a"]')){const label=box.querySelector('.sealer-vow-label');if(label)label.textContent=[s.sealer.vowBroken?'Vow broken':SE.activeVow(s.sealer)?.name,s.sealer.senses?.perception?'Sensing':'',s.sealer.senses?.concealment?'Concealed':''].filter(Boolean).join(' · ');const n=box.querySelector('[data-energy-number]'),fill=box.querySelector('[data-energy-fill]');if(n)n.textContent=Math.floor(s.sealer.energy)+' / '+s.sealer.maxEnergy;if(fill)fill.style.width=s.sealer.energy/s.sealer.maxEnergy*100+'%';}}
function startingSupportMenu(){
 const q=SE.ensureSealer(s);showModal('Choose your spiritual instruction · '+q.startingChosen.length+' / 2','<p>Choose two techniques. Six assigned slots are distributed across your traveling team, plus one different free-floating technique.</p>'+q.startingChoices.map(t=>supportTechniqueCard(t,q.startingChosen.includes(t.id)?'<b>Chosen</b>':action('support-start','Learn',t.id))).join(''),{kind:'support-start'});
}
function supportTechniqueCard(t,buttons=''){
 return '<article class="support-card"><b>'+esc(t.name)+'</b><small>'+t.timing.toUpperCase()+' · '+t.energyCost+' base SE · '+seconds(t.cooldownMs)+' CD</small><p>'+esc(ST.supportDescription(t))+'</p>'+(t.requires?'<p class="tiny">Requires '+esc(Object.values(t.requires).join(' / '))+'</p>':'')+'<div class="btn-row">'+buttons+'</div></article>';
}
function supportPreparation(memberId=null){
 if(battle)return toast('Prepare support outside battle.');const q=SE.ensureSealer(s);if(q.startingChosen.length<2)return startingSupportMenu();SE.autoAssignSupport(s);
 const member=party().find(u=>u.id===memberId)||party()[0],assigned=Object.values(q.assignments).flat(),rows=party().map(u=>'<div class="support-member"><b>'+esc(spOf(u).forms[u.appearance])+'</b><p>'+(q.assignments[u.id]||[]).map(id=>esc(q.known[id]?.name)).join(' · ')+'</p>'+action('support-member','Edit assignments',u.id)+'</div>').join('');
 const cards=Object.values(q.known).map(t=>{const isAssigned=member&&(q.assignments[member.id]||[]).includes(t.id);let buttons='';if(member&&!isAssigned&&assigned.length>=6&&t.id!==q.floating)buttons+=action('support-replace','Replace first assignment',member.id+'|'+t.id);if(member)buttons+=action(isAssigned?'support-remove':'support-assign',isAssigned?'Remove from '+spOf(member).forms[member.appearance]:'Assign to '+spOf(member).forms[member.appearance],member.id+'|'+t.id);if(q.floating===t.id)buttons+='<b>FREE-FLOATING</b>';else if(!assigned.includes(t.id))buttons+=action('support-float','Make free-floating',t.id);return supportTechniqueCard(t,buttons);}).join('');
 showModal('Support preparation',action('energy-restore-menu','Use learned support')+(safe()?action('support-trainer','Learn support','guild'):'')+'<p>'+assigned.length+' / 6 assigned · Every traveling team member needs at least one. Exact copies share cooldowns; generated variants do not. Changing preparation never resets timers.</p><p>Free-floating: <b>'+esc(q.known[q.floating]?.name||'Not chosen')+'</b></p>'+rows+'<p>Editing: '+esc(member?spOf(member).forms[member.appearance]:'Capture a Spirimon to make assignments')+'</p>'+cards,{kind:'support-prepare'});save();
}
function supportTrainerMenu(source='guild'){
 if(battle||!safe())return toast('Visit a safe place for spiritual instruction.');const q=SE.ensureSealer(s),phase=SE.calendarPhase(s.playTime).key;
 const offers=[0,1,2,'heal','stamina','willpower','cleanse','revive','seal'].map(n=>{const key='trainer:'+source+':'+phase+':'+n,t=ST.generateSupport(s.seed+'|'+key,{level:q.level,primary:ST.SUPPORT_EFFECTS[n]?n:null,basic:!!ST.SUPPORT_EFFECTS[n]}),cost=25+q.level*3;return supportTechniqueCard(t,q.discoveries['learn:'+key]?'<b>Learned</b>':action('support-learn','Learn · '+cost+' Coin',source+'|'+n));}).join('');
 showModal('Spiritual instruction','<p>Learn procedural techniques through training and discovery. '+s.inventory.coins+' Coin available. Instruction changes with each day/night period.</p>'+offers+'<div class="btn-row">'+action('support-prepare','Prepare techniques')+action('cooperative-learn','Learn United Release · 60 Coin','united')+action('cooperative-learn','Learn Triune Release · 90 Coin','triune')+'</div>');
}
function spiritRestorationHTML(unit){return '<section class="spirit-restoration"><h3>Sealer Support Techniques</h3>'+action('energy-restore-menu','Use learned support',unit.id)+'</section>';}
function energyRestorationMenu(id=''){
 if(battle){battleMode='support';closeModal();render();return;}
 const q=SE.ensureSealer(s),unit=s.spirits.find(u=>u.id===id)||s.spirits[0];if(!unit)return toast('No Spirimon available.');
 const techniques=Object.values(q.known).filter(ST.fieldSupport);
 showModal('Use Support Techniques',spiritualEnergyHTML(q)+'<p>Learn techniques through instruction and discoveries. Each use spends Spiritual Energy and shares its cooldown with battle. Items use no Energy and provide stronger recovery.</p><div class="btn-row">'+s.spirits.map(u=>action('energy-restore-menu',spOf(u).forms[u.appearance],u.id)).join('')+'</div><p>Recipient: '+esc(spOf(unit).forms[unit.appearance])+'</p>'+techniques.map(t=>supportTechniqueCard(t,action('field-support-use','Use · '+SE.supportQuote(q,t,unit).cost+' SE',t.id+'|'+unit.id))).join('')+(!techniques.length?'<p>Learn a recovery support technique first.</p>':'')+action('support-prepare','Prepare / learn support'));
}
function spiritualRecoveryMenu(){
 if(battle)return toast('Visit a Shrine outside battle.');const shrine=SW.nearbyShrine(s),q=SE.ensureSealer(s),available=shrine&&SE.recoveryAvailable(s,'restore',shrine.id).ok;
 showModal(shrine?shrine.name:'Spiritual recovery',spiritualEnergyHTML(q)+'<p>Each Shrine allows one action: Restore your team, Meditate for 25% Energy, or Commune for 50% Energy. Choosing any one uses that Shrine until the next day/night transition.</p><div class="btn-row">'+(available?action('rest-close','Restore team')+action('spiritual-meditate','Meditate · 25%')+action('spiritual-commune','Commune · 50%',shrine.id):'<span>'+(shrine?'This Shrine has been used until the next day/night transition.':'Approach a Shrine for restoration, meditation, or communion.')+'</span>')+action('spiritual-draught','Spiritual draught ×'+s.inventory.spiritDraughts)+(safe()?action('support-trainer','Spiritual instruction',shrine?.id||'guild'):'')+'</div>');
}
function performSpiritualRecovery(kind){
 if(battle)return;const shrine=SW.nearbyShrine(s),result=SE.beginRecovery(s,kind,{shrineId:shrine?.id,safe:safe()});if(!result.ok)return toast(result.reason);
 if(kind==='commune'){const learned=SE.learnSupport(s,'shrine:'+shrine.id,'Shrine discovery');if(learned)note('The shrine reveals '+learned.name+'.');SE.trainSealer(s,'shrine:'+shrine.id);}
 if(s.sealer.meditations>0&&s.sealer.meditations%4===0){const learned=SE.learnSupport(s,'meditation:'+s.sealer.meditations,'Meditation insight');if(learned)note('An insight reveals '+learned.name+'.');}
 closeModal();save();render();toast('Recovered '+Math.floor(result.amount)+' Spiritual Energy.'+(result.interrupted?' Your meditation was interrupted!':''));
 if(result.interrupted){const sp=speciesFor(currentRegion(),Math.random);startBattle(E.heal(E.makeIndividual(sp,E.encounterLevel(currentRegion())),sp));}
}
function useSpiritualDraught(){
 if(battle?.rules?.noItems)return toast('Consumables are restricted in this challenge.');const q=SE.ensureSealer(s);if(q.energy>=q.maxEnergy)return toast('Your Spiritual Energy is already full.');if(!s.inventory.spiritDraughts)return toast('No spiritual draughts remain.');if(battle&&(!claimRealTimeUtility(3500)||battle.rt.paused))return;
 s.inventory.spiritDraughts--;const amount=SE.restoreEnergy(q,q.maxEnergy*.35);if(battle)RT.synchronizeTimers(battle.rt,realTimeContext());closeModal();save();render();toast('Recovered '+Math.floor(amount)+' Spiritual Energy. Technique cooldowns are unchanged.');
}
function fieldRelease(kind,key='field:'+kind){
 const q=SE.ensureSealer(s),candidates=party().filter(u=>u.hp>0&&fieldCapabilityAvailable(spOf(u),kind,u)).sort((a,b)=>SE.fieldReleaseCost(q,a,spOf(a))-SE.fieldReleaseCost(q,b,spOf(b)));
 const u=candidates.find(u=>q.fieldTask?.memberId===u.id&&q.fieldTask?.key===key)||candidates.find(u=>q.energy>=SE.fieldReleaseCost(q,u,spOf(u)));if(!u)return false;
 if(q.fieldTask?.memberId===u.id&&q.fieldTask?.key===key)return true;
 const cost=SE.fieldReleaseCost(q,u,spOf(u));if(!SE.spendEnergy(q,cost))return false;q.fieldTask={memberId:u.id,key};if(cost)toast(spOf(u).forms[u.appearance]+' released · '+cost+' Spiritual Energy.');return true;
}
function fieldRitualMenu(){
 if(battle)return toast('Perform exploration rituals outside battle.');showModal('Cooperative field rituals',CO.FIELD_RITUALS.map(t=>'<article class="support-card"><b>'+t.name+'</b><p>'+t.description+'</p><p>Domains: '+t.domains.join(', ')+' · '+SE.ritualQuote(s.sealer,t,0).cost+' SE plus any release cost</p>'+'<button data-energy-gesture="ritual" data-action="field-ritual" data-value="'+t.id+'" '+(CO.fieldRitualTeam(t,party(),spOf).length?'':'disabled')+'>Perform ritual · tap or drag to empower</button>'+'</article>').join(''));
}
function performFieldRitual(id,extra=0,approved=false){
 if(battle)return;const t=CO.FIELD_RITUALS.find(t=>t.id===id);if(!t)return;const q=SE.ensureSealer(s),u=CO.fieldRitualTeam(t,party(),spOf).sort((a,b)=>SE.manifestationCost(q,a,spOf(a))-SE.manifestationCost(q,b,spOf(b)))[0];if(!u)return toast('A suitable Domain is required.');
 let object=null;if(id==='unseal'){if(!s.cave)return toast('Approach a dungeon barrier to unseal it.');object=caveObjects(s.cave,dungeonMap(s.cave)).filter(o=>Math.abs(o.x-s.cave.x)+Math.abs(o.y-s.cave.y)<=2+Math.floor(SE.ritualQuote(q,t,extra).bonus*10)).sort((a,b)=>Math.abs(a.x-s.cave.x)+Math.abs(a.y-s.cave.y)-Math.abs(b.x-s.cave.x)-Math.abs(b.y-s.cave.y))[0];if(!object)return toast('No nearby sealed barrier.');}
 if(SE.vowViolation(q,'ritual')&&!approved)return warnVow(()=>performFieldRitual(id,extra,true));if(approved)SE.breakVow(q,false);
 const quote=SE.ritualQuote(q,t,extra),cost=quote.cost+SE.manifestationCost(q,u,spOf(u));if(!SE.spendEnergy(q,cost))return toast('This ritual requires '+cost+' Spiritual Energy.');
 if(id==='purify')for(const i of party())if(['burn','poison','toxic','freeze','frostbite','paralysis'].includes(i.status)){i.status=null;i.statusTurns=0;}
 if(quote.extra&&id==='purify')for(const i of party())i.hp=Math.min(E.stats(i,spOf(i)).hp,i.hp+Math.ceil(E.stats(i,spOf(i)).hp*.1*quote.multiplier));
 if(id==='unseal'){const key=s.cave.id+'|'+s.cave.level;s.caveChanges??={};s.caveChanges[key]??={};s.caveChanges[key][object.id]=null;}
 if(id==='stabilize')s.sanctuaryUntilStep=s.steps+Math.round(30*quote.multiplier);
 const place=s.cave?s.cave.id+'|'+s.cave.level:currentRegion().key,key='field:'+id+':'+place;
 SE.trainSealer(s,key,{ritual:true});const learned=SE.learnSupport(s,key,'Ritual discovery');if(learned)note('Ritual insight: '+learned.name);closeModal();save();render();toast(t.name+' completed · '+cost+' Spiritual Energy.');
}
function applyRealTimeContext(ctx){return battleSession.applyRealTimeContext(...arguments);}
function configureEnemyRoster(team){return battleSession.configureEnemyRoster(...arguments);}
function persistentEnemySealer(key,team){
 s.npcSealers??={};const now=s.sealer.clockMs,previous=s.npcSealers[key];
 for(let n=0;n<team.length;n++){const u=team[n];u.id=previous?.teamIds?.[n]||'npc-'+E.hash(s.seed,key,n).toString(36);u.moveCooldowns={...(previous?.creatureCooldowns?.[u.id]||{}),...(u.moveCooldowns||{})};u.cooldownDelayBudgets??=previous?.creatureDelayBudgets?.[u.id]||{};}
 const profile=SE.enemySealer(s.seed+'|'+key,team,spOf),q=previous||profile;
 if(previous){q.philosophy=profile.philosophy;const elapsed=Math.max(0,now-(q.lastSeenClock??now));q.maxEnergy=Math.max(q.maxEnergy,profile.maxEnergy);q.level=Math.max(q.level,profile.level);SE.passiveRecovery(q,elapsed);q.known={...profile.known,...q.known};q.assignments=profile.assignments;q.floating=profile.floating;q.leadId=team[0]?.id;}
 SE.ensureDisciplines(q);if(!q.inBattle)SE.beginSealerBattle(q);SE.configureEnemyVow(q,/rowan|challenger|clan|faction|champion/.test(key));
 q.teamIds=team.map(u=>u.id);q.creatureCooldowns=Object.fromEntries(team.map(u=>[u.id,u.moveCooldowns]));q.creatureDelayBudgets=Object.fromEntries(team.map(u=>[u.id,u.cooldownDelayBudgets]));q.clockMs=now;q.lastSeenClock=now;q.advanced=q.level>=25?['triune','united']:q.level>=12?['united']:[];s.npcSealers[key]=q;return q;
}
function releaseBattleMember(id,approved=false){
 if(!battle?.rt)return;const u=party().find(u=>u.id===id),ctx=realTimeContext(),result=RT.deploySpirimon(battle.rt,ctx,'a',u,{breakVow:approved});if(result.requiresVowBreak)return warnVow(()=>releaseBattleMember(id,true));if(!result.ok)return toast(result.reason);
 applyRealTimeContext(ctx);battle.participants=[...new Set([...battle.participants,u.id])];battle.controlledAlly=id;battle.log.push(...result.log,'Release cost: '+result.cost+' Spiritual Energy.');battleMode='main';closeModal();save();render();
}
function withdrawBattleMember(id,approved=false){
 if(!battle?.rt)return;const ctx=realTimeContext(),u=ctx.active.a.find(u=>u.id===id);if(!u)return;const ready=RT.actionAvailability(battle.rt,u,spOf(u),{type:'switch'});if(!ready.ok||u.conditions?.trap)return toast(ready.reason||'Binding prevents recall.');
 if(SE.vowViolation(s.sealer,'withdraw')&&!approved)return warnVow(()=>withdrawBattleMember(id,true));if(approved)SE.breakVow(s.sealer,true);
 RT.unitClock(battle.rt,u).pending=null;ctx.active.a=ctx.active.a.filter(v=>v!==u);applyRealTimeContext(ctx);battleMode=ctx.active.a.length?'main':'deploy';save();render();
}
function deploymentHTML(){return battleView.deploymentHTML(...arguments);}
function battleSupportHTML(){return battleView.battleSupportHTML(...arguments);}
function cooperativeBattleHTML(){return battleView.cooperativeBattleHTML(...arguments);}
function runEnemySealer(ctx){return battleSession.runEnemySealer(...arguments);}
function finishRealTimeEncounter(){
 if(!battle?.rt)return;const evGains=E.awardBattleEVs(battle,s.spirits,spOf);for(const gain of evGains)battle.log.push(spOf(s.spirits.find(u=>u.id===gain.id)).forms[0]+' earned '+Object.entries(gain.gained).map(([k,v])=>'+'+v+' '+E.STAT_SHORT[k]+' EV').join(', ')+'.');const ctx=realTimeContext(),oldA=battle.multi.allies.join('|'),oldB=battle.multi.enemies.map(u=>u.id).join('|');
 for(const side of ['a','b']){for(const u of ctx.active[side])if(u.hp<=0){RT.unitClock(battle.rt,u).pending=null;}ctx.active[side]=ctx.active[side].filter(u=>u.hp>0);}
 applyRealTimeContext(ctx);
 if(!ctx.teams.b.some(u=>u.hp>0)){
  const until=Math.max(0,...(battle.damageNumbers||[]).map(n=>n.at+DAMAGE_NUMBER_MS));
  if(until>battle.rt.elapsedMs){battle.damageEnding=until;battle.damageVisualMs=battle.rt.elapsedMs;battle.rt.paused=true;return;}
  if(!ctx.teams.a.some(u=>u.hp>0))return drawnBattle();return winBattle();
 }
 if(!ctx.teams.a.some(u=>u.hp>0))return loseBattle();
 if(!ctx.active.a.length){battleMode='deploy';if((battle.rt.undefendeda||0)>6000)return loseBattle();}
 if(!ctx.active.b.length&&battle.enemySealer&&(battle.rt.undefendedb||0)>6000)return winBattle();
 for(const side of ['a','b'])for(const u of ctx.active[side])if(u.switchRequested){if(u.conditions?.trap&&!u.forcedDisplacement){u.switchRequested=false;continue;}u.switchRequested=false;RT.unitClock(battle.rt,u).pending=null;ctx.active[side]=ctx.active[side].filter(v=>v!==u);}
 applyRealTimeContext(ctx);
 if(oldA!==battle.multi.allies.join('|')||oldB!==battle.multi.enemies.map(u=>u.id).join('|')){save();render();}
}
function refreshSpiritualBattleUI(){
 if(!battle?.rt)return;const ctx=realTimeContext();for(const box of document.querySelectorAll('[data-spiritual-hud]')){const u=[...ctx.teams.a,...ctx.teams.b].find(u=>u.id===box.dataset.spiritualHud);if(u){const side=ctx.teams.a.includes(u)?'ally':'enemy';box.innerHTML=compactBattleHUD(u,side);box.setAttribute('aria-label','Select '+side+' '+spOf(u).forms[u.appearance]);}}refreshExplorationEnergy();for(const box of document.querySelectorAll('[data-sealer-meter="b"]')){const q=battle.enemySealer,n=box.querySelector('[data-energy-number]'),fill=box.querySelector('[data-energy-fill]');if(q&&n)n.textContent=Math.floor(q.energy)+' / '+q.maxEnergy;if(q&&fill)fill.style.width=q.energy/q.maxEnergy*100+'%';}
 for(const button of document.querySelectorAll('[data-support-button]')){const result=RT.supportAvailability(battle.rt,ctx,'a',button.dataset.supportButton,button.dataset.supportRecipient);button.disabled=!result.ok&&!result.requiresVowBreak;const text=button.querySelector('[data-support-state]');if(text)text.textContent=result.ok?'READY':result.reason+(result.remainingMs?' '+seconds(result.remainingMs):'');}
 for(const text of document.querySelectorAll('[data-ally-gcd]')){const u=party().find(u=>u.id===text.dataset.allyGcd),clock=u&&RT.unitClock(battle.rt,u);if(clock)text.textContent=clock.pending?'CAST '+seconds(clock.pending.resolveAt-battle.rt.elapsedMs):clock.gcdReadyAt>battle.rt.elapsedMs?'GCD '+seconds(clock.gcdReadyAt-battle.rt.elapsedMs):'READY';}
 const emergency=document.querySelector('[data-emergency]');if(emergency)emergency.textContent=ctx.active.a.length?'':'No manifested ally! Restore, release, revive, or escape · '+seconds(6000-(battle.rt.undefendeda||0));
}


function compactBattleHUD(u,side){return battleView.compactBattleHUD(...arguments);}

function passiveMenu(id){
 const u=s.spirits.find(u=>u.id===id);if(!u||battle)return;
 const sp=spOf(u);CP.ensureIndividualPassives(sp,u);
 const sections=Object.keys(u.passives).map(classification=>'<section class="modal-section"><h3>'+esc(classification)+'</h3>'+CP.passivePool(classification).map(p=>'<article class="support-card"><b>'+esc(p.name)+'</b><p>'+esc(p.description)+'</p>'+(u.passives[classification]===p.id?'<strong>Prepared</strong>':u.unlockedPassives.includes(p.id)?action('passive-equip','Prepare',u.id+'|'+classification+'|'+p.id):action('passive-study','Study · 25 Coin',u.id+'|'+classification+'|'+p.id))+'</article>').join('')+'</section>').join('');
 showModal('Innate passive training · '+sp.forms[u.appearance],'<p>Each innate Type and Domain has sixteen disciplines. Study and prepare them at a safe place. Choices belong to this Spirimon and persist through saving and transformation.</p>'+sections+action('detail','Return to Spirimon',id));
}
function studyPassive(value){
 const [id,classification,passiveId]=value.split('|'),u=s.spirits.find(u=>u.id===id);if(!u||battle||!safe())return toast('Study passives at a safe place.');
 if(s.inventory.coins<25)return toast('Studying a passive costs 25 Coin.');
 if(u.unlockedPassives?.includes(passiveId))return passiveMenu(id);
 if(!CP.unlockPassive(spOf(u),u,classification,passiveId))return toast('This classification cannot be trained.');
 s.inventory.coins-=25;save();passiveMenu(id);
}
function equipPassive(value){
 const [id,classification,passiveId]=value.split('|'),u=s.spirits.find(u=>u.id===id);if(!u||battle||!safe())return toast('Prepare passives at a safe place.');
 const sp=spOf(u),max=E.stats(u,sp).hp,hp=u.hp;
 if(!CP.retrainPassive(sp,classification,passiveId,u.unlockedPassives,u))return toast('Study this passive first.');
 u.hp=hp<=0?0:Math.max(1,Math.round(hp/max*E.stats(u,sp).hp));save();passiveMenu(id);
}
function guildTrialsMenu(){
 const a=adventureState(),ready=party().some(u=>u.hp>0);showModal('Guild trials','<p>Entry requires the listed Guild rank and at least one conscious, attuned Spirimon. The active limit is a maximum, not a minimum party size. Opponents scale up to your team’s average level.</p><p>Complete all three trials, earn eight Crests, and reach Guild rank 4 to qualify for the championship. Your current Guild rank: '+s.rank+'.</p>'+A.GUILD_TRIALS.map(t=>'<article class="support-card"><b>'+esc(t.name)+'</b><p>Requires Guild rank '+t.rank+' · Recommended level '+t.level+'+ · Opponent level '+Math.max(t.level,Math.ceil(competitionPartyLevel()))+' · Team of '+Math.max(2,t.maxActive)+' · Up to '+t.maxActive+' manifested per side</p>'+(a.guildTrials.includes(t.id)?'<strong>Completed</strong>':s.rank<t.rank?'<p>Locked: reach Guild rank '+t.rank+'.</p>':!ready?'<p>Attune a conscious Spirimon before entering.</p>':action('guild-trial','Enter trial',t.id))+'</article>').join('')+action('adventure-menu','Return'));
}
function competitionPartyLevel(){return party().reduce((n,u)=>n+u.level,0)/Math.max(1,party().length);}
function prepareCompetitionBattle(kind,id,profile){
 const r=E.rng(E.hash(s.seed,kind,id,s.wins)),pool=profile.types?Object.values(s.species).filter(sp=>!sp.legendary&&hasFinishedArtwork(sp)&&profile.types.some(t=>sp.base===t||sp.alter===t)):[],team=Array.from({length:profile.teamSize||3},()=>{const sp=pool.length?pool[Math.floor(r()*pool.length)]:speciesFor(currentRegion(),r),u=E.heal(E.makeIndividual(sp,profile.level,profile.philosophy==='Transformation'?0:profile.level>=36?2:profile.level>=16?1:0,r),sp);if(profile.philosophy)u.battlePhilosophy=profile.philosophy;if(profile.modifier==='Swift opponents')u.specialty='Sprinter';if(profile.modifier==='Defensive opponents')u.specialty='Guardian';if(profile.modifier==='Transforming opponents')u.form=u.appearance=2;return u;});
 startBattle(team[0],null,true,{sealerId:kind+':'+id});if(!battle)return;
 battle.adventure={kind,id};battle.dialogueIdentity={id:kind+':'+id,name:profile.opponent||profile.name||'Opposing Sealer',philosophy:profile.philosophy};battle.philosophy=profile.philosophy;battle.rules=profile.rules||{maxActive:profile.maxActive||3};configureEnemyRoster(team);battle.message=profile.opponent?profile.opponent+(profile.name?' · '+profile.name:''):profile.modifier||'Competition match';
 if(kind==='facility'&&id==='draft'){
  battle.allowedAllies=(adventureState().facilityDraft||[]).filter(id=>s.party.includes(id));
  const ctx=realTimeContext();ctx.active.a=ctx.active.a.filter(u=>battle.allowedAllies.includes(u.id));
  if(!ctx.active.a.length){const candidate=ctx.teams.a.find(u=>RT.deploymentAvailability(battle.rt,ctx,'a',u).ok);if(candidate)RT.deploySpirimon(battle.rt,ctx,'a',candidate);}
  applyRealTimeContext(ctx);
 }
 const ctx=realTimeContext();ctx.active.a=ctx.active.a.slice(0,battle.rules.maxActive);ctx.active.b=ctx.active.b.slice(0,battle.rules.maxActive);applyRealTimeContext(ctx);
 battle.boss=kind==='faction'?{phase:0,shield:1}:kind==='championship'&&profile.stage===3?{phase:0,shield:3}:null;save();render();
}
function startGuildTrial(id){const t=A.GUILD_TRIALS.find(t=>t.id===id);if(!t||s.rank<t.rank||adventureState().guildTrials.includes(id))return;if(!party().some(u=>u.hp>0))return toast('Attune a conscious Spirimon before entering a Guild trial.');prepareCompetitionBattle('guild-trial',id,{...t,level:Math.max(t.level,Math.ceil(competitionPartyLevel())),teamSize:Math.max(2,t.maxActive)});}
function championshipMenu(){
 const a=adventureState(),check=A.championshipEligibility(a.crests,s.rank,a.guildTrials,a.champion);
 if(!check.ok)return showModal('Championship qualification','<p>Entry: all eight Clan Crests ('+a.crests.length+'/8), Guild rank 4 (current rank '+s.rank+'), and all three Guild trials ('+a.guildTrials.length+'/3).</p><p>Next requirement: '+esc(check.reason)+'</p>'+action('guild-trials','Guild trials')+action('adventure-menu','Return'));
 const start=A.beginChampionship(a,{rank:s.rank,seed:s.seed}),match=start.ok&&A.championshipMatch(a,competitionPartyLevel(),currentRegion().minLevel||1);if(!match)return;
 save();showModal((a.championship.defense?'Title defense · ':'Grand Championship · ')+match.name,'<p>Match '+(match.match+1)+' / '+match.matches+' · '+match.maxActive+' active Spirimon</p><p>Opponent: '+esc(match.opponent)+' · Level '+match.level+' · Team of '+match.teamSize+'</p><p>Defeat or leaving a match eliminates this attempt. Victory advances through qualifiers, league, playoffs and the final.</p>'+action('championship-fight','Enter match','','btn primary')+action('adventure-menu','Prepare first'));
}
function startChampionshipMatch(){if(!party().some(u=>u.hp>0))return toast('Attune a conscious Spirimon before entering a championship match.');const a=adventureState(),match=A.championshipMatch(a,competitionPartyLevel(),currentRegion().minLevel||1);if(!match)return; a.championship.lastLevel=match.level;prepareCompetitionBattle('championship',match.id,match);}
function recordCompetitionDefeat(){
 if(!battle?.adventure||battle.competitionRecorded)return;const {kind,id}=battle.adventure,a=adventureState();
 if(kind==='championship')A.recordChampionshipResult(a,false);if(kind==='facility')A.recordFacilityResult(a,id,false);battle.competitionRecorded=true;
}
function startFacilityMatch(id){
 const a=adventureState(),facility=A.FACILITY_TYPES.find(f=>f.id===id);if(!facility)return;if(!party().some(u=>u.hp>0))return toast('Attune a conscious Spirimon before entering a facility.');
 if(id==='draft'&&(a.facilityDraft||[]).filter(id=>s.party.includes(id)).length!==Math.min(3,s.party.length))return draftPreparation();
 A.beginFacilityRun(a,id,s.seed,Math.floor(Date.now()/(7*24*60*60*1000)));
 const run=a.facilityRuns[id],profile=A.facilityMatch(a,id,competitionPartyLevel());if(!profile)return;
 if(run.round&&run.vitality){for(const u of party()){const old=run.vitality[u.id];if(old)for(const key of ['hp','pp','willpower'])u[key]=Math.min(u[key]||0,old[key]||0);}s.sealer.energy=Math.min(s.sealer.energy,run.energy??s.sealer.energy);}
 prepareCompetitionBattle('facility',id,profile);
}
function draftPreparation(){
 const a=adventureState();a.facilityDraft=(a.facilityDraft||[]).filter(id=>s.party.includes(id));
 showModal('Draft preparation','<p>Select '+Math.min(3,s.party.length)+' Spirimon for this circuit. Your other companions remain in their seals.</p>'+s.party.map(id=>{const u=s.spirits.find(u=>u.id===id);return action('facility-draft',(a.facilityDraft.includes(id)?'✓ ':'')+esc(spOf(u).forms[u.appearance]),id);}).join('')+action('facility-battle','Begin Draft','draft')+action('facility-menu','Return'));
}
function toggleDraftMember(id){const a=adventureState();if(!s.party.includes(id))return;a.facilityDraft??=[];if(a.facilityDraft.includes(id))a.facilityDraft=a.facilityDraft.filter(v=>v!==id);else if(a.facilityDraft.length<3)a.facilityDraft.push(id);save();draftPreparation();}
function templeRematches(){const a=adventureState();showModal('Clan Master rematches','<p>Rematch a defeated Master. Crests are awarded once; opponents scale with your current team.</p>'+A.CLANS.filter(c=>a.crests.includes(c.id)).map(c=>action('temple-rematch',esc(c.name)+' · '+esc(c.domain),c.id)).join('')+action('adventure-menu','Return'));}
function startTempleRematch(id){const a=adventureState(),clan=A.CLANS.find(c=>c.id===id);if(!clan||!a.crests.includes(id))return;prepareCompetitionBattle('clan-rematch',id,{name:clan.name,level:Math.max(clan.level,Math.ceil(competitionPartyLevel())),teamSize:Math.min(6,3+Math.floor(clan.index/3)),maxActive:3,philosophy:a.templeRecords?.[id]?.philosophy||A.templeAt(s.seed,clan.index,0).philosophy});}

function dungeonState(room=s.cave){if(room.temple)return TP.trialState(s,room);if(room.faction)return FC.floorState(s,room.faction,room.level);s.dungeonState??={};return s.dungeonState[room.id+'|'+room.level]??={runeStep:0,solved:false,lever:false,treasure:false,hazard:false};}
function currentDungeonFeatures(room=s.cave){const layout=dungeonLayout(room),features=layout.features.map(f=>guardPosition(s,room,f));if(dungeonState(room).secretRevealed&&layout.secret)features.push({...layout.secret,id:'secret',kind:'secret',name:'Hidden chamber'});return features;}
function dungeonClue(room=s.cave){return currentDungeonFeatures(room).filter(f=>f.kind==='rune').sort((a,b)=>a.order-b.order).map(f=>f.name+' ('+['amber triangle','blue crescent','violet diamond'][f.order]+')').join(' → ');}
function dungeonTileEvent(){
 if(s.cave?.temple){const u=lead(),message=TP.trialStep(s,s.cave,u,u?E.stats(u,spOf(u)).hp:0);if(message)toast(message);return;}
 if(s.cave?.faction){const message=FC.step(s);if(message)toast(message);return;}const room=s.cave,state=dungeonState(),feature=currentDungeonFeatures().find(f=>f.x===room.x&&f.y===room.y);if(!feature)return;
 if(feature.kind==='rune'&&room.temple&&room.level===2&&!state.solved){const correct=EP.visitDungeonRune(state,feature);toast(correct?(state.solved?'The rune sequence opens the stairway.':'The rune answers · '+state.runeStep+'/3'):'The sequence fades. Tablet: '+dungeonClue());}
 if(feature.kind==='hazard'&&!state.hazard&&(state.lastHazardStep||-10)<s.steps-3){state.lastHazardStep=s.steps;const u=lead();if(u){u.hp=Math.max(1,u.hp-Math.max(1,Math.floor(E.stats(u,spOf(u)).hp/20)));toast('The unstable floor injures your companion. Inspect it to find a safe route.');}}
}
function dungeonInteract(){
 if(s.cave?.temple)return templeDungeonInteract();
 if(s.cave?.faction)return factionDungeonInteract();const room=s.cave,state=dungeonState(),feature=currentDungeonFeatures().filter(f=>Math.abs(f.x-room.x)+Math.abs(f.y-room.y)<=1).sort((a,b)=>Math.abs(a.x-room.x)+Math.abs(a.y-room.y)-Math.abs(b.x-room.x)-Math.abs(b.y-room.y))[0];
 if(!feature)return toast(room.temple&&room.level<3?'Study the tablet, inspect mechanisms, or clear obstacles.':'Search for stairs, counterweights, hidden reliquaries and inscriptions.');
 if(feature.kind==='lever'){
  state.lever=true;if(room.temple&&room.level<=1)state.solved=true;
  const map=dungeonMap(room),object=caveObjects(room,map).sort((a,b)=>Math.abs(a.x-feature.x)+Math.abs(a.y-feature.y)-Math.abs(b.x-feature.x)-Math.abs(b.y-feature.y))[0];
  if(object){const key=room.id+'|'+room.level;s.caveChanges??={};s.caveChanges[key]??={};s.caveChanges[key][object.id]=null;}
  animateField('push',room.x,room.y);toast('The counterweight shifts a barrier and unlocks the reliquary.');
 }else if(feature.kind==='treasure'){
  if(state.treasure)return toast('The reliquary is empty.');
  if(!state.lever)return toast('The reliquary is locked. Find the counterweight.');
  state.treasure=true;s.inventory.coins+=15+room.level*5;awardEquipment('dungeon-'+room.id+'-'+room.level,'Dungeon reliquary',E.encounterLevel(currentRegion())+room.level*3,room.temple?'Rare':null);toast('You recover Coin and equipment.');
 }else if(feature.kind==='secret'){if(state.secretLoot)return toast('You have explored this hidden chamber.');state.secretLoot=true;s.inventory.ore=(s.inventory.ore||0)+2;s.inventory.incense=(s.inventory.incense||0)+1;toast('The hidden chamber contains ritual supplies.');}else if(feature.kind==='hazard'){state.hazard=true;animateField('cleave',room.x,room.y);toast('You mark and stabilize a safe crossing.');}
 else{state.secretRevealed=true;toast('A hidden passage opens. Tablet: '+dungeonClue()+'. '+(room.level===0?'Clear a barrier by force or counterweight.':room.level===1?'Inspect the ancient counterweight.':'Walk across the three sigils in order.'));}
 save();render();
}

function legendarySpecies(id){
 const key='legendary-'+id,point=id.match(/legend-(-?\d+),(-?\d+)/),presence=point&&A.legendAt(s.seed,Number(point[1]),Number(point[2]),true,'rain'),profile=legendProfile(presence?.title),existing=s.species[key];
 const sp=existing||E.makeSpecies(s.seed+'|'+id,profile.base,profile.alter,profile.domains);sp.id=key;
 if(sp.artRevision!==1||sp.atlas!==profile.front||sp.name!==profile.name){applyLegendArtwork(sp,profile);E.migrateSpecies(sp);syncCapabilities(sp);}
 return register(sp);
}


let sideActivity=null;
function activityBonus(){const u=lead();if(!u)return 0;const sp=spOf(u),domains=E.activeDomains(sp,u),anatomy=sp.anatomy||{};return Math.min(.2,(domains.some(d=>['Psionic','Fate'].includes(d))?.05:0)+(anatomy.manipulators>=2?.05:0)+(Q.heldEquipment(u)?.category==='Tools and utility gear'?.05:0)+(u.specialty||u.form>0?.05:0));}
function beginSideActivity(kind){
 if(battle)return;if(kind==='festival'&&(!currentRegion().town||!isNight()))return toast('The Lantern Festival opens in settlements at night.');
 const a=adventureState();sideActivity={kind,start:performance.now()+3000,challenge:A.observationChallenge(s.seed,a.activityRecords?.observation?.attempts||0)};
 if(kind==='observation'){const c=sideActivity.challenge;showModal('Sigil observation','<p id="activity-countdown" role="status">Starting in 3…</p><p>A wrong answer costs 10% of maximum Spiritual Energy. Complete the repeating pattern: <strong>'+c.pattern.map(esc).join(' · ')+' · ?</strong></p><p>Your companion contributes '+Math.round(activityBonus()*100)+'% to earned rewards.</p>'+c.choices.map(value=>action('activity-answer',esc(value),value)).join('')+action('arcade-menu','Return'));}
 else showModal(kind==='festival'?'Lantern Festival':'Rhythm practice','<p id="activity-countdown" role="status">Starting in 3…</p><p>Tap when the light reaches the center. No Coin entry fee. A failed attempt costs 10% of maximum Spiritual Energy.</p><progress id="activity-meter" max="1" value="0" style="width:100%;height:24px"></progress><p>Target: center · Companion reward bonus '+Math.round(activityBonus()*100)+'%</p>'+action('activity-tap','Tap the lantern','','btn primary')+action('arcade-menu','Return'));
}
function finishSideActivity(answer=null){
 if(!sideActivity||performance.now()<sideActivity.start)return;const activity=sideActivity;sideActivity=null;
 const score=activity.kind==='observation'?(answer===activity.challenge.answer?1:0):A.rhythmScore(performance.now()-activity.start),result=A.recordSideActivity(adventureState(),activity.kind,score,activityBonus());
 const penalty=score<.6?applyTrialEnergyPenalty():null;s.inventory.coins+=result.reward;save();arcadeMenu();toast((penalty?'Lost '+penalty.amount+' Spiritual Energy (10% of maximum) · ':'')+Math.round(score*100)+'% · '+(result.reward?'Earned '+result.reward+' Coin':'Keep practicing')+(result.milestone?' · Activity milestone!':''));
}
function regionalJobMetric(kind){return kind==='travel'?s.steps:kind==='survey'?Object.values(s.regions).filter(r=>r.visited).length:Object.values(s.caveChanges||{}).reduce((n,f)=>n+Object.values(f).filter(v=>v===null).length,0);}
function regionalJobMenu(){
 const a=adventureState(),reg=currentRegion(),phase=SE.calendarPhase(s.playTime).key,key=reg.key+'|'+phase,kind=['travel','survey','maintenance'][E.hash(s.seed,key)%3];a.regionalJobClaims??={};
 const job=a.regionalJob||{id:key,kind,target:kind==='travel'?24:kind==='survey'?1:2,baseline:regionalJobMetric(kind),reward:25+s.rank*5};const progress=Math.min(job.target,Math.max(0,regionalJobMetric(job.kind)-job.baseline));
 showModal('Regional jobs','<p>'+({travel:'Map the local trails by traveling twenty-four tiles.',survey:'Survey one newly discovered region.',maintenance:'Clear two dungeon barriers.'}[job.kind])+'</p><p>Progress '+progress+' / '+job.target+' · Reward '+job.reward+' Coin</p>'+(a.regionalJob?(progress>=job.target?action('regional-job-claim','Report completed work'):action('close','Continue exploring')):a.regionalJobClaims[key]?'<p>This posting is complete for the current day/night period.</p>':action('regional-job-accept','Accept posting',key))+(a.regionalJob?action('regional-job-cancel','Abandon posting'):'')+action('arcade-menu','Return'));a.regionalJobOffer=job;
}

function selectRealTimeTarget(value){
 if(!battle?.rt)return;const [side,index]=value.split('|'),n=Number(index),units=side==='enemy'?battle.multi.enemies:side==='ally'?battle.multi.allies.map(id=>s.spirits.find(u=>u.id===id)):[];
 if(!Number.isInteger(n)||!units[n]||units[n].hp<=0)return;
 if(side==='enemy')battle.enemyTargetSelection=n;else{battle.allyTargetSelection=n;battle.controlledAlly=units[n].id;}
 save();render();
}

let vowContinuation=null,energyGesture=null,energyClickUntil=0;
function warnVow(next){
 const v=SE.activeVow(s.sealer);if(!v)return next();vowContinuation=next;
 showModal('Break '+v.name+'?', '<p>'+esc(v.rule)+'</p><p>This action removes the vow’s benefit '+(battle?'for the rest of this battle.':'until the next battle ends.')+'</p><div class="btn-row">'+action('vow-confirm','Break vow and continue','','btn primary')+action('close','Keep vow')+'</div>');
}
function spiritualArtsMenu(){
 const q=SE.ensureSealer(s),p=SE.perceptionProfile(q),c=SE.concealmentProfile(q),v=SE.activeVow(q);
 showModal('Spiritual Arts',spiritualEnergyHTML(q)+'<p>'+q.unspentPoints+' points available · 3 per level. Distinct trials and milestones grant permanent training gains.</p><div class="spiritual-attributes">'+SE.ATTRIBUTES.map(key=>'<article><b>'+key[0].toUpperCase()+key.slice(1)+' '+SE.attribute(q,key)+'</b><small>'+q.attributes[key]+' allocated + '+q.attributeTraining[key]+' trained</small>'+(!battle&&q.unspentPoints?action('attribute-add','+1',key):'')+'</article>').join('')+'</div><p>Maximum '+q.maxEnergy+' SE · Control saves '+Math.round(SE.controlReduction(q)*100)+'% · Empowerment limit +'+SE.outputLimit(q)+' base SE</p><p>Costs combine with bonds and vows, with a 40% minimum cost. Empowerment has diminishing returns.</p>'+(!battle&&safe()?action('attribute-retrain','Retrain · '+SE.retrainingCost(q)+' Coin'):'<p>Visit a safe place to retrain allocated points or change vows.</p>')+'<h3>Spiritual senses</h3><p>Toggle off at any time. Both can operate together. Passive recovery continues while exploring. Senses stop on battle entry or depletion.</p>'+['perception','concealment'].map(kind=>{const profile=kind==='perception'?p:c,active=q.senses?.[kind];return '<article class="support-card"><b>'+kind[0].toUpperCase()+kind.slice(1)+' · '+(active?'Active':'Off')+'</b><p>'+profile.drain.toFixed(2)+' SE / min · '+(kind==='perception'?p.range+' tile range; exact spiritual locations, not puzzle solutions':Math.round(c.strength*100)+'% encounter and detection reduction; powerful enemies may resist')+'</p>'+(!battle?action('sense-toggle',active?'Turn off':'Activate',kind):'Unavailable in battle')+(!battle&&safe()?action('sense-train','Advanced training',kind):'')+'</article>';}).join('')+'<h3>Vow · '+esc(v?.name||(q.vowBroken?'Broken until battle ends':'None'))+'</h3>'+SE.availableVows(q).map(vow=>'<article class="support-card"><b>'+esc(vow.name)+'</b><p>'+esc(vow.rule)+' '+esc(vow.benefit)+'</p>'+(q.vow===vow.id?'<b>Selected'+(q.vowBroken?' · benefit suspended':'')+'</b>':!battle&&safe()?action('vow-select','Choose vow',vow.id):'')+'</article>').join('')+(!battle&&safe()?action('vow-select','Remove vow',''):'')+'<p>Further vows unlock through Sealer levels or distinct training milestones.</p>',{wide:true});
}
function toggleSpiritualSense(kind,approved=false){
 if(battle)return;const q=SE.ensureSealer(s);if(!q.senses?.[kind]&&SE.vowViolation(q,kind)&&!approved)return warnVow(()=>toggleSpiritualSense(kind,true));
 if(approved)SE.breakVow(q,false);const r=SE.toggleSense(q,kind);if(!r.ok)return toast(r.reason);save();spiritualArtsMenu();
}
function trainSpiritualSense(kind){
 if(battle||!safe()||!['perception','concealment'].includes(kind))return;const q=SE.ensureSealer(s),key=kind+'Training',next=q[key]+1,cost=50+25*next;
 if(q.level<next*5&&Object.keys(q.trainingAwards).length<next*2)return toast('Next training requires Sealer level '+next*5+' or '+next*2+' distinct spiritual milestones.');
 if(s.inventory.coins<cost)return toast('Training costs '+cost+' Coin.');s.inventory.coins-=cost;q[key]=next;SE.awardAttribute(q,'sense:'+kind+':'+next,{attribute:'control'});save();spiritualArtsMenu();toast('Spiritual '+kind+' improved.');
}
function useSupportAction(value,extra=0,approved=false){
 if(!battle?.rt){const [id,recipient]=value.split('|'),result=RT.useFieldSupport(s,id,recipient,{extra,breakVow:approved});if(result.requiresVowBreak)return warnVow(()=>useSupportAction(value,extra,true));if(!result.ok)return toast(result.reason);save();render();energyRestorationMenu(recipient);return toast(result.log.join(' '));}
 const [id,recipient]=value.split('|'),ctx=realTimeContext(),result=RT.usePlayerSupport(battle.rt,ctx,'a',id,recipient,{extra,breakVow:approved});
 if(result.requiresVowBreak)return warnVow(()=>useSupportAction(value,extra,true));if(!result.ok)return toast(result.reason+(result.remainingMs?' '+seconds(result.remainingMs):''));battle.log.push(...result.log);applyRealTimeContext(ctx);save();render();
}
function useCooperativeAction(id,approved=false){
 if(!battle?.rt)return;const ctx=realTimeContext(),plan=CO.cooperativePlans(ctx.active.a,spOf,s.sealer).find(p=>p.id===id);if(!plan)return;
 const result=CO.commitCooperative(plan,battle.rt,ctx,'a',RT.actionAvailability,RT.scheduleAction,{breakVow:approved});if(result.requiresVowBreak)return warnVow(()=>useCooperativeAction(id,true));if(!result.ok)return toast(result.reason);battle.log.push(...result.log);battle.participants=[...new Set([...battle.participants,...plan.participants.map(p=>p.id)])];applyRealTimeContext(ctx);closeModal();save();render();
}
function energyActionQuote(button,extra){
 const q=s.sealer;if(button.dataset.energyGesture==='support'){const [id,recipient]=button.dataset.value.split('|'),u=s.spirits.find(u=>u.id===recipient),t=q.known[id];if(!u||!t)return null;const p=SE.supportQuote(SE.vowViolation(q,t.effects.some(e=>e.kind==='recall')?'recall':'support',{extra,offensive:SE.supportQuote(q,t,u,extra).offensive})?{...q,vowBroken:'battle'}:q,t,u,extra);return {...p,text:p.cost+' SE · '+(p.castMs/1000).toFixed(2)+'s cast · '+(p.cooldownMs/1000).toFixed(1)+'s CD · '+supportEffectPreview(q,p,u)};}
 const t=CO.FIELD_RITUALS.find(t=>t.id===button.dataset.value);if(!t)return null;const p=SE.ritualQuote(q,t,extra),unit=CO.fieldRitualTeam(t,party(),spOf).sort((a,b)=>SE.manifestationCost(q,a,spOf(a))-SE.manifestationCost(q,b,spOf(b)))[0],release=unit?SE.manifestationCost(q,unit,spOf(unit)):0;
 return {...p,text:(p.cost+release)+' SE total · instant · no cooldown · '+(t.id==='stabilize'?Math.round(30*p.multiplier)+' protected steps':t.id==='purify'&&p.extra?'Cleanse and heal '+Math.ceil(10*p.multiplier)+'% HP':t.id==='unseal'?'Unseal barrier; empowerment extends reach to '+(2+Math.floor(p.bonus*10))+' tiles':'Cleanse physical afflictions')};
}
function clearEnergyGesture(){const g=energyGesture;energyGesture=null;if(g){delete g.button.dataset.gesturePreview;g.button.removeAttribute('aria-description');}}
document.addEventListener('pointerdown',ev=>{
 const button=ev.target.closest?.('[data-energy-gesture]');if(!button||button.disabled||ev.isPrimary===false||ev.button>0)return;
 energyGesture={button,x:ev.clientX,y:ev.clientY,pointerId:ev.pointerId,extra:0,battle};try{button.setPointerCapture?.(ev.pointerId);}catch{clearEnergyGesture();}
});
document.addEventListener('pointermove',ev=>{
 const g=energyGesture;if(!g||g.pointerId!==ev.pointerId)return;const dx=ev.clientX-g.x,dy=ev.clientY-g.y;g.cancelled=dy< -60;g.extra=Math.min(SE.outputLimit(s.sealer),Math.max(0,Math.floor((dx-16)/5)));
 const p=energyActionQuote(g.button,g.extra);if(p){g.button.dataset.gesturePreview=g.cancelled?'Cancel · no Energy spent':p.text;g.button.setAttribute('aria-description',g.button.dataset.gesturePreview);}
});
document.addEventListener('pointerup',ev=>{
 const g=energyGesture;if(!g||g.pointerId!==ev.pointerId)return;clearEnergyGesture();energyClickUntil=performance.now()+500;if(g.cancelled||g.battle!==battle)return;
 if(g.button.dataset.energyGesture==='support')useSupportAction(g.button.dataset.value,g.extra);else performFieldRitual(g.button.dataset.value,g.extra);
});
document.addEventListener('click',ev=>{if(ev.target.closest?.('[data-energy-gesture]')&&performance.now()<energyClickUntil){ev.stopImmediatePropagation();ev.preventDefault();}},true);
document.addEventListener('keydown',ev=>{const b=ev.target.closest?.('[data-energy-gesture]');if(!b)return;if(['ArrowRight','ArrowLeft','Home'].includes(ev.key)){ev.preventDefault();b.dataset.energyExtra=ev.key==='Home'?0:Math.max(0,Math.min(SE.outputLimit(s.sealer),(Number(b.dataset.energyExtra)||0)+(ev.key==='ArrowRight'?1:-1)));const p=energyActionQuote(b,Number(b.dataset.energyExtra));if(p)b.dataset.gesturePreview=p.text;}});
document.addEventListener('pointercancel',clearEnergyGesture);document.addEventListener('lostpointercapture',ev=>{if(energyGesture?.pointerId===ev.pointerId)clearEnergyGesture();});document.addEventListener('keydown',ev=>{if(ev.key==='Escape')clearEnergyGesture();});window.addEventListener('blur',clearEnergyGesture);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearEnergyGesture();});
function legendSite(cx,cy){return regionalLegendSite(s.seed,cx,cy);}
function spiritualDiscoveries(){
 const q=s.sealer;if(!q.senses?.perception||q.energy<=0)return [];const radius=SE.perceptionProfile(q).range,pos=s.cave||s.interior||s.player,found=[];
 const add=(x,y,label,kind='trace')=>{if(Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x-pos.x,y-pos.y)<=radius)found.push({x,y,label,kind});};
 if(s.cave){const layout=dungeonLayout(s.cave);for(const f of layout.features)add(f.x,f.y,f.kind==='secret'?'Hidden chamber':f.kind==='tablet'?'Ritual inscription':f.name||f.kind);if(layout.secret)add(layout.secret.x,layout.secret.y,'Concealed passage');for(const o of caveObjects(s.cave,dungeonMap(s.cave)))add(o.x,o.y,'Spiritual barrier');return found;}
 if(s.interior){for(const n of W.roomNPCs(s.interior))add(n.x,n.y,n.role==='keeper'?'Sealer presence':'Spiritual presence');return found;}
 const a=E.coord(pos.x-radius,pos.y-radius),b=E.coord(pos.x+radius,pos.y+radius);
 for(let cy=a.cy;cy<=b.cy;cy++)for(let cx=a.cx;cx<=b.cx;cx++){
  for(const r of s.roamers[cx+','+cy]||[])if(roamerArtworkReady(r))add(r.x,r.y,spOf(r.ind).forms[r.ind.appearance]+' · Lv. '+r.ind.level,'spirit');
  for(const n of townNPCs(cx,cy))if(['rival','keeper','scholar','villain'].includes(n.role)){const walk=npcWander.get(n.id);add(walk?.x??n.x,walk?.y??n.y,n.name+' · Sealer presence','sealer');}
  for(const shrine of SW.shrinesForRegion(s.seed,cx,cy))add(shrine.x,shrine.y,shrine.name+' · Ritual trace');
  const legend=A.legendAt(s.seed,cx,cy,isNight(),mapWeather().kind);if(legend){const point=legendSite(cx,cy);add(point.x,point.y,legend.title+' · Regional disturbance','rare');}
 }
 for(const camp of s.factionCampaigns?FC.knownSites(s):[])if(!camp.complete)add(camp.x,camp.y,'Hostile faction compound','sealer');
 for(const drop of s.drops||[])add(drop.x,drop.y,'Hidden cache');if(challengerApproach)add(challengerApproach.x,challengerApproach.y,'Hostile Sealer','sealer');return found;
}
let spiritualDiscoveryCache={at:0,key:'',items:[]};
function drawSpiritualPerception(ctx,px,py){
 if(!s.sealer.senses?.perception)return;const now=performance.now(),key=[s.cave?.id,s.cave?.level,s.interior?.kind,s.cave?.x??s.interior?.x??s.player.x,s.cave?.y??s.interior?.y??s.player.y,SE.perceptionProfile(s.sealer).range].join('|');
 if(key!==spiritualDiscoveryCache.key||now-spiritualDiscoveryCache.at>400)spiritualDiscoveryCache={at:now,key,items:spiritualDiscoveries()};
 ctx.save();ctx.font='bold 9px monospace';ctx.textAlign='center';for(const f of spiritualDiscoveryCache.items){const x=px(f.x)+16,y=py(f.y)+16;ctx.strokeStyle=f.kind==='rare'?'#f5cb74':'#99f3ef';ctx.lineWidth=2;ctx.strokeRect(x-12,y-12,24,24);ctx.fillStyle='#102328dd';const w=ctx.measureText(f.label).width+8;ctx.fillRect(x-w/2,y-26,w,12);ctx.fillStyle='#d9fffa';ctx.fillText(f.label,x,y-17);}ctx.restore();
}
function useOmegaAction(approved=false){
 if(!battle?.rt)return;const actor=activeBattleAlly(),base=actor&&battleMoves(actor)[selectedMove];if(!actor||actor.omegaUsed||!base||base.id==='struggle'||E.moveCategory(base)==='Status')return;
 if(SE.vowViolation(s.sealer,'support',{offensive:true})&&!approved)return warnVow(()=>useOmegaAction(true));
 const cost=Math.ceil(SE.energyCost(s.sealer,14,{kind:'support',bond:1-Math.min(100,actor.bond||0)*.0015}));if(s.sealer.energy<cost)return toast('Omega empowerment requires '+cost+' Spiritual Energy.');
 const choice={type:'move',move:{...base,id:'omega-'+base.id,name:'Omega '+base.name,realTimeBasePower:undefined,power:Math.max(90,Math.round(base.power*2.2)),omega:true},cooldownKey:base.id,style,commit,targetIndex:battle.enemyTargetSelection||0},check=RT.actionAvailability(battle.rt,actor,spOf(actor),choice);if(!check.ok)return toast(check.reason);
 if(approved)SE.breakVow(s.sealer,true);SE.spendEnergy(s.sealer,cost);const result=submitRealTimeAction(choice);if(!result?.ok)s.sealer.energy=Math.min(s.sealer.maxEnergy,s.sealer.energy+cost);
}
function performLegendaryRitualStage(id,approved=false){
 if(battle||s.cave||s.interior)return;const p=E.coord(s.player.x,s.player.y),legend=A.legendAt(s.seed,p.cx,p.cy,isNight(),mapWeather().kind),site=legendSite(p.cx,p.cy);if(!legend?.available||id!=='ritual-'+legend.id||Math.abs(site.x-s.player.x)+Math.abs(site.y-s.player.y)>2)return toast('Return to the disturbance at the proper hour and weather.');const e=encounterState(),stage=e[id]||0;if(stage>=3||!party().some(u=>u.hp>0))return;
 const cost=Math.ceil(SE.energyCost(s.sealer,5+stage*3,{kind:'ritual'}));if(s.sealer.energy<cost)return toast('This ritual stage requires '+cost+' Spiritual Energy.');if(approved)SE.breakVow(s.sealer,false);if(!SE.spendEnergy(s.sealer,cost))return;e[id]=stage+1;SE.trainSealer(s,id+':'+stage,{ritual:true});if(e[id]===3){SE.learnSupport(s,id,'Legendary ritual discovery');if(!s.sealer.advanced.includes('united'))s.sealer.advanced.push('united');}save();render();legendaryRitual();
}
function supportEffectPreview(q,quote,u){
 const max=E.stats(u,spOf(u)),penalty=q.energy<=quote.cost?.15*(1-Math.min(100,u.bond||0)/200):0,efficiency=(1+Math.min(.1,(u.bond||0)/1000))*(1-penalty),t={...quote.technique,effects:quote.technique.effects.map(e=>({...e,amount:e.amount*efficiency}))};
 const text=t.effects.map(e=>e.kind==='heal'?'Restore '+Math.min(Math.max(0,max.hp-u.hp),Math.ceil(max.hp*e.amount))+' HP':e.kind==='willpower'?'Restore '+Math.min(Math.max(0,max.willpower-(u.willpower||0)),Math.max(1,Math.ceil(max.willpower*e.amount)))+' Willpower':e.kind==='revive'?'Revive at '+Math.max(1,Math.floor(max.hp*e.amount))+' HP':ST.supportDescription({...t,effects:[e],sacrifice:null,target:'single'}));
 return text.join('; ')+' · '+(t.durationMs/1000).toFixed(1)+'s duration'+(t.target==='team'?' · All manifested allies':'')+(t.sacrifice?' · Sacrifice '+Math.round(t.sacrifice.amount*100)+'% '+t.sacrifice.kind:'');
}

let sceneFadeBattle=false,sceneFadeUntil=0,battleDialogue=null,battleReturnScene=null;
function refreshTravelMusic(){if(!s)return;audio.setScene(encounterMusic({battle:!!battle,cave:!!s.cave,interior:!!s.interior,night:isNight(),tile:E.tile(s.seed,s.player.x,s.player.y),offering:O.offeringActive()}));}
function cloneScene(){const main=document.querySelector('#main');if(!main?.cloneNode)return null;const copy=main.cloneNode(true),bounds=main.getBoundingClientRect();Object.assign(copy.style,{left:bounds.left+'px',top:bounds.top+'px',right:'auto',bottom:'auto',width:bounds.width+'px',height:bounds.height+'px',boxSizing:'border-box'});const originals=main.querySelectorAll('canvas');copy.querySelectorAll('canvas').forEach((c,n)=>{try{c.getContext('2d').drawImage(originals[n],0,0);}catch{}});return copy;}
function sceneFadeSnapshot(){if(battle?.dialogueGate&&battle.trainer){sceneFadeBattle=true;return null;}if(sceneFadeBattle===!!battle)return null;sceneFadeBattle=!!battle;return cloneScene();}
function finishSceneFade(copy){if(!copy)return;copy.removeAttribute('id');copy.classList.add('scene-dissolve');copy.setAttribute('aria-hidden','true');document.body.appendChild(copy);sceneFadeUntil=performance.now()+650;const anim=copy.animate?.([{opacity:1},{opacity:0}],{duration:650,easing:'ease-in-out'});if(anim)anim.finished.catch(()=>{}).then(()=>copy.remove());else setTimeout(()=>copy.remove(),650);}
function requestStartupFullscreen(){const request=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.()?.catch?.(()=>{});};request();document.addEventListener('pointerdown',request,{once:true});document.addEventListener('keydown',request,{once:true});}
function queueBattleIntroduction(encounter,map){
 encounter.dialogueGate=true;
 queueMicrotask(()=>{if(battle!==encounter)return;
 const identity=BT.encounterIdentity(encounter,spOf);encounter.dialogueIdentity=identity;battleReturnScene=map;
 const opening=BT.battleOpening(encounter,spOf,party());encounter.openingLines=opening;
 if(!encounter.openingAnnounced){encounter.log.unshift(...opening);encounter.openingAnnounced=true;}
 encounter.message=opening[0];encounter.textFeed={source:[...encounter.log],queue:[],current:opening[0],until:encounter.rt?.elapsedMs+2000||2000};
 battleDialogue={encounter,identity,phase:encounter.trainer&&!encounter.introShown?'before':'start',map};
 if(battleDialogue.phase==='before'){
  if(map){map.inert=true;map.setAttribute('aria-hidden','true');map.removeAttribute('id');map.classList.add('battle-map-dialogue');document.body.appendChild(map);}
  showBattleDialogue('Before the challenge',BT.trainerSpeech(s,identity,'before'),!!identity.special);
 }else{finishSceneFade(map);showBattleDialogue('The battle begins',opening,false,true);}
 });
}

let battleDialoguePages=null;
function showBattleDialogue(title,lines,choices=false,system=false){
 battleDialoguePages={lines:[...lines],pages:[lines],index:0};
 showModal(title,'<div class="npc-battle-dialogue">'+(system?'':npcBattleSpriteHTML(s.seed,battleDialogue.identity,esc))+'<div class="npc-battle-speech"><p class="npc-dialogue-speaker"><strong class="npc-dialogue-name">'+esc(system?'Battle':battleDialogue.identity?.title||battleDialogue.identity?.name||'Opposing Sealer')+'</strong></p><div class="npc-dialogue-lines" aria-live="polite">'+lines.map(l=>'<p>'+esc(l)+'</p>').join('')+'</div></div><div class="npc-dialogue-actions">'+action('battle-dialogue-page','←','-1','btn npc-dialogue-back')+'<div class="npc-dialogue-action-main">'+action('battle-dialogue-page','Continue','1','btn primary npc-dialogue-more')+'<div class="btn-row npc-dialogue-responses">'+(choices?['resolve','curiosity','respect'].map((v,n)=>action('battle-dialogue-next',['“I’m ready.”','“What are you testing?”','“Let’s learn together.”'][n],v)).join(''):action('battle-dialogue-next','Continue','','btn primary'))+'</div></div></div></div>',{lock:true,kind:'battle-dialogue',wide:true});
 if(system)$('#modal-root .modal')?.classList.add('npc-dialogue-text-only','battle-system-dialogue');renderNPCBattleSprites($('#modal-root'));fitBattleDialogue();
 const presentation=battleDialoguePages;document.fonts?.ready?.then(()=>{if(battleDialoguePages===presentation&&modal==='battle-dialogue')fitBattleDialogue();});
}
function fitBattleDialogue(){const root=$('#modal-root .npc-battle-dialogue');if(!root||!battleDialoguePages)return;Object.assign(battleDialoguePages,fitDialoguePages(root,battleDialoguePages.lines,battleDialoguePages));}
function turnBattleDialoguePage(direction){const root=$('#modal-root .npc-battle-dialogue');if(!root||!battleDialoguePages)return;const p=battleDialoguePages;p.index=paintDialoguePage(root,p.pages,p.index+direction);root.querySelector(p.index===p.pages.length-1?'.npc-dialogue-responses button':'.npc-dialogue-more')?.focus({preventScroll:true});}
window.addEventListener('resize',()=>{if(modal==='battle-dialogue')requestAnimationFrame(fitBattleDialogue);});
window.visualViewport?.addEventListener('resize',()=>{if(modal==='battle-dialogue')requestAnimationFrame(fitBattleDialogue);});
function advanceBattleDialogue(branch){
 const d=battleDialogue;if(!d||battle!==d.encounter)return;
 if(d.phase==='before'){
  const record=s.trainerEncounters?.[d.identity.id];if(record)record.branch=branch;
  battle.introShown=true;d.map?.remove();d.phase='start';finishSceneFade(d.map);
  showBattleDialogue('The battle begins',battle.openingLines,false,true);return;
 }
 d.map?.remove();closeModal();battleDialogue=null;delete battle.dialogueGate;
 if(d.finish){battle.endingDialogueDone=true;battleReturnScene=null;d.finish();}else{save();render();}
}

function battleClosingDialogue(outcome,finish){
 if(!battle||battle.endingDialogueDone||!document.querySelector?.('#battle-canvas'))return false;
 const tutorialOutro=s.tutorial?.battleStarted&&!s.tutorial?.menuExplained;
 if(!battle.trainer&&!tutorialOutro)return false;
 if(battle.dialogueGate)return true;
 battle.dialogueGate=true;battleDialogue={encounter:battle,identity:battle.trainer?BT.encounterIdentity(battle,spOf):{id:'tutorial-guide',name:'Your Sealer’s guide'},phase:'end',finish,map:battleReturnScene};
 if(battle.trainer&&battleReturnScene){battleReturnScene.classList.remove('scene-dissolve');battleReturnScene.classList.add('battle-map-dialogue');document.body.appendChild(battleReturnScene);}
 const lines=battle.trainer?BT.trainerSpeech(s,battleDialogue.identity,'end',outcome):[];
 if(tutorialOutro){s.tutorial.menuExplained=true;lines.push('Before you continue: open MENU to manage your Spirimon, Bag, map, Spiritual Arts, saving and Options. The TUTORIAL submenu inside MENU lets you revisit the lessons and learn more whenever you need it.');}
 showBattleDialogue(tutorialOutro?'Your next steps · Menu and Tutorial':'After the battle',lines);return true;
}

document.addEventListener('click',event=>{if(battle?.dialogueGate&&!event.target.closest?.('[data-action="battle-dialogue-next"],[data-action="battle-dialogue-page"]')){event.preventDefault();event.stopImmediatePropagation();}},true);


// Quality of life controls share the live game rules and save data.
function itemRecipientMenu(kind,selected=''){
 const units=battle?.rt?(kind==='revival'?realTimeContext().teams.a:realTimeContext().active.a):s.spirits,key=QOL.ITEM_KEYS[kind];
 if(!(s.inventory[key]>0))return toast('No '+QOL.SUPPLIES[key][0]+' remaining.');
 const eligible=units.filter(u=>kind==='revival'?u.hp<=0:u.hp>0),u=eligible.find(u=>u.id===selected)||eligible.find(u=>QOL.itemPreview(u,spOf(u),kind).ok)||eligible[0];
 if(!u)return toast('No eligible Spirimon can receive this item.');
 if(battle)battle.itemTargetId=u.id;
 const preview=QOL.itemPreview(u,spOf(u),kind),ready=!battle?.rt||(['purifier','revival'].includes(kind)?!battle.rt.paused&&!battle.rules?.noItems&&(battle.utilityReadyAt||0)<=battle.rt.elapsedMs:!realTimeContext().rules?.noItems&&RT.actionAvailability(battle.rt,u,spOf(u),{type:'item'}).ok);
 showModal('Choose '+QOL.SUPPLIES[key][0]+' recipient','<p>Owned: '+s.inventory[key]+'. Select a recipient, then confirm. Nothing is spent until the action succeeds.</p><div class="recipient-list">'+eligible.map(target=>{const p=QOL.itemPreview(target,spOf(target),kind);return '<button class="recipient-card '+(u.id===target.id?'selected':'')+'" aria-pressed="'+(u.id===target.id)+'" data-action="item-recipient" data-value="'+kind+'|'+target.id+'"><b>'+esc(spOf(target).forms[target.appearance])+'</b><small>'+(kind==='purifier'?'Remove '+p.conditions+' Condition(s)':p.changes.map(c=>poolName(c.pool)+' '+c.before+' → '+c.after+' / '+c.max+' (+'+c.gain+')').join(' · '))+'</small></button>';}).join('')+'</div><p role="status">Recipient: <b>'+esc(spOf(u).forms[u.appearance])+'</b> · '+(kind==='purifier'?'Remove all '+preview.conditions+' Condition(s)':preview.changes.map(c=>'+'+c.gain+' '+poolName(c.pool)).join(' · '))+'</p>'+(preview.ok&&ready?action('item-confirm','Confirm · use 1 '+QOL.SUPPLIES[key][0],kind+'|'+u.id,'btn primary'):'<p>Full resources, or this recipient cannot act yet. Reopen when ready.</p>')+action('close','Cancel'),{kind:'item-recipient'});
 refreshTargetFeedback();
}
function poolName(pool){return {hp:'HP',pp:'Stamina',willpower:'Willpower'}[pool]||pool;}
function confirmItem(kind,id){
 const unit=s.spirits.find(u=>u.id===id),key=QOL.ITEM_KEYS[kind];if(!unit||!(s.inventory[key]>0)||!QOL.itemPreview(unit,spOf(unit),kind).ok)return toast('This item is no longer needed or available.');
 if(battle?.rt&&['purifier','revival'].includes(kind)){const ctx=realTimeContext();if(ctx.rules?.noItems||battle.rt.paused||!ctx.teams.a.includes(unit)||!claimRealTimeUtility(3500))return;const result=QOL.applyItem(unit,spOf(unit),kind,RT.unitClock(battle.rt,unit));if(!result.ok)return; s.inventory[key]--;RT.synchronizeTimers(battle.rt,ctx);closeModal();save();render();return;}
 if(battle?.rt){const ctx=realTimeContext(),index=ctx.active.a.findIndex(u=>u.id===id);if(index<0||ctx.rules?.noItems)return toast('Choose a manifested recipient.');battle.controlledAlly=id;const result=submitRealTimeAction({type:'item',item:kind,targetIndex:index});if(!result.ok)refreshTargetFeedback();return;}
 if(battle)return toast('Finish this encounter before using field supplies.');
 const p=QOL.applyItem(unit,spOf(unit),kind);s.inventory[key]--;closeModal();save();render();toast(kind==='purifier'?'Removed all Conditions from '+spOf(unit).forms[unit.appearance]+'.':spOf(unit).forms[unit.appearance]+' recovers '+p.changes.map(c=>c.gain+' '+poolName(c.pool)).join(' and ')+'.');
}
function progressionHTML(u,sp){
 const next=QOL.progression(u,sp),level=u.form===0?16:36;
 return '<details class="progression-preview"><summary>Progression and upcoming techniques</summary><p>'+(u.form>=2?'Final lineage form unlocked.':'Next form: Level '+Math.min(u.level,level)+' / '+level+(sp.evolution==='bond'?' · Bond '+Math.min(u.bond||0,60)+' / 60':'')+'.')+'</p>'+next.slice(0,10).map(m=>'<p><b>'+esc(m.name)+'</b> · Level '+m.level+' · Form '+(m.form+1)+'<br><small>'+[m.levelRemaining?m.levelRemaining+' more level(s)':'Level met',m.formRemaining?'Unlock form '+(m.form+1):'Form met'].join(' · ')+'</small></p>').join('')+(!next.length?'<p>All level and form technique milestones met.</p>':'')+'</details>';
}
let collectionSort='level',collectionDomain='all',collectionCapability='all';
function collectionHTML(){
 const all=s.spirits.filter(i=>{const sp=spOf(i);return(!search||sp.forms.join(' ').toLowerCase().includes(search)||sp.base.toLowerCase().includes(search)||sp.alter.toLowerCase().includes(search))&&(filter!=='attuned'||s.party.includes(i.id))&&(filter!=='favorites'||i.favorite)&&(collectionDomain==='all'||E.activeDomains(sp,i).includes(collectionDomain))&&(collectionCapability==='all'||fieldCapabilityAvailable(sp,collectionCapability,i));});
 all.sort((a,b)=>collectionSort==='name'?spOf(a).forms[a.appearance].localeCompare(spOf(b).forms[b.appearance]):collectionSort==='health'?a.hp/E.stats(a,spOf(a)).hp-b.hp/E.stats(b,spOf(b)).hp:collectionSort==='bond'?(b.bond||0)-(a.bond||0):b.level-a.level);
 const select=(id,label,values,value)=>'<label>'+label+'<select id="'+id+'">'+values.map(([v,t])=>'<option value="'+esc(v)+'" '+(value===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
 const domains=[...new Set(s.spirits.flatMap(u=>E.activeDomains(spOf(u),u)))].sort();
 return '<section class="tattoo-screen"><div class="tattoo-heading"><h1>SPIRIMON TATTOOS</h1><span>'+s.party.length+' / 6 attuned</span>'+action('view','Return','explore')+'</div><p class="notice">'+(safe()?'Safe place · teams can be arranged here.':'Visit a safe place to change teams.')+'</p><div class="collection-toolbar qol-toolbar"><input id="spirit-search" aria-label="Search Spirimon" placeholder="Find a Spirimon" value="'+esc(search)+'">'+select('spirit-filter','Show',[['all','All tattoos'],['attuned','Attuned'],['favorites','Favorites']],filter)+select('collection-sort','Sort',[['level','Level · highest first'],['health','Health · lowest % first'],['bond','Bond · highest first'],['name','Name · A–Z']],collectionSort)+select('collection-domain','Domain',[['all','All Domains'],...domains.map(d=>[d,d])],collectionDomain)+select('collection-capability','Field Capability',[['all','All capabilities'],...['light','push','cleave','crush','swim','fly','teleport','dig','steed'].map(k=>[k,k.toUpperCase()])],collectionCapability)+'</div><details><summary>Saved team arrangements</summary><label>Team name <input id="team-name" maxlength="40" placeholder="Team '+((s.savedTeams?.length||0)+1)+'"></label>'+action('team-save','Save current arrangement')+(s.savedTeams||[]).map((t,n)=>'<p><b>'+esc(t.name)+'</b> · '+t.members.map(id=>{const u=s.spirits.find(u=>u.id===id);return u?esc(spOf(u).forms[u.appearance]):'Missing';}).join(', ')+'</p>'+action('team-load','Use team',n)+action('team-delete','Delete arrangement',n)).join('')+'</details><div class="tattoo-list">'+all.map(i=>{const sp=spOf(i);return '<button class="tattoo-row '+(s.party.includes(i.id)?'attuned':'')+'" data-action="detail" data-value="'+i.id+'">'+sprite(sp,i.appearance,112,i)+'<div><strong>'+(i.favorite?'★ ':'')+esc(sp.forms[i.appearance])+'</strong><p>'+esc(sp.base)+' / '+esc(sp.alter)+' · Bond '+i.bond+'</p>'+hpHTML(i,sp)+'</div><span>Lv. '+i.level+'<small>'+(s.party.includes(i.id)?'ATTUNED':'RESERVE')+'</small></span></button>';}).join('')+(!all.length?'<p class="notice">No Spirimon match these filters.</p>':'')+'</div></section>';
}
function saveTeam(){if(!safe()||battle)return toast('Save team arrangements at a safe place outside battle.');if(!s.party.length)return toast('Attune at least one Spirimon.');s.savedTeams??=[];if(s.savedTeams.length>=12)return toast('Delete an arrangement before saving another (12 maximum).');s.savedTeams.push({name:$('#team-name')?.value.trim().slice(0,40)||'Team '+(s.savedTeams.length+1),members:[...s.party]});save();render();}
function comparisonHTML(u,item){const current=Q.heldEquipment(u);return '<details><summary>Compare with '+esc(current?.name||'no equipment')+'</summary><table class="comparison"><thead><tr><th>Stat</th><th>Equipped</th><th>Preview</th><th>Change</th></tr></thead><tbody>'+QOL.equipmentComparison(u,spOf(u),item).map(r=>'<tr><th>'+esc(poolName(r.key))+'</th><td>'+r.before+'</td><td>'+r.after+'</td><td>'+(r.delta>0?'+':'')+r.delta+'</td></tr>').join('')+'</tbody></table><p>Current: '+esc(current?Q.heldItemDescription(current):'No effects')+'</p><p>Candidate: '+esc(Q.heldItemDescription(item))+'</p></details>';}
function requestsHTML(){const requests=QOL.journalRequests(s);return '<div class="section-label">ACCEPTED REQUESTS</div>'+requests.map(q=>{const step=q.steps[Math.min(q.stage.index,q.steps.length-1)],done=q.record==='completed',giver=q.giver;return '<article class="quest '+(done?'quest-complete':'')+'"><h3>'+esc(q.title)+'</h3><p>'+esc(q.description)+'</p><p>'+(done?'✓ Completed':q.stage.complete?'✓ Ready to return':'Stage '+(q.stage.index+1)+' / '+q.steps.length+' · '+q.stage.progress+' / '+step.count+' '+esc(step.goal))+'</p><ol>'+q.steps.map((step,n)=>'<li>'+(n<q.stage.index?'✓ ':'')+step.count+' '+esc(step.goal)+'</li>').join('')+'</ol><p>Rewards: '+Object.entries(q.reward).map(([k,v])=>v+' '+esc(k)).join(' · ')+' · Held Item</p><p>Return to '+(giver?esc(giver.name)+' in '+esc(giver.region)+' ('+giver.x+', '+giver.y+')':esc(q.role)+' · any local request board')+'</p>'+(giver&&!done?action('track-place','Track return location','quest:'+q.id):'')+'</article>';}).join('')+(!requests.length?'<p>No NPC requests accepted yet. Speak with locals to find requests.</p>':'')+regionalJobsJournal();}
function regionalJobsJournal(){const j=adventureState().regionalJob;if(!j)return '';return '<article class="quest"><h3>Regional job · '+esc(j.kind)+'</h3><p>Progress: '+Math.min(j.target,Math.max(0,regionalJobMetric(j.kind)-j.baseline))+' / '+j.target+'</p><p>Reward: '+j.reward+' Coin · Return to '+esc(j.returnTo?.title||'a regional job board')+'</p>'+action('regional-jobs','View job / claim reward')+(j.returnTo?action('track-place','Track return location','job:current'):'')+'</article>';}

const atlasView={x:null,y:null,radius:2,search:''};
function atlasCenter(){const c=E.coord(s.player.x,s.player.y);return {x:atlasView.x??c.cx,y:atlasView.y??c.cy};}
function discoveredShrines(){s.discoveredShrines??={};if(s.lastShrine){const c=E.coord(s.lastShrine.x,s.lastShrine.y),t=SW.shrinesForRegion(s.seed,c.cx,c.cy).find(t=>t.id===s.lastShrine.id);if(t)s.discoveredShrines[t.id]={...t};}const known=s.discoveredShrines;return Object.values(known).filter(shrine=>{const c=E.coord(shrine.x,shrine.y);return SW.shrinesForRegion(s.seed,c.cx,c.cy).some(t=>t.id===shrine.id);});}
function atlasHTML(){
 const c=atlasCenter(),radius=atlasView.radius,cells=[],here=E.coord(s.player.x,s.player.y),blackout=SW.blackoutShrine(s),shrines=discoveredShrines();
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const cx=c.x+dx,cy=c.y+dy,key=cx+','+cy,reg=s.regions[key],shrineMarkers=shrines.filter(t=>E.coord(t.x,t.y).cx===cx&&E.coord(t.x,t.y).cy===cy);cells.push(reg?.visited?'<button class="atlas-cell '+(cx===here.cx&&cy===here.cy?'current':'')+'" data-action="region-info" data-value="'+key+'" style="background:'+reg.biome.color+'55"><small>'+cx+', '+cy+'</small><strong>'+esc(reg.name)+'</strong><small>'+(reg.town?'⌂ '+esc(reg.settlementLabel||'Settlement')+' · '+reg.settlementSize+' areas ':reg.forestArea?'Forest · '+reg.areaSize+' areas ':reg.waterArea?'Water · '+reg.areaSize+' areas ':'')+shrineMarkers.map(t=>'⛩ '+(SE.recoveryAvailable(s,'restore',t.id).ok?'Available':'Used')).join(' · ')+((s.mapPins||[]).some(p=>E.coord(p.x,p.y).cx===cx&&E.coord(p.x,p.y).cy===cy)?' · ⚑ Pin':'')+'</small></button>':'<div class="atlas-cell unknown" aria-label="Unexplored region">·</div>');}
 const results=Object.values(s.regions).filter(r=>r.visited&&atlasView.search&&r.name.toLowerCase().includes(atlasView.search.toLowerCase())).slice(0,30);
 return '<div class="page-heading"><h1>World atlas</h1>'+action('view','Return','explore')+'</div><div class="panel"><div class="qol-toolbar"><input id="atlas-search" placeholder="Search discovered places" aria-label="Search discovered places" value="'+esc(atlasView.search)+'">'+action('atlas-zoom','Zoom in',-1)+action('atlas-zoom','Zoom out',1)+action('atlas-home','Center on player')+'</div><div class="btn-row">'+[[-1,0,'← West'],[0,-1,'↑ North'],[0,1,'↓ South'],[1,0,'→ East']].map(([dx,dy,t])=>action('atlas-pan',t,dx+','+dy)).join('')+'</div>'+results.map(r=>action('atlas-find',esc(r.name)+' · '+r.key,r.key)).join('')+'<div class="atlas-viewport" tabindex="0" aria-label="Map. Drag to pan; use arrow keys to pan, plus and minus to zoom."><div class="atlas-grid" style="grid-template-columns:repeat('+(radius*2+1)+',minmax(70px,1fr))">'+cells.join('')+'</div></div><p>Blackout destination: <b>'+esc(blackout?.name||'Starting Shrine')+'</b> · '+(blackout?blackout.x+', '+blackout.y:'')+'</p><h3>Discovered Shrines</h3>'+shrines.map(t=>'<p><b>⛩ '+esc(t.name)+'</b> · '+t.x+', '+t.y+' · <span data-shrine-status="'+esc(t.id)+'">'+(SE.recoveryAvailable(s,'restore',t.id).ok?'Available':'Used · renews in '+seconds(QOL.shrineRenewal(s)))+'</span>'+(blackout?.id===t.id?' · BLACKOUT DESTINATION':'')+' '+action('track-place','Track','shrine:'+t.id)+'</p>').join('')+'<h3>Custom pins</h3>'+(s.mapPins||[]).map(p=>'<p>⚑ '+esc(p.title)+' · '+p.x+', '+p.y+' '+action('track-place','Track','pin:'+p.id)+action('pin-remove','Remove',p.id)+'</p>').join('')+action('atlas-pin','Pin current position','current')+(s.adventure?.waypoint?action('track-clear','Clear tracked destination'):'')+'</div>';
}
function regionInfo(key){const r=s.regions[key];if(!r?.visited)return;showModal(r.name,'<p>'+esc(r.biome.desc)+(r.town?' · '+esc(r.settlementLabel)+' · '+r.settlementSize+' world map areas':r.areaSize?' · '+r.areaSize+' world map areas':'')+' · Region '+esc(key)+' · Level '+r.danger+'+</p>'+action('track-place','Track region center','region:'+key)+'<label>Pin name <input id="pin-name" maxlength="50" value="'+esc(r.name)+'"></label>'+action('atlas-pin','Save custom pin',key)+action('close','Return to atlas'));}
function addAtlasPin(key){s.mapPins??=[];if(s.mapPins.length>=50)return toast('Remove an existing pin first (50 maximum).');const c=key==='current'?s.player:null,r=s.regions[key];if(!c&&!r?.visited)return;const pin={id:'pin-'+Date.now(),x:c?.x??r.cx*48+24,y:c?.y??r.cy*36+18,title:$('#pin-name')?.value.trim().slice(0,50)||'My pin '+(s.mapPins.length+1)};s.mapPins.push(pin);save();closeModal();render();}
function placeByKey(key){const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);if(kind==='region'){const r=s.regions[id];return r?.visited?{x:r.cx*48+24,y:r.cy*36+18,title:r.name}:null;}if(kind==='shrine'){const t=discoveredShrines().find(t=>t.id===id);return t?{...t,title:t.name}:null;}if(kind==='pin')return s.mapPins?.find(p=>p.id===id);if(kind==='job')return adventureState().regionalJob?.returnTo;if(kind==='quest'){const g=s.questGivers?.[id];return g?{x:g.x,y:g.y,title:g.name+' · '+g.region}:null;}}
function shopSuppliesHTML(n){return '<p>'+s.inventory.coins+' Coin available</p><div class="shop-supplies">'+Object.entries(QOL.SUPPLIES).map(([key,[name,cost]])=>'<article><b>'+name+'</b><p>Owned: '+(s.inventory[key]||0)+' · '+cost+' Coin each</p><label>Quantity <input type="number" data-shop-quantity="'+key+'" min="1" max="'+(key==='quality'?1:999)+'" value="1"></label><p data-shop-total="'+key+'">Total: '+cost+' Coin</p>'+action('buy','Buy',key)+'</article>').join('')+'</div><div class="btn-row">'+action('trade-items','Trade 3 catalysts → 1 tonic')+action('chat','Share a story',n.id)+'</div>';}
function qolSettingsHTML(){const setting=(key,label,min,max,step,fallback)=>'<label>'+label+' <output data-pref-value="'+key+'">'+(s.settings[key]??fallback)+'</output><input type="range" data-qol-setting="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(s.settings[key]??fallback)+'"></label>',check=(key,label)=>'<label><input type="checkbox" data-qol-setting="'+key+'" '+(s.settings[key]?'checked':'')+'> '+label+'</label>';return '<div class="modal-section qol-settings"><h3>Responsiveness and readability</h3>'+check('instantTap','Instant technique taps · use separate Saved preset switch')+setting('textScale','Text scale',.8,1.6,.1,1)+setting('musicVolume','Music volume',0,1,.05,1)+setting('effectsVolume','Sound effects volume',0,1,.05,1)+'<h3>Phone controls</h3>'+setting('controlSize','Control size',.65,1.35,.05,1)+setting('controlOpacity','Control opacity',.2,1,.05,1)+setting('padX','Directional pad horizontal offset',-80,80,2,0)+setting('padY','Directional pad vertical offset',-80,80,2,0)+setting('buttonsX','A/B horizontal offset',-80,80,2,0)+setting('buttonsY','A/B vertical offset',-80,80,2,0)+setting('gestureSensitivity','Gesture distance · lower is more sensitive',.5,2,.1,1)+check('leftHanded','Left-handed layout · swap directional pad and A/B')+check('toggleRun','Toggle to run · tap B to start/stop')+action('controls-reset','Reset phone controls')+'<p>Changes apply immediately and are saved with your journey.</p></div>'+saveFeedbackHTML()+action('recovery-list','Recovery backups');}
function applyPreferences(){if(!s)return;const style=document.documentElement.style;for(const [key,value] of Object.entries({textScale:s.settings.textScale??1,controlSize:s.settings.controlSize??1,controlOpacity:s.settings.controlOpacity??1,padX:(s.settings.padX||0)+'px',padY:(s.settings.padY||0)+'px',buttonsX:(s.settings.buttonsX||0)+'px',buttonsY:(s.settings.buttonsY||0)+'px'}))style.setProperty('--'+key,value);document.body.classList.toggle('left-handed',!!s.settings.leftHanded);audio.setVolumes(s.settings.musicVolume??1,s.settings.effectsVolume??1);}
function saveFeedbackHTML(){return '<div class="save-feedback" role="status" data-save-feedback>'+saveFeedbackText()+'</div>'+(deviceSaveBlocked||fileSaveFailed?action('choose-device-save','Reconnect device save'):'');}
function saveFeedbackText(){return '<b>Save destination:</b> '+esc(nativeSaveLinked?'Linked device folder':deviceSaveHandle?.name||'Browser recovery')+'<br>Last successful save: '+(s.lastSuccessfulSave?esc(new Date(s.lastSuccessfulSave).toLocaleString()):'None this journey')+(s.lastDeviceSave?'<br>Last device file save: '+esc(new Date(s.lastDeviceSave).toLocaleString()):'')+((deviceSaveBlocked||fileSaveFailed)?'<br><strong>Reconnect required · device file saving is paused. Browser recovery is available.</strong>':'')+(saveError?'<br><strong>'+esc(saveError)+'</strong>':'');}
function refreshSaveFeedback(){for(const el of document.querySelectorAll('[data-save-feedback]'))el.innerHTML=saveFeedbackText();}
let lastRecoveryAt=0,fileSaveFailed=false,saveError='',persisting=false;
async function recoveryMenu(){const backups=(await dbGet('saves','recovery-ring'))||[];showModal('Recovery backups','<p>Five rotating checkpoints, up to one every five minutes of saving. Loading retains the current journey as a recovery checkpoint.</p>'+backups.map(b=>'<p>'+esc(new Date(b.at).toLocaleString())+' · '+esc(b.save.seed)+' · '+b.save.spirits.length+' Spirimon '+action('recovery-load','Load this checkpoint',b.id)+'</p>').join('')+(!backups.length?'<p>No checkpoints yet. The first successful save creates one.</p>':''));}
async function loadRecovery(id){if(battle)return toast('Finish this battle before loading a recovery checkpoint.');const ring=(await dbGet('saves','recovery-ring'))||[],b=ring.find(b=>b.id===id);if(!b)return;await dbPut('saves',structuredClone(s),'before-import');await applySavePayload(QOLRecoveryPayload(b.save));closeModal();save();render();toast('Recovery checkpoint loaded.');}
function QOLRecoveryPayload(save){return decodeSavePayload({format:'spirimon-backup',version:E.VERSION,save,library:Object.values(library)});}
function refreshTargetFeedback(button=null){if(!battle?.rt)return;const ctx=realTimeContext(),enemy=ctx.active.b[battle.enemyTargetSelection||0]||ctx.active.b.find(u=>u.hp>0),ally=ctx.active.a[battle.allyTargetSelection||0]||activeBattleAlly();let ids=[],text='Attack target: '+(enemy?spOf(enemy).forms[enemy.appearance]:'None')+' · Ally target: '+(ally?spOf(ally).forms[ally.appearance]:'None');
 if(modal==='item-recipient'&&battle.itemTargetId){ids=[battle.itemTargetId];const u=s.spirits.find(u=>u.id===ids[0]);text='Item recipient: '+(u?spOf(u).forms[u.appearance]:'None');}
 else if(button?.dataset.action==='support-use'){ids=[button.dataset.value.split('|')[1]];const u=s.spirits.find(u=>u.id===ids[0]);text='Support recipient: '+(u?spOf(u).forms[u.appearance]:'None');}
 else if(button?.dataset.unifiedMove){const [id,index]=button.dataset.unifiedMove.split('|'),actor=s.spirits.find(u=>u.id===id),move=actor&&battleMoves(actor)[Number(index)];if(move){const kind=E.moveTarget(move),units=kind==='self'?[actor]:kind==='allAllies'?ctx.active.a:kind==='allOpponents'?ctx.active.b:['ally'].includes(kind)?[ally||actor]:[enemy];ids=units.filter(Boolean).map(u=>u.id);text=move.name+' → '+units.filter(Boolean).map(u=>spOf(u).forms[u.appearance]).join(', ');}}
 else ids=[enemy?.id,ally?.id].filter(Boolean);
 document.querySelectorAll('[data-spiritual-hud]').forEach(el=>el.classList.toggle('target-highlight',ids.includes(el.dataset.spiritualHud)));const label=$('#target-feedback');if(label)label.textContent=text;
}

function rememberVisibleShrines(){if(s.cave||s.interior)return;s.discoveredShrines??={};const c=E.coord(s.player.x,s.player.y);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const t of SW.shrinesForRegion(s.seed,c.cx+dx,c.cy+dy))if(Math.abs(t.x-s.player.x)<=12&&Math.abs(t.y-s.player.y)<=9)s.discoveredShrines[t.id]={...t};}

document.addEventListener('pointerover',ev=>{const b=ev.target.closest?.('.unified-action');if(b)refreshTargetFeedback(b);});
document.addEventListener('focusin',ev=>{const b=ev.target.closest?.('.unified-action');if(b)refreshTargetFeedback(b);});
document.addEventListener('pointerdown',ev=>{const b=ev.target.closest?.('.unified-action');if(b)refreshTargetFeedback(b);});
document.addEventListener('pointerout',ev=>{if(ev.target.closest?.('.unified-action'))refreshTargetFeedback();});
function rerenderInput(id,fn){const input=$('#'+id),start=input?.selectionStart;fn();const next=$('#'+id);next?.focus();if(start!=null&&next?.setSelectionRange)next.setSelectionRange(start,start);}
document.addEventListener('input',ev=>{const el=ev.target,key=el.dataset.qolSetting;if(key){s.settings[key]=el.type==='checkbox'?el.checked:Number(el.value);if(key==='toggleRun')running=false;if(key==='instantTap'&&unifiedTap){clearTimeout(unifiedTap.timer);unifiedTap=null;}const output=document.querySelector('[data-pref-value="'+key+'"]');if(output)output.value=el.value;applyPreferences();save();}
 if(el.id==='held-search')rerenderInput(el.id,()=>{heldSearch=el.value.toLowerCase();equipmentMenu();});
 if(el.id==='atlas-search')rerenderInput(el.id,()=>{atlasView.search=el.value;render();});
 if(el.dataset.shopQuantity){const q=QOL.purchaseQuote(s.inventory,el.dataset.shopQuantity,el.value);document.querySelector('[data-shop-total="'+el.dataset.shopQuantity+'"]').textContent='Total: '+q.total+' Coin'+(q.ok?'':' · Cannot purchase');}
 if(el.dataset.heldQuantity){const count=Math.max(1,Math.floor(Number(el.value)||1)),total=count*Number(el.dataset.price);document.querySelector('[data-held-total="'+el.dataset.heldQuantity+'"]').textContent='Total: '+total+' Coin';}
});
document.addEventListener('change',ev=>{if(ev.target.id==='home-pair-file')importHomeServerPairing(ev.target.files[0]);const el=ev.target;if(['collection-sort','collection-domain','collection-capability'].includes(el.id)){if(el.id==='collection-sort')collectionSort=el.value;if(el.id==='collection-domain')collectionDomain=el.value;if(el.id==='collection-capability')collectionCapability=el.value;render();$('#'+el.id)?.focus();}if(el.id==='held-eligible'){heldEligible=el.checked;equipmentMenu();}});
let atlasDrag=null,atlasIgnoreClickUntil=0;
document.addEventListener('pointerdown',ev=>{if(!ev.target.closest?.('.atlas-viewport')||ev.button>0)return;atlasDrag={x:ev.clientX,y:ev.clientY,id:ev.pointerId};});
document.addEventListener('pointerup',ev=>{const d=atlasDrag;atlasDrag=null;if(!d||d.id!==ev.pointerId)return;const dx=ev.clientX-d.x,dy=ev.clientY-d.y;if(Math.hypot(dx,dy)<35)return;const c=atlasCenter();atlasView.x=c.x-Math.round(dx/90);atlasView.y=c.y-Math.round(dy/90);atlasIgnoreClickUntil=performance.now()+300;render();});
document.addEventListener('click',ev=>{if(ev.target.closest?.('.atlas-viewport')&&performance.now()<atlasIgnoreClickUntil){ev.preventDefault();ev.stopImmediatePropagation();}},true);
document.addEventListener('keydown',ev=>{if(!ev.target.closest?.('.atlas-viewport'))return;const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(delta){ev.preventDefault();const c=atlasCenter();atlasView.x=c.x+delta[0];atlasView.y=c.y+delta[1];render();$('.atlas-viewport')?.focus();}if(['+','-','='].includes(ev.key)){ev.preventDefault();atlasView.radius=Math.max(1,Math.min(7,atlasView.radius+(ev.key==='-'?1:-1)));render();$('.atlas-viewport')?.focus();}});
