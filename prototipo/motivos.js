// =====================================================================
// MeuIAgro — O MOTIVO (por que deu lucro, prejuízo ou gastou mais)
//   21203 Quebras e consertos (máquina, causa, custo, horas parada, talhão)
//
// Talhão: a diferença do lucro por hectare contra a média dos outros talhões
// já colhidos da mesma cultura é repartida em parcelas que FECHAM a conta:
//   produção = (t/ha dele − média) × (preço − custo de colher 1 t na média)
//   colheita = −(custo por t dele − média) × t/ha dele
//   demais   = −(gasto/ha dele − média)
// Máquina: o custo por hora do último tanque contra o costume dela, repartido
// em consumo e preço do diesel; também fecha.
// As "pistas" são registros do próprio produtor (quebra, praga, solo, corte).
// Pista é indício: a tela nunca afirma que ela foi a causa.
//
// Dados novos em S: quebras. Carregado depois do insumos.js.
// =====================================================================

const CAUSAS = ['Motor','Hidráulico','Elétrica','Pneu','Correia ou implemento','Outra'];
function seedQuebras(d){
  d.quebras = []; d.seq = Object.assign(d.seq||{}, {qb:1});
  if(!ehBaseDemo(d) || !(d.maquinas||[]).some(m=>m.id==='MQ2')) return d;
  const P = n => isoPlus(today(), n), Q = (dias, maquina, causa, desc, custo, parada, talhao) => d.quebras.push({id:d.seq.qb++, data:P(dias), maquina, causa, desc, custo, parada, talhao});
  if((d.talhoes||[]).some(t=>t.id==='T107')) Q(-62, 'MQ2', 'Correia ou implemento', 'Correia arrebentou no meio dos tratos', 3850, 16, 'T107');
  Q(-9, 'MQ1', 'Motor', 'Bico injetor com vazamento', 1280, 6, '');
  // dois últimos tanques do Trator 02 no posto, para mostrar o efeito do preço do diesel
  const l = (d.abast||[]).filter(a=>a.maquina==='MQ2' && a.produtoId==='M8').sort((a,b)=>a.medidor-b.medidor);
  if(l.length>=6) [[l.length-1, 7.35]].forEach(([i,p]) => { l[i].produtoId = null; l[i].valor = +(l[i].litros*p).toFixed(2); });
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedQuebras(_seed()); }; }
if(!S.quebras){ seedQuebras(S); save(); }
Object.assign(SEQ_POS, {qb:'quebras'});
PAGES.push({pg:'21203', n:'Quebras e consertos', view:'vQuebras'});
REFS_EXTRA.maquinas = (REFS_EXTRA.maquinas||[]).concat([['quebras','maquina']]);
REFS_EXTRA.talhoes = REFS_EXTRA.talhoes.concat([['quebras','talhao']]);
REF_NOME.quebras = 'Quebra de máquina';

// ================= 21203 · Quebras e consertos =================
Object.assign(ui, {qb:null, qbMsg:'', qbDel:null});
{ const _go = A.go; A.go = function(r, opts={}){ if(r==='p21203'){ ui.qb = opts.novo ? {data:today(), maquina:opts.maquina||'', causa:'', desc:'', custo:'', parada:'', talhao:opts.talhao||'', verTal:false, err:''} : null; ui.qbMsg = opts.msg||''; ui.qbDel = null; } return _go.call(A, r, opts); }; }
Object.assign(A, {
  qbSet(k, v, re){ ui.qb[k] = v; ui.qb.err=''; if(re) render(); },
  qbSalvar(){
    const f = ui.qb, m = byId('maquinas', f.maquina), num = v => String(v).trim()==='' ? 0 : pnum(v), c = num(f.custo), h = num(f.parada), erro = t => { f.err = t; render(); window.scrollTo(0,0); };
    if(!m) return erro('Escolha a máquina.');
    if(!f.causa) return erro('Escolha o que quebrou.');
    if(isNaN(c) || c<0) return erro('Confira o valor do conserto.');
    if(isNaN(h) || h<0) return erro('Confira as horas parada.');
    if(!f.data || f.data>today()) return erro('Confira a data.');
    S.quebras.push({id:proxNum('qb'), data:f.data, maquina:m.id, causa:f.causa, desc:String(f.desc).trim(), custo:+c.toFixed(2), parada:h, talhao:f.talhao||''}); save();
    A.pg('21203', {msg:'Quebra do '+m.nome+' registrada.'});
  },
  qbExcluir(id){ if(ui.qbDel!==id){ ui.qbDel = id; return render(); } S.quebras = S.quebras.filter(x=>x.id!==id); save(); A.pg('21203', {msg:'Registro excluído.'}); }
});
function vQuebras(P){
  const f = ui.qb;
  if(!f){
    const l = S.quebras.slice().sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:b.id-a.id);
    return pageHead(P, 'Quebrou, lançou. É isso que permite mostrar depois o que a quebra custou para a máquina e para o talhão.', '<button class="btn pri" onclick="A.pg(\'21203\',{novo:true})">+ Lançar quebra</button>')+msgOk(ui.qbMsg)+
      '<div class="note n-info" style="margin-bottom:14px">O valor entra no custo do talhão informado, mas não cria conta a pagar. Se a nota do conserto também estiver no contas a pagar, use lá uma categoria que <b>não</b> divide entre os talhões (pág. 41102), senão ela conta duas vezes.</div>'+
      (l.length?'<div class="lista">'+l.slice(0,40).map(q=>'<div class="linha"><span class="l1 mut">'+code('QB',q.id)+' · '+dbr(q.data)+'</span><span class="l2"><b>'+esc(maq(q.maquina).nome)+' · '+esc(q.causa)+'</b><b>'+(q.custo?brl(q.custo):'')+'</b></span><span class="l3"><span>'+esc(q.desc)+(q.talhao&&tal(q.talhao)?' · '+esc(tal(q.talhao).nome):'')+'</span><span>'+(q.parada?fmt(q.parada,1)+' h parada':'')+'</span></span><button class="btn sm'+(ui.qbDel===q.id?' danger':'')+'" style="align-self:flex-end" onclick="A.qbExcluir('+q.id+')">'+(ui.qbDel===q.id?'Confirmar exclusão':'Excluir')+'</button></div>').join('')+'</div>':'<div class="card empty">Nenhuma quebra lançada.</div>');
  }
  let h = cabNovo(P,'Lançar quebra')+'<div class="card stack form-campo">'+errBox(f.err)+'<div class="f"><span>Quando foi?</span>'+chipsData(f.data,'A.qbSet')+'</div><div class="f"><span>Qual máquina?</span>'+maqCards(f.maquina,'A.qbSet')+'</div>';
  if(byId('maquinas',f.maquina)) h += '<div class="f"><span>O que quebrou?</span><div class="chips">'+CAUSAS.map(c=>'<button type="button" class="chip'+(f.causa===c?' on':'')+'" aria-pressed="'+(f.causa===c)+'" onclick="A.qbSet(\'causa\',\''+c+'\',true)">'+c+'</button>').join('')+'</div></div><div class="formgrid"><label class="f"><span>Custo do conserto (R$) <span class="h">Se ainda não sabe, deixe em branco</span></span><input class="i big-in" inputmode="decimal" value="'+esc(f.custo)+'" oninput="A.qbSet(\'custo\',this.value)" placeholder="0,00"></label><label class="f"><span>Horas parada <span class="h">Opcional</span></span><input class="i big-in" inputmode="decimal" value="'+esc(f.parada)+'" oninput="A.qbSet(\'parada\',this.value)" placeholder="0"></label><label class="f wide"><span>O que aconteceu <span class="h">Opcional</span></span><input class="i" value="'+esc(f.desc)+'" oninput="A.qbSet(\'desc\',this.value)" placeholder="Ex.: mangueira estourou"></label></div>'+
    (f.verTal||f.talhao?'<div class="f"><span>Estava em qual talhão? <span class="h">Opcional · o conserto entra no custo dele</span></span>'+talhaoCards(f.talhao,'A.qbSet',{lista:talSafra(), semBarra:true, info:()=>''})+'</div>':'<button type="button" class="btn" style="align-self:flex-start" onclick="A.qbSet(\'verTal\',true,true)">+ Informar o talhão (opcional)</button>');
  return h+acaoFixa('<button class="btn pri" onclick="A.qbSalvar()" '+(f.maquina?'':'disabled')+'>Salvar quebra</button>')+'</div>';
}

// ================= Motivo do talhão =================
const TIPO_COLHE = 'Colheita e transporte';
// gastos por hectare, separados por tipo; "colheita" fica à parte porque acompanha a produção
function custosHa(r){
  const o = {'Insumos':r.it.insumos/r.t.area, 'Diesel':r.it.diesel/r.t.area, 'Consertos de máquina':(r.it.consertos||0)/r.t.area}; let c = 0;
  S.gastosTal.filter(g=>g.talhao===r.t.id && r.na(g.data)).forEach(g => { if(g.tipo===TIPO_COLHE) c += g.valor/r.t.area; else o[g.tipo] = (o[g.tipo]||0) + g.valor/r.t.area; });
  return {o, colhe:c};
}
function motivosTalhao(r, l){
  if(r.st==='andamento' || r.st==='colhendo' || r.st==='falta') return null;
  const ps = l.filter(x => x!==r && x.t.cultura===r.t.cultura && ['verde','amarelo','vermelho'].includes(x.st)); if(ps.length<2) return {ps:ps.length, itens:[]};
  const md = f => ps.reduce((s,x)=>s+f(x),0)/ps.length, un = unProd(r.t.cultura), eu = custosHa(r), cs = ps.map(custosHa), mColhe = mediaDe(cs.map(c=>c.colhe)), mProd = md(x=>x.prodHa), mLuc = md(x=>x.lucroHa), itens = [];
  const cu = mColhe/mProd, dP = r.prodHa-mProd;
  itens.push({k:'prod', v:dP*(r.preco-cu), t:dP<0?'Produziu menos':'Produziu mais', d:fmt(r.prodHa,1)+' '+un+'/ha contra '+fmt(mProd,1)+' na média'});
  const cR = eu.colhe/r.prodHa; itens.push({k:'colhe', v:-(cR-cu)*r.prodHa, t:cR>cu?'Colheita e frete mais caros':'Colheita e frete mais baratos', d:brl(cR)+' por '+un+' contra '+brl(cu)});
  [...new Set(Object.keys(eu.o).concat(...cs.map(c=>Object.keys(c.o))))].forEach(k => { const a = eu.o[k]||0, m = mediaDe(cs.map(c=>c.o[k]||0)); itens.push({k, v:-(a-m), t:k+(a>m?': gastou mais':': gastou menos'), d:brl0(a)+'/ha contra '+brl0(m)}); });
  const rt = r.rateio/r.t.area - md(x=>x.rateio/x.t.area); if(Math.abs(rt)>0.5) itens.push({k:'rateio', v:-rt, t:'Despesas gerais', d:''});
  return {ps:ps.length, itens:itens.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)), mLuc, dif:r.lucroHa-mLuc};
}
// registros do produtor que podem explicar a produção ou o gasto
function pistasTalhao(r){
  // só vale o que foi registrado até o fim da colheita: depois disso não pode ter pesado no resultado
  const id = r.t.id, out = [], fc = S.colheitas.filter(c=>c.talhao===id && r.na(c.data)).map(c=>c.data).sort().pop(), ate = r.fim && fc ? fc : '9999-12-31', antes = d => d<=ate;
  S.quebras.filter(q=>q.talhao===id && r.na(q.data) && (antes(q.data) || q.custo>0)).forEach(q => out.push({ico:'Quebra', t:maq(q.maquina).nome+' quebrou em '+dbr(q.data).slice(0,5), d:q.causa+(q.parada?', '+fmt(q.parada,0)+' h parada':'')+(q.custo?', '+brl0(q.custo):''), go:"A.pg('21203')"}));
  const pr = {}; S.analises.filter(a=>(a.talhoes||[]).includes(id) && a.indice!=null && r.na(a.data) && antes(a.data) && praga(a.pragaId) && a.indice>=praga(a.pragaId).nc).forEach(a => { if(!pr[a.pragaId] || a.indice>pr[a.pragaId].indice) pr[a.pragaId] = a; });
  Object.values(pr).forEach(a => out.push({ico:'Praga', t:praga(a.pragaId).nome+' acima do limite em '+dbr(a.data).slice(0,5), d:fmt(a.indice,1)+' '+praga(a.pragaId).unidade+', limite '+fmt(praga(a.pragaId).nc,1)+(a.status==='Aplicação concluída'?' · tratado':' · sem aplicação concluída'), go:"A.pg('14201',{view:'analise',id:"+a.id+"})"}));
  const so = (S.amSolo||[]).filter(a=>a.talhao===id && a.res && a.res.K!=null && a.status==='Com resultado' && antes(a.data)).sort((a,b)=>a.data<b.data?1:-1)[0], rc = (S.recSolo||[]).find(x=>x.cultura===r.t.cultura);
  if(so && rc){ const c = calcSolo(so.res); if(c.V!=null && c.V < rc.v2-10) out.push({ico:'Solo', t:'Solo ácido na última análise', d:'V% em '+c.V+', a meta da cultura é '+rc.v2, go:"A.pg('14202',{id:"+so.id+"})"}); }
  if(r.t.cultura==='CAN' && /^[45]º|6º/.test(r.t.estagio||'')) out.push({ico:'Corte', t:'Canavial mais velho: '+r.t.estagio, d:'a produção costuma cair a cada corte', go:"A.pg('11105',{id:'"+id+"'})"});
  const ql = S.qualidades.filter(q=>q.talhao===id && r.na(q.data) && antes(q.data)).map(resumoQual).find(q=>q.fora>0); if(ql) out.push({ico:'Plantio', t:'Plantio fora do padrão', d:ql.fora+' item(ns) fora na avaliação', go:"A.pg('11303')"});
  return out;
}
// qual material fez o insumo pesar: compara o uso por hectare com os outros
function materialPesado(r, l){
  const uso = x => { const o = {}; S.usos.filter(u=>u.talhao===x.t.id && x.na(u.data)).forEach(u=>o[u.produtoId]=(o[u.produtoId]||0)+u.qtd/x.t.area); S.os.filter(o2=>o2.status==='Concluída' && x.na(o2.concluidaEm||o2.criadaEm)).forEach(o2=>(o2.talhoes||[]).filter(y=>y.id===x.t.id).forEach(y=>o[o2.produtoId]=(o[o2.produtoId]||0)+y.qtd/x.t.area)); return o; };
  const ps = l.filter(x=>x!==r && x.t.cultura===r.t.cultura && x.fim), eu = uso(r), os = ps.map(uso);
  const b = Object.keys(eu).map(id=>{ const m = mediaDe(os.map(o=>o[id]||0)), c = precoCusto(id); return {id, a:eu[id], m, v:(eu[id]-m)*(c?c.preco:0)}; }).sort((a,b)=>b.v-a.v)[0];
  return b && b.v>0 ? prod(b.id).nome+': '+fmt(b.a,2)+' '+prod(b.id).un+'/ha contra '+fmt(b.m,2) : '';
}
const ladoRuim = r => r.st==='vermelho' || r.st==='amarelo';
// frase curta para o cartão da lista
function motivoCurto(r, l){
  const m = motivosTalhao(r,l); if(!m || !m.itens.length) return '';
  const i = m.itens.find(x => ladoRuim(r) ? x.v<-1 : x.v>1); return i ? i.t+' ('+(i.v>0?'+ ':'− ')+brl0(Math.abs(i.v))+'/ha)' : '';
}
function blocoMotivo(r, l){
  if(r.st==='falta') return '<section class="mv"><h2>Por que não tem resultado?</h2><p>Falta preço para fechar a conta deste talhão.</p></section>';
  if(!r.fim) return '<section class="mv"><h2>Como está indo?</h2><p>Ainda não terminou a colheita, então não dá para dizer se deu lucro. Até agora gastou <b>'+brl0(r.custoHa)+' por hectare</b>.</p>'+htmlPistas(pistasTalhao(r))+'</section>';
  const m = motivosTalhao(r,l), bom = r.lucroHa>=0, tit = r.st==='vermelho'?'Por que deu prejuízo?':r.st==='amarelo'?'Por que a margem ficou apertada?':'Por que deu lucro?', un = unProd(r.t.cultura);
  let h = '<section class="mv '+r.st+'"><h2>'+tit+'</h2>';
  if(!m.itens.length) return h+'<p>Ainda não há outros dois talhões colhidos de '+esc(cult(r.t.cultura).nome.toLowerCase())+' para comparar. O que mais pesou foi <b>'+esc(Object.entries(Object.assign({[TIPO_COLHE]:custosHa(r).colhe}, custosHa(r).o)).sort((a,b)=>b[1]-a[1])[0][0].toLowerCase())+'</b>. Para empatar, precisava vender a <b>'+brl(r.empate)+' por '+un+'</b>.</p>'+htmlPistas(pistasTalhao(r))+'</section>';
  const ruim = ladoRuim(r), pr = m.itens.find(x=>ruim?x.v<-1:x.v>1);
  if(pr){
    const sem = r.lucroHa-pr.v;
    h += '<p class="mv-p"><b>'+esc(pr.t)+'.</b> '+(pr.d?esc(pr.d[0].toUpperCase()+pr.d.slice(1))+'. ':'')+'Isso '+(pr.v<0?'tirou':'colocou')+' <b class="'+(pr.v<0?'sobe':'cai')+'">'+brl0(Math.abs(pr.v))+' por hectare</b>'+(ruim && !bom && sem>0?', mais que o prejuízo inteiro: na média, o talhão teria dado lucro.':!ruim && sem<0?'. Sem isso, teria dado prejuízo.':'.')+'</p>';
  } else h += '<p class="mv-p">'+(ruim?'Ele não ficou pior que os outros em nada importante: o problema é geral da cultura, com preço de '+brl(r.preco)+' e empate em '+brl(r.empate)+' por '+un+'.':'Ele ficou perto da média em tudo; a cultura toda está dando lucro com o preço de '+brl(r.preco)+' por '+un+'.')+'</p>';
  let b = '';
  const v = m.itens.filter(x=>Math.abs(x.v)>=15).slice(0,6), mx = Math.max(...v.map(x=>Math.abs(x.v)),1), resto = m.dif - v.reduce((s,x)=>s+x.v,0);
  b += '<div class="mv-b">'+v.map(x=>'<div class="'+(x.v<0?'n':'p')+'"><span>'+esc(x.t)+(x.k==='Insumos'&&x.v<0&&materialPesado(r,l)?'<small>'+esc(materialPesado(r,l))+'</small>':x.d?'<small>'+esc(x.d)+'</small>':'')+'</span><i><u style="width:'+(Math.abs(x.v)/mx*50).toFixed(1)+'%"></u></i><b>'+(x.v<0?'− ':'+ ')+brl0(Math.abs(x.v))+'</b></div>').join('')+(Math.abs(resto)>=1?'<div class="'+(resto<0?'n':'p')+'"><span>Outras diferenças pequenas</span><i></i><b>'+(resto<0?'− ':'+ ')+brl0(Math.abs(resto))+'</b></div>':'')+'</div>';
  b += '<p class="mv-t">Média dos outros '+m.ps+': <b>'+brl0(m.mLuc)+'/ha</b> · este talhão: <b>'+brl0(r.lucroHa)+'/ha</b></p>';
  return h+dobra('Ver cada causa em reais', b)+dobra('Ver o que foi registrado', htmlPistas(pistasTalhao(r), ruim, r.st==='verde'))+'</section>';
}
function htmlPistas(l, ruim, bom){
  if(!l.length) return ruim ? '<p class="mv-v">Nenhuma quebra, praga acima do limite ou problema de solo foi lançado neste talhão. Se aconteceu algo, <button type="button" class="linkbtn" onclick="A.pg(\'21203\',{novo:true})">lance a quebra</button> ou <button type="button" class="linkbtn" onclick="A.novaAnalise()">a análise de praga</button> para aparecer aqui.</p>' : '';
  return '<h3>'+(bom?'Deu lucro mesmo com':'O que foi registrado e pode ter pesado')+'</h3><div class="mv-r">'+l.map(p=>'<button type="button" onclick="'+esc(p.go)+'"><em>'+p.ico+'</em><span><b>'+esc(p.t)+'</b><small>'+esc(p.d)+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>';
}

// ================= Motivo da máquina =================
// preço do litro no dia: o do posto ou o da última nota antes daquela data; sem nota, o custo do material
function precoLitro(a){
  if(a.valor>0 && a.litros>0) return a.valor/a.litros; let u = null;
  S.nfs.filter(n=>n.emissao<=a.data).sort((x,y)=>x.emissao<y.emissao?-1:1).forEach(n=>(n.itens||[]).forEach(it=>{ if(it.produtoId===a.produtoId && it.preco>0) u = it.preco; }));
  return u || (precoCusto(a.produtoId)||{}).preco || null;
}
function motivosMaq(m, c){
  const t = c.trechos, u = t[t.length-1], ant = t.slice(0,-1); if(!u || ant.length<2 || c.hist==null) return null;
  const f = m.med==='km'?100:1, pU = precoLitro(u.a), l = ant.map(x=>[x,precoLitro(x.a)]).filter(x=>x[1]); if(!pU || l.length<2) return {semPreco:true, dC:(u.porUn/c.hist-1)*100};
  const pA = l.reduce((s,[x,p])=>s+x.litros*p,0)/l.reduce((s,[x])=>s+x.litros,0), a = c.hist*pA*f, n = u.porUn*pU*f;
  // consumo ao preço antigo + preço no consumo novo = diferença total
  return {antes:a, agora:n, cons:(u.porUn-c.hist)*pA*f, preco:(pU-pA)*u.porUn*f, pA, pU, uC:u.porUn, hC:c.hist, u, un:m.med==='km'?'a cada 100 km':'por hora'};
}
function pistasMaq(m, r){
  const out = [];
  S.quebras.filter(q=>q.maquina===m.id && diasAte(q.data)>=-60).sort((a,b)=>a.data<b.data?1:-1).slice(0,3).forEach(q=>out.push({ico:'Quebra', t:q.causa+' em '+dbr(q.data).slice(0,5), d:[q.desc, q.parada?fmt(q.parada,0)+' h parada':'', q.custo?brl0(q.custo):''].filter(Boolean).join(' · '), go:"A.pg('21203')"}));
  if(r && (r.vencida||r.perto)) out.push({ico:'Revisão', t:r.vencida?'Revisão vencida':'Revisão perto de vencer', d:r.vencida?'passou '+fmt(-r.falta,0)+' '+m.med:'faltam '+fmt(r.falta,0)+' '+m.med, go:"A.pg('21202')"});
  const l = abastDe(m.id), a = l[l.length-1], b = l[l.length-2];
  if(a && b && a.talhao && b.talhao && a.talhao!==b.talhao) out.push({ico:'Serviço', t:'Mudou de talhão', d:nomeTal(b.talhao)+' para '+nomeTal(a.talhao)+': serviço ou terreno diferente muda o consumo', go:"A.pg('21201')"});
  return out;
}
function motivoMaqHtml(m, c, r){
  const x = motivosMaq(m,c), ps = pistasMaq(m,r), qs = S.quebras.filter(q=>q.maquina===m.id && diasAte(q.data)>=-60), cq = qs.reduce((s,q)=>s+(q.custo||0),0);
  let h = '<div class="mv mq"><h3>'+(x&&!x.semPreco&&x.agora>x.antes*1.05?'Por que ficou mais cara de rodar?':x&&!x.semPreco&&x.agora<x.antes*0.95?'Por que ficou mais barata de rodar?':'O que está pesando nela')+'</h3>';
  if(!x) h += '<p>Lance pelo menos quatro abastecimentos para comparar com o costume dela.</p>';
  else if(x.semPreco) h += '<p>Sem o preço do diesel não dá para calcular em reais. <button type="button" class="linkbtn" onclick="A.pg(\'71102\')">Informar o preço</button></p>';
  else {
    const d = x.agora-x.antes, sig = Math.abs(d)>=x.antes*0.05, li = [[x.cons>0?'Gastou mais diesel':'Gastou menos diesel', x.cons, m.med==='km'?fmt(1/x.uC,1)+' km/L contra '+fmt(1/x.hC,1):fmt(x.uC,1)+' L/h contra '+fmt(x.hC,1)], [x.preco>0?'O diesel subiu':x.preco<0?'O diesel baixou':'Preço do diesel igual', x.preco, brl(x.pU)+' o litro contra '+brl(x.pA)]].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])), mx = Math.max(Math.abs(li[0][1]),1);
    const fora = sig ? li.filter(i=>Math.sign(i[1])===Math.sign(d))[0] : null;
    h += '<p class="mv-p">'+(fora?'<b>'+fora[0]+'.</b> ':'<b>Diesel no normal.</b> ')+'Rodar custa <b>'+brl(x.agora)+'</b> '+x.un+'; o costume é '+brl(x.antes)+'.</p>'+dobra('Ver cada causa em reais', '<div class="mv-b">'+li.map(i=>'<div class="'+(i[1]>0?'n':'p')+'"><span>'+i[0]+'<small>'+i[2]+'</small></span><i><u style="width:'+(Math.abs(i[1])/mx*50).toFixed(1)+'%"></u></i><b>'+(Math.abs(i[1])<0.005?'R$ 0,00':(i[1]>0?'+ ':'− ')+brl(Math.abs(i[1])))+'</b></div>').join('')+'</div>');
  }
  if(cq>0) h += '<p class="mv-t">Consertos nos últimos 60 dias: <b>'+brl0(cq)+'</b>'+(qs.some(q=>q.parada)?' e '+fmt(qs.reduce((s,q)=>s+(q.parada||0),0),0)+' h parada':'')+'</p>';
  return h+dobra('Ver o que foi registrado', htmlPistas(ps))+'<button type="button" class="btn sm" style="min-height:44px;align-self:flex-start" onclick="A.pg(\'21203\',{novo:true,maquina:\''+m.id+'\'})">+ Lançar quebra</button></div>';
}
