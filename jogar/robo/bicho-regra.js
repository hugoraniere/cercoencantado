// Bicho contra Bicho: a regra inteira, sem tela. O mesmo arquivo roda no jogo (celular) e na simulação (Node), então o que se mede é o que se joga.
// Nada de sorteio aqui dentro: dadas as mesmas escolhas, a partida é sempre a mesma (serve para o online e para conferir resultado).
// Lado 0 = você (azul, esquerda). Lado 1 = o outro (vermelho, direita). Cada bicho guarda p = quanto andou desde o próprio portão; o do outro lado, visto daqui, está em L - p.
(raiz => {
const TIQUE = 1/20, L = 985;
// vida, passo (pontos por segundo), golpe [dano no bicho, dano no portão, segundos entre golpes, segundos até o primeiro], alc = distância em que alcança, largo = ocupa a trilha toda
// Os tempos de golpe, cavar, sumir e curar são os do jogo (mapinguari.js, aranha.js, capelobo.js, caipora.js, index.html), porque as animações são as de lá
// tipo: bando (muitos e rápidos) ganha de forte (muita vida); forte ganha de varre (a garra pega vários); varre ganha de bando. bomK = quanto o golpe cresce em quem ele vence
// ritmo de 31/12 à noite (pedido do dono: os bichos andam mais rápido): o passo de todos subiu 15% e a partida tem 13 levas (156 s; entardece aos 84 s). Medido com simular.mjs acaso: ao acaso 20% (antes 19%), 115 s em média (antes 128)
const BICHO = {
  mapinguari:{ n:1, preco:65, vida:240, passo:62, golpe:[40, 2.7, 2.17, 1.46], alc:74, largo:true, tipo:'forte', bomK:1 },
  capelobo:  { n:1, preco:55, vida:170, passo:64, golpe:[20, 2, 1.3, .65], alc:62, varre:30, varreK:.65, largo:true, tipo:'varre', bomK:1.8,   // varre: a garra pega todo mundo que está na frente
              cava:{ perto:340, abre:2.6, vel:1.8, antes:44, max:330, sai:2.3, raio:100, dano:48, forte:.5, tonto:1.4, trava:'forte' } },   // trava: debaixo de um forte ele não consegue cavar
  caipora:   { n:1, preco:35, vida:125, passo:62, golpe:[6, 2, 1.8, 1.6], alc:56, cura:{ raio:170, parte:.35, espera:2.6, gesto:1.4, dura:2.8 } },
  corposeco: { n:1, preco:55, vida:135, passo:55, golpe:[20, 2.3, 1.3, .6], alc:62, largo:true, tipo:'forte', bomK:1.1, volta:{ dura:3, ergue:1.45, vida:.5 } },   // volta: cai, fica no chão e levanta uma vez
  sapo:      { n:1, preco:40, vida:75,  passo:74, golpe:[9, 1.4, 1.1, .57], alc:90, prende:1 },   // a língua bate de longe; na primeira vez que acerta alguém, segura
  ipupiara:  { n:1, preco:55, vida:150, passo:64, golpe:[17, 2, 1.2, .57], alc:62, varre:30, varreK:.7, largo:true, tipo:'varre', bomK:1.2, empurra:22 },
  lobisomem: { n:1, preco:60, vida:215, passo:71, golpe:[26, 2.8, 1.3, .92], alc:70, largo:true, tipo:'forte', bomK:1.1, furia:{ abaixo:.5, golpe:1.4, passo:1.4 } },   // furia: com metade da vida bate mais e corre mais
  calango:   { n:3, preco:50, vida:34,  passo:87, golpe:[14, .75, 1.2, .42], alc:52, tipo:'bando', bomK:1.5, rabo:{ vida:.3, vel:1.5, dura:1.4 } },   // rabo: no golpe final solta o rabo e recua correndo para o lado da vila dele, uma vez; depois volta para a briga
  saci:      { n:1, preco:40, vida:72,  passo:106, golpe:[16, 2.6, 1.07, .47], alc:52, some:{ perto:110, dura:2.2, vel:1.3 } },
  aranha:    { n:3, preco:50, vida:36,  passo:85, golpe:[14, .85, .95, .42], alc:52, tipo:'bando', bomK:1.5 } };
const VENCE_T = { bando:'forte', forte:'varre', varre:'bando' }, vence = (a, b) => !!BICHO[a].tipo && VENCE_T[BICHO[a].tipo] === BICHO[b].tipo;
// Chefões: cada um traz três bichos e fica atrás do portão. O portão caiu, ele sai e defende o vão; morreu, acabou a partida.
// Os três têm a mesma vida e o mesmo golpe (ninguém ganha o duelo final só por ter escolhido este ou aquele); muda o bando e o que cada um faz ao sair.
const FERA = { n:1, preco:0, vida:200, passo:105, golpe:[26, 12, 1.4, .8], alc:92, varre:40, varreK:.7, largo:true, chefe:true };
const CHEFE = {
  curupira:{ bando:['mapinguari', 'capelobo', 'caipora'], sai:{ cura:1, raiva:8 } },        // cura e anima o bando inteiro
  boitata: { bando:['corposeco', 'sapo', 'ipupiara'], sai:{ dano:22, tonto:3.4 } },          // o clarão deixa os rivais de perto parados
  mula:    { bando:['lobisomem', 'calango', 'saci'], sai:{ dano:60, tonto:.8, empurra:130 } } }, SAIDA = 330, RAIVA = 1.3, MURO = 30, VAO = 14;   // MURO: a distância que sempre sobra entre dois rivais. VAO: onde o chefão fica quando o portão caiu, sempre na frente de quem estava batendo nele
//   // SAIDA: até onde o que ele faz ao sair alcança; a Mula espalha quem está perto a coices
// Poderes (desligados até a chave poderes:true): a mesma carga serve para os três, enche sozinha e dá para guardar até duas. Caem numa estrada, avisam antes e valem metade no chefão. No portão não fazem nada
const PODER = { corisco:{ dano:120 },        // o mais forte da estrada
  foguetorio:{ dano:42, raio:130 },          // o rival mais adiantado e quem está perto dele
  redemoinho:{ empurra:230, tonto:.8 } };    // a estrada inteira volta para trás
// Horda nova (31/12, proposta aprovada): sino:0 = o bicho sai na hora do toque e a moeda enche sozinha (renda/12 por segundo, até o teto); sem chefão em campo (chefes:[null, null]): caiu o portão, perdeu; acabou o tempo, ganha o portão mais inteiro.
// O jeito antigo (portões abrindo juntos a cada "sino" segundos, chefão atrás do portão e duelo no fim) continua aqui, desligado: sino:12 e chefes:[a, b] ligam de volta
const REGRA = { maximo:290,   // segundos: o servidor encerra uma partida aos 300
  poderes:false, carga:24, guarda:2, aviso:1, trilhas:2, sino:0, comeco:100, renda:96, teto:200, portao:100, levas:13, noite:7, noiteK:6, chefes:[null, null], chefao:'completa', vence:2, perde:.4, merece:{ base:1, por:0, duelo:.5 }, furia:{ dura:15, golpe:1.9, dano:.48 }, recuo:{ dano:1.3, cura:.012, renda:.5 },   // simples: só sai quando o portão cai. completa: da metade em diante também pode ser chamado e mandado voltar
  // furia: chamado por escolha ele sai furioso, bate mais e apanha menos por um tempo (é o que faz a aposta valer). recuo: voltando ele não bate e leva 30% a mais; em casa se cura aos poucos e, até sarar, a vila junta metade das moedas
   pontos:[{}, {}], povo:[.18, .8], racha:[66, 33], ajuda:40, meio:0, solta:.55, filaMax:6 };
const junta = (a, b) => { if (!b) return a; const r = { ...a }; for (const k in b) r[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? junta(a[k] || {}, b[k]) : b[k]; return r; };
function Partida(regra = {}) { const R = { ...REGRA, ...regra, merece:{ ...REGRA.merece, ...regra.merece } }, B = Object.fromEntries([...Object.entries(BICHO), ...Object.entries(CHEFE).map(([k, c]) => [k, { ...FERA, sai:c.sai }])].map(([k, v]) => [k, junta(junta(v, v.chefe ? regra.fera : null), (regra.bichos || {})[k])])), PD = Object.fromEntries(Object.entries(PODER).map(([k, v]) => [k, { ...v, ...(regra.poder || {})[k] }])); let id = 0;
  // pontos da entrada: +4% de vida ou de golpe do bando, ou +10% do especial, por ponto
  const pt = (l, k) => (R.pontos[l] || {})[k] || 0, FORCA = [0, 1].map(l => ({ vida:1 + .04*pt(l, 'vida'), golpe:1 + .04*pt(l, 'golpe'), esp:1 + .1*pt(l, 'chefe') }));
  const lado = l => ({ chefe:R.chefes[l], onde:'casa', vr:R.merece.base, teto:R.merece.base, ouro:R.comeco, portao:R.portao, plano:[], fila:[], rachou:0, perto:0, gasto:0, dano:0, caiu:0, carga:0 });
  const P = { t:0, q:0, leva:0, lados:[lado(0), lado(1)], bichos:[], fatos:[], vindo:[], fim:null, R, B, L, hist:[] };
  const fato = (tipo, o) => { if (P.fatos.length < 400) P.fatos.push({ tipo, t:P.t, ...o }); };
  // ---- escolhas ----
  P.pode = (l, k) => k === 'chefe' ? !!P.lados[l].chefe && R.chefao === 'completa' && P.leva >= R.levas/2 - 1 && P.lados[l].onde === 'casa' && !P.duelo && !P.fim : !P.duelo && P.lados[l].ouro >= B[k].preco && P.lados[l].plano.filter(x => x.k !== 'chefe').length < R.filaMax && !P.fim;
  P.escolhe = (l, k, tri) => { if (!P.pode(l, k)) return false; const S = P.lados[l]; if (k === 'chefe') S.onde = 'plano'; else S.ouro -= B[k].preco; S.plano.push({ k, tri:R.trilhas === 1 ? 0 : tri }); if (!R.sino) abre(l); return true; };
  P.desfaz = (l, i) => { const S = P.lados[l], x = S.plano.splice(i, 1)[0]; if (x) { if (x.k === 'chefe') S.onde = 'casa'; else S.ouro += B[x.k].preco; } return x; };
  function abre(l) { const S = P.lados[l], v = [0, 0]; for (const { k, tri } of S.plano) { if (k === 'chefe') { sai(l, tri, 'fora'); continue; } S.gasto += B[k].preco; for (let j = 0; j < B[k].n; j++) S.fila.push({ k, tri, slot:B[k].largo ? 0 : B[k].n > 1 ? j - 1 : v[tri]++ % 2 ? 1 : -1, em:P.t + v2(S, tri) }); } S.plano.length = 0; }
  const v2 = (S, tri) => { const u = S.fila.filter(x => x.tri === tri); return u.length ? Math.max(0, u[u.length - 1].em - P.t) + R.solta : 0; };
  P.vida = l => { const S = P.lados[l]; return S.portao + (!S.chefe ? 0 : S.rei ? 100*S.rei.hp/S.rei.max : 100*S.vr); };   // de 200 a 0: portão e chefão
  P.falta = () => R.sino ? R.sino - (P.t % R.sino) : 0;
  P.noite = () => P.t >= R.noite*R.sino_t;  R.sino_t = R.sino || 12;
  // ---- um passo ----
  const bom = (F, o) => { const t = B[o.k].tipo; return !F.tipo || !t ? 1 : VENCE_T[F.tipo] === t ? F.bomK*R.vence : VENCE_T[t] === F.tipo ? R.perde : 1; };   // golpe mais forte em quem ele vence: é o que a carta promete com "Vantagem"
  const vivo = b => b.st !== 'morre', alvejavel = b => vivo(b) && !['terra', 'caido', 'ergue'].includes(b.st) && !(b.some > 0), larg = b => B[b.k].largo ? 1 : 0;
  function fere(b, d, quem) { if (!alvejavel(b)) return; if (b.volta) d *= R.recuo.dano; else if (b.furia > 0) d *= R.furia.dano; if (b.st === 'sai' && b.t > .35 && b.t < 1.9) d *= 2; b.hp -= d; b.doi = .1; if (b.hp <= 0) { const F = B[b.k]; if (F.volta && !b.voltou) { b.voltou = true; b.hp = 0; b.st = 'caido'; b.t = 0; b.tonto = 0; fato('cai', { id:b.id }); return; }
      if (F.rabo && !b.semRabo) { b.semRabo = true; b.hp = b.max*F.rabo.vida; b.foge = F.rabo.dura; b.st = 'anda'; b.t = 0; b.tonto = 0; fato('rabo', { id:b.id }); return; }
      b.hp = 0; b.st = 'morre'; b.t = 0; P.lados[b.l].caiu++; if (quem && !b.rei) merece(quem.l, B[b.k].preco/B[b.k].n); fato('morre', { id:b.id, k:b.k, l:b.l, por:quem && quem.k }); } }
  // a vida do chefão vem do que a vila faz: cada rival que os bichos derrubam na briga dá vida a ele (flecha do povo não conta). teto = até onde ele já mereceu; é até aí que a cura vai
  function merece(l, v) { const S = P.lados[l], g = Math.min(1 - S.teto, v*R.merece.por); if (!(g > 0)) return; S.teto += g; if (S.rei) S.rei.hp = Math.min(S.rei.max, S.rei.hp + g*S.rei.max); else S.vr += g; }
  function bateu(l, d, k = P.noite() ? R.noiteK : 1) { const S = P.lados[l], a = S.portao; S.portao = Math.max(0, a - d*k); P.lados[1 - l].dano += a - S.portao; R.racha.forEach((r, i) => { if (a > r && S.portao <= r && S.rachou <= i) { S.rachou = i + 1; if (S.portao > 0) { S.ouro = Math.min(R.teto, S.ouro + R.ajuda); fato('racha', { l, n:i + 1 }); } } }); }
  P.recolhe = l => { const S = P.lados[l]; if (P.fim || P.duelo || S.onde !== 'fora' || S.rei.volta) return false; S.rei.volta = true; fato('volta', { id:S.rei.id, l }); return true; };
  P.curando = l => { const S = P.lados[l]; return S.onde === 'casa' && S.vr < S.teto - .001; };
  const nasce = (l, k, tri, slot) => { const v = B[k].vida*FORCA[l].vida, b = { id:++id, l, k, tri, slot, p:0, hp:v, max:v, foge:0, raiva:0, voltou:false, semRabo:false, st:'anda', t:0, alvo:0, n:0, some:0, sumiu:false, cavou:false, espera:1, tonto:0, doi:0 }; P.bichos.push(b); fato('nasce', { id:b.id }); return b; };
  // o chefão sai pelo portão: 'vao' (o portão caiu, ele defende o vão das duas trilhas), 'fora' (chamado) ou 'duelo' (acabou o tempo)
  function sai(l, tri, modo) { const S = P.lados[l]; if (!S.chefe) return; const b = nasce(l, S.chefe, tri, 0), C = CHEFE[S.chefe].sai, F = FORCA[l].esp; S.onde = modo; S.rei = b; b.rei = modo; b.hp *= S.vr; const de_novo = S.saiu; S.saiu = true; b.p = modo === 'vao' ? VAO : 0; fato('chefe', { id:b.id, l, k:S.chefe, modo, tri }); if (modo === 'fora') b.furia = R.furia.dura; if (modo === 'duelo' || de_novo || R.semsai) return;   // o que ele faz ao sair vale uma vez só
    for (const o of P.bichos) { if (o === b || !alvejavel(o)) continue; if (o.l === l) { if (C.cura) { o.hp = Math.min(o.max, o.hp + o.max*C.cura); o.raiva = C.raiva*F; } continue; } if (!C.dano || (modo === 'fora' && o.tri !== tri) || L - o.p > SAIDA) continue; fere(o, C.dano*F*(larg(o) ? 1 : .6), b); if (!alvejavel(o)) continue; o.tonto = C.tonto*F*(o.rei ? .3 : 1); if (C.empurra && !o.rei) o.p = Math.max(0, o.p - C.empurra); if (o.st !== 'cava') { o.st = 'anda'; o.t = 0; } } }
  // acabou o tempo: os bichos recolhem e os dois chefões se enfrentam na trilha de cima. Quem cuidou melhor do portão entra com mais vida
  function duelo() { P.duelo = true; for (const S of P.lados) { S.plano.length = 0; S.fila.length = 0; } for (const b of P.bichos) if (!b.rei && b.st !== 'morre') { b.st = 'morre'; b.t = 0; } for (const l of [0, 1]) { const S = P.lados[l]; if (!S.rei) { sai(l, 1, 'duelo'); S.rei.hp *= 1 - R.merece.duelo*(1 - S.portao/R.portao); } else { S.rei.rei = S.onde = 'duelo'; S.rei.tri = 1; S.rei.volta = false; S.rei.p = Math.min(S.rei.p, L/2 - 60); } } fato('duelo', {}); }
  // cópia da partida como o lado l a vê, sem o plano escondido do outro (só para o robô que pensa à frente, na medição)
  P.espia = l => { const C = Partida(regra), d = JSON.parse(JSON.stringify({ t:P.t, leva:P.leva, lados:P.lados, bichos:P.bichos, duelo:P.duelo })); d.lados.forEach(S => { S.rei = S.rei ? d.bichos.find(b => b.id === S.rei.id) || S.rei : undefined; }); d.lados[1 - l].plano = []; Object.assign(C, d); C.numero(id); return C; }; P.numero = n => { id = n; };
  // quem o poder pega: a mira é marcada no toque e vale quando ele cai
  const rivais = (l, tri) => P.bichos.filter(b => b.l !== l && alvejavel(b) && (b.tri === tri || b.rei === 'vao'));
  P.mira = (l, k, tri) => rivais(l, tri).reduce((a, b) => !a || (k === 'corisco' ? b.hp > a.hp : b.p > a.p) ? b : a, null);
  P.usa = (l, k, tri) => { const S = P.lados[l], a = R.poderes && PD[k] && S.carga >= 1 && !P.fim && !P.duelo && P.mira(l, k, tri); if (!a) return false; S.carga -= 1; P.vindo.push({ l, k, tri, id:a.id, em:P.t + R.aviso }); return true; };
  function cai({ l, k, tri, id }) { const F = PD[k], os = rivais(l, tri), a = os.find(b => b.id === id) || P.mira(l, k, tri); if (!a) return;
    for (const b of k === 'corisco' ? [a] : k === 'foguetorio' ? os.filter(b => Math.abs(b.p - a.p) <= F.raio) : os) { const m = b.rei ? .5 : 1; if (F.dano) fere(b, F.dano*m, null); if (F.empurra && b.rei !== 'vao') { b.sopro = F.tonto; b.forca = F.empurra*m/F.tonto; b.tonto = Math.max(b.tonto, F.tonto); if (b.st !== 'cava') { b.st = 'anda'; b.t = 0; } } } }
  P.passo = () => { if (P.fim) return; const dt = TIQUE; P.t = Math.round((P.t + dt)*1000)/1000; P.fatos.length = 0;
    if (R.sino && !P.duelo) { const lv = Math.floor(P.t/R.sino + 1e-6); if (lv > P.leva) { P.leva = lv; for (const l of [0, 1]) abre(l); P.lados.forEach((S, l) => { S.ouro = Math.min(R.teto, S.ouro + R.renda*(P.curando(l) ? R.recuo.renda : 1)); }); fato('sino', { n:lv }); if (lv >= R.levas && P.lados[0].chefe) duelo(); if (lv === R.noite) fato('noite', {}); } }
    else { P.lados.forEach((S, l) => { S.ouro = Math.min(R.teto, S.ouro + R.renda/12*dt*(R.freio && P.vida(l) < P.vida(1 - l) - 10 ? 1 + R.freio : 1)); });   /* freio: quem está mais de 10 pontos atrás no portão enche a moeda um pouco mais rápido */ const lv = Math.floor(P.t/R.sino_t + 1e-6); if (lv > P.leva) { P.leva = lv; if (lv === R.noite) fato('noite', {}); } }   // sem sino: a moeda enche sem parar; "leva" só conta o tempo (12 s cada), para o entardecer e para a medição
    for (const l of [0, 1]) { const S = P.lados[l]; while (S.fila.length && S.fila[0].em <= P.t || S.fila.some(x => x.em <= P.t)) { const i = S.fila.findIndex(x => x.em <= P.t), x = S.fila.splice(i, 1)[0]; nasce(l, x.k, x.tri, x.slot); } }
    P.bichos = P.bichos.filter(b => !b.saiu); for (const l of [0, 1]) if (P.curando(l)) P.lados[l].vr = Math.min(P.lados[l].teto, P.lados[l].vr + R.recuo.cura*dt);
    if (R.poderes) { for (const S of P.lados) S.carga = Math.min(R.guarda, S.carga + dt/R.carga); for (const v of P.vindo) if (!v.dito) { v.dito = true; fato('poder', { l:v.l, k:v.k, tri:v.tri, em:v.id }); } for (const v of P.vindo) if (v.em <= P.t + 1e-6) cai(v); P.vindo = P.vindo.filter(v => v.em > P.t + 1e-6); }
    // quem está na frente de quem, por trilha
    const T = [[[], []], [[], []]]; for (const b of P.bichos) if (vivo(b)) T[b.tri][b.l].push(b);
    for (const tri of T) for (const l of [0, 1]) tri[l].sort((a, b) => b.p - a.p || a.id - b.id);
    const golpes = [];   // os golpes do mesmo instante valem juntos: ninguém ganha por ser o lado de cima da lista
    for (const b of P.bichos) { b.q = b.p; b.alvo_ok = alvejavel(b); }   // e todos olham para o mesmo instante: sem isto o lado que andava depois ganhava 55%
    for (const tri of T) for (const l of [0, 1]) for (let i = 0; i < tri[l].length; i++) { const b = tri[l][i], F = B[b.k], outros = b.rei === 'vao' ? T[0][1 - l].concat(T[1][1 - l]) : tri[1 - l].concat((tri === T[0] ? T[1] : T[0])[1 - l].filter(o => o.rei === 'vao')); b.doi = Math.max(0, b.doi - dt);
      if (b.sopro > 0) { b.sopro -= dt; b.p = Math.max(0, b.p - b.forca*dt); }
      if (b.tonto > 0 && b.st !== 'terra') { b.tonto = Math.max(0, b.tonto - dt); continue; }
      b.t += dt; if (b.some > 0) b.some = Math.max(0, b.some - dt); if (b.furia > 0) b.furia = Math.max(0, b.furia - dt); if (b.foge > 0) b.foge = Math.max(0, b.foge - dt); if (b.raiva > 0) b.raiva = Math.max(0, b.raiva - dt);
      if (b.st === 'caido') { if (b.t >= F.volta.dura) { b.st = 'ergue'; b.t = 0; } continue; } if (b.st === 'ergue') { if (b.t >= F.volta.ergue) { b.st = 'anda'; b.t = 0; b.hp = b.max*F.volta.vida; } continue; }
      const fur = F.furia && b.hp < b.max*F.furia.abaixo, forca = FORCA[l].golpe*(fur ? F.furia.golpe : 1)*(b.raiva > 0 ? RAIVA : 1)*(b.furia > 0 ? R.furia.golpe : 1);
      // ninguém passa por um rival na mesma trilha: nem sumido, nem por baixo da terra, nem por cima de quem caiu e vai levantar. É até aqui que ele pode ir
      let muro = L - VAO - MURO; for (const o of outros) muro = Math.min(muro, L - o.q - MURO);
      if (b.volta) { b.st = 'anda'; b.p -= F.passo*dt; if (b.p <= (P.lados[l].portao > 0 ? 0 : VAO)) { const S = P.lados[l]; b.volta = false; if (S.portao > 0) { S.vr = b.hp/b.max; S.onde = 'casa'; S.rei = null; b.saiu = true; fato('casa', { id:b.id, l }); } else { b.p = VAO; b.rei = S.onde = 'vao'; } } continue; }
      if (b.st === 'cava') { if (b.t >= F.cava.abre) { b.st = 'terra'; b.t = 0; b.de = b.p; const a = outros.find(o => o.alvo_ok && L - o.q > b.p - 20); b.ate = Math.max(b.p, Math.min(L - 150, b.p + F.cava.max, a ? L - a.q - F.cava.antes : b.p + 160)); }   /* sai de surpresa na cara do primeiro rival, nunca atrás dele */ continue; }
      if (b.st === 'terra') { const q = Math.max(b.p, Math.min(b.ate, muro, b.p + F.passo*F.cava.vel*dt)), preso = q <= b.p; b.p = q; if (b.p >= b.ate || preso) { b.st = 'sai'; b.t = 0; b.bateu = false; fato('sai', { id:b.id }); } continue; }
      if (b.st === 'sai') { if (!b.bateu && b.t >= .15) { b.bateu = true; for (const o of outros) if (o.alvo_ok && Math.abs(L - o.q - b.p) <= F.cava.raio) golpes.push([o, F.cava.dano*(larg(o) ? F.cava.forte : 1), b, F.cava.tonto*(larg(o) ? .4 : 1)]); } if (b.t >= F.cava.sai) { b.st = 'anda'; b.t = 0; } continue; }
      if (b.st === 'cura') { if (!b.feito && b.t >= F.cura.gesto) { b.feito = true; const os = tri[l].filter(o => o !== b && o.hp < o.max && alvejavel(o) && Math.abs(o.p - b.p) <= F.cura.raio); for (const o of os) { const v = Math.min(o.max - o.hp, o.max*F.cura.parte); o.hp += v; } if (os.length) fato('cura', { id:b.id, ids:os.map(o => o.id) }); } if (b.t >= F.cura.dura) { b.st = 'anda'; b.t = 0; b.espera = F.cura.espera; } continue; }
      if (F.cura && (b.espera -= dt) <= 0) { if (tri[l].some(o => o !== b && o.hp < o.max*.85 && alvejavel(o) && Math.abs(o.p - b.p) <= F.cura.raio) && b.p < L - 40) { b.st = 'cura'; b.t = 0; b.feito = false; continue; } b.espera = .3; }
      if (b.foge > 0) { b.st = 'anda'; b.p = Math.max(0, b.p - F.passo*F.rabo.vel*dt); continue; }
      // o inimigo mais perto pela frente (ou encostado)
      let a = null, da = 1e9; if (!(b.some > 0)) for (const o of outros) { if (!o.alvo_ok) continue; const d = L - o.q - b.p; if (d > -40 && d < da) { da = d; a = o; } } else for (const o of outros) { const d = L - o.q - b.p; if (o.alvo_ok && d > -40 && d < da) da = d; }
      if (F.some && !b.sumiu && da < F.some.perto && da > 0 && b.st === 'anda') { b.sumiu = true; b.some = F.some.dura; fato('some', { id:b.id }); a = null; }
      if (F.cava && !b.cavou && a && B[a.k].tipo !== F.cava.trava && da < F.cava.perto && da > 90 && b.st === 'anda') { b.cavou = true; b.st = 'cava'; b.t = 0; fato('cava', { id:b.id }); continue; }
      const noPortao = b.p >= L - F.alc + 8 && !outros.length, alcanca = a && da <= F.alc + (larg(a) ? 8 : 0);
      if (b.some > 0 ? false : alcanca || noPortao) { const tipo = alcanca ? a.id : -1; if (b.st !== 'bate') { b.st = 'bate'; b.t = 0; b.n = 0; b.alvo = tipo; } b.alvo = tipo;
        if (b.t >= F.golpe[3] + b.n*F.golpe[2]) { b.n++; if (alcanca) { golpes.push([a, F.golpe[0]*forca*bom(F, a), b, F.prende && !a.preso ? F.prende : 0, F.empurra, F.prende]); if (F.varre) for (const o of outros) if (o !== a && o.alvo_ok && Math.abs(L - o.q - b.p) <= F.alc + F.varre) golpes.push([o, F.golpe[0]*forca*(F.varreK || 1)*bom(F, o), b, 0, F.empurra]); } else golpes.push([null, F.golpe[1]*forca, b, 0]); }
        if (!alcanca) { b.flecha = (b.flecha || 0) + dt; if (b.flecha >= R.povo[1]) { b.flecha = 0; golpes.push([b, b.max*R.povo[0], null, 0]); fato('flecha', { id:b.id }); } }
        continue; }
      if (b.st === 'bate') { b.st = 'anda'; b.t = 0; }
      // andar: não passa por cima do aliado que está na frente no mesmo lado da trilha
      let lim = L; for (let j = 0; j < i; j++) { const o = tri[l][j]; if (['terra', 'caido', 'ergue'].includes(o.st) || o.some > 0 || b.some > 0 || b.foge > 0 || o.foge > 0) continue; if (o.rei || b.rei) continue; if (larg(o) || larg(b) || o.slot === b.slot) { const e = larg(o) && larg(b) ? 50 : larg(o) || larg(b) ? 34 : 30; if (o.p > b.p) lim = Math.min(lim, o.p - e); } }
      if (a) lim = Math.min(lim, L - a.q - F.alc + 4);   // encosta e para
      if (b.rei === 'vao') { b.parado = true; continue; } const alvo = Math.min(lim, muro, b.p + F.passo*(b.some > 0 ? F.some.vel : fur ? F.furia.passo : 1)*dt); b.parado = alvo <= b.p + .01; if (alvo > b.p) b.p = alvo; }
    for (const [o, d, b, tonto, empurra, prende] of golpes) { if (o) { if (!alvejavel(o)) continue; fere(o, d, b); if (empurra && !larg(o) && o.st !== 'cava') o.p = Math.max(0, o.p - empurra); if (prende) o.preso = true; if (tonto && alvejavel(o)) { o.tonto = tonto; if (o.st === 'bate' || o.st === 'cura') { o.st = 'anda'; o.t = 0; } } if (b) fato('golpe', { id:b.id, em:o.id }); } else { bateu(1 - b.l, d, b.rei ? 1 : undefined); fato('portao', { id:b.id, l:1 - b.l }); } }
    for (const b of P.bichos) if (!vivo(b)) b.t += dt; if (P.bichos.some(b => !vivo(b) && b.t > 2.4)) P.bichos = P.bichos.filter(b => vivo(b) || b.t <= 2.4);
    if (R.meio) { let v = 0; for (const b of P.bichos) if (vivo(b) && Math.abs(b.p - L/2) < 130) v |= 1 << b.l; if (v === 1) P.dono = 0; else if (v === 2) P.dono = 1; if (P.dono != null) bateu(1 - P.dono, R.meio*dt); }
    for (const l of [0, 1]) for (const b of T[0][l].concat(T[1][l])) P.lados[l].perto = Math.max(P.lados[l].perto, b.p);
    if (Math.abs(P.t*2 - Math.round(P.t*2)) < 1e-6) P.hist.push(P.vida(0) - P.vida(1));
    // o portão caiu e o chefão ainda está em casa: ele sai. fim: chefão derrubado. Os dois no mesmo instante: vale o portão, depois quem causou mais baixas; empatou, empate mesmo
    const [a, z] = P.lados, caido = S => S.chefe ? S.rei ? S.rei.st === 'morre' : false : S.portao <= 0;
    for (const l of [0, 1]) { const S = P.lados[l]; if (S.portao <= 0 && S.onde === 'fora' && !S.rei.volta && !P.duelo) { S.rei.volta = true; fato('volta', { id:S.rei.id, l }); } if (S.portao <= 0 && S.chefe && !S.rei) { S.plano = S.plano.filter(x => x.k !== 'chefe'); sai(l, 1, 'vao'); } }
    const A = caido(a), Z = caido(z); if (A || Z || !a.chefe && P.t >= R.levas*R.sino_t || P.t > R.maximo) { const x = A !== Z ? (Z ? 1 : -1) : Math.round(a.portao) - Math.round(z.portao) || z.caiu - a.caiu; P.fim = { v:x > 0 ? 0 : x < 0 ? 1 : -1, porque:A && Z ? 'os dois' : P.duelo ? 'duelo' : A || Z ? (a.chefe ? 'chefão' : 'portão') : 'tempo', t:P.t }; fato('fim', P.fim); } };
  return P; }
raiz.Regra = { Partida, PODER, BICHO, CHEFE, vence, REGRA, TIQUE, L };
})(typeof globalThis !== 'undefined' ? globalThis : window);
