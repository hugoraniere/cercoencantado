// A porta da página: descobre o modo e como a pessoa chegou, e só então abre duas.mjs (a Horda), cerco.mjs ou corrida.mjs (cada um carrega só o mapa dele).
// Endereço: ?modo=cerco ou ?modo=corrida (sem ele, Horda) com ?acao=procurar (quem estiver na fila) | ?acao=criar | ?acao=entrar | ?sala=CODIGO | ?amigo. Quem entra por código não precisa dizer o modo: a sala diz.
import { MODOS } from './regras/comum.mjs?v=8a8b9c7c'; import { AMIGO, ACAO, ENTRA, servidor, codigoDoLink, lembrado, guardaCodigo, digita, etiquetas, telaAmigo, telaSala, telaCodigo, telaErro, salaPorCodigo, avisaJogo, quebrou } from './tela.mjs?v=8a8b9c7c';
const quer = Q.get('modo') || (location.pathname.endsWith('/cerco.html') ? 'cerco' : 'horda'); ENTRA.modo = ['horda', 'cerco', 'corrida', 'dupla'].includes(quer) ? quer : 'horda';
async function porta() {
  if (!servidor) return 'desligado'; const T = ENTRA.T = { amigo:telaAmigo(), sala:telaSala(), codigo:telaCodigo() }; etiquetas(T);
  if (ACAO === 'procurar') { ENTRA.procurar = true; return ''; } if (ACAO === 'robo') { ENTRA.robo = true; return ''; } let codigo = codigoDoLink(); const antes = ACAO ? null : lembrado(); ENTRA.chamado = !!codigo;
  if (antes?.chave && (!Q.has('sala') || antes.codigo === codigo)) { Object.assign(ENTRA, { antes, codigo:antes.codigo, modo:quer === 'dupla' || sessionStorage.getItem('cerco-dupla') === antes.codigo ? 'dupla' : antes.modo || 'horda' }); return ''; }
  if (Q.has('sala') && codigo.length !== 5) return 'codigo'; if (ACAO === 'criar') return '';
  if (codigo.length !== 5) { codigo = ''; avisaJogo('pronto'); if (ACAO !== 'entrar') { mostra(T.amigo); await comecou(); if ((await escolha([$('[data-criar]', T.amigo), $('[data-entrar]', T.amigo)])).dataset.entrar == null) return ''; } const d = digita(T); await comecou(); codigo = await d; }
  if (quer === 'dupla') { ENTRA.codigo = codigo; guardaCodigo(codigo); return ''; }   // a Dupla vai no endereço: para o servidor ela é uma sala de Cerco com outro número de contas
  // o servidor só aceita quem diz o modo certo: bate primeiro como Cerco, que não tem nada a escolher; se a sala for de outro modo, ele responde "modo" e diz qual (o servidor antigo não diz: é Horda)
  guardaCodigo(codigo); const espera = salaPorCodigo(T, 'cerco', MODOS.cerco.bichos, codigo, null, true), m = await window.__rede.proxima('codigo', 'erro', 'fechou'); ENTRA.codigo = codigo;
  if (m.o === 'codigo') { ENTRA.modo = 'cerco'; ENTRA.espera = espera; return ''; } if (m.por !== 'modo') return m.por || 'nao-achei'; ENTRA.modo = m.modo === 'corrida' ? 'corrida' : 'horda'; guardaCodigo(codigo); return '';
}
try { const erro = AMIGO ? await porta() : ''; if (erro) { mostra(telaErro(erro)); avisaJogo('pronto'); await comecou(); } else if (ENTRA.modo === 'cerco') await import('./cerco.mjs?v=8a8b9c7c'); else if (ENTRA.modo === 'corrida') await import('./corrida.mjs?v=8a8b9c7c'); else if (ENTRA.modo === 'dupla') await import('./dupla.mjs?v=8a8b9c7c'); else await import('./duas.mjs?v=8a8b9c7c'); } catch (e) { quebrou(e); }
