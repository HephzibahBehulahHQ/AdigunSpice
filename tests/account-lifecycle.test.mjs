import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountLifecycle} from '../simulator/ui/src/accounts/lifecycle.ts';
const id='c4247bb6-bced-48fd-914d-c75c99c39c07';
const guest=(serverNow=1000)=>({step:'guest',startedAt:1000,expiresAt:241000,serverNow,remainingMs:241000-serverNow,leaseId:'a'.repeat(64),trialAvailable:false});
const signed=()=>({step:'signed-in',serverNow:1000,expiresAt:100000,remainingMs:99000});
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function setup(request,identity=async()=>id){
 let clock=0,next=0;const timers=new Map();const calls=[];
 const lifecycle=createAccountLifecycle({request:body=>{calls.push(body);return request(body);},installationId:identity,now:()=>clock,
  schedule:(fn,delay)=>{const key=++next;timers.set(key,{fn,at:clock+delay});return key;},cancel:key=>timers.delete(key)});
 return {lifecycle,calls,advance(ms,fire=true){clock+=ms;if(fire)for(const [key,timer] of [...timers])if(timer.at<=clock){timers.delete(key);timer.fn();}},timerCount:()=>timers.size};
}
test('landing/status never starts a lease or creates an installation identity; only Studio entry starts it',async()=>{
 let identities=0;const x=setup(async body=>body.allowStart?guest():{step:'guest',remainingMs:0,trialAvailable:true},async()=>{identities++;return id;});
 await x.lifecycle.checkStatus();assert.equal(identities,0);assert.equal(x.lifecycle.state().allowed,false);
 assert.deepEqual(x.calls,[{step:'guest',allowStart:false}]);
 await x.lifecycle.setStudio(true);await x.lifecycle.setStudio(true);
 assert.equal(identities,1);assert.deepEqual(x.calls[1],{step:'guest',allowStart:true,installationId:id});
 assert.equal(x.calls.length,2);assert.equal(x.lifecycle.state().allowed,true);
});
test('request latency and repeated replies cannot extend a guest lease; background timer delay cannot authorize completion',async()=>{
 const pending=deferred();const x=setup(()=>pending.promise);
 const request=x.lifecycle.setStudio(true);await Promise.resolve();x.advance(400);pending.resolve(guest());await request;
 assert.equal(x.lifecycle.state().remainingMs,239600);
 const fence=x.lifecycle.completionFence();x.advance(10000);await x.lifecycle.checkStatus();
 assert.equal(x.lifecycle.state().remainingMs,229600);assert.equal(fence(),true);
 x.advance(229600,false);assert.equal(fence(),false);assert.equal(x.lifecycle.state().allowed,false);
});
test('leaving during installation-ID creation prevents a late trial-start request',async()=>{
 const identity=deferred();const x=setup(async()=>guest(),()=>identity.promise);
 const entering=x.lifecycle.setStudio(true);await x.lifecycle.setStudio(false);identity.resolve(id);await entering;
 assert.deepEqual(x.calls,[]);assert.equal(x.lifecycle.state().studio,false);assert.equal(x.lifecycle.state().allowed,false);
});
test('signout revokes immediately, fences late verification, and remains locked on transport failure',async()=>{
 const verification=deferred(),logout=deferred();const x=setup(body=>body.step==='verify'?verification.promise:body.step==='sign-out'?logout.promise:Promise.resolve(guest()));
 await x.lifecycle.setStudio(true);const fence=x.lifecycle.completionFence();
 const login=x.lifecycle.authenticate({step:'verify',code:'123456'});const out=x.lifecycle.signOut();
 assert.equal(x.lifecycle.state().allowed,false);assert.equal(fence(),false);
 verification.resolve(signed());assert.equal(await login,undefined);assert.equal(x.lifecycle.state().allowed,false);
 logout.reject(Error('offline'));await out;assert.equal(x.lifecycle.state().phase,'unavailable');assert.equal(x.timerCount(),0);
});
test('late status cannot replace a newer signed-in grant and expiry invalidates pending account work',async()=>{
 const old=deferred();let count=0;const x=setup(body=>body.step==='verify'?Promise.resolve(signed()):++count===1?Promise.resolve(guest()):old.promise);
 await x.lifecycle.setStudio(true);const guestFence=x.lifecycle.completionFence();const status=x.lifecycle.checkStatus();
 await x.lifecycle.authenticate({step:'verify',code:'123456'});assert.equal(guestFence(),false);
 const accountFence=x.lifecycle.completionFence();old.resolve(guest());await status;
 assert.equal(x.lifecycle.state().phase,'signed-in');assert.equal(accountFence(),true);
 x.advance(99000);assert.equal(accountFence(),false);
});
test('invalid lease data, missing installation ID and unavailable status fail closed',async()=>{
 for(const response of [null,[],{...guest(),expiresAt:241001},{...guest(),remainingMs:240001},{...guest(),leaseId:'forged'},{...guest(),serverNow:999,remainingMs:240001}]){
  const x=setup(async()=>response);await x.lifecycle.setStudio(true);assert.equal(x.lifecycle.state().allowed,false);assert.equal(x.lifecycle.state().phase,'unavailable');
 }
 const x=setup(async()=>guest(),async()=>{throw Error('storage denied');});await x.lifecycle.setStudio(true);assert.deepEqual(x.calls,[]);assert.equal(x.lifecycle.state().allowed,false);
});
test('an expired or disposed lifecycle cannot apply pending responses or retain scheduled callbacks',async()=>{
 const pending=deferred();const x=setup(()=>pending.promise);const request=x.lifecycle.setStudio(true);await Promise.resolve();
 x.lifecycle.dispose();pending.resolve(guest());await request;
 assert.equal(x.lifecycle.state().allowed,false);assert.equal(x.timerCount(),0);assert.throws(()=>x.lifecycle.subscribe(()=>{}),/DISPOSED/);
});
test('a late authentication error after signout is discarded rather than reopening the previous account flow',async()=>{
 const old=deferred();const x=setup(body=>body.step==='begin'?old.promise:Promise.resolve({step:'signed-out'}));
 const request=x.lifecycle.authenticate({step:'begin',mode:'sign-in',email:'fixture@example.test',password:'fixture-password'});
 await x.lifecycle.signOut();old.reject(Error('obsolete provider failure'));
 assert.equal(await request,undefined);assert.equal(x.lifecycle.state().phase,'locked');
});
test('leaving and returning to Studio cannot pause or restart a running lease',async()=>{
 const x=setup(async()=>guest());await x.lifecycle.setStudio(true);
 const fence=x.lifecycle.completionFence();await x.lifecycle.setStudio(false);x.advance(60000);
 await x.lifecycle.setStudio(true);
 assert.equal(x.lifecycle.state().remainingMs,180000);assert.equal(fence(),true);
 x.advance(180000);assert.equal(fence(),false);assert.equal(x.lifecycle.state().allowed,false);
});
