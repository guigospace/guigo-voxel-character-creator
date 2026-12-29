/**
 * Forma da saia em voxels, no espaço do Quadril: uma fileira por altura, da barra (y = 1 - len) à cintura
 * (y = 0), com o retângulo de fora [x0, x1) × [z0, z1) de cada fileira. Abre conforme desce (a rodada abre
 * mais e mais cedo, e a barra vira babado); 1 voxel de folga dos lados das pernas.
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 */
export function skirtShape(ctx: ReturnType<typeof import("./parts.js").context>): {
    len: number;
    length: any;
    full: boolean;
    rows: {
        y: number;
        ab: number;
        x0: number;
        x1: number;
        z0: number;
        z1: any;
    }[];
};
/**
 * Monta a saia: a descrição da parte (como as de parts.js) do osso `Saia`, preso ao Quadril, e as informações
 * que vão em `root.userData.skirt` (comprimento e forma; os limites das pernas entram depois, em legLimits).
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 * @param {(ctx: any, voxels: Voxels, region: string, side?: number) => void} [draws] desenho extra das roupas
 * @returns {{ part: { name: string, pos: number[], meshes: THREE.Mesh[] }, info: SkirtInfo } | null}
 */
export function skirtParts(ctx: ReturnType<typeof import("./parts.js").context>, draws?: (ctx: any, voxels: Voxels, region: string, side?: number) => void): {
    part: {
        name: string;
        pos: number[];
        meshes: THREE.Mesh[];
    };
    info: SkirtInfo;
} | null;
/**
 * @typedef {object} SkirtLimits
 * @property {number} forward maior balanço da perna para a frente (graus)
 * @property {number} back maior balanço para trás (graus)
 * @property {number} open maior abertura para fora (graus)
 */
/**
 * @typedef {object} SkirtInfo
 * @property {number} length comprimento pedido (fração da perna + 3)
 * @property {number} len fileiras
 * @property {boolean} full sino com anágua (babados)
 * @property {number[][]} rows [y, x0, x1, z0, z1] de cada fileira, da barra à cintura (voxels, espaço do Quadril)
 * @property {SkirtLimits | null} limits ângulos das pernas que cabem no sino (legLimits)
 */
/**
 * Quanto um ponto (voxels, espaço do Quadril) sai da face de fora do sino: > 0 fora, < 0 dentro (distância até a
 * face mais próxima). null abaixo da barra ou acima da cintura (aí a perna pode aparecer / está no tronco).
 * @param {number[][]} rows
 */
export function skirtProtrusion(rows: number[][], x: any, y: any, z: any): number;
/** Balanço (para a frente +) e abertura (para fora +) de uma perna, em graus, a partir do quaternion. */
export function legAngles(q: any, side: any): {
    swing: number;
    open: number;
};
/**
 * Mede e guarda em `root.userData.skirt.limits` os ângulos de perna que cabem no sino (graus). Chamado por
 * createCharacter depois de montar pernas e saia; não faz nada sem saia.
 * @param {THREE.Object3D} root grupo do personagem
 * @returns {SkirtLimits | null}
 */
export function legLimits(root: THREE.Object3D): SkirtLimits | null;
/**
 * Limita a rotação de uma perna aos ângulos que cabem no sino: balanço e abertura numa elipse (para dentro a perna
 * não é limitada). Muda `q` e diz se mudou.
 * @param {THREE.Quaternion} q rotação local da perna
 * @param {number} side -1 PernaD, +1 PernaE
 * @param {SkirtLimits} lim
 */
export function limitLegQuaternion(q: THREE.Quaternion, side: number, lim: SkirtLimits): boolean;
/**
 * A saia no colo: sentado ou agachado, o osso Saia acompanha as coxas (`Saia: [-graus, 0, 0]` na pose) e o sino se achata
 * sobre elas, abrindo o quanto uma coxa se afasta da outra, e encurta até o joelho, que tampa a barra. Devolve a escala
 * [x, y, z] do osso para aquela pose; [1, 1, 1] em pé.
 * @param {SkirtInfo} info
 * @param {any} m medidas do corpo (voxels)
 * @param {THREE.Quaternion} lap giro do osso Saia
 * @param {THREE.Quaternion} right giro da PernaD
 * @param {THREE.Quaternion} left giro da PernaE
 * @returns {[number, number, number]}
 */
export function skirtLap(info: SkirtInfo, m: any, lap: THREE.Quaternion, right: THREE.Quaternion, left: THREE.Quaternion): [number, number, number];
/** Informações da saia de um personagem (ou null). */
export function skirtInfo(target: any): any;
/**
 * Limita as trilhas PernaD.quaternion / PernaE.quaternion de um clipe aos ângulos que cabem na saia do personagem,
 * chave a chave. Não faz nada sem saia. Muda o clipe (troca as trilhas que mudam por cópias) e o devolve.
 * @param {THREE.AnimationClip} clip
 * @param {{ group: THREE.Object3D } | THREE.Object3D} character personagem (ou o grupo raiz dele)
 * @returns {THREE.AnimationClip}
 */
export function limitLegs(clip: THREE.AnimationClip, character: {
    group: THREE.Object3D;
} | THREE.Object3D): THREE.AnimationClip;
/** Osso da saia (filho do Quadril, origem no Quadril). Só gira nos clipes agachados e sentados (skirtLap). */
export const SKIRT_BONES: string[];
export namespace SKIRT_SETTINGS {
    let margin: number;
    let maxAngle: number;
    let step: number;
    let closedWaist: boolean;
}
export type SkirtLimits = {
    /**
     * maior balanço da perna para a frente (graus)
     */
    forward: number;
    /**
     * maior balanço para trás (graus)
     */
    back: number;
    /**
     * maior abertura para fora (graus)
     */
    open: number;
};
export type SkirtInfo = {
    /**
     * comprimento pedido (fração da perna + 3)
     */
    length: number;
    /**
     * fileiras
     */
    len: number;
    /**
     * sino com anágua (babados)
     */
    full: boolean;
    /**
     * [y, x0, x1, z0, z1] de cada fileira, da barra à cintura (voxels, espaço do Quadril)
     */
    rows: number[][];
    /**
     * ângulos das pernas que cabem no sino (legLimits)
     */
    limits: SkirtLimits | null;
};
import { Voxels } from 'guigo-voxel-engine';
import * as THREE from 'three';
