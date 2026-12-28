// carga.js: a tela de carregando (#carga, no index.html) e a carga em duas partes.
// 1ª parte ('saguao'): o que a abertura e o saguão mostram. 2ª ('partida'): torres, monstros, efeitos e mapa, baixados atrás do saguão.
// Quem toca em Jogar (ou abre a loja, o catálogo...) antes da hora vê esta tela com o progresso; ao terminar, entra sozinho no que pediu.
// Arquivo que falhou (depois das tentativas do rede.js) é pedido de novo sozinho, cada vez mais espaçado, ou na hora pelo botão. Roda logo depois do rede.js.
// Quando o que falhou é um .js, quem cuida é o vigia do index.html (__FALTOU): aqui a carga só para, porque sem um pedaço do código não há jogo.
window.__RESTO = false;   // true quando chegou também o que a 1ª partida não usa logo (folhas das outras torres, monstros de ondas adiante, caixotes)
window.__PARTIDA = false;   // true quando a partida pode começar sem imagem faltando
const Carga = (() => {
const EM_TESTE = window.parent !== window;   // em iframe (testes, revisor) tudo carrega antes de abrir, sem esmaecer
const DE_NOVO = 2000, DE_NOVO_MAX = 30000, LENTO = 15000, PRESO = 30000;   // ms até tentar sozinho outra vez (dobra a cada falha: 2, 4, 8, 16, 30 s); ms sem chegar nada até avisar que a internet está lenta e até oferecer o botão (conexão pendurada)
const SCRIPTS = 40, PESO_CODIGO = .4;   // quanto da 1ª barra é o código chegando (o número só dá o ritmo: errado, a barra anda um pouco mais cedo ou mais tarde)
const FAIXAS = EM_TESTE ? [[0, .2], [.2, .75], [.75, 1]] : [];   // no iframe uma barra só cobre tudo: saguão, partida e torres maiores; fora dele, cada parte tem a sua, de 0 a 100%
const el = document.getElementById('carga'), trilho = el.querySelector('.trilho'), cheio = trilho.firstElementChild, txt = el.querySelector('p'), bt = el.querySelector('button');
let g = { ini:REDE.prontos, ped:REDE.pedidos, total:1, itens:[] }, codigo = 0, n = 0, erro = false, prontos = 0, maior = 0, andou = performance.now(), visivel = true, depois = null, tentar = null;

// arquivos que chegaram sobre os pedidos (os desenhos com várias peças pedem mais arquivos no caminho; por isso a barra nunca volta)
const parte = () => { const k = Math.min(1, (REDE.prontos - g.ini)/Math.max(g.total, REDE.pedidos - g.ped));
  const p = n < 2 ? PESO_CODIGO*Math.min(1, codigo/SCRIPTS) + (1 - PESO_CODIGO)*k : k, [a, b] = FAIXAS[Math.max(0, n - 1)] || [0, 1]; return a + (b - a)*p; };
// falhou: tudo o que falta já deu erro, ou parte deu e o resto não anda
const falhou = () => { const f = g.itens.filter(i => !i.veio), r = f.filter(i => i.ruim); return r.length > 0 && (r.length === f.length || performance.now() - andou > LENTO); };
const espera = vez => Math.min(DE_NOVO_MAX, DE_NOVO*2**vez);
function pinta() { if (window.__FALTOU) { visivel = true; return; }   // o vigia do index.html é dono da tela
  confere(); if (!visivel) return;
  if (REDE.prontos !== prontos) { prontos = REDE.prontos; andou = performance.now(); }
  maior = Math.max(maior, parte()); const pct = Math.floor(maior*100), parado = performance.now() - andou, ruim = falhou();
  cheio.style.width = pct + '%'; trilho.setAttribute('aria-valuenow', pct); bt.hidden = !(erro || ruim || parado > PRESO); trilho.hidden = erro || ruim;   // barra quase cheia ao lado de um aviso de falha confunde
 
  txt.textContent = erro ? 'O jogo teve um problema ao abrir.' : ruim ? 'A internet falhou. Confira a conexão.' : (parado > LENTO ? 'Internet lenta… ' : 'Carregando… ') + pct + '%'; }
function chegou() { andou = performance.now(); pinta(); }
const conta = e => { if (e.target.tagName === 'SCRIPT') { codigo++; chegou(); } };
document.addEventListener('load', conta, true);
setInterval(pinta, 200);

// itens: funções que devolvem promessa. Só termina quando todas deram certo; cada uma que falha é repetida sozinha, sem esperar pelas outras
function grupo(itens) { return new Promise(ok => { if (window.__FALTOU) return;
  n++; if (!EM_TESTE) maior = 0; g = { ini:REDE.prontos, ped:REDE.pedidos, total:itens.length, itens:itens.map(f => ({ f, vez:0, relogio:0, ruim:false, veio:false, indo:false })) };
  const L = g.itens; let faltam = L.length; if (!faltam) return ok();
  const roda = i => { if (i.indo || i.veio) return; clearTimeout(i.relogio); i.indo = true;
    Promise.resolve().then(i.f).then(() => { i.veio = true; i.ruim = false; chegou(); if (!--faltam && !window.__FALTOU) ok(); },
      () => { i.indo = false; i.ruim = true; i.relogio = setTimeout(roda, espera(i.vez++), i); pinta(); }); };
  tentar = () => { for (const i of L) if (i.ruim) { i.ruim = false; i.vez = 0; roda(i); } };
  L.forEach(roda); }); }
// pede de novo já: o que falhou e o que está pendurado
function insisteJa() { andou = performance.now(); REDE.denovo(); if (tentar) tentar(); pinta(); }
// recarrega a página; quem já estava no saguão volta direto para ele
function recarrega() { if (n > 1) try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {} location.reload(); }
// com a partida liberada nunca recarrega: apagaria a partida em andamento
bt.onclick = () => { if (erro || !window.__PARTIDA && !falhou()) return recarrega(); insisteJa(); };
addEventListener('online', insisteJa);

function mostra() { visivel = true; maior = 0; andou = performance.now(); el.classList.remove('fora'); pinta(); }
function some() { visivel = false; el.classList.add('fora'); if (EM_TESTE) el.style.transition = 'none'; }
// já dá? faz agora. Senão mostra o progresso e faz assim que der (vale o último pedido). pronto: o que precisa ter chegado; sem dizer, a partida liberada
function quando(fn, pronto = () => window.__PARTIDA) { if (pronto()) return fn(); depois = { fn, pronto }; if (!visivel) mostra(); }
function confere() { if (erro || !depois || !depois.pronto()) return; const f = depois.fn; depois = null; if (visivel) some(); f(); }
function libera(marco = '__PARTIDA') { window[marco] = true; confere(); if (!erro && !depois && visivel) some(); }
// erro do próprio jogo, não da internet: outra mensagem, e o botão recarrega a página
function quebrou() { erro = true; if (!visivel) mostra(); pinta(); }
// com a tela de carregando por cima, o teclado não mexe no jogo que está atrás (só no botão dela)
addEventListener('keydown', e => { if (visivel && e.target !== bt && !e.metaKey && !e.ctrlKey) e.stopImmediatePropagation(); }, true);

// as letras do jogo: a folha do Google não segura mais a página; aqui se espera por ela, no máximo 8 s ao todo; se não vierem, o jogo abre com a letra do aparelho
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
async function pedeLetras() { const l = document.getElementById('letras');
  for (let i = 0; i < 160 && l && !l.chegou; i++) await pausa(50);
  if (document.fonts) await Promise.all(['600 20px "Signika"', '700 20px "Signika"', '400 20px "Lilita One"'].map(f => document.fonts.load(f))).catch(() => {}); }
const letras = () => Promise.race([pausa(8000), pedeLetras()]);
const codigoPronto = new Promise(ok => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ok) : ok());
// para o que vem depois da partida pronta (chefões): insiste até chegar, sem avisar
const insiste = (f, vez = 0) => Promise.resolve().then(f).catch(() => pausa(espera(vez)).then(() => insiste(f, vez + 1)));
pinta();
return { grupo, quando, libera, some, quebrou, letras, codigoPronto, insiste };
})();
