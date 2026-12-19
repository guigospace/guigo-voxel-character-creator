// lod.js — níveis de detalhe por personagem, trocados pela distância à câmera.
//
//   import { createCharacterLOD } from 'guigo-voxel-character-creator';
//   const p = createCharacterLOD(cfg, { distances: [12, 35] });   // 3 níveis: completo, ½, ¼
//   cena.add(p.group);
//   const mixer = new THREE.AnimationMixer(p.group);              // a animação vale para todos os níveis
//   mixer.clipAction(p.clips.Walk).play();
//   // a cada quadro (ou a cada ~0,1 s):
//   p.lod.update(camera);                                           // devolve o nível atual (0, 1, 2… ou -1 = escondido)
//   p.setPart('head', { headwear: 'hood' });                        // troca de peças: os níveis reduzidos são refeitos
//   p.dispose();                                                    // libera tudo (geometrias do cache voltam a ele)
//
// Os níveis vêm do rig (guigo-voxel-rig: buildCharacterLOD): nível 0 = o personagem completo (as malhas de sempre,
// uma por parte, rosto incluído); níveis 1, 2… = uma única malha por personagem (SkinnedMesh), com cada parte
// reduzida por Voxels.reduce(f) (f = 2, 4…) e presa ao MESMO osso: os ossos (Quadril, Tronco, Cabeca, BracoD…) são
// os do nível 0, então o AnimationMixer continua igual e a troca de nível não interrompe a animação. Aqui fica o
// que é do humanoide: a cabeça vira um bloco de pele (sem os detalhes pequenos do rosto) e o busto vira voxels.
// Malhas sem fonte de voxels (armas, corda e flecha do arco) continuam como estão em todos os níveis.

import { buildCharacterLOD } from 'guigo-voxel-rig/lod';
import { createCharacter } from './character.js';
import { cellInHead } from './face.js';

/** @typedef {import('guigo-voxel-rig').LODOptions} LODOptions */
/** @typedef {import('guigo-voxel-rig').CharacterLOD} CharacterLOD */
/** @typedef {import('./character.js').Character & { lod: CharacterLOD }} CharacterWithLOD */

/**
 * Fontes do humanoide que não são voxels: a cabeça (prisma da cabeça, só pele) e o busto (voxels aproximados).
 * @type {import('guigo-voxel-rig').SourceVoxelizer}
 */
function humanoidVoxelize(src, B) {
  if (src.kind === 'head') {   // prisma da cabeça, só pele: sem os detalhes pequenos do rosto
    for (let x = -8; x < 8; x++) for (let y = 0; y < 16; y++) for (let z = -7; z < 7; z++) if (cellInHead(x, y, z) && !B.has(x, y, z)) B.set(x, y, z, src.skin);
  } else if (src.kind === 'bust') for (const [x, y, z, c] of src.cells) if (!B.has(x, y, z)) B.set(x, y, z, c);
}

/**
 * Cria um personagem com níveis de detalhe. Aceita a mesma configuração de createCharacter.
 * @param {object} [input]
 * @param {LODOptions} [options]
 * @returns {CharacterWithLOD}
 */
export function createCharacterLOD(input = {}, options = {}) {
  return buildCharacterLOD((o) => createCharacter(input, o), { ...options, voxelize: humanoidVoxelize });
}
