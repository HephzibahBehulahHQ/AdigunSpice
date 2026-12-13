import { readFileSync,writeFileSync,readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
/** Adapt the original page behaviors to the fixed corporate content region; native Studio scripts are untouched. */
export function adaptScrollScript(source) {
  let s=source.replace(/(?<![\w.])scrollY\b/g,'pageY()').replace(/(?<![\w.])scrollTo\(/g,'pageScrollTo(').replace(/(?<![\w.])innerHeight\b/g,'pageHeight()').replace(/doc\.documentElement\.scrollHeight/g,'pageScrollHeight()');
  s=s.replace(/(?<![\w.])addEventListener\('scroll',/g,"scrollHost.addEventListener('scroll',");
  s=s.replace(/querySelector\('header\.top'\)/g,"querySelector('.foundation-header')").replace(/\$\('header\.top'\)/g,"$('.foundation-header')");
  const helpers=`\n  var scrollHost = document.getElementById('spice-reference') || document.getElementById('landing-content') || window;
  function pageY(){return scrollHost===window?window.scrollY:scrollHost.scrollTop;}
  function pageHeight(){return scrollHost===window?window.innerHeight:scrollHost.clientHeight;}
  function pageScrollHeight(){return scrollHost===window?document.documentElement.scrollHeight:scrollHost.scrollHeight;}
  function pageScrollTo(x,y){scrollHost.scrollTo(x,y);}\n`;
  return s.replace("'use strict';","'use strict';"+helpers);
}
export function adaptPageRuntimes(root) {
  for(const name of ['assets/site.js','assets/pages.js','manual/manual.js']) {
    const path=resolve(root,name);
    let script=adaptScrollScript(readFileSync(path,'utf8'));
    if(name==='manual/manual.js') {
      // Focus starts loading the index. Input may arrive while that request is pending;
      // rerun with the current query after it loads instead of dropping those keystrokes.
      const before='prep(window.BSManualIndex); then(); } };';
      if(!script.includes(before))throw Error('Manual search loader changed; review its pending-query handling.');
      script=script.replace(before,'prep(window.BSManualIndex); then(); run(); } };');
    }
    writeFileSync(path,script);
  }
  const hash=createHash('sha256').update(readFileSync(resolve(root,'manual/manual.js'))).digest('hex').slice(0,12);
  function versionManual(directory) {
    for(const entry of readdirSync(directory,{withFileTypes:true})) {
      const path=resolve(directory,entry.name);
      if(entry.isDirectory())versionManual(path);
      else if(entry.name.endsWith('.html')) {
        const html=readFileSync(path,'utf8');
        writeFileSync(path,html.replace(/(\/manual\/manual\.js\?v=)[^"']+/g,`$1${hash}`));
      }
    }
  }
  versionManual(resolve(root,'manual'));
}
