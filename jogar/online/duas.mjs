// Horda, uma contra a outra, ao vivo: as telas de sala, fila, espera e resultado. A partida é a página de frentes/pvp-monstros, num quadro por baixo destas telas (?rede), e as contas são as de rede.js, de lá.
import { digital } from './regras/comum.mjs?v=8a8b9c7c'; import { procurar } from './fila.mjs?v=8a8b9c7c'; import { EU, ENTRA, escolhe3, etiquetas, procurando, porTras, procura, prepara, mostraFim, ligaSair, quebrou, vaiEmbora, avisaJogo, AMIGO, telaErro, salaPorCodigo, avisosDaRede, textoFim } from './tela.mjs?v=8a8b9c7c';
const PARTIDA = '../robo/bicho.html?v=3a481e6b&rede', T = {}, MODO = 'horda', robos = ['reage', 'junta', 'cedo'];
// a pessoa escolhe o chefão; pela rede viajam os 3 bichos dele
const HORDAS = { curupira:['mapinguari', 'capelobo', 'caipora'], boitata:['corposeco', 'sapo', 'ipupiara'], mula:['lobisomem', 'calango', 'saci'] }, bando = L => HORDAS[L[0]] || L, chefe = horda => Object.keys(HORDAS).find(c => HORDAS[c][0] === horda[0]);
const CARTAS = [['curupira', 'Curupira', 'Bichos fortes que se curam', ['#b06a2c', '#5a2f12']], ['boitata', 'Boitatá', 'Bichos que param os rivais', ['#3f8f5c', '#1b4a30']], ['mula', 'Mula sem cabeça', 'Bichos rápidos que escapam', ['#a34638', '#54201a']]].map(([k, n, d, c]) => [k, n, d, `../robo/bicho-rei-${k}.webp`, c]);
let minha = ['curupira'];
try {
const CHAMADO = ENTRA.chamado;
T.horda = escolher3('horda', CHAMADO ? 'Seu amigo chamou!' : 'Escolha sua horda', CHAMADO ? 'Escolha uma horda para o duelo.' : 'Uma horda contra a outra, sem torres.', CARTAS,
  [['hud/espadas.webp', 'Toque numa carta: o bicho vai para a estrada na hora. Ganha quem derrubar primeiro o portão da outra vila.']], CHAMADO ? 'Entrar no duelo' : 'Continuar');
Object.assign(T.horda, { quantos:1, bando }); T.busca = procurando(); Object.assign(T, ENTRA.T); T.jogo = tela('jogo', '', 'jogo vazio'); T.jogo.dataset.dir = 1; etiquetas(T);
const pagina = new Promise(ok => { window.__chega = ok; window.__quebrou = quebrou; }), quadro = el(`<iframe class="duas" title="partida" src="${PARTIDA}"></iframe>`, mapas), fora = { J:{}, para() {}, liga() {}, pronta:async () => { const p = await pagina; await p.traz(minha[0]); } };   // a arte desce antes de a sala começar a contar
// o que o robô de prova enxerga (ferramentas/robos.mjs): só o que está na tela. As cartas ficam no quadro da partida, que ocupa a tela inteira: o ponto vale para a página
window.__olhos = () => { const t = document.querySelector('.tela.on')?.dataset.t, meio = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? [b.left + b.width/2, b.top + b.height/2] : null; }, d = quadro.contentDocument, on = t === 'jogo' && !!window.__rede?.valendo;
  return { t, duas:true, on, pronto:meio(T.horda.querySelector('[data-pronto]')), escolhas:[], cartas:on && d ? [...d.querySelectorAll('.tela.on .carta[data-k]')].map(c => [c.dataset.k, meio(c)]).filter(c => c[1]) : [] }; };
porTras([fora], [], []); avisaJogo('pronto');
let { rede, sala, ELE, erro } = await (AMIGO ? comAmigo() : comRobo()); if (erro) { mostra(telaErro(erro)); throw new Error('sala: ' + erro); }
for (let s = sala; s;) { s = await partida(s); if (!s && ENTRA.depois) { const r = await ENTRA.depois(); if (r.erro) { mostra(telaErro(r.erro)); break; } ({ rede, ELE } = r); s = r.sala; } }   // depois: jogava com o Robô e chegou uma pessoa

async function comRobo() { await comecou(); minha = await escolhe3(T.horda, minha); return procura(T, MODO, bando(minha)); }
async function comAmigo() { await comecou(); if (ENTRA.antes) return salaPorCodigo(T, MODO, bando(minha), ENTRA.codigo, ENTRA.antes);   // a página recarregou com a sala aberta
  if (ENTRA.procurar) return procurar(T, MODO, T.horda, minha);
  minha = await escolhe3(T.horda, minha); return salaPorCodigo(T, MODO, bando(minha), ENTRA.codigo); }

// ---- uma partida, do frente a frente ao resultado. Devolve a sala da revanche, se houver ----
async function partida(sala) {
const lado = sala.lado, { Duas } = quadro.contentWindow, jogo = new Duas({ hordas:sala.jogadores.map(j => j.horda) }), comeca = prepara(rede, Object.assign(jogo, { digital:() => digital(jogo.numeros()) })), vs = el('<i hidden></i>', palco); window.__FIM = null; minha = [chefe(sala.jogadores[lado].horda)];
if (rede.contra === 'robo') jogo.robo(1 - lado, robos[sala.semente % robos.length], sala.semente);
let fim = null, fimSair = null, comecouJa = false; const fimDe = m => m.o === 'fim' ? m : { v:-1, por:'reiniciou' }, acabou = rede.proxima('fim', 'fechou').then(m => { fim = fimDe(m); }), avisa = avisosDaRede(rede, ELE);
mostra(T.jogo);
await (await pagina).partida({ jogo, lado, nome:rede.contra === 'robo' ? 'Robô' : ELE.n, acabou:() => !!fim, sobra:() => rede.sobra, larga:() => { rede.fecha(); vaiEmbora(); }, pend:() => rede.pend.map(x => x.j), manda:j => rede.joga(j),
  comeca:async () => { while (innerHeight > innerWidth) await espera(.2); const m = await comeca(); if (m.o === 'ja') comecouJa = true; else fim = fimDe(m); return m; },
  sair:b => { fimSair = ligaSair([b], rede, () => !!fim); }, anda:dt => avisa(rede.anda(dt)) });
if (comecouJa) await acabou; fimSair?.(); avisa.tira();
const P = jogo.P, i = lado, o = 1 - lado, S = P.lados, gate = l => S[l].portao > 0 ? Math.max(1, Math.round(S[l].portao)) : 0, valeu = ['portao', 'tempo'].includes(fim.por) && fim.v >= 0, ven = fim.v === lado, q = (a, b) => valeu && a !== b ? +(a < b) : -1;
const porque = fim.v < 0 && fim.por === 'portao' ? 'Os dois portões caíram juntos.' : fim.v < 0 && fim.por === 'tempo' ? 'Acabou o tempo: empate, os dois portões com a mesma vida.' : !valeu ? textoFim(fim, lado) : fim.por === 'portao' ? ven ? 'Você derrubou o portão da outra vila.' : 'O rival derrubou o portão da sua vila.' : gate(i) === gate(o) ? `Acabou o tempo: ${ven ? 'você' : 'o rival'} derrubou mais bichos.` : ven ? 'Acabou o tempo: o portão da sua vila ficou com mais vida.' : 'Acabou o tempo: o portão da outra vila ficou com mais vida.';
const cara = p => `../robo/bicho-rei-${chefe(sala.jogadores[p].horda)}.webp`;
return mostraFim({ T, rede, eu:{ cara:cara(i) }, ELE:{ ...ELE, cara:cara(o) }, minha:bando(minha), fim, lado, vs, arenas:[], porque, linhas:[['Vida do portão', gate(i), gate(o), q(gate(i), gate(o))], ['Bichos que derrubou', S[o].caiu, S[i].caiu, valeu && fim.por === 'tempo' && gate(i) === gate(o) ? +!ven : -1]] });
}
} catch (e) { quebrou(e); }
