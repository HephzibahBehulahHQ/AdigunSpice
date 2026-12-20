// Separate bounded source receipt. Historical cinematic/native receipts remain immutable.
import assert from 'node:assert/strict';
import {manifestDigest} from './cinematic-review-inventory.mjs';
const before='13980d6a2a8545ad3d6c9c9a46c5cf6a07a3848d7b51f3c3287b0cf32900ee76';
const after='4bdec7ec8f531a13a06ab75f5f18a427fa03d88464bf871d2e45e56633901407';
const paths=['assets/spice-account-client.mjs','assets/spice-account-panel.mjs','assets/spice-account.mjs'];
export function restoreReviewedAccountAssets(manifest,review){
 assert.equal(review?.product,'AdigunSpice');assert.equal(review.status,'root-source-reviewed');assert.equal(review.reviewedBy,'/root');
 assert.equal(review.sourceReviewedAtCommit,'234eaef0b9f40866eea2610a05e6d8c535115535');
 assert.equal(review.nativeSourceUnchanged,'1f2be5f1e8470e353b1ff1f21ededae9a78ca420');assert.equal(manifest.sourceCommit,review.nativeSourceUnchanged);
 assert.equal(review.resourceCount,15670);assert.equal(manifest.files.length,15670);assert.equal(review.beforeManifestSHA256,before);assert.equal(review.afterManifestSHA256,after);assert.equal(manifestDigest(manifest),after);
 assert.deepEqual(review.beforeEntries.map(e=>e.path),paths);assert.deepEqual(review.afterEntries.map(e=>e.path),paths);
 assert.equal(new Set(manifest.files.map(e=>e.path)).size,15670);
 for(const entry of review.afterEntries)assert.deepEqual(manifest.files.find(e=>e.path===entry.path),entry);
 const restored=structuredClone(manifest);restored.files=restored.files.map(e=>review.beforeEntries.find(prior=>prior.path===e.path)??e);
 assert.equal(manifestDigest(restored),before);return restored;
}
