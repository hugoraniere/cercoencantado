// Aranha dos filhotes nas costas e seus filhotes (frentes/aranha): só o desenho e o movimento, as regras ficam em bichos.js. Em teste, só com ?bichos=1.
// Corpo, pernas (coxa e canela) e poses inteiras saem das imagens (frentes/aranha/ferramentas/pecas.py); aqui nada é desenhado, só movido.
// Medidas em pontos do mapa, tempos em segundos, ângulos em radianos na tela (0 direita, +90 graus para baixo). (x, y): o chão no meio das patas.
window.Aranha = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, S = Math.sin, C = Math.cos, PI = Math.PI;
const E = { aranha:.318, filhote:.152 }, TAM = [1, 1.18, 1.36];   // pontos do mapa por pixel do atlas; tamanho por versão
const LARG = { aranha:62, filhote:27 }, ALTO = { aranha:50, filhote:19 };
const PASSO = { aranha:16, filhote:17 }, ERGUE = 9, APOIO = .56;   // px do atlas: quanto o pé vai para cada lado e quanto sobe; parte do ciclo com o pé no chão
const VIRA = .1, FINA = .22, FINA_F = .3, TROCA = .16;   // cada oitavo de volta: quanto dura e quanto afina; filhote entre frente e costas (não há vista de lado): afina mais e dá um pulinho
const BOTE = { arma:.14, salta:.36, bate:.42, volta:.64, dura:.95 };
const MORTE = { dor:.1, cai:.42, chao:.56, some:1.25, dura:1.75 }, MORTE_F = { cai:.26, some:.48, dura:.95 }, DESCE = .4, JUNTA = .6;
// 8 direções de 45 em 45 graus: [vista, espelho]
const RODA = [['right', 1], ['qfront', 1], ['front', 1], ['qfront', -1], ['right', -1], ['qback', -1], ['back', 1], ['qback', 1]];
// o filhote não tem vista de lado: [vista, espelho, ângulo dela], em volta
const RODAF = [['fqfront', 1, PI/4], ['ffront', 1, PI/2], ['fqfront', -1, 3*PI/4], ['fqback', -1, -3*PI/4], ['fback', 1, -PI/2], ['fqback', 1, -PI/4]];
const TOM = [null, [296, .62, 1.06], [200, .62, 1.0]];   // versões 2 e 3: matiz, saturação e luz do corpo (o olho fica como é)
const TOM_FILHO = { s:1.5, l:1.18 };   // PROVISÓRIO, até a arte própria: o filhote no tom da mãe, mais claro e mais vivo para não sumir nas costas dela
let TOM_F = 0;   // folha do filhote: no pântano, a mais escura (3), porque o marrom tem a mesma luz da estrada de lá
let D = null, IM = [], FX = [];
const VISTAS = new WeakMap();
const img = REDE.imagem;
async function load(dir, fx, pantano) { const [d, im, ...t] = await Promise.all([fetch(dir + 'aranha.json?v=2').then(r => r.json()), img(dir + 'aranha.webp?v=2'), ...[0, 2, 4].map(i => img(`${fx}tufo${i}.webp`))]); D = d; FX = t; IM = [im, null, null, null]; folha(1); folha(2); TOM_F = pantano ? 3 : 0; folha(TOM_F); }   // as cores das versões 2 e 3 saem já no carregamento: no meio da partida engasgaria
// versões 2 e 3: a mesma folha com o avermelhado do corpo em outra cor. Feita uma vez
function pinta(v) { const c = document.createElement('canvas'); c.width = IM[0].width; c.height = IM[0].height; const g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(IM[0], 0, 0); const q = g.getImageData(0, 0, c.width, c.height), p = q.data, [h, s, l] = TOM[v] || [];
  if (v === 3) { for (let i = 0; i < p.length; i += 4) { const k = cl((Math.max(p[i], p[i + 1], p[i + 2]) - 80)/50); if (!k || p[i + 1] > 150 && p[i + 1] > 1.5*p[i + 2]) continue; p[i] *= 1 - .3*k; p[i + 1] *= 1 - .34*k; p[i + 2] *= 1 - .34*k; } g.putImageData(q, 0, 0); return c; }   // escurece o corpo; o olho amarelo fica
  const hx = h/60, f = 1 - Math.abs(hx % 2 - 1), [r1, g1, b1] = hx < 1 ? [1, f, 0] : hx < 2 ? [f, 1, 0] : hx < 3 ? [0, 1, f] : hx < 4 ? [0, f, 1] : hx < 5 ? [f, 0, 1] : [1, 0, f];
  for (let i = 0; i < p.length; i += 4) { const r = p[i], gg = p[i + 1], b = p[i + 2]; if (!p[i + 3]) continue; const k = cl((.665 - gg/Math.max(r, 1))/.06); if (r < b || gg > 150 && gg > 1.5*b) continue;   // o avermelhado é o corpo; o marrom, o filhote; o amarelo do olho fica
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), cr = (mx - mn)*s*(1 + (TOM_FILHO.s - 1)*(1 - k)), m = (mx + mn)/2*l*(1 + (TOM_FILHO.l - 1)*(1 - k)) - cr/2; p[i] = m + r1*cr; p[i + 1] = m + g1*cr; p[i + 2] = m + b1*cr; }
  g.putImageData(q, 0, 0); return c; }
const folha = v => IM[v] || (IM[v] = pinta(v));

// ---- pernas ----
// põe a peça do osso p0->p1 em n0->n1: gira e estica só no comprimento (a grossura não muda)
function osso(g, im, q, p0, p1, ax, ay, bx, by) { const ux = p1[0] - p0[0], uy = p1[1] - p0[1], wx = bx - ax, wy = by - ay, L = Math.hypot(ux, uy), M = Math.hypot(wx, wy) || .01, ca = ux/L, sa = uy/L, cb = wx/M, sb = wy/M, s = M/L;
  g.save(); g.transform(cb*s*ca + sb*sa, sb*s*ca - cb*sa, cb*s*sa - sb*ca, sb*s*sa + cb*ca, ax, ay); g.drawImage(im, q[0], q[1], q[2], q[3], q[4] - p0[0], q[5] - p0[1], q[2], q[3]); g.restore(); }
// w: ciclos já andados; (dx, dy): para onde anda, no desenho; (cx, cy): quanto o corpo saiu do lugar; anda: 0 parado a 1 andando
function pernas(g, im, V, perto, w, dx, dy, cx, cy, P, anda) {
  for (const L of V.pernas) { if (L.perto !== perto) continue; const p = ((w + ((L.i + (L.lado === 'b' ? 1 : 0)) % 2)*.5 + .05*L.i) % 1 + 1) % 1, ar = p >= APOIO, u = ar ? sm((p - APOIO)/(1 - APOIO)) : p/APOIO;
    const vai = (ar ? 2*u - 1 : 1 - 2*u)*P*anda, sobe = ar ? S(PI*(p - APOIO)/(1 - APOIO))*ERGUE*anda : 0, fx = dx*vai, fy = dy*vai - sobe, curto = L.A ? .38 : 0;
    const rx = L.raiz[0] + cx, ry = L.raiz[1] + cy; let jx = L.joelho[0] + fx*curto + cx*(1 - curto), jy = L.joelho[1] + (dy*vai*curto - sobe*(L.A ? .7 : 0)) + cy*(1 - curto*.5), px = L.ponta[0] + fx, py = L.ponta[1] + fy;
    if (L.A) osso(g, im, L.A, L.raiz, L.joelho, rx, ry, jx, jy); if (L.B) osso(g, im, L.B, L.joelho, L.ponta, jx, jy, px, py); } }
const peca = (g, im, q, x = 0, y = 0) => g.drawImage(im, q[0], q[1], q[2], q[3], q[4] + x, q[5] + y, q[2], q[3]);
// o bicho por peças, no chão (0, 0) já na escala dele
function corpo(g, im, nm, w, dx, dy, P, anda, resp, dor) { const V = D.vistas[nm], f = w*4*PI, cx = anda*.7*S(f/2), cy = -anda*1.7*Math.abs(S(f/2 + .5)) + (1 - anda)*1*S(resp);
  g.save(); g.translate(-V.pe[0], -V.pe[1]); pernas(g, im, V, 0, w, dx, dy, cx, cy, P, anda); peca(g, im, V.corpo, cx, cy); pernas(g, im, V, 1, w, dx, dy, cx, cy, P, anda);
  if (V.cabeca) { const hy = cy + anda*.9*S(f/2 + 1.6) + (1 - anda)*.6*S(resp + 1); if (dor) { const [a, b] = V.dorEm, [c, d] = V.cabEm; peca(g, im, V.dor, c - a + cx, d - b + hy); } else peca(g, im, V.cabeca, cx, hy); }
  g.restore(); }
function pose(g, im, nm) { const q = D.poses[nm]; g.drawImage(im, q.q[0], q.q[1], q.q[2], q.q[3], q.q[4] - q.centro[0] + q.em[0], q.q[5] - q.centro[1] + q.em[1], q.q[2], q.q[3]); }
function tufo(g, j, x, y, r, a) { const im = FX[j % 3], h = r*im.height/im.width; if (!(a > 0)) return; g.save(); g.globalAlpha *= a; g.drawImage(im, x - r/2, y - h/2, r, h); g.restore(); }
function nuvem(g, x, y, r, t) { for (let j = 0; j < 6; j++) { const a = j*1.05 + .3, v = t - .02*((j*5) % 6) + .06; if (v > 0 && v < .55) tufo(g, j, x + C(a)*r*(.35 + .9*v), y - r*.22 + S(a)*r*.3 - 16*v, r*(.75 + .9*v), .95*Math.min(1, v/.06)*(1 - sm((v - .2)/.35))); } }

const sombra = (g, k, alt, f) => { g.save(); g.translate(0, -5*k); Sombra.chao(g, 20*k, alt, f*.85, .42); g.restore(); };   // pequena, embaixo da barriga, entre as patas

// ---- para onde olha ----
// aranha: passa de 45 em 45 graus, sem pular vista (de um lado para o outro passa sempre pela frente ou pelas costas). A cada passo o corpo afina e abre.
const gira = (a, b) => Math.atan2(S(a - b), C(a - b));
function olha(z, ang, T, solto) { const alvo = z.i == null ? 0 : gira(ang, z.i*PI/4); if (z.i == null) { z.i = z.de = ((Math.round(ang/(PI/4)) % 8) + 8) % 8; z.t = -9; z.r = 0; z.T = T; }
  else if (Math.abs(alvo) > (solto ? .48 : .4) && T - z.t >= VIRA) { z.de = z.i; z.i = (z.i + (alvo > 0 ? 1 : 7)) % 8; z.t = T; }
  const f = cl((T - z.t)/VIRA), i = f < .5 ? z.de : z.i, r = cl(gira(ang, i*PI/4), -.4, .4)*.3; z.r += (r - z.r)*Math.min(1, Math.max(0, T - z.T)*12); z.T = T; z.sx = 1 - FINA*S(PI*f); z.virando = f < 1; return i; }
// filhote: passa de uma vista para a vizinha, com folga para não ficar trocando no limite entre duas
function olhaF(z, ang, T) { const longe = i => Math.abs(gira(ang, RODAF[i][2])) + (i > 2 ? .5 : 0);   /* na estrada deitada prefere mostrar o rosto */ let j = 0; for (let i = 1; i < 6; i++) if (longe(i) < longe(j)) j = i;
  if (z.i == null) { z.i = z.de = j; z.t = -9; } else if (j !== z.i && longe(z.i) > longe(j) + .15 && T - z.t >= TROCA) { z.de = z.i; z.i = (z.i + ((j - z.i + 6) % 6 <= 3 ? 1 : 5)) % 6; z.t = T; }
  const some = (z.i > 2) !== (z.de > 2), f = cl((T - z.t)/(some ? TROCA : VIRA)); z.sx = 1 - (some ? FINA_F : FINA)*S(PI*f); z.pula = some ? 5*S(PI*f) : 0; return RODAF[f < .5 ? z.de : z.i]; }
const estado = tr => { let z = VISTAS.get(tr); if (!z) VISTAS.set(tr, z = { f:((tr.speed*7919) % 1 + 1) % 1 }); return z; };   // f: cada uma começa o passo num ponto

function draw(g, WT, o) { g.save(); g.setTransform(WT); g.imageSmoothingQuality = 'high'; g.globalAlpha = o.alpha ?? 1; if (o.kind === 'filhote') filhote(g, o); else aranha(g, o); g.restore(); }
// batendo, encara a madeira: de costas para quem vê, ou de frente se a estrada chega descendo
const noPortao = tr => { const a = tr.ang || 0, l = C(a) < -.2 ? 3*PI/4 : PI/4; return S(a) > .5 ? l : -l; };
function aranha(g, o) { const tr = o.ref, v = (o.tier || 1) - 1, k = TAM[v], e = E.aranha*k, im = folha(v), T = o.tempo || 0;
  if (!tr) { g.translate(o.x, o.y); g.scale(e, e); corpo(g, im, 'qfront', 0, 0, 0, 0, 0, 0, false); return; }
  const z = estado(tr); if (tr.state === 'die') return morre(g, o, z, im, k, e);
  const bate = o.atk != null, t = bate ? o.atk*BOTE.dura : 0, ang = bate ? noPortao(tr) : tr.ang || 0, i = olha(z, ang, T, !bate), [nm, mir] = RODA[i];
  if (bate && nm[0] === 'q' && !z.virando) return bote(g, o, z, im, k, e, t, mir, nm);
  const anda = bate || o.lt === 0 ? 0 : 1; const passou = cl(T - (z.ta ?? T), 0, .1)*8; z.ta = T; z.anda = (z.anda ?? anda) + cl(anda - (z.anda ?? anda), -passou, passou);
  if (o.dor) z.dor = T + .2; const dor = z.dor > T, aperta = dor ? .08*S(PI*cl((z.dor - T)/.2)) : 0;   // dano: aperta o corpo e faz cara de dor (3/4 de frente)
  const a = (tr.ang || 0) - z.r, w = tr.d*APOIO/(2*PASSO.aranha*e) + z.f; 
  g.translate(o.x, o.y); sombra(g, k, o.salto || 0, 1); g.rotate(z.r); g.scale(e*mir*z.sx*(1 + aperta*.6), e*Math.min(1.1, 2 - z.sx)*(1 - aperta)); corpo(g, im, nm, w, C(a)*mir, S(a), PASSO.aranha, z.anda, T*3 + z.f*6, dor); }
// golpe no portão: arma (patas da frente no ar, recua), salta, acerta e volta
function bote(g, o, z, im, k, e, t, mir, vista) { const B = BOTE, costas = vista === 'qback', [R0, R1, R2] = costas ? [0, -.05, .03] : [-.16, -.24, -.3], sobe = costas ? -.45 : 0, X1 = costas ? 14 : 22; let x = 0, y = 0, sx = 1, sy = 1, r = R0, nm = null, s = 0;   // R: inclinação parada, armando e acertando; sobe: de costas, investe também para cima
  if (t < B.arma) { s = sm(t/B.arma); sy = 1 - .1*s; sx = 1 + .06*s; }
  else if (t < B.salta) { s = sm((t - B.arma)/.14); nm = 'preparar'; x = -9*s; r = R0 + (R1 - R0)*s; sy = .9 + .14*s; sx = 1.06 - .07*s; }
  else if (t < B.volta) { s = cl((t - B.salta)/(B.bate - B.salta)); nm = 'bote'; x = -9 + (X1 + 9)*s; y = -9*S(PI*s) - 6*s; r = R1 + (R2 - R1)*s; const q = cl((t - B.bate)/.1); sx = t < B.bate ? 1.08 : 1.08 - .14*S(PI*q) - .08*q; sy = t < B.bate ? .96 : .96 + .1*S(PI*q) + .04*q; }
  else { s = sm((t - B.volta)/(B.dura - B.volta)); x = X1*(1 - s); r = R0 + (R2 - R0)*(1 - s); y = -5*S(PI*s) - 6*(1 - s); const q = S(PI*cl((t - B.volta)/.2)); sy = 1 - .08*q; sx = 1 + .05*q; }
  o.ref.corpo = [x*k*mir, x*k*sobe + y*k];
  g.save(); g.translate(o.x + x*k*mir, o.y + x*k*sobe); sombra(g, k, -y*k, 1); g.translate(0, y*k); g.rotate(r*mir); g.scale(e*mir*sx, e*sy); z.r = 0; z.anda = 0;
  if (nm) pose(g, im, costas ? nm + 'C' : nm); else corpo(g, im, vista, z.f, 0, 0, 0, 0, o.tempo*3, o.dor); g.restore(); }
const GIRA = [[0], [], [2], [], [4], [5, 4], [6, 7, 0], [7, 0]];   // morte: vistas (posição em RODA) por onde passa até o 3/4 de frente
// a hora de cada troca de vista: com mais de uma no caminho, começa antes
function trocas(i) { const comeca = GIRA[i].length > 1 ? .06 : .1, cada = .09;
  return GIRA[i].map((_, j) => comeca + j*cada); }
const fim = i => i > 2 && i < 6 ? 3 : 1;
const pousa = (t, esp) => esp ? 12*(1 - sm((t - esp)/.08)) : 0;   // logo depois do giro o corpo ainda está baixo (e os filhotes com ele)
// morte: sente o golpe, tomba já sem os filhotes (que descem sozinhos), vira de patas para cima e some na poeira
function morre(g, o, z, im, k, e) { const M = MORTE, t = o.ref.t, i = z.i ?? 1, V = GIRA[i], tv = trocas(i); if (t >= M.dura) return;
  const p = tv.filter(a => t >= a).length, [nm0, mir] = RODA[p < V.length ? V[p] : fim(i)], vira = p < V.length, afina = 1 - .3*Math.max(0, ...tv.map(a => 1 - Math.abs(t - a)/.05));   // de costas ou de lado, gira pelas vistas do caminho até a de frente, a única com pose de tombo
  g.translate(o.x, o.y); let y = 0, r = 0, sx = 1, sy = 1, nm = 'morta', q;
  if (t < M.dor) { q = t/M.dor; nm = vira ? null : 'dano'; sx = afina; sy = 1 - .1*q; r = -.05*q; }
  else if (t < M.cai) { q = (t - M.dor)/(M.cai - M.dor); nm = vira ? null : 'tomba'; sx = afina; sy = .9 + .14*S(PI*cl(q*1.5)) + .1*cl(q*3); sy = Math.min(sy, 1.06); r = -.05 - .5*q*q; y = -14*S(PI*.5*q); sy *= 1 - .3*sm((q - .7)/.3); }
  else if (t < M.chao) { q = (t - M.cai)/(M.chao - M.cai); r = -.4*(1 - q); y = -14*(1 - q*q); sy = .7 + .3*sm(q*1.4); }
  else { q = cl((t - M.chao)/.2); sy = 1 - .16*S(PI*q); sx = 1 + .09*S(PI*q); y = -4*S(PI*cl((t - M.chao - .2)/.14)); r = .025*S((t - M.chao)*16)*(1 - cl((t - M.chao)/.6)); }
  if (!vira) y += pousa(t, espera(o.ref));   // sai do giro com os pés no chão e só então sobe
  const A = 1 - cl((t - M.some)/.12); if (A > 0) { sombra(g, k*1.1, Math.max(0, -y*k), A); g.save(); g.globalAlpha *= A; g.translate(0, y*k); g.rotate(r*mir); g.scale(e*mir*sx, e*sy);
    if (nm) pose(g, im, nm); else corpo(g, im, nm0, o.ref.d*APOIO/(2*PASSO.aranha*e) + z.f, 0, 0, 0, 0, 0, false); g.restore(); }
  if (t > M.chao && t < M.chao + .4) for (const l of [-1, 1]) { const v = (t - M.chao)/.4; tufo(g, 1, l*(22 + 18*v)*k, 3 - 5*v, (11 + 12*v)*k, .75*(1 - v)); }   // a pancada levanta poeira
  if (t > M.some - .08) nuvem(g, 0, -8*k, 34*k, t - M.some + .08); }

// salto do filhote no tempo n.k: [x, y, chão embaixo dele, tamanho]. junta: 1 na beira da estrada, 0 na fila
function salto(n) { const u = cl(n.k/DESCE), s = sm(u); return [n.x + (n.ax - n.x)*(1 - (1 - u)*(1 - u)), n.y + (n.ay - n.y)*s - n.alto*S(PI*u), n.cy + (n.ay - n.cy)*s, .55 + .45*s]; }
const junta = n => 1 - sm((n.k - DESCE)/JUNTA);

function filhote(g, o) { const tr = o.ref, v = (o.tier || 1) - 1, tam = o.tam || 1, e = E.filhote*tam, im = folha(v || TOM_F), T = o.tempo || 0; if (!tr) { g.translate(o.x, o.y); g.scale(e, e); corpo(g, im, 'fqfront', 0, 0, 0, 0, 0, 0, false); return; }
  if (tr.nasce && tr.nasce.mae.t < tr.nasce.esp) return;   // ainda pintado nas costas da mãe
  const ang = o.atk != null ? noPortao(tr) : tr.ang || 0;
  const z = estado(tr), [nm, mir, olhar] = olhaF(z, ang, T), n = tr.nasce; let x = o.x, y = o.y, alt = o.salto || 0, k = 1, w = tr.d*APOIO/(2*PASSO.filhote*e) + z.f, r = 0, sy = 1, A = 1, caido = false;
  if (n && n.ar) { const u = cl(n.k/DESCE), [, , chao, tam] = salto(n); y += pousa(n.mae.t, n.esp)*TAM[(n.mae.tier || 1) - 1]; k = tam; alt = chao - y; w = n.k*5 + z.f; r = .22*S(PI*2*u)*mir; }   // no ar, descendo das costas da mãe ((x, y) já é o do salto)
  if (tr.state === 'die') { const M = MORTE_F, t = tr.t; if (t >= M.dura) return; const u = cl(t/M.cai); caido = u > .5; z.sx = 1; alt *= 1 - sm(u); if (n && n.ar) y = salto(n)[2] - alt; const h = 15*S(PI*u); alt += h; y -= h; A = 1 - cl((t - M.some)/.1);   // pula com o golpe e, no alto, vira de barriga para cima
    r = (caido ? -.45*(1 - sm(u*2 - 1)) : -.5*sm(u*2))*mir; sy = 1 - .3*S(PI*cl((u - .3)/.4)) - .14*S(PI*cl((t - M.cai)/.16)); }
  else { const q = cl(gira(ang, olhar), -.8, .8)*.32; z.r = z.r == null ? q : z.r + (q - z.r)*Math.min(1, Math.max(0, T - z.T)*12); z.T = T; r += z.r; y -= z.pula; alt += z.pula; }   // inclina o corpo para onde a estrada vai
  let bx = 0; if (o.atk != null) { const q = o.atk; bx = (q < .16 ? -4*sm(q/.16) : q < .31 ? -4 + 16*sm((q - .16)/.15) : 12*(1 - sm((q - .36)/.5)))*(C(tr.ang || 0) < -.2 ? -1 : 1); alt += 6*S(PI*cl((q - .14)/.26)); y -= 6*S(PI*cl((q - .14)/.26)); }
  tr.corpo = [x - o.x + bx, y - o.y];   // onde o corpo está em relação ao ponto do mapa: quem desenha efeito em cima dele lê aqui
  if (A > 0) { g.save(); g.globalAlpha *= A; g.translate(x + bx, y + alt); Sombra.chao(g, 10*k*tam*z.sx, alt, n && n.ar ? cl(n.k/DESCE)*A : A, .42); g.translate(0, -alt); g.rotate(r); g.scale(e*k*mir*z.sx, e*k*sy);
    const a = ang - r; if (caido) pose(g, im, 'fmorta'); else corpo(g, im, nm, w, C(a)*mir, S(a), PASSO.filhote, o.atk != null || tr.state === 'die' || o.lt === 0 ? 0 : 1, T*4 + z.f*6, false); g.restore(); }
  if (tr.state === 'die' && tr.t > MORTE_F.some - .06) { g.translate(x, y + alt); nuvem(g, 0, -4*tam, 13*tam, tr.t - MORTE_F.some + .06); } }
// a mãe tomba: de onde os filhotes saltam (alto, um lado, outro lado), no mapa. As vistas de andar já trazem os filhotes pintados nas costas; só depois da última troca de vista (espera, em segundos) os que saltam aparecem
const espera = tr => trocas(estado(tr).i ?? 1).pop() || 0;
function costas(tr, x, y) { const [nm, mir] = RODA[fim(estado(tr).i ?? 1)], V = D.vistas[nm], e = E.aranha*TAM[(tr.tier || 1) - 1]; return V.filhos.slice(0, 3).map(([a, b]) => [x + (a - V.pe[0])*e*mir, y + (b - V.pe[1])*e + 6]); }
return { load, draw, costas, espera, TAM, ALTO, LARG, BOTE, DESCE, salto, junta, dura:kind => kind === 'filhote' ? MORTE_F.dura : MORTE.dura };
})();
