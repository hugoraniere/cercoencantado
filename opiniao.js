// "Já jogou?": as mesmas perguntas do jogo (mvp/opiniao.js). Sem OPINIAO_URL a seção não aparece.
// Para ver sem enviar nada: index.html?opiniao=teste
(() => {
const OPINIAO_URL = '';   // endereço do app da Web da planilha (o mesmo de mvp/opiniao.js)
const TESTE = new URLSearchParams(location.search).get('opiniao') === 'teste';
const sec = document.getElementById('opiniao');
if (!sec || (!OPINIAO_URL && !TESTE)) return;
const form = sec.querySelector('form'), vai = form.querySelector('.bt'), r = {};
sec.hidden = false;
form.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return;
  for (const o of b.parentNode.children) o.setAttribute('aria-pressed', o === b);
  r[b.parentNode.dataset.n] = +b.dataset.v; vai.disabled = !(r.diversao && r.dificuldade); });
form.addEventListener('submit', async e => { e.preventDefault(); if (vai.disabled) return;
  const dados = { origem:'site', ...r, texto:form.texto.value.trim(), tela:`${innerWidth}x${innerHeight}`, aparelho:navigator.userAgent };
  if (TESTE) console.log('opinião (teste, nada enviado)', dados);
  else try { vai.disabled = true; await fetch(OPINIAO_URL, { method:'POST', mode:'no-cors', keepalive:true, body:JSON.stringify(dados) }); }
  catch (x) { vai.disabled = false; vai.textContent = 'Sem internet. Tentar de novo'; return; }
  form.innerHTML = '<p>Recebido. Obrigado!</p>'; });
})();
