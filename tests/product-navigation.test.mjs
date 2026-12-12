import test from 'node:test';
import assert from 'node:assert/strict';
import {PRODUCT_GITHUB,productGitHubURL,productGitHubHTML} from '../scripts/product-github.mjs';
import {localizeLinks,siteInventory} from '../scripts/site-pages.mjs';
const inventory=siteInventory();
test('all named top-menu directory links remain local instead of redirecting to BetterSPICE',()=>{
 for(const path of ['/calculators/','/tutorials/','/features/','/manual/']){
  const html=localizeLinks(`<a href="${path}">Menu</a>`,'/',inventory);
  assert.equal(html,`<a href="${path}">Menu</a>`);
 }
 assert.equal(localizeLinks('<a href="https://bspicesim.com/features.html">Features</a>','/',inventory),'<a href="/features">Features</a>');
 assert.equal(localizeLinks('<a href="https://app.bspicesim.com">Studio</a>','/',inventory),'<a href="/#studio">Studio</a>');
});
test('GitHub navigation cannot leave the Adigun Spice repository for another owner, profile, gist or raw host',()=>{
 for(const url of ['https://github.com/arwidcool/BetterSPICE','https://github.com/HephzibahBehulah','https://github.com/KiCad/kicad-symbols','//github.com/another/project','https://gist.github.com/another/id','https://raw.githubusercontent.com/another/project/main/file','https://another.github.io/docs/'])assert.equal(productGitHubURL(url),PRODUCT_GITHUB,url);
 assert.equal(productGitHubURL(PRODUCT_GITHUB+'/issues/new'),PRODUCT_GITHUB+'/issues/new');
 assert.equal(productGitHubURL('/manual/'),'/manual/');
});
test('legal source wording is retained while its GitHub navigation goes to product source',()=>{
 const legal='Copyright by upstream. https://github.com/arwidcool/BetterSPICE';
 const html=productGitHubHTML(`<p>${legal}</p><a href="https://github.com/arwidcool/BetterSPICE">Source</a>`,true);
 assert.ok(html.includes(`<p>${legal}</p>`));assert.ok(html.includes(`href="${PRODUCT_GITHUB}"`));
});
