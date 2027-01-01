// O que a partida online conta para a medição. Só palavras fixas e um número: nunca código de sala, nome, texto nem endereço. Quem envia é o jogo (online.js e medir.js); aqui só sai um aviso.
// As palavras aceitas estão em medicao/coletor.js (ONLINE): palavra nova entra lá primeiro, senão o coletor joga fora.
// a Dupla vai ao servidor como Cerco, mas é contada com o nome dela
const dupla = s => window.__jogoN ? s.replace(/\bcerco\b/, 'dupla') : s;
export const conta = (a, v) => { a = dupla(a); (window.__eventos ??= []).push([a, v]); if (parent !== window) parent.postMessage({ duelo:'ev', a, v:Number.isFinite(v) ? Math.round(v*10)/10 : undefined }, location.origin); };
// o toque em "Mandar o link". Vai como clique, que o coletor já aceita, e não como palavra de ONLINE. Conta o toque: não prova que a pessoa mandou
export const contaConvite = modo => { if (parent !== window) parent.postMessage({ duelo:'ev', n:'clique', a:`mandar convite ${modo}` }, location.origin); };
// o resumo de uma partida (modo, resultado, onda, torres e monstros por tipo). Serve a qualquer modo: monte o objeto e chame. Quem limpa os campos é o coletor (resumo)
export const resumo = (d, s) => { d.m &&= dupla(d.m); (window.__resumos ??= []).push(d); if (parent !== window) parent.postMessage({ duelo:'ev', n:'resumo', a:JSON.stringify(d), v:Math.round(s*10)/10 }, location.origin); };
// anota o que o lado faz numa partida já montada, sem mexer nas contas dela. Devolve quem monta o resumo
function anota(J, lado, modo) {
  const M = {}, soma = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; }, P = J?.P, torres = () => J?.dono ? J.v.S().towers.flatMap((t, i) => t && J.dono[i] === lado ? [[i, t.type, t.lvl]] : []) : J?.vilas?.[lado]?.torres() || [], antes = torres();
  if (P) { const escolhe = P.escolhe, desfaz = P.desfaz;   // Horda: os monstros e o chefão passam por aqui
    P.escolhe = (l, k, tri) => { const ok = escolhe(l, k, tri); if (ok && l === lado) soma(M, k); return ok; };
    P.desfaz = (l, i) => { const x = desfaz(l, i); if (x && l === lado) soma(M, x.k, -1); return x; }; }
  else if (J?.bolsa) { const joga = J.joga.bind(J); J.joga = (p, j) => { const tinha = J.bolsa[p]; joga(p, j); if (p === lado && j[0] === 'm' && J.bolsa[p] < tinha) soma(M, j[1]); }; }   // Cerco
  return () => { const T = {}, U = {}; for (const [i, k, nivel] of torres()) { const a = antes.find(t => t[0] === i && t[1] === k); if (!a) soma(T, k); if (nivel > (a?.[2] || 0)) soma(U, k, nivel - (a?.[2] || 0)); }   // as torres que já vêm prontas não contam
    return { T, U, M, o:modo === 'corrida' ? J?.placar().onda[lado] : modo === 'cerco' ? J?.fase.r || 0 : P?.leva, ch:J?.chefes?.[lado], ch2:J?.chefes?.[1 - lado] }; };
}
// acompanha uma partida: começo, monstros, primeira compra, quedas e quadros. Devolve quem conta o fim
export function acompanha(rede, modo) {
  const de = `${modo} ${rede.contra || 'amigo'}`, ini = performance.now(), seg = () => (performance.now() - ini)/1000, ja = new Set(); let quadros = 0, lentos = 0, soma = 0, avisos = 0, fora = 0, vivo = true, antes = ini, velhas = rede.quedas.length;
  let anotado = null; try { anotado = anota(rede.jogo, rede.lado, modo); } catch { /* medir nunca atrapalha a partida */ }
  const id = Math.random().toString(36).slice(2, 8);
  // a partida não espera o fim para existir: quando a página some, e a cada 30 s, sai um resumo parcial com r:'saiu' e o mesmo id (vale a última linha de cada id). O iPhone fecha o app sem avisar, e contra o robô ninguém mais conta o fim
  let foi = ''; const parcial = () => { if (!vivo) return; try { const d = { id, m:modo, c:rede.contra || 'amigo', r:'saiu', ...anotado?.() }, j = JSON.stringify(d); if (j !== foi) { foi = j; resumo(d, seg()); } } catch { /* medir nunca atrapalha a partida */ } };
  const some = () => { if (document.hidden) parcial(); }; document.addEventListener?.('visibilitychange', some); globalThis.addEventListener?.('pagehide', parcial); let pulso = 0;
  conta(`comecou ${de}`); if (modo === 'horda') for (const k of rede.pedido?.horda || []) conta(`monstro ${modo} ${k}`);
  rede.aoJogar = j => { if (j[0] === 's' && modo === 'horda' && j[1] < 8) { const J = window.__jogo; j = ['m', J?.ks?.[rede.lado]?.[j[1] >> 1]]; if (!j[1]) return; } const o = { m:'monstro', t:'torre' }[j[0]]; if (!o || ja.has(o)) return; ja.add(o); conta(`primeira ${modo} ${o} ${j[0] === 'm' ? j[1] : j[2]}`, seg()); };
  const quadro = () => { quadros++; if (vivo) requestAnimationFrame(quadro); }; requestAnimationFrame(quadro);
  const i = setInterval(() => { const t = performance.now(), dt = t - antes, f = quadros*1000/dt; antes = t; quadros = 0;
    if (++pulso % 30 === 0) parcial();
    if (rede.quedas.length > velhas) { velhas = rede.quedas.length; if (!fora) { fora = t; conta(`queda ${de}`, seg()); } } if (fora && rede.online) { conta(`voltou ${de}`, (t - fora)/1000); fora = 0; }
    if (document.hidden || dt > 3000 || f >= 25) { lentos = soma = 0; return; } soma += f; if (++lentos === 10) { if (avisos++ < 3) conta(`lento ${modo}`, soma/10); lentos = soma = 0; } }, 1000);
  return (fim, lado) => { if (!vivo) return; vivo = false; clearInterval(i); rede.aoJogar = null; document.removeEventListener?.('visibilitychange', some); globalThis.removeEventListener?.('pagehide', parcial); const anulada = !['portao', 'tempo', 'pontos', 'saiu', 'sumiu'].includes(fim.por) || fim.v < 0 && fim.por === 'sumiu'; const r = anulada ? 'anulada' : fim.v === lado ? 'venceu' : fim.v < 0 ? 'empate' : 'perdeu'; conta(`fim ${de} ${r === 'venceu' ? 'ganhou' : r} ${fim.por}`, seg());
    try { resumo({ id, m:modo, c:rede.contra || 'amigo', r, ...anotado?.() }, seg()); } catch { /* idem */ } };
}
