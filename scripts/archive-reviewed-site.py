#!/usr/bin/env python3
"""One private-review archive from cached OWNED Git blobs; no checkout/dist duplication or publisher operation."""
import argparse,hashlib,io,json,os,shutil,subprocess,tarfile
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--hosting',required=True);p.add_argument('--output',required=True);a=p.parse_args();root=Path(__file__).resolve().parent.parent

def git(*args):return subprocess.check_output(['git',*args],cwd=root)
def digest(b):return hashlib.sha256(b).hexdigest()
if git('rev-parse','HEAD').decode().strip()!=a.source:raise RuntimeError('Reviewed source head differs')
if subprocess.run(['git','diff','--quiet'],cwd=root).returncode:raise RuntimeError('Commit source changes before packaging')
manifest_bytes=git('show',a.source+':pages-manifest.json');manifest=json.loads(manifest_bytes);old=json.loads(git('show','d8b29e117cc747233ee5bb20e172428cbe951436:pages-manifest.json'))
subprocess.run(['node','--input-type=module','-e',"import{validateManifest}from'./scripts/stage-public-site.mjs';import fs from'node:fs';validateManifest(JSON.parse(fs.readFileSync(0,'utf8')));"],input=manifest_bytes,cwd=root,check=True)
entries={e['path']:e for e in manifest['files']}
if manifest['sourceCommit']!='1f2be5f1e8470e353b1ff1f21ededae9a78ca420':raise RuntimeError('Native build pin changed')
for e in old['files']:
 if e['path']!='index.html' and entries.get(e['path'])!=e:raise RuntimeError('Original public resource omitted/changed: '+e['path'])
if entries['native/assets/bs_wasm_bg-D05R1D5Z.wasm']['sha256']!='a47dd59e31aa1a2c543914dab2163d091e323aeef70b4382e09c09befb96ac9a':raise RuntimeError('Native engine bytes changed')
objects={}
for row in git('ls-tree','-r','-z',a.source).split(b'\0'):
 if row:
  meta,name=row.split(b'\t',1);mode,kind,oid=meta.split()
  if kind==b'blob' and mode in [b'100644',b'100755']:objects[name.decode()]=oid.decode()
hosting=Path(a.hosting).read_bytes();h=json.loads(hosting)
if h.get('static')!={'directory':'dist'} or not h.get('project_id','').startswith('appgprj_'):raise RuntimeError('Invalid private Site hosting identity')
out=Path(a.output).resolve();tmp=out.with_name(out.name+'.partial')
if out.exists() or tmp.exists():raise RuntimeError('Reconcile previous archive before creating another')
proc=subprocess.Popen(['git','-c','remote.origin.promisor=false','cat-file','--batch'],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE)

def read_blob(name):
 oid=objects.get(name)
 if not oid:raise RuntimeError('Reviewed path is absent/nonregular: '+name)
 proc.stdin.write((oid+'\n').encode());proc.stdin.flush();header=proc.stdout.readline().decode().strip().split()
 if len(header)!=3 or header[1]!='blob':raise RuntimeError('Cached owned blob missing: '+name)
 size=int(header[2]);data=proc.stdout.read(size)
 if len(data)!=size or proc.stdout.read(1)!=b'\n':raise RuntimeError('Truncated owned blob: '+name)
 return data

def add(tar,name,data):
 if shutil.disk_usage(out.parent).free-len(data)<100*1024*1024:raise RuntimeError('100MiB reserve reached; stop without omitting resources')
 info=tarfile.TarInfo(name);info.size=len(data);info.mode=0o644;info.mtime=0;tar.addfile(info,io.BytesIO(data))
try:
 with tarfile.open(tmp,'w:gz',compresslevel=6) as tar:
  for e in manifest['files']:
   data=read_blob(e['path'])
   if len(data)!=e['bytes'] or digest(data)!=e['sha256']:raise RuntimeError('Reviewed public byte hash differs: '+e['path'])
   add(tar,'dist/'+e['path'],data)
  for name in ['release.json','CNAME','.nojekyll']:
   data=read_blob(name)
   if name=='CNAME' and data!=b'adigunspice.hephzibahbehulah.com\n':raise RuntimeError('CNAME changed')
   if name=='.nojekyll' and data:raise RuntimeError('nojekyll changed')
   if name=='release.json' and json.loads(data)['sourceCommit']!=manifest['sourceCommit']:raise RuntimeError('Native release identity changed')
   add(tar,'dist/'+name,data)
  add(tar,'.openai/hosting.json',hosting)
 proc.stdin.close();proc.wait(timeout=10)
 if proc.returncode:raise RuntimeError('Owned Git read failed')
 os.replace(tmp,out);s=hashlib.sha256()
 with out.open('rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''):s.update(block)
 receipt={'product':'AdigunSpice','reviewedSource':a.source,'nativeSource':manifest['sourceCommit'],'siteProject':h['project_id'],'publicResources':len(manifest['files']),'originalPublicResources':len(old['files']),'allOriginalResourcesPreserved':True,'intentionalOriginalChange':'index.html cinematic frontend only','allManifestByteHashesVerified':True,'nativeWasmSHA256':entries['native/assets/bs_wasm_bg-D05R1D5Z.wasm']['sha256'],'archive':str(out),'archiveBytes':out.stat().st_size,'archiveSHA256':s.hexdigest(),'manifestSHA256':digest(manifest_bytes),'privateSourceExcluded':True,'diskFreeBytes':shutil.disk_usage(out.parent).free,'status':'complete; not yet saved/deployed'}
 out.with_name(out.name+'.receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt))
except BaseException:
 proc.kill();proc.wait();tmp.unlink(missing_ok=True);raise
