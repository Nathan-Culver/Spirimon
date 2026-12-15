// Original synthesized compositions; no recordings or third-party music.
// Original motifs with asymmetric phrasing; no samples or borrowed melodies.
export const PROGRESSION_CUES={level:[[67,0,.18],[74,.11,.2],[70,.27,.23],[79,.48,.22],[77,.74,.6]],reveal:[[62,0,.24],[71,.12,.25],[78,.31,.27],[74,.5,.3],[83,.8,.7]]};
export const MAP_MELODY=[62,69,74,76,74,69,67,69,62,65,69,74,72,69,67,65];
export const BATTLE_MELODY=[62,62,69,74,72,69,67,69,65,65,72,77,76,72,69,67];
export const VOCAL_MELODY=[62,65,69,67,65,62,60,62,67,69,74,72,69,67,65,62];
export function eventTime(event){const n=event?.timeStamp;return Number.isFinite(n)?n>1e12?n-performance.timeOrigin:n:performance.now();}
export class GameAudio{
 constructor(){this.ctx=null;this.enabled=true;this.musicVolume=1;this.effectsVolume=1;this.scene='map';this.step=0;this.next=0;this.trialBus=null;}
 async unlock(){if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=.35;this.musicBus=this.ctx.createGain();this.musicBus.gain.value=this.enabled?this.musicVolume:0;this.musicBus.connect(this.master);this.effectsBus=this.ctx.createGain();this.effectsBus.gain.value=this.effectsVolume;this.effectsBus.connect(this.master);this.master.connect(this.ctx.destination);this.timer=setInterval(()=>this.schedule(),100);}if(this.ctx.state==='suspended')await this.ctx.resume();return this.ctx;}
 setEnabled(value){this.enabled=value;if(this.musicBus)this.musicBus.gain.setTargetAtTime(value?this.musicVolume:0,this.ctx.currentTime,.08);}
 setVolumes(music=1,effects=1){this.musicVolume=Math.max(0,Math.min(1,music));this.effectsVolume=Math.max(0,Math.min(1,effects));if(this.ctx){this.musicBus.gain.setTargetAtTime(this.enabled?this.musicVolume:0,this.ctx.currentTime,.05);this.effectsBus.gain.setTargetAtTime(this.effectsVolume,this.ctx.currentTime,.05);}}
 setScene(scene){if(this.scene===scene)return;this.scene=scene;this.step=0;if(this.ctx)this.next=this.ctx.currentTime+.08;}
 tone(note,time,duration=.4,volume=.12,voice=false,bus=null){const c=this.ctx;if(!c)return;const frequency=440*2**((note-69)/12),gain=c.createGain();gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(volume,time+.025);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);gain.connect(bus||this.musicBus);
 if(voice){const source=c.createOscillator();source.type='sawtooth';source.frequency.value=frequency;for(const [hz,q,v]of [[760,7,.45],[1220,9,.2],[2600,12,.1]]){const f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=hz;f.Q.value=q;g.gain.value=v;source.connect(f);f.connect(g);g.connect(gain);}const vib=c.createOscillator(),depth=c.createGain();vib.frequency.value=5.4;depth.gain.value=frequency*.006;vib.connect(depth);depth.connect(source.frequency);vib.start(time);vib.stop(time+duration);source.start(time);source.stop(time+duration);}
 else{const osc=c.createOscillator();osc.type=this.scene==='battle'?'triangle':'sine';osc.frequency.value=frequency;osc.connect(gain);osc.start(time);osc.stop(time+duration);}
 }
 schedule(){if(!this.ctx||!this.enabled||!['map','battle'].includes(this.scene))return;const c=this.ctx,beat=this.scene==='battle'?.24:.55;if(this.next<c.currentTime)this.next=c.currentTime+.05;while(this.next<c.currentTime+.35){const melody=this.scene==='battle'?BATTLE_MELODY:MAP_MELODY,n=this.step%melody.length;this.tone(melody[n],this.next,beat*.88,this.scene==='battle'?.12:.09);if(n%4===0){this.tone(melody[n]-24,this.next,beat*3.4,.09);this.tone(melody[n]-12,this.next+.02,beat*2.7,.035);}if(this.scene==='battle'&&n%2===0)this.tone(36,this.next,.09,.16);this.next+=beat;this.step++;}}
 progressionCue(kind){
  const c=this.ctx;if(!c||this.effectsVolume===0)return {stop(){}};
  const bus=c.createGain();bus.gain.value=1;bus.connect(this.effectsBus);const start=c.currentTime+.025;
  if(kind==='evolution'){
   for(let n=0;n<13;n++){const at=start+1.4+n*.29,note=[50,59,64,69,66][n%5];this.tone(note,at,.46,.06,false,bus);this.tone(note+19,at+.08,.38,.025,false,bus);}
  }else{
   const motif=PROGRESSION_CUES[kind==='level'?'level':'reveal'];
   for(const [note,offset,duration] of motif){this.tone(note,start+offset,duration,.13,false,bus);this.tone(note+12,start+offset+.012,duration,.025,false,bus);}
  }
  let stopped=false;return {stop(){if(stopped)return;stopped=true;bus.gain.cancelScheduledValues(c.currentTime);bus.gain.setTargetAtTime(.0001,c.currentTime,.025);}};
 }
 thunder(cycle){if(!this.ctx||this.effectsVolume===0||this.lastThunder===cycle)return;this.lastThunder=cycle;const c=this.ctx,duration=2,buffer=c.createBuffer(1,c.sampleRate*duration,c.sampleRate),values=buffer.getChannelData(0);let low=0;for(let i=0;i<values.length;i++){low=low*.96+(Math.random()*2-1)*.04;values[i]=low;}const source=c.createBufferSource(),gain=c.createGain();source.buffer=buffer;gain.gain.setValueAtTime(.7,c.currentTime);gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);source.connect(gain);gain.connect(this.effectsBus);source.start();}
 async trial(times,{vocal=true}={}){const c=await this.unlock();this.setScene('offering');this.stopTrial();const bus=c.createGain();bus.gain.value=1;bus.connect(this.effectsBus);this.trialBus=bus;const start=c.currentTime+.2,stamp=c.getOutputTimestamp?.(),perf=stamp&&stamp.contextTime>0?stamp.performanceTime+(start-stamp.contextTime)*1000:performance.now()+200;times.forEach((ms,n)=>this.tone(VOCAL_MELODY[n%VOCAL_MELODY.length],start+ms/1000,.48,.26,vocal,bus));return perf;}
 stopTrial(){if(this.trialBus){this.trialBus.gain.setValueAtTime(0,this.ctx.currentTime);this.trialBus=null;}}
}
export const audio=new GameAudio();
