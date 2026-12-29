// =====================================================================
// MeuIAgro — TERMÔMETRO DOS INSUMOS (32302)
// Mostra se o adubo está caro ou barato PARA QUEM PLANTA: quantas sacas
// pagam uma tonelada, contra o costume dos últimos anos.
//
// Duas fontes, na ordem:
//   1. /api/insumos (worker/insumos.js): preço médio no porto do Brasil,
//      Comex Stat + dólar do Banco Central. Guardado 24 h no aparelho.
//   2. BM (abaixo): preços mensais do Banco Mundial, copiados do Pink Sheet
//      de dez/2026. Vale sem internet e se a fonte 1 falhar.
// PROJ e FATOS são escritos à mão e têm data: ao atualizar, troque os dois.
// FATOS some da tela depois de 75 dias, para notícia velha não virar conselho.
// Preferência e cópia guardada ficam fora do S: meuiagro-insumos.
// =====================================================================

const ADUBOS = [
  {id:'ureia', letra:'N', nome:'Ureia', sub:'nitrogênio'},
  {id:'fosf', letra:'P', nome:'Fosfatado', sub:'fósforo'},
  {id:'kcl', letra:'K', nome:'Cloreto de potássio', sub:'potássio'}
];
// US$/t, de nov/2021 a nov/2026 (Banco Mundial, Pink Sheet, CC BY 4.0). Fosfatado = DAP.
const BM = (() => {
  const ini = [2021,11], meses = l => { const o = {}; let [a,m] = ini; l.forEach(v => { o[a+'-'+String(m).padStart(2,'0')] = v; if(++m>12){ m = 1; a++; } }); return o; };
  const desde = (a, m, l) => { const o = {}; l.forEach(v => { o[a+'-'+String(m).padStart(2,'0')] = v; if(++m>12){ m = 1; a++; } }); return o; };
  return {fonte:'bm', nomeFosf:'DAP', series:{
    ureia:meses([901,890,846,744,873,925,708,690,601,591,678,636,589,519,444,358,314,313,329,288,335,386,380,411,386,354,335,351,330,320,285,336,343,343,338,375,352,352,381,437,395,387,392,421,496,508,461,394,409,393,415,472,725.6,856.9,771,453,400,390,407.5,420,414.4]),
    fosf:meses([727,745,699,747,938,954,843,784,784,749,752,725,666,625,631,613,606,637,510,455,459,529,528,535,536,564,596,584,618,545,522,543,539,546,555,573,575,568,583,604,615,635,669,715,736,795,781,754,708,628,619,626.5,658.3,725.3,770,784,781.3,793.5,800.6,803.1,779.8]),
    kcl:meses([807,808,786,792,978,1202,1170,1102,1013,889,731,623,563,514,509,497,453,408,373,328,341,353,352,342,332,312,296,289,301,305,307,310,301,294,287,278,281,293,302,319,336,352,363,363,363,357,353,352,354,358,366,372.5,380.6,401.3,405,403,396.5,386.9,367.5,357.5,354.3]),
    soja:desde(2025,10,[404,446,440,425,459,473,463,473,468,478,482,524,515,508]),
    milho:desde(2025,10,[198.1,202,205.7,204.5,209.6,212.7,214,216.2,197.1,213.4,224,239.6,220.3,211.8])},
    // médias dos anos inteiros de 2023, 2024 e 2025: o "costume"
    anos:{ureia:[358,338.3,422.7], fosf:[550,563.7,685.2], kcl:[383.2,295.1,347.5], soja:[598,462,414], milho:[252.7,190.6,203.2]},
    dolar:{'2025-11':5.3409,'2025-12':5.4531,'2026-01':5.338,'2026-02':5.2006,'2026-03':5.2316,'2026-04':5.0331,'2026-05':4.9837,'2026-06':5.1276,'2026-07':5.1139,'2026-08':5.1532,'2026-09':5.1447,'2026-10':5.1294,'2026-11':5.6645}};
})();
const PROJ = {ano:2027, valor:{ureia:429, fosf:602, kcl:347}, fonte:'Banco Mundial, out/2026', ate:'2027-05-31', link:'https://www.worldbank.org/en/research/commodity-markets'};
const FATOS = {data:'2026-12-09', link:'https://blogs.worldbank.org/en/opendata/fertilizer-prices-retreat-as-urea-supplies-recover--but-phosphat', itens:[
  ['fosf', 'sobe', 'China segurando', 'Quase não exporta fosfatado desde outubro de 2025, e o enxofre está escasso.'],
  ['ureia', 'cai', 'Oriente Médio aliviou', 'A oferta voltou e a China afrouxou a exportação de ureia. O preço caiu mais da metade desde abril.'],
  ['kcl', 'cai', 'Mais potássio no mercado', 'Belarus voltou a vender mais. Briga comercial entre Estados Unidos e Canadá pode mudar isso.']]};
// O que o mercado espera (cópia para quando /api/futuro não responder)
const FUT0 = {futuros:{data:'2026-12-21', soja:{'2027-01':1295.25,'2027-03':1294.25,'2027-05':1300,'2027-07':1303,'2027-11':1234.5}, milho:{'2027-03':448.75,'2027-07':468.5,'2027-09':470.25,'2027-12':484.75,'2028-03':498}},
  dolar:{data:'2026-12-28', valor:{'2026-12':5.68,'2027-12':5.55,'2028-12':5.6}}, selic:{data:'2026-12-28', valor:{'2026-12':13.75,'2027-12':12.75,'2028-12':11}}};
// preço da saca hoje quando o app não tem o indicador ao vivo
const SACA0 = {soja:{v:155.81, de:'Cepea Paraná, 23/12/2026'}, milho:{v:72.47, de:'B3, contrato mar/27, 28/12/2026'}};
// quanto a projeção do Banco Mundial errou no último ano: previsto em out/2025 para 2026 × média de 2026 (estimada em out/2026)
const ERRO = {ureia:[410,510], kcl:[330,383]};
// plantio e colheita de referência (Centro-Sul)
const CICLO = {soja:{pl:10, co:3, nome:'soja'}, milho:{pl:2, co:7, nome:'milho safrinha'}};
const MARCOS = [['2022-02','Guerra na Ucrânia'], ['2026-03','Crise em Ormuz']];

// ================= Dados: brasileiro se chegou inteiro, senão Banco Mundial =================
const INS_KEY = 'meuiagro-insumos';
let INS = (() => { try{ return JSON.parse(localStorage.getItem(INS_KEY)) || {}; }catch(e){ return {}; } })(), buscandoIns = false;
const ultimoMes = o => Object.keys(o||{}).sort().pop();
function insumosValidos(d){
  if(!d || !d.series || !d.dolar || !ultimoMes(d.dolar)) return false;
  // preço muito fora do mundo real é erro de leitura, não mercado
  const perto = (v, r) => v>r*0.4 && v<r*2.5, s = d.series;
  return [['ureia','ureia'],['map','fosf'],['kcl','kcl'],['soja','soja'],['milho','milho']].every(([a,b]) => { const u = ultimoMes(s[a]); return u && Object.keys(s[a]).length>=24 && perto(s[a][u], BM.series[b][ultimoMes(BM.series[b])]); });
}
function mercadoIns(){
  if(!insumosValidos(INS.dados)) return BM;
  const s = INS.dados.series;
  return {fonte:'br', nomeFosf:'MAP', series:{ureia:s.ureia, fosf:s.map, kcl:s.kcl, soja:s.soja, milho:s.milho}, dolar:INS.dados.dolar, dolarFonte:INS.dados.dolarFonte};
}
async function focusDireto(ind){
  const q = '$top=30&$orderby='+encodeURIComponent('Data desc')+'&$filter='+encodeURIComponent("Indicador eq '"+ind+"'")+'&$format=json&$select=Data,DataReferencia,Mediana,baseCalculo';
  const l = (await (await fetch('https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?'+q, {signal:AbortSignal.timeout(12000)})).json()).value.filter(x=>x.baseCalculo===0 && x.Mediana>0), data = l.map(x=>x.Data).sort().pop(), valor = {};
  l.filter(x=>x.Data===data).forEach(x=>{ valor[x.DataReferencia+'-12'] = x.Mediana; }); if(Object.keys(valor).length<2) throw new Error('focus'); return {data, valor};
}
async function buscarInsumos(forcar){
  if(!podeBuscar() || buscandoIns || (!forcar && INS.tent && Date.now()-INS.tent < 6*60*60*1000)) return;
  buscandoIns = true; INS.tent = Date.now();
  try{ const r = await fetch('/api/insumos', {cache:'no-store'}), j = await r.json(); if(insumosValidos(j)){ INS = Object.assign({}, INS, {dados:j, em:Date.now()}); try{ localStorage.setItem(INS_KEY, JSON.stringify(INS)); }catch(e){} } }
  catch(e){}
  try{ const r = await fetch('/api/futuro', {cache:'no-store'}), j = await r.json(); if(futuroValido(j)){ const v = INS.fut || {}; INS = Object.assign({}, INS, {fut:{futuros:j.futuros||v.futuros, dolar:j.dolar||v.dolar, selic:j.selic||v.selic}, emFut:Date.now()}); try{ localStorage.setItem(INS_KEY, JSON.stringify(INS)); }catch(e){} } }
  catch(e){}
  // o Banco Central recusa o nosso servidor às vezes; o aparelho tenta direto
  if(!(INS.fut && INS.fut.dolar && INS.fut.selic) || INS.fut.dolar.data < isoPlus(today(),-10)){
    try{ const [d, s] = await Promise.all(['Câmbio','Selic'].map(focusDireto)); INS = Object.assign({}, INS, {fut:Object.assign({}, INS.fut, {dolar:d, selic:s})}); try{ localStorage.setItem(INS_KEY, JSON.stringify(INS)); }catch(e){} }catch(e){}
  }
  buscandoIns = false; if(ui.route==='p32302') render();
}

// ================= Contas =================
const SACA = 0.06;   // 60 kg em toneladas
const mesTxt = m => MESES[+m.slice(5)-1]+'/'+m.slice(2,4);
// último mês em que existem adubo, grão e dólar
function mesBase(M){ const c = ['ureia','fosf','kcl','soja','milho'].map(k=>ultimoMes(M.series[k])).concat(ultimoMes(M.dolar)).sort(); return c[0]; }
const menosMeses = (m, n) => { let a = +m.slice(0,4), k = +m.slice(5)-n; while(k<1){ k += 12; a--; } while(k>12){ k -= 12; a++; } return a+'-'+String(k).padStart(2,'0'); };
const emReais = (M, id, m) => M.series[id][m]!=null && M.dolar[m] ? M.series[id][m]*M.dolar[m] : null;
const trocaMes = (M, id, g, m) => M.series[id][m]!=null && M.series[g][m] ? M.series[id][m]/(M.series[g][m]*SACA) : null;
const mediaDe = l => l.length ? l.reduce((a,b)=>a+b,0)/l.length : null;
function costumeTroca(M, id, g, base){
  if(M.anos) return mediaDe(M.anos[id].map((v,i)=>v/(M.anos[g][i]*SACA)));
  const l = []; for(let i=1;i<=36;i++){ const t = trocaMes(M,id,g,menosMeses(base,i)); if(t) l.push(t); } return l.length>=12 ? mediaDe(l) : null;
}
// com o que a pessoa paga: soja e milho têm histórico; as outras culturas usam o preço de venda dela
function moedas(){
  const out = [{id:'soja', nome:'soja', un:'sacas', hist:true}, {id:'milho', nome:'milho', un:'sacas', hist:true}];
  S.precosVenda.filter(p=>p.preco>0).forEach(p => { const c = cult(p.cultura), n = String(c.nome||'').toLowerCase(); if(!/^(soja|milho)/.test(n)) out.push({id:p.cultura, nome:n.replace('-de-açúcar',''), un:unProd(p.cultura)==='t'?'toneladas':'sacas', preco:p.preco}); });
  return out;
}
function leitura(M, a, mo){
  const m = mesBase(M), ant = menosMeses(m,1), ano = menosMeses(m,12), rs = emReais(M,a.id,m), v = (x,y) => x&&y ? (x/y-1)*100 : null;
  const r = {a, m, rs, us:M.series[a.id][m], dMes:v(rs, emReais(M,a.id,ant)), dAno:v(rs, emReais(M,a.id,ano))};
  if(mo.hist){ r.troca = trocaMes(M,a.id,mo.id,m); r.costume = costumeTroca(M,a.id,mo.id,m); }
  else { r.troca = rs/mo.preco; const l = []; for(let i=1;i<=12;i++){ const x = emReais(M,a.id,menosMeses(m,i)); if(x) l.push(x/mo.preco); } r.costume = l.length>=6 ? mediaDe(l) : null; }
  r.dif = r.costume ? (r.troca/r.costume-1)*100 : null;
  r.nv = r.dif==null ? 'sem' : r.dif<=-10 ? 'bom' : r.dif<10 ? 'normal' : 'caro';
  return r;
}
const NV_INS = {bom:'Barato', normal:'Normal', caro:'Caro', sem:'Sem histórico'};

// ================= Da compra até a colheita =================
function futuroValido(j){
  const p = l => l && Object.values(l).length && Object.values(l), ok = (l,a,b) => p(l) && p(l).every(v=>v>a && v<b);
  return !!(j && ((j.futuros && ok(j.futuros.soja,600,2500) && ok(j.futuros.milho,250,1200)) || (j.dolar && ok(j.dolar.valor,3,10))));
}
// junta o que chegou ao vivo com a cópia; cada parte leva a própria data
function mercadoFuturo(){
  const j = INS.fut || {}, p = l => l && Object.values(l), ok = (l,a,b,n) => p(l) && p(l).length>=n && p(l).every(v=>v>a && v<b);
  return {futuros:j.futuros && ok(j.futuros.soja,600,2500,3) && ok(j.futuros.milho,250,1200,3) ? j.futuros : FUT0.futuros, dolar:j.dolar && ok(j.dolar.valor,3,10,2) ? j.dolar : FUT0.dolar, selic:j.selic && ok(j.selic.valor,2,30,2) ? j.selic : FUT0.selic};
}
const mesHoje = () => today().slice(0,7), maisMeses = (m,n) => menosMeses(m,-n), entreMeses = (a,b) => (+b.slice(0,4)-+a.slice(0,4))*12 + +b.slice(5) - +a.slice(5);
// caminho entre hoje e as projeções de fim de ano, em linha reta
function noCaminho(hoje, pontos, m){
  const l = [[mesHoje(),hoje]].concat(Object.entries(pontos).filter(x=>x[0]>mesHoje()).sort((a,b)=>a[0]<b[0]?-1:1));
  for(let i=1;i<l.length;i++) if(m<=l[i][0]) return l[i-1][1] + (l[i][1]-l[i-1][1])*entreMeses(l[i-1][0],m)/entreMeses(l[i-1][0],l[i][0]);
  return l[l.length-1][1];
}
function sacaHoje(id){
  if(ui.ins.saca[id]>0) return {v:ui.ins.saca[id], de:'seu preço'};
  const it = MC.agro && (MC.agro.itens||[]).find(x=>x.id===(id==='soja'?'soja-pr':'milho'));
  return it && it.valor>0 ? {v:+it.valor, de:'Cepea, '+dbr(it.data)} : SACA0[id];
}
// tudo que a tela precisa para comparar "comprar hoje" com "esperar o plantio"
function plano(M, r, mo){
  const F = mercadoFuturo(), hj = mesHoje(), dHoje = dolarBase(), juros = (ui.ins.juros!=null ? ui.ins.juros/100 : Math.pow(1+noCaminho(F.selic.valor[Object.keys(F.selic.valor).sort()[0]], {}, hj)/100, 1/12)-1);
  const p = {dHoje, juros, F};
  if(CICLO[mo.id]){
    const c = CICLO[mo.id]; let a = +hj.slice(0,4); const pl = () => a+'-'+String(c.pl).padStart(2,'0'); if(pl()<=hj) a++;
    p.plantio = pl(); p.colheita = (c.co<c.pl?a+1:a)+'-'+String(c.co).padStart(2,'0'); p.nome = c.nome;
    const cv = F.futuros[mo.id], ks = Object.keys(cv).sort(), perto = ks.find(k=>k>=hj) || ks[ks.length-1], alvo = ks.filter(k=>k<=maisMeses(p.colheita,1)).pop() || perto, s = sacaHoje(mo.id);
    p.bolsa = cv[alvo]/cv[perto]; p.venc = alvo; p.longe = entreMeses(alvo, p.colheita)>2; p.dCol = noCaminho(dHoje, F.dolar.valor, p.colheita);
    p.saca = s.v; p.sacaDe = s.de; p.sacaCol = s.v*p.bolsa*p.dCol/dHoje;
  } else { p.plantio = maisMeses(hj,6); p.colheita = maisMeses(hj,12); p.nome = mo.nome; p.livre = true; p.dCol = noCaminho(dHoje, F.dolar.valor, p.colheita); p.saca = mo.preco; p.sacaDe = 'seu preço de venda'; p.sacaCol = ui.ins.saca[mo.id]>0 ? ui.ins.saca[mo.id] : mo.preco; }
  p.compra = maisMeses(p.plantio,-1); const n = entreMeses(hj,p.colheita), nEsp = Math.max(0, entreMeses(hj,p.compra));
  p.hojeRS = r.us*dHoje; p.hojeSacas = p.hojeRS/p.saca; p.n = n;
  p.agora = p.hojeRS*Math.pow(1+p.juros,n)/p.sacaCol; p.juroRS = p.hojeRS*(Math.pow(1+p.juros,n)-1);
  // só dá para comparar com esperar se há tempo e projeção para o ano da compra
  if(nEsp>=3 && +p.compra.slice(0,4)===PROJ.ano && PROJ.ate>=today()){
    const k = PROJ.valor[r.a.id]/BM.series[r.a.id][ultimoMes(BM.series[r.a.id])], dEsp = noCaminho(dHoje, F.dolar.valor, p.compra);
    p.fator = k; p.dEsp = dEsp; p.espera = f => r.us*f*dEsp*Math.pow(1+p.juros,n-nEsp)/p.sacaCol;
    p.depois = p.espera(k); p.empate = (dHoje*Math.pow(1+p.juros,nEsp)/dEsp-1)*100;
  }
  return p;
}
// época do ano: preço do mês contra a média dos 12 meses em volta, para tirar a tendência
function epocas(id){
  const s = BM.series[id], ks = Object.keys(s).sort(), g = Array.from({length:12},()=>[]);
  ks.forEach((k,i)=>{ if(i<6 || i>ks.length-6) return; const md = mediaDe(ks.slice(i-6,i+6).map(x=>s[x])); g[+k.slice(5)-1].push((s[k]/md-1)*100); });
  return g.map(l=>({n:l.length, v:mediaDe(l), baixo:l.filter(x=>x<0).length}));
}

// ================= Estado e ações =================
Object.assign(ui, {ins:{sel:null, moeda:'soja', t:10, dol:null, saca:{}, juros:null}});
Object.assign(A, {
  insSel(id){ ui.ins.sel = id; render(); if(telaEstreita()){ const e = document.querySelector('.in-plano'); if(e) e.scrollIntoView({block:'start'}); } },
  insMoeda(id){ ui.ins.moeda = id; render(); },
  insSaca(id, v){ const n = pnum(v); if(n>0) ui.ins.saca[id] = n; else delete ui.ins.saca[id]; render(); },
  insJuros(v){ const n = pnum(v); ui.ins.juros = n>=0 && n<=10 ? n : null; render(); },
  insT(v){ const n = pnum(v); ui.ins.t = n>0 ? Math.min(n,100000) : null; const e = $('insBolso'); if(e) e.innerHTML = bolsoIns(); },
  insDol(d){ const b = dolarBase(); ui.ins.dol = d==null ? null : Math.min(b*1.5, Math.max(b*0.6, +((ui.ins.dol??b)+d).toFixed(2))); const e = $('insBolso'); if(e) e.innerHTML = bolsoIns(); }
});
{ const _go = A.go; A.go = function(r, opts={}){ if(r==='p32302' && opts.adubo) ui.ins.sel = opts.adubo; const x = _go.call(A, r, opts); if(r==='p32302') buscarInsumos(); return x; }; }
const dolarBase = () => { const d = MC.dolar && MC.dolar.usd && +MC.dolar.usd.v, M = mercadoIns(); return +(d>0 ? d : M.dolar[mesBase(M)]).toFixed(2); };

PAGES.push({pg:'32302', n:'Termômetro dos insumos', view:'rInsumos'});

// ================= Desenhos =================
// ponteiro: esquerda barato, meio normal, direita caro (de −30% a +30%)
function relogio(r){
  const p = r.dif==null ? 0 : Math.max(-30, Math.min(30, r.dif)), ang = p/30*80, cx = 60, cy = 58, R = 46;
  const pt = g => { const t = (g-90)*Math.PI/180; return (cx+R*Math.cos(t)).toFixed(1)+' '+(cy+R*Math.sin(t)).toFixed(1); }, arco = (a,b,c) => '<path d="M'+pt(a)+' A'+R+' '+R+' 0 0 1 '+pt(b)+'" stroke="'+c+'" stroke-width="10" fill="none"/>', lim = 10/30*80;
  return '<svg class="in-rel" viewBox="0 0 120 68" role="img" aria-label="'+NV_INS[r.nv]+(r.dif!=null?', '+fmt(Math.abs(r.dif),0)+'% '+(r.dif>=0?'acima':'abaixo')+' do costume':'')+'">'+arco(-80,-lim-2,'#5FC95A')+arco(-lim+1,lim-1,'#C9D8CC')+arco(lim+2,80,'#FF7A66')+
    (r.dif==null?'':'<g transform="rotate('+ang.toFixed(1)+' 60 58)"><path d="M57.5 58 L60 20 L62.5 58z" fill="#fff"/></g><circle cx="60" cy="58" r="5" fill="#fff"/>')+'</svg>';
}
// 5 anos em dólar, com as guerras marcadas: é a história que explica o susto
function linhaAnos(M, id){
  const s = M.series[id], ks = Object.keys(s).sort().slice(-61); if(ks.length<24) return '';
  const W = 640, H = 190, mx = Math.max(...ks.map(k=>s[k]))*1.12, x = i => 6+i/(ks.length-1)*(W-12), y = v => H-24-v/mx*(H-50), pts = ks.map((k,i)=>x(i).toFixed(1)+','+y(s[k]).toFixed(1)).join(' '), iMx = ks.reduce((b,k,i)=>s[k]>s[ks[b]]?i:b,0);
  const anos = ks.map((k,i)=>k.endsWith('-01')?'<text x="'+x(i).toFixed(0)+'" y="'+(H-5)+'">'+k.slice(0,4)+'</text>':'').join('');
  const mk = MARCOS.map(([m,t])=>{ const i = ks.indexOf(m); if(i<0) return ''; const f = x(i)>W-170; return '<line x1="'+x(i)+'" x2="'+x(i)+'" y1="18" y2="'+(H-24)+'" class="mk"/><text x="'+(x(i)+(f?-7:7))+'" y="28" style="text-anchor:'+(f?'end':'start')+'" class="mt">'+t+'</text>'; }).join('');
  return '<figure class="in-anos"><figcaption>Preço em dólar nos últimos 5 anos</figcaption><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Pico de US$ '+fmt(s[ks[iMx]],0)+' em '+mesTxt(ks[iMx])+'; agora US$ '+fmt(s[ks[ks.length-1]],0)+'"><polygon points="'+x(0)+','+(H-24)+' '+pts+' '+x(ks.length-1)+','+(H-24)+'" class="ar"/>'+mk+'<polyline points="'+pts+'" class="ln"/><circle cx="'+x(ks.length-1)+'" cy="'+y(s[ks[ks.length-1]])+'" r="5" class="pt"/>'+anos+'</svg><div class="lg"><span>Pico: <b>US$ '+fmt(s[ks[iMx]],0)+'</b> em '+mesTxt(ks[iMx])+'</span><span>Agora: <b>US$ '+fmt(s[ks[ks.length-1]],0)+'</b></span></div></figure>';
}
function barrasTroca(M, r, mo){
  const l = []; for(let i=11;i>=0;i--){ const m = menosMeses(r.m,i), v = mo.hist ? trocaMes(M,r.a.id,mo.id,m) : (emReais(M,r.a.id,m)||0)/mo.preco; if(v) l.push([m,v]); }
  if(l.length<3) return ''; const mx = Math.max(...l.map(x=>x[1]), r.costume||0)*1.08;
  return '<div class="dk-graf in-graf" role="img" aria-label="'+mo.un+' de '+mo.nome+' por tonelada, mês a mês: '+l.map(x=>mesTxt(x[0])+' '+fmt(x[1],1)).join(', ')+'">'+(r.costume?'<span class="md" style="bottom:calc(22px + (100% - 44px)*'+(r.costume/mx).toFixed(3)+')"><em>costume '+fmt(r.costume,1)+'</em></span>':'')+l.map((x,i)=>'<span class="cl"><b>'+fmt(x[1],x[1]<100?0:0)+'</b><i class="'+(i===l.length-1?(r.nv==='caro'?'alto':'ult'):'')+'" style="height:calc((100% - 44px)*'+(x[1]/mx).toFixed(3)+')"></i><small>'+MESES[+x[0].slice(5)-1]+'</small></span>').join('')+'</div>';
}
const setaVar = v => v==null ? '<span class="mutd">—</span>' : Math.abs(v)<0.5 ? '<span class="mutd">estável</span>' : '<span class="'+(v>0?'sobe':'cai')+'">'+(v>0?'▲ ':'▼ ')+fmt(Math.abs(v),0)+'%</span>';

// ================= 32302 =================
function resumoFrase(rs){
  const nm = l => l.map(r=>r.a.nome.toLowerCase()).join(' e ').replace(/ e (?=.* e )/,', '), g = n => rs.filter(r=>r.nv===n), p = [];
  if(g('caro').length) p.push(nm(g('caro'))+(g('caro').length>1?' estão caros':' está caro'));
  if(g('bom').length) p.push(nm(g('bom'))+(g('bom').length>1?' estão baratos':' está barato'));
  if(g('normal').length) p.push(nm(g('normal'))+(g('normal').length>1?' estão no normal':' está no normal'));
  const t = p.join('; ').replace(/ureia está caro/,'ureia está cara').replace(/ureia está barato/,'ureia está barata'); return t ? t[0].toUpperCase()+t.slice(1)+'.' : 'Ainda sem histórico para comparar.';
}
function rInsumos(P){
  const M = mercadoIns(), ms = moedas(), mo = ms.find(x=>x.id===ui.ins.moeda) || ms[0], rs = ADUBOS.map(a=>leitura(M,a,mo)), sel = rs.find(r=>r.a.id===ui.ins.sel) || rs.slice().sort((a,b)=>(b.dif??-99)-(a.dif??-99))[0], idade = Math.round(-diasAte(mesBase(M)+'-28')/30);
  let h = pageHead(P, 'Adubo caro ou barato? Depende de quanto da sua produção paga a conta.', '<button class="btn pri" onclick="A.pg(\'32204\',{novo:true})">Cotar com revendas</button>');
  h += '<div class="dk"><div class="in-frase"><b>'+resumoFrase(rs)+'</b><small>Referência de '+mesTxt(sel.m)+(idade>2?' · dado com '+idade+' meses, pode ter mudado':'')+'</small></div>';
  h += '<div class="in-moeda" role="group" aria-label="Comparar com"><span>Pagando com</span>'+ms.map(x=>'<button type="button" class="'+(x.id===mo.id?'on':'')+'" aria-pressed="'+(x.id===mo.id)+'" onclick="A.insMoeda(\''+x.id+'\')">'+esc(x.nome)+'</button>').join('')+'</div>';
  h += '<div class="in-3" role="group" aria-label="Adubos">'+rs.map(r=>'<button type="button" class="in-ad '+r.nv+(r.a.id===sel.a.id?' on':'')+'" aria-pressed="'+(r.a.id===sel.a.id)+'" onclick="A.insSel(\''+r.a.id+'\')"><span class="tp"><i>'+r.a.letra+'</i><span><b>'+r.a.nome+'</b><small>'+(r.a.id==='fosf'?M.nomeFosf+' · ':'')+r.a.sub+'</small></span></span>'+relogio(r)+'<span class="st">'+NV_INS[r.nv]+'</span><span class="pr"><b>'+brl0(r.rs)+'</b><small>por tonelada</small></span><span class="vr"><span>mês '+setaVar(r.dMes)+'</span><span>ano '+setaVar(r.dAno)+'</span></span></button>').join('')+'</div>';
  h += planoIns(M, sel, mo);
  h += '<div class="dk-2 in-2">'+dobra('Histórico e projeção de preço', '<div class="dk-det" id="insDet">'+detIns(M,sel,mo)+'</div>')+'<div class="in-col">'+dobra('Quanto muda no seu bolso', '<div class="dk-det"><h2 class="in-h">No seu bolso</h2><label class="in-qt"><span>Vou comprar (toneladas)</span><input inputmode="decimal" value="'+esc(vin(ui.ins.t))+'" oninput="A.insT(this.value)"></label><div id="insBolso">'+bolsoIns()+'</div></div>')+dobra('O que está mexendo no preço', fatosIns())+dobra('O que você pagou', pagouIns())+'</div></div>';
  h += '<p class="mp-nota">'+(M.fonte==='br'?'Fonte: Comex Stat (governo federal), preço médio de importação no porto, com frete marítimo, e dólar médio do mês ('+(M.dolarFonte==='yahoo'?'Yahoo Finanças':'Banco Central')+'). Soja e milho: preço médio de exportação.':'Fonte: Banco Mundial, preços internacionais em dólar, convertidos pelo dólar médio do Banco Central. Soja e milho: cotação internacional.')+' Costume: média '+(mo.hist?(M.anos?'de 2023 a 2025':'dos 3 anos anteriores'):'dos 12 meses anteriores, no seu preço de venda atual')+'. Não é preço de revenda: na loja entram frete, mistura, margem e prazo.</p></div>';
  return h;
}
const nSac = (v, mo) => fmt(v,1)+' '+(mo.un==='toneladas'?'t':'sc');
function planoIns(M, r, mo){
  const p = plano(M,r,mo), a = r.a.nome.toLowerCase(), un = mo.un+' de '+esc(mo.nome), mi = m => MESES[+m.slice(5)-1]+'/'+m.slice(2,4);
  const passo = (t,m,l,c) => '<li class="'+(c||'')+'"><b>'+t+'</b><span>'+m+'</span>'+l.map(x=>'<small>'+x+'</small>').join('')+'</li>';
  let h = '<section class="in-plano" aria-label="Da compra até a colheita"><div class="in-ph"><h2>Comprar hoje para colher '+esc(p.nome)+' em '+mi(p.colheita)+'</h2><small>'+r.a.nome+(r.a.id==='fosf'?' ('+M.nomeFosf+')':'')+', por tonelada</small></div>';
  h += '<ol class="in-tl">'+passo('Hoje',mi(mesHoje()),['Dólar '+brl(p.dHoje),(mo.un==='toneladas'?'Tonelada ':'Saca ')+brl(p.saca)],'on')+passo(p.livre?'Uso':'Plantio',mi(p.plantio),['Dólar esperado '+brl(noCaminho(p.dHoje,p.F.dolar.valor,p.plantio))])+passo('Colheita',mi(p.colheita),['Dólar esperado '+brl(p.dCol),(p.livre?'Seu preço ':'Saca esperada ')+brl(p.sacaCol)],'fim')+'</ol>';
  h += '<div class="in-pg2"><div class="in-cmp"><h3>Quantas '+(mo.un==='toneladas'?'toneladas':'sacas')+' da colheita pagam a conta</h3>';
  const mx = Math.max(p.agora, p.depois||0), bar = (t,v,s,c) => '<div class="in-br '+c+'"><span>'+t+'</span><b>'+nSac(v,mo)+'</b><i><u style="width:'+(v/mx*100).toFixed(1)+'%"></u></i><small>'+s+'</small></div>';
  h += bar('Comprar hoje', p.agora, brl0(p.hojeRS)+' agora'+(p.juroRS>=1?' + '+brl0(p.juroRS)+' de juros até a colheita':''), p.depois && p.agora<=p.depois ? 'melhor' : p.depois ? '' : 'melhor');
  if(p.depois){
    const d = (p.depois/p.agora-1)*100, er = ERRO[r.a.id];
    h += bar('Esperar até '+mi(p.compra), p.depois, 'se a projeção para '+PROJ.ano+' se confirmar', p.depois<p.agora?'melhor':'');
    h += '<p class="in-vd"><b>'+(Math.abs(d)<4?'Pela projeção, dá quase na mesma.':d<0?'Pela projeção, esperar economiza '+nSac(p.agora-p.depois,mo)+' por tonelada.':'Pela projeção, comprar hoje economiza '+nSac(p.depois-p.agora,mo)+' por tonelada.')+'</b> '+(p.empate>=0?'Mas esperar vira prejuízo se o adubo subir mais de <b>'+fmt(p.empate,0)+'%</b> em dólar até lá.':'E esperar só compensa se o adubo cair mais de <b>'+fmt(-p.empate,0)+'%</b> em dólar até lá.')+'</p>';
    h += '<p class="in-er"><b>A projeção erra.</b> '+(er?'Um ano atrás, o Banco Mundial previa US$ '+er[0]+' para 2026 e o ano deve fechar perto de US$ '+er[1]+', '+fmt((er[1]/er[0]-1)*100,0)+'% acima. ':'Um ano atrás, a previsão para ureia e potássio ficou bem abaixo do que aconteceu. ')+'Por isso muita gente divide a compra em partes.</p>';
  } else h += '<p class="in-vd">'+(p.livre?'Para esta cultura não há preço futuro na bolsa: digite abaixo quanto espera receber na colheita.':entreMeses(mesHoje(),p.compra)<3?'<b>O plantio está perto</b>, então não há muito tempo para esperar. A conta que vale é a de hoje.':'Ainda não há projeção de preço para a época dessa compra.')+'</p>';
  h += '</div>'+dobra('E se o dólar ou a saca mudar?', gradeIns(p,mo))+'</div>';
  h += dobra('Mudar o preço da saca e os juros', '<div class="in-aj"><label><span>'+(p.livre?'Quanto espera receber na colheita (R$)':'Preço da saca hoje na sua região (R$)')+'</span><input inputmode="decimal" value="'+esc(ui.ins.saca[mo.id]>0?vin(ui.ins.saca[mo.id]):'')+'" placeholder="'+fmt(p.saca,2)+'" onchange="A.insSaca(\''+mo.id+'\',this.value)"></label><label><span>Juros ao mês (%)</span><input inputmode="decimal" value="'+esc(ui.ins.juros!=null?vin(ui.ins.juros):'')+'" placeholder="'+fmt(p.juros*100,1)+'" onchange="A.insJuros(this.value)"></label></div>');
  h += dobra('Melhor época do ano', epocaIns(r))+dobra('De onde vêm os números', '<p class="mp-nota">Dólar: Boletim Focus do Banco Central, '+dbr(p.F.dolar.data)+'.'+(p.livre?'':' Saca na colheita: preço de hoje ('+esc(p.sacaDe)+') corrigido pela bolsa de Chicago de '+dbr(p.F.futuros.data)+' e pelo dólar esperado'+(p.longe?'; o contrato mais distante com preço é o de '+mi(p.venc):'')+'. Supõe que a diferença entre a sua região e Chicago não muda.')+' É uma conta para ajudar na decisão, não uma recomendação de compra.</p>')+'</section>';
  return h;
}
// e se o dólar e a saca mudarem? cada quadro refaz a conta de comprar hoje
function gradeIns(p, mo){
  const ds = [-10,0,10], ss = p.livre?[-15,0,15]:[-15,0,15], base = p.agora, v = (d,s) => p.livre ? base/(1+s/100) : base/((1+s/100)*(1+d/100)), linhas = p.livre?[0]:ds;
  const cor = x => { const k = Math.max(-1,Math.min(1,(x/base-1)/0.3)); return k>0.02 ? 'background:rgba(255,75,46,'+(0.18+k*0.62).toFixed(2)+')' : k<-0.02 ? 'background:rgba(60,160,60,'+(0.22-k*0.6).toFixed(2)+')' : 'background:#24483A'; };
  return '<div class="in-gr"><h3>E se mudar até a colheita?</h3><table><caption class="sr">Comprando hoje, quantas '+mo.un+' pagam uma tonelada em cada cenário</caption><thead><tr><th scope="col">'+(p.livre?'':'Dólar')+'</th>'+ss.map(s=>'<th scope="col">'+(p.livre?'Preço ':'Chicago ')+(s?(s>0?'+':'−')+Math.abs(s)+'%':'como hoje').replace('como hoje',p.livre?'esperado':'previsto')+'</th>').join('')+'</tr></thead><tbody>'+linhas.map(d=>'<tr><th scope="row">'+(p.livre?'':brl(p.dCol*(1+d/100)))+'</th>'+ss.map(s=>{ const x = v(d,s); return '<td style="'+cor(x)+'"'+(d===0&&s===0?' class="ce"':'')+'>'+nSac(x,mo)+'</td>'; }).join('')+'</tr>').join('')+'</tbody></table><small>Verde: precisa de menos '+mo.un+'. Vermelho: precisa de mais. Vender parte antecipado ou trocar direto por '+mo.un+' na revenda trava esse risco.</small></div>';
}
function epocaIns(r){
  const e = epocas(r.a.id), mx = Math.max(...e.map(x=>Math.abs(x.v))), hj = +mesHoje().slice(5)-1, b = e.map((x,i)=>[x.v,i]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]).sort((a,b)=>a-b);
  return '<div class="in-ep"><h3>Época do ano em que '+(r.a.id==='ureia'?'a ureia':'o '+r.a.nome.toLowerCase())+' costuma ficar mais barat'+(r.a.id==='ureia'?'a':'o')+'</h3><div class="in-ms" role="img" aria-label="'+e.map((x,i)=>MESES[i]+' '+(x.v>=0?'+':'−')+fmt(Math.abs(x.v),0)+'%').join(', ')+'">'+e.map((x,i)=>'<span class="'+(i===hj?'hj':'')+(b.includes(i)?' bom':'')+'"><i><u class="'+(x.v<0?'n':'p')+'" style="height:'+(Math.abs(x.v)/mx*46).toFixed(0)+'%"></u></i><small>'+MESES[i]+'</small></span>').join('')+'</div><small>Meses mais baratos em média: <b>'+b.map(i=>MESES[i]).join(', ')+'</b>. São só '+Math.min(...e.map(x=>x.n))+' a '+Math.max(...e.map(x=>x.n))+' anos por mês, com duas guerras no meio: é um indício, não uma regra.</small></div>';
}
function detIns(M, r, mo){
  const pj = PROJ.ate>=today() ? (PROJ.valor[r.a.id]/BM.series[r.a.id][ultimoMes(BM.series[r.a.id])]-1)*100 : null;
  let h = '<div class="dk-cab"><div><h2>'+r.a.nome+'</h2><small>'+(mo.hist?'Hoje, no preço '+(M.fonte==='br'?'dos portos do Brasil':'internacional')+', sem juros':'Pelo seu preço de venda: '+brl(mo.preco)+' por '+(mo.un==='toneladas'?'tonelada':'saca'))+'</small></div><i class="in-let '+r.nv+'">'+r.a.letra+'</i></div>';
  h += '<p class="dk-num '+(r.nv==='caro'?'alto':'')+'">'+fmt(r.troca,1)+'<small>'+mo.un+' de '+esc(mo.nome)+' pagam 1 tonelada'+(r.dif!=null?' · <b>'+fmt(Math.abs(r.dif),0)+'% '+(r.dif>=0?'a mais':'a menos')+'</b> que o costume':'')+'</small></p>'+barrasTroca(M,r,mo)+linhaAnos(M,r.a.id);
  if(pj!=null) h += '<div class="in-pj '+(pj<-3?'cai':pj>3?'sobe':'')+'"><span aria-hidden="true">'+(pj<-3?'↘':pj>3?'↗':'→')+'</span><p><b>'+(Math.abs(pj)<=3?'Deve ficar parecido em '+PROJ.ano:'Pode '+(pj<0?'cair':'subir')+' perto de '+fmt(Math.abs(pj),0)+'% em '+PROJ.ano)+'</b><br><small>Média do ano, em dólar, contra o preço de hoje. Projeção: <a href="'+PROJ.link+'" target="_blank" rel="noopener">'+PROJ.fonte+'</a>. Pode errar: guerra e dólar mudam tudo.</small></p></div>';
  return h;
}
function bolsoIns(){
  const M = mercadoIns(), t = ui.ins.t, rs = ADUBOS.map(a=>leitura(M,a,{hist:true,id:'soja'})), r = rs.find(x=>x.a.id===ui.ins.sel) || (()=>{ const ms = moedas(), mo = ms.find(x=>x.id===ui.ins.moeda)||ms[0]; return ADUBOS.map(a=>leitura(M,a,mo)).sort((a,b)=>(b.dif??-99)-(a.dif??-99))[0]; })();
  if(!t) return '<p class="mutd">Digite quantas toneladas.</p>';
  const b = dolarBase(), d = ui.ins.dol??b, hoje = r.us*b*t, sim = r.us*d*t, ant = emReais(M,r.a.id,menosMeses(r.m,1)), dm = ant ? (r.rs-ant)*t : null, dif = sim-hoje;
  return '<div class="in-bl"><span>'+fmt(t,2)+' t de '+r.a.nome.toLowerCase()+'</span><b>'+brl0(sim)+'</b></div>'+(dm!=null?'<p class="in-dm">Em '+mesTxt(r.m)+', a mesma compra ficou <b class="'+(dm>0?'sobe':'cai')+'">'+brl0(Math.abs(dm))+' mais '+(dm>0?'cara':'barata')+'</b> que no mês anterior.</p>':'')+
    '<div class="in-dol"><span>E se o dólar for a</span><div><button type="button" aria-label="Diminuir dólar 10 centavos" onclick="A.insDol(-0.1)">−</button><b>'+brl(d)+'</b><button type="button" aria-label="Aumentar dólar 10 centavos" onclick="A.insDol(0.1)">+</button></div></div>'+(Math.abs(dif)>=1?'<p class="in-dm">Muda <b class="'+(dif>0?'sobe':'cai')+'">'+(dif>0?'+ ':'− ')+brl0(Math.abs(dif))+'</b> na compra. <button type="button" class="linkbtn" onclick="A.insDol(null)">Voltar ao dólar de hoje</button></p>':'<p class="in-dm">Toque em + ou − para ver o efeito.</p>');
}
function fatosIns(){
  const d = -diasAte(FATOS.data); if(d>75 || d<0) return '';
  return '<div class="dk-det"><h2 class="in-h">O que está mexendo no preço</h2>'+FATOS.itens.map(f=>'<div class="in-ft '+(f[1]==='sobe'?'up':'dn')+'"><i>'+ADUBOS.find(a=>a.id===f[0]).letra+'</i><p><b>'+f[2]+'</b><span aria-hidden="true"> '+(f[1]==='sobe'?'▲':'▼')+'</span><span class="sr">'+(f[1]==='sobe'?' (puxa para cima)':' (puxa para baixo)')+'</span><br>'+f[3]+'</p></div>').join('')+'<small>Resumo de '+dbr(FATOS.data)+'. <a href="'+FATOS.link+'" target="_blank" rel="noopener">Banco Mundial</a></small></div>';
}
// o que a pessoa pagou de verdade (vale para defensivo, que não tem fonte pública)
function pagouIns(){
  const o = {}; S.nfs.forEach(n=>(n.itens||[]).forEach(it=>{ const p = prod(it.produtoId); if(p && it.preco>0 && ['01','02','03'].includes((grupo(p.grupo)||{}).fam)) (o[p.id] = o[p.id]||[]).push([n.emissao, it.preco]); }));
  const l = Object.entries(o).map(([id,v])=>{ v.sort((a,b)=>a[0]<b[0]?-1:1); const u = v[v.length-1], a = v[v.length-2]; return {p:prod(id), u, d:a?(u[1]/a[1]-1)*100:null}; }).sort((a,b)=>a.u[0]<b.u[0]?1:-1).slice(0,5);
  return '<div class="dk-det"><h2 class="in-h">O que você pagou</h2>'+(l.length?l.map(x=>'<div class="in-pg"><span>'+esc(x.p.nome)+'<small>'+dbr(x.u[0])+'</small></span><b>'+brl(x.u[1])+'/'+esc(x.p.un)+'<small>'+(x.d==null?'primeira compra':setaVar(x.d))+'</small></b></div>').join(''):'<p class="mutd">Lance as notas de compra para acompanhar o preço de defensivo, adubo e semente.</p>')+'</div>';
}
