// O lado do aparelho: fala com o servidor e anda a partida só com os turnos que chegaram. Os dois aparelhos fazem as mesmas contas na mesma ordem.
import { PASSOS, TURNO, VERSAO } from './regras/comum.mjs?v=49f77df0'; import { JOGO } from './endereco.js?v=49f77df0';
const PROVA = 10, CALADO = 2000, CALADO_FILA = 5000, CALADO_SALA = 12000;   // turnos entre provas; ms sem ouvir nada até religar, na partida e na procura
const FOLGA_MAX = 8, CORRE = 15, dorme = ms => new Promise(r => setTimeout(r, ms));   // turnos: maior folga; atraso em que o jogo corre para alcançar
// o lugar na sala, enquanto esta aba viver: o celular pode descartar a página quando a pessoa vai mandar o link
const LUGAR = 'cerco-sala', PASSA = ['calma', 'lotado', 'fora-do-ar']; export const TENTA = [...PASSA, 'cheia'];   // PASSA: recusas que se resolvem tentando de novo
const lembra = x => { try { if (x) sessionStorage.setItem(LUGAR, JSON.stringify({ codigo:x.codigo, chave:x.chave, modo:x.modo, visita:x.visita, em:Date.now() })); else sessionStorage.removeItem(LUGAR); } catch { /* sem memória: só não volta */ } };
export const guardaCodigo = codigo => lembra({ codigo });   // ainda sem lugar na sala: recarregar antes de entrar não perde o convite
export const lembrado = () => { try { const x = JSON.parse(sessionStorage.getItem(LUGAR)); return x && Date.now() - x.em < 22*60000 ? x : null; } catch { return null; } };
const sorteio = () => Math.floor(Math.random()*4294967296);
export class Rede {
  // servidor vazio: a fila do servidor deste computador (testes). Com servidor: sala por código; sem codigo, cria uma
  constructor({ quem, servidor = '', codigo = '' }) {
    Object.assign(this, { quem, servidor, codigo, modo:'', segura:false, visita:!!codigo, morto:false, retoma:false, semente:null, quedas:[], ws:null, chave:null, pedido:null, lado:0, ritmo:1, jogo:null, valendo:false, acabou:false });
    Object.assign(this, { turnos:new Map(), chegou:0, feito:0, sub:0, sobra:0, q:0, pend:[], preparado:null, atrasos:[], folga:1, ouvi:0, tentando:false, falhas:0 });
    Object.assign(this, { avisos:new Set(), log:[], esperas:[], religou:0, parado:0, buraco:0, buracos:0, maiorBuraco:0 }); this.vigias = [setInterval(() => this.vigia(), 400), setInterval(() => { if (this.servidor && (!this.valendo || this.acabou) && !this.morto && this.ws?.readyState === 1) this.ws.send('ping'); }, 5000)];
    if (servidor) { document.addEventListener('visibilitychange', () => this.olha()); addEventListener('resize', () => this.estou()); addEventListener('pagehide', () => this.ws?.close()); }   // o navegador pode guardar a página trocada com a ligação aberta: sem isto, o outro não fica sabendo que a pessoa foi embora
  }
  // segura: entrou na sala, mas a vila ainda não carregou. A partida só começa depois de solta()
  solta() { this.segura = false; this.estou(); }
  // A pessoa foi mandar o link: solta a ligação e a retoma na volta. A partida só começa com os dois na tela e com o celular deitado
  get longe() { return !!this.servidor && this.semente == null && !!this.chave && document.hidden; }
  estou() { if (!this.segura && this.chave && (!this.valendo || this.acabou) && !this.morto && !document.hidden && innerWidth >= innerHeight) this.manda({ o:'aqui' }); }
  olha() {
    if (this.morto) return; if (this.longe) { const ws = this.ws; this.ws = null; ws?.close(); return; } if (document.hidden) return;
    if (this.acabou) { this.ouvi = performance.now(); if (this.ws?.readyState === 1) this.ws.send('ping'); this.estou(); } else if (this.semente == null) { if (!this.ws) this.religa(); else this.estou(); }
  }
  ouve(f) { this.avisos.add(f); return () => this.avisos.delete(f); }
  proxima(...os) { return new Promise(ok => { const tira = this.ouve(m => { if (os.includes(m.o)) { tira(); ok(m); } }); }); }   // a próxima mensagem de um destes tipos
  conta(m) { for (const f of [...this.avisos]) f(m); }
  manda(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }

  // ---- ligação ----
  liga() { this.ouvi = performance.now(); return new Promise((ok, erro) => {
    const ws = this.ws = new WebSocket(this.servidor ? `${this.servidor}/${this.codigo ? 'entrar/' + this.codigo : 'criar/' + this.pedido.modo}` : `${location.origin.replace('http', 'ws')}/sala?quem=${this.quem}`); ws.onopen = () => { this.ouvi = performance.now(); ok(); };
    ws.onmessage = e => { if (ws === this.ws) { if (e.data === 'pong') this.ouvi = performance.now(); else this.recebe(JSON.parse(e.data)); } }; ws.onclose = e => { erro(new Error('caiu')); if (ws !== this.ws) return; if (e.reason === 'outra') this.recebe({ o:'erro', por:'outra' }); else if (!this.acabou) { this.quedas.push([this.feito, 'fechou ' + e.code]); this.religa(); } else if (!this.morto) this.recebe({ o:'fechou' }); }; }); }
  procura(modo, nome, horda) {
    this.modo = modo; this.pedido = { o:'entra', v:VERSAO, modo, ...(this.servidor ? { jogo:window.__jogoN || JOGO } : { nome }), horda, n:sorteio() }; this.liga().then(() => this.apresenta(), () => {}); }
  // quem sou eu? O dono de um lugar mostra a chave; quem chega pede para entrar. novo: esta página ainda não tem a partida
  apresenta() { this.manda(this.chave ? { o:'volta', chave:this.chave, t:this.chegou, ...(this.semente == null ? { novo:true } : {}) } : this.pedido); }
  denovo(horda) { this.manda({ o:'denovo', horda, n:sorteio() }); }
  // sair no meio: guardado, para ir de novo se a ligação cair bem nessa hora
  sai() { this.saindo = true; this.manda({ o:'sai' }); }
  // o convidado que desiste antes de começar só desliga: "sai" fecharia a sala de quem o chamou. O lugar dele se abre em 30 s
  fecha() { lembra(null); if (!this.visita || this.semente != null || this.contra === 'pessoa') this.manda({ o:'sai' }); this.acabou = this.morto = true; this.ws?.close(); }
  // Uma tentativa por vez, cada vez mais espaçadas; só volta ao começo quando o servidor responde. Sem sala ainda, pede para entrar na fila de novo
  async religa() {
    if (this.tentando || this.acabou || this.longe) return; this.tentando = true;
    while (!this.acabou && !this.longe) {
      if (this.servidor && !this.chave && this.falhas >= 4) { this.recebe({ o:'erro', por:'fora-do-ar' }); break; }
      const velho = this.ws; this.ws = null; velho?.close(); if (this.falhas) await dorme(Math.min(2000, 300*1.6**(this.falhas - 1))); this.falhas++;
      try { await Promise.race([this.liga(), dorme(4000).then(() => { throw 0; })]); this.apresenta(); this.religou++; break; } catch { /* tenta de novo */ }
    }
    this.tentando = false; if (!this.acabou && !this.longe && (!this.ws || this.ws.readyState > 1)) this.religa();
  }
  vigia() {
    if (this.morto) return this.vigias.forEach(clearInterval);
    if (this.servidor && this.acabou && !this.morto && performance.now() - this.ouvi > CALADO_SALA) return this.recebe({ o:'fechou' });   // na tela de resultado
    const calado = this.valendo ? CALADO : this.servidor ? CALADO_SALA : this.chave ? Infinity : CALADO_FILA; if (this.ws && !this.acabou && !this.tentando && performance.now() - this.ouvi > calado) { this.quedas.push([this.feito, 'calado ' + Math.round(performance.now() - this.ouvi)]); this.religa(); }
  }
  get online() { return this.ws?.readyState === 1 && !this.tentando && performance.now() - this.ouvi < CALADO; }

  // ---- mensagens ----
  recebe(m) {
    const agora = performance.now(); this.ouvi = agora; if (Array.isArray(m)) { this.falhas = 0; this.guarda(m[0], m[1]); this.chegou = Math.max(this.chegou, m[0]); return this.mede(m[0], agora); }
    if (m.o === 'sala') { this.falhas = 0; if (m.semente === this.semente && !this.acabou) return this.pronto(); this.nova(m); }
    else if (m.o === 'codigo') { this.falhas = 0; this.chave = m.chave; this.codigo = m.codigo; lembra({ ...m, modo:this.modo, visita:this.visita }); }
    else if (m.o === 'erro' || m.o === 'fechou') { if (m.o === 'erro' && this.chave && PASSA.includes(m.por)) return; m = this.acabaMal(m); } else if (m.o === 'ja') this.valendo = true; else if (m.o === 'fim') { this.acabou = true; lembra(null); }
    else if (m.o === 'aqui') return this.estou(); else if (m.o === 'fila') this.falhas = 0; else if (m.o === 'nao') this.pend = this.pend.filter(x => x.q !== m.q); else if (m.o === 'lote') this.alcanca(m);
    this.conta(m);
  }
  // a sala acabou para este aparelho. No meio da partida vira um fim, para a tela nunca ficar presa
  acabaMal(m) { const meio = this.semente != null && !this.acabou; this.acabou = this.morto = true; if (!meio && this.codigo && TENTA.includes(m.por)) guardaCodigo(this.codigo); else lembra(null); return meio ? { o:'fim', v:-1, por:m.por === 'outra' ? 'outra' : 'expirou' } : m; }
  // partida nova, a primeira ou a revanche: tudo da anterior é esquecido
  nova(m) {
    this.modo = m.modo || this.modo; lembra(this.servidor ? { codigo:this.codigo, chave:m.chave, modo:this.modo, visita:this.visita } : null); Object.assign(this, { semente:m.semente, chave:m.chave, lado:m.lado, ritmo:m.ritmo, jogo:null, valendo:false, acabou:false, saindo:false, preparado:null, final:null });
    Object.assign(this, { turnos:new Map(), chegou:0, feito:0, sub:0, sobra:0, q:0, pend:[], atrasos:[], folga:1, buraco:0, log:[], esperas:[], parado:0, buracos:0, maiorBuraco:0 });
  }
  pronto(h = this.preparado) { this.preparado = h; if (h != null) this.manda({ o:'pronto', h }); }
  alcanca(m) {
    this.falhas = 0; this.q = Math.max(this.q, m.q || 0);   /* a página recarregou: continua a contagem de onde o servidor parou, senão ele descarta as jogadas novas */ for (const [t, L] of m.j) this.guarda(t, L); this.chegou = Math.max(this.chegou, m.ate); this.atrasos = [];
    this.pend = this.pend.filter(x => x.q > m.q || [...this.turnos.values()].some(L => L.some(([p, q]) => p === this.lado && q === x.q)));   // as que o servidor já tem ficam até a partida passar por elas
    for (const x of this.pend) if (x.q > m.q) this.manda({ o:'j', q:x.q, j:x.j }); if (this.final) this.manda(this.final); if (this.saindo) this.manda({ o:'sai' });
  }
  guarda(t, L) { if (L && t > this.feito) this.turnos.set(t, L); }
  joga(j) { if (!this.valendo || this.acabou || !this.online) return false; this.aoJogar?.(j); const x = { q:++this.q, j, em:performance.now() }; this.pend.push(x); this.manda({ o:'j', q:x.q, j }); return true; }
  chegouMinha(q) { const i = this.pend.findIndex(x => x.q === q); if (i < 0) return; this.esperas.push(Math.round(performance.now() - this.pend[i].em)); this.pend.splice(i, 1); }

  // ---- a partida anda ----
  // folga: quantos turnos esperar para engolir a variação da rede dos últimos 6 s. Rede boa, folga de 1 turno
  mede(t, agora) { const A = this.atrasos, um = TURNO/this.ritmo; A.push(agora - t*um); if (A.length > 60) A.shift(); this.folga = Math.min(FOLGA_MAX, 1 + (Math.max(...A) - Math.min(...A))/um); }
  // Chamado a cada quadro, com o tempo que passou em segundos. Devolve true quando está correndo para alcançar
  anda(dt) {
    const J = this.jogo; if (!this.valendo || !J || J.fim) return false; const falta = this.chegou - this.feito, por = TURNO/this.ritmo/PASSOS;
    if (falta > CORRE*Math.max(1, this.ritmo) && (this.log.length || this.retoma)) { for (const fim = performance.now() + 12; performance.now() < fim && this.passo();); return this.chegou - this.feito > 2; }
    if (falta <= 0 && this.sub === 0) {
      this.parado += dt; this.sobra = Math.min(this.sobra + dt*1000/por, 1); if (this.sobra >= 1) { this.buraco += dt; this.maiorBuraco = Math.max(this.maiorBuraco, this.buraco); }
    } else { this.sobra += dt*1000/por*(1 + Math.max(-.08, Math.min(.25, (falta - this.folga)*.1))); if (this.buraco > .1) this.buracos++; this.buraco = 0; }
    while (this.sobra >= 1 && this.passo()) this.sobra--; return false;
  }
  passo() {
    const J = this.jogo; if (J.fim) return false;
    if (this.sub === 0) {
      if (this.feito >= this.chegou) return false; const L = this.turnos.get(this.feito + 1); this.turnos.delete(this.feito + 1);
      for (const [p, q, j] of L || []) { J.joga(p, j); if (p === this.lado) this.chegouMinha(q); }
    }
    J.passo(); if (++this.sub === PASSOS || J.fim) { this.sub = 0; this.feito++; if (this.feito % PROVA === 0 || J.fim) this.prova(); } return !J.fim;
  }
  prova() { const J = this.jogo, h = J.digital(), t = this.feito; this.log.push([t, h, J.placar()]); if (J.fim) this.manda(this.final = { o:'fim', t, h, ...J.fim }); else if (this.chegou - t < 3*PROVA) this.manda({ o:'p', t, h }); }   // alcançando depois de uma queda, só as últimas: uma enxurrada seria cortada como abuso
}
