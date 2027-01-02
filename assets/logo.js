// Cerco Encantado: a entrada animada do logo (tela de abertura) e a mordida que leva ao saguão.
// A boca do monstro surge e fecha os dentes, a torre do sino sobe dentro dela e o nome bate na frente. Peças em assets/logo/, tiradas de frentes/logo-nova/final/pecas-2k.
const Logo = (() => {
const P = {}, NOMES = ['boca', 'cima', 'baixo', 'torre', 'sino', 'encantado', 'cerco'];
// centro x, centro y e largura de cada peça no quadro de 600x600; montado, o logo ocupa x 31..552 e y 68..589
const LUGAR = { boca:[291.8, 328.5, 520.6], cima:[291.6, 205.5, 390], baixo:[291.6, 405.7, 389.2], torre:[291.6, 350, 204.6], sino:[291.8, 339, 70.1], encantado:[292, 545.1, 386.2], cerco:[292, 463.7, 418.3] };
const FECHA = .42, TORRE = .6, CERCO = .92, NOME = 1.12, PRONTO = 1.6;   // segundos desde a entrada
const carregar = dir => Promise.all(NOMES.map(n => new Promise((ok, erro) => { const i = new Image(); i.onload = ok; i.onerror = () => erro(i.src); i.src = dir + n + '.webp'; P[n] = i; })));
const lim = v => Math.max(0, Math.min(1, v));
const voltar = v => { v = lim(v) - 1; return 1 + 2.7*v*v*v + 1.7*v*v; };
const some = (d, forca, cai, giro) => d > 0 ? forca*Math.exp(-d*cai)*Math.sin(d*giro) : 0;   // tremor que vai sumindo

function peca(c, n, dy = 0, e = 1, alfa = 1) {
  const i = P[n], [x, y, w] = LUGAR[n], h = w*i.height/i.width;
  c.save(); c.globalAlpha *= alfa; c.translate(x, y + dy); c.scale(e, e); c.drawImage(i, -w/2, -h/2, w, h); c.restore();
}
// a boca surge inteira, aberta, e os dentes de cima e de baixo fecham (de dentro do aro, sem passar por cima dele)
function boca(c, ent) {
  if (ent <= 0) return; const cresce = .25 + .75*voltar(ent/.26), falta = ent < FECHA ? 1 - lim((ent - .2)/(FECHA - .2))**2 : 0;
  c.save(); c.translate(292, 328.5); c.scale(cresce, cresce); c.translate(-292, -328.5); c.globalAlpha *= lim(ent/.08); peca(c, 'boca');
  if (falta > 0) { c.beginPath(); c.arc(292, 328.5, 222, 0, 7); c.clip(); }
  peca(c, 'cima', -225*falta); peca(c, 'baixo', 225*falta); c.restore();
}
function torre(c, t, ent) {
  const k = voltar((ent - TORRE)/.32); if (ent <= TORRE) return;
  c.save(); c.beginPath(); c.arc(292, 328, 205, 0, 7); c.clip(); if (ent > CERCO + .1) { c.beginPath(); c.rect(0, 0, 600, 480); c.clip(); }   // o pé comprido da torre some atrás de CERCO
  // sobe de dentro da boca, sem passar por cima do aro
  const dy = 330*(1 - k)*(k > 1 ? .2 : 1); peca(c, 'torre', dy);
  const toque = ent < 5 ? ent - CERCO : (t % 5), giro = some(toque, .34, 1.5, 9);   // o sino bate quando o nome chega e de novo a cada 5 s
  const i = P.sino, [x, y, w] = LUGAR.sino, h = w*i.height/i.width; c.translate(x, y - h/2 + dy); c.rotate(giro); c.drawImage(i, -w/2, 0, w, h); c.restore();
}
// LOGO PRINCIPAL num quadro de 600x600. ent = segundos desde a entrada (grande = já montado)
function principal(c, t, ent = 9) {
  const d = ent - FECHA;
  c.save(); c.translate(some(d, 9, 9, 70) + some(ent - CERCO - .16, 5, 10, 64), some(d, 7, 9, 58) + some(ent - CERCO - .16, 6, 10, 52));
  const resp = ent > PRONTO ? 1 + .006*Math.sin(t*2) : 1 + some(d, .05, 7, 20); c.translate(292, 328.5); c.scale(resp, resp); c.translate(-292, -328.5);
  boca(c, ent); torre(c, t, ent);
  [['encantado', NOME], ['cerco', CERCO]].forEach(([n, quando]) => { const v = (ent - quando)/.24; if (v > 0) peca(c, n, 0, 2 - voltar(v), lim(v*3)); });
  c.restore();
}
// SAÍDA (toque na abertura): o logo dá um pulinho, a boca fecha a tela com os dentes de cima e de baixo, a tela troca em TROCA e a boca se abre.
const TROCA = .62, FIM = 1.2, DENTE = [97, 6, 140, 307];   // DENTE: o recorte de um dente dentro da peça 'baixo'
const salto = s => s < .16 ? 1 - .18*Math.sin(s/.16*Math.PI/2) : .82 + .44*voltar((s - .16)/.2);   // escala do logo
function mandibula(c, area, u, emCima, fecho) {
  const [x0, y0, x1, y1] = area, alt = y1 - y0, dente = alt*.3, larg = dente*DENTE[2]/DENTE[3], passo = larg*1.25, gengiva = 16*u, fora = alt*.1;
  const fim = alt/2 - dente*.68, beira = (fim + dente + gengiva)*fecho - dente - gengiva;   // onde a gengiva está, medido da borda da tela; fechada, os dentes de cima e de baixo se encaixam
  c.save(); if (emCima) c.translate(0, y0); else { c.translate(0, y1); c.scale(1, -1); }
  c.fillStyle = '#17161c'; c.fillRect(x0 - 2, -fora, x1 - x0 + 4, fora + beira + 1);
  for (let x = x0 - (emCima ? passo : passo/2); x < x1 + passo; x += passo) { c.save(); c.translate(x + larg/2, beira - gengiva*.4); c.scale(1, -1); c.drawImage(P.baixo, ...DENTE, -larg/2, -dente, larg, dente); c.restore(); }
  c.fillStyle = '#000'; c.fillRect(x0 - 2, beira - gengiva*1.3, x1 - x0 + 4, gengiva*1.6); c.fillStyle = '#871129'; c.fillRect(x0 - 2, beira - gengiva, x1 - x0 + 4, gengiva);
  c.restore();
}
// s = segundos desde o toque; area = [x0, y0, x1, y1] da tela; u = unidade de tamanho
function saida(c, s, area, u) {
  const fecho = s < TROCA ? lim((s - .1)/(TROCA - .14))**2 : 1 - lim((s - TROCA - .06)/(FIM - TROCA - .06))**2; if (fecho <= 0) return;
  c.save(); c.globalAlpha = lim((fecho - .72)/.2); c.fillStyle = '#17161c'; c.fillRect(area[0] - 2, area[1] - 2, area[2] - area[0] + 4, area[3] - area[1] + 4); c.restore();   // o escuro da boca fecha os vãos entre os dentes
  mandibula(c, area, u, false, fecho); mandibula(c, area, u, true, fecho);
}
return { load:carregar, desenha:principal, salto, saida, TROCA, FIM, PRONTO };
})();
