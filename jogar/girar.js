// girar.js: o celular em pé. O jogo só se joga deitado; quem está em pé vê "Gire o celular" (#rot, no index.html).
// Com a rotação travada, ou dentro de um app que não gira (o navegador do Instagram, por exemplo), girar não muda nada e a pessoa ficava presa ali (29/12).
// O botão "Não girou? Toque aqui" resolve: tenta a tela cheia travada na horizontal e, onde o navegador não deixa, desenha o jogo já deitado na tela em pé: é só virar o aparelho.
// Girar.on: a página está em pé e o jogo desenhado de lado. O index.html pergunta o tamanho (LARG, ALTU) e a borda segura a ele; os toques chegam já convertidos.
const Girar = (() => {
const CHAVE = 'spellguard-deitado', ESPERA = 900;   // ESPERA: ms para a tela cheia e a trava responderem
const raiz = document.documentElement, bt = document.querySelector('#rot button'), EM_PE = matchMedia('(orientation:portrait) and (pointer:coarse)'), G = { on:false, borda };
let quis = false; try { quis = sessionStorage.getItem(CHAVE) === '1'; } catch (e) {}   // trocar de mapa recarrega a página: não pergunta de novo
function aplica() { const v = quis && EM_PE.matches; if (v === G.on) return; G.on = v; raiz.classList.toggle('virado', v); window.resize?.(); }
// o alto do aparelho vira a esquerda do jogo: ponto (x, y) da tela = (y, largura - x) no jogo. Primeiro ouvinte da página: os outros já recebem a posição convertida
function vira(e) { if (!G.on) return; const x = e.clientY, y = innerWidth - e.clientX;
  Object.defineProperties(e, { clientX:{ value:x }, clientY:{ value:y } }); }
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) addEventListener(ev, vira, { capture:true, passive:true });
// retângulo livre da câmera e da barra de gestos, em pontos do jogo
function borda(el) { const r = el.getBoundingClientRect(); return G.on ? { left:r.top, right:r.bottom, top:innerWidth - r.right, bottom:innerWidth - r.left, width:r.height, height:r.width } : r; }
async function trava() { const pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen; if (!pede || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return;
  await pede.call(raiz, { navigationUI:'hide' }); await screen.orientation.lock('landscape'); }
bt.onclick = () => { window.medir?.('girou', 'não gira', performance.now()/1000); quis = true; try { sessionStorage.setItem(CHAVE, '1'); } catch (e) {}
  Promise.race([trava().catch(() => {}), new Promise(ok => setTimeout(ok, ESPERA))]).then(aplica); };
EM_PE.addEventListener?.('change', aplica); bt.hidden = false; aplica();
return G; })();
