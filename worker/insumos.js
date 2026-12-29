// =====================================================================
// MeuIAgro — /api/insumos: preço dos adubos e relação de troca
// Fontes públicas, sem chave:
//   Comex Stat (MDIC): valor e peso do que o Brasil importou (ureia, MAP,
//   KCl) e exportou (soja, milho, açúcar), mês a mês. Preço = valor ÷ peso.
//   Banco Central (SGS 3698): dólar médio de venda do mês. O Banco Central
//   recusa parte dos pedidos da Cloudflare (403); aí o dólar sai da média
//   mensal dos fechamentos diários do Yahoo. dolarFonte diz qual foi usada.
// Importação em CIF (com frete e seguro até o porto); exportação em FOB.
// São médias mensais no porto: não é preço de revenda.
// =====================================================================

const API = 'https://api-comexstat.mdic.gov.br/general';
const IMPORTA = {'310210':'ureia', '310540':'map', '310420':'kcl'};
const EXPORTA = {'120190':'soja', '100590':'milho', '170114':'acucar'};
const ANOS = 5, VALE = 12 * 60 * 60 * 1000;
const mesISO = d => d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');

const NAV = {'user-agent':'Mozilla/5.0 (compatible; MeuIAgro/1.0; cotacoes)', accept:'application/json'};
const espera = ms => new Promise(r => setTimeout(r, ms));
async function pedir(url, op, vezes = 2){
  let erro;
  for(let i = 0; i < vezes; i++){
    if(i) await espera(10500);   // a API pede 10 s quando passa do limite
    try{
      const r = await fetch(url, Object.assign({signal:AbortSignal.timeout(25000)}, op));
      if(r.ok) return await r.json();
      erro = new Error(new URL(url).hostname + ' ' + r.status);
      if(r.status !== 429 && r.status < 500) break;
    }catch(e){ erro = e; }
  }
  throw erro;
}

// linhas da API → {produto: {'2026-11': US$/t}}; aceita o código em qualquer campo
export function lerComex(resp, codigos, valor){
  const soma = {}, out = {};
  ((resp && resp.data && resp.data.list) || []).forEach(l => {
    const cod = Object.values(l).map(String).find(v => codigos[v.replace(/\D/g, '')] && /^[\d.]+$/.test(v));
    const id = cod && codigos[cod.replace(/\D/g, '')], kg = +l.metricKG, us = +l[valor];
    if(!id || !(kg > 0) || !(us > 0) || !l.year || !l.monthNumber) return;
    const k = id + '|' + l.year + '-' + String(l.monthNumber).padStart(2, '0'), s = soma[k] = soma[k] || [0, 0];
    s[0] += us; s[1] += kg;
  });
  Object.entries(soma).forEach(([k, [us, kg]]) => { const [id, m] = k.split('|'); (out[id] = out[id] || {})[m] = +(us / kg * 1000).toFixed(2); });
  return out;
}
export function lerDolar(l){
  const o = {}; (Array.isArray(l) ? l : []).forEach(x => { const m = String(x.data).match(/^\d{2}\/(\d{2})\/(\d{4})$/), v = parseFloat(x.valor); if(m && v > 0) o[m[2] + '-' + m[1]] = v; }); return o;
}
// média dos fechamentos do dia, mês a mês, só de meses completos
export function dolarYahoo(j, ate){
  const x = j.chart.result[0], c = x.indicators.quote[0].close, g = {}, o = {};
  x.timestamp.forEach((t, i) => { if(c[i] > 0) (g[mesISO(new Date(t*1000))] = g[mesISO(new Date(t*1000))] || []).push(c[i]); });
  Object.entries(g).forEach(([m, l]) => { if(m <= ate && l.length >= 12) o[m] = +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(4); });
  return o;
}
async function dolarMeses(ano, ate){
  try{
    const o = lerDolar(await pedir('https://api.bcb.gov.br/dados/serie/bcdata.sgs.3698/dados?formato=json&dataInicial=01/01/' + ano + '&dataFinal=31/12/' + ate.slice(0, 4), {headers:NAV}, 1));
    if(o[ate] && Object.keys(o).length >= 24) return {fonte:'bcb', valor:o};
  }catch(e){}
  return {fonte:'yahoo', valor:dolarYahoo(await pedir('https://query1.finance.yahoo.com/v8/finance/chart/BRL=X?interval=1d&range=5y', {headers:NAV}), ate)};
}
const corpo = (flow, cods, metrica, from, to) => ({method:'POST', headers:{'content-type':'application/json', accept:'application/json'},
  body:JSON.stringify({flow, monthDetail:true, period:{from, to}, filters:[{filter:'subHeading', values:Object.keys(cods)}], details:['subHeading'], metrics:[metrica, 'metricKG']})});

export async function montarInsumos(){
  const h = new Date(), from = (h.getUTCFullYear() - ANOS) + '-01', to = mesISO(new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth() - 1, 1)));
  const [imp, dol] = await Promise.all([pedir(API, corpo('import', IMPORTA, 'metricCIF', from, to)), dolarMeses(h.getUTCFullYear() - ANOS, to)]);
  await espera(1500);
  const exp = await pedir(API, corpo('export', EXPORTA, 'metricFOB', from, to));
  const series = Object.assign(lerComex(imp, IMPORTA, 'metricCIF'), lerComex(exp, EXPORTA, 'metricFOB')), dolar = dol.valor;
  const falta = [...Object.values(IMPORTA), ...Object.values(EXPORTA)].filter(x => !series[x]);
  if(falta.length || !Object.keys(dolar).length) throw new Error('faltou ' + (falta.join(', ') || 'dólar') + ' · campos: ' + Object.keys(((exp.data || {}).list || imp.data?.list || [{}])[0] || {}).join(','));
  return {atualizadoEm:new Date().toISOString(), series, dolar, dolarFonte:dol.fonte};
}

let memoria = null, andando = null;
export async function insumos(json){
  if(memoria && Date.now() - Date.parse(memoria.atualizadoEm) < VALE) return json(memoria);
  try{
    andando = andando || montarInsumos().finally(() => { andando = null; });
    memoria = await andando; return json(memoria, {'cache-control':'public, max-age=21600'});
  }catch(e){
    if(memoria) return json(Object.assign({}, memoria, {antigo:true}));
    return json({erro:String(e && e.message || e)}, {'cache-control':'no-store'});
  }
}

// =====================================================================
// /api/futuro: o que o mercado espera para a época da colheita
//   Bolsa de Chicago (via Yahoo): soja e milho por vencimento, centavos de US$/bushel
//   Boletim Focus (Banco Central): dólar e Selic no fim de cada ano
// Cada parte pode faltar sozinha; o app completa com a última cópia que tem.
// =====================================================================
const LETRA = {1:'F', 3:'H', 5:'K', 7:'N', 9:'U', 11:'X', 12:'Z'};
const VENC = {soja:['ZS', [1, 3, 5, 7, 11]], milho:['ZC', [3, 5, 7, 9, 12]]};
export function contratos(hoje){
  const out = [];
  Object.entries(VENC).forEach(([g, [raiz, meses]]) => { for(let i = 0; i <= 19; i++){ const d = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + i, 1)), m = d.getUTCMonth() + 1; if(meses.includes(m)) out.push([g, mesISO(d), raiz + LETRA[m] + String(d.getUTCFullYear()).slice(2) + '.CBT']); } });
  return out;
}
async function futuros(){
  const l = contratos(new Date()), res = await Promise.allSettled(l.map(([, , s]) => pedir('https://query1.finance.yahoo.com/v8/finance/chart/' + s + '?range=5d&interval=1d', {headers:NAV}, 1)));
  const o = {soja:{}, milho:{}}; let data = '';
  res.forEach((r, i) => { const m = r.status === 'fulfilled' && r.value.chart && r.value.chart.result && r.value.chart.result[0].meta; if(m && m.regularMarketPrice > 0 && Date.now()/1000 - m.regularMarketTime < 10*86400){ o[l[i][0]][l[i][1]] = m.regularMarketPrice; const d = new Date(m.regularMarketTime*1000).toISOString().slice(0,10); if(d > data) data = d; } });
  return Object.assign(o, {data});
}
export function lerFocus(l){
  const r = (l || []).filter(x => x.baseCalculo === 0 || x.baseCalculo == null), data = r.map(x => x.Data).sort().pop(), o = {};
  r.filter(x => x.Data === data && x.Mediana > 0).forEach(x => { o[x.DataReferencia + '-12'] = x.Mediana; }); return {data, valor:o};
}
async function focus(ind){
  const q = '$top=30&$orderby=' + encodeURIComponent('Data desc') + '&$filter=' + encodeURIComponent("Indicador eq '" + ind + "'") + '&$format=json&$select=Data,DataReferencia,Mediana,baseCalculo';
  return lerFocus((await pedir('https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?' + q, {headers:NAV}, 1)).value);
}
let memFut = null;
export async function futuro(json){
  if(memFut && Date.now() - Date.parse(memFut.atualizadoEm) < 6*60*60*1000) return json(memFut);
  const [f, d, s] = await Promise.allSettled([futuros(), focus('Câmbio'), focus('Selic')]), v = x => x.status === 'fulfilled' ? x.value : null;
  const out = {atualizadoEm:new Date().toISOString(), futuros:v(f), dolar:v(d), selic:v(s), falhas:[f, d, s].filter(x => x.status === 'rejected').map(x => String(x.reason && x.reason.message))};
  if(out.futuros && Object.keys(out.futuros.soja).length && out.dolar) memFut = out;
  return json(out, {'cache-control':memFut === out ? 'public, max-age=10800' : 'no-store'});
}
