// O Robô fácil da Horda. Mora fora de robos.js de propósito: robos.js entra no número das contas do online (pvp-rede/ferramentas/contas.mjs), e mudar lá separaria quem está com a versão antiga aberta.
// Escolhe qualquer bicho, em qualquer estrada, e às vezes esquece (folga). sobra: não faz fila no portão de quem já apanha (força a mais em campo que ele se permite).
// trava: com o próprio portão ainda inteiro aos 40 s ele esquece mais, para o novato conseguir tirar pontos. Medido com ferramentas/simular.mjs facil (01/01)
(() => { const F = Robos.JEITOS.facil = { nome:'Fácil', fraco:true, folga:.3, sobra:40, trava:.5, joga(P, l, sorte, ks) { const [a, b] = Robos.olha(P, l), travado = P.t > 40 && P.lados[l].portao > 99;
  if (a.eu + b.eu > a.ele + b.ele + F.sobra || sorte() < F.folga + (travado ? F.trava : 0)) return; P.escolhe(l, ks[Math.floor(sorte()*4)], +(sorte() < .5)); } }; })();
