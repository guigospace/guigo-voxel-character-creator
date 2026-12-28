// lod.js — níveis de detalhe por personagem, trocados pela distância à câmera.
//
//   import { createCharacterLOD } from 'guigo-voxel-character-creator';
//   const p = createCharacterLOD(cfg, { distances: [40, 90] });   // 3 níveis: completo, ½, ¼
//   cena.add(p.group);
//   const mixer = new THREE.AnimationMixer(p.group);              // a animação vale para todos os níveis
//   mixer.clipAction(p.clips.Walk).play();
//   // a cada quadro (ou a cada ~0,1 s):
//   p.lod.update(camera);                                           // devolve o nível atual (0, 1, 2… ou -1 = escondido)
//   p.setPart('head', { headwear: 'hood' });                        // troca de peças: os níveis reduzidos são refeitos
//   p.dispose();                                                    // libera tudo (geometrias do cache voltam a ele)
//
// Os níveis vêm do rig (guigo-voxel-rig: buildCharacterLOD): nível 0 = o personagem completo (as malhas de sempre,
// uma por parte); níveis 1, 2… = uma única malha por personagem (SkinnedMesh), com cada parte
// reduzida por Voxels.reduce(f) (f = 2, 4…) e presa ao MESMO osso: os ossos (Quadril, Tronco, Cabeca, BracoD…) são
// os do nível 0, então o AnimationMixer continua igual e a troca de nível não interrompe a animação. Aqui fica o
// que é do humanoide: o busto vira voxels e o rosto fica. A malha `Rosto` (poucas centenas de triângulos) é a mesma em
// todos os níveis, então olhos e boca aparecem de qualquer distância e a expressão, a fala e o piscar valem em todos.
// O cabelo e os chapéus são reduzidos em volta dela, sem a cobrir.
// Malhas sem fonte de voxels (armas, corda e flecha do arco) continuam como estão em todos os níveis.

import { buildCharacterLOD } from 'guigo-voxel-rig/lod';
import { createCharacter } from './character.js';
import { cellInHead } from './face.js';
import { Voxels } from 'guigo-voxel-engine';

/** @typedef {import('guigo-voxel-rig').LODOptions} LODOptions */
/** @typedef {import('guigo-voxel-rig').CharacterLOD} CharacterLOD */
/** @typedef {import('./character.js').Character & { lod: CharacterLOD }} CharacterWithLOD */

/**
 * Fonte do humanoide que não é voxels: o busto (voxels aproximados).
 * @type {import('guigo-voxel-rig').SourceVoxelizer}
 */
function humanoidVoxelize(src, B) {
  if (src.kind === 'bust') for (const [x, y, z, c] of src.cells) if (!B.has(x, y, z)) B.set(x, y, z, c);
}

const FACE_Z = 7;   // a frente do rosto fica no plano z = 7 (voxels do osso Cabeca)
/**
 * Reduz cabelo, chapéu e acessórios em volta do rosto inteiro. Cada bloco f × f × f vira uma caixa da cor mais comum
 * nele (média daria uma cor por bloco e mais triângulos), do tamanho do que havia nele (uma camada fina continua fina), sem entrar na cabeça (nada fica no plano dela) nem passar
 * na frente de um ponto do rosto que estava descoberto. O que cobria o rosto (franja, óculos) continua cobrindo.
 * @param {Voxels} B
 * @param {number} f
 */
export function reduceHair(B, f) {
  const blocks = new Map(), front = new Set();
  for (const { x, y, z, color: c, glow } of B.cells.values()) {
    if (z >= FACE_Z) front.add(x + ',' + y);
    const k = Math.floor(x / f) + ',' + Math.floor(y / f) + ',' + Math.floor(z / f);
    let b = blocks.get(k);
    if (!b) blocks.set(k, b = { min: [x, y, z], max: [x, y, z], colors: new Map() });
    [x, y, z].forEach((v, i) => { if (v < b.min[i]) b.min[i] = v; if (v > b.max[i]) b.max[i] = v; });
    const ck = c.join(',') + glow, e = b.colors.get(ck);
    if (e) e.n++; else b.colors.set(ck, { c, glow, n: 1 });
  }
  const out = new Voxels();
  for (const b of blocks.values()) {
    const { c, glow } = [...b.colors.values()].reduce((a, e) => (e.n > a.n ? e : a));
    for (let x = b.min[0]; x <= b.max[0]; x++) for (let y = b.min[1]; y <= b.max[1]; y++) for (let z = b.min[2]; z <= b.max[2]; z++) {
      if (cellInHead(x, y, z)) continue;
      if (z >= FACE_Z && cellInHead(x, y, 0) && !front.has(x + ',' + y)) continue;
      out.set(x, y, z, c, glow);
    }
  }
  return out;
}

/**
 * Cria um personagem com níveis de detalhe. Aceita a mesma configuração de createCharacter.
 * @param {object} [input]
 * @param {LODOptions} [options]
 * @returns {CharacterWithLOD}
 */
export function createCharacterLOD(input = {}, options = {}) {
  return buildCharacterLOD((o) => createCharacter(input, o), { ...options, voxelize: humanoidVoxelize, keep: (src) => src.kind === 'head', reduceAround: reduceHair });
}
