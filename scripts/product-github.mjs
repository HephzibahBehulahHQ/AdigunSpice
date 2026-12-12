import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
export const PRODUCT_GITHUB='https://github.com/HephzibahBehulahHQ/AdigunSpice';
const githubHost=host=>host==='github.com'||host.endsWith('.github.com')||host==='githubusercontent.com'||host.endsWith('.githubusercontent.com')||host.endsWith('.github.io');
export function productGitHubURL(value) {
  if(!/^(?:https?:)?\/\//i.test(value))return value;
  let url;try{url=new URL(value,'https://adigunspice.hephzibahbehulah.com');}catch{return value;}
  if(!githubHost(url.hostname.toLowerCase()))return value;
  const project='/HephzibahBehulahHQ/AdigunSpice';
  if(url.hostname==='github.com'&&(url.pathname.toLowerCase()===project.toLowerCase()||url.pathname.toLowerCase().startsWith(project.toLowerCase()+'/')))
    return PRODUCT_GITHUB+url.pathname.slice(project.length)+url.search+url.hash;
  return PRODUCT_GITHUB;
}
export function productGitHubHTML(html,legal=false) {
  // Legal wording remains verbatim; its navigation can point to the product's source/notices.
  html=html.replace(/(\bhref=)(["'])(.*?)\2/g,(_match,attribute,quote,url)=>`${attribute}${quote}${productGitHubURL(url)}${quote}`);
  if(!legal)html=html.replace(/https?:\/\/[a-z0-9.-]+\/[^\s"'<>`\\)]+/gi,productGitHubURL);
  return html;
}
/** Includes native notices HTML after the native build is copied into the site. */
export function rewritePublishedGitHubLinks(root) {
  let pages=0;
  function visit(directory){for(const entry of readdirSync(directory,{withFileTypes:true})){
    const path=resolve(directory,entry.name);
    if(entry.isDirectory())visit(path);
    else if(entry.name.endsWith('.html')){
      const html=readFileSync(path,'utf8');const next=productGitHubHTML(html,/license|notices|third.party/i.test(relative(root,path)));
      if(next!==html)writeFileSync(path,next);pages++;
    }
  }}
  visit(root);return pages;
}
