// espera.js: quanto o jogo espera por um desenho que não chegou (internet lenta ou caída), e o que entra no lugar. Só a regra, sem tela: ferramentas/testar-espera.mjs prova em node.
// Nunca monstro invisível nem onda presa. Quem falta continua sendo pedido (Carga.pede) para as próximas ondas.
const Espera = (() => {
const ONDA = 6000, BICHO = 6000, CHEFE = 20000, FURA = 2000, REFORCO = [3, 6];   // ms que a onda espera para começar; que cada tipo de monstro e o chefão esperam para entrar; até os outros passarem na frente do chefão; quantos comuns fazem o papel dele, no mínimo e no máximo
// a onda já esperou o bastante? O relógio é um por onda: a contagem zerada chama a onda a cada quadro e não pode recomeçá-lo
function onda(S, agora) { if (!S.esperaOnda || S.esperaOnda.w !== S.wave) S.esperaOnda = { w:S.wave, t:agora }; return agora - S.esperaOnda.t >= ONDA; }
const zera = S => { S.esperaOnda = null; S.falta = {}; };   // a onda começou
const parada = S => !!S && !!(S.esperaOnda || S.falta && Object.keys(S.falta).length);   // alguém está esperando desenho? (quem corta folha se apressa)
// a vez do primeiro da fila (S.list). true: ainda espera. false: pode entrar. O relógio é por tipo: dez aranhas atrasadas esperam 6 s juntas, e não 6 s cada
// j: { tem(x), chefe(kind), comum, chefes, mede(kind) → { hp, gold } }
function fila(S, j, agora) { const L = S.list, x = L[0]; if (!x || j.tem(x)) return false;
  const c = x.kind + (x.tier || ''), F = S.falta || (S.falta = {}), ha = agora - (F[c] ??= agora), ch = j.chefe(x.kind);
  if (!ch || ha >= FURA) { const i = L.findIndex(j.tem); if (i > 0) { L.unshift(...L.splice(i, 1)); return false; } }
  if (ha < (ch ? CHEFE : BICHO)) return true;
  if (!ch) { L[0] = { ...x, kind:j.comum, tier:undefined }; return false; }
  // o chefão não veio: outro que já está no aparelho, ou um reforço de comuns. Nos dois casos, a vida e o ouro do que faltou
  const vale = j.mede(x.kind), outro = j.chefes.find(k => k !== x.kind && j.tem({ kind:k })); if (outro) { L[0] = { ...x, kind:outro, ...vale }; return false; }
  const n = Math.max(REFORCO[0], Math.min(REFORCO[1], Math.round(vale.hp/j.mede(j.comum).hp))), parte = (v, i) => Math.floor(v*(i + 1)/n) - Math.floor(v*i/n);
  L.splice(0, 1, ...Array.from({ length:n }, (_, i) => ({ kind:j.comum, gap:i < n - 1 ? .9 : x.gap, hp:parte(vale.hp, i), gold:parte(vale.gold, i) }))); S.queue += n - 1; return false; }
return { onda, zera, parada, fila, ONDA, BICHO, CHEFE, FURA, REFORCO }; })();
