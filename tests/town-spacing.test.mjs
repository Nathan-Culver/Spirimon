import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine.mjs';
import {sectorAreas} from '../world-plan.mjs';
test('settlement sizes, labels and identity remain exact across every district and negative coordinate',()=>{
 E.useRegionHistory(null,null);const found=new Set();
 for(let sx=-7;sx<=7;sx++)for(let sy=-7;sy<=7;sy++)for(const a of sectorAreas('settlements',sx,sy)){
  if(a.kind!=='settlement')continue;found.add(a.settlementKind);const expected={hamlet:1,village:4,town:12,city:16}[a.settlementKind];assert.equal(a.size,expected);assert.equal(a.width*a.height,expected);
  const name=E.region('settlements',a.ax,a.ay).name;
  for(let y=a.ay;y<a.ay+a.height;y++)for(let x=a.ax;x<a.ax+a.width;x++){const reg=E.region('settlements',x,y);assert.equal(reg.town,true);assert.equal(reg.name,name);assert.equal(reg.settlementSize,expected);assert.equal(reg.settlementKey,a.ax+','+a.ay);assert.equal(reg.city,a.settlementKind==='city');}
 }
 assert.deepEqual([...found].sort(),['city','hamlet','town','village']);assert.equal(E.region('settlements',0,0).name,'Mossveil Crossing');
});
test('the layout update resets an old journey once, including teams, items, map, quests and battles',()=>{
 const old=E.newGame('reset-world');delete old.worldLayoutRevision;Object.assign(old,{spirits:[{id:'old'}],party:['old'],wins:99,rank:6,steps:999,regions:{old:{town:true}},inventory:{coins:9999},quests:{old:true},battle:{enemy:{}}});
 const fresh=E.resetForWorldLayout(old);assert.notEqual(fresh,old);assert.equal(fresh.seed,old.seed);assert.equal(fresh.worldLayoutRevision,E.WORLD_LAYOUT_REVISION);assert.deepEqual(fresh.spirits,[]);assert.deepEqual(fresh.party,[]);assert.deepEqual(fresh.regions,{});assert.deepEqual(fresh.quests,{discovery:false,rival:false,explorer:false});assert.equal(fresh.wins,0);assert.equal(fresh.rank,1);assert.equal(fresh.inventory.coins,120);assert.equal(fresh.battle,undefined);
 fresh.wins=2;assert.equal(E.resetForWorldLayout(fresh),fresh);assert.equal(fresh.wins,2);
});
test('current-layout region history keeps discovery and progression without reverting terrain metadata',()=>{
 const seed='history',row={...E.region(seed,2,2),visited:true,minLevel:12},regions={'2,2':row};E.useRegionHistory(seed,regions);
 try{assert.equal(E.region(seed,2,2),row);assert.equal(E.region(seed,2,2).minLevel,12);assert.notEqual(E.region('other-seed',2,2),row);}finally{E.useRegionHistory(null,null);}
});
