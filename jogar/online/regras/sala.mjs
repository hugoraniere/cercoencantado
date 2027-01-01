// Regras da sala, sem saber como as mensagens viajam: não abre porta, não lê relógio, não usa timer. Quem hospeda (servidor.mjs aqui; um Durable Object um dia)
// entrega o que chegou com a hora, chama tique() de tempos em tempos e envia o que estiver em saida: [[lado, mensagem], ...].
import { MODOS, TURNO, VERSAO, mistura, jogadaOk, aceitos } from './comum.mjs?v=1e19d97a';
const CONTA = 3000, PULSO = 500, SUMIU = 2500, PREPARA = 60000;   // ms: contagem 3, 2, 1; sinal de vida durante ela; silêncio até valer como queda; prazo para os dois ficarem prontos
const POR_TURNO = 6, GUARDADAS = 40, FRASE = 1500;   // por jogador: jogadas por turno; jogadas esperando a vez; ms entre frases
const ACORDO = 4000, ATRASO = 15000;   // ms esperando o segundo "acabou": quando o primeiro admite que perdeu; quando diz que ganhou
const MOTIVOS = ['portao', 'tempo', 'pontos'], nomeOk = s => typeof s === 'string' && s.length < 24 ? s : 'Jogador';

export const entradaOk = m => m?.v === VERSAO && Object.hasOwn(MODOS, m.modo) && Number.isInteger(m.n) && Array.isArray(m.horda) && m.horda.length === 3
  && new Set(m.horda).size === 3 && m.horda.every(k => aceitos(m.modo).includes(k));

export class Sala {
  constructor({ modo, entradas, chaves, sorteio, agora, ritmo = 1 }) {
    Object.assign(this, { modo, chaves, ritmo, estado:'preparando', criada:agora, inicio:0, pulso:0, turno:0, semente:mistura(sorteio, entradas[0].n, entradas[1].n),
      saida:[], espera:[[], []], jogadas:[], provas:[new Map(), new Map()], separou:null, acabou:[null, null], resultado:null, voltas:0 });
    this.jogadores = entradas.map(e => ({ nome:nomeOk(e.nome), horda:e.horda, pronto:null, q:0, frase:-1e9, visto:agora, longe:0, fora:0, ligado:true }));
    for (const p of [0, 1]) this.apresenta(p);
  }
  apresenta(p) { this.manda(p, { o:'sala', lado:p, chave:this.chaves[p], semente:this.semente, modo:this.modo, ritmo:this.ritmo, jogadores:this.jogadores.map(({ nome, horda }) => ({ nome, horda })) }); }
  manda(p, m) { if (this.jogadores[p].ligado) this.saida.push([p, m]); }
  todos(m) { this.manda(0, m); this.manda(1, m); }

  recebe(p, m, agora) {
    const j = this.jogadores[p]; j.visto = agora;
    if (this.estado === 'fim' || !m || typeof m !== 'object') return;
    if (m.o === 'sai') { if (!this.acabou[p]) this.termina(1 - p, 'saiu'); }   // quem já viu o fim da partida pode sair sem perder
    else if (this.estado === 'preparando') { if (m.o === 'pronto' && Number.isInteger(m.h)) this.pronto(p, m.h, agora); }
    else if (m.o === 'j') this.jogada(p, m, agora);
    else if (m.o === 'p') this.confere(p, m.t, m.h);
    else if (m.o === 'fim') this.contou(p, m, agora);
  }
  pronto(p, h, agora) {
    this.jogadores[p].pronto = h; const [a, b] = this.jogadores.map(x => x.pronto); if (a == null || b == null) return;
    if (a !== b) return this.termina(-1, 'versoes');   // os dois jogos já nascem diferentes: ninguém perde por isso
    this.estado = 'jogando'; this.inicio = agora + CONTA/this.ritmo; this.todos({ o:'ja', em:CONTA/this.ritmo });
  }
  // q em ordem: a jogada mandada de novo depois de uma queda não entra duas vezes. A recusada conta no q e o aparelho fica sabendo
  jogada(p, { q, j }, agora) {
    const eu = this.jogadores[p]; if (q !== eu.q + 1) return; eu.q = q;
    const cedo = Array.isArray(j) && j[0] === 'f' && agora - eu.frase < FRASE;
    if (!jogadaOk(j, this.modo) || j[0] === 'm' && !eu.horda.includes(j[1]) || this.espera[p].length >= GUARDADAS || cedo) return this.manda(p, { o:'nao', q });
    if (j[0] === 'f') eu.frase = agora; this.espera[p].push([p, q, j, agora]);
  }
  confere(p, t, h) {
    if (!Number.isInteger(t) || t <= 0 || t > this.turno || !Number.isInteger(h)) return; const meu = this.provas[p], dele = this.provas[1 - p];
    if (!dele.has(t)) { if (meu.size < 1000) meu.set(t, h); return; }
    if (dele.get(t) !== h) { this.separou = t; return this.termina(-1, 'diferente', true); }   // seguir jogando partidas diferentes não serve a ninguém
    dele.delete(t);
  }
  contou(p, { t, v, h, por }, agora) {
    if (!Number.isInteger(t) || t <= 0 || t > this.turno || !Number.isInteger(h) || ![-1, 0, 1].includes(v) || !MOTIVOS.includes(por)) return;
    this.acabou[p] ??= { t, v, h, por, em:agora }; this.fecha(agora);
  }

  caiu(p) { this.jogadores[p].ligado = false; }
  voltou(p, desde, agora, novo = false) {
    const j = this.jogadores[p]; j.ligado = true; j.visto = agora; this.voltas++;
    if (this.estado === 'fim') return this.manda(p, this.resultado); if (this.estado === 'preparando') return this.apresenta(p);   // o aparelho que já tem esta sala só repete o "pronto"
    if (novo) this.apresenta(p); this.manda(p, { o:'ja', em:Math.max(0, this.inicio - agora) });   // a queda pode ter engolido o primeiro
    this.manda(p, { o:'lote', ate:this.turno, q:j.q, j:this.jogadas.filter(([t]) => t > (Number.isInteger(desde) ? desde : 0)) });
  }

  tique(agora) {
    if (this.estado === 'preparando') return this.preparo(agora); if (this.estado !== 'jogando') return;
    if (agora < this.inicio && agora - this.pulso > PULSO) { this.pulso = agora; this.todos({ o:'pulso' }); }
    const ate = Math.floor((agora - this.inicio)/(TURNO/this.ritmo)); while (this.turno < ate) this.umTurno();
    this.sumidos(agora); this.fecha(agora);
    if (this.turno > (MODOS[this.modo].teto + 20)*1000/TURNO) this.termina(-1, 'diferente', true);   // a partida já tinha de ter acabado
  }
  preparo(agora) {
    const espera = MODOS[this.modo].espera*1000, foi = this.jogadores.map(j => !j.ligado && agora - j.visto > espera);
    if (foi.some(Boolean) || agora - this.criada > PREPARA) this.termina(-1, 'demorou', false, foi.some(Boolean) ? foi : this.jogadores.map(j => j.pronto == null));
  }
  umTurno() {
    this.turno++; const L = this.espera.flatMap(f => f.splice(0, POR_TURNO)).sort((a, b) => a[3] - b[3]).map(x => x.slice(0, 3));
    if (L.length) this.jogadas.push([this.turno, L]); this.todos(L.length ? [this.turno, L] : [this.turno]);
  }
  sumidos(agora) {
    const espera = MODOS[this.modo].espera*1000, foi = [false, false];
    this.jogadores.forEach((j, p) => {
      if (this.acabou[p]) return;   // já contou o fim: não precisa mais dar sinal
      const some = agora - Math.max(j.visto, this.inicio);
      if (some <= SUMIU) { if (j.longe) { j.fora += agora - j.longe; j.longe = 0; this.manda(1 - p, { o:'perto' }); } return; }
      if (!j.longe) { j.longe = agora - some; this.manda(1 - p, { o:'longe', s:(espera - j.fora)/1000 }); }
      foi[p] = agora - j.longe + j.fora > espera;
    });
    if (foi[0] && foi[1]) return this.termina(-1, 'sumiu');
    for (const p of [0, 1]) if (foi[p]) { const c = this.acabou[1 - p]; if (c) this.termina(c.v, c.por, true); else this.termina(1 - p, 'sumiu'); }
  }
  // Os dois contam o mesmo fim: vale. Contam fins diferentes, ou só um conta que ganhou com o outro presente: anulada até o juiz refazer. Só um conta, e conta que perdeu: vale.
  fecha(agora) {
    if (this.estado !== 'jogando') return; const [a, b] = this.acabou;
    if (a && b) { const igual = a.t === b.t && a.v === b.v && a.h === b.h; return this.termina(igual ? a.v : -1, igual ? a.por : 'diferente', !igual); }
    const p = a ? 0 : 1, c = a || b; if (!c) return;
    if (c.v === 1 - p) { if (agora - c.em > ACORDO) this.termina(c.v, c.por, true); }
    else if (agora - c.em > ATRASO && !this.jogadores[1 - p].longe) this.termina(-1, 'diferente', true);
  }
  // conferir: só o juiz pode dar a palavra final. faltou: quem não chegou a ficar pronto
  termina(v, por, conferir = false, faltou = null) {
    if (this.estado === 'fim') return; this.estado = 'fim'; this.resultado = { o:'fim', v, por, conferir, separou:this.separou, ...(faltou ? { faltou } : {}) }; this.todos(this.resultado);
  }
  // o que fica guardado: com isto o juiz refaz a partida inteira
  guarda() {
    return { versao:VERSAO, modo:this.modo, semente:this.semente, ritmo:this.ritmo, turnos:this.turno, jogadores:this.jogadores.map(({ nome, horda, q, fora }) => ({ nome, horda, jogadas:q, fora })),
      jogadas:this.jogadas, acabou:this.acabou, resultado:this.resultado, separou:this.separou, voltas:this.voltas };
  }
}
