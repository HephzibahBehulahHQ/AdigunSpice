import {test} from 'node:test';
import assert from 'node:assert/strict';
import {productServerEnvironment} from '../server/accounts/provider-adapter.mjs';
const secret='a'.repeat(72),proof='b'.repeat(72),base='https://adigunspice-fixture.supabase.co';
const configured=extra=>({providerURL:base,publicKey:'test-public',accountSecret:secret,workerProof:proof,...extra});
test('provider adapters use only fixed product RPC names and never expose server credentials as output',async()=>{
 const calls=[];const env=productServerEnvironment(configured({fetcher:async(url,init)=>{
  calls.push({url,init});assert.equal(init.redirect,'error');assert.equal(init.headers.apikey,'test-public');assert.equal(init.headers.Authorization,undefined);const body=JSON.parse(init.body);assert.equal(body.worker_proof,proof);
  return Response.json(url.endsWith('account_rate_limit')?true:{startedAt:1000,expiresAt:241000,serverNow:1001});
 }}));
 assert.deepEqual(await env.ACCOUNT_LIMITER.limit({key:'guest:edge-global'}),{success:true});
 assert.equal((await env.GUEST_TRIALS.claim('c'.repeat(64))).expiresAt,241000);await env.GUEST_TRIALS.read('c'.repeat(64));
 assert.deepEqual(calls.map(c=>c.url),[base+'/rest/v1/rpc/adigunspice_account_rate_limit',base+'/rest/v1/rpc/adigunspice_guest_trial_status',base+'/rest/v1/rpc/adigunspice_guest_trial_status']);
 assert.equal(JSON.parse(calls[1].init.body).allow_start,true);assert.equal(JSON.parse(calls[2].init.body).allow_start,false);
});
test('invalid provider configuration or missing server secret is rejected before any request',()=>{
 for(const extra of [{providerURL:undefined},{providerURL:'http://adigunspice-fixture.supabase.co'},{providerURL:'https://adigunspice-fixture.supabase.co/path'},{providerURL:'https://unexpected.example'},{accountSecret:''},{workerProof:'short'},{publicKey:''}])assert.throws(()=>productServerEnvironment(configured(extra)),/CONFIGURATION_REQUIRED/);
});
test('throttle never interprets non-boolean output as success; provider errors cannot become a local lease',async()=>{
 const env=productServerEnvironment(configured({fetcher:async()=>Response.json('true')}));assert.deepEqual(await env.ACCOUNT_LIMITER.limit({key:'guest:edge-global'}),{success:false});
 const down=productServerEnvironment(configured({fetcher:async()=>Response.json({error:'private-provider-detail'},{status:403})}));await assert.rejects(down.GUEST_TRIALS.claim('c'.repeat(64)),/PRODUCT_ACCOUNT_PROVIDER_UNAVAILABLE/);
});

test('session issuance carries the provider token only to the fixed product registry RPC',async()=>{
 const calls=[];const env=productServerEnvironment(configured({fetcher:async(url,init)=>{calls.push({url,init});return Response.json(null);}}));
 const key='c'.repeat(64);await env.ACCOUNT_SESSIONS.issue(key,'server-provider-token');await env.ACCOUNT_SESSIONS.read(key);await env.ACCOUNT_SESSIONS.revoke(key);
 assert.deepEqual(calls.map(c=>c.url),['issue','read','revoke'].map(verb=>base+'/rest/v1/rpc/adigunspice_'+verb+'_ui_session'));
 assert.equal(calls[0].init.headers.Authorization,'Bearer server-provider-token');
 for(const call of calls.slice(1))assert.equal(call.init.headers.Authorization,undefined);
 for(const call of calls){assert.equal(JSON.parse(call.init.body).session_key,key);assert.equal(JSON.parse(call.init.body).worker_proof,proof);}
});

test('challenge creation, cancellation and atomic completion stay on product RPCs',async()=>{
 const calls=[];const env=productServerEnvironment(configured({fetcher:async(url,init)=>{calls.push({url,init,body:JSON.parse(init.body)});return Response.json(true);}}));
 const key='c'.repeat(64),session='d'.repeat(64);
 await env.ACCOUNT_CHALLENGES.begin(key,'sign-in','fixture@example.test','e'.repeat(64));
 await env.ACCOUNT_CHALLENGES.cancel(key);await env.ACCOUNT_CHALLENGES.finish(key,session,'server-provider-token');
 assert.deepEqual(calls.map(c=>c.url),['begin','cancel','finish'].map(verb=>base+'/rest/v1/rpc/adigunspice_'+verb+'_challenge'));
 assert.equal(calls[0].body.challenge_mode,'sign-in');assert.equal(calls[0].body.password_proof,'e'.repeat(64));
 for(const c of calls){assert.equal(c.body.challenge_key,key);assert.equal(c.body.worker_proof,proof);}
 assert.equal(calls[0].init.headers.Authorization,undefined);assert.equal(calls[1].init.headers.Authorization,undefined);
 assert.equal(calls[2].init.headers.Authorization,'Bearer server-provider-token');assert.equal(calls[2].body.session_key,session);
});
