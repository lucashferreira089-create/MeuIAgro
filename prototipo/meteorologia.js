// =====================================================================
// MeuIAGRO — METEOROLOGIA (módulo 11, Gestão de Lavoura)
//   11106 Cadastro de pontos meteorológicos (sempre ligados a uma fazenda)
//   11203 Lançamento meteorológico
//   11301 Relatório de precipitação · 11305 Relatório meteorológico (estações)
//
// Os dados ficam no banco do artifact (db), para que o Claude consiga ler e
// montar relatórios quando o usuário pedir. Sem o banco (arquivo aberto
// fora do app), ficam só neste aparelho.
//   pluviometros/<PVxx>          {codigo,nome,prop,talhoes[],tipo:'pluviometro'|'estacao',
//                                 vars[],modelo,lat,lng,alt,ativo,obs}
//   precipitacoes/<data>_<PVxx>  {data,posto,mm,hora,obs,met:{...},lancadoEm,perfil}
// Documentos antigos com tipo 'manual' são lidos como pluviômetro e
// 'automatico' como estação.
// =====================================================================

// ================= Variáveis de uma estação =================
const METVARS = [
  {k:'tmax', n:'Temperatura máxima', u:'°C', min:-10, max:50, g:'Temperatura'},
  {k:'tmin', n:'Temperatura mínima', u:'°C', min:-15, max:45, g:'Temperatura'},
  {k:'tmed', n:'Temperatura média', u:'°C', min:-10, max:45, g:'Temperatura'},
  {k:'urmax', n:'Umidade máxima', u:'%', min:0, max:100, g:'Umidade do ar'},
  {k:'urmin', n:'Umidade mínima', u:'%', min:0, max:100, g:'Umidade do ar'},
  {k:'urmed', n:'Umidade média', u:'%', min:0, max:100, g:'Umidade do ar'},
  {k:'vento', n:'Vento médio', u:'km/h', min:0, max:150, g:'Vento'},
  {k:'rajada', n:'Rajada máxima', u:'km/h', min:0, max:250, g:'Vento'},
  {k:'dir', n:'Direção do vento', u:'', g:'Vento', opts:['N','NE','L','SE','S','SO','O','NO']},
  {k:'rad', n:'Radiação solar', u:'MJ/m²', min:0, max:40, g:'Sol e evaporação'},
  {k:'insol', n:'Insolação', u:'horas', min:0, max:15, g:'Sol e evaporação'},
  {k:'et0', n:'Evapotranspiração (ET0)', u:'mm', min:0, max:15, g:'Sol e evaporação'},
  {k:'pressao', n:'Pressão atmosférica', u:'hPa', min:800, max:1100, g:'Outros'},
  {k:'orvalho', n:'Ponto de orvalho', u:'°C', min:-20, max:40, g:'Outros'},
  {k:'molh', n:'Molhamento foliar', u:'horas', min:0, max:24, g:'Outros'},
  {k:'tsolo', n:'Temperatura do solo', u:'°C', min:-5, max:60, g:'Outros'}
];
const VARS_PADRAO = METVARS.filter(v => v.k!=='tsolo' && v.k!=='insol').map(v => v.k);
const mv = k => METVARS.find(v => v.k===k);

// ================= Banco =================
let DB = null;
const RAIN = {postos:[], chuvas:[], p:false, c:false, ready:false, err:'', local:false};
const RAIN_PAGES = ['11106','11203','11301','11305'];
const normPonto = p => { const est = p.tipo==='estacao' || p.tipo==='automatico'; return Object.assign({}, p, {tipo: est ? 'estacao' : 'pluviometro', vars: est ? (Array.isArray(p.vars) && p.vars.length ? p.vars : VARS_PADRAO.slice()) : []}); };
function rainRender(){ const a = document.activeElement; if(RAIN_PAGES.includes(curPg()) && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName||''))) render(); }
async function initDB(){
  try{ if(window.claude && claude.use) DB = await claude.use('db'); }catch(e){ DB = null; }
  if(!DB){
    RAIN.local = true; S.postos = S.postos||[]; S.chuvas = S.chuvas||[];
    if(!S.postos.length && !S.metDemo){ demoMet().forEach(([col, id, body]) => (col==='pluviometros' ? S.postos : S.chuvas).push(Object.assign({id}, body))); S.metDemo = true; save(); }
    RAIN.postos = S.postos.map(normPonto); RAIN.chuvas = S.chuvas; RAIN.ready = true; rainRender(); return;
  }
  const timer = setTimeout(() => { if(!RAIN.ready){ RAIN.err = 'Os dados meteorológicos ainda não carregaram. Verifique a conexão.'; rainRender(); } }, 10000);
  const done = () => { if(RAIN.p && RAIN.c){ RAIN.ready = true; RAIN.err=''; clearTimeout(timer); } rainRender(); };
  const fail = e => { clearTimeout(timer); RAIN.err = 'Não foi possível ler os dados meteorológicos ('+(e&&e.code||'erro')+').'; RAIN.ready = true; rainRender(); };
  DB.collection('pluviometros').onSnapshot(s => { RAIN.postos = s.docs.map(d => normPonto(Object.assign({id:d.id}, d.data()))); RAIN.p = true; done(); }, fail);
  DB.collection('precipitacoes').onSnapshot(s => { RAIN.chuvas = s.docs.map(d => Object.assign({id:d.id}, d.data())); RAIN.c = true; done(); }, fail);
}
async function rainSet(col, id, body){
  if(DB){ await DB.doc(col+'/'+id).set(body); return; }
  const arr = col==='pluviometros' ? S.postos : S.chuvas, i = arr.findIndex(x=>x.id===id), o = Object.assign({id}, body);
  if(i>=0) arr[i] = o; else arr.push(o);
  save(); RAIN.postos = S.postos.map(normPonto); RAIN.chuvas = S.chuvas;
}
async function rainDel(col, id){
  if(DB){ await DB.doc(col+'/'+id).delete(); return; }
  const k = col==='pluviometros' ? 'postos' : 'chuvas'; S[k] = S[k].filter(x=>x.id!==id);
  save(); RAIN.postos = S.postos.map(normPonto); RAIN.chuvas = S.chuvas;
}
const posto = id => RAIN.postos.find(p=>p.id===id);
const ontem = () => isoPlus(today(), -1);
const addDias = (iso, n) => isoPlus(iso, n);
const mmFmt = v => fmt(v,1)+' mm';
const fazNome = id => (byId('propriedades', id) || {nome:'(fazenda não encontrada)'}).nome;
const tipoBadge = p => p.tipo==='estacao' ? '<span class="badge b-blue">Estação meteorológica</span>' : '<span class="badge b-grey">Pluviômetro</span>';
function rainStatus(){
  if(!RAIN.ready) return '<div class="note n-info" style="margin-bottom:14px"><span class="spin d"></span>Carregando dados meteorológicos…</div>';
  if(RAIN.err) return '<div class="note n-red" style="margin-bottom:14px">'+esc(RAIN.err)+'</div>';
  if(RAIN.local) return '<div class="note n-warn" style="margin-bottom:14px;font-size:14px">Nesta visualização os dados meteorológicos ficam só neste aparelho e o Claude não consegue lê-los. Abra pelo app do Claude, conectado à sua conta.</div>';
  return '';
}

// ================= Dados de exemplo =================
// Estação com 30 dias de leituras (e chuva nos pluviômetros), gerados de forma
// repetível. Fora do app entra sozinho; no app, só quando o usuário pede.
function demoMet(soEstacao){
  const out = [], prop = (S.propriedades[0]||{}).id || 'PR1';
  const existe = id => RAIN.postos.some(p=>p.id===id);
  const proxId = () => { const n = RAIN.postos.concat((S.postos||[])).map(p=>+String(p.id).replace(/\D/g,'')||0); return 'PV'+String(Math.max(0,...n, out.filter(o=>o[0]==='pluviometros').length)+1).padStart(2,'0'); };
  if(!soEstacao){
    [['PV01','Pluviômetro da Santa Helena',['T01','T02'],'PR6'],['PV02','Pluviômetro da Boa Vista',['T03','T04'],'PR1'],['PV03','Pluviômetro da São Lucas',['T05','T06'],'PR5']].forEach(([id,nome,ts,pf]) => { if(!existe(id)) out.push(['pluviometros', id, {codigo:id, nome, prop:byId('propriedades',pf)?pf:prop, talhoes:ts, tipo:'pluviometro', vars:[], modelo:'', lat:null, lng:null, alt:null, ativo:true, obs:'Ponto de exemplo'}]); });
  }
  const est = soEstacao ? proxId() : 'PV04';
  out.push(['pluviometros', est, {codigo:est, nome:'Estação meteorológica da Boa Vista', prop, talhoes:S.talhoes.filter(t=>t.prop===prop && !t.viveiro).map(t=>t.id), tipo:'estacao', vars:VARS_PADRAO.slice(), modelo:'[Marca / modelo]', lat:null, lng:null, alt:null, ativo:true, obs:'Estação de exemplo'}]);
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for(let d = 30; d >= 1; d--){
    const data = isoPlus(today(), -d), chove = rnd() < 0.35, mm = chove ? +(rnd()*38+1).toFixed(1) : 0;
    const tmax = +(29 + rnd()*7 - (chove?4:0)).toFixed(1), tmin = +(16 + rnd()*5).toFixed(1), urmin = Math.round(38 + rnd()*20 + (chove?20:0));
    const met = {tmax, tmin, tmed:+((tmax+tmin)/2).toFixed(1), urmax:Math.min(100, urmin + 35 + Math.round(rnd()*10)), urmin, urmed:Math.round(urmin + 22), vento:+(5 + rnd()*12).toFixed(1), rajada:+(20 + rnd()*35).toFixed(1), dir:['NE','L','SE','N','NO'][Math.floor(rnd()*5)], rad:+(chove ? 10 + rnd()*6 : 18 + rnd()*8).toFixed(1), et0:+(chove ? 2.5 + rnd() : 4.2 + rnd()*1.8).toFixed(1), pressao:+(1008 + rnd()*8).toFixed(1), orvalho:+(tmin - 1 + rnd()*3).toFixed(1), molh:+(chove ? 9 + rnd()*8 : rnd()*6).toFixed(1)};
    out.push(['precipitacoes', data+'_'+est, {data, posto:est, mm, hora:'00:00', obs:'', met, lancadoEm:new Date().toISOString(), perfil:'exemplo'}]);
    if(!soEstacao) ['PV01','PV02','PV03'].forEach((p,i) => out.push(['precipitacoes', data+'_'+p, {data, posto:p, mm: chove ? Math.max(0, +(mm * (0.7 + i*0.2 + rnd()*0.3)).toFixed(1)) : 0, hora:'07:00', obs:'', lancadoEm:new Date().toISOString(), perfil:'exemplo'}]));
  }
  return out;
}

// ================= Páginas =================
page('11106').n = 'Cadastro de pontos meteorológicos';
page('11203').n = 'Lançamento meteorológico';
page('11301').n = 'Relatório de precipitação';
PAGES.push({pg:'11305', n:'Relatório meteorológico (estações)', view:'rMet'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);

// ================= Estado e navegação =================
Object.assign(ui, {po:null, poMsg:'', ch:null, chFaz:'', rc:null, rm:null, demoMet:false});
{ const _go = A.go;
  A.go = function(r, opts={}){
    const pg = r[0]==='p' ? r.slice(1) : null;
    if(pg==='11106') ui.po = opts.novo ? novoPonto() : null;
    if(pg==='11203') ui.ch = RAIN.ready ? chLoad(today()) : null;
    return _go.call(A, r, opts);
  };
}
function novoPonto(){ return {edit:'novo', d:{nome:'', prop:(S.propriedades[0]||{}).id||'', talhoes:[], tipo:'pluviometro', vars:VARS_PADRAO.slice(), modelo:'', lat:'', lng:'', alt:'', ativo:true, obs:''}, err:'', confirm:false}; }
function chLoad(data){
  const rows = {};
  RAIN.postos.filter(p=>p.ativo!==false).forEach(p => {
    const c = RAIN.chuvas.find(x=>x.id===data+'_'+p.id), met = {};
    (p.vars||[]).forEach(k => { const v = c && c.met ? c.met[k] : null; met[k] = v==null ? '' : (mv(k) && mv(k).opts ? v : String(v).replace('.',',')); });
    rows[p.id] = {mm: c && c.mm!=null ? String(c.mm).replace('.',',') : '', hora: c ? c.hora : (p.tipo==='estacao'?'00:00':'07:00'), obs: c ? (c.obs||'') : '', met, salvo: !!c};
  });
  return {data, rows, msg:'', err:'', saving:false, aberto:{}};
}

// ================= Ações =================
Object.assign(A, {
  // ---- 11106 Pontos ----
  poNovo(){ ui.po = novoPonto(); render(); },
  poEdit(id){ const p = posto(id); ui.po = {edit:id, d:JSON.parse(JSON.stringify(p)), err:'', confirm:false}; ['lat','lng','alt'].forEach(k => { if(ui.po.d[k]==null) ui.po.d[k] = ''; }); render(); },
  poBack(){ ui.po = null; render(); },
  poSet(k, v, re){ const d = ui.po.d; d[k] = v; ui.po.err=''; if(k==='prop') d.talhoes = []; if(re) render(); },
  poTog(id){ const a = ui.po.d.talhoes = ui.po.d.talhoes||[], i = a.indexOf(id); if(i>=0) a.splice(i,1); else a.push(id); render(); },
  poVar(k){ const a = ui.po.d.vars = ui.po.d.vars||[], i = a.indexOf(k); if(i>=0) a.splice(i,1); else a.push(k); render(); },
  poVarsTodas(on){ ui.po.d.vars = on ? METVARS.map(v=>v.k) : []; render(); },
  poSede(){
    let s = S.propriedades.find(p => /sede/i.test(p.nome));
    if(!s){ const n = S.propriedades.map(p=>+p.codigo||0); s = {id:newId('PR'), codigo:String(Math.max(899,...n)+1), nome:'Sede', tipo:'sede', proprietario:'', descricao:'', endereco:'', municipio:'', uf:'', area:0, car:'', lat:'', lng:'', contratoAte:''}; S.propriedades.push(s); save(); }
    ui.po.d.prop = s.id; ui.po.d.talhoes = []; ui.po.err = ''; render();
  },
  async poSave(){
    const st = ui.po, d = st.d;
    if(!String(d.nome||'').trim()){ st.err = 'Dê um nome ao ponto (ex.: Pluviômetro da sede).'; return render(); }
    if(!d.prop || !byId('propriedades', d.prop)){ st.err = 'Todo ponto precisa estar ligado a uma fazenda. Se ele fica fora das fazendas, use a Sede.'; return render(); }
    if(d.tipo==='estacao' && !(d.vars||[]).length){ st.err = 'Marque pelo menos uma informação que a estação mede.'; return render(); }
    for(const [k,l] of [['lat','Latitude'],['lng','Longitude'],['alt','Altitude']]) if(d[k]!=='' && d[k]!=null && isNaN(pnum(d[k]))){ st.err = 'Número inválido em '+l+'.'; return render(); }
    let id = st.edit;
    if(id==='novo'){ const n = RAIN.postos.map(p=>+String(p.id).replace(/\D/g,'')||0); id = 'PV'+String(Math.max(0,...n)+1).padStart(2,'0'); }
    const num = v => v===''||v==null ? null : pnum(v);
    const body = {codigo:id, nome:String(d.nome).trim(), prop:d.prop, talhoes:d.talhoes||[], tipo:d.tipo, vars: d.tipo==='estacao' ? METVARS.map(v=>v.k).filter(k=>(d.vars||[]).includes(k)) : [], modelo:String(d.modelo||'').trim(), lat:num(d.lat), lng:num(d.lng), alt:num(d.alt), ativo:!!d.ativo, obs:String(d.obs||'')};
    try{ st.saving = true; render(); await rainSet('pluviometros', id, body); ui.po = null; ui.poMsg = (body.tipo==='estacao'?'Estação ':'Pluviômetro ')+id+' salvo.'; }
    catch(e){ st.saving = false; st.err = e && e.code==='invalid_argument' ? 'Você não tem permissão para gravar aqui.' : 'Não foi possível salvar agora. Tente de novo.'; }
    render();
  },
  async poDel(){
    const st = ui.po, id = st.edit;
    if(RAIN.chuvas.some(c=>c.posto===id)){ st.err = 'Este ponto já tem lançamentos. Para tirar da tela de lançamento, desmarque "Ponto ativo".'; return render(); }
    if(!st.confirm){ st.confirm = true; return render(); }
    try{ await rainDel('pluviometros', id); ui.po = null; ui.poMsg = 'Ponto excluído.'; }catch(e){ st.err = 'Não foi possível excluir agora.'; }
    render();
  },
  // ---- 11203 Lançamento ----
  chData(v){ ui.ch = chLoad(v || today()); render(); },
  chFaz(v){ ui.chFaz = v; render(); },
  chSet(pid, k, v){ ui.ch.rows[pid][k] = v; ui.ch.msg=''; },
  chMet(pid, k, v){ ui.ch.rows[pid].met[k] = v; ui.ch.msg=''; },
  chZero(pid){ ui.ch.rows[pid].mm = '0'; render(); },
  chAbrir(pid){ ui.ch.aberto[pid] = !ui.ch.aberto[pid]; render(); },
  async chSave(){
    const st = ui.ch; st.err=''; st.msg='';
    const ops = [];
    for(const p of RAIN.postos.filter(x=>x.ativo!==false)){
      const r = st.rows[p.id]; if(!r) continue;
      const id = st.data+'_'+p.id, atual = RAIN.chuvas.find(c=>c.id===id), mmS = String(r.mm||'').trim();
      const metVals = {}; let temMet = false;
      for(const k of (p.vars||[])){
        const def = mv(k), raw = String(r.met[k]==null?'':r.met[k]).trim(); if(raw==='') continue;
        if(def.opts){ metVals[k] = raw; temMet = true; continue; }
        const v = pnum(raw);
        if(isNaN(v)){ st.err = p.nome+': número inválido em '+def.n+'.'; return render(); }
        if(v < def.min || v > def.max){ st.err = p.nome+': '+def.n+' de '+fmt(v,1)+' '+def.u+' está fora do esperado ('+def.min+' a '+def.max+'). Confira a leitura.'; return render(); }
        metVals[k] = +v.toFixed(1); temMet = true;
      }
      if(metVals.tmax!=null && metVals.tmin!=null && metVals.tmin > metVals.tmax){ st.err = p.nome+': a temperatura mínima está maior que a máxima.'; return render(); }
      if(metVals.urmax!=null && metVals.urmin!=null && metVals.urmin > metVals.urmax){ st.err = p.nome+': a umidade mínima está maior que a máxima.'; return render(); }
      if(mmS===''){
        if(temMet){ st.err = p.nome+': informe a chuva (digite 0 se não choveu).'; return render(); }
        if(atual) ops.push(['del', id]);
        continue;
      }
      const mm = pnum(mmS);
      if(isNaN(mm) || mm<0){ st.err = 'Chuva inválida em '+p.nome+'. Use números (ex.: 12,5) ou 0 se não choveu.'; return render(); }
      if(mm>300){ st.err = p.nome+': '+fmt(mm,1)+' mm em um dia parece alto demais. Confira a leitura.'; return render(); }
      const body = {data:st.data, posto:p.id, mm:+mm.toFixed(1), hora:r.hora||'07:00', obs:String(r.obs||''), lancadoEm:new Date().toISOString(), perfil:ui.perfil};
      if(p.tipo==='estacao') body.met = metVals;
      const igual = atual && atual.mm===body.mm && (atual.hora||'')===body.hora && (atual.obs||'')===body.obs && JSON.stringify(atual.met||{})===JSON.stringify(body.met||{});
      if(!igual) ops.push(['set', id, body]);
    }
    if(!ops.length){ st.msg = 'Nada mudou para salvar.'; return render(); }
    st.saving = true; render();
    try{
      for(const o of ops){ if(o[0]==='set') await rainSet('precipitacoes', o[1], o[2]); else await rainDel('precipitacoes', o[1]); }
      const d = st.data; ui.ch = chLoad(d); ui.ch.msg = ops.length+' lançamento(s) salvo(s) para '+dbr(d)+'.';
    }catch(e){ st.err = e && e.code==='invalid_argument' ? 'Você não tem permissão para gravar aqui.' : 'Não foi possível salvar tudo. Confira e tente de novo.'; st.saving = false; }
    render();
  },
  async criarDemoMet(){
    if(ui.demoMet) return; ui.demoMet = true; render();
    try{ for(const [col, id, body] of demoMet(true)) await rainSet(col, id, body); ui.poMsg = 'Estação de exemplo criada com 30 dias de leituras.'; }
    catch(e){ RAIN.err = 'Não foi possível criar a estação de exemplo agora.'; }
    ui.demoMet = false; render();
  },
  // ---- Relatórios ----
  rcSet(k, v){ ui.rc[k] = v; render(); },
  rcPer(t){ const r = ui.rc; periodoRap(r, t); render(); },
  rmSet(k, v){ ui.rm[k] = v; render(); },
  rmPer(t){ periodoRap(ui.rm, t); render(); }
});
function periodoRap(r, t){ const h = today(); if(t==='ontem'){ r.de = ontem(); r.ate = ontem(); } if(t==='7'){ r.de = addDias(h,-6); r.ate = h; } if(t==='30'){ r.de = addDias(h,-29); r.ate = h; } if(t==='mes'){ r.de = h.slice(0,8)+'01'; r.ate = h; } if(t==='safra'){ const s = S.safras.find(x=>x.ativa); if(s){ r.de = s.inicio; r.ate = h; } } }
const botoesPeriodo = fn => '<div class="row" style="gap:6px;align-self:end">'+[['ontem','Ontem'],['7','7 dias'],['30','30 dias'],['mes','Mês'],['safra','Safra']].map(([k,l])=>'<button class="btn sm" onclick="'+fn+'(\''+k+'\')">'+l+'</button>').join('')+'</div>';
const selFazenda = (val, fn) => '<label class="f">Fazenda<select class="i" onchange="'+fn+'(\'faz\',this.value)"><option value="">Todas</option>'+S.propriedades.map(p=>'<option value="'+esc(p.id)+'" '+(val===p.id?'selected':'')+'>'+esc(p.nome)+'</option>').join('')+'</select></label>';

// ================= 11106 · Cadastro de pontos =================
function vPostos(P){
  if(ui.po) return vPontoForm(P);
  const msg = ui.poMsg ? '<div class="note n-ok" style="margin-bottom:14px">'+esc(ui.poMsg)+'</div>' : ''; ui.poMsg = '';
  let h = pageHead(P, 'Onde a fazenda mede chuva e clima. Cada ponto pertence a uma fazenda e pode ser um pluviômetro (só chuva) ou uma estação meteorológica.', '<button class="btn pri" onclick="A.poNovo()" '+(RAIN.ready?'':'disabled')+'>+ Novo ponto</button>')+rainStatus()+msg;
  if(!RAIN.ready) return h;
  if(!RAIN.postos.length) return h + '<div class="card empty">Nenhum ponto cadastrado ainda.</div>';
  const fazendas = [...new Set(RAIN.postos.map(p=>p.prop))];
  fazendas.forEach(fid => {
    const ps = RAIN.postos.filter(p=>p.prop===fid).sort((a,b)=>a.id<b.id?-1:1);
    h += '<div class="grp-h" style="margin-top:6px"><span>'+esc(fazNome(fid))+'</span><span>'+ps.length+' ponto(s)</span></div><div class="lista" style="margin-bottom:16px">'+ps.map(p =>
      '<button class="linha" onclick="A.poEdit(\''+esc(p.id)+'\')"><span class="l1"><span class="code">'+esc(p.id)+'</span>'+tipoBadge(p)+(p.ativo===false?'<span class="badge b-grey">Inativo</span>':'')+'</span>'+
      '<span class="l2"><b>'+esc(p.nome)+'</b><b>'+(p.tipo==='estacao'?(p.vars||[]).length+1+' informações':'chuva')+'</b></span>'+
      '<span class="l3"><span>'+esc((p.talhoes||[]).map(t=>tal(t)?tal(t).nome:t).join(', ')||'sem talhões ligados')+'</span><span>'+esc(p.modelo||'')+'</span></span></button>').join('')+'</div>';
  });
  if(!RAIN.postos.some(p=>p.tipo==='estacao')) h += '<div class="card row" style="justify-content:space-between"><span class="mut">Quer ver como fica uma estação meteorológica?</span><button class="btn" '+(ui.demoMet?'disabled':'')+' onclick="A.criarDemoMet()">'+(ui.demoMet?'<span class="spin d"></span>Criando…':'Criar estação de exemplo com 30 dias de leituras')+'</button></div>';
  return h;
}
function vPontoForm(P){
  const st = ui.po, d = st.d, novo = st.edit==='novo', est = d.tipo==='estacao', temSede = S.propriedades.some(p=>/sede/i.test(p.nome));
  let h = subCrumb(P, novo ? 'Novo ponto' : 'Editar')+'<div class="head"><div><span class="pgcode">Pág. '+P.pg+'</span><h1>'+(novo?'Novo ponto meteorológico':esc(st.edit)+' · '+esc(d.nome))+'</h1></div><button class="btn" onclick="A.poBack()">Voltar para a lista</button></div>';
  h += '<div class="card stack form-campo">'+(st.err?'<div class="note n-red" role="alert">'+esc(st.err)+'</div>':'');
  h += '<fieldset class="fs"><legend>Tipo de ponto</legend><div class="seg2">'+
    '<button type="button" class="opcao'+(!est?' on':'')+'" aria-pressed="'+!est+'" onclick="A.poSet(\'tipo\',\'pluviometro\',true)"><b>Pluviômetro</b><small>Mede só a chuva</small></button>'+
    '<button type="button" class="opcao'+(est?' on':'')+'" aria-pressed="'+est+'" onclick="A.poSet(\'tipo\',\'estacao\',true)"><b>Estação meteorológica</b><small>Chuva, temperatura, umidade, vento…</small></button></div></fieldset>';
  h += '<div class="formgrid">'+
    '<label class="f"><span>Nome do ponto <span class="req" aria-hidden="true">*</span></span><input class="i" value="'+esc(d.nome)+'" placeholder="'+(est?'Ex.: Estação da sede':'Ex.: Pluviômetro do talhão 05')+'" oninput="A.poSet(\'nome\',this.value)"></label>'+
    '<label class="f"><span>Fazenda <span class="req" aria-hidden="true">*</span></span><select class="i" onchange="A.poSet(\'prop\',this.value,true)"><option value="">Selecione…</option>'+S.propriedades.map(p=>'<option value="'+esc(p.id)+'" '+(d.prop===p.id?'selected':'')+'>'+esc(p.nome)+'</option>').join('')+'</select>'+
      '<span class="h">'+(temSede?'Ponto fora das fazendas? Escolha a Sede.':'Ponto fora das fazendas? <button type="button" class="linkbtn" onclick="A.poSede()">Cadastrar a Sede como fazenda</button>')+'</span></label>'+
    (est?'<label class="f wide"><span>Marca / modelo da estação <span class="h">Opcional</span></span><input class="i" value="'+esc(d.modelo||'')+'" oninput="A.poSet(\'modelo\',this.value)" placeholder="Ex.: marca e modelo do equipamento"></label>':'')+'</div>';
  if(est){
    const sel = d.vars||[], grupos = [...new Set(METVARS.map(v=>v.g))];
    h += '<div class="f"><span>O que esta estação mede? <span class="h">A chuva sempre entra. Marque o resto: só o marcado aparece no lançamento.</span></span>'+
      '<div class="row" style="gap:8px;margin:4px 0 8px"><button type="button" class="btn sm" onclick="A.poVarsTodas(true)">Marcar tudo</button><button type="button" class="btn sm" onclick="A.poVarsTodas(false)">Desmarcar tudo</button></div>'+
      grupos.map(g => '<div class="var-g"><span class="glt">'+esc(g)+'</span><div class="chips">'+METVARS.filter(v=>v.g===g).map(v=>'<button type="button" class="chip'+(sel.includes(v.k)?' on':'')+'" aria-pressed="'+sel.includes(v.k)+'" onclick="A.poVar(\''+v.k+'\')">'+esc(v.n)+(v.u?'<small>'+esc(v.u)+'</small>':'')+'</button>').join('')+'</div></div>').join('')+'</div>';
  }
  const tals = S.talhoes.filter(t => t.prop===d.prop);
  h += '<div class="f"><span>Talhões cobertos <span class="h">A leitura deste ponto vale para estes talhões</span></span><div class="chips" role="group" aria-label="Talhões cobertos">'+(tals.length ? tals.map(t=>'<button type="button" class="chip'+((d.talhoes||[]).includes(t.id)?' on':'')+'" aria-pressed="'+(d.talhoes||[]).includes(t.id)+'" onclick="A.poTog(\''+t.id+'\')">'+esc(t.nome)+'<small>'+esc(cult(t.cultura).nome)+'</small></button>').join('') : '<span class="mut" style="font-size:14px">Esta fazenda não tem talhões cadastrados.</span>')+'</div></div>';
  h += '<div class="formgrid">'+
    '<label class="f"><span>Latitude <span class="h">Opcional, ex.: -22,7341</span></span><input class="i" inputmode="decimal" value="'+esc(String(d.lat==null?'':d.lat).replace('.',','))+'" oninput="A.poSet(\'lat\',this.value)"></label>'+
    '<label class="f"><span>Longitude <span class="h">Opcional, ex.: -47,6481</span></span><input class="i" inputmode="decimal" value="'+esc(String(d.lng==null?'':d.lng).replace('.',','))+'" oninput="A.poSet(\'lng\',this.value)"></label>'+
    '<label class="f"><span>Altitude (m) <span class="h">Opcional</span></span><input class="i" inputmode="decimal" value="'+esc(String(d.alt==null?'':d.alt).replace('.',','))+'" oninput="A.poSet(\'alt\',this.value)"></label>'+
    '<label class="f" style="flex-direction:row;align-items:center;gap:10px;padding-top:22px"><input type="checkbox" '+(d.ativo?'checked':'')+' onchange="A.poSet(\'ativo\',this.checked)" style="width:22px;height:22px;accent-color:var(--g)"><span>Ponto ativo <span class="h">Só os ativos aparecem no lançamento</span></span></label>'+
    '<label class="f wide"><span>Observações</span><textarea class="i" rows="2" oninput="A.poSet(\'obs\',this.value)">'+esc(d.obs||'')+'</textarea></label></div>';
  h += '<div class="row" style="justify-content:space-between"><div>'+(novo?'':'<button class="btn danger" onclick="A.poDel()">'+(st.confirm?'Confirmar exclusão':'Excluir')+'</button>')+'</div><div class="row"><button class="btn" onclick="A.poBack()">Cancelar</button><button class="btn pri" '+(st.saving?'disabled':'')+' onclick="A.poSave()">'+(st.saving?'<span class="spin"></span>Salvando…':'Salvar ponto')+'</button></div></div></div>';
  return h;
}

// ================= 11203 · Lançamento meteorológico =================
function vChuva(P){
  if(RAIN.ready && !ui.ch) ui.ch = chLoad(today());
  let h = pageHead(P, 'Leitura do dia de cada ponto. Pluviômetro: só a chuva. Estação: tudo o que ela mede.')+rainStatus();
  if(!RAIN.ready) return h;
  const st = ui.ch, ativos = RAIN.postos.filter(p => p.ativo!==false && (!ui.chFaz || p.prop===ui.chFaz)).sort((a,b) => a.prop===b.prop ? (a.id<b.id?-1:1) : (a.prop<b.prop?-1:1));
  if(!RAIN.postos.some(p=>p.ativo!==false)) return h+'<div class="card empty">Nenhum ponto ativo. Cadastre na página <a href="#p11106" onclick="event.preventDefault();A.pg(\'11106\')">11106</a>.</div>';
  const fazendas = [...new Set(RAIN.postos.filter(p=>p.ativo!==false).map(p=>p.prop))];
  const nLanc = Object.values(st.rows).filter(r=>r.salvo).length, nTot = Object.keys(st.rows).length;
  h += '<div class="card stack" style="margin-bottom:14px">'+
    '<div class="f"><span>Data da leitura</span><div class="chips">'+[[today(),'Hoje'],[ontem(),'Ontem']].map(([d,l])=>'<button type="button" class="chip'+(st.data===d?' on':'')+'" aria-pressed="'+(st.data===d)+'" onclick="A.chData(\''+d+'\')">'+l+'</button>').join('')+
    '<label class="sr" for="chDt">Outra data</label><input id="chDt" type="date" class="i" style="width:auto;min-height:44px" value="'+esc(st.data)+'" max="'+today()+'" onchange="A.chData(this.value)"></div></div>'+
    (fazendas.length>1?'<div class="f"><span>Fazenda</span><div class="chips"><button type="button" class="chip'+(!ui.chFaz?' on':'')+'" onclick="A.chFaz(\'\')">Todas</button>'+fazendas.map(f=>'<button type="button" class="chip'+(ui.chFaz===f?' on':'')+'" aria-pressed="'+(ui.chFaz===f)+'" onclick="A.chFaz(\''+esc(f)+'\')">'+esc(fazNome(f))+'</button>').join('')+'</div></div>':'')+
    '<p class="mut" style="margin:0;font-size:14px">'+nLanc+' de '+nTot+' ponto(s) já lançado(s) em '+dbr(st.data)+'. Digite <b>0</b> quando não choveu; deixe em branco se não houve leitura.</p></div>';
  h += (st.err?'<div class="note n-red" role="alert" style="margin-bottom:12px">'+esc(st.err)+'</div>':'')+(st.msg?'<div class="note n-ok" role="status" style="margin-bottom:12px">'+esc(st.msg)+'</div>':'');
  let fazAtual = null;
  h += '<div class="lista">';
  ativos.forEach(p => {
    if(fazendas.length>1 && p.prop!==fazAtual){ fazAtual = p.prop; h += '<div class="grp-h" style="margin:6px 2px 0"><span>'+esc(fazNome(p.prop))+'</span><span></span></div>'; }
    const r = st.rows[p.id] || (st.rows[p.id] = {mm:'', hora:'07:00', obs:'', met:{}, salvo:false}), pid = esc(p.id);
    h += '<div class="card stack met-card'+(r.salvo?' salvo':'')+'"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b style="font-size:17px">'+esc(p.nome)+'</b><br><span class="mut" style="font-size:13px">'+pid+' · '+esc((p.talhoes||[]).map(t=>tal(t)?tal(t).nome:t).join(', ')||'sem talhões')+'</span></div><div class="row" style="gap:6px">'+tipoBadge(p)+(r.salvo?'<span class="badge b-ok">Lançado</span>':'')+'</div></div>'+
      '<div class="formgrid"><div class="f"><span>Chuva (mm)</span><div class="row" style="flex-wrap:nowrap;gap:8px"><label class="sr" for="mm_'+pid+'">Chuva em mm, '+esc(p.nome)+'</label><input id="mm_'+pid+'" class="i big-in" inputmode="decimal" value="'+esc(r.mm)+'" placeholder="mm" oninput="A.chSet(\''+pid+'\',\'mm\',this.value)"><button type="button" class="btn" style="white-space:nowrap" onclick="A.chZero(\''+pid+'\')">Não choveu</button></div></div>'+
      '<label class="f"><span>Hora da leitura</span><input type="time" class="i" value="'+esc(r.hora)+'" onchange="A.chSet(\''+pid+'\',\'hora\',this.value)"></label></div>';
    if(p.tipo==='estacao'){
      const vars = METVARS.filter(v => (p.vars||[]).includes(v.k)), grupos = [...new Set(vars.map(v=>v.g))];
      h += grupos.map(g => '<fieldset class="ponto"><legend>'+esc(g)+'</legend><div class="resgrid">'+vars.filter(v=>v.g===g).map(v => {
        const id = 'mt_'+pid+'_'+v.k, val = r.met[v.k]==null ? '' : r.met[v.k];
        if(v.opts) return '<label class="f" for="'+id+'"><span>'+esc(v.n)+'</span><select id="'+id+'" class="i" onchange="A.chMet(\''+pid+'\',\''+v.k+'\',this.value)"><option value="">—</option>'+v.opts.map(o=>'<option '+(val===o?'selected':'')+'>'+o+'</option>').join('')+'</select></label>';
        return '<label class="f" for="'+id+'"><span>'+esc(v.n)+' <span class="h">'+esc(v.u)+'</span></span><input id="'+id+'" class="i" inputmode="decimal" value="'+esc(val)+'" oninput="A.chMet(\''+pid+'\',\''+v.k+'\',this.value)"></label>';
      }).join('')+'</div></fieldset>').join('');
    }
    h += '<label class="f"><span>Observação <span class="h">Opcional</span></span><input class="i" value="'+esc(r.obs)+'" placeholder="Ex.: granizo, pluviômetro transbordou, estação sem sinal" oninput="A.chSet(\''+pid+'\',\'obs\',this.value)"></label></div>';
  });
  h += '</div>'+acaoFixa('<button class="btn pri" '+(st.saving?'disabled':'')+' onclick="A.chSave()">'+(st.saving?'<span class="spin"></span>Salvando…':'Salvar lançamentos do dia')+'</button>');
  const ult = RAIN.chuvas.slice().sort((a,b)=> a.data===b.data ? (a.posto<b.posto?-1:1) : (a.data<b.data?1:-1)).slice(0,20);
  h += '<div class="card" style="margin-top:16px"><h2 style="font-size:19px;margin-bottom:10px">Últimos lançamentos</h2>'+(ult.length?'<div class="tbox"><table><thead><tr><th>Data</th><th>Ponto</th><th class="n">Chuva</th><th class="n">Temp. máx/mín</th><th class="n">Umidade</th><th class="n">Vento</th><th>Observação</th></tr></thead><tbody>'+
    ult.map(c=>{ const m = c.met||{}; return '<tr class="click" onclick="A.chData(\''+esc(c.data)+'\')"><td>'+dbr(c.data)+'</td><td>'+esc(posto(c.posto)?posto(c.posto).nome:c.posto)+'</td><td class="n">'+mmFmt(c.mm)+'</td><td class="n">'+(m.tmax!=null?fmt(m.tmax,1)+' / '+(m.tmin!=null?fmt(m.tmin,1):'—')+' °C':'—')+'</td><td class="n">'+(m.urmed!=null?fmt(m.urmed,0)+'%':'—')+'</td><td class="n">'+(m.vento!=null?fmt(m.vento,1)+' km/h'+(m.dir?' '+esc(m.dir):''):'—')+'</td><td>'+esc(c.obs||'')+'</td></tr>'; }).join('')+'</tbody></table></div>':'<p class="mut" style="margin:0">Nenhum lançamento ainda.</p>')+'</div>';
  return h;
}

// ================= 11301 · Relatório de precipitação =================
function rChuva(P){
  if(!ui.rc) ui.rc = {de:addDias(today(),-6), ate:today(), posto:'', faz:''};
  const f = ui.rc;
  let h = pageHead(P, 'Chuva por ponto no período, com acumulado e dias de chuva. Vale para pluviômetros e estações.')+rainStatus();
  if(!RAIN.ready) return h;
  const ps = RAIN.postos.filter(p => (!f.posto || p.id===f.posto) && (!f.faz || p.prop===f.faz)).sort((a,b)=>a.id<b.id?-1:1);
  const ch = RAIN.chuvas.filter(c => c.data>=f.de && c.data<=f.ate && ps.some(p=>p.id===c.posto));
  h += '<div class="card" style="margin-bottom:14px"><div class="filters">'+
    '<label class="f">De<input type="date" class="i" value="'+esc(f.de)+'" onchange="A.rcSet(\'de\',this.value)"></label>'+
    '<label class="f">Até<input type="date" class="i" value="'+esc(f.ate)+'" onchange="A.rcSet(\'ate\',this.value)"></label>'+
    selFazenda(f.faz, 'A.rcSet')+
    '<label class="f">Ponto<select class="i" onchange="A.rcSet(\'posto\',this.value)"><option value="">Todos</option>'+RAIN.postos.filter(p=>!f.faz||p.prop===f.faz).map(p=>'<option value="'+esc(p.id)+'" '+(f.posto===p.id?'selected':'')+'>'+esc(p.id+' · '+p.nome)+'</option>').join('')+'</select></label>'+
    botoesPeriodo('A.rcPer')+'</div></div>';
  let t = '<table><thead><tr><th>Ponto</th><th>Fazenda</th><th>Talhões</th><th class="n">Acumulado</th><th class="n">Dias com chuva</th><th class="n">Maior chuva no dia</th><th class="n">Leituras</th></tr></thead><tbody>';
  let somaMed = 0, nMed = 0;
  ps.forEach(p => {
    const cs = ch.filter(c=>c.posto===p.id), tot = cs.reduce((s,c)=>s+(+c.mm||0),0), dias = cs.filter(c=>c.mm>0).length, mx = cs.reduce((m,c)=> c.mm>(m?m.mm:-1) ? c : m, null);
    if(cs.length){ somaMed += tot; nMed++; }
    t += '<tr><td><b>'+esc(p.nome)+'</b><br><span class="code">'+esc(p.id)+'</span> '+tipoBadge(p)+'</td><td>'+esc(fazNome(p.prop))+'</td><td>'+esc((p.talhoes||[]).map(x=>tal(x)?tal(x).nome:x).join(', ')||'—')+'</td><td class="n"><b>'+mmFmt(tot)+'</b></td><td class="n">'+dias+'</td><td class="n">'+(mx&&mx.mm>0?mmFmt(mx.mm)+'<br><span class="mut" style="font-size:12px">'+dbr(mx.data)+'</span>':'—')+'</td><td class="n">'+cs.length+'</td></tr>';
  });
  t += '<tr class="tot"><td colspan="3">Média dos pontos com leitura</td><td class="n">'+(nMed?mmFmt(somaMed/nMed):'—')+'</td><td colspan="3"></td></tr></tbody></table>';
  const datas = []; for(let d = f.de; d <= f.ate && datas.length < 62; d = addDias(d,1)) datas.push(d);
  const mx = Math.max(1, ...datas.map(d => { const v = ps.map(p => { const c = ch.find(x=>x.data===d && x.posto===p.id); return c ? +c.mm : null; }).filter(x=>x!=null); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : 0; }));
  let t2 = '<table><thead><tr><th>Data</th>'+ps.map(p=>'<th class="n">'+esc(p.id)+'</th>').join('')+'<th class="n">Média</th><th style="min-width:110px"></th></tr></thead><tbody>';
  datas.slice().reverse().forEach(d => {
    const vals = ps.map(p => { const c = ch.find(x=>x.data===d && x.posto===p.id); return c ? +c.mm : null; }), lidos = vals.filter(v=>v!==null), med = lidos.length ? lidos.reduce((a,b)=>a+b,0)/lidos.length : null;
    t2 += '<tr><td>'+dbr(d)+'</td>'+vals.map(v=>'<td class="n">'+(v===null?'<span class="mut">—</span>':fmt(v,1))+'</td>').join('')+'<td class="n"><b>'+(med==null?'—':fmt(med,1))+'</b></td><td>'+(med?'<span class="hbar"><span style="width:'+Math.round(med/mx*100)+'%;background:#2F6FA3"></span></span>':'')+'</td></tr>';
  });
  t2 += '</tbody></table>';
  return h+'<div class="card" style="margin-bottom:16px"><h2 style="font-size:19px;margin-bottom:10px">Resumo por ponto · '+dbr(f.de)+(f.de!==f.ate?' a '+dbr(f.ate):'')+'</h2><div class="tbox">'+t+'</div></div>'+
    '<div class="card"><h2 style="font-size:19px;margin-bottom:10px">Chuva diária (mm)</h2><div class="tbox">'+t2+'</div><p class="mut" style="font-size:13px;margin:12px 0 0">— = sem leitura no dia. Gerado em '+dbr(today())+'.</p></div>';
}

// ================= 11305 · Relatório meteorológico (estações) =================
function rMet(P){
  const estacoes = RAIN.postos.filter(p=>p.tipo==='estacao');
  if(!ui.rm) ui.rm = {de:addDias(today(),-29), ate:today(), posto:'', faz:''};
  const f = ui.rm;
  let h = pageHead(P, 'Resumo do clima medido pelas estações: temperatura, umidade, vento, radiação, evapotranspiração e alertas para a lavoura.')+rainStatus();
  if(!RAIN.ready) return h;
  if(!estacoes.length) return h + '<div class="card stack"><p style="margin:0">Nenhuma estação meteorológica cadastrada. Os pluviômetros aparecem no <a href="#p11301" onclick="event.preventDefault();A.pg(\'11301\')">relatório de precipitação (11301)</a>.</p><div class="row"><button class="btn pri" onclick="A.pg(\'11106\',{novo:true})">Cadastrar estação</button><button class="btn" '+(ui.demoMet?'disabled':'')+' onclick="A.criarDemoMet()">'+(ui.demoMet?'<span class="spin d"></span>Criando…':'Criar estação de exemplo com 30 dias de leituras')+'</button></div></div>';
  const lista = estacoes.filter(p => !f.faz || p.prop===f.faz);
  const est = lista.find(p=>p.id===f.posto) || lista[0];
  h += '<div class="card" style="margin-bottom:14px"><div class="filters">'+
    '<label class="f">De<input type="date" class="i" value="'+esc(f.de)+'" onchange="A.rmSet(\'de\',this.value)"></label>'+
    '<label class="f">Até<input type="date" class="i" value="'+esc(f.ate)+'" onchange="A.rmSet(\'ate\',this.value)"></label>'+
    selFazenda(f.faz, 'A.rmSet')+
    '<label class="f">Estação<select class="i" onchange="A.rmSet(\'posto\',this.value)">'+lista.map(p=>'<option value="'+esc(p.id)+'" '+(est&&est.id===p.id?'selected':'')+'>'+esc(p.id+' · '+p.nome)+'</option>').join('')+'</select></label>'+
    botoesPeriodo('A.rmPer')+'</div></div>';
  if(!est) return h + '<div class="card empty">Nenhuma estação nesta fazenda.</div>';
  const ls = RAIN.chuvas.filter(c => c.posto===est.id && c.data>=f.de && c.data<=f.ate).sort((a,b)=>a.data<b.data?1:-1);
  const vals = k => ls.map(c => k==='mm' ? c.mm : (c.met||{})[k]).filter(v => v!=null && v!=='' && !isNaN(v)).map(Number);
  const avg = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null, sum = a => a.reduce((x,y)=>x+y,0);
  const tem = k => (est.vars||[]).includes(k);
  const chuva = sum(vals('mm')), et0 = sum(vals('et0')), tx = vals('tmax'), tn = vals('tmin');
  const kpi = (l, v, s, cls) => '<div class="card mini'+(cls?' '+cls:'')+'"><span>'+l+'</span><b>'+v+'</b><small>'+s+'</small></div>';
  h += '<div class="grid4" style="margin-bottom:14px">'+
    kpi('Chuva acumulada', mmFmt(chuva), vals('mm').filter(v=>v>0).length+' dia(s) com chuva')+
    (tem('tmax')||tem('tmin') ? kpi('Temperatura', (tx.length?fmt(Math.max(...tx),1):'—')+' / '+(tn.length?fmt(Math.min(...tn),1):'—')+' °C', 'máxima / mínima do período · média '+(avg(vals('tmed'))!=null?fmt(avg(vals('tmed')),1)+' °C':'—')) : '')+
    (tem('urmed') ? kpi('Umidade média', avg(vals('urmed'))!=null?fmt(avg(vals('urmed')),0)+'%':'—', 'mínima registrada '+(vals('urmin').length?fmt(Math.min(...vals('urmin')),0)+'%':'—')) : '')+
    (tem('et0') ? kpi('Balanço de água', (chuva-et0>=0?'+':'')+fmt(chuva-et0,1)+' mm', 'chuva '+fmt(chuva,1)+' − ET0 '+fmt(et0,1)+' mm', chuva-et0<0?'alerta-warn':'') : '')+
    (tem('vento') ? kpi('Vento médio', avg(vals('vento'))!=null?fmt(avg(vals('vento')),1)+' km/h':'—', 'rajada máxima '+(vals('rajada').length?fmt(Math.max(...vals('rajada')),1)+' km/h':'—')) : '')+
    (tem('rad') ? kpi('Radiação solar', avg(vals('rad'))!=null?fmt(avg(vals('rad')),1)+' MJ/m²':'—', 'média por dia') : '')+'</div>';
  // Alertas agronômicos
  const geada = ls.filter(c => (c.met||{}).tmin!=null && c.met.tmin <= 3), calor = ls.filter(c => (c.met||{}).tmax!=null && c.met.tmax >= 35);
  const molh = ls.filter(c => (c.met||{}).molh!=null && c.met.molh >= 10), venta = ls.filter(c => (c.met||{}).rajada!=null && c.met.rajada >= 50);
  const al = [];
  if(geada.length) al.push(['n-red', '<b>Risco de geada</b> em '+geada.length+' dia(s) (mínima até 3 °C): '+geada.map(c=>dCurta(c.data)).join(', ')+'.']);
  if(calor.length) al.push(['n-warn', '<b>Calor forte</b> em '+calor.length+' dia(s) (máxima de 35 °C ou mais): '+calor.map(c=>dCurta(c.data)).join(', ')+'. Atenção à irrigação e à aplicação de defensivos.']);
  if(molh.length) al.push(['n-warn', '<b>Folha molhada por 10 horas ou mais</b> em '+molh.length+' dia(s): '+molh.map(c=>dCurta(c.data)).join(', ')+'. Condição favorável a doenças de fungo; vale monitorar a lavoura.']);
  if(venta.length) al.push(['n-info', '<b>Rajadas de 50 km/h ou mais</b> em '+venta.length+' dia(s): '+venta.map(c=>dCurta(c.data)).join(', ')+'. Evite pulverizar com vento forte.']);
  if(tem('et0') && chuva - et0 < -30) al.push(['n-warn', '<b>Déficit de água</b>: a evapotranspiração passou a chuva em '+fmt(et0-chuva,1)+' mm no período.']);
  h += al.length ? '<div class="stack" style="gap:8px;margin-bottom:14px">'+al.map(a=>'<div class="note '+a[0]+'">'+a[1]+'</div>').join('')+'</div>' : '<div class="note n-ok" style="margin-bottom:14px">Nenhum alerta climático no período.</div>';
  // Tabela diária
  const cols = METVARS.filter(v => tem(v.k));
  const cel = (c, v) => { const x = (c.met||{})[v.k]; return x==null||x==='' ? '<span class="mut">—</span>' : v.opts ? esc(x) : fmt(x,1); };
  let t = '<table><thead><tr><th>Data</th><th class="n">Chuva (mm)</th>'+cols.map(v=>'<th class="n">'+esc(v.n)+(v.u?' ('+esc(v.u)+')':'')+'</th>').join('')+'</tr></thead><tbody>'+
    ls.map(c=>'<tr><td>'+dbr(c.data)+'</td><td class="n"><b>'+fmt(c.mm,1)+'</b></td>'+cols.map(v=>'<td class="n">'+cel(c,v)+'</td>').join('')+'</tr>').join('')+
    '<tr class="tot"><td>'+ls.length+' dia(s)</td><td class="n">'+fmt(chuva,1)+'</td>'+cols.map(v => { if(v.opts){ const cnt = {}; ls.forEach(c=>{ const d = (c.met||{})[v.k]; if(d) cnt[d]=(cnt[d]||0)+1; }); const top = Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]; return '<td class="n">'+(top||'—')+'</td>'; } const a = vals(v.k); if(!a.length) return '<td class="n">—</td>'; const r = ['et0','rad','insol'].includes(v.k) ? sum(a) : v.k==='tmax'||v.k==='urmax'||v.k==='rajada' ? Math.max(...a) : v.k==='tmin'||v.k==='urmin' ? Math.min(...a) : avg(a); return '<td class="n">'+fmt(r,1)+'</td>'; }).join('')+'</tr></tbody></table>';
  h += '<div class="card"><h2 style="font-size:19px;margin-bottom:4px">'+esc(est.nome)+' · leitura diária</h2><p class="mut" style="font-size:13px;margin:0 0 10px">'+esc(fazNome(est.prop))+(est.modelo?' · '+esc(est.modelo):'')+'. Linha de total: soma para chuva, ET0, radiação e insolação; maior valor para máximas e rajada; menor para mínimas; média para o resto.</p><div class="tbox">'+t+'</div></div>';
  return h;
}

Object.assign(window, {vPostos, vChuva, rChuva, rMet});
ui.route = parseRoute(location.hash);
render();
// Espera todos os módulos carregarem (as fazendas de exemplo entram depois deste arquivo)
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', initDB); else initDB();
