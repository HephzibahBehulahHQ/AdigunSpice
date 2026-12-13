import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
test('approved benefit-only metadata copies match and every other original public/native manifest entry remains identical',()=>{
 const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url)),digest=b=>createHash('sha256').update(b).digest('hex');
 const current=JSON.parse(read('docs/PAGES_SOURCE_SNAPSHOT.json')),before=JSON.parse(read('docs/PAGES_SOURCE_SNAPSHOT_BEFORE_METADATA.json')),update=current.approvedMetadataRefinement,m=JSON.parse(read('pages-manifest.json'));
 const bytes=read('.well-known/hb-product.json');assert.ok(bytes.equals(read('public/.well-known/hb-product.json')));const metadata=JSON.parse(bytes);
 assert.deepEqual({...metadata,description:update.beforeDocument.description},update.beforeDocument);assert.deepEqual(metadata,update.afterDocument);
 const entry=m.files.find(e=>e.path==='.well-known/hb-product.json');assert.equal(entry.bytes,bytes.length);assert.equal(entry.sha256,digest(bytes));assert.equal(digest(read('pages-manifest.json')),current.publicManifestSHA256);
 const restored=structuredClone(m);
 const account=current.approvedAccountActivation;
 if(account){
  restored.files=restored.files.filter(e=>!account.addedPaths.includes(e.path)).map(e=>account.beforeEntries.find(prior=>prior.path===e.path)??e);
  assert.equal(digest(Buffer.from(JSON.stringify(restored,null,2)+'\n')),account.beforeManifestSHA256);
 }
 restored.files[restored.files.findIndex(e=>e.path===entry.path)]=update.beforeEntry;
 assert.equal(digest(Buffer.from(JSON.stringify(restored,null,2)+'\n')),before.publicManifestSHA256);
 assert.equal(current.nativeSourceCommit,before.nativeSourceCommit);assert.deepEqual({...current.extraSHA256,'release.json':current.approvedAccountActivation?.beforeReleaseSHA256??current.extraSHA256['release.json']},before.extraSHA256);assert.deepEqual(current.pagesBeforeTransition,before.pagesBeforeTransition);
});
