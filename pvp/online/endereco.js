// O único lugar que liga o online. SERVIDOR vazio = desligado: a tela diz isso e oferece o robô.
export const SERVIDOR = 'wss://cerco-ao-vivo.hugoraniere.workers.dev';   // exemplo: 'wss://cerco-ao-vivo.NOME.workers.dev'
export const ROBO = '../';       // página do treino com robô; vazio = sem o botão
export const CONVITE = 'https://cercoencantado.com.br/jogar/?sala=';    // começo do link que a camada dentro do jogo manda ao amigo, antes do código; fora dela, ou vazio, o link é o desta página
export const JOGO = 2043526141;        // número da versão das contas (jogo e regras), posto pelo pacote: os dois celulares só jogam se for o mesmo
export const VILA = '../../jogar/';       // para onde "Voltar para a vila" leva; vazio = recarrega esta página
