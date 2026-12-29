/**
 * @typedef {object} SeatMeasure
 * @property {THREE.Object3D} bone osso que leva o cavaleiro
 * @property {THREE.Vector3} point ponto do assento, em metros, no sistema do osso
 * @property {THREE.Quaternion} rest rotação de repouso do osso, no sistema do grupo da montaria
 * @property {number} width meia largura do dorso (voxels)
 * @property {number} length comprimento do dorso (voxels)
 */
/** Matriz de `o` no sistema de `root` (que pode estar em qualquer lugar da cena). */
export function matrixIn(root: any, o: any, out?: THREE.Matrix4): THREE.Matrix4;
/**
 * Mede o assento com a montaria em repouso (chame antes de animá-la).
 * @param {{ group: THREE.Object3D }} mount
 * @param {import('./definitions.js').MountSeat} [seat]
 * @returns {SeatMeasure}
 */
export function measureSeat(mount: {
    group: THREE.Object3D;
}, seat?: import("./definitions.js").MountSeat): SeatMeasure;
export type SeatMeasure = {
    /**
     * osso que leva o cavaleiro
     */
    bone: THREE.Object3D;
    /**
     * ponto do assento, em metros, no sistema do osso
     */
    point: THREE.Vector3;
    /**
     * rotação de repouso do osso, no sistema do grupo da montaria
     */
    rest: THREE.Quaternion;
    /**
     * meia largura do dorso (voxels)
     */
    width: number;
    /**
     * comprimento do dorso (voxels)
     */
    length: number;
};
import * as THREE from 'three';
