import test from 'node:test';
import assert from 'node:assert/strict';
import {clearStaleWebWorkspace} from '../simulator/ui/src/state/webWorkspace.ts';

test('hosted workspace cleanup removes legacy draft/session copies while preserving preferences, account and explicit-save records',()=>{
 const records=new Map([
  ['bspice.session.v1','old session'],['bspice.autosave.v1','old draft'],['bspice.autosave.v1.tab-a','tab draft'],
  ['bspice.autosave.failed','old failed copy'],['bspice.autosave.kept','kept crash copy'],
  ['bs.prefs','user settings'],['adigunspice.accounts.v1','opaque identity'],['explicitly-saved-project.bsc','saved file record'],
 ]);
 const storage={get length(){return records.size;},key:index=>[...records.keys()][index]??null,removeItem:key=>records.delete(key)};
 clearStaleWebWorkspace(storage);
 assert.deepEqual([...records],[['bs.prefs','user settings'],['adigunspice.accounts.v1','opaque identity'],['explicitly-saved-project.bsc','saved file record']]);
});
test('unavailable browser storage cannot prevent a fresh workspace from starting',()=>{
 assert.doesNotThrow(()=>clearStaleWebWorkspace({get length(){throw Error('storage denied');}}));
});
