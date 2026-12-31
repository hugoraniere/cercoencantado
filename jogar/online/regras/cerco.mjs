// Cerco Trocado com os dois online, só as contas. Números das rodadas 3 e 4 da simulação. Montagem de 30 s, depois 3 rodadas; em cada uma, um ataca 40 s e depois o outro.
import { DT, PASSOS, PRECO, mistura, digital } from './comum.mjs?v=7691026e';
const VIDA = 2.6, PASSO = 1.6, FILA = .5; export const MONTA = 30, AVISO = 2, LADO = 40, ESCOLHE = 10, RODADAS = 3;
export class Cerco {
  constructor(vilas, { semente }) { const um = semente & 1, F = [{ f:'monta', s:MONTA }]; for (let r = 1; r <= RODADAS; r++) { for (const q of [um, 1 - um]) F.push({ f:'aviso', s:AVISO, r, q }, { f:'lado', s:LADO, r, q }); if (r < RODADAS) F.push({ f:'escolhe', s:ESCOLHE, r }); }
    Object.assign(this, { vilas, fases:F, i:0, n:0, desde:0, pontos:[0, 0], rodadas:Array.from({ length:RODADAS }, () => [0, 0]), bolsa:[0, 0], bonus:[0, 0], escolha:[null, null], fila:[], espera:0, fim:null, frases:[], recusadas:0 }); vilas.forEach((v, p) => { v.cerco(); v.nova({ semente:mistura(semente, p), ouro:300 }); }); }
  get tempo() { return this.n*DT; } get fase() { return this.fases[this.i]; } get falta() { return this.fase.s - (this.n - this.desde)*DT; }
  // o placar é a soma das rodadas já arredondadas: a conta que a pessoa faz na tela tem de fechar
  pts(p) { return this.rodadas.reduce((s, r) => s + Math.floor(r[p]), 0); }
  // a ajuda compara só as rodadas que já fecharam: com a rodada no meio, quem ataca em segundo estaria sempre atrás
  atras(p) { const L = this.rodadas.slice(0, (this.fase.r || 1) - 1), s = q => L.reduce((t, r) => t + Math.floor(r[q]), 0); return s(p) < s(1 - p); }
  joga(p, j) { if (this.fim) return; const v = this.vilas[p], F = this.fase, [o, a, b] = j; if (o === 'f') { this.frases.push([p, a]); return; } const vale = this.podia(p, v, F, o, a, b); if (!vale) this.recusadas++; }
  podia(p, v, F, o, a, b) { if (o === 'm') { const [preco, n] = PRECO[a]; if (F.f !== 'lado' || F.q !== p || this.bolsa[p] < preco) return false; this.bolsa[p] -= preco; this.fila.push(...Array(n).fill(a)); return true; }
    if (o === 't' || o === 's') { if (F.f !== 'monta' && (F.f !== 'lado' || F.q === p)) return false; const g = v.ouro(); o === 't' ? v.torre(a, b) : v.sobe(a); return v.ouro() !== g; }
    if (F.f !== 'escolhe' || this.escolha[p]) return false; if (o === 'u') { if (!v.muda(a, b)) return false; v.rende(20); this.escolha[p] = 'mover'; return true; } this.escolha[p] = a; if (a === 'defesa') v.rende(40); else this.bonus[p] = 20; return true; }
  turno(jogadas = []) { for (const [p, , j] of jogadas) this.joga(p, j); for (let i = 0; i < PASSOS; i++) this.passo(); }
  passo() { if (this.fim) return; this.n++; const F = this.fase, V = this.vilas;
    if (F.f === 'monta') for (const v of V) v.passo();
    else if (F.f === 'lado') { const p = F.q, alvo = V[1 - p], vale = F.r === RODADAS ? 2 : 1; this.bolsa[p] += DT*10*(this.atras(p) ? 1.2 : 1); this.espera = Math.max(0, this.espera - DT); if (this.fila.length && this.espera <= 0) { alvo.solta(this.fila.shift(), VIDA, PASSO, 0); this.espera = FILA; }
      alvo.passo(); alvo.cura(); const m = alvo.conta().andou*vale; this.pontos[p] += m; this.rodadas[F.r - 1][p] += m; }
    if ((this.n - this.desde)*DT >= F.s - 1e-9) this.troca(); }
  troca() { const V = this.vilas, era = this.fase; this.desde = this.n; if (era.f === 'escolhe') { for (let p = 0; p < 2; p++) if (!this.escolha[p]) V[p].rende(40); this.escolha = [null, null]; }   // quem não escolheu leva a defesa
    if (++this.i >= this.fases.length) { this.i--; const [a, b] = [this.pts(0), this.pts(1)]; this.fim = { v:a === b ? -1 : +(b > a), por:'pontos' }; return; }
    const F = this.fase; if (F.f === 'aviso') { V[1 - F.q].limpa(); this.fila = []; this.espera = 0; if (F.r > 1) V[1 - F.q].rende(170); this.bolsa[F.q] = 150 + this.bonus[F.q]; this.bonus[F.q] = 0; } }
  placar() { return { pontos:[this.pts(0), this.pts(1)], ouro:this.vilas.map(v => v.ouro()), bolsa:this.bolsa.map(Math.floor), vivos:this.vilas.map(v => v.vivos()), vida:this.vilas.map(v => v.vida()), metros:this.vilas.map(v => v.metros()).reverse() }; }
  digital() { const L = [this.n, this.i, this.espera, this.fila.length, ...this.pontos, ...this.rodadas.flat(), ...this.bolsa, ...this.bonus]; for (const v of this.vilas) v.numeros(L); return digital(L); }
}
