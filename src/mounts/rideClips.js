// mounts/rideClips.js — transforma qualquer clipe do personagem na versão montada.
//
// Quadril e pernas ficam na postura (styles.js); tronco, cabeça, braços e arma seguem o clipe original. Assim todo
// golpe, tiro, mira, defesa ou gesto, do pacote ou do jogo, funciona sobre a montaria, com os mesmos instantes de
// `userData.impact` e `userData.shots`. A mão livre segura as rédeas.
import * as THREE from 'three';
import { S, D2R } from '../common.js';
import { kneeSlide } from '../animations/base.js';
import { weaponsInHands } from '../weapons/registry.js';

/** Clipes que não fazem sentido montado: deitam, rolam, nadam ou medem o chão com as pernas. */
const ON_FOOT = /^(Crouch|Prone|Dodge|Roll|Sit|Climb|Swim|Jump|Death|PickUp)/;
/** @param {string} name nome do clipe a pé @returns {boolean} */
export const canRide = (name) => !ON_FOOT.test(name);

const LOWER = new Set(['Quadril', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Saia']);
const REINS = [2.2, 5.5, 8.5];   // onde a mão segura as rédeas: lado, altura e frente, a partir do quadril (voxels)
const X = new THREE.Vector3(1, 0, 0);

/** Mãos sem arma: { D, E } (no arco a direita só trabalha ao puxar a corda; nas de duas mãos nenhuma sobra). */
export function freeHands(config) {
  const h = weaponsInHands(config, []), bow = h.E?.archetype.id === 'bow', both = h.D?.archetype.hands === 'both';
  return { D: !h.D, E: !h.E && !both, bow, both, gun: both && !!h.D && !!h.D.archetype.points.fire && h.D.archetype.id !== 'crossbow', armed: !!(h.D || h.E) };
}

/** Braço (duas peças, cotovelo em dobradiça) até um ponto no sistema do tronco: [rotação do braço, do antebraço]. */
function reach(root, L, target) {
  const arm = root.getObjectByName('Braco' + L), fore = root.getObjectByName('Antebraco' + L);
  const a = -fore.position.y, b = -fore.userData.hand[1], u = target.clone().sub(arm.position), d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, u.length()));
  u.normalize();
  const bend = Math.PI - Math.acos((a * a + b * b - d * d) / (2 * a * b));
  const from = new THREE.Vector3(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize();
  const hinge = X.clone().addScaledVector(u, -u.x).normalize(), basis = (v, h) => new THREE.Matrix4().makeBasis(h, v, new THREE.Vector3().crossVectors(h, v));
  const q = new THREE.Quaternion().setFromRotationMatrix(basis(u, hinge).multiply(basis(from, X).transpose()));
  return [q, new THREE.Quaternion().setFromAxisAngle(X, -bend)];
}

/** Quanto uma parte solta (capa, rabo) precisa subir para pousar no dorso em vez de atravessá-lo (radianos). */
function drapeAngle(root, name, lift) {
  const bone = root.getObjectByName(name);
  if (!bone) return 0;
  const pts = [], v = new THREE.Vector3(), q = new THREE.Quaternion();
  for (const o of bone.children) if (o.isMesh) { const pos = o.geometry.getAttribute('position'); for (let i = 0; i < pos.count; i++) pts.push(v.fromBufferAttribute(pos, i).add(o.position).clone()); }
  let y = 0;
  for (let b = bone; b && b.name !== 'Quadril'; b = b.parent) y += b.position.y;
  for (let a = 0; a < 95; a += 3) { q.setFromAxisAngle(X, a * D2R); if (pts.every((p) => v.copy(p).applyQuaternion(q).y + y >= -(lift - 0.5) * S)) return a * D2R; }
  return 95 * D2R;
}

/**
 * Versão montada de um clipe do personagem.
 * @param {{ group: THREE.Object3D, measurements: any, config: any }} character
 * @param {THREE.AnimationClip} clip
 * @param {ReturnType<typeof import('./styles.js').ridingPosture>} posture
 * @param {{ name?: string, reins?: 'free' | 'none' }} [options] reins: 'free' = as mãos sem arma vão às rédeas (padrão); 'none' = seguem o clipe
 * @returns {THREE.AnimationClip}
 */
export function rideClip(character, clip, posture, { name = 'Ride' + clip.name, reins = 'free' } = {}) {
  const root = character.group, m = character.measurements, q = new THREE.Quaternion(), h = new THREE.Quaternion(), undo = posture.hips.clone().invert();
  const track = (n) => clip.tracks.find((t) => t.name === n), hips = track('Quadril.quaternion');
  // o giro pequeno do quadril (os golpes de duas mãos) passa para o tronco; uma volta inteira não cabe na sela
  let turns = false;
  if (hips) for (let i = 0; i < hips.values.length; i += 4) if (Math.abs(hips.values[i + 3]) < Math.cos(25 * D2R)) turns = true;
  const hipsAt = hips && !turns ? hips.createInterpolant() : null, tracks = [];
  const still = (n, value, Type = THREE.QuaternionKeyframeTrack) => { if (root.getObjectByName(n.split('.')[0])) tracks.push(new Type(n, [0], value)); };
  still('Quadril.position', [0, posture.lift * S, 0], THREE.VectorKeyframeTrack);
  still('Quadril.quaternion', posture.hips.toArray());
  for (const L of ['D', 'E']) {
    const { thigh, bend } = posture.legs[L], shin = root.getObjectByName('Canela' + L);
    still('Perna' + L + '.quaternion', thigh.toArray());
    still('Canela' + L + '.quaternion', q.setFromAxisAngle(X, bend * D2R).toArray());
    still('Canela' + L + '.position', [shin.position.x, shin.position.y, (Math.ceil(m.pd / 2)) * S + kneeSlide(m, bend)], THREE.VectorKeyframeTrack);
  }
  if (posture.lap) { still('Saia.quaternion', posture.lap.rotation.toArray()); still('Saia.scale', posture.lap.scale, THREE.VectorKeyframeTrack); }
  const free = freeHands(character.config), hold = reins === 'free' ? ['D', 'E'].filter((L) => free[L]) : [];
  const skip = new Set(hold.flatMap((L) => ['Braco' + L, 'Antebraco' + L]));
  const body = track('Tronco.quaternion'), times = body ? Array.from(body.times) : [0], torso = [];
  const bodyAt = body && body.createInterpolant();
  for (const t of times) {
    if (bodyAt) q.fromArray(Array.from(bodyAt.evaluate(t))); else q.identity();
    if (hipsAt) q.premultiply(h.fromArray(Array.from(hipsAt.evaluate(t))));
    torso.push(...q.premultiply(undo).toArray());
  }
  tracks.push(new THREE.QuaternionKeyframeTrack('Tronco.quaternion', times, torso));
  for (const L of hold) {
    const up = [], fore = [], side = L === 'D' ? -1 : 1, k = m.torso / 16, at = new THREE.Vector3();
    times.forEach((t, i) => {   // a mão fica parada no ar mesmo com o tronco girando
      q.fromArray(torso, i * 4).premultiply(posture.hips).invert();
      const [a, b] = reach(root, L, at.set(side * REINS[0], REINS[1] * k, REINS[2] * k).multiplyScalar(S).applyQuaternion(q));
      up.push(...a.toArray()); fore.push(...b.toArray());
    });
    tracks.push(new THREE.QuaternionKeyframeTrack(`Braco${L}.quaternion`, times, up), new THREE.QuaternionKeyframeTrack(`Antebraco${L}.quaternion`, times, fore));
  }
  const raised = { Capa: drapeAngle(root, 'Capa', posture.lift), Rabo: drapeAngle(root, 'Rabo', posture.lift) };
  for (const t of clip.tracks) {
    const [bone, kind] = t.name.split('.');
    if (LOWER.has(bone) || bone === 'Tronco' || skip.has(bone)) continue;
    const c = t.clone();
    if (raised[bone] && kind === 'quaternion') { h.setFromAxisAngle(X, raised[bone]); for (let i = 0; i < c.values.length; i += 4) q.fromArray(c.values, i).premultiply(h).toArray(c.values, i); }
    tracks.push(c);
  }
  const out = new THREE.AnimationClip(name, clip.duration, tracks);
  out.userData = { ...clip.userData, riding: true };
  return out;
}
