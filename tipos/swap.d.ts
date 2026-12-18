/**
 * Partes a refazer quando a configuração vai de `prev` a `next` (as duas normalizadas).
 * @param {object} prev
 * @param {object} next
 * @returns {{ fields: string[], parts: Set<string>, weapons: boolean, weaponShapes: boolean, body: boolean, clips: boolean }}
 */
export function partsToRebuild(prev: object, next: object): {
    fields: string[];
    parts: Set<string>;
    weapons: boolean;
    weaponShapes: boolean;
    body: boolean;
    clips: boolean;
};
/**
 * Troca, num AnimationMixer, as ações dos clipes que mudaram (mesmo nome, outro AnimationClip) por ações dos clipes
 * novos, mantendo tempo (proporcional, se a duração mudou), peso, velocidade, laço, pausa e um fade em curso. As ações
 * velhas param e saem do cache do mixer. Clipes que sumiram têm a ação parada.
 * @param {THREE.AnimationMixer} mixer
 * @param {Record<string, THREE.AnimationClip>} before clipes antes da troca (resultado.previousClips)
 * @param {Record<string, THREE.AnimationClip>} after clipes depois (character.clips)
 * @param {THREE.Object3D} [root] raiz das ações (padrão: a do mixer)
 * @returns {Map<THREE.AnimationAction, THREE.AnimationAction | null>} ação velha → ação nova (null = o clipe sumiu)
 */
export function swapClipActions(mixer: THREE.AnimationMixer, before: Record<string, THREE.AnimationClip>, after: Record<string, THREE.AnimationClip>, root?: THREE.Object3D): Map<THREE.AnimationAction, THREE.AnimationAction | null>;
/**
 * Aplica valores da configuração a um personagem já criado (uso interno de createCharacter: veja
 * character.updateConfig / character.setPart).
 * @param {any} st estado interno do personagem (character.js)
 * @param {object} values campos novos
 * @param {PartSwapOptions} [options]
 * @returns {PartSwapResult}
 */
export function updateCharacterConfig(st: any, values: object, options?: PartSwapOptions): PartSwapResult;
/**
 * Roda `fn` com o personagem como recém-criado: ossos em repouso (posição de montagem, sem rotação), grupo raiz na
 * origem e sem pai, e só as peças do personagem (o que o jogo pendurou nos ossos e os níveis de LOD saem por um
 * instante). É assim que createClips, legLimits e a chave dos clipes no cache veem o personagem em createCharacter.
 * Tudo volta como estava ao fim (a pose do mixer inclusive).
 * @param {any} st estado interno do personagem
 * @param {() => any} fn
 */
export function swapAtRest(st: any, fn: () => any): any;
/**
 * Refaz os clipes do pacote (no cache, se houver) e mantém os objetos dos que não mudaram; reaplica addClip/removeClip.
 * @param {any} st estado interno do personagem
 * @param {{ skirtChanged?: boolean }} [options]
 */
export function swapRebuildClips(st: any, { skirtChanged }?: {
    skirtChanged?: boolean;
}): void;
/**
 * Valida o grupo e os campos de character.setPart.
 * @param {string} group
 * @param {object} values
 */
export function checkPartGroup(group: string, values: object): void;
/**
 * Grupos de troca e os campos da configuração de cada um (os campos `name` e `outfit` valem em qualquer grupo).
 * @type {Record<'body' | 'head' | 'face' | 'top' | 'bottom' | 'shoes' | 'gloves' | 'accessories' | 'weapons', string[]>}
 */
export const PART_GROUPS: Record<"body" | "head" | "face" | "top" | "bottom" | "shoes" | "gloves" | "accessories" | "weapons", string[]>;
/** Partes que a troca sabe refazer, na ordem da montagem (a mesma de createCharacter). */
export const SWAP_PARTS: string[];
export type PartSwapResult = {
    /**
     * campos da configuração que mudaram
     */
    fields: string[];
    /**
     * partes refeitas (torso, cape, legs, skirt, arms, hair, face, wings, tail; weapons)
     */
    parts: string[];
    /**
     * caminhos (a partir do grupo raiz) das malhas cuja geometria mudou, e dos ossos que
     * entraram (+Capa) ou saíram (-Capa)
     */
    meshes: string[];
    /**
     * algum clipe mudou (ou entrou, ou saiu): troque as ações (ou passe { mixer })
     */
    clipsChanged: boolean;
    /**
     * nomes dos clipes que mudaram, entraram ou saíram
     */
    changedClips: string[];
    /**
     * os clipes atuais (= character.clips)
     */
    clips: Record<string, THREE.AnimationClip>;
    /**
     * os clipes de antes da troca
     */
    previousClips: Record<string, THREE.AnimationClip>;
    /**
     * com { mixer }: ação velha → nova
     */
    actions: Map<THREE.AnimationAction, THREE.AnimationAction | null> | null;
    /**
     * tempo da troca (milissegundos)
     */
    ms: number;
};
export type PartSwapOptions = {
    /**
     * troca as ações dos clipes que mudaram (swapClipActions), mantendo o tempo
     */
    mixer?: THREE.AnimationMixer;
    /**
     * recebe os avisos de normalize (senão vão para console.warn)
     */
    warnings?: string[];
    /**
     * avançado: refaz todas as partes (os níveis de LOD precisam das fontes de todas)
     */
    all?: boolean;
    /**
     * avançado: recebe a
     * fonte (voxels) de cada geometria refeita
     */
    sources?: Map<THREE.BufferGeometry, import("./characterCache.js").GeometrySource>;
};
import * as THREE from 'three';
