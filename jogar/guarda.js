// guarda.js: depois que a partida libera, pede ao sw.js que guarde o resto do mapa, aos poucos. Nada disso é aberto na memória: só fica no aparelho, para a próxima visita e para jogar sem internet.
// A lista de cada mapa é o pacotes.json (ferramentas/pacotes.mjs). Para quando alguém está esperando arte; economia de dados, ou internet lenta sem o jogo instalado: guarda só o que esta visita já baixou, tirado do navegador, sem gastar internet.
const Guarda = (() => { const CHAMA = 3000, CHAMADAS = 20, LEVA = 6, RESPIRO = 150, ESPIA = 500, VISTOS = 'spellguard-guardados', RECARGA = 'spellguard-recarga';   // arquivos por pedido ao sw.js; ms entre um pedido e outro; ms até olhar de novo se a pessoa parou de esperar
  const dorme = ms => new Promise(ok => setTimeout(ok, ms));
  const pede = (d, ms = 120000) => new Promise(ok => { const c = new MessageChannel(), t = setTimeout(ok, ms, { nada:true, mudo:true }); c.port1.onmessage = e => { clearTimeout(t); ok(e.data); }; navigator.serviceWorker.ready.then(r => r.active.postMessage(d, [c.port2])); });
  // devolve 'ok'; 'sem' (este navegador não guarda); 'poupa' (economia de dados ou internet lenta: ficou só o que já tinha descido); 'faltou' (algum arquivo não veio: tenta na próxima visita)
  async function comeca(mapa, instalado) { if (!('serviceWorker' in navigator) || !('caches' in window) || !await navigator.serviceWorker.getRegistration()) return 'sem';
    const rede = navigator.connection || {}, poupa = !!rede.saveData || !instalado && /2g|3g/.test(rede.effectiveType || '');
    const P = await fetch('pacotes.json').then(r => r.json()).catch(() => null); if (!P) return 'faltou';
    if (typeof SFX !== 'undefined' && !SFX.musicaOn) for (const m in P) P[m] = P[m].filter(p => !p.startsWith('assets/musica/'));   // música desligada: não gasta internet com trilha
    const raiz = new URL('./', location.href).href, veio = new Map(performance.getEntriesByType('resource').filter(r => r.name.startsWith(raiz)).map(r => [decodeURI(r.name.slice(raiz.length).split('?')[0]), r.name]));
    let vistos = []; try { vistos = JSON.parse(localStorage.getItem(VISTOS)) || []; localStorage.setItem(VISTOS, JSON.stringify([...new Set([mapa, ...vistos])])); } catch (e) {}   // os mapas que a pessoa já jogou também continuam abrindo sem internet: vêm depois do da vez
    const ordem = (a, b) => codigo(b) - codigo(a), codigo = p => /\.(js|json|woff2)$/.test(p), L = [...new Set([...[...veio.keys(), ...poupa ? [] : [...P.todos, ...P[mapa] || []]].filter(Boolean).sort(ordem), ...poupa ? [] : vistos.flatMap(m => P[m] || []).sort(ordem)])];   // código e letras primeiro: é o que não pode vir de outra publicação. Depois, o que esta visita já usou, na ordem em que chegou: quem fecha cedo já volta com a abertura guardada
    let v, faltou = 0;
    // no dia da troca, o sw.js de antes (que não entende este pedido) ainda pode ser o ativo por alguns segundos: chama até o novo responder
    for (let i = 0, r; i < CHAMADAS && (!r || r.mudo); i++) { r = await pede({}, CHAMA); v = r.v; if (r.mudo) (await navigator.serviceWorker.getRegistration())?.update?.().catch(() => {}); }
    for (let i = 0; i < L.length; i += LEVA) { while (Carga.esperando || document.hidden || typeof Online !== 'undefined' && Online.aberta()) await   /* a partida online usa a internet inteira */ dorme(ESPIA);
      const r = await pede({ v, poupa, leva:L.slice(i, i + LEVA).map(p => [p, veio.get(p)]) }); if (r.nada) return 'faltou'; v = r.v; faltou += r.faltou; await dorme(RESPIRO); }
    if (poupa) { await pede({ v, fim:true, poupa }); return 'poupa'; } return !faltou && (await pede({ v, fim:true })).fim ? 'ok' : 'faltou'; }
  // saiu publicação nova no meio da visita: recarrega quando a pessoa estiver no saguão, sem partida em andamento (nunca no meio dela), uma vez só
  let nova = false; navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.castelo === 'nova') nova = true; });
  function atualiza(livre) { if (!nova || !livre) return; nova = false; try { if (Date.now() - (sessionStorage.getItem(RECARGA) || 0) < 600000) return; sessionStorage.setItem(RECARGA, Date.now()); sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) { return; } location.reload(); }
  return { comeca, atualiza, get nova() { return nova; } }; })();
