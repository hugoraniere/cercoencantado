// Chefões, com arte do Gemini em 3 vistas (3/4 frente, perfil, 3/4 costas; o lado esquerdo é espelho).
// Uma folha só por chefão com todas as poses. O fogo é separado do corpo: 8 quadros (chama.png) na ponta do rabo do boitatá e no pescoço da mula.
// Boitatá (ferramentas/prep_chefao_folha.py): rasteja com uma onda que corre pelo corpo e vira seguindo o ângulo da estrada (cobra).
// Mula (ferramentas/prep_mula.py): vira a cada 22,5 graus, passo em 8 quadros, galope em 4, e em 3 vistas empina (R), dá coice (C), leva golpe (D) e anda sem fogo (A); a chama tem 3 tamanhos (mulafogo.png). Onda de fogo, brasas, calor do chão e poeira: mulaefeitos.png (ferramentas/prep_mula_efeitos.py).
// Curupira (ferramentas/prep_curupira.py): corpo sem pernas e as pernas quadro a quadro, por vista; a batida e a derrota são desenhos inteiros.
// Sem ctx.filter (o Safari do iPhone não tem): a versão branca do acerto é pré-calculada.
const Chefoes = (() => {
const cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2;
const FOLHAS = ['mula', 'boitata', 'curupira', 'chama', 'mulafogo', 'mulaefeitos'];
const VIEW = { right:['right', 1], left:['right', -1], front:['front', 1], back:['back', 1], qfront_r:['qfront', 1], qfront_l:['qfront', -1], qback_r:['qback', 1], qback_l:['qback', -1] };
const IMG = {}, J = {}; let pronto = false;   // a arte baixa com o jogo já aberto: até chegar, o chefão é só a sombra
const vista = (n, v) => { const r = VIEW[v] || VIEW.right; return r[0] === 'front' ? ['qfront', 1] : r[0] === 'back' ? ['qback', 1] : r; };   // boitatá (só no bote) e curupira não têm frente nem costas puras
function white(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); c.pad = img.pad; return c; }
function contorno(img, d, cor) { const c = document.createElement('canvas'); c.width = img.width + 2*d; c.height = img.height + 2*d; const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(img, d + d*Math.cos(a*Math.PI/8), d + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, d, d); c.pad = d; return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// morte: 3 poses de frente 3/4 (atingido, caindo, caído) antes da nuvem.
async function load(base = 'assets/chefoes/') {
  await Promise.all([0, 1, 2, 3, 4, 5, 6].map(async i => { const im = await loadImg(base.replace('chefoes/', 'fx/') + 'tufo' + i + '.png?v=3'), c = contorno(im, 5, '#4a3f38'), sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
    const g = sil.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3f38'; g.fillRect(0, 0, c.width, c.height); sil.pad = 5;
    IMG['tufo' + i] = im; IMG['tufoS' + i] = sil; }));   /* tufos do Gemini: a silhueta escura vai numa camada de baixo para todos, e só a borda de fora da nuvem fica contornada */
  await Promise.all(FOLHAS.map(async n => { [IMG[n], J[n]] = await Promise.all([loadImg(base + n + '.png?v=21'), fetch(base + n + '.json?v=14').then(r => r.json())]); if (n === 'boitata' || n === 'curupira') IMG[n + '_w'] = white(IMG[n]); }));
  pronto = true; }
// escala de cada folha: todas as poses no mesmo tamanho, para o chefão não encolher quando vira
const ESC = { mula:.598, boitata:.66, curupira:.435 };
const NITIDEZ = { mula:.9 };   // a folha da Mula guarda 90% dos pixels do desenho (o que a tela do celular mostra); W, H e âncoras do json seguem no tamanho cheio
const escala = (n, k) => (k || 1)*ESC[n];
// troca de vista: o corpo estreita, troca no meio e abre de novo (como o dragão), em vez de trocar num quadro só. Na meia-volta estreita mais.
// GIRO.t tem que ser menor que a espera entre duas vistas (VIRA_CHEFE no index.html): um giro nunca começa no meio do outro
const GIRO = { t:.28, volta:.34, vizinha:.18, vizinhaCobra:.38 };   // na cobra a cabeça muda muito de uma vista para a outra
function vira(o, nm, mir) { if (!o.ref) return [nm, mir, 1];
  const z = o.ref.giro || (o.ref.giro = { nm, mir, nm0:nm, mir0:mir, t:-9 });
  if (z.nm !== nm || z.mir !== mir) { z.nm0 = z.nm; z.mir0 = z.mir; z.nm = nm; z.mir = mir; z.t = o.tempo; }
  const f = (o.tempo - z.t)/GIRO.t; if (f < 0 || f >= 1) return [nm, mir, 1];
  const g = 1 - (z.mir0 !== mir ? GIRO.volta : o.kind === 'boitata' ? GIRO.vizinhaCobra : GIRO.vizinha)*Math.sin(Math.PI*f); return f < .5 ? [z.nm0, z.mir0, g] : [nm, mir, g]; }
// uma chama viva: quadro do ciclo, base presa em (x, y), ang = inclinação do corte, vento = para trás (o fogo deita quando corre). Em px da folha do chefão.
function chama(ctx, x, y, t, k, ang, vento, f = 'chama', pre = '') { const N = 8, I = J[f][pre + Math.floor(((t*12) % N + N) % N)], rad = Math.PI/180, gira = Math.max(0, ang - 25), incl = Math.min(ang, 25);
  ctx.save(); ctx.translate(x, y); ctx.rotate(gira*rad); ctx.transform(1, Math.tan(incl*rad), vento, 1, 0, 0); ctx.scale(k*(1 + 1.2*Math.max(0, vento)), k*(1 + .05*Math.sin(t*9))); ctx.drawImage(IMG[f], I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
// ataque (o golpe conta no meio do ciclo, em .5): prepara (E: a mula empina, o boitatá recolhe o pescoço), golpeia (P: pisoteia, dá o bote) e volta
const GOLPE = { arma:.46, solta:.74 };
const FOGO = { boitata:.36 };   // tamanho da chama no rabo
function folha(ctx, WT, o) {
  const n = o.kind, [nm0, mirV] = vista(n, o.view), nmV = o.atk != null && nm0 === 'qback' ? 'right' : nm0,   // de costas o rabo muda de lado entre o recuo e o bote: ataca de lado
     en = o.entra, [nm, mir, giro] = en != null ? [nmV, mirV, 1 - ENTRA.corpo*.6*Math.cos(Math.PI/2*Math.min(1, en))] : vira(o, nmV, mirV), s = escala(n, o.k), a = o.atk, t = (o.vivo ?? o.lt);
  if (en != null) o.ref.giro = { nm, mir, nm0:nm, mir0:mir, t:-9 };
  const w = o.lt*5, hit = o.flash && !(a != null && a < .6), pose = a != null ? (a >= GOLPE.arma && a < GOLPE.solta ? 'P' : 'E') : Math.floor(t*6) % 2 ? 'A' : 'B';
  const I = J[n][nm + '_' + pose], [sx, sy, W, H, ax, ay, F] = I;
  const dx = en != null ? s*(o.ref.cobra.peito - (ENTRA.base - ax)*giro)*(1 - ease(cl(o.assenta))) : 0;   // abrindo no portão: a frente do corpo fica onde estava ao rastejar e só depois assenta
  if (en != null) o.ref.cobra.forma = { enrola:giro, dx }; if (o.soForma) return;
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  ctx.save(); ctx.translate(mir*dx, (o.salto || 0) - 6); Sombra.chao(ctx, (a == null ? 70 : en != null ? 50 + 8*ease(cl(o.assenta)) : 58)*(o.k || 1)*giro, o.salto || 0, o.alpha ?? 1, .28); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1; if (dx) ctx.translate(mir*dx, 0); ctx.scale(mir*s*giro, s);
  if (a != null) {   // peso: recolhe, dá o bote e assenta
    const e = a < GOLPE.arma ? a/GOLPE.arma : a < GOLPE.solta ? (a - GOLPE.arma)/(GOLPE.solta - GOLPE.arma) : (a - GOLPE.solta)/(1 - GOLPE.solta);
    if (pose === 'P') { const b = Math.exp(-6*e); ctx.translate(8*(1 - b) + 10*b*Math.sin(Math.PI*cl(e*4)), 0); ctx.scale(1 + .07*b, 1 - .09*b); }
    else if (a < GOLPE.arma) { const b = Math.sin(Math.PI*cl(e/.5)); ctx.translate(-8*ease(e), 0); ctx.scale(1 + .03*b, 1 - .05*b); }
    else { const b = Math.exp(-5*e); ctx.scale(1 + .04*b, 1 - .05*b); } }
  else ctx.transform(1, 0, -.035*Math.sin(w*.5), 1, 0, 0);   // balança o pescoço de leve
  ctx.translate(-ax, -ay);
  // onda que corre da nuca para o rabo: colunas inclinadas que se encaixam (sem degrau na borda). A cabeça e o pescoço não ondulam.
  const onda = x => { const k = cl((W*.62 - x)/(W*.5)); return 9*k*k*(3 - 2*k)*Math.sin(x*.045 + w); };
  const corpo = src => { if (a != null) { ctx.drawImage(src, sx, sy, W, H, 0, 0, W, H); return; }
    const T = 8; let x = 0; for (; x < W*.62; x += T) { const y0 = onda(x), y1 = onda(x + T), L = Math.min(T + .6, W - x); ctx.save(); ctx.transform(1, (y1 - y0)/T, 0, 1, 0, y0 - (y1 - y0)/T*x); ctx.drawImage(src, sx + x, sy, L, H, x, 0, L, H); ctx.restore(); }
    ctx.drawImage(src, sx + x, sy, W - x, H, x, 0, W - x, H); };
  chama(ctx, F[0], F[1] + (a == null ? onda(F[0]) : 0), t, FOGO[n], F[3], (a != null ? (pose === 'P' ? .15 : 0) : .12) + .06*Math.sin(t*5)); corpo(IMG[n]);
  if (hit) { ctx.globalAlpha *= .3; corpo(IMG[n + '_w']); }   // acerto: um véu branco leve por cima, sem apagar o desenho
  ctx.restore();
}
// ---- Boitatá rastejando ----
// Vira seguindo o ângulo da estrada, em vez de trocar de desenho de uma vez. O rumo a vai de 0 (de frente) a 8 (de costas), em passos de 22,5 graus; negativo é para a esquerda.
// Cada vista vale até um rumo e tem uma faixa de pescoço (x0 a x1) que nunca encurta com o rumo; só o corpo dos lados encurta e abre (LARGO), como quem é visto de través.
// Para passar de uma vista à outra a cabeça estreita em volta do pescoço, troca no meio e abre (VIRA). Entre G1 e G4 o corpo é o mesmo desenho e nem se mexe; de e para F_C e K, que têm outro corpo, ele também recolhe até o pescoço.
// Para passar de um lado para o outro (de frente ou de costas), o corpo recolhe até o pescoço e abre do outro lado: a cabeça não sai do lugar.
const COBRA = [   // [até o rumo, pose, x0, x1, cabeça solta]
  [1.2, 'F_C', 96, 156, 'F'], [3.1, 'G1', 150, 265], [4.8, 'G2', 150, 275], [6.1, 'G3', 154, 269], [7.5, 'G4', 164, 262], [9, 'K', 64, 106]], DE_FRENTE = 0, OLHA_TRAS = 3, NUCA = 4, DE_COSTAS = 5;
const EIXO = { F_C:119.5, G1:212, G2:211, G3:213, G4:217, K:86 };   // meio do pescoço em cada pose: é por ele que as vistas se encaixam
const ROSTO = { F_C:[0, -156], G1:[21, -156], G2:[21, -161], G3:[33, -160], G4:[33, -150], K:[0, -170] };   // de onde sai o olhar de fogo (os olhos), a partir do meio do pescoço
const tab = (T, a) => { let i = 1; while (i < T.length - 1 && a > T[i][0]) i++; const [a0, v0] = T[i - 1], [a1, v1] = T[i]; return v0 + (v1 - v0)*cl((a - a0)/(a1 - a0)); };
const LARGO = [[1.2, .7], [2, .78], [3.3, .95], [4, 1], [4.7, .97], [5.9, .82], [7.5, .62]], LARGO_F = [[0, .8], [1.2, 1]], LARGO_K = [[7.5, 1.2], [7.9, 1]], OUTRO = [[7.5, .5], [7.9, 1]];   // corpo do lado do rabo (F: de frente, K: de costas); e a volta do outro lado, que só existe de costas
const SOBE = [[1.2, 26], [3, 0]], MEIO = [[0, 38], [1.2, 48], [2, 62], [4, 80], [5.9, 72], [7.5, 34], [8, 4]];   // quanto o rabo sobe na tela perto da frente (ele fica mais longe); distância do pescoço ao meio do corpo
const RUMO_V = { front:0, qfront_r:2, right:4, qback_r:6, back:8, qback_l:-6, left:-4, qfront_l:-2 }, TROCA_LADO = .3, VIRA = { t:.2, meio:.4, cabeca:.42, corpo:.2, volta:.45 }, ENTRA = { t:.28, meio:.36, corpo:.38, cabeca:.25, assenta:.35, base:178, peito:34 };   // s para o corpo passar de um lado para o outro; VIRA: s da troca de vista, em que ponto troca e quanto a cabeça, o corpo comprido e o corpo em volta (de frente e de costas) estreitam nela: o comprido quase nada, senão o rabo vira sanfona. ENTRA: chegada ao portão, do rastejar para o enrolado; base e peito: borda da frente do corpo no enrolado (px do desenho) e no rastejar (do meio do pescoço)
const aperta = (f, m) => f < 0 || f >= 1 ? 0 : f < m ? Math.sin(Math.PI/2*f/m) : Math.cos(Math.PI/2*(f - m)/(1 - m));
let RASC = null; const rascunho = (w, h) => { RASC = RASC || document.createElement('canvas'); if (RASC.width < w) RASC.width = w; if (RASC.height < h) RASC.height = h; return RASC; };
// vista que o rumo pede. Com o olhar de fogo (o.ref.olha = { lado, t }, que o jogo conta) os olhos têm que aparecer: de costas ela olha por cima do ombro, para o lado do alvo; com o alvo atrás da cabeça, encara de frente.
function vistaCobra(ab, z, olha) { let v = COBRA.findIndex(c => ab < c[0]); if (z.v >= 0 && Math.abs(v - z.v) === 1 && Math.abs(ab - COBRA[Math.min(v, z.v)][0]) < .12) v = z.v; z.v = v;
  if (!olha || !(olha.t > 0)) return v; if (v >= NUCA) { z.lado = olha.lado; return OLHA_TRAS; } return z.lado === olha.lado ? v : DE_FRENTE; }
function cobra(ctx, WT, o) {
  const a = o.ang == null ? RUMO_V[o.view] ?? 4 : Math.atan2(Math.cos(o.ang), Math.sin(o.ang))/(Math.PI/8), ab = Math.abs(a), z0 = { lado:a < 0 ? -1 : 1, L:a < 0 ? -1 : 1, v:-1, p:-1, vt:-9 }, z = o.ref ? o.ref.cobra || (o.ref.cobra = z0) : z0;
  if (ab > .8 && ab < 7.8) z.lado = a < 0 ? -1 : 1;   // quase de frente ou de costas: fica no lado em que estava
  const agora = o.vivo ?? o.tempo ?? 0, dt = Math.max(0, Math.min(.1, agora - (z.t ?? agora))), quer = (o.entra != null || o.chega) && z.p >= 0 ? z.p : vistaCobra(ab, z, o.ref && o.ref.olha); z.t = agora;   // o relógio do fogo: congelado no meio da troca, fica como está
  z.L += Math.sign(z.lado - z.L)*Math.min(Math.abs(z.lado - z.L), dt*2/TROCA_LADO);
  if (z.p < 0) z.p = quer; if (z.p !== quer && agora - z.vt >= VIRA.t) { z.vt = agora; z.de = z.p; z.vai = quer; z.outro = [z.p, quer].some(i => i === DE_FRENTE || i === DE_COSTAS); }
  const f = (agora - z.vt)/VIRA.t, meia = aperta(f, VIRA.meio), en = o.entra != null ? Math.sin(Math.PI/2*o.entra) : 0; if (f >= VIRA.meio && z.de != null) { z.p = z.vai; z.de = null; }
  if (o.ref) { const [nm, mir] = vista('boitata', o.view); o.ref.giro = { nm, mir, nm0:nm, mir0:mir, t:-9 }; }   // no portão a pose do bote gira a partir daqui
  const v = z.p, frente = v === DE_FRENTE, costas = v === DE_COSTAS, [, pose, x0, x1, solta] = COBRA[v], s = escala('boitata', o.k), t = o.vivo ?? o.lt, w = o.lt*5, q = '_' + (Math.floor(t*6) % 2 ? 'A' : 'B'), mir = z.L < 0 ? -1 : 1, vai = Math.sin(Math.abs(z.L)*Math.PI/2);
  const abre = Math.max(.16, vai*(1 - (z.outro ? frente || costas ? VIRA.volta : VIRA.corpo : 0)*meia)*(1 - ENTRA.corpo*en)), g = Math.min((1 - VIRA.cabeca*meia)*(1 - ENTRA.cabeca*en), frente || costas ? 1 : .4 + .6*vai);   // o corpo nunca chega a zero: com largura nenhuma o pescoço ficaria sem contorno do lado
  const P = J.boitata[solta ? pose : pose + q], [sx, sy, W, H, , ay, F] = P, E = EIXO[pose], kr = tab(frente ? LARGO_F : costas ? LARGO_K : LARGO, ab)*abre, ko = tab(OUTRO, ab)*abre, sobe = frente || costas ? 0 : tab(SOBE, ab);
  const G = x => E + (x - E)*g, X = x => x < x0 ? G(x0) - (x0 - x)*kr : x > x1 ? G(x1) + (x - x1)*(costas ? ko : g) : G(x), Y = x => { const d = cl((x0 - x)/x0), k = cl(d*1.25); return 9*k*k*(3 - 2*k)*Math.sin(x*.045 + w)*(frente ? .6 : 1) - sobe*d*d; };
  z.forma = { X, Y, E, s, mir, meio:tab(MEIO, ab)*vai, pende:.035*Math.sin(w*.5) };   // por onde o corpo passou neste quadro: é nela que o fogo, o gelo e o veneno se prendem (prendeCobra)
  z.peito = tab(MEIO, ab)*vai + ENTRA.peito*g; const [rx, ry] = ROSTO[pose]; z.rosto = [mir*s*(tab(MEIO, ab)*vai + rx*g), s*ry];
  if (o.soForma) return;
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  ctx.save(); ctx.translate(mir*s*tab(MEIO, ab)*vai*(1 - abre)*.8, (o.salto || 0) - 6); Sombra.chao(ctx, (46 + 24*Math.min(1, costas ? .5 + ko*.3 : kr))*(1 - .18*en)*(o.k || 1), o.salto || 0, o.alpha ?? 1, .28); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1; ctx.scale(mir*s, s); ctx.transform(1, 0, -.035*Math.sin(w*.5), 1, 0, 0); ctx.translate(tab(MEIO, ab)*vai - E, -ay);
  const topo = costas ? 104 : 0, T = 8;   // de costas a volta do corpo passa por baixo da cabeça: da linha topo para cima só a cabeça estreita
  const tira = (src, a, b) => { const A = X(a), k = (X(b) - A)/(b - a), ya = Y(a), m = (Y(b) - ya)/(b - a), L = Math.min(b - a + .6, W - a); if (Math.abs(k) < .02) return;
    ctx.save(); ctx.transform(k, m, 0, 1, A - a*k, ya - a*m); ctx.drawImage(src, sx + a, sy + topo, L, H - topo, a, topo, L, H - topo); ctx.restore(); };
  const corpo = src => { const fim = costas ? x1 : W;
    if (kr < .5) { const alto = 100, c = rascunho(x0, H + 2*alto), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);   // muito encolhido: pinta inteiro com a onda e encolhe de uma vez, senão a borda fica serrilhada
      for (let x = 0; x < x0; x += 8) { const L = Math.min(8, x0 - x), y0 = Y(x), m = (Y(x + L) - y0)/L; g.save(); g.transform(1, m, 0, 1, 0, alto + y0 - x*m); g.drawImage(src, sx + x, sy + topo, Math.min(L + .6, x0 - x), H - topo, x, topo, Math.min(L + .6, x0 - x), H - topo); g.restore(); }
      ctx.drawImage(c, 0, 0, x0, H + 2*alto, X(0), -alto, x0*kr + .6, H + 2*alto); }
    else for (let x = 0; x < x0; x += T) tira(src, x, Math.min(x0, x + T));
    if (fim < W) tira(src, fim, W);
    ctx.drawImage(src, sx + x0, sy + topo, fim - x0, H - topo, X(x0), topo, (fim - x0)*g, H - topo); if (topo) ctx.drawImage(src, sx, sy, W, topo + .6, G(0), 0, W*g, topo + .6);
    if (solta) { const C = J.boitata[solta + q]; ctx.drawImage(src, C[0], C[1], C[2], C[3], E - C[4]*g, ay - C[5], C[2]*g, C[3]); } };
  chama(ctx, X(F[0]), F[1] + Y(F[0]), t, FOGO.boitata, F[3], .12*abre + .06*Math.sin(t*5)); corpo(IMG.boitata);
  if (o.flash) { ctx.globalAlpha *= .3; corpo(IMG.boitata_w); }   // acerto: um véu branco leve por cima, sem apagar o desenho
  ctx.restore();
}
// Os pontos de corpos.js foram medidos com a cobra parada em cinco vistas. Aqui cada um volta para o lugar dele no desenho e sai onde o desenho está agora: encurtado, na onda do rastejo ou no meio da virada.
const VISTA_COBRA = ['front', 'qfront', 'right', 'qback', 'qback', 'back'], PARADA = { front:[0, 0], qfront:[1, 2], right:[2, 4], qback:[3, 6], back:[5, 8] };   // vista de corpos.js para cada linha de COBRA; e em que linha e rumo cada vista foi medida
const vistaDaCobra = ref => ref.cobra && ref.cobra.forma && !ref.cobra.forma.enrola ? [VISTA_COBRA[ref.cobra.p], ref.cobra.L < 0 ? -1 : 1] : null;
// P: os pontos da vista (em alturas u do monstro); lado: 1 ou -1, por quem Estados ainda vai multiplicar; guarda: a lista pronta, reaproveitada a cada quadro
function prendeCobra(ref, vista, P, u, lado, guarda) { const q = ref.cobra.forma; if (q.enrola) { const x = v => v*q.enrola + q.dx/u, m = o => [x(o[0]), ...o.slice(1)]; return { f:P.f.map(m), v:P.v.map(m), c:[x(P.c[0]), x(P.c[1]), P.c[2], P.c[3], x(P.c[4])] }; }   // abrindo no portão (um terço de segundo): os pontos do enrolado abrem com ele
  const [i, r] = PARADA[vista], [, pose, x0, x1] = COBRA[i], E = EIXO[pose], meio = tab(MEIO, r), kr = tab(i === DE_FRENTE ? LARGO_F : i === DE_COSTAS ? LARGO_K : LARGO, r), ko = i === DE_COSTAS ? tab(OUTRO, r) : 1, sobe = i === DE_FRENTE || i === DE_COSTAS ? 0 : tab(SOBE, r);
  const poe = (p, x, h) => { let a = x*u/q.s - meio + E; if (a < x0) a = x0 - (x0 - a)/kr; else if (a > x1) a = x1 + (a - x1)/ko; const d = cl((x0 - a)/x0), b = a - E + q.E, alto = h*u/q.s - sobe*d*d - q.Y(b); p[0] = lado*q.mir*q.s*(q.meio + q.X(b) - q.E + q.pende*alto)/u; p[1] = q.s*alto/u; };
  for (const n of ['f', 'v']) { const L = guarda[n] || (guarda[n] = []); L.length = P[n].length; P[n].forEach((o, j) => { const p = L[j] || (L[j] = [0, 0, 0, 0]); poe(p, o[0], o[1]); p[2] = o[2]; p[3] = o[3]; }); }
  const c = guarda.c || (guarda.c = [0, 0, 0, 0, 0]), t = [0, 0], C = P.c; poe(t, C[0], .2); const e = t[0]; poe(t, C[1], .2); c[0] = Math.min(e, t[0]); c[1] = Math.max(e, t[0]); c[2] = C[2]; c[3] = C[3]; poe(t, C[4], C[3]); c[4] = t[0]; return guarda; }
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
function explosao(ctx, f, lado) { if (!pronto || f.t >= ONDA.some) return; const E = J.mulaefeitos; ctx.save(); ctx.translate(f.x, f.y - 10);
  if (f.t < ONDA.rompe) { const R = f.r*(.14 + .86*(1 - (1 - cl(f.t/ONDA.abre)) ** 1.8)); let i = 0; while (i < 3 && R > Math.sqrt(E['O' + i][6]*E['O' + (i + 1)][6])) i++;
    if (i || lado < 0) { if (i) { const h = R*.87, y0 = lado < 0 ? -400 : h*FAIXA[lado - 1] - 1;   /* 1 de sobra: sem risco entre as faixas */ ctx.beginPath(); ctx.rect(-400, y0, 800, (lado < 0 ? 0 : h*FAIXA[lado]) - y0); ctx.clip(); } solto(ctx, 'O' + i, 0, 0, R/E['O' + i][6]); } }
  else { const e = f.t - ONDA.rompe; for (let i = 0; E['Q' + i]; i++) { const [,,,,,, x, y] = E['Q' + i], q = e/(.18 + .36*rnd(i + 3)), k = f.r/170*1.5*(1 - q*q); if (q >= .92 || (y < 0 ? -1 : y < 148*.35 ? 1 : y < 148*.7 ? 2 : 3) !== lado) continue; const px = x*f.r/170*(1 + .1*e), py = y*f.r/170*(1 + .1*e); solto(ctx, 'Q' + i, px, py, k);
      const I = J.mulafogo['M' + Math.floor(f.t*12 + i*3) % 8], h = (.34 - .012*i)*(1 - q*q)*(.75 + .4*rnd(i + 60)); ctx.save(); ctx.translate(px, py); ctx.scale(i % 2 ? h : -h, h); ctx.drawImage(IMG.mulafogo, I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); } }
  ctx.restore(); }
// foco que fica queimando no chão: k tamanho, m espelho, fase; no fim encolhe e solta um fio de fumaça
const FOCO_FUMO = .9;
function foco(ctx, f) { if (!pronto || f.t < 0) return; const v = Math.min(1, f.t/.16)*cl((f.dur - f.t)/.55), I = J.mulafogo[(f.fase % 1 < .5 ? 'M' : 'G') + Math.floor((f.t*11 + f.fase*8) % 8)];
  if (v > .05) { calor(ctx, f.x, f.y, 34*f.k*2.4*v, 17*f.k*2.4*v, .55); const h = f.k*v*(1 + .1*Math.sin(f.t*9 + f.fase*20)); ctx.save(); ctx.translate(f.x, f.y); ctx.transform(1, 0, .1*Math.sin(f.t*4 + f.fase*9), 1, 0, 0); ctx.scale(f.m*f.k*(.5 + .5*v), h); ctx.drawImage(IMG.mulafogo, I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
  for (let i = 0; i < 3; i++) { const q = (f.t - f.dur + .5 - i*.16)/FOCO_FUMO; if (q > 0 && q < 1) tufo(ctx, FUMO, 5 + i % 3, f.x + f.m*(3 + 9*q) + 3*Math.sin(q*5 + i), f.y - 10 - 46*q, f.m*(.1 + .22*q)*(.7 + f.k), .5*Math.min(1, q*5)*(1 - q)); } }
// poeira: a arte é branca; cada cor de chão vira uma folha guardada, pintada uma vez
const FUMO = '#6d625a', TINTA = {}; function tinta(cor) { if (TINTA[cor]) return TINTA[cor]; const c = document.createElement('canvas'), A = [0, 1, 2, 3, 4, 5, 6, 7].map(i => J.mulaefeitos['A' + i]), X = []; c.width = A.reduce((n, a) => { X.push(n); return n + a[2] + 2; }, 0); c.height = Math.max(...A.map(a => a[3])); const g = c.getContext('2d');
  A.forEach((a, i) => g.drawImage(IMG.mulaefeitos, a[0], a[1], a[2], a[3], X[i], 0, a[2], a[3])); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); return TINTA[cor] = { c, X, A }; }
function tufo(ctx, cor, i, x, y, k, a) { const { c, X, A } = tinta(cor), I = A[i]; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(k, Math.abs(k)); ctx.drawImage(c, X[i], 0, I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
// um tufo: nasce no casco varrido para trás (m), cresce, abre em nuvem e some
function poeira(ctx, p) { if (!pronto) return; const q = p.t/p.dur, e = 1 - (1 - q) ** 2, k = p.k*(.45 + .75*e), a = Math.min(1, p.t/.04)*(p.a ?? 1), v = cl((q - .22)/.4);
  if (v < 1) tufo(ctx, p.cor, Math.min(3, Math.floor(q*7)), p.x, p.y, p.m*k, a*(1 - v)); if (v > 0) tufo(ctx, p.cor, Math.min(7, 4 + Math.floor((q - .22)*5.2)), p.x + p.m*8*k, p.y - 20*k, p.m*k*(.75 + .4*e), a*v*(1 - q*q)); }
// quais cascos tocaram o chão desde a última vez: 1 os da frente, -1 os de trás, 0 um de cada par (passo), null nenhum
function pisa(o, lt, corre, k) { const gal = corre && o.galope0 != null, f = gal ? (lt - o.galope0)/(MULA.galope*k) : lt/(MULA.passo*k), n = Math.floor(f*2 + (gal ? .5 : 0)), antes = o.pisaG === gal ? o.pisaN : null; o.pisaG = gal; o.pisaN = n; return antes == null || n === antes ? null : gal ? (n % 2 ? 1 : -1) : 0; }
// o aviso no chão, embaixo de todos: o calor cresce até o alcance de verdade (a mesma conta da explosão, ALCANCE_Y no index.html)
function aviso(ctx, x, y, r, ry, k, t) { if (!pronto) return; const e = 1 - (1 - cl(k/.2)) ** 3; calor(ctx, x, y, r*e, ry*e, Math.min(1, .55 + .45*k)*(1 - .12*Math.abs(Math.sin(t*(7 + 9*k))))); }
// torre que a explosão vai pegar: o pé esquenta (frente = false, antes dela) e solta brasas (depois dela)
function marca(ctx, x, y, k, t, frente) { if (!pronto) return; if (!frente) { calor(ctx, x, y + 6, 74, 47, k); return; }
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
// lado da queda (1 direita, -1 espelho): a Mula cai para onde estava virada, que no portão é o contrário da vista; o Boitatá cai para o lado em que o corpo está desenhado; o Curupira segue a vista
const ladoMorte = o => o.kind === 'mula' && o.ref && o.ref.rumo ? o.ref.rumo.lado : o.kind === 'boitata' && o.ref && o.ref.cobra ? (o.ref.cobra.L < 0 ? -1 : 1) : vista(o.kind, o.view)[1];
function chefe(ctx, WT, o) {
  if (!pronto) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); Sombra.chao(ctx, 40, 0, o.alpha ?? 1, .4); ctx.restore(); return; }
  if (o.die != null) return morte(ctx, WT, o, ladoMorte(o), o.die);
  if (o.kind === 'curupira') return curupira(ctx, WT, o); if (o.kind === 'mula') return mula(ctx, WT, o); if (o.kind !== 'boitata') return folha(ctx, WT, o);
  const z = o.ref && o.ref.cobra; o.entra = null; if (o.atk == null) { if (z) z.chegou = null; return cobra(ctx, WT, o); }
  // chegou ao portão: vai direto do rastejar para o enrolado, com o rabo sempre para trás, trocando no ponto mais estreito
  if (z) { const agora = o.vivo ?? o.tempo ?? 0, f = (agora - (z.chegou ??= agora))/ENTRA.t; if (f < ENTRA.meio) { o.entra = Math.max(0, f)/ENTRA.meio; return cobra(ctx, WT, o); }
    o.assenta = (f - ENTRA.meio)*ENTRA.t/ENTRA.assenta; if (o.assenta < 1) o.entra = (f - ENTRA.meio)/(1 - ENTRA.meio); }
  if (z) z.forma = null;   // enrolado: os pontos de fogo, gelo e veneno voltam a ser os da pose
  folha(ctx, WT, o);
}
// a forma da cobra neste quadro, sem desenhar: o fogo de trás do corpo é pintado antes dele e já precisa saber por onde ele vai passar
const forma = o => { if (pronto) { o.soForma = true; chefe(null, null, o); } };
// curupira andando: as pernas já vêm desenhadas quadro a quadro (ferramentas/pernas_curupira.py), com o pé SEMPRE virado para trás, reto no chão e sem patinar. Aqui só se escolhe o quadro de cada uma.
const QUAL_LONGE = { right:0, qback:0, qfront:1 }, CABELO = 66;   // QUAL_LONGE: perna que fica atrás; CABELO: altura do fogo que balança, em px da folha
function curupira(ctx, WT, o) {
  const n = 'curupira', [nmV, mirV] = vista(n, o.view), [nm, mir, giro] = vira(o, nmV, mirV), s = escala(n, o.k), a = o.atk, t = o.vivo ?? o.lt, C = J[n];
  const w = o.lt*7/(o.k || 1), { n:PASSOS, quadril, desce, sobe, parado } = C.passo, hit = o.flash && !(a != null && a < .6), pose = a == null ? '0' : a < GOLPE.arma ? 'E' : a < GOLPE.solta ? 'P' : '0', I = C[nm + '_' + pose], [sx, sy, W, H, ax, ay, Q] = I;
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
      for (const i of [longe, 1 - longe]) { const q = anda ? Math.floor(((f + i*.5) % 1)*PASSOS) : 'S', [px, py, pw, ph, qx, qy] = C[nm + (i === longe && nm === 'right' ? '_d' : '_p') + q]; ctx.drawImage(src, px, py, pw, ph, Q[i*2] - ax - qx, Q[i*2 + 1] - ay - qy, pw, ph); }
      ctx.translate(0, cai - quadril); ctx.rotate(tronco + (anda ? (nm === 'right' ? .03 + .03*Math.sin(2*w) : .045*Math.sin(w)) : 0)); ctx.translate(0, quadril); }
    ctx.translate(-ax, -ay); if (pose === 'E') ctx.drawImage(src, sx, sy, W, H, 0, 0, W, H); else cabelo(src); ctx.restore(); };
  pinta(IMG[n]); if (hit) { ctx.globalAlpha *= .3; pinta(IMG[n + '_w']); }   // acerto: um véu branco leve por cima, sem apagar o desenho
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
const HEAD = { boitata:{ qfront:[.79, .24], right:[.88, .2], qback:[.78, .2] },
  curupira:{ qfront:[.42, .1], right:[.4, .1], qback:[.3, .1] } };
function cabeca(o, nm, mir, giro = 1) { if (!pronto) return [o.x, o.y - 110]; const n = o.kind; if (n === 'mula') { const r = RUMO[o.view] ?? 4, I = J.mula[Math.abs(r) + '_0'], s = escala(n, o.k); return [o.x + (r < 0 ? -1 : 1)*(I[6][0] - I[4])*s, o.y + (I[6][1] - I[5] - 30)*s]; }
  const c = n === 'boitata' && o.ref && o.ref.cobra; if (c && c.rosto) return [o.x + c.rosto[0], o.y + c.rosto[1]];
  if (!nm) [nm, mir] = vista(n, o.view); const s = escala(n, o.k), h = HEAD[n][nm], q = J[n][nm + (n === 'boitata' ? '_E' : '_0')], I = { w:q[2], ax:q[4], ay:q[5], top:0 };
  return [o.x + mir*(h[0]*I.w - I.ax)*s*giro, o.y + (I.top + h[1]*(I.ay - I.top) - I.ay)*s]; }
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
return { load, chefe, forma, vistaDaCobra, prendeCobra, ladoMorte, cabeca, fumaca, explosao, foco, poeira, pisa, aviso, marca, GALOPE:{ arranca:MULA.arranca, ciclo:MULA.galope }, X_DURA:ONDA.some, FOCO_FUMO };
})();
