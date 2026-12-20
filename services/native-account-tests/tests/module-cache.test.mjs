import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const read=name=>readFileSync(new URL('../../../'+name,import.meta.url));const sha=name=>createHash('sha256').update(read(name)).digest('hex').slice(0,16);
test('native account module cache keys match exact source and public duplicate bytes',()=>{
 for(const name of ['spice-account-client.mjs','spice-account-panel.mjs','spice-account.mjs','spice-workspace.mjs','spice-account.css','hb-controls.js'])assert.ok(read('assets/'+name).equals(read('public/assets/'+name)),name);
 for(const [parent,child] of [['spice-account-panel.mjs','spice-account-client.mjs'],['spice-account.mjs','spice-account-client.mjs'],['spice-account.mjs','spice-account-panel.mjs'],['spice-account.mjs','spice-workspace.mjs'],['spice-account.mjs','spice-account.css'],['hb-controls.js','spice-account.mjs']])assert.ok(read('assets/'+parent).toString().includes(child+'?v='+sha('assets/'+child)),parent+' → '+child);
});
