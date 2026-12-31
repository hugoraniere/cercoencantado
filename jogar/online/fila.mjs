// Jogar com quem estiver procurando: um toque, sem código. A fila é do servidor (worker/porta.mjs); a ligação fica aberta e ele só fala quando alguém chega.
import { VERSAO } from './regras/comum.mjs?v=fcded2c7'; import { JOGO } from './endereco.js?v=fcded2c7'; import { Rede } from './rede.mjs?v=fcded2c7'; import { conta } from './eventos.mjs?v=fcded2c7'; import { RedeRobo, ROBO_ELE } from './robo.mjs?v=fcded2c7';
import { QUEM, ENTRA, ERROS, esperaBase, servidor, limpo, recomeca } from './tela.mjs?v=fcded2c7';
const SOZINHO = 15, DESISTE = 300, CHAMADO = 15, PULSO = 5000, CALADO = 13000;   // s até oferecer o Robô e o amigo; s até parar de procurar; s que o convite fica na tela; ms entre sinais de vida; ms sem resposta até religar
const relogio = s => `${Math.floor(s/60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

class Fila {
  constructor(modo, avisa) { Object.assign(this, { modo, avisa, ws:null, robo:false, morta:false, falhas:0, ouvi:0, tenta:0 }); this.olha = () => { if (document.hidden) this.solta(); else if (!this.ws) this.liga(); }; document.addEventListener('visibilitychange', this.olha);
    this.pulso = setInterval(() => { if (this.ws?.readyState !== 1) return; if (performance.now() - this.ouvi > CALADO) { this.solta(); this.liga(); } else this.ws.send('ping'); }, PULSO); this.liga(); }
  liga() { if (this.morta || document.hidden) return; clearTimeout(this.tenta); this.ouvi = performance.now(); const ws = this.ws = new WebSocket(`${servidor}/fila/${this.modo}`);
    ws.onopen = () => { ws.send(JSON.stringify({ o:'procura', v:VERSAO, jogo:window.__jogoN || JOGO })); if (this.robo) this.manda({ o:'robo' }); };
    ws.onmessage = e => { if (ws !== this.ws) return; this.ouvi = performance.now(); if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.o === 'fila') { this.falhas = 0; return; } if (m.o === 'par' || m.o === 'erro') this.fecha(); this.avisa(m); };
    ws.onclose = () => { if (ws !== this.ws || this.morta) return; this.ws = null; if (++this.falhas > 4) { this.fecha(); return this.avisa({ o:'erro', por:'fora-do-ar' }); } this.tenta = setTimeout(() => this.liga(), 500*2**this.falhas); }; }
  manda(m) { this.robo = m.o === 'robo'; if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  solta() { clearTimeout(this.tenta); const ws = this.ws; this.ws = null; ws?.close(); }
  fecha() { this.morta = true; clearInterval(this.pulso); document.removeEventListener('visibilitychange', this.olha); this.solta(); }
}
// a sala que o servidor abriu para os dois. Devolve null se o outro não chegou
async function entraPar(modo, horda, codigo) {
  const rede = new Rede({ quem:QUEM, servidor, codigo }); rede.contra = 'pessoa'; window.__rede = rede; window.__medidas.t0 = performance.now(); const tira = rede.ouve(m => { if (m.o === 'codigo') history.replaceState(null, '', limpo()); }), vem = rede.proxima('sala', 'erro', 'fechou', 'fim'); rede.procura(modo, '', horda); const m = await vem; tira();
  if (m.o === 'sala') return { rede, sala:m, ELE:{ n:m.jogadores[1 - m.lado].nome, cara:'sertao/quincas0.webp' } }; rede.fecha(); return null;
}
// a tela t é a de escolher os monstros (ou a das regras): dá para ler e escolher enquanto procura. Devolve { rede, sala, ELE } ou { erro }
export async function procurar(T, modo, t, minha) {
  const N = t.quantos || 3, bando = t.bando || (L => L), bs = [...t.querySelectorAll('.bicho')], livre = modo !== 'cerco', pe = $('.pe', t), regras = $('.regras', t); let atual = [...minha];
  if (!t.dataset.fila) { t.dataset.fila = 1; $('[data-pronto]', t).remove(); el('<b class="cron" aria-label="tempo de espera">0:00</b>', $('.topo', t)); el('<div class="painel oferta" hidden role="status"><span></span></div>', pe); el('<button class="bt ma" data-chama hidden><span>Chamar um amigo</span></button>', pe); el('<button class="bt am" data-robo2 hidden><span>Jogar com o Robô</span></button>', pe); }
  // sempre 3: o que entra tira o que está há mais tempo, para a escolha valer na hora em que alguém chegar
  const pinta = () => { for (const b of bs) { const on = atual.includes(b.dataset.k); b.classList.toggle('on', on); $('.ok', b).textContent = on ? '✓' : '+'; } };
  if (livre) { pinta(); for (const b of bs) b.onclick = () => { const k = b.dataset.k; if (!atual.includes(k)) { atual = [...atual, k].slice(-N); pinta(); } }; }
  const titulo = s => poe(t, 'h1', s), chama = $('[data-chama]', t), robo = $('[data-robo2]', t), oferta = $('.oferta', pe); let parou = false, oferecido = false;
  const oferece = s => { oferecido = true; poe(oferta, 'span', s); regras.hidden = true; for (const e of [oferta, chama, robo]) e.hidden = false; };
  regras.hidden = false; for (const e of [oferta, chama, robo]) e.hidden = true; poe(t, '.sub', livre ? `Escolha ${modo === 'corrida' ? 'suas 3 torres' : N === 1 ? 'sua horda' : 'seus 3 monstros'} enquanto espera.` : 'Veja como funciona enquanto espera.'); poe(t, '.cron', ''); mostra(t); conta(`procurou ${modo}`); const abriu = performance.now(); ENTRA.sair = () => { ENTRA.sair = null; conta(`desistiu ${modo}`, (performance.now() - abriu)/1000); };
  const sub = $('.sub', t).textContent; $('.cron', t).innerHTML = '<span class="pontos"><i></i><i></i><i></i></span>'; await esperaBase((s, lenta) => lenta ? poe(t, '.sub', `${sub.replace(' enquanto espera', '')} Internet lenta, baixando.`) : titulo(s)); poe(t, '.sub', sub);   // só entra na fila com a vila pronta: ninguém espera pelo carregamento do outro
  titulo('Procurando adversário'); poe(t, '.cron', '0:00'); const ini = performance.now(), seg = () => (performance.now() - ini)/1000;
  const chegou = []; let acorda = null; const ouve = m => { chegou.push(m); acorda?.(); }, vem = async () => { while (!chegou.length) await new Promise(ok => { acorda = ok; }); return chegou.shift(); };
  let fila = new Fila(modo, ouve); ENTRA.sair = () => { ENTRA.sair = null; conta(`desistiu ${modo}`, seg()); fila.fecha(); }; chama.onclick = () => ouve({ o:'amigo' }); robo.onclick = () => ouve({ o:'robo' });
  const cron = setInterval(() => { if (parou) return; const s = seg(); poe(t, '.cron', relogio(s)); if (s >= SOZINHO && !oferecido) oferece('Ninguém chegou ainda. Continuamos procurando.'); if (s >= DESISTE) ouve({ o:'erro', por:'ninguem' }); }, 250), fim = () => { clearInterval(cron); ENTRA.sair = null; };
  for (;;) {
    const m = await vem();
    if (m.o === 'par') { titulo('Adversário encontrado'); const r = await entraPar(modo, bando(atual), m.codigo); if (r) { conta(`achou ${modo}`, seg()); fim(); return r; } titulo('Procurando adversário'); conta(`faltou ${modo}`, seg()); fila = new Fila(modo, ouve); }
    else if (m.o === 'amigo') { conta(`amigo ${modo}`, seg()); fim(); fila.fecha(); recomeca('criar'); return new Promise(() => {}); }
    else if (m.o === 'robo') { conta(`robo ${modo}`, seg()); fim(); return comRobo(T, modo, t, bando(atual), fila, atual); }
    else if (m.o === 'erro' && !parou) { if (m.por === 'versao') { fim(); return { erro:'versao' }; } parou = true; fila.fecha(); conta(`erro ${modo} ${m.por}`, seg()); titulo('Sem adversário agora'); oferece(m.por === 'ninguem' ? 'Ninguém chegou em 5 minutos. Tente mais tarde.' : ERROS[m.por] || ERROS['fora-do-ar']); }
  }
}
// joga com o Robô sem sair da fila. Quando alguém chega, um convite aparece por cima; só troca de partida quem tocar nele
async function comRobo(T, modo, t, minha, fila, escolha) {
  const rede = new RedeRobo(modo), ini = performance.now(), seg = () => (performance.now() - ini)/1000; window.__rede = rede; let convite = null, some = 0; const tira = () => { clearTimeout(some); convite?.remove(); convite = null; }, aviso = (s, quanto) => { tira(); convite = el(`<div class="chama" role="status"><b>${s}</b></div>`, palco); some = setTimeout(tira, quanto*1000); };
  if (!fila.morta) { fila.manda({ o:'robo' }); fila.avisa = m => {
    if (m.o === 'chegou') { aviso('Chegou um adversário', CHAMADO); conta(`chamado ${modo}`, seg()); const nao = el('<button class="bt ma"><span>Agora não</span></button>', convite), sim = el('<button class="bt am"><span>Trocar de partida</span></button>', convite); nao.onclick = tira; sim.onclick = () => { sim.disabled = nao.disabled = true; fila.manda({ o:'quero' }); clearTimeout(some); some = setTimeout(tira, 8000); }; }
    else if (m.o === 'chamei') { aviso('Chamando o adversário', CHAMADO); fila.manda({ o:'robo' }); }
    else if (m.o === 'foi') { aviso('O adversário já saiu', 2.5); fila.manda({ o:'robo' }); }
    else if (m.o === 'par') { tira(); const horda = rede.pedido?.horda || minha, par = entraPar(modo, horda, m.codigo); ENTRA.sair = null; ENTRA.depois = async () => { ENTRA.depois = null; const r = await par; if (!r) return procurar(T, modo, t, t.bando ? escolha : horda); conta(`achou ${modo}`, seg()); return r; }; rede.troca(); }
    else if (m.o === 'erro') tira(); }; }
  ENTRA.sair = () => { ENTRA.sair = null; tira(); fila.fecha(); }; const vem = rede.proxima('sala'); rede.procura(modo, '', minha); return { rede, sala:await vem, ELE:ROBO_ELE };
}
