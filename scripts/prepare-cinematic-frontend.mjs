// Prepare only this product's cinematic frontend over the exact existing public/native manifest.
// Does not rebuild/native-patch, publish, change hosting settings, or invoke account services.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..'),sha=b=>createHash('sha256').update(b).digest('hex');
const manifestPath=path.join(root,'pages-manifest.json'),baseline=JSON.parse(execFileSync('git',['show','d8b29e117cc747233ee5bb20e172428cbe951436:pages-manifest.json'],{cwd:root,maxBuffer:8*1024*1024}));
if(baseline.sourceCommit!=='1f2be5f1e8470e353b1ff1f21ededae9a78ca420')throw Error('Review changed native source before preparing frontend');
const sourceHead=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const original=execFileSync('git',['show','d8b29e117cc747233ee5bb20e172428cbe951436:index.html'],{cwd:root,maxBuffer:2*1024*1024}).toString();
const outputs=new Map();const put=(name,bytes)=>{const target=path.join(root,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);outputs.set(name,{path:name,bytes:bytes.length,sha256:sha(bytes)});};
const assetNames={};for(const ext of ['js','css']){const b=fs.readFileSync(path.join(root,'public/assets/spice-cinema.'+ext)),name='assets/spice-cinema.'+sha(b).slice(0,12)+'.'+ext;put('assets/spice-cinema.'+ext,b);put(name,b);assetNames[ext]=name;}
for(const folder of ['cinema','lessons'])for(const name of fs.readdirSync(path.join(root,'public/assets',folder))){const p=path.join(root,'public/assets',folder,name);if(!fs.statSync(p).isFile())throw Error('Only owned regular assets may be added');put('assets/'+folder+'/'+name,fs.readFileSync(p));}
const html=original.replace('</head>',`<link rel="stylesheet" href="/${assetNames.css}"></head>`).replace('</body>',`<script type="module" src="/${assetNames.js}"></script></body>`);put('index.html',Buffer.from(html));
put('assets/spice-cinema-build.json',Buffer.from(JSON.stringify({product:'AdigunSpice',frontendSource:sourceHead,nativeSource:baseline.sourceCommit,nativeEngine:'native/assets/bs_wasm_bg-D05R1D5Z.wasm',nativeSHA256:'a47dd59e31aa1a2c543914dab2163d091e323aeef70b4382e09c09befb96ac9a',scope:'Cinematic frontend/media only; original native engine, Studio/account entry guards and all existing public resources retained'},null,2)+'\n'));
const byName=new Map(baseline.files.map(e=>[e.path,e]));for(const [name,entry]of outputs)byName.set(name,entry);const next={sourceCommit:baseline.sourceCommit,files:[...byName.values()].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)};
for(const old of baseline.files){if(old.path==='index.html')continue;if(JSON.stringify(byName.get(old.path))!==JSON.stringify(old))throw Error('Existing public resource altered: '+old.path);}
fs.writeFileSync(manifestPath,JSON.stringify(next,null,2)+'\n');console.log(JSON.stringify({frontendSource:sourceHead,nativeSource:next.sourceCommit,preservedOriginalResources:baseline.files.length-1,updatedOriginal:'index.html',files:next.files.length,newOwnedResources:outputs.size-1,publication:false}));
