// guigo-voxel-character-creator — API pública.
// O que é comum a personagens e criaturas (base das animações, encaixes, arquétipos e registro de armas, validação,
// cache, LOD, troca de peças, GLB) vem do guigo-voxel-rig e continua exportado aqui com os nomes de sempre.
/** @typedef {import('./character.js').Character} Character */
/** @typedef {import('./character.js').CharacterOptions} CharacterOptions */
/** @typedef {import('./characterCache.js').CharacterCache} CharacterCache */
/** @typedef {import('./lod.js').CharacterLOD} CharacterLOD */
/** @typedef {import('./lod.js').CharacterWithLOD} CharacterWithLOD */
/** @typedef {import('./lod.js').LODOptions} LODOptions */
/** @typedef {import('./animations/base.js').ClipContext} ClipContext */
/** @typedef {import('./animations/base.js').ClipKey} ClipKey */
/** @typedef {import('./animations/base.js').ClipFactory} ClipFactory */
/** @typedef {import('./animations/base.js').ClipFactoryOptions} ClipFactoryOptions */
/** @typedef {import('./animations/base.js').ClipFactoryInfo} ClipFactoryInfo */
/** @typedef {import('./validation.js').ValidationResult} ValidationResult */
/** @typedef {import('./validation.js').ValidationProblem} ValidationProblem */
/** @typedef {import('guigo-voxel-rig').SocketDefinition} SocketDefinition */
/** @typedef {import('guigo-voxel-rig').SocketPose} SocketPose */
export { OPTIONS, PALETTES, OUTFITS, outfit, outfitAtTier, DEFAULT_CONFIG, RACES, CHARACTERS, normalize, randomConfig } from './options.js';
export { createCharacter } from './character.js';
export { registerClips, unregisterClips, listClipFactories, createClips, bodyClipKey } from './animations/base.js';
export { validateAnimation } from './validation.js';
export { limitLegs, legLimits, limitLegQuaternion, legAngles, skirtInfo, SKIRT_SETTINGS, SKIRT_BONES } from './skirt.js';
export { createSkirtMeter } from './validation.js';
/** @typedef {import('./skirt.js').SkirtInfo} SkirtInfo */
export { loadClipsFromGLB } from './clipsGLB.js';
export { createFaceLife, mouthShapesFromText } from './faceLife.js';
export * from './weapons/index.js';
export { randomNpc, crowd, NPC_RACES, NPC_ROLES } from './npc.js';
export { LEGACY_KEYS, LEGACY_VALUES, fromLegacy, legacyValue } from './legacyConfig.js';
export { portrait, portraitPNG, portraitBatch, disposePortraits } from './portrait.js';
export { MOUTH_SHAPES, SCARS, FACE_PAINTS, buildFace, faceGeometries, FUR_FIELDS, animalHeadDef } from './face.js';
export { EXTRA_PARTS } from './parts/extraHead.js';
export { ANIMAL_TAILS } from './parts/tails.js';
export { context, torsoMeshes, capePart, legPart, skirtPart, armPart, headPart, faceMesh, hairMesh, wingParts, tailPart, SLOT_BUILDERS, headDrawContext, bodyDrawContext, DIRECT_GEOMETRIES } from './parts.js';
export {
  registerPart, unregisterPart, listParts, getPart, validatePart, normalizeParts, SLOTS, SLOT_IDS, SLOT_BOUNDS, FACE_AREAS, RECIPE_KEYS,
  PART_TIERS, partTier, partAtTier,
} from './parts/registry.js';
/** @typedef {import('./parts/store.js').PartSlot} PartSlot */
/** @typedef {import('./parts/registry.js').PartDefinition} PartDefinition */
/** @typedef {import('./parts/registry.js').HeadDrawContext} HeadDrawContext */
/** @typedef {import('./parts/registry.js').BodyDrawContext} BodyDrawContext */
export { characterCache, sharedCharacterCache, cachedGeometries, headContentKey, voxelKey, positionKey, animationClipKey, clipKey, CLIP_CONFIG_FIELDS } from './characterCache.js';
export { createCharacterLOD } from './lod.js';
export { createClipPreloader } from './clipPreloader.js';
/** @typedef {import('./clipPreloader.js').ClipPreloader} ClipPreloader */
export { lazyClip } from 'guigo-voxel-rig/lazyClips';
export { PART_GROUPS, SWAP_PARTS, partsToRebuild, swapClipActions } from './swap.js';
/** @typedef {import('./swap.js').PartSwapResult} PartSwapResult */
/** @typedef {import('./swap.js').PartSwapOptions} PartSwapOptions */
export * from './mounts/index.js';
/** @typedef {import('./mounts/index.js').MountDefinition} MountDefinition */
/** @typedef {import('./mounts/index.js').Ride} Ride */
/** @typedef {import('./mounts/index.js').RideOptions} RideOptions */
