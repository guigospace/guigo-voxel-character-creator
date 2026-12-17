// guigo-voxel-character-creator — API pública.
/** @typedef {import('./personagem.js').Personagem} Personagem */
export { OPCOES, PALETAS, CONJUNTOS, conjunto, PADRAO, RACAS, PERSONAGENS, normalizar, aleatorioConfig } from './opcoes.js';
export { criarPersonagem } from './personagem.js';
export { registrarClipes, criarClipes } from './animacoes/base.js';
export { criarVida, formasDoTexto } from './vida.js';
export * from './armas/index.js';
export { npcAleatorio, multidao, RACAS_NPC, PAPEIS_NPC } from './npc.js';
export { retrato, retratoPNG, retratosEmLote, liberarRetratos } from './retrato.js';
export { FORMAS_BOCA, CICATRIZES, PINTURAS, montarRosto, geometriasRosto } from './rosto.js';
export { contexto, malhasTronco, parteCapa, partePerna, parteBraco, parteCabeca, malhaRosto, malhaCabelo, partesAsas, parteRabo } from './partes.js';
