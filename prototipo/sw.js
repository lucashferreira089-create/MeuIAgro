// MeuIAgro — service worker: deixa o app abrir sem internet.
// Arquivos do app: tenta a rede primeiro (para pegar a versão nova) e,
// sem sinal, usa a cópia guardada. Imagens e fontes: usa a cópia guardada.
// Ao publicar arquivos novos, aumente VERSAO para limpar as cópias antigas.
const VERSAO = 'meuiagro-v27';
const ARQUIVOS = [
  './', './index.html', './manifest.webmanifest',
  './app.js', './compras-financeiro.js', './lavoura.js', './analises.js', './meteorologia.js', './fazendas.js', './rh.js', './mercado.js', './assistente.js', './whatsapp.js', './pwa.js', './supabase-config.js', './sync.js', './celular.js', './geral.js', './maquinas.js', './custeio.js', './cotacao.js', './indicadores.js', './insumos.js', './motivos.js', './clima.js', './mapa.js', './modo-app.js', './seguranca.js', './vendor/leaflet.js', './vendor/leaflet.css', './vendor/supabase.js', './vendor/591.supabase.js',
  './marca.webp', './marca-topo.webp', './bg.jpg', './fields.jpg',
  './icones/icone-192.png', './icones/icone-512.png', './icones/icone-maskable-512.png', './icones/apple-touch-icon.png', './icones/favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const ehFonte = url => /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
const ehImagem = url => /\.(png|jpg|jpeg|svg|webp|woff2?)$/i.test(url.pathname);
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin && !ehFonte(url)) return;
  // serviço do app (cotações, WhatsApp, local): sempre direto na rede, nunca guardado
  if(url.origin === self.location.origin && url.pathname.startsWith('/api/')) return;
  if(ehFonte(url) || ehImagem(url)){
    // cópia guardada primeiro
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(resp => { const c = resp.clone(); caches.open(VERSAO).then(ca => ca.put(req, c)); return resp; })));
    return;
  }
  // rede primeiro, cópia guardada se estiver sem sinal
  e.respondWith(fetch(req).then(resp => {
    if(resp.ok){ const c = resp.clone(); caches.open(VERSAO).then(ca => ca.put(req, c)); }
    return resp;
  }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
