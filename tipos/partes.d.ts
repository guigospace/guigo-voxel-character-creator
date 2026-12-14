/**
 * Resolve uma configuração (já normalizada) em tudo o que os construtores precisam.
 * @param {object} cfg configuração normalizada
 * @param {{ assar?: number }} [opcoes] assar: variação de cor gravada nos vértices (para exportar GLB)
 */
export function contexto(cfg: object, { assar }?: {
    assar?: number;
}): {
    cfg: any;
    assar: number;
    m: {
        perna: number;
        tronco: number;
        braco: number;
        tw: number;
        td: number;
        pw: number;
        pd: number;
        bw: number;
        bd: number;
    };
    R: any;
    pele: number[];
    hc: (x: any, y: any, z: any, fio?: number, ponta?: boolean) => number[];
    acc: Set<any>;
    rr: (n: any) => number[];
    mats: THREE.Material[];
    malhaDe: (v: any) => THREE.Mesh<any, THREE.Material[], THREE.Object3DEventMap>;
    tx0: any;
    tx1: any;
    tz0: any;
    tz1: any;
    tL: number;
    GAP: number;
};
export function malhasTronco(ctx: any): any[];
export function parteCapa(ctx: any): {
    nome: string;
    pos: any[];
    malhas: any[];
};
export function partePerna(ctx: any, s: any): {
    nome: string;
    pos: number[];
    malhas: any[];
};
export function parteBraco(ctx: any, s: any): {
    nome: string;
    pos: any[];
    malhas: any[];
    filhos: {
        nome: string;
        pos: number[];
        malhas: any[];
        mao: number[];
    }[];
};
export function malhaRosto(ctx: any): THREE.Mesh<THREE.BufferGeometry<THREE.NormalBufferAttributes>, any, THREE.Object3DEventMap>;
export function malhaCabelo(ctx: any): any;
export function parteCabeca(ctx: any): {
    nome: string;
    pos: any[];
    malhas: any[];
};
export function partesAsas(ctx: any): {
    nome: string;
    pos: any[];
    malhas: any[];
}[];
export function parteRabo(ctx: any): {
    nome: string;
    pos: any[];
    malhas: any[];
};
import * as THREE from 'three';
