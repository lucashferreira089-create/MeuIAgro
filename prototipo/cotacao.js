// =====================================================================
// MeuIAgro — COTAÇÃO DE COMPRAS (32204) e AVISO DE PREÇO-ALVO (51101)
//
// Cotação: mesma lista para várias revendas → cada proposta com preço, frete,
// prazo e pagamento → compara pelo TOTAL (com frete) → a escolhida abre a
// ordem de compra preenchida, que segue a regra de aprovação de sempre.
// O sistema só compara: quem manda a mensagem e quem fecha é a pessoa.
//
// Preço-alvo: campo "alvo" em S.cotacoes; avisa quando o indicador chega lá.
//
// Dados novos em S: cotas
// =====================================================================

const ctNum = c => code('CT', c.id);
function seedCotas(d){
  d.cotas = []; d.seq = Object.assign(d.seq||{}, {ct:1});
  if(!ehBaseDemo(d)) return d;
  d.cotas = [{id:d.seq.ct++, data:dPlus(-1), entrega:dPlus(12), itens:[{produtoId:'M6', desc:'', un:'t', qtd:12}], status:'Aberta', escolhida:null, ocId:null, obs:'',
    props:[
      {fornecedor:'FO1', precos:[3180], frete:1900, prazo:dPlus(9), pag:{n:1, intervalo:30, forma:'Boleto'}},
      {fornecedor:'FO2', precos:[3260], frete:0, prazo:dPlus(6), pag:{n:2, intervalo:30, forma:'Boleto'}},
      {fornecedor:'FO4', precos:[], frete:0, prazo:'', pag:{n:1, intervalo:30, forma:'Boleto'}}
    ]}];
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedCotas(_seed()); }; }
if(!S.cotas){ seedCotas(S); save(); }
Object.assign(SEQ_POS, {ct:'cotas'});
PAGES.push({pg:'32204', n:'Cotação com fornecedores', view:'vCotacao'});
REFS_EXTRA.produtos = REFS_EXTRA.produtos.concat([]);
REF_NOME.cotas = 'Cotação';
badgeMap['Aberta'] = 'b-blue'; badgeMap['Fechada'] = 'b-ok';
{ const _u = isUsed; isUsed = function(ent, id){
  if(ent==='fornecedores' && S.cotas.some(c=>c.props.some(p=>p.fornecedor===id))) return 'Cotação';
  if(ent==='produtos' && S.cotas.some(c=>c.itens.some(i=>i.produtoId===id))) return 'Cotação';
  return _u(ent, id); }; }

// ================= Contas =================
const propCompleta = (c, p) => c.itens.every((_,i) => p.precos[i]>0);
const propTotal = (c, p) => +(c.itens.reduce((s,it,i)=>s+it.qtd*(p.precos[i]||0),0)+(+p.frete||0)).toFixed(2);
// completas primeiro, pelo total com frete; incompletas e sem resposta no fim
function ranking(c){
  const l = c.props.map(p=>({p, ok:propCompleta(c,p), total:propTotal(c,p), respondeu:p.precos.some(x=>x>0), atrasa:!!(p.prazo && c.entrega && p.prazo>c.entrega)}));
  return l.sort((a,b)=>(b.ok-a.ok)||(b.respondeu-a.respondeu)||a.total-b.total);
}
const textoCotacao = c => 'Olá! Gostaria de uma cotação ('+ctNum(c)+'):\n\n'+c.itens.map(it=>'• '+fmt(it.qtd,3)+' '+itUn(it)+' de '+itNome(it)).join('\n')+(c.entrega?'\n\nEntrega até '+dbr(c.entrega)+'.':'')+'\n\nPode me passar preço por unidade, frete, prazo de entrega e condição de pagamento? Obrigado!';
const linkCotacao = (c, f) => { const n = f.whatsapp ? whatsNum(f.whatsapp) : ''; return 'https://wa.me/'+(n||'')+'?text='+encodeURIComponent(textoCotacao(c)); };

// ================= Estado e ações =================
Object.assign(ui, {ct:null, ctId:null, ctP:null, ctMsg:'', ctDe:null});
{ const _go = A.go;
  A.go = function(r, opts={}){
    if(r==='p32204'){ ui.ct = opts.novo ? {itens:[{produtoId:'', desc:'', un:'', qtd:''}], entrega:dPlus(10), forn:[], obs:'', err:''} : null; ui.ctId = opts.id||null; ui.ctP = null; ui.ctMsg = opts.msg||''; }
    if(!(r==='p32201' && opts.daCotacao)) ui.ctDe = null;
    return _go.call(A, r, opts);
  };
}
Object.assign(A, {
  ctIt(i, k, v, re){ const it = ui.ct.itens[i]; it[k] = v; ui.ct.err=''; if(k==='produtoId'){ it.un = v ? prod(v).un : ''; if(v) it.desc=''; } if(re) render(); },
  ctAdd(){ ui.ct.itens.push({produtoId:'', desc:'', un:'', qtd:''}); render(); },
  ctDelIt(i){ ui.ct.itens.splice(i,1); render(); },
  ctSet(k, v){ ui.ct[k] = v; ui.ct.err=''; },
  ctForn(id){ const l = ui.ct.forn, i = l.indexOf(id); if(i>=0) l.splice(i,1); else l.push(id); ui.ct.err=''; render(); },
  ctCriar(){
    const f = ui.ct, itens = [], erro = t => { f.err = t; render(); window.scrollTo(0,0); };
    for(const it of f.itens){
      const q = pnum(it.qtd), d = String(it.desc).trim();
      if(!it.produtoId && !d) return erro('Diga o que quer cotar em cada item.');
      if(!(q>0)) return erro('Quantidade inválida em: '+(it.produtoId?prod(it.produtoId).nome:d));
      itens.push({produtoId:it.produtoId||null, desc:d, un:it.produtoId?prod(it.produtoId).un:(String(it.un).trim()||'un'), qtd:q});
    }
    if(!itens.length) return erro('Coloque pelo menos um item.');
    if(f.forn.length<2) return erro('Escolha pelo menos duas revendas para comparar.');
    const c = {id:proxNum('ct'), data:today(), entrega:f.entrega, itens, status:'Aberta', escolhida:null, ocId:null, obs:'', props:f.forn.map(id=>({fornecedor:id, precos:[], frete:0, prazo:'', pag:{n:1, intervalo:30, forma:'Boleto'}}))};
    S.cotas.push(c); save(); A.pg('32204', {id:c.id, msg:'Cotação criada. Agora mande a lista para cada revenda e anote o que responderem.'});
  },
  ctAbrirP(i){ const c = S.cotas.find(x=>x.id===ui.ctId), p = c.props[i]; ui.ctP = {i, precos:c.itens.map((_,k)=>vin(p.precos[k])), frete:vin(p.frete||''), prazo:p.prazo||'', n:p.pag.n, intervalo:p.pag.intervalo, forma:p.pag.forma, err:''}; render(); },
  ctPSet(k, v){ ui.ctP[k] = v; ui.ctP.err=''; },
  ctPPreco(k, v){ ui.ctP.precos[k] = v; ui.ctP.err=''; },
  ctPFechar(){ ui.ctP = null; render(); },
  ctPSalvar(){
    const f = ui.ctP, c = S.cotas.find(x=>x.id===ui.ctId), p = c.props[f.i], precos = f.precos.map(v=>String(v).trim()===''?null:pnum(v)), fr = String(f.frete).trim()===''?0:pnum(f.frete);
    if(precos.some(v=>v!=null && !(v>0))){ f.err = 'Preço inválido. Deixe em branco o item que a revenda não tem.'; return render(); }
    if(isNaN(fr) || fr<0){ f.err = 'Frete inválido.'; return render(); }
    p.precos = precos; p.frete = fr; p.prazo = f.prazo; p.pag = {n:parseInt(f.n)||1, intervalo:parseInt(f.intervalo)||30, forma:f.forma};
    save(); ui.ctP = null; ui.ctMsg = 'Proposta de '+forn(p.fornecedor).nome+' anotada.'; render();
  },
  ctEscolher(i){
    const c = S.cotas.find(x=>x.id===ui.ctId), p = c.props[i];
    A.pg('32201', {novo:true, daCotacao:true});
    const itens = c.itens.map((it,k)=>({produtoId:it.produtoId||'', desc:it.desc, un:it.un, qtd:vin(it.qtd), preco:vin(p.precos[k])}));
    if(p.frete>0) itens.push({produtoId:'', desc:'Frete', un:'serv', qtd:'1', preco:vin(p.frete)});
    Object.assign(ui.oc, {fornecedor:p.fornecedor, itens, entrega:p.prazo||c.entrega, pag:Object.assign({}, p.pag), motivo:''});
    ui.ctDe = {id:c.id, fornecedor:p.fornecedor}; render();
  },
  ctCancelar(){ const c = S.cotas.find(x=>x.id===ui.ctId); if(!ui.ctConf){ ui.ctConf = true; return render(); } ui.ctConf = false; c.status = 'Cancelada'; save(); A.pg('32204', {msg:ctNum(c)+' cancelada.'}); }
});
// ao salvar a ordem que veio da cotação, amarra as duas e registra a comparação
{ const _sv = A.ocSalvar; A.ocSalvar = function(rascunho){
  const de = ui.ctDe, antes = S.ocs.length;
  // liga antes de a tela da ordem ser desenhada: ocSalvar grava e já troca de página
  const r = _sv.call(A, rascunho);
  if(de && S.ocs.length>antes){
    const o = S.ocs[S.ocs.length-1], c = S.cotas.find(x=>x.id===de.id);
    if(c && o.fornecedor===de.fornecedor){
      const rk = ranking(c), melhor = rk[0], esc_ = rk.find(x=>x.p.fornecedor===de.fornecedor);
      c.status = 'Fechada'; c.escolhida = de.fornecedor; c.ocId = o.id;
      ocLog(o, 'Veio da cotação '+ctNum(c)+' ('+rk.filter(x=>x.ok).length+' propostas completas)'+(melhor.p!==esc_.p?' · a mais barata era '+forn(melhor.p.fornecedor).nome+', '+brl(esc_.total-melhor.total)+' a menos':' · foi a mais barata'));
      save(); render();
    }
  }
  return r; }; }

// ================= Telas =================
function vCotacao(P){
  if(ui.ct) return vCotNova(P);
  if(ui.ctId) return vCotVer(P, S.cotas.find(x=>x.id===ui.ctId));
  const l = S.cotas.slice().reverse();
  let h = pageHead(P, 'Peça preço para várias revendas de uma vez e compare pelo total, já com o frete.', '<button class="btn pri" onclick="A.pg(\'32204\',{novo:true})">+ Nova cotação</button>')+msgOk(ui.ctMsg);
  return h+(l.length?'<div class="lista">'+l.map(c=>{ const r = ranking(c), n = r.filter(x=>x.respondeu).length; return '<button class="linha" onclick="A.pg(\'32204\',{id:'+c.id+'})"><span class="l1"><span class="mut">'+ctNum(c)+' · '+dbr(c.data)+'</span>'+statusBadge(c.status)+'</span><span class="l2"><b>'+esc(ocTitulo(c))+'</b><b>'+(r[0]&&r[0].ok?brl(r[0].total):'')+'</b></span><span class="l3"><span>'+n+' de '+c.props.length+' responderam</span><span>'+(r[0]&&r[0].ok?'melhor: '+esc(forn(r[0].p.fornecedor).nome):'')+'</span></span></button>'; }).join('')+'</div>':'<div class="card empty">Nenhuma cotação ainda.</div>');
}
function vCotNova(P){
  const f = ui.ct;
  let h = cabNovo(P,'Nova cotação')+'<div class="card stack">'+errBox(f.err)+'<h2 style="font-size:17px">O que você precisa?</h2>';
  h += f.itens.map((it,i)=>'<div class="item-oc"><div class="formgrid"><label class="f wide">Material<select class="i" onchange="A.ctIt('+i+',\'produtoId\',this.value,true)"><option value="">Outro (não está no estoque)</option>'+S.produtos.map(p=>'<option value="'+p.id+'" '+(it.produtoId===p.id?'selected':'')+'>'+esc(p.nome)+'</option>').join('')+'</select></label>'+
    (!it.produtoId?'<label class="f">Descrição<input class="i" value="'+esc(it.desc)+'" oninput="A.ctIt('+i+',\'desc\',this.value)" placeholder="Ex.: Cloreto de potássio"></label><label class="f">Unidade<input class="i" value="'+esc(it.un)+'" oninput="A.ctIt('+i+',\'un\',this.value)" placeholder="t, sc, L"></label>':'')+
    '<label class="f">Quantidade'+(it.un&&it.produtoId?' ('+esc(it.un)+')':'')+'<input class="i" inputmode="decimal" value="'+esc(it.qtd)+'" oninput="A.ctIt('+i+',\'qtd\',this.value)"></label></div>'+(f.itens.length>1?'<button class="btn sm danger" style="margin-top:8px" onclick="A.ctDelIt('+i+')">Remover</button>':'')+'</div>').join('');
  h += '<button class="btn" style="align-self:flex-start" onclick="A.ctAdd()">+ Adicionar item</button><label class="f" style="max-width:260px">Preciso até<input type="date" class="i" value="'+esc(f.entrega)+'" onchange="A.ctSet(\'entrega\',this.value)"></label>';
  h += '<div class="f"><span>Para quais revendas?</span><div class="chips">'+S.fornecedores.map(x=>'<button type="button" class="chip'+(f.forn.includes(x.id)?' on':'')+'" aria-pressed="'+f.forn.includes(x.id)+'" onclick="A.ctForn(\''+x.id+'\')">'+esc(x.nome)+'<small>'+(x.whatsapp?'com WhatsApp':'sem WhatsApp no cadastro')+'</small></button>').join('')+'</div><span class="h mut" style="font-weight:400">Falta alguma? Cadastre na <a href="#p32101" onclick="event.preventDefault();A.pg(\'32101\')">pág. 32101</a>.</span></div>';
  return h+acaoFixa('<button class="btn pri" onclick="A.ctCriar()">Criar cotação</button>')+'</div>';
}
function vCotVer(P, c){
  if(!c) return '<div class="card empty">Cotação não encontrada.</div>';
  const rk = ranking(c), aberta = c.status==='Aberta', melhor = rk[0] && rk[0].ok ? rk[0].total : null, f = ui.ctP;
  let h = subCrumb(P, ctNum(c))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+esc(ocTitulo(c))+'</h1><p>'+ctNum(c)+' · precisa até '+dbr(c.entrega)+' · '+statusBadge(c.status)+'</p></div><button class="btn" onclick="A.pg(\'32204\')">Voltar</button></div>'+msgOk(ui.ctMsg);
  h += '<div class="card" style="margin-bottom:14px"><b>Lista pedida</b>'+c.itens.map(it=>'<div class="hist">'+fmt(it.qtd,3)+' '+esc(itUn(it))+' · '+esc(itNome(it))+'</div>').join('')+'</div>';
  if(c.ocId) h += '<div class="note n-ok" style="margin-bottom:14px">Fechada com <b>'+esc(forn(c.escolhida).nome)+'</b>. <button class="linkbtn" onclick="A.pg(\'32201\',{id:'+c.ocId+'})">Ver a ordem de compra</button></div>';
  let pos = 0;
  h += '<div class="lista">'+rk.map(x => {
    const p = x.p, i = c.props.indexOf(p), fo = forn(p.fornecedor); if(x.ok) pos++;
    const cab = x.ok ? '<b>'+brl(x.total)+'</b>' : '<span class="badge b-grey">'+(x.respondeu?'Falta item':'Sem resposta')+'</span>';
    let b = '<div class="linha-w'+(x.ok&&pos===1?' atual':'')+'"><div class="linha"><span class="l2"><b>'+(x.ok?pos+'º · ':'')+esc(fo.nome)+'</b>'+cab+'</span>';
    if(x.respondeu) b += '<span class="l3"><span>'+c.itens.map((it,k)=>p.precos[k]>0?brl(p.precos[k])+'/'+esc(itUn(it)):'sem '+esc(itNome(it))).join(' · ')+' · frete '+(p.frete>0?brl(p.frete):'incluso')+'</span>'+(x.ok&&x.total>melhor?'<span>+ '+brl(x.total-melhor)+'</span>':x.ok?'<span class="ok">Menor total</span>':'')+'</span><span class="l3"><span>Paga '+esc(pagTxt(p.pag))+(p.prazo?' · entrega '+dbr(p.prazo):'')+'</span>'+(x.atrasa?'<span class="badge b-warn">Depois do prazo</span>':'')+'</span>';
    b += '</div>';
    if(aberta && !(f && f.i===i)) b += '<div class="row" style="padding:0 14px 12px;gap:8px"><a class="btn sm" style="min-height:44px" target="_blank" rel="noopener" href="'+esc(linkCotacao(c,fo))+'">Pedir no WhatsApp</a><button class="btn sm" style="min-height:44px" onclick="A.ctAbrirP('+i+')">'+(x.respondeu?'Alterar proposta':'Anotar proposta')+'</button>'+(x.ok?'<button class="btn sm pri" style="min-height:44px" onclick="A.ctEscolher('+i+')">Comprar desta</button>':'')+'</div>';
    if(aberta && f && f.i===i) b += '<div class="baixa">'+errBox(f.err)+'<div class="formgrid">'+c.itens.map((it,k)=>'<label class="f">Preço por '+esc(itUn(it))+' · '+esc(itNome(it))+'<input class="i" inputmode="decimal" value="'+esc(f.precos[k])+'" oninput="A.ctPPreco('+k+',this.value)" placeholder="0,00"></label>').join('')+
      '<label class="f">Frete total (R$)<input class="i" inputmode="decimal" value="'+esc(f.frete)+'" oninput="A.ctPSet(\'frete\',this.value)" placeholder="0 se incluso"></label><label class="f">Entrega em<input type="date" class="i" value="'+esc(f.prazo)+'" onchange="A.ctPSet(\'prazo\',this.value)"></label>'+
      '<label class="f">Parcelas<select class="i" onchange="A.ctPSet(\'n\',this.value)">'+[1,2,3,4].map(n=>'<option value="'+n+'" '+(+f.n===n?'selected':'')+'>'+(n===1?'1 vez':n+' vezes')+'</option>').join('')+'</select></label><label class="f">Vence a cada<select class="i" onchange="A.ctPSet(\'intervalo\',this.value)">'+[7,15,28,30,45,60].map(n=>'<option value="'+n+'" '+(+f.intervalo===n?'selected':'')+'>'+n+' dias</option>').join('')+'</select></label></div><div class="row"><button class="btn pri" onclick="A.ctPSalvar()">Salvar proposta</button><button class="btn" onclick="A.ctPFechar()">Fechar</button></div></div>';
    return b+'</div>';
  }).join('')+'</div>';
  if(aberta) h += '<p class="mut" style="font-size:14px">"Comprar desta" abre a ordem de compra preenchida para você conferir. Acima de '+brl(lim())+' ela vai para aprovação.</p><button class="btn danger" onclick="A.ctCancelar()">'+(ui.ctConf?'Confirmar cancelamento':'Cancelar cotação')+'</button>';
  return h;
}

// ================= Preço-alvo =================
CRUD.cotacoes.fields.splice(6, 0, {k:'alvo', l:'Me avisar quando chegar em (R$)', t:'number', h:'Preço que você quer para vender. O aviso aparece no app quando o indicador chegar lá'});
CRUD.cotacoes.cols.splice(3, 0, 'alvo');
function valorCotacao(c){
  if(c.auto){ const it = MC.agro && (MC.agro.itens||[]).find(x=>x.id===c.auto); return it ? +it.valor : null; }
  return c.valor!=='' && c.valor!=null && !isNaN(c.valor) ? +c.valor : null;
}
const alertasPreco = () => (S.cotacoes||[]).filter(c=>c.alvo>0).map(c=>({c, v:valorCotacao(c)})).filter(x=>x.v!=null && x.v>=x.c.alvo);
MODCOUNT['51'] = () => alertasPreco().length;
