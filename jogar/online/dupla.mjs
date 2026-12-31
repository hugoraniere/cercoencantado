// Sobrevivência em dupla, ao vivo: os dois na mesma vila contra os monstros. As contas estão em regras/dupla.mjs e o mapa em mundo-dupla.js; aqui só telas e toques.
// Para o servidor é uma sala de Cerco (mesmas jogadas aceitas, sem publicar nada nele) com outro número de contas: a fila e a sala só juntam dupla com dupla.
import { Dupla, DURA, PEDIDO, OURO } from './regras/dupla.mjs?v=2e811248'; import { TORRES, MODOS, mistura } from './regras/comum.mjs?v=2e811248'; import { JOGO } from './endereco.js?v=2e811248'; import { procurar } from './fila.mjs?v=2e811248'; import { RedeRobo, ROBO_ELE } from './robo.mjs?v=2e811248';
import { EU, ENTRA, AMIGO, procura, procurando, porTras, prepara, mostraFim, ligaSair, quebrou, avisaJogo, telaErro, salaPorCodigo, avisosDaRede, textoFim } from './tela.mjs?v=2e811248';
window.__jogoN = mistura(JOGO, 0x44550003);   // mude o último número quando a partida da Dupla mudar
// quem eu sou: um dos rostos que o jogo já tem e um nome curto, guardados só neste aparelho. Não vão para o servidor nem para a medição
const CARAS = ['tour/guia.webp', 'sertao/quincas0.webp', 'sertao/tiao0.webp', 'sertao/zefa0.webp'], PERFIL = (() => { try { return JSON.parse(localStorage.getItem('cerco-perfil')) || {}; } catch (e) { return {}; } })(), guarda = () => { try { localStorage.setItem('cerco-perfil', JSON.stringify(PERFIL)); } catch (e) {} };
if (!CARAS.includes(PERFIL.c)) PERFIL.c = CARAS[0];
const meuNome = () => String(PERFIL.n || '').replace(/[<>&"]/g, '').trim().slice(0, 10) || 'Você';
const SERVE = 'cerco', HORDA = MODOS.cerco.bichos, T = {}, CHAMADO = ENTRA.chamado, COR = ['#5d88ff', '#ff3d62'], FAZ = { mira:'Acerta de longe', fogo:'Acerta vários monstros', gelo:'Deixa os monstros lentos', mago:'A mais barata' }, relogio = s => `${Math.floor(s/60)}:${String(s % 60).padStart(2, '0')}`;   // eu sou sempre o azul na minha tela
try {
document.head.insertAdjacentHTML('beforeend', `<style>.anel{position:absolute;width:0;height:0;pointer-events:none}.anel i{position:absolute;left:-32px;top:-10px;width:64px;height:29px;border:5px solid var(--c);border-radius:50%;clip-path:inset(46% -4px -4px -4px)}
.anel b{position:absolute;left:22px;top:-12px;width:3px;height:30px;background:#3a2a1a}.anel b:after{content:'';position:absolute;left:3px;top:0;width:20px;height:14px;background:var(--c);clip-path:polygon(0 0,100% 50%,0 100%)}
.dp{position:absolute;top:8px;left:50%;translate:-50% 0;display:flex;align-items:center;gap:10px;background:var(--preto);border-radius:8px;padding:5px 12px;font:400 19px/1 var(--li);white-space:nowrap}.dp img{height:20px;vertical-align:-4px}
.hud.par{top:50px;gap:6px}.hud .nm{font:700 14px/1 var(--si);color:#fff;background:${COR[0]};border-radius:5px;padding:4px 8px;order:9}.hud .cara{border:3px solid ${COR[0]}}.hud.par .cara{border-color:${COR[1]};width:28px;height:28px}.hud.par .num.mo{height:28px}.hud.par .nm{background:${COR[1]}}
#palco:has(.tela.jogo.on) .sim{top:auto;bottom:4px;left:50%;translate:-50% 0;text-align:center}
.eu{display:flex;align-items:center;gap:6px}.eu input{width:130px;font:700 16px/1 var(--si);color:#fff;background:var(--preto);border:2px solid #6b6675;border-radius:6px;padding:6px 8px;user-select:text;-webkit-user-select:text}
.eu button{width:36px;height:36px;padding:0;border-radius:6px;border:2px solid transparent;background:var(--preto);overflow:hidden}.eu button.on{border-color:${COR[0]}}.eu img{width:100%;height:100%;object-fit:contain}
.recado{position:absolute;left:50%;bottom:30px;translate:-50% 0;background:var(--preto);border-radius:8px;padding:8px 14px;font:700 14px/1.2 var(--si);white-space:nowrap}</style>`);
T.regras = escolher3('regras', CHAMADO ? 'Seu amigo chamou!' : 'Sobrevivência em dupla', 'Vocês dois contra os monstros.', TORRES.map(k => [k, TORRE[k].n, FAZ[k], TORRE[k].i, TORRE[k].c]),
  [['hud/coracao.webp', `Segurem o portão por ${Math.round(DURA/60)} minutos para vencer.`], ['missoes/onda.webp', 'Os monstros vêm pelas duas estradas ao mesmo tempo.'], ['hud/ic_obra.webp', 'Toque numa pedra para construir. Só o dono mexe na torre.'], ['hud/moeda.webp', 'Cada um ganha moedas com as próprias torres.']], CHAMADO ? 'Entrar na partida' : 'Continuar');
{ const sub = $('.sub', T.regras); sub.innerHTML = `<span class="eu"><input maxlength="10" placeholder="Seu nome" aria-label="Seu nome" autocomplete="off">${CARAS.map(c => `<button type="button" data-cara="${c}" aria-label="Escolher este rosto"><img src="${A}${c}" alt=""></button>`).join('')}</span>`;
  const campo = $('input', sub); campo.value = PERFIL.n || ''; campo.oninput = () => { PERFIL.n = campo.value; guarda(); };
  const marca = () => sub.querySelectorAll('[data-cara]').forEach(b => b.classList.toggle('on', b.dataset.cara === PERFIL.c));
  for (const b of sub.querySelectorAll('[data-cara]')) b.onclick = () => { PERFIL.c = b.dataset.cara; guarda(); marca(); }; marca(); }
for (const b of T.regras.querySelectorAll('.bicho')) { b.classList.add('on'); b.disabled = true; $('.ok', b).remove(); }
T.busca = procurando(); Object.assign(T, ENTRA.T); T.busca.querySelector('.ele')?.classList.add('q');
T.jogo = tela('jogo', `<div class="hud meu"><img class="cara" src="${A}${PERFIL.c}" alt="Você"><div class="num"><img src="${A}hud/coracao.webp" alt="vida do portão"><span class="vd">100</span></div>${ouro(OURO, 'ouro')}<span class="nm"></span></div>
  <div class="hud meu par"><img class="cara" src="${A}hud/bandeira.webp" alt="parceiro">${ouro(OURO, 'o2')}<span class="nm"></span></div><div class="dp"><img src="${A}missoes/onda.webp" alt=""><span class="on1">Onda 1</span></div><div class="canto"><button class="volta" data-sai><span>Sair</span></button></div><div class="recado" role="status" hidden></div>`, 'jogo');
const meu = new Arena('campo&tempo=0'), pronta = meu.pronta.bind(meu);
// a vila com as duas estradas: o roteiro entra no jogo já aberto e traz o mapa, os monstros e o chefão antes de a partida poder começar
meu.pronta = async () => { await pronta(); const J = meu.J; if (!J.__dupla) await new Promise((ok, erro) => { const s = J.document.createElement('script'); s.src = new URL('./mundo-dupla.js', import.meta.url).href; s.onload = ok; s.onerror = () => erro(new Error('mundo-dupla não chegou')); J.document.body.append(s); }); await J.__dupla.traz(new URL('./arte/dupla-mapa.webp', import.meta.url).href, TORRES); };
porTras([meu], [], []); window.__arenas = { meu }; avisaJogo('pronto');
const aneis = el('<div style="position:absolute;inset:0;pointer-events:none"></div>', T.jogo); T.jogo.prepend(aneis);
let { rede, sala, ELE, erro } = await (ENTRA.robo ? comRobo() : AMIGO ? comAmigo() : semServidor()); if (erro) { mostra(telaErro(erro)); throw new Error('sala: ' + erro); }
for (let s = sala; s;) { s = await partida(s); if (!s && ENTRA.depois) { const r = await ENTRA.depois(); if (r.erro) { mostra(telaErro(r.erro)); break; } ({ rede, ELE } = r); s = r.sala; } }

// ---- como se chega ao parceiro ----
async function semServidor() { mostra(T.regras); await comecou(); await escolha($('[data-pronto]', T.regras)); return procura(T, SERVE, HORDA); }
async function comRobo() { mostra(T.regras); await comecou(); await escolha($('[data-pronto]', T.regras)); await ENTRA.base; const r = new RedeRobo(SERVE); window.__rede = r; const vem = r.proxima('sala'); r.procura(SERVE, '', HORDA); return { rede:r, sala:await vem, ELE:ROBO_ELE }; }
async function comAmigo() {
  await comecou(); if (ENTRA.antes) return lembra(salaPorCodigo(T, SERVE, HORDA, ENTRA.codigo, ENTRA.antes)); if (ENTRA.procurar) return procurar(T, SERVE, T.regras, HORDA);
  mostra(T.regras); await escolha($('[data-pronto]', T.regras)); return lembra(salaPorCodigo(T, SERVE, HORDA, ENTRA.codigo));
}
// recarregar a página no meio tem de voltar para a Dupla, e não para o Cerco
async function lembra(p) { const olha = setInterval(() => { const c = window.__rede?.codigo; if (c) try { sessionStorage.setItem('cerco-dupla', c); } catch (e) {} }, 300); try { return await p; } finally { clearInterval(olha); } }

// ---- uma partida. Devolve a sala da revanche, se houver ----
async function partida(sala) {
const lado = sala.lado, outro = 1 - lado, nome = rede.contra === 'robo' ? 'Robô' : 'Parceiro', J = meu.J, jogo = new Dupla(J.__sim, J.__dupla, { semente:sala.semente }), comeca = prepara(rede, jogo); window.__FIM = null;
if (rede.contra !== 'robo') jogo.doRobo = null;
J.__pede = j => { rede.joga(j); }; J.__meu = i => jogo.dono[i] === lado; let some = 0; const recado = (s, t = 2) => { const r = $('.recado', T.jogo); r.textContent = s; r.hidden = false; clearTimeout(some); some = setTimeout(() => { r.hidden = true; }, t*1000); };
J.__doOutro = () => recado(rede.contra === 'robo' ? 'Essa torre é do Robô' : 'Essa torre é do seu parceiro');
let fim = null; const fimDe = m => m.o === 'fim' ? m : { v:-1, por:'reiniciou' }, acabou = rede.proxima('fim', 'fechou').then(m => { fim = fimDe(m); });
if (rede.contra !== 'robo') try { sessionStorage.setItem('cerco-dupla', rede.codigo); } catch (e) {}
poe(T.jogo, '.par .nm', nome); poe(T.jogo, '.meu:not(.par) .nm', meuNome()); $('.meu:not(.par) .cara', T.jogo).src = A + PERFIL.c; $('.par .cara', T.jogo).src = A + (rede.contra === 'robo' ? ELE.cara : CARAS.find(c => c !== PERFIL.c)); aneis.textContent = ''; const nos = new Map();
const marca = () => { const S = meu.S, [a] = meu.px(0, 0).slice(2), pedidas = rede.pend.filter(x => x.j[0] === 't').map(x => x.j[1]), L = new Set([...S.towers.map((t, i) => t && i < 14 ? i : -1).filter(i => i >= 0), ...pedidas]);
  for (const [i, e] of nos) if (!L.has(i)) { e.remove(); nos.delete(i); }
  for (const i of L) { let e = nos.get(i); if (!e) nos.set(i, e = el('<div class="anel"><i></i><b></b></div>', aneis)); const p = jogo.dono[i] == null || jogo.dono[i] === lado ? 0 : 1, [x, y] = meu.px(...meu.SPOTS[i]); e.style.cssText = `left:${x/U.u}px;top:${y/U.u}px;scale:${a/U.u*1.5};--c:${COR[p]}`; e.style.opacity = S.towers[i] ? 1 : .5; } };
while (innerHeight > innerWidth) await espera(.2); const m0 = await comeca();
if (m0.o === 'ja') { mostra(T.jogo); meu.para(false); meu.liga(true); meu.cheia(true); meu.desvia([...['.hud.meu', '.hud.par', '.dp', '.canto'].map(s => retangulo($(s, T.jogo)))]);
  recado(rede.contra === 'robo' ? 'Você é o azul. O Robô é o vermelho.' : 'Você é o azul. Seu parceiro é o vermelho.', 5);
  const gira = () => setTimeout(() => meu.cheia(true), 300); addEventListener('resize', gira);
  const preco = j => j[0] === 't' ? meu.ev(`custoTorre('${j[2]}')`) : j[0] === 's' && j[1] < 20 && meu.S.towers[j[1]] ? meu.ev(`custoSobe(S.towers[${j[1]}].type, S.towers[${j[1]}].lvl + 1)`) : 0;
  let dica = 0; const P0 = () => jogo.placar(); const fimSair = ligaSair([$('[data-sai]', T.jogo)], rede, () => !!fim), avisa = avisosDaRede(rede, { ...ELE, n:nome });
  // o ouro que o jogo mostra (e deixa gastar) é o meu; as contas zeram a mesa a cada passo, então isto não entra nelas
  const mostraOuro = () => { const v = Math.max(0, Math.floor(jogo.carteira[lado]) - rede.pend.reduce((s, x) => s + preco(x.j), 0)); meu.S.gold = v; poe(T.jogo, '.ouro', v); };
  const tira = Rel.cada(dt => { const corre = rede.anda(dt); meu.para(corre); avisa(corre); if (corre) return; meu.junta(); mostraOuro(); marca(); poe(T.jogo, '.o2', Math.floor(jogo.carteira[outro])); poe(T.jogo, '.vd', Math.max(0, Math.ceil(jogo.v.vida())));
    const resta = DURA - jogo.tempo; poe(T.jogo, '.on1', `Onda ${jogo.d.onda()}  ·  ${relogio(Math.max(0, Math.ceil(resta)))}`);
    // as dicas da hora certa: quem ainda não construiu, e quem guarda moeda com o portão apanhando
    const minhas = P0().torres[lado], t = jogo.tempo; if (!minhas && t > 5) recado('Toque numa pedra perto da estrada e construa uma torre', .5);
    else if (minhas && jogo.v.vida() < 60 && meu.S.gold >= 150 && t - dica > 15) { dica = t; recado('Você tem moedas: construa ou melhore uma torre', 4); } });
  await acabou; fimSair(); meu.S.sel = null; await espera(fim.por === 'portao' ? 1.2 : .4); tira(); avisa.tira(); removeEventListener('resize', gira); } else fim = fimDe(m0);
const P = jogo.placar(), valeu = ['portao', 'tempo'].includes(fim.por), venceu = fim.por === 'tempo';
const sobra = Math.floor(jogo.carteira[lado]), licao = sobra >= 100 ? `Você ficou com ${sobra} moedas paradas. Gaste em torres!` : P.torres[lado] < 4 ? 'Mais torres perto das duas estradas seguram a onda.' : 'Toque na sua torre e em Melhorar: ela fica mais forte.';
const porque = valeu ? venceu ? `Vocês seguraram o portão por ${Math.round(DURA/60)} minutos, até a onda ${P.onda}.` : licao : fim.por === 'saiu' || fim.por === 'sumiu' ? 'A partida acabou porque o parceiro saiu.' : textoFim(fim, lado);
window.__placar = P;
return mostraFim({ T, rede, ELE:{ ...ELE, n:nome, cara:rede.contra === 'robo' ? ELE.cara : CARAS.find(c => c !== PERFIL.c) }, eu:{ n:meuNome(), cara:PERFIL.c }, minha:HORDA, fim, lado, vs:el('<i hidden></i>', palco), arenas:[meu], porque, venceu, titulo:valeu ? venceu ? 'Vocês venceram!' : `O portão caiu na onda ${P.onda}` : 'Partida encerrada',
  linhas:[['Torres', P.torres[lado], P.torres[outro], -1], ['Moedas ganhas', Math.floor(jogo.ganho[lado]), Math.floor(jogo.ganho[outro]), -1]] });
}
} catch (e) { quebrou(e); }
