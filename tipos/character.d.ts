/**
 * @typedef {object} Character
 * @property {THREE.Group} group raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clips Idle, Walk, Run, Attack (e os registrados por outros módulos).
 *   Cada um é criado ao ser lido pela primeira vez; `Object.keys` e `in` não criam nada
 * @property {object} config configuração normalizada usada (setPart / updateConfig a atualizam)
 * @property {object} measurements medidas do corpo em voxels
 * @property {number} heightMeters altura total aproximada
 * @property {(name: string) => void} setExpression troca só o rosto (rápido)
 * @property {(group: 'body' | 'head' | 'face' | 'top' | 'bottom' | 'shoes' | 'gloves' | 'accessories' | 'weapons', values: object, options?: import('./swap.js').PartSwapOptions) => import('./swap.js').PartSwapResult} setPart
 *   troca as peças de um grupo sem recriar o personagem (campos de cada grupo: PART_GROUPS). Ex.:
 *   `p.setPart('head', { headwear: 'wizardHat' }, { mixer })`. Remonta só as malhas afetadas (os ossos ficam) e, se
 *   a forma do corpo, a saia ou as armas mudaram, refaz os clipes: `clipsChanged` / `changedClips` no resultado; com
 *   `{ mixer }`, as ações dos clipes que mudaram são trocadas mantendo o tempo (swapClipActions).
 * @property {(values: object, options?: import('./swap.js').PartSwapOptions) => import('./swap.js').PartSwapResult} updateConfig
 *   como setPart, com campos de qualquer grupo de uma vez (corpo incluído: altura, largura, pele…)
 * @property {(options?: { seed?: number, prewarm?: boolean, autoBlink?: boolean }) => import('./faceLife.js').FaceLife} createFaceLife
 *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
 * @property {() => void} dispose tira da cena e libera as geometrias (as do cache voltam a ele; as próprias são descartadas)
 * @property {import('./characterCache.js').CharacterCache | null} cache cache usado (null = sem cache)
 * @property {readonly import('guigo-voxel-rig').SocketDefinition[]} sockets encaixes nomeados do esqueleto ('maoD', 'maoE',
 *   'costas', 'cintura'): use com `mountWeapons(character.group, character.sockets, { costas: { id } })` do rig
 * @property {import('guigo-voxel-rig').AddClip} addClip
 *   acrescenta (ou substitui, pelo nome) um clipe em `clips`: `addClip(clipe)`, ou `addClip(nome, (personagem) => clipe)`
 *   para um clipe derivado dos do pacote: a função roda no primeiro uso e de novo a cada troca de arma ou de corpo. Sobrevive a `equipWeapons` e a `setPart`, que refazem os
 *   clipes do pacote. Marque `clip.userData.loop = false` nos clipes que tocam uma vez só. Com saia, um clipe cujas
 *   pernas passam do que cabe nela é copiado com as pernas limitadas (limitLegs): use o clipe devolvido.
 * @property {(names?: string[]) => void} prepareClips cria já os clipes citados (padrão: todos). Sem isso, cada clipe é
 *   criado no primeiro acesso a `clips[nome]`; use no carregamento para os que não podem atrasar um quadro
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
     * Idle, Walk, Run, Attack (e os registrados por outros módulos).
     * Cada um é criado ao ser lido pela primeira vez; `Object.keys` e `in` não criam nada
     */
    clips: Record<string, THREE.AnimationClip>;
    /**
     * configuração normalizada usada (setPart / updateConfig a atualizam)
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
     *   troca as peças de um grupo sem recriar o personagem (campos de cada grupo: PART_GROUPS). Ex.:
     *   `p.setPart('head', { headwear: 'wizardHat' }, { mixer })`. Remonta só as malhas afetadas (os ossos ficam) e, se
     *   a forma do corpo, a saia ou as armas mudaram, refaz os clipes: `clipsChanged` / `changedClips` no resultado; com
     *   `{ mixer }`, as ações dos clipes que mudaram são trocadas mantendo o tempo (swapClipActions).
     */
    setPart: (group: "body" | "head" | "face" | "top" | "bottom" | "shoes" | "gloves" | "accessories" | "weapons", values: object, options?: import("./swap.js").PartSwapOptions) => import("./swap.js").PartSwapResult;
    /**
     *   como setPart, com campos de qualquer grupo de uma vez (corpo incluído: altura, largura, pele…)
     */
    updateConfig: (values: object, options?: import("./swap.js").PartSwapOptions) => import("./swap.js").PartSwapResult;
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
     * encaixes nomeados do esqueleto ('maoD', 'maoE',
     * 'costas', 'cintura'): use com `mountWeapons(character.group, character.sockets, { costas: { id } })` do rig
     */
    sockets: readonly import("guigo-voxel-rig").SocketDefinition[];
    /**
     *   acrescenta (ou substitui, pelo nome) um clipe em `clips`: `addClip(clipe)`, ou `addClip(nome, (personagem) => clipe)`
     *   para um clipe derivado dos do pacote: a função roda no primeiro uso e de novo a cada troca de arma ou de corpo. Sobrevive a `equipWeapons` e a `setPart`, que refazem os
     *   clipes do pacote. Marque `clip.userData.loop = false` nos clipes que tocam uma vez só. Com saia, um clipe cujas
     *   pernas passam do que cabe nela é copiado com as pernas limitadas (limitLegs): use o clipe devolvido.
     */
    addClip: import("guigo-voxel-rig").AddClip;
    /**
     * cria já os clipes citados (padrão: todos). Sem isso, cada clipe é
     * criado no primeiro acesso a `clips[nome]`; use no carregamento para os que não podem atrasar um quadro
     */
    prepareClips: (names?: string[]) => void;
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
