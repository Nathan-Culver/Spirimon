// Encounter dialogue is separate from the non-blocking combat message feed.
const hash=value=>{let h=2166136261;for(const c of String(value)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;};
const pick=(items,key)=>items[hash(key)%items.length];
const NAMES=['Akari','Sumi','Ren','Haru','Nori','Kaede','Toma','Yui','Kenta','Mio','Rei','Chiyo','Sora','Isao','Rin','Nao','Shun','Aki','Kiri','Ena','Hana','Jun','Toshi','Aya'];
// Each voice has its own challenge, loss reaction and later conversation.
const VOICES={
 'Swimmer':[
  ['A long swim keeps my companions strong. Let’s see how yours have trained!','The water is calm, but my team is ready to make waves. Battle with us!','We’ve been racing the ripples. Time to test our battle timing!'],
  ['You found the current straight through our defenses!','Whew! I’ll be floating here thinking about that finish.','Your companions kept their balance better than mine. Well fought!'],
  ['We’re taking a quiet lap before our next practice. Safe swimming!','My companions keep trying the rhythm your team showed us.','The water is a fine place to cool off after a close match.']],
 'Trail Scout':[
  ['I know every bend in this trail. Let’s see if I can read your next move!','Halt there! You look more interesting than another mile of footprints.','My companions found you before I did. They want a closer look!'],
  ['I read the trail perfectly. Your team was another story!','You slipped right past the opening I was watching. Well fought.','Well, that is one surprise my scouting missed.'],
  ['I marked this spot in my notes: “Expect a very good Sealer.”','My companions still perk up when they hear your footsteps.','I’m practicing watching the whole team instead of just the leader.']],
 'Angler':[
  ['I’ve had no bites all morning. Perhaps you’ll take the challenge!','Easy now—patience catches more than a hurried cast. Let me show you.','One last match before I check my fishing line!'],
  ['You had me hooked before I noticed the line.','That battle got away from me!','I should have let my plan breathe a little longer.'],
  ['My Spirimon keep nudging the rod. I think they prefer battling with you.','A quiet river is a fine place to think about a lost match.','I’ve changed my tactics. The fish remain unimpressed.']],
 'Gardener':[
  ['My companions helped the seedlings this morning. Now it’s their turn to grow!','Mind the flowers! We can battle on this patch of road.','Roots need patience; battles need timing. Let’s practice both.'],
  ['Oh! You pruned every opening from my defense.','Our next victory will need a little more time to bloom.','We grew a little today, even if we didn’t win.'],
  ['The seedlings are thriving. My team has been growing too.','My smallest companion kept trying your winning move beside the flowerbed.','A loss is useful compost if you learn something from it.']],
 'Apprentice Smith':[
  ['The forge is cooling, but our fighting spirit isn’t!','My teacher says a bond needs tempering. Care to help?','I’ve hammered out a new strategy. Let’s hear how it rings!'],
  ['A fine plan—and a great big crack right through it!','You found the weak point before I could reinforce it.','Ha! Back to the anvil with that strategy.'],
  ['I’ve repaired the flaw you found. There will be another; that’s how craft works.','My companions like the rhythm of the forge. Perhaps I should follow their timing.','If you need a tool mended, tell the smith you know the apprentice who lost here.']],
 'Lantern Keeper':[
  ['I light the road after sunset. My companions provide the sparks!','Stay a moment. We’ve been saving a little light for a good match.','A steady flame lasts longest. Let’s see how steady your team is.'],
  ['Your light held when ours flickered.','Well fought. I was watching the flame and missed the shadow.','Even a lantern needs shelter from a storm like that!'],
  ['If you travel after dark, follow my lanterns. You’ve earned a warm welcome.','That match taught me to protect the one holding the light.','We’ve been practicing between lantern rounds. No lamps broken so far.']],
 'Student':[
  ['I studied three battle manuals. Now I need to see if I understood them!','My school teaches that every Type has something to teach us. What will yours teach me?','I have a perfectly organized plan. Please don’t do anything unexpected!'],
  ['That was not in my notes!','I knew the theory. You knew the moment.','I think I’ve just found the missing chapter.'],
  ['I wrote down our match. The margins are mostly exclamation marks.','My teacher said your victory was a useful lesson. My pride is still taking notes.','I’m learning to look up from the plan and watch my companions.']],
 'Courier':[
  ['I’ve time for one match before the next delivery. Make it a good one!','My companions can cross three routes before noon. Can yours keep up?','I carry letters, parcels, and a very competitive team!'],
  ['A victory for you, delivered promptly.','You found a shortcut through my whole strategy!','I’ll put “train harder” at the top of tomorrow’s route.'],
  ['The deliveries are on time. My counters are still a little late.','Your name is traveling along the lantern road faster than my letters.','If I carry news of a good Sealer today, I’ll be talking about you.']],
 'Tea Seller':[
  ['The kettle can wait a moment. My companions have been restless!','A measured pour, a measured command. Shall we see whose timing is better?','Care for a battle? I promise the tea afterward is less fierce.'],
  ['Oh dear. My strategy steeped a little too long.','You kept your composure beautifully.','A strong finish! I’ll need a quiet cup after that.'],
  ['My companions would like a rematch. I’ve suggested tea first.','A battle reveals a person’s habits as surely as sharing a table.','Take the shaded road ahead. It’s easier on a tired team.']],
 'Mist Walker':[
  ['The fog makes every sound a surprise. Here’s mine: I challenge you!','We train where the path disappears. Let’s see how clearly you choose!','Don’t worry about losing sight of us. Our first move will introduce us.'],
  ['You saw straight through our approach.','The fog hid everything except my mistakes!','I lost the thread. Your team never did.'],
  ['I’ve been practicing clearer signals with my companions.','When the mist gets thick, listen for the stream beside the road.','My team recognized you before your shape came out of the fog.']],
 'Shrine Sweeper':[
  ['The steps are swept. Now for a little battle practice!','We train gently near the Shrine. Bring your best, and mind the old stones.','A clean courtyard and a clear mind. Let’s test the second one.'],
  ['You swept us off our feet!','The old stones have seen another very good lesson.','I’ll bow to that victory. Well fought.'],
  ['My companions keep reenacting the match while I sweep. It scatters the leaves.','A bond can be firm without becoming harsh. You showed that well.','May the next Shrine meet you before your reserves run thin.']],
 'Beekeeper':[
  ['The hive is settled, and my team is buzzing for a match!','We’ve practiced working together all morning. Your team can be our final test.','Careful with those blossoms! My companions take their garden seriously.'],
  ['You broke our formation without losing yours.','That stings—but it was a good match!','We made plenty of noise. You made the right moves.'],
  ['We’re practicing covering one another’s gaps. The hive already understands it.','My companions have stopped sulking. A little nectar helped.','A strong team listens to its smallest member too.']],
 'Stonecutter':[
  ['One good strike starts with knowing where to place it. Show me yours!','My companions have been splitting stone all day. Let’s try a tougher problem!','I can spot a crack in granite. Can I spot one in your defense?'],
  ['Solid work. My guard was the stone that broke.','You found the fault line in my plan.','I put too much weight behind that last attack.'],
  ['I’m practicing lighter commands. Strength isn’t always the answer.','My companions chipped a stone into the shape of your lead. It’s... recognizable.','Watch the slope ahead. The stones are loose after rain.']],
 'Night Watch':[
  ['The night patrol could use a sharp practice match. Stand ready!','My companions notice every rustle after dusk. They’ve noticed you!','One challenge before the lanterns go out. Show me you can handle the road.'],
  ['You caught the opening I should have been guarding.','A fine match. I’m wide awake now.','Even the watch needs someone to keep it sharp.'],
  ['If you hear us calling after dark, we’re checking that travelers are safe.','My companions still keep an eye out for your team. They enjoyed that.','I’ve been leaving more room for a counter. Thank you for the lesson.']],
 'Dancer':[
  ['Listen to our footsteps. We’ve been practicing this rhythm all week!','A battle needs balance as much as a dance. Take your place!','Let’s see whether your team can follow a change of tempo.'],
  ['You changed the step before I could follow!','One missed beat, and the whole match turned.','That finish deserves an audience.'],
  ['My companions keep adding your last move to our practice routine.','I’m learning when to hold a step instead of rushing into the next one.','If you pass through at festival time, come see us perform.']],
 'Cartographer':[
  ['There’s an empty space in my field notes where a good match should be!','I chart the roads. Let’s find out whether I can chart your strategy.','New terrain, new tactics. What have you brought from the road?'],
  ['You took us somewhere I hadn’t mapped!','I should label that opening “danger: excellent Sealer.”','A clear route to victory—and you found it first.'],
  ['Our match has its own little mark on my map.','I’m studying choices as carefully as I study crossroads.','The next fork bends toward a long stretch of wild ground. Pack accordingly.']],
 'Type Devotee':[
  ['My {type} Spirimon have been waiting to show you what they can do!','A {type} bond has its own kind of strength. Come and see ours!','You’ll remember the spirit of {type} training after this match!'],
  ['There’s more to a victory than a favorite Type. You proved it.','My {type} companions gave their best. Your team found the better answer.','I trained our strengths and forgot to prepare for yours.'],
  ['I still love {type} Spirimon. I’m learning to understand their weaknesses too.','My companions don’t mind losing as much as I do. They just want to keep learning.','Next time I’ll bring a plan with more than one answer.']],
 'Ashen Lookout':[
  ['This road supplies the Ashen Hand. Turn back—or face my team!','Ashen Hand patrol. Your journey stops at my signal.','My companions were trained under a forge’s heat. Let’s see how yours hold up!'],
  ['What? Our drill covered that attack!','Fine. The road is yours. I won’t spend my companions on a lost cause.','The Hand will hear about you. They’ll also hear that I stood my ground.'],
  ['I was told willing bonds were weak. I’m having trouble believing that now.','The patrol’s finished. I’m staying here until my companions catch their breath.','Go on. I remember the result; you don’t need to prove it twice.']],
 'Choir Cantor':[
  ['Hold there. The Hollow Choir would hear your team’s answer!','One voice can falter. My companions know how to hold a chorus.','You’re crossing a Choir watchpost. Let’s hear how brave you sound.'],
  ['You broke our cadence...','I couldn’t hear my own commands over that last exchange.','Your companions answered one another without being made to. I heard it.'],
  ['We’re resting our voices. The road is quiet now.','I keep thinking about the way your team listened to you.','A chorus needs room for each voice. I had forgotten that.']],
 'Veil Observer':[
  ['The Veil Conclave expected a traveler. Let’s find out if you expected us!','I’ve watched your approach. Now I want to test my prediction.','Take one more step, Sealer. We’re ready for the choice you’ll make.'],
  ['That... was not the pattern I predicted.','You changed your mind at exactly the wrong moment for me.','I mistook a willing bond for an easy thing to read.'],
  ['The report will say “unexpected outcome.” You can enjoy that.','I’m revising my predictions. Your companions make that difficult.','I won’t bar the road again. A repeated mistake teaches nothing.']]
};
const SPECIAL={
 rival:{before:['There you are! I’ve been practicing a new opening. Let me try it against you.','Our teams have come a long way. Don’t hold back on my account!','I was hoping we’d meet before the next town. One match?'],defeat:['Ah... you caught me again. I thought I’d covered that opening!','All right, that was good. I’m going to be thinking about your finish for days.','You and your companions really trust each other. I want us to get there too.'],victory:['We did it! That felt close right up to the last exchange.','You made us work for that. Rest your team—we’ll try again.'],after:['I’ve been practicing the exchange that decided our match. My team seems to enjoy it.','Next time we meet, I want both our teams to have learned something new.'],last:'One companion left. That’s still a whole bond—I’m trusting it!',pressure:'You’ve found our rhythm. Time for us to change it!'},
 champion:{before:['Every bond that brought you here stands with you now. Let me meet them.','The title is mine to defend. The next chapter is ours to decide.'],defeat:['So this is the strength your journey made. A new Champion stands before me.','I gave you everything I had. You and your companions answered together.'],victory:['Your journey deserves more than one attempt. Rest, learn, and return.','There is a Champion’s resolve in you. Let it grow with your companions.'],after:['A title remembers one victory. Your companions will remember how you treated them on the way.','The road will still surprise us, Champion. I hope we meet upon it.'],last:'This bond has carried me through every title defense. One last time—together!',pressure:'You’ve earned every step forward. Let me show you why I held this title!'},
 master:{before:['These halls taught us a discipline. Show me what the open road has taught you.','A Crest is a promise to carry a lesson beyond these walls. Let us test yours.'],defeat:['You found a truth our discipline had not shown me. Carry this victory well.','My guard has yielded. My respect has not. You have earned it.'],victory:['The lesson is unfinished. You are welcome to return when your team is ready.'],after:['A wise Sealer keeps learning after the Crest is earned.','My pupils are already asking about your team. You left quite an impression.'],last:'Our last companion carries the discipline of this whole Temple!',pressure:'Good. Now let us see what remains when the practiced pattern breaks.'},
 leader:{before:['You’ve crossed my guards. I won’t let you cross my purpose so easily.','My companions know what we stand to lose. Show me what yours stand to protect.'],defeat:['Enough. I won’t make my companions pay for my pride.','So... your bonds endured where my orders failed.'],victory:['Your resolve is real. Your preparation must still catch up with it.'],after:['The road is open. I have promises of my own to reconsider.','I remember the choice your companions made at the end. I cannot dismiss it.'],last:'We still have one answer left. Stand with me!',pressure:'You’re pressing harder than my guards warned. Then I’ll answer in full!'}
};
export function trainerProfile(identity={},battle={}){
 const id=identity.id||battle.sealerKey||'opposing-sealer',kind=battle.adventure?.kind||identity.kind||'';
 const special=identity.special||(/rowan|rival/i.test(id+' '+(identity.name||''))?'rival':/champion seraphine|league champion/i.test(identity.name||'')?'champion':kind==='clan'||identity.role==='temple-master'?'master':kind==='faction'||identity.role==='faction-leader'?'leader':null);
 const faction=identity.faction||(['ashen-hand','hollow-choir','veil-conclave'].find(v=>id.includes(v)));
 const className=identity.trainerClass||(special==='rival'?'Rival':special==='champion'?'League Champion':special==='master'?'Temple Master':special==='leader'?'Faction Leader':faction==='ashen-hand'?'Ashen Lookout':faction==='hollow-choir'?'Choir Cantor':faction==='veil-conclave'?'Veil Observer':pick(Object.keys(VOICES).filter(c=>c!=='Swimmer').slice(0,16),id));
 let name=identity.name;if(!name||/^(Opposing Sealer|.*lookout|.*cantor|.*observer|.*agent)$/i.test(name))name=special==='rival'?'Rowan':pick(NAMES,id+'|name');
 name=name.replace(/^(?:Champion|League Champion|Rival|Temple Master|Faction Leader)\s+/i,'');
 return {...identity,id,name,trainerClass:className,title:className+' '+name,special,specialty:identity.specialty||'your chosen'};
}
export function encounterIdentity(battle,speciesOf){
 const identity=trainerProfile(battle.encounterNPC||battle.dialogueIdentity||{id:battle.sealerKey},battle);
 const types={};for(const u of battle.enemyRoster||[battle.enemy]){if(!u)continue;const sp=speciesOf(u);for(const t of [sp?.base,sp?.alter])if(t)types[t]=(types[t]||0)+1;}
 identity.specialty=identity.specialty==='your chosen'?Object.keys(types).sort((a,b)=>types[b]-types[a])[0]||'Spirit':identity.specialty;return identity;
}
export function trainerSpeech(save,identity,phase='before',outcome='won'){
 const p=trainerProfile(identity),key=p.id;save.trainerEncounters??={};
 const legacy=save.enemyConversations?.[key],record=save.trainerEncounters[key]??={meetings:legacy?.count||0,outcome:legacy?.lastOutcome};
 if(phase==='before'||phase==='spotted'){record.meetings++;record.specialty=p.specialty;}
 if(phase==='end'||phase==='after'){record.outcome=outcome;record.met=true;}
 const type=(record.specialty||p.specialty)==='your chosen'?'trusted':record.specialty||p.specialty,keySeed=key+'|'+Math.max(1,record.meetings),voice=VOICES[p.trainerClass]||VOICES['Trail Scout'];
 let lines;
 if(p.special){const v=SPECIAL[p.special];lines=phase==='before'||phase==='spotted'?v.before:phase==='end'?outcome==='won'?v.defeat:outcome==='lost'?v.victory:['Another time, then. Keep your companions safe.']:v.after;}
 else lines=phase==='before'||phase==='spotted'?voice[0]:phase==='end'?outcome==='won'?voice[1]:outcome==='lost'?['You put up a good fight. Get your companions to a Shrine before you try the road again.']:outcome==='draw'?['Both teams gave everything. Let’s call it even.']:['A retreat, then. Look after your companions.']:record.outcome==='lost'?['Your companions fought hard last time. I hope they’ve had a proper rest.']:record.outcome==='fled'?['Back on the road? Take care of your team. We can settle things another day.']:voice[2];
 let line=pick(lines,keySeed+'|'+phase).replaceAll('{type}',type);
 if((phase==='before'||phase==='spotted')&&record.outcome==='won')line=p.special==='rival'?'Last time you won. I’ve been training—let’s see what changed!':line+' I remember our last match.';
 return [line];
}
export function battleOpening(battle,speciesOf,allies=[]){
 const spirit=u=>speciesOf(u)?.forms?.[u.appearance??u.form??0]||'Spirimon',identity=encounterIdentity(battle,speciesOf);
 const lines=[battle.trainer?identity.title+' wants to battle!':'Wild '+spirit(battle.enemy)+' appeared!'];
 for(const u of battle.multi?.enemies||[battle.enemy])if(u)lines.push(battle.trainer?identity.title+' sent out '+spirit(u)+'!':'Wild '+spirit(u)+' is ready!');
 for(const id of battle.multi?.allies||[]){const u=allies.find(u=>u.id===id);if(u)lines.push('Go! '+spirit(u)+'!');}
 const active=[...(battle.multi?.enemies||[]),...allies.filter(u=>battle.multi?.allies?.includes(u.id))];
 for(const u of active)if(speciesOf(u)?.ability==='Pressure')lines.push(spirit(u)+'’s Pressure makes opposing Techniques cost more.');
 const field=active[0]?.battlefield;if(field?.weather)lines.push('The battlefield is under '+field.weather+' weather.');if(field?.terrain)lines.push('The battlefield is covered by '+field.terrain+' terrain.');
 return lines;
}
export function keyMomentSpeech(battle,context){
 if(!battle.trainer)return null;const identity=encounterIdentity(battle,context.speciesOf);if(!identity.special)return null;
 const living=context.teams.b.filter(u=>u.hp>0);if(!living.length)return null;
 battle.spokenMoments??={};const now=battle.rt?.elapsedMs||0;if(now<(battle.nextSpeechAt||0))return null;
 let moment=context.teams.b.length>1&&living.length===1?'last':null;
 if(!moment&&living.some(u=>u.hp/Math.max(1,u.maxHp||u.lastMaxHp||u.hp)<.35))moment='pressure';
 if(!moment||battle.spokenMoments[moment])return null;
 battle.spokenMoments[moment]=true;battle.nextSpeechAt=now+10000;
 return identity.title+': “'+SPECIAL[identity.special][moment]+'”';
}

export function combatMessages(lines){
 const messages=[];
 for(const raw of lines){
  let text=String(raw).replace(/^(.+) uses (.+): (\d+) damage(?: — critical hit!)?(.*)\.$/,'$3 damage$4.');if(!text)continue;
  const miss=text.match(/^(.+) uses (.+) but misses[.!]?$/);
  if(miss)text=messages.at(-1)?.endsWith(miss[1]+' used '+miss[2]+'!')?'It missed!':miss[1]+'’s '+miss[2]+' missed!';
  // Keep related attack details in one readable message during simultaneous actions.
  const last=messages.at(-1),detail=/damage|critical hit|super effective|not very effective|miss(?:es|ed)|blocks the attack|affected by/i.test(text);
  if(last&&detail&&!/used .+!/.test(text)&&last.length+text.length<260)messages[messages.length-1]+=' '+text;
  else messages.push(text);
 }
 return messages;
}
const important=text=>/fainted|sealed|critical hit|super effective|not very effective|blacked out|“/i.test(text);
export function messagePages(text,budget=150){
 const pages=[];let line='';for(const word of text.split(/\s+/)){if(line&&line.length+word.length+1>budget){pages.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)pages.push(line);return pages;
}
export function updateBattleMessages(battle,now,budget=150){
 const state=battle.textFeed??={source:[],queue:[],current:'',until:0};const log=battle.log||[];
 let overlap=Math.min(state.source.length,log.length);
 while(overlap&&!state.source.slice(-overlap).every((line,n)=>line===log[n]))overlap--;
 const fresh=combatMessages(log.slice(overlap)).flatMap(text=>messagePages(text,budget));state.source=[...log];
 for(const text of fresh){if(state.queue.at(-1)?.text===text&&!important(text))continue;state.queue.push({text,priority:important(text)});}
 while(state.queue.length>12){const n=state.queue.findIndex(m=>!m.priority);state.queue.splice(n<0?0:n,1);}
 if(now>=state.until&&state.queue.length){state.current=state.queue.shift().text;state.until=now+Math.min(3000,Math.max(1300,state.current.length*22));}
 battle.message=state.current||battle.message||'Choose a Technique. Your companions are ready.';return battle.message;
}
