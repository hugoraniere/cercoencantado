// Página /dashboard: os números do site e do jogo, direto do coletor (POST /q). A senha é a chave de leitura digitada na hora;
// só fica guardada se a pessoa marcar "lembrar". Tudo o que vem do banco entra como texto (textContent): veio do aparelho de desconhecidos.
import { consultas } from './consultas.mjs';
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname), URL_Q = LOCAL ? '/q' : 'https://dados.cercoencantado.com.br/q';   // no computador de teste nunca vai ao banco real
const GUARDA = 'cerco-dash-chave', MARCA = 'cerco-medir';   // MARCA: a mesma do ?medir=nao (medir.js)
const $ = id => document.getElementById(id), el = (tag, texto, classe) => { const e = document.createElement(tag); if (texto != null) e.textContent = texto; if (classe) e.className = classe; return e; };
const le = k => { try { return localStorage.getItem(k); } catch { return null; } }, poe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

// "sou eu": este navegador para de mandar qualquer coisa (medir.js e o jogo já respeitam a marca)
let falhou = false;
function souEu(sim) { falhou = !poe(MARCA, sim ? 'nao' : null); mostraEu(); }
function mostraEu() { const sim = le(MARCA) === 'nao';
  $('eu-estado').textContent = falhou ? 'Este navegador não deixou guardar a marca (modo privado?). Use o navegador normal.' : sim ? '✅ Este aparelho é seu: o site e o jogo não contam nada dele.' : '⚠️ Este aparelho está sendo contado.';
  $('eu-botao').textContent = sim ? 'Desfazer: voltar a contar este aparelho' : 'Este aparelho é meu: não contar';
  $('eu-botao').className = sim ? '' : 'forte'; }
$('eu-botao').onclick = () => souEu(le(MARCA) !== 'nao');
{ const q = new URLSearchParams(location.search).get('sou'); if (q === 'eu') souEu(true); else if (q === 'nao') souEu(false); else mostraEu(); }

const ABAS = {
  'Resumo': ['resumo', 'dias', 'origem', 'aparelho', 'horas', 'volta', 'estados'],
  'O que fizeram': ['funil', 'cliques', 'rolagem', 'secoes', 'videos', 'comeco', 'tour', 'saidas', 'caminhos', 'jornadas'],
  'Partidas': ['modos', 'resumos', 'ondas', 'fins', 'partidas', 'online', 'onlinefim', 'desafios'],
  'Torres e monstros': ['torres', 'portorre', 'melhorias', 'pormonstro', 'onlinemonstros', 'poderes', 'compras'],
  'Problemas': ['erros', 'carga', 'desistiu', 'lento', 'posicao', 'onlinerede'],
};
const NUMEROS = { visitas:'visitas', no_site:'viram o site', clicou_jogar:'tocaram em jogar', abriu_jogo:'abriram o jogo', comecou_partida:'começaram partida', terminou_partida:'terminaram partida', seg_site:'tempo médio no site', seg_jogo:'tempo médio no jogo', voltaram:'voltaram outro dia' };
let chave = '', aba = 'Resumo', vez = 0;

async function pergunta(sql) {
  let r; try { r = await fetch(URL_Q, { method:'POST', headers:{ Authorization:'Bearer ' + chave }, body:sql, cache:'no-store' }); }
  catch { throw new Error('Não consegui falar com o coletor. Confira a internet. Se esta página nunca funcionou, falta publicar o coletor novo.'); }
  if (r.status === 403) throw Object.assign(new Error('Senha errada.'), { senha:true });
  if (r.status === 429) throw new Error('Muitas tentativas. Espere 15 minutos e tente de novo.');
  if (!r.ok) throw new Error('O banco recusou a pergunta (' + r.status + ').');
  return r.json(); }
const opcoes = () => consultas({ dias:+$('dias').value, teste:$('teste').checked, semHugo:$('sem-hugo').checked });

const tempo = s => s == null ? '–' : s < 60 ? Math.round(s) + ' s' : Math.floor(s/60) + ' min ' + Math.round(s % 60) + ' s';
function numeros(pares) { const g = el('div', null, 'numeros'); for (const [nome, v] of pares) { const d = el('div'); d.append(el('b', v), el('span', nome, 'fraco')); g.append(d); } return g; }
function tabela(L) {
  if (!L.length) return el('p', 'Nada neste período.', 'fraco');
  const t = el('table'), cols = Object.keys(L[0]), cab = t.createTHead().insertRow(), barras = {};
  for (const c of cols) { cab.append(el('th', c.replace(/_/g, ' '))); if (/^(visitas|partidas|vezes)$/.test(c)) barras[c] = Math.max(1, ...L.map(x => +x[c] || 0)); }
  const corpo = t.createTBody();
  for (const x of L) { const tr = corpo.insertRow(); for (const c of cols) { const td = tr.insertCell(); td.textContent = x[c] ?? '–'; if (typeof x[c] === 'string') td.className = 'texto';
    if (barras[c]) { const p = Math.round(100*(+x[c] || 0)/barras[c]); td.style.background = `linear-gradient(to left, #5b4d1e ${p}%, transparent ${p}%)`; td.style.minWidth = '70px'; } } }
  const r = el('div', null, 'rola'); r.append(t); return r; }

async function ativos() { const v = vez; try { const [x] = await pergunta(opcoes().agora[1]); if (v !== vez) return;
    $('agora').replaceChildren(el('h2', 'Agora'), numeros([['ativos', x.ativos], ['no site', x.no_site], ['no jogo', x.no_jogo]]), el('p', 'Visitas que fizeram algo nos últimos 5 minutos (quem só está lendo parado pode não aparecer). Atualiza a cada minuto.', 'fraco'));
  } catch (e) { $('agora').replaceChildren(el('h2', 'Agora'), el('p', e.message, 'erro')); } }

async function carrega() {
  const v = ++vez, C = opcoes(), nomes = ABAS[aba], grade = el('div', null, 'grade');
  for (const b of $('abas').children) b.className = b.textContent === aba ? 'ativo' : '';
  const caixas = nomes.map(n => { const s = el('section', null, 'caixa'); s.append(el('h2', C[n][0]), el('p', 'Carregando…', 'fraco')); grade.append(s); return s; });
  $('conteudo').replaceChildren(grade); ativos();
  let i = 0;   // quatro perguntas por vez
  await Promise.all(Array.from({ length:4 }, async () => { while (i < nomes.length && v === vez) { const k = i++, n = nomes[k]; let corpo;
    try { const L = await pergunta(C[n][1]); corpo = n === 'resumo' ? numeros(Object.entries(NUMEROS).map(([c, nome]) => [nome, c.startsWith('seg') ? tempo(L[0][c]) : L[0][c] ?? 0])) : tabela(L); }
    catch (e) { corpo = el('p', e.message, 'erro'); }
    if (v === vez) caixas[k].lastChild.replaceWith(corpo); } }));
}

async function entra(k, lembrar) {
  chave = k; $('aviso').textContent = '';
  try { await pergunta('select 1'); } catch (e) { chave = ''; $('aviso').textContent = e.message; if (e.senha) poe(GUARDA, null); return; }
  if (lembrar) poe(GUARDA, k);
  $('senha').value = ''; $('entrar').hidden = true; $('painel').hidden = false; carrega(); }
$('entrar').onsubmit = e => { e.preventDefault(); entra($('senha').value.trim(), $('lembrar').checked); };
$('sair').onclick = () => { poe(GUARDA, null); chave = ''; vez++; $('conteudo').replaceChildren(); $('agora').replaceChildren(); $('painel').hidden = true; $('entrar').hidden = false; };
for (const nome of Object.keys(ABAS)) { const b = el('button', nome); b.type = 'button'; b.onclick = () => { aba = nome; carrega(); }; $('abas').append(b); }
for (const id of ['dias', 'sem-hugo', 'teste']) $(id).onchange = carrega;
$('atualizar').onclick = carrega;
setInterval(() => { if (chave && document.visibilityState === 'visible') ativos(); }, 60000);
{ const k = le(GUARDA); if (k) entra(k, false); }
