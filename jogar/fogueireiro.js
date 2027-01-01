// Fogueireiro em peças: cabeça, chapéu, tronco, braços, pernas, tocha e chama montados em código (pedido do Hugo, 29/12: o antigo trocava 4 desenhos de uma vez e parecia duro).
// ?fogueireiro=velho volta ao antigo, só no servidor de casa: a folha antiga mora em frentes/fogueireiro/ (servidor aberto na raiz do projeto) e não vai para o site.
// Só desenho. Dano, tempo e alcance não mudam; o fogo continua saindo aos 0,32 s, agora da ponta da tocha.
//
// O corpo é um esqueleto em três dimensões visto de cima: f = para a frente dele, r = para a direita dele, u = para cima, em unidades R (330 = altura dele).
// Por isso a tocha fica sempre na mão direita em qualquer lado, e a virada passa pelos desenhos do meio (frente, três quartos, perfil, três quartos de costas, costas).
const Fogueireiro = (() => {
  const VELHO = /[?&]fogueireiro=velho/.test(location.search) && /^(localhost|127\.|$)/.test(location.hostname), ON = !VELHO;
  const usa = t => ON && t.type === 'fogo';
  const D = FOGUEIREIRO_DADOS.p, E = FOGUEIREIRO_DADOS.e, KW = 53.7/330, CHAO = .35;   // KW: R para unidades do mapa (mesma altura de antes); CHAO: quanto o piso aparece deitado
  const RAD = Math.PI/180, cl = v => Math.max(0, Math.min(1, v)), suave = v => { v = cl(v); return v*v*(3 - 2*v); };
  const ASSETS = ON ? { tn_folha_fogueireiro:'assets/torres/folha_fogueireiro.png?v=2' } : { tn_folha_fogo:'../frentes/fogueireiro/originais/folha_fogo_antes.webp' };
  if (VELHO) document.write('<script src="../frentes/fogueireiro/velho/pecas.js"><\/script>');   // recortes da folha antiga
  const imagem = () => IM.tn_folha_fogueireiro;

  // ---------- peças ----------
  // reduz uma vez por tamanho de tela (em degraus de 1,25) e guarda: reduzir na hora serrilha o traço
  const NIVEL = new Map(), DEGRAU = Math.log(1.25);
  function pronta(n, esc) { const q = Math.min(0, Math.ceil(Math.log(esc)/DEGRAU - .05)); let g = NIVEL.get(q);
    if (!g) { if (NIVEL.size > 3) NIVEL.delete(NIVEL.keys().next().value); NIVEL.set(q, g = {}); }
    if (g[n]) return g[n]; const [x, y, w, h] = D[n], f = Math.exp(q*DEGRAU); let c = null;
    for (let lw = w, lh = h; ;) { lw = Math.max(w*f, lw/2); lh = Math.max(h*f, lh/2); const o = document.createElement('canvas'); o.width = Math.ceil(lw) + 2; o.height = Math.ceil(lh) + 2; const k = o.getContext('2d'); k.imageSmoothingQuality = 'high';
      if (c) k.drawImage(c.o, 1, 1, c.lw, c.lh, 1, 1, lw, lh); else k.drawImage(imagem(), x, y, w, h, 1, 1, lw, lh);
      c = { o, lw, lh }; if (lw <= w*f + .01) break; }
    return g[n] = { o:c.o, f }; }
  let ESC = 1;   // pixels da tela por pixel da folha, medido uma vez por boneco
  const poe = (g, n, dx, dy) => { const p = pronta(n, ESC), i = 1/p.f; g.drawImage(p.o, dx - i, dy - i, p.o.width*i, p.o.height*i); };
  // peça presa por uma junta em (x, y), girada r e com largura e altura multiplicadas
  function solta(g, n, x, y, r, sx = 1, sy = 1) { const d = D[n]; g.save(); g.translate(x, y); g.rotate(r); g.scale(sx/E, sy/E); poe(g, n, -d[4], -d[5]); g.restore(); }
  // osso: a junta 1 em (x, y) e a junta 2 na direção (dx, dy). Encurta quando aponta para a tela. Devolve onde a junta 2 foi parar
  function osso(g, n, x, y, dx, dy, vira, min = .62) { const d = D[n], ax = d[6] - d[4], ay = d[7] - d[5], L = Math.hypot(ax, ay)/E, c = Math.hypot(dx, dy) || 1, s = Math.max(min, Math.min(1.25, c/L)), a = Math.atan2(dy, dx);
    if (g) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s/E, vira/E); g.rotate(-Math.atan2(ay, ax)); poe(g, n, -d[4], -d[5]); g.restore(); }
    return [x + dx/c*L*s, y + dy/c*L*s]; }

  // ---------- as 8 direções ----------
  const VISTA = [['e', 1], ['se', 1], ['s', 1], ['se', -1], ['e', -1], ['ne', -1], ['n', 1], ['ne', 1]];   // ângulo no sentido do relógio a partir da direita, de 45 em 45
  const oito = a => ((Math.round(a/45) % 8) + 8) % 8, PERNA = { e:'e', se:'se', s:'se', ne:'ne', n:'ne' };
  const LARG = VISTA.map(([v]) => D['tronco_' + v][2]);
  // a largura do tronco muda aos poucos de uma vista para a outra: a troca de desenho não dá pulo na silhueta
  const larga = a => { const q = ((a/45) % 8 + 8) % 8, i = Math.floor(q), k = q - i; return LARG[i]*(1 - k) + LARG[(i + 1) % 8]*k; };
  const proj = (f, r, u, a) => { const c = Math.cos(a*RAD), s = Math.sin(a*RAD), y = f*s + r*c; return [f*c - r*s, y*CHAO - u, y]; };

  // ---------- pose: uma lista de números; as animações são curvas que passam por poses-chave ----------
  // giro do tronco (+ = ombro direito para trás), inclinação para a frente, peso para a frente, agachar, cabeça (graus), braço direito (braço, antebraço, tocha), braço esquerdo (braço, antebraço), chama, pulo
  const NOMES = ['giro', 'incl', 'peso', 'baixa', 'nuca', 'bf', 'br', 'bu', 'af', 'ar', 'au', 'tf', 'tr', 'tu', 'ef', 'er', 'eu', 'df', 'dr', 'du', 'chama'], N = NOMES.length, I = Object.fromEntries(NOMES.map((n, i) => [n, i]));
  const PARADO = { giro:0, incl:0, peso:0, baixa:0, nuca:0, b:[-.3, .8, -.8], a:[.2, .8, -.42], t:[-.1, .28, 1], e:[.02, -.34, -1], d:[.3, -.12, -1], chama:1 };
  // curva suave por pontos [tempo, valor]: chega e sai de cada ponta sem tranco e não passa do ponto sozinha
  function curva(P) { const n = P.length, m = new Array(n).fill(0), s = i => (P[i + 1][1] - P[i][1])/(P[i + 1][0] - P[i][0]);
    for (let i = 1; i < n - 1; i++) { const a = s(i - 1), b = s(i); if (a*b > 0) { const h0 = P[i][0] - P[i - 1][0], h1 = P[i + 1][0] - P[i][0], w1 = 2*h1 + h0, w2 = h1 + 2*h0; m[i] = (w1 + w2)/(w1/a + w2/b); } }
    return t => { if (t <= P[0][0]) return P[0][1]; let i = 0; while (i < n - 1 && t > P[i + 1][0]) i++; if (i === n - 1) return P[n - 1][1];
      const h = P[i + 1][0] - P[i][0], q = (t - P[i][0])/h, q2 = q*q, q3 = q2*q; return (2*q3 - 3*q2 + 1)*P[i][1] + (q3 - 2*q2 + q)*h*m[i] + (3*q2 - 2*q3)*P[i + 1][1] + (q3 - q2)*h*m[i + 1]; }; }
  // {canal: [[tempo, valor]...]}; os canais de três números (b, a, t, e, d) viram três curvas
  function anima(C) { const F = NOMES.map(n => { const c = n in PARADO ? [n] : [n[0], 'fru'.indexOf(n[1])], K = C[c[0]]; const v = PARADO[c[0]]; if (!K) { const fixo = c.length > 1 ? v[c[1]] : v; return () => fixo; }
      return curva(K.map(([t, x]) => { const y = x === 0 && c.length > 1 || x === 'p' ? v : x; return [t, c.length > 1 ? y[c[1]] : y]; })); });
    return (t, o) => { for (let i = 0; i < N; i++) o[i] = F[i](t); return o; }; }

  const SOLTA = .32, FIM = 1.02;   // o tiro sai em SOLTA (regra do index.html)
  // puxa (0 a .2), segura um instante, arremessa (.25 a .36), passa do ponto (até .48) e volta. Quadril primeiro, depois tronco, braço, antebraço e tocha
  const GOLPE = {
    peso:[[0, 'p'], [.17, -11], [.23, -11], [.34, 11], [.46, 13], [.62, 9], [.9, 'p']],
    baixa:[[0, 'p'], [.12, 6], [.22, 4], [.32, 2], [.44, 7], [.7, 3], [.95, 'p']],
    giro:[[0, 'p'], [.19, 44], [.24, 45], [.36, -30], [.47, -40], [.62, -28], [.86, 3], [FIM, 'p']],
    incl:[[0, 'p'], [.19, -10], [.24, -10], [.35, 13], [.47, 17], [.64, 10], [.9, -1], [FIM, 'p']],
    nuca:[[0, 'p'], [.2, -5], [.25, -5], [.37, 5], [.5, 7], [.72, 2], [.95, 'p']],
    b:[[0, 'p'], [.1, [-.45, .75, -.55]], [.2, [-.72, .72, .22]], [.25, [-.7, .75, .35]], [.3, [.1, .75, .75]], [.35, [.8, .4, .45]], [.46, [.92, .02, -.3]], [.6, [.7, .15, -.6]], [.7, [.1, .8, -.7]], [.86, [-.34, .82, -.8]], [FIM, 'p']],
    a:[[0, 'p'], [.1, [.12, .7, .35]], [.2, [-.2, .45, 1]], [.26, [-.4, .3, .9]], [.31, [.05, .2, 1]], [.36, [.85, .1, .4]], [.48, [.85, -.3, -.45]], [.62, [.8, .15, -.4]], [.71, [.2, .9, -.3]], [.89, [.14, .82, -.48]], [FIM, 'p']],
    t:[[0, 'p'], [.1, [-.3, .24, 1]], [.21, [-.75, .15, .72]], [.27, [-.85, .1, .5]], [.305, [-.2, .08, 1]], [.34, [.7, 0, .75]], [.4, [1, -.1, .15]], [.5, [.95, -.2, -.08]], [.58, [.85, .1, .25]], [.68, [.4, .5, .85]], [.78, [.02, .42, 1]], [.88, [-.17, .28, 1]], [FIM, 'p']],
    e:[[0, 'p'], [.17, [.72, -.5, -.12]], [.24, [.8, -.45, 0]], [.36, [-.15, -.7, -.65]], [.48, [-.5, -.6, -.6]], [.7, [-.2, -.45, -.9]], [.95, 'p']],
    d:[[0, 'p'], [.19, [.9, -.15, .3]], [.26, [.9, -.1, .35]], [.38, [.45, -.55, -.5]], [.5, [.1, -.45, -.8]], [.74, [.3, -.25, -.9]], [FIM, 'p']],
    chama:[[0, 'p'], [.24, 1.6], [.315, 1.75], [.36, .5], [.5, .55], [.85, 1.06], [FIM, 'p']] };
  // a volta do golpe muda com o lado, para a tocha não sumir atrás do corpo nem passar na frente do peito: de frente para a direita ela volta por baixo
  const volta_ = (K, v) => [...K.filter(([t]) => t <= .5), ...v, [FIM, 'p']], comVolta = v => anima({ ...GOLPE, ...Object.fromEntries(Object.entries(v).map(([n, k]) => [n, volta_(GOLPE[n], k)])) });
  const NORMAL = anima(GOLPE), LADOS = {
    45:comVolta({ b:[[.6, [.55, .5, -.75]], [.7, [.1, .8, -.7]], [.86, [-.34, .82, -.8]]], a:[[.6, [.6, .4, -.55]], [.7, [.2, .9, -.35]], [.89, [.14, .82, -.48]]], t:[[.57, [.8, .25, -.2]], [.635, [.45, .85, -.2]], [.7, [-.1, .9, .35]], [.89, [-.16, .3, 1]]] }) };
  // de frente para a esquerda ele arma o golpe para o lado de fora, senão a mão e a tocha somem atrás do chapéu
  LADOS[135] = anima({ ...GOLPE, giro:GOLPE.giro.map(([t, v]) => [t, v > 40 ? 14 : v]),
    b:[[0, 'p'], [.1, [-.4, .8, -.5]], [.2, [-.3, .9, .3]], [.25, [-.25, .92, .4]], [.3, [.1, .8, .65]], ...GOLPE.b.filter(([t]) => t > .32)],
    a:[[0, 'p'], [.1, [.1, .75, .3]], [.2, [-.05, .75, .85]], [.26, [-.1, .7, .85]], [.31, [.15, .45, .95]], ...GOLPE.a.filter(([t]) => t > .32)],
    t:[[0, 'p'], [.1, [-.2, .3, 1]], [.21, [-.42, .42, .9]], [.27, [-.45, .42, .85]], [.305, [-.05, .3, 1]], ...GOLPE.t.filter(([t]) => t > .32)] });
  // de costas o braço passa por fora do chapéu: a mão e a tocha ficam à vista o golpe inteiro
  LADOS[252] = LADOS[288] = anima({ ...GOLPE, giro:GOLPE.giro.map(([t, v]) => [t, v === 'p' ? v : v*.35]),
    e:[[0, 'p'], [.17, [.15, -.85, -.5]], [.26, [.1, -.9, -.4]], [.38, [-.15, -.85, -.55]], [.5, [-.4, -.7, -.6]], [.72, [-.2, -.45, -.9]], [.95, 'p']], d:[[0, 'p'], [.19, [.3, -.75, -.1]], [.27, [.3, -.8, 0]], [.39, [.2, -.75, -.4]], [.52, [.1, -.5, -.8]], [.74, [.3, -.25, -.9]], [FIM, 'p']],   // o esquerdo abre para o lado: dobrado na frente, a mão aparecia solta junto da orelha
    b:[[0, 'p'], [.12, [-.3, .85, -.4]], [.22, [-.3, .95, .1]], [.27, [-.2, .95, .2]], [.35, [.25, .9, .35]], [.46, [.45, .88, -.1]], [.62, [.2, .9, -.5]], [.84, [-.25, .82, -.75]], [FIM, 'p']],
    a:[[0, 'p'], [.12, [.1, .7, .4]], [.22, [-.15, .55, .95]], [.28, [-.1, .5, 1]], [.36, [.5, .5, .75]], [.47, [.7, .65, .1]], [.63, [.45, .8, 0]], [.86, [.2, .82, -.35]], [FIM, 'p']],
    t:[[0, 'p'], [.12, [-.2, .4, 1]], [.22, [-.6, .55, .8]], [.28, [-.6, .5, .8]], [.315, [.05, .3, 1]], [.36, [.8, .12, .75]], [.48, [1, .25, .3]], [.62, [.6, .4, .75]], [.8, [.02, .36, 1]], [FIM, 'p']] });
  const ATAQUE = (u, o, para) => (LADOS[para] || NORMAL)(u, o);
  // torre nova: agacha, pula com a tocha no alto e a mão aberta, pousa. Tempo = segundos desde que ficou pronta
  const FESTA = anima({
    baixa:[[0, 'p'], [.12, 17], [.2, -5], [.58, -3], [.71, 15], [.86, 'p']], incl:[[0, 'p'], [.12, 9], [.25, -6], [.6, -3], [.72, 7], [.9, 'p']],
    b:[[0, 'p'], [.12, [-.35, .8, -.8]], [.26, [.1, .5, .85]], [.62, [.1, .5, .85]], [.9, 'p']], a:[[0, 'p'], [.13, [.1, .85, -.35]], [.2, [0, .9, .5]], [.29, [.05, .22, 1]], [.64, [.05, .22, 1]], [.9, 'p']],
    t:[[0, 'p'], [.13, [.05, .35, 1]], [.31, [-.12, .25, 1]], [.5, [.12, .3, 1]], [.68, [-.05, .1, 1]], [.9, 'p']],
    e:[[0, 'p'], [.12, [-.3, -.5, -.9]], [.26, [.1, -.7, .75]], [.62, [.1, -.7, .75]], [.9, 'p']], d:[[0, 'p'], [.13, [.3, -.3, -.8]], [.29, [.05, -.4, 1]], [.45, [.05, -.2, 1]], [.62, [.05, -.45, 1]], [.9, 'p']],
    chama:[[0, 'p'], [.3, 1.5], [.6, 1.35], [.9, 'p']] });
  const QUEDA = anima({ incl:[[0, -10], [1, -10]], b:[[0, [.1, .8, .5]], [1, [.1, .8, .5]]], a:[[0, [.2, .7, .7]], [1, [.2, .7, .7]]], t:[[0, [.5, .3, .8]], [1, [.5, .3, .8]]], e:[[0, [.1, -.8, .5]], [1, [.1, -.8, .5]]], d:[[0, [.1, -.5, .9]], [1, [.1, -.5, .9]]], chama:[[0, .5], [1, .5]] });

  // ---------- estado de cada torre (só do desenho) ----------
  const VIRA = .24;   // segundos para virar um quarto de volta
  const SX = t => SPOTS[t.spot][0], SY = t => SPOTS[t.spot][1];
  // de costas ele fica quase de frente para o fundo: assim a mão da tocha aparece sempre ao lado do chapéu
  const frente = (esq, costas) => costas ? (esq ? 252 : 288) : esq ? 135 : 45;
  const novoEstado = t => ({ de:frente(t.face < 0, 0), para:frente(t.face < 0, 0), tv:-9, dur:VIRA, atk:null, t0:-9, P:new Float32Array(N), Q:new Float32Array(N), modo:'', tm:-9 });
  function estado(t) { const e = t.fg ??= novoEstado(t);
    if (S.time < e.visto) Object.assign(e, novoEstado(t)); e.visto = S.time;   // partida nova recomeça o relógio
    // o lado é escolhido uma vez, no começo de cada ataque: ele não vira no meio do arremesso
    if (t.atk && t.atk !== e.atk) { e.atk = t.atk; e.t0 = S.time - t.atk.t; const [x, y] = at(t.atk.target.d); vira(e, frente(x < SX(t), y < SY(t) - 60)); }
    else if (e.para > 180 && S.time - e.t0 > 1.9) vira(e, e.para === 252 ? 135 : 45);   // sem alvo lá em cima, volta a olhar para a frente
    return e; }
  const angulo = (e, k) => e.de + volta(e)*k, volta = e => ((e.para - e.de + 540) % 360) - 180 || 0;
  function vira(e, para) { if (para === e.para) return; const a = angulo(e, suave((S.time - e.tv)/e.dur)); e.de = ((a % 360) + 360) % 360; e.para = para; e.tv = S.time; e.dur = VIRA*(Math.abs(volta(e)) > 125 ? 1.35 : 1); }
  // que animação vale agora e em que ponto dela
  function agora(t, e) { const d = t.festa && t.lvlT ? .9 - t.lvlT : -1; if (d >= 0) return ['festa', d]; if (t.stun > 0) return ['tonto', 0];
    const u = t.atk ? t.atk.t : S.time - e.t0; return u >= 0 && u < FIM ? ['ataque', u] : ['parado', 0]; }
  function parado(o, T) { for (let i = 0; i < N; i++) o[i] = 0; ATAQUE(0, o); const r = Math.sin(T*2.1), v = Math.sin(T*.83);   // respira e passa o peso de uma perna para a outra
    o[I.baixa] = .9 - 1.1*r; o[I.peso] = 1.6*v; o[I.giro] = 3*v; o[I.incl] = .8*r; o[I.nuca] = 1.3*Math.sin(T*2.1 - .7);
    o[I.br] += .035*r; o[I.bf] += .03*v; o[I.au] += .035*Math.sin(T*2.1 - .4); o[I.tf] += .035*Math.sin(T*2.1 - .9); o[I.tr] += .03*Math.sin(T*.83 - .6); o[I.er] -= .035*r; o[I.df] += .05*Math.sin(T*2.1 - .6); return o; }
  const TMP = new Float32Array(N), TMP2 = new Float32Array(N);
  // a pose que vale no tempo `T` do relógio parado e no ponto `u` da animação; ao trocar de animação, sai da pose em que estava
  function pose(t, e, modo, u, T, o = e.P) {
    if (modo === 'ataque') ATAQUE(u, o, e.para); else if (modo === 'festa') FESTA(u, o); else { parado(o, T); if (modo === 'tonto') { o[I.incl] += 5*Math.sin(T*5); o[I.nuca] += 7*Math.sin(T*5 - .8); o[I.baixa] += 5; } }
    if (modo === 'ataque' && u > .8 || modo === 'festa' && u > .8) { const k = suave((u - .8)/(modo === 'festa' ? .1 : FIM - .8)); parado(TMP2, T); for (let i = 0; i < N; i++) o[i] += (TMP2[i] - o[i])*k; }   // entrega para o respiro sem degrau
    const k = suave((S.time - e.tm)/.13); if (k < 1) for (let i = 0; i < N; i++) o[i] = e.Q[i] + (o[i] - e.Q[i])*k;
    return o; }
  function atualiza(t) { const e = estado(t), [modo, u] = agora(t, e), chv = modo === 'ataque' ? e.t0 : 0;
    if (modo !== e.modo || chv !== e.chv) { if (e.modo) { e.Q.set(e.P); e.tm = S.time; } if (e.modo === 'ataque' && modo === 'parado' || !e.modo) e.tm = -9; e.modo = modo; e.chv = chv; }
    pose(t, e, modo, u, S.time + t.spot*1.37); const q = (S.time - e.tv)/e.dur; if (q < 1.3) { const k = 1 - .85*(q < .8 ? 1 : suave((1.3 - q)/.5)); e.P[I.peso] *= k; } return e; }   // virando, o quadril fica em cima dos pés

  // ---------- esqueleto: da pose para os pontos na tela, em R, com os pés em (0, 0) ----------
  const CINTO = 88, OMBRO = 61, LADO = 46, QUEIXO = 76, QUADRIL = 18, BRACO = 39.7, ANTE = 52, TOCHA = 232, PEGA = .37;
  const PE = [[-7, 29], [11, -29]];   // onde pisa cada pé (frente, direita): direito atrás, esquerdo na frente
  const v3 = (o, i, L, a) => { const f = o[i], r = o[i + 1], u = o[i + 2], k = L/(Math.hypot(f, r, u) || 1); return proj(f*k, r*k, u*k, a); };
  function ossos(o, a, pulo) { const at = a + o[I.giro], s = Math.sin(o[I.incl]*RAD), c = Math.cos(o[I.incl]*RAD);
    const q = proj(o[I.peso], 0, CINTO - o[I.baixa] + pulo, a), sobe = (h, r = 0) => { const p = proj(s*h, r, c*h, a), l = r ? proj(0, r, 0, at) : [0, 0, 0], z = r ? proj(0, r, 0, a) : [0, 0, 0]; return [q[0] + p[0] - z[0] + l[0], q[1] + p[1] - z[1] + l[1], p[2] - z[2] + l[2]]; };
    const B = { at, q, topo:sobe(QUEIXO) };
    for (const [n, l, i1, i2] of [['dir', LADO, I.bf, I.af], ['esq', -LADO, I.ef, I.df]]) { const om = sobe(OMBRO, l), b = v3(o, i1, BRACO, a), f = v3(o, i2, ANTE, a), co = osso(null, 'manga', om[0], om[1], b[0], b[1], 1), ma = osso(null, 'ante_costas', co[0], co[1], f[0], f[1], 1);
      B[n] = { om, b, f, co, ma, perto:l*Math.cos(a*RAD) >= 0, mao:om[2] + b[2] + f[2] }; }
    const d = v3(o, I.tf, TOCHA, a); B.tocha = d; B.ponta = [B.dir.ma[0] + d[0]*(1 - PEGA), B.dir.ma[1] + d[1]*(1 - PEGA)]; return B; }

  // ---------- desenho ----------
  function chama(g, B, o, vx, vy, T) { const im = IM['chama' + Math.floor(T*11) % 4], k = o[I.chama]; if (!im || k <= 0) return; const d = B.tocha, L = Math.hypot(d[0], d[1]) || 1, h = 74*k*(1 + .07*Math.sin(T*9.3) + .04*Math.sin(T*15.1)), w = h*im.width/im.height;
    // a chama sobe, e na hora do arremesso fica para trás da ponta da tocha
    const giro = Math.max(-1.9, Math.min(1.9, Math.atan2(-vx*.0011, 1 + Math.max(-.8, vy*.0011)))) + .07*Math.sin(T*5.7);
    g.save(); g.translate(B.ponta[0] - d[0]/L*9, B.ponta[1] - d[1]/L*9); g.rotate(giro); g.drawImage(im, -w/2, -h*.9, w, h); g.restore(); }
  function braco(g, B, n, vira, mao, tocha, parte) { const p = B[n]; if (parte !== 'baixo') { /* a manga vem por cima do antebraço */ }
    const ante = () => { tocha?.(); osso(g, mao, p.co[0], p.co[1], p.f[0], p.f[1], vira); }, manga = () => osso(g, 'manga', p.om[0], p.om[1], p.b[0], p.b[1], vira);
    if (parte !== 'manga') ante(); if (parte !== 'ante') manga(); }
  function corpo(g, t, e, o, T, op = {}) { const pt = (S.time - e.tv)/e.dur, a = op.ang ?? angulo(e, suave(pt)), ac = (op.ang ?? angulo(e, suave(pt*1.15))) + (op.olha || 0), pulo = op.pulo || 0, B = ossos(o, a, pulo);
    // o braço perto da câmera vai na frente de tudo; o de longe, atrás do tronco, e a mão dele só passa para a frente quando cruza o corpo
    const ant = op.antes, vx = ant ? (B.ponta[0] - ant.ponta[0])*50 : 0, vy = ant ? (B.ponta[1] - ant.ponta[1])*50 : 0;
    const tocha = () => { const d = B.tocha, p = B.dir.ma; osso(g, 'tocha', p[0] - d[0]*PEGA, p[1] - d[1]*PEGA, d[0], d[1], 1, .3); chama(g, B, o, vx, vy, T); };
    const lado = n => Math.cos(B.at*RAD) < 0 ? -1 : 1, mao = n => op.aberta && n === 'esq' ? 'ante_aberta' : B[n].perto ? 'ante_costas' : 'ante_dedos', com = n => n === 'dir' ? tocha : null;
    const cruza = n => !B[n].perto && B[n].mao > 12 && Math.abs(B[n].ma[0] - (B.q[0] + B.topo[0])/2) < 34;   // só quando a mão está mesmo na frente do peito
    for (const n of ['dir', 'esq']) if (!B[n].perto) braco(g, B, n, lado(n), mao(n), com(n), cruza(n) ? 'manga' : 'tudo');
    // pernas: a botina fica plana e parada no chão; na virada, um pé depois do outro dá o passo
    const gira = op.ang != null ? 0 : Math.min(1, 1.8*Math.sin(cl(pt)*Math.PI));   // no meio da virada cada pé fica embaixo da própria coxa
    const P = [0, 1].map(i => { const k = op.ang != null ? 1 : cl((pt - i*.18)/.82), ap = op.ang ?? angulo(e, suave(k)), sobe = k > 0 && k < 1 ? Math.sin(k*Math.PI)*4 : 0, [f, r] = PE[i], c = op.chuta ? [f + 26*Math.sin(T*17 + i*3), r*1.1, 14 + 12*Math.cos(T*17 + i*3)] : [f, r, 0], p = proj(c[0], c[1], c[2] + sobe + pulo*(op.solto ?? 1), ap);
      const [v, m] = VISTA[oito(ap)], aq = ((gira ? a : ap) + o[I.giro]*.3)*RAD, h = [Math.max(-21, Math.min(21, (i ? 31 : -31)*Math.sin(aq))), (i ? -5 : 5)*Math.cos(aq)*CHAO]; return { p, n:PERNA[v], m: v === 's' || v === 'n' ? (i ? 1 : -1)*(v === 's' ? 1 : -1) : m, hx:B.q[0] + h[0], hy:B.q[1] + h[1] + QUADRIL, y:p[2] }; }).sort((x, y) => x.y - y.y);
    for (const p of P) { const d = D['botina_' + p.n]; p.ax = p.p[0] - (d[6] - d[4])/E*p.m; p.ay = p.p[1] - (d[7] - d[5])/E; p.ax += (p.hx - p.ax)*gira; solta(g, 'botina_' + p.n, p.ax, p.ay, 0, p.m); }
    const [vt, mt] = VISTA[oito(B.at)], nt = 'tronco_' + vt, dx = B.topo[0] - B.q[0], dy = B.topo[1] - B.q[1];
    solta(g, nt, B.q[0], B.q[1], Math.atan2(dx, -dy), mt*larga(B.at)/D[nt][2], Math.max(.86, Math.min(1.1, Math.hypot(dx, dy)/QUEIXO)));
    for (const p of P) { const n = 'calca_' + p.n; const dl = D[n], ang = Math.atan2(dl[7] - dl[5], (dl[6] - dl[4])*p.m), ex = p.ax - p.hx, ey = p.ay - p.hy, L = Math.hypot(dl[6] - dl[4], dl[7] - dl[5])/E;
      g.save(); g.translate(p.hx, p.hy); g.rotate(Math.atan2(ey, ex) - ang); g.scale(p.m/E, Math.max(.6, Math.min(1.3, Math.hypot(ex, ey)/L))/E); poe(g, n, -dl[4], -dl[5]); g.restore(); }
    for (const n of ['dir', 'esq']) if (cruza(n)) braco(g, B, n, lado(n), mao(n), com(n), 'ante');
    // virando, a tocha passa por trás da cabeça: a chama não tampa o rosto nem o chapéu
    const virando = op.ang == null && pt > 0 && pt < 1, bracos = () => { for (const n of ['dir', 'esq']) if (B[n].perto) braco(g, B, n, lado(n), mao(n), com(n), 'tudo'); };
    if (virando) bracos();
    // cabeça: acompanha o tronco; o chapéu chega um tiquinho depois
    const [vc, mc] = VISTA[oito(ac)], fr = Math.cos(ac*RAD) < 0 ? -1 : 1, rc = (o[I.nuca]*fr + (op.tomba || 0))*RAD, [hx, hy] = B.topo;
    solta(g, 'rosto_' + vc, hx, hy, rc, mc); if (op.cara && vc === 'se') solta(g, 'cara_' + op.cara, hx, hy, rc, mc);
    const ab = rc + (op.aba || 0)*RAD, al = 92;   // o chapéu balança em volta do meio da aba, não do queixo: assim não descola da testa
    solta(g, 'chapeu_' + vc, hx + al*(Math.sin(rc) - Math.sin(ab)), hy - al*(Math.cos(rc) - Math.cos(ab)) - (op.chapeu || 0), ab, mc);
    if (!virando) bracos();
    return B; }
  const FA = new Float32Array(N), FB = new Float32Array(N);
  function bonecos(ctx, t) { if (!imagem()) return; const [px, py] = TorreArte.lugares(t)[0], e = atualiza(t), T = S.time + t.spot*1.37, [modo, u] = agora(t, e);
    TorreArte.sombra(ctx, px, py, 53.7*.24);
    ctx.save(); ctx.translate(px, py); ctx.scale(KW, KW); ctx.imageSmoothingQuality = 'high'; const m = ctx.getTransform(); ESC = Math.hypot(m.a, m.b)/E;
    // a pose de um instante atrás diz a velocidade da tocha (a chama fica para trás) e da cabeça (o chapéu atrasa)
    const uu = Math.max(0, u - .02), a = angulo(e, suave((S.time - e.tv)/e.dur)), antes = ossos(pose(t, e, modo, uu, T - .02, FA), a, 0), nuca0 = FA[I.nuca], incl0 = FA[I.incl], y0 = antes.topo[1];
    const op = { antes, pulo:0 }, o = e.P, B = ossos(o, a, 0);
    op.aba = Math.max(-2.6, Math.min(2.6, -((o[I.nuca] - nuca0) + .6*(o[I.incl] - incl0))*2.2*(Math.cos(a*RAD) < 0 ? -1 : 1))) + .7*Math.sin(T*2.1 - 1.3);
    op.chapeu = Math.min(2, Math.max(0, (B.topo[1] - y0)*.7));
    if (modo === 'parado') { const c = 5.4, q = T % c, g = Math.floor(T/c); if (q > .5 && q < .63 || g % 3 === 1 && q > .74 && q < .85) op.cara = 'pisca';   // pisca; às vezes duas vezes
      const ida = suave((q - 2.2)/.22)*(1 - suave((q - 3.5)/.22)); op.olha = ida*(g % 2 ? 46 : -44)*(e.para < 180 ? 1 : 0)*(S.time - e.t0 > 2 ? 1 : 0); if (q > 3.44 && q < 3.56) op.cara = 'pisca'; }
    else if (modo === 'ataque') op.cara = u > .13 && u < .56 ? 'grita' : null;
    else if (modo === 'festa') { op.cara = u > .1 ? 'ri' : null; op.aberta = u > .12 && u < .8; const q = (u - .14)/.52; if (q > 0 && q < 1) { op.pulo = Math.sin(q*Math.PI)*26/KW*.75; op.solto = 1; op.chapeu = 3*Math.max(0, Math.sin((q - .45)*Math.PI*1.6)); } }
    else if (modo === 'tonto') op.cara = 'susto';
    corpo(ctx, t, e, o, T, op); ctx.restore(); }
  // jogado para fora quando a torre cai; (px, py) = pés, r = quanto já rolou no ar
  function queda(ctx, t, px, py, r, esp) { if (!imagem()) return; const e = estado(t); QUEDA(0, FB); const T = S.time; FB[I.bu] += .3*Math.sin(T*19); FB[I.eu] += .3*Math.sin(T*17 + 1); FB[I.af] += .3*Math.sin(T*21);
    ctx.save(); ctx.translate(px, py); ctx.rotate(r); ctx.scale(KW, KW); ctx.imageSmoothingQuality = 'high'; const m = ctx.getTransform(); ESC = Math.hypot(m.a, m.b)/E; corpo(ctx, t, e, FB, T, { ang:(esp || t.face || 1) < 0 ? 135 : 45, cara:'susto', aberta:true, chuta:true }); ctx.restore(); }
  // ponta da tocha, no mundo: é daqui que o fogo sai
  function boca(t) { const [px, py] = TorreArte.lugares(t)[0], e = estado(t), o = t.atk ? ATAQUE(t.atk.t, TMP, e.para) : e.modo ? e.P : ATAQUE(SOLTA, TMP), B = ossos(o, angulo(e, suave((S.time - e.tv)/e.dur)), 0); return [px + B.ponta[0]*KW, py + B.ponta[1]*KW]; }
  // para que lado da tela o braço arremessa: 1 = direita
  const lado = t => Math.cos(estado(t).para*RAD) < 0 ? -1 : 1;
  return { ON, ASSETS, usa, bonecos, boca, lado, queda, _: { curva, proj, suave, VISTA, oito, ossos, ATAQUE, FESTA, NOMES, angulo, estado, atualiza, agora, N, KW } };
})();
