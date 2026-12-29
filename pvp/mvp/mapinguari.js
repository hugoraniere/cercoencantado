// Mapinguari nível 1 no jogo (no lugar do troll no mapa Campo). O boneco é o aprovado pelo Hugo (27/12), montado em peças: tronco, 2 braços e 2 pernas por vista,
// numa folha só (assets/mapinguari/pecas.webp, gravada por frentes/campanha-fases/bichos/mapinguari/folha_pecas.py). O passo, o golpe e a morte são conta: nenhum quadro gravado.
// draw(ctx, WT, {tr, x, y, T, salto, alpha, parado}); sem tr, desenha o retrato (catálogo e aviso de estreia).
const Mapinguari = (() => {
// dano no portão e intervalo da animação. São DOIS toques por golpe (garras e, 0,42 s depois, a mordida), 5 cada: 10 a cada 2,17 s é o mesmo dano por
// segundo do troll (6 a cada 1,3 s) sem pancada maior que a dele (com um toque só de 10 o robô do simulador caía bem mais cedo; 27/12)
const GOLPE = [5, 2.17], MORDE = .42;
const POUSA = .14, VIRA = .62, CONTATO = .84, PAUSA = .11;   // ao chegar: pousa o pé, vira (até VIRA) e só então começa o golpe; o dano sai no CONTATO
const FREIA = 90, RECUO = 38, MORTE = 2.3;   // pontos antes de parar em que freia; quanto o desenho fica atrás do ponto de jogo (as garras alcançam de mais longe); s da morte
const VISTA = { 90:'f90', 67:'f67', 45:'f45', 22:'f22', 0:'p0', '-22':'c22', '-45':'c45', '-67':'c67', '-90':'c90' };
const FRENTE = Object.fromEntries(Object.entries(VISTA).map(([g, v]) => [v, Math.sign(g)*Math.round(Math.abs(g)/22.5)*22.5*Math.PI/180]));   // para onde cada vista anda
const cl = k => Math.max(0, Math.min(1, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, S_ = Math.sin, PI = Math.PI;
let J = null, IM = null, BORDA = null;   // IM: a folha; BORDA: a mesma folha, com cada peça engordada e escura (o contorno)
const imagem = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const TRACO = 2.6, FOLGA = 3, tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };   // TRACO: grossura do contorno, em pontos do desenho; FOLGA: pontos da folha em volta da peça
// todas as bordas são pintadas antes de todas as peças: o contorno fica só por fora do corpo montado, e nenhum corte de peça aparece
function contorna(im) { const c = tela(im.width, im.height), g = c.getContext('2d'), e = TRACO*J.k; for (let i = 0; i < 8; i++) g.drawImage(im, e*Math.cos(i*PI/4), e*S_(i*PI/4)); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#160c0a'; g.fillRect(0, 0, c.width, c.height); return c; }
async function load(dir) { const [d, im] = await Promise.all([fetch(dir + 'mapinguari.json?v=4').then(r => r.json()), imagem(dir + 'pecas.webp?v=1')]); J = d; J.solas = {}; for (const v in J.v) J.solas[v] = J.v[v].solas; BORDA = contorna(im); IM = im; await prepara(); }
// direção em passos de 22,5°; a esquerda é o espelho. h: folga para não ficar trocando na beirada
function direcao(ang, antes) { let g = ang*180/PI; g = ((g + 540) % 360) - 180; if (antes) { const d = ((g - antes.g + 540) % 360) - 180; if (Math.abs(d) < 14) return antes; }
  return vista(Math.round(g/22.5)*22.5); }
function vista(q) { q = ((q + 540) % 360) - 180; if (q === -180) q = 180; const m = Math.abs(q) > 90 ? -1 : 1, r = m > 0 ? q : (q > 0 ? 180 - q : -180 - q); return { g:q, v:VISTA[Math.trunc(r)], m }; }
const meiaPassada = a => (66 - 28*Math.abs(S_(a)))*J.estica, escalaDes = () => J.alto/612;
const local = (ang, m) => Math.atan2(S_(ang), Math.cos(ang)*m), volta = a => 2*meiaPassada(a)/.62*escalaDes();   // o pé fica parado em 0,62 da volta
const ESTADO = new WeakMap();
function estado(tr) { let e = ESTADO.get(tr); if (!e) ESTADO.set(tr, e = { d:tr.d - recuo(tr), f:(tr.walk || 0) % 1, v:direcao(tr.ang || 0), po:[], fim:null }); return e; }
// o passo anda junto com a distância; perto da porta a fase é ajustada para ele parar com os dois pés embaixo do corpo
function andar(tr, e, x, y, T) {
  const d = tr.d - recuo(tr), dd = d - e.d, antes = Math.floor(2*e.f); e.d = d; e.v = direcao(tr.ang || 0, e.v); const a = local(tr.ang || 0, e.v.m), falta = tr.stop - RECUO - d;
  if (falta < FREIA/2 && falta > .5 && (!e.fim || e.fim.stop !== tr.stop)) { const k = Math.max(Math.ceil((e.f - .31)/.5), Math.round((e.f + falta/volta(a) - .31)/.5)), f1 = .31 + .5*k; e.fim = { stop:tr.stop, f1, taxa:(f1 - e.f)/falta }; }
  if (falta >= FREIA/2) e.fim = null;
  if (e.fim) e.f = e.fim.f1 - Math.max(0, falta)*e.fim.taxa; else if (dd > 0 && dd < 30) e.f += dd/volta(a);
  if (Math.floor(2*e.f) > antes) { const n = Math.floor(2*e.f), so = J.solas[e.v.v][n % 2 ? 1 : 0], m = meiaPassada(a)*escalaDes();
    e.po.push({ x:x + e.v.m*(so[0] + m*Math.cos(a)), y:y + so[1] + m*S_(a), t:T, n }); if (e.po.length > 3) e.po.shift(); } }
// a poeira é a do jogo (poeira.js): os números do pedido são os de antes (largura no começo e no fim, força, quanto anda)
function tufo(ctx, i, x, y, idade, dur, w0, w1, alfa, vx, vy) { if (idade < 0 || idade >= dur) return; const s = 1 - (1 - idade/dur)**2, reto = Math.abs(vx) > 6 && w1 < 20; Poeira.tufo(ctx, x + (reto ? 0 : vx*s), y + (reto ? 0 : vy*s), idade/dur, { larg:w1*1.7, lado:reto ? Math.sign(vx) : 0, giro:i % 2 ? 1 : -1, forca:Math.min(1, alfa*1.15) }); }
// ---- o boneco. Tudo em pontos do desenho (612 de altura); pose: peP, peL = [x, y, giro] do pé; corpo = [x, y, giro, ex, ey]; bracoP, bracoL = [ombro, cotovelo, estica]
const APOIO = .62;   // parte da volta em que o pé fica no chão
function pe(f, a) { f -= Math.floor(f); const A = meiaPassada(a), c = Math.cos(a); if (f < APOIO) { const u = 1 - 2*f/APOIO; return [A*c*u, A*S_(a)*u, 0]; }   // no chão: recua exatamente o que o corpo avança
  const k = (f - APOIO)/(1 - APOIO), n = 2*(1 - APOIO)/APOIO, u = -1 - n*k*(1 - k)*(1 - 2*k) + 2*k*k*(3 - 2*k), z = S_(PI*k); return [A*c*u, A*S_(a)*u - z*(30 + 14*Math.abs(c)), -.2*z*c]; }   // no ar: sai e chega na velocidade do chão
function passo(f, a) { const w = 2*PI*f, C = Math.cos, lado = C(a), fr = Math.abs(S_(a)), n = 2*PI*(f - APOIO/2), peso = C(n);   // peso: +1 no pé P; o corpo sobe quando uma perna passa pela outra
  return { peP:pe(f, a), peL:pe(f + .5, a), corpo:[11*peso*fr, -5 - 6*C(2*n), .03*lado + .028*peso*(.4 + .6*fr), 1 + .008*C(2*w), 1 - .012*C(2*w - .8)],
    bracoP:[.24*C(w - .3)*lado + .05*peso*fr, -.08 - .12*C(w - .9)*lado, 1 + .055*C(w)*fr], bracoL:[-.2*C(w - .3)*lado - .05*peso*fr, -.06 + .1*C(w - .9)*lado, 1 - .055*C(w)*fr] }; }
const PARADO = { peP:[0, 0, 0], peL:[0, 0, 0], corpo:[0, 0, 0, 1, 1.0086], bracoP:[-.0215, -.03, 1], bracoL:[.0215, -.03, 1] };
const PULINHO = { ...PARADO, peP:[0, -20, 0], corpo:[4, -6, .025, 1.03, .97] };   // troca de pé, virando na porta
const entre = (a, b, k) => { const r = {}; for (const n in a) r[n] = a[n].map((v, i) => v + (b[n][i] - v)*k); return r; };
const recolhido = k => ({ ...PARADO, peP:[-26*k, -14*S_(PI*cl(k/.5)), 0], peL:[22*k, -14*S_(PI*cl((k - .5)/.5)), 0], corpo:[-14*k, 10*k, -.06*k, 1 + .05*k, 1 - .06*k] });   // antes do golpe: recua e abaixa, um pé de cada vez
// gira t e estica (ex, ey) em volta de (px, py)
const roda = (g, px, py, t, ex = 1, ey = 1) => { g.translate(px, py); g.rotate(t); g.scale(ex, ey); g.translate(-px, -py); };
// pinta a peça (ou só o trecho dela entre as alturas a e b do desenho); borda: a versão escura, com a folga em volta
function pinta(g, q, borda, a = -1e9, b = 1e9) { const k = J.k, [cx, cy, w, h] = q.c, f = borda ? FOLGA : 0, y0 = Math.max(-f, (a - q.y)*k), y1 = Math.min(h + f, (b - q.y)*k); if (y1 <= y0) return;
  g.drawImage(borda ? BORDA : IM, cx - f, cy + y0, w + 2*f, y1 - y0, q.x - f/k, q.y + y0/k, (w + 2*f)/k, (y1 - y0)/k); }
const DOBRA = [-45, 35], FATIAS = 6;   // o cotovelo dobra aos poucos, em fatias, entre estas alturas em volta dele
function braco(g, q, o, borda) { const [ombro, cot, estica] = o, [dx, dy] = q.dobra, a = dy + DOBRA[0], b = dy + DOBRA[1], n = Math.abs(cot) < .004 ? 0 : FATIAS, h = (b - a)/n, X = 2/J.k; g.save(); roda(g, q.eixo[0], q.eixo[1], ombro, 1, estica);
  if (!n) pinta(g, q, borda); else for (let i = -1; i <= n; i++) { g.save(); roda(g, dx, dy, cot*(i < 0 ? 0 : i === n ? 1 : sm((i + .5)/n))); pinta(g, q, borda, i < 0 ? -1e9 : a + i*h, i === n ? 1e9 : a + (i + 1)*h + X); g.restore(); } g.restore(); }
const FRESTA = '#5c2218';   // cor das frestas pequenas fechadas pelo próprio corpo (entre a garra e a perna): vazadas, pareciam buraco. fase: de 0 a 15 no passo, 16 parado
function tampa(g, V, fase) { for (const [x, y, rx, ry, t] of V.tampa?.[fase] || []) { g.fillStyle = FRESTA; g.beginPath(); g.ellipse(x, y, rx, ry, t, 0, 7); g.fill(); } }
function monta(g, v, o, fase) { const V = J.v[v], P = V.p, [px, py] = V.pe, [cx, cy, giro, ex, ey] = o.corpo; g.scale(J.alto/612, J.alto/612); tampa(g, V, fase); g.translate(-px, -py);
  for (const borda of [true, false]) {
    for (const [n, d] of [['pernaL', o.peL], ['pernaP', o.peP]]) { const q = P[n]; g.save(); g.translate(d[0], d[1]); roda(g, q.eixo[0], py - 14, Math.max(-.3, Math.min(.3, -d[0]*.0042)) + d[2]); pinta(g, q, borda); g.restore(); }   // a perna é rígida: o pé vai para o lugar dele e ela só inclina
    g.save(); g.translate(cx, cy); roda(g, px, py - 110, giro, ex, ey); const B = n => P[n] && braco(g, P[n], o[n], borda);
    for (const n of ['bracoL', 'bracoP']) if (!V.cima.includes(n)) B(n); pinta(g, P.tronco, borda); for (const n of V.cima) B(n); g.restore(); } }
// o corpo meio transparente é montado numa tela ao lado: peça por peça, as emendas apareceriam. O clarão do golpe é o do jogo (acende, no index.html)
let LADO = null; const MEIO = 75, ALTURA = 120, BAIXO = 24;   // quanto essa tela cobre em volta do ponto do chão, em pontos do mapa
function solta(ctx, x, y, m, faz) { ctx.save(); ctx.translate(x, y); ctx.scale(m, 1); if (ctx.globalAlpha > .99) { faz(ctx); ctx.restore(); return; }
  const T = ctx.getTransform(), z = Math.min(4, Math.max(1, Math.ceil(2*Math.hypot(T.a, T.b))/2)), w = 2*MEIO*z, h = (ALTURA + BAIXO)*z; if (!LADO || LADO.width < w) LADO = tela(w, h);
  const g = LADO.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LADO.width, LADO.height); g.setTransform(z, 0, 0, z, MEIO*z, ALTURA*z); g.save(); faz(g); g.restore();
  ctx.drawImage(LADO, 0, 0, w, h, -MEIO, -ALTURA, 2*MEIO, ALTURA + BAIXO); ctx.restore(); }
const boneco = (ctx, v, o, x, y, m, fase = 16) => solta(ctx, x, y, m, g => monta(g, v, o, fase));
// as poses que se repetem (o passo em 16 fases por volta, o parado e o recolhido antes do golpe) ficam prontas, uma folha por vista: montar as peças a cada quadro passava do tempo no celular
// com o caminho cheio (30 deles, CPU 6x mais lenta: 23 ms por quadro; prontas, perto dos 13 da arte antiga). No celular as 9 folhas somam uns 19 MB. São feitas no carregamento, na medida da
// tela (SC, do index.html); desenho maior que isso (retrato, zoom) é montado na hora, com o detalhe todo
const FASES = 16, RECUA = 8, COLUNAS = 6, CX = 37, CIMA = 84, CHAO = 10, ZMAX = 2.25, NITIDO = 1.25, FOLHAS = {};   // NITIDO: a folha tem mais pontos que a tela, porque desenhar imagem do tamanho exato em posição quebrada amolece o traço; CX, CIMA, CHAO: a casa de cada pose em volta do ponto do chão, em pontos do mapa (o corpo ocupa até 36, 83 e 8,5)
const POSE = (v, i) => i < FASES ? passo(i/FASES, FRENTE[v]) : i === FASES ? PARADO : recolhido((i - FASES - 1)/RECUA);
function folha(v) { if (typeof SC === 'undefined') return null; const z = Math.min(ZMAX, Math.ceil(8*NITIDO*SC)/8); let f = FOLHAS[v]; if (f && f.z === z) return f;
  const n = FASES + 1 + (v === 'f45' ? RECUA + 1 : 0), w = Math.ceil(2*CX*z), h = Math.ceil((CIMA + CHAO)*z), c = f ? f.c : tela(1, 1), g = c.getContext('2d'); c.width = w*COLUNAS; c.height = h*Math.ceil(n/COLUNAS);
  for (let i = 0; i < n; i++) { g.save(); g.setTransform(z, 0, 0, z, w*(i % COLUNAS) + CX*z, h*Math.floor(i/COLUNAS) + CIMA*z); monta(g, v, POSE(v, i), Math.min(i, FASES)); g.restore(); }
  return FOLHAS[v] = { c, z, w, h }; }
async function prepara() { for (const v in J.v) { await (typeof Carga === 'undefined' ? new Promise(ok => setTimeout(ok)) : Carga.folga()); folha(v); } }   // uma vista por quadro: roda atrás da partida já aberta (daLuta, no index.html), e a 1ª onda espera por elas
function pronta(ctx, v, i, x, y, m) { const f = folha(v), T = ctx.getTransform(); if (!f || Math.hypot(T.a, T.b) > f.z*1.1) return false;
  ctx.save(); ctx.translate(x, y); ctx.scale(m, 1); ctx.drawImage(f.c, f.w*(i % COLUNAS), f.h*Math.floor(i/COLUNAS), f.w, f.h, -CX, -CIMA, f.w/f.z, f.h/f.z); ctx.restore(); return true; }
function anda(ctx, v, f, x, y, m) { const i = Math.round((f - Math.floor(f))*FASES) % FASES; if (!pronta(ctx, v, i, x, y, m)) boneco(ctx, v, passo(f, FRENTE[v]), x, y, m, i); }
function parado(ctx, v, x, y, m) { if (!pronta(ctx, v, FASES, x, y, m)) boneco(ctx, v, PARADO, x, y, m); }
function recolhe(ctx, k, x, y) { if (!pronta(ctx, 'f45', FASES + 1 + Math.round(k*RECUA), x, y, 1)) boneco(ctx, 'f45', recolhido(k), x, y, 1); }
// desenho inteiro (golpe, dor, morte), com o ponto do chão em (x, y). giro, ex, ey: inclina e amassa em volta do chão
const quadro = (ctx, nome, x, y, m, giro = 0, ex = 1, ey = 1) => solta(ctx, x, y, m, g => { g.rotate(giro); g.scale(ex*J.alto/612, ey*J.alto/612); pinta(g, J.poses[nome], false); });
const sombra = (ctx, x, y, rx, altura = 0, forca = 1) => { ctx.save(); ctx.translate(x, y); Sombra.chao(ctx, rx, altura, forca); ctx.restore(); };
// pose do golpe em cada momento: [desenho, estica x, estica y, passo à frente em px do mundo, giro]
function bote(u) { let nome, ex, ey, dx, giro = 0;
  if (u < .7) { nome = 'arma'; const k = sm((u - .36)/.22); ey = .93 + .09*k; ex = 1.06 - .08*k; dx = -5*k; giro = -.04*k; }
  else if (u < 1) { nome = 'bate'; const k = cl((u - .7)/.14), a = S_(PI*cl((u - .8)/.2)); dx = 11*sm(k) - 2; ex = 1 + .08*a; ey = 1 - .09*a; }
  else { nome = 'morde'; const k = sm((u - 1)/.14), a = u > 1.16 ? Math.abs(S_(PI*(u - 1.16)/.2)) : 0; ex = .9 + .1*k + .07*a; ey = .9 + .1*k - .09*a; dx = 9 + 4*a; giro = .045*a; const f = sm((u - 1.56)/.14); ex += .03*f; ey -= .09*f; dx *= 1 - .8*f; }
  return [nome, ex, ey, dx, giro]; }
const golpeU = t => { const u = (t - VIRA) % GOLPE[1]; return u >= CONTATO && u < CONTATO + PAUSA ? CONTATO : u; };   // pausa curta no contato
// para os efeitos presos ao corpo: a vista desenhada [nome, lado] e quanto o golpe leva o corpo à frente
function vistaDe(tr) { const e = ESTADO.get(tr), v = !e || tr.state === 'walk' ? direcao(tr.ang || 0, e && e.v) : e.v; if (tr.state !== 'atk' || tr.t < POUSA) return [v.v, v.m]; if (tr.t >= VIRA) { const u = golpeU(tr.t); return [u < .36 || u >= 1.7 ? 'f45' : bote(u)[0], 1]; }   // arma, bate e morde têm desenho (e pontos) próprios
  const dist = ((45 - v.g + 540) % 360) - 180, n = Math.ceil(Math.abs(dist)/22.5 - .01); if (!n) return ['f45', 1]; const w = vista(v.g + Math.sign(dist)*Math.min(Math.abs(dist), 22.5*Math.min(n, 1 + Math.floor((tr.t - POUSA)/(VIRA - POUSA)*n)))); return [w.v, w.m]; }
function desloca(tr) { if (tr.state !== 'atk' || tr.t < VIRA) return 0; const u = golpeU(tr.t); return u < .36 || u >= 1.7 ? 0 : bote(u)[3]; }
// parado na porta: pousa o pé, vira uma vista por vez até o 3/4 de frente e repete o golpe
function ataque(ctx, tr, e, x, y, salto) { const t = tr.t, v = e.v;
  const q = (vis, o, m = 1) => { sombra(ctx, x, y + salto, 17, salto); boneco(ctx, vis, o, x, y, m); };
  if (t < POUSA) return q(v.v, entre(passo(((e.f - .31) % 1 + 1) % 1 < .25 ? .31 : .81, FRENTE[v.v]), PARADO, sm(t/POUSA)), v.m);
  const dist = ((45 - v.g + 540) % 360) - 180, n = Math.ceil(Math.abs(dist)/22.5 - .01);
  if (t < VIRA && n) { const p = (t - POUSA)/(VIRA - POUSA)*n, i = Math.min(n, 1 + Math.floor(p)), w = vista(v.g + Math.sign(dist)*Math.min(Math.abs(dist), 22.5*i)); return q(w.v, entre(PARADO, PULINHO, S_(PI*cl((p % 1)/.7))), w.m); }
  const no = faz => { sombra(ctx, x, y + salto, 17, salto); faz(); };
  if (t < VIRA) return no(() => parado(ctx, 'f45', x, y, 1));
  const u = golpeU(t);
  if (u < .36) return no(() => recolhe(ctx, cl(u/.33), x, y));
  if (u >= 1.7) return no(() => recolhe(ctx, 1 - cl((u - 1.7)/(GOLPE[1] - 1.7)/.62), x, y));   // recolhe aos poucos, sem saltar da boca aberta para o parado
  const [nome, ex, ey, dx, giro] = bote(u);
  sombra(ctx, x + dx, y + salto, 20, salto);
  if (nome === 'bate') { tufo(ctx, 1, x - 14, y + 3, u - .75, .4, 6, 14, .7, -10, -3); tufo(ctx, 4, x + 24, y + 2, u - .75, .4, 6, 14, .7, 10, -3); }   // poeira nos pés, atrás do corpo: nunca na frente da boca
  quadro(ctx, nome, x + dx, y, 1, giro, ex, ey); }
// dor, tomba de costas, cai com a poeira em volta e some
function morte(ctx, t, x, y, m) { let nome, ex = 1, ey = 1, dx = 0, dy = 0, giro = 0;
  if (t < .3) { nome = 'dor'; const k = sm(t/.12); ex = 1.1 - .1*k; ey = .9 + .1*k; dx = -5*k; }
  else if (t < .62) { nome = 'tomba'; const k = cl((t - .3)/.32); dx = -5 - 12*k; dy = -13*S_(PI*k); giro = -.3*k*k; }
  else { nome = 'caido'; const a = S_(PI*cl((t - .62)/.22)); ex = 1 + .12*a; ey = 1 - .16*a; dx = -19; dy = 2; }
  dx *= m; const nuvem = (t - (MORTE - .75))/.75, some = nuvem > .22 ? 0 : 1, a0 = ctx.globalAlpha, q = t - .56;
  sombra(ctx, x + dx, y + (t < .62 ? 2 : -6), t < .62 ? 19 : 32, 0, some*(t < .62 ? 1 : .75));
  for (let k = 0; k < 7; k++) { const a = PI*(1 + k/6); tufo(ctx, k, x + dx + Math.cos(a)*24, y + 5 + S_(a)*4, q + .03 - .006*k, .5, 16, 30, .85, Math.cos(a)*30, -2); }
  for (let k = 0; k < 6; k++) { const l = k % 2 ? 1 : -1; tufo(ctx, k + 2, x + dx + l*(10 + 8*Math.floor(k/2)), y + 6 + 2*Math.floor(k/2), q + .03 - .012*k, .5, 16, 32 - 3*Math.floor(k/2), .8, l*24, -3); }   // a poeira do tombo passa por trás: por cima, lavava o braço e a perna como se ele fosse transparente
  ctx.globalAlpha = a0*some; quadro(ctx, nome, x + dx, y + dy, m, giro, ex, ey); ctx.globalAlpha = a0;
  Poeira.nuvem(ctx, x + dx, y + 3, nuvem, { larg:120, alto:50, n:6, forca:1, cobre:true }); }   // no fim o corpo sai inteiro, de uma vez, já coberto pela nuvem: nunca fica transparente
function draw(ctx, WT, o) { if (!J) return; const tr = o.tr, salto = o.salto || 0;
  ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1;
  if (!tr) { parado(ctx, 'f45', o.x, o.y, 1); ctx.restore(); return; }
  const e = estado(tr), x = o.x, y = o.y, k = 1 + .07*(tr.arm || 0);   // os de antes "de capacete" e "de armadura": mesmo desenho, um pouco maiores
  if (tr.state === 'walk' && !o.parado && !(tr.tonto > 0)) andar(tr, e, x, y + salto, o.T);
  for (const p of e.po) { const i = o.T - p.t; tufo(ctx, p.n, p.x - 4, p.y + 1, i, .45, 6, 13, .7, -9, -4); tufo(ctx, p.n + 2, p.x + 4, p.y + 1, i, .42, 6, 12, .7, 9, -4); }
  ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  if (tr.state === 'die') morte(ctx, tr.t, x, y, e.v.m);
  else if (tr.state === 'atk') ataque(ctx, tr, e, x, y, salto);
  else { sombra(ctx, x, y + salto, 17, salto);
    if (tr.tonto > 0) quadro(ctx, 'tonto', x, y, e.v.m);
    else if (o.parado) parado(ctx, e.v.v, x, y, e.v.m);
    else anda(ctx, e.v.v, e.f, x, y, e.v.m); }
  ctx.restore(); }
// o desenho vai ficando para trás do ponto de jogo: ele desacelera na tela e para antes da porta, sem mudar o alcance das torres nem o tempo de chegada
const recuo = tr => { if (tr.state !== 'walk') return RECUO; const x = cl(1 - (tr.stop - tr.d)/FREIA); return RECUO*x*x; };
return { load, draw, recuo, vistaDe, desloca, GOLPE, MORTE, quando:n => VIRA + CONTATO + Math.floor(n/2)*GOLPE[1] + (n % 2)*MORDE, get pronto() { return !!J; } };
})();
