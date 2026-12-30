// A Horda entre duas pessoas: os dois aparelhos fazem esta mesma partida (regra.js) e só trocam os toques, na ordem que o servidor manda.
// Roda no quadro da partida e no Node (frentes/pvp-rede/ferramentas/contas.mjs). Tem a mesma forma das partidas de frentes/pvp-rede/regras/.
(raiz => {
const { CHEFE, PODER, Partida } = raiz.Regra, { CONVIDADO, JEITOS, sorteDe, poder } = raiz.Robos;
const PASSOS_S = 30, REGRA_S = 20, PENSA = 240;   // passos por segundo da rede e da regra; de quantos em quantos passos da regra o Robô pensa (12 s)
// O servidor já aceita um pedido com um número de 0 a 39 (['s', n]). É por ele que os toques viajam: o servidor não muda por causa deste modo
const CHAMA = 8, DESFAZ = 10, VOLTA = 11, PODE = 12, NP = Object.keys(PODER);
const PEDIDO = { manda:(i, tri) => ['s', i*2 + tri], chefe:tri => ['s', CHAMA + tri], desfaz:() => ['s', DESFAZ], volta:() => ['s', VOLTA], poder:(k, tri) => ['s', PODE + NP.indexOf(k)*2 + tri] };
// a horda viaja como os 3 bichos do chefão; o 4º é sempre o mesmo
const chefeDe = horda => Object.keys(CHEFE).find(c => CHEFE[c].bando.includes(horda[0])) || 'curupira', bandoDe = c => [...CHEFE[c].bando, CONVIDADO[c]];
class Duas {
  constructor({ hordas, regra = {} }) { const chefes = hordas.map(chefeDe); Object.assign(this, { chefes, ks:chefes.map(bandoDe), P:Partida({ ...regra, chefes }), n:0, m:0, fim:null, fatos:[], recusadas:0, mem:{} }); }
  get tempo() { return this.n/PASSOS_S; }
  joga(l, [tipo, n]) { if (this.fim || tipo !== 's') return; const P = this.P, tri = n % 2;
    const ok = n < CHAMA ? P.escolhe(l, this.ks[l][n >> 1], tri) : n < DESFAZ ? P.escolhe(l, 'chefe', tri) : n === DESFAZ ? P.lados[l].plano.length > 0 && P.desfaz(l, P.lados[l].plano.length - 1) : n === VOLTA ? P.recolhe(l) : P.usa(l, NP[(n - PODE) >> 1], tri); if (!ok) this.recusadas++; }
  turno(jogadas = []) { for (const [l, , j] of jogadas) this.joga(l, j); for (let i = 0; i < 3; i++) this.passo(); }
  // a rede anda a 30 por segundo e a regra a 20: dois passos da regra a cada três da rede, em número inteiro
  passo() { if (this.fim) return; this.n++; const P = this.P; while (!P.fim && (this.m + 1)*PASSOS_S <= this.n*REGRA_S) { this.pensa?.(); P.passo(); this.m++; this.fatos.push(...P.fatos); } if (this.fatos.length > 900) this.fatos.splice(0, 300);
    if (P.fim) this.fim = { v:P.fim.v, por:['duelo', 'tempo'].includes(P.fim.porque) ? 'tempo' : 'portao' }; }
  // quanto já passou desde o último passo da regra, para o desenho não andar aos pulos. sobra: parte do passo da rede que ainda falta
  resto(sobra) { return Math.max(0, Math.min(1/REGRA_S, (this.n + Math.min(1, sobra))/PASSOS_S - this.m/REGRA_S)); }
  // o Robô joga neste lado, só quando a partida é toda deste aparelho
  robo(l, jeito, semente) { const sorte = sorteDe(semente); this.pensa = () => { if (this.m % PENSA === 100) JEITOS[jeito].joga(this.P, l, sorte, this.ks[l], this.mem); if (this.m % 20 === 10) poder(this.P, l, sorte); }; }
  placar() { return { vida:[0, 1].map(l => this.P.vida(l)), ouro:this.P.lados.map(S => S.ouro), vivos:[0, 1].map(l => this.P.bichos.filter(b => b.l === l).length) }; }
  numeros() { const P = this.P, L = [this.n, P.t, P.leva]; for (const S of P.lados) L.push(S.ouro, S.portao, S.vr, S.carga, S.plano.length, S.caiu, S.rei ? S.rei.hp : -1); for (const b of P.bichos) L.push(b.id, b.l, b.tri, b.p, b.hp, b.t, b.tonto); return L; }
}
// a partida vista pelo lado 1: quem joga está sempre à esquerda e de azul. Só troca os lados na leitura; a conta é a mesma nos dois aparelhos
const outro = l => 1 - l, vira = f => ({ ...f, ...(f.l === 0 || f.l === 1 ? { l:1 - f.l } : {}), ...(f.tipo === 'fim' && f.v >= 0 ? { v:1 - f.v } : {}) });
function vista(P) { const mem = new WeakMap(), um = b => { let q = mem.get(b); if (!q) mem.set(b, q = new Proxy(b, { get:(o, k) => k === 'l' ? 1 - o.l : o[k] })); return q; }, V = Object.create(P); let L = [], de = null, n = -1, fim = null;
  // o desenho lê a lista várias vezes por quadro: só é refeita quando alguém entra ou sai
  const bichos = () => { const B = P.bichos, u = B[B.length - 1]; if (B !== de || B.length !== n || u !== fim) { L = B.map(um); de = B; n = B.length; fim = u; } return L; };
  Object.defineProperties(V, { lados:{ get:() => [P.lados[1], P.lados[0]] }, bichos:{ get:bichos }, fim:{ get:() => P.fim && vira({ ...P.fim, tipo:'fim' }) } });
  for (const k of ['pode', 'vida', 'curando', 'escolhe', 'desfaz', 'recolhe', 'usa']) V[k] = (l, ...a) => P[k](outro(l), ...a); return V; }
raiz.Duas = Object.assign(Duas, { PEDIDO, vista, vira, bandoDe });
})(typeof globalThis !== 'undefined' ? globalThis : window);
