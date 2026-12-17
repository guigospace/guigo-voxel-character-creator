// guigo-voxel-character-creator — API pública.
/** @typedef {import('./character.js').Character} Character */
export { OPTIONS, PALETTES, OUTFITS, outfit, DEFAULT_CONFIG, RACES, CHARACTERS, normalize, randomConfig } from './options.js';
export { createCharacter } from './character.js';
export { registerClips, createClips } from './animations/base.js';
export { createFaceLife, mouthShapesFromText } from './faceLife.js';
export * from './weapons/index.js';
export { randomNpc, crowd, NPC_RACES, NPC_ROLES } from './npc.js';
export { LEGACY_KEYS, LEGACY_VALUES, fromLegacy, legacyValue } from './legacyConfig.js';
export { portrait, portraitPNG, portraitBatch, disposePortraits } from './portrait.js';
export { MOUTH_SHAPES, SCARS, FACE_PAINTS, buildFace, faceGeometries } from './face.js';
export { context, torsoMeshes, capePart, legPart, armPart, headPart, faceMesh, hairMesh, wingParts, tailPart, SLOT_BUILDERS, headDrawContext, bodyDrawContext } from './parts.js';
export {
  registerPart, unregisterPart, listParts, getPart, validatePart, normalizeParts, SLOTS, SLOT_IDS, SLOT_BOUNDS, FACE_AREAS, RECIPE_KEYS,
} from './parts/registry.js';
/** @typedef {import('./parts/store.js').PartSlot} PartSlot */
/** @typedef {import('./parts/registry.js').PartDefinition} PartDefinition */
/** @typedef {import('./parts/registry.js').HeadDrawContext} HeadDrawContext */
/** @typedef {import('./parts/registry.js').BodyDrawContext} BodyDrawContext */
