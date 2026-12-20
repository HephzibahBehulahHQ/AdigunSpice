// Access must be checked online. Never store or synthesize an editor, project,
// session, account response or trial. Only recover a failed root navigation.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname !== '/' || url.search) return;
  event.respondWith((async () => {
    try {
      // A fresh HTTP cache entry can otherwise mask a failed offline launch.
      const response = await fetch(request, {cache: "no-store"});
      if (response.status < 500) return response;
    } catch { /* Network unavailable. Show a fresh retry page. */ }
    const language = self.navigator.language.split('-')[0];
    const strings = {
      en: ['Connect to the internet to open Studio. If already connected, please try again.', 'Try again'],
      de: ['Zum Öffnen von Studio ist eine Internetverbindung erforderlich. Versuchen Sie es erneut.', 'Erneut versuchen'],
      yo: ['Sopọ̀ mọ́ Íńtánẹ́ẹ̀tì láti ṣí Studio. Tí o bá ti sopọ̀, gbìyànjú lẹ́ẹ̀kan sí i.', 'Gbìyànjú lẹ́ẹ̀kan sí i'],
      pcm: ['Connect to internet make Studio open. If you don connect, try again.', 'Try again']
    };
    const lang = Object.hasOwn(strings, language) ? language : 'en';
    const [message, retry] = strings[lang];
    return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1"><title>AdigunSpice</title>
      <style>body{display:grid;place-items:center;min-height:100dvh;margin:0;background:#081421;color:white;font:16px/1.5 system-ui}
      main{padding:1.5rem;max-width:24rem}button{background:#47def4;color:#07141e;font:inherit;border:none;border-radius:8px;padding:.7rem 1.2rem}</style>
      <main><h1>AdigunSpice</h1><p>${message}</p><button onclick="location.reload()">${retry}</button></main></html>`,
      {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  })());
});
