import {restorePreinstall} from './install-inventory.mjs';
import {restoreSearchMetadata} from './search-metadata-inventory.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreReviewedAccountAssets} from './account-review-inventory.mjs';
import {restoreReviewedCinema,manifestDigest} from './cinematic-review-inventory.mjs';
import {verifyReviewedManifest} from './verify-staged-site.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name,import.meta.url)));
const searchRestored=()=>restoreSearchMetadata(read('pages-manifest.json'),read('docs/PAGES_SOURCE_SNAPSHOT.json').approvedSearchMetadataRefinement);
// Hypothetical reviewed fixture exercises the verifier; it does not approve the pending real record.
const candidate=()=>({...read('docs/ACCOUNT_ASSET_SOURCE_REVIEW.json'),status:'root-source-reviewed',reviewedBy:'/root'});
test('exact three-entry restoration preserves unchanged cinematic and historical native verification',()=>{
 const manifest=restorePreinstall(searchRestored()),review=candidate(),prior=restoreReviewedAccountAssets(manifest,review);
 assert.equal(manifestDigest(prior),'13980d6a2a8545ad3d6c9c9a46c5cf6a07a3848d7b51f3c3287b0cf32900ee76');
 const native=restoreReviewedCinema(prior,read('docs/CINEMATIC_PUBLIC_REVIEW.json'));assert.equal(manifestDigest(native),read('docs/PAGES_SOURCE_SNAPSHOT.json').publicManifestSHA256);
 assert.deepEqual(verifyReviewedManifest(Buffer.from(JSON.stringify(manifest,null,2)+'\n'),read('docs/PAGES_SOURCE_SNAPSHOT.json'),read('docs/CINEMATIC_PUBLIC_REVIEW.json'),review),manifest);
});
test('pending or forged authority, wrong source, extra/missing entries and native tampering fail closed',()=>{
 const manifest=restorePreinstall(searchRestored());
 for(const field of [{status:'pending-source-review'},{reviewedBy:'someone'},{sourceReviewedAtCommit:'0'.repeat(40)},{nativeSourceUnchanged:'0'.repeat(40)},{resourceCount:15669},{beforeManifestSHA256:'0'.repeat(64)},{afterManifestSHA256:'0'.repeat(64)}])assert.throws(()=>restoreReviewedAccountAssets(manifest,{...candidate(),...field}));
 for(const edit of [m=>m.files.push({path:'assets/new.js',bytes:0,sha256:'0'.repeat(64)}),m=>m.files.pop(),m=>{m.files.find(e=>e.path.startsWith('native/')).sha256='0'.repeat(64)},m=>{m.files.find(e=>e.path==='assets/spice-account.mjs').sha256='0'.repeat(64)},m=>{m.sourceCommit='0'.repeat(40)}]){const changed=structuredClone(manifest);edit(changed);assert.throws(()=>restoreReviewedAccountAssets(changed,candidate()));}
 for(const key of ['beforeEntries','afterEntries'])for(const edit of [a=>a.pop(),a=>a.push(a[0]),a=>a.reverse(),a=>{a[0].sha256='0'.repeat(64)}]){const review=candidate();edit(review[key]);assert.throws(()=>restoreReviewedAccountAssets(manifest,review));}
});
test('old cinematic-only entry point cannot approve changed account bytes or noncanonical manifest bytes',()=>{
 const m=read('pages-manifest.json'),bytes=Buffer.from(JSON.stringify(m,null,2)+'\n'),snapshot=read('docs/PAGES_SOURCE_SNAPSHOT.json'),cinema=read('docs/CINEMATIC_PUBLIC_REVIEW.json');
 assert.throws(()=>verifyReviewedManifest(bytes,snapshot,cinema));assert.throws(()=>verifyReviewedManifest(Buffer.concat([bytes,Buffer.from('\n')]),snapshot,cinema,candidate()));
});
