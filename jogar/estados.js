/* Estados das habilidades presos ao corpo do monstro.
   1) Fogo, gelo, lento e veneno: presos a pontos do corpo por vista (corpos.js, medido por ferramentas/pontos_corpo.mjs). A arte é imagem
      (corpo.webp, de frentes/efeitos-chao/montar.py); o código só posiciona, inclina para trás e troca o quadro. Uso, por monstro e por quadro:
        const e = Estados.corpo(tr, i);   // i: ver corpoDe no index.html (vista, lado, ponto do chão, altura, velocidade, o que está ligado)
        Estados.tras(ctx, e);  ...desenha o monstro...  Estados.gelado(ctx, e); Estados.frenteCorpo(ctx, e);
   2) Raio e escudo: uma imagem só (efeitos2_atlas.png + .json) para todos. Uso (no espaço do mundo, com a transformação do mapa já aplicada):
     await Estados.load('assets/fx/estados/');
     Estados.atras(ctx, 'escudo', x, y, h, w, t);   // antes de desenhar o monstro (metade de trás do aro)
     ...desenha o monstro (para 'raio', passe flash: Estados.pisca(t) ao desenhar o monstro)...
     Estados.frente(ctx, tipo, x, y, h, w, t);      // depois do monstro
   x,y = pés do monstro; h,w = altura e largura do monstro no mundo; t = segundos; tipo = 'raio'|'escudo'. */
const Estados = (() => {
  let A = null, M = null, C = null, P = null;   // A, M: raio, bolha e aro; C, P: chama e gelo
  async function load(base = '') {
    M = await fetch(base + 'efeitos2_atlas.json?v=2').then(r => r.json());
    A = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = base + 'efeitos2_atlas.png?v=2'; });
    const pega = async u => { let r = await fetch(u); if (!r.ok) r = await fetch(u, { cache:'reload' }); return r.json(); };   // negado (404 passageiro, que o rede.js não repete): pede de novo uma vez
    try { P = await pega(base + 'corpo.json?v=1'); C = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = base + 'corpo.webp?v=1'; }); } catch { C = null; }   // sem a chama e o gelo o jogo abre assim mesmo, só sem eles
  }
  // peça centrada em (x,y), altura h no mundo
  function peca(ctx, n, x, y, h, alpha = 1, giro = 0, esp = 1) {
    const [px, py, pw, ph] = M[n], k = h/ph; ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(esp, 1); ctx.globalAlpha *= alpha;
    ctx.drawImage(A, px, py, pw, ph, -pw*k/2, -ph*k/2, pw*k, ph*k); ctx.restore();
  }
  const pisca = t => Math.floor(t*12) % 4 === 0;   // eletrocutado: o monstro pisca branco 1 de cada 4 quadros
  function aro(ctx, x, y, h, w, t, frente) {        // aro nos pés, centrado na sombra; os 4 quadros pulsam
    const n = 'aro' + Math.floor(t*8) % 4, [, , pw, ph] = M[n], W = w*1.6, H = W*ph/pw, cy = y - h*.04;
    if (!frente) { ctx.save(); ctx.globalAlpha *= .28 + .08*Math.sin(t*8); ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.ellipse(x, cy, W*.36, H*.3, 0, 0, 7); ctx.fill(); ctx.restore(); }   // área dourada clara dentro do aro: no 568 lê como escudo, não como linha
    ctx.save(); ctx.beginPath(); frente ? ctx.rect(x - W, cy, 2*W, H) : ctx.rect(x - W, cy - H, 2*W, H); ctx.clip();
    peca(ctx, n, x, cy, H); ctx.restore();
  }
  const DESENHA = {
    raio(ctx, x, y, h, w, t) {   // 3 raios: um grande no chapéu, dois menores na borda de fora dos ombros; nunca no rosto
      const f = Math.floor(t*12), P = [[[-.64, .5, -.35, .42], [-.68, .66, -.5, .4]], [[.68, .52, .35, .42], [.64, .7, .5, .4]], [[.05, 1.08, .1, .56], [-.1, 1.03, -.15, .54]]];
      for (let i = 0; i < 3; i++) { const [dx, dy, g, k] = P[i][(f + i) % 2]; peca(ctx, 'raio' + (f + i) % 2,   // só os quadros 0 e 1: faíscas grossas e fora do raio grande
         x + dx*w, y - dy*h, h*k, 1, g, dx < 0 ? -1 : 1); }
    },
  };
  function atras(ctx, tipo, x, y, h, w, t) { if (tipo === 'escudo') aro(ctx, x, y, h, w, t, false); }
  function frente(ctx, tipo, x, y, h, w, t) { if (tipo === 'escudo') aro(ctx, x, y, h, w, t, true); else if (DESENHA[tipo]) DESENHA[tipo](ctx, x, y, h, w, t); }

  // ---- presos ao corpo ----
  const cl = k => Math.max(0, Math.min(1, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, volta = k => { k = cl(k) - 1; return 1 + 2.7*k*k*k + 1.7*k*k; };   // volta: cresce, passa um pouco do ponto e assenta
  const FOGO = { qps:11, base:173, entra:9, sai:4.5, deita:.42, ritmo:80 };   // quadros por segundo; px da base na peça; entra e sai por segundo; inclinação máxima (rad) e a velocidade em que chega perto dela
  // corpo visível de cada bloco de gelo, em fração da peça: [largura útil, altura útil, proporção largura/altura]
  const BLOCO = { bloco_alto:[.6, .9, .62], bloco_medio:[.64, .88, .8], bloco_largo:[.76, .86, 1.36] };
  const Z = new WeakMap(), CHEIO = 10; let nasc = 0, agora = -1, conta = 0, antes = 0;   // CHEIO: com mais monstros que isso sob efeito, quem entra leva menos peças (3 chamas em vez de 5, 3 gotas, sem névoa)
  const NADA = { f:[], v:[], c:[-.33, .33, 0, 1, 0] };
  // criatura ainda sem medida: pontos por proporção (rode ferramentas/pontos_corpo.mjs para ela)
  const geral = l => ({ f:[[-l*.42, .4, .5, 0], [0, .7, .45, 0], [l*.4, .38, .36, 0], [-l*.4, .16, .28, 1]], v:[[0, .45], [-l*.25, .3], [l*.25, .32], [-l*.2, .62]], c:[-l/2, l/2, 0, 1, 0] });
  const GERAL = {}; const pontos = (nome, vista, l) => { const K = CORPOS[nome]; if (K) return K[vista] || K.right || K.p0 || NADA; return GERAL[nome] || (GERAL[nome] = geral(l)); };
  const base = v => /^h\d$/.test(v) ? 'right' : /^(arma|bate|morde)$/.test(v) ? 'f45' : v.replace(/^[acvsEP]_/, '');   // agachar, pular ou bater na mesma direção: o desenho troca num quadro só, e os pontos também
  const LARGO = {}, largoDe = (nome, l) => LARGO[nome] || (LARGO[nome] = ['right', 'qfront', 'front', 'p0', 'f45', 'f90'].map(v => (CORPOS[nome] || {})[v]).filter(Boolean).reduce((a, v, i) => (a*i + v.c[1] - v.c[0])/(i + 1), l));   // largura da coroa de gelo: uma por monstro, para não mudar de tamanho na virada
  // i: { nome, vista, mir (1 direita, -1 esquerda), x, y (chão), alto (quanto o corpo está acima do lugar dele), u (altura do monstro), larg, vx, vy, t, vivo, some (0..1), prende (vista, pontos, lado, lista) => pontos já no lugar, ou null, fogo, gelo (0 ou s que faltam), lento, veneno, voa, giro:[duração, aperto] }
  function corpo(tr, i) { let e = Z.get(tr); if (!e) { if (!(i.fogo || i.gelo > 0 || i.lento || i.veneno)) return null; Z.set(tr, e = { sem:(nasc++*.618034) % 1, t:i.t, vista:i.vista, mir:i.mir, vista0:i.vista, mir0:i.mir, tv:-9, g:0, fogo:0, frio:0, ven:0, gelou:-9, soltou:-9, preso:false, deita:0, est:0, i:null }); }
    if (e.i === i) return e; if (i.t !== agora) { agora = i.t; antes = conta; conta = 0; } const ativo = i.fogo || i.gelo > 0 || i.lento || i.veneno; if (ativo && e.conta !== i.t) { e.conta = i.t; conta++; }   /* na pausa o tempo não anda: cada um conta uma vez só */ if (!e.tem) e.menos = Math.max(antes, conta) > CHEIO;   /* decidido quando o efeito começa: nada some no meio */ const dt = Math.max(0, Math.min(.1, i.t - e.t)); e.t = i.t; e.i = i;
    if (i.vista !== e.vista || i.mir !== e.mir) { const so = i.mir === e.mir && base(i.vista) === base(e.vista); e.vista0 = e.vista; e.mir0 = e.mir; e.vista = i.vista; e.mir = i.mir; if (!so) e.tv = i.t; else if (i.t - e.tv >= i.giro[0]) e.tv = -9; }
    const gi = i.giro, f = (i.t - e.tv)/gi[0]; e.q = f >= 0 && f < 1 ? sm(f) : 1; e.g = e.q < 1 ? 1 - gi[1]*Math.sin(Math.PI*f) : 1;   // na virada o corpo estreita: os pontos vão juntos, sem atraso
    const anda = (v, liga, a, b) => liga ? Math.min(1, v + dt*a) : Math.max(0, v - dt*b); if (dt > 0 || i.novo) { e.fogo = anda(e.fogo, i.fogo && !(i.gelo > 0), FOGO.entra, FOGO.sai); e.frio = anda(e.frio, i.lento && !(i.gelo > 0), 6, 4); e.ven = anda(e.ven, i.veneno, 8, 5); }
    const preso = i.gelo > 0; if (preso) e.fogo = 0; if (preso && !e.preso) e.gelou = i.t; if (!preso && e.preso) { e.soltou = i.t; e.bl = e.fim; } e.preso = preso;
    const k = Math.min(1, dt*16), lim = v => Math.max(-1, Math.min(1, v/FOGO.ritmo)); e.deita += (-FOGO.deita*lim(i.vx) - e.deita)*k; e.est += (.14*lim(i.vy) - e.est)*k;
    e.a = pontos(i.nome, e.vista0, i.larg/i.u); e.b = pontos(i.nome, e.vista, i.larg/i.u); if (i.prende) { e.a = i.prende(e.vista0, e.a, e.mir0, e.ga || (e.ga = {})); e.b = i.prende(e.vista, e.b, e.mir, e.gb || (e.gb = {})); }   /* corpo que se dobra (Boitatá): os pontos seguem a dobra */ e.tem = e.fogo > 0 || e.frio > 0 || e.ven > 0 || preso || i.t - e.soltou < .6; return e; }
  // meio da virada: entre os pontos da vista de antes e os da nova
  const mx = (e, a, b) => (e.q >= 1 || !a ? e.mir*b[0] : !b ? e.mir0*a[0] : e.mir0*a[0]*(1 - e.q) + e.mir*b[0]*e.q)*e.g, my = (e, a, b, n) => e.q >= 1 || !a ? b[n] : !b ? a[n] : a[n]*(1 - e.q) + b[n]*e.q;
  // do ponto do corpo (em alturas do monstro) para o mundo, com a pose do momento: agachado, esticado ou inclinado
  const LG = [0, 0]; function lugar(e, X, H) { const i = e.i, p = i.eixo || 0, c = Math.cos(i.incl || 0), s = Math.sin(i.incl || 0); H = H*(i.est || 1) - p; LG[0] = i.x + (X*c + H*s)*i.u; LG[1] = i.y - i.alto - (p + H*c - X*s)*i.u; return LG; }
  function fogo(ctx, e, frente) { const i = e.i, F = e.a.f, G = e.b.f, u = i.u, tam = volta(e.fogo)*i.some; if (!(tam > .02)) return;
    for (let n = 0, N = e.q < 1 ? Math.max(F.length, G.length) : G.length; n < N; n++) { const b = G[n], a = e.q < 1 ? F[n] : b, z = (e.q < .5 && a ? a : b || a)[3]; if (z !== frente || e.menos && n > 0 && n < N - 2) continue;
      const r = (e.sem*7.3 + n*.381966) % 1, s = Math.max(9, my(e, a, b, 2)*u)*tam*(!a ? e.q : !b ? 1 - e.q : 1)*(.88 + .24*((e.sem*3.1 + n*.27) % 1) + .05*Math.sin(i.t*(5 + 3*r) + r*40)); if (s < 1) continue;
      const [px, py, pw, ph] = P['fogo' + Math.floor(i.t*FOGO.qps*(.92 + .16*r) + r*8 + n*3) % 8], h = s/.94, w = h*pw/ph*(n % 2 ? -1 : 1);
      ctx.save(); const [X, Y] = lugar(e, mx(e, a, b), my(e, a, b, 1)); ctx.translate(X, Y); ctx.rotate(e.deita*(.8 + .4*r)); ctx.scale(w < 0 ? -1 : 1, 1 + e.est); ctx.drawImage(C, px, py, pw, ph, -Math.abs(w)/2, -h*FOGO.base/ph, Math.abs(w), h); ctx.restore(); } }
  const arte = (ctx, n, x, y, w, h) => { const [px, py, pw, ph] = P[n]; ctx.drawImage(C, px, py, pw, ph, x, y, w, h); };
  // lento: coroa de cristais nos pés (a metade de trás antes do corpo, a da frente depois) e névoa fria; quem voa leva só a névoa
  function frio(ctx, e, frente) { const i = e.i, k = volta(e.frio)*i.some; if (!(k > .02)) return; const de = i.prende ? e.a.c : pontos(i.nome, base(e.vista0), i.larg/i.u).c, c = i.prende ? e.b.c : pontos(i.nome, base(e.vista), i.larg/i.u).c, L = Math.max(22, largoDe(i.nome, i.larg/i.u)*i.u), m0 = [(de[0] + de[1])/2], m1 = [(c[0] + c[1])/2], cx = i.x + mx(e, m0, m1)*i.u, a0 = ctx.globalAlpha;
    if (i.voa) { if (frente) { const w = L*.95, h = w*.4; ctx.globalAlpha = a0*.85*k; arte(ctx, 'nevoa', cx - w/2 + 3*Math.sin(i.t*1.7), i.y - i.alto - (c[2] + (c[3] - c[2])*.27)*i.u - h*.45, w, h); ctx.globalAlpha = a0; } return; }
    const w = Math.min(L*1.32, L + 34)*k, [px, py, pw, ph] = P.coroa, h = w*ph/pw, y0 = i.y - h*.68, m = .52;
    if (!frente) { ctx.drawImage(C, px, py, pw, ph*m, cx - w/2, y0, w, h*m); return; }
    ctx.drawImage(C, px, py + ph*m, pw, ph*(1 - m), cx - w/2, y0 + h*m, w, h*(1 - m)); if (e.menos) return; const n = w*.95; ctx.globalAlpha = a0*.4*k; arte(ctx, 'nevoa', cx - n/2 + 4*Math.sin(i.t*1.3 + e.sem*9), i.y - n*.2, n, n*.28); ctx.globalAlpha = a0; }
  // congelado: o bloco da proporção do corpo, cobrindo da cabeça aos pés; quando quebra, as lascas voam
  function gelado(ctx, e) { if (!e || !e.tem || !C) return; const i = e.i;
    if (e.preso) { const c = e.b.c, l = (c[1] - c[0])*i.u*e.g*1.06 + 4, a = (c[3] - c[2])*(i.est || 1)*i.u*1.05 + 4, r = l/a, n = r < .7 ? 'bloco_alto' : r < 1.02 ? 'bloco_medio' : 'bloco_largo', B = BLOCO[n], [, , pw, ph] = P[n];
      let w = l/B[0], h = a/B[1]; const q = w/h/(pw/ph); if (q > 1.18) h *= q/1.18; else if (q < .85) w *= .85/q;   // o bloco quase não estica
      const k = .72 + .28*volta((i.t - e.gelou)/.16), tr = i.gelo < .3 ? 1.3*Math.sin(i.t*75)*(1 - i.gelo/.3) : 0, x = i.x + e.mir*((c[0] + c[1])/2 + (i.prende && n === 'bloco_largo' ? c[4]*.3 : 0))*i.u + tr,   /* corpo comprido de cabeça alta numa ponta: o bloco, mais estreito em cima, chega para o lado da cabeça */ y = i.y - i.alto - c[2]*i.u + h*(1 - B[1])*.62, a0 = ctx.globalAlpha;
      ctx.globalAlpha = a0*cl((i.t - e.gelou)/.08 + .3)*i.some; arte(ctx, n, x - w*k/2, y - h*k, w*k, h*k); ctx.globalAlpha = a0; e.fim = [x, y, w, h]; return; }
    const q = i.t - e.soltou; if (q < .6 && e.bl) { const [x, y, w, h] = e.bl, a0 = ctx.globalAlpha; ctx.globalAlpha = a0*(1 - cl((q - .4)/.2));
      for (let n = 0; n < 8; n++) { const s = (n*.618 + e.sem) % 1, lado = n % 2 ? 1 : -1, L = P['lasca' + n % 6], l = Math.min(26, w*(.13 + .13*s)), y1 = y - h*(.2 + .7*((n*.37) % 1)) - (60 + 60*s)*q + 520*q*q; ctx.save(); ctx.translate(x + lado*(w*(.3 + .16*((n*.71 + e.sem) % 1)) + (25 + 150*s)*q), Math.min(y1, y - 2)); ctx.rotate(lado*q*(3 + 5*s)); ctx.drawImage(C, L[0], L[1], L[2], L[3], -l/2, -l*L[3]/L[2]/2, l, l*L[3]/L[2]); ctx.restore(); }
      ctx.globalAlpha = a0; } }
  // veneno: gotas pequenas nascem espalhadas pelo corpo, sobem um pouco e estouram, cada uma no seu tempo; nunca no rosto (corpos.js)
  function veneno(ctx, e) { const i = e.i, V = e.b.v, F = e.a.v, u = i.u, k = e.ven*i.some; if (!(k > .02)) return; const l = Math.max(4.5, Math.min(12, u*.14));
    for (let n = 0, N = e.menos ? Math.min(3, V.length) : V.length; n < N; n++) { const r = (e.sem + n*.381966) % 1, q = (i.t*(.95 + .3*r) + r*5) % 1, f = q < .2 ? 0 : q < .45 ? 1 : q < .85 ? 2 : 3, a = e.q < 1 ? F[n] : V[n], h = l*(.75 + .5*((n*.53 + e.sem) % 1))*k*(f === 3 ? .95 : .7 + .3*Math.min(1, q*2.5));
      const [X, Y] = lugar(e, mx(e, a, V[n]), my(e, a, V[n], 1)); peca(ctx, 'bolha' + f, X, Y - .07*q*u, h); } }
  const tras = (ctx, e) => { if (e && e.tem && C) { frio(ctx, e, 0); fogo(ctx, e, 0); } }, frenteCorpo = (ctx, e) => { if (e && e.tem && C) { fogo(ctx, e, 1); frio(ctx, e, 1); veneno(ctx, e); } };
  return { load, corpo, tras, gelado, frenteCorpo, atras, frente, pisca, peca, get atlas() { return A; }, get mapa() { return M; } };
})();
