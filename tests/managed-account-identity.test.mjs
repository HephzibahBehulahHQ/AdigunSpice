import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import core from '../supabase/functions/adigunspice-accounts/account-core.mjs';
import {createEdgeAccountHandler,PRODUCT_ORIGIN} from '../supabase/functions/adigunspice-accounts/edge-transport.mjs';
import {productServerEnvironment} from '../supabase/functions/adigunspice-accounts/provider-adapter.mjs';
import {createSpiceAccount} from '../assets/spice-account-client.mjs';
const endpoint='https://fqcbfnktdvqojyezxeis.supabase.co/functions/v1/adigunspice-accounts';
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
function fixture(){
 const sessions=new Map(),stats={mail:0,verifySession:0};let override;
 const env={SUPABASE_URL:'https://fqcbfnktdvqojyezxeis.supabase.co',SUPABASE_PUBLISHABLE_KEY:'fixture-public',ACCOUNT_SECRET:'fixture-only-spice-key',ACCOUNT_RPC_PROOF:'fixture-only-proof',ACCOUNT_LIMITER:{limit:async()=>({success:true})},GUEST_TRIALS:{read:async()=>null,claim:async()=>{throw Error('must not start trial')}},PRODUCT_SESSIONS:{sessionAuthority:async()=>({serverNow:Date.now(),expiresAt:Date.now()+3600000}),authority:async id=>sessions.has(id)?{userId:sessions.get(id).owner,expiresAt:sessions.get(id).expiresAt,serverNow:Date.now()}:null,issue:async(id,expiresAt)=>{sessions.set(id,{owner:a,expiresAt});return true},active:async id=>(sessions.get(id)?.expiresAt??0)>Date.now(),owner:async id=>override===undefined?sessions.get(id)?.owner??null:override,revoke:async id=>{sessions.delete(id);return true}}};
 const handler=createEdgeAccountHandler({core,env});
 const post=async body=>{const response=await handler(new Request(endpoint,{method:'POST',headers:{Origin:PRODUCT_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(body)}));return {response,data:await response.json()}};
 const provider=()=>mock.method(globalThis,'fetch',async url=>{const path=new URL(url).pathname;if(path==='/auth/v1/otp'){stats.mail++;return Response.json({})}if(path==='/auth/v1/verify')return Response.json({access_token:'fixture-server-access',refresh_token:'fixture-server-refresh',user:{id:a,email:'fixture@example.invalid',email_confirmed_at:'2026-01-01'}});if(path.endsWith('verify_product_session'))stats.verifySession++;return Response.json(true)});
 const verify=async mode=>{const start=await post({step:'begin',mode,email:'fixture@example.invalid',password:'An independent product password'});return post({step:'verify',code:'123456',tickets:{challenge:start.data.ticketUpdates.challenge}})};
 return {env,sessions,post,provider,verify,stats,override:value=>{override=value}};
}

test('registration does not issue a ticket and separate sign-in requires another email code',async()=>{
 const f=fixture(),stub=f.provider();try{
  const registered=await f.verify('register');assert.equal(registered.data.step,'registered');assert.equal(f.sessions.size,0);assert.equal(f.stats.verifySession,0);assert.equal(f.stats.mail,1);assert.equal(registered.data.ticketUpdates.session,undefined);
  const signed=await f.verify('sign-in');assert.equal(signed.data.step,'signed-in');assert.equal(signed.data.userId,a);assert.equal(signed.data.privateIdentityReady,true);assert.equal(f.stats.verifySession,1);assert.equal(f.stats.mail,2);assert.equal(f.sessions.size,1);
 }finally{stub.mock.restore()}
});

test('legacy encrypted UUID tickets resolve authoritative owner without renewal or a new trial',async()=>{
 const f=fixture(),id='cccccccc-cccc-4ccc-8ccc-cccccccccccc',expiresAt=Date.now()+60000;
 f.sessions.set(id,{owner:a,expiresAt});
 // Actual legacy envelope interoperability with a deliberately synthetic test key.
 const bytes=new TextEncoder(),key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bytes.encode('adigunspice:challenge:'+f.env.ACCOUNT_SECRET)),'AES-GCM',false,['encrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes.encode(JSON.stringify({kind:'session',id,expiresAt})));
 const hex=value=>Buffer.from(value).toString('hex'),ticket=hex(iv)+'.'+hex(encrypted);
 const result=await f.post({step:'guest',allowStart:false,tickets:{session:ticket}});
 assert.equal(result.data.step,'signed-in');assert.equal(result.data.userId,a);assert.equal(result.data.expiresAt,expiresAt);assert.equal(result.data.ticketUpdates.session,undefined);assert.equal(f.sessions.size,1);
});

test('missing owner service fails unavailable and mismatched or revoked owner never adopts another account',async()=>{
 const f=fixture(),stub=f.provider();try{
  const signed=await f.verify('sign-in'),tickets={session:signed.data.ticketUpdates.session};
  f.override(b);let result=await f.post({step:'guest',allowStart:false,tickets});assert.equal(result.data.step,'guest');assert.equal(result.data.userId,undefined);assert.equal(result.data.remainingMs,0);
  f.override(null);result=await f.post({step:'guest',allowStart:false,tickets});assert.equal(result.data.step,'guest');assert.equal(result.data.userId,undefined);
  delete f.env.PRODUCT_SESSIONS.owner;result=await f.post({step:'guest',allowStart:false,tickets});assert.equal(result.response.status,503);assert.equal(result.data.error,'account-unavailable');
 }finally{stub.mock.restore()}
});

test('browser client refuses identity-less or malformed member responses before saving a new ticket',async()=>{
 const ticket='a'.repeat(24)+'.'+'b'.repeat(64),saved=new Map([['adigunspice.account.session.v1',ticket]]);
 for(const body of [{privateIdentityReady:false,userId:a},{privateIdentityReady:true,userId:'typed-name'}]){
  let requests=0;const client=createSpiceAccount({storage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},fetcher:async(_url,init)=>{requests++;const sent=JSON.parse(init.body);assert.equal(sent.step,'guest');assert.equal(sent.allowStart,false);assert.equal(sent.email,undefined);return Response.json({step:'signed-in',expiresAt:Date.now()+60000,serverNow:Date.now(),remainingMs:59000,ticketUpdates:{session:ticket},...body})}});
  await assert.rejects(client.status(),/account-unavailable/);assert.equal(saved.get('adigunspice.account.session.v1'),ticket);assert.equal(requests,1);
 }
});

test('owner lookup uses only the fixed Spice RPC and server proof without a provider bearer header',async()=>{
 const calls=[],proof='f'.repeat(72);const env=productServerEnvironment({providerURL:'https://fqcbfnktdvqojyezxeis.supabase.co',publicKey:'fixture-public',accountSecret:'e'.repeat(72),workerProof:proof,fetcher:async(url,init)=>{calls.push({url,init});return Response.json(a)}});
 assert.equal(await env.PRODUCT_SESSIONS.owner('cccccccc-cccc-4ccc-8ccc-cccccccccccc'),a);assert.equal(calls.length,1);assert.equal(calls[0].url,'https://fqcbfnktdvqojyezxeis.supabase.co/rest/v1/rpc/adigunspice_account_ticket_owner');assert.equal(calls[0].init.headers.Authorization,undefined);assert.equal(JSON.parse(calls[0].init.body).worker_proof,proof);assert.equal(calls[0].init.redirect,'error');
});


test('client refuses expired, inconsistent or extended member deadlines despite a valid owner UUID',async()=>{
 const ticket='a'.repeat(24)+'.'+'b'.repeat(64),now=Date.now();
 for(const deadlines of [{expiresAt:now,serverNow:now,remainingMs:0},{expiresAt:now+60000,serverNow:now,remainingMs:60001},{expiresAt:now+30000000,serverNow:now,remainingMs:30000000}]){
  const client=createSpiceAccount({storage:{getItem:()=>ticket,setItem:()=>assert.fail('invalid member must not be stored'),removeItem:()=>{}},fetcher:async()=>Response.json({step:'signed-in',userId:a,privateIdentityReady:true,ticketUpdates:{session:ticket},...deadlines})});
  await assert.rejects(client.status(),/account-unavailable/);
 }
});


test('a member deadline that expires during the request is not adopted',async()=>{
 const ticket='a'.repeat(24)+'.'+'b'.repeat(64),now=Date.now();
 const client=createSpiceAccount({storage:{getItem:()=>ticket,setItem:()=>assert.fail('expired session must not be stored'),removeItem:()=>{}},fetcher:async()=>{await new Promise(resolve=>setTimeout(resolve,20));return Response.json({step:'signed-in',userId:a,privateIdentityReady:true,serverNow:now,expiresAt:now+1,remainingMs:1,ticketUpdates:{session:ticket}})}});
 await assert.rejects(client.status(),/account-unavailable/);
});


test('provider authority caps new and restored leases without renewing ticket rows',async()=>{
 const f=fixture(),stub=f.provider();try{
  f.env.PRODUCT_SESSIONS.sessionAuthority=async()=>({serverNow:Date.now(),expiresAt:Date.now()+45000});
  const signed=await f.verify('sign-in');assert.equal(signed.data.step,'signed-in');assert.ok(signed.data.remainingMs<=45000);
  const snapshot=JSON.stringify([...f.sessions]);
  f.env.PRODUCT_SESSIONS.authority=async id=>({userId:a,serverNow:Date.now(),expiresAt:Math.min(f.sessions.get(id).expiresAt,Date.now()+15000)});
  const restored=await f.post({step:'guest',allowStart:false,tickets:{session:signed.data.ticketUpdates.session}});
  assert.equal(restored.data.step,'signed-in');assert.ok(restored.data.remainingMs<=15000);assert.equal(JSON.stringify([...f.sessions]),snapshot);assert.equal(restored.data.ticketUpdates.session,undefined);
  f.env.PRODUCT_SESSIONS.sessionAuthority=async()=>({serverNow:Date.now(),expiresAt:Date.now()+9*3600000});
  const denied=await f.verify('sign-in');assert.equal(denied.response.status,503);assert.equal(f.sessions.size,1,'malformed provider lease never issues');
 }finally{stub.mock.restore()}
});
