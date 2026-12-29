/* Uirapuru: o canto que faz a mata parar (id 'tempo'). Carregado depois do index.html.
   Sequência: os monstros param -> o pássaro entra voando e pousa em chão livre -> canta: as notas saem do bico e vão, uma por uma, até cada monstro, que passa a balançar com uma nota em cima;
   as pétalas de ipê que caíam ficam suspensas -> no fim a luz volta, as pétalas caem e o pássaro vai embora.
   N2: uma dupla, um responde ao outro; depois da parada os monstros seguem sonolentos (uma nota roxa em cada um). N3: um passarinho pousa em cada torre e canta enquanto ela atira em dobro.
   Toda a arte vem de arte/uirapuru.webp (Gemini); aqui só se move, escala, gira e troca. A regra é a mesma do jogo: 4 s de parada (às vezes 6), 3 s de lentidão no N2, tiro em dobro no N3. */
(() => {
  const VIS = [{ aves:1, petalas:12 }, { aves:2, petalas:13 }, { aves:2, petalas:14 }];
  const T = { voo:.6, canto:.62, nota:.62, volta:.8, dorme:.35 }, ALT = [88, 74], TORRE = 38;   // alturas em unidades do mundo (o troll tem 75)
  const cl1 = k => Math.max(0, Math.min(1, k)), sm = k => { k = cl1(k); return k*k*(3 - 2*k); }, vai = (t, a, b) => sm((t - a)/(b - a)), ac = (s, i) => { const v = Math.sin(s*12.9898 + i*78.233)*43758.5453; return v - Math.floor(v); };

  // os sorteios do desenho não usam Math.random: a partida segue igual à de hoje, tiro por tiro (equilibrio.mjs)
  // ---- arte: só é pedida com a partida liberada e por quem leva o poder. Lançou antes de chegar: vale o efeito antigo do jogo ----
  let IMG = null, J = null, pedida = false, falhas = 0;
  function carrega() { if (pedida) return; pedida = true; const P = window.__UIRAPURU_PASTA || 'assets/fx/uirapuru/', im = new Image(); let j; const falhou = () => { pedida = ++falhas > 2; };
    im.onload = () => { if (j) { J = j; IMG = im; } }; im.onerror = falhou; fetch(P + 'uirapuru.json').then(r => r.json()).then(d => { j = d; im.src = P + 'uirapuru.webp'; }).catch(falhou); }
  const vigia = setInterval(() => { if (IMG) return clearInterval(vigia); if (window.__UIRAPURU_PASTA || window.__PARTIDA && lutaOk() && HAB_LIBERADAS.includes('tempo')) carrega(); }, 400);
  function peca(n, x, y, e, g = 0, a = 1, ex = e) { const p = J[n]; if (!p || a <= .01 || !(e > 0)) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(x, y); if (g) ctx.rotate(g); ctx.scale(ex, e); if (!p[6]) ctx.drawImage(IMG, p[0], p[1], p[2], p[3], -p[4], -p[5], p[2], p[3]); else for (const t of p[6]) ctx.drawImage(IMG, t[0], t[1], t[2], t[3], t[4] - p[4], t[5] - p[5], t[2], t[3]); ctx.restore(); }   // peça grande pode vir em tiras (encaixe.py)

  // ---- som: o canto é composto aqui, no mesmo jeito dos sons do jogo (som.js), e entra na mesa dele. Assobio de flauta em saltos, como o do uirapuru ----
  function flauta(dur, notas) { const SR = 22050, b = new Float32Array(Math.round(dur*SR)); for (const [t0, d, f0, f1, v] of notas) { let ph = 0; const i0 = Math.round(t0*SR), n = Math.round(d*SR); for (let i = 0; i < n && i0 + i < b.length; i++) { const t = i/SR, k = t/d, f = (f0 + (f1 - f0)*sm(k*1.6))*(1 + .006*Math.sin(t*38)); ph += 6.2832*f/SR; const e = Math.min(1, t/.018, (d - t)/.05)*(1 - .35*k); b[i0 + i] += v*e*(Math.sin(ph) + .16*Math.sin(2*ph) + .05*Math.sin(3*ph)); } }
    for (const [at, g] of [[.13, .28], [.29, .15]]) { const q = Math.round(at*SR); for (let i = b.length - 1; i >= q; i--) b[i] += g*b[i - q]; }   // eco da mata
    const a = new AudioBuffer({ length:b.length, numberOfChannels:1, sampleRate:SR }); a.getChannelData(0).set(b.map(x => x*.5)); return a; }
  const h = m => 440*2**((m - 69)/12);
  const CANTOS = { uira_canto:() => flauta(1.75, [[0, .2, h(84), h(84), .9], [.24, .12, h(91), h(91), .8], [.4, .3, h(88), h(86), 1], [.78, .1, h(93), h(93), .7], [.9, .1, h(89), h(89), .7], [1.03, .42, h(84), h(83), 1]]),
    uira_resposta:() => flauta(1.45, [[0, .14, h(91), h(91), .8], [.17, .14, h(96), h(95), .8], [.36, .34, h(88), h(91), .9], [.76, .36, h(86), h(84), .9]]),
    uira_coro:() => flauta(1.3, [[0, .08, h(96), h(98), .5], [.11, .08, h(93), h(96), .5], [.25, .1, h(100), h(98), .5], [.42, .08, h(96), h(98), .5], [.55, .08, h(103), h(100), .4], [.7, .22, h(96), h(95), .5]]) };
  const DEFS = { uira_canto:{ vol:.6, max:1, gap:.3, vary:0 }, uira_resposta:{ vol:.5, max:1, gap:.3, vary:0 }, uira_coro:{ vol:.42, max:2, gap:.3, vary:.02 } };
  Object.keys(CANTOS).forEach((n, i) => { SFX.DEF[n] = DEFS[n]; setTimeout(() => { try { SFX.buf[n] = CANTOS[n](); } catch { } }, i*30); });   // prontos logo ao abrir, um por vez

  let sons = 0; const som = (n, o) => { const r = Math.random; Math.random = () => ac(sons, 3); sons++; try { return SFX.play(n, o); } finally { Math.random = r; } };   // a variação do som também não gasta o sorteio da partida

  // ---- lugares: chão livre, longe de pedra, muralha, monstro e estrada; e que nenhuma torre mais à frente cubra ----
  const naMuralha = (x, y, m) => { const [a, b] = at(STOP), [c, d] = at(STOP - 24), l = Math.hypot(a - c, b - d) || 1, dx = x - a, dy = y - b; return Math.hypot(dx, dy) < 260 && (dx*(a - c) + dy*(b - d))/l > -8 - m*.6; };
  const naPedra = (x, y, m = 0) => naMuralha(x, y, m) || SPOTS.some(([a, b], i) => { if (ARMA_SPOT[i]) return false; const alta = ALTO.has(i); return Math.hypot((x - a)/((alta ? 98 : 62) + m), (y - b - (alta ? 22 : 0))/((alta ? 62 : 38) + m*.5)) < 1; });
  let EST = null, ESTM = null; const naEstrada = (x, y) => { if (ESTM !== TOTAL) { ESTM = TOTAL; EST = []; for (let d = 0; d < TOTAL; d += 9) EST.push(at(d)); } let m = 1e9; for (const [a, b] of EST) m = Math.min(m, Math.hypot(a - x, (b - y)*1.2)); return m; };
  function pouso(s, ja, alt) { const cx = (VR[0] + VR[2])/2, cy = (VR[1] + VR[3])/2 + 50; let b = null, bv = 1e9;
    for (let t = 0; t < 260; t++) { const a = ac(s, t)*6.283, d = 40 + 420*ac(s, t + 500), x = cx + Math.cos(a)*d, y = cy + Math.sin(a)*d*.6; if (x < VR[0] + 90 || x > VR[2] - 90 || y < VR[1] + 190 || y > VR[3] - 24 || naPedra(x, y, 26)) continue;
      const e = naEstrada(x, y), junto = ja && Math.hypot(ja.x - x, ja.y - y); let v = d*.5 + Math.max(0, 62 - e)*9 + (ja ? Math.abs(junto - 190)*.9 + (junto < 120 ? 400 : 0) : 0);
      for (const t of S.towers) if (t) { const [a, b] = SPOTS[t.spot]; if (Math.abs(a - x) < 92 && b > y - 34 && b < y + 210) v += 260; else if (Math.abs(a - x) < 78 && b <= y - 34 && b > y - 90) v += 120; }   // coberto por torre, ou na frente de quem atira
      for (const o of S.trolls) if (alive(o)) { const [a, b] = onde(o); if (Math.abs(a - x) < 56 && b > y - 70 && b < y + 80) v += 90; const topo = b - hgt(o) - 44; if (Math.abs(a - x) < alt*.55 + wid(o)*.5 + 16 && topo < y + 14 && b > y - alt - 22) v += 320; }   // o corpo inteiro da ave, com folga, longe do monstro e da nota dele
      SPOTS.forEach(([a, b], i) => { if (!ARMA_SPOT[i] && Math.abs(a - x) < 62 + alt*.6 && b + 38 > y - alt && b - 38 < y) v += 420; });   // nem na frente de uma plataforma, vazia ou não
      if ([-26, 0, 26].some(m => molhado(x + m, y))) v += 900; if (v < bv) { bv = v; b = [x, y]; } }
    return b || [cx, cy]; }

  // onde o passarinho do coro pousa: no telhado, um pouco ao lado da ponta; torre sem telhado, no canto da grade. Medido na arte da torre, uma vez por desenho
  const MEDE = new WeakMap(); function mede(im, n) { if (MEDE.has(im)) return MEDE.get(im); let m = null; try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d', { willReadFrequently:true }); q.drawImage(im, 0, 0); const w = c.width, d = q.getImageData(0, 0, w, c.height).data, topo = X => { for (let Y = 0; Y < c.height; Y++) if (d[(Y*w + X)*4 + 3] > 200) return Y; return 1e9; },
        faixa = (a, b) => { let k = [0, 1e9]; for (let X = Math.round(a*w); X < b*w; X += 2) { const Y = topo(X); if (Y < k[1]) k = [X, Y]; } return k; }, meio = faixa(.4, .6), temTeto = !n.endsWith('0') && meio[1] < c.height*.2; m = [-1, 1].map(l => { if (temTeto) { const X = Math.round(w*(.5 + l*.14)); return [X, topo(X) + 4]; } return l < 0 ? faixa(.06, .24) : faixa(.76, .94); }); } catch { } MEDE.set(im, m); return m; }
  // a leitura é feita enquanto as artes chegam, uma torre por vez, para não pesar na hora do canto
  const NOMES_T = [...new Set(Object.values(TorreArte.ARTE).flat())]; setInterval(() => { if (!IMG) return; for (const n of NOMES_T) { const im = IM[TorreArte.chave(n)]; if (im && im.width && !MEDE.has(im)) return void mede(im, n); } }, 250);
  function telhado(t, lado) { const [x, y] = SPOTS[t.spot]; try { const g = TorreArte.geo(t), m = mede(IM[TorreArte.chave(g.n)], g.n); if (m) { const [a, b] = g.p(m[lado < 0 ? 0 : 1]); if (Number.isFinite(b) && b > y - 260 && b < y) return [a, b]; } } catch { } return [x + lado*12, y - TorreArte.altura(t)*.7]; }

  // ---- lançar: a regra é a do jogo; daqui para a frente o desenho é outro ----
  const lancar0 = lancar; lancar = (k, x, y) => { if (k !== 'tempo' || !IMG) return lancar0(k, x, y); const tocar = SFX.play; SFX.play = (n, o) => n === 'ampulheta' ? false : tocar(n, o); let ok; try { ok = lancar0(k, x, y); } finally { SFX.play = tocar; } if (!ok) return ok;
    S.fx = S.fx.filter(f => f.kind !== 'tempo'); S.uiraN = Math.max(0, Math.min(2, habNivel('tempo') - 1)); comeca(S.uiraN); return ok; };
  FXT.uirapuru = 99;   // quem encerra é o próprio efeito
  const nivelT = t => t.type + t.lvl + (t.runa || '') + (t.n5 ? 5 : '');
  function comeca(n) { const V = VIS[n], s = S.time*7.13 % 99, f = { kind:'uirapuru', x:0, y:0, t:0, n, s, fim:null, dur:S.parado, aves:[], petalas:[], soltas:[], tempoP:0 };
    for (let i = 0; i < V.aves; i++) { const [x, y] = pouso(s + i*7.7, f.aves[0], ALT[i]), lado = i ? -f.aves[0].de : x < (VR[0] + VR[2])/2 ? -1 : 1; f.aves.push({ x, y, alt:ALT[i], de:lado, em:i*.22, at:0, arco:.8 + .5*ac(s, i + 3) }); }
    const viva = S.trolls.filter(alive).map((o, i) => [onde(o), o, i]); for (const a of f.aves) { const m = viva.length ? viva.reduce((q, [[x]]) => q + x, 0)/viva.length : (VR[0] + VR[2])/2; a.olha = Math.abs(m - a.x) < 30 ? -a.de : m > a.x ? 1 : -1; }
    if (f.aves[1]) f.aves[1].olha = f.aves[0].x > f.aves[1].x ? 1 : -1;   // a segunda ave canta para a primeira
    // cada monstro ouve na sua vez, de perto para longe com um pouco de sorteio
    const O = viva.map(([[x, y], o]) => { const q = f.aves.length > 1 && Math.hypot(x - f.aves[1].x, y - f.aves[1].y) < Math.hypot(x - f.aves[0].x, y - f.aves[0].y) ? 1 : 0; return { o, q, d:Math.hypot(x - f.aves[q].x, y - f.aves[q].y)*(.8 + .4*ac(s, x)) }; }).sort((a, b) => a.d - b.d), passo = Math.min(.13, 1.15/Math.max(1, O.length));
    f.ouve = new Map(); O.forEach(({ o, q }, i) => { const sai = T.canto + f.aves[q].em + i*passo, dura = T.nota*(.8 + .5*ac(s, i + 40)); f.ouve.set(o, { q, sai, chega:sai + dura, n:'N' + Math.floor(ac(s, i + 60)*4), torce:(ac(s, i + 80) - .5)*2, f:ac(s, i + 90)*6 }); });
    // pétalas espalhadas pela tela, cada uma com seu chão (entram na fila de profundidade)
    for (let i = 0, k = 0; k < V.petalas && i < 400; i++) { const x = VR[0] + (VR[2] - VR[0])*ac(s, i + 200), y = VR[1] + 130 + (VR[3] - VR[1] - 140)*ac(s, i + 700), z = 34 + 96*ac(s, i + 1200), v = 52 + 40*ac(s, i + 4700), para = y - z - 62 + v*(T.canto + .08);   // para: altura na tela em que ela fica suspensa
      if (para < VR[1] + 74 || para > y - 16 || naPedra(x, y, 6) || naPedra(x, para, 34) || f.petalas.some(p => Math.hypot(p.x - x, p.para - para) < 74) || f.aves.some(a => Math.abs(a.x - x) < 84 && para > a.y - a.alt - 46 && para < a.y + 24) || viva.some(([[a, b], o]) => Math.abs(a - x) < 78 && para > b - hgt(o) - 84 && para < b + 14) || S.towers.some(t => t && Math.abs(SPOTS[t.spot][0] - x) < 74 && para < SPOTS[t.spot][1] + 46 && para > SPOTS[t.spot][1] - 180)) continue; k++;
      f.petalas.push({ x, y, z, para, n:ac(s, i + 2200) > .62 ? 'F0' : ac(s, i + 2200) > .16 ? 'F1' : 'G2', e:.75 + .5*ac(s, i + 2700), g:ac(s, i + 3200)*6.28, gv:(ac(s, i + 3700) - .5)*5, em:.3*ac(s, i + 4200), v, b:ac(s, i + 5200)*6 }); }
    if (n === 2) f.torres = S.towers.filter(t => t && !TT[t.type].arma && !t.ruina && !(t.obra > 0)).map((t, i) => ({ t, em:.45 + .5*ac(s, i + 300), de:ac(s, i + 320) > .5 ? 1 : -1, f:ac(s, i + 340)*4 })).map(q => ({ ...q, p:telhado(q.t, q.de), nv:nivelT(q.t), fim:null }));
    som('sumico', { vol:.35, rate:1.5 }); const canta = (nome, d, o) => som(nome, { ...o, delay:d }); canta('uira_canto', T.canto); if (V.aves > 1) { canta('uira_resposta', T.canto + 1.55); } if (n === 2) canta('uira_coro', T.canto + .5);
    f.prox = T.canto + (V.aves > 1 ? 2.95 : 1.95); f.coro = T.canto + 1.9; S.fx.push(f); }

  const update0 = update; update = dt => { update0(dt); if (S.mode === 'chance') return;
    // voltou do "continuar" com a parada correndo: o jogo limpou o efeito e o desenho antigo segue escondido; se houver monstro parado, ele canta de novo pelo tempo que falta
    if (S.uiraN != null) { if (!(S.parado > 0)) S.uiraN = null; else if (S.parado > 1.2 && S.mode !== 'lost' && S.mode !== 'won' && IMG && S.trolls.some(alive) && !S.fx.some(f => f.kind === 'uirapuru' && f.fim == null)) comeca(S.uiraN); }
    for (const o of S.trolls) { if (o.areia > 0 && IMG) { o.uiraS = o.uiraD = o.areia; o.areia = 0; o.uiraP = null; o.uiraV = 0; } else if (o.uiraS > 0) o.uiraS = Math.max(0, o.uiraS - dt); }   // N2: a sonolência no lugar da areia da ampulheta
    for (const f of S.fx) { if (f.kind !== 'uirapuru' || f.t > 90) continue; const acaba = !(S.parado > 0) || S.mode === 'lost';
      // torre que mudou no meio do canto (obra, ruína, venda, nível novo): o passarinho dela voa embora na hora
      if (f.torres) for (const q of f.torres) if (q.fim == null) { if (S.towers[q.t.spot] !== q.t || q.t.ruina || q.t.obra > 0 || nivelT(q.t) !== q.nv) q.fim = f.t; else q.p = telhado(q.t, q.de); }
      if (f.fim == null) { if (acaba) f.fim = f.t; else { if (f.t > f.prox && S.parado > 1) { som('uira_canto'); f.prox = f.t + (f.n ? 3 : 2); if (f.n) som('uira_resposta', { delay:1.5 }); } if (f.n === 2 && f.t > f.coro && S.parado > .8) { som('uira_coro'); f.coro = f.t + 1.6; }
        for (const o of S.trolls) if (f.t > T.canto + .9 && alive(o) && !f.ouve.has(o)) { const r = ac(f.s, o.d); f.ouve.set(o, { q:0, sai:f.t + .1*r, chega:f.t + T.nota, n:'N' + Math.floor(r*4), torce:r*2 - 1, f:r*6 }); }   // quem apareceu no meio do canto também ouve
        // notas que só enfeitam: saem do bico e sobem
        if (f.t > T.canto + .9 && S.parado > .5 && f.t > (f.solta ?? 0)) { f.solta = f.t + .42; const q = Math.floor(f.t*2.3) % f.aves.length; f.soltas.push({ q, t0:f.t, n:'N' + Math.floor(ac(f.s, f.t)*4), l:(ac(f.s, f.t + 9) - .3)*60, a:60 + 40*ac(f.s, f.t + 19) }); } } }
      // tempo das pétalas: caem, param com o canto, voltam a cair
      f.tempoP += dt*(f.fim == null ? 1 - vai(f.t, T.canto - .15, T.canto + .35) : 1.5*vai(f.t - f.fim, 0, .3)); if (f.fim != null && f.t - f.fim > 2.4) f.t = 100; } };

  const vivos = () => IMG ? S.fx.filter(f => f.kind === 'uirapuru' && f.t < 90) : [], some = f => f.fim == null ? 0 : f.t - f.fim;
  // ---- luz de fim de tarde só no chão: monstros, torres e notas continuam claros ----
  const chao0 = drawChaoHab; drawChaoHab = () => { const L = vivos(); for (const f of L) { const a = vai(f.t, .1, .7)*(1 - vai(some(f), 0, .5)); if (a < .01) continue; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = (PANT ? .28 : .45)*a; ctx.fillStyle = '#a08ccb'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); } chao0(); };

  // ---- a ave: chega, canta e vai embora. Devolve pose, lugar, altura do voo e lado ----
  const BATE = ['V0', 'V1', 'V2', 'V1'];
  function pose(a, t, fim, canta, voo = T.voo) { const tv = t - a.em;
    if (tv < voo) { const u = cl1(tv/voo), k = 1 - (1 - u)**1.7, longe = 520*(1 - k); return u <= 0 ? null : { n:u > .74 ? 'V3' : BATE[Math.floor(tv*17) % 4], x:a.x + a.de*longe, z:a.alt*.45 + (250*a.arco)*(1 - k)**1.3, m:-a.de, voa:true, g:-.22*(1 - u)*-a.de }; }
    const saiu = fim == null ? -1 : t - fim - a.em*.6; if (saiu > .12) { const u = saiu - .12, k = u*u*1.25 + u*.25; return u > T.volta + .5 ? null : { n:BATE[Math.floor(u*17) % 4], x:a.x + a.olha*560*k, z:a.alt*.45 + 330*k, m:a.olha, voa:true, g:-.28*a.olha }; }
    const c = tv - voo, cai = c < .16 ? Math.sin(c/.16*Math.PI)*.14 : 0; let n = 'C0', pul = 0; if (saiu < 0 && canta > 0) { const q = canta % 1.75; n = q < .18 ? 'C1' : q < .42 ? 'C2' : q < .72 ? 'C1' : q < 1.02 ? 'C2' : q < 1.46 ? 'C3' : 'C0'; pul = n === 'C0' ? 0 : .035*Math.sin(canta*19); } return { n, x:a.x, z:0, m:a.olha, sx:1 + cai - pul, sy:1 - cai + pul, g:n === 'C3' ? .05*Math.sin(canta*7)*a.olha : 0 }; }
  function ave(p, y, alt) { const e = alt/300; if (p.voa) peca(p.n, p.x, y - p.z, e, p.g, 1, e*p.m); else peca(p.n, p.x, y, e*p.sy, p.g, 1, e*p.sx*p.m); }
  const bico = a => [a.x + a.olha*a.alt*.42, a.y - a.alt*.86];
  const vezDe = (f, a, i) => f.t < T.canto + a.em ? -1 : f.t - T.canto - (i ? 1.2 : 0);   // a segunda ave responde
  function naFila(f, poe) { const fim = f.fim;
    f.aves.forEach((a, i) => { const p = pose(a, f.t, fim, vezDe(f, a, i)); if (p) poe(a.y, () => { ctx.save(); ctx.translate(p.x, a.y); Sombra.chao(ctx, a.alt*.3, p.z*1.1, 1); ctx.restore(); ave(p, a.y, a.alt); }); });
    if (f.torres) for (const q of f.torres) { const y = SPOTS[q.t.spot][1], [x, topo] = q.p, a = { x, y:0, alt:TORRE, de:q.de, em:q.em, arco:.5, olha:-q.de }, p = pose(a, f.t, q.fim == null ? fim : q.fim - q.em*.6 - .12, f.t - q.em - .5 + q.f, .5); if (p) poe(y + 10.02, () => ave(p, topo, TORRE)); }
    for (const p of f.petalas) { const t = f.tempoP, cai = p.v*t, z = p.z + 62 - cai, nasce = easeBack(cl((f.t - p.em)/.25)); if (z <= 0 || f.t < p.em) continue; const e = 19*p.e/50*nasce*sm(z/16), para = 1 - vai(f.t, T.canto, T.canto + .4) + vai(some(f), 0, .3), bal = Math.sin(t*3 + p.b);
      poe(p.y, () => { ctx.save(); ctx.translate(p.x + 13*bal, p.y); Sombra.chao(ctx, 7*p.e, z*.6, .5*nasce); ctx.restore(); peca(p.n, p.x + 13*bal, p.y - z + (para < .5 ? 1.6*Math.sin(S.time*2.2 + p.b) : 0), e, p.g + p.gv*t); }); } }

  // ---- por cima de torres e monstros, atrás das barras de vida e dos números: as notas ----
  // acima da barra de vida (a do Saci é mais alta, por causa do pulo); colado no alto da tela, ao lado da cabeça. A troca de um lugar para o outro leva .3 s de jogo
  const cabeca = o => { const [x, y] = posDes(o), c = y - topoDes(o) - (o.kind === 'saci' ? 43 : 32), em = c > VR[1] + (o.uiraC < .5 ? 42 : 34) ? 1 : 0, dt = S.time - o.uiraCT;
    if (o.uiraC == null || !(dt >= 0 && dt < .5)) o.uiraC = em; else o.uiraC += Math.max(-dt/.3, Math.min(dt/.3, em - o.uiraC)); o.uiraCT = S.time;
    const k = sm(o.uiraC), l = x + wid(o)*.5 + 22, m = y - hgt(o)*.62; return [l + (x - l)*k, m + (c - m)*k]; };
  function notas(f) { const postos = []; const saindo = 1 - vai(some(f), 0, .25);
    for (const [o, v] of f.ouve) { if (!alive(o) || f.t < v.sai) continue; const [bx, by] = bico(f.aves[v.q]), [cx, cy] = cabeca(o), u = (f.t - v.sai)/(v.chega - v.sai);
      if (u < 1) { const k = u*u*(3 - 2*u), dx = cx - bx, dy = cy - by, l = Math.hypot(dx, dy) || 1, arco = v.torce*Math.min(90, l*.34), on = Math.sin(u*Math.PI*3 + v.f)*9*Math.sin(u*Math.PI), h = 46*Math.sin(u*Math.PI), px = bx + dx*k - dy/l*(arco*Math.sin(u*Math.PI) + on), py = by + dy*k + dx/l*(arco*Math.sin(u*Math.PI) + on) - h;
        const cauda = q => { const w = u - q*.1; if (w <= 0) return; const kk = w*w*(3 - 2*w), oo = Math.sin(w*Math.PI*3 + v.f)*9*Math.sin(w*Math.PI); peca('N' + (q + 1) % 4, bx + dx*kk - dy/l*(arco*Math.sin(w*Math.PI) + oo), by + dy*kk + dx/l*(arco*Math.sin(w*Math.PI) + oo) - 46*Math.sin(w*Math.PI), .17*(1 - q*.28), .3*Math.sin(w*9), .6 - q*.2); }; cauda(2); cauda(1);
        peca(v.n, px, py, .34*Math.min(1, u/.15), .35*Math.sin(u*9 + v.f)); continue; }
      let x = cx, y = cy; for (let t = 0; t < 4 && postos.some(([a, b]) => Math.abs(a - x) < 24 && Math.abs(b - y) < 24); t++) { x = cx + (t % 2 ? -1 : 1)*13*(t + 1); y = cy - 4*t; } postos.push([x, y]);
      const c = f.t - v.chega, z = (c < .25 ? 1 + .55*Math.sin(c/.25*Math.PI) : 1)*saindo; peca(v.n, x + 3*Math.sin(S.time*2.6 + v.f), y - 4*Math.abs(Math.sin(S.time*4.2 + v.f)), .29*z, .22*Math.sin(S.time*4.2 + v.f)); }
    for (const q of f.soltas) { const u = (f.t - q.t0)/1.15; if (u <= 0 || u >= 1) continue; const [bx, by] = bico(f.aves[q.q]), m = f.aves[q.q].olha; peca(q.n, bx + m*(14 + q.l*u + 10*Math.sin(u*7)), by - q.a*u, .3*Math.min(1, u/.14)*(1 - sm((u - .6)/.4))*saindo, .3*Math.sin(u*8)); }
    // o coro nas torres
    if (f.torres) for (const q of f.torres) { const t = q.t, c = f.t - q.em - .62; if (c < 0 || q.fim != null) continue; const x = q.p[0], topo = q.p[1] - TORRE*.8; for (let i = 0; i < 2; i++) { const w = (c + q.f + i*.55)/1.1, u = w % 1; if (c < i*.55) continue; const l = -q.de; peca('N' + (Math.floor(w) + i + t.spot) % 4, x + l*(20 + 26*u) + 5*Math.sin(u*8 + i), topo - 40*u, .24*Math.min(1, u/.15)*(1 - sm((u - .6)/.4))*saindo, .3*Math.sin(u*7)); } } }
  // depois da parada (N2 e N3): uma nota roxa em cima de cada um que segue sonolento. Juntos, cada nota acha seu lugar e desliza até ele
  const VAGAS = [[0, 0], [-19, -5], [19, -5], [0, -30], [-36, 2], [36, 2], [-22, -34], [22, -34]];
  let tSono = 0; function sonos() { const postos = [], passou = S.time - tSono, desliza = passou > 0 && passou < .5 ? 1 - Math.exp(-6*passou) : passou ? 1 : 0; tSono = S.time;   // por tempo de jogo: igual em celular de 30, 60 ou 120 quadros
    for (const o of S.trolls) { if (!(o.uiraS > 0) || !alive(o)) continue; const [x, y] = cabeca(o), F = Math.min(1, (o.uiraD - o.uiraS)/T.dorme, o.uiraS/T.dorme), r = o.d0uira ??= o.d*.37;
      let v = VAGAS[0], pior = -1; for (const [i, q] of VAGAS.entries()) { const perto = postos.reduce((m, [a, b]) => Math.min(m, Math.hypot(a - x - q[0], b - y - q[1])), 1e9) + (i === o.uiraV ? 7 : 0); if (perto >= 33) { v = q; o.uiraV = i; break; } if (perto > pior) { pior = perto; v = q; } }
      postos.push([x + v[0], y + v[1]]); const p = o.uiraP ??= [...v]; p[0] += (v[0] - p[0])*desliza; p[1] += (v[1] - p[1])*desliza;
      peca('S' + Math.floor(ac(r, 5)*3), x + p[0] + 3*Math.sin(S.time*1.7 + r), y + p[1] - 5*Math.sin(S.time*2.1 + r), .33*(.6 + .4*F), .26*Math.sin(S.time*1.9 + r), F); } }

  // ---- encaixes no jogo ----
  const obst0 = drawObst; drawObst = o => { if (!o || !o.uiraPinta) return obst0(o); ctx.save(); ctx.setTransform(WT); o.uiraPinta(); ctx.restore(); };
  const ordem0 = desenhaOrdem; desenhaOrdem = () => { const L = vivos(); for (const f of L) naFila(f, (y, uiraPinta) => naOrdem(y, 0, { uiraPinta })); ordem0(); if (!IMG) return; ctx.save(); ctx.setTransform(WT); for (const f of L) notas(f); if (S.mode !== 'lost') sonos(); ctx.restore(); };
  const fx0 = drawFx; drawFx = f => { if (f.kind !== 'uirapuru') fx0(f); };
  // o véu azul, os reloginhos e a aura amarela da ampulheta não aparecem mais (só quando este efeito está em cena)
  const semAntigo = f0 => () => { if (!vivos().length && S.uiraN == null) return f0(); const p = S.parado, r = S.tempoRapido; S.parado = 0; S.tempoRapido = false; try { f0(); } finally { S.parado = p; S.tempoRapido = r; } };
  drawHabMundo = semAntigo(drawHabMundo); drawChaoHab = semAntigo(drawChaoHab);
  // o passarinho comum do telhado dá licença ao coro; ele segue no seu tempo, só não é desenhado
  const vida0 = VidaTorre.desenha, nada = () => {}; VidaTorre.desenha = (g, t) => { if (!vivos().some(f => f.torres && f.torres.some(q => q.t === t))) return vida0(g, t); const { ave, passaro } = Ambiente; Ambiente.ave = Ambiente.passaro = nada; try { vida0(g, t); } finally { Ambiente.ave = ave; Ambiente.passaro = passaro; } };
  // quem ouviu balança devagar, com o pé no chão; o sonolento balança menos
  // conta feita uma vez por quadro para cada monstro (corpo, chamas e gelo pedem a mesma); sem canto e sem sono, sai na primeira linha
  let quadroC = -1, cantos = []; function embala(o) { if (quadroC !== QUADRO_FX) { quadroC = QUADRO_FX; cantos = vivos(); } if (!cantos.length && !(o.uiraS > 0)) return null;
    if (o.uiraQM === QUADRO_FX && o.uiraWT === WT && o.uiraTM === S.time) return o.uiraM; const m = contaBalanco(o); o.uiraQM = QUADRO_FX; o.uiraTM = S.time; o.uiraWT = WT; return o.uiraM = m; }
  function contaBalanco(o) { if (!IMG || !alive(o)) return null; let k = 0, fase = 0; for (const f of cantos) { const v = f.ouve.get(o); if (v && f.t > v.chega) { k = Math.min(1, (f.t - v.chega)/.4)*(1 - vai(some(f), 0, .4)); fase = v.f; } } if (o.uiraS > 0) k = Math.max(k, .55*Math.min(1, o.uiraS/.4)); if (k < .02) return null; const [x, y] = posDes(o); return WT.translate(x, y).rotate((KIND[o.kind].chefe ? 2.2 : 5.5)*k*Math.sin(S.time*3.1 + fase)).translate(-x, -y); }
  const comBalanco = f0 => (o, g) => { const m = embala(o); if (!m) return f0(o, g); const b = WT; WT = m; try { f0(o, g); } finally { WT = b; } };
  drawEnemy = comBalanco(drawEnemy); estadoAtras = comBalanco(estadoAtras); estadoFrente = comBalanco(estadoFrente); drawFrio = comBalanco(drawFrio);
  window.__UIRAPURU = { VIS, T, pronto:() => !!IMG };
})();
