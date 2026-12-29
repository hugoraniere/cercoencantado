// desafio.js: o desafio por link (29/12). Quem termina uma partida da Sobrevivência manda um link; o amigo joga o mesmo mapa, com as mesmas
// ondas e o mesmo equipamento da loja, e no fim os dois resultados aparecem lado a lado. Sem servidor: tudo vai no próprio link (?d=...).
// Tem: o sorteio com semente das ondas (vale em toda partida), o código do link, o equipamento emprestado, a tela de chegada, o fim e o envio.
// O link não leva nome nem nada da pessoa, e o resultado nele pode ser inventado por quem souber mexer: vale entre amigos, não serve para prêmio.
// Por isso o desafio não paga essência, não conta para missão nem entra no recorde, no placar ou na trilha. Tudo o que vem do link é conferido em le().
// Divide o escopo global com o index.html e roda ANTES dele (depois de loja.js e mapas.js): no topo não usa nada de lá.
const Desafio = (() => {
  const V = '1', SITE = 'https://cercoencantado.com.br/jogar/', AVISO = 'spellguard-desafio-aviso';
  // a ordem destas listas É o formato do link: nunca trocar de lugar nem tirar. Item novo na loja entra no fim de ITENS, e V sobe (ferramentas/testar-desafio.mjs acusa o que faltar)
  const LUGAR = ['campo', 'pantano', 'sertao'], TORRES = ['mago', 'fogo', 'gelo', 'mira', 'alqui', 'druida'], PODERES = ['raio', 'meteoro', 'escudo', 'tempo', 'terremoto', 'vendaval', 'bencao'];
  const ITENS = ['gelo', 'mira', 'alqui', 'druida', 'lanca', 'bando', 'balista', 'oleo', 'ouro', 'portao', 'premio', 'desconto', 'nivel3', 'obra', ...PODERES.map(k => 'hab_' + k)];
  const CAMPOS = [['mapa', 3], ['semente', 30], ['onda', 10], ['mortes', 17], ['itens', 2*ITENS.length], ['torres', TORRES.length], ['poderes', PODERES.length], ['ondas', 12], ['soma', 12]];
  const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', BITS = CAMPOS.reduce((a, c) => a + c[1], 0), TAM = Math.ceil(BITS/6), FORMA = new RegExp(`^${V}[A-Za-z0-9_-]{${TAM}}$`);
  const LIMITE = { onda:999, mortesPorOnda:300, mortes:2**17 - 1 };   // com os filhotes da aranha a média passa de 120 por onda

  // ---- sorteio com semente: só contas de número inteiro, iguais em qualquer aparelho ----
  const mistura = (a, b) => { let h = (a ^ Math.imul(b + 1, 0x9e3779b1)) >>> 0; h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; };
  const gerador = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  // enquanto f roda, o Math.random segue a semente; depois volta o de sempre. f não pode ser assíncrona
  function comSemente(a, b, f) { const de = Math.random; Math.random = gerador(mistura(a, b)); try { return f(); } finally { Math.random = de; } }
  const lista = (semente, i, f) => comSemente(semente, i, f).map((x, j) => ({ ...x, vez:j }));   // vez: o lugar na onda, para cada monstro nascer igual mesmo se outro passar na frente
  const nasce = (S, x, f) => x.vez == null ? f() : comSemente(S.semente, 1000*(S.wave + 1) + x.vez, f);   // armadura, passo e lugar de parar

  // ---- o código do link ----
  const digere = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return mistura(h, 7) & 4095; };
  // resumo das ondas até a do resultado: se o jogo mudou e elas não saem mais iguais, o desafio velho não vale
  const resumo = d => digere(Array.from({ length:Math.min(d.onda, 60) + 1 }, (_, i) => waveSorteada(i, d.semente).map(x => x.kind + (x.tier || 1)).join()).join('|'));
  const junta = (L, sim) => L.map(k => sim(k) ? '1' : '0').join('');
  function escreve(d) { const v = { mapa:LUGAR.indexOf(d.mapa), semente:d.semente, onda:d.onda, mortes:d.mortes, itens:ITENS.map(k => (d.kit.loja[k] || 0).toString(2).padStart(2, '0')).join(''),
      torres:junta(TORRES, k => d.kit.torres.includes(k)), poderes:junta(PODERES, k => d.kit.poderes.includes(k)), ondas:d.ondas };
    let b = CAMPOS.slice(0, -1).map(([k, n]) => typeof v[k] === 'string' ? v[k] : v[k].toString(2).padStart(n, '0')).join(''); b += digere(V + b).toString(2).padStart(12, '0');
    return V + b.padEnd(TAM*6, '0').match(/.{6}/g).map(x => LETRAS[parseInt(x, 2)]).join(''); }
  // devolve o desafio só se TUDO estiver dentro dos limites; senão null. Nada daqui vira HTML nem chave de objeto
  function le(cod) { if (typeof cod !== 'string' || !FORMA.test(cod)) return null;
    const b = [...cod.slice(1)].map(c => LETRAS.indexOf(c).toString(2).padStart(6, '0')).join(''), v = {}; let p = 0;
    for (const [k, n] of CAMPOS) { v[k] = b.slice(p, p + n); p += n; }
    if (/1/.test(b.slice(p)) || digere(V + b.slice(0, p - 12)) !== parseInt(v.soma, 2)) return null;
    const n = k => parseInt(v[k], 2), mapa = LUGAR[n('mapa')], onda = n('onda'), mortes = n('mortes'), loja = {};
    if (!mapa || !MAPAS[mapa] || onda < 1 || onda > LIMITE.onda || mortes > onda*LIMITE.mortesPorOnda) return null;
    for (let i = 0; i < ITENS.length; i++) { const it = LOJA.find(o => o.id === ITENS[i]), nv = parseInt(v.itens.slice(2*i, 2*i + 2), 2); if (!it || nv > it.preco.length) return null; loja[it.id] = nv; }
    const torres = TORRES.filter((_, i) => v.torres[i] === '1'), poderes = PODERES.filter((_, i) => v.poderes[i] === '1');
    if (!torres.length || torres.length > 4 || poderes.length > VAGAS || torres.some(k => k in loja && !loja[k]) || poderes.some(k => !loja['hab_' + k])) return null;   // só o que o próprio equipamento tem
    return { mapa, semente:n('semente'), onda, mortes, ondas:n('ondas'), kit:{ loja, torres, poderes } }; }

  // ---- a chegada pelo link ----
  const Q = new URLSearchParams(location.search), veio = Q.has('d'); let chegou = veio ? le(Q.get('d')) : null, recado = null;
  const semLink = mapa => { const u = new URL(location.href); u.searchParams.delete('d'); if (u.searchParams.get('de') === 'desafio') u.searchParams.delete('de'); if (mapa) u.searchParams.delete('mapa'); return u; };
  const avisa = txt => { recado = { txt }; };
  const RUIM = 'Este desafio não abriu. Jogue uma partida normal.', VELHO = 'O jogo mudou e este desafio não vale mais.';
  try { const a = sessionStorage.getItem(AVISO); if (a) { sessionStorage.removeItem(AVISO); avisa(VELHO); } } catch (e) {}
  if (veio && !chegou) { avisa(RUIM); history.replaceState(null, '', semLink()); }
  if (chegou) { const r = document.querySelector('#rot div'); if (r) r.replaceChildren('Um amigo te desafiou!', document.createElement('br'), 'Gire o celular para jogar ↻'); if (r) r.parentElement.style.background = '#141a10'; }   // quem abre com o celular em pé já sabe o que é

  // ---- o desafio da vez e o equipamento emprestado ----
  let prox = null, dele = chegou;   // prox: o que a próxima partida vai ser; dele: o da partida que está no S
  const pega = () => { const d = prox || chegou; dele = d; return d; };   // chamado pelo reset(): a partida que nasce fora do joga() é normal
  const semente = () => dele ? dele.semente : Math.floor(Math.random()*2**30);   // depois do pega()
  const kit = () => { const d = prox || dele; return d && (d === prox || UI.screen === 'game' || UI.screen === 'duelo') ? d.kit : null; };   // no saguão, na loja e no catálogo vale o que é da pessoa
  const meu = f => { const a = [prox, dele]; prox = dele = null; try { return f(); } finally { [prox, dele] = a; } };   // responde com o que é da pessoa
  const portao = () => { const d = prox || dele; return d ? d.kit.loja.portao : null; };   // o acampamento se redesenha ao voltar da pausa, ainda na outra tela
  const torres = () => { const d = prox || dele; return d ? d.kit.torres : null; };   // idem: a volta à partida espera só pela arte das torres do desafio
  function joga(d) { chegou = null; meu(() => { lojaSync(); PROG.missoes(); });   /* as missões do dia são sorteadas com o que é da pessoa, antes do empréstimo */
    prox = d; try { newGame(); } finally { prox = null; }
    avisar({ tipo:'desafio', curto:'Desafio', text:`Passe da onda ${d.onda}`, sub:'Mesmas ondas, torres e poderes para os dois.', meta:'Na mesma onda, vence quem derrotar mais monstros' }); }
  const aceita = () => { const d = chegou; history.replaceState(null, '', semLink()); if (FS.can && !FS.on() && matchMedia('(pointer:coarse)').matches) FS.pedir(); joga(d); };
  // volta ao jogo da própria pessoa: se o mapa do desafio não é o dela, a página abre de novo no dela
  const meuMapa = () => { const m = SAVE.get('mapa', 'campo'); return Q.get('mapa') || (mapasLiberados().includes(m) ? m : 'campo'); };
  function sai() { chegou = dele = null; S.duelo = null; UI.largou = true; const u = semLink();
    if (meuMapa() !== MAPA) { try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {} location.replace(u); return; }
    history.replaceState(null, '', u); lojaSync(); go('menu'); }
  // no fim do index.html, com os monstros registrados: as ondas ainda saem iguais?
  function abre() { if (!chegou) return; if (resumo(chegou) === chegou.ondas) { conta('abriu', chegou.onda); return; } chegou = dele = S.duelo = null; const u = semLink();
    if (meuMapa() === MAPA) { history.replaceState(null, '', u); UI.screen = 'title'; avisa(VELHO); return; }
    try { sessionStorage.setItem(AVISO, '1'); } catch (e) {} location.replace(u); }

  // ---- o resultado ----
  // vale até o portão cair pela primeira vez: continuar com diamante não conta, e o que se compra depois também não
  function marca() { if (S.marcado || S.desafio) return; S.marcado = { mapa:MAPA, semente:S.semente, onda:Math.min(S.wave + 1, LIMITE.onda), mortes:Math.min(S.kills, LIMITE.mortes),
    kit:S.duelo ? S.duelo.kit : { loja:Object.fromEntries(ITENS.map(k => [k, Math.min(3, lojaLv(k))])), torres:tiposOk().slice(), poderes:HAB_LIBERADAS.slice(0, VAGAS) } }; }
  const compara = (a, b) => Math.sign(a.onda - b.onda || a.mortes - b.mortes);
  function acaba() { fimLimpa(); const d = S.duelo, r = compara(S.marcado, d); Object.assign(S, { mode:'lost', speed:1, sel:null, mira:null, fila:[], inter:[], missaoOk:null, banner:{ text:'', t:0 } }); SFX.play(r > 0 ? 'vitoria' : 'derrota', { vary:0 });
    S.end = { duelo:d, eu:S.marcado, r, won:false, onda:S.marcado.onda, cristais:0, dm:0, sug:[], coin:true, t:CENA.fim - CENA.painel }; conta(r > 0 ? 'terminou venceu' : r ? 'terminou perdeu' : 'terminou empatou', S.marcado.onda); }
  // passou da onda do amigo no meio da partida
  function passou() { if (S.wave !== S.duelo.onda || S.duelo.dito === S) return; S.duelo.dito = S; avisar({ tipo:'resposta', text:'Você lidera!', sub:`Onda ${S.duelo.onda} vencida` }); }

  // ---- medição: três eventos, sem nada da pessoa (criou, abriu, terminou). O medir.js chega depois do jogo ----
  function conta(a, v, vez = 0) { if (window.medir) window.medir('desafio', a, v); else if (vez < 20) setTimeout(conta, 1000, a, v, vez + 1); }

  // ---- mandar ----
  let manda = null, dito = null;   // manda: o envio marcado pelo toque; dito: a resposta que aparece no próprio botão por um instante
  const link = m => { const u = new URL(/(^|\.)cercoencantado\.com\.br$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) && /^http/.test(location.protocol) ? location.origin + location.pathname : SITE); u.search = '?de=desafio&d=' + escreve({ ...m, ondas:resumo(m) }); return u.href; };
  const texto = m => `Defendi a vila até a onda ${m.onda} de monstros no Cerco Encantado. Tente passar da onda ${m.onda}:`;
  const diz = s => { dito = { s, t:performance.now() }; };
  async function copia(url) { try { await navigator.clipboard.writeText(url); return true; } catch (e) {}
    const a = document.createElement('textarea'); a.value = url; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; }
  async function envia(m) { const url = link(m);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title:'Cerco Encantado', text:texto(m), url }); conta('criou', m.onda); return; } catch (e) { if (e.name === 'AbortError') return; }   // fechou sem mandar
    const ok = await copia(url); diz(ok ? 'Link copiado!' : 'Não deu para copiar'); if (ok) conta('criou', m.onda); }
  // o navegador só abre o compartilhar quando o dedo solta: o toque marca, o soltar envia (como a tela cheia)
  addEventListener('pointerdown', () => { manda = null; }, true);
  addEventListener('click', () => { const m = manda; manda = null; if (m && performance.now() - m.t < 1500) envia(m.m); }, true);
  const pede = m => { manda = { m, t:performance.now() }; };

  // ---- telas (medidas em unidades da interface; tudo com as peças do index.html) ----
  const rotulo = s => dito && performance.now() - dito.t < 2500 ? dito.s : s;
  const monstros = n => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'monstro' : 'monstros'}`;
  // no placar da partida normal: botão pequeno no canto de cima, longe do Jogar de novo
  function botaoFim(b) { if (S.end.des || !S.marcado) return; const f = btn3d(R(b.x, b.y, 268, Math.max(58, Math.ceil(41*DPR/UT.a)))   /* toque de 40 px também no celular pequeno */, BT.madeira, () => pede(S.marcado), { box:b, label:'botão desafiar um amigo' });
    iconFit('espadas', f.x + 34, f.y + f.h/2, 34); dlabel(rotulo('Desafiar um amigo'), R(f.x + 55, f.y, f.w - 69, f.h), 26, { box:f, parent:true }); }
  function chegada(b) { const d = chegou || S.duelo;   /* já tocou em Jogar e a arte ainda está vindo: o quadro fica, sem os botões */
    if (!d) return; const cx = b.x + b.w/2, w = Math.min(620, b.w), y = b.y + (b.h - 396)/2, p = R(cx - w/2, y + 84, w, 212), im = IM['mini_' + d.mapa], q = R(p.x + SP.lg, p.y + SP.lg, 200, 164);
    dlabel('Um amigo te desafiou!', R(b.x, y, b.w, 64), 50, { fill:'#ffd23f', box:b }); painel(p);
    if (im) { ctx.save(); ctx.beginPath(); ctx.roundRect(q.x, q.y, q.w, q.h, 6); ctx.clip(); cobre(im, q.x, q.y, q.w, q.h, [.5, .5, 1]); ctx.restore(); reg('img', q, { box:p, label:'mapa' }); }
    const x = q.x + q.w + SP.lg, tw = p.x + p.w - SP.lg - x, t = (s, dy, h, z, o) => dlabel(s, R(x, q.y + dy, tw, h), z, { align:'left', box:p, ...o });
    t('Resultado do amigo', 0, 32, 24, { fill:'#d9c9a8' }); t(`Onda ${d.onda}`, 32, 60, 50); t(`${monstros(d.mortes)} ${d.mortes === 1 ? 'derrotado' : 'derrotados'}`, 92, 32, 24); t('Mesmas ondas, torres e poderes.', 132, 32, 24, { fill:'#dfe2e8' });
    if (!chegou) return; const by = p.y + p.h + SP.lg, bw = 250; btn('Agora não', R(cx - bw - SP.sm, by, bw, 76), sai, { box:b, group:'desafio', cor:BT.madeira, size:32 }); btn('Jogar', R(cx + SP.sm, by, bw, 76), aceita, { box:b, group:'desafio', cor:BT.amarelo, size:38 }); }
  function fim(E) { const b = fimCaixa(), t = E.t, cx = b.x + b.w/2, d = E.duelo, eu = E.eu; dimAll(.74*cl(t/.3)); ctx.setTransform(UT); const surge = (de, f) => { const k = cl((t - de)/.3); if (k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, 24*(1 - ease(k))); f(); ctx.restore(); };
    surge(0, () => dlabel(E.r > 0 ? 'Você venceu!' : E.r ? 'O amigo venceu' : 'Empate!', R(b.x, b.y + 24, b.w, 76), 58, { fill:'#ffd23f', box:b }));
    const w = Math.min(330, (b.w - SP.lg)/2), h = 190, y = b.y + 126;
    [['Você', eu, E.r > 0], ['Amigo', d, E.r < 0]].forEach(([nome, m, venceu], i) => surge(.3 + i*.2, () => { const r = R(cx + (i ? SP.sm : -SP.sm - w), y, w, h), u = R(r.x + SP.md, r.y, r.w - 2*SP.md, r.h); painel(r);
      dlabel(nome, R(u.x, r.y + SP.md, u.w, 40), 30, { box:r, fill:venceu ? '#ffd23f' : '#ffffff' }); if (venceu) { iconFit('ui_trofeu', r.x + r.w - 44, r.y + 38, 48); reg('img', R(r.x + r.w - 68, r.y + 14, 48, 48), { box:r, label:'troféu' }); }
      dlabel(`Onda ${m.onda}`, R(u.x, r.y + 64, u.w, 66), 54, { box:r }); dlabel(monstros(m.mortes), R(u.x, r.y + 136, u.w, 36), 26, { box:r }); }));
    if (eu.onda === d.onda && E.r) surge(.8, () => dlabel('Na mesma onda, vence quem derrotar mais monstros.', R(b.x, y + h + SP.md, b.w, 34), 24, { box:b, fill:'#dfe2e8' }));
    if (t < 1) return; const g = SP.md, bw = Math.min(290, (b.w - 2*g)/3), by = b.y + b.h - 92, venceu = E.r > 0;
    [[rotulo('Desafiar de volta'), () => pede(eu), venceu], ['Jogar de novo', () => joga(d), !venceu], ['Sair', sai, false]].forEach(([s, fn, prim], i) =>
      btn(s, R(cx - 1.5*bw - g + i*(bw + g), by, bw, 76), fn, { box:b, group:'fim', cor:prim ? BT.amarelo : BT.madeira, size:32 })); }
  // aviso curto do link que não valeu, na abertura e no saguão
  function desenhaRecado() { if (!recado || !['title', 'menu'].includes(UI.screen)) return; const agora = performance.now(); recado.ini = recado.ini || agora; const s = (agora - recado.ini)/1000; if (s > 7) { recado = null; return; }
    ctx.save(); ctx.setTransform(UT); ctx.globalAlpha = Math.min(cl(s/.3), cl((7 - s)/.4)); const b = screenBox(), w = Math.min(600, b.w), y = b.y + 76; pilulaD(b.x + (b.w - w)/2, y, w, 48); dlabel(recado.txt, R(b.x + (b.w - w)/2 + SP.md, y, w - 2*SP.md, 48), 24, { box:b, parent:true }); ctx.restore(); }

  return { mapa:() => chegou && chegou.mapa, chegando:() => !!chegou, comSemente, semente, lista, nasce, pega, kit, meu, portao, torres, nivel:id => { const k = kit(); return k ? k.loja[id] || 0 : null; }, abre, joga, sai, marca, acaba, passou, botaoFim, chegada, fim, desenhaRecado,
    escreve, le, resumo, compara, link, texto, ITENS, TORRES, PODERES, LUGAR, TAM, estado:() => ({ chegou, recado, dito }),
    prova(d, aviso, botao) { chegou = d; if (aviso) recado = { txt:aviso, ini:performance.now() - 2000 }; if (botao != null) dito = botao && { s:botao, t:performance.now() }; } };   // prova: só os testes de tela usam
})();
