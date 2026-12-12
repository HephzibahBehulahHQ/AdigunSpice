import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBotSessionStore} from '../simulator/ui/src/bot/sessionState.ts';
import {clampBotGeometry,readBotWindowState,writeBotWindowState} from '../simulator/ui/src/bot/windowState.ts';
test('reused BOT session store retains separate project drafts and notifies only the changed project',()=>{
 const store=createBotSessionStore();let alpha=0,beta=0;
 const off=store.subscribe('alpha',()=>alpha++);store.subscribe('beta',()=>beta++);
 store.setDraft('alpha','unfinished circuit request');store.setMessages('alpha',['first reply']);
 store.setDraft('beta','other project');
 assert.equal(alpha,2);assert.equal(beta,1);
 off();store.setMessages('alpha',messages=>[...messages,'late reply']);
 assert.equal(alpha,2);assert.equal(store.get('alpha').draft,'unfinished circuit request');
 assert.deepEqual(store.get('beta'),{messages:[],draft:'other project'});
 assert.deepEqual(createBotSessionStore().get('alpha'),{messages:[],draft:''});
});
test('reused BOT geometry restores within a phone viewport and persists harmless window preferences only',()=>{
 let saved;const viewport={width:390,height:568};
 const geometry=clampBotGeometry({x:900,y:700,width:900,height:800},viewport);
 assert.ok(geometry.x>=8&&geometry.y>=8&&geometry.x+geometry.width<=382&&geometry.y+geometry.height<=560);
 const state={geometry,minimized:true,maximized:false};
 writeBotWindowState(state,{setItem:(key,value)=>{assert.match(key,/^adigunspice\./);saved=value;}});
 assert.deepEqual(readBotWindowState({getItem:key=>key.endsWith('v2')?saved:null},viewport),state);
 assert.deepEqual(Object.keys(JSON.parse(saved)).sort(),['geometry','maximized','minimized']);
});
test('reused company vocabulary supplies four real translations per imported entry',()=>{
 const words=JSON.parse(readFileSync(new URL('../simulator/ui/src/i18n/shared-messages.json',import.meta.url)));
 assert.ok(Object.keys(words).length>20);
 for(const row of Object.values(words))for(const locale of ['en','de','yo','pcm'])assert.equal(typeof row[locale]==='string'&&row[locale].trim().length>0,true);
 assert.equal(words.Save.de,'Speichern');assert.equal(words.Save.yo,'Fipamọ́');
});
