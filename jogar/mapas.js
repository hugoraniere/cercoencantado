// Mapas do jogo: tudo o que muda de um mapa para outro. O index.html lê o mapa da vez em MP = MAPAS[MAPA].
// geo: caminho, plataformas, colinas, armas do castelo e lugares fechados (o campo usa os do index.html).
// SAFE_Y: a base da plataforma mais baixa (o enquadramento sempre mostra até ali).
// onda(i, c): a fórmula de ondas do mapa (c = contagem do campo). enxame: a versão do mapa para a regra Enxame (contagem, texto e desenho). habSpot: a plataforma mais alta (os botões de magia desviam dela).
// amb: o cenário vivo (ambiente.js): pasta das copas e da água, chaminé, bandeira, flores das borboletas, ninhos dos pássaros e vaga-lumes.
// Recorde, placar e marco são guardados por mapa (KM no index.html): o campo segue nas chaves antigas, os outros em 'chave:id'.
// Ninguém escolhe o mapa: é o do dia (mapaDaVez, no fim). Trocar recarrega a página (o caminho e os caches do mapa são calculados uma vez na carga) e volta direto ao saguão.
const MAPAS = {
  campo: { id:'campo', nome:'Campo', mini:'assets/pantano/mini_campo.jpg?v=3', habX:612, MAPX_Y:-833.6, SAFE_Y:648,
    inimigos:'Os mapinguaris não param de vir!', estreias:{}, onda:null, geo:null, img:null,
    // pontas pintadas para tela mais larga que o mapa (272 unidades de cada lado, emenda no x 0 e no x 1268): só descem quando aparecem. Cada lado é uma peça à parte (a vila da direita pode ganhar estágios).
    // rua_esq: a estrada de inverno da ponta esquerda (frentes/bordas/exporta.py). O meio da estrada pintada nela é o MAPAS.campo.ladoRua, mais abaixo
    lados:{ lado_esq:'assets/mapa/lado_esq.webp?v=1', rua_esq:'assets/mapa/estrada_inverno_esq.webp?v=1', lado_dir:'assets/mapa/lado_dir.webp?v=2', vila2_dir:'assets/mapa/vila2_dir.webp?v=1', vila3_dir:'assets/mapa/vila3_dir.webp?v=1' },   // vila*_dir: o mesmo pedaço da ponta direita nos estágios 2 e 3 (vila_campo.js)
    amb:{ dir:'assets/mapa/', CHAMINE:[1175, 284], BANDEIRA:[-200, -200, 1, 1],
      FLORES:[[212,97],[505,82],[848,62],[968,82],[312,303],[674,402],[838,462],[945,628],[1195,472],[288,652],[247,637],[1083,648],[660,410]],
      NINHOS:[[230,90],[160,90],[60,520],[100,560],[200,660],[1110,640],[1060,600],[800,300],[1040,306],[1180,560],[600,660]] } },
  pantano: { id:'pantano', nome:'Pântano', mini:'assets/pantano/mini_pantano.jpg?v=11', habSpot:2, MAPX_Y:-773.2, SAFE_Y:670, pantano:true, encostaDir:true,   /* celular largo: o mapa encosta na direita (o castelo vai até a borda da tela) */
    inimigos:'Os monstros do pântano não param de vir!', estreias:{ 1:'corposeco', 3:'sapo', 8:'cuia' },
    // fórmula própria: os monstros do pântano são a maioria (53% a 63%) desde a 2ª onda, em todos os modos. Os do campo são o apoio:
    // 40% dos trolls, 30% das aranhas e menos da metade dos gnomos e sacis (sem eles o mapa ficava fácil: são os que travam torre e escapam dos tiros).
    // Curandeiro, dragão, jabuti e chefões seguem a contagem do campo. Calibrado no simulador (25/12): o robô cai na mesma onda de antes.
    onda(i, c) { const nz = i >= 1 ? 4 + Math.round((i - 1)*.8) + (i === 2 ? 1 : 0) : 0 /* 3ª onda: +1, para seguir maioria quando vem um chefão junto */, nsp = i >= 3 ? 4 + Math.floor((i - 3)*1.2) : 0, ncu = i >= 8 ? 2 + Math.floor((i - 8)*.6) : 0;
      return { ...c, nt:i === 0 ? Math.max(3, c.nt - 2) : Math.max(3, Math.round(c.nt*.4)), ns:Math.round(c.ns*.3), ng:Math.round(c.ng*.45), nsa:Math.round(c.nsa*.45),
        nz:Math.min(nz, 18), nsp:Math.min(nsp, 24), ncu:Math.min(ncu, 9) }; },   // 1ª onda com menos trolls: o caminho é curto e as primeiras torres ainda não cobrem tudo
    vida:i => Math.min(1.5, 1 + .045*i),   // vida dos monstros do pântano: normal na 1ª onda, +18% na 5ª e +50% da 13ª em diante
    noite:'Trolls e monstros do pântano mais fortes',   // aviso do anoitecer (index.html: a noite dá +15% de vida aos dois)
    // a regra "Enxame" (desafio, fase e torneio) aqui é de sapos e cabeças-de-cuia; b = contagem do campo
    enxame:{ regra:'Só sapos e cabeças-de-cuia, e o dobro deles', nomeFase:'Ninho de sapos', mon:'sapo',
      onda:(i, b) => ({ nt:0, ns:0, ng:0, nc:0, nd:0, nsa:0, nj:0, nz:0, nsp:3 + 2*i + Math.round(b.ns*.6), ncu:i >= 1 ? 1 + Math.floor(i/2) : 0 }) },
    geo: () => Pantano.MAPA, img:{ mapa:'assets/pantano/mapa.jpg?v=13x', mapa_ext:'assets/pantano/mapa_ext.jpg?v=3', lado_esq:'assets/pantano/lado_esq.jpg?v=4' },
    ladoEsqW:500, ladoRua:[[-520,301.7],[-491,313.7],[-471,326.2],[-451,344.9],[-431,362.7],[-411,375.9],[-391,381.9],[-371,385.8],[-351,389.3],[-331,390.4],[-311,392.0],[-291,396.2],[-271,405.3],[-251,418.5],[-231,438.4],[-211,462.4],[-191,485.0],[-171,508.8],[-151,530.1],[-131,543.1],[-111,550.6],[-91,556.1],[-71,561.7],[-51,564.4],[-40,568]],   /* largura da arte lado_esq (x -500 a 0) e o meio do caminho pintado nela: a estrada de inverno continua por ele */
    amb:{ dir:'assets/pantano/amb/', CHAMINE:[1212, 320], BANDEIRA:[-200, -200, 1, 1],   // a fumaça sai da fogueira do acampamento
      FLORES:[[365,79],[208,87],[222,96],[302,303],[985,82]],
      NINHOS:[[70,140],[520,30],[560,40],[1000,40],[30,470],[330,690],[1200,620],[150,40],[60,250],[880,20]] } } };
// Campo: o meio da estrada pintada na ponta esquerda (lados.lado_esq), até o começo do caminho: em tela larga os monstros entram por ali (index.html, vindoPasso).
// Fica aqui embaixo porque o ferramentas/estrada_inverno.py lê o primeiro ladoRua do arquivo, que é o do Pântano
MAPAS.campo.ladoRua = [[-330,357.5],[-120,357.5],[-100,356.5],[-80,353.3],[-60,347.4],[-40,339.9]];
// a vila do sertão (sertao.js): muralha com portão, 13 plataformas e 3 moradores e o óleo no muro.
MAPAS.sertao = { id:'sertao', nome:'Sertão', mini:'assets/sertao/mini.jpg?v=1', sertao:true, semTempo:true, chamada:'Defenda a vila!', habSpot:1, MAPX_Y:-771, SAFE_Y:706, encostaDir:false,
  inimigos:'Os monstros estão chegando na vila!', estreias:{}, onda:null, geo:() => Sertao.MAPA,
  img:{ mapa:'assets/sertao/mapa.jpg?v=3x', mapa_ext:'assets/sertao/mapa_ext.jpg?v=1', estrada_inv:'assets/sertao/estrada_inverno.png?v=1' },
  amb:{ dir:'assets/sertao/', CHAMINE:[-200, -200], BANDEIRA:[-200, -200, 1, 1], FLORES:[[120,160],[620,60],[560,660],[760,300]], NINHOS:[[250,60],[620,135],[760,680],[240,692],[860,600]] } };
const MAPA_ORDEM = Object.keys(MAPAS);
// o mapa do dia, igual para todos: vira à meia-noite de Brasília (UTC-3), junto com as missões e o desafio (progresso.js), na ordem de MAPA_ORDEM
const mapaDoDia = (ms = Date.now()) => MAPA_ORDEM[Math.floor((ms - 3*36e5)/864e5) % MAPA_ORDEM.length];
const comecando = () => { try { return !(JSON.parse(localStorage.getItem('spellguard-partidas')) > 0); } catch (e) { return true; } };   // nunca terminou uma partida (lê o save direto: roda antes do SAVE do index existir)
// o mapa desta pessoa agora: a primeira partida da vida é no Campo, onde o tour ensina; sem internet, se o mapa do dia não está no aparelho, fica o último que ela jogou (guarda.js)
function mapaDaVez(ms) { if (comecando()) return MAPA_ORDEM[0]; const dia = mapaDoDia(ms); if (navigator.onLine !== false) return dia;
  const le = k => { try { return (JSON.parse(localStorage.getItem('spellguard-' + k)) || []).filter(id => MAPAS[id]); } catch (e) { return []; } }, tem = le('prontos'); return tem.includes(dia) ? dia : tem[0] || le('guardados')[0] || dia; }
