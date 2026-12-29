// Uma vila, andando igual em todos os aparelhos. Entra dentro do jogo oficial (jogo.html ou o juiz no node), sem mudar o mvp/.
// Quatro travas: 1) o passo é fixo e quem manda é a partida (o laço do jogo só desenha); 2) o sorteio da conta sai da semente e é separado do sorteio do desenho;
// 3) toque nunca muda a vila na hora: vira um pedido (window.__pede), que volta pela rede e entra no mesmo passo nos dois aparelhos.
window.__sim = (() => { const natural = Math.random, anda = update, toqueJogo = toqueMapa, menuJogo = menuBtns, DT = 1/30; let sorte = natural, contas = 0, vivos = new Map(), troco = 0, metros = 0, contado = false;
  const gera = s => () => { contas++; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  const dentro = f => { Math.random = sorte; window.__noPasso = !solto; try { return f(); } finally { Math.random = natural; window.__noPasso = false; } };
  // 4) o desenho anota na torre a pose do braço (e, nos monstros, para que lado estão virados: ver matematica.js), e o tiro do jogo sai da ponta do braço: a tela que desenha mais, ou só a vila grande, mudava a conta.
  // Durante o passo a pose some, e o tiro sai sempre do mesmo ponto; depois ela volta, só para o desenho
  const POSE_TORRE = ['gau', 'vira', 'lados', 'pq', 'fg', 'etapa'], POSE_BICHO = ['recD', 'visto', 'corpo'], tira = (L, o, K) => { for (const k of K) if (o[k] !== undefined) { L.push([o, k, o[k]]); o[k] = undefined; } };
  const guardaPose = () => { const L = []; for (const t of S.towers) if (t) { tira(L, t, POSE_TORRE); if (t.atk) tira(L, t.atk, ['rep']); } for (const t of S.trolls) tira(L, t, POSE_BICHO); return L; };
  // sem travas (só para provar o problema): o sorteio volta a ser um só, gasto também pelo desenho
  const solto = new URLSearchParams(location.search).has('solto'); if (solto) { Math.random = () => sorte(); }
  // 5) neve e vento guardam o próprio relógio de uma partida para outra: sorteiam à parte, senão a revanche começa diferente em cada aparelho
  const neve = flocosUpdate; flocosUpdate = dt => { const r = Math.random; Math.random = natural; try { neve(dt); } finally { Math.random = r; } };
  update = () => {}; finish = won => { S.mode = won ? 'won' : 'lost'; S.speed = 1; }; avisar = () => null;
  menuBtns = i => { const L = menuJogo(i), q = L.filter(m => m.build || m.up); return q.length ? q : L; };
  toqueMapa = (e, x, y) => { const m = S.sel != null && menuBtns(S.sel).find(b => Math.hypot(x - b.x, y - b.y) <= b.r + 8);
    if (m) { if ((m.build || m.up) && m.cost != null && S.gold >= m.cost) { window.__pede?.(m.build ? ['t', S.sel, m.build] : ['s', S.sel]); S.sel = null; } return; }
    toqueJogo(e, x, y); S.portaoSel = false; };
  // a compra passa pela regra do próprio jogo (preço, obra, limite), com um menu de um botão só
  const aplica = (i, m) => { const sel = S.sel, menu = menuBtns; menuBtns = () => [m]; S.sel = i; S.portaoSel = false; try { dentro(() => toqueJogo({ pointerId:1 }, m.x, m.y)); } finally { menuBtns = menu; S.sel = sel === i ? null : sel; } };
  const lugar = i => Number.isInteger(i) && i >= 0 && i < SPOTS.length && !ARMA_SPOT[i];
  return { DT, TOTAL, S:() => S, vida:() => Math.max(0, S.lives), metros:() => metros, vivos:() => { let n = 0; for (const t of S.trolls) if (alive(t)) n++; return n; }, ouro:() => S.gold, torres:() => S.towers.flatMap((t, i) => t && !ARMA_SPOT[i] ? [[i, t.type, t.lvl, t.obra > 0 ? 1 : 0]] : []), contas:() => contas,
    frente:() => { let d = 0; for (const t of S.trolls) if (alive(t) && t.d > d) d = t.d; return d/TOTAL; }, bichos:() => S.trolls.filter(alive).map(t => [t.kind, t.d/TOTAL, t.hp/t.max]),
    nova({ semente, torres = [], ouro = 0, onda = 1, tipos = ['mira', 'fogo', 'gelo', 'mago'] }) { sorte = gera(semente); contas = 0; vivos = new Map(); troco = 0; metros = 0; SAVE.set('montagemTorres', tipos);
      dentro(() => newGame()); S.fechada.clear(); Object.assign(S, { wave:onda, mode:'wave', queue:1, spawnT:1e9, gold:ouro, banner:{ text:'', t:9 } }); for (const [spot, type, lvl = 0] of torres) S.towers[spot] = { spot, type, lvl, lvlT:0, hp:TORRE_HP, obra:0, obraMax:1, gasto:0, cd:0, arm:0, glow:0, lift:0, bob:0 }; },
    // números do Cerco (rodadas 3 e 4 da simulação): só neste protótipo. Matar não rende moeda
    cerco() { if (contado) return; contado = true; PROG.regra = (f => r => r === 'contado' || f(r))(PROG.regra.bind(PROG)); [100, 85, 130].forEach((c, i) => { TT.mago.lv[i].cost = c; }); for (const l of TT.fogo.lv) l.dmg *= 1.2; ELEM.lobisomem = { ...ELEM.lobisomem, fogo:2.5 }; ELEM.saci = { ...ELEM.saci, mago:1.6 }; },
    passo() { S.paused = false;   /* ao sair da página o jogo se pausa e deixa de ouvir o toque; aqui quem para a partida é a rede */
      if (solto) return anda(DT); const L = guardaPose(); dentro(() => anda(DT)); for (const [o, k, v] of L) if (o[k] === undefined) o[k] = v; },
    torre(i, k) { if (lugar(i) && !S.towers[i] && tiposOk().includes(k)) aplica(i, { x:0, y:0, r:60, build:k, cost:custoTorre(k) }); },
    sobe(i) { const t = lugar(i) && S.towers[i]; if (t && !(t.obra > 0) && !t.ruina && t.lvl + 1 < Math.min(3, maxLvl())) aplica(i, { x:0, y:0, r:60, up:true, cost:custoSobe(t.type, t.lvl + 1) }); },
    muda(de, para) { const t = lugar(de) && lugar(para) && S.towers[de]; if (!t || S.towers[para] || t.obra > 0) return false; S.towers[de] = null; S.towers[para] = { ...t, spot:para, atk:null }; if (S.sel === de) S.sel = null; return true; },
    gasta(v) { if (S.gold < v) return false; S.gold -= v; return true; }, rende(v) { troco += v; const n = Math.floor(troco); troco -= n; S.gold += n; }, cura() { S.lives = 100; },
    // cada metro andado rende a quem mandou, até um teto (números da simulação)
    solta(kind, vida, passo, teto) { const t = dentro(() => makeEnemy(kind, 0)); t.hp = t.max = Math.round(t.hp*vida); t.speed *= passo; t.voltas = 9; S.trolls.push(t); vivos.set(t, { d:0, rende:teto }); },
    conta() { let renda = 0, andou = 0; const L = new Set(S.trolls); for (const [t, v] of vivos) { if (t.d > v.d) { const n = (t.d - v.d)/TOTAL*100, g = Math.min(v.rende, n*.8); andou += n; v.rende -= g; renda += g; v.d = t.d; } if (!L.has(t)) vivos.delete(t); } metros += andou; return { renda, andou }; },
    limpa() { for (const k of ['trolls', 'fx', 'shots', 'fire', 'trail', 'pocas', 'extra']) S[k].length = 0; for (const t of S.towers) if (t) t.atk = null; vivos = new Map(); },
    // tudo o que decide a partida, com todas as casas
    numeros(L) { L.push(S.lives, S.gold, S.time, metros, troco, contas, S.trolls.length, S.shots.length, S.fire.length); for (const t of S.trolls) L.push(t.d, t.hp, t.t, t.lentoT || 0); for (let i = 0; i < SPOTS.length; i++) { const t = S.towers[i]; L.push(t ? TIPOS.indexOf(t.type)*10 + t.lvl + 1 : 0, t ? t.obra || 0 : 0, t ? t.cd || 0 : 0); } } };
})();
