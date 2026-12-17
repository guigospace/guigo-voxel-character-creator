// weapons/index.js — pacote de armas: arquétipos, registro, as 10 armas básicas e as animações de uso.
// Importar este módulo registra as armas básicas e as animações de arma (registerClips).
export { ARCHETYPES, ARCHETYPE_IDS, archetype, mountForSide } from './archetypes.js';
export {
  registerWeapon, validateWeapon, listWeapons, weaponDefinition, createWeapon, weaponPoints,
  normalizeWeapons, weaponsInHands, attachWeapons, equipWeapons, fistCenter, mountQuaternion, WEAPON_DEFAULTS, WEAPON_KEYS,
} from './registry.js';
export { BASIC_WEAPONS } from './basic.js';
import '../animations/weapons.js';
/** @typedef {import('./archetypes.js').Archetype} Archetype */
/** @typedef {import('./registry.js').WeaponDefinition} WeaponDefinition */
/** @typedef {import('./registry.js').WeaponBuildOptions} WeaponBuildOptions */
