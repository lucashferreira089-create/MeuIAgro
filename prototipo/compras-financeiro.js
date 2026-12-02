// =====================================================================
// MeuIAGRO — COMPRAS (módulo 32) e FINANCEIRO (módulo 41)
// Carregado depois do app.js e usa as mesmas funções e estado (S, ui, A).
//
// Fluxo: Ordem de compra → Aprovação (acima do limite) → Nota fiscal
//        (XML ou digitada, conferida com a ordem) → Estoque + Contas a pagar
//        → Fluxo de caixa.
//
// Dados novos em S:
//   fornecedores, clientes, contas (caixa/bancos), categorias,
//   ocs (ordens de compra), nfs (notas de entrada), titulos (parcelas a
//   pagar e a receber), cfg.limiteAprov
// =====================================================================

// ================= Utilidades =================
const brl = v => 'R$ ' + Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2, maximumFractionDigits:2});
const brl0 = v => 'R$ ' + Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:0});
const dPlus = n => { const d = new Date(); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const isoPlus = (iso, n) => { const d = new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const diasAte = iso => Math.round((new Date(iso+'T12:00:00') - new Date(today()+'T12:00:00')) / 864e5);
const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const dCurta = iso => { if(!iso) return ''; const [y,m,d] = iso.split('-'); return +d+' '+MESES[+m-1]; };
const pnum = v => { v = String(v==null?'':v).trim(); if(!v) return NaN; return v.includes(',') ? parseFloat(v.replace(/\./g,'').replace(',','.')) : parseFloat(v); };
const vin = v => v===''||v==null||isNaN(v) ? '' : String(v).replace('.',',');
const forn = id => byId('fornecedores',id) || {nome:'—', doc:''};
const cli = id => byId('clientes',id) || {nome:'—'};
const catg = id => byId('categorias',id) || {nome:'Sem categoria'};
const contaF = id => byId('contas',id) || {nome:'—'};
const digits = s => String(s||'').replace(/\D/g,'');
const lim = () => (S.cfg && S.cfg.limiteAprov) || 2000;
const ocNum = o => code('OC', o.id);
const itNome = it => it.produtoId ? (prod(it.produtoId)||{}).nome || it.desc : it.desc;
const itUn = it => it.produtoId ? (prod(it.produtoId)||{}).un || it.un : it.un;
const ocTotal = o => +(o.itens||[]).reduce((s,it)=>s+(+it.qtd||0)*(+it.preco||0),0).toFixed(2);
const ocTitulo = o => { const its = o.itens||[]; if(!its.length) return '(sem itens)'; return itNome(its[0]) + (its.length>1 ? ' + '+(its.length-1)+(its.length>2?' itens':' item') : ' · '+fmt(its[0].qtd,3)+' '+itUn(its[0])); };
const pagTxt = p => !p ? '—' : (p.n===1 ? (p.intervalo ? 'à vista em '+p.intervalo+' dias' : 'à vista') : p.n+'x a cada '+p.intervalo+' dias') + (p.forma ? ' · '+p.forma : '');
const FORMAS = ['Boleto','Pix','Transferência','Dinheiro','Cartão','Cheque'];
const PERFIL_NOME = {tecnico:'Técnico de campo', agronomo:'Agrônomo responsável', gestor:'Gestor / proprietário'};
const ehGestor = () => ui.perfil==='gestor';
function gerarParcelas(total, n, venc1, intervalo){
  n = Math.max(1, Math.min(48, parseInt(n)||1)); intervalo = parseInt(intervalo)||30;
  const base = Math.floor(total/n*100)/100, out = [];
  for(let i=0;i<n;i++) out.push({n:(i+1)+'/'+n, venc:isoPlus(venc1, i*intervalo), valor: i===n-1 ? +(total - base*(n-1)).toFixed(2) : base});
  return out;
}

// ================= Dados de demonstração =================
function seedCF(d){
  d.cfg = Object.assign({limiteAprov:2000}, d.cfg||{});
  d.fornecedores = [
    {id:'FO1', nome:'Agro Insumos [demo]', doc:'11.111.111/0001-11', cidade:'[Município]', telefone:'', whatsapp:''},
    {id:'FO2', nome:'Casa do Produtor [demo]', doc:'22.222.222/0001-22', cidade:'[Município]', telefone:'', whatsapp:''},
    {id:'FO3', nome:'Oficina Mecânica [demo]', doc:'33.333.333/0001-33', cidade:'[Município]', telefone:'', whatsapp:''},
    {id:'FO4', nome:'Posto Rural [demo]', doc:'44.444.444/0001-44', cidade:'[Município]', telefone:'', whatsapp:''}
  ];
  d.clientes = [
    {id:'CL1', nome:'Usina de Açúcar [demo]', doc:'55.555.555/0001-55', telefone:''},
    {id:'CL2', nome:'Cerealista [demo]', doc:'66.666.666/0001-66', telefone:''},
    {id:'CL3', nome:'Atacadista de Batata [demo]', doc:'77.777.777/0001-77', telefone:''}
  ];
  d.categorias = [
    {id:'CA1', nome:'Insumos de lavoura', tipo:'saida'},
    {id:'CA2', nome:'Combustíveis e lubrificantes', tipo:'saida'},
    {id:'CA3', nome:'Máquinas e manutenção', tipo:'saida'},
    {id:'CA4', nome:'Mão de obra', tipo:'saida'},
    {id:'CA5', nome:'Arrendamento e despesas fixas', tipo:'saida'},
    {id:'CA6', nome:'Outras despesas', tipo:'saida'},
    {id:'CA7', nome:'Venda de produção', tipo:'entrada'},
    {id:'CA8', nome:'Outras receitas', tipo:'entrada'}
  ];
  d.contas = [
    {id:'CO1', nome:'Caixa da fazenda', tipo:'caixa', saldoIni:3500},
    {id:'CO2', nome:'Banco — conta corrente [demo]', tipo:'banco', saldoIni:42000}
  ];
  const H = (dias, txt) => ({data:dPlus(dias), txt});
  d.ocs = [
    {id:1, data:dPlus(-70), tipo:'normal', fornecedor:'FO1', itens:[{produtoId:'P4', desc:'', un:'L', qtd:10, preco:186}], entrega:dPlus(-64), pag:{n:3, intervalo:30, forma:'Boleto'}, motivo:'', status:'Recebida', conf:null, nfId:1, por:'tecnico', hist:[H(-70,'Ordem criada e enviada ao fornecedor (abaixo do limite)'), H(-64,'Nota NF 4521 lançada · 3 parcela(s) em contas a pagar · 1 item(ns) no estoque')]},
    {id:2, data:dPlus(-6), tipo:'normal', fornecedor:'FO1', itens:[{produtoId:'M6', desc:'', un:'t', qtd:3, preco:3250}], entrega:dPlus(4), pag:{n:3, intervalo:30, forma:'Boleto'}, motivo:'', status:'Aguardando nota', conf:null, nfId:null, por:'agronomo', hist:[H(-6,'Ordem criada e enviada para aprovação'), H(-5,'Aprovada pelo gestor')]},
    {id:3, data:dPlus(-4), tipo:'imediata', fornecedor:'FO3', itens:[{produtoId:null, desc:'Correia do trator', un:'un', qtd:2, preco:640},{produtoId:null, desc:'Rolamento e mão de obra', un:'serv', qtd:1, preco:1660}], entrega:dPlus(-4), pag:{n:3, intervalo:30, forma:'Pix'}, motivo:'Correia arrebentou no meio do plantio da cana.', jaComprado:true, status:'Aguardando nota', conf:'pendente', nfId:null, por:'tecnico', hist:[H(-4,'Compra imediata registrada · aguardando confirmação do gestor')]},
    {id:4, data:dPlus(-2), tipo:'normal', fornecedor:'FO2', itens:[{produtoId:null, desc:'Pulverizador costal 20 L', un:'un', qtd:2, preco:1450}], entrega:dPlus(10), pag:{n:2, intervalo:30, forma:'Boleto'}, motivo:'Os dois pulverizadores do talhão 05 estão vazando.', status:'Aguardando aprovação', conf:null, nfId:null, por:'tecnico', hist:[H(-2,'Ordem criada e enviada para aprovação')]},
    {id:5, data:dPlus(-1), tipo:'normal', fornecedor:'FO4', itens:[{produtoId:'M8', desc:'', un:'L', qtd:280, preco:6.1}], entrega:dPlus(1), pag:{n:1, intervalo:15, forma:'Boleto'}, motivo:'', status:'Aguardando nota', conf:null, nfId:null, por:'tecnico', hist:[H(-1,'Ordem criada e enviada ao fornecedor (abaixo do limite)')]}
  ];
  d.nfs = [
    {id:1, num:'4521', serie:'1', chave:'', fornecedor:'FO1', emissao:dPlus(-64), total:1860, ocId:1, origem:'xml', itens:[{desc:'Inseticida Demo Delta 250 SC', un:'L', qtd:10, preco:186, produtoId:'P4'}], categoria:'CA1'}
  ];
  const T = (o) => Object.assign({forma:'Boleto', baixa:null, origem:null}, o);
  d.titulos = [
    T({id:1, tipo:'pagar', parceiroId:'FO1', parceiro:'Agro Insumos [demo]', desc:'Inseticida Delta 250 SC', doc:'NF 4521', categoria:'CA1', parcela:'1/3', venc:dPlus(-34), valor:620, origem:{t:'nf', id:1}, baixa:{data:dPlus(-35), valor:620, conta:'CO2'}}),
    T({id:2, tipo:'pagar', parceiroId:'FO1', parceiro:'Agro Insumos [demo]', desc:'Inseticida Delta 250 SC', doc:'NF 4521', categoria:'CA1', parcela:'2/3', venc:dPlus(-4), valor:620, origem:{t:'nf', id:1}}),
    T({id:3, tipo:'pagar', parceiroId:'FO1', parceiro:'Agro Insumos [demo]', desc:'Inseticida Delta 250 SC', doc:'NF 4521', categoria:'CA1', parcela:'3/3', venc:dPlus(26), valor:620, origem:{t:'nf', id:1}}),
    T({id:4, tipo:'pagar', parceiroId:null, parceiro:'Diaristas da colheita', desc:'Diárias da semana', doc:'', categoria:'CA4', parcela:'1/1', venc:dPlus(3), valor:4800, forma:'Pix'}),
    T({id:5, tipo:'pagar', parceiroId:null, parceiro:'Companhia de energia [demo]', desc:'Energia elétrica — irrigação', doc:'', categoria:'CA5', parcela:'1/1', venc:dPlus(8), valor:1150}),
    T({id:6, tipo:'pagar', parceiroId:null, parceiro:'Arrendante [demo]', desc:'Arrendamento — Talhões 03 e 04', doc:'Contrato 12', categoria:'CA5', parcela:'2/2', venc:dPlus(20), valor:6000, forma:'Transferência'}),
    T({id:7, tipo:'receber', parceiroId:'CL1', parceiro:'Usina de Açúcar [demo]', desc:'Cana entregue — quinzena anterior', doc:'', categoria:'CA7', parcela:'1/1', venc:dPlus(6), valor:38500, forma:'Transferência'}),
    T({id:8, tipo:'receber', parceiroId:'CL2', parceiro:'Cerealista [demo]', desc:'Amendoim em casca — contrato', doc:'Contrato 08', categoria:'CA7', parcela:'1/2', venc:dPlus(14), valor:21000, forma:'Transferência'}),
    T({id:9, tipo:'receber', parceiroId:'CL2', parceiro:'Cerealista [demo]', desc:'Amendoim em casca — contrato', doc:'Contrato 08', categoria:'CA7', parcela:'2/2', venc:dPlus(44), valor:21000, forma:'Transferência'}),
    T({id:10, tipo:'receber', parceiroId:'CL3', parceiro:'Atacadista de Batata [demo]', desc:'Batata Ágata — 30 t', doc:'', categoria:'CA7', parcela:'1/1', venc:dPlus(-3), valor:12400, forma:'Pix', baixa:{data:dPlus(-3), valor:12400, conta:'CO2'}})
  ];
  d.seq = Object.assign(d.seq||{}, {oc:6, nf:2, tit:11});
  // Estoque: a entrada do inseticida já aconteceu
  (d.movs = d.movs||[]).push({data:dPlus(-64), produtoId:'P4', tipo:'Entrada (NF)', qtd:10, ref:'NF 4521 · OC-0001'});
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedCF(_seed()); }; }
if(!S.ocs){ seedCF(S); save(); }

// ================= Páginas =================
GESTOES.find(g=>g.id==='suprimentos').mods.push({id:'32', n:'Gestão de Compras'});
PAGES.push(
  {pg:'32101', n:'Cadastro de fornecedores', crud:'fornecedores'},
  {pg:'32201', n:'Ordens de compra', view:'vCompras'},
  {pg:'32202', n:'Aprovação de compras', view:'vAprovCompras'},
  {pg:'32203', n:'Entrada de nota fiscal', view:'vNF'},
  {pg:'32301', n:'Relatório de compras', view:'rCompras'},
  {pg:'41101', n:'Cadastro de contas (caixa e bancos)', crud:'contas'},
  {pg:'41102', n:'Cadastro de categorias (plano de contas)', crud:'categorias'},
  {pg:'41103', n:'Cadastro de clientes', crud:'clientes'},
  {pg:'41201', n:'Contas a pagar', view:'vPagar'},
  {pg:'41202', n:'Contas a receber', view:'vReceber'},
  {pg:'41301', n:'Fluxo de caixa', view:'rFluxo'},
  {pg:'41302', n:'Despesas e receitas por categoria', view:'rCategorias'}
);
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);

Object.assign(CRUD, {
  fornecedores: {title:'Fornecedor', label:o=>o.nome, cols:['nome','doc','cidade','whatsapp'], fields:[
    {k:'nome', l:'Nome / razão social', t:'text', req:true, wide:true, ph:'Ex.: Agropecuária Central'},
    {k:'doc', l:'CNPJ ou CPF', t:'text', h:'Usado para reconhecer a nota pelo XML'},
    {k:'cidade', l:'Cidade', t:'text'},
    {k:'telefone', l:'Telefone', t:'text'}, {k:'whatsapp', l:'WhatsApp', t:'text'}]},
  clientes: {title:'Cliente', label:o=>o.nome, cols:['nome','doc','telefone'], fields:[
    {k:'nome', l:'Nome / razão social', t:'text', req:true, wide:true, ph:'Ex.: Usina São José'},
    {k:'doc', l:'CNPJ ou CPF', t:'text'}, {k:'telefone', l:'Telefone', t:'text'}]},
  contas: {title:'Conta', label:o=>o.nome, cols:['nome','tipo','saldoIni'], fields:[
    {k:'nome', l:'Nome da conta', t:'text', req:true, wide:true, ph:'Ex.: Banco do Brasil — conta corrente'},
    {k:'tipo', l:'Tipo', t:'opt', req:true, opts:[['caixa','Caixa (dinheiro)'],['banco','Conta no banco']]},
    {k:'saldoIni', l:'Saldo inicial (R$)', t:'number', req:true, h:'Saldo no dia em que começou a usar o sistema'}]},
  categorias: {title:'Categoria', label:o=>o.nome, cols:['nome','tipo'], fields:[
    {k:'nome', l:'Nome da categoria', t:'text', req:true, wide:true, ph:'Ex.: Ração e sal'},
    {k:'tipo', l:'Tipo', t:'opt', req:true, opts:[['saida','Despesa (saída)'],['entrada','Receita (entrada)']]}]}
});
Object.assign(REFS_EXTRA, {fornecedores:[['ocs','fornecedor'],['nfs','fornecedor'],['titulos','parceiroId']], clientes:[['titulos','parceiroId']], contas:[], categorias:[['titulos','categoria']]});
Object.assign(REF_NOME, {ocs:'Ordem de compra', nfs:'Nota fiscal', titulos:'Contas a pagar / receber'});
Object.assign(MODCOUNT, {
  '32': () => S.ocs.filter(o => o.status==='Aguardando aprovação' || o.conf==='pendente').length,
  '41': () => S.titulos.filter(t => !t.baixa && t.tipo==='pagar' && diasAte(t.venc) < 0).length
});

// ================= Estado de tela =================
Object.assign(ui, {oc:null, ocId:null, ocFiltro:'todas', aprC:{}, nf:null, nfOk:null, fin:{filtro:'abertas', id:null, novo:null, baixa:null, msg:''}, fx:{modo:'semana'}});
{ const _go = A.go;
  A.go = function(r, opts={}){
    const pg = r[0]==='p' ? r.slice(1) : null;
    if(pg==='32201'){ ui.ocId = opts.id||null; ui.oc = opts.novo ? novaOC() : null; if(opts.filtro) ui.ocFiltro = opts.filtro; }
    if(pg==='32202') ui.aprC = {};
    if(pg==='32203'){ ui.nfOk = null; ui.nf = novaNF(opts.ocId||null); }
    if(pg==='41201' || pg==='41202'){ const keep = opts.keep && ui.fin.pg===pg; ui.fin = {pg, filtro: keep ? ui.fin.filtro : (opts.filtro||'abertas'), id: opts.id||null, novo: opts.novo ? novoTit(pg==='41201'?'pagar':'receber') : null, baixa:null, msg: opts.msg||''}; }
    return _go.call(A, r, opts);
  };
}

// ================= Status e cálculos =================
function stOC(o){
  if(o.status==='Aguardando nota' && o.tipo==='imediata') return 'Sem nota';
  return o.status;
}
Object.assign(badgeMap, {'Rascunho':'b-grey','Aguardando nota':'b-blue','Sem nota':'b-red','Recebida':'b-ok','Recusada':'b-red','Paga':'b-ok','Recebido':'b-ok','Vencida':'b-red','Vence hoje':'b-warn','Em aberto':'b-grey','Imediata':'b-warn'});
function stTit(t){
  if(t.baixa) return t.tipo==='pagar' ? 'Paga' : 'Recebido';
  const d = diasAte(t.venc);
  if(d < 0) return 'Vencida';
  if(d === 0) return 'Vence hoje';
  return 'Em aberto';
}
function quandoTit(t){
  if(t.baixa) return (t.tipo==='pagar'?'Paga':'Recebido')+' em '+dCurta(t.baixa.data);
  const d = diasAte(t.venc);
  if(d < 0) return 'Venceu há '+(-d)+(d===-1?' dia':' dias');
  if(d === 0) return 'Vence hoje';
  if(d === 1) return 'Vence amanhã';
  return 'Vence em '+d+' dias';
}
const saldoConta = c => +(c.saldoIni + S.titulos.filter(t=>t.baixa && t.baixa.conta===c.id).reduce((s,t)=>s + (t.tipo==='receber'?1:-1)*t.baixa.valor, 0)).toFixed(2);
const saldoHoje = () => S.contas.reduce((s,c)=>s+saldoConta(c),0);
const abertos = tipo => S.titulos.filter(t => !t.baixa && (!tipo || t.tipo===tipo));
const somaVal = l => +l.reduce((s,t)=>s+t.valor,0).toFixed(2);

// ================= Ações =================
function novaOC(){ return {tipo:'normal', fornecedor:'', itens:[{produtoId:'', desc:'', un:'', qtd:'', preco:''}], entrega:dPlus(7), pag:{n:1, intervalo:30, forma:'Boleto'}, motivo:'', jaComprado:false, err:''}; }
function novaNF(ocId){ return {modo:'xml', ocId, dados:null, xmlErr:'', editParc:false, parc:{n:1, venc1:dPlus(30), intervalo:30, forma:'Boleto'}, categoria:'', conferi:false, err:'', manual:{num:'', serie:'1', fornecedor: ocId ? (S.ocs.find(o=>o.id===ocId)||{}).fornecedor||'' : '', emissao:today(), total:''}}; }
function novoTit(tipo){ return {tipo, parceiroId:'', parceiro:'', desc:'', doc:'', categoria:'', total:'', n:1, venc1:dPlus(tipo==='pagar'?7:15), intervalo:30, forma:tipo==='pagar'?'Boleto':'Transferência', err:''}; }
const ocLog = (o, txt) => (o.hist = o.hist||[]).push({data:today(), txt});

Object.assign(A, {
  // ---- 32201 Ordem de compra ----
  ocSet(k, v, re){ ui.oc[k] = v; ui.oc.err=''; if(re) render(); else A.ocCalc(); },
  ocPag(k, v, re){ ui.oc.pag[k] = k==='forma' ? v : parseInt(v)||''; if(re) render(); },
  ocIt(i, k, v, re){ const it = ui.oc.itens[i]; it[k] = v; if(k==='produtoId'){ const p = prod(v); it.un = p ? p.un : ''; if(v) it.desc=''; } if(re) render(); else A.ocCalc(); },
  ocAdd(){ ui.oc.itens.push({produtoId:'', desc:'', un:'', qtd:'', preco:''}); render(); },
  ocDel(i){ ui.oc.itens.splice(i,1); if(!ui.oc.itens.length) A.ocAdd(); else render(); },
  ocCalc(){
    const o = ui.oc, tot = o.itens.reduce((s,it)=>s+(pnum(it.qtd)||0)*(pnum(it.preco)||0),0);
    const e = $('ocTot'); if(e) e.textContent = brl(tot);
    const a = $('ocAprov'); if(a) a.innerHTML = ocAprovTxt(o, tot);
    const b = $('ocBtn'); if(b) b.textContent = ocBtnTxt(o, tot);
    o.itens.forEach((it,i) => { const c = $('ocItT'+i); if(c) c.textContent = brl((pnum(it.qtd)||0)*(pnum(it.preco)||0)); });
  },
  ocSalvar(rascunho){
    const o = ui.oc;
    if(!o.fornecedor){ o.err = 'Escolha o fornecedor.'; return render(); }
    const itens = [];
    for(const it of o.itens){
      if(!it.produtoId && !String(it.desc).trim() && !it.qtd && !it.preco) continue;
      const q = pnum(it.qtd), p = pnum(it.preco);
      if(!it.produtoId && !String(it.desc).trim()){ o.err = 'Diga o que é cada item (escolha um material ou descreva).'; return render(); }
      if(!(q>0)){ o.err = 'Quantidade inválida em: '+(itNome(it)||'item'); return render(); }
      if(!(p>=0) || isNaN(p)){ o.err = 'Preço inválido em: '+(itNome(it)||'item'); return render(); }
      itens.push({produtoId:it.produtoId||null, desc:String(it.desc).trim(), un: it.produtoId ? prod(it.produtoId).un : (String(it.un).trim()||'un'), qtd:q, preco:p});
    }
    if(!itens.length){ o.err = 'Coloque pelo menos um item.'; return render(); }
    if(o.tipo==='imediata' && !String(o.motivo).trim()){ o.err = 'Na compra imediata, conte o motivo da urgência.'; return render(); }
    const n = {id:S.seq.oc++, data:today(), tipo:o.tipo, fornecedor:o.fornecedor, itens, entrega:o.entrega, pag:{n:o.pag.n||1, intervalo:o.pag.intervalo||30, forma:o.pag.forma}, motivo:String(o.motivo).trim(), jaComprado:!!o.jaComprado, conf:null, nfId:null, por:ui.perfil, hist:[]};
    const tot = ocTotal(n);
    if(rascunho){ n.status = 'Rascunho'; ocLog(n,'Rascunho salvo'); }
    else if(o.tipo==='imediata'){ n.status = 'Aguardando nota'; if(tot > lim()){ n.conf = 'pendente'; ocLog(n,'Compra imediata registrada · gestor confirma depois (acima de '+brl(lim())+')'); } else ocLog(n,'Compra imediata registrada'); }
    else if(tot > lim()){ n.status = 'Aguardando aprovação'; ocLog(n,'Ordem criada e enviada para aprovação (acima de '+brl(lim())+')'); }
    else { n.status = 'Aguardando nota'; ocLog(n,'Ordem criada e enviada ao fornecedor (abaixo do limite)'); }
    S.ocs.push(n); save(); ui.oc = null; A.pg('32201', {id:n.id});
  },
  ocEnviar(id){ const o = S.ocs.find(x=>x.id===id); const tot = ocTotal(o); o.status = tot > lim() ? 'Aguardando aprovação' : 'Aguardando nota'; ocLog(o, o.status==='Aguardando aprovação' ? 'Enviada para aprovação' : 'Enviada ao fornecedor'); save(); render(); },
  ocCancelar(id){ const o = S.ocs.find(x=>x.id===id); o.status = 'Cancelada'; o.conf = null; ocLog(o,'Ordem cancelada'); save(); render(); },
  // ---- 32202 Aprovação ----
  aprC(id, k, v){ ui.aprC[id] = Object.assign(ui.aprC[id]||{}, {[k]:v}); if(k==='modo') render(); },
  ocAprovar(id){ const o = S.ocs.find(x=>x.id===id); o.status = 'Aguardando nota'; ocLog(o,'Aprovada pelo gestor · pode enviar ao fornecedor'); ui.aprC[id] = {feito:'Aprovada — pode enviar ao fornecedor.', sec:'a'}; save(); render(); },
  ocRecusar(id){ const o = S.ocs.find(x=>x.id===id), m = ((ui.aprC[id]||{}).motivo||'').trim(); if(!m) return; o.status = 'Recusada'; o.motivoRec = m; ocLog(o,'Recusada pelo gestor: '+m); ui.aprC[id] = {feito:'Recusada — quem pediu verá o motivo.', no:true, sec:'a'}; save(); render(); },
  ocConfirmar(id){ const o = S.ocs.find(x=>x.id===id); o.conf = 'confirmada'; ocLog(o,'Compra imediata confirmada pelo gestor'); ui.aprC[id] = {feito:'Compra confirmada.', sec:'i'}; save(); render(); },
  ocQuestionar(id){ const o = S.ocs.find(x=>x.id===id), m = ((ui.aprC[id]||{}).motivo||'').trim(); if(!m) return; o.conf = 'questionada'; o.pergunta = m; ocLog(o,'Gestor perguntou: '+m); ui.aprC[id] = {feito:'Pergunta registrada para quem fez a compra.', q:true, sec:'i'}; save(); render(); },
  setLimite(v){ const n = pnum(v); if(n>=0){ S.cfg.limiteAprov = n; save(); } render(); },
  // ---- 32203 Nota fiscal ----
  nfModo(m){ ui.nf.modo = m; ui.nf.err=''; render(); },
  nfArquivo(input){
    const f = input.files && input.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = () => { A.nfLerXML(String(r.result)); };
    r.onerror = () => { ui.nf.xmlErr = 'Não foi possível ler o arquivo.'; render(); };
    r.readAsText(f);
  },
  nfExemplo(){
    const o = S.ocs.find(x => x.status==='Aguardando nota' && x.itens.every(it=>it.produtoId)) || S.ocs.find(x=>x.status==='Aguardando nota');
    if(!o){ ui.nf.xmlErr = 'Não há ordem aguardando nota para montar o exemplo.'; return render(); }
    A.nfLerXML(xmlExemplo(o));
  },
  nfLerXML(txt){
    const nf = ui.nf; nf.xmlErr = ''; nf.dados = null;
    try{ nf.dados = lerNFe(txt); }catch(e){ nf.xmlErr = e.message || 'XML inválido.'; return render(); }
    prepararNF(nf); render();
  },
  nfLimpar(){ const m = ui.nf.modo; ui.nf = novaNF(null); ui.nf.modo = m; render(); },
  nfM(k, v, re){ ui.nf.manual[k] = v; ui.nf.err=''; if(k==='fornecedor'){ ui.nf.ocId = null; } if(re) render(); },
  nfManualOk(){
    const m = ui.nf.manual, tot = pnum(m.total);
    if(!m.num.trim()){ ui.nf.err = 'Digite o número da nota.'; return render(); }
    if(!m.fornecedor){ ui.nf.err = 'Escolha o fornecedor.'; return render(); }
    if(!(tot>0)){ ui.nf.err = 'Digite o valor total da nota.'; return render(); }
    const f = forn(m.fornecedor);
    ui.nf.dados = {num:m.num.trim(), serie:m.serie||'1', chave:'', cnpj:f.doc, fornNome:f.nome, emissao:m.emissao||today(), total:tot, itens:[], dups:[]};
    prepararNF(ui.nf, true); render();
  },
  nfOC(v){ ui.nf.ocId = v ? +v : null; if(ui.nf.modo==='digitar' && ui.nf.dados) ui.nf.dados.itens = []; casarItens(ui.nf); render(); },
  nfIt(i, k, v, re){ ui.nf.dados.itens[i][k] = v; if(re) render(); },
  nfParc(k, v, re){ ui.nf.parc[k] = k==='forma'||k==='venc1' ? v : (parseInt(v)||''); ui.nf.editParc = true; if(re) render(); },
  nfEditParc(){ ui.nf.editParc = true; render(); },
  nfSet(k, v, re){ ui.nf[k] = v; if(re) render(); },
  nfImediata(){
    const nf = ui.nf, d = nf.dados; let fid = nf.fornId;
    if(!fid){ fid = cadastrarForn(d); nf.fornId = fid; }
    const itens = d.itens.map(it => ({produtoId:it.produtoId||null, desc:it.produtoId?'':it.desc, un:it.produtoId?prod(it.produtoId).un:it.un, qtd:+it.qtd, preco:+it.preco}));
    if(!itens.length) itens.push({produtoId:null, desc:'Compra conforme NF '+d.num, un:'un', qtd:1, preco:d.total});
    const o = {id:S.seq.oc++, data:d.emissao||today(), tipo:'imediata', fornecedor:fid, itens, entrega:d.emissao, pag:{n:Math.max(1,d.dups.length||1), intervalo:30, forma:'Boleto'}, motivo:'Registrada a partir da nota '+d.num+' (sem ordem de compra).', jaComprado:true, status:'Aguardando nota', conf:null, nfId:null, por:ui.perfil, hist:[]};
    if(ocTotal(o) > lim()) o.conf = 'pendente';
    ocLog(o, 'Compra imediata criada pela nota '+d.num+(o.conf?' · gestor confirma depois':''));
    S.ocs.push(o); save(); nf.ocId = o.id; casarItens(nf); render();
  },
  nfConfirmar(){
    const nf = ui.nf, d = nf.dados, o = S.ocs.find(x=>x.id===nf.ocId);
    if(!o){ nf.err = 'Toda nota precisa estar ligada a uma ordem de compra.'; return render(); }
    const conf = conferir(nf, o);
    if(conf.difs && !nf.conferi){ nf.err = 'Há diferenças entre a nota e a ordem. Marque que conferiu para seguir.'; return render(); }
    if(S.nfs.some(x => x.num===d.num && x.fornecedor===o.fornecedor && (x.serie||'1')===(d.serie||'1'))){ nf.err = 'A NF '+d.num+' deste fornecedor já foi lançada.'; return render(); }
    const parc = parcelasNF(nf);
    if(!parc.length || Math.abs(parc.reduce((s,p)=>s+p.valor,0) - d.total) > 0.05){ nf.err = 'A soma das parcelas precisa ser igual ao valor da nota ('+brl(d.total)+').'; return render(); }
    const cat = nf.categoria || catPadrao(d.itens.length ? d.itens : o.itens);
    const itens = d.itens.length ? d.itens : o.itens.map(it=>({desc:itNome(it), un:itUn(it), qtd:it.qtd, preco:it.preco, produtoId:it.produtoId}));
    const n = {id:S.seq.nf++, num:d.num, serie:d.serie||'1', chave:d.chave||'', fornecedor:o.fornecedor, emissao:d.emissao||today(), total:d.total, ocId:o.id, origem:nf.modo==='xml'?'xml':'digitada', itens:itens.map(it=>({desc:it.desc, un:it.un, qtd:+it.qtd, preco:+it.preco, produtoId:it.produtoId||null})), categoria:cat};
    S.nfs.push(n);
    let nEst = 0;
    n.itens.forEach(it => { const p = prod(it.produtoId); if(!p) return; p.saldo = +(p.saldo + it.qtd).toFixed(3); S.movs.push({data:n.emissao, produtoId:p.id, tipo:'Entrada (NF)', qtd:it.qtd, ref:'NF '+n.num+' · '+ocNum(o)}); nEst++; });
    const f = forn(o.fornecedor), desc = ocTitulo(o).replace(/ · .*$/,'');
    const ids = parc.map(p => { const t = {id:S.seq.tit++, tipo:'pagar', parceiroId:o.fornecedor, parceiro:f.nome, desc, doc:'NF '+n.num, categoria:cat, parcela:p.n, venc:p.venc, valor:p.valor, forma:nf.parc.forma||o.pag.forma||'Boleto', baixa:null, origem:{t:'nf', id:n.id}}; S.titulos.push(t); return t.id; });
    o.status = 'Recebida'; o.nfId = n.id; ocLog(o, 'Nota NF '+n.num+' lançada · '+parc.length+' parcela(s) em contas a pagar'+(nEst?' · '+nEst+' item(ns) no estoque':''));
    save();
    ui.nfOk = {nf:n.id, oc:o.id, parc:ids.length, est:nEst, total:n.total, primeiro:parc[0]};
    ui.nf = novaNF(null); render(); window.scrollTo(0,0);
  },
  // ---- 41201 / 41202 Contas ----
  finFiltro(f){ ui.fin.filtro = f; render(); },
  finAbrir(id){ A.pg(ui.fin.pg, {id, keep:true}); },
  finVoltar(){ A.pg(ui.fin.pg, {keep:true}); },
  finNovo(){ A.pg(ui.fin.pg, {novo:true, keep:true}); },
  baixaAbrir(id){ const t = S.titulos.find(x=>x.id===id); ui.fin.baixa = {id, conta:(S.contas[S.contas.length>1 && t.forma!=='Dinheiro' ? 1 : 0]||{}).id||'', data:today(), valor:vin(t.valor), err:''}; render(); },
  baixaSet(k, v){ ui.fin.baixa[k] = v; },
  baixaFechar(){ ui.fin.baixa = null; render(); },
  baixaOk(){
    const b = ui.fin.baixa, t = S.titulos.find(x=>x.id===b.id), v = pnum(b.valor);
    if(!b.conta){ b.err = 'Escolha de qual conta saiu (ou entrou) o dinheiro.'; return render(); }
    if(!(v>0)){ b.err = 'Valor inválido.'; return render(); }
    t.baixa = {data:b.data||today(), valor:+v.toFixed(2), conta:b.conta};
    ui.fin.baixa = null; ui.fin.msg = (t.tipo==='pagar'?'Pagamento':'Recebimento')+' de '+brl(v)+' registrado — '+t.parceiro+' · parcela '+t.parcela+'.'; save(); render();
  },
  baixaDesfazer(id){ const t = S.titulos.find(x=>x.id===id); t.baixa = null; ui.fin.msg = 'Baixa desfeita: a parcela voltou a ficar em aberto.'; save(); render(); },
  tSet(k, v, re){ const n = ui.fin.novo; n[k] = v; n.err=''; if(k==='parceiroId'){ const o = byId(n.tipo==='pagar'?'fornecedores':'clientes', v); n.parceiro = o ? o.nome : ''; } if(re) render(); else A.tPrev(); },
  tPrev(){ const n = ui.fin.novo, e = $('tPrev'); if(!e) return; const tot = pnum(n.total); e.innerHTML = tot>0 && n.venc1 ? parcLista(gerarParcelas(tot, n.n, n.venc1, n.intervalo)) : '<span class="mut">Preencha o valor e o 1º vencimento para ver as parcelas.</span>'; },
  tSalvar(){
    const n = ui.fin.novo, tot = pnum(n.total), nome = String(n.parceiro||'').trim();
    if(!nome){ n.err = n.tipo==='pagar' ? 'Para quem é o pagamento?' : 'Quem vai pagar?'; return render(); }
    if(!String(n.desc).trim()){ n.err = 'Descreva a conta (ex.: diárias da semana).'; return render(); }
    if(!n.categoria){ n.err = 'Escolha a categoria.'; return render(); }
    if(!(tot>0)){ n.err = 'Valor inválido.'; return render(); }
    if(!n.venc1){ n.err = 'Informe o 1º vencimento.'; return render(); }
    const ps = gerarParcelas(tot, n.n, n.venc1, n.intervalo);
    ps.forEach(p => S.titulos.push({id:S.seq.tit++, tipo:n.tipo, parceiroId:n.parceiroId||null, parceiro:nome, desc:String(n.desc).trim(), doc:String(n.doc).trim(), categoria:n.categoria, parcela:p.n, venc:p.venc, valor:p.valor, forma:n.forma, baixa:null, origem:null}));
    save(); A.pg(ui.fin.pg, {keep:true, msg:ps.length+' parcela(s) lançada(s) — total '+brl(tot)+'.'});
  },
  fxModo(m){ ui.fx.modo = m; render(); }
});

// ================= NF-e: leitura do XML =================
function lerNFe(txt){
  const doc = new DOMParser().parseFromString(txt, 'application/xml');
  if(doc.getElementsByTagName('parsererror').length) throw new Error('O arquivo não é um XML válido.');
  const g = (el, tag) => { const x = el.getElementsByTagName(tag)[0]; return x ? x.textContent.trim() : ''; };
  const inf = doc.getElementsByTagName('infNFe')[0];
  if(!inf) throw new Error('Este XML não parece ser uma NF-e (não achei a tag infNFe).');
  const emit = inf.getElementsByTagName('emit')[0];
  const dets = [...inf.getElementsByTagName('det')].map(det => { const p = det.getElementsByTagName('prod')[0]; return {cod:g(p,'cProd'), desc:g(p,'xProd'), un:g(p,'uCom'), qtd:parseFloat(g(p,'qCom'))||0, preco:parseFloat(g(p,'vUnCom'))||0}; });
  const dups = [...inf.getElementsByTagName('dup')].map((d,i,a) => ({n:(i+1)+'/'+a.length, venc:g(d,'dVenc'), valor:parseFloat(g(d,'vDup'))||0}));
  const ide = inf.getElementsByTagName('ide')[0];
  const out = {num:g(ide,'nNF'), serie:g(ide,'serie')||'1', chave:(inf.getAttribute('Id')||'').replace(/^NFe/,''), cnpj: emit ? (g(emit,'CNPJ')||g(emit,'CPF')) : '', fornNome: emit ? g(emit,'xNome') : '', emissao:(g(ide,'dhEmi')||g(ide,'dEmi')).slice(0,10), total:parseFloat(g(inf.getElementsByTagName('ICMSTot')[0]||inf,'vNF'))||0, itens:dets, dups};
  if(!out.num) throw new Error('Não encontrei o número da nota no XML.');
  if(!out.total) out.total = +dets.reduce((s,i)=>s+i.qtd*i.preco,0).toFixed(2);
  return out;
}
function xmlExemplo(o){
  const f = forn(o.fornecedor), tot = ocTotal(o), num = String(7900 + o.id*7);
  const dups = gerarParcelas(tot, o.pag.n||1, isoPlus(today(), o.pag.intervalo||30), o.pag.intervalo||30);
  const chave = ('35' + dPlus(0).slice(2,4) + dPlus(0).slice(5,7) + digits(f.doc).padEnd(14,'0') + '55001' + num.padStart(9,'0') + '1' + '12345678').padEnd(44,'0').slice(0,44);
  return '<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe'+chave+'" versao="4.00">'+
    '<ide><nNF>'+num+'</nNF><serie>1</serie><dhEmi>'+today()+'T09:30:00-03:00</dhEmi></ide>'+
    '<emit><CNPJ>'+digits(f.doc)+'</CNPJ><xNome>'+esc(f.nome)+'</xNome></emit>'+
    o.itens.map((it,i)=>'<det nItem="'+(i+1)+'"><prod><cProd>'+(it.produtoId||('X'+i))+'</cProd><xProd>'+esc(itNome(it))+'</xProd><uCom>'+esc(itUn(it))+'</uCom><qCom>'+it.qtd+'</qCom><vUnCom>'+it.preco+'</vUnCom></prod></det>').join('')+
    '<total><ICMSTot><vNF>'+tot.toFixed(2)+'</vNF></ICMSTot></total>'+
    '<cobr>'+dups.map((d,i)=>'<dup><nDup>'+String(i+1).padStart(3,'0')+'</nDup><dVenc>'+d.venc+'</dVenc><vDup>'+d.valor.toFixed(2)+'</vDup></dup>').join('')+'</cobr>'+
    '</infNFe></NFe></nfeProc>';
}
function acharForn(d){
  const c = digits(d.cnpj);
  let f = c && S.fornecedores.find(x => digits(x.doc)===c);
  if(!f && d.fornNome){ const nm = d.fornNome.toLowerCase(); f = S.fornecedores.find(x => x.nome.toLowerCase()===nm); }
  return f ? f.id : null;
}
function cadastrarForn(d){
  const f = {id:newId('FO'), nome:d.fornNome || ('Fornecedor '+d.cnpj), doc:d.cnpj, cidade:'', telefone:'', whatsapp:''};
  S.fornecedores.push(f); save(); return f.id;
}
const ocsAbertas = fid => S.ocs.filter(o => o.fornecedor===fid && o.status==='Aguardando nota');
function prepararNF(nf, manual){
  const d = nf.dados;
  nf.fornId = manual ? nf.manual.fornecedor : acharForn(d);
  if(nf.ocId && !(S.ocs.find(o=>o.id===nf.ocId && o.fornecedor===nf.fornId && o.status==='Aguardando nota'))) nf.ocId = null;
  if(!nf.ocId && nf.fornId){ const ab = ocsAbertas(nf.fornId); const tot = ab.find(o=>Math.abs(ocTotal(o)-d.total)<0.05); nf.ocId = (tot || ab[0] || {}).id || null; }
  const o = S.ocs.find(x=>x.id===nf.ocId);
  nf.parc = {n: d.dups.length || (o ? o.pag.n : 1), venc1: d.dups[0] ? d.dups[0].venc : isoPlus(d.emissao||today(), o ? o.pag.intervalo : 30), intervalo: o ? o.pag.intervalo : 30, forma: o ? o.pag.forma : 'Boleto'};
  nf.editParc = !d.dups.length;
  casarItens(nf);
}
function casarItens(nf){
  const d = nf.dados; if(!d) return; const o = S.ocs.find(x=>x.id===nf.ocId);
  if(!d.itens.length && o && nf.modo==='digitar') d.itens = o.itens.map(it => ({cod:'', desc:itNome(it), un:itUn(it), qtd:it.qtd, preco:it.preco, produtoId:it.produtoId||''}));
  d.itens.forEach((it, i) => {
    if(it.produtoId) return;
    if(it.cod && prod(it.cod)){ it.produtoId = it.cod; return; }
    const nm = it.desc.toLowerCase();
    const porNome = S.produtos.find(p => p.nome.toLowerCase()===nm);
    if(porNome){ it.produtoId = porNome.id; return; }
    if(o && o.itens[i] && o.itens[i].produtoId) it.produtoId = o.itens[i].produtoId;
    else it.produtoId = '';
  });
}
function conferir(nf, o){
  const d = nf.dados, rows = [];
  const ok = (a, b) => Math.abs(a-b) < 0.005;
  rows.push({l:'Fornecedor', oc:forn(o.fornecedor).nome, nf:d.fornNome || forn(nf.fornId).nome, ok: nf.fornId===o.fornecedor});
  const usados = new Set();
  o.itens.forEach((it, i) => {
    let j = d.itens.findIndex((x,k) => !usados.has(k) && it.produtoId && x.produtoId===it.produtoId);
    if(j<0 && d.itens[i] && !usados.has(i)) j = i;
    const x = j>=0 ? d.itens[j] : null; if(j>=0) usados.add(j);
    rows.push({l:'Qtd. · '+itNome(it), oc:fmt(it.qtd,3)+' '+itUn(it), nf: x ? fmt(x.qtd,3)+' '+(x.un||'') : 'não veio', ok: x && ok(+x.qtd, it.qtd)});
    rows.push({l:'Preço unit. · '+itNome(it), oc:brl(it.preco), nf: x ? brl(x.preco) : '—', ok: x && ok(+x.preco, it.preco)});
  });
  d.itens.forEach((x,k) => { if(!usados.has(k) && d.itens.length) rows.push({l:'Item a mais na nota', oc:'—', nf:x.desc+' · '+fmt(x.qtd,3)+' '+x.un, ok:false}); });
  rows.push({l:'Valor total', oc:brl(ocTotal(o)), nf:brl(d.total), ok: Math.abs(ocTotal(o)-d.total) < 0.05});
  const np = d.dups.length || nf.parc.n;
  rows.push({l:'Pagamento', oc:pagTxt(o.pag), nf: np+' parcela(s)', ok: np===o.pag.n});
  if(!d.itens.length) rows.splice(1, rows.length-3); // digitada sem itens: confere só fornecedor, total e pagamento
  return {rows, difs: rows.filter(r=>!r.ok).length, dif: +(d.total - ocTotal(o)).toFixed(2)};
}
function parcelasNF(nf){
  const d = nf.dados;
  if(!nf.editParc && d.dups.length) return d.dups.map(x=>({n:x.n, venc:x.venc, valor:x.valor}));
  if(!(nf.parc.n>0) || !nf.parc.venc1) return [];
  return gerarParcelas(d.total, nf.parc.n, nf.parc.venc1, nf.parc.intervalo||30);
}
function catPadrao(itens){
  const fams = itens.map(it => { const p = prod(it.produtoId); return p ? grupo(p.grupo).fam : null; });
  if(fams.includes('04')) return 'CA2';
  if(fams.includes('05')) return 'CA3';
  if(fams.some(f => f==='01'||f==='02'||f==='03')) return 'CA1';
  return itens.some(it => /pe[cç]a|correia|rolamento|filtro|mec[aâ]n|trator/i.test(itNome(it)||it.desc||'')) ? 'CA3' : 'CA6';
}
const parcLista = ps => '<div class="parcs">'+ps.map(p=>'<div class="parc"><span><b>'+esc(p.n)+'</b> · vence '+dbr(p.venc)+'</span><b>'+brl(p.valor)+'</b></div>').join('')+'</div>';

// ================= Render: Compras =================
function ocAprovTxt(o, tot){
  if(!(tot>0)) return '';
  if(tot <= lim()) return '<div class="note n-ok">Até '+brl(lim())+': não precisa de aprovação. '+(o.tipo==='imediata'?'A compra fica registrada na hora.':'A ordem segue direto para o fornecedor.')+'</div>';
  return o.tipo==='imediata' ? '<div class="note n-warn">Acima de '+brl(lim())+'. Como é imediata, a compra segue na hora e o gestor confirma depois.</div>'
    : '<div class="note n-warn">Acima de '+brl(lim())+': a ordem vai para aprovação do gestor antes de seguir para o fornecedor.</div>';
}
const ocBtnTxt = (o, tot) => o.tipo==='imediata' ? 'Registrar compra imediata' : (tot > lim() ? 'Enviar para aprovação' : 'Enviar ao fornecedor');

function vCompras(P){
  if(ui.oc) return vNovaOC(P);
  if(ui.ocId) return vOC(P, ui.ocId);
  const f = ui.ocFiltro;
  const filtros = {todas:o=>o.status!=='Cancelada', aprovacao:o=>o.status==='Aguardando aprovação', nota:o=>o.status==='Aguardando nota', imediatas:o=>o.tipo==='imediata' && o.status!=='Cancelada', recebidas:o=>o.status==='Recebida'};
  const lista = S.ocs.filter(filtros[f]||filtros.todas).slice().reverse();
  const nApr = S.ocs.filter(o=>o.status==='Aguardando aprovação').length, nConf = S.ocs.filter(o=>o.conf==='pendente').length;
  const semNota = S.ocs.filter(o=>o.tipo==='imediata' && o.status==='Aguardando nota');
  const chip = (id, t) => '<button class="chip'+(f===id?' on':'')+'" aria-pressed="'+(f===id)+'" onclick="ui.ocFiltro=\''+id+'\';render()">'+t+'</button>';
  let h = pageHead(P, 'Toda compra começa por uma ordem. A nota fiscal é lançada contra ela e vira estoque e contas a pagar.',
    '<div class="row"><button class="btn" onclick="A.pg(\'32203\')">Lançar nota</button><button class="btn pri" onclick="A.pg(\'32201\',{novo:true})">+ Ordem de compra</button></div>');
  if(nApr || nConf) h += '<a class="alerta" href="#p32202" onclick="event.preventDefault();A.pg(\'32202\')"><span><b>'+(nApr+nConf)+' para aprovar</b> · '+[nApr?nApr+' ordem(ns) acima de '+brl0(lim()):'', nConf?nConf+' compra(s) imediata(s) para confirmar':''].filter(Boolean).join(' e ')+'</span><span aria-hidden="true">›</span></a>';
  if(semNota.length) h += '<div class="note n-warn" style="margin-bottom:14px"><b>'+semNota.length+' compra(s) imediata(s) sem nota.</b> '+esc(semNota.map(ocTitulo).join('; '))+' — lance a nota quando ela chegar.</div>';
  h += '<div class="filt">'+chip('todas','Todas')+chip('aprovacao','Aguardando aprovação')+chip('nota','Aguardando nota')+chip('imediatas','Imediatas')+chip('recebidas','Recebidas')+'</div>';
  h += lista.length ? '<div class="lista">'+lista.map(ocCard).join('')+'</div>' : '<div class="card empty">Nenhuma ordem neste filtro.</div>';
  return h;
}
function ocCard(o){
  const st = stOC(o), nf = o.nfId ? S.nfs.find(n=>n.id===o.nfId) : null;
  return '<button class="linha" onclick="A.pg(\'32201\',{id:'+o.id+'})"><span class="l1"><span class="mut">'+ocNum(o)+' · '+dCurta(o.data)+'</span>'+(o.tipo==='imediata'?' <span class="badge b-warn">Imediata</span>':'')+' '+statusBadge(st)+(o.conf==='pendente'?' <span class="badge b-warn">Confirmar</span>':'')+'</span>'+
    '<span class="l2"><b>'+esc(ocTitulo(o))+'</b><b>'+brl(ocTotal(o))+'</b></span>'+
    '<span class="l3"><span>'+esc(forn(o.fornecedor).nome)+'</span><span>'+esc(pagTxt(o.pag))+'</span></span>'+
    (nf?'<span class="l3"><span class="ok">Nota vinculada: NF '+esc(nf.num)+'</span></span>':'')+'</button>';
}
function vNovaOC(P){
  const o = ui.oc, tot = o.itens.reduce((s,it)=>s+(pnum(it.qtd)||0)*(pnum(it.preco)||0),0), im = o.tipo==='imediata';
  let h = subCrumb(P, 'Nova ordem')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Nova ordem de compra</h1></div><button class="btn" onclick="A.pg(\'32201\')">Cancelar</button></div>';
  h += '<div class="card stack">'+(o.err?'<div class="note n-red" role="alert">'+esc(o.err)+'</div>':'');
  h += '<fieldset class="fs"><legend>Tipo de compra</legend><div class="seg2">'+
    '<button type="button" class="opcao'+(!im?' on':'')+'" aria-pressed="'+!im+'" onclick="A.ocSet(\'tipo\',\'normal\',true)"><b>Normal</b><small>Planejada, aguarda a nota</small></button>'+
    '<button type="button" class="opcao'+(im?' on warn':'')+'" aria-pressed="'+im+'" onclick="A.ocSet(\'tipo\',\'imediata\',true)"><b>Imediata</b><small>Urgente, segue na hora</small></button></div></fieldset>';
  if(im) h += '<div class="note n-warn">Compra imediata: a ordem já nasce liberada. Use quando não dá para esperar — máquina parada, animal doente, chuva chegando. A nota pode ser vinculada depois.</div>'+
    '<label class="f"><span>Motivo da urgência <span class="req" aria-hidden="true">*</span></span><textarea class="i" rows="2" oninput="A.ocSet(\'motivo\',this.value)" placeholder="Ex.: correia do trator arrebentou no meio do plantio">'+esc(o.motivo)+'</textarea></label>'+
    '<label class="f" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" '+(o.jaComprado?'checked':'')+' onchange="A.ocSet(\'jaComprado\',this.checked)" style="width:22px;height:22px;accent-color:var(--g)">Já comprei, só estou registrando</label>';
  h += '<label class="f"><span>Fornecedor <span class="req" aria-hidden="true">*</span></span><select class="i" onchange="A.ocSet(\'fornecedor\',this.value,true)"><option value="">Selecione…</option>'+S.fornecedores.map(f=>'<option value="'+f.id+'" '+(o.fornecedor===f.id?'selected':'')+'>'+esc(f.nome)+'</option>').join('')+'</select><span class="h">Não está na lista? Cadastre na <a href="#p32101" onclick="event.preventDefault();A.pg(\'32101\')">pág. 32101</a>.</span></label>';
  h += '<div class="stack" style="gap:10px"><h2 style="font-size:17px">Itens</h2>'+o.itens.map((it,i) => {
    const p = prod(it.produtoId), outro = it.produtoId==='';
    return '<div class="item-oc"><div class="formgrid">'+
      '<label class="f wide">Material<select class="i" onchange="A.ocIt('+i+',\'produtoId\',this.value,true)"><option value="" '+(outro?'selected':'')+'>Outro (serviço ou item sem estoque)</option>'+S.produtos.map(x=>'<option value="'+x.id+'" '+(it.produtoId===x.id?'selected':'')+'>'+esc(x.codigo+' · '+x.nome)+'</option>').join('')+'</select></label>'+
      (outro?'<label class="f">Descrição<input class="i" value="'+esc(it.desc)+'" oninput="A.ocIt('+i+',\'desc\',this.value)" placeholder="Ex.: Correia do trator"></label><label class="f">Unidade<input class="i" value="'+esc(it.un)+'" oninput="A.ocIt('+i+',\'un\',this.value)" placeholder="un, serv, sc…"></label>':'')+
      '<label class="f">Quantidade'+(p?' ('+esc(p.un)+')':'')+'<input class="i" inputmode="decimal" value="'+esc(it.qtd)+'" oninput="A.ocIt('+i+',\'qtd\',this.value)"></label>'+
      '<label class="f">Preço unitário (R$)<input class="i" inputmode="decimal" value="'+esc(it.preco)+'" oninput="A.ocIt('+i+',\'preco\',this.value)" placeholder="0,00"></label></div>'+
      '<div class="row" style="justify-content:space-between;margin-top:8px"><span class="mut">Subtotal <b id="ocItT'+i+'">'+brl((pnum(it.qtd)||0)*(pnum(it.preco)||0))+'</b></span>'+(o.itens.length>1?'<button class="btn sm danger" onclick="A.ocDel('+i+')">Remover</button>':'')+'</div></div>';
  }).join('')+'<button class="btn" style="align-self:flex-start" onclick="A.ocAdd()">+ Adicionar item</button></div>';
  const pn = o.pag.n;
  h += '<div class="formgrid"><label class="f">'+(im?'Data da compra':'Previsão de entrega')+'<input type="date" class="i" value="'+esc(o.entrega)+'" onchange="A.ocSet(\'entrega\',this.value)"></label>'+
    '<label class="f">Forma de pagamento<select class="i" onchange="A.ocPag(\'forma\',this.value)">'+FORMAS.map(x=>'<option '+(o.pag.forma===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
    '<div class="f wide"><span>Parcelas</span><div class="chips">'+[1,2,3,4].map(n=>'<button type="button" class="chip'+(pn===n?' on':'')+'" aria-pressed="'+(pn===n)+'" onclick="A.ocPag(\'n\','+n+',true)">'+(n===1?'À vista':n+'x')+'</button>').join('')+
    '<label class="sr" for="ocInt">Intervalo entre parcelas</label><select id="ocInt" class="i" style="width:auto;min-height:44px" onchange="A.ocPag(\'intervalo\',this.value)">'+[7,15,28,30,45,60].map(d=>'<option value="'+d+'" '+(o.pag.intervalo===d?'selected':'')+'>'+(pn===1?'vence em ':'a cada ')+d+' dias</option>').join('')+'</select></div></div></div>';
  h += '<div class="totbox"><span>Total da ordem</span><b id="ocTot">'+brl(tot)+'</b></div><div id="ocAprov">'+ocAprovTxt(o, tot)+'</div>';
  h += '<div class="row" style="justify-content:flex-end"><button class="btn" onclick="A.ocSalvar(true)">Salvar como rascunho</button><button class="btn pri'+(im?' btn-warn':'')+'" id="ocBtn" onclick="A.ocSalvar(false)">'+ocBtnTxt(o, tot)+'</button></div></div>';
  return h;
}
function vOC(P, id){
  const o = S.ocs.find(x=>x.id===id); if(!o) return '<div class="empty">Ordem não encontrada.</div>';
  const nf = o.nfId ? S.nfs.find(n=>n.id===o.nfId) : null, st = stOC(o);
  let h = subCrumb(P, ocNum(o))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+ocNum(o)+' · '+esc(ocTitulo(o))+'</h1><p>'+esc(forn(o.fornecedor).nome)+' · criada em '+dbr(o.data)+' por '+esc(PERFIL_NOME[o.por]||o.por)+'</p></div><div class="row">'+(o.tipo==='imediata'?'<span class="badge b-warn">Imediata</span>':'')+statusBadge(st)+'</div></div>';
  if(o.status==='Aguardando aprovação') h += '<div class="note n-warn" style="margin-bottom:14px"><b>Aguardando aprovação do gestor</b> (acima de '+brl(lim())+'). '+(ehGestor()?'<a href="#p32202" onclick="event.preventDefault();A.pg(\'32202\')">Abrir aprovações</a>':'Para testar, troque o perfil no topo para <b>Gestor / proprietário</b>.')+'</div>';
  if(o.conf==='pendente') h += '<div class="note n-warn" style="margin-bottom:14px">Compra imediata acima do limite: o gestor ainda vai confirmar.</div>';
  if(o.conf==='questionada') h += '<div class="note n-warn" style="margin-bottom:14px"><b>O gestor perguntou:</b> '+esc(o.pergunta)+'</div>';
  if(o.status==='Recusada') h += '<div class="note n-red" style="margin-bottom:14px"><b>Recusada pelo gestor.</b> '+esc(o.motivoRec||'')+'</div>';
  h += '<div class="card stack">';
  if(o.motivo) h += '<div class="note n-info"><b>'+(o.tipo==='imediata'?'Motivo da urgência':'Justificativa')+':</b> '+esc(o.motivo)+'</div>';
  h += '<div class="tbox"><table><thead><tr><th>Item</th><th class="n">Quantidade</th><th class="n">Preço unit.</th><th class="n">Total</th></tr></thead><tbody>'+
    o.itens.map(it=>'<tr><td>'+esc(itNome(it))+(it.produtoId?'<br><span class="code">'+esc(prod(it.produtoId).codigo)+' · entra no estoque</span>':'<br><span class="mut" style="font-size:13px">Sem controle de estoque</span>')+'</td><td class="n">'+fmt(it.qtd,3)+' '+esc(itUn(it))+'</td><td class="n">'+brl(it.preco)+'</td><td class="n">'+brl(it.qtd*it.preco)+'</td></tr>').join('')+
    '<tr class="tot"><td colspan="3">Total da ordem</td><td class="n">'+brl(ocTotal(o))+'</td></tr></tbody></table></div>';
  h += '<div class="kv"><div><span>'+(o.tipo==='imediata'?'Data da compra':'Previsão de entrega')+'</span><b>'+dbr(o.entrega)+'</b></div><div><span>Pagamento</span><b>'+esc(pagTxt(o.pag))+'</b></div><div><span>Fornecedor</span><b>'+esc(forn(o.fornecedor).nome)+'</b></div><div><span>Nota fiscal</span><b>'+(nf?'NF '+esc(nf.num):'—')+'</b></div></div>';
  if(nf){ const ts = S.titulos.filter(t=>t.origem && t.origem.t==='nf' && t.origem.id===nf.id); h += '<div class="row"><span class="integr">NF '+esc(nf.num)+' · '+ts.length+' parcela(s) em contas a pagar</span><button class="btn sm" onclick="A.pg(\'41201\',{id:'+(ts[0]||{}).id+'})">Ver parcelas</button></div>'; }
  const acts = [];
  if(o.status==='Rascunho') acts.push('<button class="btn pri" onclick="A.ocEnviar('+o.id+')">Enviar</button>');
  if(o.status==='Aguardando nota') acts.push('<button class="btn pri" onclick="A.pg(\'32203\',{ocId:'+o.id+'})">Lançar nota desta ordem</button>');
  if(['Rascunho','Aguardando aprovação','Aguardando nota'].includes(o.status)) acts.push('<button class="btn danger" onclick="A.ocCancelar('+o.id+')">Cancelar ordem</button>');
  if(acts.length) h += '<div class="row">'+acts.join('')+'</div>';
  h += '<div><h3 style="font-size:16px;margin-bottom:6px">Histórico</h3>'+(o.hist||[]).map(x=>'<div class="hist"><span class="mut">'+dbr(x.data)+'</span> · '+esc(x.txt)+'</div>').join('')+'</div>';
  return h + '</div>';
}
function vAprovCompras(P){
  const antes = S.ocs.filter(o => o.status==='Aguardando aprovação' || ((ui.aprC[o.id]||{}).feito && (ui.aprC[o.id]||{}).sec==='a'));
  const imed = S.ocs.filter(o => o.conf==='pendente' || ((ui.aprC[o.id]||{}).feito && (ui.aprC[o.id]||{}).sec==='i'));
  const g = ehGestor();
  let h = pageHead(P, 'Compras acima de '+brl(lim())+' passam pelo gestor. As imediatas seguem na hora e são confirmadas depois.');
  if(!g) h += '<div class="note n-warn" style="margin-bottom:14px">Você está no perfil <b>'+esc(PERFIL_NOME[ui.perfil])+'</b>. Para aprovar, troque o perfil no topo para <b>Gestor / proprietário</b>.</div>';
  const card = (o, sec) => {
    const st = ui.aprC[o.id]||{};
    let c = '<div class="card stack apr"><div class="row" style="justify-content:space-between"><span class="mut">'+ocNum(o)+' · pedida por '+esc(PERFIL_NOME[o.por]||o.por)+' · '+dCurta(o.data)+'</span>'+(o.tipo==='imediata'?'<span class="badge b-warn">Imediata</span>':'')+'</div>'+
      '<div class="row" style="justify-content:space-between;align-items:flex-start"><div><b style="font-size:17px">'+esc(ocTitulo(o))+'</b><br><span class="mut">'+esc(forn(o.fornecedor).nome)+' · '+esc(pagTxt(o.pag))+'</span></div><span class="big" style="font-size:24px">'+brl(ocTotal(o))+'</span></div>'+
      (o.motivo?'<div class="note n-info" style="font-size:14px">“'+esc(o.motivo)+'”</div>':'');
    if(st.feito) return c + '<div class="note '+(st.no||st.q?'n-warn':'n-ok')+'">'+esc(st.feito)+'</div></div>';
    if(st.modo==='nao') c += '<label class="f">'+(sec==='a'?'Motivo da recusa':'O que você quer perguntar?')+'<input class="i" oninput="A.aprC('+o.id+',\'motivo\',this.value)" placeholder="'+(sec==='a'?'Ex.: esperar a próxima safra':'Ex.: tem a nota da oficina?')+'"></label>'+
      '<div class="row"><button class="btn" onclick="A.aprC('+o.id+',\'modo\',\'\')">Voltar</button><button class="btn danger" onclick="A.'+(sec==='a'?'ocRecusar':'ocQuestionar')+'('+o.id+')">'+(sec==='a'?'Confirmar recusa':'Enviar pergunta')+'</button></div>';
    else c += '<div class="seg2"><button class="btn" '+(g?'':'disabled')+' onclick="A.aprC('+o.id+',\'modo\',\'nao\')">'+(sec==='a'?'Recusar':'Questionar')+'</button><button class="btn pri" '+(g?'':'disabled')+' onclick="A.'+(sec==='a'?'ocAprovar':'ocConfirmar')+'('+o.id+')">'+(sec==='a'?'Aprovar':'Confirmar')+'</button></div>';
    return c + '</div>';
  };
  h += '<h2 class="sec">Antes de comprar</h2>'+(antes.length ? '<div class="lista">'+antes.map(o=>card(o,'a')).join('')+'</div>' : '<div class="card empty">Nenhuma ordem aguardando aprovação.</div>');
  h += '<h2 class="sec">Compras imediatas para confirmar</h2>'+(imed.length ? '<div class="lista">'+imed.map(o=>card(o,'i')).join('')+'</div>' : '<div class="card empty">Nenhuma compra imediata para confirmar.</div>');
  h += '<div class="card row" style="justify-content:space-between;margin-top:16px"><div><span class="mut" style="font-size:13px">Limite sem aprovação</span><br><b style="font-size:20px">'+brl(lim())+'</b></div>'+
    (g?'<form class="row" onsubmit="event.preventDefault();A.setLimite(document.getElementById(\'limIn\').value)"><label class="sr" for="limIn">Novo limite</label><input id="limIn" class="i" style="width:140px" inputmode="decimal" placeholder="'+vin(lim())+'"><button class="btn" type="submit">Alterar</button></form>':'<span class="mut" style="font-size:13px">Só o gestor altera</span>')+'</div>';
  return h;
}
function vNF(P){
  const nf = ui.nf;
  let h = pageHead(P, 'Importe o XML da NF-e ou digite os dados. A nota é conferida com a ordem de compra e, ao confirmar, vira estoque e contas a pagar.');
  if(ui.nfOk){
    const k = ui.nfOk, n = S.nfs.find(x=>x.id===k.nf), o = S.ocs.find(x=>x.id===k.oc);
    h += '<div class="card stack" style="border:2px solid var(--g)"><h2 style="font-size:20px">Nota lançada</h2><p style="margin:0">NF '+esc(n.num)+' · '+esc(forn(n.fornecedor).nome)+' · <b>'+brl(k.total)+'</b></p>'+
      '<div class="note n-ok">• '+k.parc+' parcela(s) em contas a pagar — a primeira vence em '+dbr(k.primeiro.venc)+'<br>• '+(k.est?k.est+' item(ns) entraram no estoque':'nenhum item de estoque (serviços / itens sem controle)')+'<br>• '+ocNum(o)+' ficou como <b>Recebida</b></div>'+
      '<div class="row"><button class="btn pri" onclick="A.pg(\'41201\')">Ver contas a pagar</button>'+(k.est?'<button class="btn" onclick="A.pg(\'31202\')">Ver estoque</button>':'')+'<button class="btn" onclick="A.pg(\'32203\')">Lançar outra nota</button></div></div>';
    return h;
  }
  const xml = nf.modo==='xml';
  h += '<div class="seg2" style="margin-bottom:16px;max-width:420px"><button class="opcao'+(xml?' on':'')+'" aria-pressed="'+xml+'" onclick="A.nfModo(\'xml\')"><b>Importar XML</b></button><button class="opcao'+(!xml?' on':'')+'" aria-pressed="'+!xml+'" onclick="A.nfModo(\'digitar\')"><b>Digitar</b></button></div>';
  if(!nf.dados){
    if(xml){
      h += '<div class="card stack">'+(nf.xmlErr?'<div class="note n-red" role="alert">'+esc(nf.xmlErr)+'</div>':'')+
        '<label class="drop" for="xmlIn"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12v6M9 15l3 3 3-3"/></svg><b>Escolher arquivo XML da nota</b><span class="mut">O fornecedor manda por e-mail ou WhatsApp</span></label><input id="xmlIn" class="sr" type="file" accept=".xml,text/xml,application/xml" onchange="A.nfArquivo(this)">'+
        '<div class="row" style="justify-content:space-between"><span class="mut" style="font-size:14px">Sem um XML à mão para testar?</span><button class="btn" onclick="A.nfExemplo()">Usar XML de exemplo</button></div>'+
        '<p class="mut" style="font-size:13px;margin:0">Busca automática das notas emitidas para o produtor (pela chave ou pelo CNPJ/CPF) fica para a versão com servidor.</p></div>';
    } else {
      const m = nf.manual;
      h += '<div class="card stack">'+(nf.err?'<div class="note n-red" role="alert">'+esc(nf.err)+'</div>':'')+'<div class="formgrid">'+
        '<label class="f"><span>Número da nota <span class="req" aria-hidden="true">*</span></span><input class="i" inputmode="numeric" value="'+esc(m.num)+'" oninput="A.nfM(\'num\',this.value)"></label>'+
        '<label class="f">Série<input class="i" value="'+esc(m.serie)+'" oninput="A.nfM(\'serie\',this.value)"></label>'+
        '<label class="f wide"><span>Fornecedor <span class="req" aria-hidden="true">*</span></span><select class="i" onchange="A.nfM(\'fornecedor\',this.value)"><option value="">Selecione…</option>'+S.fornecedores.map(f=>'<option value="'+f.id+'" '+(m.fornecedor===f.id?'selected':'')+'>'+esc(f.nome)+'</option>').join('')+'</select></label>'+
        '<label class="f">Emissão<input type="date" class="i" value="'+esc(m.emissao)+'" onchange="A.nfM(\'emissao\',this.value)"></label>'+
        '<label class="f"><span>Valor total (R$) <span class="req" aria-hidden="true">*</span></span><input class="i" inputmode="decimal" value="'+esc(m.total)+'" oninput="A.nfM(\'total\',this.value)" placeholder="0,00"></label></div>'+
        '<div class="row" style="justify-content:flex-end"><button class="btn pri" onclick="A.nfManualOk()">Continuar</button></div></div>';
    }
    return h;
  }
  // ---- Nota lida: conferência ----
  const d = nf.dados, o = S.ocs.find(x=>x.id===nf.ocId), f = nf.fornId ? forn(nf.fornId) : null, ab = nf.fornId ? ocsAbertas(nf.fornId) : [];
  h += '<div class="card stack" style="margin-bottom:14px"><div class="row" style="justify-content:space-between"><h2 style="font-size:18px">'+(xml?'Dados do XML':'Dados da nota')+'</h2><button class="btn sm" onclick="A.nfLimpar()">Trocar nota</button></div>'+
    '<div class="kv"><div><span>Nota</span><b>NF '+esc(d.num)+' · série '+esc(d.serie)+'</b></div><div><span>Fornecedor</span><b>'+esc(f?f.nome:d.fornNome)+'</b></div><div><span>Emissão</span><b>'+dbr(d.emissao)+'</b></div><div><span>Valor total</span><b>'+brl(d.total)+'</b></div></div>'+
    (d.chave?'<div class="pdm">Chave de acesso: '+esc(d.chave.replace(/(\d{4})/g,'$1 ').trim())+'</div>':'')+
    (!f?'<div class="note n-warn">O fornecedor desta nota (CNPJ '+esc(d.cnpj)+') ainda não está cadastrado. Ele será cadastrado automaticamente ao registrar a compra.</div>':'')+'</div>';
  h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Ordem de compra</h2>';
  if(o) h += '<div class="row" style="justify-content:space-between"><div><span class="badge b-ok">Ordem encontrada</span><br><b>'+ocNum(o)+' · '+esc(ocTitulo(o))+'</b><br><span class="mut">'+brl(ocTotal(o))+' · '+esc(pagTxt(o.pag))+'</span></div>'+
    (ab.length>1?'<label class="f">Trocar<select class="i" onchange="A.nfOC(this.value)">'+ab.map(x=>'<option value="'+x.id+'" '+(x.id===o.id?'selected':'')+'>'+ocNum(x)+' · '+esc(ocTitulo(x))+' · '+brl(ocTotal(x))+'</option>').join('')+'</select></label>':'')+'</div>';
  else h += '<div class="note n-warn">'+(ab.length?'Escolha a qual ordem esta nota pertence.':'Nenhuma ordem de compra aguardando nota para '+esc(f?f.nome:d.fornNome)+'. Toda nota precisa estar ligada a uma ordem.')+'</div>'+
    '<div class="row">'+(ab.length?'<select class="i" style="max-width:420px" onchange="A.nfOC(this.value)"><option value="">Selecione a ordem…</option>'+ab.map(x=>'<option value="'+x.id+'">'+ocNum(x)+' · '+esc(ocTitulo(x))+' · '+brl(ocTotal(x))+'</option>').join('')+'</select>':'')+'<button class="btn btn-warn" onclick="A.nfImediata()">Registrar como compra imediata</button></div>';
  h += '</div>';
  if(!o) return h;
  if(d.itens.length) h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Itens da nota → estoque</h2><div class="tbox"><table><thead><tr><th>Item na nota</th><th class="n">Qtd.</th><th class="n">Preço</th><th>Entra no estoque como</th></tr></thead><tbody>'+
    d.itens.map((it,i)=>'<tr><td>'+esc(it.desc)+'</td><td class="n">'+fmt(it.qtd,3)+' '+esc(it.un)+'</td><td class="n">'+brl(it.preco)+'</td><td><label class="sr" for="nfit'+i+'">Material do item '+(i+1)+'</label><select id="nfit'+i+'" class="i" style="min-width:220px" onchange="A.nfIt('+i+',\'produtoId\',this.value,true)"><option value="">Não entra no estoque</option>'+S.produtos.map(p=>'<option value="'+p.id+'" '+(it.produtoId===p.id?'selected':'')+'>'+esc(p.codigo+' · '+p.nome)+'</option>').join('')+'</select></td></tr>').join('')+'</tbody></table></div></div>';
  const c = conferir(nf, o);
  h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Conferência</h2><div class="tbox"><table class="conf"><thead><tr><th></th><th>Ordem</th><th>Nota</th><th></th></tr></thead><tbody>'+
    c.rows.map(r=>'<tr><td>'+esc(r.l)+'</td><td>'+esc(r.oc)+'</td><td>'+esc(r.nf)+'</td><td>'+(r.ok?'<span class="badge b-ok">Confere</span>':'<span class="badge b-red">Diferente</span>')+'</td></tr>').join('')+'</tbody></table></div>'+
    (c.difs ? '<div class="note n-warn"><b>'+c.difs+' diferença(s)</b>'+(c.dif?' · a nota está '+brl(Math.abs(c.dif))+(c.dif>0?' acima':' abaixo')+' da ordem':'')+'. Confira com o fornecedor antes de lançar.</div><label class="f" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" '+(nf.conferi?'checked':'')+' onchange="A.nfSet(\'conferi\',this.checked)" style="width:22px;height:22px;accent-color:var(--g)">Conferi e quero lançar mesmo assim</label>'
      : '<div class="note n-ok"><b>Tudo confere com a ordem de compra.</b></div>')+'</div>';
  const ps = parcelasNF(nf);
  h += '<div class="card stack" style="margin-bottom:14px"><div class="row" style="justify-content:space-between"><h2 style="font-size:18px">Parcelas'+(!nf.editParc&&d.dups.length?' (do XML)':'')+'</h2>'+(!nf.editParc&&d.dups.length?'<button class="btn sm" onclick="A.nfEditParc()">Editar</button>':'')+'</div>';
  if(nf.editParc || !d.dups.length) h += '<div class="chips">'+[1,2,3].map(n=>'<button type="button" class="chip'+(nf.parc.n===n?' on':'')+'" aria-pressed="'+(nf.parc.n===n)+'" onclick="A.nfParc(\'n\','+n+',true)">'+n+'x</button>').join('')+
    '<label class="f" style="flex-direction:row;align-items:center;gap:6px">Outro<input class="i" style="width:72px" inputmode="numeric" value="'+(nf.parc.n>3?nf.parc.n:'')+'" onchange="A.nfParc(\'n\',this.value,true)"></label></div>'+
    '<div class="formgrid"><label class="f">1º vencimento<input type="date" class="i" value="'+esc(nf.parc.venc1)+'" onchange="A.nfParc(\'venc1\',this.value,true)"></label><label class="f">Intervalo<select class="i" onchange="A.nfParc(\'intervalo\',this.value,true)">'+[7,15,28,30,45,60].map(x=>'<option value="'+x+'" '+(nf.parc.intervalo===x?'selected':'')+'>'+x+' dias</option>').join('')+'</select></label></div>';
  h += parcLista(ps);
  h += '<div class="formgrid"><label class="f">Forma de pagamento<select class="i" onchange="A.nfParc(\'forma\',this.value)">'+FORMAS.map(x=>'<option '+(nf.parc.forma===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
    '<label class="f">Categoria da despesa<select class="i" onchange="A.nfSet(\'categoria\',this.value)">'+S.categorias.filter(x=>x.tipo==='saida').map(x=>'<option value="'+x.id+'" '+((nf.categoria||catPadrao(d.itens.length?d.itens:o.itens))===x.id?'selected':'')+'>'+esc(x.nome)+'</option>').join('')+'</select></label></div></div>';
  h += (nf.err?'<div class="note n-red" role="alert" style="margin-bottom:12px">'+esc(nf.err)+'</div>':'')+
    '<div class="card stack"><div class="note n-info">Ao confirmar:<br>• as parcelas entram em <b>Contas a pagar</b><br>• os itens marcados entram no <b>estoque</b><br>• a '+ocNum(o)+' fica como <b>Recebida</b></div><button class="btn pri" style="min-height:54px;font-size:17px" onclick="A.nfConfirmar()">Confirmar entrada da nota</button></div>';
  return h;
}
function rCompras(P){
  const f = ui.rf, rows = S.ocs.filter(o => (!f.cde || o.data>=f.cde) && (!f.cate || o.data<=f.cate) && (!f.cforn || o.fornecedor===f.cforn) && (!f.cst || stOC(o)===f.cst)).slice().reverse();
  const tot = {}; rows.forEach(o => { if(['Cancelada','Recusada','Rascunho'].includes(o.status)) return; tot[o.fornecedor] = (tot[o.fornecedor]||0) + ocTotal(o); });
  let t = '<table><thead><tr><th>Ordem</th><th>Data</th><th>Tipo</th><th>Fornecedor</th><th>Itens</th><th class="n">Total</th><th>Nota</th><th>Situação</th></tr></thead><tbody>'+
    rows.map(o=>{ const nf = o.nfId ? S.nfs.find(n=>n.id===o.nfId) : null; return '<tr class="click" onclick="A.pg(\'32201\',{id:'+o.id+'})"><td>'+ocNum(o)+'</td><td>'+dbr(o.data)+'</td><td>'+(o.tipo==='imediata'?'Imediata':'Normal')+'</td><td>'+esc(forn(o.fornecedor).nome)+'</td><td>'+esc(ocTitulo(o))+'</td><td class="n">'+brl(ocTotal(o))+'</td><td>'+(nf?'NF '+esc(nf.num):'—')+'</td><td>'+statusBadge(stOC(o))+'</td></tr>'; }).join('');
  Object.keys(tot).forEach(k => { t += '<tr class="tot"><td colspan="5">Total '+esc(forn(k).nome)+' (exceto canceladas, recusadas e rascunhos)</td><td class="n">'+brl(tot[k])+'</td><td colspan="2"></td></tr>'; });
  t += '<tr class="tot"><td colspan="5">Total geral</td><td class="n">'+brl(Object.values(tot).reduce((a,b)=>a+b,0))+'</td><td colspan="2">'+rows.length+' ordem(ns)</td></tr></tbody></table>';
  return repWrap(P, 'Ordens de compra por período, fornecedor e situação.', filtDate('cde','De')+filtDate('cate','Até')+filtSel('cforn','Fornecedor',S.fornecedores.map(x=>[x.id,x.nome]))+filtSel('cst','Situação',['Rascunho','Aguardando aprovação','Aguardando nota','Sem nota','Recebida','Recusada','Cancelada'].map(s=>[s,s])), t);
}

// ================= Render: Financeiro =================
function vPagar(P){ return vContas(P, 'pagar'); }
function vReceber(P){ return vContas(P, 'receber'); }
function vContas(P, tipo){
  const F = ui.fin, pg = tipo==='pagar';
  if(F.novo) return vNovoTit(P);
  if(F.id) return vTitulo(P, F.id);
  const todos = S.titulos.filter(t=>t.tipo===tipo);
  const filtros = {abertas:t=>!t.baixa, vencidas:t=>!t.baixa && diasAte(t.venc)<0, semana:t=>!t.baixa && diasAte(t.venc)<=7, mes:t=>!t.baixa && diasAte(t.venc)<=31, pagas:t=>!!t.baixa, todas:()=>true};
  const lista = todos.filter(filtros[F.filtro]||filtros.abertas).sort((a,b) => F.filtro==='pagas' ? (a.baixa.data<b.baixa.data?1:-1) : (a.venc<b.venc?-1:1));
  const ab = todos.filter(t=>!t.baixa), venc = ab.filter(t=>diasAte(t.venc)<0), sem = ab.filter(t=>diasAte(t.venc)>=0 && diasAte(t.venc)<=7);
  const chip = (id, t) => '<button class="chip'+(F.filtro===id?' on':'')+'" aria-pressed="'+(F.filtro===id)+'" onclick="A.finFiltro(\''+id+'\')">'+t+'</button>';
  let h = pageHead(P, pg ? 'Parcelas que a fazenda tem para pagar. As das notas fiscais entram sozinhas pela pág. 32203.' : 'Parcelas que a fazenda tem para receber pelas vendas.',
    '<button class="btn pri" onclick="A.finNovo()">+ '+(pg?'Lançar conta a pagar':'Lançar conta a receber')+'</button>');
  if(F.msg){ h += '<div class="note n-ok" style="margin-bottom:14px">'+esc(F.msg)+'</div>'; F.msg = ''; }
  h += '<div class="grid3" style="margin-bottom:14px"><div class="card mini"><span>Total em aberto</span><b>'+brl(somaVal(ab))+'</b><small>'+ab.length+' parcela(s)</small></div>'+
    '<div class="card mini'+(venc.length?' alerta-red':'')+'"><span>Vencidas</span><b>'+brl(somaVal(venc))+'</b><small>'+venc.length+' parcela(s)</small></div>'+
    '<div class="card mini"><span>Próximos 7 dias</span><b>'+brl(somaVal(sem))+'</b><small>'+sem.length+' parcela(s)</small></div></div>';
  h += '<div class="filt">'+chip('abertas','Em aberto')+chip('vencidas','Vencidas')+chip('semana','Até 7 dias')+chip('mes','Até 30 dias')+chip('pagas',pg?'Pagas':'Recebidas')+chip('todas','Todas')+'</div>';
  if(!lista.length) return h + '<div class="card empty">Nada aqui.</div>';
  // Agrupa por situação de prazo
  const grupos = [];
  const add = (l, ts) => { if(ts.length) grupos.push({l, ts}); };
  if(F.filtro==='pagas') add(pg?'Pagas':'Recebidas', lista);
  else { add('Vencidas', lista.filter(t=>!t.baixa && diasAte(t.venc)<0)); add('Esta semana', lista.filter(t=>!t.baixa && diasAte(t.venc)>=0 && diasAte(t.venc)<=7)); add('Próximas', lista.filter(t=>!t.baixa && diasAte(t.venc)>7)); add(pg?'Pagas':'Recebidas', lista.filter(t=>t.baixa)); }
  grupos.forEach(g => {
    h += '<div class="grp-h"><span>'+g.l+'</span><span>'+brl(somaVal(g.ts))+'</span></div><div class="lista" style="margin-bottom:16px">'+g.ts.map(t => titCard(t)).join('')+'</div>';
  });
  return h;
}
function titCard(t){
  const st = stTit(t), b = ui.fin.baixa && ui.fin.baixa.id===t.id;
  let h = '<div class="linha-w'+(st==='Vencida'?' venc':'')+'"><button class="linha" onclick="A.finAbrir('+t.id+')"><span class="l2"><b>'+esc(t.desc)+' · '+esc(t.parceiro)+'</b><b>'+brl(t.valor)+'</b></span>'+
    '<span class="l3"><span>'+[t.doc, 'parcela '+t.parcela, t.forma].filter(Boolean).map(esc).join(' · ')+'</span><span>'+dCurta(t.venc)+'</span></span>'+
    '<span class="l1">'+statusBadge(st)+' <span class="mut" style="font-size:13px">'+esc(quandoTit(t))+'</span></span></button>';
  if(!t.baixa && !b) h += '<button class="btn sm pri pagar" onclick="A.baixaAbrir('+t.id+')">'+(t.tipo==='pagar'?'Pagar':'Receber')+'</button>';
  if(b) h += baixaForm(t);
  return h + '</div>';
}
function baixaForm(t){
  const b = ui.fin.baixa;
  return '<div class="baixa">'+(b.err?'<div class="note n-red" role="alert">'+esc(b.err)+'</div>':'')+'<div class="formgrid">'+
    '<label class="f">'+(t.tipo==='pagar'?'Saiu da conta':'Entrou na conta')+'<select class="i" onchange="A.baixaSet(\'conta\',this.value)">'+S.contas.map(c=>'<option value="'+c.id+'" '+(b.conta===c.id?'selected':'')+'>'+esc(c.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f">Data<input type="date" class="i" value="'+esc(b.data)+'" onchange="A.baixaSet(\'data\',this.value)"></label>'+
    '<label class="f">Valor (R$)<input class="i" inputmode="decimal" value="'+esc(b.valor)+'" oninput="A.baixaSet(\'valor\',this.value)"><span class="h">Com juros ou desconto, ajuste aqui</span></label></div>'+
    '<div class="row" style="justify-content:flex-end"><button class="btn" onclick="A.baixaFechar()">Cancelar</button><button class="btn pri" onclick="A.baixaOk()">Confirmar '+(t.tipo==='pagar'?'pagamento':'recebimento')+'</button></div></div>';
}
function vTitulo(P, id){
  const t = S.titulos.find(x=>x.id===id); if(!t) return '<div class="empty">Parcela não encontrada.</div>';
  const irmas = S.titulos.filter(x => x.tipo===t.tipo && (t.origem ? (x.origem && x.origem.t===t.origem.t && x.origem.id===t.origem.id) : (x.parceiro===t.parceiro && x.desc===t.desc && x.doc===t.doc))).sort((a,b)=>a.venc<b.venc?-1:1);
  const nf = t.origem && t.origem.t==='nf' ? S.nfs.find(n=>n.id===t.origem.id) : null, oc = nf ? S.ocs.find(o=>o.id===nf.ocId) : null;
  const pg = t.tipo==='pagar', total = somaVal(irmas);
  let h = subCrumb(P, (t.doc||t.desc))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+(pg?'Conta a pagar':'Conta a receber')+'</h1><p>'+esc([t.doc, t.parceiro].filter(Boolean).join(' · '))+'</p></div><button class="btn" onclick="A.finVoltar()">Voltar para a lista</button></div>';
  if(ui.fin.msg){ h += '<div class="note n-ok" style="margin-bottom:14px">'+esc(ui.fin.msg)+'</div>'; ui.fin.msg = ''; }
  h += '<div class="card stack" style="margin-bottom:14px"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><b style="font-size:18px">'+esc(t.desc)+'</b><br><span class="mut">'+brl(total)+(irmas.length>1?' em '+irmas.length+'x':'')+'</span></div></div>'+
    '<div class="kv"><div><span>'+(pg?'Fornecedor / favorecido':'Cliente')+'</span><b>'+esc(t.parceiro)+'</b></div><div><span>Categoria</span><b>'+esc(catg(t.categoria).nome)+'</b></div><div><span>Forma</span><b>'+esc(t.forma||'—')+'</b></div><div><span>Documento</span><b>'+esc(t.doc||'—')+'</b></div></div>'+
    (nf?'<div class="row"><span class="integr">Veio da NF '+esc(nf.num)+(oc?' · '+ocNum(oc):'')+' (pág. 32203)</span>'+(oc?'<button class="btn sm" onclick="A.pg(\'32201\',{id:'+oc.id+'})">Ver ordem de compra</button>':'')+'</div>':'')+'</div>';
  h += '<div class="card stack"><h2 style="font-size:18px">Parcelas</h2><div class="lista">'+irmas.map(x => {
    const st = stTit(x), b = ui.fin.baixa && ui.fin.baixa.id===x.id;
    let c = '<div class="linha-w'+(st==='Vencida'?' venc':'')+(x.id===t.id?' atual':'')+'"><div class="linha"><span class="l2"><b>'+esc(x.parcela)+' · '+brl(x.valor)+'</b>'+statusBadge(st)+'</span><span class="l3"><span>'+esc(quandoTit(x))+(x.baixa?' · '+esc(contaF(x.baixa.conta).nome)+(Math.abs(x.baixa.valor-x.valor)>0.005?' · valor pago '+brl(x.baixa.valor):''):' · vence '+dbr(x.venc))+'</span></span></div>';
    if(!x.baixa && !b) c += '<button class="btn sm pri pagar" onclick="A.baixaAbrir('+x.id+')">Registrar '+(pg?'pagamento':'recebimento')+'</button>';
    if(x.baixa) c += '<button class="btn sm pagar" onclick="A.baixaDesfazer('+x.id+')">Desfazer</button>';
    if(b) c += baixaForm(x);
    return c + '</div>';
  }).join('')+'</div></div>';
  return h;
}
function vNovoTit(P){
  const n = ui.fin.novo, pg = n.tipo==='pagar', ref = pg ? 'fornecedores' : 'clientes', tot = pnum(n.total);
  let h = subCrumb(P, 'Novo lançamento')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+(pg?'Lançar conta a pagar':'Lançar conta a receber')+'</h1><p>'+(pg?'Para contas que não vêm de nota de compra: diárias, energia, arrendamento, impostos…':'Vendas, contratos e outras entradas de dinheiro.')+'</p></div><button class="btn" onclick="A.finVoltar()">Cancelar</button></div>';
  h += '<div class="card stack">'+(n.err?'<div class="note n-red" role="alert">'+esc(n.err)+'</div>':'')+'<div class="formgrid">'+
    '<label class="f">'+(pg?'Fornecedor cadastrado':'Cliente cadastrado')+' <span class="h">Opcional</span><select class="i" onchange="A.tSet(\'parceiroId\',this.value,true)"><option value="">Nenhum (digitar o nome)</option>'+S[ref].map(o=>'<option value="'+o.id+'" '+(n.parceiroId===o.id?'selected':'')+'>'+esc(o.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f"><span>'+(pg?'Pagar para':'Receber de')+' <span class="req" aria-hidden="true">*</span></span><input class="i" value="'+esc(n.parceiro)+'" oninput="A.tSet(\'parceiro\',this.value)" placeholder="'+(pg?'Ex.: Diaristas da colheita':'Ex.: Usina São José')+'" '+(n.parceiroId?'disabled':'')+'></label>'+
    '<label class="f wide"><span>Descrição <span class="req" aria-hidden="true">*</span></span><input class="i" value="'+esc(n.desc)+'" oninput="A.tSet(\'desc\',this.value)" placeholder="'+(pg?'Ex.: Diárias da semana':'Ex.: Cana entregue em novembro')+'"></label>'+
    '<label class="f"><span>Categoria <span class="req" aria-hidden="true">*</span></span><select class="i" onchange="A.tSet(\'categoria\',this.value)"><option value="">Selecione…</option>'+S.categorias.filter(c=>c.tipo===(pg?'saida':'entrada')).map(c=>'<option value="'+c.id+'" '+(n.categoria===c.id?'selected':'')+'>'+esc(c.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f">Documento <span class="h">Opcional</span><input class="i" value="'+esc(n.doc)+'" oninput="A.tSet(\'doc\',this.value)" placeholder="Ex.: contrato, recibo"></label>'+
    '<label class="f"><span>Valor total (R$) <span class="req" aria-hidden="true">*</span></span><input class="i" inputmode="decimal" value="'+esc(n.total)+'" oninput="A.tSet(\'total\',this.value)" placeholder="0,00"></label>'+
    '<label class="f">Forma<select class="i" onchange="A.tSet(\'forma\',this.value)">'+FORMAS.map(x=>'<option '+(n.forma===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
    '<div class="f wide"><span>Parcelas</span><div class="chips">'+[1,2,3,4,6,12].map(k=>'<button type="button" class="chip'+(+n.n===k?' on':'')+'" aria-pressed="'+(+n.n===k)+'" onclick="A.tSet(\'n\','+k+',true)">'+(k===1?'À vista':k+'x')+'</button>').join('')+'</div></div>'+
    '<label class="f"><span>1º vencimento <span class="req" aria-hidden="true">*</span></span><input type="date" class="i" value="'+esc(n.venc1)+'" onchange="A.tSet(\'venc1\',this.value)"></label>'+
    '<label class="f">Intervalo<select class="i" onchange="A.tSet(\'intervalo\',this.value)">'+[7,15,28,30,45,60].map(x=>'<option value="'+x+'" '+(+n.intervalo===x?'selected':'')+'>'+x+' dias</option>').join('')+'</select></label></div>'+
    '<div id="tPrev">'+(tot>0 && n.venc1 ? parcLista(gerarParcelas(tot, n.n, n.venc1, n.intervalo)) : '<span class="mut">Preencha o valor e o 1º vencimento para ver as parcelas.</span>')+'</div>'+
    '<div class="row" style="justify-content:flex-end"><button class="btn" onclick="A.finVoltar()">Cancelar</button><button class="btn pri" onclick="A.tSalvar()">Lançar</button></div></div>';
  return h;
}
function periodos(modo){
  const out = [], hoje = today();
  if(modo==='mes'){
    const d = new Date(hoje+'T12:00:00');
    for(let i=0;i<6;i++){ const ini = new Date(d.getFullYear(), d.getMonth()+i, 1), fim = new Date(d.getFullYear(), d.getMonth()+i+1, 0); const iso = x => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); out.push({ini: i===0 ? hoje : iso(ini), fim: iso(fim), l: MESES[ini.getMonth()]+(ini.getFullYear()!==d.getFullYear()?'/'+String(ini.getFullYear()).slice(2):'')}); }
  } else {
    for(let i=0;i<8;i++){ const ini = isoPlus(hoje, i*7), fim = isoPlus(hoje, i*7+6); out.push({ini, fim, l: dCurta(ini)+' – '+dCurta(fim)}); }
  }
  return out;
}
function fluxo(modo){
  const ps = periodos(modo), sh = saldoHoje(), ab = abertos();
  const atrasP = somaVal(ab.filter(t=>t.tipo==='pagar' && t.venc<today())), atrasR = somaVal(ab.filter(t=>t.tipo==='receber' && t.venc<today()));
  let saldo = sh;
  const rows = ps.map((p,i) => {
    const ent = somaVal(ab.filter(t=>t.tipo==='receber' && t.venc>=p.ini && t.venc<=p.fim)) + (i===0?atrasR:0);
    const sai = somaVal(ab.filter(t=>t.tipo==='pagar' && t.venc>=p.ini && t.venc<=p.fim)) + (i===0?atrasP:0);
    saldo = +(saldo + ent - sai).toFixed(2);
    return Object.assign({}, p, {ent, sai, saldo});
  });
  return {sh, rows, atrasP, atrasR};
}
function barras(rows, alt){
  const mx = Math.max(1, ...rows.map(r=>Math.max(r.ent, r.sai)));
  return '<div class="bars" role="img" aria-label="Entradas e saídas previstas por período">'+rows.map(r=>'<div class="bcol"><div class="bpair"><span class="bin" style="height:'+Math.round(r.ent/mx*alt)+'px" title="Entradas '+brl(r.ent)+'"></span><span class="bout" style="height:'+Math.round(r.sai/mx*alt)+'px" title="Saídas '+brl(r.sai)+'"></span></div><small>'+esc(r.l)+'</small></div>').join('')+'</div>'+
    '<div class="leg"><span><i class="bin"></i>Entradas</span><span><i class="bout"></i>Saídas</span></div>';
}
function rFluxo(P){
  const m = ui.fx.modo, fx = fluxo(m), fim = fx.rows[fx.rows.length-1];
  const chip = (id, t) => '<button class="chip'+(m===id?' on':'')+'" aria-pressed="'+(m===id)+'" onclick="A.fxModo(\''+id+'\')">'+t+'</button>';
  let h = pageHead(P, 'Saldo de hoje mais as parcelas a receber, menos as parcelas a pagar já lançadas.');
  h += '<div class="filt">'+chip('semana','Por semana')+chip('mes','Por mês')+'</div>';
  h += '<div class="grid3" style="margin-bottom:14px"><div class="card mini"><span>Saldo hoje (caixa + bancos)</span><b>'+brl(fx.sh)+'</b><small>'+S.contas.map(c=>esc(c.nome)+': '+brl(saldoConta(c))).join('<br>')+'</small></div>'+
    '<div class="card mini"><span>Previsto em '+dbr(fim.fim)+'</span><b class="'+(fim.saldo<0?'neg':'')+'">'+brl(fim.saldo)+'</b><small>se tudo for pago e recebido no vencimento</small></div>'+
    '<div class="card mini'+(fx.atrasP?' alerta-red':'')+'"><span>Em atraso</span><b>'+brl(fx.atrasP)+'</b><small>a pagar'+(fx.atrasR?' · '+brl(fx.atrasR)+' a receber':'')+' — contado no 1º período</small></div></div>';
  const neg = fx.rows.find(r=>r.saldo<0);
  if(neg) h += '<div class="note n-red" style="margin-bottom:14px"><b>Atenção:</b> o saldo fica negativo em '+esc(neg.l)+' ('+brl(neg.saldo)+'). Antecipe recebimentos ou negocie prazos.</div>';
  h += '<div class="card" style="margin-bottom:14px">'+barras(fx.rows, 120)+'</div>';
  h += '<div class="card"><div class="tbox"><table><thead><tr><th>'+(m==='mes'?'Mês':'Semana')+'</th><th class="n">Entra</th><th class="n">Sai</th><th class="n">Saldo previsto</th></tr></thead><tbody>'+
    fx.rows.map(r=>'<tr><td>'+esc(r.l)+'</td><td class="n pos">'+brl(r.ent)+'</td><td class="n neg">'+brl(r.sai)+'</td><td class="n"><b class="'+(r.saldo<0?'neg':'')+'">'+brl(r.saldo)+'</b></td></tr>').join('')+'</tbody></table></div>'+
    '<p class="mut" style="font-size:13px;margin:12px 0 0">Calculado com as parcelas a pagar e a receber já lançadas (págs. 41201 e 41202).</p></div>';
  return h;
}
function rCategorias(P){
  const f = ui.rf; if(!f.kde) f.kde = isoPlus(today(), -30); if(!f.kate) f.kate = isoPlus(today(), 30); const de = f.kde, ate = f.kate;
  const ts = S.titulos.filter(t => t.venc>=de && t.venc<=ate);
  const linhas = tipo => S.categorias.filter(c=>c.tipo===(tipo==='pagar'?'saida':'entrada')).map(c => { const l = ts.filter(t=>t.tipo===tipo && t.categoria===c.id); return {c, prev:somaVal(l), real:+l.filter(t=>t.baixa).reduce((s,t)=>s+t.baixa.valor,0).toFixed(2), n:l.length}; }).filter(x=>x.n);
  const bloco = (tit, tipo) => {
    const ls = linhas(tipo), mx = Math.max(1, ...ls.map(x=>x.prev)), tp = ls.reduce((s,x)=>s+x.prev,0), tr = ls.reduce((s,x)=>s+x.real,0);
    return '<tr class="tot"><td colspan="4">'+tit+'</td></tr>'+(ls.length ? ls.map(x=>'<tr><td>'+esc(x.c.nome)+'<div class="hbar"><span style="width:'+Math.round(x.prev/mx*100)+'%"></span></div></td><td class="n">'+x.n+'</td><td class="n">'+brl(x.prev)+'</td><td class="n">'+brl(x.real)+'</td></tr>').join('') : '<tr><td colspan="4" class="mut">Nada no período.</td></tr>')+
      '<tr><td><b>Total '+tit.toLowerCase()+'</b></td><td></td><td class="n"><b>'+brl(tp)+'</b></td><td class="n"><b>'+brl(tr)+'</b></td></tr>';
  };
  const t = '<table><thead><tr><th>Categoria</th><th class="n">Parcelas</th><th class="n">Previsto (vencimento)</th><th class="n">Realizado</th></tr></thead><tbody>'+bloco('Despesas','pagar')+bloco('Receitas','receber')+'</tbody></table>';
  return repWrap(P, 'Quanto foi e quanto vai para cada categoria no período (pela data de vencimento). Padrão: 30 dias para trás e 30 para frente.', filtDate('kde','Vencimento de')+filtDate('kate','Até'), t);
}

// ================= Painéis no início dos módulos =================
{ const _home = vModHome;
  vModHome = function(mod){
    const base = _home(mod);
    let top = '';
    if(mod==='41'){
      const ab = abertos(), vp = ab.filter(t=>t.tipo==='pagar' && diasAte(t.venc)<0), p7 = ab.filter(t=>t.tipo==='pagar' && diasAte(t.venc)>=0 && diasAte(t.venc)<=7), r7 = ab.filter(t=>t.tipo==='receber' && diasAte(t.venc)>=0 && diasAte(t.venc)<=7);
      const fx = fluxo('semana'), f30 = fx.rows[4] || fx.rows[fx.rows.length-1];
      const prox = ab.filter(t=>diasAte(t.venc)>=0).sort((a,b)=>a.venc<b.venc?-1:1).slice(0,5);
      top = '<div class="painel"><div class="grid4">'+
        '<div class="card mini destaque"><span>Saldo em caixa hoje</span><b>'+brl(fx.sh)+'</b></div>'+
        '<a class="card mini" href="#p41201" onclick="event.preventDefault();A.pg(\'41201\',{filtro:\'semana\'})"><span>A pagar · 7 dias</span><b>'+brl(somaVal(p7))+'</b><small>'+p7.length+' parcela(s)</small></a>'+
        '<a class="card mini" href="#p41202" onclick="event.preventDefault();A.pg(\'41202\',{filtro:\'semana\'})"><span>A receber · 7 dias</span><b>'+brl(somaVal(r7))+'</b><small>'+r7.length+' parcela(s)</small></a>'+
        '<a class="card mini" href="#p41301" onclick="event.preventDefault();A.pg(\'41301\')"><span>Saldo previsto em 30 dias</span><b class="'+(f30.saldo<0?'neg':'')+'">'+brl(f30.saldo)+'</b><small>ver fluxo de caixa</small></a></div>'+
        (vp.length?'<a class="alerta red" href="#p41201" onclick="event.preventDefault();A.pg(\'41201\',{filtro:\'vencidas\'})"><span><b>'+vp.length+' parcela(s) vencida(s)</b> · '+esc(vp.map(t=>t.desc+' '+(t.doc?'· '+t.doc+' ':'')+'· '+brl(t.valor)).join('; '))+'</span><span aria-hidden="true">›</span></a>':'')+
        '<div class="grid2" style="margin-top:14px"><div class="card">'+barras(fx.rows.slice(0,4), 90)+'</div><div class="card"><h2 style="font-size:17px;margin-bottom:6px">Próximos vencimentos</h2>'+
        prox.map(t=>'<button class="venc-l" onclick="A.pg(\''+(t.tipo==='pagar'?'41201':'41202')+'\',{id:'+t.id+'})"><span><b>'+esc(t.desc)+'</b><br><span class="mut">'+esc(t.parceiro)+' · '+esc(t.parcela)+'</span></span><span class="n"><b class="'+(t.tipo==='pagar'?'neg':'pos')+'">'+(t.tipo==='pagar'?'− ':'+ ')+brl(t.valor)+'</b><br><span class="mut">'+dCurta(t.venc)+'</span></span></button>').join('')+'</div></div></div>';
    }
    if(mod==='32'){
      const nApr = S.ocs.filter(o=>o.status==='Aguardando aprovação').length, nConf = S.ocs.filter(o=>o.conf==='pendente').length, nNota = S.ocs.filter(o=>o.status==='Aguardando nota').length, semN = S.ocs.filter(o=>o.status==='Aguardando nota' && o.tipo==='imediata').length;
      top = '<div class="painel"><div class="grid4">'+
        '<a class="card mini" href="#p32201" onclick="event.preventDefault();A.pg(\'32201\',{novo:true})"><span>Nova compra</span><b>+ Ordem</b><small>normal ou imediata</small></a>'+
        '<a class="card mini" href="#p32203" onclick="event.preventDefault();A.pg(\'32203\')"><span>Chegou nota?</span><b>Lançar NF</b><small>XML ou digitada</small></a>'+
        '<a class="card mini'+(nApr+nConf?' alerta-warn':'')+'" href="#p32202" onclick="event.preventDefault();A.pg(\'32202\')"><span>Para aprovar</span><b>'+(nApr+nConf)+'</b><small>'+nApr+' ordem(ns) · '+nConf+' imediata(s)</small></a>'+
        '<a class="card mini" href="#p32201" onclick="event.preventDefault();A.pg(\'32201\',{filtro:\'nota\'})"><span>Aguardando nota</span><b>'+nNota+'</b><small>'+(semN?semN+' imediata(s) sem nota':'ordens enviadas')+'</small></a></div></div>';
    }
    return top ? base.replace('<div class="idx">', top+'<div class="idx">') : base;
  };
}

Object.assign(window, {vCompras, vAprovCompras, vNF, rCompras, vPagar, vReceber, rFluxo, rCategorias});
ui.route = parseRoute(location.hash);
render();
