import {drawSpirit,creatureArtworkSource} from './sprites.mjs';
import {preloadImages} from './asset-loader.mjs';
import {audio} from './audio.mjs';

const pending=[];
let active=false;
export function transformationActive(){return active;}

// Queue individual evolutions so teammates never cover one another's reveal.
export function transformSpirit(sp,from,to){
 if(from===to)return Promise.resolve();
 return new Promise((resolve,reject)=>{pending.push({sp,from,to,resolve,reject});void nextTransformation();});
}
async function nextTransformation(){
 if(active||!pending.length)return;
 active=true;
 const {sp,from,to,resolve,reject}=pending.shift();
 try{await presentTransformation(sp,from,to);resolve();}catch(error){reject(error);}
 finally{active=false;void nextTransformation();}
}

async function presentTransformation(sp,from,to){
 const overlay=document.createElement('section');
 overlay.className='transformation-overlay';
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-label','Spirimon evolution');overlay.dataset.phase='loading';
 overlay.innerHTML='<div class="transformation-stage"><h2>A new form awakens</h2><canvas width="640" height="480" role="img" aria-label="Animated Spirimon evolution"></canvas><div class="transformation-message"><p aria-live="polite" aria-atomic="true"></p><button type="button">Skip animation</button></div></div>';
 const previousFocus=document.activeElement,blocked=[...document.body.children].map(node=>({node,inert:node.inert}));
 const scroll=document.body.style.overflow;
 for(const {node} of blocked)node.inert=true;
 document.body.style.overflow='hidden';document.body.appendChild(overlay);
 const button=overlay.querySelector('button'),message=overlay.querySelector('p'),canvas=overlay.querySelector('canvas'),c=canvas.getContext('2d');
 const oldName=sp.forms?.[from]||sp.name||'Your Spirimon',newName=sp.forms?.[to]||sp.name||'a new form';
 message.textContent=oldName+' is evolving!';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,scene=audio.scene;
 let frameId,timer,start=null,revealed=false,closed=false,ready=false,skipRequested=false,finish,sound,revealSound;
 const completion=new Promise(resolve=>{finish=resolve;});
 function close(){if(closed)return;closed=true;finish();}
 function playRevealSound(){if(revealSound)return;sound?.stop();revealSound=audio.progressionCue('reveal');}
 function reveal(){
  if(revealed||closed)return;
  if(!ready){skipRequested=true;button.disabled=true;return;}
  revealed=true;cancelAnimationFrame(frameId);overlay.dataset.phase='complete';
  paint(1);message.textContent='Congratulations! '+oldName+' evolved into '+newName+'!';
  canvas.setAttribute('aria-label',newName);button.disabled=false;button.textContent='Continue';
  playRevealSound();
 }
 button.onclick=()=>revealed?close():reveal();
 // Keep game shortcuts and Escape from dismissing the results underneath.
 overlay.addEventListener('keydown',event=>{
  event.stopPropagation();
  if(event.key==='Tab'){event.preventDefault();button.focus();}
  if(event.key==='Escape'){event.preventDefault();button.click();}
 });
 overlay.addEventListener('keyup',event=>event.stopPropagation());
 button.focus({preventScroll:true});
 audio.setScene('transformation');
 const sprites=new Map();
 function capture(form){
  const sprite=document.createElement('canvas');sprite.width=sprite.height=360;
  drawSpirit(sprite.getContext('2d'),sp,form,0,0,360);
  const silhouette=document.createElement('canvas');silhouette.width=silhouette.height=360;
  const ink=silhouette.getContext('2d');ink.drawImage(sprite,0,0);
  ink.globalCompositeOperation='source-in';ink.fillStyle='#f3ffff';ink.fillRect(0,0,360,360);
  sprites.set(form,{sprite,silhouette});
 }
 function drawForm(form,{white=false,alpha=1,scale=1}={}){
  const image=sprites.get(form)?.[white?'silhouette':'sprite'];if(!image)return;
  const size=320*scale;c.save();c.globalAlpha=alpha;c.imageSmoothingEnabled=false;
  if(white){c.shadowColor='#b9f8ff';c.shadowBlur=22;}
  c.drawImage(image,320-size/2,234-size/2,size,size);c.restore();
 }
 function paint(p){
  if(!c)return;
  c.clearRect(0,0,640,480);
  const morph=p>=.28&&p<.76,revealProgress=Math.max(0,Math.min(1,(p-.76)/.18));
  const light=reduced?.2:morph?.48+.12*Math.sin(p*28):.18;
  const background=c.createRadialGradient(320,234,12,320,234,380);
  background.addColorStop(0,'rgba(126,206,220,'+light+')');background.addColorStop(1,'#091b24');
  c.fillStyle=background;c.fillRect(0,0,640,480);
  if(!reduced){
   // Slow ripples surround the changing silhouette, without a strobing screen.
   for(let ring=0;ring<5;ring++){
    const radius=65+((ring*47+p*170)%235);
    c.strokeStyle='rgba(168,235,246,'+(morph?.24:.08)+')';c.lineWidth=2;
    c.beginPath();c.ellipse(320,234,radius,radius*.88,p*.3,0,Math.PI*2);c.stroke();
   }
   for(let n=0;n<44;n++){
    const a=n*2.399+p*3,burst=p>=.76;
    const radius=burst?40+revealProgress*(90+n%7*20):210-(p*185+n*11)%180;
    const x=320+Math.cos(a)*radius,y=234+Math.sin(a)*radius*.83;
    c.globalAlpha=burst?(1-revealProgress)*.9:Math.min(1,p*5)*.7;
    c.fillStyle=n%3?'#d7fbff':'#ffe6ab';const size=n%4===0?3:1.5;
    c.fillRect(x-size,y-size,size*2,size*2);
    if(n%4===0){c.fillRect(x-size*2.5,y-.7,size*5,1.4);c.fillRect(x-.7,y-size*2.5,1.4,size*5);}
   }
   c.globalAlpha=1;
  }
  if(reduced){drawForm(from,{alpha:1-p});drawForm(to,{alpha:p});return;}
  if(p<.28){
   drawForm(from);if(p>.14)drawForm(from,{white:true,alpha:(p-.14)/.14});
  }else if(morph){
   // Alternate both real outlines, shrinking the old and expanding the new.
   const progress=(p-.28)/.48,blend=(1-Math.cos(progress*Math.PI*10))/2;
   drawForm(from,{white:true,alpha:1-blend,scale:1-.16*blend});
   drawForm(to,{white:true,alpha:blend,scale:.84+.16*blend});
  }else{
   drawForm(to);if(revealProgress<1)drawForm(to,{white:true,alpha:1-revealProgress});
  }
 }
 function frame(now){
  if(closed||revealed)return;
  start??=now;const p=Math.min(1,(now-start)/(reduced?900:7200));
  overlay.dataset.phase=p<.28?'gathering':p<.76?'morphing':'revealing';if(p>=.76)playRevealSound();paint(p);
  if(p>=1)reveal();else frameId=requestAnimationFrame(frame);
 }
 try{
  // Runtime art may be a shared atlas, separate form PNGs, or generated images.
  // A bounded wait retains the game's mystery fallback if artwork is unavailable.
  const sources=[...new Set([creatureArtworkSource(sp,from),creatureArtworkSource(sp,to)].filter(Boolean))];
  if(sources.length)await Promise.race([preloadImages(sources).catch(()=>{}),new Promise(resolve=>{timer=setTimeout(resolve,2500);})]);
  clearTimeout(timer);
  if(!c){ready=true;revealed=true;overlay.dataset.phase='complete';message.textContent=oldName+' evolved into '+newName+'!';button.disabled=false;button.textContent='Continue';}
  else{capture(from);capture(to);ready=true;if(!reduced)sound=audio.progressionCue('evolution');button.focus({preventScroll:true});if(skipRequested)reveal();else frameId=requestAnimationFrame(frame);}
  await completion;
 }finally{
  clearTimeout(timer);cancelAnimationFrame(frameId);sound?.stop();revealSound?.stop();overlay.remove();
  for(const {node,inert} of blocked)node.inert=inert;
  document.body.style.overflow=scroll;audio.setScene(scene);
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
}
