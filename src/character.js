// character.js — montagem do personagem a partir das partes.
//
//   import { createCharacter, RACES, DEFAULT_CONFIG } from 'guigo-voxel-character-creator';
//   const p = createCharacter({ ...DEFAULT_CONFIG, ...RACES.elf.config, hair: 'long' });
//   cena.add(p.group);
//   const mixer = new THREE.AnimationMixer(p.group);
//   mixer.clipAction(p.clips.Walk).play();     // Idle, Walk, Run, Attack, Jump, Roll, Hit, Death, Interact, Sit
//   const vida = p.createFaceLife({ seed: 7 });   // piscar e fala; chame vida.update(dt) a cada quadro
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
 * @property {(clip: THREE.AnimationClip) => THREE.AnimationClip} addClip
 *   acrescenta (ou substitui, pelo nome) um clipe em `clips`. Sobrevive a `equipWeapons`, que refaz os clipes do pacote.
 *   Marque `clip.userData.loop = false` nos clipes que tocam uma vez só.
 * @property {(name: string) => boolean} removeClip remove o clipe de `clips` (mesmo um do pacote); devolve se existia
 * @property {(name: string) => boolean} hasClip diz se há um clipe com esse nome em `clips`
 */

/**
 * Cria um personagem voxel a partir de uma configuração (JSON). Configurações antigas são normalizadas.
 * @param {object} [input]
 * @param {{ bake?: number }} [options] bake: grava a variação de cor nos vértices (use para exportar GLB)
 * @returns {Character}
 */
export function createCharacter(input = {}, { bake = 0 } = {}) {
  const cfg = normalize(input);
  const ctx = context(cfg, { bake });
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
  // clipes acrescentados/removidos com addClip/removeClip: valem também quando `clips` é refeito (equipWeapons)
  const edits = new Map();   // nome → AnimationClip (acrescentado) | null (removido)
  const applyEdits = (c) => { for (const [n, v] of edits) { if (v) c[n] = v; else delete c[n]; } return c; };
  let clips = applyEdits(createClips(root, m, cfg));
  const mc = headBone.getObjectByName('Rosto');
  // troca só o rosto (rápido) — use no jogo para emoções e diálogos
  /** @type {import('./faceLife.js').FaceLife | null} */ let life = null;
  const setExpression = (name) => {
    name = legacyValue('expression', name);   // aceita também os nomes antigos ('feliz', 'raiva'…)
    cfg.expression = name;
    if (life) { life.setExpression(name); return; }
    const g = headGeometry(buildFace(cfg), ctx.skin, bake);
    mc.geometry.dispose(); mc.geometry = g;
  };
  // criada só quando pedida: NPCs distantes não pagam pelas 12 geometrias do rosto
  const enableFaceLife = (options = {}) => (life ??= createFaceLife(mc, cfg, { skin: ctx.skin, bake, ...options }));
  const character = {
    group: root, config: cfg, measurements: m, heightMeters: (m.leg + tL + 2 + 16) * S, setExpression, createFaceLife: enableFaceLife,
    get clips() { return clips; },
    set clips(c) { clips = applyEdits(c); },
    addClip(clip) {
      if (!clip || !clip.name) throw new TypeError('addClip: o clipe precisa de um nome');
      edits.set(clip.name, clip); clips[clip.name] = clip; return clip;
    },
    removeClip(name) {
      const had = name in clips;
      edits.set(name, null); delete clips[name]; return had;
    },
    hasClip: (name) => Object.prototype.hasOwnProperty.call(clips, name),
  };
  return character;
}
