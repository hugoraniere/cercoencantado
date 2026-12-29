// Calango, o bicho comum do Sertão na Campanha: só o desenho (as regras ficam com o jogo). Toca os quadros gravados por ../atlas.py.
// Medidas em pontos do mapa, tempos em segundos, ang em radianos na tela (0 direita, +90 graus para baixo, de frente). (x, y): o chão entre as quatro patas.
window.Calango = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, G = Math.PI/180, S = Math.sin, C = Math.cos;
const RABO = { voa:.42, bate:2.1, some:.5 }, CAIDO = 1.25, SOME = .35;   // rabo solto: quanto voa, até quando se debate, em quanto tempo some; queda: quanto dura no chão e em quanto tempo some
let D = null, M2 = null, IM = {}, NIV = 1;   // D: folha do nível 1; M2: o chapéu e o gibão
// O bicho é montado em peças (corpo, rabo em duas partes, 4 patas em duas partes), gravadas por frentes/campanha-fases/bichos/calango/grava_pecas.py.
// Cada uma das 13 vistas (de 15 em 15 graus) é um desenho só, parado; o passo, o golpe e a fuga são conta, contínuos. O nível 2 pinta o chapéu por cima e o 3 também o gibão.
// Vem com a partida: o nível 1 inteiro. Depois dela (bichos.js resto): o chapéu e o gibão.
function usa(n) { NIV = tem(n) ? n || 1 : 1; return NIV; }
const img = REDE.imagem;
const json = src => fetch(src).then(r => r.json());
const tem = n => !(n > 1) || !!M2;
const folha = async (dir, n) => { const [d, i] = await Promise.all([json(`${dir}${n}.json?v=1`), img(`${dir}${n}.webp?v=1`)]); IM[n] = i; return d; };
// peças de cada vista já na ordem de desenhar: [nome, recorte do nível 1, do 2, do 3]
const junta = () => { for (const a in D.v) D.v[a].p = D.v[a].o.flatMap(n => n === 'rabo1' ? ['toco', n] : n).map(n => [n, D.q[`${a}:${n}`], M2 && M2.q[`${a}:${n}:2`], M2 && M2.q[`${a}:${n}:3`]]); };
async function load(dir) { D = await folha(dir, 'calango'); junta(); await prepara(); }
async function mais(dir) { M2 = await folha(dir, 'niveis'); junta(); }
const pinta = (g, i, q) => { const k = D.k; g.drawImage(i, q[0], q[1], q[2], q[3], q[4], q[5], q[2]/k, q[3]/k); };
function camadas(g, q1, q2, q3) { if (q1) pinta(g, IM.calango, q1); if (NIV > 1 && q2) pinta(g, IM.niveis, q2); if (NIV > 2 && q3) pinta(g, IM.niveis, q3); }
const nomeada = (g, n) => camadas(g, D.q[n], M2 && M2.q[n + ':2'], M2 && M2.q[n + ':3']);
// leva a peça presa em (px, py) e que termina em (qx, qy) até o lugar: o começo anda (ax, ay) e a ponta (bx, by); no meio, a mistura dos dois
function leva(g, px, py, qx, qy, ax, ay, bx, by) { const ex = qx - px, ey = qy - py, e = ex*ex + ey*ey, u = e ? (bx - ax)/e : 0, v = e ? (by - ay)/e : 0, o = px*ex + py*ey; g.transform(1 + u*ex, v*ex, u*ey, 1 + v*ey, ax - u*o, ay - v*o); }
const PASSO = 8.8, APOIO = .62, ALTO = 2.6, SOLO = .62, FASE = { FR:0, HL:0, FL:.5, HR:.5 };   // em pontos do mapa: comprimento do passo, parte dele com o pé no chão, altura do pé, chão visto de cima
// monta a vista a, com o chão em (0, 0). f: fase do passo (0 a 1); anda: 0 parado, 1 andando; semRabo; (tx, ty): empurrão no corpo com os pés no lugar; rb: rabo de lado; cab: quadro da cabeça no golpe
function monta(g, a, f, anda, semRabo, tx = 0, ty = 0, rb = 0, cab = null) {
  const V = D.v[a], r = a*G, ux = C(r), uy = SOLO*S(r), lx = -S(r), ly = SOLO*C(r), s0 = anda*S(2*Math.PI*f), dy = ty - .3*C(4*Math.PI*f)*anda, X = V.eixo, ex = X[2] - X[0], ey = X[3] - X[1], c = ex*ex + ey*ey, mx = (X[0] + X[2])/2, my = (X[1] + X[3])/2;
  const longo = c > 64, tronco = (x, y) => -1.6*s0*(longo ? ((x - mx)*ex + (y - my)*ey)/Math.max(c, 625) : .3), onda = k => k**1.6*(2.6*anda*S(2*Math.PI*(f - .12) - 1.7*k) + rb), R = V.rabo;
  for (const [n, q1, q2, q3] of V.p) { const parte = n[4] || n[2], rabo = n[0] === 'r' || n === 'toco'; if (!q1 || rabo && semRabo !== (n === 'toco')) continue; g.save();
    if (n === 'corpo') { const w0 = tronco(X[0], X[1]), w1 = tronco(X[2], X[3]); if (longo) leva(g, X[0], X[1], X[2], X[3], tx + lx*w0, dy + ly*w0, tx + lx*w1, dy + ly*w1); else g.translate(tx + lx*w0, dy + ly*w0);
      if (cab) { nomeada(g, 'g0:tronco'); nomeada(g, cab); g.restore(); continue; } }
    else if (rabo) { const m0 = (R[0] + R[2])/2, m1 = (R[1] + R[3])/2, ponta = n === 'rabo2', x0 = ponta ? m0 : R[0], y0 = ponta ? m1 : R[1], x1 = ponta ? R[2] : m0, y1 = ponta ? R[3] : m1, w0 = tronco(x0, y0) + onda(ponta ? .5 : 0), w1 = tronco(x1, y1) + onda(ponta ? 1 : .5);
      leva(g, x0, y0, x1, y1, tx + lx*w0, dy + ly*w0, tx + lx*w1, dy + ly*w1); }
    else { const k = n.slice(0, 2), P = V[k], fp = (f + FASE[k]) % 1, no = fp < APOIO, j = no ? 0 : (fp - APOIO)/(1 - APOIO), d = anda*PASSO*(no ? .5 - fp/APOIO : sm(j) - .5), h = no ? 0 : anda*ALTO*S(Math.PI*j), bx = ux*d, by = uy*d - h;   // a parte 0 é a coxa, que vai com o corpo; a 2 é o pé: anda inteiro
      if (parte === '2') g.translate(bx, by); else if (parte === '0') { const w = tronco(P[0], P[1]); g.translate(tx + lx*w, dy + ly*w); } else { const w = tronco(P[0], P[1]); leva(g, P[0], P[1], P[2], P[3], tx + lx*w, dy + ly*w, bx, by); } }
    camadas(g, q1, q2, q3); g.restore(); } }
// as poses que se repetem ficam prontas, numa folha por vista, nível e com ou sem rabo (o passo em 12 fases, como na arte antiga, e o parado) e numa do golpe (um quadro por casa): montar as peças a
// cada quadro pesava no celular com o bando cheio (+6 ms por quadro com 30 deles e a CPU 6x mais lenta). As do nível 1 são feitas no carregamento (uns 25 MB no celular); as outras, na primeira
// vez que aparecem. Passando de TETO bytes sai a folha sem uso há mais tempo; se todas estão em uso, monta na hora. Desenho maior que a folha (retrato, zoom) também
const FASES = 12, COLUNAS = 6, TETO = 40e6, ZMAX = 2.25, FOLHAS = new Map(); let bytes = 0;
const bate = (g, i) => { const ti = i/D.fps; monta(g, 0, 0, 0, false, passa(ti, IDA), passa(ti, ALT_), passa(ti, RABADA), `g${i}:cab`); };
function pose(g, tipo, a, i) { if (tipo === 'golpe') bate(g, i); else monta(g, a, i < FASES ? i/FASES : 0, i < FASES ? 1 : 0, tipo === 'foge'); }
function joga(n) { const f = FOLHAS.get(n); if (f) { bytes -= 4*f.c.width*f.c.height; f.c.width = f.c.height = 0; FOLHAS.delete(n); } }
// até onde as poses de uma folha chegam, em pontos do mapa: todas sobrepostas num rascunho pequeno, lido uma vez
let RASC = null; function caixa(tipo, a, total) { const N = 128, e = .5; if (!RASC) { const c = document.createElement('canvas'); c.width = c.height = N; RASC = c.getContext('2d', { willReadFrequently:true }); }
  RASC.setTransform(1, 0, 0, 1, 0, 0); RASC.clearRect(0, 0, N, N); for (let i = 0; i < total; i++) { RASC.save(); RASC.setTransform(e, 0, 0, e, N/2, N/2); pose(RASC, tipo, a, i); RASC.restore(); }
  const d = RASC.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = 0, y1 = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y*N + x)*4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  return [x0 - 1, y0 - 1, x1 + 1, y1 + 1].map(q => (q - N/2)/e); }
function folha1(tipo, a, z) { const n = tipo + a + '/' + NIV, agora = performance.now(); let f = FOLHAS.get(n); if (f && f.z === z) { f.uso = agora; return f; } joga(n);
  const total = tipo === 'golpe' ? D.golpe.lingua.length : FASES + 1, [x0, y0, x1, y1] = caixa(tipo, a, total), w = Math.ceil((x1 - x0)*z), h = Math.ceil((y1 - y0)*z), W = w*COLUNAS, H = h*Math.ceil(total/COLUNAS);
  while (bytes + 4*W*H > TETO) { let velha = null; for (const [k, q] of FOLHAS) if (agora - q.uso > 2000 && (!velha || q.uso < FOLHAS.get(velha).uso)) velha = k; if (!velha) return null; joga(velha); }
  const c = document.createElement('canvas'); c.width = W; c.height = H; bytes += 4*W*H; const g = c.getContext('2d');
  for (let i = 0; i < total; i++) { g.save(); g.setTransform(z, 0, 0, z, w*(i % COLUNAS) - x0*z, h*Math.floor(i/COLUNAS) - y0*z); pose(g, tipo, a, i); g.restore(); }
  f = { c, z, w, h, x0, y0, uso:agora }; FOLHAS.set(n, f); return f; }
const ESCALA = 1.105, tamanho = () => typeof SC === 'undefined' ? 0 : Math.min(ZMAX, Math.ceil(8*1.25*ESCALA*SC)/8);   // ESCALA: a de bichos.js (CAL.esc); SC: a da tela (index.html); 1.25: pontos a mais que a tela, porque no tamanho exato e em posição quebrada o traço amolece
function pronta(g, tipo, a, i) { const z = tamanho(), T = g.getTransform(), f = z && Math.hypot(T.a, T.b) <= z*1.1 && folha1(tipo, a, z); if (!f) return false;
  g.drawImage(f.c, f.w*(i % COLUNAS), f.h*Math.floor(i/COLUNAS), f.w, f.h, f.x0, f.y0, f.w/f.z, f.h/f.z); return true; }
async function prepara() { for (const [tipo, a] of [...Object.keys(D.v).map(a => ['anda', a]), ['golpe', 0]]) { await (typeof Carga === 'undefined' ? new Promise(ok => setTimeout(ok)) : Carga.folga()); const z = tamanho(); if (!z) return; NIV = 1; folha1(tipo, a, z); } }   // uma folha por quadro, para não travar a partida já aberta
function poe(g, x, y, mir, gira, faz) { g.save(); g.translate(x, y); if (mir < 0) g.scale(-1, 1); if (gira) g.rotate(gira); faz(); g.restore(); }
function sombra(g, x, y, rx, alt = 0, f = 1) { if (!(f > 0)) return; g.save(); g.translate(x, y); if (typeof Sombra !== 'undefined') Sombra.chao(g, rx, alt, f); else { g.globalAlpha *= .28*f; g.fillStyle = '#2a1a0a'; g.beginPath(); g.ellipse(0, 0, rx*(1 - alt/90), rx*.4*(1 - alt/90), 0, 0, 7); g.fill(); } g.restore(); }
// qual desenho usar: de 7,5 em 7,5 graus, com folga para não ficar trocando na divisa. v: guarda do bicho, um objeto { } por monstro
function vista(v, ang, P) { const a = ((ang/G + 540) % 360) - 180, m = Math.abs(a) > 90 ? -1 : 1, b = m > 0 ? a : a > 0 ? 180 - a : -180 - a; if (v.a == null) { v.m = m; v.a = Math.round(b/P)*P; }
  if (m !== v.m && Math.abs(b) < 88) v.m = m; if (Math.abs(b - v.a) > P*.6) v.a = cl(Math.round(b/P)*P, -90, 90); return v; }
// andando. dist: quanto já andou na estrada (o pé não patina); foge: sem o rabo
function anda(g, x, y, ang, dist, v, { foge = false, parado = false, nivel = 1 } = {}) { usa(nivel); vista(v, ang, D.passo); const f = (((dist/D.volta + (v.m < 0 ? .5 : 0)) % 1) + 1) % 1; sombra(g, x, y, 22 + 9*Math.abs(C(ang)));
  const i = parado ? FASES : Math.round(f*FASES) % FASES, tipo = foge ? 'foge' : 'anda'; poe(g, x, y, v.m, 0, () => pronta(g, tipo, v.a, i) || monta(g, v.a, f, parado ? 0 : 1, foge)); }
// golpe da língua, de lado. mir: 1 olha para a direita. (tx, ty): onde a ponta encosta; encosta em D.golpe.bate. Devolve a ponta, ou null
const passa = (t, P) => { for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1])*sm((t - P[i - 1][0])/(P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
// o corpo recua, empina e avança com os pés no lugar (os mesmos números de golpe.py, em pontos do mapa); a boca e a cabeça são quadros
const IDA = [[0, 0], [.2, -7.4], [.28, -7.8], [.37, 4.4], [.52, 3.4], [.7, -.8], [.9, 0]], ALT_ = [[0, 0], [.2, 3], [.28, 3.2], [.37, -.4], [.52, 0], [.7, .8], [.9, 0]], RABADA = [[0, 0], [.26, -4], [.4, 3.4], [.56, 2], [.8, -1.2], [1.05, 0]];
function golpe(g, x, y, mir, t, tx, ty, nivel = 1) { usa(nivel); const J = D.golpe, i = cl(Math.floor(t*D.fps + .001), 0, J.lingua.length - 1), [rx, ry, L, onda] = J.lingua[i]; sombra(g, x, y, 31); poe(g, x, y, mir, 0, () => pronta(g, 'golpe', 0, i) || bate(g, i)); if (L <= 0) return null;
  const [sx, sy, w, h, , cy] = D.q['l:l'], e = 1/(D.k*1.5), dx = (tx - x)*mir - rx, dy = ty - y - ry, tot = Math.max(6, Math.hypot(dx, dy)*L), a = Math.atan2(dy, dx), b = J.bola, cr = Math.min(1, .45 + 2.2*L), pb = Math.min(tot, b*e*cr), N = 24, cabo = tot - pb, grosso = e*Math.max(cr, .8);
  g.save(); g.translate(x, y); g.scale(mir, 1); g.translate(rx, ry); g.rotate(a); const alto = k => onda*S(Math.PI*k)*(.4 + .6*k);
  for (let j = 0; j < N && cabo > 0; j++) { const k = j/N; g.drawImage(IM.calango, sx + k*(w - b), sy, (w - b)/N, h, k*cabo, alto(k*cabo/tot) - cy*grosso, cabo/N + .35, h*grosso); }
  g.drawImage(IM.calango, sx + w - b, sy, b, h, cabo, alto(cabo/tot) - cy*e*cr, pb, h*e*cr); g.restore(); return [x + (rx + C(a)*tot)*mir, y + ry + S(a)*tot]; }
// o rabo que se soltou. (x, y, ang): onde e para onde o bicho ia naquela hora. Desenhar no chão, antes dos monstros. Devolve false quando acabou
const raboDura = () => RABO.bate + RABO.some;
function rabo(g, x, y, ang, t) { usa(1); if (t < 0 || t >= raboDura()) return false; const k = cl(t/RABO.voa), c = C(ang), s = S(ang), alt = 26*4*k*(1 - k) + (t > RABO.voa && t < RABO.voa + .2 ? 5*S(Math.PI*(t - RABO.voa)/.2) : 0), d = 30 + 56*k, X = x - d*c, Y = y - (11 + 19*s)*(1 - k) - 13*s*k + 9*k*Math.abs(c), m = c > 0 ? -1 : 1, gira = cl(-s, -1, 1)*(c > 0 ? -1 : 1)*-.5 + (1 - k)*.9*m;
  const vel = 3.4*(1 - .72*cl((t - .5)/(RABO.bate - .5))), fase = .5*((3.4 + vel)*t), i = Math.floor((fase % 1)*12) % 12, kn = (t - RABO.bate)/RABO.some; if (!(kn > .22)) { sombra(g, X, Y + 3, 12, alt*1.5, .8); poe(g, X, Y - alt, m, gira*m, () => pinta(g, IM.calango, D.q[`r${i}:r`])); } Poeira.nuvem(g, X, Y + 4, kn, { larg:54, alto:20, n:4, forca:1, cobre:true }); return true; }
// queda, já sem rabo (se morrer com ele, solte o rabo no mesmo instante). Cai de costas, desmaia e some na poeira. Devolve false quando acabou
const morteDura = () => CAIDO + SOME + .45, nuvemK = t => (t - CAIDO + .06)/.7;   // nuvemK: a nuvem (poeira.js); corpo e chapéu saem inteiros, de uma vez, com ela já fechada na frente
// os 4 desenhos da queda (pancada, giro, caído, desmaiado); o resto é conta: os números de morte.py, em pontos do mapa
const PARA_TRAS = [[0, -6.8], [.36, -10.4], [.6, -11.6]], TREME = [[.38, 0], [.44, 1], [.76, .3]], baque = (t, t0, f) => t >= t0 && t < t0 + .13 ? f*(1 - (t - t0)/.13)**2 : 0;
function tomba(g, x, y, mir, t) { const alto = t < .36 ? 22.4 + 43*t - 230*t*t : 0; let n, h, gira = 0, am = 0;
  if (t < .2) { n = 'bate'; h = alto + 1.2; gira = -1.45*(t/.2)**1.25; }
  else if (t < .36) { n = 'vira'; h = Math.max(alto, 11.6); gira = .45 - .85*(t - .2)/.16; }
  else if (t < .8) { const q = (t - .48)/.14; n = 'caiu'; am = baque(t, .36, .17) + baque(t, .62, .07); h = 8.4*(1 - am) + (q > 0 && q < 1 ? 2.8*(1 - (q*2 - 1)**2) : 0); gira = .02*S(2*Math.PI*(t - .36)/.1)*passa(t, TREME); }
  else { n = 'fraco'; am = baque(t, .8, .06) + .012*S(2*Math.PI*(t - .8)/.5); h = 8.4*(1 - am); }
  poe(g, x, y, mir, 0, () => { g.translate(passa(t, PARA_TRAS), -h); g.rotate(gira); g.scale(1 + am, 1 - am); nomeada(g, `m${n}:m`); }); }
function morre(g, x, y, mir, t, nivel = 1) { usa(nivel); if (t >= morteDura()) return false; const kn = nuvemK(t), alt = t < .38 ? 24*S(Math.PI*cl((t - .08)/.3)) : 0; if (!(kn > .22)) { sombra(g, x - 14*mir*sm(t/.4), y, 24 + 8*sm((t - .3)/.1), alt); tomba(g, x, y, mir, Math.min(t, CAIDO)); }
  if (t > .38 && t < .75) for (const l of [-1, 1]) Poeira.tufo(g, x - 14*mir + l*20, y + 5, (t - .38)/.37, { larg:22, lado:l });   // poeira da pancada no chão
  Poeira.nuvem(g, x - 15*mir, y + 8, kn, { larg:94, alto:32, n:6, forca:1, cobre:true }); chapeu(g, x, y, mir, t); return true; }
// o chapéu (níveis 2 e 3) sai voando na pancada para a frente (o corpo cai para trás) e some junto com o corpo
function chapeu(g, x, y, mir, t) { const q = NIV > 1 && M2.chapeu, k = cl((t + .05)/.65), kn = nuvemK(t); if (!q) return; const X = x + mir*(q[0] + 42*k), alt = 40*4*k*(1 - k) + (k >= 1 && t < .82 ? 5*S(Math.PI*cl((t - .64)/.18)) : 0), Y = y + (q[1] - 9)*(1 - k) - 7*k - alt;
  if (!(kn > .22)) { sombra(g, X, y + 3, 11, alt, .8*k); poe(g, X, Y, mir, 2*Math.PI*sm(k)*mir, () => pinta(g, IM.niveis, M2.q['c:c:2'])); } Poeira.nuvem(g, X, y + 1, kn, { larg:46, alto:22, n:3, forca:1, cobre:true }); }
return { load, mais, tem, anda, golpe, rabo, morre, raboDura, morteDura, get D() { return D; } };
})();
