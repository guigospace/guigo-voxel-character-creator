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
 * Chave de tudo o que createClips() lê do personagem: medidas, ossos e forma das malhas, armas, saia e os campos
 * de CLIP_CONFIG_FIELDS (clipSetKey do rig, com as armas nas mãos e a saia). Personagens com a mesma chave recebem
 * clipes idênticos.
 * @param {import('three').Object3D} root
 * @param {object} m medidas
 * @param {object} cfg configuração normalizada
 */
export function clipKey(root: import("three").Object3D, m: object, cfg: object): string;
export type CharacterCache = import("guigo-voxel-rig").CharacterCache;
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
export { characterCache, sharedCharacterCache, animationClipKey, voxelKey, positionKey, CLIP_CONFIG_FIELDS } from "guigo-voxel-rig/cache";
