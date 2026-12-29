// =====================================================================
// MeuIAgro — MODO APP (celular)
// No celular o MeuIAgro é para lançar e olhar rápido: nove atalhos no Início,
// o detalhe dobrado nas telas e um menu curto. O sistema inteiro fica na web.
// Quem só tem celular não perde nada: "Abrir o sistema completo" no menu
// traz de volta o menu com todas as gestões (a escolha fica no aparelho).
//
// Só muda a tela estreita (até 900 px); no computador nada muda.
// Preferências do aparelho, fora do S: meuiagro-modo e meuiagro-perfil.
// Carregado antes do seguranca.js, que é o último.
// =====================================================================

const telaCel = window.matchMedia('(max-width:900px)');
const lerPref = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
const gravarPref = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
let modoCompleto = lerPref('meuiagro-modo')==='completo';
const modoApp = () => telaCel.matches && !modoCompleto;
{ const p = lerPref('meuiagro-perfil'); if(PERFIL_NOME[p]) ui.perfil = p; }
{ const _p = A.perfil; A.perfil = function(v){ gravarPref('meuiagro-perfil', v); return _p.call(A, v); }; }
A.modo = function(completo){ modoCompleto = completo; gravarPref('meuiagro-modo', completo?'completo':'app'); A.toggleSide(false); render(); window.scrollTo(0,0); };

// ================= Botão Lançar: os mais usados primeiro =================
LANCAR.unshift(
  ['21201', 'Abastecer', 'horímetro e litros', '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h12M7 7h4"/><path d="M14 11h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3"/>', {novo:true}],
  ['12203', 'Usar insumo', 'adubo, semente, calcário', '<path d="M6 8h12l1 11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M8 8l1-4h6l1 4M9 14h6"/>', {novo:true}],
  ['13201', 'Colheita', 'quanto saiu do talhão', '<path d="M12 21V8"/><path d="M12 8c-2 0-3-2-3-4 2 0 3 2 3 4zM12 8c2 0 3-2 3-4-2 0-3 2-3 4zM12 14c-3 0-4-2-4-4 3 0 4 2 4 4zM12 14c3 0 4-2 4-4-3 0-4 2-4 4z"/>', {novo:true}],
  ['21203', 'Máquina quebrou', 'conserto e horas parada', '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L3.5 17.5l3 3 5.7-5.7a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-.5-.5-2.5z"/>', {novo:true}],
  ['71201', 'Gasto do talhão', 'diária, frete, serviço', '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .8-3 2.200 0 3 6 1.5 6 4.500 0 1.400-1.300 2.300-3 2.300-1.400 0-2.600-.6-3.200-1.600M12 6v12"/>', {novo:true}]
);

// ================= Avisos =================
function avisosApp(){
  const l = [], pl = (n,s,p) => n+' '+(n===1?s:p);
  if(ui.perfil==='gestor'){
    const n = S.ocs.filter(o=>o.status==='Aguardando aprovação' || o.conf==='pendente').length, v = S.titulos.filter(t=>t.tipo==='pagar' && !t.baixa && diasAte(t.venc)<0);
    if(n) l.push(['warn', pl(n,'compra para você aprovar','compras para você aprovar'), '32202']);
    if(v.length) l.push(['red', pl(v.length,'conta vencida','contas vencidas')+' · '+brl(somaVal(v)), '41201', {filtro:'abertas'}]);
  }
  if(ui.perfil==='agronomo' && pend()) l.push(['warn', pl(pend(),'ordem de serviço para aprovar','ordens de serviço para aprovar'), '12202']);
  alertasPreco().forEach(x => l.push(['ok', x.c.nome+' chegou no seu preço: '+fmtCot(x.v, x.c.unidade), '51101']));
  alertasMaq().forEach(a => l.push([a.nivel, a.txt, /revisão/.test(a.txt)?'21202':'21301']));
  const p = S.produtos.filter(x=>x.saldo>0 && disp(x)<=0);
  if(p.length) l.push(['warn', pl(p.length,'material sem saldo livre','materiais sem saldo livre'), '31202']);
  return l;
}

// ================= Tela inicial: uma coisa de cada vez =================
// Fundo da marca, ícones em três colunas; número só quando há algo pendente.
// Cada perfil vê nove. O resto fica no Menu e no botão Lançar.
const IC = {
  maquina:'<circle cx="7" cy="17" r="3.5"/><circle cx="18" cy="18" r="2.5"/><path d="M10.5 17H15.5M4 13V6h7l2 6h6v3.5M8 6v6h5"/>',
  mapa:'<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  lucro:'<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>', mercado:'<path d="M3 17l5-6 4 3 8-9"/><path d="M15 5h5v5"/>',
  compra:'<path d="M6 7h14l-1.5 8h-11z"/><path d="M6 7L5 3H2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
  conta:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', agenda:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  mais:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  estoque:'<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>'
};
const lancIco = pg => (LANCAR.find(x=>x[0]===pg)||[])[3] || IC.mais, irLanc = pg => 'A.barraIr('+LANCAR.findIndex(x=>x[0]===pg)+')', irPg = (pg, o) => 'A.pg(\''+pg+'\''+(o?','+JSON.stringify(o):'')+')';
function cartoesApp(){
  const osF = S.os.filter(o=>['Aprovada','Em execução'].includes(o.status)).length, rec = S.analises.filter(a=>a.status==='Aguardando recomendação').length, mq = new Set(alertasMaq().map(a=>a.m.id)).size;
  if(ui.perfil==='gestor') return [['Lucro por talhão',IC.lucro,irPg('71301',{st:''})],['Máquinas',IC.maquina,irPg('21301'),mq],['Mapa de calor',IC.mapa,irPg('14305',{camada:'pragas'})],['Mercado de Insumos',IC.mercado,irPg('32302')],
    ['Aprovar compras',IC.compra,irPg('32202'),S.ocs.filter(o=>o.status==='Aguardando aprovação'||o.conf==='pendente').length],['Contas a pagar',IC.conta,irPg('41201'),S.titulos.filter(t=>t.tipo==='pagar'&&!t.baixa&&diasAte(t.venc)<0).length],['Estoque',IC.estoque,irPg('31202')],['Agenda',IC.agenda,irPg('01201')],['Indicadores',IC.mais,irPg('01302')]];
  if(ui.perfil==='agronomo') return [['Análise de pragas',lancIco('14201'),irPg('14201'),rec],['Aprovar serviços',lancIco('12201'),irPg('12202'),pend()],['Mapa de calor',IC.mapa,irPg('14305',{camada:'pragas'})],['Análise de solo',lancIco('14202'),irPg('14202')],['Chuva e clima',lancIco('11203'),irPg('11203')],['Estoque',IC.estoque,irPg('31202')],['Lucro por talhão',IC.lucro,irPg('71301',{st:''})],['Agenda',IC.agenda,irPg('01201')],['Indicadores',IC.mais,irPg('01302')]];
  return [['Abastecer',lancIco('21201'),irLanc('21201')],['Usar insumo',lancIco('12203'),irLanc('12203')],['Colheita',lancIco('13201'),irLanc('13201')],['Máquina quebrou',lancIco('21203'),irLanc('21203')],['Gasto do talhão',lancIco('71201'),irLanc('71201')],['Análise de pragas',lancIco('14201'),irLanc('14201')],['Chuva e clima',lancIco('11203'),irLanc('11203')],['Serviços',lancIco('12201'),irPg('12201'),osF],['Ver todos',IC.mais,'A.barraLancar()']];
}
Object.assign(A, {
  paAvisos(){ ui.paAv = !ui.paAv; render(); }
});
// Convite para o primeiro cadastro (81101). Some assim que houver usuário ou conta.
const semCadastro = () => !SY.sessao && !SY.membro && (podeSync() || !(S.usuarios||[]).length);
const nomeApp = () => semCadastro() ? '<button type="button" class="pa-nbt" onclick="A.sgCadastrar()">'+(podeSync() ? 'Entrar ou criar conta' : 'Fazer meu cadastro')+'</button>' : '';
// Primeiro nome de quem usa: a conta logada, o usuário deste aparelho (81101) ou o colaborador marcado "Este sou eu". Nunca escrever nome de pessoa aqui.
function nomeUsuario(){
  const us = window.vTrocarUsuario && usuarioAtual(); if(us) return chamarDe(us);
  const u = SY.sessao && SY.sessao.user, m = u && SY.membros.find(x=>x.user_id===u.id), c = !u && eu();
  return String(u ? (u.user_metadata && u.user_metadata.nome) || (m && m.nome) || '' : (c && c.nome) || '').trim().split(/\s+/)[0];
}
function painelApp(){
  const h0 = new Date().getHours(), sauda = h0<12?'Bom dia':h0<18?'Boa tarde':'Boa noite', av = avisosApp(), ab = ui.paAv && av.length>1;
  let h = '<div class="pa"><img class="pa-logo" src="marca-topo.webp" width="476" height="120" alt="MeuIAgro"><div class="pa-topo"><div class="pa-oi"><h1>'+sauda+(nomeUsuario()?', '+esc(nomeUsuario()):'')+'!</h1></div><button type="button" class="pa-quem" onclick="A.barraMenu()" aria-label="Você está como '+esc(PERFIL_NOME[ui.perfil])+'. Tocar para trocar">'+({tecnico:'Campo',agronomo:'Agrônomo',gestor:'Gestor'})[ui.perfil]+'</button></div>'+nomeApp();
  if(ui.perfil==='gestor') h += '<button type="button" class="pa-saldo" onclick="A.pg(\'41301\')"><span>Saldo hoje</span><b>'+brl(saldoHoje())+'</b></button>';
  const linha = a => '<button type="button" class="pa-av" onclick="'+esc('A.pg(\''+a[2]+'\','+JSON.stringify(a[3]||{})+')')+'"><i class="'+a[0]+'" aria-hidden="true"></i><span>'+esc(a[1])+'</span><span aria-hidden="true">›</span></button>';
  if(av.length) h += '<section class="pa-avs" aria-label="Avisos">'+(ab?av:av.slice(0,1)).map(linha).join('')+(av.length>1?'<button type="button" class="pa-mais" aria-expanded="'+!!ab+'" onclick="A.paAvisos()">'+(ab?'Mostrar menos':'Ver mais '+(av.length-1)+(av.length===2?' aviso':' avisos'))+'</button>':'')+'</section>';
  return h+'<div class="pa-g">'+cartoesApp().map(c=>'<button type="button" onclick="'+esc(c[2])+'"'+(c[3]?' aria-label="'+esc(c[0])+', '+c[3]+(c[3]===1?' pendência':' pendências')+'"':'')+'><span class="ic">'+ICO(c[1])+(c[3]?'<em>'+c[3]+'</em>':'')+'</span><b>'+c[0]+'</b></button>').join('')+'</div></div>';
}
{ const _ini = vInicio; vInicio = function(){
  const h = _ini(); if(!modoApp()) return h;
  const i = h.indexOf('<h1 class="sr">');   // o letreiro "Hoje no agro" e o pedido de localização vêm antes e ficam
  return (i>0 ? h.slice(0,i) : '')+painelApp(); }; }

// ================= Menu curto =================
const MENU_APP = [
  ['Lançado', [['21201','Abastecimentos'],['12203','Insumos usados'],['13201','Colheitas'],['12201','Ordens de serviço'],['01201','Minha agenda']]],
  ['Consultar', [['31202','Estoque'],['21202','Revisões das máquinas'],['21203','Quebras e consertos'],['21301','Painel de máquinas'],['14305','Mapa de calor'],['32302','Termômetro dos insumos'],['11306','Histórico do clima'],['11301','Chuva'],['71301','Lucro por talhão','gestor'],['41201','Contas a pagar','gestor'],['32202','Aprovar compras','gestor'],['32204','Cotações','gestor']]]
];
{ const _side = renderSide; renderSide = function(){
  _side(); const s = $('side'), app = modoApp(); document.body.classList.toggle('modo-app', app);
  if(!telaCel.matches) return;
  if(!app){ s.insertAdjacentHTML('beforeend','<div class="ma-troca"><button class="btn" onclick="A.modo(false)">Voltar ao app simples</button></div>'); return; }
  const guarda = [...s.querySelectorAll('.home-item,.ia-item,.conta-item,.instalar')];
  s.innerHTML = '<div class="ma-perfil" role="group" aria-label="Quem está usando">'+[['tecnico','Campo'],['agronomo','Agrônomo'],['gestor','Gestor']].map(x=>'<button type="button" class="'+(ui.perfil===x[0]?'on':'')+'" aria-pressed="'+(ui.perfil===x[0])+'" onclick="A.perfil(\''+x[0]+'\')">'+x[1]+'</button>').join('')+'</div><div id="maTopo"></div>'+MENU_APP.map(g=>'<h4>'+g[0]+'</h4><div class="sub">'+g[1].filter(x=>(!x[2]||x[2]===ui.perfil) && page(x[0])).map(x=>'<a href="#p'+x[0]+'" class="item'+(ui.route==='p'+x[0]?' on':'')+'" onclick="event.preventDefault();A.pg(\''+x[0]+'\')"><span>'+x[1]+'</span></a>').join('')+'</div>').join('')+
    '<div class="ma-troca"><button class="btn" onclick="A.modo(true)">Abrir o sistema completo</button><p>Cadastros, relatórios e configurações. No computador é mais confortável.</p></div>';
  guarda.forEach(e => (e.classList.contains('instalar') ? s : $('maTopo')).appendChild(e)); }; }
const trocouTela = () => { A.toggleSide(false); render(); };
if(telaCel.addEventListener) telaCel.addEventListener('change', trocouTela); else telaCel.addListener(trocouTela);

// ================= Registro final das páginas novas =================
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
ui.route = /^(assistente|conta)$/.test(ui.route) ? ui.route : parseRoute(location.hash);
if(ui.route[0]==='p' && page(curPg()).crud && !(ui.crud && ui.crud.ent===page(curPg()).crud)) ui.crud = {ent:page(curPg()).crud, edit:null, draft:null, q:'', err:''};
render();
