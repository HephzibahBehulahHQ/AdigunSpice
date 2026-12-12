import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { server } from '../scripts/serve.mjs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
test('company assets are local and upstream notices retained', () => {
  assert.ok(existsSync(new URL('../public/assets/hephzibah-behulah-official.jpg', import.meta.url)));
  assert.equal(readFileSync(new URL('../LICENSE', import.meta.url), 'utf8'), readFileSync(new URL('../simulator/LICENSE', import.meta.url), 'utf8'));
  assert.doesNotMatch(html, /<script[^>]+(?:track\.js|signup\.js|cloudflareinsights)/);
});
test('unconfigured product services fail explicitly without accepting data', async t => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/report-service/api/report`, { method:'POST', body:'synthetic test' });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error.message, /not configured/);
});

test('built home, clean content route and compatibility alias are served as HTML', {skip:!existsSync(new URL('../dist/index.html',import.meta.url))}, async t=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base=`http://127.0.0.1:${server.address().port}`;
 for(const path of ['/','/features','/features.html']){
  const response=await fetch(base+path);assert.equal(response.status,200,path);
  assert.match(response.headers.get('content-type'),/text\/html/);
  assert.match(await response.text(),/foundation-header/);
 }
});
