// =====================================================================
// MeuIAgro — aplicativo instalável (PWA)
// Só liga quando o MeuIAgro abre no endereço próprio (Cloudflare Pages,
// localhost). Dentro do claude.ai (artifact em moldura) não faz nada.
// =====================================================================
(function(){
  const proprio = window.top === window && /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator;
  const PWA = window.PWA = {ativo:proprio, convite:null, instalado: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, offline: !navigator.onLine};
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  if(!proprio) return;

  // Manifesto e ícones (colocados aqui para não gerar erro dentro do claude.ai)
  const head = document.head, add = (tag, attrs) => { const e = document.createElement(tag); Object.assign(e, attrs); head.appendChild(e); };
  add('link', {rel:'manifest', href:'manifest.webmanifest'});
  add('link', {rel:'apple-touch-icon', href:'icones/apple-touch-icon.png'});
  add('link', {rel:'icon', href:'icones/favicon-32.png', type:'image/png'});
  add('meta', {name:'apple-mobile-web-app-capable', content:'yes'});
  add('meta', {name:'apple-mobile-web-app-title', content:'MeuIAgro'});
  add('meta', {name:'apple-mobile-web-app-status-bar-style', content:'black-translucent'});

  navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.convite = e; renderSide(); });
  window.addEventListener('appinstalled', () => { PWA.convite = null; PWA.instalado = true; renderSide(); });
  const rede = () => { PWA.offline = !navigator.onLine; const b = document.getElementById('semRede'); if(b) b.hidden = !PWA.offline; };
  window.addEventListener('online', rede); window.addEventListener('offline', rede);
  document.body.insertAdjacentHTML('afterbegin', '<div id="semRede" class="sem-rede" role="status" hidden>Sem internet: pode continuar lançando, os dados ficam guardados neste aparelho.</div>');
  rede();

  A.instalarApp = async () => {
    if(PWA.convite){ PWA.convite.prompt(); try{ await PWA.convite.userChoice; }catch(e){} PWA.convite = null; renderSide(); return; }
    PWA.ajudaIOS = !PWA.ajudaIOS; renderSide();
  };
  const _side = renderSide;
  renderSide = function(){
    _side();
    if(PWA.instalado) return;
    if(!PWA.convite && !ios) return;
    const alvo = document.querySelector('#side');
    if(!alvo) return;
    alvo.insertAdjacentHTML('beforeend', '<div class="instalar"><button class="btn pri" onclick="A.instalarApp()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>Instalar o app</button>'+
      (PWA.ajudaIOS ? '<p>No iPhone, pelo <b>Safari</b>: toque no menu da barra do endereço (<b>≡</b> ou <b>•••</b>), depois em <b>Compartilhar</b> e em <b>Adicionar à Tela de Início</b>.</p>' : '')+'</div>');
  };
  renderSide();
})();
