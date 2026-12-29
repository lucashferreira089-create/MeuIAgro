// =====================================================================
// MeuIAGRO — MAPA DE VERDADE DOS TALHÕES
//   11109 Desenho dos talhões: marcar os cantos no mapa, marcar o canto onde
//         a pessoa está (GPS) ou trazer o desenho pronto (KML, KMZ, GeoJSON)
//   14305 Mapa de calor passa a usar o contorno real de cada talhão
// t.contorno = [[lat,lng],…] (sem repetir o primeiro ponto). t.contornoEx =
// desenho de exemplo da demonstração (não segue nenhuma fazenda real).
// Fundo: foto de satélite da Esri quando há chave (/api/mapa); sem chave,
// mapa de ruas do OpenStreetMap. NÃO usar o Google: os termos dele proíbem
// desenhar talhão em cima da foto. A foto nunca é guardada no aparelho.
// Localização só quando a pessoa toca no botão (uma leitura por toque).
// =====================================================================
PAGES.push({pg:'11109', n:'Desenho dos talhões', view:'vDesenho'});
Object.assign(ui, {dsF:'', ds:null, dsImp:null, dsMsg:'', dsErr:'', mapaCheia:false});

// ---------- Contas no terreno (metros, projeção local) ----------
const GEO = {
  proj(o){ const k = Math.cos(o[0]*Math.PI/180); return {ida:p => [(p[1]-o[1])*111320*k, (p[0]-o[0])*110574], volta:q => [+(o[0]+q[1]/110574).toFixed(6), +(o[1]+q[0]/(111320*k)).toFixed(6)]}; },
  areaM(q){ let s = 0; q.forEach((a,i) => { const b = q[(i+1)%q.length]; s += a[0]*b[1]-b[0]*a[1]; }); return Math.abs(s)/2; },
  ha(pts){ return pts.length<3 ? 0 : GEO.areaM(pts.map(GEO.proj(pts[0]).ida))/10000; },
  cruza(pts){
    const P = GEO.proj(pts[0]||[0,0]), q = pts.map(P.ida), n = q.length, lado = (a,b,c) => Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    for(let i=0;i<n;i++) for(let j=i+2;j<n;j++){ if(i===0 && j===n-1) continue; const a=q[i],b=q[(i+1)%n],c=q[j],d=q[(j+1)%n]; if(lado(a,b,c)*lado(a,b,d)<0 && lado(c,d,a)*lado(c,d,b)<0) return true; }
    return false;
  },
  // tira pontos que não mudam o desenho (tolerância em metros)
  enxuga(pts, tol){
    if(pts.length<=4) return pts; const P = GEO.proj(pts[0]), q = pts.map(P.ida), fica = new Set([0]);
    let longe = 0; q.forEach((p,i) => { if(Math.hypot(p[0]-q[0][0],p[1]-q[0][1])>Math.hypot(q[longe][0]-q[0][0],q[longe][1]-q[0][1])) longe = i; }); fica.add(longe);
    const pilha = [[0,longe],[longe,q.length]];
    while(pilha.length){ const [i,j] = pilha.pop(), a = q[i], b = q[j%q.length], L = Math.hypot(b[0]-a[0],b[1]-a[1])||1; let m = -1, md = tol; for(let k=i+1;k<j;k++){ const d = Math.abs((b[0]-a[0])*(a[1]-q[k][1])-(a[0]-q[k][0])*(b[1]-a[1]))/L; if(d>md){ md = d; m = k; } } if(m>0){ fica.add(m); pilha.push([i,m],[m,j]); } }
    return pts.filter((_,i) => fica.has(i));
  }
};
const temDesenho = t => Array.isArray(t.contorno) && t.contorno.length>2;

// ---------- Desenhos de exemplo (só na base de demonstração) ----------
const FAZ_ARACATUBA = {PR1:['Araçatuba',-21.262,-50.486],PR2:['Guararapes',-21.335,-50.655],PR3:['Birigui',-21.352,-50.325],PR4:['Bilac',-21.437,-50.492],PR5:['Rubiácea',-21.335,-50.752],PR6:['Santo Antônio do Aracanguá',-20.905,-50.560],PR7:['Valparaíso',-21.275,-50.905],PR8:['Penápolis',-21.475,-50.120],PR9:['Andradina',-20.960,-51.330],PR10:['Mirandópolis',-21.180,-51.145],PR11:['Araçatuba',-21.209,-50.433]};
function desenhosExemplo(d){
  d.propriedades.forEach((f, fi) => {
    const novo = FAZ_ARACATUBA[f.id]; if(!novo || !/fict[ií]cio/i.test(f.proprietario||'')) return;
    f.municipio = novo[0]; f.uf = 'SP'; f.lat = novo[1]; f.lng = novo[2];
    const ts = d.talhoes.filter(t => t.prop===f.id && t.area>0 && !temDesenho(t)).sort((a,b) => String(a.codigo).localeCompare(String(b.codigo))); if(!ts.length) return;
    let sd = 97*(fi+3); const rnd = () => (sd = (sd*9301+49297)%233280)/233280, total = ts.reduce((s,t) => s+t.area, 0), R = Math.sqrt(total*10000/Math.PI), gira = rnd()*Math.PI;
    let per = []; for(let i=0;i<13;i++){ const a = i/13*2*Math.PI, r = R*(0.86+rnd()*0.36), x = Math.cos(a)*r*1.22, y = Math.sin(a)*r*0.86; per.push([x*Math.cos(gira)-y*Math.sin(gira), x*Math.sin(gira)+y*Math.cos(gira)]); }
    const corta = (pol, n, c) => { const o = []; pol.forEach((a,i) => { const b = pol[(i+1)%pol.length], da = a[0]*n[0]+a[1]*n[1]-c, db = b[0]*n[0]+b[1]*n[1]-c; if(da<=0) o.push(a); if(da*db<0){ const k = da/(da-db); o.push([a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k]); } }); return o; };
    const f1 = rnd()*6, f2 = rnd()*6, P = GEO.proj([f.lat, f.lng]);
    const divide = (pol, l) => {
      if(l.length===1){
        const q = []; pol.forEach((a,i) => { const b = pol[(i+1)%pol.length], L = Math.hypot(b[0]-a[0],b[1]-a[1]), n = Math.max(1, Math.round(L/110)); for(let k=0;k<n;k++) q.push([a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n]); });
        l[0].contorno = GEO.enxuga(q.map(p => { const x = p[0]+48*Math.sin(p[1]/330+f1), y = p[1]+48*Math.sin(x/390+f2); return P.volta([x,y]); }), 2); l[0].contornoEx = true; return;
      }
      const soma = l.reduce((s,t) => s+t.area, 0); let m = 1, ac = l[0].area; while(m<l.length-1 && ac+l[m].area/2<soma/2) ac += l[m++].area;
      // corta atravessado no lado mais comprido, com um carreador de 8 m no meio
      let ang = 0, maior = 0; for(let g=0;g<12;g++){ const n = [Math.cos(g*Math.PI/12),Math.sin(g*Math.PI/12)], v = pol.map(p => p[0]*n[0]+p[1]*n[1]), w = Math.max(...v)-Math.min(...v); if(w>maior){ maior = w; ang = g*Math.PI/12; } }
      const n = [Math.cos(ang),Math.sin(ang)], v = pol.map(p => p[0]*n[0]+p[1]*n[1]), alvo = GEO.areaM(pol)*ac/soma; let lo = Math.min(...v), hi = Math.max(...v);
      for(let i=0;i<40;i++){ const c = (lo+hi)/2; if(GEO.areaM(corta(pol,n,c))<alvo) lo = c; else hi = c; }
      divide(corta(pol,n,lo-4), l.slice(0,m)); divide(corta(pol,[-n[0],-n[1]],-(lo+4)), l.slice(m));
    };
    divide(per, ts);
  });
  d.mapaV1 = true;
}
{ const _seed = seedDemo; seedDemo = function(){ const d = _seed(); if(ehBaseDemo(d)) desenhosExemplo(d); return d; }; }
if(ehBaseDemo(S) && !S.mapaV1){ desenhosExemplo(S); save(); }

// ================= O mapa (um só, reaproveitado entre as telas) =================
const MAPA = {m:null, div:null, camada:null, fundo:null, chave:undefined, tipo:'foto', foco:'', segura:false, erros:0, bons:0, carregando:null};
function carregarLeaflet(){
  return MAPA.carregando = MAPA.carregando || new Promise((ok, falha) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'vendor/leaflet.css'; document.head.appendChild(c);
    const s = document.createElement('script'); s.src = 'vendor/leaflet.js'; s.onload = ok; s.onerror = () => { MAPA.carregando = null; s.remove(); c.remove(); falha(new Error('mapa')); }; document.head.appendChild(s);
  }).then(async () => { try { const r = await fetch('api/mapa'); MAPA.chave = r.ok ? (await r.json()).chave || '' : ''; } catch(e){ MAPA.chave = ''; } });
}
function fundoMapa(){
  if(MAPA.fundo) MAPA.fundo.remove(); MAPA.erros = MAPA.bons = 0; const foto = MAPA.tipo==='foto' && MAPA.chave;
  MAPA.fundo = foto
    ? L.tileLayer('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(MAPA.chave), {maxNativeZoom:18, maxZoom:20, attribution:'Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> | Esri, Vantor, Earthstar Geographics'})
    : L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxNativeZoom:19, maxZoom:20, attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'});
  MAPA.fundo.on('tileerror', () => { MAPA.erros++; avisoFundo(); }).on('tileload', () => { MAPA.bons++; if(MAPA.bons===1 && pedidoMapa) pintarMapa(); avisoFundo(); }).addTo(MAPA.m);
  avisoFundo();
}
function avisoFundo(){
  const e = $('mapaAviso'); if(!e) return;
  e.textContent = MAPA.erros>2 && !MAPA.bons ? (/claude/.test(location.hostname) ? 'Nesta prévia a foto de satélite não aparece. Ela só abre no app.' : 'O fundo do mapa não carregou. Confira a internet.') : MAPA.chave==='' ? 'Falta ligar a foto de satélite. Por enquanto aparece o mapa de ruas.' : '';
  e.hidden = !e.textContent; const b = $('mapaTipo'); if(b){ b.hidden = !MAPA.chave; b.textContent = MAPA.tipo==='foto' ? 'Ver ruas' : 'Ver foto'; }
}
// O mapa fica parado dentro da tela (o dedo rola a página). Só mexe em tela cheia ou desenhando.
const temFoto = () => MAPA.tipo==='foto' && !!MAPA.chave && MAPA.bons>0;
const caixaMapa = (cls, cartao) => '<div class="mapa '+(cls||'')+(ui.mapaCheia?' cheia':'')+'">'+(cls==='grande'?'':'<button type="button" class="mapa-b abre" onclick="A.mapaCheia()">'+(ui.mapaCheia?'Fechar':'Tela cheia')+'</button>')+(cartao||'')+'<div id="mapaT" class="mapa-t" role="application" aria-label="Mapa dos talhões"><p>Abrindo o mapa…</p></div><button type="button" class="mapa-b" id="mapaTipo" hidden onclick="A.mapaTipo()">Ver ruas</button></div><p class="mapa-av" id="mapaAviso" hidden></p>';
// o = {foco, ate:[pts], poligonos:[{t,cor,on}], toque(id), desenha:bool}
let pedidoMapa = null;
function montarMapa(){
  const al = $('mapaT'), o = pedidoMapa; if(!al || !o) return;
  if(!window.L || MAPA.chave===undefined){ carregarLeaflet().then(montarMapa, () => { const x = $('mapaT'); if(x) x.innerHTML = '<p>O mapa não abriu. Confira a internet e tente de novo.</p>'; }); return; }
  if(!MAPA.m){
    MAPA.div = document.createElement('div'); MAPA.div.className = 'mapa-l'; al.replaceChildren(MAPA.div);
    MAPA.m = L.map(MAPA.div, {zoomControl:false, attributionControl:true, doubleClickZoom:false}).setView([-21.21,-50.45], 9); MAPA.m.attributionControl.setPrefix('');
    L.control.zoom({position:'bottomright', zoomInTitle:'Aproximar', zoomOutTitle:'Afastar'}).addTo(MAPA.m); MAPA.camada = L.layerGroup().addTo(MAPA.m); fundoMapa();
    MAPA.m.on('click', e => { if(ui.ds && pedidoMapa.desenha) A.dsPonto([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]); });
    MAPA.m.on('zoomend', () => MAPA.div.classList.toggle('longe', MAPA.m.getZoom()<13));
  } else if(MAPA.div.parentNode!==al) al.replaceChildren(MAPA.div);
  MAPA.m.invalidateSize({animate:false}); avisoFundo();
  const livre = !!o.desenha || ui.mapaCheia, alvo = o.foco+(ui.mapaCheia?'+':''); ['dragging','touchZoom','scrollWheelZoom','boxZoom','keyboard'].forEach(k => MAPA.m[k] && MAPA.m[k][livre?'enable':'disable']()); MAPA.div.classList.toggle('parado', !livre);
  if(MAPA.segura){ MAPA.segura = false; MAPA.foco = alvo; }
  if(MAPA.foco!==alvo){ MAPA.foco = alvo; if(o.ate.length>1) MAPA.m.fitBounds(o.ate, {paddingTopLeft:[22,o.desenha?22:60], paddingBottomRight:[22,o.desenha?22:104], maxZoom:17, animate:false}); else if(o.ate.length) MAPA.m.setView(o.ate[0], 15, {animate:false}); }
  MAPA.div.classList.toggle('longe', MAPA.m.getZoom()<13); pintarMapa();
}
function pintarMapa(){
  const o = pedidoMapa, g = MAPA.camada, foto = temFoto(); if(!o) return; g.clearLayers(); MAPA.div.classList.toggle('claro', !foto);
  o.poligonos.forEach(x => {
    const p = L.polygon(x.t.contorno, {color:x.on?(foto?'#fff':'#17321F'):foto?'#fff':x.vazio||o.desenha?'#7C8F74':x.cor, weight:x.on?4.5:2, fillColor:x.vazio?'#fff':x.cor, fillOpacity:o.desenha?.12:x.vazio?(foto?.08:.55):x.on?.7:.5, interactive:!o.desenha, dashArray:x.t.contornoEx&&!x.on?'6 5':null}).addTo(g);
    p.bindTooltip('T'+esc(x.t.codigo||''), {permanent:true, direction:'center', className:'mapa-n'}); if(o.toque && !o.desenha) p.on('click', () => { MAPA.segura = true; o.toque(x.t.id); });
  });
  if(!o.desenha || !ui.ds) return;
  const pts = ui.ds.pts, n = pts.length;
  if(n>1) MAPA.linha = (n>2?L.polygon:L.polyline)(pts, {color:'#FFD34D', weight:4, fillColor:'#FFD34D', fillOpacity:.22, interactive:false}).addTo(g);
  const alca = (p, cls, i) => { const m = L.marker(p, {draggable:true, keyboard:false, icon:L.divIcon({className:'mapa-p '+cls, iconSize:[44,44], html:'<i></i>'})}).addTo(g); return m; };
  pts.forEach((p,i) => { const m = alca(p, i===n-1?'ult':'', i); m.on('drag', e => { pts[i] = [+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]; if(MAPA.linha) MAPA.linha.setLatLngs(pts); painelDs(); }).on('dragend', () => { pintarMapa(); }); });
  if(n>2 && n<=40) pts.forEach((p,i) => { const b = pts[(i+1)%n], meio = [(p[0]+b[0])/2,(p[1]+b[1])/2], poe = q => { pts.splice(i+1, 0, [+q.lat.toFixed(6), +q.lng.toFixed(6)]); pintarMapa(); painelDs(); }; alca(meio, 'meio').on('click', e => poe(e.latlng)).on('dragend', e => poe(e.target.getLatLng())); });
}
{ const _r = render; render = function(){ pedidoMapa = null; _r(); if($('mapaT')) montarMapa(); }; }

// ================= 11109 · Desenho dos talhões =================
{ const _go = A.go; A.go = function(r, o={}){ ui.mapaCheia = false; if(r==='p11109'){ ui.ds = null; ui.dsImp = null; ui.dsErr = ''; if(o.faz) ui.dsF = o.faz; if(o.talhao && tal(o.talhao)){ ui.dsF = tal(o.talhao).prop; abrirDs(o.talhao); } } return _go.call(A, r, o); }; }
function abrirDs(id){ const t = tal(id); ui.ds = {t:id, pts:temDesenho(t) && !t.contornoEx ? t.contorno.map(p => p.slice()) : [], area:false, err:''}; }
const fazDs = () => byId('propriedades', ui.dsF) || S.propriedades.find(f => S.talhoes.some(t => t.prop===f.id)) || S.propriedades.find(f => f.tipo!=='sede');
const centroFaz = f => f && +f.lat && +f.lng ? [[+f.lat, +f.lng]] : [];
Object.assign(A, {
  mapaCheia(){ ui.mapaCheia = !ui.mapaCheia; render(); if(!ui.mapaCheia){ const e = $('mapaT'); if(e) e.scrollIntoView({block:'center'}); } },
  mapaDetalhe(){ ui.mapaCheia = false; render(); const e = $('mpDet'); if(e) e.scrollIntoView({block:'center'}); },
  mapaTipo(){ MAPA.tipo = MAPA.tipo==='foto' ? 'ruas' : 'foto'; fundoMapa(); },
  dsFaz(v){ ui.dsF = v; ui.ds = null; ui.dsImp = null; ui.dsMsg = ''; render(); },
  dsAbrir(id){ abrirDs(id); ui.dsMsg = ''; render(); window.scrollTo(0,0); },
  dsFechar(){ ui.ds = null; render(); },
  dsPonto(p){ const d = ui.ds; if(!d) return; d.pts.push(p); d.err = ''; pintarMapa(); painelDs(); },
  dsVoltar(){ ui.ds.pts.pop(); ui.ds.err = ''; pintarMapa(); painelDs(); },
  dsLimpar(){ ui.ds.pts = []; ui.ds.err = ''; pintarMapa(); painelDs(); },
  dsArea(v){ ui.ds.area = v; },
  dsAqui(marcar){
    const diz = t => { if(ui.ds){ ui.ds.err = t; painelDs(); } else { ui.dsErr = t; const e = $('dsErr'); if(e){ e.textContent = t; e.hidden = !t; } } };
    if(!navigator.geolocation) return diz('Este aparelho não informa a localização.'); diz('Procurando onde você está…');
    navigator.geolocation.getCurrentPosition(r => {
      const p = [+r.coords.latitude.toFixed(6), +r.coords.longitude.toFixed(6)], e = Math.round(r.coords.accuracy); if(!MAPA.m) return;
      if(!marcar){ diz(''); return MAPA.m.setView(p, 16); }
      if(!ui.ds) return; if(e>25) return diz('O sinal está com erro de '+e+' metros. Fique a céu aberto e tente de novo.');
      ui.ds.pts.push(p); ui.ds.err = ''; MAPA.m.setView(p, Math.max(16, MAPA.m.getZoom())); pintarMapa(); painelDs();
    }, x => diz(x.code===1 ? 'A localização está bloqueada para este site. Libere nos ajustes do celular.' : 'Não consegui achar a sua localização. Tente de novo a céu aberto.'), {enableHighAccuracy:true, timeout:20000, maximumAge:0});
  },
  dsSalvar(){
    const d = ui.ds, t = tal(d.t), erro = x => { d.err = x; painelDs(); };
    if(d.pts.length<3) return erro('Marque pelo menos 3 cantos.');
    if(GEO.cruza(d.pts)) return erro('As linhas do desenho se cruzam. Arraste os cantos até desfazer o nó.');
    const ha = +GEO.ha(d.pts).toFixed(2); if(ha<0.01) return erro('O desenho ficou pequeno demais.');
    if(d.area && (t.outrasVar||[]).reduce((s,o) => s+(+o.area||0), 0)>=ha) return erro('A área do desenho é menor que a soma das outras variedades deste talhão. Corrija as variedades no cadastro.');
    t.contorno = d.pts; delete t.contornoEx; if(d.area) t.area = ha; save(); ui.ds = null; ui.dsMsg = 'Desenho do '+t.nome+' salvo'+(d.area?' e área atualizada para '+fmt(ha,2)+' ha':'')+'.'; render();
  },
  dsApagar(){ const d = ui.ds, t = tal(d.t); if(!d.apagar){ d.apagar = true; return render(); } delete t.contorno; delete t.contornoEx; save(); ui.ds = null; ui.dsMsg = 'Desenho do '+t.nome+' apagado.'; render(); },
  async dsArquivo(f){
    if(!f) return; ui.dsErr = ''; ui.dsMsg = '';
    try {
      const l = await lerDesenhos(f), ts = S.talhoes.filter(t => t.prop===fazDs().id), usados = new Set(); if(!l.length) throw new Error('vazio');
      ui.dsImp = l.slice(0,300).map(x => { const num = (x.nome.match(/\d+/g)||[]).pop(), c = ts.find(t => !usados.has(t.id) && num && +t.codigo===+num); if(c) usados.add(c.id); return Object.assign(x, {t:c?c.id:''}); });
    } catch(e){ ui.dsImp = null; ui.dsErr = e.message==='vazio' ? 'Não achei nenhum desenho de área nesse arquivo.' : 'Não consegui ler esse arquivo. Use KML, KMZ ou GeoJSON.'; }
    render();
  },
  dsImpSet(i, v){ if(v) ui.dsImp.forEach((x,j) => { if(j!==i && x.t===v) x.t = ''; }); ui.dsImp[i].t = v; render(); },
  dsImpSair(){ ui.dsImp = null; render(); },
  dsImpSalvar(){ const l = ui.dsImp.filter(x => x.t); if(!l.length){ ui.dsErr = 'Escolha o talhão de pelo menos um desenho.'; return render(); } l.forEach(x => { const t = tal(x.t); t.contorno = x.pts; delete t.contornoEx; }); save(); ui.dsImp = null; ui.dsErr = ''; MAPA.foco = ''; ui.dsMsg = l.length+(l.length===1?' desenho salvo.':' desenhos salvos.')+' A área do cadastro não mudou.'; render(); }
});
function painelDs(){
  const d = ui.ds, e = $('dsInfo'); if(!d || !e) return; const n = d.pts.length, ha = GEO.ha(d.pts), t = tal(d.t);
  e.innerHTML = n<3 ? '<b>'+(n?n+(n===1?' canto marcado':' cantos marcados'):'Toque em cada canto do talhão')+'</b><small>'+(n?'Continue até fechar a volta.':'Vá seguindo a divisa, na ordem.')+'</small>' : '<b>'+fmt(ha,2)+' ha</b><small>no cadastro: '+fmt(t.area,2)+' ha · '+n+' cantos</small>';
  const x = $('dsErrD'); x.textContent = d.err; x.hidden = !d.err; $('dsSalvar').disabled = n<3; $('dsVoltar').disabled = $('dsLimpar').disabled = !n; $('dsAreaL').hidden = n<3 || Math.abs(ha-t.area)<0.01;
}
function vDesenho(P){
  const f = fazDs(); if(!f) return pageHead(P, 'Primeiro cadastre uma fazenda e os talhões dela.', '<button class="btn pri" onclick="A.pg(\'11104\')">Cadastrar fazenda</button>');
  const ts = S.talhoes.filter(t => t.prop===f.id).sort((a,b) => String(a.codigo).localeCompare(String(b.codigo),'pt',{numeric:true})), com = ts.filter(temDesenho), d = ui.ds, outros = com.filter(t => !d || t.id!==d.t);
  const todos = com.flatMap(t => t.contorno), proprio = d && temDesenho(tal(d.t)) ? tal(d.t).contorno : [];
  pedidoMapa = {foco:'ds'+f.id+(d?d.t:''), ate:proprio.length?proprio:todos.length?todos:centroFaz(f), desenha:!!d, toque:id => A.dsAbrir(id), poligonos:outros.map(t => ({t, cor:'#7FD36B', on:false}))};
  if(d){
    const t = tal(d.t); setTimeout(painelDs, 0);
    return '<div class="ds-tela"><div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+esc(t.nome)+'</h1><p>Toque nos cantos do talhão. Errou? Arraste o canto.</p></div><button class="btn" onclick="A.dsFechar()">Voltar</button></div>'+caixaMapa('grande')+
      '<div class="card ds-painel"><div class="ds-info" id="dsInfo" aria-live="polite"></div><div class="note n-red" id="dsErrD" role="alert" hidden></div>'+
      '<div class="row"><button class="btn" id="dsVoltar" onclick="A.dsVoltar()">Desfazer</button><button class="btn" id="dsLimpar" onclick="A.dsLimpar()">Começar de novo</button><button class="btn" onclick="A.dsAqui(true)">Marcar onde estou</button></div>'+
      '<label class="ds-area" id="dsAreaL" hidden><input type="checkbox" '+(d.area?'checked':'')+' onchange="A.dsArea(this.checked)"> <span>Usar a área do desenho no cadastro. Isso muda o custo por hectare.</span></label>'+
      '<div class="row"><button class="btn pri" id="dsSalvar" onclick="A.dsSalvar()">Salvar desenho</button>'+(temDesenho(t)?'<button class="btn" onclick="A.dsApagar()">'+(d.apagar?'Confirmar: apagar':'Apagar desenho')+'</button>':'')+'</div></div></div>';
  }
  let h = pageHead(P, 'O formato certo de cada talhão, em cima do mapa.')+msgOk(ui.dsMsg)+'<div class="note n-red" id="dsErr" role="alert" style="margin-bottom:14px" '+(ui.dsErr?'':'hidden')+'>'+esc(ui.dsErr)+'</div>';
  if(ui.dsImp) return h+'<div class="card stack"><h2 style="font-size:19px">'+ui.dsImp.length+(ui.dsImp.length===1?' desenho no arquivo':' desenhos no arquivo')+'</h2><p style="margin:0">Diga qual é o talhão de cada um na '+esc(f.nome)+'.</p>'+ui.dsImp.map((x,i) => '<label class="f"><span>'+esc(x.nome||'Sem nome')+' <span class="h">'+fmt(GEO.ha(x.pts),2)+' ha</span></span><select class="i" onchange="A.dsImpSet('+i+',this.value)"><option value="">Não usar</option>'+ts.map(t => '<option value="'+t.id+'" '+(x.t===t.id?'selected':'')+'>T'+esc(t.codigo)+' · '+fmt(t.area,2)+' ha</option>').join('')+'</select></label>').join('')+'<div class="row"><button class="btn pri" onclick="A.dsImpSalvar()">Salvar desenhos</button><button class="btn" onclick="A.dsImpSair()">Cancelar</button></div></div>';
  h += '<label class="f" style="margin-bottom:12px">Fazenda<select class="i" onchange="A.dsFaz(this.value)">'+S.propriedades.filter(x => x.tipo!=='sede').map(x => '<option value="'+x.id+'" '+(x.id===f.id?'selected':'')+'>'+esc(x.nome+(x.municipio?' · '+x.municipio:''))+'</option>').join('')+'</select></label>'+caixaMapa()+
    (com.some(t => t.contornoEx)?'<p class="mut" style="margin:10px 0 0">Linha tracejada é desenho de exemplo, não segue o terreno. Toque no talhão para fazer o certo.</p>':'')+
    '<div class="row" style="margin:14px 0"><button class="btn" onclick="A.dsAqui(false)">Ir para onde estou</button><label class="btn ds-arq">Trazer arquivo pronto<input type="file" class="sr" onchange="A.dsArquivo(this.files[0])"></label></div>'+
    '<p class="mut" style="margin:0 0 14px">Tem o mapa do agrônomo, da usina ou do Google Earth? Traga em KML, KMZ ou GeoJSON.</p>';
  if(!ts.length) return h+'<div class="card stack"><p style="margin:0">Esta fazenda ainda não tem talhão.</p><button class="btn pri" onclick="A.pg(\'11105\',{novo:true,faz:\''+f.id+'\'})">Cadastrar talhão</button></div>';
  return h+'<div class="card"><h2 style="font-size:19px;margin-bottom:6px">Talhões</h2>'+ts.map(t => '<button type="button" class="ds-ln" onclick="A.dsAbrir(\''+t.id+'\')"><span><b>T'+esc(t.codigo)+'</b> · '+esc(cult(t.cultura).nome)+' · '+fmt(t.area,1)+' ha</span><span class="badge '+(!temDesenho(t)?'b-warn':t.contornoEx?'b-grey':'b-ok')+'">'+(!temDesenho(t)?'Falta desenhar':t.contornoEx?'Exemplo':'Desenhado')+'</span></button>').join('')+'</div>';
}

// ---------- Ler arquivo pronto ----------
async function abrirKmz(buf){
  const v = new DataView(buf), n = buf.byteLength; let i = n-22; while(i>=0 && v.getUint32(i,true)!==0x06054b50) i--; if(i<0) throw new Error('zip');
  let p = v.getUint32(i+16,true); const q = v.getUint16(i+10,true);
  for(let k=0;k<q;k++){
    const met = v.getUint16(p+10,true), tam = v.getUint32(p+20,true), nl = v.getUint16(p+28,true), ini = v.getUint32(p+42,true), nome = new TextDecoder().decode(new Uint8Array(buf,p+46,nl));
    if(/\.kml$/i.test(nome)){ const d = ini+30+v.getUint16(ini+26,true)+v.getUint16(ini+28,true), b = new Uint8Array(buf,d,tam); return met===0 ? new TextDecoder().decode(b) : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
    p += 46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  throw new Error('zip');
}
async function lerDesenhos(f){
  if(f.size>8e6) throw new Error('grande');
  const buf = await f.arrayBuffer(), cab = new Uint8Array(buf,0,Math.min(2,buf.byteLength)), txt = cab[0]===0x50 && cab[1]===0x4B ? await abrirKmz(buf) : new TextDecoder().decode(buf), out = [];
  const poe = (nome, c) => {   // c = [[lng,lat],…]
    let p = c.map(x => [+(+x[1]).toFixed(6), +(+x[0]).toFixed(6)]).filter(x => Math.abs(x[0])<=90 && Math.abs(x[1])<=180);
    if(p.length>1 && p[0][0]===p[p.length-1][0] && p[0][1]===p[p.length-1][1]) p.pop();
    p = GEO.enxuga(p, 1.5); if(p.length>2 && !GEO.cruza(p)) out.push({nome:String(nome||'').trim().slice(0,80), pts:p});
  };
  if(/^\s*[{[]/.test(txt)){
    const j = JSON.parse(txt), nomeDe = o => { const k = Object.keys(o||{}).find(k => /^(name|nome|talh[aã]o|cod.*|id)$/i.test(k)); return k ? o[k] : ''; };
    const geo = (g, n) => { if(!g) return; if(g.type==='Polygon') poe(n, g.coordinates[0]); else if(g.type==='MultiPolygon') g.coordinates.forEach(c => poe(n, c[0])); else if(g.type==='GeometryCollection') g.geometries.forEach(x => geo(x, n)); };
    (j.type==='FeatureCollection' ? j.features : [j]).forEach(x => x.type==='Feature' ? geo(x.geometry, nomeDe(x.properties)) : geo(x, ''));
  } else {
    const x = new DOMParser().parseFromString(txt.replace(/^\uFEFF/,''), 'text/xml'), tag = (e,n) => [...e.getElementsByTagNameNS('*',n)]; if(tag(x,'parsererror').length) throw new Error('xml');
    tag(x,'Placemark').forEach(pm => { const nm = tag(pm,'name')[0]; tag(pm,'Polygon').forEach(pg => { const ob = tag(pg,'outerBoundaryIs')[0] || pg, c = tag(ob,'coordinates')[0]; if(c) poe(nm?nm.textContent:'', c.textContent.trim().split(/\s+/).map(s => s.split(','))); }); });
  }
  return out;
}

// ================= 14305 · Mapa de calor no terreno =================
const COR_MAPA = {alto:'#FF4B2E',vermelho:'#FF4B2E',medio:'#FFC23A',amarelo:'#FFC23A',baixo:'#5FC95A',verde:'#5FC95A',tratado:'#5AB4E8',colhendo:'#5AB4E8',nada:'#9DB8A6',andamento:'#9DB8A6',falta:'#9DB8A6'};
function mapaCalorTerreno(fs, inf, f, pr, NV){
  const alvo = fs.find(x => f.sel && x.ts.some(t => t.id===f.sel)) || fs.find(x => x.ts.some(temDesenho)), com = fs.flatMap(x => x.ts.filter(temDesenho)); if(!alvo || !com.length) return '';
  const pts = alvo.ts.filter(temDesenho).flatMap(t => t.contorno);
  const st = f.sel && inf[f.sel] && temDesenho(tal(f.sel)) ? tal(f.sel) : null, si = st && inf[st.id];
  const cartao = st ? '<div class="mapa-card"><i style="background:'+(COR_MAPA[si.nv]||'#9DB8A6')+'"></i><span><b>'+esc(st.nome)+'</b><small>'+NV[si.nv]+(pr ? (si.l[0]?' · '+esc(si.l[0].p.nome):'') : si.r.fim && si.r.lucroHa!=null ? ' · '+brl0(si.r.lucroHa)+'/ha' : '')+'</small></span><button type="button" onclick="A.mapaDetalhe()">Ver mais</button></div>' : '';
  pedidoMapa = {foco:'mp'+alvo.p.id, ate:pts, toque:id => A.mpSet('sel', id), poligonos:com.map(t => ({t, cor:COR_MAPA[inf[t.id].nv]||'#9DB8A6', vazio:['nada','andamento','falta'].includes(inf[t.id].nv), on:f.sel===t.id}))};
  return '<h2 class="mapa-h">'+esc(alvo.p.nome)+(alvo.p.municipio?' <small>'+esc(alvo.p.municipio)+'</small>':'')+'</h2>'+caixaMapa('', cartao)+(f.sel && inf[f.sel] && temDesenho(tal(f.sel)) ? detMapa(tal(f.sel), inf[f.sel], pr, NV) : '<p class="mp-nota" style="margin-top:10px">Toque no talhão para ver o motivo.'+(!f.faz&&fs.length>1?' Para ver outra fazenda, escolha acima.':'')+'</p>')+
    (com.some(t => t.contornoEx)?'<p class="mp-nota" style="margin-top:6px">Linha tracejada é desenho de exemplo, não segue o terreno.</p>':'')+'<div class="row" style="margin-top:12px"><button type="button" class="btn" onclick="A.pg(\'11109\',{faz:\''+alvo.p.id+'\'})">Desenhar talhões</button></div>';
}

// ================= Atalhos no cadastro de talhões =================
{ const _t = vTalhoes; vTalhoes = function(P){ const h = _t(P), st = ui.tl;
  if(!st) return h.replace('<button class="btn pri" onclick="A.pg(\'11105\',{novo:true})">', '<button class="btn" onclick="A.pg(\'11109\')">Ver no mapa</button> $&');
  return st.edit==='novo' ? h : h.replace('<button class="btn" onclick="A.pg(\'11105\')">Voltar para a lista</button>', '<div class="row"><button class="btn" onclick="A.pg(\'11109\',{talhao:\''+st.edit+'\'})">'+(temDesenho(tal(st.edit)) && !tal(st.edit).contornoEx?'Ajustar desenho':'Desenhar no mapa')+'</button>$&</div>'); }; }
window.vDesenho = vDesenho;
