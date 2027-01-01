// Arqueira nova nos caminhos Certeira e Muitas flechas (aprovados pelo Hugo em 27/12). ?arqueira=velha volta ao desenho antigo.
// A Flecha grande segue como antes: o arco montado na torre ainda está em desenho.
// Só desenho. A regra do jogo (tempo, dano, alcance, de onde a conta do tiro sai) continua a mesma.
const ArqueiraNova = (() => {
  const ON = !/[?&]arqueira=velha/.test(location.search);
  const TIPOS = { mira:.6, bando:.5 };   // segundos de preparo por caminho
  const ASSETS = ON ? { aq_folha:'assets/arqueira/folha.png?v=9' } : {};
  const usa = t => ON && !!TIPOS[t.type] && !!IM.aq_folha;
  // a arqueira aparece várias vezes menor que o desenho: reduzida de uma vez só, serrilha. Reduz pela metade, passo a passo, e guarda
  const MENOR = {};
  function menor(n, passos, cor) { const chv = n + '|' + cor + '|' + passos; if (MENOR[chv]) return MENOR[chv]; const [sx, sy, w, h] = ARQUEIRA_DADOS[n];
    const de = passos > 1 ? menor(n, passos - 1, cor) : pintada(n, cor), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((de ? de.width : w)/2)); c.height = Math.max(1, Math.round((de ? de.height : h)/2));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (de) x.drawImage(de, 0, 0, c.width, c.height); else x.drawImage(IM.aq_folha, sx, sy, w, h, 0, 0, c.width, c.height);
    return MENOR[chv] = c; }
  // Na torre com várias, a segunda e a terceira têm outra pena e outra roupa: a mesma figura, pintada uma vez e guardada
  const CORES = [null, { pena:[60, 140, 235], roupa:[1, .7, .55] }, { pena:[80, 200, 90], roupa:[.7, .86, .92] }], PINTADA = {};
  function pintada(n, cor) { const C = CORES[cor || 0], chv = n + cor; if (!C) return null; if (chv in PINTADA) return PINTADA[chv];
    try { const [sx, sy, w, h] = ARQUEIRA_DADOS[n], [x0, y0, x1, y1] = ARQUEIRA_DADOS.pena[n], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.drawImage(IM.aq_folha, sx, sy, w, h, 0, 0, w, h);
      const D = x.getImageData(0, 0, w, h), P = D.data;
      for (let i = 0; i < P.length; i += 4) { if (!P[i + 3]) continue; const r = P[i], g = P[i + 1], b = P[i + 2], X = i/4 % w, Y = Math.floor(i/4/w), v = Y/h;
        const pena = X >= x0 && X < x1 && Y >= y0 && Y < y1 && ((r > 140 && b < r*.45 && g < r*.9) || (r > 180 && g > 140 && b < 90));
        if (pena) { const l = (r*.35 + g*.5 + b*.15)/150; P[i] = C.pena[0]*l; P[i + 1] = C.pena[1]*l; P[i + 2] = C.pena[2]*l; }
        else if (v > .45 && v < .86 && r > 150 && g > r*.73 && b > r*.3 && b < r*.82) { P[i] = r*C.roupa[0]; P[i + 1] = g*C.roupa[1]; P[i + 2] = b*C.roupa[2]; } }
      x.putImageData(D, 0, 0); return PINTADA[chv] = c;
    } catch (e) { return PINTADA[chv] = null; } }   // página aberta direto do disco: ficam todas com a mesma roupa
  // pinta um desenho por quadro assim que a torre aparece, para não pintar no meio do giro
  const BONECOS = Object.keys(ARQUEIRA_DADOS).filter(n => /^[pv]\d/.test(n)); let aPintar = 0;
  function adianta(t) { const n = Math.min(3, lugares(t).length) - 1, total = BONECOS.length*n; if (aPintar < total && IM.aq_folha) { pintada(BONECOS[aPintar % BONECOS.length], 1 + Math.floor(aPintar/BONECOS.length)); aPintar++; } }
  function peca(g, n, x, y, k, o = {}) { const d = ARQUEIRA_DADOS[n], [sx, sy, w, h, ax, ay] = d, cor = o.cor || 0;
    g.save(); g.translate(x, y); if (o.r) g.rotate(o.r); g.scale(k*(o.esp ?? 1), k*(o.sy ?? 1)); g.imageSmoothingQuality = 'high';
    const m = g.getTransform(), na_tela = Math.hypot(m.c, m.d), passos = Math.min(3, Math.floor(Math.log2(1/Math.max(.01, na_tela))));
    if (passos > 0) g.drawImage(menor(n, passos, cor), -ax, -ay, w, h); else { const c = pintada(n, cor); if (c) g.drawImage(c, -ax, -ay); else g.drawImage(IM.aq_folha, sx, sy, w, h, -ax, -ay, w, h); }
    g.restore(); }
  // a arqueira tem o mesmo tamanho em todos os níveis (um pouco menor quando são várias); os lugares vêm das medidas de cada torre
  const altura = t => t.type === 'bando' ? 48 : 58;
  const escala = t => altura(t)/213/ARQUEIRA_DADOS.escala;
  const lugares = t => TorreArte.lugares(t);
  // em quem ela está de olho: o alvo do ataque ou, entre um tiro e outro, o mais adiantado dentro do alcance
  function alvo(t) { const vivo = o => o && alive(o) && !(o.invis > 0) && !(o.pulo > 0); if (vivo(t.atk?.target)) return t.atk.target;
    const [sx, sy] = SPOTS[t.spot], R = rangeOf(t); let best = null;
    for (const o of S.trolls) { if (!vivo(o)) continue; const [x, y] = onde(o); if (Math.hypot(x - sx, (y - sy)*1.15) <= R && (!best || o.d > best.d)) best = o; }
    return best; }
  // só vira quando o alvo passa uma folga do outro lado: sem isso ela ficava virando de um lado para o outro
  const FOLGA = 12, CALMA = .35;   // folga em unidades do mapa; entre um tiro e outro, só vira de novo depois desse tempo (segundos)
  // O giro passa pelas vistas em ordem, sem espelhar: o arco fica sempre na mão esquerda.
  // 0 frente-direita, 1 costas-direita, 2 costas-esquerda, 3 frente-esquerda. É uma ação só: o arco continua erguido, com a flecha na corda,
  // do primeiro ao último quadro; quem gira é a cabeça e o corpo. Sai rápido e chega devagar.
  // GIROS[v] vai da vista v para a seguinte; MEIA[v], para a oposta, passando pela seguinte. A volta usa os mesmos, de trás para a frente.
  const GIROS = [['v0a', 'v0b', 'v0c'], ['v1a', 'v1b', 'v1c'], ['v2a', 'v2b', 'v2c'], ['v3a', 'v3b', 'v3c']], MEIA = [['v0b', 'v1a', 'v1b', 'v1c'], ['v1a', 'v1b', 'v1c', 'v2c'], ['v2c', 'v3a', 'v3b', 'v3c'], ['v3a', 'v3b', 'v3c', 'v0b']],
    MEIA5 = [['v0b', 'v0c', 'v1a', 'v1b', 'v1c'], ['v1a', 'v1b', 'v1c', 'v2b', 'v2c'], ['v2b', 'v2c', 'v3a', 'v3b', 'v3c'], ['v3a', 'v3b', 'v3c', 'v0b', 'v0c']];   // sozinha na torre dá tempo de cinco desenhos; no bando, que solta em sequência, quatro
  const TEMPO = { 3:[.07, .08, .1], 4:[.0665, .0665, .0665, .0665], 5:[.0666, .0666, .0666, .0666, .0666] }, DURA = { 3:.25, 4:.266, 5:.333 };   // segundos de cada desenho, pelo número de desenhos, e a soma
  const ERGUE = .07, MINIMO = .065;   // o arco subindo antes (se ela estava descansando) e o mínimo de uma pose
  const vista = (esp, costas) => esp > 0 ? (costas ? 1 : 0) : (costas ? 2 : 3);
  function gira(v) { const d = vista(v.esp, v.costas); v.vis ??= d;
    for (;;) {
      if (v.dir) { let u = S.time - v.ini; if (u < 0) return `p${v.vis}1`;   // ergue o arco
        const C = v.giro, T = TEMPO[C.length]; for (let i = 0; i < T.length; i++) if ((u -= T[i]) < 0) return C[v.dir > 0 ? i : C.length - 1 - i];
        v.vis = v.fim; v.ini += DURA[T.length]; v.dir = 0; if (v.vis === d) { v.pronta = true; return null; } }
      else if (v.vis === d) return null;
      else if (!v.preparo && S.time - v.desde < MINIMO) return null;   // acabou de trocar de pose: segura um instante antes de virar
      else v.ini = S.time + (v.f || v.preparo ? 0 : ERGUE);
      const n = (d - v.vis + 4) % 4; v.dir = n === 3 ? -1 : 1; v.fim = d; v.giro = n === 2 ? (v.so ? MEIA5 : MEIA)[v.vis] : GIROS[n === 3 ? d : v.vis]; } }
  function mira(t) { const a = alvo(t), v = t.vira ??= { esp:t.face || 1, costas:0, t:-9 };
    if (a && !(t.raj && t.raj.t < Math.max(...t.raj.d))) { const [x, y] = at(a.d), [sx, sy] = SPOTS[t.spot];
      const esp = x < sx - FOLGA ? -1 : x > sx + FOLGA ? 1 : v.esp, costas = y < sy - 60 - FOLGA ? 1 : y > sy - 60 + FOLGA ? 0 : v.costas;
      if (esp !== v.esp || costas !== v.costas) Object.assign(v, { esp, costas, t:S.time }); }
    return { a, esp:v.esp, costas:v.costas }; }
  // Muitas flechas: cada menina solta a sua, uma logo depois da outra (pedido do Hugo), com um tiquinho de variação
  const PASSO = .11;   // segundos entre uma e outra
  const atrasos = (t, n) => lugares(t).map((_, j) => t.type === 'bando' && j ? j*PASSO + .018*Math.sin(n*2.3 + j*4.1) : 0);
  // A puxada é contada de trás para a frente, a partir de quando a flecha dela vai sair: .32 depois de começar o ataque, mais o atraso dela.
  // Quadros: 0 descanso, 1 erguendo o arco (na ida e na volta), 3 meia puxada, 4 puxada inteira, 5 soltou.
  function quadro(t, j, a) { if (t.stun > 0) return [0, 0];
    const r = t.raj, u = r ? r.t - r.d[j] + (r.trava >= r.d[j] ? .4 : 0) : 9;   // quem já tinha soltado quando a torre travou não repete o gesto ao destravar
    if (u < 0) return [4, 1];   // a flecha dela ainda não saiu: segura puxado, mesmo que o alvo já tenha caído
    if (u < .18) return [5, u];
    if (u < .27) return [1, u];
    if (!a) return [0, u];
    const P = TIPOS[t.type], falta = t.atk && !t.atk.fired ? .32 - t.atk.t + atrasos(t, t.rajN || 0)[j]
      : Math.max(0, t.cd, t.atk ? .66 - t.atk.t : 0) + .32 + atrasos(t, t.rajN || 0)[j];
    // o próximo preparo vem logo depois do tiro: o braço fica erguido. Decidido uma vez por tiro, para não baixar e erguer de novo
    const emenda = r ? (r.emenda[j] ??= falta < P + .4) : false;
    if (falta >= P) return [emenda ? 1 : 0, u];
    const q = 1 - Math.max(0, falta)/P; return [q < .2 ? (emenda ? 1 : 0) : q < .4 ? 1 : q < .65 ? 3 : 4, q]; }
  // Cada menina olha para o alvo dela. As flechas da rajada são repartidas por lado: as da esquerda ficam com as meninas da
  // esquerda, para nenhuma sair para trás nem atravessar a colega. Os alvos e o dano são os mesmos; só muda quem desenha o tiro.
  function reparte(t) { const atk = t.atk; if (atk.rep) return atk.rep;
    const L = lugares(t), n = L.length, [sx, sy] = SPOTS[t.spot], A = atk.alvos || [atk.target];
    const P = A.map(o => { const y = onde(o)[1], x = xEm(o, .45);
      return { x, e:x < sx - FOLGA ? -1 : x > sx + FOLGA ? 1 : 0, c:y < sy - 60 + (t.vira?.costas ? FOLGA : -FOLGA) ? 1 : 0 }; });
    const base = P.find(p => p.e)?.e || t.vira?.esp || t.face || 1; P.forEach(p => p.e ||= base);
    const ordem = [...L.keys()].sort((a, b) => L[a][0] - L[b][0]), nE = P.filter(p => p.e < 0).length;
    const gE = !nE ? 0 : nE === P.length ? n : Math.max(1, Math.min(n - 1, Math.round(n*nE/P.length)));
    const G = { '-1':ordem.slice(0, gE), 1:ordem.slice(gE) }, vez = { '-1':0, 1:0 };
    const dono = P.map(p => G[p.e][vez[p.e]++ % G[p.e].length]);
    const meninas = L.map((_, j) => { const k = dono.indexOf(j); if (k < 0) return null; const { x, e, c } = P[k];
      // perto do meio da torre, quem decide é onde o alvo está em relação a ela
      return { e:Math.abs(x - sx) < 45 && Math.abs(x - L[j][0]) > 4 ? (x < L[j][0] ? -1 : 1) : e, c, o:A[k] }; });
    // flecha a mais (mais flechas que meninas): fica com quem já olha para aquele lado, para não sair para trás
    P.forEach((p, k) => { if (dono.indexOf(dono[k]) === k) return; const tras = j => Math.max(0, -(p.x - L[j][0])*meninas[j].e); let melhor = dono[k];
      for (let j = 0; j < n; j++) if (meninas[j] && dono.indexOf(j) < k && tras(j) < tras(melhor)) melhor = j; dono[k] = melhor; });
    return atk.rep = { dono, meninas }; }
  // onde o alvo vai estar daqui a s segundos, e se dali a flecha sairia para trás de quem está armada para o lado e
  const xEm = (o, s) => onde(o)[0] + (o.state === 'walk' && o.speed ? at(o.d + o.speed*s)[0] - at(o.d)[0] : 0);
  function cruzou(x, y, ponta, e) { const atras = f => Math.max(0, ponta - x*f - Math.abs(y)*.2); return atras(e) > 0 && atras(-e) < atras(e) - 6; }
  function lado(t, j, m) { const v = (t.lados ??= [])[j] ||= { esp:m.esp, costas:m.costas, t:-9, o:null }, r = t.raj; v.so = lugares(t).length === 1;
    const novo = t.atk && reparte(t).meninas[j];
    // só muda de lado depois de soltar a flecha da rajada anterior
    let para = novo && !(r && r.atk !== t.atk && r.t < r.d[j] + .05) ? novo : null;
    // o alvo vai estar do outro lado dela quando a flecha sair: se dá tempo de girar antes, ela já acompanha (uma vez por ataque)
    if (para && !para.virou && para.o && alive(para.o)) { const falta = r && r.atk === t.atk ? r.d[j] - r.t : .32 - t.atk.t + atrasos(t, t.rajN || 0)[j];
      if (falta > DURA[v.dir || para.c !== v.costas ? (v.so ? 5 : 4) : 3]) { const px = lugares(t)[j][0], ponta = Math.abs(boca(t, j, m, v)[0] - px), y = onde(para.o)[1] - hgt(para.o)*.45 - boca(t, j, m, v)[1];
        if (cruzou(xEm(para.o, falta) - px, y, ponta, para.e)) { para.e = -para.e; para.virou = true; } } }
    if (!para && !t.atk && lugares(t).length === 1 && !(r && r.t < r.d[j] + .18) && S.time - v.t > CALMA) para = { e:m.esp, c:m.costas, o:m.a };   // sozinha, já acompanha o alvo entre um tiro e outro
    if (para) { if (para.e !== v.esp || para.c !== v.costas) v.t = S.time; v.esp = para.e; v.costas = para.c; v.o = para.o; }
    return v; }
  // na hora de soltar, se o monstro passou para o outro lado (por baixo da torre), ela solta virada para ele
  function solta(t, s) { const j = s.menina, v = t.lados?.[j]; if (!v || s.segunda) return;   // com duas flechas na mesma corda, quem manda é a primeira
    const px = lugares(t)[j][0], arma = () => { const [bx, by] = boca(t, j, null, v); s.dx = bx - s.ox; s.dy = by - s.oy; return [bx, by]; };
    const [mx, my] = arma(), atras = f => Math.max(0, Math.abs(mx - px) - (s.tx - px)*f - Math.abs(s.ty - my)*.2);
    if (atras(v.esp) && atras(-v.esp) < atras(v.esp) - 14) { v.esp = -v.esp; arma(); }   // bem no meio dela, fica como está: não vira por um tiquinho
    const m = t.atk?.rep?.meninas[j]; if (m) m.e = v.esp;
    const d = vista(v.esp, v.costas); if (v.vis !== d) { v.vis = d; v.dir = 0; } }   // alvo que pulou de lugar: ela já aparece soltando para o lado certo, nunca no meio do giro
  // relógio da rajada: para enquanto a torre está travada, e a flecha que falta sai quando ela volta
  function passo(t, dt) { if (t.type === 'bando' && usa(t)) adianta(t); const r = t.raj; if (!r || t.obra > 0) return; if (t.stun > 0) r.trava = r.t; else r.t += dt; }   // trava: até onde a rajada tinha ido quando a torre travou
  // a arqueira fora da pose de tiro (caída, quando a torre desaba); (px, py) = pés
  function figura(ctx, t, px, py, r = 0, esp = 1) { peca(ctx, esp < 0 ? 'p30' : 'p00', px, py, escala(t), { r }); }
  function bonecos(ctx, t) { const L = lugares(t), k = escala(t), m = mira(t), a = m.a;
    L.forEach(([px, py], j) => { const v = lado(t, j, m), o = v.o && alive(v.o) ? v.o : a, [f0, q] = quadro(t, j, a); v.preparo = !!t.atk; const giro = gira(v);
      // depois do giro ela fica com o arco erguido até o próximo tiro, em vez de baixar e erguer de novo
      if (f0 || !a) v.pronta = false; const e = (t.pq ??= [])[j] ||= { f:0, t:-9 }, esp = v.vis < 2 ? 1 : -1; let f = giro ? 0 : v.pronta ? 1 : f0;
      if (!giro && !e.giro && f !== e.f && f !== 5 && S.time - v.desde < MINIMO) f = e.f;   // nenhuma pose por um quadro só (soltar a flecha não espera)
      if (!giro && e.giro) v.chegou = S.time; if (f === 4 && v.vis && S.time - v.chegou < MINIMO && (1 - q)*TIPOS[t.type] > .15) f = 3;   // acabou de virar: passa pela meia puxada antes da inteira, se dá tempo (de frente não: naquele desenho a flecha é mais comprida)
      let inc = 0; if (o && (f >= 3)) { const [ox, oy] = at(o.d); inc = Math.max(-.5, Math.min(.5, Math.atan2(oy - (py - altura(t)*.5), Math.abs(ox - px)))); }
      // pés um pouco para dentro do piso, com sombra de contato (mais escura bem embaixo dos pés, puxada para o lado da sombra da torre)
      const chao = py - 2.5, R = altura(t)*.24;
      for (const [k1, al, dx] of [[1.45, .3, 2.6], [1.05, .42, 1.4], [.65, .55, .4]]) { ctx.fillStyle = `rgba(30,16,12,${al})`; ctx.beginPath(); ctx.ellipse(px + dx, chao - .3, R*k1, R*k1*.34, 0, 0, 7); ctx.fill(); }
      // passagem entre poses: o corpo vai inclinando aos poucos durante a puxada, amassa de leve a cada troca e volta sem pular
      const eas = v => v*v*(3 - 2*v), puxa = f >= 2 && f <= 4 ? eas(Math.min(1, q*1.15)) : 0;
      const solta = f === 5 ? Math.max(0, 1 - q/.2) : 0, volta = !giro && (f === 0 || f === 1) && q >= .18 && q < .32 ? Math.max(0, 1 - (q - .18)/.14) : 0;
      if (e.f !== f || e.giro && !giro) v.desde = S.time; if (e.f !== f) { e.f = f; if (!giro && !e.giro && !(S.time - v.chegou < .3)) e.t = S.time; } e.giro = !!giro; if (!giro) v.f = f;
      const bate = Math.max(0, 1 - (S.time - e.t)/.11);
      // a inclinação entra e sai aos poucos: trocar de alvo ou acabar de virar não joga a cabeça de um quadro para o outro
      const dt = Math.min(.1, Math.max(0, S.time - (e.agora ?? S.time))), rumo = (de, para, vel) => de + Math.max(-vel*dt, Math.min(vel*dt, para - de)); e.agora = S.time;
      const pende = e.pende = f === 5 ? rumo(e.pende || 0, .05*solta, 4) : rumo(e.pende || 0, puxa*(inc*.1 - .03), 1), recua = e.recua = f === 5 ? 0 : rumo(e.recua || 0, puxa, 5);
      const resp = f === 0 ? .016*Math.sin(S.time*4 + t.spot + j*2) : 0;
      const treme = f === 4 && q > .72 ? (Math.floor(S.time*30) % 2 ? .5 : -.5) : 0;
      e.n = giro || `p${v.vis}${f}`; e.x = -esp*(recua*1.6 + solta*2.4 - volta); e.r = pende*esp;   // o desenho deste quadro (test_vira.html confere)
      peca(ctx, e.n, px + treme + e.x, chao, k*(L.length === 3 && j === 0 ? .92 : 1), { cor:j % 3, sy:1 + resp - (f === 1 ? .015 : .045)*bate + .02*puxa, r:e.r });
    }); }
  // ponta da flecha do defensor j, no mundo: é daqui que o tiro sai
  function boca(t, j = 0, m = mira(t), v = lado(t, j % lugares(t).length, m)) {
    const L = lugares(t), [px, py] = L[j % L.length], k = escala(t), d = ARQUEIRA_DADOS[`p${vista(v.esp, v.costas)}4`];
    return [px + (d[6] - d[4])*k, py + (d[7] - d[5])*k]; }
  // marca os tiros que acabaram de sair, para o desenho e o acerto serem os novos
  function marca(t, L, tiros) { if (!usa(t)) return; const tipo = t.type === 'bando' && t.runa === 'A' ? 'fogo' : t.type === 'lanca' ? (t.runa === 'A' ? 'longa' : t.runa === 'B' ? 'pesada' : 'grande') : 'simples';
    // a conta continua saindo de onde sai hoje; só o desenho começa na ponta da flecha da pose e encontra a conta no caminho
    const d = atrasos(t, t.rajN || 0), dono = t.atk ? reparte(t).dono : [], m = mira(t), bocas = tiros.map((_, k) => boca(t, dono[k] ?? k % d.length, m));
    t.rajN = (t.rajN || 0) + 1; t.raj = { t:0, d, emenda:[], atk:t.atk };
    tiros.forEach((s, k) => { const [bx, by] = bocas[k], g = dono[k] ?? k % d.length;  s.aq = tipo;  s.menina = g;  s.segunda = dono.indexOf(g) >= 0 && dono.indexOf(g) !== k;  s.ox = s.x; s.oy = s.y; s.dx = bx - s.x; s.dy = by - s.y;
      if (s.target) { const [x, y] = onde(s.target); s.tx = x; s.ty = y - hgt(s.target)*.45; s.mirado = true; }
      // fica na corda até a vez dela. Já nasce mirada: se o monstro cair antes, ela vai até onde ele estava
      s.torre = t; if (d[g]) { s.raj = t.raj; s.espera = d[g]; s.vez = k; } else solta(t, s); }); }
  function flecha(ctx, s) { if (s.raj) return;
    const andou = Math.hypot(s.x - s.ox, s.y - s.oy);
    // o desvio do arco zera na chegada, para a flecha não passar do monstro
    const falta = Math.hypot(s.tx - s.x, s.ty - s.y), resta = Math.min(Math.max(0, 1 - andou/230), falta/(falta + andou + 1));
    // a flecha aponta do lugar onde está desenhada para o alvo, e não da conta do tiro: assim nunca aponta para trás
    const X = s.x + (s.dx || 0)*resta, Y = s.y + (s.dy || 0)*resta;
    ctx.translate(X, Y); ctx.rotate(falta > 6 ? Math.atan2(s.ty - Y, s.tx - X) : Math.atan2(s.vy, s.vx));
    const n = s.aq === 'fogo' ? 'f_fogo' + (Math.floor(S.time*12) % 2) : 'f_simples', w = 37, frente = Math.max(0, 1 - andou/60)*w*.5;   // do tamanho da flecha da mão; no começo sai adiante do corpo
    for (const [atras, al] of [[1.5, .1], [1, .2], [.5, .4], [0, 1]]) { ctx.globalAlpha = al; peca(ctx, n, frente - w*.45 - w*atras*Math.min(1, andou/90), 0, w/ARQUEIRA_DADOS[n][2]); } }
  const QUADROS = { lasca:[0,1,2,3,4], fogo:[1,2,3,2,3,4,5], pedra:[0,1,2,3], cheio:[0,1,2,3,4] };
  const DUR = { lasca:.3, fogo:.7, pedra:.36, cheio:.4 }, LARG = { lasca:27, fogo:30, pedra:40, cheio:40 };   // pequenos e curtos, para não esconder o monstro
  function acerto(x, y, tipo) { return { kind:'aqimp', tipo, x, y, t:0 }; }
  function efeito(ctx, f) { const d = DUR[f.tipo]; if (f.t >= d) return; const Q = QUADROS[f.tipo], q = f.t/d, n = `i_${f.tipo}${Q[Math.floor(q*Q.length)]}`;
    ctx.globalAlpha = q > .75 ? (1 - q)*4 : 1; peca(ctx, n, f.x, f.y, LARG[f.tipo]/96); ctx.globalAlpha = 1; }
  return { ON, ASSETS, passo, solta, usa, altura, figura, bonecos, boca, marca, flecha, acerto, efeito };
})();
