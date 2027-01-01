// Chefões, com arte do Gemini em 3 vistas (3/4 frente, perfil, 3/4 costas; o lado esquerdo é espelho).
// Uma folha só por chefão com todas as poses. O fogo é separado do corpo: 8 quadros (chama.png) na ponta do rabo do boitatá e no pescoço da mula.
// Boitatá (ferramentas/prep_chefao_folha.py): rasteja com uma onda que corre pelo corpo e vira por desenhos (VOLTA_B).
// Mula (ferramentas/prep_mula.py): vira a cada 22,5 graus, passo em 8 quadros, galope em 4, e em 3 vistas empina (R), dá coice (C), leva golpe (D) e anda sem fogo (A); a chama tem 3 tamanhos (mulafogo.png). Onda de fogo, brasas, calor do chão e poeira: mulaefeitos.png (ferramentas/prep_mula_efeitos.py).
// Curupira (ferramentas/prep_curupira.py): corpo sem pernas e as pernas quadro a quadro, por vista; a batida e a derrota são desenhos inteiros.
// Sem ctx.filter (o Safari do iPhone não tem): a versão branca do acerto é pré-calculada.
const Chefoes = (() => {
const cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2;
const MEIO = 'boitatavira';   // os desenhos do meio da virada do Boitatá (frentes/viradas)
const VIEW = { right:['right', 1], left:['right', -1], front:['front', 1], back:['back', 1], qfront_r:['qfront', 1], qfront_l:['qfront', -1], qback_r:['qback', 1], qback_l:['qback', -1] };
const IMG = {}, J = {};   // a arte baixa com o jogo já aberto: até chegar, o chefão é só a sombra
const vista = (n, v) => { const r = VIEW[v] || VIEW.right; if (n === 'curupira' && r[0] === 'front' && J.curupira?.front_0) return r; return r[0] === 'front' ? ['qfront', 1] : r[0] === 'back' ? ['qback', 1] : r; };   // boitatá e curupira não têm frente nem costas puras
function contorno(img, d, cor) { const c = document.createElement('canvas'); c.width = img.width + 2*d; c.height = img.height + 2*d; const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(img, d + d*Math.cos(a*Math.PI/8), d + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, d, d); c.pad = d; return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// morte: 3 poses de frente 3/4 (atingido, caindo, caído) antes da nuvem.
// cada chefão tem as folhas dele, pedidas uma onda antes de ele vir (trazOnda, no index.html); a nuvem da morte é de todos e de alguns monstros também
const DE_QUEM = { mula:['mula', 'chama', 'mulafogo', 'mulaefeitos'], boitata:['boitata', MEIO, 'chama'], curupira:['curupira'] }, PEDIDA = {}, CHEGOU = new Set(), tem = k => CHEGOU.has(k);
const umaVez = (n, f) => PEDIDA[n] || (PEDIDA[n] = f().catch(e => { delete PEDIDA[n]; throw e; }));
const nuvem = (base = 'assets/fx/') => umaVez('nuvem', () => Promise.all([0, 1, 2, 3, 4, 5, 6].map(async i => { const im = await loadImg(base + 'tufo' + i + '.png?v=3'), c = contorno(im, 5, '#4a3f38'), sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
    const g = sil.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3f38'; g.fillRect(0, 0, c.width, c.height); sil.pad = 5;
    IMG['tufo' + i] = im; IMG['tufoS' + i] = sil; })));   /* tufos do Gemini: a silhueta escura vai numa camada de baixo para todos, e só a borda de fora da nuvem fica contornada */
const trazFolha = (base, n) => umaVez(n, async () => { const [im, j] = await Promise.all([loadImg(base + n + (n === MEIO ? '.webp?v=8' : '.png?v=30')), fetch(base + n + '.json?v=23').then(r => r.json())]); IMG[n] = im; J[n] = j; });
const load = (base = 'assets/chefoes/', quais = Object.keys(DE_QUEM)) => Promise.all([nuvem(base.replace('chefoes/', 'fx/')), ...quais.map(async k => { await Promise.all(DE_QUEM[k].map(n => trazFolha(base, n))); CHEGOU.add(k); })]);
// escala de cada folha: todas as poses no mesmo tamanho, para o chefão não encolher quando vira
const ESC = { mula:.598, boitata:.66, curupira:.435 };
const NITIDEZ = { mula:.9 };   // a folha da Mula guarda 90% dos pixels do desenho (o que a tela do celular mostra); W, H e âncoras do json seguem no tamanho cheio
const escala = (n, k) => (k || 1)*ESC[n];
// troca de vista: o corpo estreita, troca no meio e abre de novo (como o dragão), em vez de trocar num quadro só. Na meia-volta estreita mais.
// GIRO.t tem que ser menor que a espera entre duas vistas (VIRA_CHEFE no index.html): um giro nunca começa no meio do outro
const GIRO = { t:.28, volta:.34, vizinha:.18 };   // só o Curupira: o Boitatá vira por desenhos (VOLTA_B)
// entre duas vistas vizinhas do mesmo lado ele passa pelo desenho do meio (31/12: 67 e 112 graus, frentes/viradas), sem apertar: vista antiga, meio, vista nova, um terço do giro cada. Na meia-volta e com o porrete erguido continua o aperto
const MEIO_C = { qfront:{ right:'mfront' }, right:{ qfront:'mfront', qback:'mback' }, qback:{ right:'mback' } }, PERNA_DE = { mfront:'qfront', mback:'qback' };   // PERNA_DE: de que vista são as pernas do desenho do meio
// o porrete fica sempre na mão direita: andando para a esquerda entra o desenho próprio (nome + L, gravado espelhado), e não o espelho do outro lado
const lado = (nm, mir, pose = '0') => mir < 0 && J.curupira[nm + 'L_' + pose] ? nm + 'L' : nm;
function vira(o, nm, mir, comMeio) { if (!o.ref) return [nm, mir, 1];
  const z = o.ref.giro || (o.ref.giro = { nm, mir, nm0:nm, mir0:mir, t:-9 });
  if (z.nm !== nm || z.mir !== mir) { z.nm0 = z.nm; z.mir0 = z.mir; z.nm = nm; z.mir = mir; z.t = o.tempo; z.seco = !!J.curupira.front_0 && comMeio && ([z.nm0, nm].includes('front') || z.mir0 !== mir && z.nm0 === 'qfront' && nm === 'qfront') || z.mir0 === mir; }
  const f = (o.tempo - z.t)/GIRO.t; if (f < 0 || f >= 1) return [nm, mir, 1];
  if (comMeio && z.mir0 !== mir && J.curupira.front_0) {   // a frente é de um lado e do outro: dela para o três quartos troca direto; de um três quartos para o outro passa por ela
    if (z.nm0 === 'front' || nm === 'front') return f < .5 ? [z.nm0, z.mir0, 1] : [nm, mir, 1];
    if (z.nm0 === 'qfront' && nm === 'qfront') return f < 1/3 ? [z.nm0, z.mir0, 1] : f < 2/3 ? ['front', 1, 1] : [nm, mir, 1]; }
  else if (comMeio && (z.nm0 === 'front' || nm === 'front')) return f < .5 ? [z.nm0, mir, 1] : [nm, mir, 1];
  const meio = comMeio && z.mir0 === mir && MEIO_C[z.nm0]?.[nm]; if (meio && J.curupira[meio + '_0']) return [f < 1/3 ? z.nm0 : f < 2/3 ? meio : nm, mir, 1];
  const g = 1 - (z.mir0 !== mir ? GIRO.volta : GIRO.vizinha)*Math.sin(Math.PI*f); return f < .5 ? [z.nm0, z.mir0, g] : [nm, mir, g]; }
// uma chama viva: quadro do ciclo, base presa em (x, y), ang = inclinação do corte, vento = para trás (o fogo deita quando corre). Em px da folha do chefão.
function chama(ctx, x, y, t, k, ang, vento, f = 'chama', pre = '') { const N = 8, I = J[f][pre + Math.floor(((t*12) % N + N) % N)], rad = Math.PI/180, gira = Math.max(0, ang - 25), incl = Math.min(ang, 25);
  ctx.save(); ctx.translate(x, y); ctx.rotate(gira*rad); ctx.transform(1, Math.tan(incl*rad), vento, 1, 0, 0); ctx.scale(k*(1 + 1.2*Math.max(0, vento)), k*(1 + .05*Math.sin(t*9))); ctx.drawImage(IMG[f], I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
// ataque (o golpe conta no meio do ciclo, em .5): prepara (E: a mula empina, o boitatá recolhe o pescoço), golpeia (P: pisoteia, dá o bote) e volta
const GOLPE = { arma:.46, solta:.74 };
const FOGO = { boitata:.36 };   // tamanho da chama no rabo
// Boitatá: as vistas em que ele fica, [graus, desenho, espelho, pousa]. De um lado para o outro ele vira num movimento só (viraCobra): quando a curva pede, dispara e termina, sem esperar a estrada.
const VOLTA_B = [[0, 'right', 1, 1], [45, 'qfront', 1, 1], [135, 'qfront', -1, 1], [180, 'right', -1, 1], [-135, 'qback', -1, 1], [-45, 'qback', 1, 1]]; VOLTA_B.t = .06; VOLTA_B.folga = 26;   // folga: graus a mais para trocar de vista (a do jogo é 14): numa curva leve a cabeça ia para o 3/4 e voltava logo depois
// VIRA, em partes de t (s): frente, quando o rosto aparece; troca, quando o corpo passa para o outro lado, no quadro mais rápido da cabeça; lado, quando ela já olha para o outro lado
const VIRA = { t:.28, frente:.24, troca:.36, lado:.47, HX:{ nq:73, nc:73, nf:55 }, NUCA:35.8, SOBRA:52, LARGO:167 };   // HX: do pé à cabeça, em px da folha; ela atravessa o meio sem pular; NUCA: onde a peça do pescoço acaba; SOBRA: até onde o corpo entra por baixo dela; LARGO: da nuca à ponta do rabo
const suave = k => { k = cl(k); return k*k*(3 - 2*k); };
// os pontos do corpo a cada 2 px do caminho e sem quina: passa vez, cada ponto vai para a média dos vizinhos (as pontas ficam)
function macio(Q, vez) { const P = []; let falta = 0; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!d) continue; let k = falta; for (; k < d; k += 2) { const f = k/d; P.push([a[0] + (b[0] - a[0])*f, a[1] + (b[1] - a[1])*f, a[2] + (b[2] - a[2])*f]); } falta = k - d; } P.push([...Q[Q.length - 1]]);
  for (let n = 0; n < vez; n++) for (const e of [4, 2]) { const O = P.map(q => [q[0], q[1]]); for (let i = 1; i < P.length - 1; i++) { const m = Math.min(e, i, P.length - 1 - i); P[i][0] = (O[i - m][0] + O[i][0] + O[i + m][0])/3; P[i][1] = (O[i - m][1] + O[i][1] + O[i + m][1])/3; } } return P; }
// v.p de 0 a 1; de: para que lado ele olhava; costas: vira de costas para a tela. A cabeça puxa, o pescoço vai atrás e o corpo escorre por uma dobra (b) até o rabo passar por ela: o corpo dobra, mas nunca muda de grossura nem é apertado.
function viraCobra(ctx, v, w, t, sombra) { const p = v.p, A = J[MEIO], IM = IMG[MEIO], K = A.caminho, V = VIRA, pre = p < V.troca, m = pre ? 1 : -1, nome = v.costas ? 'nc' : p < V.frente || p >= V.lado ? 'nq' : 'nf', hx = V.HX[nome];
  const vai = pre ? (p/V.troca) ** 1.6 : cl(1 - (p - V.troca)/(.86 - V.troca)) ** 2, H = m*73*(1 - vai), pende = (v.costas ? -8 : 18)*vai, tx = H - m*(hx + (v.costas ? 10*vai : 0)), a = tx + m*(V.NUCA - pende), u = cl((p - V.troca)/(1 - V.troca));
  ctx.save(); ctx.scale(v.de, 1); ctx.transform(1, 0, -.035*Math.sin(w*.5)*(1 - 2*suave(p)), 1, 0, 0);
  const onda = x => { const k = cl((30 - x)/135); return 9*k*k*(3 - 2*k)*Math.sin((x + 134)*.045 + w); }, Q = [];
  let i0 = 0; while (K[i0][0] > V.SOBRA) i0++;
  if (pre) for (let i = i0; i < K.length; i++) { const [x, y] = K[i], k = cl((V.NUCA - x)/V.LARGO); Q.push([m*x + (a - m*V.NUCA)*(1 - suave(k)), y + onda(x), i*3]); }
  else { const R = (12 + 18*suave((u - .1)/.22))*Math.min(1, .3 + u/.2)*Math.sqrt(cl((1.04 - u)/.3)), baixa = 1 - .95*suave(u/.3)*(1 - suave((u - .6)/.4)), Lb = 3.3*R, rabo = -131 + 262*suave(u ** 1.05), b = Math.max((V.LARGO - Lb + a + rabo)/2, a + 26*suave(u/.3)*(1 - u)), cheio = b - a + Lb + b - rabo;
    const D0 = b - a, iB = K.findIndex(q => V.NUCA - q[0] >= D0), yB = iB < 0 ? K[K.length - 1][1] : K[iB][1] + onda(K[iB][0]);
    for (let i = i0; i < K.length; i++) { const n = Math.max(1, Math.ceil(3/1.5)); for (let j = 0; j < n; j++) { const f = j/n, k1 = K[Math.min(i + 1, K.length - 1)], x = K[i][0] + (k1[0] - K[i][0])*f, y = K[i][1] + (k1[1] - K[i][1])*f, D = V.NUCA - x, D1 = b - a, P = D + (cheio - V.LARGO)*suave((D - D1 + 10)/70), yy = y + onda(x), ergue = 4*suave((u - .27)/.25)*suave((P - D1 - Lb*.35)/44), y2 = yB + baixa*(yy - yB) - ergue;   // ergue: a ponta do rabo passa por cima da dobra, à vista, e não some atrás dela; baixa: do outro lado da dobra o corpo vai mais reto, senão a onda dele fecha a dobra
      if (P < D1) Q.push([a + P, yy, (i + f)*3]); else if (P < D1 + Lb) { const g = (P - D1)/Lb*Math.PI; Q.push([b + 1.1*R*Math.sin(g), yy + (y2 - yy)*suave(g/1.3) - R*(1 - Math.cos(g)), (i + f)*3]); } else Q.push([b - (P - D1 - Lb), y2 - 2*R, (i + f)*3]); } } }
  const C = macio(Q, u > 0 ? 4 : 1), T = A.tubo, Dz = A.dorso, meia = T[3]/2, N = C.length;
  const G = C.map((q, i) => { const e = C[Math.max(0, i - 2)], g = C[Math.min(N - 1, i + 2)]; return Math.atan2(g[1] - e[1], g[0] - e[0]); }), M = meia + 2;
  const fatia = i => { const q = C[i], r = C[i + 1], ga = G[i]; let dg = G[i + 1] - ga; dg -= Math.round(dg/6.2832)*6.2832; const g = ga + dg/2, dx = Math.cos(g), dy = Math.sin(g), L = Math.max(.5, r[2] - q[2]), ks = Math.max(.5, Math.hypot(r[0] - q[0], r[1] - q[1])/L), vs = dx > 0 ? 1 : -1, sobra = Math.abs(dg)*M/ks;
    const x0 = Math.max(0, q[2] - sobra/2 - .5), larg = Math.min(L + 1.7 + sobra, T[2] - x0), d = x0 - q[2]; if (larg <= 0) return; ctx.save();
    // numa dobra cada fatia é uma cunha: larga por fora, fechada por dentro. Sem o recorte, os cantos dela saíam do contorno
    if (Math.abs(dg) > .03) { const ax = -Math.sin(ga)*M, ay = Math.cos(ga)*M, bx = -Math.sin(ga + dg)*M, by = Math.cos(ga + dg)*M, ex = dx*.8, ey = dy*.8; for (const l of [1, -1]) { if (l > 0) ctx.beginPath(); ctx.moveTo(q[0] - ex, q[1] - ey); ctx.lineTo(q[0] + ax*l - ex, q[1] + ay*l - ey); ctx.lineTo(r[0] + bx*l + ex, r[1] + by*l + ey); ctx.lineTo(r[0] + ex, r[1] + ey); ctx.closePath(); } ctx.clip(); }
    ctx.transform(dx*ks, dy*ks, -dy*vs, dx*vs, q[0], q[1]); const lado = suave((Math.abs(dx) - .08)/.58);   // de pé só se veem as costas; a barriga entra por cima aos poucos, sem o fundo vazar
    if (lado < 1) ctx.drawImage(IM, Dz[0] + x0, Dz[1], larg, Dz[3], d, -meia, larg, Dz[3]); if (lado > 0) { ctx.globalAlpha *= lado; ctx.drawImage(IM, T[0] + x0, T[1], larg, T[3], d, -meia, larg, T[3]); } ctx.restore(); };
  const pescoco = () => { const [sx, sy, W, h, ax, ay] = A[nome]; ctx.save(); ctx.translate(tx, 0); ctx.scale(m, 1); const sobe = y => nome === 'nf' ? -5*(1 - suave((y - ay + 130)/70)) : 0; for (let y = 0; y < h; y += 5) { const d = -pende*suave((y - ay + 112)/85), d2 = -pende*suave((y + 5 - ay + 112)/85), hh = Math.min(5.8, h - y); ctx.save(); ctx.transform(1, 0, (d2 - d)/5, 1, d, y - ay + sobe(y)); ctx.drawImage(IM, sx, sy + y, W, hh, -ax, 0, W, hh); ctx.restore(); } ctx.restore(); };
  const [fx, fy] = C[N - 1]; v.x0 = Math.min(H - 45, ...Q.map(q => q[0])); v.x1 = Math.max(H + 45, ...Q.map(q => q[0])); v.H = H; v.rabo = fx; v.longo = C.reduce((n, q, i) => i ? n + Math.hypot(q[0] - C[i - 1][0], q[1] - C[i - 1][1]) : 0, 0);
  const X = [tx + m*(100 - pende), ...C.slice(0, Math.ceil(N*.72)).map(q => q[0])], g0 = Math.min(...X) - 18, g1 = Math.max(...X) + 18, meio = Math.sin(Math.PI*p); sombra((v.x0 + v.x1)/2*(1 - meio) + (g0 + g1)/2*meio, v.x1 - v.x0);   // no meio da virada a sombra fica sob a parte grossa, não sob a ponta do rabo
  const chamaR = () => chama(ctx, fx, fy + 2, t, FOGO.boitata, 25, .12 - .24*suave(p) + .5*Math.sin(Math.PI*cl(p*1.1)) ** 2);
  chamaR(); for (let i = N - 2; i >= 0; i--) fatia(i); pescoco();
  ctx.restore(); }
const ENROLA = .12, RABO = { vel:9, x:.16, y:5 }, CHEGA_B = .8, ONDE = {};   // ENROLA: s de corpo esticado a enrolado, no portão; RABO: ao trocar de vista o rabo chega depois do corpo: vel, quanto alcança por segundo; x, até onde ele pode ficar para trás (parte do comprimento dele); y, px da folha; CHEGA_B: s antes de parar no portão em que ele vira; ONDE: onde e como o Boitatá foi desenhado por último
// no portão, só no desenho (ele para e bate no mesmo ponto): freia nos últimos passos, espera o golpe a ESPERA px da estrada e no bote chega a BOTE, com a boca no portão e não em quem está no muro.
// Com o escudo ligado, o bote vai até a cúpula. falta: px até onde ele para; ciclo: s de um golpe ao outro; VEL_REC: px por segundo, para nada pular quando o escudo liga ou some
const RECUO = { espera:68, bote:67, passa:18, cupula:28, vel:450 };   // passa: para um pouco antes e, enquanto a cabeça recua para se armar, o peito acaba de chegar
function recua(tr, ciclo, falta, escudo, T) { if (T === tr.recT) return tr.recB; const [E, B] = escudo ? [RECUO.cupula, 0] : [RECUO.espera, RECUO.bote]; let v = tr.recB || 0;
  if (tr.state === 'atk') { const f = tr.t % ciclo/ciclo; v = E + RECUO.passa*Math.exp(-8*tr.t) + (B - E)*(f < GOLPE.arma ? 0 : f < GOLPE.solta ? ease(cl((f - GOLPE.arma)*ciclo/.08)) : 1 - ease(cl((f - GOLPE.solta)*ciclo/.16))); }
  else if (tr.state === 'walk') v = (E + RECUO.passa)*cl(1 - falta/(2.2*(E + RECUO.passa))) ** 2;
  const m = tr.recT == null ? 1e9 : RECUO.vel*Math.abs(T - tr.recT); tr.recT = T; return tr.recB = (tr.recB || 0) + Math.max(-m, Math.min(m, v - (tr.recB || 0))); }
function folha(ctx, WT, o) {
  const n = o.kind, tr = o.ref, s = escala(n, o.k), a0 = o.atk, t = (o.vivo ?? o.lt), z = tr && (tr.giro || (tr.giro = {})); let [nm, mir] = vista(n, o.view), meio = false, a = a0;
  if (z) { const T = o.tempo || 0; let ang = o.ang ?? tr.ang ?? 0; if ((a != null || tr.state === 'walk' && tr.stop - tr.d < tr.speed*CHEGA_B) && Math.sin(ang) < 0) ang = Math.cos(ang) < 0 ? Math.PI : 0;   // de costas o rabo muda de lado entre o recuo e o bote: ataca de lado
    const v = tr.olha; if (v && v.t > 0 && a == null) { const c = Math.cos(ang); if (Math.sin(ang) < -.2) ang = v.lado < 0 ? Math.PI : 0; else if (c*v.lado < -.3) ang = c < 0 ? Math.PI*.75 : Math.PI/4;   // olhar de fogo: os olhos têm que aparecer. De costas, vira para o lado do alvo; com o alvo atrás da cabeça, mostra o rosto
      if (z.olhou !== v) { z.olhou = v; const N = VOLTA_B.length, d = Math.abs((z.g ?? 0) - VOLTA_B.reduce((m, r, k) => Math.cos(r[0]*Math.PI/180 - ang) > Math.cos(VOLTA_B[m][0]*Math.PI/180 - ang) ? k : m, 0)); z.t = Math.min(.06, .15/Math.max(1, Math.min(d, N - d))); } } else z.t = 0;   // chega lá antes de o fogo sair (OLHAR.vira, 0,2 s), por mais desenhos que tenha no caminho
    const antes = z.g, parado = tr.state === 'walk' && !(v && v.t > 0) && z.dv === tr.d, dv = Math.max(0, Math.min(.1, T - (z.tv ?? T))); z.dv = tr.d; z.tv = T;
    if (z.v) { if (!parado) z.v.p += dv/z.v.dura; if (z.v.p >= 1) { z.v = null; z.rabo = null; } }
    const q = z.v ? VOLTA_B[z.g] : Inimigos.giro(z, VOLTA_B, ang, T, tr); [, nm, mir] = q; if (antes != null && antes !== z.g && VOLTA_B[antes][2] !== mir) z.v = { p:dv/VIRA.t/2, de:-mir, costas:nm === 'qback', dura:v && v.t > 0 ? .16 : VIRA.t };
    if (z.v && z.visto) { const meia = z.v.p < VIRA.troca; z.visto[1] = meia ? z.v.de : -z.v.de; }   // o fogo e o veneno no corpo seguem o lado em que ele está
    if (a == null) z.segura = false; else if (z.gira || z.v) z.segura = true; else if (a < (z.atk ?? 0)) z.segura = false; z.atk = a;   // virou com o golpe já correndo: espera o próximo
    const dt = Math.max(0, T - (z.te ?? T)); z.te = T; if (z.segura) a = null; z.e = cl((z.e || 0) + (a != null ? dt : -dt)/ENROLA);
    if (!meio && (a != null ? z.e < 1 : z.e > 0)) { if (J[MEIO]['e' + nm]) { nm = 'e' + nm; meio = true; } }
    z.sombra = (z.sombra ?? 70) + ((a == null ? 70 : 58) - (z.sombra ?? 70))*Math.min(1, dt*14); }
  const w = o.lt*5, pose = a != null ? (a >= GOLPE.arma && a < GOLPE.solta ? 'P' : 'E') : Math.floor(t*6) % 2 ? 'A' : 'B', f0 = meio ? MEIO : n, liso = meio;
  if (z) { const v = tr.visto || (tr.visto = []); v[0] = (a != null || /^e/.test(nm) ? pose === 'P' ? 'P_' : 'E_' : '') + z.visto[0]; v[1] = z.visto[1]; }
  if (z && z.v && a == null) { const v = z.v; ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
    ctx.globalAlpha = o.alpha ?? 1; ctx.scale(s, s); viraCobra(ctx, v, w, t, (x, larg) => { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x + x*v.de*s, o.y - 6); Sombra.chao(ctx, Math.max(46, larg*.28)*(o.k || 1), 0, o.alpha ?? 1, .28); ctx.restore(); }); ctx.restore(); Object.assign(ONDE, { x:o.x, y:o.y, nm:v.costas ? 'qback' : 'qfront', mir:1, puxa:v.H/73*v.de }); return; }
  if (z) Object.assign(ONDE, { x:o.x, y:o.y, nm:/^e/.test(nm) ? nm.slice(1) : nm, mir, puxa:1 });
  const I = meio ? J[MEIO][nm] : J[n][nm + '_' + pose], [sx, sy, W, H, ax, ay, F] = I;
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  ctx.save(); ctx.translate(0, (o.salto || 0) - 6); Sombra.chao(ctx, (z ? z.sombra : 70)*(o.k || 1), o.salto || 0, o.alpha ?? 1, .28); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1; ctx.scale(mir*s, s);
  if (z) { const e = a != null || nm[0] === 'e', fr = pose === 'P' || tr.state === 'die' ? null : W - ax, T = o.tempo || 0; z.fx = (z.fx || 0)*Math.exp(-8*cl(T - (z.tf ?? T))); z.tf = T;   // ao se enrolar no portão o focinho recua aos poucos e o corpo chega debaixo dele
    if (fr != null && z.fr != null && z.fn !== nm + e && (e || z.fe)) z.fx += (z.fr - fr)*.75; z.fr = fr; z.fn = nm + e; z.fe = e; if (fr != null && z.fx) ctx.translate(z.fx, 0); }
  if (!meio && a != null) {   // peso: recolhe, dá o bote e assenta
    const e = a < GOLPE.arma ? a/GOLPE.arma : a < GOLPE.solta ? (a - GOLPE.arma)/(GOLPE.solta - GOLPE.arma) : (a - GOLPE.solta)/(1 - GOLPE.solta);
    if (pose === 'P') { const b = Math.exp(-6*e); ctx.translate(8*(1 - b) + 10*b*Math.sin(Math.PI*cl(e*4)), 0); ctx.scale(1 + .07*b, 1 - .09*b); }
    else if (a < GOLPE.arma) { const b = Math.sin(Math.PI*cl(e/.5)); ctx.translate(-8*ease(e), 0); ctx.scale(1 + .03*b, 1 - .05*b); }
    else { const b = Math.exp(-5*e); ctx.scale(1 + .04*b, 1 - .05*b); } }
  else if (!meio) ctx.transform(1, 0, -.035*Math.sin(w*.5), 1, 0, 0);   // balança o pescoço de leve
  ctx.translate(-ax, -ay);
  // onda que corre da nuca para o rabo: colunas inclinadas que se encaixam (sem degrau na borda). A cabeça e o pescoço não ondulam.
  const onda = x => { const k = cl((W*.62 - x)/(W*.5)); return 9*k*k*(3 - 2*k)*Math.sin(x*.045 + w); };
  // na virada o rabo fica onde estava e alcança o corpo aos poucos: as colunas da nuca (X0) até a ponta do rabo andam de lado e de altura, cada vez mais para a ponta
  const X0 = ax + 56, LR = F ? X0 - F[0] : 0; let rx = 0, ry = 0;
  if (z) { const x = F ? (F[0] - ax)*mir : 0, y = F ? F[1] - ay : z.rabo ? z.rabo[1] : 0, T = o.tempo || 0, d = cl((T - (z.tr ?? T))/.1)*.1, R = z.rabo || (z.rabo = [x, y]), k = 1 - Math.exp(-RABO.vel*d); z.tr = T; if (a != null || tr.state === 'die') { R[0] = x; R[1] = y; }
    R[0] += (x - R[0])*k; R[1] += (y - R[1])*k; if (F) { const lx = RABO.x*Math.max(0, LR); rx = Math.max(-lx, Math.min(lx, (R[0] - x)*mir)); ry = Math.max(-RABO.y, Math.min(RABO.y, R[1] - y)); if (Math.abs(rx) < .3) rx = 0; if (Math.abs(ry) < .3) ry = 0; } }
  const pesoR = x => { const k = LR > 0 ? cl((X0 - x)/LR) : 0; return k*k*(3 - 2*k); }, dX = x => x + rx*pesoR(x), dY = x => (liso ? 0 : onda(x)) + ry*pesoR(x);
  const corpo = src => { if (a != null || liso && !rx && !ry) { ctx.drawImage(src, sx, sy, W, H, 0, 0, W, H); return; }
    const T = 8, fim = Math.max(liso ? 0 : W*.62, rx || ry ? X0 : 0); let x = 0; for (; x < fim; x += T) { const x0 = dX(x), y0 = dY(x), L = Math.min(T + 1.8, W - x); ctx.save(); ctx.transform((dX(x + T) - x0)/T, (dY(x + T) - y0)/T, 0, 1, x0, y0); ctx.drawImage(src, sx + x, sy, L, H, 0, 0, L, H); ctx.restore(); }
    ctx.drawImage(src, sx + x, sy, W - x, H, x, 0, W - x, H); };
  if (z) z.vento = (z.vento || 0)*.82;
  const fogo = () => chama(ctx, a == null ? dX(F[0]) : F[0], F[1] + (a == null ? dY(F[0]) : 0), t, FOGO[n], F[3], (a != null ? (pose === 'P' ? .15 : 0) : .12) + (z ? z.vento : 0) + .06*Math.sin(t*5));
  if (F && !F[4]) fogo(); corpo(IMG[f0]); if (F && F[4]) fogo();   // de costas o rabo vem para a frente do corpo: a chama também
  ctx.restore();
}
// ---- Mula sem cabeça ----
// rumo em passos de 22,5 graus: 0 de frente, 4 de lado, 8 de costas; negativo é para a esquerda (espelho). A 7 não tem desenho: fica a 6 e troca no meio do caminho.
const RUMO = { front:0, qfront_r:2, right:4, qback_r:6, back:8, qback_l:-6, left:-4, qfront_l:-2 };
const MULA = { vira:.075, viraGalope:.05, arranca:.1, passo:78/30.3, galope:88/30.3, sombra:[30, 34, 40, 43, 44, 43, 40, 34, 30] };   // vira: s por passo do giro, no máximo (a curva da estrada costuma ser mais lenta); arranca: s recolhendo as patas antes do galope; passo e galope: caminho de um ciclo (o relógio lt anda 1 a cada 30,3 px)
// no portão ela dá as costas para ele: o coice é com as patas de trás
// o rumo segue o ângulo da estrada (o.ang) aos poucos, não a vista de 45 graus: a curva passa por todos os desenhos
function rumo(o) { const r = RUMO[o.view] ?? 4, alvo = o.atk != null ? (r > 0 ? r - 8 : r + 8) : o.ang != null ? ((90 - o.ang*180/Math.PI)/22.5 + 40) % 16 - 8 : r; if (!o.ref) return [alvo, false, alvo < 0 ? -1 : 1];
  const z = o.ref.rumo || (o.ref.rumo = { a:alvo, t:o.tempo, lado:alvo < 0 ? -1 : 1, v:null }), d = (alvo - z.a + 24) % 16 - 8, p = Math.max(0, Math.min(.1, o.tempo - z.t))/(o.corre > 0 ? MULA.viraGalope : MULA.vira);
  z.t = o.tempo; z.a = Math.abs(d) <= p ? alvo : z.a + Math.sign(d)*p; if (z.a > 8) z.a -= 16; else if (z.a <= -8) z.a += 16; if (Math.abs(z.a) >= 1 && Math.abs(z.a) <= 7) { const l = Math.sign(z.a); z.lado = l; } return [z.a, Math.abs((alvo - z.a + 24) % 16 - 8) > .3, z.lado]; }
// largura do corpo, avanço do pescoço e altura em cada vista. Entre duas vistas o desenho estica e se inclina até a medida do meio do caminho: a troca não dá salto
const MEDIDA = [], medida = v => MEDIDA[v] || (MEDIDA[v] = v === 7 ? [medida(6), medida(8)].reduce((a, b) => a.map((n, i) => (n + b[i])/2)) : (I => [I[2], I[6][0] - I[4], I[5] - I[6][1]])(J.mula[v + '_0'])), entre = a => { const i = Math.min(7, Math.floor(a)), k = a - i, A = medida(i), B = medida(i + 1); return A.map((n, j) => n + (B[j] - n)*k); };
// a chama do pescoço: 3 tamanhos (nivel 0, 1, 2), um pulo quando cresce, e some quando o gelo apaga
const CHAMA_M = [['chama', '', .9], ['mulafogo', 'M', .88], ['mulafogo', 'G', .97]];
// (x, y): base no mundo já com a escala s; dir: para que lado ela olha. O fogo é puxado pelo movimento: fica para trás quando ela anda ou vira, passa um pouco do ponto e volta
function fogoMula(ctx, o, F, t, x, y, s, dir, pesc) { const n = o.nivel || 0, z = o.ref ? o.ref.fogoZ || (o.ref.fogoZ = { n, k:o.apagada ? 0 : 1, t:o.tempo, pulo:-9, c:o.carga || 0, x:o.x + x, y:o.y + y, l:0, vl:0 }) : null; let k = 1, q = n, l = 0;
  if (z) { const dt = Math.max(0, Math.min(.1, o.tempo - z.t)); z.t = o.tempo; if ((o.carga || 0) > z.c || n > z.n) z.pulo = o.tempo; z.c = o.carga || 0;
    if (dt > 0) { const vx = (o.x + x - z.x)/dt; z.x = o.x + x; const alvo = Math.abs(vx) > 900 ? z.l : Math.max(-.34, Math.min(.34, -vx*.0021)); for (let i = 0; i < 4; i++) { z.vl += ((alvo - z.l)*120 - z.vl*13)*dt/4; z.l += z.vl*dt/4; } } l = z.l;
    if (o.apagada) z.k = Math.max(0, z.k - dt*6); else { z.n = n; z.k = Math.min(1, z.k + dt*3); } q = z.n; const e = o.tempo - z.pulo; k = z.k*(1 + .3*Math.exp(-5*e)*Math.cos(9*e)); }
  if (o.aviso != null) k *= 1 + .45*o.aviso + .05*Math.sin(t*40);
  if (k > .06 && F) { const [f, pre, tam] = CHAMA_M[q]; if (o.teto != null && q) { const alt = i => { const [f, p, m] = CHAMA_M[i]; return J[f][p + '0'][5]*m; }; k *= Math.min(1, Math.max(alt(0)/alt(q), (o.teto - pesc)/(alt(q)*s))); }   // debaixo dos botões do alto a chama não passa do tamanho da menor
    ctx.save(); ctx.translate(x, y); ctx.scale(dir*s, s); chamaMula(ctx, t, tam*k, F, -dir*l + .04*Math.sin(t*5), f, pre); ctx.restore(); } }
// a chama da Mula sobe reta: só a base acompanha a inclinação do corte (em colunas, esticando de baixo para cima), em vez de o fogo inteiro entortar junto. vento: quanto o topo vai para trás
function chamaMula(ctx, t, k, F, vento, f, pre) { const I = J[f][pre + Math.floor(((t*12) % 8 + 8) % 8)], ang = Math.min(34, F[3]), tan = Math.tan(ang*Math.PI/180), meia = F[2]*.55/k, L = 3;
  ctx.save(); ctx.rotate(Math.max(0, F[3] - 34)*.55*Math.PI/180); ctx.transform(1, 0, vento, 1, 0, 0); ctx.scale(k*(1 + .5*Math.abs(vento)), k*(1 + .05*Math.sin(t*9)));
  for (let x = 0; x < I[2]; x += L) { const w = Math.min(L, I[2] - x), dy = tan*Math.max(-meia, Math.min(meia, x + w/2 - I[4])); ctx.drawImage(IMG[f], I[0] + x, I[1], w, I[3], x - I[4], -I[5], w + (x + w < I[2] ? .5 : 0), I[3]*(I[5] + dy)/I[5]); }
  ctx.restore(); }
// ---- efeitos soltos da Mula (mulaefeitos.png, N px da folha por unidade do mapa) ----
const NE = 1.3, solto = (ctx, n, x, y, kx, ky = Math.abs(kx), gira = 0) => { const I = J.mulaefeitos[n]; ctx.save(); ctx.translate(x, y); if (gira) ctx.rotate(gira); ctx.scale(kx/NE, ky/NE); ctx.drawImage(IMG.mulaefeitos, I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); };
const calor = (ctx, x, y, rx, ry, a) => { const I = J.mulaefeitos.H; ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(IMG.mulaefeitos, I[0], I[1], I[2], I[3], x - rx, y - ry, 2*rx, 2*ry); ctx.restore(); };
// a explosão: a onda nasce nas patas e corre rente ao chão até o raio, freando; depois o anel se rompe e cada pedaço encolhe no seu tempo. O fogo é sempre cheio.
// lado: -1 a metade de trás do anel (vai antes do corpo); 1 a 3, faixas da metade da frente, de cima para baixo: cada uma entra na fila pelo seu chão, e torre ou monstro no meio fica na frente do fogo de trás e atrás do da frente
const ONDA = { abre:.32, rompe:.34, some:.9 }, FAIXA = [0, .35, .7, 2];
function explosao(ctx, f, lado) { if (!tem('mula') || f.t >= ONDA.some) return; const E = J.mulaefeitos; ctx.save(); ctx.translate(f.x, f.y - 10);
  if (f.t < ONDA.rompe) { const R = f.r*(.14 + .86*(1 - (1 - cl(f.t/ONDA.abre)) ** 1.8)); let i = 0; while (i < 3 && R > Math.sqrt(E['O' + i][6]*E['O' + (i + 1)][6])) i++;
    if (i || lado < 0) { if (i) { const h = R*.87, y0 = lado < 0 ? -400 : h*FAIXA[lado - 1] - 1;   /* 1 de sobra: sem risco entre as faixas */ ctx.beginPath(); ctx.rect(-400, y0, 800, (lado < 0 ? 0 : h*FAIXA[lado]) - y0); ctx.clip(); } solto(ctx, 'O' + i, 0, 0, R/E['O' + i][6]); } }
  else { const e = f.t - ONDA.rompe; for (let i = 0; E['Q' + i]; i++) { const [,,,,,, x, y] = E['Q' + i], q = e/(.18 + .36*rnd(i + 3)), k = f.r/170*1.5*(1 - q*q); if (q >= .92 || (y < 0 ? -1 : y < 148*.35 ? 1 : y < 148*.7 ? 2 : 3) !== lado) continue; const px = x*f.r/170*(1 + .1*e), py = y*f.r/170*(1 + .1*e); solto(ctx, 'Q' + i, px, py, k);
      const I = J.mulafogo['M' + Math.floor(f.t*12 + i*3) % 8], h = (.34 - .012*i)*(1 - q*q)*(.75 + .4*rnd(i + 60)); ctx.save(); ctx.translate(px, py); ctx.scale(i % 2 ? h : -h, h); ctx.drawImage(IMG.mulafogo, I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); } }
  ctx.restore(); }
// foco que fica queimando no chão: k tamanho, m espelho, fase; no fim encolhe e solta um fio de fumaça
const FOCO_FUMO = .9;
function foco(ctx, f) { if (!tem('mula') || f.t < 0) return; const v = Math.min(1, f.t/.16)*cl((f.dur - f.t)/.55), I = J.mulafogo[(f.fase % 1 < .5 ? 'M' : 'G') + Math.floor((f.t*11 + f.fase*8) % 8)];
  if (v > .05) { calor(ctx, f.x, f.y, 34*f.k*2.4*v, 17*f.k*2.4*v, .55); const h = f.k*v*(1 + .1*Math.sin(f.t*9 + f.fase*20)); ctx.save(); ctx.translate(f.x, f.y); ctx.transform(1, 0, .1*Math.sin(f.t*4 + f.fase*9), 1, 0, 0); ctx.scale(f.m*f.k*(.5 + .5*v), h); ctx.drawImage(IMG.mulafogo, I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
  for (let i = 0; i < 3; i++) { const q = (f.t - f.dur + .5 - i*.16)/FOCO_FUMO; if (q > 0 && q < 1) tufo(ctx, FUMO, 5 + i % 3, f.x + f.m*(3 + 9*q) + 3*Math.sin(q*5 + i), f.y - 10 - 46*q, f.m*(.1 + .22*q)*(.7 + f.k), .5*Math.min(1, q*5)*(1 - q)); } }
// poeira: a arte é branca; cada cor de chão vira uma folha guardada, pintada uma vez
const FUMO = '#6d625a', TINTA = {}; function tinta(cor) { if (TINTA[cor]) return TINTA[cor]; const c = document.createElement('canvas'), A = [0, 1, 2, 3, 4, 5, 6, 7].map(i => J.mulaefeitos['A' + i]), X = []; c.width = A.reduce((n, a) => { X.push(n); return n + a[2] + 2; }, 0); c.height = Math.max(...A.map(a => a[3])); const g = c.getContext('2d');
  A.forEach((a, i) => g.drawImage(IMG.mulaefeitos, a[0], a[1], a[2], a[3], X[i], 0, a[2], a[3])); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); return TINTA[cor] = { c, X, A }; }
function tufo(ctx, cor, i, x, y, k, a) { const { c, X, A } = tinta(cor), I = A[i]; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(k, Math.abs(k)); ctx.drawImage(c, X[i], 0, I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
// um tufo: nasce no casco varrido para trás (m), cresce, abre em nuvem e some
function poeira(ctx, p) { if (!tem('mula')) return; const q = p.t/p.dur, e = 1 - (1 - q) ** 2, k = p.k*(.45 + .75*e), a = Math.min(1, p.t/.04)*(p.a ?? 1), v = cl((q - .22)/.4);
  if (v < 1) tufo(ctx, p.cor, Math.min(3, Math.floor(q*7)), p.x, p.y, p.m*k, a*(1 - v)); if (v > 0) tufo(ctx, p.cor, Math.min(7, 4 + Math.floor((q - .22)*5.2)), p.x + p.m*8*k, p.y - 20*k, p.m*k*(.75 + .4*e), a*v*(1 - q*q)); }
// quais cascos tocaram o chão desde a última vez: 1 os da frente, -1 os de trás, 0 um de cada par (passo), null nenhum
function pisa(o, lt, corre, k) { const gal = corre && o.galope0 != null, f = gal ? (lt - o.galope0)/(MULA.galope*k) : lt/(MULA.passo*k), n = Math.floor(f*2 + (gal ? .5 : 0)), antes = o.pisaG === gal ? o.pisaN : null; o.pisaG = gal; o.pisaN = n; return antes == null || n === antes ? null : gal ? (n % 2 ? 1 : -1) : 0; }
// o aviso no chão, embaixo de todos: o calor cresce até o alcance de verdade (a mesma conta da explosão, ALCANCE_Y no index.html)
function aviso(ctx, x, y, r, ry, k, t) { if (!tem('mula')) return; const e = 1 - (1 - cl(k/.2)) ** 3; calor(ctx, x, y, r*e, ry*e, Math.min(1, .55 + .45*k)*(1 - .12*Math.abs(Math.sin(t*(7 + 9*k))))); }
// torre que a explosão vai pegar: o pé esquenta (frente = false, antes dela) e solta brasas (depois dela)
function marca(ctx, x, y, k, t, frente) { if (!tem('mula')) return; if (!frente) { calor(ctx, x, y + 6, 74, 47, k); return; }
  for (let i = 0; i < 6; i++) { const q = (t*1.5 + rnd(i)) % 1; solto(ctx, 'B' + i % 4, x + (rnd(i + 9) - .5)*96 + 5*Math.sin(q*6 + i), y + 18 - 74*q, 1.1*k*Math.sin(Math.PI*Math.min(1, .15 + q*.85)), undefined, q*2 + i); } }
// no aviso, as brasas saem do chão e são puxadas para a chama, em (hx, hy)
function puxadas(ctx, r, ry, hx, hy, av, t) { const n = 8 + Math.round(14*av); for (let i = 0; i < n; i++) { const v = t*(1.5 + .7*av) + rnd(i + 40), q = v % 1, s = Math.floor(v)*31 + i, a = 2*Math.PI*rnd(s), d = .35 + .6*rnd(s + 7), e = q*q*(.6 + .4*q), x0 = Math.cos(a)*r*d, y0 = Math.sin(a)*ry*d, sobe = 26*Math.sin(Math.PI*q);
    solto(ctx, 'B' + i % 4, x0 + (hx - x0)*e - Math.sin(a)*14*Math.sin(Math.PI*q), y0 + (hy - y0)*e - sobe, (.7 + .7*rnd(s + 3))*Math.min(1, q*6)*(1 - .5*e), undefined, a + q*4); } }
function mula(ctx, WT, o) {
  const s = escala('mula', o.k), [rm, gira, lado] = rumo(o), t = o.vivo ?? o.lt, a = o.atk, dispara = a == null && o.corre > 0, salta = o.aviso != null || o.baque != null, r = o.ref, ab = Math.abs(rm), z = r && r.rumo;
  let corre = dispara && (!r || !!(o.pulos ?? 1) && !r.galFim), v = Math.round(ab), mir = rm < 0 ? -1 : 1; if (z) { if (z.v != null && Math.abs(ab - z.v) < .62) v = z.v; else z.v = v; }   // na divisa entre duas vistas fica na de antes: não pisca
  if (v === 7) { const q = z || {}; v = q.sete = ab < 6.8 ? 6 : ab > 7.2 ? 8 : q.sete || (ab < 7 ? 6 : 8); }   // a 7 não tem desenho: fica a vizinha
  const ciclo = (p, de = 0) => (((o.lt - de)/(p*(o.k || 1))) % 1 + 1) % 1, gf = (() => { if (!r) return ciclo(MULA.galope); if (!dispara) r.galFim = false; if (corre && r.galope0 != null && (o.lt - r.galope0)/(MULA.galope*(o.k || 1)) >= .75 + (o.pulos ?? 1)) { corre = false; r.galFim = true; } if (!corre) r.galope0 = r.corre0 = null; else { r.corre0 ??= o.tempo; if (o.tempo - r.corre0 < MULA.arranca) r.galope0 = o.lt - MULA.galope*(o.k || 1)*.75; } return ciclo(MULA.galope, r.galope0 || 0); })(), wf = ciclo(MULA.passo), tres = () => { if (v === 0 || v === 8) mir = lado; v = ab < 2.8 ? 2 : ab < 5.2 ? 4 : 6; }; let pose, voo = 0, trote = 0, gal = false;
  const fria = o.apagada && a == null && !salta && (!r || (r.fogoZ && r.fogoZ.k < .06));
  if (r && o.tempo - r.golpeT < .12 && a == null && !salta && !gira && !corre && !(o.tempo - r.danoT < 2.5)) r.danoT = o.tempo;   // leva um tranco de vez em quando: a cada tiro, ela nunca andaria
  if (salta) { tres(); pose = o.baque != null ? (o.baque < .07 ? 'R0' : 'D') : o.aviso < .1 ? 'R0' : 'R1'; }   // empina para explodir e trava as patas ao cair
  else if (a != null) { if (gira) pose = '0'; else { tres(); pose = a < .2 || a >= .8 ? '0' : a < GOLPE.arma || a >= .72 ? 'C0' : 'C1'; } }   // junta as patas de trás e dá o coice
  else if (fria) { tres(); pose = 'A' + Math.floor(wf*8); }   // sem fogo: pescoço caído
  else if (corre && r && o.tempo - r.corre0 < MULA.arranca) { tres(); mir = lado; pose = 'R0'; }   // do passo para o galope: recolhe as patas da frente e arranca
  else if (corre) { gal = true; tres(); pose = 'G' + Math.floor(gf*4); voo = Math.max(0, Math.cos(2*Math.PI*(gf - .125))); }   // descendo ou subindo reto ela galopa de 3/4
  else if (r && o.tempo - r.galT < MULA.arranca) { tres(); pose = 'R0'; }   // do galope para o trote: junta as patas antes de pisar
  else if (r && !gira && !dispara && o.tempo - r.danoT < .16) { tres(); pose = 'D'; }
  else pose = 'P' + Math.floor(wf*8);   // na disparada, onde não cabe um galope inteiro, é o mesmo passo, no ritmo da velocidade e com o corpo pulando
  if (r) { if (gal) r.galT = o.tempo; const q = r.trota || (r.trota = { a:0, t:o.tempo }), alvo = dispara && !corre ? 1 : 0; q.a += Math.sign(alvo - q.a)*Math.min(Math.abs(alvo - q.a), Math.max(0, o.tempo - q.t)/.2); q.t = o.tempo; trote = pose[0] === 'P' ? q.a*Math.abs(Math.sin(2*Math.PI*wf)) : 0; }
  const [sx, sy, W, H, ax, ay, F] = J.mula[v + '_' + pose], tras = v > 4, solta = pose[0] === 'P' || gal || pose[0] === 'A', aq = gal || pose[0] === 'A' ? Math.max(2, Math.min(6, ab)) : ab;
  let kx = 1, ky = 1, c = 0; if (solta) { const Q = entre(aq), V = medida(v); kx = Q[0]/V[0]; if (pose[0] === 'P') { ky = Q[2]/V[2]; c = (kx*V[1] - Q[1])/V[2]; } }   // a medida do meio do caminho entre duas vistas
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  ctx.save(); ctx.translate(0, (o.salto || 0) - 7); const sv = Math.min(7, Math.floor(ab)); Sombra.chao(ctx, (MULA.sombra[sv] + (MULA.sombra[sv + 1] - MULA.sombra[sv])*(ab - sv) + (gal ? 6 - 5*voo : 0))*(o.k || 1), o.salto || 0, (o.alpha ?? 1)*(o.baque != null ? Math.max(0, Math.min(1, (o.baque - .08)/.15)) : 1), v < 2 || v > 6 ? .55 : .4); ctx.restore();
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.scale(mir*s, s);
  if (salta) { if (o.baque != null) { const b = Math.exp(-7*o.baque); ctx.scale(1 + .07*b, 1 - .09*b); } else ctx.translate(2.5*o.aviso*Math.sin(t*55), 0); }   // treme cada vez mais e bate no chão
  else if (a != null) { if (pose === 'C1') { const b = Math.exp(-6*(a - GOLPE.arma)/.26); ctx.translate(-9*b, 0); ctx.scale(1 + .06*b, 1 - .04*b); } else if (pose === 'C0' && a < GOLPE.arma) { const b = Math.sin(Math.PI*cl((a - .2)/.2)); ctx.scale(1 + .03*b, 1 - .05*b); } }
  else if (gal) { ctx.translate(0, -14*voo); ctx.rotate(.05*Math.sin(2*Math.PI*(gf - .125))); }
  else if (pose === 'D') ctx.translate(-5, 0);
  else ctx.translate(0, -2*Math.abs(Math.sin(2*Math.PI*wf)) - 9*trote);
  const Q = NITIDEZ.mula, base = F && ctx.getTransform(), corpo = () => { ctx.save(); ctx.transform(kx, 0, c, ky, 0, 0); ctx.drawImage(IMG.mula, sx, sy, W*Q, H*Q, -ax, -ay, W, H); ctx.restore(); };
  // onde o corte do pescoço cai no mundo, já com o giro, o pulo e o esticão: a chama é desenhada de pé a partir dali
  let hx = 0, hy = 0; if (F) { const p = WT.inverse().multiply(base).transformPoint(new DOMPoint(kx*(F[0] - ax) + c*(F[1] - ay), ky*(F[1] - ay))); hx = p.x - o.x; hy = p.y - o.y; }
  const fogo = () => { if (!F) return; ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); fogoMula(ctx, o, F, t, hx, hy, s, mir, -hy); ctx.restore(); };
  if (tras) { fogo(); corpo(); } else { corpo(); fogo(); }
  ctx.restore(); if (o.aviso != null && o.raio) puxadas(ctx, o.raio, o.raioY, hx, hy - 30, o.aviso, t); ctx.restore();
}
// fagulhas que se soltam da chama, sobem e apagam (sem guardar nada: a posição sai do tempo)
function fagulhas(ctx, WT, x, y, t, k, vento, alpha) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = alpha;
  for (let i = 0; i < 5; i++) { const f = (t*.9 + i/5) % 1, q = Math.floor(t*.9 + i/5)*7 + i, r = 2.6*k*(1 - f); if (r < .6) continue;
    ctx.fillStyle = f < .5 ? '#ffb02e' : '#ef5a22'; ctx.beginPath(); ctx.arc(x + (rnd(q) - .5)*34*k - vento*16*f + 5*Math.sin(f*8 + i), y - 14*k - f*52*k, r, 0, 7); ctx.fill(); }
  ctx.restore(); }
// o: { ref (o monstro, guarda o giro), tempo (s, relógio do giro), vivo (s, relógio do fogo: para quando o monstro está congelado), kind, x, y (pés no mundo), view, lt (passos), alpha, die (0..1 ou null), atk (0..1 ou null), corre (0..1), k (tamanho extra); só a mula: ref.golpeT (hora do último golpe, para o tranco), nivel (0 a 2) e carga da chama, apagada, aviso (0..1 ou null), baque (s ou null), raio e raioY da explosão (0 = não desenha as brasas do aviso), ang (rumo da estrada, em radianos), teto (altura livre acima dos pés até os botões) }
// lado da queda (1 direita, -1 espelho): a Mula cai para onde estava virada, que no portão é o contrário da vista; os outros seguem a vista
const ladoMorte = o => o.kind === 'mula' && o.ref && o.ref.rumo ? o.ref.rumo.lado : o.kind === 'boitata' && o.ref && o.ref.giro && o.ref.giro.g != null ? VOLTA_B[o.ref.giro.g][2] : vista(o.kind, o.view)[1];
function chefe(ctx, WT, o) {
  if (!tem(o.kind)) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); Sombra.chao(ctx, 40, 0, o.alpha ?? 1, .4); ctx.restore(); return; }
  if (o.die != null) return morte(ctx, WT, o, ladoMorte(o), o.die);
  return o.kind === 'curupira' ? curupira(ctx, WT, o) : o.kind === 'mula' ? mula(ctx, WT, o) : folha(ctx, WT, o);
}
// curupira andando: as pernas já vêm desenhadas quadro a quadro (ferramentas/pernas_curupira.py), com o pé SEMPRE virado para trás, reto no chão e sem patinar. Aqui só se escolhe o quadro de cada uma.
const QUAL_LONGE = { right:0, qback:0, qfront:1, mfront:1, mback:0, front:1 }, CABELO = 66;   // QUAL_LONGE: perna que fica atrás; CABELO: altura do fogo que balança, em px da folha
function curupira(ctx, WT, o) {
  const n = 'curupira', a = o.atk, pose = a == null ? '0' : a < GOLPE.arma ? 'E' : a < GOLPE.solta ? 'P' : '0', [nmV, mirV] = vista(n, o.view), [nm, mir, giro] = vira(o, nmV, mirV, pose === '0'), s = escala(n, o.k), t = o.vivo ?? o.lt, C = J[n], pn = PERNA_DE[nm] || nm;
  const w = o.lt*7/(o.k || 1), { n:PASSOS, quadril, desce, sobe, parado } = C.passo, I = C[lado(nm, mir, pose) + '_' + pose] || C['right_' + pose], [sx, sy, W, H, ax, ay, Q] = I;
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  ctx.save(); ctx.translate(0, (o.salto || 0) - 5); Sombra.chao(ctx, (pose === 'P' ? 42 : 34)*(o.k || 1)*giro, o.salto || 0, o.alpha ?? 1, .4); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1; ctx.scale(mir*s*giro, s);
  let tronco = 0;
  if (a != null) { const e = a < GOLPE.arma ? a/GOLPE.arma : a < GOLPE.solta ? (a - GOLPE.arma)/(GOLPE.solta - GOLPE.arma) : (a - GOLPE.solta)/(1 - GOLPE.solta);
    if (pose === 'E') { const b = Math.sin(Math.PI*cl(e/.4)); tronco = .1*(1 - ease(cl(e/.4))) - .1*ease(cl((e - .3)/.7)); ctx.scale(1 + .03*b, 1 - .05*b); }   // agacha, sobe o porrete e se inclina para trás
    else if (pose === 'P') { const b = Math.exp(-6*e); ctx.scale(1 + .07*b, 1 - .09*b); }   // o golpe amassa e assenta
    else { const b = Math.exp(-5*e); tronco = .12*b; ctx.scale(1 + .04*b, 1 - .06*b); } }
  // o fogo do cabelo: fatias inclinadas que se encaixam; a raiz fica presa e as pontas balançam e deitam para trás
  const cabelo = (src, T = 6) => { const f = y => { const k = (CABELO - y)/CABELO; return k*k*(9*Math.sin(t*8 + k*2.6) + 4*Math.sin(t*13 + k*5) - (a == null ? 5 : 0)); }, sv = 1 + .07*Math.sin(t*9.7);
    for (let y = 0; y < CABELO; y += T) { const h = Math.min(T, CABELO - y), x0 = f(y), x1 = f(y + h), c = (x1 - x0)/h; ctx.save(); ctx.transform(1, 0, c, sv, x0 - c*y, CABELO*(1 - sv)); ctx.drawImage(src, sx, sy + y, W, h + .6, 0, y, W, h + .6); ctx.restore(); }
    ctx.drawImage(src, sx, sy + CABELO, W, H - CABELO, 0, CABELO, W, H - CABELO); };
  const pinta = src => { ctx.save();
    if (Q) { const anda = a == null, f = ((w/(2*Math.PI)) % 1 + 1) % 1, longe = QUAL_LONGE[nm], cai = anda ? desce + sobe*Math.cos(4*Math.PI*(f - .03)) : parado;   // o corpo desce quando as pernas abrem
      for (const i of [longe, 1 - longe]) { const q = anda ? Math.floor(((f + i*.5) % 1)*PASSOS) : 'S', [px, py, pw, ph, qx, qy] = C[pn + (i === longe && pn === 'right' ? '_d' : '_p') + q]; if (nm !== 'front') { ctx.drawImage(src, px, py, pw, ph, Q[i*2] - ax - qx, Q[i*2 + 1] - ay - qy, pw, ph); continue; }
        ctx.save(); ctx.translate(Q[i*2] - ax, Q[i*2 + 1] - ay); if (i === 1) ctx.scale(-1, 1); ctx.drawImage(src, px, py, pw, ph, -qx, -qy, pw, ph); ctx.restore(); }   // de frente: uma perna é o espelho da outra, e o pé só vai e vem para o fundo (tira o passo para o lado)
      ctx.translate(0, cai - quadril); ctx.rotate(tronco + (anda ? (nm === 'right' ? .03 + .03*Math.sin(2*w) : .045*Math.sin(w)) : 0)); ctx.translate(0, quadril); }
    ctx.translate(-ax, -ay); if (pose === 'E') ctx.drawImage(src, sx, sy, W, H, 0, 0, W, H); else cabelo(src); ctx.restore(); };
  pinta(IMG[n]);
  ctx.restore();
  const [hx, hy] = cabeca(o, nm, mir, giro); fagulhas(ctx, WT, hx + (pose === 'P' && nm === 'right' ? mir*13*(o.k || 1) : 0), hy, t, .8*(o.k || 1), mir, o.alpha ?? 1);
}
// morte (1,8 s): três poses desenhadas (atingido e recuando, desabando, caído com o fogo apagado), sempre de frente 3/4 para o lado em que andava;
// depois a nuvem opaca cobre o corpo caído, ele sai de uma vez por baixo dela e a nuvem se desfaz.
const MORTE = { m1:.1, m2:.22, nuvem:.34 };
const TOMBO = { meio:.145, fim:.235, alta:1, baixo:.6, alto:1.06, larga:1.06, crista:[[192, 16, .36], [213, 20, .43], [235, 30, .36]] };   // a queda do Boitatá: depois da tonta vem a pose do meio (mq), que desce até a altura "baixo"; a deitada começa em "alto" e assenta. crista: [x, y, tamanho] do fogo da cabeça na pose do meio, que ali vai encolhendo até apagar
function morte(ctx, WT, o, mir, die) {
  const n = o.kind, s = escala(n, o.k), q = die < MORTE.m1 && !o.apagada ? 0 : die < (n === 'boitata' ? TOMBO.fim : MORTE.m2) ? 1 : 2, tomba = n === 'boitata' && q === 1 && die > TOMBO.meio, M = i => { const [x, y, w, h, ax, ay, F] = J[n]['m' + i]; return { x, y, w, h, ax, ay, F }; }, I = M(tomba ? 'q' : q);
  const Q = NITIDEZ[n] || 1, pinta = () => ctx.drawImage(IMG[n], I.x, I.y, I.w*Q, I.h*Q, 0, 0, I.w, I.h);
  const kn = (die - MORTE.nuvem)/(1 - MORTE.nuvem), some = kn > .13;   // a nuvem cresce na frente do corpo caído por uns 4 quadros; o corpo sai quando o miolo já o cobre
  if (!some) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
    ctx.save(); ctx.translate(q === 2 ? mir*(I.w/2 - I.ax)*s : 0, -7); Sombra.chao(ctx, Math.max(34, s*I.w*.43), 0, o.alpha ?? 1, n === 'boitata' ? .16 : .3); ctx.restore();   // a cobra encosta o corpo todo no chão: a sombra dela é rasa
    ctx.globalAlpha = o.alpha ?? 1;
    const tranco = q === 0 ? -10*Math.sin(Math.PI*cl(die/MORTE.m1)) : 0;   // o golpe empurra o chefão para trás
    ctx.scale(mir*s, s); if (n === 'boitata') { const e = tomba ? (die - TOMBO.meio)/(TOMBO.fim - TOMBO.meio) : 0, d = q === 2 ? cl((die - TOMBO.fim)/.05) : 1; ctx.scale(tomba ? 1 + (TOMBO.larga - 1)*e : 1, tomba ? TOMBO.alta - (TOMBO.alta - TOMBO.baixo)*e*e : 1 + (TOMBO.alto - 1)*(1 - d)*(1 - d)); } ctx.translate(tranco, q === 1 ? 4*(1 - cl((die - MORTE.m1)/.04)) : 0); ctx.translate(-I.ax, -I.ay);
    if (tomba) for (const [x, y, k] of TOMBO.crista) { const v = 1 - .85*((die - TOMBO.meio)/(TOMBO.fim - TOMBO.meio)) ** 1.6; chama(ctx, x, y, die*1.8 + x*.013, k*v, 20, -.15); }   // o fogo da cabeça não some de uma vez
    if (I.F) { const some = 1 - cl(die/(n === 'mula' ? MORTE.m1 : MORTE.m2))*.85, [f, pre, tam] = n === 'mula' ? CHAMA_M[o.nivel || 0] : ['chama', '', FOGO[n]], fogo = () => { if (o.apagada) return; if (n !== 'mula') return chama(ctx, I.F[0], I.F[1], die*1.8, tam*some, I.F[3], .25, f, pre); ctx.save(); ctx.translate(I.F[0], I.F[1]); chamaMula(ctx, die*1.8, tam*some, I.F, .2, f, pre); ctx.restore(); }; if (n === 'mula') { pinta(); fogo(); } else { fogo(); pinta(); } } else pinta();   // o fogo vai apagando. Sem véu branco no golpe final: ele desbota o contorno e o corpo parece transparente
    ctx.restore(); }
  if (kn > 0) { const I2 = M(2), alt = Math.max(64, s*I2.h*1.35), cobra = n === 'boitata'; fumaca(ctx, WT, o.x + mir*(I2.w*(cobra ? .53 : .5) - I2.ax)*s + (cobra ? .06*I2.w*s : 0), o.y, cobra ? .05 + .95*kn : kn,   /* a cobra deitada é comprida: a nuvem dela já nasce maior, um pouco para o lado da cabeça, e mais à direita (os tufos pendem para a esquerda) */
    Math.max(s*I2.w*(n === 'mula' ? .82 : cobra ? .86 : .7), alt*.55), alt); }
}
// ponto da cabeça/chama no mundo (de onde sai o olhar de fogo e o assovio)
const HEAD = { boitata:{ qfront:[.88, .26], right:[.84, .235], qback:[.915, .24] },
  curupira:{ qfront:[.42, .1], right:[.4, .1], qback:[.3, .1], mfront:[.45, .1], mback:[.4, .1],
    front:[.5, .1], qfrontL:[.25, .1], rightL:[.3, .1], qbackL:[.52, .1], mfrontL:[.33, .1], mbackL:[.58, .1] } };
function cabeca(o, nm, mir, giro = 1) { if (!tem(o.kind)) return [o.x, o.y - 110]; const n = o.kind; if (n === 'mula') { const r = RUMO[o.view] ?? 4, I = J.mula[Math.abs(r) + '_0'], s = escala(n, o.k); return [o.x + (r < 0 ? -1 : 1)*(I[6][0] - I[4])*s, o.y + (I[6][1] - I[5] - 30)*s]; }
  let puxa = 1; if (!nm) [nm, mir] = vista(n, o.view); if (n === 'boitata' && Math.abs(o.x - ONDE.x) < 40 && Math.abs(o.y - ONDE.y) < 40) { puxa = ONDE.puxa ?? 1; nm = ONDE.nm[0] === 'f' ? 'qfront' : ONDE.nm[0] === 'c' ? 'qback' : ONDE.nm; mir = ONDE.mir; }   // o olhar sai da cabeça que está na tela
  if (n === 'curupira') nm = lado(nm, mir); const s = escala(n, o.k), h = HEAD[n][nm], q = J[n][nm + (n === 'boitata' ? '_A' : '_0')], I = { w:q[2], ax:q[4], ay:q[5], top:0 };
  return [o.x + mir*(h[0]*I.w - I.ax)*puxa*s*giro, o.y + (I.top + h[1]*(I.ay - I.top) - I.ay)*s]; }
// fumaça de morte: partículas com os 7 tufos desenhados no Gemini (opacos, com contorno). Um miolo de tufos grandes nasce junto e cobre o corpo,
// uma coroa de médios abre para fora logo depois, e no fim tufos pequenos sobem soltos. Cada tufo cresce rápido, se afasta do centro, sobe,
// gira de leve e encolhe até sumir no seu próprio tempo: a nuvem se desfaz aos poucos, sem transparência.
const rnd = s => { const v = Math.sin(s*127.1 + 311.7)*43758.5453; return v - Math.floor(v); };
const TUF = (() => { const T = [], add = (n, b0, b1, v0, v1, ra, rb, s0, s1, sobe, sem) => { for (let i = 0; i < n; i++) { const a = (i + rnd(sem + i)*.6)/n*Math.PI*2, r = ra + (rb - ra)*rnd(sem + 20 + i);
    T.push({ b:b0 + (b1 - b0)*rnd(sem + 40 + i), vida:v0 + (v1 - v0)*rnd(sem + 60 + i), ox:Math.cos(a)*r, oy:Math.sin(a)*r*.85, sz:s0 + (s1 - s0)*rnd(sem + 80 + i),
      img:(i + sem) % 7, gira:(rnd(sem + 100 + i) - .5)*.9, giro0:(rnd(sem + 120 + i) - .5)*.6, esp:rnd(sem + 140 + i) < .5 ? -1 : 1, sobe:sobe*(.7 + .6*rnd(sem + 160 + i)) }); } };
  add(4, 0, .05, .55, .95, .05, .38, 1.2, 1.4, .25, 1);    // miolo: poucos tufos grandes, nascem em escada nos 3 primeiros quadros, na frente do corpo caído
  add(7, .03, .2, .45, .9, .5, .85, .66, .86, .4, 7);      // coroa: abre para fora e dá a borda irregular
  add(8, .15, .6, .28, .42, .1, .5, .3, .44, .8, 13);      // fim: tufos pequenos sobem de dentro da massa
  return T; })();
function fumaca(ctx, WT, x, y, k, larg, alt) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = 1;   /* a fumaça é sempre opaca */
  const cy = y - alt*.5, P = [];
  for (const u of TUF) { const t = (k - u.b)/u.vida; if (t <= 0 || t >= 1) continue;
    const nasce = 1 - Math.pow(1 - cl(t/.22), 3), some = t > .3 ? Math.pow((t - .3)/.7, 1.3) : 0, abre = .55 + .45*(1 - Math.pow(1 - t, 2));   // nasce com 40% e cresce em ~4 quadros; encolhe aos poucos e cada tufo no seu tempo
    const d = u.sz*larg*(.4 + .6*nasce)*(1 - some); if (d < 11) continue;   /* tufo minúsculo sai antes de virar pedrinha */
    P.push([cy + u.oy*alt*.62*abre - u.sobe*alt*t*(1 + some), x + u.ox*larg*abre + 4*Math.sin(t*6 + u.gira*9), d, u, some]); }
  P.sort((a, b) => b[2] - a[2] || a[0] - b[0]); ctx.imageSmoothingQuality = 'high';   // os grandes atrás, os pequenos por cima
  const desenha = (pre) => { for (const [py, px, d, u] of P) { const im = IMG[pre + u.img]; if (!im) continue; const pad = im.pad || 0, base = IMG['tufo' + u.img], w = d*(base.width + 2*pad)/base.width, h = w*im.height/im.width;
    ctx.save(); ctx.translate(px, py); ctx.rotate(u.giro0 + u.gira*(k - u.b)); ctx.scale(u.esp, 1); ctx.drawImage(im, -w/2, -h/2, w, h); ctx.restore(); } };
  desenha('tufoS'); desenha('tufo');   // 1º a silhueta de todos (contorno só por fora), depois o miolo de todos
  for (let i = 0; i < 12; i++) { const b0 = .03 + .045*i + .03*rnd(200 + i), f = (k - b0)/(.3 + .25*rnd(220 + i));   /* nascem uma a uma: nunca duas juntas na mesma altura */ if (f <= 0 || f >= 1) continue;   // brasas: nascem dentro da nuvem em alturas e tempos diferentes, sobem, encolhem e apagam junto com ela
    const ex = x + (rnd(240 + i) - .5)*larg*1.2 + 8*Math.sin(f*7 + i), ey = cy + (rnd(260 + i) - .6)*alt*.6 - f*(alt*.6 + 30), r = (2.6 + 2.4*rnd(280 + i))*(1 - f);
    if (r < .8) continue; ctx.fillStyle = '#5a1a08'; ctx.beginPath(); ctx.arc(ex, ey, r + 1.2, 0, 7); ctx.fill();
    ctx.fillStyle = f < .6 ? '#ff9a2a' : '#e8501c'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(ex - r*.2, ey - r*.2, r*.45, 0, 7); ctx.fill(); }
  ctx.restore(); }
return { load, nuvem, tem, chefe, ladoMorte, cabeca, recua, fumaca, explosao, foco, poeira, pisa, aviso, marca, GALOPE:{ arranca:MULA.arranca, ciclo:MULA.galope }, X_DURA:ONDA.some, FOCO_FUMO };
})();
