import {readFileSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
/** New filenames survive both browser caches and CDNs that ignore query strings. */
export function fingerprintShellAssets(root) {
  const names=['assets/spice-cinema.css','assets/spice-cinema.js','assets/site.js','assets/pages.js','assets/hb-controls.js','assets/adigun-shell.css','assets/adigun-shell.js','assets/company-chrome.css','assets/hephzibah-behulah-official.jpg'];
  const paths=new Map();
  for(const name of names){
    if(name==='assets/adigun-shell.js'){const path=resolve(root,name);writeFileSync(path,readFileSync(path,'utf8').replace('./hb-controls.js','./'+paths.get('assets/hb-controls.js').split('/').pop()));}
    const hash=createHash('sha256').update(readFileSync(resolve(root,name))).digest('hex').slice(0,12);
    const extension=extname(name),hashed=name.slice(0,-extension.length)+'.'+hash+extension;
    copyFileSync(resolve(root,name),resolve(root,hashed));paths.set(name,hashed);
  }
  function visit(directory) {
    for(const entry of readdirSync(directory,{withFileTypes:true})) {
      const path=resolve(directory,entry.name);
      if(entry.isDirectory())visit(path);
      else if(entry.name.endsWith('.html')) {
        const html=readFileSync(path,'utf8');
        const next=html.replace(/(\b(?:src|href)=)(["'])(\/?assets\/(?:spice-cinema\.(?:css|js)|adigun-shell\.(?:css|js)|company-chrome\.css|site\.js|pages\.js|hephzibah-behulah-official\.jpg))(?:\?[^"']*)?\2/g,
          (_match,attribute,quote,name)=>`${attribute}${quote}${name.startsWith('/')?'/':''}${paths.get(name.replace(/^\//,''))}${quote}`);
        if(next!==html)writeFileSync(path,next);
      }
    }
  }
  visit(root);
  return Object.fromEntries(paths);
}
