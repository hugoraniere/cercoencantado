// Aranha dos filhotes nas costas e seus filhotes (frentes/aranha): só o desenho e o movimento, as regras ficam em bichos.js. Em teste, só com ?bichos=1.
// Corpo, pernas (coxa e canela) e poses inteiras saem das imagens (frentes/aranha/ferramentas/pecas.py); aqui nada é desenhado, só movido.
// Medidas em pontos do mapa, tempos em segundos, ângulos em radianos na tela (0 direita, +90 graus para baixo). (x, y): o chão no meio das patas.
window.Aranha = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, S = Math.sin, C = Math.cos, PI = Math.PI;
const E = { aranha:.318, filhote:.152 }, TAM = [1, 1.18, 1.36];   // pontos do mapa por pixel do atlas; tamanho por versão
const LARG = { aranha:62, filhote:27 }, ALTO = { aranha:50, filhote:19 };
const PASSO = { aranha:16, filhote:26 }, ERGUE = 9, APOIO = .56, CALMO = 1.9;   // px do atlas: quanto o pé vai para cada lado e quanto sobe; parte do ciclo com o pé no chão; CALMO: quanto o filhote anda a mais por passo (com o pé preso no chão dava 7 passos por segundo, e as patas só piscavam)
const BOTE = { arma:.14, salta:.36, bate:.42, volta:.64, dura:.95 };
const MORTE = { dor:.1, cai:.42, chao:.56, some:1.25, dura:1.75 }, MORTE_F = { cai:.26, some:.48, dura:.95 }, DESCE = .4, JUNTA = .6;
// 8 direções de 45 em 45 graus: [vista, espelho]
const RODA = [['right', 1], ['qfront', 1], ['front', 1], ['qfront', -1], ['right', -1], ['qback', -1], ['back', 1], ['qback', 1]];
// a volta inteira: as que pousam são as de RODA; entre elas, os corpos do meio (virada.webp, frentes/viradas). As patas são sempre as peças da caminhada, levadas de uma vista à outra (pernas)
const LADO = [[0, 'right', 1], [22.5, 'f22'], [45, 'qfront', 1], [67.5, 'f67'], [90, 'front', 1]], TRAS = [[-90, 'back', 1], [-67.5, 'c67'], [-45, 'qback', 1], [-33, 'c33'], [-22, 'c22'], [-11, 'c11']];
const VOLTA = [...LADO.map(([a, v, p]) => [a, v, 1, p]), ...LADO.slice(0, -1).reverse().map(([a, v, p]) => [180 - a, v, -1, p]), ...TRAS.slice(1).reverse().map(([a, v, p]) => [-180 - a, v, -1, p]), ...TRAS.map(([a, v, p]) => [a, v, 1, p])], POUSA = RODA.map(([v, m]) => VOLTA.findIndex(r => r[1] === v && r[2] === m)); VOLTA.t = .06;
// filhote: [graus, vista, espelho, pousa, peso]; as que não pousam vêm de virada.webp
const VOLTAF = [[0, 'fs0', 1], [45, 'fqfront', 1, 1], [67, 'ff67', 1], [90, 'ffront', 1, 1], [113, 'ff67', -1], [135, 'fqfront', -1, 1], [180, 'fs0', -1], [-135, 'fqback', -1, 1, 28], [-113, 'fc67', -1], [-90, 'fback', 1, 1, 28], [-67, 'fc67', 1], [-45, 'fqback', 1, 1, 28]];
const TOM = [null, [296, .62, 1.06], [200, .62, 1.0]];   // versões 2 e 3: matiz, saturação e luz do corpo (o olho fica como é)
const TOM_FILHO = { s:1.5, l:1.18 };   // PROVISÓRIO, até a arte própria: o filhote no tom da mãe, mais claro e mais vivo para não sumir nas costas dela
let TOM_F = 0;   // folha do filhote: no pântano, a mais escura (3), porque o marrom tem a mesma luz da estrada de lá
let CH = null, D = null, IM = [], DM = null, IMM = [];   // DM, IMM: os desenhos do meio da virada
const VISTAS = new WeakMap();
const img = REDE.imagem;
// as patas que a folha não repete: o osso que sai de outra pata (o nome dela no lugar do recorte; oA e oB guardam de quem é) e, de frente e de costas, o outro lado, que é este no espelho (o 1 no fim do recorte avisa o osso() para virar o desenho)
function completa(vistas) { for (const V of Object.values(vistas)) for (const L of V.pernas) for (const s of 'AB') if (typeof L[s] === 'string') { const [v, n] = L[s].split(' '); L['o' + s] = vistas[v].pernas.find(p => p.lado + p.i === n); }
  for (const V of Object.values(vistas)) if (V.esp) { const X = 2*V.pe[0], p = q => [X - q[0], q[1]], c = q => Array.isArray(q) ? [q[0], q[1], q[2], q[3], X - q[4] - q[2], q[5], 1] : q; V.pernas = V.pernas.flatMap(L => [L, { ...L, lado:'b', raiz:p(L.raiz), joelho:p(L.joelho), ponta:p(L.ponta), A:c(L.A), B:c(L.B) }]); } }
async function load(dir, pantano) { const [dm, imm, d, im] = await Promise.all([fetch(dir + 'virada.json?v=2').then(r => r.json()), img(dir + 'virada.webp?v=2'), fetch(dir + 'aranha.json?v=3').then(r => r.json()), img(dir + 'aranha.webp?v=3')]); D = d; DM = dm; completa(d.vistas); CH = chaves(); IMM = [imm, null, null, null]; IM = [im, null, null, null]; folha(1); folha(2); TOM_F = pantano ? 3 : 0; folha(TOM_F); }   // as cores das versões 2 e 3 saem já no carregamento: no meio da partida engasgaria
// versões 2 e 3: a mesma folha com o avermelhado do corpo em outra cor. Feita uma vez
function pinta(v, base = IM[0]) { const c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(base, 0, 0); const q = g.getImageData(0, 0, c.width, c.height), p = q.data, [h, s, l] = TOM[v] || [];
  if (v === 3) { for (let i = 0; i < p.length; i += 4) { const k = cl((Math.max(p[i], p[i + 1], p[i + 2]) - 80)/50); if (!k || p[i + 1] > 150 && p[i + 1] > 1.5*p[i + 2]) continue; p[i] *= 1 - .3*k; p[i + 1] *= 1 - .34*k; p[i + 2] *= 1 - .34*k; } g.putImageData(q, 0, 0); return c; }   // escurece o corpo; o olho amarelo fica
  const hx = h/60, f = 1 - Math.abs(hx % 2 - 1), [r1, g1, b1] = hx < 1 ? [1, f, 0] : hx < 2 ? [f, 1, 0] : hx < 3 ? [0, 1, f] : hx < 4 ? [0, f, 1] : hx < 5 ? [f, 0, 1] : [1, 0, f];
  for (let i = 0; i < p.length; i += 4) { const r = p[i], gg = p[i + 1], b = p[i + 2]; if (!p[i + 3]) continue; const k = cl((.665 - gg/Math.max(r, 1))/.06); if (r < b || gg > 150 && gg > 1.5*b) continue;   // o avermelhado é o corpo; o marrom, o filhote; o amarelo do olho fica
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), cr = (mx - mn)*s*(1 + (TOM_FILHO.s - 1)*(1 - k)), m = (mx + mn)/2*l*(1 + (TOM_FILHO.l - 1)*(1 - k)) - cr/2; p[i] = m + r1*cr; p[i + 1] = m + g1*cr; p[i + 2] = m + b1*cr; }
  g.putImageData(q, 0, 0); return c; }
const folha = v => IM[v] || (IM[v] = pinta(v)), folhaM = v => IMM[v] || (IMM[v] = pinta(v, IMM[0]));

// ---- pernas ----
// põe a peça do osso p0->p1 em n0->n1: gira e estica só no comprimento (a grossura não muda)
function osso(g, im, q, p0, p1, ax, ay, bx, by) { const ux = p1[0] - p0[0], uy = p1[1] - p0[1], wx = bx - ax, wy = by - ay, L = Math.hypot(ux, uy), M = Math.hypot(wx, wy) || .01, ca = ux/L, sa = uy/L, cb = wx/M, sb = wy/M, s = M/L;
  g.save(); g.transform(cb*s*ca + sb*sa, sb*s*ca - cb*sa, cb*s*sa - sb*ca, sb*s*sa + cb*ca, ax, ay); if (q[6]) g.scale(-1, 1); g.drawImage(im, q[0], q[1], q[2], q[3], q[6] ? p0[0] - q[4] - q[2] : q[4] - p0[0], q[5] - p0[1], q[2], q[3]); g.restore(); }
// as patas pelo ângulo do corpo, de -90 (costas) a 90 (frente): em cada vista-chave, pata -> pontos em relação ao pé e a peça. O nome da pata é o da vista de lado (a: a perna do lado de cá, b: a do lado de lá, 0 a da frente); nas de costas a folha numera o outro lado ao contrário
const NOMES = { qback:L => L.lado === 'b' ? 'b' + (2 - L.i) : 'a' + L.i, back:L => (L.lado === 'a' ? 'b' : 'a') + L.i };
function chaves() { const chave = (v, k = 1) => { const V = D.vistas[v], nome = NOMES[v.replace(/^f(?=q?back|q?front)/, '')] || (L => L.lado + L.i), M = new Map(), p = q => [(q[0] - V.pe[0])*k, (q[1] - V.pe[1])*k]; for (const L of V.pernas) M.set(nome(L), { L, perto:L.perto, r:p(L.raiz), j:p(L.joelho), p:p(L.ponta) }); return M; };
  const f = ['fback', 'fqback', 'right', 'fqfront', 'ffront'].map(v => chave(v, v === 'right' ? .85 : 1)), lado = f[2]; for (const [n, q] of lado) q.L = (f[3].get(n) || f[1].get(n) || { L:null }).L; for (const [n, q] of lado) if (!q.L) lado.delete(n);   // o filhote não tem vista de lado na folha: os pontos são os da mãe, no tamanho dele, com as peças dele
  return { aranha:['back', 'qback', 'right', 'qfront', 'front'].map(v => chave(v)), filhote:f }; }
const mistura = (a, b, k) => [a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k];
// de (a, na raiz ra) até (b, na raiz rb), girando em volta da raiz r e sem encurtar no caminho: em linha reta a pata encolhia no meio
const arco = (ra, a, rb, b, k, r) => { const x = a[0] - ra[0], y = a[1] - ra[1], X = b[0] - rb[0], Y = b[1] - rb[1], l = Math.hypot(x, y), M = Math.hypot(X, Y), d = Math.atan2(x*Y - y*X, x*X + y*Y); if (Math.min(l, M) < 4 || Math.abs(d) > 2.4) return mistura(a, b, k); const t = Math.atan2(y, x) + d*k, L = l + (M - l)*k; return [r[0] + L*C(t), r[1] + L*S(t)]; };
const some = (q, w) => { const e = .8 + .2*cl((w - .6)/.4), f = p => mistura(q.r, p, e); return { r:q.r, j:f(q.j), p:f(q.p), L:q.L, O:q, perto:q.perto }; };   // a pata que só existe numa das duas vistas (w: quanto já se está nela) fica atrás do corpo até perto dela e então aparece inteira: esticando aos poucos ela virava um toco
function pata(K, n, t) { const u = cl((t + 90)/180)*4, i = Math.min(3, Math.floor(u)), k = u - i, A = K[i].get(n), B = K[i + 1].get(n); if (!A && !B) return null; if (!A || !B) { const w = A ? 1 - k : k; return w < .6 ? null : some(A || B, w); } const a = A, b = B, Q = k < .5 ? A : B; const r = mistura(a.r, b.r, k), j = arco(a.r, a.j, b.r, b.j, k, r); return { r, j, p:arco(a.j, a.p, b.j, b.p, k, j), L:Q.L, O:Q === A ? B : A, perto:Q.perto }; }
// w: ciclos já andados; tc: ângulo do corpo; tp: o dos pés, que vêm um pouco depois; (dx, dy): para onde anda, no desenho; (cx, cy): quanto o corpo saiu do lugar; anda: 0 parado a 1 andando
// as patas de cada ângulo ficam prontas: o corpo para em poucos ângulos e os pés quase sempre no mesmo, e a conta (igual para todas as aranhas) se repetia duas vezes por aranha a cada quadro
const PRONTAS = new WeakMap(), LIMITE = 64;   // vistas-chave -> ângulo -> pata -> pontos e peças. No meio da virada o ângulo é quebrado: cheio, recomeça
function patasEm(K, t) { let M = PRONTAS.get(K); if (!M) PRONTAS.set(K, M = new Map());
  let R = M.get(t); if (R) return R; if (M.size >= LIMITE) M.clear(); M.set(t, R = new Map());
  const u = cl((t + 90)/180)*4, i = Math.min(3, Math.floor(u)), [A, B] = u - i < .5 ? [K[i], K[i + 1]] : [K[i + 1], K[i]];
  for (const n of new Set([...A.keys(), ...B.keys()])) { const q = pata(K, n, t); if (!q) continue;
    const LA = q.L.A ? q.L : q.O.L, LB = q.L.B ? q.L : q.O.L, DA = LA && LA.oA || LA, DB = LB && LB.oB || LB, m = +n[1];
    q.par = ((m + (n[0] === 'b' ? 1 : 0)) % 2)*.5; q.atras = .05*m; q.A = LA && LA.A ? DA : null;   // par, atras: o lugar da pata no passo; A, B: de quem é a peça de cada osso
    q.B = LB && LB.B && Math.hypot(q.p[0] - q.j[0], q.p[1] - q.j[1]) > .62*Math.hypot(DB.ponta[0] - DB.joelho[0], DB.ponta[1] - DB.joelho[1])*(DB === LB ? 1 : .5) ? DB : null; R.set(n, q); }
  return R; }
function pernas(g, im, K, perto, w, tc, tp, dx, dy, cx, cy, P, anda) { const noCorpo = patasEm(K, tc);
  for (const [n, q] of patasEm(K, tp)) { if (q.perto !== perto) continue; const c = noCorpo.get(n) || q, p = ((w + q.par + q.atras) % 1 + 1) % 1, ar = p >= APOIO, v = ar ? sm((p - APOIO)/(1 - APOIO)) : p/APOIO;
    const vai = (ar ? 2*v - 1 : 1 - 2*v)*P*anda, sobe = ar ? S(PI*(p - APOIO)/(1 - APOIO))*ERGUE*anda : 0, fx = dx*vai, fy = dy*vai - sobe;
    const mx = c.j[0] + (q.j[0] - c.j[0])*.5, my = c.j[1] + (q.j[1] - c.j[1])*.5, curto = .38*cl(Math.hypot(mx - c.r[0], my - c.r[1])/16);
    const rx = c.r[0] + cx, ry = c.r[1] + cy, jx = mx + fx*curto + cx*(1 - curto), jy = my + dy*vai*curto - sobe*(curto/.38*.7) + cy*(1 - curto*.5);
    if (q.A && Math.hypot(jx - rx, jy - ry) > 5) osso(g, im, q.A.A, q.A.raiz, q.A.joelho, rx, ry, jx, jy);
    if (q.B) osso(g, im, q.B.B, q.B.joelho, q.B.ponta, jx, jy, q.p[0] + fx, q.p[1] + fy); } }
const peca = (g, im, q, x = 0, y = 0) => g.drawImage(im, q[0], q[1], q[2], q[3], q[4] + x, q[5] + y, q[2], q[3]);
const GRAUS = { back:-90, c67:-67.5, qback:-45, c33:-33, c22:-22, c11:-11, right:0, f22:22.5, qfront:45, f67:67.5, front:90, fback:-90, fc67:-67, fqback:-45, fs0:0, fqfront:45, ff67:67, ffront:90 };
// para o lado espelhado e nas de costas vale a mesma pata: quando o espelho troca (passando de frente ou de costas) o passo continua de onde estava
const meiaVolta = mir => mir < 0 ? .5 : 0;
// o bicho por peças, no chão (0, 0) já na escala dele. im: a folha das peças; imM: a dos corpos do meio. mir: o espelho em que o corpo está; pes: [graus, espelho] dos pés, que chegam depois do corpo (sem ele, os da vista); (dx, dy) no mapa, sem espelho
function corpo(g, im, nm, w, dx, dy, P, anda, resp, dor, imM, mir = 1, pes) { const V = D.vistas[nm], tc = GRAUS[nm], [tp, mp] = pes || [tc, mir], K = CH[/^f(?!\d|ront)/.test(nm) ? 'filhote' : 'aranha'], f = w*4*PI, cx = anda*.7*S(f/2), cy = -anda*.45*(1 - C(f + 1)) + (1 - anda)*1*S(resp);   // sobe e desce em curva: o valor absoluto do seno batia seco embaixo, e a cabeça tremia
  const patas = perto => { g.save(); g.scale(mir*mp, 1); pernas(g, im, K, perto, w + meiaVolta(mp), mp === mir ? tc : Math.sign(tc)*90, tp, dx*mp, dy, cx*mir*mp, cy, P, anda); g.restore(); };
  g.save(); patas(0); if (!V) { const q = DM[nm]; g.drawImage(imM, q[0], q[1], q[2], q[3], cx - q[4], cy - q[5], q[2], q[3]); } else { g.translate(-V.pe[0], -V.pe[1]); peca(g, im, V.corpo, cx, cy); g.translate(V.pe[0], V.pe[1]); } patas(1);
  if (V && V.cabeca) { g.translate(-V.pe[0], -V.pe[1]); const hy = cy + anda*.25*S(f/2 + 1.6) + (1 - anda)*.6*S(resp + 1); if (dor) { const [a, b] = V.dorEm, [c, d] = V.cabEm; peca(g, im, V.dor, c - a + cx, d - b + hy); } else peca(g, im, V.cabeca, cx, hy); }
  g.restore(); }
// os pés seguem o corpo sem pular: giram na velocidade da virada, um desenho atrás dele. graus: o do desenho que está na tela. Devolve [graus de -90 a 90, espelho]
function pesDe(z, graus, T, vel) { const dt = cl(T - (z.tp ?? T), 0, .1); z.tp = T; if (z.pes == null) z.pes = graus; const d = ((graus - z.pes + 540) % 360 + 360) % 360 - 180, passo = vel*dt; z.pes += Math.abs(d) <= passo ? d : Math.sign(d)*passo; z.pes = ((z.pes + 540) % 360 + 360) % 360 - 180; const p = z.pes; return Math.abs(p) <= 90 ? [p, 1] : [p > 0 ? 180 - p : -180 - p, -1]; }
function pose(g, im, nm) { const q = D.poses[nm]; g.drawImage(im, q.q[0], q.q[1], q.q[2], q.q[3], q.q[4] - q.centro[0] + q.em[0], q.q[5] - q.centro[1] + q.em[1], q.q[2], q.q[3]); }

// altura do meio do corpo em cada desenho, em px da folha. As vistas não têm todas a mesma: na troca, a diferença entra aos poucos (assenta), para o corpo não pular
const meioAlt = nm => { const V = D.vistas[nm], q = DM[nm]; if (!V) return q[5] - q[3]/2; const c = V.cabeca, y1 = Math.max(V.corpo[5] + V.corpo[3], c ? c[5] + c[3] : 0); return V.pe[1] - (V.corpo[5] + y1)/2; };
function assenta(z, nm, T) { const h = meioAlt(nm), dt = cl(T - (z.th ?? T), 0, .1); z.th = T; z.alt = z.alt == null ? h : z.alt + (h - z.alt)*(1 - Math.exp(-7*dt)); return h - z.alt; }
const sombra = (g, k, alt, f) => { g.save(); g.translate(0, -5*k); Sombra.chao(g, 20*k, alt, f*.85, .42); g.restore(); };   // pequena, embaixo da barriga, entre as patas

// ---- para onde olha ----
// aranha: a volta é por desenhos (Inimigos.giro); só para nas 8 vistas em que ela anda
const gira = (a, b) => Math.atan2(S(a - b), C(a - b));
function olha(z, ang, T, tr) { const [graus, nm, mir, anda] = Inimigos.giro(z, VOLTA, ang, T, tr); z.i = POUSA.indexOf(z.gira ? z.alvo : z.g); if (z.T == null) { z.r = 0; z.T = T; }
  const r = cl(gira(ang, graus*PI/180), -.4, .4)*.3; z.r += (r - z.r)*Math.min(1, Math.max(0, T - z.T)*12); z.T = T; z.virando = z.gira; return [nm, mir, anda, pesDe(z, graus, T, 260)]; }
// filhote: anda em 6 vistas; a de lado e as de 20 graus são só do giro. Na estrada deitada prefere mostrar o rosto (peso nas de costas)
function olhaF(z, ang, T, tr) { const [graus, nm, mir, anda] = Inimigos.giro(z, VOLTAF, ang, T, tr); return [nm, mir, graus*PI/180, anda, pesDe(z, graus, T, 1e5)]; }
const estado = tr => { let z = VISTAS.get(tr); if (!z) VISTAS.set(tr, z = { f:((tr.speed*7919) % 1 + 1) % 1 }); return z; };   // f: cada uma começa o passo num ponto

function draw(g, WT, o) { g.save(); g.setTransform(WT); g.imageSmoothingQuality = 'high'; g.globalAlpha = o.alpha ?? 1; if (o.kind === 'filhote') filhote(g, o); else aranha(g, o); g.restore(); }
// batendo, encara a madeira: de costas para quem vê, ou de frente se a estrada chega descendo
const CHEGA = .75;   // s antes de parar
const noPortao = tr => { const a = tr.ang || 0, l = C(a) < -.2 ? 3*PI/4 : PI/4; return S(a) > .5 ? l : -l; };
function aranha(g, o) { const tr = o.ref, v = (o.tier || 1) - 1, k = TAM[v], e = E.aranha*k, im = folha(v), T = o.tempo || 0;
  if (!tr) { g.translate(o.x, o.y); g.scale(e, e); corpo(g, im, 'qfront', 0, 0, 0, 0, 0, 0, false); return; }
  const z = estado(tr); if (tr.state === 'die') return morre(g, o, z, im, k, e);
  const bate = o.atk != null, t = bate ? o.atk*BOTE.dura : 0, vai = bate || tr.state === 'walk' && tr.stop - tr.d < tr.speed*CHEGA, ang = vai ? noPortao(tr) : tr.ang || 0, [nm, mir, , pes] = olha(z, ang, T, tr); tr.visto = z.visto;   // chegando, vira nos últimos passos: o golpe só começa com ela já virada
  if (!bate) z.segura = false; else if (z.virando) z.segura = true; else if (o.atk < (z.atk ?? 0)) z.segura = false; z.atk = o.atk;   // virou com o golpe já correndo: espera o próximo
  if (bate && nm[0] === 'q' && !z.segura) return bote(g, o, z, im, k, e, t, mir, nm);
  const anda = bate || o.lt === 0 ? 0 : 1; const passou = cl(T - (z.ta ?? T), 0, .1)*8; z.ta = T; z.anda = (z.anda ?? anda) + cl(anda - (z.anda ?? anda), -passou, passou);
  if (o.dor) z.dor = T + .2; const dor = z.dor > T, aperta = dor ? .08*S(PI*cl((z.dor - T)/.2)) : 0;   // dano: aperta o corpo e faz cara de dor (3/4 de frente)
  const a = (tr.ang || 0) - z.r, w = tr.d*APOIO/(2*PASSO.aranha*e) + z.f; 
  g.translate(o.x, o.y); sombra(g, k, o.salto || 0, 1); g.rotate(z.r); g.scale(e*mir*(1 + aperta*.6), e*(1 - aperta)); g.translate(0, assenta(z, nm, T)); corpo(g, im, nm, w, C(a), S(a), PASSO.aranha, z.anda, T*3 + z.f*6, dor, folhaM(v), mir, pes); }
// golpe no portão: arma (patas da frente no ar, recua), salta, acerta e volta
function bote(g, o, z, im, k, e, t, mir, vista) { const B = BOTE, costas = vista === 'qback', [R0, R1, R2] = costas ? [0, -.05, .03] : [-.16, -.24, -.3], sobe = costas ? -.45 : 0, X1 = costas ? 14 : 22; let x = 0, y = 0, sx = 1, sy = 1, r = R0, nm = null, s = 0;   // R: inclinação parada, armando e acertando; sobe: de costas, investe também para cima
  if (t < B.arma) { s = sm(t/B.arma); sy = 1 - .1*s; sx = 1 + .06*s; }
  else if (t < B.salta) { s = sm((t - B.arma)/.14); nm = 'preparar'; x = -9*s; r = R0 + (R1 - R0)*s; sy = .9 + .14*s; sx = 1.06 - .07*s; }
  else if (t < B.volta) { s = cl((t - B.salta)/(B.bate - B.salta)); nm = 'bote'; x = -9 + (X1 + 9)*s; y = -9*S(PI*s) - 6*s; r = R1 + (R2 - R1)*s; const q = cl((t - B.bate)/.1); sx = t < B.bate ? 1.08 : 1.08 - .14*S(PI*q) - .08*q; sy = t < B.bate ? .96 : .96 + .1*S(PI*q) + .04*q; }
  else { s = sm((t - B.volta)/(B.dura - B.volta)); x = X1*(1 - s); r = R0 + (R2 - R0)*(1 - s); y = -5*S(PI*s) - 6*(1 - s); const q = S(PI*cl((t - B.volta)/.2)); sy = 1 - .08*q; sx = 1 + .05*q; }
  o.ref.corpo = [x*k*mir, x*k*sobe + y*k];
  g.save(); g.translate(o.x + x*k*mir, o.y + x*k*sobe); sombra(g, k, -y*k, 1); g.translate(0, y*k); g.rotate(r*mir); g.scale(e*mir*sx, e*sy); z.r = 0; z.anda = 0;
  if (nm) pose(g, im, costas ? nm + 'C' : nm); else corpo(g, im, vista, z.f, 0, 0, 0, 0, o.tempo*3, o.dor, null, mir); g.restore(); }
// morte: os passos da VOLTA de onde ela está até o 3/4 de frente, e a hora de sair de cada um
const caminho = z => { const L = [], N = VOLTA.length, a = POUSA[fim(z.i ?? 1)]; let g = z.g ?? a; for (const s = VOLTA[g][0] >= 0 ? Math.sign(a - g) : VOLTA[a][2] < 0 ? -1 : 1; g !== a; g = (g + s + N) % N) L.push(g); return L; };
const trocas = L => L.map((_, j) => .06 + j*.036);
const fim = i => i > 2 && i < 6 ? 3 : 1;
const pousa = (t, esp) => esp ? 12*(1 - sm((t - esp)/.08)) : 0;   // logo depois do giro o corpo ainda está baixo (e os filhotes com ele)
// morte: sente o golpe, tomba já sem os filhotes (que descem sozinhos), vira de patas para cima e some na poeira
function morre(g, o, z, im, k, e) { const M = MORTE, t = o.ref.t, i = z.i ?? 1, V = z.fim || (z.fim = caminho(z)), tv = trocas(V); if (t >= M.dura) return;
  const p = tv.filter(a => t >= a).length, vira = p < V.length, [, nm0, mir] = vira ? VOLTA[V[p]] : VOLTA[POUSA[fim(i)]];   // de costas ou de lado, gira pelos desenhos do caminho até a de frente
  g.translate(o.x, o.y); let y = 0, r = 0, sx = 1, sy = 1, nm = 'morta', q;
  if (t < M.dor) { q = t/M.dor; nm = vira ? null : 'dano'; sy = 1 - .1*q; r = -.05*q; }
  else if (t < M.cai) { q = (t - M.dor)/(M.cai - M.dor); nm = vira ? null : 'tomba'; sy = .9 + .14*S(PI*cl(q*1.5)) + .1*cl(q*3); sy = Math.min(sy, 1.06); r = -.05 - .5*q*q; y = -14*S(PI*.5*q); sy *= 1 - .3*sm((q - .7)/.3); }
  else if (t < M.chao) { q = (t - M.cai)/(M.chao - M.cai); r = -.4*(1 - q); y = -14*(1 - q*q); sy = .7 + .3*sm(q*1.4); }
  else { q = cl((t - M.chao)/.2); sy = 1 - .16*S(PI*q); sx = 1 + .09*S(PI*q); y = -4*S(PI*cl((t - M.chao - .2)/.14)); r = .025*S((t - M.chao)*16)*(1 - cl((t - M.chao)/.6)); }
  if (!vira) y += pousa(t, espera(o.ref));   // sai do giro com os pés no chão e só então sobe
  const kn = (t - M.some + .08)/(M.dura - M.some + .08);   // a nuvem (poeira.js): o corpo sai inteiro, de uma vez, com ela já fechada na frente
  if (!(kn > .22)) { sombra(g, k*1.1, Math.max(0, -y*k), 1); g.save(); g.translate(0, y*k); g.rotate(r*mir); g.scale(e*mir*sx, e*sy);
    if (nm) pose(g, im, nm); else corpo(g, im, nm0, o.ref.d*APOIO/(2*PASSO.aranha*e) + z.f, 0, 0, 0, 0, 0, false, folhaM((o.tier || 1) - 1), mir); g.restore(); }
  if (t > M.chao && t < M.chao + .4) for (const l of [-1, 1]) { const v = (t - M.chao)/.4; Poeira.tufo(g, l*24*k, 5*k, v, { larg:26*k, lado:l }); }   // a pancada levanta poeira
  Poeira.nuvem(g, 0, 2*k, kn, { larg:96*k, alto:42*k, n:6, forca:1, cobre:true }); }

// salto do filhote no tempo n.k: [x, y, chão embaixo dele, tamanho]. junta: 1 na beira da estrada, 0 na fila
function salto(n) { const u = cl(n.k/DESCE), s = sm(u); return [n.x + (n.ax - n.x)*(1 - (1 - u)*(1 - u)), n.y + (n.ay - n.y)*s - n.alto*S(PI*u), n.cy + (n.ay - n.cy)*s, .55 + .45*s]; }
const junta = n => 1 - sm((n.k - DESCE)/JUNTA);

function filhote(g, o) { const tr = o.ref, v = (o.tier || 1) - 1, tam = o.tam || 1, e = E.filhote*tam, im = folha(v || TOM_F), T = o.tempo || 0; if (!tr) { g.translate(o.x, o.y); g.scale(e, e); corpo(g, im, 'fqfront', 0, 0, 0, 0, 0, 0, false); return; }
  if (tr.nasce && tr.nasce.mae.t < tr.nasce.esp) return;   // ainda pintado nas costas da mãe
  const ang = o.atk != null ? noPortao(tr) : tr.ang || 0;
  const z = estado(tr), [nm, mir, olhar, , pes] = olhaF(z, ang, T, tr), n = tr.nasce; tr.visto = z.visto; let x = o.x, y = o.y, alt = o.salto || 0, k = 1, w = tr.d*APOIO/(2*PASSO.filhote*CALMO*e) + z.f, r = 0, sy = 1, A = 1, caido = false;
  if (n && n.ar) { const u = cl(n.k/DESCE), [, , chao, tam] = salto(n); y += pousa(n.mae.t, n.esp)*TAM[(n.mae.tier || 1) - 1]; k = tam; alt = chao - y; w = n.k*5 + z.f; r = .22*S(PI*2*u)*mir; }   // no ar, descendo das costas da mãe ((x, y) já é o do salto)
  if (tr.state === 'die') { const M = MORTE_F, t = tr.t; if (t >= M.dura) return; const u = cl(t/M.cai); caido = u > .5; alt *= 1 - sm(u); if (n && n.ar) y = salto(n)[2] - alt; const h = 15*S(PI*u); alt += h; y -= h; A = (t - M.some + .06)/(M.dura - M.some + .06) > .22 ? 0 : 1;   // pula com o golpe e, no alto, vira de barriga para cima
    r = (caido ? -.45*(1 - sm(u*2 - 1)) : -.5*sm(u*2))*mir; sy = 1 - .3*S(PI*cl((u - .3)/.4)) - .14*S(PI*cl((t - M.cai)/.16)); }
  else { const q = cl(gira(ang, olhar), -.8, .8)*.32; z.r = z.r == null ? q : z.r + (q - z.r)*Math.min(1, Math.max(0, T - z.T)*12); z.T = T; r += z.r; }   // inclina o corpo para onde a estrada vai
  let bx = 0; if (o.atk != null) { const q = o.atk; bx = (q < .16 ? -4*sm(q/.16) : q < .31 ? -4 + 16*sm((q - .16)/.15) : 12*(1 - sm((q - .36)/.5)))*(C(tr.ang || 0) < -.2 ? -1 : 1); alt += 6*S(PI*cl((q - .14)/.26)); y -= 6*S(PI*cl((q - .14)/.26)); }
  tr.corpo = [x - o.x + bx, y - o.y];   // onde o corpo está em relação ao ponto do mapa: quem desenha efeito em cima dele lê aqui
  if (tr.state !== 'die') z.anda = o.atk != null || o.lt === 0 ? 0 : 1;   // morre com as patas no passo em que estava: voltando à pose parada, num quadro só elas pulavam e se juntavam
  if (A > 0) { g.save(); g.globalAlpha *= A; g.translate(x + bx, y + alt); Sombra.chao(g, 10*k*tam, alt, n && n.ar ? cl(n.k/DESCE)*A : A, .42); g.translate(0, -alt); g.rotate(r); g.scale(e*k*mir, e*k*sy);
    if (tr.state !== 'die') z.passo = ang - r; const a = z.passo ?? ang - r; if (tr.state !== 'die') g.translate(0, assenta(z, nm, T)); if (caido) pose(g, im, 'fmorta'); else corpo(g, im, nm, w, C(a), S(a), PASSO.filhote, z.anda || 0, T*4 + z.f*6, false, folhaM(v || TOM_F), mir, pes); g.restore(); }
  if (tr.state === 'die' && tr.t > MORTE_F.some - .06) { g.translate(x, y + alt); Poeira.nuvem(g, 0, 1*tam, (tr.t - MORTE_F.some + .06)/(MORTE_F.dura - MORTE_F.some + .06), { larg:44*tam, alto:18*tam, n:5, forca:1, cobre:true }); } }
// a mãe tomba: de onde os filhotes saltam (alto, um lado, outro lado), no mapa. As vistas de andar já trazem os filhotes pintados nas costas; só depois da última troca de vista (espera, em segundos) os que saltam aparecem
const espera = tr => { const z = estado(tr); return trocas(z.fim || caminho(z)).pop() || 0; };
function costas(tr, x, y) { const [nm, mir] = RODA[fim(estado(tr).i ?? 1)], V = D.vistas[nm], e = E.aranha*TAM[(tr.tier || 1) - 1]; return V.filhos.slice(0, 3).map(([a, b]) => [x + (a - V.pe[0])*e*mir, y + (b - V.pe[1])*e + 6]); }
return { load, draw, costas, espera, TAM, ALTO, LARG, BOTE, DESCE, salto, junta, dura:kind => kind === 'filhote' ? MORTE_F.dura : MORTE.dura };
})();
