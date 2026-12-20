import { cpSync,existsSync,mkdirSync,rmSync,readFileSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fingerprintShellAssets } from './fingerprint-shell-assets.mjs';
import { rewritePublishedGitHubLinks } from './product-github.mjs';
import { assembleSite } from './site-pages.mjs';
import { adaptPageRuntimes } from './page-runtime.mjs';
const root=resolve(import.meta.dirname,'..');
export function assembleProduct(version) {
rmSync(resolve(root, 'dist'), { recursive: true, force: true });
mkdirSync(resolve(root, 'dist'), { recursive: true });
cpSync(resolve(root, 'public'), resolve(root, 'dist'), { recursive: true });
if(!/^[a-f0-9]{7,40}$/.test(version.commit))throw Error('Native build identity is required.');
const shellPath=resolve(root,'dist/assets/adigun-shell.js');
writeFileSync(shellPath,readFileSync(shellPath,'utf8').replace('__ADIGUN_NATIVE_BUILD__',version.commit));
assembleSite(resolve(root, 'dist'));
for (const name of ['assets/icons/spice-192.png','assets/icons/spice-512.png','assets/spice.webmanifest','spice-worker.js']) {
  cpSync(resolve(root,name), resolve(root,'dist',name));
}
adaptPageRuntimes(resolve(root,'dist'));
fingerprintShellAssets(resolve(root,'dist'));
cpSync(resolve(root, 'simulator/ui/dist-web'), resolve(root, 'dist/native'), { recursive: true });
mkdirSync(resolve(root, 'dist/calc'), {recursive:true});
writeFileSync(resolve(root,'dist/calc/index.html'),readFileSync(resolve(root,'dist/native/index.html'),'utf8').replace('<title>Adigun Spice</title>','<title>Adigun Spice calculators</title>'));
const studioIndex=resolve(root,'dist/native/index.html');
writeFileSync(studioIndex,readFileSync(studioIndex,'utf8').replace('</head>',"<script src=\"/assets/spice-studio-entry.js?v=63f2d37d73c4fc02\"></script>"+'\n</head>'));
mkdirSync(resolve(root, 'dist/view'), {recursive:true});
cpSync(resolve(root, 'simulator/ui/dist-web/viewer/single.html'),resolve(root,'dist/view/index.html'));
writeFileSync(resolve(root, 'dist/version.json'), JSON.stringify(version));
writeFileSync(resolve(root, 'dist/native/version.json'), JSON.stringify(version));
rewritePublishedGitHubLinks(resolve(root,'dist'));
console.log(`AdigunSpice built with native engine; upstream engine version ${version.version}.`);

}
if(process.argv[1]===import.meta.filename){
 const metadata=resolve(root,'simulator/ui/dist-web/adigun-build.json');
 if(!existsSync(metadata))throw new Error('Run npm run build before reassembling the public site.');
 assembleProduct(JSON.parse(readFileSync(metadata,'utf8')));
}
