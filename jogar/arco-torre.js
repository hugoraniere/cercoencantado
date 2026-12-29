// Torre do caminho Flecha grande ("lanca" no código): arco gigante em pé num carrinho, que gira no trilho do tablado; a arqueira puxa a corda dele.
// Só desenho e origem do tiro: preço, dano, recarga, alcance e velocidade seguem na tabela TT do index.html. O preparo inteiro cabe dentro da recarga.
// Coordenadas das peças: pontos da folha na metade do tamanho (recortar.py). Carregar depois de arco_pecas.js e das torres; o index.html liga com ArcoTorre.liga(pasta), junto das artes que chegam depois. Até lá vale a torre antiga.
const ArcoTorre = (() => {
  const E = .285;                    // unidades do mundo por ponto da arte: torre com 98 de largura (a de nível 1 tem 88)
  const BAIXA = 78;                  // quanto o tablado desce sobre a base: é o que deixa a torre baixa
  const PISO = [250.5, 375], CHAO = 682;   // centro do trilho e pé da base, na folha da torre
  const RAIL = -421.5;               // o corrimão da frente foi desenhado ao lado da torre
  const FLECHA = { w:392, h:72, meio:386, x:901, comp:216 };   // peça da flecha e o comprimento dela no arco
  // tempos a partir do disparo, em segundos de recarga; o arco fica cheio FOLGA antes de poder atirar de novo
  const SOLTA = .5, POE = .95, PEGA = 1.1, FOLGA = .22, TIRO = .32;
  const VIRA = .39;   // troca de vista em 5 quadros: 1 estreitando no desenho antigo, 4 abrindo no novo; nunca transparente
  // por direção: eixo no trilho, pontas da corda, encaixe da flecha (solta, na mão com o corpo à frente, puxada), passo do corpo, pés,
  // ângulo da flecha [de, até] e quanto ela acompanha o alvo (de costas, longe da madeira ela parecia solta), braço que estica [ombro x, quanto], mão aberta e o passo até a corda para encaixar a flecha (mao, alc), poste que passa na frente [x, y, w, h], onde o arco começa a ceder
  const D = [
    { eixo:[151, 503], topo:[162, 251], baixo:[222, 485], n0:[199, 401], n1:[142, 405], n2:[104, 408], passo:[20, 0], mao:[137, 400], alc:[48, 0], pes:[86, 494], ang:[-34, 14], braco:[66, .38], poste:[164.5, 364, 23.5, 129], cede:330 },
    { eixo:[449, 498], topo:[443, 250], baixo:[486, 509], n0:[465, 390], n1:[433, 391], n2:[403, 391], passo:[13, 3], mao:[430, 385], alc:[28, 4], pes:[384, 468], ang:[-8, 38], braco:[366, .42], poste:[433.5, 376, 25, 121], cede:342 },
    { eixo:[674, 503], topo:[673, 240], baixo:[671, 528], n0:[672, 412], n1:[658, 404], n2:[638, 358], passo:[14, 28], mao:[641, 374], alc:[15, 32], pes:[630, 456], lado:-12, coice:2, ang:[48, 132], cede:352, curta:.56 },
    { eixo:[929, 494], topo:[912, 255], baixo:[986, 457], n0:[944, 384], n1:[905, 418], n2:[886, 430], segue:.75, passo:[14, -10], mao:[902, 434], alc:[30, -36], pes:[854, 540], ang:[-70, -28], poste:[949.5, 368, 23, 112], cede:300 },
    { eixo:[1187, 512], topo:[1187, 238], baixo:[1187, 436], n0:[1187, 366], n1:[1187, 398], n2:[1187, 430], segue:.62, passo:[0, -12], mao:[1187, 424], alc:[0, -34], pes:[1187, 561], ang:[-120, -60], cede:310, depe:true } ];
  // imagens inteiras da obra (começo e quase pronta) e da ruína, na medida das peças e com o eixo no meio; o número é quanto sobra abaixo do pé (frentes/flecha-grande-obra/recortar-obra.py)
  const EXTRAS = { obra0:8, obra1:4, ruina:12 };
  const NOMES = Object.keys(ARCO_PECAS).concat('corda', Object.keys(EXTRAS)), PC = {};
  let pronta = false;
  const EST = new WeakMap(), VOO = [], CRAVADAS = [], rad = g => g*Math.PI/180, cl1 = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a)*k;
  const suave = k => k*k*(3 - 2*k), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), e2 = t => t.type === 'lanca' && t.lvl > 0;
  const est = t => { let e = EST.get(t); if (!e) EST.set(t, e = { ang:rad(25), vel:0, k:1, f:1, u:POE, mix:1, ga:[0, 0], alvo:null, feito:null, giro:0 }); return e; };
  const centro = t => { const [x, y] = SPOTS[t.spot]; return [x, y + 24 - (CHAO - PISO[1] - BAIXA)*E]; };   // meio do trilho no mundo
  const cheio = t => LVL(t).cd - FOLGA;

  // ---- mira ----
  // direção do desenho para um ângulo de voo na tela (0 = direita, para baixo é positivo). Espelhado, conta a partir da esquerda
  const FAIXA = [[-30, 9, 0], [9, 54, 1], [54, 90, 2], [-72, -30, 3], [-90, -72, 4]];
  function direcao(e) { let g = e.ang*180/Math.PI; const f = Math.cos(e.ang) >= 0 ? 1 : -1, meio = e.k === 2 || e.k === 4; if (f < 0) g = g > 0 ? 180 - g : -180 - g;
    const ff = meio && Math.abs(Math.cos(e.ang)) < .3 ? e.f : f;   // de frente e de costas o lado só vira quando a mira passa bem do meio
    const [a, b] = FAIXA.find(q => q[2] === e.k); if (ff === e.f && g > a - 5 && g < b + 5) return [e.k, e.f];
    return [(FAIXA.find(([p, q]) => g >= p && g <= q) || FAIXA[g < 0 ? 4 : 2])[2], ff]; }
  const mundo = (t, d, f, [x, y]) => { const [cx, cy] = centro(t); return [cx + (x - d.eixo[0])*E*f, cy + (y - d.eixo[1])*E]; };
  const alvoXY = tr => { const [x, y] = onde(tr); return [x, y - hgt(tr)*.45]; };
  // enquanto prepara, a flecha acompanha o alvo dentro do limite do desenho; nos últimos .2 s da puxada, e só com o arco já quase virado para o alvo, vai ao ângulo em que o tiro sai
  // com o alvo acima da torre (e.alto), ela aponta para ele o tempo todo, do ponto p em que a flecha está (medida da arte)
  const ALTO = [.05, .25], sobe = g => suave(cl1((-Math.sin(g) - ALTO[0])/(ALTO[1] - ALTO[0]))), alto = (e, k) => k === 1 || k === 2 ? 0 : e.alto || 0;
  function angFlecha(t, e, k = e.k, f = e.f, p) { const a = angBase(t, e, k, f), w = e.visto ? alto(e, k)*suave(cl1((.6 - (e.erro || 0))/.4)) : 0; if (!w) return a; const d = D[k], [x, y] = mundo(t, d, f, p ? [mix(d.n2[0], p[0], w), mix(d.n2[1], p[1], w)] : d.n2), g = Math.atan2(e.visto[1] - y, e.visto[0] - x);
    const meio = rad((d.ang[0] + d.ang[1])/2), m = rad((d.ang[1] - d.ang[0])/2) + .2; return a + dif(meio + Math.max(-m, Math.min(m, dif(f > 0 ? g : Math.PI - g, meio))), a)*w; }
  function angBase(t, e, k, f) { const d = D[k], tela = g => f > 0 ? g : Math.PI - g, meio = rad((d.ang[0] + d.ang[1])/2), m = rad((d.ang[1] - d.ang[0])/2), a = meio + Math.max(-m, Math.min(m, dif(tela(e.ang), meio)))*(d.segue || 1);
    const q = suave(cl1((e.u - cheio(t) + .2)/.18))*suave(cl1((.32 - (e.erro || 0))/.22)); if (!q) return a; let g = e.ang; if (e.alvo) { const [nx, ny] = mundo(t, d, f, d.n2), [mx, my] = alvoXY(e.alvo); g = Math.atan2(my - ny, mx - nx); }
    return a + dif(meio + Math.max(-m - .2, Math.min(m + .2, dif(tela(g), meio))), a)*q; }
  // de onde o tiro nasce: a flecha do arco, no ponto em que ela cruza a madeira
  function origem(t) { const e = est(t), d = D[e.k], a = angFlecha(t, e), L = FLECHA.comp*.72*(d.curta || 1); return mundo(t, d, e.f, [d.n2[0] + Math.cos(a)*L, d.n2[1] + Math.sin(a)*L]); }
  function procura(t) { const [sx, sy] = SPOTS[t.spot], R = rangeOf(t)*1.3; let m = null;   // quem o jogo vai escolher: o mais adiantado; perto do alcance ela já se prepara
    let dentro = false; for (const tr of S.trolls) { if (!alive(tr) || tr.invis > 0 || tr.pulo > 0) continue; const [x, y] = onde(tr), l = Math.hypot(x - sx, (y - sy)*1.15), d = l <= rangeOf(t); if (l > R || dentro && !d) continue; if (!m || d && !dentro || tr.d > m.d) { m = tr; dentro = d; } } return m; }
  function passo(t, dt) { const e = est(t), rit = S.parado > 0 && S.tempoRapido ? 2 : 1, F = cheio(t); if (t.stun > 0) return;
    if (t.atk?.fired && e.feito !== t.atk) { e.feito = t.atk; dispara(t, e); }   // guarda o ataque, não um sim/não: travada logo depois de atirar, o tiro seguinte também sai do arco
    const falta = t.atk && !t.atk.fired ? Math.max(dt, TIRO - .03 - t.atk.t) : 0;
    e.alvo = falta ? t.atk.target : e.u < .3 ? null : procura(t);
    // relógio do preparo: espera com a flecha posta se não há ninguém por perto; se o alvo já está na mira, termina de puxar a tempo
    if (falta) e.u += Math.max(dt*rit, (F - e.u)*Math.min(1, dt/falta)); else if (e.u < POE || e.alvo) e.u = Math.min(F, e.u + dt*rit); else e.u = Math.max(POE, e.u - dt*.8);
    if (e.u >= F) e.cheio = (e.cheio || 0) + dt; else e.cheio = 0;
    let quer = 0, sb = 0; e.erro = 0; if (e.alvo) { const [ox, oy] = mundo(t, D[e.k], e.f, [D[e.k].eixo[0], D[e.k].eixo[1] - 105]), [mx, my] = e.visto = alvoXY(e.alvo), g = Math.atan2(my - oy, mx - ox), q = dif(g, e.ang); sb = sobe(g);
      quer = Math.max(-4.2, Math.min(4.2, q*(7 + 6*sb))); if (falta) quer = Math.abs(q/falta*1.3) > Math.abs(quer) ? q/falta*1.3 : quer; if (Math.abs(quer*dt) > Math.abs(q)) quer = q/dt; e.erro = Math.abs(q); }
    e.vel += (quer - e.vel)*Math.min(1, dt*(falta ? 40 : 11 + 9*sb)); e.ang = dif(e.ang + e.vel*dt, 0); e.giro += (cl1(Math.abs(e.vel)/2.2) - e.giro)*Math.min(1, dt*12);
    if (e.alvo || e.u >= SOLTA) e.alto = (e.alto || 0) + (sb - (e.alto || 0))*Math.min(1, dt*14);
    const [k, f] = direcao(e);
    if (k !== e.k || f !== e.f) { const p = pes(e); if (e.mix >= VIRA) e.antes = [e.k, e.f]; e.k = k; e.f = f; e.mix = 0; const n = pes(e); e.desl = [n[0] - p[0], n[1] - p[1]]; e.ga = [e.ga[0] + p[0] - n[0], e.ga[1] + p[1] - n[1]]; }   // ela dá a volta andando atrás do arco
    e.mix = Math.min(1, e.mix + dt/.084); const q = Math.exp(-dt*13); e.ga[0] *= q; e.ga[1] *= q; }
  const pes = e => { const d = D[e.k]; return [(d.pes[0] - d.eixo[0])*E*e.f, (d.pes[1] - d.eixo[1])*E]; };
  // A conta do tiro (de onde sai, linha, quem fura) é a mesma de antes do arco novo: sai do ponto CONTA. O desenho sai da flecha do arco e cruza essa linha bem no alvo.
  const CONTA = { 1:[-3.4, -110.93], 2:[-10.2, -116.115] }, conta = t => { const [x, y] = SPOTS[t.spot], c = CONTA[t.lvl > 1 || t.runa ? 2 : 1]; return [x + c[0], y + c[1]]; };
  const onde2 = s => { const g = s.grande, q = s.dist*g.k; return [g.x + g.vx*q, g.y + g.vy*q, q]; };
  function dispara(t, e) { const d = D[e.k], [mx, my] = conta(t); let s = null, perto = 60;
    for (const o of S.shots) if (o.reto && !o.grande) { const l = Math.hypot(o.x - o.vx*o.dist - mx, o.y - o.vy*o.dist - my); if (l < perto) { perto = l; s = o; } }
    const [vx, vy] = origem(t), [ax, ay] = t.atk ? alvoXY(t.atk.target) : [vx + Math.cos(e.ang), vy + Math.sin(e.ang)], longe = Math.max(1, Math.hypot(ax - vx, ay - vy)); e.u = 0; e.cheio = 0; e.vel = 0;
    if (s) { const reta = Math.hypot(ax - s.x + s.vx*s.dist, ay - s.y + s.vy*s.dist); s.grande = { x:vx, y:vy, vx:(ax - vx)/longe, vy:(ay - vy)/longe, k:reta > 40 && t.atk ? Math.max(.6, Math.min(1.4, longe/reta)) : 1, curta:d.curta || 1 }; VOO.push(s); }
    const [x, y] = mundo(t, d, e.f, d.eixo), c = Math.cos(e.ang), n = Math.sin(e.ang);   // dois sopros de poeira junto às rodas da frente, um de cada lado: a menina fica atrás do carrinho
    for (const l of [-1, 1]) S.fx.push(noPe({ kind:'poeira', x:e.k === 3 ? x + e.f*(9 + l*10) : e.k === 4 ? x + l*41 : x + c*17 - n*l*19, y:e.k === 3 ? y + 2 - l*5 : y + n*4 + c*l*7 + (e.k === 4 ? 0 : 7), t:0, tam:.24 }, SPOTS[t.spot][1] + 10)); }

  // ---- desenho ----
  const fim = (ctx, n, x, y) => { const c = ARCO_PECAS[n]; ctx.drawImage(PC[n], c[0] + (x || 0), c[1] + (y || 0)); };
  function tira(ctx, a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.drawImage(PC.corda, 0, -4.8, L, 9.6); ctx.restore(); }
  // o arco cede: a madeira acima do punho recua (de lado) ou encurta (de frente e de costas) mais perto da ponta; de costas ele também pende para o lado do alvo, junto com a flecha.
  // A curva é montada linha a linha, em pontos inteiros da arte, numa imagem à parte (contorno liso); as últimas 16 ficam guardadas e a mais velha é reaproveitada
  const CURVAS = new Map(), MARGEM = 72;
  function curvada(k, cede, pende) { const cq = Math.round(cede*2)/2, pq = Math.round(pende*200)/200; if (!cq && !pq) return null; const chave = k + '/' + cq + '/' + pq; let c = CURVAS.get(chave); if (c) { CURVAS.delete(chave); CURVAS.set(chave, c); return c; }
    if (CURVAS.size > 15) { const velha = CURVAS.keys().next().value; c = CURVAS.get(velha); CURVAS.delete(velha); } else c = document.createElement('canvas');
    const d = D[k], im = PC['maq' + k], w = im.width, h = im.height, alto = d.cede - ARCO_PECAS['maq' + k][1], vert = d.curta || d.depe, desce = vert ? cq*.8 : 0; c.width = w + 2*MARGEM; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, alto, w, h - alto, MARGEM, alto, w, h - alto);
    for (let i = Math.max(0, Math.floor(desce)); i < alto; i++) { const q = 1 - (i + .5)/alto, de = Math.max(0, Math.min(h - 1, desce ? (i - desce)*alto/(alto - desce) : i)); g.drawImage(im, 0, de, w, 1, MARGEM - (vert ? 0 : cq*q*q) + pq*(alto - i), i, w, 1); }
    CURVAS.set(chave, c); return c; }
  function maquina(ctx, k, cede, pende = 0) { const [x0, y0] = ARCO_PECAS['maq' + k], c = curvada(k, cede, pende); if (c) ctx.drawImage(c, x0 - MARGEM, y0); else ctx.drawImage(PC['maq' + k], x0, y0); }
  function flecha(ctx, x, y, a, comp, curta, esc, soPonta) { const s = comp/FLECHA.w; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s*curta, s*(esc || 1)); if (soPonta) { ctx.beginPath(); ctx.rect(FLECHA.w*.62, -80, FLECHA.w, 160); ctx.clip(); } ctx.drawImage(PC.flecha, -14, -(FLECHA.meio - ARCO_PECAS.flecha[1]) + 8); ctx.restore(); }
  // onde está a parte de trás da flecha: das costas dela para a mão, da mão para a corda, e com a corda até o fim da puxada
  function ondeFlecha(d, u, puxa, pega, chega) { const n = i => puxa > 0 ? mix(d.n1[i], d.n2[i], puxa) : mix(d.n0[i], d.n1[i], pega), pegou = suave(cl1((u - SOLTA)/.14));
    return [0, 1].map(i => u >= POE ? n(i) : mix([d.pes[0] - 8, d.pes[1] - 80][i], d.mao[i] + d.alc[i]*chega, pegou) + (n(i) - d.mao[i] - d.alc[i])*chega*chega); }
  function conjunto(ctx, t, e) { const parada = t.stun > 0 || t.obra > 0; if (parada) { e.mix = 1; e.ga[0] = e.ga[1] = e.giro = 0; }   // travada ou em obra o passo não roda: assenta, em vez de congelar no meio da volta
    const antiga = e.mix < VIRA && e.antes, [vk, vf] = antiga ? e.antes : [e.k, e.f], larg = e.mix >= 1 ? 1 : antiga ? .72 : .46 + .54*suave((e.mix - VIRA)/(1 - VIRA)), d = D[vk], u = e.u, F = cheio(t), [cx, cy] = centro(t), T = S.time + t.spot*1.7;
    const puxa = suave(cl1((u - PEGA)/(F - PEGA - .06))), pega = suave(cl1((u - POE)/(PEGA - POE))), poe = cl1((u - SOLTA)/(POE - SOLTA)), solto = u < SOLTA, vib = u < .75 ? Math.sin(u*62)*Math.exp(-u*6.5) : 0;
    const chega = suave(cl1((poe - .2)/.8)), corpo = suave(poe)*(1 - puxa), tranco = u < .5 ? (u < .05 ? u/.05 : Math.pow(1 - (u - .05)/.45, 2)) : 0, treme = puxa > .97 ? .8*Math.sin(e.cheio*47) + .5*Math.sin(e.cheio*71) : 0;
    const a0 = angFlecha(t, e, vk, vf), a = solto ? a0 : angFlecha(t, e, vk, vf, ondeFlecha(d, u, puxa, pega, chega)), cede = puxa*9 - vib*6, pende = d.depe ? Math.max(-.34, Math.min(.34, Math.tan((a + Math.PI/2)*.9))) : 0;
    // giro: enquanto roda, o desenho encolhe ou alarga um pouco para o próximo, e assenta no desenho limpo quando para
    const m = e.giro*(vk === 2 || vk === 4 ? 0 : 1), c = Math.abs(Math.cos(e.ang)), sx = larg*(1 + m*Math.max(-.14, Math.min(.1, c*1.1 - (vk ? .86 : 1.05))));
    const rx = -Math.cos(a)*tranco*15, ry = -Math.sin(a)*tranco*9*(d.coice || 1) - (tranco > .5 ? 1.5 : 0);
    const pose = (k, f, fn) => { const q = D[k]; ctx.save(); ctx.translate(cx, cy); ctx.scale(E*f*sx, E); ctx.translate(-q.eixo[0] + rx, -q.eixo[1] + ry); fn(q); ctx.restore(); };
    // sombras do carrinho e dos pés
    const ida = i => u < POE ? d.alc[i]*chega : mix(d.alc[i], d.passo[i], pega)*(1 - puxa), andou = [ida(0), ida(1)], ga = antiga ? [e.ga[0] + e.desl[0], e.ga[1] + e.desl[1]] : e.ga;
    const passoX = andou[0] - Math.cos(a)*tranco*5, passoY = andou[1], px = (d.pes[0] - d.eixo[0])*E*vf*larg, py = (d.pes[1] - d.eixo[1])*E, sg = [ga[0] + passoX*E*vf, ga[1] + passoY*E], anda = Math.min(1, Math.hypot(...ga)/9 + (poe > .2 && poe < 1 && !parada ? .35 : 0));
    ctx.save(); ctx.translate(cx + rx*E*vf, cy + 2); Sombra.chao(ctx, 25, 0, 1, .42); ctx.restore(); ctx.save(); ctx.translate(cx + px + sg[0], cy + py + sg[1] - 1); Sombra.chao(ctx, 9.5, 0, 1.15, .4); ctx.restore();
    const festa = t.festa && t.lvlT ? .9 - t.lvlT : -1, pula = festa > .14 && festa < .66 ? -Math.sin((festa - .14)/.52*Math.PI)*20/E : 0;
    const menina = () => { const p = u >= POE + .05 && !ga.some(v => Math.abs(v) > 6), n = (p && vk !== 2 ? 'p' : 's') + vk, resp = 1 + .012*Math.sin(T*3.2);
      ctx.save(); ctx.translate(sg[0]/E*vf + (treme*.5), sg[1]/E - Math.abs(Math.sin(T*17))*5*anda + pula); ctx.translate(d.pes[0], d.pes[1]); ctx.rotate(-.05*tranco*(vk === 0 || vk === 1 ? 1 : 0) + .07*Math.sin(poe*Math.PI)*(vk === 4 || vk === 2 ? 0 : 1)); ctx.scale(1, resp); ctx.translate(-d.pes[0], -d.pes[1]);
      fim(ctx, n, d.lado); if (p && d.braco) { const [bx, q] = d.braco, s = 1 + q*(1 - puxa); ctx.translate(bx, 0); ctx.scale(s, 1); ctx.translate(-bx, 0); fim(ctx, 'b' + vk); } ctx.restore(); };
    // encaixe da flecha: da corda solta, para a mão, até a pose puxada
    const N = [0, 1].map(i => puxa > 0 ? mix(d.n1[i], d.n2[i], puxa) : mix(d.n0[i], d.n1[i], pega) + (solto ? (i ? Math.sin(a) : Math.cos(a))*vib*13 : 0)); N[0] += treme; N[1] += treme*.4;
    const y0 = ARCO_PECAS['maq' + vk][1], topo = [d.topo[0] - (d.curta || d.depe ? 0 : cede*(1 - (d.topo[1] - y0)/(d.cede - y0))**2 - 1) + pende*(d.cede - d.topo[1]), d.topo[1] + (d.curta || d.depe ? cede*.7 : -3)], corda = () => { tira(ctx, topo, N); tira(ctx, N, d.baixo); };
    // a flecha sai das costas dela, vai para a mão e só anda com a mão: ela dá um passo, encaixa na corda e volta segurando
    const volta = 1 - suave(poe), pegou = suave(cl1((u - SOLTA)/.14)), giraPega = 1 - .92*alto(e, vk), reta = a + dif(Math.atan2(sx*Math.sin(a), Math.cos(a)), a)*alto(e, vk);   // reta: desconta o aperto do desenho no meio do giro
    const seta = soPonta => { if (solto) return; const [x, y] = u < POE ? ondeFlecha(d, u, puxa, pega, chega) : N; flecha(ctx, x, y, reta - volta*giraPega*(vk === 4 ? .35 : vk === 2 ? .7 : 1.05), FLECHA.comp*mix(.5, 1, pegou), d.curta || 1, d.curta ? 1.2 : 1, soPonta); };
    const poste = () => { if (d.poste) { const [x, y, w, h] = d.poste, [x0, y0] = ARCO_PECAS['maq' + vk]; ctx.drawImage(PC['maq' + vk], x - x0, y - y0, w, h, x, y, w, h); } };
    pose(vk, vf, () => { if (d.curta) { menina(); corda(); }
      maquina(ctx, vk, cede, pende);
      if (vk === 0 || vk === 1) { if (poe < .55) { seta(); poste(); corda(); menina(); poste(); } else { seta(); poste(); corda(); menina(); if (corpo > .3) poste(); } }
      else if (vk === 3) { corda(); seta(); poste(); menina(); } else if (vk === 4) { corda(); seta(); menina(); } else seta(); });
    return vk < 3 && !solto && poe > .6 ? () => pose(vk, vf, () => seta(true)) : null; }   // a ponta passa por cima do corrimão da frente
  function torre(ctx, t) { const [x] = SPOTS[t.spot], g = TorreArte.geo(t), nv = t.escudo > 0 ? 0 : Fogo.nivel(t.hp ?? TORRE_HP), e = est(t), tr = t.fogo > 0 || t.tranco > 0 ? 1.1*(t.fogo || 0)*Math.sin(S.time*47) + 3.2*Math.max(0, t.tranco || 0)/.3*Math.sin(S.time*62) : 0;
    ctx.save(); ctx.setTransform(WT); ctx.imageSmoothingQuality = 'high'; ctx.translate(tr, 0);
    const [cx, cy] = centro(t), folha = (fn, desce) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(E, E); ctx.translate(-PISO[0], -PISO[1] - (desce ? 0 : BAIXA)); fn(); ctx.restore(); };
    ctx.save(); ctx.translate(cx + 2, SPOTS[t.spot][1] + 11); Sombra.chao(ctx, 47, 0, .9, .38); ctx.restore();   // sombra curta em volta do pé
    if (nv) ctx.drawImage(torreEstrago(g, nv), g.ox - tr, g.oy, g.im.width*g.e, g.im.height*g.e); else { folha(() => fim(ctx, 'base')); folha(() => fim(ctx, 'piso'), true); }
    const ponta = conjunto(ctx, t, e); folha(() => fim(ctx, 'corrimao', RAIL), true); ponta?.(); ctx.restore(); }
  // só o carrinho com o arco parado, sem ela (obra e queda)
  function carrinho(ctx, t, dx, dy, giro) { const e = est(t), d = D[e.k], [cx, cy] = centro(t); ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(giro); ctx.scale(E*e.f, E); ctx.translate(-d.eixo[0], -d.eixo[1]); if (d.curta) { tira(ctx, d.topo, d.baixo); maquina(ctx, e.k, 0); } else { maquina(ctx, e.k, 0); tira(ctx, d.topo, d.baixo); } ctx.restore(); }
  // fim da obra: trilho, carrinho e corrimão chegam de cima, um por vez; s = segundos nesta etapa, dur = quanto ela dura. Devolve os instantes em que cada um pousa
  const CHEGA = [.3, .55, .78];
  function quase(ctx, t, s, dur) { const [cx, cy] = centro(t), cai = i => { const u = (s - CHEGA[i]*dur)/.2; return u <= 0 ? null : -(1 - Math.min(1, u)**2)*34; }, folha = (n, x, y) => { ctx.save(); ctx.translate(cx, cy + y); ctx.scale(E, E); ctx.translate(-PISO[0], -PISO[1]); fim(ctx, n, x); ctx.restore(); };
    ctx.save(); ctx.setTransform(WT); ctx.imageSmoothingQuality = 'high'; const [a, b, c] = [0, 1, 2].map(cai); if (a != null) folha('piso', 0, a); if (b != null) carrinho(ctx, t, 0, b, 0); if (c != null) folha('corrimao', RAIL, c); ctx.restore(); return CHEGA.map(q => s - q*dur - .2); }
  // queda: o carrinho treme e inclina com a torre; quando ela desmonta, tomba para dentro da poeira. c = segundos, corte = quando desmonta
  function tomba(ctx, t, c, corte) { const f = -est(t).f, q = (c - corte)/.4; if (q >= 1) return; ctx.save(); ctx.setTransform(WT); ctx.imageSmoothingQuality = 'high'; if (q < 0) carrinho(ctx, t, Math.sin(c*75)*2.4, 0, f*.16*Math.pow(c/corte, 2)); else carrinho(ctx, t, -f*30*q, 66*q*q, f*(.16 + .95*q*q)); ctx.restore(); }

  // flecha no ar: a mesma do arco, com o borrão e o rastro que o jogo já usa
  function voa(ctx, s) { const g = s.grande, [x, y, d] = onde2(s), k = cl1(d/110), w = FLECHA.comp*E*mix(1, 1.22, suave(k)), c = mix(g.curta, 1, cl1(d/55)); ctx.save(); ctx.setTransform(WT); ctx.imageSmoothingQuality = 'high'; ctx.translate(x, y); ctx.rotate(Math.atan2(g.vy, g.vx));
    const pinta = () => flecha(ctx, -w*.72*c, 0, 0, w, c, 1.1); if (d > 12) { ctx.save(); ctx.translate(-w*.6*c, 0); TorreFx.cauda(ctx, 'flecha', Math.min(105, d), 2.1); ctx.restore(); if (d > w*1.7) TorreFx.borrao(ctx, 0, w*.2, pinta); /* antes disso o borrão aparecia atrás da menina */ } pinta(); ctx.restore(); }
  // fim do voo: a ponta crava no chão, levanta poeira, a flecha treme e some
  const CRAVA = 1.1;
  function chao(ctx) { for (let i = VOO.length; i--;) { const s = VOO[i]; if (!s.done && S.shots.includes(s)) continue; VOO.splice(i, 1); if (!S.shots.length && S.time < .1) continue; const g = s.grande, p = onde2(s), a = Math.atan2(g.vy, g.vx), x = p[0] + g.vx*12, y = p[1] + g.vy*8 + 15;
      CRAVADAS.push({ x, y, a, t:S.time }); S.fx.push(noPe({ kind:'poeira', x, y, t:0, tam:.7 }, y), noPe({ kind:'lasca', x, y:y - 3, t:0, n:5 }, y)); S.shake = Math.max(S.shake || 0, .06); }
    for (let i = CRAVADAS.length; i--;) { const q = CRAVADAS[i], u = S.time - q.t; if (u > CRAVA || u < 0) { CRAVADAS.splice(i, 1); continue; }
      const w = FLECHA.comp*E*1.22, lado = Math.cos(q.a) >= 0 ? 1 : -1, ang = Math.PI/2 - lado*(.55 + .25*Math.abs(Math.cos(q.a))) + lado*.12*Math.sin(u*48)*Math.exp(-u*7), some = cl1((CRAVA - u)/.25), fundo = w*.8;
      ctx.save(); ctx.setTransform(WT); ctx.translate(q.x, q.y); Sombra.chao(ctx, 13*some, 0, 1, .4); ctx.beginPath(); ctx.rect(-90, -110, 180, 111); ctx.clip(); ctx.translate(0, (1 - some)*w*.7); ctx.rotate(ang); flecha(ctx, -fundo, 0, 0, w, 1, 1.1); ctx.restore(); } }

  // ---- ligação com o jogo ----
  function carrega(pasta) { return Promise.all(NOMES.map(n => new Promise((ok, ruim) => { const i = new Image(); i.onload = () => { PC[n] = i; ok(); }; i.onerror = () => ruim(new Error('peça ' + n)); i.src = n === 'obra0' ? 'assets/obra/armacao.png' : pasta + n + '.png';   /* a armação serve a todas as torres novas: desce com a partida */ }))); }
  // imagem única da torre, na medida das outras: serve às partes do jogo que pedem a torre inteira (rachaduras, queda, obra, botões)
  function inteira() { const k = E/TorreArte.ESC, c = document.createElement('canvas'), y0 = 280 + BAIXA; c.width = Math.ceil(345*k); c.height = Math.ceil((CHAO + 7 - y0)*k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(k, k); g.translate(-78, -y0);
    fim(g, 'base'); fim(g, 'piso', 0, BAIXA); fim(g, 'corrimao', RAIL, BAIXA); const px = (x, y) => [Math.round((x - 78)*k), Math.round((y - y0)*k)];
    return [c, { base:[px(PISO[0], 0)[0], 0], centro:px(PISO[0], PISO[1] + BAIXA), pes:[px(PISO[0], PISO[1] + BAIXA)], frente:[] }]; }
  async function liga(pasta) { await carrega(pasta); const [im, dados] = inteira(), n = 'flechag';
    dados.base[1] = (24 + 7*E - 6)/(.2*TorreArte.ESC);   // o pé da imagem cai no mesmo lugar do pé desenhado aqui
    TORRES_DADOS.torres[n] = dados; IM[TorreArte.chave(n)] = im; TorreArte.ARTE.lanca = ['torre0', n, n, n, n];
    TT.lanca.img = TorreArte.ARTE.lanca.slice(0, 3).map(TorreArte.chave); TT.lanca.topo = [n, n].map(TorreArte.chave);
    const gira0 = TorreArte.gira, corpo0 = drawTorreCorpo, pos0 = maquinaPos, tiro0 = drawShot, chao0 = TorreFx.chao;
    TorreArte.gira = (t, dt) => e2(t) ? passo(t, dt) : gira0(t, dt);
    maquinaPos = t => e2(t) ? conta(t) : pos0(t);
    drawShot = s => s.grande ? voa(ctx, s) : tiro0(s);
    TorreFx.chao = (...a) => { chao0(...a); chao(ctx); };
    drawTorreCorpo = t => { if (!e2(t) || t.ruina && !(t.obra > 0) || t.obra > 0 && !TorreObra.emPe(t)) return corpo0(t); torre(ctx, t); lvlFlash(t); if (t.obra > 0) drawObra(t); };
    pronta = true; }
  const usa = t => pronta && e2(t), extra = n => pronta ? PC[n] : null;
  // na cena do torres_obra.js (base = pé da imagem da torre, k = escala da cena): largura e quanto desce para o pé cair no pé desta torre
  const medida = (n, base, k, t) => ({ larg:PC[n].width*E/k, dy:(SPOTS[t.spot][1] + 24 + EXTRAS[n]*E - base)/k });
  return { liga, usa, origem, extra, medida, quase, tomba, est, D, E, PC, altura:Math.round((CHAO - 280 - BAIXA)*E) };
})();
