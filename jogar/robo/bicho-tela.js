// Relógio, telas, arena (o jogo de verdade dentro de um quadro) e botões. Veio de frentes/pvp, só com o que este estilo usa.
// Nada aqui desenha arte: as imagens e as partidas saem do mvp/. Tudo é simulado neste aparelho.
const A = '../assets/', Q = new URLSearchParams(location.search), AUTO = Q.has('auto');
document.documentElement.classList.add('n2');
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

const GENTE = { eu:{ n:'Estrela Guia', cara:'tour/guia.webp' }, lua:{ n:'Mar Calmo', cara:'sertao/quincas0.webp' }, rio:{ n:'Sol Dourado', cara:'sertao/tiao0.webp' }, ceu:{ n:'Céu Claro', cara:'sertao/zefa0.webp' } };
const cara = p => p.cara.startsWith('bicho-') ? p.cara : A + p.cara, retrato = k => k === '?' ? '<i class="nao">?</i>' : `<img src="${A}bestiario/${k}.webp" alt="${BICHO[k].n}">`, moeda = v => `<span class="preco"><img src="${A}hud/moeda.webp" alt="moedas">${v}</span>`;

// ---- arena: o motor do jogo oficial, do tamanho da tela, sem os botões dele; quem manda é o protótipo (mundo.js)
const ENT = +Q.get('entalhe') || 0, U = { u:1, W:568, H:320 }; if (ENT) document.documentElement.style.setProperty('--ent', ENT + 'px');   // ?entalhe=47 imita o recorte da câmera
const mapas = el('<div id="mapas"></div>', document.body);
// a vila só começa a baixar depois das imagens da primeira tela, para a escolha aparecer logo (ou depois deste prazo, em ms)
const PRAZO_TELA = 1200, primeira = new Promise(ok => { addEventListener('load', ok); setTimeout(ok, PRAZO_TELA); });
class Arena { static todas = [];
  constructor() { Arena.todas.push(this); this.caixa = el('<div class="arena"></div>', mapas); this.f = el('<iframe title="partida" tabindex="-1"></iframe>', this.caixa); primeira.then(() => { this.f.src = 'jogo-bicho.html?v=bb074bf4&mapa=campo'; }); const m = () => { this.f.style.width = innerWidth + 'px'; this.f.style.height = innerHeight + 'px'; }; m(); addEventListener('resize', m); }
  get J() { return this.f.contentWindow; } ev(s) { const J = this.J, F = J.__F ||= new Map(); let f = F.get(s); if (!f) { const e = J.document.createElement('script'); e.textContent = s.endsWith('; 0') ? `window.__f = () => { ${s}; }` : `window.__f = () => (${s})`; J.document.head.append(e); e.remove(); f = J.__f; F.set(s, f); } return f(); }   /* sem eval: a página publicada proíbe */ get S() { return this.J.__T.S(); }
  async pronta() { while (!this.J?.__READY || !this.J.__T) await new Promise(r => setTimeout(r, 100));
    this.J.document.getElementById('carga')?.remove(); if (ENT) { const q = this.J.document.getElementById('safe'); if (q) { q.style.left = q.style.right = ENT + 'px'; this.J.dispatchEvent(new this.J.Event('resize')); } }
    this.ev(`drawHUD = drawBanner = drawEnd = drawChance = drawPause = drawTour = drawDica = () => {}; avisar = () => null; hudCaixas = () => window.__caixas || []; habBtns0 = () => []; finish = won => { S.mode = won ? 'won' : 'lost'; S.speed = 1; }; 0`);
    this.ev(TIMES); this.ev(`(${MUNDO})(); 0`); }
  // mapa e caminhos do protótipo
  async mapa(nome) { const im = new this.J.Image(); im.src = new URL(`bicho-campo-${nome}.webp`, location.href).href; await im.decode(); this.J.__im = im; const lugar = this.J.__lugar = new this.J.Image(); lugar.src = new URL('bicho-lugar.webp', location.href).href; await lugar.decode(); this.J.__cam = await (await fetch(`bicho-campo-${nome}.json`)).json(); let s = 7919; this.J.Math.random = () => { s = (s*1103515245 + 12345) % 2147483648; return s/2147483648; };
    this.J.__T.newGame(); this.ev("S.fechada.clear(); S.wave = 0; S.mode = 'wave'; S.queue = 1; S.spawnT = 1e9; S.banner = { text:'', t:9 }; __m.caminhos(__cam); __m.arruma(__im); 0"); this.para(true); }
  get m() { return this.J.__m; }
  // ponto do mapa -> pixel da tela
  px(x, y) { const [a, e, f] = this.ev('[WT.a/DPR, WT.e/DPR, WT.f/DPR]'); return [x*a + e, y*a + f, a]; }
  liga(v) { this.caixa.classList.toggle('on', v); }
  para(v) { if (this.J) this.J.__parado = v; }
}

// ---- telas, sempre deitadas ----
const palco = el('<div id="palco"></div>', document.body); const SIM = 'O adversário é um robô'; el(`<div class="sim">${SIM}</div>`, palco); el('<div id="gire">Vire o celular de lado<br>para jogar<button class="volta" data-volta><span>Voltar</span></button></div>', document.body);
// a letra do jogo antes da tela: em internet lenta, quem chegava pelo link via 2 a 6 s de letra comum. Pede as letras já e segura a tela (por trás do "Abrindo a partida…" do jogo) até elas chegarem, no máximo 6 s
document.documentElement.classList.add('semletra'); const FONTES = Promise.race([Promise.all(['400 20px "Lilita One"', '600 16px Signika', '700 16px Signika'].map(f => document.fonts.load(f))).catch(() => {}), espera(6)]).then(() => document.documentElement.classList.remove('semletra'));
// letra de 12 px e toque de 44 px no menor celular (568 x 320); em tela maior tudo cresce junto
function ajusta() { U.u = Math.max(1, Math.min(innerWidth/660, innerHeight/340)); U.W = innerWidth/U.u; U.H = innerHeight/U.u; palco.style.cssText = `width:${U.W}px;height:${U.H}px;transform:scale(${U.u})`; } addEventListener('resize', ajusta); ajusta();
const retangulo = e => { const b = e.getBoundingClientRect(); return [b.left - 6, b.top - 6, b.width + 12, b.height + 12]; };
function tela(nome, html, cl = '') { return el(`<section class="tela ${cl}" data-t="${nome}">${html}</section>`, palco); }
// a tela velha fica embaixo até a nova cobrir; se a nova é a partida, a velha se apaga por cima dela. Assim nunca há buraco nem um botão sobre o outro
function mostra(t, fica = .25) { const c = t.classList.contains('jogo') ? 'some' : 'sai'; for (const x of palco.querySelectorAll('.tela.on')) if (x !== t) { x.classList.replace('on', c); espera(fica).then(() => x.classList.remove(c)); } t.classList.remove('sai', 'some'); t.classList.add('on'); if (parent !== window && !Q.has('rede')) FONTES.then(() => parent.postMessage({ duelo:'pronto' }, location.origin));   /* já há o que ver: a tela de espera do jogo sai */ const sm = $('.sim'), era = palco.dataset.jogo; palco.dataset.jogo = c; if (c === 'some' || era === 'some') { sm.style.visibility = 'hidden'; espera(.3).then(() => { sm.style.visibility = ''; }); } sm.innerHTML = t.dataset.sim || SIM; $('.sim').classList.toggle('dir', !!t.dataset.dir); }
const FUNDO = `<div class="fundo esc" style="background-image:url(${A}titulo.webp)"></div>`, regras = L => `<div class="painel regras">${L.map(([i, s]) => `<div><img src="${A}${i}" alt=""><span>${s}</span></div>`).join('')}</div>`;
const topo = (t, sub = '', dir = '') => `<div class="topo"><button class="volta" data-volta aria-label="Voltar"><img src="${A}ui/ui_voltar.webp" alt=""></button><h1>${t}</h1><p class="sub">${sub}</p>${dir}</div>`;
document.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && !b.disabled) { b.classList.add('aperta'); setTimeout(() => b.classList.remove('aperta'), 130); } });
// toque de demonstração (vídeo): aperta de verdade o botão
async function toca(b) { b.classList.add('aperta'); await espera(.13); b.classList.remove('aperta'); b.click(); }
// espera a pessoa tocar num dos botões; no vídeo, toca sozinho depois de um tempo
const escolha = (bs, auto, depois) => new Promise(ok => { const L = [].concat(bs), f = e => { for (const b of L) b.removeEventListener('click', f); ok(e.currentTarget); }; for (const b of L) b.addEventListener('click', f); if (AUTO && auto) espera(depois).then(() => toca(auto)); });

// os dois jogadores frente a frente. lado = { p, horda:[...], linha }
function frenteAFrente(a, b, fundo, posA = '20% 50%', posB = '90% 50%') { const lado = (c, l, pos) => `<div class="lado ${c}" style="background-image:url(${A}${fundo});background-position:${pos};--v:var(--v${c})"><div class="veu"></div><img class="gente" src="${cara(l.p)}" alt=""><div class="nome"><b>${l.p.n}</b><span>${l.linha}</span></div><div class="horda">${l.horda.map(retrato).join('')}</div></div>`;
  return tela('vs', `${lado('a', a, posA)}${lado('b', b, posB)}<img class="cruz" src="${A}hud/espadas.webp" alt="contra">`, 'vs'); }
async function mostraVs(t, s = 1.9) { mostra(t, .6); await espera(.05); t.classList.add('vai'); await espera(s); }

async function contagem() { mapas.classList.add('trava'); await espera(.32); const c = el('<div class="conta"></div>', palco); for (const n of ['3', '2', '1', 'Já!']) { const b = el(`<b class="${n === 'Já!' ? 'vai' : ''}">${n}</b>`, c); b.classList.add('on'); await espera(n === 'Já!' ? .1 : .62); if (n === 'Já!') { mapas.classList.remove('trava'); espera(.8).then(() => c.remove()); } else b.remove(); } }
const sair = '<button class="volta" data-volta><span>Sair</span></button>';
const escreve = (r, s, v) => { const e = $(s, r); v = String(v); if (e && e.textContent !== v) e.textContent = v; };
function resultado({ titulo, a, b, linhas, premio, bts, porque }) { const g = (x, l) => x === l ? ' class="g"' : '';
  return tela('fim', `${FUNDO}<h2>${titulo}</h2>${porque ? `<p class="pq">${porque}</p>` : ''}<div class="placar painel"><div class="c meu"><img src="${cara(a)}" alt=""><span>${a.n}</span></div><table class="${linhas.length > 2 ? 'r4' : ''}">${linhas.map(([m, x, y, q]) => `<tr><td${g(q, 0)}>${x}</td><td class="m">${m}</td><td${g(q, 1)}>${y}</td></tr>`).join('')}</table><div class="c rival"><img src="${cara(b)}" alt="" style="transform:scaleX(-1)"><span>${b.n}</span></div></div>
  <div class="pe"><div class="painel"><img src="${A}ui/ui_trofeu.webp" alt=""><span>${premio}</span></div>${bts.map(([n, c]) => `<button class="bt ${c}" data-inicio><span>${n}</span></button>`).join('')}</div>`, 'menu fim'); }
// medição da partida contra o robô: a página de fora é o jogo (online.js repassa). dados() = o que a pessoa fez. Devolve quem fecha; sair no meio conta como 'saiu' (data-volta)
const avisaJogo = (a, v, n) => { (window.__resumos ??= []).push(a); if (parent !== window) parent.postMessage({ duelo:'ev', n, a, v }, location.origin); };
function medePartida(modo, dados) { const ini = Rel.agora(), id = Math.random().toString(36).slice(2, 8), seg = () => Math.round((Rel.agora() - ini)/100)/10;
  avisaJogo(`comecou ${modo} robo`); let vivo = true;
  const fecha = (r, por) => { if (!vivo) return; vivo = false; window.__saiu = null; const s = seg(); if (por) avisaJogo(`fim ${modo} robo ${r === 'venceu' ? 'ganhou' : r} ${por}`, s); avisaJogo(JSON.stringify({ id, m:modo, c:'robo', r, ...dados() }), s, 'resumo'); };
  // quem some sem tocar em Voltar (fechou a aba, o iPhone fechou o app) também conta: quando a página some, e a cada 30 s, sai um resumo parcial com r:'saiu' e o mesmo id (vale a última linha de cada id)
  let foi = ''; const parcial = () => { if (!vivo) return; try { const j = JSON.stringify({ id, m:modo, c:'robo', r:'saiu', ...dados() }); if (j !== foi) { foi = j; avisaJogo(j, seg(), 'resumo'); } } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.hidden) parcial(); }); addEventListener('pagehide', parcial); const pulso = setInterval(() => { if (vivo) parcial(); else clearInterval(pulso); }, 30000);
  window.__saiu = () => fecha('saiu'); return fecha; }
// o vídeo só começa com o saguão já inteiro na tela
const comecou = async () => { await Promise.all([espera(.4), FONTES]); window.__PRONTO = true; };
const fimDoVideo = () => { window.__FIM = true; };
// volta ao saguão recarregando: protótipo sempre começa limpo
document.addEventListener('click', e => { if (e.target.closest('[data-volta]')) { window.__saiu?.(); if (parent !== window) { parent.postMessage('pvp-modos', '*'); parent.postMessage({ duelo:'sair' }, location.origin); } else location.reload(); } else if (e.target.closest('[data-inicio]')) location.reload(); });
// o som da partida mora no quadro da vila; o navegador só o libera durante um toque da pessoa, e o toque é aqui fora
const som = f => { for (const a of Arena.todas) { const s = a.J?.SFX; if (s) f(s); } }; for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, e => { som(s => s.unlock()); if (ev === 'click' && e.target.closest('button')) som(s => s.play('toque')); }, true);
const TELA_CARGA = () => tela('carga', `${FUNDO}<div style="position:absolute;left:0;right:0;top:42%;text-align:center" class="li"><div style="font-size:22px;margin-bottom:16px">Carregando</div><span class="pontos"><i></i><i></i><i></i></span></div><div class="canto">${sair}</div>`);
// espera a promessa; só mostra Carregando se ela ainda não terminou
async function carregando(p) { let ok = false; const tudo = Promise.all([p, document.fonts.ready]).then(() => { ok = true; }); await Promise.race([tudo, espera(.1)]); if (!ok) { mostra(TELA_CARGA()); await tudo; } }
