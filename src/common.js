// common.js — constantes compartilhadas pelos módulos do personagem.
export { S } from 'guigo-voxel-rig/common';

export const span = (w) => [-Math.floor(w / 2), -Math.floor(w / 2) + w];
/** Graus → radianos e volta inteira (animações). */
export const D2R = Math.PI / 180, TAU = Math.PI * 2;
