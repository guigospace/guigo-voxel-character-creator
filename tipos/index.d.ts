export { criarPersonagem } from "./personagem.js";
export type Personagem = import("./personagem.js").Personagem;
export { OPCOES, PALETAS, CONJUNTOS, conjunto, PADRAO, RACAS, normalizar, aleatorioConfig } from "./opcoes.js";
export { registrarClipes, criarClipes } from "./animacoes/base.js";
export { contexto, malhasTronco, parteCapa, partePerna, parteBraco, parteCabeca, malhaRosto, malhaCabelo, partesAsas, parteRabo } from "./partes.js";
