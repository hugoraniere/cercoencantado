// Só na Dupla contra o Robô, e só neste aparelho: o Robô passa uma parte das moedas dos abates dele para quem joga. As regras que o servidor importa não mudam.
// Por quê: o Robô constrói sem parar nos melhores lugares e ganhava o dobro de moedas de quem está aprendendo. Medido com ferramentas/dupla-equilibrio.mjs '{"divide":...}'
export const DIVIDE = .15;
export function divide(jogo, robo, quanto = DIVIDE) { const passo = jogo.passo.bind(jogo), eu = 1 - robo; jogo.passo = () => { const antes = jogo.abates[robo]; passo(); const v = (jogo.abates[robo] - antes)*quanto; if (v) for (const L of [jogo.carteira, jogo.ganho]) { L[robo] -= v; L[eu] += v; } }; }
