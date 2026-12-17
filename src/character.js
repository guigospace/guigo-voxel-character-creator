// character.js — montagem do personagem a partir das partes.
//
//   import { createCharacter, RACES, DEFAULT_CONFIG } from 'guigo-voxel-character-creator';
//   const p = createCharacter({ ...DEFAULT_CONFIG, ...RACES.elf.config, hair: 'long' });
//   cena.add(p.group);
//   const mixer = new THREE.AnimationMixer(p.group);
//   mixer.clipAction(p.clips.Walk).play();     // Idle, Walk, Run, Attack, Jump, Roll, Hit, Death, Interact, Sit
//   const vida = p.createFaceLife({ seed: 7 });   // piscar e fala; chame vida.update(dt) a cada quadro
//   p.dispose();                                    // tira da cena e libera as geometrias
//
// Muitos personagens: createCharacter(cfg, { cache: true }) reusa as malhas de partes iguais e os clipes de
// corpos iguais (characterCache.js); para LOD por distância, veja createCharacterLOD (lod.js).
//
// O personagem olha para +Z, mede ~1,2 m (baixa), ~1,5 m (média) ou ~1,7 m (alta) e é montado em ossos:
// Quadril > Tronco > Cabeca / BracoD > AntebracoD / BracoE > AntebracoE, Quadril > PernaD / PernaE,
// e, quando existirem, Capa, AsaD, AsaE e Rabo.

import * as THREE from 'three';
import { S } from './common.js';
import { normalize } from './options.js';
import { legacyValue } from './legacyConfig.js';
import { headGeometry, buildFace } from './face.js';
import { context, torsoMeshes, capePart, legPart, armPart, headPart, wingParts, tailPart } from './parts.js';
import { createClips } from './animations/base.js';
import './animations/actions.js';   // registra Jump, Roll, Hit, Death, Interact e Sit
import { attachWeapons } from './weapons/index.js';   // registra as armas básicas e as animações de arma
import { createFaceLife } from './faceLife.js';
import { cachedGeometries, sharedCharacterCache } from './characterCache.js';

/** Cria um osso (THREE.Group) com posição em voxels e o pendura no pai. */
function bone(name, parent, x, y, z) {
  const g = new THREE.Group(); g.name = name; g.position.set(x * S, y * S, z * S); parent.add(g); return g;
}
/** Cria o osso descrito por uma parte, com suas malhas e filhos (recursivo). */
function buildPart(desc, parent) {
  if (!desc) return null;
  const g = bone(desc.name, parent, ...desc.pos);
  for (const me of desc.meshes) g.add(me);
  if (desc.hand) g.userData.hand = desc.hand.map((v) => v * S);
  for (const f of desc.children || []) buildPart(f, g);
  return g;
}

/**
 * @typedef {object} Character
 * @property {THREE.Group} group raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clips Idle, Walk, Run, Attack (e os registrados por outros módulos)
 * @property {object} config configuração normalizada usada
 * @property {object} measurements medidas do corpo em voxels
 * @property {number} heightMeters altura total aproximada
 * @property {(name: string) => void} setExpression troca só o rosto (rápido)
 * @property {(options?: { seed?: number, prewarm?: boolean, autoBlink?: boolean }) => import('./faceLife.js').FaceLife} createFaceLife
 *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
 * @property {() => void} dispose tira da cena e libera as geometrias (as do cache voltam a ele; as próprias são descartadas)
 * @property {import('./characterCache.js').CharacterCache | null} cache cache usado (null = sem cache)
 */

/**
 * @typedef {object} CharacterOptions
 * @property {number} [bake] grava a variação de cor nos vértices (use para exportar GLB)
 * @property {boolean | import('./characterCache.js').CharacterCache} [cache] reusa geometrias de partes iguais e
 *   clipes de corpos iguais: true = o cache compartilhado do módulo; ou um cache de characterCache(). Padrão: sem cache.
 *   Com cache, não chame geometry.dispose() nas malhas do personagem: use character.dispose().
 * @property {Map<THREE.BufferGeometry, import('./characterCache.js').GeometrySource>} [sources] avançado: recebe a
 *   fonte (voxels) de cada geometria, para gerar níveis de detalhe (é o que createCharacterLOD usa)
 */

/**
 * Cria um personagem voxel a partir de uma configuração (JSON). Configurações antigas são normalizadas.
 * @param {object} [input]
 * @param {CharacterOptions} [options]
 * @returns {Character}
 */
export function createCharacter(input = {}, { bake = 0, cache = null, sources = null } = {}) {
  const cfg = normalize(input);
  const cc = cache === true ? sharedCharacterCache() : cache || null;
  const ctx = context(cfg, cc || sources ? { bake, geometries: cachedGeometries(cc, { sources }) } : { bake });
  const { m, tL } = ctx;

  const root = new THREE.Group(); root.name = cfg.name || 'Personagem';
  const hips = bone('Quadril', root, 0, m.leg, 0);
  const torso = bone('Tronco', hips, 0, 0, 0);

  // a ordem abaixo é a mesma da versão original (os testes de instantâneo dependem dela)
  for (const me of torsoMeshes(ctx)) torso.add(me);
  buildPart(capePart(ctx), torso);
  for (const s of [-1, 1]) buildPart(legPart(ctx, s), hips);
  for (const s of [-1, 1]) buildPart(armPart(ctx, s), torso);
  const headBone = buildPart(headPart(ctx), torso);
  for (const a of wingParts(ctx)) buildPart(a, torso);
  buildPart(tailPart(ctx), hips);

  attachWeapons(root, cfg, { bake });            // ossos ArmaD/ArmaE (precisam existir antes dos clipes)
  let clips, clipsKey = null;
  if (cc) {   // clipes compartilhados: uma cópia rasa do registro, os AnimationClip são os mesmos
    const shared = cc.acquireClips(root, m, cfg, () => createClips(root, m, cfg));
    clipsKey = shared.key; clips = { ...shared.clips };
  } else clips = createClips(root, m, cfg);
  const mc = headBone.getObjectByName('Rosto');
  // troca só o rosto (rápido) — use no jogo para emoções e diálogos
  /** @type {import('./faceLife.js').FaceLife | null} */ let life = null;
  const setExpression = (name) => {
    name = legacyValue('expression', name);   // aceita também os nomes antigos ('feliz', 'raiva'…)
    cfg.expression = name;
    if (life) { life.setExpression(name); return; }
    const g = headGeometry(buildFace(cfg), ctx.skin, bake);
    dropGeometry(mc.geometry); mc.geometry = g;
  };
  // geometria do cache volta a ele; a própria é descartada
  const dropGeometry = (g) => { const k = g.userData.cacheKey; if (cc && k) cc.geometries.release(k); else g.dispose(); };
  // criada só quando pedida: NPCs distantes não pagam pelas 12 geometrias do rosto
  const enableFaceLife = (options = {}) => {
    if (!life && cc && mc.geometry.userData.cacheKey) { dropGeometry(mc.geometry); mc.geometry = null; }   // a vida no rosto não descarta a do cache
    return (life ??= createFaceLife(mc, cfg, { skin: ctx.skin, bake, ...options }));
  };
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (life) { life.dispose(); life = null; }
    if (root.parent) root.parent.remove(root);
    const seen = new Set();
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      if (cc && o.geometry.userData.cacheKey) cc.geometries.release(o.geometry.userData.cacheKey);   // uma referência por malha
      else if (!seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    });
    if (clipsKey) cc.releaseClips(clipsKey);
  };
  return { group: root, clips, config: cfg, measurements: m, heightMeters: (m.leg + tL + 2 + 16) * S, setExpression, createFaceLife: enableFaceLife, dispose, cache: cc };
}
