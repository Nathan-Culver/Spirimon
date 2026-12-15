import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {visibleViewportBounds} from '../visible-viewport.mjs';
import {commandMetrics} from '../battle-commands.mjs';
import {combatMessages} from '../battle-text.mjs';

test('the 75-percent command pane budgets two rows without borrowing the text pane height',()=>{
 for(const [w,h]of [[768,337],[844,390],[915,412],[1536,674],[390,844]])for(const count of [9,18,54]){
  const m=commandMetrics(w,h,1,count);
  assert.ok(Math.abs((m.controlWidth+2)/m.messageWidth-3)<.0001);
  assert.ok(m.rows<=2);assert.ok(m.cellWidth*m.columns+(m.columns-1)*m.gap<=m.controlWidth);
  assert.ok(m.rows*m.cellHeight+(m.rows-1)*m.gap+m.chromeHeight<=h/3);
 }
});
test('soft keyboards retain their visual bounds and pan offset in either browser resize mode',()=>{
 for(const layoutHeight of [150,390]){
  const b=visibleViewportBounds({width:844,height:150,offsetTop:25,offsetLeft:0,layoutHeight,baselineHeight:390,editing:true});
  assert.equal(b.height,150);assert.equal(b.top,25);assert.equal(b.keyboardOpen,true);
 }
 assert.equal(visibleViewportBounds({width:844,height:390,editing:true}).keyboardOpen,false);
 assert.equal(visibleViewportBounds({width:844,height:150,baselineHeight:390,editing:false}).keyboardOpen,false);
});
test('viewport resize updates the modal bounds while the keyboard has focus',()=>{
 const app=readFileSync(new URL('../app.mjs',import.meta.url),'utf8'),start=app.indexOf('function syncVisibleViewport('),end=app.indexOf('\n// Keep the input',start),css=new Map(),classes=new Map();
 const h=vm.createContext({visibleViewportBounds,visibleViewportBaseline:{width:844,height:390},innerWidth:844,innerHeight:390,window:{visualViewport:{width:844,height:150,offsetTop:25,offsetLeft:0}},document:{activeElement:{matches:()=>true},documentElement:{style:{setProperty:(k,v)=>css.set(k,v)}},body:{classList:{toggle:(k,v)=>classes.set(k,v)}}}});
 vm.runInContext(app.slice(start,end),h);h.syncVisibleViewport();
 assert.equal(css.get('--game-vh'),'150px');assert.equal(css.get('--game-top'),'25px');assert.equal(classes.get('keyboard-open'),true);
 h.window.visualViewport.height=390;h.syncVisibleViewport();assert.equal(classes.get('keyboard-open'),false);
});
test('miss announcements do not repeat the move declaration in the compact battle text pane',()=>{
 assert.deepEqual(combatMessages(['Dewglee used Pixie Feint!','Dewglee uses Pixie Feint but misses.']),['Dewglee used Pixie Feint! It missed!']);
 assert.deepEqual(combatMessages(['Dewglee uses Pixie Feint but misses.']),['Dewglee’s Pixie Feint missed!']);
});
