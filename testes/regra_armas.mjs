// regra_armas.mjs — a regra de colisão das armas, num lugar só: usada por colisao_armas.mjs (o comando) e colada em
// avaliar/colisao.html (a página que mostra os casos), para os dois medirem a mesma coisa.
//
// REGRA (decidida pelo usuário): a arma desenhada pode entrar até 1 voxel no rosto/cabeça, no tronco ou no chão, em
// quadros isolados. Chapéu, chifre, barba, cabelo e roupa são livres (e pernas, braços, capa, asas e rabo não contam).
//
//  - Profundidade: quanto um ponto da superfície da arma está DENTRO da parte do corpo: a distância dele até a
//    superfície mais próxima dela, em voxels de 2,5 cm. No chão, quanto o ponto mais baixo está abaixo de y = 0.
//  - Contato: profundidade acima de CONTACT (0,05 voxel = 1,25 mm; abaixo disso é encostar, não entrar).
//  - Quadro isolado: a 60 quadros/s, um trecho de contato seguido de no máximo ISOLATED_FRAMES quadros (6 = 0,1 s) que
//    não inclua a pose em que o clipe para (o último quadro de um clipe sem laço, que o jogo segura na tela). Num clipe
//    com laço, o fim emenda com o começo e o trecho é contado através da emenda.
//  - Fora da margem: qualquer quadro com mais de MAX_DEPTH (1 voxel), ou um trecho de contato que não é isolado.
//
// Corpo medido: a cabeça é o prisma octogonal do rosto (malha 'Rosto'), exato. O tronco é o do corpo sem os relevos da
// roupa (camiseta lisa, sem acessórios): caixa do tronco, pescoço, ombros e busto.

import * as THREE from 'three';
import { S } from '../src/common.js';
import { normalize } from '../src/options.js';
import { context, torsoMeshes } from '../src/parts.js';
import { HW, HC, CH, HZ } from '../src/face.js';

export const MAX_DEPTH = 1;
export const CONTACT = 0.05;
export const ISOLATED_FRAMES = 6;
export const RULE_FPS = 60;
/** Folga para comparar com MAX_DEPTH (arredondamento de ponto flutuante). */
const ROUNDING = 1e-3;
export const RULE_PARTS = ['cabeca', 'tronco', 'chao'];

// ---------- cabeça: prisma convexo, profundidade exata ----------
const HEAD_BOUNDS = { min: [-HW, HC - HW, -HZ], max: [HW, HC + HW, HZ] };
const headDepth = (x, y, z) => {
  const ax = Math.abs(x), ay = Math.abs(y - HC);
  return Math.min(HW - ax, HW - ay, HZ - Math.abs(z), (2 * HW - CH - ax - ay) * Math.SQRT1_2);
};

// ---------- tronco: sólido em células de 1/Q voxel ----------
const Q = 4;   // o busto é inclinado: arredondado a 1/4 de voxel; o resto do tronco é exato (caixas de voxels)
/** Sólido (células ocupadas) do tronco sem roupa em relevo, a partir das malhas que o pacote gera. */
function torsoSolid(cfg) {
  const bare = normalize({ ...cfg, top: 'tankTop', bottom: 'pants', gloves: 'none', shoes: 'shoes', accessories: [] });
  const [body, bust] = torsoMeshes(context(bare));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of [body, bust]) if (m) {
    const p = m.geometry.getAttribute('position').array;
    for (let i = 0; i < p.length; i++) { const v = p[i] / S; if (v < lo[i % 3]) lo[i % 3] = v; if (v > hi[i % 3]) hi[i % 3] = v; }
  }
  const o = lo.map((v) => Math.floor(v + 1e-4) - 1), dim = hi.map((v, k) => (Math.ceil(v - 1e-4) + 1 - o[k]) * Q);
  const [nx, ny, nz] = dim, at = (i, j, k) => (i * ny + j) * nz + k;
  const solid = new Uint8Array(nx * ny * nz);
  // corpo de voxels: em cada coluna ao longo de z, as faces de normal ±z abrem e fecham o sólido
  const p = body.geometry.getAttribute('position').array, idx = body.geometry.index.array;
  const flips = new Map();
  for (let t = 0; t < idx.length; t += 6) {   // dois triângulos por retângulo
    const v = [0, 1, 2, 3, 4, 5].map((n) => [0, 1, 2].map((k) => Math.round(p[idx[t + n] * 3 + k] / S) - o[k]));
    if (!v.every((c) => c[2] === v[0][2])) continue;
    const x0 = Math.min(...v.map((c) => c[0])), x1 = Math.max(...v.map((c) => c[0])), y0 = Math.min(...v.map((c) => c[1])), y1 = Math.max(...v.map((c) => c[1]));
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) { const key = x + ',' + y; if (!flips.has(key)) flips.set(key, []); flips.get(key).push(v[0][2]); }
  }
  const fill = (x0, x1, y0, y1, z0, z1) => { for (let i = x0; i < x1; i++) for (let j = y0; j < y1; j++) for (let k = z0; k < z1; k++) solid[at(i, j, k)] = 1; };
  for (const [key, zs] of flips) {
    const [x, y] = key.split(',').map(Number); zs.sort((a, b) => a - b);
    if (zs.length % 2) throw new Error('tronco: malha aberta em ' + key);
    for (let n = 0; n < zs.length; n += 2) fill(x * Q, (x + 1) * Q, y * Q, (y + 1) * Q, zs[n] * Q, zs[n + 1] * Q);
  }
  // busto: relevo z(x, y) sobre a frente do tronco (vértices a cada meio voxel, voltados para a frente)
  if (bust) {
    const bp = bust.geometry.getAttribute('position').array, bn = bust.geometry.getAttribute('normal').array;
    let front = Infinity;
    for (let i = 2; i < bp.length; i += 3) front = Math.min(front, bp[i] / S);
    front = Math.round(front);
    for (let t = 0; t < bp.length; t += 9) {
      if (bn[t + 2] < 0.05) continue;
      const v = [0, 3, 6].map((n) => [bp[t + n] / S, bp[t + n + 1] / S, bp[t + n + 2] / S]);
      const x0 = Math.min(...v.map((c) => c[0])), x1 = Math.max(...v.map((c) => c[0])), y0 = Math.min(...v.map((c) => c[1])), y1 = Math.max(...v.map((c) => c[1]));
      const [a, b, c] = v, det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      for (let i = Math.floor((x0 - o[0]) * Q); i < Math.ceil((x1 - o[0]) * Q - 1e-6); i++) for (let j = Math.floor((y0 - o[1]) * Q); j < Math.ceil((y1 - o[1]) * Q - 1e-6); j++) {
        if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
        const x = (i + 0.5) / Q + o[0], y = (j + 0.5) / Q + o[1];
        const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det, w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
        if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
        const z = a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2]);
        fill(i, i + 1, j, j + 1, (front - o[2]) * Q, Math.min(nz, Math.round((z - o[2]) * Q)));
      }
    }
  }
  for (const m of [body, bust]) if (m) m.geometry.dispose();
  // distância (em células) até a célula vazia mais próxima, em blocos (Chebyshev): limita a busca exata
  const reach = new Uint8Array(solid.length);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) if (solid[at(i, j, k)]) reach[at(i, j, k)] = 255;
  const relax = (id, n) => { if (reach[id] > reach[n] + 1) reach[id] = reach[n] + 1; };
  const steps = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) { const s = a * ny * nz + b * nz + c; if (s < 0) steps.push(s); }
  for (let id = 0; id < solid.length; id++) if (reach[id]) for (const s of steps) relax(id, id + s);          // a borda da grade é sempre vazia
  for (let id = solid.length - 1; id >= 0; id--) if (reach[id]) for (const s of steps) relax(id, id - s);
  return { o, dim, solid, reach, at };
}
/** Profundidade exata do ponto (voxels) no sólido; `floor`: não calcula se não puder passar disso. */
function solidDepth({ o, dim, solid, reach, at }, x, y, z, floor) {
  const px = (x - o[0]) * Q, py = (y - o[1]) * Q, pz = (z - o[2]) * Q, i = Math.floor(px), j = Math.floor(py), k = Math.floor(pz);
  if (i < 0 || j < 0 || k < 0 || i >= dim[0] || j >= dim[1] || k >= dim[2]) return 0;
  const r = reach[at(i, j, k)];
  if (!r || r * Math.sqrt(3) <= floor * Q) return 0;
  // a célula vazia mais próxima está a no máximo r·√3 células
  let best = Infinity;
  const R = Math.ceil(r * Math.sqrt(3));
  for (let a = Math.max(0, i - R); a <= Math.min(dim[0] - 1, i + R); a++) {
    const dx = Math.max(a - px, 0, px - a - 1); if (dx * dx >= best) continue;
    for (let b = Math.max(0, j - R); b <= Math.min(dim[1] - 1, j + R); b++) {
      const dy = Math.max(b - py, 0, py - b - 1), dxy = dx * dx + dy * dy; if (dxy >= best) continue;
      for (let c = Math.max(0, k - R); c <= Math.min(dim[2] - 1, k + R); c++) {
        if (solid[at(a, b, c)]) continue;
        const dz = Math.max(c - pz, 0, pz - c - 1), d = dxy + dz * dz;
        if (d < best) best = d;
      }
    }
  }
  return Math.sqrt(best) / Q;
}
const torsos = new Map();
const TORSO_FIELDS = ['height', 'width', 'breasts', 'bust'];
function torsoFor(cfg) {
  const key = TORSO_FIELDS.map((f) => String(cfg[f])).join('|');
  if (!torsos.has(key)) torsos.set(key, torsoSolid(cfg));
  return torsos.get(key);
}

// ---------- superfície da arma: pontos a cada 1/4 de voxel ----------
const samplesByGeometry = new WeakMap();
function weaponSamples(geo) {
  let r = samplesByGeometry.get(geo);
  if (r) return r;
  const pos = geo.getAttribute('position').array, idx = geo.index.array, seen = new Set(), pts = [], verts = new Set();
  const add = (x, y, z) => { const k = `${Math.round(x * 64)},${Math.round(y * 64)},${Math.round(z * 64)}`; if (!seen.has(k)) { seen.add(k); pts.push(x, y, z); } };
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((e) => pos[idx[t + k] * 3 + e] / S));
    const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), n = Math.max(1, Math.ceil(Math.max(len(a, b), len(b, c), len(a, c)) * 4));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const u = i / n, v = j / n, w = 1 - u - v;
      add(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v);
    }
    for (const v of [a, b, c]) verts.add(v.join(','));
  }
  const vertices = Float32Array.from([...verts].flatMap((s) => s.split(',').map(Number)));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  vertices.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  r = { points: Float32Array.from(pts), vertices, center: lo.map((v, k) => (v + hi[k]) / 2), half: lo.map((v, k) => (hi[k] - v) / 2) };
  samplesByGeometry.set(geo, r);
  return r;
}
const inWeapon = (o, root) => { for (let x = o; x && x !== root; x = x.parent) if (x.name === 'ArmaD' || x.name === 'ArmaE') return true; return false; };
const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };

/**
 * Medidor de um personagem armado. `pose()` mede a pose atual (com matrixWorld em dia) e devolve, por parte
 * (RULE_PARTS), a profundidade em voxels (0 = fora) e o ponto da arma mais fundo, em metros no mundo.
 * @param {{ group: THREE.Object3D, config: object }} character
 */
export function weaponMeter(character) {
  const root = character.group;
  /** @type {THREE.Mesh[]} */
  const weapons = [];
  root.traverse((o) => { if (/** @type {any} */ (o).isMesh && inWeapon(o, root)) weapons.push(/** @type {any} */ (o)); });
  const torso = torsoFor(character.config);
  const tMin = torso.o.map((v) => v + 1), tMax = torso.o.map((v, k) => v + torso.dim[k] / Q - 1);
  const bodies = [
    { part: 'cabeca', bone: root.getObjectByName('Cabeca'), ...HEAD_BOUNDS, depth: headDepth },
    { part: 'tronco', bone: root.getObjectByName('Tronco'), min: tMin, max: tMax, depth: (x, y, z, floor) => solidDepth(torso, x, y, z, floor) },
  ];
  const inv = new THREE.Matrix4(), M = new THREE.Matrix4();
  return {
    weapons,
    pose() {
      const r = Object.fromEntries(RULE_PARTS.map((n) => [n, { depth: 0, point: null }]));
      const visible = weapons.filter(shown);
      for (const b of bodies) {
        inv.copy(b.bone.matrixWorld).invert();
        const out = r[b.part];
        for (const w of visible) {
          const e = M.multiplyMatrices(inv, w.matrixWorld).elements, s = weaponSamples(w.geometry), tx = e[12] / S, ty = e[13] / S, tz = e[14] / S;
          // caixa da arma (alinhada ao osso) longe da parte: nada a medir
          let away = false;
          for (let k = 0; k < 3 && !away; k++) {
            const c = e[k] * s.center[0] + e[4 + k] * s.center[1] + e[8 + k] * s.center[2] + e[12 + k] / S;
            const h = Math.abs(e[k]) * s.half[0] + Math.abs(e[4 + k]) * s.half[1] + Math.abs(e[8 + k]) * s.half[2];
            away = c + h <= b.min[k] || c - h >= b.max[k];
          }
          if (away) continue;
          const p = s.points, [x0, y0, z0] = b.min, [x1, y1, z1] = b.max;
          for (let i = 0; i < p.length; i += 3) {
            const x = e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2] + tx; if (x <= x0 || x >= x1) continue;
            const y = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + ty; if (y <= y0 || y >= y1) continue;
            const z = e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2] + tz; if (z <= z0 || z >= z1) continue;
            const d = b.depth(x, y, z, out.depth);
            if (d > out.depth) { out.depth = d; out.point = [x * S, y * S, z * S]; }
          }
        }
        if (out.point) out.point = new THREE.Vector3(...out.point).applyMatrix4(b.bone.matrixWorld).toArray();
      }
      for (const w of visible) {
        const e = w.matrixWorld.elements, v = weaponSamples(w.geometry).vertices;
        for (let i = 0; i < v.length; i += 3) {
          const d = -(e[1] * v[i] + e[5] * v[i + 1] + e[9] * v[i + 2] + e[13] / S);
          if (d > r.chao.depth) { r.chao.depth = d; r.chao.point = [0, 1, 2].map((k) => (e[k] * v[i] + e[4 + k] * v[i + 1] + e[8 + k] * v[i + 2]) * S + e[12 + k]); }
        }
      }
      return r;
    },
  };
}

/**
 * Aplica a regra à profundidade de cada quadro de um clipe (um valor por quadro, a RULE_FPS).
 * @param {ArrayLike<number>} depths
 * @param {boolean} loop o clipe tem laço
 * @returns {{ depth: number, frame: number, contact: number, longest: number, from: number, held: boolean, deep: boolean, lasting: boolean, ok: boolean }}
 *   depth/frame: o pior quadro; contact: quadros em contato; longest/from: maior trecho seguido e onde começa;
 *   held: o contato inclui a pose em que o clipe para; deep: passa de MAX_DEPTH; lasting: há trecho não isolado
 */
export function judge(depths, loop) {
  const n = depths.length;
  let depth = 0, frame = 0, contact = 0;
  for (let f = 0; f < n; f++) { if (depths[f] > depth) { depth = depths[f]; frame = f; } if (depths[f] > CONTACT) contact++; }
  let longest = 0, from = 0;
  if (contact === n) { longest = n; }
  else for (let f = 0; f < n; f++) {
    const before = f > 0 ? depths[f - 1] : loop ? depths[n - 1] : 0;
    if (!(depths[f] > CONTACT) || before > CONTACT) continue;   // só começos de trecho
    let k = 0; while (k < n && (loop || f + k < n) && depths[(f + k) % n] > CONTACT) k++;
    if (k > longest) { longest = k; from = f; }
  }
  const held = !loop && depths[n - 1] > CONTACT, deep = depth > MAX_DEPTH + ROUNDING, lasting = longest > ISOLATED_FRAMES || held;
  return { depth, frame, contact, longest, from, held, deep, lasting, ok: !deep && !lasting };
}

/** Quadros medidos de um clipe: tempo de cada um. Num laço, o último instante (= o primeiro) não se repete. */
export function frameTimes(clip) {
  const loop = clip.userData?.loop !== false, n = Math.floor(clip.duration * RULE_FPS + 1e-6), t = [];
  for (let f = 0; f <= n; f++) t.push(Math.min(f / RULE_FPS, clip.duration - 1e-6));
  if (loop && clip.duration - n / RULE_FPS < 1e-6) t.pop();
  if (!loop && clip.duration - n / RULE_FPS > 1e-3) t.push(clip.duration - 1e-6);
  return t;
}

/**
 * Mede um clipe inteiro: por parte, o resultado de judge() e a profundidade de cada quadro.
 * @param {{ group: THREE.Object3D }} character
 * @param {THREE.AnimationClip} clip
 * @param {ReturnType<typeof weaponMeter>} meter
 */
export function measureWeaponClip(character, clip, meter) {
  const loop = clip.userData?.loop !== false, times = frameTimes(clip);
  const depths = Object.fromEntries(RULE_PARTS.map((n) => [n, new Float32Array(times.length)]));
  const mixer = new THREE.AnimationMixer(character.group); mixer.clipAction(clip).play();
  times.forEach((t, f) => {
    mixer.setTime(t); character.group.updateMatrixWorld(true);
    const r = meter.pose();
    for (const n of RULE_PARTS) depths[n][f] = r[n].depth;
  });
  mixer.stopAllAction(); mixer.uncacheRoot(character.group);
  return Object.fromEntries(RULE_PARTS.map((n) => [n, { ...judge(depths[n], loop), depths: depths[n] }]));
}
