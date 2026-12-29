// mounts/gear.js — sela e rédeas, feitas sob medida para o dorso medido (seat.js).
import * as THREE from 'three';
import { Voxels, materials, darken, mix } from 'guigo-voxel-engine';
import { S } from '../common.js';

/**
 * Sela: manta, assento, arção na frente e atrás e uma aba de cada lado. A origem é o ponto do assento.
 * @param {number} width meia largura do dorso (voxels)
 * @param {{ color1?: string, color2?: string, length?: number }} [options] couro, manta e comprimento (voxels)
 * @returns {THREE.Mesh}
 */
export function createSaddle(width, { color1 = '6B3F24', color2 = '8E2F2F', length = 12 } = {}) {
  const v = new Voxels(), w = Math.ceil(width), l = Math.round(length / 2), trim = mix(color2, 'FFFFFF', 0.35);
  v.box(-w - 1, 0, -l - 1, w + 1, 1, l + 1, (x, y, z) => (z === -l - 1 || z === l ? trim : color2));                                      // manta
  for (const [a, b] of [[-w - 1, -w], [w, w + 1]]) v.box(a, -6, -l - 1, b, 0, l + 1, (x, y, z) => (y === -6 || z === -l - 1 || z === l ? trim : color2));
  const s = Math.min(w, 4);
  v.box(-s, 1, -l + 1, s, 2, l - 1, color1);
  v.box(-s, 1, -l, s, 4, -l + 2, (x, y) => (y === 3 ? darken(color1, 0.75) : color1));   // arção de trás
  v.box(-1, 1, l - 2, 1, 5, l, (x, y) => (y === 4 ? darken(color1, 0.7) : color1));       // pito
  const me = new THREE.Mesh(v.geometry({ size: S, origin: 'none', bakeNoise: 0 }), materials(S, 0.04));
  me.name = 'SelaMalha'; me.castShadow = me.receiveShadow = true;
  return me;
}

/** Rédeas: uma tira por ponto, esticada a cada quadro da boca da montaria até a mão. */
export function createReins(count, color = 0x3a2416) {
  const group = new THREE.Group(), geometry = new THREE.BoxGeometry(0.4 * S, 0.8 * S, 1), material = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  group.name = 'Redeas';
  for (let i = 0; i < count; i++) { const me = new THREE.Mesh(geometry, material); me.castShadow = true; group.add(me); }
  const dir = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return {
    group,
    /** @param {number} i @param {THREE.Vector3} a @param {THREE.Vector3} b pontas, no sistema do grupo da montaria */
    stretch(i, a, b) {
      const me = group.children[i], len = dir.subVectors(b, a).length();
      me.position.addVectors(a, b).multiplyScalar(0.5); me.scale.z = Math.max(1e-4, len);
      if (len > 1e-6) me.quaternion.setFromUnitVectors(Z, dir.divideScalar(len));
    },
    dispose() { group.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
