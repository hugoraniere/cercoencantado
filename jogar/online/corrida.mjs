// Corrida das Ondas ao vivo, em rede. As regras estão em regras/corrida.mjs; aqui só telas e toques. Cada um cuida da sua vila; a do rival corre num quadro, sem toque.
import { Corrida, DURA, ONDAS, OURO } from './regras/corrida.mjs?v=de519b49'; import { TORRES } from './regras/comum.mjs?v=de519b49'; import { procurar } from './fila.mjs?v=de519b49'; import { EU, ENTRA, AMIGO, PROVA, escolhe3, etiquetas, porTras, procura, procurando, prepara, mostraFim, ligaSair, quebrou, avisaJogo, telaErro, salaPorCodigo, avisosDaRede, fantasmas, custoPedido, meio, vejo, textoFim } from './tela.mjs?v=de519b49';
const T = {}, CHAMADO = ENTRA.chamado, relogio = s => `${Math.floor(s/60)}:${String(s % 60).padStart(2, '0')}`, FAZ = { mira:'Acerta de longe', fogo:'Acerta vários', gelo:'Deixa lento', mago:'A mais barata' }; let minhas = ['mira', 'fogo', 'gelo'];
try {
if (!AMIGO) T.sag = saguao({ nome:'Corrida das Ondas', estado:'As mesmas ondas para os dois, ao vivo', arte:'modos/pantano.webp', cor:'#12383a', pos:'62% 50%', selo:'Novo' }); T.busca = procurando();
T.torres = escolher3('torres', CHAMADO ? 'Seu amigo chamou!' : 'Escolha suas torres', CHAMADO ? 'Corrida: escolha 3 torres.' : 'As 3 torres que você vai usar.', TORRES.map(k => [k, TORRE[k].n, FAZ[k], TORRE[k].i, TORRE[k].c]),
  [['missoes/onda.webp', 'As ondas são iguais para os dois.'], ['hud/ic_obra.webp', 'Toque numa plataforma para construir.'], ['ui/ui_trofeu.webp', `Em ${DURA/60} minutos, ganha quem passar mais ondas.`], ['hud/coracao.webp', 'Se o seu portão cair, você perde na hora.']], CHAMADO ? 'Entrar no duelo' : AMIGO ? 'Continuar' : 'Procurar adversário');
Object.assign(T, ENTRA.T); const DAS_ONDAS = ['corposeco', 'sapo', 'ipupiara'];   // os monstros das ondas (regras/corrida.mjs)
T.jogo = tela('jogo', `${hud(EU, 1, OURO)}<div class="pista"><div class="ln ele"></div><div class="ln eu"></div>${Array.from({ length:ONDAS }, (_, i) => `<div class="no" style="left:${(i + .5)/ONDAS*100}%">${i + 1}</div>`).join('')}<div class="cor ele"></div><div class="cor eu"></div></div>
  <div class="canto"><button class="volta" data-sai><span>Sair</span></button></div><div class="alvo"><img src="${A}hud/bandeira.webp" alt=""><span class="fa"></span></div><div class="jt riv"><span class="jn"></span><img src="${A}hud/coracao.webp" alt="vida do portão"><span class="v1">100</span></div>`, 'jogo');
etiquetas(T); const dele = new Arena('pantano' + PROVA), meu = new Arena('pantano' + PROVA); porTras([dele, meu], [...minhas, ...DAS_ONDAS], TORRES); window.__arenas = { meu, dele }; avisaJogo('pronto');
window.__olhos = () => { const t = $('.tela.on')?.dataset.t; return { t:t === 'torres' ? 'horda' : t === 'jogo' ? 'corre' : t, on:T.jogo.classList.contains('on') && !!window.__rede?.valendo && !mapas.classList.contains('trava'), pvp:T.sag && meio($('[data-pvp]', T.sag)), pronto:meio($('[data-pronto]', T.torres)), escolhas:[...T.torres.querySelectorAll('.bicho')].map(b => [b.dataset.k, b.classList.contains('on'), meio(b)]), ...(t === 'jogo' && window.__jogo ? { ouro:+$('.ouro', T.jogo).textContent, tempo:window.__jogo.tempo, meu:vejo(meu, true), minhas } : {}) }; };
let { rede, sala, ELE, erro } = await (AMIGO ? comAmigo() : comRobo()); if (erro) { mostra(telaErro(erro)); throw new Error('sala: ' + erro); }
dele.time('verm', null); meu.time('azul', null); for (let s = sala; s;) { s = await partida(s); if (!s && ENTRA.depois) { const r = await ENTRA.depois(); if (r.erro) { mostra(telaErro(r.erro)); break; } ({ rede, ELE } = r); s = r.sala; } }

// ---- como se chega ao adversário ----
async function comRobo() { mostra(T.sag); await comecou(); await escolha($('[data-pvp]', T.sag)); minhas = await escolhe3(T.torres, minhas); return procura(T, 'corrida', minhas); }
async function comAmigo() {
  await comecou(); if (ENTRA.antes) return salaPorCodigo(T, 'corrida', minhas, ENTRA.codigo, ENTRA.antes); if (ENTRA.procurar) return procurar(T, 'corrida', T.torres, minhas);
  minhas = await escolhe3(T.torres, minhas); return salaPorCodigo(T, 'corrida', minhas, ENTRA.codigo);
}

// ---- uma partida, do frente a frente ao resultado. Devolve a sala da revanche, se houver ----
async function partida(sala) {
const lado = sala.lado, outro = 1 - lado, V = [meu.J.__sim, dele.J.__sim], jogo = new Corrida(lado ? V.reverse() : V, { semente:sala.semente, hordas:sala.jogadores.map(j => j.horda) }), comeca = prepara(rede, jogo); window.__FIM = null; minhas = sala.jogadores[lado].horda; meu.J.__pede = j => { rede.joga(j); };
let fim = null; const fimDe = m => m.o === 'fim' ? m : { v:-1, por:'reiniciou' }, acabou = rede.proxima('fim', 'fechou').then(m => { fim = fimDe(m); });
const vs = frenteAFrente({ p:EU, torres:minhas, linha:'Suas torres' }, { p:ELE, torres:sala.jogadores[outro].horda, linha:rede.contra === 'robo' ? 'Treino' : 'Ao vivo' }, 'pantano/mapa.webp'); etiquetas({ vs });
const jt = $('.jt', T.jogo), alvo = $('.alvo', T.jogo), pista = $('.pista', T.jogo); poe(T.jogo, '.jn', ELE.n);
// a ficha do tempo e o quadro do rival procuram onde não tapam plataforma nem estrada; refeito quando o celular gira
function mede() { meu.cheia(true); alvo.style.cssText = ''; poe(T.jogo, '.fa', '2:00  Rival +10 ondas');   /* mede com a frase mais larga: a ficha cresce no meio da partida */ const topo = meu.SPOTS.some((p, i) => { if (meu.ARMA[i]) return false; const [x, y, k] = meu.px(...p), b = alvo.getBoundingClientRect(); return b.right > x - 46*k && b.left < x + 46*k && b.top < y + 26*k && b.bottom > y - 26*k; }); if (topo) Object.assign(alvo.style, { bottom:'auto', top:'82px' });
  const ret = [...['.hud', '.canto', '.alvo', '.pista'].map(s => retangulo($(s, T.jogo))), retangulo($('.sim'))], q = meu.livre(ret); jt.style.display = q ? '' : 'none'; dele.liga(!!q); if (q) { dele.janela(q, 'riv'); dele.J.__cada = 2; etiqueta(jt, q); } meu.desvia([...ret, ...(q ? [[q[0], q[1] - 26*U.u, q[2], q[3] + 26*U.u]] : [])]); }
let girou = 0; const emPe = () => innerHeight > innerWidth, gira = () => { clearTimeout(girou); girou = setTimeout(() => { if (!emPe()) mede(); }, 300); };
await Promise.all([mostraVs(vs, 1.6), espera(.3)]); while (emPe()) await espera(.2); const m0 = await comeca();
if (m0.o === 'ja') { mostra(T.jogo); meu.para(false); dele.para(false); meu.liga(true); mede(); addEventListener('resize', gira);
  (async () => { const c = el('<div class="conta"></div>', palco), t0 = performance.now(); mapas.classList.add('trava'); for (const n of ['3', '2', '1']) { const b = el(`<b class="on">${n}</b>`, c); while (performance.now() - t0 < (4 - n)*m0.em/3) await espera(.01); b.remove(); } mapas.classList.remove('trava'); const b = el('<b class="vai on">Já!</b>', c); await espera(.8); c.remove(); })();
  const preco = j => j[0] === 't' ? meu.ev(`custoTorre('${j[2]}')`) : 0, fimSair = ligaSair([$('[data-sai]', T.jogo)], rede, () => !!fim), avisa = avisosDaRede(rede, ELE), marca = fantasmas(rede, meu, T.jogo), nos = [...T.jogo.querySelectorAll('.no')], xs = [1, 1], vd = p => Math.max(0, Math.ceil(jogo.vilas[p].vida()));
  const tira = Rel.cada(dt => { const corre = rede.anda(dt); meu.para(corre); dele.para(corre); avisa(corre); if (corre) return; dele.camera(dt); meu.junta(); marca(true); jogo.frases.length = 0;
    const onda = p => Math.min(ONDAS, Math.max(1, jogo.corre[p].onda)); for (const [p, s] of [[lado, 'eu'], [outro, 'ele']]) { const alvoX = onda(p) + .85*jogo.parte(p)/100; xs[p] += (Math.max(xs[p], alvoX) - xs[p])*(1 - Math.exp(-dt*3)); const x = (Math.min(ONDAS, xs[p]) - .5)/ONDAS*100 + '%'; $(`.cor.${s}`, pista).style.left = $(`.ln.${s}`, pista).style.width = x; }
    nos.forEach((n, i) => n.classList.toggle('on', i === onda(lado) - 1)); const d = onda(lado) - onda(outro); poe(T.jogo, '.fa', `${relogio(Math.max(0, Math.ceil(DURA - jogo.tempo)))}  ${d ? `${d > 0 ? 'Você' : 'Rival'} +${Math.abs(d)} onda${Math.abs(d) > 1 ? 's' : ''}` : 'Empatados'}`);
    poe(T.jogo, '.ouro', Math.max(0, Math.floor(meu.S.gold - custoPedido(rede, preco)))); poe(T.jogo, '.v2', vd(lado)); poe(T.jogo, '.v1', vd(outro)); });
  await acabou; fimSair(); palco.querySelectorAll('.conta').forEach(e => e.remove()); meu.S.sel = null; await espera(fim.por === 'portao' ? 1.2 : .4); tira(); avisa.tira(); removeEventListener('resize', gira); clearTimeout(girou); } else fim = fimDe(m0);
const P = jogo.placar(), ven = fim.v === lado, quem = ven ? 0 : 1, valeu = ['portao', 'tempo', 'pontos'].includes(fim.por), [oi, oo, pi, po, vi, vo] = [P.onda[lado], P.onda[outro], P.parte[lado], P.parte[outro], P.vida[lado], P.vida[outro]].map(Math.ceil), porPortao = fim.por === 'portao', empate = valeu && fim.v < 0;
const porque = !valeu ? textoFim(fim, lado) : porPortao && !empate ? ven ? 'O portão da vila rival caiu.' : 'O portão da sua vila caiu.' : empate ? 'Os dois foram até o mesmo ponto.' : oi !== oo ? `${ven ? 'Você passou' : 'O rival passou'} ${Math.abs(oi - oo)} onda${Math.abs(oi - oo) > 1 ? 's' : ''} a mais.` : `${ven ? 'Você derrubou' : 'O rival derrubou'} mais monstros.`;
const linhas = [['Onda', oi, oo, valeu && !empate && !porPortao && oi !== oo ? quem : -1], ...(oi === oo && !porPortao ? [['Monstros derrubados', pi + '%', po + '%', valeu && !empate ? quem : -1]] : []), ['Vida do portão', vi, vo, porPortao && !empate ? quem : -1]];
return mostraFim({ T, rede, ELE, minha:minhas, fim, lado, vs, arenas:[meu, dele], porque, linhas });
}
} catch (e) { quebrou(e); }
