// =====================================================================
// MeuIAgro — INDICADORES (telas de olhar, em fundo escuro)
//   01302 Painel de indicadores (endereço curto: .../#indicadores)
//   21301 Painel de máquinas (troca a tabela simples do maquinas.js)
//   14305 Mapa de calor dos talhões (pragas ou lucro)
//
// O mapa é um desenho: o tamanho de cada quadro segue a área do talhão, mas
// a posição não é a do terreno (o cadastro não tem o contorno). O calor fica
// no centro do talhão, para não sugerir um ponto exato que ninguém mediu.
// Carregado depois do cotacao.js e antes do modo-app.js.
// =====================================================================

PAGES.push({pg:'01302', n:'Painel de indicadores', view:'vIndicadores'}, {pg:'14305', n:'Mapa de calor dos talhões', view:'rMapaCalor'});
page('21301').n = 'Painel de máquinas';
// uma leitura por endereço curto, para mandar por mensagem
{ const _p = parseRoute; parseRoute = function(h){ return /^#?indicadores$/.test(String(h||'')) ? 'p01302' : _p(h); }; }
const ENDERECO_APP = 'https://meuiagro.lucas-hferreira089.workers.dev/';
const linkIndicadores = () => (window.PWA && PWA.ativo ? location.origin+location.pathname : ENDERECO_APP)+'#indicadores';
const dadosLigados = () => typeof podeSync==='function' && podeSync() && !!SY.empresa;

Object.assign(ui, {mqSel:null, mp:{camada:'pragas', faz:'', praga:'', sel:null}, inMsg:''});
{ const _go = A.go; A.go = function(r, opts={}){ if(r==='p01302') ui.inMsg = ''; if(r==='p14305' && opts.camada) ui.mp = {camada:opts.camada, faz:'', praga:'', sel:null}; if(r==='p21301' && opts.maquina) ui.mqSel = opts.maquina; return _go.call(A, r, opts); }; }
Object.assign(A, {
  mqVer(id){ ui.mqSel = id; render(); if(telaEstreita()){ const e = $('mqDet'); if(e) e.scrollIntoView({block:'start', behavior:'auto'}); } },
  mpSet(k, v){ ui.mp[k] = v; if(k!=='sel') ui.mp.sel = null; render(); if(k==='sel' && v && telaEstreita() && !$('mapaT')){ const e = $('mpDet'); if(e) e.scrollIntoView({block:'center'}); } },
  async inCopiar(){ try{ await navigator.clipboard.writeText(linkIndicadores()); ui.inMsg = 'Link copiado.'; }catch(e){ ui.inMsg = 'Não deu para copiar. Segure o dedo no endereço para selecionar.'; } render(); }
});

// ================= Desenhos das máquinas (traço próprio) =================
const roda = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*0.35).toFixed(1)+'"/>';
const DES_MAQ = {
  trator: '<path d="M12 27V9h17l4 13h20v9H33M17 13h9l3 9H17zM47 22V12h3"/>'+roda(20,31,11)+roda(52,35,7),
  colheitadeira: '<path d="M16 28V12h30v6h8v14H38M22 12V7h16v5M46 18v8h8M54 32l8 5v3H50"/>'+roda(24,32,9)+roda(47,35,6),
  pulverizador: '<path d="M18 26V10h14v8h22v10H32M22 14h7v6h-7M54 20h7M61 12v22M8 14v20M8 20h10"/>'+roda(24,33,8)+roda(49,33,8),
  caminhao: '<path d="M4 30V10h36v20M40 16h12l8 9v7h-4M44 20h7l4 5H44zM24 32h16"/>'+roda(16,34,6)+roda(50,34,6),
  utilitario: '<path d="M4 30v-9h22l6-9h14l5 10 9 2v7h-4M34 21l4-6h6l3 6zM24 31h18"/>'+roda(16,33,6)+roda(50,33,6),
  motor: '<path d="M12 34V16h28v18zM20 16v-6h12v6M40 22h10v8H40M12 22H5v8h7M10 38h34"/>',
  outro: '<circle cx="32" cy="23" r="7"/><path d="M32 8v6M32 32v6M17 23h6M41 23h6M21 12l5 5M38 29l5 5M43 12l-5 5M26 29l-5 5"/>'
};
const desMaq = t => '<svg class="dk-maq" viewBox="0 0 66 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(DES_MAQ[t]||DES_MAQ.outro)+'</svg>';
// mostrador de números, como no painel da máquina
const mostrador = v => { const s = fmt(v,1), t = s.includes(',') ? s : s+',0'; return '<span class="dk-odo" role="img" aria-label="'+t+'">'+[...t].map(c => /\d/.test(c) ? '<i>'+c+'</i>' : '<em>'+c+'</em>').join('')+'</span>'; };

// ================= 21301 · Painel de máquinas =================
function desvio(dif){
  if(dif==null) return '<span class="dk-dev" title="Poucos lançamentos"><span class="t"></span><b>—</b></span>';
  const w = Math.min(50, Math.abs(dif)), cls = dif>LIMITE_CONSUMO ? 'alto' : 'ok';
  return '<span class="dk-dev '+cls+'"><span class="t"><i style="'+(dif>=0?'left:50%':'right:50%')+';width:'+w+'%"></i></span><b>'+(dif>0?'+':'')+fmt(dif,0)+'%</b></span>';
}
rMaquinas = function(P){
  const l = S.maquinas.filter(m=>m.ativo!==false), botoes = '<div class="row"><button class="btn" onclick="A.pg(\'21202\',{novo:true})">Fiz uma revisão</button><button class="btn pri" onclick="A.pg(\'21201\',{novo:true})">+ Abastecer</button></div>';
  let h = pageHead(P, 'Cada máquina é comparada com o costume dela mesma. Toque em uma para ver a história.', botoes);
  if(!l.length) return h+'<div class="card empty">Nenhuma máquina cadastrada ainda. <button class="linkbtn" onclick="A.pg(\'21101\')">Cadastrar a primeira</button></div>';
  const cs = l.map(m=>({m, c:consumo(m), r:revisao(m)}));
  const pior = cs.slice().sort((a,b)=>(b.c.dif??-999)-(a.c.dif??-999))[0], sel = cs.find(x=>x.m.id===ui.mqSel) || pior, fora = cs.filter(x=>x.c.dif>LIMITE_CONSUMO);
  h += '<div class="dk"><div class="dk-topo"><b>Oficina e frota</b><span class="'+(fora.length?'dk-alerta':'dk-bom')+'">'+(fora.length?fora.length+(fora.length===1?' máquina gastando':' máquinas gastando')+' acima do costume':'Consumo normal em todas')+'</span></div><div class="dk-2">';
  h += '<div class="dk-lista" role="group" aria-label="Máquinas">'+cs.map(({m,c,r})=>'<button type="button" class="dk-lin'+(sel.m.id===m.id?' on':'')+(c.dif>LIMITE_CONSUMO?' alto':'')+'" aria-pressed="'+(sel.m.id===m.id)+'" onclick="A.mqVer(\''+m.id+'\')">'+desMaq(m.tipo)+'<span class="nm"><b>'+esc(m.nome)+'</b><small>'+(r&&r.vencida?'Revisão vencida':r&&r.perto?'Revisão perto':c.dif>LIMITE_CONSUMO?'Gastando a mais':telaEstreita()?'Tudo certo':esc(tipoMaqNome(m.tipo)))+'</small></span><span class="od">'+mostrador(medAtual(m))+'<small>'+(m.med==='km'?'km rodados':'horas')+'</small></span><span class="cs"><b>'+consTxt(m,c.ult)+'</b><small>último</small></span>'+desvio(c.dif)+'</button>').join('')+'</div>';
  return h+'<div class="dk-det" id="mqDet">'+detMaq(sel)+'</div></div></div>';
};
function detMaq({m,c,r}){
  const alto = c.dif>LIMITE_CONSUMO, t = c.trechos.slice(-8);
  let h = '<div class="dk-cab"><div><h2>'+esc(m.nome)+'</h2><small>'+(m.med==='km'?'Diesel por 100 km':'Diesel por hora')+'</small></div>'+desMaq(m.tipo)+'</div>';
  h += '<p class="dk-num '+(alto?'alto':'')+'">'+(c.dif==null?'—':(c.dif>0?'+':'')+fmt(c.dif,0)+'%')+'<small>'+(c.dif==null?'Faltam lançamentos para comparar':c.dif>0?'acima do costume dela':'em relação ao costume dela')+'</small></p>';
  let gr = '';
  if(t.length>=2){
    const f = m.med==='km'?100:1, vs = t.map(x=>x.porUn*f), un = m.med==='km'?' L':' L/h', hist = c.hist!=null?c.hist*f:null, mx = Math.max(...vs, hist||0)*1.08;
    gr = '<div class="dk-graf" role="img" aria-label="Consumo nos últimos abastecimentos: '+vs.map(v=>fmt(v,1)).join(', ')+un+'">'+(hist!=null?'<span class="md" style="bottom:calc(22px + (100% - 44px)*'+(hist/mx).toFixed(3)+')"><em>costume '+fmt(hist,1)+'</em></span>':'')+
      vs.map((v,i)=>'<span class="cl"><b>'+fmt(v,1)+'</b><i class="'+(i===vs.length-1?(alto?'alto':'ult'):'')+'" style="height:calc((100% - 44px)*'+(v/mx).toFixed(3)+')"></i><small>'+dbr(t[i].a.data).slice(0,5)+'</small></span>').join('')+'</div>';
  }
  h += dobra('Ver o consumo no gráfico', gr);
  if(alto && !telaEstreita()){
    const u = t[t.length-1], ex = (u.porUn-c.hist)*u.and, pr = u.a.valor>0 ? u.a.valor/u.a.litros : (precoCusto(u.a.produtoId)||{}).preco;
    h += '<p class="dk-rec">Foram <b>'+fmt(ex,0)+' litros a mais</b> no último tanque'+(pr?', cerca de <b>'+brl0(ex*pr)+'</b>':'')+'. Vale olhar bicos, filtro de ar, pneus e vazamento.</p>';
  }
  h += motivoMaqHtml(m,c,r);
  if(r){
    const p = Math.max(0, Math.min(100, (1 - r.falta/m.revCada)*100));
    h += '<div class="dk-rev"><div><span>Próxima revisão</span><b>'+(r.vencida?'Vencida há '+fmt(-r.falta,0)+' '+m.med:'Faltam '+fmt(r.falta,0)+' '+m.med)+'</b></div><span class="tr"><i class="'+(r.vencida?'red':r.perto?'alto':'')+'" style="width:'+p+'%"></i></span><small>'+(r.vencida?'Pare a máquina para revisar.':r.dias!=null?(r.dias===0?'No ritmo atual, já deve estar na hora.':'No ritmo atual, em cerca de '+r.dias+(r.dias===1?' dia.':' dias.')):'Lance mais abastecimentos para estimar o dia.')+'</small></div>';
  }
  return h;
}

// ================= 14305 · Mapa de calor =================
const DIAS_CALOR = 90;
// última análise de cada praga no talhão; aplicação concluída "apaga" o calor
function calorTalhao(id, pid){
  const u = {};
  S.analises.filter(a=>(a.talhoes||[]).includes(id) && a.indice!=null && (!pid||a.pragaId===pid) && diasAte(a.data)>=-DIAS_CALOR && praga(a.pragaId)).forEach(a=>{ const k = a.pragaId; if(!u[k] || a.data>u[k].data || (a.data===u[k].data && a.id>u[k].id)) u[k] = a; });
  const l = Object.values(u).map(a=>({a, p:praga(a.pragaId), rel:a.indice/(praga(a.pragaId).nc||1), tratada:a.status==='Aplicação concluída'})).sort((x,y)=>(x.tratada-y.tratada)||y.rel-x.rel), v = l[0];
  return {l, nv: !v?'nada' : v.tratada?'tratado' : v.rel>=1?'alto' : v.rel>=0.6?'medio' : 'baixo', rel: v?v.rel:0};
}
const NV_CALOR = {alto:'Passou do limite', medio:'Chegando no limite', baixo:'Baixo', tratado:'Já tratado', nada:'Sem análise recente'};
const NV_LUCRO = {vermelho:'Prejuízo', amarelo:'Margem apertada', verde:'Lucro', colhendo:'Colhendo', andamento:'Ainda não colhido', falta:'Falta preço'};
// divide os talhões em fileiras parecidas; largura e altura seguem a área
function fileiras(ts){
  const n = Math.max(1, Math.round(Math.sqrt(ts.length))), meta = ts.reduce((s,t)=>s+t.area,0)/n, out = [[]]; let ac = 0;
  ts.forEach(t => { if(ac>=meta*0.85 && out.length<n){ out.push([]); ac = 0; } out[out.length-1].push(t); ac += t.area; });
  return out;
}
function rMapaCalor(P){
  const f = ui.mp, pr = f.camada==='pragas', sf = safraAtual(), ts = S.talhoes.filter(t=>t.safra===sf && !t.viveiro), luc = {};
  if(!pr) resultados().l.forEach(r=>luc[r.t.id]=r);
  const inf = {}; ts.forEach(t=>inf[t.id] = pr ? calorTalhao(t.id, f.praga) : {nv:luc[t.id].st, r:luc[t.id]});
  const NV = pr?NV_CALOR:NV_LUCRO, peso = pr?{alto:4,medio:3,baixo:1,tratado:1,nada:0}:{vermelho:4,amarelo:3,verde:2,colhendo:1,falta:1,andamento:0}, tot = {}; ts.forEach(t=>tot[inf[t.id].nv]=(tot[inf[t.id].nv]||0)+1);
  const usadas = [...new Set(S.analises.map(a=>a.pragaId))].filter(id=>praga(id));
  const seg = (k,n) => '<button type="button" class="'+(f.camada===k?'on':'')+'" aria-pressed="'+(f.camada===k)+'" onclick="A.mpSet(\'camada\',\''+k+'\')">'+n+'</button>';
  const sel = (k,t,o) => '<label><span class="sr">'+t+'</span><select onchange="A.mpSet(\''+k+'\',this.value)">'+o.map(x=>'<option value="'+x[0]+'" '+(f[k]===x[0]?'selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select></label>';
  let fs = S.propriedades.map(p=>({p, ts:ts.filter(t=>t.prop===p.id)})).filter(x=>x.ts.length && (!f.faz || x.p.id===f.faz));
  fs.forEach(x=>x.q = x.ts.reduce((s,t)=>s+peso[inf[t.id].nv]**2,0)); fs.sort((a,b)=>b.q-a.q);
  let h = pageHead(P, pr?'Onde a praga está apertando, pela última análise de cada talhão nos últimos '+DIAS_CALOR+' dias.':'Onde a safra deu lucro e onde deu prejuízo.', pr?'<button class="btn pri" onclick="A.novaAnalise()">+ Análise de pragas</button>':'<button class="btn" onclick="A.pg(\'71301\')">Ver em tabela</button>');
  h += '<div class="dk"><div class="dk-filtro"><div class="dk-seg" role="group" aria-label="O que mostrar">'+seg('pragas','Pragas')+seg('lucro','Lucro')+'</div>'+sel('faz','Fazenda',[['','Todas as fazendas']].concat(S.propriedades.filter(p=>ts.some(t=>t.prop===p.id)).map(p=>[p.id,p.nome])))+(pr?sel('praga','Praga',[['','Todas as pragas']].concat(usadas.map(id=>[id,praga(id).nome]))):'')+'</div>';
  h += '<div class="mp-leg">'+Object.keys(NV).filter(k=>tot[k]).map(k=>'<span><i class="n-'+k+'"></i>'+NV[k]+' <b>'+tot[k]+'</b></span>').join('')+'</div>';
  if(!fs.length) return h+'<p class="dk-rec">Nenhum talhão cadastrado nesta safra.</p></div>';
  const terreno = mapaCalorTerreno(fs, inf, f, pr, NV);
  if(terreno){ h += terreno; fs = fs.map(x=>Object.assign({}, x, {ts:x.ts.filter(t=>!temDesenho(t))})).filter(x=>x.ts.length); if(!fs.length) return h+'</div>'; }
  const caixas = '<div class="mp-faz'+(fs.length===1?' uma':'')+'">'+fs.map(x=>'<section><h2>'+esc(x.p.nome)+' <small>'+fmt(x.ts.reduce((s,t)=>s+t.area,0),0)+' ha</small></h2><div class="mp-campo">'+fileiras(x.ts).map(fl=>'<div class="mp-fl" style="flex-grow:'+fl.reduce((s,t)=>s+t.area,0)+'">'+fl.map(t=>{ const i = inf[t.id], v = pr ? (i.l[0]?i.l[0].p.nome:'') : (i.r.fim&&i.r.lucroHa!=null?brl0(i.r.lucroHa)+'/ha':'');
    return '<button type="button" class="mp-t n-'+i.nv+(f.sel===t.id?' on':'')+'" style="flex-grow:'+t.area+(pr&&i.nv==='alto'?';--f:'+Math.min(1,0.65+i.rel/10).toFixed(2):'')+'" aria-pressed="'+(f.sel===t.id)+'" aria-label="'+esc(t.nome+', '+NV[i.nv]+(v?', '+v:''))+'" onclick="A.mpSet(\'sel\',\''+t.id+'\')"><b>T'+esc(t.codigo||t.nome)+'</b></button>'; }).join('')+'</div>').join('')+'</div>'+(f.sel&&x.ts.some(t=>t.id===f.sel)?detMapa(tal(f.sel), inf[f.sel], pr, NV):'')+'</section>').join('')+'</div>';
  h += terreno ? dobra('Talhões sem desenho no mapa ('+fs.reduce((s,x)=>s+x.ts.length,0)+')', caixas) : caixas;
  return h+'<p class="mp-nota">'+(terreno?'Caixas':'Sem o desenho do talhão, a caixa é ilustrativa')+': o tamanho segue a área, mas a posição não é a do terreno. O calor marca o talhão, não o ponto exato.</p>'+(terreno?'':'<div class="row" style="margin-top:12px"><button type="button" class="btn" onclick="A.pg(\'11109\')">Desenhar talhões no mapa</button></div>')+'</div>';
}
function detMapa(t, i, pr, NV){
  let h = '<div class="mp-det" id="mpDet"><div class="cab"><b>'+esc(t.nome)+'</b><button type="button" aria-label="Fechar" onclick="A.mpSet(\'sel\',null)">Fechar</button></div><small>'+esc(cult(t.cultura).nome)+' · '+fmt(t.area,1)+' ha · '+NV[i.nv]+'</small>';
  if(pr){
    h += i.l.length ? i.l.map(x=>'<button type="button" class="ln" onclick="A.pg(\'14201\',{view:\'analise\',id:'+x.a.id+'})"><span><b>'+esc(x.p.nome)+'</b><br>'+fmt(x.a.indice,2)+' '+esc(x.p.unidade)+' · limite '+fmt(x.p.nc,2)+'<br>'+dbr(x.a.data)+' · '+esc(x.a.status)+'</span><span aria-hidden="true">›</span></button>').join('') : '<p>Nenhuma análise nos últimos '+DIAS_CALOR+' dias.</p>';
  } else h += '<button type="button" class="ln" onclick="A.pg(\'71301\',{id:\''+t.id+'\'})"><span><b>'+(i.r.fim?(i.r.lucroHa!=null?brl(i.r.lucroHa)+' por hectare':'Sem preço para calcular'):'Gastou '+brl(i.r.custoHa)+' por hectare até agora')+'</b><br>Ver a conta completa</span><span aria-hidden="true">›</span></button>'+blocoMotivo(i.r, resultados().l);
  return h+'</div>';
}

// ================= 01302 · Painel de indicadores =================
function vIndicadores(P){
  const ms = S.maquinas.filter(m=>m.ativo!==false).map(m=>({m, c:consumo(m)})), fora = ms.filter(x=>x.c.dif>LIMITE_CONSUMO), rv = ms.filter(x=>{ const r = revisao(x.m); return r && (r.vencida||r.perto); }).length;
  const ts = S.talhoes.filter(t=>t.safra===safraAtual() && !t.viveiro), q = ts.filter(t=>calorTalhao(t.id).nv==='alto'), {l} = resultados(), ok = l.filter(r=>['verde','amarelo','vermelho'].includes(r.st)), pz = ok.filter(r=>r.st==='vermelho');
  const cx = (pg,o,cls,t,n,s) => '<button type="button" class="in-cx '+cls+'" onclick="'+esc('A.pg(\''+pg+'\','+JSON.stringify(o)+')')+'"><span>'+t+'</span><b>'+n+'</b><small>'+s+'</small></button>';
  let h = pageHead(P, 'Tudo que é para olhar, em um lugar só.')+(ui.inMsg?msgOk(ui.inMsg):'');
  h += '<div class="dk"><div class="in-g">'+cx('21301',{},fora.length?'alto':'','Máquinas',fora.length?fora.length+' fora do costume':ms.length?'Tudo normal':'Sem máquinas',rv?rv+(rv===1?' revisão para fazer':' revisões para fazer'):'nenhuma revisão perto')+
    cx('14305',{camada:'pragas'},q.length?'red':'','Mapa de calor das pragas',q.length?q.length+(q.length===1?' talhão no limite':' talhões no limite'):'Nenhum no limite','pela última análise')+
    (ui.perfil==='gestor' ? cx('14305',{camada:'lucro'},pz.length?'red':'','Mapa do lucro',pz.length?pz.length+(pz.length===1?' talhão no prejuízo':' talhões no prejuízo'):ok.length?'Nenhum prejuízo':'Nada colhido ainda','de '+ok.length+' já colhidos')+
      cx('71301',{},'','Resultado da safra',brl0(ok.reduce((s,r)=>s+r.lucro,0)),'talhões já colhidos')+cx('41301',{},'','Saldo hoje',brl0(saldoHoje()),'ver fluxo de caixa')+cx('41302',{},'','Para onde foi o dinheiro','Por categoria','despesas e receitas') : '')+
    (() => { const M = mercadoIns(), rs = ADUBOS.map(a=>leitura(M,a,moedas()[0])), c = rs.filter(r=>r.nv==='caro'), b = rs.filter(r=>r.nv==='bom'); return cx('32302',{},c.length?'alto':'','Termômetro dos insumos',c.length?c.map(r=>r.a.nome).join(' e ')+(c.length>1?' caros':/ureia/i.test(c[0].a.nome)?' cara':' caro'):b.length?b[0].a.nome+' em conta':'Adubo no normal','em sacas de soja, '+mesTxt(rs[0].m)); })()+
    cx('13301',{},'','Produtividade',S.colheitas.length?'Por talhão':'Sem colheita','quanto deu por hectare')+(() => { const c = cliCartao(); return cx('11306',{},c[0],'Clima da região',c[1],c[2]); })()+cx('11301',{},'','Chuva na fazenda','Relatório','por ponto e período')+'</div></div>';
  if(ui.perfil!=='gestor') h += '<p class="mut" style="font-size:14px">Os indicadores de dinheiro aparecem no perfil Gestor.</p>';
  const u = linkIndicadores();
  h += '<div class="card stack" style="margin-top:14px"><h2 style="font-size:18px">Abrir no computador</h2><p style="margin:0">Mande este endereço para você mesmo ou digite no navegador:</p><div class="in-url">'+esc(u)+'</div><div class="row"><button class="btn pri" onclick="A.inCopiar()">Copiar link</button><a class="btn" target="_blank" rel="noopener" href="'+esc('https://wa.me/?text='+encodeURIComponent('Indicadores do MeuIAgro: '+u))+'">Mandar no WhatsApp</a></div>'+
    (dadosLigados()?'<p class="mut" style="margin:0">Entre com a mesma conta para ver os mesmos números.</p>':'<div class="note n-warn">Por enquanto cada aparelho guarda os próprios dados. No computador vão aparecer os números lançados nele, não os deste aparelho, até a conta com sincronização ser ligada.</div>')+'</div>';
  return h;
}
// atalho no menu, no celular e no computador
{ const _side = renderSide; renderSide = function(){ _side(); const r = document.querySelector('#side .ia-item'); if(r) r.insertAdjacentHTML('afterend','<a href="#indicadores" class="item ia-item ind-item'+(ui.route==='p01302'?' on':'')+'" onclick="event.preventDefault();A.pg(\'01302\')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></svg><span>Indicadores</span></a>'); }; }

// ================= Mesmo visual em tudo que é indicador =================
// Relatórios (3º dígito = 3), painéis de compras e financeiro e respostas do
// assistente ganham a classe .tema-ind (estilos no index.html).
const somaPor = (l, k, v) => { const o = {}; l.forEach(x => { const c = k(x); if(c!=null) o[c] = (o[c]||0) + v(x); }); return Object.entries(o).sort((a,b)=>b[1]-a[1]); };
const nesta = d => baseNa(d);
// Resumo com gráfico para os relatórios que eram só tabela. Vale para tudo, sem os filtros da tabela.
const RESUMOS = {
  '12301': () => { const c = somaPor(S.os, o=>o.status, ()=>1), n = st => (c.find(x=>x[0]===st)||[0,0])[1];
    return {k:[['Ordens de serviço', S.os.length, 'no total'], ['Para aprovar', n('Aguardando aprovação'), 'esperando o agrônomo', n('Aguardando aprovação')?'alto':''], ['Área atendida', fmt(S.os.filter(o=>o.status==='Concluída').reduce((s,o)=>s+o.area,0),0)+' ha', 'serviço concluído']], t:'Por situação', g:c.map(x=>[x[0], x[1], x[1], x[0]==='Aguardando aprovação'?'alto':''])}; },
  '14301': () => { const l = S.analises.filter(a=>praga(a.pragaId) && a.indice!=null), al = l.filter(a=>a.indice>=praga(a.pragaId).nc);
    return {k:[['Análises', l.length, 'registradas'], ['Passaram do limite', al.length, l.length?fmt(al.length/l.length*100,0)+'% das análises':'', al.length?'red':''], ['Esperando recomendação', S.analises.filter(a=>a.status==='Aguardando recomendação').length, 'sem ordem de serviço']], t:'Quanto cada praga passou do limite, na pior análise (100% = limite)', g:Object.entries(l.reduce((o,a)=>{ const p = praga(a.pragaId); o[p.nome] = Math.max(o[p.nome]||0, a.indice/(p.nc||1)*100); return o; }, {})).sort((a,b)=>b[1]-a[1]).map(x=>[x[0], x[1], fmt(x[1],0)+'%', x[1]>=100?'red':x[1]>=60?'alto':''])}; },
  '14302': () => { const g = somaPor(S.pragas.flatMap(p=>p.culturas.map(c=>({c}))), x=>cult(x.c).nome, ()=>1); return {k:[['Pragas cadastradas', S.pragas.length, ''], ['Já encontradas', new Set(S.analises.map(a=>a.pragaId)).size, 'em análises']], t:'Pragas por cultura', g:g.map(x=>[x[0],x[1],x[1]])}; },
  '31301': () => { let sem = 0; const val = S.produtos.map(p=>{ const c = precoCusto(p.id); if(!c && p.saldo>0) sem++; return [p.nome, c?p.saldo*c.preco:0]; }).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
    return {k:[['Dinheiro parado no estoque', brl0(val.reduce((s,x)=>s+x[1],0)), sem?sem+' item(ns) sem preço ficaram de fora':'pelo preço de custo'], ['Materiais com saldo', S.produtos.filter(p=>p.saldo>0).length, 'de '+S.produtos.length], ['Sem saldo livre', S.produtos.filter(p=>disp(p)<=0).length, 'zerado ou reservado', 'alto']], t:'Onde está o valor', g:val.slice(0,6).map(x=>[x[0],x[1],brl0(x[1])])}; },
  '31302': () => { const l = S.movs.filter(m=>diasAte(m.data)>=-30), g = somaPor(l, m=>m.tipo, ()=>1); return {k:[['Movimentações em 30 dias', l.length, ''], ['Materiais mexidos', new Set(l.map(m=>m.produtoId)).size, '']], t:'Por tipo, em 30 dias', g:g.slice(0,6).map(x=>[x[0],x[1],x[1]])}; },
  '32301': () => { const l = S.ocs.filter(o=>!['Cancelada','Recusada','Rascunho'].includes(o.status)), tot = l.reduce((s,o)=>s+ocTotal(o),0), im = l.filter(o=>o.tipo==='imediata').reduce((s,o)=>s+ocTotal(o),0);
    return {k:[['Total em ordens', brl0(tot), l.length+' ordens'], ['Compra de urgência', tot?fmt(im/tot*100,0)+'%':'—', brl0(im), tot&&im/tot>0.2?'alto':''], ['Esperando nota', l.filter(o=>o.status==='Aguardando nota').length, 'ordens']], t:'Por fornecedor', g:somaPor(l,o=>forn(o.fornecedor).nome,ocTotal).slice(0,6).map(x=>[x[0],x[1],brl0(x[1])])}; },
  '11304': () => { const l = S.transportes; return {k:[['Viagens', l.length, ''], ['Muda transportada', fmt(l.reduce((s,t)=>s+t.qtd,0),1)+' t', '']], t:'Por caminhão', g:somaPor(l,t=>t.placa,t=>t.qtd).slice(0,6).map(x=>[x[0],x[1],fmt(x[1],1)+' t'])}; }
};
function resumoInd(pg){
  const r = RESUMOS[pg] && RESUMOS[pg](); if(!r) return '';
  const mx = Math.max(...r.g.map(x=>x[1]), 1);
  return '<section class="ind-res" aria-label="Visão geral"><div class="ind-k">'+r.k.map(x=>'<div class="'+(x[3]||'')+'"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b><small>'+esc(x[2])+'</small></div>').join('')+'</div>'+
    (r.g.length?'<div class="ind-g"><h2>'+esc(r.t)+'</h2>'+r.g.map(x=>'<div class="ind-b '+(x[3]||'')+'"><span>'+esc(x[0])+'</span><i><u style="width:'+Math.max(1.5,x[1]/mx*100).toFixed(1)+'%"></u></i><b>'+esc(x[2])+'</b></div>').join('')+'</div>':'')+'</section>';
}
function aplicarTema(){
  const pg = curPg(), M = $('main'), rel = !!(pg && page(pg) && page(pg).tipo==='3' && pg!=='01301');
  M.classList.toggle('tema-ind', rel); document.body.classList.toggle('fundo-ind', rel);
  if(rel){ const c = M.querySelector(':scope > .head'); if(c && RESUMOS[pg] && !M.querySelector('.ind-res')) c.insertAdjacentHTML('afterend', resumoInd(pg)); }
  if(/^m(32|41)$/.test(ui.route)) M.querySelectorAll('.painel').forEach(e=>e.classList.add('tema-ind','bloco-ind'));
  M.querySelectorAll('.ia-dash').forEach(e=>e.classList.add('tema-ind'));
}
{ const _r = render; render = function(){ _r(); aplicarTema(); }; }
