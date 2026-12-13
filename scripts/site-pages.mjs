import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { productGitHubURL } from './product-github.mjs';
const origin = 'https://bspicesim.com';
const root = resolve(import.meta.dirname, '..');
export function siteInventory() {
  const routes = new Set(JSON.parse(readFileSync(resolve(root,'site/routes.json'),'utf8')));
  const pages = readFileSync(resolve(root,'site/pages.jsonl'),'utf8').trim().split('\n').map(l=>JSON.parse(l)).filter(p=>p.ok);
  const resources = existsSync(resolve(root,'site/resources.json')) ? JSON.parse(readFileSync(resolve(root,'site/resources.json'),'utf8')).resources : [];
  return { routes, pages, resources:new Set(resources.map(r=>r.path)) };
}
export function localizeLinks(html, pathname, inventory) {
  function local(value) {
    if (!value || value.startsWith('#') || /^(?:data:|mailto:|tel:|javascript:)/i.test(value)) return value;
    const github=productGitHubURL(value);if(github!==value)return github;
    let url;try { url = new URL(value,origin+pathname); } catch { return value; }
    if (url.hostname === 'app.bspicesim.com') return '/#studio';
    if (url.hostname !== 'bspicesim.com') return value;
    const plain=url.pathname.replace(/\/+$/,'')||'/';
    if(plain.endsWith('.html')&&inventory.routes.has(plain.slice(0,-5)))return plain.slice(0,-5)+url.search+url.hash;
    // Same-site paths stay on this product, including directory URLs ending in '/'.
    // Missing capture must be caught by the local-link audit, never sent to BetterSPICE.
    return url.pathname+url.search+url.hash;
  }
  html=html.replace(/\b(href|src|poster|data-src|data-poster)=(['"])(.*?)\2/g,(_m,key,q,value)=>`${key}=${q}${local(value)}${q}`);
  return html.replace(/\bsrcset=(['"])(.*?)\1/g,(_m,q,value)=>`srcset=${q}${value.split(',').map(p=>{const [u,...rest]=p.trim().split(/\s+/);return [local(u),...rest].join(' ')}).join(', ')}${q}`);
}
export function corporateChrome() {
  const html=readFileSync(resolve(root,'public/index.html'),'utf8');
  const header=html.match(/<header class="foundation-header"[\s\S]*?<\/header>/)?.[0];
  let footer=html.match(/<footer class="foundation-footer"[\s\S]*?<\/footer>/)?.[0];
  if(!header||!footer)throw new Error('Corporate header/footer missing');
  const nav=JSON.parse(readFileSync(resolve(root,'public/assets/navigation.json'),'utf8'));
  const brands=nav.brands.map(b=>`<a class="brand" href="${b.url}" aria-label="${b.name}">${b.icon} ${b.name}</a>`).join('');
  footer=footer.replace('<nav aria-label="Company links">',`<nav aria-label="Company links">${brands}`);
  const absolute=s=>s.replace(/src="assets\//g,'src="/assets/').replace(/href="#studio"/g,'href="/#studio"').replace(/href="#home"/g,'href="/"').replace('href="LICENSE.txt"','href="/LICENSE.txt"');
  return {header:absolute(header),footer:absolute(footer)};
}
export function adaptPage(source,pathname,inventory,chrome=corporateChrome()) {
  let html=source;
  html=html.replace(/<script[^>]+(?:track\.js|signup\.js|static\.cloudflareinsights\.com)[^>]*>[\s\S]*?<\/script>/g,'');
  html=html.replace(/<div class="notify"[^>]*>[\s\S]*?<p class="nf-priv">[\s\S]*?<\/p>\s*<\/div>/g,'');
  html=html.replace(/<header\b[\s\S]*?<\/header>/,'').replace(/<footer\b[\s\S]*?<\/footer>/,'');
  html=html.replace(/<link rel="canonical"[^>]*>/g,'');
  // Legal wording remains an acknowledgement of the source license, not a fictional relicense.
  if(pathname!=='/license') {
    const keep=[];
    // Product text changes must not rename relative resource filenames (for example the captured PDF).
    html=html.replace(/(\b(?:href|src|srcset|poster|data-src|data-poster)=)(["'])(.*?)\2/g,(_match,attribute,quote,value)=>{keep.push(value);return `${attribute}${quote}__KEEP_URL_${keep.length-1}__${quote}`;});
    html=html.replace(/https?:\/\/[^\s"'<>`]+/g,url=>{keep.push(url);return `__KEEP_URL_${keep.length-1}__`;});
    html=html.replace(/BetterSPICE/g,'Adigun Spice');
    keep.forEach((url,i)=>{html=html.replace(`__KEEP_URL_${i}__`,url)});
  }
  html=localizeLinks(html,pathname,inventory);
  html=html.replace('</head>','<link rel="stylesheet" href="/assets/company-chrome.css"><link rel="stylesheet" href="/assets/adigun-shell.css"></head>');
  const match=html.match(/<body([^>]*)>([\s\S]*)<\/body>/i);
  if(!match)throw new Error('No body at '+pathname);
  const page=`<body${match[1]}><div class="product-shell">${chrome.header}<div id="landing-content"><aside class="spice-reference-note">Reference pages also describe upstream features. Here you can edit, simulate and export local circuits. Studio includes a four-minute guest trial and online accounts. BOT, cloud, hosted share/MCP/report and desktop packages are not configured.</aside>${match[2]}</div><section id="studio-content" aria-label="Native circuit Studio" hidden><iframe id="native-studio" title="Adigun Spice native circuit Studio" allow="clipboard-read; clipboard-write; fullscreen"></iframe></section>${chrome.footer}</div><script src="/assets/adigun-shell.js" type="module"></script></body>`;
  return html.replace(match[0],page);
}
export function assembleSite(outDir) {
  const inventory=siteInventory(),chrome=corporateChrome();let written=0;
  for(const p of inventory.pages) {
    if(p.path==='/')continue;
    const bytes=gunzipSync(readFileSync(resolve(root,'site',p.file)));
    if(createHash('sha256').update(bytes).digest('hex')!==p.sha256)throw new Error('Source checksum mismatch: '+p.path);
    const target=resolve(outDir,'.'+p.path,'index.html');
    if(!target.startsWith(outDir+'/'))throw new Error('Unsafe output path: '+p.path);
    mkdirSync(dirname(target),{recursive:true});writeFileSync(target,adaptPage(bytes.toString('utf8'),p.path,inventory,chrome));written++;
  }
  const home=resolve(outDir,'index.html');writeFileSync(home,localizeLinks(readFileSync(home,'utf8'),'/',inventory));
  console.log(`Assembled ${written+1}/${inventory.routes.size} public routes with local corporate chrome.`);
  if(written+1!==inventory.routes.size)throw new Error('Public route count differs from source inventory');
  return inventory;
}
