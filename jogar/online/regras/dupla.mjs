// Sobrevivência em dupla, só as contas. Uma vila só (o __sim de mundo.js com o __dupla de mundo-dupla.js), igual nos dois aparelhos e no juiz.
// Portão e vidas em comum. Cada um tem o seu dinheiro: ganha as moedas dos monstros que as PRÓPRIAS torres derrubam (PARTE diz quanto disso vai para o parceiro).
// O que não é de torre de ninguém (prêmio de onda) é dividido ao meio.
// Cada um constrói onde quiser, e só o dono melhora ou derruba a própria torre. Acaba quando o portão cai; o placar é a onda alcançada.
import { PASSOS, DT, TORRES, digital } from './comum.mjs?v=bc50d747';
export const OURO = 120;   // moedas de cada um no começo
export const PARTE = 0;   // fatia do abate que vai para o parceiro (0 = tudo para quem derrubou; .3 = 70/30). Vira opção de configuração depois
export const DURA = +(globalThis.process?.env?.DUPLA_DURA || 240);   // segundos: o servidor no ar encerra a sala aos 350 (MODOS.cerco.teto); a partida acaba antes, sem publicar nada novo nele
const DESTRUIR = 20;   // ['s', 20 + lugar] derruba a torre; ['s', lugar] melhora. O servidor já aceita 's' com número de 0 a 39
export const PEDIDO = { constroi:(i, k) => ['t', i, k], sobe:i => ['s', i], destroi:i => ['s', DESTRUIR + i] };
export class Dupla {
  constructor(vila, onda, { semente, parte = PARTE }) {   // vila = __sim; onda = __dupla
    Object.assign(this, { v:vila, d:onda, n:0, fim:null, carteira:[OURO, OURO], dono:{}, recusadas:0, parte, ganho:[0, 0], abates:[0, 0], comum:0 }); onda.nova({ semente, ouro:0 });
  }
  get tempo() { return this.n*DT; }
  // contra o Robô (robo.mjs): quem escolhe a jogada do parceiro é a própria partida, com o dinheiro dele
  doRobo() { return escolheRobo(this, 1, TORRES); }
  // a compra passa pela regra do jogo com o dinheiro de quem pediu na mesa; depois a mesa volta a zero
  joga(p, [tipo, n, k]) { if (this.fim) return; const S = this.v.S(), i = tipo === 's' && n >= DESTRUIR ? n - DESTRUIR : n, minha = this.dono[i] === p && S.towers[i];
    if (tipo === 's' && n >= DESTRUIR) { if (!minha) { this.recusadas++; return; } this.d.destroi(i); delete this.dono[i]; return; }
    const tinha = Math.floor(this.carteira[p]); S.gold = tinha;
    if (tipo === 't' && !S.towers[i] && TORRES.includes(k)) { this.v.torre(i, k); if (S.towers[i]) this.dono[i] = p; } else if (tipo === 's' && minha) this.v.sobe(i);
    if (S.gold === tinha) this.recusadas++; this.carteira[p] -= tinha - S.gold; S.gold = 0; }
  turno(jogadas = []) { for (const [p, , j] of jogadas) this.joga(p, j); for (let i = 0; i < PASSOS; i++) this.passo(); }
  passo() {
    if (this.fim) return; this.n++; const S = this.v.S(); S.gold = 0; this.d.passo(); let g = S.gold; S.gold = 0; if (g) { const R = this.d.rende(), paga = (p, v) => { this.carteira[p] += v; this.ganho[p] += v; };
      for (const i in R) { const p = this.dono[i]; if (p == null) continue; g -= R[i]; this.abates[p] += R[i]; paga(p, R[i]*(1 - this.parte)); paga(1 - p, R[i]*this.parte); }
      this.comum += g; paga(0, g/2); paga(1, g/2); }
    if (this.v.vida() <= 0) this.fim = { v:-1, por:'portao' }; else if (this.tempo >= DURA - 1e-9) this.fim = { v:-1, por:'tempo' };
  }
  placar() { return { onda:this.d.onda(), vida:this.v.vida(), ouro:this.carteira.map(Math.floor), torres:[0, 1].map(p => Object.values(this.dono).filter(x => x === p).length), vivos:this.v.vivos(), ganho:this.ganho.map(Math.floor), abates:this.abates.map(Math.floor) }; }
  digital() { const L = [this.n, ...this.carteira]; for (let i = 0; i < 20; i++) L.push(this.dono[i] ?? -1); this.d.numeros(L); return digital(L); }
}
// o robô parceiro: constrói e melhora com o dinheiro dele, sem tocar no que é do outro. Os melhores lugares primeiro (os de dentro, que pegam as duas estradas)
export const ROBO_FOLGA = +(globalThis.process?.env?.ROBO_FOLGA || 3);   // quantas torres o Robô pode ter a mais que o parceiro
export const LUGARES_BONS = [4, 7, 6, 9, 5, 8, 2, 10, 3, 11, 0, 12, 1, 13];
export function escolheRobo(J, p, torres, acaso = Math.random) {
  const T = J.v.S().towers, ouro = J.carteira[p], minhas = Object.keys(J.dono).map(Number).filter(i => J.dono[i] === p && T[i]), vazias = LUGARES_BONS.filter(i => !T[i]), sobe = minhas.filter(i => T[i].lvl < 2 && !(T[i].obra > 0));
  const um = L => L[Math.floor(acaso()*L.length)], dele = Object.keys(J.dono).filter(i => J.dono[i] === 1 - p && T[i]).length;
  if (minhas.length >= dele + ROBO_FOLGA) return null;   // o Robô não carrega a partida sozinho: espera o parceiro construir (quem fica parado perde)
  if (sobe.length && (minhas.length >= 5 || !vazias.length || minhas.length >= 3 && acaso() < .4)) return PEDIDO.sobe(um(sobe));
  if (ouro >= 90 && vazias.length) return PEDIDO.constroi(vazias[acaso() < .7 ? 0 : Math.floor(acaso()*vazias.length)], minhas.length < 2 ? um(['mira', 'fogo', 'mago']) : um(torres));   // as duas primeiras batem forte
  return null;
}
