// Sapo-cururu nível 1, o bando do Pântano: só o desenho (as regras ficam com o jogo). Peças gravadas por ferramentas/atlas.py em assets/.
// Medidas em pontos do mapa, tempos em segundos, ang em radianos na tela (0 direita, +90 graus para baixo, de frente). (x, y): o chão embaixo do bicho.
// Pé que não escorrega: o jogo anda por distância e desenha o sapo em dist + desloca(dist). No chão esse ponto fica parado; no ar ele avança.
window.Sapo = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, mix = (a, b, k) => a + (b - a)*k, S = Math.sin, PI = Math.PI;
const PASSO = 44, CHAO = .4, ALTO = 17;                       // um pulo a cada 44 pontos; 40% do ciclo no chão; altura do pulinho
const LONGO = { prep:.18, toca:.88, alto:46 };                // pulo longo (o poder): preparo, voo e amassa
const GOLPE = { dura:.9, sai:.5, bate:.57, segura:.66, volta:.76 };   // metade do ciclo é preparo: encolhe e enche o papo
const CAIDO = 1, SOME = .2, RX = 17, VIRA = .14;
// tamanho no mapa: tudo (desenho, pulo, passo e efeitos) cresce junto a partir do ponto no chão. 1 = 44 pontos de altura
const ESC = window.SAPO_ESC || 1.2;
const escala = (g, x, y, f) => { g.save(); g.translate(x, y); g.scale(ESC, ESC); g.translate(-x, -y); const r = f(); g.restore(); return r; };
let D = null, IM = null, FX = [];

async function load(dir, fx) { const img = REDE.imagem;
  const [d, im, ...t] = await Promise.all([fetch(dir + 'sapo.json').then(r => r.json()), img(dir + 'sapo.webp'), ...[0, 2, 4].map(i => img(`${fx}tufo${i}.webp`))]); D = d; IM = im; FX = t; }

// peça inteira; (x, y) é a âncora no chão. sx, sy amassam a partir do chão; gira em volta do meio do corpo
function peca(g, nome, x, y, mir = 1, sx = 1, sy = 1, gira = 0) { const q = D.q[nome], [, , w, h, ax, ay] = q, [X, Y] = q, k = D.k, meio = D.alt*.45;
  g.save(); g.translate(x, y); g.scale(mir, 1); if (gira) { g.translate(0, -meio); g.rotate(gira); g.translate(0, meio); } g.scale(sx/k, sy/k); g.drawImage(IM, X, Y, w, h, -ax, -ay, w, h); g.restore(); }

// vistas de costas. perna: 'pe' (parado), 'dobrada' (agachado, no alto e no pouso) ou 'esticada' (impulso). sx, sb: largura e altura do corpo
function faixas(g, nome, x, y, mir, sx, sb, perna, gira, encolhe = 0) { const k = D.k, Q = D.quadris[nome];
  const desenha = (n, dx, dy, ex, ey, giro) => { const q = D.q[n], [, , w, h, ax, ay] = q, [X, Y] = q; g.save(); g.translate(dx, dy); g.scale(ex, ey); if (giro) g.rotate(giro); g.drawImage(IM, X, Y, w, h, -ax, -ay, w, h); g.restore(); };
  g.save(); g.translate(x, y); g.scale(mir/k, 1/k); if (gira) { g.translate(0, -D.alt*k*.45); g.rotate(gira); g.translate(0, D.alt*k*.45); }
  const corpo = dy => desenha(nome, 0, dy, sx, sb);
  if (perna === 'pe') { Q.forEach(([hx, hy], i) => desenha(nome + '_pe' + i, hx*sx, hy, 1, 1)); corpo(0); }
  else if (perna === 'esticada') { for (const l of [-1, 1]) desenha('esticada', l*30, -44, -l*1.18*(1 - .12*encolhe), 1 - .2*encolhe, -.12 + .42*encolhe); corpo(-6); }   // as duas pernas para trás, atrás do corpo
  else { corpo(15); for (const l of [-1, 1]) desenha('dobrada', l*46*sx, -1, -l*.95, .95*Math.min(1.05, sb + .08)); }          // as coxas ficam do lado de cá
  g.restore(); }

function sombra(g, x, y, rx, alt = 0, f = 1) { if (!(f > 0)) return; g.save(); g.translate(x, y); if (typeof Sombra !== 'undefined') Sombra.chao(g, rx, alt, f); else { g.globalAlpha *= .28*f; g.fillStyle = '#10200a'; g.beginPath(); g.ellipse(0, 0, rx, rx*.4, 0, 0, 7); g.fill(); } g.restore(); }
function tufo(g, j, x, y, r, a) { const im = FX[j % 3]; if (!im || !(a > 0)) return; const h = r*im.height/im.width; g.save(); g.globalAlpha *= a; g.drawImage(im, x - r/2, y - h/2, r, h); g.restore(); }

// qual desenho usar: 'lado' (poses em 3/4, também para descer), 'costas3', 'costas'. v: guarda do bicho, um objeto { } por monstro
const FAIXA = { lado:[-20, 91], costas3:[-66, -20], costas:[-91, -66] };   // descendo usa as poses em 3/4: são elas que têm o salto desenhado
// qual seria o desenho para este rumo (folga: quanto passa da faixa antes de trocar)
function alvo(v, ang, folga = 6) { const a = ((ang*180/PI + 540) % 360) - 180, m = Math.abs(a) > 90 ? -1 : 1, b = m > 0 ? a : a > 0 ? 180 - a : -180 - a;
  const nova = b >= -20 ? 'lado' : b >= -66 ? 'costas3' : 'costas';
  if (!v.q) return [nova, m];
  const [lo, hi] = FAIXA[v.q]; return [b < lo - folga || b > hi + folga ? nova : v.q, Math.abs(b) < 84 ? m : v.m]; }
function vista(v, ang) { if (!v.q) [v.q, v.m] = alvo(v, ang); return v; }
// virada escondida no agachar (n: 0..1 do preparo): o corpo afina e baixa, troca de desenho no ponto mais fechado e abre de novo. Devolve [largura, altura]
function vira(v, ang, n, folga) { vista(v, ang);
  if (n < .5) { if (!v.giro) { const [q, m] = alvo(v, ang, folga); v.giro = q !== v.q || m !== v.m; } }
  else if (v.giro) { [v.q, v.m] = alvo(v, ang, folga); }
  if (!v.giro) return [1, 1];
  const k = S(PI*cl(n)); return [1 - .38*k, 1 - .12*k]; }

const fase = dist => (((dist/(PASSO*ESC)) % 1) + 1) % 1;
// quanto somar à distância real para desenhar (no chão o ponto não anda)
// até onde o desenho sobe acima do chão: a barra de vida fica acima disto. k: andamento do pulo longo (null: andando)
const sobe = k => { const u = k == null ? .5 : pulaAvanco(k); return ESC*Math.max(ALTO, k == null ? 0 : LONGO.alto*4*u*(1 - u)); };
function desloca(dist) { const p = fase(dist), u = p < CHAO ? 0 : (p - CHAO)/(1 - CHAO); return PASSO*ESC*(u - p + CHAO/2); }

// o desenho do salto. p: 'pouso' | 'prep' | 'ar'; n: 0..1 dentro da parte; forte: pulo longo
function salto(g, x, y, v, p, n, forte, giro = [1, 1]) { const m = v.m, lado = v.q === 'lado';
  if (p !== 'prep') v.giro = false;
  let alt = 0, sx = 1, sy = 1, gira = 0, nome = 'agacha', sb = 1, perna = 'dobrada', tomba = 0, encolhe = 0;
  const F = forte ? 1.25 : 1;
  if (p === 'pouso') { const k = 1 - sm(n), volta = S(PI*cl(n*1.4))*(1 - n); nome = n < .6 ? 'pousa' : 'agacha'; sx = 1 + .17*k; sy = 1 - .2*k + .05*volta; sb = 1 - .17*k + .03*volta; }
  else if (p === 'prep') { const k = sm(n); sx = 1 + .12*F*k; sy = 1 - .15*F*k; sb = 1 - .18*F*k; }
  else { const u = n, est = 1 - sm(u/.45); alt = (forte ? LONGO.alto : ALTO)*4*u*(1 - u); nome = u < .28 ? 'decola' : u < .8 ? 'alto' : 'pousa';
    sx = 1 - .08*est; sy = 1 + .1*est + (u >= .8 ? .09*(1 - sm((u - .8)/.2)) : 0); gira = u < .28 ? mix(-.16, -.07, u/.28) : u < .8 ? mix(-.07, .16, (u - .28)/.52) : mix(.12, 0, (u - .8)/.2);
    perna = u < (lado ? .34 : .76) ? 'esticada' : 'dobrada';   // de costas não há desenho de voo: as pernas ficam soltas e vão encolhendo até quase o pouso
     sb = u < .76 ? mix(1.06, .98, sm(u)) : mix(.9, 1, sm((u - .76)/.24)); tomba = mix(.13, -.08, sm(u)); encolhe = sm((u - .3)/.46); }
  sx *= giro[0]; sy *= giro[1]; v.alt = alt;
  sombra(g, x, y, RX*(p === 'ar' ? 1 : sx), alt);
  if (lado) peca(g, nome, x, y - alt, m, sx, sy, gira);
  else faixas(g, v.q, x, y - alt, m, p === 'ar' ? 1 - .05*(1 - sm(n/.45)) : sx, sb*giro[1], perna, v.q === 'costas3' ? tomba : 0, encolhe);
  if (p === 'pouso' && n < .85) for (const l of [-1, 1]) tufo(g, 1, x + l*(RX + 8*n), y - 1 - 3*n, (forte ? 17 : 10) + 9*n, (forte ? .85 : .6)*(1 - n/.85)); }

// andando. x, y e ang: do ponto em dist + desloca(dist). parado: sem andar (t: relógio do bicho, para respirar)
function anda1(g, x, y, ang, dist, v, { parado = false, t = 0 } = {}) {
  if (parado) { vista(v, ang); const r = S(t*3.2), papo = S(PI*cl(((t % 2.9) - 2.3)/.5)), sy = 1 + .022*r + .05*papo, sx = 1 - .012*r + .03*papo; sombra(g, x, y, RX);
    if (v.q === 'lado') peca(g, 'parado', x, y, v.m, sx, sy, 0); else faixas(g, v.q, x, y, v.m, sx, sy, 'pe', 0); return; }
  const p = fase(dist); vista(v, ang);
  if (p < CHAO*.45) salto(g, x, y, v, 'pouso', p/(CHAO*.45), false);
  else if (p < CHAO) { const n = (p - CHAO*.45)/(CHAO*.55), giro = vira(v, ang, n); salto(g, x, y, v, 'prep', n, false, giro); }
  else salto(g, x, y, v, 'ar', (p - CHAO)/(1 - CHAO), false); }

// pulo longo, k de 0 a 1. O jogo leva (x, y) do ponto de saída ao de chegada usando pulaAvanco(k)
const pulaAvanco = k => cl((k - LONGO.prep)/(LONGO.toca - LONGO.prep));
function pulo1(g, x, y, ang, k, v) { vista(v, ang);
  if (k < LONGO.prep) { const n = k/LONGO.prep, giro = vira(v, ang, n, 0); salto(g, x, y, v, 'prep', n, true, giro); } else if (k < LONGO.toca) salto(g, x, y, v, 'ar', pulaAvanco(k), true); else salto(g, x, y, v, 'pouso', cl((k - LONGO.toca)/(1 - LONGO.toca))*.9, true); }

// golpe da língua. mir: 1 olha para a direita. v (opcional): o do andar, para virar sem estalo na chegada. (tx, ty): onde a ponta encosta, em t = bateEm. Devolve a ponta enquanto a língua está fora, ou null
function golpe1(g, x, y, mir, t, tx, ty, v = null) { const J = GOLPE;
  // chegou de costas: a virada para o portão é a mesma do salto (afina, troca, abre)
  if (v && v.q && (v.q !== 'lado' || v.m !== mir) && t < VIRA) { const n = t/VIRA, k = S(PI*n), sx = (1 + .09*sm(n))*(1 - .38*k), sy = (1 - .09*sm(n))*(1 - .12*k); sombra(g, x, y, RX*1.15);
    if (n >= .5 || v.q === 'lado') peca(g, 'agacha', x, y, n >= .5 ? mir : v.m, sx, sy, 0); else faixas(g, v.q, x, y, v.m, sx, sy, 'dobrada', 0); return null; }
  if (v) { v.q = 'lado'; v.m = mir; }
  t = ((t % J.dura) + J.dura) % J.dura; sombra(g, x, y, RX*1.15);
  // encolhe e enche o papo (de boca fechada), segura tremendo, dispara; depois murcha e assenta: cada troca de pose acontece amassada
  if (t < .1) { const k = sm(t/.1); peca(g, 'agacha', x, y, mir, 1 + .09*k, 1 - .09*k, 0); return null; }
  if (t < J.sai) { const k = sm((t - .1)/(J.sai - .18)), n = Math.min(3, Math.floor(k*3.6)), tre = k > .7 ? (Math.floor(t*15 + .25) % 2 ? 1.5 : -1.5) : 0; peca(g, n ? 'papo' + n : 'agacha', x - 7*mir*k + tre, y, mir, 1.09 + .08*k, .91 - .03*k, 0); return null; }
  if (t >= J.volta) { const n = cl((t - J.volta)/(J.dura - J.volta)), k = 1 - sm(n); peca(g, n < .3 ? 'papo1' : 'agacha', x, y, mir, 1 + .12*k, 1 - .12*k + .03*S(PI*n), 0);
    return null; }
  let L = 0, dx = 0, sx = 1, sy = 1;
  if (t < J.bate) { const k = (t - J.sai)/(J.bate - J.sai); L = k*k; dx = mix(-6, 6, k); sx = 1.2 - .12*k; sy = 1.06 - .11*k; }                        // dispara
  else if (t < J.segura) { const k = (t - J.bate)/(J.segura - J.bate); L = 1; dx = 6; sx = 1.08 - .04*k; sy = .95 + .02*k; }                        // encosta
  else { const k = sm((t - J.segura)/(J.volta - J.segura)); L = 1 - k; dx = 6 - 6*k; sx = 1.04 + .08*k*k; sy = .97 - .06*k*k; }                     // recolhe
  const X = x + dx*mir; peca(g, 'golpe', X, y, mir, sx, sy, 0);
  const [bx, by] = D.boca, ox = X + bx*sx*mir, oy = y + by*sy, q = D.q.lingua, [, , w, h, , cy] = q, k = D.k, bola = D.bola, [IX, IY] = q;
  const ax = (tx - ox)*mir, ay = ty - oy, cheio = Math.hypot(ax, ay), comp = Math.max(bola/k, cheio*L), a = Math.atan2(ay, ax)*cl(L*3), cabo = comp - bola/k;
  if (t >= J.bate && t < J.bate + .18) { const v = (t - J.bate)/.18; tufo(g, 0, tx + 2*mir, ty, 11 + 11*v, 1 - v*v); }
  g.save(); g.translate(ox, oy); g.scale(mir, 1); g.rotate(a);   if (cabo > 0) g.drawImage(IM, IX, IY, w - bola, h, 0, -cy/k, cabo + .4, h/k);   // o cabo estica inteiro: em fatias ficava serrilhado
  g.drawImage(IM, IX + w - bola, IY, bola, h, cabo, -cy/k, bola/k, h/k); g.restore();
  const ponta = [ox + mir*Math.cos(a)*comp, oy + Math.sin(a)*comp];
  return L > .05 ? ponta : null; }

// pancada forte (não mata): solavanco de 0,3 s no desenho da direção em que está (não vira para a câmera). ang e v: os mesmos do andar
const DANO = .3;
function dano1(g, x, y, ang, t, v) { vista(v, ang); const n = cl(t/DANO), k = S(PI*n), am = 1 - sm(n), m = v.m, X = x - 6*Math.cos(ang)*k, Y = y - 4*Math.sin(ang)*k, sx = 1 + .18*am, sy = 1 - .2*am + .05*k; sombra(g, X, Y, RX*sx);
  if (v.q === 'lado') peca(g, 'agacha', X, Y, m, sx, sy, -.1*k); else faixas(g, v.q, X, Y, m, sx, 1 - .18*am, 'dobrada', 0); }

// morte: voa de costas, bate no chão, quica e some na poeira. Devolve false quando acabou
const morteDura = () => CAIDO + SOME + .4;
function morre1(g, x, y, mir, t) { if (t >= morteDura()) return false; const cai = .3, rec = 14*sm(t/cai), X = x - rec*mir;
  if (t < cai) { const k = t/cai, alt = 16*S(PI*k), tomba = sm((k - .45)/.55); sombra(g, X, y, RX, alt); peca(g, 'dano', X, y - alt, mir, 1 + .12*tomba, 1 - .26*tomba + .06*(1 - k), -.95*sm(k)); }
  else { const n = t - cai, k = 1 - cl(n/.16), quica = n > .1 && n < .3 ? 5*S(PI*(n - .1)/.2) : 0, A = 1 - cl((t - CAIDO - .04)/.2);
    if (A > 0) { g.save(); g.globalAlpha *= A; sombra(g, X, y, RX*1.3, quica); peca(g, 'caido', X, y - quica, mir, 1 + .2*k, 1 - .24*k); g.restore(); }
    if (n < .4) for (const l of [-1, 1]) { const v = n/.4; tufo(g, 1, X + l*(18 + 14*v), y - 3 - 5*v, 12 + 12*v, .8*(1 - v)); }
    [[-17, -4, 22, .03], [0, -9, 27, 0], [16, -5, 23, .06], [-4, 0, 24, .04]].forEach(([dx, dy, r, a], j) => { const v = t - CAIDO - a + .06; if (v > 0 && v < .5) tufo(g, j, X + dx*(.8 + .6*v), y + dy - 14*v, r*.95*(.45 + .55*Math.min(1, v/.15) + .25*v), v < .2 ? 1 : cl(1 - (v - .2)/.3)); }); }
  return true; }

// recuo: o sapo para este tanto antes do ponto de ataque dos outros, para a língua ter caminho até a porta
const anda = (g, x, y, ...r) => escala(g, x, y, () => anda1(g, x, y, ...r)), pulo = (g, x, y, ...r) => escala(g, x, y, () => pulo1(g, x, y, ...r));
const dano = (g, x, y, ...r) => escala(g, x, y, () => dano1(g, x, y, ...r)), morre = (g, x, y, ...r) => escala(g, x, y, () => morre1(g, x, y, ...r));
// a porta não cresce junto: o alvo entra e a ponta sai nas medidas do mapa
function golpe(g, x, y, mir, t, tx, ty, v) { const p = escala(g, x, y, () => golpe1(g, x, y, mir, t, x + (tx - x)/ESC, y + (ty - y)/ESC, v)); return p && [x + (p[0] - x)*ESC, y + (p[1] - y)*ESC]; }

return { load, anda, desloca, sobe, pulo, pulaAvanco, golpe, dano, morre, morteDura, PASSO:PASSO*ESC, GOLPE, danoDura:DANO, recuo:32*ESC, ESC, get alt() { return D.alt*ESC; }, get D() { return D; } };
})();
