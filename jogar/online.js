// online.js: os modos Online. Tem: a lista do lado Online da tela de modos (lista), a escolha do adversário, amigo ou robô (tela 'rival') e a camada de tela cheia onde a partida roda.
// A partida é uma página própria (online/ entre pessoas, robo/ contra o robô), aberta num quadro por cima do jogo: o endereço não muda, e nada dela mexe no que está salvo aqui. Só desce quando a pessoa escolhe jogar.
// Com a camada aberta o jogo dorme: não desenha, não toca e solta o canvas. A página do quadro avisa por postMessage: { duelo:'pronto' | 'sair' | 'robo' (troca a partida pela do Robô) | 'ev' (medição) }.
// /jogar/?sala=CODIGO (link do amigo) abre direto na sala, sem montar o jogo (Online.direto).
// Divide o escopo global com o index.html e roda ANTES dele e de quase todos os .js (com sala no endereço, os outros nem rodam): no topo e em comeca(), nada de lá.
const Online = (() => {
const TEM = !window.Capacitor && window.parent === window && /(^|\.)cercoencantado\.com\.br$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) || /[?&]online=1/.test(location.search);   // só no site: o app das lojas e o artifact não têm a página da partida. ?online=1: testes de tela
// amigo: já dá para jogar por sala (o endereço leva modo=); agora: já existe a busca de adversário na hora; robo: a página do modo contra o robô, em robo/ (montada na publicação por frentes/pvp/ferramentas/pacote-robo.mjs). Ligar um modo novo é trocar o false aqui
// CERCO: fora da prateleira desde 31/12 (confundia; volta em outra forma depois). O código e as salas por convite seguem; ?cerco=1 põe o cartão de volta no menu
const CERCO = /[?&]cerco=1/.test(location.search);
// a Dupla vem primeiro: os dois juntos contra os monstros (frentes/pvp-rede/dupla.mjs)
const MODOS = TEM ? { online_dupla:{ nome:'Dupla', icone:'ic_escudo', pe:'52,92,40', sub:'Vocês dois juntos. Um só portão.', arte:'online_dupla', amigo:true, agora:true, robo:'?acao=robo&modo=dupla' }, online_horda:{ nome:'Horda', icone:'espadas', pe:'44,86,26', sub:'Bando contra bando. Derrube o portão!', arte:'online_horda', amigo:true, agora:true, robo:'bicho.html' }, ...(CERCO ? { online_cerco:{ nome:'Cerco', icone:'ic_escudo', pe:'146,68,18', sub:'Um ataca. O outro defende.', arte:'online_cerco', amigo:true, agora:true, robo:'cerco.html' } } : {}), online_corrida:{ nome:'Corrida', icone:'ui_relogio', pe:'8,88,104', sub:'Ondas iguais. Passe mais ondas.', arte:'online_corrida', amigo:false, agora:false, robo:'corrida.html' } } : {};
const AMIGO = 'online/', ROBO = 'robo/', SALA = 'cerco-sala', DEMORA = 12000;   // DEMORA: ms até oferecer o voltar enquanto a partida carrega
const Q = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), codigo = TEM ? (Q.get('sala') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) : ''; let aberta = false;
try { aberta = TEM && !!sessionStorage.getItem(SALA); } catch (e) {}   // a página recarregou com a sala aberta: volta para ela
const direto = codigo ? `${AMIGO}?sala=${codigo}${Q.get('modo') === 'dupla' ? '&modo=dupla' : ''}` : aberta ? `${AMIGO}?amigo` : null;

// ---- a memória do jogo parado ----
// As imagens grandes (mapa, fundos, folhas das torres) ficam sem arquivo enquanto a partida roda, e voltam do cache ao sair. A imagem é a mesma: quem a guardou continua com ela. As artes de modo ficam, porque as telas do Online usam as mesmas
const GRANDE = 2**19, PRAZO_VOLTA = 4000; let soltas = [];   // GRANDE: pontos a partir dos quais vale soltar (2 MB abertos); PRAZO_VOLTA: ms esperando as imagens antes de mostrar o saguão assim mesmo
function solta() { soltas = []; for (const k in IM) { const i = IM[k], src = i instanceof HTMLImageElement && !/^modo_/.test(k) && i.complete && i.width*i.height >= GRANDE && i.getAttribute('src'); if (src) { soltas.push([i, src]); i.removeAttribute('src'); } } }
// a que não voltou no prazo fica sem arquivo (o canvas não desenha; com arquivo quebrado ele dá erro e o jogo congela) e é pedida por fora até chegar
const insiste = (i, src) => REDE.imagem(src).then(() => { i.src = src; }, () => setTimeout(insiste, PRAZO_VOLTA, i, src));
async function devolve() { const L = soltas; soltas = []; await Promise.race([new Promise(ok => setTimeout(ok, PRAZO_VOLTA)), Promise.all(L.map(([i, src]) => new Promise(ok => { i.addEventListener('load', ok, { once:true }); i.src = src; })))]);
  for (const [i, src] of L) if (!i.complete || !i.naturalWidth) { i.removeAttribute('src'); insiste(i, src); } }

// ---- a recompensa da partida online: essência, como no jogo normal, e um diamante na primeira vitória do dia contra gente ----
// Aprovada pelo Hugo em 31/12 e ligada para todos (?premio=0 desliga, para teste). Sai do aviso de fim que a página da partida já manda para a medição ("fim modo contra resultado motivo", segundos).
// vitoria/derrota/empate: essência por partida; dia: a mais na primeira partida online do dia; robo: fração contra o Robô; teto: partidas pagas por dia; minimo: segundos para valer (sair logo não paga)
const PREMIO = { liga:!/[?&]premio=0/.test(location.search), vitoria:30, derrota:12, empate:20, dia:30, diamante:1, robo:.5, teto:8, minimo:60 }; let ganhei = 0;
function premioDe(a, seg, feitas) { const m = /^fim (horda|cerco|corrida|dupla) (robo|amigo|pessoa) (ganhou|perdeu|empate) (portao|tempo|pontos|saiu|sumiu)$/.exec(a || ''); if (!m || !(seg >= PREMIO.minimo) || feitas >= PREMIO.teto) return null; if (m[3] === 'perdeu' && (m[4] === 'saiu' || m[4] === 'sumiu')) return null;   /* quem sai no meio ou some não leva nada */
  const r = m[1] !== 'dupla' ? m[3] : m[4] === 'tempo' ? 'ganhou' : m[4] === 'portao' ? 'perdeu' : null; if (!r) return null;   /* a Dupla não tem vencedor entre os dois: segurar até o fim é a vitória */
  const base = { ganhou:PREMIO.vitoria, perdeu:PREMIO.derrota, empate:PREMIO.empate }[r], gente = m[2] !== 'robo';
  return { e:Math.round(base*(gente ? 1 : PREMIO.robo)) + (feitas ? 0 : PREMIO.dia), d:gente && r === 'ganhou' ? PREMIO.diamante : 0 }; }
// quem veio pelo link joga sem o jogo montado (não há SAVE nem loja): o prêmio é calculado e mostrado igual, e o valor fica em onlineDeve até o jogo abrir neste aparelho
const DEVE = 'spellguard-onlineDeve', DIA = 'spellguard-onlineDia', leCru = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
// paga uma vez só: apaga a dívida antes de somar. Espera os .js todos, porque o index.html converte o saldo antigo de diamantes ao abrir (moedas2) e trocaria o diamante ganho aqui por essência
function pagaDevido() { if (direto || window.__FALTOU) return; const x = leCru(DEVE); if (!x) return; try { const e = darEssencia, d = darDiamante; localStorage.removeItem(DEVE); e(x.e); d(x.d); } catch (q) { console.error(q); } }
addEventListener('DOMContentLoaded', pagaDevido);
function premia(a, seg) { if (!PREMIO.liga) return; const d = new Date(), dia = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, g = direto ? leCru(DIA) : SAVE.get('onlineDia', null), h = g && g.dia === dia ? g : { dia, n:0, dm:0 }, p = premioDe(a, seg, h.n); if (!p) return;
  if (direto) { const dm = p.d && !h.dm ? p.d : 0, x = leCru(DEVE) || { e:0, d:0 }; h.n++; if (dm) h.dm = 1; localStorage.setItem(DIA, JSON.stringify(h)); localStorage.setItem(DEVE, JSON.stringify({ e:x.e + p.e, d:x.d + dm })); ganhei += p.e; mostraPremio(p.e, dm); return; }
  let dm = 0; darEssencia(p.e); if (p.d && !h.dm) { darDiamante(p.d); h.dm = 1; dm = p.d; } h.n++; SAVE.set('onlineDia', h); ganhei += p.e; mostraPremio(p.e, dm); }
// o prêmio é do pós-jogo: entra como mais uma linha do painel de resultado da partida, com o ícone e a cor que a essência tem no resto do jogo (#d9a6ff; diamante #8fe0ff), sem plaquinha. A tela de resultado é da página da partida, do mesmo site: espera por ela e escreve lá
function mostraPremio(e, d) { const q = quadro, img = n => `<img src="${new URL('assets/loja/' + n + '.png', location.href).href}" alt="" style="display:block;flex:none;height:1.3em;width:1.3em;object-fit:contain;position:static;margin:0">`; let n = 0;
  const t = setInterval(() => { if (quadro !== q || ++n > 100) return clearInterval(t); let p = null; try { p = q.contentDocument.querySelector('.tela.on[data-t="fim"] .placar'); } catch (x) {} if (!p) return; clearInterval(t); if (p.querySelector('.premio-online')) return;
    const D = q.contentDocument, tb = p.querySelector('table'), so = p.querySelector('.so'), f = D.createElement(tb ? 'tr' : 'div'), c = tb ? f.appendChild(D.createElement('td')) : f; f.className = 'premio-online'; if (tb) c.colSpan = 3;   /* placar em tabela: mais uma linha; placar em grade (Cerco): linha inteira da grade do meio */
    c.style.cssText = 'font:400 17px/1.1 "Lilita One",system-ui,sans-serif;color:#d9a6ff;white-space:nowrap;width:auto;text-align:center;padding-top:8px;grid-column:1/-1'; const par = (i, t, cor) => `<span style="display:inline-flex;align-items:center;gap:5px;vertical-align:middle;color:${cor};margin:0 6px">${img(i)}${t}</span>`; { const h = D.querySelector('.tela.on[data-t="fim"] h2'); if (h) c.style.fontFamily = q.contentWindow.getComputedStyle(h).fontFamily; }   /* a letra do título daquela página */ c.innerHTML = par('essencia', `+${e} de essência`, '#d9a6ff') + (d ? par('diamante', `+${d} diamante`, '#8fe0ff') : ''); (tb ? tb.tBodies[0] || tb : so || p).append(f); }, 200); }

// ---- a camada ----
let camada = null, quadro = null, espera = 0;
function abre(url) { if (camada) return; camada = document.createElement('div'); camada.id = 'online'; poeQuadro(url); document.body.append(camada); if (!direto) { SFX.musica(null); cv.width = cv.height = 1; solta(); } }
function poeQuadro(url) { quadro = document.createElement('iframe'); quadro.title = 'Partida online'; quadro.allow = 'web-share; clipboard-write; fullscreen'; quadro.src = url + (url.startsWith(AMIGO) && LOCAL && Q.get('servidor') ? '&servidor=' + encodeURIComponent(Q.get('servidor')) : '');   // servidor: só nos testes, no próprio computador
 
  const e = document.createElement('div'); e.className = 'espera'; e.innerHTML = '<img src="assets/logo_curto.webp" alt="Cerco Encantado"><span>Abrindo a partida…</span><button type="button" hidden>Voltar</button>'; e.lastChild.onclick = fecha; espera = setTimeout(() => { e.lastChild.hidden = false; }, DEMORA);
  camada.append(quadro, e); quadro.onload = () => { try { quadro.contentWindow.focus(); } catch (x) {} }; }
// a sala do convite venceu e a pessoa escolheu o Robô: a partida dele entra no lugar, na mesma camada, com a página que o menu já usa em cada modo
function trocaPeloRobo(modo) { clearTimeout(espera); try { sessionStorage.removeItem(SALA); } catch (e) {} quadro.remove(); camada.querySelector('.espera')?.remove(); poeQuadro(acoes(MODOS['online_' + modo] ? 'online_' + modo : PORTA).robo); }
function fecha() { if (!quadro) return; clearTimeout(espera); quadro.remove(); quadro = null; try { sessionStorage.removeItem(SALA); } catch (e) {}
  if (direto) { try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {} if (!ganhei) { camada.remove(); camada = null; location.reload(); return; } }   /* veio pelo link: agora sim o jogo carrega, já no saguão */
  if (!camada.querySelector('.espera')) { const e = document.createElement('div'); e.className = 'espera'; e.innerHTML = '<img src="assets/logo_curto.webp" alt="Cerco Encantado"><span>Voltando…</span>'; camada.append(e); } else { camada.querySelector('.espera button').hidden = true; camada.querySelector('.espera span').textContent = 'Voltando…'; }
  const pago = ganhei; ganhei = 0; if (pago) camada.querySelector('.espera span').textContent = `Você ganhou ${pago} de essência`;
  if (direto) { setTimeout(() => location.reload(), 1800); return; }
  Promise.all([devolve(), new Promise(ok => setTimeout(ok, pago ? 1800 : 0))]).then(() => { camada.remove(); camada = null; resize(); go('menu'); last = 0; requestAnimationFrame(frame); }); }
addEventListener('message', e => { if (!quadro || e.source !== quadro.contentWindow || e.origin !== location.origin) return; const m = e.data === 'pvp-modos' ? 'sair' : e.data && e.data.duelo;   // pvp-modos: o sair da página do robô
  if (m === 'ev' && e.data.n === 'clique') { if (/^mandar convite (horda|cerco|corrida|dupla)$/.test(e.data.a)) window.medir?.('clique', e.data.a); return; }   // só estas frases
  if (m === 'ev') { if (e.data.n !== 'resumo') try { premia(e.data.a, e.data.v); } catch (x) { console.error(x); } window.medir?.(e.data.n === 'resumo' ? 'resumo' : 'online', e.data.a, e.data.v); return; }   // o que a página da partida quer medir
  if (m === 'pronto') { clearTimeout(espera); camada.querySelector('.espera')?.remove(); } else if (m === 'robo') trocaPeloRobo(e.data.modo); else if (m === 'sair') fecha(); });
// no começo do index.html, só com direto
function comeca() { if (Q.has('sala')) { const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u); } abre(direto); }

// ---- a arte: cada modo tem uma cena inteira, na cor natural (azul e vermelho só dentro da partida, onde querem dizer eu e o outro) ----
const cena = k => { const a = MODOS[k].arte, im = IM['modo_' + a]; if (!im) capa(a); return { im, ...MODO_ARTE[a], pe:MODOS[k].pe }; };
const PEDIU = {}; function capa(a) { if (!PEDIU[a]) PEDIU[a] = load('modo_' + a, `assets/modos/${a}.jpg`).catch(() => { setTimeout(() => { PEDIU[a] = 0; }, 5000); }); }
const torta = (r, t = 10) => [[r.x + t, r.y], [r.x + r.w, r.y], [r.x + r.w - t, r.y + r.h], [r.x, r.y + r.h]];
// um cartão solto: borda clara, cena em cima e, se pe > 0, uma faixa lisa embaixo para o texto
function cartao(r, k, pe, o = {}) { const A = cena(k), pts = torta(r, o.t), h = r.h - pe; ctx.save(); ctx.lineJoin = 'round'; ctx.save(); ctx.translate(0, 7); traco(pts); ctx.fillStyle = ctx.strokeStyle = 'rgba(6,3,14,.5)'; ctx.lineWidth = 8; ctx.fill(); ctx.stroke(); ctx.restore();
  traco(pts); ctx.strokeStyle = o.borda || '#ffffff'; ctx.lineWidth = o.lb || 10; ctx.stroke(); traco(pts); ctx.clip(); ctx.fillStyle = `rgb(${A.pe})`; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.save(); ctx.beginPath(); const ax = r.x + r.w*(o.de || 0), aw = r.w*(1 - (o.de || 0)); ctx.rect(ax, r.y, aw, h); ctx.clip(); cobre(A.im, ax, r.y, aw, h, o.foco || A.foco); ctx.restore();
  if (o.veu) { const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); o.veu.forEach(([q, v]) => g.addColorStop(q, `rgba(${A.pe},${v})`)); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h); } if (o.escuro) { ctx.fillStyle = 'rgba(10,6,16,.42)'; ctx.fillRect(r.x, r.y + h, r.w, pe); }   /* o botão de madeira aparece em qualquer cor de modo */ ctx.restore(); }
const icone = (k, x, y, z) => { const im = IM[MODOS[k].icone]; if (im && im.width) { const q = z/Math.max(im.width, im.height); ctx.drawImage(im, x - im.width*q/2, y - im.height*q/2, im.width*q, im.height*q); } };

// ---- a porta na vila: um toque abre os modos do lado Online. Pulsa devagar e leva sempre o selo "Novo" (Hugo, 29/12) ----
const PORTA = 'online_horda', ALT = 108, CALMO = matchMedia('(prefers-reduced-motion: reduce)'), VOLTA = 3.6;   // VOLTA: s de um pulso ao outro. Quem pede menos movimento no aparelho vê o brilho parado
const porta = () => !!MODOS[PORTA];
function botao(r, b) { const im = IM.modo_torneio, m = r.x + r.w/2, pts = torta(r), f = UI.t % VOLTA/VOLTA, p = CALMO.matches ? .5 : .5 - .5*Math.cos(f*2*Math.PI), C = MODO_ARTE.torneio.c;
  if (!im && window.__PARTIDA) capa('torneio');   /* os dois frente a frente. A arte vem depois da partida, para não atrasar quem só quer jogar */
  ctx.save(); ctx.lineJoin = 'round'; for (const [lw, a] of [[26, .1], [17, .16], [10, .28]]) { traco(pts); ctx.strokeStyle = `rgba(255,255,255,${a*(.25 + .75*p)})`; ctx.lineWidth = lw; ctx.stroke(); }
  traco(pts); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke(); ctx.clip(); ctx.fillStyle = `rgb(${C})`; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (im) { const w = 138; ctx.save(); ctx.beginPath(); ctx.rect(r.x + r.w - w, r.y, w, r.h); ctx.clip(); cobre(im, r.x + r.w - w, r.y, w, r.h, [.5, .38, 1]); ctx.restore(); const g = ctx.createLinearGradient(r.x + r.w - w, 0, r.x + r.w - w + 40, 0); g.addColorStop(0, `rgb(${C})`); g.addColorStop(1, `rgba(${C},0)`); ctx.fillStyle = g; ctx.fillRect(r.x + r.w - w - 1, r.y, 42, r.h); }
  if (!CALMO.matches && f > .5 && f < .85) { const x = r.x - 60 + (r.w + 120)*(f - .5)/.35, l = ctx.createLinearGradient(x - 40, 0, x + 40, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.22)'); l.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = l; ctx.fillRect(x - 40, r.y, 80, r.h); }   /* um reflexo atravessa a cada volta */
  ctx.restore(); nomeM('Online', r.x + 20, r.y + 41, 130, 38, b, 'left'); subM('Para dois', r.x + 18, r.y + 78, 142, 23, b, 'left');
  const sw = 74, sx = r.x + r.w - sw + 6, sy = r.y - 15; ctx.save(); ctx.beginPath(); ctx.roundRect(sx, sy, sw, 32, 8); ctx.fillStyle = '#2f9e44'; ctx.fill(); ctx.restore(); subM('Novo', sx + sw/2, sy + 17, sw - 14, 24, b, 'center', '#fff');
  reg('btn', r, { box:b, hit:true, label:'botão Online' }); addHit(m, r.y + r.h/2, r.w, r.h, () => abrirModos('online')); }
// o Online abre sempre na tela de modos, também na primeira vez: quem chega para jogar com um amigo precisa achar o Criar sala (Hugo, 01/01; antes a estreia ia direto para a Dupla com o Robô)

// ---- as opções de um modo: só aparece o que ele já tem ----
function acoes(k) { const m = MODOS[k], q = k.slice(7), sala = a => `${AMIGO}?acao=${a}${k === PORTA ? '' : '&modo=' + q}`;
  return { agora:m.agora && `${AMIGO}?acao=procurar&modo=${q}`, criar:m.amigo && sala('criar'), entrar:m.amigo && sala('entrar'), robo:m.robo[0] === '?' ? AMIGO + m.robo : ROBO + m.robo }; }
const vai = (n, r, url, cor, b, grupo, size = 34) => { const sem = navigator.onLine === false; btn(n, r, sem ? () => { UI.semToque = true; SFX.play('nega'); } : () => abre(url), { box:b, group:'rival-' + grupo, cor:sem ? BT.cinza : cor, size }); };
const recado = t => navigator.onLine === false ? 'Sem internet agora' : t;
const soRobo = k => !MODOS[k].amigo && !MODOS[k].agora;
function abreModo(k) { if (soRobo(k) && navigator.onLine !== false) { abre(ROBO + MODOS[k].robo); return; }   /* uma opção só: o cartão já avisou, começa direto */ UI.rival = k; go('rival'); }
const toca = (r, k, fn) => { reg('btn', r, { hit:true, label:`lâmina ${k}` }); addHit(r.x + r.w/2, r.y + r.h/2, r.w, r.h, fn); };
const frases = s => s.split(/(?<=\.) /);   // uma frase por linha
// ícone, nome e as duas frases, no meio da faixa lisa do cartão
function rotulo(r, k, pe, b, z) { const m = MODOS[k], cx = r.x + r.w/2 - 3; ctx.font = `400 ${z}px ${FD}`; const cabe = Math.min(1, (r.w - 40 - 12)/(ctx.measureText(m.nome).width + z*1.25)); z = Math.floor(z*cabe); ctx.font = `400 ${z}px ${FD}`; const zi = z*1.25, n = ctx.measureText(m.nome).width, x = cx - (n + zi + 12)/2, y = r.y + r.h - pe; icone(k, x + zi/2, y + 40, zi); nomeM(m.nome, x + zi + 12, y + 42, n + 4, z, b, 'left'); frases(m.sub).forEach((l, i) => subM(l, cx, y + 90 + i*32, r.w - 36, 26, b)); }

// ---- a lista de modos, no lado Online da tela de modos. b: a área útil; y: onde ela começa ----
function lista(b, y) { const L = Object.keys(MODOS), [X0, , X1, y1] = UV, H = y1 - y, D = H*.171, x0 = X0 + UI.inL, W = (X1 - UI.inR - x0)/L.length;
  const px = (a, yy) => a + (y1 - yy)/H*D, a = i => x0 + i*W - D/2;   /* as divisas têm a inclinação das lâminas do Offline; a primeira e a última vão retas até a borda, para a arte não sumir fora da tela */
  L.forEach((k, i) => { const A = cena(k), e = i ? a(i) : X0 - 4, et = i ? px(e, y) : e, fim = i === L.length - 1, d = fim ? X1 + 4 : a(i + 1), dt = fim ? d : px(d, y); arteForma([[et, y], [dt, y], [d, y1 + 4], [e, y1 + 4]], A.im, A.foco, A.pe, { veu:.45 }); });
  L.forEach((k, i) => { if (!i) return; ctx.beginPath(); ctx.moveTo(px(a(i), y), y); ctx.lineTo(a(i), y1); ctx.strokeStyle = '#1c1440'; ctx.lineWidth = 12; ctx.stroke(); });
  L.forEach((k, i) => { const m = MODOS[k], e = x0 + i*W, cx = e + W/2, w = W - D*.3 - 36, yb = y1 - UI.inB - 30; nomeM(m.nome, cx, yb - 68, w, 40, b); frases(m.sub).forEach((l, j) => subM(l, cx, yb - 30 + j*30, w, 25, b));
    reg('btn', R(e + D/2, y + 6, W - D, b.y + b.h - y - 6), { hit:true, label:`lâmina ${k}` }); for (let n = 0; n < 6; n++) { const h = (y1 - y)/6, m2 = y + h*(n + .5); addHit(px(e - D/2, m2) + W/2, m2, W, h, () => abreModo(k)); } }); }

// a escolha do adversário: a cena do modo de um lado, os botões do outro
function desenha(b) { const k = UI.rival, m = MODOS[k]; if (!m) { go('menu'); return; } const u = acoes(k), y = b.y + TB + SP.md, h = b.y + b.h - y - 10; fundoModos(); topo(b, k === 'online_dupla' ? 'Escolha o parceiro' : 'Escolha o adversário', () => abrirModos('online'));
  const g = 40, wa = Math.min(540, b.w*.45), W = Math.min(b.w, 1120), x0 = b.x + (b.w - W)/2, pe = 152, hc = Math.min(h, wa*.57 + pe), r = R(x0, y + (h - hc)/2, wa, hc); cartao(r, k, pe); rotulo(r, k, pe, b, 44);
  const x = x0 + wa + g, w = W - wa - g, bh = 82, G = 16, V = 30, P = [], tit = (t, d) => [d ? 76 : 44, yy => { nomeM(t, x + 4, yy + 18, w, 34, b, 'left'); if (d) subM(d, x + 4, yy + 50, w, 25, b, 'left'); }], meio = (w - G)/2, unico = !u.agora && !u.criar;
  if (u.agora) P.push([[bh + 10, yy => vai('Jogar agora', R(x, yy, w, bh + 10), u.agora, BT.amarelo, b, 'agora', 42)], [32, yy => subM(recado('Se ninguém aparecer, dá para jogar com o Robô'), x + w/2, yy + 24, w, 25, b)]]);
  if (u.criar) P.push([tit('Com um amigo', !u.agora && recado('Mande o link ou digite o código')), [bh, yy => { vai('Criar sala', R(x, yy, meio, bh), u.criar, u.agora ? BT.madeira : BT.amarelo, b, 'sala'); vai('Entrar na sala', R(x + meio + G, yy, meio, bh), u.entrar, BT.madeira, b, 'sala'); }]]);
  P.push([[bh, yy => vai(k === 'online_dupla' ? 'Com o Robô' : 'Contra o Robô', R(x, yy, w, bh), u.robo, unico ? BT.amarelo : BT.madeira, b, 'robo', 36)], ...(u.agora ? [] : [[32, yy => subM(recado('A partida já começa'), x + w/2, yy + 24, w, 25, b)]])]);
  let yy = y + (h - P.reduce((a, p) => a + p.reduce((c, q) => c + q[0], 0), 0) - V*(P.length - 1))/2; for (const p of P) { for (const [q, f] of p) { f(yy); yy += q; } yy += V; } }
return { MODOS, ALT, PREMIO, premioDe, porta, botao, direto, aberta:() => !!camada, abre, fecha, comeca, abreModo, lista, desenha }; })();
