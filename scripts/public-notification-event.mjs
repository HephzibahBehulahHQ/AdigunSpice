// GitHub control-plane notification eligibility. No product runtime or setting writes.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
export const PRODUCT_REPOSITORY='HephzibahBehulahHQ/AdigunSpice';
export const OWNED_PUBLISHER='Verified AdigunSpice Pages publication';
export function eligibleNotificationEvent({repository,event,payload}){
 if(repository!==PRODUCT_REPOSITORY||payload?.repository?.full_name!==repository)return false;
 if(event==='page_build')return payload.build?.status==='built';
 if(event==='workflow_run'){
  const r=payload.workflow_run;
  return r?.name===OWNED_PUBLISHER&&r.conclusion==='success'&&r.head_repository?.full_name===repository&&r.head_branch==='main'&&['push','workflow_dispatch'].includes(r.event)&&Number.isSafeInteger(r.id)&&r.id>0;
 }
 return event==='release'||event==='workflow_dispatch';
}
export function notificationDecision(input){
 if(!eligibleNotificationEvent(input)||input.pages?.cname!=='adigunspice.hephzibahbehulah.com')return false;
 if(input.event==='page_build')return input.pages.build_type==='legacy';
 if(input.event==='workflow_run')return input.pages.build_type==='workflow'&&Array.isArray(input.jobs)&&input.jobs.some(j=>j.name==='deploy'&&j.conclusion==='success');
 return ['legacy','workflow'].includes(input.pages.build_type);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const input={repository:process.env.GITHUB_REPOSITORY,event:process.env.GITHUB_EVENT_NAME,payload:JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH))};
 let send=false;
 if(eligibleNotificationEvent(input)){
  const get=endpoint=>JSON.parse(execFileSync('gh',['api',endpoint],{encoding:'utf8',timeout:15000,maxBuffer:4*1024*1024}));
  input.pages=get('repos/'+input.repository+'/pages');
  if(input.event==='workflow_run'&&input.pages.build_type==='workflow')input.jobs=get('repos/'+input.repository+'/actions/runs/'+input.payload.workflow_run.id+'/jobs?per_page=100').jobs;
  send=notificationDecision(input);
 }
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'send='+String(send)+'\n');
 if(!send)console.log('No matching successful production publication in the current Pages mode; no notification is sent.');
}
