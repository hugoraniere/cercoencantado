// O jogo no computador (mouse e janela larga). Só o carregador do index.html chama este arquivo: celular, tablet e app instalado nem o baixam.
// Faz a página em volta (vila, gaveta, tela cheia) e, com o jogo de pé, liga mouse, teclado e "Clique" no lugar de "Toque".
// Roda antes do código do jogo, porque o resize() dele já pergunta à TELA o tamanho da caixa.
const TELA = { w:innerWidth, h:innerHeight };   // a caixa do jogo, em pontos de CSS; o index.html usa esta no lugar da janela
(() => {
const $ = s => document.querySelector(s), e = document.documentElement, CHAVE = 'spellguard-pc-painel';
e.classList.toggle('fundo2', new URLSearchParams(location.search).get('escuro') === '2');   // ?escuro=2: a vila bem mais escura, para comparar
document.body.insertAdjacentHTML('beforeend', `<div id="pc-fundo"></div>
<img class="pc-logo" src="assets/logo_curto.webp" alt="Cerco Encantado">
<div class="botoes"><button class="cheio" id="pc-abre" aria-expanded="false" aria-controls="pc-painel"><span id="pc-abret">Abrir painel</span><kbd>T</kbd><i class="seta"></i></button><button class="cheio" data-tela-cheia><img src="assets/ui/ui_tela_cheia.webp" alt="">Tela cheia<kbd>F</kbd></button></div>
<div class="boneco" id="pc-guia"><img src="assets/tour/guia.webp" alt=""></div><div class="boneco" id="pc-mon"><img src="assets/computador/saci.webp" alt=""></div>
<aside id="pc-painel" aria-label="Torres, poderes e monstros da onda" hidden>
 <div id="pc-jogo" hidden>
  <section class="cx ondacx"><h2><span id="pc-ot">Onda 1</span><small id="pc-os"></small></h2><div id="pc-mons"></div><button id="pc-onda"><span>Chamar onda</span><kbd>Enter</kbd></button></section>
  <section class="cx"><h2>Torres</h2><div id="pc-torres"></div></section>
  <section class="cx"><h2>Poderes</h2><div id="pc-pods"></div></section></div>
 <div id="pc-menu">
  <section class="cx"><h2>Com o mouse</h2><p>Escolher e construir<i>Clique</i></p><p>Ver o alcance<i>Passe por cima</i></p><p>Aproximar o mapa<i>Roda</i></p></section>
  <section class="cx"><h2>Com o teclado</h2><p>Torre<i><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd></i></p><p>Poder<i><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd></i></p><p>Chamar onda<i><kbd>Enter</kbd></i></p><p>Melhorar<i><kbd>U</kbd></i></p><p>Cancelar<i><kbd>Esc</kbd></i></p></section></div>
</aside>
<div class="dicas"><span><kbd>1</kbd>a<kbd>4</kbd>Torre</span><span class="extra"><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd>Poder</span><span><kbd>Enter</kbd>Chamar onda</span><span><kbd>Espaço</kbd>Pausar</span><span class="extra"><kbd>V</kbd>Velocidade</span></div>`);
const caixa = document.createElement('div'); caixa.id = 'caixa'; document.body.append(caixa); caixa.append($('#c'), $('#nome'));   // o #safe fica fora: dentro, o deslize da caixa mudaria a medida dele
const emCheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement), calmo = matchMedia('(prefers-reduced-motion: reduce)');
let aberto = false; try { aberto = localStorage.getItem(CHAVE) === '1'; } catch (x) {}   // fechada por padrão; lembra a última escolha
let G = {}, foraDoMapa = aberto;   // G: medidas da vez; foraDoMapa: com a gaveta aberta os poderes moram nela

// O jogo conta tudo a partir do canto da caixa. Este é o primeiro ouvinte da página, então todos os outros já recebem a posição descontada.
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'click'])
  addEventListener(ev, v => { const r = caixa.getBoundingClientRect(), k = TELA.w/r.width, x = (v.clientX - r.left)*k, y = (v.clientY - r.top)*k; Object.defineProperties(v, { clientX:{ value:x }, clientY:{ value:y } }); }, { capture:true, passive:true });

// ---- medidas: a gaveta usa o respiro dos lados, então a partir de 1200 de largura o jogo só anda para a esquerda, sem mudar de tamanho ----
function sobra(w, h) {
  const baixo = h < 820, alta = h > 1300, topo = baixo ? 58 : alta ? 130 : 92, pe = baixo ? 50 : alta ? 110 : 76, grande = w >= 2200, estreita = w < 1100;
  const lado = w < 1000 ? 16 : Math.round(w*.1), pw = w < 1360 ? 216 : w < 1800 ? 244 : grande ? 400 : 300, vao = w < 1360 ? 10 : 16, livre = h - topo - pe;
  const folga0 = (w - Math.min(1920, w - 2*lado, livre*16/9))/2;   // respiro dos lados com a gaveta fechada
  G = { folga0, w, h, topo, pe, pw, vao, livre, grande, estreita, baixo };
  if (!aberto) return { w:w - 2*lado, h:livre };
  if (estreita) return { w:w - 32, h:livre - 212 };   // 212: altura da gaveta de baixo com o vão
  return { w:Math.min(w - 2*lado, w - pw - vao - 24), h:livre };
}
function mede() { const cheia = emCheia(); e.classList.toggle('cheia', cheia);
  const o = sobra(innerWidth, innerHeight), [ow, oh, teto] = cheia ? [innerWidth, innerHeight, 2536] : [o.w, o.h, 1920], prop = cheia ? Math.min(1.8, Math.max(16/9, ow/oh)) : 16/9;   // 16:9 do mapa: fora disso aparece a sobra borrada
  const jw = Math.max(320, Math.floor(Math.min(teto, ow, oh*prop)/2)*2), jh = Math.floor(jw/prop/2)*2;
  TELA.w = jw; TELA.h = jh; e.style.setProperty('--jw', jw + 'px'); e.style.setProperty('--jh', jh + 'px');
  const p = (n, v) => e.style.setProperty(n, Math.round(v) + 'px'), lateral = aberto && !G.estreita && !cheia;
  if (cheia) { p('--jx', (innerWidth - jw)/2); p('--jy', (innerHeight - jh)/2); return; }
  const gw = jw + (lateral ? G.vao + G.pw : 0), gx = Math.round((G.w - gw)/2), jy = Math.round(aberto && G.estreita ? G.topo : G.topo + (G.livre - jh)/2);
  const z = G.grande ? 1.25 : 1;   // na tela enorme a gaveta cresce por zoom, e as medidas dela encolhem na mesma conta
  p('--topo', G.topo); p('--pe', G.pe); p('--jx', gx); p('--jy', jy); p('--gx', gx); p('--gw', gw); p('--folga', G.folga0); p('--lado', Math.min(300, G.folga0));
  p('--px', (G.estreita ? gx : gx + jw + G.vao)/z); p('--py', (G.estreita ? jy + jh + 12 : jy)/z); p('--pw', (G.estreita ? jw : G.pw)/z);
  const c = e.classList; c.toggle('baixo', G.baixo); c.toggle('grande', G.grande); c.toggle('estreita', G.estreita); c.toggle('semlado', G.folga0 < 90 || G.w < G.h*1.5); c.toggle('baixop', G.estreita || jh < 700); c.toggle('aberto', aberto);
}
addEventListener('resize', mede); mede();
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { mede(); window.resize?.(); });
(function densidade() { matchMedia(`(resolution:${devicePixelRatio}dppx)`).addEventListener('change', () => { window.resize?.(); densidade(); }, { once:true }); })();   // janela que muda de monitor: refaz o desenho

// ---- abrir e fechar: as medidas novas valem na hora e cada peça desliza do lugar antigo até o novo ----
const PECAS = ['#caixa', '.pc-logo', '.botoes'].map($), painel = $('#pc-painel'); let vez = 0;
const rotulo = () => { $('#pc-abre').setAttribute('aria-expanded', aberto); $('#pc-abret').textContent = aberto ? 'Fechar painel' : 'Abrir painel'; };
function troca() {
  if (emCheia()) return;   // na tela cheia não há gaveta
  aberto = !aberto; try { localStorage.setItem(CHAVE, aberto ? '1' : '0'); } catch (x) {}
  const n = ++vez, anda = !calmo.matches, antes = PECAS.map(o => o.getBoundingClientRect());
  painel.hidden = false; const pa = painel.getBoundingClientRect(); for (const o of [...PECAS, painel]) o.getAnimations().forEach(a => a.cancel());
  foraDoMapa = true; const wAntes = TELA.w; mede(); if (TELA.w !== wAntes) window.resize(); rotulo(); painel.inert = !aberto; if (aberto) atualiza();
  const fim = () => { if (n !== vez) return; painel.hidden = !aberto; foraDoMapa = aberto; };
  if (!anda) return fim();
  const jeito = { duration:380, easing:'cubic-bezier(.22,.8,.3,1)' };
  PECAS.forEach((o, i) => { const d = o.getBoundingClientRect(), a = antes[i], botoes = i === 2, dx = botoes ? a.right - d.right : a.left - d.left, k = i === 0 ? a.width/d.width : 1;   // o tamanho só muda em janela estreita, e aí também desliza
    o.style.transformOrigin = '0 0'; o.animate([{ transform:`translate(${dx}px,${a.top - d.top}px) scale(${k})` }, { transform:'none' }], jeito); });
  // a gaveta entra e sai por trás do jogo; por isso parte de onde o jogo cobre
  const z = G.grande ? 1.25 : 1, [x, y, w, h] = ['left', 'top', 'width', 'height'].map(k => parseFloat(getComputedStyle(PECAS[0])[k]));   // onde o jogo vai parar, sem contar o deslize
  const d = painel.getBoundingClientRect(), atras = G.estreita ? [0, y + h - d.height - d.top] : [x + w - d.width - d.left, 0], de = [pa.left - d.left, pa.top - d.top], T = ([a, b]) => `translate(${a/z}px,${b/z}px)`;
  const a = painel.animate(aberto ? [{ transform:T(atras), opacity:.4 }, { transform:'none', opacity:1 }] : [{ transform:T(de), opacity:1 }, { transform:T(atras), opacity:.4 }], { ...jeito, fill:'forwards' });
  a.finished.then(() => { fim(); if (n === vez) a.cancel(); }, () => {});
}
painel.hidden = !aberto; painel.inert = !aberto; rotulo();

// ---- daqui para baixo precisa do jogo: roda quando o código dele já foi lido ----
let atualiza = () => {};
document.addEventListener('DOMContentLoaded', () => {
const poderesFora = () => foraDoMapa && !emCheia() && !tourAtivo();   // na tela cheia e no tutorial os poderes voltam para dentro do jogo
const semFoco = () => document.activeElement?.blur();   // depois do clique, Espaço e Enter voltam a ser do jogo
$('#pc-abre').onclick = () => { troca(); semFoco(); }; $('[data-tela-cheia]').onclick = () => { FS.toggle(); semFoco(); }; $('[data-tela-cheia]').hidden = !FS.can;

// ---- "Toque" vira "Clique" em todo texto desenhado ----
const PALAVRAS = [['Toque', 'Clique'], ['toque', 'clique'], ['Tocar', 'Clicar'], ['tocar', 'clicar'], ['Segure o dedo', 'Segure o botão']].map(([de, para]) => [new RegExp(`(^|[^\\p{L}])${de}(?!\\p{L})`, 'gu'), `$1${para}`]);
const troque = s => typeof s === 'string' && /[Tt]o(que|car)|dedo/.test(s) ? PALAVRAS.reduce((a, [de, para]) => a.replace(de, para), s) : s;
const P = CanvasRenderingContext2D.prototype; for (const m of ['fillText', 'strokeText', 'measureText']) { const o = P[m]; P[m] = function (s, ...a) { return o.call(this, troque(s), ...a); }; }

// ---- onde o mouse está ----
const M = { x:0, y:0, on:false }; let armada = null, ajuda = null, shift = false;
const jogando = () => UI.screen === 'game' && !S.end && !S.paused && S.mode !== 'chance' && S.mode !== 'lost' && !tourAtivo();
const livre = i => !S.towers[i] && !S.fechada.has(i) && !ARMA_SPOT[i];
function lugar(x, y) { const ry = Math.max(42, 26*HUD.s), rx = Math.max(66, 40*HUD.s); let q = null, nd = 1;   // mesma conta de toqueMapa
  for (let i = 0; i < SPOTS.length; i++) { const [sx, sy] = SPOTS[i], t = S.towers[i]; if (!t && ARMA_SPOT[i] && !armaOk(i)) continue;
    const d = ((x - sx)/rx)**2 + ((y - sy)/ry)**2, na = t && Math.abs(x - sx) < 50 && y < sy + 30 && y > sy - altoToque(t); if (d <= nd || (na && q == null)) { q = i; nd = Math.min(d, nd); } } return q; }
const perto = (p, b) => Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 8;
const noMundo = () => Cam.ponto(M.x*DPR, M.y*DPR), noHud = () => WT.inverse().transformPoint(new DOMPoint(M.x*DPR, M.y*DPR));
function sobre() {   // o que está embaixo do mouse
  if (!M.on) return {}; const px = M.x*DPR, py = M.y*DPR;
  if (UIB.some(b => Math.abs(px - b.x) <= b.w/2 && Math.abs(py - b.y) <= b.h/2)) return { clica:true };
  if (UI.screen === 'title' || (UI.screen === 'game' && (S.end || S.banner.hold))) return { clica:true };
  if (!jogando()) return {};
  const h = noHud(); if ([BTN.sound, BTN.pause, BTN.speed, ...(S.mode === 'build' ? [BTN.wave] : []), ...habBtns()].some(b => perto(h, b))) return { clica:true };
  if (S.mira) return { mira:true };
  const p = noMundo(); if (S.sel != null) { const m = Cam.naMundo(() => menuBtns(S.sel)).find(b => perto(p, b)); if (m) return { clica:true, menu:m }; }
  const i = lugar(p.x, p.y); if (i != null) return { clica:true, lugar:i };
  return { clica:Math.abs(p.x - GATE_AT[0]) < 34 && p.y > GATE_AT[1] - (MP.sertao ? 120 : 80) && p.y < GATE_AT[1] + 16 }; }
let ALVO = {}, armS = null;   // ALVO: o que está sob o mouse, visto ao mexer e a cada 200 ms; o desenho só lê (dentro dele a câmera já trocou as medidas, e o zoom contaria duas vezes)
function solta() { if (armada && (armS !== S || S.mira || UI.screen !== 'game' || S.end)) armada = null; }   // torre na mão não passa para a mira de um poder nem para a próxima partida
function cursor() { solta(); const s = ALVO = sobre(); cv.style.cursor = s.mira || (armada && !s.clica) ? 'crosshair' : s.clica ? 'pointer' : Cam.ativa() && jogando() ? 'grab' : 'default'; }
cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; M.x = e.clientX; M.y = e.clientY; M.on = true; cursor(); });
cv.addEventListener('pointerleave', () => { M.on = false; cursor(); }); setInterval(cursor, 200);

// ---- alcance ao passar o mouse, no traço que o jogo usa ao escolher a torre, com um fundo escuro ----
function anel(t) { const i = t.spot, oleo = t.type === 'oleo', R = oleo ? LVL(t).area : rangeOf(t), c = LOOK[t.type].anel, [x, y] = oleo ? POCA : SPOTS[i]; if (!R) return;
  ctx.beginPath(); ctx.ellipse(x, y, R, R/(oleo ? 2.4 : 1.15), 0, 0, 7); ctx.fillStyle = `rgba(${c},.13)`; ctx.fill(); ctx.strokeStyle = 'rgba(42,26,14,.45)'; ctx.lineWidth = 6; ctx.stroke();   /* fundo escuro: a areia do sertão engolia o traço claro */ ctx.setLineDash([10, 8]); ctx.strokeStyle = `rgba(${c},1)`; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); }
function fantasma(k, i) { const t = { spot:i, type:k, lvl:0, lvlT:0, hp:TORRE_HP, obra:0 }; anel(t); if (TT[k].arma) return; const g = TorreArte.geo(t); if (!g.im) return; ctx.save(); ctx.globalAlpha *= .6; ctx.drawImage(g.im, g.ox, g.oy, g.im.width*g.e, g.im.height*g.e); ctx.restore(); }
function porCima() { if (!jogando()) return; const s = ALVO; ctx.save(); ctx.setTransform(WT);
  if (S.mira && S.miraPos) { const [x, y] = S.mira === 'raio' && window.__CORISCO ? __CORISCO.centro(...S.miraPos) : S.miraPos, r = S.mira === 'raio' ? HAB.raio.mira : HAB[S.mira].area; if (r) { ctx.beginPath(); ctx.ellipse(x, y, r, r/1.15, 0, 0, 7); ctx.fillStyle = 'rgba(255,226,122,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(42,26,14,.55)'; ctx.lineWidth = 7; ctx.stroke(); } }   // base escura da mira: o tracejado do jogo, claro, sumia na estrada
  const k = armada || ajuda;
  if (k && TT[k]) { for (let i = 0; i < SPOTS.length; i++) if (livre(i) && i !== s.lugar) { const [x, y] = SPOTS[i]; ctx.beginPath(); ctx.ellipse(x, y - 4, 58, 34, 0, 0, 7); ctx.strokeStyle = 'rgba(255,210,63,.9)'; ctx.lineWidth = 3; ctx.stroke(); } }
  if (armada && s.lugar != null && livre(s.lugar)) fantasma(armada, s.lugar);
  else if (s.menu && s.menu.build && S.sel != null) anel({ spot:S.sel, type:s.menu.build, lvl:0 });
  else if (s.lugar != null && s.lugar !== S.sel) { const t = S.towers[s.lugar]; if (t && !t.ruina && !Array.isArray(LVL(t))) anel(t);
    else if (livre(s.lugar)) { const [x, y] = SPOTS[s.lugar]; ctx.beginPath(); ctx.ellipse(x, y - 4, 58, 34, 0, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); } }
  ctx.restore(); }
const menuAntes = drawMenu; window.drawMenu = function () { try { porCima(); } catch (e) { console.warn('mouse por cima', e); } menuAntes(); };

// ---- cliques feitos pelo teclado ou pela gaveta: passam pelo mesmo caminho do toque ----
const naTela = b => { const p = WT.transformPoint(new DOMPoint(b.x, b.y)); toque({ clientX:p.x/DPR, clientY:p.y/DPR, pointerId:1, pointerType:'mouse' }); };
function constroi(k, i) { const antes = S.sel; S.sel = i; const m = Cam.naMundo(() => menuBtns(i)).find(b => b.build === k); if (!m) { S.sel = antes; return; } Cam.naMundo(() => mapaAntes({ pointerId:1 }, m.x, m.y)); S.sel = null; }
const mapaAntes = toqueMapa; window.toqueMapa = function (e, x, y) { solta(); if (armada) { const i = lugar(x, y); if (i != null && livre(i)) { const k = armada; if (!shift) armada = null; constroi(k, i); return; } armada = null; if (i == null) return; } mapaAntes(e, x, y); };
// no desafio Pacto a torre custa vida do portão, não ouro
const preco = k => PROG.regra('pacto') && !TT[k].arma ? { n:PROG.PACTO, ok:S.lives > PROG.PACTO, moeda:'coracao' } : { n:custoTorre(k), ok:S.gold >= custoTorre(k), moeda:'moeda' };
function torre(k) { if (!jogando() || !tiposOk().includes(k)) return; S.mira = null; if (S.sel != null && livre(S.sel)) return constroi(k, S.sel);   // já escolheu o lugar: constrói
  if (!preco(k).ok) { SFX.play('sem_ouro'); return; } S.sel = null; armada = armada === k ? null : k; armS = S; SFX.play('toque'); cursor(); }
const poder = k => { if (!jogando()) return; armada = null; S.sel = null; if (poderesFora()) return HAB_LIBERADAS.includes(k) && tocarHab(k); const b = habBtns().find(q => q.id === k); if (b) naTela(b); };
const habAntes = habBtns0; window.habBtns0 = () => habAntes().map(b => poderesFora() ? { ...b, r:-9, fora:true } : b);   // raio negativo: nenhum clique acerta; o lugar fica para o aviso e a dica
const onda = () => { if (jogando() && S.mode === 'build') naTela(BTN.wave); };
const velocidade = () => { if (jogando()) naTela(BTN.speed); };
const pausa = () => { if (UI.screen === 'game' && !S.end && S.mode !== 'chance') { S.paused = !S.paused; SFX.play('toque'); } };
const melhorar = () => { if (!jogando()) return; const i = S.sel ?? sobre().lugar; if (i == null || !S.towers[i]) return; S.sel = i; const m = Cam.naMundo(() => menuBtns(i)).find(b => b.up || b.fix); if (m && m.cost != null) Cam.naMundo(() => mapaAntes({ pointerId:1 }, m.x, m.y)); };
const comecar = () => { if (UI.screen === 'title') toque({ clientX:TELA.w/2, clientY:TELA.h/2, pointerId:1, pointerType:'mouse' }); };
const PODER_TECLA = ['q', 'w', 'e', 'r'];
function tecla(e) { shift = e.shiftKey; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase();
  if (e.target?.tagName === 'BUTTON' && (k === 'enter' || k === ' ')) return e.stopImmediatePropagation();   // o botão da página com foco usa a tecla; o jogo não
  if (k === 'f') { FS.toggle(); return e.preventDefault(); }
  if (k === 't') { troca(); return e.preventDefault(); }
  if (UI.screen === 'title') { if (k === 'enter' || k === ' ') { comecar(); e.preventDefault(); } return; }
  if (UI.screen !== 'game' || tourAtivo()) return;
  if (k === ' ' || k === 'p') return e.preventDefault();   // quem pausa é o jogo
  if (k === 'escape') { if (S.paused) pausa(); else if (S.mira) S.mira = null; else if (armada) armada = null; else if (S.sel != null || S.portaoSel) { S.sel = null; S.portaoSel = false; } else pausa(); return; }
  const n = '123456'.indexOf(k); if (n >= 0) torre(tiposOk()[n]);
  else if (PODER_TECLA.includes(k)) { const b = habBtns()[PODER_TECLA.indexOf(k)]; if (b) poder(b.id); }
  else if (k === 'enter') onda(); else if (k === 'v') velocidade(); else if (k === 'u') melhorar(); else if (k === 'm') { SFX.toggle(); }
  else return; e.preventDefault(); }   // 0 (zoom normal) o jogo já entende
addEventListener('keydown', tecla, true); addEventListener('keyup', e => { shift = e.shiftKey; });

// ---- retrato da partida para a gaveta ----
const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';   // enquanto a imagem não chega
const RET = {}, retrato = kind => { if (RET[kind]) return RET[kind]; const r = bestRetrato(kind); if (!r) return VAZIO; const q = document.createElement('canvas'), n = 144, e = Math.min(n/r.c.width, n/r.c.height); q.width = Math.round(r.c.width*e); q.height = Math.round(r.c.height*e);
  const g = q.getContext('2d'); g.imageSmoothingQuality = 'high';
  if ((Bichos.CAMPANHA || Bichos.livre(kind)) && r.c.height > r.c.width*1.15) { const h = r.c.height*.55, w = Math.min(r.c.width, h*1.3); q.width = n; q.height = Math.round(n*h/w); g.imageSmoothingQuality = 'high'; g.drawImage(r.c, (r.c.width - w)/2, 0, w, h, 0, 0, q.width, q.height); }   // bicho de pé: só cabeça e ombros, senão some no quadradinho (teste dos bichos)
  else g.drawImage(r.c, 0, 0, q.width, q.height); return RET[kind] = q.toDataURL(); };
const ICONES = {}, icone = k => ICONES[k] || (IM[k] ? ICONES[k] = IM[k].src : VAZIO);
function monstros() { const n = {}; const soma = (k, q = 1) => { n[k] = (n[k] || 0) + q; };
  if (PROG.regra('neblina')) return [];
  if (S.mode === 'wave') { S.list.slice(S.list.length - S.queue).forEach(x => soma(x.kind)); S.trolls.forEach(t => t.state !== 'die' && soma(t.kind)); }
  else if (Bichos.listaMuda(PROG.faseD())) { if (S.pcOnda?.w !== S.wave) S.pcOnda = { w:S.wave, L:waveList(S.wave).map(x => x.kind) }; S.pcOnda.L.forEach(k => soma(k)); }   // bichos novos: quem vem mesmo na onda (nas fases e no Sertão não são os trolls e aranhas da contagem)
  else { const c = waveCounts(S.wave), N = { nt:'troll', ns:'aranha', ng:'gnomo', nc:'cura', nd:'dragao', nsa:'saci', nj:'jabuti', nz:'corposeco', nsp:'sapo', ncu:'cuia' }; for (const q in N) if (c[q]) soma(N[q], c[q]); const ch = chefeDe(S.wave); if (ch) soma(ch); }
  const chefe = k => CHEFE.includes(k) ? 1 : 0, L = Object.entries(n).sort((a, b) => chefe(b[0]) - chefe(a[0]) || b[1] - a[1]), cabem = L.length > 4 ? 3 : 4;   // o chefão primeiro, depois os mais numerosos; o que não cabe vira "+N"
  const vistos = L.slice(0, cabem).map(([k, q]) => ({ n:q, nome:NOMES[k] || k, img:retrato(k) })), resto = L.slice(cabem);
  if (resto.length) vistos.push({ mais:resto.reduce((a, [, q]) => a + q, 0), nome:resto.map(([k]) => NOMES[k] || k).join(', ') });
  return vistos; }
function estado() { const g = UI.screen === 'game'; return { joga:g && !S.end, ativo:jogando(), modo:S.mode, onda:S.wave + 1, falta:S.mode === 'wave' ? S.queue + S.trolls.filter(t => t.state !== 'die').length : 0, seg:Math.ceil(S.next || 0), armada, mira:S.mira,
  monstros:g ? monstros() : [], torres:tiposOk().map((k, i) => ({ k, nome:TT[k].nome, custo:preco(k).n, ok:preco(k).ok, moeda:icone(preco(k).moeda), img:icone(ICONE[k]), tecla:String(i + 1) })),
  poderes:habBtns().map((b, i) => ({ k:b.id, nome:HAB[b.id].nome, tem:HAB_LIBERADAS.includes(b.id), img:icone(HAB_ICONE[b.id]), cd:Math.ceil(S.hab[b.id]?.cd || 0), custo:habOuro(b.id), ok:S.gold >= habOuro(b.id), tecla:PODER_TECLA[i].toUpperCase() })) }; }

// ---- o que a gaveta mostra ----
const poe = (alvo, html) => { if (alvo._h === html) return; const foco = [...alvo.children].indexOf(document.activeElement); alvo._h = html; alvo.innerHTML = html; alvo.children[foco]?.focus(); };   // só mexe na tela quando muda
const mostra = s => { $('#pc-jogo').hidden = !s.joga; $('#pc-menu').hidden = s.joga; if (!s.joga) return;
  $('#pc-ot').textContent = 'Onda ' + s.onda; const vem = s.modo === 'build'; $('#pc-os').textContent = vem ? `vem em ${s.seg}s` : ''; $('#pc-onda').disabled = !vem || !s.ativo; $('#pc-onda span').textContent = vem ? 'Chamar onda' : s.falta === 1 ? 'Falta 1 monstro' : `Faltam ${s.falta} monstros`;
  poe($('#pc-mons'), s.monstros.map(m => m.mais ? `<div class="mon mais" title="${m.nome}">+${m.mais}</div>` : `<div class="mon" title="${m.nome}"><img src="${m.img}" alt="${m.nome}">${m.n}</div>`).join(''));
  poe($('#pc-torres'), s.torres.map(t => `<button class="linha ${s.armada === t.k ? 'on' : ''}" data-t="${t.k}" ${t.ok && s.ativo ? '' : 'disabled'}><kbd>${t.tecla}</kbd><img class="ic" src="${t.img}" alt=""><span class="n lil">${t.nome}</span><span class="preco lil"><img src="${t.moeda}" alt="">${t.custo}</span></button>`).join(''));
  poe($('#pc-pods'), s.poderes.map(p => `<button class="pod ${s.mira === p.k ? 'on' : ''}" data-p="${p.k}" title="${p.nome}" ${p.tem && !p.cd && p.ok && s.ativo ? '' : 'disabled'}><kbd>${p.tecla}</kbd><img src="${p.img}" alt=""><span>${p.nome}</span>${p.cd ? `<em class="espera">${p.cd}s</em>` : `<em class="${p.ok ? '' : 'falta'}"><img src="assets/hud/moeda.png" alt="ouro">${p.custo}</em>`}</button>`).join('')); };
let apertado = false; painel.addEventListener('pointerdown', () => { apertado = true; }); for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => setTimeout(() => { apertado = false; }, 60));   // trocar o botão entre apertar e soltar perderia o clique
atualiza = () => { if (!apertado && !painel.hidden && window.__READY && !emCheia()) mostra(estado()); }; setInterval(atualiza, 200);
$('#pc-torres').onclick = v => { const b = v.target.closest('[data-t]'); if (b) torre(b.dataset.t); };
$('#pc-torres').onmouseover = v => { const b = v.target.closest('[data-t]:not([disabled])'); ajuda = b ? b.dataset.t : null; }; $('#pc-torres').onmouseleave = () => ajuda = null;
$('#pc-pods').onclick = v => { const b = v.target.closest('[data-p]'); if (b) poder(b.dataset.p); };
$('#pc-onda').onclick = () => onda();
$('#pc-painel').addEventListener('click', semFoco);
});
})();
