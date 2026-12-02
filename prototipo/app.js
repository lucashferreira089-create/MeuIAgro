// =====================================================================
// MeuIAGRO — protótipo (dados fictícios, guardados só neste navegador)
// Numeração de páginas: G M T SS
//   G  = gestão (1 Agrícola, 2 Automotiva, 3 Suprimentos, 4 Financeira, 5 Comercial, 6 RH, 7 Custeio)
//   M  = módulo dentro da gestão
//   T  = tipo (1 Manutenção/cadastro, 2 Processo, 3 Relatório)
//   SS = sequência
// =====================================================================

// ================= Dados de demonstração =================
function seedDemo(){
  const d = {
    safras: [
      {id:'S2627', codigo:'2026/27', inicio:'2026-07-01', fim:'2027-06-30', ativa:true},
      {id:'S2526', codigo:'2025/26', inicio:'2025-07-01', fim:'2026-06-30', ativa:false}
    ],
    culturas: [
      {id:'BAT', nome:'Batata', cient:'Solanum tuberosum', unidadeProd:'t/ha'},
      {id:'CAN', nome:'Cana-de-açúcar', cient:'Saccharum officinarum', unidadeProd:'t/ha'},
      {id:'AMD', nome:'Amendoim', cient:'Arachis hypogaea', unidadeProd:'sc/ha'}
    ],
    variedades: [
      {id:'V1', cultura:'BAT', nome:'Ágata', ciclo:90, obs:''},
      {id:'V2', cultura:'BAT', nome:'Asterix', ciclo:110, obs:''},
      {id:'V3', cultura:'CAN', nome:'RB867515', ciclo:365, obs:''},
      {id:'V4', cultura:'CAN', nome:'CTC 4', ciclo:365, obs:''},
      {id:'V5', cultura:'AMD', nome:'IAC OL 3', ciclo:125, obs:''},
      {id:'V6', cultura:'AMD', nome:'Granoleico', ciclo:130, obs:''}
    ],
    propriedades: [ {id:'PR1', nome:'Fazenda Demonstração', municipio:'[Município]', uf:'SP', area:220, car:''} ],
    talhoes: [
      {id:'T01', prop:'PR1', nome:'Talhão 01', area:18, safra:'S2627', cultura:'BAT', variedade:'V1'},
      {id:'T02', prop:'PR1', nome:'Talhão 02', area:22, safra:'S2627', cultura:'BAT', variedade:'V2'},
      {id:'T03', prop:'PR1', nome:'Talhão 03', area:45, safra:'S2627', cultura:'CAN', variedade:'V3'},
      {id:'T04', prop:'PR1', nome:'Talhão 04', area:60, safra:'S2627', cultura:'CAN', variedade:'V4'},
      {id:'T05', prop:'PR1', nome:'Talhão 05', area:30, safra:'S2627', cultura:'AMD', variedade:'V5'},
      {id:'T06', prop:'PR1', nome:'Talhão 06', area:25, safra:'S2627', cultura:'AMD', variedade:'V6'}
    ],
    pragas: [
      {id:'traca', nome:'Traça-da-batata', cient:'Phthorimaea operculella', culturas:['BAT'], tipo:'pct', amostra:'Plantas avaliadas', achado:'Plantas com sintoma', unidade:'% de plantas com sintoma', nc:10, st:'aprovado'},
      {id:'moscabranca', nome:'Mosca-branca', cient:'Bemisia tabaci', culturas:['BAT','AMD'], tipo:'media', amostra:'Folhas avaliadas', achado:'Adultos encontrados', unidade:'adultos por folha', nc:2, st:'aprovado'},
      {id:'vaquinha', nome:'Vaquinha (larva-alfinete)', cient:'Diabrotica speciosa', culturas:['BAT','AMD'], tipo:'media', amostra:'Plantas avaliadas', achado:'Adultos encontrados', unidade:'adultos por planta', nc:2, st:'aprovado'},
      {id:'broca', nome:'Broca-da-cana', cient:'Diatraea saccharalis', culturas:['CAN'], tipo:'pct', amostra:'Colmos avaliados', achado:'Colmos atacados', unidade:'% de colmos atacados', nc:3, st:'aprovado'},
      {id:'cigarrinha', nome:'Cigarrinha-das-raízes', cient:'Mahanarva fimbriolata', culturas:['CAN'], tipo:'media', amostra:'Metros avaliados', achado:'Ninfas encontradas', unidade:'ninfas por metro', nc:2, st:'aprovado'},
      {id:'bicudo', nome:'Bicudo-da-cana', cient:'Sphenophorus levis', culturas:['CAN'], tipo:'pct', amostra:'Tocos avaliados', achado:'Tocos atacados', unidade:'% de tocos atacados', nc:5, st:'aprovado'},
      {id:'tripes', nome:'Tripes-do-prateamento', cient:'Enneothrips flavens', culturas:['AMD'], tipo:'media', amostra:'Folíolos avaliados', achado:'Tripes encontrados', unidade:'tripes por folíolo', nc:5, st:'aprovado'},
      {id:'pescoco', nome:'Lagarta-do-pescoço-vermelho', cient:'Stegasta bosquella', culturas:['AMD'], tipo:'pct', amostra:'Plantas avaliadas', achado:'Plantas com dano', unidade:'% de plantas com dano', nc:20, st:'aprovado'}
    ],
    agronomos: [
      {id:'AG1', nome:'Eng. Agr. Ana Ribeiro', crea:'CREA 000000/D (demo)', telefone:''},
      {id:'AG2', nome:'Eng. Agr. Carlos Mendes', crea:'CREA 111111/D (demo)', telefone:''}
    ],
    tiposServico: [
      {id:'TS1', nome:'Aplicação de defensivo', exigeAprov:true},
      {id:'TS2', nome:'Adubação de cobertura', exigeAprov:false},
      {id:'TS3', nome:'Capina mecânica', exigeAprov:false}
    ],
    familias: [
      {id:'01', nome:'Defensivos agrícolas'}, {id:'02', nome:'Fertilizantes e corretivos'}, {id:'03', nome:'Sementes e mudas'},
      {id:'04', nome:'Combustíveis e lubrificantes'}, {id:'05', nome:'Peças e manutenção'}
    ],
    grupos: [
      {id:'0101', fam:'01', nome:'Inseticidas', pdm:'INSETICIDA', attrs:['Ingrediente ativo','Concentração','Formulação','Embalagem']},
      {id:'0102', fam:'01', nome:'Fungicidas', pdm:'FUNGICIDA', attrs:['Ingrediente ativo','Concentração','Formulação','Embalagem']},
      {id:'0103', fam:'01', nome:'Herbicidas', pdm:'HERBICIDA', attrs:['Ingrediente ativo','Concentração','Formulação','Embalagem']},
      {id:'0104', fam:'01', nome:'Adjuvantes', pdm:'ADJUVANTE AGRÍCOLA', attrs:['Tipo','Embalagem']},
      {id:'0201', fam:'02', nome:'Fertilizantes minerais', pdm:'FERTILIZANTE MINERAL', attrs:['Formulação NPK','Natureza física','Embalagem']},
      {id:'0202', fam:'02', nome:'Corretivos de solo', pdm:'CORRETIVO DE ACIDEZ', attrs:['Tipo','PRNT','Embalagem']},
      {id:'0301', fam:'03', nome:'Batata-semente', pdm:'BATATA-SEMENTE', attrs:['Cultivar','Categoria','Calibre']},
      {id:'0302', fam:'03', nome:'Mudas de cana', pdm:'MUDA DE CANA-DE-AÇÚCAR', attrs:['Variedade','Tipo']},
      {id:'0303', fam:'03', nome:'Sementes de amendoim', pdm:'SEMENTE DE AMENDOIM', attrs:['Cultivar','Categoria','Embalagem']},
      {id:'0401', fam:'04', nome:'Combustíveis', pdm:'ÓLEO DIESEL', attrs:['Tipo','Teor de enxofre']},
      {id:'0402', fam:'04', nome:'Lubrificantes', pdm:'ÓLEO LUBRIFICANTE', attrs:['Aplicação','Viscosidade','Embalagem']},
      {id:'0501', fam:'05', nome:'Filtros', pdm:'FILTRO', attrs:['Aplicação','Tipo']}
    ],
    produtos: [
      {id:'P1', grupo:'0101', codigo:'0101.0001', nome:'Inseticida Demo Alfa 200 SC', un:'L', saldo:40, reservado:0, attrs:{'Ingrediente ativo':'Ativo Demo A','Concentração':'200 g/L','Formulação':'Suspensão concentrada (SC)','Embalagem':'Galão 5 L'}},
      {id:'P2', grupo:'0101', codigo:'0101.0002', nome:'Inseticida Demo Beta 480 EC', un:'L', saldo:6, reservado:0, attrs:{'Ingrediente ativo':'Ativo Demo B','Concentração':'480 g/L','Formulação':'Concentrado emulsionável (EC)','Embalagem':'Galão 1 L'}},
      {id:'P3', grupo:'0101', codigo:'0101.0003', nome:'Inseticida Demo Gama 70 WG', un:'kg', saldo:12, reservado:0, attrs:{'Ingrediente ativo':'Ativo Demo C','Concentração':'700 g/kg','Formulação':'Granulado dispersível (WG)','Embalagem':'Pacote 1 kg'}},
      {id:'P4', grupo:'0101', codigo:'0101.0004', nome:'Inseticida Demo Delta 250 SC', un:'L', saldo:25, reservado:0, attrs:{'Ingrediente ativo':'Ativo Demo D','Concentração':'250 g/L','Formulação':'Suspensão concentrada (SC)','Embalagem':'Galão 5 L'}},
      {id:'P5', grupo:'0101', codigo:'0101.0005', nome:'Inseticida Demo Épsilon GR', un:'kg', saldo:300, reservado:0, attrs:{'Ingrediente ativo':'Ativo Demo E','Concentração':'50 g/kg','Formulação':'Granulado (GR)','Embalagem':'Saco 25 kg'}},
      {id:'M6', grupo:'0201', codigo:'0201.0001', nome:'NPK 04-14-08', un:'t', saldo:18, reservado:0, attrs:{'Formulação NPK':'04-14-08','Natureza física':'Granulado','Embalagem':'Big bag 1.000 kg'}},
      {id:'M7', grupo:'0202', codigo:'0202.0001', nome:'Calcário dolomítico', un:'t', saldo:60, reservado:0, attrs:{'Tipo':'Dolomítico','PRNT':'90%','Embalagem':'A granel'}},
      {id:'M8', grupo:'0401', codigo:'0401.0001', nome:'Diesel S10', un:'L', saldo:4200, reservado:0, attrs:{'Tipo':'Rodoviário B','Teor de enxofre':'S10'}},
      {id:'M9', grupo:'0302', codigo:'0302.0001', nome:'Muda de cana (variedade demo)', un:'t', saldo:0, reservado:0, attrs:{'Variedade':'Variedade Demo 01','Tipo':'Tolete'}}
    ],
    recs: [
      ['traca','P1',0.15],['traca','P2',0.5],['moscabranca','P3',0.3],['moscabranca','P4',0.4],['vaquinha','P4',0.2],['vaquinha','P2',0.6],
      ['broca','P1',0.1],['broca','P3',0.15],['cigarrinha','P3',0.5],['cigarrinha','P2',1.0],['bicudo','P5',15],['bicudo','P2',1.2],
      ['tripes','P4',0.3],['tripes','P3',0.2],['pescoco','P1',0.2],['pescoco','P4',0.25]
    ].map((r,i)=>({id:'R'+(i+1), praga:r[0], material:r[1], dose:r[2], fonte:'Demonstração', st:'aprovado'})),
    sync:null, analises:[], os:[], movs:[], seq:{an:1, os:1, mat:9, n:100}
  };
  d.analises.push({id:1, data:'2026-11-18', talhoes:['T03'], cultura:'CAN', pragaId:'broca', ia:null, foto:null, amostras:200, encontrado:9, indice:4.5, obs:'Furos visíveis no terço médio dos colmos.', status:'OS aguardando aprovação', osId:1});
  d.os.push({id:1, analiseId:1, tipo:'TS1', criadaEm:'2026-11-18', talhoes:[{id:'T03', area:45, qtd:4.5}], produtoId:'P1', dose:0.1, total:4.5, area:45, agronomo:'AG1', status:'Aguardando aprovação', hist:[{data:'2026-11-18', txt:'OS criada pela análise AN-0001 e enviada para aprovação'}]});
  d.produtos.find(p=>p.id==='P1').reservado = 4.5;
  d.movs.push({data:'2026-11-18', produtoId:'P1', tipo:'Reserva', qtd:4.5, ref:'OS-0001'});
  return d;
}
const KEY='meuiagro-proto-v3';
let S;
try{ S = JSON.parse(localStorage.getItem(KEY)) }catch(e){ S = null }
if(!S || !S.safras) S = seedDemo();
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); return true }catch(e){ return false } }

// ================= Utilidades =================
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (n,d=2) => Number(n).toLocaleString('pt-BR',{minimumFractionDigits:0, maximumFractionDigits:d});
const today = () => { const t=new Date(); return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); };
const dbr = s => s ? String(s).split('-').reverse().join('/') : '';
const code = (p,n) => p+'-'+String(n).padStart(4,'0');
const byId = (ent,id) => (S[ent]||[]).find(x=>x.id===id);
const tal = id => byId('talhoes',id);
const praga = id => byId('pragas',id);
const prod = id => byId('produtos',id);
const grupo = id => byId('grupos',id);
const fam = id => byId('familias',id);
const agr = id => byId('agronomos',id) || {nome:'—', crea:''};
const cult = id => byId('culturas',id) || {nome:id||'—'};
const tipoServ = id => byId('tiposServico',id) || {nome:id};
const disp = p => Math.max(0, +(p.saldo - p.reservado).toFixed(3));
const areaOf = ids => ids.reduce((s,id)=>s+tal(id).area,0);
const recsAprov = pid => S.recs.filter(r=>r.praga===pid && r.st==='aprovado');
const pragasAprov = c => S.pragas.filter(p=>p.st==='aprovado' && p.culturas.includes(c));
const descPDM = (g, attrs) => g.pdm + g.attrs.map(a => '; ' + a.toUpperCase() + ': ' + String((attrs||{})[a]||'—').toUpperCase()).join('');
const num = v => parseFloat(String(v).replace(/\./g,'').replace(',','.'));
const numIn = v => parseFloat(String(v).replace(',','.'));
const badgeMap = {'Aguardando recomendação':'b-warn','OS aguardando aprovação':'b-warn','OS aprovada':'b-blue','Aplicação concluída':'b-ok','Monitorar':'b-grey','Aguardando aprovação':'b-warn','Aprovada':'b-blue','Em execução':'b-blue','Concluída':'b-ok','Cancelada':'b-grey','Reprovada':'b-red','aprovado':'b-ok','pendente':'b-warn'};
const statusBadge = s => '<span class="badge '+(badgeMap[s]||'b-grey')+'">'+esc(s==='aprovado'?'Aprovado':s==='pendente'?'Pendente':s)+'</span>';
function nivel(a){
  const p = praga(a.pragaId);
  if(a.indice==null || !p) return '';
  return a.indice >= p.nc ? '<span class="badge b-red">Atingiu nível de controle</span>' : '<span class="badge b-ok">Abaixo do nível de controle</span>';
}
const pend = () => S.os.filter(o=>o.status==='Aguardando aprovação').length;
const newId = p => p + (++S.seq.n);

// ================= IA (identificação por foto) =================
let sampleFn = null, aiImages = false, aiChecked = false;
async function initAI(){
  try{
    if(window.claude && claude.use){
      sampleFn = await claude.use('sample');
      if(sampleFn){ try{ aiImages = !!(await sampleFn.limits()).images }catch(e){ aiImages = false } }
    }
  }catch(e){ sampleFn = null }
  aiChecked = true; render();
}
function resizeImage(file, max){
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width*r); c.height = Math.round(img.height*r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => res({blob:b, dataUrl:c.toDataURL('image/jpeg', .6)}), 'image/jpeg', .85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')) };
    img.src = url;
  });
}

// ================= Gestões, módulos e páginas =================
const GESTOES = [
  {g:'1', id:'agricola', nome:'Gestão Agrícola', mods:[{id:'11',n:'Gestão de Lavoura'},{id:'12',n:'Gestão de Tratos e Serviços'},{id:'13',n:'Gestão de Colheita'},{id:'14',n:'Controle de Análises'}]},
  {g:'2', id:'automotiva', nome:'Gestão Automotiva', mods:[{id:'21',n:'Frota e máquinas'}]},
  {g:'3', id:'suprimentos', nome:'Gestão de Suprimentos', mods:[{id:'31',n:'Gestão de Estoque'}]},
  {g:'4', id:'financeira', nome:'Gestão Financeira', mods:[{id:'41',n:'Contas e fluxo de caixa'}]},
  {g:'5', id:'comercial', nome:'Gestão Comercial', mods:[{id:'51',n:'Vendas e contratos'}]},
  {g:'6', id:'rh', nome:'Gestão de RH', mods:[{id:'61',n:'Colaboradores'}]},
  {g:'7', id:'custeio', nome:'Gestão de Custeio', mods:[{id:'71',n:'Custo por talhão e safra'}]}
];
const TIPOS = {'1':'Manutenções', '2':'Processos', '3':'Relatórios'};
const PAGES = [
  // Gestão de Lavoura
  {pg:'11101', n:'Cadastro de safras', crud:'safras'},
  {pg:'11102', n:'Cadastro de culturas', crud:'culturas'},
  {pg:'11103', n:'Cadastro de variedades', crud:'variedades'},
  {pg:'11104', n:'Cadastro de propriedades', crud:'propriedades'},
  {pg:'11105', n:'Cadastro de talhões', crud:'talhoes'},
  {pg:'14101', n:'Cadastro de espécies de pragas', crud:'pragas'},
  {pg:'14102', n:'Recomendações técnicas (praga × defensivo)', crud:'recs'},
  {pg:'14103', n:'Cadastro de responsáveis técnicos', crud:'agronomos'},
  {pg:'11106', n:'Cadastro de postos pluviométricos', view:'vPostos'},
  {pg:'14201', n:'Apontamento de análise de pragas', view:'vLavoura'},
  {pg:'14104', n:'Atualização do cadastro técnico (Agrofit)', view:'vTecnico'},
  {pg:'11203', n:'Lançamento de precipitação', view:'vChuva'},
  {pg:'14301', n:'Relatório de análises de pragas', view:'rAnalises'},
  {pg:'14302', n:'Relatório de espécies de pragas por cultura', view:'rPragas'},
  {pg:'11301', n:'Relatório de precipitação', view:'rChuva'},
  // Tratos e Serviços
  {pg:'12101', n:'Cadastro de tipos de serviço', crud:'tiposServico'},
  {pg:'12201', n:'Ordens de serviço', view:'vTratos'},
  {pg:'12202', n:'Aprovação de OS (agrônomo)', view:'vAprovacao'},
  {pg:'12301', n:'Relatório de OS por situação', view:'rOS'},
  // Gestão de Estoque
  {pg:'31101', n:'Cadastro de famílias de materiais', crud:'familias'},
  {pg:'31102', n:'Cadastro de grupos e PDM', crud:'grupos'},
  {pg:'31103', n:'Cadastro de materiais (PDM)', view:'vMateriais'},
  {pg:'31201', n:'Entrada de materiais', view:'vEntrada'},
  {pg:'31202', n:'Consulta de estoque', view:'vEstoque'},
  {pg:'31301', n:'Relatório de posição de estoque', view:'rPosicao'},
  {pg:'31302', n:'Relatório de movimentações', view:'rMovs'}
];
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
const page = pg => PAGES.find(p=>p.pg===pg);
const modInfo = id => { for(const g of GESTOES){ const m = g.mods.find(x=>x.id===id); if(m) return {g, m}; } return null; };

// ================= Cadastros (motor genérico) =================
const YES = [['true','Sim'],['false','Não']];
const CRUD = {
  safras: {title:'Safra', label:o=>o.codigo, cols:['codigo','inicio','fim','ativa'], fields:[
    {k:'codigo', l:'Safra', t:'text', req:true, ph:'Ex.: 2026/27'},
    {k:'inicio', l:'Início', t:'date', req:true}, {k:'fim', l:'Fim', t:'date', req:true},
    {k:'ativa', l:'Safra atual', t:'bool', h:'A safra atual é sugerida nos lançamentos'}]},
  culturas: {title:'Cultura', label:o=>o.nome, cols:['nome','cient','unidadeProd'], fields:[
    {k:'nome', l:'Nome da cultura', t:'text', req:true, ph:'Ex.: Batata'},
    {k:'cient', l:'Nome científico', t:'text', ph:'Ex.: Solanum tuberosum'},
    {k:'unidadeProd', l:'Unidade de produtividade', t:'text', ph:'Ex.: t/ha, sc/ha'}]},
  variedades: {title:'Variedade', label:o=>o.nome, cols:['nome','cultura','ciclo'], fields:[
    {k:'cultura', l:'Cultura', t:'ref', ref:'culturas', req:true},
    {k:'nome', l:'Variedade / cultivar', t:'text', req:true, ph:'Ex.: Ágata'},
    {k:'ciclo', l:'Ciclo (dias)', t:'number'},
    {k:'obs', l:'Observações', t:'textarea', wide:true}]},
  propriedades: {title:'Propriedade', label:o=>o.nome, cols:['nome','municipio','uf','area'], fields:[
    {k:'nome', l:'Nome da propriedade', t:'text', req:true, wide:true},
    {k:'municipio', l:'Município', t:'text'}, {k:'uf', l:'UF', t:'text', ph:'Ex.: SP'},
    {k:'area', l:'Área total (ha)', t:'number'}, {k:'car', l:'Nº do CAR', t:'text', h:'Cadastro Ambiental Rural (opcional)'}]},
  talhoes: {title:'Talhão', label:o=>o.nome, cols:['nome','prop','area','safra','cultura','variedade'], fields:[
    {k:'prop', l:'Propriedade', t:'ref', ref:'propriedades', req:true},
    {k:'nome', l:'Nome do talhão', t:'text', req:true, ph:'Ex.: Talhão 07'},
    {k:'area', l:'Área (ha)', t:'number', req:true},
    {k:'safra', l:'Safra', t:'ref', ref:'safras', req:true},
    {k:'cultura', l:'Cultura', t:'ref', ref:'culturas', req:true, reset:['variedade']},
    {k:'variedade', l:'Variedade', t:'ref', ref:'variedades', filter:(d,o)=>o.cultura===d.cultura, h:'Lista as variedades da cultura escolhida'}]},
  pragas: {title:'Espécie de praga', label:o=>o.nome, cols:['nome','cient','culturas','nc','st'], fields:[
    {k:'nome', l:'Nome comum', t:'text', req:true, ph:'Ex.: Mosca-branca'},
    {k:'cient', l:'Nome científico', t:'text', req:true, ph:'Ex.: Bemisia tabaci'},
    {k:'culturas', l:'Culturas que a praga ataca', t:'refs', ref:'culturas', req:true, wide:true},
    {k:'tipo', l:'Forma de medir', t:'opt', req:true, opts:[['media','Média por amostra'],['pct','Percentual (%)']]},
    {k:'unidade', l:'Unidade do resultado', t:'text', req:true, ph:'Ex.: adultos por folha'},
    {k:'amostra', l:'O que é avaliado', t:'text', req:true, ph:'Ex.: Folhas avaliadas'},
    {k:'achado', l:'O que é contado', t:'text', req:true, ph:'Ex.: Adultos encontrados'},
    {k:'nc', l:'Nível de controle', t:'number', req:true, h:'Acima deste valor o controle é recomendado'},
    {k:'st', l:'Situação técnica', t:'opt', opts:[['pendente','Pendente'],['aprovado','Aprovado']], def:'pendente', agro:true, h:'Só o agrônomo aprova'}]},
  recs: {title:'Recomendação técnica', label:o=>(praga(o.praga)||{}).nome+' × '+(prod(o.material)||{}).nome, cols:['praga','material','dose','fonte','st'], fields:[
    {k:'praga', l:'Espécie de praga', t:'ref', ref:'pragas', req:true},
    {k:'material', l:'Defensivo (material)', t:'ref', ref:'produtos', req:true, filter:(d,o)=>grupo(o.grupo).fam==='01'},
    {k:'dose', l:'Dose por hectare', t:'number', req:true, h:'Na unidade do material (L/ha, kg/ha)'},
    {k:'fonte', l:'Fonte', t:'text', ph:'Ex.: Bula / Agrofit'},
    {k:'st', l:'Situação técnica', t:'opt', opts:[['pendente','Pendente'],['aprovado','Aprovado']], def:'pendente', agro:true, h:'Só o agrônomo aprova'}]},
  agronomos: {title:'Responsável técnico', label:o=>o.nome, cols:['nome','crea','telefone'], fields:[
    {k:'nome', l:'Nome', t:'text', req:true, ph:'Ex.: Eng. Agr. Maria Silva'},
    {k:'crea', l:'Registro CREA', t:'text', req:true}, {k:'telefone', l:'Telefone', t:'text'}]},
  tiposServico: {title:'Tipo de serviço', label:o=>o.nome, cols:['nome','exigeAprov'], fields:[
    {k:'nome', l:'Nome do serviço', t:'text', req:true, ph:'Ex.: Pulverização'},
    {k:'exigeAprov', l:'Exige aprovação do agrônomo', t:'bool'}]},
  familias: {title:'Família', label:o=>o.id+' · '+o.nome, cols:['id','nome'], idGen:()=>String(Math.max(0,...S.familias.map(f=>+f.id))+1).padStart(2,'0'), fields:[
    {k:'nome', l:'Nome da família', t:'text', req:true, wide:true, ph:'Ex.: Equipamentos de proteção (EPI)'}]},
  grupos: {title:'Grupo', label:o=>o.id+' · '+o.nome, cols:['id','fam','nome','pdm','attrs'],
    idGen:d=>{ const n = S.grupos.filter(g=>g.fam===d.fam).map(g=>+g.id.slice(2)); return d.fam + String(Math.max(0,...n)+1).padStart(2,'0'); },
    before:d=>{ d.pdm = String(d.pdm||'').toUpperCase(); }, lockOnEdit:['fam'], fields:[
    {k:'fam', l:'Família', t:'ref', ref:'familias', req:true},
    {k:'nome', l:'Nome do grupo', t:'text', req:true, ph:'Ex.: Luvas'},
    {k:'pdm', l:'Nome básico do PDM', t:'text', req:true, ph:'Ex.: LUVA DE PROTEÇÃO', h:'Substantivo que abre a descrição do material'},
    {k:'attrs', l:'Características obrigatórias', t:'list', req:true, ph:'Ex.: Material, Tamanho, CA', h:'Separadas por vírgula, na ordem da descrição'}]}
};
const REFS_EXTRA = { talhoes:[['analises','talhoes']], pragas:[['analises','pragaId'],['recs','praga']], agronomos:[['os','agronomo']], grupos:[['produtos','grupo']], produtos:[['os','produtoId'],['recs','material']], tiposServico:[['os','tipo']] };
const FIELD_LABEL = {id:'Código'};
const REF_NOME = {analises:'Análise de lavoura', os:'Ordem de serviço', produtos:'Material', recs:'Recomendação técnica'};
const MODCOUNT = {'12': () => pend()};
function refLabel(ent, id){ const o = byId(ent,id); if(!o) return id ? '—' : ''; if(ent==='produtos') return o.codigo+' · '+o.nome; return CRUD[ent] ? CRUD[ent].label(o) : (o.nome||o.id); }
function isUsed(ent, id){
  for(const k in CRUD){ for(const f of CRUD[k].fields){ if(f.ref===ent && S[k].some(r => f.t==='refs' ? (r[f.k]||[]).includes(id) : r[f.k]===id)) return CRUD[k].title; } }
  for(const [e,k] of (REFS_EXTRA[ent]||[])){ if((S[e]||[]).some(r => Array.isArray(r[k]) ? r[k].includes(id) : r[k]===id)) return REF_NOME[e] || e; }
  return null;
}
function showVal(f, v){
  if(!f) return esc(v);
  if(f.t==='ref') return esc(refLabel(f.ref, v));
  if(f.t==='refs') return esc((v||[]).map(x=>refLabel(f.ref,x)).join(', '));
  if(f.t==='bool') return v ? 'Sim' : 'Não';
  if(f.t==='date') return dbr(v);
  if(f.t==='number') return v===''||v==null ? '' : fmt(v,3);
  if(f.t==='opt'){ if(f.k==='st') return statusBadge(v); const o = f.opts.find(x=>x[0]===v); return esc(o?o[1]:v); }
  if(f.t==='list') return esc((v||[]).join(', '));
  return esc(v);
}

// ================= Estado de tela =================
const ui = { route:'inicio', perfil:'tecnico', dd:null, side:false, gotoMsg:'', open:{},
  crud:null, lav:{view:'list', id:null}, wiz:null, rec:null, osId:null, osFiltro:'todas', apr:{rec:'',obs:'',motivo:'',modo:''},
  mat:null, matF:{fam:'',grp:''}, ent:{mat:'', qtd:'', doc:'', data:today(), msg:''}, rf:{}, syncing:false };
function parseRoute(h){
  h = (h||'').replace('#','');
  if(/^p\d{5}$/.test(h) && page(h.slice(1))) return h;
  if(/^m\d{2}$/.test(h) && modInfo(h.slice(1))) return h;
  return 'inicio';
}
ui.route = parseRoute(location.hash);
window.addEventListener('hashchange', () => { const r = parseRoute(location.hash); if(r!==ui.route){ A.go(r); } });
document.addEventListener('click', e => { if(ui.dd && !(e.target.closest && e.target.closest('.dd'))){ ui.dd = null; render(); } });
document.addEventListener('keydown', e => { if(e.key==='Escape' && ui.dd){ ui.dd = null; render(); } });
const curPg = () => ui.route[0]==='p' ? ui.route.slice(1) : null;
const curMod = () => ui.route[0]==='p' ? ui.route.slice(1,3) : ui.route[0]==='m' ? ui.route.slice(1) : null;

// ================= Ações =================
const A = {
  toggleSide(v){ ui.side = v===undefined ? !ui.side : v; const th = document.querySelector('.top'); if(th){ const hh = th.offsetHeight+'px'; $('side').style.top = hh; $('scrim').style.top = hh; } $('side').classList.toggle('open', ui.side); $('scrim').classList.toggle('open', ui.side); },
  toggleGrp(id){ ui.open[id] = !ui.open[id]; renderSide(); },
  perfil(v){ ui.perfil = v; render(); },
  dd(t, ev){ if(ev) ev.stopPropagation(); ui.dd = ui.dd===t ? null : t; render(); },
  pg(pg, opts){ A.go('p'+pg, opts); },
  go(r, opts={}){
    const pg = r[0]==='p' ? r.slice(1) : null;
    ui.route = r; ui.dd = null; ui.gotoMsg = '';
    if(pg){
      const P = page(pg);
      if(P.crud && !(ui.crud && ui.crud.ent===P.crud && opts.keep)) ui.crud = {ent:P.crud, edit:null, draft:null, q:'', err:''};
      if(pg==='14201') ui.lav = {view: opts.view||'list', id: opts.id||null};
      if(pg==='12201' || pg==='12202'){ ui.osId = opts.id||null; ui.apr = {rec:'',obs:'',motivo:'',modo:''}; if(opts.filtro) ui.osFiltro = opts.filtro; }
      if(pg==='11106') ui.po = null;
      if(pg==='11203' && RAIN.ready) ui.ch = chLoad(today());
      if(pg==='31103') ui.mat = opts.novo ? {fam:'', grp:'', attrs:{}, un:'', saldo:'', nome:''} : null;
    }
    if(location.hash !== '#'+r) location.hash = r;
    A.toggleSide(false); render(); window.scrollTo(0,0);
  },
  irPagina(v){
    v = String(v||'').trim();
    if(page(v)) return A.pg(v);
    ui.gotoMsg = v ? 'Página '+v+' não existe' : 'Digite o número'; renderTopMsg(); if(ui.route==='inicio') renderSide();
  },
  reset(){ S = seedDemo(); save(); ui.wiz=null; ui.rec=null; A.go('inicio'); },

  // --- Motor de cadastros ---
  cNovo(){ const C = CRUD[ui.crud.ent]; const d = {}; C.fields.forEach(f => d[f.k] = f.def!==undefined ? f.def : f.t==='refs'||f.t==='list' ? [] : f.t==='bool' ? false : ''); ui.crud.edit='novo'; ui.crud.draft=d; ui.crud.err=''; render(); window.scrollTo(0,0); },
  cEdit(id){ const o = byId(ui.crud.ent,id); ui.crud.edit=id; ui.crud.draft=JSON.parse(JSON.stringify(o)); ui.crud.err=''; render(); window.scrollTo(0,0); },
  cBack(){ ui.crud.edit=null; ui.crud.draft=null; ui.crud.err=''; render(); },
  cSet(k, v, rerender){
    const C = CRUD[ui.crud.ent], f = C.fields.find(x=>x.k===k), d = ui.crud.draft;
    d[k] = f.t==='bool' ? !!v : f.t==='list' ? String(v).split(',').map(s=>s.trim()).filter(Boolean) : v;
    if(f.reset) f.reset.forEach(r => d[r] = '');
    if(rerender) render();
  },
  cTog(k, id){ const a = ui.crud.draft[k] = ui.crud.draft[k]||[]; const i = a.indexOf(id); if(i>=0) a.splice(i,1); else a.push(id); render(); },
  cSave(){
    const ent = ui.crud.ent, C = CRUD[ent], d = ui.crud.draft;
    for(const f of C.fields){
      const v = d[f.k];
      if(f.req && (v==='' || v==null || (Array.isArray(v) && !v.length))){ ui.crud.err = 'Preencha: '+f.l; render(); return; }
      if(f.t==='number' && v!=='' && v!=null){ const n = numIn(v); if(isNaN(n)){ ui.crud.err = 'Número inválido em: '+f.l; render(); return; } d[f.k] = n; }
    }
    if(C.before) C.before(d);
    if(ent==='safras' && d.ativa) S.safras.forEach(s => s.ativa = false);
    if(ui.crud.edit==='novo'){ d.id = C.idGen ? C.idGen(d) : newId(ent.slice(0,2).toUpperCase()); S[ent].push(d); }
    else { const i = S[ent].findIndex(x=>x.id===ui.crud.edit); S[ent][i] = d; }
    save(); ui.crud.edit=null; ui.crud.draft=null; ui.crud.msg = C.title+' salvo(a).'; render();
  },
  cDel(){
    const ent = ui.crud.ent, id = ui.crud.edit, usado = isUsed(ent, id);
    if(usado){ ui.crud.err = 'Não é possível excluir: este registro está em uso em '+usado+'.'; render(); return; }
    if(!ui.crud.confirm){ ui.crud.confirm = true; render(); return; }
    S[ent] = S[ent].filter(x=>x.id!==id); ui.crud.confirm = false; save(); ui.crud.edit=null; ui.crud.draft=null; ui.crud.msg = 'Registro excluído.'; render();
  },
  cQ(v){ ui.crud.q = v; const t = $('crudTable'); if(t) t.innerHTML = crudRows(); },

  // --- Nova análise ---
  novaAnalise(){ ui.wiz = {step:1, talhoes:[], foto:null, blob:null, ia:null, iaState:'', iaErr:'', pragaId:'', amostras:'', encontrado:'', data:today(), obs:''}; A.pg('14201',{view:'nova'}); },
  togTal(id){ const w = ui.wiz; const i = w.talhoes.indexOf(id); if(i>=0) w.talhoes.splice(i,1); else w.talhoes.push(id); if(!w.talhoes.length){ w.pragaId=''; w.ia=null; } render(); },
  async foto(input){
    const f = input.files && input.files[0]; if(!f) return;
    try{ const r = await resizeImage(f, 1024); const sm = await resizeImage(f, 420); ui.wiz.blob = r.blob; ui.wiz.foto = sm.dataUrl; ui.wiz.ia=null; ui.wiz.iaErr=''; render(); }
    catch(e){ ui.wiz.iaErr = 'Não consegui abrir essa imagem. Tente outra foto.'; render(); }
  },
  async identificar(){
    const w = ui.wiz; if(!w.blob || !sampleFn) return;
    const c = tal(w.talhoes[0]).cultura, cn = cult(c).nome;
    const lista = pragasAprov(c).map(p=>'- '+p.id+': '+p.nome+' ('+p.cient+')').join('\n');
    const prompt = 'Você é um assistente de monitoramento de pragas agrícolas no Brasil. A foto foi tirada em um talhão de '+cn+'.\n'+
      'Pragas cadastradas para essa cultura (id: nome):\n'+lista+'\n\n'+
      'Identifique a praga (inseto, lagarta ou dano característico) que aparece na foto. Se for uma das cadastradas, use o id dela. Se for outra praga, praga_id = null e informe o nome. Se a foto não mostrar praga ou dano reconhecível, praga_id = null e foto_adequada = false.\n'+
      'Responda SOMENTE com JSON neste formato: {"praga_id": string|null, "nome_comum": string, "nome_cientifico": string, "confianca": número de 0 a 1, "sinais": "o que você viu na foto, em uma frase simples", "foto_adequada": boolean, "dica": "se a foto não estiver boa, como tirar outra; senão string vazia"}';
    w.iaState = 'loading'; w.iaErr=''; render();
    try{
      const r = await sampleFn.json(prompt, {images:[w.blob], modelTier:'default'});
      w.ia = r || null; w.iaState = 'done';
      if(r && r.praga_id && pragasAprov(c).some(p=>p.id===r.praga_id)) w.pragaId = r.praga_id;
    }catch(e){
      w.iaState = '';
      w.iaErr = e && e.code==='rate_limited' ? 'Muitas consultas seguidas. Aguarde um pouco e tente de novo, ou escolha a praga na lista.' :
                e && e.code==='not_granted' ? 'A identificação por IA não foi autorizada. Escolha a praga na lista abaixo.' :
                'Não foi possível identificar agora. Escolha a praga na lista abaixo.';
      if(e && e.code==='not_granted') sampleFn = null;
    }
    render();
  },
  setW(k, v){ ui.wiz[k] = v; if(k==='amostras'||k==='encontrado') A.calc(); },
  setPraga(v){ ui.wiz.pragaId = v; render(); },
  calc(){
    const w = ui.wiz, p = praga(w.pragaId), el = $('calc'); if(!el||!p) return;
    const am = numIn(w.amostras), en = numIn(w.encontrado);
    if(!(am>0) || !(en>=0)){ el.innerHTML = '<span class="mut">Preencha as amostras e o que foi encontrado para ver o resultado.</span>'; $('btnSalvar').disabled = true; return; }
    if(p.tipo==='pct' && en>am){ el.innerHTML = '<span class="badge b-red">O número encontrado não pode ser maior que o avaliado</span>'; $('btnSalvar').disabled = true; return; }
    const ind = p.tipo==='pct' ? en/am*100 : en/am, atingiu = ind >= p.nc;
    el.innerHTML = '<div class="row" style="justify-content:space-between"><div><div class="mut" style="font-size:13px">Resultado da amostragem</div><div class="big">'+fmt(ind,1)+(p.tipo==='pct'?'%':'')+' <span style="font-size:15px;font-weight:500" class="mut">'+esc(p.tipo==='pct'?'':p.unidade)+'</span></div></div>'+
      '<div style="text-align:right"><div class="mut" style="font-size:13px">Nível de controle: '+fmt(p.nc)+(p.tipo==='pct'?'%':' '+esc(p.unidade))+'</div>'+(atingiu?'<span class="badge b-red">Atingiu o nível de controle</span>':'<span class="badge b-ok">Abaixo do nível de controle</span>')+'</div></div>';
    $('btnSalvar').disabled = false;
  },
  passo(n){ ui.wiz.step = n; render(); window.scrollTo(0,0); },
  salvarAnalise(){
    const w = ui.wiz, p = praga(w.pragaId), am = numIn(w.amostras), en = numIn(w.encontrado);
    const ind = +(p.tipo==='pct' ? en/am*100 : en/am).toFixed(2);
    S.seq.an++;
    const a = {id:S.seq.an, data:w.data||today(), talhoes:w.talhoes.slice(), cultura:tal(w.talhoes[0]).cultura, pragaId:w.pragaId, ia:w.ia, foto:w.foto, amostras:am, encontrado:en, indice:ind, obs:w.obs, status:'Aguardando recomendação', osId:null};
    S.analises.push(a);
    if(!save()){ a.foto = null; save(); }
    ui.wiz = null; A.abrirRec(a.id);
  },

  // --- Recomendação + OS ---
  abrirRec(id){ ui.rec = {id, pedida:false, loading:false, sel:null, agr:''}; A.pg('14201',{view:'rec', id}); },
  pedirRec(){
    const r = ui.rec; r.loading = true; render();
    setTimeout(() => {
      const a = S.analises.find(x=>x.id===r.id), area = areaOf(a.talhoes), ops = recsAprov(a.pragaId);
      const firstOk = ops.find(o => disp(prod(o.material)) >= o.dose*area);
      r.sel = firstOk ? firstOk.material : (ops[0] && ops[0].material) || null;
      r.loading = false; r.pedida = true; render();
    }, 900);
  },
  selRec(pid){ ui.rec.sel = pid; render(); },
  setAgr(v){ ui.rec.agr = v; const b = $('btnOS'); if(b) b.disabled = !A.podeOS(); },
  podeOS(){
    const r = ui.rec; if(!r || !r.sel || !r.agr) return false;
    const a = S.analises.find(x=>x.id===r.id), rc = recsAprov(a.pragaId).find(x=>x.material===r.sel);
    return !!rc && disp(prod(r.sel)) >= rc.dose*areaOf(a.talhoes);
  },
  gerarOS(){
    if(!A.podeOS()) return;
    const r = ui.rec, a = S.analises.find(x=>x.id===r.id), p = prod(r.sel);
    const dose = recsAprov(a.pragaId).find(x=>x.material===r.sel).dose, area = areaOf(a.talhoes), total = +(dose*area).toFixed(3);
    S.seq.os++;
    const os = {id:S.seq.os, analiseId:a.id, tipo:'TS1', criadaEm:today(), talhoes:a.talhoes.map(id=>({id, area:tal(id).area, qtd:+(dose*tal(id).area).toFixed(3)})), produtoId:p.id, dose, total, area, agronomo:r.agr, status:'Aguardando aprovação', hist:[{data:today(), txt:'OS criada pela análise '+code('AN',a.id)+' e enviada para aprovação'}]};
    S.os.push(os);
    p.reservado = +(p.reservado + total).toFixed(3);
    S.movs.push({data:today(), produtoId:p.id, tipo:'Reserva', qtd:total, ref:code('OS',os.id)});
    a.osId = os.id; a.status = 'OS aguardando aprovação';
    save(); ui.rec.gerada = os.id; render(); window.scrollTo(0,0);
  },
  semAplicacao(){ const a = S.analises.find(x=>x.id===ui.rec.id); a.status = 'Monitorar'; save(); A.pg('14201',{view:'analise', id:a.id}); },

  // --- Aprovação e execução da OS ---
  setApr(k,v){ ui.apr[k] = v; const b1=$('btnAprovar'), b2=$('btnReprovar'); if(b1) b1.disabled = !ui.apr.rec.trim(); if(b2) b2.disabled = !ui.apr.motivo.trim(); },
  modoApr(m){ ui.apr.modo = m; render(); },
  liberar(os){
    const p = prod(os.produtoId);
    p.reservado = Math.max(0, +(p.reservado - os.total).toFixed(3));
    S.movs.push({data:today(), produtoId:p.id, tipo:'Reserva liberada', qtd:os.total, ref:code('OS',os.id)});
    const a = S.analises.find(x=>x.id===os.analiseId); if(a){ a.status = 'Aguardando recomendação'; a.osId = null; }
  },
  aprovar(id){
    const os = S.os.find(o=>o.id===id); if(!ui.apr.rec.trim()) return;
    os.status = 'Aprovada'; os.receituario = ui.apr.rec.trim(); os.obsAgr = ui.apr.obs.trim(); os.aprovadaEm = today();
    os.hist.push({data:today(), txt:'Aprovada por '+agr(os.agronomo).nome+' · receituário nº '+os.receituario});
    const a = S.analises.find(x=>x.id===os.analiseId); if(a) a.status = 'OS aprovada';
    save(); ui.apr = {rec:'',obs:'',motivo:'',modo:''}; render();
  },
  reprovar(id){
    const os = S.os.find(o=>o.id===id); if(!ui.apr.motivo.trim()) return;
    os.status = 'Reprovada'; os.motivo = ui.apr.motivo.trim();
    os.hist.push({data:today(), txt:'Reprovada por '+agr(os.agronomo).nome+': '+os.motivo});
    A.liberar(os); save(); ui.apr = {rec:'',obs:'',motivo:'',modo:''}; render();
  },
  osStatus(id, st){
    const os = S.os.find(o=>o.id===id), p = prod(os.produtoId), a = S.analises.find(x=>x.id===os.analiseId);
    if(st==='Em execução'){ os.status = st; os.hist.push({data:today(), txt:'Execução iniciada'}); }
    if(st==='Concluída'){
      os.status = st; os.concluidaEm = today();
      p.saldo = +(p.saldo - os.total).toFixed(3); p.reservado = Math.max(0, +(p.reservado - os.total).toFixed(3));
      S.movs.push({data:today(), produtoId:p.id, tipo:'Saída (aplicação)', qtd:os.total, ref:code('OS',os.id)});
      os.hist.push({data:today(), txt:'Aplicação concluída · baixa no estoque'});
      if(a) a.status = 'Aplicação concluída';
    }
    if(st==='Cancelada'){ os.status = st; os.hist.push({data:today(), txt:'OS cancelada'}); A.liberar(os); }
    save(); render();
  },

  // --- Cadastro técnico (sincronização simulada) ---
  sync(){
    ui.syncing = true; render();
    setTimeout(() => {
      if(!praga('pulgao')){
        S.pragas.push({id:'pulgao', nome:'Pulgão-verde', cient:'Myzus persicae', culturas:['BAT'], tipo:'media', amostra:'Folhas avaliadas', achado:'Pulgões encontrados', unidade:'pulgões por folha', nc:10, st:'pendente', fonte:'Agrofit (simulado)'});
        S.recs.push({id:newId('R'), praga:'pulgao', material:'P4', dose:0.3, st:'pendente', fonte:'Agrofit (simulado)'});
      }
      if(!S.recs.some(r=>r.praga==='traca' && r.material==='P4')) S.recs.push({id:newId('R'), praga:'traca', material:'P4', dose:0.35, st:'pendente', fonte:'Agrofit (simulado)'});
      S.sync = today(); ui.syncing = false; save(); render();
    }, 1400);
  },
  aprovarPraga(id){ praga(id).st = 'aprovado'; S.recs.filter(r=>r.praga===id).forEach(r=>r.st='aprovado'); save(); render(); },
  descartarPraga(id){ S.pragas = S.pragas.filter(p=>p.id!==id); S.recs = S.recs.filter(r=>r.praga!==id); save(); render(); },
  aprovarRec(id){ byId('recs',id).st = 'aprovado'; save(); render(); },
  descartarRec(id){ S.recs = S.recs.filter(r=>r.id!==id); save(); render(); },

  // --- Materiais (PDM) ---
  matF(k,v){ ui.matF[k]=v; if(k==='fam') ui.matF.grp=''; render(); },
  setM(k,v){ ui.mat[k]=v; if(k==='fam'){ ui.mat.grp=''; ui.mat.attrs={}; } if(k==='fam'||k==='grp') render(); else A.prevM(); },
  setMA(a,v){ ui.mat.attrs[a]=v; A.prevM(); },
  prevM(){
    const m = ui.mat, g = grupo(m.grp), el = $('pdmPrev'); if(!el||!g) return;
    el.textContent = descPDM(g, m.attrs);
    $('btnMat').disabled = !(g.attrs.every(a=>(m.attrs[a]||'').trim()) && m.un.trim());
  },
  salvarMat(){
    const m = ui.mat, g = grupo(m.grp), seqG = S.produtos.filter(p=>p.grupo===g.id).length + 1;
    S.seq.mat++;
    const id = 'M'+S.seq.mat, attrs = {}; g.attrs.forEach(a=>attrs[a]=(m.attrs[a]||'').trim());
    const sd = numIn(m.saldo)||0;
    S.produtos.push({id, grupo:g.id, codigo:g.id+'.'+String(seqG).padStart(4,'0'), nome:(m.nome||'').trim() || (g.nome+' '+(attrs[g.attrs[0]]||'')), un:m.un.trim(), saldo:sd, reservado:0, attrs});
    if(sd>0) S.movs.push({data:today(), produtoId:id, tipo:'Saldo inicial', qtd:sd, ref:'Cadastro'});
    save(); ui.mat = null; ui.matF = {fam:g.fam, grp:g.id}; render();
  },
  // --- Entrada de materiais ---
  setE(k,v){ ui.ent[k]=v; ui.ent.msg=''; const b=$('btnEnt'); if(b) b.disabled = !(ui.ent.mat && numIn(ui.ent.qtd)>0); },
  salvarEntrada(){
    const e = ui.ent, p = prod(e.mat), q = numIn(e.qtd); if(!p || !(q>0)) return;
    p.saldo = +(p.saldo + q).toFixed(3);
    S.movs.push({data:e.data||today(), produtoId:p.id, tipo:'Entrada (compra)', qtd:q, ref:e.doc ? 'NF '+e.doc : 'Entrada manual'});
    save(); ui.ent = {mat:'', qtd:'', doc:'', data:today(), msg:'Entrada registrada: '+fmt(q,3)+' '+p.un+' de '+p.nome+'.'}; render();
  },
  rf(k,v){ ui.rf[k]=v; render(); }
};

// ================= Render: estrutura =================
const pfx = s => { const m = String(s).match(/^(Gestão (?:de )?)(.*)$/); return m ? '<span class="pfx">'+esc(m[1])+'</span>'+esc(m[2]) : esc(s); };
function renderSide(){
  const cm = curMod();
  let h = '<a href="#inicio" class="item home-item'+(ui.route==='inicio'?' on':'')+'" onclick="event.preventDefault();A.go(\'inicio\')"><span>Início</span></a><h4>Gestões</h4>';
  GESTOES.forEach(g => {
    const ativo = g.mods.some(m=>m.id===cm);
    const aberto = !!ui.open[g.id] || ativo;
    h += '<button class="grp'+(ativo?' on':'')+'" aria-expanded="'+aberto+'" onclick="A.toggleGrp(\''+g.id+'\')">'+pfx(g.nome)+
         '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
    if(aberto){
      h += '<div class="sub">' + g.mods.map(m => {
        const tem = PAGES.some(p=>p.mod===m.id);
        const n = MODCOUNT[m.id] ? MODCOUNT[m.id]() : 0;
        const extra = n ? '<span class="cnt" aria-label="'+n+' pendência(s)">'+n+'</span>' : (tem?'':'<small>em breve</small>');
        return '<a href="#m'+m.id+'" class="item'+(m.id===cm?' on':'')+'" onclick="event.preventDefault();A.go(\'m'+m.id+'\')"><span>'+pfx(m.n)+'</span>'+extra+'</a>';
      }).join('') + '</div>';
    }
  });
  h += '<div class="sidetools"><form class="goto2" onsubmit="event.preventDefault();A.irPagina(document.getElementById(\'gotoIn2\').value)"><label for="gotoIn2">Ir para pág.</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input id="gotoIn2" inputmode="numeric" maxlength="5" placeholder="11201"><button type="submit" class="btn sm">Ir</button></div><span class="gotomsg2" aria-live="polite">'+esc(ui.gotoMsg)+'</span></form>'+
    '<label for="perfil2">Perfil</label><select id="perfil2" onchange="A.perfil(this.value)"><option value="tecnico">Técnico</option><option value="agronomo">Agrônomo</option><option value="gestor">Gestor</option></select></div>';
  h += '<div style="margin:18px 10px 0"><button class="btn sm" onclick="A.reset()">Restaurar dados de demonstração</button></div>';
  $('side').innerHTML = h;
}
function renderTopMsg(){ const m = $('gotoMsg'); if(m) m.textContent = ui.gotoMsg; }
function render(){
  renderSide(); renderTopMsg();
  $('perfil').value = ui.perfil; if($('perfil2')) $('perfil2').value = ui.perfil;
  const r = ui.route, M = $('main');
  M.className = r==='inicio' ? 'home' : '';
  if(document.body && document.body.classList) document.body.classList.toggle('is-home', r==='inicio');
  let h;
  if(r==='inicio') h = vInicio();
  else if(r[0]==='m') h = modBar(r.slice(1)) + vModHome(r.slice(1));
  else {
    const P = page(r.slice(1));
    h = modBar(P.mod) + (P.crud ? vCrud(P) : window[P.view](P));
  }
  M.innerHTML = h;
  const pg = curPg();
  if(pg==='14201' && ui.lav.view==='nova' && ui.wiz && ui.wiz.step===2) A.calc();
  if(pg==='31103' && ui.mat && ui.mat.grp) A.prevM();
}
function modBar(mod){
  const mi = modInfo(mod), pg = curPg();
  const dd = t => {
    const its = PAGES.filter(p=>p.mod===mod && p.tipo===t);
    const cur = pg && page(pg).tipo===t && page(pg).mod===mod;
    return '<div class="dd"><button class="ddbtn'+(cur?' cur':'')+'" aria-haspopup="true" aria-expanded="'+(ui.dd===t)+'" onclick="A.dd(\''+t+'\',event)">'+TIPOS[t]+
      ' <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+
      (ui.dd===t ? '<div class="ddmenu" role="menu">'+(its.length ? its.map(p=>'<a role="menuitem" href="#p'+p.pg+'" class="'+(p.pg===pg?'on':'')+'" onclick="event.preventDefault();A.pg(\''+p.pg+'\')"><span class="code">'+p.pg+'</span>'+esc(p.n)+'</a>').join('') : '<div class="vazio">Nenhuma página ainda neste módulo.</div>')+'</div>' : '')+'</div>';
  };
  return '<div class="modbar"><span class="mname">'+esc(mi.m.n)+'</span>'+dd('1')+dd('2')+dd('3')+'</div>';
}
function pageHead(P, desc, actions){
  const mi = modInfo(P.mod);
  return '<div class="crumb">'+esc(mi.g.nome)+' › <a href="#m'+P.mod+'" onclick="event.preventDefault();A.go(\'m'+P.mod+'\')">'+esc(mi.m.n)+'</a> › '+TIPOS[P.tipo]+'</div>'+
    '<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+esc(P.n)+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+(actions||'')+'</div>';
}
function subCrumb(P, t){ return '<div class="crumb"><a href="#p'+P.pg+'" onclick="event.preventDefault();A.pg(\''+P.pg+'\')">Pág. '+P.pg+' · '+esc(P.n)+'</a> › '+esc(t)+'</div>'; }

function vInicio(){
  let h = '<h1 class="sr">MeuIAGRO — Início</h1><div class="hero" role="img" aria-label="MeuIAGRO — Inteligência a serviço do agro: planejamento da safra, operação agrícola, custos e resultados, gestão financeira e análises com IA"><div class="hm"><img class="hm-logo" src="logo.jpg" alt=""><ul class="hm-feat"><li><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9BE15D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-3-6-8-6 0 3 3 6 8 6z"/></svg><span>Planejamento da Safra</span></li><li><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9BE15D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="17" r="3"/><circle cx="18" cy="18" r="2"/><path d="M4 14V8h7l2 6M11 8V5h3v6h5v5"/></svg><span>Operação Agrícola</span></li><li><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9BE15D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="9" cy="7" rx="5" ry="2"/><path d="M4 7v8c0 1.1 2.2 2 5 2s5-.9 5-2V7"/><path d="M4 11c0 1.1 2.2 2 5 2s5-.9 5-2"/><path d="M14 10c3 0 6 .9 6 2v6c0 1.1-2.7 2-6 2"/></svg><span>Custos e Resultados</span></li><li><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9BE15D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16"/><path d="M6 16v-3M11 16v-6M16 16V8"/><path d="M5 10l5-4 4 3 6-5"/></svg><span>Gestão Financeira</span></li><li><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9BE15D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><path d="M10 14l1.5-4 1.5 4M10.5 13h2M15 10v4"/></svg><span>Análises com IA</span></li></ul><div class="hm-fields"></div></div></div>'+
    '<p class="homehint">Escolha uma gestão no menu ao lado para começar.</p>';
  return h;
}
function vModHome(mod){
  const mi = modInfo(mod);
  const col = t => { const its = PAGES.filter(p=>p.mod===mod && p.tipo===t); return '<div class="card"><h2>'+TIPOS[t]+'</h2>'+(its.length ? its.map(p=>'<a href="#p'+p.pg+'" onclick="event.preventDefault();A.pg(\''+p.pg+'\')"><span class="code">'+p.pg+'</span>'+esc(p.n)+'</a>').join('') : '<p class="mut" style="margin:0;font-size:14px">Em breve.</p>')+'</div>'; };
  return '<div class="crumb">'+esc(mi.g.nome)+'</div><div class="head"><div><h1>'+esc(mi.m.n)+'</h1><p>Escolha uma página nos menus acima ou na lista abaixo. Você também pode digitar o número da página no topo.</p></div></div><div class="idx">'+col('1')+col('2')+col('3')+'</div>';
}

// ================= Cadastros genéricos =================
function crudRows(){
  const C = CRUD[ui.crud.ent], q = (ui.crud.q||'').toLowerCase();
  const fieldOf = k => C.fields.find(f=>f.k===k);
  const rows = S[ui.crud.ent].filter(o => !q || C.cols.some(k => String(k==='id'?o.id:showVal(fieldOf(k), o[k])).replace(/<[^>]+>/g,'').toLowerCase().includes(q)));
  if(!rows.length) return '<tr><td colspan="'+C.cols.length+'" class="mut" style="text-align:center;padding:24px">Nenhum registro encontrado.</td></tr>';
  return rows.map(o => '<tr class="click" tabindex="0" onclick="A.cEdit(\''+o.id+'\')" onkeydown="if(event.key===\'Enter\')A.cEdit(\''+o.id+'\')">'+C.cols.map(k => '<td'+(fieldOf(k)&&fieldOf(k).t==='number'?' class="n"':'')+'>'+(k==='id'?'<span class="code">'+esc(o.id)+'</span>':showVal(fieldOf(k), o[k]))+'</td>').join('')+'</tr>').join('');
}
function vCrud(P){
  const st = ui.crud, C = CRUD[st.ent];
  if(st.edit) return vCrudForm(P);
  const msg = st.msg ? '<div class="note n-ok" style="margin-bottom:14px">'+esc(st.msg)+'</div>' : ''; st.msg = '';
  const extra = st.ent==='recs' || st.ent==='pragas' ? '<div class="note n-info" style="margin-bottom:14px;font-size:14px">Registros novos entram como <b>Pendente</b>. Só o agrônomo aprova, e só os aprovados valem na análise de lavoura. Também podem chegar pela página <a href="#p14104" onclick="event.preventDefault();A.pg(\'14104\')">14104</a> (Agrofit).</div>' :
    st.ent==='grupos' || st.ent==='familias' ? pdmNote() : '';
  return pageHead(P, '', '<button class="btn pri" onclick="A.cNovo()">+ Novo</button>') + msg + extra +
    '<div class="card"><div class="row" style="margin-bottom:12px"><label class="sr" for="cq">Pesquisar</label><input id="cq" class="i" style="max-width:360px" placeholder="Pesquisar…" value="'+esc(st.q)+'" oninput="A.cQ(this.value)"><span class="mut" style="font-size:13px">'+S[st.ent].length+' registro(s)</span></div>'+
    '<div class="tbox"><table><thead><tr>'+C.cols.map(k => { const f = C.fields.find(x=>x.k===k); return '<th'+(f&&f.t==='number'?' class="n"':'')+'>'+esc(f?f.l:(FIELD_LABEL[k]||k))+'</th>'; }).join('')+'</tr></thead><tbody id="crudTable">'+crudRows()+'</tbody></table></div></div>';
}
function vCrudForm(P){
  const st = ui.crud, C = CRUD[st.ent], d = st.draft, novo = st.edit==='novo', ag = ui.perfil==='agronomo';
  let h = subCrumb(P, novo ? 'Novo registro' : 'Editar') +
    '<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+(novo?'Novo(a) ':'')+esc(C.title)+(novo?'':' · '+esc(C.label(byId(st.ent,st.edit)||d)))+'</h1></div><button class="btn" onclick="A.cBack()">Voltar para a lista</button></div>';
  h += '<div class="card stack">'+(st.err?'<div class="note n-red" role="alert">'+esc(st.err)+'</div>':'')+'<div class="formgrid">';
  if(!novo || C.idGen) h += '<label class="f">Código<input class="i" value="'+esc(novo?'(gerado ao salvar)':d.id)+'" disabled></label>';
  C.fields.forEach(f => {
    const v = d[f.k], id = 'f_'+f.k, lock = (f.agro && !ag) || (!novo && (C.lockOnEdit||[]).includes(f.k));
    const lbl = esc(f.l)+(f.req?' <span class="req" aria-hidden="true">*</span>':'')+(f.h?' <span class="h">'+esc(f.h)+'</span>':'');
    const cls = f.wide || f.t==='refs' || f.t==='textarea' ? ' wide' : '';
    let inp = '';
    if(f.t==='text' || f.t==='number') inp = '<input id="'+id+'" class="i" '+(f.t==='number'?'inputmode="decimal"':'')+' value="'+esc(v==null?'':(f.t==='number'&&v!==''?String(v).replace('.',','):v))+'" placeholder="'+esc(f.ph||'')+'" oninput="A.cSet(\''+f.k+'\',this.value)" '+(lock?'disabled':'')+'>';
    else if(f.t==='date') inp = '<input id="'+id+'" type="date" class="i" value="'+esc(v||'')+'" onchange="A.cSet(\''+f.k+'\',this.value)" '+(lock?'disabled':'')+'>';
    else if(f.t==='textarea') inp = '<textarea id="'+id+'" class="i" rows="2" oninput="A.cSet(\''+f.k+'\',this.value)">'+esc(v||'')+'</textarea>';
    else if(f.t==='list') inp = '<input id="'+id+'" class="i" value="'+esc((v||[]).join(', '))+'" placeholder="'+esc(f.ph||'')+'" onchange="A.cSet(\''+f.k+'\',this.value)">';
    else if(f.t==='bool') { h += '<label class="f'+cls+'" style="flex-direction:row;align-items:center;gap:10px;padding-top:22px"><input type="checkbox" '+(v?'checked':'')+' onchange="A.cSet(\''+f.k+'\',this.checked)" style="width:22px;height:22px;accent-color:var(--g)" '+(lock?'disabled':'')+'>'+lbl+'</label>'; return; }
    else if(f.t==='opt') inp = '<select id="'+id+'" class="i" onchange="A.cSet(\''+f.k+'\',this.value)" '+(lock?'disabled':'')+'><option value="">Selecione…</option>'+f.opts.map(o=>'<option value="'+o[0]+'" '+(v===o[0]?'selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>';
    else if(f.t==='ref'){
      const ops = S[f.ref].filter(o => !f.filter || f.filter(d,o));
      inp = '<select id="'+id+'" class="i" onchange="A.cSet(\''+f.k+'\',this.value,true)" '+(lock?'disabled':'')+'><option value="">Selecione…</option>'+ops.map(o=>'<option value="'+esc(o.id)+'" '+(v===o.id?'selected':'')+'>'+esc(refLabel(f.ref,o.id))+'</option>').join('')+'</select>';
    }
    else if(f.t==='refs'){
      h += '<div class="f'+cls+'" style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600"><span id="'+id+'">'+lbl+'</span><div class="chips" role="group" aria-labelledby="'+id+'">'+S[f.ref].map(o=>'<button type="button" class="chip'+((v||[]).includes(o.id)?' on':'')+'" aria-pressed="'+(v||[]).includes(o.id)+'" onclick="A.cTog(\''+f.k+'\',\''+o.id+'\')">'+esc(refLabel(f.ref,o.id))+'</button>').join('')+'</div></div>';
      return;
    }
    h += '<label class="f'+cls+'" for="'+id+'"><span>'+lbl+'</span>'+inp+'</label>';
  });
  h += '</div>';
  if(C.fields.some(f=>f.agro) && !ag) h += '<span class="mut" style="font-size:13px">A situação técnica só pode ser alterada no perfil Agrônomo responsável.</span>';
  h += '<div class="row" style="justify-content:space-between"><div>'+(novo?'':'<button class="btn danger" onclick="A.cDel()">'+(st.confirm?'Confirmar exclusão':'Excluir')+'</button>')+'</div><div class="row"><button class="btn" onclick="A.cBack()">Cancelar</button><button class="btn pri" onclick="A.cSave()">Salvar</button></div></div></div>';
  return h;
}
function pdmNote(){ return '<div class="note n-info" style="margin-bottom:14px;font-size:14px">Padrão baseado na metodologia do <b>CATMAT</b> (Catálogo de Materiais do Governo Federal: Grupo › Classe › PDM › item). Aqui: <b>Família › Grupo › PDM › Material</b>. O PDM define o nome básico e as características obrigatórias, e a descrição do material é montada sempre no mesmo formato.</div>'; }

// ================= 14201 · Lançamento de análise =================
function vLavoura(P){
  if(ui.lav.view==='nova' && ui.wiz) return vWizard(P);
  if(ui.lav.view==='rec' && ui.rec) return vRec(P);
  if(ui.lav.view==='analise') return vAnalise(P, ui.lav.id);
  const rows = S.analises.slice().reverse().map(a => {
    const p = praga(a.pragaId);
    return '<tr class="click" onclick="A.pg(\'14201\',{view:\'analise\',id:'+a.id+'})"><td><b>'+code('AN',a.id)+'</b><br><span class="mut">'+dbr(a.data)+'</span></td><td>'+esc(a.talhoes.map(id=>tal(id).nome).join(', '))+'<br><span class="mut">'+esc(cult(a.cultura).nome)+' · '+fmt(areaOf(a.talhoes))+' ha</span></td><td>'+esc(p?p.nome:'-')+'</td><td class="n">'+fmt(a.indice,1)+(p&&p.tipo==='pct'?'%':'')+'<br>'+nivel(a)+'</td><td>'+statusBadge(a.status)+(a.osId?'<br><span class="mut" style="font-size:13px">'+code('OS',a.osId)+'</span>':'')+'</td></tr>';
  }).join('');
  return pageHead(P, 'Monitoramento de pragas por talhão, com recomendação e geração de OS.', '<button class="btn pri" onclick="A.novaAnalise()">+ Nova análise</button>')+
    '<div class="card">'+(rows?'<div class="tbox"><table><thead><tr><th>Análise</th><th>Talhões</th><th>Praga</th><th class="n">Resultado</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="empty">Nenhuma análise ainda.</div>')+'</div>';
}
function stepsBar(n){
  const s = ['Identificar a praga','Lançar o que encontrou','Recomendação e OS'];
  return '<div class="steps">'+s.map((t,i)=>'<div class="step'+(i+1===n?' on':'')+(i+1<n?' done':'')+'"><b>'+(i+1<n?'✓':(i+1))+'</b>'+t+'</div>').join('')+'</div>';
}
function vWizard(P){
  const w = ui.wiz;
  const head = subCrumb(P,'Nova análise')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Nova análise</h1></div><button class="btn" onclick="A.pg(\'14201\')">Cancelar</button></div>';
  if(w.step===1){
    const c = w.talhoes.length ? tal(w.talhoes[0]).cultura : null;
    const chips = S.talhoes.map(t => '<button type="button" class="chip'+(w.talhoes.includes(t.id)?' on':'')+'" '+(c && t.cultura!==c?'disabled':'')+' onclick="A.togTal(\''+t.id+'\')" aria-pressed="'+w.talhoes.includes(t.id)+'">'+esc(t.nome)+'<small>'+esc(cult(t.cultura).nome)+' · '+esc(refLabel('variedades',t.variedade))+' · '+fmt(t.area)+' ha</small></button>').join('');
    let ia = '';
    if(w.talhoes.length){
      const podeIA = sampleFn && aiImages;
      ia += '<div class="photo"><div class="ph">'+(w.foto?'<img src="'+w.foto+'" alt="Foto da praga enviada">':'Nenhuma foto<br>ainda')+'</div><div class="stack" style="flex:1;min-width:220px;gap:10px">'+
        '<label class="btn" style="display:inline-flex;align-items:center;justify-content:center;width:fit-content">'+(w.foto?'Trocar foto':'Tirar ou escolher foto')+'<input class="sr" type="file" accept="image/*" capture="environment" onchange="A.foto(this)"></label>'+
        (podeIA ? '<button class="btn pri" style="width:fit-content" '+(!w.foto||w.iaState==='loading'?'disabled':'')+' onclick="A.identificar()">'+(w.iaState==='loading'?'<span class="spin"></span>Analisando a foto…':'Identificar praga com IA')+'</button>' :
          (aiChecked ? '<div class="note n-info">A identificação por IA não está disponível nesta visualização. Escolha a praga na lista abaixo.</div>' : '<div class="mut"><span class="spin d"></span>Verificando a IA…</div>'))+
        '<span class="mut" style="font-size:13px">Dica: foto de perto, com boa luz, mostrando o inseto ou o dano.</span></div></div>';
      if(w.iaErr) ia += '<div class="note n-red">'+esc(w.iaErr)+'</div>';
      if(w.ia){
        const r = w.ia, conf = Math.round((+r.confianca||0)*100);
        if(r.foto_adequada===false && !r.praga_id) ia += '<div class="note n-warn"><b>Não consegui identificar uma praga nessa foto.</b> '+esc(r.sinais||'')+(r.dica?'<br>'+esc(r.dica):'')+'</div>';
        else {
          const cad = r.praga_id && pragasAprov(c).some(p=>p.id===r.praga_id);
          ia += '<div class="note '+(cad?'n-ok':'n-warn')+'"><div class="row" style="justify-content:space-between"><div><b style="font-size:16px">'+esc(r.nome_comum||'')+'</b> <i>'+esc(r.nome_cientifico||'')+'</i><br>'+esc(r.sinais||'')+'</div><span class="badge '+(conf>=70?'b-ok':'b-warn')+'">Confiança '+conf+'%</span></div>'+
            (cad?'':'<div style="margin-top:6px">Essa espécie não está cadastrada para esta cultura. Escolha a mais próxima ou cadastre na página <a href="#p14101" onclick="event.preventDefault();A.pg(\'14101\')">14101</a>.</div>')+
            (conf<70?'<div style="margin-top:6px">Confiança baixa: confira no campo antes de seguir.</div>':'')+'</div>';
        }
      }
      ia += '<label class="f">Praga encontrada <span class="h">'+(w.ia?'Confirme ou corrija a sugestão da IA.':'Escolha na lista, ou use a foto acima.')+'</span><select class="i" onchange="A.setPraga(this.value)"><option value="">Selecione…</option>'+pragasAprov(c).map(p=>'<option value="'+p.id+'" '+(w.pragaId===p.id?'selected':'')+'>'+esc(p.nome)+' — '+esc(p.cient)+'</option>').join('')+'</select></label>';
    }
    return head + stepsBar(1) + '<div class="card stack"><div><h2 style="font-size:19px;margin-bottom:4px">Onde a praga foi encontrada?</h2><p class="mut" style="margin:0">Escolha um ou mais talhões da mesma cultura.</p></div><div class="chips">'+chips+'</div>'+
      (w.talhoes.length?'<div class="mut">Área selecionada: <b style="color:var(--tx)">'+fmt(areaOf(w.talhoes))+' ha</b></div><hr style="border:none;border-top:1px solid var(--line);margin:4px 0"><div><h2 style="font-size:19px;margin-bottom:4px">Qual é a praga?</h2><p class="mut" style="margin:0">Envie uma foto para a IA identificar a espécie.</p></div>'+ia:'')+
      '<div class="row" style="justify-content:flex-end"><button class="btn pri" '+(w.talhoes.length&&w.pragaId?'':'disabled')+' onclick="A.passo(2)">Continuar</button></div></div>';
  }
  const p = praga(w.pragaId);
  return head + stepsBar(2) + '<div class="card stack">'+
    '<div class="row" style="justify-content:space-between"><div><h2 style="font-size:19px">'+esc(p.nome)+'</h2><span class="mut"><i>'+esc(p.cient)+'</i> · '+esc(w.talhoes.map(id=>tal(id).nome).join(', '))+' · '+fmt(areaOf(w.talhoes))+' ha</span></div>'+(w.foto?'<img src="'+w.foto+'" alt="Foto da praga" style="width:64px;height:64px;border-radius:10px;object-fit:cover">':'')+'</div>'+
    '<div class="grid3"><label class="f">'+esc(p.amostra)+'<input class="i" inputmode="decimal" value="'+esc(w.amostras)+'" oninput="A.setW(\'amostras\',this.value)" placeholder="Ex.: 100"></label>'+
    '<label class="f">'+esc(p.achado)+'<input class="i" inputmode="decimal" value="'+esc(w.encontrado)+'" oninput="A.setW(\'encontrado\',this.value)" placeholder="Ex.: 8"></label>'+
    '<label class="f">Data da análise<input class="i" type="date" value="'+esc(w.data)+'" onchange="A.setW(\'data\',this.value)"></label></div>'+
    '<label class="f">Observação <span class="h">Opcional</span><textarea class="i" rows="2" oninput="A.setW(\'obs\',this.value)" placeholder="Ex.: maior foco perto da carreadora">'+esc(w.obs)+'</textarea></label>'+
    '<div class="card" style="background:#FAFAF6" id="calc"></div>'+
    '<div class="row" style="justify-content:space-between"><button class="btn" onclick="A.passo(1)">Voltar</button><button class="btn pri" id="btnSalvar" disabled onclick="A.salvarAnalise()">Salvar e ver recomendação</button></div></div>';
}
function vRec(P){
  const r = ui.rec, a = S.analises.find(x=>x.id===r.id); if(!a) return '<div class="empty">Análise não encontrada.</div>';
  const p = praga(a.pragaId), area = areaOf(a.talhoes);
  const head = subCrumb(P, code('AN',a.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Recomendação de defensivo</h1><p>'+code('AN',a.id)+' · '+esc(p.nome)+' · '+fmt(area)+' ha</p></div></div>';
  if(r.gerada){
    const os = S.os.find(o=>o.id===r.gerada), pr = prod(os.produtoId);
    return head + stepsBar(4) + '<div class="card stack"><div class="note n-warn" style="font-size:15px"><b>'+code('OS',os.id)+' criada (pág. 12201) e aguardando aprovação de '+esc(agr(os.agronomo).nome)+'.</b><br>'+fmt(os.total,3)+' '+pr.un+' de '+esc(pr.nome)+' ficam reservados no estoque até a decisão do agrônomo.</div>'+
      '<div class="row"><button class="btn pri" onclick="A.pg(\'12201\',{id:'+os.id+'})">Abrir '+code('OS',os.id)+'</button><button class="btn" onclick="A.pg(\'14201\',{view:\'analise\',id:'+a.id+'})">Ver análise</button><button class="btn" onclick="A.pg(\'14201\')">Voltar para análises</button></div></div>';
  }
  let h = head + stepsBar(3) + '<div class="card stack">';
  h += '<div class="kv"><div><span>Praga</span><b>'+esc(p.nome)+'</b></div><div><span>Resultado</span><b>'+fmt(a.indice,1)+(p.tipo==='pct'?'%':' '+esc(p.unidade))+'</b></div><div><span>Nível de controle</span><b>'+fmt(p.nc)+(p.tipo==='pct'?'%':'')+'</b></div><div><span>Área</span><b>'+fmt(area)+' ha</b></div></div>';
  if(a.indice < p.nc) h += '<div class="note n-warn">A infestação está <b>abaixo do nível de controle</b>. A aplicação pode não ser necessária agora: o normal é continuar monitorando.</div>';
  if(!r.pedida){
    h += '<div class="row"><button class="btn pri" '+(r.loading?'disabled':'')+' onclick="A.pedirRec()">'+(r.loading?'<span class="spin"></span>Consultando recomendações e estoque…':'Qual defensivo usar e quanto por hectare?')+'</button>'+
      (a.indice < p.nc ? '<button class="btn" onclick="A.semAplicacao()">Só monitorar, sem aplicação</button>':'')+'</div>';
    return h + '</div>';
  }
  const ops = recsAprov(a.pragaId);
  h += '<div><h2 style="font-size:19px;margin-bottom:6px">Recomendações para '+esc(p.nome)+'</h2><div class="row" style="gap:8px"><span class="integr">Pág. 14102 · recomendações aprovadas</span><span class="integr">Pág. 31202 · estoque consultado</span></div></div><div class="stack" style="gap:10px">';
  if(!ops.length) h += '<div class="note n-warn">Não há recomendação aprovada para esta praga (pág. 14102).</div>';
  ops.forEach(o => {
    const pr = prod(o.material), total = +(o.dose*area).toFixed(3), d = disp(pr), ok = d >= total;
    h += '<label class="opt'+(r.sel===o.material?' on':'')+'"><input type="radio" name="rec" '+(r.sel===o.material?'checked':'')+' onchange="A.selRec(\''+o.material+'\')"><div style="flex:1"><div class="row" style="justify-content:space-between"><div><b>'+esc(pr.nome)+'</b><br><span class="code">'+esc(pr.codigo)+'</span></div>'+(ok?'<span class="badge b-ok">Disponível no estoque</span>':'<span class="badge b-red">Estoque insuficiente</span>')+'</div>'+
      '<div class="grid3" style="margin-top:8px;font-size:14px"><div><span class="mut">Dose</span><br><b>'+fmt(o.dose,3)+' '+pr.un+'/ha</b></div><div><span class="mut">Necessário ('+fmt(area)+' ha)</span><br><b>'+fmt(total,3)+' '+pr.un+'</b></div><div><span class="mut">Disponível</span><br><b>'+fmt(d,3)+' '+pr.un+'</b>'+(ok?'':' <span style="color:var(--red)">(faltam '+fmt(total-d,3)+')</span>')+'</div></div></div></label>';
  });
  h += '</div><div class="note n-warn" style="font-size:13px">Doses e produtos são <b>fictícios, só para demonstração</b>. No sistema real vêm do cadastro técnico (Agrofit + bula), aprovado pelo agrônomo.</div>';
  const sel = ops.find(o=>o.material===r.sel);
  if(sel && disp(prod(sel.material)) < sel.dose*area) h += '<div class="note n-red">O produto escolhido não tem saldo suficiente. Escolha outra opção ou registre a compra na página <a href="#p31201" onclick="event.preventDefault();A.pg(\'31201\')">31201</a>.</div>';
  h += '<label class="f" style="max-width:520px">Enviar para aprovação de <span class="h">Responsável técnico (pág. 14103) que aprova a OS e emite o receituário</span><select class="i" onchange="A.setAgr(this.value)"><option value="">Selecione…</option>'+S.agronomos.map(g=>'<option value="'+g.id+'" '+(r.agr===g.id?'selected':'')+'>'+esc(g.nome)+' · '+esc(g.crea)+'</option>').join('')+'</select></label>';
  h += '<div class="row" style="justify-content:flex-end"><button class="btn pri" id="btnOS" '+(A.podeOS()?'':'disabled')+' onclick="A.gerarOS()">Gerar OS e enviar para aprovação</button></div></div>';
  return h;
}
function vAnalise(P, id){
  const a = S.analises.find(x=>x.id===id); if(!a) return '<div class="empty">Análise não encontrada.</div>';
  const p = praga(a.pragaId), os = a.osId && S.os.find(o=>o.id===a.osId);
  let h = subCrumb(P, code('AN',a.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Análise '+code('AN',a.id)+'</h1><p>'+dbr(a.data)+' · '+esc(a.talhoes.map(t=>tal(t).nome).join(', '))+' · '+esc(cult(a.cultura).nome)+'</p></div>'+statusBadge(a.status)+'</div>';
  h += '<div class="card stack"><div class="photo">'+(a.foto?'<div class="ph" style="border-style:solid"><img src="'+a.foto+'" alt="Foto registrada da praga"></div>':'')+
    '<div style="flex:1;min-width:240px" class="stack"><div><h2 style="font-size:21px">'+esc(p.nome)+'</h2><i class="mut">'+esc(p.cient)+'</i></div>'+
    (a.ia && a.ia.nome_comum ? '<div class="note n-info" style="font-size:13px">Identificada por IA: '+esc(a.ia.nome_comum)+' (confiança '+Math.round((+a.ia.confianca||0)*100)+'%), confirmada pelo usuário.</div>' : '')+
    '<div class="kv"><div><span>'+esc(p.amostra)+'</span><b>'+fmt(a.amostras)+'</b></div><div><span>'+esc(p.achado)+'</span><b>'+fmt(a.encontrado)+'</b></div><div><span>Resultado</span><b>'+fmt(a.indice,1)+(p.tipo==='pct'?'%':' '+esc(p.unidade))+'</b></div><div><span>Área</span><b>'+fmt(areaOf(a.talhoes))+' ha</b></div></div><div>'+nivel(a)+'</div>'+
    (a.obs?'<div><span class="mut" style="font-size:13px">Observação</span><br>'+esc(a.obs)+'</div>':'')+'</div></div></div>';
  h += '<div class="card stack" style="margin-top:16px"><div class="row" style="justify-content:space-between"><h2 style="font-size:19px">Ordem de serviço</h2><span class="integr">Integrado à pág. 12201 (Tratos e Serviços)</span></div>';
  if(os){
    const pr = prod(os.produtoId);
    h += '<div class="row" style="justify-content:space-between"><div><b>'+code('OS',os.id)+'</b> · '+esc(tipoServ(os.tipo).nome)+'<br><span class="mut">'+esc(pr.nome)+' · '+fmt(os.dose,3)+' '+pr.un+'/ha · total '+fmt(os.total,3)+' '+pr.un+'</span></div>'+statusBadge(os.status)+'</div><div><button class="btn pri" onclick="A.pg(\'12201\',{id:'+os.id+'})">Abrir '+code('OS',os.id)+'</button></div>';
  } else {
    const ult = S.os.filter(o=>o.analiseId===a.id && o.status==='Reprovada').pop();
    if(ult) h += '<div class="note n-red">'+code('OS',ult.id)+' foi reprovada: '+esc(ult.motivo)+'</div>';
    h += '<p class="mut" style="margin:0">Nenhuma OS ativa para esta análise.</p><div class="row"><button class="btn pri" onclick="A.abrirRec('+a.id+')">Pedir recomendação de defensivo</button></div>';
  }
  return h + '</div>';
}

// ================= 14104 · Cadastro técnico (Agrofit) =================
function vTecnico(P){
  const ag = ui.perfil==='agronomo';
  const pendP = S.pragas.filter(p=>p.st==='pendente');
  const pendR = S.recs.filter(r=>r.st==='pendente' && praga(r.praga) && praga(r.praga).st==='aprovado');
  let h = pageHead(P, 'Busca novas espécies e defensivos registrados no Agrofit (MAPA). Tudo entra como pendente até o agrônomo aprovar.',
    '<button class="btn pri" '+(ui.syncing?'disabled':'')+' onclick="A.sync()">'+(ui.syncing?'<span class="spin"></span>Consultando Agrofit…':'Atualizar pelo Agrofit')+'</button>');
  h += '<div class="note n-info" style="margin-bottom:16px">Neste protótipo a consulta é <b>simulada</b>. Na versão real, o sistema chama a API Agrofit (Embrapa AgroAPI) e a IA lê as bulas para preencher dose, volume de calda e número de aplicações.'+(S.sync?' Última atualização: '+dbr(S.sync)+'.':'')+'</div>';
  h += '<div class="card stack"><h2 style="font-size:19px">Aguardando aprovação</h2>';
  if(!pendP.length && !pendR.length) h += '<p class="mut" style="margin:0">Nada pendente. Toque em <b>Atualizar pelo Agrofit</b> para buscar novidades.</p>';
  pendP.forEach(p => {
    const rs = S.recs.filter(r=>r.praga===p.id);
    h += '<div class="opt"><div class="row" style="justify-content:space-between;width:100%"><div><b>Nova espécie: '+esc(p.nome)+'</b> <i class="mut">'+esc(p.cient)+'</i><br><span class="mut">'+esc(p.culturas.map(c=>cult(c).nome).join(', '))+' · nível de controle sugerido: '+fmt(p.nc)+' '+esc(p.unidade)+'</span><br><span class="mut">Defensivos: '+rs.map(r=>esc(prod(r.material).nome)+' '+fmt(r.dose,3)+' '+prod(r.material).un+'/ha').join('; ')+'</span></div>'+
      (ag?'<div class="row"><button class="btn sm pri" onclick="A.aprovarPraga(\''+p.id+'\')">Aprovar</button><button class="btn sm danger" onclick="A.descartarPraga(\''+p.id+'\')">Descartar</button></div>':'<span class="badge b-warn">Aguardando agrônomo</span>')+'</div></div>';
  });
  pendR.forEach(r => {
    const pr = prod(r.material);
    h += '<div class="opt"><div class="row" style="justify-content:space-between;width:100%"><div><b>Novo defensivo para '+esc(praga(r.praga).nome)+':</b> '+esc(pr.nome)+' · '+fmt(r.dose,3)+' '+pr.un+'/ha<br><span class="mut">Fonte: '+esc(r.fonte||'')+'</span></div>'+
      (ag?'<div class="row"><button class="btn sm pri" onclick="A.aprovarRec(\''+r.id+'\')">Aprovar</button><button class="btn sm danger" onclick="A.descartarRec(\''+r.id+'\')">Descartar</button></div>':'<span class="badge b-warn">Aguardando agrônomo</span>')+'</div></div>';
  });
  if(!ag && (pendP.length||pendR.length)) h += '<span class="mut" style="font-size:13px">Para aprovar, troque o perfil no topo para Agrônomo responsável.</span>';
  return h + '</div>';
}

// ================= 12201 / 12202 · Ordens de serviço =================
function osTable(lista){
  const rows = lista.map(os => { const pr = prod(os.produtoId); return '<tr class="click" onclick="A.pg(\''+(curPg()||'12201')+'\',{id:'+os.id+'})"><td><b>'+code('OS',os.id)+'</b><br><span class="mut">'+dbr(os.criadaEm)+'</span></td><td>'+esc(tipoServ(os.tipo).nome)+'<br><span class="mut">Origem: '+esc(os.origemTxt||code('AN',os.analiseId))+'</span></td><td>'+esc(os.talhoes.map(t=>tal(t.id).nome).join(', '))+'</td><td>'+esc(pr.nome)+'<br><span class="mut">'+fmt(os.total,3)+' '+pr.un+'</span></td><td>'+statusBadge(os.status)+'<br><span class="mut" style="font-size:13px">'+esc(agr(os.agronomo).nome)+'</span></td></tr>'; }).join('');
  return '<div class="card">'+(rows?'<div class="tbox"><table><thead><tr><th>OS</th><th>Serviço</th><th>Talhões</th><th>Insumo</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="empty">Nenhuma OS aqui.</div>')+'</div>';
}
function vTratos(P){
  if(ui.osId) return vOS(P, ui.osId);
  const f = ui.osFiltro;
  const lista = S.os.slice().reverse().filter(o => f==='todas' || (f==='aprovacao' ? o.status==='Aguardando aprovação' : ['Aprovada','Em execução'].includes(o.status)));
  const chip = (id, t) => '<button class="chip'+(f===id?' on':'')+'" aria-pressed="'+(f===id)+'" onclick="ui.osFiltro=\''+id+'\';render()">'+t+'</button>';
  return pageHead(P, 'As OS de defensivo nascem das análises de lavoura (pág. 14201) e só são executadas depois da aprovação do agrônomo.')+
    '<div class="filt">'+chip('todas','Todas')+chip('aprovacao','Aguardando aprovação ('+pend()+')')+chip('liberadas','Liberadas para execução')+'</div>'+osTable(lista);
}
function vAprovacao(P){
  if(ui.osId) return vOS(P, ui.osId);
  const lista = S.os.filter(o=>o.status==='Aguardando aprovação');
  return pageHead(P, 'OS aguardando a decisão do responsável técnico.')+
    (ui.perfil==='agronomo' ? '' : '<div class="note n-warn" style="margin-bottom:14px">Você não está no perfil de agrônomo. Para aprovar, troque o perfil no topo para <b>Agrônomo responsável</b>.</div>')+osTable(lista);
}
function vOS(P, id){
  const os = S.os.find(o=>o.id===id); if(!os) return '<div class="empty">OS não encontrada.</div>';
  const pr = prod(os.produtoId), a = S.analises.find(x=>x.id===os.analiseId), p = a && praga(a.pragaId), ag = agr(os.agronomo);
  let h = subCrumb(P, code('OS',os.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+code('OS',os.id)+' · '+esc(tipoServ(os.tipo).nome)+'</h1><p>Criada em '+dbr(os.criadaEm)+(os.concluidaEm?' · concluída em '+dbr(os.concluidaEm):'')+'</p></div>'+statusBadge(os.status)+'</div>';
  if(os.status==='Aguardando aprovação'){
    if(ui.perfil==='agronomo'){
      h += '<div class="card stack" style="border:2px solid #E2CD98;margin-bottom:16px"><div><h2 style="font-size:19px">Aprovação técnica</h2><p class="mut" style="margin:4px 0 0">Responsável: '+esc(ag.nome)+' · '+esc(ag.crea)+'</p></div>';
      if(ui.apr.modo==='reprovar'){
        h += '<label class="f">Motivo da reprovação<textarea class="i" rows="2" oninput="A.setApr(\'motivo\',this.value)" placeholder="Ex.: trocar produto por rotação de modo de ação">'+esc(ui.apr.motivo)+'</textarea></label>'+
          '<div class="row"><button class="btn danger" id="btnReprovar" '+(ui.apr.motivo.trim()?'':'disabled')+' onclick="A.reprovar('+os.id+')">Confirmar reprovação</button><button class="btn" onclick="A.modoApr(\'\')">Voltar</button></div><span class="mut" style="font-size:13px">Ao reprovar, a reserva no estoque é liberada e a análise volta para nova recomendação.</span>';
      } else {
        h += '<div class="grid2"><label class="f">Nº do receituário agronômico<input class="i" value="'+esc(ui.apr.rec)+'" oninput="A.setApr(\'rec\',this.value)" placeholder="Ex.: RA-2026-0153"></label>'+
          '<label class="f">Orientações para a aplicação <span class="h">Opcional</span><input class="i" value="'+esc(ui.apr.obs)+'" oninput="A.setApr(\'obs\',this.value)" placeholder="Ex.: aplicar no fim da tarde, sem vento"></label></div>'+
          '<div class="row"><button class="btn pri" id="btnAprovar" '+(ui.apr.rec.trim()?'':'disabled')+' onclick="A.aprovar('+os.id+')">Aprovar e liberar OS</button><button class="btn danger" onclick="A.modoApr(\'reprovar\')">Reprovar</button></div>';
      }
      h += '</div>';
    } else h += '<div class="note n-warn" style="margin-bottom:16px"><b>Aguardando aprovação de '+esc(ag.nome)+'.</b> A OS só pode ser executada depois que o agrônomo aprovar e emitir o receituário.<br><span style="font-size:13px">Para testar, troque o perfil no topo para <b>Agrônomo responsável</b>.</span></div>';
  }
  if(os.status==='Reprovada') h += '<div class="note n-red" style="margin-bottom:16px"><b>Reprovada por '+esc(ag.nome)+'.</b> '+esc(os.motivo)+'</div>';
  h += '<div class="card stack">';
  if(a) h += '<div class="note n-info">Origem: <a href="#p14201" onclick="event.preventDefault();A.pg(\'14201\',{view:\'analise\',id:'+a.id+'})"><b>Análise '+code('AN',a.id)+'</b></a> (pág. 14201) · '+esc(p.nome)+' · resultado '+fmt(a.indice,1)+(p.tipo==='pct'?'%':' '+esc(p.unidade))+'</div>';
  if(!a && os.origemTxt) h += '<div class="note n-info">Origem: <b>'+esc(os.origemTxt)+'</b>'+(os.soloId?' · <a href="#p14202" onclick="event.preventDefault();A.pg(\'14202\',{id:'+os.soloId+'})">ver laudo e recomendação</a>':'')+'</div>';
  h += '<div class="kv"><div><span>Produto</span><b>'+esc(pr.nome)+'</b></div><div><span>Dose</span><b>'+fmt(os.dose,3)+' '+pr.un+'/ha</b></div><div><span>Área total</span><b>'+fmt(os.area)+' ha</b></div><div><span>Quantidade total</span><b>'+fmt(os.total,3)+' '+pr.un+'</b></div></div>';
  h += '<div class="tbox"><table><thead><tr><th>Talhão</th><th>Cultura / variedade</th><th class="n">Área (ha)</th><th class="n">Quantidade ('+pr.un+')</th></tr></thead><tbody>'+
    os.talhoes.map(t=>'<tr><td>'+esc(tal(t.id).nome)+'</td><td>'+esc(cult(tal(t.id).cultura).nome)+' · '+esc(refLabel('variedades',tal(t.id).variedade))+'</td><td class="n">'+fmt(t.area)+'</td><td class="n">'+fmt(t.qtd,3)+'</td></tr>').join('')+'</tbody></table></div>';
  h += '<div class="grid2" style="font-size:14px"><div><span class="mut">Responsável técnico</span><br><b>'+esc(ag.nome)+'</b> · '+esc(ag.crea)+'</div><div><span class="mut">Receituário</span><br><b>'+(os.receituario?esc(os.receituario):'—')+'</b>'+(os.obsAgr?'<br><span class="mut">'+esc(os.obsAgr)+'</span>':'')+'</div></div>';
  const est = os.status==='Concluída' ? 'baixado do estoque' : ['Cancelada','Reprovada'].includes(os.status) ? 'reserva liberada' : 'reservado no estoque';
  h += '<div class="row"><span class="integr">Pág. 31202 · '+fmt(os.total,3)+' '+pr.un+' '+est+' · '+esc(pr.codigo)+'</span></div>';
  if(os.status==='Aprovada' || os.status==='Em execução'){
    h += '<div class="row">'+(os.status==='Aprovada'?'<button class="btn" onclick="A.osStatus('+os.id+',\'Em execução\')">Iniciar execução</button>':'')+
      '<button class="btn pri" onclick="A.osStatus('+os.id+',\'Concluída\')">Concluir aplicação</button><button class="btn danger" onclick="A.osStatus('+os.id+',\'Cancelada\')">Cancelar OS</button></div>'+
      '<span class="mut" style="font-size:13px">Ao concluir, o produto sai do estoque. Ao cancelar, a reserva é liberada.</span>';
  }
  h += '<div><h3 style="font-size:16px;margin-bottom:6px">Histórico</h3>'+(os.hist||[]).map(x=>'<div style="font-size:14px;padding:6px 0;border-bottom:1px solid #EFEDE5"><span class="mut">'+dbr(x.data)+'</span> · '+esc(x.txt)+'</div>').join('')+'</div>';
  return h + '</div>';
}

// ================= Suprimentos =================
function vEstoque(P){
  const rows = S.produtos.map(p => { const d = disp(p), g = grupo(p.grupo); return '<tr><td><span class="code">'+esc(p.codigo)+'</span></td><td><b>'+esc(p.nome)+'</b><br><span class="mut" style="font-size:13px">'+esc(fam(g.fam).nome)+' › '+esc(g.nome)+'</span></td><td>'+esc(p.un)+'</td><td class="n">'+fmt(p.saldo,3)+'</td><td class="n">'+fmt(p.reservado,3)+'</td><td class="n"><b>'+fmt(d,3)+'</b></td><td>'+(d<=0?'<span class="badge b-red">Sem saldo</span>':d<10?'<span class="badge b-warn">Baixo</span>':'<span class="badge b-ok">OK</span>')+'</td></tr>'; }).join('');
  return pageHead(P, 'Disponível = saldo − reservado para OS aguardando aprovação ou em execução.', '<button class="btn" onclick="A.pg(\'31201\')">+ Entrada de material</button>')+
    '<div class="card"><div class="tbox"><table><thead><tr><th>Código</th><th>Material</th><th>Un.</th><th class="n">Saldo</th><th class="n">Reservado</th><th class="n">Disponível</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}
function vEntrada(P){
  const e = ui.ent, p = prod(e.mat);
  return pageHead(P, 'Registra a chegada de material no estoque (compra ou transferência).')+(e.msg?'<div class="note n-ok" style="margin-bottom:14px">'+esc(e.msg)+'</div>':'')+
    '<div class="card stack"><div class="formgrid"><label class="f wide">Material <span class="req" aria-hidden="true">*</span><select class="i" onchange="A.setE(\'mat\',this.value);render()"><option value="">Selecione…</option>'+S.produtos.map(x=>'<option value="'+x.id+'" '+(e.mat===x.id?'selected':'')+'>'+esc(x.codigo+' · '+x.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f">Quantidade'+(p?' ('+esc(p.un)+')':'')+' <span class="req" aria-hidden="true">*</span><input class="i" inputmode="decimal" value="'+esc(e.qtd)+'" oninput="A.setE(\'qtd\',this.value)"></label>'+
    '<label class="f">Data<input class="i" type="date" value="'+esc(e.data)+'" onchange="A.setE(\'data\',this.value)"></label>'+
    '<label class="f">Nº da nota fiscal <span class="h">Opcional</span><input class="i" value="'+esc(e.doc)+'" oninput="A.setE(\'doc\',this.value)"></label>'+
    (p?'<div class="f"><span class="mut" style="font-size:13px">Saldo atual</span><b>'+fmt(p.saldo,3)+' '+esc(p.un)+'</b></div>':'')+'</div>'+
    '<div class="row" style="justify-content:flex-end"><button class="btn pri" id="btnEnt" '+(e.mat&&numIn(e.qtd)>0?'':'disabled')+' onclick="A.salvarEntrada()">Registrar entrada</button></div></div>';
}
function vMateriais(P){
  if(ui.mat) return vNovoMat(P);
  const F = ui.matF;
  const lista = S.produtos.filter(p => { const g = grupo(p.grupo); return (!F.fam || g.fam===F.fam) && (!F.grp || g.id===F.grp); });
  const rows = lista.map(p => { const g = grupo(p.grupo); return '<tr><td><span class="code">'+esc(p.codigo)+'</span></td><td><b>'+esc(p.nome)+'</b><div class="pdm" style="margin-top:6px">'+esc(descPDM(g,p.attrs))+'</div></td><td>'+esc(fam(g.fam).nome)+'<br><span class="mut">'+esc(g.nome)+'</span></td><td>'+esc(p.un)+'</td></tr>'; }).join('');
  return pageHead(P, 'Cada material pertence a uma família e a um grupo, e segue o PDM do grupo.', '<button class="btn pri" onclick="A.pg(\'31103\',{novo:true})">+ Novo material</button>')+pdmNote()+
    '<div class="card grid2" style="margin-bottom:14px;padding:14px"><label class="f">Família<select class="i" onchange="A.matF(\'fam\',this.value)"><option value="">Todas</option>'+S.familias.map(f=>'<option value="'+f.id+'" '+(F.fam===f.id?'selected':'')+'>'+f.id+' · '+esc(f.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f">Grupo<select class="i" onchange="A.matF(\'grp\',this.value)"><option value="">Todos</option>'+S.grupos.filter(g=>!F.fam||g.fam===F.fam).map(g=>'<option value="'+g.id+'" '+(F.grp===g.id?'selected':'')+'>'+g.id+' · '+esc(g.nome)+'</option>').join('')+'</select></label></div>'+
    '<div class="card">'+(rows?'<div class="tbox"><table><thead><tr><th>Código</th><th>Material e descrição PDM</th><th>Família / grupo</th><th>Un.</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="empty">Nenhum material neste filtro.</div>')+'</div>';
}
function vNovoMat(P){
  const m = ui.mat, g = grupo(m.grp);
  let h = subCrumb(P,'Novo material')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Novo material</h1><p>Escolha a família e o grupo: o sistema pede as características do PDM e monta a descrição padrão.</p></div><button class="btn" onclick="A.pg(\'31103\')">Cancelar</button></div>';
  h += '<div class="card stack"><div class="grid2"><label class="f">Família<select class="i" onchange="A.setM(\'fam\',this.value)"><option value="">Selecione…</option>'+S.familias.map(f=>'<option value="'+f.id+'" '+(m.fam===f.id?'selected':'')+'>'+f.id+' · '+esc(f.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f">Grupo<select class="i" '+(m.fam?'':'disabled')+' onchange="A.setM(\'grp\',this.value)"><option value="">Selecione…</option>'+S.grupos.filter(x=>x.fam===m.fam).map(x=>'<option value="'+x.id+'" '+(m.grp===x.id?'selected':'')+'>'+x.id+' · '+esc(x.nome)+'</option>').join('')+'</select></label></div>';
  if(g){
    h += '<div><span class="mut" style="font-size:13px">PDM do grupo</span><br><b>'+esc(g.pdm)+'</b></div><div class="grid2">'+
      g.attrs.map((a,i)=>'<label class="f">'+esc(a)+'<input class="i" value="'+esc(m.attrs[a]||'')+'" oninput="A.setMA(grupo(ui.mat.grp).attrs['+i+'],this.value)"></label>').join('')+'</div>'+
      '<div class="grid3"><label class="f">Unidade de controle<input class="i" value="'+esc(m.un)+'" oninput="A.setM(\'un\',this.value)" placeholder="Ex.: L, kg, t, un"></label>'+
      '<label class="f">Saldo inicial <span class="h">Opcional</span><input class="i" inputmode="decimal" value="'+esc(m.saldo)+'" oninput="A.setM(\'saldo\',this.value)" placeholder="0"></label>'+
      '<label class="f">Nome curto <span class="h">Como aparece nas telas</span><input class="i" value="'+esc(m.nome)+'" oninput="A.setM(\'nome\',this.value)" placeholder="Ex.: nome comercial"></label></div>'+
      '<div><span class="mut" style="font-size:13px">Descrição padrão (gerada pelo PDM)</span><div class="pdm" id="pdmPrev" style="margin-top:6px"></div></div>'+
      '<div class="row" style="justify-content:flex-end"><button class="btn pri" id="btnMat" disabled onclick="A.salvarMat()">Salvar material</button></div>';
  }
  return h + '</div>';
}

// ================= Relatórios =================
function filtSel(k, label, ops){ return '<label class="f">'+label+'<select class="i" onchange="A.rf(\''+k+'\',this.value)"><option value="">Todos</option>'+ops.map(o=>'<option value="'+esc(o[0])+'" '+(ui.rf[k]===o[0]?'selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>'; }
function filtDate(k, label){ return '<label class="f">'+label+'<input type="date" class="i" value="'+esc(ui.rf[k]||'')+'" onchange="A.rf(\''+k+'\',this.value)"></label>'; }
function repWrap(P, desc, filters, table){
  return pageHead(P, desc)+'<div class="card" style="margin-bottom:14px"><div class="filters">'+filters+'</div></div><div class="card"><div class="tbox">'+table+'</div><p class="mut" style="font-size:13px;margin:12px 0 0">Gerado em '+dbr(today())+' · Fazenda Demonstração. Exportação em PDF/Excel fica para a versão com servidor.</p></div>';
}
function rAnalises(P){
  const f = ui.rf, rows = S.analises.filter(a => (!f.ade || a.data>=f.ade) && (!f.aate || a.data<=f.aate) && (!f.acult || a.cultura===f.acult) && (!f.apraga || a.pragaId===f.apraga));
  const at = rows.filter(a => a.indice >= praga(a.pragaId).nc).length;
  const t = '<table><thead><tr><th>Análise</th><th>Data</th><th>Talhões</th><th>Cultura</th><th>Praga</th><th class="n">Resultado</th><th>Nível</th><th>Situação</th></tr></thead><tbody>'+
    rows.map(a=>{ const p = praga(a.pragaId); return '<tr><td>'+code('AN',a.id)+'</td><td>'+dbr(a.data)+'</td><td>'+esc(a.talhoes.map(x=>tal(x).nome).join(', '))+'</td><td>'+esc(cult(a.cultura).nome)+'</td><td>'+esc(p.nome)+'</td><td class="n">'+fmt(a.indice,1)+(p.tipo==='pct'?'%':'')+'</td><td>'+nivel(a)+'</td><td>'+statusBadge(a.status)+'</td></tr>'; }).join('')+
    '<tr class="tot"><td colspan="5">Total: '+rows.length+' análise(s)</td><td colspan="3">'+at+' atingiram o nível de controle'+(rows.length?' ('+fmt(at/rows.length*100,0)+'%)':'')+'</td></tr></tbody></table>';
  return repWrap(P, 'Análises de pragas no período, por cultura e espécie.', filtDate('ade','De')+filtDate('aate','Até')+filtSel('acult','Cultura',S.culturas.map(c=>[c.id,c.nome]))+filtSel('apraga','Espécie',S.pragas.map(p=>[p.id,p.nome])), t);
}
function rPragas(P){
  const f = ui.rf, cs = S.culturas.filter(c => !f.pcult || c.id===f.pcult);
  let t = '<table><thead><tr><th>Cultura</th><th>Espécie</th><th>Nome científico</th><th>Nível de controle</th><th>Defensivos aprovados</th><th>Situação</th></tr></thead><tbody>';
  cs.forEach(c => { const ps = S.pragas.filter(p=>p.culturas.includes(c.id)); ps.forEach((p,i) => { t += '<tr><td>'+(i===0?'<b>'+esc(c.nome)+'</b>':'')+'</td><td>'+esc(p.nome)+'</td><td><i>'+esc(p.cient)+'</i></td><td>'+fmt(p.nc)+' '+esc(p.unidade)+'</td><td class="n">'+recsAprov(p.id).length+'</td><td>'+statusBadge(p.st)+'</td></tr>'; }); if(!ps.length) t += '<tr><td><b>'+esc(c.nome)+'</b></td><td colspan="5" class="mut">Nenhuma espécie vinculada.</td></tr>'; });
  return repWrap(P, 'Espécies de pragas vinculadas a cada cultura (pág. 14101).', filtSel('pcult','Cultura',S.culturas.map(c=>[c.id,c.nome])), t+'</tbody></table>');
}
function rOS(P){
  const f = ui.rf, rows = S.os.filter(o => !f.ost || o.status===f.ost);
  const tot = {}; rows.forEach(o => { if(o.status==='Cancelada'||o.status==='Reprovada') return; const p = prod(o.produtoId); tot[p.id] = (tot[p.id]||0) + o.total; });
  let t = '<table><thead><tr><th>OS</th><th>Data</th><th>Serviço</th><th>Talhões</th><th>Material</th><th class="n">Quantidade</th><th>Responsável</th><th>Situação</th></tr></thead><tbody>'+
    rows.map(o=>{ const p = prod(o.produtoId); return '<tr><td>'+code('OS',o.id)+'</td><td>'+dbr(o.criadaEm)+'</td><td>'+esc(tipoServ(o.tipo).nome)+'</td><td>'+esc(o.talhoes.map(x=>tal(x.id).nome).join(', '))+'</td><td>'+esc(p.nome)+'</td><td class="n">'+fmt(o.total,3)+' '+p.un+'</td><td>'+esc(agr(o.agronomo).nome)+'</td><td>'+statusBadge(o.status)+'</td></tr>'; }).join('');
  Object.keys(tot).forEach(k => { const p = prod(k); t += '<tr class="tot"><td colspan="5">Total '+esc(p.nome)+' (exceto canceladas e reprovadas)</td><td class="n">'+fmt(tot[k],3)+' '+p.un+'</td><td colspan="2"></td></tr>'; });
  return repWrap(P, 'Ordens de serviço por situação e quantidade de insumo.', filtSel('ost','Situação',['Aguardando aprovação','Aprovada','Em execução','Concluída','Reprovada','Cancelada'].map(s=>[s,s])), t+'</tbody></table>');
}
function rPosicao(P){
  const f = ui.rf; let t = '<table><thead><tr><th>Família / grupo</th><th>Código</th><th>Material</th><th class="n">Saldo</th><th class="n">Reservado</th><th class="n">Disponível</th></tr></thead><tbody>';
  S.familias.filter(x => !f.efam || x.id===f.efam).forEach(fa => {
    const gs = S.grupos.filter(g=>g.fam===fa.id); let n = 0;
    t += '<tr class="tot"><td colspan="6">'+fa.id+' · '+esc(fa.nome)+'</td></tr>';
    gs.forEach(g => S.produtos.filter(p=>p.grupo===g.id).forEach(p => { n++; t += '<tr><td class="mut">'+esc(g.nome)+'</td><td><span class="code">'+esc(p.codigo)+'</span></td><td>'+esc(p.nome)+'</td><td class="n">'+fmt(p.saldo,3)+' '+p.un+'</td><td class="n">'+fmt(p.reservado,3)+'</td><td class="n"><b>'+fmt(disp(p),3)+'</b></td></tr>'; }));
    if(!n) t += '<tr><td colspan="6" class="mut">Sem materiais.</td></tr>';
  });
  return repWrap(P, 'Posição do estoque por família e grupo.', filtSel('efam','Família',S.familias.map(x=>[x.id,x.id+' · '+x.nome])), t+'</tbody></table>');
}
function rMovs(P){
  const f = ui.rf, rows = S.movs.filter(m => (!f.mde || m.data>=f.mde) && (!f.mate || m.data<=f.mate) && (!f.mtipo || m.tipo===f.mtipo)).slice().reverse();
  const tipos = [...new Set(S.movs.map(m=>m.tipo))];
  const t = '<table><thead><tr><th>Data</th><th>Tipo</th><th>Material</th><th class="n">Quantidade</th><th>Referência</th></tr></thead><tbody>'+
    rows.map(m=>{ const p = prod(m.produtoId); return '<tr><td>'+dbr(m.data)+'</td><td>'+esc(m.tipo)+'</td><td>'+esc(p?p.nome:'')+'</td><td class="n">'+fmt(m.qtd,3)+' '+esc(p?p.un:'')+'</td><td>'+esc(m.ref)+'</td></tr>'; }).join('')+
    '<tr class="tot"><td colspan="5">'+rows.length+' movimentação(ões)</td></tr></tbody></table>';
  return repWrap(P, 'Entradas, reservas e saídas do estoque no período.', filtDate('mde','De')+filtDate('mate','Até')+filtSel('mtipo','Tipo',tipos.map(x=>[x,x])), t);
}

Object.assign(window, {vLavoura, vTecnico, vTratos, vAprovacao, vMateriais, vEntrada, vEstoque, rAnalises, rPragas, rOS, rPosicao, rMovs});

// =====================================================================
// PLUVIOMETRIA — postos pluviométricos e lançamentos de precipitação
// Guardados no banco do artifact (db), para que o Claude consiga ler e
// montar o relatório de chuvas quando o usuário pedir.
//   pluviometros/<PVxx>          {codigo,nome,prop,talhoes[],tipo,lat,lng,ativo,obs}
//   precipitacoes/<data>_<PVxx>  {data,posto,mm,hora,obs,lancadoEm,perfil}
// =====================================================================
let DB = null;
const RAIN = {postos:[], chuvas:[], p:false, c:false, ready:false, err:'', local:false};
const RAIN_PAGES = ['11106','11203','11301'];
function rainRender(){ const a = document.activeElement; if(RAIN_PAGES.includes(curPg()) && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName||''))) render(); }
async function initDB(){
  try{ if(window.claude && claude.use) DB = await claude.use('db'); }catch(e){ DB = null; }
  if(!DB){ RAIN.local = true; S.postos = S.postos||[]; S.chuvas = S.chuvas||[]; RAIN.postos = S.postos; RAIN.chuvas = S.chuvas; RAIN.ready = true; rainRender(); return; }
  const timer = setTimeout(() => { if(!RAIN.ready){ RAIN.err = 'Os dados de chuva ainda não carregaram. Verifique a conexão.'; rainRender(); } }, 10000);
  const done = () => { if(RAIN.p && RAIN.c){ RAIN.ready = true; RAIN.err=''; clearTimeout(timer); } rainRender(); };
  const fail = e => { clearTimeout(timer); RAIN.err = 'Não foi possível ler os dados de chuva ('+(e&&e.code||'erro')+').'; RAIN.ready = true; rainRender(); };
  DB.collection('pluviometros').onSnapshot(s => { RAIN.postos = s.docs.map(d => Object.assign({id:d.id}, d.data())); RAIN.p = true; done(); }, fail);
  DB.collection('precipitacoes').onSnapshot(s => { RAIN.chuvas = s.docs.map(d => Object.assign({id:d.id}, d.data())); RAIN.c = true; done(); }, fail);
}
const posto = id => RAIN.postos.find(p=>p.id===id);
const ontem = () => { const d = new Date(); d.setDate(d.getDate()-1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const addDias = (iso, n) => { const d = new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
const mmFmt = v => fmt(v,1)+' mm';
function rainStatus(){
  if(!RAIN.ready) return '<div class="note n-info" style="margin-bottom:14px"><span class="spin d"></span>Carregando dados de chuva…</div>';
  if(RAIN.err) return '<div class="note n-red" style="margin-bottom:14px">'+esc(RAIN.err)+'</div>';
  if(RAIN.local) return '<div class="note n-warn" style="margin-bottom:14px;font-size:14px">Nesta visualização os dados de chuva ficam só neste aparelho e o Claude não consegue lê-los. Abra pelo app do Claude, conectado à sua conta.</div>';
  return '';
}
async function rainSet(col, id, body){ if(DB){ await DB.doc(col+'/'+id).set(body); return; } const arr = col==='pluviometros' ? S.postos : S.chuvas; const i = arr.findIndex(x=>x.id===id); const o = Object.assign({id}, body); if(i>=0) arr[i] = o; else arr.push(o); save(); }
async function rainDel(col, id){ if(DB){ await DB.doc(col+'/'+id).delete(); return; } const k = col==='pluviometros' ? 'postos' : 'chuvas'; S[k] = S[k].filter(x=>x.id!==id); RAIN.postos = S.postos; RAIN.chuvas = S.chuvas; save(); }

ui.po = null; ui.ch = null; ui.rc = null;
Object.assign(A, {
  // --- 11106 Postos ---
  poNovo(){ ui.po = {edit:'novo', d:{nome:'', prop:(S.propriedades[0]||{}).id||'', talhoes:[], tipo:'manual', lat:'', lng:'', ativo:true, obs:''}, err:'', confirm:false}; render(); },
  poEdit(id){ const p = posto(id); ui.po = {edit:id, d:JSON.parse(JSON.stringify(p)), err:'', confirm:false}; render(); },
  poBack(){ ui.po = null; render(); },
  poSet(k,v,re){ ui.po.d[k] = v; if(re) render(); },
  poTog(id){ const a = ui.po.d.talhoes = ui.po.d.talhoes||[]; const i = a.indexOf(id); if(i>=0) a.splice(i,1); else a.push(id); render(); },
  async poSave(){
    const st = ui.po, d = st.d;
    if(!String(d.nome||'').trim()){ st.err = 'Preencha: Nome do posto'; render(); return; }
    if(!d.prop){ st.err = 'Preencha: Propriedade'; render(); return; }
    for(const k of ['lat','lng']) if(d[k]!=='' && d[k]!=null && isNaN(numIn(d[k]))){ st.err = 'Coordenada inválida em '+(k==='lat'?'Latitude':'Longitude'); render(); return; }
    let id = st.edit;
    if(id==='novo'){ const n = RAIN.postos.map(p=>+String(p.id).replace(/\D/g,'')||0); id = 'PV'+String(Math.max(0,...n)+1).padStart(2,'0'); }
    const body = {codigo:id, nome:String(d.nome).trim(), prop:d.prop, talhoes:d.talhoes||[], tipo:d.tipo||'manual', lat:d.lat===''||d.lat==null?null:numIn(d.lat), lng:d.lng===''||d.lng==null?null:numIn(d.lng), ativo:!!d.ativo, obs:String(d.obs||'')};
    try{ st.saving = true; render(); await rainSet('pluviometros', id, body); ui.po = null; ui.poMsg = 'Posto '+id+' salvo.'; }
    catch(e){ st.saving = false; st.err = e && e.code==='invalid_argument' ? 'Você não tem permissão para gravar aqui.' : 'Não foi possível salvar agora. Tente de novo.'; }
    render();
  },
  async poDel(){
    const st = ui.po, id = st.edit;
    if(RAIN.chuvas.some(c=>c.posto===id)){ st.err = 'Não é possível excluir: este posto já tem lançamentos de precipitação. Marque como inativo.'; render(); return; }
    if(!st.confirm){ st.confirm = true; render(); return; }
    try{ await rainDel('pluviometros', id); ui.po = null; ui.poMsg = 'Posto excluído.'; }catch(e){ st.err = 'Não foi possível excluir agora.'; }
    render();
  },
  // --- 11203 Lançamento ---
  chData(v){ ui.ch = chLoad(v || today()); render(); },
  chSet(pid,k,v){ ui.ch.rows[pid][k] = v; ui.ch.msg=''; },
  async chSave(){
    const st = ui.ch; st.err=''; st.msg='';
    const ops = [];
    for(const p of RAIN.postos.filter(x=>x.ativo!==false)){
      const r = st.rows[p.id]; if(!r) continue;
      const id = st.data+'_'+p.id, atual = RAIN.chuvas.find(c=>c.id===id), mmS = String(r.mm||'').trim();
      if(mmS===''){ if(atual) ops.push(['del', id]); continue; }
      const mm = numIn(mmS);
      if(isNaN(mm) || mm<0){ st.err = 'Valor inválido para '+p.nome+'. Use números (ex.: 12,5) ou 0 se não choveu.'; render(); return; }
      if(mm>300){ st.err = p.nome+': '+fmt(mm,1)+' mm em um dia parece alto demais. Confira a leitura.'; render(); return; }
      const body = {data:st.data, posto:p.id, mm:+mm.toFixed(1), hora:r.hora||'07:00', obs:String(r.obs||''), lancadoEm:new Date().toISOString(), perfil:ui.perfil};
      if(!atual || atual.mm!==body.mm || (atual.hora||'')!==body.hora || (atual.obs||'')!==body.obs) ops.push(['set', id, body]);
    }
    if(!ops.length){ st.msg = 'Nada mudou para salvar.'; render(); return; }
    st.saving = true; render();
    try{ for(const o of ops){ if(o[0]==='set') await rainSet('precipitacoes', o[1], o[2]); else await rainDel('precipitacoes', o[1]); } st.msg = ops.length+' lançamento(s) salvo(s) para '+dbr(st.data)+'.'; }
    catch(e){ st.err = e && e.code==='invalid_argument' ? 'Você não tem permissão para gravar aqui.' : 'Não foi possível salvar tudo. Confira e tente de novo.'; }
    st.saving = false; render();
  },
  // --- 11301 Relatório ---
  rcSet(k,v){ ui.rc[k] = v; render(); },
  rcPer(t){ const h = today(); if(t==='ontem'){ ui.rc.de = ontem(); ui.rc.ate = ontem(); } if(t==='7'){ ui.rc.de = addDias(h,-6); ui.rc.ate = h; } if(t==='mes'){ ui.rc.de = h.slice(0,8)+'01'; ui.rc.ate = h; } if(t==='safra'){ const s = S.safras.find(x=>x.ativa); if(s){ ui.rc.de = s.inicio; ui.rc.ate = h; } } render(); }
});
function chLoad(data){
  const rows = {};
  RAIN.postos.filter(p=>p.ativo!==false).forEach(p => { const c = RAIN.chuvas.find(x=>x.id===data+'_'+p.id); rows[p.id] = {mm: c ? String(c.mm).replace('.',',') : '', hora: c ? c.hora : '07:00', obs: c ? (c.obs||'') : ''}; });
  return {data, rows, msg:'', err:'', saving:false};
}

function vPostos(P){
  if(ui.po) return vPostoForm(P);
  const msg = ui.poMsg ? '<div class="note n-ok" style="margin-bottom:14px">'+esc(ui.poMsg)+'</div>' : ''; ui.poMsg = '';
  const rows = RAIN.postos.slice().sort((a,b)=>a.id<b.id?-1:1).map(p => '<tr class="click" tabindex="0" onclick="A.poEdit(\''+esc(p.id)+'\')" onkeydown="if(event.key===\'Enter\')A.poEdit(\''+esc(p.id)+'\')"><td><span class="code">'+esc(p.id)+'</span></td><td><b>'+esc(p.nome)+'</b></td><td>'+esc(refLabel('propriedades',p.prop))+'</td><td>'+esc((p.talhoes||[]).map(t=>tal(t)?tal(t).nome:t).join(', ')||'—')+'</td><td>'+(p.tipo==='automatico'?'Automático':'Manual')+'</td><td>'+(p.ativo===false?'<span class="badge b-grey">Inativo</span>':'<span class="badge b-ok">Ativo</span>')+'</td></tr>').join('');
  return pageHead(P, 'Locais da propriedade onde há pluviômetro instalado. Cada posto cobre um ou mais talhões.', '<button class="btn pri" onclick="A.poNovo()" '+(RAIN.ready?'':'disabled')+'>+ Novo posto</button>')+rainStatus()+msg+
    '<div class="card"><div class="tbox"><table><thead><tr><th>Código</th><th>Posto</th><th>Propriedade</th><th>Talhões cobertos</th><th>Equipamento</th><th>Situação</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6" class="mut" style="text-align:center;padding:24px">Nenhum posto cadastrado ainda.</td></tr>')+'</tbody></table></div></div>';
}
function vPostoForm(P){
  const st = ui.po, d = st.d, novo = st.edit==='novo';
  let h = subCrumb(P, novo ? 'Novo posto' : 'Editar')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+(novo?'Novo posto pluviométrico':'Posto '+esc(st.edit)+' · '+esc(d.nome))+'</h1></div><button class="btn" onclick="A.poBack()">Voltar para a lista</button></div>';
  h += '<div class="card stack">'+(st.err?'<div class="note n-red" role="alert">'+esc(st.err)+'</div>':'')+'<div class="formgrid">'+
    '<label class="f">Código<input class="i" value="'+esc(novo?'(gerado ao salvar)':st.edit)+'" disabled></label>'+
    '<label class="f" for="po_nome">Nome do posto <span class="req" aria-hidden="true">*</span><input id="po_nome" class="i" value="'+esc(d.nome)+'" placeholder="Ex.: Pluviômetro da sede" oninput="A.poSet(\'nome\',this.value)"></label>'+
    '<label class="f" for="po_prop">Propriedade <span class="req" aria-hidden="true">*</span><select id="po_prop" class="i" onchange="A.poSet(\'prop\',this.value,true)"><option value="">Selecione…</option>'+S.propriedades.map(p=>'<option value="'+esc(p.id)+'" '+(d.prop===p.id?'selected':'')+'>'+esc(p.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f" for="po_tipo">Equipamento<select id="po_tipo" class="i" onchange="A.poSet(\'tipo\',this.value)"><option value="manual" '+(d.tipo!=='automatico'?'selected':'')+'>Manual (leitura no pluviômetro)</option><option value="automatico" '+(d.tipo==='automatico'?'selected':'')+'>Automático (estação)</option></select></label>'+
    '<div class="f wide" style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600"><span id="po_tal">Talhões cobertos pelo posto <span class="h" style="font-weight:400;color:var(--mut);font-size:13px">A chuva lida aqui vale para estes talhões</span></span><div class="chips" role="group" aria-labelledby="po_tal">'+
      S.talhoes.filter(t=>!d.prop || t.prop===d.prop).map(t=>'<button type="button" class="chip'+((d.talhoes||[]).includes(t.id)?' on':'')+'" aria-pressed="'+(d.talhoes||[]).includes(t.id)+'" onclick="A.poTog(\''+t.id+'\')">'+esc(t.nome)+'<small>'+esc(cult(t.cultura).nome)+'</small></button>').join('')+'</div></div>'+
    '<label class="f" for="po_lat">Latitude <span class="h">Opcional, ex.: -22,7341</span><input id="po_lat" class="i" inputmode="decimal" value="'+esc(d.lat==null?'':String(d.lat).replace('.',','))+'" oninput="A.poSet(\'lat\',this.value)"></label>'+
    '<label class="f" for="po_lng">Longitude <span class="h">Opcional, ex.: -47,6481</span><input id="po_lng" class="i" inputmode="decimal" value="'+esc(d.lng==null?'':String(d.lng).replace('.',','))+'" oninput="A.poSet(\'lng\',this.value)"></label>'+
    '<label class="f" style="flex-direction:row;align-items:center;gap:10px;padding-top:22px"><input type="checkbox" '+(d.ativo?'checked':'')+' onchange="A.poSet(\'ativo\',this.checked)" style="width:22px;height:22px;accent-color:var(--g)">Posto ativo <span class="h">Só postos ativos aparecem no lançamento</span></label>'+
    '<label class="f wide" for="po_obs">Observações<textarea id="po_obs" class="i" rows="2" oninput="A.poSet(\'obs\',this.value)">'+esc(d.obs||'')+'</textarea></label></div>'+
    '<div class="row" style="justify-content:space-between"><div>'+(novo?'':'<button class="btn danger" onclick="A.poDel()">'+(st.confirm?'Confirmar exclusão':'Excluir')+'</button>')+'</div><div class="row"><button class="btn" onclick="A.poBack()">Cancelar</button><button class="btn pri" '+(st.saving?'disabled':'')+' onclick="A.poSave()">'+(st.saving?'<span class="spin"></span>Salvando…':'Salvar')+'</button></div></div></div>';
  return h;
}
function vChuva(P){
  if(RAIN.ready && (!ui.ch)) ui.ch = chLoad(today());
  let h = pageHead(P, 'Leitura diária dos pluviômetros, em milímetros (1 mm = 1 litro por m²).')+rainStatus();
  if(!RAIN.ready) return h;
  const st = ui.ch, ativos = RAIN.postos.filter(p=>p.ativo!==false);
  if(!ativos.length) return h+'<div class="card empty">Nenhum posto ativo. Cadastre na página <a href="#p11106" onclick="event.preventDefault();A.pg(\'11106\')">11106</a>.</div>';
  h += '<div class="card stack">'+(st.err?'<div class="note n-red" role="alert">'+esc(st.err)+'</div>':'')+(st.msg?'<div class="note n-ok">'+esc(st.msg)+'</div>':'')+
    '<div class="row"><label class="f" style="max-width:220px">Data da chuva<input type="date" class="i" value="'+esc(st.data)+'" max="'+today()+'" onchange="A.chData(this.value)"></label>'+
    '<div class="row" style="gap:6px;padding-top:22px"><button class="btn sm" onclick="A.chData(\''+today()+'\')">Hoje</button><button class="btn sm" onclick="A.chData(\''+ontem()+'\')">Ontem</button></div></div>'+
    '<p class="mut" style="margin:0;font-size:13px">Digite <b>0</b> quando não choveu. Deixe <b>em branco</b> se não houve leitura. A leitura das 7h normalmente registra a chuva das últimas 24 horas [a validar a convenção].</p>'+
    '<div class="tbox"><table><thead><tr><th>Posto</th><th style="width:130px">Chuva (mm)</th><th style="width:120px">Hora da leitura</th><th>Observação</th></tr></thead><tbody>'+
    ativos.sort((a,b)=>a.id<b.id?-1:1).map(p => { const r = st.rows[p.id] || (st.rows[p.id] = {mm:'', hora:'07:00', obs:''}); return '<tr><td><b>'+esc(p.nome)+'</b><br><span class="mut" style="font-size:13px">'+esc(p.id)+' · '+esc((p.talhoes||[]).map(t=>tal(t)?tal(t).nome:t).join(', ')||'sem talhões')+'</span></td>'+
      '<td><label class="sr" for="mm_'+esc(p.id)+'">Chuva em mm, '+esc(p.nome)+'</label><input id="mm_'+esc(p.id)+'" class="i" inputmode="decimal" value="'+esc(r.mm)+'" placeholder="mm" oninput="A.chSet(\''+esc(p.id)+'\',\'mm\',this.value)"></td>'+
      '<td><label class="sr" for="hr_'+esc(p.id)+'">Hora da leitura, '+esc(p.nome)+'</label><input id="hr_'+esc(p.id)+'" type="time" class="i" value="'+esc(r.hora)+'" onchange="A.chSet(\''+esc(p.id)+'\',\'hora\',this.value)"></td>'+
      '<td><label class="sr" for="ob_'+esc(p.id)+'">Observação, '+esc(p.nome)+'</label><input id="ob_'+esc(p.id)+'" class="i" value="'+esc(r.obs)+'" placeholder="Ex.: granizo, pluviômetro transbordou" oninput="A.chSet(\''+esc(p.id)+'\',\'obs\',this.value)"></td></tr>'; }).join('')+
    '</tbody></table></div><div class="row" style="justify-content:flex-end"><button class="btn pri" '+(st.saving?'disabled':'')+' onclick="A.chSave()">'+(st.saving?'<span class="spin"></span>Salvando…':'Salvar lançamentos do dia')+'</button></div></div>';
  const ult = RAIN.chuvas.slice().sort((a,b)=> a.data===b.data ? (a.posto<b.posto?-1:1) : (a.data<b.data?1:-1)).slice(0,20);
  h += '<div class="card" style="margin-top:16px"><h2 style="font-size:19px;margin-bottom:10px">Últimos lançamentos</h2>'+(ult.length?'<div class="tbox"><table><thead><tr><th>Data</th><th>Posto</th><th class="n">Chuva</th><th>Hora</th><th>Observação</th></tr></thead><tbody>'+
    ult.map(c=>'<tr class="click" onclick="A.chData(\''+esc(c.data)+'\')"><td>'+dbr(c.data)+'</td><td>'+esc(posto(c.posto)?posto(c.posto).nome:c.posto)+'</td><td class="n">'+mmFmt(c.mm)+'</td><td>'+esc(c.hora||'')+'</td><td>'+esc(c.obs||'')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="mut" style="margin:0">Nenhum lançamento ainda.</p>')+'</div>';
  return h;
}
function rChuva(P){
  if(!ui.rc) ui.rc = {de:addDias(today(),-6), ate:today(), posto:''};
  const f = ui.rc;
  let h = pageHead(P, 'Chuva por posto pluviométrico no período, com acumulado e dias de chuva.')+rainStatus();
  if(!RAIN.ready) return h;
  const ps = RAIN.postos.filter(p => !f.posto || p.id===f.posto).sort((a,b)=>a.id<b.id?-1:1);
  const ch = RAIN.chuvas.filter(c => c.data>=f.de && c.data<=f.ate && ps.some(p=>p.id===c.posto));
  h += '<div class="card" style="margin-bottom:14px"><div class="filters">'+
    '<label class="f">De<input type="date" class="i" value="'+esc(f.de)+'" onchange="A.rcSet(\'de\',this.value)"></label>'+
    '<label class="f">Até<input type="date" class="i" value="'+esc(f.ate)+'" onchange="A.rcSet(\'ate\',this.value)"></label>'+
    '<label class="f">Posto<select class="i" onchange="A.rcSet(\'posto\',this.value)"><option value="">Todos</option>'+RAIN.postos.map(p=>'<option value="'+esc(p.id)+'" '+(f.posto===p.id?'selected':'')+'>'+esc(p.id+' · '+p.nome)+'</option>').join('')+'</select></label>'+
    '<div class="row" style="gap:6px;align-self:end"><button class="btn sm" onclick="A.rcPer(\'ontem\')">Ontem</button><button class="btn sm" onclick="A.rcPer(\'7\')">7 dias</button><button class="btn sm" onclick="A.rcPer(\'mes\')">Mês</button><button class="btn sm" onclick="A.rcPer(\'safra\')">Safra</button></div></div></div>';
  // Resumo por posto
  let t = '<table><thead><tr><th>Posto</th><th>Talhões</th><th class="n">Acumulado</th><th class="n">Dias com chuva</th><th class="n">Maior chuva no dia</th><th class="n">Leituras</th></tr></thead><tbody>';
  let somaMed = 0, nMed = 0;
  ps.forEach(p => {
    const cs = ch.filter(c=>c.posto===p.id), tot = cs.reduce((s,c)=>s+(+c.mm||0),0), dias = cs.filter(c=>c.mm>0).length, mx = cs.reduce((m,c)=> c.mm>(m?m.mm:-1) ? c : m, null);
    if(cs.length){ somaMed += tot; nMed++; }
    t += '<tr><td><b>'+esc(p.nome)+'</b><br><span class="code">'+esc(p.id)+'</span></td><td>'+esc((p.talhoes||[]).map(x=>tal(x)?tal(x).nome:x).join(', ')||'—')+'</td><td class="n"><b>'+mmFmt(tot)+'</b></td><td class="n">'+dias+'</td><td class="n">'+(mx&&mx.mm>0?mmFmt(mx.mm)+'<br><span class="mut" style="font-size:12px">'+dbr(mx.data)+'</span>':'—')+'</td><td class="n">'+cs.length+'</td></tr>';
  });
  t += '<tr class="tot"><td colspan="2">Média dos postos com leitura</td><td class="n">'+(nMed?mmFmt(somaMed/nMed):'—')+'</td><td colspan="3"></td></tr></tbody></table>';
  // Detalhe diário
  const datas = []; for(let d = f.de; d <= f.ate && datas.length < 62; d = addDias(d,1)) datas.push(d);
  let t2 = '<table><thead><tr><th>Data</th>'+ps.map(p=>'<th class="n">'+esc(p.id)+'</th>').join('')+'<th class="n">Média</th></tr></thead><tbody>';
  datas.slice().reverse().forEach(d => {
    const vals = ps.map(p => { const c = ch.find(x=>x.data===d && x.posto===p.id); return c ? +c.mm : null; });
    const lidos = vals.filter(v=>v!==null);
    t2 += '<tr><td>'+dbr(d)+'</td>'+vals.map(v=>'<td class="n">'+(v===null?'<span class="mut">—</span>':fmt(v,1))+'</td>').join('')+'<td class="n"><b>'+(lidos.length?fmt(lidos.reduce((a,b)=>a+b,0)/lidos.length,1):'—')+'</b></td></tr>';
  });
  t2 += '</tbody></table>';
  return h+'<div class="card" style="margin-bottom:16px"><h2 style="font-size:19px;margin-bottom:10px">Resumo por posto · '+dbr(f.de)+(f.de!==f.ate?' a '+dbr(f.ate):'')+'</h2><div class="tbox">'+t+'</div></div>'+
    '<div class="card"><h2 style="font-size:19px;margin-bottom:10px">Chuva diária (mm)</h2><div class="tbox">'+t2+'</div><p class="mut" style="font-size:13px;margin:12px 0 0">— = sem leitura no dia. Gerado em '+dbr(today())+'.</p></div>';
}
Object.assign(window, {vPostos, vChuva, rChuva});
render();
initAI();
initDB();
