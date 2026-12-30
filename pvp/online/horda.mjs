// Horda contra Horda ao vivo, em rede. As regras estão em regras/horda.mjs; aqui só telas e toques. Um toque nunca muda a partida na hora: vira pedido.
import { Horda } from './regras/horda.mjs?v=85a9efc2'; import { PRECO, DT } from './regras/comum.mjs?v=85a9efc2'; import { EU, etiquetas, procurando, vilasProntas, procura, prepara, revanche, vaiEmbora, recomeca, avisaJogo, ACAO, AMIGO, servidor, codigoDoLink, telaAmigo, telaSala, telaCodigo, telaErro, digita, salaPorCodigo, lembrado, guardaCodigo, avisosDaRede, fantasmas, custoPedido, meio, vejo, textoFim, titulo, PROVA } from './tela.mjs?v=85a9efc2';
const T = {}, FRASES = ['Boa jogada!', 'Quase!', 'Que defesa!', 'Valeu!']; let minha = ['mapinguari', 'aranha', 'capelobo'];
try {
T.sag = saguao({ nome:'Horda contra Horda', estado:'Uma vila contra a outra, ao vivo', arte:'modos/campo.webp', cor:'#3d3a12', pos:'50% 46%', selo:'Novo' });
const CHAMADO = !!codigoDoLink();   // veio pelo link de um amigo
T.horda = escolher3('horda', CHAMADO ? 'Seu amigo chamou!' : 'Escolha sua horda', CHAMADO ? 'Escolha 3 monstros para o duelo.' : 'Os 3 monstros que você vai mandar.', ['mapinguari', 'aranha', 'capelobo', 'caipora'].map(k => [k, BICHO[k].n, BICHO[k].d, `bestiario/${k}.webp`, BICHO[k].c]),
  [['hud/ic_escudo.webp', 'Monte torres para defender seu portão.'], ['hud/espadas.webp', 'Toque num monstro para mandar à vila do rival.'], ['hud/moeda.webp', 'Quanto mais longe o monstro vai, mais moedas você ganha.'], ['hud/coracao.webp', 'Em 5 minutos, vence o portão com mais vida.']], CHAMADO ? 'Entrar no duelo' : AMIGO ? 'Continuar' : 'Procurar adversário');
T.busca = procurando(); if (AMIGO) Object.assign(T, { amigo:telaAmigo(), sala:telaSala(), codigo:telaCodigo() });
T.jogo = tela('jogo', `${hud(EU, 1, 150).replace(ouro(150), '')}<div class="canto meio2">${ouro(150)}</div><div class="canto meio3"><button class="volta" data-frases><span>Frases</span></button><button class="volta" data-sai><span>Sair</span></button><div class="relogio" aria-label="tempo que falta">5:00</div></div><div class="frases">${FRASES.map(x => `<button data-r>${x}</button>`).join('')}<button data-fecha aria-label="Fechar">✕</button></div>
  <div class="jt"><span class="jn"></span><img src="${A}hud/coracao.webp" alt="vida do portão"><span class="v1">100</span></div><button class="jb" data-troca aria-label="Trocar de vila"></button><div class="mande">Mande<br>ao rival</div><div class="tray"></div>`, 'jogo');
etiquetas(T); const dele = new Arena('campo' + PROVA), meu = new Arena('campo' + PROVA); await vilasProntas(dele, meu); window.__arenas = { meu, dele }; window.__medidas.carregar = Math.round(performance.now()); avisaJogo('pronto');
window.__olhos = () => { const t = $('.tela.on')?.dataset.t; return { t, on:T.jogo.classList.contains('on') && !!window.__rede?.valendo && !mapas.classList.contains('trava'), pvp:meio($('[data-pvp]', T.sag)), pronto:meio($('[data-pronto]', T.horda)), escolhas:[...T.horda.querySelectorAll('.bicho')].map(b => [b.dataset.k, b.classList.contains('on'), meio(b)]), ...(t === 'jogo' && window.__jogo ? { ouro:+$('.ouro', T.jogo).textContent, tempo:window.__jogo.tempo, cartas:[...T.jogo.querySelectorAll('.carta')].map(c => [c.dataset.k, PRECO[c.dataset.k][0], meio(c)]), troca:meio($('.jb', T.jogo)), grande:grande === meu ? 'meu' : 'dele', meu:vejo(meu, grande === meu), dele:vejo(dele), frases:meio($('[data-frases]', T.jogo)), frase:$('.frases', T.jogo).classList.contains('on') ? meio($('[data-r]', T.jogo)) : null } : {}) }; };
let grande = meu;
const { rede, sala, ELE, erro } = await (AMIGO ? comAmigo() : comRobo()); if (erro) { mostra(telaErro(erro)); throw new Error('sala: ' + erro); }
dele.time('verm', 'azul'); meu.time('azul', 'verm'); for (let s = sala; s;) s = await partida(s);

// quarto monstro tocado: entra no lugar do que está há mais tempo
async function escolhe3(t, atual) { const bs = [...t.querySelectorAll('.bicho')], ok = $('[data-pronto]', t), pinta = () => { for (const b of bs) { const on = atual.includes(b.dataset.k); b.classList.toggle('on', on); $('.ok', b).textContent = on ? '✓' : '+'; } ok.disabled = atual.length !== 3; }; pinta();
  for (const b of bs) b.onclick = () => { const k = b.dataset.k; atual = atual.includes(k) ? atual.filter(x => x !== k) : [...atual, k].slice(-3); pinta(); }; mostra(t); await escolha(ok); return atual; }
// ---- como se chega ao adversário ----
async function comRobo() { mostra(T.sag); await comecou(); await escolha($('[data-pvp]', T.sag)); minha = await tres(T.horda, minha); return procura(T, 'horda', minha); }
async function comAmigo() {
  let codigo = codigoDoLink(); if (!servidor) return { erro:'desligado' }; await comecou();
  const antes = ACAO ? null : lembrado(); if (antes?.chave && (!Q.has('sala') || antes.codigo === codigo)) return salaPorCodigo(T, 'horda', minha, antes.codigo, antes);   // a página recarregou com a sala aberta
  if (Q.has('sala') && codigo.length !== 5) return { erro:'codigo' };
  if (ACAO === 'entrar') codigo = await digita(T); else if (codigo.length !== 5 && ACAO !== 'criar') { codigo = ''; mostra(T.amigo); if ((await escolha([$('[data-criar]', T.amigo), $('[data-entrar]', T.amigo)])).dataset.entrar != null) codigo = await digita(T); }
  if (codigo) guardaCodigo(codigo); minha = await escolhe3(T.horda, minha); return salaPorCodigo(T, 'horda', minha, codigo);
}

// ---- uma partida, do frente a frente ao resultado. Devolve a sala da revanche, se houver ----
async function partida(sala) {
const lado = sala.lado, V = [meu.J.__sim, dele.J.__sim], jogo = new Horda(lado ? V.reverse() : V, { semente:sala.semente, hordas:sala.jogadores.map(j => j.horda) }), comeca = prepara(rede, jogo); grande = meu; window.__FIM = null;
minha = sala.jogadores[lado].horda; $('.frases', T.jogo).classList.remove('on'); meu.J.__pede = j => { if (grande === meu) rede.joga(j); };
let fim = null; const fimDe = m => m.o === 'fim' ? m : { v:-1, por:'reiniciou' }, acabou = rede.proxima('fim', 'fechou').then(m => { fim = fimDe(m); });
const vs = frenteAFrente({ p:EU, horda:minha, linha:'Sua horda' }, { p:ELE, horda:sala.jogadores[1 - lado].horda, linha:'Ao vivo' }, 'mapa.webp'); etiquetas({ vs });
let quadro;
$('.tray', T.jogo).innerHTML = minha.map(carta).join(''); meu.cheia(true); const cobre = ['.hud', '.meio2', '.meio3', '.tray', '.mande', '.sim'], ret = () => cobre.map(s => retangulo($(s, s === '.sim' ? palco : T.jogo))), jt = $('.jt', T.jogo), jb = $('.jb', T.jogo);
function arruma() { const outra = grande === meu ? dele : meu, c = outra === dele ? 'riv' : 'meuj', [x, y, w, h] = quadro.map(v => v/U.u), g = grande === meu, ca = $('.hud .cara', T.jogo); grande.cheia(g); outra.janela(quadro, c); grande.J.__cada = 1; outra.J.__cada = 2;   /* o quadro pequeno desenha metade das vezes */
  jt.className = 'jt ' + c; poe(T.jogo, '.jn', g ? ELE.n : 'Sua vila'); $('.hud', T.jogo).className = 'hud ' + (g ? 'meu' : 'rival'); ca.src = A + (g ? EU : ELE).cara; ca.alt = (g ? EU : ELE).n; etiqueta(jt, quadro); Object.assign(jb.style, { left:x + 'px', top:y - 26 + 'px', width:w + 'px', height:h + 26 + 'px' }); }
// o lugar do quadro pequeno depende do tamanho da tela: refaz quando o celular gira
function mede() { const g = grande; grande = meu; meu.cheia(true); quadro = meu.livre(ret()) || [innerWidth - 190*U.u, 84*U.u, 170*U.u, 100*U.u]; meu.desvia([...ret(), [quadro[0], 0, quadro[2], quadro[1] + quadro[3]]]); grande = g; arruma(); }
let girou = 0; const emPe = () => innerHeight > innerWidth, gira = () => { clearTimeout(girou); girou = setTimeout(() => { if (!emPe()) mede(); }, 300); };
await Promise.all([mostraVs(vs, 1.6), espera(.3)]); while (emPe()) await espera(.2); const m0 = await comeca();
if (m0.o === 'ja') { mostra(T.jogo); meu.para(false); dele.para(false); mede(); addEventListener('resize', gira); meu.liga(true); dele.liga(true);
  (async () => { const c = el('<div class="conta"></div>', palco), t0 = performance.now(); mapas.classList.add('trava'); for (const n of ['3', '2', '1']) { const b = el(`<b class="on">${n}</b>`, c); while (performance.now() - t0 < (4 - n)*m0.em/3) await espera(.01); b.remove(); } mapas.classList.remove('trava'); const b = el('<b class="vai on">Já!</b>', c); await espera(.8); c.remove(); })();
  jb.onclick = () => { meu.S.sel = null; grande = grande === meu ? dele : meu; arruma(); };
  const preco = j => j[0] === 'm' ? PRECO[j[1]][0] : j[0] === 't' ? meu.ev(`custoTorre('${j[2]}')`) : 0, bolsa = () => Math.max(0, meu.S.gold - custoPedido(rede, preco)), cartas = [...T.jogo.querySelectorAll('.carta')];
  for (const c of cartas) c.onclick = () => { if (bolsa() >= PRECO[c.dataset.k][0] && rede.joga(['m', c.dataset.k])) $('.mande', T.jogo).style.visibility = 'hidden';   /* já entendeu */ };
  const fr = $('.frases', T.jogo); $('[data-frases]', T.jogo).onclick = () => fr.classList.toggle('on'); $('[data-fecha]', fr).onclick = () => fr.classList.remove('on'); fr.querySelectorAll('[data-r]').forEach((b, i) => { b.onclick = () => { fr.classList.remove('on'); rede.joga(['f', i]); }; }); const sai = $('[data-sai]', T.jogo); let certeza = 0; poe(sai, 'span', 'Sair'); sai.classList.remove('certeza');
  // dois toques: um esbarrão não pode entregar a partida. Sem internet, sai assim mesmo
  sai.onclick = () => { if (!certeza) { poe(sai, 'span', 'Sair e perder?'); sai.classList.add('certeza'); certeza = setTimeout(() => { certeza = 0; poe(sai, 'span', 'Sair'); sai.classList.remove('certeza'); }, 5000); return; } clearTimeout(certeza); poe(sai, 'span', 'Saindo'); if (!rede.online) { rede.fecha(); vaiEmbora(); return; }
    rede.sai(); espera(3).then(() => { if (!fim) { rede.fecha(); vaiEmbora(); } }); };   /* sem resposta em 3 s, sai assim mesmo: ninguém fica preso */
  const avisa = avisosDaRede(rede, ELE), marca = fantasmas(rede, meu, T.jogo), vd = a => Math.max(0, Math.ceil(a.J.__sim.vida())); let caiu = 0, forte = false;
  const tira = Rel.cada(dt => { const corre = rede.anda(dt); meu.para(corre); dele.para(corre); avisa(corre); if (jogo.fim) { caiu += dt; for (let i = 0; i < Math.round(dt/DT) && caiu < 3; i++) for (const v of jogo.vilas) v.passo(); }   /* a queda do portão é só cena: já acabou */
    if (corre) { jogo.frases.length = 0; return; } meu.camera(dt); dele.camera(dt); marca(grande === meu); poe(T.jogo, '.ouro', bolsa()); poe(T.jogo, '.v2', vd(grande)); poe(T.jogo, '.v1', vd(grande === meu ? dele : meu)); const g = bolsa(), on = rede.online; for (const c of cartas) c.classList.toggle('sem', !on || g < PRECO[c.dataset.k][0]);
    for (const [p, i] of jogo.frases.splice(0)) fala(T.jogo, FRASES[i], p === lado ? retangulo($('.hud', T.jogo))[0]/U.u + 6 : quadro[0]/U.u - 112, p === lado ? 100 : quadro[1]/U.u + 24);
    const falta = Math.max(0, Math.ceil(300 - jogo.tempo)); poe(T.jogo, '.relogio', `${Math.floor(falta/60)}:${String(falta % 60).padStart(2, '0')}`); $('.relogio', T.jogo).classList.toggle('pouco', falta <= 60);
    if (!forte && jogo.tempo >= 120) { forte = true; const f = el('<div class="rede forte" role="status">Agora os monstros vêm mais fortes</div>', palco); espera(3).then(() => f.remove()); } });
  await acabou; clearTimeout(certeza); palco.querySelectorAll('.conta,.forte').forEach(e => e.remove()); meu.S.sel = null; if (fim.por === 'portao') { const cai = fim.v === lado ? dele : meu; if (grande !== cai) { grande = cai; arruma(); } await espera(1.8); } else await espera(.4); tira(); avisa.tira(); removeEventListener('resize', gira); clearTimeout(girou); } else fim = fimDe(m0);
const P = jogo.placar(), i = lado, o = 1 - lado, [vi, vo] = [P.vida[i], P.vida[o]], ven = fim.v === lado, valeu = ['portao', 'tempo'].includes(fim.por) && fim.v >= 0, quem = ven ? 0 : 1, vidas = v => v > Math.min(vi, vo) || vi === vo ? Math.ceil(v) : Math.floor(v);   // o destaque fica só na linha que decidiu
const porque = !valeu ? textoFim(fim, lado) : fim.por === 'portao' ? ven ? 'Você derrubou o portão do rival' : 'Seu portão caiu' : 'O tempo acabou. ' + (vi !== vo ? ven ? 'Seu portão ficou com mais vida.' : 'O portão do rival ficou com mais vida.' : ven ? 'Vidas iguais, e sua horda andou mais.' : 'Vidas iguais, e a horda do rival andou mais.');
T.fim = resultado({ titulo:titulo(fim, lado), a:AMIGO ? { ...EU, n:'Você' } : EU, b:ELE, linhas:[['Vida do portão', vidas(vi), vidas(vo), valeu && vi !== vo ? quem : -1], ['Metros da horda', Math.floor(P.metros[i]), Math.floor(P.metros[o]), valeu && vi === vo ? quem : -1]], premio:porque, bts:[['Voltar para a vila', 'ma'], ['Jogar de novo', 'am']] }); vs.remove(); if (!ven) $('.pe .painel img', T.fim).src = A + 'hud/espadas.webp';   // o troféu é de quem ganhou
if (AMIGO) { const b = T.fim.querySelector('.bt.am'); b.removeAttribute('data-inicio'); b.dataset.denovo = ''; $('.bt.ma', T.fim).addEventListener('click', () => rede.fecha()); }
const velho = AMIGO && fim.por === 'versoes';
const t = T.fim, outra = velho ? null : AMIGO ? revanche(t, rede, minha) : null; if (velho) { const b = $('[data-denovo]', t); poe(b, 'span', 'Atualizar'); b.onclick = () => { b.disabled = true; recomeca('', true); }; }
etiquetas(T); t.style.pointerEvents = 'none'; espera(.8).then(() => { t.style.pointerEvents = ''; }); mostra(t);   /* quem tocava nas cartas quando acabou não pode sair nem pedir revanche sem querer */ await espera(.3); for (const a of [meu, dele]) { a.para(true); a.liga(false); } window.__FIM = fim;
const nova = await outra; if (nova) espera(1).then(() => t.remove()); return nova;
}
} catch (e) { console.error(e); if (!String(e.message).startsWith('sala: ')) { window.__ERRO = String(e.stack || e); window.__rede?.fecha(); avisaJogo('pronto'); mostra(telaErro('quebrou')); } }
