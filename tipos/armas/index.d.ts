export { BASICAS } from "./basicas.js";
export type Arquetipo = import("./arquetipos.js").Arquetipo;
export type DefinicaoArma = import("./registro.js").DefinicaoArma;
export type OpcoesArma = import("./registro.js").OpcoesArma;
export { ARQUETIPOS, IDS_ARQUETIPOS, arquetipo, encaixeDoLado } from "./arquetipos.js";
export { registrarArma, validarArma, listarArmas, definicaoArma, criarArma, pontosDaArma, normalizarArmas, armasDasMaos, prenderArmas, equiparArmas, centroDoPunho, quaternionEncaixe, PADRAO_ARMAS } from "./registro.js";
