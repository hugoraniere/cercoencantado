// Caipora nível 1 (docs/elenco-por-cenario.md: "cura os bichos", no lugar do curandeiro), no Campo. Quando e quantos vêm: QUEM_VEM, em bichos.js.
// Menino pequeno que protege os bichos da mata. Um por onda, no meio da tropa: bate o cajado no chão e cura quem está em volta.
// A arte vem de frentes/caipora/originais e a folha sai do recorta.py de lá. O código só move as peças: corpo com o cajado, duas pernas por baixo da saia e quatro gestos inteiros.
// Todo desenho usa (0,0) = chão entre os pés e 660 pontos de altura.
window.NOVATOS = window.NOVATOS || {};
const Caipora = NOVATOS.caipora = (() => {
// ---- números do jogo ----  vida, passo, ouro, raio e força da cura são os do curandeiro (CURA e CHANCE.cura, no index.html)
const FICHA = { hp:.7, speed:.9, h:54, gold:1.2 }, GOLPE = [3, 1.8];   // no portão, o mesmo dano por segundo do curandeiro (2 a cada 1,2 s)
const TOMBA = .16, SENTA = .3, SOME = .56, MORTE = SOME + .75, FREIA = 60, RECUO = 12;   // TOMBA: perde o pé; SENTA: bate no chão; SOME: quando a nuvem de poeira começa a fechar; FREIA: pontos antes da porta; RECUO: quanto o desenho fica atrás do ponto de jogo
const POUSA = .16, PASSO_V = .075, BATE = .84, FIM = 1.5, ANDA = 60;        // POUSA: junta os pés; PASSO_V: cada vista da virada parada; BATE: o cajado toca o chão; FIM: fim do gesto; ANDA: quanto um monstro comum anda do sorteio até o cajado bater
const S_ = Math.sin, C_ = Math.cos, PI = Math.PI, cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); };
const K = FICHA.h/660, APOIO = .62, QUADRIL = 150;   // APOIO: parte da volta em que o pé fica no chão
let R = null, F = null; const FICOU = new WeakMap();
async function load(dir) { const j = await (await fetch(dir + 'atlas.json?v=3')).json(), i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(i.src)); i.src = dir + 'atlas.webp?v=3'; }); F = i; R = j; }
function registra({ KIND, TIER, GATE, NOMES, PLURAL, ELEM, INTRO }) { KIND.caipora = FICHA; TIER.caipora = { hp:[1, 1, 1], speed:[1, 1, 1], size:[1, 1, 1] }; GATE.golpe.caipora = GOLPE;
  NOMES.caipora = 'Caipora'; PLURAL.caipora = 'caiporas'; ELEM.caipora = { ...ELEM.cura }; INTRO.caipora = ['Caipora!', 'Bate o cajado e cura quem está em volta. Derrube primeiro, com a mira.']; }
const LUZ = 'rgb(82,34,14)';   // o clarão de quem leva tiro (CLARAO, no index.html): brasa da própria pele, com rosto, folhas e contorno legíveis; o claro comum deixava o menino branco
// ---- peças ----
function poe(c, n) { const a = R.folha[n]; c.drawImage(F, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7]); }
const CHAO_CAJADO = [120, 20, .12];   // onde o cajado para no chão quando ele cai: ao lado, na frente dos pés [x, y, giro]
const meiaPassada = a => 62 - 18*Math.abs(S_(a)), volta = a => 2*meiaPassada(a)/APOIO*K;   // quanto ele anda numa volta do passo, em pontos do mundo
function pe(f, a) { f -= Math.floor(f); const A = meiaPassada(a); let u, z = 0;
  if (f < APOIO) u = 1 - 2*f/APOIO; else { const k = (f - APOIO)/(1 - APOIO), m = 2*(1 - APOIO)/APOIO; u = -1 - m*k*(1 - k)*(1 - 2*k) + 2*k*k*(3 - 2*k); z = S_(PI*k); }
  return [A*C_(a)*u, A*S_(a)*u - z*(15 + 7*Math.abs(C_(a)))]; }
const Z2 = [0, 0], REPOUSO = [0, 0, 0, 1, 1, 0];
function pernas(c, v, d0 = Z2, d1 = Z2) { const P = R.pes[v], D = [d0, d1], um = P[0][1] <= P[1][1] ? [0, 1] : [1, 0];   // a de lá primeiro
  for (const i of um) { const [x, y] = P[i], d = D[i]; c.save(); c.translate(x + d[0], y + d[1]); c.transform(1, 0, .62*d[0]/QUADRIL, 1, 0, 0); c.translate(-x, -y); poe(c, `${v}_p${i}`); c.restore(); } }   // a coxa acompanha só um pouco: a perna inclina com o passo
// passando pela frente, o cajado cruza de uma mão para a outra: o braço vem para o meio, a outra mão pega e abre do outro lado
const CRUZA_T = .36; let CRUZA = -1;   // CRUZA: de 0 (mão aberta) a 1 (cajado no meio do corpo); -1: não está cruzando
function cruza(c) { const [om, mao] = R.mao, x = mao*C_(PI/2*CRUZA), s = (x - om)/(mao - om), y = -16*S_(PI/2*CRUZA); poe(c, 'f90_corpo'); c.save(); c.translate(om, y); c.scale(Math.abs(s) < .12 ? .12*(s < 0 ? -1 : 1) : s, 1); c.translate(-om, 0); poe(c, 'f90_braco'); c.restore(); c.save(); c.translate(x - mao, y); poe(c, 'f90_cajado'); c.restore(); }
function comTroca(e, T) { const k = (T - e.troca)/CRUZA_T; if (!(k >= 0 && k < 1)) { CRUZA = -1; return e.v; } CRUZA = 1 - Math.abs(2*k - 1); return { g:90, v:'f90', m:k < .5 ? -e.v.m : e.v.m }; }
function corpo(c, v, p = REPOUSO) { c.save(); c.translate(p[0], p[1] - QUADRIL); c.rotate(p[2]); c.scale(p[3], p[4]); c.transform(1, 0, p[5]/300, 1, 0, 0); c.translate(0, QUADRIL); if (CRUZA >= 0 && v === 'f90') cruza(c); else poe(c, v); c.restore(); }
// ---- 16 direções: 9 vistas e o espelho ----
const VISTA = { 90:'f90', 67:'f67', 45:'f45', 22:'f22', 0:'p0', '-22':'c22', '-45':'c45', '-67':'c67', '-90':'c90' };
function vista(q) { q = ((q + 540) % 360) - 180; if (q === -180) q = 180; const m = Math.abs(q) > 90 ? -1 : 1, r = m > 0 ? q : q > 0 ? 180 - q : -180 - q; return { g:q, v:VISTA[Math.trunc(r)], m }; }
function direcao(ang, antes) { const g = ang*180/PI; if (antes && Math.abs(((g - antes.g + 900) % 360) - 180) < 14) return antes; return vista(Math.round(g/22.5)*22.5); }
const dif = (a, b) => ((b - a + 900) % 360) - 180, passosAte = (v, g) => Math.ceil(Math.abs(dif(v.g, g))/22.5 - .01);
function virando(v, g, k) { const d = dif(v.g, g), n = passosAte(v, g); return !n || k >= 1 ? vista(g) : vista(v.g + Math.sign(d)*Math.min(Math.abs(d), 22.5*Math.min(n, 1 + Math.floor(k*n)))); }   // vira no lugar, uma vista por vez
const noAngulo = (a, m) => Math.atan2(S_(a), C_(a)*m);
function estado(tr) { let e = FICOU.get(tr); if (!e) FICOU.set(tr, e = { d:tr.d - recuo(tr), f:(tr.walk || 0) % 1, v:direcao(tr.ang || 0), solto:1, T:0, dor:-9, troca:-9 }); return e; }
// ---- regras (index.html chama a cada passo do jogo; true: ele cuida deste passo sozinho) ----
const perto = (o, x, y) => { const [ox, oy] = onde(o); return Math.hypot(ox - x, (oy - y)*1.15) < CURA.raio; };
const ainda = (o, x, y) => { const [ox, oy] = at(o.d + (o.state === 'walk' ? ANDA*(KIND[o.kind].speed || 1) : 0)); return Math.hypot(ox - x, (oy - y)*1.15) < CURA.raio; };   // estará no alcance quando o cajado bater: quem vai na frente continua andando
function passo(tr, dt, S) { if (S.mode === 'lost') { if (tr.state === 'cast') tr.state = 'walk'; return false; }
  const m = tr.cai || (tr.cai = {});
  if (tr.state === 'cast') { const u = tr.t - m.vira; if (!tr.zapped && u >= BATE) { tr.zapped = true; cura(tr, S); } if (u >= FIM + m.volta) { tr.state = 'walk'; tr.t = 0; } return true; }
  if (tr.state !== 'walk' || (tr.castCd -= dt) > 0) return false;
  tr.castCd = 1; const [x, y] = onde(tr);   // a cada segundo, um sorteio, se tiver ferido por perto
  if (tr.d > tr.stop - FREIA || !S.trolls.some(o => o !== tr && alive(o) && o.hp < o.max*.9 && perto(o, x, y) && ainda(o, x, y)) || Math.random() >= CHANCE.cura(tr.lvl)) return false;
  const e = estado(tr); tr.state = 'cast'; tr.t = 0; tr.zapped = false; tr.castCd = CURA.espera; m.lado = e.v.m > 0 ? 45 : 135; m.vira = POUSA + PASSO_V*passosAte(e.v, m.lado); m.volta = PASSO_V*passosAte(vista(m.lado), e.v.g) + .06; return true; }
function cura(tr, S) { const [x, y] = onde(tr), gx = x + (tr.cai.lado === 45 ? 24 : -24), gy = y - 6; S.fx.push(noPe({ kind:'cura', x, y, t:0, r:CURA.raio, abre:.16 }, y)); SFX.play('cura');   // abre: o anel nasce em volta dos pés, já aberto
  for (const o of S.trolls) { if (!alive(o) || o.hp >= o.max || !perto(o, x, y)) continue; const v = Math.round(o.max*CURA.parte(tr.lvl)), alto = hgt(o) + 44, peito = hgt(o)*.62; o.hp = Math.min(o.max, o.hp + v);
    // o + nasce inteiro acima da barra de vida; ele e a ponta do fio andam com quem foi curado, mesmo que ele caia logo depois
    S.fx.push({ kind:'mais', get x() { return onde(o)[0] + 6; }, get y() { return onde(o)[1] - alto; }, t:0, v }); if (o !== tr) S.fx.push({ kind:'fio', x0:gx, y0:gy, get x1() { return onde(o)[0]; }, get y1() { return onde(o)[1] - peito; }, t:0 }); } }
// ---- desenho ----
const sombra = (c, x, y, rx, alto = 0) => { c.save(); c.translate(x, y); Sombra.chao(c, rx, alto); c.restore(); };
const bicho = (c, x, y, m, fn) => { c.save(); c.translate(x, y); c.scale(K*m, K); fn(c); c.restore(); };
const tufo = (c, x, y, t, dur, larg, lado = 0) => Poeira.tufo(c, x, y, t/dur, { larg, lado, forca:.85 });
function anda(c, v, f, a, solto, dor) { const meio = 2*PI*(f - APOIO/2), lado = C_(a), fr = Math.abs(S_(a)), peso = C_(meio)*solto, w = 2*PI*f;
  pernas(c, v, pe(f, a).map(q => q*solto), pe(f + .5, a).map(q => q*solto));
  corpo(c, v, [8*peso*(.3 + .7*fr) - 9*dor*lado, (-7 - 5*C_(2*meio))*solto, .04*peso*(.35 + .65*fr) + .04*lado*solto - .09*dor*Math.sign(lado || 1), 1 + .012*C_(2*w)*solto + .05*dor, 1 - .018*C_(2*w - .7)*solto - .07*dor, -9*S_(2*meio - .9)*lado*solto]); }
const parado = (c, v, t, vira = 0) => { const l = S_(PI*((vira*2) % 1))*16*(vira > 0 && vira < 1), par = Math.floor(vira*2) % 2; pernas(c, v, par ? Z2 : [0, -l], par ? [0, -l] : Z2); corpo(c, v, [0, 2*S_(t*2.4), 0, 1 + .008*S_(t*2.4), 1 - .012*S_(t*2.4), 2*S_(t*2.4 - 1)]); };   // vira: troca o peso de um pé para o outro enquanto gira
// agacha, ergue o cajado, segura um instante, bate no chão e se arruma. Devolve [desenho, avanço, giro, largura, altura]; sem desenho: o corpo de pé
function gesto(u) { if (u < 0 || u >= FIM) return null;
  if (u < .2) { const q = sm(u/.2); return [null, -8*q, -.05*q, 1 + .08*q, 1 - .11*q]; }
  if (u < .29) { const q = (u - .2)/.09; return ['sobe', -6*q, -.05 + .01*q, 1.05 - .05*q, .94 + .07*q]; }   // as duas mãos no cajado, no peito
  if (u < .72) { const v = u - .29, q = Math.exp(-v*11)*C_(v*20), r = sm(v/.4); return ['ergue', -10*r, -.07*r + .008*S_(u*55)*r, 1 - .09*q, 1 + .1*q]; }
  if (u < .76) { const q = (u - .72)/.04; return ['ergue', -10 + 12*q, -.07 + .15*q, 1 + .02*q, 1 - .03*q]; }
  if (u < .79) { const q = (u - .76)/.03; return ['sobe', 4 + 4*q, .06 + .08*q, 1.02, .96 - .04*q]; }
  if (u < BATE) { const q = (u - .79)/(BATE - .79); return ['bate', 8 + 4*q, -.1*(1 - q), 1, 1.05 - .05*q]; }
  if (u < 1.2) { const v = u - BATE, q = Math.exp(-v*10)*C_(v*22); return ['bate', 12, .02*q, 1 + .09*q, 1 - .1*q]; }
  if (u < 1.32) { const q = sm((u - 1.2)/.12); return ['levanta', 10 - 8*q, .05*(1 - q), 1.02 - .02*q, .95 + .05*q]; }   // vai se levantando
  const v = u - 1.32, q = Math.exp(-v*12)*C_(v*20)*(1 - v/(FIM - 1.32)); return [null, 0, .02*q, 1 + .04*q, 1 - .05*q]; }
function faz(c, g, T) { if (!g) return parado(c, 'f45', T); if (!g[0]) { pernas(c, 'f45'); return corpo(c, 'f45', [g[1], 0, g[2], g[3], g[4], 0]); } c.save(); c.translate(g[1], 0); c.rotate(g[2]); c.scale(g[3], g[4]); poe(c, g[0]); c.restore(); }
// junta os pés, vira passando pelas vistas do meio e só então faz o gesto. Devolve o tempo do gesto, ou null enquanto vira
function chega(c, tr, e, x, y, g, T) { const n = passosAte(e.v, g), t = tr.t, t0 = POUSA + PASSO_V*n; if (t >= t0) return t - t0;
  if (t < POUSA) bicho(c, x, y, e.v.m, c => anda(c, e.v.v, e.f, noAngulo(tr.ang || 0, e.v.m), 1 - sm(t/POUSA), 0)); else { const k = (t - POUSA)/(t0 - POUSA), w = virando(e.v, g, k); bicho(c, x, y, w.m, c => parado(c, w.v, T, k)); } return null; }
const viraPortao = POUSA + PASSO_V*8;   // o golpe começa sempre na mesma hora, venha ele de que lado vier
function ataque(c, tr, e, x, y, T) { if (tr.t < viraPortao) { if (chega(c, tr, e, x, y, 45, T) != null) bicho(c, x, y, 1, c => parado(c, 'f45', T)); return; }
  const u = (tr.t - viraPortao) % GOLPE[1]; bicho(c, x, y, 1, c => faz(c, gesto(u), T)); tufo(c, x + 23, y - 1, u - BATE, .42, 22); }
function bate(c, tr, e, x, y, T) { const m = tr.cai, u = chega(c, tr, e, x, y, m.lado, T); if (u == null) return; const l = m.lado === 45 ? 1 : -1;
  if (u >= FIM) { const k = (u - FIM)/m.volta, w = virando(vista(m.lado), e.v.g, k); return bicho(c, x, y, w.m, c => parado(c, w.v, T, k)); }
  tufo(c, x + 23*l, y - 1, u - BATE, .5, 28); bicho(c, x, y, l, c => faz(c, gesto(u), T)); }
// leva o golpe (e termina de virar para nós, a partir da vista em que estava), perde o pé, cai sentado, contrariado, de olhos abertos, o cajado tomba ao lado e a poeira cobre logo: foge para a mata. O corpo fica opaco até sumir de uma vez
function morte(c, tr, e, x, y) { const t = tr.t, v0 = e.atual || e.v, m = v0.m, alvo = m > 0 ? 45 : 135, n = passosAte(v0, alvo), nuvem = (t - SOME)/.75, cai = cl((t - TOMBA)/(SENTA - TOMBA));
  if (nuvem > .22) { /* já coberto */ }
  else if (t < TOMBA) { const w = n ? virando(v0, alvo, t/TOMBA) : v0, q = sm(t/TOMBA); sombra(c, x, y, 14); bicho(c, x - 4*q*m, y, w.m, c => { if (e.gesto) { c.rotate(-.06*q); return poe(c, e.gesto); } pernas(c, w.v); corpo(c, w.v, [0, 0, -.1*q, 1 + .06*q, 1 - .09*q, 0]); }); }
  else { const v = t - SENTA, q = v < 0 ? 0 : Math.exp(-v*9)*C_(v*19), meio = cai < .62, [[ax, ay, ag]] = R.solto, [bx, by, bg] = CHAO_CAJADO, p = cl((t - TOMBA)/(SENTA + .06 - TOMBA)), g = p*p, quica = -14*S_(PI*cl((t - SENTA - .06)/.12));
    sombra(c, x - 5*m, y, 14 + 6*cai); if (v > 0) for (const l of [-1, 1]) tufo(c, x - 6*m + l*15, y + 2, v, .5, 32, l);
    bicho(c, x - (4 + 3*cai)*m, y, m, c => { c.save(); if (meio) { const r = cai/.62; c.translate(0, -34 + 16*r*r); c.rotate(.05 - .07*r); poe(c, 'cai'); } else { const r = 1 - (cai - .62)/.38; c.translate(0, -18*r); c.rotate(-.05*r); c.scale(1 + .13*q, 1 - .16*q); poe(c, 'senta'); } c.restore();
      c.translate(ax + (bx - ax)*p, ay + (by - ay)*g + quica); c.rotate((bg - ag)*g); poe(c, 'cajado'); }); }
  Poeira.nuvem(c, x - 6*m, y + 2, nuvem, { larg:86, alto:52, n:5, forca:1, cobre:true }); }
function draw(c, WT, o) { if (!R) return; const tr = o.tr, salto = o.salto || 0; c.save(); c.setTransform(WT); c.globalAlpha = o.alpha ?? 1;
  if (!tr) { bicho(c, o.x, o.y, 1, c => parado(c, 'f45', 0)); c.restore(); return; }
  const e = estado(tr), { x, y, T } = o, dt = cl(T - e.T, 0, .1), ang = tr.ang || 0; e.T = T; CRUZA = -1;
  if (tr.state === 'die') { morte(c, tr, e, x, y); c.restore(); return; }
  if (tr.flash > .1 && T - e.dor > 1.1) e.dor = T; const dor = S_(PI*cl((T - e.dor)/.3));   // ao levar um golpe encolhe um instante, sem parar de andar
  { e.atual = atual(tr); const g = gesto(tempoGesto(tr)); e.gesto = g && g[0]; }   // de onde ele cai, se morrer agora
  sombra(c, x, y + salto, 14, salto);
  if (tr.state === 'cast') { e.solto = 0; bate(c, tr, e, x, y, T); }
  else if (tr.state === 'atk') { e.solto = 0; ataque(c, tr, e, x, y, T); }
  else if (o.parado || tr.tonto > 0) { const v = comTroca(e, T); bicho(c, x, y, v.m, c => { if (tr.tonto > 0) c.rotate(.07*S_(T*7)); parado(c, v.v, T); }); }
  else { const d = tr.d - recuo(tr), dd = d - e.d; e.d = d; const m0 = e.v.m; e.v = direcao(ang, e.v); if (e.v.m !== m0 && e.v.v[0] === 'f') e.troca = T; const v = comTroca(e, T); if (dd > 0 && dd < 30) e.f += dd/volta(noAngulo(ang, e.v.m));
    e.solto = Math.min(1, e.solto + dt*6); bicho(c, x, y, v.m, c => anda(c, v.v, e.f, noAngulo(ang, v.m), sm(e.solto), dor)); }
  c.restore(); }
// onde a flecha da muralha acerta: no cajado (em pé, na mão; batendo, na ponta), nunca no rosto. Conta o recuo, porque o jogo mira no ponto da estrada
function mira(tr) { const [x, y] = at(tr.d), [a, b] = at(tr.d - recuo(tr)), g = gesto(tempoGesto({ ...tr, t:tr.t + .18 })); return [a - x + (g && g[0] === 'bate' ? 27 : 17), b - y - (g && g[0] === 'bate' ? 7 : 20)]; }
const recuo = tr => { if (tr.state === 'atk') return RECUO; const k = cl(1 - (tr.stop - tr.d)/FREIA); return RECUO*k*k; };
// ---- para o fogo, o gelo e o veneno presos ao corpo ----
function atual(tr) { const e = estado(tr), m = tr.cai; let v = e.v; const gira = (g, t0) => tr.t < POUSA ? e.v : virando(e.v, g, (tr.t - POUSA)/Math.max(.01, t0));
  if (tr.state === 'cast' && m) { const f = m.vira + FIM; v = tr.t >= f ? virando(vista(m.lado), e.v.g, (tr.t - f)/m.volta) : gira(m.lado, m.vira - POUSA); } else if (tr.state === 'atk') v = gira(45, PASSO_V*passosAte(e.v, 45)); return v; }
const tempoGesto = tr => tr.state === 'cast' && tr.cai ? tr.t - tr.cai.vira : tr.state === 'atk' && tr.t > viraPortao ? (tr.t - viraPortao) % GOLPE[1] : -1;
function vistaDe(tr) { const e = estado(tr), v = tr.state === 'die' && e.atual || atual(tr); return [v.v, v.m]; }
function pose(tr) { const g = gesto(tempoGesto(tr)); return g ? [g[1]*K*(tr.state === 'cast' && tr.cai.lado !== 45 ? -1 : 1), 0, 0] : null; }
return { load, registra, passo, draw, recuo, mira, vistaDe, pose, GOLPE, MORTE, LUZ, MAPA:'campo', quando:n => viraPortao + BATE + n*GOLPE[1], get pronto() { return !!R; } };
})();
