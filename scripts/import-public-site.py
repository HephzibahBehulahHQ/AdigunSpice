"""Import the original public website into a local, resumable source snapshot.
This is an explicit authoring tool, never a build-time/runtime prerequisite.
"""
import argparse, concurrent.futures, gzip, hashlib, json, pathlib, re, threading, time, urllib.parse, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
UA='Mozilla/5.0 (compatible; AdigunSpice public-source import)'

def get(url):
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=30) as r:
    return r.read(),r.headers.get('Content-Type',''),r.geturl()
  except Exception:
   if attempt==2:raise
   time.sleep(attempt+1)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--workers',type=int,default=6);ap.add_argument('--sitemap');args=ap.parse_args()
 dest=ROOT/'site';dest.mkdir(exist_ok=True)
 if args.sitemap:xml=pathlib.Path(args.sitemap).read_bytes()
 else:xml=get('https://bspicesim.com/sitemap.xml')[0]
 (dest/'sitemap.source.xml').write_bytes(xml)
 urls=re.findall(r'<loc>([^<]+)',xml.decode())
 urls=sorted(set(urls),key=lambda u:('/part/' in u,u))
 (dest/'routes.json').write_text(json.dumps([urllib.parse.urlsplit(u).path for u in urls],indent=2)+'\n')
 journal=dest/'pages.jsonl';done={}
 if journal.exists():
  for line in journal.read_text().splitlines():
   j=json.loads(line)
   if j.get('ok') and (dest/j['file']).exists():done[j['url']]=j
 pending=[u for u in urls if u not in done]
 print(f'{len(urls)} routes, {len(done)} already saved, {len(pending)} to import',flush=True)
 def one(u):
  try:
   body,ct,final=get(u)
   if 'text/html' not in ct:raise ValueError('Not HTML: '+ct)
   path=urllib.parse.urlsplit(u).path
   key=hashlib.sha256(path.encode()).hexdigest()
   rel='pages/'+key[:2]+'/'+key+'.html.gz';out=dest/rel;out.parent.mkdir(parents=True,exist_ok=True)
   out.write_bytes(gzip.compress(body,compresslevel=9,mtime=0))
   return {'url':u,'path':path,'file':rel,'bytes':len(body),'sha256':hashlib.sha256(body).hexdigest(),'ok':True}
  except Exception as e:return {'url':u,'path':urllib.parse.urlsplit(u).path,'ok':False,'error':str(e)}
 with journal.open('a') as log,concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
  for n,j in enumerate(pool.map(one,pending),1):
   log.write(json.dumps(j)+'\n');log.flush()
   if j['ok']:done[j['url']]=j
   if n%100==0 or not j['ok']:print(f'{len(done)}/{len(urls)} saved; last {j["path"]} {"OK" if j["ok"] else j["error"]}',flush=True)
 summary={'expected':len(urls),'saved':len(done),'failed':len(urls)-len(done),'source':'https://bspicesim.com/'}
 (dest/'coverage.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary),flush=True)
 if summary['failed']:raise SystemExit(1)
if __name__=='__main__':main()
