// =====================================================================
// MeuIAgro — serviço do Cloudflare (Worker, plano grátis)
// Entrega os arquivos do app (pasta prototipo) e responde /api/cotacoes:
// lê os indicadores do CEPEA/Esalq (boi, milho, soja, açúcar, etanol, café)
// e o açúcar em Nova York, e devolve tudo num JSON pequeno para o app.
// /api/mapa: chave da foto de satélite (variável ARCGIS_KEY no painel da Cloudflare).
// /api/clima: histórico do clima da região (clima.js).
// /api/insumos: preço dos adubos e relação de troca (insumos.js).
// /api/whatsapp/*: envio e recebimento pelo WhatsApp oficial (whatsapp.js).
// Guarda o resultado por 1 hora para não pesar no site do CEPEA. Se a fonte
// estiver fora do ar, devolve a última leitura boa.
// Sem chave, sem senha, sem dado pessoal.
// =====================================================================

import { whatsapp } from './whatsapp.js';
import { insumos, futuro } from './insumos.js';
import { clima } from './clima.js';

const UA = 'Mozilla/5.0 (compatible; MeuIAgro/1.0; cotacoes)';
const UMA_HORA = 60 * 60 * 1000;

// pagina do CEPEA → tabelas (na ordem em que aparecem na página)
const CEPEA = {
  'boi-gordo': [{id:'boi', nome:'Boi gordo', praca:'Cepea/Esalq · SP', unidade:'R$/@'}],
  'milho':     [{id:'milho', nome:'Milho', praca:'Cepea/Esalq · Campinas', unidade:'R$/saca 60 kg'}],
  'soja':      [{id:'soja-pgua', nome:'Soja Paranaguá', praca:'Cepea/Esalq', unidade:'R$/saca 60 kg'},
                {id:'soja-pr', nome:'Soja Paraná', praca:'Cepea/Esalq', unidade:'R$/saca 60 kg'}],
  'acucar':    [{id:'acucar', nome:'Açúcar cristal', praca:'Cepea/Esalq · SP', unidade:'R$/saca 50 kg'}],
  'etanol':    [{id:'etanol-hid', nome:'Etanol hidratado', praca:'Cepea/Esalq · SP (semanal)', unidade:'R$/litro'},
                {id:'etanol-ani', nome:'Etanol anidro', praca:'Cepea/Esalq · SP (semanal)', unidade:'R$/litro'}],
  'cafe':      [{id:'cafe-arabica', nome:'Café arábica', praca:'Cepea/Esalq', unidade:'R$/saca 60 kg'},
                {id:'cafe-robusta', nome:'Café robusta', praca:'Cepea/Esalq', unidade:'R$/saca 60 kg'}]
};
const YAHOO = [{id:'acucar-ny', simbolo:'SB=F', nome:'Açúcar NY', praca:'Bolsa de Nova York (ICE)', unidade:'centavos de US$/lb'},
  // reserva do dólar e do euro (o app usa a AwesomeAPI primeiro)
  {id:'usd', simbolo:'BRL=X', nome:'Dólar', praca:'Câmbio', unidade:'R$'},
  {id:'eur', simbolo:'EURBRL=X', nome:'Euro', praca:'Câmbio', unidade:'R$'}];

const numBR = s => { const n = parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')); return isNaN(n) ? null : n; };
const limpa = s => String(s).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const dataISO = s => { const m = String(s).match(/(\d{2})\/(\d{2})\/(\d{4})\s*$/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };

// Lê as tabelas de indicador de uma página do CEPEA (só a linha mais recente de cada)
export function lerCepea(html){
  const tabs = [];
  const re = /<table[^>]*imagenet-table[^>]*>([\s\S]*?)<\/table>/g;
  let m;
  while((m = re.exec(html))){
    const cab = [...m[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map(x => limpa(x[1]));
    const tb = m[1].match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/);
    const lin = tb && tb[1].match(/<tr[^>]*>([\s\S]*?)<\/tr>/);
    if(!lin) continue;
    const cel = [...lin[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => limpa(x[1]));
    const iVal = cab.findIndex(c => /R\$/.test(c));
    const iVar = cab.findIndex(c => /^Var/i.test(c));
    const valor = numBR(cel[iVal > 0 ? iVal : 1]);
    if(valor == null) continue;
    tabs.push({periodo:cel[0], data:dataISO(cel[0]), valor, variacao:iVar > 0 ? numBR(cel[iVar]) : null});
  }
  return tabs;
}

async function buscarCepea(pagina, defs){
  const r = await fetch('https://www.cepea.org.br/br/indicador/' + pagina + '.aspx', {headers:{'user-agent':UA, 'accept':'text/html'}});
  if(!r.ok) throw new Error('CEPEA ' + pagina + ' ' + r.status);
  const tabs = lerCepea(await r.text());
  return defs.map((d, i) => tabs[i] ? Object.assign({}, d, tabs[i], {fonte:'Cepea/Esalq'}) : null).filter(Boolean);
}
async function buscarYahoo(d){
  const r = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(d.simbolo) + '?range=5d&interval=1d', {headers:{'user-agent':UA}});
  if(!r.ok) throw new Error('Yahoo ' + r.status);
  const res = (await r.json()).chart.result[0], meta = res.meta;
  // variação do dia: a da bolsa ou, sem ela, o fechamento de ontem
  const fech = ((res.indicators && res.indicators.quote && res.indicators.quote[0].close) || []).filter(v => v != null);
  const ant = meta.regularMarketChangePercent != null ? meta.regularMarketPrice / (1 + meta.regularMarketChangePercent / 100) : (fech.length > 1 ? fech[fech.length - 2] : meta.previousClose);
  const t = new Date(meta.regularMarketTime * 1000);
  const {simbolo, ...resto} = d;
  return [Object.assign(resto, {valor:meta.regularMarketPrice, variacao:ant ? +((meta.regularMarketPrice / ant - 1) * 100).toFixed(2) : null,
    data:t.toISOString().slice(0, 10), periodo:'', fonte:'Yahoo Finanças'})];
}

export async function montarCotacoes(){
  const tarefas = Object.entries(CEPEA).map(([p, defs]) => buscarCepea(p, defs)).concat(YAHOO.map(buscarYahoo));
  const res = await Promise.allSettled(tarefas);
  const itens = res.flatMap(x => x.status === 'fulfilled' ? x.value : []);
  const falhas = res.filter(x => x.status === 'rejected').map(x => String(x.reason && x.reason.message || x.reason));
  return {atualizadoEm:new Date().toISOString(), itens, falhas, aviso:'Indicadores Cepea/Esalq (cepea.org.br). Valores de referência, não são preço de venda garantido.'};
}

// guarda na memória do servidor e no cache da Cloudflare (quando disponível)
let memoria = null;
const CHAVE = 'https://meuiagro.cache/api/cotacoes-v1';
async function lerGuardado(){
  if(memoria) return memoria;
  try{ const r = await caches.default.match(CHAVE); if(r) return (memoria = await r.json()); }catch(e){}
  return null;
}
async function guardar(dados){
  memoria = dados;
  try{ await caches.default.put(CHAVE, new Response(JSON.stringify(dados), {headers:{'content-type':'application/json', 'cache-control':'public, max-age=86400'}})); }catch(e){}
}

const CORS = {'access-control-allow-origin':'*', 'access-control-allow-methods':'GET, OPTIONS'};
const json = (dados, extra) => new Response(JSON.stringify(dados), {headers:Object.assign({'content-type':'application/json; charset=utf-8', 'cache-control':'public, max-age=900'}, CORS, extra || {})});

export async function cotacoes(ctx){
  const velho = await lerGuardado();
  if(velho && Date.now() - Date.parse(velho.atualizadoEm) < UMA_HORA) return json(velho);
  let novo = null;
  try{ novo = await montarCotacoes(); }catch(e){}
  if(novo && novo.itens.length){
    // se uma fonte falhou agora, mantém o último valor bom dela
    if(velho){ const ids = new Set(novo.itens.map(i => i.id)); velho.itens.forEach(i => { if(!ids.has(i.id)) novo.itens.push(Object.assign({}, i, {antigo:true})); }); }
    const p = guardar(novo); if(ctx && ctx.waitUntil) ctx.waitUntil(p); else await p;
    return json(novo);
  }
  if(velho) return json(Object.assign({}, velho, {antigo:true}));
  return json({atualizadoEm:null, itens:[], falhas:novo ? novo.falhas : ['sem resposta das fontes']}, {'cache-control':'no-store'});
}

export default {
  async fetch(request, env, ctx){
    const url = new URL(request.url);
    if(url.pathname === '/api/cotacoes'){
      if(request.method === 'OPTIONS') return new Response(null, {headers:CORS});
      return cotacoes(ctx);
    }
    // chave da foto de satélite (Esri). Ela vai para o navegador de todo jeito: a proteção é limitar o endereço do site no painel da Esri.
    if(url.pathname === '/api/mapa') return json({chave: env.ARCGIS_KEY || ''}, {'cache-control':'no-store'});
    if(url.pathname === '/api/clima') return clima(url, ctx);
    if(url.pathname === '/api/insumos') return insumos(json);
    if(url.pathname === '/api/futuro') return futuro(json);
    if(url.pathname.startsWith('/api/whatsapp/')) return whatsapp(request, env, ctx, url.pathname);
    if(url.pathname === '/api/local'){
      // cidade aproximada da conexão (pelo IP), informada pela própria Cloudflare. Não guarda nada.
      const cf = request.cf || {};
      const lat = parseFloat(cf.latitude), lng = parseFloat(cf.longitude);
      if(isNaN(lat) || isNaN(lng)) return json({erro:'local não disponível'}, {'cache-control':'no-store'});
      return json({cidade:cf.city || '', regiao:cf.region || '', lat, lng}, {'cache-control':'private, no-store'});
    }
    return env.ASSETS.fetch(request);
  }
};
