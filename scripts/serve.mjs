import { createServer } from 'node:http';
import { createReadStream, statSync, existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
export const root = resolve(import.meta.dirname, '../dist');
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.wasm':'application/wasm', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2', '.webm':'video/webm', '.mp4':'video/mp4', '.txt':'text/plain; charset=utf-8' };
export const server = createServer((req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  if (path.startsWith('/api/') || path === '/mcp' || path.startsWith('/oauth/')) {
    res.writeHead(503, { 'content-type':'application/json', 'cache-control':'no-store' }).end(JSON.stringify({ error:{ code:'service_unavailable', message:'AdigunSpice hosting service is not configured. Local editing, simulation and downloads remain available.' } })); return;
  }
  let file = resolve(root, '.' + path);
  if ((file === root || file.startsWith(root + sep)) && existsSync(file) && statSync(file).isDirectory()) file = resolve(file,'index.html');
  if (!existsSync(file) && path.endsWith('.html')) {
    const alias=resolve(root,'.'+path.slice(0,-5),'index.html');
    if(alias.startsWith(root+sep)&&existsSync(alias))file=alias;
  }
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end('Not found'); return; }
  const size = statSync(file).size;
  const headers = { 'content-type':types[extname(file)] || 'application/octet-stream', 'x-content-type-options':'nosniff', 'referrer-policy':'same-origin', 'cache-control':'no-cache', 'accept-ranges':'bytes' };
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  if (range) {
    const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, { 'content-range':`bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...headers, 'content-range':`bytes ${start}-${end}/${size}`, 'content-length':end-start+1 });
    if (req.method === 'HEAD') res.end(); else createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...headers, 'content-length':size });
    if (req.method === 'HEAD') res.end(); else createReadStream(file).pipe(res);
  }
});
if (process.argv[1] === import.meta.filename) {
  if (!existsSync(resolve(root, 'native/index.html'))) throw new Error('Run npm run build before starting AdigunSpice.');
  server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('AdigunSpice listening on port ' + (process.env.PORT || 3000)));
}
