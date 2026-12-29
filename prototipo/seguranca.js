// =====================================================================
// MeuIAgro — GESTÃO DE SEGURANÇA (gestão 8, módulo 81)
//   81101 Usuários: nome, como quer ser chamado, perfil e situação
//   81102 Perfis de acesso: o que cada perfil abre em cada gestão
//   81201 Trocar usuário deste aparelho
//
// Dois modos:
//   * no app (podeSync): os usuários são os membros da empresa no banco. Login com
//     senha em Conta (sync.js); quem confere o acesso é o banco (supabase/schema.sql).
//     Sem conta, o app fica aberto só com a demonstração.
//   * na prévia do claude.ai: cadastro só no aparelho (`usuarios`, `acessos`, em
//     SO_LOCAL), sem senha. Organiza as telas, não é tranca.
// O gestor pode "ver como" outro perfil.
// Carregado por último, depois do modo-app.js.
// =====================================================================

SO_LOCAL.push('usuarios', 'acessos');
const PERFIS_SG = [['gestor','Gestor / proprietário'],['agronomo','Agrônomo responsável'],['tecnico','Técnico de campo']];
const NIVEIS_SG = [['tudo','Tudo'],['lancar','Só lançar'],['nao','Sem acesso']];
// Gestões que o gestor regula para os outros perfis (Segurança é só do gestor)
const REGULADAS = GESTOES.filter(g => g.g!=='0').map(g => [g.g, g.nome]);
const acessosPadrao = () => ({agronomo:{'4':'nao'}, tecnico:{'4':'nao','7':'lancar'}});

{ const _seed = seedDemo; seedDemo = function(){ const d = _seed(); d.usuarios = (S && S.usuarios) || []; d.acessos = (S && S.acessos) || acessosPadrao(); return d; }; }
if(!Array.isArray(S.usuarios) || !S.acessos){ S.usuarios = S.usuarios || []; S.acessos = S.acessos || acessosPadrao(); save(); }

// ================= Quem está usando e o que pode =================
const ativosSG = () => S.usuarios.filter(u => u.ativo!==false);
const comConta = () => !!SY.membro;
const abertoSG = () => !comConta() && (podeSync() || !S.usuarios.length);
const acessosSG = () => comConta() ? SY.membro.acessos : S.acessos;
const usuarioAtual = () => comConta() ? {id:SY.membro.user, nome:SY.membro.nome, apelido:String(SY.membro.nome||'').trim().split(/\s+/)[0], perfil:SY.membro.perfil} : podeSync() ? null : ativosSG().find(u => u.id===lerPref('meuiagro-usuario')) || null;
const chamarDe = u => String(u.apelido || u.nome || '').trim();
const ehGestorSG = () => abertoSG() || (usuarioAtual() || {}).perfil==='gestor';
const nivelSG = (perfil, g) => perfil==='gestor' ? 'tudo' : ((acessosSG()[perfil] || {})[g] || 'tudo');
// Páginas que fazem conta com dados de outras gestões: sem elas o número sairia errado
const PRECISA = {'71301':['1','2','3','4'], '32203':['4']};
function pode(pg){
  if(abertoSG()) return true;
  if(pg==='81201') return true;
  if(!usuarioAtual()) return false;
  if(pg[0]==='8') return ehGestorSG();
  if((PRECISA[pg] || []).some(g => nivelSG(ui.perfil, g)==='nao')) return false;
  const n = nivelSG(ui.perfil, pg[0]);
  return n==='tudo' || (n==='lancar' && pg[2]==='2');
}
function usarUsuario(u){ gravarPref('meuiagro-usuario', u.id); gravarPref('meuiagro-perfil', u.perfil); ui.perfil = u.perfil; ui.chat = []; }
function acertarPerfil(){ const u = usuarioAtual(); if(u && u.perfil!=='gestor') ui.perfil = u.perfil; }
{ const _p = A.perfil; A.perfil = function(v){ if(!ehGestorSG()) return render(); return _p.call(A, v); }; }

// ================= Páginas =================
GESTOES.push({g:'8', id:'seguranca', nome:'Gestão de Segurança', mods:[{id:'81', n:'Usuários e acesso'}]});
PAGES.push({pg:'81101', n:'Usuários', crud:'usuarios'}, {pg:'81102', n:'Perfis de acesso', view:'vPerfisAcesso'}, {pg:'81103', n:'Cópia de segurança', view:'vCopia'}, {pg:'81201', n:'Trocar usuário', view:'vTrocarUsuario'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
MENU_APP.push(['Segurança', [['81101','Usuários','gestor'],['81102','Perfis de acesso','gestor'],['81103','Cópia de segurança','gestor'],['81201','Trocar usuário']]]);

const outroGestor = id => ativosSG().some(u => u.id!==id && u.perfil==='gestor');
CRUD.usuarios = {title:'Usuário', label:o=>o.nome, cols:['nome','apelido','perfil','ativo'], fields:[
  {k:'nome', l:'Nome completo', t:'text', req:true, wide:true, ph:'Ex.: João da Silva'},
  {k:'apelido', l:'Como quer ser chamado', t:'text', h:'Aparece no Início', ph:'Ex.: João'},
  {k:'perfil', l:'Perfil de acesso', t:'opt', req:true, opts:PERFIS_SG},
  {k:'ativo', l:'Ativo', t:'bool', def:true}
],
  validar:(d, edit) => {
    const n = semAcento(d.nome).trim();
    if(S.usuarios.some(u => u.id!==edit && semAcento(u.nome).trim()===n)) return 'Já existe um usuário com este nome.';
    if(!(d.perfil==='gestor' && d.ativo!==false) && !outroGestor(edit)) return S.usuarios.length ? 'Precisa ficar pelo menos um gestor ativo.' : 'O primeiro usuário precisa ser gestor e estar ativo: é ele que libera os outros.';
    if(d.ativo===false && edit===lerPref('meuiagro-usuario')) return 'Você está usando este usuário agora. Troque de usuário antes de desativar.';
    return '';
  },
  before:(d) => { d.nome = String(d.nome).trim(); d.apelido = String(d.apelido||'').trim() || d.nome.split(/\s+/)[0]; },
  after:(d) => {
    const u = usuarioAtual();
    if(S.usuarios.length===1 && !u){ usarUsuario(d); ui.sgPrimeiro = true; }
    else if(u && u.id===d.id) usarUsuario(d);
  }
};
REFS_EXTRA.usuarios = [];
{ const _novo = A.cNovo; A.cNovo = function(){ _novo.call(A); if(ui.crud && ui.crud.ent==='usuarios' && !S.usuarios.length){ ui.crud.draft.perfil = 'gestor'; render(); } }; }
{ const _salvar = A.cSave; A.cSave = function(){ _salvar.call(A); if(ui.sgPrimeiro){ ui.sgPrimeiro = false; A.go('inicio'); } }; }
{ const _go = A.go; A.go = function(r, o){ ui.mb = null; return _go.call(A, r, o); }; }
{ const _del = A.cDel; A.cDel = function(){
  const c = ui.crud;
  if(c && c.ent==='usuarios' && S.usuarios.length>1){
    const e = c.edit===lerPref('meuiagro-usuario') ? 'Você está usando este usuário agora. Troque de usuário antes de excluir.' : !outroGestor(c.edit) ? 'Precisa ficar pelo menos um gestor ativo.' : '';
    if(e){ c.err = e; return render(); }
  }
  return _del.call(A);
}; }

Object.assign(A, {
  sgCadastrar(){ A.toggleSide(false); if(podeSync()){ ui.conta.modo = 'entrar'; return A.go('conta'); } A.pg('81101'); A.cNovo(); },
  mbAbrir(id){ const m = SY.membros.find(x => x.user_id===id); ui.mb = {id, nome:m.nome||'', perfil:m.perfil, ativo:m.ativo, err:''}; render(); window.scrollTo(0,0); },
  mbSet(k, v){ ui.mb[k] = v; },
  mbFechar(){ ui.mb = null; render(); },
  async mbSalvar(liberar){
    const m = ui.mb; if(!m || m.ocupado) return;
    if(!String(m.nome).trim()){ m.err = 'Digite o nome.'; return render(); }
    m.ocupado = true; m.err = ''; render();
    const {error} = await SY.cli.rpc('definir_membro', {p_empresa:SY.empresa.id, p_user:m.id, p_nome:m.nome.trim(), p_perfil:m.perfil, p_ativo:liberar || m.ativo});
    if(error){ m.ocupado = false; m.err = msgErro(error); return render(); }
    ui.sgMsg = 'Usuário salvo.'; ui.mb = null; await ciclo(); render();
  },
  async mbCodigo(){ const {data, error} = await SY.cli.rpc('novo_codigo_convite', {p_empresa:SY.empresa.id}); ui.sgMsg = error ? msgErro(error) : 'Código novo gerado. O antigo não vale mais.'; if(!error) SY.empresa.codigo_convite = data; render(); },
  sgUsar(id){ const u = ativosSG().find(x => x.id===id); if(!u) return; usarUsuario(u); A.go('inicio'); },
  async sgNivel(perfil, g, v){
    if(!ehGestorSG()) return;
    if(comConta()){
      const {error} = await SY.cli.rpc('definir_acesso', {p_empresa:SY.empresa.id, p_perfil:perfil, p_gestao:g, p_nivel:v});
      if(!error) SY.membro.acessos[perfil] = Object.assign({}, SY.membro.acessos[perfil], {[g]:v}), guardarMembro();
      ui.sgMsg = error ? 'Não salvou: '+msgErro(error) : 'Acesso salvo.'; return render();
    }
    S.acessos[perfil] = Object.assign({}, S.acessos[perfil], {[g]:v}); save(); ui.sgMsg = 'Acesso salvo.'; render(); }
});

const avisoSenha = () => '<div class="note n-warn" style="margin-bottom:14px">Ainda não há senha: qualquer pessoa com este aparelho na mão pode trocar de usuário. O cadastro vale só neste aparelho até o login ser ligado.</div>';
{ const _form = vCrudForm; vCrudForm = function(P){ const h = _form(P); return ui.crud.ent==='usuarios' && !S.usuarios.length ? h.replace('<div class="card stack">', '<div class="note n-info" style="margin-bottom:14px">Este é o primeiro usuário, o seu. Ele entra como gestor e pode cadastrar os outros.</div><div class="card stack">') : h; }; }
{ const _lista = vCrud; vCrud = function(P){ if(ui.crud.ent==='usuarios' && podeSync()) return vMembros(P); const h = _lista(P); return ui.crud.ent==='usuarios' && !ui.crud.edit ? h.replace('<div class="card">', avisoSenha()+'<div class="card">') : h; }; }

const avisoSG = () => { const m = ui.sgMsg; ui.sgMsg = ''; return m ? '<div class="note n-ok" role="status" style="margin-bottom:14px">'+esc(m)+'</div>' : ''; };
function vMembros(P){
  if(!comConta()) return pageHead(P, 'Cada pessoa entra com o próprio e-mail e senha.')+'<div class="card stack"><p style="margin:0">Entre com a sua conta ou crie uma. Quem cria a empresa vira o gestor.</p><button class="btn pri" style="align-self:flex-start" onclick="A.go(\'conta\')">Entrar ou criar conta</button></div>';
  const m = ui.mb, e = SY.empresa;
  if(m){
    const dono = (SY.membros.find(x => x.user_id===m.id) || {}).papel==='dono', dis = m.ocupado ? 'disabled' : '';
    return subCrumb(P, 'Editar')+'<div class="head"><div><h1>'+esc(m.nome || 'Usuário')+'</h1></div><button class="btn" onclick="A.mbFechar()">Voltar</button></div><div class="card stack">'+(m.err?'<div class="note n-red" role="alert">'+esc(m.err)+'</div>':'')+
      '<label class="f" for="mbNome"><span>Nome</span><input id="mbNome" class="i" maxlength="120" value="'+esc(m.nome)+'" oninput="A.mbSet(\'nome\',this.value)"></label>'+
      (dono ? '<p class="mut" style="margin:0">É o dono da empresa: sempre gestor e sempre ativo.</p>' :
        '<label class="f" for="mbPerfil"><span>Perfil de acesso</span><select id="mbPerfil" class="i" onchange="A.mbSet(\'perfil\',this.value)">'+PERFIS_SG.map(x => '<option value="'+x[0]+'" '+(m.perfil===x[0]?'selected':'')+'>'+x[1]+'</option>').join('')+'</select></label>'+
        '<label class="f" style="flex-direction:row;align-items:center;gap:10px;min-height:44px"><input type="checkbox" style="width:22px;height:22px;accent-color:var(--g)" '+(m.ativo?'checked':'')+' onchange="A.mbSet(\'ativo\',this.checked)">Liberado para usar</label>')+
      '<div class="row"><button class="btn pri" '+dis+' onclick="A.mbSalvar()">Salvar</button></div></div>';
  }
  const convite = 'Você foi convidado para o MeuIAgro da '+e.nome+'.\n1) Abra '+location.origin+location.pathname+'\n2) Menu → Conta → Criar conta\n3) Em "Fui convidado", digite o código: *'+(e.codigo_convite||'')+'*\nDepois me avise para eu liberar você.';
  const espera = SY.membros.filter(x => !x.ativo).length;
  return pageHead(P, 'Quem entra na '+esc(e.nome)+' e com qual perfil.')+avisoSG()+(espera?'<div class="note n-warn" style="margin-bottom:14px">'+espera+(espera===1?' pessoa sem acesso':' pessoas sem acesso')+'. Toque no nome para liberar e escolher o perfil.</div>':'')+
    '<div class="stack" style="margin-bottom:14px">'+SY.membros.map(x => '<button type="button" class="opcao" onclick="A.mbAbrir(\''+esc(x.user_id)+'\')"><b>'+esc(x.nome || '(sem nome)')+(x.user_id===SY.membro.user?' (você)':'')+'</b><small>'+(x.ativo ? esc(PERFIL_NOME[x.perfil])+(x.papel==='dono'?' · dono':'') : 'Sem acesso')+'</small></button>').join('')+'</div>'+
    '<div class="card stack"><h2 style="font-size:18px">Convidar</h2><p class="mut" style="margin:0">A pessoa cria a conta dela e digita este código. Ela só vê os dados depois que você liberar.</p><div class="codigo-convite">'+esc(e.codigo_convite||'—')+'</div><div class="row"><a class="btn whats" href="https://wa.me/?text='+encodeURIComponent(convite)+'" target="_blank" rel="noopener">'+ICO_WHATS+'Convidar pelo WhatsApp</a><button class="btn" onclick="A.mbCodigo()">Gerar código novo</button></div></div>';
}
window.vPerfisAcesso = function(P){
  if(podeSync() && !comConta()) return vMembros(P);
  const ok = avisoSG();
  return pageHead(P, 'Escolha o que cada perfil abre em cada gestão. O gestor sempre abre tudo.') + ok +
    '<p class="mut" style="margin:0 0 14px"><b>Só lançar</b> abre os lançamentos, sem os cadastros e os relatórios. O lucro por talhão usa as contas a pagar, e a nota fiscal gera uma conta: os dois precisam de acesso à Gestão Financeira.</p><div class="grid2" style="align-items:start">'+
    PERFIS_SG.filter(p => p[0]!=='gestor').map(p => '<div class="card stack"><h2 style="font-size:18px">'+p[1]+'</h2>'+REGULADAS.map(([g,n]) => {
      const id = 'sg_'+p[0]+g, v = nivelSG(p[0], g);
      return '<label class="f" for="'+id+'"><span>'+esc(n)+'</span><select id="'+id+'" class="i" onchange="A.sgNivel(\''+p[0]+'\',\''+g+'\',this.value)">'+NIVEIS_SG.map(x => '<option value="'+x[0]+'" '+(v===x[0]?'selected':'')+'>'+x[1]+'</option>').join('')+'</select></label>';
    }).join('')+'</div>').join('')+'</div>';
};
window.vTrocarUsuario = function(P){
  if(podeSync()) return pageHead(P, 'Cada pessoa usa a própria conta.')+'<div class="card stack"><p style="margin:0">Para outra pessoa usar este aparelho, saia da sua conta e ela entra com a dela.</p><button class="btn pri" style="align-self:flex-start" onclick="A.go(\'conta\')">Abrir Conta</button></div>';
  const at = usuarioAtual(), l = ativosSG();
  if(!l.length) return pageHead(P, 'Ninguém foi cadastrado ainda.') + '<button class="btn pri" onclick="A.sgCadastrar()">Fazer meu cadastro</button>';
  return pageHead(P, 'Quem está usando este aparelho agora?') + avisoSenha() + '<div class="stack">'+l.map(u => {
    const on = at && at.id===u.id;
    return '<button type="button" class="opcao'+(on?' on':'')+'" aria-pressed="'+!!on+'" onclick="A.sgUsar(\''+esc(u.id)+'\')"><b>'+esc(u.nome)+'</b><small>'+esc(PERFIL_NOME[u.perfil])+(on?' · usando agora':'')+'</small></button>';
  }).join('')+'</div>';
};
// Cópia de segurança: arquivo com os dados que este aparelho tem agora
window.vCopia = function(P){
  const n = Object.keys(S).reduce((t,k) => t + (Array.isArray(S[k]) ? S[k].length : 0), 0), u = lerPref('meuiagro-copia');
  return pageHead(P, 'Guarde um arquivo com todos os dados, fora do sistema.')+avisoSG()+'<div class="card stack" style="max-width:620px"><p style="margin:0">O arquivo leva <b>'+fmt(n,0)+' registros</b>'+(comConta() ? ' da '+esc(SY.empresa ? SY.empresa.nome : 'empresa') : ' de demonstração')+'. Baixe uma vez por semana e guarde no computador ou no Google Drive.</p>'+
    (comConta() && SY.status!=='ok' ? '<div class="note n-warn">Este aparelho não está sincronizado agora. Conecte à internet antes, para a cópia sair completa.</div>' : '')+
    '<p class="mut" style="margin:0">Última cópia neste aparelho: '+(u ? dbr(u) : 'nenhuma')+'. O arquivo tem dados da empresa: não mande para qualquer pessoa. Para usar a cópia e recuperar os dados, fale com o suporte do MeuIAgro.</p><button class="btn pri" style="align-self:flex-start" onclick="A.sgCopia()">Baixar cópia</button></div>';
};
A.sgCopia = async function(){
  if(!ehGestorSG()) return;
  if(comConta() && navigator.onLine) await ciclo();
  const d = {}; Object.keys(S).forEach(k => { if(!SO_LOCAL.includes(k)) d[k] = S[k]; });
  const b = new Blob([JSON.stringify({sistema:'MeuIAgro', formato:1, empresa:(SY.empresa && SY.empresa.nome) || 'demonstração', feitaEm:new Date().toISOString(), dados:d})], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'MeuIAgro-copia-'+today()+'.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  gravarPref('meuiagro-copia', today()); ui.sgMsg = 'Cópia baixada. Confira na pasta de downloads.'; render();
};
const vSemAcesso = () => '<div class="card stack" style="max-width:520px"><h1 style="font-size:24px">Sem acesso a esta página</h1><p style="margin:0">O perfil <b>'+esc(PERFIL_NOME[ui.perfil])+'</b> não abre esta página. Se você precisa dela, peça ao gestor.</p><div class="row"><button class="btn pri" onclick="A.go(\'inicio\')">Ir para o Início</button><button class="btn" onclick="A.pg(\'81201\')">Trocar usuário</button></div></div>';

// ================= Assistente: relatório de dinheiro segue o perfil =================
const PG_REL = {financeiro:'41301', pagar:'41301', receber:'41301', vendas:'41301', fluxo:'41301', geral:'41301', compras:'32301', estoque:'31301', chuva:'11301', clima:'11301', plantio:'11302', analises:'14301'};
{ const _rel = montarRel; montarRel = function(chave, per, de, ate){
  if(PG_REL[chave] && !pode(PG_REL[chave])) return {titulo:RELS[chave].n, periodo:'Sem acesso', resumo:'O seu perfil não abre este relatório. Se você precisa dele, peça ao gestor.', chave, per:{chave:per, de, ate}};
  return _rel(chave, per, de, ate);
}; }
{ const _inst = instantaneo; instantaneo = function(){ return pode('41301') ? _inst() : 'Esta pessoa não tem acesso ao resumo da fazenda. Diga para ela pedir um relatório do perfil dela (chuva, plantio, estoque) ou falar com o gestor.'; }; }

// ================= Esconder o que o perfil não abre =================
function esconderSemAcesso(){
  if(abertoSG()) return;
  const alvo = '#side a,#side button,.modbar a,.idx a,.pa button,.in-g button,.lf-grade button';
  document.querySelectorAll(alvo).forEach(e => {
    const o = e.getAttribute('onclick') || '';
    let m = o.match(/A\.pg\(['"](\d{5})/), pg = m && m[1];
    if((m = o.match(/A\.barraIr\((\d+)\)/))) pg = LANCAR[+m[1]][0];
    if(pg && !pode(pg)) return e.remove();
    if((m = o.match(/A\.go\('m(\d\d)'\)/)) && !PAGES.some(p => p.mod===m[1] && pode(p.pg)) && PAGES.some(p => p.mod===m[1])) return e.remove();
    if((m = o.match(/A\.toggleGrp\('(\w+)'\)/))){
      const ps = PAGES.filter(p => (GESTOES.find(g => g.id===m[1]) || {}).g===p.pg[0]);
      if(ps.length && !ps.some(p => pode(p.pg))) e.remove();
    }
  });
  document.querySelectorAll('#side h4 + .sub').forEach(s => { if(!s.children.length){ s.previousElementSibling.remove(); s.remove(); } });
  if(!pode('71301')) document.querySelectorAll('.dk-seg button').forEach(b => { if((b.getAttribute('onclick')||'').includes("'lucro'")) b.remove(); });
  // só o gestor pode "ver como" outro perfil
  const g = ehGestorSG();
  document.querySelectorAll('.ma-perfil').forEach(e => { if(!g) e.remove(); });
  document.querySelectorAll('#perfil,#perfil2,label[for=perfil],label[for=perfil2]').forEach(e => { e.style.display = g ? '' : 'none'; });
}
{ const _side = renderSide; renderSide = function(){ _side(); esconderSemAcesso(); }; }
{ const _barra = desenharBarra; desenharBarra = function(){ _barra(); esconderSemAcesso(); }; }
{ const _render = render; render = function(){
  acertarPerfil();
  if(trancado()) ui.route = 'conta';
  if(!abertoSG() && !usuarioAtual() && ui.route!=='p81201' && ui.route!=='conta') ui.route = 'p81201';
  if(!pode('71301') && ui.mp.camada==='lucro') ui.mp.camada = 'pragas';
  const pg = curPg();
  if(pg && !pode(pg)){
    renderSide(); renderTopMsg();
    const M = $('main'); M.className = ''; document.body.classList.remove('is-home'); M.innerHTML = vSemAcesso();
    const fab = $('iaFab'); if(fab) fab.hidden = false;
    desenharBarra(); return;
  }
  _render(); esconderSemAcesso();
}; }

ui.route = /^(assistente|conta)$/.test(ui.route) ? ui.route : parseRoute(location.hash);
if(ui.route[0]==='p' && page(curPg()).crud && !(ui.crud && ui.crud.ent===page(curPg()).crud)) ui.crud = {ent:page(curPg()).crud, edit:null, draft:null, q:'', err:''};
render();
