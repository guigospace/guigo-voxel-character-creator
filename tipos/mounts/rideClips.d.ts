/** Mãos sem arma: { D, E } (no arco a direita só trabalha ao puxar a corda; nas de duas mãos nenhuma sobra). */
export function freeHands(config: any): {
    D: boolean;
    E: boolean;
    bow: boolean;
    both: boolean;
    gun: boolean;
    armed: boolean;
};
/**
 * Versão montada de um clipe do personagem.
 * @param {{ group: THREE.Object3D, measurements: any, config: any }} character
 * @param {THREE.AnimationClip} clip
 * @param {ReturnType<typeof import('./styles.js').ridingPosture>} posture
 * @param {{ name?: string, reins?: 'free' | 'none' }} [options] reins: 'free' = as mãos sem arma vão às rédeas (padrão); 'none' = seguem o clipe
 * @returns {THREE.AnimationClip}
 */
export function rideClip(character: {
    group: THREE.Object3D;
    measurements: any;
    config: any;
}, clip: THREE.AnimationClip, posture: ReturnType<typeof import("./styles.js").ridingPosture>, { name, reins }?: {
    name?: string;
    reins?: "free" | "none";
}): THREE.AnimationClip;
export function canRide(name: string): boolean;
import * as THREE from 'three';
