// =====================================================================
// MeuIAgro — WhatsApp oficial (WhatsApp Cloud API, da Meta) pelo Cloudflare
//
// POST /api/whatsapp/enviar   o app manda um relatório para um número
// POST /api/whatsapp/recado   recado automático, só para o número do dono (WHATS_RECADO_PARA)
// GET  /api/whatsapp/status   diz se o envio está configurado (sem revelar nada)
// GET  /api/whatsapp/webhook  confirmação do endereço pela Meta
// POST /api/whatsapp/webhook  mensagens que chegam no número do MeuIAgro
//
// Chaves e senhas ficam SÓ nos segredos do Worker (painel da Cloudflare →
// meuiagro → Configurações → Variáveis e segredos), nunca no código:
//   WHATS_TOKEN         token de acesso da Meta (permanente, de usuário do sistema)
//   WHATS_NUMERO_ID     "Phone number ID" do número do MeuIAgro
//   WHATS_CHAVE_ENVIO   senha que o gestor digita no app para liberar o envio
//   WHATS_APP_SECRET    "App secret" do app na Meta (confere que a mensagem veio da Meta)
//   WHATS_VERIFICACAO   palavra combinada para a Meta confirmar o webhook
//   WHATS_MODELO        (opcional) nome do modelo aprovado; padrão relatorio_meuiagro
//   WHATS_RECADO_CHAVE  (opcional) senha só do recado; precisa ter 24 letras ou mais e ser
//                       diferente da WHATS_CHAVE_ENVIO
//   WHATS_RECADO_PARA   (opcional) número que recebe o recado, com DDD
//
// Regra da Meta: texto livre só dentro de 24 h depois que a pessoa falou com o
// número. Fora disso, só modelo aprovado: o envio tenta texto e, se a Meta
// recusar por isso, manda o modelo com o título e um resumo em uma linha.
// Não guardamos nem registramos o conteúdo das mensagens.
// =====================================================================

const GRAPH = 'https://graph.facebook.com/v23.0/';
const LIMITE_TEXTO = 4000;

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function hmac(segredo, corpo){
  const k = await crypto.subtle.importKey('raw', enc.encode(segredo), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(corpo)));
}
// comparação em tempo constante (não deixa adivinhar a senha pelo tempo de resposta)
async function iguais(a, b){
  if(typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const [x, y] = await Promise.all([hmac('cmp', a), hmac('cmp', b)]);
  let d = 0; for(let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
const numero = v => { const d = String(v || '').replace(/\D/g, ''); const n = d.length === 10 || d.length === 11 ? '55' + d : d; return /^55\d{10,11}$/.test(n) ? n : ''; };
const uteis = env => !!(env.WHATS_TOKEN && env.WHATS_NUMERO_ID && env.WHATS_CHAVE_ENVIO);
const resposta = (dados, status) => new Response(JSON.stringify(dados), {status:status || 200, headers:{'content-type':'application/json; charset=utf-8', 'cache-control':'no-store'}});

async function graph(env, corpo){
  const r = await fetch(GRAPH + env.WHATS_NUMERO_ID + '/messages', {method:'POST',
    headers:{'authorization':'Bearer ' + env.WHATS_TOKEN, 'content-type':'application/json'},
    body:JSON.stringify(Object.assign({messaging_product:'whatsapp', recipient_type:'individual'}, corpo))});
  let j = {}; try{ j = await r.json(); }catch(e){}
  return {ok:r.ok, id:j.messages && j.messages[0] && j.messages[0].id, erro:j.error || null};
}
export const enviarTexto = (env, para, texto) => graph(env, {to:para, type:'text', text:{preview_url:true, body:String(texto).slice(0, LIMITE_TEXTO)}});
// parâmetro de modelo não aceita quebra de linha, tab nem mais de 4 espaços seguidos
const umaLinha = (s, max) => String(s || '').replace(/[*_~]/g, '').replace(/\s*\n+\s*/g, ' · ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
function enviarModelo(env, para, titulo, texto){
  return graph(env, {to:para, type:'template', template:{name:env.WHATS_MODELO || 'relatorio_meuiagro', language:{code:'pt_BR'},
    components:[{type:'body', parameters:[{type:'text', text:umaLinha(titulo, 60) || 'Relatório'}, {type:'text', text:umaLinha(texto, 900) || '-'}]}]}});
}
// erros da Meta em português simples
function explicar(e){
  if(!e) return 'O WhatsApp não aceitou a mensagem.';
  const c = e.code;
  if(c === 190) return 'O token da Meta venceu ou está errado. Gere um token permanente e troque o segredo WHATS_TOKEN.';
  if(c === 131030) return 'Este número ainda não está liberado na conta de teste da Meta. Cadastre-o em "Para" no painel da Meta.';
  if(c === 131026) return 'Esse número não recebe mensagens do WhatsApp (não tem WhatsApp ou é inválido).';
  if(c === 132001) return 'O modelo de mensagem ainda não foi aprovado pela Meta (ou o nome está diferente).';
  if(c === 131056 || c === 130429) return 'Muitas mensagens seguidas para esse número. Tente de novo em alguns minutos.';
  if(c === 100) return 'A Meta recusou os dados do envio. Confira o WHATS_NUMERO_ID.';
  return 'O WhatsApp recusou: ' + (e.error_user_msg || e.message || 'erro ' + c);
}

async function enviar(request, env){
  if(!uteis(env)) return resposta({ok:false, erro:'O envio automático ainda não foi configurado no Cloudflare.'}, 503);
  let b; try{ b = await request.json(); }catch(e){ return resposta({ok:false, erro:'Pedido inválido.'}, 400); }
  if(!(await iguais(String(b.chave || request.headers.get('x-meuiagro-chave') || ''), env.WHATS_CHAVE_ENVIO)))
    return resposta({ok:false, erro:'Chave de envio errada. Confira na pág. 61102.'}, 401);
  const para = numero(b.para), texto = String(b.texto || '').trim();
  if(!para) return resposta({ok:false, erro:'Número de WhatsApp inválido.'}, 400);
  if(!texto) return resposta({ok:false, erro:'Mensagem vazia.'}, 400);
  let r = await enviarTexto(env, para, texto);
  if(r.ok) return resposta({ok:true, modo:'texto', id:r.id});
  // fora da janela de 24 h: manda o modelo aprovado
  if(r.erro && (r.erro.code === 131047 || r.erro.code === 470)){
    r = await enviarModelo(env, para, b.titulo, texto);
    if(r.ok) return resposta({ok:true, modo:'modelo', id:r.id});
  }
  return resposta({ok:false, erro:explicar(r.erro)}, 502);
}

// Recado automático (tarefa agendada do Claude). O destino é fixo no servidor: quem tiver a
// senha do recado não consegue mandar mensagem para mais ninguém.
// Vai primeiro pelo modelo aprovado, porque fora das 24 h a Meta pode aceitar o texto livre na
// hora e descartar depois. Se o modelo não existir ou não estiver aprovado, tenta o texto.
async function recado(request, env){
  const para = numero(env.WHATS_RECADO_PARA), senha = String(env.WHATS_RECADO_CHAVE || '');
  if(!env.WHATS_TOKEN || !env.WHATS_NUMERO_ID || !para || senha.length < 24 || senha === env.WHATS_CHAVE_ENVIO)
    return resposta({ok:false, erro:'O recado automático ainda não foi configurado no Cloudflare.'}, 503);
  if(!(await iguais(request.headers.get('x-recado-chave') || '', senha))) return resposta({ok:false, erro:'Senha do recado errada.'}, 401);
  let b; try{ b = await request.json(); }catch(e){ return resposta({ok:false, erro:'Pedido inválido.'}, 400); }
  const texto = String((b && b.texto) || '').trim();
  if(!texto) return resposta({ok:false, erro:'Mensagem vazia.'}, 400);
  let r = await enviarModelo(env, para, b.titulo || 'do dia', texto), modo = 'modelo';
  if(!r.ok && r.erro && [132000, 132001, 132015, 132016].includes(r.erro.code)){ r = await enviarTexto(env, para, texto); modo = 'texto'; }
  return r.ok ? resposta({ok:true, modo, id:r.id}) : resposta({ok:false, erro:explicar(r.erro)}, 502);
}

// ---------- mensagens que chegam ----------
const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const AJUDA = 'Olá! Aqui é o *MeuIAgro* 🌱\n\nPeça um relatório do seu jeito, por exemplo:\n• chuva dos últimos 7 dias\n• contas a pagar esta semana\n• como está o plantio\n• resumo da fazenda hoje\n\nEu mando um link: toque nele, o app monta o relatório com os dados do seu aparelho e devolve aqui.';
export function respostaPara(texto, de, origem){
  const t = semAcento(texto).trim();
  if(!t || /^(oi+|ola|bom dia|boa tarde|boa noite|menu|ajuda|help|\?)[!. ]*$/.test(t)) return AJUDA;
  const link = origem + '/?pedido=' + encodeURIComponent(String(texto).trim().slice(0, 300)) + '&whats=' + de;
  if(/^(feito|ok|pronto|fiz|concluido|terminei)\b/.test(t)) return '✅ Toque para marcar como feito na sua agenda:\n' + link;
  if(/^(me )?(lembr|anot|agend|marc)/.test(t)) return '📅 Toque para anotar na sua agenda:\n' + link;
  return '📊 Pedido recebido: _' + String(texto).trim().slice(0, 200) + '_\n\nToque para montar o relatório no MeuIAgro (ele volta aqui no WhatsApp):\n' + link;
}
async function receber(request, env, ctx){
  const corpo = await request.text();
  // só aceita o que vier assinado pela Meta
  if(!env.WHATS_APP_SECRET) return new Response('nao configurado', {status:503});
  const assinatura = (request.headers.get('x-hub-signature-256') || '').replace(/^sha256=/, '');
  if(!(await iguais(assinatura, await hmac(env.WHATS_APP_SECRET, corpo)))) return new Response('assinatura invalida', {status:401});
  let j; try{ j = JSON.parse(corpo); }catch(e){ return new Response('ok'); }
  const origem = new URL(request.url).origin, tarefas = [];
  for(const en of j.entry || []) for(const ch of en.changes || []){
    const v = ch.value || {};
    if(v.metadata && env.WHATS_NUMERO_ID && v.metadata.phone_number_id !== env.WHATS_NUMERO_ID) continue;
    for(const m of v.messages || []){
      const texto = m.type === 'text' ? m.text && m.text.body : m.type === 'button' ? m.button && m.button.text : m.type === 'interactive' ? ((m.interactive || {}).button_reply || {}).title : '';
      const msg = texto ? respostaPara(texto, m.from, origem) : 'Por enquanto eu entendo só mensagens de texto. ' + AJUDA;
      if(uteis(env)) tarefas.push(enviarTexto(env, m.from, msg));
    }
  }
  // responde logo para a Meta; as respostas saem em seguida
  if(tarefas.length) ctx.waitUntil(Promise.allSettled(tarefas));
  return new Response('ok');
}

export async function whatsapp(request, env, ctx, caminho){
  if(caminho === '/api/whatsapp/status') return resposta({ligado:uteis(env), recebe:!!(env.WHATS_APP_SECRET && env.WHATS_VERIFICACAO)});
  if(caminho === '/api/whatsapp/enviar' && request.method === 'POST') return enviar(request, env);
  if(caminho === '/api/whatsapp/recado' && request.method === 'POST') return recado(request, env);
  if(caminho === '/api/whatsapp/webhook'){
    if(request.method === 'GET'){
      const q = new URL(request.url).searchParams;
      if(q.get('hub.mode') === 'subscribe' && env.WHATS_VERIFICACAO && await iguais(q.get('hub.verify_token') || '', env.WHATS_VERIFICACAO))
        return new Response(q.get('hub.challenge') || '', {headers:{'content-type':'text/plain'}});
      return new Response('proibido', {status:403});
    }
    if(request.method === 'POST') return receber(request, env, ctx);
  }
  return resposta({ok:false, erro:'não encontrado'}, 404);
}
