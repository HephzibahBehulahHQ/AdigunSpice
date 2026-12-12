import {readFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {PRODUCT_GITHUB} from './product-github.mjs';
const root=resolve(import.meta.dirname,'../dist');
const failures=[];let pages=0,githubLinks=0;
function walk(directory){for(const entry of readdirSync(directory,{withFileTypes:true})){
 const path=resolve(directory,entry.name);
 if(entry.isDirectory())walk(path);
 else if(entry.name.endsWith('.html')){
  pages++;const html=readFileSync(path,'utf8');
  for(const match of html.matchAll(/\b(href|src)=(['"])([^'"\n]*)\2/g)){
   let url;try{url=new URL(match[3].replaceAll('&amp;','&'),'https://adigunspice.hephzibahbehulah.com');}catch{continue;}
   const host=url.hostname.toLowerCase();
   if(host==='github.com'||host.endsWith('.github.com')||host.endsWith('.githubusercontent.com')||host.endsWith('.github.io')){
    githubLinks++;if(!(url.href===PRODUCT_GITHUB||url.href.startsWith(PRODUCT_GITHUB+'/')||url.href.startsWith(PRODUCT_GITHUB+'?')||url.href.startsWith(PRODUCT_GITHUB+'#')))failures.push({page:relative(root,path),attribute:match[1],url:url.href});
   }
   if(host==='bspicesim.com'||host.endsWith('.bspicesim.com'))failures.push({page:relative(root,path),attribute:match[1],url:url.href});
  }
 }
}}
walk(root);console.log(JSON.stringify({pages,githubLinks,failures:failures.slice(0,40),failureCount:failures.length},null,2));if(failures.length)process.exitCode=1;
