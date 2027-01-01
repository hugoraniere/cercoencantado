// Só na Dupla contra o Robô, e só neste aparelho: o Robô passa uma parte das moedas dos abates dele para quem joga. As regras que o servidor importa não mudam.
// Por quê: o Robô constrói sem parar nos melhores lugares e ganhava o dobro de moedas de quem está aprendendo. Medido com ferramentas/dupla-equilibrio.mjs '{"divide":...}'
export const DIVIDE = .15;
export function divide(jogo, robo, quanto = DIVIDE) { const passo = jogo.passo.bind(jogo), eu = 1 - robo; jogo.passo = () => { const antes = jogo.abates[robo]; passo(); const v = (jogo.abates[robo] - antes)*quanto; if (v) for (const L of [jogo.carteira, jogo.ganho]) { L[robo] -= v; L[eu] += v; } }; }
// Começo mais leve contra o Robô (aprovado pelo Hugo em 01/01): só a 3ª onda (75% da vida) e a 4ª (85%); o resto é igual. Para desligar: LEVE_LIGADO = false. Medido com ferramentas/dupla-nivel.mjs
// rampa: uma linha por onda, [1 = um monstro por vez ou 2 = o par, fração da vida, moedas de cada um], como no AJUSTE de mundo-dupla.js. Entre pessoas vale sempre a de lá
export const LEVE_LIGADO = true, LEVE = { rampa:[[1, .8, 2], [2, .7, 1], [2, .75, 1], [2, .85, 1]] };
// chamar em toda partida, antes do primeiro passo: a mesma vila serve à partida seguinte, que pode ser com uma pessoa
const DE_LA = new WeakMap();
export function alivia(onda, comRobo, liga = LEVE_LIGADO) { if (!DE_LA.has(onda)) DE_LA.set(onda, onda.AJUSTE.rampa); onda.AJUSTE.rampa = comRobo && liga ? LEVE.rampa : DE_LA.get(onda); }
