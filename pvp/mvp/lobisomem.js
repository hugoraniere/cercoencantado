// Lobisomem nível 1: o monstro comum do Sertão, no lugar do troll. EM TESTE: só com ?bichos=1 (bichos.js carrega este arquivo).
// Cada pose é um desenho da IA (frentes/lobisomem). Andando, o boneco é montado: pernas giram no quadril, braços no ombro, ao contrário das pernas.
// No portão ele fica de costas em três quartos, encarando a madeira (preparo, golpe e espera); o braço de cá ergue e desce. Nada é desenhado por código.
// draw(ctx, WT, {tr, x, y, T, salto, alpha, parado}); sem tr, desenha o retrato. Coordenadas do boneco em px do desenho (~355 de altura).
window.Lobisomem = (() => {
const ALTO = 92, ESC = ALTO/355;   // altura no mundo: 1,35× a primeira versão (68), o maior sem cobrir os vizinhos da fila em 568x320 (o troll tem 75)
const PASSO = 50, PASSO_Y = 19, APOIO = .6, LEVANTA = 17;   // quanto o pé vai à frente e atrás (andando de lado / subindo ou descendo), parte do ciclo apoiado
const POUSA = .12, VIRA = .34, CONTATO = .58, GOLPE = 1.3, MORTE = 1.8;
const FREIA = 110, RECUO = 39;   // pontos antes de parar em que freia; quanto o desenho fica atrás do ponto de jogo (a garra alcança a porta)
const cl = k => Math.max(0, Math.min(1, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, rampa = (u, a, b) => cl((u - a)/(b - a)), PI = Math.PI;
// vista por setor de 45 graus (0 = direita, 90 = desce); m = -1 espelha
const VISTAS = { 0:['right', 1], 45:['qfront', 1], 90:['front', 1], 135:['qfront', -1], 180:['right', -1], '-45':['qback', 1], '-90':['back', 1], '-135':['qback', -1] };
let J = null, IM = null, ESCURO = null;
const imagem = REDE.imagem;
function pinta(im, cor) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); return c; }
async function load(dir) { const j = await (await fetch(dir + 'atlas.json?v=12')).json(); IM = await imagem(dir + 'atlas.webp?v=12'); ESCURO = pinta(IM, 'rgba(22,26,40,.46)'); J = j; }
function peca(ctx, nome, folha = IM) { const [sx, sy, w, h, x, y] = J.p[nome], k = J.k; ctx.drawImage(folha, sx, sy, w, h, x, y, w/k, h/k); }
const sombra = (ctx, x, y, rx, altura = 0, forca = 1) => { ctx.save(); ctx.translate(x, y); Sombra.chao(ctx, rx, altura, forca); ctx.restore(); };
// um efeito (arranhão, fumaça) centrado em (x, y) do desenho
const efeito = (ctx, nome, x, y, k = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); peca(ctx, nome); ctx.restore(); };

// ---- o que cada monstro lembra: distância andada, fase do passo e a vista (que muda um setor por vez) ----
const ESTADO = new WeakMap();
const setor = g => { g = ((g % 360) + 540) % 360 - 180; return g === -180 ? 180 : g; }, redondo = ang => setor(Math.round(ang*180/PI/45)*45);
function estado(tr, T) { let e = ESTADO.get(tr); if (!e) ESTADO.set(tr, e = { d:tr.d - recuo(tr), f:(tr.walk || 0) % 1, g:redondo(tr.ang || 0), trocou:-9, ang:tr.ang || 0, pes:[[0, 0], [0, 0]] }); return e; }
function vira(e, alvo, T) { if (alvo === e.g || T - e.trocou < .08 && T >= e.trocou) return; e.g = setor(e.g + Math.sign(setor(alvo - e.g))*45); e.trocou = T; }
// de lado a passada é bem aberta (as pernas são curtas e o braço passa na frente); subindo ou descendo é curta
const passada = ang => PASSO_Y + (PASSO - PASSO_Y)*Math.cos(ang)**2;
// onde está o pé (0 ou 1) neste momento do ciclo, em px do desenho, na direção em que o monstro anda
function pe(f, ang, i) { const p = ((f + i*.5) % 1 + 1) % 1, a = passada(ang);
  const ao = p < APOIO ? 1 - 2*p/APOIO : -1 + 2*sm((p - APOIO)/(1 - APOIO)), sobe = p < APOIO ? 0 : Math.sin(PI*(p - APOIO)/(1 - APOIO));
  return [a*ao*Math.cos(ang), a*ao*Math.sin(ang) - LEVANTA*sobe, ao]; }   // o 3º número (-1 a 1) é o quanto a perna está à frente: os braços usam
// no chão o pé anda para trás na mesma velocidade do corpo para a frente: por isso não patina
const ciclo = ang => 2*passada(ang)*ESC/APOIO;
function andar(tr, e, T) {
  const d = tr.d - recuo(tr), dd = d - e.d; e.d = d;
  const g = (tr.ang || 0)*180/PI; if (Math.abs(setor(g - e.g)) > 29) vira(e, redondo(tr.ang || 0), T);
  e.ang = tr.ang || 0; if (dd > 0 && dd < 30) e.f += dd/ciclo(e.ang)/(1 + .07*(tr.arm || 0));
  e.pes = [pe(e.f, e.ang, 0), pe(e.f, e.ang, 1)];
}

// uma perna gira no quadril para o pé chegar em (px, py)
function perna(ctx, v, n, quadril, px, py, folha, dx = 0, dy = 0) { const [qx, qy] = quadril, len = -qy, a = -Math.asin(Math.max(-.6, Math.min(.6, px/len)));
  ctx.save(); ctx.translate(qx + dx, qy + dy + py + len*(1 - Math.cos(a))); ctx.rotate(a); ctx.translate(-qx, -qy); peca(ctx, `${v}_perna${n}`, folha); ctx.restore(); }
// um braço gira no ombro e, quando vai para a câmera ou para longe, encurta ou estica um pouco
function braco(ctx, v, n, ombro, vai, ang, folha, dx = 0, dy = 0, extra = 0) { const [ox, oy] = ombro;   // vai: quanto o braço está à frente (-1 a 1)
  ctx.save(); ctx.translate(ox + dx, oy + dy); ctx.rotate(extra - .55*vai*Math.abs(Math.cos(ang))); ctx.scale(1, 1 + .15*vai*Math.sin(ang)); ctx.translate(-ox, -oy); peca(ctx, `${v}_braco${n}`, folha); ctx.restore(); }
// o boneco montado; pes em px da tela (antes de espelhar). De três quartos, a perna e o braço do lado de cá passam por cima do corpo
function montado(ctx, v, m, ang, pes, bob, tomba, golpe) { const q = J.q[v], p = pes.map(([x, y, ao]) => [x*m, y, ao || 0]);
  const i = m > 0 ? [0, 1] : [1, 0], lado = n => q.quadril.length === 1 ? p[0] : p[i[n]];
  const pernaN = (n, pz = lado(n), folha, dx, dy) => perna(ctx, v, n, q.quadril[n], pz[0], pz[1], folha, dx, dy);
  // no golpe só o tronco e os braços avançam (os pés ficam plantados); o giro é em volta do quadril
  const G = golpe || { dx:0, dy:0, gira:0, sx:1, sy:1, braco:[0, 0] };
  const no_corpo = f => { ctx.save(); ctx.translate(G.dx, bob + G.dy - 90); ctx.rotate(tomba + G.gira); ctx.scale(G.sx, G.sy); ctx.translate(0, 90); f(); ctx.restore(); };
  const bracoN = (n, pz = lado(n), folha, dx, dy) => no_corpo(() => braco(ctx, v, n, q.ombro[n], -pz[2], ang, folha, dx, dy, G.braco[n]));
  const corpo = () => no_corpo(() => peca(ctx, v + '_corpo'));
  if (v === 'right') {   // de lado só há um desenho de braço e de perna: o de trás é a cópia escurecida, e a perna de cá passa por cima do corpo (como na folha lado.png)
    const f = p[1], frente = Math.max(0, -f[2]);   // o braço de trás só vai para a frente: para trás viraria uma mancha nas costas
    bracoN(0, [f[0], f[1], -frente], ESCURO, 40, -4); pernaN(0, f, ESCURO, 22, -5); corpo(); pernaN(0, [p[0][0], p[0][1]*.5, p[0][2]]); bracoN(0, p[0]); }
  else if (v === 'qfront' || v === 'qback') { const perto = v === 'qfront' ? 0 : 1, longe = 1 - perto;
    bracoN(longe); pernaN(longe); pernaN(perto); corpo(); bracoN(perto); }
  else { pernaN(0); pernaN(1); bracoN(0); bracoN(1); corpo(); } }   // de frente e de costas o braço sai de trás do colete
const PARADO = [[0, 0, 0], [0, 0, 0]];

// o golpe, de costas em três quartos (o portão fica para cima e à direita): [s dentro do ciclo, braço de cá, braço de lá, tronco x, y, giro]
// ângulo do braço em radianos: 0 = pendurado; negativo sobe para o lado do portão
const PASSOS = [[0, 0, 0, 0, 0, 0], [.12, 0, 0, 0, 0, 0], [.42, -2.05, .6, -22, 16, -.13], [CONTATO - .07, -2.3, .75, -26, 19, -.16],
  [CONTATO, -1.4, -.2, 22, -18, .13], [CONTATO + .08, -.65, -.45, 27, -14, .18], [.86, -.7, -.35, 22, -10, .12], [1.14, 0, 0, 0, 0, 0], [GOLPE, 0, 0, 0, 0, 0]];
function atacar(ctx, tr, e, T) { const t = tr.t;
  if (t < VIRA) {   // pousa os pés e vira de costas para nós, um setor por vez
    if (t > POUSA) vira(e, -45, T);
    const [v, m] = VISTAS[e.g], k = 1 - sm(t/POUSA); ctx.scale(m, 1); return montado(ctx, v, m, e.ang, e.pes.map(([x, y, ao]) => [x*k, y*k, ao*k]), 0, 0); }
  e.g = -45; e.pes = PARADO;
  const u = (t - VIRA) % GOLPE; let i = 0; while (u >= PASSOS[i + 1][0]) i++;
  const A = PASSOS[i], B = PASSOS[i + 1], bruto = (u - A[0])/(B[0] - A[0]), k = i === 3 ? bruto*bruto : sm(bruto);   // a descida do braço acelera até a batida
  const [ braco, outro, dx, dy, gira ] = [1, 2, 3, 4, 5].map(n => A[n] + (B[n] - A[n])*k);
  const bateu = Math.sin(PI*rampa(u, CONTATO, CONTATO + .18)), respira = .016*Math.sin(T*2.6);
  const encolhe = sm(rampa(u, .12, .46))*(1 - rampa(u, CONTATO - .07, CONTATO)), estica = Math.sin(PI*rampa(u, CONTATO - .05, CONTATO + .1));   // agacha no preparo e estica no bote
  montado(ctx, 'qback', 1, -PI/4, PARADO, 0, 0, { dx, dy, gira, sx:1 - respira + .09*encolhe - .05*estica + .07*bateu, sy:1 + respira - .1*encolhe + .09*estica - .08*bateu, braco:[outro, braco] });
  const bate = u >= CONTATO - .03 && u < CONTATO + .28 ? Math.min(3, Math.floor((u - CONTATO + .03)/.078)) : -1;
  if (bate >= 0) efeito(ctx, 'garra' + bate, 165, -215, .85);
}
function morrer(ctx, t, m) {
  const nome = t < .16 ? 'right_dano' : t < .44 ? 'caido0' : t < .64 ? 'caido1' : 'caido2', voo = rampa(t, .16, .44);
  const x = -45*sm(rampa(t, .08, .5)), y = -58*Math.sin(PI*voo) - 11*Math.sin(PI*rampa(t, .44, .6)), a = Math.sin(PI*rampa(t, .44, .6));
  const kn = (t - 1.1)/(MORTE - 1.1), some = kn > .22 ? 0 : 1;   // kn: a nuvem (poeira.js); o corpo sai inteiro, de uma vez, com ela já fechada na frente
  ctx.scale(m, 1); sombra(ctx, x, -4, t < .44 ? 80 : 130, -y, some);
  const g = -.45*sm(rampa(t, .22, .44))*(t < .44 ? 1 : 0);   // no ar o corpo já vai deitando
  if (some) { ctx.save(); ctx.translate(x, y - 100); ctx.rotate(g); ctx.translate(0, 100); ctx.scale(1 + .08*a, 1 - .1*a); peca(ctx, nome); ctx.restore(); }
  Poeira.nuvem(ctx, x, 10, kn, { larg:430, alto:190, n:6, forca:1, cobre:true });
}

function draw(ctx, WT, o) { if (!J) return; const tr = o.tr, k = ESC*(1 + .07*(tr?.arm || 0));
  ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1; ctx.translate(o.x, o.y); ctx.scale(k, k);
  if (!tr) { montado(ctx, 'qfront', 1, PI/4, PARADO, 0, 0); ctx.restore(); return; }
  const T = o.T, e = estado(tr, T);
  if (tr.state === 'die') { morrer(ctx, tr.t, VISTAS[e.g][1] || 1); ctx.restore(); return; }
  if (tr.state === 'walk' && !o.parado && !(tr.tonto > 0)) andar(tr, e, T);
  sombra(ctx, 0, -5, 88, (o.salto || 0)/k);
  const [v, m] = VISTAS[e.g], aperto = T >= e.trocou ? 1 - .12*(1 - cl((T - e.trocou)/.1)) : 1;   // a troca de vista estreita o corpo
  ctx.scale(aperto, 1);
  if (tr.tonto > 0) { ctx.scale(m, 1); ctx.rotate(.05*Math.sin(T*9)); peca(ctx, v + '_dano'); }
  else if (tr.state === 'atk') atacar(ctx, tr, e, T);
  else if (o.parado || tr.state !== 'walk') { ctx.scale(m, 1); const r = .016*Math.sin(T*2.6); ctx.scale(1 - r, 1 + r); montado(ctx, v, m, e.ang, PARADO, 0, 0); }
  else { const c = Math.cos(2*PI*(e.f - APOIO/2)); ctx.scale(m, 1); montado(ctx, v, m, e.ang, e.pes, -6*c*c, .028*Math.sin(2*PI*(e.f - .05))); }
  ctx.restore(); }
// o desenho vai ficando para trás do ponto de jogo: ele desacelera na tela e para antes da porta, sem mudar o alcance das torres nem o tempo de chegada
const recuo = tr => { if (tr.state !== 'walk') return RECUO; const x = cl(1 - (tr.stop - tr.d)/FREIA); return RECUO*x*x; };
return { load, draw, recuo, MORTE, quando:n => VIRA + CONTATO + n*GOLPE, get pronto() { return !!J; } };
})();
