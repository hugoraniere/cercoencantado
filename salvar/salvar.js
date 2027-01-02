// Fluxo "Salvar no celular": descobre o aparelho, mostra só o que serve para ele e nunca pergunta "Android ou iPhone?".
// O vídeo só é baixado quando a pessoa toca nele. Rascunho do convite dentro do jogo: frentes/salvar-no-celular/fluxo/.
const Salvar = (() => {
  const JOGAR = 'https://cercoencantado.com.br/jogar/', AQUI = document.currentScript ? new URL('.', document.currentScript.src).href : '';

  // so: iphone | android | pc · navegador: safari | chrome | outro | app (dentro do Instagram, TikTok, Facebook) · instalado: aberto pelo ícone
  function aparelho(ua = navigator.userAgent, toques = navigator.maxTouchPoints || 0, instalado) {
    const so = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && toques > 1) ? 'iphone' : /Android/.test(ua) ? 'android' : 'pc';
    // no computador, janela em tela cheia (Mac, F11) é o navegador comum, não o jogo instalado
    instalado ??= !!navigator.standalone || (so === 'pc' ? ['standalone'] : ['fullscreen', 'standalone']).some(m => matchMedia(`(display-mode: ${m})`).matches && !document.fullscreenElement);
    const app = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|BytedanceWebview|TikTok|trill_/i.test(ua) || (so === 'android' && /; wv\)/.test(ua));
    const nav = app ? 'app' : so === 'iphone' ? (/CriOS|FxiOS|EdgiOS|OPT\/|GSA\//.test(ua) ? 'outro' : 'safari') : /SamsungBrowser|Firefox|OPR\/|EdgA/.test(ua) ? 'outro' : 'chrome';
    return { so, navegador: nav, instalado };
  }

  const PASSOS = {
    iphone: { titulo: 'iPhone', video: 'video-iphone.mp4', capa: 'capa-iphone.jpg', dur: '43 s', lista: ['Abra o jogo no <b>Safari</b>, em pé', 'Toque no <b>ícone de risquinhos</b>, ao lado do endereço. Depois, em <b>Compartilhar</b>', 'Toque em <b>Ver Mais</b> e em <b>Adicionar à Tela de Início</b>', 'Toque em <b>Adicionar</b>'] },
    android: { titulo: 'Android', video: 'video-android.mp4', capa: 'capa-android.jpg', dur: '41 s', lista: ['Abra o jogo no <b>Chrome</b>', 'Toque nos <b>três pontinhos</b>, lá em cima', 'Toque em <b>Instalar e criar atalho</b> (ou <b>Adicionar à tela inicial</b>)', 'Toque em <b>Instalar</b> e confirme'] } };
  let pedido = null, folha = null;
  // Android com Chrome: o navegador avisa que dá para instalar num toque
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; document.dispatchEvent(new Event('salvar-pronto')); });
  addEventListener('appinstalled', () => { pedido = null; if (folha) pronto(); });

  async function copiar(botao) {
    let ok = false; try { await navigator.clipboard.writeText(JOGAR); ok = true; } catch (e) {
      const t = document.createElement('textarea'); t.value = JOGAR; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;opacity:0'; folha.append(t); t.select(); t.setSelectionRange(0, 999); try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); }
    botao.textContent = ok ? 'Link copiado' : 'Segure o link para copiar'; folha.querySelector('.sv-link').hidden = false;
  }
  function pronto() { folha.querySelector('.sv-corpo').innerHTML = '<h2>Pronto!</h2><p class="sv-sub">O ícone do jogo está no seu celular. Abra por ele para jogar em tela cheia.</p>'; }

  function corpo(so, ap, noJogo) {
    if (ap.navegador === 'app' && so === ap.so) {
      const n = so === 'iphone' ? 'Safari' : 'Chrome';
      return `<h2>Abra no ${n}</h2><p class="sv-sub">Daqui não dá para salvar o jogo.</p>
        ${so === 'android' ? `<a class="sv-bt" href="intent://cercoencantado.com.br/jogar/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(JOGAR)};end">Abrir no Chrome</a><button class="sv-bt sv-claro" data-copiar>Copiar o link</button>` : '<button class="sv-bt" data-copiar>Copiar o link</button>'}
        <p class="sv-link" hidden>${JOGAR}</p>
        <ol class="sv-passos"><li>Copie o link</li><li>Abra o <b>${n}</b></li><li>Cole no endereço, lá ${so === 'iphone' ? 'embaixo' : 'em cima'}, e abra</li></ol>`;
    }
    const p = PASSOS[so], direto = pedido && so === 'android' && ap.so === 'android';
    return `<h2>Salvar no celular</h2><p class="sv-sub">O jogo vira um ícone na sua tela e abre em tela cheia.</p>
      ${direto ? '<button class="sv-bt" data-instalar>Instalar</button><p class="sv-ou">Se preferir, veja como fazer pelo menu:</p>' : ''}
      ${ap.navegador === 'outro' && so === ap.so ? `<p class="sv-aviso">O vídeo mostra o ${so === 'iphone' ? 'Safari' : 'Chrome'}. Em outro navegador, os nomes mudam um pouco.</p>` : ''}
      ${so === 'iphone' && !noJogo ? '<p class="sv-aviso">Salve antes de jogar: o progresso feito no Safari não vai para o ícone.</p>' : ''}
      <div class="sv-par"><button class="sv-capa" data-tocar aria-label="Tocar o vídeo de ${p.dur}, no ${p.titulo}"><img src="${AQUI}${p.capa}" alt="" width="360" height="640"><span class="sv-play" aria-hidden="true"></span><small>${p.dur}, com voz</small></button>
      <ol class="sv-passos">${(noJogo && so === ap.so ? [...(so === 'iphone' ? ['Deixe o celular <b>em pé</b>'] : []), ...p.lista.slice(1)] : p.lista).map(x => `<li>${x}</li>`).join('')}</ol></div>
      ${!noJogo && !direto && so === ap.so ? `<a class="sv-bt sv-ir" href="${JOGAR}">Abrir o jogo</a>` : ''}
      <button class="sv-outro" data-outro>Meu celular é outro${so === 'iphone' ? ' (Android)' : ' (iPhone)'}</button>`;
  }
  function abrir({ ap = aparelho(), noJogo = false, aoFechar } = {}) {
    if (ap.instalado || ap.so === 'pc' || folha) return false;
    let so = ap.so; folha = document.createElement('dialog'); folha.className = 'sv-folha'; folha.setAttribute('aria-label', 'Salvar no celular');
    const pinta = () => { folha.innerHTML = `<button class="sv-x" data-fechar aria-label="Fechar"></button><div class="sv-corpo">${corpo(so, ap, noJogo)}</div>`; };
    pinta();
    folha.addEventListener('click', async e => {
      if (e.target === folha || e.target.closest('[data-fechar]')) return folha.close();
      const b = e.target.closest('button'); if (!b) return;
      if ('outro' in b.dataset) { so = so === 'iphone' ? 'android' : 'iphone'; pinta(); folha.querySelector('[data-outro]').focus(); }
      else if ('copiar' in b.dataset) copiar(b);
      else if ('instalar' in b.dataset) { const p = pedido; pedido = null; b.disabled = true; p.prompt(); if ((await p.userChoice).outcome !== 'accepted') pinta(); }
      else if ('tocar' in b.dataset) { const p = PASSOS[so], v = document.createElement('video'); Object.assign(v, { src: AQUI + p.video, poster: AQUI + p.capa, controls: true, playsInline: true }); v.className = 'sv-video';   /* o vídeo só é baixado aqui, no toque */
        b.closest('.sv-par').classList.add('sv-tocando'); b.replaceWith(v); v.scrollIntoView({ block: 'nearest' }); v.play().catch(() => {}); }
    });
    folha.addEventListener('close', () => { folha.remove(); folha = null; if (aoFechar) aoFechar(); });
    document.body.append(folha); folha.showModal(); return true;
  }
  // No site: põe a entrada certa logo abaixo do "Jogar agora"
  function noSite(botao, ap = aparelho()) {
    if (!botao || ap.instalado || (ap.so !== 'pc' && !window.HTMLDialogElement)) return;
    const d = document.createElement('div'); d.className = 'sv-entrada';
    if (ap.so === 'pc') d.innerHTML = `<div class="sv-qr"><img src="${AQUI}qr.svg" alt="QR code de cercoencantado.com.br" width="112" height="112"><p><b>Jogue no celular</b>Aponte a câmera para o código.</p></div>`;
    else { const n = ap.so === 'iphone' ? 'Safari' : 'Chrome'; d.innerHTML = `<button class="sv-discreto">${ap.navegador === 'app' ? `Para salvar no celular, abra no ${n}` : 'Salvar no celular'}</button>`; d.firstChild.onclick = () => abrir({ ap }); }
    botao.after(d);
  }
  return { aparelho, abrir, noSite };
})();
if (typeof module !== 'undefined') module.exports = Salvar;
