// Partida contra o Robô, inteira neste aparelho: a mesma Sala do servidor, com o Robô no outro lado. Não gasta servidor. Ele aparece sempre como "Robô".
import { Rede } from './rede.mjs?v=530addf5'; import { Sala } from './regras/sala.mjs?v=530addf5'; import { MODOS, PRECO, TORRES } from './regras/comum.mjs?v=530addf5';
export const ROBO_ELE = { n:'Robô', cara:'ui/ui_engrenagem.webp' };
const HORDAS = [['mapinguari', 'capelobo', 'caipora'], ['corposeco', 'sapo', 'ipupiara'], ['lobisomem', 'calango', 'saci']];   // na Horda, os bichos de um chefão
const um = L => L[Math.floor(Math.random()*L.length)], sorteio = () => Math.floor(Math.random()*4294967295);
export class RedeRobo extends Rede {
  constructor(modo) { super({ quem:'robo' }); Object.assign(this, { modo, contra:'robo', sala:null, t:0, ult:performance.now(), pensa:0, qr:0, horda:[], batida:setInterval(() => this.bate(), 40) }); }
  get online() { return !this.morto; }
  procura(modo, nome, horda) { this.pedido = { horda }; this.monta(); }
  denovo(horda) { this.pedido = { horda }; setTimeout(() => { if (!this.morto) this.monta(); }, 300); }
  monta() { const L = this.modo === 'corrida' ? [...TORRES] : this.modo === 'horda' ? [...um(HORDAS)] : [...MODOS[this.modo].bichos]; while (L.length > 3) L.splice(Math.floor(Math.random()*L.length), 1); this.horda = L; this.qr = 0; this.pensa = 2;
    this.sala = new Sala({ modo:this.modo, entradas:[{ nome:'Você', horda:this.pedido.horda, n:sorteio() }, { nome:'Robô', horda:L, n:sorteio() }], chaves:['eu', 'robo'], sorteio:sorteio(), agora:this.t }); this.entrega(); }
  // o que o aparelho mandaria ao servidor. O Robô está sempre pronto e concorda com o fim que o aparelho contou
  manda(m) { const s = this.sala; if (!s || this.morto) return; s.recebe(0, m, this.t); if (m.o === 'pronto' || m.o === 'fim') s.recebe(1, m, this.t); this.entrega(); }
  entrega() { for (const [p, m] of this.sala.saida.splice(0)) if (p === 0) this.recebe(m); }
  // o relógio só anda com a página na tela e o celular deitado: contra o Robô ninguém perde por atender o telefone
  bate() { const agora = performance.now(), dt = Math.min(200, agora - this.ult); this.ult = agora; if (!this.sala || this.morto || document.hidden || innerHeight > innerWidth) return;
    this.t += dt; for (const p of [0, 1]) this.sala.recebe(p, { o:'p', t:0 }, this.t); this.sala.tique(this.t); this.entrega(); if (!this.valendo || this.acabou || !this.jogo || this.jogo.fim || this.jogo.pensa || (this.pensa -= dt/1000) > 0) return;
    this.pensa = 1.6 + Math.random()*1.8; const j = this.escolhe(this.jogo); if (j) { this.sala.recebe(1, { o:'j', q:++this.qr, j }, this.t); this.entrega(); } }
  // joga simples: defende quando apertam, ataca quando sobra
  // na Horda quem pensa é a própria partida (Duas.robo, em frentes/pvp-monstros/rede.js)
  escolhe(J) { if (J.doRobo) return J.doRobo(); const v = J.vilas[1], ouro = v.ouro(), T = v.S().towers, minhas = v.torres(), vazias = T.map((t, i) => t ? -1 : i).filter(i => i >= 0), cabe = g => this.horda.filter(k => PRECO[k][0] <= g);
    const torre = () => { const boas = minhas.filter(t => t[2] < 2 && !t[3]); if (minhas.length > 5 && boas.length && Math.random() < .5) return ['s', um(boas)[0]]; return ouro >= 100 && vazias.length ? ['t', um(vazias), um(this.modo === 'corrida' ? this.horda : TORRES)] : null; }, ataca = g => { const L = cabe(g); return L.length ? ['m', um(L)] : null; };
    if (this.modo === 'cerco') { const F = J.fase; if (F.f === 'escolhe') return J.escolha[1] ? null : ['e', um(['defesa', 'horda'])]; if (F.f === 'monta' || F.f === 'lado' && F.q === 0) return torre(); return F.f === 'lado' ? ataca(J.bolsa[1]) : null; }
    if (this.modo === 'corrida') return torre();
    if (minhas.length < 2) return torre();   // a vila começa vazia: primeiro duas torres
    const aperto = v.frente() > .5 || v.vida() < 60; if ((aperto || minhas.length < 4 + J.tempo/40) && Math.random() < (aperto ? .75 : .45)) { const t = torre(); if (t || aperto) return t; } return ataca(ouro); }
  // chegou uma pessoa: esta partida acaba sem resultado
  troca() { if (this.morto) return; if (!this.acabou) this.recebe({ o:'fim', v:-1, por:'trocou' }); this.conta({ o:'trocou' }); this.fecha(); }
  fecha() { clearInterval(this.batida); super.fecha(); }
}
