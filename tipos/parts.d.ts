/**
 * Resolve uma configuração (já normalizada) em tudo o que os construtores precisam.
 * @param {object} cfg configuração normalizada
 * @param {{ bake?: number, geometries?: typeof DIRECT_GEOMETRIES }} [options] bake: variação de cor gravada nos
 *   vértices (para exportar GLB); geometries: troca as fábricas de geometria (cache por parte, LOD — characterCache.js)
 */
export function context(cfg: object, { bake, geometries }?: {
    bake?: number;
    geometries?: typeof DIRECT_GEOMETRIES;
}): {
    cfg: any;
    bake: number;
    m: {
        leg: number;
        torso: number;
        arm: number;
        tw: number;
        td: number;
        pw: number;
        pd: number;
        bw: number;
        bd: number;
    };
    R: any;
    clothing: {
        top: any;
        bottom: any;
        shoes: any;
        gloves: any;
    };
    skin: number[];
    hc: (x: any, y: any, z: any, strand?: number, tip?: boolean) => number[];
    acc: Set<any>;
    rr: (n: any) => number[];
    mats: THREE.Material<THREE.MaterialEventMap>[];
    meshOf: (v: any) => THREE.Mesh<any, THREE.Material<THREE.MaterialEventMap>[], THREE.Object3DEventMap>;
    geometries: {
        voxels: (v: any, bake: any) => any;
        head: typeof headGeometry;
        bust: typeof bustGeometry;
    };
    tx0: any;
    tx1: any;
    tz0: any;
    tz1: any;
    tL: number;
    GAP: number;
};
/**
 * Contexto de desenho das peças do corpo (BodyDrawContext, ver parts/registry.js).
 * @param {ReturnType<typeof context>} ctx
 * @param {Voxels} voxels
 * @param {{ side?: -1 | 1, region?: 'torso' | 'arm' | 'forearm' | 'leg' | 'skirt', colorKeys?: [string, string],
 *   skirt?: { panel: 'F' | 'T' | 'D' | 'E', panelIndex: number, origin: number[], skirtOwner: (x: number, y: number, z: number) => string | null } }} [extra]
 *   colorKeys: campos da configuração de color1 / color2 (padrão accessoryColor / accessoryColor2);
 *   skirt: só na região 'skirt' (painel da saia, pivô no espaço do Quadril e dono de cada célula da casca)
 * @returns {import('./parts/registry.js').BodyDrawContext}
 */
export function bodyDrawContext(ctx: ReturnType<typeof context>, voxels: Voxels, { side, region, colorKeys, skirt }?: {
    side?: -1 | 1;
    region?: "torso" | "arm" | "forearm" | "leg" | "skirt";
    colorKeys?: [string, string];
    skirt?: {
        panel: "F" | "T" | "D" | "E";
        panelIndex: number;
        origin: number[];
        skirtOwner: (x: number, y: number, z: number) => string | null;
    };
}): import("./parts/registry.js").BodyDrawContext;
export function torsoMeshes(ctx: any): any[];
export function capePart(ctx: any): {
    name: string;
    pos: any[];
    meshes: any[];
};
export function legPart(ctx: any, s: any): {
    name: string;
    pos: number[];
    meshes: any[];
};
/**
 * Partes da saia (uma por painel, pivô na cintura) e as informações dela; null sem saia.
 * @param {ReturnType<typeof context>} ctx
 * @returns {{ parts: { name: string, pos: number[], meshes: THREE.Mesh[] }[], info: import('./skirt.js').SkirtInfo } | null}
 */
export function skirtPart(ctx: ReturnType<typeof context>): {
    parts: {
        name: string;
        pos: number[];
        meshes: THREE.Mesh[];
    }[];
    info: import("./skirt.js").SkirtInfo;
} | null;
export function armPart(ctx: any, s: any): {
    name: string;
    pos: any[];
    meshes: any[];
    children: {
        name: string;
        pos: number[];
        meshes: any[];
        hand: number[];
    }[];
};
export function faceMesh(ctx: any): THREE.Mesh<any, any, THREE.Object3DEventMap>;
/**
 * Contexto de desenho no modelo do cabelo (HeadDrawContext, ver parts/registry.js).
 * @param {ReturnType<typeof context>} ctx
 * @param {Voxels} H
 * @param {{ side?: -1 | 1, colorKeys?: [string, string] }} [extra]
 *   colorKeys: campos da configuração de color1 / color2 (padrão accessoryColor / accessoryColor2)
 * @returns {import('./parts/registry.js').HeadDrawContext}
 */
export function headDrawContext(ctx: ReturnType<typeof context>, H: Voxels, { side, colorKeys }?: {
    side?: -1 | 1;
    colorKeys?: [string, string];
}): import("./parts/registry.js").HeadDrawContext;
export function hairMesh(ctx: any): any;
export function headPart(ctx: any): {
    name: string;
    pos: any[];
    meshes: any[];
};
export function wingParts(ctx: any): {
    name: string;
    pos: any[];
    meshes: any[];
}[];
export function tailPart(ctx: any): {
    name: string;
    pos: any[];
    meshes: any[];
};
export namespace DIRECT_GEOMETRIES {
    export function voxels(v: any, bake: any): any;
    export { headGeometry as head };
    export { bustGeometry as bust };
}
/**
 * Montagem por encaixe: o que refazer quando a peça de um encaixe muda (base para a troca de
 * equipamento). Cada função recebe o contexto e devolve as descrições das partes afetadas
 * ({ name, pos, meshes, children }) ou, para a cabeça, as malhas do osso 'Cabeca'.
 * @type {Record<import('./parts/store.js').PartSlot, (ctx: ReturnType<typeof context>) => any>}
 */
export const SLOT_BUILDERS: Record<import("./parts/store.js").PartSlot, (ctx: ReturnType<typeof context>) => any>;
import * as THREE from 'three';
import { headGeometry } from './face.js';
import { bustGeometry } from './bust.js';
import { Voxels } from 'guigo-voxel-engine';
