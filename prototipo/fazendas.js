// =====================================================================
// MeuIAGRO — FAZENDAS E TALHÕES (módulo 11, Manutenções)
//   11104 Cadastro de fazendas (código único, tipo, proprietário, endereço,
//         cidade, coordenadas)
//   11105 Cadastro de talhões (código único dentro da fazenda, variedade
//         predominante + outras variedades sem repetir, plantio, estágio de
//         corte e ciclo da cana, situação)
// Também troca a base de demonstração: 10 fazendas com nomes próprios e
// ~60 talhões, e espalha análises, OS e laudos por elas.
// Carregado depois de todos os módulos e antes do assistente.
// =====================================================================

const fzCurto = id => { const f = byId('propriedades', id); return f ? f.nome.replace(/^Fazenda\s+/i,'') : '—'; };
const talNomePadrao = (fid, cod) => fzCurto(fid)+' · T'+cod;
const ESTAGIOS = ['Cana-planta','2º corte','3º corte','4º corte','5º corte','6º corte ou mais'];
const CICLOS = ['Cana de ano (12 meses)','Cana de ano e meio (18 meses)','Cana de inverno'];
const SITUACOES = ['Em preparo','Em plantio','Em desenvolvimento','Pronto para colheita','Em colheita','Colhido','Em reforma'];
const TIPOS_FAZ = [['propria','Própria'],['arrendada','Arrendada'],['parceria','Parceria agrícola'],['comodato','Comodato'],['sede','Sede / escritório']];
const tipoFazNome = k => (TIPOS_FAZ.find(x=>x[0]===k)||[k,k||'—'])[1];

// ================= Base de demonstração =================
function seedFaz(d){
  const P = n => isoPlus(today(), n);
  let sd = 11; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280, pick = a => a[Math.floor(rnd()*a.length)];
  // Variedades de cana a mais
  [['V7','CAN','RB966928',365],['V8','CAN','CTC 20',365],['V9','CAN','IACSP95-5000',365],['V10','CAN','RB92579',365],['V11','CAN','CTC 9001',365]].forEach(([id,c,n,ci]) => { if(!d.variedades.some(v=>v.id===id)) d.variedades.push({id, cultura:c, nome:n, ciclo:ci, obs:''}); });
  const F = (id, codigo, nome, tipo, proprietario, municipio, lat, lng, descricao, extra) => Object.assign({id, codigo, nome, descricao, tipo, proprietario, endereco:'Estrada municipal, km '+(3+Math.floor(rnd()*20))+' — zona rural', municipio, uf:'SP', area:0, car:'', lat, lng, contratoAte:''}, extra||{});
  d.propriedades = [
    F('PR1','001','Fazenda Boa Vista','propria','Família Andrade (fictício)','Piracicaba',-22.708,-47.611,'Cana-de-açúcar e o viveiro de mudas da empresa.'),
    F('PR2','002','Fazenda São Paulo','arrendada','Família Moraes (fictício)','Jaú',-22.312,-48.528,'Área arrendada para cana.', {contratoAte:P(900)}),
    F('PR3','003','Fazenda Minas Gerais','propria','Família Andrade (fictício)','Sertãozinho',-21.152,-47.968,'Cana de alta produtividade, solo argiloso.'),
    F('PR4','004','Fazenda São Sebastião','parceria','Família Prado (fictício)','Lençóis Paulista',-22.617,-48.781,'Parceria agrícola: 30% da produção para o parceiro.'),
    F('PR5','005','Fazenda São Lucas','arrendada','Família Costa (fictício)','Pradópolis',-21.371,-48.041,'Cana com reforma em amendoim.', {contratoAte:P(420)}),
    F('PR6','006','Fazenda Santa Helena','propria','Família Andrade (fictício)','Vargem Grande do Sul',-21.851,-46.874,'Batata irrigada por pivô.'),
    F('PR7','007','Fazenda Santa Rita','arrendada','Família Souza (fictício)','Barretos',-20.572,-48.546,'Cana arrendada, colheita mecanizada.', {contratoAte:P(1300)}),
    F('PR8','008','Fazenda Esperança','propria','Família Andrade (fictício)','Araraquara',-21.808,-48.152,'Cana e áreas de reforma.'),
    F('PR9','009','Fazenda Três Irmãos','parceria','Família Lima (fictício)','Bebedouro',-20.931,-48.462,'Cana e amendoim em reforma.'),
    F('PR10','010','Fazenda Recanto do Sol','propria','Família Andrade (fictício)','Ribeirão Preto',-21.191,-47.792,'Área nova em formação de canavial.'),
    F('PR11','900','Sede Administrativa','sede','Empresa (fictício)','Piracicaba',-22.725,-47.649,'Escritório e oficina; sem talhões.', {endereco:'[Endereço da sede]'})
  ];
  const base = {safra:'S2627', outrasVar:[], dataPlantio:'', estagio:'', ciclo:'', ultimoCorte:'', prevColheita:'', situacao:'Em desenvolvimento', descricao:'', viveiro:false, obs:''};
  const T = (id, prop, codigo, cultura, variedade, area, extra) => Object.assign({}, base, {id, prop, codigo, nome:'', cultura, variedade, area}, extra||{});
  // Talhões que já tinham histórico (plantios, análises, laudos) mudam de fazenda e ganham código
  const fixos = {
    T03: T('T03','PR1','01','CAN','V3',45,{estagio:'Cana-planta', ciclo:CICLOS[1], dataPlantio:P(-9), situacao:'Em plantio', prevColheita:P(540), outrasVar:[{variedade:'V8', area:6}], descricao:'Baixada, perto do córrego'}),
    T04: T('T04','PR1','02','CAN','V4',60,{estagio:'Cana-planta', ciclo:CICLOS[0], dataPlantio:'', situacao:'Em preparo', prevColheita:P(380)}),
    T07: T('T07','PR1','90','CAN','V3',8,{estagio:'Cana-planta', ciclo:CICLOS[0], dataPlantio:P(-260), situacao:'Em desenvolvimento', viveiro:true, descricao:'Viveiro de mudas'}),
    T01: T('T01','PR6','01','BAT','V1',18,{dataPlantio:P(-48), situacao:'Em desenvolvimento', prevColheita:P(42)}),
    T02: T('T02','PR6','02','BAT','V2',22,{dataPlantio:P(-20), situacao:'Em plantio', prevColheita:P(90)}),
    T05: T('T05','PR5','01','AMD','V5',30,{dataPlantio:P(-30), situacao:'Em desenvolvimento', prevColheita:P(95), descricao:'Reforma de canavial'}),
    T06: T('T06','PR5','02','AMD','V6',25,{situacao:'Em preparo', descricao:'Reforma de canavial'})
  };
  const varsCana = ['V3','V4','V7','V8','V9','V10','V11'];
  const plano = {PR1:[3,7], PR2:[1,6], PR3:[1,7], PR4:[1,5], PR5:[3,6], PR6:[3,3], PR7:[1,6], PR8:[1,7], PR9:[1,5], PR10:[1,4]};
  const tal = []; let n = 101;
  Object.keys(plano).forEach(fid => {
    const [ini, fim] = plano[fid];
    for(let c = ini; c <= fim; c++){
      const cod = String(c).padStart(2,'0'), id = 'T'+(n++);
      if(fid==='PR6'){ tal.push(T(id, fid, cod, 'BAT', 'V1', 16, {situacao:'Em preparo', descricao:'Pivô 3'})); continue; }
      const reforma = (fid==='PR9' && c===5) || (fid==='PR8' && c===7);
      if(reforma){ tal.push(T(id, fid, cod, 'AMD', 'V5', 20 + Math.round(rnd()*15), {dataPlantio:P(-25 - Math.round(rnd()*10)), situacao:'Em desenvolvimento', descricao:'Reforma de canavial', prevColheita:P(100)})); continue; }
      const nova = fid==='PR10' && c<=2;
      const area = 12 + Math.round(rnd()*58), corte = nova ? 0 : 1 + Math.floor(rnd()*5), varP = pick(varsCana);
      const outras = rnd() < 0.3 ? [{variedade: pick(varsCana.filter(v=>v!==varP)), area: Math.max(2, Math.round(area*0.15))}] : [];
      const ult = nova ? '' : P(-60 - Math.round(rnd()*240)), prev = nova ? P(420) : isoPlus(ult, 360);
      tal.push(T(id, fid, cod, 'CAN', varP, area, {
        estagio: ESTAGIOS[Math.min(corte, 5)], ciclo: nova ? CICLOS[1] : CICLOS[0], outrasVar: outras,
        dataPlantio: nova ? '' : P(-(corte * 365) - 120 - Math.round(rnd()*150)), ultimoCorte: ult, prevColheita: prev,
        situacao: nova ? 'Em preparo' : (diasAte(prev) <= 30 ? 'Pronto para colheita' : 'Em desenvolvimento')
      }));
    }
  });
  d.talhoes = Object.values(fixos).concat(tal);
  d.talhoes.forEach(t => t.nome = d.propriedades.find(f=>f.id===t.prop).nome.replace(/^Fazenda\s+/i,'')+' · T'+t.codigo);
  d.propriedades.forEach(f => { const a = d.talhoes.filter(t=>t.prop===f.id).reduce((s,t)=>s+t.area,0); f.area = a ? Math.round(a * 1.12) : 2; });

  // ---- Estoque para as OS de exemplo ----
  const pr = id => d.produtos.find(p=>p.id===id);
  if(pr('P3')) pr('P3').saldo = Math.max(pr('P3').saldo, 80);
  if(pr('P2')) pr('P2').saldo = Math.max(pr('P2').saldo, 60);
  const canaSoca = tal.filter(t => t.cultura==='CAN' && t.estagio!=='Cana-planta');
  // ---- Análises de pragas (cigarrinha, broca, bicudo) em várias fazendas ----
  d.seq.an = Math.max(d.seq.an||1, 1);
  const pragaDef = id => d.pragas.find(p=>p.id===id);
  const AN = (dias, t, pragaId, amostras, encontrado, status, obs) => {
    const p = pragaDef(pragaId), indice = p.tipo==='pct' ? +(encontrado/amostras*100).toFixed(1) : +(encontrado/amostras).toFixed(2);
    const a = {id:++d.seq.an, data:P(dias), talhoes:[t.id], cultura:'CAN', pragaId, ia:null, foto:null, amostras, encontrado, indice, obs:obs||'', status, osId:null};
    d.analises.push(a); return a;
  };
  const sel = i => canaSoca[i % canaSoca.length];
  const a1 = AN(-3, sel(0), 'cigarrinha', 20, 62, 'Aguardando recomendação', 'Espuma na base das touceiras em várias linhas.');
  AN(-5, sel(4), 'cigarrinha', 20, 18, 'Monitorar', 'Poucos focos.');
  const a3 = AN(-11, sel(8), 'cigarrinha', 25, 70, 'OS aprovada', 'Ataque forte na reboleira do meio.');
  AN(-7, sel(12), 'broca', 200, 4, 'Monitorar', '');
  const a5 = AN(-16, sel(16), 'broca', 200, 11, 'Aplicação concluída', 'Galerias no terço médio.');
  AN(-2, sel(20), 'cigarrinha', 20, 55, 'Aguardando recomendação', '');
  AN(-9, sel(24), 'bicudo', 50, 1, 'Monitorar', '');
  AN(-1, sel(28), 'broca', 200, 7, 'Aguardando recomendação', 'Conferir também a cigarrinha.');
  void a1;
  // ---- OS dessas análises ----
  const OS = (a, produtoId, dose, status, extra) => {
    const t = d.talhoes.find(x=>x.id===a.talhoes[0]), total = +(dose * t.area).toFixed(3);
    const os = Object.assign({id:++d.seq.os, analiseId:a.id, tipo:'TS1', criadaEm:a.data, talhoes:[{id:t.id, area:t.area, qtd:total}], produtoId, dose, total, area:t.area, agronomo:'AG1', status, hist:[{data:a.data, txt:'OS criada pela análise '+code('AN',a.id)+' e enviada para aprovação'}]}, extra||{});
    d.os.push(os); a.osId = os.id; return os;
  };
  const os2 = OS(a3, 'P3', 0.5, 'Aprovada', {receituario:'RA-2026-0188', aprovadaEm:isoPlus(a3.data,1)});
  os2.hist.push({data:isoPlus(a3.data,1), txt:'Aprovada por Eng. Agr. Ana Ribeiro · receituário nº RA-2026-0188'});
  pr('P3').reservado = +((pr('P3').reservado||0) + os2.total).toFixed(3);
  d.movs.push({data:isoPlus(a3.data,1), produtoId:'P3', tipo:'Reserva', qtd:os2.total, ref:code('OS',os2.id)});
  const os3 = OS(a5, 'P2', 1.0, 'Concluída', {receituario:'RA-2026-0171', aprovadaEm:isoPlus(a5.data,1), concluidaEm:isoPlus(a5.data,4), agronomo:'AG2'});
  os3.hist.push({data:isoPlus(a5.data,1), txt:'Aprovada por Eng. Agr. Carlos Mendes · receituário nº RA-2026-0171'}, {data:isoPlus(a5.data,4), txt:'Aplicação concluída · baixa no estoque'});
  pr('P2').saldo = +(pr('P2').saldo - os3.total).toFixed(3);
  d.movs.push({data:isoPlus(a5.data,4), produtoId:'P2', tipo:'Saída (aplicação)', qtd:os3.total, ref:code('OS',os3.id)});

  // ---- Laudos de solo em várias fazendas ----
  if(d.amSolo){
    canaSoca.filter((_,i) => i % 3 === 0).slice(0, 14).forEach((t, i) => {
      const pH = +(4.6 + rnd()*1.2).toFixed(1), Ca = Math.round(10 + rnd()*30), Mg = Math.round(3 + rnd()*10), K = +(0.8 + rnd()*2.8).toFixed(1), HAl = Math.round(22 + rnd()*30);
      d.amSolo.push({id:d.seq.as++, data:P(-40 - Math.round(rnd()*200)), talhao:t.id, prof:'0-20', subamostras:15, lab:pick(['LB1','LB2']), laudo:'L-'+(2700+i), status:'Com resultado', dataRes:P(-30), osIds:[], obs:'',
        res:{pH, MO:Math.round(14 + rnd()*20), P:Math.round(5 + rnd()*40), K, Ca, Mg, HAl, Al:+(pH<5 ? 1 + rnd()*5 : rnd()*0.8).toFixed(1), S:Math.round(4 + rnd()*12), B:+(0.12 + rnd()*0.4).toFixed(2), Cu:+(0.5 + rnd()*1.5).toFixed(1), Fe:Math.round(15 + rnd()*30), Mn:Math.round(2 + rnd()*10), Zn:+(0.4 + rnd()*1.2).toFixed(1), argila:Math.round(18 + rnd()*45)}});
    });
    d.amSolo.push({id:d.seq.as++, data:P(-4), talhao:canaSoca[2].id, prof:'0-20', subamostras:18, lab:'LB1', laudo:'', status:'Coletada', dataRes:'', osIds:[], obs:'', res:{}});
  }
  if(d.amFoliar){
    [[canaSoca[1],{N:17,P:1.6,K:8.5,Ca:3.5,Mg:1.4,S:1.6,B:11,Cu:7,Fe:95,Mn:70,Zn:9}],[canaSoca[6],{N:21,P:2.1,K:12,Ca:4,Mg:1.8,S:2,B:16,Cu:8,Fe:110,Mn:85,Zn:14}]].forEach(([t,res], i) => {
      d.amFoliar.push({id:d.seq.af++, data:P(-15 - i*6), talhao:t.id, cultura:'CAN', estadio:'5 meses após o corte', folha:'Folha +1, terço médio, sem nervura', lab:'LB2', laudo:'F-'+(900+i), status:'Com resultado', dataRes:P(-8 - i*6), res, obs:''});
    });
  }
  d.fazV2 = true;
  return d;
}
{ const _seed = seedDemo; seedDemo = function(){ return seedFaz(_seed()); }; }
if(!S.fazV2){ seedFaz(S); save(); }

// ================= Cadastro de fazendas (11104) =================
page('11104').n = 'Cadastro de fazendas';
page('11105').n = 'Cadastro de talhões';
page('11105').crud = undefined; page('11105').view = 'vTalhoes';
CRUD.propriedades = {title:'Fazenda', label:o=>(o.codigo?o.codigo+' · ':'')+o.nome, cols:['codigo','nome','tipo','proprietario','municipio','area'], fields:[
  {k:'codigo', l:'Código da fazenda', t:'text', req:true, ph:'Ex.: 011', h:'Não pode repetir'},
  {k:'nome', l:'Nome da fazenda', t:'text', req:true, ph:'Ex.: Fazenda Boa Vista'},
  {k:'tipo', l:'Tipo', t:'opt', req:true, opts:TIPOS_FAZ, h:'Se não houver fazenda, cadastre a Sede'},
  {k:'proprietario', l:'Proprietário / dono da terra', t:'text', req:true, h:'Em área arrendada, o dono que arrenda'},
  {k:'contratoAte', l:'Contrato vale até', t:'date', h:'Para arrendamento ou parceria'},
  {k:'descricao', l:'Descrição', t:'textarea', wide:true},
  {k:'endereco', l:'Endereço / acesso', t:'text', wide:true, ph:'Ex.: Estrada municipal, km 8'},
  {k:'municipio', l:'Cidade', t:'text', req:true}, {k:'uf', l:'UF', t:'text', ph:'SP'},
  {k:'area', l:'Área total (ha)', t:'number'}, {k:'car', l:'Nº do CAR', t:'text', h:'Cadastro Ambiental Rural (opcional)'},
  {k:'lat', l:'Latitude', t:'number', h:'Ex.: -22,7080'}, {k:'lng', l:'Longitude', t:'number', h:'Ex.: -47,6110'}
],
  validar:(d, edit) => {
    if(S.propriedades.some(f => f.id!==edit && String(f.codigo).trim().toLowerCase()===String(d.codigo).trim().toLowerCase())) return 'Já existe uma fazenda com o código '+d.codigo+'.';
    for(const k of ['lat','lng']) if(d[k]!=='' && d[k]!=null && isNaN(numIn(d[k]))) return 'Coordenada inválida em '+(k==='lat'?'Latitude':'Longitude')+'.';
    const la = numIn(d.lat), lo = numIn(d.lng);
    if(!isNaN(la) && (la<-90 || la>90)) return 'Latitude precisa estar entre -90 e 90.';
    if(!isNaN(lo) && (lo<-180 || lo>180)) return 'Longitude precisa estar entre -180 e 180.';
    return '';
  },
  after:d => { S.talhoes.filter(t=>t.prop===d.id).forEach(t => t.nome = talNomePadrao(t.prop, t.codigo)); }
};
REFS_EXTRA.propriedades = (REFS_EXTRA.propriedades||[]).concat([['talhoes','prop']]);
REF_NOME.talhoes = 'Talhão';
{ const _show = showVal; showVal = function(f, v){ if(f && f.k==='tipo' && f.opts===TIPOS_FAZ) return esc(tipoFazNome(v)); return _show(f, v); }; }

// ================= Cadastro de talhões (11105) =================
Object.assign(ui, {tl:null, tlF:{faz:'', q:'', cult:''}, fzCard:null});
{ const _go = A.go;
  A.go = function(r, opts={}){
    if(r==='p11105') ui.tl = opts.id ? abrirTal(opts.id) : opts.novo ? novoTal(opts.faz) : null;
    return _go.call(A, r, opts);
  };
}
function novoTal(faz){ const f = faz || ui.tlF.faz || (S.propriedades.find(x=>x.tipo!=='sede')||{}).id || ''; const usados = S.talhoes.filter(t=>t.prop===f).map(t=>+t.codigo||0).filter(c=>c<90); return {edit:'novo', d:Object.assign({prop:f, codigo:String(Math.max(0,...usados)+1).padStart(2,'0'), descricao:'', area:'', safra:(S.safras.find(s=>s.ativa)||{}).id||'', cultura:'CAN', variedade:'', outrasVar:[], dataPlantio:'', estagio:'Cana-planta', ciclo:CICLOS[0], ultimoCorte:'', prevColheita:'', situacao:'Em preparo', viveiro:false, obs:''}), err:'', confirm:false}; }
function abrirTal(id){ const t = tal(id); return {edit:id, d:JSON.parse(JSON.stringify(Object.assign({outrasVar:[], estagio:'', ciclo:'', situacao:'', descricao:''}, t))), err:'', confirm:false}; }
Object.assign(A, {
  tlF(k, v){ ui.tlF[k] = v; render(); },
  tlQ(v){ ui.tlF.q = v; const e = $('tlLista'); if(e) e.innerHTML = listaTalhoes(); },
  tlSet(k, v, re){
    const d = ui.tl.d; d[k] = v; ui.tl.err = '';
    if(k==='cultura'){ d.variedade = ''; d.outrasVar = []; if(v!=='CAN'){ d.estagio = ''; d.ciclo = ''; } else { d.estagio = d.estagio || 'Cana-planta'; d.ciclo = d.ciclo || CICLOS[0]; } }
    if(k==='prop' && ui.tl.edit==='novo'){ const usados = S.talhoes.filter(t=>t.prop===v).map(t=>+t.codigo||0).filter(c=>c<90); d.codigo = String(Math.max(0,...usados)+1).padStart(2,'0'); }
    if(k==='variedade') d.outrasVar = d.outrasVar.filter(o => o.variedade!==v);
    if(re) render();
  },
  tlOV(i, k, v, re){ ui.tl.d.outrasVar[i][k] = v; ui.tl.err = ''; if(re) render(); },
  tlOVAdd(){ ui.tl.d.outrasVar.push({variedade:'', area:''}); render(); },
  tlOVDel(i){ ui.tl.d.outrasVar.splice(i,1); render(); },
  tlSalvar(){
    const st = ui.tl, d = st.d, err = m => { st.err = m; render(); };
    if(!d.prop) return err('Escolha a fazenda.');
    const cod = String(d.codigo||'').trim();
    if(!cod) return err('Digite o código do talhão.');
    if(S.talhoes.some(t => t.id!==st.edit && t.prop===d.prop && String(t.codigo).trim().toLowerCase()===cod.toLowerCase())) return err('Já existe o talhão '+cod+' na '+byId('propriedades',d.prop).nome+'. O código não pode repetir dentro da fazenda.');
    const area = pnum(d.area); if(!(area>0)) return err('Digite a área do talhão em hectares.');
    if(!d.cultura) return err('Escolha a cultura.');
    if(!d.variedade) return err('Escolha a variedade predominante.');
    const ov = [], vistos = new Set([d.variedade]);
    for(const o of d.outrasVar){
      if(!o.variedade && !String(o.area).trim()) continue;
      if(!o.variedade) return err('Escolha a variedade em todas as linhas de "outras variedades".');
      if(vistos.has(o.variedade)) return err('A variedade '+varNome(o.variedade)+' aparece mais de uma vez. Cada variedade entra uma vez só no talhão.');
      const a = pnum(o.area); if(!(a>0)) return err('Digite a área de '+varNome(o.variedade)+'.');
      vistos.add(o.variedade); ov.push({variedade:o.variedade, area:+a.toFixed(2)});
    }
    const somaOutras = ov.reduce((s,o)=>s+o.area,0), predom = +(area - somaOutras).toFixed(2);
    if(predom <= 0) return err('A soma das outras variedades ('+fmt(somaOutras,2)+' ha) não pode ser igual ou maior que a área do talhão.');
    if(ov.some(o => o.area > predom)) return err('A variedade predominante precisa ter a maior área. Hoje '+varNome(ov.find(o=>o.area>predom).variedade)+' está maior que ela ('+fmt(predom,2)+' ha).');
    const body = {prop:d.prop, codigo:cod, descricao:String(d.descricao||'').trim(), area:+area.toFixed(2), safra:d.safra, cultura:d.cultura, variedade:d.variedade, outrasVar:ov, dataPlantio:d.dataPlantio||'', estagio:d.cultura==='CAN'?d.estagio:'', ciclo:d.cultura==='CAN'?d.ciclo:'', ultimoCorte:d.cultura==='CAN'?(d.ultimoCorte||''):'', prevColheita:d.prevColheita||'', situacao:d.situacao||'', viveiro:!!d.viveiro, obs:String(d.obs||'')};
    body.nome = talNomePadrao(d.prop, cod);
    if(st.edit==='novo'){ body.id = newId('T'); S.talhoes.push(body); }
    else Object.assign(tal(st.edit), body);
    save(); ui.tlF.faz = d.prop; ui.tl = null; ui.tlMsg = 'Talhão '+body.nome+' salvo.'; render();
  },
  tlExcluir(){
    const st = ui.tl, usado = isUsed('talhoes', st.edit);
    if(usado){ st.err = 'Não é possível excluir: o talhão já tem lançamentos em '+usado+'.'; return render(); }
    if(!st.confirm){ st.confirm = true; return render(); }
    S.talhoes = S.talhoes.filter(t=>t.id!==st.edit); save(); ui.tl = null; ui.tlMsg = 'Talhão excluído.'; render();
  }
});
function idadeCorte(t){ return t.cultura==='CAN' && t.ultimoCorte ? Math.round(-diasAte(t.ultimoCorte)/30.4)+' meses desde o corte' : t.dataPlantio ? Math.round(-diasAte(t.dataPlantio))+' dias de plantio' : ''; }
function listaTalhoes(){
  const F = ui.tlF, q = semAcentoF(F.q);
  const ts = S.talhoes.filter(t => (!F.faz || t.prop===F.faz) && (!F.cult || t.cultura===F.cult) && (!q || semAcentoF(t.nome+' '+t.codigo+' '+varNome(t.variedade)+' '+(t.descricao||'')).includes(q)));
  const fs = [...new Set(ts.map(t=>t.prop))].sort((a,b) => (byId('propriedades',a)||{}).codigo < (byId('propriedades',b)||{}).codigo ? -1 : 1);
  if(!ts.length) return '<div class="card empty">Nenhum talhão neste filtro.</div>';
  return fs.map(fid => {
    const f = byId('propriedades', fid), tf = ts.filter(t=>t.prop===fid).sort((a,b)=>String(a.codigo).localeCompare(String(b.codigo), 'pt', {numeric:true}));
    return '<div class="card" style="margin-bottom:14px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="font-size:18px">'+esc(f.codigo)+' · '+esc(f.nome)+'</h2><span class="mut" style="font-size:13px">'+tf.length+' talhão(ões) · '+fmt(tf.reduce((s,t)=>s+t.area,0),2)+' ha · '+esc(tipoFazNome(f.tipo))+'</span></div><div class="tbox"><table><thead><tr><th>Código</th><th>Cultura / variedade</th><th class="n">Área</th><th>Estágio / ciclo</th><th>Plantio</th><th>Situação</th></tr></thead><tbody>'+
      tf.map(t => '<tr class="click" tabindex="0" onclick="A.pg(\'11105\',{id:\''+t.id+'\'})" onkeydown="if(event.key===\'Enter\')A.pg(\'11105\',{id:\''+t.id+'\'})"><td><b>T'+esc(t.codigo)+'</b>'+(t.viveiro?' <span class="badge b-blue">Viveiro</span>':'')+(t.descricao?'<br><span class="mut" style="font-size:13px">'+esc(t.descricao)+'</span>':'')+'</td>'+
        '<td>'+esc(cult(t.cultura).nome)+' · <b>'+esc(varNome(t.variedade))+'</b>'+((t.outrasVar||[]).length?'<br><span class="mut" style="font-size:13px">+ '+t.outrasVar.map(o=>esc(varNome(o.variedade))+' ('+fmt(o.area,1)+' ha)').join(', ')+'</span>':'')+'</td>'+
        '<td class="n">'+fmt(t.area,2)+' ha</td><td>'+(t.cultura==='CAN'?esc(t.estagio||'—')+'<br><span class="mut" style="font-size:13px">'+esc((t.ciclo||'').replace(/ \(.*\)/,''))+'</span>':'<span class="mut">—</span>')+'</td>'+
        '<td>'+(t.dataPlantio?dbr(t.dataPlantio):'<span class="mut">—</span>')+'<br><span class="mut" style="font-size:12px">'+esc(idadeCorte(t))+'</span></td><td>'+statusBadge(t.situacao||'—')+'</td></tr>').join('')+'</tbody></table></div></div>';
  }).join('');
}
const semAcentoF = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
Object.assign(badgeMap, {'Em preparo':'b-grey','Em plantio':'b-blue','Em desenvolvimento':'b-ok','Pronto para colheita':'b-warn','Em colheita':'b-warn','Colhido':'b-grey','Em reforma':'b-warn'});
function vTalhoes(P){
  if(ui.tl) return vTalhaoForm(P);
  const F = ui.tlF, msg = ui.tlMsg ? '<div class="note n-ok" style="margin-bottom:14px">'+esc(ui.tlMsg)+'</div>' : ''; ui.tlMsg = '';
  const fazendas = S.propriedades.filter(f=>f.tipo!=='sede');
  let h = pageHead(P, 'Talhões de cada fazenda. O código do talhão não se repete dentro da mesma fazenda.', '<button class="btn pri" onclick="A.pg(\'11105\',{novo:true})">+ Novo talhão</button>')+msg;
  h += '<div class="card" style="margin-bottom:14px"><div class="filters">'+
    '<label class="f">Fazenda<select class="i" onchange="A.tlF(\'faz\',this.value)"><option value="">Todas ('+fazendas.length+')</option>'+fazendas.map(f=>'<option value="'+f.id+'" '+(F.faz===f.id?'selected':'')+'>'+esc(f.codigo+' · '+f.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f">Cultura<select class="i" onchange="A.tlF(\'cult\',this.value)"><option value="">Todas</option>'+S.culturas.map(c=>'<option value="'+c.id+'" '+(F.cult===c.id?'selected':'')+'>'+esc(c.nome)+'</option>').join('')+'</select></label>'+
    '<label class="f" style="grid-column:span 2">Pesquisar<input class="i" placeholder="Código, variedade, descrição…" value="'+esc(F.q)+'" oninput="A.tlQ(this.value)"></label></div>'+
    '<p class="mut" style="font-size:13px;margin:10px 0 0">'+S.talhoes.length+' talhão(ões) em '+fazendas.length+' fazenda(s) · '+fmt(S.talhoes.reduce((s,t)=>s+t.area,0),2)+' ha</p></div>';
  return h + '<div id="tlLista">'+listaTalhoes()+'</div>';
}
function vTalhaoForm(P){
  const st = ui.tl, d = st.d, novo = st.edit==='novo', cana = d.cultura==='CAN';
  const vars = S.variedades.filter(v=>v.cultura===d.cultura);
  const somaOutras = d.outrasVar.reduce((s,o)=>s+(pnum(o.area)||0),0), area = pnum(d.area)||0;
  let h = subCrumb(P, novo ? 'Novo talhão' : 'Editar')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+(novo?'Novo talhão':esc(tal(st.edit).nome))+'</h1></div><button class="btn" onclick="A.pg(\'11105\')">Voltar para a lista</button></div>';
  h += '<div class="card stack form-campo">'+(st.err?'<div class="note n-red" role="alert">'+esc(st.err)+'</div>':'');
  h += '<div class="formgrid">'+
    '<label class="f"><span>Fazenda <span class="req" aria-hidden="true">*</span></span><select class="i" onchange="A.tlSet(\'prop\',this.value,true)" '+(novo?'':'disabled')+'><option value="">Selecione…</option>'+S.propriedades.filter(f=>f.tipo!=='sede').map(f=>'<option value="'+f.id+'" '+(d.prop===f.id?'selected':'')+'>'+esc(f.codigo+' · '+f.nome)+'</option>').join('')+'</select>'+(novo?'':'<span class="h">Para mudar de fazenda, cadastre um talhão novo.</span>')+'</label>'+
    '<label class="f"><span>Código do talhão <span class="req" aria-hidden="true">*</span> <span class="h">Único dentro da fazenda</span></span><input class="i big-in" value="'+esc(d.codigo)+'" oninput="A.tlSet(\'codigo\',this.value)" placeholder="Ex.: 08"></label>'+
    '<label class="f"><span>Área (ha) <span class="req" aria-hidden="true">*</span></span><input class="i big-in" inputmode="decimal" value="'+esc(String(d.area).replace('.',','))+'" oninput="A.tlSet(\'area\',this.value)"></label>'+
    '<label class="f"><span>Descrição <span class="h">Opcional</span></span><input class="i" value="'+esc(d.descricao||'')+'" oninput="A.tlSet(\'descricao\',this.value)" placeholder="Ex.: Baixada, perto do córrego"></label>'+
    '<label class="f"><span>Safra</span><select class="i" onchange="A.tlSet(\'safra\',this.value)">'+S.safras.map(s=>'<option value="'+s.id+'" '+(d.safra===s.id?'selected':'')+'>'+esc(s.codigo)+'</option>').join('')+'</select></label>'+
    '<div class="f"><span>Cultura <span class="req" aria-hidden="true">*</span></span><div class="chips">'+S.culturas.map(c=>'<button type="button" class="chip'+(d.cultura===c.id?' on':'')+'" aria-pressed="'+(d.cultura===c.id)+'" onclick="A.tlSet(\'cultura\',\''+c.id+'\',true)">'+esc(c.nome)+'</button>').join('')+'</div></div></div>';
  // Variedades
  h += '<fieldset class="ponto"><legend>Variedades</legend>'+
    '<label class="f"><span>Variedade predominante <span class="req" aria-hidden="true">*</span> <span class="h">A que ocupa a maior parte da área</span></span><select class="i" onchange="A.tlSet(\'variedade\',this.value,true)"><option value="">Selecione…</option>'+vars.map(v=>'<option value="'+v.id+'" '+(d.variedade===v.id?'selected':'')+'>'+esc(v.nome)+'</option>').join('')+'</select></label>'+
    '<div class="f"><span>Outras variedades no talhão <span class="h">Cada variedade entra uma vez só</span></span>'+
    (d.outrasVar.length ? '<div class="stack" style="gap:8px">'+d.outrasVar.map((o,i) => { const usadas = [d.variedade].concat(d.outrasVar.filter((_,j)=>j!==i).map(x=>x.variedade)); return '<div class="row" style="flex-wrap:nowrap;gap:8px"><label class="sr" for="ov'+i+'">Variedade '+(i+1)+'</label><select id="ov'+i+'" class="i" onchange="A.tlOV('+i+',\'variedade\',this.value,true)"><option value="">Selecione…</option>'+vars.filter(v=>!usadas.includes(v.id) || v.id===o.variedade).map(v=>'<option value="'+v.id+'" '+(o.variedade===v.id?'selected':'')+'>'+esc(v.nome)+'</option>').join('')+'</select><label class="sr" for="ova'+i+'">Área em hectares</label><input id="ova'+i+'" class="i" style="max-width:130px" inputmode="decimal" placeholder="ha" value="'+esc(String(o.area).replace('.',','))+'" oninput="A.tlOV('+i+',\'area\',this.value)"><button type="button" class="btn sm danger" aria-label="Remover variedade" onclick="A.tlOVDel('+i+')">Remover</button></div>'; }).join('')+'</div>' : '<span class="mut" style="font-size:14px">Só a predominante.</span>')+
    '<button type="button" class="btn sm" style="align-self:flex-start;margin-top:8px" '+(!d.variedade||vars.length<=d.outrasVar.length+1?'disabled':'')+' onclick="A.tlOVAdd()">+ Adicionar variedade</button></div>'+
    (d.variedade && area>0 ? '<p class="mut" style="font-size:13px;margin:0">'+esc(varNome(d.variedade))+' fica com <b>'+fmt(Math.max(0, area - somaOutras),2)+' ha</b> (área do talhão menos as outras variedades).</p>' : '')+'</fieldset>';
  // Plantio e corte
  h += '<fieldset class="ponto"><legend>'+(cana?'Plantio e corte':'Plantio')+'</legend><div class="formgrid">'+
    '<label class="f"><span>Data de plantio</span><input type="date" class="i" value="'+esc(d.dataPlantio||'')+'" onchange="A.tlSet(\'dataPlantio\',this.value)"></label>'+
    '<label class="f"><span>Previsão de colheita</span><input type="date" class="i" value="'+esc(d.prevColheita||'')+'" onchange="A.tlSet(\'prevColheita\',this.value)"></label>'+
    (cana ? '<div class="f wide"><span>Estágio de corte</span><div class="chips">'+ESTAGIOS.map(e=>'<button type="button" class="chip'+(d.estagio===e?' on':'')+'" aria-pressed="'+(d.estagio===e)+'" onclick="A.tlSet(\'estagio\',\''+e+'\',true)">'+e+'</button>').join('')+'</div></div>'+
      '<div class="f wide"><span>Ciclo</span><div class="chips">'+CICLOS.map(c=>'<button type="button" class="chip'+(d.ciclo===c?' on':'')+'" aria-pressed="'+(d.ciclo===c)+'" onclick="A.tlSet(\'ciclo\',\''+c+'\',true)">'+c+'</button>').join('')+'</div></div>'+
      (d.estagio && d.estagio!=='Cana-planta' ? '<label class="f"><span>Data do último corte</span><input type="date" class="i" value="'+esc(d.ultimoCorte||'')+'" onchange="A.tlSet(\'ultimoCorte\',this.value)"></label>' : '') : '')+
    '<label class="f"><span>Situação</span><select class="i" onchange="A.tlSet(\'situacao\',this.value)">'+SITUACOES.map(s=>'<option '+(d.situacao===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div></fieldset>';
  h += '<div class="formgrid"><label class="f" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" '+(d.viveiro?'checked':'')+' onchange="A.tlSet(\'viveiro\',this.checked)" style="width:22px;height:22px;accent-color:var(--g)"><span>Viveiro de mudas <span class="h">Não entra no plantio da safra; vira origem no transporte</span></span></label>'+
    '<label class="f wide"><span>Observações</span><textarea class="i" rows="2" oninput="A.tlSet(\'obs\',this.value)">'+esc(d.obs||'')+'</textarea></label></div>';
  h += '<div class="row" style="justify-content:space-between"><div>'+(novo?'':'<button class="btn danger" onclick="A.tlExcluir()">'+(st.confirm?'Confirmar exclusão':'Excluir')+'</button>')+'</div><div class="row"><button class="btn" onclick="A.pg(\'11105\')">Cancelar</button><button class="btn pri" onclick="A.tlSalvar()">Salvar talhão</button></div></div></div>';
  return h;
}

// ================= Escolha de talhão por fazenda (todas as telas de campo) =================
// Com muitas fazendas, os cartões de talhão aparecem filtrados por fazenda.
function fzChips(lista){
  const fs = [...new Set(lista.map(t=>t.prop))].sort((a,b)=>((byId('propriedades',a)||{}).codigo||'') < ((byId('propriedades',b)||{}).codigo||'') ? -1 : 1);
  if(fs.length < 2) return '';
  if(ui.fzCard===null || (ui.fzCard && !fs.includes(ui.fzCard))) ui.fzCard = fs[0];
  return '<div class="fz-chips" role="group" aria-label="Fazenda"><span class="glt">Fazenda</span><div class="chips">'+fs.map(f=>'<button type="button" class="chip'+(ui.fzCard===f?' on':'')+'" aria-pressed="'+(ui.fzCard===f)+'" onclick="ui.fzCard=\''+f+'\';render()">'+esc(fzCurto(f))+'</button>').join('')+'<button type="button" class="chip'+(ui.fzCard===''?' on':'')+'" aria-pressed="'+(ui.fzCard==='')+'" onclick="ui.fzCard=\'\';render()">Todas</button></div></div>';
}
function fzFiltrar(lista, sel){
  if(!ui.fzCard) return lista;
  const marc = Array.isArray(sel) ? sel : sel ? [sel] : [];
  const r = lista.filter(t => t.prop===ui.fzCard || marc.includes(t.id));
  return r.length ? r : lista;
}
{ const _cards = talhaoCards;
  talhaoCards = function(sel, fn, opts={}){ const lista = opts.lista || talhoesSafra(); return fzChips(lista) + _cards(sel, fn, Object.assign({}, opts, {lista: fzFiltrar(lista, sel)})); };
}

Object.assign(window, {vTalhoes});
ui.route = parseRoute(location.hash);
render();
