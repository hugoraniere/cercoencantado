// Página /dashboard: os números do site e do jogo, direto do coletor (POST /q). A senha é a chave de leitura digitada na hora;
// só fica guardada se a pessoa marcar "lembrar". Tudo o que vem do banco entra como texto (textContent): veio do aparelho de desconhecidos.
import { consultas, DESDE } from './consultas.mjs';
import { monta, nome as nomeDe, tempo, NOME } from './blocos.mjs';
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

// nomes fáceis: o título de cada quadro dos detalhes, o nome de cada coluna e das palavras internas do jogo (o dicionário é um só: blocos.mjs)
const TITULO = { dias:'Visitas por dia', modos:'Partidas começadas, por modo', resumos:'Como as partidas terminaram, por modo', torres:'Torres mais construídas', ondas:'Até que onda cada visita chegou',
  origem:'De onde vieram, com o tempo típico', aparelho:'Celular ou computador', horas:'Em que hora do dia', volta:'Visitas de quem voltou (não são pessoas)', estados:'De que estado', cliques:'Botões mais tocados no site', rolagem:'Até onde desceram no site', secoes:'Partes do site mais vistas', videos:'Vídeos assistidos',
  comeco:'O primeiro minuto no jogo', tour:'Passo a passo de ensino', saidas:'Última tela antes de sair', jornadas:'O que as últimas 20 visitas fizeram', fins:'Onde as partidas acabam', partidas:'Partidas por mapa', online:'Online: da procura à revanche', onlinefim:'Online: por que as partidas acabam', desafios:'Desafio por link',
  portorre:'Cada torre, em cada modo', pormonstro:'Monstros mandados', poderes:'Poderes usados', compras:'Compras com moedas do jogo', erros:'Erros no aparelho', carga:'Quanto o jogo demora para abrir', desistiu:'Desistiram esperando carregar', lento:'Jogo travando', posicao:'Celular em pé ou deitado', onlinerede:'Online: quedas de internet', primeiras:'O que trouxe cada um na primeira vez' };
const COLUNA = { de:'veio de', ap:'aparelho', nav:'navegador', uf:'estado', s:'visita', pct_jogou:'% que jogou', pct_de_quem_abriu:'% de quem abriu', pct_vitoria:'% de vitória', seg_jogo:'segundos no jogo', seg:'segundos', segundos_media:'segundos (média)', comecaram:'começaram', onda_media:'onda média', em_pe:'em pé', ficou_em_pe:'ficou em pé', em_pe_e_jogou:'em pé e jogou', deitado_e_jogou:'deitado e jogou', usou_o_botao:'usou o botão', o_que:'o quê', ate_onde_por_cento:'até quantos %', quando:'quando', botao:'botão', video:'vídeo', secao:'parte', melhoria:'melhoria', voltaram_e_jogaram:'voltaram e jogaram', primeira_origem:'primeira vez veio de', ate_25:'até 25%', ate_50:'até 50%', ate_75:'até 75%', ate_o_fim:'até o fim', media:'média', item:'item', clicou_jogar:'tocaram em jogar', voltaram:'visitas de volta', venceu_o_robo:'venceu o robô', jogaram:'jogaram (sozinho ou online)', tipico:'segundos (típico)', acima_de_8s:'mais de 8 s', quadros:'quadros por segundo' };
const TIPO = { modo:'modo', contra:'contra', resultado:'resultado', ap:'ap', onde:'onde', de:'de', primeira_origem:'de', torre:'torre' };   // coluna -> que parte do dicionário traduz o valor
const ABAS = {
  'Últimas visitas': ['jornadas'],
  'Site': ['cliques', 'rolagem', 'secoes', 'videos', 'origem', 'primeiras', 'aparelho', 'horas', 'estados'],
  'Começo do jogo': ['comeco', 'tour', 'posicao', 'saidas', 'ondas', 'volta'],
  'Partidas': ['modos', 'resumos', 'fins', 'partidas', 'online', 'onlinefim', 'desafios'],
  'Torres e monstros': ['torres', 'portorre', 'pormonstro', 'poderes', 'compras'],
  'Problemas': ['erros', 'carga', 'desistiu', 'lento', 'onlinerede'],
};
const LARGOS = new Set(['jornadas', 'portorre']);
let chave = '', aba = '', quem = 'outros', vez = 0;
// no computador de teste (banco falso com datas antigas) dá para dizer desde quando as medidas novas valem: ?desde=AAAA-MM-DD
const DATA = LOCAL && /^\d{4}-\d\d-\d\d$/.test(new URLSearchParams(location.search).get('desde') || '') ? new URLSearchParams(location.search).get('desde') : '', VALE = DATA ? { resumo:DATA, marca:DATA, marcaInteira:DATA } : DESDE;

// as respostas ficam guardadas por um minuto: trocar de aba e voltar não pergunta de novo ao banco. "Atualizar" esvazia
const guardado = new Map();
function pergunta(sql, fresca) { const g = guardado.get(sql); if (g && !fresca && Date.now() - g.t < 60000) return g.p;
  const p = busca(sql); guardado.set(sql, { t:Date.now(), p }); p.catch(() => guardado.delete(sql)); return p; }
async function busca(sql) {
  let r; try { r = await fetch(URL_Q, { method:'POST', headers:{ Authorization:'Bearer ' + chave }, body:sql, cache:'no-store' }); }
  catch { throw new Error('Não consegui falar com o coletor. Confira a internet.'); }
  if (r.status === 403) throw Object.assign(new Error('Senha errada.'), { senha:true });
  if (r.status === 429) throw new Error('Muitas perguntas seguidas. Espere um pouco e toque em Atualizar.');
  if (!r.ok) throw new Error('O banco recusou a pergunta (' + r.status + ').');
  return r.json(); }
const opcoes = (mais = {}) => consultas({ dias:+$('dias').value, teste:$('teste').checked, semHugo:quem === 'outros', semRobo:quem === 'outros', soHugo:quem === 'eu', desde:VALE, ...mais });

const palavra = (col, v) => col === 'tela' && typeof v === 'string' ? v.replace(/^\S+/, t => NOME.tela[t] || t) : TIPO[col] && v != null ? nomeDe(TIPO[col], v) : v;
const vazio = (t = 'Nada neste período.') => el('p', t, 'fraco');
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
const AZUL = '#3f9bd9', AMARELO = '#ffd23f', LARANJA = '#e07b39', CINZA = '#8b8597', LILAS = '#a98be0', CLARO = '#c9c4d1';
const barra = (cor, p) => { const i = el('i'); i.style.background = cor; i.style.width = p + '%'; return i; };
function legenda(pares) { const d = el('div', null, 'legenda'); for (const [nome, cor] of pares) { const s = el('span'), i = el('i'); i.style.background = cor; s.append(i, nome); d.append(s); } return d; }
function deitadas(itens, cheio, prova) {   // [{ nome, partes:[[valor, cor, dica]], texto, dentro, forte, sub }]
  if (!itens.length) return vazio();
  const g = el('div', null, 'barras'), max = Math.max(1, ...itens.map(x => x.partes.reduce((a, p) => a + p[0], 0)));
  itens.forEach((x, k) => { const t = el('div', null, 'trilho'), base = cheio ? Math.max(1, x.partes.reduce((a, p) => a + p[0], 0)) : max, txt = el('span', x.texto, x.forte ? 'forte' : '');
    for (const [v, cor, dica] of x.partes) if (v) { const b = barra(cor, 100*v/base); b.title = dica || v; if (x.dentro) b.dataset.v = v; t.append(b); }
    if (prova) txt.dataset.prova = `${prova}.${k}`; g.append(el('span', x.nome, 'nome'), t, txt); if (x.sub) g.append(el('span', x.sub, 'sub fraco')); });
  return g; }
// número dentro da barra: só fica escrito se couber inteiro. Cortado ("79" virando "7") engana
function encaixa(raiz = document) { for (const b of raiz.querySelectorAll('.trilho i[data-v]')) { b.textContent = b.dataset.v; if (b.scrollWidth > b.clientWidth) b.textContent = ''; } }
addEventListener('resize', () => encaixa());
function emPe(itens, cores, pilha) {   // colunas: [{ rotulo, valores:[..], dica }]. pilha: os valores de cada coluna vão um em cima do outro
  if (!itens.length) return vazio();
  const g = el('div', null, itens.length > 40 ? 'colunas muitas' : 'colunas'), alto = x => pilha ? x.valores.reduce((a, v) => a + v, 0) : Math.max(...x.valores), max = Math.max(1, ...itens.map(alto)), cada = Math.ceil(itens.length/8), poucos = itens.length <= (pilha ? 16 : 10);
  itens.forEach((x, i) => { const c = el('div', null, 'col'), par = el('div', null, pilha ? 'par pilha' : 'par'); c.title = x.dica;
    if (pilha) { const tudo = el('div', null, 'torre'); tudo.style.height = (alto(x) ? Math.max(1.5, 100*alto(x)/max) : 0) + '%'; x.valores.forEach((v, k) => { if (!v) return; const b = el('i'); b.style.background = cores[k]; b.style.flex = v + ' 0 0'; tudo.append(b); }); if (poucos && alto(x)) tudo.append(el('b', alto(x))); par.append(tudo); }
    else x.valores.forEach((v, k) => { const b = el('i'); b.style.background = cores[k]; b.style.height = (v ? Math.max(1.5, 100*v/max) : 0) + '%'; if (poucos && v) b.append(el('b', v)); par.append(b); });
    c.append(par, el('span', (itens.length - 1 - i) % cada ? '' : x.rotulo)); g.append(c); });
  return poucos ? g : junta(g, el('p', 'A coluna mais alta vale ' + max + '.', 'fraco')); }
const junta = (...e) => { const d = el('div'); d.append(...e.filter(Boolean)); return d; };
const soma = (L, chave, campo) => { const m = new Map(); for (const x of L) m.set(chave(x), (m.get(chave(x)) || 0) + (+x[campo] || 0)); return m; };
const lista = (L, nome, campo, cor = AZUL) => deitadas(L.slice(0, 12).map(x => ({ nome:palavra(nome, x[nome]) ?? '–', partes:[[+x[campo] || 0, cor]], texto:x[campo] ?? 0 })));
// dia a dia do período inteiro (dia sem visita aparece como zero). Até 31 dias, uma coluna por dia; até 4 meses, por semana; mais que isso, por mês
function porDia(L, ini, fim) { const por = new Map(L.map(x => [x.dia, x])), todos = [], dm = d => d.slice(8) + '/' + d.slice(5, 7);
  for (let t = Date.parse(ini), f = Date.parse(fim); t <= f; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10), x = por.get(d) || { visitas:0, jogaram:0 }; todos.push({ d, t, v:x.visitas, j:x.jogaram }); }
  const modo = todos.length > 120 ? 'mes' : todos.length > 31 ? 'semana' : 'dia', g = new Map();
  for (const x of todos) { const seg = new Date(x.t - ((new Date(x.t).getUTCDay() + 6) % 7)*864e5).toISOString().slice(0, 10), k = modo === 'mes' ? x.d.slice(0, 7) : modo === 'semana' ? seg : x.d, o = g.get(k) || { rotulo:modo === 'mes' ? x.d.slice(5, 7) + '/' + x.d.slice(2, 4) : dm(k), v:0, j:0 }; o.v += x.v; o.j += x.j; g.set(k, o); }
  const nota = { dia:'', semana:'Cada coluna é uma semana (o dia escrito é a segunda-feira).', mes:'Cada coluna é um mês.' }[modo], oQue = { dia:'', semana:'semana de ', mes:'' }[modo];
  return junta(legenda([['vezes que abriram', AZUL], ['jogaram', AMARELO]]), emPe([...g.values()].map(o => ({ rotulo:o.rotulo, valores:[o.v, o.j], dica:`${oQue}${o.rotulo}: ${o.v} vezes que abriram, ${o.j} jogaram` })), [AZUL, AMARELO]), nota && el('p', nota, 'fraco')); }

// ---- a página principal: uma pergunta por bloco ----
const PEDIDOS = { geral:1, pordia:0, origens:1, funil:1, voltam:1, modoprende:1, ondafim:1, torresuso:1, erros:0, carga:0, saude:0 };   // 1: também do período anterior, para comparar
const PRECISA = { gente:['geral', 'pordia'], origem:['geral', 'origens'], funil:['geral', 'funil'], voltam:['geral', 'voltam'], modo:['geral', 'modoprende'], onda:['geral', 'ondafim'], torres:['geral', 'torresuso'], quebrou:['geral', 'erros', 'carga'], confiar:['saude'] };
const ORDEM = ['gente', 'origem', 'funil', 'voltam', 'modo', 'onda', 'torres', 'quebrou', 'confiar'];
const linhas = (b, L) => { const d = el('dl', null, 'linhas'); for (const [n, v, k] of L) { const r = el('div'), dd = el('dd', v); dd.dataset.prova = `${b}.${k}`; r.append(el('dt', n), dd); d.append(r); } return d; };
const DESENHO = {
  gente:(x, B) => junta(linhas('gente', x.linhas), porDia(x.dias, B.confiar.ini, B.hoje)),
  origem:x => { const g = deitadas(x.barras.map(o => ({ nome:o.nome, partes:[[o.jogaram, AMARELO, 'jogaram: ' + o.jogaram], [o.visitas - o.jogaram, AZUL, 'não jogaram: ' + (o.visitas - o.jogaram)]], texto:o.texto, sub:o.antes == null ? '' : `no período anterior: ${o.antes}` })), false, 'origem.barra'); g.classList?.add('sempre'); return x.barras.length ? junta(legenda([['jogaram', AMARELO], ['só visitaram', AZUL]]), g) : g; },
  funil:x => { const g = deitadas(x.passos.map(p => ({ nome:p.nome, partes:[[p.visitas, AZUL]], texto:p.texto, forte:p.pior })), false, 'funil.passo'); g.classList?.add('empilha'); return g; },
  voltam:x => x.vazio ? null : junta(deitadas(x.barras.map(o => ({ nome:o.nome, partes:[[o.v, AZUL]], texto:String(o.v) })), false, 'voltam.barra'), linhas('voltam', x.linhas)),
  modo:x => { if (x.vazio) return null; const g = deitadas(x.modos.map(m => ({ nome:m.nome, dentro:true, texto:m.texto, sub:m.depois, partes:[[m.venceu, AZUL, 'venceu: ' + m.venceu], [m.perdeu, LARANJA, 'perdeu: ' + m.perdeu], [m.largou, CINZA, 'largou: ' + m.largou], [m.entre2, LILAS, 'entre duas pessoas, até o fim: ' + m.entre2], [m.outro, CLARO, 'empate ou anulada: ' + m.outro]] })), true, 'modo.barra'); g.classList.add('sempre');
    return junta(legenda([['venceu', AZUL], ['perdeu', LARANJA], ['largou', CINZA], ['entre duas pessoas, até o fim', LILAS], ['empate ou anulada', CLARO]]), g); },
  onda:x => { if (x.vazio) return null; const max = Math.max(...x.ondas.map(o => o.onda)), larg = Math.ceil(max/40), por = new Map();   // mais de 40 ondas: junta de N em N, para caber
    for (const o of x.ondas) { const k = Math.floor((o.onda - 1)/larg), g = por.get(k) || [0, 0, 0]; g[0] += o.perdeu; g[1] += o.largou; g[2] += o.venceu; por.set(k, g); }
    const itens = Array.from({ length:Math.ceil(max/larg) }, (_, k) => { const v = por.get(k) || [0, 0, 0], r = larg === 1 ? String(k + 1) : `${k*larg + 1}–${(k + 1)*larg}`; return { rotulo:r, valores:v, dica:`onda ${r}: ${v[0]} perderam, ${v[1]} largaram, ${v[2]} venceram` }; });
    return junta(legenda([['perdeu', LARANJA], ['largou', CINZA], ['venceu', AZUL]]), emPe(itens, [LARANJA, CINZA, AZUL], true), el('p', larg === 1 ? 'Embaixo, o número da onda.' : `Embaixo, a onda (de ${larg} em ${larg}).`, 'fraco'), linhas('onda', x.linhas)); },
  torres:x => { if (x.vazio) return null; const t = el('table', null, 'curta'), cab = t.createTHead().insertRow(); for (const c of ['torre', 'entrou em', 'onda típica com ela', 'sem ela']) cab.append(el('th', c));
    const corpo = t.createTBody(); x.torres.forEach((o, k) => { const tr = corpo.insertRow(); [o.nome, o.texto, o.com, o.sem].forEach((v, i) => { const td = tr.insertCell(); td.textContent = v; if (i === 1) td.dataset.prova = `torres.linha.${k}`; if (i > 1 && v === 'poucos dados') td.className = 'fraco'; }); });
    return comResto(t, [...corpo.rows], 8, 'todas as torres'); },
  quebrou:x => junta(x.erros.length ? deitadas(x.erros.map(e => ({ nome:e.nome, partes:[[e.visitas, LARANJA]], texto:`${e.visitas} ${e.visitas === 1 ? 'visita' : 'visitas'}` })), false, 'quebrou.erro') : vazio('Nenhum erro avisado neste período.'), linhas('quebrou', x.linhas)),
  confiar:x => { const t = el('table', null, 'curta'), corpo = t.createTBody(); for (const d of x.datas) { const tr = corpo.insertRow(); tr.insertCell().textContent = (d.ok ? '✓ ' : '⚠ ') + d.o; tr.insertCell().textContent = d.de; if (!d.ok) tr.className = 'atencao'; }
    return junta(linhas('confiar', x.linhas), el('h3', 'A partir de quando cada número vale'), t, el('p', 'O ⚠ marca o que não vale para o período inteiro que está escolhido.', 'fraco')); },
};
function bloco(k, B, erro) { const x = B[k], s = el('section', null, 'caixa bloco b-' + k), h = el('h2', x.pergunta); s.append(h);
  if (erro) { s.append(el('p', erro, 'erro')); return s; }
  if (x.alerta) { const a = el('p', '⚠ ' + x.alerta, 'alerta'); a.dataset.prova = k + '.alerta'; s.append(a); }
  const n = el('p', null, 'num'), b = el('b', x.numero), r = el('span', x.rotulo); b.dataset.prova = k + '.numero'; r.dataset.prova = k + '.rotulo'; n.append(b, ' ', r); s.append(n);
  if (x.comp) { const c = el('p', x.comp, 'comp'); c.dataset.prova = k + '.comp'; s.append(c); }
  const d = DESENHO[k](x, B); if (d) s.append(d);
  s.append(el('p', x.frase, 'fraco frase')); return s; }

let agoraR = null;
function linhaAgora() { $('agora').textContent = agoraR ? `agora: ${agoraR.no_jogo ?? 0} no jogo · ${agoraR.no_site ?? 0} no site (últimos 5 minutos)` : ''; }
async function ativos() { const v = vez; try { const [x] = await pergunta(opcoes().agora[1], true); if (v === vez) { agoraR = x; linhaAgora(); } } catch {} }

async function carrega() {
  const v = ++vez, C = opcoes(), C0 = opcoes({ anterior:true }), fila = [], R = { quem }, falha = {};
  for (const b of $('quem').children) b.className = b.dataset.q === quem ? 'ativo' : '';
  for (const [k, antes] of Object.entries(PEDIDOS)) { fila.push([k, C[k][1]]); if (antes) fila.push([k + '0', C0[k][1]]); }
  $('aviso-dados').hidden = true; $('blocos').replaceChildren(...ORDEM.map(() => { const s = el('section', null, 'caixa bloco'); s.append(el('p', 'Carregando…', 'fraco')); return s; })); agoraR = null; linhaAgora(); ativos();
  let i = 0;   // quatro perguntas por vez
  await Promise.all(Array.from({ length:4 }, async () => { while (i < fila.length && v === vez) { const [k, sql] = fila[i++]; try { R[k] = await pergunta(sql); } catch (e) { falha[k.replace(/0$/, '')] = e.message; } } }));
  if (v !== vez) return;
  const B = monta(R, { dias:+$('dias').value, desde:VALE }); B.hoje = R.saude?.[0]?.hoje || new Date(Date.now() - 3*36e5).toISOString().slice(0, 10);
  const av = $('aviso-dados'); av.hidden = false; av.className = 'caixa aviso' + (B.aviso.pouco ? ' pouco' : ''); av.textContent = falha.geral || falha.saude ? (falha.geral || falha.saude) : (B.aviso.pouco ? '⚠ ' : '') + B.aviso.texto; av.dataset.prova = 'aviso';
  $('blocos').replaceChildren(...ORDEM.map(k => bloco(k, B, PRECISA[k].map(p => falha[p]).find(Boolean)))); encaixa($('blocos')); $('blocos').dataset.pronto = v;
  if (aba) detalhes();
}
// os detalhes: tudo o que não responde uma das perguntas da página fica aqui, e só é pedido ao banco quando alguém abre
async function detalhes() {
  const v = vez, C = opcoes(), nomes = ABAS[aba], grade = el('div', null, 'grade');
  for (const b of $('abas').children) b.className = b.textContent === aba ? 'ativo' : '';
  const caixas = nomes.map(n => { const s = el('section', null, LARGOS.has(n) ? 'caixa larga' : 'caixa'); s.append(el('h2', TITULO[n] || C[n][0]), el('p', 'Carregando…', 'fraco')); grade.append(s); return s; });
  $('conteudo').replaceChildren(grade); $('detalhes').hidden = false;
  let i = 0;
  await Promise.all(Array.from({ length:4 }, async () => { while (i < nomes.length && v === vez) { const k = i++, n = nomes[k]; let corpo;
    try { corpo = (GRAFICO[n] || tabela)(await pergunta(C[n][1])); }
    catch (e) { corpo = el('p', e.message, 'erro'); }
    if (v === vez) { caixas[k].lastChild.replaceWith(corpo); if (+corpo.dataset?.cols >= 7) caixas[k].classList.add('larga'); encaixa(caixas[k]); } } }));
}
const GRAFICO = {
  modos:L => deitadas([...soma(L, x => nomeDe('modo', x.modo), 'comecaram')].filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, partes:[[v, AZUL]], texto:v }))),
  torres:L => lista(L, 'torre', 'vezes'),
  ondas(L) { const com = L.filter(x => x.onda != null); if (!com.length) return vazio(); const por = new Map(com.map(x => [x.onda, x.visitas])), max = Math.min(100, Math.max(...com.map(x => x.onda)));
    return junta(legenda([['visitas, pela onda mais longe que cada uma chegou', AZUL]]), emPe(Array.from({ length:max }, (_, i) => ({ rotulo:i + 1, valores:[por.get(i + 1) || 0], dica:`onda ${i + 1}: ${por.get(i + 1) || 0} visitas` })), [AZUL])); },
  // as últimas visitas, uma ficha cada: cabe no celular, sem tabela
  jornadas(L) { if (!L.length) return vazio(); const d = el('div', null, 'visitas'), fichas = L.map(x => { const c = el('div', null, 'visita'), passos = String(x.caminho || '').split(' > ').filter(Boolean).map(p => NOME.tela[p] || p), LIM = 12;
      c.append(el('b', [x.quando, 'veio de: ' + nomeDe('de', x.de), nomeDe('ap', x.ap), 'ficou ' + tempo(x.segundos), passos.length + ' passos'].join(' · ')), el('p', passos.slice(0, LIM).join(' → ')));
      if (passos.length > LIM) { const det = el('details'); det.append(el('summary', `e mais ${passos.length - LIM} passos`), el('p', passos.slice(LIM).join(' → '))); c.append(det); }
      return c; });
    d.append(...fichas); return comResto(d, fichas, 6, 'as 20 últimas visitas'); },
  aparelho:L => deitadas([...soma(L, x => nomeDe('ap', x.ap), 'visitas')].map(([nome, v]) => ({ nome, partes:[[v, AZUL]], texto:v }))),
};

async function entra(k, lembrar) {
  chave = k; $('aviso').textContent = '';
  try { await busca('select 1'); } catch (e) { chave = ''; $('aviso').textContent = e.message; if (e.senha) poe(GUARDA, null); return; }
  if (lembrar) poe(GUARDA, k);
  $('senha').value = ''; $('entrar').hidden = true; $('painel').hidden = false; carrega(); }
$('entrar').onsubmit = e => { e.preventDefault(); entra($('senha').value.trim(), $('lembrar').checked); };
$('sair').onclick = () => { poe(GUARDA, null); chave = ''; vez++; guardado.clear(); aba = ''; $('conteudo').replaceChildren(); $('blocos').replaceChildren(); $('detalhes').hidden = true; $('painel').hidden = true; $('entrar').hidden = false; };
for (const nome of Object.keys(ABAS)) { const b = el('button', nome); b.type = 'button'; b.onclick = () => { aba = nome; detalhes(); }; $('abas').append(b); }
$('ver-visitas').onclick = () => { aba = 'Últimas visitas'; detalhes().then(() => $('detalhes').scrollIntoView({ block:'start' })); };
$('ver-detalhes').onclick = () => { aba = aba && aba !== 'Últimas visitas' ? aba : 'Site'; detalhes().then(() => $('detalhes').scrollIntoView({ block:'start' })); };
for (const id of ['dias', 'teste']) $(id).onchange = carrega;
for (const b of $('quem').children) b.onclick = () => { quem = b.dataset.q; carrega(); };
$('atualizar').onclick = () => { guardado.clear(); carrega(); };
setInterval(() => { if (chave && document.visibilityState === 'visible') ativos(); }, 60000);
{ const k = le(GUARDA); if (k) entra(k, false); }
