// online.js: os modos Online. Tem: as lâminas do lado Online da tela de modos (MODOS e a capa), a escolha entre criar e entrar numa sala (tela 'rival') e a camada de tela cheia onde a partida roda.
// A partida é uma página própria (../pvp/), aberta num quadro por cima do jogo: o endereço não muda, e nada dela mexe no que está salvo aqui. Só desce quando a pessoa escolhe jogar.
// Com a camada aberta o jogo dorme: não desenha, não toca e solta o canvas. A página do quadro avisa por postMessage: { duelo:'pronto' | 'sair' }.
// /jogar/?sala=CODIGO (link do amigo) abre direto na sala, sem carregar o jogo (Online.direto).
// Divide o escopo global com o index.html e roda ANTES dele: no topo, nada de lá.
const Online = (() => {
const TEM = !window.Capacitor && window.parent === window && /(^|\.)cercoencantado\.com\.br$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) || /[?&]online=1/.test(location.search);   // só no site: o app das lojas e o artifact não têm a página da partida. ?online=1: testes de tela
const MODOS = TEM ? { online_horda:{ nome:'Horda', sub:'Sua vila contra a de um amigo', arte:'campo' } } : {};
const AMIGO = '../pvp/online/', SALA = 'cerco-sala', DEMORA = 12000;   // DEMORA: ms até oferecer o voltar enquanto a partida carrega
const Q = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), codigo = TEM ? (Q.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) : ''; let aberta = false;
try { aberta = TEM && !!sessionStorage.getItem(SALA); } catch (e) {}   // a página recarregou com a sala aberta: volta para ela
const direto = codigo ? `${AMIGO}?sala=${codigo}` : aberta ? `${AMIGO}?amigo` : null;

// ---- a camada ----
let camada = null, quadro = null, espera = 0;
function abre(url) { if (camada) return; camada = document.createElement('div'); camada.id = 'online'; quadro = document.createElement('iframe'); quadro.title = 'Partida online'; quadro.allow = 'web-share; clipboard-write; fullscreen'; quadro.src = url + (LOCAL && Q.get('servidor') ? '&servidor=' + encodeURIComponent(Q.get('servidor')) : '');   // servidor: só nos testes, no próprio computador
 
  const e = document.createElement('div'); e.className = 'espera'; e.innerHTML = '<img src="assets/logo_curto.webp" alt="Cerco Encantado"><span>Abrindo a partida…</span><button type="button" hidden>Voltar</button>'; e.lastChild.onclick = fecha; espera = setTimeout(() => { e.lastChild.hidden = false; }, DEMORA);
  camada.append(quadro, e); document.body.append(camada); if (!direto) { SFX.musica(null); cv.width = cv.height = 1; } quadro.onload = () => { try { quadro.contentWindow.focus(); } catch (x) {} }; }
function fecha() { if (!camada) return; clearTimeout(espera); camada.remove(); camada = quadro = null; try { sessionStorage.removeItem(SALA); } catch (e) {}
  if (direto) { try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {} location.reload(); return; }   /* veio pelo link: agora sim o jogo carrega, já no saguão */
  resize(); go('menu'); last = 0; requestAnimationFrame(frame); }
addEventListener('message', e => { if (!quadro || e.source !== quadro.contentWindow || e.origin !== location.origin) return; const m = e.data && e.data.duelo;
  if (m === 'pronto') { clearTimeout(espera); camada.querySelector('.espera')?.remove(); } else if (m === 'sair' || m === 'robo') fecha(); });
// no fim do index.html
function comeca() { if (!direto) return; if (Q.has('sala')) { const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u); } abre(direto); }

// ---- a capa da lâmina: a arte do modo offline espelhada, um lado azul e o outro vermelho ----
async function capa(k) { if (IM['modo_' + k]) return; const a = MODOS[k].arte; if (!IM['modo_' + a]) await load('modo_' + a, `assets/modos/${a}.jpg`).catch(() => {}); const im = IM['modo_' + a], c = document.createElement('canvas'), w = c.width = 1400, h = c.height = 700, g = c.getContext('2d'), M = w/2, T = 60; if (!im || !g) return;
  for (const [lado, cor] of [[0, '#1f4fe0'], [1, '#d01c40']]) { g.save(); g.beginPath(); const L = lado ? [[M + T, 0], [w, 0], [w, h], [M - T, h]] : [[0, 0], [M + T, 0], [M - T, h], [0, h]]; L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.clip(); if (lado) { g.translate(w, 0); g.scale(-1, 1); }
    const lw = M + T, q = lw/im.width; g.drawImage(im, 0, -im.height*q*.2, lw, im.height*q); g.fillStyle = cor; for (const [modo, a] of [['color', .5], ['multiply', .3]]) { g.globalCompositeOperation = modo; g.globalAlpha = a; g.fillRect(0, 0, lw, h); } g.restore(); }
  g.beginPath(); g.moveTo(M + T, 0); g.lineTo(M - T, h); g.strokeStyle = '#1c1440'; g.lineWidth = 12; g.stroke(); IM['modo_' + k] = c; }

// ---- a porta na vila: um toque vai direto para criar ou entrar numa sala, sem trocar o modo escolhido. Os dois lados da capa, um em cada ponta, e o texto no meio ----
const PORTA = 'online_horda', ALT = 80; let pedida = false;
const porta = () => !!MODOS[PORTA] && !MODOS[modoAtual().chave];   // com a Horda já escolhida, o cartão do modo e o Jogar levam ao mesmo lugar
function botao(r, b) { const im = IM['modo_' + PORTA], t = 8, m = r.x + r.w/2, pts = [[r.x + t, r.y], [r.x + r.w, r.y], [r.x + r.w - t, r.y + r.h], [r.x, r.y + r.h]]; if (!im && !pedida && window.__PARTIDA) { pedida = true; capa(PORTA); }   /* a arte vem depois da partida, para não atrasar quem só quer jogar */
  ctx.save(); ctx.save(); ctx.translate(0, 5); traco(pts); ctx.fillStyle = 'rgba(6,3,14,.45)'; ctx.fill(); ctx.restore(); traco(pts); ctx.clip();
  const F = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); F.addColorStop(0, '#1b3fae'); F.addColorStop(1, '#a51a38'); ctx.fillStyle = F; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (im) { const lado = 330, d = 112; ctx.imageSmoothingQuality = 'high'; for (const e of [0, 1]) { const fx = (e ? .79 : .21)*im.width, w = d*1.25; ctx.save(); ctx.beginPath(); ctx.rect(e ? m : r.x, r.y, r.w/2, r.h); ctx.clip(); ctx.drawImage(im, fx - lado*.625, im.height*.31 - lado/2, lado*1.25, lado, (e ? r.x + r.w - 40 : r.x + 40) - w/2, r.y + r.h/2 - d/2, w, d); ctx.restore(); } }
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); [[0, 0], [.16, .1], [.37, 1], [.63, 1], [.84, .1], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(24,20,40,${a})`)); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h); traco(pts); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
  nomeM('Online', m, r.y + 29, 150, 32, b); subM('Contra um amigo', m, r.y + 58, 176, 22, b);
  reg('btn', r, { box:b, hit:true, label:'botão Online' }); addHit(m, r.y + r.h/2, r.w, r.h, () => { UI.rival = PORTA; go('rival'); }); }

// ---- a escolha: criar a sala ou entrar nela (medidas em unidades da interface) ----
function desenha(b) { const k = MODOS[modoAtual().chave] ? modoAtual().chave : UI.rival, m = MODOS[k]; if (!m) { go('menu'); return; } const im = IM['modo_' + k], g = SP.lg, y = b.y + TB + SP.md, h = b.y + b.h - y - 6, w = (b.w - g)/2, sem = navigator.onLine === false; fundoModos(); topo(b, 'Online');
  const nega = () => { UI.semToque = true; SFX.play('nega'); };
  [['Criar sala', 'Mande o link para um amigo', [.16, .42, 1.25], '14,30,84', BT.amarelo, 'criar'], ['Entrar na sala', 'Digite as 5 letras da sala', [.84, .42, 1.25], '84,12,30', BT.madeira, 'entrar']].forEach(([n, d, foco, c, cor, acao], i) => {
    const r = R(b.x + i*(w + g), y, w, h), t = 16, pts = [[r.x + t, r.y], [r.x + r.w, r.y], [r.x + r.w - t, r.y + r.h], [r.x, r.y + r.h]], bw = r.w - 72, cx = r.x + r.w/2, by = r.y + r.h - 24 - 80;
    arteForma(pts, im, foco, c, { veu:.7, sombra:true }); subM(sem ? 'Sem internet agora' : d, cx, by - 30, bw, 26, b);
    btn(n, R(cx - bw/2, by, bw, 80), sem ? nega : () => abre(`${AMIGO}?acao=${acao}`), { box:b, group:'rival', cor:sem ? BT.cinza : cor, size:36 }); }); }
return { MODOS, ALT, porta, botao, direto, aberta:() => !!camada, abre, fecha, comeca, capa, desenha }; })();
