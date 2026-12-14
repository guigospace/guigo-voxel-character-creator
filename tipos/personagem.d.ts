/**
 * @typedef {object} Personagem
 * @property {THREE.Group} grupo raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clipes Idle, Walk, Run, Attack (e os registrados por outros módulos)
 * @property {object} config configuração normalizada usada
 * @property {object} medidas medidas do corpo em voxels
 * @property {number} alturaMetros altura total aproximada
 * @property {(nome: string) => void} mudarExpressao troca só o rosto (rápido)
 * @property {(opcoes?: { semente?: number, preaquecer?: boolean, piscarAuto?: boolean }) => import('./vida.js').Vida} criarVida
 *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
 */
/**
 * Cria um personagem voxel a partir de uma configuração (JSON). Configurações antigas são normalizadas.
 * @param {object} [cfgEntrada]
 * @param {{ assar?: number }} [opcoes] assar: grava a variação de cor nos vértices (use para exportar GLB)
 * @returns {Personagem}
 */
export function criarPersonagem(cfgEntrada?: object, { assar }?: {
    assar?: number;
}): Personagem;
export type Personagem = {
    /**
     * raiz do personagem (adicione à cena)
     */
    grupo: THREE.Group;
    /**
     * Idle, Walk, Run, Attack (e os registrados por outros módulos)
     */
    clipes: Record<string, THREE.AnimationClip>;
    /**
     * configuração normalizada usada
     */
    config: object;
    /**
     * medidas do corpo em voxels
     */
    medidas: object;
    /**
     * altura total aproximada
     */
    alturaMetros: number;
    /**
     * troca só o rosto (rápido)
     */
    mudarExpressao: (nome: string) => void;
    /**
     *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
     */
    criarVida: (opcoes?: {
        semente?: number;
        preaquecer?: boolean;
        piscarAuto?: boolean;
    }) => import("./vida.js").Vida;
};
import * as THREE from 'three';
