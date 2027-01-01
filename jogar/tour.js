// tour.js: o tour do primeiro acesso (25/12). Três partes curtas: 'chegada' (um cartão só, com a luz no Jogar), 'partida' (construir a
// primeira torre e chamar a onda, tocando no jogo de verdade) e 'saguao' (o que cada botão faz), que vem quando a pessoa volta da 1ª partida:
// antes dela eram 8 cartões até poder jogar (29/12: de 6 que abriram o jogo, 1 fez torre). O guia (o cangaceiro contador de histórias) conta uma coisa por vez, com a luz em cima dela.
// Pular encerra todas as partes; Configurações > Tour do jogo mostra tudo de novo.
// Guarda em SAVE 'tour' = { chegada:1, partida:1, saguao:1 } o que já foi visto (rever:1 = pediu de novo: o saguão vem primeiro). Quem já jogava antes do tour não o recebe.
// Divide o escopo global com o index.html e roda ANTES dele: no topo só entram function e const que não usam nada de lá.
// Os alvos do saguão saem do que o próprio saguão registrou (reg), pelo nome: se um botão mudar de lugar, a luz vai junto.

const TOUR = { parte:null, L:[], i:0, t0:0, de:null, spot:-1, bons:[], pronto:false, visto:{}, S:null, meio:null, para:new Map() };   // visto = o que já passou nesta visita, mesmo se o aparelho não deixar gravar; meio = onde a partida parou
const TOUR_ENTRA = .35, TOUR_LARG = [530, 470, 410];   // segundos da luz andando; larguras do cartão, da melhor para a que couber

// ---- os passos ----
// alvo: retângulo aceso, em pixels da tela (null = cartão no meio); toque: o que o dedo faz dentro da luz; feito: passa sozinho quando acontece
const tourReg = (...nomes) => { const L = AUD.filter(a => nomes.includes(a.label)).map(a => a.r); return L.length ? tourUne(L.map(r => [r.x*DPR, r.y*DPR, (r.x + r.w)*DPR, (r.y + r.h)*DPR])) : null; };
const tourUne = L => { const x = Math.min(...L.map(q => q[0])), y = Math.min(...L.map(q => q[1])); return { x, y, w:Math.max(...L.map(q => q[2])) - x, h:Math.max(...L.map(q => q[3])) - y }; };
const tourMapa = (x0, y0, x1, y1) => { const a = WT.transformPoint(new DOMPoint(x0, y0)), b = WT.transformPoint(new DOMPoint(x1, y1)); return tourUne([[a.x, a.y, b.x, b.y]]); };
// união de botões redondos do mapa, com folga em cima e embaixo
const tourBotoes = (L, cima = 0, baixo = 0) => tourMapa(Math.min(...L.map(b => b.x - b.r)), Math.min(...L.map(b => b.y - b.r)) - cima,
  Math.max(...L.map(b => b.x + b.r)), Math.max(...L.map(b => b.y + b.r)) + baixo);
// o menu da torre (nome em cima, preço embaixo) junto com o anel da plataforma
const tourMenu = () => { const hs = HUD.s, [x, y] = SPOTS[S.sel], menu = menuBtns(S.sel).map(m => [m.x - 50*hs, m.y - m.r - 28*hs, m.x + 50*hs, m.y + m.r + 28*hs]);
  const q = tourUne([...menu, [x - 68, y - 42, x + 68, y + 44]]); return tourMapa(q.x, q.y, q.x + q.w, q.y + q.h); };
// a torre do tour e o botão de melhorar, com o preço embaixo
const tourSubir = () => { const hs = HUD.s, [x, y] = SPOTS[TOUR.spot], m = menuBtns(TOUR.spot).find(m => m.up), L = [[x - 72, y - 108, x + 72, y + 46]];
  if (m) L.push([m.x - 50*hs, m.y - m.r - 28*hs, m.x + 50*hs, m.y + m.r + 28*hs]); const q = tourUne(L); return tourMapa(q.x, q.y, q.x + q.w, q.y + q.h); };
// dá para melhorar a torre do tour agora: nível 1, ouro que chega e botão de melhorar no menu (torre com dois caminhos mostra outros botões)
function tourPodeSubir() { const t = S.towers[TOUR.spot]; return !!t && !t.sobe && !t.ruina && t.lvl === 0 && maxLvl() > 1 && !(CAMINHO[t.type] || []).some(k => lojaLv(k)) && S.gold >= custoSobe(t.type, 1); }
function tourSoSubir() { return TOUR.parte === 'partida' && !!TOUR.L[TOUR.i] && !!TOUR.L[TOUR.i].soSubir; }   // o menu da torre mostra só o botão de melhorar (index.html, menuBtns)
function tourPulaSubir() { S.sel = null; let k = TOUR.i + 1; while (TOUR.L[k] && TOUR.L[k].soSubir) k++; TOUR.i = k - 1; tourProximo(); }   // "Agora não": segue para o passo depois dos de melhorar
const TOUR_MEIA = 50;   // meia largura da moldura de um lugar: mais larga, ela corta a pedra vizinha (Campo) e a plataforma ao lado (Sertão)
const tourAcao = p => typeof p.acao === 'function' ? p.acao() : !!p.acao;
const tourCabe = (L, i) => L.filter((p, j) => j <= i || !p.quando || p.quando());   // passo que só vale em certa situação (melhorar: só com ouro) sai da lista quando ela não vem
const TOUR_PASSOS = {
  chegada: [
    { titulo:'Boas-vindas!', texto:'Os monstros estão chegando. Toque em Jogar e defenda a vila.', alvo:() => tourReg('botão Jogar'), acao:true, toque:() => { tourFim(); jogarAgora(); } }],
  saguao: [
    { titulo:'Conheça a vila', texto:'Vou te mostrar onde fica cada coisa. É rapidinho!', botao:'Começar', grande:true },
    { titulo:'Essência e diamantes', texto:'Você ganha essência jogando e, às vezes, diamantes. Seu saldo fica sempre aqui.', alvo:() => tourReg('saldo (comprar diamantes)') },
    { titulo:'Trilha do herói', texto:'Jogar dá experiência. Cada nível da trilha libera um prêmio.', alvo:() => tourReg('trilha') },
    { titulo:'Loja', texto:'Use essência ou diamantes em torres, poderes e melhorias que ficam para sempre.', alvo:() => tourReg('botão Loja') },
    { titulo:'Missões', texto:'Todo dia tem missão nova. Complete e volte aqui para receber o prêmio.', alvo:() => tourReg('botão Missões') },
    { titulo:'Placar e Catálogo', texto:'No Placar ficam seus recordes. No Catálogo, o ponto fraco dos monstros.', alvo:() => tourReg('botão Placar', 'botão Catálogo') },
    { titulo:'Modo de jogo', texto:'Aqui você escolhe como quer jogar. A Sobrevivência é ótima para começar.', alvo:() => tourReg('botão modo') },
    { titulo:'Tudo pronto!', texto:() => `Agora toque em ${emPartida() ? 'Continuar' : 'Jogar'} e defenda a vila.`, alvo:() => tourReg('botão Jogar'), acao:true, sair:'Depois', toque:() => { tourFim(); jogarAgora(); } }],
  partida: [
    { titulo:'Proteja o portão', texto:'Os monstros seguem a estrada até ele. Se o portão cair, a partida acaba.', alvo:() => tourMapa(GATE_BOX[0] - 22, GATE_BOX[1] - 12, GATE_BOX[0] + GATE_BOX[2] + 34, GATE_BOX[1] + GATE_BOX[3] + 12) },
    // dica de posição (31/12, pedido do dono): em vez de um lugar só, acendem os melhores (TOUR.bons), cada um com o alcance aberto no véu: dá para ver quanta estrada a torre pega. A pessoa escolhe um deles
    { titulo:'Escolha um lugar', duelo:true, texto:'Quanto mais estrada no círculo, melhor.', acao:true,
      furos:(L = TOUR.bons) => L.map(n => ({ n, x:SPOTS[n][0], y:SPOTS[n][1], r:rangeOf({ type:tiposOk()[0], lvl:0, spot:n }) })),
      pega:(x, y) => { const n = TOUR.bons.find(n => Math.abs(x - SPOTS[n][0]) <= 56 && y >= SPOTS[n][1] - 52 && y <= SPOTS[n][1] + 50); if (n == null) return; TOUR.spot = n; S.sel = n; SFX.play('toque'); },
      toque:() => { S.sel = TOUR.spot; SFX.play('toque'); }, feito:() => S.sel != null && S.sel === TOUR.spot },
    { titulo:'Escolha a torre', duelo:true, texto:() => tiposOk().join() === 'mago,fogo' ? 'A Pólvora acerta um alvo por vez. O Fogo queima vários de uma vez.' : 'Cada torre luta de um jeito. O preço em ouro fica embaixo dela.', acao:true,
      mapa:true, alvo:tourMenu, passa:(x, y) => menuBtns(S.sel).some(m => m.build && Math.hypot(x - m.x, y - m.y) <= m.r + 8), feito:() => !!S.towers[TOUR.spot] },
    // sobrou ouro para melhorar (quem fez a Pólvora fica com o preço exato): a pessoa toca na torre e no botão, com a obra já pronta. Sem ouro (Fogo), o cartão só avisa, como antes. "Agora não" segue o tour sem melhorar
    { titulo:'Boa escolha!', entra:() => { S.sel = null; }, texto:() => tourPodeSubir() ? 'Obra pronta? Toque na torre para melhorar.' : 'Com mais ouro, toque na torre para melhorar.', acao:() => tourPodeSubir(), sair:'Agora não', sai:() => tourPulaSubir(),
      mapa:true, alvo:() => { const [x, y] = SPOTS[TOUR.spot]; return tourMapa(x - 72, y - 108, x + 72, y + 46); }, toque:() => { if (S.towers[TOUR.spot].obra > 0) return; S.sel = TOUR.spot; SFX.play('toque'); }, feito:() => tourPodeSubir() && S.sel === TOUR.spot },
    { titulo:'Melhore a torre', soSubir:true, texto:'Melhorar custa ouro e aumenta o ataque.', acao:true, sair:'Agora não', sai:() => tourPulaSubir(), quando:() => { const t = S.towers[TOUR.spot]; return !t || t.sobe || t.lvl > 0 || tourPodeSubir(); },
      mapa:true, alvo:() => tourSubir(), passa:(x, y) => menuBtns(TOUR.spot).some(m => m.up && Math.hypot(x - m.x, y - m.y) <= m.r + 8), feito:() => { const t = S.towers[TOUR.spot]; return !!t && (t.sobe || t.lvl > 0); } },
    { titulo:'Vida e ouro', entra:() => { S.sel = null; }, texto:'O coração é a vida do portão. Com o ouro você constrói torres.', alvo:() => tourMapa(HUD.x - 4*HUD.s, HUD.y, HUD.x + (PAINEL.w - 14)*HUD.s, HUD.y + 48*HUD.s) },
    { titulo:'Mais rápido ou pausa', texto:'Toque em 1x para o jogo andar mais rápido. Ao lado ficam a pausa e o som.', alvo:() => tourBotoes([BTN.pause, BTN.speed, BTN.sound]) },
    { titulo:'Poderes', texto:() => habBtns().some(b => HAB_LIBERADAS.includes(b.id)) ? 'Poderes para a hora do aperto. Depois de usar, espere recarregar.' : 'Poderes para a hora do aperto. Eles começam trancados: libere na Loja.', se:() => habBtns().length > 0,
      alvo:() => tourBotoes(habBtns(), 0, 8*HUD.s) },
    { titulo:'Lá vêm eles!', duelo:true, entra:() => { S.sel = null; }, texto:'A onda chega sozinha no fim da contagem. Toque nas espadas para chamar antes e ganhar ouro.', botao:'Vamos lá', /* a placa da contagem, o botão e a etiqueta de ouro em cima dele */ alvo:() => { const b = BTN.wave, hs = HUD.s; return tourMapa(b.x - b.r - (BAR.on ? 0 : 216*hs), b.y - b.r - 30*hs, b.x + b.r, b.y + b.r); },
      passa:(x, y) => Math.hypot(x - BTN.wave.x, y - BTN.wave.y) <= BTN.wave.r + 8 }] };

// ---- quando aparece ----
// as páginas de teste abrem o jogo num quadro (iframe) e montam as telas à mão: lá o tour só entra se o teste chamar
const TOUR_TESTE = (() => { try { return window.parent !== window && /\/(test_|revisor|sim|progressao|cena)/.test(window.parent.location.pathname); } catch (e) { return false; } })();
const tourAtivo = () => !!TOUR.parte && UI.screen === tourTela() && !(S.paused && TOUR.parte === 'partida');
const tourTela = () => TOUR.parte === 'partida' ? 'game' : 'menu';
// que parte falta mostrar nesta tela (null = nenhuma)
function tourFalta() { const v = { ...SAVE.get('tour', {}), ...TOUR.visto };
  if (UI.screen === 'menu') return v.saguao || UI.t <= .5 ? null : v.partida || v.rever ? 'saguao' : v.chegada || emPartida() ? null : 'chegada';   // saiu no meio da 1ª partida: nada, o Continuar volta ao passo em que estava
  if (UI.screen !== 'game' || v.partida || S.duelo && v.duelo || UI.t < .4 || S.mode !== 'build' || S.wave > 0 || S.end || S.paused) return null;
  return tourMeio() || !S.towers.some(Boolean) ? 'partida' : null; }
const tourMeio = () => TOUR.meio && TOUR.meio.S === S ? TOUR.meio.i : 0;   // saiu para o menu no meio: a mesma partida continua do passo em que estava
function tourComecar(parte) { const i = parte === 'partida' ? tourMeio() : 0;
  Object.assign(TOUR, { parte, L:tourCabe(TOUR_PASSOS[parte].filter(p => (!p.se || p.se()) && (parte !== 'partida' || !S.duelo || p.duelo)), -1)   /* desafio por link: só três passos */, i, t0:UI.t, de:null, S, meio:null }); TOUR.para.clear(); tourConta();
  if (parte !== 'partida') return;
  S.sel = null; if (!S.banner.tipo) S.banner = { text:'', t:0 };   // o aviso de abertura diz o mesmo que o tour; o do desafio fica para depois
  if (i) return;
  // a plataforma por onde os monstros passam primeiro: a torre do tour atira logo que a onda chega (31/12: na de antes, "à esquerda do meio", o 1º tiro no Campo só saía 20 s depois da onda começar e metade da onda 1 passava)
  const livre = SPOTS.map((_, n) => n).filter(n => !S.towers[n] && !S.fechada.has(n) && !ARMA_SPOT[n]), tipo = tiposOk()[0];
  const chega = n => { const [x, y] = SPOTS[n], r = rangeOf({ type:tipo, lvl:1, spot:n })*.9; for (let d = 0; d < TOTAL; d += 8) { const p = at(d); if (Math.hypot(p[0] - x, p[1] - y) < r) return d; } return TOTAL; };   // quanto de estrada o monstro anda até entrar no alcance
  TOUR.spot = livre.map(n => [chega(n), n]).sort((a, b) => a[0] - b[0])[0][1];
  // os lugares bons que o tour acende: esse (a torre atira primeiro) e os dois que pegam mais estrada dentro do alcance
  const pega = n => { const [x, y] = SPOTS[n], r = rangeOf({ type:tipo, lvl:0, spot:n }); let c = 0; for (let d = 0; d < TOTAL; d += 8) { const p = at(d); if (Math.hypot(p[0] - x, (p[1] - y)*1.15) < r) c++; } return c; };
  const Q = livre.filter(n => n !== TOUR.spot).map(n => [pega(n), n]).sort((a, b) => b[0] - a[0]);
  TOUR.bons0 = [TOUR.spot, ...Q.filter(q => q[0] >= Q[0][0]*.6).map(q => q[1])]; TOUR.bons = tourEspalha(TOUR.bons0).slice(0, 3); TOUR.bonsQ = null; }   // bons0: os candidatos em ordem (mais estrada primeiro; quem pega pouca estrada não entra); acesos ficam dois ou três, escolhidos no primeiro desenho (tourEscolhe)
// tudo = true (Pular): não mostra mais nenhuma das partes
function tourFim(tudo) { const p = TOUR.parte; if (!p) return; if (tudo) tourConta('pulou ');
  Object.assign(TOUR.visto, tudo ? { chegada:1, saguao:1, partida:1 } : { [p === 'partida' && S.duelo ? 'duelo' : p]:1 });   /* o tour inteiro ainda aparece na partida normal */ SAVE.set('tour', { ...SAVE.get('tour', {}), ...TOUR.visto });
  TOUR.parte = null; if (p === 'partida') S.sel = null; }
function tourProximo() { TOUR.L = tourCabe(TOUR.L, TOUR.i); if (TOUR.i >= TOUR.L.length - 1) { tourFim(); return; }
  TOUR.de = TOUR.L[TOUR.i].alvo ? TOUR.luz : null; TOUR.i++; TOUR.t0 = UI.t; const p = TOUR.L[TOUR.i]; if (p.entra) p.entra(); tourConta(); }
// medição (medir.js): cada passo visto (o número é o da lista inteira, igual em toda partida), e em qual a pessoa pulou
const tourConta = (o = '') => window.medir?.('tour', `${o}${TOUR.parte} ${TOUR_PASSOS[TOUR.parte].indexOf(TOUR.L[TOUR.i]) + 1} ${TOUR.L[TOUR.i].titulo.replace(/[^\p{L}\d ]/gu, '')}`, performance.now()/1000);
const tourCedo = () => UI.t - TOUR.t0 < TOUR_ENTRA;   // toque duplo não pula um passo
const tourAvanca = () => { if (!tourCedo()) tourProximo(); };
function tourRever() { Carga.quando(() => { SAVE.set('tour', { rever:1 }); Object.assign(TOUR, { parte:null, visto:{}, meio:null }); S.paused = false; go('menu'); }); }   // aberto pela pausa: o Continuar não pode cair na tela Pausado. Espera a carga (carga.js): sem ela o guia não aparece
// quem já jogava antes de o tour existir não o recebe
function tourVeterano() { if (SAVE.get('tour', null) == null && ['cristais', 'melhor', 'melhor:pantano', 'trilha', 'fases'].some(k => SAVE.get(k, null) != null)) SAVE.set('tour', { chegada:1, saguao:1, partida:1 }); }
// o jogo fica parado durante o tour, mas a obra da primeira torre anda até assentar na plataforma: sem isso ela congelava no ar, no meio da queda
function tourObra(dt) { const t = S.towers[TOUR.spot]; if (t && !(t.obra > 0)) t.lvlT = Math.max(0, (t.lvlT || 0) - dt);   /* o brilho de "ficou pronta" também termina */
  if (t && S.fx.length) { const some = f => f.kind === 'poeira' || f.kind === 'boom'; for (const f of S.fx) if (some(f)) f.t += dt; S.fx = S.fx.filter(f => !some(f) || f.t < (f.kind === 'boom' ? .32 : .7)); }   // o clarão e a poeira da obra também terminam (inclusive os da obra que acaba no meio do tour)
  if (!t || !(t.obra > 0) || t.sobe) return;
  const resta = t.obraMax - Math.min(1.05, t.obraMax*.45); if (t.obra > resta) t.obra = Math.max(resta, t.obra - dt);   // 1,05 s: queda e poeira
  else if (tourPodeSubir() && (t.obra -= dt) <= 0) obraPronta(t); }   // sobrou ouro para melhorar: a obra vai até o fim, para o passo de melhorar achar a torre pronta
// a cada quadro: começa a parte que falta e anda quando o jogador fez o que o passo pedia
function tourVigia(dt = 0) {
  if (!TOUR.pronto) { TOUR.pronto = true; tourVeterano(); }
  if (TOUR.parte === 'partida' && TOUR.S !== S) TOUR.parte = null;   // Reiniciar: partida nova, tour do começo
  if (!TOUR.parte) { const f = TOUR_TESTE ? null : tourFalta(); if (f) tourComecar(f); return; }
  if (UI.screen !== tourTela()) { if (TOUR.parte === 'partida') TOUR.meio = { S, i:TOUR.i }; TOUR.parte = null; return; }
  if (S.paused && TOUR.parte === 'partida') return;
  if (TOUR.parte === 'partida') tourObra(dt);
  const p = TOUR.L[TOUR.i];
  if (p.feito && p.feito()) tourProximo(); else if ((p.alvo === tourMenu || p.soSubir) && S.sel == null) { TOUR.i--; TOUR.t0 = UI.t; } }

// ---- toque ---- (os botões do cartão passam pela lista de botões da tela, como os outros). Devolve true quando o toque ficou no tour
function tourToque(px, py, x, y) { if (!tourAtivo()) return false; const p = TOUR.L[TOUR.i], a = TOUR.alvoPx; if (tourCedo()) return true;
  const dentro = a && px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h;
  const acao = tourAcao(p); if (p.passa && p.passa(x, y)) { if (!acao) tourFim(); return false; }   // o jogo recebe o toque
  if (p.pega) { p.pega(x, y); return true; }   // vários lugares acesos: o passo vê em qual o dedo caiu
  if (dentro && p.toque && acao) { p.toque(); return true; }
  if (!acao) { SFX.play('toque'); tourProximo(); } return true; }
function tourTecla(e) { if (!tourAtivo()) return; const p = TOUR.L[TOUR.i];
  if (e.key === 'Escape') tourFim(true); else if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { if (!tourAcao(p) && !e.repeat) tourAvanca(); } else return; e.preventDefault(); e.stopImmediatePropagation(); }   // ligada no index.html

// ---- desenho ----
const tourCx = r => [r.x + r.w/2, r.y + r.h/2];
function tourCaixa(r, raio) { const [cx, cy] = tourCx(r); ctx.save(); ctx.translate(cx, cy); ctx.transform(1, 0, r.inc, 1, 0, 0); ctx.translate(-cx, -cy); ctx.roundRect(r.x, r.y, r.w, r.h, raio); ctx.restore(); }   // só o traço, com a inclinação do retângulo (a dos cartões, ou reto na beirada)
// onde o cartão fica: ao lado, embaixo ou em cima da luz, sem cobrir nada dela e sem sair da tela
// Entre os lugares que servem, da mesma largura, fica o que não morde o painel da partida (cobrir só um pedaço da contagem deixava "10s" colado no cartão): para isso o cartão também desliza ao longo da luz
function tourLugar(b, a, alt, H = TOUR.parte === 'partida' && UI.screen === 'game' ? tourHud() : []) { let sobra = null, bons = [], limpo = false;
  for (const G of [30, 14, 8]) for (const w of TOUR_LARG) { if (limpo || bons.length && w === TOUR_LARG[2]) continue;   /* o cartão mais estreito (texto em muitas linhas) só entra quando nenhum outro cabe */   /* tela pequena com a luz longe da beirada: antes de cobrir a luz, tenta de novo colado nela */ const h = alt(w), cx = a.x + a.w/2, cy = a.y + a.h/2, px = v => Math.max(b.x, Math.min(b.x + b.w - w, v)), py = v => Math.max(b.y, Math.min(b.y + b.h - h, v));
    const ys = [py(cy - h/2), py(a.y), py(a.y + a.h - h)]; for (let v = a.y + 60 - h; v <= a.y + a.h - 60; v += 12) ys.push(py(v)); const xs = [px(cx - w/2), px(a.x), px(a.x + a.w - w)];   // no meio da luz, alinhado com uma ponta dela ou, de lado, em qualquer altura que ainda encoste nela
    const Gx = Math.max(G, Math.abs(TORTO)*h/2 + ({ 30:22, 14:20 }[G] || 6));   /* de lado, o cartão torto avança metade da inclinação: com 8 de vão a ponta dele passava por cima da moldura; 20 e 22: nem o chapéu do guia encosta no brilho dela */
    const L = [...ys.map(y => ['e', a.x + a.w + Gx, y]), ...ys.map(y => ['d', a.x - Gx - w, y]), ...xs.map(x => ['c', x, a.y + a.h + G]), ...xs.map(x => ['b', x, a.y - G - h])].map(([lado, x, y]) => ({ lado, r:R(x, y, w, h) }));   // lado = de onde sai a seta
    bons.push(...L.filter(({ r }) => r.x >= b.x - .5 && r.y >= b.y - .5 && r.x + r.w <= b.x + b.w + .5 && r.y + r.h <= b.y + b.h + .5)); limpo = bons.some(q => !tourMorde(q.r, H));
    sobra = { lado:null, r:R(cx > b.x + b.w/2 ? b.x : b.x + b.w - w, py(cy - h/2), w, h) };
    for (const y of ys) if (tourMorde(R(sobra.r.x, y, w, h), H) < tourMorde(sobra.r, H)) sobra.r = R(sobra.r.x, y, w, h); }   // mesmo sem canto livre, desvia do painel
  if (bons.length) { const m = bons.map(q => tourMorde(q.r, H)); return bons[m.indexOf(Math.min(...m))]; }
  const x0 = Math.min(b.x, UV[0] + 84), x1 = Math.max(b.x + b.w, UV[2] - 84);   // celular bem comprido: usa também as pontas da tela, longe do recorte da câmera
  return x1 - x0 > b.w + 1 ? tourLugar(R(x0, b.y, x1 - x0, b.h), a, alt, H) : sobra; }
const TOUR_PE = 82;   // altura da faixa dos botões (BH + 2×12)
const TOUR_COMUM = { pop:22, guia:176, titulo:34, larg:null }, TOUR_GRANDE = { pop:64, guia:230, titulo:42, larg:660 };   // quanto o guia passa do cartão, largura dele, letra do título; grande = boas-vindas
// a moldura da luz em volta do alvo (que vem em pixels da tela)
function tourLuzDe(alvo, mapa) { if (mapa) { const a = tourLuzDe(alvo), y0 = tourRetUT(alvo).y, e = Math.abs(a.inc)*a.h/2, c = Math.max(a.y, ...tourHud().filter(h => h.x < a.x + a.w + e && h.x + h.w > a.x - e && h.y < a.y && h.y + h.h + 4 > a.y && h.y + h.h + 4 <= y0 + 4).map(h => h.y + h.h + 4)); return { ...a, h:a.h - (c - a.y), y:c }; }   /* luz em cima do mapa: a folga de cima encolhe para a moldura não cortar os poderes */
  const inv = UT.inverse(), p0 = inv.transformPoint(new DOMPoint(alvo.x, alvo.y)), p1 = inv.transformPoint(new DOMPoint(alvo.x + alvo.w, alvo.y + alvo.h)), F = SP.sm;
  // 12 de folga: cabe o selo "!" dos botões; a moldura nunca sai da tela. Se inclinada ela cortaria um item colado na beirada (vida, onda), fica reta
  const caixa = (inc, m) => { const y0 = Math.max(UV[1] + m, p0.y - F), y1 = Math.min(UV[3] - m, p1.y + F), mx = m + (y1 - y0)*Math.abs(inc)/2, x0 = Math.max(UV[0] + mx, p0.x - F), x1 = Math.min(UV[2] - mx, p1.x + F); return { x:x0, y:y0, w:x1 - x0, h:y1 - y0, inc }; };
  const a = caixa(TORTO, 8); if (a.x <= p0.x - 8 && a.x + a.w >= p1.x + 8) return a; const c = caixa(0, 8); return c.x > p0.x || c.x + c.w < p1.x || c.y > p0.y || c.y + c.h < p1.y ? caixa(0, 4) : c; }   // 8 da beirada da tela; 4 só quando o painel aceso já está colado nela
// Lugar aceso só fica se, escolhido, os cartões seguintes (escolher a torre, melhorar) acham onde ficar sem cobrir a luz. Em tela pequena um lugar no meio do mapa não deixa: sai da lista (o primeiro, o que atira antes, sempre fica)
// lugares acesos não ficam colados: as molduras de dois vizinhos se atropelam
const tourEspalha = L => L.reduce((K, n) => K.some(k => Math.abs(SPOTS[k][0] - SPOTS[n][0]) < 160 && Math.abs(SPOTS[k][1] - SPOTS[n][1]) < 104) ? K : [...K, n], []);
function tourServe(n, b, limpo) { const s0 = S.sel, sp0 = TOUR.spot, t0 = S.towers[n], H = tourHud(), cabe = P => { if (!P || !P.alvo) return true; const q = tourLugar(b, tourLuzDe(P.alvo(), true), tourAlt(P)); return !!q.lado && !(limpo && tourMorde(q.r, H)); }; let v = true;
  try { S.sel = TOUR.spot = n; v = cabe(TOUR.L[TOUR.i + 1]);
    if (v && !t0) { S.towers[n] = { type:tiposOk()[0], lvl:0, spot:n, obra:0, hp:TORRE_HP, cd:0, t:0, glow:0 }; try { v = cabe(TOUR.L.find(p => p.soSubir)); } catch (e) {} }   /* torre de mentira (inteira: machucada, o menu mostra consertar), só para medir a luz do passo de melhorar */
  } catch (e) {} finally { S.towers[n] = t0; S.sel = s0; TOUR.spot = sp0; } return v; }
function drawTour() { if (!tourAtivo()) return; const P = TOUR.L, p = P[TOUR.i], t = UI.t - TOUR.t0, k = ease(cl(t/TOUR_ENTRA)), b = screenBox();
  const alvo = p.alvo ? p.alvo() : null; AUD = []; UIB = []; SUPS = [];   // o que ficou embaixo do véu não recebe toque nem entra na conferência
  if (p.furos) { TOUR.alvoPx = null; tourVarios(p, t, k, b); return; }
  ctx.save(); ctx.setTransform(UT);
  // luz: vem do passo anterior (ou fecha de longe, no primeiro) e para em cima do alvo
  let a = null; TOUR.alvoPx = alvo;
  if (alvo) a = tourLuzDe(alvo, p.mapa);
  const de = TOUR.de || (a && { x:a.x - 160, y:a.y - 160, w:a.w + 320, h:a.h + 320, inc:a.inc }), anda = q => de[q] + (a[q] - de[q])*k, luz = a && { x:anda('x'), y:anda('y'), w:anda('w'), h:anda('h'), inc:anda('inc') }; TOUR.luz = luz;
  const veu = TOUR.i === 0 ? k : 1; ctx.beginPath(); ctx.rect(UV[0] - 2, UV[1] - 2, UV[2] - UV[0] + 4, UV[3] - UV[1] + 4); if (luz) tourCaixa(luz, 10); ctx.fillStyle = `rgba(14,10,30,${.74*veu})`; ctx.fill('evenodd');
  if (luz) { const pul = .5 + .5*Math.sin(UI.t*4); ctx.beginPath(); tourCaixa(luz, 10); ctx.lineWidth = a.inc ? 4 : 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();   // moldura branca, como a do cartão do modo
    const o = 5 + 6*pul; ctx.beginPath(); tourCaixa({ x:luz.x - o, y:luz.y - o, w:luz.w + 2*o, h:luz.h + 2*o, inc:luz.inc }, 10 + o); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${.5*(1 - pul)})`; ctx.stroke(); }
  tourCartao(b, a, p, t); ctx.restore(); }
// ---- o passo dos lugares acesos (dica de posição) ----
// O véu abre no alcance de cada lugar, com o anel tracejado do jogo, e a plataforma ganha a moldura do tour. O cartão desse passo é menor e sem o guia:
// com o cartão comum (530×312) não sobra canto livre entre dois ou três círculos de alcance em nenhum celular
const TOUR_M = 12;   // folga entre o cartão e os círculos
const tourNaUT = (x, y) => UT.inverse().transformPoint(WT.transformPoint(new DOMPoint(x, y)));
const tourRetUT = q => { const inv = UT.inverse(), a = inv.transformPoint(new DOMPoint(q.x, q.y)), c = inv.transformPoint(new DOMPoint(q.x + q.w, q.y + q.h)); return R(a.x, a.y, c.x - a.x, c.y - a.y); };   // retângulo em pixels da tela → unidades da interface
const tourElipse = f => { const c = tourNaUT(f.x, f.y), e = tourNaUT(f.x + f.r, f.y + f.r/1.15); return { n:f.n, cx:c.x, cy:c.y, rx:e.x - c.x, ry:e.y - c.y }; };   // o círculo de alcance, em unidades da interface
const tourBate = (r, e, m = 0) => { const px = Math.max(r.x, Math.min(r.x + r.w, e.cx)), py = Math.max(r.y, Math.min(r.y + r.h, e.cy)); return ((px - e.cx)/(e.rx + m))**2 + ((py - e.cy)/(e.ry + m))**2 < 1; };   // o retângulo entra no círculo (com folga m)?
// as peças do painel da partida (vida e ouro, cada botão, cada poder, o botão da onda com a etiqueta de ouro, a bandeira da onda, a placa da contagem): o cartão que cobre só um pedaço de uma delas deixa a sobra colada nele ("10s", "19")
function tourHud() { const hs = HUD.s, b = BTN.wave, bola = (q, c = 0, d = 0) => [q.x - q.r, q.y - q.r - c, q.x + q.r, q.y + q.r + d];
  return [[HUD.x - 4*hs, HUD.y, HUD.x + (PAINEL.w - 14)*hs, HUD.y + 48*hs], ...[BTN.pause, BTN.speed, BTN.sound].map(q => bola(q, 0, 10*hs)) /* 10: a borda de baixo do botão */, ...habBtns().map(q => bola(q, 0, 8*hs)), bola(b, 30*hs),
    ...(BAR.on ? [] : [(o => [o.x, o.y - 22*hs, o.x + 48*hs, o.y + 22*hs])(ondaBaixo()), [b.x - b.r - 14*hs - (b.placa || Math.min(200, ondaLivre()))*hs, b.y - 26*hs, b.x - b.r - 12*hs, b.y + 26*hs]])].map(q => tourRetUT(tourMapa(...q))); }
const tourMorde = (r, H) => H.filter(h => r.x < h.x + h.w + 4 && h.x - 4 < r.x + r.w && r.y < h.y + h.h + 4 && h.y - 4 < r.y + r.h && !(h.x >= r.x + Math.abs(TORTO)*r.h/2 + 4 && h.y >= r.y + 4 && h.x + h.w <= r.x + r.w - Math.abs(TORTO)*r.h/2 - 4 && h.y + h.h <= r.y + r.h - 4)).length;   // peças cobertas pela metade ou coladas no cartão (4 de folga; o cartão é torto: as pontas dele não cobrem)
// as formas do cartão: faixa (título e Pular na mesma linha; texto em uma linha ou em duas) e coluna (botão embaixo), a que couber
function tourFormas(p) { const txt = typeof p.texto === 'function' ? p.texto() : p.texto, menor = (n, de, ate) => { let w = de; while (w < ate && lines(txt, 24, w).length > n) w += 8; return w; };
  return [[true, menor(1, 400, 700)], [true, menor(2, 400, 700)], [false, menor(2, 300, 500)]].map(([faixa, tw]) => ({ faixa, w:tw + 2*SP.lg, h:SP.md + (faixa ? BH : Math.round(34*1.3)) + SP.xs + tourPara(txt, 24, tw).h + SP.md + (faixa ? 0 : TOUR_PE) })); }
// Quais lugares acendem e onde o cartão fica, de uma vez: dois ou três dos candidatos (o primeiro, onde a torre atira antes, sempre), sem dois colados, e um canto para o cartão que não cubra nenhum círculo.
// Na ordem: nenhum círculo cortado pela beirada de baixo; nenhum círculo acendendo um pedaço do painel (poderes, contagem); cartão que não morde o painel (neste passo, depois nos seguintes); três acesos; nenhum cortado pelas outras beiradas; os que pegam mais estrada; a faixa antes da coluna; mais longe dos círculos.
// Lugar só entra se, escolhido, os cartões seguintes (escolher a torre, melhorar) acham onde ficar sem cobrir a luz (tourServe)
function tourEscolhe(p, b) { const C0 = TOUR.bons0.filter((m, i) => i === 0 || tourServe(m, b)), C = tourEspalha(C0).length > 1 ? C0 : TOUR.bons0, sujo = new Set(C.filter((m, i) => i && !tourServe(m, b, true))), E = new Map(p.furos(C).map(f => [f.n, tourElipse(f)])), F = tourFormas(p), H = tourHud();
  const x0 = Math.min(b.x, UV[0] + 84), x1 = Math.max(b.x + b.w, UV[2] - 84), fora = e => (e.cy - e.ry < UV[1]) + (e.cx - e.rx < UV[0]) + (e.cx + e.rx > UV[2]), grade = (a, z) => { const L = []; for (let v = a; v < z; v += 16) L.push(v); L.push(z); return L; };
  const grupos = []; for (let i = 1; i < C.length; i++) { grupos.push([C[0], C[i]]); for (let j = i + 1; j < C.length; j++) grupos.push([C[0], C[i], C[j]]); }
  const menos = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
  for (const m of [TOUR_M, 0, -40, -80, -160, -1e4]) { let melhor = null;   // sem canto livre (tela fora do comum): aceita cobrir um pouco, o mínimo que der
    for (const G of grupos.filter(G => tourEspalha(G).length === G.length)) { const L = G.map(n => E.get(n)), base = [L.filter(e => e.cy + e.ry > UV[3] + 1).length, H.filter(h => L.some(e => tourBate(h, e))).length ? 1 : 0], resto = [G.filter(n => sujo.has(n)).length, -G.length, L.reduce((s, e) => s + fora(e), 0)], soma = G.reduce((s, n) => s + C.indexOf(n), 0);
      F.forEach((f, fi) => { for (const y of grade(b.y, b.y + b.h - f.h)) for (const x of grade(x0, x1 - f.w)) { const r = R(x, y, f.w, f.h); if (L.some(e => tourBate(r, e, m))) continue;
        const nota = [...base, tourMorde(r, H), ...resto, soma, x < b.x || x + f.w > b.x + b.w ? 1 : 0, fi, L.some(e => tourBate(r, e, 24)) ? 2 : L.some(e => tourBate(r, e, 44)) ? 1 : 0]; if (!melhor || menos(nota, melhor.nota)) melhor = { nota, G, r, faixa:f.faixa }; } }); }
    if (melhor) return melhor; }
  return { G:C.slice(0, 1), r:R(b.x, b.y, F[0].w, F[0].h), faixa:true }; }   // só um lugar livre no mapa
function tourVarios(p, t, k, b) { const moldura = f => ({ ...tourRetUT(tourMapa(f.x - TOUR_MEIA, f.y - 48, f.x + TOUR_MEIA, f.y + 42)), inc:0 });
  // a escolha fecha aqui, uma vez por tamanho de tela (e de novo quando a letra do jogo termina de carregar: a largura do texto muda)
  { const q = [b.w, b.h, HUD.s, UV.join(), document.fonts.status].join('x'); if (TOUR.bonsQ !== q) { TOUR.bonsQ = q; const e = tourEscolhe(p, b); TOUR.bons = e.G; TOUR.forma = e; } }
  const L = p.furos(), veu = TOUR.i === 0 ? k : 1, pul = .5 + .5*Math.sin(UI.t*4), tela = [UV[0] - 2, UV[1] - 2, UV[2] - UV[0] + 4, UV[3] - UV[1] + 4];
  ctx.save(); ctx.save();
  for (const f of L) { ctx.beginPath(); ctx.setTransform(UT); ctx.rect(...tela); ctx.setTransform(WT); ctx.ellipse(f.x, f.y, f.r, f.r/1.15, 0, 0, 7); ctx.clip('evenodd'); }   // fora de todos os alcances
  ctx.setTransform(UT); ctx.fillStyle = `rgba(14,10,30,${.74*veu})`; ctx.fillRect(...tela); ctx.restore();
  // peça do painel que cai dentro de um círculo (poderes, contagem): fica inteira apagada, em vez de metade acesa
  const elipse = f => ctx.ellipse(f.x, f.y, f.r, f.r/1.15, 0, 0, 7), E = L.map(tourElipse), P = tourHud().filter(h => E.some(e => tourBate(h, e))), peca = h => ctx.roundRect(h.x, h.y, h.w, h.h, h.w < h.h*1.4 ? h.w/2 : 6);
  if (P.length) { ctx.save(); ctx.setTransform(UT); ctx.beginPath(); P.forEach(peca); ctx.clip(); ctx.setTransform(WT); ctx.beginPath(); for (const f of L) { ctx.moveTo(f.x + f.r, f.y); elipse(f); } ctx.clip(); ctx.setTransform(UT); ctx.fillStyle = `rgba(14,10,30,${.74*veu})`; ctx.fillRect(...tela); ctx.restore(); }
  // o tracejado só por fora: onde dois círculos se cruzam ele riscava a plataforma do vizinho
  ctx.globalAlpha = k;
  for (const f of L) { ctx.save(); for (const o of L) if (o !== f) { ctx.beginPath(); ctx.setTransform(UT); ctx.rect(...tela); ctx.setTransform(WT); elipse(o); ctx.clip('evenodd'); }
    for (const h of P) { ctx.setTransform(UT); ctx.beginPath(); ctx.rect(...tela); peca(h); ctx.clip('evenodd'); }
    ctx.setTransform(WT); ctx.beginPath(); elipse(f); ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  ctx.setTransform(UT); const caixas = L.map(moldura);
  for (const c of caixas) { ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 10); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    const o = 5 + 6*pul; ctx.beginPath(); ctx.roundRect(c.x - o, c.y - o, c.w + 2*o, c.h + 2*o, 10 + o); ctx.strokeStyle = `rgba(255,255,255,${.5*(1 - pul)})`; ctx.stroke(); }
  ctx.globalAlpha = 1; TOUR.luz = caixas[Math.max(0, L.findIndex(f => f.n === TOUR.spot))] || null;
  TOUR.cobre = E.some(e => tourBate(TOUR.forma.r, e));   // para o teste: o cartão nunca fica em cima de um círculo
  TOUR.corte = E.filter(e => e.cy + e.ry > UV[3] + 1).length;   // para o teste: círculos cortados pela beirada de baixo
  tourCartaoMenor(TOUR.forma, p, t); ctx.restore(); }
// o cartão menor, sem o guia: mesma placa escura inclinada, mesmas letras e o mesmo botão dos outros
function tourCartaoMenor({ r:c, faixa }, p, t) { const txt = typeof p.texto === 'function' ? p.texto() : p.texto, e = cl((t - .08)/.28), [cx, cy] = tourCx(c), s = .92 + .08*easeBack(e), pe = c.y + c.h - TOUR_PE;
  ctx.save(); ctx.globalAlpha = cl(e*1.6); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  const g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h); g.addColorStop(0, '#2b2832'); g.addColorStop(1, '#1f1d24');
  torto(c, () => { ctx.beginPath(); ctx.roundRect(c.x, c.y + 4, c.w, c.h, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 6); ctx.fillStyle = g; ctx.fill();
    if (!faixa) { ctx.beginPath(); ctx.roundRect(c.x, pe, c.w, TOUR_PE, [0, 0, 6, 6]); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(c.x + 4, c.y + 1, c.w - 8, 2); });
  sup(c, '#000', false);
  const bw = 140, tx = c.x + SP.lg, tw = c.w - 2*SP.lg, ZT = 34, th = Math.round(ZT*1.3), linha = faixa ? BH : th, ty = c.y + SP.md, by = faixa ? ty : pe + SP.sm;
  dlabel(p.titulo, R(tx, ty, tw - (faixa ? bw + SP.sm : 0), th), ZT, { align:'left', fill:'#ffd23f', box:c });
  ESCURO++; tourPara(txt, 24, tw).draw(R(tx + ZT*.12, ty + linha + SP.xs, tw, 0), c); ESCURO--;
  const f = btn3d(R(c.x + c.w - SP.lg - bw, by, bw, BH), BT.cinza, () => tourFim(true), { box:c, group:'tour', label:'botão Pular' }); dlabel('Pular', R(f.x + SP.xs, f.y, f.w - 2*SP.xs, f.h), 28, { box:f, parent:true });
  tourPontos(tx + (faixa ? ZT*.12 : 0), faixa ? ty + th + 4 : by + BH/2 - 4); ctx.restore(); }
// os pontinhos dos passos. O passo de melhorar (que só entra com ouro) divide o ponto com o anterior: a conta não muda no meio do tour
function tourPontos(x, y) { const fixo = p => !p.quando, n = TOUR.L.filter(fixo).length, eu = TOUR.L.slice(0, TOUR.i + 1).filter(fixo).length - 1;
  for (let i = 0; n > 1 && i < n; i++) { const w = i === eu ? 20 : 8; ctx.beginPath(); ctx.roundRect(x, y, w, 8, 4); ctx.fillStyle = i === eu ? '#ffffff' : `rgba(255,255,255,${i < eu ? .6 : .25})`; ctx.fill(); x += w + 6; } }
// texto em linhas parelhas: a menor largura que não aumenta o número de linhas. Guardado: medir letra a cada quadro pesa no celular
function tourPara(txt, z, w) { const k = w + txt; if (TOUR.para.has(k)) return TOUR.para.get(k);
  const sos = q => lines(txt, z, q).reduce((v, s, i, L) => v + (s.includes(' ') || L.length < 2 ? 0 : i < L.length - 1 ? 2 : 1), 0), n = lines(txt, z, w).length; let l = w;   // sos: linhas de uma palavra só ("Quando" sozinho no alto, "melhorar." sozinho embaixo); no fim pesa menos
  for (let q = w - 6; q > w*.6 && lines(txt, z, q).length === n; q -= 6) if (sos(q) <= sos(l)) l = q;
  const P = Para(txt, z, l, { align:'left' }); if (document.fonts.status === 'loaded') TOUR.para.set(k, P); return P; }
// seta do cartão para a luz; some quando a luz está na diagonal, porque apontaria para o vazio
function tourSeta(c, a, lado, pe) { const m = 26, deitada = lado === 'e' || lado === 'd', [ax, ay] = tourCx(a);
  const lo = deitada ? Math.max(c.y + m, a.y) : Math.max(c.x + m, a.x), hi = deitada ? Math.min(c.y + c.h - m, a.y + a.h) : Math.min(c.x + c.w - m, a.x + a.w); if (lo > hi) return;
  const v = Math.max(lo, Math.min(hi, deitada ? ay : ax)), [x, y, dx, dy] = { e:[c.x + 1, v, -1, 0], d:[c.x + c.w - 1, v, 1, 0], c:[v, c.y + 1, 0, -1], b:[v, c.y + c.h - 1, 0, 1] }[lado];
  ctx.beginPath(); ctx.moveTo(x + dy*12, y + dx*12); ctx.lineTo(x + dx*16, y + dy*16); ctx.lineTo(x - dy*12, y - dx*12); ctx.closePath(); ctx.fillStyle = lado === 'b' || (deitada && v > pe) ? '#16141a' : '#2b2832'; ctx.fill(); }
function tourAlt(p) { const txt = typeof p.texto === 'function' ? p.texto() : p.texto, M = p.grande ? TOUR_GRANDE : TOUR_COMUM;   // altura do cartão para cada largura
  return w => M.pop + SP.md + Math.round(M.titulo*1.3) + SP.xs + Math.max(tourPara(txt, 24, w - M.guia - SP.sm - SP.lg - SP.xs).h, 2*ENTRE_T(24)) + SP.md + TOUR_PE; }
function tourCartao(b, a, p, t) { const txt = typeof p.texto === 'function' ? p.texto() : p.texto, M = p.grande ? TOUR_GRANDE : TOUR_COMUM, ZT = M.titulo, ZP = 24, W0 = M.larg || TOUR_LARG[0];
  const corpo = w => tourPara(txt, ZP, w - M.guia - SP.sm - SP.lg - SP.xs), alt = tourAlt(p);
  const lug = a ? tourLugar(b, a, alt) : { lado:null, r:R(b.x + (b.w - W0)/2, b.y + (b.h - alt(W0))/2, W0, alt(W0)) };
  TOUR.cobre = !!a && lug.r.x < a.x + a.w && a.x < lug.r.x + lug.r.w && lug.r.y < a.y + a.h && a.y < lug.r.y + lug.r.h;   // para o teste: o cartão nunca fica em cima da luz
  const e = cl((t - .08)/.28), q = lug.r, c = R(q.x, q.y + M.pop, q.w, q.h - M.pop), pe = c.y + c.h - TOUR_PE, [cx, cy] = tourCx(c), s = .92 + .08*easeBack(e);
  ctx.save(); ctx.globalAlpha = cl(e*1.6); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  // cartão escuro inclinado, com a faixa dos botões mais escura e a seta para a luz
  const g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h); g.addColorStop(0, '#2b2832'); g.addColorStop(1, '#1f1d24');
  torto(c, () => { ctx.beginPath(); ctx.roundRect(c.x, c.y + 4, c.w, c.h, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 6); ctx.fillStyle = g; ctx.fill();
    if (a && lug.lado) tourSeta(c, a, lug.lado, pe);
    ctx.beginPath(); ctx.roundRect(c.x, pe, c.w, TOUR_PE, [0, 0, 6, 6]); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(c.x + 4, c.y + 1, c.w - 8, 2); });
  sup(c, '#000', false);
  // o guia: busto apoiado na faixa, passando um pouco do alto do cartão; respira devagar. Corta em .64 da altura, acima dos frascos do cinto
  const im = IM.guia; if (im) { const mw = M.guia, esc = mw/im.width, mh = Math.min(pe - q.y, im.height*esc*.64), mx = c.x + mw/2, bob = 1.5*Math.sin(UI.t*2.4); ctx.save(); ctx.beginPath(); ctx.rect(mx - mw/2 - 4, pe - mh - 8, mw + 8, mh + 8); ctx.clip(); ctx.drawImage(im, mx - mw/2, pe - mh + 2 + bob, mw, im.height*esc); ctx.restore(); }
  const tx = c.x + M.guia + SP.sm, tw = c.x + c.w - SP.lg - tx, ty = c.y + SP.md, box = R(tx, c.y, tw + SP.xs, c.h);
  dlabel(p.titulo, R(tx, ty, tw, Math.round(ZT*1.3)), ZT, { align:'left', fill:'#ffd23f', box }); ESCURO++; corpo(c.w).draw(R(tx + ZT*.12, ty + Math.round(ZT*1.3) + SP.xs, tw, 0), box); ESCURO--;
  // faixa: passos, Pular e o botão que segue
  const bw = 140, by = pe + SP.sm, bx = c.x + c.w - SP.md - bw, bot = (s, x, cor, fn) => { const f = btn3d(R(x, by, bw, BH), cor, fn, { box:c, group:'tour', label:`botão ${s}` }); dlabel(s, R(f.x + SP.xs, f.y, f.w - 2*SP.xs, f.h), 28, { box:f, parent:true }); };
  if (tourAcao(p)) bot(p.sair || 'Pular', bx, BT.cinza, () => { if (!p.sair) tourFim(true); else if (!tourCedo()) { if (p.sai) p.sai(); else tourFim(); } }); else { bot('Pular', bx - SP.sm - bw, BT.cinza, () => tourFim(true)); bot(p.botao || 'Próximo', bx, BT.amarelo, tourAvanca); }
  tourPontos(c.x + SP.md, by + BH/2 - 4); ctx.restore(); }
