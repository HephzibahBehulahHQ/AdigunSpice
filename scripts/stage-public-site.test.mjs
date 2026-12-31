// Synthetic filesystem/Git fixtures only. No provider, upload, browser or published source changes.
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {stagePublicSite,validateManifest,publicPath} from './stage-public-site.mjs';

let directory,root,output,head,manifest;
const source='1'.repeat(40),hash=b=>createHash('sha256').update(b).digest('hex');
const body=Buffer.from('LOCAL STAGING FIXTURE ONLY\n');
function put(name,data){const p=path.join(root,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);}
function commit(){execFileSync('git',['add','.'],{cwd:root});execFileSync('git',['-c','user.name=Local staging fixture','-c','user.email=fixture@example.invalid','commit','-qm','Local synthetic fixture'],{cwd:root});head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();}
function absentOutput(){assert.equal(fs.existsSync(output),false);assert.equal(fs.readdirSync(directory).some(n=>n.startsWith('spice-public-stage-')),false);}

before(()=>{
 directory=fs.mkdtempSync(path.join(os.tmpdir(),'adigunspice-staging-test-'));root=path.join(directory,'source');output=path.join(directory,'output');fs.mkdirSync(root);
 manifest={sourceCommit:source,files:[]};
 const add=(name,data=body)=>{data=Buffer.isBuffer(data)?data:Buffer.from(data);put(name,data);manifest.files.push({path:name,bytes:data.length,sha256:hash(data)});};
 add('index.html');add('native/index.html');add('native/README.md');add('view/index.html');add('calc/index.html');
 add('version.json',JSON.stringify({commit:source.slice(0,10),version:'fixture'}));
 add('native/adigun-build.json',JSON.stringify({commit:source.slice(0,10),version:'fixture'}));
 add('native/version.json',JSON.stringify({commit:source.slice(0,10),version:'fixture'}));
 add('LICENSE.txt');add('THIRD-PARTY-NOTICES.md');add('docs/BetterSPICE-User-Manual.pdf');
 add('.well-known/hb-product.json',JSON.stringify({version:1,name:'AdigunSpice',description:'Local test fixture',division:'Elektroniker',status:'published',url:'https://adigunspice.hephzibahbehulah.com/'}));
 add('assets/account-ui.fixture.js','// deliberately public compiled UI fixture\n');
 add('native/examples/local-code.mjs','// deliberately public lesson source fixture\n');
 add('native/examples/local-circuit.bsc','{}');add('native/assets/local-engine.wasm',Buffer.from([0,97,115,109,1,0,0,0]));
 for(let n=0;n<12000;n++)add('manual/fixture-'+n+'.html');
 put('pages-manifest.json',JSON.stringify(manifest));put('release.json',JSON.stringify({product:'Adigun Spice',sourceCommit:source,version:'fixture',builtAt:'2026-12-13T00:00:00Z',stage:'partial implementation',unconfigured:['accounts']}));put('CNAME','adigunspice.hephzibahbehulah.com\n');put('.nojekyll','');
 put('server/private-canary.mjs','PRIVATE CANARY — MUST NEVER BE PUBLISHED');put('supabase/functions/fixture/index.ts','PRIVATE BACKEND FIXTURE');put('docs/account-operator.md','PRIVATE OPERATOR FIXTURE');
 execFileSync('git',['init','-q'],{cwd:root});commit();
});
after(()=>fs.rmSync(directory,{recursive:true,force:true}));

test('full real reviewed inventory preserves the frozen public resources plus account and crawler assets',()=>{
 const current=new URL('../pages-manifest.json',import.meta.url);const m=JSON.parse(fs.readFileSync(fs.existsSync(current)?current:new URL('./reviewed-pages-manifest.json',import.meta.url)));
 assert.equal(validateManifest(m),m);const review=JSON.parse(fs.readFileSync(new URL('../docs/CINEMATIC_PUBLIC_REVIEW.json',import.meta.url)));assert.equal(review.originalResources,15651+5);assert.equal(review.addedEntries.length,14);assert.equal(m.files.length,review.originalResources+review.addedEntries.length+6);for(const path of ['spice-account.mjs','spice-account-panel.mjs','spice-account-client.mjs','spice-account.css','spice-studio-entry.js'])assert.ok(m.files.some(entry=>entry.path==='assets/'+path),path);assert.equal(m.files.filter(e=>e.path.endsWith('.html')).length,12153);
 assert.ok(m.files.some(e=>e.path==='docs/BetterSPICE-User-Manual.pdf'&&e.bytes===22271509));assert.ok(m.files.some(e=>e.path==='native/README.md'));assert.ok(m.files.some(e=>e.path.endsWith('.bsc')));assert.ok(m.files.some(e=>e.path.endsWith('.wasm')));
});

test('stages12000+ synthetic public pages/native paths but omits tracked private canaries and operator docs',()=>{
 const receipt=stagePublicSite(root,output,head);assert.equal(receipt.files,manifest.files.length+3);assert.ok(receipt.html>=12000);
 for(const e of manifest.files)assert.equal(hash(fs.readFileSync(path.join(output,e.path))),e.sha256);
 for(const name of ['server/private-canary.mjs','supabase/functions/fixture/index.ts','docs/account-operator.md','pages-manifest.json','.git'])assert.equal(fs.existsSync(path.join(output,name)),false,name);
 for(const name of ['release.json','CNAME','.nojekyll','docs/BetterSPICE-User-Manual.pdf','native/README.md','assets/account-ui.fixture.js','native/examples/local-code.mjs'])assert.ok(fs.existsSync(path.join(output,name)),name);
 fs.rmSync(output,{recursive:true});
});

test('hard rejects known private roots even when listed with a correct hash; public account UI remains allowed',()=>{
 for(const p of ['server/private-canary.mjs','supabase/functions/a/index.ts','backend/a.js','scripts/deploy.mjs','.github/workflows/a.yml','.git/config','privateoperator/a.txt','accountdraft/core.mjs']){
  const m=structuredClone(manifest);m.files.push({path:p,bytes:1,sha256:hash('x')});assert.throws(()=>validateManifest(m),/Private|unsafe/);
 }
 for(const p of ['assets/account-ui.js','native/examples/source-code.mjs','native/README.md','docs/BetterSPICE-User-Manual.pdf'])assert.equal(publicPath(p),p);
 assert.throws(()=>publicPath('docs/account-operator.md'),/Unapproved/);
});

test('rejects missing hashes, duplicate/traversing/encoded paths and incomplete public inventory',()=>{
 for(const change of [m=>delete m.files[0].sha256,m=>m.files.push(m.files[0]),m=>m.files[0].path='assets/../server/a',m=>m.files[0].path='assets/%2e%2e/a',m=>m.files=m.files.filter(e=>!e.path.startsWith('manual/'))]){
  const m=structuredClone(manifest);change(m);assert.throws(()=>validateManifest(m));
 }
});

test('same-size source tampering fails its hash and leaves no partial output',()=>{
 put('index.html',Buffer.from(body.toString().replace('ONLY','only')));
 try{assert.throws(()=>stagePublicSite(root,output,head),/hash mismatch/);absentOutput();}finally{put('index.html',body);}
});

test('rejects leaf symlink escape even when its outside bytes have the expected hash',()=>{
 const outside=path.join(directory,'outside.html');fs.writeFileSync(outside,body);fs.unlinkSync(path.join(root,'index.html'));fs.symlinkSync(outside,path.join(root,'index.html'));
 try{assert.throws(()=>stagePublicSite(root,output,head),/regular/);absentOutput();}finally{fs.unlinkSync(path.join(root,'index.html'));put('index.html',body);}
});

test('rejects intermediate directory symlink escape',()=>{
 const saved=path.join(directory,'assets-saved');fs.renameSync(path.join(root,'assets'),saved);fs.symlinkSync(saved,path.join(root,'assets'),'dir');
 try{assert.throws(()=>stagePublicSite(root,output,head),/regular/);absentOutput();}finally{fs.unlinkSync(path.join(root,'assets'));fs.renameSync(saved,path.join(root,'assets'));}
});

test('rejects missing intended source files and dirty reviewed manifest/special files',()=>{
 fs.unlinkSync(path.join(root,'index.html'));
 try{assert.throws(()=>stagePublicSite(root,output,head),/ENOENT/);absentOutput();}finally{put('index.html',body);}
 for(const name of ['pages-manifest.json','release.json']){
  const b=fs.readFileSync(path.join(root,name));put(name,Buffer.concat([b,Buffer.from(' ')]));
  try{assert.throws(()=>stagePublicSite(root,output,head),/differs from reviewed/);absentOutput();}finally{put(name,b);}
 }
});

test('refuses stale checkout identity or existing/source output without removing existing content',()=>{
 assert.throws(()=>stagePublicSite(root,output,'0'.repeat(40)),/head differs/);
 assert.throws(()=>stagePublicSite(root,path.join(root,'output'),head),/fresh staging/);
 fs.mkdirSync(output);fs.writeFileSync(path.join(output,'keep'),'keep');assert.throws(()=>stagePublicSite(root,output,head),/fresh staging/);assert.equal(fs.readFileSync(path.join(output,'keep'),'utf8'),'keep');fs.rmSync(output,{recursive:true});
});

test('even reviewed Git changes cannot redirect the canonical product domain',()=>{
 put('CNAME','another-product.example\n');commit();
 try{assert.throws(()=>stagePublicSite(root,output,head),/Canonical domain/);absentOutput();}finally{put('CNAME','adigunspice.hephzibahbehulah.com\n');commit();}
});
