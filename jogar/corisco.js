/* Corisco: o poder do raio (id 'raio'). Carregado depois do index.html: troca o lançamento e o desenho do raio antigo e a tabela HAB.raio.
   Sequência: nuvenzinhas se juntam -> a nuvem chove na região -> carrega e muda de cor -> pausa curta -> o raio desce
   -> impacto, tranco e respingos -> (N3) o raio corre de um monstro para outro -> tudo se dissipa.
   Toda a arte vem de assets/fx/corisco/; aqui só se move, escala, gira, troca e muda a transparência.
   Equilíbrio medido contra o raio antigo: frentes/poderes-brasil/equilibrio.mjs e LEIA-ME.md. */
(() => {
  const PASTA = 'assets/fx/corisco/';
  // a área é a mesma na mira, na tela e no dano: elipse de raio `area` no x e area/1.15 no y, como nos outros poderes
  const NIVEIS = [
    { area:70,  dano:1.6, emVolta:.68, fortes:1, resto:.02, trava:.4, raios:1 },
    { area:108, dano:1.4, emVolta:1,   fortes:4, resto:.03, trava:.4, raios:2, eletro:2.5 },
    { area:140, dano:3.6, emVolta:1,   fortes:6, resto:.08, trava:.4, raios:3, eletro:2.5, pulos:5, puloR:170, puloDano:.55 }];
  // em vidas do troll da onda. dano: quem está bem embaixo do raio; emVolta: os `fortes` mais perto dele; resto: choque no resto do anel; puloDano: cada elo da corrente
  const VIS = [   // tamanho na tela, em unidades do mundo
    { flocos:2, gota:44, nuvem:165, alto:222, raio:118, impacto:128, chuva:7,  tranco:.22, clarao:.26, escuro:.12 },
    { flocos:3, gota:56, nuvem:235, alto:248, raio:172, impacto:185, chuva:12, tranco:.34, clarao:.34, escuro:.17 },
    { flocos:4, gota:66, nuvem:315, alto:272, raio:225, impacto:240, chuva:18, tranco:.46, clarao:.42, escuro:.22 }];
  // tempos (s): carrega, fica tensa, cai, começa a corrente, intervalo entre elos
  const T = { junta:.2, chove:.27, carrega:.46, tensa:.8, cai:.94, lado:.08, elo0:.42, elo:.16, eloVive:.5, some:.36, fim:.4 };
  const SUPERFICIE = 1.15;

  const PECAS = ['nuvem', 'nuvem_carregada', 'raio_grosso', 'raio_ramos', 'impacto', 'elo', 'chuva', 'respingo'];
  for (const n of PECAS) ASSETS['cor_' + n] = PASTA + n + '.png';   // entram na carga da partida (index.html), que só começa depois deste arquivo
  // a faísca da corrente com a própria silhueta, escura, por trás: o contorno lê sobre a estrada clara
  let eloF = null; function eloForte() { const im = IM.cor_elo; if (eloF || !im) return eloF; const G = 7, c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = t.width = im.width + 2*G; c.height = t.height = im.height + 2*G;
    const h = t.getContext('2d'); h.drawImage(im, G, G); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#4a2408'; h.fillRect(0, 0, t.width, t.height);
    const g = c.getContext('2d'); for (let i = 0; i < 16; i++) g.drawImage(t, Math.cos(i*.3927)*(G - 2), Math.sin(i*.3927)*(G - 2)); g.drawImage(im, G, G); return eloF = c; }
  // ponto de cima e ponta de baixo de cada raio, na imagem
  const FLOCOS = [[-.5, .06, .46], [.5, .02, .42], [.06, -.24, .44], [-.14, .2, .38]];   // nuvenzinhas: de onde brotam e o tamanho, em larguras da nuvem
  const EIXO = { raio_grosso:[187, 122], raio_ramos:[175, 120] };

  const nv = () => habNivel('raio') - 1, sorte = (s, i) => { const v = Math.sin(s*12.9898 + i*78.233)*43758.5453; return v - Math.floor(v); };
  for (const k of ['pulo', 'pulos', 'puloR', 'puloDano', 'dano']) delete HAB.raio[k];   // regra antiga (sorteio de pulos): o nível herdaria
  Object.assign(HAB.raio, { niv:NIVEIS });
  Object.defineProperty(HAB.raio, 'mira', { get:() => NIVEIS[nv()].area, enumerable:true, configurable:true });   // o anel da mira é a área de verdade
  HAB_DICA.raio = 'Toque onde o raio vai cair';
  const vivos = () => S.trolls.filter(alive), dentro = (o, x, y, r) => { const [ox, oy] = onde(o); return Math.hypot(ox - x, (oy - y)*SUPERFICIE) <= r; };
  const soterrado = o => o.state === 'terra' && !!o.ras, alvos = () => S.trolls.filter(o => alive(o) || soterrado(o));   // o Capelobo debaixo da terra também é alvo: o raio o arranca do monte
  const depois = o => soterrado(o) ? at(S.parado > 0 ? o.d : Math.min(o.ras.ate, o.d + o.ras.v*T.cai)) : o.fora || KIND[o.kind].voa ? onde(o) : at(o.d + o.speed*velK(o)*T.cai);   // onde ele vai estar quando o raio cair
  // tocou no corpo de um monstro: o centro é o chão onde ele vai pisar na hora do raio; senão, o ponto tocado
  function centro(x, y) { let m = null, bd = 1e9;
    for (const o of alvos()) { const [ox, oy] = onde(o), h = soterrado(o) ? 24 : hgt(o), d = Math.hypot(ox - x, oy - h*.45 - y); if (Math.abs(ox - x) < Math.max(26, wid(o)*.6) && y > oy - h - 14 && y < oy + 12 && d < bd) { bd = d; m = o; } }
    return m ? depois(m) : [x, y]; }

  const lancar0 = lancar;
  lancar = (k, x, y) => { if (k !== 'raio') return lancar0(k, x, y); if (!habPronta(k)) return false;
    const H = habL(k), n = nv(), [cx, cy] = centro(x, y);
    if (!alvos().some(o => dentro(o, cx, cy, H.area) || Math.hypot(depois(o)[0] - cx, (depois(o)[1] - cy)*SUPERFICIE) <= H.area)) return false;
    bestVer('h_raio');
    S.fx.push({ kind:'corisco', x:cx, y:cy, r:H.area, n, H, t:0, seed:Math.random()*99, elos:[], feitos:new Set(), prox:0, ouro:0, numeros:[] });
    S.gold -= habOuro(k); S.coinBump = .3; S.hab[k].cd = H.cd*(PROG.regra('magia') ? .5 : 1); S.magias++; PROG.ev('magias'); S.usouMagia = true; S.mira = null; S.miraPos = null; return true; };

  FXT.corisco = 9;   // quem encerra é o próprio efeito (f.morre)
  // números e moedas não tapam o raio: o dano aparece depois do clarão, um número só por lugar (somado), e o ouro numa moeda só, no fim
  function semEnfeite(f, faz) { const guarda = S.fx.filter(e => e.kind === 'dano'); S.fx = S.fx.filter(e => e.kind !== 'dano'); const antes = new Set(S.fx); faz();
    const novos = S.fx.filter(e => !antes.has(e) && (e.kind === 'dano' || e.kind === 'gold' && e.t >= 0)), tira = new Set(novos); S.fx = S.fx.filter(e => !tira.has(e)).concat(guarda);
    for (const e of novos) if (e.kind === 'gold') f.ouro += e.v; else { e.tr = null; f.numeros.push(e); } }
  function soltaNumeros(f) { for (const e of f.numeros) { const p = S.fx.find(o => o.kind === 'dano' && o.corisco && Math.abs(o.x - e.x) < 92*HUD.s && Math.abs(o.y - e.y) < 62*HUD.s); if (p) { p.v += e.v; p.k = Math.max(p.k, e.k); p.t = Math.min(p.t, .3); } else { e.corisco = true; S.fx.push(e); } } f.numeros = []; }
  function acerta(o, dano, H, area) { const [x, y] = onde(o); o.choque = .5; o.treme = S.time + .42; if (H.eletro) o.eletro = Math.max(o.eletro || 0, H.eletro);
    if (!KIND[o.kind].voa && !KIND[o.kind].chefe) o.preso = Math.max(o.preso || 0, H.trava);
    S.area = area; hurt(o, dano, x, y - hgt(o)*.45); S.area = false; }
  function cai(f) { const V = VIS[f.n]; f.caiu = true; arranca(f.x, f.y, f.r);
    const L = vivos().filter(o => dentro(o, f.x, f.y, f.r)).sort((a, b) => dist(a, f) - dist(b, f));
    f.lados = []; const longe = [...L].reverse(); for (let i = 1; i < f.H.raios; i++) { const o = longe.find(o => dist(o, f) > f.r*.4 && f.lados.every(([a, b]) => dist(o, { x:a, y:b }) > f.r*.5)), a = 2.6*i + f.seed, p = o ? onde(o) : [f.x + Math.cos(a)*f.r*.6, f.y + Math.sin(a)*f.r*.5]; f.lados.push([p[0], p[1]]); }
    f.de = L[0] || null; f.ult = f.de ? onde(f.de) : [f.x, f.y];
    // perto do raio a força é cheia (L vem do mais perto para o mais longe); o resto do anel leva só um choque
    L.forEach((o, i) => { f.feitos.add(o); semEnfeite(f, () => acerta(o, habDano(i ? i <= f.H.fortes ? f.H.emVolta : f.H.resto : f.H.dano), f.H, true)); });
    f.corrente = new Set(f.de ? [f.de] : []);
    S.fx.push({ kind:'queimado', x:f.x, y:f.y, t:0 }); S.shake = Math.max(S.shake, V.tranco); SFX.play('trovao'); SFX.play('zap', { delay:.02, rate:.7, gap:0 }); }
  const dist = (o, f) => { const [ox, oy] = onde(o); return Math.hypot(ox - f.x, oy - f.y); };
  function pula(f) { const [dx, dy] = f.de && alive(f.de) ? onde(f.de) : f.ult; let m = null, bd = 1e9;   // primeiro quem o raio grande não pegou (a corrente sai da área); sem ninguém novo por perto, volta em quem já levou
    for (const o of vivos()) { if (f.corrente.has(o)) continue; const [ox, oy] = onde(o), d = Math.hypot(ox - dx, oy - dy); if (d > f.H.puloR) continue; const v = d + (f.feitos.has(o) ? 1e3 : 0); if (v < bd) { bd = v; m = o; } }
    if (!m) { f.prox = 99; return; }
    const alt = o => hgt(o)*.45, [x, y] = onde(m); f.elos.push({ a:f.de, x0:dx, y0:dy - (f.de ? alt(f.de) : 0), b:m, x1:x, y1:y - alt(m), t:0 });
    f.corrente.add(m); f.feitos.add(m); f.de = m; f.ult = [x, y]; f.prox++; semEnfeite(f, () => acerta(m, habDano(f.H.puloDano), f.H, false)); S.shake = Math.max(S.shake, .1); SFX.play('zap', { gap:.05, rate:1 + .08*f.prox }); }
  const update0 = update;
  update = dt => { update0(dt); for (const f of [...S.fx]) { if (f.kind !== 'corisco') continue;
      if (!f.caiu && f.t >= T.cai) cai(f);
      for (const e of f.elos) { e.t += dt; for (const [o, x, y] of [[e.a, 'x0', 'y0'], [e.b, 'x1', 'y1']]) if (o && alive(o)) { const [ox, oy] = onde(o); e[x] = ox; e[y] = oy - hgt(o)*.45; } }
      if (f.caiu && f.H.pulos) while (f.prox < f.H.pulos && f.t >= T.cai + T.elo0 + f.prox*T.elo) pula(f);
      const fimElos = f.H.pulos && f.prox < 99 ? T.cai + T.elo0 + f.H.pulos*T.elo : T.cai;
      if (f.numeros.length && f.t >= T.cai + .3) soltaNumeros(f);
      if (f.caiu && !f.festa && f.t >= Math.max(fimElos + .1, T.cai + .55)) { f.festa = true; if (f.ouro) S.fx.push({ kind:'gold', x:f.x + 38, y:f.y - 30, t:0, v:f.ouro }); if (f.feitos.size >= 3) { PROG.ev('raio3'); jogada('magia', f.x, Math.max(VR[1] + 80, Math.min(f.y - 222, ...S.fx.filter(e => e.corisco && Math.abs(e.x - f.x) < 110*HUD.s).map(e => e.y - 26 - 66*HUD.s))))   /* acima do número mais alto */; } }
      if (f.festa && f.t > T.cai + T.some + T.fim && !f.elos.some(e => e.t < T.eloVive)) f.t = 99; } };

  // ---- desenho ----
  const spr = (n, x, y, w, ax = .5, ay = .5, h) => { const im = n.width ? n : IM['cor_' + n]; if (!im) return; h = h ?? w*im.height/im.width; ctx.drawImage(im, x - w*ax, y - h*ay, w, h); };
  // raio de (x0,y0) até a ponta exata em (x1,y1); q = quanto já desceu: o desenho inteiro estica até a altura do momento, com a ponta sempre inteira
  function raio(n, x0, y0, x1, y1, w, q, vira) { const im = IM['cor_' + n]; if (!im || q <= 0) return; q = Math.min(1, q); x1 = x0 + (x1 - x0)*q; y1 = y0 + (y1 - y0)*q; const [tx, px] = EIXO[n], h = im.height - 2, a = w/im.width*(vira ? -1 : 1), d = (y1 - y0)/h, c = (x1 + a*(tx - px) - x0)/h;
    ctx.save(); ctx.transform(a, 0, c, d, x1 - a*px - c*h, y1 - d*h); ctx.drawImage(im, 0, 0); ctx.restore(); }
  // lugar e largura da nuvem. Alvo no alto do mapa: ela desce até ficar abaixo dos botões; se nem assim couber, encolhe, sobe para a faixa
  // dos botões e nasce no vão mais perto entre eles, com o raio inclinado até o alvo. Fica guardado: mexer na câmera não muda a cena
  const RAIO_MIN = 98, NUVEM_MIN = .4, DESVIO = .8;   // DESVIO: quanto a nuvem pode andar de lado, em alturas do raio (mais que isso o raio deita)
  let telaWT = null;   // telaWT: a medida dos botões, fora da câmera (anotada no drawHUD)
  function botoesNoMundo() { if (!telaWT) return []; const m = WT.inverse().multiply(telaWT); return [...habBtns().filter(b => !b.fora).map(b => [b.x, b.y, b.r]), ...[BTN.sound, BTN.speed, BTN.pause].map(b => [b.x, b.y, b.r])]
    .map(([x, y, r]) => { const a = m.transformPoint(new DOMPoint(x - r - 4, y - r)), b = m.transformPoint(new DOMPoint(x + r + 4, y + r*1.5)); return [a.x, a.y, b.x, b.y]; }); }
  function lugarNuvem(f) { if (f.nuvem) return f.nuvem; const V = VIS[f.n], tela = -WT.f/WT.a + 8, botoes = tela + 70*HUD.s/Cam.z, cabe = topo => (f.y - topo - RAIO_MIN)/(.94*.636);
    let w = Math.min(V.nuvem, cabe(botoes)), topo = botoes, x = f.x;
    if (w < V.nuvem*.6) { topo = tela; w = Math.max(V.nuvem*NUVEM_MIN, Math.min(V.nuvem*.6, cabe(tela))); const B = botoesNoMundo().filter(b => b[1] < tela + w*.6); let melhor = 1e9; const longe = DESVIO*(f.y - topo - w*.33);
      for (let d = 0; d <= longe; d += 12) for (const lado of [1, -1]) { const cx = f.x + d*lado; if (cx - w/2 < VR[0] || cx + w/2 > VR[2]) continue;
        const tapa = B.reduce((a, b) => a + Math.max(0, Math.min(b[2], cx + w/2) - Math.max(b[0], cx - w/2)), 0)/w, custo = tapa + d/500; if (custo < melhor - .001) { melhor = custo; x = cx; } } }
    const y = Math.max(f.y - V.alto, topo + w*.33); return f.nuvem = { x, y, w, raio:Math.max(.55, Math.min(1, Math.hypot(f.y - y, f.x - x)/V.alto)) }; }

  function chao(f) { const V = VIS[f.n], t = f.t, entra = ease(cl(t/.3)), sai = 1 - ease(cl((t - T.cai - .25)/.45));
    // marca da área (sinal de interface, como o anel da mira e o do Foguetório): exatamente o tamanho do dano
    ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r/SUPERFICIE, 0, 0, 7); ctx.fillStyle = '#1b1030'; ctx.globalAlpha = .24*entra*sai; ctx.fill();
    ctx.globalAlpha = .5*entra*sai; ctx.strokeStyle = '#1b1030'; ctx.lineWidth = 6; ctx.stroke();
    ctx.globalAlpha = entra*sai; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t*26; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    // respingos da chuva na região
    const N = V.chuva; for (let i = 0; i < N; i++) { const [lx, ly, ph, c] = gota(f, i), k = (ph - .8)/.55 + (ph < .3 ? 1/.55 : 0); if (c < 0 || k < 0 || k > 1) continue;
      ctx.globalAlpha = 1 - k*k; spr('respingo', lx, ly, 15 + 17*Math.sin(Math.PI*Math.min(1, .25 + k*.6)), .5, .8); }
    if (!f.caiu) return;
    const batida = (x, y, w, tt) => { if (tt < 0 || tt > .85) return; const e = tt < .1 ? easeBack(.35 + tt/.1*.65) : 1 + .05*(tt - .1), a = 1 - ease(cl((tt - .22)/.32)); ctx.globalAlpha = a; spr('impacto', x, y, w*e, .5, .8); };
    f.lados.forEach(([x, y], i) => batida(x, y, V.impacto*.42, t - T.cai - T.lado*(i + 1)));
    batida(f.x, f.y, V.impacto, t - T.cai);
    // água da região salta com a pancada
    const ka = (t - T.cai)/.5; if (ka < 1) for (let i = 0; i < 4 + 2*f.n; i++) { const a = i*6.283/(4 + 2*f.n) + f.seed, r = f.r*(.55 + .33*ease(ka)); ctx.globalAlpha = 1 - ka*ka; spr('respingo', f.x + Math.cos(a)*r, f.y + Math.sin(a)*r/SUPERFICIE, (26 + 6*f.n)*(.6 + .8*Math.sin(Math.PI*Math.min(1, .2 + ka*.7))), .5, .8); } }
  // cada pancada de chuva: onde bate, em que ponto da queda está e a volta (a chuva começa e termina em gotas inteiras)
  function gota(f, i) { const ciclo = .4, v = f.t - T.chove - i*ciclo/VIS[f.n].chuva*1.618 % ciclo, c = Math.floor(v/ciclo), ph = v/ciclo - c, fim = T.cai - .2;
    if (v < 0 || T.chove + c*ciclo > fim + .01) return [0, 0, 0, -1]; const n = VIS[f.n].chuva, a = i*2.4 + c*1.1 + sorte(f.seed, c), r = Math.sqrt((((i*5 + c*3) % n) + .5)/n)*(f.r - VIS[f.n].gota*.5);   /* espalhada por igual na região */ return [f.x + Math.cos(a)*r, f.y + Math.sin(a)*r/SUPERFICIE, ph, c]; }

  function cima(f) { const V = VIS[f.n], t = f.t, tt = t - T.cai, { x:nx, y:ny, w:nw, raio:kr } = lugarNuvem(f), hn = nw*.636;
    const M = 60, tela = (cor, a) => { ctx.globalAlpha = a; ctx.fillStyle = cor; ctx.fillRect(VR[0] - M, VR[1] - M, VR[2] - VR[0] + 2*M, VR[3] - VR[1] + 2*M); };
    const esc = ease(cl((t - T.carrega)/.35))*(1 - cl((tt - .1)/.4)); if (esc > 0) tela('#1b1030', V.escuro*esc);
    if (tt >= 0 && tt < .11) tela('#fff6d8', V.clarao*(1 - tt/.11));
    // chuva
    // nasce debaixo da nuvem e cai reta: a pancada inteira fica dentro do anel (a arte é inclinada, o giro a deixa quase em pé)
    for (let i = 0; i < V.chuva; i++) { const [lx, ly, ph, c] = gota(f, i); if (c < 0) continue; const y0 = ny + hn*.42;
      ctx.globalAlpha = Math.min(1, ph/.2, (1 - ph)/.12); ctx.save(); ctx.translate(nx + (lx - nx)*(nw/V.nuvem + (1 - nw/V.nuvem)*ph), y0 + (ly - y0)*ph - V.gota*.55); ctx.rotate(-.36); spr('chuva', 0, 0, V.gota); ctx.restore(); }
    // raio principal e os menores dos lados: descem em 2 quadros, tremem e somem
    const cai1 = (x1, y1, w, tr, ox, grosso) => { if (tr < 0 || tr > .5) return; const q = .5 + tr/.06*.5, qd = Math.floor(tr*15); ctx.globalAlpha = 1 - cl((tr - .36)/.14);
      raio((qd + (grosso ? 0 : 1)) % 2 ? 'raio_ramos' : 'raio_grosso', nx + ox, ny + hn*.1, x1, y1 + 2, w*(1 + .12*(1 - cl(tr/.12))), q, qd % 4 > 1); };
    if (tt > -.06) { (f.lados || []).forEach(([x, y], i) => cai1(x, y, V.raio*.5*kr, tt + .06 - T.lado*(i + 1), (i ? 1 : -1)*nw*.24, false)); cai1(f.x, f.y, V.raio*kr, tt + .06, 0, true); }
    // corrente: um elo de cada vez, do monstro atingido até o próximo
    for (const e of f.elos) { const k = e.t/T.eloVive; if (k >= 1) continue; const im = eloForte(); if (!im) continue; const dx = e.x1 - e.x0, dy = e.y1 - e.y0, L = Math.hypot(dx, dy) || 1, q = cl(.35 + e.t/.07*.65), h = Math.max(28, Math.min(112, L*.58))*(1 + .25*(1 - cl(e.t/.12))), sobra = Math.min(14, L*.15);
      ctx.save(); ctx.translate(e.x0, e.y0); ctx.rotate(Math.atan2(dy, dx)); if (Math.floor(e.t*15) % 2) ctx.scale(1, -1); ctx.globalAlpha = 1 - ease(cl((k - .72)/.28)); ctx.drawImage(im, 0, 0, im.width*q, im.height, -sobra, -h/2, (L + 2*sobra)*q, h); ctx.restore(); } }
  // a nuvem vem depois do brilho dos atingidos (drawHabMundo): nada pisca por cima dela
  function nuvem(f) { const V = VIS[f.n], t = f.t, tt = t - T.cai, { x:nx, y:ny, w:nw } = lugarNuvem(f);
    // nuvem: nuvenzinhas brotam em volta, correm para o meio e viram a grande, que estufa e assenta; depois incha enquanto carrega,
    // encolhe na tensão, dá um coice no raio e se desfaz
    const carga = ease(cl((t - T.carrega)/.3))*(1 - ease(cl((tt - .2)/.25))), tensa = ease(cl((t - T.tensa)/.12))*(tt < 0 ? 1 : 0), coice = tt >= 0 ? Math.exp(-tt*9)*Math.cos(tt*22) : 0, vai = ease(cl((tt - T.some)/T.fim));
    const kg = cl((t - T.junta)/.1), kb = cl((t - T.junta)/.34), estufa = Math.sin(Math.PI*cl((kb - .35)/.65)), cresce = .5 + .5*ease(cl(kb/.6)) + .09*estufa;
    const treme = carga*(tt < 0 ? 1.2 + 2.2*tensa : 1), sx = cresce*(1 + .03*estufa)*(1 + .06*carga + .07*tensa - .06*coice)*(1 + .12*vai), sy = cresce*(1 + .06*carga - .12*tensa + .12*coice)*(1 - .1*vai);
    const x = nx - 26*vai + treme*Math.sin(t*71), y = ny - 12*coice + 5*tensa - 10*vai + 2*Math.sin(t*5)*kb + treme*.6*Math.cos(t*83), a = kg*(1 - vai);
    if (a > 0) { ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.globalAlpha = a; spr('nuvem', 0, 0, nw); const pisca = tt < 0 ? .86 + .14*Math.sin(t*38) : 1; if (carga > 0) { ctx.globalAlpha = a*carga*pisca; spr('nuvem_carregada', 0, 0, nw); } ctx.restore(); }
    for (let i = 0; i < V.flocos; i++) { const nasce = i*.035, kn = cl((t - nasce)/.13), ki = ease(cl((t - .11 - nasce)/.21)), [ox, oy, tam] = FLOCOS[i]; if (kn <= 0 || t > T.junta + .22) continue;
      ctx.globalAlpha = Math.min(1, kn*2)*(1 - cl((t - T.junta - .1)/.12)); const w = nw*tam*Math.max(.15, easeBack(kn)); ctx.save(); ctx.translate(nx + ox*nw*(1 - .72*ki), ny + oy*nw*(1 - .72*ki)); if (i % 2) ctx.scale(-1, 1); spr('nuvem', 0, 0, w); ctx.restore(); } }

  const chao0 = drawChaoHab; drawChaoHab = () => { chao0(); for (const f of S.fx) if (f.kind === 'corisco' && f.t < 90) { ctx.save(); ctx.setTransform(WT); chao(f); ctx.restore(); } };
  const naTela = () => S.fx.filter(f => f.kind === 'corisco' && f.t < 90);
  const fx0 = drawFx; drawFx = f => { if (f.corisco && naTela().length) return;   /* o número deste poder sai depois da nuvem */ if (f.kind !== 'corisco') return fx0(f); if (f.t > 90) return; ctx.save(); ctx.setTransform(WT); cima(f); ctx.restore(); };
  const mundo0 = drawHabMundo; drawHabMundo = () => { mundo0(); const L = naTela(); if (!L.length) return; for (const f of L) { ctx.save(); ctx.setTransform(WT); nuvem(f); ctx.restore(); } for (const e of S.fx) if (e.corisco) fx0(e); };
  // atingido: dá um pulinho e treme
  const en0 = drawEnemy; drawEnemy = (tr, g) => { const r = tr.treme ? tr.treme - S.time : 0; if (!(r > 0) || !alive(tr)) return en0(tr, g); const k = 1 - r/.42, b = WT; WT = b.translate(3.2*(1 - k)*Math.sin(k*46), -11*Math.sin(Math.PI*Math.min(1, k*1.6))); try { en0(tr, g); } finally { WT = b; } };
  // computador: o anel da mira aparece no mesmo lugar em que o raio vai cair (a base escura dele, em computador.js, usa o mesmo centro)
  const hud0 = drawHUD; drawHUD = () => { telaWT = WT; const p = S.miraPos; if (S.mira === 'raio' && p) S.miraPos = centro(p[0], p[1]); try { hud0(); } finally { if (S.miraPos) S.miraPos = p; } };
  window.__CORISCO = { NIVEIS, VIS, T, centro };   // centro: onde o raio vai cair para um ponto tocado (o computador.js desenha a base da mira ali)
})();
