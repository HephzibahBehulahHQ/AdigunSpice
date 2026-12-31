import {restorePreinstall,installedDigest} from './install-inventory.mjs';
import {restoreSearchMetadata} from './search-metadata-inventory.mjs';
import {restoreReviewedAccountAssets} from './account-review-inventory.mjs';
import {restoreReviewedCinema,manifestDigest} from './cinematic-review-inventory.mjs';
// Independent inventory/hash and actual generic-loopback privacy checks; never a publisher.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const digest=b=>createHash('sha256').update(b).digest('hex');
function inventory(root,dir=root){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const file=path.join(dir,e.name);if(e.isSymbolicLink())throw Error('Symlink in staged artifact');if(e.isDirectory())return inventory(root,file);if(!e.isFile())throw Error('Non-file in artifact');return[path.relative(root,file).split(path.sep).join('/')];});}
function fileHash(file){const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW),h=createHash('sha256'),b=Buffer.allocUnsafe(65536);let bytes=0,n;try{while((n=fs.readSync(fd,b,0,b.length,null))>0){h.update(b.subarray(0,n));bytes+=n;}}finally{fs.closeSync(fd);}return{bytes,sha256:h.digest('hex')};}
export function verifyEntries(stage,entries){
 const expected=entries.map(e=>e.path).sort(),actual=inventory(stage).sort();
 if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Staged inventory has extra or missing files');
 let bytes=0;for(const e of entries){const got=fileHash(path.join(stage,e.path));if(got.bytes!==e.bytes||got.sha256!==e.sha256)throw Error('Staged hash mismatch: '+e.path);bytes+=got.bytes;}
 return{files:actual.length,bytes};
}
export function verifyReviewedManifest(manifestBytes,snapshot,review,accountReview){
 const manifest=JSON.parse(manifestBytes);if(manifest.sourceCommit!==snapshot.nativeSourceCommit)throw Error('Approved native/public manifest changed');
 if(digest(manifestBytes)===snapshot.publicManifestSHA256)return manifest;
   if(snapshot.approvedSearchMetadataRefinement&&digest(manifestBytes)===snapshot.approvedSearchMetadataRefinement.afterManifestSHA256){
   const prior=restoreSearchMetadata(manifest,snapshot.approvedSearchMetadataRefinement);
   verifyReviewedManifest(Buffer.from(JSON.stringify(prior,null,2)+'\n'),snapshot,review,accountReview);
   return manifest;
  }
if(digest(manifestBytes)===installedDigest){
  const prior=restorePreinstall(manifest);
  verifyReviewedManifest(Buffer.from(JSON.stringify(prior,null,2)+'\n'),snapshot,review,accountReview);
  return manifest;
 }
 let cinematic=manifest;
 if(review&&digest(manifestBytes)!==review.afterManifestSHA256){
  if(!accountReview||digest(manifestBytes)!==accountReview.afterManifestSHA256)throw Error('Approved native/public manifest changed');
  cinematic=restoreReviewedAccountAssets(manifest,accountReview);
 }
 if(!review||manifestDigest(cinematic)!==review.afterManifestSHA256)throw Error('Approved native/public manifest changed');
 const historical=restoreReviewedCinema(cinematic,review);if(manifestDigest(historical)!==snapshot.publicManifestSHA256)throw Error('Historical approved manifest changed');
 return manifest; // Actual CURRENT entries still drive every staged hash, inventory and private404 check.
}
export async function verifyStagedSite(root,stage,head,base){
 if(execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()!==head)throw Error('Stale checkout');
 const manifestBytes=fs.readFileSync(path.join(root,'pages-manifest.json')),m=JSON.parse(manifestBytes),snapshot=JSON.parse(fs.readFileSync(path.join(root,'docs/PAGES_SOURCE_SNAPSHOT.json')));
 const reviewPath=path.join(root,'docs/CINEMATIC_PUBLIC_REVIEW.json'),accountPath=path.join(root,'docs/ACCOUNT_ASSET_SOURCE_REVIEW.json');verifyReviewedManifest(manifestBytes,snapshot,fs.existsSync(reviewPath)?JSON.parse(fs.readFileSync(reviewPath)):undefined,fs.existsSync(accountPath)?JSON.parse(fs.readFileSync(accountPath)):undefined);
 for(const name of ['release.json','CNAME','.nojekyll'])if(digest(fs.readFileSync(path.join(root,name)))!==snapshot.extraSHA256[name])throw Error('Approved publication metadata changed');
 const entries=[...m.files,...['release.json','CNAME','.nojekyll'].map(name=>{const b=fs.readFileSync(path.join(root,name));return{path:name,bytes:b.length,sha256:digest(b)};})];
 const checked=verifyEntries(stage,entries);const bytes=checked.bytes;
 const privatePaths=['server/accounts/account-core.mjs','server/accounts/migrations/202612120001_adigunspice_product_accounts.sql','scripts/publish-pages.mjs','supabase/functions/adigunspice-accounts/index.ts','server/ci-private-canary.txt','supabase/ci-private-canary.sql','docs/account-operator-canary.md','.github/ci-private-canary.yml','accountdraft/canary.txt','scripts/ci-private-canary.mjs'];
 for(const name of privatePaths)if(fs.existsSync(path.join(stage,name)))throw Error('Private source entered stage: '+name);
 const responses=[];
 if(base){
  const u=new URL(base);if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||u.pathname!=='/')throw Error('Runtime check must use exact loopback root');
  let ready=false;for(let n=0;n<30;n++){try{const r=await fetch(base,{method:'HEAD',signal:AbortSignal.timeout(1000)});if(r.status===200){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,100));}if(!ready)throw Error('Generic loopback server not ready');
  for(const name of privatePaths){const r=await fetch(base+name,{redirect:'error',signal:AbortSignal.timeout(10000)});responses.push({path:name,status:r.status});await r.body?.cancel();if(r.status!==404)throw Error('Private URL is not genuine404: '+name);}
  for(const name of ['','native/','docs/BetterSPICE-User-Manual.pdf']){const r=await fetch(base+name,{method:'HEAD',signal:AbortSignal.timeout(10000)});if(r.status!==200)throw Error('Public runtime path missing: '+name);}
 }
 return{head,nativeSource:m.sourceCommit,files:checked.files,html:m.files.filter(e=>e.path.endsWith('.html')).length,bytes,manifestSHA256:digest(manifestBytes),privacy:responses,genericServer:'No manifest or private-path filtering; fixture test proves present private-named files return200'};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await verifyStagedSite(process.argv[2],process.argv[3],process.argv[4],process.argv[5])));
