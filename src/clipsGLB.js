// clipsGLB.js — lê animações de um arquivo GLB cujos ossos têm os mesmos nomes do personagem.
//
// Serve para clipes feitos em Blender ou outra ferramenta: exporte um personagem do pacote em GLB
// (GLTFExporter), anime os ossos mantendo os nomes (Quadril, Tronco, BracoD…) e leia os clipes de volta.
// A leitura é a do rig (guigo-voxel-rig: loadClipsFromGLB); aqui ficam os ossos do humanoide e o limite das pernas
// na saia.

import { loadClipsFromGLB as rigLoadClipsFromGLB } from 'guigo-voxel-rig/clipsGLB';
import { limitLegs } from './skirt.js';

/** Ossos que o pacote cria (iguais em todos os personagens; alguns são opcionais). */
const KNOWN_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Capa', 'AsaD', 'AsaE', 'Rabo', 'ArmaD', 'ArmaE',
  'Saia'];

/**
 * @typedef {object} LoadClipsOptions
 * @property {{ group: import('three').Object3D }} [character] Personagem de destino: as trilhas de ossos que ele não tem são descartadas (com aviso). Sem ele, vale a lista de ossos do pacote.
 *   Com saia, as pernas dos clipes são limitadas ao que cabe nela (limitLegs).
 * @property {(message: string) => void} [onWarning] Recebe cada aviso (padrão: `console.warn`).
 * @property {boolean} [loop=true] Valor de `clip.userData.loop` dos clipes lidos que não o definem (`false` = toca uma vez).
 */

/**
 * Lê os clipes de um GLB. Cada trilha é ligada a um osso pelo nome (`Osso.quaternion`, `Quadril.position`…);
 * trilhas de ossos inexistentes são descartadas com aviso, e clipes que ficam sem trilhas são omitidos.
 * Os valores do GLB são usados como estão: posição do Quadril em metros absolutos (o repouso é `m.leg * 0.025`),
 * então o GLB deve ter sido feito para um corpo da mesma altura.
 *
 * @param {ArrayBuffer | ArrayBufferView | string} source conteúdo do GLB ou URL
 * @param {LoadClipsOptions} [options]
 * @returns {Promise<Record<string, import('three').AnimationClip>>} clipes por nome (use `character.addClip` para cada um)
 */
export function loadClipsFromGLB(source, options = {}) {
  return rigLoadClipsFromGLB(source, { ...options, bones: KNOWN_BONES, fit: (clip, character) => limitLegs(clip, character) });   // com saia, as pernas ficam dentro dela
}
