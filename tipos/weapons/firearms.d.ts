/**
 * O míssil do lança-míssil em voo, para o jogo usar como projétil: aletas abertas e o nó `Chama` atrás (varie a escala em y
 * dele a cada quadro para tremular). Aponta para +Y; a origem fica na boca do tubo quando posto no ponto `fire` da arma.
 * @param {{ bake?: number }} [options]
 * @returns {THREE.Group}
 */
export function createMissile({ bake }?: {
    bake?: number;
}): THREE.Group;
/** @typedef {[number, number, number]} GunVec3 */
/** @typedef {Record<string, { voxels: Voxels, at: GunVec3 }>} MovingParts nome do nó → voxels (em volta da origem do nó) e a origem dele na arma */
/**
 * Arma de fogo: uma WeaponDefinition com peças que se mexem.
 * @typedef {import('guigo-voxel-rig').WeaponDefinition & { movingParts?: (options: { color1: string, color2: string }) => MovingParts }} FirearmDefinition
 */
/** Ids dos arquétipos de arma de fogo (e das armas básicas deles), na ordem da interface. */
export const FIREARM_IDS: string[];
/** Nós animados das armas de fogo. */
export const FIREARM_NODES: string[];
/** @type {FirearmDefinition[]} */
export const FIREARMS: FirearmDefinition[];
export type GunVec3 = [number, number, number];
/**
 * nome do nó → voxels (em volta da origem do nó) e a origem dele na arma
 */
export type MovingParts = Record<string, {
    voxels: Voxels;
    at: GunVec3;
}>;
/**
 * Arma de fogo: uma WeaponDefinition com peças que se mexem.
 */
export type FirearmDefinition = import("guigo-voxel-rig").WeaponDefinition & {
    movingParts?: (options: {
        color1: string;
        color2: string;
    }) => MovingParts;
};
import * as THREE from 'three';
import { Voxels } from 'guigo-voxel-engine';
