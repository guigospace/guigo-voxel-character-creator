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
import * as THREE from 'three';
import { headGeometry } from './face.js';
import { bustGeometry } from './bust.js';
