// Horda contra Horda ao vivo, em rede. As regras estão em regras/horda.mjs; aqui só telas e toques. Um toque nunca muda a partida na hora: vira pedido.
import { Horda, OURO, FORTE, CARENCIA } from './regras/horda.mjs?v=1e55a93a'; import { PRECO, DT, MODOS } from './regras/comum.mjs?v=1e55a93a'; import { procurar } from './fila.mjs?v=1e55a93a'; import { EU, ENTRA, escolhe3, etiquetas, procurando, vilasProntas, procura, prepara, mostraFim, ligaSair, quebrou, avisaJogo, AMIGO, telaErro, salaPorCodigo, avisosDaRede, fantasmas, custoPedido, meio, vejo, textoFim, PROVA } from './tela.mjs?v=1e55a93a';
const T = {}, LIMITE = MODOS.horda.limite, relogio = s => `${Math.floor(s/60)}:${String(s % 60).padStart(2, '0')}`, FRASES = ['Boa jogada!', 'Quase!', 'Que defesa!', 'Valeu!']; let minha = ['mapinguari', 'aranha', 'capelobo'];
try {
T.sag = saguao({ nome:'Horda contra Horda', estado:'Uma vila contra a outra, ao vivo', arte:'modos/campo.webp', cor:'#3d3a12', pos:'50% 46%', selo:'Novo' });
const CHAMADO = ENTRA.chamado;   // veio pelo link de um amigo
T.horda = escolher3('horda', CHAMADO ? 'Seu amigo chamou!' : 'Escolha sua horda', CHAMADO ? 'Escolha 3 monstros para o duelo.' : 'Os 3 monstros que você vai mandar.', ['mapinguari', 'aranha', 'capelobo', 'caipora'].map(k => [k, BICHO[k].n, BICHO[k].d, `bestiario/${k}.webp`, BICHO[k].c]),
  [['hud/ic_escudo.webp', 'Monte torres para defender seu portão.'], ['hud/espadas.webp', 'Toque num monstro para mandar à vila do rival.'], ['hud/moeda.webp', 'Quanto mais longe o monstro vai, mais moedas você ganha.'], ['hud/coracao.webp', `Em ${Math.floor(LIMITE/60)} minutos${LIMITE % 60 ? ' e meio' : ''}, vence o portão com mais vida.`]], CHAMADO ? 'Entrar no duelo' : AMIGO ? 'Continuar' : 'Procurar adversário');
T.busca = procurando(); Object.assign(T, ENTRA.T);
T.jogo = tela('jogo', `${hud(EU, 1, OURO).replace(ouro(OURO), '')}<div class="canto meio2">${ouro(OURO)}</div><div class="canto meio3"><button class="volta" data-frases><span>Frases</span></button><button class="volta" data-sai><span>Sair</span></button><div class="relogio" aria-label="tempo que falta">${relogio(LIMITE)}</div></div><div class="frases">${FRASES.map(x => `<button data-r>${x}</button>`).join('')}<button data-fecha aria-label="Fechar">✕</button></div>
  <div class="jt"><span class="jn"></span><img src="${A}hud/coracao.webp" alt="vida do portão"><span class="v1">100</span></div><button class="jb" data-troca aria-label="Trocar de vila"></button><div class="mande">Mande<br>ao rival</div><div class="tray"></div>`, 'jogo');
etiquetas(T); const dele = new Arena('campo' + PROVA), meu = new Arena('campo' + PROVA); await vilasProntas(dele, meu); window.__arenas = { meu, dele }; window.__medidas.carregar = Math.round(performance.now()); avisaJogo('pronto');
window.__olhos = () => { const t = $('.tela.on')?.dataset.t; return { t, on:T.jogo.classList.contains('on') && !!window.__rede?.valendo && !mapas.classList.contains('trava'), pvp:meio($('[data-pvp]', T.sag)), pronto:meio($('[data-pronto]', T.horda)), escolhas:[...T.horda.querySelectorAll('.bicho')].map(b => [b.dataset.k, b.classList.contains('on'), meio(b)]), ...(t === 'jogo' && window.__jogo ? { ouro:+$('.ouro', T.jogo).textContent, tempo:window.__jogo.tempo, cartas:[...T.jogo.querySelectorAll('.carta')].map(c => [c.dataset.k, PRECO[c.dataset.k][0], meio(c)]), troca:meio($('.jb', T.jogo)), grande:grande === meu ? 'meu' : 'dele', meu:vejo(meu, grande === meu), dele:vejo(dele), frases:meio($('[data-frases]', T.jogo)), frase:$('.frases', T.jogo).classList.contains('on') ? meio($('[data-r]', T.jogo)) : null } : {}) }; };
let grande = meu, entendeu = false; const mande = $('.mande', T.jogo), MANDE = mande.innerHTML;
let { rede, sala, ELE, erro } = await (AMIGO ? comAmigo() : comRobo()); if (erro) { mostra(telaErro(erro)); throw new Error('sala: ' + erro); }
dele.time('verm', 'azul'); meu.time('azul', 'verm'); for (let s = sala; s;) { s = await partida(s); if (!s && ENTRA.depois) { const r = await ENTRA.depois(); if (r.erro) { mostra(telaErro(r.erro)); break; } ({ rede, ELE } = r); s = r.sala; } }   // depois: jogava com o Robô e chegou uma pessoa

// ---- como se chega ao adversário ----
async function comRobo() { mostra(T.sag); await comecou(); await escolha($('[data-pvp]', T.sag)); minha = await tres(T.horda, minha); return procura(T, 'horda', minha); }
async function comAmigo() {
  await comecou(); if (ENTRA.antes) return salaPorCodigo(T, 'horda', minha, ENTRA.codigo, ENTRA.antes);   // a página recarregou com a sala aberta
  if (ENTRA.procurar) return procurar(T, 'horda', T.horda, minha);
  minha = await escolhe3(T.horda, minha); return salaPorCodigo(T, 'horda', minha, ENTRA.codigo);
}

// ---- uma partida, do frente a frente ao resultado. Devolve a sala da revanche, se houver ----
async function partida(sala) {
const lado = sala.lado, V = [meu.J.__sim, dele.J.__sim], jogo = new Horda(lado ? V.reverse() : V, { semente:sala.semente, hordas:sala.jogadores.map(j => j.horda) }), comeca = prepara(rede, jogo); grande = meu; window.__FIM = null;
minha = sala.jogadores[lado].horda; $('.frases', T.jogo).classList.remove('on'); meu.J.__pede = j => { if (grande === meu) rede.joga(j); };
let fim = null; const fimDe = m => m.o === 'fim' ? m : { v:-1, por:'reiniciou' }, acabou = rede.proxima('fim', 'fechou').then(m => { fim = fimDe(m); });
const vs = frenteAFrente({ p:EU, horda:minha, linha:'Sua horda' }, { p:ELE, horda:sala.jogadores[1 - lado].horda, linha:rede.contra === 'robo' ? 'Treino' : 'Ao vivo' }, 'mapa.webp'); etiquetas({ vs });
let quadro; const vez = revezam();
$('.tray', T.jogo).innerHTML = minha.map(carta).join(''); meu.cheia(true); const cobre = ['.hud', '.meio2', '.meio3', '.tray', '.mande', '.sim'], ret = () => cobre.map(s => retangulo($(s, s === '.sim' ? palco : T.jogo))), jt = $('.jt', T.jogo), jb = $('.jb', T.jogo);
function arruma() { const outra = grande === meu ? dele : meu, c = outra === dele ? 'riv' : 'meuj', [x, y, w, h] = quadro.map(v => v/U.u), g = grande === meu, ca = $('.hud .cara', T.jogo); grande.cheia(g); outra.janela(quadro, c); for (const a of [grande, outra]) a.J.__igual = false;
  jt.className = 'jt ' + c; poe(T.jogo, '.jn', g ? ELE.n : 'Sua vila'); $('.hud', T.jogo).className = 'hud ' + (g ? 'meu' : 'rival'); ca.src = A + (g ? EU : ELE).cara; ca.alt = (g ? EU : ELE).n; etiqueta(jt, quadro); Object.assign(jb.style, { left:x + 'px', top:y - 26 + 'px', width:w + 'px', height:h + 26 + 'px' }); }
// o lugar do quadro pequeno depende do tamanho da tela: refaz quando o celular gira
function mede() { const g = grande; grande = meu; meu.cheia(true); quadro = meu.livre(ret()) || [innerWidth - 190*U.u, 84*U.u, 170*U.u, 100*U.u]; meu.desvia([...ret(), [quadro[0], 0, quadro[2], quadro[1] + quadro[3]]]); grande = g; arruma(); }
let girou = 0; const emPe = () => innerHeight > innerWidth, gira = () => { clearTimeout(girou); girou = setTimeout(() => { if (!emPe()) mede(); }, 300); };
await Promise.all([mostraVs(vs, 1.6), espera(.3)]); while (emPe()) await espera(.2); const m0 = await comeca();
if (m0.o === 'ja') { mostra(T.jogo); meu.para(false); dele.para(false); mede(); addEventListener('resize', gira); meu.liga(true); dele.liga(true);
  (async () => { const c = el('<div class="conta"></div>', palco), t0 = performance.now(); mapas.classList.add('trava'); for (const n of ['3', '2', '1']) { const b = el(`<b class="on">${n}</b>`, c); while (performance.now() - t0 < (4 - n)*m0.em/3) await espera(.01); b.remove(); } mapas.classList.remove('trava'); const b = el('<b class="vai on">Já!</b>', c); await espera(.8); c.remove(); })();
  jb.onclick = () => { meu.S.sel = null; grande = grande === meu ? dele : meu; arruma(); };
  const preco = j => j[0] === 'm' ? PRECO[j[1]][0] : j[0] === 't' ? meu.ev(`custoTorre('${j[2]}')`) : 0, bolsa = () => Math.max(0, meu.S.gold - custoPedido(rede, preco)), cartas = [...T.jogo.querySelectorAll('.carta')];
  for (const c of cartas) c.onclick = () => { if (bolsa() >= PRECO[c.dataset.k][0] && rede.joga(['m', c.dataset.k])) entendeu = true; };
  const fr = $('.frases', T.jogo); $('[data-frases]', T.jogo).onclick = () => fr.classList.toggle('on'); $('[data-fecha]', fr).onclick = () => fr.classList.remove('on'); fr.querySelectorAll('[data-r]').forEach((b, i) => { b.onclick = () => { fr.classList.remove('on'); rede.joga(['f', i]); }; }); const fimSair = ligaSair([$('[data-sai]', T.jogo)], rede, () => !!fim);
  const avisa = avisosDaRede(rede, ELE), marca = fantasmas(rede, meu, T.jogo), vd = a => Math.max(0, Math.ceil(a.J.__sim.vida())); let caiu = 0, forte = false;
  const tira = Rel.cada(dt => { const antes = jogo.tempo, corre = rede.anda(dt); vez(grande, grande === meu ? dele : meu, jogo.fim || jogo.tempo !== antes); meu.para(corre); dele.para(corre); avisa(corre); if (jogo.fim) { caiu += dt; for (let i = 0; i < Math.round(dt/DT) && caiu < 3; i++) for (const v of jogo.vilas) v.passo(); }   /* a queda do portão é só cena: já acabou */
    if (corre) { jogo.frases.length = 0; return; } meu.camera(dt); dele.camera(dt); marca(grande === meu); poe(T.jogo, '.ouro', bolsa()); poe(T.jogo, '.v2', vd(grande)); poe(T.jogo, '.v1', vd(grande === meu ? dele : meu)); const g = bolsa(), on = rede.online; for (const c of cartas) c.classList.toggle('sem', !on || g < PRECO[c.dataset.k][0]);
    for (const [p, i] of jogo.frases.splice(0)) fala(T.jogo, FRASES[i], p === lado ? retangulo($('.hud', T.jogo))[0]/U.u + 6 : quadro[0]/U.u - 112, p === lado ? 100 : quadro[1]/U.u + 24);
    const naFila = jogo.fila[lado].length && jogo.tempo < CARENCIA, diz = naFila ? `Saem em<br>${Math.ceil(CARENCIA - jogo.tempo)} s` : MANDE; if (mande.innerHTML !== diz) mande.innerHTML = diz; mande.style.visibility = entendeu && !naFila ? 'hidden' : '';   // monstro comprado cedo espera na fila: mostra quanto falta
    const falta = Math.max(0, Math.ceil(LIMITE - jogo.tempo)); poe(T.jogo, '.relogio', relogio(falta)); $('.relogio', T.jogo).classList.toggle('pouco', falta <= 60);
    if (!forte && jogo.tempo >= FORTE) { forte = true; const f = el('<div class="rede forte" role="status">Agora os monstros vêm mais fortes</div>', palco); espera(3).then(() => f.remove()); } });
  await acabou; fimSair(); palco.querySelectorAll('.conta,.forte').forEach(e => e.remove()); meu.S.sel = null; if (fim.por === 'portao') { const cai = fim.v === lado ? dele : meu; if (grande !== cai) { grande = cai; arruma(); } await espera(1.8); } else await espera(.4); tira(); vez.solta(meu, dele); avisa.tira(); removeEventListener('resize', gira); clearTimeout(girou); } else fim = fimDe(m0);
const P = jogo.placar(), i = lado, o = 1 - lado, [vi, vo] = [P.vida[i], P.vida[o]], ven = fim.v === lado, valeu = ['portao', 'tempo'].includes(fim.por) && fim.v >= 0, quem = ven ? 0 : 1, vidas = v => v > Math.min(vi, vo) || vi === vo ? Math.ceil(v) : Math.floor(v);   // o destaque fica só na linha que decidiu
const porque = !valeu ? textoFim(fim, lado) : fim.por === 'portao' ? ven ? 'O portão da vila rival caiu' : 'Seu portão caiu' : 'O tempo acabou. ' + (vi !== vo ? ven ? 'Seu portão ficou com mais vida.' : 'O portão do rival ficou com mais vida.' : ven ? 'Vidas iguais, e sua horda andou mais.' : 'Vidas iguais, e a horda do rival andou mais.');
return mostraFim({ T, rede, ELE, minha, fim, lado, vs, arenas:[meu, dele], porque, linhas:[['Vida do portão', vidas(vi), vidas(vo), valeu && vi !== vo ? quem : -1], ['Metros da horda', Math.floor(P.metros[i]), Math.floor(P.metros[o]), valeu && vi === vo ? quem : -1]] });
}
} catch (e) { quebrou(e); }
