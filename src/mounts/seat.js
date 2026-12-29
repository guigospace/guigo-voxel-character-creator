// mounts/seat.js — mede o dorso da montaria: onde o cavaleiro senta e quanto as pernas precisam se abrir.
import * as THREE from 'three';
import { S } from '../common.js';

/**
 * @typedef {object} SeatMeasure
 * @property {THREE.Object3D} bone osso que leva o cavaleiro
 * @property {THREE.Vector3} point ponto do assento, em metros, no sistema do osso
 * @property {THREE.Quaternion} rest rotação de repouso do osso, no sistema do grupo da montaria
 * @property {number} width meia largura do dorso (voxels)
 * @property {number} length comprimento do dorso (voxels)
 */

/** Matriz de `o` no sistema de `root` (que pode estar em qualquer lugar da cena). */
export function matrixIn(root, o, out = new THREE.Matrix4()) {
  out.identity();
  for (let b = o; b && b !== root; b = b.parent) { b.updateMatrix(); out.premultiply(b.matrix); }
  return out;
}

/**
 * Mede o assento com a montaria em repouso (chame antes de animá-la).
 * @param {{ group: THREE.Object3D }} mount
 * @param {import('./definitions.js').MountSeat} [seat]
 * @returns {SeatMeasure}
 */
export function measureSeat(mount, seat = {}) {
  const bone = mount.group.getObjectByName(seat.bone || 'Corpo');
  if (!bone) throw new Error(`montaria sem o osso "${seat.bone || 'Corpo'}": diga qual leva o cavaleiro em seat.bone`);
  const M = matrixIn(mount.group, bone), rest = new THREE.Quaternion().setFromRotationMatrix(M);
  // vértices das malhas do osso (sem os filhos: pescoço, asas…), em voxels no sistema dele
  const pts = [], v = new THREE.Vector3();
  for (const o of bone.children) {
    const me = /** @type {THREE.Mesh} */ (o);
    if (!me.isMesh || !me.geometry) continue;
    me.updateMatrix();
    const pos = me.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(me.matrix).divideScalar(S).toArray());
  }
  if (!pts.length && (seat.top === undefined || seat.width === undefined)) throw new Error(`o osso "${bone.name}" não tem malha para medir: dê seat.top e seat.width`);
  const zs = pts.map((p) => p[2]), z0 = Math.min(...zs, 0), z1 = Math.max(...zs, 0), z = (z0 + z1) / 2 + (seat.z || 0) * (z1 - z0) / 2;
  const near = pts.filter((p) => Math.abs(p[2] - z) <= 4), slice = near.length ? near : pts;
  // o dorso: o encaixe das costas, se a criatura tiver (não conta crista nem espinhos); senão, o ponto mais alto
  const back = bone.getObjectByName('Encaixe_costas'), high = Math.max(...slice.map((p) => p[1]));
  const top = seat.top ?? (back && back.parent === bone ? Math.min(high, back.position.y / S) : high);
  const width = seat.width ?? Math.max(1, ...slice.filter((p) => p[1] <= top && p[1] >= top - 8).map((p) => Math.abs(p[0])));
  return { bone, point: new THREE.Vector3(0, top + (seat.lift || 0), z).multiplyScalar(S), rest, width, length: z1 - z0 };
}
