export { BASIC_WEAPONS } from "./basic.js";
export type Archetype = import("./archetypes.js").Archetype;
export type WeaponDefinition = import("./registry.js").WeaponDefinition;
export type WeaponBuildOptions = import("./registry.js").WeaponBuildOptions;
export { ARCHETYPES, ARCHETYPE_IDS, archetype, mountForSide } from "./archetypes.js";
export { registerWeapon, validateWeapon, listWeapons, weaponDefinition, createWeapon, weaponPoints, normalizeWeapons, weaponsInHands, attachWeapons, equipWeapons, fistCenter, mountQuaternion, WEAPON_DEFAULTS, WEAPON_KEYS } from "./registry.js";
