import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {publicationDecision} from './pages-publication-guard.mjs';
const valid={repository:'HephzibahBehulahHQ/AdigunSpice',expectedHead:'a'.repeat(40),currentMain:'a'.repeat(40),pages:{cname:'adigunspice.hephzibahbehulah.com',build_type:'workflow'}};
test('legacy ownership cannot publish; exclusive workflow ownership can publish after source/domain validation',()=>{
 assert.deepEqual(publicationDecision(valid),{publish:true,mode:'workflow'});assert.deepEqual(publicationDecision({...valid,pages:{...valid.pages,build_type:'legacy'}}),{publish:false,mode:'legacy'});
});
test('wrong repository, stale/unreviewed source, domain and unknown ownership fail closed',()=>{
 for(const change of [{repository:'another/product'},{currentMain:'b'.repeat(40)},{expectedHead:'not-a-sha'},{pages:{...valid.pages,cname:'another.example'}},{pages:{...valid.pages,build_type:'unknown'}}])assert.throws(()=>publicationDecision({...valid,...change}));
});
test('owned workflow applies the decision before upload/deploy and bounds both jobs',()=>{
 const y=fs.readFileSync(new URL('../.github/workflows/pages-publication.yml',import.meta.url),'utf8');
 assert.match(y,/stage:\n\s+runs-on: ubuntu-24\.04\n\s+timeout-minutes: 15/);assert.match(y,/deploy:\n\s+timeout-minutes: 10/);
 assert.ok(y.indexOf('verify-staged-site.mjs')<y.indexOf('actions/upload-pages-artifact'));
 assert.match(y,/if: steps\.owner\.outputs\.publish == 'true'/);assert.match(y,/needs\.stage\.outputs\.publish == 'true'/);assert.match(y,/enablement: false/);
});
