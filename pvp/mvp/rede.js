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
window.fetch = (url, op) => /^assets\//.test(String(url)) ? pede(url, op) : busca(url, op);
// prazo: ms sem o arquivo inteiro até largar o pedido e fazer outro (cresce a cada tentativa); 0 espera quanto for
async function pede(url, op, prazo = 0) { conta.pedidos++;
  let corta = null, acorda = null, mandou = false;
  const denovo = () => { mandou = true; if (corta) corta.abort(); if (acorda) acorda(); }; noAr.add(denovo);
  try { for (let n = 0; ; n++) {
    const fim = n >= ESPERA.length; corta = new AbortController(); const c = corta, relogio = prazo && setTimeout(() => c.abort(), prazo*(n + 1));
    try { const r = await busca(url, { ...op, signal:corta.signal });
      if (r.ok) { const corpo = await r.blob(); conta.prontos++; return new Response(corpo, { status:r.status, headers:r.headers }); }   // só conta como pronto com o arquivo inteiro na mão
      if (!mandou && (fim || (r.status < 500 && r.status !== 429))) return r; }
    catch (e) { if (fim && !mandou) throw e; }
    finally { clearTimeout(relogio); }
    if (!mandou) await new Promise(ok => { acorda = ok; setTimeout(ok, ESPERA[n]); });
    acorda = null; if (mandou) { mandou = false; n = -1; } } }
  finally { noAr.delete(denovo); } }
// um .js pedido com a página já aberta (bichos.js). Vem como texto, e não numa etiqueta <script src>: pedido pendurado de etiqueta não dá para cancelar, e se chegasse depois do novo o código rodaria duas vezes
const PRAZO_JS = 15000;
conta.script = async src => { const r = await pede(src, undefined, PRAZO_JS); if (!r.ok) throw new Error(src);
  const s = document.createElement('script'); s.textContent = await r.text() + '\n//# sourceURL=' + src; document.head.appendChild(s); };
conta.imagem = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
})();
