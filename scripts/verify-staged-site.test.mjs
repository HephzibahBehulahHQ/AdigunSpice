import {restorePreinstall} from './install-inventory.mjs';
import {restoreSearchMetadata} from './search-metadata-inventory.mjs';
import './account-review-inventory.test.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';import {verifyEntries,verifyReviewedManifest} from './verify-staged-site.mjs';
test('independent whole-directory inventory catches an unlisted private canary and same-size staged corruption',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'spice-inventory-')),bytes=Buffer.from('public fixture'),expected=[{path:'index.html',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}];
 try{
  fs.writeFileSync(path.join(root,'index.html'),bytes);assert.deepEqual(verifyEntries(root,expected),{files:1,bytes:bytes.length});
  fs.mkdirSync(path.join(root,'server'));fs.writeFileSync(path.join(root,'server/private-canary.mjs'),'UNLISTED PRIVATE FILE');assert.throws(()=>verifyEntries(root,expected),/extra or missing/);fs.rmSync(path.join(root,'server'),{recursive:true});
  fs.writeFileSync(path.join(root,'index.html'),'Public fixture');assert.throws(()=>verifyEntries(root,expected),/hash mismatch/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('current cinematic manifest requires exact raw reviewed bytes and ledger while native snapshot remains frozen',()=>{
 const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url)),bytes=read('pages-manifest.json'),snapshot=JSON.parse(read('docs/PAGES_SOURCE_SNAPSHOT.json')),review=JSON.parse(read('docs/CINEMATIC_PUBLIC_REVIEW.json')),accountReview=JSON.parse(read('docs/ACCOUNT_ASSET_SOURCE_REVIEW.json'));
 const current=verifyReviewedManifest(bytes,snapshot,review,accountReview);assert.equal(current.files.length,snapshot.approvedSearchMetadataRefinement.filesAfter);assert.equal(restorePreinstall(restoreSearchMetadata(current,snapshot.approvedSearchMetadataRefinement)).files.find(e=>e.path==='index.html').sha256,review.afterEntries[0].sha256);
 assert.throws(()=>verifyReviewedManifest(bytes,snapshot),/manifest changed/);assert.throws(()=>verifyReviewedManifest(Buffer.concat([bytes,Buffer.from('\n')]),snapshot,review),/manifest changed/);
 const native=JSON.parse(bytes);native.sourceCommit='0'.repeat(40);assert.throws(()=>verifyReviewedManifest(Buffer.from(JSON.stringify(native,null,2)+'\n'),snapshot,review),/manifest changed/);
 assert.throws(()=>verifyReviewedManifest(bytes,{...snapshot,nativeSourceCommit:'0'.repeat(40)},review),/manifest changed/);
});

test('installer adds only approved resources and rejects altered startup or native files',()=>{
 const read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url)));
 const manifest=read('pages-manifest.json');
 for(const name of ['spice-worker.js','assets/spice.webmanifest','index.html','assets/spice-account.mjs','native/index.html']){
  const altered=structuredClone(manifest);
  altered.files.find(e=>e.path===name).sha256='0'.repeat(64);
  assert.throws(()=>restorePreinstall(altered));
 }
});
