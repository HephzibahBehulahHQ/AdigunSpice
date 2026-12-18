// Restore the separately ROOT-reviewed additive cinema delta before the immutable historical checks.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
export const manifestDigest=m=>createHash('sha256').update(JSON.stringify(m,null,2)+'\n').digest('hex');
export function restoreReviewedCinema(manifest,review){
 assert.equal(review.product,'AdigunSpice');assert.equal(review.approvedRuntimeSource,'37f3dfb1d740d2af8b35e10676bf5ab73b253d74');assert.equal(review.nativeSourceUnchanged,'1f2be5f1e8470e353b1ff1f21ededae9a78ca420');assert.equal(manifest.sourceCommit,review.nativeSourceUnchanged);
 assert.equal(review.originalResources,15656);assert.equal(review.reviewedResources,15670);assert.equal(review.addedEntries.length,14);assert.equal(review.beforeEntries.length,1);assert.equal(review.beforeEntries[0].path,'index.html');assert.equal(review.afterEntries.length,1);assert.equal(review.afterEntries[0].path,'index.html');
 assert.equal(review.beforeManifestSHA256,'348e0c81b3da294c29eddceb2a2e06958f21fa107fc4a3819b9e1780c495ca75');assert.equal(review.afterManifestSHA256,'13980d6a2a8545ad3d6c9c9a46c5cf6a07a3848d7b51f3c3287b0cf32900ee76');assert.equal(manifestDigest(manifest),review.afterManifestSHA256);assert.equal(manifest.files.length,review.reviewedResources);
 const names=new Set(review.addedEntries.map(e=>e.path));assert.equal(names.size,14);for(const entry of [...review.addedEntries,...review.afterEntries])assert.deepEqual(manifest.files.find(e=>e.path===entry.path),entry);
 const restored=structuredClone(manifest);restored.files=restored.files.filter(e=>!names.has(e.path)).map(e=>review.beforeEntries.find(old=>old.path===e.path)??e);assert.equal(restored.files.length,review.originalResources);assert.equal(manifestDigest(restored),review.beforeManifestSHA256);return restored;
}
