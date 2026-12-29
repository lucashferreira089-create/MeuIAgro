// =====================================================================
// MeuIAgro — FROTA E MÁQUINAS (módulo 21)
//   Manutenção  21101 Cadastro de máquinas
//   Processos   21201 Abastecimento (horímetro + litros) · 21202 Revisões
//   Relatório   21301 Consumo e revisões
//
// Consumo de tanque cheio a tanque cheio: litros do abastecimento ÷ horas
// (ou km) desde o abastecimento anterior. Cada máquina é comparada com o
// histórico DELA, não com a frota: o produtor costuma ter uma ou duas.
//
// Dados novos em S: maquinas, abast, revisoes
// Carregado depois do geral.js.
// =====================================================================

// No celular, o que é detalhe fica dobrado e abre ao tocar; na tela larga aparece direto.
const telaEstreita = () => window.matchMedia('(max-width:900px)').matches;
ui.dob = {};
const dobra = (t, h) => !h ? '' : !telaEstreita() ? h : '<details class="dob"'+(ui.dob[t]?' open':'')+' ontoggle="ui.dob[\''+t+'\']=this.open"><summary>'+t+'</summary><div class="dob-c">'+h+'</div></details>';
const maq = id => byId('maquinas', id) || {nome:'—', med:'h'};
const TIPOS_MAQ = [['trator','Trator'],['colheitadeira','Colheitadeira'],['pulverizador','Pulverizador'],['caminhao','Caminhão'],['utilitario','Caminhonete / utilitário'],['motor','Motor / bomba'],['outro','Outro']];
const tipoMaqNome = k => (TIPOS_MAQ.find(x => x[0]===k) || [k, k || '—'])[1];
const LIMITE_CONSUMO = 15;   // % acima do próprio histórico para avisar
const DIAS_REVISAO = 10;     // avisa a revisão com esta antecedência
// base de demonstração? (empresa de verdade começa com as listas vazias)
const ehBaseDemo = d => (d.propriedades||[]).some(p => p.id==='PR1' && /fict[ií]cio/i.test(p.proprietario||''));
const combustiveis = () => S.produtos.filter(p => p.grupo==='0401');

// ================= Dados de demonstração =================
function seedMaq(d){
  d.maquinas = []; d.abast = []; d.revisoes = [];
  d.seq = Object.assign(d.seq||{}, {ab:1, rv:1});
  if(!ehBaseDemo(d)) return d;
  const P = n => isoPlus(today(), n);
  d.maquinas = [
    {id:'MQ1', nome:'Trator 01', tipo:'trator', modelo:'[Marca e modelo] 110 cv', med:'h', medIni:4120, revCada:250, ativo:true},
    {id:'MQ2', nome:'Trator 02', tipo:'trator', modelo:'[Marca e modelo] 180 cv', med:'h', medIni:2890, revCada:250, ativo:true},
    {id:'MQ3', nome:'Pulverizador', tipo:'pulverizador', modelo:'[Marca e modelo]', med:'h', medIni:1510, revCada:200, ativo:true},
    {id:'MQ4', nome:'Caminhão', tipo:'caminhao', modelo:'[Marca e modelo]', med:'km', medIni:88200, revCada:10000, ativo:true}
  ];
  const serie = (m, dias, passos, litros, talhoes) => {
    let v = d.maquinas.find(x => x.id===m).medIni;
    litros.forEach((l, i) => { v += passos[i]; d.abast.push({id:d.seq.ab++, data:P(dias[i]), maquina:m, medidor:v, litros:l, produtoId:'M8', valor:null, talhao:(talhoes||[])[i]||'', obs:''}); });
  };
  serie('MQ1', [-40,-33,-26,-19,-12,-5], [10,41,39,42,40,41], [80,402,386,412,398,496], ['','T03','T03','T04','T03','T04']);
  serie('MQ2', [-38,-31,-24,-17,-10,-3], [12,38,40,37,39,38], [150,650,676,634,660,652], ['','T101','T102','T105','T106','T101']);
  serie('MQ3', [-36,-24,-12,-2], [8,22,24,21], [60,268,290,255]);
  serie('MQ4', [-35,-22,-9], [150,820,790], [60,262,250]);
  d.revisoes = [
    {id:d.seq.rv++, data:P(-65), maquina:'MQ1', medidor:4100, desc:'Troca de óleo e filtros'},
    {id:d.seq.rv++, data:P(-60), maquina:'MQ2', medidor:2880, desc:'Troca de óleo e filtros'},
    {id:d.seq.rv++, data:P(-80), maquina:'MQ3', medidor:1420, desc:'Bicos, filtros e óleo'},
    {id:d.seq.rv++, data:P(-90), maquina:'MQ4', medidor:85000, desc:'Revisão geral'}
  ];
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedMaq(_seed()); }; }
if(!S.maquinas){ seedMaq(S); save(); }
Object.assign(SEQ_POS, {ab:'abast', rv:'revisoes'});

// ================= Páginas =================
PAGES.push(
  {pg:'21101', n:'Cadastro de máquinas', crud:'maquinas'},
  {pg:'21201', n:'Abastecimento', view:'vAbast'},
  {pg:'21202', n:'Revisões de máquinas', view:'vRevisoes'},
  {pg:'21301', n:'Consumo e revisões das máquinas', view:'rMaquinas'}
);
CRUD.maquinas = {title:'Máquina', label:o=>o.nome, cols:['nome','tipo','modelo','med','revCada','ativo'], fields:[
  {k:'nome', l:'Nome da máquina', t:'text', req:true, ph:'Ex.: Trator azul'},
  {k:'tipo', l:'Tipo', t:'opt', req:true, opts:TIPOS_MAQ},
  {k:'modelo', l:'Marca e modelo', t:'text'},
  {k:'med', l:'O que o painel marca', t:'opt', req:true, def:'h', opts:[['h','Horas (horímetro)'],['km','Quilômetros']]},
  {k:'medIni', l:'Horímetro ou km quando começou no sistema', t:'number', req:true},
  {k:'revCada', l:'Revisão a cada (horas ou km)', t:'number', h:'Ex.: 250 horas. O sistema avisa antes de vencer'},
  {k:'ativo', l:'Em uso', t:'bool', def:true}]};
Object.assign(REFS_EXTRA, {maquinas:[['abast','maquina'],['revisoes','maquina']]});
REFS_EXTRA.talhoes = (REFS_EXTRA.talhoes||[]).concat([['abast','talhao']]);
REFS_EXTRA.produtos = (REFS_EXTRA.produtos||[]).concat([['abast','produtoId']]);
Object.assign(REF_NOME, {abast:'Abastecimento', revisoes:'Revisão de máquina'});
MODCOUNT['21'] = () => alertasMaq().length;

// ================= Contas =================
const abastDe = id => S.abast.filter(a => a.maquina===id).sort((a,b) => a.medidor-b.medidor || a.id-b.id);
const medAtual = m => Math.max(+m.medIni||0, ...S.abast.filter(a=>a.maquina===m.id).map(a=>a.medidor), ...S.revisoes.filter(r=>r.maquina===m.id).map(r=>r.medidor));
// trechos entre abastecimentos: litros do atual ÷ andado desde o anterior
function trechos(id){
  const l = abastDe(id), out = [];
  for(let i=1;i<l.length;i++){ const and = l[i].medidor - l[i-1].medidor; if(and>0) out.push({a:l[i], and, litros:l[i].litros, porUn:l[i].litros/and}); }
  return out;
}
function consumo(m){
  const t = trechos(m.id), ult = t[t.length-1], ant = t.slice(0,-1);
  const r = {trechos:t, ult:ult?ult.porUn:null, hist:null, dif:null};
  if(ant.length>=2){ r.hist = ant.reduce((s,x)=>s+x.litros,0) / ant.reduce((s,x)=>s+x.and,0); r.dif = (ult.porUn/r.hist - 1)*100; }
  return r;
}
// caminhão: km por litro; demais: litros por hora
const consTxt = (m, porUn) => porUn==null ? '—' : m.med==='km' ? fmt(1/porUn,1)+' km/L' : fmt(porUn,1)+' L/h';
function revisao(m){
  if(!(m.revCada>0)) return null;
  const revs = S.revisoes.filter(r=>r.maquina===m.id), base = revs.length ? Math.max(...revs.map(r=>r.medidor)) : +m.medIni||0;
  const atual = medAtual(m), prox = base + m.revCada, falta = prox - atual;
  const l = abastDe(m.id).filter(a => diasAte(a.data) >= -45);
  let dias = null;
  if(l.length>=2){ const d = diasAte(l[l.length-1].data) - diasAte(l[0].data), and = l[l.length-1].medidor - l[0].medidor; if(d>0 && and>0) dias = Math.max(0, Math.round(falta/(and/d) + diasAte(l[l.length-1].data))); }
  return {prox, falta, dias, vencida:falta<=0, perto:falta>0 && (dias!=null ? dias<=DIAS_REVISAO : falta<=m.revCada*0.1)};
}
function alertasMaq(){
  const out = [];
  S.maquinas.filter(m=>m.ativo!==false).forEach(m => {
    const r = revisao(m), c = consumo(m);
    if(r && r.vencida) out.push({m, nivel:'red', txt:m.nome+': revisão vencida há '+fmt(-r.falta,0)+' '+m.med});
    else if(r && r.perto) out.push({m, nivel:'warn', txt:m.nome+': revisão em '+(r.dias!=null ? (r.dias===0?'poucas horas de uso':'cerca de '+r.dias+(r.dias===1?' dia':' dias')) : fmt(r.falta,0)+' '+m.med)});
    if(c.dif!=null && c.dif > LIMITE_CONSUMO) out.push({m, nivel:'warn', txt:m.nome+': gastou '+fmt(c.dif,0)+'% mais diesel que o de costume'});
  });
  return out;
}

// ================= Estado e ações =================
Object.assign(ui, {ab:null, rv:null, mqMsg:''});
const novoAbast = m => { const at = S.maquinas.filter(x=>x.ativo!==false); return {data:today(), maquina:m||(at.length===1?at[0].id:''), medidor:'', litros:'', origem:'tanque', produtoId:(combustiveis()[0]||{}).id||'', valor:'', talhao:'', verTal:false, obs:'', err:''}; };
{ const _go = A.go;
  A.go = function(r, opts={}){
    if(r==='p21201') ui.ab = opts.novo ? novoAbast(opts.maquina) : null;
    if(r==='p21202') ui.rv = opts.novo ? {data:today(), maquina:opts.maquina||'', medidor:opts.maquina ? vin(medAtual(maq(opts.maquina))) : '', desc:'', err:''} : null;
    if(['p21201','p21202'].includes(r)) ui.mqMsg = opts.msg||'';
    return _go.call(A, r, opts);
  };
}
// confere o número do painel: não pode voltar nem dar salto impossível
function conferirMedidor(m, valor, data){
  const l = [...S.abast, ...S.revisoes].filter(x => x.maquina===m.id), un = m.med==='km' ? 'km' : 'horas';
  const antes = l.filter(x => x.data<=data).sort((a,b)=>b.medidor-a.medidor)[0], depois = l.filter(x => x.data>data).sort((a,b)=>a.medidor-b.medidor)[0];
  const min = antes ? antes.medidor : +m.medIni||0;
  if(valor < min) return 'O painel não pode ser menor que o último lançado ('+fmt(min,1)+' '+un+').';
  if(depois && valor > depois.medidor) return 'Em '+dbr(depois.data)+' já foi lançado '+fmt(depois.medidor,1)+' '+un+'. Confira a data ou o número.';
  if(antes){ const dias = Math.round((new Date(data+'T12:00:00') - new Date(antes.data+'T12:00:00'))/864e5)+1, max = dias*(m.med==='km'?1500:24); if(valor - min > max) return 'São '+fmt(valor-min,1)+' '+un+' em '+dias+(dias===1?' dia':' dias')+'. Confira o número do painel.'; }
  return '';
}
Object.assign(A, {
  abSet(k, v, re){ ui.ab[k] = v; ui.ab.err=''; if(re) render(); else A.abPrev(); },
  abPrev(){ const e = $('abPrev'); if(e) e.innerHTML = abPrevTxt(); },
  abSalvar(){
    const f = ui.ab, m = byId('maquinas', f.maquina), med = pnum(f.medidor), l = pnum(f.litros);
    const erro = t => { f.err = t; render(); window.scrollTo(0,0); };
    if(!m) return erro('Escolha a máquina.');
    if(!(med>0)) return erro('Digite o que está marcando no '+(m.med==='km'?'painel (km)':'horímetro')+'.');
    if(!(l>0)) return erro('Digite os litros.');
    if(!f.data || f.data>today()) return erro('Confira a data.');
    const e = conferirMedidor(m, med, f.data); if(e) return erro(e);
    const p = f.origem==='tanque' ? prod(f.produtoId) : null, v = pnum(f.valor);
    if(f.origem==='tanque' && !p) return erro('Cadastre o combustível no estoque ou marque "Posto".');
    if(p && l > disp(p)+0.0001) return erro('O tanque tem só '+fmt(disp(p),1)+' L de '+p.nome+'. Lance a entrada antes ou marque "Posto".');
    if(f.origem==='posto' && !(v>0)) return erro('Digite quanto pagou no posto.');
    const n = {id:proxNum('ab'), data:f.data, maquina:m.id, medidor:med, litros:l, produtoId:p?p.id:null, valor:p?null:+v.toFixed(2), talhao:f.talhao||'', obs:String(f.obs).trim()};
    S.abast.push(n);
    if(p){ p.saldo = +(p.saldo - l).toFixed(3); S.movs.push({data:n.data, produtoId:p.id, tipo:'Saída (abastecimento)', qtd:l, ref:code('AB',n.id)+' · '+m.nome}); }
    save();
    const c = consumo(m), t = c.trechos.find(x=>x.a.id===n.id);
    A.pg('21201', {msg:m.nome+': '+fmt(l,1)+' L lançados.'+(t?' Consumo: '+consTxt(m,t.porUn)+'.':'')+(c.dif>LIMITE_CONSUMO && t && t===c.trechos[c.trechos.length-1]?' Atenção: '+fmt(c.dif,0)+'% acima do costume.':'')});
  },
  abExcluir(id){
    const n = S.abast.find(a=>a.id===id); if(!n) return;
    if(ui.abDel!==id){ ui.abDel = id; return render(); }
    ui.abDel = null;
    const p = n.produtoId && prod(n.produtoId);
    if(p){ p.saldo = +(p.saldo + n.litros).toFixed(3); S.movs.push({data:today(), produtoId:p.id, tipo:'Estorno (abastecimento)', qtd:n.litros, ref:code('AB',n.id)}); }
    S.abast = S.abast.filter(a=>a.id!==id); save(); A.pg('21201', {msg:'Abastecimento '+code('AB',id)+' excluído.'+(p?' O diesel voltou para o estoque.':'')});
  },
  rvSet(k, v, re){ ui.rv[k] = v; ui.rv.err=''; if(k==='maquina') ui.rv.medidor = vin(medAtual(maq(v))); if(re) render(); },
  rvSalvar(){
    const f = ui.rv, m = byId('maquinas', f.maquina), med = pnum(f.medidor);
    const erro = t => { f.err = t; render(); window.scrollTo(0,0); };
    if(!m) return erro('Escolha a máquina.');
    if(!(med>0)) return erro('Digite o horímetro ou km da revisão.');
    if(!f.data || f.data>today()) return erro('Confira a data.');
    const e = conferirMedidor(m, med, f.data); if(e) return erro(e);
    S.revisoes.push({id:proxNum('rv'), data:f.data, maquina:m.id, medidor:med, desc:String(f.desc).trim()||'Revisão'}); save();
    const r = revisao(m);
    A.pg('21202', {msg:'Revisão do '+m.nome+' registrada.'+(r?' A próxima é com '+fmt(r.prox,0)+' '+m.med+'.':'')});
  }
});

// ================= Telas =================
const msgOk = t => t ? '<div class="note n-ok" role="status" style="margin-bottom:14px">'+esc(t)+'</div>' : '';
const errBox = t => t ? '<div class="note n-red" role="alert">'+esc(t)+'</div>' : '';
function maqCards(sel, fn){
  const l = S.maquinas.filter(m=>m.ativo!==false);
  if(!l.length) return '<div class="note n-info">Nenhuma máquina cadastrada. <button type="button" class="linkbtn" onclick="A.pg(\'21101\')">Cadastrar máquina</button></div>';
  return '<div class="tcards" role="group" aria-label="Máquina">'+l.map(m => '<button type="button" class="tcard'+(sel===m.id?' on':'')+'" aria-pressed="'+(sel===m.id)+'" onclick="'+fn+'(\'maquina\',\''+m.id+'\',true)"><b>'+esc(m.nome)+'</b><small>'+esc(tipoMaqNome(m.tipo))+'</small><small>Último: '+fmt(medAtual(m),1)+' '+m.med+'</small></button>').join('')+'</div>';
}
function abPrevTxt(){
  const f = ui.ab, m = byId('maquinas', f.maquina), med = pnum(f.medidor), l = pnum(f.litros); if(!m || !(med>0) || !(l>0)) return '';
  const ant = abastDe(m.id).filter(a=>a.medidor<med).pop(); if(!ant) return '';
  return '<div class="note n-info">Andou '+fmt(med-ant.medidor,1)+' '+m.med+' desde o último: <b>'+consTxt(m, l/(med-ant.medidor))+'</b></div>';
}
function vAbast(P){
  if(ui.ab) return vAbastNovo(P);
  const l = S.abast.slice().sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:b.id-a.id);
  let h = pageHead(P, 'Encheu o tanque, lançou. Com o horímetro e os litros o sistema calcula o consumo e avisa a revisão.', '<button class="btn pri" onclick="A.pg(\'21201\',{novo:true})">+ Abastecer</button>')+msgOk(ui.mqMsg);
  h += l.length ? '<div class="lista">'+l.slice(0,40).map(a => { const m = maq(a.maquina), t = trechos(a.maquina).find(x=>x.a.id===a.id); return '<div class="linha"><span class="l1 mut">'+code('AB',a.id)+' · '+dbr(a.data)+'</span><span class="l2"><b>'+esc(m.nome)+'</b><b>'+fmt(a.litros,1)+' L</b></span><span class="l3"><span>'+fmt(a.medidor,1)+' '+m.med+(a.talhao&&tal(a.talhao)?' · '+esc(tal(a.talhao).nome):'')+(a.valor?' · posto, '+brl(a.valor):'')+'</span><span>'+(t?consTxt(m,t.porUn):'')+'</span></span><button class="btn sm'+(ui.abDel===a.id?' danger':'')+'" style="align-self:flex-end" onclick="A.abExcluir('+a.id+')" aria-label="Excluir '+code('AB',a.id)+'">'+(ui.abDel===a.id?'Confirmar exclusão':'Excluir')+'</button></div>'; }).join('')+'</div>' : '<div class="card empty">Nenhum abastecimento lançado.</div>';
  return h;
}
function vAbastNovo(P){
  const f = ui.ab, m = byId('maquinas', f.maquina), ps = combustiveis();
  let h = subCrumb(P,'Novo')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Abastecer</h1></div><button class="btn" onclick="A.pg(\'21201\')">Cancelar</button></div><div class="card stack form-campo">'+errBox(f.err);
  h += '<div class="f"><span>Quando foi?</span>'+chipsData(f.data,'A.abSet')+'</div><div class="f"><span>Qual máquina?</span>'+maqCards(f.maquina,'A.abSet')+'</div>';
  if(m){
    h += '<div class="formgrid"><label class="f"><span>'+(m.med==='km'?'Quilometragem no painel':'Horímetro')+'</span><input class="i big-in" inputmode="decimal" value="'+esc(f.medidor)+'" oninput="A.abSet(\'medidor\',this.value)" placeholder="'+fmt(medAtual(m),1)+'"></label>'+
      '<label class="f"><span>Litros (tanque cheio)</span><input class="i big-in" inputmode="decimal" value="'+esc(f.litros)+'" oninput="A.abSet(\'litros\',this.value)" placeholder="0"></label><div class="wide" id="abPrev">'+abPrevTxt()+'</div>';
    h += '<div class="f wide"><span>De onde saiu?</span><div class="seg2"><button type="button" class="opcao'+(f.origem==='tanque'?' on':'')+'" aria-pressed="'+(f.origem==='tanque')+'" onclick="A.abSet(\'origem\',\'tanque\',true)"><b>Tanque da fazenda</b><small>'+(prod(f.produtoId)?'tem '+fmt(disp(prod(f.produtoId)),0)+' L':'sem combustível no estoque')+'</small></button><button type="button" class="opcao'+(f.origem==='posto'?' on':'')+'" aria-pressed="'+(f.origem==='posto')+'" onclick="A.abSet(\'origem\',\'posto\',true)"><b>Posto</b><small>não mexe no estoque</small></button></div></div>';
    if(f.origem==='tanque' && ps.length>1) h += '<label class="f"><span>Combustível</span><select class="i" onchange="A.abSet(\'produtoId\',this.value,true)">'+ps.map(p=>'<option value="'+p.id+'" '+(p.id===f.produtoId?'selected':'')+'>'+esc(p.nome)+'</option>').join('')+'</select></label>';
    if(f.origem==='posto') h += '<label class="f"><span>Valor pago (R$)</span><input class="i big-in" inputmode="decimal" value="'+esc(f.valor)+'" oninput="A.abSet(\'valor\',this.value)" placeholder="0,00"></label>';
    h += '</div>';
    h += f.verTal || f.talhao ? '<div class="f"><span>Trabalhou em qual talhão? <span class="h">Opcional · entra no custo dele</span></span>'+talhaoCards(f.talhao,'A.abSet',{lista:S.talhoes, semBarra:true, info:()=>''})+'</div>' : '<button type="button" class="btn" style="align-self:flex-start" onclick="A.abSet(\'verTal\',true,true)">+ Informar o talhão (opcional)</button>';
  }
  return h+acaoFixa('<button class="btn pri" onclick="A.abSalvar()" '+(m?'':'disabled')+'>Salvar abastecimento</button>')+'</div>';
}
function revBadge(m){ const r = revisao(m); return !r ? '<span class="badge b-grey">Sem intervalo</span>' : r.vencida ? '<span class="badge b-red">Vencida</span>' : r.perto ? '<span class="badge b-warn">'+(r.dias!=null?(r.dias===0?'Já está na hora':'Em ~'+r.dias+(r.dias===1?' dia':' dias')):'Perto')+'</span>' : '<span class="badge b-ok">Em dia</span>'; }
function vRevisoes(P){
  const f = ui.rv;
  if(f){
    return subCrumb(P,'Nova')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Registrar revisão</h1></div><button class="btn" onclick="A.pg(\'21202\')">Cancelar</button></div><div class="card stack form-campo">'+errBox(f.err)+
      '<div class="f"><span>Quando foi?</span>'+chipsData(f.data,'A.rvSet')+'</div><div class="f"><span>Qual máquina?</span>'+maqCards(f.maquina,'A.rvSet')+'</div>'+
      (f.maquina?'<div class="formgrid"><label class="f"><span>'+(maq(f.maquina).med==='km'?'Quilometragem':'Horímetro')+' na revisão</span><input class="i big-in" inputmode="decimal" value="'+esc(f.medidor)+'" oninput="A.rvSet(\'medidor\',this.value)"></label><label class="f"><span>O que foi feito</span><input class="i" value="'+esc(f.desc)+'" oninput="A.rvSet(\'desc\',this.value)" placeholder="Ex.: óleo e filtros"></label></div>':'')+
      acaoFixa('<button class="btn pri" onclick="A.rvSalvar()" '+(f.maquina?'':'disabled')+'>Salvar revisão</button>')+'</div>';
  }
  let h = pageHead(P, 'Quando cada máquina precisa parar para revisão, pelo uso dos últimos 45 dias.', '<button class="btn pri" onclick="A.pg(\'21202\',{novo:true})">+ Registrar revisão</button>')+msgOk(ui.mqMsg);
  h += '<div class="lista">'+S.maquinas.filter(m=>m.ativo!==false).map(m => { const r = revisao(m); return '<div class="linha"><span class="l2"><b>'+esc(m.nome)+'</b>'+revBadge(m)+'</span><span class="l3"><span>'+(r?'Agora '+fmt(medAtual(m),0)+' '+m.med+' · revisão com '+fmt(r.prox,0)+' '+m.med:'Informe no cadastro de quanto em quanto tempo é a revisão')+'</span></span><button class="btn sm" style="align-self:flex-start" onclick="A.pg(\'21202\',{novo:true,maquina:\''+m.id+'\'})">Fiz a revisão</button></div>'; }).join('')+'</div>';
  const hs = S.revisoes.slice().sort((a,b)=>a.data<b.data?1:-1);
  if(hs.length) h += '<h2 class="sec">Histórico</h2><div class="card">'+hs.slice(0,20).map(r=>'<div class="hist">'+dbr(r.data)+' · <b>'+esc(maq(r.maquina).nome)+'</b> · '+fmt(r.medidor,0)+' '+maq(r.maquina).med+' · '+esc(r.desc)+'</div>').join('')+'</div>';
  return h;
}
function rMaquinas(P){
  const l = S.maquinas.filter(m=>m.ativo!==false);
  let h = pageHead(P, 'Último consumo de cada máquina contra o histórico dela mesma. Acima de '+LIMITE_CONSUMO+'% vale checar bicos, filtro, pneus e vazamento.', '<button class="btn pri" onclick="A.pg(\'21201\',{novo:true})">+ Abastecer</button>');
  if(!l.length) return h+'<div class="card empty">Cadastre as máquinas na pág. 21101 para começar.</div>';
  h += '<div class="card"><div class="tbox"><table><thead><tr><th>Máquina</th><th class="n">Painel</th><th class="n">Último</th><th class="n">De costume</th><th>Diferença</th><th>Revisão</th><th class="n">Litros (30 dias)</th></tr></thead><tbody>'+l.map(m => { const c = consumo(m), lt = S.abast.filter(a=>a.maquina===m.id && diasAte(a.data)>=-30).reduce((s,a)=>s+a.litros,0);
    return '<tr><td><b>'+esc(m.nome)+'</b><br><span class="mut" style="font-size:13px">'+esc(tipoMaqNome(m.tipo))+'</span></td><td class="n">'+fmt(medAtual(m),1)+' '+m.med+'</td><td class="n"><b>'+consTxt(m,c.ult)+'</b></td><td class="n">'+consTxt(m,c.hist)+'</td><td>'+(c.dif==null?'<span class="badge b-grey">Poucos lançamentos</span>':c.dif>LIMITE_CONSUMO?'<span class="badge b-red">Gastou '+fmt(c.dif,0)+'% a mais</span>':'<span class="badge b-ok">Normal ('+(c.dif>0?'+':'')+fmt(c.dif,0)+'%)</span>')+'</td><td>'+revBadge(m)+'</td><td class="n">'+fmt(lt,0)+'</td></tr>'; }).join('')+'</tbody></table></div></div>';
  return h;
}
