// LOCAL REVIEW CANDIDATE. Not installed in the native repository or any publisher.
import {readFileSync,lstatSync,realpathSync,existsSync,mkdirSync,mkdtempSync,openSync,readSync,writeSync,closeSync,fstatSync,renameSync,rmSync,constants} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const DOMAIN='adigunspice.hephzibahbehulah.com';
const PRIVATE_ROOTS=new Set(['supabase','backend','server','scripts','tests','simulator','site','public','private','privateoperator','accountdraft','account-draft','account-client','.git','.github']);
const PUBLIC_DIRS=new Set(['ai-agent-circuit-simulation','assets','best-spice-simulator','calc','calculators','circuit-simulator-mac','contact','features','kicad-simulation','license','manual','mcu-analog-simulation','multisim-live-alternative','native','ngspice-gui','open-ltspice-kicad-easyeda','part','parts','pspice-alternative','spice-simulator-linux','spice-simulator-windows','try','tutorial-buck-converter','tutorial-mcu-analog-circuit','tutorial-monte-carlo-worst-case','tutorial-op-amp-inverting-amplifier','tutorial-vendor-spice-model','tutorials','view','vs-ltspice']);
const PUBLIC_EXACT=new Set(['spice-worker.js','index.html','version.json','robots.txt','sitemap.xml','LICENSE.txt','THIRD-PARTY-NOTICES.md','.well-known/hb-product.json','docs/BetterSPICE-User-Manual.pdf']);
const EXTRAS=['release.json','CNAME','.nojekyll'];
const REQUIRED=['index.html','version.json','native/index.html','native/adigun-build.json','native/version.json','native/README.md','LICENSE.txt','THIRD-PARTY-NOTICES.md','.well-known/hb-product.json','docs/BetterSPICE-User-Manual.pdf','view/index.html','calc/index.html'];
const sha256=b=>createHash('sha256').update(b).digest('hex');

export function publicPath(name){
 if(typeof name!=='string'||!name||name.includes('\\')||/[\0?#]/.test(name)||/%(?:2e|2f|5c|00)/i.test(name)||path.posix.isAbsolute(name))throw Error('Unsafe publication path');
 const parts=name.split('/');
 if(parts.some(p=>!p||p==='.'||p==='..')||PRIVATE_ROOTS.has(parts[0].toLowerCase()))throw Error('Private or unsafe publication path: '+name);
 if(PUBLIC_EXACT.has(name))return name;
 if(parts.some(p=>p.startsWith('.'))||parts.length<2||!PUBLIC_DIRS.has(parts[0]))throw Error('Unapproved public path: '+name);
 // Explicitly reviewed native/lesson resources can be source-like files; no extension blacklist.
 return name;
}

export function validateManifest(value){
 if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).some(k=>!['sourceCommit','files'].includes(k))||!/^[a-f0-9]{40}$/.test(value.sourceCommit)||!Array.isArray(value.files)||value.files.length>50000)throw Error('Invalid publication manifest');
 const names=new Set();let bytes=0;
 for(const e of value.files){
  if(!e||Array.isArray(e)||typeof e!=='object'||Object.keys(e).some(k=>!['path','bytes','sha256'].includes(k)))throw Error('Invalid manifest entry');
  publicPath(e.path);
  if(names.has(e.path)||!Number.isSafeInteger(e.bytes)||e.bytes<0||e.bytes>64*1024*1024||!/^[a-f0-9]{64}$/.test(e.sha256))throw Error('Duplicate path or invalid size/hash');
  names.add(e.path);bytes+=e.bytes;
 }
 if(bytes>512*1024*1024||REQUIRED.some(p=>!names.has(p))||value.files.filter(e=>e.path.endsWith('.html')).length<12000||!value.files.some(e=>e.path.startsWith('native/')&&e.path.endsWith('.wasm')))throw Error('Incomplete intended public/native inventory');
 return value;
}

function regular(root,name){
 let current=root;
 for(const [i,part] of name.split('/').entries()){
  current=path.join(current,part);const st=lstatSync(current);
  if(st.isSymbolicLink()||(i<name.split('/').length-1?!st.isDirectory():!st.isFile()))throw Error('Publication source must contain regular files/directories: '+name);
 }
 if(!realpathSync(current).startsWith(root+path.sep))throw Error('Publication source escapes checkout');
 return current;
}

function small(root,name,max=8*1024*1024){
 const fd=openSync(regular(root,name),constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const st=fstatSync(fd);if(!st.isFile()||st.size>max)throw Error('Metadata file exceeds bound');return readFileSync(fd);}finally{closeSync(fd);}
}

function tracked(root,head,name){return execFileSync('git',['show',head+':'+name],{cwd:root,maxBuffer:8*1024*1024});}

function copyVerified(root,tmp,entry){
 const source=regular(root,entry.path),dest=path.join(tmp,entry.path);
 mkdirSync(path.dirname(dest),{recursive:true});
 let input,output;const hash=createHash('sha256');let bytes=0;
 try{
  input=openSync(source,constants.O_RDONLY|constants.O_NOFOLLOW);
  const st=fstatSync(input);if(!st.isFile()||st.size!==entry.bytes)throw Error('Publication source size mismatch: '+entry.path);
  output=openSync(dest,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL,0o644);
  const buffer=Buffer.allocUnsafe(65536);let count;
  while((count=readSync(input,buffer,0,buffer.length,null))>0){bytes+=count;if(bytes>entry.bytes)throw Error('Publication source grew');hash.update(buffer.subarray(0,count));let written=0;while(written<count)written+=writeSync(output,buffer,written,count-written);}
  if(bytes!==entry.bytes||hash.digest('hex')!==entry.sha256)throw Error('Publication source hash mismatch: '+entry.path);
 }finally{if(input!==undefined)closeSync(input);if(output!==undefined)closeSync(output);}
}

export function stagePublicSite(root,output,expectedHead){
 root=realpathSync(root);output=path.resolve(output);
 if(!/^[a-f0-9]{40}$/.test(expectedHead??'')||execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()!==expectedHead)throw Error('Reviewed checkout head differs');
 if(output===root||output.startsWith(root+path.sep)||root.startsWith(output+path.sep)||existsSync(output))throw Error('Use a fresh staging path outside checkout and source parents');
 const manifestBytes=small(root,'pages-manifest.json');
 if(!manifestBytes.equals(tracked(root,expectedHead,'pages-manifest.json')))throw Error('Publication manifest differs from reviewed Git source');
 const manifest=validateManifest(JSON.parse(manifestBytes));
 const trackedNames=new Set(execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0'));
 if(manifest.files.some(e=>!trackedNames.has(e.path)))throw Error('Manifest public source is untracked');
 const extraBytes=new Map();
 const extras=EXTRAS.map(name=>{const data=small(root,name,65536);extraBytes.set(name,data);if(!data.equals(tracked(root,expectedHead,name)))throw Error('Special publication file differs from reviewed source');return {path:name,bytes:data.length,sha256:sha256(data)};});
 if(extraBytes.get('CNAME').toString()!==DOMAIN+'\n'||extraBytes.get('.nojekyll').length!==0)throw Error('Canonical domain/nojekyll differs');
 const release=JSON.parse(extraBytes.get('release.json'));
 if(release.product!=='Adigun Spice'||release.sourceCommit!==manifest.sourceCommit||Object.keys(release).some(k=>!['product','sourceCommit','version','builtAt','stage','unconfigured'].includes(k)))throw Error('Release identity differs from native manifest');
 const reviewedJSON=name=>{const data=small(root,name,65536),entry=manifest.files.find(e=>e.path===name);if(data.length!==entry.bytes||sha256(data)!==entry.sha256)throw Error('Reviewed metadata hash mismatch');return JSON.parse(data);};
 const build=reviewedJSON('native/adigun-build.json');
 if(!/^[a-f0-9]{7,40}$/.test(build.commit??'')||!manifest.sourceCommit.startsWith(build.commit))throw Error('Native build identity differs');
 const metadata=reviewedJSON('.well-known/hb-product.json');
 if(metadata.version!==1||metadata.url!=='https://'+DOMAIN+'/'||metadata.division!=='Elektroniker'||metadata.status!=='published')throw Error('Product metadata differs');
 mkdirSync(path.dirname(output),{recursive:true});const tmp=mkdtempSync(path.join(path.dirname(output),'spice-public-stage-'));
 try{
  for(const entry of [...manifest.files,...extras])copyVerified(root,tmp,entry);
  renameSync(tmp,output);
 }catch(error){rmSync(tmp,{recursive:true,force:true});throw error;}
 return {head:expectedHead,nativeSource:manifest.sourceCommit,domain:DOMAIN,files:manifest.files.length+extras.length,html:manifest.files.filter(e=>e.path.endsWith('.html')).length,bytes:manifest.files.reduce((n,e)=>n+e.bytes,0)+extras.reduce((n,e)=>n+e.bytes,0),manifestSHA256:sha256(manifestBytes)};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Usage: node stage-public-site.mjs CHECKOUT FRESH_OUTPUT EXPECTED_HEAD');
 console.log(JSON.stringify(stagePublicSite(process.argv[2],process.argv[3],process.argv[4])));
}
