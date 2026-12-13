import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createStagedServer} from './generic-staged-server.mjs';
test('generic server exposes unlisted private-named fixture files if present, so privacy404 cannot be masked by a manifest filter',async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'spice-generic-server-')),root=path.join(temp,'stage');fs.mkdirSync(path.join(root,'server'),{recursive:true});
 fs.writeFileSync(path.join(root,'index.html'),'public fixture');fs.writeFileSync(path.join(root,'server','canary.mjs'),'UNLISTED PRIVATE-NAMED FILE');fs.writeFileSync(path.join(root,'movie.mp4'),'0123456789');fs.writeFileSync(path.join(temp,'outside.txt'),'OUTSIDE');fs.symlinkSync(path.join(temp,'outside.txt'),path.join(root,'escape.txt'));
 const server=createStagedServer(root);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 try{
  const canary=await fetch(base+'/server/canary.mjs');assert.equal(canary.status,200);assert.equal(await canary.text(),'UNLISTED PRIVATE-NAMED FILE');
  assert.equal((await fetch(base+'/server/missing.mjs')).status,404);assert.equal((await fetch(base+'/escape.txt')).status,404);assert.equal((await fetch(base+'/%2e%2e%2foutside.txt')).status,404);
  const range=await fetch(base+'/movie.mp4',{headers:{Range:'bytes=2-5'}});assert.equal(range.status,206);assert.equal(range.headers.get('content-range'),'bytes 2-5/10');assert.equal(await range.text(),'2345');
  const suffix=await fetch(base+'/movie.mp4',{headers:{Range:'bytes=-3'}});assert.equal(await suffix.text(),'789');assert.equal((await fetch(base+'/movie.mp4',{headers:{Range:'bytes=10-'}})).status,416);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));fs.rmSync(temp,{recursive:true,force:true});}
});
