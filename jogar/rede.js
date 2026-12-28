// Internet falhou num arquivo? Tenta de novo antes de desistir. Sem isto, uma única imagem negada pelo servidor
// (erro passageiro, como o 503 do GitHub Pages) parava a abertura com "Não carregou".
// Vale para toda imagem criada com new Image() e todo fetch de assets/. Tem de ser o primeiro script do index.html.
(() => {
const ESPERA = [400, 1200, 3000];   // ms antes de cada nova tentativa
const conta = window.REDE = { pedidos:0, prontos:0 };   // quantos arquivos já foram pedidos e quantos chegaram: a barra do carga.js sai daqui
// conexão pendurada (nem chega, nem dá erro): REDE.denovo() larga tudo o que está no ar e pede outra vez, sem recarregar a página
const noAr = new Set(); conta.denovo = () => { for (const f of [...noAr]) f(); };
const Img = window.Image;
function Imagem(w, h) {
  const i = arguments.length ? new Img(w, h) : new Img(); let n = 0, relogio = 0; conta.pedidos++;
  const denovo = () => { const src = i.getAttribute('src'); if (!src) return; clearTimeout(relogio); n = 0; i.removeAttribute('src');
    relogio = setTimeout(() => { if (!i.getAttribute('src')) i.src = src; }, 100); };   // a pausa dá tempo de o navegador soltar o pedido velho; sem ela o novo pega carona nele
  noAr.add(denovo); i.addEventListener('load', () => { conta.prontos++; noAr.delete(denovo); }, { once:true });
  // este aviso é ligado ao criar a imagem, então roda antes do onerror do jogo e segura a falha enquanto ainda há tentativa
  i.addEventListener('error', e => {
    const src = i.getAttribute('src'); if (!src || n >= ESPERA.length) { noAr.delete(denovo); return; }
    e.stopImmediatePropagation();
    relogio = setTimeout(() => { if (i.getAttribute('src') === src) i.src = src; }, ESPERA[n++]); });
  return i; }
Imagem.prototype = Img.prototype; window.Image = Imagem;
const busca = window.fetch.bind(window);
window.fetch = async (url, op) => {
  if (!/^assets\//.test(String(url))) return busca(url, op);
  conta.pedidos++; let corta = null, acorda = null, mandou = false;
  const denovo = () => { mandou = true; if (corta) corta.abort(); if (acorda) acorda(); }; noAr.add(denovo);
  try { for (let n = 0; ; n++) {
    const fim = n >= ESPERA.length; corta = new AbortController();
    try { const r = await busca(url, { ...op, signal:corta.signal });
      if (r.ok) { const corpo = await r.blob(); conta.prontos++; return new Response(corpo, { status:r.status, headers:r.headers }); }   // só conta como pronto com o arquivo inteiro na mão
      if (!mandou && (fim || (r.status < 500 && r.status !== 429))) return r; }
    catch (e) { if (fim && !mandou) throw e; }
    if (!mandou) await new Promise(ok => { acorda = ok; setTimeout(ok, ESPERA[n]); });
    acorda = null; if (mandou) { mandou = false; n = -1; } } }
  finally { noAr.delete(denovo); } };
})();
