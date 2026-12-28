// caudas_antigas.mjs — os desenhos das caudas de antes de src/parts/tails.js. O teste de compatibilidade os registra por cima,
// para continuar comparando com a geometria gravada no formato antigo.
import { mix, darken, color, noise } from 'guigo-voxel-engine';

export const CAUDAS_ANTIGAS = {
  catTail({ voxels: V, hairColor: hc }) {
    V.curve([[0, 0, -1], [0, -2, -4], [0, 0, -8], [0, 5, -10], [1, 9, -10], [2, 12, -8]], 1.3, 1.1, (x, y, z, t) => hc(x, y, z, 2, t > 0.85));
  },
  foxTail({ voxels: V, hairColor: hc }) {
    const pts = [[0, -1, -3, 2.2], [0, 0, -6, 3.2], [0, 3, -9, 4], [0, 7, -11, 4], [0, 11, -11, 3.2], [0, 14, -10, 2]];
    for (const [x, y, z, r] of pts) V.ellipsoid(x, y, z, r, r, r, (xx, yy, zz) => (yy > 11 ? color('F4F0E8') : hc(xx, yy, zz, 5)), false, (a, b, c) => (noise(a, b, c, 2, 3) - 0.5) * 0.3);
  },
  dragonTail({ voxels: V, m, skin, color1: ca, accessories: acc }) {
    const base = acc.has('batWings') || acc.has('horns') ? ca : skin;
    V.curve([[0, 0, -1], [0, -4, -5], [0, -10, -10], [0, -m.leg + 3, -15], [0, -m.leg + 1, -22]], 3, 0.8, (x, y, z, t) => (y > -m.leg && (z + y) % 4 === 0 ? darken(base, 0.75) : base));
    for (let i = 0; i < 6; i++) { const t = i / 6, z = -3 - t * 17, y = -2 - t * (m.leg - 2); V.box(0, Math.round(y + 2.5 - t * 1.5), Math.round(z), 1, Math.round(y + 4 - t * 2), Math.round(z) + 1, darken(base, 0.6)); }
  },
};
