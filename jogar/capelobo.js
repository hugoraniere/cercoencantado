// Capelobo, o bicho comum da Floresta na Campanha (Hugo, 26/12), só no teste (?bichos=1): bichos.js carrega este arquivo no mapa da Floresta.
// Anda, cava, segue por baixo da terra (só se vê o monte e o rastro) e sai com a barriga exposta: enquanto ela aparece, leva dano dobrado.
// O boneco é o do vídeo aprovado, gravado em quadros por frentes/campanha-fases/bichos/atlas_capelobo.py. Medidas em pontos do mapa.
window.Capelobo = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), mix = (a, b, k) => a + (b - a)*k, sm = k => { k = cl(k); return k*k*(3 - 2*k); }, G = Math.PI/180, TAU = 2*Math.PI, S = Math.sin, C = Math.cos;
const onda = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t <= p[i][0]) return mix(p[i - 1][1], p[i][1], sm((t - p[i - 1][0])/(p[i][0] - p[i - 1][0]))); return p[p.length - 1][1]; };   // curva por pontos (t, valor)
const VIRA = .3, CAVA = 2.3, SOME = 1.95, SAI = 2.3, EXPOE = [.35, 1.9], FURA = 12;   // segundos: virar para cavar, cavar, quando já sumiu, sair; barriga à mostra; quanto à frente fica o buraco
const FUNDO = [200, 280], RAPIDO = 1.8, CHANCE = .5, DOBRO = 2;                          // quanto anda por baixo, quantas vezes mais rápido, chance de cavar (o primeiro da partida sempre cava), dano na barriga
// andar de frente e de costas (31/12): o corpo pesa para a perna que está no chão, na mesma conta que escolhe o quadro do passo (de lado não mexe). Nos quadros, a perna direita dele apoia na 1ª metade da volta e a esquerda na 2ª
const GINGA = { tomba:.05, sobe:.025 };   // tomba: inclinação no meio do apoio, com os pés no lugar; sobe: quanto o corpo estica quando passa por cima da perna
const VOLTA_PASSO = 23, RASTRO = 1.35, SECA = .95;                                           // quanto anda numa volta do passo; quanto o rastro dura inteiro e em quanto tempo some
let J = null, D = null, IM = {}, FX = {}, solo = null, pronto = false, tela = null, RET = null;
async function load(dir, jogo) { J = jogo; const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; }), fx = dir.replace('capelobo/', 'fx/');
  const [dm, d, ret, terra, chao, poeira, ...tufos] = await Promise.all(['virada.json?v=2', 'capelobo.json?v=6'].map(n => fetch(dir + n).then(r => r.json())).concat([ img(dir + 'retrato.webp?v=1'), ...['terra', 'solo'].map(n => img(`${dir}${n}.webp?v=3`)), img(fx + 'hab2/poeira.webp'), ...[0, 2, 4].map(i => img(`${fx}tufo${i}.png?v=3`))]));
  D = d; D.meio = dm; RET = ret; const inteira = im => [im, 0, 0, im.width, im.height]; for (const n in d.terra) FX[n] = [terra, ...d.terra[n]]; Object.assign(FX, { poeira:inteira(poeira), tufo0:inteira(tufos[0]), tufo2:inteira(tufos[1]), tufo4:inteira(tufos[2]) }); solo = chao; pronto = true;
  // as duas folhas dele (2 MB) não seguram o começo: ele só entra na Floresta (fases 21 a 30). Vêm uma onda antes dele (trazOnda, no index.html), e a onda que o traz espera por elas (veio). Dentro de iframe (testes, revisor) tudo chega antes, como sempre
  pede = () => pedido ||= Promise.all(['anda', 'atos', 'virada'].map(n => img(`${dir}${n}.webp?v=${n === 'atos' ? 6 : 5}`))).then(([anda, atos, meio]) => { IM = { anda, atos, meio }; }).catch(e => { pedido = null; throw e; });
  if (window.parent !== window) await pede(); }
let pede = null, pedido = null, querida = false;
const quer = () => { if (!querida && pede) { querida = true; Carga.pede(pede); } };
// a arte dele já chegou? (startWave espera; pedir de novo não baixa duas vezes)
const veio = kind => { if (kind !== 'capelobo') return true; quer(); return !!IM.anda; };

// ---- regras ----
const tem = kind => pronto && kind === 'capelobo';
const fora = tr => tr.state === 'terra' || tr.state === 'tampa';   // debaixo da terra: nenhuma torre mira e nada machuca
const exposto = tr => tr.state === 'sai' && tr.ct >= EXPOE[0] && tr.ct < EXPOE[1];
const LIMPA = { gelo:0, lentoT:0, choque:0, venT:0, burn:0, preso:0, eletro:0, corroi:0, areia:0, vento:0, escudo:0, escudoT:0, flash:0 };
const cai = () => false, pega = () => null, aneis = () => {};
// em que ponto da estrada este vai cavar: longe da entrada e do portão, com espaço para sair e ser atingido
function sorteia(tr, S) { const n = Math.min(260, J.TOTAL*.12); if (S.cavou && Math.random() >= CHANCE) return 1e9; S.cavou = true; const L = mix(...FUNDO, Math.random()), a = Math.max(tr.d + 30, n), b = J.TOTAL - L - 420; tr.fundoL = L; return b > a ? mix(a, b, Math.random()*.8) : 1e9; }
const PX = 4, trecho = (a, b) => { const P = []; for (let d = a; d <= b + PX; d += PX) { const [x, y] = J.at(d), [x0, y0] = J.at(d - 4), [x1, y1] = J.at(d + 4), h = Math.hypot(x1 - x0, y1 - y0) || 1; P.push([d, x, y, -(y1 - y0)/h, (x1 - x0)/h*.7]); } return P; };   // a estrada por onde o rastro passa: ponto e lado, medidos uma vez só
const ESPERA = 90, plano = d => { const [x0, y0] = J.at(d), [x1, y1] = J.at(d + FURA); return Math.abs(y1 - y0) <= .45*Math.abs(x1 - x0); };   // cava onde a estrada segue de lado: o buraco fica bem na frente dele e o corpo não precisa recuar nem andar de banda (espera até 90 pontos por um trecho assim)
const lado = tr => C(tr.ang) < 0 ? -1 : 1, vira = (tr, a, dt) => { tr.ang += Math.atan2(S(a - tr.ang), C(a - tr.ang))*Math.min(1, dt*9); };
const boca = t => onda(t, [.55, 0], [.95, 1]), fecha = t => 1 - onda(t, [.4, 0], [1, 1]), pulo = t => t > .05 && t < .5 ? 95*S(Math.PI*(t - .05)/.45)*75/480 : 0;   // tamanho do buraco cavando e saindo; altura do pulo de saída
// o buraco abre logo à frente dos pés e ele cava parado: o corpo não anda nem desliza enquanto cava (Hugo, 27/12: "ele deveria ficar parado cavando")
const furo = tr => { const [x, y] = J.at(tr.d); return [x + (tr.mir || 1)*FURA, y]; };
// um passo do relógio; devolve true quando o monstro está numa ação daqui (o jogo não mexe nele)
function passo(tr, dt, S) { if (!tem(tr.kind)) return false; const s = tr.state; tr.vel = S.speed; tr.relogio = (tr.relogio || 0) + dt;
  if (tr.ras) { tr.ras.t += dt; if (tr.ras.fim && tr.ras.t - tr.ras.fim > 1) tr.ras = null; }
  if (s === 'walk') { if (S.mode === 'lost') return false; if (tr.cavaD == null) tr.cavaD = sorteia(tr, S); if (tr.d < tr.cavaD) return false;
    if (tr.d > tr.cavaD + ESPERA + 40) { tr.cavaD = 1e9; return false; } if (tr.d < tr.cavaD + ESPERA && !plano(tr.d)) return false; tr.cavaD = 1e9; tr.state = 'cava'; tr.ct = -VIRA; tr.mir = lado(tr); return true; }
  if (s === 'cava') { const a = tr.ct; tr.ct += dt*J.velK(tr); vira(tr, (tr.mir > 0 ? 44 : 136)*G, dt); tr.buraco = [...furo(tr), boca(tr.ct), 0]; if (a < .34 && tr.ct >= .34) J.SFX.play('construir'); if (tr.ct >= SOME) Object.assign(tr, LIMPA, { state:'tampa' }); return true; }
  if (s === 'tampa') { if (S.parado > 0) return true; tr.ct += dt; if (tr.ct >= CAVA) { tr.buraco = null; tr.d += FURA; tr.state = 'terra'; tr.ct = 0; tr.ras = { de:tr.d, ate:tr.d + tr.fundoL, v:tr.speed*RAPIDO, t:0, fim:0, P:trecho(tr.d, tr.d + tr.fundoL) }; } return true; }
  if (s === 'terra') { if (S.parado > 0) { tr.ras.t -= dt; return true; } tr.ct += dt; tr.d = Math.min(tr.ras.ate, tr.d + tr.ras.v*dt); if (tr.d >= tr.ras.ate) { const [x0] = J.at(tr.d), [x1] = J.at(tr.d + 20); tr.state = 'sai'; tr.ct = 0; tr.ras.fim = tr.ras.t; tr.mir = x1 < x0 - 2 ? -1 : 1; tr.ang = (tr.mir > 0 ? 40 : 140)*G; J.SFX.play('golpe_morte'); } return true; }
  if (s === 'sai') { tr.ct += dt; tr.buraco = [...J.at(tr.d), fecha(tr.ct), pulo(tr.ct)]; if (tr.ct >= SAI) { tr.buraco = null; tr.state = 'walk'; tr.t = 0; } return true; }
  return false; }
// poder em área que cai em cima do monte de terra: ele é arrancado ali mesmo e sai com a barriga à mostra
function desenterra(tr, S) { if (tr.state !== 'terra') return false; const [x0] = J.at(tr.d), [x1] = J.at(tr.d + 20); tr.state = 'sai'; tr.ct = 0; if (tr.ras) { tr.ras.ate = tr.d; tr.ras.fim = tr.ras.t; } tr.mir = x1 < x0 - 2 ? -1 : 1; tr.ang = (tr.mir > 0 ? 40 : 140)*G; J.SFX.play('golpe_morte'); return true; }
const dura = () => 1.75;   // quanto a morte fica na tela

// ---- desenho ----

function quadro(g, folha, n, x, y, mir, luz, m) { const q = D[folha][n]; if (!q) return; const [sx, sy, w, h, ax, ay] = q, k = 1/D.k; g.save(); g.translate(x, y); g.scale(mir*k, k); if (m) { g.translate(0, m[2]*ALTO*D.k); g.rotate(m[3]); g.scale(m[0], m[1]); } let im = IM[folha], X = sx, Y = sy;
  
  if (luz > 0) { if (!tela) { tela = [0, 0].map(() => { const c = document.createElement('canvas'); c.width = c.height = 240; return c; }); } const [c, t] = tela.map(x => x.getContext('2d'));
    for (const q of [c, t]) { q.globalAlpha = 1; q.globalCompositeOperation = 'copy'; q.drawImage(im, sx, sy, w, h, 0, 0, w, h); } t.globalCompositeOperation = 'source-in'; t.fillStyle = CLARAO.cor; t.fillRect(0, 0, w, h);
    for (const [modo, forca] of CLARAO.modos) { c.globalCompositeOperation = modo; c.globalAlpha = forca*luz; c.drawImage(tela[1], 0, 0, w, h, 0, 0, w, h); } im = tela[0]; X = Y = 0; }
  g.drawImage(im, X, Y, w, h, -ax, -ay, w, h); g.restore(); }
// cavar e sair: seis desenhos inteiros que o código inclina, amassa e estica (a conta é a de posa e bicho, em frentes/campanha-fases/bichos/atlas_capelobo.py, e anda nos mesmos 20 quadros por segundo).
// Em quadro pronto na folha ficam só os de dentro do buraco (cortados e escurecidos) e os três últimos da saída, que já são o boneco de andar
const ALTO = 75/480, POSES = { cava:[[0, 'cava_a'], [.26, 'cava_b'], [.46, 'cava_c'], [.64, 'cava_b'], [.8, 'cava_a'], [.98, 'cava_b']], sai:[[0, 'guarda'], [.95, 'tomba'], [1.36, 'guarda'], [1.8, 'pe']] }, POSADO = { cava:20, sai:44 };
const bate = (u, f, d) => u >= 0 && u < d ? f*(1 - u/d)**2 : 0;   // logo depois de trocar de pose o corpo amassa e volta
function posado(n, t) { const P = POSES[n]; let j = P.length - 1; while (j > 0 && P[j][0] > t) j--; const [t0, d] = P[j], u = t - t0;   // -> [desenho, [largura, altura, sobe, inclina]]
  if (n === 'cava') { const v = S(Math.PI*u/((P[j + 1] || [1.96])[0] - t0)); if (d !== 'cava_b') return [d, [1 - .06*v, 1 + .06*v, -16*v, -.07*v]]; const a = bate(u, .1, .12) + .02*v; return [d, [1 + a, 1 - a, 0, .03*v]]; }   // garra no ar: estica e vai um pouco para trás; cravou: amassa e puxa a terra
  const k = onda(t, [.6, 0], [.8, 1], [1.8, .6], [2.1, 0]), a = .12*onda(t, [.46, 0], [.54, 1], [.78, 0]) - .08*onda(t, [0, 1], [.3, 0]) + (t0 && bate(u, .07, .1)) + .025*S(TAU*(t - .62)/.31)*k;
  return [d, [1 + a, 1 - a, -95*S(Math.PI*cl((t - .05)/.45)), .07*S(TAU*(t - .62)/.62)*k]]; }   // balança e respira o tempo todo
const ato = (g, n, u, fps, x, y, mir, luz) => { let i = Math.max(0, Math.floor(u*fps)); if (!D.atos[n + i] && i < POSADO[n]) { const [d, m] = posado(n, i/fps); return quadro(g, 'atos', 'p_' + d, x, y, mir, luz, m); } while (i > 0 && !D.atos[n + i]) i--; quadro(g, 'atos', n + i, x, y, mir, luz); };
// carimbo de terra: o meio em x e a linha 'base' da altura em y
// terra, buraco e poeira; no vulto por cima da torre (Sombra muda) só o corpo aparece
function fx(g, n, x, y, larg, al = 1, amassa = 1, base = .5, gir = 0) { if (Sombra.mudo() || !(al > .01) || !(larg > .5) || !(amassa > .01)) return; const [im, sx, sy, w, h] = FX[n], H = larg*h/w*amassa; g.save(); g.globalAlpha *= Math.min(1, al); g.translate(x, y); if (gir) g.rotate(gir); g.drawImage(im, sx, sy, w, h, -larg/2, -H*base, larg, H); g.restore(); }
const sombra = (g, x, y, rx, alt = 0, f = 1) => { g.save(); g.translate(x, y); Sombra.chao(g, rx, alt, f); g.restore(); };
const ac = (i, k) => { const v = S(i*127.1 + k*311.7 + 11.7)*43758.5453; return v - Math.floor(v); };
function torroes(g, t, ini, fim, cada, x, y, dir, forca, z, base) { for (let n = Math.max(0, Math.ceil((t - 1.3 - ini)/cada)), s = ini + n*cada; s < fim && s <= t; n++, s += cada) { const i = n*7 + base, a = ac(i, 1), b = ac(i, 2), c = ac(i, 3), u = t - s, vy = (62 + 40*b)*forca, vx = dir*(14 + 46*a)*forca + (c - .5)*34, du = 2*vy/230 + .02;
  if (u > du + .22) continue; const q = Math.min(u, du), k = u < du ? 1 : 1 - (u - du)/.22; fx(g, 'torrao' + Math.floor(ac(i, 4)*7), x + (c - .5)*18 + vx*q, y - vy*q + 115*q*q, (3 + 4.2*b)*z*k, 1, 1, .5, (a - .5)*14*q); } }   // terra voando: sobe, cai e some
// a volta inteira, por desenhos: [graus, desenho, espelho, pousa]. Os que pousam são os da folha de andar (o número é o ângulo dela); os outros são os do meio da virada (virada.webp, frentes/viradas)
const LADO = [[-90, -90, 1], [-75, 'm78'], [-60, -60, 1], [-45, 'm45'], [-30, -30, 1], [-18, 'm8'], [-4, 'p3'], [8, 0, 1], [26, 'p27'], [45, 45, 1], [70, 'p75'], [90, 90, 1]];
const VOLTA = [...LADO.map(([a, d, p]) => [a, d, 1, p]), ...LADO.slice(1, -1).reverse().map(([a, d, p]) => [180 - a, d, -1, p])], VE = new WeakMap(), CHEGA = .7, PRESSA = .06;   // CHEGA: s antes de parar no portão; PRESSA: s em cada desenho quando vira para o portão (de costas são 9)
const giro = tr => { let z = VE.get(tr); if (!z) VE.set(tr, z = {}); return z; };
function draw(g, WT, o) { if (!pronto || o.ref && !IM.anda) return; g.save(); g.setTransform(WT); g.globalAlpha = o.alpha ?? 1; g.imageSmoothingQuality = 'high'; corpo(g, o, o.ref); g.restore(); }
function corpo(g, o, tr) { const { x, y } = o; if (!tr) { sombra(g, x, y, 17); const h = 78, w = h*RET.width/RET.height; g.drawImage(RET, x - w/2, y - h, w, h); return; }   /* o quadro 'retrato' da folha saiu com furos: usa o desenho em pé */ const s = tr.state, t = tr.ct, m = tr.mir || 1;
  if (s === 'die') return morre(g, tr, x, y); if (s !== 'walk' && s !== 'atk') tr.visto = null;   // cavando ou saindo da terra, vale a vista da estrada
  if (s === 'cava' && t >= 0 || s === 'tampa') { const [bx, by] = furo(tr), k = onda(t, [.3, 0], [.95, 1]), kb = boca(t), fe = onda(t, [1.95, 0], [2.25, 1]);
    sombra(g, x, y, 17, 0, 1 - onda(t, [.8, 0], [1.4, 1])); if (t < .95) fx(g, 'rastro', bx, by + 1, 46*k, k, .8); if (kb > .02 && fe < 1) fx(g, 'buraco', bx, by - 1, 76*kb, kb*1.6, .92); torroes(g, t, .34, 1.85, .11, bx - 2*m, by - 4, -m, 1.15, 1.25, 200);
    if (t < SOME) ato(g, 'cava', t, 20, x, y, m); if (kb > .02 && fe < 1) fx(g, 'borda', bx, by - 1, 76*kb, kb*1.6, .92); torroes(g, t, .34, 1.85, .1, bx + 12*m, by - 1, -m, .9, 1.25, 0);
    if (fe > .12) fx(g, 'monte0', bx, by + 6, 60*(.45 + .55*fe), 1, .95*fe*(1 + .16*S(Math.PI*Math.min(1, (t - 1.95)/.4))), .8); return; }
  if (s === 'sai' || s === 'terra') VE.delete(tr);   // sai do buraco de frente 3/4: a volta recomeça dali
  if (s === 'terra') { const falta = (tr.ras.ate - tr.d)/tr.ras.v, inch = onda(falta, [0, 1], [.32, 0]), tre = S(t*70)*1.1*inch, b = S(2*Math.PI*2.6*t), [x1] = J.at(tr.d + 8); torroes(g, t + 5, 4.6, 99, .1, x + tre, y - 9, x1 > x ? -1 : 1, .62, 1, 50);
    sombra(g, x + tre, y + 2, 25, 0, .7); fx(g, 'monte0', x + tre, y + 6, 60 - 2.2*b + 9*inch, 1, .95 + .09*b + .22*inch, .8, .035*S(2*Math.PI*1.7*t) + .04*tre); return; }
  if (s === 'sai') { const k = fecha(t), alt = pulo(t), X = x + (t < .05 ? S(t*90)*.8 : 0);
    if (k > .03) fx(g, 'buraco', X, y - 1, 76*k, k*1.6, .92); if (t < .12) fx(g, 'monte0', X, y + 6, 70*(1 + t), 1 - t/.12, 1.15*(1 - 3*t), .8); if (t > .4) { const q = onda(t, [.4, 0], [.55, 1]) - onda(t, [2, 0], [2.3, 1]); fx(g, 'rastro', X, y + 1, 58*(.8 + .2*q), q, .8*(.4 + .6*q)); }
    if (t > .2) sombra(g, X, y, 17, alt, onda(t, [.3, 0], [.5, 1])); if (t < .5) { const v = t/.5, c = onda(v, [0, 0], [.3, 1]); fx(g, 'jorro', X, y + 7, 74*(.82 + .18*c), 1 - onda(v, [.55, 0], [1, 1]), (.62 + .48*c)*(1 - .7*onda(v, [.45, 0], [1, 1])), .86); }
    ato(g, 'sai', t, 20, X, y, m); if (t < .3) fx(g, 'borda', X, y - 1, 76, 1, .92); torroes(g, t, 0, .2, .035, X - 12, y - 6, -1.3, 1.35, 1.2, 120); torroes(g, t, 0, .2, .035, X + 12, y - 6, 1.3, 1.35, 1.2, 160); return; }
  sombra(g, x, y, 17); const bate = o.atk != null, z = giro(tr), vai = bate || s === 'walk' && tr.stop - tr.d < tr.speed*CHEGA, [, n, mir, para] = (z.t = vai ? PRESSA : 0, Inimigos.giro(z, VOLTA, vai ? Math.PI/4 : tr.ang, tr.relogio || 0, tr)); tr.visto = z.visto;   // chegando ao portão, vira nos últimos passos
  if (!bate) z.segura = false; else if (z.gira) z.segura = true; else if (o.atk < (z.atk ?? 0)) z.segura = false; z.atk = o.atk;   // virou com o golpe já correndo: espera o próximo
  if (bate && !z.segura) return ato(g, 'golpe', o.atk*J.golpe.capelobo[1] - (J.golpe.capelobo[1]/2 - .6), 24, x, y, 1);   // a garra chega na porta na hora do dano, em .6
  if (!para) return quadro(g, 'meio', n, x, y - .12*(1 - C(4*Math.PI*o.lt*J.PASSO/VOLTA_PASSO)), mir);   // o corpo segue o sobe e desce da caminhada, sem recomeçar o passo a cada desenho
  if (s === 'cava' || bate) return quadro(g, 'anda', 'p' + n, x, y, mir);
  const f = ((o.lt*J.PASSO/VOLTA_PASSO + (mir < 0 ? .5 : 0)) % 1 + 1) % 1, pesa = GINGA.tomba*S(n*G)*S(TAU*f);
  quadro(g, 'anda', `a${n}_${Math.floor(f*D.fases)}`, x, y, mir, 0, pesa ? [1, 1 + GINGA.sobe*Math.abs(S(n*G))*(.5 - .5*C(2*TAU*f)), 0, -pesa] : null); }
// o golpe final acende como o dos outros (o clarão do jogo, CLARAO no index.html: multiplica a cor, o contorno fica escuro e o corpo não fica transparente), no tempo de relógio, como o dragão
const clarao = tr => { const u = tr.t/(CLARAO.dura*(tr.vel || 1)); return u < 1 ? Math.min(1, 2 - 2*u) : 0; };
function morre(g, tr, x, y) { const t = tr.t, m = tr.mir2 || (tr.mir2 = lado(tr)), k = onda(t, [.26, 0], [.54, 1]), b = tr.buraco, q = b ? 1 - sm(t/.4) : 0; if (q > .03) fx(g, 'buraco', b[0], b[1] - 1, 76*b[2]*q, 1, .92); sombra(g, x - 27*k*m, y, 17 + 13*k, 0, 1 - onda(t, [.95, 0], [1.1, 1])); if (t > .5 && t < .9) { const v = (t - .5)/.4; fx(g, 'poeira', x - 30*m, y, 50 + 30*v, 1 - v, .7); }
  if (t < 1.12) ato(g, 'morte', t, 24, x, y - (b ? b[3]*(1 - sm(t/.18)) : 0), m, clarao(tr));   // cai de costas; a poeira cobre
  [[-15, 3, 24, .02], [-14, -6, 26, 0], [12, -8, 28, .05], [-2, -20, 30, .03], [-24, -14, 20, .1], [22, -18, 20, .08]].forEach(([dx, dy, r, a], j) => { const v = t - .88 - a; if (v > 0 && v < .75) fx(g, 'tufo' + [0, 2, 4][j % 3], x - 32*m + dx*1.95*(.6 + .7*v), y + 12 + dy*1.95 - 16*v, r*1.95*(.4 + .6*Math.min(1, v/.16) + .25*v), v < .3 ? 1 : Math.max(0, 1 - (v - .3)/.45)); }); }
// no chão, antes dos monstros: a faixa de terra revirada que nasce atrás do monte e some da ponta para ele
let PAT = null;
function chao(g, WT, trolls) { if (!pronto) return; for (const tr of trolls) if (tr.ras) { const R = tr.ras, t = R.t + (R.fim ? (R.t - R.fim)*3 : 0), a = Math.max(R.de, R.de + R.v*(t - RASTRO - SECA)), b = Math.min(R.ate, R.de + R.v*(R.fim || R.t)); if (b - a < 2) continue;
  const E = [], F = []; for (const [d, x, y, nx, ny] of R.P) { if (d < a || d > b) continue; const u = t - (d - R.de)/R.v, w = 12.5*Math.sqrt(cl(u/.15)*cl((d - R.de + 1)/26))*Math.max(0, 1 - Math.pow(cl((u - RASTRO)/SECA), 1.2)*1.05), k = cl(w/6), e = w + k*(1.5*S(d*.9 + 1) + 1.1*S(d*.37 + 2.3) + .8*S(d*1.9 + 5)), f = w + k*(1.5*S(d*.9 + 4) + 1.1*S(d*.37 + 9.2) + .8*S(d*1.9 + 20)); E.push(x + nx*e, y + ny*e); F.push(x - nx*f, y - ny*f); }
  if (E.length < 4) continue;
  g.save(); g.setTransform(WT); g.beginPath(); for (let i = 0; i < E.length; i += 2) g.lineTo(E[i], E[i + 1]); for (let i = F.length - 2; i >= 0; i -= 2) g.lineTo(F[i], F[i + 1]); g.closePath(); if (!PAT) { PAT = g.createPattern(solo, 'repeat'); PAT.setTransform(new DOMMatrix().scale(1/2.2)); } g.fillStyle = PAT; g.fill(); g.lineJoin = 'round'; g.lineWidth = 1.5; g.strokeStyle = 'rgb(92,55,34)'; g.stroke();
  for (let d = Math.ceil((R.de + 5)/9)*9; d < b - 4; d += 9) { const u = t - (d - R.de)/R.v - .12, p = ac(d, 5), z = 1 - onda(u, [1.4 + .8*p, 0], [1.8 + .8*p, 1]); if (u <= 0 || z < .05) continue; const [, x, y, nx, ny] = R.P[Math.min(R.P.length - 1, Math.round((d - R.de)/PX))], q = (ac(d, 6) > .5 ? 13 : -13)*(.8 + .35*ac(d, 7)); fx(g, 'torrao' + Math.floor(ac(d, 8)*7), x + nx*q, y + ny*q, (3 + 3.4*p)*z*Math.min(1, u/.1), 1, 1, .5, p*3); }
  g.restore(); } }
return { load, veio, tem, fora, exposto, firme:tr => tr.state === 'sai' || tr.state === 'cava' && tr.ct >= .25, DOBRO, cai, passo, desenterra, dura, pega, draw, chao, aneis, T:{ CAVA, SOME, SAI, EXPOE } };
})();
