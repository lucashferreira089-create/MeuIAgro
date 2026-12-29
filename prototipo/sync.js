// =====================================================================
// MeuIAgro — CONTA E SINCRONIZAÇÃO (Supabase)
// Tela "Conta" (rota #conta, atalho pág. 00002): entrar, criar a empresa,
// convidar técnicos com o código de convite.
// Sincronização: cada registro do app (talhão, OS, parcela…) vira uma linha
// em `registros` no Supabase. Mudanças locais sobem sozinhas (com atraso de
// 1 s, ou quando a internet volta); mudanças dos outros chegam ao vivo.
// Sem internet o app continua funcionando e manda tudo depois.
// Em conflito no MESMO registro, vale a última gravação.
// Só liga no app próprio (não dentro do claude.ai) e com supabase-config.js
// preenchido.
// =====================================================================

const SY = {cli:null, sessao:null, empresas:[], empresa:null, membros:[], status:'desligado', pend:0, ultimo:null, erro:'', aplicando:false, timer:null, canal:null, carregando:false};
const SYNC_KEY = 'meuiagro-sync';
const SO_LOCAL = ['relSalvos','metDemo','fazV2','mapaV1','seq','agenda'];         // chaves que ficam só neste aparelho (seq é recalculado; agenda é pessoal)
const CAMPOS_LOCAIS = {colaboradores:['eu']};                   // campos que ficam só neste aparelho
const SEQ_PRE = {an:'analises', os:'os'}, SEQ_POS = {oc:'ocs', nf:'nfs', tit:'titulos', pl:'plantios', ql:'qualidades', tr:'transportes', as:'amSolo', af:'amFoliar'};
let SM = (() => { try{ return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; }catch(e){ return {}; } })();
SM.base = SM.base || {};
const salvarSM = () => { try{ localStorage.setItem(SYNC_KEY, JSON.stringify(SM)); }catch(e){} };
const configOk = () => !!(window.SUPA_CONFIG && SUPA_CONFIG.url && SUPA_CONFIG.chave);
const podeSync = () => !!(window.PWA && PWA.ativo && configOk());

// ================= Registros: do estado do app para linhas =================
const chaveReg = (col, id) => col+'|'+id;
function semLocais(col, rec){ const cs = CAMPOS_LOCAIS[col]; if(!cs) return rec; const o = Object.assign({}, rec); cs.forEach(c => delete o[c]); return o; }
function registrosDoEstado(){
  const out = new Map();
  Object.keys(S).forEach(k => {
    if(SO_LOCAL.includes(k)) return;
    const v = S[k];
    if(Array.isArray(v) && v.length && v.every(x => x && typeof x==='object' && x.id!=null && x.id!=='')){
      v.forEach(x => { const d = semLocais(k, x); out.set(chaveReg(k, String(x.id)), {colecao:k, id:String(x.id), dados:d, h:JSON.stringify(d)}); });
    } else {
      const d = {v}; out.set(chaveReg('_meta', k), {colecao:'_meta', id:k, dados:d, h:JSON.stringify(d)});
    }
  });
  return out;
}
function recalcularSeq(){
  S.seq = S.seq || {};
  const maxNum = arr => (arr||[]).reduce((m,x) => Math.max(m, +x.id || 0), 0);
  Object.entries(SEQ_PRE).forEach(([k,c]) => S.seq[k] = Math.max(S.seq[k]||0, maxNum(S[c])));
  Object.entries(SEQ_POS).forEach(([k,c]) => S.seq[k] = Math.max(S.seq[k]||1, maxNum(S[c]) + 1));
  let n = S.seq.n || 100, mat = S.seq.mat || 0;
  Object.keys(S).forEach(k => { if(Array.isArray(S[k])) S[k].forEach(x => { const m = x && typeof x.id==='string' && x.id.match(/^[A-Z]+(\d+)$/); if(m) n = Math.max(n, +m[1]); }); });
  (S.produtos||[]).forEach(p => { const m = String(p.id).match(/^M(\d+)$/); if(m) mat = Math.max(mat, +m[1]); });
  S.seq.n = n; S.seq.mat = mat;
}
function aplicarLinhas(linhas){
  if(!linhas.length) return 0;
  let mudou = 0;
  SY.aplicando = true;
  linhas.forEach(r => {
    const k = chaveReg(r.colecao, r.id);
    if(r.colecao==='_meta'){
      if(SO_LOCAL.includes(r.id)) return;
      const h = r.apagado ? null : JSON.stringify(r.dados);
      if(SM.base[k]===h) return;
      if(r.apagado) delete S[r.id]; else S[r.id] = r.dados.v;
      if(h) SM.base[k] = h; else delete SM.base[k];
      mudou++; return;
    }
    const arr = Array.isArray(S[r.colecao]) ? S[r.colecao] : (S[r.colecao] = []);
    const i = arr.findIndex(x => String(x.id)===r.id);
    if(r.apagado){ if(i>=0){ arr.splice(i,1); mudou++; } delete SM.base[k]; return; }
    const h = JSON.stringify(r.dados);
    if(SM.base[k]===h && i>=0) return;
    const locais = {}; (CAMPOS_LOCAIS[r.colecao]||[]).forEach(c => { if(i>=0 && arr[i][c]!==undefined) locais[c] = arr[i][c]; });
    const novo = Object.assign({}, r.dados, locais);
    if(i>=0) arr[i] = novo; else arr.push(novo);
    SM.base[k] = h; mudou++;
  });
  if(mudou){ recalcularSeq(); _salvarLocal(); }
  SY.aplicando = false;
  salvarSM();
  return mudou;
}

// ================= Enviar e buscar =================
async function enviar(){
  if(!SY.empresa || !SY.cli || SY.enviando) return;
  if(!navigator.onLine){ SY.status = 'offline'; contarPend(); return atualizarSide(); }
  const atual = registrosDoEstado(), linhas = [];
  atual.forEach((r, k) => { if(SM.base[k]!==r.h) linhas.push({empresa_id:SY.empresa.id, colecao:r.colecao, id:r.id, dados:r.dados, apagado:false, _k:k, _h:r.h}); });
  Object.keys(SM.base).forEach(k => { if(!atual.has(k)){ const [c, ...rest] = k.split('|'); linhas.push({empresa_id:SY.empresa.id, colecao:c, id:rest.join('|'), dados:null, apagado:true, _k:k, _h:null}); } });
  SY.pend = linhas.length;
  if(!linhas.length){ SY.status = 'ok'; return atualizarSide(); }
  SY.enviando = true; SY.status = 'enviando'; atualizarSide();
  try{
    for(let i = 0; i < linhas.length; i += 300){
      const lote = linhas.slice(i, i+300);
      const {error} = await SY.cli.from('registros').upsert(lote.map(({_k,_h,...r}) => r), {onConflict:'empresa_id,colecao,id'});
      if(error) throw error;
      lote.forEach(r => { if(r._h) SM.base[r._k] = r._h; else delete SM.base[r._k]; });
      salvarSM();
    }
    SY.pend = 0; SY.status = 'ok'; SY.ultimo = new Date(); SY.erro = '';
  }catch(e){ SY.status = navigator.onLine ? 'erro' : 'offline'; SY.erro = (e && e.message) || 'Falha ao enviar'; }
  SY.enviando = false; atualizarSide();
}
async function buscar(tudo){
  if(!SY.empresa || !SY.cli) return [];
  const linhas = []; let desde = tudo ? null : SM.ultimoPull;
  for(let pag = 0; pag < 50; pag++){
    let q = SY.cli.from('registros').select('colecao,id,dados,apagado,atualizado_em').eq('empresa_id', SY.empresa.id).order('atualizado_em', {ascending:true}).limit(1000);
    if(desde) q = q.gte('atualizado_em', desde);
    const {data, error} = await q;
    if(error) throw error;
    linhas.push(...data);
    if(data.length < 1000) break;
    desde = data[data.length-1].atualizado_em;
  }
  if(linhas.length) SM.ultimoPull = linhas[linhas.length-1].atualizado_em;
  return linhas;
}
async function ciclo(){
  if(!SY.empresa || !navigator.onLine){ if(SY.empresa){ SY.status = 'offline'; contarPend(); atualizarSide(); } return; }
  try{
    await enviar();
    const n = aplicarLinhas(await buscar(false));
    const mb = await SY.cli.from('membros').select('user_id, papel, nome').eq('empresa_id', SY.empresa.id); if(mb && mb.data) SY.membros = mb.data;
    SY.ultimo = new Date(); if(SY.status!=='erro') SY.status = 'ok';
    if(n) render(); else atualizarSide();
  }catch(e){ SY.status = 'erro'; SY.erro = e.message || String(e); atualizarSide(); }
}
function contarPend(){ const atual = registrosDoEstado(); let n = 0; atual.forEach((r,k) => { if(SM.base[k]!==r.h) n++; }); Object.keys(SM.base).forEach(k => { if(!atual.has(k)) n++; }); SY.pend = n; }
function agendarEnvio(){ clearTimeout(SY.timer); SY.timer = setTimeout(enviar, 1000); }

// Primeira ligação com a empresa: o que já está no banco vale; o que só existe
// neste aparelho é enviado.
async function primeiraLigacao(){
  SY.carregando = true; render();
  SM.base = {}; SM.ultimoPull = null;
  const remotas = await buscar(true);
  aplicarLinhas(remotas);
  // o que este aparelho tem e o banco não tem fica pendente (base sem a chave) e sobe no envio
  SM.empresaId = SY.empresa.id; salvarSM();
  SY.carregando = false;
  await enviar();
  render();
}
function ouvirAoVivo(){
  if(SY.canal){ SY.cli.removeChannel(SY.canal); SY.canal = null; }
  SY.canal = SY.cli.channel('registros-'+SY.empresa.id)
    .on('postgres_changes', {event:'*', schema:'public', table:'registros', filter:'empresa_id=eq.'+SY.empresa.id}, p => {
      const r = p.new && p.new.colecao ? p.new : null; if(!r) return;
      if(aplicarLinhas([r])){ SY.ultimo = new Date(); render(); }
    }).subscribe();
}

// ================= Conta e empresa =================
async function carregarEmpresas(){
  const {data, error} = await SY.cli.from('membros').select('papel, empresa:empresas(id, nome, codigo_convite)').eq('user_id', SY.sessao.user.id);
  if(error) throw error;
  SY.empresas = (data||[]).filter(x=>x.empresa).map(x => Object.assign({papel:x.papel}, x.empresa));
  const escolhida = SY.empresas.find(e => e.id===SM.empresaId) || (SY.empresas.length===1 ? SY.empresas[0] : null);
  if(escolhida) await usarEmpresa(escolhida); else render();
}
async function usarEmpresa(e){
  SY.empresa = e;
  const {data} = await SY.cli.from('membros').select('user_id, papel, nome').eq('empresa_id', e.id);
  SY.membros = data || [];
  if(SM.empresaId!==e.id) await primeiraLigacao(); else await ciclo();
  ouvirAoVivo();
  render();
}
async function iniciarSync(){
  if(!podeSync() || SY.cli) return;
  try{
    await new Promise((ok, falha) => { if(window.supabase) return ok(); const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
    SY.cli = supabase.createClient(SUPA_CONFIG.url, SUPA_CONFIG.chave, {auth:{persistSession:true, autoRefreshToken:true, storageKey:'meuiagro-auth'}});
    const {data} = await SY.cli.auth.getSession();
    SY.sessao = data.session; SY.status = SY.sessao ? 'conectando' : 'desligado';
    SY.cli.auth.onAuthStateChange((ev, sessao) => { SY.sessao = sessao; if(ev==='SIGNED_OUT'){ SY.empresa = null; SY.empresas = []; SY.status = 'desligado'; render(); } if(ev==='PASSWORD_RECOVERY'){ ui.conta = Object.assign(ui.conta||{}, {modo:'novaSenha'}); A.go('conta'); } });
    if(SY.sessao) await carregarEmpresas(); else render();
    setInterval(ciclo, 60000);
    window.addEventListener('online', ciclo);
    document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') ciclo(); });
  }catch(e){ SY.status = 'erro'; SY.erro = 'Não foi possível carregar a sincronização.'; atualizarSide(); }
}

// Com empresa conectada, "Restaurar dados de demonstração" apagaria os dados reais de todos: fica bloqueado
{ const _reset = A.reset; A.reset = function(){ if(SY.empresa){ alert('Com a empresa conectada, restaurar os dados de demonstração fica desligado: ele apagaria os dados reais de todos. Para testar do zero, saia da conta primeiro (Conta → Sair).'); return; } return _reset.call(A); }; }
// Toda gravação local agenda o envio
const _salvarLocal = save;
save = function(){ const r = _salvarLocal(); if(!SY.aplicando && SY.empresa) agendarEnvio(); return r; };

// ================= Ações da tela =================
Object.assign(ui, {conta:{modo:'entrar', email:'', senha:'', nome:'', empresaNome:'', codigo:'', msg:'', err:'', ocupado:false}});
const msgErro = e => { const m = (e && e.message) || String(e||''); if(/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.'; if(/Email not confirmed/i.test(m)) return 'Confirme o seu e-mail primeiro (veja a caixa de entrada).'; if(/already registered/i.test(m)) return 'Este e-mail já tem conta. Use Entrar.'; if(/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.'; if(/Código de convite/i.test(m)) return 'Código de convite não encontrado. Confira com quem te convidou.'; if(/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com o servidor. Confira a internet.'; return m; };
async function acao(fn){ const c = ui.conta; c.err = ''; c.msg = ''; c.ocupado = true; render(); try{ await fn(c); }catch(e){ c.err = msgErro(e); } c.ocupado = false; render(); }
Object.assign(A, {
  ctSet(k, v){ ui.conta[k] = v; },
  ctModo(m){ ui.conta.modo = m; ui.conta.err = ''; ui.conta.msg = ''; render(); },
  ctEntrar(){ acao(async c => { const {data, error} = await SY.cli.auth.signInWithPassword({email:c.email.trim(), password:c.senha}); if(error) throw error; SY.sessao = data.session; c.senha = ''; await carregarEmpresas(); }); },
  ctCriarConta(){ acao(async c => {
    if(!c.nome.trim()) throw new Error('Digite o seu nome.');
    const {data, error} = await SY.cli.auth.signUp({email:c.email.trim(), password:c.senha, options:{data:{nome:c.nome.trim()}, emailRedirectTo:location.origin+location.pathname}});
    if(error) throw error;
    c.senha = '';
    if(data.session){ SY.sessao = data.session; await carregarEmpresas(); }
    else { c.modo = 'entrar'; c.msg = 'Conta criada. Abra o e-mail que mandamos para '+c.email.trim()+', confirme e depois entre aqui.'; }
  }); },
  ctEsqueci(){ acao(async c => { if(!c.email.trim()) throw new Error('Digite o seu e-mail acima.'); const {error} = await SY.cli.auth.resetPasswordForEmail(c.email.trim(), {redirectTo:location.origin+location.pathname+'#conta'}); if(error) throw error; c.msg = 'Mandamos um link para trocar a senha no seu e-mail.'; }); },
  ctNovaSenha(){ acao(async c => { const {error} = await SY.cli.auth.updateUser({password:c.senha}); if(error) throw error; c.senha = ''; c.modo = 'entrar'; c.msg = 'Senha trocada.'; }); },
  ctCriarEmpresa(){ acao(async c => { if(c.empresaNome.trim().length < 2) throw new Error('Digite o nome da empresa.'); const {data, error} = await SY.cli.rpc('criar_empresa', {p_nome:c.empresaNome.trim(), p_meu_nome:meuNome()}); if(error) throw error; await carregarEmpresas(); await usarEmpresa(Object.assign({papel:'dono'}, data)); c.msg = 'Empresa criada. Os dados deste aparelho foram enviados para ela.'; }); },
  ctEntrarEmpresa(){ acao(async c => { if(!c.codigo.trim()) throw new Error('Digite o código de convite.'); const {data, error} = await SY.cli.rpc('entrar_empresa', {p_codigo:c.codigo.trim(), p_meu_nome:meuNome()}); if(error) throw error; c.codigo = ''; await carregarEmpresas(); await usarEmpresa(Object.assign({papel:'membro'}, data)); c.msg = 'Você entrou na '+data.nome+'. Os dados da empresa já estão neste aparelho.'; }); },
  ctTrocarEmpresa(id){ acao(async () => { const e = SY.empresas.find(x=>x.id===id); if(e) await usarEmpresa(e); }); },
  ctSincronizar(){ acao(async () => { await ciclo(); if(SY.status==='erro') throw new Error(SY.erro); ui.conta.msg = 'Tudo sincronizado.'; }); },
  ctNovoCodigo(){ acao(async () => { const {data, error} = await SY.cli.rpc('novo_codigo_convite', {p_empresa:SY.empresa.id}); if(error) throw error; SY.empresa.codigo_convite = data; ui.conta.msg = 'Código novo gerado. O antigo não vale mais.'; }); },
  ctSair(){ acao(async () => { await enviar(); if(SY.canal){ SY.cli.removeChannel(SY.canal); SY.canal = null; } await SY.cli.auth.signOut(); SY.sessao = null; SY.empresa = null; SY.empresas = []; SM = {}; salvarSM(); SY.status = 'desligado'; }); }
});
function meuNome(){ const m = SY.sessao && SY.sessao.user && SY.sessao.user.user_metadata; return (m && m.nome) || ui.conta.nome.trim() || (SY.sessao && SY.sessao.user.email) || ''; }

// ================= Tela =================
const STATUS_TXT = {desligado:'Sem conta', conectando:'Conectando…', ok:'Sincronizado', enviando:'Enviando…', offline:'Sem internet', erro:'Erro na sincronização'};
function statusLinha(){
  if(!podeSync()) return '';
  const cor = {ok:'#2E9A1E', enviando:'#C98A1B', conectando:'#C98A1B', offline:'#6A5317', erro:'#B3261E', desligado:'#8A958C'}[SY.status];
  return '<span class="sy-dot" style="background:'+cor+'"></span>'+esc(STATUS_TXT[SY.status]||'')+(SY.empresa?' · '+esc(SY.empresa.nome):'')+(SY.pend && SY.status!=='ok'?' · '+SY.pend+' pendente(s)':'');
}
function vConta(){
  const c = ui.conta;
  let h = '<div class="conta-wrap"><span class="pgcode">Pág. 00002</span><h1 style="font-size:26px;margin-bottom:4px">Conta e sincronização</h1><p class="mut" style="margin:0 0 14px">Entre com sua conta para todos da empresa verem os mesmos dados. Sem internet o app continua funcionando e manda tudo depois.</p>';
  if(!(window.PWA && PWA.ativo)) return h + '<div class="note n-info">A conta e a sincronização funcionam no app instalado (o endereço próprio do MeuIAgro). Aqui no claude.ai os dados ficam só neste aparelho.</div></div>';
  if(!configOk()) return h + '<div class="note n-warn">O banco de dados (Supabase) ainda não foi ligado a este app. Assim que for, esta tela mostra o login.</div></div>';
  if(!SY.cli) return h + '<div class="note n-info"><span class="spin d"></span>Carregando…</div></div>';
  h += (c.err?'<div class="note n-red" role="alert" style="margin-bottom:12px">'+esc(c.err)+'</div>':'')+(c.msg?'<div class="note n-ok" role="status" style="margin-bottom:12px">'+esc(c.msg)+'</div>':'');
  const dis = c.ocupado ? 'disabled' : '';
  if(c.modo==='novaSenha') return h + '<div class="card stack"><h2 style="font-size:18px">Nova senha</h2><label class="f"><span>Nova senha</span><input class="i" type="password" autocomplete="new-password" oninput="A.ctSet(\'senha\',this.value)"></label><button class="btn pri" '+dis+' onclick="A.ctNovaSenha()">Salvar nova senha</button></div></div>';
  if(!SY.sessao){
    const criar = c.modo==='criar';
    return h + '<div class="card stack"><div class="seg2"><button class="opcao'+(!criar?' on':'')+'" aria-pressed="'+!criar+'" onclick="A.ctModo(\'entrar\')"><b>Entrar</b><small>Já tenho conta</small></button><button class="opcao'+(criar?' on':'')+'" aria-pressed="'+criar+'" onclick="A.ctModo(\'criar\')"><b>Criar conta</b><small>Primeiro acesso</small></button></div>'+
      '<form class="stack" onsubmit="event.preventDefault();A.'+(criar?'ctCriarConta':'ctEntrar')+'()">'+
      (criar?'<label class="f"><span>Seu nome</span><input class="i" autocomplete="name" value="'+esc(c.nome)+'" oninput="A.ctSet(\'nome\',this.value)" placeholder="Ex.: João da Silva"></label>':'')+
      '<label class="f"><span>E-mail</span><input class="i" type="email" autocomplete="email" inputmode="email" value="'+esc(c.email)+'" oninput="A.ctSet(\'email\',this.value)"></label>'+
      '<label class="f"><span>Senha'+(criar?' <span class="h">pelo menos 6 caracteres</span>':'')+'</span><input class="i" type="password" autocomplete="'+(criar?'new-password':'current-password')+'" oninput="A.ctSet(\'senha\',this.value)"></label>'+
      '<button type="submit" class="btn pri" '+dis+'>'+(c.ocupado?'<span class="spin"></span>':'')+(criar?'Criar conta':'Entrar')+'</button></form>'+
      (!criar?'<button class="linkbtn" style="align-self:flex-start" onclick="A.ctEsqueci()">Esqueci a senha</button>':'')+'</div></div>';
  }
  const email = SY.sessao.user.email;
  if(!SY.empresa){
    return h + '<div class="card stack" style="margin-bottom:14px"><p style="margin:0">Você entrou como <b>'+esc(email)+'</b>. Agora ligue este aparelho a uma empresa:</p></div>'+
      (SY.empresas.length>1?'<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Suas empresas</h2>'+SY.empresas.map(e=>'<button class="btn" '+dis+' onclick="A.ctTrocarEmpresa(\''+e.id+'\')">'+esc(e.nome)+'</button>').join('')+'</div>':'')+
      '<div class="grid2" style="align-items:start"><div class="card stack"><h2 style="font-size:18px">Sou o dono</h2><p class="mut" style="margin:0;font-size:14px">Crie a empresa. Os dados deste aparelho vão para ela e você recebe um código para convidar os técnicos.</p><label class="f"><span>Nome da empresa</span><input class="i" value="'+esc(c.empresaNome)+'" oninput="A.ctSet(\'empresaNome\',this.value)" placeholder="Ex.: Agropecuária Andrade"></label><button class="btn pri" '+dis+' onclick="A.ctCriarEmpresa()">Criar empresa</button></div>'+
      '<div class="card stack"><h2 style="font-size:18px">Fui convidado</h2><p class="mut" style="margin:0;font-size:14px">Digite o código que o dono te mandou. Os dados da empresa vêm para este aparelho.</p><label class="f"><span>Código de convite</span><input class="i big-in" style="text-transform:uppercase;letter-spacing:.1em" value="'+esc(c.codigo)+'" oninput="A.ctSet(\'codigo\',this.value)" placeholder="Ex.: 3F9A1C2B"></label><button class="btn pri" '+dis+' onclick="A.ctEntrarEmpresa()">Entrar na empresa</button></div></div>'+
      '<div class="row" style="margin-top:14px"><button class="btn" '+dis+' onclick="A.ctSair()">Sair da conta</button></div></div>';
  }
  const e = SY.empresa, dono = e.papel==='dono';
  const convite = 'Você foi convidado para o MeuIAgro da empresa '+e.nome+'.\n1) Abra '+location.origin+location.pathname+' e instale o app\n2) Menu ☰ → Conta → Criar conta\n3) Em "Fui convidado", digite o código: *'+e.codigo_convite+'*';
  if(SY.carregando) h += '<div class="note n-info" style="margin-bottom:12px"><span class="spin d"></span>Trazendo os dados da empresa…</div>';
  h += '<div class="card stack" style="margin-bottom:14px"><div class="row" style="justify-content:space-between"><div><span class="mut" style="font-size:13px">Empresa</span><br><b style="font-size:20px">'+esc(e.nome)+'</b></div><span class="badge '+(dono?'b-ok':'b-blue')+'">'+(dono?'Dono':'Membro')+'</span></div>'+
    '<div class="kv"><div><span>Você</span><b>'+esc(email)+'</b></div><div><span>Situação</span><b>'+statusLinha()+'</b></div><div><span>Última sincronização</span><b>'+(SY.ultimo?SY.ultimo.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—')+'</b></div><div><span>Pendentes neste aparelho</span><b>'+SY.pend+'</b></div></div>'+
    (SY.status==='erro'?'<div class="note n-red">'+esc(msgErro(SY.erro))+'</div>':'')+
    '<div class="row"><button class="btn pri" '+dis+' onclick="A.ctSincronizar()">Sincronizar agora</button>'+(SY.empresas.length>1?SY.empresas.filter(x=>x.id!==e.id).map(x=>'<button class="btn" '+dis+' onclick="A.ctTrocarEmpresa(\''+x.id+'\')">Trocar para '+esc(x.nome)+'</button>').join(''):'')+'</div></div>';
  h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Convidar técnicos</h2><p class="mut" style="margin:0;font-size:14px">Mande o código para cada técnico. Ele cria a conta dele e entra na empresa com o código.</p>'+
    '<div class="codigo-convite">'+esc(e.codigo_convite)+'</div>'+
    '<div class="row"><a class="btn whats" href="https://wa.me/?text='+encodeURIComponent(convite)+'" target="_blank" rel="noopener">'+(typeof ICO_WHATS!=='undefined'?ICO_WHATS:'')+'Convidar pelo WhatsApp</a>'+(dono?'<button class="btn" '+dis+' onclick="A.ctNovoCodigo()">Gerar código novo</button>':'')+'</div></div>';
  h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Quem está na empresa ('+SY.membros.length+')</h2>'+SY.membros.map(m=>'<div class="venc-l"><span><b>'+esc(m.nome||'(sem nome)')+'</b>'+(m.user_id===SY.sessao.user.id?' <span class="mut">(você)</span>':'')+'</span><span class="badge '+(m.papel==='dono'?'b-ok':'b-grey')+'">'+(m.papel==='dono'?'Dono':'Membro')+'</span></div>').join('')+'</div>';
  h += '<p class="mut" style="font-size:13px">Seus relatórios salvos e a marcação "Este sou eu" ficam só neste aparelho. Se duas pessoas mudarem o mesmo registro ao mesmo tempo, vale a última gravação.</p><button class="btn" '+dis+' onclick="A.ctSair()">Sair da conta</button></div>';
  return h;
}

// ================= Rota, menu e status =================
{ const _parse = parseRoute; parseRoute = function(h){ return /^#?conta(\?|$)/.test(String(h||'')) ? 'conta' : _parse(h); }; }
{ const _ir = A.irPagina; A.irPagina = function(v){ if(String(v||'').trim()==='00002') return A.go('conta'); return _ir.call(A, v); }; }
function atualizarSide(){ const e = document.getElementById('syStatus'); if(e) e.innerHTML = statusLinha() || ''; }
{ const _side = renderSide;
  renderSide = function(){
    _side();
    if(!(window.PWA && PWA.ativo)) return;
    const ref = document.querySelector('#side .ia-item') || document.querySelector('#side .home-item');
    if(ref) ref.insertAdjacentHTML('afterend', '<a href="#conta" class="item conta-item'+(ui.route==='conta'?' on':'')+'" onclick="event.preventDefault();A.go(\'conta\')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span>Conta<small id="syStatus">'+statusLinha()+'</small></span></a>');
  };
}
{ const _render = render;
  render = function(){
    if(ui.route==='conta'){
      renderSide(); renderTopMsg();
      const M = $('main'); M.className = ''; document.body.classList.remove('is-home');
      const foco = document.activeElement && document.activeElement.tagName==='INPUT' ? document.activeElement.getAttribute('oninput') : null;
      M.innerHTML = vConta();
      if(foco){ const el = [...M.querySelectorAll('input')].find(x => x.getAttribute('oninput')===foco); if(el){ el.focus(); } }
      const fab = $('iaFab'); if(fab) fab.hidden = false;
    } else _render();
  };
}
ui.route = parseRoute(location.hash);
render();
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', iniciarSync); else setTimeout(iniciarSync, 0);
