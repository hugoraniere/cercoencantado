// Corrida das Ondas, só as contas. Roda igual nos dois aparelhos e no juiz. vilas[p] = __sim da vila do jogador p.
// As mesmas ondas, com o mesmo sorteio, chegam nas duas vilas; cada um defende a sua. Limpou, vem a próxima. Quem estiver na frente no fim ganha.
import { DT, PASSOS, digital } from './comum.mjs?v=beaf0637';
export const DURA = 120, ONDAS = 12;   // segundos; quantas ondas existem
export const OURO = 160;   // moedas no começo
const ABATE = 2.4, VIDA = .75, PASSO = 2, FILA = .38, RESPIRO = .3, PRIMEIRAS = [[13, 1], [6, 0]];   // ABATE: a moeda vem só do monstro derrubado, e cada um vale 2,4 vezes o do jogo solo (antes caíam 4 moedas por segundo sozinhas). PRIMEIRAS: plataforma e nível das duas torres que já vêm prontas
const TIPOS = ['corposeco', 'sapo', 'sapo', 'corposeco', 'sapo', 'ipupiara'];
export const onda = n => Array.from({ length:3 + n }, (_, i) => TIPOS[i % (n < 2 ? 3 : 6)]);
export class Corrida {
  constructor(vilas, { semente, hordas }) {   // hordas[p]: as 3 torres do jogador p (o nome vem do protocolo)
    Object.assign(this, { vilas, torres:hordas, n:0, fim:null, frases:[], recusadas:0, corre:vilas.map(() => ({ onda:0, fila:[], espera:0, total:1 })) });
    vilas.forEach((v, p) => v.nova({ semente, tipos:hordas[p], torres:PRIMEIRAS.map(([i, nivel], k) => [i, hordas[p][k], nivel]), ouro:OURO }));
  }
  get tempo() { return this.n*DT; }
  joga(p, j) { const v = this.vilas[p], antes = v.ouro(); if (this.fim) return;
    if (j[0] === 'f') { this.frases.push([p, j[1]]); return; } if (j[0] === 't' && this.torres[p].includes(j[2])) v.torre(j[1], j[2]); else if (j[0] === 's') v.sobe(j[1]); if (v.ouro() === antes) this.recusadas++; }
  turno(jogadas = []) { for (const [p, , j] of jogadas) this.joga(p, j); for (let i = 0; i < PASSOS; i++) this.passo(); }
  passo() {
    if (this.fim) return; this.n++;
    this.vilas.forEach((v, p) => { const c = this.corre[p];
      if (!c.fila.length && !v.vivos() && c.onda <= ONDAS && ++c.onda <= ONDAS) { c.fila = onda(c.onda); c.total = c.fila.length; c.espera = RESPIRO; }
      if ((c.espera -= DT) <= 0 && c.fila.length) { v.solta(c.fila.shift(), VIDA, PASSO, 0); c.espera = FILA; }
      const antes = v.ouro(); v.passo(); const g = v.ouro() - antes; if (g > 0) v.rende(g*(ABATE - 1)); });
    this.acaba();
  }
  // quanto da onda de agora já caiu, de 0 a 100
  parte(p) { const c = this.corre[p]; return c.onda > ONDAS ? 100 : Math.round(100*Math.max(0, 1 - (c.fila.length + this.vilas[p].vivos())/c.total)); }
  // quem está na frente: a onda; na mesma onda, quem já derrubou mais dela
  frente() { const [a, b] = this.corre.map(c => c.onda), x = a - b || this.parte(0) - this.parte(1); return x > 0 ? 0 : x < 0 ? 1 : -1; }
  acaba() {
    const caiu = this.vilas.map(v => v.vida() <= 0), passou = this.corre.some(c => c.onda > ONDAS); if (!caiu[0] && !caiu[1] && !passou && this.tempo < DURA - 1e-9) return;
    this.fim = { v:caiu[0] !== caiu[1] ? (caiu[0] ? 1 : 0) : this.frente(), por:caiu[0] || caiu[1] ? 'portao' : passou ? 'pontos' : 'tempo' };
  }
  placar() { const V = this.vilas; return { onda:this.corre.map(c => Math.min(ONDAS, c.onda)), parte:[this.parte(0), this.parte(1)], vida:V.map(v => v.vida()), ouro:V.map(v => v.ouro()), vivos:V.map(v => v.vivos()) }; }
  digital() { const L = [this.n]; for (const c of this.corre) L.push(c.onda, c.espera, c.fila.length); for (const v of this.vilas) v.numeros(L); return digital(L); }
}
