import {restorePreinstall} from './install-inventory.mjs';
import {restoreSearchMetadata} from './search-metadata-inventory.mjs';
import {restoreReviewedAccountAssets} from './account-review-inventory.mjs';
import {restoreReviewedCinema} from './cinematic-review-inventory.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
test('approved benefit-only metadata copies match and every other original public/native manifest entry remains identical',()=>{
 const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url)),digest=b=>createHash('sha256').update(b).digest('hex');
 const current=JSON.parse(read('docs/PAGES_SOURCE_SNAPSHOT.json')),before=JSON.parse(read('docs/PAGES_SOURCE_SNAPSHOT_BEFORE_METADATA.json')),update=current.approvedMetadataRefinement,m=restorePreinstall(restoreSearchMetadata(JSON.parse(read('pages-manifest.json')),current.approvedSearchMetadataRefinement));
 const bytes=read('.well-known/hb-product.json');assert.ok(bytes.equals(read('public/.well-known/hb-product.json')));const metadata=JSON.parse(bytes);
 const html=read('index.html').toString('utf8'),robots=read('robots.txt').toString('utf8'),sitemap=read('sitemap.xml').toString('utf8');assert.match(html,/<link rel="canonical" href="https:\/\/adigunspice\\.hephzibahbehulah\\.com\/">/);assert.equal(robots,'User-agent: *\\nAllow: /\\nSitemap: https://adigunspice.hephzibahbehulah.com/sitemap.xml\\n');assert.doesNotMatch(sitemap,/bspicesim\\.com/);const locations=[...sitemap.matchAll(/<loc>(.*?)<\\/loc>/g)].map(match=>match[1]);assert.equal(locations.length,12148);assert.ok(locations.every(url=>new URL(url).origin==='https://adigunspice.hephzibahbehulah.com'));
 assert.deepEqual({...metadata,description:update.beforeDocument.description},update.beforeDocument);assert.deepEqual(metadata,update.afterDocument);
 const entry=m.files.find(e=>e.path==='.well-known/hb-product.json');assert.equal(entry.bytes,bytes.length);assert.equal(entry.sha256,digest(bytes));
 const review=JSON.parse(read('docs/CINEMATIC_PUBLIC_REVIEW.json'));const accountReview=JSON.parse(read('docs/ACCOUNT_ASSET_SOURCE_REVIEW.json'));const restored=restoreReviewedCinema(restoreReviewedAccountAssets(m,accountReview),review);assert.equal(digest(Buffer.from(JSON.stringify(restored,null,2)+'\n')),current.publicManifestSHA256);
 const account=current.approvedAccountActivation;
 if(account){
  restored.files=restored.files.filter(e=>!account.addedPaths.includes(e.path)).map(e=>account.beforeEntries.find(prior=>prior.path===e.path)??e);
  assert.equal(digest(Buffer.from(JSON.stringify(restored,null,2)+'\n')),account.beforeManifestSHA256);
 }
 restored.files[restored.files.findIndex(e=>e.path===entry.path)]=update.beforeEntry;
 assert.equal(digest(Buffer.from(JSON.stringify(restored,null,2)+'\n')),before.publicManifestSHA256);
 assert.equal(current.nativeSourceCommit,before.nativeSourceCommit);assert.deepEqual({...current.extraSHA256,'release.json':current.approvedAccountActivation?.beforeReleaseSHA256??current.extraSHA256['release.json']},before.extraSHA256);assert.deepEqual(current.pagesBeforeTransition,before.pagesBeforeTransition);
});

test('reviewed cinematic additions never permit changed native/auth bytes, unknown files or altered media',()=>{
 const read=n=>JSON.parse(fs.readFileSync(new URL('../'+n,import.meta.url))),m=read('pages-manifest.json'),review=read('docs/CINEMATIC_PUBLIC_REVIEW.json');
 for(const path of ['native/assets/bs_wasm_bg-D05R1D5Z.wasm','assets/spice-account.mjs',review.addedEntries[0].path]){const changed=structuredClone(m);changed.files.find(e=>e.path===path).sha256='0'.repeat(64);assert.throws(()=>restoreReviewedCinema(changed,review));}
 const added=structuredClone(m);added.files.push({path:'assets/unapproved.js',bytes:0,sha256:'0'.repeat(64)});assert.throws(()=>restoreReviewedCinema(added,review));
});
