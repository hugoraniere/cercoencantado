// Obra, melhoria, conserto e queda das torres: uma imagem inteira por estágio (a torre nunca é recortada), ferramentas grandes,
// poeira, o defensor que cai e fica tonto nos escombros. Só desenho: tempos e preços continuam no index.html.
const TorreObra = (() => {
  const E = 1.08;   // as medidas vêm do protótipo, onde a torre era desenhada nesta escala; no jogo tudo é reduzido junto
  const OBRA = { mago:'magia', fogo:'fogo', gelo:'gelo', alqui:'alquimia', druida:'druida', mira:'arq', lanca:'arq', bando:'arq' };
  // ruína de cada torre, por [nível 1, 2, 3, caminho A, B]: [imagem, largura no mapa]. São os restos da própria torre; níveis parecidos dividem a mesma
  // (a 4B do druida usa a peça que já vem na folha dele, e a Flecha grande tem a sua no arco-torre.js)
  const RUINA = { mago:[['mago1', 104], ['mago2', 106], ['mago3', 112], ['mago3', 116], ['mago3', 110]], fogo:[['fogo1', 96], ['fogo3', 104], ['fogo3', 106], ['fogo3', 106], ['fogo5', 108]],
    gelo:[['gelo1', 96], ['gelo2', 102], ['gelo2', 102], ['gelo4', 104], ['gelo5', 108]], alqui:[['alqui1', 104], ['alqui2', 102], ['alqui2', 106], ['alqui4', 108], ['alqui5', 106]],
    druida:[['druida1', 92], ['druida2', 102], ['druida3', 104], ['druida4', 106], null], mira:[['flecha1', 98], ['flecha2', 94], ['flecha3', 108], ['flecha3', 110], ['flecha3', 110]],
    bando:[['flecha1', 98], ['bando3', 94], ['bando3', 112], ['bando4', 110], ['bando3', 114]], lanca:Array(5).fill(['flecha1', 98]) };
  const RUINAS = {};   // só baixa quando a torre se machuca (prepara) ou já caiu; um tipo que ninguém derruba não pesa
  function imagemRuina(n) { if (RUINAS[n] === undefined) { RUINAS[n] = null; Carga.insiste(() => new Promise((ok, ruim) => { const i = new Image(); i.onload = () => { RUINAS[n] = i; ok(); }; i.onerror = ruim; i.src = `assets/torres/ruinas/${n}.png?v=1`; })); } return RUINAS[n]; }
  let C = null;
  const rnd = k => { const s = Math.sin(k*91.7 + 3.1)*43758.5; return s - Math.floor(s); };
  const fora = k => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1)*Math.pow(k - 1, 3) + c*Math.pow(k - 1, 2); };
  const amassa = k => k > 0 && k < 1 ? Math.sin(k*3.14159)*.09 : 0;
  function solto(n, px, py, w, giro = 0, a = 1) { const i = TorreArte.peca(n); if (!i || a <= 0 || w <= 0) return; const h = w*i.height/i.width; C.save(); C.globalAlpha *= Math.min(1, a); C.translate(px, py); C.rotate(giro); C.drawImage(i, -w/2, -h/2, w, h); C.restore(); }
  function poeira(px, py, tam, k) { if (k <= 0 || k >= 1) return; solto('obra13', px, py - 34*k, tam*(.55 + .7*ease(k))*(k < .6 ? 1 : 1 - (k - .6)*1.6), 0, k < .7 ? 1 : (1 - k)/.3); }   /* opaca: transparente deixava a torre com cara de fantasma */
  function brilhos(px, py, k, r) { if (k <= 0 || k >= 1) return; for (let j = 0; j < 7; j++) { const a = j*.9 + rnd(j), d = r*(.45 + ease(k)*.8); solto('fogofx6', px + Math.cos(a)*d, py + Math.sin(a)*d*.75, (46 - j*3)*(1 - k*k), k*2 + j); } }
  // uma imagem inteira apoiada no chão (0, 0), com largura w
  function chao(i, w, o = {}) { if (!i) return 0; const h = w*i.height/i.width, b = o.bate || 0; C.save(); C.translate(o.dx || 0, o.dy || 0); C.scale(1 + b, 1 - b); C.drawImage(i, -w/2, -h, w, h); C.restore(); return h; }
  // abre o desenho no lugar da torre, nas medidas do protótipo
  function cena(ctx, t, fn) { const g = TorreArte.geo(t), [x] = SPOTS[t.spot], base = g.oy + g.im.height*g.e, k = g.e/E;
    ctx.save(); ctx.setTransform(WT); ctx.translate(x, base); ctx.scale(k, k); C = ctx; const r = fn(g.im.width*E, g.im.height*E, k); ctx.restore(); return r; }
  const nivelArte = t => Math.min(3, t.sobe && !t.runaNova && !t.n5Nova ? t.lvl + 1 : t.sobe ? 3 : TorreArte.vaga(t));
  const tipoObra = t => OBRA[t.sobe && t.tipoNovo ? t.tipoNovo : t.type];
  // níveis 4 e 5: a peça de obra que existe é uma torre de pedra antiga; mostra a própria torre que vai ficar pronta, ainda sem o defensor
  const ALVO = {};
  function quasePronta(t, o) { const c = TorreArte.geo(t); Object.assign(ALVO, t); if (t.sobe && t.tipoNovo) ALVO.type = t.tipoNovo; if (t.sobe && t.runaNova) ALVO.runa = t.runaNova;
    const g = TorreArte.geo(ALVO), k = c.e/E, w = g.im.width*g.e/k;
    return chao(g.im, w, { ...o, dx:(g.im.width/2 - g.d.base[0])*g.e/k, dy:(g.oy + g.im.height*g.e - c.oy - c.im.height*c.e)/k }); }
  // estágio 0 (fundação) ou 1 (quase pronta): devolve a altura desenhada
  // nunca maior que a torre pronta (as do nível 4 têm bandeira, que alarga a imagem)
  function estagio(t, qual, w, h, o) { h = Math.max(h, 240*E); /* torre baixinha: o andaime não encolhe junto */ const tp = tipoObra(t);
    if (tp === 'druida' && (t.sobe && t.runaNova || t.runa) === 'B' && !t.n5Nova) { const p = TorreArte.peca('druidaobra' + (8 + qual)); return p ? chao(p, p.width*E*TORRES_DADOS.torres.druidat5.k*TorreArte.ESC/TorreArte.geo(t).e, { dy:4, ...o }) : 0; }   // desenhada na medida exata da torre pronta
    if (nivelArte(t) === 3 || t.ruina) return quasePronta(t, o);   // reerguendo dos escombros: volta a própria torre
    const i = TorreArte.peca(tp + 'obra' + (nivelArte(t) + qual*4)); if (!i) return 0;
    return chao(i, i.width*(tp === 'arq' ? E : tp === 'magia' ? Math.min(E, h*1.04/i.height) : Math.min(Math.max(w, 250)*1.06/i.width, h*.97/i.height)), { dy:4, ...o }); }
  // a Flecha grande tem obra e ruína próprias (arco-torre.js); enquanto as imagens não chegam, segue a arte das outras
  const propria = (t, n) => (t.sobe && t.tipoNovo ? t.tipoNovo : t.type) === 'lanca' ? ArcoTorre.extra(n) : null;
  function chaoProprio(t, n, o) { const g = TorreArte.geo(t), m = ArcoTorre.medida(n, g.oy + g.im.height*g.e, g.e/E, t); return chao(ArcoTorre.extra(n), m.larg, { ...o, dy:m.dy + (o.cai || 0) }); }
  const etapa = (t, qual, w, h, o) => propria(t, 'obra' + qual) ? chaoProprio(t, 'obra' + qual, o) : estagio(t, qual, w, h, o.cai ? { dy:4 + o.cai } : o);
  function martelos(topo, u, meio) { serrar(u);
    for (const [lado, desce, f] of [[1, 0, 0], [-1, 46, .5]]) { const b = Math.abs(Math.sin(u*9 + f*3)), hx = lado*meio;
      C.save(); if (lado > 0) { C.translate(2*hx, 0); C.scale(-1, 1); } solto('obra8', hx, topo + desce - b*30, 112, 1.15 - b*1.05); C.restore();
      if (b < .3) brilhos(lado*(meio - 40), topo + desce + 24, b*3, 22); }
    for (let j = 0; j < 5; j++) { const k = (u*1.3 + j*.2) % 1; solto(j % 2 ? 'obra5' : 'obra7', (rnd(j) - .5)*meio*2.2, topo + k*k*(-topo - 20), 30, k*6 + j, 1 - k*k); } }
  function serrar(u) { const viga = TorreArte.peca('obra4'), serra = TorreArte.peca('obra9'); if (!viga || !serra) return; const vw = 132, vh = vw*viga.height/viga.width, sw = 104, sh = sw*serra.height/serra.width, vai = Math.sin(u*13)*19;
    C.drawImage(viga, -vw/2, 34 - vh, vw, vh); C.save(); C.translate(vai, 34 - vh*.86 + vai*.2); C.rotate(.87); C.drawImage(serra, -sw/2, -sh/2, sw, sh); C.restore(); }
  function material(w, k, a) { if (a <= 0 || k <= 0) return; const s = fora(cl(k)); C.save(); C.globalAlpha *= a;
    for (const [n, px, lw, dy] of [['obra2', -w*.5 - 6, 128, 22], ['obra3', w*.5 + 4, 96, 26]]) { const i = TorreArte.peca(n); if (i) { C.save(); C.translate(px, dy); chao(i, lw*s); C.restore(); } } C.restore(); }
  const nuvens = (w, h, s) => { poeira(-w*.28, -50, 220, cl(s/.7)); poeira(w*.28, -60, 220, cl((s - .03)/.7)); poeira(0, -h*.45, 280, cl(s/.6)); };
  // em que ponto a obra troca de estágio
  const meio = t => !t.sobe && !t.conserto ? .5 : .45;
  // a torre em pé continua aparecendo? (começo da melhoria e conserto de torre em pé)
  const emPe = t => !t.ruina && (t.sobe ? obraK(t) < meio(t) : t.conserto);
  const COM_ARCO = 150;   // na Flecha grande, a barra fica acima da ponta do arco
  // a obra em si; k = 0 a 1, devolve a altura (no mundo) para a barra ficar acima
  function obra(ctx, t) { const k = obraK(t), T = t.obraMax, u = S.time, nova = !t.sobe && !t.conserto, m = meio(t);
    return cena(ctx, t, (w, h, esc) => { let alto = h;
      const larg = Math.max(w, 250);
      if (nova && k*T < .35) { const q = k*T/.35; alto = etapa(t, 0, w, h, { cai:-(1 - q*q)*240 }); }
      else if (emPe(t)) { martelos(-h*.62, u, larg*.5); material(larg, (k*T - .2)/.35, 1); }
      else if (t.ruina && k < m) { alto = h*.62; martelos(-h*.35, u, larg*.45); material(larg, (k*T - .2)/.35, 1); }
      else if (k < m) { alto = etapa(t, 0, w, h, { bate:amassa(((u*1.6) % 1)/.25)*.35 }); poeira(0, -20, 330, cl((k*T - .35)/.6)); material(larg, (k*T - .6)/.35, 1); martelos(-alto - 30, u, larg*.42); }
      else { alto = etapa(t, 1, w, h, { bate:amassa((k - m)*T/.3) }); if (propria(t, 'obra1')) for (const s of ArcoTorre.quase(ctx, t, (k - m)*T, (1 - m)*T)) for (const l of [-1, 1]) poeira(l*70, -h*.72, 130, cl(s/.5)); material(larg, 1, 1); martelos(-alto + 30, u, larg*.55); nuvens(larg, alto, (k - m)*T); }
      return Math.max(alto*esc, propria(t, 'obra1') && (emPe(t) ? ArcoTorre.usa(t) : k >= m) ? COM_ARCO : 0); }); }
  // ---------- queda ----------
  // torre pronta: brilhos em volta do defensor enquanto ele pula (d = segundos desde o fim da obra)
  function festa(ctx, t, d) { const k = (d - .14)/.6; if (k <= 0 || k >= 1) return; const [px, py] = TorreArte.lugares(t)[0];
    ctx.save(); ctx.setTransform(WT); ctx.translate(px, py - 24); ctx.scale(TorreArte.ESC/E, TorreArte.ESC/E); C = ctx; brilhos(0, 0, k, 90); ctx.restore(); }
  const propriaR = t => t.type === 'lanca' && t.lvl > 0 ? ArcoTorre.extra('ruina') : null;
  const dadosR = t => propriaR(t) ? null : RUINA[t.type][TorreArte.vaga(t)], prepara = t => { const d = dadosR(t); if (d) imagemRuina(d[0]); };
  const largR = t => { const d = dadosR(t), i = TorreArte.peca('druidadr9'); return d ? d[1]*E/TorreArte.geo(t).e : i && !propriaR(t) ? i.width*E : 0; };   // largura dos escombros, nas medidas da cena
  // desenha os escombros no pé da torre; enquanto a imagem não chega, fica o monte de tábuas da obra. Devolve a altura
  function poeRuina(t, o = {}) { if (propriaR(t)) return chaoProprio(t, 'ruina', o); const d = dadosR(t), i = d ? imagemRuina(d[0]) : TorreArte.peca('druidadr9');
    return i ? chao(i, largR(t), { dy:4, ...o }) : chao(TorreArte.peca('obra2'), 200, { dy:4, ...o }); }
  // fio de fumaça dos escombros até o conserto: a mesma nuvem desenhada da poeira, subindo e sumindo
  function fumaca(t, alto) { const [x, y] = SPOTS[t.spot], nuvem = TorreArte.peca('obra13'); if (t.conserto || !nuvem) return;
    C.save(); C.setTransform(WT); for (let i = 0; i < 4; i++) { const q = (S.time*.22 + i/4 + t.spot*.17) % 1, w = 12 + q*26, h = w*nuvem.height/nuvem.width;
      C.globalAlpha = .75*(1 - q)*Math.min(1, q*6); C.drawImage(nuvem, x - 6 + Math.sin(q*5 + i*1.3)*8*q + q*18 - w/2, y + 24 - alto - q*70 - h/2, w, h); } C.restore(); }
  const lado = t => t.spot % 2 ? 1 : -1;
  // onde o defensor cai: no chão, ao lado da torre
  const caido = t => { const [x, y] = SPOTS[t.spot]; return [x + lado(t)*46, y + 24]; };
  // arqueiro e mago não têm desenho próprio de queda: usam a pose parada, deitada
  const menor = t => ArcoTorre.usa(t) ? .77 : 1;   // na Flecha grande a menina é menor: cai do mesmo tamanho em que estava
  function figuraCaida(ctx, t, px, py, x, r, esp) { const g = TorreArte.ELEM[t.type], k = menor(t); ctx.save(); ctx.translate(px, py); ctx.scale(k, k); if (ArqueiraNova.usa(t)) ArqueiraNova.figura(ctx, t, 0, 0, r, esp); else TorreArte.figura(ctx, t, 0, 0, g ? g + 'x' + x : TorreArte.bon(t) + 0, { r, esp }); ctx.restore(); }
  function tonto(ctx, t, deitado) { const [ax, ay] = caido(t), g = TorreArte.ELEM[t.type], im = TorreArte.peca(g ? g + 'x6' : TorreArte.bon(t) + 0), alt = menor(t)*(ArqueiraNova.usa(t) ? ArqueiraNova.altura(t) : ((g ? im?.width : im?.height) || 200)*TorreArte.tamanho(t)), e = TorreArte.peca('gelofx7');
    ctx.save(); ctx.setTransform(WT); ctx.fillStyle = 'rgba(20,14,30,.3)'; ctx.beginPath(); ctx.ellipse(ax, ay - alt*(deitado ? .19 : .07), alt*.5, alt*.14, 0, 0, 7); ctx.fill();
    if (g) figuraCaida(ctx, t, ax, ay, deitado ? 6 : 7, 0, lado(t)); else figuraCaida(ctx, t, ax - lado(t)*alt*.45, ay - alt*.22, 0, lado(t)*1.5, lado(t));
    if (e) { const lw = alt*.7; ctx.translate(ax - (deitado ? lado(t)*alt*.2 : 0), ay - alt*(deitado ? .8 : 1.15) + Math.sin(S.time*5)*1.5); ctx.scale(Math.cos(S.time*4) > 0 ? 1 : -1, 1); ctx.drawImage(e, -lw/2, -lw*e.height/e.width/2, lw, lw*e.height/e.width); }
    ctx.restore(); }
  function ruina(ctx, t) { cena(ctx, t, (w, h, k) => { const alto = poeRuina(t)*k; fumaca(t, alto*.8); }); if (!(t.obra > 0)) tonto(ctx, t, (S.time + t.spot) % 6 < 3); }
  // desabando: c = segundos desde a queda, dur = duração total. A própria torre, chamuscada, treme, tomba um pouco e afunda na poeira; os escombros aparecem lá dentro, no mesmo pé
  const TREME = .3, SOME = .62, MONTE = .61, PEDRA = new Set(['mago', 'gelo']);   // só estas têm barro ou pedra: das outras voam tábuas
  // o que está em cima da torre afunda com ela: os outros defensores (só o primeiro é jogado), o canhão e a borda da frente
  const VIRA = [[2, 1], [1, 1], [0, 1], [1, -1], [2, -1], [3, -1], [4, 1], [3, 1]];   // desenho do canhão e espelho por oitavo de volta, como em torres.js
  function junto(t, g, im, b, k) { const outros = propriaR(t) ? [] : TorreArte.lugares(t).slice(1), arma = g.d.canhao; if (!outros.length && !arma) return; const [x] = SPOTS[t.spot];
    C.save(); C.scale((1 + b)/k, (1 - b)/k); C.translate(-x, -(g.oy + g.im.height*g.e)); for (const [px, py] of outros) figuraCaida(C, t, px, py, 5, 0);
    if (arma) { const [n, f] = VIRA[((Math.round((t.cang ?? .7)/Math.PI*4) % 8) + 8) % 8], i = TorreArte.peca('canhao' + n), [px, py] = g.p(arma), [ax, ay] = TORRES_DADOS.bonecos['canhao' + n], s = .74*g.e; if (i) { C.save(); C.translate(px, py); C.scale(f*s, s); C.drawImage(i, -ax, -ay); C.restore(); } }
    TorreArte.frente(C, t, im); C.restore(); }
  function desaba(ctx, t, c, dur) { const u = c/dur;
    cena(ctx, t, (w, h, k) => { if (u >= MONTE) poeRuina(t, { bate:amassa((u - MONTE)*dur/.35) });
      if (u < SOME) { const g = TorreArte.geo(t), q = cl((u - TREME)/(SOME - TREME)), base = (g.im.width/2 - g.d.base[0])*E, im = torreEstrago(g, 2), bate = amassa(u/.15); C.save();
        if (q > 0) { C.beginPath(); C.rect(-w*2, -h*3, w*4, h*3 + 4); C.clip(); }
        C.translate(Math.sin(c*75)*6*(1 - q), h*q*q); C.rotate(lado(t)*.13*q); chao(im, w, { dx:base, bate }); junto(t, g, im, bate, k); C.restore(); }
      if (propriaR(t)) ArcoTorre.tomba(ctx, t, c, TREME*dur);
      for (const q of [0, TREME]) { const k = (u - q)*dur/.8; if (k <= 0 || k >= 1) continue; for (let j = 0; j < 9; j++) { const vx = (rnd(j + q*9) - .5)*w*1.7, y0 = -h*(.25 + .65*rnd(j*3 + q*7)); solto(j % 3 && PEDRA.has(t.type) ? 'obra7' : 'obra5', vx*k, y0 - Math.sin(k*3.14159)*60 - k*k*y0, 26 + 22*rnd(j), k*8 + j, 1 - k*k*k); } }
      const d = (u - TREME)*dur, z = Math.max(1, largR(t)/265); C.scale(z, z);   // a nuvem cresce com os escombros: tem de esconder a troca
      poeira(0, -96, 330, cl((d - .05)/.95)); poeira(0, -6, 210, cl((d - .02)/.95));  for (let j = 0; j < 6; j++) poeira((j - 2.5)*48, -24 - 34*(2.5 - Math.abs(j - 2.5)), 230, cl((d - (2.5 - Math.abs(j - 2.5))*.03)/.95)); });
    jogado(ctx, t, c, u); }
  // o defensor é jogado para o lado
  function jogado(ctx, t, c, u) { const g = TorreArte.ELEM[t.type];
    const [ax, ay] = caido(t), [px, py] = TorreArte.lugares(t)[0], q = cl((u - .25)/.55);
    if (u < .25) { ctx.save(); ctx.setTransform(WT); figuraCaida(ctx, t, px + Math.sin(c*75)*2, py, 5, Math.sin(c*22)*.1); ctx.restore(); }
    else if (q < 1) { ctx.save(); ctx.setTransform(WT); figuraCaida(ctx, t, lerp(px, ax, q), lerp(py, ay, q*q) - Math.sin(q*3.14159)*45, 5, lado(t)*q*(g ? 3.2 : 7.8), lado(t)); ctx.restore(); }
    else tonto(ctx, t, true); }
  return { meio, obra, festa, emPe, prepara, ruina, desaba, jogado, tonto };
})();
