/**
 * Resolve uma configuração (já normalizada) em tudo o que os construtores precisam.
 * @param {object} cfg configuração normalizada
 * @param {{ bake?: number }} [options] bake: variação de cor gravada nos vértices (para exportar GLB)
 */
export function context(cfg: object, { bake }?: {
    bake?: number;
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
    mats: THREE.Material[];
    meshOf: (v: any) => THREE.Mesh<any, THREE.Material[], THREE.Object3DEventMap>;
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
export function faceMesh(ctx: any): THREE.Mesh<THREE.BufferGeometry<THREE.NormalBufferAttributes>, any, THREE.Object3DEventMap>;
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
import * as THREE from 'three';
