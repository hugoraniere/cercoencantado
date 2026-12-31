// Pântano (frente mapa-pantano): o segundo mapa e os três monstros dele. Escolhido no saguão; vale ao abrir a página.
// Corpo-seco: cai e, por sorteio, levanta de novo (até 2 vezes); o corpo caído tem vida própria. Fogo vira cinza; raiz do druida afunda o corpo; gelo atrasa.
// Sapo-cururu: anda aos saltos e, por sorteio, dá um pulo longo que pula um pedaço da estrada.
// Cabeça-de-cuia: nas passarelas, por sorteio, mergulha (torre de um alvo só não o vê; dano em área acerta); gelo não deixa mergulhar.
// Desenho: folha de 5 vistas do Gemini por monstro (como os chefões); pernas recortadas pela silhueta dão o passo.
const Pantano = (() => {
const cl = k => Math.max(0, Math.min(1, k));
// ---- mapa: caminho (Catmull-Rom de ferramentas/caminho_pantano.py), 16 plataformas e as 3 vagas do castelo (o castelo é o mesmo do campo) ----
const MAPA = { PATH:[[-40.0,568.0],[-15.8,567.7],[10.9,567.0],[35.8,565.5],[59.2,563.2],[82.5,560.0],[105.9,555.9],[129.8,551.0],[153.3,545.2],[175.3,538.1],[195.9,529.6],[215.0,520.0],[232.0,509.2],[249.6,494.1],[265.0,477.5],[279.0,459.3],[291.8,439.8],[305.8,420.1],[317.9,404.0],[330.9,387.9],[345.5,372.3],[361.5,357.2],[378.8,342.0],[397.6,325.6],[412.8,312.3],[428.7,298.8],[444.7,286.0],[466.8,271.2],[484.3,261.5],[506.0,247.9],[522.1,230.8],[532.3,209.9],[541.8,189.1],[555.4,171.9],[572.0,157.2],[590.4,145.0],[610.1,135.7],[631.7,129.0],[654.0,125.0],[676.0,123.7],[698.6,125.2],[720.2,129.2],[739.3,135.4],[760.8,146.5],[778.0,160.0],[791.8,178.3],[798.0,200.0],[796.2,222.1],[789.4,245.9],[778.8,267.7],[766.6,284.1],[756.0,305.0],[756.8,327.3],[763.3,350.5],[768.9,369.8],[776.0,390.3],[783.1,410.5],[789.6,433.0],[794.2,453.0],[796.0,474.7],[793.1,494.5],[789.7,515.1],[792.0,539.7],[798.7,559.1],[808.7,577.0],[822.2,592.4],[839.4,605.8],[859.3,616.3],[881.6,622.6],[907.5,625.1],[933.4,623.9],[955.6,619.1],[975.3,610.4],[992.5,598.6],[1009.4,580.9],[1021.5,559.1],[1030.0,540.0],[1037.5,518.7],[1044.1,496.0],[1052.0,475.0],[1061.9,456.4],[1073.1,439.4],[1088.1,421.9],[1103.8,408.9],[1125.0,398.0],[1148.4,392.5],[1171.2,389.8],[1177.0,389.0]],
  SPOTS:[[612,192],[460,78],[660,65],[900,140],[365,230],[900,250],[230,318],[605,368],[175,425],[410,447],[945,453],[1140,500],[920,530],[210,590],[675,550],[700,640],[1113,242],[1178,318],[1237,371]],
  ARMA_SPOT:{ 16:'balista', 17:'oleo', 18:'balista' },
  ALTO:[1, 5, 7, 9],                                  // colinas com escada e a ilha do meio da lagoa
  FECHADA:{ 0:1, 3:0, 7:2, 8:1, 11:0, 13:2, 15:0 },   // a ilha (7) vem fechada: cara de abrir, mas enxerga as duas passarelas
  MAPX_Y:-773.2,                                      // onde o fundo alto (mapa_ext) encosta no mapa
  PONTES:[[372, 205, 530, 335], [705, 280, 835, 450]],   // retângulos das passarelas: ali o cabeça-de-cuia mergulha
  // contorno da água, tirado da arte (ferramentas/agua_pantano.py): anéis x,y,x,y...; ilha, passarelas e postes ficam de fora. As marcas de chão são recortadas por ele (chaoFirme, no index.html)
  AGUA:[[586,198,588,200,588,208,586,221,583,222,582,232,588,224,598,218,590,236,596,234,596,240,602,236,614,235,624,238,634,246,646,243,654,244,660,250,664,256,675,260,688,276,694,278,710,278,719,286,722,292,722,303,718,315,718,322,723,333,728,362,734,376,740,384,744,402,763,432,764,439,759,445,764,446,714,487,696,494,679,504,645,510,630,496,614,496,607,498,602,510,596,516,590,518,581,518,568,514,554,513,548,510,542,504,538,496,526,490,520,484,516,478,516,467,511,458,502,456,491,460,484,460,478,454,470,440,452,424,446,420,433,416,419,407,406,392,402,384,406,376,417,362,420,354,422,342,430,334,456,318,490,290,494,284,504,274,524,259,538,253,553,250,560,242,556,232,558,232,566,240,564,232,573,238,570,228,568,226,564,216,565,210,570,212,572,228,576,236,578,237,580,210,586,199],[190,254,194,254,204,261,252,268,266,276,274,285,274,291,268,298,258,303,224,300,208,303,197,308,183,327,184,333,190,341,190,348,181,356,162,361,142,359,129,360,118,360,105,346,96,342,84,330,70,320,60,310,60,304,64,300,80,286,85,286,92,291,98,292,106,285,111,284,116,290,118,300,136,304,147,304,150,301,150,296,146,290,147,283,153,278,164,280,172,278,184,260,190,254],[990,98,1032,102,1038,108,1044,118,1062,125,1068,126,1076,122,1078,122,1084,128,1078,143,1080,149,1084,152,1100,152,1112,156,1126,171,1126,178,1124,182,1113,194,1088,200,1062,218,1031,222,1004,220,982,207,968,204,942,205,909,196,902,188,903,180,913,172,938,162,946,154,946,144,936,128,941,112,947,106,952,106,965,120,974,122,979,118,983,104,990,99],[434,588,443,589,454,592,470,608,478,620,502,627,520,644,522,648,520,657,512,666,502,671,472,682,459,690,448,694,409,697,388,696,380,692,373,685,369,678,363,672,354,669,327,666,316,660,308,649,306,636,314,626,320,626,328,632,335,630,342,622,352,616,356,607,364,600,370,599,390,600,412,590,434,589],[601,332,562,338,548,345,527,366,522,382,524,391,538,401,542,414,550,414,557,412,563,412,570,417,582,428,594,428,604,431,620,426,634,416,654,418,660,416,665,402,670,398,678,394,680,390,680,380,668,354,651,344,639,334,620,334,602,332],[792,312,806,313,810,316,818,323,823,336,832,333,838,333,848,338,858,347,868,366,870,372,868,386,858,400,841,414,832,415,825,410,820,397,810,388,798,370,797,358,782,330,786,318,792,313]] };
let AGUA = [];   // trechos [d0, d1] do caminho em cima da água
function preparaAgua(PATH, CUM) { AGUA = []; let ab = null;
  for (let i = 0; i < PATH.length; i++) { const [x, y] = PATH[i], den = MAPA.PONTES.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
    if (den && ab == null) ab = CUM[i]; if (!den && ab != null) { AGUA.push([ab - 10, CUM[i] + 10]); ab = null; } } }
const naAgua = d => AGUA.some(([a, b]) => d >= a && d <= b);

// ---- desenho ----
const NOMES = ['corposeco', 'sapo', 'cuia'], VISTAS = ['front', 'qfront', 'right', 'qback', 'back'], KINDS = new Set(NOMES);
const VIEW = { right:['right', 1], left:['right', -1], front:['front', 1], back:['back', 1], qfront_r:['qfront', 1], qfront_l:['qfront', -1], qback_r:['qback', 1], qback_l:['qback', -1] };
const ALT = { corposeco:80, sapo:40, cuia:76 };   // altura no mundo (o troll tem 75)
const POSES = { corposeco:['m', 3] };
const IMG = {}, J = {}, PEC = {};
function contorno(img, d, cor) { const c = document.createElement('canvas'); c.width = img.width + 2*d; c.height = img.height + 2*d; const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(img, d + d*Math.cos(a*Math.PI/8), d + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, d, d); c.pad = d; return c; }
function tinge(img, cor, a) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); c.pad = img.pad; return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; });
// pernas recortadas pela silhueta (o mesmo jeito dos chefões): cada perna abaixo da linha onde elas se separam vira uma peça que gira no topo
function pecas(im, I) { const W = im.width, H = im.height, P = im.pad, d = im.getContext('2d').getImageData(0, 0, W, H).data;
  const op = (x, y) => d[(y*W + x)*4 + 3] > 90, bot = Math.min(H - 1, I.ay + P), top = I.top + P, Hh = bot - top;
  const runs = y => { let k = 0, on = false; for (let x = 0; x < W; x++) { const o = op(x, y); if (o && !on) k++; on = o; } return k; };
  let rs = Math.round(bot - .12*Hh); while (rs > I.cut + P && runs(rs - 1) >= 2) rs--; rs += 2;
  const lab = new Int32Array(W*H), comps = [];
  for (let y = rs; y < H; y++) for (let x = 0; x < W; x++) { if (!op(x, y) || lab[y*W + x]) continue; const id = comps.length + 1, px = [], st = [y*W + x]; lab[y*W + x] = id; let x0 = W, x1 = 0, y1 = 0;
    while (st.length) { const q = st.pop(), qx = q % W, qy = (q - qx)/W; px.push(q); x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y1 = Math.max(y1, qy);
      for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + ex, ny = qy + ey; if (nx < 0 || nx >= W || ny < rs || ny >= H) continue; const nq = ny*W + nx; if (!lab[nq] && op(nx, ny)) { lab[nq] = id; st.push(nq); } } }
    comps.push({ px, x0, x1, y1 }); }
  const pernas = comps.filter(c => c.y1 - rs >= .5*(bot - rs) && c.px.length > 30).sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
  const body = document.createElement('canvas'); body.width = W; body.height = H; body.pad = P; const bg = body.getContext('2d');
  if (pernas.length < 2) { bg.drawImage(im, 0, 0); return { body, legs:[] }; }
  const BD = new ImageData(new Uint8ClampedArray(d), W, H);
  const legs = pernas.map((c, i) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const L = new ImageData(W, H);
    for (const q of c.px) { for (let k = 0; k < 4; k++) L.data[q*4 + k] = d[q*4 + k]; if (q >= (rs + 8)*W) BD.data[q*4 + 3] = 0; }
    cv.getContext('2d').putImageData(L, 0, 0); return { c:cv, px:(c.x0 + c.x1)/2 - P, py:rs - P, grp:i % 2 }; });
  bg.putImageData(BD, 0, 0); return { body, legs }; }
function clareia(im, f) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = f; g.drawImage(im, 0, 0); return c; }
let pronto = false;
async function load(base = 'assets/pantano/', semSapo = false) {   // semSapo: outro desenho toma o lugar dele (bichos.js)
  const um = async (chave, arq) => { let src = await loadImg(base + arq + '.png?v=1'); if (/^sapo/.test(chave)) src = clareia(src, 'brightness(1.22) saturate(1.15)');   /* o sapo verde-oliva sumia na grama */
    const im = contorno(src, 3, '#1c140c'); IMG[chave] = im; return im; };
  await Promise.all(NOMES.filter(n => !(semSapo && n === 'sapo')).map(async n => { J[n] = await fetch(base + n + '.json?v=1').then(r => r.json());
    await Promise.all(VISTAS.map(async v => { const im = await um(n + '_' + v, n + '_' + v); if (n !== 'sapo') PEC[n + '_' + v] = pecas(im, J[n][v]); }));
    if (POSES[n]) { const [tag, q] = POSES[n]; J[n + '_' + tag] = await fetch(base + n + '_' + tag + '.json?v=1').then(r => r.json());
      await Promise.all([...Array(q).keys()].map(i => um(n + '_' + tag + i, n + '_' + tag + i))); } }));
  if (!semSapo) { J.sapo_v = await fetch(base + 'sapo_v.json?v=1').then(r => r.json()); await Promise.all(VISTAS.map(v => um('sapo_v_' + v, 'sapo_v_' + v))); }
  IMG.cinza = contorno(await loadImg(base + 'corposeco_cinza.png?v=1'), 3, '#1c140c');
  IMG.corposeco_m0_q = tinge(IMG.corposeco_m0, '#3a1d0c', .55); IMG.corposeco_m1_q = tinge(IMG.corposeco_m1, '#3a1d0c', .45);   // carvão: o corpo escurece antes de virar cinza
  pronto = true; }
// escala igual em todas as vistas (média das alturas), para não encolher ao virar
const esc = (n, k) => ALT[n]*(k || 1)/(VISTAS.reduce((a, v) => a + J[n][v].h, 0)/5);
let SALTO = 0, APERTO = 1;   // altura do pulinho da festa (a sombra fica no chão) e aperto do corpo na virada (a sombra não estreita junto)
const sombra = (ctx, rx, alt = 0, forca = 1, achata = .4) => { ctx.save(); ctx.translate(0, SALTO); ctx.scale(1/APERTO, 1); Sombra.chao(ctx, rx, alt + SALTO, ctx.globalAlpha*forca, achata); ctx.restore(); };
// uma imagem com os pés (ax, ay) no ponto (0, 0)
function poe(ctx, img, I, s, mir) { const P = img.pad; ctx.save(); ctx.scale(mir*s, s); ctx.translate(-I.ax, -I.ay); ctx.drawImage(img, -P, -P); ctx.restore(); }
// vista andando: pernas que dão o passo, corpo que balança; ladeia = inclinação extra (o corpo-seco anda torto)
function anda(ctx, n, nm, mir, s, w, o, ladeia) { const I = J[n][nm], chave = n + '_' + nm, pc = PEC[chave], side = nm !== 'front' && nm !== 'back', P = IMG[chave].pad;
  ctx.save(); ctx.scale(mir*s, s); ctx.translate(-I.ax, -I.ay);
  const bob = Math.abs(Math.sin(w))*(n === 'corposeco' ? 4 : 3);
  ctx.translate(I.ax, I.ay); ctx.rotate((ladeia || 0) + (side ? 0 : .05*Math.sin(w))); ctx.translate(-I.ax, -I.ay - bob);
  const pinta = alpha => { ctx.save(); ctx.globalAlpha *= alpha;
    for (const l of pc.legs) { const ph = Math.sin(w + l.grp*Math.PI); ctx.save(); ctx.translate(l.px, l.py - (side ? (n === 'corposeco' ? 6 : 4) : 9)*Math.max(0, ph)); if (side) ctx.rotate(-(n === 'corposeco' ? .55 : .34)*ph); else ctx.scale(1, 1 - .14*Math.max(0, ph)); ctx.translate(-l.px - P, -l.py - P); ctx.drawImage(l.c, 0, 0); ctx.restore(); }
    ctx.drawImage(pc.body, -P, -P); ctx.restore(); };
  pinta(1); ctx.restore(); }
// o: { kind, x, y, view, lt, flash, alpha, die (0..1), cinza, caido (0..1 do tempo no chão), levanta (0..1), atk (0..1), pulo (0..1), mg (0..1 mergulhado), k }
// troca de vista (perfil -> costas etc.): um giro de 0,18 s — o corpo estreita, troca a vista no meio e abre de novo — em vez de
// trocar num quadro só (revisor, 24/12). Nunca duas vistas ao mesmo tempo: o cruzamento deixava fantasma transparente (lição do jabuti)
const TROCA = new WeakMap(), GIRO = .24;
function draw(ctx, WT, o) { if (!pronto) return; const T = o.ref || o, z = TROCA.get(T) || {}, t = o.lt ?? performance.now()/1000, anda = o.die == null && o.caido == null && o.levanta == null;
  if (z.v !== o.view) { if (z.v != null && anda && z.anda) { z.ant = z.v; z.t0 = t; } z.v = o.view; }
  if (anda && !z.anda && z.lev && z.lev !== o.view) { z.ant = z.lev; z.t0 = t; }   // acabou de levantar (de pé em 3/4): gira até a vista de andar
  if (o.levanta != null) { const [nm, mir] = VIEW[o.view] || VIEW.right; z.lev = (/back/.test(nm) ? 'qback' : 'qfront') + (mir > 0 ? '_r' : '_l'); } else if (anda) z.lev = null;
  z.anda = anda; TROCA.set(T, z);
  const f = z.ant != null && anda && t >= z.t0 ? Math.min(1, (t - z.t0)/GIRO) : 1;   // relógio voltou (golpe no portão zera o tempo): giro acaba
  if (f >= 1) { z.ant = null; return pinta(ctx, WT, o, 1); }
  pinta(ctx, WT, f < .5 ? { ...o, view: z.ant } : o, 1 - .3*Math.sin(Math.PI*f)); }
const investe = atk => atk == null ? 0 : atk < .3 ? -Math.sin(Math.PI*.5*atk/.3) : atk < .42 ? -1 + 2*((atk - .3)/.12) : 1 - cl((atk - .45)/.5);   // golpe no portão: recua e investe
function pinta(ctx, WT, o, giro) { const n = o.kind, [nm, mir] = VIEW[o.view] || VIEW.right, s = esc(n, o.k);
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); ctx.scale(giro, 1); ctx.globalAlpha = o.alpha ?? 1; SALTO = o.salto || 0; APERTO = giro;
  const inv = investe(o.atk);
  if (n === 'corposeco') corpo(ctx, o, nm, mir, s, inv, WT);
  else if (o.die != null) morre(ctx, o, nm, mir, s, WT);
  else if (n === 'sapo') sapo(ctx, o, nm, mir, s, inv);
  else cuia(ctx, o, nm, mir, s, inv);
  ctx.restore(); }
function corpo(ctx, o, nm, mir, s, inv, WT) { const M = J.corposeco_m, lado = mir;
  const deita = f => { const I = M.m0; ctx.translate(-(I.w/2 - I.ax)*s*lado*f, 0); };   // deitado: o meio do corpo fica no caminho (não os pés); f vai de 0 (de pé) a 1 (deitado)
  const sombraD = forca => sombra(ctx, M.m0.w*s*.48, 0, forca, .2);
  if (o.die != null && o.cinza) {   // fogo: escurece caído e vira um monte de cinza com brasas, que esfria e afunda
    const d = o.die, cz = IMG.cinza, w = M.m0.w*s*.8, h = w*cz.height/cz.width;
    deita(1); if (d < .24) { sombraD(1); const q = cl(d/.2); poe(ctx, IMG.corposeco_m0, M.m0, s, lado); ctx.save(); ctx.globalAlpha *= q; poe(ctx, IMG.corposeco_m0_q, M.m0, s, lado); ctx.restore(); }   // escurece aos poucos, com o traço à vista
    else { const k = (d - .24)/.76; ctx.save(); ctx.globalAlpha *= 1 - cl((k - .7)/.3); ctx.drawImage(cz, -w/2, -h*.8 + k*5, w, h); ctx.restore(); }   // a cinza fica por baixo da nuvem até o fim
    if (d > .14 && d < .8 && typeof Chefoes !== 'undefined' && Chefoes.fumaca) { ctx.save(); Chefoes.fumaca(ctx, WT, o.x, o.y, (d - .14)/.66, 46, 40); ctx.restore(); }   // a nuvem cobre a troca do corpo pela cinza
    return; }
  if (o.die != null) {   // corpo destruído (ou preso pela raiz): fica deitado e afunda na lama
    const k = cl(o.die), afunda = cl(k/.8), Hc = M.m0.h*s + 4, lama = k < .8 ? 1 : 1 - (k - .8)/.2, rx = M.m0.w*s*.55*(1 - .35*cl((k - .6)/.3)), ry = rx*.3, yc = -2;
    ctx.save(); ctx.globalAlpha *= .85*lama; ctx.fillStyle = '#5b4229'; ctx.beginPath(); ctx.ellipse(0, yc, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore();   // poça de lama que se fecha
    if (afunda < 1) { deita(1); ctx.save(); ctx.beginPath(); ctx.rect(-300, -300, 600, 300 + yc); ctx.clip(); ctx.translate(0, afunda*Hc); poe(ctx, IMG.corposeco_m0, M.m0, s, lado); ctx.restore(); ctx.translate((M.m0.w/2 - M.m0.ax)*s*lado, 0); }   // desce inteiro: a lama corta o corpo
    ctx.save(); ctx.globalAlpha *= lama; ctx.lineWidth = 3; ctx.strokeStyle = '#3a2a18'; ctx.beginPath(); ctx.ellipse(0, yc, rx, ry, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#8a6a42'; ctx.beginPath(); ctx.ellipse(0, yc, rx, ry, 0, .15*Math.PI, .85*Math.PI); ctx.stroke(); ctx.restore();   // aro da lama na linha do corte
    for (let i = 0; i < 3; i++) { const t = (k*2.4 + i*.37) % 1, bx = (i - 1)*rx*.45, r = 3.5 + 3*t; if (k < .12 || k > .88) continue; ctx.save(); ctx.globalAlpha *= (1 - t*.7); ctx.lineWidth = 1.5; ctx.strokeStyle = '#3a2a18'; ctx.fillStyle = '#6b4e30'; ctx.beginPath(); ctx.arc(bx, yc - t*7, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(214,190,150,.8)'; ctx.beginPath(); ctx.arc(bx - r*.35, yc - t*7 - r*.35, 1.4, 0, 7); ctx.fill(); ctx.restore(); }   // bolhas de lama: marrons, com um brilho pequeno
    return; }
  if (o.caido != null) {   // no chão, esperando: treme de leve perto de levantar
    const k = o.caido, seg = k*(o.dura || 4), q = seg < .14 ? 2 : seg < .3 ? 1 : 0, I = M['m' + q], tr = k > .75 ? Math.sin(k*90)*1.2*(k - .75)/.25 : 0;   // desaba: ajoelha, senta, deita
    const qk = seg >= .3 && seg < .5 ? Math.sin(Math.PI*(seg - .3)/.2) : 0, tranco = seg < .3 ? Math.sin(Math.PI*((seg < .14 ? seg : seg - .14)/(seg < .14 ? .14 : .16))) : 0;   // tranco a cada pose e um quique ao bater no chão
    deita(q === 0 ? 1 : q === 1 ? .5 : 0); if (q === 0) sombraD(1); else sombra(ctx, 27); ctx.save(); ctx.translate(tr, -5*qk); ctx.scale(1 + .06*tranco + .05*qk, 1 - .08*tranco - .06*qk); poe(ctx, IMG['corposeco_m' + q], I, s, lado); ctx.restore();
    if (q === 0) { const cy = -M.m0.h*s - 16, r = 9; ctx.save(); ctx.globalAlpha *= cl((seg - .3)/.25);   // anel: o tempo até levantar, acima do corpo deitado, sem tocar nele
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(24,18,12,.55)'; ctx.beginPath(); ctx.arc(0, cy, r, 0, 7); ctx.stroke();
      ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = k > .75 ? '#ffe27a' : '#f4ecd6'; ctx.beginPath(); ctx.arc(0, cy, r, -Math.PI/2, -Math.PI/2 + Math.PI*2*(1 - k)); ctx.stroke(); ctx.restore(); }
    return; }
  if (o.levanta != null) { const L = o.levanta; sombra(ctx, 27);
    if (L < .62) { const q = L < .3 ? 1 : 2, I = M['m' + q]; deita(q === 1 ? .5 : 0); const u = q === 1 ? L/.3 : (L - .3)/.32, tr = Math.sin(Math.PI*Math.min(1, u/.45)); ctx.save(); ctx.translate(0, -3*tr); ctx.scale(1 - .05*tr, 1 + .08*tr); poe(ctx, IMG['corposeco_m' + q], I, s, lado); ctx.restore(); return; }
    const u = (L - .62)/.38, v = /back/.test(nm) ? 'qback' : 'qfront', st = 1 - Math.sin(Math.PI*Math.min(1, u/.6))*.1; ctx.save(); ctx.translate(0, -4*Math.sin(Math.PI*Math.min(1, u/.5))); ctx.scale(2 - st, st);   // de pé em 3/4: estica e assenta
    anda(ctx, 'corposeco', v, mir, s, 0, o, 0); ctx.restore(); return; }
  sombra(ctx, 18); ctx.translate(nm === 'right' || /^q/.test(nm) ? inv*4*mir : 0, nm === "right" ? 0 : inv*2);   // golpe: só a inclinação do tronco, quase sem passo (revisor: o passo jogava a cabeça por cima do muro)
  anda(ctx, 'corposeco', nm, mir, s, o.lt*7.5, o, (nm === 'right' ? .07 : .04)*Math.sin(o.lt*3.75) + (o.atk != null ? inv*.26*mir : 0)); }
// sapo: fica sentado, achata, salta esticado (sapo_v: uma vista por direção) e pousa sentado. O corpo só avança no ar (sapoAnda); o pulo longo é o mesmo salto, mais alto
const SAPO_AR = .44, sapoAnda = p => cl((p - SAPO_AR)/(1 - SAPO_AR)), sapoCiclo = lt => ((lt*.62) % 1 + 1) % 1;
// pose do sapo em cada momento; u: 0..1 no ar (-1 = no chão); sy: achata ou estica; dx: bote; alto: altura do salto; giro: focinho para cima ou para baixo
function sapoPose(lt, pulo, inv, bate) { const longo = pulo != null, p = sapoCiclo(lt); let u = -1, sy = 1, dx = 0;
  if (longo) { if (pulo < .1) sy = 1 - .22*Math.sin(Math.PI*.5*pulo/.1); else if (pulo < .92) u = (pulo - .1)/.82; else sy = 1 - .2*Math.sin(Math.PI*(pulo - .92)/.08); }
  else if (bate) { sy = 1 + .16*Math.min(0, inv) + .08*Math.max(0, inv); dx = inv*(inv > 0 ? 9 : 4); }   // portão: achata e dá o bote de cabeça
  else if (p >= SAPO_AR) u = sapoAnda(p);
  else sy = p < .1 ? 1 - .2*Math.sin(Math.PI*p/.1) : p < .26 ? 1 + .025*Math.sin((p - .1)/.16*Math.PI) : 1 - .22*Math.sin(Math.PI*.5*cl((p - .26)/.15));   // amortece, respira, junta força
  const salta = u >= .04 && u < .8, q = salta ? (u - .04)/.76 : u >= .8 ? (u - .8)/.2 : 0, giro = salta ? -.06 + .62*q : u >= .8 ? .14*(1 - q) : 0;   // sobe de focinho para cima, desce de focinho para baixo; patas da frente chegam primeiro
  if (u >= .8) sy = 1.08 - .08*q; return { u, sy, dx, salta, q, giro, alto:u < 0 ? 0 : (longo ? 46 : 17)*Math.sin(Math.PI*u) }; }
// quanto o corpo sai do lugar no pulo, no golpe e no mergulho: [x, y, altura, encolhe ou estica, giro, em volta de que altura (px), quanto está afundado]. Os efeitos presos ao corpo usam isto (corpoDes, no index.html)
const SAPO_G = .188;   // giro do sapo no meio do salto, quando os pontos da pose esticada foram medidos
const noAr = (lt, atk, pulo) => sapoPose(lt, pulo, investe(atk), atk != null).salta;   // esticado no ar: desenho (e pontos) próprios
function desloca(kind, view, lt, atk, pulo, mg = 0, ang) { const [nm, mir] = VIEW[view] || VIEW.right, inv = investe(atk), lado = nm !== 'front' && nm !== 'back';
  if (kind === 'sapo') { const P = sapoPose(lt, pulo, inv, atk != null); return [lado ? P.dx*mir : 0, lado ? 0 : P.dx*.6, P.alto, P.sy, lado ? (P.salta ? P.giro - SAPO_G : P.giro)*mir : 0, P.salta ? I0h(nm, esc('sapo')) : 0, 0]; }
  if (kind === 'cuia') { const [x, y] = cuiaAgua(mg, ang); return [x + (lado ? inv*10*mir : 0), y, 0, 1, 0, 0, cuiaFunda(mg)]; }
  return [lado ? inv*4*mir : 0, nm === 'right' ? 0 : inv*2, 0]; }
// cuia mergulhando: sai da passarela para a água da frente (72: livre das tábuas e dos postes nas duas pontes) e afunda depois de chegar
function cuiaAgua(mg, ang) { if (!(mg > 0) || ang == null) return [0, 0]; let x = -Math.sin(ang), y = Math.cos(ang); if (y < 0) x = -x, y = -y; const k = 72*cl(mg*1.6); return [x*k, y*k]; }
const cuiaFunda = mg => cl((mg - .45)/.4);
function sapo(ctx, o, nm, mir, s, inv) { const lado = nm !== 'front' && nm !== 'back', { u, sy, dx, salta, q, giro, alto } = sapoPose(o.lt, o.pulo, inv, o.atk != null);
  sombra(ctx, 20, alto);
  ctx.translate(lado ? dx*mir : 0, -alto + (lado ? 0 : dx*.6)); const key = (salta ? 'sapo_v_' : 'sapo_') + nm; let I = J.sapo[nm]; ctx.save();
  if (salta) { const V = J.sapo_v[nm], e = cl(1 - Math.abs(q - .4)/.6); I = { ax:V.w/2, ay:V.h/2 + 2 }; ctx.translate(0, -I0h(nm, s)); if (lado) ctx.rotate(mir*giro); ctx.scale(lado ? 1 : 1.1, (.82 + .18*e)*(lado ? 1 : .84)); }
  else if (giro && lado) ctx.rotate(mir*giro);
  if (sy !== 1) ctx.scale(2 - sy, sy);
  poe(ctx, IMG[key], I, s, mir);
  ctx.restore(); }
const I0h = (nm, s) => J.sapo[nm].h*s*.5;   // meio do corpo sentado: o salto nasce dali
// sapo e cabeça-de-cuia morrendo: tomba para trás e some de uma vez dentro da nuvem de poeira (poeira.js)
function morre(ctx, o, nm, mir, s, WT) { const n = o.kind, k = o.die, I = J[n][nm], tomba = Math.min(1, k/.24), lado = nm === 'front' || nm === 'back' ? 1 : -mir, H = I.h*s;
  if (k < .3) { sombra(ctx, n === 'sapo' ? 23 : 19); ctx.save(); if (k < .05) ctx.translate(-mir*6*Math.sin(k/.05*Math.PI), 0);
    ctx.rotate(lado*.7*tomba*tomba); ctx.scale(1 + .12*tomba, 1 - .2*tomba);   // tomba uns 40° e amassa
    poe(ctx, IMG[n + '_' + nm], I, s, mir); ctx.restore(); }   // sem véu branco: ele desbota o contorno e o corpo parece transparente
  Poeira.nuvem(ctx, lado*H*.2, 2 + I.w*s*.12, (k - .17)/.55, { larg:Math.max(H*1.32, I.w*s*1.6), alto:H, n:6, forca:1, cobre:true }); }
// cabeça-de-cuia: anda como gente; mergulhado, só o topo da cabeça passa na água, com ondinhas em volta
function cuia(ctx, o, nm, mir, s, inv) { const mg = o.mg || 0, I = J.cuia[nm], Hh = I.h*s;
  ctx.translate(...cuiaAgua(mg, o.ang));
  const af = cuiaFunda(mg);   // quanto já afundou (a ida para o lado vem antes)
  if (af > .02) { const t = (o.lt || 0)*3; ctx.save(); ctx.scale(1, .36); for (let i = 0; i < 3; i++) { const f = ((t + i/3) % 1), r = 14 + f*34*af; ctx.globalAlpha = (o.alpha ?? 1)*.55*(1 - f)*af; ctx.lineWidth = 3; ctx.strokeStyle = '#d8efe6'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); } ctx.restore(); }
  else sombra(ctx, 19);
  ctx.save(); if (af > 0) { ctx.beginPath(); ctx.rect(-200, -400, 400, 400); ctx.clip(); ctx.translate(0, af*Hh*.86); }   // só afunda depois de chegar na água (sem corte reto na margem); fica só o alto da cabeça
  ctx.translate(nm === 'right' || /^q/.test(nm) ? inv*10*mir : 0, 0);
  anda(ctx, 'cuia', nm, mir, s, o.lt*8, o, 0); ctx.restore();
  if (af > .02) { ctx.save(); ctx.scale(1, .32); ctx.globalAlpha = (o.alpha ?? 1)*.8*af; ctx.lineWidth = 3; ctx.strokeStyle = '#e8f6ee'; ctx.beginPath(); ctx.arc(0, -2, 20, 0, 7); ctx.stroke(); ctx.restore(); } }   // a linha da água em volta da cabeça
// ponto do topo da cabeça (anel do tempo do corpo caído, números)
// corrimão da frente das duas pontes: cada poste e cada corda entra na fila de desenho pelo próprio pé, e cobre quem anda atrás dele.
// Não há imagem nova: antes da fila, copia da própria tela o pedaço com a ponte (já com água, noite e neve) e, na vez do poste, devolve só o contorno dele.
const Ponte = (() => {
  // y do pé (na corda, o meio dos dois postes) e o contorno, em pontos do mapa: x, y, x, y...
  const PECAS = [
    [359, 418.3,321.4,419.3,318.1,422.9,316.6,426.7,317.4,428.7,320,429.3,327.9,428.7,332.1,429.3,343.6,429.9,357.9,426.4,359.4,421.9,358.3,420.4,352.1,419.3,340.7,418.7,330.7,417.7,326.4],
    [336, 454.7,298.6,455.3,295.3,458.6,293.4,462.1,294,464.3,296.4,465,302.1,464.4,306.1,463.9,315,463.6,334.3,461.9,336.1,457.9,336.1,456,334.7,455.7,306.4,454.6,302.9],
    [312, 486.7,270,487.4,266.4,490.7,264.4,494.7,265,496.7,267.9,497.1,272.9,496.4,277.1,496,289.3,495.6,310,493.6,311.9,490,311.6,488.6,310,488.6,292.1,488.1,277.9,486.7,275],
    [277, 516.4,236.4,517.1,233,520,231.3,524.3,231.4,526.4,233.6,527,240,526.4,245.7,526.4,262.1,525.9,275.7,523.6,277.4,519.3,276.9,517.9,275.3,518,245.7,516.4,242.9],
    [330, 714.1,280.7,715.3,276.4,719,274.7,723.3,275.3,725.3,278.6,725.3,285,724.7,291.4,723.3,299.3,722.9,312.1,716.4,312.1,715.6,296.4,714.7,289.3],
    [368, 712.7,317.9,713.9,313.6,717.1,311.7,721,312.1,723.6,315,724,321.4,722.9,324.7,720.4,326.4,722.4,339.3,723.6,350.7,724.3,367.9,720.7,368.9,717.1,367.6,716.3,350.7,715.4,336.4,714.3,326.4,713,322.9],
    [405, 729.9,369.3,730.7,365.4,734.3,363.6,738.1,364.4,740.1,367.9,740.6,375,739.3,379.3,738.6,383.6,739.3,402.1,737.1,405.3,732.9,404.7,731.6,402.1,731.3,386.4,730.4,377.9],
    [447, 754,416.4,755.3,412.6,759,411,763.3,412.1,765.3,415.7,765.6,423.6,764.7,427.9,764.6,447.6,760,447.4,755.7,445.3,755.3,427.9,754.1,422.9],
    [341, 775.9,284.3,776.6,280.3,780.1,278.3,784.4,278.9,786.1,281.4,786.1,288.6,785.1,295.7,784,305.7,783.4,312.3,781.1,314.3,781.6,321.4,782.3,326.4,785.4,326.4,784,338.6,782.9,341.9,781.1,338.6,778.7,327.1,776.6,311.4,775.7,295.7],
    [342, 780.9,315.7,781.9,312.9,785.4,312,789.1,312.9,790.1,316.4,789.1,321.4,787.7,326,784.4,326.6,782,323.6],
    [383, 794.3,356.4,795.1,353.3,798.7,351.9,803,352.6,804.7,355.7,804.4,362.9,803.1,365.7,802,374.3,801.1,382.9,799.1,383.6,797.3,380,794.1,378.9,793.4,375.7,794.1,365.7],
    [427, 818.7,397.9,819.7,394.3,823.7,392.6,828,393.4,829.9,397.1,830,403.6,829,407.9,827.6,414.3,826.1,426.4,823,426.4,818.7,417.1,819,407.9,818.6,402.1],
    [347, 429.1,324.7,441.2,321.1,448.6,316.2,456.2,308.4,454.4,306.7,447.1,314.4,440.2,318.9,428.4,322.4],
    [324, 465.1,301.4,472.9,295.9,481.6,288,488.8,279,486.9,277.5,479.8,286.3,471.4,294.1,463.7,299.4],
    [294, 497.5,271.3,505.9,264,512.4,255.7,518.5,244.9,516.4,243.7,510.4,254.3,504.1,262.3,495.9,269.5],
    [386, 718.8,326.6,721,341,725.3,354,730.6,366.2,732.8,365.2,727.6,353.1,723.3,340.4,721.2,326.2],
    [426, 738.1,380.1,742.5,392.6,748.2,404.2,754.6,413.1,756.6,411.7,750.3,403,744.7,391.7,740.4,379.3],
    [362, 785.4,326.8,788.3,341.8,794.3,356.5,796.6,355.5,790.6,341.1,787.8,326.3],
    [405, 800.2,366.2,806.2,380.5,811.3,391.4,818.4,398.4,820.1,396.7,813.3,390,808.4,379.5,802.4,365.2]].map(([y, ...p]) => { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; const c = new Path2D(); for (let i = 0; i < p.length; i += 2) { c.lineTo(p[i], p[i + 1]); x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } c.closePath(); return { y, c, x0, y0, x1, y1, usa:false }; });
  const X0 = 400, X1 = 850, Y0 = 200, Y1 = 470;   // onde ficam as duas pontes
  let tela = null, tx = 0, ty = 0, alguma = false;
  const comeca = () => { for (const q of PECAS) q.usa = false; alguma = false; };
  // alguém com o pé em (x, y), meia largura m e altura h: marca o que está na frente dele
  function passa(x, y, m, h) { if (x + m < X0 || x - m > X1 || y < Y0 || y - h > Y1) return; for (const q of PECAS) if (!q.usa && q.y > y && x + m > q.x0 && x - m < q.x1 && y + 12 > q.y0 && y - h < q.y1) q.usa = alguma = true; }
  function naFila(ctx, WT, poe) { if (!alguma) return; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (const q of PECAS) if (q.usa) { poe(q.y, 23, q); x0 = Math.min(x0, q.x0); y0 = Math.min(y0, q.y0); x1 = Math.max(x1, q.x1); y1 = Math.max(y1, q.y1); }
    const cv = ctx.canvas; tx = Math.max(0, Math.floor(WT.a*x0 + WT.e) - 2); ty = Math.max(0, Math.floor(WT.d*y0 + WT.f) - 2); const w = Math.min(cv.width, Math.ceil(WT.a*x1 + WT.e) + 2) - tx, h = Math.min(cv.height, Math.ceil(WT.d*y1 + WT.f) + 2) - ty;
    if (w < 1 || h < 1) return comeca();   // ponte fora da tela
    try { if (!tela) tela = document.createElement('canvas'); if (tela.width < w || tela.height < h) { tela.width = Math.max(tela.width, w); tela.height = Math.max(tela.height, h); }
      const g = tela.getContext('2d'); if (!g) return comeca(); g.globalCompositeOperation = 'copy'; g.drawImage(cv, tx, ty, w, h, 0, 0, w, h); } catch (e) { comeca(); } }   // celular sem memória para mais uma tela: a partida segue sem o corrimão na frente e tenta de novo no próximo quadro
  function peca(ctx, WT, q) { if (!q.usa) return; ctx.save(); ctx.setTransform(WT); ctx.clip(q.c); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(tela, tx, ty); ctx.restore(); }
  const cobre = (x, y, m, h) => { for (const q of PECAS) if (q.usa && q.y > y && x + m > q.x0 && x - m < q.x1 && y > q.y0 && y - h < q.y1) return true; return false; };
  return { PECAS, comeca, passa, naFila, peca, cobre, zera: () => { tela = null; } }; })();   // zera: só o teste usa
return { MAPA, Ponte, KINDS, ALT, load, draw, desloca, noAr, sapoAnda, sapoCiclo, preparaAgua, naAgua, get AGUA() { return AGUA; } };
})();
