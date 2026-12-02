// =====================================================================
// MeuIAgro — BARRA DE BAIXO NO CELULAR
// Início · Lançar · Assistente · Menu, sempre à mão do polegar.
// "Lançar" abre os apontamentos de campo em 2 toques (antes eram 4 ou 5
// pelo menu). Só aparece em telas estreitas (celular); no computador nada muda.
// =====================================================================

const LANCAR = [
  ['11201', 'Plantio', 'área plantada do dia', '<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-3-6-8-6 0 3 3 6 8 6z"/>', {novo:true}],
  ['11203', 'Chuva e clima', 'pluviômetro ou estação', '<path d="M7 16a4 4 0 0 1-.9-7.9A6 6 0 0 1 17.7 7 4.5 4.5 0 0 1 17.5 16"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/>', {}],
  ['14201', 'Análise de pragas', 'contagem no talhão', '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', 'analise'],
  ['11202', 'Qualidade do plantio', 'medir em pontos', '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>', {novo:true}],
  ['11204', 'Transporte de muda', 'viagem até o talhão', '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>', {novo:true}],
  ['14202', 'Coleta de solo', '0–20 e 20–40 cm', '<path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 17c2 2 4 3 8 3s6-1 8-3"/>', {coleta:true}],
  ['14203', 'Coleta foliar', 'folha indicada', '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l7-7"/>', {coleta:true}],
  ['12201', 'Ordens de serviço', 'executar e concluir', '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', {}],
  ['32201', 'Compra', 'nova ordem de compra', '<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>', {novo:true}],
  ['41201', 'Pagar uma conta', 'baixa de parcela', '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>', {}]
];
Object.assign(ui, {lancar:false});
Object.assign(A, {
  barraLancar(){ ui.lancar = !ui.lancar; desenharBarra(); },
  barraIr(i){
    const [pg, , , , opts] = LANCAR[i];
    ui.lancar = false; desenharBarra();
    if(opts==='analise') return A.novaAnalise();
    A.pg(pg, opts);
  },
  barraMenu(){ ui.lancar = false; desenharBarra(); A.toggleSide(true); }
});
const ICO = p => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
function desenharBarra(){
  let b = document.getElementById('barraCel');
  if(!b){ document.body.insertAdjacentHTML('beforeend', '<div id="lancarFundo" class="lancar-fundo" hidden onclick="A.barraLancar()"></div><div id="lancarFolha" class="lancar-folha" hidden role="dialog" aria-label="O que você quer lançar?"></div><nav id="barraCel" class="barra-cel" aria-label="Atalhos"></nav>'); b = document.getElementById('barraCel'); }
  const r = ui.route, emCampo = r[0]==='p' && LANCAR.some(x => 'p'+x[0]===r);
  const item = (on, onc, ico, txt, extra) => '<button type="button" class="'+(on?'on':'')+'" onclick="'+onc+'" '+(extra||'')+'>'+ICO(ico)+'<span>'+txt+'</span></button>';
  b.innerHTML =
    item(r==='inicio', "A.go('inicio')", '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', 'Início')+
    item(ui.lancar || emCampo, 'A.barraLancar()', '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', 'Lançar', 'aria-expanded="'+ui.lancar+'"')+
    item(r==='assistente', 'A.iaAbrir()', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 'Assistente')+
    item(false, 'A.barraMenu()', '<path d="M4 7h16M4 12h16M4 17h16"/>', 'Menu');
  const f = document.getElementById('lancarFolha'), fundo = document.getElementById('lancarFundo');
  f.hidden = fundo.hidden = !ui.lancar;
  if(ui.lancar) f.innerHTML = '<div class="lf-topo"><b>O que você quer lançar?</b><button type="button" class="btn sm" onclick="A.barraLancar()">Fechar</button></div><div class="lf-grade">'+
    LANCAR.map((x, i) => '<button type="button" onclick="A.barraIr('+i+')">'+ICO(x[3])+'<b>'+x[1]+'</b><small>'+x[2]+'</small></button>').join('')+'</div>';
}
{ const _render = render; render = function(){ _render(); desenharBarra(); }; }
document.addEventListener('keydown', e => { if(e.key==='Escape' && ui.lancar){ ui.lancar = false; desenharBarra(); } });
desenharBarra();
