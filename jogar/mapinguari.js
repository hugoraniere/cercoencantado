// Mapinguari nível 1 no jogo (no lugar do troll no mapa Campo). Toca os quadros de assets/mapinguari/, gravados em
// frentes/campanha-fases/bichos/mapinguari/gera.html a partir do boneco aprovado pelo Hugo (27/12); poses de ataque e morte se mexem por código.
// draw(ctx, WT, {tr, x, y, T, salto, alpha, flash, parado}); sem tr, desenha o retrato (catálogo e aviso de estreia).
const Mapinguari = (() => {
// dano no portão e intervalo da animação. São DOIS toques por golpe (garras e, 0,42 s depois, a mordida), 5 cada: 10 a cada 2,17 s é o mesmo dano por
// segundo do troll (6 a cada 1,3 s) sem pancada maior que a dele (com um toque só de 10 o robô do simulador caía bem mais cedo; 27/12)
const GOLPE = [5, 2.17], MORDE = .42;
const POUSA = .14, VIRA = .62, CONTATO = .84, PAUSA = .11;   // ao chegar: pousa o pé, vira (até VIRA) e só então começa o golpe; o dano sai no CONTATO
const FREIA = 90, RECUO = 38, MORTE = 2.3;   // pontos antes de parar em que freia; quanto o desenho fica atrás do ponto de jogo (as garras alcançam de mais longe); s da morte
const VISTA = { 90:'f90', 67:'f67', 45:'f45', 22:'f22', 0:'p0', '-22':'c22', '-45':'c45', '-67':'c67', '-90':'c90' };
const cl = k => Math.max(0, Math.min(1, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, S_ = Math.sin, PI = Math.PI;
let J = null; const IMG = {}, BRANCO = {};
const imagem = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
function pinta(im, cor) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); return c; }
async function load(dir) { J = await (await fetch(dir + 'mapinguari.json?v=3')).json();
  await Promise.all(['anda', 'atos'].map(async n => { IMG[n] = await imagem(`${dir}${n}.webp?v=${n === 'atos' ? 3 : 2}`); BRANCO[n] = pinta(IMG[n], '#fff'); }));
}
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
// um quadro, com o ponto do chão em (x, y). giro, ex, ey: inclina e amassa em volta do chão (poses)
function quadro(ctx, nome, x, y, m, claro, giro = 0, ex = 1, ey = 1) {
  const folha = nome[0] === 'a' && nome[1] === '_' ? 'anda' : 'atos', [sx, sy, w, h, ax, ay] = J[folha][nome], k = J.k;
  ctx.save(); ctx.translate(x, y); ctx.scale(m, 1); ctx.rotate(giro); ctx.scale(ex, ey); ctx.drawImage(IMG[folha], sx, sy, w, h, -ax/k, -ay/k, w/k, h/k);
  if (claro) { ctx.globalAlpha *= .4; ctx.drawImage(BRANCO[folha], sx, sy, w, h, -ax/k, -ay/k, w/k, h/k); } ctx.restore(); }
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
function ataque(ctx, tr, e, x, y, claro, salto) { const t = tr.t, v = e.v;
  const q = (nome, m = 1) => { sombra(ctx, x, y + salto, 17, salto); quadro(ctx, nome, x, y, m, claro); };
  if (t < POUSA) return q(`p_${v.v}_${((e.f - .31) % 1 + 1) % 1 < .25 ? 'L' : 'P'}${1 + Math.min(2, Math.floor(3*t/POUSA))}`, v.m);
  const dist = ((45 - v.g + 540) % 360) - 180, n = Math.ceil(Math.abs(dist)/22.5 - .01);
  if (t < VIRA && n) { const p = (t - POUSA)/(VIRA - POUSA)*n, i = Math.min(n, 1 + Math.floor(p)), w = vista(v.g + Math.sign(dist)*Math.min(Math.abs(dist), 22.5*i)); return q(`${p % 1 < .5 ? 'v' : 'q'}_${w.v}`, w.m); }
  if (t < VIRA) return q('q_f45');
  const u = golpeU(t);
  if (u < .36) return q(`r_${1 + Math.min(2, Math.floor(u/.12))}`);
  if (u >= 1.7) { const k = (u - 1.7)/(GOLPE[1] - 1.7); return q(k < .22 ? 'r_3' : k < .42 ? 'r_2' : k < .62 ? 'r_1' : 'q_f45'); }   // recolhe aos poucos, sem saltar da boca aberta para o parado
  const [nome, ex, ey, dx, giro] = bote(u);
  sombra(ctx, x + dx, y + salto, 20, salto);
  if (nome === 'bate') { tufo(ctx, 1, x - 14, y + 3, u - .75, .4, 6, 14, .7, -10, -3); tufo(ctx, 4, x + 24, y + 2, u - .75, .4, 6, 14, .7, 10, -3); }   // poeira nos pés, atrás do corpo: nunca na frente da boca
  quadro(ctx, nome, x + dx, y, 1, claro, giro, ex, ey); }
// dor, tomba de costas, cai com a poeira em volta e some
function morte(ctx, t, x, y, m, claro) { let nome, ex = 1, ey = 1, dx = 0, dy = 0, giro = 0;
  if (t < .3) { nome = 'dor'; const k = sm(t/.12); ex = 1.1 - .1*k; ey = .9 + .1*k; dx = -5*k; }
  else if (t < .62) { nome = 'tomba'; const k = cl((t - .3)/.32); dx = -5 - 12*k; dy = -13*S_(PI*k); giro = -.3*k*k; }
  else { nome = 'caido'; const a = S_(PI*cl((t - .62)/.22)); ex = 1 + .12*a; ey = 1 - .16*a; dx = -19; dy = 2; }
  dx *= m; const nuvem = (t - (MORTE - .75))/.75, some = nuvem > .22 ? 0 : 1, a0 = ctx.globalAlpha, q = t - .56;
  sombra(ctx, x + dx, y + (t < .62 ? 2 : -6), t < .62 ? 19 : 32, 0, some*(t < .62 ? 1 : .75));
  for (let k = 0; k < 7; k++) { const a = PI*(1 + k/6); tufo(ctx, k, x + dx + Math.cos(a)*24, y + 5 + S_(a)*4, q + .03 - .006*k, .5, 16, 30, .85, Math.cos(a)*30, -2); }
  for (let k = 0; k < 6; k++) { const l = k % 2 ? 1 : -1; tufo(ctx, k + 2, x + dx + l*(10 + 8*Math.floor(k/2)), y + 6 + 2*Math.floor(k/2), q + .03 - .012*k, .5, 16, 32 - 3*Math.floor(k/2), .8, l*24, -3); }   // a poeira do tombo passa por trás: por cima, lavava o braço e a perna como se ele fosse transparente
  ctx.globalAlpha = a0*some; quadro(ctx, nome, x + dx, y + dy, m, claro, giro, ex, ey); ctx.globalAlpha = a0;
  Poeira.nuvem(ctx, x + dx, y + 3, nuvem, { larg:120, alto:50, n:6, forca:1, cobre:true }); }   // no fim o corpo sai inteiro, de uma vez, já coberto pela nuvem: nunca fica transparente
function draw(ctx, WT, o) { if (!J) return; const tr = o.tr, salto = o.salto || 0;
  ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1;
  if (!tr) { quadro(ctx, 'q_f45', o.x, o.y, 1, false); ctx.restore(); return; }
  const e = estado(tr), x = o.x, y = o.y, k = 1 + .07*(tr.arm || 0);   // os de antes "de capacete" e "de armadura": mesmo desenho, um pouco maiores
  if (tr.state === 'walk' && !o.parado && !(tr.tonto > 0)) andar(tr, e, x, y + salto, o.T);
  for (const p of e.po) { const i = o.T - p.t; tufo(ctx, p.n, p.x - 4, p.y + 1, i, .45, 6, 13, .7, -9, -4); tufo(ctx, p.n + 2, p.x + 4, p.y + 1, i, .42, 6, 12, .7, 9, -4); }
  ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  if (tr.state === 'die') morte(ctx, tr.t, x, y, e.v.m, o.flash);
  else if (tr.state === 'atk') ataque(ctx, tr, e, x, y, o.flash, salto);
  else { sombra(ctx, x, y + salto, 17, salto);
    if (tr.tonto > 0) quadro(ctx, 'tonto', x, y, e.v.m, o.flash);
    else if (o.parado) quadro(ctx, `q_${e.v.v}`, x, y, e.v.m, o.flash);
    else quadro(ctx, `a_${e.v.v}_${Math.floor((e.f % 1 + 1) % 1*16 + .5) % 16}`, x, y, e.v.m, o.flash); }
  ctx.restore(); }
// o desenho vai ficando para trás do ponto de jogo: ele desacelera na tela e para antes da porta, sem mudar o alcance das torres nem o tempo de chegada
const recuo = tr => { if (tr.state !== 'walk') return RECUO; const x = cl(1 - (tr.stop - tr.d)/FREIA); return RECUO*x*x; };
return { load, draw, recuo, vistaDe, desloca, GOLPE, MORTE, quando:n => VIRA + CONTATO + Math.floor(n/2)*GOLPE[1] + (n % 2)*MORDE, get pronto() { return !!J; } };
})();
