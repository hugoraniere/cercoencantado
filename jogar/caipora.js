// Caipora nível 1 (docs/elenco-por-cenario.md: "cura os bichos", no lugar do curandeiro), no Campo. Quando e quantos vêm: QUEM_VEM, em bichos.js.
// Menino pequeno que protege os bichos da mata. Um por onda, no meio da tropa: bate o cajado no chão e cura quem está em volta.
// A arte vem de frentes/caipora/originais e a folha sai do recorta.py de lá. O código só move as peças: corpo com o cajado, duas pernas por baixo da saia e os gestos inteiros.
// O cajado fica SEMPRE na mão esquerda dele: cada lado tem o próprio desenho (d_: indo para a direita; e_: para a esquerda). Nunca espelhe o corpo com o cajado na mão.
// Todo desenho usa (0,0) = chão entre os pés e 660 pontos de altura.
window.NOVATOS = window.NOVATOS || {};
const Caipora = NOVATOS.caipora = (() => {
// ---- números do jogo ----  vida, passo, ouro, raio e força da cura são os do curandeiro (CURA e CHANCE.cura, no index.html)
const FICHA = { hp:.7, speed:.9, h:54, gold:1.2 }, GOLPE = [3, 1.8];   // no portão, o mesmo dano por segundo do curandeiro (2 a cada 1,2 s)
const TOMBA = .16, SENTA = .3, SOME = .56, MORTE = SOME + .75, FREIA = 60, RECUO = 12;   // TOMBA: perde o pé; SENTA: bate no chão; SOME: quando a nuvem de poeira começa a fechar; FREIA: pontos antes da porta; RECUO: quanto o desenho fica atrás do ponto de jogo
const POUSA = .16, PASSO_V = .075, BATE = .84, FIM = 1.55, CRAVA = .78, FIM_CURA = 1.75, ANDA = 64, SAI = .56, VOLTA = .5;        // POUSA: junta os pés; PASSO_V: cada vista da virada parada; BATE: o cajado toca o chão; FIM: fim do golpe no portão; CRAVA, FIM_CURA: o mesmo, no gesto da cura; ANDA: quanto um monstro comum anda do sorteio até o cajado bater; SAI, VOLTA: o menor tempo para sair da fila e voltar
const S_ = Math.sin, C_ = Math.cos, PI = Math.PI, cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); };
const K = FICHA.h/660, APOIO = .5, QUADRIL = 150;   // APOIO: parte da volta em que o pé fica no chão
let R = null, F = null; const FICOU = new WeakMap();
async function load(dir) { const j = await (await fetch(dir + 'atlas.json?v=13')).json(), i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(i.src)); i.src = dir + 'atlas.webp?v=13'; }); F = i; R = j; }
function registra({ KIND, TIER, GATE, NOMES, PLURAL, ELEM, INTRO }) { KIND.caipora = FICHA; TIER.caipora = { hp:[1, 1, 1], speed:[1, 1, 1], size:[1, 1, 1] }; GATE.golpe.caipora = GOLPE;
  NOMES.caipora = 'Caipora'; PLURAL.caipora = 'caiporas'; ELEM.caipora = { ...ELEM.cura }; INTRO.caipora = ['Caipora!', 'Bate o cajado e cura quem está em volta. Derrube primeiro, com a mira.']; }
const LUZ = 'rgb(104,62,36)';   // o clarão de quem leva tiro (CLARAO, no index.html): brasa da própria pele, com rosto, folhas e contorno legíveis; o claro comum deixava o menino branco
// ---- peças ----
function poe(c, n) { const a = R.folha[n]; if (a[8]) { c.save(); c.scale(-1, 1); c.drawImage(F, a[0], a[1], a[2], a[3], -a[4] - a[6], a[5], a[6], a[7]); c.restore(); } else c.drawImage(F, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7]); }   // a[8]: peça igual à do outro lado, gravada uma vez só e desenhada espelhada (o cajado nunca)
const CHAO_CAJADO = [120, 20, .12];   // onde o cajado para no chão quando ele cai: ao lado, na frente dos pés [x, y, giro]
const meiaPassada = a => 86 - 20*Math.abs(S_(a)), volta = a => 2*meiaPassada(a)/APOIO*K;   // quanto ele anda numa volta do passo, em pontos do mundo
function pe(f, a) { f -= Math.floor(f); const A = meiaPassada(a); let u, z = 0;
  if (f < APOIO) u = 1 - 2*f/APOIO; else { const k = (f - APOIO)/(1 - APOIO), m = 2*(1 - APOIO)/APOIO; u = -1 - m*k*(1 - k)*(1 - 2*k) + 2*k*k*(3 - 2*k); z = S_(PI*k); }
  return [A*C_(a)*u, A*S_(a)*u - z*(15 + 7*Math.abs(C_(a)))]; }
const Z2 = [0, 0], REPOUSO = [0, 0, 0, 1, 1, 0];
// o pé direito dele é a peça da esquerda quando ele vem de frente e a da direita quando vai de costas; de perfil, o de cá (indo para a direita) ou o de lá (para a esquerda)
const direito = v => v === 'f90' || v.includes('_f') ? 0 : v === 'd_p0' ? (R.pes[v][0][1] > R.pes[v][1][1] ? 0 : 1) : v === 'e_p0' ? (R.pes[v][0][1] > R.pes[v][1][1] ? 1 : 0) : 1;
function pernas(c, v, dir = Z2, esq = Z2) { const P = R.pes[v], D = direito(v) ? [esq, dir] : [dir, esq], um = P[0][1] <= P[1][1] ? [0, 1] : [1, 0];   // a de lá primeiro
  for (const i of um) { const [x, y] = P[i], d = D[i]; c.save(); c.translate(x + d[0], y + d[1]); c.transform(1, 0, .62*d[0]/QUADRIL, 1, 0, 0); c.translate(-x, -y); poe(c, `${v}_p${i}`); c.restore(); } }   // a coxa acompanha só um pouco: a perna inclina com o passo
function corpo(c, v, p = REPOUSO) { c.save(); c.translate(p[0], p[1] - QUADRIL); c.rotate(p[2]); c.scale(p[3], p[4]); c.transform(1, 0, p[5]/300, 1, 0, 0); c.translate(0, QUADRIL); poe(c, v); c.restore(); }
// ---- 16 direções, cada uma com o próprio desenho ----  g: ângulo do desenho (0 = direita, 90 = de frente)
// subindo, a estrada vai e volta entre 45 e 67 graus: a ponta do cajado fica atrás do mesmo ombro nos dois. d_c67 (a ponta já do outro lado) só aparece quando ele gira de vez para lá
const VISTA = { 90:'f90', 67:'d_f67', 45:'d_f45', 22:'d_f22', 0:'d_p0', '-22':'d_c22', '-45':'d_c45', '-67':'d_c45', '-90':'c90', 112:'e_f67', 135:'e_f45', 157:'e_f22', 180:'e_p0', '-157':'e_c22', '-135':'e_c45', '-112':'e_c67' };
function vista(q) { q = ((q + 540) % 360) - 180; if (q === -180) q = 180; return { g:q, v:VISTA[Math.trunc(q)] }; }
function direcao(ang, antes) { const g = ang*180/PI; if (antes && Math.abs(((g - antes.g + 900) % 360) - 180) < 14) return antes; return vista(Math.round(g/22.5)*22.5); }
const dif = (a, b) => ((b - a + 900) % 360) - 180, passosAte = (v, g) => Math.ceil(Math.abs(dif(v.g, g))/22.5 - .01);
function virando(v, g, k) { const d = dif(v.g, g), n = passosAte(v, g); if (!n || k >= 1) return vista(g); const passa = Math.min(v.g, v.g + d) < -80 || Math.max(v.g, v.g + d) > 190, w = v.v === 'd_c45' && Math.trunc(v.g) === -67 && k*n < .5 ? v : vista(v.g + Math.sign(d)*Math.min(Math.abs(d), 22.5*Math.min(n, 1 + Math.floor(k*n)))); return passa && Math.trunc(w.g) === -67 ? { g:w.g, v:'d_c67' } : w; }   // vira no lugar, uma vista por vez
function estado(tr) { let e = FICOU.get(tr); if (!e) FICOU.set(tr, e = { d:tr.d - recuo(tr), f:(tr.walk || 0) % 1, v:direcao(tr.ang || 0), solto:1, T:0, dor:-9 }); return e; }
// ---- regras (index.html chama a cada passo do jogo; true: ele cuida deste passo sozinho) ----
// ele cura virado para nós, para o lado em que estão os feridos: 45 (direita) ou 135 (esquerda). Para a esquerda as poses de DUAS mãos são espelhadas; as de uma mão só nunca
const ladoDe = tr => tr.cai && tr.cai.lado || 45;
function ladoFeridos(tr, S, [x, y]) { let q = 0; for (const o of S.trolls) if (o !== tr && alive(o) && o.hp < o.max*.9 && perto(o, x, y)) { const [ox] = at(o.d + (o.state === 'walk' ? ANDA*(KIND[o.kind].speed || 1) : 0)); q += ox - x - tr.cai.beira[0]; } return q < 0 ? 135 : 45; }
const perto = (o, x, y, mais = 0) => { const [ox, oy] = onde(o); return Math.hypot(ox - x, (oy - y)*1.15) < CURA.raio + mais; };
const ainda = (o, x, y) => { const [ox, oy] = at(o.d + (o.state === 'walk' ? ANDA*(KIND[o.kind].speed || 1) : 0)); return Math.hypot(ox - x, (oy - y)*1.15) < CURA.raio; };   // estará no alcance quando o cajado bater: quem vai na frente continua andando
// para curar ele sai da fila: uns passos para a beira da estrada, para o lado de baixo da tela, e fica na frente da tropa. Assim dá para ver quem está curando mesmo com a onda cheia. Escolhe o lado em que a fila (que segue andando) e as torres não passam na frente
const FILA = [-60, -45, -30, -15, 15, 30, 45, 60, 75];   // onde está a tropa em volta dele, em pontos da estrada
function beira(tr, S) { const [ax, ay] = at(tr.d - 6), [bx, by] = at(tr.d + 6), [x, y] = at(tr.d), L = Math.hypot(bx - ax, by - ay) || 1, nx = (ay - by)/L, ny = (bx - ax)/L;
  const nota = l => { const px = x + l*nx*34, py = y + l*ny*22; return (l*ny < -.5 ? 100 : 0) - l*nx + 3*FILA.reduce((n, q) => { const [fx, fy] = at(tr.d + q); return n + (fy > py && fy < py + 70 && Math.abs(fx - px) < 40 ? 1 : 0); }, 0) + S.towers.reduce((n, t) => { const p = t && SPOTS[t.spot]; return n + (p && Math.abs(p[0] - px) < 52 && p[1] + 10 > py && p[1] - 120 < py ? 10 : 0); }, 0); };
  const l = nota(1) <= nota(-1) ? 1 : -1; return [l*nx*34, l*ny*22]; }
const fora = (tr, m = tr.cai) => { const f = m.vira + FIM_CURA; return tr.t < m.vira ? sm(tr.t/m.vira) : 1 - sm((tr.t - f)/m.volta); };   // 0: na fila; 1: na beira
function passo(tr, dt, S) { if (S.mode === 'lost') { if (tr.state === 'cast') { tr.state = 'walk'; tr.desvio = null; } return false; }
  const m = tr.cai || (tr.cai = {});
  if (tr.state === 'cast') { const u = tr.t - m.vira, k = fora(tr); tr.desvio = [m.beira[0]*k, m.beira[1]*k]; if (!tr.zapped && u >= CRAVA) { tr.zapped = true; cura(tr, S); } if (u >= FIM_CURA + m.volta) { tr.state = 'walk'; tr.t = 0; tr.desvio = null; } return true; }
  if (tr.desvio && tr.state === 'walk') tr.desvio = Math.hypot(...tr.desvio) < .5 ? null : tr.desvio.map(v => v*Math.exp(-7*dt));   // cura interrompida: volta para a fila aos poucos
  if (tr.state !== 'walk' || (tr.castCd -= dt) > 0) return false;
  tr.castCd = 1; const [x, y] = onde(tr);   // a cada segundo, um sorteio, se tiver ferido por perto
  if (tr.d > tr.stop - FREIA || !S.trolls.some(o => o !== tr && alive(o) && o.hp < o.max*.9 && perto(o, x, y) && ainda(o, x, y)) || Math.random() >= CHANCE.cura(tr.lvl)) return false;
  const e = estado(tr); tr.state = 'cast'; tr.t = 0; tr.zapped = false; tr.castCd = CURA.espera; m.viu = new Set(S.trolls.filter(o => o !== tr && perto(o, x, y)));   /* quem estava perto quando o gesto começou recebe a cura, mesmo que a fila tenha andado */ m.beira = beira(tr, S); m.lado = ladoFeridos(tr, S, [x, y]); m.vira = Math.max(SAI, POUSA + PASSO_V*passosAte(e.v, m.lado)); m.volta = Math.max(VOLTA, PASSO_V*passosAte(vista(m.lado), e.v.g) + .06); return true; }
// "a mata brota" (escolha do Hugo, 28/12): do pé do cajado sai uma trilha de plantas pelo chão até cada ferido; quando chega, folhas o abraçam e só aí a vida sobe
const CORRE = 420, VAI = [.1, .42], BROTA = .16, FICA = .34, MURCHA = .2, ABRACA = 1.05, SOLTA = .62;   // CORRE: pontos por segundo; VAI: o menor e o maior tempo de viagem; BROTA, FICA, MURCHA: cada planta; ABRACA: duração do abraço; SOLTA: quando as folhas largam
function cura(tr, S) { const [x, y] = onde(tr), [lx, ly] = at(tr.d), p = magia(CRAVA), x0 = x + (R.crava[0] + p[1])*K*(ladoDe(tr) === 45 ? 1 : -1), y0 = y + R.crava[1]*K; SFX.play('cura');
  S.fx.push({ kind:'mata', t:0, vida:.5, x:x0, y:y0, get chao() { return c => estouro(c, x0, y0, this.t); } });
  // o total de vida é o de quem está dentro do raio na hora da cravada; quem estava perto no começo do gesto e já andou divide esse mesmo total (sem isto a cura alcançava 32% mais feridos na onda cheia)
  const L = S.trolls.filter(o => alive(o) && o.hp < o.max && perto(o, lx, ly, tr.cai.viu && tr.cai.viu.has(o) ? 70 : 16)), parte = CURA.parte(tr.lvl)*Math.max(1, L.filter(o => perto(o, lx, ly, 16)).length)/L.length;
  for (const o of L) { const [ox, oy] = onde(o), dist = Math.hypot(ox - x0, oy - y0), vai = cl(dist/CORRE, VAI[0], VAI[1]), v = Math.round(o.max*parte);
    const f = { kind:'mata', t:0, vida:vai + BROTA + FICA + MURCHA, x:x0, y:y0, chao:c => o === tr || trilha(c, f, o, x0, y0, vai),
      passa:() => { if (f.feito || f.t < vai) return; f.feito = true; if (!alive(o)) return; o.hp = Math.min(o.max, o.hp + v); o.curado = S.time; abraca(o, S); } }; S.fx.push(f); } }
// ---- desenho ----
const sombra = (c, x, y, rx, alto = 0) => { c.save(); c.translate(x, y); Sombra.chao(c, rx, alto); c.restore(); };
const bicho = (c, x, y, m, fn) => { c.save(); c.translate(x, y); c.scale(K*m, K); fn(c); c.restore(); };
const tufo = (c, x, y, t, dur, larg, lado = 0) => Poeira.tufo(c, x, y, t/dur, { larg, lado, forca:.85 });
function anda(c, v, f, a, solto, dor) { const meio = 2*PI*(f - APOIO/2), lado = C_(a), fr = Math.abs(S_(a)), peso = C_(meio)*solto;
  pernas(c, v, pe(f, a).map(q => q*solto), pe(f + .5, a).map(q => q*solto));
  // a cabeça vai junto do tronco: o corpo quase não gira nem estica a cada passo (era isso que tremia); sobra um balanço pequeno, no ritmo da passada
  corpo(c, v, [4*peso*(.3 + .7*fr) - 9*dor*lado, (-6 - 5*C_(2*meio))*solto, .009*peso*(.35 + .65*fr) + .03*lado*solto - .09*dor*Math.sign(lado || 1), 1 + .05*dor, 1 - .07*dor, 0]); }
// ---- a mata ----
const volta1 = k => { k = cl(k) - 1; return 1 + 2.7*k*k*k + 1.7*k*k; };   // cresce, passa um pouco e assenta
function peca(c, n, x, y, s = 1, rot = 0, sx = 1, sy = 1) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(K*s*sx, K*s*sy); poe(c, n); c.restore(); }
function luz(c, n, x, y, a, s = 1, sy = 1) { if (a <= .01) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; peca(c, n, x, y, s, 0, 1, sy); c.restore(); }
function estouro(c, x, y, t) { const g = .55 + .45*volta1(t/.1), a = 1 - sm((t - .2)/.28), z = 1 - sm(t/.16); luz(c, 'brilho', x, y, .55*a + .45*z, 2.2*g + .9*z, .45); luz(c, 'estouro', x, y, .9*z, .8*g);   /* no impacto já nasce grande e aceso */ c.save(); c.globalAlpha *= a; peca(c, 'estouro', x, y, .72*g); c.restore(); }
const MATO = ['m2', 'm0', 'm4', 'm1', 'm2', 'm0', 'm4', 'm2', 'm1'];
const cresce = t => t <= 0 ? 0 : t < BROTA ? volta1(t/BROTA) : 1 - sm((t - BROTA - FICA)/MURCHA);
function trilha(c, f, o, x0, y0, vai) { const [x1, y1] = onde(o), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, n = Math.max(2, Math.min(9, Math.round(L/13))), desce = dy >= 0;
  const onde1 = i => { const q = (i + .7)/(n + .4), a = 7*S_(PI*q) + (i % 2 ? 3.5 : -3.5); return [x0 + dx*q - dy/L*a, y0 + dy*q + dx/L*a*.5, q*vai]; };
  for (let i = 0; i < n; i++) { const [x, y, t0] = onde1(i), g = cresce(f.t - t0); luz(c, 'brilho', x, y, .3*cl(g), 1.15, .42); }   // a claridade corre por baixo das folhas
  for (let j = 0; j < n; j++) { const i = desce ? j : n - 1 - j, [x, y, t0] = onde1(i), g = cresce(f.t - t0); if (g > .02) peca(c, MATO[i], x, y + 2, .68 + .11*((i*2) % 3), .05*S_(f.t*9 + i), (i % 2 ? -1 : 1)*Math.min(1, g*1.4)**.7, g); } }
// quem foi curado: um leque de folhas nasce atrás dele, duas folhas compridas sobem dos lados e o abraçam pela frente, vaga-lumes sobem. Serve a qualquer monstro: sai do tamanho dele
// nada da cura sobe até os botões de poder: perto deles o brilho encolhe e os vaga-lumes e as folhas param antes
function teto(x, y) { let t = VR[1]; for (const b of mulaBotoes()) if (b.y < y - 30 && Math.abs(b.x - x) < b.r + 45) t = Math.max(t, b.y + b.r + 16*HUD.s); return t; }
function abraca(o, S) { const mede = () => { const [x, y] = onde(o), h = hgt(o); return [x, y, wid(o), h, y - teto(x, y)]; }, passa = f => { if (!alive(o) && f.t < SOLTA) f.t = SOLTA; };
  const g = t => t < .2 ? volta1(t/.2) : 1 - sm((t - SOLTA)/.24), some = t => cl(t/.12)*(1 - sm((t - SOLTA)/.3));
  const tras = { kind:'mata', t:0, vida:ABRACA, o, atrasDele:true, passa:() => passa(tras), desenha:c => { const [x, y, w, h, livre] = mede(), k = g(tras.t), b = Math.min(h, livre/.92); luz(c, 'brilho', x, y - b*.45, .6*some(tras.t), b/24); if (k > .02) peca(c, 'leque', x, y - 1, w/36, 0, cl(k*1.2)**.6*(k > 1 ? k : 1), k); } };
  const frente = { kind:'mata', t:0, vida:ABRACA, o, passa:() => passa(frente), desenha:c => { const [x, y, w, h, livre] = mede(), t = frente.t, s = .56*h/42;
      for (const [l, t0, z] of [[1, .1, .88], [-1, .04, 1]]) { const k = g(t - t0 > 0 ? t - t0 : 0), aperta = .06*S_(PI*cl((t - .2)/.4)); if (k > .02) peca(c, 'braco', x + l*w*.46, y + 3, s*z, -l*(.5*(1 - cl(k)) - aperta), -l*cl(k*1.3)**.6, k); }
      for (let i = 0; i < 5; i++) { const q = (t - .12 - .07*i)/.7; if (q <= 0 || q >= 1) continue; const vx = x + w*(.62*S_(i*2.4 + 1) + .1*S_(q*7 + i)), vy = y - h*.1 - Math.min(h*1.05, livre - h*.1 - 9)*q + 3*C_(i*3); luz(c, i % 2 ? 'vaga1' : 'vaga0', vx, vy, S_(PI*q)**.5, i % 2 ? 1.1 : .9); }
      for (let i = 0; i < 3; i++) { const q = (t - SOLTA + .06*i)/.42; if (q <= 0 || q >= 1) continue; const l = i - 1; c.save(); c.globalAlpha *= 1 - sm((q - .7)/.3); peca(c, 'fl' + i, x + (l || .8)*w*(.5 + .4*q), y - Math.min(h, livre - 8)*(.5 + .35*S_(PI*q*.8)) + 10*q*q, 1.1, l + q*3); c.restore(); } } };
  S.fx.push(noPe(tras, onde(o)[1] - 2), noPe(frente, onde(o)[1])); }
// o jeito de reagir de quem foi curado: afunda um instante e se estica, com os pés no chão [largura, altura]
function reage(tr) { if (tr.curado == null) return null; const t = S.time - tr.curado; if (!(t >= 0 && t < .6) || !alive(tr)) return null; const q = t < .1 ? -.09*sm(t/.1) : -.09 + .2*sm((t - .1)/.12) - .11*sm((t - .24)/.36), [x, y] = onde(tr), sobe = Math.min(q, Math.max(0, (y - teto(x, y))/hgt(tr) - 1)); return [1 - .6*sobe, 1 + sobe]; }
const parado = (c, v, t, vira = 0) => { const l = S_(PI*((vira*2) % 1))*16*(vira > 0 && vira < 1), par = Math.floor(vira*2) % 2; pernas(c, v, par ? Z2 : [0, -l], par ? [0, -l] : Z2); corpo(c, v, [0, 2*S_(t*2.4), 0, 1 + .008*S_(t*2.4), 1 - .012*S_(t*2.4), 2*S_(t*2.4 - 1)]); };   // vira: troca o peso de um pé para o outro enquanto gira
// no portão, o mesmo golpe da cura, mais seco e sem as plantas: o cajado não troca de mão nem de lado
const gesto = u => { const v = u - (BATE - CRAVA); return u >= FIM ? null : magia(v < 1.16 ? v : v + .26); };   // corta parte do descanso
// a cura: segura o cajado com as duas mãos, torce e junta força, sobe na ponta dos pés, crava com o peso do corpo, segura firme e descansa
// esq: virado para a esquerda (as poses são desenhadas espelhadas): o cajado sai da mão esquerda, atravessa na frente do peito já com as duas mãos nele e volta pelo mesmo caminho
function magia(u, esq) { if (u < 0 || u >= FIM_CURA) return null; 
  if (esq && u < .22) { const q = sm(u/.22); return [u < .07 ? 'inclina2' : u < .15 ? 'peito' : 'inclina', -1*q, -.01*q, 1 + .02*q, 1 - .03*q]; }   // em pé ao lado, em pé na frente do peito e só então do lado dos feridos
  if (u < .09) { const q = sm(u/.09); return ['inclina', -1*q, -.01*q, 1.01 + .01*q, .99 - .01*q]; }
  if (u < .16) { const q = sm((u - .09)/.07); return ['junta1', -2*q, -.02*q, 1.02 + .02*q, .98 - .03*q]; }
  if (u < .5) { const v = u - .16, r = sm(v/.28), q = Math.exp(-v*9)*S_(v*20); return ['junta1', -2 - 14*r, -.02 - .09*r + .006*S_(u*50)*r, 1.04 + .07*r + .03*q, .95 - .12*r - .03*q]; }   // afunda e recua devagar, juntando força
  if (u < .57) { const q = sm((u - .5)/.07); return ['inclina', -14 + 8*q, -.08 + .04*q, 1.08 - .1*q, .88 + .16*q, -8*q]; }   // o cajado sobe passando na frente do peito
  if (u < .68) { const v = u - .57, q = Math.exp(-v*14)*C_(v*20), r = sm(v/.1); return ['estica', -6 + 8*r, -.04*r, 1 - .08*q, 1 + .09*q, -8 - 6*r]; }
  if (u < .73) { const q = (u - .68)/.05; return ['estica', 2 + 6*q, -.04 + .16*q, 1, 1, -14 + 10*q]; }
  if (u < CRAVA) { const q = (u - .73)/(CRAVA - .73); return ['crava', 0, -.05*(1 - q), .97, 1.06 - .06*q, -16*(1 - q)]; }
  if (u < 1.08) { const v = u - CRAVA, q = Math.exp(-v*11)*C_(v*24); return ['crava', 0, .012*q, 1 + .07*q, 1 - .075*q]; }
  if (u < 1.42) { const v = u - 1.08, q = Math.exp(-v*10); return ['segura', 0, 0, 1 - .02*q, 1 + .025*q + .006*S_(v*9)]; }
  if (esq) { const v = u - 1.42; return v < .1 ? ['inclina', 0, 0, 1, 1] : v < .2 ? ['peito', 0, 0, 1, 1] : [v < .3 ? 'inclina2' : null, 0, 0, 1, 1]; }
  const v = u - 1.42; if (v < .13) { const q = sm(v/.13); return ['sobe', 14*(1 - q), .03*(1 - q), 1.02 - .02*q, .97 + .04*q]; }   // levanta ainda com as duas mãos no cajado
  const q = Math.exp(-(v - .13)*11)*S_((v - .13)*16); return [null, 0, 0, 1 - .02*q, 1 + .03*q]; }
const doGesto = (tr, u = tempoGesto(tr)) => tr.state === 'cast' ? magia(u, ladoDe(tr) !== 45) : gesto(u);
function faz(c, g, T) { if (!g) return parado(c, 'd_f45', T); if (!g[0]) { pernas(c, 'd_f45'); return corpo(c, 'd_f45', [g[1], 0, g[2], g[3], g[4], 0]); } c.save(); c.translate(g[1], g[5] || 0); c.rotate(g[2]); c.scale(g[3], g[4]); poe(c, g[0]); c.restore(); }
// junta os pés, vira passando pelas vistas do meio e só então faz o gesto. Devolve o tempo do gesto, ou null enquanto vira
// sai da fila (ou volta) andando de lado: o pé pisa no chão na direção do desvio enquanto o corpo vira, então nada escorrega
function deLado(c, x, y, m, v, k) { const [a, b] = m.beira, q = sm(k); bicho(c, x, y, 1, c => anda(c, v, .25 + q*Math.hypot(a, b)/volta(Math.atan2(b, a)), Math.atan2(b, a), sm(k/.2)*(1 - sm((k - .8)/.2)), 0)); }
function chega(c, tr, e, x, y, g, T) { const n = passosAte(e.v, g), t = tr.t, t0 = POUSA + PASSO_V*n; if (t >= t0) return t - t0;
  if (t < POUSA) bicho(c, x, y, 1, c => anda(c, e.v.v, e.f, tr.ang || 0, 1 - sm(t/POUSA), 0)); else { const k = (t - POUSA)/(t0 - POUSA), w = virando(e.v, g, k); bicho(c, x, y, 1, c => parado(c, w.v, T, k)); } return null; }
const viraPortao = POUSA + PASSO_V*8;   // o golpe começa sempre na mesma hora, venha ele de que lado vier
function ataque(c, tr, e, x, y, T) { if (tr.t < viraPortao) { if (chega(c, tr, e, x, y, 45, T) != null) bicho(c, x, y, 1, c => parado(c, 'd_f45', T)); return; }
  const u = (tr.t - viraPortao) % GOLPE[1]; bicho(c, x, y, 1, c => faz(c, gesto(u), T)); tufo(c, x + R.crava[0]*K, y - 1, u - BATE, .42, 22); }
function bate(c, tr, e, x, y, T) { const m = tr.cai, u = tr.t - m.vira; if (u < 0) return deLado(c, x, y, m, virando(e.v, m.lado, (tr.t - .08)/(m.vira - .16)).v, tr.t/m.vira);
  if (u >= FIM_CURA) { const k = (u - FIM_CURA)/m.volta, w = virando(vista(m.lado), e.v.g, k); return deLado(c, x, y, m, w.v, 1 - k); }
  const l = m.lado === 45 ? 1 : -1, g = magia(u, l < 0); tufo(c, x + R.crava[0]*K*l, y - 1, u - CRAVA, .5, 22); bicho(c, x, y, g[0] ? l : 1, c => g[0] || l > 0 ? faz(c, g, T) : parado(c, vista(m.lado).v, T)); }
// leva o golpe (e termina de virar para nós, a partir da vista em que estava), perde o pé, cai sentado, contrariado, de olhos abertos, o cajado tomba ao lado e a poeira cobre logo: foge para a mata. O corpo fica opaco até sumir de uma vez
function morte(c, tr, e, x, y) { const t = tr.t, v0 = e.atual || e.v, m = Math.abs(v0.g) <= 90 ? 1 : -1, alvo = m > 0 ? 45 : 135, n = passosAte(v0, alvo), nuvem = (t - SOME)/.75, cai = cl((t - TOMBA)/(SENTA - TOMBA));
  if (nuvem > .22) { /* já coberto */ }
  else if (t < TOMBA) { const w = n ? virando(v0, alvo, t/TOMBA) : v0, q = sm(t/TOMBA); sombra(c, x, y, 14); bicho(c, x - 4*q*m, y, 1, c => { if (e.gesto) { c.rotate(-.06*q*m); if (tr.cai && e.esq) c.scale(-1, 1); return poe(c, e.gesto); } pernas(c, w.v); corpo(c, w.v, [0, 0, -.1*q*m, 1 + .06*q, 1 - .09*q, 0]); }); }
  else { const v = t - SENTA, q = v < 0 ? 0 : Math.exp(-v*9)*C_(v*19), meio = cai < .62, [[ax, ay, ag]] = R.solto, [bx, by, bg] = CHAO_CAJADO, p = cl((t - TOMBA)/(SENTA + .06 - TOMBA)), g = p*p, quica = -14*S_(PI*cl((t - SENTA - .06)/.12));
    sombra(c, x - 5*m, y, 14 + 6*cai); if (v > 0) for (const l of [-1, 1]) tufo(c, x - 6*m + l*15, y + 2, v, .5, 32, l);
    bicho(c, x - (4 + 3*cai)*m, y, m, c => { c.save(); if (meio) { const r = cai/.62; c.translate(0, -34 + 16*r*r); c.rotate(.05 - .07*r); poe(c, 'cai'); } else { const r = 1 - (cai - .62)/.38; c.translate(0, -18*r); c.rotate(-.05*r); c.scale(1 + .13*q, 1 - .16*q); poe(c, 'senta'); } c.restore(); }); bicho(c, x - (4 + 3*cai), y, 1, c => {   // o cajado cai do lado em que estava, sem espelhar
      c.translate(ax + (bx - ax)*p, ay + (by - ay)*g + quica); c.rotate((bg - ag)*g); poe(c, 'cajado'); }); }
  Poeira.nuvem(c, x - 6*m, y + 2, nuvem, { larg:86, alto:52, n:5, forca:1, cobre:true }); }
function draw(c, WT, o) { if (!R) return; const tr = o.tr, salto = o.salto || 0; c.save(); c.setTransform(WT); c.globalAlpha = o.alpha ?? 1;
  if (!tr) { bicho(c, o.x, o.y, 1, c => parado(c, 'd_f45', 0)); c.restore(); return; }
  const e = estado(tr), { x, y, T } = o, dt = cl(T - e.T, 0, .1), ang = tr.ang || 0; e.T = T;
  if (tr.state === 'die') { morte(c, tr, e, x, y); c.restore(); return; }
  if (tr.flash > .1 && T - e.dor > 1.1) e.dor = T; const dor = S_(PI*cl((T - e.dor)/.3));   // ao levar um golpe encolhe um instante, sem parar de andar
  { e.atual = atual(tr); const g = doGesto(tr); e.gesto = g && g[0]; e.esq = tr.state === 'cast' && ladoDe(tr) !== 45; }   // de onde ele cai, se morrer agora
  sombra(c, x, y + salto, 14, salto);
  if (tr.state === 'cast') { e.solto = 0; bate(c, tr, e, x, y, T); }
  else if (tr.state === 'atk') { e.solto = 0; ataque(c, tr, e, x, y, T); }
  else if (o.parado || tr.tonto > 0) bicho(c, x, y, 1, c => { if (tr.tonto > 0) c.rotate(.07*S_(T*7)); parado(c, e.v.v, T); });
  else { const d = tr.d - recuo(tr), dd = d - e.d; e.d = d; e.v = direcao(ang, e.v); if (dd > 0 && dd < 30) e.f += dd/volta(ang);
    e.solto = Math.min(1, e.solto + dt*6); bicho(c, x, y, 1, c => anda(c, e.v.v, e.f, ang, sm(e.solto), dor)); }
  c.restore(); }
// onde a flecha da muralha acerta: no cajado (em pé, na mão; batendo, na ponta), nunca no rosto. Conta o recuo, porque o jogo mira no ponto da estrada
function mira(tr) { const [x, y] = at(tr.d), [a, b] = at(tr.d - recuo(tr)), g = doGesto(tr, tempoGesto({ ...tr, t:tr.t + .18 })), q = !g ? [maoX(tr), 20] : g[0] === 'crava' || g[0] === 'segura' ? [18, 24] : [17, 20], l = g && tr.state === 'cast' && ladoDe(tr) !== 45 ? -1 : 1; return [a - x + q[0]*l, b - y - q[1]]; }
const maoX = tr => { const g = estado(tr).v.g; return g > 170 ? 5 : g > 90 ? 14 : g < -60 ? -15 : g < -40 ? 0 : 17; };   // de que lado do corpo está o cajado em cada vista
const recuo = tr => { if (tr.state === 'atk') return RECUO; const k = cl(1 - (tr.stop - tr.d)/FREIA); return RECUO*k*k; };
// ---- para o fogo, o gelo e o veneno presos ao corpo ----
function atual(tr) { const e = estado(tr), m = tr.cai; let v = e.v; const gira = (g, t0, de = POUSA) => tr.t < de ? e.v : virando(e.v, g, (tr.t - de)/Math.max(.01, t0));
  if (tr.state === 'cast' && m) { const f = m.vira + FIM_CURA; v = tr.t >= f ? virando(vista(m.lado), e.v.g, (tr.t - f)/m.volta) : gira(m.lado, m.vira - .16, .08); } else if (tr.state === 'atk') v = gira(45, PASSO_V*passosAte(e.v, 45)); return v; }
const tempoGesto = tr => tr.state === 'cast' && tr.cai ? tr.t - tr.cai.vira : tr.state === 'atk' && tr.t > viraPortao ? (tr.t - viraPortao) % GOLPE[1] : -1;
function vistaDe(tr) { const e = estado(tr), v = tr.state === 'die' && e.atual || atual(tr); return [v.v, 1]; }
function pose(tr) { const g = doGesto(tr); return g ? [g[1]*K*(tr.state === 'cast' && ladoDe(tr) !== 45 ? -1 : 1), (g[5] || 0)*K, 0] : null; }
const ponta = tr => { const [x, y] = at(tr.d - recuo(tr)); return [x + R.crava[0]*K, y + R.crava[1]*K - 3]; };   // onde o cajado bate no portão: a estrela do golpe sai dali
return { ponta, load, registra, passo, draw, recuo, mira, vistaDe, pose, reage, GOLPE, MORTE, LUZ, MAPA:'campo', quando:n => viraPortao + BATE + n*GOLPE[1], get pronto() { return !!R; } };
})();
