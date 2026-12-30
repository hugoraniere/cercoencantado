// Quem joga do outro lado no Cerco: três rivais com as mesmas moedas e as mesmas regras da pessoa. Muda só o ritmo e a cabeça de cada um.
// As contas saem da simulação (frentes/pvp-simulador). COBRE: quanto da estrada cada plataforma do Sertão alcança (0 a 1); RENDE: metros que o monstro anda contra uma vila só daquela torre (menos = a torre segura mais).
const COBRE = [.56, .43, .87, .92, 1, .57, .5, .44, .58, .51, .92, 0, 0], RENDE = { lobisomem:{ mira:1540, fogo:1111, gelo:1806, mago:1970 }, calango:{ mira:2169, fogo:2240, gelo:1659, mago:2228 }, saci:{ mira:2021, fogo:2309, gelo:1993, mago:1478 } };
const FORCA = [1, 1.9, 3.2];   // quanto vale a torre em cada nível
// pausa: segundos entre uma decisão e outra; erra: chance de escolher no susto; olha: responde ao que vê; chute: quanto a conta dele erra; sobe: melhora torre
const RIVAIS = {
  facil:{ n:'Robô fácil', cara:'sertao/tiao0.webp', d:'Bom para começar', pausa:[4, 7], erra:.6, chute:.8, olha:false, sobe:true },
  medio:{ n:'Robô médio', cara:'sertao/zefa0.webp', d:'Joga bem', pausa:[1.8, 3.2], erra:.3, chute:.4, olha:false, sobe:true },
  dificil:{ n:'Robô difícil', cara:'sertao/quincas0.webp', d:'Joga rápido e erra pouco', pausa:[.8, 1.8], erra:.08, chute:.15, olha:true, sobe:true } };
// o mesmo COBRE, medido em qualquer mapa: o começo da estrada vale mais
const cobreMapa = a => { const L = a.SPOTS.map(([x, y]) => { let n = 0; for (let d = 0; d < a.TOTAL; d += 12) { const [p, q] = a.J.__T.at(d); if (Math.hypot(p - x, q - y) < 170) n += 1.5 - d/a.TOTAL; } return n; }), m = Math.max(...L); return L.map(x => x/m); };
class Cabeca {
  constructor(perfil, semente = 1) { Object.assign(this, { ...perfil, s:semente*7919 + 13, vez:0, visto:{} }); }
  r() { this.s = (this.s*1103515245 + 12345) % 2147483648; return this.s/2147483648; }
  espera() { const [a, b] = this.pausa; return a + (b - a)*this.r(); }
  // a melhor torre (nova ou melhoria) que dá para pagar. vem = { monstro: quantos }
  torre(a, din, vem = {}) { const TT = this.TT ||= JSON.parse(a.ev('JSON.stringify(Object.fromEntries(["mira", "fogo", "gelo", "mago"].map(k => [k, TT[k].lv.map(l => l.cost)])))')), CO = this.cobre || COBRE, ks = this.tipos || Object.keys(TT), usa = this.r() < this.erra ? [ks[Math.floor(this.r()*ks.length)]] : ks, op = [], tem = {}, de = a.S.towers.map((t, i) => t && !a.ARMA[i] ? t : null);
    for (const t of de) if (t) tem[t.type] = (tem[t.type] || 0) + 1; const L = this.olha && Object.keys(vem).length ? vem : { lobisomem:1, calango:1, saci:1 }, vale = k => { let s = 0, n = 0; for (const q in L) { s += L[q]*RENDE[q][k]; n += L[q]; } return (2000/(s/n))**1.5; }, ch = () => 1 + (this.r() - .5)*2*this.chute;
    for (const i of a.livres()) for (const k of usa) op.push({ i, k, c:TT[k][0], v:vale(k)*CO[i]*100/TT[k][0]/(1 + .3*(tem[k] || 0))*ch() });
    if (this.sobe) de.forEach((t, i) => { if (t && t.lvl < 2 && !(t.obra > 0)) { const c = TT[t.type][t.lvl + 1]; op.push({ i, k:t.type, sobe:true, c, v:vale(t.type)*CO[i]*(FORCA[t.lvl + 1] - FORCA[t.lvl])*100/c*ch() }); } });
    return op.sort((x, y) => y.v - x.v).find(o => o.c <= din) || null; }
  // que monstro mandar: quem olha escolhe o que as torres de pé seguram menos; os outros variam
  bicho(a, din, B, seg, falta) { const ks = ['lobisomem', 'calango', 'saci']; let k; if (this.r() < this.erra) k = ks[Math.floor(this.r()*3)]; else if (!this.olha) k = ks[this.vez % 3];
    else { if (din < 40) this.solta = false; if (din >= 180 || seg < 4 || falta < 26) this.solta = true; if (!this.solta) return null; const T = a.S.towers.filter((t, i) => t && !a.ARMA[i]), nota = q => T.reduce((s, t) => s + FORCA[t.lvl], 0)/T.reduce((s, t) => s + FORCA[t.lvl]/RENDE[q][t.type], 0); k = ks.reduce((x, y) => nota(x) >= nota(y) ? x : y); }
    if (din < B[k].p) return null; this.vez++; return k; }
  ve(a) { const v = {}; for (const t of a.S.trolls) if (t.hp > 0 && RENDE[t.kind]) v[t.kind] = (v[t.kind] || 0) + t.hp/t.max; for (const k in v) this.visto[k] = (this.visto[k] || 0) + .2; return Object.keys(v).length ? v : this.visto; }
  // paga e põe de pé, com obra de 1,1 s (a da pessoa leva 3) e preço de tabela. Devolve o que gastou
  poe(a, o, obra = 1.1) { if (o.sobe) { const t = a.S.towers[o.i]; if (obra) { t.sobe = true; t.obra = t.obraMax = obra; } else t.lvl++; } else a.torre(o.i, o.k, 0, obra); return o.c; } }
// escolher o robô: a mesma tela nos três modos, com o fácil já marcado
const ROBOS = Object.values(RIVAIS), telaRobos = (R, bot, D = {}) => tela('lista', `${FUNDO}${topo('Escolha o robô', 'Comece pelo fácil e vá subindo.')}<div class="corpo">${ROBOS.map((v, i) => `<button class="vila" data-i="${i}"><img class="cara" src="${A}${v.cara}" alt=""><b>${v.n}</b><span class="d">${D[i] || v.d}</span></button>`).join('')}</div><div class="pe">${regras(R)}<button class="bt am" data-vai><span>${bot}</span></button></div>`, 'menu');
async function escolheRobo(t) { let q = 0; const vs = [...t.querySelectorAll('.vila')]; for (const v of vs) v.onclick = () => { q = +v.dataset.i; for (const x of vs) x.classList.toggle('on', x === v); }; vs[0].onclick(); mostra(t); await escolha($('[data-vai]', t), $('[data-vai]', t), 1.5); return q; }
const semente = () => AUTO ? 5 : 1 + Math.floor(Math.random()*9e4);
// o que dizer no fim: quem ganhou recebe o próximo passo; quem perdeu, uma dica
const depois = (venceu, q, dica) => venceu ? { dica:['ui/ui_trofeu.webp', q < 2 ? `Tente agora o ${ROBOS[q + 1].n.toLowerCase()}.` : 'Você ganhou do robô mais forte.'] } : { dica };
const BTS = [[Q.has('robo') ? 'Voltar para a vila' : 'Outros modos', 'ma', 'sai'], ['Jogar de novo', 'am', 'inicio']], relogio = s => `${Math.floor(s/60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
