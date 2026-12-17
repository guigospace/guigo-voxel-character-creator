export { criarPersonagem } from "./personagem.js";
export * from "./armas/index.js";
export type Personagem = import("./personagem.js").Personagem;
export { OPCOES, PALETAS, CONJUNTOS, conjunto, PADRAO, RACAS, PERSONAGENS, normalizar, aleatorioConfig } from "./opcoes.js";
export { registrarClipes, criarClipes } from "./animacoes/base.js";
export { criarVida, formasDoTexto } from "./vida.js";
export { FORMAS_BOCA, CICATRIZES, PINTURAS, montarRosto, geometriasRosto } from "./rosto.js";
export { contexto, malhasTronco, parteCapa, partePerna, parteBraco, parteCabeca, malhaRosto, malhaCabelo, partesAsas, parteRabo } from "./partes.js";
