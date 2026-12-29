// character.js — montagem do personagem a partir das partes.
//
//   import { createCharacter, RACES, DEFAULT_CONFIG } from 'guigo-voxel-character-creator';
//   const p = createCharacter({ ...DEFAULT_CONFIG, ...RACES.elf.config, hair: 'long' });
//   cena.add(p.group);
//   const mixer = new THREE.AnimationMixer(p.group);
//   mixer.clipAction(p.clips.Walk).play();     // Idle, Walk, Run, Attack, Jump, Roll, Hit, Death, PickUp, Sit, Interact, Talk…
//   const vida = p.createFaceLife({ seed: 7 });   // piscar e fala; chame vida.update(dt) a cada quadro
//   p.setPart('head', { headwear: 'wizardHat' }, { mixer });   // troca peças sem recriar (swap.js); a animação segue
//   p.dispose();                                    // tira da cena e libera as geometrias
//
// Muitos personagens: createCharacter(cfg, { cache: true }) reusa as malhas de partes iguais e os clipes de
// corpos iguais (characterCache.js); para LOD por distância, veja createCharacterLOD (lod.js).
//
// O personagem olha para +Z, mede ~1,2 m (baixa), ~1,5 m (média) ou ~1,7 m (alta) e é montado em ossos:
// Quadril > Tronco > Cabeca / BracoD > AntebracoD / BracoE > AntebracoE, Quadril > PernaD > CanelaD / PernaE > CanelaE,
// e, quando existirem, Capa, AsaD, AsaE, Rabo e a saia (Quadril > Saia, uma peça só, sem animação).

import * as THREE from 'three';
import { copyClips, closeClips, clipEdits } from 'guigo-voxel-rig/lazyClips';
import { memoClipKey } from 'guigo-voxel-rig/swap';
import { S } from './common.js';
import { normalize } from './options.js';
import { legacyValue } from './legacyConfig.js';
import { headGeometry, buildFace } from './face.js';
import { context, torsoMeshes, capePart, legPart, armPart, headPart, wingParts, tailPart, skirtPart } from './parts.js';
import { limitLegs, legLimits, skirtInfo } from './skirt.js';
import { createClips } from './animations/base.js';
import './animations/actions.js';   // registra Jump, Roll, Hit, Death, PickUp, Sit e os gestos (Interact, Talk, Give…)
import './animations/work.js';      // registra WorkHammer, WorkHands, WorkStir, WorkSaw e WorkPull
import { attachWeapons, HUMANOID_SOCKETS } from './weapons/index.js';   // registra as armas básicas e as animações de arma
import { createFaceLife } from './faceLife.js';
import { cachedGeometries, sharedCharacterCache, clipKey } from './characterCache.js';
import { updateCharacterConfig, swapRebuildClips, checkPartGroup } from './swap.js';

/** Cria um osso (THREE.Group) com posição em voxels e o pendura no pai. */
function bone(name, parent, x, y, z) {
  const g = new THREE.Group(); g.name = name; g.position.set(x * S, y * S, z * S); parent.add(g); return g;
}
/**
 * Cria o osso descrito por uma parte, com suas malhas e filhos (recursivo). `track` (opcional) guarda o osso, as
 * malhas dele e a posição de repouso (é o que a troca de peças usa para refazer só a parte certa).
 */
function buildPart(desc, parent, track) {
  if (!desc) return null;
  const g = bone(desc.name, parent, ...desc.pos);
  for (const me of desc.meshes) g.add(me);
  if (desc.hand) g.userData.hand = desc.hand.map((v) => v * S);
  if (track) track(g, desc.meshes);
  for (const f of desc.children || []) buildPart(f, g, track);
  return g;
}

/**
 * @typedef {object} Character
 * @property {THREE.Group} group raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clips Idle, Walk, Run, Attack (e os registrados por outros módulos).
 *   Cada um é criado ao ser lido pela primeira vez; `Object.keys` e `in` não criam nada
 * @property {object} config configuração normalizada usada (setPart / updateConfig a atualizam)
 * @property {object} measurements medidas do corpo em voxels
 * @property {number} heightMeters altura total aproximada
 * @property {(name: string) => void} setExpression troca só o rosto (rápido)
 * @property {(group: 'body' | 'head' | 'face' | 'top' | 'bottom' | 'shoes' | 'gloves' | 'accessories' | 'weapons', values: object, options?: import('./swap.js').PartSwapOptions) => import('./swap.js').PartSwapResult} setPart
 *   troca as peças de um grupo sem recriar o personagem (campos de cada grupo: PART_GROUPS). Ex.:
 *   `p.setPart('head', { headwear: 'wizardHat' }, { mixer })`. Remonta só as malhas afetadas (os ossos ficam) e, se
 *   a forma do corpo, a saia ou as armas mudaram, refaz os clipes: `clipsChanged` / `changedClips` no resultado; com
 *   `{ mixer }`, as ações dos clipes que mudaram são trocadas mantendo o tempo (swapClipActions).
 * @property {(values: object, options?: import('./swap.js').PartSwapOptions) => import('./swap.js').PartSwapResult} updateConfig
 *   como setPart, com campos de qualquer grupo de uma vez (corpo incluído: altura, largura, pele…)
 * @property {(options?: { seed?: number, prewarm?: boolean, autoBlink?: boolean }) => import('./faceLife.js').FaceLife} createFaceLife
 *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
 * @property {() => void} dispose tira da cena e libera as geometrias (as do cache voltam a ele; as próprias são descartadas)
 * @property {import('./characterCache.js').CharacterCache | null} cache cache usado (null = sem cache)
 * @property {readonly import('guigo-voxel-rig').SocketDefinition[]} sockets encaixes nomeados do esqueleto ('maoD', 'maoE',
 *   'costas', 'cintura'): use com `mountWeapons(character.group, character.sockets, { costas: { id } })` do rig
 * @property {import('guigo-voxel-rig').AddClip} addClip
 *   acrescenta (ou substitui, pelo nome) um clipe em `clips`: `addClip(clipe)`, ou `addClip(nome, (personagem) => clipe)`
 *   para um clipe derivado dos do pacote: a função roda no primeiro uso e de novo a cada troca de arma ou de corpo. Sobrevive a `equipWeapons` e a `setPart`, que refazem os
 *   clipes do pacote. Marque `clip.userData.loop = false` nos clipes que tocam uma vez só. Com saia, um clipe cujas
 *   pernas passam do que cabe nela é copiado com as pernas limitadas (limitLegs): use o clipe devolvido.
 * @property {(names?: string[]) => void} prepareClips cria já os clipes citados (padrão: todos). Sem isso, cada clipe é
 *   criado no primeiro acesso a `clips[nome]`; use no carregamento para os que não podem atrasar um quadro
 * @property {(name: string) => boolean} removeClip remove o clipe de `clips` (mesmo um do pacote); devolve se existia
 * @property {(name: string) => boolean} hasClip diz se há um clipe com esse nome em `clips`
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
  // chaves de conteúdo sempre (também sem cache): a troca de peças não refaz uma malha que não mudou
  const ctx = context(cfg, { bake, geometries: cachedGeometries(cc, { sources, keys: true }) });
  const { m, tL } = ctx;

  // estado guardado para a troca de peças (swap.js): ossos por nome, malhas de cada osso, posições de repouso
  /** @type {Map<string, THREE.Object3D>} */ const bones = new Map();
  /** @type {Map<THREE.Object3D, THREE.Mesh[]>} */ const owned = new Map();
  /** @type {Map<THREE.Object3D, THREE.Vector3>} */ const rest = new Map();
  const track = (g, meshes) => { bones.set(g.name, g); owned.set(g, meshes.slice()); rest.set(g, g.position.clone()); };

  const root = new THREE.Group(); root.name = cfg.name || 'Personagem';
  const hips = bone('Quadril', root, 0, m.leg, 0);
  const torso = bone('Tronco', hips, 0, 0, 0);
  track(hips, []);

  // a ordem abaixo é a mesma da versão original (os testes de instantâneo dependem dela)
  const torsoList = torsoMeshes(ctx);
  for (const me of torsoList) torso.add(me);
  track(torso, torsoList);
  buildPart(capePart(ctx), torso, track);
  for (const s of [-1, 1]) buildPart(legPart(ctx, s), hips, track);
  const skirt = skirtPart(ctx);                    // saia em sino (só com saia): as pernas ficam limitadas a ela
  if (skirt) { buildPart(skirt.part, hips, track); root.userData.skirt = skirt.info; root.updateMatrixWorld(true); legLimits(root); }
  for (const s of [-1, 1]) buildPart(armPart(ctx, s), torso, track);
  const headBone = buildPart(headPart(ctx), torso, track);
  for (const a of wingParts(ctx)) buildPart(a, torso, track);
  buildPart(tailPart(ctx), hips, track);

  attachWeapons(root, cfg, { bake });            // ossos ArmaD/ArmaE (precisam existir antes dos clipes)
  // com saia, um clipe cujas pernas passam do que cabe nela é copiado com as pernas limitadas
  const fitSkirt = (clip) => {
    if (!skirtInfo(root)) return clip;
    const own = clip.clone(); own.userData = { ...clip.userData };   // o clipe do jogo pode servir a outros personagens
    const before = own.tracks.slice();
    limitLegs(own, root);
    return own.tracks.some((t, i) => t !== before[i]) ? own : clip;   // pernas dentro da saia: fica o original
  };
  // clipes acrescentados/removidos com addClip/removeClip: valem também quando `clips` é refeito (equipWeapons, setPart)
  const edits = clipEdits({ clips: () => clips, base: () => baseClips, character: () => character, fit: fitSkirt, same: (a, b) => memoClipKey(a) === memoClipKey(b) });
  /** @type {Record<string, THREE.AnimationClip>} */ let baseClips;   // os do pacote (createClips / cache)
  let clips, clipsKey = null;
  if (cc) {   // clipes compartilhados: cópia rasa do registro (addClip/removeClip só mexem na cópia deste personagem)
    const shared = cc.acquireClips(root, m, cfg, () => createClips(root, m, cfg), clipKey);
    clipsKey = shared.key; baseClips = shared.clips;
  } else baseClips = createClips(root, m, cfg);   // cada clipe só é criado no primeiro uso, com o corpo em repouso
  clips = copyClips(baseClips);
  const mc = headBone.getObjectByName('Rosto');
  // troca só o rosto (rápido) — use no jogo para emoções e diálogos
  /** @type {import('./faceLife.js').FaceLife | null} */ let life = null;
  const setExpression = (name) => {
    name = legacyValue('expression', name);   // aceita também os nomes antigos ('feliz', 'raiva'…)
    cfg.expression = name;
    if (life) { life.setExpression(name); return; }
    const g = headGeometry(buildFace(cfg), st.ctx.skin, bake);
    dropGeometry(mc.geometry); mc.geometry = g;
  };
  // geometria do cache volta a ele; a própria é descartada
  const dropGeometry = (g) => { const k = g.userData.cacheKey; if (cc && k) cc.geometries.release(k); else g.dispose(); };
  // criada só quando pedida: NPCs distantes não pagam pelas 12 geometrias do rosto
  const enableFaceLife = (options = {}) => {
    if (!life && cc && mc.geometry.userData.cacheKey) { dropGeometry(mc.geometry); mc.geometry = null; }   // a vida no rosto não descarta a do cache
    return (life ??= createFaceLife(mc, cfg, { skin: st.ctx.skin, bake, ...options }));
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
    if (clipsKey) { cc.releaseClips(clipsKey); clipsKey = null; }
  };
  const character = {
    group: root, config: cfg, measurements: m, heightMeters: (m.leg + tL + 2 + 16) * S, setExpression, createFaceLife: enableFaceLife, dispose, cache: cc,
    sockets: HUMANOID_SOCKETS,
    get clips() { return clips; },
    set clips(c) {   // clipes do pacote refeitos por fora (equipWeapons de versões antigas): saem do cache
      if (clipsKey) { cc.releaseClips(clipsKey); clipsKey = null; }
      closeClips(clips); baseClips = copyClips(c); clips = edits.apply(copyClips(c));
    },
    addClip: /** @type {any} */ (edits.add),
    removeClip: edits.remove,
    prepareClips(names = Object.keys(clips)) { for (const n of names) clips[n]; },
    hasClip: (name) => Object.prototype.hasOwnProperty.call(clips, name),
    setPart(group, values, options) {
      checkPartGroup(group, values);
      return character.updateConfig(values, options);   // pela propriedade: createCharacterLOD a estende
    },
    updateConfig(values, options) {
      if (disposed) throw new Error('updateConfig: personagem já descartado (dispose)');
      return updateCharacterConfig(st, values || {}, options);
    },
  };
  // estado interno para swap.js
  const st = {
    root, hips, torso, cfg, cc, bake, bones, owned, rest, face: mc, ctx, m,
    /** @type {Map<string, THREE.Object3D>} */ spare: new Map(),
    life: () => life,
    setHeight: (h) => { character.heightMeters = h; },
    get clips() { return clips; },
    get baseClips() { return baseClips; },
    get clipsKey() { return clipsKey; },
    set clipsKey(k) { clipsKey = k; },
    setBaseClips(c, { relimit = false } = {}) {
      baseClips = c;
      closeClips(clips);   // o registro velho guarda só os clipes que já criou
      clips = edits.apply(copyClips(c), relimit);
    },
    rebuildClips: (o) => swapRebuildClips(st, o),
  };
  return character;
}
