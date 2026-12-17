// armas/index.js — pacote de armas: arquétipos, registro, as 10 armas básicas e as animações de uso.
// Importar este módulo registra as armas básicas e as animações de arma (registrarClipes).
export { ARQUETIPOS, IDS_ARQUETIPOS, arquetipo, encaixeDoLado } from './arquetipos.js';
export {
  registrarArma, validarArma, listarArmas, definicaoArma, criarArma, pontosDaArma,
  normalizarArmas, armasDasMaos, prenderArmas, equiparArmas, centroDoPunho, quaternionEncaixe, PADRAO_ARMAS,
} from './registro.js';
export { BASICAS } from './basicas.js';
import '../animacoes/armas.js';
/** @typedef {import('./arquetipos.js').Arquetipo} Arquetipo */
/** @typedef {import('./registro.js').DefinicaoArma} DefinicaoArma */
/** @typedef {import('./registro.js').OpcoesArma} OpcoesArma */
