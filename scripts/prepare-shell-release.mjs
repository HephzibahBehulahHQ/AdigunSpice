// Reuse a verified native publication only when its entire simulator source is unchanged.
// This prepares the existing main/root Pages artifact, never a separate deployment.
import {readFileSync,writeFileSync,mkdirSync,rmSync,copyFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {assembleProduct} from './assemble.mjs';
const root=resolve(import.meta.dirname,'..');
const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const head=git(['rev-parse','HEAD']);
const native=JSON.parse(readFileSync(resolve(root,'native/adigun-build.json'),'utf8'));
if(!/^[a-f0-9]{7,40}$/.test(native.commit))throw Error('Missing native source identity');
const nativeSourceCommit=git(['rev-parse','--verify',native.commit+'^{commit}']);
try{git(['diff','--quiet',nativeSourceCommit,head,'--','simulator']);git(['diff','--quiet','HEAD','--','simulator','public','scripts']);}
catch{throw Error('Source changed; commit shell edits and use a full native build if simulator source differs');}
const manifest=JSON.parse(readFileSync(resolve(root,'pages-manifest.json'),'utf8'));
const output=resolve(root,'simulator/ui/dist-web');rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
let count=0;
for(const entry of manifest.files.filter(entry=>entry.path.startsWith('native/'))){
 const relative=entry.path.slice(7);
 if(!relative||relative.includes('\\')||relative.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Invalid native artifact path');
 const source=resolve(root,'native',relative),destination=resolve(output,relative);
 if(!realpathSync(source).startsWith(realpathSync(resolve(root,'native'))+sep)||!lstatSync(source).isFile())throw Error('Native artifact must be a regular in-tree file');
 const bytes=readFileSync(source);
 if(bytes.length!==entry.bytes||createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('Native artifact integrity failed: '+entry.path);
 mkdirSync(dirname(destination),{recursive:true});copyFileSync(source,destination);count++;
}
if(!count)throw Error('No verified native artifacts');
assembleProduct({...native,commit:head.slice(0,10),date:new Date().toISOString(),nativeSourceCommit,nativeBuiltAt:native.date});
execFileSync(process.execPath,[resolve(root,'scripts/publish-pages.mjs')],{cwd:root,stdio:'inherit'});
const receiptPath=resolve(root,'release.json');const receipt=JSON.parse(readFileSync(receiptPath,'utf8'));receipt.nativeSourceCommit=nativeSourceCommit;receipt.nativeReuse='Verified publication hashes and unchanged simulator source';writeFileSync(receiptPath,JSON.stringify(receipt,null,2)+'\n');
console.log(`Prepared shell source ${head} with ${count} verified native artifacts from ${nativeSourceCommit}`);
