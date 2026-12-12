import { cpSync,existsSync,mkdirSync,rmSync,readFileSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { assembleSite } from './site-pages.mjs';
import { adaptPageRuntimes } from './page-runtime.mjs';
const root=resolve(import.meta.dirname,'..');
export function assembleProduct(version) {
rmSync(resolve(root, 'dist'), { recursive: true, force: true });
mkdirSync(resolve(root, 'dist'), { recursive: true });
cpSync(resolve(root, 'public'), resolve(root, 'dist'), { recursive: true });
assembleSite(resolve(root, 'dist'));
adaptPageRuntimes(resolve(root,'dist'));
const htmlPath = resolve(root, 'dist/index.html');
const html = readFileSync(htmlPath, 'utf8').replace(/((?:src|href)=")(assets\/(?:adigun-shell\.(?:css|js)|company-chrome\.css|hephzibah-behulah-official\.jpg))(")/g, (_match, before, asset, after) => {
  const hash = createHash('sha256').update(readFileSync(resolve(root, 'dist', asset))).digest('hex').slice(0, 12);
  return `${before}${asset}?v=${hash}${after}`;
});
writeFileSync(htmlPath, html);
cpSync(resolve(root, 'simulator/ui/dist-web'), resolve(root, 'dist/native'), { recursive: true });
mkdirSync(resolve(root, 'dist/calc'), {recursive:true});
writeFileSync(resolve(root,'dist/calc/index.html'),readFileSync(resolve(root,'dist/native/index.html'),'utf8').replace('<title>Adigun Spice</title>','<title>Adigun Spice calculators</title>'));
mkdirSync(resolve(root, 'dist/view'), {recursive:true});
cpSync(resolve(root, 'simulator/ui/dist-web/viewer/single.html'),resolve(root,'dist/view/index.html'));
writeFileSync(resolve(root, 'dist/version.json'), JSON.stringify(version));
writeFileSync(resolve(root, 'dist/native/version.json'), JSON.stringify(version));
console.log(`AdigunSpice built with native engine; upstream engine version ${version.version}.`);

}
if(process.argv[1]===import.meta.filename){
 const metadata=resolve(root,'simulator/ui/dist-web/adigun-build.json');
 if(!existsSync(metadata))throw new Error('Run npm run build before reassembling the public site.');
 assembleProduct(JSON.parse(readFileSync(metadata,'utf8')));
}
