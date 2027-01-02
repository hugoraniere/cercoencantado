// A entrada animada do logo na capa. Se algo falhar, fica a imagem parada.
(() => {
  const caixa = document.querySelector('.logo'), img = caixa.querySelector('img'), tela = caixa.querySelector('canvas');
  if (typeof Logo === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // no quadro de 600x600 do logo.js, o logo montado ocupa x 31..552 e y 68..589
  const TOPO = 48, ALTO = 560, c = tela.getContext('2d');
  let escala = 1, inicio = 0, visto = true, pedido = 0;
  const medir = () => {
    const larg = caixa.clientWidth, logo = Math.min(340, larg * .86), dpr = Math.min(2, devicePixelRatio || 1);
    escala = logo / 521;
    tela.width = larg * dpr; tela.height = Math.round(ALTO * escala * dpr); tela.style.height = ALTO * escala + 'px';
    escala *= dpr;
  };
  const quadro = (agora) => {
    const t = (agora - inicio) / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, tela.width, tela.height);
    c.setTransform(escala, 0, 0, escala, tela.width / 2 - 292 * escala, -TOPO * escala);
    Logo.desenha(c, t, t);
    pedido = visto ? requestAnimationFrame(quadro) : 0;
  };
  const andar = () => { if (!pedido) pedido = requestAnimationFrame(quadro); };
  Logo.load('assets/logo/').then(() => {
    img.hidden = true; tela.hidden = false; medir(); inicio = performance.now(); andar();
    addEventListener('resize', medir);
    tela.addEventListener('click', () => { inicio = performance.now(); });
    new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto) andar(); }).observe(tela);
  }).catch(() => {});
})();
