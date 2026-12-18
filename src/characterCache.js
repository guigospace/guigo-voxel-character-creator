// characterCache.js — cache por parte (geometrias com contagem de referências) e clipes compartilhados.
//
//   import { createCharacter, characterCache } from 'guigo-voxel-character-creator';
//   const cache = characterCache();                       // ou { cache: true } = o cache compartilhado do módulo
//   const a = createCharacter(cfgA, { cache }), b = createCharacter(cfgB, { cache });
//   // partes iguais (mesmos voxels) usam a mesma BufferGeometry; medidas iguais usam os mesmos AnimationClip
//   a.dispose();                                          // libera as referências de a (a geometria some quando ninguém mais usa)
//   cache.stats();                                        // { geometries: { entries, references, hits, misses, disposed }, clips: {…} }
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

import { geometryCache } from 'guigo-voxel-engine';
import { DIRECT_GEOMETRIES } from './parts.js';
import { BUST_DEPTH } from './bust.js';
import { weaponsInHands } from './weapons/registry.js';

// ======================================================================================
// Hash de 64 bits (duas faixas de 32) — por item, com soma dos itens (independe da ordem)
// ======================================================================================
const CC_F64 = new Float64Array(1), CC_U32 = new Uint32Array(CC_F64.buffer);
const ccFinal = (h) => {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
};

/** Acumulador de hash: palavras viram um item (ordem importa dentro do item); itens somam (ordem não importa). */
function ccHasher() {
  let a = 0x811c9dc5, b = 0x27d4eb2f, sa = 0, sb = 0, items = 0;
  const h = {
    int(w) {
      a = Math.imul((a ^ w) >>> 0, 0x9e3779b1); a = (a << 13) | (a >>> 19);
      b = Math.imul((b ^ w) >>> 0, 0x85ebca77); b = (b << 17) | (b >>> 15);
      return h;
    },
    num(v) { CC_F64[0] = v === 0 ? 0 : v; return h.int(CC_U32[0]).int(CC_U32[1]); },
    str(s) { s = String(s); h.int(s.length); for (let i = 0; i < s.length; i++) h.int(s.charCodeAt(i)); return h; },
    /** Fecha o item atual e o soma ao total. */
    item() {
      sa = (sa + ccFinal(a)) >>> 0; sb = (sb + ccFinal(b ^ 0x5bd1e995)) >>> 0; items++;
      a = 0x811c9dc5; b = 0x27d4eb2f;
      return h;
    },
    /** Chave final (texto curto). */
    key() { return items.toString(36) + '.' + sa.toString(36) + '.' + sb.toString(36); },
  };
  return h;
}

/** Chave do conteúdo de um AnimationClip (nome, duração, userData, faixas com tempos e valores). */
export function animationClipKey(clip) {
  const h = ccHasher().str(clip.name).num(clip.duration).str(JSON.stringify(clip.userData || {})).int(clip.tracks.length);
  for (const t of clip.tracks) {
    h.str(t.name).str(t.ValueTypeName).int(t.getInterpolation()).int(t.times.length).int(t.values.length);
    for (let i = 0; i < t.times.length; i++) h.num(t.times[i]);
    for (let i = 0; i < t.values.length; i++) h.num(t.values[i]);
  }
  return h.item().key();
}

/**
 * Chave do conteúdo de um modelo de voxels (posições, cores e brilho; independe da ordem dos voxels).
 * @param {import('guigo-voxel-engine').Voxels} v
 * @param {boolean} [shapeOnly] só a ocupação e o brilho (sem cores): a "forma"
 */
export function voxelKey(v, shapeOnly = false) {
  return voxelKeys(v, !shapeOnly)[shapeOnly ? 1 : 0];
}

/** [conteúdo, forma] numa passada só (a de conteúdo é pulada com content = false). */
function voxelKeys(v, content = true) {
  const h = ccHasher(), f = ccHasher();
  for (const { x, y, z, color: c, glow } of v.cells.values()) {
    const g = glow ? 1 : 0;
    f.int(x).int(y).int(z).int(g).item();
    if (content) h.int(x).int(y).int(z).int(g).num(c[0]).num(c[1]).num(c[2]).item();
  }
  return [content ? h.key() : '', f.key()];
}

/** Chave das posições (e grupos) de uma geometria qualquer: a forma de malhas que não passam pelo cache. */
export function positionKey(geometry) {
  const h = ccHasher(), p = geometry.getAttribute('position');
  h.int(geometry.groups.length);
  if (p) { const a = p.array; h.int(a.length); for (let i = 0; i < a.length; i++) h.num(a[i]); }
  if (geometry.index) { const a = geometry.index.array; for (let i = 0; i < a.length; i++) h.int(a[i]); }
  return h.item().key();
}

// ======================================================================================
// Cache
// ======================================================================================
/**
 * @typedef {object} CharacterCache
 * @property {import('guigo-voxel-engine').GeometryCache} geometries geometrias por parte (contagem de referências)
 * @property {(root: import('three').Object3D, m: object, cfg: object, create: () => Record<string, import('three').AnimationClip>) => { key: string, clips: Record<string, import('three').AnimationClip> }} acquireClips
 *   clipes compartilhados (cria com create() na primeira vez); devolva com releaseClips(key)
 * @property {(key: string) => boolean} releaseClips
 * @property {() => { geometries: { entries: number, references: number, hits: number, misses: number, disposed: number }, clips: { sets: number, references: number, hits: number, misses: number, unique: number, created: number } }} stats
 *   clips.sets/hits/misses: conjuntos (chave do corpo); clips.unique: AnimationClip distintos guardados; clips.created: clipes criados antes da troca por um idêntico
 */

/**
 * Cria um cache de partes e clipes. Passe o mesmo cache para vários createCharacter(cfg, { cache }).
 * Cada personagem segura uma referência por malha e por conjunto de clipes; character.dispose() as devolve.
 * @returns {CharacterCache}
 */
export function characterCache() {
  const geometries = geometryCache();
  /** @type {Map<string, { clips: Record<string, import('three').AnimationClip>, keys: string[], refs: number }>} */
  const sets = new Map();
  /** @type {Map<string, { clip: import('three').AnimationClip, refs: number }>} */
  const pool = new Map();
  let hits = 0, misses = 0, created = 0;
  return {
    geometries,
    acquireClips(root, m, cfg, create) {
      const key = clipKey(root, m, cfg);
      let e = sets.get(key);
      if (e) hits++;
      else {
        misses++;
        e = { clips: {}, keys: [], refs: 0 };
        for (const [name, clip] of Object.entries(create())) {
          const ck = animationClipKey(clip);
          let p = pool.get(ck);
          if (!p) pool.set(ck, p = { clip, refs: 0 });
          p.refs++; created++;
          e.clips[name] = p.clip; e.keys.push(ck);
        }
        sets.set(key, e);
      }
      e.refs++;
      return { key, clips: e.clips };
    },
    releaseClips(key) {
      const e = sets.get(key);
      if (!e) return false;
      if (--e.refs <= 0) {
        sets.delete(key);
        for (const ck of e.keys) { const p = pool.get(ck); if (p && --p.refs <= 0) pool.delete(ck); }
      }
      return true;
    },
    stats() {
      let references = 0;
      for (const e of sets.values()) references += e.refs;
      return { geometries: geometries.stats(), clips: { sets: sets.size, references, hits, misses, unique: pool.size, created } };
    },
  };
}

/** @type {CharacterCache | null} */
let ccShared = null;
/** O cache compartilhado do módulo (o que `createCharacter(cfg, { cache: true })` usa). */
export function sharedCharacterCache() { return (ccShared ??= characterCache()); }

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
  const h = ccHasher();
  for (const [k, c] of face) h.str(k).num(c[0]).num(c[1]).num(c[2]).item();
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
        const h = ccHasher().str(shape).item(), yb = Math.max(3, tL - 10);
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
 * Campos da configuração que as fábricas de clipes leem (além das armas nas mãos, sempre incluídas).
 * Acrescente aqui o campo que uma fábrica nova passar a ler.
 * @type {Set<string>}
 */
export const CLIP_CONFIG_FIELDS = new Set();

/**
 * Chave de tudo o que createClips() lê do personagem: medidas, ossos e forma das malhas, armas.
 * Personagens com a mesma chave recebem clipes idênticos.
 * @param {import('three').Object3D} root
 * @param {object} m medidas
 * @param {object} cfg configuração normalizada
 */
export function clipKey(root, m, cfg) {
  const h = ccHasher().str(JSON.stringify(m));
  const hands = weaponsInHands(cfg, []);
  for (const L of ['D', 'E']) h.str(hands[L] ? hands[L].def.id + '/' + hands[L].archetype.id : '-');
  for (const f of CLIP_CONFIG_FIELDS) h.str(f).str(JSON.stringify(cfg[f] ?? null));
  const skirt = root.userData.skirt;   // forma da saia e limites das pernas (decidem o passo e cortam as pernas)
  if (skirt) h.str('saia').str(JSON.stringify([skirt.length, skirt.len, skirt.full, skirt.rows, skirt.limits]));
  root.traverse((o) => {
    h.str(o.name).int(o.isMesh ? 1 : 0).int(o.children.length);
    for (const v of [o.position, o.scale]) h.num(v.x).num(v.y).num(v.z);
    const q = o.quaternion; h.num(q.x).num(q.y).num(q.z).num(q.w);
    if (o.userData.hand) h.str(JSON.stringify(o.userData.hand));
    if (o.isMesh && o.geometry) h.str(o.geometry.userData.shapeKey || positionKey(o.geometry)).int(o.geometry.groups.length);
  });
  return 'c:' + h.item().key();
}
