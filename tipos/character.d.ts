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
 * @property {(clip: THREE.AnimationClip) => THREE.AnimationClip} addClip
 *   acrescenta (ou substitui, pelo nome) um clipe em `clips`. Sobrevive a `equipWeapons`, que refaz os clipes do pacote.
 *   Marque `clip.userData.loop = false` nos clipes que tocam uma vez só.
 * @property {(name: string) => boolean} removeClip remove o clipe de `clips` (mesmo um do pacote); devolve se existia
 * @property {(name: string) => boolean} hasClip diz se há um clipe com esse nome em `clips`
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
    /**
     *   acrescenta (ou substitui, pelo nome) um clipe em `clips`. Sobrevive a `equipWeapons`, que refaz os clipes do pacote.
     *   Marque `clip.userData.loop = false` nos clipes que tocam uma vez só.
     */
    addClip: (clip: THREE.AnimationClip) => THREE.AnimationClip;
    /**
     * remove o clipe de `clips` (mesmo um do pacote); devolve se existia
     */
    removeClip: (name: string) => boolean;
    /**
     * diz se há um clipe com esse nome em `clips`
     */
    hasClip: (name: string) => boolean;
};
import * as THREE from 'three';
