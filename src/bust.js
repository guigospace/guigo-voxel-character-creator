// bust.js — busto em telhado de duas águas que copia a estampa da frente do tronco.
import * as THREE from 'three';
import { darken } from 'guigo-voxel-engine';
import { S } from './common.js';

// ======================================================================================
// BUSTO — formato de telhado de duas águas (laterais retas), do topo do tronco até abaixo do peito.
// A superfície copia, pixel a pixel, a estampa da frente do tronco (a roupa continua por cima).
// ======================================================================================
export const BUST_DEPTH = { pequeno: 1.5, medio: 2.4, grande: 3.4 };
export function bustGeometry(tx0, tx1, z0, tL, size, frontColor) {
  const W = tx1 - tx0, cx = (tx0 + tx1) / 2, yb = Math.max(3, tL - 10), ay = yb + (tL - yb) * 0.32;
  const d = (BUST_DEPTH[size] || BUST_DEPTH.medio) * (0.8 + W / 50);
  // telhado de duas águas: cumeeira horizontal na altura do peito, laterais retas
  const altura = (x, y) => Math.max(0, Math.min((y - yb) / (ay - yb), (tL - y) / (tL - ay))) * d;
  const P = [], N = [], C = [], st = 0.5, zf = z0 + 0.01;
  const tri = (a, b, c, col) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[2] < 0) { [b, c] = [c, b]; n = n.map(k => -k); }
    const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    for (const p of [a, b, c]) { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(...col); }
  };
  for (let x = tx0; x < tx1 - 1e-6; x += st) for (let y = yb; y < tL - 1e-6; y += st) {
    const q = [[x, y], [x + st, y], [x + st, y + st], [x, y + st]].map(([a, b]) => [a, b, zf + altura(a, b)]);
    if (q.every(p => p[2] <= zf + 1e-4)) continue;
    const col = frontColor(Math.floor(x + 1e-6), Math.floor(y + 1e-6));
    // escolhe a diagonal que segue as arestas do telhado
    const hc = zf + altura(x + st / 2, y + st / 2);
    if (Math.abs((q[0][2] + q[2][2]) / 2 - hc) <= Math.abs((q[1][2] + q[3][2]) / 2 - hc)) { tri(q[0], q[1], q[2], col); tri(q[0], q[2], q[3], col); }
    else { tri(q[0], q[1], q[3], col); tri(q[1], q[2], q[3], col); }
  }
  // paredes laterais verticais (fecham as pontas do telhado)
  for (const [xs, nx] of [[tx0, -1], [tx1, 1]]) {
    const colx = nx < 0 ? tx0 : tx1 - 1;
    for (let y = yb; y < tL - 1e-6; y += st) {
      const h0 = altura(xs, y), h1 = altura(xs, y + st);
      if (h0 <= 1e-4 && h1 <= 1e-4) continue;
      const col = darken(frontColor(colx, Math.floor(y + 1e-6)), 0.9), n = [nx, 0, 0];
      const quad = [[xs, y, zf], [xs, y + st, zf], [xs, y + st, zf + h1], [xs, y, zf + h0]];
      const order = nx > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of order) { const p = quad[i]; P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(...col); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex([...Array(P.length / 3).keys()]); g.addGroup(0, P.length / 3, 0);
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.size = S;
  return g;
}
