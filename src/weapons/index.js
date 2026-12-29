// weapons/index.js — pacote de armas: arquétipos, registro, as 10 armas básicas, as 7 armas de fogo e as animações de uso.
// Importar este módulo registra as armas básicas e as animações de arma (registerClips).
// Arquétipos, registro, malha e encaixe genérico vêm do rig (guigo-voxel-rig); os encaixes do humanoide, os campos
// da configuração e as regras de mão ficam em ./registry.js.
export { ARCHETYPES, ARCHETYPE_IDS, archetype, mountForSide, registerArchetype, setArchetypePose, canMount, archetypeSocketTypes, validateArchetype } from './archetypes.js';
export {
  registerWeapon, validateWeapon, listWeapons, weaponDefinition, createWeapon, weaponPoints,
  normalizeWeapons, weaponsInHands, attachWeapons, equipWeapons, fistCenter, mountQuaternion, WEAPON_DEFAULTS, WEAPON_KEYS,
  HUMANOID_SOCKETS, HAND_SOCKETS, mountWeapons, weaponDefinitions, basicWeapon,
} from './registry.js';
export { BASIC_WEAPONS } from './basic.js';
export { FIREARMS, FIREARM_IDS, FIREARM_NODES, createMissile } from './firearms.js';
import '../animations/weapons.js';
/** @typedef {import('./archetypes.js').Archetype} Archetype */
/** @typedef {import('./archetypes.js').SocketPose} SocketPose */
/** @typedef {import('./registry.js').WeaponDefinition} WeaponDefinition */
/** @typedef {import('./firearms.js').FirearmDefinition} FirearmDefinition */
/** @typedef {import('./registry.js').WeaponBuildOptions} WeaponBuildOptions */
