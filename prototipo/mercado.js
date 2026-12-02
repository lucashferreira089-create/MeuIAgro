// =====================================================================
// MeuIAgro — "HOJE NO AGRO" na tela inicial
// Faixa girando no topo (tipo letreiro): tempo de onde a pessoa está, dólar,
// euro e as cotações acompanhadas (51101). Tocar abre o painel com detalhes.
// Tempo: a localização do celular é pedida uma vez ao abrir o app (leitura
// única, o GPS desliga em seguida; reaproveita a posição por 15 min). Sem
// permissão, usa a cidade aproximada pela internet (/api/local).
// Fontes grátis e sem cadastro. Os últimos valores ficam guardados no
// aparelho: sem internet, mostra o que tinha com o horário.
// Dentro do claude.ai a rede é bloqueada: a faixa só busca no app próprio.
// =====================================================================

const MERC_KEY = 'meuiagro-mercado';
let MC = (() => { try{ return JSON.parse(localStorage.getItem(MERC_KEY)) || {}; }catch(e){ return {}; } })();
const salvarMC = () => { try{ localStorage.setItem(MERC_KEY, JSON.stringify(MC)); }catch(e){} };
const podeBuscar = () => window.top === window && /^https?:$/.test(location.protocol);
const horaCurta = t => t ? new Date(t).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '';
const CLIMA = c => c===0 ? ['Céu limpo','sol'] : c<=2 ? ['Poucas nuvens','solnuvem'] : c===3 ? ['Nublado','nuvem'] : c<=48 ? ['Neblina','nuvem'] : c<=57 ? ['Garoa','chuva'] : c<=67 ? ['Chuva','chuva'] : c<=77 ? ['Neve','nuvem'] : c<=82 ? ['Pancadas de chuva','chuva'] : ['Tempestade','raio'];
const ICO_CLIMA = {
  sol:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  solnuvem:'<circle cx="8" cy="8" r="3.5"/><path d="M8 1.5v1.5M1.5 8H3M3.4 3.4l1 1M12.6 3.4l-1 1"/><path d="M9 20h9a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.6A3.3 3.3 0 0 0 9 20z"/>',
  nuvem:'<path d="M7 19h10a4.5 4.5 0 0 0 .6-9 6.5 6.5 0 0 0-12.4 2.2A3.5 3.5 0 0 0 7 19z"/>',
  chuva:'<path d="M7 15h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  raio:'<path d="M7 14h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 14z"/><path d="M12 14l-2 4h3l-2 4"/>'
};
const svgClima = (k, t) => '<svg width="'+(t||26)+'" height="'+(t||26)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICO_CLIMA[k]||ICO_CLIMA.nuvem)+'</svg>';
const fazendasComGPS = () => (S.propriedades||[]).filter(f => f.tipo!=='sede' && f.lat!=='' && f.lat!=null && f.lng!=='' && f.lng!=null && !isNaN(+f.lat) && !isNaN(+f.lng));
function fazTempo(){ return MC.aqui ? {id:'aqui', nome:MC.aqui.nome, lat:MC.aqui.lat, lng:MC.aqui.lng} : null; }
// nome curto do lugar: a fazenda do cadastro se estiver a até 15 km, senão a cidade (pelo IP) ou "Aqui"
function nomeLugar(){
  const a = MC.aqui; if(!a) return '';
  const km = f => { const R = 6371, r = x => x*Math.PI/180, dLa = r(f.lat - a.lat), dLo = r(f.lng - a.lng);
    return 2*R*Math.asin(Math.sqrt(Math.sin(dLa/2)**2 + Math.cos(r(a.lat))*Math.cos(r(+f.lat))*Math.sin(dLo/2)**2)); };
  const perto = fazendasComGPS().map(f => [f, km(f)]).sort((x, y) => x[1] - y[1])[0];
  if(perto && perto[1] <= 15) return perto[0].nome.replace(/^Fazenda\s+/i, '');
  return a.origem==='ip' ? a.nome.replace(' (aproximado)', '') : 'Aqui';
}
// cidade de onde a temperatura foi pega (pelo GPS: endereço reverso; pela internet: cidade do IP)
function cidadeAqui(curta){
  const a = MC.aqui; if(!a) return '';
  if(a.cidade) return a.cidade + (!curta && a.uf ? ' – '+a.uf : '');
  return a.origem==='ip' ? a.nome.replace(' (aproximado)', '') : '';
}
// transforma a posição do GPS no nome da cidade (serviços grátis, sem cadastro)
async function nomeCidade(lat, lng){
  const ant = MC.aqui;
  if(ant && ant.cidade && Math.abs(ant.lat - lat) < 0.02 && Math.abs(ant.lng - lng) < 0.02) return {cidade:ant.cidade, uf:ant.uf||''};
  const ufSigla = s => { const m = /BR-([A-Z]{2})/.exec(s||''); return m ? m[1] : ''; };
  try{
    const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+lat+'&longitude='+lng+'&localityLanguage=pt', {cache:'no-store'});
    const j = await r.json();
    const cid = j.city || j.locality;
    if(r.ok && cid) return {cidade:cid, uf:ufSigla(j.principalSubdivisionCode)};
  }catch(e){}
  try{
    const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=pt-BR&lat='+lat+'&lon='+lng, {cache:'no-store'});
    const j = await r.json(), ad = j.address || {};
    const cid = ad.city || ad.town || ad.municipality || ad.village;
    if(r.ok && cid) return {cidade:cid, uf:ufSigla(ad['ISO3166-2-lvl4'])};
  }catch(e){}
  return null;
}
let localizadoNestaAbertura = false;
// "Onde estou agora": GPS do celular (preciso, pede permissão) e, se não der, a cidade aproximada pela internet (IP, via Cloudflare)
let localizando = false;
function gps(){
  return new Promise((ok, falha) => {
    if(!navigator.geolocation) return falha(new Error('sem GPS'));
    navigator.geolocation.getCurrentPosition(p => ok({lat:+p.coords.latitude.toFixed(4), lng:+p.coords.longitude.toFixed(4), nome:'Onde estou (GPS)', origem:'gps', em:Date.now()}),
      falha, {enableHighAccuracy:false, timeout:12000, maximumAge:15*60*1000});
  });
}
async function porIP(){
  const r = await fetch('/api/local', {cache:'no-store'}); const j = await r.json();
  if(!r.ok || j.erro) throw new Error(j.erro || r.status);
  return {lat:j.lat, lng:j.lng, nome:(j.cidade || 'Onde estou')+' (aproximado)', origem:'ip', em:Date.now()};
}
// situação da permissão de localização: 'granted', 'denied' ou 'prompt' (ainda não perguntou)
async function estadoLocal(){
  try{ const r = await navigator.permissions.query({name:'geolocation'}); return r.state; }catch(e){ return 'prompt'; }
}
// antes do aviso do sistema, o MeuIAgro explica para que quer a localização
let pedirLocal = false;
function htmlPedido(){
  if(!pedirLocal) return '<div id="mcPedido" hidden></div>';
  return '<div class="mc-pedido" id="mcPedido" role="dialog" aria-labelledby="mcPedTit"><div class="mc-pedido-c">'+svgClima('solnuvem', 30)+
    '<div><b id="mcPedTit">Usar sua localização?</b><p>O MeuIAgro mostra o tempo da cidade onde você está agora. A localização é lida uma vez ao abrir o app e usada só para buscar o tempo e o nome da cidade.</p></div></div>'+
    '<div class="mc-pedido-b"><button type="button" class="btn" onclick="A.mcAgoraNao()">Agora não</button><button type="button" class="btn pri" onclick="A.mcPermitir()">Permitir</button></div></div>';
}
function mostrarPedido(v){ pedirLocal = v; const el = document.getElementById('mcPedido'); if(el) el.outerHTML = htmlPedido(); }
async function localizar(pedido){
  if(localizando || !podeBuscar()) return;
  const est = pedido ? 'granted' : await estadoLocal();
  MC.localNegado = est === 'denied';
  if(est === 'prompt' && !MC.agoraNao){ mostrarPedido(true); if(!MC.aqui) return porIPso(); return buscarTempo(); }
  localizando = true; MC.aquiErro = ''; atualizarFaixa();
  try{
    if(est === 'denied' || (est === 'prompt' && MC.agoraNao)) throw new Error('sem permissão');
    const p = await gps();
    const c = await nomeCidade(p.lat, p.lng);
    if(c){ p.cidade = c.cidade; p.uf = c.uf; p.nome = c.cidade; }
    MC.aqui = p;
  }
  catch(e){ try{ MC.aqui = await porIP(); }catch(e2){ MC.aquiErro = 'Não deu para achar onde você está. Libere a localização para o MeuIAgro nos Ajustes do celular.'; } }
  localizando = false; localizadoNestaAbertura = true; salvarMC();
  if(MC.aqui) buscarTempo(true); else atualizarFaixa();
}
// enquanto a pessoa não responde o pedido, usa a cidade aproximada pela internet
async function porIPso(){
  try{ MC.aqui = await porIP(); salvarMC(); buscarTempo(true); }catch(e){ atualizarFaixa(); }
}

// ================= Busca (com guarda de tempo e cópia guardada) =================
let buscando = {};
async function buscarDolar(forcar){
  if(!podeBuscar() || buscando.d) return;
  if(!forcar && MC.dolar && Date.now() - MC.dolar.em < 15*60*1000) return;
  buscando.d = true;
  try{
    const r = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL', {cache:'no-store'});
    if(!r.ok) throw new Error(r.status);
    const j = await r.json();
    const p = k => j[k] ? {v:+j[k].bid, var:+j[k].pctChange, quando:(+j[k].timestamp||0)*1000} : null;
    MC.dolar = {usd:p('USDBRL'), eur:p('EURBRL'), em:Date.now(), erro:''};
  }catch(e){
    // reserva: dólar e euro do serviço do app no Cloudflare
    const it = id => MC.agro && (MC.agro.itens||[]).find(x => x.id===id);
    if(!(MC.agro && MC.agro.em) || Date.now() - MC.agro.em > 5*60*1000) await buscarAgro(true);
    const u = it('usd'), e2 = it('eur');
    if(u) MC.dolar = {usd:{v:u.valor, var:u.variacao}, eur:e2 ? {v:e2.valor, var:e2.variacao} : null, em:MC.agro.em, erro:''};
    else MC.dolar = Object.assign(MC.dolar||{}, {erro:'sem conexão'});
  }
  buscando.d = false; salvarMC(); atualizarFaixa();
}
async function buscarTempo(forcar){
  const f = fazTempo(); if(!podeBuscar() || !f || f.lat==='' || buscando.t) return;
  const c = MC.tempo && MC.tempo[f.id];
  if(!forcar && c && Date.now() - c.em < 30*60*1000) return;
  buscando.t = true;
  try{
    const u = 'https://api.open-meteo.com/v1/forecast?latitude='+(+f.lat).toFixed(4)+'&longitude='+(+f.lng).toFixed(4)+
      '&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code&timezone=America%2FSao_Paulo&forecast_days=4';
    const r = await fetch(u, {cache:'no-store'});
    if(!r.ok) throw new Error(r.status);
    const j = await r.json();
    if(j.error) throw new Error(j.reason);
    MC.tempo = MC.tempo || {};
    MC.tempo[f.id] = {em:Date.now(), atual:{t:j.current.temperature_2m, ur:j.current.relative_humidity_2m, chuva:j.current.precipitation, cod:j.current.weather_code, vento:j.current.wind_speed_10m},
      dias:j.daily.time.map((d,i) => ({d, max:j.daily.temperature_2m_max[i], min:j.daily.temperature_2m_min[i], chuva:j.daily.precipitation_sum[i], prob:j.daily.precipitation_probability_max[i], cod:j.daily.weather_code[i]})), erro:''};
  }catch(e){ MC.tempo = MC.tempo || {}; MC.tempo[f.id] = Object.assign(MC.tempo[f.id]||{}, {erro:'sem conexão'}); }
  buscando.t = false; salvarMC(); atualizarFaixa();
}

async function buscarAgro(forcar){
  if(!podeBuscar() || buscando.a) return;
  if(!forcar && MC.agro && Date.now() - MC.agro.em < 60*60*1000) return;
  buscando.a = true;
  try{
    const r = await fetch('/api/cotacoes', {cache:'no-store'});
    if(!r.ok) throw new Error(r.status);
    const j = await r.json();
    if(!j.itens || !j.itens.length) throw new Error('vazio');
    MC.agro = {itens:j.itens, em:Date.now(), erro:''};
  }catch(e){ MC.agro = Object.assign(MC.agro||{itens:[]}, {erro:'sem conexão'}); }
  buscando.a = false; salvarMC(); atualizarFaixa();
}

// ================= Cotações acompanhadas (51101) =================
// "auto": o valor vem sozinho do serviço do app no Cloudflare (/api/cotacoes,
// arquivo worker/index.js, que lê o CEPEA/Esalq). Sem "auto": valor digitado.
const AUTO = [
  ['boi','Boi gordo · Cepea/Esalq SP','R$/@'], ['milho','Milho · Cepea/Esalq Campinas','R$/saca 60 kg'],
  ['soja-pgua','Soja · Cepea/Esalq Paranaguá','R$/saca 60 kg'], ['soja-pr','Soja · Cepea/Esalq Paraná','R$/saca 60 kg'],
  ['acucar','Açúcar cristal · Cepea/Esalq SP','R$/saca 50 kg'], ['acucar-ny','Açúcar · Bolsa de Nova York','centavos de US$/lb'],
  ['etanol-hid','Etanol hidratado · Cepea/Esalq (semanal)','R$/litro'], ['etanol-ani','Etanol anidro · Cepea/Esalq (semanal)','R$/litro'],
  ['cafe-arabica','Café arábica · Cepea/Esalq','R$/saca 60 kg'], ['cafe-robusta','Café robusta · Cepea/Esalq','R$/saca 60 kg']
];
const COT_NOVAS = [
  {id:'CT6', nome:'Açúcar cristal', unidade:'R$/saca 50 kg', auto:'acucar', valor:'', variacao:'', data:'', fonte:'Cepea/Esalq', mostrar:true},
  {id:'CT7', nome:'Etanol hidratado', unidade:'R$/litro', auto:'etanol-hid', valor:'', variacao:'', data:'', fonte:'Cepea/Esalq', mostrar:true},
  {id:'CT8', nome:'Açúcar NY', unidade:'centavos de US$/lb', auto:'acucar-ny', valor:'', variacao:'', data:'', fonte:'Bolsa de Nova York', mostrar:false},
  {id:'CT9', nome:'Café arábica', unidade:'R$/saca 60 kg', auto:'cafe-arabica', valor:'', variacao:'', data:'', fonte:'Cepea/Esalq', mostrar:false}
];
function seedCot(d){
  // Sem valores: cada empresa digita o valor do dia da sua praça (não inventamos cotação)
  d.cotacoes = [
    {id:'CT1', nome:'ATR (Consecana-SP)', unidade:'R$/kg de ATR', valor:'', variacao:'', data:'', fonte:'Consecana', mostrar:true},
    {id:'CT2', nome:'Boi gordo', unidade:'R$/@', auto:'boi', valor:'', variacao:'', data:'', fonte:'Cepea/Esalq', mostrar:true},
    {id:'CT3', nome:'Milho', unidade:'R$/saca 60 kg', auto:'milho', valor:'', variacao:'', data:'', fonte:'Cepea/Esalq', mostrar:true},
    {id:'CT4', nome:'Soja', unidade:'R$/saca 60 kg', auto:'soja-pgua', valor:'', variacao:'', data:'', fonte:'Cepea/Esalq', mostrar:true},
    {id:'CT5', nome:'Amendoim em casca', unidade:'R$/saca 25 kg', valor:'', variacao:'', data:'', fonte:'Cerealista', mostrar:false}
  ].concat(COT_NOVAS.map(c => Object.assign({}, c)));
  d.cotAuto = true;
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ const d = _seed(); seedCot(d); if(S && S.cotacoes) d.cotacoes = S.cotacoes; return d; }; }
if(!S.cotacoes){ seedCot(S); save(); }
else if(!S.cotAuto){
  // quem já tinha a lista: boi, milho e soja passam a vir sozinhos (se não tinham valor digitado) e entram açúcar, etanol e café
  const pares = {CT2:'boi', CT3:'milho', CT4:'soja-pgua'};
  S.cotacoes.forEach(c => { if(pares[c.id] && !c.auto && (c.valor==='' || c.valor==null)){ c.auto = pares[c.id]; c.fonte = 'Cepea/Esalq'; } });
  COT_NOVAS.forEach(n => { if(!S.cotacoes.some(c => c.id===n.id)) S.cotacoes.push(Object.assign({}, n)); });
  S.cotAuto = true; save();
}
PAGES.push({pg:'51101', n:'Cotações acompanhadas', crud:'cotacoes'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
CRUD.cotacoes = {title:'Cotação', label:o=>o.nome, cols:['nome','auto','valor','unidade','data','mostrar'], fields:[
  {k:'nome', l:'Produto / indicador', t:'text', req:true, ph:'Ex.: Boi gordo'},
  {k:'auto', l:'De onde vem o valor', t:'opt', wide:true, h:'Escolha um indicador para o valor vir sozinho; deixe em branco para digitar', opts:AUTO.map(a => [a[0], 'Automático: '+a[1]])},
  {k:'unidade', l:'Unidade', t:'text', ph:'Ex.: R$/@', h:'No automático é preenchida sozinha'},
  {k:'valor', l:'Valor do dia (só se digitado)', t:'number', h:'Atualize quando mudar'},
  {k:'variacao', l:'Variação (%)', t:'number', h:'Opcional, ex.: -1,2'},
  {k:'data', l:'Data do valor', t:'date'},
  {k:'fonte', l:'Fonte / praça', t:'text', ph:'Ex.: CEPEA, cooperativa, usina'},
  {k:'mostrar', l:'Mostrar na tela inicial', t:'bool', def:true}
], validar:d => !d.auto && !d.unidade ? 'Preencha: Unidade' : '',
before:d => {
  const a = AUTO.find(x => x[0]===d.auto);
  if(a){ d.unidade = a[2]; d.fonte = d.fonte || a[1].split(' · ')[1]; d.valor = ''; d.variacao = ''; d.data = ''; }
  else if(d.valor!=='' && d.valor!=null && !d.data) d.data = today();
}};
REFS_EXTRA.cotacoes = [];

// ================= Faixa na tela inicial =================
Object.assign(ui, {mcAberto:false});
Object.assign(A, {
  mcAtualizar(){ buscarDolar(true); localizar(); buscarAgro(true); },
  mcPermitir(){ MC.agoraNao = false; salvarMC(); mostrarPedido(false); localizar(true); },
  mcAgoraNao(){ MC.agoraNao = true; salvarMC(); mostrarPedido(false); localizar(); },
  mcUsarLocal(){ MC.agoraNao = false; salvarMC(); localizar(true); },
  mcAbrir(){ ui.mcAberto = true; atualizarFaixa(); const f = document.querySelector('#mcPainel .mc-fechar'); if(f) f.focus(); },
  mcFechar(){ ui.mcAberto = false; atualizarFaixa(); const b = document.querySelector('#mcTicker .tk-tab'); if(b) b.focus(); }
});
document.addEventListener('keydown', e => { if(e.key==='Escape' && ui.mcAberto) A.mcFechar(); });
const fmtCot = (v, un) => /^R\$/.test(un||'R$') ? 'R$ ' + Number(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:Math.abs(v)<10?4:2}) : Number(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
const brlC = v => 'R$ ' + Number(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
const varTxt = v => v==null || v==='' || isNaN(v) ? '' : '<span class="'+(+v>=0?'mc-sobe':'mc-desce')+'">'+(+v>=0?'▲ ':'▼ ')+Math.abs(+v).toLocaleString('pt-BR', {maximumFractionDigits:2})+'%</span>';
function htmlFaixa(){
  const d = MC.dolar, f = fazTempo(), t = f && MC.tempo && MC.tempo[f.id];
  const cots = (S.cotacoes||[]).filter(c => c.mostrar!==false);
  const DIAS = ['dom','seg','ter','qua','qui','sex','sáb'];
  let h = '<div class="mc-faixa" id="mcFaixa"><div class="mc-topo"><b id="mcTit">Hoje no agro</b><span class="row" style="gap:8px"><button type="button" class="mc-atual" onclick="A.mcAtualizar()" aria-label="Atualizar cotações e tempo">↻</button><button type="button" class="mc-atual mc-fechar" onclick="A.mcFechar()">Fechar</button></span></div><div class="mc-cards">';
  // Tempo
  h += '<div class="mc-card mc-tempo">';
  const perto = nomeLugar(), cid = cidadeAqui();
  const lugar = '<span class="mc-r">Tempo · '+esc(cid || perto || 'onde você está')+(cid && perto && perto!==cid && perto!=='Aqui' ? ' · perto de '+esc(perto) : '')+'</span>';
  const ondeTxt = !MC.aqui ? '' : MC.aqui.origem==='gps' ? '<small class="mc-hora">Pela localização do celular</small>' :
    MC.localNegado ? '<small class="mc-hora">Cidade aproximada pela internet. A localização está bloqueada: libere em Ajustes › Privacidade › Serviços de Localização.</small>' :
    '<small class="mc-hora">Cidade aproximada pela internet.</small><button type="button" class="mc-usar" onclick="A.mcUsarLocal()">Usar minha localização</button>';
  if(!podeBuscar() && !f) h += '<span class="mc-r">Tempo</span><p class="mc-p">Aparece no app instalado.</p>';
  else if(localizando || !f) h += '<span class="mc-r">Tempo</span><p class="mc-p">'+(localizando || !MC.aquiErro ? '<span class="spin"></span>Procurando onde você está…' : esc(MC.aquiErro))+'</p>';
  else if(!t || !t.atual) h += lugar+'<p class="mc-p">'+(podeBuscar()?(t&&t.erro?'Sem conexão agora.':'<span class="spin"></span>Buscando…'):'Aparece no app instalado.')+'</p>';
  else {
    const [desc, ic] = CLIMA(t.atual.cod), hoje = t.dias[0];
    h += lugar+ondeTxt+
      '<div class="mc-agora">'+svgClima(ic, 34)+'<b>'+Math.round(t.atual.t)+'°</b><span>'+desc+'<br>'+Math.round(hoje.min)+'° / '+Math.round(hoje.max)+'° · chuva '+(hoje.chuva||0).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mm ('+(hoje.prob||0)+'%)</span></div>'+
      '<div class="mc-dias">'+t.dias.slice(1).map(x => '<span>'+DIAS[new Date(x.d+'T12:00:00').getDay()]+svgClima(CLIMA(x.cod)[1], 18)+Math.round(x.max)+'°<small>'+(x.prob||0)+'%</small></span>').join('')+'</div>'+
      '<small class="mc-hora">Umidade '+Math.round(t.atual.ur)+'% · vento '+Math.round(t.atual.vento)+' km/h · '+horaCurta(t.em)+(t.erro?' (sem conexão)':'')+'</small>';
  }
  h += '</div>';
  // Dólar e euro
  const moeda = (nome, m) => '<div class="mc-card"><span class="mc-r">'+nome+'</span>'+(m ? '<b class="mc-v">'+brlC(m.v)+'</b>'+varTxt(m.var) : '<p class="mc-p">'+(podeBuscar()?(d&&d.erro?'Sem conexão agora.':'<span class="spin"></span>Buscando…'):'Aparece no app instalado.')+'</p>')+(m?'<small class="mc-hora">'+horaCurta(d.em)+(d.erro?' (sem conexão)':'')+'</small>':'')+'</div>';
  h += moeda('Dólar', d && d.usd) + moeda('Euro', d && d.eur);
  // Cotações
  cots.forEach(c => {
    let corpo, rodape = esc(c.unidade);
    if(c.auto){
      const it = MC.agro && (MC.agro.itens||[]).find(x => x.id===c.auto);
      if(it){ corpo = '<b class="mc-v">'+fmtCot(it.valor, it.unidade)+'</b>'+varTxt(it.variacao); rodape = esc(it.unidade)+' · '+esc(it.periodo && /\s-\s/.test(it.periodo) ? 'semana '+it.periodo.replace(/\/\d{4}$/,'') : dbr(it.data).slice(0,5))+' · '+esc(it.fonte==='Cepea/Esalq'?'Cepea':it.fonte==='Yahoo Finanças'?'NY':it.fonte); }
      else corpo = '<p class="mc-p">'+(podeBuscar()?(MC.agro&&MC.agro.erro?'Sem conexão agora.':'<span class="spin"></span>Buscando…'):'Aparece no app instalado.')+'</p>';
    } else {
      const tem = c.valor!=='' && c.valor!=null && !isNaN(c.valor);
      corpo = tem ? '<b class="mc-v">'+fmtCot(c.valor, c.unidade)+'</b>'+varTxt(c.variacao) : '<p class="mc-p">Toque e digite o valor</p>';
      if(tem && c.data) rodape += ' · '+dbr(c.data);
    }
    h += '<a class="mc-card mc-cot" href="#p51101" onclick="event.preventDefault();A.pg(\'51101\')"><span class="mc-r">'+esc(c.nome)+'</span>'+corpo+'<small class="mc-hora">'+rodape+'</small></a>';
  });
  if(cots.some(c => c.auto)) h += '<small class="mc-fonte">Indicadores Cepea/Esalq: valor de referência, não é preço garantido de venda.'+(MC.agro&&MC.agro.em?' Buscado às '+horaCurta(MC.agro.em)+'.':'')+'</small>';
  return h + '</div></div>';
}
// itens curtos do letreiro
function itensTicker(){
  const its = [], d = MC.dolar, f = fazTempo(), t = f && MC.tempo && MC.tempo[f.id];
  if(t && t.atual){ const hoje = t.dias[0]; its.push(svgClima(CLIMA(t.atual.cod)[1], 18)+'<b>'+Math.round(t.atual.t)+'°</b> em <span class="tk-cid">'+esc(cidadeAqui(true) || nomeLugar())+'</span> · chuva '+(hoje.prob||0)+'%'); }
  else if(localizando) its.push('Procurando onde você está…');
  if(d && d.usd) its.push('Dólar <b>'+brlC(d.usd.v)+'</b> '+varTxt(d.usd.var));
  if(d && d.eur) its.push('Euro <b>'+brlC(d.eur.v)+'</b> '+varTxt(d.eur.var));
  (S.cotacoes||[]).filter(c => c.mostrar!==false).forEach(c => {
    let v = null, vr = null, un = c.unidade;
    if(c.auto){ const it = MC.agro && (MC.agro.itens||[]).find(x => x.id===c.auto); if(it){ v = it.valor; vr = it.variacao; un = it.unidade; } }
    else if(c.valor!=='' && c.valor!=null && !isNaN(c.valor)){ v = c.valor; vr = c.variacao; }
    if(v!=null) its.push(esc(c.nome.replace(/\s*\(.*\)$/, ''))+' <b>'+fmtCot(v, un)+'</b> '+varTxt(vr));
  });
  if(!its.length) its.push(podeBuscar() ? 'Buscando tempo e cotações…' : 'Tempo, dólar e cotações aparecem no app instalado');
  return its;
}
function htmlTicker(){
  const its = itensTicker(), linha = its.map(x => '<span class="tk-it">'+x+'</span>').join('');
  const resumo = its.map(x => x.replace(/<[^>]*>/g, '').replace(/[▲▼]/g, m => m==='▲' ? 'subiu ' : 'caiu ')).join('; ');
  return '<div class="tk" id="mcTicker"><button type="button" class="tk-tab" onclick="A.mcAbrir()" aria-haspopup="dialog">Hoje no agro</button>'+
    '<button type="button" class="tk-janela" onclick="A.mcAbrir()" aria-label="'+esc(resumo)+'. Tocar para ver detalhes"><span class="tk-trilho" aria-hidden="true">'+linha+'<span class="tk-copia">'+linha+'</span></span></button></div>';
}
// velocidade constante (~35 px por segundo), qualquer que seja a quantidade de itens
function ajustarTicker(){
  const tr = document.querySelector('#mcTicker .tk-trilho'); if(!tr) return;
  tr.style.setProperty('--dur', Math.max(12, Math.round(tr.scrollWidth / 2 / 35))+'s');
}
function htmlPainel(){
  return ui.mcAberto ? '<div class="mc-painel" id="mcPainel" onclick="if(event.target===this)A.mcFechar()"><div class="mc-folha" role="dialog" aria-modal="true" aria-labelledby="mcTit">'+htmlFaixa()+'</div></div>' : '<div id="mcPainel" hidden></div>';
}
let ultimoTicker = '';
function atualizarFaixa(){
  const tk = document.getElementById('mcTicker');
  if(tk){ const novo = htmlTicker(); if(novo !== ultimoTicker){ tk.outerHTML = novo; ultimoTicker = novo; ajustarTicker(); } }
  const p = document.getElementById('mcPainel'); if(p) p.outerHTML = htmlPainel();
}
function buscarTudo(){
  buscarDolar(); buscarAgro();
  // localização: uma leitura por abertura do app (ou se a última tiver mais de 15 min)
  if(!localizadoNestaAbertura || !MC.aqui || Date.now() - MC.aqui.em > 15*60*1000) localizar(); else buscarTempo();
}
{ const _ini = vInicio; vInicio = function(){
  const h = _ini(); ultimoTicker = htmlTicker();
  setTimeout(() => { ajustarTicker(); buscarTudo(); }, 50);
  return ultimoTicker + htmlPainel() + htmlPedido() + h;
}; }
document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible' && ui.route==='inicio') buscarTudo(); });
if(ui.route==='inicio') render();
