// Horda contra Horda, só as contas. Roda igual nos dois aparelhos e no juiz. vilas[p] = __sim da vila do jogador p.
import { DT, PASSOS, MODOS, PRECO, mistura, digital } from './comum.mjs?v=118de799';
const TORRES0 = [[3, 'mira', 1], [4, 'fogo', 0], [1, 'gelo', 0], [5, 'mago', 1]], VIDA = 2.8, PASSO = 1.45, FILA = .62, PINGA = 8; export const OURO = 200, FORTE = 40;   // moedas no começo; a partir de que segundo os monstros vêm mais fortes
export class Horda {
  constructor(vilas, { semente, hordas }) { Object.assign(this, { vilas, hordas, n:0, fila:[[], []], espera:[0, 0], fim:null, frases:[], usadas:[], recusadas:0 }); vilas.forEach((v, p) => v.nova({ semente:mistura(semente, p), torres:TORRES0, ouro:OURO })); }
  get tempo() { return this.n*DT; }
  joga(p, j) { const v = this.vilas[p]; if (this.fim) return; const antes = v.ouro();
    if (j[0] === 'm') { const [preco, n] = PRECO[j[1]]; if (this.hordas[p].includes(j[1]) && v.gasta(preco)) this.fila[p].push(...Array(n).fill(j[1])); } else if (j[0] === 't') v.torre(j[1], j[2]); else if (j[0] === 's') v.sobe(j[1]); else if (j[0] === 'f') { this.frases.push([p, j[1]]); return; }
    if (v.ouro() === antes) this.recusadas++; }
  // um turno: primeiro as jogadas, na ordem do servidor; depois os passos
  turno(jogadas = []) { for (const [p, , j] of jogadas) this.joga(p, j); for (let i = 0; i < PASSOS; i++) this.passo(); }
  passo() { if (this.fim) return; this.n++; const V = this.vilas, cresce = 1 + Math.max(0, this.tempo - FORTE)/18;   // depois do FORTE, +100% de vida a cada 18 s: é o que faz o portão decidir
    for (let p = 0; p < 2; p++) { const f = this.fila[p], alvo = V[1 - p]; this.espera[p] = Math.max(0, this.espera[p] - DT); if (f.length && this.espera[p] <= 0) { const k = f.shift(), [preco, n] = PRECO[k]; alvo.solta(k, VIDA*cresce, PASSO, preco/n/2); this.espera[p] = FILA; } }
    for (const v of V) v.passo(); for (let p = 0; p < 2; p++) V[p].rende(V[1 - p].conta().renda + DT*PINGA);
    const [a, b] = V.map(v => v.vida()); if (a <= 0 || b <= 0 || this.tempo >= MODOS.horda.limite) { const ma = V[1].metros(), mb = V[0].metros(); this.fim = { v:a !== b ? +(b > a) : ma !== mb ? +(mb > ma) : -1, por:a <= 0 || b <= 0 ? 'portao' : 'tempo' }; } }
  placar() { const V = this.vilas; return { vida:V.map(v => v.vida()), metros:[V[1].metros(), V[0].metros()], ouro:V.map(v => v.ouro()), vivos:V.map(v => v.vivos()) }; }
  digital() { const L = [this.n, this.espera[0], this.espera[1], this.fila[0].length, this.fila[1].length]; for (const v of this.vilas) v.numeros(L); return digital(L); }
}
