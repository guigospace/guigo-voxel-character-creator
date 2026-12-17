// guigo-voxel-character-creator — API pública.
/** @typedef {import('./character.js').Character} Character */
/** @typedef {import('./character.js').CharacterOptions} CharacterOptions */
/** @typedef {import('./characterCache.js').CharacterCache} CharacterCache */
/** @typedef {import('./lod.js').CharacterLOD} CharacterLOD */
/** @typedef {import('./lod.js').CharacterWithLOD} CharacterWithLOD */
/** @typedef {import('./lod.js').LODOptions} LODOptions */
export { OPTIONS, PALETTES, OUTFITS, outfit, DEFAULT_CONFIG, RACES, CHARACTERS, normalize, randomConfig } from './options.js';
export { createCharacter } from './character.js';
export { registerClips, createClips } from './animations/base.js';
export { createFaceLife, mouthShapesFromText } from './faceLife.js';
export * from './weapons/index.js';
export { randomNpc, crowd, NPC_RACES, NPC_ROLES } from './npc.js';
export { LEGACY_KEYS, LEGACY_VALUES, fromLegacy, legacyValue } from './legacyConfig.js';
export { portrait, portraitPNG, portraitBatch, disposePortraits } from './portrait.js';
export { MOUTH_SHAPES, SCARS, FACE_PAINTS, buildFace, faceGeometries } from './face.js';
export { context, torsoMeshes, capePart, legPart, armPart, headPart, faceMesh, hairMesh, wingParts, tailPart, DIRECT_GEOMETRIES } from './parts.js';
export { characterCache, sharedCharacterCache, cachedGeometries, voxelKey, positionKey, animationClipKey, clipKey, CLIP_CONFIG_FIELDS } from './characterCache.js';
export { createCharacterLOD } from './lod.js';
