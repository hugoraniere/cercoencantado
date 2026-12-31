/* Foguetório: o poder dos rojões (id 'meteoro'). Carregado depois do index.html: fica com os rojões que o jogo sorteia e cuida da queda, da explosão e das brasas.
   Sequência: a sombra cresce no chão -> o rojão desce ganhando velocidade, com cauda de fogo e fumaça -> estouro: o fogo corre rente ao chão, terra e papelão voam,
   os monstros pulam -> labaredas soltas -> mancha no chão (N2 e N3: foguinhos separados na estrada, que apagam um a um).
   Toda a arte vem de arte/foguetorio.webp (Gemini); aqui só se move, escala, gira, troca e muda a transparência.
   A regra é a mesma do jogo: pontos sorteados, área, dano, atordoamento e brasas (equilibrio.mjs). */
(() => {
  const VIS = [   // por nível; em unidades do mundo (o troll tem 75 de altura)
    { rojao:62,  cores:[0, 0, 0],       pulo:36, gira:16, tempo:1,    po:7,  terra:4, papel:2, tranco:.24, focos:0, buque:0 },
    { rojao:62,  cores:[1, 2, 0, 1, 2], pulo:36, gira:16, tempo:.8,   po:6,  terra:2, papel:1, tranco:.24, focos:2, buque:0 },
    { rojao:150, cores:[3],             pulo:56, gira:26, tempo:1.35, po:22, terra:9, papel:4, tranco:.6,  focos:6, buque:170 }];
  const QX = [.045, .1, .19, .3, .42];   // s em que cada quadro da explosão acaba (vezes `tempo`)
  const CRESCE = [[1.45, 1.65], [.98, 1.09], [.97, 1.05], [1.02, 1.08], [1.05, 1.1]];   // tamanho no começo e no fim de cada quadro; o primeiro já nasce maior que o rojão
  const T = { brasa:5, entre:.2, marca:2.6, ceu:1.05 }, ACH = 1.3;   // entre: intervalo entre rojões do N2 (o do N1 é o do jogo); ACH: a área é uma elipse, como na conta do dano
  const sm = k => { k = Math.max(0, Math.min(1, k)); return k*k*(3 - 2*k); }, vai = (t, a, b) => sm((t - a)/(b - a)), ac = (s, i) => { const v = Math.sin(s*12.9898 + i*78.233)*43758.5453; return v - Math.floor(v); };
  const nv = () => Math.max(0, Math.min(2, habNivel('meteoro') - 1));

  // ---- arte: só é pedida com a partida liberada e por quem leva o poder. Lançou antes de chegar: vale o efeito antigo do jogo ----
  let IMG = null, J = null, pedida = false, falhas = 0;
  function carrega() { if (pedida) return; pedida = true; const P = window.__FOGUETORIO_PASTA || 'assets/fx/foguetorio/', folha = n => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = P + n; });
    Promise.all([fetch(P + 'foguetorio.json').then(r => r.json()), folha('foguetorio.webp'), folha('foguetorio2.webp')]).then(([j, im, im2]) => { J = prepara(j, im, im2); IMG = im; }).catch(() => { pedida = ++falhas > 2; }); }
  const vigia = setInterval(() => { if (IMG) return clearInterval(vigia); if (window.__FOGUETORIO_PASTA || window.__PARTIDA && lutaOk() && (HAB_LIBERADAS.includes('meteoro') || S.met.length)) carrega(); }, 400);
  // uma vez, ao carregar: os quadros que são o espelho de outro, a fumaça cinza (o tufo de poeira sem a cor) e os contornos do fogo que apaga
  let AFINA = [];
  function prepara(j, im, im2) { for (const n of j.folha2) j[n].folha = im2; for (const n in j.espelho) { j[n] = [...j[j.espelho[n]]]; j[n].vira = true; } j.X0 = j.X1; j.soltas.X0 = j.soltas.X1;
    AFINA = j.afina.map(L => { const p = new Path2D(); for (const l of L) { p.moveTo(l[0]/2, l[1]/2); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i]/2, l[i + 1]/2); p.closePath(); } return p; });
    const c = document.createElement('canvas'), D = ['d0', 'd1', 'd2'].map(n => j[n]); c.width = D.reduce((s, p) => s + p[2] + 2, 0); c.height = Math.max(...D.map(p => p[3])); const g = c.getContext('2d', { willReadFrequently:true }); let x = 0;
    D.forEach((p, i) => { for (const [a, b, w, h, dx, dy] of p[6] || [[p[0], p[1], p[2], p[3], 0, 0]]) { g.clearRect(x + dx, dy, w, h); g.drawImage(p.folha || im, a, b, w, h, x + dx, dy, w, h); } (j['f' + i] = [x, 0, p[2], p[3], p[4], p[5]]).folha = c; x += p[2] + 2; });
    const q = g.getImageData(0, 0, c.width, c.height), v = q.data; for (let i = 0; i < v.length; i += 4) { const l = (v[i] + v[i + 1] + v[i + 2])*.15 + 135; v[i] = l; v[i + 1] = l*.985; v[i + 2] = l*.96; } g.putImageData(q, 0, 0); return j; }
  // peça `n` com a âncora em (x, y); e = escala, g = giro, a = opacidade. Peça com cantos vazios vem em tiras (encaixe.py)
  function poeTiras(p, x = 0, y = 0, k = 1) { const im = p.folha || IMG; if (!p[6]) { ctx.drawImage(im, p[0], p[1], p[2], p[3], x - p[4]*k, y - p[5]*k, p[2]*k, p[3]*k); return; } for (const t of p[6]) ctx.drawImage(im, t[0], t[1], t[2], t[3], x + (t[4] - p[4])*k, y + (t[5] - p[5])*k, t[2]*k, t[3]*k); }
  function peca(n, x, y, e, g = 0, a = 1, ey = e) { const p = J[n]; if (!p || a <= .01 || !(e > 0)) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(x, y); if (g) ctx.rotate(g); ctx.scale(p.vira ? -e : e, ey); poeTiras(p); brasas(n, 1); ctx.restore(); }
  function brasas(n, k) { const L = J.soltas[n]; if (L && k > .02) for (const [q, x, y, g, c, l] of L) { if (c == null) { poeTiras(J[q], x, y, k); continue; } ctx.save(); ctx.translate(x, y); ctx.rotate(g); ctx.scale(c*k, l*k); ctx.rotate(-J.giro[q]); poeTiras(J[q]); ctx.restore(); } }   // riscos, estrelas e labaredinhas em volta do estouro: poucos desenhos, muitos lugares
  // passo `q` (0 a 5) do fogo cheio apagando: o próprio X4 dentro do contorno daquele passo, com a faixa vermelha e o contorno escuro na borda nova
  function afina(q, x, y, e) { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); brasas('X4', 1 - (q + .6)/4.4); ctx.clip(AFINA[q]); poeTiras(J.X4); ctx.lineJoin = 'round'; ctx.strokeStyle = '#e84818'; ctx.lineWidth = 15; ctx.stroke(AFINA[q]); ctx.strokeStyle = '#7a180c'; ctx.lineWidth = 4.8; ctx.stroke(AFINA[q]); ctx.restore(); }

  // ---- regra: a mesma do jogo, com os rojões guardados no efeito ----
  let EST = null, ESTM = null; function estrada() { if (EST && ESTM === TOTAL) return EST; ESTM = TOTAL; EST = []; for (let d = 0; d < TOTAL; d += 9) EST.push(at(d)); return EST; }
  const naEstrada = (x, y) => { let m = 1e9; for (const [a, b] of estrada()) m = Math.min(m, Math.hypot(a - x, (b - y)*1.2)); return m; };
  // em cima de pedra ou de água? m = meia largura do fogo. Plataforma alta conta com a borda e o paredão; a água vem do mapa (naAguaXY, no index.html)
  // muralha: tudo que fica além de onde os monstros param, no rumo da estrada
  const naMuralha = (x, y, m) => { const [a, b] = at(STOP), [c, d] = at(STOP - 24), l = Math.hypot(a - c, b - d) || 1, dx = x - a, dy = y - b; return Math.hypot(dx, dy) < 260 && (dx*(a - c) + dy*(b - d))/l > -8 - m*.6; };
  const naPedra = (x, y, m = 0) => naMuralha(x, y, m) || naAguaXY(x, y) || naAguaXY(x - m*.5, y) || naAguaXY(x + m*.5, y) || SPOTS.some(([a, b], i) => { if (ARMA_SPOT[i]) return false; const alta = ALTO.has(i); return Math.hypot((x - a)/((alta ? 98 : 62) + m), (y - b - (alta ? 22 : 0))/((alta ? 62 : 38) + m*.5)) < 1; });
  // lugares dos foguinhos: espalhados na área, de preferência na estrada, nunca em cima de plataforma nem encostados uns nos outros (`ja`: os das quedas anteriores)
  function lugares(x, y, r, n, s, ja, gigante) { const L = [], longe = (px, py, Q) => Q.reduce((k, q) => Math.min(k, Math.hypot(q[0] - px, (q[1] - py)*1.5)), 1e9);
    if (gigante && !naPedra(x - r*.2, y + r*.08, 30)) L.push([x - r*.2, y + r*.08]);
    for (let i = L.length; i < n; i++) { if (gigante && i > 3 && L[i - 3]) { const [a, b] = L[i - 3], l = ac(s, i) < .5 ? -1 : 1, q = [a + l*(24 + 8*ac(s, i + 5)), b + 7]; if (!naPedra(q[0], q[1], 12)) L.push(q); continue; }
      let b = null, bv = 1e9; for (let t = 0; t < 30; t++) { const a = ac(s, i*31 + t)*6.283, d = Math.sqrt(ac(s, i*17 + t + 400))*r*(gigante ? .7 : 1), px = x + Math.cos(a)*d, py = y + Math.sin(a)*d/ACH; if (naPedra(px, py, i ? 14 : 34)) continue;
        const perto = Math.min(longe(px, py, L), longe(px, py, ja)), min = gigante ? 36 : 58, v = Math.max(0, naEstrada(px, py) - 26)*3 + (perto < min ? 200 : Math.max(0, min*1.5 - perto)); if (v < bv) { bv = v; b = [px, py]; } }
      if (b && bv < 130) L.push(b); } return L; }
  // labaredas que sobram do estouro: 3 ou 4 no N3, 2 nos outros. Lugar, tamanho, desenho e tempo sorteados; nunca em espelho uma da outra nem em cima de pedra
  function sobras(m, R, s) { const L = [], n = m.gigante ? 3 + (ac(s, 300) > .5) : 2, e0 = R/J.meia[2]*1.08; for (let t = 0; t < 200 && L.length < n; t++) { const a = ac(s, 1000 + t)*6.283, d = R*(.3 + .3*ac(s, 2000 + t)), dx = Math.cos(a)*d, dy = Math.sin(a)*d/1.75, e = e0*(.5 + .45*ac(s, 3000 + t))*(t > 90 ? .7 : 1); if (naPedra(m.x + dx, m.y + dy, 70*e)) continue;
      if (L.some(q => Math.hypot(q.dx - dx, (q.dy - dy)*ACH) < R*(t > 90 ? .26 : .38) || Math.abs(q.dx + dx) < R*.2 && (Math.abs(q.dy - dy) < R*.18 || Math.abs(q.dy + dy) < R*.18))) continue;
      const lado = dx < 0 ? ['L0', 'L5', 'L3'] : ['L1', 'L4', 'L2'], livre = lado.filter(n => !L.some(q => q.n === n)), nome = livre.length ? livre[Math.floor(ac(s, 4000 + t)*livre.length)] : lado[0]; L.push({ n:nome, dx, dy, e, fica:.08 + .5*ac(s, 5000 + t), some:.2 + .2*ac(s, 6000 + t) }); } return L; }
  // onde os buquês do céu abrem: lugar sorteado, sem cobrir torre com quem atira nela, muralha nem monstro (nem onde ele vai estar). Sem lugar para o grande, tenta menor; sem lugar nenhum, não abre
  function abre(m, V, s) { const L = [], gente = S.trolls.filter(alive).flatMap(o => { const h = hgt(o), [a, b] = onde(o), p = o.fora || o.state !== 'walk' ? [a, b] : at(Math.min(STOP, o.d + o.speed*.9)); return [[a, b, h, wid(o)], [p[0], p[1], h, wid(o)]]; });
    const livre = (x, y, r) => y - r > VR[1] + 6 && x - r > VR[0] && x + r < VR[2] && !naMuralha(x, y, r + 40) && !S.towers.some(t => { if (!t) return false; const [a, b] = SPOTS[t.spot]; return Math.abs(x - a) < 58 + r && y > b - 190 - r && y < b + 20 + r; })
      && !gente.some(([a, b, h, l]) => Math.abs(x - a) < l*.5 + 12 + r && y > b - h - (Math.hypot(a - m.x, b - m.y) < m.r*2 ? 60 : 18) - r && y < b + 8 + r) && !L.some(q => Math.hypot(q.x - x, q.y - y) < q.r + r*.7);
    for (const [q, k0, k1, at] of [[0, 1, .6, .1], [1, .42, .3, .26], [2, .46, .3, .38]]) for (let t = 0; t < 90; t++) { const k = k0 + (k1 - k0)*Math.floor(t/30)/2, r = V.buque*k*.5, x = m.x + (ac(s, 700 + q*97 + t) - .5)*(q ? 560 : 420), y = m.y - 120 - 200*ac(s, 1300 + q*89 + t); if (livre(x, y, r)) { L.push({ x, y, r, k, at }); break; } }
    return L; }
  function pega(n, x, y, raio, desafio) { const L = S.met; S.met = []; if (!L.length) return;
    const f = { kind:'foguetorio', x, y, r:raio, n, t:0, seed:Math.random()*99, desafio, mets:L.map((m, i) => ({ ...m, i, quando:m.dur + (n === 1 && !desafio ? i*T.entre : -m.t), cor:desafio ? i % 3 : VIS[n].cores[i % VIS[n].cores.length] })) };
    f.fim = Math.max(...f.mets.map(m => m.quando + (m.brasa ? T.brasa : T.marca))) + .4; S.zonaMet = null; S.fx.push(f); }
  const lancar0 = lancar; lancar = (k, x, y) => { const ok = lancar0(k, x, y); if (ok && k === 'meteoro' && IMG) pega(nv(), x, y, HAB.meteoro.area, false); return ok; };
  FXT.foguetorio = 99;   // quem encerra é o próprio efeito

  function cai(f, m) { m.caiu = f.t; const V = VIS[f.n]; SFX.play(m.i % 2 ? 'explosao' : 'meteoro_cai', { vol:m.gigante ? 1.3 : 1, rate:m.gigante ? .72 : 1 + .06*(m.i % 3) }); if (m.gigante) SFX.play('explosao', { delay:.05, rate:.58, vol:1.5 });
    S.shake = Math.max(S.shake, m.gigante ? V.tranco : f.n === 1 ? .18 : V.tranco); arranca(m.x, m.y, m.r + 10);
    if (m.gigante) for (const o of S.trolls) { if (!alive(o) || KIND[o.kind].voa || KIND[o.kind].chefe) continue; const [ox, oy] = onde(o); if (Math.hypot(ox - m.x, (oy - m.y)*ACH) <= m.r*1.9) { o.preso = Math.max(o.preso || 0, m.choque); o.fogTonto = S.time + m.choque; joga(o, m, V, Math.hypot(ox - m.x, (oy - m.y)*ACH)/(m.r*1.9)); } }
    const novos = []; for (const o of S.trolls) { if (!alive(o)) continue; const [x, y] = onde(o), d = Math.hypot(x - m.x, (y - m.y)*ACH); if (d > m.r + 10) continue; if (!m.gigante) joga(o, m, V, d/(m.r + 10)*.6);
      const antes = new Set(S.fx); o.burn = 1; o.fogQ = S.time; S.golpeDe = 'meteoro'; caindo = true; try { hurt(o, m.dmg, x, y - hgt(o)*.45); } finally { caindo = false; S.golpeDe = null; } for (const e of S.fx) if (e.kind === 'dano' && !antes.has(e)) novos.push(e); }
    junta(novos);
    if (m.torres) for (const t of S.towers) if (t && !t.ruina && !TT[t.type].arma && Math.hypot(SPOTS[t.spot][0] - m.x, (SPOTS[t.spot][1] - m.y)*ACH) <= m.r + 24) queimaTorre(t, 34);   // o do desafio machuca torres também
    const s = f.seed + m.i*7.3; m.s = s; m.vira = ac(s, 1) > .5; m.sobras = sobras(m, m.r + 10, s); m.ceu = V.buque && !f.desafio ? abre(m, V, s) : [];
    m.pos = Array.from({ length:V.po }, (_, i) => ({ a:(i + .5*ac(s, i))/V.po*6.283, d:.75 + .35*ac(s, i + 20), t:.6 + .5*ac(s, i + 40), k:i % 3, at:.05*ac(s, i + 60) }));
    m.voam = [...Array.from({ length:V.terra }, (_, i) => ['T' + (i % 6), i]), ...Array.from({ length:V.papel }, (_, i) => ['P' + (i % 4), i + 30])].map(([n, i]) => ({ n, a:ac(s, i + 80)*6.283, v:.75 + .55*ac(s, i + 90), h:.45 + .6*ac(s, i + 100), at:.03 + .11*ac(s, i + 120), e:.6 + .75*ac(s, i + 170), g:(ac(s, i + 110) - .5)*22 }));
    if (m.brasa) { const ja = f.mets.flatMap(q => q.focos || []).map(q => [q.x, q.y]); m.focos = lugares(m.x, m.y, m.r*.95, V.focos, s, ja, m.gigante).map(([x, y], i) => ({ x, y, grande:m.gigante ? i < 2 : i === 0 && m.i !== 2, e:m.gigante ? [1.25, 1.05, 1.45, 1.3, .8, .7][i] : [[1.15, .8], [.75, 1.25], [1.7, .65], [.95, .7], [1.3, 1]][m.i % 5][i], nasce:.22 + .3*ac(s, i + 140), morre:T.brasa*(.6 + .4*((i*.618 + ac(s, 9)) % 1)), f:ac(s, i + 150)*4 })); } }
  // golpe em grupo: um número por lugar, somado, para não formar pilha
  function junta(L) { const fica = []; for (const e of L.sort((a, b) => b.y - a.y)) { const p = fica.find(o => Math.abs(o.x - e.x) < 62*HUD.s && Math.abs(o.y - e.y) < 40*HUD.s); if (p) { p.v += e.v; S.fx.splice(S.fx.indexOf(e), 1); } else fica.push(e); } separa(fica); }
  // número por cima de outro sobe até achar lugar
  function separa(L) { const todos = S.fx.filter(e => e.kind === 'dano' && e.t < .7), alto = e => e.y - 26*ease(cl(e.t/.48)); L.sort((a, b) => b.y - a.y); for (const e of L) for (let i = 0; i < 8; i++) { if (!todos.some(o => o !== e && Math.abs(o.x - e.x) < 58*HUD.s && Math.abs(alto(o) - alto(e)) < 27*HUD.s && (!L.includes(o) || L.indexOf(o) < L.indexOf(e)))) break; const y = Math.max(VR[1] + 50, e.y - 26*HUD.s); if (y === e.y) break; e.y = y; } }
  // brasas: mesmo dano e mesmo compasso da poça antiga (a cada 0,5 s). O número sai pequeno, somado de 1 em 1 s, sem engordar o do estouro
  let calado = null, caindo = false; const numero0 = numero; numero = (tr, v, k) => { if (!calado) { const u = S.fx.at(-1); numero0(tr, v, k); const e = S.fx.at(-1); if (!caindo && e !== u && e.kind === 'dano' && S.fx.some(f => f.kind === 'foguetorio')) separa([e]); return; } tr.brasaV = (tr.brasaV || 0) + v; };
  function queima(m, dt) { if ((m.tick = (m.tick ?? 0) - dt) > 0) return; m.tick = .5; m.vez = (m.vez || 0) + 1; const novos = []; for (const o of S.trolls) { if (!alive(o) || KIND[o.kind].voa) continue; const [x, y] = onde(o); if (Math.hypot(x - m.x, (y - m.y)*ACH) > m.r*.95) continue;
      calado = o; try { hurt(o, m.brasa, x, y - hgt(o)*.45, 'oleo'); } finally { calado = null; } o.naBrasa = S.time;
      if (o.brasaV && m.vez > 2 && S.time - (o.brasaT ?? -9) > .95 && !S.fx.some(e => e.kind === 'dano' && e.tr === o)) { o.brasaT = S.time; const e = { kind:'dano', tr:null, x:x + 10, y:y - hgt(o) - 14, v:o.brasaV, k:.9, t:.12, brasa:true }; o.brasaV = 0; const v = S.fx.find(d => d.brasa && d.t < .5 && Math.abs(d.x - e.x) < 70*HUD.s && Math.abs(d.y - e.y) < 70*HUD.s); if (v) { v.v += e.v; v.t = .12; } else { S.fx.push(e); novos.push(e); } } }
    junta(novos);
    if (m.vez % 3 === 1) SFX.play('fogo', { gap:.6, vol:.45 }); }
  function joga(o, m, V, d) { if (KIND[o.kind].voa || o.fora && Bichos.F && Bichos.F.fora(o)) return; const [x] = onde(o); if (KIND[o.kind].chefe) { o.fogB = S.time; return; } if (o.fogP && S.time - o.fogP.t0 < o.fogP.dur*.6) return;
    const alto = V.pulo*(1 - .55*Math.min(1, d)); o.fogP = { t0:S.time, dur:.2 + Math.sqrt(alto)*.052, alto, lado:x >= m.x ? 1 : -1, gira:V.gira*(1 - .4*d) }; }

  const update0 = update; update = dt => { update0(dt); if (S.met.length && IMG && S.met.some(m => m.torres)) pega(0, S.met[0].x, S.met[0].y, S.met[0].r, true);   // desafio Chuva de meteoros
    for (const f of [...S.fx]) { if (f.kind !== 'foguetorio' || f.t > 90) continue; for (const m of f.mets) { if (m.caiu == null) { if (f.t >= m.quando) cai(f, m); } else if (m.brasa && f.t - m.caiu < T.brasa) queima(m, dt); } if (f.t > f.fim) f.t = 100; } };

  // recorta o chão: nada do que for desenhado depois aparece em cima de plataforma perto de (x, y) (em cima da água quem recorta é chaoFirme, do index.html). Uma de cada vez, porque duas pedras altas podem se encostar
  function semPedra(x, y, raio) { SPOTS.forEach(([a, b], i) => { if (ARMA_SPOT[i] || Math.hypot(a - x, b - y) > raio + 110) return; const alta = ALTO.has(i); ctx.beginPath(); ctx.rect(-9999, -9999, 20000, 20000); ctx.moveTo(a + (alta ? 98 : 64), b + (alta ? 22 : 2)); ctx.ellipse(a, b + (alta ? 22 : 2), alta ? 98 : 64, alta ? 62 : 41, 0, 0, 7); ctx.clip('evenodd'); }); }
  // quanto da mancha (meia largura m) cai em chão firme, de 0 a 1: rojão que caiu na água não deixa só uma lasca de mancha solta na margem
  function secura(x, y, m) { let n = 0; for (let i = 0; i < 24; i++) { const a = i*2.4, d = m*Math.sqrt((i + .5)/24); if (!naAguaXY(x + Math.cos(a)*d, y + Math.sin(a)*d*.45)) n++; } return n/24; }
  // ---- desenho no chão: marca da área, sombra do rojão, manchas ----
  const vivos = () => S.fx.filter(f => f.kind === 'foguetorio' && f.t < 90 && IMG);
  function chao(f) { const V = VIS[f.n], fimA = Math.max(...f.mets.map(m => m.quando)), a = Math.min(1, f.t/.15)*(1 - vai(f.t, fimA - .1, fimA + .2)), r = f.mets[0].gigante ? f.mets[0].r + 10 : f.r;
    // marca da área (sinal de interface, como o anel da mira): some onde há plataforma
    if (a > .01 && !f.desafio) { ctx.save(); ctx.beginPath(); ctx.rect(-9999, -9999, 20000, 20000); SPOTS.forEach(([x, y], i) => { const er = ARMA_SPOT[i] ? [26, 15, -8] : [66, 40, 0]; ctx.moveTo(x + er[0], y + er[2]); ctx.ellipse(x, y + er[2], er[0], er[1], 0, 0, 7); }); ctx.clip('evenodd');
      ctx.beginPath(); ctx.ellipse(f.x, f.y, r, r/ACH, 0, 0, 7); ctx.globalAlpha = .12*a; ctx.fillStyle = '#ff3a12'; ctx.fill(); ctx.globalAlpha = .5*a; ctx.strokeStyle = '#3a0c04'; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = a; ctx.setLineDash([11, 8]); ctx.lineDashOffset = -f.t*30; ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore(); }
    for (const m of f.mets) { if (m.caiu == null) { const u = 1 - (m.quando - f.t)/m.dur; if (u > 0) { ctx.save(); ctx.translate(m.x, m.y); Sombra.chao(ctx, m.r*(m.gigante ? .42 : .4)*(.45 + .55*u), 60*(1 - u*u), .5 + .9*u); ctx.restore(); } continue; }
      const t = f.t - m.caiu, dura = m.brasa ? T.brasa : T.marca, w = m.r*(m.gigante ? 1.5 : 1.35), al = (m.seca ??= secura(m.x, m.y, w/2) > .3)*vai(t, .02, .1)*(1 - vai(t, dura - .8, dura)); ctx.save(); semPedra(m.x, m.y, m.r*1.5); chaoFirme(m.x, m.y, m.r*1.5); peca(m.gigante ? 'M2' : 'M' + m.i % 2, m.x, m.y + 2, w/J[m.gigante ? 'M2' : 'M' + m.i % 2][2]*(.7 + .3*vai(t, 0, .12)), 0, al*(m.gigante ? .95 : .8));
      if (m.seca) for (const l of m.sobras) peca('M1', m.x + l.dx, m.y + l.dy, J[l.n][2]*l.e*1.15/J.M1[2], 0, .6*vai(t, .04, .16)*(1 - vai(t, dura - .8, dura)));   // cada labareda solta queima o chão embaixo dela
      if (m.focos) for (const q of m.focos) peca('M1', q.x, q.y + 1, (q.grande ? 58 : 32)*q.e/J.M1[2], 0, .55*vai(t, q.nasce, q.nasce + .2)*(1 - vai(t, dura - .7, dura))); ctx.restore(); } }

  // ---- na fila de profundidade: fogo, poeira, terra e foguinhos entre os monstros ----
  function virado(m, f) { ctx.save(); if (m.vira) { ctx.translate(2*m.x, 0); ctx.scale(-1, 1); } f(); ctx.restore(); }   // metade dos estouros sai virada
  const quadro = (t, k) => QX.findIndex(v => t < v*k);
  function naFila(f, poe) { const V = VIS[f.n];
    for (const m of f.mets) { if (m.caiu == null) continue; const t = f.t - m.caiu, R = m.r + 10, i = quadro(t, V.tempo);
      if (i >= 0) { const e0 = R/J.meia[2], de = i ? QX[i - 1]*V.tempo : 0, k = (t - de)/(QX[i]*V.tempo - de), [ea, eb] = CRESCE[i], e = e0*(ea + (eb - ea)*k);   // dentro de cada quadro o fogo continua crescendo
        poe(m.y + R*.26, () => virado(m, () => peca('X' + i, m.x, m.y, e, 0, 1, i ? e : e*1.3))); }   // o primeiro instante é o mesmo desenho do segundo, mais alto
      // o fogo cheio afina até sumir; com ele já estão as labaredas soltas, que depois encolhem até a base, cada uma na sua vez
      const t5 = t - QX[4]*V.tempo, rasga = t5/(.24*V.tempo);
      if (t5 > 0) m.sobras.forEach((l, q) => { const k = 1 - sm((t5 - l.fica*V.tempo)/l.some); if (k <= .02) return; const x = m.x + l.dx, y = m.y + l.dy, viva = 1 + .07*Math.sin(S.time*17 + q*2.4);
        poe(y, () => peca(l.n, x, y, l.e*(.35 + .65*k), .07*Math.sin(S.time*12 + q*1.7), 1, l.e*k*viva)); });
      if (rasga > 0 && rasga < 1) { const q = Math.min(5, Math.floor(rasga*6)), e = R/J.meia[2]*(1.1 + .03*rasga); poe(m.y + R*.26, () => virado(m, () => afina(q, m.x, m.y, e))); }   // o fogo cheio afina por dentro, cada língua no seu tempo
      // poeira: tufos translúcidos que correm rente ao chão; no N3 a roda vai até onde o estouro atordoa
      const D = m.gigante ? m.r*1.9 : R*1.12, dur = m.gigante ? .85 : .6; for (const p of m.pos) { const u = (t - p.at - .05)/dur; if (u <= 0 || u >= 1) continue; const g = 1 - (1 - u)**2.4, d = D*p.d*(.3 + .7*g)*(m.gigante ? .92 : 1), x = m.x + Math.cos(p.a)*d, y = m.y + Math.sin(p.a)*d/ACH, w = (m.gigante ? 62 : 38)*p.t*(.45 + .75*g);
        poe(y, () => peca('d' + p.k, x, y - w*.28 - 8*u, w/J['d' + p.k][2], p.a + u, .72*Math.min(1, u/.08)*(1 - sm((u - .35)/.65)))); }
      // fumaça de pólvora sobe de onde foi o fogo
      const nf = m.gigante ? 4 : f.n === 1 && m.i < f.mets.length - 1 ? 0 : 3; for (let q = 0; q < nf; q++) { const u = (t - .26*V.tempo - q*.05)/(m.gigante ? 1.25 : .85); if (u <= 0 || u >= 1) continue; const lx = (ac(m.s, q + 200) - .5)*R*1.3, w = (m.gigante ? 74 : 44)*(.6 + .8*u)*(.8 + .4*ac(m.s, q + 210)), y = m.y + (ac(m.s, q + 220) - .5)*R*.5; poe(y, () => peca('f' + q % 3, m.x + lx*(1 + .3*u), y - 12 - (m.gigante ? 135 : 60)*(1 - (1 - u)**1.6), w/J['f' + q % 3][2], q + u*.8, .45*Math.min(1, u/.15)*(1 - sm((u - .3)/.7)))); }
      // torrões e papelão em arco; caem, quicam uma vez e somem encolhendo
      for (const v of m.voam) { const tv = t - v.at, T1 = .4 + .22*v.h, u = tv/T1; if (tv <= 0 || tv > .85) continue; const q = u < 1 ? u : 1 + .16*sm((u - 1)*1.6), x = m.x + Math.cos(v.a)*R*1.15*v.v*q, y = m.y + Math.sin(v.a)*R*1.15*v.v*q/ACH, h = u < 1 ? 4*u*(1 - u)*(m.gigante ? 78 : 62)*v.h : Math.max(0, Math.sin(Math.min(1, (u - 1)*2.6)*Math.PI))*9, z = Math.min(1, tv/.06)*(1 - vai(tv, T1, T1 + .14)), e = (v.n[0] === 'P' ? (m.gigante ? .36 : .25) : (m.gigante ? .4 : .22)*v.e)*z; poe(y, () => peca(v.n, x, y - h - 4, e, v.g*Math.min(tv, T1))); }
      if (m.focos) for (const q of m.focos) { const z = Math.min(easeBack(cl((t - q.nasce)/.22)), 1 - sm((t - q.morre + .45)/.45)); if (t < q.nasce || z <= .02) continue; const qd = Math.floor(S.time*9 + q.f + q.x) % 4, n = (q.grande ? 'G' : 'g') + qd, w = (q.grande ? 50 : 24)*q.e; poe(q.y, () => peca(n, q.x, q.y + 3, w/J[(q.grande ? 'G' : 'g') + 0][2]*(.8 + .2*z), 0, 1, w/J[(q.grande ? 'G' : 'g') + 0][2]*z*(1 + .06*Math.sin(S.time*11 + q.f)))); } } }

  // ---- fogos do céu do N3: na frente de torres e monstros, atrás das barras de vida e dos números. Sem espaço no alto, ficam de fora ----
  function ceu(f) { const V = VIS[f.n]; if (!V.buque || f.desafio) return;
    for (const m of f.mets) { if (m.caiu == null) continue; const t = f.t - m.caiu; for (const { x, y, k, at } of m.ceu) { const u = (t - at)/.85; if (u <= 0 || u >= 1) continue; const g = 1 - (1 - u)**3, w = V.buque*k*(.16 + .84*g);
        peca('B', x, y + 10*u*u, w/J.B[2], (x - m.x)/900, 1 - sm((u - .55)/.45)); if (u < .4) peca('E0', x, y, w*.45/J.E0[2], u*2, 1 - u/.4); } } }

  // ---- por cima de tudo: rojões no ar, clarão e buquê ----
  function cima(f) { const V = VIS[f.n];
    for (const m of f.mets) { const w = m.gigante ? V.rojao : V.rojao*(.92 + .16*ac(f.seed, m.i)), n = 'R' + m.cor, e = w/J[n][3];
      if (m.caiu == null) { const u = 1 - (m.quando - f.t)/m.dur; if (u <= 0) continue; const alt = Math.max(m.y - VR[1] + w + 20, 300), lado = .3 + .08*(ac(f.seed, m.i + 5) - .5), pos = v => { const k = Math.max(0, v)**(m.gigante ? 2.1 : 1.9); return [m.x + alt*lado*(1 - k), m.y - alt*(1 - k)]; }, g = Math.atan(lado), [x, y] = pos(u);
        // fumaça que fica no caminho
        const N = m.gigante ? 16 : 9; for (let i = 1; i <= N; i++) { const uu = u - i*(m.gigante ? .022 : .03); if (uu <= .05) break; const [a, b] = pos(uu), q = i/N; peca('f' + i % 3, a + lado*w*.6 + (ac(m.i, i) - .5)*8*q, b - w*.62, (m.gigante ? 54 : 32)*(.5 + .75*q)/J['f' + i % 3][2], i, .85*(1 - q)); }
        ctx.save(); ctx.translate(x, y); ctx.rotate(g + .03*Math.sin(f.t*40)); const c = 'C' + Math.floor(f.t*18 + m.i) % 4, lc = w*(m.gigante ? .5 : .46); peca(c, 0, -w*(m.gigante ? .8 : .76), lc/J[c][2], 0, 1, lc/J[c][2]*(1 + .5*u + .1*Math.sin(f.t*47))); peca(n, 0, 0, e); ctx.restore(); continue; }
    } }

  // ---- encaixes no jogo ----
  const chao0 = drawChaoHab; drawChaoHab = () => { chao0(); for (const f of vivos()) { ctx.save(); ctx.setTransform(WT); chao(f); ctx.restore(); } };
  // a fila do jogo desenha pedra pelo número da vaga; aqui entra um objeto com o próprio desenho
  const obst0 = drawObst; drawObst = o => { if (!o || !o.fogPinta) return obst0(o); ctx.save(); ctx.setTransform(WT); o.fogPinta(); ctx.restore(); };
  const ordem0 = desenhaOrdem; desenhaOrdem = () => { const L = vivos(); if (!L.length) return ordem0();
    for (let i = 0; i < ordN; i++) if (ORDEM[i].tipo === 22) ORDEM[i].y = SPOTS[ORDEM[i].o.spot][1] + 10.01;   // com o fogo aceso, as estrelas da torre entram na fila logo depois da própria torre: o que cobre uma cobre a outra
    for (const f of L) naFila(f, (y, fogPinta) => naOrdem(y, 0, { fogPinta })); ordem0(); ctx.save(); ctx.setTransform(WT); for (const f of L) ceu(f); ctx.restore(); };
  const fx0 = drawFx; drawFx = f => { if (f.kind !== 'foguetorio') fx0(f); };
  // o rojão passa por cima de torres, monstros e barras, e por baixo dos números de dano (que o jogo desenha logo depois desta função)
  const seres0 = drawCeuSeres; drawCeuSeres = () => { seres0(); for (const f of vivos()) { ctx.save(); ctx.setTransform(WT); cima(f); ctx.restore(); } };
  // atingido: pula, gira no ar e amassa ao cair, com a sombra no chão; chefão só treme
  const alturaPulo = tr => { const p = tr.fogP; if (!p) return 0; const u = (S.time - p.t0)/p.dur; return u > 0 && u < 1 ? 4*u*(1 - u)*p.alto : 0; };
  let girado = false, base0 = null; const corpo0 = corpoMonstro; corpoMonstro = (tr, g) => { corpo0(tr, g); if (!girado || !celN) return; const k = claro(tr), c = k && CELULAS.slice(0, celN).find(c => c.tr === tr); celN = 0; if (!c) return;   // o clarão do golpe acompanha o corpo girado
    const n = c.n/c.q, a = k*(g ?? 1); ctx.save(); ctx.setTransform(WT.multiply(new DOMMatrix([base0.a, 0, 0, base0.d, c.e, c.f]).inverse()));
    for (const [modo, forca] of quasePreto(tr) ? CLARAO.modosPreto : CLARAO.modos) { ctx.globalCompositeOperation = modo; ctx.globalAlpha = forca*a; ctx.drawImage(telaClaro, c.x, c.y, c.n, c.n, c.bx, c.by, n, n); } ctx.restore(); };
  // onde o corpo está agora: matriz do pulo, do amassado, do tranco do chefão ou do balanço de tonto (null = parado)
  // conta feita uma vez por quadro para cada monstro (corpo, chamas e gelo pedem a mesma); quem não foi atingido sai na primeira linha
  function corpo(tr) { if (tr.fogP == null && tr.fogB == null && tr.fogTonto == null) return null; if (tr.fogQM === QUADRO_FX && tr.fogWT === WT && tr.fogTM === S.time) return tr.fogM; const m = contaCorpo(tr); tr.fogQM = QUADRO_FX; tr.fogTM = S.time; tr.fogWT = WT; return tr.fogM = m; }
  function contaCorpo(tr) { if (!alive(tr)) return null; const p = tr.fogP, q = p ? S.time - p.t0 : 9, b = WT; if (tr.fogB != null && S.time - tr.fogB < .35) return b.translate(2.6*Math.sin(S.time*70)*(1 - (S.time - tr.fogB)/.35), 0);
    if (!(p && q < p.dur + .2) && !(tr.fogTonto > S.time)) return null; const [x, y] = posDes(tr), h = hgt(tr); if (p && q < p.dur) return b.translate(x + p.lado*p.alto*.3*Math.sin(Math.PI*q/p.dur), y - alturaPulo(tr) - h*.45).rotate(p.lado*Math.sin(Math.PI*q/p.dur)*p.gira).translate(-x, -y + h*.45);
    if (p && q < p.dur + .2) { const u = (q - p.dur)/.2, k = Math.sin(Math.PI*u)*(1 - u)*Math.min(1, p.alto/26); return b.translate(x, y).scale(1 + .2*k, 1 - .26*k).translate(-x, -y); }
    if (tr.fogTonto > S.time && tr.preso > 0) return b.translate(x, y).rotate(5*Math.sin(S.time*9 + x)*Math.min(1, (tr.fogTonto - S.time)*4)).translate(-x, -y); return null; }
  const en0 = drawEnemy; drawEnemy = (tr, g) => { const m = corpo(tr); if (!m) return en0(tr, g); const b = WT, [x, y] = posDes(tr), h = hgt(tr), p = tr.fogP, q = p ? S.time - p.t0 : 9, alt = alturaPulo(tr); let mudo = null;
    if (alt) { ctx.save(); ctx.setTransform(WT); ctx.translate(x, y); Sombra.chao(ctx, h*.3, alt, 1); ctx.restore(); mudo = Sombra.muda(true); }
    const cels = celN; WT = m; girado = true; base0 = b; try { en0(tr, g); } finally { WT = b; girado = false; celN = cels; if (mudo !== null) Sombra.muda(mudo); }
    ctx.save(); ctx.setTransform(WT);
    if (q > (p ? p.dur : 9) && q < p.dur + .2 && p.alto > 24) { const u = (q - p.dur)/.2; for (const s of [-1, 1]) peca('d0', x + s*(14 + 16*u), y - 6*u, 24*(.6 + .6*u)/J.d0[2], s*u, .7*(1 - u)); }
    ctx.restore(); };
  // a chama do corpo acompanha o pulo e só pega depois que o monstro já saiu do chão
  // PRESA: no jogo com a chama presa ao corpo (corpos.js), ela já deixa o rosto livre e já baixa sozinha; ali só acompanha o pulo
  const PRESA = typeof corpoDe === 'function';
  const naChama = f0 => tr => { const p = tr.fogP, b0 = tr.burn; if (p && b0 > 0 && S.time - p.t0 < .13) { tr.burn = 0; try { veste(f0, tr); } finally { tr.burn = b0; } } else veste(f0, tr); };
  const veste = (f0, tr) => { const q = !PRESA && tr.burn > 0 && !(tr.venT > 0) && S.time - tr.fogQ < 1.05, m = corpo(tr); if (!m && !q) return f0(tr); const b = WT; WT = m || b; if (q) { const [x, y] = onde(tr), k = .74*sm(tr.burn/(.28 + .2*ac(tr.fogR ??= Math.random()*9, 1))); if (k < .03) { WT = b; return; } WT = WT.translate(x, y).scale(.6 + .4*k, k).translate(-x, -y); } try { f0(tr); } finally { WT = b; } };
  estadoAtras = naChama(estadoAtras); estadoFrente = naChama(estadoFrente);
  // tonto: três estrelas giram acima da barra de vida, do fim do pulo até passar o atordoamento
  let ESTRELAS = [], quadroE = -1;   // monstros colados dividem o mesmo giro, para as estrelas não virarem uma pilha
  function estrelas(tr) { const p = tr.fogP, resta = Math.min(tr.fogTonto - S.time, tr.preso); if (!(resta > 0) || !alive(tr) || S.mode === 'lost') return; const q = p ? S.time - p.t0 - p.dur*.72 : 1, k = Math.min(easeBack(cl(q/.18)), resta/.15); if (q <= 0 || k <= .02) return;
    const [x, y] = posDes(tr), cy = Math.max(VR[1] + 40, y - alturaPulo(tr) - topoDes(tr) - (tr.escudo > 0 ? 34 : tr.kind === 'saci' ? 36 : 25)); if (quadroE !== QUADRO_FX) { quadroE = QUADRO_FX; ESTRELAS = []; } if (ESTRELAS.some(([a, b]) => Math.abs(a - x) < 34 && Math.abs(b - cy) < 26)) return; ESTRELAS.push([x, cy]); ctx.save(); ctx.setTransform(WT); for (const i of [0, 1, 2].sort((a, b) => Math.sin(S.time*5 + a*2.094) - Math.sin(S.time*5 + b*2.094))) { const a = S.time*5 + i*2.094, f = Math.sin(a); const im = IM.ui_estrela, X = x + Math.cos(a)*22, Y = cy + f*6, w = (19 + 3*f)*k; if (!im || !im.width) { peca('E0', X, Y, w*1.5/J.E0[2]); continue; } ctx.save(); ctx.translate(X, Y); ctx.rotate(.3*Math.sin(S.time*4 + i*2)); ctx.drawImage(im, -w/2, -w*im.height/im.width/2, w, w*im.height/im.width); ctx.restore(); } ctx.restore(); }
  const bar0 = drawBar; drawBar = tr => { barra(tr); if (tr.fogTonto > S.time && IMG) estrelas(tr); }; const barra = tr => { const d = alturaPulo(tr); if (!d) return bar0(tr); const b = WT; WT = b.translate(0, -d); try { bar0(tr); } finally { WT = b; } };
  window.__FOGUETORIO = { VIS, T, pronto:() => !!IMG, peca:n => J[n], desenha:(g, n, x, y, e) => { const c = ctx; ctx = g; try { peca(n, x, y, e); } finally { ctx = c; } } };
})();
