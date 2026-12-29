// =====================================================================
// MeuIAGRO — ASSISTENTE ("Ok, MeuIAgro")
// Tela de conversa (rota #assistente, atalho pág. 00001) e botão flutuante
// em todas as telas. O usuário pede por voz ou texto ("me traga as
// movimentações financeiras de ontem") e recebe um painel pronto, que pode
// salvar, ouvir ou mandar no WhatsApp.
//
// Os NÚMEROS sempre saem do sistema (funções rel* abaixo), nunca da IA:
// a IA (capacidade `sample`) só entende o pedido (qual relatório e qual
// período) e responde perguntas livres com um resumo dos dados.
// Sem IA (arquivo aberto fora do app do Claude) o pedido é entendido por
// palavras-chave. Voz: capacidade `dictation`; leitura em voz alta: `tts`.
// =====================================================================

// ================= Período =================
const semAcento = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const mesIni = (iso, n=0) => { const d = new Date(iso+'T12:00:00'); const x = new Date(d.getFullYear(), d.getMonth()+n, 1); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-01'; };
const mesFim = (iso, n=0) => isoPlus(mesIni(iso, n+1), -1);
function periodoDe(chave, padrao){
  const h = today(), k = chave || padrao;
  const P = {
    hoje:[h,h,'hoje'], ontem:[isoPlus(h,-1),isoPlus(h,-1),'ontem ('+dbr(isoPlus(h,-1))+')'],
    '7d':[isoPlus(h,-6),h,'últimos 7 dias'], '30d':[isoPlus(h,-29),h,'últimos 30 dias'],
    mes:[mesIni(h),mesFim(h),MESES[+h.slice(5,7)-1]+'/'+h.slice(0,4)], mes_passado:[mesIni(h,-1),mesFim(h,-1),'mês passado'],
    proximos7:[h,isoPlus(h,7),'próximos 7 dias'], proximos30:[h,isoPlus(h,30),'próximos 30 dias'],
    safra:[(S.safras.find(s=>s.ativa)||{inicio:isoPlus(h,-180)}).inicio, h, 'safra '+((S.safras.find(s=>s.ativa)||{}).codigo||'')],
    ano:[h.slice(0,4)+'-01-01', h, 'este ano']
  }[k] || [isoPlus(h,-6), h, 'últimos 7 dias'];
  return {de:P[0], ate:P[1], rotulo:P[2], chave:k};
}
function periodoDoTexto(t){
  t = semAcento(t);
  if(/\bontem\b|ultimo dia|dia anterior/.test(t)) return 'ontem';
  if(/\bhoje\b|\bdo dia\b/.test(t)) return 'hoje';
  if(/mes passado|mes anterior/.test(t)) return 'mes_passado';
  if(/proxim[oa]s? (7 dias|semana)|esta semana|essa semana|da semana/.test(t)) return 'proximos7';
  if(/proxim[oa]s? (30 dias|mes)/.test(t)) return 'proximos30';
  if(/7 dias|semana/.test(t)) return '7d';
  if(/30 dias/.test(t)) return '30d';
  if(/\bmes\b|mensal/.test(t)) return 'mes';
  if(/safra/.test(t)) return 'safra';
  if(/\bano\b/.test(t)) return 'ano';
  return null;
}

// ================= Relatórios do assistente =================
// Cada um devolve um painel: {titulo, periodo, resumo, kpis[{l,v,s,cls}], grafico{titulo,itens[{l,v,txt,cor}]}, tabela{cols,linhas,mais}, links[{pg,l}]}
const RELS = {
  financeiro:{n:'Movimentações financeiras', d:'pagamentos e recebimentos já feitos (entradas e saídas de dinheiro)', p:'ontem'},
  pagar:{n:'Contas a pagar', d:'parcelas e prestações a pagar e vencidas', p:'proximos7'},
  receber:{n:'Contas a receber', d:'parcelas a receber de clientes', p:'proximos30'},
  vendas:{n:'Vendas', d:'vendas de produção (contas a receber de venda)', p:'mes'},
  fluxo:{n:'Fluxo de caixa', d:'saldo de hoje e o previsto nas próximas semanas', p:'proximos30'},
  chuva:{n:'Chuva (precipitação)', d:'chuva medida nos pluviômetros e estações', p:'7d'},
  clima:{n:'Clima da estação', d:'temperatura, umidade, vento e alertas da estação meteorológica', p:'7d'},
  plantio:{n:'Plantio', d:'andamento do plantio da safra por talhão', p:'safra'},
  estoque:{n:'Estoque', d:'saldo dos materiais e itens acabando', p:'hoje'},
  compras:{n:'Compras', d:'ordens de compra, aprovações e notas', p:'30d'},
  analises:{n:'Análises', d:'pragas, solo e foliar pendentes ou fora do padrão', p:'30d'},
  geral:{n:'Resumo da fazenda', d:'um resumo geral do dia: dinheiro, lavoura, estoque e clima', p:'hoje'}
};
const linkPg = (pg, l) => ({pg, l});
function relFinanceiro(per){
  const ts = S.titulos.filter(t => t.baixa && t.baixa.data>=per.de && t.baixa.data<=per.ate).sort((a,b)=>a.baixa.data<b.baixa.data?1:-1);
  const ent = ts.filter(t=>t.tipo==='receber').reduce((s,t)=>s+t.baixa.valor,0), sai = ts.filter(t=>t.tipo==='pagar').reduce((s,t)=>s+t.baixa.valor,0);
  const porCat = {}; ts.forEach(t => { const k = (t.tipo==='pagar'?'− ':'+ ')+catg(t.categoria).nome; porCat[k] = (porCat[k]||0) + t.baixa.valor; });
  let resumo;
  if(!ts.length){ const ult = S.titulos.filter(t=>t.baixa).sort((a,b)=>a.baixa.data<b.baixa.data?1:-1)[0]; resumo = 'Nenhum pagamento ou recebimento registrado em '+per.rotulo+'.'+(ult?' A última movimentação foi em '+dbr(ult.baixa.data)+': '+(ult.tipo==='pagar'?'pagamento':'recebimento')+' de '+brl(ult.baixa.valor)+' ('+ult.desc+').':''); }
  else resumo = ts.length+' movimentação(ões) em '+per.rotulo+': entraram '+brl(ent)+' e saíram '+brl(sai)+', resultado de '+brl(ent-sai)+'. O saldo em caixa e bancos hoje é '+brl(saldoHoje())+'.';
  return {titulo:'Movimentações financeiras', periodo:per.rotulo, resumo,
    kpis:[{l:'Entradas', v:brl(ent), cls:'pos'}, {l:'Saídas', v:brl(sai), cls:'neg'}, {l:'Resultado', v:brl(ent-sai), cls:ent-sai<0?'neg':'pos'}, {l:'Saldo hoje', v:brl(saldoHoje()), s:'caixa + bancos'}],
    grafico: ts.length ? {titulo:'Por categoria', itens:Object.keys(porCat).map(k=>({l:k.slice(2), v:porCat[k], txt:brl(porCat[k]), cor:k[0]==='−'?'#D27A2C':'#3E8E50'}))} : null,
    tabela: ts.length ? {cols:['Data','Tipo','Descrição','Conta','Valor'], linhas:ts.map(t=>[dbr(t.baixa.data), t.tipo==='pagar'?'Pagamento':'Recebimento', t.desc+' · '+t.parceiro, contaF(t.baixa.conta).nome, (t.tipo==='pagar'?'− ':'+ ')+brl(t.baixa.valor)])} : null,
    links:[linkPg('41201','Contas a pagar'), linkPg('41202','Contas a receber'), linkPg('41301','Fluxo de caixa')]};
}
function relContas(tipo, per){
  const pg = tipo==='pagar', ab = S.titulos.filter(t => t.tipo===tipo && !t.baixa);
  const venc = ab.filter(t => t.venc < today()), noPer = ab.filter(t => t.venc>=per.de && t.venc<=per.ate);
  const lista = venc.concat(noPer.filter(t=>!venc.includes(t))).sort((a,b)=>a.venc<b.venc?-1:1);
  const porSem = {}; noPer.forEach(t => { const k = t.venc; porSem[k] = (porSem[k]||0)+t.valor; });
  return {titulo: pg ? 'Contas a pagar' : 'Contas a receber', periodo:per.rotulo,
    resumo: (venc.length ? venc.length+' parcela(s) vencida(s) somando '+brl(somaVal(venc))+'. ' : 'Nenhuma parcela vencida. ')+noPer.length+' parcela(s) '+(pg?'a pagar':'a receber')+' em '+per.rotulo+', total de '+brl(somaVal(noPer))+'.'+(lista[0] && lista[0].venc>=today()?' A próxima é '+lista[0].desc+' ('+lista[0].parceiro+'), '+brl(lista[0].valor)+' em '+dbr(lista[0].venc)+'.':''),
    kpis:[{l:'Vencidas', v:brl(somaVal(venc)), s:venc.length+' parcela(s)', cls:venc.length?'neg':''}, {l:'No período', v:brl(somaVal(noPer)), s:noPer.length+' parcela(s)'}, {l:'Total em aberto', v:brl(somaVal(ab)), s:ab.length+' parcela(s)'}],
    grafico: noPer.length ? {titulo:'Por vencimento', itens:Object.keys(porSem).sort().map(k=>({l:dCurta(k), v:porSem[k], txt:brl(porSem[k]), cor:pg?'#D27A2C':'#3E8E50'}))} : null,
    tabela: lista.length ? {cols:['Vencimento','Descrição',pg?'Para':'De','Parcela','Valor'], linhas:lista.map(t=>[dbr(t.venc)+(t.venc<today()?' · vencida':''), t.desc, t.parceiro, t.parcela, brl(t.valor)])} : null,
    links:[linkPg(pg?'41201':'41202', pg?'Abrir contas a pagar':'Abrir contas a receber')]};
}
function relVendas(per){
  const vs = S.titulos.filter(t => t.tipo==='receber' && t.categoria==='CA7' && t.venc>=per.de && t.venc<=per.ate).sort((a,b)=>a.venc<b.venc?-1:1);
  const tot = somaVal(vs), rec = vs.filter(t=>t.baixa).reduce((s,t)=>s+t.baixa.valor,0);
  const porCli = {}; vs.forEach(t => porCli[t.parceiro] = (porCli[t.parceiro]||0) + t.valor);
  const top = Object.keys(porCli).sort((a,b)=>porCli[b]-porCli[a])[0];
  return {titulo:'Vendas', periodo:per.rotulo,
    resumo: vs.length ? 'Vendas de '+brl(tot)+' em '+per.rotulo+' ('+vs.length+' parcela(s)). Já recebido: '+brl(rec)+'; falta receber '+brl(tot-rec)+'. Maior comprador: '+top+' ('+brl(porCli[top])+').' : 'Nenhuma venda com vencimento em '+per.rotulo+'.',
    kpis:[{l:'Vendido', v:brl(tot)}, {l:'Recebido', v:brl(rec), cls:'pos'}, {l:'A receber', v:brl(tot-rec)}],
    grafico: vs.length ? {titulo:'Por cliente', itens:Object.keys(porCli).map(k=>({l:k, v:porCli[k], txt:brl(porCli[k]), cor:'#3E8E50'}))} : null,
    tabela: vs.length ? {cols:['Vencimento','Cliente','Descrição','Situação','Valor'], linhas:vs.map(t=>[dbr(t.venc), t.parceiro, t.desc, t.baixa?'Recebido':'A receber', brl(t.valor)])} : null,
    nota:'O módulo Comercial (vendas e contratos) ainda não existe: as vendas vêm das contas a receber da categoria "Venda de produção".',
    links:[linkPg('41202','Contas a receber'), linkPg('41302','Receitas por categoria')]};
}
function relFluxo(){
  const fx = fluxo('semana'), fim = fx.rows[4] || fx.rows[fx.rows.length-1], neg = fx.rows.find(r=>r.saldo<0);
  return {titulo:'Fluxo de caixa', periodo:'próximas 8 semanas',
    resumo:'Saldo hoje de '+brl(fx.sh)+'. Previsto em '+dbr(fim.fim)+': '+brl(fim.saldo)+'.'+(fx.atrasP?' Há '+brl(fx.atrasP)+' em contas a pagar atrasadas.':'')+(neg?' Atenção: o saldo fica negativo em '+neg.l+'.':''),
    kpis:[{l:'Saldo hoje', v:brl(fx.sh)}, {l:'Previsto em 30 dias', v:brl(fim.saldo), cls:fim.saldo<0?'neg':''}, {l:'Em atraso', v:brl(fx.atrasP), cls:fx.atrasP?'neg':''}],
    grafico:{titulo:'Saldo previsto por semana', itens:fx.rows.map(r=>({l:r.l, v:Math.max(0,r.saldo), txt:brl(r.saldo), cor:r.saldo<0?'#B3261E':'#2F6FA3'}))},
    tabela:{cols:['Semana','Entra','Sai','Saldo'], linhas:fx.rows.map(r=>[r.l, brl(r.ent), brl(r.sai), brl(r.saldo)])},
    links:[linkPg('41301','Abrir fluxo de caixa')]};
}
function relChuva(per){
  if(!RAIN.ready) return {titulo:'Chuva', periodo:per.rotulo, resumo:'Os dados de chuva ainda estão carregando. Tente de novo em alguns segundos.'};
  const ps = RAIN.postos, ch = RAIN.chuvas.filter(c => c.data>=per.de && c.data<=per.ate);
  const linhas = ps.map(p => { const cs = ch.filter(c=>c.posto===p.id), tot = cs.reduce((s,c)=>s+(+c.mm||0),0); return {p, tot, dias:cs.filter(c=>c.mm>0).length, n:cs.length}; }).filter(x=>x.n);
  const med = linhas.length ? linhas.reduce((s,x)=>s+x.tot,0)/linhas.length : 0;
  const maior = ch.reduce((m,c)=> +c.mm > (m?+m.mm:-1) ? c : m, null);
  return {titulo:'Chuva', periodo:per.rotulo,
    resumo: linhas.length ? 'Choveu em média '+mmFmt(med)+' em '+per.rotulo+' ('+linhas.length+' ponto(s) com leitura).'+(maior && maior.mm>0?' A maior chuva foi '+mmFmt(maior.mm)+' em '+dbr(maior.data)+' ('+(posto(maior.posto)||{nome:maior.posto}).nome+').':' Nenhum ponto registrou chuva.') : 'Nenhuma leitura de chuva em '+per.rotulo+'.',
    kpis:[{l:'Média dos pontos', v:mmFmt(med)}, {l:'Maior chuva no dia', v:maior?mmFmt(maior.mm):'—', s:maior?dbr(maior.data):''}, {l:'Pontos com leitura', v:String(linhas.length)}],
    grafico: linhas.length ? {titulo:'Acumulado por ponto', itens:linhas.map(x=>({l:x.p.nome, v:x.tot, txt:mmFmt(x.tot), cor:'#2F6FA3'}))} : null,
    tabela: linhas.length ? {cols:['Ponto','Fazenda','Acumulado','Dias com chuva'], linhas:linhas.map(x=>[x.p.nome, fazNome(x.p.prop), mmFmt(x.tot), String(x.dias)])} : null,
    links:[linkPg('11301','Relatório de precipitação'), linkPg('11203','Lançar leitura'), linkPg('11306','Comparar com o normal da região')]};
}
function relClima(per){
  const est = RAIN.ready && RAIN.postos.find(p=>p.tipo==='estacao');
  if(!est) return {titulo:'Clima da estação', periodo:per.rotulo, resumo:'Nenhuma estação meteorológica cadastrada. Os pluviômetros aparecem no relatório de chuva.', links:[linkPg('11106','Cadastrar estação')]};
  const ls = RAIN.chuvas.filter(c=>c.posto===est.id && c.data>=per.de && c.data<=per.ate).sort((a,b)=>a.data<b.data?-1:1);
  const v = k => ls.map(c=>(c.met||{})[k]).filter(x=>x!=null && !isNaN(x)).map(Number);
  const tx = v('tmax'), tn = v('tmin'), ur = v('urmed'), chuva = ls.reduce((s,c)=>s+(+c.mm||0),0), et0 = v('et0').reduce((a,b)=>a+b,0);
  const alertas = []; if(tn.some(x=>x<=3)) alertas.push('risco de geada'); if(tx.some(x=>x>=35)) alertas.push('calor de 35 °C ou mais'); if(v('molh').some(x=>x>=10)) alertas.push('folha molhada por 10 h ou mais (favorece fungo)'); if(v('rajada').some(x=>x>=50)) alertas.push('rajadas fortes');
  return {titulo:'Clima · '+est.nome, periodo:per.rotulo,
    resumo: ls.length ? 'Temperatura entre '+(tn.length?fmt(Math.min(...tn),1):'—')+' e '+(tx.length?fmt(Math.max(...tx),1):'—')+' °C, umidade média de '+(ur.length?fmt(ur.reduce((a,b)=>a+b,0)/ur.length,0)+'%':'—')+', chuva de '+mmFmt(chuva)+(et0?' e evapotranspiração de '+fmt(et0,1)+' mm (balanço '+fmt(chuva-et0,1)+' mm)':'')+'.'+(alertas.length?' Alertas: '+alertas.join(', ')+'.':' Sem alertas.') : 'Nenhuma leitura da estação em '+per.rotulo+'.',
    kpis:[{l:'Máxima / mínima', v:(tx.length?fmt(Math.max(...tx),1):'—')+' / '+(tn.length?fmt(Math.min(...tn),1):'—')+' °C'}, {l:'Chuva', v:mmFmt(chuva)}, {l:'Balanço de água', v:et0?fmt(chuva-et0,1)+' mm':'—', cls:et0&&chuva-et0<0?'neg':''}],
    grafico: ls.length ? {titulo:'Temperatura máxima por dia', itens:ls.map(c=>({l:dCurta(c.data), v:(c.met||{}).tmax||0, txt:(c.met||{}).tmax!=null?fmt(c.met.tmax,1)+' °C':'—', cor:(c.met||{}).tmax>=35?'#B3261E':'#C98A1B'}))} : null,
    links:[linkPg('11305','Relatório meteorológico'), linkPg('11306','Histórico do clima da região')]};
}
function relPlantio(){
  const ts = talhoesSafra(), tot = ts.reduce((s,t)=>s+t.area,0), pl = ts.reduce((s,t)=>s+plantadoEm(t.id,t.safra),0);
  const ult = S.plantios.slice().sort((a,b)=>a.data<b.data?1:-1)[0];
  return {titulo:'Plantio da safra', periodo:'safra '+((byId('safras',safraAtual())||{}).codigo||''),
    resumo:'Plantados '+fmt(pl,2)+' de '+fmt(tot,2)+' ha ('+fmt(tot?pl/tot*100:0,0)+'%). '+ts.filter(t=>restante(t)<=0.001).length+' talhão(ões) completo(s).'+(ult?' Último apontamento: '+fmt(ult.area,2)+' ha no '+tal(ult.talhao).nome+' em '+dbr(ult.data)+'.':''),
    kpis:[{l:'Plantado', v:fmt(pl,2)+' ha', s:fmt(tot?pl/tot*100:0,0)+'% da safra'}, {l:'Falta plantar', v:fmt(tot-pl,2)+' ha'}, {l:'Talhões', v:String(ts.length)}],
    grafico:{titulo:'% plantado por talhão', itens:ts.map(t=>{ const x = plantadoEm(t.id,t.safra)/t.area*100; return {l:t.nome+' · '+cult(t.cultura).nome, v:x, txt:fmt(x,0)+'%', cor:'#3E8E50'}; }), max:100},
    links:[linkPg('11201','Apontar plantio'), linkPg('11302','Relatório de plantio')]};
}
function relEstoque(){
  const its = S.produtos.map(p => ({p, d:disp(p)})), sem = its.filter(x=>x.d<=0), baixo = its.filter(x=>x.d>0 && x.d<10);
  return {titulo:'Estoque', periodo:'hoje',
    resumo: (sem.length ? sem.length+' item(ns) sem saldo: '+sem.map(x=>x.p.nome).join(', ')+'. ' : 'Nenhum item zerado. ')+(baixo.length ? baixo.length+' item(ns) com saldo baixo: '+baixo.map(x=>x.p.nome+' ('+fmt(x.d,2)+' '+x.p.un+')').join(', ')+'.' : ''),
    kpis:[{l:'Itens cadastrados', v:String(its.length)}, {l:'Sem saldo', v:String(sem.length), cls:sem.length?'neg':''}, {l:'Saldo baixo', v:String(baixo.length)}],
    tabela:{cols:['Material','Disponível','Situação'], linhas:its.sort((a,b)=>a.d-b.d).map(x=>[x.p.nome, fmt(x.d,3)+' '+x.p.un, x.d<=0?'Sem saldo':x.d<10?'Baixo':'OK'])},
    links:[linkPg('31202','Consulta de estoque'), linkPg('32201','Nova ordem de compra')]};
}
function relCompras(per){
  const os = S.ocs.filter(o => o.data>=per.de && o.data<=per.ate && o.status!=='Cancelada');
  const apr = S.ocs.filter(o=>o.status==='Aguardando aprovação'), conf = S.ocs.filter(o=>o.conf==='pendente'), semN = S.ocs.filter(o=>o.tipo==='imediata' && o.status==='Aguardando nota');
  return {titulo:'Compras', periodo:per.rotulo,
    resumo: os.length+' ordem(ns) de compra em '+per.rotulo+', total de '+brl(os.reduce((s,o)=>s+ocTotal(o),0))+'. '+(apr.length+conf.length ? (apr.length+conf.length)+' aguardando o gestor. ' : 'Nada aguardando aprovação. ')+(semN.length?semN.length+' compra(s) imediata(s) sem nota.':''),
    kpis:[{l:'Ordens no período', v:String(os.length), s:brl(os.reduce((s,o)=>s+ocTotal(o),0))}, {l:'Para aprovar', v:String(apr.length+conf.length), cls:apr.length+conf.length?'neg':''}, {l:'Imediatas sem nota', v:String(semN.length)}],
    tabela: os.length ? {cols:['Ordem','Data','Fornecedor','Itens','Total','Situação'], linhas:os.slice().reverse().map(o=>[ocNum(o), dbr(o.data), forn(o.fornecedor).nome, ocTitulo(o), brl(ocTotal(o)), stOC(o)])} : null,
    links:[linkPg('32201','Ordens de compra'), linkPg('32202','Aprovações')]};
}
function relAnalises(per){
  const ag = S.analises.filter(a=>a.status==='Aguardando recomendação');
  const nivel_ = S.analises.filter(a => a.data>=per.de && a.data<=per.ate && praga(a.pragaId) && a.indice >= praga(a.pragaId).nc);
  const cal = talhoesSafra().map(t => { const a = resultadosTalhao(t.id,'0-20')[0]; return a ? {t, r:recomendacao(a)} : null; }).filter(x=>x && x.r.nc);
  const fol = S.amFoliar.filter(a => a.status==='Com resultado' && diagFoliar(a).some(x=>x.st && x.st!=='Adequado'));
  const noLab = S.amSolo.filter(a=>a.status==='Coletada').length + S.amFoliar.filter(a=>a.status==='Coletada').length;
  return {titulo:'Análises', periodo:per.rotulo,
    resumo: nivel_.length+' análise(s) de praga atingiram o nível de controle em '+per.rotulo+'; '+ag.length+' aguardando recomendação. '+(cal.length ? cal.length+' talhão(ões) precisam de calcário ('+fmt(cal.reduce((s,x)=>s+x.r.ncTotal,0),1)+' t). ' : '')+(fol.length ? fol.length+' análise(s) foliar(es) com nutriente fora da faixa. ' : '')+(noLab?noLab+' amostra(s) no laboratório.':''),
    kpis:[{l:'Pragas no nível de controle', v:String(nivel_.length), cls:nivel_.length?'neg':''}, {l:'Calcário recomendado', v:fmt(cal.reduce((s,x)=>s+x.r.ncTotal,0),1)+' t'}, {l:'Amostras no laboratório', v:String(noLab)}],
    tabela: cal.length ? {cols:['Talhão','Calagem','Total'], linhas:cal.map(x=>[x.t.nome, fmt(x.r.nc,2)+' t/ha', fmt(x.r.ncTotal,1)+' t'])} : null,
    links:[linkPg('14201','Análise de pragas'), linkPg('14303','Fertilidade do solo'), linkPg('14304','Análises foliares')]};
}
function relGeral(){
  const fx = fluxo('semana'), ab = abertos(), p7 = ab.filter(t=>t.tipo==='pagar' && diasAte(t.venc)<=7), venc = ab.filter(t=>t.tipo==='pagar' && diasAte(t.venc)<0);
  const ts = talhoesSafra(), tot = ts.reduce((s,t)=>s+t.area,0), pl = ts.reduce((s,t)=>s+plantadoEm(t.id,t.safra),0);
  const ch7 = RAIN.ready ? relChuva(periodoDe('7d')) : null, sem = S.produtos.filter(p=>disp(p)<=0).length;
  const pend = S.ocs.filter(o=>o.status==='Aguardando aprovação' || o.conf==='pendente').length + pend_();
  return {titulo:'Resumo da fazenda', periodo:dbr(today()),
    resumo:'Saldo em caixa de '+brl(fx.sh)+'; '+brl(somaVal(p7))+' a pagar nos próximos 7 dias'+(venc.length?' ('+venc.length+' parcela(s) vencida(s))':'')+'. Plantio em '+fmt(tot?pl/tot*100:0,0)+'% da safra. '+(ch7?ch7.resumo.split('.')[0]+'. ':'')+(sem?sem+' item(ns) do estoque zerado(s). ':'')+(pend?pend+' pendência(s) de aprovação.':''),
    kpis:[{l:'Saldo hoje', v:brl(fx.sh)}, {l:'A pagar · 7 dias', v:brl(somaVal(p7)), cls:venc.length?'neg':''}, {l:'Plantio', v:fmt(tot?pl/tot*100:0,0)+'%'}, {l:'Aprovações pendentes', v:String(pend)}],
    links:[linkPg('41201','Contas a pagar'), linkPg('11201','Plantio'), linkPg('32202','Aprovações')]};
}
const pend_ = () => S.os.filter(o=>o.status==='Aguardando aprovação').length;
function montarRel(chave, perChave, de, ate){
  const def = RELS[chave]; if(!def) return null;
  let per = periodoDe(perChave, def.p);
  if(perChave==='personalizado' && de && ate) per = {de, ate, rotulo:dbr(de)+' a '+dbr(ate), chave:'personalizado'};
  const f = {financeiro:relFinanceiro, pagar:p=>relContas('pagar',p), receber:p=>relContas('receber',p), vendas:relVendas, fluxo:relFluxo, chuva:relChuva, clima:relClima, plantio:relPlantio, estoque:relEstoque, compras:relCompras, analises:relAnalises, geral:relGeral}[chave];
  const d = f(per); d.chave = chave; d.per = {chave:per.chave, de:per.de, ate:per.ate};
  return d;
}

// ================= Entender o pedido =================
function entenderLocal(txt){
  const t = semAcento(txt);
  const regras = [
    ['vendas', /vend|faturament/], ['clima', /clima|temperatura|umidade|vento|\bestacao|geada/], ['chuva', /chuv|precipit|pluvi|choveu/],
    ['fluxo', /fluxo|saldo previsto|vai sobrar|caixa (da|nas) proxim/], ['financeiro', /moviment|extrato|financeir|entrou|saiu|gastei|pagamentos? feit|recebimentos? feit/],
    ['receber', /receber|recebiveis/], ['pagar', /pagar|prestac|parcela|boleto|vencid|conta[s]? a/], ['estoque', /estoque|acabando|saldo de|insumo/],
    ['plantio', /plant/], ['compras', /compra|ordem|nota fiscal|aprova/], ['analises', /analis|praga|solo|foliar|calcario|calagem/],
    ['geral', /resumo|como (esta|anda|vai)|hoje na fazenda|bom dia|visao geral|panorama/]
  ];
  const r = regras.find(([,re]) => re.test(t));
  return r ? {relatorio:r[0], periodo:periodoDoTexto(txt)} : null;
}
async function entenderIA(txt){
  const lista = Object.keys(RELS).map(k => '- '+k+': '+RELS[k].d+' (período padrão: '+RELS[k].p+')').join('\n');
  const prompt = 'Você é o assistente de um sistema de gestão rural. Hoje é '+today()+'. O produtor pediu (pode ter vindo por voz, com erros de transcrição):\n"'+txt+'"\n\n'+
    'Escolha UM relatório da lista, se o pedido for um deles:\n'+lista+'\n\n'+
    'Períodos possíveis: hoje, ontem, 7d, 30d, mes, mes_passado, proximos7, proximos30, safra, ano, personalizado (com de/ate em AAAA-MM-DD). Use null para o padrão do relatório. "Último dia" = ontem.\n'+
    'Se não for nenhum relatório (pergunta aberta, conselho, comparação), use "livre".\n'+
    'Responda só com JSON: {"relatorio": "<chave>|livre", "periodo": "<período>|null", "de": null, "ate": null}';
  const r = await IA.sample.json(prompt, {modelTier:'quick', cache:false});
  if(!r || typeof r !== 'object') throw {code:'invalid_json'};
  return {relatorio: RELS[r.relatorio] ? r.relatorio : 'livre', periodo: r.periodo || null, de: r.de || null, ate: r.ate || null};
}
function instantaneo(){
  // Resumo compacto e real dos dados, para perguntas livres
  const g = relGeral(), c = relContas('pagar', periodoDe('proximos30')), r = relContas('receber', periodoDe('proximos30')), pl = relPlantio(), es = relEstoque(), ch = relChuva(periodoDe('30d')), an = relAnalises(periodoDe('30d')), cl = relClima(periodoDe('7d')), v = relVendas(periodoDe('mes'));
  return [g, c, r, v, pl, es, ch, cl, an].map(d => '## '+d.titulo+' ('+d.periodo+')\n'+d.resumo+(d.tabela?'\n'+d.tabela.cols.join(' | ')+'\n'+d.tabela.linhas.slice(0,10).map(l=>l.join(' | ')).join('\n'):'')).join('\n\n').slice(0, 14000);
}

// ================= Estado e capacidades =================
const IA = {sample:null, dict:null, tts:null, ok:false, sr:null, rec:null, srErro:''};
S.relSalvos = S.relSalvos || [];
Object.assign(ui, {chat:[], ias:{texto:'', ocupado:false, ouvindo:false, parcial:'', ctl:null}});
(async () => {
  try{ if(window.claude && claude.use){
    const [s, d, t] = await Promise.all([claude.use('sample'), claude.use('dictation').catch(()=>null), claude.use('tts').catch(()=>null)]);
    IA.sample = s; IA.dict = d; IA.tts = t;
    if(d){
      d.onPartial(({text}) => { ui.ias.parcial = text; const e = $('iaIn'); if(e) e.value = (ui.ias.texto + ' ' + text).trim(); });
      d.onFinal(({text}) => { ui.ias.texto = (ui.ias.texto + text).replace(/^\s+/, ''); ui.ias.parcial = ''; const e = $('iaIn'); if(e) e.value = ui.ias.texto; });
      d.onState(({state, reason}) => {
        const antes = ui.ias.ouvindo; ui.ias.ouvindo = state!=='idle';
        if(antes && !ui.ias.ouvindo && ['stopped','viewer_stopped'].includes(reason) && ui.ias.texto.trim()) A.iaEnviar();
        else if(ui.route==='assistente') render();
        if(reason==='not_granted' || reason==='unavailable'){ IA.dict = null; if(ui.route==='assistente') render(); }
      });
    }
  } }catch(e){}
  // Fora do claude.ai (app instalado): reconhecimento de voz do próprio navegador
  // (espera o pwa.js carregar para saber se é o app instalado)
  const ligarVoz = () => { if(!IA.dict && window.PWA && PWA.ativo) IA.sr = window.SpeechRecognition || window.webkitSpeechRecognition || null; IA.ok = true; if(ui.route==='assistente') render(); };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ligarVoz); else ligarVoz();
})();
function micNavegador(){
  if(IA.rec){ try{ IA.rec.stop(); }catch(e){} return; }
  const r = new IA.sr(), base = (($('iaIn')||{}).value || '').trim();
  r.lang = 'pt-BR'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  r.onresult = e => {
    let fin = '', parc = '';
    for(let i = 0; i < e.results.length; i++){ const t = e.results[i][0].transcript; if(e.results[i].isFinal) fin += t; else parc += t; }
    ui.ias.texto = (base + ' ' + fin).trim();
    const el = $('iaIn'); if(el) el.value = (ui.ias.texto + ' ' + parc).trim();
  };
  r.onerror = e => {
    if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){ IA.sr = null; IA.srErro = 'O celular não liberou o microfone para o app. Use o microfone do teclado para ditar o pedido.'; }
    else if(e.error==='no-speech') IA.srErro = 'Não ouvi nada. Toque no microfone e fale de novo.';
  };
  r.onend = () => { IA.rec = null; ui.ias.ouvindo = false; if(ui.ias.texto.trim()) A.iaEnviar(); else render(); };
  try{ r.start(); IA.rec = r; ui.ias.ouvindo = true; IA.srErro = ''; render(); }
  catch(e){ IA.sr = null; IA.srErro = 'O reconhecimento de voz não está disponível aqui. Use o microfone do teclado.'; render(); }
}

// ================= Ações =================
Object.assign(A, {
  iaAbrir(texto){ A.go('assistente'); if(texto){ ui.ias.texto = texto; A.iaEnviar(); } else setTimeout(() => { const e = $('iaIn'); if(e) e.focus(); }, 50); },
  iaTexto(v){ ui.ias.texto = v; },
  iaMic(){
    if(!IA.dict){ if(IA.sr) micNavegador(); return; }
    if(ui.ias.ouvindo){ IA.dict.stop().catch(()=>{}); return; }
    ui.ias.texto = ($('iaIn')||{}).value || '';
    IA.dict.start({language:'pt-BR'}).catch(e => { if(e && (e.code==='not_granted' || e.code==='unavailable')) IA.dict = null; ui.ias.ouvindo = false; render(); });
  },
  async iaEnviar(){
    const raw = String(ui.ias.texto||'').trim(); if(!raw || ui.ias.ocupado) return;
    const txt = raw.replace(/^(ok|ola|oi|e ai|hey)[,!\s]*(meu ?ia ?gro|meu ?i ?agro|meu ?iago)[,!.\s]*/i, '').trim() || raw;
    ui.chat.push({de:'eu', txt:raw}); ui.ias.texto = ''; ui.ias.ocupado = true;
    const msg = {de:'ia', estado:'pensando', txt:''}; ui.chat.push(msg); render(); rolarFim();
    try{
      let pedido = null, viaIA = false;
      if(IA.sample){ try{ pedido = await entenderIA(txt); viaIA = true; }catch(e){ if(e && (e.code==='not_granted' || e.code==='sampling_disabled')) IA.sample = null; pedido = null; } }
      if(!pedido || (pedido.relatorio==='livre' && !IA.sample)) pedido = entenderLocal(txt) || (pedido && pedido.relatorio==='livre' ? pedido : null);
      if(pedido && pedido.relatorio && pedido.relatorio!=='livre'){
        msg.dash = montarRel(pedido.relatorio, pedido.periodo, pedido.de, pedido.ate); msg.estado = 'ok'; msg.pedido = pedido; msg.viaIA = viaIA;
      } else if(IA.sample){
        msg.estado = 'escrevendo'; render();
        ui.ias.ctl = new AbortController();
        const prompt = 'Você é o MeuIAgro, assistente de gestão de uma fazenda (sistema de gestão rural no Brasil). Responda em português simples, para um produtor no campo, em no máximo 6 frases curtas ou uma lista curta. Use SOMENTE os dados abaixo; se faltar informação, diga o que falta e em qual tela lançar. Não invente números. Hoje é '+dbr(today())+'.\n\nDADOS DA FAZENDA:\n'+instantaneo()+'\n\nPERGUNTA DO PRODUTOR:\n'+txt;
        const r = await IA.sample(prompt, {cache:false, signal:ui.ias.ctl.signal, onText:({text}) => { msg.txt = text; const e = $('iaLivre'+(ui.chat.length-1)); if(e) e.textContent = text; }});
        msg.txt = r.text; msg.estado = 'livre';
      } else {
        msg.estado = 'ajuda';
      }
    }catch(e){
      msg.estado = e && e.code==='cancelled' ? 'livre' : 'erro'; msg.txt = (e && e.text) || msg.txt || '';
      msg.erro = e && e.code==='rate_limited' ? 'Muitos pedidos seguidos. Espere um pouco e tente de novo.' : 'Não consegui responder agora. Tente de novo.';
    }
    const destino = ui.ias.whatsUrl ? {nome:'você', num:ui.ias.whatsUrl} : destinoDoPedido(txt);
    ui.ias.whatsUrl = '';
    if(destino && (msg.dash || msg.txt)){ msg.enviarPara = destino; if(typeof waAutoEnviar==='function' && waAutoEnviar(destino, msg)){} else if(window.PWA && PWA.ativo) setTimeout(() => { location.href = linkWhats(destino.num, msg); }, 700); }
    ui.ias.ocupado = false; ui.ias.ctl = null; render(); rolarFim();
  },
  iaParar(){ if(ui.ias.ctl) ui.ias.ctl.abort(); },
  iaSalvar(i){
    const m = ui.chat[i]; if(!m || !m.dash) return;
    S.relSalvos.unshift({id:Date.now(), titulo:m.dash.titulo, pergunta:(ui.chat[i-1]||{}).txt||'', chave:m.dash.chave, per:m.dash.per, salvoEm:today()});
    S.relSalvos = S.relSalvos.slice(0, 30); save(); m.salvo = true; render();
  },
  iaAbrirSalvo(id){
    const r = S.relSalvos.find(x=>x.id===id); if(!r) return;
    ui.chat.push({de:'eu', txt:r.pergunta || r.titulo}); ui.chat.push({de:'ia', estado:'ok', dash:montarRel(r.chave, r.per.chave, r.per.de, r.per.ate), salvo:true});
    render(); rolarFim();
  },
  iaApagarSalvo(id){ S.relSalvos = S.relSalvos.filter(x=>x.id!==id); save(); render(); },
  iaLimpar(){ ui.chat = []; render(); },
  async iaOuvir(i){
    const m = ui.chat[i]; if(!m) return;
    const txt = m.dash ? m.dash.titulo+', '+m.dash.periodo+'. '+m.dash.resumo : m.txt;
    if(!IA.tts){ if(window.speechSynthesis){ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.slice(0, 1900)); u.lang = 'pt-BR'; u.rate = 1; speechSynthesis.speak(u); } return; }
    try{ await IA.tts.speak(txt.replace(/R\$\s?/g,'').slice(0, 1900), {language:'pt-BR'}); }catch(e){ if(e && e.code==='not_granted') { IA.tts = null; render(); } }
  },
  async iaCopiar(i){ try{ await navigator.clipboard.writeText(textoWhats(ui.chat[i])); ui.chat[i].copiado = true; render(); }catch(e){} },
  async iaCompartilhar(i){ try{ await navigator.share({title:'MeuIAgro', text:textoWhats(ui.chat[i])}); }catch(e){} }
});
function rolarFim(){ setTimeout(() => { const e = document.querySelector('.ia-fim'); if(e) e.scrollIntoView({behavior:'smooth', block:'end'}); }, 30); }
function textoWhats(m){
  if(!m) return '';
  if(!m.dash) return '*MeuIAgro*\n'+(m.txt||'');
  const d = m.dash;
  let t = '*MeuIAgro · '+d.titulo+'*\n_'+d.periodo+'_\n\n'+d.resumo+'\n';
  if(d.kpis) t += '\n'+d.kpis.map(k=>'• '+k.l+': *'+k.v+'*'+(k.s?' ('+k.s+')':'')).join('\n')+'\n';
  if(d.tabela) t += '\n'+d.tabela.linhas.slice(0,8).map(l=>'- '+l.join(' · ')).join('\n')+(d.tabela.linhas.length>8?'\n… e mais '+(d.tabela.linhas.length-8):'')+'\n';
  return t + '\nGerado em '+dbr(today());
}

// ================= Tela =================
const SUGESTOES = ['Movimentações financeiras de ontem', 'O que tenho a pagar esta semana?', 'Relatório de vendas do mês', 'Chuva dos últimos 7 dias', 'Como está o plantio?', 'Resumo da fazenda hoje', 'Tem algum item acabando no estoque?', 'Clima da estação nos últimos 7 dias'];
const ICO_WHATS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.4-1.6-1-2-2l1-1-1-2z"/></svg>';
const linkWhats = (num, m) => 'https://wa.me/'+(num||'')+'?text='+encodeURIComponent(textoWhats(m));
function botoesWhats(m){
  const meu = (typeof eu==='function' ? eu() : null), meuNum = meu && whatsNum(meu.whatsapp), outros = typeof comWhats==='function' ? comWhats().filter(c => !meu || c.id!==meu.id) : [];
  let h = meuNum ? '<a class="btn sm whats" href="'+linkWhats(meuNum, m)+'" target="_blank" rel="noopener">'+ICO_WHATS+'Enviar no meu WhatsApp</a>'
                 : '<a class="btn sm whats" href="'+linkWhats('', m)+'" target="_blank" rel="noopener">'+ICO_WHATS+'Enviar no WhatsApp</a>';
  h += '<details class="whats-para"><summary class="btn sm">Enviar para…</summary><div class="wp-lista">'+
    outros.map(c => '<a href="'+linkWhats(whatsNum(c.whatsapp), m)+'" target="_blank" rel="noopener"><b>'+esc(c.nome)+'</b><span>'+esc((FUNCOES.find(f=>f[0]===c.funcao)||['',''])[1])+' · '+esc(whatsFmt(c.whatsapp))+'</span></a>').join('')+
    (meuNum ? '' : '<a href="#p61101" onclick="event.preventDefault();A.pg(\'61101\',{})"><b>Cadastrar o meu WhatsApp</b><span>Pág. 61101 · marque "Este sou eu"</span></a>')+
    (outros.length ? '' : '<a href="#p61101" onclick="event.preventDefault();A.pg(\'61101\',{})"><b>Cadastrar WhatsApp dos técnicos</b><span>Pág. 61101</span></a>')+
    '<a href="'+linkWhats('', m)+'" target="_blank" rel="noopener"><b>Escolher contato no WhatsApp</b><span>abre a lista do seu WhatsApp</span></a></div></details>';
  if(m.enviarPara) h = '<a class="btn sm whats destaque" href="'+linkWhats(m.enviarPara.num, m)+'" target="_blank" rel="noopener">'+ICO_WHATS+'Abrir WhatsApp de '+esc(m.enviarPara.nome)+'</a>' + h;
  return h;
}
// "me manda no WhatsApp", "manda pro Carlos": para quem enviar
function destinoDoPedido(txt){
  const t = semAcento(txt);
  if(!/whats|zap|\bmand[ae]|\benvi[ae]/.test(t)) return null;
  const meu = (typeof eu==='function' ? eu() : null);
  const nomeado = (typeof comWhats==='function' ? comWhats() : []).find(c => { const p = semAcento(c.nome).split(/\s+/)[0]; return p.length > 2 && new RegExp('\\b'+p+'\\b').test(t); });
  if(nomeado) return {nome:nomeado.nome.split(' ')[0], num:whatsNum(nomeado.whatsapp)};
  if(meu && whatsNum(meu.whatsapp) && /\b(me|mim|meu|pra mim|para mim)\b|whats|zap/.test(t)) return {nome:'você', num:whatsNum(meu.whatsapp)};
  return {nome:'um contato', num:''};
}
function dashHTML(d, i, m){
  let h = '<div class="dash"><div class="dash-h"><div><span class="mut" style="font-size:13px">'+esc(d.periodo||'')+'</span><h3>'+esc(d.titulo)+'</h3></div></div>';
  h += '<p class="dash-res">'+esc(d.resumo)+'</p>';
  if(d.kpis && d.kpis.length) h += '<div class="dash-kpis">'+d.kpis.map(k=>'<div><span>'+esc(k.l)+'</span><b class="'+esc(k.cls||'')+'">'+esc(k.v)+'</b>'+(k.s?'<small>'+esc(k.s)+'</small>':'')+'</div>').join('')+'</div>';
  if(d.grafico && d.grafico.itens.length){ const mx = d.grafico.max || Math.max(1, ...d.grafico.itens.map(x=>x.v)); h += '<div class="dash-g"><span class="glt">'+esc(d.grafico.titulo)+'</span>'+d.grafico.itens.slice(0,12).map(x=>'<div class="dg-l"><span>'+esc(x.l)+'</span><span class="dg-bar"><i style="width:'+Math.max(2, Math.round(x.v/mx*100))+'%;background:'+esc(x.cor||'#3E8E50')+'"></i></span><b>'+esc(x.txt)+'</b></div>').join('')+'</div>'; }
  if(d.tabela && d.tabela.linhas.length) h += '<div class="tbox"><table class="dash-t"><thead><tr>'+d.tabela.cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+d.tabela.linhas.slice(0,10).map(l=>'<tr>'+l.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(d.tabela.linhas.length>10?'<p class="mut" style="font-size:13px;margin:4px 0 0">Mostrando 10 de '+d.tabela.linhas.length+'. Veja tudo na tela completa.</p>':'');
  if(d.nota) h += '<p class="mut" style="font-size:13px;margin:0">'+esc(d.nota)+'</p>';
  h += '<div class="dash-a">'+
    botoesWhats(m)+
    (navigator.share?'<button class="btn sm" onclick="A.iaCompartilhar('+i+')">Compartilhar</button>':'<button class="btn sm" onclick="A.iaCopiar('+i+')">'+(m.copiado?'Copiado':'Copiar texto')+'</button>')+
    (IA.tts||window.speechSynthesis?'<button class="btn sm" onclick="A.iaOuvir('+i+')">Ouvir</button>':'')+
    '<button class="btn sm" '+(m.salvo?'disabled':'')+' onclick="A.iaSalvar('+i+')">'+(m.salvo?'Salvo':'Salvar relatório')+'</button>'+
    (d.links||[]).map(l=>'<button class="btn sm" onclick="A.pg(\''+l.pg+'\')">'+esc(l.l)+' · '+l.pg+'</button>').join('')+'</div></div>';
  return h;
}
function vAssistente(){
  const st = ui.ias, ouvir = !!(IA.dict || IA.sr);
  let h = '<div class="ia-wrap"><div class="ia-top"><div class="ia-logo" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-3-6-8-6 0 3 3 6 8 6z"/></svg></div><div><span class="pgcode">Pág. 00001</span><h1>Ok, MeuIAgro</h1><p class="mut" style="margin:2px 0 0">Peça do seu jeito, falando ou escrevendo. Eu monto o relatório com os seus lançamentos.</p></div>'+(ui.chat.length?'<button class="btn sm" style="margin-left:auto" onclick="A.iaLimpar()">Nova conversa</button>':'')+'</div>';
  if(IA.ok && !IA.sample) h += '<p class="mut" style="font-size:13px;margin:0">Entendo pedidos de relatório (vendas, chuva, contas a pagar, plantio…). Perguntas livres com inteligência artificial só pelo app do Claude.</p>';
  if(IA.srErro) h += '<div class="note n-warn" style="font-size:14px">'+esc(IA.srErro)+'</div>';
  if(!ui.chat.length){
    h += '<div class="ia-sug"><span class="glt">Experimente pedir</span><div class="chips">'+SUGESTOES.map(s=>'<button type="button" class="chip" onclick="A.iaAbrir(\''+esc(s)+'\')">'+esc(s)+'</button>').join('')+'</div></div>';
    if(S.relSalvos.length) h += '<div class="card stack"><h2 style="font-size:17px">Meus relatórios salvos</h2>'+S.relSalvos.map(r=>'<div class="venc-l" style="align-items:center"><button class="linkbtn" style="text-align:left;text-decoration:none;color:var(--tx)" onclick="A.iaAbrirSalvo('+r.id+')"><b>'+esc(r.titulo)+'</b><br><span class="mut">'+esc(r.pergunta)+' · salvo em '+dbr(r.salvoEm)+'</span></button><button class="btn sm danger" aria-label="Apagar relatório salvo" onclick="A.iaApagarSalvo('+r.id+')">Apagar</button></div>').join('')+'<p class="mut" style="font-size:13px;margin:0">Ao abrir, o relatório é montado de novo com os dados de agora.</p></div>';
  }
  h += '<div class="ia-chat">'+ui.chat.map((m,i) => {
    if(m.de==='eu') return '<div class="ia-eu">'+esc(m.txt)+'</div>';
    if(m.estado==='pensando') return '<div class="ia-ela"><span class="spin d"></span>Entendendo o pedido…</div>';
    if(m.estado==='ok') return '<div class="ia-ela ia-dash">'+dashHTML(m.dash, i, m)+'</div>';
    if(m.estado==='escrevendo' || m.estado==='livre') return '<div class="ia-ela"><p id="iaLivre'+i+'" style="margin:0;white-space:pre-wrap">'+esc(m.txt || '')+'</p>'+(m.estado==='escrevendo'?'<button class="btn sm" style="margin-top:8px" onclick="A.iaParar()">Parar</button>':'<div class="dash-a">'+botoesWhats(m)+(IA.tts?'<button class="btn sm" onclick="A.iaOuvir('+i+')">Ouvir</button>':'')+'</div>')+(m.estado==='escrevendo'&&!m.txt?'<span class="mut"><span class="spin d"></span>Pensando…</span>':'')+'</div>';
    if(m.estado==='erro') return '<div class="ia-ela"><div class="note n-red">'+esc(m.erro)+'</div>'+(m.txt?'<p style="white-space:pre-wrap">'+esc(m.txt)+'</p>':'')+'</div>';
    return '<div class="ia-ela"><p style="margin:0 0 8px">Ainda não sei montar esse relatório. Posso trazer:</p><div class="chips">'+Object.keys(RELS).map(k=>'<button type="button" class="chip" onclick="A.iaAbrir(\''+esc(RELS[k].n)+'\')">'+esc(RELS[k].n)+'</button>').join('')+'</div></div>';
  }).join('')+'<div class="ia-fim"></div></div>';
  h += '<form class="ia-box" onsubmit="event.preventDefault();A.iaEnviar()">'+
    (ouvir?'<button type="button" class="ia-mic'+(st.ouvindo?' on':'')+'" aria-label="'+(st.ouvindo?'Parar de ouvir':'Falar com o MeuIAgro')+'" onclick="A.iaMic()"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>':'')+
    '<label class="sr" for="iaIn">Seu pedido</label><input id="iaIn" class="i" autocomplete="off" placeholder="'+(st.ouvindo?'Ouvindo… fale o seu pedido':'Ex.: me traga as movimentações financeiras de ontem')+'" value="'+esc(st.texto)+'" oninput="A.iaTexto(this.value)" '+(st.ocupado?'disabled':'')+'>'+
    '<button type="submit" class="btn pri" '+(st.ocupado?'disabled':'')+'>Pedir</button></form>'+
    (ouvir?'<p class="mut" style="font-size:13px;margin:6px 0 0;text-align:center">'+(st.ouvindo?(IA.dict?'Ouvindo. Toque no microfone de novo quando terminar: o pedido é enviado sozinho.':'Ouvindo… quando você parar de falar, o pedido é enviado.'):'Toque no microfone e fale, por exemplo: "Ok, MeuIAgro, me traga o relatório de vendas".')+'</p>':'<p class="mut" style="font-size:13px;margin:6px 0 0;text-align:center">Para falar: toque na caixa de texto e use o <b>microfone do teclado</b> do celular.</p>');
  return h + '</div>';
}

// ================= Rota, menu e botão flutuante =================
{ const _parse = parseRoute; parseRoute = function(h){ return /^#?assistente(\?|$)/.test(String(h||'')) ? 'assistente' : _parse(h); }; }
function pedidoDoEndereco(){
  const qs = new URLSearchParams(location.search), qh = new URLSearchParams((location.hash.split('?')[1]||''));
  const q = qs.get('pedido') || qh.get('pedido'), w = whatsNum(qs.get('whats') || qh.get('whats') || '');
  if(!q) return;
  if(w) ui.ias.whatsUrl = w;
  history.replaceState(null, '', location.pathname + '#assistente');
  ui.route = 'assistente';
  setTimeout(() => A.iaAbrir(q), 300);
}
{ const _ir = A.irPagina; A.irPagina = function(v){ if(String(v||'').trim()==='00001') return A.go('assistente'); return _ir.call(A, v); }; }
{ const _side = renderSide;
  renderSide = function(){
    _side();
    const home = document.querySelector('#side .home-item');
    if(home) home.insertAdjacentHTML('afterend', '<a href="#assistente" class="item ia-item'+(ui.route==='assistente'?' on':'')+'" onclick="event.preventDefault();A.go(\'assistente\')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span>Ok, MeuIAgro</span></a>');
  };
}
{ const _render = render;
  render = function(){
    if(ui.route==='assistente'){
      renderSide(); renderTopMsg();
      $('perfil').value = ui.perfil; if($('perfil2')) $('perfil2').value = ui.perfil;
      const M = $('main'); M.className = 'ia-main';
      document.body.classList.remove('is-home');
      const foco = document.activeElement && document.activeElement.id==='iaIn';
      M.innerHTML = vAssistente();
      if(foco){ const e = $('iaIn'); if(e && !e.disabled){ e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }
    } else _render();
    const fab = $('iaFab'); if(fab) fab.hidden = ui.route==='assistente';
  };
}
document.body.insertAdjacentHTML('beforeend', '<button id="iaFab" class="ia-fab" onclick="A.iaAbrir()" aria-label="Abrir o assistente MeuIAgro"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span>Ok, MeuIAgro</span></button>');
ui.route = parseRoute(location.hash);
render();
pedidoDoEndereco();
