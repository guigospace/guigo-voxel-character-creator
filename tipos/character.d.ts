/**
 * @typedef {object} Character
 * @property {THREE.Group} group raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clips Idle, Walk, Run, Attack (e os registrados por outros módulos)
 * @property {object} config configuração normalizada usada
 * @property {object} measurements medidas do corpo em voxels
 * @property {number} heightMeters altura total aproximada
 * @property {(name: string) => void} setExpression troca só o rosto (rápido)
 * @property {(options?: { seed?: number, prewarm?: boolean, autoBlink?: boolean }) => import('./faceLife.js').FaceLife} createFaceLife
 *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
 */
/**
 * Cria um personagem voxel a partir de uma configuração (JSON). Configurações antigas são normalizadas.
 * @param {object} [input]
 * @param {{ bake?: number }} [options] bake: grava a variação de cor nos vértices (use para exportar GLB)
 * @returns {Character}
 */
export function createCharacter(input?: object, { bake }?: {
    bake?: number;
}): Character;
export type Character = {
    /**
     * raiz do personagem (adicione à cena)
     */
    group: THREE.Group;
    /**
     * Idle, Walk, Run, Attack (e os registrados por outros módulos)
     */
    clips: Record<string, THREE.AnimationClip>;
    /**
     * configuração normalizada usada
     */
    config: object;
    /**
     * medidas do corpo em voxels
     */
    measurements: object;
    /**
     * altura total aproximada
     */
    heightMeters: number;
    /**
     * troca só o rosto (rápido)
     */
    setExpression: (name: string) => void;
    /**
     *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
     */
    createFaceLife: (options?: {
        seed?: number;
        prewarm?: boolean;
        autoBlink?: boolean;
    }) => import("./faceLife.js").FaceLife;
};
import * as THREE from 'three';
