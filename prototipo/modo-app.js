// =====================================================================
// MeuIAgro — MODO APP (celular)
// No celular o MeuIAgro é para lançar e olhar rápido: painel no Início,
// lançamentos grandes e um menu curto. O sistema inteiro fica na web.
// Quem só tem celular não perde nada: "Abrir o sistema completo" no menu
// traz de volta o menu com todas as gestões (a escolha fica no aparelho).
//
// Só muda a tela estreita (até 900 px); no computador nada muda.
// Preferências do aparelho, fora do S: meuiagro-modo e meuiagro-perfil.
// Carregado por último.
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

// ================= Painel do Início =================
function painelApp(){
  const h0 = new Date().getHours(), sauda = h0<12?'Bom dia':h0<18?'Boa tarde':'Boa noite', av = avisosApp(), {l} = resultados();
  const n = st => l.filter(r=>r.st===st).length, ruins = l.filter(r=>r.st==='vermelho').sort((a,b)=>a.lucroHa-b.lucroHa).slice(0,3);
  let h = '<div class="pa"><h1 class="pa-oi">'+sauda+'!</h1><div class="pa-perfil" role="group" aria-label="Quem está usando">'+[['tecnico','Campo'],['agronomo','Agrônomo'],['gestor','Gestor']].map(x=>'<button type="button" class="'+(ui.perfil===x[0]?'on':'')+'" aria-pressed="'+(ui.perfil===x[0])+'" onclick="A.perfil(\''+x[0]+'\')">'+x[1]+'</button>').join('')+'</div>';
  h += '<div class="pa-lanca">'+LANCAR.slice(0,3).map((x,i)=>'<button type="button" onclick="A.barraIr('+i+')">'+ICO(x[3])+'<b>'+x[1]+'</b></button>').join('')+'<button type="button" onclick="A.barraLancar()">'+ICO('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>')+'<b>Ver todos</b></button></div>';
  if(av.length) h += '<section class="pa-sec"><h2>Precisa de atenção</h2>'+av.slice(0,6).map(a=>'<button type="button" class="pa-av '+a[0]+'" onclick="'+esc('A.pg(\''+a[2]+'\','+JSON.stringify(a[3]||{})+')')+'"><span>'+esc(a[1])+'</span><span aria-hidden="true">›</span></button>').join('')+'</section>';
  h += '<section class="pa-sec"><h2>Indicadores</h2><div class="pa-ind"><button type="button" onclick="A.pg(\'21301\')">'+desMaq('trator')+'<b>Máquinas</b></button><button type="button" onclick="A.pg(\'14305\',{camada:\'pragas\'})"><i class="pa-calor" aria-hidden="true"></i><b>Mapa de calor</b></button>'+(() => { const M = mercadoIns(), rs = ADUBOS.map(a=>leitura(M,a,moedas()[0])); return '<button type="button" class="pa-ins" onclick="A.pg(\'32302\')"><b>Mercado de Insumos</b><span>'+rs.map(r=>'<i class="'+r.nv+'"><u>'+r.a.letra+'</u>'+NV_INS[r.nv]+'</i>').join('')+'</span></button>'; })()+'</div><button type="button" class="pa-lin" onclick="A.pg(\'01302\')"><span>Ver todos e abrir no computador</span><span aria-hidden="true">›</span></button></section>';
  if(ui.perfil==='gestor'){
    const sem = t => S.titulos.filter(x=>x.tipo===t && !x.baixa && diasAte(x.venc)>=0 && diasAte(x.venc)<=7);
    h += '<section class="pa-sec"><h2>Dinheiro</h2><div class="pa-din"><button type="button" class="tot" onclick="A.pg(\'41301\')"><span>Saldo hoje</span><b>'+brl(saldoHoje())+'</b></button><button type="button" onclick="A.pg(\'41201\')"><span>A pagar em 7 dias</span><b>'+brl0(somaVal(sem('pagar')))+'</b></button><button type="button" onclick="A.pg(\'41202\')"><span>A receber em 7 dias</span><b>'+brl0(somaVal(sem('receber')))+'</b></button></div></section>';
    h += '<section class="pa-sec"><h2>Talhões colhidos</h2><div class="pa-tal">'+[['verde','Lucro'],['amarelo','Apertado'],['vermelho','Prejuízo']].map(x=>'<button type="button" class="'+x[0]+'" onclick="A.pg(\'71301\',{st:\''+x[0]+'\'})"><b>'+n(x[0])+'</b><span>'+x[1]+'</span></button>').join('')+'</div>'+ruins.map(r=>'<button type="button" class="pa-lin" onclick="A.pg(\'71301\',{id:\''+r.t.id+'\'})"><span>'+esc(r.t.nome)+(motivoCurto(r,l)?'<small>'+esc(motivoCurto(r,l).replace(/ \(.*$/,''))+'</small>':'')+'</span><b class="neg">'+brl0(r.lucroHa)+'/ha</b></button>').join('')+'</section>';
  } else {
    const os = S.os.filter(o=>['Aprovada','Em execução'].includes(o.status)), hj = [['abastecimento','abast'],['uso de insumo','usos'],['colheita','colheitas']].map(x=>S[x[1]].filter(a=>a.data===today()).length).reduce((a,b)=>a+b,0);
    h += '<section class="pa-sec"><h2>Hoje no campo</h2><button type="button" class="pa-lin" onclick="A.pg(\'12201\')"><span>Serviços liberados para fazer</span><b>'+os.length+'</b></button><button type="button" class="pa-lin" onclick="A.barraLancar()"><span>Lançamentos feitos hoje</span><b>'+hj+'</b></button></section>';
  }
  return h+'</div>';
}
{ const _ini = vInicio; vInicio = function(){
  const h = _ini(); if(!modoApp()) return h;
  const i = h.indexOf('<h1 class="sr">');   // o letreiro "Hoje no agro" e o pedido de localização vêm antes e ficam
  return (i>0 ? h.slice(0,i) : '')+painelApp(); }; }

// ================= Menu curto =================
const MENU_APP = [
  ['Lançado', [['21201','Abastecimentos'],['12203','Insumos usados'],['13201','Colheitas'],['12201','Ordens de serviço'],['01201','Minha agenda']]],
  ['Consultar', [['31202','Estoque'],['21202','Revisões das máquinas'],['21203','Quebras e consertos'],['21301','Painel de máquinas'],['14305','Mapa de calor'],['32302','Termômetro dos insumos'],['11301','Chuva'],['71301','Lucro por talhão','gestor'],['41201','Contas a pagar','gestor'],['32202','Aprovar compras','gestor'],['32204','Cotações','gestor']]]
];
{ const _side = renderSide; renderSide = function(){
  _side(); const s = $('side'), app = modoApp(); document.body.classList.toggle('modo-app', app);
  if(!telaCel.matches) return;
  if(!app){ s.insertAdjacentHTML('beforeend','<div class="ma-troca"><button class="btn" onclick="A.modo(false)">Voltar ao app simples</button></div>'); return; }
  const guarda = [...s.querySelectorAll('.home-item,.ia-item,.conta-item,.instalar')];
  s.innerHTML = '<div id="maTopo"></div>'+MENU_APP.map(g=>'<h4>'+g[0]+'</h4><div class="sub">'+g[1].filter(x=>(!x[2]||x[2]===ui.perfil) && page(x[0])).map(x=>'<a href="#p'+x[0]+'" class="item'+(ui.route==='p'+x[0]?' on':'')+'" onclick="event.preventDefault();A.pg(\''+x[0]+'\')"><span>'+x[1]+'</span></a>').join('')+'</div>').join('')+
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
