// Local HTTP-response fixtures only. Never calls GitHub or changes an actual setting.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';import {transitionPagesSource,REPOSITORY,PUBLISHER_BLOB,LEGACY_WORKFLOW,ACTIVE_STATUSES} from './pages-source-operator.mjs';
const head='a'.repeat(40),context={repository:REPOSITORY,event:'workflow_dispatch',ref:'refs/heads/main',sha:head,expectedHead:head};
function fixture(options={}){
 const calls=[];let changed=false,pageReads=0,drainQueries=0;
 const before={build_type:'legacy',cname:'adigunspice.hephzibahbehulah.com',https_enforced:false,source:{branch:'main',path:'/'},...options.before};
 const fetcher=async(url,request)=>{
  const u=new URL(url);calls.push({url,method:request.method,body:request.body});assert.equal(u.origin,'https://api.github.com');assert.equal(request.redirect,'error');
  if(options.deny?.(u,request))return new Response('{}',{status:403});
  let data;
  if(request.method==='PUT'){assert.equal(u.pathname,'/repos/'+REPOSITORY+'/pages');assert.equal(request.body,'{"build_type":"workflow"}');changed=true;return new Response(null,{status:204});}
  assert.equal(request.method,'GET');
  if(u.pathname.endsWith('/git/ref/heads/main'))data={object:{sha:options.headChangedDuringDrain&&drainQueries===ACTIVE_STATUSES.length?'b'.repeat(40):(options.currentMain??head)}};
  else if(u.pathname.includes('/contents/'))data={type:'file',path:'.github/workflows/pages-publication.yml',sha:options.publisher??PUBLISHER_BLOB};
  else if(u.pathname.endsWith('/pages')){pageReads++;data=changed?{...before,build_type:'workflow',...options.after}:{...before,...(pageReads===2?options.rechecked:{})};}
  else if(u.pathname.endsWith('/actions/workflows/'+LEGACY_WORKFLOW+'/runs')){drainQueries++;const status=u.searchParams.get('status');assert.ok(ACTIVE_STATUSES.includes(status));assert.equal(u.searchParams.get('per_page'),'1');const n=options.active===status?1:0;data={total_count:n,workflow_runs:n?[{id:123}]:[]};}
  else throw Error('Unexpected test API route');
  return Response.json(data);
 };
 return{calls,fetcher,puts:()=>calls.filter(c=>c.method==='PUT')};
}
test('valid manual main operation queries every active legacy status, writes only build_type once and preserves CNAME/HTTPS',async()=>{
 const f=fixture(),result=await transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher});assert.equal(f.puts().length,1);assert.deepEqual(result.write,{method:'PUT',body:{build_type:'workflow'}});assert.deepEqual(result.active,Object.fromEntries(ACTIVE_STATUSES.map(s=>[s,0])));assert.equal(result.before.cname,result.after.cname);assert.equal(result.before.https_enforced,result.after.https_enforced);assert.equal(result.published,false);
});
test('repository/event/ref/dispatched SHA and expected-head failures make no HTTP request',async()=>{
 for(const change of [{repository:'another/product'},{event:'push'},{ref:'refs/heads/feature'},{sha:'b'.repeat(40)},{expectedHead:'bad'}]){const f=fixture();await assert.rejects(transitionPagesSource({...context,...change},{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}));assert.equal(f.calls.length,0);}
});
test('missing token has no fallback and performs no request',async()=>{const f=fixture();await assert.rejects(transitionPagesSource(context,{token:'',fetcher:f.fetcher}),/GITHUB_TOKEN/);assert.equal(f.calls.length,0);});
test('stale current main and wrong reviewed publisher blob block before PUT',async()=>{
 for(const options of [{currentMain:'b'.repeat(40)},{publisher:'c'.repeat(40)}]){const f=fixture(options);await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}));assert.equal(f.puts().length,0);}
});
test('unexpected Source/domain/legacy branch or missing HTTPS configuration blocks mutation',async()=>{
 for(const before of [{build_type:'workflow'},{cname:'another.example'},{source:{branch:'other',path:'/'}},{https_enforced:null}]){const f=fixture({before});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}));assert.equal(f.puts().length,0);}
});
test('a newly changed HTTPS flag during the final recheck blocks mutation',async()=>{const f=fixture({rechecked:{https_enforced:true}});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}),/HTTPS changed/);assert.equal(f.puts().length,0);});
test('each active legacy status blocks PUT and all active-status queries still execute',async()=>{
 for(const active of ACTIVE_STATUSES){const f=fixture({active});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}),/not drained/);assert.equal(f.puts().length,0);assert.equal(f.calls.filter(c=>c.url.includes('/runs?status=')).length,ACTIVE_STATUSES.length);}
});
test('a main-head change during parallel legacy drain queries rejects immediately before PUT',async()=>{const f=fixture({headChangedDuringDrain:true});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}),/Current main differs/);assert.equal(f.calls.filter(c=>c.url.includes('/runs?status=')).length,ACTIVE_STATUSES.length);assert.equal(f.puts().length,0);});
test('GET403 fails closed without retries or any PUT',async()=>{const f=fixture({deny:(u,r)=>r.method==='GET'&&u.pathname.endsWith('/pages')});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}),/HTTP 403/);assert.equal(f.puts().length,0);assert.equal(f.calls.filter(c=>c.url.endsWith('/pages')).length,1);});
test('PUT403 is attempted once with no retry, fallback secret or follow-up mutation',async()=>{const f=fixture({deny:(u,r)=>r.method==='PUT'});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}),/HTTP 403/);assert.equal(f.puts().length,1);assert.equal(f.calls.at(-1).method,'PUT');});
test('post-write Source/CNAME/HTTPS mismatch fails without automatic restore or another PUT',async()=>{
 for(const after of [{build_type:'legacy'},{cname:'another.example'},{https_enforced:true}]){const f=fixture({after});await assert.rejects(transitionPagesSource(context,{token:'LOCAL_FIXTURE_ONLY',fetcher:f.fetcher}),/Post-write/);assert.equal(f.puts().length,1);}
});
test('operator is manual-only/minimum-token scope and regressions are wired into existing PR/main validation',()=>{
 const read=name=>fs.readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8'),operator=read('pages-source-operator.yml');assert.match(operator,/workflow_dispatch:/);assert.doesNotMatch(operator,/^  (push|pull_request|schedule|workflow_run|page_build):/m);assert.match(operator,/permissions:\n  contents: read\n  actions: read\n  pages: write/);assert.doesNotMatch(operator,/actions: write|secrets\.|upload-pages|deploy-pages|configure-pages/);
 for(const name of ['publication-boundary.yml','pages-publication.yml'])assert.match(read(name),/scripts\/pages-source-operator\.test\.mjs/);
 const bytes=Buffer.from(read('pages-publication.yml'));assert.equal(createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),PUBLISHER_BLOB);
});
