// Peças comuns dos protótipos de PVP: relógio, telas, arenas (o jogo de verdade dentro de um quadro) e botões.
// Nada aqui desenha arte: as imagens e as partidas saem do mvp/. Tudo é simulado neste aparelho.
const A = '../assets/', Q = new URLSearchParams(location.search), AUTO = Q.has('auto'), NIVEL = { hoje:0, leve:1, completa:2 }[Q.get('cor')] ?? 2;   // cor de time: ?cor=hoje, leve ou completa (padrão)
document.documentElement.classList.add('n' + NIVEL);
const $ = (s, r = document) => r.querySelector(s), el = (h, pai) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = t.content.firstElementChild; pai?.append(e); return e; };

// ---- relógio: tudo passa por aqui, para o vídeo poder andar quadro a quadro ----
const Rel = (() => { let virt = null, ant = null; const fs = new Set(), esperas = [];
  const agora = () => virt ?? performance.now();
  function passo(t) { const dt = ant == null ? 0 : Math.min(.05, (t - ant)/1000); ant = t; for (const f of [...fs]) f(dt, t/1000); for (let i = esperas.length; i--;) if (esperas[i].t <= t) esperas.splice(i, 1)[0].ok(); }
  const real = () => { if (virt != null) return; passo(performance.now()); requestAnimationFrame(real); }; requestAnimationFrame(real);
  // gravação: os quadros do jogo, a página e as transições andam juntos, dt em milésimos
  window.__v = { liga() { virt = performance.now(); for (const a of Arena.todas) a.J.__v.liga(); }, passo(dt) { virt += dt; for (const a of Arena.todas) a.J.__v.passo(dt); passo(virt);
    for (const an of document.getAnimations()) { if (an.playState === 'finished') continue; an.pause(); const n = (+an.currentTime || 0) + dt; if (n >= an.effect.getComputedTiming().endTime) an.finish(); else an.currentTime = n; } } };
  return { cada:f => (fs.add(f), () => fs.delete(f)), espera:s => new Promise(ok => esperas.push({ t:agora() + s*1000, ok })), agora }; })();
const espera = Rel.espera;

// ---- elenco: nomes, retratos e papéis que já existem no jogo ----
const BICHO = {
  mapinguari:{ n:'Mapinguari', d:'Tem muita vida', p:40, c:['#a5503c','#5c2a24'] }, aranha:{ n:'Aranha', d:'Vem em dupla', p:80, n1:2, c:['#6f86a0','#374658'] },
  capelobo:{ n:'Capelobo', d:'Cava o chão', p:40, c:['#a87a4c','#5b3c24'] }, caipora:{ n:'Caipora', d:'Cura os outros', p:40, c:['#6d9a4a','#35542a'] },
  lobisomem:{ n:'Lobisomem', d:'Tem muita vida', p:35, c:['#6f86a0','#374658'] }, calango:{ n:'Calango', d:'São três, e correm muito', p:110, n1:3, c:['#cf8344','#74421f'] }, saci:{ n:'Saci', d:'Some e volta', p:45, c:['#b8483d','#602523'] },
  corposeco:{ n:'Corpo-seco', d:'Vem do brejo', p:40, c:['#8d9590','#454c4a'] }, sapo:{ n:'Sapo-cururu', d:'Pula em bando', p:20, c:['#93a543','#4b5723'] }, ipupiara:{ n:'Ipupiara', d:'Mergulha na água', p:45, c:['#7d9c5c','#3d5230'] } };
const TORRE = { mira:{ n:'Flecha', i:'hud/ic_arq_muitas.webp', p:100, c:['#7a9a4e','#3d5228'] }, fogo:{ n:'Fogo', i:'hud/ic_fogo.webp', p:90, c:['#d0713a','#6f331c'] }, gelo:{ n:'Frio', i:'hud/ic_gelo.webp', p:80, c:['#6fa6bd','#34566a'] }, mago:{ n:'Pólvora', i:'hud/ic_mago.webp', p:70, c:['#9b7a58','#4d3a2c'] } };
const GENTE = { eu:{ n:'Você', cara:'tour/guia.webp' }, lua:{ n:'Mar Calmo', cara:'sertao/quincas0.webp' }, rio:{ n:'Sol Dourado', cara:'sertao/tiao0.webp' }, ceu:{ n:'Céu Claro', cara:'sertao/zefa0.webp' } };
const retrato = k => `<img src="${A}bestiario/${k}.webp" alt="${BICHO[k].n}">`, moeda = v => `<span class="preco"><img src="${A}hud/moeda.webp" alt="moedas">${v}</span>`;

// ---- arena: uma partida do jogo oficial, do tamanho da tela, sem os botões dele; quem manda é o protótipo.
// O menu de construir é o do jogo: tocar na plataforma abre as torres, como sempre.
const ENT = +Q.get('entalhe') || 0, U = { u:1, W:568, H:320 }, metadeW = m => m ? Math.round(innerWidth/2) - 2 : innerWidth; if (ENT) document.documentElement.style.setProperty('--ent', ENT + 'px');   // ?entalhe=47 imita o recorte da câmera
const mapas = el('<div id="mapas"></div>', document.body);
// a vila só começa a baixar depois das imagens da primeira tela, para a escolha aparecer logo (ou depois deste prazo, em ms)
const PRAZO_TELA = 1200, primeira = new Promise(ok => { addEventListener('load', ok); setTimeout(ok, PRAZO_TELA); });
class Arena { static todas = [];
  constructor(mapa, semente = 7, metade = 0) { Object.assign(this, { semente, metade, x:0, y:0, z:1, vivos:new Map(), metros:0, troco:0, porTipo:{} }); Arena.todas.push(this); this.caixa = el('<div class="arena"></div>', mapas);
    this.f = el('<iframe title="partida"></iframe>', this.caixa); primeira.then(() => { this.f.src = `jogo.html?v=8018e259&mapa=${mapa}`; }); this.mede(); addEventListener('resize', () => this.mede()); }
  mede() { this.w = metadeW(this.metade); this.f.style.width = this.w + 'px'; this.f.style.height = innerHeight + 'px'; }
  get J() { return this.f.contentWindow; } // roda um trecho dentro do jogo. Cada trecho vira uma função uma vez só, num <script> do próprio quadro: assim não precisa de eval, que algumas páginas proíbem
  ev(s) { const J = this.J, F = J.__F ||= new Map(); let f = F.get(s); if (!f) { const e = J.document.createElement('script'); e.textContent = s.endsWith('; 0') || s.endsWith('; 0;') ? `window.__f = () => { ${s}; }` : `window.__f = () => (${s})`; J.document.head.append(e); e.remove(); f = J.__f; F.set(s, f); } return f(); } get S() { return this.J.__T.S(); }
  async pronta() { while (!this.J?.__READY || !this.J.__T) await new Promise(r => setTimeout(r, 100));
    this.J.document.getElementById('carga')?.remove(); if (ENT) { const q = this.J.document.getElementById('safe'); if (q) { q.style.left = q.style.right = ENT + 'px'; this.J.dispatchEvent(new this.J.Event('resize')); } }
    this.ev(`drawHUD = drawBanner = drawEnd = drawChance = drawPause = drawTour = drawDica = () => {}; avisar = () => null; hudCaixas = () => window.__caixas || []; habBtns0 = () => []; finish = won => { S.mode = won ? 'won' : 'lost'; S.speed = 1; }; 0`);
    this.ev(TIMES); this.TOTAL = this.ev('TOTAL'); this.SPOTS = this.J.__T.K.SPOTS; this.ARMA = this.J.__T.K.ARMA_SPOT; }
  montagem(ks) { this.J.__ks = ks; this.ev("SAVE.set('montagemTorres', __ks); 0"); }
  // partida nova: torres = [[lugar, tipo, nível]], onda = força dos monstros
  comeca(torres, onda = 1, ouro = 0) { let s = this.semente*7919; this.J.Math.random = () => { s = (s*1103515245 + 12345) % 2147483648; return s/2147483648; };
    this.J.__T.newGame(); const S = this.S; S.fechada.clear(); S.wave = onda; S.mode = 'wave'; S.queue = 1; S.spawnT = 1e9; S.banner = { text:'', t:9 }; this.vivos.clear(); this.metros = 0; S.gold = ouro; this.troco = 0;
    for (const t of torres) this.torre(...t); }
  // sem moeda por monstro derrubado (o jogo já tem essa regra, dos desafios)
  contado() { this.ev("PROG.regra = (f => r => r === 'contado' || f(r))(PROG.regra.bind(PROG)); 0"); }
  // números do Cerco (rodada 3 da simulação): Pólvora 100, 85 e 130; Fogo com 20% a mais de dano; Lobisomem teme Fogo, Calango teme Frio, Saci teme Pólvora. Só neste protótipo
  cerco() { this.J.__medo = Object.fromEntries(Object.entries(MEDO).map(([k, t]) => [k, t === 'mira' ? 'arq_muitas' : t])); this.ev("[100, 85, 130].forEach((c, i) => { TT.mago.lv[i].cost = c; }); for (const l of TT.fogo.lv) l.dmg *= 1.2; ELEM.lobisomem = { ...ELEM.lobisomem, fogo:2.5 }; ELEM.saci = { ...ELEM.saci, mago:1.6 }; 0"); }
  // tira os monstros da estrada, para a próxima rodada
  limpa() { this.S.trolls.length = 0; const S = this.S; for (const k of ['fx', 'shots', 'fire', 'trail', 'pocas', 'extra']) S[k].length = 0; for (const t of S.towers) if (t) t.atk = null; this.vivos.clear(); }
  // muda uma torre de lugar
  muda(de, para) { const t = this.S.towers[de]; this.S.towers[de] = null; this.S.towers[para] = { ...t, spot:para }; }
  livres() { return this.SPOTS.map((_, i) => i).filter(i => !this.ARMA[i] && !this.S.towers[i]); }
  torre(spot, type, lvl = 0, obra = 0) { this.S.towers[spot] = { spot, type, lvl, lvlT:0, hp:this.J.__T.K.TORRE_HP, obra, obraMax:obra || 1, gasto:0, cd:0 }; }
  nTorres() { return this.S.towers.filter(t => t && !this.ARMA[t.spot]).length; }
  // construir como a pessoa faz: toca na plataforma, o menu do jogo abre, toca na torre. Espera o dinheiro dar
  async constroi(spot, k, ate = 5) { const custo = this.ev(`custoTorre('${k}')`), lim = Rel.agora() + ate*1000; while (this.S.gold < custo && Rel.agora() < lim) await espera(.05); this.S.sel = spot; await espera(.55); this.J.__b = [spot, k];
    this.ev(`(() => { const m = menuBtns(__b[0]).find(m => m.build === __b[1]); if (m) toqueMapa({ pointerId:1 }, m.x, m.y); S.sel = null; })(); 0`); }
  // melhorar uma torre pelo menu do jogo, com o preço do jogo
  async melhora(spot, ate = 5) { this.J.__i = spot; const lim = Rel.agora() + ate*1000, pode = () => this.ev(`(() => { const m = menuBtns(__i).find(m => m.up); return !!m && m.cost != null && S.gold >= m.cost; })()`); while (!pode() && Rel.agora() < lim) await espera(.05); this.S.sel = spot; await espera(.7);
    this.ev(`(() => { const m = menuBtns(__i).find(m => m.up); if (m) toqueMapa({ pointerId:1 }, m.x, m.y); S.sel = null; })(); 0`); }
  // moeda que pinga (o jogo só guarda número inteiro)
  mais(v) { this.troco += v; const n = Math.floor(this.troco); if (n) { this.troco -= n; this.S.gold += n; } }
  // passo = velocidade em relação ao jogo; vida = força em relação à onda
  // cada metro andado rende 0,8 moeda a quem mandou, até metade do preço do monstro (números da simulação, frentes/pvp-simulador)
  solta(kind, { vida = 1, passo = 1.45, d = 0, ouro = 1 } = {}) { this.J.__k = kind; this.J.__d = d; const t = this.ev('(() => { const t = makeEnemy(__k, __d); S.trolls.push(t); return t; })()'); t.hp = t.max = Math.round(t.hp*vida); t.speed *= passo; if (ouro !== 1) t.gold = Math.max(1, Math.round(t.gold*ouro));   /* ouro: quanto vale derrubar, em vezes do jogo solo */ t.voltas = 9;   /* corpo-seco não levanta: aqui não dá para tocar nele */
    this.vivos.set(t, d); const b = BICHO[kind]; t.rende = b ? b.p/(b.n1 || 1)/2 : 0; return t; }
  // quanto a horda andou desde a última conta, em metros (a estrada inteira tem 100)
  conta() { let m = 0; this.renda = 0; for (const [t, d] of this.vivos) { if (t.d > d) { const n = (t.d - d)/this.TOTAL*100, g = Math.min(t.rende, n*.8); m += n; this.porTipo[t.kind] = (this.porTipo[t.kind] || 0) + n; t.rende -= g; this.renda += g; } this.vivos.set(t, Math.max(d, t.d)); if (!this.S.trolls.includes(t)) this.vivos.delete(t); } this.metros += m; return m; }
  frente() { let d = -1; for (const t of this.S.trolls) if (t.hp > 0 && t.d > d) d = t.d; return d; }
  // ponto do mapa -> pixel da tela
  px(x, y) { const [a, e, f] = this.ev('[WT.a/DPR, WT.e/DPR, WT.f/DPR]'); return [x*a + e, y*a + f, a]; }
  // tela cheia (dá para tocar e construir) ou metade da tela
  cheia(toca = true) { this.jan = null; this.caixa.className = 'arena' + (toca ? ' toca' : '') + (this.caixa.classList.contains('on') ? ' on' : ''); this.caixa.style.cssText = this.metade ? `left:${this.metade === 2 ? innerWidth - this.w : 0}px;width:${this.w}px;right:auto` : ''; this.f.style.transform = ''; this.z = 1; this.cor(); }
  // quadro pequeno, que segue a frente da horda. r = [x, y, largura, altura] em pixels da tela
  janela(r, cl) { this.jan = r; this.caixa.className = 'arena jan ' + cl + (this.caixa.classList.contains('on') ? ' on' : ''); this.caixa.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px;right:auto;bottom:auto`; const a = this.px(0, 0)[2]; this.z = Math.min(1, r[2]/((r[2] < 130 ? 340 : 460)*a)); this.camera(0, true); this.cor(); }
  // vários monstros caindo juntos: uma moeda só, com a soma, acima dos números de dano. Só mexe em desenho: as contas da partida não leem isso
  junta() { this.ev(`(() => { if (!S.fx.some(f => f.kind === 'gold' && !f.visto)) return 0; const s = HUD.s, perto = (f, g, x, y) => Math.abs(f.x - g.x) < x*s && Math.abs((f.y0 ?? f.y) - g.y) < y*s, sai = new Set();
    for (const f of S.fx) if (f.kind === 'gold' && !f.visto && f.t >= 0) { const g = S.fx.find(o => o.kind === 'gold' && o.visto && !sai.has(o) && o.t < .7 && perto(o, f, 110, 70)); if (g) { g.v += f.v; g.t = Math.min(g.t, .22); sai.add(f); continue; } f.visto = true; f.y0 = f.y;
      for (const o of S.fx) if (o.kind === 'dano' && perto(o, f, 90, 50)) { if (o.tr && !alive(o.tr)) sai.add(o); else f.y = Math.min(f.y, Math.max(VR[1] + 80*s, o.y - 44*s)); } }
    if (sai.size) S.fx = S.fx.filter(f => !sai.has(f)); return 0; })()`); }
  camera(dt, seco) { this.junta(); if (!this.jan) return; const [, , w, h] = this.jan, z = this.z, [mx, my] = this.J.__T.at(Math.max(this.TOTAL*.12, this.frente())), [px, py] = this.px(mx, my), lim = (a, b) => Math.max(0, Math.min(b, a)), tx = lim(px*z - w/2, this.w*z - w), ty = lim(py*z - h/2, innerHeight*z - h), q = seco ? 1 : 1 - Math.exp(-dt*1.8);
    this.x += (tx - this.x)*q; this.y += (ty - this.y)*q; this.f.style.transform = `translate(${-this.x.toFixed(2)}px,${-this.y.toFixed(2)}px) scale(${z})`; }
  // cor de time: de quem são as torres e de quem é a horda (null = ondas do jogo, sem dono)
  time(torre, bicho) { this.T = [torre, bicho]; this.cor(); }
  cor() { if (this.T) this.J.__time = { nivel:NIVEL, torre:this.T[0], bicho:this.T[1], e:this.px(0, 0)[2]*this.z }; }
  // maior lugar vazio do mapa para o quadro pequeno: não cobre estrada, plataforma (com a torre em pé) nem os botões. usados = retângulos em pixels da tela
  livre(usados, prop = .6, max = 250, justo = false, folga = 14) { const P = [], H = 26*U.u, m = 6 + ENT; for (let d = 0; d < this.TOTAL; d += 14) { const [x, y] = this.J.__T.at(d); for (let i = 0; i < 8; i++) P.push(this.px(x + (38 + folga)*Math.cos(i*.785), y + (34 + folga)*Math.sin(i*.785))); }
    this.SPOTS.forEach(([x, y], i) => { if (this.ARMA[i]) return P.push(this.px(x, y)); for (let u = justo ? -66 : -76; u <= 76; u += 16) for (let v = justo ? -70 : -104; v <= 48; v += 20) P.push(this.px(x + u, y + v)); });
    const bate = (x, y, w, h) => usados.some(([l, t, L, A]) => x < l + L && x + w > l && y < t + A && y + h > t) || P.some(([p, q]) => p > x && p < x + w && q > y && q < y + h);
    for (let w = max*U.u; w >= 84*U.u; w -= 6) { const h = w*prop; for (let y = 8; y + h + H < innerHeight - 8; y += 6) for (let x = innerWidth - m - w; x >= m; x -= 6) if (!bate(x, y, w, h + H)) return [x, y + H, w, h]; } /* sem lugar com a borda da estrada livre: aceita encostar nela; depois, janela mais baixa e mais perto das bases */ return folga ? this.livre(usados, prop, max, justo, 0) : justo ? null : this.livre(usados, .5, max, true); }
  // o menu de construir do jogo já desvia dos botões dele; aqui ele aprende onde estão os nossos (retângulos em pixels da tela)
  desvia(rs) { const [e, f, a] = this.px(0, 0), b = this.metade === 2 ? innerWidth - this.w : 0; this.J.__caixas = rs.map(([x, y, w, h]) => [(x - b - e)/a, (y - f)/a, (x - b + w - e)/a, (y + h - f)/a]); }
  // o menu da torre fecha quando a obra começa: fica à vista a obra, e não um "Cancelar" no lugar do "Destruir". Quem toca de novo na torre em obra ainda pode cancelar
  fechaNaObra() { const S = this.S, t = S.sel != null && S.towers[S.sel], em = this.emObra ||= new Set(); if (t && t.obra > 0 && !em.has(t)) S.sel = null; em.clear(); for (const x of S.towers) if (x && x.obra > 0) em.add(x); }
  liga(v) { this.caixa.classList.toggle('on', v); }
  para(v) { if (this.J) this.J.__parado = v; }
  vel(n) { this.S.speed = n; } }

// ---- telas, sempre deitadas ----
const palco = el('<div id="palco"></div>', document.body); const SIM = 'O adversário é um robô'; el(`<div class="sim">${SIM}</div>`, palco); el('<div id="gire">Vire o celular de lado<br>para jogar<button class="volta" data-volta><span>Voltar</span></button></div>', document.body);
// a letra do jogo antes da tela: em internet lenta, quem chegava pelo link via 2 a 6 s de letra comum. Pede as letras já e segura a tela (por trás do "Abrindo a partida…" do jogo) até elas chegarem, no máximo 6 s
document.documentElement.classList.add('semletra'); const FONTES = Promise.race([Promise.all(['400 20px "Lilita One"', '600 16px Signika', '700 16px Signika'].map(f => document.fonts.load(f))).catch(() => {}), espera(6)]).then(() => document.documentElement.classList.remove('semletra'));
// letra de 12 px e toque de 44 px no menor celular (568 x 320); em tela maior tudo cresce junto
function ajusta() { U.u = Math.max(1, Math.min(innerWidth/660, innerHeight/340)); U.W = innerWidth/U.u; U.H = innerHeight/U.u; palco.style.cssText = `width:${U.W}px;height:${U.H}px;transform:scale(${U.u})`; } addEventListener('resize', ajusta); ajusta();
// etiqueta do quadro, sempre da largura dele
// o nome nunca sai cortado: primeiro a letra diminui; se ainda não couber, "Vila da Caipora" vira "Caipora" (o nome inteiro está no frente a frente)
const etiqueta = (jt, [x, y, w]) => { const n = jt.firstElementChild, icone = $('img', jt), coracao = v => { if (icone) icone.style.display = v; } /* a Corrida não tem */, cabe = () => n.scrollWidth <= n.clientWidth; if (n.textContent !== jt.curto) jt.nome = n.textContent; n.textContent = jt.nome; coracao(''); jt.classList.toggle('p', w/U.u < 122); Object.assign(jt.style, { left:x/U.u - 2 + 'px', top:y/U.u - 26 + 'px', width:w/U.u + 4 + 'px' });
  if (!cabe()) jt.classList.add('p'); if (!cabe()) n.textContent = jt.curto = jt.nome.replace(/^Vila d[aeo]s? /, ''); coracao(cabe() ? '' : 'none'); };   /* no quadro mais estreito sai o coração, não o nome */
const retangulo = e => { const b = e.getBoundingClientRect(); return [b.left - 6, b.top - 6, b.width + 12, b.height + 12]; };
function tela(nome, html, cl = '') { return el(`<section class="tela ${cl}" data-t="${nome}">${html}</section>`, palco); }
// a tela velha fica embaixo até a nova cobrir; se a nova é a partida, a velha se apaga por cima dela. Assim nunca há buraco nem um botão sobre o outro
// medição da partida contra o robô: a página de fora é o jogo (online.js repassa). dados() = o que a pessoa fez. Devolve quem fecha; sair no meio conta como 'saiu' (data-volta)
const avisaJogo = (a, v, n) => { (window.__resumos ??= []).push(a); if (parent !== window) parent.postMessage({ duelo:'ev', n, a, v }, location.origin); };
function medePartida(modo, dados) { const ini = Rel.agora(), id = Math.random().toString(36).slice(2, 8), seg = () => Math.round((Rel.agora() - ini)/100)/10;
  avisaJogo(`comecou ${modo} robo`); let vivo = true;
  const fecha = (r, por) => { if (!vivo) return; vivo = false; window.__saiu = null; const s = seg(); if (por) avisaJogo(`fim ${modo} robo ${r === 'venceu' ? 'ganhou' : r} ${por}`, s); avisaJogo(JSON.stringify({ id, m:modo, c:'robo', r, ...dados() }), s, 'resumo'); };
  // quem some sem tocar em Voltar (fechou a aba, o iPhone fechou o app) também conta: quando a página some, e a cada 30 s, sai um resumo parcial com r:'saiu' e o mesmo id (vale a última linha de cada id)
  let foi = ''; const parcial = () => { if (!vivo) return; try { const j = JSON.stringify({ id, m:modo, c:'robo', r:'saiu', ...dados() }); if (j !== foi) { foi = j; avisaJogo(j, seg(), 'resumo'); } } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.hidden) parcial(); }); addEventListener('pagehide', parcial); const pulso = setInterval(() => { if (vivo) parcial(); else clearInterval(pulso); }, 30000);
  window.__saiu = () => fecha('saiu'); return fecha; }
// as torres do lado da pessoa numa vila, sem contar as que já vieram prontas (antes)
const contaTorres = (a, antes = []) => { const T = {}, U = {}; a.S.towers.forEach((t, i) => { if (!t || a.ARMA[i]) return; const v = antes.find(x => x[0] === i && x[1] === t.type); if (!v) T[t.type] = (T[t.type] || 0) + 1; const n = (t.lvl || 0) - (v?.[2] || 0); if (n > 0) U[t.type] = (U[t.type] || 0) + n; }); return { T, U }; };
function mostra(t, fica = .25) { const c = t.classList.contains('jogo') ? 'some' : 'sai'; for (const x of palco.querySelectorAll('.tela.on')) if (x !== t) { x.classList.replace('on', c); espera(fica).then(() => x.classList.remove(c)); } t.classList.remove('sai', 'some'); t.classList.add('on'); if (parent !== window) FONTES.then(() => parent.postMessage({ duelo:'pronto' }, location.origin));   /* já há o que ver: a tela de espera do jogo sai */ const sm = $('.sim'), era = palco.dataset.jogo; palco.dataset.jogo = c; if (c === 'some' || era === 'some') { sm.style.visibility = 'hidden'; espera(.3).then(() => { sm.style.visibility = ''; }); } sm.innerHTML = t.dataset.sim || SIM; $('.sim').classList.toggle('dir', !!t.dataset.dir); }
const FUNDO = `<div class="fundo esc" style="background-image:url(${A}titulo.webp)"></div>`, regras = L => `<div class="painel regras">${L.map(([i, s]) => `<div><img src="${A}${i}" alt=""><span>${s}</span></div>`).join('')}</div>`;
const topo = (t, sub = '', dir = '') => `<div class="topo"><button class="volta" data-volta aria-label="Voltar"><img src="${A}ui/ui_voltar.webp" alt=""></button><h1>${t}</h1><p class="sub">${sub}</p>${dir}</div>`;
document.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && !b.disabled) { b.classList.add('aperta'); setTimeout(() => b.classList.remove('aperta'), 130); } });
// toque de demonstração (vídeo): aperta de verdade o botão
async function toca(b) { b.classList.add('aperta'); await espera(.13); b.classList.remove('aperta'); b.click(); }
// espera a pessoa tocar num dos botões; no vídeo, toca sozinho depois de um tempo
const escolha = (bs, auto, depois) => new Promise(ok => { const L = [].concat(bs), f = e => { for (const b of L) b.removeEventListener('click', f); ok(e.currentTarget); }; for (const b of L) b.addEventListener('click', f); if (AUTO && auto) espera(depois).then(() => toca(auto)); });

const cartao = ({ nome, estado, arte, cor, pos = 'center', selo }, tag = 'button', extra = '') => `<${tag} class="cartao" ${extra} style="--c:${cor}"><div class="arte" style="background-image:url(${A}${arte});background-position:${pos}"></div><div class="tx"><b>${nome}</b><span>${estado}</span></div>${selo ? `<div class="selo">${selo}</div>` : ''}</${tag}>`;
// o saguão de exemplo só aparece no vídeo (?auto=1): os botões dele não funcionam. Quem joga vai direto à primeira escolha
const entrada = async (t, s) => { if (!AUTO) { FONTES.then(() => { window.__PRONTO = true; }); return; } mostra(t); await comecou(); await escolha($('[data-pvp]', t), $('[data-pvp]', t), s); };
function saguao(m) { return tela('saguao', `<div class="fundo" style="background-image:url(${A}fundo_vila.webp)"></div>
  <div class="alto"><span class="pil"><img src="${A}loja/essencia.webp" alt="essência">640</span><span class="pil"><img src="${A}loja/diamante.webp" alt="diamantes">12</span><div style="flex:1"></div><span class="volta"><img src="${A}ui/ui_engrenagem.webp" alt="configurações"></span></div>
  <div class="esq"><div class="bt ma"><span>Montar defesa</span></div>${[['loja/diamante', 'Loja'], ['ui/ui_missoes', 'Missões'], ['ui/ui_trofeu', 'Placar'], ['ui/ui_ajuda', 'Catálogo']].map(([i, n]) => `<div class="mini"><img src="${A}${i}.webp" alt="">${n}</div>`).join('')}</div>
  <div class="dir">${cartao(m, 'button', 'data-pvp')}${cartao({ nome:'Sobrevivência', estado:'Sertão', arte:'modos/sertao.webp', cor:'#5a3216', pos:'50% 42%' }, 'div')}<div class="bt am" style="height:52px;font-size:24px"><span>Jogar</span></div></div>`, 'sag'); }
// escolher 3 entre 4 cartões. L = [[chave, nome, texto, imagem, cores]]
const escolher3 = (nome, titulo, sub, L, R, bot) => tela(nome, `${FUNDO}${topo(titulo, sub)}<div class="corpo">${L.map(([k, n, d, i, c]) => `<button class="bicho" data-k="${k}" style="--a:${c[0]};--b:${c[1]}"><img src="${A}${i}" alt=""><b>${n}</b><span>${d}</span><div class="ok"></div></button>`).join('')}</div><div class="pe">${regras(R)}<button class="bt am" data-pronto><span>${bot}</span></button></div>`, 'menu');
async function tres(t, atual) { const bs = [...t.querySelectorAll('.bicho')], ok = $('[data-pronto]', t), pinta = () => { for (const b of bs) { const on = atual.includes(b.dataset.k); b.classList.toggle('on', on); $('.ok', b).textContent = on ? '✓' : '+'; } ok.disabled = atual.length !== 3; };
  for (const b of bs) b.onclick = () => { const k = b.dataset.k; if (atual.includes(k)) atual = atual.filter(x => x !== k); else if (atual.length < 3) atual = [...atual, k]; pinta(); };
  if (AUTO) atual = atual.slice(0, 1); pinta(); mostra(t); if (AUTO) { await espera(.7); await toca(bs[1]); await espera(.35); await toca(bs[2]); } await escolha(ok, ok, 1); return atual; }

// os dois jogadores frente a frente. lado = { p, horda:[...] | torres:[...], linha }
function frenteAFrente(a, b, fundo, posA = '20% 50%', posB = '90% 50%') { const conteudo = l => l.horda ? l.horda.map(retrato).join('') : l.torres.map(k => `<img src="${A}${TORRE[k].i}" alt="${TORRE[k].n}" style="max-height:42px">`).join('');
  const lado = (c, l, pos) => `<div class="lado ${c}" style="background-image:url(${A}${fundo});background-position:${pos};--v:var(--v${c})"><div class="veu"></div><img class="gente" src="${A}${l.p.cara}" alt=""><div class="nome"><b>${l.p.n}</b><span>${l.linha}</span></div><div class="horda">${conteudo(l)}</div></div>`;
  return tela('vs', `${lado('a', a, posA)}${lado('b', b, posB)}<img class="cruz" src="${A}hud/espadas.webp" alt="contra">`, 'vs'); }
async function mostraVs(t, s = 1.9) { mostra(t, .6); await espera(.05); t.classList.add('vai'); await espera(s); }

async function contagem() { mapas.classList.add('trava'); await espera(.32); const c = el('<div class="conta"></div>', palco); for (const n of ['3', '2', '1', 'Já!']) { const b = el(`<b class="${n === 'Já!' ? 'vai' : ''}">${n}</b>`, c); b.classList.add('on'); await espera(n === 'Já!' ? .1 : .62); if (n === 'Já!') { mapas.classList.remove('trava'); espera(.8).then(() => c.remove()); } else b.remove(); } }
const vida = (c = 'vida') => `<div class="num"><img src="${A}hud/coracao.webp" alt="vida do portão"><span class="${c}">100</span></div>`, ouro = (v, c = 'ouro') => `<div class="num mo" style="color:var(--am)"><img src="${A}hud/moeda.webp" alt="moedas"><span class="${c}">${v}</span></div>`;
const hud = (p, v, din) => `<div class="hud meu"><img class="cara" src="${A}${p.cara}" alt="${p.n}">${v ? vida('v2') : ''}${ouro(din)}</div>`, sair = '<button class="volta" data-volta><span>Sair</span></button>';
const MEDO = { lobisomem:'fogo', calango:'gelo', saci:'mago' };
const carta = k => `<button class="carta" data-k="${k}" aria-label="${BICHO[k].n}" style="--a:${BICHO[k].c[0]};--b:${BICHO[k].c[1]}"><div class="r">${retrato(k)}</div>${moeda(BICHO[k].p)}</button>`;
const metros = s => `<div class="chip"><img src="${A}ui/ui_estrela.webp" alt=""><span class="qm">${s}</span><b class="mt">0 m</b></div>`;
async function fala(t, s, x, y) { const f = el(`<div class="fala" style="left:${x}px;top:${y}px">${s}</div>`, t); await espera(.03); f.classList.add('on'); await espera(1.5); f.classList.remove('on'); await espera(.2); f.remove(); }
const poe = (r, s, v) => { const e = $(s, r); v = String(v); if (e && e.textContent !== v) e.textContent = v; };
// placar da Corrida: uma raia por lado, com o rosto correndo pelas ondas e a onda de cada um ao lado. L = [[classe, nome, retrato]]
const corrida = (L, n) => `<div class="pista" style="--n:${n}">${L.map(([c, nome, cara]) => `<div class="fx ${c}"><b>${nome}</b><div class="tr"><i class="ln"></i><img class="cor" src="${A}${cara}" alt=""></div><span class="od"><i>onda</i> <u>1</u></span></div>`).join('')}</div>`;
function corre(t, s, x, onda, n) { const f = $(`.pista .${s}`, t), p = Math.max(0, Math.min(n, x - 1))/n*100 + '%', o = Math.min(n, Math.max(1, onda)), c = $('.cor', f); c.style.left = $('.ln', f).style.width = p; if (f.onda !== o) { if (f.onda) { c.classList.remove('pulo'); void c.offsetWidth; c.classList.add('pulo'); } f.onda = o; poe(f, '.od u', o); }
  f.x = x; const g = $(`.pista .${s === 'eu' ? 'ele' : 'eu'}`, t); f.classList.toggle('frente', x > (g.x || 1) + .04); g.classList.toggle('frente', (g.x || 1) > x + .04); }   /* o número amarelo é de quem está na frente */
// a moeda do monstro derrubado voa até o contador: a mesma imagem do contador, só mudando de lugar. cofre = o contador de moedas da tela
function moedaVoa(a, cofre) { for (const f of a.S.fx) { if (f.kind !== 'gold' || f.voou || f.t < 0) continue; f.voou = true; if (document.querySelectorAll('.voa').length > 5) continue;
    const [x, y] = a.px(f.x - 16, f.y), i = $('img', cofre), b = i.getBoundingClientRect(), z = b.width, dx = b.left - (x - z/2), dy = b.top - (y - z/2), m = el(`<img class="voa" src="${A}hud/moeda.webp" alt="" style="left:${x - z/2}px;top:${y - z/2}px;width:${z}px">`, document.body);
    m.animate([{ transform:'none', opacity:0 }, { transform:'translateY(-8px)', opacity:1, offset:.15 }, { transform:`translate(${dx*.55}px,${dy*.55 - 26}px) scale(1.15)`, offset:.6, easing:'ease-in' }, { transform:`translate(${dx}px,${dy}px)`, opacity:1 }], { duration:800, delay:200, fill:'backwards', easing:'ease-out' }).onfinish = () => { m.remove(); cofre.classList.remove('pulo'); void cofre.offsetWidth; cofre.classList.add('pulo'); }; } }
// aviso embaixo à esquerda, no lugar da ficha, para não cobrir a estrada nem as torres
// compra no vídeo: espera o dinheiro dar e toca no cartão
async function compra(c, ate = 5) { const lim = Rel.agora() + ate*1000; await espera(.05); while (c.classList.contains('sem') && Rel.agora() < lim) await espera(.05); await toca(c); }
async function aviso(t, s, dur, onde = 'left:var(--e);bottom:6px') { const c = onde.includes('6px') && !onde.includes('36px') && !onde.includes('42px') ? $('.chip', t) : null; if (c) c.style.visibility = 'hidden'; const a = el(`<div class="aviso" role="status" style="${onde}">${s}</div>`, palco); a.tira = () => { a.remove(); if (c) c.style.visibility = ''; }; await espera(.03); a.classList.add('on'); if (dur) { await espera(dur); a.tira(); } return a; }

// so = [[número, texto]]: quando a diferença foi grande, mostra só o que a pessoa fez. dica = [imagem, texto] no lugar do prêmio
function resultado({ titulo, a, b, linhas, premio, bts, so, porque, dica = ['ui/ui_trofeu.webp', premio] }) { const g = (x, l) => x === l ? ' class="g"' : '';
  return tela('fim', `${FUNDO}<h2>${titulo}</h2>${porque ? `<p class="pq">${porque}</p>` : ''}<div class="placar painel"><div class="c meu"><img src="${A}${a.cara}" alt=""><span>${a.n}</span></div>${so ? `<div class="so">${so.map(([n, t]) => `<b>${n}</b><span>${t}</span>`).join('')}</div>` : `<table class="${linhas.length > 2 ? 'r4' : ''}">${linhas.map(([m, x, y, q]) => `<tr><td${g(q, 0)}>${x}</td><td class="m">${m}</td><td${g(q, 1)}>${y}</td></tr>`).join('')}</table>`}<div class="c rival"><img src="${A}${b.cara}" alt="" style="transform:scaleX(-1)"><span>${b.n}</span></div></div>
  <div class="pe"><div class="painel"><img src="${A}${dica[0]}" alt=""><span>${dica[1]}</span></div>${bts.map(([n, c, d]) => `<button class="bt ${c}" data-${d}><span>${n}</span></button>`).join('')}</div>`, 'menu fim'); }
// o vídeo só começa com o saguão já inteiro na tela
const comecou = async () => { await Promise.all([espera(.4), FONTES]); window.__PRONTO = true; };
const fimDoVideo = () => { window.__FIM = true; };
// volta ao saguão recarregando: protótipo sempre começa limpo
document.addEventListener('click', e => { if (e.target.closest('[data-volta],[data-sai]')) { window.__saiu?.(); if (parent !== window) { parent.postMessage('pvp-modos', '*'); parent.postMessage({ duelo:'sair' }, location.origin); } else location.href = '../'; } else if (e.target.closest('[data-inicio]')) location.reload(); });
const TELA_CARGA = () => tela('carga', `${FUNDO}<div style="position:absolute;left:0;right:0;top:42%;text-align:center" class="li"><div style="font-size:22px;margin-bottom:16px">Carregando</div><span class="pontos"><i></i><i></i><i></i></span></div><div class="canto">${sair}</div>`);   // com saída: se a internet cair aqui, a vila insiste sozinha, mas a pessoa pode ir embora
const carregando = async (...as) => { mostra(TELA_CARGA()); await Promise.all(as.map(a => a.pronta())); await document.fonts.ready; };
// as vilas baixam por trás das escolhas. traz(nomes): já pede a arte do que foi escolhido (monstros; na Corrida, também as torres). espera(nomes): antes da partida; só mostra Carregando se ainda faltar
function porTras(...as) { const abriram = Promise.all(as.map(a => a.pronta())).then(() => { for (const a of as) a.para(true); }), traz = ks => abriram.then(() => Promise.all(as.map(a => a.J.__leve?.traz(ks))));
  return { traz, espera:async ks => { let ok = false; const tudo = Promise.all([traz(ks), document.fonts.ready]).then(() => { ok = true; }); await Promise.race([tudo, espera(.1)]); if (!ok) { mostra(TELA_CARGA()); await tudo; } } }; }
