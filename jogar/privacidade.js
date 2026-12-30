// privacidade.js: a política de privacidade numa janela dentro do jogo (Configurações → Privacidade). Só desce quando a pessoa toca (abrirPrivacidade, no index.html).
// O texto vem do privacidade.html, a mesma página que vai para as lojas: não há segundo texto para manter. Rola pelo dedo e pela roda do mouse.
window.Privacidade = (() => {
let blocos = null, erro = false, pedido = null;   // blocos: [tipo, texto]; tipo: data, h2, p, li, link
let rola = 0, max = 0, v = 0, antes = 0, arr = null, vis = null, link = null, feito = null, pronto = '', fora = false;   // medidas da janela em unidades do mundo; vis e link também guardados em pixels da tela
const MARCA = 'cerco-medir';   // a mesma marca do ?medir=nao (medir.js); fora: a contagem já está desligada

function le(html) { const L = [], limpa = s => s.replace(/\s+/g, ' ').trim();
  for (const e of new DOMParser().parseFromString(html, 'text/html').querySelector('main').children) {
    const a = e.querySelector('a[href="?medir=nao"]');
    if (e.tagName === 'UL') for (const li of e.children) L.push(['li', limpa(li.textContent)]);
    else if (a) { const [antes, depois = ''] = e.textContent.split(a.textContent); pronto = a.dataset.pronto;
      L.push(['p', limpa(antes)], ['link', limpa(a.textContent)], ['p', limpa(depois.replace(/^[.\s]+/, ''))]); }
    else if (e.tagName !== 'H1') L.push([e.tagName === 'H2' ? 'h2' : e.querySelector('small') ? 'data' : 'p', limpa(e.textContent)]); }   // o título da janela já diz o que é
  return L.filter(b => b[1]); }

function abrir() { UI.modal = { tipo:'privacidade' }; rola = v = 0; arr = feito = vis = link = null; erro = false;
  try { fora = localStorage.getItem(MARCA) === 'nao'; } catch (e) {}
  if (!blocos) pedido ||= fetch('privacidade.html', { signal:AbortSignal.timeout?.(15000) }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => { blocos = le(t); }).catch(() => { erro = true; }).finally(() => { pedido = null; }); }
const lim = y => Math.max(0, Math.min(max, y));
const fecha = () => { UI.modal = null; arr = null; };
const aberta = () => UI.screen === 'ajustes' && UI.modal?.tipo === 'privacidade';

// quebra o texto uma vez por largura (e de novo quando as letras chegam)
function monta(iw, k) { const chave = `${iw}:${k}:${fora}:${document.fonts?.status}`; if (feito?.chave === chave) return feito;
  const z = n => Math.round(n*k), L = []; let y = 0;
  const poe = (h, vao, draw) => { y += L.length ? vao : 0; L.push({ y, h, m:y + h/2, draw }); y += h; };   // m: meio do parágrafo, que decide o quanto ele acompanha a inclinação da janela
  for (let [tipo, s] of blocos) {
    if (tipo === 'link' && fora) { tipo = 'p'; s = pronto; }
    if (tipo === 'link') { poe(BH, SP.md, (x, yy) => { const size = 26; ctx.font = `400 ${size}px ${FD}`; const w = Math.min(iw, ctx.measureText(s).width + 2*SP.lg), r = R(x, yy, w, BH);
        btn(s, r, () => {}, { cor:['#6e6a77', '#5d5966', '#46434d'], size }); UIB.pop(); link = toCss(r); }); continue; }   // fora do UIB: só vale no soltar, para arrastar por cima não desligar
    const h2 = tipo === 'h2', size = z(h2 ? 30 : tipo === 'data' ? 20 : 22), dx = tipo === 'li' ? z(24) : 0, lh = ENTRE_T(size);
    const o = { align:'left', weight:600, fill: h2 ? '#ffd23f' : tipo === 'data' ? 'rgba(255,255,255,.78)' : '#ffffff' };
    const n0 = L.length; lines(s, size, iw - dx, h2 ? 400 : 600).forEach((t, i) => poe(lh, i ? 0 : h2 ? SP.lg : tipo === 'li' ? SP.xs : SP.sm, (x, yy, box) => {
      if (dx && !i) label('•', R(x + SP.xs, yy, dx, lh), size, { ...o, box });
      label(t, R(x + dx, yy, iw - dx, lh), size, { ...o, box }); }));
    const meio = (L[n0].y + y)/2; for (let i = n0; i < L.length; i++) L[i].m = meio; }
  return feito = { chave, L, alt:y }; }

function desenha(b) { UIB.length = 0; AUD.length = 0; link = vis = null;   /* só a janela recebe toque */
  dimAll(.86); ctx.setTransform(UT);
  const sk = Math.abs(TORTO)*b.h/2, w = Math.min(760, b.w - 2*sk), f = R(b.x + (b.w - w)/2, b.y, w, b.h), pad = SP.lg;
  painel(f);
  const topoY = f.y + SP.md, bw = 180, tit = naPlaca(f, pad, topoY, w - 2*pad - bw - SP.md, BH);
  dlabel('Privacidade', tit, 40, { align:'left', fill:'#ffd23f', box:b });
  btn('Fechar', naPlaca(f, w - pad - bw, topoY, bw, BH), fecha, { box:b });
  const y0 = topoY + BH + SP.sm, h = f.y + f.h - SP.md - y0, iw = w - 2*pad - SP.md, k = Math.max(1, (MIN.font + .5)*DPR/(20*UT.a));
  torto(f, () => { ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(f.x + pad, y0 - 2, w - 2*pad, 2); });
  if (!blocos) { label(erro ? 'Não carregou. Feche e tente de novo.' : 'Carregando…', R(f.x + pad, y0 + h/2 - 20, w - 2*pad, 40), 24, { box:f }); return; }
  const T = monta(iw, k); max = Math.max(0, T.alt + 2*SP.sm - h);
  const agora = performance.now(), dt = Math.min(50, agora - antes); antes = agora;
  if (!arr && Math.abs(v) > .02) { rola += v*dt; v *= Math.pow(.996, dt); } else if (!arr) v = 0;   // deslize depois de soltar: v em unidades por ms
  rola = lim(rola);
  const janela = R(f.x - sk, y0, w + 2*sk, h); vis = toCss(janela);
  ctx.save(); ctx.beginPath(); ctx.rect(janela.x, janela.y, janela.w, janela.h); ctx.clip(); REG_JAN = vis;
  for (const l of T.L) { const y = y0 + SP.sm + l.y - rola; if (y + l.h < y0 || y > y0 + h) continue;
    const x = f.x + pad + segue(f, y0 + SP.sm + l.m - rola); l.draw(x, y, R(x, y, iw, l.h)); }
  REG_JAN = null; ctx.restore();
  if (max) { const th = Math.max(40, h*h/(h + max));   // barrinha: mostra que tem mais texto e onde se está
    torto(f, () => { const x = f.x + w - SP.sm - 6; ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.roundRect(x, y0 + SP.sm, 6, h - SP.sm, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.roundRect(x, y0 + SP.sm + (h - SP.sm - th)*rola/max, 6, th, 3); ctx.fill(); }); }
  if (link && (link.y + link.h < vis.y || link.y > vis.y + vis.h)) link = null; }

// toque e roda: vis e link estão em pontos da tela (os mesmos do evento); a rolagem, em unidades do mundo
const dentro = (r, e) => r && e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h;
const escala = () => UT.a/DPR;
cv.addEventListener('pointerdown', e => { if (!aberta() || !e.isPrimary || !dentro(vis, e)) return; arr = { y:e.clientY, ant:e.clientY, t:performance.now(), r:rola, mov:false, link:!v && dentro(link, e) }; v = 0; });   // toque que só para o deslize não desliga nada
addEventListener('pointermove', e => { if (!arr || !e.isPrimary) return; if (Math.abs(e.clientY - arr.y) > 8) arr.mov = true;
  if (arr.mov) { const t = performance.now(); rola = lim(arr.r - (e.clientY - arr.y)/escala()); v = (arr.ant - e.clientY)/escala()/Math.max(8, t - arr.t); arr.ant = e.clientY; arr.t = t; } });
addEventListener('pointerup', e => { if (!arr || !e.isPrimary) return; const a = arr; arr = null;
  if (a.mov) { if (performance.now() - a.t > 80) v = 0; return; }   // parou antes de soltar: não segue deslizando
  if (aberta() && a.link && dentro(link, e)) { SFX.play('toque'); fora = true; try { localStorage.setItem(MARCA, 'nao'); } catch (x) {} } });
addEventListener('pointercancel', () => { arr = null; });
addEventListener('wheel', e => { if (!aberta()) return; e.preventDefault(); v = 0; rola = lim(rola + e.deltaY*(e.deltaMode ? 24 : 1)/escala()); }, { passive:false });
addEventListener('keydown', e => { if (e.key === 'Escape' && aberta()) { SFX.play('toque'); fecha(); } });
return { abrir, desenha };
})();
