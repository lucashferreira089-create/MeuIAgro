// =====================================================================
// MeuIAgro — "HOJE NO AGRO" na tela inicial
// Dólar e euro (AwesomeAPI), tempo da fazenda (Open-Meteo, pela latitude e
// longitude do cadastro) e as cotações que a empresa acompanha (cadastro
// 51101, valor digitado pelo gestor; automático quando houver servidor).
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
function fazTempo(){ const fs = fazendasComGPS(); return fs.find(f => f.id===MC.fazTempo) || fs[0] || null; }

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
  }catch(e){ MC.dolar = Object.assign(MC.dolar||{}, {erro:'sem conexão'}); }
  buscando.d = false; salvarMC(); atualizarFaixa();
}
async function buscarTempo(forcar){
  const f = fazTempo(); if(!podeBuscar() || !f || buscando.t) return;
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

// ================= Cotações acompanhadas (51101) =================
function seedCot(d){
  // Sem valores: cada empresa digita o valor do dia da sua praça (não inventamos cotação)
  d.cotacoes = [
    {id:'CT1', nome:'ATR (Consecana-SP)', unidade:'R$/kg de ATR', valor:'', variacao:'', data:'', fonte:'Consecana', mostrar:true},
    {id:'CT2', nome:'Boi gordo', unidade:'R$/@', valor:'', variacao:'', data:'', fonte:'CEPEA / praça local', mostrar:true},
    {id:'CT3', nome:'Milho', unidade:'R$/saca 60 kg', valor:'', variacao:'', data:'', fonte:'CEPEA / cooperativa', mostrar:true},
    {id:'CT4', nome:'Soja', unidade:'R$/saca 60 kg', valor:'', variacao:'', data:'', fonte:'CEPEA / cooperativa', mostrar:true},
    {id:'CT5', nome:'Amendoim em casca', unidade:'R$/saca 25 kg', valor:'', variacao:'', data:'', fonte:'Cerealista', mostrar:false}
  ];
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ const d = _seed(); seedCot(d); if(S && S.cotacoes) d.cotacoes = S.cotacoes; return d; }; }
if(!S.cotacoes){ seedCot(S); save(); }
PAGES.push({pg:'51101', n:'Cotações acompanhadas', crud:'cotacoes'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
CRUD.cotacoes = {title:'Cotação', label:o=>o.nome, cols:['nome','valor','unidade','variacao','data','fonte','mostrar'], fields:[
  {k:'nome', l:'Produto / indicador', t:'text', req:true, ph:'Ex.: Boi gordo'},
  {k:'unidade', l:'Unidade', t:'text', req:true, ph:'Ex.: R$/@'},
  {k:'valor', l:'Valor do dia', t:'number', h:'Atualize quando mudar'},
  {k:'variacao', l:'Variação (%)', t:'number', h:'Opcional, ex.: -1,2'},
  {k:'data', l:'Data do valor', t:'date'},
  {k:'fonte', l:'Fonte / praça', t:'text', ph:'Ex.: CEPEA, cooperativa, usina'},
  {k:'mostrar', l:'Mostrar na tela inicial', t:'bool', def:true}
], before:d => { if(d.valor!=='' && d.valor!=null && !d.data) d.data = today(); }};
REFS_EXTRA.cotacoes = [];

// ================= Faixa na tela inicial =================
Object.assign(A, {
  mcFaz(id){ MC.fazTempo = id; salvarMC(); atualizarFaixa(); buscarTempo(); },
  mcAtualizar(){ buscarDolar(true); buscarTempo(true); }
});
const brlC = v => 'R$ ' + Number(v).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2});
const varTxt = v => v==null || v==='' || isNaN(v) ? '' : '<span class="'+(+v>=0?'mc-sobe':'mc-desce')+'">'+(+v>=0?'▲ ':'▼ ')+Math.abs(+v).toLocaleString('pt-BR', {maximumFractionDigits:2})+'%</span>';
function htmlFaixa(){
  const d = MC.dolar, f = fazTempo(), t = f && MC.tempo && MC.tempo[f.id], fs = fazendasComGPS();
  const cots = (S.cotacoes||[]).filter(c => c.mostrar!==false);
  const DIAS = ['dom','seg','ter','qua','qui','sex','sáb'];
  let h = '<div class="mc-faixa" id="mcFaixa"><div class="mc-topo"><b>Hoje no agro</b><button type="button" class="mc-atual" onclick="A.mcAtualizar()" aria-label="Atualizar cotações e tempo">↻</button></div><div class="mc-cards">';
  // Tempo
  h += '<div class="mc-card mc-tempo">';
  if(!f) h += '<span class="mc-r">Tempo</span><p class="mc-p">Cadastre latitude e longitude da fazenda (pág. 11104).</p>';
  else if(!t || !t.atual) h += '<span class="mc-r">Tempo · '+esc(f.nome.replace(/^Fazenda\s+/i,''))+'</span><p class="mc-p">'+(podeBuscar()?(t&&t.erro?'Sem conexão agora.':'<span class="spin"></span>Buscando…'):'Aparece no app instalado.')+'</p>';
  else {
    const [desc, ic] = CLIMA(t.atual.cod), hoje = t.dias[0];
    h += '<label class="mc-r mc-faz"><span class="sr">Fazenda do tempo</span><select onchange="A.mcFaz(this.value)">'+fs.map(x=>'<option value="'+x.id+'" '+(x.id===f.id?'selected':'')+'>'+esc(x.nome.replace(/^Fazenda\s+/i,''))+'</option>').join('')+'</select></label>'+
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
    const tem = c.valor!=='' && c.valor!=null && !isNaN(c.valor);
    h += '<a class="mc-card mc-cot" href="#p51101" onclick="event.preventDefault();A.pg(\'51101\')"><span class="mc-r">'+esc(c.nome)+'</span>'+(tem ? '<b class="mc-v">'+brlC(c.valor)+'</b>'+varTxt(c.variacao) : '<p class="mc-p">Toque e digite o valor</p>')+'<small class="mc-hora">'+esc(c.unidade)+(tem && c.data ? ' · '+dbr(c.data) : '')+'</small></a>';
  });
  return h + '</div></div>';
}
function atualizarFaixa(){ const e = document.getElementById('mcFaixa'); if(e) e.outerHTML = htmlFaixa(); }
{ const _ini = vInicio; vInicio = function(){ const h = _ini(); setTimeout(() => { buscarDolar(); buscarTempo(); }, 50); return h.replace('<p class="homehint">', htmlFaixa()+'<p class="homehint">'); }; }
if(ui.route==='inicio') render();
