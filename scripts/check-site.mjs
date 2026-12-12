import { readFileSync,existsSync,statSync,writeFileSync,mkdirSync } from 'node:fs';
import { resolve,dirname } from 'node:path';
import { siteInventory } from './site-pages.mjs';
const root=resolve(import.meta.dirname,'../dist'),inventory=siteInventory(),missing=new Map();let links=0;
function present(path) { const f=resolve(root,'.'+decodeURIComponent(path));return (f===root||f.startsWith(root+'/'))&&existsSync(f)&&(statSync(f).isFile()||existsSync(resolve(f,'index.html'))); }
for(const path of inventory.routes) {
 const file=path==='/'?resolve(root,'index.html'):resolve(root,'.'+path,'index.html');
 if(!existsSync(file)){missing.set(path,{path,from:path});continue;}
 const html=readFileSync(file,'utf8');
 for(const match of html.matchAll(/\b(?:src|href|poster|data-src|data-poster)=(['"])(.*?)\1/g)) {
  const value=match[2];if(!value||value.startsWith('#')||/^(?:data:|mailto:|https?:|tel:)/.test(value))continue;
  const u=new URL(value,'http://local'+path);links++;
  if(!present(u.pathname)&&!missing.has(u.pathname))missing.set(u.pathname,{path:u.pathname,from:path});
 }
}
const report={routes:inventory.routes.size,localLinksChecked:links,missing:[...missing.values()]};mkdirSync('.work',{recursive:true});writeFileSync('.work/site-link-report.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,missing:report.missing.slice(0,30)},null,2));
if(missing.size)process.exitCode=1;
