// Poeira de chão do jogo todo, numa implementação só: tufos translúcidos pintados (assets/fx/poeira.webp, de frentes/efeitos-chao), sem contorno.
// A folha é branca com a transparência embutida e é pintada UMA vez por cor de chão, num canvas guardado; por quadro só se carimba.
// ctx já no espaço do mundo; (x, y) = ponto no chão; k = idade de 0 a 1 (fora disso não desenha nada).
//   Poeira.tufo(ctx, x, y, k, { larg, lado, forca, giro, cor })   um tufo. larg: largura no fim, em pontos do mundo (30); lado: -1 ou 1 = rasteiro, correndo para esse lado; 0 = redondo, sobe (0);
//                                                                 forca: 0 a 1 (.9); cor: '#rrggbb', senão a do chão do mapa
//   Poeira.nuvem(ctx, x, y, k, { larg, alto, n, forca, sem, cobre, cor })  nuvem de vários tufos: dois rasteiros abrindo para os lados e n redondos subindo. larg: largura total (90); alto: até onde sobe (larg*.4); sem: semente; cobre: true = miolo cheio, para esconder quem some (morte)
//   Poeira.quadro()         uma vez por quadro do jogo: conta as nuvens na tela (com mais de 4, cada uma leva menos tufos)
//   Poeira.chao(cor, neve)   index.html diz a cor da estrada do mapa ([r, g, b]) e se há neve no chão agora
const Poeira = (() => {
  const LW = 168, LH = 189, FOLHAS = {}, NEVE = '#f7fbff'; let A = null, cor = '#c9a873', neve = false;
  // caixa do desenho em cada quadro (px da folha): centro, chão, largura
  const Q = [[81, 144, 98], [80, 144, 110], [80, 145, 118], [82, 144, 126], [83, 140, 100], [86, 142, 116], [82, 143, 116], [85, 142, 92]];
  const cl = k => Math.max(0, Math.min(1, k)), sai = k => 1 - (1 - k)*(1 - k);
  const load = (dir = '') => new Promise(ok => { const i = new Image(); i.onload = () => { A = apara(i); ok(); }; i.onerror = () => ok(); i.src = dir + 'poeira.webp?v=1'; });   // sem a imagem o jogo segue, só sem poeira
  // tela de apoio; o aparelho pode negar (memória curta): aí não há poeira, mas a partida segue
  const tela = (w, h) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d'); return g ? [t, g] : null; };
  // a base do tufo se desfaz no chão numa curva solta, sem corte reto: apagada uma vez só, na folha branca
  function apara(i) { const T = tela(i.width, i.height); if (!T) return null; const [t, g] = T; g.drawImage(i, 0, 0);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { const fundo = (i > 3 ? 2*LH : LH), [cx, py, l] = Q[i]; for (let u = 0; u < LW; u += 2) { const y = fundo - LH + py + 3 - 13*Math.min(1.6, (2*(u - cx)/l)**2) + 2.5*Math.sin(u*.21 + i*2), d = g.createLinearGradient(0, y - 24, 0, y); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = d; g.fillRect((i % 4)*LW + u, y - 24, 2, fundo - y + 24); } }
    return t; }
  // null = o aparelho negou a tela; fica anotado e não se tenta de novo
  function folha(c) { if (FOLHAS[c] !== undefined) return FOLHAS[c]; const T = tela(A.width, A.height); if (!T) return FOLHAS[c] = null; const [t, g] = T; g.drawImage(A, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, t.width, t.height); return FOLHAS[c] = t; }
  // a mesma folha com o tufo fechado (quase opaco no miolo, borda macia): é o que esconde o corpo de quem morre. Sem ela, vale a folha comum
  const cheia = c => { const n = c + '+'; if (FOLHAS[n] !== undefined) return FOLHAS[n]; const f = folha(c), T = f && tela(f.width, f.height); if (!T) return FOLHAS[n] = f; const [t, g] = T; for (let i = 0; i < 14; i++) g.drawImage(f, 0, 0); return FOLHAS[n] = t; };
  // pinta uma folha que ainda falte na cor pedida (a do chão, ou a da neve): true = ainda falta alguma. A carga chama até acabar; a neve, uma por quadro
  function prepara(comNeve) { if (!A) return false; const c = comNeve ? NEVE : cor; for (const [f, x, n] of [[folha, c, c], [cheia, c, c + '+'], [folha, clara(c), clara(c)], [cheia, clara(c), clara(c) + '+']]) if (FOLHAS[n] === undefined) { f(x); return true; } return false; }
  const CLARAS = {}, clara = c => c === NEVE ? c : CLARAS[c] || (CLARAS[c] = '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v)*.24).toString(16).padStart(2, '0'); }).join(''));   // luz nos tufos de cima da nuvem fechada
  // estrada clara: poeira mais escura que ela; terra escura: mais clara
  function chao(c, comNeve) { neve = !!comNeve; if (!c) return; const L = (.3*c[0] + .59*c[1] + .11*c[2])/255, m = L > .62 ? c.map((v, i) => v*[.7, .63, .54][i]) : c.map((v, i) => v + ([255, 238, 205][i] - v)*.55);
    cor = '#' + m.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''); }
  function carimba(ctx, F, q, x, y, w, m, a) { if (a < .01) return; const [cx, py, l] = Q[q], e = w/l; ctx.globalAlpha = a; if (m < 0) { ctx.save(); ctx.translate(2*x, 0); ctx.scale(-1, 1); }
    ctx.drawImage(F, (q % 4)*LW, q > 3 ? LH : 0, LW, LH, x - cx*e, y - py*e, LW*e, LH*e); if (m < 0) ctx.restore(); }
  const nasce = k => { k = cl(k/.2); return .25 + .75*k*(2 - k); };   // a nuvem fechada brota do chão e cresce até tapar o corpo (k .2), em vez de aparecer pronta
  function tufo(ctx, x, y, k, o = {}) { if (!A || !(k >= 0 && k < 1)) return; const { larg = 30, lado = 0, forca = .9 } = o, F = (o.cheio ? cheia : folha)(o.cor || (neve ? NEVE : cor)), a0 = ctx.globalAlpha; if (!F) return;
    const s = sai(k), w = larg*(o.cheio ? (.72 + .28*s)*nasce(k) : .42 + .58*s), p = Math.min(2.999, k*3), i = Math.floor(p), f = p - i, a = a0*forca*(o.cheio ? Math.min(1, k*18)*(1 - cl((k - .24)/.56))**1.6 : Math.min(1, k*9)*(1 - cl((k - .45)/.55)**1.5)), X = x + lado*larg*.35*s, Y = y - (lado ? 0 : larg*.22*s), b = lado ? 0 : 4, m = lado || o.giro || 1;
    if (o.cheio) { carimba(ctx, F, b + (o.qual || 0), X, Y, w, m, a); ctx.globalAlpha = a0; return; }   // miolo fechado: um desenho forte por tufo, que só cresce (trocar de desenho de uma vez faria a borda ferver)
    carimba(ctx, F, b + i, X, Y, w, m, a*(1 - f)); carimba(ctx, F, b + i + 1, X, Y, w, m, a*f); ctx.globalAlpha = a0; }   // passa de um quadro ao outro sem salto
  const sorte = s => { const v = Math.sin(s*127.1 + 311.7)*43758.5453; return v - Math.floor(v); };
  // muitas mortes juntas: com mais de 4 nuvens na tela, cada uma fica com 3 tufos soltos; os outros somem e voltam aos poucos
  let nuvens = 0, aperto = 0; const quadro = () => { aperto = cl(aperto + (nuvens > 4 ? .15 : -.15)); nuvens = 0; };
  const BAIXA = [0, 1], ALTA = [0, .5, 1];   // fileiras do miolo, de baixo para cima: em nuvem alta e estreita (quem morre em pé) falta uma no meio
  function nuvem(ctx, x, y, k, o = {}) { if (!A || !(k >= 0 && k < 1)) return; const { larg = 90, n = 5, forca = .9, sem = 0 } = o, cor0 = o.cor || (neve ? NEVE : cor), cor1 = o.cobre ? clara(cor0) : cor0, alto = o.alto ?? larg*.4, s = sai(k), g = o.cobre ? nasce(k) : 1; nuvens++;
    if (o.cobre && alto > larg*.7) for (const h of [.2, -.1]) tufo(ctx, x, y + alto*h*g, k, { larg:larg*.75, forca:1, cor:cor1, cheio:true });   // e um fundo cheio, para não abrir furo entre as fileiras
    if (o.cobre) for (const v of alto > larg*.7 ? ALTA : BAIXA) for (let i = 0; i < 6; i++) { const r = sorte(i*1.7 + v*5.3 + sem + 9), u = i/2.5 - 1; tufo(ctx, x + u*larg*(.29 - .07*v)*g, y + (v ? alto*.5 - alto*(1 - .45*u*u)*(.3 + .62*v + .25*k)*g : alto*(.36 - .2*u*u + .1*r)), k, { larg:larg*(.52 + .16*r - (v ? 0 : .1*u*u)), forca:1, giro:(i + (v > 0)) % 2 ? 1 : -1, cor:v ? cor1 : cor0, cheio:true, qual:(i + (v > 0)) % 3 ? 0 : 1 }); }   // miolo fechado, com a base em arco (pontas mais altas e menores que o meio, senão vira um bloco de canto reto): tapa o corpo na hora em que ele some (k perto de .22) e logo se desfaz, deixando a poeira translúcida
    for (let i = 0; i < n; i++) { const solto = n > 3 && i !== 0 && i !== n - 1 && i !== n >> 1 ? 1 - aperto : 1; if (solto < .02) continue; const r = sorte(i + sem*3.1), u = n > 1 ? i/(n - 1)*2 - 1 : 0, at = .1*r, q = (k - at)/(1 - at); tufo(ctx, x + u*larg*(.14 + .16*s), y + alto*.2 - alto*s*(1 - .6*u*u)*(.45 + .5*r), q, { larg:larg*(.5 + .22*r), forca:forca*(.75 + .25*r)*solto, giro:r > .5 ? 1 : -1, cor:cor1 }); }
    for (const l of [-1, 1]) tufo(ctx, x + l*larg*.12, y + larg*(l > 0 ? .045 : .015), k*1.35, { larg:larg*.55, lado:l, forca, cor:cor0 }); }
  return { load, prepara, quadro, chao, tufo, nuvem, get cor() { return neve ? NEVE : cor; }, get pronta() { return !!A; } };
})();
