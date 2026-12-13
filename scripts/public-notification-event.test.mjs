// Explicit local GitHub-event fixtures, never sender/delivery proof.
import test from 'node:test';import assert from 'node:assert/strict';import {PRODUCT_REPOSITORY,OWNED_PUBLISHER,notificationDecision} from './public-notification-event.mjs';
const base={repository:PRODUCT_REPOSITORY,pages:{cname:'adigunspice.hephzibahbehulah.com',build_type:'workflow'},event:'workflow_run',payload:{repository:{full_name:PRODUCT_REPOSITORY},workflow_run:{id:123,name:OWNED_PUBLISHER,conclusion:'success',head_repository:{full_name:PRODUCT_REPOSITORY},head_branch:'main',event:'push'}},jobs:[{name:'stage',conclusion:'success'},{name:'deploy',conclusion:'success'}]};
test('owned actual deploy success qualifies but validation-only/skipped/failed deploys do not',()=>{
 assert.equal(notificationDecision(base),true);
 for(const jobs of [[{name:'stage',conclusion:'success'},{name:'deploy',conclusion:'skipped'}],[{name:'deploy',conclusion:'failure'}],[]])assert.equal(notificationDecision({...base,jobs}),false);
 assert.equal(notificationDecision({...base,pages:{...base.pages,build_type:'legacy'}}),false);
});
test('failed, preview, wrong-workflow and foreign-repository workflow events cannot notify',()=>{
 for(const change of [{conclusion:'failure'},{head_branch:'feature'},{name:'Validate Spice public artifact boundary'},{event:'pull_request'},{head_repository:{full_name:'someone/fork'}}])assert.equal(notificationDecision({...base,payload:{...base.payload,workflow_run:{...base.payload.workflow_run,...change}}}),false);
 assert.equal(notificationDecision({...base,repository:'another/product'}),false);
});
test('Pages-built events qualify only for the same repository in legacy mode',()=>{
 const event={...base,event:'page_build',pages:{...base.pages,build_type:'legacy'},payload:{repository:{full_name:PRODUCT_REPOSITORY},build:{status:'built'}}};assert.equal(notificationDecision(event),true);
 assert.equal(notificationDecision({...event,pages:base.pages}),false);assert.equal(notificationDecision({...event,payload:{...event.payload,build:{status:'errored'}}}),false);
 assert.equal(notificationDecision({...event,payload:{...event.payload,repository:{full_name:'someone/fork'}}}),false);
});
test('approved manual/release refresh stays available while unknown mode/domain fails closed',()=>{
 for(const event of ['workflow_dispatch','release'])assert.equal(notificationDecision({...base,event}),true);
 assert.equal(notificationDecision({...base,pages:{...base.pages,cname:'another.example'}}),false);assert.equal(notificationDecision({...base,event:'workflow_dispatch',pages:{...base.pages,build_type:'unknown'}}),false);
});
