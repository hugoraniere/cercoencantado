// O que cada bloco do painel mostra, calculado a partir das respostas do banco. Sem tela: o painel desenha isto, e o teste confere isto contra um banco de resposta conhecida.
// Regra da casa: com menos de 30 visitas no período (ou menos de 30 casos na conta), mostra contagem ("4 de 9"), nunca porcentagem.
import { DESDE } from './consultas.mjs';
export const MINIMO = 30, MINIMO_TORRE = 20;
// um só dicionário para os nomes internos: o painel inteiro fala como o jogador vê
export const NOME = {
  modo: { off:'Sozinho', offline:'Sozinho', 'off-normal':'Sozinho', 'off-desafio':'Desafio do dia', 'off-fase':'Fases', 'off-cerco':'Cerco (sozinho)', 'off-torneio':'Evento', 'off-amigo':'Marca do amigo', horda:'Horda', cerco:'Cerco', corrida:'Corrida', chefoes:'Chefões', dupla:'Dupla' },
  torre: { mago:'Pólvora', fogo:'Fogo', gelo:'Frio', mira:'Flecha', alqui:'Veneno', druida:'Raízes', lanca:'Flecha grande', bando:'Muitas flechas', balista:'Lançador' },
  tela: { title:'abertura', menu:'saguão', game:'partida', rival:'sala online', modos:'escolha de modo', 'modos online':'modos, lado Online', 'rival dupla':'adversário: Dupla', 'rival horda':'adversário: Horda', 'rival corrida':'adversário: Corrida', 'rival cerco':'adversário: Cerco', 'rival outro':'adversário: outro modo', loja:'loja', montar:'montar o time', ajustes:'ajustes', duelo:'desafio de amigo', bestiario:'bestiário', trilha:'trilha', scores:'recordes', presente:'presente', missoes:'missões', howto:'como jogar', fds:'evento', fases:'fases' },
  de: { icone:'pelo app instalado', direto:'digitou o endereço', ig:'Instagram', instagram:'Instagram', tiktok:'TikTok', whatsapp:'WhatsApp', facebook:'Facebook', google:'Google' },
  ap: { android:'Android', iphone:'iPhone', ipad:'iPad', computador:'computador' },
  contra: { solo:'sozinho', pessoa:'contra pessoa', amigo:'com amigo', robo:'contra robô' },
  resultado: { venceu:'venceu', perdeu:'perdeu', empate:'empatou', anulada:'anulada', saiu:'largou' },
  onde: { site:'site', jogo:'jogo' },
};
export const nome = (tipo, v) => v == null ? '–' : NOME[tipo]?.[v] ?? String(v);
export const tempo = s => s == null ? '–' : s < 90 ? Math.round(s) + ' s' : Math.round(s/60) + ' min';
const n0 = x => +x || 0, pct = (a, b) => Math.round(100*a/b);
const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '–';
const menos = (dia, k) => new Date(Date.parse(dia + 'T12:00:00Z') - k*864e5).toISOString().slice(0, 10);
// "4 de 9" ou "44% (4 de 9)". pouco: o período tem menos de 30 visitas
export function parte(a, b, pouco) { a = n0(a); b = n0(b); return !b ? 'nenhum caso' : pouco || b < MINIMO ? `${a} de ${b}` : `${pct(a, b)}% (${a} de ${b})`; }
// o número grande de uma parte: só a porcentagem quando a amostra deixa
// "4 de 9 partidas" ou "44% das partidas (40 de 90)"
export function parteDe(a, b, pouco, coisa) { a = n0(a); b = n0(b); return !b ? `nenhuma das ${coisa}` : pouco || b < MINIMO ? `${a} de ${b} ${coisa}` : `${pct(a, b)}% das ${coisa} (${a} de ${b})`; }
const grande = (a, b, pouco) => !n0(b) ? '–' : pouco || b < MINIMO ? `${n0(a)} de ${b}` : pct(a, b) + '%';
const seta = d => d > 0 ? '▲' : d < 0 ? '▼' : '=';
// comparação de uma contagem com o período anterior
export function contra(atual, antes, pouco) { atual = n0(atual); antes = n0(antes);
  if (pouco || antes < MINIMO) return `${antes === 1 ? 'era' : 'eram'} ${antes}`;
  const d = pct(atual - antes, antes); return `${seta(d)} ${Math.abs(d)}% (eram ${antes})`; }
// comparação de uma parte (a de b) com a do período anterior, em pontos
export function contraParte(a, b, a0, b0, pouco) { a = n0(a); b = n0(b); a0 = n0(a0); b0 = n0(b0);
  if (!b0) return 'não houve nenhum caso';
  if (pouco || b < MINIMO || b0 < MINIMO) return `eram ${a0} de ${b0}`;
  const d = pct(a, b) - pct(a0, b0); return `${seta(d)} ${Math.abs(d)} ${Math.abs(d) === 1 ? 'ponto' : 'pontos'} (eram ${pct(a0, b0)}%)`; }
// mediana de um histograma [[valor, quantos]]: o valor do meio (com dois do meio, a média)
export function mediana(pares) { const L = pares.filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]), t = L.reduce((a, p) => a + p[1], 0); if (!t) return null;
  const acha = k => { let s = 0; for (const [v, q] of L) if ((s += q) >= k) return v; }; return (acha(Math.floor((t + 1)/2)) + acha(Math.floor((t + 2)/2)))/2; }
const num = x => x == null ? '–' : String(Math.round(x*10)/10).replace('.', ',');

// partidas de um modo: sozinho ou contra robô cada resumo é uma partida; entre duas pessoas os dois lados mandam, então venceu + (perdeu ou largou) é uma partida só
export function partidasDoModo(x) { const dv = n0(x.d_venceu), dp = n0(x.d_perdeu), dl = n0(x.d_largou), duas = Math.max(dv, dp + dl), largou2 = Math.min(dl, duas), empate2 = Math.ceil(n0(x.d_outro)/2);
  const o = { venceu:n0(x.venceu), perdeu:n0(x.perdeu), largou:n0(x.largou) + largou2, outro:n0(x.outro) + empate2, entre2:duas - largou2 };   // entre2: entre duas pessoas e foi até o fim (uma ganhou, a outra perdeu)
  o.total = o.venceu + o.perdeu + o.largou + o.outro + o.entre2; return o; }

// R: as respostas (cada uma é a lista de linhas da consulta de mesmo nome; "…0" é a do período anterior). o: { dias, desde:DESDE }
export function monta(R, { dias = 7, desde = DESDE } = {}) {
  const g = R.geral?.[0] || {}, g0 = R.geral0?.[0] || {}, sa = R.saude?.[0] || {}, hoje = sa.hoje || new Date(Date.now() - 3*36e5).toISOString().slice(0, 10);
  const N = Math.max(1, Math.floor(+dias) || 1), ini = menos(hoje, N - 1), ini0 = menos(hoje, 2*N - 1), visitas = n0(g.visitas), pouco = visitas < MINIMO;
  const periodo = N === 1 ? 'hoje' : `nos últimos ${N} dias`, anterior = N === 1 ? 'ontem' : `os ${N} dias anteriores`;
  // o período anterior existe? (o banco começou depois dele, ou no meio dele)
  const semAntes = !sa.primeiro_dia || sa.primeiro_dia >= ini, antesParcial = !semAntes && sa.primeiro_dia > ini0;
  const comp = t => semAntes ? 'Sem período anterior para comparar: o banco começa neste período.' : `Contra ${anterior}: ${t}` + (antesParcial ? ` (o período anterior só tem dados desde ${dm(sa.primeiro_dia)})` : '');
  // as medidas novas (resumo de quem larga, marca de quem volta) só valem de uma data em diante
  const alertaResumo = ini < desde.resumo ? `Parte do período é de antes de ${dm(desde.resumo)}: até lá, partida largada não era contada (só entravam as que iam até o fim).` : '';
  const compResumo = t => semAntes ? comp('') : ini0 < desde.resumo ? `Sem comparação: o período anterior é de antes de ${dm(desde.resumo)}.` : comp(t);
  const B = {};

  // 0. faixa de aviso
  const fora = [];
  if (R.quem === 'outros') { if (n0(sa.do_time)) fora.push(`${sa.do_time} do time`); if (n0(sa.robos)) fora.push(`${sa.robos} que ${sa.robos === 1 ? 'parece' : 'parecem'} robô`); }
  B.aviso = { pouco, texto:(pouco ? `Poucos dados: ${visitas} ${visitas === 1 ? 'visita' : 'visitas'} ${periodo}. Olhe, não conclua. Por isso os números aparecem como contagem (“4 de 9”), sem porcentagem.` : `${visitas} visitas ${periodo}.`)
    + (fora.length ? ` Ficaram de fora: ${fora.join(' e ')}.` : R.quem === 'eu' ? ' Só as visitas do time (link ?de=hugo).' : R.quem === 'todos' ? ' Inclui o time e o que parece robô.' : '') };

  // 1. veio gente?
  B.gente = { pergunta:'Veio gente?', numero:String(visitas), rotulo:`${visitas === 1 ? 'vez que abriram' : 'vezes que abriram'} o site ou o jogo`, comp:comp(contra(visitas, g0.visitas, pouco)),
    linhas:[['jogaram ao menos uma partida', parte(g.jogaram, visitas, pouco), 'jogaram'], ['aparelhos, somando dia a dia', n0(g.com_marca) ? String(n0(g.aparelhos_dia)) : `sem a marca neste período`, 'aparelhos']],
    dias:(R.pordia || []).map(x => ({ dia:x.dia, visitas:n0(x.visitas), jogaram:n0(x.jogaram) })),
    frase:'É quantas vezes alguém abriu o site ou o jogo (uma aba aberta = uma vez). Não é número de pessoas: a mesma pessoa em dois dias conta duas. “Aparelhos” é a primeira visita de cada aparelho em cada dia, e só existe desde ' + dm(desde.marca) + '. Quem bloqueia a contagem não aparece.' };

  // 2. de onde?
  { const L = R.origens || [], antes = new Map((R.origens0 || []).map(x => [x.de, n0(x.visitas)])), top = L.slice(0, 6), resto = L.slice(6), somaTop = top.reduce((a, x) => a + n0(x.visitas), 0);
    const barras = top.map(x => ({ nome:nome('de', x.de), visitas:n0(x.visitas), jogaram:n0(x.jogaram), texto:`${n0(x.visitas)} · jogaram ${parte(x.jogaram, x.visitas, pouco)}`, antes:semAntes ? null : antes.get(x.de) || 0 }));
    if (visitas - somaTop > 0) barras.push({ nome:`outras (${resto.length >= 194 ? 'muitas' : resto.length})`, visitas:visitas - somaTop, jogaram:n0(g.jogaram) - top.reduce((a, x) => a + n0(x.jogaram), 0), texto:String(visitas - somaTop), antes:null });
    B.origem = { pergunta:'De onde veio?', numero:L.length ? nome('de', L[0].de) : '–', rotulo:L.length ? `é de onde veio mais gente: ${parteDe(L[0].visitas, visitas, pouco, 'visitas')}` : 'nenhuma visita neste período', comp:L.length ? comp(`${nome('de', L[0].de)} tinha ${antes.get(L[0].de) || 0}`) : '', barras,
      frase:'É a origem de cada visita: o que vem depois de ?de= no link, ou o site de onde a pessoa chegou. “Digitou o endereço” junta quem digitou e todo link sem marca (não dá para separar). “Pelo app instalado” é quem abriu pelo ícone: não é uma origem nova, é gente que já tinha vindo.' }; }

  // 3. do toque ao jogo
  { const L = R.funil || [], L0 = R.funil0 || [], v = i => n0(L[i]?.visitas), v0 = i => n0(L0[i]?.visitas), base = v(0), perdas = L.map((x, i) => i ? v(i - 1) - v(i) : 0), pior = Math.max(0, ...perdas);
    B.funil = { pergunta:'Do toque ao jogo: até onde chegam?', numero:grande(v(6), base, pouco), rotulo:base ? `das visitas que abriram o jogo ${pouco || base < MINIMO ? 'chegaram' : `(${v(6)} de ${base}) chegaram`} à onda 2` : 'ninguém abriu o jogo neste período', comp:base ? comp(contraParte(v(6), base, v0(6), v0(0), pouco)) : '',
      passos:L.map((x, i) => ({ nome:String(x.passo).replace(/^\d+ /, ''), visitas:v(i), texto:`${v(i)}` + (pouco || base < MINIMO ? '' : ` · ${pct(v(i), base)}%`) + (perdas[i] ? ` · −${perdas[i]}` : ''), pior:pior > 0 && perdas[i] === pior })),
      frase:'Base: as visitas que abriram o jogo. Cada passo só conta quem fez todos os anteriores, então só diminui. O número depois do − é quantas pararam ali; em amarelo, a maior perda. Não é o caminho de uma pessoa ao longo dos dias: é o de cada visita. Quem só jogou online não tem onda.' }; }

  // 4. voltam?
  { const x = R.voltam?.[0] || {}, x0 = R.voltam0?.[0] || {}, ap = n0(x.aparelhos_dia), tem = ap > 0 || n0(x.chegaram) > 0, antesMarca = ini0 < desde.marcaInteira;
    B.voltam = { pergunta:'Voltam?', vazio:!tem, numero:n0(x.chegaram) ? grande(x.voltou1, x.chegaram, pouco) : '–',
      rotulo:n0(x.chegaram) ? `dos aparelhos que chegaram pela primeira vez${pouco || x.chegaram < MINIMO ? '' : ` (${n0(x.voltou1)} de ${x.chegaram})`} voltaram no dia seguinte` : tem ? 'ainda não dá para dizer: a volta do dia seguinte só aparece um dia depois da chegada' : `sem a marca de quem volta neste período (ela existe desde ${dm(desde.marca)})`,
      comp:!n0(x.chegaram) ? '' : semAntes ? comp('') : antesMarca ? `Sem comparação: o período anterior é de antes de ${dm(desde.marcaInteira)}.` : comp(contraParte(x.voltou1, x.chegaram, x0.voltou1, x0.chegaram, pouco)),
      barras:[['primeiro dia (aparelho novo)', n0(x.d_novo)], ['voltou no dia seguinte', n0(x.d_1)], ['voltou em 2 a 7 dias', n0(x.d_2a7)], ['voltou depois de 7 dias', n0(x.d_mais)]].map(([nome, v]) => ({ nome, v })),
      linhas:[['aparelhos por dia no período', String(ap), 'aparelhos'], ['dos que voltaram, já tinham jogado', parte(x.de_volta_ja_jogou, x.de_volta, pouco), 'ja_jogou'], ['partidas já jogadas no aparelho', `nenhuma: ${n0(x.p0)} · uma: ${n0(x.p1)} · 2 a 5: ${n0(x.p2a5)} · 6 ou mais: ${n0(x.p6mais)}`, 'faixas']],
      alerta:tem && ini < desde.marca ? `Só conta desde ${dm(desde.marca)}: antes, o aparelho não mandava a marca.` : '',
      frase:'Conta aparelhos por dia, não pessoas: cada aparelho diz “é minha primeira visita de hoje” e “há quantos dias vim pela primeira vez”, e nada liga uma visita à outra. O mesmo aparelho em três dias conta três vezes nas barras. “Voltaram no dia seguinte” compara quem chegou num dia com quem apareceu no dia seguinte (o último dia do período ainda não teve dia seguinte, então a chegada dele fica de fora). O navegador de dentro do Instagram ou do TikTok conta como outro aparelho, e o iPhone pode esquecer a marca depois de uma semana sem uso.' }; }

  // 5. que modo prende?
  { const junta = L => (L || []).map(x => ({ modo:x.modo, ...partidasDoModo(x), visitas:n0(x.visitas), seguidas:n0(x.seguidas), lados:n0(x.lados), seg:x.seg_tipico })).sort((a, b) => b.total - a.total || String(a.modo).localeCompare(b.modo));
    const L = junta(R.modoprende), L0 = junta(R.modoprende0), total = L.reduce((a, x) => a + x.total, 0), total0 = L0.reduce((a, x) => a + x.total, 0), m = L[0];
    B.modo = { pergunta:'Que modo prende?', vazio:!L.length, numero:m ? nome('modo', m.modo) : '–', rotulo:m ? `teve mais partidas: ${m.total} em ${m.visitas} ${m.visitas === 1 ? 'visita' : 'visitas'}` : 'nenhuma partida com resumo neste período',
      comp:m ? compResumo(`ao todo ${total} ${total === 1 ? 'partida' : 'partidas'}; ${contra(total, total0, pouco)}`) : '', alerta:L.length ? alertaResumo : '',
      modos:L.map(x => ({ ...x, nome:nome('modo', x.modo), texto:`${x.total} · ${num(x.lados/Math.max(1, x.visitas))} por visita`, depois:`jogou outra em seguida: ${parte(x.seguidas, x.lados, pouco)} · duração típica ${tempo(x.seg)}` })),
      frase:'Cada partida conta uma vez, pela última notícia que ela mandou. “Largou” é a partida que não chegou ao fim: a pessoa saiu, fechou o jogo, ou ainda está jogando agora. Entre duas pessoas os dois lados mandam o resultado e a partida conta uma vez. “Por visita” é quantas partidas daquele modo cada visita que jogou fez. Não diz por quanto tempo o modo segura alguém ao longo dos dias.' }; }

  // 6. em que onda a partida acaba?
  { const fim = L => mediana((L || []).map(x => [n0(x.onda), n0(x.perdeu) + n0(x.largou)])), L = (R.ondafim || []).map(x => ({ onda:n0(x.onda), perdeu:n0(x.perdeu), largou:n0(x.largou), venceu:n0(x.venceu) })), s = k => L.reduce((a, x) => a + x[k], 0), med = fim(R.ondafim), med0 = fim(R.ondafim0), ruins = s('perdeu') + s('largou');
    B.onda = { pergunta:'Em que onda a partida acaba?', vazio:!L.length, numero:med == null ? '–' : 'onda ' + num(med), rotulo:med == null ? (L.length ? 'neste período toda partida sozinho foi vencida' : 'nenhuma partida sozinho com resumo neste período') : ruins === 1 ? 'é onde acabou a única partida sozinho perdida ou largada' : `é onde a partida sozinho costuma acabar (metade das ${ruins} perdidas ou largadas parou até aí)`,
      comp:L.length ? compResumo(med0 == null ? 'não houve partida perdida nem largada' : `era onda ${num(med0)}`) : '', alerta:L.length ? alertaResumo : '', ondas:L,
      linhas:[['perderam', String(s('perdeu')), 'perdeu'], ['largaram no meio', String(s('largou')), 'largou'], ['venceram', String(s('venceu')), 'venceu']],
      frase:'Só o modo sozinho (sem desafio do dia, fases nem online). Cada partida entra uma vez, na onda em que estava quando acabou: perdeu, venceu ou foi largada. Desde ' + dm(desde.resumo) + ' a partida largada também entra (o jogo manda notícia a cada onda e quando a tela some); partida ainda em andamento aparece como largada até terminar. Não mostra por que a pessoa parou.' }; }

  // 7. que torres usam?
  { const conta = L => { const por = new Map(), todas = []; let total = 0; for (const x of L || []) { const q = n0(x.partidas), o = n0(x.onda), T = new Set(String(x.torres || '').split(',').filter(Boolean)); total += q; todas.push([o, q, T]); for (const k of T) { const t = por.get(k) || { k, partidas:0 }; t.partidas += q; por.set(k, t); } }
      for (const t of por.values()) { t.com = mediana(todas.filter(x => x[2].has(t.k)).map(x => [x[0], x[1]])); t.sem = mediana(todas.filter(x => !x[2].has(t.k)).map(x => [x[0], x[1]])); t.semPartidas = total - t.partidas; }
      return { total, torres:[...por.values()].sort((a, b) => b.partidas - a.partidas || a.k.localeCompare(b.k)) }; };
    const a = conta(R.torresuso), a0 = conta(R.torresuso0), t = a.torres[0], t0 = t && a0.torres.find(x => x.k === t.k);
    B.torres = { pergunta:'Que torres usam?', vazio:!a.total, numero:t ? nome('torre', t.k) : '–', rotulo:t ? `é a mais usada no modo sozinho: entrou em ${parteDe(t.partidas, a.total, pouco, 'partidas')}` : 'nenhuma partida sozinho com resumo neste período',
      comp:t ? compResumo(a0.total ? `${nome('torre', t.k)} estava em ${parteDe(t0?.partidas, a0.total, pouco, 'partidas')}` : 'não houve partida sozinho') : '', alerta:a.total ? alertaResumo : '', total:a.total,
      torres:a.torres.map(x => ({ nome:nome('torre', x.k), partidas:x.partidas, texto:parte(x.partidas, a.total, pouco), com:x.partidas >= MINIMO_TORRE ? 'onda ' + num(x.com) : 'poucos dados', sem:x.semPartidas >= MINIMO_TORRE ? 'onda ' + num(x.sem) : 'poucos dados' })),
      frase:`Só o modo sozinho. “Entrou em” = partidas em que a torre foi construída ao menos uma vez. A onda típica compara as partidas com a torre e sem ela, e só aparece com ${MINIMO_TORRE} partidas ou mais de cada lado. Cuidado: partida longa tem tempo de construir de tudo, então “quem usa vai mais longe” não prova que a torre é forte.` }; }

  // 8. o que quebrou?
  { const er = (R.erros || []).slice(0, 5), ab = R.carga || [], e = n0(g.com_erro), e0 = n0(g0.com_erro);
    B.quebrou = { pergunta:'O que quebrou?', numero:!visitas ? '–' : pouco ? `${e} de ${visitas}` : num(100*e/visitas), rotulo:!visitas ? 'nenhuma visita neste período' : pouco ? 'visitas tiveram algum erro' : `visitas com erro a cada 100 (${e} de ${visitas})`,
      comp:visitas ? comp(pouco || n0(g0.visitas) < MINIMO ? `eram ${e0} de ${n0(g0.visitas)}` : `eram ${num(100*e0/g0.visitas)} a cada 100`) : '',
      erros:er.map(x => ({ nome:`${nome('onde', x.onde)}: ${x.erro}`, visitas:n0(x.visitas) })),
      linhas:[...ab.map(x => [`abrir o jogo no ${nome('ap', x.ap)}`, `${num(x.tipico)} s (típico) · mais de 8 s: ${parte(x.acima_de_8s, x.aberturas, pouco)}`, 'abrir-' + x.ap]), ['visitas com o jogo travando', parte(g.com_lento, g.abriu_jogo, pouco), 'lento'], ['visitas com queda de internet no online', String(n0(g.com_queda)), 'queda']],
      frase:'Conta visitas em que o aparelho avisou de um erro (no máximo 3 por página). Não vê o que acontece antes de o site carregar, nem erro que o navegador esconde (“Script error.” é isso: erro em arquivo de outro endereço, sem detalhe). “Travando” é a partida ficar 10 segundos abaixo de 25 quadros por segundo.' }; }

  // 9. dá para confiar?
  { const min = sa.ultimo ? Math.max(0, Math.round((n0(sa.agora) - sa.ultimo)/6e4)) : null, ha = min == null ? 'nunca chegou nada' : min < 90 ? `há ${min} min` : min < 2880 ? `há ${Math.round(min/60)} h` : `há ${Math.round(min/1440)} dias`;
    const parado = min != null && min > 2880, falta = n0(sa.com_partida) - n0(sa.com_resumo), semResumo = n0(sa.com_partida) >= 5 && n0(sa.com_resumo) < .8*n0(sa.com_partida);
    const quando = sa.ultimo ? new Date(sa.ultimo - 3*36e5).toISOString().replace(/^\d+-(\d+)-(\d+)T(\d+:\d+).*/, '$2/$1 às $3') : '';
    B.confiar = { pergunta:'Dá para confiar?', numero:min == null ? '–' : ha, rotulo:min == null ? 'nenhum evento recebido' : `chegou o último evento (${quando})`, alerta:parado ? 'Faz mais de dois dias que não chega nada: ou ninguém veio, ou a medição parou.' : semResumo ? `${falta} de ${sa.com_partida} visitas que começaram partida não mandaram o resumo: os blocos de modo, onda e torres estão incompletos.` : '',
      linhas:[[`visitas que começaram partida sozinho${ini < desde.resumo ? ` desde ${dm(desde.resumo)}` : ''} e mandaram o resumo`, parte(sa.com_resumo, sa.com_partida, true), 'resumo'], [`visitas que jogaram online${ini < desde.resumo ? ` desde ${dm(desde.resumo)}` : ''} e mandaram o resumo`, parte(sa.online_resumo, sa.com_online, true), 'resumo_on'],
        ['visitas que parecem do time (link ?de=hugo)', parte(sa.do_time, sa.visitas, true), 'time'], ['visitas de computador sem rolar, clicar nem abrir o jogo', parte(sa.sem_gesto, sa.visitas, true), 'sem_gesto'], ['dessas, de fora do Brasil (tratadas como robô)', String(n0(sa.robos)), 'robos'], ['visitas com a marca de quem volta', parte(sa.com_marca, sa.visitas, true), 'marca']],
      datas:[['Visitas, origem e “do toque ao jogo”', sa.primeiro_dia ? `desde ${dm(sa.primeiro_dia)} (o primeiro dia no banco)` : 'sem dados', true], ['Modo, onda e torres (resumo da partida)', `inteiro desde ${dm(desde.resumo)}; antes, só partida que ia até o fim`, ini >= desde.resumo], ['Voltam (marca do aparelho)', `desde ${dm(desde.marca)}; “dia seguinte” desde ${dm(desde.marcaInteira)}`, ini >= desde.marca]]
        .map(([o, de, ok]) => ({ o, de, ok })), ini, ini0,
      frase:'Estes números são de todas as visitas do período, sem tirar o time nem os robôs. O time só é reconhecido pelo link ?de=hugo; aparelho marcado como “meu” não manda nada e por isso nem aparece. Robô é palpite: computador de fora do Brasil que abriu a página e não fez nada. Na medição nova o computador só é contado depois de um gesto de verdade (mexer o mouse, clicar, rolar), então esse número deve cair para perto de zero.' }; }
  return B;
}
