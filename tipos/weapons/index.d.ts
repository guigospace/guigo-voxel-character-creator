export { BASIC_WEAPONS } from "./basic.js";
export type Archetype = import("./archetypes.js").Archetype;
export type SocketPose = import("./archetypes.js").SocketPose;
export type WeaponDefinition = import("./registry.js").WeaponDefinition;
export type FirearmDefinition = import("./firearms.js").FirearmDefinition;
export type WeaponBuildOptions = import("./registry.js").WeaponBuildOptions;
export { ARCHETYPES, ARCHETYPE_IDS, archetype, mountForSide, registerArchetype, setArchetypePose, canMount, archetypeSocketTypes, validateArchetype } from "./archetypes.js";
export { registerWeapon, validateWeapon, listWeapons, weaponDefinition, createWeapon, weaponPoints, normalizeWeapons, weaponsInHands, attachWeapons, equipWeapons, fistCenter, mountQuaternion, WEAPON_DEFAULTS, WEAPON_KEYS, HUMANOID_SOCKETS, HAND_SOCKETS, mountWeapons, weaponDefinitions, basicWeapon } from "./registry.js";
export { FIREARMS, FIREARM_IDS, FIREARM_NODES, createMissile } from "./firearms.js";
