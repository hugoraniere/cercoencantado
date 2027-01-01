// Soprador em peças: cabeça, chapéu, poncho, braços, pernas e berrante montados em código, no mesmo método do fogueireiro.js (pedido do Hugo, 29/12: "ela tá meio torta... fica uma bolinha na boca dele").
// ?torre_frio=velho volta ao antigo, só no servidor de casa (servidor aberto na raiz do projeto): a folha antiga mora em frentes/torre-frio/ e não vai para o site.
// Só desenho. Dano, alcance, lentidão e tempo não mudam; o sopro continua saindo aos 0,32 s, agora da boca de verdade, em qualquer lado.
const TorreFrio = (() => {
  const VELHO = /[?&]torre_frio=velho/.test(location.search) && /^(localhost|127\.|$)/.test(location.hostname), ON = !VELHO;
  const usa = t => ON && t.type === 'gelo';
  const { curva, proj, suave, VISTA, oito } = Fogueireiro._, D = TORRE_FRIO_DADOS.p, E = TORRE_FRIO_DADOS.e, KW = 53.7/330, RAD = Math.PI/180, cl = v => Math.max(0, Math.min(1, v));
  const ASSETS = ON ? { tn_folha_frio:'assets/torres/folha_frio.png?v=2' } : { tn_folha_gelo:'../frentes/torre-frio/originais/folha_gelo_antes.webp' };
  if (VELHO) document.write('<script src="../frentes/torre-frio/velho/pecas.js"><\/script>');
  const imagem = () => IM.tn_folha_frio;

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
  function solta(g, n, x, y, r, sx = 1, sy = 1) { const d = D[n]; g.save(); g.translate(x, y); g.rotate(r); g.scale(sx/E, sy/E); poe(g, n, -d[4], -d[5]); g.restore(); }
  // peça presa por duas juntas: a 1 em (x, y) e a 2 em (x + dx, y + dy); estica só no comprimento
  function entre(g, n, x, y, dx, dy, m) { const d = D[n], ax = (d[6] - d[4])*m, ay = d[7] - d[5], L = Math.hypot(ax, ay)/E, c = Math.hypot(dx, dy) || 1;
    g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) - Math.atan2(ay, ax)); g.scale(m/E, Math.max(.6, Math.min(1.3, c/L))/E); poe(g, n, -d[4], -d[5]); g.restore(); }

  // ---------- pose: uma lista de números; as animações são curvas que passam por poses-chave ----------
  // giro do poncho, inclinação para a frente, peso para a frente, agachar, cabeça (graus), pescoço (R para a frente), peito cheio, braço direito e esquerdo (frente, direita, cima), berrante (graus)
  const NOMES = ['giro', 'incl', 'peso', 'baixa', 'nuca', 'pesc', 'peito', 'df', 'dr', 'du', 'ef', 'er', 'eu', 'chifre'], N = NOMES.length, I = Object.fromEntries(NOMES.map((n, i) => [n, i]));
  const PARADO = { giro:0, incl:0, peso:0, baixa:0, nuca:0, pesc:0, peito:0, d:[-.25, .66, -.78], e:[.3, -.62, -.78], chifre:0 };
  function anima(C) { const F = NOMES.map(n => { const c = n in PARADO ? [n] : [n[0], 'fru'.indexOf(n[1])], K = C[c[0]], v = PARADO[c[0]], um = x => c.length > 1 ? x[c[1]] : x; return K ? curva(K.map(([t, x]) => [t, um(x === 'p' ? v : x)])) : () => um(v); });
    return (t, o) => { for (let i = 0; i < N; i++) o[i] = F[i](t); return o; }; }
  // puxa o ar para trás (0 a .17), enche o peito (até .25), joga o corpo e sopra (.32), segura o sopro (.46) e, quando solta, volta
  const SEGURA = .46, FIM = 1.02;
  const ATAQUE = anima({
    peso:[[0, 'p'], [.17, -10], [.24, -12], [.34, 9], [.46, 11], [.62, 7], [.92, 'p']],
    baixa:[[0, 'p'], [.12, 3], [.22, -4], [.33, 7], [.46, 9], [.66, 3], [.92, 'p']],
    incl:[[0, 'p'], [.17, -9], [.24, -13], [.34, 10], [.46, 13], [.64, 6], [.88, -1], [FIM, 'p']],
    nuca:[[0, 'p'], [.15, -10], [.24, -8], [.34, 3], [.46, 4], [.66, 3], [.92, 'p']],
    pesc:[[0, 'p'], [.2, -5], [.25, -5], [.34, 9], [.46, 10], [.64, 4], [.9, 'p']],
    peito:[[0, 'p'], [.12, .05], [.24, .13], [.34, .05], [.46, -.02], [.62, -.05], [.92, 'p']],
    d:[[0, 'p'], [.13, [.1, .85, -.5]], [.24, [.15, .95, -.25]], [.35, [-.55, .75, -.55]], [.46, [-.65, .68, -.6]], [.66, [-.5, .68, -.68]], [.94, 'p']],
    e:[[0, 'p'], [.13, [.2, -.8, -.5]], [.24, [.3, -.9, -.2]], [.35, [-.3, -.8, -.6]], [.46, [-.38, -.75, -.66]], [.66, [-.15, -.72, -.66]], [.94, 'p']],
    chifre:[[0, 'p'], [.24, -16], [.36, 16], [.46, 14], [.7, 4], [.95, 'p']] });
  const FESTA = anima({
    baixa:[[0, 'p'], [.12, 16], [.2, -5], [.58, -3], [.71, 14], [.86, 'p']], incl:[[0, 'p'], [.12, 8], [.25, -6], [.6, -3], [.72, 6], [.9, 'p']], nuca:[[0, 'p'], [.12, 5], [.3, -6], [.6, -4], [.72, 5], [.9, 'p']],
    d:[[0, 'p'], [.12, [-.3, .7, -.7]], [.27, [.1, .85, .62]], [.62, [.1, .85, .62]], [.9, 'p']], e:[[0, 'p'], [.12, [-.3, -.7, -.7]], [.27, [.1, -.8, .72]], [.62, [.1, -.8, .72]], [.9, 'p']], chifre:[[0, 'p'], [.27, 24], [.45, -10], [.62, 20], [.9, 'p']] });
  const CAINDO = Object.assign(new Float32Array(N), { [I.incl]:-8, [I.df]:.1, [I.dr]:.85, [I.du]:.6, [I.ef]:.1, [I.er]:-.85, [I.eu]:.6 });

  // ---------- estado de cada torre (só do desenho) ----------
  const VIRA = .2, VISTO = t => t.gau ??= novoEstado(t);   // segundos para virar um quarto de volta
  const SX = t => SPOTS[t.spot][0], SY = t => SPOTS[t.spot][1];
  // de frente, de lado e de baixo: a direção mais próxima do alvo. Alvo lá atrás: três quartos de costas, para o bico aparecer e a rajada passar por trás da cabeça
  function rumo(t, tr) { const [x, y] = onde(tr), dx = x - SX(t); if (y < SY(t) - 60) return dx < 0 ? 225 : 315; const a = Math.atan2(y - hgt(tr)*.45 - SY(t) + 78, dx)/RAD; return a > 67 && a < 113 ? 90 : dx < 0 ? a > 155 || a < 0 ? 180 : 135 : a < 25 ? 0 : 45; }
  const novoEstado = t => { const a = t.face < 0 ? 135 : 45; return { de:a, para:a, tv:-9, dur:VIRA, atk:null, t0:-9, fim:null, P:new Float32Array(N), Q:new Float32Array(N), modo:'', tm:-9 }; };
  function estado(t) { const e = VISTO(t);
    if (S.time < e.visto) Object.assign(e, novoEstado(t)); e.visto = S.time;   // partida nova recomeça o relógio
    // o lado é escolhido uma vez, no começo de cada ataque: ele não vira no meio do sopro
    if (t.atk && t.atk !== e.atk) { e.atk = t.atk; e.t0 = S.time - t.atk.t; e.fim = null; vira(e, rumo(t, t.atk.target)); }
    else if (![45, 135].includes(e.para) && S.time - e.t0 > 1.9) vira(e, Math.cos(e.para*RAD) < -.01 ? 135 : 45);   // sem alvo, volta a olhar para a frente
    return e; }
  const volta = e => ((e.para - e.de + 540) % 360) - 180 || 0, angulo = (e, k) => e.de + volta(e)*k;
  function vira(e, para) { if (para === e.para) return; const a = angulo(e, suave((S.time - e.tv)/e.dur)); e.de = ((a % 360) + 360) % 360; e.para = para; e.tv = S.time; e.dur = VIRA*Math.max(.8, Math.min(1.2, Math.abs(volta(e))/90)); }   // meia volta cabe antes de o sopro sair
  // o sopro dura enquanto a rajada vai: a pose para em SEGURA e só continua quando a boca solta (e.fim)
  function agora(t, e) { const d = t.festa && t.lvlT ? .9 - t.lvlT : -1; if (d >= 0) return ['festa', d]; if (t.stun > 0) return ['tonto', 0];
    const u = t.atk ? t.atk.t : S.time - e.t0, solto = e.fim == null ? 1.05 : e.fim - e.t0, v = u < SEGURA ? u : u < solto ? SEGURA : SEGURA + u - Math.max(solto, SEGURA); return u >= 0 && v < FIM ? ['ataque', v, u, solto] : ['parado', 0]; }
  function parado(o, T) { ATAQUE(0, o); const r = Math.sin(T*2.1), v = Math.sin(T*.83);
    o[I.baixa] = .9 - 1.1*r; o[I.peso] = 1.6*v; o[I.giro] = 3*v; o[I.incl] = .8*r; o[I.nuca] = 1.3*Math.sin(T*2.1 - .7); o[I.peito] = .012*r; o[I.dr] += .03*r; o[I.df] += .04*v; o[I.er] -= .03*r; o[I.ef] += .04*Math.sin(T*2.1 - .5); o[I.chifre] = 2.5*Math.sin(T*2.1 - .9); return o; }
  const TMP = new Float32Array(N), TMP2 = new Float32Array(N);
  function pose(t, e, modo, u, T, o = e.P) {
    if (modo === 'ataque') ATAQUE(u, o); else if (modo === 'festa') FESTA(u, o); else { parado(o, T); if (modo === 'tonto') { o[I.incl] += 5*Math.sin(T*5); o[I.nuca] += 7*Math.sin(T*5 - .8); o[I.baixa] += 5; } }
    if ((modo === 'ataque' || modo === 'festa') && u > .8) { const k = suave((u - .8)/(modo === 'festa' ? .1 : FIM - .8)); parado(TMP2, T); for (let i = 0; i < N; i++) o[i] += (TMP2[i] - o[i])*k; }
    const k = suave((S.time - e.tm)/.12); if (k < 1) for (let i = 0; i < N; i++) o[i] = e.Q[i] + (o[i] - e.Q[i])*k;
    return o; }
  function atualiza(t) { const e = estado(t), [modo, u] = agora(t, e), chv = modo === 'ataque' ? e.t0 : 0;
    if (modo !== e.modo || chv !== e.chv) { if (e.modo) { e.Q.set(e.P); e.tm = S.time; } if (e.modo === 'ataque' && modo === 'parado' || !e.modo) e.tm = -9; e.modo = modo; e.chv = chv; }
    pose(t, e, modo, u, S.time + t.spot*1.37); return e; }

  // ---------- esqueleto: da pose para os pontos na tela, em R, com os pés em (0, 0) ----------
  const CINTO = 88, OMBRO = 58, LADO = 33, PESCOCO = 90, BRACO = 64, PE = [[-6, 24], [9, -24]];
  function ossos(o, a, pulo = 0) { const at = a + o[I.giro], s = Math.sin(o[I.incl]*RAD), c = Math.cos(o[I.incl]*RAD), q = proj(o[I.peso], 0, CINTO - o[I.baixa] + pulo, a);
    const sobe = (h, r = 0, f = 0) => { const p = proj(s*h + f, 0, c*h, a), l = proj(0, r, 0, at); return [q[0] + p[0] + l[0], q[1] + p[1] + l[1], l[2]]; }, B = { at, q, topo:sobe(PESCOCO, 0, o[I.pesc]) };
    for (const [n, l, i] of [['dir', LADO, I.df], ['esq', -LADO, I.ef]]) { const om = sobe(OMBRO, l), k = BRACO/(Math.hypot(o[i], o[i + 1], o[i + 2]) || 1), b = proj(o[i]*k, o[i + 1]*k, o[i + 2]*k, a); B[n] = { om, b, ma:[om[0] + b[0], om[1] + b[1]], perto:l*Math.cos(at*RAD) >= 0 }; }
    return B; }
  const lado = a => Math.cos(a*RAD) < -1e-6 ? -1 : 1, tomba = (o, a) => o[I.nuca]*lado(a)*Math.min(1, Math.abs(Math.cos(a*RAD))*1.5)*RAD;   // de frente a cabeça não tomba para o lado
  // o bico, em R: o mesmo ponto da figura do sopro, com a cabeça do jeito que ela estiver
  function bico(B, o, a) { const [v, m] = VISTA[oito(a)], d = D['sopra_' + (v === 'n' ? 'ne' : v)], r = tomba(o, a), x = (d[6] - d[4])/E*m, y = (d[7] - d[5])/E; return [B.topo[0] + x*Math.cos(r) - y*Math.sin(r), B.topo[1] + x*Math.sin(r) + y*Math.cos(r)]; }

  // ---------- desenho ----------
  const PERNA = { e:'e', se:'se', s:'se', ne:'ne', n:'ne' }, LARG = VISTA.map(([v]) => D['poncho_' + v][2]), larga = a => { const q = ((a/45) % 8 + 8) % 8, i = Math.floor(q), k = q - i; return LARG[i]*(1 - k) + LARG[(i + 1) % 8]*k; };
  function braco(g, B, n, o, aberta) { const p = B[n], x = p.ma[0] - B.q[0], m = Math.max(-1, Math.min(1, x/14)) || .1;   // o berrante troca de lado aos poucos quando a mão passa pelo meio
    if (n === 'esq') solta(g, 'berrante', p.ma[0], p.ma[1], o[I.chifre]*RAD*Math.sign(m), m);
    entre(g, aberta && n === 'dir' ? 'mao_aberta' : p.perto ? 'mao_costas' : 'mao_dedos', p.om[0], p.om[1], p.b[0], p.b[1], x < 0 ? 1 : -1); }
  function corpo(g, t, e, o, T, op = {}) { const pt = (S.time - e.tv)/e.dur, a = op.ang ?? angulo(e, suave(pt)), ac = a + (op.olha || 0), pulo = op.pulo || 0, B = ossos(o, a, pulo);
    for (const n of ['dir', 'esq']) if (!B[n].perto) braco(g, B, n, o, op.aberta);
    // pernas: a bota fica plana e parada no chão; na virada, um pé depois do outro dá o passo
    const P = [0, 1].map(i => { const k = op.ang != null ? 1 : cl((pt - i*.18)/.82), ap = op.ang ?? angulo(e, suave(k)), sobe = k > 0 && k < 1 ? Math.sin(k*Math.PI)*4 : 0, [f, r] = PE[i], c = op.chuta ? [f + 22*Math.sin(T*17 + i*3), r, 14 + 10*Math.cos(T*17 + i*3)] : [f, r, 0], p = proj(c[0], c[1], c[2] + sobe + pulo, ap), [v, m] = VISTA[oito(ap)], n = PERNA[v], mm = v === 's' || v === 'n' ? (i ? 1 : -1)*(v === 's' ? 1 : -1) : m;
      const h = proj(0, i ? -19 : 19, 0, a), d = D['bota_' + n]; return { n, m:mm, hx:B.q[0] + h[0], hy:B.q[1] + h[1] - 2, ax:p[0] - (d[6] - d[4])/E*mm, ay:p[1] - (d[7] - d[5])/E, y:p[2] }; }).sort((x, y) => x.y - y.y);
    for (const p of P) solta(g, 'bota_' + p.n, p.ax, p.ay, 0, p.m);
    for (const p of P) entre(g, 'calca_' + p.n, p.hx, p.hy, p.ax - p.hx, p.ay - p.hy, p.m);
    solta(g, 'quadril', B.q[0], B.q[1] + 2, 0, lado(a)*(.72 + .28*Math.abs(Math.sin(a*RAD))));
    for (const n of ['dir', 'esq']) if (B[n].perto) braco(g, B, n, o, op.aberta);
    const [vt, mt] = VISTA[oito(B.at)], np = 'poncho_' + vt, tx = B.topo[0] - B.q[0], ty = B.topo[1] - B.q[1], ch = o[I.peito];
    solta(g, np, B.q[0], B.q[1], Math.atan2(tx, -ty), mt*larga(B.at)/D[np][2]*(1 + ch), Math.max(.9, Math.min(1.12, Math.hypot(tx, ty)/PESCOCO))*(1 + ch*.35));
    const [vc, mc] = VISTA[oito(ac)], rc = tomba(o, ac) + (op.tomba || 0)*RAD, [hx, hy] = B.topo, c = op.cara, x = c && (D[c + '_' + vc] ? c + '_' + vc : vc === 'se' && D[c + '_se'] ? c + '_se' : null);
    solta(g, x || 'rosto_' + vc, hx, hy, rc, mc);
    const ab = rc + (op.aba || 0)*RAD, al = 100; solta(g, 'chapeu_' + vc, hx + al*(Math.sin(rc) - Math.sin(ab)), hy - al*(Math.cos(rc) - Math.cos(ab)) - (op.chapeu || 0), ab, mc);   // o chapéu chega um tiquinho depois
    return B; }
  const FA = new Float32Array(N), FB = new Float32Array(N);
  function bonecos(ctx, t) { if (!imagem()) return; const [px, py] = TorreArte.lugares(t)[0], e = atualiza(t), T = S.time + t.spot*1.37, [modo, v, u, solto] = agora(t, e);
    TorreArte.sombra(ctx, px, py, 53.7*.24);
    ctx.save(); ctx.translate(px, py); ctx.scale(KW, KW); ctx.imageSmoothingQuality = 'high'; const m = ctx.getTransform(); ESC = Math.hypot(m.a, m.b)/E;
    const o = e.P, a = angulo(e, suave((S.time - e.tv)/e.dur)); pose(t, e, modo, Math.max(0, v - .02), T - .02, FA); const y0 = ossos(FA, a).topo[1], y1 = ossos(o, a).topo[1], op = { pulo:0 };
    op.aba = Math.max(-3, Math.min(3, -((o[I.nuca] - FA[I.nuca]) + .6*(o[I.incl] - FA[I.incl]))*1.6*lado(a))) + .7*Math.sin(T*2.1 - 1.3); op.chapeu = Math.min(2, Math.max(0, (y1 - y0)*.7));
    if (modo === 'parado') { const c = 5.4, q = T % c, g = Math.floor(T/c); if (q > .5 && q < .63 || g % 3 === 1 && q > .74 && q < .85) op.cara = 'pisca'; else if (g % 3 === 2 && q > 4 && q < 5) op.cara = 'sorri';
      const ida = suave((q - 2.2)/.22)*(1 - suave((q - 3.5)/.22)); op.olha = ida*(g % 2 ? 46 : -44)*(e.para < 180 ? 1 : 0)*(S.time - e.t0 > 2.4 ? 1 : 0); if (q > 3.44 && q < 3.56) op.cara = 'pisca'; }
    else if (modo === 'ataque') { const v8 = oito(a); if (v8 !== e.v8) { e.v8 = v8; e.tv8 = S.time; } const chegou = v8 === oito(e.para) && S.time - e.tv8 > .045;   // a bochecha só enche depois que a cabeça chegou no lado certo
      op.cara = u < .1 || !chegou ? null : u < .29 ? e.tv8 - e.t0 < .2 ? 'cheia' : null : u < Math.max(solto, .5) + .04 ? 'sopra' : null; if (op.cara === 'sopra') { op.tomba = .7*Math.sin(T*46); ctx.translate(.5*Math.sin(T*52), 0); } }   // o corpo treme de leve com a força do sopro
    else if (modo === 'festa') { op.cara = v > .1 ? 'ri' : null; op.aberta = v > .12 && v < .8; const q = (v - .14)/.52; if (q > 0 && q < 1) { op.pulo = Math.sin(q*Math.PI)*120; op.chapeu = 4*Math.max(0, Math.sin((q - .45)*Math.PI*1.6)); } }
    else if (modo === 'tonto') op.cara = 'tonto';
    corpo(ctx, t, e, o, T, op); ctx.restore(); }
  // jogado para fora quando a torre cai; (px, py) = pés, r = quanto já rolou no ar
  function queda(ctx, t, px, py, r, esp) { if (!imagem()) return; const e = estado(t), T = S.time; FB.set(CAINDO); FB[I.du] += .35*Math.sin(T*19); FB[I.eu] += .35*Math.sin(T*17 + 1); FB[I.chifre] = 20*Math.sin(T*15);
    ctx.save(); ctx.translate(px, py); ctx.rotate(r); ctx.scale(KW, KW); ctx.imageSmoothingQuality = 'high'; const m = ctx.getTransform(); ESC = Math.hypot(m.a, m.b)/E; corpo(ctx, t, e, FB, T, { ang:(esp || t.face || 1) < 0 ? 135 : 45, cara:'susto', aberta:true, chuta:true }); ctx.restore(); }
  // ponta do bico, no mundo: é daqui que o ar sai, e a rajada continua presa aqui enquanto ele sopra
  function boca(t) { const [px, py] = TorreArte.lugares(t)[0], e = estado(t), o = e.modo && !(t.atk && t.atk.t < .3) ? e.P : ATAQUE(.32, TMP), a = angulo(e, suave((S.time - e.tv)/e.dur)), p = bico(ossos(o, a), o, a); return [px + p[0]*KW, py + p[1]*KW]; }

  // ---------- rajada: um fluxo só, da boca ao alvo ----------
  // três quadros nascendo, três do fluxo inteiro (as voltas andam para a frente) e dois se desfazendo; por cima disso o desenho ondula, em fatias, cada vez mais longe da boca
  const PXU = 2.55, FLUXO = [3, 4, 5, 4], FATIAS = 18, ACHATA = .85;
  // encolhido (a rajada nascendo), sai de uma cópia menor: reduzir na hora deixa a arte pontilhada
  const MENOR = new Map();
  function menor(n, e) { const f = e > .6 ? 1 : e > .3 ? .5 : .25, c = n + '/' + f; let o = MENOR.get(c); if (o) return o; const [x, y, w, h] = D['vento' + n]; let im = imagem(), a = [x, y, w, h];
    for (let z = 1; z > f; ) { z /= 2; const q = document.createElement('canvas'); q.width = Math.ceil(w*z) + 1; q.height = Math.ceil(h*z) + 1; const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, ...a, 0, 0, w*z, h*z); im = q; a = [0, 0, w*z, h*z]; }
    MENOR.set(c, o = { im, x:a[0], y:a[1], f }); return o; }
  // desenha o quadro n com a ponta fina em `de` e a frente em `ate` (0 a d, na reta da boca até o alvo)
  function faixa(ctx, n, de, ate, alt, d) { const q = D['vento' + n], [, , w, h, ax, ay, bx] = q, k = (ate - de)/(bx - ax || 1), s = alt/PXU, larg = w/FATIAS, tr = ctx.getTransform(), px = Math.hypot(tr.a, tr.b), { im, x, y, f } = menor(n, Math.min(k, s)*px), sobra = 1.2/(k*px);   // sobra: as fatias se cobrem um ponto de tela, sem risco entre elas
    const onda = u => 4.2*Math.sin(u*.052 - S.time*17)*cl(u/70)*alt; let y0 = onda(de - ax*k);
    for (let i = 0; i < FATIAS; i++) { const u = de + (i*larg - ax)*k, y1 = onda(u + larg*k), sob = i < FATIAS - 1 ? sobra : 0; ctx.save(); ctx.transform(1, (y1 - y0)/(larg*k), 0, 1, u, y0); ctx.drawImage(im, x + i*larg*f, y, (larg + sob)*f, h*f, 0, -ay*s, (larg + sob)*k, h*s); ctx.restore(); y0 = y1; } }
  const RAIZ = .8;   // a ponta fina começa um tico dentro do bico: nem no primeiro quadro sobra vão
  const forca = s => (1 + .07*s.n)*(s.via === 1 ? 1.28 : s.via === 2 ? 1.12 : 1);
  function reta(ctx, s, x, y) { const [bx, by] = s.presa ??= [s.ox, s.oy], a = Math.atan2(y - by, x - bx); s.espelha ??= Math.cos(a) < 0; ctx.translate(bx, by); ctx.rotate(a); if (s.espelha) ctx.scale(1, -1); return Math.hypot(x - bx, y - by); }
  const viva = s => s.dono && S.towers[s.dono.spot] === s.dono && !s.dono.ruina && s.dono.gau?.atk === s.sopro;   // a boca que soprou ainda está lá
  function sopro(ctx, s) { if (!imagem()) return; if (viva(s)) s.presa = boca(s.dono); ctx.save(); ctx.imageSmoothingQuality = 'high'; const d = reta(ctx, s, s.x, s.y) + 8, falta = Math.hypot(s.tx - s.x, s.ty - s.y), k = d/(d + falta), f = forca(s);
    s.quadro = Math.max(s.quadro || 0, k < .3 ? 0 : k < .55 ? 1 : k < .82 ? 2 : 3); const n = s.quadro < 3 ? s.quadro : FLUXO[Math.floor(S.time*13) % 4], nat = (D['vento' + n][6] - D['vento' + n][4])/PXU;
    faixa(ctx, n, -RAIZ, d, Math.max(.5, Math.min(1.12, Math.sqrt(d/nat)))*f*ACHATA, d); ctx.restore(); }
  // bateu: ele ainda sopra um instante; depois a boca solta, a ponta de trás corre para o alvo e a rajada rasga em fitas, em fiapos e acaba
  const SOLTA = .42;
  function resto(s) { const e = s.dono && s.dono.gau, sopra = e && e.atk === s.sopro ? Math.max(.06, .68 - (S.time - e.t0)) : 0; if (sopra) e.fim = S.time + sopra; return { kind:'impacto', tipo:'rajada', gau:true, s, x:s.tx, y:s.ty, t:0, espera:sopra, dur:sopra + SOLTA }; }
  function pintaResto(ctx, f) { if (!imagem()) return; const s = f.s, k = (f.t - f.espera)/SOLTA, fo = forca(s)*ACHATA; if (k < 0 && viva(s)) s.presa = boca(s.dono); ctx.save(); ctx.imageSmoothingQuality = 'high'; const d = reta(ctx, s, f.x, f.y) + 8, alt = Math.max(.5, Math.min(1.12, Math.sqrt(d/198)))*fo;
    const cheio = FLUXO[Math.floor(S.time*13) % 4]; if (k < 0) faixa(ctx, cheio, -RAIZ, d, alt, d);
    else { const q = cl(k), de = d*.72*q*(2 - q); if (q < .42) faixa(ctx, cheio, de, d, alt*(1 - 2*q), d); if (q > .16) faixa(ctx, q < .58 ? 6 : 7, de, d*(1 + .06*q), alt*(q < .58 ? Math.min(1, q*2.4)*(1 - .35*q) : 1.35 - 1.25*q), d); }
    ctx.restore(); }
  return { ON, ASSETS, usa, bonecos, boca, queda, sopro, resto, pintaResto, _: { ossos, bico, ATAQUE, angulo, estado, agora, N, KW } };
})();
