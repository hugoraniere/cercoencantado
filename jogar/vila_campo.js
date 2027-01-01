// A vila do Campo em três estágios (Hugo, 01/01), junto com a melhoria "Portão forte" da loja, pela mesma conta do Pântano (acampamento.js):
// nenhum nível = cerca de madeira (já pintada no mapa.jpg), níveis 1 e 2 = muro com portão em arco, nível 3 = vila grande de pedra.
// Os estágios 2 e 3 são só o pedaço que muda, posto por cima do mapa, e só o estágio em uso é baixado e aberto. Arte e medidas: frentes/vila-campo/monta.py (vila_campo_dados.js).
// Quem troca o IM.mapa por outro desenho (as partidas online) fica com o portão e as medidas de antes: lá a vila pintada é a antiga.
const Vila = (() => {
  const ativa = () => MAPA === 'campo', D = VILA_CAMPO_DADOS;
  // o que muda de lugar em cada estágio, em unidades do mundo. bandeiras: [x, y, l, a] de cada pano pintado, que balança com o vento
  const LUGAR = {
    1: { oleo:[1170, 324], arqueiros:[[1138, 298], [1194, 345]], tochas:[[1126, 352], [1190, 412]], chamine:[1175, 284], bandeiras:[] },
    2: { oleo:[1178, 316], arqueiros:[[1142, 284], [1200, 337]], tochas:[[1130, 352], [1188, 404]], chamine:[1191, 244], bandeiras:[] },
    3: { oleo:[1178, 314], arqueiros:[[1144, 282], [1200, 335]], tochas:[[1120, 350], [1204, 424]], chamine:null, bandeiras:[[1260, 140, 15, 21], [1412, 140, 15, 21]] } };
  let base = null, visto = null, posto = 0, com = null, antes = null, ladoVisto = null;   // base: o mapa do Campo; visto: o IM.mapa da última conferida; posto: o estágio na tela (0 = nenhum); com: a folha de portas em uso
  const nivel = () => { const l = Desafio.portao() ?? lojaLv('portao'); return l >= 3 ? 3 : l >= 1 ? 2 : 1; };
  const chaves = () => { if (!ativa()) return []; const n = nivel(); return n > 1 ? ['vila' + n, 'portas' + n] : ['portas1']; };
  const tem = () => !!window.__LEVE || chaves().every(k => IM[k]) || !navigator.onLine && !!com;   // online não espera: a arte vem na carga (daVila), e a Dupla troca o mapa e nem usa esta vila. Sem internet, quem comprou um nível agora joga com a vila que já está aberta, em vez de esperar sem fim
  const dir = () => ativa() && nivel() > 1 ? `vila${nivel()}_dir` : null;   // a continuação na ponta direita: só a tela mais larga que o mapa baixa (pedeLados)
  const meio = () => posto > 1 ? IM['vila' + posto] : null, lado = () => posto > 1 ? IM[`vila${posto}_dir`] : null;
  const poe = (alvo, v) => alvo?.splice(0, alvo.length, ...v);   // alvo?.: um modo online pode ter tirado os lugares de torre
  const caixa = P => { const x = Math.min(...P.map(p => p[4])), y = Math.min(...P.map(p => p[5])); return [x, y, Math.max(...P.map(p => p[4] + p[6])) - x, Math.max(...P.map(p => p[5] + p[7])) - y]; };
  // recorta a folha: cada peça vira uma imagem do tamanho da caixa
  function peca(im, [sx, sy, sw, sh, x, y, w, h], [bx, by, bw, bh]) { const k = sw/w, c = document.createElement('canvas'); c.width = Math.round(bw*k); c.height = Math.round(bh*k); c.getContext('2d')?.drawImage(im, sx, sy, sw, sh, (x - bx)*k, (y - by)*k, w*k, h*k); return c; }
  function aplica() {
    if (!ativa() || !IM.mapa) return; visto = IM.mapa;
    if (!base) { if (IM.mapa.getContext) return; base = IM.mapa; antes = { oleo:[...SPOTS[15]], caixa:[...GATE_BOX], prot:[...PROT_BOX], folhas:[...PORTA_FOLHAS], tochas:TOCHAS.slice(0, 2), arqueiros:[...ARQUEIROS], portas:window.__LEVE ? [IM.portao1, IM.portao2] : [] }; }
    const quer = nivel(), n = IM.mapa !== base ? 0 : quer > 1 && !(IM['vila' + quer] && (IM['portas' + quer] || navigator.onLine)) ? posto || 1 : quer, folha = n ? IM['portas' + n] : null; if (n && !folha) trazArte('portas' + n).then(aplica);
    if (n === posto && folha === com) return; const mudou = n !== posto; posto = n; com = folha;
    if (!n) { poe(SPOTS[15], antes.oleo); poe(GATE_BOX, antes.caixa); poe(PROT_BOX, antes.prot); poe(PORTA_FOLHAS, antes.folhas); TOCHAS.splice(0, 2, ...antes.tochas); poe(ARQUEIROS, antes.arqueiros); [IM.portao1, IM.portao2] = antes.portas; IM.p_portao0 = undefined; }
    else { const L = LUGAR[n], [rachado, quebrado, luz] = D[n].porta, g = caixa([rachado, quebrado]), p = luz.slice(4);
      poe(SPOTS[15], L.oleo); poe(GATE_BOX, g); poe(PROT_BOX, p); poe(PORTA_FOLHAS, D[n].folhas); TOCHAS.splice(0, 2, ...L.tochas); poe(ARQUEIROS, L.arqueiros);
      if (folha) { IM.portao1 = peca(folha, rachado, g); IM.portao2 = peca(folha, quebrado, g); IM.p_portao0 = peca(folha, luz, p); }
      Ambiente.chamine(MP.amb.CHAMINE = L.chamine); }
    if (mudou) { CHAO_F = null; delete LADO_NEVE.lado_dir; soltaCapa(); } }
  // chamado a cada quadro, antes do fundo: percebe o mapa trocado por fora e a ponta direita que acabou de chegar (a neve dela é refeita)
  const confere = () => { if (!ativa()) return; if (IM.mapa !== visto) aplica(); if (lado() !== ladoVisto) { ladoVisto = lado(); delete LADO_NEVE.lado_dir; soltaCapa(); } };
  // o pedaço do estágio por cima do mapa, com g em unidades do mundo. Com a ponta direita à vista, a 1ª coluna dela entra por baixo da emenda: sem isso sobra um fio do estágio 1
  function pinta(g) { const im = meio(); if (!im) return; const B = lado(); if (B) { const [y, h] = D[posto].dir; g.drawImage(B, 0, 0, 1, B.height, W - 1.5, y, 2, h); } g.drawImage(im, ...D[posto].meio); }
  function pintaLado(g, k = 1) { const B = lado(); if (B) { const [y, h] = D[posto].dir; g.drawImage(B, 0, y*k, 272*k, h*k); } }   // com g começando na emenda
  // os panos das bandeiras balançam: as colunas da própria pintura sobem e descem, mais longe do mastro (como a bandeira do ambiente.js)
  function bandeiras(g, T) { if (posto < 2) return; const M = D[posto].meio, im = meio(), B = lado(), [dy, dh] = D[posto].dir;
    for (const [bx, by, bw, bh] of LUGAR[posto].bandeiras) for (let i = 0; i < bw; i++) { const x = bx + i, fora = x >= W, f = fora ? B : im; if (!f) break; const k = fora ? f.width/272 : f.width/M[2], kv = fora ? f.height/dh : k, y0 = fora ? dy : M[1], x0 = fora ? W : M[0];
      g.drawImage(f, (x - x0)*k, (by - y0)*kv, k, bh*kv, x, by + Math.sin(i*.42 - T*7)*(.25 + .75*i/bw)*1.6, 1.05, bh); } }
  function liga() { if (!ativa()) return;
    for (const n of [1, 2, 3]) ASSETS['portas' + n] = `assets/mapa/portas${n}.webp?v=1`; for (const n of [2, 3]) ASSETS['vila' + n] = `assets/mapa/vila${n}.webp?v=1`;
    for (const k of ['p_portao0', 'p_portao1', 'p_portao2', ...window.__LEVE ? [] : ['portao1', 'portao2']]) { delete ASSETS[k]; TARDE.delete(k); }   // o portão de antes só serve às partidas online
    const zera = reset; reset = (...a) => { zera(...a); aplica(); }; }
  return { liga, aplica, confere, tem, chaves, dir, lado, pinta, pintaLado, bandeiras, get posto() { return posto; } };
})();
