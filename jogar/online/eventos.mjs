// O que a partida online conta para a medição. Só palavras fixas e um número: nunca código de sala, nome, texto nem endereço. Quem envia é o jogo (online.js e medir.js); aqui só sai um aviso.
// As palavras aceitas estão em medicao/coletor.js (ONLINE): palavra nova entra lá primeiro, senão o coletor joga fora.
export const conta = (a, v) => { (window.__eventos ??= []).push([a, v]); if (parent !== window) parent.postMessage({ duelo:'ev', a, v:Number.isFinite(v) ? Math.round(v*10)/10 : undefined }, location.origin); };
// acompanha uma partida: começo, monstros, primeira compra, quedas e quadros. Devolve quem conta o fim
export function acompanha(rede, modo) {
  const de = `${modo} ${rede.contra || 'amigo'}`, ini = performance.now(), seg = () => (performance.now() - ini)/1000, ja = new Set(); let quadros = 0, lentos = 0, soma = 0, avisos = 0, fora = 0, vivo = true, antes = ini, velhas = rede.quedas.length;
  conta(`comecou ${de}`); if (modo === 'horda') for (const k of rede.pedido?.horda || []) conta(`monstro ${modo} ${k}`);
  rede.aoJogar = j => { if (j[0] === 's' && modo === 'horda' && j[1] < 8) { const J = window.__jogo; j = ['m', J?.ks?.[rede.lado]?.[j[1] >> 1]]; if (!j[1]) return; } const o = { m:'monstro', t:'torre' }[j[0]]; if (!o || ja.has(o)) return; ja.add(o); conta(`primeira ${modo} ${o} ${j[0] === 'm' ? j[1] : j[2]}`, seg()); };
  const quadro = () => { quadros++; if (vivo) requestAnimationFrame(quadro); }; requestAnimationFrame(quadro);
  const i = setInterval(() => { const t = performance.now(), dt = t - antes, f = quadros*1000/dt; antes = t; quadros = 0;
    if (rede.quedas.length > velhas) { velhas = rede.quedas.length; if (!fora) { fora = t; conta(`queda ${de}`, seg()); } } if (fora && rede.online) { conta(`voltou ${de}`, (t - fora)/1000); fora = 0; }
    if (document.hidden || dt > 3000 || f >= 25) { lentos = soma = 0; return; } soma += f; if (++lentos === 10) { if (avisos++ < 3) conta(`lento ${modo}`, soma/10); lentos = soma = 0; } }, 1000);
  return (fim, lado) => { if (!vivo) return; vivo = false; clearInterval(i); rede.aoJogar = null; const anulada = !['portao', 'tempo', 'pontos', 'saiu', 'sumiu'].includes(fim.por) || fim.v < 0 && fim.por === 'sumiu'; conta(`fim ${de} ${anulada ? 'anulada' : fim.v === lado ? 'ganhou' : fim.v < 0 ? 'empate' : 'perdeu'} ${fim.por}`, seg()); };
}
