// Sobrevivência em dupla: o mapa de duas estradas e as ondas, dentro do jogo oficial (jogo.html ou o motor no node), depois de mundo.js. Aqui não há dono nem dinheiro
// de ninguém: isso é de regras/dupla.mjs. Daqui sai só quanto cada LUGAR de torre rendeu em abates (rende). O monstro anda pelo mesmo d do jogo (0 a TOTAL); o que muda é a estrada que o at() lê, a do último monstro cujo d foi lido.
window.__dupla = (() => {
  const S0 = window.__sim, ROTAS = [[[-40,361],[60,362],[180,362],[235,366],[260,345],[285,324],[310,302],[340,282],[380,259],[430,248],[480,248],[540,258],[600,265],[660,257],[720,247],[780,252],[840,277],[890,321],[920,354],[950,385],[990,404],[1030,404],[1070,400],[1110,395],[1165,393]],[[-40,361],[60,362],[180,362],[235,366],[260,400],[285,431],[310,458],[340,491],[380,519],[430,535],[480,540],[540,530],[600,523],[660,528],[720,538],[780,540],[840,518],[890,480],[920,448],[950,420],[990,404],[1030,404],[1070,400],[1110,395],[1165,393]]];   // o meio de cada estrada, medido na imagem do mapa
  // lugares: as 14 pedras de arte/dupla-mapa.webp (imagem única do Gemini) e as 3 do castelo, que caem nas mesmas do Campo
  const LUGARES = [[444,166],[774,168],[224,252],[968,261],[418,330],[604,335],[785,338],[420,439],[604,446],[788,448],[229,505],[983,519],[441,612],[777,612]];
  // os ajustes do modo (medidos com ferramentas/dupla-equilibrio.mjs): passo = o quanto o monstro anda na tela em relação ao Campo; vida e cresce = força de cada onda; vaga = segundos entre ondas;
  // par = segundos entre os dois monstros de um par (um em cada estrada); moeda = quanto cada monstro derrubado rende em relação ao Campo
  // rampa = as primeiras ondas, para quem nunca jogou: [quantos de cada monstro (1 = um só, em estradas alternadas; 2 = o par), fração da vida, moedas de cada um (2 = o um só rende como o par)]. Dali em diante é o par inteiro
  const AJUSTE = { passo:1.35, vida:.45, cresce:.22, moeda:.95, par:.5, primeira:8, vaga:3, livres:10, rampa:[[1, .8, 2], [2, .7, 1]] };   // ritmo de 31/12 à noite (pedido do dono: tudo mais rápido, partida de 4 min): passo 1,1 -> 1,35, 1º monstro aos 15 s -> 8 s, 5 s -> 3 s entre ondas. Medido em 8 partidas com DURA 240: dois robôs caem em 5 (antes 5), novato + Robô em 6 (antes 6), parado em 8 (antes 8)
  const Q = ROTAS.map(p => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, c, tam:c[c.length - 1] }; });
  let rota = 0, sorte = null, contas = 0, espera = 0, lado = 0, quem = -1, rende = {};
  const gera = s => () => { contas++; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  at = d => { const r = Q[rota], s = Math.max(0, Math.min(1, d/TOTAL))*r.tam; let i = 1; while (i < r.c.length - 1 && r.c[i] < s) i++; const k = (s - r.c[i - 1])/(r.c[i] - r.c[i - 1] || 1), a = r.p[i - 1], b = r.p[i]; return [a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k]; };
  // de quem é o abate: quem = lugar da torre que está agindo (a vez de cada torre começa escrevendo t.tranco). O que ela lança nasce marcado,
  // e ler o dano na hora do acerto devolve a vez ao lugar certo
  const marca = o => { const lugar = quem; if (lugar >= 0) for (const k of ['dmg', 'dps']) if (typeof o[k] === 'number') { let v = o[k]; Object.defineProperty(o, k, { get() { quem = lugar; return v; }, set(x) { v = x; }, enumerable:true, configurable:true }); } return o; };
  const juntaMarcado = function (...L) { return Array.prototype.push.apply(this, L.map(marca)); };
  const vigia = () => { for (const k of ['shots', 'fire', 'pocas', 'fx']) if (S[k]) S[k].push = juntaMarcado;
    for (const t of S.towers) if (t && !t.vigiada) { let v = t.tranco || 0; t.vigiada = true; Object.defineProperty(t, 'tranco', { get:() => v, set(x) { quem = t.spot; v = x; }, enumerable:true, configurable:true }); } };
  const soma = incoming; incoming = tr => { const q = quem, d = soma(tr); quem = q; return d; };   // a mira soma o dano que já vem vindo: isso não muda a vez
  const fere = hurt;
  hurt = (tr, dmg, x, y, src) => { const g = S.gold; fere(tr, dmg, x, y, src); if (S.gold > g && quem >= 0) { rende[quem] = (rende[quem] || 0) + S.gold - g;
    if (window.__meu && !window.__meu(quem)) { let i = S.fx.length; while (i-- > 0 && S.fx[i].kind !== 'gold'); if (i >= 0) S.fx.splice(i, 1); } } };   // o "+17" que aparece é sempre moeda minha: o abate da torre do parceiro não mostra número aqui (só desenho, as contas não leem S.fx)
  const novo = makeEnemy;
  makeEnemy = (kind, d = 0, tier) => { const mae = rota, t = novo(kind, d, tier), k = AJUSTE.vida*(1 + AJUSTE.cresce*S.wave)*(AJUSTE.rampa[S.wave]?.[1] ?? 1); let v = t.d; t.rota = d > 0 ? mae : lado++ % 2;   // um em cada estrada, na vez; filhote nasce na estrada da mãe
    let ven = 0, envenenou = -1; Object.defineProperty(t, 'ven', { get() { if (envenenou >= 0) quem = envenenou; return ven; }, set(x) { ven = x; envenenou = quem; }, enumerable:true, configurable:true });
    t.gold = Math.max(1, Math.round(t.gold*AJUSTE.moeda*(AJUSTE.rampa[S.wave]?.[2] ?? 1)));
    t.hp = t.max = Math.round(t.hp*k); t.speed *= AJUSTE.passo*TOTAL/Q[t.rota].tam; Object.defineProperty(t, 'd', { get() { rota = this.rota; return v; }, set(x) { v = x; }, enumerable:true, configurable:true }); return t; };
  fase = () => NEUTRA;   // sem noite nem inverno: a neve do Campo seria pintada na estrada errada
  SPOTS.splice(0, LUGARES.length, ...LUGARES); ALTO.clear(); ECON.livres = AJUSTE.livres; Ambiente.on = false; EXT_PEDIDO = true; Object.defineProperty(IM, 'mapa_ext', { configurable:true, get:() => undefined, set:() => {} });   // a sobra de cenário do Campo tem outras estradas: nunca entra aqui, nem se já vinha a caminho
 
  // a onda e a contagem são daqui: o jogo não chama a próxima sozinho, e o botão de chamar antes não rende moeda (S.next fica em 0)
  startWave = () => {};
  // o toque (só no aparelho: window.__meu diz se a torre é minha). Nada muda na hora: vira pedido pela rede. Só o dono vê o menu da própria torre
  const lugarEm = (x, y) => SPOTS.findIndex(([sx, sy], i) => !ARMA_SPOT[i] && Math.hypot((x - sx)/Math.max(66, 40*HUD.s), (y - sy)/Math.max(42, 26*HUD.s)) < 1);
  menuBtns = i => S.towers[i] && window.__meu && !window.__meu(i) ? [] : desviaHud(fugirOnda(menuBtns0(i))).filter(m => m.build || m.up || m.destroi);
  toqueMapa = (e, x, y) => { S.portaoSel = false; const m = S.sel != null && menuBtns(S.sel).find(b => Math.hypot(x - b.x, y - b.y) <= b.r + 8);
    if (m) { if (m.destroi) { if (S.pre !== 'destruir') { S.pre = 'destruir'; return; } window.__pede(['s', 20 + S.sel]); } else if (m.cost == null || S.gold < m.cost) return; else window.__pede(m.build ? ['t', S.sel, m.build] : ['s', S.sel]); S.pre = null; S.sel = null; return; }
    const i = lugarEm(x, y); S.pre = null; if (i >= 0 && S.towers[i] && window.__meu && !window.__meu(i)) { window.__doOutro?.(i); S.sel = null; return; } S.sel = i < 0 || S.sel === i ? null : i; };
  const MONSTROS = ['mapinguari', 'aranha', 'capelobo', 'caipora'];
  // o mapa é uma imagem larga só (21:9): o meio dela é o mapa do jogo, e o resto aparece nos lados em tela larga, nítido e sem emenda.
  // RECORTE: onde o meio fica dentro da imagem, em frações (x, y, largura, altura)
  const RECORTE = [.1200, .0050, .7588, .9940];
  async function poeMapa(url) { const im = new Image(); im.src = url; await im.decode();
    const [fx, fy, fw, fh] = RECORTE, c = document.createElement('canvas'); c.width = 2536; c.height = 1424; c.getContext('2d').drawImage(im, fx*im.width, fy*im.height, fw*im.width, fh*im.height, 0, 0, c.width, c.height); IM.mapa = c;
    const kx = W/fw, ky = H/fh; espelhoLados = () => { if (VR[0] < -.5 || VR[2] > W + .5) ctx.drawImage(im, -fx*kx, -fy*ky, kx, ky); }; }
  return { ROTAS, AJUSTE, LUGARES:SPOTS,
    // a arte da partida: o mapa, os monstros das ondas e o chefão. No node (sem __leve) o motor já trouxe tudo
    async traz(mapa, torres) { if (mapa) await poeMapa(mapa);
      if (window.__leve) { await window.__leve.traz([...torres, ...MONSTROS]); await Chefoes.load('assets/chefoes/', [Bichos.QUEM_VEM[MAPA].chefe]); } },
    nova({ semente, ouro }) { sorte = gera(semente ^ 0x44550A); contas = 0; lado = 0; rota = 0; quem = -1; rende = {}; S0.nova({ semente, ouro }); Object.assign(S, { wave:0, mode:'build', queue:0, next:0 }); S.trolls.length = 0; S.list = []; espera = AJUSTE.primeira; },
    // nesta primeira versão torre não se estraga (não há conserto em dupla)
    passo() { rota = 0; quem = -1; vigia(); for (const t of S.towers) if (t) t.hp = TORRE_HP;
      if (S.mode === 'build' && (espera -= S0.DT) <= 0) { const R = Math.random; Math.random = sorte; try { const par = (AJUSTE.rampa[S.wave]?.[0] ?? 2) > 1; S.list = waveListBase(S.wave).flatMap(e => par ? [{ ...e, gap:AJUSTE.par }, { ...e }] : [{ ...e }]); lado = 0; } finally { Math.random = R; } Object.assign(S, { queue:S.list.length, spawnT:0, mode:'wave', waveHurt:false, ondaT:0 }); }
      const antes = S.mode; S0.passo(); if (S.mode === 'build') { S.next = 0; if (antes === 'wave') espera = AJUSTE.vaga; } },
    // o que cada lugar rendeu desde a última leitura
    rende() { const r = rende; rende = {}; return r; },
    onda:() => S.wave + 1, falta:() => S.mode === 'build' ? espera : 0,
    destroi(i) { if (S.towers[i]) S.towers[i] = null; },
    numeros(L) { S0.numeros(L); L.push(S.wave, S.queue, espera, contas); for (const t of S.trolls) L.push(t.rota); } };
})();
