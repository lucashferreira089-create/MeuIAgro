// =====================================================================
// MeuIAGRO — CONTROLE DE ANÁLISES (módulo 14, Gestão Agrícola)
// A análise de pragas (14201) continua no app.js. Aqui ficam o painel do
// módulo e as análises de SOLO e FOLIAR.
//
//   Manutenções  14101 Espécies de pragas · 14102 Recomendações técnicas
//                14103 Responsáveis técnicos · 14104 Atualização pelo Agrofit
//                14105 Laboratórios · 14106 Faixas de interpretação do solo
//                14107 Faixas adequadas na folha · 14108 Calagem e adubação por cultura
//   Processos    14201 Análise de pragas · 14202 Análise de solo · 14203 Análise foliar
//   Relatórios   14301 Análises de pragas · 14302 Pragas por cultura
//                14303 Fertilidade do solo · 14304 Análises foliares
//
// Fluxo das amostras: Coleta (no campo) → resultado do laboratório →
// interpretação automática → recomendação (calagem/gessagem/NPK ou
// diagnóstico foliar) → OS de calagem/gessagem em Tratos e Serviços.
//
// Valores de referência de demonstração, baseados nas tabelas do IAC
// (Boletim 100, SP). A recomendação final é sempre do agrônomo.
// =====================================================================

// ================= Definições =================
const CLASSES = ['Muito baixo','Baixo','Médio','Alto','Muito alto'];
const CLS_BADGE = ['b-red','b-warn','b-blue','b-ok','b-grey'];
const RES_SOLO = [
  {k:'pH', n:'pH (CaCl₂)', u:'', g:'Acidez'}, {k:'HAl', n:'H+Al', u:'mmolc/dm³', g:'Acidez'}, {k:'Al', n:'Alumínio (Al)', u:'mmolc/dm³', g:'Acidez'},
  {k:'MO', n:'Matéria orgânica', u:'g/dm³', g:'Matéria orgânica'},
  {k:'P', n:'Fósforo (P resina)', u:'mg/dm³', g:'Macronutrientes'}, {k:'K', n:'Potássio (K)', u:'mmolc/dm³', g:'Macronutrientes'},
  {k:'Ca', n:'Cálcio (Ca)', u:'mmolc/dm³', g:'Macronutrientes'}, {k:'Mg', n:'Magnésio (Mg)', u:'mmolc/dm³', g:'Macronutrientes'},
  {k:'S', n:'Enxofre (S)', u:'mg/dm³', g:'Macronutrientes'},
  {k:'B', n:'Boro (B)', u:'mg/dm³', g:'Micronutrientes'}, {k:'Cu', n:'Cobre (Cu)', u:'mg/dm³', g:'Micronutrientes'},
  {k:'Fe', n:'Ferro (Fe)', u:'mg/dm³', g:'Micronutrientes'}, {k:'Mn', n:'Manganês (Mn)', u:'mg/dm³', g:'Micronutrientes'},
  {k:'Zn', n:'Zinco (Zn)', u:'mg/dm³', g:'Micronutrientes'},
  {k:'argila', n:'Argila', u:'%', g:'Textura'}
];
const RES_FOLIAR = [
  {k:'N', n:'Nitrogênio (N)', u:'g/kg'}, {k:'P', n:'Fósforo (P)', u:'g/kg'}, {k:'K', n:'Potássio (K)', u:'g/kg'},
  {k:'Ca', n:'Cálcio (Ca)', u:'g/kg'}, {k:'Mg', n:'Magnésio (Mg)', u:'g/kg'}, {k:'S', n:'Enxofre (S)', u:'g/kg'},
  {k:'B', n:'Boro (B)', u:'mg/kg'}, {k:'Cu', n:'Cobre (Cu)', u:'mg/kg'}, {k:'Fe', n:'Ferro (Fe)', u:'mg/kg'},
  {k:'Mn', n:'Manganês (Mn)', u:'mg/kg'}, {k:'Zn', n:'Zinco (Zn)', u:'mg/kg'}
];
const FAIXA_NOMES = {pH:'pH (CaCl₂)', MO:'Matéria orgânica', P:'Fósforo (P resina)', S:'Enxofre (S)', K:'Potássio (K)', Ca:'Cálcio (Ca)', Mg:'Magnésio (Mg)', B:'Boro (B)', Cu:'Cobre (Cu)', Fe:'Ferro (Fe)', Mn:'Manganês (Mn)', Zn:'Zinco (Zn)', V:'Saturação por bases (V%)'};
const FAIXA_UN = {pH:'', MO:'g/dm³', P:'mg/dm³', S:'mg/dm³', K:'mmolc/dm³', Ca:'mmolc/dm³', Mg:'mmolc/dm³', B:'mg/dm³', Cu:'mg/dm³', Fe:'mg/dm³', Mn:'mg/dm³', Zn:'mg/dm³', V:'%'};
const SUGESTAO_FOLIAR = {
  N:'Avaliar adubação nitrogenada de cobertura.', P:'Rever a adubação fosfatada de plantio e conferir o pH do solo.',
  K:'Avaliar potássio em cobertura (cloreto de potássio).', Ca:'Conferir a calagem: cálcio baixo costuma vir de solo ácido.',
  Mg:'Usar calcário dolomítico na próxima calagem ou fonte de magnésio.', S:'Considerar gesso agrícola ou adubo com enxofre.',
  B:'Avaliar boro via foliar ou no solo (ácido bórico).', Cu:'Avaliar cobre via foliar.', Fe:'Avaliar ferro via foliar; conferir encharcamento.',
  Mn:'Avaliar manganês via foliar; pH alto reduz o Mn disponível.', Zn:'Avaliar zinco via foliar ou no sulco de plantio.'
};
// Onde o IAC usa só baixo/médio/alto, o 'muito alto' fica para valores bem fora do comum.
const FAIXAS_PADRAO = {pH:[4.3,5.0,5.5,6.0], MO:[8,15,25,50], P:[6,15,40,80], S:[2,4,10,40], K:[0.7,1.5,3,6], Ca:[2,3,7,60], Mg:[2,4,8,30], B:[0.1,0.2,0.6,2], Cu:[0.1,0.2,0.8,5], Fe:[2,4,12,80], Mn:[0.6,1.2,5,30], Zn:[0.25,0.5,1.2,5], V:[25,50,70,90]};
const AVISO_REF = '<p class="mut" style="font-size:13px;margin:0">Valores de referência de demonstração, baseados nas tabelas do IAC (Boletim 100). A recomendação final é do agrônomo responsável.</p>';

// ================= Cálculos =================
const lab = id => byId('laboratorios', id) || {nome:'—'};
const classe = (k, v) => { const L = (S.faixasSolo||{})[k]; if(!L || v==null || v==='' || isNaN(v)) return null; let i = 0; while(i < 4 && v > L[i]) i++; return i; };
const badgeCls = i => i==null ? '' : '<span class="badge '+CLS_BADGE[i]+'">'+CLASSES[i]+'</span>';
const nivelBar = i => i==null ? '' : '<span class="niv" aria-hidden="true">'+[0,1,2,3,4].map(j=>'<i class="'+(j<=i?'on c'+i:'')+'"></i>').join('')+'</span>';
function calcSolo(r){
  const n = k => (r && r[k]!=null && r[k]!=='' && !isNaN(r[k])) ? +r[k] : null;
  const K = n('K'), Ca = n('Ca'), Mg = n('Mg'), HAl = n('HAl'), Al = n('Al') || 0;
  if(K==null || Ca==null || Mg==null) return {};
  const SB = +(K + Ca + Mg).toFixed(1);
  const CTC = HAl==null ? null : +(SB + HAl).toFixed(1);
  const V = CTC ? +(SB / CTC * 100).toFixed(0) : null;
  const m = (SB + Al) ? +(Al / (SB + Al) * 100).toFixed(0) : 0;
  return {SB, CTC, V, m};
}
const recCult = cultura => S.recSolo.find(r => r.cultura===cultura);
const listaNum = l => (l||[]).map(x => parseFloat(String(x).replace(',','.')) || 0);
const prnt = p => { const v = parseFloat(String((p.attrs||{}).PRNT||'').replace(',','.')); return v>0 ? v : 100; };
const corretivos = () => S.produtos.filter(p => p.grupo==='0202' && !/gesso/i.test(p.nome));
const gessos = () => S.produtos.filter(p => /gesso/i.test(p.nome));
const resultadosTalhao = (tid, prof) => S.amSolo.filter(a => a.status==='Com resultado' && a.talhao===tid && (!prof || a.prof===prof)).sort((a,b)=>a.data<b.data?1:-1);
function recomendacao(a, calcId){
  const t = tal(a.talhao), rc = t ? recCult(t.cultura) : null, c = calcSolo(a.res), out = {rc, c, t};
  if(!rc || !t) return out;
  const cal = prod(calcId) || corretivos()[0];
  out.cal = cal;
  if(c.V!=null && c.CTC){
    const nc = (rc.v2 - c.V) * c.CTC / (10 * (cal ? prnt(cal) : 100));
    out.nc = nc > 0 ? +nc.toFixed(2) : 0;
    out.ncTotal = +(out.nc * t.area).toFixed(2);
  }
  out.mgBaixo = rc.mgMin && a.res.Mg!=null && +a.res.Mg < rc.mgMin;
  // Gessagem: olha a camada 20-40 cm mais recente do talhão
  const sub = a.prof==='20-40' ? a : resultadosTalhao(a.talhao, '20-40')[0];
  if(sub){
    const cs = calcSolo(sub.res), ca = +sub.res.Ca, arg = +sub.res.argila;
    out.sub = sub;
    if((ca < 4 || cs.m > 40) && arg > 0){ out.ng = +(arg * 60 / 1000).toFixed(2); out.ngTotal = +(out.ng * t.area).toFixed(2); out.motivoG = (ca < 4 ? 'cálcio de '+fmt(ca,1)+' mmolc/dm³' : '')+(ca < 4 && cs.m > 40 ? ' e ' : '')+(cs.m > 40 ? 'saturação por alumínio de '+cs.m+'%' : '')+' na camada de 20 a 40 cm'; }
  }
  if(a.prof==='0-20'){
    const cp = classe('P', +a.res.P), ck = classe('K', +a.res.K);
    out.n = +rc.n || 0;
    out.p2o5 = cp==null ? null : listaNum(rc.p2o5)[cp];
    out.k2o = ck==null ? null : listaNum(rc.k2o)[ck];
    out.cp = cp; out.ck = ck;
  }
  return out;
}
function diagFoliar(a){
  const fx = S.faixasFoliar.filter(f => f.cultura===a.cultura);
  return RES_FOLIAR.map(d => {
    const f = fx.find(x=>x.nutriente===d.k), v = a.res ? a.res[d.k] : null;
    if(v==null || v==='' || isNaN(v)) return null;
    const st = !f ? null : +v < f.min ? 'Deficiente' : +v > f.max ? 'Excesso' : 'Adequado';
    return {d, v:+v, f, st};
  }).filter(Boolean);
}
const stBadgeF = s => s==null ? '<span class="mut">sem faixa</span>' : '<span class="badge '+(s==='Adequado'?'b-ok':s==='Deficiente'?'b-red':'b-warn')+'">'+s+'</span>';

// ================= Dados de demonstração =================
function seedSolo(d){
  const P = n => isoPlus(today(), n);
  if(!d.produtos.some(p => p.id==='M12')) d.produtos.push({id:'M12', grupo:'0202', codigo:'0202.0002', nome:'Gesso agrícola', un:'t', saldo:25, reservado:0, attrs:{'Tipo':'Gesso agrícola','PRNT':'—','Embalagem':'A granel'}});
  if(!d.tiposServico.some(t => t.id==='TS4')) d.tiposServico.push({id:'TS4', nome:'Calagem / gessagem', exigeAprov:false});
  d.laboratorios = [
    {id:'LB1', nome:'Laboratório de Solos [demo]', cidade:'[Município]', telefone:'', programa:'Programa de qualidade IAC'},
    {id:'LB2', nome:'Laboratório Agronômico [demo]', cidade:'[Município]', telefone:'', programa:''}
  ];
  d.faixasSolo = JSON.parse(JSON.stringify(FAIXAS_PADRAO));
  const F = (c, k, min, max) => ({id:'FF'+c+k, cultura:c, nutriente:k, min, max});
  d.faixasFoliar = [
    F('CAN','N',18,25),F('CAN','P',1.5,3),F('CAN','K',10,16),F('CAN','Ca',2,8),F('CAN','Mg',1,3),F('CAN','S',1.5,3),F('CAN','B',10,30),F('CAN','Cu',6,15),F('CAN','Fe',40,250),F('CAN','Mn',25,250),F('CAN','Zn',10,50),
    F('BAT','N',40,50),F('BAT','P',2.5,5),F('BAT','K',40,65),F('BAT','Ca',10,20),F('BAT','Mg',3,5),F('BAT','S',2.5,5),F('BAT','B',25,50),F('BAT','Cu',7,20),F('BAT','Fe',50,200),F('BAT','Mn',30,250),F('BAT','Zn',20,60),
    F('AMD','N',30,45),F('AMD','P',2,5),F('AMD','K',17,30),F('AMD','Ca',12,20),F('AMD','Mg',3,8),F('AMD','S',2,3.5),F('AMD','B',20,50),F('AMD','Cu',5,20),F('AMD','Fe',50,300),F('AMD','Mn',20,350),F('AMD','Zn',20,60)
  ];
  d.recSolo = [
    {id:'RS1', cultura:'CAN', v2:60, mgMin:5, n:30, p2o5:['180','150','100','60','40'], k2o:['150','150','120','80','60'], obs:'Cana-planta. Valores de exemplo.'},
    {id:'RS2', cultura:'BAT', v2:60, mgMin:8, n:60, p2o5:['400','300','200','100','60'], k2o:['300','240','180','120','60'], obs:'Adubação de plantio. Valores de exemplo.'},
    {id:'RS3', cultura:'AMD', v2:70, mgMin:8, n:10, p2o5:['80','60','40','20','0'], k2o:['60','50','30','20','0'], obs:'Valores de exemplo.'}
  ];
  const AS = (id, dias, talhao, prof, res, extra) => Object.assign({id, data:P(dias), talhao, prof, subamostras:15, lab:'LB1', laudo:res?'L-'+(2600+id):'', status:res?'Com resultado':'Coletada', dataRes:res?P(dias+12):'', res:res||{}, obs:'', osIds:[]}, extra||{});
  d.amSolo = [
    AS(1,-130,'T01','0-20',{pH:5.4,MO:22,P:45,K:2.8,Ca:30,Mg:9,HAl:28,Al:0,S:8,B:0.3,Cu:1.1,Fe:25,Mn:6,Zn:1.5,argila:22}),
    AS(2,-130,'T02','0-20',{pH:4.8,MO:18,P:12,K:1.2,Ca:15,Mg:5,HAl:38,Al:2,S:5,B:0.18,Cu:0.8,Fe:30,Mn:4,Zn:0.6,argila:18}),
    AS(3,-95,'T03','0-20',{pH:5.0,MO:25,P:9,K:1.4,Ca:18,Mg:6,HAl:34,Al:1,S:6,B:0.22,Cu:1.4,Fe:35,Mn:8,Zn:0.7,argila:45}),
    AS(4,-95,'T03','20-40',{pH:4.5,MO:14,P:4,K:0.9,Ca:3,Mg:2,HAl:42,Al:6,S:9,B:0.15,Cu:1.0,Fe:30,Mn:5,Zn:0.4,argila:50}),
    AS(5,-95,'T04','0-20',{pH:5.6,MO:28,P:22,K:2.4,Ca:32,Mg:12,HAl:25,Al:0,S:10,B:0.4,Cu:1.8,Fe:28,Mn:10,Zn:1.3,argila:48}),
    AS(6,-110,'T05','0-20',{pH:5.2,MO:15,P:18,K:1.6,Ca:20,Mg:6,HAl:30,Al:0.5,S:7,B:0.15,Cu:0.6,Fe:22,Mn:3,Zn:0.8,argila:16}, {lab:'LB2'}),
    AS(7,-5,'T06','0-20',null)
  ];
  const AF = (id, dias, talhao, estadio, folha, res) => ({id, data:P(dias), talhao, cultura:(d.talhoes.find(t=>t.id===talhao)||{}).cultura, estadio, folha, lab:'LB1', laudo:res?'F-'+(800+id):'', status:res?'Com resultado':'Coletada', dataRes:res?P(dias+8):'', res:res||{}, obs:''});
  d.amFoliar = [
    AF(1,-12,'T01','Início da tuberização','3ª folha a partir do topo',{N:44,P:3.1,K:47,Ca:13,Mg:3.8,S:3,B:30,Cu:9,Fe:110,Mn:80,Zn:32}),
    AF(2,-6,'T05','Início do florescimento','Folha recém-madura da haste principal',{N:36,P:2.4,K:15,Ca:14,Mg:4,S:2.4,B:15,Cu:7,Fe:120,Mn:60,Zn:25}),
    AF(3,-1,'T02','Desenvolvimento vegetativo','3ª folha a partir do topo',null)
  ];
  d.seq = Object.assign(d.seq||{}, {as:8, af:4});
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedSolo(_seed()); }; }
if(!S.amSolo){ seedSolo(S); save(); }

// ================= Páginas =================
PAGES.push(
  {pg:'14105', n:'Cadastro de laboratórios', crud:'laboratorios'},
  {pg:'14106', n:'Faixas de interpretação do solo', view:'vFaixasSolo'},
  {pg:'14107', n:'Faixas adequadas na folha (por cultura)', crud:'faixasFoliar'},
  {pg:'14108', n:'Calagem e adubação por cultura', crud:'recSolo'},
  {pg:'14202', n:'Análise de solo', view:'vSolo'},
  {pg:'14203', n:'Análise foliar', view:'vFoliar'},
  {pg:'14303', n:'Relatório de fertilidade do solo', view:'rSolo'},
  {pg:'14304', n:'Relatório de análises foliares', view:'rFoliar'}
);
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);

Object.assign(CRUD, {
  laboratorios: {title:'Laboratório', label:o=>o.nome, cols:['nome','cidade','programa'], fields:[
    {k:'nome', l:'Nome do laboratório', t:'text', req:true, wide:true},
    {k:'cidade', l:'Cidade', t:'text'}, {k:'telefone', l:'Telefone / e-mail', t:'text'},
    {k:'programa', l:'Programa de qualidade', t:'text', h:'Ex.: participa do programa do IAC'}]},
  faixasFoliar: {title:'Faixa adequada na folha', label:o=>cult(o.cultura).nome+' · '+o.nutriente, cols:['cultura','nutriente','min','max'], fields:[
    {k:'cultura', l:'Cultura', t:'ref', ref:'culturas', req:true},
    {k:'nutriente', l:'Nutriente', t:'opt', req:true, opts:RES_FOLIAR.map(d=>[d.k, d.n+' ('+d.u+')'])},
    {k:'min', l:'Mínimo adequado', t:'number', req:true}, {k:'max', l:'Máximo adequado', t:'number', req:true}]},
  recSolo: {title:'Parâmetros da cultura', label:o=>cult(o.cultura).nome, cols:['cultura','v2','mgMin','n','p2o5','k2o'], fields:[
    {k:'cultura', l:'Cultura', t:'ref', ref:'culturas', req:true},
    {k:'v2', l:'Saturação por bases desejada (V%)', t:'number', req:true, h:'Meta da calagem'},
    {k:'mgMin', l:'Magnésio mínimo (mmolc/dm³)', t:'number', h:'Abaixo disso, indicar calcário dolomítico'},
    {k:'n', l:'Nitrogênio no plantio (kg/ha de N)', t:'number'},
    {k:'p2o5', l:'P₂O₅ por classe de P (kg/ha)', t:'list', wide:true, ph:'5 valores: muito baixo, baixo, médio, alto, muito alto'},
    {k:'k2o', l:'K₂O por classe de K (kg/ha)', t:'list', wide:true, ph:'5 valores: muito baixo, baixo, médio, alto, muito alto'},
    {k:'obs', l:'Observações', t:'textarea'}]}
});
Object.assign(REFS_EXTRA, {laboratorios:[['amSolo','lab'],['amFoliar','lab']]});
REFS_EXTRA.talhoes = (REFS_EXTRA.talhoes||[]).concat([['amSolo','talhao'],['amFoliar','talhao']]);
Object.assign(REF_NOME, {amSolo:'Análise de solo', amFoliar:'Análise foliar'});

// ================= Estado de tela =================
Object.assign(ui, {so:null, soF:'todas', fo:null, foF:'todas', fxs:null, fxsErr:''});
{ const _go = A.go;
  A.go = function(r, opts={}){
    const pg = r[0]==='p' ? r.slice(1) : null;
    if(pg==='14202') ui.so = opts.coleta ? novaColetaSolo(opts.talhao) : opts.res ? abrirRes('amSolo', opts.res) : opts.id ? {ver:opts.id, cal:'', agr:''} : null;
    if(pg==='14203') ui.fo = opts.coleta ? novaColetaFol(opts.talhao) : opts.res ? abrirRes('amFoliar', opts.res) : opts.id ? {ver:opts.id} : null;
    if(pg==='14106') ui.fxs = JSON.parse(JSON.stringify(S.faixasSolo));
    if((pg==='14202' || pg==='14203') && opts.msg) ui.lf.msg = opts.msg;
    return _go.call(A, r, opts);
  };
}
function novaColetaSolo(talhao){ return {modo:'coleta', data:today(), talhoes:talhao?[talhao]:[], prof:'0-20', subamostras:'15', lab:(S.laboratorios[0]||{}).id||'', obs:'', err:''}; }
function novaColetaFol(talhao){ return {modo:'coleta', data:today(), talhao:talhao||'', estadio:'', folha:'', lab:(S.laboratorios[0]||{}).id||'', obs:'', err:''}; }
function abrirRes(col, id){ const a = S[col].find(x=>x.id===id); return {modo:'res', id, laudo:a.laudo||'', dataRes:a.dataRes||today(), lab:a.lab, res:Object.assign({}, a.res), err:''}; }

// ================= Ações =================
Object.assign(A, {
  // ---- Solo: coleta ----
  soSet(k, v, re){ ui.so[k] = v; ui.so.err=''; if(re) render(); },
  soTal(campo, id){ const a = ui.so.talhoes, i = a.indexOf(id); if(i>=0) a.splice(i,1); else a.push(id); ui.so.err=''; render(); },
  soColetar(){
    const f = ui.so;
    if(!f.talhoes.length){ f.err = 'Escolha pelo menos um talhão.'; return render(); }
    const profs = f.prof==='ambas' ? ['0-20','20-40'] : [f.prof], ids = [];
    f.talhoes.forEach(t => profs.forEach(p => { const n = {id:S.seq.as++, data:f.data||today(), talhao:t, prof:p, subamostras:parseInt(f.subamostras)||0, lab:f.lab, laudo:'', status:'Coletada', dataRes:'', res:{}, obs:String(f.obs).trim(), osIds:[]}; S.amSolo.push(n); ids.push(n.id); }));
    save();
    A.pg('14202', {msg: ids.length+' amostra(s) registrada(s): '+ids.map(id => { const a = S.amSolo.find(x=>x.id===id); return code('AS',id)+' ('+tal(a.talhao).nome+' · '+a.prof+' cm)'; }).join(', ')+'. Escreva o código no saquinho da amostra.'});
  },
  // ---- Resultado (solo e foliar) ----
  resSet(k, v){ const f = curPg()==='14202' ? ui.so : ui.fo; f[k] = v; f.err=''; },
  resV(col, k, v){ const f = col==='amSolo' ? ui.so : ui.fo; f.res[k] = v; if(col==='amSolo') A.soCalc(); },
  soCalc(){
    const f = ui.so; if(!f || f.modo!=='res') return;
    const c = calcSolo(numRes(f.res, RES_SOLO));
    const e = $('soCalc'); if(e) e.innerHTML = calcBox(c);
  },
  resExemplo(col){
    const f = col==='amSolo' ? ui.so : ui.fo, a = S[col].find(x=>x.id===f.id);
    if(col==='amSolo') f.res = a.prof==='20-40' ? {pH:'4,6',MO:'13',P:'5',K:'1,0',Ca:'4',Mg:'3',HAl:'40',Al:'4',S:'8',B:'0,16',Cu:'0,9',Fe:'26',Mn:'4',Zn:'0,5',argila:'38'} : {pH:'4,9',MO:'19',P:'11',K:'1,3',Ca:'16',Mg:'4',HAl:'36',Al:'1,5',S:'6',B:'0,19',Cu:'0,9',Fe:'27',Mn:'4',Zn:'0,6',argila:'35'};
    else { const base = {CAN:{N:'19',P:'1,8',K:'9',Ca:'4',Mg:'1,5',S:'1,8',B:'12',Cu:'7',Fe:'90',Mn:'60',Zn:'12'}, BAT:{N:'38',P:'2,9',K:'42',Ca:'12',Mg:'2,6',S:'3',B:'28',Cu:'9',Fe:'95',Mn:'70',Zn:'25'}, AMD:{N:'33',P:'2,5',K:'19',Ca:'13',Mg:'3,5',S:'2,2',B:'18',Cu:'6',Fe:'100',Mn:'55',Zn:'22'}}; f.res = Object.assign({}, base[a.cultura]||base.CAN); }
    f.laudo = f.laudo || (col==='amSolo'?'L-':'F-')+(3000+a.id);
    render();
  },
  resSalvar(col){
    const f = col==='amSolo' ? ui.so : ui.fo, a = S[col].find(x=>x.id===f.id), defs = col==='amSolo' ? RES_SOLO : RES_FOLIAR;
    const res = numRes(f.res, defs), obrig = col==='amSolo' ? ['pH','P','K','Ca','Mg','HAl'] : ['N','P','K'];
    const falta = obrig.filter(k => res[k]==null);
    if(falta.length){ f.err = 'Preencha pelo menos: '+falta.map(k => defs.find(d=>d.k===k).n).join(', ')+'.'; return render(); }
    const ruim = defs.filter(d => f.res[d.k]!=null && String(f.res[d.k]).trim()!=='' && res[d.k]==null);
    if(ruim.length){ f.err = 'Número inválido em: '+ruim.map(d=>d.n).join(', ')+'.'; return render(); }
    Object.assign(a, {res, laudo:String(f.laudo).trim(), dataRes:f.dataRes||today(), lab:f.lab, status:'Com resultado'});
    save();
    A.pg(col==='amSolo' ? '14202' : '14203', {id:a.id, msg:'Resultado do laudo '+(a.laudo||'')+' lançado para '+tal(a.talhao).nome+'.'});
  },
  amExcluir(col, id){
    const a = S[col].find(x=>x.id===id);
    if(a.osIds && a.osIds.some(o => { const os = S.os.find(x=>x.id===o); return os && !['Cancelada','Reprovada'].includes(os.status); })){ ui.lf.msg = 'Esta análise tem OS ativa. Cancele a OS antes de excluir.'; return render(); }
    S[col] = S[col].filter(x=>x.id!==id); save();
    A.pg(col==='amSolo' ? '14202' : '14203', {msg:(col==='amSolo'?code('AS',id):code('AF',id))+' excluída.'});
  },
  soRec(k, v){ ui.so[k] = v; render(); },
  soGerarOS(tipo){
    const a = S.amSolo.find(x=>x.id===ui.so.ver), r = recomendacao(a, ui.so.cal), t = r.t;
    const p = tipo==='gesso' ? prod(ui.so.gesso) || gessos()[0] : r.cal;
    const dose = tipo==='gesso' ? r.ng : r.nc;
    const agrId = ui.so.agr || (S.agronomos[0]||{}).id;
    if(!p || !(dose>0)) return;
    const total = +(dose * t.area).toFixed(3);
    S.seq.os++;
    const os = {id:S.seq.os, analiseId:null, soloId:a.id, origemTxt:'Análise de solo '+code('AS',a.id)+' · '+t.nome, tipo:'TS4', criadaEm:today(), talhoes:[{id:t.id, area:t.area, qtd:total}], produtoId:p.id, dose, total, area:t.area, agronomo:agrId, status:'Aprovada', hist:[{data:today(), txt:'OS de '+(tipo==='gesso'?'gessagem':'calagem')+' criada pela análise de solo '+code('AS',a.id)+' · '+fmt(dose,2)+' t/ha de '+p.nome}]};
    S.os.push(os);
    p.reservado = +(p.reservado + total).toFixed(3);
    S.movs.push({data:today(), produtoId:p.id, tipo:'Reserva', qtd:total, ref:code('OS',os.id)});
    (a.osIds = a.osIds||[]).push(os.id);
    save(); ui.lf.msg = code('OS',os.id)+' criada: '+fmt(total,2)+' t de '+p.nome+' reservadas no estoque para o '+t.nome+'.'; render();
  },
  // ---- Foliar: coleta ----
  foSet(k, v, re){ ui.fo[k] = v; ui.fo.err=''; if(re) render(); },
  foColetar(){
    const f = ui.fo, t = tal(f.talhao);
    if(!t){ f.err = 'Escolha o talhão.'; return render(); }
    if(!String(f.estadio).trim()){ f.err = 'Informe o estádio da cultura (ex.: início do florescimento).'; return render(); }
    const n = {id:S.seq.af++, data:f.data||today(), talhao:t.id, cultura:t.cultura, estadio:String(f.estadio).trim(), folha:String(f.folha).trim(), lab:f.lab, laudo:'', status:'Coletada', dataRes:'', res:{}, obs:String(f.obs).trim()};
    S.amFoliar.push(n); save();
    A.pg('14203', {msg:'Amostra '+code('AF',n.id)+' registrada ('+t.nome+'). Escreva o código no saquinho e envie ao laboratório.'});
  },
  // ---- Faixas do solo ----
  fxsSet(k, i, v){ ui.fxs[k][i] = v; },
  fxsSalvar(){
    const novo = {};
    for(const k of Object.keys(ui.fxs)){
      const L = ui.fxs[k].map(v => pnum(v));
      if(L.some(isNaN)){ ui.lf.msg = ''; ui.fxsErr = 'Número inválido em '+FAIXA_NOMES[k]+'.'; return render(); }
      for(let i=1;i<4;i++) if(L[i] < L[i-1]){ ui.fxsErr = 'Em '+FAIXA_NOMES[k]+', cada limite precisa ser maior que o anterior.'; return render(); }
      novo[k] = L;
    }
    S.faixasSolo = novo; ui.fxsErr = ''; save(); ui.lf.msg = 'Faixas salvas. As análises passam a ser interpretadas com os novos limites.'; render();
  },
  fxsPadrao(){ ui.fxs = JSON.parse(JSON.stringify(FAIXAS_PADRAO)); render(); }
});
function numRes(r, defs){ const o = {}; defs.forEach(d => { const v = pnum(r[d.k]); if(!isNaN(v)) o[d.k] = v; }); return o; }
function calcBox(c){
  if(c.SB==null) return '<span class="mut">Preencha K, Ca, Mg e H+Al para calcular.</span>';
  return '<div class="kv"><div><span>Soma de bases (SB)</span><b>'+fmt(c.SB,1)+'</b></div><div><span>CTC</span><b>'+(c.CTC==null?'—':fmt(c.CTC,1))+'</b></div><div><span>Saturação por bases (V%)</span><b>'+(c.V==null?'—':c.V+'%')+'</b> '+badgeCls(classe('V',c.V))+'</div><div><span>Saturação por Al (m%)</span><b>'+c.m+'%</b>'+(c.m>40?' <span class="badge b-red">Alto</span>':'')+'</div></div>';
}

// ================= Componentes =================
function chipsLab(sel, fn){ return '<div class="chips">'+S.laboratorios.map(l=>'<button type="button" class="chip'+(sel===l.id?' on':'')+'" aria-pressed="'+(sel===l.id)+'" onclick="'+fn+'(\'lab\',\''+l.id+'\',true)">'+esc(l.nome)+'</button>').join('')+'</div>'; }
function amCard(col, a){
  const solo = col==='amSolo', t = tal(a.talhao) || {nome:'—'}, cod = solo ? code('AS',a.id) : code('AF',a.id), pg = solo ? '14202' : '14203';
  let resumo = '';
  if(a.status==='Com resultado'){
    if(solo){ const c = calcSolo(a.res); resumo = 'pH '+fmt(a.res.pH,1)+' · V '+(c.V==null?'—':c.V+'%')+' · P '+fmt(a.res.P,0)+' · K '+fmt(a.res.K,1); }
    else { const dg = diagFoliar(a), def = dg.filter(x=>x.st==='Deficiente'), exc = dg.filter(x=>x.st==='Excesso'); resumo = def.length||exc.length ? [def.length?'Deficiente: '+def.map(x=>x.d.k).join(', '):'', exc.length?'Excesso: '+exc.map(x=>x.d.k).join(', '):''].filter(Boolean).join(' · ') : 'Tudo na faixa adequada'; }
  }
  const dias = diasAte(a.data) * -1;
  return '<div class="linha-w'+(a.status==='Coletada' && dias>20?' venc':'')+'"><button class="linha" onclick="A.pg(\''+pg+'\',{id:'+a.id+'})"><span class="l1"><span class="mut">'+cod+' · coletada em '+dbr(a.data)+'</span>'+(a.status==='Coletada'?'<span class="badge b-blue">No laboratório há '+dias+' dia(s)</span>':'<span class="badge b-ok">Com resultado</span>')+'</span>'+
    '<span class="l2"><b>'+esc(t.nome)+' · '+esc(cult(t.cultura).nome)+(solo?' · '+esc(a.prof)+' cm':'')+'</b><b>'+(a.laudo?'Laudo '+esc(a.laudo):'')+'</b></span>'+
    '<span class="l3"><span>'+esc(lab(a.lab).nome)+(solo?'':' · '+esc(a.estadio))+'</span><span>'+esc(resumo)+'</span></span></button>'+
    (a.status==='Coletada'?'<button class="btn sm pri pagar" onclick="A.pg(\''+pg+'\',{res:'+a.id+'})">Lançar resultado</button>':'')+'</div>';
}
function listaAmostras(col, filtro, setFiltro){
  const todas = S[col].slice().sort((a,b)=>a.data<b.data?1:-1);
  const lista = todas.filter(a => filtro==='todas' || (filtro==='coletadas' ? a.status==='Coletada' : a.status==='Com resultado') && (!ui.lf.talhao || a.talhao===ui.lf.talhao)).filter(a => !ui.lf.talhao || a.talhao===ui.lf.talhao);
  const nCol = todas.filter(a=>a.status==='Coletada').length;
  const chip = (id, t) => '<button class="chip'+(filtro===id?' on':'')+'" aria-pressed="'+(filtro===id)+'" onclick="'+setFiltro+'=\''+id+'\';render()">'+t+'</button>';
  return '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:10px"><div class="filt" style="margin:0">'+chip('todas','Todas')+chip('coletadas','No laboratório ('+nCol+')')+chip('resultado','Com resultado')+'</div>'+filtroTalhao(S.talhoes)+'</div>'+
    (lista.length ? '<div class="lista">'+lista.map(a => amCard(col, a)).join('')+'</div>' : '<div class="card empty">Nenhuma amostra aqui.</div>');
}
function formRes(col, P){
  const f = col==='amSolo' ? ui.so : ui.fo, a = S[col].find(x=>x.id===f.id), t = tal(a.talhao), solo = col==='amSolo', defs = solo ? RES_SOLO : RES_FOLIAR;
  const cod = solo ? code('AS',a.id) : code('AF',a.id);
  let h = subCrumb(P, 'Resultado '+cod)+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Lançar resultado · '+cod+'</h1><p>'+esc(t.nome)+' · '+esc(cult(t.cultura).nome)+(solo?' · '+esc(a.prof)+' cm':' · '+esc(a.estadio))+' · coletada em '+dbr(a.data)+'</p></div><button class="btn" onclick="A.pg(\''+P.pg+'\')">Cancelar</button></div>';
  h += '<div class="card stack">'+(f.err?'<div class="note n-red" role="alert">'+esc(f.err)+'</div>':'')+
    '<div class="formgrid"><label class="f"><span>Nº do laudo</span><input class="i" value="'+esc(f.laudo)+'" oninput="A.resSet(\'laudo\',this.value)"></label><label class="f"><span>Data do resultado</span><input type="date" class="i" value="'+esc(f.dataRes)+'" onchange="A.resSet(\'dataRes\',this.value)"></label>'+
    '<label class="f wide"><span>Laboratório</span><select class="i" onchange="A.resSet(\'lab\',this.value)">'+S.laboratorios.map(l=>'<option value="'+l.id+'" '+(f.lab===l.id?'selected':'')+'>'+esc(l.nome)+'</option>').join('')+'</select></label></div>'+
    '<div class="row" style="justify-content:space-between"><span class="mut" style="font-size:14px">Digite os valores como estão no laudo. Use vírgula ou ponto.</span><button class="btn sm" onclick="A.resExemplo(\''+col+'\')">Preencher com laudo de exemplo</button></div>';
  const grupos = solo ? [...new Set(defs.map(d=>d.g))] : ['Macronutrientes (g/kg)','Micronutrientes (mg/kg)'];
  grupos.forEach(g => {
    const ds = solo ? defs.filter(d=>d.g===g) : defs.filter(d => g.startsWith('Macro') ? d.u==='g/kg' : d.u==='mg/kg');
    h += '<fieldset class="ponto"><legend>'+esc(g)+'</legend><div class="resgrid">'+ds.map(d => '<label class="f"><span>'+esc(d.n)+(d.u?' <span class="h">'+esc(d.u)+'</span>':'')+'</span><input class="i big-in" inputmode="decimal" value="'+esc(f.res[d.k]==null?'':String(f.res[d.k]).replace('.',','))+'" oninput="A.resV(\''+col+'\',\''+d.k+'\',this.value)"></label>').join('')+'</div></fieldset>';
  });
  if(solo) h += '<div class="card" style="background:#FAFAF6"><h2 style="font-size:17px;margin-bottom:8px">Calculado pelo sistema</h2><div id="soCalc">'+calcBox(calcSolo(numRes(f.res, RES_SOLO)))+'</div></div>';
  h += acaoFixa('<button class="btn pri" onclick="A.resSalvar(\''+col+'\')">Salvar resultado</button>')+'</div>';
  return h;
}

// ================= 14202 · Análise de solo =================
function vSolo(P){
  const f = ui.so;
  if(f && f.ver) return vSoloVer(P, f.ver);
  if(f && f.modo==='res') return formRes('amSolo', P);
  if(f && f.modo==='coleta') return vColetaSolo(P);
  const ts = talhoesSafra(), sem = ts.filter(t => !resultadosTalhao(t.id,'0-20').some(a => a.data >= isoPlus(today(), -365)) && !S.amSolo.some(a=>a.talhao===t.id && a.status==='Coletada'));
  let h = pageHead(P, 'Coleta no campo, resultado do laboratório e recomendação de calagem, gessagem e adubação.', '<button class="btn pri" onclick="A.pg(\'14202\',{coleta:true})">+ Registrar coleta</button>')+msgLav();
  if(sem.length) h += '<div class="note n-warn" style="margin-bottom:14px"><b>'+sem.length+' talhão(ões) sem análise de solo no último ano:</b> '+sem.map(t=>'<a href="#p14202" onclick="event.preventDefault();A.pg(\'14202\',{coleta:true,talhao:\''+t.id+'\'})">'+esc(t.nome)+'</a>').join(', ')+'</div>';
  return h + listaAmostras('amSolo', ui.soF, 'ui.soF');
}
function vColetaSolo(P){
  const f = ui.so;
  let h = subCrumb(P, 'Nova coleta')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Registrar coleta de solo</h1></div><button class="btn" onclick="A.pg(\'14202\')">Cancelar</button></div>';
  h += '<div class="card stack form-campo">'+(f.err?'<div class="note n-red" role="alert">'+esc(f.err)+'</div>':'');
  h += '<div class="f"><span>Quando foi?</span>'+chipsData(f.data, 'A.soSet')+'</div>';
  h += '<div class="f"><span>Quais talhões? <span class="req" aria-hidden="true">*</span> <span class="h">Pode marcar mais de um: cada talhão vira uma amostra</span></span>'+fzChips(S.talhoes)+'<div class="tcards" role="group" aria-label="Talhões">'+fzFiltrar(S.talhoes, f.talhoes).map(t => { const on = f.talhoes.includes(t.id), ult = resultadosTalhao(t.id,'0-20')[0]; return '<button type="button" class="tcard'+(on?' on':'')+'" aria-pressed="'+on+'" onclick="A.soTal(\'talhao\',\''+t.id+'\')"><b>'+esc(t.nome)+'</b><small>'+esc(cult(t.cultura).nome)+' · '+fmt(t.area,2)+' ha</small><small>'+(ult?'Última análise: '+dbr(ult.data):'Nunca analisado')+'</small></button>'; }).join('')+'</div></div>';
  h += '<div class="f"><span>Profundidade</span><div class="chips">'+[['0-20','0 a 20 cm'],['20-40','20 a 40 cm'],['ambas','As duas']].map(([k,l])=>'<button type="button" class="chip'+(f.prof===k?' on':'')+'" aria-pressed="'+(f.prof===k)+'" onclick="A.soSet(\'prof\',\''+k+'\',true)">'+l+'</button>').join('')+'</div><span class="h">A camada de 20 a 40 cm mostra se precisa de gesso.</span></div>';
  h += '<div class="formgrid"><label class="f"><span>Nº de pontos (subamostras) por amostra</span><input class="i big-in" inputmode="numeric" value="'+esc(f.subamostras)+'" oninput="A.soSet(\'subamostras\',this.value)"><span class="h">O recomendado é de 15 a 20 pontos em zigue-zague</span></label>'+
    '<div class="f"><span>Laboratório</span>'+chipsLab(f.lab, 'A.soSet')+'</div>'+
    '<label class="f wide"><span>Observação <span class="h">Opcional</span></span><textarea class="i" rows="2" oninput="A.soSet(\'obs\',this.value)" placeholder="Ex.: parte baixa do talhão coletada separada">'+esc(f.obs)+'</textarea></label></div>';
  h += acaoFixa('<button class="btn pri" onclick="A.soColetar()">Salvar coleta</button>')+'</div>';
  return h;
}
function vSoloVer(P, id){
  const a = S.amSolo.find(x=>x.id===id); if(!a) return '<div class="empty">Análise não encontrada.</div>';
  const t = tal(a.talhao), c = calcSolo(a.res), r = recomendacao(a, ui.so.cal);
  let h = subCrumb(P, code('AS',a.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+code('AS',a.id)+' · '+esc(t.nome)+' · '+esc(a.prof)+' cm</h1><p>'+esc(cult(t.cultura).nome)+' · coletada em '+dbr(a.data)+' · '+esc(lab(a.lab).nome)+(a.laudo?' · laudo '+esc(a.laudo):'')+'</p></div><button class="btn" onclick="A.pg(\'14202\')">Voltar</button></div>'+msgLav();
  if(a.status!=='Com resultado') return h + '<div class="card stack"><div class="note n-info">Amostra no laboratório. Quando o laudo chegar, lance o resultado.</div><div class="row"><button class="btn pri" onclick="A.pg(\'14202\',{res:'+a.id+'})">Lançar resultado</button><button class="btn danger" onclick="A.amExcluir(\'amSolo\','+a.id+')">Excluir amostra</button></div></div>';
  // Interpretação
  h += '<div class="grid2" style="align-items:start;margin-bottom:14px"><div class="card stack"><h2 style="font-size:18px">Laudo interpretado</h2><div class="tbox"><table><thead><tr><th>Item</th><th class="n">Valor</th><th>Classe</th></tr></thead><tbody>'+
    RES_SOLO.filter(d => a.res[d.k]!=null).map(d => { const i = classe(d.k, a.res[d.k]); return '<tr><td>'+esc(d.n)+'</td><td class="n">'+fmt(a.res[d.k],2)+' <span class="mut" style="font-size:12px">'+esc(d.u)+'</span></td><td>'+(i==null?'<span class="mut">—</span>':nivelBar(i)+' '+badgeCls(i))+'</td></tr>'; }).join('')+
    '</tbody></table></div></div><div class="card stack"><h2 style="font-size:18px">Calculado</h2>'+calcBox(c)+AVISO_REF+'</div></div>';
  // Recomendação
  h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">Recomendação para '+esc(cult(t.cultura).nome)+' · '+esc(t.nome)+' ('+fmt(t.area,2)+' ha)</h2>';
  if(!r.rc) h += '<div class="note n-warn">Não há parâmetros de calagem e adubação para '+esc(cult(t.cultura).nome)+'. Cadastre na <a href="#p14108" onclick="event.preventDefault();A.pg(\'14108\')">pág. 14108</a>.</div>';
  else {
    const osDe = (a.osIds||[]).map(o=>S.os.find(x=>x.id===o)).filter(Boolean);
    if(a.prof==='0-20'){
      h += '<div class="rec-bloco"><h3>Calagem</h3>';
      if(r.nc==null) h += '<p class="mut">Faltam dados (H+Al) para calcular.</p>';
      else if(r.nc<=0) h += '<div class="note n-ok">V% atual de <b>'+c.V+'%</b> já atende a meta de '+r.rc.v2+'%. <b>Não precisa de calcário.</b></div>';
      else {
        h += '<div class="kv"><div><span>V% atual → meta</span><b>'+c.V+'% → '+r.rc.v2+'%</b></div><div><span>Dose</span><b>'+fmt(r.nc,2)+' t/ha</b></div><div><span>Total no talhão</span><b>'+fmt(r.ncTotal,2)+' t</b></div><div><span>Calcário (PRNT)</span><b>'+(r.cal?esc(r.cal.nome)+' ('+fmt(prnt(r.cal),0)+'%)':'—')+'</b></div></div>'+
          '<p class="mut" style="font-size:13px;margin:0">NC = (V2 − V1) × CTC ÷ (10 × PRNT) = ('+r.rc.v2+' − '+c.V+') × '+fmt(c.CTC,1)+' ÷ (10 × '+fmt(r.cal?prnt(r.cal):100,0)+')</p>';
        if(r.mgBaixo) h += '<div class="note n-warn">Magnésio de '+fmt(a.res.Mg,1)+' mmolc/dm³ está abaixo de '+r.rc.mgMin+': use <b>calcário dolomítico</b>.</div>';
        const osCal = osDe.find(o => o.produtoId===(r.cal||{}).id && !['Cancelada','Reprovada'].includes(o.status));
        if(osCal) h += '<div class="row"><span class="integr">'+code('OS',osCal.id)+' · '+esc(osCal.status)+'</span><button class="btn sm" onclick="A.pg(\'12201\',{id:'+osCal.id+'})">Abrir OS</button></div>';
        else if(r.cal){
          const disp_ = disp(r.cal);
          h += '<div class="formgrid"><label class="f"><span>Calcário do estoque</span><select class="i" onchange="A.soRec(\'cal\',this.value)">'+corretivos().map(p=>'<option value="'+p.id+'" '+(r.cal.id===p.id?'selected':'')+'>'+esc(p.nome)+' · PRNT '+fmt(prnt(p),0)+'% · disp. '+fmt(disp(p),2)+' '+esc(p.un)+'</option>').join('')+'</select></label>'+
            '<label class="f"><span>Responsável técnico</span><select class="i" onchange="A.soRec(\'agr\',this.value)">'+S.agronomos.map(g=>'<option value="'+g.id+'" '+((ui.so.agr||S.agronomos[0].id)===g.id?'selected':'')+'>'+esc(g.nome)+'</option>').join('')+'</select></label></div>'+
            (disp_ < r.ncTotal ? '<div class="note n-warn">Estoque disponível de '+fmt(disp_,2)+' t não cobre as '+fmt(r.ncTotal,2)+' t. <a href="#p32201" onclick="event.preventDefault();A.pg(\'32201\',{novo:true})">Fazer ordem de compra</a>.</div>' : '')+
            '<div class="row"><button class="btn pri" onclick="A.soGerarOS(\'calcario\')">Gerar OS de calagem</button><span class="mut" style="font-size:13px">A OS vai para Tratos e Serviços já liberada e reserva o calcário.</span></div>';
        }
      }
      h += '</div>';
    }
    h += '<div class="rec-bloco"><h3>Gessagem</h3>';
    if(!r.sub) h += '<p class="mut" style="margin:0">Sem análise da camada de 20 a 40 cm neste talhão. <a href="#p14202" onclick="event.preventDefault();A.pg(\'14202\',{coleta:true,talhao:\''+t.id+'\'})">Registrar coleta de 20 a 40 cm</a>.</p>';
    else if(!r.ng) h += '<div class="note n-ok">A camada de 20 a 40 cm ('+code('AS',r.sub.id)+') não pede gesso.</div>';
    else {
      h += '<div class="note n-warn">Indicado por '+esc(r.motivoG)+' ('+code('AS',r.sub.id)+').</div><div class="kv"><div><span>Dose (argila '+fmt(r.sub.res.argila,0)+'%)</span><b>'+fmt(r.ng,2)+' t/ha</b></div><div><span>Total no talhão</span><b>'+fmt(r.ngTotal,2)+' t</b></div></div><p class="mut" style="font-size:13px;margin:0">NG (kg/ha) = 6 × argila (g/kg)</p>';
      const osG = osDe.find(o => /gesso/i.test((prod(o.produtoId)||{}).nome||'') && !['Cancelada','Reprovada'].includes(o.status));
      if(osG) h += '<div class="row"><span class="integr">'+code('OS',osG.id)+' · '+esc(osG.status)+'</span><button class="btn sm" onclick="A.pg(\'12201\',{id:'+osG.id+'})">Abrir OS</button></div>';
      else if(gessos().length) h += '<div class="row"><button class="btn" onclick="A.soGerarOS(\'gesso\')">Gerar OS de gessagem</button><span class="mut" style="font-size:13px">Usa '+esc(gessos()[0].nome)+' · disp. '+fmt(disp(gessos()[0]),2)+' t</span></div>';
    }
    h += '</div>';
    if(a.prof==='0-20'){
      h += '<div class="rec-bloco"><h3>Adubação de plantio (NPK)</h3><div class="kv"><div><span>N</span><b>'+fmt(r.n,0)+' kg/ha</b></div><div><span>P₂O₅ · fósforo '+(r.cp==null?'—':CLASSES[r.cp].toLowerCase())+'</span><b>'+(r.p2o5==null?'—':fmt(r.p2o5,0)+' kg/ha')+'</b></div><div><span>K₂O · potássio '+(r.ck==null?'—':CLASSES[r.ck].toLowerCase())+'</span><b>'+(r.k2o==null?'—':fmt(r.k2o,0)+' kg/ha')+'</b></div><div><span>No talhão</span><b>'+fmt(r.n*t.area,0)+' / '+fmt((r.p2o5||0)*t.area,0)+' / '+fmt((r.k2o||0)*t.area,0)+' kg</b></div></div>'+
        '<p class="mut" style="font-size:13px;margin:0">Quantidade de nutriente. Para saber quanto adubo comprar, divida pela concentração da fórmula (ex.: 100 kg/ha de P₂O₅ com 04-14-08 = 714 kg/ha do adubo).</p></div>';
    }
  }
  h += '</div><div class="row"><button class="btn" onclick="A.pg(\'14202\',{coleta:true,talhao:\''+t.id+'\'})">Nova coleta neste talhão</button><button class="btn danger" onclick="A.amExcluir(\'amSolo\','+a.id+')">Excluir análise</button></div>';
  return h;
}

// ================= 14203 · Análise foliar =================
function vFoliar(P){
  const f = ui.fo;
  if(f && f.ver) return vFoliarVer(P, f.ver);
  if(f && f.modo==='res') return formRes('amFoliar', P);
  if(f && f.modo==='coleta') return vColetaFol(P);
  const comDef = S.amFoliar.filter(a => a.status==='Com resultado' && diagFoliar(a).some(x=>x.st && x.st!=='Adequado'));
  let h = pageHead(P, 'Mostra se a planta está conseguindo absorver os nutrientes. Compara o laudo com a faixa adequada de cada cultura (pág. 14107).', '<button class="btn pri" onclick="A.pg(\'14203\',{coleta:true})">+ Registrar coleta</button>')+msgLav();
  if(comDef.length) h += '<div class="note n-warn" style="margin-bottom:14px"><b>'+comDef.length+' análise(s) com nutriente fora da faixa:</b> '+comDef.map(a=>'<a href="#p14203" onclick="event.preventDefault();A.pg(\'14203\',{id:'+a.id+'})">'+esc(tal(a.talhao).nome)+'</a>').join(', ')+'</div>';
  return h + listaAmostras('amFoliar', ui.foF, 'ui.foF');
}
function vColetaFol(P){
  const f = ui.fo, t = tal(f.talhao);
  let h = subCrumb(P, 'Nova coleta')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>Registrar coleta foliar</h1></div><button class="btn" onclick="A.pg(\'14203\')">Cancelar</button></div>';
  h += '<div class="card stack form-campo">'+(f.err?'<div class="note n-red" role="alert">'+esc(f.err)+'</div>':'');
  h += '<div class="f"><span>Quando foi?</span>'+chipsData(f.data, 'A.foSet')+'</div>';
  h += '<div class="f"><span>Qual talhão? <span class="req" aria-hidden="true">*</span></span>'+talhaoCards(f.talhao, 'A.foSet', {lista:S.talhoes.filter(x=>!x.viveiro && plantadoEm(x.id,x.safra)>0), semBarra:true, info:x=>{ const u = S.amFoliar.filter(a=>a.talhao===x.id).pop(); return u ? 'Última foliar: '+dbr(u.data) : 'Sem análise foliar'; }})+'</div>';
  if(t){
    const dica = {CAN:['Folha +1 (primeira com colarinho visível), terço médio, sem a nervura','4 a 6 meses'], BAT:['3ª folha a partir do topo','Início da tuberização'], AMD:['Folha recém-madura da haste principal','Início do florescimento']}[t.cultura] || ['',''];
    h += '<div class="note n-info" style="font-size:14px"><b>'+esc(cult(t.cultura).nome)+':</b> coletar a '+esc(dica[0].toLowerCase())+'. Época indicada: '+esc(dica[1].toLowerCase())+'.</div>';
    h += '<div class="formgrid"><label class="f"><span>Estádio da cultura <span class="req" aria-hidden="true">*</span></span><input class="i" value="'+esc(f.estadio)+'" oninput="A.foSet(\'estadio\',this.value)" placeholder="Ex.: '+esc(dica[1])+'"></label>'+
      '<label class="f"><span>Folha coletada</span><input class="i" value="'+esc(f.folha)+'" oninput="A.foSet(\'folha\',this.value)" placeholder="Ex.: '+esc(dica[0])+'"></label>'+
      '<div class="f wide"><span>Laboratório</span>'+chipsLab(f.lab, 'A.foSet')+'</div>'+
      '<label class="f wide"><span>Observação <span class="h">Opcional</span></span><textarea class="i" rows="2" oninput="A.foSet(\'obs\',this.value)" placeholder="Ex.: folhas com amarelecimento nas bordas">'+esc(f.obs)+'</textarea></label></div>';
  }
  h += acaoFixa('<button class="btn pri" onclick="A.foColetar()" '+(t?'':'disabled')+'>Salvar coleta</button>')+'</div>';
  return h;
}
function vFoliarVer(P, id){
  const a = S.amFoliar.find(x=>x.id===id); if(!a) return '<div class="empty">Análise não encontrada.</div>';
  const t = tal(a.talhao);
  let h = subCrumb(P, code('AF',a.id))+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+code('AF',a.id)+' · '+esc(t.nome)+'</h1><p>'+esc(cult(a.cultura).nome)+' · '+esc(a.estadio)+' · coletada em '+dbr(a.data)+' · '+esc(lab(a.lab).nome)+(a.laudo?' · laudo '+esc(a.laudo):'')+'</p></div><button class="btn" onclick="A.pg(\'14203\')">Voltar</button></div>'+msgLav();
  if(a.status!=='Com resultado') return h + '<div class="card stack"><div class="note n-info">Amostra no laboratório. Quando o laudo chegar, lance o resultado.</div><div class="row"><button class="btn pri" onclick="A.pg(\'14203\',{res:'+a.id+'})">Lançar resultado</button><button class="btn danger" onclick="A.amExcluir(\'amFoliar\','+a.id+')">Excluir amostra</button></div></div>';
  const dg = diagFoliar(a), fora = dg.filter(x => x.st && x.st!=='Adequado');
  h += '<div class="card stack" style="margin-bottom:14px">'+(fora.length ? '<div class="note n-warn"><b>'+fora.length+' nutriente(s) fora da faixa adequada.</b></div>' : '<div class="note n-ok"><b>Todos os nutrientes na faixa adequada.</b></div>')+
    '<div class="tbox"><table><thead><tr><th>Nutriente</th><th class="n">Valor</th><th>Faixa adequada</th><th>Onde está</th><th>Diagnóstico</th></tr></thead><tbody>'+
    dg.map(x => { return '<tr><td>'+esc(x.d.n)+'</td><td class="n">'+fmt(x.v,2)+' <span class="mut" style="font-size:12px">'+esc(x.d.u)+'</span></td><td class="mut">'+(x.f?fmt(x.f.min,2)+' a '+fmt(x.f.max,2):'—')+'</td><td style="min-width:120px">'+(x.f?faixaBar(x):'')+'</td><td>'+stBadgeF(x.st)+'</td></tr>'; }).join('')+'</tbody></table></div>'+AVISO_REF+'</div>';
  if(fora.length) h += '<div class="card stack" style="margin-bottom:14px"><h2 style="font-size:18px">O que fazer</h2>'+fora.map(x => '<div class="parc"><span><b>'+esc(x.d.n)+'</b> · '+(x.st==='Deficiente'?'abaixo':'acima')+' da faixa</span><span>'+esc(x.st==='Deficiente' ? SUGESTAO_FOLIAR[x.d.k] : 'Rever doses e conferir se a amostra não foi contaminada (poeira, defensivo).')+'</span></div>').join('')+
    '<p class="mut" style="font-size:13px;margin:0">Confira também a análise de solo do talhão: <a href="#p14202" onclick="event.preventDefault();A.pg(\'14202\')">pág. 14202</a>.</p></div>';
  if(a.obs) h += '<div class="note n-info" style="margin-bottom:14px">'+esc(a.obs)+'</div>';
  h += '<div class="row"><button class="btn" onclick="A.pg(\'14203\',{coleta:true,talhao:\''+t.id+'\'})">Nova coleta neste talhão</button><button class="btn danger" onclick="A.amExcluir(\'amFoliar\','+a.id+')">Excluir análise</button></div>';
  return h;
}
function faixaBar(x){
  const lo = x.f.min, hi = x.f.max, ini = lo * 0.4, fim = hi * 1.4, pct = v => Math.max(0, Math.min(100, (v - ini) / (fim - ini) * 100));
  return '<span class="fbar" aria-hidden="true"><span class="fok" style="left:'+pct(lo)+'%;width:'+(pct(hi)-pct(lo))+'%"></span><span class="fpt '+(x.st==='Adequado'?'ok':x.st==='Deficiente'?'def':'exc')+'" style="left:'+pct(x.v)+'%"></span></span>';
}

// ================= 14106 · Faixas de interpretação do solo =================
function vFaixasSolo(P){
  const f = ui.fxs || (ui.fxs = JSON.parse(JSON.stringify(S.faixasSolo)));
  let h = pageHead(P, 'Limites usados para classificar cada resultado do laudo. Um valor até o 1º limite é muito baixo; acima do 4º, muito alto.')+msgLav();
  if(ui.fxsErr) h += '<div class="note n-red" role="alert" style="margin-bottom:14px">'+esc(ui.fxsErr)+'</div>';
  h += '<div class="card stack"><div class="tbox"><table><thead><tr><th>Item</th><th>Unidade</th>'+['Muito baixo até','Baixo até','Médio até','Alto até'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+
    Object.keys(f).map(k => '<tr><td><b>'+esc(FAIXA_NOMES[k]||k)+'</b></td><td class="mut">'+esc(FAIXA_UN[k]||'')+'</td>'+f[k].map((v,i)=>'<td><label class="sr" for="fx_'+k+i+'">'+esc(FAIXA_NOMES[k])+' limite '+(i+1)+'</label><input id="fx_'+k+i+'" class="i" style="min-width:80px" inputmode="decimal" value="'+esc(String(v).replace('.',','))+'" oninput="A.fxsSet(\''+k+'\','+i+',this.value)"></td>').join('')+'</tr>').join('')+
    '</tbody></table></div>'+AVISO_REF+'<div class="row" style="justify-content:flex-end"><button class="btn" onclick="A.fxsPadrao()">Voltar ao padrão</button><button class="btn pri" onclick="A.fxsSalvar()">Salvar faixas</button></div></div>';
  return h;
}

// ================= Relatórios =================
function rSolo(P){
  const f = ui.rf, ts = S.talhoes.filter(t => !f.scult || t.cultura===f.scult);
  let tot = {cal:0, ges:0};
  let t = '<table><thead><tr><th>Talhão</th><th>Cultura</th><th>Última análise</th><th class="n">pH</th><th class="n">MO</th><th>P</th><th>K</th><th class="n">V%</th><th class="n">Calcário</th><th class="n">Gesso</th></tr></thead><tbody>';
  ts.forEach(x => {
    const a = resultadosTalhao(x.id,'0-20')[0];
    if(!a){ t += '<tr><td><b>'+esc(x.nome)+'</b></td><td>'+esc(cult(x.cultura).nome)+'</td><td colspan="8" class="mut">Sem análise de solo com resultado</td></tr>'; return; }
    const c = calcSolo(a.res), r = recomendacao(a);
    tot.cal += r.ncTotal||0; tot.ges += r.ngTotal||0;
    t += '<tr class="click" onclick="A.pg(\'14202\',{id:'+a.id+'})"><td><b>'+esc(x.nome)+'</b></td><td>'+esc(cult(x.cultura).nome)+'</td><td>'+code('AS',a.id)+' · '+dbr(a.data)+(a.data < isoPlus(today(),-365)?' <span class="badge b-warn">+1 ano</span>':'')+'</td><td class="n">'+fmt(a.res.pH,1)+'</td><td class="n">'+fmt(a.res.MO,0)+'</td><td>'+badgeCls(classe('P',a.res.P))+'</td><td>'+badgeCls(classe('K',a.res.K))+'</td><td class="n">'+(c.V==null?'—':c.V+'%')+'</td><td class="n">'+(r.nc?fmt(r.nc,2)+' t/ha<br><span class="mut">'+fmt(r.ncTotal,1)+' t</span>':'—')+'</td><td class="n">'+(r.ng?fmt(r.ng,2)+' t/ha<br><span class="mut">'+fmt(r.ngTotal,1)+' t</span>':'—')+'</td></tr>';
  });
  t += '<tr class="tot"><td colspan="8">Total de corretivo recomendado</td><td class="n">'+fmt(tot.cal,1)+' t</td><td class="n">'+fmt(tot.ges,1)+' t</td></tr></tbody></table>';
  const cal = corretivos()[0], ges = gessos()[0];
  t += '<p class="mut" style="font-size:13px;margin:12px 0 0">Estoque disponível: '+(cal?esc(cal.nome)+' '+fmt(disp(cal),1)+' t':'')+(ges?' · '+esc(ges.nome)+' '+fmt(disp(ges),1)+' t':'')+'. Calcário calculado com PRNT de '+(cal?fmt(prnt(cal),0):'100')+'%.</p>';
  return repWrap(P, 'Último laudo de 0 a 20 cm de cada talhão, com a classe de fósforo e potássio e a necessidade de corretivos.', filtSel('scult','Cultura',S.culturas.map(c=>[c.id,c.nome])), t);
}
function rFoliar(P){
  const f = ui.rf, as = S.amFoliar.filter(a => a.status==='Com resultado' && (!f.fcult || a.cultura===f.fcult) && (!f.ftal || a.talhao===f.ftal)).sort((a,b)=>a.data<b.data?1:-1);
  let t = '<table><thead><tr><th>Análise</th><th>Data</th><th>Talhão</th><th>Cultura / estádio</th><th>Deficiente</th><th>Excesso</th></tr></thead><tbody>'+
    as.map(a => { const dg = diagFoliar(a), d = dg.filter(x=>x.st==='Deficiente'), e = dg.filter(x=>x.st==='Excesso'); return '<tr class="click" onclick="A.pg(\'14203\',{id:'+a.id+'})"><td>'+code('AF',a.id)+'</td><td>'+dbr(a.data)+'</td><td>'+esc(tal(a.talhao).nome)+'</td><td>'+esc(cult(a.cultura).nome)+'<br><span class="mut">'+esc(a.estadio)+'</span></td><td>'+(d.length?d.map(x=>'<span class="badge b-red">'+x.d.k+' '+fmt(x.v,1)+'</span>').join(' '):'<span class="mut">—</span>')+'</td><td>'+(e.length?e.map(x=>'<span class="badge b-warn">'+x.d.k+' '+fmt(x.v,1)+'</span>').join(' '):'<span class="mut">—</span>')+'</td></tr>'; }).join('')+
    '<tr class="tot"><td colspan="6">'+as.length+' análise(s) · '+as.filter(a=>!diagFoliar(a).some(x=>x.st && x.st!=='Adequado')).length+' com todos os nutrientes na faixa</td></tr></tbody></table>';
  return repWrap(P, 'Análises foliares com os nutrientes abaixo ou acima da faixa adequada.', filtSel('fcult','Cultura',S.culturas.map(c=>[c.id,c.nome]))+filtSel('ftal','Talhão',S.talhoes.filter(x=>!x.viveiro).map(x=>[x.id,x.nome])), t);
}

// ================= Painel do módulo 14 =================
const anAguardando = () => S.analises.filter(a => a.status==='Aguardando recomendação');
const pendTecnicas = () => S.pragas.filter(p=>p.st==='pendente').length + S.recs.filter(r=>r.st==='pendente').length;
Object.assign(MODCOUNT, {'14': () => anAguardando().length + S.amSolo.filter(a=>a.status==='Coletada' && diasAte(a.data) < -20).length + S.amFoliar.filter(a=>a.status==='Coletada' && diasAte(a.data) < -20).length});
{ const _home = vModHome;
  vModHome = function(mod){
    const base = _home(mod);
    if(mod!=='14') return base;
    const ult30 = S.analises.filter(a => a.data >= isoPlus(today(), -30));
    const nivel30 = ult30.filter(a => { const p = praga(a.pragaId); return p && a.indice >= p.nc; });
    const ag = anAguardando(), pt = pendTecnicas();
    const noLab = S.amSolo.filter(a=>a.status==='Coletada').length + S.amFoliar.filter(a=>a.status==='Coletada').length;
    const calNec = talhoesSafra().map(t => { const a = resultadosTalhao(t.id,'0-20')[0]; return a ? recomendacao(a).ncTotal||0 : 0; }).reduce((s,x)=>s+x,0);
    const folFora = S.amFoliar.filter(a => a.status==='Com resultado' && a.data>=isoPlus(today(),-60) && diagFoliar(a).some(x=>x.st && x.st!=='Adequado')).length;
    const at = (onc, ico, t, d) => '<button class="atalho" onclick="'+onc+'"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ico+'</svg><b>'+t+'</b><small>'+d+'</small></button>';
    const top = '<div class="painel"><h2 class="sec" style="margin-top:0">Registrar</h2><div class="grid3 atalhos">'+
      at('A.novaAnalise()', '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/><path d="M11 8v6M8 11h6"/>', 'Análise de pragas', 'contagem no talhão, com foto')+
      at("A.pg('14202',{coleta:true})", '<path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 17c2 2 4 3 8 3s6-1 8-3"/>', 'Coleta de solo', '0 a 20 e 20 a 40 cm')+
      at("A.pg('14203',{coleta:true})", '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l7-7"/>', 'Coleta foliar', 'folha indicada para a cultura')+'</div>'+
      '<div class="grid4" style="margin-top:12px">'+
      '<a class="card mini'+(ag.length?' alerta-warn':'')+'" href="#p14201" onclick="event.preventDefault();A.pg(\'14201\')"><span>Pragas sem recomendação</span><b>'+ag.length+'</b><small>'+nivel30.length+' de '+ult30.length+' atingiram o nível em 30 dias</small></a>'+
      '<a class="card mini" href="#p14202" onclick="event.preventDefault();ui.soF=\'coletadas\';A.pg(\'14202\')"><span>Amostras no laboratório</span><b>'+noLab+'</b><small>solo e foliar aguardando laudo</small></a>'+
      '<a class="card mini" href="#p14303" onclick="event.preventDefault();A.pg(\'14303\')"><span>Calcário recomendado</span><b>'+fmt(calNec,1)+' t</b><small>pelos últimos laudos de solo</small></a>'+
      '<a class="card mini'+(folFora?' alerta-red':'')+'" href="#p14304" onclick="event.preventDefault();A.pg(\'14304\')"><span>Foliar fora da faixa</span><b>'+folFora+'</b><small>análises nos últimos 60 dias</small></a></div>'+
      (pt?'<a class="alerta" href="#p14104" onclick="event.preventDefault();A.pg(\'14104\')"><span><b>'+pt+' cadastro(s) técnico(s) pendente(s)</b> · espécies ou recomendações aguardando aprovação do agrônomo</span><span aria-hidden="true">›</span></a>':'')+'</div>';
    return base.replace('<div class="idx">', top+'<div class="idx">');
  };
}

Object.assign(window, {vSolo, vFoliar, vFaixasSolo, rSolo, rFoliar});
ui.route = parseRoute(location.hash);
render();
