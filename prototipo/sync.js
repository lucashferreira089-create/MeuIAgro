// =====================================================================
// MeuIAgro — CONTA E SINCRONIZAÇÃO (Supabase)
// Tela "Conta" (rota #conta, atalho pág. 00002): entrar, criar a empresa,
// entrar com o código de convite. O gestor libera cada pessoa em 81101.
// Sincronização: cada registro do app (talhão, OS, parcela…) vira uma linha
// em `registros` no Supabase. Mudanças locais sobem sozinhas (com atraso de
// 1 s, ou quando a internet volta); mudanças dos outros chegam ao vivo.
// Sem internet o app continua funcionando e manda tudo depois.
// Em conflito no MESMO registro, vale a última gravação.
// Só liga no app próprio (não dentro do claude.ai) e com supabase-config.js
// preenchido.
// =====================================================================

const SY = {cli:null, sessao:null, empresas:[], empresa:null, membros:[], status:'desligado', pend:0, ultimo:null, erro:'', aplicando:false, timer:null, canal:null, carregando:false, membro:null, regras:null, espera:null};
const SYNC_KEY = 'meuiagro-sync';
const SO_LOCAL = ['relSalvos','metDemo','fazV2','mapaV1','seq','agenda'];         // chaves que ficam só neste aparelho (seq é recalculado; agenda é pessoal)
const CAMPOS_LOCAIS = {colaboradores:['eu']};                   // campos que ficam só neste aparelho
const SEQ_PRE = {an:'analises', os:'os'}, SEQ_POS = {oc:'ocs', nf:'nfs', tit:'titulos', pl:'plantios', ql:'qualidades', tr:'transportes', as:'amSolo', af:'amFoliar', ct:'cotas', us:'usos', ch:'colheitas', gt:'gastosTal', ab:'abast', rv:'revisoes', qb:'quebras'};
let SM = (() => { try{ return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; }catch(e){ return {}; } })();
SM.base = SM.base || {};
const salvarSM = () => { try{ localStorage.setItem(SYNC_KEY, JSON.stringify(SM)); }catch(e){} };
const configOk = () => !!(window.SUPA_CONFIG && SUPA_CONFIG.url && SUPA_CONFIG.chave);
const podeSync = () => !!(window.PWA && PWA.ativo && configOk());

// ================= Registros: do estado do app para linhas =================
const chaveReg = (col, id) => col+'|'+id;
function semLocais(col, rec){ const cs = CAMPOS_LOCAIS[col]; if(!cs) return rec; const o = Object.assign({}, rec); cs.forEach(c => delete o[c]); return o; }
// movimento de estoque ganha código próprio, para dois aparelhos não apagarem o do outro
function codigosMovs(){ (S.movs||[]).forEach(m => { if(m.id==null) m.id = 'mv'+Date.now().toString(36)+Math.random().toString(36).slice(2,8); }); }
function registrosDoEstado(){
  const out = new Map();
  codigosMovs();
  Object.keys(S).forEach(k => {
    if(SO_LOCAL.includes(k)) return;
    const v = S[k];
    if(v===undefined || (Array.isArray(v) && !v.length)) return;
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
  const maxNum = arr => (arr||[]).reduce((m,x) => +x.id < 1000000 ? Math.max(m, +x.id) : m, 0);
  Object.entries(SEQ_PRE).forEach(([k,c]) => S.seq[k] = Math.max(S.seq[k]||0, maxNum(S[c])));
  Object.entries(SEQ_POS).forEach(([k,c]) => S.seq[k] = Math.max(S.seq[k]||1, maxNum(S[c]) + 1));
  let n = S.seq.n || 100, mat = S.seq.mat || 0;
  Object.keys(S).forEach(k => { if(Array.isArray(S[k])) S[k].forEach(x => { const m = x && typeof x.id==='string' && x.id.match(/^[A-Z]+(\d+)$/); if(m && +m[1] < 1000000) n = Math.max(n, +m[1]); }); });
  (S.produtos||[]).forEach(p => { const m = String(p.id).match(/^M(\d+)$/); if(m && +m[1] < 1000000) mat = Math.max(mat, +m[1]); });
  S.seq.n = n; S.seq.mat = mat;
}
// ================= Números reservados =================
// Cada aparelho guarda uma faixa de números por série (reservar_numeros no banco) e gasta dela
// mesmo sem internet. Fica em chave própria e é relida a cada uso, porque pode haver duas abas.
const NUM_KEY = 'meuiagro-numeros', FAIXA = 20, FAIXA_MIN = 8;
const lerNum = () => { try{ const n = JSON.parse(localStorage.getItem(NUM_KEY)); return n && n.empresa===SM.empresaId ? n : {empresa:SM.empresaId, s:{}}; }catch(e){ return {empresa:SM.empresaId, s:{}}; } };
const gravarNum = n => { try{ localStorage.setItem(NUM_KEY, JSON.stringify(n)); }catch(e){} };
const sobra = f => (f||[]).reduce((t,x) => t + x[1] - x[0] + 1, 0);
{ const _prox = proxNum; proxNum = function(k){
  if(!SY.membro) return _prox(k);
  const n = lerNum(), f = n.s[k] || [];
  if(!f.length) return 1000000 + Math.floor(Math.random()*8000000);   // faixa acabou sem internet: número alto, sem risco de repetir
  const v = f[0][0]++; if(f[0][0] > f[0][1]) f.shift();
  n.s[k] = f; gravarNum(n); return v;
}; }
async function reservarNumeros(){
  if(!SY.empresa || !navigator.onLine || SY.reservando) return;
  const n = lerNum(), pedido = {}; recalcularSeq();
  Object.keys(SEQ_PRE).concat(Object.keys(SEQ_POS), ['n','mat']).forEach(k => { if(sobra(n.s[k]) < FAIXA_MIN) pedido[k] = {qtd:FAIXA, min:Math.min(900000, (S.seq[k]||0) + (SERIE_ANTES.includes(k)?1:0)) || 1}; });
  if(!Object.keys(pedido).length) return;
  SY.reservando = true;
  try{
    const {data, error} = await SY.cli.rpc('reservar_numeros', {p_empresa:SY.empresa.id, p_pedido:pedido}); if(error) throw error;
    const g = lerNum(); Object.keys(data||{}).forEach(k => (g.s[k] = g.s[k] || []).push(data[k])); gravarNum(g);
  } finally { SY.reservando = false; }
}

// ================= Saldo do estoque pelos movimentos =================
// Dois aparelhos podem mexer no mesmo material. O saldo é sempre a base do material mais a soma dos
// movimentos, que são registros separados e nunca se apagam. Tipo novo de movimento entra em efeitoMov.
function efeitoMov(t){
  if(/^(Entrada|Estorno|Saldo inicial)/.test(t)) return [1,0];
  if(t==='Reserva') return [0,1];
  if(/^Reserva liberada/.test(t)) return [0,-1];
  if(/^Saída \(aplicação/.test(t)) return [-1,-1];
  return /^Saída/.test(t) ? [-1,0] : [0,0];
}
const r3 = x => +(+x).toFixed(3);
function somaMovs(){ const m = {}; (S.movs||[]).forEach(x => { const e = efeitoMov(x.tipo), q = +x.qtd || 0, s = m[x.produtoId] = m[x.produtoId] || [0,0]; s[0] += e[0]*q; s[1] += e[1]*q; }); return m; }
function basesEstoque(){ if(!(S.produtos||[]).some(p => p.saldoBase==null)) return; const m = somaMovs(); S.produtos.forEach(p => { if(p.saldoBase==null){ const s = m[p.id] || [0,0]; p.saldoBase = r3((p.saldo||0) - s[0]); p.reservaBase = r3((p.reservado||0) - s[1]); } }); }
function recalcularSaldos(){ basesEstoque(); const m = somaMovs(); (S.produtos||[]).forEach(p => { const s = m[p.id] || [0,0]; p.saldo = r3(p.saldoBase + s[0]); p.reservado = Math.max(0, r3((p.reservaBase||0) + s[1])); }); }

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
      if(r.apagado){ if(!Array.isArray(S[r.id])) delete S[r.id]; } else S[r.id] = r.dados.v;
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
  if(mudou){ recalcularSeq(); if(linhas.some(r => r.colecao==='movs' || r.colecao==='produtos')) recalcularSaldos(); _salvarLocal(); }
  SY.aplicando = false;
  salvarSM();
  return mudou;
}

// ================= O que este usuário pode ler e gravar =================
// A lista vem do banco (minhas_regras), que é quem manda: aqui só evita enviar o que ele recusaria.
const gestorConta = () => !!SY.membro && (SY.membro.papel==='dono' || SY.membro.perfil==='gestor');
function gravavel(k){
  if(gestorConta()) return true;
  const [c, ...id] = k.split('|'), nome = c==='_meta' ? id.join('|') : c;
  return !!(SY.regras && SY.regras[nome] && SY.regras[nome].gravar);
}
async function carregarRegras(){
  const {data, error} = await SY.cli.rpc('minhas_regras'); if(error) throw error;
  SY.regras = {}; (data||[]).filter(r => r.empresa_id===SY.empresa.id).forEach(r => SY.regras[r.colecao] = {ler:r.ler, gravar:r.gravar});
  SM.regras = SY.regras;
}

// ================= Enviar e buscar =================
const linhaBanco = ({_k,_h,...r}) => r;
const igual = (a, b) => { const o = x => x && typeof x==='object' ? Array.isArray(x) ? x.map(o) : Object.keys(x).sort().reduce((r,k) => (r[k] = o(x[k]), r), {}) : x; return JSON.stringify(o(a))===JSON.stringify(o(b)); };
// Devolve os que já estavam no banco por mim mesmo (envio repetido): esses podem ser atualizados.
// Se o código foi usado por outra pessoa, vale o dela e o meu vira aviso na tela Conta.
async function enviarNovos(novos){
  const {data, error} = await SY.cli.from('registros').upsert(novos.map(linhaBanco), {onConflict:'empresa_id,colecao,id', ignoreDuplicates:true}).select('colecao,id'); if(error) throw error;
  const ok = new Set((data||[]).map(r => chaveReg(r.colecao, r.id))), batidos = novos.filter(r => !ok.has(r._k)), meus = [], delas = [];
  for(const c of [...new Set(batidos.map(r => r.colecao))]){
    const l = batidos.filter(r => r.colecao===c), {data:d, error:e} = await SY.cli.from('registros').select('colecao,id,dados,apagado,atualizado_por').eq('empresa_id', SY.empresa.id).eq('colecao', c).in('id', l.map(r => r.id)); if(e) throw e;
    l.forEach(r => { const x = (d||[]).find(y => y.id===r.id); if(!x || x.atualizado_por===SY.sessao.user.id) return meus.push(r); r._h = null; delas.push(x);
      if(c!=='_meta' && !igual(x.dados, r.dados)) (SM.avisos = SM.avisos || []).push({c, id:r.id, n:String(r.dados.nome || r.dados.desc || r.dados.codigo || ''), dados:r.dados}); });
  }
  if(delas.length) SY.depois = (SY.depois||[]).concat(delas);
  return meus;
}
async function enviar(){
  if(!SY.empresa || !SY.cli || SY.enviando) return;
  if(!navigator.onLine){ SY.status = 'offline'; contarPend(); return atualizarSide(); }
  const atual = registrosDoEstado(), linhas = [];
  atual.forEach((r, k) => { if(SM.base[k]!==r.h && gravavel(k)) linhas.push({empresa_id:SY.empresa.id, colecao:r.colecao, id:r.id, dados:r.dados, apagado:false, _k:k, _h:r.h}); });
  Object.keys(SM.base).forEach(k => { if(!atual.has(k) && gravavel(k)){ const [c, ...rest] = k.split('|'); linhas.push({empresa_id:SY.empresa.id, colecao:c, id:rest.join('|'), dados:null, apagado:true, _k:k, _h:null}); } });
  SY.pend = linhas.length;
  if(!linhas.length){ SY.status = 'ok'; return atualizarSide(); }
  SY.enviando = true; SY.status = 'enviando'; atualizarSide();
  try{
    for(let i = 0; i < linhas.length; i += 300){
      const lote = linhas.slice(i, i+300);
      // registro novo nunca passa por cima de um que já existe; só o que já era conhecido é atualizado
      const novos = lote.filter(r => !r.apagado && SM.base[r._k]===undefined), ja = lote.filter(r => !novos.includes(r));
      if(novos.length) ja.push(...await enviarNovos(novos));
      if(ja.length){ const {error} = await SY.cli.from('registros').upsert(ja.map(linhaBanco), {onConflict:'empresa_id,colecao,id'}); if(error) throw error; }
      lote.forEach(r => { if(r._h) SM.base[r._k] = r._h; else delete SM.base[r._k]; });
      salvarSM();
    }
    if(SY.depois){ const d = SY.depois; SY.depois = null; aplicarLinhas(d); }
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
  if(!SY.cli || SY.carregando) return;
  if(navigator.onLine && (SY.semRede || SY.espera)){ try{ await retomar(); }catch(e){} return; }
  if(!SY.empresa || !navigator.onLine){ if(SY.empresa){ SY.status = 'offline'; contarPend(); atualizarSide(); } return; }
  try{
    if(await acessoMudou()) return;
    await enviar();
    const n = aplicarLinhas(await buscar(false));
    await reservarNumeros();
    SY.ultimo = new Date(); if(SY.status!=='erro') SY.status = 'ok';
    if(n) render(); else atualizarSide();
  }catch(e){ SY.status = 'erro'; SY.erro = e.message || String(e); atualizarSide(); }
}
function contarPend(){ const atual = registrosDoEstado(); let n = 0; atual.forEach((r,k) => { if(SM.base[k]!==r.h && gravavel(k)) n++; }); Object.keys(SM.base).forEach(k => { if(!atual.has(k) && gravavel(k)) n++; }); SY.pend = n; }
function agendarEnvio(){ clearTimeout(SY.timer); SY.timer = setTimeout(enviar, 1000); }

// Primeira ligação deste usuário com a empresa. Empresa nova (nada no banco): os
// dados deste aparelho sobem. Empresa que já tem dados: valem só os dela, e os
// deste aparelho saem, para demonstração e dado de outra pessoa não se misturarem.
async function primeiraLigacao(){
  SY.carregando = true; render();
  try{
    SM.base = {}; SM.ultimoPull = null;
    const remotas = await buscar(true);
    if(remotas.length || !gestorConta()) Object.keys(S).forEach(k => { if(!SO_LOCAL.includes(k) && Array.isArray(S[k])) S[k] = []; });
    aplicarLinhas(remotas); basesEstoque();
    codigosMovs(); SY.aplicando = true; _salvarLocal(); SY.aplicando = false;
    SM.empresaId = SY.empresa.id; guardarMembro();
    ui.perfil = SY.membro.perfil; try{ localStorage.setItem('meuiagro-perfil', ui.perfil); }catch(e){}
    ui.chat = [];
  } finally { SY.carregando = false; }
  await enviar(); await reservarNumeros();
  render();
}
// Copia de quem é a pessoa e o que ela abre, para o app funcionar sem internet
function guardarMembro(){ SM.membro = SY.membro; SM.empresaNome = SY.empresa && SY.empresa.nome; salvarSM(); }
// Tira do aparelho os dados da empresa e volta à demonstração
function limparAparelho(){ try{ localStorage.removeItem(NUM_KEY); }catch(e){} SM = {base:{}}; salvarSM(); SY.membro = null; SY.regras = null; SY.empresa = null; SY.empresas = []; SY.membros = []; SY.aplicando = true; S = seedDemo(); _salvarLocal(); SY.aplicando = false; ui.perfil = 'tecnico'; ui.chat = []; }
function ouvirAoVivo(){
  if(SY.canal){ SY.cli.removeChannel(SY.canal); SY.canal = null; }
  SY.canal = SY.cli.channel('registros-'+SY.empresa.id)
    .on('postgres_changes', {event:'*', schema:'public', table:'registros', filter:'empresa_id=eq.'+SY.empresa.id}, p => {
      const r = p.new && p.new.colecao ? p.new : null; if(!r) return;
      if(aplicarLinhas([r])){ SY.ultimo = new Date(); render(); }
    }).subscribe();
}

// ================= Conta e empresa =================
const lerMembro = x => ({user:SY.sessao.user.id, papel:x.papel, perfil:x.papel==='dono' ? 'gestor' : x.perfil, nome:x.nome || '', acessos:(x.empresa && x.empresa.acessos) || {}});
async function lerEmpresas(){
  const {data, error} = await SY.cli.from('membros').select('papel, perfil, ativo, nome, empresa:empresas(id, nome, acessos)').eq('user_id', SY.sessao.user.id);
  if(error) throw error;
  return (data||[]).filter(x => x.empresa).map(x => ({id:x.empresa.id, nome:x.empresa.nome, papel:x.papel, ativo:x.ativo, membro:lerMembro(x)}));
}
async function carregarEmpresas(){
  const todas = await lerEmpresas(), minhas = todas.filter(e => e.ativo);
  SY.semRede = false; SY.empresas = minhas; SY.espera = todas.find(e => !e.ativo) || null;
  // o aparelho tinha dados de uma empresa que esta pessoa não abre mais
  if(SM.empresaId && !minhas.some(e => e.id===SM.empresaId)) limparAparelho(), SY.empresas = minhas;
  const escolhida = minhas.find(e => e.id===SM.empresaId) || (minhas.length===1 ? minhas[0] : null);
  if(escolhida) await usarEmpresa(escolhida); else { SY.status = 'desligado'; render(); }
}
async function carregarMembros(){
  const {data} = await SY.cli.from('membros').select('user_id, papel, perfil, ativo, nome').eq('empresa_id', SY.empresa.id).order('nome');
  if(data) SY.membros = data;
}
async function usarEmpresa(e){
  const antes = SM.membro, mesma = SM.empresaId===e.id && antes && antes.user===SY.sessao.user.id;
  SY.empresa = {id:e.id, nome:e.nome, papel:e.papel}; SY.membro = e.membro;
  await carregarRegras(); await carregarMembros();
  if(gestorConta()){ const {data} = await SY.cli.rpc('codigo_convite', {p_empresa:e.id}); SY.empresa.codigo_convite = data || ''; }
  if(!mesma || mudouAcesso(antes, e.membro)) await primeiraLigacao(); else { guardarMembro(); await enviar(); aplicarLinhas(await buscar(false)); await reservarNumeros(); basesEstoque(); _salvarLocal(); await enviar(); SY.ultimo = new Date(); }
  ouvirAoVivo();
  render();
}
const mudouAcesso = (a, b) => a.perfil!==b.perfil || a.papel!==b.papel || (b.perfil!=='gestor' && JSON.stringify(a.acessos[b.perfil]||{})!==JSON.stringify(b.acessos[b.perfil]||{}));
// O gestor mudou o perfil ou desativou esta pessoa: refaz a ligação com o que ela pode ver agora
async function acessoMudou(){
  const e = (await lerEmpresas()).find(x => x.id===SY.empresa.id);
  if(!e || !e.ativo){ await carregarEmpresas(); return true; }
  await carregarMembros();
  if(mudouAcesso(SY.membro, e.membro)){ await enviar(); await usarEmpresa(e); return true; }
  SY.membro = e.membro; guardarMembro();
  return false;
}
// Sem internet a sessão guardada pode não se renovar: a pessoa continua com o que já estava no aparelho
function sessaoGuardada(){ try{ const g = JSON.parse(localStorage.getItem('meuiagro-auth')); return g && g.user && SM.membro && g.user.id===SM.membro.user ? {user:g.user} : null; }catch(e){ return null; } }
async function retomar(){ const {data} = await SY.cli.auth.getSession(); if(data.session) SY.sessao = data.session; if(SY.sessao) await carregarEmpresas(); }
function usarGuardado(){ if(!SM.membro) return; SY.membro = SM.membro; SY.regras = SM.regras || null; SY.empresa = {id:SM.empresaId, nome:SM.empresaNome || '', papel:SM.membro.papel}; }
// O aparelho tem dados da empresa mas ninguém está dentro da conta: pede para entrar
const trancado = () => podeSync() && !!SM.membro && !!SY.cli && !SY.sessao;
if(podeSync()) usarGuardado();
async function iniciarSync(){
  if(!podeSync() || SY.cli) return;
  try{
    await new Promise((ok, falha) => { if(window.supabase) return ok(); const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
    SY.cli = supabase.createClient(SUPA_CONFIG.url, SUPA_CONFIG.chave, {auth:{persistSession:true, autoRefreshToken:true, storageKey:'meuiagro-auth'}});
    const {data} = await SY.cli.auth.getSession();
    SY.sessao = data.session || (navigator.onLine ? null : sessaoGuardada()); SY.status = SY.sessao ? 'conectando' : 'desligado';
    SY.cli.auth.onAuthStateChange((ev, sessao) => { if(sessao || ev==='SIGNED_OUT') SY.sessao = sessao; if(ev==='SIGNED_OUT'){ SY.empresas = []; SY.status = 'desligado'; render(); } if(ev==='PASSWORD_RECOVERY'){ ui.conta = Object.assign(ui.conta||{}, {modo:'novaSenha'}); A.go('conta'); } });
    if(SY.sessao){ try{ if(!navigator.onLine) throw 0; await carregarEmpresas(); }catch(e){ SY.semRede = true; SY.status = 'offline'; if(SY.empresa) contarPend(); render(); } } else render();
    setInterval(ciclo, 60000);
    window.addEventListener('online', ciclo);
    document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') ciclo(); });
  }catch(e){ SY.status = 'erro'; SY.erro = 'Não foi possível carregar a sincronização.'; atualizarSide(); }
}

// Com empresa conectada, "Restaurar dados de demonstração" apagaria os dados reais de todos: fica bloqueado
{ const _reset = A.reset; A.reset = function(){ if(SY.empresa){ alert('Com a empresa conectada, restaurar os dados de demonstração fica desligado: ele apagaria os dados reais de todos. Para testar do zero, saia da conta primeiro (Conta → Sair).'); return; } return _reset.call(A); }; }
// Toda gravação local agenda o envio
const _salvarLocal = save;
save = function(){ codigosMovs(); if(SY.membro) basesEstoque(); const r = _salvarLocal(); if(!SY.aplicando && SY.empresa) agendarEnvio(); return r; };

// ================= Ações da tela =================
Object.assign(ui, {conta:{modo:'entrar', email:'', senha:'', nome:'', empresaNome:'', codigo:'', msg:'', err:'', ocupado:false}});
const msgErro = e => { const m = (e && e.message) || String(e||''); if(/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.'; if(/Email not confirmed/i.test(m)) return 'Confirme o seu e-mail primeiro (veja a caixa de entrada).'; if(/already registered/i.test(m)) return 'Este e-mail já tem conta. Use Entrar.'; if(/Password should be/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.'; if(/Código de convite/i.test(m)) return 'Código de convite não encontrado. Confira com quem te convidou.'; if(/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com o servidor. Confira a internet.'; return m; };
async function acao(fn){ const c = ui.conta; c.err = ''; c.msg = ''; c.ocupado = true; render(); try{ await fn(c); }catch(e){ c.err = msgErro(e); } c.ocupado = false; render(); }
Object.assign(A, {
  cnSet(k, v){ ui.conta[k] = v; },
  cnModo(m){ ui.conta.modo = m; ui.conta.err = ''; ui.conta.msg = ''; render(); },
  cnEntrar(){ acao(async c => { const {data, error} = await SY.cli.auth.signInWithPassword({email:c.email.trim(), password:c.senha}); if(error) throw error; SY.sessao = data.session; c.senha = ''; await carregarEmpresas(); }); },
  cnCriarConta(){ acao(async c => {
    if(!c.nome.trim()) throw new Error('Digite o seu nome.');
    const {data, error} = await SY.cli.auth.signUp({email:c.email.trim(), password:c.senha, options:{data:{nome:c.nome.trim()}, emailRedirectTo:location.origin+location.pathname}});
    if(error) throw error;
    c.senha = '';
    if(data.session){ SY.sessao = data.session; await carregarEmpresas(); }
    else { c.modo = 'entrar'; c.msg = 'Conta criada. Abra o e-mail que mandamos para '+c.email.trim()+', confirme e depois entre aqui.'; }
  }); },
  cnEsqueci(){ acao(async c => { if(!c.email.trim()) throw new Error('Digite o seu e-mail acima.'); const {error} = await SY.cli.auth.resetPasswordForEmail(c.email.trim(), {redirectTo:location.origin+location.pathname+'#conta'}); if(error) throw error; c.msg = 'Mandamos um link para trocar a senha no seu e-mail.'; }); },
  cnNovaSenha(){ acao(async c => { const {error} = await SY.cli.auth.updateUser({password:c.senha}); if(error) throw error; c.senha = ''; c.modo = 'entrar'; c.msg = 'Senha trocada.'; }); },
  cnCriarEmpresa(){ acao(async c => { if(c.empresaNome.trim().length < 2) throw new Error('Digite o nome da empresa.'); const {data, error} = await SY.cli.rpc('criar_empresa', {p_nome:c.empresaNome.trim(), p_meu_nome:meuNome()}); if(error) throw error; SM.empresaId = null; const e = (await lerEmpresas()).find(x => x.id===data); SY.empresas.push(e); await usarEmpresa(e); ui.conta.msg = 'Empresa criada. Os dados deste aparelho foram enviados para ela.'; }); },
  cnEntrarEmpresa(){ acao(async c => { if(!c.codigo.trim()) throw new Error('Digite o código de convite.'); const {data, error} = await SY.cli.rpc('entrar_empresa', {p_codigo:c.codigo.trim(), p_meu_nome:meuNome()}); if(error) throw error; c.codigo = ''; await carregarEmpresas(); if(SY.espera) c.msg = 'Pedido enviado. Avise o gestor para liberar você.'; }); },
  cnTrocarEmpresa(id){ acao(async () => { const e = SY.empresas.find(x=>x.id===id); if(e) await usarEmpresa(e); }); },
  cnVerificar(){ acao(async c => { await carregarEmpresas(); if(SY.espera && !SY.empresa) c.msg = 'Ainda não foi liberado.'; }); },
  cnSincronizar(){ acao(async () => { await ciclo(); if(SY.status==='erro') throw new Error(SY.erro); ui.conta.msg = 'Tudo sincronizado.'; }); },
  cnNovoCodigo(){ acao(async () => { const {data, error} = await SY.cli.rpc('novo_codigo_convite', {p_empresa:SY.empresa.id}); if(error) throw error; SY.empresa.codigo_convite = data; ui.conta.msg = 'Código novo gerado. O antigo não vale mais.'; }); },
  cnAvisosOk(){ SM.avisos = []; salvarSM(); render(); },
  cnSair(){ acao(async () => { if(SY.empresa){ await enviar(); contarPend(); if(SY.pend) throw new Error('Há '+SY.pend+' lançamento(s) deste aparelho que ainda não foram enviados. Conecte à internet, toque em Sincronizar agora e depois saia.'); } if(SY.canal){ SY.cli.removeChannel(SY.canal); SY.canal = null; } await SY.cli.auth.signOut(); SY.sessao = null; SY.espera = null; limparAparelho(); SY.status = 'desligado'; }); }
});
function meuNome(){ if(SY.membro && SY.membro.nome) return SY.membro.nome; const m = SY.sessao && SY.sessao.user && SY.sessao.user.user_metadata; return (m && m.nome) || ui.conta.nome.trim() || (SY.sessao && SY.sessao.user.email) || ''; }

// ================= Tela =================
const STATUS_TXT = {desligado:'Sem conta', conectando:'Conectando…', ok:'Sincronizado', enviando:'Enviando…', offline:'Sem internet', erro:'Erro na sincronização'};
function statusLinha(){
  if(!podeSync()) return '';
  const cor = {ok:'#2E9A1E', enviando:'#C98A1B', conectando:'#C98A1B', offline:'#6A5317', erro:'#B3261E', desligado:'#8A958C'}[SY.status];
  return '<span class="sy-dot" style="background:'+cor+'"></span>'+esc(STATUS_TXT[SY.status]||'')+(SY.empresa?' · '+esc(SY.empresa.nome):'')+((SM.avisos||[]).length?' · <b>ver aviso</b>':'')+(SY.pend && SY.status!=='ok'?' · '+SY.pend+' pendente(s)':'');
}
function vConta(){
  const c = ui.conta;
  let h = '<div class="conta-wrap"><span class="pgcode">Pág. 00002</span><h1 style="font-size:26px;margin-bottom:4px">Conta e sincronização</h1><p class="mut" style="margin:0 0 14px">Entre com sua conta para todos da empresa verem os mesmos dados. Sem internet o app continua funcionando e manda tudo depois.</p>';
  if(!(window.PWA && PWA.ativo)) return h + '<div class="note n-info">A conta e a sincronização funcionam no app instalado (o endereço próprio do MeuIAgro). Aqui no claude.ai os dados ficam só neste aparelho.</div></div>';
  if(!configOk()) return h + '<div class="note n-warn">O banco de dados (Supabase) ainda não foi ligado a este app. Assim que for, esta tela mostra o login.</div></div>';
  if(!SY.cli) return h + '<div class="note n-info"><span class="spin d"></span>Carregando…</div></div>';
  h += (c.err?'<div class="note n-red" role="alert" style="margin-bottom:12px">'+esc(c.err)+'</div>':'')+(c.msg?'<div class="note n-ok" role="status" style="margin-bottom:12px">'+esc(c.msg)+'</div>':'');
  const dis = c.ocupado ? 'disabled' : '';
  if(c.modo==='novaSenha') return h + '<div class="card stack"><h2 style="font-size:18px">Nova senha</h2><label class="f"><span>Nova senha</span><input class="i" type="password" autocomplete="new-password" oninput="A.cnSet(\'senha\',this.value)"></label><button class="btn pri" '+dis+' onclick="A.cnNovaSenha()">Salvar nova senha</button></div></div>';
  if(!SY.sessao && SM.membro) h += '<div class="note n-info" style="margin-bottom:12px">Entre de novo para continuar na '+esc(SM.empresaNome || 'empresa')+'.</div>';
  if(!SY.sessao){
    const criar = c.modo==='criar';
    return h + '<div class="card stack"><div class="seg2"><button class="opcao'+(!criar?' on':'')+'" aria-pressed="'+!criar+'" onclick="A.cnModo(\'entrar\')"><b>Entrar</b><small>Já tenho conta</small></button><button class="opcao'+(criar?' on':'')+'" aria-pressed="'+criar+'" onclick="A.cnModo(\'criar\')"><b>Criar conta</b><small>Primeiro acesso</small></button></div>'+
      '<form class="stack" onsubmit="event.preventDefault();A.'+(criar?'cnCriarConta':'cnEntrar')+'()">'+
      (criar?'<label class="f"><span>Seu nome</span><input class="i" autocomplete="name" value="'+esc(c.nome)+'" oninput="A.cnSet(\'nome\',this.value)" placeholder="Ex.: João da Silva"></label>':'')+
      '<label class="f"><span>E-mail</span><input class="i" type="email" autocomplete="email" inputmode="email" value="'+esc(c.email)+'" oninput="A.cnSet(\'email\',this.value)"></label>'+
      '<label class="f"><span>Senha'+(criar?' <span class="h">pelo menos 6 caracteres</span>':'')+'</span><input class="i" type="password" autocomplete="'+(criar?'new-password':'current-password')+'" oninput="A.cnSet(\'senha\',this.value)"></label>'+
      '<button type="submit" class="btn pri" '+dis+'>'+(c.ocupado?'<span class="spin"></span>':'')+(criar?'Criar conta':'Entrar')+'</button></form>'+
      (!criar?'<button class="linkbtn" style="align-self:flex-start" onclick="A.cnEsqueci()">Esqueci a senha</button>':'')+'</div></div>';
  }
  const email = SY.sessao.user.email;
  if(!SY.empresa && SY.espera){
    return h + '<div class="card stack"><h2 style="font-size:20px">Esperando o gestor liberar</h2><p style="margin:0">Seu pedido para entrar na <b>'+esc(SY.espera.nome)+'</b> foi enviado. O gestor libera você em <b>Usuários</b> (pág. 81101) e escolhe o seu perfil.</p><div class="row"><button class="btn pri" '+dis+' onclick="A.cnVerificar()">Verificar de novo</button><button class="btn" '+dis+' onclick="A.cnSair()">Sair da conta</button></div></div></div>';
  }
  if(!SY.empresa){
    return h + '<div class="card stack" style="margin-bottom:14px"><p style="margin:0">Você entrou como <b>'+esc(email)+'</b>. Agora ligue este aparelho a uma empresa:</p></div>'+
      (SY.empresas.length>1?'<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Suas empresas</h2>'+SY.empresas.map(e=>'<button class="btn" '+dis+' onclick="A.cnTrocarEmpresa(\''+e.id+'\')">'+esc(e.nome)+'</button>').join('')+'</div>':'')+
      '<div class="grid2" style="align-items:start"><div class="card stack"><h2 style="font-size:18px">Sou o dono</h2><p class="mut" style="margin:0;font-size:14px">Crie a empresa. Os dados deste aparelho vão para ela e você recebe um código para convidar os técnicos.</p><label class="f"><span>Nome da empresa</span><input class="i" value="'+esc(c.empresaNome)+'" oninput="A.cnSet(\'empresaNome\',this.value)" placeholder="Ex.: Agropecuária Andrade"></label><button class="btn pri" '+dis+' onclick="A.cnCriarEmpresa()">Criar empresa</button></div>'+
      '<div class="card stack"><h2 style="font-size:18px">Fui convidado</h2><p class="mut" style="margin:0;font-size:14px">Digite o código que o gestor te mandou. Depois que ele liberar, os dados da empresa vêm para este aparelho e entram no lugar dos que estão aqui.</p><label class="f"><span>Código de convite</span><input class="i big-in" style="text-transform:uppercase;letter-spacing:.1em" value="'+esc(c.codigo)+'" oninput="A.cnSet(\'codigo\',this.value)" placeholder="Ex.: 3F9A1C2B"></label><button class="btn pri" '+dis+' onclick="A.cnEntrarEmpresa()">Entrar na empresa</button></div></div>'+
      '<div class="row" style="margin-top:14px"><button class="btn" '+dis+' onclick="A.cnSair()">Sair da conta</button></div></div>';
  }
  const e = SY.empresa;
  if((SM.avisos||[]).length) h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Lançamento que precisa ser refeito</h2><p style="margin:0">Outra pessoa já tinha usado o mesmo código. Ficou valendo o dela. Lance de novo:</p><ul style="margin:0;padding-left:20px">'+SM.avisos.map(a => '<li>'+esc((CRUD[a.c] ? CRUD[a.c].title : a.c)+' '+a.id+(a.n ? ' · '+a.n : ''))+'</li>').join('')+'</ul><button class="btn" style="align-self:flex-start" onclick="A.cnAvisosOk()">Já refiz</button></div>';
  if(SY.carregando) h += '<div class="note n-info" style="margin-bottom:12px"><span class="spin d"></span>Trazendo os dados da empresa…</div>';
  h += '<div class="card stack" style="margin-bottom:14px"><div class="row" style="justify-content:space-between"><div><span class="mut" style="font-size:13px">Empresa</span><br><b style="font-size:20px">'+esc(e.nome)+'</b></div><span class="badge b-ok">'+esc(PERFIL_NOME[SY.membro.perfil])+'</span></div>'+
    '<div class="kv"><div><span>Você</span><b>'+esc(email)+'</b></div><div><span>Situação</span><b>'+statusLinha()+'</b></div><div><span>Última sincronização</span><b>'+(SY.ultimo?SY.ultimo.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—')+'</b></div><div><span>Pendentes neste aparelho</span><b>'+SY.pend+'</b></div></div>'+
    (SY.status==='erro'?'<div class="note n-red">'+esc(msgErro(SY.erro))+'</div>':'')+
    '<div class="row"><button class="btn pri" '+dis+' onclick="A.cnSincronizar()">Sincronizar agora</button>'+(SY.empresas.length>1?SY.empresas.filter(x=>x.id!==e.id).map(x=>'<button class="btn" '+dis+' onclick="A.cnTrocarEmpresa(\''+x.id+'\')">Trocar para '+esc(x.nome)+'</button>').join(''):'')+'</div></div>';
  if(gestorConta()) h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Usuários</h2><p class="mut" style="margin:0">Convide pessoas, libere e escolha o perfil de cada uma.</p><button class="btn" onclick="A.pg(\'81101\')">Abrir Usuários</button></div>';
  h += '<p class="mut" style="font-size:13px">Seus relatórios salvos e a marcação "Este sou eu" ficam só neste aparelho. Se duas pessoas mudarem o mesmo registro ao mesmo tempo, vale a última gravação. Ao sair, os dados da empresa são apagados deste aparelho; eles continuam guardados no banco.</p><button class="btn" '+dis+' onclick="A.cnSair()">Sair da conta</button></div>';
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
