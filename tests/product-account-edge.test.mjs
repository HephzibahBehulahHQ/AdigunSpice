import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import core from '../server/accounts/account-core.mjs';
import {createEdgeAccountHandler} from '../server/accounts/edge-transport.mjs';
const PRODUCT_ORIGIN='https://adigunspice.test';
const endpoint='https://example.supabase.co/functions/v1/adigunspice-accounts';
const ownerId='ccfb3da3-c917-44ed-b284-e7882f7b0b9a';
const installationId='ffb7a09c-afbe-4c09-9bad-40dc2159e8ee';
function fixture() {
  const leases=new Map(),sessions=new Map(),challenges=new Map();let now=Date.now(),claims=0,reads=0;
  const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-public',ACCOUNT_SECRET:'test-only-encryption-key',ACCOUNT_RPC_PROOF:'test-only-proof',ACCOUNT_LIMITER:{limit:async()=>({success:true})},GUEST_TRIALS:{
    async claim(key){claims++;if(!leases.has(key))leases.set(key,{startedAt:now,expiresAt:now+240000});return {...leases.get(key),serverNow:now};},
    async read(key){reads++;return leases.has(key)?{...leases.get(key),serverNow:now}:null;}}};
  env.ACCOUNT_SESSIONS={
    async issue(key){const record={ownerId,expiresAt:now+8*60*60*1000};sessions.set(key,record);return {...record,serverNow:now};},
    async read(key){const record=sessions.get(key);return record&&record.expiresAt>now?{...record,serverNow:now}:null;},
    async revoke(key){sessions.delete(key);return true;}
  };
  env.ACCOUNT_CHALLENGES={
    async begin(key,mode){if(challenges.has(key))return false;challenges.set(key,{mode});return true;},
    async cancel(key){const record=challenges.get(key);if(record){record.cancelled=true;if(record.sessionKey)sessions.delete(record.sessionKey);}return true;},
    async finish(key,sessionKey,token){const record=challenges.get(key);if(!record||record.cancelled||record.done)return null;
      if(record.mode!=='sign-in'){record.done=true;return {step:record.mode==='register'?'registered':'password-reset'};}
      const active=await env.ACCOUNT_SESSIONS.issue(sessionKey,token);
      if(!active)throw Error('atomic issuance failed');
      record.done=true;record.sessionKey=sessionKey;return active;}
  };
  const handler=createEdgeAccountHandler({core,env,productOrigin:PRODUCT_ORIGIN});
  const post=async(body,origin=PRODUCT_ORIGIN)=>{
    const response=await handler(new Request(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}));
    return {response,data:await response.json()};
  };
  return {env,handler,post,leases,sessions,advance:ms=>{now+=ms;},stats:()=>({claims,reads})};
}
test('public landing/status/preflight never starts a guest trial',async()=>{
  const f=fixture();let r=await f.post({step:'guest'});assert.equal(r.data.trialAvailable,true);assert.equal(r.data.remainingMs,0);assert.deepEqual(f.stats(),{claims:0,reads:0});
  const preflight=await f.handler(new Request(endpoint,{method:'OPTIONS',headers:{Origin:PRODUCT_ORIGIN,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),PRODUCT_ORIGIN);assert.equal(preflight.headers.has('Access-Control-Allow-Credentials'),false);
  assert.equal((await f.handler(new Request(endpoint,{headers:{Origin:PRODUCT_ORIGIN}}))).status,405);assert.deepEqual(f.stats(),{claims:0,reads:0});
});
test('real encrypted trial is exactly240000ms and tabs, reload and expiry never remint the lease',async()=>{
  const f=fixture();const first=await f.post({step:'guest',allowStart:true,installationId});
  assert.equal(first.response.status,200);assert.equal(first.data.expiresAt-first.data.startedAt,240000);assert.equal(first.data.remainingMs,240000);assert.match(first.data.leaseId,/^[a-f0-9]{64}$/);
  assert.match(first.data.ticketUpdates.trial,/^[0-9a-f]{24}\./);assert.equal(first.response.headers.has('Set-Cookie'),false);
  assert.equal(first.response.headers.get('Cache-Control'),'no-store');
  const tickets={trial:first.data.ticketUpdates.trial};f.advance(1);
  const replay=await f.post({step:'guest',allowStart:true,installationId,tickets});assert.equal(replay.data.remainingMs,239999);assert.equal(replay.data.expiresAt,first.data.expiresAt);assert.equal(replay.data.leaseId,first.data.leaseId);
  const otherTab=await f.post({step:'guest',allowStart:true,installationId});assert.equal(otherTab.data.expiresAt,first.data.expiresAt);assert.equal(f.leases.size,1);
  f.advance(239999);
  for(const payload of [{step:'guest',tickets},{step:'guest',tickets,allowStart:true,installationId:'f02f2343-50ab-4492-a83b-88cc832a5244'},{step:'guest',allowStart:true,installationId}]){
    const expired=await f.post(payload);assert.equal(expired.data.remainingMs,0);assert.equal(expired.data.trialAvailable,false);assert.equal(expired.data.expiresAt,first.data.expiresAt);
  }
  assert.equal(f.leases.size,1);
});
test('strict origin, route, envelope and request-size checks do not invoke the account core',async()=>{
  const f=fixture();const calls=[];const handler=createEdgeAccountHandler({productOrigin:PRODUCT_ORIGIN,core:{fetch:async()=>{calls.push(1);throw Error('must not run');}},env:f.env});
  for(const origin of ['https://another-product.example', 'null','']) assert.equal((await handler(new Request(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}))).status,403);
  const request=(body,path=endpoint)=>new Request(path,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body});
  for(const body of ['[]','null','{"step":"guest","provider":"evil"}',JSON.stringify({step:'guest',leaseId:'not-an-access-credential'}),JSON.stringify({step:'guest',tickets:{session:'fake'}}),JSON.stringify({step:'guest',tickets:{another:'fake'}}),JSON.stringify({step:'guest',password:'x'.repeat(17000)})])assert.equal((await handler(request(body))).status,400);
  assert.equal((await handler(request('{}',endpoint+'?token=forbidden'))).status,404);assert.equal(calls.length,0);
});
test('missing store, invalid DB deadlines and unavailable throttle fail closed without local trial fallback',async()=>{
  const f=fixture();delete f.env.GUEST_TRIALS;assert.equal((await f.post({step:'guest',allowStart:true,installationId})).response.status,503);
  const g=fixture();g.env.GUEST_TRIALS.claim=async()=>({startedAt:1000,expiresAt:240999,serverNow:1000});assert.equal((await g.post({step:'guest',allowStart:true,installationId})).response.status,503);
  const h=fixture();h.env.ACCOUNT_LIMITER.limit=async()=>({success:false});assert.equal((await h.post({step:'guest',allowStart:true,installationId})).response.status,429);assert.equal(h.leases.size,0);
});
test('syntactically valid forged encrypted ticket cannot create a fresh trial',async()=>{
  const f=fixture();const bad='00'.repeat(12)+'.'+'00'.repeat(32);const r=await f.post({step:'guest',allowStart:true,installationId,tickets:{trial:bad}});assert.equal(r.data.remainingMs,0);assert.equal(r.data.trialAvailable,false);assert.equal(f.leases.size,0);
});
test('native product password plus email verification issues a real session; it overrides expired guest and signout revokes replay and clears session/challenge tickets',async()=>{
  const f=fixture();const first=await f.post({step:'guest',allowStart:true,installationId});f.advance(240000);let sends=0,checks=0;
  const stub=mock.method(globalThis,'fetch',async(url,init)=>{
    const payload=JSON.parse(init.body);
    if(url.pathname==='/auth/v1/otp'){sends++;return Response.json({});}
    if(url.pathname==='/auth/v1/verify')return Response.json({access_token:'synthetic-provider-access',refresh_token:'synthetic-refresh',user:{id:ownerId,email:'synthetic@example.test',email_confirmed_at:'2026-01-01'}});
    assert.equal(url.hostname,'example.supabase.co');assert.ok(url.pathname.startsWith('/rest/v1/rpc/adigunspice_'));assert.equal(payload.worker_proof,'test-only-proof');checks++;return Response.json(true);
  });
  try{
    const begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'});assert.equal(begin.data.step,'verify');
    const verified=await f.post({step:'verify',code:'123456',tickets:{challenge:begin.data.ticketUpdates.challenge}});assert.equal(verified.data.step,'signed-in');assert.equal(verified.data.ticketUpdates.challenge,null);assert.ok(verified.data.ticketUpdates.session);assert.equal(verified.data.expiresAt-verified.data.serverNow,8*60*60*1000);assert.equal(verified.data.remainingMs,8*60*60*1000);
    const tickets={session:verified.data.ticketUpdates.session,trial:first.data.ticketUpdates.trial};const active=await f.post({step:'guest',tickets});assert.equal(active.data.step,'signed-in');assert.ok(active.data.remainingMs>240000);
    const out=await f.post({step:'sign-out',tickets});assert.deepEqual(out.data.ticketUpdates,{session:null,challenge:null});assert.equal(verified.data.ownerId,ownerId);
    const replay=await f.post({step:'guest',tickets});assert.equal(replay.data.step,'guest');assert.equal(replay.data.remainingMs,0);assert.equal(f.sessions.size,0);assert.equal(sends,1);assert.equal(checks,1);
    // No requests left this process; all provider responses above are explicit fixtures.
  }finally{stub.mock.restore();}
});

async function withSignedSession(run) {
 const f=fixture();
 const stub=mock.method(globalThis,'fetch',async(url)=>{
  if(url.pathname==='/auth/v1/verify')return Response.json({access_token:'fixture-access',refresh_token:'fixture-refresh',user:{id:ownerId,email:'synthetic@example.test',email_confirmed_at:'2026-01-01'}});
  return Response.json(url.pathname==='/auth/v1/otp'?{}:true);
 });
 try {
  const begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'});
  const verify=()=>f.post({step:'verify',code:'123456',tickets:{challenge:begin.data.ticketUpdates.challenge}});
  await run(f,verify);
 } finally {stub.mock.restore();}
}
test('session registry failure cannot acknowledge signout or authorize a cookie offline',async()=>{
 await withSignedSession(async(f,verify)=>{
  const signed=await verify();const tickets={session:signed.data.ticketUpdates.session};
  f.env.ACCOUNT_SESSIONS.revoke=async()=>{throw Error('database offline');};
  const out=await f.post({step:'sign-out',tickets});assert.equal(out.response.status,503);assert.equal(out.data.step,undefined);
  f.env.ACCOUNT_SESSIONS.read=async()=>{throw Error('database offline');};
  assert.equal((await f.post({step:'guest',tickets})).response.status,503);
 });
});
test('registry absence, malformed reply and wrong owner fail closed on session issuance',async()=>{
 for(const failure of ['absent','null','owner','deadline'])await withSignedSession(async(f,verify)=>{
  if(failure==='absent')delete f.env.ACCOUNT_SESSIONS;
  else f.env.ACCOUNT_SESSIONS.issue=async()=>failure==='null'?null:{ownerId:failure==='owner'?'f8eceeb2-a491-4a14-87da-f044825ed315':ownerId,serverNow:1000,expiresAt:failure==='deadline'?1001.1:2000};
  const result=await verify();assert.equal(result.response.status,503);assert.equal(result.data.ticketUpdates.session,undefined);
 });
});
test('registry owner/deadline mismatches cannot validate a copied encrypted session',async()=>{
 await withSignedSession(async(f,verify)=>{
  const signed=await verify();const tickets={session:signed.data.ticketUpdates.session};
  for(const field of ['ownerId','expiresAt']){
   const record=[...f.sessions.values()][0];const altered={...record,[field]:field==='ownerId'?'f8eceeb2-a491-4a14-87da-f044825ed315':record.expiresAt-1};
   f.env.ACCOUNT_SESSIONS.read=async()=>({...altered,serverNow:signed.data.serverNow});
   assert.equal((await f.post({step:'guest',tickets})).response.status,503);
  }
 });
});
test('expired registry session cannot grant access even when its encrypted ticket remains intact',async()=>{
 await withSignedSession(async(f,verify)=>{
  const signed=await verify();f.advance(8*60*60*1000);
  const expired=await f.post({step:'guest',tickets:{session:signed.data.ticketUpdates.session}});
  assert.equal(expired.data.step,'guest');assert.equal(expired.data.remainingMs,0);
 });
});

test('session status returns only public identity and deadline fields from the registry',async()=>{
 await withSignedSession(async(f,verify)=>{
  const signed=await verify();const record=[...f.sessions.values()][0];
  f.env.ACCOUNT_SESSIONS.read=async()=>({...record,serverNow:signed.data.serverNow,privateProviderToken:'must-not-leak'});
  const status=await f.post({step:'guest',tickets:{session:signed.data.ticketUpdates.session}});
  assert.equal(status.data.step,'signed-in');assert.equal(status.data.ownerId,ownerId);
  assert.equal(status.data.privateProviderToken,undefined);
 });
});

test('logout cancels pending verification and a completed challenge cannot issue twice',async()=>{
 const f=fixture();let release,entered;
 const waiting=new Promise(resolve=>{entered=resolve;});
 const stub=mock.method(globalThis,'fetch',async(url)=>{
  if(url.pathname==='/auth/v1/verify'){entered();await new Promise(resolve=>{release=resolve;});return Response.json({access_token:'fixture-access',refresh_token:'fixture-refresh',user:{id:ownerId,email:'synthetic@example.test',email_confirmed_at:'2026-01-01'}});}
  return Response.json(url.pathname==='/auth/v1/otp'?{}:true);
 });
 try{
  const begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'});
  const tickets={challenge:begin.data.ticketUpdates.challenge};
  const pending=f.post({step:'verify',code:'123456',tickets});await waiting;
  assert.equal((await f.post({step:'sign-out',tickets})).data.step,'signed-out');release();
  const late=await pending;assert.equal(late.response.status,401);assert.equal(late.data.ticketUpdates.session,undefined);assert.equal(f.sessions.size,0);
 }finally{release?.();stub.mock.restore();}
 await withSignedSession(async(f,verify)=>{
  assert.equal((await verify()).data.step,'signed-in');assert.equal((await verify()).response.status,401);assert.equal(f.sessions.size,1);
 });
});
test('logout with the original challenge revokes a session from a late reply',async()=>{
 const f=fixture();const stub=mock.method(globalThis,'fetch',async(url)=>url.pathname==='/auth/v1/verify'?Response.json({access_token:'fixture-access',refresh_token:'fixture-refresh',user:{id:ownerId,email:'synthetic@example.test',email_confirmed_at:'2026-01-01'}}):Response.json(url.pathname==='/auth/v1/otp'?{}:true));
 try{
  const begin=await f.post({step:'begin',mode:'sign-in',email:'synthetic@example.test',password:'Only synthetic product password'});
  const tickets={challenge:begin.data.ticketUpdates.challenge};const signed=await f.post({step:'verify',code:'123456',tickets});
  assert.equal((await f.post({step:'sign-out',tickets})).data.step,'signed-out');
  const replay=await f.post({step:'guest',tickets:{session:signed.data.ticketUpdates.session}});assert.equal(replay.data.step,'guest');assert.equal(replay.data.remainingMs,0);
  f.env.ACCOUNT_CHALLENGES.cancel=async()=>false;
  assert.equal((await f.post({step:'sign-out',tickets})).response.status,503);
 }finally{stub.mock.restore();}
});
