// carga.js: a tela de carregando (#carga, no index.html) e a carga em duas partes.
// 1ª parte ('saguao'): o que a abertura e o saguão mostram. 2ª ('partida'): torres, monstros, efeitos e mapa, baixados atrás do saguão.
// Quem toca em Jogar (ou abre a loja, o catálogo...) antes da hora vê esta tela com o progresso; ao terminar, entra sozinho no que pediu.
// Arquivo que falhou (depois das tentativas do rede.js) é pedido de novo sozinho, cada vez mais espaçado, ou na hora pelo botão. Roda logo depois do rede.js.
// Quando o que falhou é um .js, quem cuida é o vigia do index.html (__FALTOU): aqui a carga só para, porque sem um pedaço do código não há jogo.
window.__RESTO = false;   // true quando chegou também o que a 1ª partida não usa logo (folhas das outras torres, monstros de ondas adiante, caixotes)
window.__PARTIDA = false;   // true quando dá para entrar na partida e construir
window.__LUTA = false;   // true quando chegou também o que a 1ª onda usa: monstro comum, tiros e efeitos. A onda, os poderes e as outras telas esperam por ele
const Carga = (() => {
const EM_TESTE = window.parent !== window;   // em iframe (testes, revisor) tudo carrega antes de abrir, sem esmaecer
const DE_NOVO = 2000, DE_NOVO_MAX = 30000, LENTO = 15000, PRESO = 30000;   // ms até tentar sozinho outra vez (dobra a cada falha: 2, 4, 8, 16, 30 s); ms sem chegar nada até avisar que a internet está lenta e até oferecer o botão (conexão pendurada)
const SCRIPTS = 40, PESO_CODIGO = .4;   // quanto da 1ª barra é o código chegando (o número só dá o ritmo: errado, a barra anda um pouco mais cedo ou mais tarde)
const FAIXAS = EM_TESTE ? [[0, .2], [.2, .75], [.75, 1]] : [];   // no iframe uma barra só cobre tudo: saguão, partida e torres maiores; fora dele, cada parte tem a sua, de 0 a 100%
const el = document.getElementById('carga'), trilho = el.querySelector('.trilho'), cheio = trilho.firstElementChild, txt = el.querySelector('p'), bt = el.querySelector('button');
const vivos = new Set();   // tudo o que foi pedido e ainda não chegou, de grupo ou solto (pede)
let g = { ini:REDE.prontos, ped:REDE.pedidos, total:1 }, codigo = 0, n = 0, erro = false, prontos = 0, maior = 0, andou = performance.now(), cutucou = 0, paciencia = PRESO, visivel = true, depois = null;

// arquivos que chegaram sobre os pedidos (os desenhos com várias peças pedem mais arquivos no caminho; por isso a barra nunca volta)
const parte = () => { const k = Math.min(1, (REDE.prontos - g.ini)/Math.max(g.total, REDE.pedidos - g.ped));
  const p = n < 2 ? PESO_CODIGO*Math.min(1, codigo/SCRIPTS) + (1 - PESO_CODIGO)*k : k, [a, b] = FAIXAS[Math.max(0, n - 1)] || [0, 1]; return a + (b - a)*p; };
// falhou: tudo o que falta já deu erro, ou parte deu e o resto não anda
const falhou = () => { const f = [...vivos], r = f.filter(i => i.ruim); return r.length > 0 && (r.length === f.length || performance.now() - andou > LENTO); };
const espera = vez => Math.min(DE_NOVO_MAX, DE_NOVO*2**vez);
function pinta() { if (window.__FALTOU) { visivel = true; return; }   // o vigia do index.html é dono da tela
  if (REDE.prontos !== prontos) { prontos = REDE.prontos; andou = performance.now(); paciencia = PRESO; }
  // com a partida aberta e um pedido pendurado (nem chega nem dá erro), pede de novo sozinho. O prazo dobra (30 s, 1 min, 2 min...): em internet muito lenta, repetir sempre cedo cancelaria o arquivo que ainda está descendo
  if (window.__PARTIDA && vivos.size && performance.now() - Math.max(andou, cutucou) > paciencia) { cutucou = performance.now(); paciencia *= 2; REDE.denovo(); tentar(); }
  confere(); if (!visivel) return;
  maior = Math.max(maior, parte()); const pct = Math.floor(maior*100), parado = performance.now() - andou, ruim = falhou();
  cheio.style.width = pct + '%'; trilho.setAttribute('aria-valuenow', pct); bt.hidden = !(erro || ruim || parado > PRESO); trilho.hidden = erro || ruim;   // barra quase cheia ao lado de um aviso de falha confunde
 
  txt.textContent = erro ? 'O jogo teve um problema ao abrir.' : ruim ? 'A internet falhou. Confira a conexão.' : (parado > LENTO ? 'Internet lenta… ' : 'Carregando… ') + pct + '%'; }
function chegou() { andou = performance.now(); pinta(); }
const conta = e => { if (e.target.tagName === 'SCRIPT' && !/medir\.js/.test(e.target.src)) { codigo++; chegou(); } };
document.addEventListener('load', conta, true);
setInterval(pinta, 200);

// itens: funções que devolvem promessa. Só termina quando todas deram certo; cada uma que falha é repetida sozinha, sem esperar pelas outras
function grupo(itens) { return new Promise(ok => { if (window.__FALTOU) return;
  n++; if (!EM_TESTE) maior = 0; g = { ini:REDE.prontos, ped:REDE.pedidos, total:itens.length };
  Promise.all(itens.map(pede)).then(() => { if (!window.__FALTOU) ok(); }); }); }
// um pedido solto, com a mesma insistência: o que a onda, a tela ou o mapa seguinte precisa. Quem espera por ele usa quando()
const pede = f => new Promise(ok => { if (!vivos.size) andou = performance.now(); const i = { f, ok, vez:0, relogio:0, ruim:false, indo:false }; vivos.add(i); roda(i); });
function roda(i) { if (i.indo || !vivos.has(i)) return; clearTimeout(i.relogio); i.indo = true;
  Promise.resolve().then(i.f).then(() => { vivos.delete(i); i.ruim = false; i.ok(); chegou(); },
    () => { i.indo = false; i.ruim = true; i.relogio = setTimeout(roda, espera(i.vez++), i); pinta(); }); }
const tentar = () => { for (const i of vivos) if (i.ruim) { i.ruim = false; i.vez = 0; roda(i); } };
// pede de novo já: o que falhou e o que está pendurado
function insisteJa() { andou = performance.now(); REDE.denovo(); tentar(); pinta(); }
// recarrega a página; quem já estava no saguão volta direto para ele
function recarrega() { if (n > 1) try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {} location.reload(); }
// com a partida liberada nunca recarrega: apagaria a partida em andamento
// saiu publicação nova e falta arte da 1ª onda: pedir de novo daria a mesma recusa (sw.js), e a onda 1 ainda nem começou
bt.onclick = () => { if (erro || !window.__PARTIDA && !falhou() || !window.__LUTA && typeof Guarda !== 'undefined' && Guarda.nova) return recarrega(); insisteJa(); };
addEventListener('online', insisteJa);

// o tempo parado não zera a cada espera: numa conexão pendurada, o botão tem de aparecer mesmo quando cada espera larga em 12 s
function mostra() { visivel = true; maior = 0; if (!window.__PARTIDA || !vivos.size) andou = performance.now(); el.classList.remove('fora'); pinta(); }
function some() { visivel = false; el.classList.add('fora'); if (EM_TESTE) el.style.transition = 'none'; }
// já dá? faz agora. Senão mostra o progresso e faz assim que der (vale o último pedido). pronto: o que precisa ter chegado; sem dizer, a partida liberada
// desiste: ms até largar a espera e voltar para onde a pessoa estava (o pedido segue atrás); sem dizer, espera quanto for. largou: o que fazer nessa hora
function quando(fn, pronto = () => window.__PARTIDA, desiste = 0, largou) { if (pronto()) return fn(); depois = { fn, pronto, largou, ate:desiste ? performance.now() + desiste : Infinity }; if (visivel) return;
  if (window.__PARTIDA) g = { ini:REDE.prontos, ped:REDE.prontos, total:1 };   // a barra conta só o que falta chegar agora
  mostra(); }
function confere() { if (erro || !depois) return; if (!depois.pronto()) { if (performance.now() > depois.ate) { const l = depois.largou; depois = null; if (visivel) some(); l?.(); } return; } const f = depois.fn; depois = null; if (visivel) some(); f(); }
function libera(marco = '__PARTIDA') { window[marco] = true; confere(); if (!erro && !depois && visivel) some(); }
// erro do próprio jogo, não da internet: outra mensagem, e o botão recarrega a página
function quebrou() { erro = true; if (!visivel) mostra(); pinta(); }
// com a tela de carregando por cima, o teclado não mexe no jogo que está atrás (só no botão dela)
addEventListener('keydown', e => { if (visivel && e.target !== bt && !e.metaKey && !e.ctrlKey) e.stopImmediatePropagation(); }, true);

// as letras do jogo vêm do próprio site (@font-face no index.html). Aqui se espera por elas, no máximo 8 s ao todo; se não vierem, o jogo abre com a letra do aparelho e troca quando chegarem
const pausa = ms => new Promise(ok => setTimeout(ok, ms)), LETRAS = [['Lilita One', 400, 'lilita-one'], ['Signika', 600, 'signika-600'], ['Signika', 700, 'signika-700']];
// o navegador não pede de novo a letra que falhou uma vez (503 passageiro, queda): aí quem busca é o fetch, com a insistência do rede.js
async function umaLetra([n, p, a]) { if (await document.fonts.load(`${p} 20px "${n}"`).then(() => true, () => false)) return;
  const r = await fetch(`assets/fontes/${a}.woff2`); if (!r.ok) throw new Error(a); document.fonts.add(await new FontFace(n, await r.arrayBuffer(), { weight:String(p) }).load()); }
let asLetras; const pedeLetras = () => asLetras ||= document.fonts ? Promise.all(LETRAS.map(l => insiste(() => umaLetra(l)))) : Promise.resolve();
const letras = () => Promise.race([pausa(8000), pedeLetras()]);
// uma vaga entre dois quadros: trabalho pesado feito aos pedaços com o jogo na tela não trava ninguém. Com o jogo ainda fechado, ou a aba escondida, segue sem esperar quadro
const folga = () => new Promise(ok => window.__READY && !document.hidden ? (requestAnimationFrame(() => setTimeout(ok)), setTimeout(ok, 100)) : setTimeout(ok));   // os 100 ms: na partida online a vila que espera está parada e não tem quadro
const codigoPronto = new Promise(ok => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ok) : ok());
// para o que vem depois da partida pronta (chefões): insiste até chegar, sem avisar
const insiste = (f, vez = 0) => Promise.resolve().then(f).catch(() => pausa(espera(vez)).then(() => insiste(f, vez + 1)));
pinta();
return { grupo, pede, get esperando() { return !!depois; }, quando, libera, some, quebrou, letras, codigoPronto, insiste, folga };
})();
