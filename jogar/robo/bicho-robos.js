// Jeitos de jogar do Bicho contra Bicho. Cada um só vê o que uma pessoa veria: o campo, a própria moeda e o chefão do outro. Nunca o plano escondido nem o convidado antes de ele sair.
// joga(P, l, sorte, ks, m): faz as escolhas do lado l para a próxima abertura. ks = os três do chefão e o convidado; m = memória do robô.
// Os jeitos falam em papel (forte, bando, varre, cura, passa, prende), não em nome: assim servem para qualquer chefão.
(raiz => {
const B = Regra.BICHO, PAPEL = k => !B[k] ? 'chefe' : B[k].tipo || { caipora:'cura', saci:'passa', sapo:'prende' }[k], PERDE = { forte:'bando', varre:'forte', bando:'varre' };   // PERDE[x]: quem ganha de x
const pesa = (sorte, L) => { let t = 0; for (const [, p] of L) t += p; let x = sorte()*t; for (const [v, p] of L) if ((x -= p) <= 0) return v; return L[0][0]; };
const poe = (P, l, k, t) => !!k && P.escolhe(l, k, t);
const barato = (P, ks) => ks.slice().sort((a, b) => P.B[a].preco - P.B[b].preco)[0];
// força de cada lado em cada trilha (preço de quem está de pé, pela vida), por papel, contando o que já está no plano
const olha = (P, l) => { const T = [0, 1].map(t => ({ t, eu:0, ele:0, perto:0, c:{}, d:{} })); for (const b of P.bichos) { if (b.st === 'morre') continue; const x = T[b.tri], F = P.B[b.k], v = (F.preco || 90)/F.n*(.4 + .6*b.hp/b.max), q = PAPEL(b.k); if (b.l === l) { x.eu += v; x.d[q] = (x.d[q] || 0) + v; } else { x.ele += v; x.perto = Math.max(x.perto, b.p); x.c[q] = (x.c[q] || 0) + v; } }
  for (const p of P.lados[l].plano) if (p.k !== 'chefe') { const x = T[p.tri], q = PAPEL(p.k); x.eu += P.B[p.k].preco; x.d[q] = (x.d[q] || 0) + P.B[p.k].preco; } return T; };
const maior = c => Object.keys(c).sort((a, b) => c[b] - c[a])[0];
const gasta = (f, n = 6) => { for (let i = 0; i < n; i++) if (!f(i)) break; };
// quem tenho para ganhar do papel x; sem ninguém certo, um que não perca
const contra = (ks, x) => ks.find(k => PAPEL(k) === PERDE[x]) || ks.find(k => PAPEL(k) === 'prende') || ks.find(k => PAPEL(k) === (x === 'chefe' ? 'bando' : 'forte')) || ks[0];
// escolhe pelo peso de cada papel; quem perde do que mais tem na trilha quase não vai
const porPeso = (P, l, sorte, ks, W, x) => { const m = x && maior(x.c); return pesa(sorte, ks.map(k => { const q = PAPEL(k); return [k, (W[q] ?? 1)*(m && PERDE[q] === m ? .15 : 1)*(m && PERDE[m] === q ? 1.6 : 1) + .001]; })); };
// o mínimo que todo mundo que já jogou duas vezes faz: se uma trilha está apanhando perto do portão, manda alguém que serve para lá
const acode = (P, l, ks, n = 1, perto = 560) => { for (let i = 0; i < n; i++) { const x = olha(P, l).filter(q => q.perto > perto && q.ele > q.eu + 12).sort((a, b) => b.ele - b.eu - a.ele + a.eu)[0]; if (!x) return; if (!poe(P, l, contra(ks, maior(x.c)), x.t) && !poe(P, l, barato(P, ks), x.t)) return; } };
// chamar o chefão antes é aposta: só quem está perdendo de longe, ou quem vê a trilha aberta para fechar. Muito machucado, volta. m.chama: 'sempre' (assim que pode) e 'nunca' servem para medir
const chefao = (P, l, sorte, m) => { const S = P.lados[l], T = olha(P, l); if (S.onde === 'fora') { if (!(S.rei.furia > 1.5) && S.rei.hp < S.rei.max*.85 && S.portao > 0 && P.lados[1 - l].portao > 20) P.recolhe(l); return; } if (!P.pode(l, 'chefe') || m.chama === 'nunca' || S.vr < .7) return;
  const d = P.vida(l) - P.vida(1 - l), t = T[0].ele <= T[1].ele ? 0 : 1, o = P.lados[1 - l].portao; if (m.chama === 'sempre') return P.escolhe(l, 'chefe', t); if (d < -30 && S.portao < 50 && sorte() < .3) P.escolhe(l, 'chefe', 1 - t); else if (o > 0 && o < 30 && d > 0 && T[t].ele < 60 && sorte() < .3) P.escolhe(l, 'chefe', t); };
const JEITOS = {
  // gasta tudo toda vez, com os mais rápidos, empurrando uma trilha só
  cedo:{ nome:'Ataque cedo', joga(P, l, sorte, ks, m) { if (m.t == null || sorte() < .2) m.t = +(sorte() < .5); if (P.t > 40) acode(P, l, ks, 1, 600); gasta(() => poe(P, l, porPeso(P, l, sorte, ks, { passa:3, bando:3, varre:1.5, forte:2, cura:.4, prende:1 }, olha(P, l)[m.t]), m.t) || poe(P, l, barato(P, ks), m.t)); } },
  // guarda moeda e solta um bando grande de duas em duas aberturas, onde o outro está mais fraco
  junta:{ nome:'Junta e solta', joga(P, l, sorte, ks) { acode(P, l, ks, 2, 420); if (P.lados[l].ouro < 140) return; const T = olha(P, l), v = x => x.ele - x.eu, t = Math.abs(v(T[0]) - v(T[1])) < 10 ? +(sorte() < .5) : v(T[0]) < v(T[1]) ? 0 : 1, ordem = ks.slice().sort((a, b) => ['forte', 'bando', 'varre', 'prende', 'cura', 'passa'].indexOf(PAPEL(a)) - ['forte', 'bando', 'varre', 'prende', 'cura', 'passa'].indexOf(PAPEL(b))); if (sorte() < .5) ordem.push(ordem.shift()); gasta(i => poe(P, l, ordem[i % 4], t) || poe(P, l, barato(P, ks), t)); } },
  // olha o bicho que está vindo e manda quem ganha dele
  reage:{ nome:'Reage', joga(P, l, sorte, ks) { gasta(() => { const x = olha(P, l).sort((a, b) => (b.ele - b.eu + b.perto*.05) - (a.ele - a.eu + a.perto*.05)), y = x[0], k = maior(y.c); if (!k || y.ele < y.eu - 25) return poe(P, l, porPeso(P, l, sorte, ks, { passa:2, forte:2, bando:2, varre:1, cura:.8, prende:1.4 }, x[1]), x[1].t); return poe(P, l, contra(ks, k), y.t) || poe(P, l, barato(P, ks), y.t); }); } },
  // um pouco de tudo, dividindo a força entre as duas trilhas
  equilibrado:{ nome:'Equilibrado', joga(P, l, sorte, ks) { gasta(() => { const T = olha(P, l), t = T[0].eu - T[0].ele < T[1].eu - T[1].ele ? 0 : 1, d = T[t].d; return poe(P, l, porPeso(P, l, sorte, ks, { forte:d.forte ? 1 : 3, bando:2.4, varre:1.6, prende:d.forte ? 2 : .8, passa:1, cura:T[t].eu > 60 && !d.cura ? 1.4 : .1 }, T[t]), t); }); } },
  // forte na frente e apoio atrás, sempre na mesma trilha; na outra, só o que precisar
  muralha:{ nome:'Forte com apoio', joga(P, l, sorte, ks, m) { if (m.t == null) m.t = +(sorte() < .5); acode(P, l, ks, 1, 500); gasta(() => { const X = olha(P, l)[m.t], d = X.d, ap = ks.find(k => ['cura', 'prende'].includes(PAPEL(k))); return poe(P, l, ap && d.forte && !d[PAPEL(ap)] ? ap : porPeso(P, l, sorte, ks, { forte:4, bando:2.5, varre:2, passa:1, cura:.2, prende:1 }, X), m.t) || poe(P, l, barato(P, ks), m.t); }); } },
  // procura a trilha vazia e manda quem passa pela briga
  fura:{ nome:'Fura a fila', joga(P, l, sorte, ks) { acode(P, l, ks, 2, 450); const T = olha(P, l), v = x => x.ele + x.perto*.03 - x.eu*.3, t = v(T[0]) <= v(T[1]) ? 0 : 1; gasta(() => poe(P, l, porPeso(P, l, sorte, ks, { passa:3, varre:1.5, forte:2, bando:2, prende:1, cura:.3 }, T[t]), t) || poe(P, l, barato(P, ks), t)); } },
  // a pessoa que pensa: imagina alguns planos, vê no que dão nos próximos segundos se o outro mandar o que já tem mostrado, e fica com o melhor. Só para medir quanto vale escolher bem
  atento:{ nome:'Atento', fraco:true, joga(P, l, sorte, ks) { const S = P.lados[l], T = olha(P, l), nota = L => { const C = P.espia(l); for (const [k, t] of L) if (!C.escolhe(l, k, t)) break; for (let i = 0; i < 520 && !C.fim; i++) C.passo(); if (C.fim) return C.fim.v === l ? 1e4 : -1e4; let v = (C.vida(l) - C.vida(1 - l))*2 + (C.lados[l].ouro - C.lados[1 - l].ouro)*.35; for (const b of C.bichos) if (b.st !== 'morre' && !b.rei) v += (b.l === l ? 1 : -1)*C.B[b.k].preco/C.B[b.k].n*(.4 + .6*b.hp/b.max)*(.6 + .6*b.p/985); return v; };
    const L = [[]]; for (const t of [0, 1]) for (const k of ks) { L.push([[k, t]]); } for (let i = 0; i < 10; i++) L.push([0, 1, 2].map(() => [ks[Math.floor(sorte()*4)], T[0].ele > T[1].ele + 30 ? +(sorte() < .3) : T[1].ele > T[0].ele + 30 ? +(sorte() < .7) : +(sorte() < .5)])); let m = -1e9, q = []; for (const x of L) { const v = nota(x); if (v > m) { m = v; q = x; } } for (const [k, t] of q) poe(P, l, k, t); } },
  // lê o campo como uma pessoa atenta: em cada trilha, manda quem vence o que está vindo, evita quem perde e reforça onde falta força
  le:{ nome:'Lê a trilha', joga(P, l, sorte, ks) { const T = olha(P, l), pos = [0, 0]; gasta(() => { let m = -1e9, q; for (const t of [0, 1]) for (const k of ks) { if (!P.pode(l, k)) continue; const p = PAPEL(k), c = T[t].c, tot = T[t].ele || 1; let v = sorte()*.35; for (const x in c) v += (PERDE[x] === p ? 1.6 : PERDE[p] === x ? -1.2 : 0)*c[x]/tot; v += Math.max(-1, Math.min(1.2, (T[t].ele - T[t].eu - pos[t])/80)) + (T[t].ele > 20 ? T[t].perto/985*.6 : 0); if (v > m) { m = v; q = [k, t]; } } if (!q) return false; pos[q[1]] += P.B[q[0]].preco; return poe(P, l, q[0], q[1]); }); } },
  // controle da medição: gasta tudo toda vez, mas o bicho e a trilha são sorteados. O chefão segue a mesma regra dos outros
  acaso:{ nome:'Ao acaso', fraco:true, joga(P, l, sorte, ks) { gasta(() => poe(P, l, ks[Math.floor(sorte()*4)], +(sorte() < .5))); } },
  // quem nunca jogou: escolhe qualquer um, em qualquer trilha, e às vezes esquece
  iniciante:{ nome:'Iniciante', fraco:true, joga(P, l, sorte, ks) { if (sorte() < .2) return; gasta(() => poe(P, l, ks[Math.floor(sorte()*4)], +(sorte() < .5)), 3) } } };
for (const J of Object.values(JEITOS)) if (!J.fraco) { const f = J.joga; J.joga = (P, l, s, ks, m) => { chefao(P, l, s, m); f(P, l, s, ks, m); }; }
const CONVIDADO = { curupira:'aranha', boitata:'aranha', mula:'capelobo' };   // quem completa cada chefão: é a sugestão da tela
const sorteDe = s => { s = (s*2654435761 >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s/4294967296; }; };
// quando soltar um poder. hora: espera a jogada valer; ja: solta assim que enche; acaso: assim que enche, sem olhar qual nem onde. Chamar a cada segundo, mais ou menos
function poder(P, l, sorte, modo = 'hora') { const S = P.lados[l]; if (!P.R.poderes || S.carga < 1 || P.duelo) return false; if (modo === 'acaso') return P.usa(l, ['corisco', 'foguetorio', 'redemoinho'][Math.floor(sorte()*3)], +(sorte() < .5));
  let m = 0, q = null; for (const tri of [0, 1]) { const os = P.bichos.filter(b => b.l !== l && b.st !== 'morre' && !(b.some > 0) && b.st !== 'terra' && (b.tri === tri || b.rei === 'vao')); if (!os.length) continue; const valor = (b, d) => (P.B[b.k].preco || 120)/P.B[b.k].n*Math.min(1, d/b.hp)*(b.hp <= d ? 1.3 : .8), forte = os.reduce((a, b) => b.hp > a.hp ? b : a), frente = os.reduce((a, b) => b.p > a.p ? b : a), D = Regra.PODER;
    const nossos = P.bichos.filter(b => b.l === l && b.tri === tri && b.st !== 'morre').length, V = { corisco:valor(forte, D.corisco.dano*(forte.rei ? .5 : 1)), foguetorio:os.filter(b => Math.abs(b.p - frente.p) <= D.foguetorio.raio).reduce((a, b) => a + valor(b, D.foguetorio.dano*(b.rei ? .5 : 1)), 0), redemoinho:os.filter(b => b.p > P.L*.7).reduce((a, b) => a + (P.B[b.k].preco || 120)/P.B[b.k].n, 0)*(nossos ? .25 : .55)*(P.noite() ? 1.4 : 1) };
    for (const k in V) if (V[k] > m) { m = V[k]; q = [k, tri]; } }
  return q && (modo === 'ja' || m >= (S.carga >= P.R.guarda - .1 ? 20 : +P.R.espera || 45)) ? P.usa(l, q[0], q[1]) : false; }
raiz.Robos = { poder, JEITOS, sorteDe, CONVIDADO, PAPEL, olha };
})(typeof globalThis !== 'undefined' ? globalThis : window);
