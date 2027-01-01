// Medição de uso do Cerco Encantado: anônima, sem cookie. Igual em site/medir.js e mvp/medir.js (ferramentas/testar-medicao.mjs confere).
// Só envia em cercoencantado.com.br. Quem não quer: ?medir=nao (fica guardado no aparelho) ou o "não rastrear" do navegador. Teste: ?medir=teste
(() => { try {
const URL_E = 'https://dados.cercoencantado.com.br/e';
const Q = new URLSearchParams(location.search), M = Q.get('medir');
const le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
// Aparelho do time: ?time=sim (uma vez; fica guardado no aparelho) marca as visitas dele como teste, para saírem da conta do público; ?time=nao desfaz. No app instalado, que não recebe endereço: 5 toques em "Privacidade" nas Configurações do jogo
{ const t = Q.get('time'); if (t === 'sim') poe('cerco-time', '1'); else if (t === 'nao') { try { localStorage.removeItem('cerco-time'); } catch (e) {} } }
if (M === 'nao') poe('cerco-medir', 'nao'); else if (M === 'sim') { try { localStorage.removeItem('cerco-medir'); } catch (e) {} }
if (le('cerco-medir') === 'nao' || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
const ss = (k, faz) => { try { let v = sessionStorage.getItem(k); if (v == null) sessionStorage.setItem(k, v = faz()); return v; } catch (e) { return faz(); } };
if (M === 'teste') { try { sessionStorage.setItem('cerco-teste', '1'); } catch (e) {} } const TESTE = ss('cerco-teste', () => M === 'teste' ? '1' : '0') === '1';   // vale para a aba inteira, do site ao jogo
if (window.Capacitor || !TESTE && (location.hostname !== 'cercoencantado.com.br' || navigator.webdriver)) return;
if (!TESTE && /bot|crawl|spider|headless|lighthouse|pagespeed|preview|monitor|scan|python|curl|wget|http/i.test(navigator.userAgent)) return;   // robô que se apresenta pelo nome: nada sai

// visita: um número sorteado que some ao fechar a aba; "de": de onde a pessoa veio; "volta": dias desde a primeira vez neste aparelho
const S_ID = ss('cerco-visita', () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''));
const U = navigator.userAgent, NAV = /Instagram/.test(U) ? 'instagram' : /BytedanceWebview|musical_ly|TikTok/i.test(U) ? 'tiktok' : /FBAN|FBAV|FB_IAB/.test(U) ? 'facebook' : /WhatsApp/.test(U) ? 'whatsapp' : /Edg/.test(U) ? 'edge' : /OPR|Opera/.test(U) ? 'opera' : /SamsungBrowser/.test(U) ? 'samsung' : /Firefox|FxiOS/.test(U) ? 'firefox' : /Chrome|CriOS/.test(U) ? 'chrome' : /Safari/.test(U) ? 'safari' : 'outro';
const AP = /iPhone|iPod/.test(U) ? 'iphone' : /iPad/.test(U) || /Macintosh/.test(U) && navigator.maxTouchPoints > 1 ? 'ipad' : /Android/.test(U) ? 'android' : 'computador';
const DE = ss('cerco-de', () => { const d = (Q.get('de') || Q.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30); if (d) return d;
  if (matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone) return 'icone';
  let h = ''; try { h = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {} const rede = ['instagram','tiktok','facebook','whatsapp','google'].find(r => new RegExp('(^|\\.)' + r + '\\.').test(h)); if (rede) return rede; return h && h !== location.hostname ? h.slice(0, 40) : ['instagram','tiktok','facebook','whatsapp'].includes(NAV) ? NAV : 'direto'; });
const hoje = Math.floor((Date.now() - new Date().getTimezoneOffset()*6e4)/864e5); let p1 = +le('cerco-dia1'); if (!p1) { poe('cerco-dia1', p1 = hoje); poe('cerco-de1', DE); }   // cerco-de1: só o nome da primeira origem (ex.: amigo1), para saber o que trouxe quem volta outro dia
const JOGO = /\/jogar(\/|$)/.test(location.pathname) || !!document.getElementById('carga');   // #carga: a tela de carregando do jogo

// Robô óbvio não conta. No computador a visita só sai depois de um gesto de verdade (mexer o mouse, clicar, tecla, roda ou toque): robô que só abre a página, ou rola por programa, não faz nenhum.
// Até o gesto, tudo espera na fila (nada se perde de quem é gente); sem gesto até fechar, nada sai. No celular vale como antes: abrir e não tocar é justamente o que se quer contar.
let gente = AP !== 'computador';   // vale por página, e nada é guardado no aparelho por causa disto
if (!gente) { const G = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'], viu = e => { if (!e.isTrusted) return; gente = true; for (const g of G) removeEventListener(g, viu, true); if (fila.length && !relogio) relogio = setTimeout(manda, 1000); };
  for (const g of G) addEventListener(g, viu, { capture:true, passive:true }); }
let fila = [], relogio = 0, total = 0, saindo = false; const t0 = performance.now();
function manda() { clearTimeout(relogio); relogio = 0; if (le('cerco-medir') === 'nao') fila = [];   // desligou com a página aberta (privacidade.js): nada mais sai
  if (!gente) { if (fila.length > 300) fila.length = 300; return; }
  while (fila.length) { const L = [], agora = performance.now(); let peso = 0;   // lotes de até 40 eventos e 12 mil letras (o coletor recusa o lote inteiro acima de 16 mil)
    while (fila.length && L.length < 40 && (peso += (fila[0].a || '').length + 60) < 12000) L.push(fila.shift());
    const c = JSON.stringify({ s:S_ID, onde:JOGO ? 'jogo' : 'site', de:DE, ap:AP, nav:NAV, volta:Math.max(0, hoje - p1), teste:TESTE || le('cerco-time') === '1' ? 1 : 0, e:L.map(x => ({ n:x.n, a:x.a, v:x.v, d:Math.round(agora - x.t) })) });
    try { if (navigator.sendBeacon && navigator.sendBeacon(URL_E, c)) continue; } catch (e) {}
    try { fetch(URL_E, { method:'POST', body:c, keepalive:true }).catch(() => {}); } catch (e) {} } }
function ev(n, a, v) { if (total++ > 300 && !['saida','fim','partida','onda','desafio','resumo','online'].includes(n)) return; fila.push({ n, a:a == null ? undefined : String(a).slice(0, n === 'resumo' ? 600 : n === 'erro' ? 160 : 60), v:Number.isFinite(v) ? Math.round(v*10)/10 : undefined, t:performance.now() });
  if (document.visibilityState === 'hidden' && !saindo) manda();   // com a página escondida não há depois: o iPhone pode fechar o app sem avisar (o que a partida online conta ao sumir chega aqui um instante depois)
  else if (!relogio) relogio = setTimeout(manda, 4000); }
const espera = window.medir && window.medir.fila || []; window.medir = ev;   // no jogo, o que aconteceu antes de este arquivo chegar espera nesta fila

// tempo com a página à vista: cada saída leva só o trecho novo; somar por visita
let visivel = document.visibilityState === 'visible' ? performance.now() : 0, soma = 0, mandado = 0;
const segundos = () => (soma + (visivel ? performance.now() - visivel : 0))/1000;
const fecha = () => { saindo = true; try { if (visivel) { soma += performance.now() - visivel; visivel = 0; } const novo = segundos() - mandado; if (novo >= .1) { mandado += novo; ev('saida', JOGO ? estado() : maisFundo + '%', novo); } if (JOGO) esperando(); } catch (e) {} saindo = false; manda(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { visivel = visivel || performance.now(); avisou = false; } else fecha(); });
addEventListener('pagehide', fecha); addEventListener('pageshow', () => { if (document.visibilityState === 'visible') visivel = visivel || performance.now(); });
let maisFundo = 0, erros = 0, avisou = false, esperando = () => {};
addEventListener('error', e => { if (e.message && erros++ < 3) ev('erro', e.message + ' @' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + (e.lineno || 0)); });
const instalado = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone;
ev('pagina', instalado ? 'icone' : location.pathname, innerWidth);
{ const d1 = le('cerco-de1'); if (d1 && d1 !== DE && !ss('cerco-primeira', () => '')) { try { sessionStorage.setItem('cerco-primeira', '1'); } catch (e) {} ev('primeira', d1); } }
// "Quem volta", sem identificar ninguém: três marcas de sim ou não que o próprio aparelho calcula, uma vez por visita. Nenhum número que ligue duas visitas sai daqui.
// LIGADO em 31/12 com o ok do Hugo, a frase na política de privacidade e o coletor aceitando 'marca'. Guarda no aparelho só o dia da última visita.
const MARCAS = true;   // ?medir=teste&marcas=1: só para o teste automático
if (MARCAS && !ss('cerco-marca', () => '')) { try { sessionStorage.setItem('cerco-marca', '1'); } catch (e) {} const ult = +le('cerco-dia-ult'); if (ult !== hoje) poe('cerco-dia-ult', hoje); let np = 0; try { np = +JSON.parse(le('spellguard-partidas')) || 0; } catch (e) {}
  ev('marca', (ult === hoje ? 'mesmo-dia' : 'novo-dia') + (np ? ' ja-jogou' : ' nunca-jogou') + ' p' + (np < 1 ? '0' : np < 2 ? '1' : np < 6 ? '2a5' : '6mais')); }   // primeira visita do dia neste aparelho? já jogou antes? quantas partidas, em faixas
for (const x of espera) ev(...x);

let estado = () => '';
if (JOGO) {   // olha o estado do jogo uma vez por segundo, sem tocar nele. UI e S são do index.html
  // em pé ou deitado ao abrir, e quando girou (o jogo só se joga deitado)
  const DEITA = matchMedia('(orientation:landscape)'), pos = () => DEITA.matches ? 'deitado' : 'em pé'; let giros = 0; ev('posicao', pos());
  if (AP !== 'computador') DEITA.addEventListener?.('change', () => { if (giros++ < 4) ev('girou', pos(), performance.now()/1000); });
  // saiu com a tela de carregando na frente: em que pé ela estava. Quem volta e segue tem 'carregou' depois
  const largouCarga = () => { const c = document.getElementById('carga'), b = c && c.querySelector('[aria-valuenow]'); if (!c || avisou || window.__READY && c.classList.contains('fora')) return; avisou = true; ev('largou', (pronto ? 'entrando ' : 'abrindo ') + Math.round((b ? +b.getAttribute('aria-valuenow') || 0 : 0)/10)*10, performance.now()/1000); };
  // quadros por segundo: conta só com a partida andando à vista. 10 s seguidos abaixo de 25 viram um aviso, no máximo 3 por partida (o iPhone em economia de bateria fica em 30)
  let quadros = 0, tq = 0, lentos = 0, soma10 = 0, avisos = 0, contando = false, volta = false;   // volta: há um laço vivo (com a aba escondida ele só para depois; nunca dois ao mesmo tempo)
  const conta = () => { quadros++; if (volta = contando) requestAnimationFrame(conta); };
  const ritmo = (vale, onde) => { const t = performance.now(), dt = t - tq, q = quadros; tq = t; quadros = 0; if (!vale) { contando = false; lentos = soma10 = 0; return; } if (!contando) { contando = true; if (!volta) { volta = true; requestAnimationFrame(conta); } return; }
    const f = q*1000/dt; if (f >= 25 || dt > 3000) { lentos = soma10 = 0; return; } soma10 += f; if (++lentos === 10) { if (avisos++ < 3) ev('lento', onde, soma10/10); lentos = soma10 = 0; } };
  let tela = '', partida = null, onda = -1, inicio = 0, mapa = '', pronto = false, acabou = false, tique = performance.now();
  const le1 = () => { try { return { u:UI, s:S, m:typeof MAPA === 'string' ? MAPA : '' }; } catch (e) { return null; } };
  let jaTorres = null, jaCd = {}, jaLoja = null, jaChances = 0;
  const nomeT = k => { try { return TT[k].name || TT[k].nome || k; } catch (e) { return k; } }, nomeP = k => { try { return HAB[k].nome || k; } catch (e) { return k; } };
  const compras = () => { try { return { ...SAVE.get('loja', {}) }; } catch (e) { return {}; } };
  estado = () => tela + (tela === 'game' && partida && !acabou ? ' onda ' + (onda + 1) : '');
  // um resumo por partida (modo, resultado, onda, duração e torres por tipo), para achar o que está desbalanceado. T = construídas, U = melhorias, V = derrubadas pela pessoa
  // A partida não espera o fim para existir: a cada onda, e toda vez que a página some, sai um resumo parcial com r:'saiu' e o MESMO id. Quem lê fica com a última linha de cada (visita, id):
  // se a pessoa volta e termina, o resultado de verdade vem depois e vale; se o iPhone fecha o app sem avisar (ele não dispara pagehide), fica o 'saiu' com a onda em que ela estava.
  let R = null, retoma = null, jaOn = false;
  const modoOn = k => { k = String(k || '').replace('online_', ''); return ['dupla', 'horda', 'corrida', 'cerco'].includes(k) ? k : 'outro'; };
  const soma = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  const resumo = r => { if (!R) return; const d = R.s.desafioD && R.s.desafio ? R.s.desafioD : null;
    const j = JSON.stringify({ id:R.id, m:'off', c:R.s.duelo ? 'amigo' : 'solo', r, t:!d ? 'normal' : d.fase ? 'fase' : d.cerco ? 'cerco' : d.fds ? 'torneio' : 'desafio', mp:R.mapa, ch:d && d.cerco ? d.chefe : undefined, o:R.onda, T:R.T, U:R.U, V:R.V });
    if (j === R.foi) return; R.foi = j; ev('resumo', j, R.seg); };   // nada mudou desde o último envio: não repete. seg: segundos com a partida na tela
  const parcial = () => { if (R && !R.fim) resumo('saiu'); };
  const semFio = () => { try { sessionStorage.removeItem('cerco-med'); } catch (e) {} };
  const larga = () => { if (R) semFio(); parcial(); R = null; };
  esperando = () => { largouCarga(); try { olha(); } catch (e) {} parcial(); };   // a página vai sumir: confere o estado na hora (a partida pode ter acabado neste segundo) e manda o que há
  const olha = () => { const x = le1(); if (!x || !x.u || !x.s) return; const { u, s } = x;
    if (!pronto) { if (!window.__READY) return; pronto = true; ev('carregou', x.m, performance.now()/1000); }   // __READY: a barra de carga sumiu
    { const nt = u.screen === 'modos' && u.modosLado === 'online' ? 'modos online' : u.screen === 'rival' ? 'rival ' + modoOn(u.rival) : u.screen; if (nt !== tela) { tela = nt; ev('tela', tela); }   // só nomes fixos do jogo: o lado Online dos modos e o modo escolhido
      // modo que só tem o Robô (a Corrida) abre a partida direto, sem a tela do adversário: conta do mesmo jeito
      const on = typeof Online !== 'undefined' && Online.aberta(); if (on && !jaOn && !tela.startsWith('rival')) { const q = document.querySelector('#online iframe'), src = q ? q.src : '', k = Object.keys(Online.MODOS).find(k => !Online.MODOS[k].amigo && !Online.MODOS[k].agora && src.includes(Online.MODOS[k].robo)); if (k) ev('tela', 'rival ' + modoOn(k)); } jaOn = on; }
    if (u.screen === 'game' && s !== partida) { if (R && s.chances > 0) { R.s = s; R.fim = false; } else { larga(); retoma = null; if (s.retomada > 0) try { const m = JSON.parse(sessionStorage.getItem('cerco-med')); if (m && /^[a-z0-9]{1,8}$/.test(m.id)) retoma = m; } catch (e) {} if (!retoma) semFio(); const o = q => q && typeof q === 'object' ? { ...q } : {};
        // partida guardada que voltou depois de recarregar (index.html, "partida guardada"): é a MESMA partida. Continua o mesmo resumo (mesmo id, tempo e torres somados) e não conta outra "partida".
        // O fio fica no sessionStorage, que morre com a aba: se a pessoa volta noutra visita, é partida nova para a medição (nenhum número liga duas visitas)
        R = retoma ? { s, id:retoma.id, mapa:x.m, seg:+retoma.seg || 0, onda:s.wave + 1, T:o(retoma.T), U:o(retoma.U), V:o(retoma.V), fim:false } : { s, id:Math.random().toString(36).slice(2, 8), mapa:x.m, seg:0, onda:1, T:{}, U:{}, V:{}, fim:false }; }
      partida = s; jaTorres = retoma ? null : (s.towers || []).map(() => null);   /* as torres da partida retomada não foram construídas agora */ jaCd = {}; jaChances = s.chances || 0; onda = retoma && Number.isInteger(retoma.onda) ? retoma.onda : -1; acabou = false; inicio = segundos() - (retoma ? R.seg : 0); avisos = 0; mapa = x.m + (s.duelo ? ' com amigo' : ''); if (!retoma) ev('partida', mapa + (s.desafioD ? s.desafioD.fase ? ' fase ' + s.desafioD.fase : s.desafioD.fds ? ' evento' : ' desafio' : '')); retoma = null; }
    // o que a pessoa faz na partida: compara com o segundo anterior
    if (s === partida && u.screen === 'game') { const n = (s.towers || []).map(t => t && [t.type, (t.lvl || 0) + !!t.runa + !!t.n5, t.obra > 0 && !t.lvl]);   // nível 4 é a runa e nível 5 é o n5
      if ((s.chances || 0) !== jaChances) { jaChances = s.chances || 0; jaTorres = null; }   // continuou depois do portão cair: as torres voltam, não foram construídas de novo
      if (jaTorres && R) n.forEach((t, i) => { const v = jaTorres[i]; if (!t) { if (v) v[2] ? soma(R.T, v[0], -1) : soma(R.V, v[0]); } else if (!v) soma(R.T, t[0]); else if (t[0] !== v[0] || t[1] > v[1]) soma(R.U, t[0]); });   // obra nova que some foi cancelada, não derrubada
      if (jaTorres) n.forEach((t, i) => { const v = jaTorres[i]; if (t && (!v || t[0] !== v[0])) { ev('torre', nomeT(t[0]), s.wave + 1); if (!ss('cerco-torre1', () => '')) { try { sessionStorage.setItem('cerco-torre1', '1'); } catch (e) {} ev('torre1', nomeT(t[0]), performance.now()/1000); } } else if (t && t[1] > v[1]) ev('melhoria', nomeT(t[0]) + ' nível ' + (t[1] + 1), s.wave + 1); });
      jaTorres = n; for (const k in s.hab || {}) { const c = s.hab[k].cd; if (jaCd[k] != null && c > jaCd[k] + 2) ev('poder', nomeP(k), s.wave + 1); jaCd[k] = c; } }
    ritmo(s === partida && u.screen === 'game' && !s.paused && !s.end && document.visibilityState === 'visible', mapa + ' onda ' + (s.wave + 1));
    const naLoja = u.screen === 'loja' || u.screen === 'montar'; if (naLoja || jaLoja && u.screen !== 'game') { const l = compras(); if (jaLoja) for (const k in l) if (l[k] > (jaLoja[k] || 0)) ev('compra', k, l[k]); jaLoja = naLoja ? l : null; }
    { const t = performance.now(); if (R && s === partida && u.screen === 'game' && document.visibilityState === 'visible') R.seg += Math.min(2, (t - tique)/1000); tique = t; }
    if (R && s === partida && !s.end) { R.onda = s.wave + 1; const m = JSON.stringify({ id:R.id, seg:Math.round(R.seg/5)*5, onda, T:R.T, U:R.U, V:R.V }); if (m !== R.med) { R.med = m; try { sessionStorage.setItem('cerco-med', m); } catch (e) {} } }   // para o resumo continuar se a página for recarregada (só nesta aba)
    if (s === partida && s.wave !== onda && s.mode === 'wave') { onda = s.wave; ev('onda', mapa, onda + 1); parcial(); }
    if (s === partida && s.end && !acabou) { acabou = true; ev('fim', mapa + (s.end.won ? ' venceu' : '') + ' onda ' + (s.end.onda || s.wave + 1), segundos() - inicio); if (R) { semFio(); R.onda = s.end.onda || s.wave + 1; R.fim = true; resumo(s.duelo ? s.end.r > 0 ? 'venceu' : s.end.r ? 'perdeu' : 'empate' : s.end.won ? 'venceu' : 'perdeu'); } manda(); }
    else if (!s.end) acabou = false; };   // continuou a partida depois do portão cair
  setInterval(() => { try { olha(); } catch (e) {} }, 1000);
} else {
  const marcos = [25, 50, 75, 100], fundo = () => { const h = document.documentElement.scrollHeight - innerHeight, p = h > 0 ? Math.round(Math.min(1, scrollY/h)*100) : 100; if (p > maisFundo) maisFundo = p; while (marcos.length && maisFundo >= marcos[0] - 1) ev('rolagem', null, marcos.shift()); };
  let quadro = 0; addEventListener('scroll', () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; fundo(); }); }, { passive:true });
  const liga = () => { if (window.IntersectionObserver) { const o = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); ev('secao', e.target.id || (e.target.querySelector('h2') || {}).textContent || e.target.className.split(' ')[0]); } }), { rootMargin:'-35% 0px -35% 0px' }); document.querySelectorAll('header.capa, section').forEach(x => o.observe(x)); }
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('a,button,summary'); if (!b) return;
      const h = b.getAttribute('href') || '', nome = /\/jogar|jogar\//.test(h) ? 'jogar' : (b.dataset.medir || (b.textContent || '').trim().replace(/\s+/g, ' ') || b.getAttribute('aria-label') || h).slice(0, 40);
      const onde = b.closest('header.capa,section,footer,nav,header'); ev('clique', nome + ' @' + (onde ? onde.id || onde.className.split(' ')[0] || onde.tagName.toLowerCase() : 'pagina')); if (h && h[0] !== '#') manda(); }, true);
    const visto = new Set(); const v = (e, fim) => { const x = e.target; if (!x.controls && !fim) return; const k = (x.currentSrc || '').split('/').pop().split('?')[0] + (fim ? ' ate o fim' : ' tocou'); if (x.loop && fim || visto.has(k)) return; visto.add(k); ev('video', k); };
    document.addEventListener('play', e => v(e), true); document.addEventListener('ended', e => v(e, true), true); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', liga); else liga();
}
} catch (e) {} })();
