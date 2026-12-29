// =====================================================================
// /api/clima?lat=&lng=&de=ANO — histórico diário do clima (NASA POWER, CC BY 4.0)
// Chuva, temperatura e umidade desde `de` até ontem. O ponto é levado para a
// grade da fonte (0,5° × 0,625°, uns 50 km): fazendas vizinhas usam a mesma
// resposta, que fica 12 horas no cache. O corpo passa direto, sem ler aqui, porque
// é grande para o tempo de processamento do plano grátis: quem resume é o app.
// Não guarda nem registra a localização de quem pede.
// =====================================================================
const PARAMS = 'PRECTOTCORR,T2M,T2M_MAX,T2M_MIN,RH2M';
export const grade = (lat, lng) => [Math.round(lat / 0.5) * 0.5, Math.round(lng / 0.625) * 0.625];

export async function clima(url, ctx){
  const erro = (t, status) => new Response(JSON.stringify({erro:t}), {status, headers:{'content-type':'application/json; charset=utf-8', 'cache-control':'no-store'}});
  const lat = parseFloat(url.searchParams.get('lat')), lng = parseFloat(url.searchParams.get('lng')), hoje = new Date(), ano = hoje.getUTCFullYear();
  if(!(lat >= -34 && lat <= 6 && lng >= -74 && lng <= -34)) return erro('Localização fora do Brasil', 400);
  const de = Math.min(ano, Math.max(1991, parseInt(url.searchParams.get('de')) || 1991)), [la, lo] = grade(lat, lng);
  const ate = new Date(hoje.getTime() - 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const u = 'https://power.larc.nasa.gov/api/temporal/daily/point?parameters=' + PARAMS + '&community=AG&longitude=' + lo + '&latitude=' + la + '&start=' + de + '0101&end=' + (ate < de + '0101' ? de + '0101' : ate) + '&format=JSON';
  try{
    let g = null; try{ g = await caches.default.match(u); }catch(e){}
    if(g) return g;
    const r = await fetch(u, {signal:AbortSignal.timeout(45000)});
    if(!r.ok) return erro('A fonte do clima não respondeu', 502);
    const resp = new Response(r.body, {headers:{'content-type':'application/json; charset=utf-8', 'cache-control':'public, max-age=43200'}});
    if(ctx && ctx.waitUntil) try{ ctx.waitUntil(caches.default.put(u, resp.clone()).catch(() => {})); }catch(e){}
    return resp;
  }catch(e){ return erro('A fonte do clima não respondeu', 504); }
}
