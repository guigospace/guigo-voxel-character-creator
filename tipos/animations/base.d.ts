/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado.
 * @param {(ctx: object) => Record<string, THREE.AnimationClip>} factory
 */
export function registerClips(factory: (ctx: object) => Record<string, THREE.AnimationClip>): void;
/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} root grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 */
export function createClips(root: THREE.Object3D, m: object, cfg?: object): {};
import * as THREE from 'three';
