// =====================================================================
// MeuIAGRO — CONTROLE DE ANÁLISES (módulo 14, Gestão Agrícola)
// As telas da análise de pragas continuam no app.js; aqui ficam o painel
// do módulo e o contador do menu.
//
//   Manutenções  14101 Espécies de pragas · 14102 Recomendações técnicas
//                14103 Responsáveis técnicos · 14104 Atualização pelo Agrofit
//   Processos    14201 Apontamento de análise de pragas
//   Relatórios   14301 Análises de pragas · 14302 Espécies de pragas por cultura
// =====================================================================

const anAguardando = () => S.analises.filter(a => a.status==='Aguardando recomendação');
const pendTecnicas = () => S.pragas.filter(p=>p.st==='pendente').length + S.recs.filter(r=>r.st==='pendente').length;

Object.assign(MODCOUNT, {'14': () => anAguardando().length});

{ const _home = vModHome;
  vModHome = function(mod){
    const base = _home(mod);
    if(mod!=='14') return base;
    const ult30 = S.analises.filter(a => a.data >= isoPlus(today(), -30));
    const nivel = ult30.filter(a => { const p = praga(a.pragaId); return p && a.indice >= p.nc; });
    const ag = anAguardando(), osPend = pend(), pt = pendTecnicas();
    const recentes = S.analises.slice().sort((a,b)=>a.data<b.data?1:-1).slice(0,5);
    const top = '<div class="painel"><div class="grid4">'+
      '<button class="atalho" onclick="A.novaAnalise()"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/><path d="M11 8v6M8 11h6"/></svg><b>Nova análise</b><small>pragas no talhão, com foto</small></button>'+
      '<a class="card mini'+(ag.length?' alerta-warn':'')+'" href="#p14201" onclick="event.preventDefault();A.pg(\'14201\')"><span>Aguardando recomendação</span><b>'+ag.length+'</b><small>análise(s) sem decisão</small></a>'+
      '<a class="card mini'+(nivel.length?' alerta-red':'')+'" href="#p14301" onclick="event.preventDefault();A.pg(\'14301\')"><span>Nível de controle · 30 dias</span><b>'+nivel.length+' de '+ult30.length+'</b><small>análises que atingiram o nível</small></a>'+
      '<a class="card mini'+(osPend?' alerta-warn':'')+'" href="#p12202" onclick="event.preventDefault();A.pg(\'12202\')"><span>OS aguardando o agrônomo</span><b>'+osPend+'</b><small>em Tratos e Serviços (12202)</small></a></div>'+
      (pt?'<a class="alerta" href="#p14104" onclick="event.preventDefault();A.pg(\'14104\')"><span><b>'+pt+' cadastro(s) técnico(s) pendente(s)</b> · espécies ou recomendações aguardando aprovação do agrônomo</span><span aria-hidden="true">›</span></a>':'')+
      '<div class="card" style="margin-top:14px"><h2 style="font-size:17px;margin-bottom:6px">Últimas análises</h2>'+
      (recentes.length ? recentes.map(a => { const p = praga(a.pragaId)||{nome:'—'}; return '<button class="venc-l" onclick="A.pg(\'14201\',{view:\'analise\',id:'+a.id+'})"><span><b>'+code('AN',a.id)+' · '+esc(a.talhoes.map(x=>(tal(x)||{}).nome).join(', '))+'</b><br><span class="mut">'+dbr(a.data)+' · '+esc(p.nome)+'</span></span><span class="n">'+nivel_(a)+'<br>'+statusBadge(a.status)+'</span></button>'; }).join('') : '<p class="mut" style="margin:0">Nenhuma análise ainda.</p>')+
      '</div></div>';
    return base.replace('<div class="idx">', top+'<div class="idx">');
  };
}
const nivel_ = a => nivel(a);

ui.route = parseRoute(location.hash);
render();
