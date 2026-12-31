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

// nomes fáceis: o título de cada quadro, o nome de cada coluna e das palavras internas do jogo
const TITULO = { dias:'Visitas por dia', modos:'Partidas por modo', resumos:'Como as partidas terminaram, por modo', torres:'Torres mais usadas', melhorias:'Melhorias mais usadas', ondas:'Até que onda chegaram', funil:'Do abrir o jogo até a onda 5',
  origem:'De onde vieram', aparelho:'Celular ou computador', horas:'Em que hora do dia', volta:'Visitas de quem voltou (não são pessoas)', estados:'De que estado', cliques:'Botões mais tocados no site', rolagem:'Até onde desceram no site', secoes:'Partes do site mais vistas', videos:'Vídeos assistidos',
  comeco:'O primeiro minuto no jogo', tour:'Passo a passo de ensino', saidas:'Em que tela saíram (a última de cada visita)', caminhos:'Caminhos mais comuns no jogo', jornadas:'O que as últimas 20 visitas fizeram', fins:'Onde as partidas acabam', partidas:'Partidas por mapa', online:'Online: da procura à revanche', onlinefim:'Online: por que as partidas acabam', desafios:'Desafio por link',
  portorre:'Cada torre, em cada modo', pormonstro:'Monstros mandados', onlinemonstros:'Online: primeiro monstro e primeira torre', poderes:'Poderes usados', compras:'Compras com moedas do jogo', erros:'Erros no aparelho', carga:'Quanto o jogo demora para abrir', desistiu:'Desistiram esperando carregar', lento:'Jogo travando', posicao:'Celular em pé ou deitado', onlinerede:'Online: quedas de internet' };
const COLUNA = { de:'veio de', ap:'aparelho', nav:'navegador', uf:'estado', s:'visita', pct_jogou:'% que jogou', pct_de_quem_abriu:'% de quem abriu', pct_vitoria:'% de vitória', seg_jogo:'segundos no jogo', seg:'segundos', segundos_media:'segundos (média)', comecaram:'começaram', onda_media:'onda média', em_pe:'em pé', ficou_em_pe:'ficou em pé', em_pe_e_jogou:'em pé e jogou', deitado_e_jogou:'deitado e jogou', usou_o_botao:'usou o botão', o_que:'o quê', ate_onde_por_cento:'até quantos %', quando:'quando', botao:'botão', video:'vídeo', secao:'parte', melhoria:'melhoria', voltaram_e_jogaram:'voltaram e jogaram', primeira_origem:'primeira vez veio de', ate_25:'até 25%', ate_50:'até 50%', ate_75:'até 75%', ate_o_fim:'até o fim', media:'média', item:'item', clicou_jogar:'tocaram em jogar', voltaram:'visitas de volta', venceu_o_robo:'venceu o robô', jogaram:'jogaram (normal ou online)' };
const MODO = { off:'Normal', offline:'Normal', horda:'Horda', cerco:'Cerco', corrida:'Corrida', chefoes:'Chefões', dupla:'Dupla' };
const PALAVRA = { modo:MODO, contra:{ solo:'sozinho', pessoa:'contra pessoa', amigo:'com amigo', robo:'contra robô' }, resultado:{ venceu:'venceu', perdeu:'perdeu', empate:'empatou', anulada:'anulada', saiu:'saiu no meio' }, ap:{ android:'Android', iphone:'iPhone', ipad:'iPad', computador:'computador' }, onde:{ site:'site', jogo:'jogo' } };
const ABAS = {
  'Visão geral': ['dias', 'modos', 'resumos', 'torres', 'melhorias', 'ondas', 'funil', 'origem', 'aparelho'],
  'O que fizeram': ['cliques', 'rolagem', 'secoes', 'videos', 'comeco', 'tour', 'saidas', 'caminhos', 'jornadas', 'horas', 'volta', 'estados'],
  'Partidas': ['fins', 'partidas', 'online', 'onlinefim', 'desafios'],
  'Torres e monstros': ['portorre', 'pormonstro', 'onlinemonstros', 'poderes', 'compras'],
  'Problemas': ['erros', 'carga', 'desistiu', 'lento', 'posicao', 'onlinerede'],
};
const LARGOS = new Set(['dias', 'jornadas', 'portorre']);
let chave = '', aba = 'Visão geral', quem = 'outros', vez = 0;

async function pergunta(sql) {
  let r; try { r = await fetch(URL_Q, { method:'POST', headers:{ Authorization:'Bearer ' + chave }, body:sql, cache:'no-store' }); }
  catch { throw new Error('Não consegui falar com o coletor. Confira a internet. Se esta página nunca funcionou, falta publicar o coletor novo.'); }
  if (r.status === 403) throw Object.assign(new Error('Senha errada.'), { senha:true });
  if (r.status === 429) throw new Error('Muitas tentativas. Espere 15 minutos e tente de novo.');
  if (!r.ok) throw new Error('O banco recusou a pergunta (' + r.status + ').');
  return r.json(); }
const opcoes = () => consultas({ dias:+$('dias').value, teste:$('teste').checked, semHugo:quem === 'outros', soHugo:quem === 'eu' });
const NOTA = { outros:'Tudo o que foi contado, menos quem entrou pelo link ?de=hugo. Aparelho marcado como seu nem é contado.', eu:'Só quem entrou pelo link ?de=hugo. Aparelho marcado como seu não manda nada, então não aparece aqui.', todos:'Todas as visitas contadas, incluindo as do link ?de=hugo.' };

const tempo = s => s == null ? '–' : s < 90 ? Math.round(s) + ' s' : Math.round(s/60) + ' min';
const palavra = (col, v) => PALAVRA[col]?.[v] ?? v;
const vazio = () => el('p', 'Nada neste período.', 'fraco');
// só os primeiros aparecem; o resto abre com um botão, em vez de rolar escondido dentro da caixa
function comResto(pai, itens, limite, nome) {
  if (itens.length <= limite) return pai;
  const b = el('button', null, 'mais'), d = el('div'); let aberto = false; b.type = 'button';
  const poe = () => { itens.forEach((x, i) => { x.hidden = !aberto && i >= limite; }); b.textContent = aberto ? 'Mostrar só ' + limite : `Ver ${nome} (${itens.length})`; };
  b.onclick = () => { aberto = !aberto; poe(); }; poe(); d.append(pai, b); return d; }
function tabela(L) {
  if (!L.length) return vazio();
  const t = el('table'), cols = Object.keys(L[0]), cab = t.createTHead().insertRow(), barras = {}, nome = c => COLUNA[c] || c.replace(/_/g, ' ');
  if (cols.length >= 4) t.className = 'fichas';   // no celular, tabela de muitas colunas não cabe: cada linha vira uma ficha
  for (const c of cols) { cab.append(el('th', nome(c))); if (/^(visitas|partidas|vezes)$/.test(c)) barras[c] = Math.max(1, ...L.map(x => +x[c] || 0)); }
  const corpo = t.createTBody();
  for (const x of L) { const tr = corpo.insertRow(); for (const c of cols) { const td = tr.insertCell(); td.textContent = palavra(c, x[c]) ?? '–'; td.dataset.r = nome(c); if (typeof x[c] === 'string') td.className = 'texto';
    if (barras[c]) { const p = Math.round(100*(+x[c] || 0)/barras[c]); td.style.background = `linear-gradient(to left, #2c4d66 ${p}%, transparent ${p}%)`; td.style.minWidth = '70px'; } } }
  const r = el('div', null, 'rola'); r.append(t); const tudo = comResto(r, [...corpo.rows], t.className && matchMedia('(max-width:640px)').matches ? 5 : 12, 'todas as linhas'); tudo.dataset.cols = cols.length; return tudo; }

// gráficos feitos com caixas, sem biblioteca
const AZUL = '#3f9bd9', AMARELO = '#ffd23f', LARANJA = '#e07b39';
const barra = (cor, p) => { const i = el('i'); i.style.background = cor; i.style.width = p + '%'; return i; };
function legenda(pares) { const d = el('div', null, 'legenda'); for (const [nome, cor] of pares) { const s = el('span'), i = el('i'); i.style.background = cor; s.append(i, nome); d.append(s); } return d; }
function deitadas(itens, cheio) {   // [{ nome, partes:[[valor, cor, dica]], texto, dentro, forte }]
  if (!itens.length) return vazio();
  const g = el('div', null, 'barras'), max = Math.max(1, ...itens.map(x => x.partes.reduce((a, p) => a + p[0], 0)));
  for (const x of itens) { const t = el('div', null, 'trilho'), base = cheio ? Math.max(1, x.partes.reduce((a, p) => a + p[0], 0)) : max;
    for (const [v, cor, dica] of x.partes) if (v) { const b = barra(cor, 100*v/base); b.title = dica || v; if (x.dentro) b.dataset.v = v; t.append(b); } g.append(el('span', x.nome, 'nome'), t, el('span', x.texto, x.forte ? 'forte' : '')); }
  return g; }
// número dentro da barra: só fica escrito se couber inteiro. Cortado ("79" virando "7") engana
function encaixa(raiz = document) { for (const b of raiz.querySelectorAll('.trilho i[data-v]')) { b.textContent = b.dataset.v; if (b.scrollWidth > b.clientWidth) b.textContent = ''; } }
addEventListener('resize', () => encaixa());
function emPe(itens, cores) {   // colunas: [{ rotulo, valores:[..], dica }]
  if (!itens.length) return vazio();
  const g = el('div', null, itens.length > 40 ? 'colunas muitas' : 'colunas'), max = Math.max(1, ...itens.flatMap(x => x.valores)), cada = Math.ceil(itens.length/8), poucos = itens.length <= 10;
  itens.forEach((x, i) => { const c = el('div', null, 'col'), par = el('div', null, 'par'); c.title = x.dica;
    x.valores.forEach((v, k) => { const b = el('i'); b.style.background = cores[k]; b.style.height = (v ? Math.max(1.5, 100*v/max) : 0) + '%'; if (poucos && v) b.append(el('b', v)); par.append(b); });
    c.append(par, el('span', (itens.length - 1 - i) % cada ? '' : x.rotulo)); g.append(c); });
  return poucos ? g : junta(g, el('p', 'A coluna mais alta vale ' + max + '.', 'fraco')); }
const junta = (...e) => { const d = el('div'); d.append(...e); return d; };
const soma = (L, chave, campo) => { const m = new Map(); for (const x of L) m.set(chave(x), (m.get(chave(x)) || 0) + (+x[campo] || 0)); return m; };
const lista = (L, nome, campo, cor = AZUL) => deitadas(L.slice(0, 12).map(x => ({ nome:x[nome] ?? '–', partes:[[+x[campo] || 0, cor]], texto:x[campo] ?? 0 })));

const GRAFICO = {
  dias(L) { if (!L.length) return vazio(); const por = new Map(L.map(x => [x.dia, x])), todos = [], dm = d => d.slice(8) + '/' + d.slice(5, 7);   // dia sem visita aparece como zero
    for (let t = Date.parse(L[0].dia), fim = Date.parse(L.at(-1).dia); t <= fim; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10), x = por.get(d) || { visitas:0, jogaram:0 }; todos.push({ d, t, v:x.visitas, j:x.jogaram }); }
    // até 31 dias, uma coluna por dia; até 4 meses, por semana; mais que isso, por mês. Sempre o período inteiro, nunca um pedaço dele
    const modo = todos.length > 120 ? 'mes' : todos.length > 31 ? 'semana' : 'dia', g = new Map();
    for (const x of todos) { const seg = new Date(x.t - ((new Date(x.t).getUTCDay() + 6) % 7)*864e5).toISOString().slice(0, 10), k = modo === 'mes' ? x.d.slice(0, 7) : modo === 'semana' ? seg : x.d, o = g.get(k) || { rotulo:modo === 'mes' ? x.d.slice(5, 7) + '/' + x.d.slice(2, 4) : dm(k), v:0, j:0 }; o.v += x.v; o.j += x.j; g.set(k, o); }
    const nota = { dia:'', semana:'Cada coluna é uma semana (o dia escrito é a segunda-feira).', mes:'Cada coluna é um mês.' }[modo], oQue = { dia:'', semana:'semana de ', mes:'' }[modo];
    return junta(legenda([['visitas', AZUL], ['jogaram (normal ou online)', AMARELO]]), emPe([...g.values()].map(o => ({ rotulo:o.rotulo, valores:[o.v, o.j], dica:`${oQue}${o.rotulo}: ${o.v} visitas, ${o.j} jogaram` })), [AZUL, AMARELO]), ...(nota ? [el('p', nota, 'fraco')] : [])); },
  modos(L) { return deitadas([...soma(L, x => MODO[x.modo] || x.modo, 'comecaram')].filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, partes:[[v, AZUL]], texto:v }))); },
  resumos(L) { if (!L.length) return vazio();
    const nomeM = x => MODO[x.modo] || x.modo, duas = x => x.modo !== 'off' && (x.contra === 'pessoa' || x.contra === 'amigo'), modos = [...new Set(L.map(nomeM))];
    const linhas = modos.map(m => { const n = (dois, ...r) => L.filter(x => nomeM(x) === m && duas(x) === dois && r.includes(x.resultado)).reduce((a, x) => a + x.partidas, 0);
      // entre duas pessoas cada lado manda o seu resultado: um "venceu" e um "perdeu" (ou "saiu") são a mesma partida
      const partes = [['venceu', n(false, 'venceu'), AZUL], ['perdeu', n(false, 'perdeu'), LARANJA], ['saiu no meio', n(false, 'saiu'), '#6d6878'], ['entre duas pessoas: teve vencedor', Math.max(n(true, 'venceu'), n(true, 'perdeu') + n(true, 'saiu')), '#a98be0'], ['empate ou anulada', n(false, 'empate', 'anulada') + Math.ceil(n(true, 'empate', 'anulada')/2), '#c9c4d1']];
      return { nome:m, partes:partes.map(([nome, v, cor]) => [v, cor, `${nome}: ${v}`]), dentro:true, texto:partes.reduce((a, p) => a + p[1], 0) }; }).sort((a, b) => b.texto - a.texto);
    return junta(legenda([['venceu', AZUL], ['perdeu', LARANJA], ['saiu no meio', '#6d6878'], ['entre duas pessoas: teve vencedor', '#a98be0'], ['empate ou anulada', '#c9c4d1']]), deitadas(linhas, true),
      el('p', 'Cada barra é o total do modo (o número à direita). Só entram partidas que mandaram o resumo, por isso o total pode ser menor que o de “Partidas por modo”.', 'fraco')); },
  torres:L => lista(L, 'torre', 'vezes'),
  melhorias:L => lista(L, 'melhoria', 'vezes'),
  ondas(L) { const com = L.filter(x => x.onda != null); if (!com.length) return vazio(); const por = new Map(com.map(x => [x.onda, x.visitas])), max = Math.min(100, Math.max(...com.map(x => x.onda)));
    return junta(legenda([['visitas, pela onda mais longe que cada uma chegou', AZUL]]), emPe(Array.from({ length:max }, (_, i) => ({ rotulo:i + 1, valores:[por.get(i + 1) || 0], dica:`onda ${i + 1}: ${por.get(i + 1) || 0} visitas` })), [AZUL])); },
  funil(L) { const base = +L[0]?.visitas || 0; if (!base) return vazio(); const perdas = L.map((x, i) => i ? L[i - 1].visitas - x.visitas : 0), pior = Math.max(...perdas);
    const g = deitadas(L.map((x, i) => ({ nome:x.passo.replace(/^\d+ /, ''), partes:[[+x.visitas || 0, AZUL]], forte:pior > 0 && perdas[i] === pior, texto:`${x.visitas} · ${Math.round(100*x.visitas/base)}%` + (perdas[i] ? ` · −${perdas[i]}` : '') }))); g.classList.add('empilha');
    return junta(g, el('p', 'Base: as visitas que abriram o jogo. Cada passo só conta quem fez todos os anteriores, então o número só diminui. O número depois do − é quantas pararam ali; em amarelo, a maior perda. Quem só jogou online não tem onda.', 'fraco')); },
  // as últimas visitas, uma ficha cada: cabe no celular, sem tabela
  jornadas(L) { if (!L.length) return vazio(); const d = el('div', null, 'visitas'), fichas = L.map(x => { const c = el('div', null, 'visita'), passos = String(x.caminho || '').split(' > ').filter(Boolean), LIM = 12;
      c.append(el('b', [x.quando, 'veio de ' + (x.de ?? '–'), palavra('ap', x.ap) ?? '–', 'ficou ' + tempo(x.segundos), passos.length + ' passos'].join(' · ')), el('p', passos.slice(0, LIM).join(' → ')));
      if (passos.length > LIM) { const det = el('details'); det.append(el('summary', `e mais ${passos.length - LIM} passos`), el('p', passos.slice(LIM).join(' → '))); c.append(det); }
      return c; });
    d.append(...fichas); return comResto(d, fichas, 6, 'as 20 últimas visitas'); },
  origem:L => lista(L, 'de', 'visitas'),
  aparelho:L => deitadas([...soma(L, x => palavra('ap', x.ap) || '–', 'visitas')].map(([nome, v]) => ({ nome, partes:[[v, AZUL]], texto:v }))),
};

// os números grandes do topo; "agora" se renova sozinho
function cartoes(pares) { $('topo').replaceChildren(...pares.map(([nome, v, vivo]) => { const d = el('div', null, vivo ? 'vivo' : ''); d.append(el('b', v), el('span', nome, 'fraco')); return d; })); }
let ultimo = { r:null, a:null };
function topo() { const { r, a } = ultimo, v = (o, c) => o ? o[c] ?? 0 : '…';
  cartoes([['jogando agora (últimos 5 min)', v(a, 'no_jogo'), true], ['no site agora', v(a, 'no_site'), true], ['visitas', v(r, 'visitas')], ['visitas que jogaram (normal ou online)', v(r, 'comecou_partida')], ['tempo típico no jogo (metade ficou menos)', r ? tempo(r.seg_jogo) : '…'], ['vezes que alguém voltou (visitas, não pessoas)', v(r, 'voltaram')]]); }
async function ativos() { const v = vez; try { const [x] = await pergunta(opcoes().agora[1]); if (v === vez) { ultimo.a = x; topo(); } } catch {} }

async function carrega() {
  const v = ++vez, C = opcoes(), nomes = ABAS[aba], grade = el('div', null, 'grade');
  for (const b of $('abas').children) b.className = b.textContent === aba ? 'ativo' : '';
  for (const b of $('quem').children) b.className = b.dataset.q === quem ? 'ativo' : '';
  $('quem-nota').textContent = NOTA[quem]; ultimo = { r:null, a:null }; topo();
  const caixas = nomes.map(n => { const s = el('section', null, LARGOS.has(n) ? 'caixa larga' : 'caixa'); s.append(el('h2', TITULO[n] || C[n][0]), el('p', 'Carregando…', 'fraco')); grade.append(s); return s; });
  $('conteudo').replaceChildren(grade); ativos();
  pergunta(C.resumo[1]).then(([x]) => { if (v === vez) { ultimo.r = x; topo(); } }).catch(e => { if (v === vez) cartoes([[e.message, '–']]); });
  let i = 0;   // quatro perguntas por vez
  await Promise.all(Array.from({ length:4 }, async () => { while (i < nomes.length && v === vez) { const k = i++, n = nomes[k]; let corpo;
    try { corpo = (GRAFICO[n] || tabela)(await pergunta(C[n][1])); }
    catch (e) { corpo = el('p', e.message, 'erro'); }
    if (v === vez) { caixas[k].lastChild.replaceWith(corpo); if (+corpo.dataset?.cols >= 7) caixas[k].classList.add('larga'); encaixa(caixas[k]); } } }));
}

async function entra(k, lembrar) {
  chave = k; $('aviso').textContent = '';
  try { await pergunta('select 1'); } catch (e) { chave = ''; $('aviso').textContent = e.message; if (e.senha) poe(GUARDA, null); return; }
  if (lembrar) poe(GUARDA, k);
  $('senha').value = ''; $('entrar').hidden = true; $('painel').hidden = false; carrega(); }
$('entrar').onsubmit = e => { e.preventDefault(); entra($('senha').value.trim(), $('lembrar').checked); };
$('sair').onclick = () => { poe(GUARDA, null); chave = ''; vez++; $('conteudo').replaceChildren(); $('topo').replaceChildren(); $('painel').hidden = true; $('entrar').hidden = false; };
for (const nome of Object.keys(ABAS)) { const b = el('button', nome); b.type = 'button'; b.onclick = () => { aba = nome; carrega(); }; $('abas').append(b); }
for (const id of ['dias', 'teste']) $(id).onchange = carrega;
for (const b of $('quem').children) b.onclick = () => { quem = b.dataset.q; carrega(); };
$('atualizar').onclick = carrega;
setInterval(() => { if (chave && document.visibilityState === 'visible') ativos(); }, 60000);
{ const k = le(GUARDA); if (k) entra(k, false); }
