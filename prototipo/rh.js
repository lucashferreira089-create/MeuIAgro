// =====================================================================
// MeuIAGRO — COLABORADORES E TÉCNICOS (módulo 61, Gestão de RH)
//   61101 Cadastro de colaboradores e técnicos: nome, função, WhatsApp,
//         fazendas que atende, se recebe relatórios e "Este sou eu".
// O assistente usa este cadastro para mandar relatórios no WhatsApp.
// Números de telefone NUNCA vão no código (o app é público): cada um
// cadastra o seu no próprio aparelho.
// Carregado depois do fazendas.js e antes do assistente.js.
// =====================================================================

const FUNCOES = [['gestor','Proprietário / gestor'],['agronomo','Agrônomo'],['tecnico','Técnico de campo'],['encarregado','Encarregado / líder'],['operador','Operador'],['escritorio','Escritório']];
// WhatsApp no formato internacional (só números, com 55 do Brasil)
function whatsNum(v){
  let d = String(v||'').replace(/\D/g,'');
  if(!d) return '';
  if(d.length===10 || d.length===11) d = '55' + d;
  return /^55\d{10,11}$/.test(d) ? d : '';
}
const whatsFmt = v => { const d = whatsNum(v); return d ? '('+d.slice(2,4)+') '+d.slice(4, d.length-4)+'-'+d.slice(-4) : ''; };
const colab = id => byId('colaboradores', id);
const eu = () => (S.colaboradores||[]).find(c => c.eu) || null;
const comWhats = () => (S.colaboradores||[]).filter(c => c.ativo!==false && whatsNum(c.whatsapp));

function seedRH(d){
  // Exemplos SEM telefone: o WhatsApp de verdade cada um cadastra no app
  d.colaboradores = [
    {id:'CB1', nome:'Ana Ribeiro', funcao:'agronomo', whatsapp:'', email:'', fazendas:['PR1','PR2','PR3','PR4','PR5'], recebeRel:true, eu:false, ativo:true},
    {id:'CB2', nome:'Carlos Mendes', funcao:'agronomo', whatsapp:'', email:'', fazendas:['PR6','PR7','PR8','PR9','PR10'], recebeRel:true, eu:false, ativo:true},
    {id:'CB3', nome:'Técnico de campo — Boa Vista', funcao:'tecnico', whatsapp:'', email:'', fazendas:['PR1'], recebeRel:false, eu:false, ativo:true},
    {id:'CB4', nome:'Encarregado da Frente 01', funcao:'encarregado', whatsapp:'', email:'', fazendas:['PR1','PR3'], recebeRel:false, eu:false, ativo:true}
  ];
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ const d = _seed(); const meus = (S && S.colaboradores || []).filter(c => !/^CB\d$/.test(c.id)); seedRH(d); d.colaboradores = d.colaboradores.concat(meus); return d; }; }
if(!S.colaboradores){ seedRH(S); save(); }

PAGES.push({pg:'61101', n:'Cadastro de colaboradores e técnicos', crud:'colaboradores'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
GESTOES.find(g=>g.id==='rh').mods[0].n = 'Colaboradores e técnicos';

CRUD.colaboradores = {title:'Colaborador', label:o=>o.nome, cols:['nome','funcao','whatsapp','fazendas','recebeRel','eu'], fields:[
  {k:'nome', l:'Nome', t:'text', req:true, wide:true, ph:'Ex.: João da Silva'},
  {k:'funcao', l:'Função', t:'opt', req:true, opts:FUNCOES},
  {k:'whatsapp', l:'WhatsApp (com DDD)', t:'text', ph:'Ex.: (18) 99999-9999', h:'Vê quem abre a Gestão de RH'},
  {k:'email', l:'E-mail', t:'text', h:'Opcional'},
  {k:'fazendas', l:'Fazendas que atende', t:'refs', ref:'propriedades', wide:true},
  {k:'recebeRel', l:'Recebe relatórios no WhatsApp', t:'bool', def:true},
  {k:'eu', l:'Este sou eu (dono deste celular)', t:'bool', h:'O assistente manda para este número quando você pedir "me manda"'},
  {k:'ativo', l:'Ativo', t:'bool', def:true}
],
  validar:(d) => { if(String(d.whatsapp||'').trim() && !whatsNum(d.whatsapp)) return 'WhatsApp inválido. Digite com DDD, por exemplo (18) 99999-9999.'; return ''; },
  before:(d) => { if(d.whatsapp) d.whatsapp = whatsFmt(d.whatsapp); },
  after:(d) => { if(d.eu) S.colaboradores.forEach(c => { if(c.id!==d.id) c.eu = false; }); }
};
REFS_EXTRA.colaboradores = [];
{ const _show = showVal; showVal = function(f, v){ if(f && f.k==='funcao' && f.opts===FUNCOES) return esc((FUNCOES.find(x=>x[0]===v)||[v,v||'—'])[1]); if(f && f.k==='whatsapp') return v ? esc(v) : '<span class="mut">sem WhatsApp</span>'; return _show(f, v); }; }
// O "+ Novo" do cadastro já vem como "eu" quando ainda não há ninguém marcado
{ const _novo = A.cNovo; A.cNovo = function(){ _novo.call(A); if(ui.crud && ui.crud.ent==='colaboradores' && !eu()) ui.crud.draft.eu = true; render(); }; }

ui.route = parseRoute(location.hash);
render();
