// online.js: os modos Online. Tem: as lâminas do lado Online da tela de modos (MODOS e a capa), a escolha do adversário, amigo ou robô (tela 'rival') e a camada de tela cheia onde a partida roda.
// A partida é uma página própria (online/ entre pessoas, robo/ contra o robô), aberta num quadro por cima do jogo: o endereço não muda, e nada dela mexe no que está salvo aqui. Só desce quando a pessoa escolhe jogar.
// Com a camada aberta o jogo dorme: não desenha, não toca e solta o canvas. A página do quadro avisa por postMessage: { duelo:'pronto' | 'sair' | 'ev' (medição) }.
// /jogar/?sala=CODIGO (link do amigo) abre direto na sala, sem montar o jogo (Online.direto).
// Divide o escopo global com o index.html e roda ANTES dele e de quase todos os .js (com sala no endereço, os outros nem rodam): no topo e em comeca(), nada de lá.
const Online = (() => {
const TEM = !window.Capacitor && window.parent === window && /(^|\.)cercoencantado\.com\.br$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) || /[?&]online=1/.test(location.search);   // só no site: o app das lojas e o artifact não têm a página da partida. ?online=1: testes de tela
// amigo: já dá para jogar por sala (o endereço leva modo=); agora: já existe a busca de adversário na hora; robo: a página do modo contra o robô, em robo/ (montada na publicação por frentes/pvp/ferramentas/pacote-robo.mjs). Ligar um modo novo é trocar o false aqui
const MODOS = TEM ? { online_horda:{ nome:'Horda', sub:'Uma horda contra a outra', arte:'campo', amigo:true, agora:true, robo:'bicho.html' }, online_cerco:{ nome:'Cerco', sub:'Um ataca, o outro defende', arte:'sertao', amigo:true, agora:true, robo:'cerco.html' }, online_corrida:{ nome:'Corrida', sub:'Ondas iguais para os dois', arte:'pantano', amigo:false, agora:false, robo:'corrida.html' } } : {};
const AMIGO = 'online/', ROBO = 'robo/', SALA = 'cerco-sala', DEMORA = 12000;   // DEMORA: ms até oferecer o voltar enquanto a partida carrega
const Q = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), codigo = TEM ? (Q.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) : ''; let aberta = false;
try { aberta = TEM && !!sessionStorage.getItem(SALA); } catch (e) {}   // a página recarregou com a sala aberta: volta para ela
const direto = codigo ? `${AMIGO}?sala=${codigo}` : aberta ? `${AMIGO}?amigo` : null;

// ---- a memória do jogo parado ----
// As imagens grandes (mapa, fundos, folhas das torres) ficam sem arquivo enquanto a partida roda, e voltam do cache ao sair. A imagem é a mesma: quem a guardou continua com ela. As artes de modo ficam, porque capa() e lados() montam as do Online com elas
const GRANDE = 2**19, PRAZO_VOLTA = 4000; let soltas = [];   // GRANDE: pontos a partir dos quais vale soltar (2 MB abertos); PRAZO_VOLTA: ms esperando as imagens antes de mostrar o saguão assim mesmo
function solta() { soltas = []; for (const k in IM) { const i = IM[k], src = i instanceof HTMLImageElement && !/^modo_/.test(k) && i.complete && i.width*i.height >= GRANDE && i.getAttribute('src'); if (src) { soltas.push([i, src]); i.removeAttribute('src'); } } }
// a que não voltou no prazo fica sem arquivo (o canvas não desenha; com arquivo quebrado ele dá erro e o jogo congela) e é pedida por fora até chegar
const insiste = (i, src) => REDE.imagem(src).then(() => { i.src = src; }, () => setTimeout(insiste, PRAZO_VOLTA, i, src));
async function devolve() { const L = soltas; soltas = []; await Promise.race([new Promise(ok => setTimeout(ok, PRAZO_VOLTA)), Promise.all(L.map(([i, src]) => new Promise(ok => { i.addEventListener('load', ok, { once:true }); i.src = src; })))]);
  for (const [i, src] of L) if (!i.complete || !i.naturalWidth) { i.removeAttribute('src'); insiste(i, src); } }

// ---- a camada ----
let camada = null, quadro = null, espera = 0;
function abre(url) { if (camada) return; camada = document.createElement('div'); camada.id = 'online'; quadro = document.createElement('iframe'); quadro.title = 'Partida online'; quadro.allow = 'web-share; clipboard-write; fullscreen'; quadro.src = url + (url.startsWith(AMIGO) && LOCAL && Q.get('servidor') ? '&servidor=' + encodeURIComponent(Q.get('servidor')) : '');   // servidor: só nos testes, no próprio computador
 
  const e = document.createElement('div'); e.className = 'espera'; e.innerHTML = '<img src="assets/logo_curto.webp" alt="Cerco Encantado"><span>Abrindo a partida…</span><button type="button" hidden>Voltar</button>'; e.lastChild.onclick = fecha; espera = setTimeout(() => { e.lastChild.hidden = false; }, DEMORA);
  camada.append(quadro, e); document.body.append(camada); if (!direto) { SFX.musica(null); cv.width = cv.height = 1; solta(); } quadro.onload = () => { try { quadro.contentWindow.focus(); } catch (x) {} }; }
function fecha() { if (!quadro) return; clearTimeout(espera); quadro.remove(); quadro = null; try { sessionStorage.removeItem(SALA); } catch (e) {}
  if (direto) { try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {} camada.remove(); camada = null; location.reload(); return; }   /* veio pelo link: agora sim o jogo carrega, já no saguão */
  if (!camada.querySelector('.espera')) { const e = document.createElement('div'); e.className = 'espera'; e.innerHTML = '<img src="assets/logo_curto.webp" alt="Cerco Encantado"><span>Voltando…</span>'; camada.append(e); } else { camada.querySelector('.espera button').hidden = true; camada.querySelector('.espera span').textContent = 'Voltando…'; }
  devolve().then(() => { camada.remove(); camada = null; resize(); go('menu'); last = 0; requestAnimationFrame(frame); }); }
addEventListener('message', e => { if (!quadro || e.source !== quadro.contentWindow || e.origin !== location.origin) return; const m = e.data === 'pvp-modos' ? 'sair' : e.data && e.data.duelo;   // pvp-modos: o sair da página do robô
  if (m === 'ev') { window.medir?.('online', e.data.a, e.data.v); return; }   // o que a página da partida quer medir
  if (m === 'pronto') { clearTimeout(espera); camada.querySelector('.espera')?.remove(); } else if (m === 'sair' || m === 'robo') fecha(); });
// no começo do index.html, só com direto
function comeca() { if (Q.has('sala')) { const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u); } abre(direto); }

// ---- a arte dos dois times, tirada da arte do modo offline ----
const AZUL = '#1f4fe0', VERM = '#d01c40', pinta = (g, cor, w, h) => { g.fillStyle = cor; for (const [modo, a] of [['color', .5], ['multiply', .3]]) { g.globalCompositeOperation = modo; g.globalAlpha = a; g.fillRect(0, 0, w, h); } };
const forma = (g, L) => { g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
// a lâmina: a arte inteira, metade azul e metade vermelha, com o corte passando pelo personagem
async function capa(k) { if (IM['modo_' + k]) return; const a = MODOS[k].arte; if (!IM['modo_' + a]) await load('modo_' + a, `assets/modos/${a}.jpg`).catch(() => {}); const im = IM['modo_' + a]; if (!im) return;
  const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d'), M = MODO_ARTE[a].foco[0]*w, T = h*.0855, y = MODO_ARTE[a].foco[1], em = v => M + T*2*(y - v); if (!g) return;
  for (const lado of [0, 1]) { g.save(); forma(g, [[em(0), 0], [lado ? w : 0, 0], [lado ? w : 0, h], [em(1), h]]); g.clip(); g.drawImage(im, 0, 0); pinta(g, lado ? VERM : AZUL, w, h); g.restore(); }
  g.beginPath(); g.moveTo(em(0), 0); g.lineTo(em(1), h); g.strokeStyle = '#fff'; g.lineWidth = w*.008; g.stroke(); IM['modo_' + k] = c; }
// frente a frente, para o botão da vila e a escolha: a arte espelhada, azul à esquerda e vermelha à direita. Devolve a imagem e onde está cada rosto
const LADOS = {};
function lados(k) { if (LADOS[k]) return LADOS[k]; const a = MODOS[k].arte, im = IM['modo_' + a]; if (!im) return null; const c = document.createElement('canvas'), w = c.width = 1400, h = c.height = 700, g = c.getContext('2d'), M = w/2, T = 60, [fx, fy] = MODO_ARTE[a].foco; if (!g) return null;
  const q = Math.max((M + T)/im.width, h/im.height), iw = im.width*q, ih = im.height*q, x = Math.max(M + T - iw, Math.min(0, M*.5 - fx*iw)), y = Math.max(h - ih, Math.min(0, h*.42 - fy*ih));
  for (const lado of [0, 1]) { g.save(); forma(g, lado ? [[M + T, 0], [w, 0], [w, h], [M - T, h]] : [[0, 0], [M + T, 0], [M - T, h], [0, h]]); g.clip(); if (lado) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(im, x, y, iw, ih); pinta(g, lado ? VERM : AZUL, M + T, h); g.restore(); }
  g.beginPath(); g.moveTo(M + T, 0); g.lineTo(M - T, h); g.strokeStyle = '#1c1440'; g.lineWidth = 12; g.stroke(); const r = (x + fx*iw)/w; return LADOS[k] = { im:c, azul:r, verm:1 - r, y:(y + fy*ih)/h }; }

// um time só, para os dois cartões da escolha: a arte inteira na cor dele; a do rival é espelhada
const TIME = {}; function time(k, lado) { const K = k + lado; if (TIME[K]) return TIME[K]; const a = MODOS[k].arte, im = IM['modo_' + a]; if (!im) return null; const c = document.createElement('canvas'), w = c.width = im.width, h = c.height = im.height, g = c.getContext('2d'), [fx, fy] = MODO_ARTE[a].foco; if (!g) return null;
  g.save(); if (lado) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(im, 0, 0); g.restore(); pinta(g, lado ? VERM : AZUL, w, h); return TIME[K] = { im:c, foco:[lado ? 1 - fx : fx, fy + .18, 1.15] }; }   // + .18: o rosto sobe, o texto e os botões ficam embaixo

// ---- a porta na vila: um toque abre os modos do lado Online. Pulsa devagar e leva sempre o selo "Novo" (Hugo, 29/12) ----
const PORTA = 'online_horda', ALT = 108, CALMO = matchMedia('(prefers-reduced-motion: reduce)'), VOLTA = 3.6;   // VOLTA: s de um pulso ao outro. Quem pede menos movimento no aparelho vê o brilho parado
let pedida = false; const porta = () => !!MODOS[PORTA];
function botao(r, b) { const A = lados(PORTA), t = 10, m = r.x + r.w/2, pts = [[r.x + t, r.y], [r.x + r.w, r.y], [r.x + r.w - t, r.y + r.h], [r.x, r.y + r.h]], f = UI.t % VOLTA/VOLTA, p = CALMO.matches ? .5 : .5 - .5*Math.cos(f*2*Math.PI);
  if (!A && !pedida && window.__PARTIDA) { pedida = true; capa(PORTA); }   /* a arte vem depois da partida, para não atrasar quem só quer jogar */
  ctx.save(); ctx.lineJoin = 'round'; for (const [lw, a] of [[26, .1], [17, .16], [10, .28]]) { traco(pts); ctx.strokeStyle = `rgba(255,255,255,${a*(.25 + .75*p)})`; ctx.lineWidth = lw; ctx.stroke(); }
  traco(pts); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke(); ctx.clip();
  const F = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); F.addColorStop(0, '#1b3fae'); F.addColorStop(1, '#a51a38'); ctx.fillStyle = F; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (A) { const lado = 330, d = 134; ctx.imageSmoothingQuality = 'high'; for (const e of [0, 1]) { const w = d*1.25; ctx.save(); ctx.beginPath(); ctx.rect(e ? m : r.x, r.y, r.w/2, r.h); ctx.clip(); ctx.drawImage(A.im, (e ? A.verm : A.azul)*1400 - lado*.625, Math.max(0, A.y*700 - lado*.56), lado*1.25, lado, (e ? r.x + r.w - 44 : r.x + 44) - w/2, r.y + r.h/2 - d/2, w, d); ctx.restore(); } }
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); [[0, 0], [.16, .1], [.38, 1], [.62, 1], [.84, .1], [1, 0]].forEach(([q, a]) => g.addColorStop(q, `rgba(24,20,40,${a})`)); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (!CALMO.matches && f > .5 && f < .85) { const x = r.x - 60 + (r.w + 120)*(f - .5)/.35, l = ctx.createLinearGradient(x - 40, 0, x + 40, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.22)'); l.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = l; ctx.fillRect(x - 40, r.y, 80, r.h); }   /* um reflexo atravessa a cada volta */
  ctx.restore(); nomeM('Online', m, r.y + 41, 150, 40, b); subM('Amigo ou robô', m, r.y + 78, 150, 23, b);
  const sw = 74, sx = r.x + r.w - sw + 6, sy = r.y - 15; ctx.save(); ctx.beginPath(); ctx.roundRect(sx, sy, sw, 32, 8); ctx.fillStyle = '#2f9e44'; ctx.fill(); ctx.restore(); subM('Novo', sx + sw/2, sy + 17, sw - 14, 24, b, 'center', '#fff');
  reg('btn', r, { box:b, hit:true, label:'botão Online' }); addHit(m, r.y + r.h/2, r.w, r.h, () => abrirModos('online')); }

// ---- a escolha do adversário: amigo de um lado, robô do outro. Só aparece o que o modo já tem (medidas em unidades da interface) ----
let pedido = null; function abreModo(k) { pedido = null; UI.rival = k; go('rival'); }
function desenha(b) { const k = UI.rival, m = MODOS[k]; if (!m) { go('menu'); return; } if (!IM['modo_' + m.arte] && k !== pedido) { pedido = k; capa(k); } const g = SP.lg, y = b.y + TB + SP.md, h = b.y + b.h - y - 6, sem = navigator.onLine === false; fundoModos(); topo(b, m.nome, () => abrirModos('online'));
  const nega = () => { UI.semToque = true; SFX.play('nega'); }, bh = 78, vai = (n, r, url, cor, grupo = 'sala', size = 34) => btn(n, r, sem ? nega : () => abre(url), { box:b, group:'rival-' + grupo, cor:sem ? BT.cinza : cor, size }), sala = acao => `${AMIGO}?acao=${acao}${k === PORTA ? '' : '&modo=' + k.slice(7)}`;
  const cartao = (x, w, A, c, nome, d, pe, poe) => { const r = R(x, y, w, h), t = 16, bw = r.w - 72, cx = r.x + r.w/2, by = r.y + r.h - 22 - pe; arteForma([[r.x + t, r.y], [r.x + r.w, r.y], [r.x + r.w - t, r.y + r.h], [r.x, r.y + r.h]], A && A.im, A && A.foco, c, { veu:Math.min(.95, (pe + 170)/h), sombra:true });
    nomeM(nome, cx, by - 60, bw, 36, b); subM(sem ? 'Sem internet agora' : d, cx, by - 25, bw, 25, b); poe(cx - bw/2, by, bw); };
  const so = !m.amigo && !m.agora, robo = (x, by, bw) => vai('Jogar', R(x, by, bw, bh), ROBO + m.robo, so ? BT.amarelo : BT.madeira, 'robo', 38);
  if (so) { const w = Math.min(b.w, 700); const A = lados(k); cartao(b.x + (b.w - w)/2, w, A && { im:A.im, foco:[.5, A.y, 1] }, '28,20,64', 'Contra o robô', 'Por enquanto, sem partida com amigo', bh, robo); return; }
  const w = (b.w - g)/2, G = SP.sm + 4, meio = bw => (bw - G)/2;
  cartao(b.x, w, time(k, 0), '14,30,84', m.agora ? 'Contra uma pessoa' : 'Contra um amigo', m.agora ? 'O jogo procura um adversário' : 'Mande o link ou digite o código', 2*bh + G, (x, by, bw) => {
    if (m.agora) { vai('Jogar agora', R(x, by, bw, bh), `${AMIGO}?acao=procurar&modo=${k.slice(7)}`, BT.amarelo, 'agora', 38); vai('Criar sala', R(x, by + bh + G, meio(bw), bh), sala('criar'), BT.madeira, 'sala', 28); vai('Entrar na sala', R(x + meio(bw) + G, by + bh + G, meio(bw), bh), sala('entrar'), BT.madeira, 'sala', 28); }
    else { vai('Criar sala', R(x, by, bw, bh), sala('criar'), BT.amarelo); vai('Entrar na sala', R(x, by + bh + G, bw, bh), sala('entrar'), BT.madeira); } });
  cartao(b.x + w + g, w, time(k, 1), '84,12,30', 'Contra o robô', 'Comece na hora', bh, robo); }
return { MODOS, ALT, porta, botao, direto, aberta:() => !!camada, abre, fecha, comeca, capa, abreModo, desenha }; })();
