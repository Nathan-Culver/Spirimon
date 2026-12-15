import {settlementAt,settlementDistrict} from './world-plan.mjs';
export const TOWN_LAYOUT=[
{kind:'hall',name:'Sealer Hall',x:19,y:11,w:5,h:4,dx:3},
{kind:'inn',name:'Lantern Inn',x:28,y:12,w:4,h:3,dx:2},
{kind:'home',name:'Village House',x:29,y:22,w:4,h:3,dx:2},
{kind:'forge',name:'Ember Forge',x:12,y:21,w:4,h:4,dx:2},
{kind:'herbalist',name:'Willow Herbalist',x:14,y:5,w:4,h:4,dx:2},
{kind:'archive',name:'Jade Scroll Archive',x:32,y:5,w:5,h:4,dx:3}
];
export const TOWN_FEATURES=[
{x:11,y:23,cell:3,w:1,h:1},{x:18,y:22,cell:4,w:1,h:1},{x:26,y:15,cell:5,w:1,h:1},
{x:33,y:27,cell:6,w:2,h:1},{x:35,y:27,cell:6,w:2,h:1},{x:37,y:27,cell:6,w:2,h:1},
{x:16,y:28,cell:7,w:2,h:1},{x:18,y:28,cell:7,w:2,h:1},{x:20,y:28,cell:7,w:2,h:1},
{x:35,y:20,cell:8,w:3,h:2}
];
function legacyTownPath(x,y){return x===16&&y>=9&&y<=18||x===35&&y>=9&&y<=18||x===14&&y>=25&&y<=27||y===27&&x>=14&&x<=25;}

// Stable coordinate-based neighbourhoods; the original six services keep their doors.
function townHash(cx,cy,salt=0){let h=2166136261;for(const ch of [cx,cy,salt].join(':'))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;}
export function townStyle(cx=0,cy=0,seed=''){
 const n=townHash(cx,cy),area=settlementAt(seed,cx,cy),kind=area?.settlementKind||'hamlet';
 return {district:settlementDistrict(area,cx,cy),kind,density:kind==='hamlet'?2:kind==='village'?3:4,variant:n%4,paving:n%2?12:13};
}
const layouts=new Map(),features=new Map();
export function townLayout(cx=0,cy=0,seed=''){const key=seed+'|'+cx+','+cy;if(layouts.has(key))return layouts.get(key);
 const style=townStyle(cx,cy,seed),base=TOWN_LAYOUT.map((b,i)=>({...b,facade:b.kind==='home'?style.variant:b.kind==='inn'&&style.variant===2?1:b.kind==='herbalist'&&style.variant===1?2:b.kind==='forge'&&style.variant===3?3:null}));
 const plots=[{x:5,y:11},{x:39,y:23},{x:5,y:25},{x:39,y:11}];
 const extra=style.district==='farms'?['barn','farm','home','market']:style.district==='market'?['tavern','market','market','home']:style.district==='crafts'?['forge','tavern','market','home']:style.district==='gardens'?['tavern','farm','herbalist','home']:['tavern','farm','market','home'];
 const names={tavern:'Copper Kettle Tavern',farm:'Ricefield Farmhouse',market:'Lantern Marketplace',barn:'Harvest Storehouse',home:'Cedar Residence',forge:'Cooperative Smithy',herbalist:'Garden Apothecary'};
 for(let n=0;n<style.density;n++){const p=plots[n],kind=extra[n];base.push({kind,plot:n+1,name:names[kind],...p,w:4,h:3,dx:2,facade:kind==='tavern'?1:kind==='herbalist'?2:kind==='forge'?3:(style.variant+n)%2});}
 if(style.kind==='hamlet'){base[0].name='Sealer’s Lodge';base[1].name='Lantern Guesthouse';base[2].name='Cedar Cottage';base[5].name='Recordkeeper’s House';}
 else if(style.district==='farms'){base[0].name='Farmers’ Meeting Hall';base[2].name='Fieldworkers’ House';}
 else if(style.kind==='city')base[0].name='District Sealer Hall';
 layouts.set(key,Object.freeze(base.map(Object.freeze)));return layouts.get(key);
}
export function townFeatures(cx=0,cy=0,seed=''){const key=seed+'|'+cx+','+cy;if(features.has(key))return features.get(key);
 const style=townStyle(cx,cy,seed),v=style.variant,extra=[
 {x:16,y:19,asset:4,w:2,h:2},{x:31,y:17,asset:7,w:2,h:2},
 {x:18,y:16,asset:9,w:1,h:2},{x:31,y:19,asset:15,w:1,h:2},
 {x:20,y:25,asset:v%2?8:11,w:2,h:1},{x:33,y:16,asset:11,w:2,h:1},
 {x:9,y:16,asset:v%2?12:6,w:2,h:2},{x:38,y:16,asset:v%2?14:13,w:2,h:2},
 {x:9,y:21,asset:5,w:2,h:2},{x:9,y:27,asset:10,w:2,h:1},{x:39,y:27,asset:12,w:2,h:1}
 ];
 const crops=[];if(['hamlet','farms','gardens'].includes(style.district)||style.kind==='village'){for(const x0 of [5,39])for(let y=4;y<8;y++)for(let x=x0;x<x0+5;x++)crops.push({kind:'crop',x,y,w:1,h:1,variant:(x+y+v)%3});extra.push({x:5,y:9,asset:10,w:3,h:1},{x:39,y:9,asset:6,w:2,h:2});}
 if(style.district==='market'||style.kind==='city')extra.push({x:5,y:5,asset:4,w:3,h:2},{x:39,y:5,asset:4,w:3,h:2},{x:4,y:19,asset:6,w:2,h:2});
 features.set(key,Object.freeze([...TOWN_FEATURES,...extra,...crops].map(f=>Object.freeze({...f}))));return features.get(key);
}
export function townPath(x,y,cx=0,cy=0,seed=''){if(legacyTownPath(x,y))return true;
 // Clear a route from every added doorstep to the main east/west streets.
 for(const b of townLayout(cx,cy,seed).filter(b=>b.plot)){const door=b.x+b.dx,front=b.y+b.h;
  if(x===door&&y>=Math.min(front,19)&&y<=Math.max(front,19))return true;
  if(y===19&&x>=Math.min(door,24)&&x<=Math.max(door,24))return true;
 }return false;
}
export function townGround(x,y,cx=0,cy=0,seed=''){return townLayout(cx,cy,seed).some(b=>x>=b.x-1&&x<=b.x+b.w&&y>=b.y-1&&y<=b.y+b.h+1)||townFeatures(cx,cy,seed).some(f=>x>=f.x-1&&x<=f.x+f.w&&y>=f.y-1&&y<=f.y+f.h);}
