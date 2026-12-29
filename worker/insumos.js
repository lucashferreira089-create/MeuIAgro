// =====================================================================
// MeuIAgro — /api/insumos: preço dos adubos e relação de troca
// Fontes públicas, sem chave:
//   Comex Stat (MDIC): valor e peso do que o Brasil importou (ureia, MAP,
//   KCl) e exportou (soja, milho, açúcar), mês a mês. Preço = valor ÷ peso.
//   Banco Central (SGS 3698): dólar médio de venda do mês.
// Importação em CIF (com frete e seguro até o porto); exportação em FOB.
// São médias mensais no porto: não é preço de revenda.
// =====================================================================

const API = 'https://api-comexstat.mdic.gov.br/general';
const IMPORTA = {'310210':'ureia', '310540':'map', '310420':'kcl'};
const EXPORTA = {'120190':'soja', '100590':'milho', '170114':'acucar'};
const ANOS = 5, VALE = 12 * 60 * 60 * 1000;
const mesISO = d => d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');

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
const corpo = (flow, cods, metrica, from, to) => ({method:'POST', headers:{'content-type':'application/json', accept:'application/json'},
  body:JSON.stringify({flow, monthDetail:true, period:{from, to}, filters:[{filter:'subHeading', values:Object.keys(cods)}], details:['subHeading'], metrics:[metrica, 'metricKG']})});

export async function montarInsumos(){
  const h = new Date(), from = (h.getUTCFullYear() - ANOS) + '-01', to = mesISO(new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth() - 1, 1)));
  const [imp, dol] = await Promise.all([pedir(API, corpo('import', IMPORTA, 'metricCIF', from, to)), pedir('https://api.bcb.gov.br/dados/serie/bcdata.sgs.3698/dados/ultimos/20?formato=json', {}).catch(() => null)]);
  // o Banco Central limita "ultimos"; o histórico vem por período
  const d1 = '01/01/' + (h.getUTCFullYear() - ANOS), d2 = '31/12/' + h.getUTCFullYear();
  const hist = await pedir('https://api.bcb.gov.br/dados/serie/bcdata.sgs.3698/dados?formato=json&dataInicial=' + d1 + '&dataFinal=' + d2, {}).catch(() => null);
  await espera(1500);
  const exp = await pedir(API, corpo('export', EXPORTA, 'metricFOB', from, to));
  const series = Object.assign(lerComex(imp, IMPORTA, 'metricCIF'), lerComex(exp, EXPORTA, 'metricFOB')), dolar = Object.assign(lerDolar(hist), lerDolar(dol));
  const falta = [...Object.values(IMPORTA), ...Object.values(EXPORTA)].filter(x => !series[x]);
  if(falta.length || !Object.keys(dolar).length) throw new Error('faltou ' + (falta.join(', ') || 'dólar') + ' · campos: ' + Object.keys(((exp.data || {}).list || imp.data?.list || [{}])[0] || {}).join(','));
  return {atualizadoEm:new Date().toISOString(), series, dolar};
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
