import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../transformation.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
function harness({reduced=false,art=false,noCanvas=false,preload=null}={}){
 const frames=new Map(),overlays=[],captures=[],calls=[],scenes=[];let serial=0;
 const gradient={addColorStop(){}};
 const context=new Proxy({createRadialGradient:()=>gradient},{get:(obj,key)=>key in obj?obj[key]:(...args)=>calls.push([key,...args])});
 const previous={inert:false,isConnected:true,focus(){document.activeElement=this;}},alreadyInert={inert:true};
 const document={activeElement:previous,body:{children:[previous,alreadyInert],style:{overflow:'auto'},appendChild(overlay){this.children.push(overlay);overlays.push(overlay);}},createElement(tag){
  if(tag==='canvas')return {getContext:()=>context};
  const handlers={},button={disabled:false,textContent:'Skip animation',focus(){document.activeElement=this;},click(){if(!this.disabled)this.onclick();}},message={},canvas={getContext:()=>noCanvas?null:context,setAttribute(){}};
  return {dataset:{},setAttribute(){},querySelector:q=>q==='button'?button:q==='p'?message:canvas,addEventListener:(name,fn)=>handlers[name]=fn,handlers,button,message,remove(){document.body.children=document.body.children.filter(n=>n!==this);}};
 }};
 const audio={progressionCue:()=>({stop(){}}),scene:'map',ctx:null,setScene(scene){this.scene=scene;scenes.push(scene);}};
 const h=vm.createContext({document,matchMedia:()=>({matches:reduced}),audio,setTimeout,clearTimeout,preloadImages:preload||(()=>Promise.resolve()),creatureArtworkSource:(sp,form)=>art?'form-'+form:null,drawSpirit:(_c,sp,form)=>captures.push([sp,form]),requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id)});
 vm.runInContext(source,h);
 return {h,document,previous,alreadyInert,overlays,captures,calls,scenes,run:(sp,from,to)=>h.transformSpirit(sp,from,to),active:()=>h.transformationActive(),async flush(){for(let n=0;n<8;n++)await Promise.resolve();},frame(now){const f=[...frames.values()];frames.clear();for(const fn of f)fn(now);}};
}
const species={id:'custom',forms:['First','Second','Final']};
test('evolution holds its reveal until Continue and restores focus, input and music',async()=>{
 const t=harness(),done=t.run(species,0,1);await t.flush();const o=t.overlays[0];
 assert.equal(t.active(),true);assert.equal(t.previous.inert,true);assert.equal(t.alreadyInert.inert,true);
 t.frame(0);t.frame(3000);assert.equal(o.dataset.phase,'morphing');t.frame(7200);
 assert.equal(o.dataset.phase,'complete');assert.equal(t.active(),true);assert.match(o.message.textContent,/First evolved into Second/);assert.equal(o.button.textContent,'Continue');
 o.button.click();await done;await t.flush();assert.equal(t.active(),false);assert.equal(t.previous.inert,false);assert.equal(t.alreadyInert.inert,true);assert.equal(t.document.body.style.overflow,'auto');assert.equal(t.document.activeElement,t.previous);assert.deepEqual(t.scenes,['transformation','map']);
 assert.deepEqual(t.captures.map(([,form])=>form),[0,1]);
});
test('several teammates and both form stages are serialized into separate dialogs',async()=>{
 const t=harness(),other={forms:['Ember','Flame','Phoenix']};const first=t.run(species,0,1),second=t.run(other,1,2);await t.flush();
 assert.equal(t.overlays.length,1);t.overlays[0].button.click();assert.equal(t.overlays[0].dataset.phase,'complete');assert.equal(t.overlays.length,1);
 t.overlays[0].button.click();await first;await t.flush();assert.equal(t.overlays.length,2);assert.match(t.overlays[1].message.textContent,/Flame is evolving/);
 t.overlays[1].button.click();t.overlays[1].button.click();await second;await t.flush();assert.equal(t.active(),false);assert.deepEqual(t.captures.map(([,form])=>form),[0,1,1,2]);
});
test('reduced motion crossfades without ripples and Escape reveals before dismissing',async()=>{
 const t=harness({reduced:true}),done=t.run(species,1,2);await t.flush();const o=t.overlays[0];t.frame(0);t.frame(900);
 assert.equal(o.dataset.phase,'complete');assert.equal(t.calls.filter(([name])=>name==='ellipse').length,0);
 let stopped=0;o.handlers.keydown({key:'Tab',stopPropagation(){stopped++;},preventDefault(){}});assert.equal(t.document.activeElement,o.button);
 o.handlers.keydown({key:'Escape',stopPropagation(){stopped++;},preventDefault(){}});await done;assert.equal(stopped,2);
 const normal=harness(),p=normal.run(species,0,1);await normal.flush();const dialog=normal.overlays[0];
 dialog.handlers.keydown({key:'Escape',stopPropagation(){},preventDefault(){}});assert.equal(dialog.dataset.phase,'complete');assert.equal(normal.active(),true);dialog.button.click();await p;
});
test('runtime form art is warmed and a skip during loading still ends at the final reveal',async()=>{
 let loaded;const t=harness({art:true,preload:()=>new Promise(resolve=>{loaded=resolve;})});const done=t.run(species,0,2);await t.flush();
 const o=t.overlays[0];o.button.click();assert.equal(o.button.disabled,true);loaded();await t.flush();assert.equal(o.dataset.phase,'complete');assert.equal(o.button.disabled,false);assert.match(o.message.textContent,/Final/);o.button.click();await done;
});
test('unchanged appearances are ignored and unavailable canvas still provides a usable result',async()=>{
 const t=harness({noCanvas:true});await t.run(species,1,1);assert.equal(t.overlays.length,0);
 const done=t.run(species,0,1);await t.flush();assert.equal(t.overlays[0].dataset.phase,'complete');t.overlays[0].button.click();await done;assert.equal(t.active(),false);
});

test('evolution buildup and reveal cues are distinct, play once and stop on exit',async()=>{
 const t=harness(),sounds=[],stops=[];t.h.audio.progressionCue=kind=>{sounds.push(kind);return {stop:()=>stops.push(kind)};};
 const done=t.run(species,0,1);await t.flush();assert.deepEqual(sounds,['evolution']);t.frame(0);t.frame(5600);assert.deepEqual(sounds,['evolution','reveal']);t.frame(7200);assert.deepEqual(sounds,['evolution','reveal']);
 t.overlays[0].button.click();await done;assert.ok(stops.includes('evolution'));assert.ok(stops.includes('reveal'));
});
