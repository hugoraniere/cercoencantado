// Cores de time dentro da partida. Entra no jogo oficial por __T.ev (o mvp/ não muda). Você é sempre azul; o adversário, sempre vermelho.
// window.__time = { nivel: 0 hoje | 1 leve | 2 completa, torre: 'azul' | 'verm', bicho: 'azul' | 'verm' | null, e: escala do mapa na tela }
// O aro é marcador de interface, como os que o jogo já pinta nas bases; a bandeira é a imagem que já existe (hud/bandeira), com o pano recolorido.
const TIMES = `(() => { const COR = { azul:{ aro:'#3f74ff', barra:'#5d88ff', borda:'#0a1540', h:[40, 92, 240] }, verm:{ aro:'#b01036', barra:'#ff3d62', borda:'#2d030d', h:[176, 16, 54] } }, T = () => window.__time || { nivel:0 };
  const BAND = {}, im = new Image(), es = new Image(); let prontas = 0;
  const faz = () => { if (++prontas < 2) return; const w = im.naturalWidth, h = im.naturalHeight;
    for (const k in COR) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, w, h), d = D.data, H = COR[k].h, roxo = i => d[i + 2] > d[i + 1]*1.25 && d[i] > d[i + 1]*1.05 && d[i + 2] > 45;
      if (k === 'azul') for (let y = Math.round(h*.34); y < h*.68; y++) { const de = (y*w + Math.round(w*.27))*4; for (let x = Math.round(w*.3); x < w*.7; x++) { const i = (y*w + x)*4; for (let j = 0; j < 3; j++) d[i + j] = d[de + j]; } }   /* tira a caveira: o pano da mesma altura cobre */
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] && roxo(i)) { const l = (d[i]*.35 + d[i + 1]*.4 + d[i + 2]*.25)/105; for (let j = 0; j < 3; j++) d[i + j] = l < 1 ? H[j]*l : H[j] + (255 - H[j])*Math.min(.45, (l - 1)*.6); }
      g.putImageData(D, 0, 0); if (k === 'azul') { const s = w*.44; g.drawImage(es, w/2 - s/2, h*.5 - s/2, s, s*es.naturalHeight/es.naturalWidth); } BAND[k] = c; } window.__band = BAND; };
  im.onload = es.onload = faz; im.src = 'assets/hud/bandeira.webp'; es.src = 'assets/ui/ui_estrela.webp';
  const aro = (x, y, rx, ry, k) => { const c = COR[k], e = T().e || 1, lw = Math.max(4.5, 2/e); ctx.lineCap = 'butt';
    const arcos = k === 'verm' ? 6 : 1, vao = arcos > 1 ? .17 : 0; ctx.beginPath(); for (let i = 0; i < arcos; i++) { const a = i*Math.PI*2/arcos + vao, f = a + Math.PI*2/arcos - 2*vao; ctx.moveTo(x + Math.cos(a)*rx, y + Math.sin(a)*ry); ctx.ellipse(x, y, rx, ry, 0, a, f); }   /* você: aro inteiro; adversário: aro cortado em seis */
    ctx.strokeStyle = c.borda; ctx.lineWidth = lw + Math.max(3, 1.2/e); ctx.stroke(); ctx.strokeStyle = c.aro; ctx.lineWidth = lw; ctx.stroke(); };
  const band = (x, y, h, k) => { const b = BAND[k]; if (b) ctx.drawImage(b, x - h*b.width/b.height/2, y - h, h*b.width/b.height, h); };
  const g0 = drawGate, t0 = drawTower, b0 = drawBar;
  drawGate = () => { const c = T(); if (c.nivel) { ctx.save(); ctx.setTransform(WT); for (const t of S.towers) if (t && !t.ruina) { const [x, y] = SPOTS[t.spot]; aro(x, y + 6, 62, 29, c.torre); }
      if (c.bicho) for (const tr of S.trolls) if (alive(tr) && !(tr.invis > .5)) { const [x, y] = posDes(tr), r = tr.kind === 'filhote' ? 15 : GRANDE(tr.kind) ? 33 : 25; aro(x, y, r, r*.45, c.bicho); } ctx.restore(); }
    g0(); if (!c.nivel) return; ctx.save(); ctx.setTransform(WT); const [gx, gy] = GATE_AT;
    if (S.lives < S.livesMax && S.gateFall < 0) { ctx.fillStyle = 'rgba(20,12,8,1)'; ctx.fillRect(gx - 47, gy + 5, 66, 13); ctx.fillStyle = COR[c.torre].barra; ctx.fillRect(gx - 44, gy + 8, 60*Math.max(0, S.lives/S.livesMax), 7); }
    if (c.nivel > 1) band(gx - 62, gy + 4, Math.max(96, 30/(c.e || 1)), c.torre); ctx.restore(); };
  drawTower = t => { t0(t); const c = T(); if (c.nivel > 1 && !t.ruina && !(t.obra > 0)) { const [x, y] = SPOTS[t.spot]; ctx.save(); ctx.setTransform(WT); band(x + 50, y + 32, Math.max(62, 24/(c.e || 1)), c.torre); ctx.restore(); } };
  drawBar = tr => { const c = T(), f = ctx.fillRect; if (!c.nivel || !c.bicho) return b0(tr); ctx.fillRect = function (...a) { const q = this.fillStyle; if (q === '#7bd23f') this.fillStyle = COR[c.bicho].barra; else if (q === '#6b1d1d') this.fillStyle = '#4a4148'; f.apply(this, a); }; try { b0(tr); } finally { delete ctx.fillRect; } };
  // do que o monstro tem medo: o ícone da torre em cima dele, enquanto o bando entra (só no Cerco)
  const b1 = drawBar, IC = {}; drawBar = tr => { b1(tr); const k = window.__medo && window.__medo[tr.kind]; if (!k || !alive(tr) || tr.invis > .5) return; const q = Math.min(1, (TOTAL*.3 - tr.d)/(TOTAL*.05), (tr.d - TOTAL*.095)/(TOTAL*.015)); if (q <= 0) return;
    for (const o of S.trolls) if (o !== tr && o.kind === tr.kind && o.d > tr.d && o.d - tr.d < 90 && alive(o)) return;   /* no bando, só o da frente */
    const im = IC[k] = IC[k] || Object.assign(new Image(), { src:'assets/hud/ic_' + k + '.webp' }); if (!im.naturalWidth) return; const [x, y] = posDes(tr), e = T().e || 1, s = Math.max(22, 18/e), cy = y - hgt(tr) - 8 - s*.6; ctx.save(); ctx.globalAlpha *= q; ctx.fillStyle = '#f6e9cc'; ctx.beginPath(); ctx.arc(x, cy, s*.66, 0, 7); ctx.fill(); ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = s*.08; ctx.stroke(); const h = s*im.naturalHeight/im.naturalWidth, f = Math.min(1, s/h); ctx.drawImage(im, x - s*f/2, cy - h*f/2, s*f, h*f); ctx.restore(); };
})(); 0`;
