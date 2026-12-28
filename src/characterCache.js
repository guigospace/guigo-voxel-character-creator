// characterCache.js — cache por parte (geometrias com contagem de referências) e clipes compartilhados.
//
//   import { createCharacter, characterCache } from 'guigo-voxel-character-creator';
//   const cache = characterCache();                       // ou { cache: true } = o cache compartilhado do módulo
//   const a = createCharacter(cfgA, { cache }), b = createCharacter(cfgB, { cache });
//   // partes iguais (mesmos voxels) usam a mesma BufferGeometry; medidas iguais usam os mesmos AnimationClip
//   a.dispose();                                          // libera as referências de a (a geometria some quando ninguém mais usa)
//   cache.stats();                                        // { geometries: { entries, references, hits, misses, disposed }, clips: {…} }
//
// O cache em si (characterCache, sharedCharacterCache, as chaves de conteúdo) vive no rig (guigo-voxel-rig) e é
// reexportado daqui; o cache compartilhado é o mesmo para personagens e criaturas. Aqui ficam as fábricas de
// geometria do humanoide (voxels, cabeça, busto) e a chave dos clipes do humanoide.
//
// Chave de cada parte = hash do conteúdo (voxels, cores, brilho, bake) e não dos parâmetros da configuração:
// duas configurações que geram os mesmos voxels compartilham a malha (ex.: braço direito = esquerdo), e a
// geometria de cada personagem é a mesma de sempre (o cache só evita gerar de novo). Os voxels ainda são
// montados (é barato); o que se economiza é a malha (greedy meshing), a memória e o envio para a GPU.
//
// Clipes, em dois níveis:
//  1. conjunto: a chave é tudo o que as fábricas de clipes leem do personagem — medidas, ossos (nome e posição de
//     repouso), a FORMA de cada malha (ocupação dos voxels: as cores não mudam a animação, mas as ações medem o
//     chão pelos vértices) e as armas nas mãos. Mesma chave → createClips() nem roda. Uma fábrica nova que leia
//     outro campo da configuração deve acrescentá-lo a CLIP_CONFIG_FIELDS. A saia entra pela forma e pelos limites
//     das pernas (root.userData.skirt), que decidem o passo e cortam as pernas de todos os clipes.
//  2. clipe a clipe: cada AnimationClip criado é trocado por um idêntico já existente (mesmo nome, duração,
//     faixas e valores). Idle/Walk/Run/Attack dependem só de poucas medidas e se repetem muito numa multidão;
//     Roll/Death/Sit dependem do contorno exato do corpo (roupa, cabelo) e quase sempre são únicos.

import { contentHasher, voxelKeys, clipSetKey } from 'guigo-voxel-rig/cache';
import { DIRECT_GEOMETRIES } from './parts.js';
import { BUST_DEPTH } from './bust.js';
import { weaponsInHands } from './weapons/registry.js';
import { clipsVersion } from './animations/base.js';

export { characterCache, sharedCharacterCache, animationClipKey, voxelKey, positionKey, CLIP_CONFIG_FIELDS } from 'guigo-voxel-rig/cache';

/** @typedef {import('guigo-voxel-rig').CharacterCache} CharacterCache */

// ======================================================================================
// Fábricas de geometria com cache (passadas a context() em parts.js)
// ======================================================================================
/**
 * Fonte de uma geometria, guardada para gerar os níveis de LOD (veja lod.js).
 * @typedef {{ kind: 'voxels', voxels: import('guigo-voxel-engine').Voxels, key?: string }
 *   | { kind: 'head', skin: number[], key?: string }
 *   | { kind: 'bust', cells: Array<[number, number, number, number[]]>, key?: string }} GeometrySource
 */

/** Voxels do busto (aproximação do telhado de bust.js em voxels inteiros, só para o LOD). */
function bustCells(tx0, tx1, z0, tL, size, frontColor) {
  const W = tx1 - tx0, yb = Math.max(3, tL - 10), ay = yb + (tL - yb) * 0.32;
  const d = (BUST_DEPTH[size] || BUST_DEPTH.medium) * (0.8 + W / 50);
  const height = (x, y) => Math.max(0, Math.min((y - yb) / (ay - yb), (tL - y) / (tL - ay))) * d;
  const out = [];
  for (let x = tx0; x < tx1; x++) for (let y = yb; y < tL; y++) {
    const n = Math.round(height(x + 0.5, y + 0.5)), c = frontColor(x, y);
    for (let k = 0; k < n; k++) out.push([x, y, z0 + k, c]);
  }
  return out;
}

/**
 * Chave do conteúdo da cabeça (rosto pintado e pele): a mesma que a fábrica `head` usa no cache.
 * @param {Map<string, number[]>} face resultado de buildFace(cfg)
 * @param {number[]} skin
 * @param {number} [bake]
 */
export function headContentKey(face, skin, bake = 0) {
  const h = contentHasher();
  for (const [k, c] of face) h.str(k).num(c[0]).num(c[1]).num(c[2]).item();
  if (/** @type {any} */ (face).relief) h.str('relevo:' + /** @type {any} */ (face).relief.key).item();
  h.num(skin[0]).num(skin[1]).num(skin[2]).num(bake || 0).str('cabeca').item();
  return 'h:' + h.key();
}

/**
 * Fábricas de geometria para context(): passam pelo cache (se houver) e registram a fonte de cada geometria (se pedido).
 * Cada geometria do cache recebe userData.cacheKey (para devolver) e userData.shapeKey (forma, para a chave dos clipes).
 * Com `keys`, as geometrias sem cache recebem também userData.contentKey (o conteúdo: voxels e cores), que a troca de
 * peças (swap.js) usa para não refazer uma malha que não mudou; `reuse` (contentKey → geometria) devolve uma
 * geometria já pronta com o mesmo conteúdo em vez de gerar outra (ela sai do mapa ao ser usada).
 * @param {CharacterCache | null} cache
 * @param {{ sources?: Map<import('three').BufferGeometry, GeometrySource> | null, keys?: boolean,
 *   reuse?: Map<string, import('three').BufferGeometry> | null }} [options]
 */
export function cachedGeometries(cache, { sources = null, keys = false, reuse = null } = {}) {
  const content = !!cache || keys || !!reuse;
  const get = (key, shapeKey, build) => {
    let g;
    if (cache) { g = cache.geometries.get(key, build); g.userData.cacheKey = key; }
    else if (key && reuse && reuse.has(key)) { g = reuse.get(key); reuse.delete(key); }
    else g = build();
    if (!cache && key) g.userData.contentKey = key;
    g.userData.shapeKey = shapeKey;
    return g;
  };
  return {
    voxels(v, bake) {
      const [c, shape] = voxelKeys(v, content);
      const key = content ? 'v' + bake + ':' + c : undefined;
      const g = get(key, 'v:' + shape, () => DIRECT_GEOMETRIES.voxels(v, bake));
      if (sources) sources.set(g, { kind: 'voxels', voxels: v, key });
      return g;
    },
    head(face, skin, bake) {
      const key = content ? headContentKey(face, skin, bake) : undefined;
      // a silhueta da cabeça é a mesma para qualquer rosto (o rosto só repinta a frente plana)
      const g = get(key, 'cabeca', () => DIRECT_GEOMETRIES.head(face, skin, bake));
      if (sources) sources.set(g, { kind: 'head', skin, key });
      return g;
    },
    bust(tx0, tx1, z0, tL, size, frontColor) {
      const shape = ['b', tx0, tx1, z0, tL, size].join(':');
      let key;
      if (content) {
        const h = contentHasher().str(shape).item(), yb = Math.max(3, tL - 10);
        for (let x = tx0; x < tx1; x++) for (let y = yb; y < tL; y++) { const c = frontColor(x, y); h.int(x).int(y).num(c[0]).num(c[1]).num(c[2]).item(); }
        key = shape + ':' + h.key();
      }
      const g = get(key, shape, () => DIRECT_GEOMETRIES.bust(tx0, tx1, z0, tL, size, frontColor));
      if (sources) sources.set(g, { kind: 'bust', cells: bustCells(tx0, tx1, z0, tL, size, frontColor), key });
      return g;
    },
  };
}

// ======================================================================================
// Chave dos clipes
// ======================================================================================
/**
 * Chave de tudo o que createClips() lê do personagem: medidas, ossos e forma das malhas, armas, saia e os campos
 * de CLIP_CONFIG_FIELDS (clipSetKey do rig, com as armas nas mãos e a saia). Personagens com a mesma chave recebem
 * clipes idênticos.
 * @param {import('three').Object3D} root
 * @param {object} m medidas
 * @param {object} cfg configuração normalizada
 */
export function clipKey(root, m, cfg) {
  return clipSetKey(root, m, cfg, { before: hashHands, after: hashSkirt, userData: ['hand'] });
}
function hashHands(h, root, cfg) {
  h.int(clipsVersion());   // registerClips depois de um conjunto pronto: outro conjunto
  const hands = weaponsInHands(cfg, []);
  for (const L of ['D', 'E']) h.str(hands[L] ? hands[L].def.id + '/' + hands[L].archetype.id : '-');
}
function hashSkirt(h, root) {
  const skirt = root.userData.skirt;   // forma da saia e limites das pernas (decidem o passo e cortam as pernas)
  if (skirt) h.str('saia').str(JSON.stringify([skirt.length, skirt.len, skirt.full, skirt.rows, skirt.limits]));
}
