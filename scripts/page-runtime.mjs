import { readFileSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
/** Adapt the original page behaviors to the fixed corporate content region; native Studio scripts are untouched. */
export function adaptScrollScript(source) {
  let s=source.replace(/(?<![\w.])scrollY\b/g,'pageY()').replace(/(?<![\w.])scrollTo\(/g,'pageScrollTo(').replace(/(?<![\w.])innerHeight\b/g,'pageHeight()').replace(/doc\.documentElement\.scrollHeight/g,'pageScrollHeight()');
  s=s.replace(/(?<![\w.])addEventListener\('scroll',/g,"scrollHost.addEventListener('scroll',");
  s=s.replace(/querySelector\('header\.top'\)/g,"querySelector('.foundation-header')").replace(/\$\('header\.top'\)/g,"$('.foundation-header')");
  const helpers=`\n  var scrollHost = document.getElementById('landing-content') || window;
  function pageY(){return scrollHost===window?window.scrollY:scrollHost.scrollTop;}
  function pageHeight(){return scrollHost===window?window.innerHeight:scrollHost.clientHeight;}
  function pageScrollHeight(){return scrollHost===window?document.documentElement.scrollHeight:scrollHost.scrollHeight;}
  function pageScrollTo(x,y){scrollHost.scrollTo(x,y);}\n`;
  return s.replace("'use strict';","'use strict';"+helpers);
}
export function adaptPageRuntimes(root) {
  for(const name of ['assets/site.js','assets/pages.js','manual/manual.js']) {
    const path=resolve(root,name);writeFileSync(path,adaptScrollScript(readFileSync(path,'utf8')));
  }
}
