// =====================================================================
// MeuIAgro — WHATSAPP AUTOMÁTICO (pág. 61102)
// Com o WhatsApp oficial configurado no Cloudflare (worker/whatsapp.js), o
// relatório do assistente chega sozinho no WhatsApp da pessoa, sem abrir o
// app de mensagens. Sem isso, continua o jeito antigo (link wa.me).
// A chave de envio fica só neste aparelho (localStorage), nunca no código
// nem na sincronização.
// =====================================================================

const WA_KEY = 'meuiagro-whats';
const WA = Object.assign({chave:'', auto:true}, (() => { try{ return JSON.parse(localStorage.getItem(WA_KEY)) || {}; }catch(e){ return {}; } })());
const salvarWA = () => { try{ localStorage.setItem(WA_KEY, JSON.stringify({chave:WA.chave, auto:WA.auto})); }catch(e){} };
let waStatus = null;   // {ligado, recebe} vindo do Cloudflare
const waNoServidor = () => window.top === window && /^https?:$/.test(location.protocol);
async function waVerStatus(){
  if(!waNoServidor()) return;
  try{ const r = await fetch('/api/whatsapp/status', {cache:'no-store'}); waStatus = r.ok ? await r.json() : {ligado:false, recebe:false, fora:true}; }
  catch(e){ waStatus = {ligado:false, recebe:false, fora:true}; }
  if(ui.route==='p61102' || ui.route==='assistente') render();
}
const waLigado = () => !!(waStatus && waStatus.ligado && WA.chave);

async function waMandar(num, titulo, texto){
  const r = await fetch('/api/whatsapp/enviar', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({chave:WA.chave, para:num, titulo, texto})});
  let j = {}; try{ j = await r.json(); }catch(e){}
  if(!r.ok || !j.ok) throw new Error(j.erro || 'Não foi possível enviar agora.');
  return j;
}
async function waEnviarMsg(m, destino){
  m.envio = {st:'enviando', nome:destino.nome}; render();
  try{
    const j = await waMandar(destino.num, m.dash ? m.dash.titulo : 'Resposta do assistente', textoWhats(m));
    m.envio = {st:'ok', nome:destino.nome, modo:j.modo};
  }catch(e){ m.envio = {st:'erro', nome:destino.nome, erro:e.message, num:destino.num}; }
  render();
}
// chamado pelo assistente quando o pedido diz "me manda no WhatsApp" / "manda pro Carlos"
function waAutoEnviar(destino, m){
  if(!waLigado() || !WA.auto || !destino || !destino.num) return false;
  waEnviarMsg(m, destino); return true;
}

Object.assign(A, {
  waEnviar(i, quem){
    const m = ui.chat[i]; if(!m) return;
    const c = quem==='eu' ? eu() : (S.colaboradores||[]).find(x => x.id===quem);
    if(!c || !whatsNum(c.whatsapp)) return A.pg('61101', {});
    waEnviarMsg(m, {nome:quem==='eu' ? 'você' : c.nome.split(' ')[0], num:whatsNum(c.whatsapp)});
  },
  waChave(v){ WA.chave = String(v||'').trim(); },
  waSalvar(){ salvarWA(); ui.waMsg = WA.chave ? 'Chave salva neste aparelho.' : 'Chave apagada deste aparelho.'; render(); },
  waAuto(v){ WA.auto = !!v; salvarWA(); render(); },
  async waTeste(){
    const me = eu();
    if(!me || !whatsNum(me.whatsapp)){ ui.waMsg = 'Cadastre o seu WhatsApp na pág. 61101 e marque "Este sou eu".'; return render(); }
    ui.waMsg = 'Enviando…'; render();
    try{ const j = await waMandar(whatsNum(me.whatsapp), 'Teste do MeuIAgro', '*MeuIAgro*\nTeste de envio automático. Se você recebeu esta mensagem, está tudo certo ✅');
      ui.waMsg = j.modo==='modelo' ? 'Enviado pelo modelo aprovado (você não falou com o número nas últimas 24 h). Confira o WhatsApp.' : 'Enviado! Confira o seu WhatsApp.'; }
    catch(e){ ui.waMsg = e.message; }
    render();
  }
});

// ---------- botões de WhatsApp no assistente ----------
{ const _bw = botoesWhats;
  botoesWhats = function(m){
    if(!waLigado()) return _bw(m);
    const i = ui.chat.indexOf(m), meu = eu(), meuNum = meu && whatsNum(meu.whatsapp), outros = comWhats().filter(c => !meu || c.id!==meu.id);
    const e = m.envio;
    let h = '';
    if(e) h += '<p class="wa-st '+(e.st==='erro'?'erro':e.st==='ok'?'ok':'')+'" role="status">'+(e.st==='enviando' ? '<span class="spin d"></span>Enviando para '+(e.nome==='você'?'o seu WhatsApp':esc(e.nome))+'…' : e.st==='ok' ? (e.nome==='você' ? '✓ Enviado para o seu WhatsApp' : '✓ Enviado no WhatsApp de '+esc(e.nome))+(e.modo==='modelo'?' (como aviso resumido, porque passaram 24 h sem conversa)':'') : esc(e.erro)+(e.num?' <a href="'+linkWhats(e.num, m)+'" target="_blank" rel="noopener">Abrir o WhatsApp e enviar</a>':''))+'</p>';
    h += meuNum ? '<button type="button" class="btn sm whats" onclick="A.waEnviar('+i+',\'eu\')" '+(e&&e.st==='enviando'?'disabled':'')+'>'+ICO_WHATS+'Enviar no meu WhatsApp</button>'
                : '<button type="button" class="btn sm whats" onclick="A.pg(\'61101\',{})">'+ICO_WHATS+'Cadastrar meu WhatsApp</button>';
    h += '<details class="whats-para"><summary class="btn sm">Enviar para…</summary><div class="wp-lista">'+
      outros.map(c => '<button type="button" onclick="A.waEnviar('+i+',\''+c.id+'\')"><b>'+esc(c.nome)+'</b><span>'+esc((FUNCOES.find(f=>f[0]===c.funcao)||['',''])[1])+' · '+esc(whatsFmt(c.whatsapp))+'</span></button>').join('')+
      (outros.length ? '' : '<a href="#p61101" onclick="event.preventDefault();A.pg(\'61101\',{})"><b>Cadastrar WhatsApp dos técnicos</b><span>Pág. 61101</span></a>')+
      '<a href="'+linkWhats('', m)+'" target="_blank" rel="noopener"><b>Outro contato</b><span>abre o seu WhatsApp para escolher</span></a></div></details>';
    return h;
  };
}

// ---------- Pág. 61102: configuração ----------
PAGES.push({pg:'61102', n:'WhatsApp automático', view:'vWhatsapp'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
window.vWhatsapp = function(P){
  const st = waStatus, me = eu(), host = location.host || 'seu-endereco';
  const linha = (ok, t, s) => '<div class="wa-lin"><span class="badge '+(ok?'b-ok':'b-warn')+'">'+(ok?'Sim':'Não')+'</span><div><b>'+t+'</b><br><span class="mut">'+s+'</span></div></div>';
  let h = '<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>WhatsApp automático</h1><p>Os relatórios do assistente chegam sozinhos no WhatsApp, sem precisar abrir o app de mensagens. Quem mandar mensagem para o número do MeuIAgro recebe um link que monta o relatório.</p></div></div>';
  h += '<div class="card stack"><h2>Como está</h2>';
  if(!waNoServidor()) h += '<div class="note">Esta configuração funciona no app instalado (endereço do Cloudflare). Aqui dentro do claude.ai o envio continua pelo botão que abre o WhatsApp.</div>';
  else if(!st) h += '<p class="mut"><span class="spin d"></span>Consultando o serviço…</p>';
  else h += linha(st.ligado, 'Envio configurado no Cloudflare', st.ligado ? 'O número do MeuIAgro está pronto para enviar.' : 'Falta colocar os segredos do WhatsApp no Cloudflare (passo a passo abaixo).')+
    linha(st.recebe, 'Recebe mensagens', st.recebe ? 'Quem escrever para o número recebe a resposta com o link do relatório.' : 'Falta ligar o webhook na Meta (passo 5).')+
    linha(!!WA.chave, 'Chave de envio neste aparelho', WA.chave ? 'Este aparelho pode enviar.' : 'Digite a chave abaixo (o gestor sabe qual é).');
  h += '</div>';
  h += '<div class="card stack"><h2>Neste aparelho</h2>'+(ui.waMsg?'<div class="note" role="status">'+esc(ui.waMsg)+'</div>':'')+
    '<div class="formgrid"><label class="f">Chave de envio <span class="h">Fica só neste aparelho</span><input class="i" type="password" autocomplete="off" value="'+esc(WA.chave)+'" oninput="A.waChave(this.value)" placeholder="Digite a chave"></label></div>'+
    '<label class="f" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" '+(WA.auto?'checked':'')+' onchange="A.waAuto(this.checked)" style="width:22px;height:22px;accent-color:var(--g)">Quando eu pedir "me manda no WhatsApp", enviar sozinho</label>'+
    '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" onclick="A.waSalvar()">Salvar</button><button class="btn" onclick="A.waTeste()" '+(waLigado()?'':'disabled')+'>Mandar teste para mim'+(me?' ('+esc(me.nome.split(' ')[0])+')':'')+'</button></div>'+
    (me && whatsNum(me.whatsapp) ? '' : '<p class="mut" style="margin:0">Para o teste, cadastre o seu WhatsApp na <a href="#p61101" onclick="event.preventDefault();A.pg(\'61101\',{})">pág. 61101</a> e marque "Este sou eu".</p>')+'</div>';
  h += '<details class="card"><summary><b>Passo a passo para o gestor (uma vez só)</b></summary><ol class="wa-passos">'+
    '<li>Em <b>developers.facebook.com</b>, crie um app do tipo <b>Empresa</b> e adicione o produto <b>WhatsApp</b>. A Meta dá um número de teste grátis (manda para até 5 números cadastrados em "Para").</li>'+
    '<li>Copie o <b>Phone number ID</b> e, em Configurações do app → Básico, o <b>App secret</b>.</li>'+
    '<li>No Meta Business, crie um <b>usuário do sistema</b> com acesso ao app e gere um <b>token permanente</b> com as permissões <i>whatsapp_business_messaging</i> e <i>whatsapp_business_management</i>.</li>'+
    '<li>No painel da <b>Cloudflare</b> → Workers → <b>meuiagro</b> → Configurações → Variáveis e segredos, adicione como <b>Segredo</b>: WHATS_TOKEN, WHATS_NUMERO_ID, WHATS_APP_SECRET, WHATS_CHAVE_ENVIO (uma senha que você inventa e passa para a equipe) e WHATS_VERIFICACAO (outra palavra que você inventa).</li>'+
    '<li>Na Meta, em WhatsApp → Configuração → <b>Webhook</b>: endereço <code>https://'+esc(host)+'/api/whatsapp/webhook</code>, token de verificação = a palavra do WHATS_VERIFICACAO. Depois marque o campo <b>messages</b>.</li>'+
    '<li>Em Modelos de mensagem, crie o modelo <b>relatorio_meuiagro</b> (categoria Utilidade, idioma Português (BR)) com o texto: <i>📊 Relatório {{1}} do MeuIAgro: {{2}}</i>. Ele é usado quando a pessoa não falou com o número nas últimas 24 horas.</li>'+
    '<li>Aqui nesta tela, digite a chave de envio e toque em <b>Mandar teste para mim</b>.</li></ol>'+
    '<p class="mut" style="margin:0">Custos: conversas que a pessoa começa e respostas em até 24 h não são cobradas; mensagens fora desse prazo (modelo) podem ser cobradas pela Meta, centavos por mensagem. O número de teste é grátis. Nunca mande o token por mensagem: ele vai só no painel da Cloudflare.</p></details>';
  return h;
};
{ const _go = A.go; A.go = function(r, o){ const x = _go.call(A, r, o); if((r==='p61102' || r==='assistente') && !waStatus) waVerStatus(); return x; }; }
{ const _pg = A.pg; A.pg = function(pg, o){ ui.waMsg = ''; const x = _pg.call(A, pg, o); if(pg==='61102') waVerStatus(); return x; }; }
waVerStatus();
