// O que servidor, aparelho e juiz têm de saber igual.
export const DT = 1/30, PASSOS = 3, TURNO = 100, VERSAO = 1;   // um turno = 3 passos de 1/30 s = 100 ms
// limite: quanto a partida dura, em segundos, pela conta das páginas. teto: a partir de quando o servidor encerra uma partida que não acaba; nunca menor que o limite de uma página que ainda esteja no ar
export const MODOS = {
  horda:{ mapa:'campo', bichos:['mapinguari', 'aranha', 'capelobo', 'caipora'], limite:210, teto:300, espera:20 },
  cerco:{ mapa:'sertao', bichos:['lobisomem', 'calango', 'saci'], limite:330, teto:330, espera:20 },
  // na Corrida ninguém manda monstro: a pessoa escolhe 3 torres. Quanto dura quem diz é regras/corrida.mjs
  corrida:{ mapa:'pantano', bichos:[], torres:['mira', 'fogo', 'gelo', 'mago', 'alqui', 'druida'], limite:300, teto:300, espera:20 } };
// o que o servidor deixa passar. É mais largo que o que a página oferece (bichos), para liberar monstro novo sem trocar o servidor; monstro fora da lista antiga (BASE) só entre páginas da mesma versão
export const BASE = { horda:MODOS.horda.bichos.slice(), cerco:MODOS.cerco.bichos.slice(), corrida:MODOS.corrida.torres.slice() };
export const ACEITOS = ['mapinguari', 'aranha', 'capelobo', 'caipora', 'lobisomem', 'calango', 'saci', 'corposeco', 'sapo', 'ipupiara'], aceitos = modo => modo === 'horda' ? ACEITOS : MODOS[modo].torres || MODOS[modo].bichos;   // na Corrida, as 3 escolhas são torres
export const PRECO = { mapinguari:[40, 1], aranha:[80, 2], capelobo:[40, 1], caipora:[40, 1], lobisomem:[35, 1], calango:[110, 3], saci:[45, 1] };   // preço e quantos vêm
export const TORRES = ['mira', 'fogo', 'gelo', 'mago'];
export const mistura = (...n) => { let h = 2166136261; for (const x of n) { h = Math.imul(h ^ x, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; } return h >>> 0; };
export function digital(L) { const f = new Uint32Array(new Float64Array(L).buffer); let h = 2166136261; for (let i = 0; i < f.length; i++) { h = Math.imul(h ^ f[i], 16777619); h ^= h >>> 15; } return h >>> 0; }
// jogada bem formada? (se dá para pagar, quem responde é a partida, igual nos dois aparelhos)
const lugar = i => Number.isInteger(i) && i >= 0 && i < 40;
const FORMAS = { m:(j, modo) => j.length === 2 && !MODOS[modo].torres && aceitos(modo).includes(j[1]), t:(j, modo) => j.length === 3 && lugar(j[1]) && (MODOS[modo].torres || TORRES).includes(j[2]), s:j => j.length === 2 && lugar(j[1]), f:j => j.length === 2 && [0, 1, 2, 3].includes(j[1]),
  e:(j, modo) => modo === 'cerco' && j.length === 2 && ['defesa', 'horda'].includes(j[1]), u:(j, modo) => modo === 'cerco' && j.length === 3 && lugar(j[1]) && lugar(j[2]) };
export const jogadaOk = (j, modo) => Array.isArray(j) && typeof j[0] === 'string' && Object.hasOwn(FORMAS, j[0]) && FORMAS[j[0]](j, modo);
