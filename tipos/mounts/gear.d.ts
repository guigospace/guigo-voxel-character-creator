/**
 * Sela: manta, assento, arção na frente e atrás e uma aba de cada lado. A origem é o ponto do assento.
 * @param {number} width meia largura do dorso (voxels)
 * @param {{ color1?: string, color2?: string, length?: number }} [options] couro, manta e comprimento (voxels)
 * @returns {THREE.Mesh}
 */
export function createSaddle(width: number, { color1, color2, length }?: {
    color1?: string;
    color2?: string;
    length?: number;
}): THREE.Mesh;
/** Rédeas: uma tira por ponto, esticada a cada quadro da boca da montaria até a mão. */
export function createReins(count: any, color?: number): {
    group: THREE.Group<THREE.Object3DEventMap>;
    /** @param {number} i @param {THREE.Vector3} a @param {THREE.Vector3} b pontas, no sistema do grupo da montaria */
    stretch(i: number, a: THREE.Vector3, b: THREE.Vector3): void;
    dispose(): void;
};
import * as THREE from 'three';
