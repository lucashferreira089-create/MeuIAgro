// =====================================================================
// MeuIAgro — HISTÓRICO DO CLIMA (pág. 11306)
// Chuva, temperatura e umidade da região de cada fazenda nos últimos 30 anos,
// comparadas com o normal de cada mês. Fonte: NASA POWER (satélite e modelo, CC BY 4.0),
// pelo serviço /api/clima (worker/clima.js). É estimativa de uma área de uns 50 km,
// nunca apresente como medida da fazenda: isso é o pluviômetro (11301).
//
// Fica fora do S, em `meuiagro-clima`: é dado público e pode ser baixado de novo.
// Guarda o resumo por mês e os últimos 400 dias. Primeira vez baixa os 30 anos;
// depois, uma vez por dia, só do ano passado para cá.
// Nunca invente número aqui: sem resposta da fonte, a tela diz que não tem.
// =====================================================================

const CLI_KEY = 'meuiagro-clima', CLI_ANOS = 30;
let CLI = (() => { try{ const c = JSON.parse(localStorage.getItem(CLI_KEY)); return c && c.v===1 ? c : {v:1, cel:{}}; }catch(e){ return {v:1, cel:{}}; } })();
const cliBusca = {};                                     // célula → 'buscando' | texto do erro
const MESES_C = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESES_L = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const cliCel = f => (Math.round(+f.lat/0.5)*0.5)+'|'+(Math.round(+f.lng/0.625)*0.625);
const cliServico = () => !!(window.PWA && PWA.ativo);
Object.assign(ui, {cli:{faz:''}});

// ================= Baixar e resumir =================
// resumo do mês: [chuva, dias com 1 mm ou mais, soma máx, soma mín, soma média, soma umidade, dias lidos, maior máx, menor mín, dias com 35 °C ou mais]
function cliResumir(j){
  const p = j && j.properties && j.properties.parameter; if(!p || !p.PRECTOTCORR || !p.T2M_MAX) throw new Error('resposta inesperada');
  const m = {}, d = [], ok = v => typeof v==='number' && v > -900;
  Object.keys(p.PRECTOTCORR).sort().forEach(k => {
    const c = p.PRECTOTCORR[k], x = p.T2M_MAX[k], n = p.T2M_MIN[k], t = p.T2M[k], u = p.RH2M[k];
    if(![c,x,n,t,u].every(ok)) return;                    // os dias mais recentes ainda vêm vazios
    const r = m[k.slice(0,6)] = m[k.slice(0,6)] || [0,0,0,0,0,0,0,-99,99,0];
    r[0] += c; if(c>=1) r[1]++; r[2] += x; r[3] += n; r[4] += t; r[5] += u; r[6]++; r[7] = Math.max(r[7],x); r[8] = Math.min(r[8],n); if(x>=35) r[9]++;
    d.push([k.slice(0,4)+'-'+k.slice(4,6)+'-'+k.slice(6), +c.toFixed(1), +x.toFixed(1), +n.toFixed(1), Math.round(u)]);
  });
  if(!d.length) throw new Error('sem dias válidos');
  Object.values(m).forEach(r => r.forEach((v,i) => r[i] = +v.toFixed(1)));
  return {m, d:d.slice(-400), ate:d[d.length-1][0]};
}
async function cliBuscar(f){
  const c = cliCel(f), v = CLI.cel[c]; if(!cliServico() || cliBusca[c]==='buscando' || (v && v.em===today())) return;
  if(!navigator.onLine){ if(!v){ cliBusca[c] = 'Sem internet. Conecte para baixar o histórico pela primeira vez.'; if(curPg()==='11306') render(); } return; }
  cliBusca[c] = 'buscando';
  try{
    const ano = +today().slice(0,4), r = await fetch('/api/clima?lat='+c.split('|')[0]+'&lng='+c.split('|')[1]+'&de='+(v ? ano-1 : ano-CLI_ANOS)); if(!r.ok) throw new Error('serviço '+r.status);
    const n = cliResumir(await r.json());
    CLI.cel[c] = {m:Object.assign({}, v && v.m, n.m), d:n.d, ate:n.ate, em:today()}; delete cliBusca[c];
    try{ localStorage.setItem(CLI_KEY, JSON.stringify(CLI)); }catch(e){}
  }catch(e){ cliBusca[c] = 'A fonte do clima não respondeu agora. Tente de novo mais tarde.'; }
  if(['11306','01302'].includes(curPg())) render();
}

// ================= Contas =================
const diasNoMes = (a, m) => new Date(a, m, 0).getDate();
const cliLer = (v, a, m) => { const r = v.m[a+String(m).padStart(2,'0')]; return r && r[6] ? {chuva:r[0], dias:r[1], max:r[2]/r[6], min:r[3]/r[6], med:r[4]/r[6], ur:r[5]/r[6], n:r[6], cheio:r[6]>=diasNoMes(a,m)-1, quentes:r[9], maxAbs:r[7], minAbs:r[8]} : null; };
const cliMed = l => l.length ? l.reduce((s,x)=>s+x,0)/l.length : null;
const cliFx = (l, q) => { const s = l.slice().sort((a,b)=>a-b), i = (s.length-1)*q, k = Math.floor(i); return s[k] + ((s[k+1]!==undefined?s[k+1]:s[k]) - s[k])*(i-k); };
// normal de cada mês: só anos anteriores ao atual, só meses completos, no mínimo 10 anos
function cliNormais(v){
  const ano = +v.ate.slice(0,4);
  return MESES_C.map((_, i) => {
    const l = []; for(let a = ano-CLI_ANOS; a < ano; a++){ const x = cliLer(v, a, i+1); if(x && x.cheio) l.push(x); }
    if(l.length < 10) return null;
    const ch = l.map(x=>x.chuva);
    return {chuva:cliMed(ch), seco:cliFx(ch,.2), molhado:cliFx(ch,.8), dias:cliMed(l.map(x=>x.dias)), max:cliMed(l.map(x=>x.max)), min:cliMed(l.map(x=>x.min)), ur:cliMed(l.map(x=>x.ur)), n:l.length};
  });
}
function cliUltimos(v, N, n){
  const l = v.d.slice(-n), esp = l.reduce((s,d) => { const a = +d[0].slice(0,4), m = +d[0].slice(5,7); return s + (N[m-1] ? N[m-1].chuva/diasNoMes(a,m) : 0); }, 0), tot = l.reduce((s,d)=>s+d[1],0);
  return {tot, esp, pc:esp ? tot/esp*100 : null, max:cliMed(l.map(d=>d[2])), min:cliMed(l.map(d=>d[3])), ur:cliMed(l.map(d=>d[4])), pico:Math.max(...l.map(d=>d[2])), quentes:l.filter(d=>d[2]>=35).length, n:l.length};
}
function cliDozeMeses(v){ const a = +v.ate.slice(0,4), m = +v.ate.slice(5,7), l = []; for(let i = 11; i >= 0; i--){ const d = new Date(a, m-1-i, 1); l.push({a:d.getFullYear(), m:d.getMonth()+1, r:cliLer(v, d.getFullYear(), d.getMonth()+1)}); } return l; }
function cliAnos(v){ const ano = +v.ate.slice(0,4), l = []; for(let a = ano-CLI_ANOS; a < ano; a++){ const ms = MESES_C.map((_,i)=>cliLer(v,a,i+1)); if(ms.every(x=>x&&x.cheio)) l.push({a, chuva:ms.reduce((s,x)=>s+x.chuva,0), quentes:ms.reduce((s,x)=>s+x.quentes,0)}); } return l; }
const cliNivel = pc => pc==null ? ['','sem comparação'] : pc<60 ? ['red','bem abaixo do normal'] : pc<85 ? ['alto','abaixo do normal'] : pc<=115 ? ['','dentro do normal'] : pc<=150 ? ['agua','acima do normal'] : ['agua','bem acima do normal'];
const semChuva = v => { let n = 0; for(let i = v.d.length-1; i >= 0 && v.d[i][1] < 5; i--) n++; return n; };

// ================= Gráficos =================
let CW = 720; const CH = 250, CB = 26, CT = 22;
function cliBarras(L, o){ // L: [{t, v, ref, cls, r}]
  const mx = Math.max(1, ...L.map(x=>Math.max(x.v||0, x.ref||0)))*1.06, w = CW/L.length, y = q => CT+(CH-CT-CB)*(1-q/mx), b = Math.min(w*.72, 40);
  return '<svg viewBox="0 0 '+CW+' '+CH+'" role="img" aria-label="'+esc(o.alt)+'">'+(o.med ? '<line x1="0" x2="'+CW+'" y1="'+y(o.med)+'" y2="'+y(o.med)+'" class="nm"/>' : '')+
    L.map((x,i) => { const cx = w*(i+.5); return (x.v==null ? '' : '<rect x="'+(cx-b/2)+'" y="'+y(x.v)+'" width="'+b+'" height="'+Math.max(1,CH-CB-y(x.v))+'" rx="4" class="ch '+(x.cls||'')+'"><title>'+esc(x.r)+'</title></rect>')+(x.ref!=null ? '<line x1="'+(cx-b/2-4)+'" x2="'+(cx+b/2+4)+'" y1="'+y(x.ref)+'" y2="'+y(x.ref)+'" class="nm"/>' : '')+(o.val && x.v!=null ? '<text x="'+cx+'" y="'+(Math.min(y(x.v), x.ref!=null && x.ref>x.v && y(x.v)-y(x.ref)<18 ? y(x.ref) : y(x.v))-6)+'">'+fmt(x.v,0)+'</text>' : '')+(x.t ? '<text x="'+Math.min(cx, CW-22)+'" y="'+(CH-7)+'" class="ex">'+x.t+'</text>' : ''); }).join('')+'</svg>';
}
function cliLinhas(T, series, o){ // series: [{l:[..], cls}]
  const vs = series.flatMap(s=>s.l).filter(x=>x!=null), lo = Math.floor(Math.min(...vs)-o.folga), hi = Math.ceil(Math.max(...vs)+o.folga), w = CW/T.length, x = i => w*(i+.5), y = q => CT+(CH-CT-CB)*(1-(q-lo)/(hi-lo));
  return '<svg viewBox="0 0 '+CW+' '+CH+'" role="img" aria-label="'+esc(o.alt)+'">'+series.map(s => { const p = s.l.map((q,i)=>q==null?null:[x(i),y(q)]).filter(Boolean); return '<polyline points="'+p.map(q=>q.map(n=>n.toFixed(1)).join(',')).join(' ')+'" class="'+s.cls+'"/>'+(s.val ? s.l.map((q,i)=>q==null?'':'<circle cx="'+x(i)+'" cy="'+y(q)+'" r="4" class="'+s.cls+'"/><text x="'+x(i)+'" y="'+(y(q)+(s.baixo?21:-10))+'">'+fmt(q,0)+'</text>').join('') : ''); }).join('')+T.map((t,i)=>'<text x="'+x(i)+'" y="'+(CH-7)+'" class="ex">'+t+'</text>').join('')+'</svg>';
}

// ================= Tela =================
const cliFazendas = () => fazendasComGPS().filter(f => +f.lat || +f.lng);
Object.assign(A, {cliFaz(v){ ui.cli.faz = v; render(); }, cliDeNovo(){ const f = cliFazendas().find(x=>x.id===ui.cli.faz) || cliFazendas()[0]; if(f){ delete cliBusca[cliCel(f)]; cliBuscar(f); render(); } }});
window.rHistClima = function(P){
  const fs = cliFazendas(), f = fs.find(x=>x.id===ui.cli.faz) || fs[0];
  CW = telaEstreita() ? 440 : 720;                       // no celular o desenho é mais estreito, para a letra não ficar miúda
  let h = pageHead(P, 'O que choveu e esquentou na região, comparado com o normal dos últimos '+CLI_ANOS+' anos.');
  if(!f) return h+'<div class="dk"><p class="dk-rec">Nenhuma fazenda tem localização. Coloque a latitude e a longitude no <a href="#p11104" onclick="event.preventDefault();A.pg(\'11104\')">cadastro de fazendas</a>.</p></div>';
  const c = cliCel(f), v = CLI.cel[c], sit = cliBusca[c]; if(!sit) setTimeout(() => cliBuscar(f), 0);
  h += '<div class="dk"><div class="dk-filtro" style="margin-bottom:14px"><label><span class="sr">Fazenda</span><select onchange="A.cliFaz(this.value)">'+fs.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===f.id?'selected':'')+'>'+esc(x.nome+(x.municipio?' · '+x.municipio:''))+'</option>').join('')+'</select></label></div>';
  const fonte = '<p class="mp-nota">Fonte: NASA POWER (CC BY 4.0), resumido pelo MeuIAgro'+(v?', com dados até '+dbr(v.ate):'')+'. É uma estimativa por satélite e modelo para uma região de uns 50 km. Chuva de verão muda muito de um sítio para outro: o que caiu na sua fazenda está no <a href="#p11301" onclick="event.preventDefault();A.pg(\'11301\')">relatório de precipitação</a>.</p></div>';
  if(!v) return h+(!cliServico() ? '<p class="dk-rec">O histórico do clima aparece no app, no endereço próprio do MeuIAgro. Aqui na prévia não há acesso à fonte.</p>' : sit && sit!=='buscando' ? '<p class="dk-rec">'+esc(sit)+'</p><button class="btn" style="margin-top:12px" onclick="A.cliDeNovo()">Tentar de novo</button>' : '<p class="dk-rec" role="status"><span class="spin d"></span>Baixando 30 anos de clima da região. Só demora na primeira vez.</p>')+fonte;
  const N = cliNormais(v); if(N.some(x=>!x)) return h+'<p class="dk-rec">A fonte não tem anos suficientes para comparar nesta região.</p>'+fonte;
  const u = cliUltimos(v, N, 30), q = cliUltimos(v, N, 90), nv = cliNivel(u.pc), nq = cliNivel(q.pc), sc = semChuva(v), D = cliDozeMeses(v), T = D.map(x=>MESES_C[x.m-1]), an = cliAnos(v), mAno = cliMed(an.map(x=>x.chuva)), seco = an.reduce((a,b)=>b.chuva<a.chuva?b:a), molh = an.reduce((a,b)=>b.chuva>a.chuva?b:a);
  const mi = +v.ate.slice(5,7)-1, prox = N[(mi+1)%12], kp = (cls,t,n,s) => '<div class="'+cls+'"><span>'+t+'</span><b>'+n+'</b><small>'+s+'</small></div>';
  h += '<div class="in-frase"><b>'+(nv[1]==='dentro do normal' ? 'A chuva dos últimos 30 dias está dentro do normal.' : 'Choveu '+nv[1]+' nos últimos 30 dias.')+'</b><small class="mutd">Foram '+fmt(u.tot,0)+' mm. O normal para estes dias é '+fmt(u.esp,0)+' mm.</small></div>';
  h += '<div class="ind-k cli-k">'+kp(nv[0],'Chuva em 30 dias',fmt(u.pc,0)+'%','do normal')+kp(nq[0],'Chuva em 90 dias',fmt(q.tot,0)+' mm',fmt(q.pc,0)+'% do normal')+kp(sc>=15?'red':sc>=8?'alto':'','Sem chuva boa',sc+(sc===1?' dia':' dias'),'desde a última de 5 mm ou mais')+
    kp(u.max-N[mi].max>=2?'alto':'','Máxima média',fmt(u.max,1)+' °C','pico de '+fmt(u.pico,1)+' °C em 30 dias')+kp(u.quentes>=10?'red':u.quentes>=4?'alto':'','Dias de calor forte',String(u.quentes),'com 35 °C ou mais, em 30 dias')+kp(u.ur<45?'alto':'','Umidade média',fmt(u.ur,0)+'%','normal do mês: '+fmt(N[mi].ur,0)+'%')+'</div>';
  const fig = (t, s, g, lg) => '<figure class="cli-g"><figcaption><b>'+t+'</b><span>'+s+'</span></figcaption>'+g+(lg?'<div class="cli-lg">'+lg+'</div>':'')+'</figure>';
  h += '<div class="cli-2">'+
    fig('Chuva por mês', 'últimos 12 meses, em mm', cliBarras(D.map((x,i)=>({t:T[i], v:x.r&&x.r.chuva, ref:N[x.m-1].chuva, cls:i===11&&x.r&&!x.r.cheio?'par':'', r:MESES_L[x.m-1]+' de '+x.a+': '+(x.r?fmt(x.r.chuva,0)+' mm':'sem dado')+', normal '+fmt(N[x.m-1].chuva,0)+' mm'})), {val:true, alt:'Chuva dos últimos 12 meses comparada com o normal'}), '<span><i class="b"></i>choveu</span><span><i class="n"></i>normal do mês</span>'+(D[11].r&&!D[11].r.cheio?'<span><i class="p"></i>mês ainda não fechou</span>':''))+
    fig('Temperatura', 'média das máximas e das mínimas, em °C', cliLinhas(T, [{l:D.map(x=>N[x.m-1].max), cls:'nm'},{l:D.map(x=>N[x.m-1].min), cls:'nm'},{l:D.map(x=>x.r&&x.r.max), cls:'tx', val:true},{l:D.map(x=>x.r&&x.r.min), cls:'tn', val:true, baixo:true}], {folga:2, alt:'Temperatura máxima e mínima dos últimos 12 meses comparada com o normal'}), '<span><i class="x"></i>máxima</span><span><i class="m"></i>mínima</span><span><i class="n"></i>normal</span>')+
    fig('Umidade do ar', 'média do mês, em %', cliLinhas(T, [{l:D.map(x=>N[x.m-1].ur), cls:'nm'},{l:D.map(x=>x.r&&x.r.ur), cls:'ur', val:true}], {folga:5, alt:'Umidade do ar dos últimos 12 meses comparada com o normal'}), '<span><i class="u"></i>umidade</span><span><i class="n"></i>normal</span>')+
    fig('Chuva por ano', 'anos completos, em mm', cliBarras(an.map((x,i)=>({t:(an.length-1-i)%5===0?String(x.a):'', v:x.chuva, cls:x===seco?'sec':x===molh?'mol':'', r:x.a+': '+fmt(x.chuva,0)+' mm'})), {med:mAno, alt:'Chuva de cada ano; média de '+fmt(mAno,0)+' mm'}), '<span><i class="n"></i>média: '+fmt(mAno,0)+' mm</span><span><i class="s"></i>mais seco: '+seco.a+', '+fmt(seco.chuva,0)+' mm</span><span><i class="g"></i>mais chuvoso: '+molh.a+', '+fmt(molh.chuva,0)+' mm</span>')+'</div>';
  h += '<p class="dk-rec" style="margin:4px 0 14px"><b>'+MESES_L[(mi+1)%12].replace(/^./,x=>x.toUpperCase())+' costuma ter '+fmt(prox.chuva,0)+' mm</b> em '+fmt(prox.dias,0)+' dias de chuva. Na maioria dos anos ficou entre '+fmt(prox.seco,0)+' e '+fmt(prox.molhado,0)+' mm. É o histórico, não é previsão.</p>';
  h += dobra('O normal de cada mês', '<div class="tbox"><table><thead><tr><th>Mês</th><th class="n">Chuva</th><th class="n">Na maioria dos anos</th><th class="n">Dias de chuva</th><th class="n">Máxima</th><th class="n">Mínima</th><th class="n">Umidade</th></tr></thead><tbody>'+N.map((x,i)=>'<tr><td>'+MESES_L[i]+'</td><td class="n"><b>'+fmt(x.chuva,0)+' mm</b></td><td class="n">'+fmt(x.seco,0)+' a '+fmt(x.molhado,0)+' mm</td><td class="n">'+fmt(x.dias,0)+'</td><td class="n">'+fmt(x.max,1)+' °C</td><td class="n">'+fmt(x.min,1)+' °C</td><td class="n">'+fmt(x.ur,0)+'%</td></tr>').join('')+'</tbody></table></div>');
  return h+(sit && sit!=='buscando' ? '<p class="mp-nota">'+esc(sit)+' Mostrando o que já estava guardado.</p>' : '')+fonte;
};
// cartão do painel de indicadores (01302)
function cliCartao(){ const f = cliFazendas()[0], v = f && CLI.cel[cliCel(f)]; if(!v) return ['', 'Histórico', 'chuva, calor e umidade']; const N = cliNormais(v); if(N.some(x=>!x)) return ['', 'Histórico', 'chuva, calor e umidade']; const u = cliUltimos(v, N, 30), n = cliNivel(u.pc); return [n[0]==='agua'?'':n[0], fmt(u.pc,0)+'% do normal', 'de chuva em 30 dias, '+(f.municipio||f.nome)]; }

PAGES.push({pg:'11306', n:'Histórico do clima da região', view:'rHistClima'});
PAGES.forEach(p => { p.mod = p.pg.slice(0,2); p.tipo = p.pg[2]; });
PAGES.sort((a,b) => a.pg < b.pg ? -1 : 1);
