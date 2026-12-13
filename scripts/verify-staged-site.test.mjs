import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';import {verifyEntries} from './verify-staged-site.mjs';
test('independent whole-directory inventory catches an unlisted private canary and same-size staged corruption',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'spice-inventory-')),bytes=Buffer.from('public fixture'),expected=[{path:'index.html',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}];
 try{
  fs.writeFileSync(path.join(root,'index.html'),bytes);assert.deepEqual(verifyEntries(root,expected),{files:1,bytes:bytes.length});
  fs.mkdirSync(path.join(root,'server'));fs.writeFileSync(path.join(root,'server/private-canary.mjs'),'UNLISTED PRIVATE FILE');assert.throws(()=>verifyEntries(root,expected),/extra or missing/);fs.rmSync(path.join(root,'server'),{recursive:true});
  fs.writeFileSync(path.join(root,'index.html'),'Public fixture');assert.throws(()=>verifyEntries(root,expected),/hash mismatch/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
