// Cópia guardada do jogo: abre rápido na 2ª visita e funciona sem internet.
// A página e o versoes.json (lista de cada arquivo com a impressão digital dele, feita na publicação) vêm sempre da rede: atualização do site chega na hora.
// Cada arquivo é guardado pela impressão digital, e cada aba usa só a lista com que abriu. Se sai publicação nova no meio da visita, o arquivo que a aba velha ainda não tinha é recusado (409) e ela é avisada para recarregar no saguão (guarda.js).
// Falha ao guardar (aparelho cheio) nunca pode impedir o jogo de abrir: o que veio da rede é sempre entregue.
// SAÍDA DE EMERGÊNCIA: sem versoes.json no site (404), ou com {"desliga":true} nele, tudo o que foi guardado é apagado e volta o modo antigo (rede primeiro). Ver docs/publicacao.md.
const VELHO = 'defenda-o-castelo', ARQ = 'castelo-arquivos', META = 'castelo-meta', LETRAS = 'castelo-letras';
const RAIZ = new URL('./', self.location).href, PACIENCIA = 4000, PRESSA = 800;   // ms esperando a rede responder a página antes de abrir a última publicação guardada inteira; PRESSA: o mesmo para a página do robô, que só pergunta se saiu outra. A partida entre pessoas espera a PACIENCIA: versão velha contra nova não joga, e sem internet ela não existe
const caminho = url => { const u = url.split(/[?#]/)[0]; return u.startsWith(RAIZ) ? decodeURI(u.slice(RAIZ.length)) || 'index.html' : null; };
const chave = h => RAIZ + '_h/' + h, meta = n => RAIZ + '_m/' + n;
const digital = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
const le = async n => { if (!await caches.has(META)) return null; const r = await (await caches.open(META)).match(meta(n)); return r ? r.text() : null; };
const grava = async (n, x) => (await caches.open(META)).put(meta(n), new Response(x)), tenta = f => Promise.resolve().then(f).catch(() => null);
const novas = new Map();   // publicações vistas há pouco: a faxina de outra aba não pode levar a que está chegando

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); tenta(completaLetras); });   // as letras ficam fora do waitUntil: com a rede lenta, segurar aqui atrasaria a página
// até 31/12 as letras vinham do Google e o sw.js de então não as conhecia: ao adiantar a publicação nova, ele a dá como inteira sem baixar as letras dela. O novo, ao assumir, busca o que falta
async function completaLetras() { for (const n of ['inteira', 'atual']) { const v = await le(n), t = v && await le('lista-' + v); if (!t) continue; const M = JSON.parse(t); for (const p in M.f) if (p.endsWith('.woff2')) await pega(M, p); } }

// ---- modo antigo: rede primeiro, cópia só sem conexão. Vale para o que não está na lista e para quando não há lista ----
// confere: a aba abriu sem lista (publicação chegando ou saída de emergência); aí nem o cache do navegador vale sem perguntar ao site
async function legado(r, confere) {
  try { const res = await (confere ? fetch(r, { cache:'no-cache' }) : fetch(r)); if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(VELHO).then(k => k.put(r, c)).catch(() => {}); } return res; }
  catch (x) { return await caches.match(r, { ignoreSearch:r.mode === 'navigate' }) || await daInteira(caminho(r.url)).catch(() => null) || Response.error(); } }
// sem internet numa aba que abriu antes de existir cópia (a 1ª visita): o que o guarda.js já deixou no aparelho serve
async function daInteira(p) { const v = p && (await le('inteira') || await le('atual')), t = v && await le('lista-' + v), h = t && JSON.parse(t).f[p]; return h ? (await caches.open(ARQ)).match(chave(h)) : null; }
const limpa = () => Promise.all([ARQ, META].map(n => tenta(() => caches.delete(n)))).then(() => { donos.clear(); novas.clear(); });

// ---- a publicação que está no ar: página e lista que combinam. null: não combinam (publicação no meio do caminho); 'desliga': saída de emergência ----
// a página fora do ar (o site todo em 404) não é saída de emergência
const pedeNoAr = () => Promise.all(['', 'versoes.json'].map(n => fetch(RAIZ + n, { cache:'no-cache' })));
async function noAr([pag, lis]) { if (!pag.ok) return { pag }; if (lis.status === 404) return { desliga:true, pag }; if (!lis.ok) return { pag };
  const M = await lis.json().catch(() => null); if (!M) return { pag }; if (M.desliga) return { desliga:true, pag };
  const corpo = await pag.clone().arrayBuffer(); if (await digital(corpo) !== M.f['index.html']) return { pag };
  novas.set(M.v, M); await tenta(async () => { await Promise.all([grava('lista-' + M.v, JSON.stringify(M)), grava('pagina-' + M.v, corpo)]); await grava('atual', M.v); }); return { pag, M }; }
// de que publicação é cada aba (a memória do sw some quando ele dorme; por isso fica guardado também)
const donos = new Map(), SOLTA = {};
async function marca(id, M) { if (!id) return; donos.set(id, M); await tenta(() => grava('aba-' + id, M.v)); }
async function dono(id) { if (!id) return null; if (donos.has(id)) return donos.get(id); const v = await le('aba-' + id), t = v && await le('lista-' + v), M = t ? JSON.parse(t) : null; donos.set(id, M); return M; }

async function pagina(e) { const id = e.resultingClientId; let cansou;
  const guardada = async () => { const v = await le('inteira') || await le('atual'), h = v && await le('pagina-' + v), t = v && await le('lista-' + v); if (!h || !t) return null;
    await marca(id, JSON.parse(t)); return new Response(h, { headers:{ 'content-type':'text/html; charset=utf-8' } }); };
  // a paciência conta só até o site começar a responder; a resposta que chega atrasada ainda vale para a saída de emergência e fica pronta para a próxima vez
  const cabeca = pedeNoAr(), rede = cabeca.then(noAr); e.waitUntil(rede.then(R => R.desliga && limpa()).catch(() => {}));
  try { const veio = await Promise.race([cabeca, new Promise(ok => { cansou = setTimeout(ok, PACIENCIA, null); })]); clearTimeout(cansou);
    if (!veio) { const g = await tenta(async () => await le('inteira') && await guardada()); if (g) return g; }
    const { M, pag, desliga } = await rede; if (desliga) await limpa(); else if (M) await marca(id, M); else if (!pag.ok) { const g = await tenta(guardada); if (g) return g; }
    if (!M) donos.set(id, SOLTA); if (!M && pag.ok) { const c = pag.clone(); e.waitUntil(caches.open(VELHO).then(k => k.put(RAIZ, c)).catch(() => {})); }
    return pag; }
  catch (x) { clearTimeout(cansou); return await tenta(guardada) || await tenta(() => caches.match(e.request, { ignoreSearch:true })) || Response.error(); } }

const TIPO = r => ({ headers:{ 'content-type':r.headers.get('content-type') || 'application/octet-stream' } });
async function guarda(h, corpo, r) { await (await caches.open(ARQ)).put(chave(h), new Response(corpo, TIPO(r))); }
// da cópia antiga (jogador que vem do sw.js de antes de 29/12): serve se for exatamente o mesmo arquivo, e poupa baixar de novo
async function daVelha(p, h) { if (!await caches.has(VELHO)) return null; const r = await (await caches.open(VELHO)).match(RAIZ + p, { ignoreSearch:true }); if (!r || !r.ok) return null;
  const c = await r.arrayBuffer(); if (await digital(c) !== h) return null; await tenta(() => guarda(h, c, r)); return new Response(c, TIPO(r)); }
// o arquivo não bate: saiu publicação nova, ou é só uma cópia velha no meio do caminho (aí serve sem guardar)? Pergunta ao site, no máximo a cada 10 s
let visto = { t:-1e9, v:null }; async function saiuNova(v, emergencia) { if (Date.now() - visto.t > 10000) visto = { t:Date.now(), v:await tenta(async () => { const r = await fetch(RAIZ + 'versoes.json', { cache:'no-cache' }); return r.ok ? (await r.json()).v || 'desliga' : r.status === 404 ? 'desliga' : null; }) }; return !!visto.v && visto.v !== v && (emergencia || visto.v !== 'desliga'); }
async function arquivo(e, p) { const r = e.request, M = await dono(e.clientId), h = M && M !== SOLTA && M.f[p]; if (!h) return legado(r, M === SOLTA);
  const tem = await (await caches.open(ARQ)).match(chave(h)) || await daVelha(p, h); if (tem) return tem;
  const res = await fetch(RAIZ + encodeURI(p) + '?h=' + h, { signal:r.signal }); if (!res.ok) return res;   // o rede.js tenta de novo
  const c = await res.arrayBuffer(); if (await digital(c) === h) e.waitUntil(tenta(() => guarda(h, c, res)));
  else if (await saiuNova(M.v)) { const a = await self.clients.get(e.clientId); if (a) a.postMessage({ castelo:'nova' }); return new Response('', { status:409 }); }   // não bate porque saiu publicação nova: não mistura
  return new Response(c, TIPO(res)); }

// ---- as páginas da partida, contra o robô (robo/) e entre pessoas (online/), abertas num quadro por cima do jogo: usam a mesma lista e a mesma arte guardada ----
// só entra na lista a página que é mesmo desta publicação; se não for (saiu outra no meio da visita), vem da rede sem misturar com o que está guardado
async function dentro(e, p) { const r = e.request, id = e.resultingClientId, v = await le('atual'), t = v && await le('lista-' + v), M = t && JSON.parse(t), h = M && M.f[p]; if (!h) return legado(r);
  if (await Promise.race([saiuNova(v, true), new Promise(ok => setTimeout(ok, p.startsWith('online/') ? PACIENCIA : PRESSA, false))])) { donos.set(id, SOLTA); return legado(r, true); }   // já há publicação nova: melhor tudo dela do que descobrir no meio da carga
  const tem = await (await caches.open(ARQ)).match(chave(h)); if (tem) { await marca(id, M); return tem; }
  const res = await fetch(RAIZ + encodeURI(p) + '?h=' + h, { signal:r.signal }); if (!res.ok) return res; const c = await res.arrayBuffer();
  if (await digital(c) === h) { await marca(id, M); e.waitUntil(tenta(() => guarda(h, c, res))); return new Response(c, TIPO(res)); }
  donos.set(id, SOLTA); return legado(r, true); }

self.addEventListener('fetch', e => { const r = e.request; if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  const p = caminho(r.url), volta = f => e.respondWith(f.catch(x => { if (r.signal.aborted) throw x; return legado(r); }));   // qualquer erro daqui cai no modo antigo
  if (r.mode === 'navigate') { if (p === 'index.html') e.respondWith(pagina(e)); else if (p && /^(robo|online)\//.test(p)) volta(dentro(e, p.replace(/\/$/, '/index.html'))); else e.respondWith(legado(r)); return; }
  if (p === 'versoes.json') return;
  // as letras do Google: só quem ainda abre uma publicação de antes de 01/01 (guardada no aparelho) pede; sem estas duas linhas ela ficaria sem letra quando não há internet
  if (r.url.startsWith('https://fonts.gstatic.com/')) { volta(caches.open(LETRAS).then(async k => await k.match(r.url) || fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const c = x.clone(); tenta(() => k.put(r.url, c)); } return x; }))); return; }   // o endereço da letra muda quando ela muda
  if (r.url.startsWith('https://fonts.googleapis.com/')) { e.respondWith(fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const c = x.clone(); tenta(async () => (await caches.open(LETRAS)).put(r.url, c)); } return x; }).catch(async () => await caches.match(r.url) || Response.error())); return; }   // a folha que diz onde estão as letras
  if (p == null || r.headers.has('range')) { e.respondWith(legado(r)); return; }
  volta(arquivo(e, p)); });

// ---- guardar o resto atrás do jogo, sem abrir nada na memória da página (guarda.js pede aos poucos) ----
async function pega(M, p, url, poupa) { const h = M.f[p]; if (!h) return true; const k = await caches.open(ARQ); if (await k.match(chave(h)) || await daVelha(p, h)) return true;
  for (const [u, op] of [...url ? [[url, poupa ? { cache:'only-if-cached', mode:'same-origin' } : { cache:'force-cache' }]] : [], ...poupa ? [] : [[RAIZ + encodeURI(p) + '?h=' + h, { priority:'low' }]]]) try { const r = await fetch(u, op); if (!r.ok) continue;   // url: o que a página já baixou nesta visita sai do navegador, sem gastar internet. poupa: só isso, nunca a rede
    const c = await r.arrayBuffer(); if (await digital(c) === h) { await guarda(h, c, r); return true; } } catch (x) {}
  return false; }
// poupa: só a faxina, porque esta não está inteira no aparelho. Senão, tudo guardado: esta passa a ser a publicação que abre sem internet, e sai o que nenhuma aba usa mais
async function inteira(M, poupa) { if (!poupa && await le('inteira') !== await le('atual')) await grava('inteira', M.v); const vivas = new Set([...(await self.clients.matchAll({ includeUncontrolled:true })).map(c => c.id), ...donos.keys()]), k = await caches.open(META), usa = new Set([M.v, await le('atual'), await le('inteira'), ...novas.keys()]);
  const nomes = (await k.keys()).map(r => r.url.slice(meta('').length)); for (const n of nomes) if (n.startsWith('aba-')) { if (vivas.has(n.slice(4))) usa.add(await le(n)); else await k.delete(meta(n)); }
  const quer = new Set([...novas.values()].flatMap(N => Object.values(N.f)).map(chave)); for (const n of nomes) { const m = n.match(/^(lista|pagina)-(.+)$/); if (!m) continue; if (!usa.has(m[2])) await k.delete(meta(n)); else if (m[1] === 'lista') for (const h of Object.values(JSON.parse(await le(n)).f)) quer.add(chave(h)); }
  const a = await caches.open(ARQ); for (const r of await a.keys()) if (!quer.has(r.url)) await a.delete(r); novas.clear(); novas.set(M.v, M);
  if (!poupa && await caches.has(VELHO)) { for (const r of await (await caches.open(VELHO)).keys()) { const p = caminho(r.url), h = p && M.f[p]; if (h && !await a.match(chave(h))) await tenta(() => daVelha(p, h)); } await caches.delete(VELHO); } }   // os outros mapas que a pessoa já jogou vêm junto, antes de a cópia antiga sair
// a aba abriu com a publicação anterior porque o site demorou a responder: baixa atrás do jogo o que mudou, e a próxima visita já abre a nova. Sem isto, quem sempre espera mais que a PACIENCIA ficaria preso na velha
async function adiantaNova(M) { const v = await le('atual'), t = v && v !== M.v && v !== await le('inteira') && await le('lista-' + v); if (!t) return; const N = JSON.parse(t), k = await caches.open(ARQ);
  for (const p in N.f) { if (p === 'index.html') continue; if (M.f[p] ? !await k.match(chave(M.f[p])) : !/\.(js|json|css|woff2)$/.test(p)) continue;   /* arte de mapa que este aparelho não tem continua vindo na hora em que for usada */ if (!await pega(N, p)) return; }
  if (await le('atual') === v) await grava('inteira', v); }
self.addEventListener('message', e => { const d = e.data || {}, porta = e.ports[0]; if (!porta) return;
  e.waitUntil((async () => { let M = await dono(e.source.id); if (!M || M === SOLTA) { const v = d.v, t = v && await le('lista-' + v); M = t ? JSON.parse(t) : (await noAr(await pedeNoAr())).M; }   // 1ª visita: a página abriu antes de existir cópia
    if (!M) return porta.postMessage({ nada:true });
    if (d.fim) { await inteira(M, d.poupa); porta.postMessage({ v:M.v, fim:true }); if (!d.poupa) await tenta(() => adiantaNova(M)); return; }
    if (d.letras) await tenta(async () => { const k = await caches.open(LETRAS); for (const u of d.letras) if (!await k.match(u)) { const r = await fetch(u); if (r.ok) await k.put(u, r); } });   // só as páginas de antes de 01/01 mandam isto: as letras delas desciam do Google antes de o sw existir
    let faltou = 0; for (const [p, url] of d.leva || []) if (!await pega(M, p, url, d.poupa)) faltou++; porta.postMessage({ v:M.v, faltou }); })().catch(() => porta.postMessage({ nada:true }))); });
