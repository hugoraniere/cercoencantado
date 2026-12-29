// Calango, o bicho comum do Sertão na Campanha: só o desenho (as regras ficam com o jogo). Toca os quadros gravados por ../atlas.py.
// Medidas em pontos do mapa, tempos em segundos, ang em radianos na tela (0 direita, +90 graus para baixo, de frente). (x, y): o chão entre as quatro patas.
window.Calango = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, G = Math.PI/180, S = Math.sin, C = Math.cos;
const RABO = { voa:.42, bate:2.1, some:.5 }, CAIDO = 1.25, SOME = .35;   // rabo solto: quanto voa, até quando se debate, em quanto tempo some; queda: quanto dura no chão e em quanto tempo some
let D = null, IM = {};
const CAM = {}, CORES = ['chapeu', 'gibao'];   // as camadas, na ordem em que o nível as soma
let NIV = 1;
// o corpo é uma folha só, para os três níveis; o 2 ganha o chapéu e o 3 o chapéu e o gibão, desenhados por cima.
// Vem com a partida: anda e atos. Depois dela (bichos.js resto): a fuga sem rabo, o chapéu e o gibão.
function usa(n) { NIV = tem(n) ? n || 1 : 1; return NIV; }
const img = REDE.imagem;
const json = src => fetch(src).then(r => r.json());
const folhas = async (dir, nomes) => Promise.all(nomes.map(async q => { IM[q] = await img(`${dir}${q}.webp?v=1`); }));
const camada = async (dir, c) => { const [d] = await Promise.all([json(`${dir}${c}.json?v=1`), folhas(dir, [c])]); CAM[c] = d; };
const mais = dir => Promise.all([folhas(dir, ['foge']), camada(dir, 'chapeu'), camada(dir, 'gibao')]);
const tem = n => !(n > 1) || !!(CAM.chapeu && (n < 3 || CAM.gibao));
async function load(dir) {
  const [d] = await Promise.all([json(dir + 'calango.json?v=1'), folhas(dir, ['anda', 'atos'])]); D = d; }
function peca(g, q, folha, x, y, mir, gira) { if (!q) return; const [sx, sy, w, h, ax, ay] = q; g.save(); g.translate(x, y); g.scale(mir/D.k, 1/D.k); if (gira) g.rotate(gira);
  g.drawImage(IM[folha], sx, sy, w, h, -ax, -ay, w, h); g.restore(); }
function quadro(g, folha, n, x, y, mir = 1, gira = 0) { peca(g, D[folha][n], folha, x, y, mir, gira);
  for (let c = 0; c < NIV - 1; c++) { const k = CORES[c]; peca(g, CAM[k].q[`${folha}:${n}`], k, x, y, mir, gira); } }
function sombra(g, x, y, rx, alt = 0, f = 1) { if (!(f > 0)) return; g.save(); g.translate(x, y); if (typeof Sombra !== 'undefined') Sombra.chao(g, rx, alt, f); else { g.globalAlpha *= .28*f; g.fillStyle = '#2a1a0a'; g.beginPath(); g.ellipse(0, 0, rx*(1 - alt/90), rx*.4*(1 - alt/90), 0, 0, 7); g.fill(); } g.restore(); }
// qual desenho usar: de 7,5 em 7,5 graus (15 na fuga), com folga para não ficar trocando na divisa. v: guarda do bicho, um objeto { } por monstro
function vista(v, ang, P) { const a = ((ang/G + 540) % 360) - 180, m = Math.abs(a) > 90 ? -1 : 1, b = m > 0 ? a : a > 0 ? 180 - a : -180 - a; if (v.a == null || v.P !== P) { v.P = P; v.m = m; v.a = Math.round(b/P)*P; }
  if (m !== v.m && Math.abs(b) < 88) v.m = m; if (Math.abs(b - v.a) > P*.6) v.a = cl(Math.round(b/P)*P, -90, 90); return v; }
// andando. dist: quanto já andou na estrada (o pé não patina); foge: sem o rabo
function anda(g, x, y, ang, dist, v, { foge = false, parado = false, nivel = 1 } = {}) { usa(nivel); const semRabo = foge && !!IM.foge; vista(v, ang, semRabo ? D.foge_passo : D.passo); const n = semRabo ? D.foge_fases : D.fases, f = (((dist/D.volta + (v.m < 0 ? .5 : 0)) % 1) + 1) % 1; sombra(g, x, y, 22 + 9*Math.abs(C(ang)));
  if (parado && !semRabo) quadro(g, 'anda', 'p' + v.a, x, y, v.m); else quadro(g, semRabo ? 'foge' : 'anda', `${semRabo ? 'f' : 'a'}${v.a}_${Math.floor(f*n)}`, x, y, v.m); }
// golpe da língua, de lado. mir: 1 olha para a direita. (tx, ty): onde a ponta encosta; encosta em D.golpe.bate. Devolve a ponta, ou null
function golpe(g, x, y, mir, t, tx, ty, nivel = 1) { usa(nivel); const J = D.golpe, i = cl(Math.floor(t*D.fps + .001), 0, J.lingua.length - 1), [rx, ry, L, onda] = J.lingua[i]; sombra(g, x, y, 31); quadro(g, 'atos', 'golpe' + i, x, y, mir); if (L <= 0) return null;
  const [sx, sy, w, h, , cy] = D.atos.lingua, e = 1/(D.k*1.5), dx = (tx - x)*mir - rx, dy = ty - y - ry, tot = Math.max(6, Math.hypot(dx, dy)*L), a = Math.atan2(dy, dx), b = J.bola, cr = Math.min(1, .45 + 2.2*L), pb = Math.min(tot, b*e*cr), N = 24, cabo = tot - pb, grosso = e*Math.max(cr, .8);
  g.save(); g.translate(x, y); g.scale(mir, 1); g.translate(rx, ry); g.rotate(a); const alto = k => onda*S(Math.PI*k)*(.4 + .6*k);
  for (let j = 0; j < N && cabo > 0; j++) { const k = j/N; g.drawImage(IM.atos, sx + k*(w - b), sy, (w - b)/N, h, k*cabo, alto(k*cabo/tot) - cy*grosso, cabo/N + .35, h*grosso); }
  g.drawImage(IM.atos, sx + w - b, sy, b, h, cabo, alto(cabo/tot) - cy*e*cr, pb, h*e*cr); g.restore(); return [x + (rx + C(a)*tot)*mir, y + ry + S(a)*tot]; }
// o rabo que se soltou. (x, y, ang): onde e para onde o bicho ia naquela hora. Desenhar no chão, antes dos monstros. Devolve false quando acabou
const raboDura = () => RABO.bate + RABO.some;
function rabo(g, x, y, ang, t) { usa(1); if (t < 0 || t >= raboDura()) return false; const k = cl(t/RABO.voa), c = C(ang), s = S(ang), alt = 26*4*k*(1 - k) + (t > RABO.voa && t < RABO.voa + .2 ? 5*S(Math.PI*(t - RABO.voa)/.2) : 0), d = 30 + 56*k, X = x - d*c, Y = y - (11 + 19*s)*(1 - k) - 13*s*k + 9*k*Math.abs(c), m = c > 0 ? -1 : 1, gira = cl(-s, -1, 1)*(c > 0 ? -1 : 1)*-.5 + (1 - k)*.9*m;
  const vel = 3.4*(1 - .72*cl((t - .5)/(RABO.bate - .5))), fase = .5*((3.4 + vel)*t), i = Math.floor((fase % 1)*12) % 12, kn = (t - RABO.bate)/RABO.some; if (!(kn > .22)) { sombra(g, X, Y + 3, 12, alt*1.5, .8); quadro(g, 'atos', 'rabo' + i, X, Y - alt, m, gira*m); } Poeira.nuvem(g, X, Y + 4, kn, { larg:54, alto:20, n:4, forca:1, cobre:true }); return true; }
// queda, já sem rabo (se morrer com ele, solte o rabo no mesmo instante). Cai de costas, desmaia e some na poeira. Devolve false quando acabou
const morteDura = () => CAIDO + SOME + .45, nuvemK = t => (t - CAIDO + .06)/.7;   // nuvemK: a nuvem (poeira.js); corpo e chapéu saem inteiros, de uma vez, com ela já fechada na frente
function morre(g, x, y, mir, t, nivel = 1) { usa(nivel); if (t >= morteDura()) return false; const kn = nuvemK(t), alt = t < .38 ? 24*S(Math.PI*cl((t - .08)/.3)) : 0; if (!(kn > .22)) { sombra(g, x - 14*mir*sm(t/.4), y, 24 + 8*sm((t - .3)/.1), alt); quadro(g, 'atos', 'morte' + Math.min(Math.floor(t*D.fps + .001), Math.round(CAIDO*D.fps)), x, y, mir); }
  if (t > .38 && t < .75) for (const l of [-1, 1]) Poeira.tufo(g, x - 14*mir + l*20, y + 5, (t - .38)/.37, { larg:22, lado:l });   // poeira da pancada no chão
  Poeira.nuvem(g, x - 15*mir, y + 8, kn, { larg:94, alto:32, n:6, forca:1, cobre:true }); chapeu(g, x, y, mir, t); return true; }
// o chapéu (níveis 2 e 3) sai voando na pancada para a frente (o corpo cai para trás) e some junto com o corpo
function chapeu(g, x, y, mir, t) { const q = NIV > 1 && CAM.chapeu.chapeu, k = cl((t + .05)/.65), kn = nuvemK(t); if (!q) return; const X = x + mir*(q[0] + 42*k), alt = 40*4*k*(1 - k) + (k >= 1 && t < .82 ? 5*S(Math.PI*cl((t - .64)/.18)) : 0), Y = y + (q[1] - 9)*(1 - k) - 7*k - alt;
  if (!(kn > .22)) { sombra(g, X, y + 3, 11, alt, .8*k); peca(g, CAM.chapeu.q['atos:chapeu'], 'chapeu', X, Y, mir, 2*Math.PI*sm(k)*mir); } Poeira.nuvem(g, X, y + 1, kn, { larg:46, alto:22, n:3, forca:1, cobre:true }); }
return { load, mais, tem, anda, golpe, rabo, morre, raboDura, morteDura, get D() { return D; } };
})();
