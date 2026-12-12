import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { siteInventory,adaptPage,localizeLinks } from '../scripts/site-pages.mjs';
const inventory=siteInventory();
function source(path) {const p=inventory.pages.find(p=>p.path===path);assert.ok(p,path);return gunzipSync(readFileSync(new URL('../site/'+p.file,import.meta.url))).toString('utf8');}
test('captured site retains every sitemap route and source page',()=>{
 assert.equal(inventory.routes.size,12148);assert.equal(inventory.pages.length,12148);
 assert.equal(new Set(inventory.pages.map(p=>p.path)).size,12148);
});
test('native page families keep their useful content with one corporate shell and local navigation',()=>{
 for(const path of ['/features','/calculators/atten','/manual/','/part/1-5ke350a']) {
  const original=source(path),html=adaptPage(original,path,inventory);
  assert.equal((html.match(/<header\b/g)||[]).length,1,path);
  assert.equal((html.match(/<footer\b/g)||[]).length,1,path);
  assert.match(html,/Adigun Spice/);
  assert.doesNotMatch(html,/<script[^>]+(?:track\.js|signup\.js|cloudflareinsights)/);
  assert.match(html,/href="\/#studio"/);
  const heading=original.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  assert.ok(html.includes(heading.replaceAll('BetterSPICE','Adigun Spice')),path);
 }
});
test('nested source links resolve to the captured local pages, assets and Studio',()=>{
 const html=localizeLinks('<a href="../parts">Parts</a><script src="../assets/pages.js"></script><a href="https://app.bspicesim.com">Studio</a>','/part/1-5ke350a',inventory);
 assert.match(html,/href="\/parts"/);assert.match(html,/src="\/assets\/pages.js"/);assert.match(html,/href="\/#studio"/);
});
