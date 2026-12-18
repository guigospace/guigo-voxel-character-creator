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
 * @property {() => void} dispose tira da cena e libera as geometrias (as do cache voltam a ele; as próprias são descartadas)
 * @property {import('./characterCache.js').CharacterCache | null} cache cache usado (null = sem cache)
 * @property {(clip: THREE.AnimationClip) => THREE.AnimationClip} addClip
 *   acrescenta (ou substitui, pelo nome) um clipe em `clips`. Sobrevive a `equipWeapons`, que refaz os clipes do pacote.
 *   Marque `clip.userData.loop = false` nos clipes que tocam uma vez só. Com saia em painéis, um clipe sem trilhas
 *   dos painéis que anima as pernas é copiado e recebe as trilhas derivadas delas (addSkirtTracks): use o clipe devolvido.
 * @property {(name: string) => boolean} removeClip remove o clipe de `clips` (mesmo um do pacote); devolve se existia
 * @property {(name: string) => boolean} hasClip diz se há um clipe com esse nome em `clips`
 */
/**
 * @typedef {object} CharacterOptions
 * @property {number} [bake] grava a variação de cor nos vértices (use para exportar GLB)
 * @property {boolean | import('./characterCache.js').CharacterCache} [cache] reusa geometrias de partes iguais e
 *   clipes de corpos iguais: true = o cache compartilhado do módulo; ou um cache de characterCache(). Padrão: sem cache.
 *   Com cache, não chame geometry.dispose() nas malhas do personagem: use character.dispose().
 * @property {Map<THREE.BufferGeometry, import('./characterCache.js').GeometrySource>} [sources] avançado: recebe a
 *   fonte (voxels) de cada geometria, para gerar níveis de detalhe (é o que createCharacterLOD usa)
 */
/**
 * Cria um personagem voxel a partir de uma configuração (JSON). Configurações antigas são normalizadas.
 * @param {object} [input]
 * @param {CharacterOptions} [options]
 * @returns {Character}
 */
export function createCharacter(input?: object, { bake, cache, sources }?: CharacterOptions): Character;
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
     * tira da cena e libera as geometrias (as do cache voltam a ele; as próprias são descartadas)
     */
    dispose: () => void;
    /**
     * cache usado (null = sem cache)
     */
    cache: import("./characterCache.js").CharacterCache | null;
    /**
     *   acrescenta (ou substitui, pelo nome) um clipe em `clips`. Sobrevive a `equipWeapons`, que refaz os clipes do pacote.
     *   Marque `clip.userData.loop = false` nos clipes que tocam uma vez só. Com saia em painéis, um clipe sem trilhas
     *   dos painéis que anima as pernas é copiado e recebe as trilhas derivadas delas (addSkirtTracks): use o clipe devolvido.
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
export type CharacterOptions = {
    /**
     * grava a variação de cor nos vértices (use para exportar GLB)
     */
    bake?: number;
    /**
     * reusa geometrias de partes iguais e
     * clipes de corpos iguais: true = o cache compartilhado do módulo; ou um cache de characterCache(). Padrão: sem cache.
     * Com cache, não chame geometry.dispose() nas malhas do personagem: use character.dispose().
     */
    cache?: boolean | import("./characterCache.js").CharacterCache;
    /**
     * avançado: recebe a
     * fonte (voxels) de cada geometria, para gerar níveis de detalhe (é o que createCharacterLOD usa)
     */
    sources?: Map<THREE.BufferGeometry, import("./characterCache.js").GeometrySource>;
};
import * as THREE from 'three';
