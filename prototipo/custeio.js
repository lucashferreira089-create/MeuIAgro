// =====================================================================
// MeuIAgro — CUSTO POR TALHÃO (módulo 71), COLHEITA (13) e USO DE INSUMO (12203)
//   Lançamentos  12203 Uso de insumo no talhão · 13201 Colheita
//                71201 Gasto direto do talhão
//   Manutenções  71101 Preço de venda por cultura · 71102 Preço de custo dos materiais
//   Relatórios   13301 Produtividade · 71301 Lucro por talhão
//
// Conta: lucro = colhido × preço de venda − custo
//   custo = insumos (uso 12203 + OS concluída + insumo do plantio)
//         + diesel lançado no talhão + gastos diretos (71201)
//         + rateio por hectare das despesas gerais do contas a pagar
// O rateio NÃO inclui as categorias de insumo e combustível: elas já entram
// pelo uso, e somar as duas coisas contaria a mesma despesa duas vezes.
// Material sem preço nunca vira zero calado: o talhão sai marcado "falta preço".
//
// Dados novos em S: usos, colheitas, gastosTal, precosVenda, custosMat
// =====================================================================

const MARGEM_BOA = 10;   // % da receita: a partir daqui é verde
const TIPOS_GASTO = ['Mão de obra','Serviço de máquina','Colheita e transporte','Arrendamento','Outros'];
const unProd = c => String((cult(c).unidadeProd)||'t/ha').split('/')[0] || 't';
const precoVenda = c => { const p = S.precosVenda.filter(x=>x.cultura===c && x.preco>0).pop(); return p ? p.preco : null; };
// preço de custo: média das notas (pelo que foi comprado); sem nota, o digitado na 71102
function precoCusto(id){
  let q = 0, v = 0;
  S.nfs.forEach(n => (n.itens||[]).forEach(it => { if(it.produtoId===id && it.qtd>0 && it.preco>0){ q += it.qtd; v += it.qtd*it.preco; } }));
  if(q>0) return {preco:v/q, de:'nota'};
  const c = S.custosMat.find(x=>x.id===id);
  return c && c.preco>0 ? {preco:c.preco, de:'digitado'} : null;
}
// categoria entra no rateio? "auto" = toda despesa, menos insumos e combustíveis
function rateia(id){
  const c = byId('categorias', id); if(!c) return true;
  if(c.tipo!=='saida') return false;
  if(c.rateio==='sim') return true; if(c.rateio==='nao') return false;
  return !/insumo|combust|semente|adubo|defensivo/i.test(c.nome);
}

// ================= Dados de demonstração =================
function seedCusto(d){
  d.usos = []; d.colheitas = []; d.gastosTal = []; d.precosVenda = []; d.custosMat = [];
  d.seq = Object.assign(d.seq||{}, {us:1, ch:1, gt:1});
  if(!ehBaseDemo(d)) return d;
  const P = n => isoPlus(today(), n);
  d.precosVenda = [
    {id:'PV1', cultura:'CAN', preco:140, obs:'Valor fictício de exemplo: troque pelo seu contrato'},
    {id:'PV2', cultura:'BAT', preco:1500, obs:'Valor fictício de exemplo'},
    {id:'PV3', cultura:'AMD', preco:80, obs:'Valor fictício de exemplo'}
  ];
  d.custosMat = [{id:'P1',preco:210},{id:'P2',preco:95},{id:'P3',preco:320},{id:'P5',preco:14},{id:'M6',preco:3250},{id:'M7',preco:190},{id:'M8',preco:6.1},{id:'M12',preco:260}];
  // [talhão, t/ha, adubo t/ha, tratos R$/ha, colheu tudo]
  [['T101',82,0.45,1150,true],['T106',68,0.5,1980,true],['T107',58,0.55,2350,true],['T112',88,0.4,1100,true],['T113',71,0.5,1900,true],['T119',77,0.45,1250,true],['T120',49,0.6,2400,true],['T129',74,0.45,1300,false]].forEach(([id, prod, adubo, tratos, fim], i) => {
    const t = d.talhoes.find(x=>x.id===id); if(!t) return;
    d.usos.push({id:d.seq.us++, data:P(-110+i*3), talhao:id, produtoId:'M6', qtd:+(t.area*adubo).toFixed(2), obs:'', exemplo:true});
    d.gastosTal.push({id:d.seq.gt++, data:P(-100+i*3), talhao:id, tipo:'Arrendamento', desc:'Terra (safra)', valor:Math.round(t.area*1900)});
    d.gastosTal.push({id:d.seq.gt++, data:P(-80+i*3), talhao:id, tipo:'Serviço de máquina', desc:'Tratos da soqueira', valor:Math.round(t.area*tratos)});
    const colhido = +(t.area*prod*(fim?1:0.4)).toFixed(1);
    d.colheitas.push({id:d.seq.ch++, data:P(-45+i*4), talhao:id, qtd:colhido, final:fim, ticket:'', obs:''});
    d.gastosTal.push({id:d.seq.gt++, data:P(-44+i*4), talhao:id, tipo:'Colheita e transporte', desc:'Corte, carregamento e transporte', valor:Math.round(colhido*48)});
  });
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedCusto(_seed()); }; }
if(!S.usos){ seedCusto(S); save(); }
Object.assign(SEQ_POS, {us:'usos', ch:'colheitas', gt:'gastosTal'});

// ================= Páginas =================
PAGES.push(
  {pg:'12203', n:'Uso de insumo no talhão', view:'vUso'},
  {pg:'13201', n:'Colheita', view:'vColheita'},
  {pg:'13301', n:'Relatório de produtividade', view:'rProdutividade'},
  {pg:'71101', n:'Preço de venda por cultura', crud:'precosVenda'},
  {pg:'71102', n:'Preço de custo dos materiais', view:'vCustosMat'},
  {pg:'71201', n:'Gasto direto do talhão', view:'vGasto'},
  {pg:'71301', n:'Lucro por talhão', view:'rLucro'}
);
CRUD.precosVenda = {title:'Preço de venda', label:o=>cult(o.cultura).nome, cols:['cultura','preco','obs'], fields:[
  {k:'cultura', l:'Cultura', t:'ref', ref:'culturas', req:true},
  {k:'preco', l:'Preço por unidade (R$)', t:'number', req:true, h:'Por tonelada ou saca, conforme a unidade da cultura'},
  {k:'obs', l:'Observação', t:'text', wide:true, ph:'Ex.: contrato com a cerealista'}],
  validar:(d, edit) => S.precosVenda.some(p=>p.id!==edit && p.cultura===d.cultura) ? 'Esta cultura já tem preço. Abra e altere o que existe.' : !(numIn(d.preco)>0) ? 'O preço precisa ser maior que zero.' : ''};
CRUD.categorias.fields.push({k:'rateio', l:'Dividir entre os talhões (custo por hectare)', t:'opt', opts:[['sim','Sim'],['nao','Não']], h:'Em branco: entram todas as despesas, menos insumos e combustíveis, que já contam pelo uso'});
Object.assign(REFS_EXTRA, {precosVenda:[]});
REFS_EXTRA.talhoes = REFS_EXTRA.talhoes.concat([['usos','talhao'],['colheitas','talhao'],['gastosTal','talhao']]);
REFS_EXTRA.produtos = REFS_EXTRA.produtos.concat([['usos','produtoId']]);
Object.assign(REF_NOME, {usos:'Uso de insumo', colheitas:'Colheita', gastosTal:'Gasto do talhão'});

// ================= Contas =================
function baseCusto(){
  const s = byId('safras', safraAtual()) || {inicio:'0000-01-01', fim:'9999-12-31'}, na = dt => dt && dt>=s.inicio && dt<=s.fim;
  const ts = S.talhoes.filter(t => t.safra===s.id && !t.viveiro), ha = ts.reduce((x,t)=>x+(+t.area||0),0);
  const itens = {}, falta = {};
  ts.forEach(t => { itens[t.id] = {insumos:0, diesel:0, gastos:0, consertos:0, det:[]}; falta[t.id] = new Set(); });
  const mat = (tid, pid, qtd, campo, data, ref) => {
    if(!itens[tid] || !na(data) || !(qtd>0)) return;
    const c = precoCusto(pid), p = prod(pid)||{nome:'Material', un:''};
    if(!c) falta[tid].add(pid);
    const v = c ? qtd*c.preco : 0; itens[tid][campo] += v;
    itens[tid].det.push({data, desc:p.nome+' · '+fmt(qtd,2)+' '+p.un, ref, v:c?v:null});
  };
  S.usos.forEach(u => mat(u.talhao, u.produtoId, u.qtd, 'insumos', u.data, code('UI',u.id)));
  S.os.filter(o=>o.status==='Concluída').forEach(o => (o.talhoes||[]).forEach(x => mat(x.id, o.produtoId, x.qtd, 'insumos', o.concluidaEm||o.criadaEm, code('OS',o.id))));
  S.plantios.filter(p=>p.insumo).forEach(p => mat(p.talhao, p.insumo.produtoId, p.insumo.qtd, 'insumos', p.data, code('PL',p.id)));
  let dieselGeral = 0, dieselSemPreco = false;
  S.abast.filter(a=>na(a.data)).forEach(a => {
    const c = a.valor>0 ? null : precoCusto(a.produtoId), v = a.valor>0 ? a.valor : c ? a.litros*c.preco : null;
    if(itens[a.talhao]){
      if(v==null) falta[a.talhao].add(a.produtoId);
      itens[a.talhao].diesel += v||0; itens[a.talhao].det.push({data:a.data, desc:'Diesel '+maq(a.maquina).nome+' · '+fmt(a.litros,1)+' L', ref:code('AB',a.id), v});
    } else { dieselGeral += v||0; if(v==null) dieselSemPreco = true; }
  });
  S.gastosTal.filter(g=>na(g.data)).forEach(g => { if(!itens[g.talhao]) return; itens[g.talhao].gastos += g.valor; itens[g.talhao].det.push({data:g.data, desc:g.tipo+(g.desc?' · '+g.desc:''), ref:code('GT',g.id), v:g.valor}); });
  (S.quebras||[]).filter(q=>q.custo>0 && q.talhao && na(q.data)).forEach(q => { if(!itens[q.talhao]) return; itens[q.talhao].consertos += q.custo; itens[q.talhao].det.push({data:q.data, desc:'Conserto '+maq(q.maquina).nome+' · '+q.causa, ref:code('QB',q.id), v:q.custo}); });
  const gerais = S.titulos.filter(t => t.tipo==='pagar' && na(t.venc) && t.venc<=today() && rateia(t.categoria)).reduce((x,t)=>x+(t.baixa?t.baixa.valor:t.valor),0);
  return {s, ts, ha, itens, falta, gerais, dieselGeral, dieselSemPreco, rateioHa: ha ? (gerais+dieselGeral)/ha : 0, na};
}
function resultadoTalhao(t, B){
  const it = B.itens[t.id], ch = S.colheitas.filter(c=>c.talhao===t.id && B.na(c.data)), qtd = ch.reduce((x,c)=>x+c.qtd,0), fim = ch.some(c=>c.final);
  const rateio = B.rateioHa*t.area, custo = it.insumos+it.diesel+it.gastos+it.consertos+rateio, preco = precoVenda(t.cultura);
  const receita = preco!=null ? qtd*preco : null, lucro = receita!=null ? receita-custo : null, falta = [...B.falta[t.id]];
  let st = !qtd ? 'andamento' : !fim ? 'colhendo' : preco==null || falta.length ? 'falta' : lucro<0 ? 'vermelho' : lucro/receita*100 < MARGEM_BOA ? 'amarelo' : 'verde';
  return {t, it, na:B.na, qtd, fim, rateio, custo, custoHa:custo/t.area, preco, receita, lucro, lucroHa:lucro==null?null:lucro/t.area, prodHa:qtd/t.area, empate: fim && qtd ? custo/qtd : null, falta, st, lancou: it.det.length>0};
}
function resultados(){ const B = baseCusto(); return {B, l:B.ts.map(t=>resultadoTalhao(t,B))}; }
const ST_LUCRO = {verde:['b-ok','Lucro'], amarelo:['b-warn','Margem apertada'], vermelho:['b-red','Prejuízo'], falta:['b-grey','Falta preço'], colhendo:['b-blue','Colhendo'], andamento:['b-grey','Em andamento']};
const lucroBadge = st => '<span class="badge '+ST_LUCRO[st][0]+'">'+ST_LUCRO[st][1]+'</span>';
// ================= Estado e ações =================
Object.assign(ui, {us:null, ch:null, gt:null, cuMsg:'', cuDel:'', luc:{faz:'', cult:'', st:'', id:null}, cmQ:''});
{ const _go = A.go;
  A.go = function(r, opts={}){
    const t = opts.talhao||'';
    if(r==='p12203') ui.us = opts.novo ? {data:today(), talhao:t, produtoId:'', qtd:'', dose:'', obs:'', err:''} : null;
    if(r==='p13201') ui.ch = opts.novo ? {data:today(), talhao:t, qtd:'', final:false, ticket:'', obs:'', err:''} : null;
    if(r==='p71201') ui.gt = opts.novo ? {data:today(), talhao:t, tipo:'', desc:'', valor:'', err:''} : null;
    if(r==='p71301') ui.luc = Object.assign({}, ui.luc, {id:opts.id||null}, opts.st!==undefined?{st:opts.st, faz:'', cult:''}:{});
    if(['p12203','p13201','p71201','p71102'].includes(r)){ ui.cuMsg = opts.msg||''; ui.cuDel = ''; }
    return _go.call(A, r, opts);
  };
}
const ultimosInsumos = () => [...new Set(S.usos.slice().reverse().map(u=>u.produtoId))].filter(id=>prod(id)).slice(0,4);
Object.assign(A, {
  usSet(k, v, re){ const f = ui.us; f[k] = v; f.err=''; if(k==='dose'){ const t = tal(f.talhao), d = pnum(v); if(t && d>0){ f.qtd = vin(+(d*t.area).toFixed(3)); const e = $('usQtd'); if(e) e.value = f.qtd; } } if(re) render(); },
  usSalvar(outro){
    const f = ui.us, t = tal(f.talhao), p = prod(f.produtoId), q = pnum(f.qtd);
    const erro = x => { f.err = x; render(); window.scrollTo(0,0); };
    if(!t) return erro('Escolha o talhão.');
    if(!p) return erro('Escolha o que foi usado.');
    if(!(q>0)) return erro('Digite a quantidade usada.');
    if(!f.data || f.data>today()) return erro('Confira a data.');
    if(q > disp(p)+0.0001) return erro('No estoque só tem '+fmt(disp(p),2)+' '+p.un+' de '+p.nome+' livre. Confira a quantidade ou lance a entrada antes.');
    const n = {id:proxNum('us'), data:f.data, talhao:t.id, produtoId:p.id, qtd:q, obs:String(f.obs).trim()};
    S.usos.push(n); p.saldo = +(p.saldo - q).toFixed(3); S.movs.push({data:n.data, produtoId:p.id, tipo:'Saída (uso no talhão)', qtd:q, ref:code('UI',n.id)+' · '+t.nome}); save();
    const msg = fmt(q,2)+' '+p.un+' de '+p.nome+' lançados no '+t.nome+'.';
    if(outro){ A.pg('12203', {novo:true, talhao:t.id, msg}); ui.us.data = n.data; render(); } else A.pg('12203', {msg});
  },
  usExcluir(id){
    if(ui.cuDel!=='us'+id){ ui.cuDel = 'us'+id; return render(); }
    const n = S.usos.find(x=>x.id===id), p = prod(n.produtoId);
    // os exemplos da demonstração não deram baixa, então também não voltam
    if(p && !n.exemplo){ p.saldo = +(p.saldo + n.qtd).toFixed(3); S.movs.push({data:today(), produtoId:p.id, tipo:'Estorno (uso no talhão)', qtd:n.qtd, ref:code('UI',id)}); }
    S.usos = S.usos.filter(x=>x.id!==id); save(); A.pg('12203', {msg:'Lançamento excluído.'+(p && !n.exemplo?' O material voltou para o estoque.':'')});
  },
  chSet(k, v, re){ ui.ch[k] = v; ui.ch.err=''; if(re) render(); else A.chPrev(); },
  chPrev(){ const e = $('chPrev'); if(e) e.innerHTML = chPrevTxt(); },
  chSalvar(){
    const f = ui.ch, t = tal(f.talhao), q = pnum(f.qtd);
    const erro = x => { f.err = x; render(); window.scrollTo(0,0); };
    if(!t) return erro('Escolha o talhão.');
    if(!(q>0)) return erro('Digite quanto foi colhido.');
    if(!f.data || f.data>today()) return erro('Confira a data.');
    S.colheitas.push({id:proxNum('ch'), data:f.data, talhao:t.id, qtd:q, final:!!f.final, ticket:String(f.ticket).trim(), obs:String(f.obs).trim()});
    if(f.final) t.situacao = 'Colhido'; else if(t.situacao!=='Colhido') t.situacao = 'Em colheita';
    save(); A.pg('13201', {msg:fmt(q,2)+' '+unProd(t.cultura)+' colhidas no '+t.nome+'.'+(f.final?' Talhão encerrado: o lucro já aparece na pág. 71301.':'')});
  },
  chExcluir(id){ if(ui.cuDel!=='ch'+id){ ui.cuDel = 'ch'+id; return render(); } const n = S.colheitas.find(x=>x.id===id); S.colheitas = S.colheitas.filter(x=>x.id!==id); const t = tal(n.talhao), r = S.colheitas.filter(x=>x.talhao===n.talhao); if(t) t.situacao = r.some(x=>x.final) ? 'Colhido' : r.length ? 'Em colheita' : 'Pronto para colheita'; save(); A.pg('13201', {msg:'Colheita excluída.'}); },
  gtSet(k, v, re){ ui.gt[k] = v; ui.gt.err=''; if(re) render(); },
  gtSalvar(){
    const f = ui.gt, t = tal(f.talhao), v = pnum(f.valor);
    const erro = x => { f.err = x; render(); window.scrollTo(0,0); };
    if(!t) return erro('Escolha o talhão.');
    if(!f.tipo) return erro('Escolha o tipo de gasto.');
    if(!(v>0)) return erro('Digite o valor.');
    if(!f.data || f.data>today()) return erro('Confira a data.');
    S.gastosTal.push({id:proxNum('gt'), data:f.data, talhao:t.id, tipo:f.tipo, desc:String(f.desc).trim(), valor:+v.toFixed(2)}); save();
    A.pg('71201', {msg:brl(v)+' lançados no '+t.nome+'.'});
  },
  gtExcluir(id){ if(ui.cuDel!=='gt'+id){ ui.cuDel = 'gt'+id; return render(); } S.gastosTal = S.gastosTal.filter(x=>x.id!==id); save(); A.pg('71201', {msg:'Gasto excluído.'}); },
  cmPreco(id, v){
    const n = pnum(v), c = S.custosMat.find(x=>x.id===id);
    if(String(v).trim()===''){ S.custosMat = S.custosMat.filter(x=>x.id!==id); ui.cuMsg = 'Preço apagado.'; }
    else if(!(n>0)) ui.cuMsg = 'Preço inválido: nada foi mudado.';
    else { if(c) c.preco = n; else S.custosMat.push({id, preco:n}); ui.cuMsg = 'Preço de '+prod(id).nome+' salvo.'; }
    save(); render();
  },
  lucF(k, v){ ui.luc[k] = v; render(); },
  lucCSV(){
    const n = v => v==null ? '' : String(+v.toFixed(2)).replace('.',','), {l} = resultados();
    baixarCSV('lucro-por-talhao.csv', [['Talhão','Cultura','Área (ha)','Colhido','Unidade','Produção/ha','Insumos (R$)','Diesel (R$)','Gastos diretos (R$)','Consertos (R$)','Rateio geral (R$)','Custo total (R$)','Custo/ha (R$)','Receita (R$)','Lucro (R$)','Lucro/ha (R$)','Preço de empate (R$)','Situação','Principal motivo']].concat(
      lucFiltra(l).map(r => [r.t.nome, cult(r.t.cultura).nome, n(r.t.area), n(r.qtd), unProd(r.t.cultura), n(r.prodHa), n(r.it.insumos), n(r.it.diesel), n(r.it.gastos), n(r.it.consertos), n(r.rateio), n(r.custo), n(r.custoHa), r.qtd?n(r.receita):'', r.fim?n(r.lucro):'', r.fim?n(r.lucroHa):'', n(r.empate), ST_LUCRO[r.st][1], motivoCurto(r,l)])));
  }
});
function baixarCSV(nome, linhas){
  // aspas em tudo; texto que começa com = + - @ ganha apóstrofo para o Excel não tratar como fórmula
  const cel = c => { let s = String(c==null?'':c); if(/^[=+@\-]/.test(s) && !/^-?[\d,]+$/.test(s)) s = "'"+s; return '"'+s.replace(/"/g,'""')+'"'; };
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff'+linhas.map(l=>l.map(cel).join(';')).join('\r\n')], {type:'text/csv;charset=utf-8'}));
  a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 2000);
}

// ================= Telas de lançamento =================
const cabNovo = (P, t) => subCrumb(P,'Novo')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+t+'</h1></div><button class="btn" onclick="A.pg(\''+P.pg+'\')">Cancelar</button></div>';
const talSafra = () => S.talhoes.filter(t=>t.safra===safraAtual() && !t.viveiro);
const escTal = (sel, fn, info) => '<div class="f"><span>Qual talhão?</span>'+talhaoCards(sel, fn, {lista:talSafra(), semBarra:true, info:info||(()=>'')})+'</div>';
const btnDel = (tp, id, fn) => '<button class="btn sm'+(ui.cuDel===tp+id?' danger':'')+'" style="align-self:flex-end" onclick="A.'+fn+'('+id+')">'+(ui.cuDel===tp+id?'Confirmar exclusão':'Excluir')+'</button>';
const recentes = l => l.slice().sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:b.id-a.id).slice(0,40);
const nomeTal = id => (tal(id)||{nome:'—'}).nome;

function vUso(P){
  const f = ui.us;
  if(!f){
    let h = pageHead(P, 'O que saiu do estoque e em qual talhão foi usado. É isso que mostra onde o dinheiro foi gasto.', '<button class="btn pri" onclick="A.pg(\'12203\',{novo:true})">+ Lançar uso</button>')+msgOk(ui.cuMsg);
    return h+(S.usos.length ? '<div class="lista">'+recentes(S.usos).map(u=>{ const p = prod(u.produtoId)||{nome:'—',un:''}; return '<div class="linha"><span class="l1 mut">'+code('UI',u.id)+' · '+dbr(u.data)+'</span><span class="l2"><b>'+esc(p.nome)+'</b><b>'+fmt(u.qtd,2)+' '+esc(p.un)+'</b></span><span class="l3"><span>'+esc(nomeTal(u.talhao))+'</span></span>'+btnDel('us',u.id,'usExcluir')+'</div>'; }).join('')+'</div>' : '<div class="card empty">Nenhum uso lançado.</div>');
  }
  const t = tal(f.talhao), p = prod(f.produtoId), ult = ultimosInsumos(), l = S.produtos.filter(x=>grupo(x.grupo) && grupo(x.grupo).fam!=='04' && grupo(x.grupo).fam!=='05');
  let h = cabNovo(P,'Usar insumo')+msgOk(ui.cuMsg)+'<div class="card stack form-campo">'+errBox(f.err)+'<div class="f"><span>Quando foi?</span>'+chipsData(f.data,'A.usSet')+'</div>'+escTal(f.talhao,'A.usSet');
  if(t){
    h += '<div class="f"><span>O que foi usado?</span>'+(ult.length?'<div class="chips">'+ult.map(id=>'<button type="button" class="chip'+(f.produtoId===id?' on':'')+'" aria-pressed="'+(f.produtoId===id)+'" onclick="A.usSet(\'produtoId\',\''+id+'\',true)">'+esc(prod(id).nome)+'<small>tem '+fmt(disp(prod(id)),2)+' '+esc(prod(id).un)+'</small></button>').join('')+'</div>':'')+
      '<label class="sr" for="usMat">Material</label><select id="usMat" class="i" onchange="A.usSet(\'produtoId\',this.value,true)"><option value="">Escolher no estoque…</option>'+l.map(x=>'<option value="'+x.id+'" '+(f.produtoId===x.id?'selected':'')+'>'+esc(x.nome)+' · tem '+fmt(disp(x),2)+' '+esc(x.un)+'</option>').join('')+'</select></div>';
    if(p) h += '<div class="formgrid"><label class="f"><span>Total usado ('+esc(p.un)+')</span><input id="usQtd" class="i big-in" inputmode="decimal" value="'+esc(f.qtd)+'" oninput="A.usSet(\'qtd\',this.value)" placeholder="0"></label><label class="f"><span>ou dose por hectare <span class="h">calcula o total para '+fmt(t.area,2)+' ha</span></span><input class="i" inputmode="decimal" value="'+esc(f.dose)+'" oninput="A.usSet(\'dose\',this.value)" placeholder="0"></label></div>'+
      (grupo(p.grupo).fam==='01'?'<div class="note n-warn">Defensivo recomendado pelo agrônomo já dá baixa quando a <a href="#p12201" onclick="event.preventDefault();A.pg(\'12201\')">ordem de serviço</a> é concluída. Não lance aqui de novo.</div>':'');
  }
  return h+acaoFixa('<button class="btn" onclick="A.usSalvar(true)" '+(p&&t?'':'disabled')+'>Salvar e lançar outro</button><button class="btn pri" onclick="A.usSalvar()" '+(p&&t?'':'disabled')+'>Salvar</button>')+'</div>';
}
function chPrevTxt(){
  const f = ui.ch, t = tal(f.talhao), q = pnum(f.qtd); if(!t || !(q>0)) return '';
  const ja = S.colheitas.filter(c=>c.talhao===t.id && baseNa(c.data)).reduce((s,c)=>s+c.qtd,0);
  return '<div class="note n-info">Total do talhão: '+fmt(ja+q,2)+' '+unProd(t.cultura)+' em '+fmt(t.area,2)+' ha = <b>'+fmt((ja+q)/t.area,1)+' '+unProd(t.cultura)+'/ha</b></div>';
}
const baseNa = d => { const s = byId('safras', safraAtual()); return !s || (d>=s.inicio && d<=s.fim); };
function vColheita(P){
  const f = ui.ch;
  if(!f){
    let h = pageHead(P, 'Lance por viagem, por dia ou o total. No último lançamento, marque que o talhão terminou.', '<button class="btn pri" onclick="A.pg(\'13201\',{novo:true})">+ Lançar colheita</button>')+msgOk(ui.cuMsg);
    return h+(S.colheitas.length ? '<div class="lista">'+recentes(S.colheitas).map(c=>{ const t = tal(c.talhao)||{}; return '<div class="linha"><span class="l1 mut">'+code('CH',c.id)+' · '+dbr(c.data)+(c.ticket?' · ticket '+esc(c.ticket):'')+'</span><span class="l2"><b>'+esc(nomeTal(c.talhao))+'</b><b>'+fmt(c.qtd,2)+' '+unProd(t.cultura)+'</b></span><span class="l3"><span>'+esc(cult(t.cultura).nome)+'</span>'+(c.final?'<span class="badge b-ok">Terminou</span>':'<span class="badge b-blue">Parcial</span>')+'</span>'+btnDel('ch',c.id,'chExcluir')+'</div>'; }).join('')+'</div>' : '<div class="card empty">Nenhuma colheita lançada.</div>');
  }
  const t = tal(f.talhao);
  let h = cabNovo(P,'Lançar colheita')+'<div class="card stack form-campo">'+errBox(f.err)+'<div class="f"><span>Quando foi?</span>'+chipsData(f.data,'A.chSet')+'</div>'+escTal(f.talhao,'A.chSet',x=>esc(x.situacao||''));
  if(t) h += '<div class="formgrid"><label class="f"><span>Quanto colheu? ('+unProd(t.cultura)+')</span><input class="i big-in" inputmode="decimal" value="'+esc(f.qtd)+'" oninput="A.chSet(\'qtd\',this.value)" placeholder="0"></label><label class="f"><span>Nº do ticket <span class="h">Opcional</span></span><input class="i" value="'+esc(f.ticket)+'" oninput="A.chSet(\'ticket\',this.value)"></label><div class="wide" id="chPrev">'+chPrevTxt()+'</div></div>'+
    '<label class="f" style="flex-direction:row;align-items:center;gap:10px;min-height:44px"><input type="checkbox" '+(f.final?'checked':'')+' onchange="A.chSet(\'final\',this.checked)" style="width:24px;height:24px;accent-color:var(--g)">Terminou a colheita deste talhão</label>';
  return h+acaoFixa('<button class="btn pri" onclick="A.chSalvar()" '+(t?'':'disabled')+'>Salvar colheita</button>')+'</div>';
}
function vGasto(P){
  const f = ui.gt;
  if(!f){
    let h = pageHead(P, 'Gasto que é de um talhão só: diária, serviço de máquina de terceiro, frete, arrendamento.', '<button class="btn pri" onclick="A.pg(\'71201\',{novo:true})">+ Lançar gasto</button>')+msgOk(ui.cuMsg)+
      '<div class="note n-info" style="margin-bottom:14px">Este lançamento serve só para o custo do talhão; não cria conta a pagar. Se a mesma despesa também estiver no contas a pagar, use lá uma categoria marcada para <b>não</b> dividir entre os talhões (pág. 41102), senão ela conta duas vezes.</div>';
    return h+(S.gastosTal.length ? '<div class="lista">'+recentes(S.gastosTal).map(g=>'<div class="linha"><span class="l1 mut">'+code('GT',g.id)+' · '+dbr(g.data)+'</span><span class="l2"><b>'+esc(g.tipo)+(g.desc?' · '+esc(g.desc):'')+'</b><b>'+brl(g.valor)+'</b></span><span class="l3"><span>'+esc(nomeTal(g.talhao))+'</span></span>'+btnDel('gt',g.id,'gtExcluir')+'</div>').join('')+'</div>' : '<div class="card empty">Nenhum gasto lançado.</div>');
  }
  let h = cabNovo(P,'Gasto do talhão')+'<div class="card stack form-campo">'+errBox(f.err)+'<div class="f"><span>Quando foi?</span>'+chipsData(f.data,'A.gtSet')+'</div>'+escTal(f.talhao,'A.gtSet');
  if(tal(f.talhao)) h += '<div class="f"><span>Que gasto é?</span><div class="chips">'+TIPOS_GASTO.map(x=>'<button type="button" class="chip'+(f.tipo===x?' on':'')+'" aria-pressed="'+(f.tipo===x)+'" onclick="A.gtSet(\'tipo\',\''+x+'\',true)">'+x+'</button>').join('')+'</div></div><div class="formgrid"><label class="f"><span>Valor (R$)</span><input class="i big-in" inputmode="decimal" value="'+esc(f.valor)+'" oninput="A.gtSet(\'valor\',this.value)" placeholder="0,00"></label><label class="f"><span>Descrição <span class="h">Opcional</span></span><input class="i" value="'+esc(f.desc)+'" oninput="A.gtSet(\'desc\',this.value)" placeholder="Ex.: 4 diárias"></label></div>';
  return h+acaoFixa('<button class="btn pri" onclick="A.gtSalvar()" '+(tal(f.talhao)?'':'disabled')+'>Salvar gasto</button>')+'</div>';
}
function vCustosMat(P){
  return pageHead(P, 'O preço sai sozinho da média das notas fiscais. Digite só o que ainda não tem nota no sistema.')+msgOk(ui.cuMsg)+'<div class="card"><div class="tbox"><table><thead><tr><th>Material</th><th>Un.</th><th class="n">Pela nota</th><th>Preço digitado (R$)</th><th></th></tr></thead><tbody>'+S.produtos.map(p => { const c = precoCusto(p.id), m = S.custosMat.find(x=>x.id===p.id);
    return '<tr><td><b>'+esc(p.nome)+'</b><br><span class="code">'+esc(p.codigo)+'</span></td><td>'+esc(p.un)+'</td><td class="n">'+(c&&c.de==='nota'?brl(c.preco):'—')+'</td><td><input class="i" style="width:130px" inputmode="decimal" aria-label="Preço de '+esc(p.nome)+'" value="'+(m?vin(m.preco):'')+'" onchange="A.cmPreco(\''+p.id+'\',this.value)"></td><td>'+(c?'<span class="badge b-ok">'+(c.de==='nota'?'Vale a nota':'Vale o digitado')+'</span>':'<span class="badge b-warn">Sem preço</span>')+'</td></tr>'; }).join('')+'</tbody></table></div></div>';
}

// ================= Relatórios =================
function lucFiltra(l){
  const f = ui.luc;
  return l.filter(r => (!f.faz || r.t.prop===f.faz) && (!f.cult || r.t.cultura===f.cult) && (!f.st || (f.st==='colhidos' ? r.fim : r.st===f.st)))
    .sort((a,b) => (b.fim-a.fim) || (a.fim ? (a.lucroHa==null?1e9:a.lucroHa)-(b.lucroHa==null?1e9:b.lucroHa) : b.custoHa-a.custoHa));
}
function rLucro(P){
  const {B, l} = resultados();
  if(ui.luc.id) return vLucroTal(P, l.find(r=>r.t.id===ui.luc.id), l, B);
  const f = ui.luc, v = lucFiltra(l), ok = v.filter(r=>['verde','amarelo','vermelho'].includes(r.st)), tot = ok.reduce((s,r)=>s+r.lucro,0), neg = ok.filter(r=>r.lucro<0), n = st => v.filter(r=>r.st===st).length;
  const sel = (k,t,ops) => '<label class="f">'+t+'<select class="i" onchange="A.lucF(\''+k+'\',this.value)">'+ops.map(o=>'<option value="'+o[0]+'" '+(f[k]===o[0]?'selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>';
  let h = pageHead(P, 'Safra '+esc(B.s.codigo||'')+': o que cada talhão deu depois de pagar tudo. Toque no talhão para ver o motivo e a conta.', '<button class="btn" onclick="A.lucCSV()">Baixar para Excel (CSV)</button>');
  h += '<div class="grid4" style="margin-bottom:14px"><div class="card mini destaque"><span>Resultado dos já colhidos</span><b>'+brl0(tot)+'</b><small>'+ok.length+' talhão(ões)</small></div><div class="card mini'+(neg.length?' alerta-red':'')+'"><span>Prejuízo encontrado</span><b>'+brl0(neg.reduce((s,r)=>s+r.lucro,0))+'</b><small>'+neg.length+' talhão(ões)</small></div><div class="card mini so-web"><span>Lucro · apertado · prejuízo</span><b>'+n('verde')+' · '+n('amarelo')+' · '+n('vermelho')+'</b><small>apertado: margem abaixo de '+MARGEM_BOA+'%</small></div><div class="card mini so-web"><span>Despesas gerais por hectare</span><b>'+brl(B.rateioHa)+'</b><small>divididas em '+fmt(B.ha,0)+' ha</small></div></div>';
  h += dobra('Filtrar', '<div class="card" style="margin-bottom:14px"><div class="filters" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">'+sel('faz','Fazenda',[['','Todas']].concat(S.propriedades.filter(p=>B.ts.some(t=>t.prop===p.id)).map(p=>[p.id,p.nome])))+sel('cult','Cultura',[['','Todas']].concat(S.culturas.map(c=>[c.id,c.nome])))+sel('st','Situação',[['','Todas'],['colhidos','Só os colhidos']].concat(Object.keys(ST_LUCRO).map(k=>[k,ST_LUCRO[k][1]])))+'</div></div>');
  if(n('falta')) h += '<div class="note n-warn" style="margin-bottom:14px">'+n('falta')+' talhão(ões) sem resultado porque falta preço. Preencha na <a href="#p71101" onclick="event.preventDefault();A.pg(\'71101\')">pág. 71101</a> (venda) ou <a href="#p71102" onclick="event.preventDefault();A.pg(\'71102\')">71102</a> (materiais).</div>';
  if(!v.length) return h+'<div class="card empty">Nenhum talhão neste filtro.</div>';
  h += '<div class="lucro-tab card"><div class="tbox"><table><thead><tr><th>Talhão</th><th>Situação</th><th class="n">Produção/ha</th><th class="n">Custo/ha</th><th class="n">Lucro/ha</th><th class="n">Lucro total</th><th class="n">Empata com</th></tr></thead><tbody>'+v.map(r=>'<tr class="click" onclick="A.pg(\'71301\',{id:\''+r.t.id+'\'})"><td><button class="linkbtn" style="text-align:left"><b>'+esc(r.t.nome)+'</b></button><br><span class="mut" style="font-size:13px">'+esc(cult(r.t.cultura).nome)+' · '+fmt(r.t.area,1)+' ha</span>'+(motivoCurto(r,l)?'<br><span class="mv-c">'+esc(motivoCurto(r,l))+'</span>':'')+'</td><td>'+lucroBadge(r.st)+'</td><td class="n">'+(r.qtd?fmt(r.prodHa,1)+' '+unProd(r.t.cultura):'—')+'</td><td class="n">'+brl0(r.custoHa)+'</td><td class="n"><b class="'+(r.lucro<0?'neg':'pos')+'">'+(r.fim && r.lucroHa!=null?brl0(r.lucroHa):'—')+'</b></td><td class="n">'+(r.fim && r.lucro!=null?brl0(r.lucro):'—')+'</td><td class="n">'+(r.empate!=null?brl(r.empate)+'/'+unProd(r.t.cultura):'—')+'</td></tr>').join('')+'</tbody></table></div></div>';
  const cartao = r=>'<button class="linha luc-'+r.st+'" onclick="A.pg(\'71301\',{id:\''+r.t.id+'\'})"><span class="l2"><b>'+esc(r.t.nome)+'</b>'+lucroBadge(r.st)+'</span><span class="l2"><span class="mut">'+(r.fim?'Lucro por ha':'Custo até agora/ha')+'</span><b class="'+(r.fim&&r.lucro<0?'neg':'')+'">'+(r.fim?(r.lucroHa!=null?brl0(r.lucroHa):'—'):brl0(r.custoHa))+'</b></span>'+(motivoCurto(r,l)?'<span class="mv-c">'+esc(motivoCurto(r,l))+'</span>':'')+'</button>';
  const colh = v.filter(r=>r.qtd>0), nao = v.filter(r=>!r.qtd);
  h += '<div class="lucro-cards"><div class="lista">'+colh.map(cartao).join('')+'</div>'+(nao.length?(colh.length?dobra('Ainda não colhidos ('+nao.length+')', '<div class="lista">'+nao.map(cartao).join('')+'</div>'):'<div class="lista">'+nao.map(cartao).join('')+'</div>'):'')+'</div>';
  return h;
}
function vLucroTal(P, r, l, B){
  if(!r) return '<div class="card empty">Talhão não encontrado nesta safra.</div>';
  const un = unProd(r.t.cultura), lin = (a,b,c) => '<div class="venc-l"><span>'+a+'</span><span class="n '+(c||'')+'">'+b+'</span></div>';
  let h = subCrumb(P, r.t.nome)+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+esc(r.t.nome)+'</h1><p>'+esc(cult(r.t.cultura).nome)+' · '+fmt(r.t.area,2)+' ha · '+lucroBadge(r.st)+'</p></div><button class="btn" onclick="A.pg(\'71301\')">Voltar</button></div>';
  h += '<div class="grid3 res3" style="margin-bottom:14px"><div class="card mini"><span>'+(r.fim?'Lucro por hectare':'Custo até agora por hectare')+'</span><b class="'+(r.fim&&r.lucro<0?'neg':'')+'">'+(r.fim?(r.lucroHa==null?'—':brl(r.lucroHa)):brl(r.custoHa))+'</b></div><div class="card mini"><span>Produção</span><b>'+(r.qtd?fmt(r.prodHa,1)+' '+un+'/ha':'—')+'</b><small>'+(r.qtd?fmt(r.qtd,1)+' '+un+(r.fim?' no total':' até agora'):'ainda não colhido')+'</small></div><div class="card mini"><span>Empata vendendo a</span><b>'+(r.empate!=null?brl(r.empate):'—')+'</b><small>'+(r.preco!=null?'preço usado: '+brl(r.preco)+'/'+un:'sem preço de venda')+'</small></div></div>';
  if(r.falta.length) h += '<div class="note n-warn" style="margin-bottom:14px"><b>Custo incompleto.</b> Falta o preço de: '+esc(r.falta.map(id=>(prod(id)||{nome:'combustível'}).nome).join(', '))+'. <button class="linkbtn" onclick="A.pg(\'71102\')">Preencher</button></div>';
  h += blocoMotivo(r,l);
  const ct = '<div class="card"><h2 style="font-size:18px;margin-bottom:8px">A conta</h2>'+lin('Vendeu'+(r.qtd&&r.preco!=null?' · '+fmt(r.qtd,1)+' '+un+' × '+brl(r.preco):''), r.qtd&&r.receita!=null?brl(r.receita):'—')+lin('Insumos','− '+brl(r.it.insumos))+lin('Diesel','− '+brl(r.it.diesel))+lin('Gastos do talhão','− '+brl(r.it.gastos))+(r.it.consertos?lin('Consertos de máquina','− '+brl(r.it.consertos)):'')+lin('Parte das despesas gerais','− '+brl(r.rateio))+lin('<b>'+(!r.fim?'Gasto até agora':r.lucro<0?'Prejuízo':'Sobrou')+'</b>','<b>'+(r.fim?(r.lucro==null?'—':brl(r.lucro)):brl(r.custo))+'</b>', r.fim&&r.lucro<0?'neg':'')+'</div>';
  const lc = '<div class="card"><h2 style="font-size:18px;margin-bottom:8px">O que foi lançado</h2>'+(r.it.det.length?r.it.det.slice().sort((a,b)=>a.data<b.data?1:-1).map(d=>lin('<span class="mut">'+dbr(d.data)+' · '+d.ref+'</span><br>'+esc(d.desc), d.v==null?'<span class="badge b-warn">sem preço</span>':brl(d.v))).join(''):'<p class="mut">Nada lançado neste talhão ainda.</p>')+'</div>';
  h += '<div class="grid2 dob-g">'+dobra('Ver a conta', ct)+dobra('Ver o que foi lançado', lc)+'</div>';
  return h+'<div class="row" style="margin-top:14px"><button class="btn" onclick="A.pg(\'12203\',{novo:true,talhao:\''+r.t.id+'\'})">+ Insumo</button><button class="btn" onclick="A.pg(\'71201\',{novo:true,talhao:\''+r.t.id+'\'})">+ Gasto</button><button class="btn" onclick="A.pg(\'13201\',{novo:true,talhao:\''+r.t.id+'\'})">+ Colheita</button><button class="btn" onclick="A.pg(\'21203\',{novo:true,talhao:\''+r.t.id+'\'})">+ Quebra</button></div>';
}
function rProdutividade(P){
  const {l} = resultados(), v = l.filter(r=>r.qtd>0).sort((a,b)=>b.prodHa-a.prodHa), g = {};
  v.forEach(r => { const k = r.t.cultura; (g[k] = g[k]||[]).push(r); });
  let h = pageHead(P, 'Quanto cada talhão produziu por hectare nesta safra.', '<button class="btn pri" onclick="A.pg(\'13201\',{novo:true})">+ Lançar colheita</button>');
  if(!v.length) return h+'<div class="card empty">Nenhuma colheita lançada nesta safra.</div>';
  Object.keys(g).forEach(c => { const mx = Math.max(...g[c].map(r=>r.prodHa)), f = g[c].filter(r=>r.fim), ha = f.reduce((s,r)=>s+r.t.area,0);
    h += '<div class="card" style="margin-bottom:14px"><h2 style="font-size:18px">'+esc(cult(c).nome)+(ha?' · média '+fmt(f.reduce((s,r)=>s+r.qtd,0)/ha,1)+' '+unProd(c)+'/ha':'')+'</h2>'+g[c].map(r=>'<div class="venc-l"><span style="flex:1">'+esc(r.t.nome)+(r.fim?'':' <span class="badge b-blue">Colhendo</span>')+'<span class="hbar" style="display:block"><span style="width:'+(r.prodHa/mx*100)+'%"></span></span></span><span class="n"><b>'+fmt(r.prodHa,1)+'</b> '+unProd(c)+'/ha<br><span class="mut">'+fmt(r.qtd,1)+' '+unProd(c)+'</span></span></div>').join('')+'</div>'; });
  return h;
}
