/** Chave do conteúdo de um AnimationClip (nome, duração, userData, faixas com tempos e valores). */
export function animationClipKey(clip: any): string;
/**
 * Chave do conteúdo de um modelo de voxels (posições, cores e brilho; independe da ordem dos voxels).
 * @param {import('guigo-voxel-engine').Voxels} v
 * @param {boolean} [shapeOnly] só a ocupação e o brilho (sem cores): a "forma"
 */
export function voxelKey(v: import("guigo-voxel-engine").Voxels, shapeOnly?: boolean): string;
/** Chave das posições (e grupos) de uma geometria qualquer: a forma de malhas que não passam pelo cache. */
export function positionKey(geometry: any): string;
/**
 * @typedef {object} CharacterCache
 * @property {import('guigo-voxel-engine').GeometryCache} geometries geometrias por parte (contagem de referências)
 * @property {(root: import('three').Object3D, m: object, cfg: object, create: () => Record<string, import('three').AnimationClip>) => { key: string, clips: Record<string, import('three').AnimationClip> }} acquireClips
 *   clipes compartilhados (cria com create() na primeira vez); devolva com releaseClips(key)
 * @property {(key: string) => boolean} releaseClips
 * @property {() => { geometries: { entries: number, references: number, hits: number, misses: number, disposed: number }, clips: { sets: number, references: number, hits: number, misses: number, unique: number, created: number } }} stats
 *   clips.sets/hits/misses: conjuntos (chave do corpo); clips.unique: AnimationClip distintos guardados; clips.created: clipes criados antes da troca por um idêntico
 */
/**
 * Cria um cache de partes e clipes. Passe o mesmo cache para vários createCharacter(cfg, { cache }).
 * Cada personagem segura uma referência por malha e por conjunto de clipes; character.dispose() as devolve.
 * @returns {CharacterCache}
 */
export function characterCache(): CharacterCache;
/** O cache compartilhado do módulo (o que `createCharacter(cfg, { cache: true })` usa). */
export function sharedCharacterCache(): CharacterCache;
/**
 * Chave do conteúdo da cabeça (rosto pintado e pele): a mesma que a fábrica `head` usa no cache.
 * @param {Map<string, number[]>} face resultado de buildFace(cfg)
 * @param {number[]} skin
 * @param {number} [bake]
 */
export function headContentKey(face: Map<string, number[]>, skin: number[], bake?: number): string;
/**
 * Fábricas de geometria para context(): passam pelo cache (se houver) e registram a fonte de cada geometria (se pedido).
 * Cada geometria do cache recebe userData.cacheKey (para devolver) e userData.shapeKey (forma, para a chave dos clipes).
 * Com `keys`, as geometrias sem cache recebem também userData.contentKey (o conteúdo: voxels e cores), que a troca de
 * peças (swap.js) usa para não refazer uma malha que não mudou; `reuse` (contentKey → geometria) devolve uma
 * geometria já pronta com o mesmo conteúdo em vez de gerar outra (ela sai do mapa ao ser usada).
 * @param {CharacterCache | null} cache
 * @param {{ sources?: Map<import('three').BufferGeometry, GeometrySource> | null, keys?: boolean,
 *   reuse?: Map<string, import('three').BufferGeometry> | null }} [options]
 */
export function cachedGeometries(cache: CharacterCache | null, { sources, keys, reuse }?: {
    sources?: Map<import("three").BufferGeometry, GeometrySource> | null;
    keys?: boolean;
    reuse?: Map<string, import("three").BufferGeometry> | null;
}): {
    voxels(v: any, bake: any): any;
    head(face: any, skin: any, bake: any): any;
    bust(tx0: any, tx1: any, z0: any, tL: any, size: any, frontColor: any): any;
};
/**
 * Chave de tudo o que createClips() lê do personagem: medidas, ossos e forma das malhas, armas.
 * Personagens com a mesma chave recebem clipes idênticos.
 * @param {import('three').Object3D} root
 * @param {object} m medidas
 * @param {object} cfg configuração normalizada
 */
export function clipKey(root: import("three").Object3D, m: object, cfg: object): string;
/**
 * Campos da configuração que as fábricas de clipes leem (além das armas nas mãos, sempre incluídas).
 * Acrescente aqui o campo que uma fábrica nova passar a ler.
 * @type {Set<string>}
 */
export const CLIP_CONFIG_FIELDS: Set<string>;
export type CharacterCache = {
    /**
     * geometrias por parte (contagem de referências)
     */
    geometries: import("guigo-voxel-engine").GeometryCache;
    /**
     *   clipes compartilhados (cria com create() na primeira vez); devolva com releaseClips(key)
     */
    acquireClips: (root: import("three").Object3D, m: object, cfg: object, create: () => Record<string, import("three").AnimationClip>) => {
        key: string;
        clips: Record<string, import("three").AnimationClip>;
    };
    releaseClips: (key: string) => boolean;
    /**
     *   clips.sets/hits/misses: conjuntos (chave do corpo); clips.unique: AnimationClip distintos guardados; clips.created: clipes criados antes da troca por um idêntico
     */
    stats: () => {
        geometries: {
            entries: number;
            references: number;
            hits: number;
            misses: number;
            disposed: number;
        };
        clips: {
            sets: number;
            references: number;
            hits: number;
            misses: number;
            unique: number;
            created: number;
        };
    };
};
/**
 * Fonte de uma geometria, guardada para gerar os níveis de LOD (veja lod.js).
 */
export type GeometrySource = {
    kind: "voxels";
    voxels: import("guigo-voxel-engine").Voxels;
    key?: string;
} | {
    kind: "head";
    skin: number[];
    key?: string;
} | {
    kind: "bust";
    cells: Array<[number, number, number, number[]]>;
    key?: string;
};
