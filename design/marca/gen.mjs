import fs from 'fs';
const B = JSON.parse(fs.readFileSync('br.json'));
const f64 = n => fs.readFileSync('node_modules/@fontsource/'+n).toString('base64');
const FONTES = `@font-face{font-family:SG;font-weight:700;src:url(data:font/woff2;base64,${f64('space-grotesk/files/space-grotesk-latin-700-normal.woff2')})}
@font-face{font-family:IN;font-weight:500;src:url(data:font/woff2;base64,${f64('inter/files/inter-latin-500-normal.woff2')})}`;
export const TEMAS = {
  verde:{fundo:['#0A3A1F','#052512','#021508'], tex:'#0d4a28'},
  marinho:{fundo:['#1A2A4A','#0F1B33','#081022'], tex:'#22355a'}
};
const OURO = '#D9B46A';
// mapa: caixa 400x400 → escala s em (ox,oy)
function mapa(ox, oy, s, opt={}){
  const N = {a:[42,123],b:[126,160],c:[206,83],d:[266,105],e:[334,130],f:[176,227],g:[226,247],h:[139,320]};
  const P = k => [ox + N[k][0]*s, oy + N[k][1]*s];
  const sw = (opt.traco||2.6)/s;
  const nos = opt.nos || ['a','b','c','d','e','f','g','h'];
  const lig = opt.lig || [['a','b'],['b','c'],['c','d'],['d','e'],['b','f'],['f','g'],['g','e'],['f','h']];
  let h = `<g transform="translate(${ox} ${oy}) scale(${s})">
    <path d="${B.d}" fill="url(#interior)"/>
    <path d="${B.d}" fill="url(#pontos)" mask="url(#borda)"/>
    <path d="${B.d}" fill="none" stroke="${OURO}" stroke-width="${sw*1.3}" stroke-linejoin="round"/>
    <path d="${B.d}" fill="none" stroke="${OURO}" stroke-opacity=".35" stroke-width="${sw*0.6}" transform="translate(200 200) scale(.975) translate(-200 -200)"/>
  </g>`;
  if(opt.semRede) return h;
  h += `<g stroke="${OURO}" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round" fill="none" opacity=".85">` +
    lig.map(([a,b]) => { const [x1,y1]=P(a),[x2,y2]=P(b); const mx=(x1+x2)/2+(y2-y1)*.08, my=(y1+y2)/2-(x2-x1)*.08; return `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/>`; }).join('') + `</g>`;
  h += `<g fill="${OURO}">` + nos.map(k => { const [x,y]=P(k); return `<circle cx="${x}" cy="${y}" r="${opt.r||4.6}"/>`; }).join('') + `</g>`;
  return h;
}
// ---------- ícones em traço (caixa 100x100) ----------
const IC = {
  trator:`<path d="M14 62V44h30l6 18"/><path d="M44 44V26h22v20"/><path d="M48 30h14v12h-14z"/><path d="M66 46h14l6 14"/><path d="M58 22v-6"/><circle cx="66" cy="66" r="16"/><circle cx="66" cy="66" r="6"/><circle cx="24" cy="70" r="10"/><circle cx="24" cy="70" r="3.5"/><path d="M34 70h16"/>`,
  milho:`<path d="M50 10c10 6 14 22 14 38s-6 28-14 34c-8-6-14-18-14-34s4-32 14-38z"/><path d="M38 36h24M37 48h26M38 60h24M41 72h18M44 24h12"/><path d="M50 12v68M43 16l-2 58M57 16l2 58"/><path d="M50 92c-8-10-24-20-34-46 14 4 24 14 28 30"/><path d="M50 92c8-10 24-20 34-46-14 4-24 14-28 30"/><path d="M50 82v14"/>`,
  folha:`<path d="M50 92V40"/><path d="M50 58c-4-22 0-38 10-48 8 12 8 30-10 48z"/><path d="M50 58c0-14 4-26 10-48"/><path d="M50 72c-16 4-30 0-40-12 16-6 30-2 40 12z"/><path d="M50 72c-12-6-24-10-40-12"/><path d="M50 72c16 4 30 0 40-12-16-6-30-2-40 12z"/><path d="M50 72c12-6 24-10 40-12"/><path d="M53 40l6-6M51 48l8-4M27 63l4-5M37 67l3-6M73 63l-4-5M63 67l-3-6"/>`,
  boi:`<path d="M20 40c4-6 12-8 20-6h28c8 0 14 2 18 8l4 10"/><path d="M90 52c2 6 0 10-4 10"/><path d="M20 40l-8-2-4 4 2 6 6 2c2 4 6 6 8 8"/><path d="M14 36l-4-6M20 36l2-6"/><path d="M8 48h4"/><path d="M24 58c4 6 6 10 6 14v14M34 64v22"/><path d="M72 62c4 4 6 8 6 12v12M84 60v26"/><path d="M34 64c10 4 26 4 38-2"/><path d="M60 64c2 4 6 6 10 4"/><path d="M92 50c4 6 4 16 2 24"/>`,
  silo:`<path d="M26 34c0-14 48-14 48 0"/><path d="M26 34v52h48V34"/><path d="M26 34h48"/><path d="M50 18v4"/><path d="M26 46h48M26 58h48M26 70h48"/><path d="M34 50h10M34 62h10M34 74h10"/><path d="M20 86h60"/>`
};
const icone = (k, x, y, tam, sw=3.2) => `<g transform="translate(${x-tam/2} ${y-tam/2}) scale(${tam/100})" fill="none" stroke="${OURO}" stroke-width="${sw*100/tam*0.85}" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</g>`;
// ---------- cana-de-açúcar ----------
function cana(x, y, ang, gomos, comp, larg, seed){
  let h = '', rnd = (()=>{let s=seed;return()=>((s=s*16807%2147483647)/2147483647);})();
  const r = ang*Math.PI/180; let cx=x, cy=y, a=r;
  const nos=[];
  for(let i=0;i<gomos;i++){
    const l = comp*(0.85+0.3*rnd())*(1-i*0.04), w = larg*(1-i*0.045);
    const nx = cx + Math.sin(a)*l, ny = cy - Math.cos(a)*l;
    const deg = a*180/Math.PI;
    h += `<g transform="translate(${cx} ${cy}) rotate(${deg})"><path d="M${-w/2} 0C${-w/2-1.2} ${-l*.5} ${-w/2} ${-l} ${-w/2+.6} ${-l}H${w/2-.6}C${w/2} ${-l} ${w/2+1.2} ${-l*.5} ${w/2} 0Z" fill="url(#caule)"/>
      <path d="M${-w/2+w*.28} -3V${-l+3}" stroke="#F3DFA8" stroke-opacity=".55" stroke-width="${w*.12}" stroke-linecap="round"/>
      <rect x="${-w/2-1.4}" y="${-l-2.2}" width="${w+2.8}" height="4.4" rx="2" fill="#9C7433"/>
      <path d="M${-w/2-1} ${-l+2.4}H${w/2+1}" stroke="#F0D79A" stroke-width="1.1"/></g>`;
    nos.push([nx,ny,a,w]);
    cx=nx; cy=ny; a += (0.015+0.02*rnd())*(ang>0?1:-1)*0.6;
  }
  // folhas: saem dos nós de cima, longas e arqueadas
  let fol='';
  nos.forEach(([nx,ny,na,w],i)=>{
    if(i < gomos-4) return;
    [-1,1].forEach((lado,j)=>{
      if((i+j)%2 && rnd()<0.6) return;
      const L = 100+70*rnd()+ (i-gomos+4)*12, abre = (0.5+0.5*rnd())*lado;
      const b = na + abre;
      const ex = nx + Math.sin(b)*L, ey = ny - Math.cos(b)*L*0.55 + L*0.35;
      const c1x = nx + Math.sin(na+abre*0.4)*L*0.55, c1y = ny - Math.cos(na+abre*0.4)*L*0.75;
      fol += folhaLonga(nx,ny,c1x,c1y,ex,ey,7+3*rnd());
    });
  });
  // topo: leque de folhas
  const [tx,ty,ta] = nos[nos.length-1];
  for(let k=0;k<5;k++){
    const b = ta + (k-2)*0.32, L = 90+50*rnd();
    const ex = tx + Math.sin(b)*L, ey = ty - Math.cos(b)*L + (Math.abs(k-2))*28;
    const c1x = tx + Math.sin(ta+(k-2)*0.12)*L*0.6, c1y = ty - Math.cos(ta)*L*0.8;
    fol += folhaLonga(tx,ty,c1x,c1y,ex,ey,5+2*rnd());
  }
  return `<g>${h}</g><g>${fol}</g>`;
}
function folhaLonga(x0,y0,cx,cy,x1,y1,w){
  // folha fina: dois contornos em torno da curva central
  const dx=x1-x0, dy=y1-y0, n=Math.hypot(dx,dy), px=-dy/n*w, py=dx/n*w;
  return `<path d="M${x0} ${y0}Q${cx+px} ${cy+py} ${x1} ${y1}Q${cx-px*0.4} ${cy-py*0.4} ${x0} ${y0}Z" fill="url(#folhaOuro)"/>
    <path d="M${x0} ${y0}Q${cx+px*0.25} ${cy+py*0.25} ${x1} ${y1}" fill="none" stroke="#8E6A2E" stroke-width="1" stroke-opacity=".7"/>`;
}
// ---------- eucalipto e flor ----------
function eucalipto(x,y){
  const c = [[x,y],[x+50,y-140],[x+110,y-280],[x+150,y-470]];
  const pt = t => { const u=1-t; return [0,1].map(i=>u*u*u*c[0][i]+3*u*u*t*c[1][i]+3*u*t*t*c[2][i]+t*t*t*c[3][i]); };
  let h = `<path d="M${c[0]}C${c[1]} ${c[2]} ${c[3]}" fill="none" stroke="#7E9483" stroke-width="3"/>`;
  // galhinho lateral
  const g0 = pt(0.3); h += `<path d="M${g0}q60 -20 110 -110" fill="none" stroke="#7E9483" stroke-width="2.4"/>`;
  const fol = [];
  for(let i=0;i<10;i++){ const t=0.32+i*0.072; fol.push([pt(t), i%2?1:-1, 30-i*1.6, 0.55+0.04*(i%3)]); }
  for(let i=0;i<4;i++){ fol.push([[g0[0]+30+i*24, g0[1]-14-i*26], i%2?1:-1, 26-i*3, 0.7]); }
  fol.forEach(([[px,py],l,r,o])=>{ const cx=px+l*r*0.95, cy=py-r*0.35;
    h += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r*0.88}" transform="rotate(${l*-12} ${cx} ${cy})" fill="#93AE98" fill-opacity="${o+0.25}"/><path d="M${px} ${py}Q${cx} ${cy+r*0.1} ${cx+l*r*0.85} ${cy-r*0.2}" fill="none" stroke="#C9DACB" stroke-opacity=".6" stroke-width="1.3"/>`; });
  return h;
}
function florBranca(x,y){
  const fx0=x+110, fy0=y-90, fx1=x+330, fy1=y-330;
  let h = `<path d="M${x} ${y}L${fx1} ${fy1}" stroke="#5E7F45" stroke-width="3.5" stroke-linecap="round"/>`;
  const fv = (x0,y0,x1,y1,w) => { const dx=x1-x0,dy=y1-y0,n=Math.hypot(dx,dy),px=-dy/n*w,py=dx/n*w,mx=(x0+x1)/2,my=(y0+y1)/2;
    return `<path d="M${x0} ${y0}Q${mx+px} ${my+py} ${x1} ${y1}Q${mx-px} ${my-py} ${x0} ${y0}Z" fill="#4F7A38"/><path d="M${x0} ${y0}Q${mx+px*0.2} ${my+py*0.2} ${x1} ${y1}" fill="none" stroke="#86A86A" stroke-width="1.3"/>`; };
  h += fv(x+34,y-40,x+60,y-170,20) + fv(x+30,y-34,x+175,y-20,17) + fv(x+50,y-52,x-10,y-120,12);
  let rs = 3;
  const rnd = () => ((rs = rs*16807%2147483647)/2147483647);
  for(let i=0;i<110;i++){
    const t = Math.pow(i/110, 0.9), bx = fx0 + t*(fx1-fx0), by = fy0 + t*(fy1-fy0);
    const esp = 26*(1-t*0.8), off = (rnd()-0.5)*2*esp;
    const px = bx + off*0.85, py = by + off*0.5, r = 8.5*(1-t*0.6)*(0.8+0.4*rnd());
    if(t>0.82){ h += `<circle cx="${px}" cy="${py}" r="${r*0.55}" fill="#E9EFDD"/>`; continue; }
    for(let k=0;k<5;k++){ const an=(k*72+i*37)*Math.PI/180, ex=px+Math.cos(an)*r*0.55, ey=py+Math.sin(an)*r*0.55;
      h += `<ellipse cx="${ex}" cy="${ey}" rx="${r*0.5}" ry="${r*0.36}" transform="rotate(${an*180/Math.PI} ${ex} ${ey})" fill="#FBFBF4"/>`; }
    h += `<circle cx="${px}" cy="${py}" r="${r*0.22}" fill="#C9A03E"/>`;
  }
  return h;
}
const DEFS = (tema, fontes=true) => `<defs>${fontes?`<style>${FONTES}</style>`:''}
  <radialGradient id="fundo" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="${tema.fundo[0]}"/><stop offset=".6" stop-color="${tema.fundo[1]}"/><stop offset="1" stop-color="${tema.fundo[2]}"/></radialGradient>
  <radialGradient id="interior" cx="55%" cy="40%" r="70%"><stop offset="0" stop-color="${tema.fundo[2]}" stop-opacity=".2"/><stop offset="1" stop-color="${tema.fundo[2]}" stop-opacity=".7"/></radialGradient>
  <pattern id="pontos" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="${OURO}" fill-opacity=".55"/></pattern>
  <radialGradient id="bordaG" cx="52%" cy="45%" r="58%"><stop offset=".35" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
  <mask id="borda" maskContentUnits="userSpaceOnUse"><rect x="0" y="0" width="400" height="400" fill="url(#bordaG)"/></mask>
  <linearGradient id="caule" x1="0" x2="1"><stop offset="0" stop-color="#B98E45"/><stop offset=".35" stop-color="#EBCF8F"/><stop offset="1" stop-color="#A57B37"/></linearGradient>
  <linearGradient id="folhaOuro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6C47F"/><stop offset="1" stop-color="#B48A43"/></linearGradient>
  <filter id="textura" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="manchas" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 -.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".45"/></filter>
</defs>`;
const fundo = (w,h) => `<rect width="${w}" height="${h}" fill="url(#fundo)"/><rect width="${w}" height="${h}" fill="#fff" filter="url(#manchas)"/><rect width="${w}" height="${h}" fill="#fff" filter="url(#textura)"/>`;

function nome(cx, base, tam, cor1, cor2){
  const k = tam/100, L = 476*k, x0 = cx - L/2;
  const t = (x, txt, cor) => `<text x="${x0 + x*k}" y="${base}" font-family="SG" font-weight="700" font-size="${tam}" fill="${cor}">${txt}</text>`;
  const ix = x0 + 224.7*k, ch = 70*k, sw = 13.5*k, sf = 34*k, sh = 9*k;
  return t(0,'Meu',cor1) + `<g fill="${cor2}"><rect x="${ix-sw/2}" y="${base-ch}" width="${sw}" height="${ch}"/><rect x="${ix-sf/2}" y="${base-ch}" width="${sf}" height="${sh}"/><rect x="${ix-sf/2}" y="${base-sh}" width="${sf}" height="${sh}"/></g>` + t(249.9,'A',cor2) + t(313.3,'gro',cor1);
}
// ---------- pé de soja dourado ----------
function soja(x,y){
  const c = [[x,y],[x+10,y-170],[x+90,y-310],[x+160,y-460]];
  const pt = t => { const u=1-t; return [0,1].map(i=>u*u*u*c[0][i]+3*u*u*t*c[1][i]+3*u*t*t*c[2][i]+t*t*t*c[3][i]); };
  const ang = t => { const a=pt(Math.max(0,t-0.01)), b=pt(Math.min(1,t+0.01)); return Math.atan2(b[0]-a[0], a[1]-b[1]); };
  let caule = `<path d="M${c[0]}C${c[1]} ${c[2]} ${c[3]}" fill="none" stroke="url(#caule)" stroke-width="5" stroke-linecap="round"/>`;
  let folhas = '', vagens = '';
  const foliolo = (bx,by,a,L,W) => { const ex=bx+Math.sin(a)*L, ey=by-Math.cos(a)*L, px=Math.cos(a)*W, py=Math.sin(a)*W;
    const m1x=bx+Math.sin(a)*L*0.45, m1y=by-Math.cos(a)*L*0.45;
    return `<path d="M${bx} ${by}C${m1x+px} ${m1y+py} ${ex+px*0.35} ${ey+py*0.35} ${ex} ${ey}C${ex-px*0.35} ${ey-py*0.35} ${m1x-px} ${m1y-py} ${bx} ${by}Z" fill="url(#folhaOuro)"/>
      <path d="M${bx} ${by}L${ex} ${ey}" stroke="#8E6A2E" stroke-width="1.3" stroke-opacity=".8"/>
      ${[0.3,0.5,0.7].map(f=>{const vx=bx+Math.sin(a)*L*f, vy=by-Math.cos(a)*L*f; return [-1,1].map(l=>`<path d="M${vx} ${vy}l${(Math.sin(a)*L*0.12+l*px*0.55).toFixed(1)} ${(-Math.cos(a)*L*0.12+l*py*0.55).toFixed(1)}" stroke="#8E6A2E" stroke-width=".9" stroke-opacity=".6"/>`).join('');}).join('')}`; };
  const trifolio = (t, lado, tam) => {
    const [nx,ny] = pt(t), a0 = ang(t) + lado*0.95, pl = tam*0.75;
    const bx = nx + Math.sin(a0)*pl, by = ny - Math.cos(a0)*pl;
    return `<path d="M${nx} ${ny}Q${nx+Math.sin(a0-lado*0.3)*pl*0.6} ${ny-Math.cos(a0-lado*0.3)*pl*0.6} ${bx} ${by}" fill="none" stroke="url(#caule)" stroke-width="3"/>` +
      foliolo(bx,by,a0,tam*1.1,tam*0.3) + foliolo(bx,by,a0-0.85,tam*0.85,tam*0.26) + foliolo(bx,by,a0+0.85,tam*0.85,tam*0.26);
  };
  const vagem = (bx,by,a,L) => { // vagem com 3 grãos marcados
    const ex=bx+Math.sin(a)*L, ey=by-Math.cos(a)*L, w=L*0.17, px=Math.cos(a)*w, py=Math.sin(a)*w;
    let h = `<path d="M${bx} ${by}Q${(bx+ex)/2+px*1.6} ${(by+ey)/2+py*1.6} ${ex} ${ey}Q${(bx+ex)/2-px*1.3} ${(by+ey)/2-py*1.3} ${bx} ${by}Z" fill="#B8893F" stroke="#F3DCA0" stroke-width="1.6"/>`;
    [0.28,0.5,0.72].forEach(f=>{ h += `<circle cx="${bx+(ex-bx)*f+px*0.2}" cy="${by+(ey-by)*f+py*0.2}" r="${w*0.6}" fill="#EBD08F"/>`; });
    return h;
  };
  [[0.18,1,70],[0.3,-1,78],[0.44,1,74],[0.58,-1,66],[0.72,1,56],[0.85,-1,44]].forEach(([t,l,tam])=>{ folhas += trifolio(t,l,tam); });
  // folíolo da ponta
  const [tx,ty]=pt(1); folhas += foliolo(tx,ty,ang(1),40,16) + foliolo(tx,ty,ang(1)-0.9,30,12) + foliolo(tx,ty,ang(1)+0.9,30,12);
  // cachos de vagens nos nós
  [[0.24,-1],[0.37,1],[0.51,-1],[0.65,1]].forEach(([t,l])=>{ const [nx,ny]=pt(t), a=ang(t);
    [-0.32,0,0.32].forEach((d,k)=>{ vagens += vagem(nx+l*4,ny+3,Math.PI - l*0.55 + d,58-k*4); }); });
  return caule + folhas + vagens;
}
// ---------- peça principal (emblema com nome) 1200 x 820 ----------
export function emblema(tema, comNome=true, semFundo=false){
  const W=1200, H=comNome?860:700, s=1.36, ox=600-205*s, oy=40;
  const Q = (x,y) => [ox + x*s, oy + y*s];
  let h = semFundo ? '' : fundo(W,H);
  h += `<path d="M430 22H770" stroke="${OURO}" stroke-width="1.4" opacity=".7"/>`;
  h += mapa(ox, oy, s);
  const ic = (k,x,y,t) => { const [a,b]=Q(x,y); return icone(k,a,b,t); };
  h += ic('trator',112,92,112) + ic('milho',212,162,124) + ic('folha',285,215,112) + ic('silo',224,302,96) + ic('boi',72,262,116);
  // cana à esquerda
  h += `<g filter="url(#sombra)">` + cana(415,700,-24,9,50,13,11) + cana(440,702,-14,10,50,14,23) + cana(392,698,-34,8,48,12,5) + `</g>`;
  // eucalipto e flor à direita
  h += `<g filter="url(#sombra)">` + soja(790,700) + `</g>`;
  if(comNome){
    h += `<path d="M260 700H560M640 700H940" stroke="${OURO}" stroke-width="1.4" opacity=".7"/><path d="M600 692l8 8-8 8-8-8z" fill="${OURO}"/>`;
    h += nome(600, 792, 96, '#F4EBD6', OURO);
    h += `<text x="600" y="836" text-anchor="middle" font-family="IN" font-weight="500" font-size="26" fill="${OURO}" letter-spacing="6">INTELIGÊNCIA A SERVIÇO DO AGRO</text>`;
  } else h += `<path d="M260 680H560M640 680H940" stroke="${OURO}" stroke-width="1.4" opacity=".7"/><path d="M600 672l8 8-8 8-8-8z" fill="${OURO}"/>`;
  return {w:W,h:H,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${DEFS(tema)}${h}</svg>`};
}
// ---------- marca horizontal (barra do topo) ----------
export function horizontal(tema, semFundo=false){
  const W=952, H=240, s=0.52, ox=20, oy=12;
  let h = (semFundo ? '' : fundo(W,H)) + mapa(ox, oy, s, {nos:['a','b','c','d','e','f','g'], lig:[['a','b'],['b','c'],['c','d'],['d','e'],['b','f'],['f','g'],['g','e']], r:3.4});
  h += nome(250+238*1.04, 138, 104, '#F4EBD6', OURO);
  h += `<text x="254" y="190" font-family="IN" font-weight="500" font-size="27" fill="${OURO}" letter-spacing="4.4">INTELIGÊNCIA A SERVIÇO DO AGRO</text>`;
  return {w:W,h:H,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${DEFS(tema)}${h}</svg>`};
}
// ---------- ícone do app (quadrado) ----------
export function iconeApp(tema, margem=0){
  const W=512, s=(1-margem*2)*0.92, ox=256-200*s, oy=256-200*s+6;
  let h = fundo(W,W) + mapa(ox, oy, s, {semRede:true, traco:5});
  h += icone('folha', ox+222*s, oy+168*s, 190*s, 7);
  return {w:W,h:W,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">${DEFS(tema,false)}${h}</svg>`};
}
if(process.argv[2]==='prev'){
  for(const t of ['verde','marinho']){
    for(const [n,fn] of [['emblema',()=>emblema(TEMAS[t])],['horizontal',()=>horizontal(TEMAS[t])],['icone',()=>iconeApp(TEMAS[t])]])
      fs.writeFileSync(`out-${n}-${t}.svg`, fn().svg);
  }
}

if(process.argv[2]==='app'){
  const T=TEMAS.verde; fs.mkdirSync('app',{recursive:true});
  fs.writeFileSync('app/marca.svg', emblema(T,true,true).svg);
  fs.writeFileSync('app/marca-topo.svg', horizontal(T,true).svg);
  fs.writeFileSync('app/icone.svg', iconeApp(T).svg);
  fs.writeFileSync('app/icone-maskable.svg', iconeApp(T,0.1).svg);
}
