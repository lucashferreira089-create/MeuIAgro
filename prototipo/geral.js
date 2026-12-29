// =====================================================================
// MeuIAgro — GESTÃO GERAL (gestão 0, módulo 01 "Agenda e aplicativo")
//   01101 Atualizações do aplicativo (versão instalada × publicada, novidades)
//   01201 Minha agenda (anotar, marcar feito; Siri e WhatsApp todo dia)
//   01301 Agenda: feitos e pendentes
// No assistente: "anotar reunião amanhã às 9h com [cliente]", "minha agenda
// de hoje", "feito 2". A agenda é pessoal: fica só neste aparelho (SO_LOCAL
// em sync.js), não vai para a empresa no Supabase.
// =====================================================================

GESTOES.unshift({g:'0', id:'geral', nome:'Gestão Geral', mods:[{id:'01', n:'Agenda e aplicativo'}]});
PAGES.push({pg:'01101', n:'Atualizações do aplicativo', view:'vAtualizacoes'},
           {pg:'01201', n:'Minha agenda', view:'vAgenda'},
           {pg:'01301', n:'Agenda: feitos e pendentes', view:'vRelAgenda'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);

// ---------- datas ----------
const DIAS_SEM = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const isoDe = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const somaDias = (iso, n) => { const d = new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return isoDe(d); };
const diaSem = iso => DIAS_SEM[new Date(iso+'T12:00:00').getDay()];
function quandoTxt(iso){
  const h = today();
  if(iso===h) return 'Hoje';
  if(iso===somaDias(h,1)) return 'Amanhã';
  if(iso===somaDias(h,-1)) return 'Ontem';
  return diaSem(iso).replace(/^./, c => c.toUpperCase())+', '+dbr(iso).slice(0,5);
}
const TIPOS_AG = [['tarefa','Tarefa'],['reuniao','Reunião'],['visita','Visita'],['ligacao','Ligação']];
const tipoNome = k => (TIPOS_AG.find(t => t[0]===k) || TIPOS_AG[0])[1];

// ---------- dados (demonstração com datas a partir de hoje) ----------
function seedAgenda(d){
  const h = today();
  d.agenda = [
    {id:'AG1', titulo:'Visita técnica na Fazenda Boa Vista', data:h, hora:'09:00', tipo:'visita', obs:'Conferir a brotação do T03', feito:false, feitoEm:''},
    {id:'AG2', titulo:'Gerar relatório de visita', data:h, hora:'', tipo:'tarefa', obs:'', feito:false, feitoEm:''},
    {id:'AG3', titulo:'Ligar para o laboratório sobre a análise de solo', data:h, hora:'16:00', tipo:'ligacao', obs:'', feito:false, feitoEm:''},
    {id:'AG4', titulo:'Reunião com [Cliente] na sede', data:somaDias(h,1), hora:'10:00', tipo:'reuniao', obs:'', feito:false, feitoEm:''},
    {id:'AG5', titulo:'Confirmar a agenda da próxima semana', data:somaDias(h,3), hora:'', tipo:'tarefa', obs:'', feito:false, feitoEm:''},
    {id:'AG6', titulo:'Conferir os pluviômetros da Fazenda São Lucas', data:somaDias(h,-1), hora:'07:30', tipo:'tarefa', obs:'', feito:true, feitoEm:somaDias(h,-1)},
    {id:'AG7', titulo:'Enviar pedido de compra de adubo', data:somaDias(h,-2), hora:'', tipo:'tarefa', obs:'', feito:false, feitoEm:''}
  ];
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ const d = _seed(); seedAgenda(d); return d; }; }
if(!S.agenda){ seedAgenda(S); save(); }
MODCOUNT['01'] = () => (S.agenda||[]).filter(a => !a.feito && a.data <= today()).length;

const ordem = (a, b) => a.data===b.data ? ((a.hora||'99') < (b.hora||'99') ? -1 : (a.hora||'99') > (b.hora||'99') ? 1 : 0) : a.data < b.data ? -1 : 1;
// lista "de hoje" usada nos números do "feito 2": atrasados pendentes + tudo de hoje
function listaHoje(){
  const h = today();
  return (S.agenda||[]).filter(a => (a.data===h) || (!a.feito && a.data < h)).sort((a, b) => (a.data<h) !== (b.data<h) ? (a.data<h ? -1 : 1) : ordem(a, b));
}

// ---------- entender o texto: "reunião amanhã às 9h com [cliente]" ----------
const NUM_EXT = {uma:1, um:1, duas:2, dois:2, tres:3, quatro:4, cinco:5, seis:6, sete:7, oito:8, nove:9, dez:10, onze:11, doze:12};
function lerAgenda(texto){
  // trabalha no texto sem acento (mesmas posições) e corta os mesmos pedaços do original
  let o = ' '+String(texto||'').normalize('NFC').trim()+' ', s = semAcento(o);
  if(s.length !== o.length) o = s;
  const cortar = re => { const m = s.match(re); if(!m) return null; const i = m.index, j = i + m[0].length; o = o.slice(0,i)+' '+o.slice(j); s = s.slice(0,i)+' '+s.slice(j); return m; };
  cortar(/^\s*(ok,?\s*)?(meu ?ia ?gro,?\s*)?/);
  cortar(/^\s*(por favor,?\s*)?((me )?lembr[ae]r?( de| que)?|anot[ae]r?( ai)?|agend[ae]r?|marc[ae]r?|adicion[ae]r?|coloc[ae]r?|inclu[ia]r?|cri[ae]r?)\b(\s+(na|em minha|na minha) agenda)?(\s+(uma|um)\b)?\s*:?/);
  cortar(/\b(na|para a|pra) (minha )?agenda\b/);
  const h = today(); let data = '', hora = '', m;
  if(cortar(/\bdepois de amanha\b/)) data = somaDias(h,2);
  else if(cortar(/\b(para |pra )?amanha\b/)) data = somaDias(h,1);
  else if(cortar(/\b(para |pra )?hoje\b/)) data = h;
  if(!data && (m = cortar(/\b(?:no |na |dia )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))){
    const ano = m[3] ? (m[3].length===2 ? '20'+m[3] : m[3]) : h.slice(0,4);
    data = ano+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'); if(!m[3] && data < h) data = (+ano+1)+data.slice(4);
  }
  if(!data && (m = cortar(/\bdia (\d{1,2})\b/))){ let d = h.slice(0,8)+m[1].padStart(2,'0'); if(d < h){ const x = new Date(h+'T12:00:00'); x.setDate(1); x.setMonth(x.getMonth()+1); x.setDate(+m[1]); d = isoDe(x); } data = d; }
  if(!data && cortar(/(?<!\b(?:da|de|do) )\b(na |para a |pra )?(semana que vem|proxima semana)\b/)){ const dw = new Date(h+'T12:00:00').getDay(); data = somaDias(h, ((8 - dw) % 7) || 7); }
  if(!data && (m = cortar(/\b(?:na |no |nesta |neste |proxima |proximo )?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?\b/))){
    const alvo = ['domingo','segunda','terca','quarta','quinta','sexta','sabado'].indexOf(m[1]), dw = new Date(h+'T12:00:00').getDay();
    data = somaDias(h, ((alvo - dw + 7) % 7) || 7);
  }
  // hora: 9h, 9h30, 14:30, às 9, 9 horas e 30, meio-dia, "às nove da manhã"
  const hh = (H, M) => (H>=0 && H<24 && M>=0 && M<60) ? String(H).padStart(2,'0')+':'+String(M).padStart(2,'0') : '';
  if(cortar(/\b(ao |as )?meio[- ]dia\b/)) hora = '12:00';
  if(!hora && (m = cortar(/\b(?:as?\s+|ao\s+)?(\d{1,2})(?:\s*:\s*(\d{2})|\s*h(?:oras?|rs?)?\s*(\d{2})?\b|\s+horas?\b)(?:\s*e\s*(\d{1,2})\s*(?:min(?:utos)?)?)?/))) hora = hh(+m[1], +(m[2]||m[3]||m[4]||0));
  if(!hora && (m = cortar(/\bas (\d{1,2})\b/))) hora = hh(+m[1], 0);
  if(!hora && (m = cortar(/\b(?:as|a) (uma|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)\b/))) hora = hh(NUM_EXT[m[1]], 0);
  if(hora && cortar(/\b(da tarde|da noite)\b/)){ const H = +hora.slice(0,2); if(H < 12) hora = hh(H+12, +hora.slice(3)); }
  cortar(/\b(da manha|de manha|pela manha)\b/);
  const tipo = /reuni|encontro/.test(s) ? 'reuniao' : /^\s*visit|\bvisit(a|ar)\s+(na|no|a|ao|em|tecnica|o)\b/.test(s) ? 'visita' : /\blig(ar|acao|ue)|telefon/.test(s) ? 'ligacao' : 'tarefa';
  let titulo = o.replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '').replace(/^(de|que|uma?|o|a)\s+/i, '');
  titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);
  return {titulo, data, hora, tipo};
}

// ---------- ações ----------
Object.assign(ui, {ag:{texto:'', data:'', outro:false, hora:'', tipo:'', edit:null, draft:null, msg:''}, ragDias:30});
function novoItem(o){
  const a = {id:newId('AG'), titulo:o.titulo, data:o.data || today(), hora:o.hora || '', tipo:o.tipo || 'tarefa', obs:o.obs || '', feito:false, feitoEm:''};
  S.agenda.push(a); save(); return a;
}
function marcarFeito(a, v){ a.feito = v; a.feitoEm = v ? today() : ''; save(); }
Object.assign(A, {
  agTexto(v){ ui.ag.texto = v; const p = $('agPrevia'); if(p) p.innerHTML = previaAg(); },
  agData(v){ ui.ag.data = ui.ag.data===v ? '' : v; ui.ag.outro = false; render(); },
  agOutro(){ ui.ag.outro = true; render(); setTimeout(() => { const e = $('agDataIn'); if(e) e.focus(); }, 30); },
  agDataIn(v){ ui.ag.data = v; const p = $('agPrevia'); if(p) p.innerHTML = previaAg(); },
  agHora(v){ ui.ag.hora = v; const p = $('agPrevia'); if(p) p.innerHTML = previaAg(); },
  agTipo(v){ ui.ag.tipo = ui.ag.tipo===v ? '' : v; render(); },
  agSalvar(){
    const p = montarNovo();
    if(!p.titulo){ ui.ag.msg = 'Escreva o que precisa fazer.'; render(); const e = $('agIn'); if(e) e.focus(); return; }
    novoItem(p);
    ui.ag = Object.assign(ui.ag, {texto:'', data:'', outro:false, hora:'', tipo:'', msg:'Anotado: '+p.titulo+' · '+quandoTxt(p.data)+(p.hora?' às '+p.hora:'')});
    render(); const e = $('agIn'); if(e) e.focus();
  },
  agFeito(id){ const a = (S.agenda||[]).find(x => x.id===id); if(!a) return; marcarFeito(a, !a.feito); ui.ag.msg = (a.feito ? '✓ Feito: ' : 'Voltou para a fazer: ')+a.titulo; render(); },
  agEditar(id){ const a = S.agenda.find(x => x.id===id); ui.ag.edit = id; ui.ag.apagar = null; ui.ag.draft = Object.assign({}, a); render(); setTimeout(() => { const e = $('agEdTit'); if(e) e.focus(); }, 30); },
  agEd(k, v){ ui.ag.draft[k] = v; },
  agEdSalvar(){ const d = ui.ag.draft; if(!String(d.titulo||'').trim()){ ui.ag.msg = 'O compromisso precisa de um nome.'; return render(); } const i = S.agenda.findIndex(x => x.id===ui.ag.edit); S.agenda[i] = Object.assign(S.agenda[i], d, {titulo:d.titulo.trim()}); save(); ui.ag.edit = null; ui.ag.draft = null; ui.ag.msg = 'Alterado.'; render(); },
  agEdCancelar(){ ui.ag.edit = null; ui.ag.draft = null; render(); },
  agApagar(id){
    // dois toques: o primeiro pede confirmação no próprio botão
    if(ui.ag.apagar!==id){ ui.ag.apagar = id; return render(); }
    S.agenda = S.agenda.filter(x => x.id!==id); save(); ui.ag.edit = null; ui.ag.apagar = null; ui.ag.msg = 'Apagado da agenda.'; render();
  },
  agOuvir(){
    const its = listaHoje().filter(a => !a.feito);
    const fala = its.length ? 'Você tem '+its.length+(its.length===1?' coisa':' coisas')+' para fazer. '+its.map((a,i) => (i+1)+': '+(a.hora?'às '+a.hora.replace(':00','')+' horas, ':'')+a.titulo+(a.data<today()?', atrasado':'')+'.').join(' ') : 'Sua agenda de hoje está livre.';
    try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(fala); u.lang = 'pt-BR'; speechSynthesis.speak(u); }catch(e){}
  },
  agCopiar(t){ try{ navigator.clipboard.writeText(t); ui.ag.msg = 'Endereço copiado.'; render(); }catch(e){} },
  ragDias(n){ ui.ragDias = n; render(); }
});
function montarNovo(){
  const p = lerAgenda(ui.ag.texto);
  if(ui.ag.data) p.data = ui.ag.data;
  if(ui.ag.hora) p.hora = ui.ag.hora;
  if(ui.ag.tipo) p.tipo = ui.ag.tipo;
  return p;
}
function previaAg(){
  if(!ui.ag.texto.trim()) return '';
  const p = montarNovo();
  return 'Vai ficar: <b>'+esc(p.titulo || '…')+'</b> · '+quandoTxt(p.data || today())+(p.hora?' às '+p.hora:'')+' · '+tipoNome(p.tipo);
}
{ const _go = A.go; A.go = function(r, o){ ui.ag.msg = ''; const x = _go.call(A, r, o); if(r==='p01201' && o && o.novo) setTimeout(() => { const e = $('agIn'); if(e) e.focus(); }, 60); if(r==='p01101') verAtualizacao(); return x; }; }

// ---------- Pág. 01201 Minha agenda ----------
const ICO_TIPO = {
  tarefa:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
  reuniao:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c2.8 0 5 2 5 5"/>',
  visita:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  ligacao:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'
};
const icoTipo = k => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICO_TIPO[k]||ICO_TIPO.tarefa)+'</svg>';
function itemAg(a, num){
  const h = today(), atras = !a.feito && a.data < h;
  if(ui.ag.edit===a.id){
    const d = ui.ag.draft;
    return '<li class="ag-it ag-ed"><div class="formgrid">'+
      '<label class="f wide">O que fazer<input id="agEdTit" class="i" value="'+esc(d.titulo)+'" oninput="A.agEd(\'titulo\',this.value)"></label>'+
      '<label class="f">Dia<input type="date" class="i" value="'+esc(d.data)+'" onchange="A.agEd(\'data\',this.value)"></label>'+
      '<label class="f">Hora <span class="h">opcional</span><input type="time" class="i" value="'+esc(d.hora)+'" onchange="A.agEd(\'hora\',this.value)"></label>'+
      '<label class="f">Tipo<select class="i" onchange="A.agEd(\'tipo\',this.value)">'+TIPOS_AG.map(t => '<option value="'+t[0]+'" '+(d.tipo===t[0]?'selected':'')+'>'+t[1]+'</option>').join('')+'</select></label>'+
      '<label class="f wide">Observação<input class="i" value="'+esc(d.obs||'')+'" oninput="A.agEd(\'obs\',this.value)"></label></div>'+
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn pri" onclick="A.agEdSalvar()">Salvar</button><button class="btn" onclick="A.agEdCancelar()">Cancelar</button><button class="btn danger" style="margin-left:auto" onclick="A.agApagar(\''+a.id+'\')">'+(ui.ag.apagar===a.id?'Toque de novo para apagar':'Apagar')+'</button></div></li>';
  }
  return '<li class="ag-it'+(a.feito?' feito':'')+(atras?' atras':'')+'">'+
    '<button type="button" class="ag-ok" aria-pressed="'+!!a.feito+'" aria-label="'+(a.feito?'Desmarcar':'Marcar como feito')+': '+esc(a.titulo)+'" onclick="A.agFeito(\''+a.id+'\')"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></button>'+
    '<button type="button" class="ag-txt" onclick="A.agEditar(\''+a.id+'\')"><b>'+(num?'<span class="ag-n">'+num+'</span>':'')+esc(a.titulo)+'</b>'+
    '<span class="ag-meta">'+icoTipo(a.tipo)+'<span>'+tipoNome(a.tipo)+(a.hora?' · '+a.hora:'')+(atras?' · <em>atrasado ('+quandoTxt(a.data).toLowerCase()+')</em>':'')+(a.obs?' · '+esc(a.obs):'')+'</span></span></button></li>';
}
window.vAgenda = function(P){
  const h = today(), ag = S.agenda||[], st = ui.ag;
  const hoje = listaHoje(), amanha = ag.filter(a => a.data===somaDias(h,1)).sort(ordem);
  const prox = ag.filter(a => a.data > somaDias(h,1) && a.data <= somaDias(h,21)).sort(ordem);
  const feitos = ag.filter(a => a.feito && a.feitoEm >= somaDias(h,-7) && a.data < h).sort((a,b) => ordem(b,a));
  const pend = hoje.filter(a => !a.feito).length;
  let x = '<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Minha agenda</h1><p>'+(pend ? 'Você tem <b>'+pend+'</b> '+(pend===1?'coisa':'coisas')+' para fazer hoje.' : 'Nada pendente para hoje.')+' Toque no círculo quando terminar.</p></div></div>';
  if(st.msg) x += '<div class="note" role="status">'+esc(st.msg)+'</div>';
  // anotar
  x += '<div class="card stack"><h2>Anotar</h2><form class="stack" onsubmit="event.preventDefault();A.agSalvar()">'+
    '<label class="f">O que você precisa fazer?<input id="agIn" class="i ag-in" autocomplete="off" value="'+esc(st.texto)+'" oninput="A.agTexto(this.value)" placeholder="Ex.: reunião amanhã às 9h com [Cliente]"></label>'+
    '<p id="agPrevia" class="mut ag-previa" aria-live="polite">'+previaAg()+'</p>'+
    '<div class="chips" role="group" aria-label="Dia">'+[['', 'Pelo texto ou hoje'], [h, 'Hoje'], [somaDias(h,1), 'Amanhã']].map(([v, l]) => '<button type="button" class="chip'+(!st.outro && st.data===v?' on':'')+'" aria-pressed="'+(!st.outro && st.data===v)+'" onclick="A.agData(\''+v+'\')">'+l+'</button>').join('')+
    '<button type="button" class="chip'+(st.outro?' on':'')+'" aria-pressed="'+st.outro+'" onclick="A.agOutro()">Outro dia</button></div>'+
    (st.outro ? '<label class="f">Dia<input id="agDataIn" type="date" class="i" value="'+esc(st.data)+'" onchange="A.agDataIn(this.value)"></label>' : '')+
    '<div class="formgrid"><label class="f">Hora <span class="h">opcional</span><input type="time" class="i" value="'+esc(st.hora)+'" onchange="A.agHora(this.value)"></label></div>'+
    '<div class="chips" role="group" aria-label="Tipo">'+TIPOS_AG.map(t => '<button type="button" class="chip'+(st.tipo===t[0]?' on':'')+'" aria-pressed="'+(st.tipo===t[0])+'" onclick="A.agTipo(\''+t[0]+'\')">'+t[1]+'</button>').join('')+'</div>'+
    '<button type="submit" class="btn pri">Anotar na agenda</button></form></div>';
  // listas
  x += '<div class="card stack"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>Hoje · '+diaSem(h)+', '+dbr(h).slice(0,5)+'</h2><div class="row" style="gap:8px;flex-wrap:wrap">'+
    '<button class="btn sm" onclick="A.agOuvir()">Ouvir</button><button class="btn sm whats" onclick="A.iaAbrir(\'me manda no whatsapp minha agenda de hoje\')">'+ICO_WHATS+'WhatsApp</button></div></div>'+
    (hoje.length ? '<ul class="ag-lista">'+hoje.map((a, i) => itemAg(a, i+1)).join('')+'</ul>' : '<p class="mut" style="margin:0">Nada para hoje.</p>')+
    '<p class="mut" style="font-size:13px;margin:0">Os números servem para dizer ao assistente ou no WhatsApp: "feito 1".</p></div>';
  x += '<div class="card stack"><h2>Amanhã · '+diaSem(somaDias(h,1))+'</h2>'+(amanha.length ? '<ul class="ag-lista">'+amanha.map(a => itemAg(a)).join('')+'</ul>' : '<p class="mut" style="margin:0">Nada anotado.</p>')+'</div>';
  if(prox.length){
    let dia = '', y = '';
    prox.forEach(a => { if(a.data!==dia){ if(dia) y += '</ul>'; dia = a.data; y += '<h3 class="ag-dia">'+quandoTxt(a.data)+'</h3><ul class="ag-lista">'; } y += itemAg(a); });
    x += '<div class="card stack"><h2>Próximos dias</h2>'+y+'</ul></div>';
  }
  if(feitos.length) x += '<details class="card"><summary><b>Feitos nos últimos 7 dias ('+feitos.length+')</b></summary><ul class="ag-lista" style="margin-top:10px">'+feitos.map(a => itemAg(a)).join('')+'</ul></details>';
  // Siri e WhatsApp todo dia
  const base = (location.origin && /^https?:/.test(location.origin) ? location.origin : 'https://endereco-do-app')+location.pathname.replace(/index\.html$/, '');
  const me = eu(), num = me && whatsNum(me.whatsapp);
  const urlDia = base+'?pedido='+encodeURIComponent('minha agenda de hoje')+(num ? '&whats='+num : '');
  const urlAnotar = base+'?pedido='+encodeURIComponent('anotar ');
  x += '<details class="card"><summary><b>Receber todo dia no WhatsApp e falar com a Siri</b></summary><div class="stack" style="margin-top:10px">'+
    '<p style="margin:0"><b>1. Todo dia de manhã (automação do iPhone)</b></p><ol class="wa-passos" style="margin:0">'+
    '<li>Abra o app <b>Atalhos</b> → aba <b>Automação</b> → <b>Nova automação</b> → <b>Horário do dia</b>.</li><li>Escolha o horário (ex.: 6:30), <b>Diariamente</b>, e marque <b>Executar imediatamente</b>.</li>'+
    '<li>Adicione a ação <b>Abrir URLs</b> e cole o endereço abaixo.</li></ol>'+
    '<div class="ag-url"><code>'+esc(urlDia)+'</code><button class="btn sm" onclick="A.agCopiar(\''+esc(urlDia)+'\')">Copiar</button></div>'+
    (num ? '' : '<p class="note" style="margin:0">Para a agenda ir para o seu WhatsApp, cadastre o seu número na <a href="#p61101" onclick="event.preventDefault();A.pg(\'61101\',{})">pág. 61101</a> e marque "Este sou eu". O endereço acima passa a levar o número.</p>')+
    '<p class="mut" style="margin:0">Na hora marcada o MeuIAgro abre, monta a agenda do dia e manda no seu WhatsApp (sozinho, se o WhatsApp automático da pág. 61102 estiver ligado; senão abre o WhatsApp com a mensagem pronta).</p>'+
    '<p style="margin:0"><b>2. "E aí Siri, minha agenda"</b></p><p style="margin:0">No Atalhos, crie um atalho chamado <b>Minha agenda</b> com a mesma ação <b>Abrir URLs</b> e o mesmo endereço. É só falar o nome do atalho para a Siri.</p>'+
    '<p style="margin:0"><b>3. "E aí Siri, anotar no MeuIAgro"</b></p><p style="margin:0">Crie um atalho chamado <b>Anotar no MeuIAgro</b> com duas ações: <b>Ditar texto</b> e depois <b>Abrir URLs</b> com o endereço abaixo seguido da variável <i>Texto ditado</i>. Você fala, por exemplo, "reunião amanhã às nove com [cliente]" e ele anota.</p>'+
    '<div class="ag-url"><code>'+esc(urlAnotar)+'</code><button class="btn sm" onclick="A.agCopiar(\''+esc(urlAnotar)+'\')">Copiar</button></div>'+
    '<p class="mut" style="margin:0">Quando terminar algo, diga ao assistente "feito 1" (o número da lista de hoje) ou toque no círculo aqui.</p></div></details>';
  return x;
};

// ---------- Pág. 01301 Feitos e pendentes ----------
window.vRelAgenda = function(P){
  const h = today(), n = ui.ragDias, de = somaDias(h, -n+1);
  const ag = (S.agenda||[]).filter(a => a.data >= de && a.data <= h);
  const feitos = ag.filter(a => a.feito), pend = ag.filter(a => !a.feito), atras = pend.filter(a => a.data < h);
  const noDia = feitos.filter(a => a.feitoEm && a.feitoEm <= a.data).length;
  let x = '<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Agenda: feitos e pendentes</h1><p>Do dia '+dbr(de)+' até hoje.</p></div></div>';
  x += '<div class="chips" role="group" aria-label="Período">'+[7,30,90].map(d => '<button type="button" class="chip'+(n===d?' on':'')+'" aria-pressed="'+(n===d)+'" onclick="A.ragDias('+d+')">Últimos '+d+' dias</button>').join('')+'</div>';
  x += '<div class="grid3">'+[['Feitos', feitos.length, ''], ['Pendentes', pend.length, ''], ['Atrasados', atras.length, atras.length ? 'neg' : '']].map(k => '<div class="card mini"><span>'+k[0]+'</span><b class="'+k[2]+'">'+k[1]+'</b></div>').join('')+'</div>';
  if(feitos.length) x += '<p class="mut" style="margin:0">'+Math.round(noDia/feitos.length*100)+'% dos feitos foram concluídos no próprio dia.</p>';
  const linhas = ag.slice().sort((a,b) => ordem(b,a));
  x += '<div class="card stack"><h2>Compromissos</h2>'+(linhas.length ? '<div class="tbox"><table><thead><tr><th>Dia</th><th>Hora</th><th>O que</th><th>Tipo</th><th>Situação</th></tr></thead><tbody>'+
    linhas.map(a => '<tr><td>'+dbr(a.data).slice(0,5)+'</td><td>'+(a.hora||'—')+'</td><td>'+esc(a.titulo)+'</td><td>'+tipoNome(a.tipo)+'</td><td>'+(a.feito ? '<span class="badge b-ok">Feito</span>' : a.data < h ? '<span class="badge b-red">Atrasado</span>' : '<span class="badge b-warn">A fazer</span>')+'</td></tr>').join('')+
    '</tbody></table></div>' : '<p class="mut" style="margin:0">Nenhum compromisso no período.</p>')+'</div>';
  return x;
};

// ---------- Pág. 01101 Atualizações do aplicativo ----------
// Novidades: acrescente aqui no topo a cada publicação que o usuário percebe.
const NOVIDADES = [
  ['v27', 'Dois aparelhos podem lançar ao mesmo tempo, até sem internet, sem repetir número nem perder saldo de estoque. A aprovação de compra e de serviço também é conferida no banco. Novo: cópia de segurança (pág. 81103) e histórico do clima da região, com chuva, temperatura e umidade dos últimos 30 anos (pág. 11306).'],
  ['v26', 'Entrar com e-mail e senha: cada pessoa com a própria conta, e o gestor libera e escolhe o perfil. Os dados da empresa ficam iguais em todos os aparelhos.'],
  ['v25', 'Gestão de Segurança: cadastro de usuários, perfis de acesso e troca de usuário. O Início chama você pelo nome.'],
  ['v24', 'Nova marca do MeuIAgro: o M feito de duas folhas, mais simples e fácil de ler no celular. Ícone novo do aplicativo.'],
  ['v23', 'Talhão com o desenho de verdade no mapa: marque os cantos, marque onde você está ou traga o arquivo pronto. O mapa de calor usa esse desenho.'],
  ['v22', 'O motivo: toque no talhão ou na máquina e veja por que deu lucro, prejuízo ou gastou mais. Tela inicial nova no celular, mais limpa. Novo lançamento: quebras e consertos. Corrigido: valor digitado com ponto de milhar, como 12.200.'],
  ['v21', 'Termômetro dos insumos: preços, dólar e bolsa de Chicago passam a atualizar sozinhos.'],
  ['v20', 'Termômetro dos insumos: se a ureia, o fosfatado e o potássio estão caros ou baratos, quantas sacas pagam uma tonelada, e a conta de comprar hoje ou esperar, olhando o dólar e a saca na época da colheita.'],
  ['v19', 'Celular mais simples, para lançar e olhar rápido. Novos: abastecimento e revisão de máquinas, uso de insumo, colheita, lucro por talhão, cotação com revendas, aviso de preço-alvo e o painel de Indicadores, com máquinas e mapa de calor. Relatórios com visual novo.'],
  ['v18', 'Nova marca do MeuIAgro: mapa do Brasil dourado com cana, soja e os ícones do campo. Ícone novo do aplicativo no celular.'],
  ['v17', 'Gestão Geral: Minha agenda com Siri e WhatsApp, e esta tela de atualizações.'],
  ['v16', 'WhatsApp automático (pág. 61102): relatórios chegam sozinhos no WhatsApp.'],
  ['v15', 'Hoje no agro pede a localização com uma explicação antes do aviso do celular.'],
  ['v13', 'Hoje no agro virou um letreiro no topo da tela inicial; tempo pela localização.'],
  ['v10', 'Cotações do CEPEA (boi, milho, soja, açúcar, etanol, café) automáticas.']
];
let ATU = {instalada:'', publicada:'', st:'', erro:''};
async function verAtualizacao(){
  if(!(window.PWA && PWA.ativo)) return;
  ATU.st = 'verificando'; ATU.erro = ''; if(ui.route==='p01101') render();
  try{
    const ks = await caches.keys(); ATU.instalada = (ks.find(k => /^meuiagro-v\d+$/.test(k)) || '').replace('meuiagro-', '');
    const r = await fetch('sw.js', {cache:'no-store'}); const t = await r.text();
    ATU.publicada = ((t.match(/VERSAO\s*=\s*'meuiagro-(v\d+)'/) || [])[1]) || '';
    ATU.st = 'ok';
  }catch(e){ ATU.st = 'erro'; ATU.erro = 'Sem internet agora. Tente de novo quando tiver sinal.'; }
  if(ui.route==='p01101') render();
}
Object.assign(A, {
  atuVerificar(){ verAtualizacao(); },
  async atuAtualizar(){
    ATU.st = 'atualizando'; render();
    try{ const reg = await navigator.serviceWorker.getRegistration(); if(reg) await reg.update(); }catch(e){}
    setTimeout(() => location.reload(), 1200);
  }
});
window.vAtualizacoes = function(P){
  const vn = s => +String(s||'').replace(/\D/g, '') || 0;
  const tem = ATU.instalada && ATU.publicada && vn(ATU.publicada) > vn(ATU.instalada);
  let x = '<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Atualizações do aplicativo</h1><p>Veja se o app do seu celular está na versão mais nova.</p></div></div>';
  x += '<div class="card stack"><h2>Versão</h2>';
  if(!(window.PWA && PWA.ativo)) x += '<p style="margin:0">Aqui no claude.ai você sempre vê a última versão publicada. A verificação vale para o app instalado no celular.</p>';
  else if(ATU.st==='verificando' || !ATU.st) x += '<p class="mut" style="margin:0"><span class="spin d"></span>Verificando…</p>';
  else if(ATU.st==='erro') x += '<div class="note n-warn" style="margin:0">'+esc(ATU.erro)+'</div>';
  else if(ATU.st==='atualizando') x += '<p style="margin:0"><span class="spin d"></span>Atualizando… o app vai recarregar.</p>';
  else x += '<div class="grid2"><div class="card mini"><span>Neste aparelho</span><b>'+esc(ATU.instalada || '—')+'</b></div><div class="card mini"><span>Mais nova</span><b>'+esc(ATU.publicada || '—')+'</b></div></div>'+
    (!ATU.instalada ? '<div class="note" role="status" style="margin:0">Este aparelho ainda não guardou o app para usar sem internet. Abra o app de novo com internet e verifique outra vez.</div><button class="btn" onclick="A.atuVerificar()">Verificar de novo</button>' :
     tem ? '<div class="note" role="status" style="margin:0">Tem versão nova. Seus dados continuam guardados.</div><button class="btn pri" onclick="A.atuAtualizar()">Atualizar agora</button>'
         : '<div class="note" role="status" style="margin:0">✓ Você está com a versão mais nova.</div><button class="btn" onclick="A.atuVerificar()">Verificar de novo</button>');
  x += '</div><div class="card stack"><h2>Novidades</h2><ul class="ag-novid">'+NOVIDADES.map(n => '<li><span class="badge b-grey">'+n[0]+'</span>'+esc(n[1])+'</li>').join('')+'</ul></div>';
  return x;
};

// ---------- Assistente: "anotar…", "minha agenda", "feito 2" ----------
RELS.agenda = {n:'Minha agenda', d:'compromissos e tarefas da pessoa: hoje, amanhã ou na semana; anotar e marcar como feito', p:'hoje'};
let pedidoAg = null;
function intencaoAgenda(txt){
  const ok = semAcento(txt).trim().match(/^(ok|feito|pronto|fiz)[,.\s]*(\d{1,2})[.!\s]*$/);
  if(ok){ pedidoAg = {acao:'feito', n:+ok[2], texto:''}; return {relatorio:'agenda', periodo:'hoje'}; }
  const t = semAcento(txt).replace(/^(ok|ola|oi|e ai)[,!\s]*(meu ?ia ?gro)?[,!.\s]*/, '').trim();
  let m = t.match(/^(feito|ok|pronto|concluido|conclui|terminei|fiz|marcar? (como )?feito|check)\s*(?:o |a |item |numero |n[º°]\s*)?(\d{1,2})?\s*(.*)$/);
  if(m && (m[3] || m[4]) && !/agenda/.test(t)){ pedidoAg = {acao:'feito', n:m[3] ? +m[3] : 0, texto:m[4] || ''}; return {relatorio:'agenda', periodo:'hoje'}; }
  if(/^(me )?(lembr|anot|agend|marc[ae]r? (uma?|reuniao|visita)|adicion|coloc|inclu|cri[ae]r? (uma?|lembrete|tarefa|compromisso))/.test(t) || /\b(na|pra|para a) (minha )?agenda\b/.test(t) && !/\b(o que|qual|quais|como|mostr|ver|traz|manda)\b/.test(t)){
    pedidoAg = {acao:'anotar', texto:txt}; return {relatorio:'agenda', periodo:'hoje'};
  }
  if(/\bagenda\b|o que (eu )?tenho (pra|para|que) fazer|meus compromissos|minhas tarefas|\bcompromisso/.test(t)){
    pedidoAg = {acao:'ver', per:/\bdepois de amanha\b/.test(t) ? 'depois' : /\bamanha\b/.test(t) ? 'amanha' : /\bsemana\b|proximos dias/.test(t) ? 'semana' : 'hoje'};
    return {relatorio:'agenda', periodo:'hoje'};
  }
  return null;
}
{ const _l = entenderLocal; entenderLocal = function(txt){ return intencaoAgenda(txt) || _l(txt); }; }
{ const _ia = entenderIA; entenderIA = async function(txt){ const a = intencaoAgenda(txt); if(a) return a; const r = await _ia(txt); if(r && r.relatorio==='agenda') pedidoAg = {acao:'ver', per:'hoje'}; return r; }; }
function dashAgenda(lista, titulo, per, resumo, extra){
  const h = today();
  return Object.assign({chave:'agenda', titulo, periodo:per, resumo,
    kpis:[{l:'Para fazer', v:String(lista.filter(a => !a.feito).length)}, {l:'Feitos', v:String(lista.filter(a => a.feito).length)}, {l:'Atrasados', v:String(lista.filter(a => !a.feito && a.data < h).length), cls:lista.some(a => !a.feito && a.data < h) ? 'neg' : ''}],
    tabela:lista.length ? {cols:['Nº','Quando','O que fazer','Situação'], linhas:lista.map((a, i) => [String(i+1), (a.data===h ? '' : quandoTxt(a.data)+' ')+(a.hora || ''), a.titulo, a.feito ? 'Feito ✓' : a.data < h ? 'Atrasado' : 'A fazer'])} : null,
    nota:'Quando terminar, diga "feito" e o número (ex.: feito 1).', links:[{pg:'01201', l:'Abrir minha agenda'}]}, extra || {});
}
function relAgenda(){
  const p = pedidoAg || {acao:'ver', per:'hoje'}; pedidoAg = null;
  const h = today();
  if(p.acao==='anotar'){
    const o = lerAgenda(p.texto);
    if(!o.titulo) return {chave:'agenda', titulo:'Agenda', periodo:quandoTxt(h), resumo:'Não entendi o que anotar. Fale, por exemplo: "anotar reunião amanhã às 9h com [cliente]".', links:[{pg:'01201', l:'Abrir minha agenda'}]};
    const a = novoItem(o);
    const doDia = (S.agenda||[]).filter(x => x.data===a.data).sort(ordem);
    return dashAgenda(doDia, 'Anotado na agenda', quandoTxt(a.data), '✓ Anotei: "'+a.titulo+'" para '+quandoTxt(a.data).toLowerCase()+(a.hora ? ' às '+a.hora : '')+' ('+tipoNome(a.tipo).toLowerCase()+').');
  }
  if(p.acao==='feito'){
    const lista = listaHoje();
    let a = p.n ? lista[p.n-1] : null;
    if(!a && p.texto){ const q = semAcento(p.texto); a = lista.find(x => !x.feito && semAcento(x.titulo).includes(q)) || (S.agenda||[]).find(x => !x.feito && semAcento(x.titulo).includes(q)); }
    if(!a) return dashAgenda(lista, 'Minha agenda de hoje', quandoTxt(h)+', '+dbr(h).slice(0,5), 'Não achei o item '+(p.n || '"'+p.texto+'"')+' na lista de hoje. Veja os números abaixo.');
    marcarFeito(a, true);
    const falta = listaHoje().filter(x => !x.feito).length;
    return dashAgenda(listaHoje(), 'Minha agenda de hoje', quandoTxt(h)+', '+dbr(h).slice(0,5), '✓ Marquei como feito: "'+a.titulo+'". '+(falta ? 'Falta'+(falta>1?'m ':' ')+falta+' para hoje.' : 'Tudo de hoje está feito. 👏'));
  }
  if(p.per==='amanha' || p.per==='depois'){
    const d = somaDias(h, p.per==='amanha' ? 1 : 2), l = (S.agenda||[]).filter(a => a.data===d).sort(ordem);
    return dashAgenda(l, 'Minha agenda de '+quandoTxt(d).toLowerCase(), quandoTxt(d)+', '+dbr(d).slice(0,5), l.length ? l.length+(l.length===1?' compromisso':' compromissos')+' para '+quandoTxt(d).toLowerCase()+'.' : 'Nada anotado para '+quandoTxt(d).toLowerCase()+'.');
  }
  if(p.per==='semana'){
    const l = (S.agenda||[]).filter(a => (a.data >= h && a.data <= somaDias(h,6)) || (!a.feito && a.data < h)).sort(ordem);
    return dashAgenda(l, 'Minha agenda da semana', dbr(h).slice(0,5)+' a '+dbr(somaDias(h,6)).slice(0,5), l.filter(a => !a.feito).length+' para fazer nos próximos 7 dias.');
  }
  const l = listaHoje(), pend = l.filter(a => !a.feito);
  const prox = pend.find(a => a.data===h && a.hora);
  return dashAgenda(l, 'Minha agenda de hoje', quandoTxt(h)+', '+diaSem(h)+' '+dbr(h).slice(0,5),
    pend.length ? 'Você tem '+pend.length+(pend.length===1?' coisa':' coisas')+' para fazer'+(prox ? '; a próxima com horário é às '+prox.hora+': '+prox.titulo : '')+'.' : 'Tudo de hoje está feito. 👏');
}
{ const _m = montarRel; montarRel = function(chave, per, de, ate){ if(chave==='agenda'){ const d = relAgenda(); d.per = {chave:'hoje', de:today(), ate:today()}; return d; } return _m(chave, per, de, ate); }; }
SUGESTOES.splice(1, 0, 'Minha agenda de hoje');
{ const _tw = textoWhats; textoWhats = function(m){ const t = _tw(m); return m && m.dash && m.dash.chave==='agenda' && m.dash.tabela ? t.replace(/\nGerado em/, '\nQuando terminar, responda *feito* e o número (ex.: feito 1).\n\nGerado em') : t; }; }

// ---------- Lançar (barra do celular) ----------
if(typeof LANCAR!=='undefined') LANCAR.push(['01201', 'Agenda', 'anotar compromisso', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M12 13v5M9.5 15.5h5"/>', {novo:true}]);
// a rota pode ter vindo antes destas páginas existirem (ex.: #p01201 ao abrir); o menu também
{ const r0 = parseRoute(location.hash); if(r0!==ui.route){ ui.route = r0; render(); } else renderSide(); }
if(ui.route==='p01101') verAtualizacao();
