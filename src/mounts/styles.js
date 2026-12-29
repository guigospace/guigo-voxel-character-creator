// mounts/styles.js — posturas do cavaleiro: o que quadril e pernas fazem no assento. Os braços e o tronco vêm dos clipes.
//
//   registerRidingStyle('emPe', ({ m }) => ({ lift: m.leg, legs: standingLegs() }));
//
// Tudo em voxels e graus, no sistema do personagem (+Z frente, +X esquerda dele), com a origem no assento.
import * as THREE from 'three';
import { S, D2R } from '../common.js';
import { skirtInfo, skirtLap } from '../skirt.js';

/**
 * O que a postura recebe.
 * @typedef {object} RidingStyleContext
 * @property {any} m medidas do personagem (voxels)
 * @property {number} width meia largura do dorso, já com a sela
 * @property {number} knee comprimento da coxa
 * @property {number} hipX distância do pivô da perna ao meio do corpo
 * @property {import('../skirt.js').SkirtInfo | null} skirt
 */
/**
 * @typedef {object} RidingPosture
 * @property {number} lift altura do quadril acima do assento (voxels)
 * @property {number} [yaw] giro do quadril (graus; positivo = para a esquerda). O tronco continua virado para a frente
 * @property {{ D: RidingLeg, E: RidingLeg }} legs perna direita e esquerda
 * @property {number} [lap] quanto a saia sobe com as coxas (graus; padrão 75)
 */
/** @typedef {{ thigh: [number, number, number], shin: [number, number, number] }} RidingLeg direções da coxa e da canela, no sistema do quadril */

/** @type {Map<string, (ctx: RidingStyleContext) => RidingPosture>} */
const STYLES = new Map();
/** Registra uma postura. @param {string} id @param {(ctx: RidingStyleContext) => RidingPosture} make */
export function registerRidingStyle(id, make) {
  if (typeof id !== 'string' || !id || id === 'auto' || typeof make !== 'function') throw new TypeError('registerRidingStyle: dê um id (menos "auto") e uma função');
  STYLES.set(id, make);
}
export const listRidingStyles = () => [...STYLES.keys()];

/** Quanto a coxa vai para o lado para a perna passar por fora do dorso (voxels). */
const sideways = ({ m, width, hipX }) => Math.max(0.5, width + 0.4 + m.pw / 2 - hipX);

// uma perna de cada lado
registerRidingStyle('astride', (c) => {
  const x = Math.min(sideways(c), c.knee * 0.86), y = c.knee * 0.2, z = Math.sqrt(Math.max(0, c.knee ** 2 - x * x - y * y));
  const at = Math.max(0, (c.width - c.hipX) / x);   // onde a coxa cruza a borda do dorso
  const leg = (s) => ({ thigh: [s * x, -y, z], shin: [s * 0.06, -1, -0.22] });
  return { lift: c.m.pd / 2 + y * Math.min(1, at) + 1, legs: { D: leg(-1), E: leg(1) } };
});
// as duas pernas para a esquerda: saias que não abrem
registerRidingStyle('sidesaddle', (c) => {
  const leg = () => ({ thigh: [0, -0.12, 1], shin: [0, -1, 0.05] });
  return { lift: c.m.pd / 2 + 1, yaw: 62, lap: 83, legs: { D: leg(), E: leg() } };
});
// dorso largo demais para montar: sentado em cima, pés à frente
registerRidingStyle('perched', (c) => {
  const leg = (s) => ({ thigh: [s * 0.45, 0.32, 1], shin: [s * 0.1, -0.75, 0.75] });
  return { lift: c.m.pd / 2 + 1, legs: { D: leg(-1), E: leg(1) } };
});

/** Rotação que leva a coxa (e o joelho, uma dobradiça) às direções dadas. */
function legRotation({ thigh, shin }) {
  const d1 = new THREE.Vector3(...thigh).normalize(), d2 = new THREE.Vector3(...shin).normalize(), bend = d1.angleTo(d2);
  const Z = d2.clone().addScaledVector(d1, -Math.cos(bend)).normalize().negate(), Y = d1.negate();
  return { thigh: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z)), bend: bend / D2R };
}

/**
 * Postura de um personagem num dorso, com as rotações prontas.
 * @param {{ group: THREE.Object3D, measurements: any }} character
 * @param {number} width meia largura do dorso (voxels)
 * @param {string} [style] id registrado, ou 'auto': montado, de lado (saia estreita) ou sentado em cima (dorso largo)
 */
export function ridingPosture(character, width, style = 'auto') {
  const m = character.measurements, root = character.group, skirt = skirtInfo(root);
  const knee = -root.getObjectByName('CanelaD').position.y / S, hipX = Math.abs(root.getObjectByName('PernaD').position.x) / S;
  const ctx = { m, width, knee, hipX, skirt }, x = sideways(ctx);
  if (style === 'auto') style = skirt && skirt.limits && Math.asin(Math.min(1, x / knee)) / D2R > skirt.limits.open ? 'sidesaddle' : x > knee * 0.86 ? 'perched' : 'astride';
  const make = STYLES.get(style);
  if (!make) throw new Error(`postura de montar não registrada: "${style}" (há: ${listRidingStyles().join(', ')})`);
  const p = make(ctx), legs = { D: legRotation(p.legs.D), E: legRotation(p.legs.E) };
  const hips = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (p.yaw || 0) * D2R);
  const lap = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(p.lap ?? 75) * D2R);
  return { style, lift: p.lift, hips, legs, lap: skirt && p.lap !== 0 ? { rotation: lap, scale: skirtLap(skirt, m, lap, legs.D.thigh, legs.E.thigh) } : null };
}
