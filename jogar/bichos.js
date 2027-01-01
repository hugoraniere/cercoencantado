// Bichos novos (frentes/campanha-fases/BICHOS.md). Cada um tem a sua chave: quem está em LIBERADOS entra no jogo de todo mundo; os outros só aparecem no teste.
// ?bichos=1: todos, com as 30 fases da Campanha nova. ?bichos=tatu,bode: esses mais os liberados, no jogo de hoje (é como fica se entrarem em LIBERADOS).
// No teste, as 30 fases ficam abertas e o que se ganha ou gasta vai para uma cópia do salvamento (o progresso de verdade não é tocado).
// Desenho: uma figura por versão (assets/bichos/<lugar>.webp, feito por frentes/campanha-fases/bichos/atlas.py); o movimento é por código.
// O sapo usa os poderes que já existem no jogo, só com o desenho novo.
const Bichos = (() => {
const LIBERADOS = ['aranha', 'sapo', 'corposeco', 'lobisomem', 'calango', 'ipupiara', 'capelobo', 'caipora'];   // para ligar um bicho: ponha o nome dele aqui e em QUEM_VEM, e mude o estado dele no elenco.json para no_jogo
// ---- quem vem em cada mapa (docs/elenco-por-cenario.md): é o ÚNICO lugar que decide isso. Ondas, fases, modos, prévia, estreia, chefão e quem o Curupira chama saem daqui ----
// Para pôr um monstro novo, acrescente uma linha em `vem` do mapa dele. Campos:
//   onda: em qual ele estreia (0 é a 1ª), sempre com a apresentação; parte: que parte da vida da onda é dele; max: quantos cabem por onda; cada: só vem a cada tantas ondas depois da estreia
//   preco: quanto um custa da vida da onda, comparado com o comum (conta o truque: quem levanta ou se divide custa mais que a própria vida)
// Papéis: comum (a maioria), bando (rápido, em grupos de três) e especial (tem truque: no máximo 1 a cada 5 monstros e 2 tipos por onda).
// orca: vida da onda em monstros comuns = [1ª onda, quanto cresce por onda, teto, quanto esse crescimento acelera]. A dificuldade do mapa se ajusta aqui, sem mexer no monstro
// duro (se tiver): [a partir de que onda, quanto de vida a mais por onda]. Segura o mapa nas ondas altas, quando a quantidade já bateu em TETO_ONDA
// ninho (se tiver): parte da vida da onda na regra Enxame; menor onde o bando se divide. ninhoVida (se tiver): vida de cada bicho nessa regra, [nas fases, nos desafios]; o desafio pode cair para quem está começando
const QUEM_VEM = {
  campo:{ comum:'mapinguari', preco:.95, chefe:'curupira', orca:[6, 2, 110, .45], duro:[7, .18], ninho:.55, ninhoVida:[.6, .8], vem:[
    { k:'aranha', papel:'bando', onda:2, parte:.36, preco:.75 },
    { k:'capelobo', papel:'especial', onda:5, parte:.22, max:6, preco:1.1 },
    { k:'caipora', papel:'especial', onda:6, parte:.05, max:1, preco:2 } ] },   // cura quem está em volta, no lugar do curandeiro. Depois: matinta (trava a torre, max 1, cada 3)
  pantano:{ comum:'corposeco', preco:1, chefe:'boitata', orca:[3.4, 2.5, 120, .22], duro:[10, .25], vem:[
    { k:'sapo', papel:'bando', onda:2, parte:.36, preco:.55 },
    { k:'ipupiara', papel:'especial', onda:5, parte:.22, max:7, preco:1 } ] },
  sertao:{ comum:'lobisomem', preco:.85, chefe:'mula', orca:[6, 3.3, 130, .6], duro:[8, .3], vem:[
    { k:'calango', papel:'bando', onda:2, parte:.36, preco:.55 },
    { k:'saci', papel:'especial', onda:5, parte:.2, max:6, preco:.8 } ] } };
const CARA = { bando:[1, 1.5, .6], especial:[1, 0, 1.3] };   // as ondas se alternam: misturada, cheia de bando (sem especial) e com mais especiais
const MAIS_NOITE = 1.35, NINHO = i => (daqui0().ninho || .8)*Math.min(1, .45 + .15*i), TETO_ONDA = 75;   // bando a mais de noite; a regra Enxame usa esta parte da vida da onda, só com o bando (menos nas primeiras, quando há poucas torres); quantos monstros cabem numa onda
const daqui0 = () => QUEM_VEM[J.MAPA], bandoDe = m => QUEM_VEM[m].vem.find(x => x.papel === 'bando').k, vemEm = m => [QUEM_VEM[m].comum, ...QUEM_VEM[m].vem.map(x => x.k)];
const CHAVES = ['aranha', 'sapo', 'calango', 'lobisomem', 'corposeco', 'ipupiara', 'capelobo', 'caipora', 'carcara', 'tatu', 'bode', 'jacare', 'rasga', 'queixada'];
const Q = new URLSearchParams(location.search), PEDE = Q.get('bichos'), PEDIDOS = PEDE === '1' ? CHAVES : (PEDE || '').split(',').filter(k => CHAVES.includes(k));
const TESTE = PEDIDOS.length > 0, CAMPANHA = PEDE === '1', LIVRES = new Set([...LIBERADOS, ...PEDIDOS]), livre = kind => LIVRES.has(kind === 'filhote' ? 'aranha' : kind);   // CAMPANHA: as listas de monstros por fase são as novas
const MAPA_DE = { sertao:'campo', pantano:'pantano', floresta:'campo' }, LUGARES = ['sertao', 'pantano', 'floresta'];
if (TESTE && !Q.get('mapa')) { const u = new URL(location.href); u.searchParams.set('mapa', 'campo'); history.replaceState(null, '', u); }
const cl = k => Math.max(0, Math.min(1, k));
// recorte de cada versão no atlas: [x, y, largura, altura, largura no mundo, altura no mundo]
const REC = {calango:[[0,0,175,115,75.9,49.9],[181,0,189,144,82.0,62.5],[376,0,210,160,91.1,69.4]],carcara:[[0,166,155,143,67.2,62.0],[161,166,216,191,94.1,83.2],[383,166,224,204,97.5,88.8]],tatu:[[0,376,171,108,74.3,46.9],[177,376,205,151,89.1,65.6],[388,376,248,160,107.7,69.5]],bode:[[0,542,135,138,58.5,59.8],[141,542,182,166,78.9,72.0],[329,542,202,222,87.7,96.4]],sapo:[[0,0,130,97,56.3,42.0],[136,0,155,166,67.6,72.4],[297,0,188,151,81.7,65.6]],jacare:[[0,172,182,92,79.2,40.0],[188,172,219,174,95.0,75.5],[413,172,264,161,114.9,70.0]],jabuti:[[0,352,156,106,67.7,46.0],[162,352,187,171,81.3,74.3],[355,352,226,179,98.2,77.8]],rasga:[[0,537,171,153,74.4,66.6],[177,537,179,160,77.6,69.4],[362,537,216,212,93.8,92.0]],queixada:[[0,0,145,120,63.2,52.3],[151,0,174,135,75.8,58.8],[331,0,211,178,91.6,77.3]]};
const DE = {}; for (const [l, ks] of [['sertao', ['calango', 'carcara', 'tatu', 'bode']], ['pantano', ['sapo', 'jacare', 'jabuti', 'rasga']], ['floresta', ['queixada']]]) for (const k of ks) DE[k] = l;
// voo: altura do chão; f: passos por ciclo; pula e gira: o gingado
const JEITO = { calango:{ f:2, pula:3, gira:.05 }, tatu:{ f:2.2, pula:2.5, gira:.05 }, bode:{ f:1.6, pula:5, gira:.07 }, queixada:{ f:2, pula:5, gira:.08 }, jacare:{ f:1.3, pula:1.5, gira:.035 }, jabuti:{ f:1.2, pula:2, gira:.04 },
  sapo:{}, carcara:{ voo:40 }, rasga:{ voo:40 } };
const ARRANCA = new Set(['calango', 'bode', 'queixada']), CHANCE_V = [.12, .25, .4];   // arrancada: um sorteio por segundo, pela versão
const FICHA = {   // vida, passo, ouro e golpe no portão, comparados com o troll
  // calango: preco = quanto cada um gasta da vida da onda (vida menor que o preço: não vêm mais deles para compensar); gap = espaço dentro do bando. Medido no robô da fase 2 (o bando fica como os trolls de hoje)
  calango:{ hp:.66, preco:1, gap:1, speed:1, gold:1, golpe:[4, 1.2], nome:'Calango', pl:'calangos', el:{ gelo:1.6 }, intro:['Calangos!', 'Vêm em bando e às vezes arrancam correndo.'] },
  carcara:{ hp:.5, speed:1.35, gold:.6, voa:true, golpe:[3, .9], nome:'Carcará', pl:'carcarás', el:{ mira:1.6, balista:1.6, mago:.8 }, intro:['Carcará!', 'Voa por cima da estrada. A mira do arqueiro o derruba.'] },
  tatu:{ hp:1.7, speed:.8, gold:1.35, golpe:[6, 1.4], nome:'Tatu', pl:'tatus', el:{ alqui:1.6, mira:.6, balista:.6 }, intro:['Tatu!', 'Lento, de casco forte: a flecha escorrega no casco. O veneno passa.'] },
  bode:{ hp:1.4, speed:1, gold:1.2, golpe:[9, 1.4], nome:'Bode', pl:'bodes', el:{ gelo:1.6, fogo:.6 }, intro:['Bode!', 'Bate forte no portão e às vezes arranca. O frio o segura.'] },
  jacare:{ hp:1.9, speed:.7, gold:1.4, golpe:[8, 1.5], nome:'Jacaré', pl:'jacarés', el:{ alqui:1.6, mira:.6, balista:.6 }, intro:['Jacaré!', 'Pesado: a flecha não fura o couro. O veneno passa.'] },
  rasga:{ hp:.6, speed:1.1, gold:.75, voa:true, golpe:[3, .9], nome:'Rasga-mortalha', pl:'rasga-mortalhas', el:{ mago:1.6, druida:.6 }, intro:['Rasga-mortalha!', 'Voa por cima do brejo. O tiro de pólvora a derruba.'] },
  queixada:{ hp:.72, preco:.6, speed:1.35, gold:.55, golpe:[4, .9], nome:'Queixada', pl:'queixadas', el:{ gelo:1.6 }, intro:['Queixadas!', 'Vêm em bando e às vezes arrancam. O frio as segura.'] } };
// aranha com os filhotes nas costas: todos os números de dificuldade dela, só aqui. Vida, passo e ouro comparados com o troll; golpe: dano no portão (o tempo do bote é o da animação); onda: a partir de qual aparece nas fases da Campanha nova (0 é a 1ª). Quantas vêm por onda está em QUEM_VEM
// filhote: um tipo por nível da mãe (1, 2 e 3): quantos caem, vida, passo e tamanho de cada um. Golpe do filhote: dano e segundos (o jogo multiplica o dano por 1,4 no nível 2 e 1,8 no 3)
const ARANHA = { hp:.42, speed:1.75, gold:.5, golpe:4, onda:2, golpeF:[.6, .6],
  filhote:[{ qtd:3, hp:.11, speed:2.1, tam:1 }, { qtd:3, hp:.12, speed:2.2, tam:1.25 }, { qtd:2, hp:.19, speed:1.75, tam:1.6 }] };
// fase do Ninho (só o bicho do bando): quanto da vida da onda vira bicho. Pântano 0,8: só sapos em dobro era bem mais difícil que os sapos com cabeças-de-cuia de hoje. Floresta 1,2: só queixadas era bem mais fácil que o ninho de aranhas de hoje
const ENXAME_PESO = { pantano:.8, floresta:1.2 };
// em que fase do capítulo (1 a 10) chega cada versão; peso: quanto da onda é dele; max: quantos cabem por onda
const ELENCO = {
  sertao:{ calango:{ v:[1, 5, 9], peso:1.8 }, tatu:{ v:[4, 8, 10], peso:.35, max:5 }, carcara:{ v:[6, 9, 10], peso:.35, max:6 }, bode:{ v:[8, 9, 10], peso:.4, max:6 } },
  pantano:{ corposeco:{ v:[1], peso:1 }, sapo:{ v:[2, 7, 9], peso:.8 }, ipupiara:{ v:[3], peso:.5, max:6 }, jacare:{ v:[6, 8, 10], peso:.35, max:5 }, rasga:{ v:[9, 9, 10], peso:.4, max:6 } },
  floresta:{ capelobo:{ v:[1], peso:1 }, queixada:{ v:[2, 6, 9], peso:.8 } } };
const BANDO = { sertao:'calango', pantano:'sapo', floresta:'queixada' }, EMBANDO = new Set(['aranha', 'calango', 'sapo', 'queixada', 'saci']);
const daqui = l => MAPA_DE[l] === J.MAPA || l === J.MAPA;   // o lugar é jogado neste mapa?
const lugarDe = n => LUGARES[(Math.ceil(n/10) - 1) % 3], ultima = 30;
const IMG = {};
let teia = false; const NOVA = new Set(['aranha', 'filhote']), nova = kind => teia && NOVA.has(kind);   // aranha dos filhotes nas costas (aranha.js): no teste, toma o lugar da antiga
const tem = kind => livre(kind) && (!!IMG[DE[kind]] || nova(kind) || kind === 'sapo' && substitui('sapo') || kind === 'calango' && cal);
let J = null, F = null;   // J: tabelas do jogo, entregues por registra(); F: os monstros do folclore deste mapa (folclore.js no pântano, capelobo.js no campo)

// monta a onda i do mapa: gasta a vida da onda (QUEM_VEM) com o comum, o bando e os especiais. ninho: a regra Enxame; nivel: sorteia a versão (1 a 3); vida: quanto o mapa engorda cada um
function monta(i, { gap, noite, ninho, nivel, vida }) { const Q = daqui0(), [b0, b1, teto, b2 = 0] = Q.orca, B = Math.min(teto, b0 + b1*i + b2*i*i), L = [], G = [], m = i % 3; let resta = B;
  const custo = (k, preco, t = 1) => preco*(J.TIER[k].hp[t - 1] || 1)*vida(k), poe = (g, x, gp) => { const t = nivel(x.k), c = custo(x.k, x.preco, t); g.push({ kind:x.k, tier:t, gap:gp }); resta -= c; return c; };
  const bando = Q.vem.filter(x => x.papel === 'bando' && (ninho || i >= x.onda)), esp = ninho ? [] : Q.vem.filter(x => x.papel === 'especial' && i >= x.onda && (i === x.onda || CARA.especial[m] > 0 && (i - x.onda) % (x.cada || 1) === 0));
  for (const x of bando) { let b = ninho ? B*NINHO(i) : B*x.parte*CARA.bando[m]*(noite ? MAIS_NOITE : 1); const todos = []; while (b > 0 && todos.length < (ninho ? 45 : 30)) b -= poe(todos, x, .5);
    for (let j = 0; j < todos.length; j += 3) { const g = todos.slice(j, j + 3); g[g.length - 1].gap = 1; G.push(g); } }
  if (ninho) return G.flat();
  // especiais: a parte deles, mas nunca mais de 1 a cada 5 monstros (conta os comuns que ainda vão entrar) nem mais de dois tipos
  const nB = G.reduce((a, g) => a + g.length, 0), cabem = Math.max(1, Math.floor((nB + resta/custo(Q.comum, Q.preco))/6)); let ja = 0;
  const vez = new Map(esp.map(x => [x, Math.random()])), tipos = esp.sort((a, b) => (b.onda === i) - (a.onda === i) || vez.get(a) - vez.get(b)).slice(0, 2);   // sorteia antes de ordenar: cada navegador compara numa ordem, e a mesma semente tem de dar a mesma onda em todos
  tipos.forEach((x, j) => { let b = B*x.parte*(CARA.especial[m] || 1), n = 0; const vaga = j < tipos.length - 1 ? cabem - Math.min(tipos[j + 1].max || 99, Math.floor(cabem/2)) : cabem - ja; while ((b > 0 || !n) && n < Math.min(x.max || 99, vaga)) { const g = []; b -= poe(g, x, .7); G.push(g); n++; ja++; } });
  const n = Math.max(3, Math.min(TETO_ONDA - nB - ja, Math.round(resta/custo(Q.comum, Q.preco)))); for (let j = 0; j < n; j++) L.push({ kind:Q.comum, gap });
  for (const g of G) L.splice(1 + Math.floor(Math.random()*L.length), 0, g);   // cada grupo entra inteiro num ponto da fila; o primeiro da onda é sempre um comum
  return L.flat(); }
const duro = i => { const [a, q] = daqui0().duro || [0, 0]; return 1 + q*Math.max(0, i - a); };
const vidaNinho = des => { const v = daqui0().ninhoVida; return v && des && PROG.regra('enxame') ? v[des.fase ? 0 : 1] : 1; };   // des: a fase ou o desafio de agora (S.desafioD)
const listaMuda = () => true;   // computador.js pergunta: a gaveta conta quem vem mesmo na onda (waveList)
const estreiaDe = i => (daqui0().vem.find(x => x.onda === i) || {}).k || null;   // quem estreia nesta onda (0 é a 1ª)
const chama = j => { const V = daqui0().vem.filter(x => x.max !== 1); return V[j % V.length].k; };   // quem o Curupira chama: os deste mapa
// monstros com arquivo próprio (window.NOVATOS): ficha, desenho e poder ficam lá
const novatos = () => Object.keys(NOVATOS).filter(k => livre(k) && NOVATOS[k].MAPA === J.MAPA);
// tranco do golpe (31/12): junto com o clarão, o corpo tomba para trás com os pés no chão (de frente e de costas, amassa) e volta passando um pouco do ponto. Embrulha o corpoMonstro, então o clarão acompanha. Fica de fora: quem voa, congelado, no ar, tremendo de raio, envenenado e a morte
// dura: segundos de relógio (como o clarão); tomba: inclinação no auge; amassa: quanto encolhe de frente e de costas; chefão pesa mais e mexe menos
const TRANCO = { dura:.32, tomba:.3, amassa:.09, chefe:.85, folga:1.2, minimo:.3 };   // os pés não saem do lugar: o corpo tomba de lado ou amassa de frente e de costas. Tiro atrás de tiro (menos de "folga" s entre os clarões) tomba menos, até "minimo": não vira tremedeira
const RESPIRA = { quanto:0, ritmo:3.4 };   // parado na porta: quanto da altura o corpo sobe e desce (0 = desligado) e o ritmo
// andar de frente e de costas (31/12): o tronco balança de um lado para o outro no ritmo do passo, com os pés no chão, para não parecer que desliza. Por bicho: [quanto tomba, comprimento do passo no mapa]. De lado não mexe
const BALANCO = {};   // vazio: a 1ª tentativa (capelobo, caipora, corpo-seco pelo comprimento do passo) foi reprovada, o balanço não casava com as pernas. Para valer, a fase tem que vir do passo de cada boneco
const TRANCO_M = typeof DOMMatrix === 'undefined' ? null : new DOMMatrix(), TRANCO_EM_PE = new Set(['walk', 'atk', 'cast']);   // uma matriz só, reusada: nada é criado por monstro por quadro
let trancoLigado = false;   // outros embrulham o corpoMonstro depois (foguetorio.js): a trava fica aqui, não na função
function ligaTranco() { if (!TRANCO_M || typeof corpoMonstro !== 'function' || trancoLigado) return; trancoLigado = true; const corpo0 = corpoMonstro;
  corpoMonstro = (tr, g) => { const K = J.KIND[tr.kind];
    if (soSombra || !TRANCO_EM_PE.has(tr.state) || tr.gelo > 0 || tr.fora || S.mode === 'lost' || K.voa) return corpo0(tr, g);
    const u = tr.claroT == null ? 1 : (S.time - tr.claroT)/(TRANCO.dura*S.speed), bate = u > 0 && u < 1 && tr.state === 'walk' && !(tr.fogP && S.time - tr.fogP.t0 < tr.fogP.dur) && !(tr.treme > S.time) && !(tr.venT > 0);   // envenenado leva dano a cada meio segundo: sem tranco, senão fica dando soluço
    const folego = RESPIRA.quanto && tr.state === 'atk' ? RESPIRA.quanto*Math.sin(S.time/(S.speed || 1)*RESPIRA.ritmo + tr.d) : 0;   // na porta o corpo respira: sobe e desce um nada, com os pés no chão
    const B = tr.state === 'walk' ? BALANCO[tr.kind] : null;
    if (!bate && !folego && !B) return corpo0(tr, g);
    let e = 0, f = 0, tomba = 0;
    if (bate || B) { if (!(Math.abs(tr.d - tr.rumoD) < 6)) { const a = at(Math.max(0, tr.d - 3)), b = at(tr.d + 3), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; tr.rumoD = tr.d; tr.rumoX = (b[0] - a[0])/n; tr.rumoY = (b[1] - a[1])/n; }   // o rumo é refeito a cada 6 pontos de estrada, não a cada quadro
      if (B) tomba = B[0]*Math.abs(tr.rumoY)**2*Math.sin(tr.d/B[1]*Math.PI);
      if (bate) { if (tr.trancoT !== tr.claroT) { tr.trancoK = tr.trancoT == null ? 1 : Math.max(TRANCO.minimo, Math.min(1, (tr.claroT - tr.trancoT)/(TRANCO.folga*S.speed))); tr.trancoT = tr.claroT; }
        e = 2.6*Math.exp(-4*u)*Math.sin(u*Math.PI*1.6)*tr.trancoK*(K.chefe ? TRANCO.chefe : 1); f = Math.abs(tr.rumoY)*e; tomba += tr.rumoX*TRANCO.tomba*e*Math.min(1, 80/hgt(tr)); } }
    if (!tomba && !f && !folego) return corpo0(tr, g);
    const p = tr.state === 'atk' ? onde(tr) : posDes(tr), x = p[0], y = p[1], W = WT, a0 = W.a, b0 = W.b, c0 = W.c, d0 = W.d, e0 = W.e, f0 = W.f, M = TRANCO_M;
    M.a = 1 + .5*TRANCO.amassa*f - .5*folego; M.c = tomba; M.d = 1 - TRANCO.amassa*f + folego;
    W.translateSelf(x, y).multiplySelf(M).translateSelf(-x, -y);
    try { corpo0(tr, g); } finally { W.a = a0; W.b = b0; W.c = c0; W.d = d0; W.e = e0; W.f = f0; } }; }
function registra(jogo) { J = jogo; const { KIND, TIER, GATE, NOMES, PLURAL, ELEM, INTRO, MAPA } = J; for (const k of novatos()) NOVATOS[k].registra(J); ligaTranco();
  for (const k in DE) { if (!livre(k) || !daqui(DE[k])) continue; const F = FICHA[k], R = REC[k], voo = JEITO[k].voo || 0, h = R[0][5] + voo;
    if (F) { KIND[k] = { hp:F.hp, speed:F.speed, h, gold:F.gold, voa:F.voa }; TIER[k] = { hp:[1, 1.5, 2.2], speed:[1, .9, .8] }; GATE.golpe[k] = F.golpe; NOMES[k] = F.nome; PLURAL[k] = F.pl; ELEM[k] = F.el; INTRO[k] = F.intro; }
    else { KIND[k].h = h; if (k === 'sapo') Object.assign(TIER[k], { hp:[1, 1.5, 2.2], speed:[1, .95, .9] }); }
    TIER[k].size = R.map(r => (r[5] + voo)/h); if (k === 'calango') { KIND[k].h = h*CAL.esc; TIER[k].size = CAL.barra; } }
  if (MAPA === 'sertao' && livre('calango')) {   // no mapa do Sertão o calango é o bando no lugar da aranha, com os mesmos números dela
    const A = KIND.aranha, F = FICHA.calango; KIND.calango = { hp:A.hp, speed:A.speed, gold:A.gold, h:REC.calango[0][5]*CAL.esc }; TIER.calango = { hp:TIER.aranha.hp, speed:TIER.aranha.speed, size:CAL.barra };
    GATE.golpe.calango = [GATE.golpe.aranha[0], F.golpe[1]]; NOMES.calango = F.nome; PLURAL.calango = F.pl; ELEM.calango = F.el; INTRO.calango = F.intro; }
  if (substitui('aranha')) { const { hp, speed, gold, filhote:F, golpeF } = ARANHA; Object.assign(KIND.aranha, { hp, speed, gold }); Object.assign(KIND.filhote, { hp:F[0].hp, speed:F[0].speed }); GATE.golpe.filhote = golpeF;
    TIER.filhote = { hp:F.map(f => f.hp/F[0].hp), speed:F.map(f => f.speed/F[0].speed), size:F.map(f => f.tam) };
    INTRO.aranha = ['Aranhas!', 'Rápidas, com os filhotes nas costas. Quando uma cai, eles descem e correm. O fogo as machuca muito.']; }
  if (MAPA === 'pantano' && livre('corposeco')) { KIND.corposeco.topo = 76; INTRO.corposeco = ['Corpo-seco!', 'Caiu? Toque nele e segure, ou ele volta. O fogo o vira em cinza.']; }
  if (MAPA === 'pantano' && livre('ipupiara')) { KIND.ipupiara = { hp:.8, speed:1.05, h:77, gold:.85 }; TIER.ipupiara = { hp:[1, 1.5, 2.2], speed:[1, .9, .8], size:[1, 1.25, 1.6] }; GATE.golpe.ipupiara = [6, 1.2]; NOMES.ipupiara = 'Ipupiara'; PLURAL.ipupiara = 'ipupiaras'; ELEM.ipupiara = { mago:1.6, alqui:.6 };
    INTRO.ipupiara = ['Ipupiara!', 'Mergulha na lagoa e sai do outro lado: as bolhas avisam onde. O tiro de pólvora o derruba.']; }
  if (MAPA === 'sertao' && livre('lobisomem')) { KIND.lobisomem = { hp:1, speed:1, h:75, topo:97, gold:1 }; TIER.lobisomem = { hp:[1, 1, 1], speed:[1, 1, 1], size:[1, 1, 1] }; GATE.golpe.lobisomem = [6, 1.3];   // mesmos números do troll, que ele substitui
    NOMES.lobisomem = 'Lobisomem'; PLURAL.lobisomem = 'lobisomens'; ELEM.lobisomem = { fogo:1.6 }; }
  if (MAPA === 'campo' && livre('capelobo')) { KIND.capelobo = { hp:1, speed:1, h:76, gold:1 }; TIER.capelobo = { hp:[1, 1.5, 2.2], speed:[1, .9, .8], size:[1, 1.25, 1.6] }; GATE.golpe.capelobo = [5, 1.3]; NOMES.capelobo = 'Capelobo'; PLURAL.capelobo = 'capelobos'; ELEM.capelobo = { druida:1.6, mira:.8 };
    INTRO.capelobo = ['Capelobo!', 'Cava e segue por baixo da terra. Ao sair, a barriga fica à mostra e leva dano dobrado.']; } }
const pasta = de => `assets/${de}/`;
// toma o lugar do desenho antigo no mapa em que vem: o antigo nem baixa
const substitui = kind => livre(kind) && (kind === 'aranha' || kind === 'filhote' ? J.MAPA === 'campo' : kind === 'sapo' && J.MAPA === 'pantano');
async function trazAranha() { if (!window.Aranha) await REDE.script('aranha.js?v=16');
  await Aranha.load(pasta('aranha'), J.MAPA === 'pantano'); const { KIND, TIER, GATE } = J;
  for (const k of NOVA) KIND[k].h = Aranha.ALTO[k];
  TIER.aranha.size = Aranha.TAM; GATE.golpe.aranha = [ARANHA.golpe, Aranha.BOTE.dura]; teia = true; }
const folha = (dir, l) => IMG[l] ? Promise.resolve() : new Promise((ok, no) => { const i = new Image(); i.onerror = () => no(i.src); i.src = `${dir}${l}.webp?v=2`; i.onload = () => { IMG[l] = i; ok(); }; });
async function trazSapo() { if (!window.Sapo) await REDE.script('sapo.js?v=6');
  await Promise.all([Sapo.load(pasta('sapo'), pasta('fx')), folha(pasta('bichos'), 'pantano')]);   // o desenho novo é só do nível 1: os níveis 2 e 3 vêm da folha do pântano
  const { KIND, TIER } = J, R = REC.sapo;
  KIND.sapo.h = Sapo.alt; SAPO.larg = 44*Sapo.ESC; TIER.sapo.size = [1, ...[R[1], R[2]].map(r => Math.max(1.1, r[5]/Sapo.alt))]; sap = true; }
async function trazCalango() { if (!window.Calango) await REDE.script('calango.js?v=10'); await Calango.load(pasta('calango')); cal = true; }
async function trazLobo() { if (!window.Lobisomem) await REDE.script('lobisomem.js?v=11'); await Lobisomem.load(pasta('lobisomem')); }   // o monstro comum do Sertão: vem com a partida
// a arte já chegou? Só a onda que traz o monstro espera
const chegou = (kind, tier) => NOVATOS[kind] ? NOVATOS[kind].pronto : kind === 'calango' ? !cal || Calango.tem(tier) : !substitui(kind) || (kind === 'sapo' ? sap : teia);
// pede a arte de um monstro (a onda atual e a seguinte: trazOnda, no index.html). Pedir de novo não baixa duas vezes
const PEDIDO = {}, umaVez = (n, f) => PEDIDO[n] || (PEDIDO[n] = Carga.pede(f));
function traz(kind, tier) { if (F && F.veio) F.veio(kind, tier); if (chegou(kind, tier)) return Promise.resolve();
  if (NOVATOS[kind]) return umaVez(kind, () => NOVATOS[kind].load(pasta(kind))); if (kind === 'calango') return umaVez(kind, () => Calango.mais(pasta('calango')));   // do calango: a fuga sem rabo, o chapéu e o gibão
  return kind === 'sapo' ? umaVez(kind, trazSapo) : umaVez('aranha', trazAranha); }
const resto = () => [...['sapo', 'aranha', 'calango', ...novatos()].map(k => traz(k, 3)), ...F?.veio ? [...F.KINDS || ['capelobo']].map(k => Carga.pede(async () => { while (!F.veio(k, 3)) await new Promise(ok => setTimeout(ok, 100)); })) : []];   // todos de uma vez, com os níveis maiores do folclore (testes e ferramentas; pacotes.mjs faz daqui a lista do que guardar)
// os monstros do folclore deste mapa. No pântano o arquivo traz dois: quem não está liberado fica como no jogo de hoje
async function trazFolc(dir) { const nome = J.MAPA === 'campo' ? 'Capelobo' : 'Folclore', arq = nome.toLowerCase(); if (!window[nome]) await REDE.script(`${arq}.js?v=16`);
  if (nome === 'Folclore' && typeof Reacoes === 'undefined') await REDE.script('reacoes.js?v=3');
  const M = window[nome]; await M.load(dir.replace('bichos/', arq + '/'), J.jogo);
  F = { ...M, tem:k => livre(k) && M.tem(k), veio:(k, t) => !livre(k) || M.veio(k, t), passo:(tr, dt, S) => livre(tr.kind) && M.passo(tr, dt, S) }; }
function load(dir, MAPA) { if (!LIVRES.size) return null;
  return Promise.all([(MAPA === 'campo' ? livre('capelobo') : MAPA === 'pantano' && (livre('corposeco') || livre('ipupiara'))) && trazFolc(dir), (MAPA === 'sertao' || MAPA === 'campo' && CAMPANHA) && livre('calango') && trazCalango(), MAPA === 'sertao' && livre('lobisomem') && trazLobo(), ...LUGARES.filter(l => daqui(l) && CHAVES.some(k => DE[k] === l && k !== 'calango' && livre(k) && !substitui(k))).map(l => folha(dir, l))]); }

// um monstro só, no nível 1, sem os vizinhos do mapa (a vila da partida online, no index.html). Quem chama não deixa a partida começar antes: a chegada da arte também acerta altura e golpe de alguns
async function sozinho(dir, kind) { if (kind === 'lobisomem') return trazLobo(); if (kind === 'calango' && !cal) await trazCalango();
  const folc = ['capelobo', 'corposeco', 'ipupiara'].includes(kind); if (folc && !F) await umaVez('folc', () => trazFolc(dir)); await traz(kind, 1); while (folc && !F.veio(kind, 1)) await new Promise(ok => setTimeout(ok, 100)); }

// ---- aranha com os filhotes nas costas ----
const FRENTE = { 3:[88, 56, 24], 2:[88, 40] }, LUGAR = { 3:[0, 1, 2], 2:[1, 2] };   // onde cada filhote pisa na estrada, à frente da mãe; de que lugar das costas sai (0 no alto, 1 e 2 dos lados)
const grande = tr => TIER_DE(tr) > 1.3;   // filhote grande: no portão fica só nas pistas de fora, com espaço para os dois
// Vagas dos filhotes no portão: três pistas (meio, um lado, outro lado), as de fora um pouco atrás, em três filas. Da 10ª em diante, nos vãos entre elas
const VAGAS = 9, PISTA = 20, FILA = 30, ATRAS = 14, VAO = 22, PORTA = 16;   // PORTA: quanto a primeira fila fica antes do ponto de parada
const ABRE = 70, PERTO = 240;   // em quantos pontos da estrada passa do meio para a pista; a que distância do portão escolhe a vaga
const BEIRA = 18, COLADO = 26, SOLTO = 31, FREIO = .35;   // irmãos: lado em que pousam e correm quando colados; distância que os abre e que os junta de novo; quanto o de trás anda mais devagar
const macio = k => { k = Math.max(0, Math.min(1, k)); return k*k*(3 - 2*k); };
const chega = (v, alvo, passo) => v < alvo ? Math.min(alvo, v + passo) : Math.max(alvo, v - passo);
const filaDe = n => n < VAGAS ? Math.floor(n/3) : 3;
function vagasUsadas(S) { const uso = new Set();
  for (const L of [S.trolls, S.extra]) for (const o of L) if (o.vaga && o.state !== 'die') uso.add(o.vaga.n);
  return uso; }
function ocupa(b, n) {
  let recuo, lado;
  if (n < VAGAS) { lado = [0, 1, -1][n % 3]; recuo = filaDe(n)*FILA + (lado ? ATRAS : 0); }
  else { const v = n - VAGAS; lado = v % 2 ? -.5 : .5; recuo = Math.floor(v/2) % 3*FILA + VAO; }
  const antes = b.vaga ? b.vaga.lado : lado*PISTA;
  b.vaga = { ...b.vaga, n, alvo:lado*PISTA, lado:antes, olha:.2 };   // lado vai até o alvo aos poucos
  b.stop = J.jogo.STOP - PORTA - recuo; }
function escolheVaga(b, S) { const uso = vagasUsadas(S); let n = 0; while (uso.has(n) || grande(b) && n < VAGAS && n % 3 === 0) n++; ocupa(b, n); }
// abriu lugar na fila da frente: quem está atrás avança uma fila, de preferência na mesma pista
function avanca(tr, S, dt) { const v = tr.vaga; v.lado = chega(v.lado, v.alvo, 60*dt);
  if (tr.state === 'atk' && S.escPortao > 0 && tr.d < tr.stop - J.jogo.ESC_RECUO - 1) { tr.state = 'walk'; tr.t = 0; }   // com o escudo, anda até o limite novo; sem ele, o próprio atk já faz isso
  if (v.n < 3 || (v.olha -= dt) > 0) return;
  v.olha = .2;
  const uso = vagasUsadas(S), fila = filaDe(v.n) - 1, pista = v.n % 3;
  const n = [pista, 0, 1, 2].filter(p => p || !grande(tr)).map(p => fila*3 + p).find(q => !uso.has(q));
  if (n != null) ocupa(tr, n); }
// de dois irmãos perto, quem é o da frente. A escolha fica guardada: cada um anda na sua vez do quadro, e medir de novo a cada vez faria os dois se acharem atrás
function daFrente(a, o) { const guarda = a.bando.lider ||= {}, i = a.bando.indexOf(a), j = a.bando.indexOf(o), par = Math.min(i, j) + '-' + Math.max(i, j);
  let l = guarda[par], outro = l === a ? o : a;
  if (!l || outro.d - l.d > 4) l = guarda[par] = a.d === o.d ? a.bando[Math.min(i, j)] : a.d > o.d ? a : o;
  return l; }
// colados (o Redemoinho junta todos na borda dele): cada irmão abre para o seu lado e o de trás anda um pouco mais devagar
function separa(tr, dt) { const b = tr.bando; if (!b) return; const tam = TIER_DE(tr), solto = SOLTO*tam; let perto = solto + 1, frente = 0;
  for (const o of b) { if (o === tr || o.state === 'die') continue;
    const d = Math.abs(o.d - tr.d); perto = Math.min(perto, d);
    if (d < solto && daFrente(tr, o) === o) frente = Math.max(frente, solto - d); }
  if (perto < COLADO*tam) tr.abre = true; else if (perto > solto) tr.abre = false;
  tr.aberto = chega(tr.aberto || 0, tr.abre ? 1 : 0, 3*dt);
  if (frente && tr.state === 'walk' && !(tr.preso > 0) && !(tr.vaga && tr.vaga.k > 0)) tr.d = Math.max(0, tr.d - Math.min(frente, tr.speed*J.jogo.velK(tr)*FREIO*dt)); }
// 0 no meio da estrada, 1 na pista da vaga; quem já entrou na pista fica nela ao avançar de fila. Se o portão caiu e ele passa por ali, volta ao meio.
// Muda aos poucos (dt); sem dt, vai direto: é o lugar onde ele nasce
function naPista(tr, dt) { const v = tr.vaga; if (!v) return 0;
  let entra = macio((tr.d - tr.stop + J.jogo.ESC_RECUO + ABRE)/ABRE);
  if (entra >= 1) v.dentro = true; else if (entra <= 0) v.dentro = false;
  if (v.dentro) entra = 1;
  const alvo = entra*(1 - macio((tr.d - tr.stop)/30));
  return v.k = dt ? chega(v.k || 0, alvo, 3*dt) : alvo; }
// onde o filhote pisa: o meio da estrada, mais a beira em que pousou (f: 1 na beira, 0 no meio), o lado de quem está colado e a pista da vaga. null: no meio mesmo
function pisa(tr, f, dt) { const { at } = J.jogo, d = tr.d, n = tr.nasce, k = naPista(tr, dt);
  const lado = (tr.vaga ? tr.vaga.lado*k : 0) + (tr.faixa || 0)*BEIRA*Math.max(0, macio(tr.aberto || 0) - f)*(1 - k);
  if (!lado && !f && !k) return null;
  let [x, y] = at(d);
  if (f) { x += n.lx*f*(1 - k); y += n.ly*f*(1 - k); }
  if (lado) { const p = at(d - 20), q = at(d + 20), dx = q[0] - p[0], dy = q[1] - p[1], h = Math.hypot(dx, dy) || 1; x -= dy/h*lado; y += dx/h*lado; }
  return [x, y]; }

// a aranha morreu: os filhotes do nível dela saltam das costas, um atrás do outro. false: vale a regra da aranha antiga
function ninhada(tr, S, cria) { if (!teia || tr.kind !== 'aranha') return false;
  const { at, ESC_RECUO, STOP } = J.jogo, [x, y] = tr.fora || at(tr.d), P = Aranha.costas(tr, x, y), esp = Aranha.espera(tr), a = tr.ang || 0, bando = [], nivel = tr.tier || 1, q = ARANHA.filhote[nivel - 1].qtd;
  for (let j = 0; j < q; j++) { const l = LUGAR[q][j], b = cria('filhote', 0, nivel), d = tr.d + FRENTE[q][j];
    b.bando = bando; b.faixa = [0, 1, -1][l]*(Math.sin(a) < 0 ? -1 : 1); bando.push(b);
    if (d > STOP - PERTO) escolheVaga(b, S);
    b.d = Math.max(0, Math.min(b.stop - (S.escPortao > 0 ? ESC_RECUO : 0), d));   // nunca além de onde ele para no portão
    b.lvl = tr.lvl; b.view = tr.view; b.fora = P[l];
    b.speed = bando[0].speed;   // irmãos no mesmo passo: a fila não embola
    const p = at(b.d), r = at(b.d + 14); b.ang = Math.atan2(r[1] - p[1], r[0] - p[0]);   // já salta olhando para onde vai correr
    const n = b.nasce = { x:P[l][0], y:P[l][1], cy:y, lx:b.faixa*BEIRA*-Math.sin(a), ly:b.faixa*BEIRA*Math.cos(a), alto:[40, 30, 30][j], k:-Math.max(.1, esp) - .07*j, mae:tr, esp, ar:true };
    [n.ax, n.ay] = pisa(b, 1) || p; S.extra.push(b); }
  return true; }
// salto (true: ainda no ar, não anda nem bate; o vento não o empurra, ver `firme` no index.html) e, já no chão, a volta da beira para o meio da estrada ou para a vaga.
// O relógio (k) é do filhote: congelado ou com a ampulheta, para junto
function nascendo(tr, dt, S) { if (tr.kind !== 'filhote' || !teia || tr.state === 'die') return false;
  const n = tr.nasce;
  if (n) { if (n.ar || !(tr.preso > 0)) n.k += dt; n.ar = n.k < Aranha.DESCE; if (n.ar) { tr.fora = Aranha.salto(n); return true; } }
  if (tr.vaga) avanca(tr, S, dt); else if (tr.d > J.jogo.STOP - PERTO) escolheVaga(tr, S);
  separa(tr, dt);
  const f = n ? Aranha.junta(n) : 0; if (!(f > 0)) tr.nasce = null;
  tr.fora = pisa(tr, f, dt); return false; }

// ---- fases ----
// a fase pode ser em outro mapa: recarrega a página nele e começa a fase lá (devolve true quando vai recarregar)
function troca(n) { const m = MAPA_DE[lugarDe(n)]; if (!CAMPANHA || m === J.MAPA) return false; const u = new URL(location.href); u.searchParams.set('mapa', m); u.searchParams.set('fase', n); location.replace(u); return true; }
function comeca(jogarFase, abrirFases) { const u = new URL(location.href), n = +u.searchParams.get('fase'); if (!(n >= 1 && n <= ultima)) return abrirFases(1);
  u.searchParams.delete('fase'); history.replaceState(null, '', u); jogarFase(n); }
// no mapa do Sertão (modo de teste) o elenco e o nome do Ninho são sempre os do Sertão, qualquer que seja a fase
const lugar = n => J && J.MAPA === 'sertao' ? 'sertao' : lugarDe(n);
const traco = (d, n) => !CAMPANHA || d.id !== 'enxame' ? null : { sertao:{ nomeFase:'Ninho de calangos', regra:'Só calangos, e em dobro' }, pantano:{ nomeFase:'Ninho de sapos', regra:'Só sapos, e em dobro' }, floresta:{ nomeFase:'Estouro de queixadas', regra:'Só queixadas, e em dobro' } }[lugar(n)];
// a fase usa a onda do jogo de hoje (monta). Quem está liberado já vem nela; os que ainda estão em teste (?bichos=) entram aqui, a partir da fase deles, no lugar de parte dos monstros comuns e gastando a mesma vida
const TROCA_COMUM = new Set(['mapinguari', 'lobisomem', 'corposeco']), ANTIGOS = new Set(LIBERADOS);
const entram = f => { const l = f && lugar(f.fase); return !l || CAMPANHA || !daqui(l) ? [] : Object.keys(ELENCO[l]).filter(k => CHAVES.includes(k) && livre(k) && !ANTIGOS.has(k) && !(k === 'calango' && l === J.MAPA) && (f.fase - 1) % 10 + 1 >= ELENCO[l][k].v[0]); };
const daFase = f => !!f && (CAMPANHA || entram(f).length > 0);   // a fase tem lista própria de monstros?
const versaoDe = (V, p, fim) => { const u = Math.random(); return p >= V[2] && u < .1 + .25*fim ? 3 : p >= V[1] && u < .3 + .35*fim ? 2 : 1; };
function mistura(i, base, f, vida) { const { KIND, TIER } = J, E = ELENCO[lugar(f.fase)], p = (f.fase - 1) % 10 + 1, fim = i/Math.max(1, f.ondas - 1), N = entram(f), R = [...base], custo = (k, t = 1) => KIND[k].hp*TIER[k].hp[t - 1]*vida(k);
  const comuns = () => R.map((x, j) => j).filter(j => TROCA_COMUM.has(R[j].kind)), total = comuns().reduce((a, j) => a + custo(R[j].kind), 0), peso = 1 + N.reduce((a, k) => a + E[k].peso, 0); let deve = 0;
  for (const k of N) { if (i === 0 && E[k].peso < .8) continue; let q = Math.min(E[k].max || 99, Math.round(total*E[k].peso/peso/custo(k))); if (p > 1 && p === E[k].v[0] && i > 0) q = Math.max(1, q);
    while (q-- > 0) { const L = comuns(); if (!L.length) break; const j = L[Math.floor(Math.random()*L.length)], era = R[j], tier = versaoDe(E[k].v, p, fim); R[j] = { kind:k, tier, gap:EMBANDO.has(k) ? .5 : era.gap }; deve += custo(k, tier) - custo(era.kind);
      while (deve >= custo(era.kind)) { const M = comuns(); if (M.length < 2) break; R.splice(M[Math.floor(Math.random()*M.length)], 1); deve -= custo(era.kind); }
      while (deve <= -custo(era.kind)) { R.splice(j, 0, { ...era }); deve += custo(era.kind); } } }
  return R; }
// monta a onda com o elenco do lugar, gastando a mesma soma de vida da onda que o jogo faria (base): a dificuldade fica perto da de hoje
function onda(i, base, f, vida, regra) { if (!CAMPANHA) return mistura(i, base, f, vida); const { KIND, TIER } = J, l = lugar(f.fase), p = (f.fase - 1) % 10 + 1, E = ELENCO[l], fim = i/Math.max(1, f.ondas - 1), L = [], n = {};
  const so1 = (k, t) => KIND[k].hp*TIER[k].hp[t - 1]*vida(k), custo = (k, t) => so1(k, t) + (k === 'aranha' && substitui(k) ? ARANHA.filhote[t - 1].qtd*ARANHA.filhote[t - 1].hp*vida(k) : 0),   // a aranha nova paga também pelos filhotes; a da onda base (so1) não os contava
     chefe = base.find(x => KIND[x.kind].chefe), gap = (base.find(x => !EMBANDO.has(x.kind)) || { gap:1 }).gap;
  let B = base.reduce((a, x) => a + (KIND[x.kind].chefe ? 0 : so1(x.kind, 1)), 0);
  const versao = k => versaoDe(E[k].v, p, fim);
  const poe = (k, t) => { const c = FICHA[k] || {}; n[k] = (n[k] || 0) + 1; B -= custo(k, t)*(c.preco ? c.preco/c.hp : 1)/(so && ENXAME_PESO[l] || 1); L.push({ kind:k, tier:t, gap: EMBANDO.has(k) ? c.gap || .5 : gap }); };
  const novo = Object.keys(E).find(k => E[k].v[0] === p && p > 1), so = regra === 'enxame' ? BANDO[l] : null;
  if (novo && !so && i >= (novo === 'aranha' ? ARANHA.onda : 1)) { poe(novo, 1); if (E[novo].max !== 1) poe(novo, 1); }   // quem estreia na fase aparece com certeza a partir da 2ª onda (a aranha, da 3ª)
  while (B > .2 && L.length < 45) { const ks = so ? [so] : Object.keys(E).filter(k => p >= E[k].v[0] && (n[k] || 0) < (E[k].max || 99) && custo(k, 1) <= B + .5 && (i > 0 || k === Object.keys(E)[0] || E[k].peso >= .8) && (k !== 'aranha' || i >= ARANHA.onda));
    if (!ks.length) break; let r = Math.random()*ks.reduce((a, k) => a + E[k].peso*(k === novo ? 1.6 : 1), 0), k = ks[0]; for (const q of ks) { r -= E[q].peso*(q === novo ? 1.6 : 1); if (r <= 0) { k = q; break; } }
    poe(k, so ? 1 : versao(k)); }
  // ordem: bandos de três juntos, o resto espalhado
  const G = [], b = {}; for (const x of L) if (EMBANDO.has(x.kind)) { const g = b[x.kind]; if (g && g.length < 3) g.push(x); else G.push(b[x.kind] = [x]); } else G.push([x]);
  for (let j = G.length - 1; j > 0; j--) { const q = Math.floor(Math.random()*(j + 1)); [G[j], G[q]] = [G[q], G[j]]; } for (const g of G) g[g.length - 1].gap = Math.max(g[g.length - 1].gap, .9);
  const R = G.flat(); if (chefe) { const guarda = l === 'sertao' ? ['bode', 3] : l === 'pantano' ? ['jacare', 3] : ['capelobo', 1]; R.splice(Math.floor(R.length*.6), 0, ...(l === 'floresta' ? [{ kind:'capelobo', tier:1, gap:1.2 }] : []), { kind:guarda[0], tier:guarda[1], gap:1.2 }, chefe); }
  return R; }
function conta(L) { const { KIND, NOMES, PLURAL } = J, n = {}; for (const x of L) if (!KIND[x.kind].chefe) n[x.kind] = (n[x.kind] || 0) + 1;
  const p = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, q]) => `${q} ${q > 1 ? PLURAL[k] : NOMES[k].toLowerCase()}`); return p.length > 1 ? p.slice(0, -1).join(', ') + ' e ' + p[p.length - 1] : p[0] || ''; }
// o primeiro bicho desta onda que o jogador ainda não viu (para o cartão de apresentação). Quem tem ficha no catálogo já é apresentado pelo jogo
function estreia(L, SAVE) { const v = SAVE.get('vistos', []), x = L.find(x => (tem(x.kind) || F && F.tem(x.kind)) && !v.includes(x.kind) && (CAMPANHA || J.INTRO[x.kind] && !J.FICHAS.some(e => e.id === x.kind))); if (!x) return null; SAVE.set('vistos', [...v, x.kind]); return x.kind; }
// no portão o bando fica lado a lado ao longo da porta, cada um com sua língua num ponto: assim nenhuma passa por cima do outro
let fila = 0;
function emparelha(tr) { if (!animado(tr)) return; if (tr.faixa == null) tr.faixa = [0, 1, -1][fila++ % 3];
  const vy = tr.faixa*60 + 18, vx = J.MAPA === 'sertao' ? vy*.58 : 0, k = cl(1 - (tr.stop - tr.d)/170), q = k*k*(3 - 2*k), p = J.jogo.at(tr.d);   // ao longo da cerca (no Sertão ela é inclinada), um pouco abaixo do botão de melhorar
  tr.lado = [vx, vy]; tr.fora = [p[0] + vx*q, p[1] + vy*q, ...p.slice(2)]; }
function poder(tr, dt, S) { emparelha(tr); tr.corre = Math.max(0, (tr.corre || 0) - dt); if (!ARRANCA.has(tr.kind) || (tr.castCd -= dt) > 0) return; tr.castCd = 1; if (Math.random() < CHANCE_V[(tr.tier || 1) - 1]) { tr.corre = .9; tr.castCd = 3; PO.push({ x:J.jogo.at(Math.max(0, tr.d - 34)), t0:S.time, S }); } }

// ---- desenho ----
// a figura só tem uma vista (3/4 para a direita): para a esquerda, espelha; subindo ou descendo reto, guarda o último lado
const TIER_DE = tr => J.TIER[tr.kind].size[(tr.tier || 1) - 1];
const LADO = { right:1, qfront_r:1, qback_r:1, left:-1, qfront_l:-1, qback_l:-1 }, VIRA = .16, GIROS = new WeakMap();
function lado(o) { const q = LADO[o.view]; if (!o.ref) return q || 1; let z = GIROS.get(o.ref); if (!z) GIROS.set(o.ref, z = { m:q || 1, t:-9 }); if (q && q !== z.m) { z.m = q; z.t = o.tempo; }
  const f = cl((o.tempo - z.t)/VIRA); return z.m*(f < 1 ? Math.max(.12, Math.abs(1 - 2*f))*(f < .5 ? -1 : 1) : 1); }
const larg = tr => nova(tr.kind) ? Aranha.LARG[tr.kind]*TIER_DE(tr) : tr.kind === 'capelobo' ? 68 : sapoNovo(tr) ? SAPO.larg : tem(tr.kind) ? REC[tr.kind][(tr.tier || 1) - 1][4]*(tr.kind === 'calango' ? CAL.esc : 1) : 0;
// ---- calango animado (os 3 níveis: nada, chapéu, chapéu e gibão) ----
const CAL = { esc:1.105, vida:.15, pressa:1.6, recuo:54, barra:[1, 1.3, 1.35], mordida:.42 };   // ao levar o golpe final solta o rabo e corre com este resto de vida; no portão para longe e bate com a língua
let cal = false; const rabos = [];
const animado = tr => cal && tr && tr.kind === 'calango', AREA = new Set(['fogo', 'alqui', 'oleo', 'meteoro', 'area']);
const solta = (tr, S, vira = 0) => { const [x, y] = tr.fora || J.jogo.at(tr.d); rabos.push({ x, y, ang:(tr.ang || 0) + vira, t0:S.time, S }); };   // vira: na morte de uma vez o rabo voa para o outro lado, senão o corpo o tapa
// golpe final: true se ele só perdeu o rabo (segue vivo); em dano de área o rabo e a queda vêm juntos
function golpeFinal(tr, src, S) { if (!animado(tr) || tr.semRabo) return false; tr.semRabo = true; const area = AREA.has(src); solta(tr, S, area ? Math.PI : 0); if (area) return false;
  tr.hp = Math.max(1, Math.round(tr.max*CAL.vida)); tr.speed *= CAL.pressa; tr.stop += CAL.recuo;   /* sem a língua, chega até a porta */ tr.burn = 0; tr.venT = 0; tr.flash = .2; J.jogo.SFX.play('golpe_morte'); return true; }
// ---- sapo-cururu animado (nível 1 no pântano; frentes/sapo). Só desenho: a vida, o passo e o dano seguem os do jogo ----
const SAPO = { larg:44, porta:[1160, 372], folga:1.2, barra:30 };   // largura para barra e escudo; onde a língua encosta; segundos entre duas caretas de dano; barra: passo atrás para a barra do portão não tapar as patas
let sap = false; const PULOS = new WeakMap();
const sapoNovo = tr => sap && tr && tr.kind === 'sapo' && (tr.tier || 1) === 1;
// quanto somar à distância real para desenhar: no chão o pé não escorrega; no pulo longo o corpo só avança no ar (null: não é o sapo novo)
function desloca(tr, dura, dist, vel) { if (!sapoNovo(tr)) return null; if (tr.pulo > 0) { const k = 1 - tr.pulo/dura; return dist*(Sapo.pulaAvanco(k) - k)*vel; } return tr.saltoK > 0 ? tr.saltoK*Sapo.desloca(tr.d) : 0; }
// o pulo longo só começa com o sapo apoiado, no meio do apoio (ali o desenho está no ponto real): sem salto pela metade
function noChao(tr) { if (!sapoNovo(tr)) return true; const p = (((tr.d/Sapo.PASSO) % 1) + 1) % 1; return p >= .14 && p < .3; }
// onde parar no portão: num ponto em que o salto já terminou (senão ele caía do alto de uma vez ao chegar)
const parada = (kind, tier, d) => sap && kind === 'sapo' && (tier || 1) === 1 ? (Math.round(d/Sapo.PASSO - .2) + .2)*Sapo.PASSO : d;
function sapo(ctx, o, dura) { const tr = o.ref; if (!tr) return Sapo.anda(ctx, 0, 0, Math.PI/4, 0, {}, { parado:true, t:1.6 });
  let v = PULOS.get(tr); if (!v) PULOS.set(tr, v = { dano:-9, piscou:false });
  const ang = tr.ang || 0, mir = Math.cos(ang) < 0 ? -1 : 1, T = o.tempo;
  if (o.die != null) return Sapo.morre(ctx, o.x, o.y, mir, tr.t);
  if (o.atk != null) return Sapo.golpe(ctx, o.x, o.y, SAPO.porta[0] > o.x ? 1 : -1, tr.t, SAPO.porta[0], SAPO.porta[1], v);
  if (tr.pulo > 0) { if (v.rumo == null) { const a = J.jogo.at(tr.d), b = J.jogo.at(tr.d + o.salto_d); v.rumo = Math.atan2(b[1] - a[1], b[0] - a[0]); }   // no pulo longo a vista segue o rumo do salto inteiro, não o trecho de saída
    return Sapo.pulo(ctx, o.x, o.y, v.rumo, 1 - tr.pulo/dura, v); }
  v.rumo = null;
  if (o.dor && !v.piscou && T - v.dano > SAPO.folga && (((tr.d/Sapo.PASSO) % 1) + 1) % 1 < .4) v.dano = T;   // careta só com os pés no chão: no ar pareceria derrubada
  v.piscou = o.dor; if (T - v.dano < Sapo.danoDura) return Sapo.dano(ctx, o.x, o.y, ang, T - v.dano, v);
  Sapo.anda(ctx, o.x, o.y, ang, tr.d, v); }
// quanto subir a barra de vida para não cobrir a cara do sapo no alto do pulo: folga fixa para o pulinho e, no pulo longo, junto com ele
const sobe = tr => tr.kind !== 'sapo' || !tem('sapo') ? 0 : sapoNovo(tr) ? Sapo.sobe(tr.pulo > 0 ? 1 - tr.pulo/J.jogo.PULO.dura : null) : tr.pulo > 0 ? Math.max(15, 46*Math.sin(Math.PI*tr.pulo/J.jogo.PULO.dura)) : 15;
const dura = tr => nova(tr.kind) ? Aranha.dura(tr.kind) : sapoNovo(tr) ? Sapo.morteDura() : animado(tr) ? Calango.morteDura() : null;
const CAPELOBO_ANTES = 22;   // o capelobo é largo: na parada mais adiantada do sorteio ficava em cima do portão e escondia o próprio golpe
const paraAntes = (kind, tier) => cal && kind === 'calango' ? CAL.recuo : sap && kind === 'sapo' && tier === 1 ? Sapo.recuo - SAPO.larg*.5 + SAPO.barra : kind === 'capelobo' ? CAPELOBO_ANTES : 0;
const mordida = tr => nova(tr.kind) && tr.kind === 'aranha' ? Aranha.BOTE.bate : sapoNovo(tr) ? Sapo.GOLPE.bate : animado(tr) ? CAL.mordida : null;
// poeira da arrancada: três tufos da arte do jogo, na cor da areia, rentes ao chão, atrás das patas (são desenhados antes dos bichos). Abrem e somem sem subir
const PO = [], AREIA = {}, POEIRA = { dura:.5, tufos:[[-13, 1, 24, 0], [11, -3, 21, .04], [0, 5, 27, .08]] };
function tufo(i) { const n = 'tufo' + i*2, im = IM[n]; if (AREIA[n] || !im) return AREIA[n]; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .55; g.fillStyle = '#d9b679'; g.fillRect(0, 0, c.width, c.height); return AREIA[n] = c; }
function poeira(ctx, WT, S) { if (!PO.length) return; ctx.save(); ctx.setTransform(WT); const a0 = ctx.globalAlpha; for (let i = PO.length - 1; i >= 0; i--) { const p = PO[i], t = S.time - p.t0; if (p.S !== S || t > POEIRA.dura + .1) { PO.splice(i, 1); continue; }
    POEIRA.tufos.forEach(([dx, dy, larg, espera], j) => { const k = (t - espera)/POEIRA.dura, im = tufo(j); if (!im || k < 0 || k >= 1) return; const abre = 1 - (1 - k)*(1 - k), w = larg*(.6 + .8*abre); ctx.globalAlpha = a0*Math.min(1, 1.7*(1 - k)); ctx.drawImage(im, p.x[0] + dx*(.7 + .7*abre) - w/2, p.x[1] + dy - w*.3, w, w*.5); }); } ctx.restore(); }
function chao(ctx, WT, S) { poeira(ctx, WT, S); if (!cal) return; for (let i = rabos.length - 1; i >= 0; i--) { const r = rabos[i]; if (r.S !== S) { rabos.splice(i, 1); continue; } ctx.save(); ctx.setTransform(WT); amplia(ctx, r.x, r.y); const vivo = Calango.rabo(ctx, r.x, r.y, r.ang, S.time - r.t0); ctx.restore(); if (!vivo) rabos.splice(i, 1); } }
const VISTAS = new WeakMap();
// troca de vista andando: o corpo afina, troca de desenho no ponto mais fino e abre, em vez de pular de um para o outro. n: posição da vista numa fila em que as vizinhas se parecem; se a nova está longe, passa pelas do meio. Mede em pontos de estrada. Devolve [vista a desenhar, largura]
const VIRADA = { anda:9, fina:.24 }, VIRANDO = new WeakMap();
function virada(tr, n) { let v = VIRANDO.get(tr); if (!v) VIRANDO.set(tr, v = { de:n, n, d:-1e9 }); const f = cl(Math.abs(tr.d - v.d)/VIRADA.anda); if (f >= 1 && n !== v.n) { v.de = v.n; v.n += Math.sign(n - v.n)*Math.ceil(Math.abs(n - v.n)/2); v.d = tr.d; return [v.de, 1]; }
  return [f < .5 ? v.de : v.n, 1 - VIRADA.fina*Math.sin(Math.PI*f)]; }
// o corpo no golpe: recua e empina (preparo), se joga para a frente no contato e volta. Devolve [quanto anda, quanto gira]
const vai = (a, b, k) => a + (b - a)*(k = cl(k))*k*(3 - 2*k);
const bote = t => t < .33 ? [vai(0, -11, t/.24), vai(0, -.17, t/.24)] : t < .42 ? [vai(-11, 8, (t - .33)/.07), vai(-.17, 0, (t - .33)/.07)] : [t < .6 ? 8 : vai(8, 0, (t - .6)/.35), 0];
const amplia = (g, x, y) => { g.translate(x, y); g.scale(CAL.esc, CAL.esc); g.translate(-x, -y); };   // o calango um pouco maior que o desenho, para se ler no celular (84 de largura no nível 1)
function calango(ctx, o) { const tr = o.ref; let v = tr && VISTAS.get(tr); if (!v) { v = {}; if (tr) VISTAS.set(tr, v); }
  const [lx, ly] = tr && tr.lado || [0, 0], GATE_X = J.GATE_AT[0] - 6 + lx, GATE_Y = J.GATE_AT[1] - 22 + ly;   // onde a língua encosta: a porta deste mapa (o do Sertão é em outro lugar)
  if (!tr) return Calango.anda(ctx, 0, 0, Math.PI/4, 0, v, { parado:true });
  const ang = tr.ang || 0, mir = GATE_X > o.x ? 1 : -1, foge = !!tr.semRabo;
  const nivel = tr.tier || 1;
  if (o.die != null) { Calango.morre(ctx, o.x, o.y, Math.cos(ang) < 0 ? -1 : 1, tr.t, nivel); return; }
  if (o.atk != null) { const t = o.atk*J.GATE.golpe.calango[1]; if (!foge) { const [dx, rot] = bote(t); ctx.save(); ctx.translate(o.x + dx*mir, o.y); ctx.rotate(rot*mir); ctx.translate(-o.x - dx*mir, -o.y);
      Calango.golpe(ctx, o.x + dx*mir, o.y, mir, t, o.x + (GATE_X - o.x)/CAL.esc, o.y + (GATE_Y - o.y)/CAL.esc, nivel); ctx.restore(); } else { const k = Math.sin(Math.PI*cl((t - .15)/.5)); Calango.anda(ctx, o.x + 14*k*mir, o.y, mir > 0 ? 0 : Math.PI, 14*k, v, { foge, nivel }); } return; }
  Calango.anda(ctx, o.x, o.y, ang, tr.d, v, { foge, nivel }); }
// acabou de levar um golpe (cara de dor da aranha e do sapo). O clarão é o do jogo, igual para todos: aqui ninguém pinta véu branco. A careta vem logo depois dele (tr.claroT)
// cor do clarão de quem precisa de uma própria (null: a do jogo). Acende no mesmo tom: a aranha roxa em lilás, a azul em azul claro; o calango puxa para o branco, para não se perder na areia
const LUZ = { aranha:[null, 'rgb(145,140,170)', 'rgb(120,150,160)'], calango:'rgb(100,117,138)', lobisomem:'rgb(84,64,54)' };   // lobisomem: o pelo cinza claro estourava em branco chapado com a cor do jogo; mais fraca e quente, o pelo acende e o desenho continua
const luz = tr => tr.kind === 'aranha' && teia ? LUZ.aranha[(tr.tier || 1) - 1] : tr.kind === 'calango' && cal ? LUZ.calango : tr.kind === 'lobisomem' ? LUZ.lobisomem : null;
const apanhou = (tr, T) => T - tr.claroT >= .1 && T - tr.claroT < .3;
// tr.corpo: [x, y] em pontos do mapa, quanto o corpo está fora do lugar em que é desenhado (investida no portão, pulo do sapo, salto do filhote); null quando está no lugar. Vale para o último quadro: efeito em cima do bicho soma isto
function draw(ctx, WT, o) { const k = o.kind; if (o.ref) { o.dor = apanhou(o.ref, o.tempo); o.ref.corpo = null; } if (nova(k)) { o.tam = J.TIER[k].size[(o.tier || 1) - 1]; return Aranha.draw(ctx, WT, o); }
  if (k === 'sapo' && sap && (o.tier || 1) === 1) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1; if (!o.ref) ctx.translate(o.x, o.y); sapo(ctx, o, o.puloDura); const v = o.ref && PULOS.get(o.ref); if (v) { if (v.alt) o.ref.corpo = [0, -v.alt*Sapo.ESC]; v.alt = 0; } ctx.restore(); return; }
  if (k === 'calango' && cal) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1; if (o.ref) amplia(ctx, o.x, o.y); else { ctx.translate(o.x, o.y); ctx.scale(CAL.esc, CAL.esc); } calango(ctx, o); ctx.restore(); return; }
  const l = DE[k], t = (o.tier || 1) - 1, [ax, ay, aw, ah, w, h] = REC[k][t], jt = JEITO[k], e = REC[k][t][5]/REC[k][0][5], mir = lado(o), m = mir < 0 ? -1 : 1;
  let y = 0, x = 0, rot = 0, sx = 1, sy = 1, voo = (jt.voo || 0)*e;
  const inv = o.atk == null ? 0 : o.atk < .3 ? -Math.sin(Math.PI*.5*o.atk/.3) : o.atk < .42 ? -1 + 2*((o.atk - .3)/.12) : 1 - cl((o.atk - .45)/.5);   // golpe no portão: recua e investe
  if (o.die != null) { const q = cl(o.die/.22); rot = -.5*q*m; y = -5*Math.sin(Math.PI*q); if (voo) voo *= 1 - q*q; sy = 1 - .15*q; }   // tomba; a fumaça cobre
  else if (voo) { const b = (o.tempo ?? 0)*7 + o.lt*2; y = 5*Math.sin(b); sy = 1 + .06*Math.sin(b + 1.2); sx = 1 - .04*Math.sin(b + 1.2); rot = .05*Math.sin(b*.5)*m; }
  else if (k === 'sapo') { const longo = o.pulo != null, p = Pantano.sapoCiclo(o.lt), u = longo ? o.pulo : p > .44 && o.atk == null ? Pantano.sapoAnda(p) : -1;   // sentado, achata, salta e pousa
    if (u >= 0) { y = -(longo ? 46 : 15)*Math.sin(Math.PI*u); sy = 1 + .1*Math.sin(Math.PI*u); rot = (.22*u - .11)*m; } else if (o.atk == null) sy = 1 - .12*Math.sin(Math.PI*cl(p/.44)); sx = 2 - sy; }
  else if (o.atk == null) { const a = o.lt*Math.PI*jt.f*(1/Math.sqrt(e)), v = o.corre ? 1.7 : 1, s = Math.abs(Math.sin(a)); y = -jt.pula*v*s; rot = (jt.gira*v*Math.sin(a*2 + .6) + (o.corre ? .1 : 0))*m; sy = .97 + .06*s; sx = 2 - sy; }   // gingado
  if (o.atk != null) { x = (inv > 0 ? 24 : 14)*inv*m; rot += inv*(voo ? .3 : .2)*m; if (voo) { x += 14*m*Math.max(0, inv); voo *= 1 - .8*Math.max(0, inv); } else if (k === 'sapo' || k === 'bode') y -= 10*Math.sin(Math.PI*cl((o.atk - .3)/.3)); }   // investe na porta; a ave mergulha até ela, o sapo e o bode saltam
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); if (k === 'calango') ctx.scale(CAL.esc, CAL.esc); ctx.globalAlpha = o.alpha ?? 1;
  if (o.die == null || o.die < .3) { Sombra.chao(ctx, w*(jt.voo ? .3 : .42), (voo - y)*(jt.voo ? .3 : 1) + (o.salto || 0), 1, .4); if (o.soSombra) { ctx.restore(); return; } if (!IMG[l]) { ctx.restore(); return; }   /* a folha do mapa ainda não chegou (carga por partes): fica só a sombra, sem erro */ ctx.translate(x, y - voo); ctx.rotate(rot); ctx.scale(mir*sx, sy); ctx.drawImage(IMG[l], ax, ay, aw, ah, -w/2, -h, w, h);
    }
  if (o.soSombra) { ctx.restore(); return; }
  if (o.die > .17) { ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1; ctx.translate(o.x, o.y); if (k === 'calango') ctx.scale(CAL.esc, CAL.esc); Poeira.nuvem(ctx, 0, 2 + w*.14, (o.die - .17)/.55, { larg:Math.max(w, h)*(jt.voo ? 1.9 : 1.65), alto:Math.max(h*1.08, w*.65), n:6, forca:1, cobre:true }); }   // poeira.js: o corpo sai de uma vez com ela já fechada na frente
  ctx.restore(); }
return { virada, TESTE, CAMPANHA, CHAVES, LIBERADOS, livre, daFase, listaMuda, duro, QUEM_VEM, vidaNinho, monta, estreiaDe, chama, bandoDe, vemEm, sobe, ultima, tem, substitui, luz, resto, chegou, traz, get F() { return F; }, folc:kind => !!F && F.tem(kind), registra, load, sozinho, troca, comeca, traco, onda, conta, estreia, poder, larg, draw, golpeFinal, dura, paraAntes, mordida, desloca, noChao, parada, chao, ninhada, nascendo };
})();
