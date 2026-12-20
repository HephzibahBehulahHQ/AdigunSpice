// CI-only loopback server. No manifest/path allowlist: any regular staged file is served.
import {createServer} from 'node:http';
import {createReadStream,existsSync,lstatSync,realpathSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.webmanifest':'application/manifest+json','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt','.pdf':'application/pdf','.md':'text/plain','.txt':'text/plain'};
export function createStagedServer(directory){
 const root=realpathSync(directory);
 return createServer((req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
   const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
   if(name.includes('\\')||name.includes('\0'))throw Error('path');
   let file=path.resolve(root,'.'+name);
   if(!file.startsWith(root+path.sep)&&file!==root)throw Error('path');
   if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');
   if(!existsSync(file)&&name.endsWith('.html'))file=path.resolve(root,'.'+name.slice(0,-5),'index.html');
   if(!file.startsWith(root+path.sep)||!existsSync(file))throw Error('missing');
   let current=root;
   for(const part of path.relative(root,file).split(path.sep)){current=path.join(current,part);if(lstatSync(current).isSymbolicLink())throw Error('symlink');}
   if(!lstatSync(file).isFile()||!realpathSync(file).startsWith(root+path.sep))throw Error('file');
   const size=statSync(file).size,headers={'content-type':types[path.extname(file)]||'application/octet-stream','content-length':size,'cache-control':'no-store','accept-ranges':'bytes'};
   let start=0,end=size-1,status=200;
   if(req.headers.range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'content-range':`bytes */${size}`}).end();return;}
    if(m[1]){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),size-1):size-1;}else{const suffix=Number(m[2]);start=Math.max(0,size-suffix);if(!Number.isSafeInteger(suffix)||suffix<=0)start=size;}
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=size){res.writeHead(416,{'content-range':`bytes */${size}`}).end();return;}
    status=206;headers['content-range']=`bytes ${start}-${end}/${size}`;headers['content-length']=end-start+1;
   }
   res.writeHead(status,headers);
   if(req.method==='HEAD'||size===0){res.end();return;}
   const stream=createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{res.writeHead(404,{'cache-control':'no-store'}).end('Not found');}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.argv[3]);if(process.argv.length!==4||!Number.isInteger(port)||port<1||port>65535)throw Error('Provide stage directory and loopback port');
 createStagedServer(process.argv[2]).listen(port,'127.0.0.1',()=>console.log('Generic staged files on loopback '+port));
}
