// compartilhar.js: compartilhar o jogo e ganhar diamantes (pedido do Hugo, 28 e 29/12; notas em frentes/compartilhar).
// Botão no fim da partida e na vila. No celular abre a folha de compartilhar do aparelho, com um cartão deitado da partida; sem ela (computador), um painel com Copiar link.
// O prêmio é pequeno e sai uma vez por dia, porque ninguém tem como saber se a pessoa publicou: vale a folha concluída ou o link copiado. Nenhum texto promete conferência.
// O link é sempre o mesmo para todo mundo (?de=compartilhar): não leva nada da pessoa.
// Divide o escopo global com o index.html (loja.js, fim.js e desafio.js também); no topo não usa nada de lá.
const Compartilhar = (() => {
const PREMIO = { primeira:5, dia:1 };   // diamantes: na primeira vez e uma vez por dia depois
const LINK = 'https://cercoencantado.com.br/jogar/?de=compartilhar', MOSTRA = 'cercoencantado.com.br/jogar', CARTAO = [1280, 720], AVISO = 2600;   // AVISO: ms que a resposta fica no lugar do botão
let foto = null, logo = null, pend = null, dito = null, painelDe = null, enviando = 0, aceita = null;   // enviando: hora em que a folha abriu; aceita: se a folha leva imagem

// ---- prêmio: um por dia, no dia de Brasília, como as missões. Guarda o número do dia: se o relógio do aparelho volta, não paga de novo ----
const hoje = () => Math.floor((Date.now() - 3*36e5)/864e5);
function premio() { const v = SAVE.get('compartilhar', null); if (!v) return PREMIO.primeira; const d = Number.isFinite(v.dia) ? v.dia : 0, p = Math.max(d, v.pago || 0), h = hoje();
  if (d > h + 7) SAVE.set('compartilhar', { dia:h, pago:p });   // guardado muito à frente (o relógio esteve errado): vale como hoje, para a pessoa não ficar presa até lá. O dia já pago fica anotado e não paga outra vez
  return d >= h || p === h ? 0 : PREMIO.dia; }
function paga() { const n = premio(); if (n) { SAVE.set('compartilhar', { dia:hoje() }); darDiamante(n); } return n; }

// ---- o que o cartão e o texto dizem: só o que aconteceu na partida (E = S.end; null = vila, com o recorde) ----
function dados(E) { const d = E && E.des, mapa = MP.nome, D = { mapa:MAPA, est:0, torres:[] }, ate = o => `Defendi a vila até a onda ${o} de monstros no Cerco Encantado.`;
  if (E) D.torres = S.towers.filter(t => t && !TT[t.type].arma && !t.ruina && (!t.obra || t.sobe)).map(({ spot, type, lvl, runa }) => ({ spot, type, lvl, runa:runa || null }));   // as que ficaram de pé
  if (!E) { const r = recorde(); return { ...D, grande:r ? `Onda ${r}` : 'Defenda a vila', sub:r ? `Recorde no mapa ${mapa}` : 'Torres contra as criaturas do folclore', frase:r ? ate(r) : 'Estou defendendo a vila contra as criaturas do folclore brasileiro no Cerco Encantado.' }; }
  // resultado zero não vira placar: "0 de 3 estrelas" soaria como zombaria
  if (E.fd) { const c = d.cerco, n = c ? E.fd.nivel : E.fd.vit, nome = c ? d.nome : 'Torneio', s = c ? `${n} de ${PROG.NIVEIS_CERCO.length} níveis` : `${n} ${n === 1 ? 'vitória' : 'vitórias'}`;
    return n ? { ...D, grande:s, sub:nome, frase:c ? `Venci ${s} do evento do fim de semana no Cerco Encantado.` : `Já tenho ${s} no torneio do fim de semana do Cerco Encantado.` } : { ...D, grande:nome, sub:`Mapa ${mapa}`, frase:'Joguei o evento do fim de semana no Cerco Encantado.' }; }
  if (d) { const nome = d.fase ? `Fase ${d.fase}` : 'Desafio do dia', o = d.fase ? `a fase ${d.fase}` : 'o desafio do dia', n = E.won && E.nEst || 0;
    return { ...D, est:n, grande:nome, sub:`Mapa ${mapa}`, frase:n ? `Venci ${o} no Cerco Encantado, com ${n} de 3 estrelas.` : `Joguei ${o} no Cerco Encantado.` }; }
  return { ...D, grande:`Onda ${E.onda}`, sub:`Mapa ${mapa}`, frase:ate(E.onda) }; }
const texto = D => `${D.frase} Jogue de graça:`;

// ---- cartão deitado: só junta arte que o jogo já tem. Na partida, o mapa com as torres nos lugares em que ficaram e o resultado à esquerda; sem torres, o mapa escurecido com o texto no meio ----
function cartao(D) { const [W0, H0] = CARTAO, PE = 110, cv2 = document.createElement('canvas'); cv2.width = W0; cv2.height = H0; const c = cv2.getContext('2d'), ctx0 = ctx, WT0 = WT, T = D.torres, cena = T.length > 0, meio = cena ? 225 : W0/2, larg = cena ? 390 : 1000;
  const tx = (s, x, y, z, cor, w, leve) => { const f = q => { c.font = leve ? `700 ${q}px ${FT}` : `400 ${q}px ${FD}`; }; f(z); z = Math.min(z, z*w/c.measureText(s).width); f(z);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (!leve) { c.lineWidth = z*.14; c.strokeStyle = '#1b1030'; c.strokeText(s, x, y + z*.03); } c.fillStyle = cor; c.fillText(s, x, y); };
  ctx = c; try { c.imageSmoothingQuality = 'high'; c.fillStyle = '#17131f'; c.fillRect(0, 0, W0, H0); const M = IM.mapa || IM['mini_' + MAPA];
    if (cena) { const k = (H0 - PE)/H, x0 = W0 - W*k; WT = new DOMMatrix([k, 0, 0, k, x0, 0]); if (M) c.drawImage(M, x0, 0, W*k, H*k); if (M === IM.mapa) { c.setTransform(k, 0, 0, k, x0, 0); Vila.pinta(c); c.setTransform(1, 0, 0, 1, 0, 0); }
      for (const t of [...T].sort((a, b) => SPOTS[a.spot][1] - SPOTS[b.spot][1])) drawTower({ lvlT:0, hp:TORRE_HP, obra:0, gasto:0, cd:0, atk:null, arm:0, face:1, lift:0, glow:0, bob:0, stun:0, ...t }); c.setTransform(1, 0, 0, 1, 0, 0);
      const g = c.createLinearGradient(x0, 0, 570, 0); [[0, 1], [.5, .94], [.62, .8], [.8, .35], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(23,19,31,${a})`)); c.fillStyle = g; c.fillRect(x0 - 1, 0, 572 - x0, H0 - PE); }
    else { if (M) { const k = Math.max(W0/M.width, H0/M.height), w = W0/k, h = H0/k; c.drawImage(M, (M.width - w)/2, (M.height - h)/2, w, h, 0, 0, W0, H0); if (M === IM.mapa) { const q = k*M.width/W; c.setTransform(q, 0, 0, q, (W0 - M.width*k)/2, (H0 - M.height*k)/2); Vila.pinta(c); c.setTransform(1, 0, 0, 1, 0, 0); } } c.fillStyle = 'rgba(14,10,30,.52)'; c.fillRect(0, 0, W0, H0); }
    c.fillStyle = '#17131f'; c.fillRect(0, H0 - PE, W0, PE);
    const w = cena ? 370 : 420, h = logo && logo.width ? w*logo.height/logo.width : 0; if (h) c.drawImage(logo, meio - w/2, 32, w, h); else tx('Cerco Encantado', meio, 100, 64, '#ffd23f', larg);
    const y = D.est ? 300 : 335; tx(D.grande, meio, y, 124, '#ffd23f', larg); tx(D.sub, meio, y + 92, 40, '#ffffff', larg, true);
    if (D.est) for (let i = 0; i < 3; i++) { const k = i < D.est ? 'ui_estrela' : 'ui_estrela_vazia'; if (IM[k]) iconFit(k, meio + (i - 1)*92, y + 180, 78); }
    tx('Jogue de graça', 225, H0 - 54, 40, '#ffffff', 340, true); tx(MOSTRA, 850, H0 - 54, 52, '#ffd23f', 820);
  } finally { ctx = ctx0; WT = WT0; } return cv2; }
const comLogo = f => { if (logo) return f(); const i = new Image(); i.onload = i.onerror = () => { logo = i; f(); }; i.src = 'assets/logo_curto.webp'; };

// ---- a folha do aparelho: o navegador só a abre logo depois do toque, então o cartão já fica pronto antes ----
const temFolha = () => !!navigator.share && matchMedia('(pointer:coarse)').matches;
const levaArquivo = a => { try { return !!(navigator.canShare && navigator.canShare({ files:[a] })); } catch (e) { return false; } };
// a foto do resultado é tirada uma vez por fim de partida (ou por ida à vila, E = null): obra que termina depois não troca o que o cartão e o texto dizem
const tira = E => foto && foto.E === E ? foto : foto = { E, D:dados(E), arquivo:null, pediu:false };
function prepara(E) { const F = tira(E); if (F.pediu || !IM.mapa) return; F.pediu = true; if (aceita === null) aceita = temFolha() && levaArquivo(new File([''], 'a.jpg', { type:'image/jpeg' })); if (!aceita) return;
  comLogo(() => setTimeout(() => { if (foto !== F) return; try { const c = cartao(F.D); c.toBlob(b => { c.width = c.height = 0; if (b) F.arquivo = new File([b], 'cerco-encantado.jpg', { type:'image/jpeg' }); }, 'image/jpeg', .88); } catch (e) {} })); }   // sem cartão, vai o texto com o link

function fecha(r, E) { const n = r === 'falhou' ? 0 : paga(); dito = { r, n, t:performance.now() }; if (r !== 'falhou') window.medir?.('clique', 'compartilhou ' + (E ? 'fim' : 'vila'), n);
  SFX.play(n ? 'fim_moeda' : r === 'falhou' ? 'nega' : 'confirma'); if (n) { FIM.pulo.dm = performance.now(); if (E && E.mostra) E.mostra.dm += n; } return r; }   // mostra: o saldo do fim ainda contando os ganhos da partida
// devolve 'enviado', 'cancelado' ou 'painel'. Só a folha concluída paga aqui
async function envia(E) { if (!temFolha()) return abre(E); if (enviando) return performance.now() - enviando < 8000 ? 'cancelado' : abre(E);   /* a folha não respondeu: oferece o link */
  enviando = performance.now(); const { D, arquivo:a } = tira(E);
  try { await navigator.share(a && levaArquivo(a) ? { files:[a], text:`${texto(D)} ${LINK}` } : { title:'Cerco Encantado', text:texto(D), url:LINK }); return fecha('enviado', E); }   // com imagem, vários aplicativos ignoram o campo url: o link vai no texto
  catch (e) { return e && (e.name === 'AbortError' || e.name === 'InvalidStateError') ? 'cancelado' : abre(E); }   // fechou sem enviar, ou a folha já estava aberta; outro erro: oferece o link
  finally { enviando = 0; } }
// ---- o painel de quem não tem a folha ----
const SALVA = !window.Capacitor && !/Instagram|FBA[NV]|TikTok|musical_ly|Bytedance/i.test(navigator.userAgent);   // dentro desses aplicativos o navegador não baixa arquivo
function abre(E) { const P = painelDe = { E, tela:UI.screen, D:tira(E).D, img:null }; dito = null; SFX.play('abrir'); comLogo(() => { if (painelDe === P) try { P.img = cartao(P.D); } catch (e) {} }); return 'painel'; }
async function copia(P) { const ok = await Desafio.copia(LINK); return ok || painelDe === P ? fecha(ok ? 'copiado' : 'falhou', P.E) : 'falhou'; }
function salva(P) { P.img.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cerco-encantado.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }, 'image/jpeg', .9); }
const zap = P => { open('https://wa.me/?text=' + encodeURIComponent(`${texto(P.D)} ${LINK}`), '_blank', 'noopener'); };
// o toque marca e o soltar envia, como no desafio por link: só ali o navegador deixa compartilhar, copiar e abrir outra página
const pede = f => () => { pend = { f, t:performance.now() }; };
addEventListener('pointerdown', () => { pend = null; }, true);
addEventListener('click', () => { const p = pend; pend = null; if (p && performance.now() - p.t < 1500) p.f(); }, true);

// ---- desenho (medidas em unidades da interface) ----
// texto e, se houver, "+n" com o diamante, juntos no meio de r
function linha(s, n, r, z, box, d = 0) {   // n: quantos diamantes; '' mostra só o diamante. d: quanto só a letra desce, para ficar na linha dos saldos
  ctx.font = z <= 26 ? `700 ${z}px ${FT}` : `400 ${z}px ${FD}`; const tw = ctx.measureText(s).width + z*.24, dm = n || n === '', nw = n ? ctx.measureText('+' + n).width + z*.24 : 0, x = r.x + (r.w - tw - (dm ? nw + z*1.4 : 0))/2;
  dlabel(s, R(x, r.y + d, tw, r.h), z, { box, parent:true }); if (n) dlabel('+' + n, R(x + tw + z*.25, r.y + d, nw, r.h), z, { box, parent:true }); if (dm) moeda('dm', x + tw + nw + z*.9, r.y + r.h/2, z*.46); }
const resposta = () => dito && performance.now() - dito.t < AVISO ? dito : null;
function placa(s, n, r, z, box) { const p = R(r.x, r.y + (r.h - 42)/2, r.w, 42); sup(p, '#1b1030', false); caixaPreta(p.x, p.y, p.w, p.h); reg('img', p, { box, label:'aviso de compartilhar' }); linha(s, n, p, z, p, 2); }
function botao(r, E, z, b, f0) { const n = premio(), A = !painelDe && resposta(); if (A) { placa('Valeu!', A.n, f0 || r, z, b); return; }
  if (!n) { if (!E) placa('Amanhã tem mais', '', f0, z, b); return; }   // já ganhou hoje: na vila diz quando tem mais; no fim da partida o botão sai
  prepara(E); const fn = pede(() => envia(E)), label = 'botão Compartilhar', f = f0 ? btn3d(f0, BT.madeira) : btn3d(r, BT.madeira, fn, { box:b, label });
  if (f0) { reg('btn', r, { box:b, hit:true, label }); addHit(r.x + r.w/2, r.y + r.h/2, r.w, r.h, fn); }   // f0: o desenho é mais baixo que a área de toque
  linha('Compartilhar', n, f, z, r, E ? 0 : 3); }
const alto = () => Math.max(58, Math.ceil(41*DPR/UT.a));   // toque de 40 px também no celular pequeno
// na vila: na faixa de cima, entre a trilha e a engrenagem, depois da primeira partida. x: onde a trilha começa; fim: até onde vai a faixa; w: a maior largura da trilha. Desenha o botão e devolve a largura que sobra para a trilha
const VILA = 248;
function vila(b, x, fim, w) { if (!(SAVE.get('partidas', 0) > 0)) return w; const t = Math.min(w, Math.max(232, fim - VILA - SP.md - x)), bx = x + t + SP.md; if (bx + VILA > fim) return w;
  botao(R(bx, b.y, VILA, Math.max(TB, alto())), null, 24, b, R(bx, b.y + (TB - 46)/2, VILA, 46)); return t; }
// no fim da partida: canto de cima à esquerda, embaixo do desafio por link quando ele aparece
function fim(E, b) { const h = alto(), cheio = !E.des && !!S.marcado && !E.won; cheio ? botao(R(b.x, b.y + h + SP.sm, 268, h), E, 26, b) : botao(R(b.x, b.y, 236, h), E, 24, b, R(b.x, b.y, 236, BH)); }   // sozinho ele é mais estreito: "Nível Normal vencido!" passa perto
function desenha() { const P = painelDe; if (!P) return; if (UI.screen !== P.tela || P.E && S.end !== P.E) { painelDe = null; return; }
  UIB.length = 0; AUD.length = 0; ctx.save(); dimAll(.96); ctx.setTransform(UT); const b = screenBox(), sai = () => { painelDe = dito = null; SFX.play('fechar'); }; topo(b, 'Compartilhar', sai);
  const h0 = b.h - TB - SP.md, bw = 330, cw = Math.min(b.w - bw - SP.lg, h0*CARTAO[0]/CARTAO[1], 760), ch = cw*CARTAO[1]/CARTAO[0];
  const x = b.x + (b.w - cw - SP.lg - bw)/2, y = b.y + TB + SP.md + (h0 - ch)/2, r = R(x, y, cw, ch);
  ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 10); ctx.fillStyle = '#17131f'; ctx.fill(); ctx.save(); ctx.clip(); if (P.img) ctx.drawImage(P.img, r.x, r.y, r.w, r.h); ctx.restore();
  ctx.lineWidth = 4; ctx.strokeStyle = '#d9d2c6'; ctx.stroke(); ctx.restore();   /* moldura só na prévia */
  reg('img', r, { box:b, label:'cartão da partida' });
  const A = resposta(), ok = A && A.r === 'copiado', n = SALVA ? 3 : 2, bh = 72, bx = x + cw + SP.lg, by = y + (ch - n*bh - (n - 1)*SP.md)/2;
  const L = [['copiar', ok ? BT.cinza : BT.amarelo, () => copia(P)], ['WhatsApp', BT.madeira, () => zap(P)], ...SALVA && P.img ? [['Salvar imagem', BT.madeira, () => salva(P)]] : []];
  L.forEach(([s, cor, f], i) => { const f0 = btn3d(R(bx, by + i*(bh + SP.md), bw, bh), cor, pede(f), { box:b, group:'compartilhar', label:'botão ' + s });
    if (i) dlabel(s, f0, 30, { box:f0, parent:true }); else linha(ok ? '✓ Link copiado' : A ? 'Não deu para copiar' : 'Copiar link', A ? A.n : premio(), f0, 28, f0); });
  ctx.restore(); }

return { PREMIO, LINK, premio, dados, texto, cartao, envia, abre, fim, vila, desenha, estado:() => ({ foto, dito, painel:painelDe }), limpa() { foto = dito = painelDe = aceita = null; } };   // limpa e estado: só os testes usam
})();
