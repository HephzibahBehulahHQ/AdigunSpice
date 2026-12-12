"""Import static dependencies of the captured public site. Never runs at build/runtime."""
import concurrent.futures,gzip,hashlib,json,pathlib,re,urllib.parse,urllib.request,time
from html.parser import HTMLParser
ROOT=pathlib.Path(__file__).resolve().parents[1]
HOST='https://bspicesim.com'
EXT={'.js','.css','.json','.svg','.png','.jpg','.jpeg','.webp','.gif','.webm','.mp4','.woff','.woff2','.ttf','.wasm','.bsc','.txt','.pdf'}
SKIP=('track.js','signup.js','beacon.min.js')
class Resources(HTMLParser):
 def __init__(self,url):super().__init__();self.url=url;self.links=set()
 def add(self,value):
  u=urllib.parse.urljoin(self.url,value);j=urllib.parse.urlsplit(u)
  if j.netloc=='bspicesim.com' and pathlib.PurePosixPath(j.path).suffix.lower() in EXT and not any(x in j.path for x in SKIP):self.links.add(u)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for key in ['src','poster','data-src','data-poster','data-zoom']:
   if a.get(key):self.add(a[key])
  if tag=='link' and a.get('href'):self.add(a['href'])
  if tag=='a' and a.get('href'):
   full=urllib.parse.urljoin(self.url,a['href']);parts=urllib.parse.urlsplit(full)
   if pathlib.PurePosixPath(parts.path).suffix in {'.pdf','.bsc'}:self.add(full)
   for key,value in urllib.parse.parse_qsl(parts.fragment):
    if key=='u':self.add(urllib.parse.urljoin(full.split('#')[0],value))
  if a.get('srcset'):
   for item in a['srcset'].split(','):self.add(item.strip().split()[0])
links=set()
for line in (ROOT/'site/pages.jsonl').read_text().splitlines():
 j=json.loads(line)
 if not j.get('ok'):continue
 parser=Resources(j['url']);parser.feed(gzip.decompress((ROOT/'site'/j['file']).read_bytes()).decode());links.update(parser.links)
seen=set();receipts=[];failures=[]
def fetch(u):
 j=urllib.parse.urlsplit(u);rel=j.path.lstrip('/');p=ROOT/'public'/rel
 if '..' in pathlib.PurePosixPath(rel).parts:return None
 for attempt in range(3):
  try:
   if p.exists():b=p.read_bytes()
   else:
    with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30) as r:b=r.read()
    p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
   return {'url':u,'path':j.path,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()},b
  except Exception as e:
   if attempt==2:return {'url':u,'error':str(e)},None
   time.sleep(attempt+1)
for depth in range(5):
 batch=sorted(links-seen);seen.update(batch);links=set()
 if not batch:break
 print('pass',depth,'resources',len(batch),flush=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
  for item,b in pool.map(fetch,batch):
   if b is None:failures.append(item);continue
   receipts.append(item)
   u=item['url'];suffix=pathlib.PurePosixPath(urllib.parse.urlsplit(u).path).suffix
   if suffix in ['.css','.js']:
    text=b.decode(errors='replace');p=Resources(u)
    if suffix=='.js':text=re.sub(r'/\*[\s\S]*?\*/|^\s*//.*$', '', text, flags=re.M)
    for value in re.findall(r'url\([\"\']?([^\)\"\']+)',text):p.add(value)
    # Literal module/resource references, not generated filenames or navigation destinations.
    for value in re.findall(r'[\"\']([^\"\'\s]+\.(?:js|css|json|wasm|woff2|svg|png|jpg|webp))(?:\?[^\"\']*)?[\"\']',text):p.add(value)
    links.update(p.links)
report={'source':HOST,'resources':receipts,'failures':failures}
(ROOT/'site/resources.json').write_text(json.dumps(report,indent=2)+'\n')
print('saved',len(receipts),'failed',len(failures),json.dumps(failures[:20]),flush=True)
if failures:raise SystemExit(1)
