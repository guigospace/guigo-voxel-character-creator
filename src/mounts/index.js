// mounts/index.js — montarias: base para qualquer criatura levar um personagem, com armas, mira e animações do jogo.
export { MOUNT_MEDIA, registerMount, unregisterMount, listMounts, mountDefinition, validateMount } from './definitions.js';
export { registerRidingStyle, listRidingStyles, ridingPosture } from './styles.js';
export { rideClip, canRide } from './rideClips.js';
export { measureSeat } from './seat.js';
export { createSaddle } from './gear.js';
export { createRide, RIDING_AIM } from './ride.js';
/** @typedef {import('./definitions.js').MountDefinition} MountDefinition */
/** @typedef {import('./definitions.js').MountState} MountState */
/** @typedef {import('./definitions.js').MountSeat} MountSeat */
/** @typedef {import('./styles.js').RidingPosture} RidingPosture */
/** @typedef {import('./styles.js').RidingStyleContext} RidingStyleContext */
/** @typedef {import('./ride.js').Ride} Ride */
/** @typedef {import('./ride.js').RideOptions} RideOptions */
