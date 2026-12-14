/**
 * @typedef {object} Personagem
 * @property {THREE.Group} grupo raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clipes Idle, Walk, Run, Attack (e os registrados por outros módulos)
 * @property {object} config configuração normalizada usada
 * @property {object} medidas medidas do corpo em voxels
 * @property {number} alturaMetros altura total aproximada
 * @property {(nome: string) => void} mudarExpressao troca só o rosto (rápido)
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
};
import * as THREE from 'three';
