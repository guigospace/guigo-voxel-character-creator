// clipsGLB.js — lê animações de um arquivo GLB cujos ossos têm os mesmos nomes do personagem.
//
// Serve para clipes feitos em Blender ou outra ferramenta: exporte um personagem do pacote em GLB
// (GLTFExporter), anime os ossos mantendo os nomes (Quadril, Tronco, BracoD…) e leia os clipes de volta.

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { addSkirtTracks } from './skirt.js';

/** Ossos que o pacote cria (iguais em todos os personagens; alguns são opcionais). */
const KNOWN_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo', 'ArmaD', 'ArmaE',
  'SaiaF', 'SaiaT', 'SaiaD', 'SaiaE'];

/**
 * @typedef {object} LoadClipsOptions
 * @property {{ group: import('three').Object3D }} [character] Personagem de destino: as trilhas de ossos que ele não tem são descartadas (com aviso). Sem ele, vale a lista de ossos do pacote.
 *   Com saia em painéis, os clipes que não animam os painéis (SaiaF/T/D/E) ganham as trilhas derivadas das pernas (addSkirtTracks).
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
export async function loadClipsFromGLB(source, { character, onWarning = (m) => console.warn(m), loop = true } = {}) {
  const loader = new GLTFLoader();
  let gltf;
  if (typeof source === 'string') gltf = await loader.loadAsync(source);
  else {
    const buf = ArrayBuffer.isView(source) ? source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength) : source;
    gltf = await loader.parseAsync(buf, '');
  }
  const exists = character
    ? (n) => !!character.group.getObjectByName(n)
    : (n) => KNOWN_BONES.includes(n);
  const out = {};
  for (const clip of gltf.animations) {
    const kept = [], dropped = new Set();
    for (const track of clip.tracks) {
      const dot = track.name.lastIndexOf('.');
      const bone = dot < 0 ? track.name : track.name.slice(0, dot);
      if (exists(bone)) kept.push(track); else dropped.add(bone);
    }
    if (dropped.size) onWarning(`[clips] "${clip.name}": trilhas descartadas, osso inexistente: ${[...dropped].join(', ')}`);
    if (!kept.length) { onWarning(`[clips] "${clip.name}": nenhuma trilha restou; clipe ignorado`); continue; }
    clip.tracks = kept;
    clip.userData = { ...clip.userData, loop: clip.userData?.loop ?? loop };
    clip.resetDuration();
    if (character) addSkirtTracks(clip, character);   // painéis da saia que o GLB não anima: derivados das pernas
    if (out[clip.name]) onWarning(`[clips] "${clip.name}" aparece mais de uma vez no GLB; vale o último`);
    out[clip.name] = clip;
  }
  return out;
}
