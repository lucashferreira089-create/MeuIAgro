// =====================================================================
// MeuIAGRO — GESTÃO DE LAVOURA (módulo 11): apontamentos de campo
// Carregado depois do app.js e do compras-financeiro.js.
//
//   Manutenções  11107 Equipes de plantio · 11108 Padrões de qualidade do plantio
//   Processos    11201 Plantio · 11202 Qualidade do plantio · 11204 Transporte do plantio
//                (11203 Lançamento meteorológico fica no meteorologia.js)
//   Relatórios   11302 Plantio · 11303 Qualidade do plantio · 11304 Transporte do plantio
//
// Dados novos em S: equipes, qualParams, plantios, qualidades, transportes
// =====================================================================

// ================= Utilidades =================
const eqp = id => byId('equipes', id) || {nome:'—'};
const varNome = id => (byId('variedades', id) || {}).nome || '—';
const plantadoEm = (tid, safra) => +S.plantios.filter(p => p.talhao===tid && (!safra || p.safra===safra)).reduce((s,p)=>s+p.area, 0).toFixed(2);
const safraAtual = () => (S.safras.find(s=>s.ativa) || S.safras[0] || {}).id;
// Plantio da safra: cana só entra quando é cana-planta (a soca não é plantada de novo)
const talhoesSafra = () => S.talhoes.filter(t => t.safra===safraAtual() && !t.viveiro && (t.cultura!=='CAN' || !t.estagio || t.estagio==='Cana-planta'));
const restante = t => Math.max(0, +(t.area - plantadoEm(t.id, t.safra)).toFixed(2));
const paramsDe = cultura => S.qualParams.filter(q => q.cultura===cultura && q.ativo!==false);
const media = arr => { const v = arr.filter(x => x!=='' && x!=null && !isNaN(x)); return v.length ? v.reduce((a,b)=>a+ +b, 0)/v.length : null; };
const dentro = (q, v) => v==null ? null : (q.min==null || q.min==='' || v >= q.min) && (q.max==null || q.max==='' || v <= q.max);
const metaTxt = q => (q.min!=null && q.min!=='' && q.max!=null && q.max!=='') ? fmt(q.min,2)+' a '+fmt(q.max,2)+' '+q.unidade : (q.min!=null && q.min!=='') ? 'mínimo '+fmt(q.min,2)+' '+q.unidade : (q.max!=null && q.max!=='') ? 'máximo '+fmt(q.max,2)+' '+q.unidade : 'sem meta';
const ontemIso = () => isoPlus(today(), -1);
const barra = (pct, cls) => '<div class="prog'+(cls?' '+cls:'')+'" role="img" aria-label="'+fmt(pct,0)+'%"><span style="width:'+Math.min(100, Math.max(0, pct))+'%"></span></div>';
function resumoQual(q){
  const ps = paramsDe(cult(q.cultura).id ? q.cultura : tal(q.talhao).cultura).filter(p => q.pontos.some(pt => pt[p.id]!=='' && pt[p.id]!=null));
  const linhas = ps.map(p => { const m = media(q.pontos.map(pt => pt[p.id])); return {p, m, ok:dentro(p, m)}; });
  const fora = linhas.filter(l => l.ok===false).length;
  return {linhas, fora, nota: linhas.length ? Math.round((linhas.length - fora) / linhas.length * 100) : null};
}

// ================= Dados de demonstração =================
function seedLav(d){
  const P = n => isoPlus(today(), n);
  if(!d.talhoes.some(t => t.id==='T07')) d.talhoes.push({id:'T07', prop:'PR1', nome:'Viveiro de mudas', area:8, safra:'S2627', cultura:'CAN', variedade:'V3', viveiro:true});
  d.equipes = [
    {id:'EQ1', nome:'Frente 01 — Plantio de cana', lider:'[Nome do líder]', tipo:'mecanizado', pessoas:6},
    {id:'EQ2', nome:'Frente 02 — Batata e amendoim', lider:'[Nome do líder]', tipo:'mecanizado', pessoas:4},
    {id:'EQ3', nome:'Turma de repasse manual', lider:'[Nome do líder]', tipo:'manual', pessoas:10}
  ];
  const Q = (id, cultura, nome, unidade, min, max) => ({id, cultura, nome, unidade, min, max, ativo:true});
  d.qualParams = [
    Q('QP1','CAN','Gemas viáveis por metro','gemas/m',12,18), Q('QP2','CAN','Falhas no sulco','%',null,5),
    Q('QP3','CAN','Profundidade do sulco','cm',25,35), Q('QP4','CAN','Cobrimento da muda','cm',5,8),
    Q('QP5','CAN','Espaçamento entre linhas','m',1.4,1.6),
    Q('QP6','BAT','Espaçamento entre plantas','cm',28,35), Q('QP7','BAT','Profundidade de plantio','cm',8,12),
    Q('QP8','BAT','Falhas','%',null,5),
    Q('QP9','AMD','Sementes por metro','sementes/m',15,18), Q('QP10','AMD','Profundidade de plantio','cm',4,6),
    Q('QP11','AMD','Falhas','%',null,8), Q('QP12','AMD','Espaçamento entre linhas','m',0.85,0.95)
  ];
  const PL = (id, dias, talhao, area, equipe, extra) => Object.assign({id, data:P(dias), talhao, safra:'S2627', cultura:(d.talhoes.find(t=>t.id===talhao)||{}).cultura, variedade:(d.talhoes.find(t=>t.id===talhao)||{}).variedade, area, equipe, sistema:'mecanizado', espacamento:'', insumo:null, obs:''}, extra||{});
  d.plantios = [
    PL(1, -48, 'T01', 10, 'EQ2', {espacamento:'0,80 m × 0,30 m'}),
    PL(2, -46, 'T01', 8, 'EQ2', {espacamento:'0,80 m × 0,30 m'}),
    PL(3, -20, 'T02', 10, 'EQ2', {espacamento:'0,80 m × 0,30 m'}),
    PL(4, -30, 'T05', 18, 'EQ2', {espacamento:'0,90 m'}),
    PL(5, -28, 'T05', 12, 'EQ2', {espacamento:'0,90 m'}),
    PL(6, -9, 'T03', 12, 'EQ1', {espacamento:'1,50 m', obs:'Solo úmido, plantio rendeu bem.'}),
    PL(7, -3, 'T03', 8, 'EQ1', {espacamento:'1,50 m'})
  ];
  const pt = o => o;
  d.qualidades = [
    {id:1, data:P(-8), talhao:'T03', cultura:'CAN', plantioId:6, avaliador:'Técnico de campo', pontos:[pt({QP1:14,QP2:3,QP3:30,QP4:6,QP5:1.5}), pt({QP1:13,QP2:4,QP3:28,QP4:7,QP5:1.5}), pt({QP1:15,QP2:2,QP3:31,QP4:6,QP5:1.5})], obs:''},
    {id:2, data:P(-2), talhao:'T03', cultura:'CAN', plantioId:7, avaliador:'Técnico de campo', pontos:[pt({QP1:11,QP2:7,QP3:24,QP4:9,QP5:1.5}), pt({QP1:12,QP2:6,QP3:26,QP4:8,QP5:1.5}), pt({QP1:10,QP2:8,QP3:25,QP4:9,QP5:1.5})], obs:'Muda com gemas danificadas no caminhão; cobrimento alto.'},
    {id:3, data:P(-45), talhao:'T01', cultura:'BAT', plantioId:2, avaliador:'Técnico de campo', pontos:[pt({QP6:30,QP7:10,QP8:2}), pt({QP6:31,QP7:9,QP8:3}), pt({QP6:29,QP7:10,QP8:1})], obs:''}
  ];
  const TR = (id, dias, destino, qtd, placa, extra) => Object.assign({id, data:P(dias), origem:'T07', origemTxt:'', destino, material:'Muda de cana (tolete)', produtoId:null, qtd, un:'t', placa, motorista:'[Motorista]', saida:'07:10', chegada:'07:45', ticket:'', obs:''}, extra||{});
  d.transportes = [
    TR(1, -10, 'T03', 32, 'ABC1D23', {ticket:'101'}), TR(2, -10, 'T03', 31.5, 'EFG4H56', {ticket:'102', saida:'08:00', chegada:'08:40'}),
    TR(3, -9, 'T03', 33, 'ABC1D23', {ticket:'103'}), TR(4, -9, 'T03', 30, 'EFG4H56', {ticket:'104', saida:'09:20', chegada:'10:05'}),
    TR(5, -9, 'T03', 32.5, 'ABC1D23', {ticket:'105', saida:'13:00', chegada:'13:35'}),
    TR(6, -4, 'T03', 31, 'ABC1D23', {ticket:'106'}), TR(7, -4, 'T03', 30.5, 'EFG4H56', {ticket:'107', saida:'08:15', chegada:'08:50'}),
    TR(8, -3, 'T03', 29, 'ABC1D23', {ticket:'108', obs:'Muda passou da hora; parte com gema seca.'})
  ];
  d.seq = Object.assign(d.seq||{}, {pl:8, ql:4, tr:9});
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedLav(_seed()); }; }
if(!S.plantios){ seedLav(S); save(); }

// ================= Páginas =================
PAGES.push(
  {pg:'11107', n:'Cadastro de equipes de plantio', crud:'equipes'},
  {pg:'11108', n:'Padrões de qualidade do plantio', crud:'qualParams'},
  {pg:'11201', n:'Apontamento de plantio', view:'vPlantio'},
  {pg:'11202', n:'Apontamento de qualidade do plantio', view:'vQualidade'},
  {pg:'11204', n:'Apontamento de transporte do plantio', view:'vTransporte'},
  {pg:'11302', n:'Relatório de plantio', view:'rPlantio'},
  {pg:'11303', n:'Relatório de qualidade do plantio', view:'rQualidade'},
  {pg:'11304', n:'Relatório de transporte do plantio', view:'rTransporte'}
);
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);

Object.assign(CRUD, {
  equipes: {title:'Equipe de plantio', label:o=>o.nome, cols:['nome','tipo','pessoas','lider'], fields:[
    {k:'nome', l:'Nome da equipe / frente', t:'text', req:true, wide:true, ph:'Ex.: Frente 03 — Plantio de cana'},
    {k:'tipo', l:'Sistema', t:'opt', req:true, opts:[['mecanizado','Mecanizado'],['manual','Manual']]},
    {k:'pessoas', l:'Nº de pessoas', t:'number'},
    {k:'lider', l:'Líder / encarregado', t:'text'}]},
  qualParams: {title:'Padrão de qualidade', label:o=>cult(o.cultura).nome+' · '+o.nome, cols:['cultura','nome','unidade','min','max','ativo'], fields:[
    {k:'cultura', l:'Cultura', t:'ref', ref:'culturas', req:true},
    {k:'nome', l:'O que é medido', t:'text', req:true, ph:'Ex.: Gemas viáveis por metro'},
    {k:'unidade', l:'Unidade', t:'text', req:true, ph:'Ex.: gemas/m, cm, %'},
    {k:'min', l:'Mínimo aceitável', t:'number', h:'Deixe em branco se não houver'},
    {k:'max', l:'Máximo aceitável', t:'number', h:'Deixe em branco se não houver'},
    {k:'ativo', l:'Usar nas avaliações', t:'bool', def:true}]}
});
CRUD.talhoes.fields.push({k:'viveiro', l:'Viveiro de mudas', t:'bool', h:'Viveiro não entra no plantio da safra; aparece como origem no transporte'});
Object.assign(REFS_EXTRA, {equipes:[['plantios','equipe']], qualParams:[]});
REFS_EXTRA.talhoes = (REFS_EXTRA.talhoes||[]).concat([['plantios','talhao'],['transportes','destino'],['qualidades','talhao']]);
Object.assign(REF_NOME, {plantios:'Apontamento de plantio', transportes:'Apontamento de transporte', qualidades:'Apontamento de qualidade'});

// ================= Estado de tela =================
Object.assign(ui, {pl:null, ql:null, tr:null, lf:{talhao:''}});
{ const _go = A.go;
  A.go = function(r, opts={}){
    const pg = r[0]==='p' ? r.slice(1) : null;
    if(pg==='11201') ui.pl = opts.novo ? novoPlantio(opts.talhao) : (opts.id ? {ver:opts.id} : null);
    if(pg==='11202') ui.ql = opts.novo ? novaQual(opts.talhao, opts.plantioId) : (opts.id ? {ver:opts.id} : null);
    if(pg==='11204') ui.tr = opts.novo ? novoTransp(opts.destino) : (opts.id ? {ver:opts.id} : null);
    if(['11201','11202','11204'].includes(pg) && !opts.keep) ui.lf = {talhao:'', msg: opts.msg||''};
    if(opts.msg) ui.lf.msg = opts.msg;
    return _go.call(A, r, opts);
  };
}
function novoPlantio(talhao){ return {data:today(), talhao:talhao||'', variedade:'', area:'', equipe:'', espacamento:'', insumo:'', qtdInsumo:'', obs:'', err:''}; }
function novaQual(talhao, plantioId){ return {data:today(), talhao:talhao||'', plantioId:plantioId||'', avaliador:PERFIL_NOME[ui.perfil]||'', pontos:[{},{},{}], obs:'', err:''}; }
function novoTransp(destino){ const u = S.transportes[S.transportes.length-1] || {}; return {data:today(), origem:u.origem||'T07', origemTxt:'', destino:destino||u.destino||'', material:u.material||'Muda de cana (tolete)', qtd:'', un:'t', placa:u.placa||'', motorista:u.motorista||'', saida:'', chegada:'', ticket:'', obs:'', err:''}; }

// ================= Ações =================
Object.assign(A, {
  lfTal(v){ ui.lf.talhao = v; render(); },
  // ---- Plantio ----
  plSet(k, v, re){ const f = ui.pl; f[k] = v; f.err=''; if(k==='talhao'){ const t = tal(v); f.variedade = t ? t.variedade : ''; f.area = ''; const ult = S.plantios.filter(p=>p.talhao===v).pop(); if(ult){ f.equipe = f.equipe || ult.equipe; f.espacamento = f.espacamento || ult.espacamento; } } if(re) render(); else A.plPrev(); },
  plPrev(){
    const f = ui.pl, t = tal(f.talhao), e = $('plPrev'); if(!t || !e) return;
    const a = pnum(f.area) || 0, ja = plantadoEm(t.id, t.safra), pct = (ja + a) / t.area * 100;
    e.innerHTML = '<div class="row" style="justify-content:space-between;font-size:14px"><span>Depois deste apontamento</span><b>'+fmt(ja+a,2)+' de '+fmt(t.area,2)+' ha ('+fmt(pct,0)+'%)</b></div>'+barra(pct, pct>100.001?'over':'')+(pct>100.001?'<div class="note n-red" style="margin-top:8px">Passa da área do talhão em '+fmt(ja+a-t.area,2)+' ha. Confira a área ou o cadastro do talhão.</div>':'');
  },
  plTudo(){ const t = tal(ui.pl.talhao); if(!t) return; ui.pl.area = vin(restante(t)); render(); },
  plSalvar(){
    const f = ui.pl, t = tal(f.talhao), a = pnum(f.area);
    if(!t){ f.err = 'Escolha o talhão.'; return render(); }
    if(!(a>0)){ f.err = 'Digite a área plantada (ha).'; return render(); }
    if(a > restante(t) + 0.001){ f.err = 'A área passa do que falta plantar no talhão ('+fmt(restante(t),2)+' ha).'; return render(); }
    if(!f.equipe){ f.err = 'Escolha a equipe.'; return render(); }
    let insumo = null;
    if(f.insumo){
      const p = prod(f.insumo), q = pnum(f.qtdInsumo);
      if(!(q>0)){ f.err = 'Digite a quantidade de '+p.nome+' usada.'; return render(); }
      if(q > disp(p) + 0.0001){ f.err = 'Estoque insuficiente de '+p.nome+': disponível '+fmt(disp(p),3)+' '+p.un+'.'; return render(); }
      insumo = {produtoId:p.id, qtd:q};
    }
    const n = {id:proxNum('pl'), data:f.data||today(), talhao:t.id, safra:t.safra, cultura:t.cultura, variedade:f.variedade||t.variedade, area:+a.toFixed(2), equipe:f.equipe, sistema:eqp(f.equipe).tipo||'mecanizado', espacamento:String(f.espacamento).trim(), insumo, obs:String(f.obs).trim()};
    S.plantios.push(n);
    if(insumo){ const p = prod(insumo.produtoId); p.saldo = +(p.saldo - insumo.qtd).toFixed(3); S.movs.push({data:n.data, produtoId:p.id, tipo:'Saída (plantio)', qtd:insumo.qtd, ref:code('PL',n.id)+' · '+t.nome}); }
    save();
    const fim = restante(t) <= 0.001;
    A.pg('11201', {msg:'Plantio de '+fmt(a,2)+' ha no '+t.nome+' registrado'+(fim?' — talhão 100% plantado.':'.')+(insumo?' Saída de '+fmt(insumo.qtd,3)+' '+prod(insumo.produtoId).un+' do estoque.':''), lastPl:n.id});
  },
  plExcluir(id){
    const n = S.plantios.find(p=>p.id===id); if(!n) return;
    if(S.qualidades.some(q=>q.plantioId===id)){ ui.lf.msg = 'Este plantio tem avaliação de qualidade ligada. Exclua a avaliação primeiro.'; return render(); }
    if(n.insumo){ const p = prod(n.insumo.produtoId); p.saldo = +(p.saldo + n.insumo.qtd).toFixed(3); S.movs.push({data:today(), produtoId:p.id, tipo:'Estorno (plantio)', qtd:n.insumo.qtd, ref:code('PL',n.id)}); }
    S.plantios = S.plantios.filter(p=>p.id!==id); save(); A.pg('11201', {msg:'Apontamento '+code('PL',id)+' excluído.'});
  },
  // ---- Qualidade ----
  qlSet(k, v, re){ const f = ui.ql; f[k] = v; f.err=''; if(k==='talhao'){ f.pontos = [{},{},{}]; const ult = S.plantios.filter(p=>p.talhao===v).pop(); f.plantioId = ult ? ult.id : ''; } if(re) render(); },
  qlPt(i, pid, v){ ui.ql.pontos[i][pid] = v; A.qlCalc(); },
  qlAddPt(){ ui.ql.pontos.push({}); render(); },
  qlDelPt(i){ if(ui.ql.pontos.length>1){ ui.ql.pontos.splice(i,1); render(); } },
  qlCalc(){
    const f = ui.ql, t = tal(f.talhao); if(!t) return;
    paramsDe(t.cultura).forEach(p => { const e = $('qm_'+p.id); if(e) e.innerHTML = qmCell(p, f); });
  },
  qlSalvar(){
    const f = ui.ql, t = tal(f.talhao);
    if(!t){ f.err = 'Escolha o talhão.'; return render(); }
    const ps = paramsDe(t.cultura);
    if(!ps.length){ f.err = 'Não há padrões de qualidade cadastrados para '+cult(t.cultura).nome+' (pág. 11108).'; return render(); }
    const pontos = f.pontos.map(pt => { const o = {}; ps.forEach(p => { const v = pnum(pt[p.id]); if(!isNaN(v)) o[p.id] = v; }); return o; }).filter(o => Object.keys(o).length);
    if(!pontos.length){ f.err = 'Preencha as medidas de pelo menos um ponto.'; return render(); }
    const n = {id:proxNum('ql'), data:f.data||today(), talhao:t.id, cultura:t.cultura, plantioId:f.plantioId ? +f.plantioId : null, avaliador:String(f.avaliador).trim(), pontos, obs:String(f.obs).trim()};
    S.qualidades.push(n); save();
    const r = resumoQual(n);
    A.pg('11202', {id:n.id, msg: r.fora ? 'Avaliação salva: '+r.fora+' item(ns) fora do padrão no '+t.nome+'.' : 'Avaliação salva: tudo no padrão no '+t.nome+'.'});
  },
  qlExcluir(id){ S.qualidades = S.qualidades.filter(q=>q.id!==id); save(); A.pg('11202', {msg:'Avaliação '+code('QL',id)+' excluída.'}); },
  // ---- Transporte ----
  trSet(k, v, re){ ui.tr[k] = v; ui.tr.err=''; if(re) render(); },
  trAgora(k){ const d = new Date(); ui.tr[k] = String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); render(); },
  trSalvar(outra){
    const f = ui.tr, q = pnum(f.qtd);
    if(!f.origem){ f.err = 'De onde saiu a carga?'; return render(); }
    if(f.origem==='outro' && !String(f.origemTxt).trim()){ f.err = 'Escreva a origem da carga.'; return render(); }
    if(!f.destino){ f.err = 'Para qual talhão foi a carga?'; return render(); }
    if(!String(f.material).trim()){ f.err = 'O que foi transportado?'; return render(); }
    if(!(q>0)){ f.err = 'Digite a quantidade transportada.'; return render(); }
    if(!String(f.placa).trim()){ f.err = 'Digite a placa do caminhão.'; return render(); }
    const n = {id:proxNum('tr'), data:f.data||today(), origem:f.origem, origemTxt:String(f.origemTxt).trim(), destino:f.destino, material:String(f.material).trim(), produtoId:null, qtd:+q.toFixed(3), un:f.un||'t', placa:String(f.placa).trim().toUpperCase(), motorista:String(f.motorista).trim(), saida:f.saida, chegada:f.chegada, ticket:String(f.ticket).trim(), obs:String(f.obs).trim()};
    S.transportes.push(n); save();
    const msg = 'Viagem '+code('TR',n.id)+' registrada: '+fmt(q,3)+' '+n.un+' para o '+tal(n.destino).nome+'.';
    if(outra){ ui.tr = novoTransp(n.destino); ui.tr.data = n.data; ui.lf.msg = msg; render(); window.scrollTo(0,0); }
    else A.pg('11204', {msg});
  },
  trExcluir(id){ S.transportes = S.transportes.filter(t=>t.id!==id); save(); A.pg('11204', {msg:'Viagem '+code('TR',id)+' excluída.'}); }
});
function qmCell(p, f){
  const m = media(f.pontos.map(pt => pnum(pt[p.id]))), ok = dentro(p, m);
  return m==null ? '<span class="mut">—</span>' : '<b>'+fmt(m,2)+'</b> '+esc(p.unidade)+' '+(ok?'<span class="badge b-ok">No padrão</span>':'<span class="badge b-red">Fora do padrão</span>');
}
const origemNome = t => t.origem==='outro' ? (t.origemTxt||'Outro') : t.origem==='deposito' ? 'Depósito / armazém' : (tal(t.origem)||{}).nome || t.origem;

// ================= Componentes de tela =================
function msgLav(){ if(!ui.lf.msg) return ''; const m = ui.lf.msg; ui.lf.msg = ''; return '<div class="note n-ok" role="status" style="margin-bottom:14px">'+esc(m)+'</div>'; }
function chipsData(val, fn){
  const h = today(), o = ontemIso();
  return '<div class="chips">'+[[h,'Hoje'],[o,'Ontem']].map(([d,l]) => '<button type="button" class="chip'+(val===d?' on':'')+'" aria-pressed="'+(val===d)+'" onclick="'+fn+'(\'data\',\''+d+'\',true)">'+l+'</button>').join('')+
    '<label class="sr" for="dtOutra">Outra data</label><input id="dtOutra" type="date" class="i" style="width:auto;min-height:44px" value="'+esc(val)+'" onchange="'+fn+'(\'data\',this.value,true)"></div>';
}
function talhaoCards(sel, fn, opts={}){
  const lista = opts.lista || talhoesSafra();
  return '<div class="tcards" role="group" aria-label="Talhão">'+lista.map(t => {
    const pl = plantadoEm(t.id, t.safra), pct = pl / t.area * 100, on = sel===t.id;
    const info = opts.info ? opts.info(t) : (pct>=99.999 ? '<span class="badge b-ok">Plantado</span>' : fmt(t.area - pl,2)+' ha a plantar');
    return '<button type="button" class="tcard'+(on?' on':'')+'" aria-pressed="'+on+'" onclick="'+fn+'(\''+(opts.campo||'talhao')+'\',\''+t.id+'\',true)"><b>'+esc(t.nome)+'</b><small>'+esc(cult(t.cultura).nome)+' · '+esc(varNome(t.variedade))+' · '+fmt(t.area,2)+' ha</small>'+(opts.semBarra?'':barra(pct))+'<small>'+info+'</small></button>';
  }).join('')+'</div>';
}
function filtroTalhao(lista){
  return '<label class="f" style="max-width:320px">Talhão<select class="i" onchange="A.lfTal(this.value)"><option value="">Todos</option>'+lista.map(t=>'<option value="'+t.id+'" '+(ui.lf.talhao===t.id?'selected':'')+'>'+esc(t.nome)+'</option>').join('')+'</select></label>';
}
const acaoFixa = (btn) => '<div class="acao-fixa">'+btn+'</div>';

// ================= 11201 · Apontamento de plantio =================
function vPlantio(P){
  const f = ui.pl;
  if(f && f.ver) return vPlantioVer(P, f.ver);
  if(f) return vPlantioNovo(P);
  const ts = talhoesSafra(), tot = ts.reduce((s,t)=>s+t.area,0), pl = ts.reduce((s,t)=>s+plantadoEm(t.id,t.safra),0);
  const lista = S.plantios.filter(p => !ui.lf.talhao || p.talhao===ui.lf.talhao).slice().sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:b.id-a.id);
  let h = pageHead(P, 'Registre o que foi plantado no dia, por talhão. A cultura e a safra vêm do cadastro do talhão.', '<button class="btn pri" onclick="A.pg(\'11201\',{novo:true})">+ Apontar plantio</button>')+msgLav();
  h += '<div class="card stack" style="margin-bottom:14px"><div class="row" style="justify-content:space-between"><h2 style="font-size:18px">Safra '+esc((byId('safras',safraAtual())||{}).codigo||'')+' · andamento do plantio</h2><b>'+fmt(pl,2)+' de '+fmt(tot,2)+' ha ('+fmt(tot?pl/tot*100:0,0)+'%)</b></div>'+barra(tot?pl/tot*100:0)+
    '<div class="andamento">'+ts.map(t => { const x = plantadoEm(t.id,t.safra), pc = x/t.area*100; return '<button class="and-l" onclick="A.pg(\'11201\',{novo:true,talhao:\''+t.id+'\'})" '+(pc>=99.999?'disabled':'')+'><span><b>'+esc(t.nome)+'</b> <span class="mut">'+esc(cult(t.cultura).nome)+'</span></span><span class="mut">'+fmt(x,2)+'/'+fmt(t.area,2)+' ha</span>'+barra(pc)+'</button>'; }).join('')+'</div></div>';
  h += '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:10px"><h2 class="sec" style="margin:0">Últimos apontamentos</h2>'+filtroTalhao(ts)+'</div>';
  h += lista.length ? '<div class="lista">'+lista.slice(0,30).map(p => '<button class="linha" onclick="A.pg(\'11201\',{id:'+p.id+'})"><span class="l1"><span class="mut">'+code('PL',p.id)+' · '+dbr(p.data)+'</span></span><span class="l2"><b>'+esc(tal(p.talhao).nome)+' · '+esc(cult(p.cultura).nome)+' '+esc(varNome(p.variedade))+'</b><b>'+fmt(p.area,2)+' ha</b></span><span class="l3"><span>'+esc(eqp(p.equipe).nome)+(p.espacamento?' · '+esc(p.espacamento):'')+'</span><span>'+(p.insumo?fmt(p.insumo.qtd,3)+' '+esc(prod(p.insumo.produtoId).un)+' de '+esc(prod(p.insumo.produtoId).nome):'')+'</span></span></button>').join('')+'</div>'
    : '<div class="card empty">Nenhum plantio apontado'+(ui.lf.talhao?' neste talhão':'')+'.</div>';
  return h;
}
function vPlantioNovo(P){
  const f = ui.pl, t = tal(f.talhao);
  let h = subCrumb(P, 'Novo apontamento')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Apontar plantio</h1></div><button class="btn" onclick="A.pg(\'11201\')">Cancelar</button></div>';
  h += '<div class="card stack form-campo">'+(f.err?'<div class="note n-red" role="alert">'+esc(f.err)+'</div>':'');
  h += '<div class="f"><span>Quando foi?</span>'+chipsData(f.data, 'A.plSet')+'</div>';
  h += '<div class="f"><span>Qual talhão? <span class="req" aria-hidden="true">*</span></span>'+talhaoCards(f.talhao, 'A.plSet')+'</div>';
  if(t){
    const vars = S.variedades.filter(v=>v.cultura===t.cultura), sementes = S.produtos.filter(p => grupo(p.grupo).fam==='03');
    h += '<div class="formgrid">'+
      '<label class="f"><span>Área plantada (ha) <span class="req" aria-hidden="true">*</span></span><div class="row" style="flex-wrap:nowrap;gap:8px"><input class="i big-in" inputmode="decimal" value="'+esc(f.area)+'" oninput="A.plSet(\'area\',this.value)" placeholder="0,0"><button type="button" class="btn" style="white-space:nowrap" onclick="A.plTudo()">Tudo ('+fmt(restante(t),2)+')</button></div></label>'+
      '<label class="f"><span>Variedade</span><select class="i" onchange="A.plSet(\'variedade\',this.value)">'+vars.map(v=>'<option value="'+v.id+'" '+((f.variedade||t.variedade)===v.id?'selected':'')+'>'+esc(v.nome)+'</option>').join('')+'</select></label>'+
      '<div class="wide" id="plPrev"></div>'+
      '<div class="f wide"><span>Equipe <span class="req" aria-hidden="true">*</span></span><div class="chips">'+S.equipes.map(e=>'<button type="button" class="chip'+(f.equipe===e.id?' on':'')+'" aria-pressed="'+(f.equipe===e.id)+'" onclick="A.plSet(\'equipe\',\''+e.id+'\',true)">'+esc(e.nome)+'<small>'+(e.tipo==='manual'?'Manual':'Mecanizado')+(e.pessoas?' · '+e.pessoas+' pessoas':'')+'</small></button>').join('')+'</div></div>'+
      '<label class="f"><span>Espaçamento <span class="h">Opcional</span></span><input class="i" value="'+esc(f.espacamento)+'" oninput="A.plSet(\'espacamento\',this.value)" placeholder="Ex.: 1,50 m"></label>'+
      '<label class="f"><span>Semente / muda do estoque <span class="h">Opcional · dá baixa no estoque</span></span><select class="i" onchange="A.plSet(\'insumo\',this.value,true)"><option value="">Não usar do estoque</option>'+sementes.map(p=>'<option value="'+p.id+'" '+(f.insumo===p.id?'selected':'')+'>'+esc(p.nome)+' · disp. '+fmt(disp(p),3)+' '+esc(p.un)+'</option>').join('')+'</select></label>'+
      (f.insumo?'<label class="f"><span>Quantidade usada ('+esc(prod(f.insumo).un)+')</span><input class="i" inputmode="decimal" value="'+esc(f.qtdInsumo)+'" oninput="A.plSet(\'qtdInsumo\',this.value)"></label>':'')+
      '<label class="f wide"><span>Observação <span class="h">Opcional</span></span><textarea class="i" rows="2" oninput="A.plSet(\'obs\',this.value)" placeholder="Ex.: solo úmido, parada por chuva à tarde">'+esc(f.obs)+'</textarea></label></div>';
    if(t.cultura==='CAN') h += '<div class="note n-info" style="font-size:14px">Na cana, a muda que chega no talhão é apontada no <a href="#p11204" onclick="event.preventDefault();A.pg(\'11204\',{novo:true,destino:\''+t.id+'\'})">transporte do plantio (11204)</a>. O consumo de muda por hectare sai do relatório 11302.</div>';
  }
  h += acaoFixa('<button class="btn pri" onclick="A.plSalvar()" '+(t?'':'disabled')+'>Salvar plantio</button>') + '</div>';
  return h;
}
function vPlantioVer(P, id){
  const p = S.plantios.find(x=>x.id===id); if(!p) return '<div class="empty">Apontamento não encontrado.</div>';
  const t = tal(p.talhao), qs = S.qualidades.filter(q=>q.plantioId===id);
  let h = subCrumb(P, code('PL',p.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+code('PL',p.id)+' · '+esc(t.nome)+'</h1><p>'+dbr(p.data)+' · '+esc(eqp(p.equipe).nome)+'</p></div><button class="btn" onclick="A.pg(\'11201\')">Voltar</button></div>'+msgLav();
  h += '<div class="card stack"><div class="kv"><div><span>Área plantada</span><b>'+fmt(p.area,2)+' ha</b></div><div><span>Cultura / variedade</span><b>'+esc(cult(p.cultura).nome)+' · '+esc(varNome(p.variedade))+'</b></div><div><span>Espaçamento</span><b>'+esc(p.espacamento||'—')+'</b></div><div><span>Safra</span><b>'+esc((byId('safras',p.safra)||{}).codigo||'—')+'</b></div></div>'+
    (p.insumo?'<div class="row"><span class="integr">Pág. 31202 · saída de '+fmt(p.insumo.qtd,3)+' '+esc(prod(p.insumo.produtoId).un)+' de '+esc(prod(p.insumo.produtoId).nome)+'</span></div>':'')+
    (p.obs?'<div class="note n-info">'+esc(p.obs)+'</div>':'')+
    '<div><h3 style="font-size:16px;margin-bottom:6px">Qualidade deste plantio</h3>'+(qs.length ? qs.map(q => { const r = resumoQual(q); return '<button class="venc-l" onclick="A.pg(\'11202\',{id:'+q.id+'})"><span>'+code('QL',q.id)+' · '+dbr(q.data)+'</span>'+(r.fora?'<span class="badge b-red">'+r.fora+' fora do padrão</span>':'<span class="badge b-ok">No padrão</span>')+'</button>'; }).join('') : '<p class="mut" style="margin:0">Nenhuma avaliação ainda.</p>')+'</div>'+
    '<div class="row"><button class="btn pri" onclick="A.pg(\'11202\',{novo:true,talhao:\''+p.talhao+'\',plantioId:'+p.id+'})">Avaliar qualidade</button><button class="btn danger" onclick="A.plExcluir('+p.id+')">Excluir apontamento</button></div></div>';
  return h;
}

// ================= 11202 · Apontamento de qualidade do plantio =================
function vQualidade(P){
  const f = ui.ql;
  if(f && f.ver) return vQualVer(P, f.ver);
  if(f) return vQualNova(P);
  const lista = S.qualidades.filter(q => !ui.lf.talhao || q.talhao===ui.lf.talhao).slice().sort((a,b)=>a.data<b.data?1:-1);
  const fora = S.qualidades.filter(q => resumoQual(q).fora).length;
  const semAval = S.plantios.filter(p => p.data >= isoPlus(today(),-15) && !S.qualidades.some(q=>q.plantioId===p.id));
  let h = pageHead(P, 'Avalie o plantio no campo em alguns pontos do talhão. O sistema tira a média e compara com o padrão da cultura (pág. 11108).', '<button class="btn pri" onclick="A.pg(\'11202\',{novo:true})">+ Avaliar plantio</button>')+msgLav();
  if(semAval.length) h += '<div class="note n-warn" style="margin-bottom:14px"><b>'+semAval.length+' plantio(s) dos últimos 15 dias sem avaliação:</b> '+semAval.map(p=>'<a href="#p11202" onclick="event.preventDefault();A.pg(\'11202\',{novo:true,talhao:\''+p.talhao+'\',plantioId:'+p.id+'})">'+esc(tal(p.talhao).nome)+' ('+dCurta(p.data)+')</a>').join(', ')+'</div>';
  h += '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:10px"><h2 class="sec" style="margin:0">Avaliações'+(fora?' · <span class="badge b-red">'+fora+' com item fora do padrão</span>':'')+'</h2>'+filtroTalhao(S.talhoes.filter(t=>!t.viveiro))+'</div>';
  h += lista.length ? '<div class="lista">'+lista.map(q => { const r = resumoQual(q); return '<button class="linha" onclick="A.pg(\'11202\',{id:'+q.id+'})"><span class="l1"><span class="mut">'+code('QL',q.id)+' · '+dbr(q.data)+'</span>'+(r.fora?'<span class="badge b-red">'+r.fora+' fora do padrão</span>':'<span class="badge b-ok">No padrão</span>')+'</span><span class="l2"><b>'+esc(tal(q.talhao).nome)+' · '+esc(cult(q.cultura).nome)+'</b><b>'+(r.nota==null?'—':r.nota+'%')+'</b></span><span class="l3"><span>'+q.pontos.length+' ponto(s) · '+esc(q.avaliador||'')+'</span><span>'+(q.plantioId?'Plantio '+code('PL',q.plantioId):'')+'</span></span></button>'; }).join('')+'</div>'
    : '<div class="card empty">Nenhuma avaliação'+(ui.lf.talhao?' neste talhão':'')+'.</div>';
  return h;
}
function vQualNova(P){
  const f = ui.ql, t = tal(f.talhao), ps = t ? paramsDe(t.cultura) : [];
  let h = subCrumb(P, 'Nova avaliação')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Avaliar qualidade do plantio</h1></div><button class="btn" onclick="A.pg(\'11202\')">Cancelar</button></div>';
  h += '<div class="card stack form-campo">'+(f.err?'<div class="note n-red" role="alert">'+esc(f.err)+'</div>':'');
  h += '<div class="f"><span>Quando foi?</span>'+chipsData(f.data, 'A.qlSet')+'</div>';
  h += '<div class="f"><span>Qual talhão? <span class="req" aria-hidden="true">*</span></span>'+talhaoCards(f.talhao, 'A.qlSet', {lista:S.talhoes.filter(x=>!x.viveiro && plantadoEm(x.id,x.safra)>0), semBarra:true, info:x=>{ const n = S.qualidades.filter(q=>q.talhao===x.id).length; return fmt(plantadoEm(x.id,x.safra),2)+' ha plantados · '+n+' avaliação(ões)'; }})+'</div>';
  if(t){
    const pls = S.plantios.filter(p=>p.talhao===t.id).slice().reverse();
    h += '<div class="formgrid"><label class="f"><span>Plantio avaliado</span><select class="i" onchange="A.qlSet(\'plantioId\',this.value)"><option value="">Talhão em geral</option>'+pls.map(p=>'<option value="'+p.id+'" '+(+f.plantioId===p.id?'selected':'')+'>'+code('PL',p.id)+' · '+dbr(p.data)+' · '+fmt(p.area,2)+' ha</option>').join('')+'</select></label>'+
      '<label class="f"><span>Avaliador</span><input class="i" value="'+esc(f.avaliador)+'" oninput="A.qlSet(\'avaliador\',this.value)"></label></div>';
    if(!ps.length) h += '<div class="note n-warn">Não há padrões de qualidade para '+esc(cult(t.cultura).nome)+'. Cadastre na <a href="#p11108" onclick="event.preventDefault();A.pg(\'11108\')">pág. 11108</a>.</div>';
    else {
      h += '<div class="note n-info" style="font-size:14px">Meça em pontos diferentes do talhão (início, meio e fim da linha). Deixe em branco o que não mediu.</div>';
      h += '<div class="pontos">'+f.pontos.map((pt,i) => '<fieldset class="ponto"><legend>Ponto '+(i+1)+'</legend>'+ps.map(p => '<label class="f"><span>'+esc(p.nome)+' <span class="h">'+esc(p.unidade)+'</span></span><input class="i big-in" inputmode="decimal" value="'+esc(pt[p.id]==null?'':pt[p.id])+'" oninput="A.qlPt('+i+',\''+p.id+'\',this.value)"></label>').join('')+
        (f.pontos.length>1?'<button type="button" class="btn sm danger" onclick="A.qlDelPt('+i+')">Remover ponto</button>':'')+'</fieldset>').join('')+'</div>'+
        '<button type="button" class="btn" style="align-self:flex-start" onclick="A.qlAddPt()">+ Adicionar ponto</button>';
      h += '<div class="card" style="background:#FAFAF6"><h2 style="font-size:17px;margin-bottom:8px">Resultado (média dos pontos)</h2><div class="tbox"><table><thead><tr><th>Item</th><th>Padrão</th><th>Média</th></tr></thead><tbody>'+
        ps.map(p=>'<tr><td>'+esc(p.nome)+'</td><td class="mut">'+esc(metaTxt(p))+'</td><td id="qm_'+p.id+'">'+qmCell(p, f)+'</td></tr>').join('')+'</tbody></table></div></div>';
      h += '<label class="f"><span>Observação <span class="h">Opcional</span></span><textarea class="i" rows="2" oninput="A.qlSet(\'obs\',this.value)" placeholder="Ex.: muda com gemas secas">'+esc(f.obs)+'</textarea></label>';
    }
  }
  h += acaoFixa('<button class="btn pri" onclick="A.qlSalvar()" '+(t&&ps.length?'':'disabled')+'>Salvar avaliação</button>') + '</div>';
  return h;
}
function vQualVer(P, id){
  const q = S.qualidades.find(x=>x.id===id); if(!q) return '<div class="empty">Avaliação não encontrada.</div>';
  const t = tal(q.talhao), r = resumoQual(q);
  let h = subCrumb(P, code('QL',q.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+code('QL',q.id)+' · '+esc(t.nome)+'</h1><p>'+dbr(q.data)+' · '+esc(q.avaliador||'')+(q.plantioId?' · plantio '+code('PL',q.plantioId):'')+'</p></div><button class="btn" onclick="A.pg(\'11202\')">Voltar</button></div>'+msgLav();
  h += '<div class="card stack">'+(r.fora?'<div class="note n-red"><b>'+r.fora+' item(ns) fora do padrão.</b> Converse com a equipe e, se precisar, faça o repasse.</div>':'<div class="note n-ok"><b>Plantio dentro do padrão.</b></div>')+
    '<div class="tbox"><table><thead><tr><th>Item</th><th>Padrão</th>'+q.pontos.map((_,i)=>'<th class="n">P'+(i+1)+'</th>').join('')+'<th class="n">Média</th><th></th></tr></thead><tbody>'+
    r.linhas.map(l=>'<tr><td>'+esc(l.p.nome)+'</td><td class="mut">'+esc(metaTxt(l.p))+'</td>'+q.pontos.map(pt=>'<td class="n">'+(pt[l.p.id]==null?'—':fmt(pt[l.p.id],2))+'</td>').join('')+'<td class="n"><b>'+fmt(l.m,2)+'</b></td><td>'+(l.ok?'<span class="badge b-ok">No padrão</span>':'<span class="badge b-red">Fora</span>')+'</td></tr>').join('')+'</tbody></table></div>'+
    (q.obs?'<div class="note n-info">'+esc(q.obs)+'</div>':'')+
    '<div class="row"><button class="btn" onclick="A.pg(\'11202\',{novo:true,talhao:\''+q.talhao+'\'})">Nova avaliação neste talhão</button><button class="btn danger" onclick="A.qlExcluir('+q.id+')">Excluir avaliação</button></div></div>';
  return h;
}

// ================= 11204 · Apontamento de transporte do plantio =================
function vTransporte(P){
  const f = ui.tr;
  if(f && f.ver) return vTranspVer(P, f.ver);
  if(f) return vTranspNovo(P);
  const lista = S.transportes.filter(t => !ui.lf.talhao || t.destino===ui.lf.talhao).slice().sort((a,b)=>a.data<b.data?1:a.data>b.data?-1:b.id-a.id);
  const hoje = S.transportes.filter(t=>t.data===today());
  let h = pageHead(P, 'Cada viagem de muda ou semente até o talhão. Ajuda a saber quanto chegou, de onde veio e o consumo por hectare.', '<button class="btn pri" onclick="A.pg(\'11204\',{novo:true})">+ Apontar viagem</button>')+msgLav();
  h += '<div class="grid3" style="margin-bottom:14px"><div class="card mini"><span>Viagens hoje</span><b>'+hoje.length+'</b><small>'+fmt(hoje.reduce((s,t)=>s+t.qtd,0),2)+' t</small></div>'+
    '<div class="card mini"><span>Últimos 7 dias</span><b>'+fmt(S.transportes.filter(t=>t.data>=isoPlus(today(),-6)).reduce((s,t)=>s+t.qtd,0),2)+' t</b><small>'+S.transportes.filter(t=>t.data>=isoPlus(today(),-6)).length+' viagem(ns)</small></div>'+
    '<div class="card mini"><span>Total da safra</span><b>'+fmt(S.transportes.reduce((s,t)=>s+t.qtd,0),2)+' t</b><small>'+S.transportes.length+' viagem(ns)</small></div></div>';
  h += '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:10px"><h2 class="sec" style="margin:0">Viagens</h2>'+filtroTalhao(talhoesSafra())+'</div>';
  h += lista.length ? '<div class="lista">'+lista.slice(0,40).map(t => '<button class="linha" onclick="A.pg(\'11204\',{id:'+t.id+'})"><span class="l1"><span class="mut">'+code('TR',t.id)+' · '+dbr(t.data)+(t.ticket?' · ticket '+esc(t.ticket):'')+'</span></span><span class="l2"><b>'+esc(origemNome(t))+' → '+esc(tal(t.destino).nome)+'</b><b>'+fmt(t.qtd,3)+' '+esc(t.un)+'</b></span><span class="l3"><span>'+esc(t.material)+' · '+esc(t.placa)+(t.motorista?' · '+esc(t.motorista):'')+'</span><span>'+(t.saida?esc(t.saida)+(t.chegada?' → '+esc(t.chegada):''):'')+'</span></span></button>').join('')+'</div>'
    : '<div class="card empty">Nenhuma viagem'+(ui.lf.talhao?' para este talhão':'')+'.</div>';
  return h;
}
function vTranspNovo(P){
  const f = ui.tr;
  const viveiros = S.talhoes.filter(t=>t.viveiro), outros = S.talhoes.filter(t=>!t.viveiro);
  let h = subCrumb(P, 'Nova viagem')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Apontar viagem</h1></div><button class="btn" onclick="A.pg(\'11204\')">Cancelar</button></div>'+msgLav();
  h += '<div class="card stack form-campo">'+(f.err?'<div class="note n-red" role="alert">'+esc(f.err)+'</div>':'');
  h += '<div class="f"><span>Quando foi?</span>'+chipsData(f.data, 'A.trSet')+'</div>';
  h += '<div class="f"><span>De onde saiu? <span class="req" aria-hidden="true">*</span></span><div class="chips">'+
    viveiros.map(t=>'<button type="button" class="chip'+(f.origem===t.id?' on':'')+'" aria-pressed="'+(f.origem===t.id)+'" onclick="A.trSet(\'origem\',\''+t.id+'\',true)">'+esc(t.nome)+'<small>viveiro</small></button>').join('')+
    [['deposito','Depósito / armazém'],['outro','Outro lugar']].map(([k,l])=>'<button type="button" class="chip'+(f.origem===k?' on':'')+'" aria-pressed="'+(f.origem===k)+'" onclick="A.trSet(\'origem\',\''+k+'\',true)">'+l+'</button>').join('')+'</div>'+
    '<label class="f" style="margin-top:8px"><span class="h">Ou muda de outro talhão de cana:</span><select class="i" onchange="A.trSet(\'origem\',this.value,true)"><option value="">Escolha o talhão…</option>'+outros.filter(t=>t.cultura==='CAN').map(t=>'<option value="'+t.id+'" '+(f.origem===t.id?'selected':'')+'>'+esc(t.nome)+'</option>').join('')+'</select></label>'+(f.origem==='outro'?'<input class="i" style="margin-top:8px" value="'+esc(f.origemTxt)+'" oninput="A.trSet(\'origemTxt\',this.value)" placeholder="Ex.: viveiro do vizinho, fornecedor de mudas">':'')+'</div>';
  h += '<div class="f"><span>Para qual talhão? <span class="req" aria-hidden="true">*</span></span>'+talhaoCards(f.destino, 'A.trSet', {campo:'destino', semBarra:true, info:t=>{ const q = S.transportes.filter(x=>x.destino===t.id).reduce((s,x)=>s+x.qtd,0); return q ? fmt(q,2)+' t já recebidas' : 'nada recebido ainda'; }})+'</div>';
  h += '<div class="formgrid">'+
    '<label class="f"><span>O que foi levado <span class="req" aria-hidden="true">*</span></span><input class="i" list="trMat" value="'+esc(f.material)+'" oninput="A.trSet(\'material\',this.value)"><datalist id="trMat"><option value="Muda de cana (tolete)"><option value="Muda de cana (MPB)"><option value="Batata-semente"><option value="Semente de amendoim"></datalist></label>'+
    '<label class="f"><span>Quantidade <span class="req" aria-hidden="true">*</span></span><div class="row" style="flex-wrap:nowrap;gap:8px"><input class="i big-in" inputmode="decimal" value="'+esc(f.qtd)+'" oninput="A.trSet(\'qtd\',this.value)" placeholder="0,0"><select class="i" style="width:110px" onchange="A.trSet(\'un\',this.value)" aria-label="Unidade">'+['t','sc','cx','un'].map(u=>'<option '+(f.un===u?'selected':'')+'>'+u+'</option>').join('')+'</select></div></label>'+
    '<label class="f"><span>Placa do caminhão <span class="req" aria-hidden="true">*</span></span><input class="i" value="'+esc(f.placa)+'" oninput="A.trSet(\'placa\',this.value)" placeholder="ABC1D23" style="text-transform:uppercase"></label>'+
    '<label class="f"><span>Motorista</span><input class="i" value="'+esc(f.motorista)+'" oninput="A.trSet(\'motorista\',this.value)"></label>'+
    '<div class="f"><span>Saída</span><div class="row" style="flex-wrap:nowrap;gap:8px"><input type="time" class="i" aria-label="Hora de saída" value="'+esc(f.saida)+'" onchange="A.trSet(\'saida\',this.value)"><button type="button" class="btn" onclick="A.trAgora(\'saida\')">Agora</button></div></div>'+
    '<div class="f"><span>Chegada</span><div class="row" style="flex-wrap:nowrap;gap:8px"><input type="time" class="i" aria-label="Hora de chegada" value="'+esc(f.chegada)+'" onchange="A.trSet(\'chegada\',this.value)"><button type="button" class="btn" onclick="A.trAgora(\'chegada\')">Agora</button></div></div>'+
    '<label class="f"><span>Nº do ticket / romaneio <span class="h">Opcional</span></span><input class="i" inputmode="numeric" value="'+esc(f.ticket)+'" oninput="A.trSet(\'ticket\',this.value)"></label>'+
    '<label class="f wide"><span>Observação <span class="h">Opcional</span></span><textarea class="i" rows="2" oninput="A.trSet(\'obs\',this.value)" placeholder="Ex.: muda passou da hora, carga molhada">'+esc(f.obs)+'</textarea></label></div>';
  h += acaoFixa('<button class="btn" onclick="A.trSalvar(true)">Salvar e lançar outra</button><button class="btn pri" onclick="A.trSalvar(false)">Salvar viagem</button>') + '</div>';
  return h;
}
function vTranspVer(P, id){
  const t = S.transportes.find(x=>x.id===id); if(!t) return '<div class="empty">Viagem não encontrada.</div>';
  let h = subCrumb(P, code('TR',t.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+code('TR',t.id)+' · '+esc(origemNome(t))+' → '+esc(tal(t.destino).nome)+'</h1><p>'+dbr(t.data)+(t.ticket?' · ticket '+esc(t.ticket):'')+'</p></div><button class="btn" onclick="A.pg(\'11204\')">Voltar</button></div>'+msgLav();
  h += '<div class="card stack"><div class="kv"><div><span>Carga</span><b>'+fmt(t.qtd,3)+' '+esc(t.un)+'</b></div><div><span>Material</span><b>'+esc(t.material)+'</b></div><div><span>Caminhão</span><b>'+esc(t.placa)+'</b></div><div><span>Motorista</span><b>'+esc(t.motorista||'—')+'</b></div><div><span>Saída</span><b>'+esc(t.saida||'—')+'</b></div><div><span>Chegada</span><b>'+esc(t.chegada||'—')+'</b></div></div>'+
    (t.obs?'<div class="note n-info">'+esc(t.obs)+'</div>':'')+
    '<div class="row"><button class="btn" onclick="A.pg(\'11204\',{novo:true,destino:\''+t.destino+'\'})">Nova viagem para '+esc(tal(t.destino).nome)+'</button><button class="btn danger" onclick="A.trExcluir('+t.id+')">Excluir viagem</button></div></div>';
  return h;
}

// ================= Relatórios =================
function rPlantio(P){
  const f = ui.rf, safra = f.psafra || safraAtual();
  const ts = S.talhoes.filter(t => !t.viveiro && t.safra===safra && (t.cultura!=='CAN' || !t.estagio || t.estagio==='Cana-planta') && (!f.pcultura || t.cultura===f.pcultura));
  let tot = {area:0, pl:0};
  let t = '<table><thead><tr><th>Talhão</th><th>Cultura / variedade</th><th class="n">Área</th><th class="n">Plantado</th><th>Andamento</th><th>Período</th><th class="n">Muda recebida</th><th class="n">Muda/ha</th></tr></thead><tbody>';
  ts.forEach(x => {
    const ps = S.plantios.filter(p => p.talhao===x.id && p.safra===safra && (!f.pde || p.data>=f.pde) && (!f.pate || p.data<=f.pate));
    const pl = ps.reduce((s,p)=>s+p.area,0), tr = S.transportes.filter(r=>r.destino===x.id && r.un==='t').reduce((s,r)=>s+r.qtd,0);
    const datas = ps.map(p=>p.data).sort(); tot.area += x.area; tot.pl += pl;
    t += '<tr><td><b>'+esc(x.nome)+'</b></td><td>'+esc(cult(x.cultura).nome)+' · '+esc(varNome(x.variedade))+'</td><td class="n">'+fmt(x.area,2)+' ha</td><td class="n">'+fmt(pl,2)+' ha</td><td style="min-width:120px">'+barra(pl/x.area*100)+'<span class="mut" style="font-size:12px">'+fmt(pl/x.area*100,0)+'%</span></td><td>'+(datas.length?dbr(datas[0])+(datas.length>1?' a '+dbr(datas[datas.length-1]):''):'—')+'</td><td class="n">'+(tr?fmt(tr,2)+' t':'—')+'</td><td class="n">'+(tr&&pl?fmt(tr/pl,2)+' t':'—')+'</td></tr>';
  });
  t += '<tr class="tot"><td colspan="2">Total · '+ts.length+' talhão(ões)</td><td class="n">'+fmt(tot.area,2)+' ha</td><td class="n">'+fmt(tot.pl,2)+' ha</td><td colspan="4">'+fmt(tot.area?tot.pl/tot.area*100:0,0)+'% plantado</td></tr></tbody></table>';
  const porEq = {}; S.plantios.filter(p=>p.safra===safra && (!f.pde || p.data>=f.pde) && (!f.pate || p.data<=f.pate) && (!f.pcultura || p.cultura===f.pcultura)).forEach(p => { porEq[p.equipe] = porEq[p.equipe] || {a:0, d:new Set()}; porEq[p.equipe].a += p.area; porEq[p.equipe].d.add(p.data); });
  t += '<h3 style="font-size:16px;margin:18px 0 8px">Rendimento por equipe</h3><table><thead><tr><th>Equipe</th><th class="n">Área plantada</th><th class="n">Dias com plantio</th><th class="n">Média por dia</th></tr></thead><tbody>'+
    Object.keys(porEq).map(k=>'<tr><td>'+esc(eqp(k).nome)+'</td><td class="n">'+fmt(porEq[k].a,2)+' ha</td><td class="n">'+porEq[k].d.size+'</td><td class="n">'+fmt(porEq[k].a/porEq[k].d.size,2)+' ha/dia</td></tr>').join('')+'</tbody></table>';
  return repWrap(P, 'Andamento do plantio por talhão, consumo de muda por hectare e rendimento das equipes.', filtSel('psafra','Safra',S.safras.map(s=>[s.id,s.codigo])).replace('<option value="">Todos</option>','')+filtSel('pcultura','Cultura',S.culturas.map(c=>[c.id,c.nome]))+filtDate('pde','Plantio de')+filtDate('pate','Até'), t);
}
function rQualidade(P){
  const f = ui.rf, qs = S.qualidades.filter(q => (!f.qcult || q.cultura===f.qcult) && (!f.qtal || q.talhao===f.qtal) && (!f.qde || q.data>=f.qde) && (!f.qate || q.data<=f.qate)).slice().sort((a,b)=>a.data<b.data?1:-1);
  let t = '<table><thead><tr><th>Avaliação</th><th>Data</th><th>Talhão</th><th>Cultura</th><th class="n">Pontos</th><th>Itens fora do padrão</th><th class="n">Nota</th></tr></thead><tbody>'+
    qs.map(q=>{ const r = resumoQual(q); return '<tr class="click" onclick="A.pg(\'11202\',{id:'+q.id+'})"><td>'+code('QL',q.id)+'</td><td>'+dbr(q.data)+'</td><td>'+esc(tal(q.talhao).nome)+'</td><td>'+esc(cult(q.cultura).nome)+'</td><td class="n">'+q.pontos.length+'</td><td>'+(r.fora?r.linhas.filter(l=>!l.ok).map(l=>esc(l.p.nome)+' ('+fmt(l.m,1)+' '+esc(l.p.unidade)+')').join(', '):'<span class="badge b-ok">Nenhum</span>')+'</td><td class="n"><b>'+(r.nota==null?'—':r.nota+'%')+'</b></td></tr>'; }).join('');
  const ok = qs.filter(q=>!resumoQual(q).fora).length;
  t += '<tr class="tot"><td colspan="5">'+qs.length+' avaliação(ões)</td><td colspan="2">'+ok+' totalmente no padrão'+(qs.length?' ('+fmt(ok/qs.length*100,0)+'%)':'')+'</td></tr></tbody></table>';
  // Médias por item e cultura
  const cs = S.culturas.filter(c => !f.qcult || c.id===f.qcult);
  t += '<h3 style="font-size:16px;margin:18px 0 8px">Média de cada item no período</h3><table><thead><tr><th>Cultura</th><th>Item</th><th>Padrão</th><th class="n">Média</th><th></th></tr></thead><tbody>';
  cs.forEach(c => paramsDe(c.id).forEach(p => { const vals = []; qs.filter(q=>q.cultura===c.id).forEach(q=>q.pontos.forEach(pt=>{ if(pt[p.id]!=null) vals.push(pt[p.id]); })); if(!vals.length) return; const m = media(vals), okk = dentro(p,m); t += '<tr><td>'+esc(c.nome)+'</td><td>'+esc(p.nome)+'</td><td class="mut">'+esc(metaTxt(p))+'</td><td class="n">'+fmt(m,2)+' '+esc(p.unidade)+'</td><td>'+(okk?'<span class="badge b-ok">No padrão</span>':'<span class="badge b-red">Fora</span>')+'</td></tr>'; }));
  t += '</tbody></table>';
  return repWrap(P, 'Avaliações de qualidade do plantio e média de cada item comparada ao padrão.', filtSel('qcult','Cultura',S.culturas.map(c=>[c.id,c.nome]))+filtSel('qtal','Talhão',S.talhoes.filter(x=>!x.viveiro).map(x=>[x.id,x.nome]))+filtDate('qde','De')+filtDate('qate','Até'), t);
}
function rTransporte(P){
  const f = ui.rf, ts = S.transportes.filter(t => (!f.tde || t.data>=f.tde) && (!f.tate || t.data<=f.tate) && (!f.tdest || t.destino===f.tdest) && (!f.tplaca || t.placa===f.tplaca)).slice().sort((a,b)=>a.data<b.data?1:-1);
  let t = '<table><thead><tr><th>Viagem</th><th>Data</th><th>Origem → destino</th><th>Material</th><th class="n">Carga</th><th>Caminhão</th><th>Saída → chegada</th><th>Ticket</th></tr></thead><tbody>'+
    ts.map(x=>'<tr class="click" onclick="A.pg(\'11204\',{id:'+x.id+'})"><td>'+code('TR',x.id)+'</td><td>'+dbr(x.data)+'</td><td>'+esc(origemNome(x))+' → '+esc(tal(x.destino).nome)+'</td><td>'+esc(x.material)+'</td><td class="n">'+fmt(x.qtd,3)+' '+esc(x.un)+'</td><td>'+esc(x.placa)+'</td><td>'+esc(x.saida||'—')+(x.chegada?' → '+esc(x.chegada):'')+'</td><td>'+esc(x.ticket||'—')+'</td></tr>').join('');
  const porDest = {}; ts.forEach(x => { const k = x.destino+'|'+x.un; porDest[k] = (porDest[k]||0) + x.qtd; });
  Object.keys(porDest).forEach(k => { const [d,u] = k.split('|'); t += '<tr class="tot"><td colspan="4">Total para '+esc(tal(d).nome)+'</td><td class="n">'+fmt(porDest[k],3)+' '+esc(u)+'</td><td colspan="3"></td></tr>'; });
  t += '<tr class="tot"><td colspan="8">'+ts.length+' viagem(ns)</td></tr></tbody></table>';
  return repWrap(P, 'Viagens de muda e semente por período, destino e caminhão.', filtDate('tde','De')+filtDate('tate','Até')+filtSel('tdest','Destino',S.talhoes.filter(x=>!x.viveiro).map(x=>[x.id,x.nome]))+filtSel('tplaca','Caminhão',[...new Set(S.transportes.map(x=>x.placa))].map(p=>[p,p])), t);
}

// ================= Painel no início do módulo 11 =================
{ const _home = vModHome;
  vModHome = function(mod){
    const base = _home(mod);
    if(mod!=='11') return base;
    const ts = talhoesSafra(), tot = ts.reduce((s,t)=>s+t.area,0), pl = ts.reduce((s,t)=>s+plantadoEm(t.id,t.safra),0);
    const fora = S.qualidades.filter(q => q.data>=isoPlus(today(),-30) && resumoQual(q).fora).length;
    const trHoje = S.transportes.filter(t=>t.data===today());
    const btn = (pg, t, d, ico) => '<button class="atalho" onclick="A.pg(\''+pg+'\',{novo:true})"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ico+'</svg><b>'+t+'</b><small>'+d+'</small></button>';
    const top = '<div class="painel"><h2 class="sec" style="margin-top:0">Apontar no campo</h2><div class="grid4 atalhos">'+
      btn('11201','Plantio','área plantada do dia','<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-3-6-8-6 0 3 3 6 8 6z"/>')+
      btn('11202','Qualidade do plantio','medir em pontos do talhão','<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>')+
      '<button class="atalho" onclick="A.pg(\'11203\')"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16a4 4 0 0 1-.9-7.9A6 6 0 0 1 17.7 7 4.5 4.5 0 0 1 17.5 16"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/></svg><b>Meteorologia</b><small>chuva e estação</small></button>'+
      btn('11204','Transporte do plantio','viagem de muda/semente','<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>')+'</div>'+
      '<div class="grid3" style="margin-top:12px"><a class="card mini" href="#p11302" onclick="event.preventDefault();A.pg(\'11302\')"><span>Plantio da safra</span><b>'+fmt(tot?pl/tot*100:0,0)+'%</b><small>'+fmt(pl,2)+' de '+fmt(tot,2)+' ha</small></a>'+
      '<a class="card mini'+(fora?' alerta-red':'')+'" href="#p11202" onclick="event.preventDefault();A.pg(\'11202\')"><span>Qualidade · 30 dias</span><b>'+fora+'</b><small>avaliação(ões) com item fora do padrão</small></a>'+
      '<a class="card mini" href="#p11204" onclick="event.preventDefault();A.pg(\'11204\')"><span>Transporte hoje</span><b>'+trHoje.length+' viagem(ns)</b><small>'+fmt(trHoje.reduce((s,t)=>s+t.qtd,0),2)+' t</small></a></div></div>';
    return base.replace('<div class="idx">', top+'<div class="idx">');
  };
}
Object.assign(MODCOUNT, {'11': () => S.plantios.filter(p => p.data >= isoPlus(today(),-15) && !S.qualidades.some(q=>q.plantioId===p.id)).length});

Object.assign(window, {vPlantio, vQualidade, vTransporte, rPlantio, rQualidade, rTransporte});
ui.route = parseRoute(location.hash);
render();
