// O som da partida online. Uma página só para as duas vilas: quem toca é esta, com o som.js do próprio jogo; as vilas só avisam (o recado delas está em montar.mjs).
// Tem de ser assim: o SFX.play sorteia o tom, e dentro da vila esse sorteio é o das contas. Som ligado num celular e desligado no outro separaria as partidas.
// Vale a escolha de Música e Efeitos guardada pelo jogo (spellguard-som). Tudo desligado: nem baixa. Só soa a vila que está grande na tela (e o portão que cai, em qualquer uma), e nunca enquanto a partida corre para alcançar o presente.
const Som = (() => {
  window.__PARTIDA = false;   // som.js: os sons da luta só descem depois que as vilas carregaram
  let trouxe = false, tocou = false, em = false, carregou = false, tela = null; const ativo = () => window.SFX;
  const quer = () => { try { const a = JSON.parse(localStorage.getItem('spellguard-som')); return a ? !!(a.musica || a.efeitos) : localStorage.getItem('torre-som') !== '0'; } catch (e) { return true; } };
  // src = o endereço do som.js que a vila já baixou; os arquivos de som e a trilha do mapa ficam ao lado dele
  function traz(src) { if (trouxe || !quer()) return; trouxe = true; const raiz = new URL('.', src).href, busca = window.fetch.bind(window); window.fetch = (u, ...r) => busca(typeof u === 'string' && /^assets\/(sons|musica)\//.test(u) ? raiz + u : u, ...r);
    const s = document.createElement('script'); s.src = src; s.onerror = () => { trouxe = false; s.remove(); }; s.onload = () => { SFX.MUS.fazendo.chefe = true;   /* aqui não há chefão: a faixa dele não é composta (3 MB) */ if (tocou) SFX.unlock(); }; document.head.append(s); }
  const mapa = () => Arena.todas.map(a => /[?&]mapa=(\w+)/.exec(a.f.getAttribute('src') || '')?.[1]).find(Boolean);   // o mapa das vilas: a trilha é a dele, como no jogo
  const acorda = () => { tocou = true; ativo()?.unlock(); };
  function daVila(w, n, o) { const r = window.__rede; if (!ativo() || w.__parado || r && r.chegou - r.feito > 15) return; const a = Arena.todas.find(a => a.J === w); if (a && (n === 'portao_cai' || !a.jan && a.caixa.classList.contains('on'))) SFX.play(n, { ...o }); }
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !b.disabled) ativo()?.play('toque'); }, true);
  setInterval(() => { const t = document.querySelector('.tela.on'), k = t?.dataset.t; if (!t) return; if (k === 'carga') carregou = true; else if (carregou || t.classList.contains('jogo')) window.__PARTIDA = true; if (!ativo()) return; if (k === 'vs' || t.classList.contains('jogo')) em = true; if (k === 'fim' || k === 'erro') em = false;
    SFX.musica(k === 'fim' ? null : em ? 'jogo' : 'menu', mapa()); if (t !== tela && k === 'fim') { const h = t.querySelector('h2')?.textContent || ''; if (/venceu/.test(h)) SFX.play('vitoria', { vary:0 }); else if (/Não foi/.test(h)) SFX.play('derrota', { vary:0 }); } tela = t; }, 200);
  return { traz, acorda, daVila };
})();
window.Som = Som;
