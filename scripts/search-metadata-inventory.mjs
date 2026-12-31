// Reverse only the exact, separately reviewed public search metadata delta.
import assert from 'node:assert/strict';
import {manifestDigest} from './cinematic-review-inventory.mjs';

export function restoreSearchMetadata(manifest, review) {
  assert.equal(review?.product, 'Adigun Spice');
  assert.equal(review?.nativeSourceUnchanged, '1f2be5f1e8470e353b1ff1f21ededae9a78ca420');
  assert.equal(review?.beforeManifestSHA256, '95c8332474efa4c10451cc1c82e487beef345a4e9f3621941d7247b471dfa356');
  assert.equal(review?.afterManifestSHA256, 'bdba93391619496e99c4774306560c3db8ccdc28ef0144b6afc4a2cc0f049a0c');
  assert.equal(review.filesBefore, 15674);
  assert.equal(review.filesAfter, 15676);
  assert.equal(manifest.sourceCommit, review.nativeSourceUnchanged);
  assert.equal(manifest.files.length, review.filesAfter);
  assert.equal(manifestDigest(manifest), review.afterManifestSHA256);
  assert.deepEqual(review.beforeEntry, {
    path: 'index.html',
    bytes: 151032,
    sha256: '4752fd0eb3507070682b44e401f71ed450b911d46b5264a6322c0f43043fbbab'
  });
  assert.deepEqual(review.afterEntry, {
    path: 'index.html',
    bytes: 151508,
    sha256: 'ef1a28d47104b72dca9fd6132c153619fa9172652c4ca9c1777a00ba34adf1a1'
  });
  const added = [
    {path:'robots.txt',bytes:85,sha256:'57aaee6fc653e80a5fcc4e0b9ace28b7a7281ed5714c9564ae38e03164be150c'},
    {path:'sitemap.xml',bytes:1326206,sha256:'e9fcb29f768e662d7c819ff6e5549039cab5660a18faf0b7627aa5e7e559b19b'}
  ];
  assert.deepEqual(review.addedEntries, added);
  for (const entry of [review.afterEntry, ...added]) assert.deepEqual(manifest.files.find(e => e.path === entry.path), entry);
  const restored = structuredClone(manifest);
  const addedPaths = new Set(added.map(e => e.path));
  restored.files = restored.files.filter(e => !addedPaths.has(e.path)).map(e => e.path === review.beforeEntry.path ? review.beforeEntry : e);
  assert.equal(restored.files.length, review.filesBefore);
  assert.equal(manifestDigest(restored), review.beforeManifestSHA256);
  return restored;
}
