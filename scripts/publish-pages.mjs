// Publish the reviewed build into the existing GitHub Pages main/root layout.
// This prepares local files only. Commit/push/merge remain explicit release steps.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root=resolve(import.meta.dirname,'..');
const dist=resolve(root,'dist');
const manifestPath=resolve(root,'pages-manifest.json');
function files(directory,prefix='') {
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const path=prefix+entry.name;
    if(entry.isSymbolicLink())throw Error(`Publication cannot contain symlinks: ${path}`);
    return entry.isDirectory()?files(resolve(directory,entry.name),path+'/'):[path];
  });
}
const version=JSON.parse(readFileSync(resolve(dist,'version.json'),'utf8'));
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
if(!head.startsWith(version.commit))throw Error('Rebuild the current source commit before publishing.');
const paths=files(dist).sort();
const previous=existsSync(manifestPath)?JSON.parse(readFileSync(manifestPath,'utf8')).files:[];
const generated=new Set(previous.map(file=>file.path));
const tracked=new Set(execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).split('\0'));
// Source documentation can coexist with published documentation, but must never be overwritten.
for(const path of paths)if(tracked.has(path)&&!generated.has(path))throw Error(`Publication would overwrite source: ${path}`);
const entries=paths.map(path=>{
  const contents=readFileSync(resolve(dist,path));
  return {path,bytes:contents.length,sha256:createHash('sha256').update(contents).digest('hex')};
});
for(const path of paths){mkdirSync(dirname(resolve(root,path)),{recursive:true});copyFileSync(resolve(dist,path),resolve(root,path));}
writeFileSync(resolve(root,'.nojekyll'),'');
writeFileSync(resolve(root,'CNAME'),'adigunspice.hephzibahbehulah.com\n');
writeFileSync(resolve(root,'release.json'),JSON.stringify({product:'Adigun Spice',sourceCommit:head,version:version.version,builtAt:version.date,stage:'partial implementation',unconfigured:['accounts','server trial','BOT','share','MCP','report']},null,2)+'\n');
writeFileSync(manifestPath,JSON.stringify({sourceCommit:head,files:entries},null,2)+'\n');
console.log(`Prepared ${entries.length} files for the existing GitHub Pages main/root site. No remote action performed.`);
