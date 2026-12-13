// Manual GitHub control-plane operation only. Never uploads, deploys or touches a provider.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
export const REPOSITORY='HephzibahBehulahHQ/AdigunSpice';
export const PUBLISHER_BLOB='f6ce855e18dde10279bb85984554febc416e22db';
export const LEGACY_WORKFLOW=451331316;
export const ACTIVE_STATUSES=['requested','queued','pending','waiting','in_progress'];
const CNAME='adigunspice.hephzibahbehulah.com';
function localGuard(c){if(c.repository!==REPOSITORY||c.event!=='workflow_dispatch'||c.ref!=='refs/heads/main'||!/^[a-f0-9]{40}$/.test(c.expectedHead??'')||c.sha!==c.expectedHead)throw Error('Exact repository/manual/main/reviewed-head guard failed');}
function legacy(p){if(p?.build_type!=='legacy'||p.cname!==CNAME||p.source?.branch!=='main'||p.source?.path!=='/'||typeof p.https_enforced!=='boolean')throw Error('Existing canonical legacy Pages configuration differs');}
export async function transitionPagesSource(context,{token,fetcher=fetch}={}){
 localGuard(context);if(typeof token!=='string'||!token)throw Error('Repository GITHUB_TOKEN is unavailable');
 const prefix='/repos/'+REPOSITORY;
 const request=async(method,resource,body)=>{
  if(!resource.startsWith(prefix+'/')||!['GET','PUT'].includes(method)||(method==='PUT'&&(resource!==prefix+'/pages'||body!=='{"build_type":"workflow"}')))throw Error('Unapproved operation');
  const response=await fetcher('https://api.github.com'+resource,{method,redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'AdigunSpice-reviewed-pages-source-operator',...(body?{'Content-Type':'application/json'}:{})},...(body?{body}:{})});
  if(!response.ok)throw Error('GitHub '+method+' '+resource+' denied/failed with HTTP '+response.status+'; stopped without retries or credential fallback');
  return response.status===204?null:response.json();
 };
 const currentMain=async()=>{const r=await request('GET',prefix+'/git/ref/heads/main');if(r?.object?.sha!==context.expectedHead)throw Error('Current main differs from reviewed head');};
 await currentMain();
 const publisher=await request('GET',prefix+'/contents/.github/workflows/pages-publication.yml?ref='+context.expectedHead);
 if(publisher?.type!=='file'||publisher.path!=='.github/workflows/pages-publication.yml'||publisher.sha!==PUBLISHER_BLOB)throw Error('Reviewed publisher Git blob differs');
 const before=await request('GET',prefix+'/pages');legacy(before);
 // Recheck source/config immediately before the complete active-status drain check.
 await currentMain();const rechecked=await request('GET',prefix+'/pages');legacy(rechecked);
 if(rechecked.https_enforced!==before.https_enforced)throw Error('HTTPS changed before the operation');
 const statuses=await Promise.all(ACTIVE_STATUSES.map(async status=>{
  const result=await request('GET',prefix+'/actions/workflows/'+LEGACY_WORKFLOW+'/runs?status='+status+'&per_page=1');
  if(!Number.isSafeInteger(result?.total_count)||result.total_count<0||!Array.isArray(result.workflow_runs))throw Error('Invalid legacy workflow status response');
  return{status,count:result.total_count,rows:result.workflow_runs.length};
 }));
 if(statuses.some(s=>s.count!==0||s.rows!==0))throw Error('Legacy workflows have not drained: '+statuses.map(s=>s.status+'='+s.count).join(','));
 await currentMain(); // Reject a head change during the parallel drain queries.
 await request('PUT',prefix+'/pages','{"build_type":"workflow"}');
 const after=await request('GET',prefix+'/pages');
 if(after?.build_type!=='workflow'||after.cname!==before.cname||after.https_enforced!==before.https_enforced)throw Error('Post-write Source/CNAME/HTTPS verification failed; no further write attempted');
 return{repository:REPOSITORY,head:context.expectedHead,publisherBlob:PUBLISHER_BLOB,legacyWorkflow:LEGACY_WORKFLOW,active:Object.fromEntries(statuses.map(s=>[s.status,s.count])),write:{method:'PUT',body:{build_type:'workflow'}},before:{build_type:before.build_type,cname:before.cname,https_enforced:before.https_enforced},after:{build_type:after.build_type,cname:after.cname,https_enforced:after.https_enforced},published:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const result=await transitionPagesSource({repository:process.env.GITHUB_REPOSITORY,event:process.env.GITHUB_EVENT_NAME,ref:process.env.GITHUB_REF,sha:process.env.GITHUB_SHA,expectedHead:process.env.EXPECTED_HEAD},{token:process.env.GH_TOKEN});
  const text=JSON.stringify(result);console.log(text);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'Pages Source-only operation verified; no publication was performed.\n\n```json\n'+text+'\n```\n');
 }catch(error){console.error('Pages Source operator stopped: '+error.message);process.exitCode=1;}
}
