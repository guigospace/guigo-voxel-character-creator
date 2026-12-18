// validation.js — medição de colisão e de contato com o chão durante uma animação.
//
// É o núcleo que testes/colisao.mjs e testes/acoes.mjs usam; o jogo o usa (via validateAnimation)
// para conferir clipes customizados antes de publicá-los.
//
// Como a distância é medida: cada malha é amostrada em pontos sobre a superfície (a cada meio voxel),
// transformada para o mundo a cada quadro, e a menor distância ponto-a-ponto entre dois grupos é
// obtida com uma grade espacial. A precisão é de ~meio voxel (1,25 cm).

import * as THREE from 'three';
import { S } from './common.js';

const VOXEL = S;
const SAMPLE_STEP = VOXEL / 2;
const CELL = 0.05;

// ---------- grupos e pares (extensíveis) ----------
/** nome → predicado(malha, caminho, segmentos) => boolean. Os testes de armas acrescentam os seus. */
export const GROUPS = new Map();
/** @type {{ a: string, b: string, label: string }[]} */
export const PAIRS = [];

/** Define um grupo de malhas do personagem (para medir distâncias entre grupos). */
export function registerGroup(name, predicate) { GROUPS.set(name, predicate); }
/** Define um par de grupos cuja distância é medida. */
export function registerPair(a, b, label = `${a}×${b}`) {
  if (!PAIRS.some((p) => p.a === a && p.b === b)) PAIRS.push({ a, b, label });
}

const has = (segs, ...names) => names.some((n) => segs.includes(n));
const isTorso = (segs) => segs[0] === 'Quadril' && segs[1] === 'Tronco' && !has(segs, 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'Capa', 'AsaD', 'AsaE');
registerGroup('cabeca', (m, c, s) => has(s, 'Cabeca'));             // rosto + cabelo/chapéu/chifres/orelhas
registerGroup('tronco', (m, c, s) => isTorso(s));                   // inclui busto e ombros
registerGroup('bracoD', (m, c, s) => has(s, 'BracoD', 'AntebracoD'));
registerGroup('bracoE', (m, c, s) => has(s, 'BracoE', 'AntebracoE'));
registerGroup('pernaD', (m, c, s) => has(s, 'PernaD'));
registerGroup('pernaE', (m, c, s) => has(s, 'PernaE'));
registerGroup('capa', (m, c, s) => has(s, 'Capa'));
registerGroup('arma', (m, c, s) => has(s, 'ArmaD', 'ArmaE'));       // armas nas mãos (vazio sem armas)
for (const l of ['D', 'E']) {
  registerPair('braco' + l, 'cabeca');
  registerPair('braco' + l, 'tronco');
  registerPair('perna' + l, 'tronco');
}
registerPair('pernaD', 'pernaE');
registerPair('arma', 'cabeca');
registerPair('arma', 'tronco');
registerPair('arma', 'pernaD');
registerPair('arma', 'pernaE');

// ---------- utilidades de grafo ----------
export function* meshesOf(root) {
  const stack = [root];
  while (stack.length) { const o = stack.pop(); if (o.isMesh) yield o; for (const f of o.children) stack.push(f); }
}
export function pathOf(node, root) {
  const p = [];
  for (let o = node; o && o !== root; o = o.parent) p.unshift(o.name || (o.isMesh ? 'malha' : 'no'));
  return p.join('/');
}
const round4 = (v) => Math.round(v * 10000) / 10000;

// ---------- amostragem de superfície ----------
function sampleGeometry(geo) {
  const pos = geo.getAttribute('position').array, idx = geo.index ? geo.index.array : null, out = [];
  const count = idx ? idx.length : pos.length / 3;
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  for (let t = 0; t < count; t += 3) {
    const i0 = idx ? idx[t] : t, i1 = idx ? idx[t + 1] : t + 1, i2 = idx ? idx[t + 2] : t + 2;
    for (let k = 0; k < 3; k++) { a[k] = pos[i0 * 3 + k]; b[k] = pos[i1 * 3 + k]; c[k] = pos[i2 * 3 + k]; }
    const e = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
    const n = Math.max(1, Math.ceil(e / SAMPLE_STEP));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const u = i / n, v = j / n, w = 1 - u - v;
      out.push(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v);
    }
  }
  return Float32Array.from(out);
}

function prepareGroups(root, usedNames) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  for (const name of usedNames) groups.set(name, []);
  for (const m of meshesOf(root)) {
    const path = pathOf(m, root), segs = path.split('/');
    for (const name of usedNames) if (GROUPS.get(name)(m, path, segs)) {
      if (!m._amostras) m._amostras = sampleGeometry(m.geometry);
      groups.get(name).push(m);
    }
  }
  return groups;
}

function worldPoints(meshes) {
  let n = 0; for (const m of meshes) n += m._amostras.length;
  const out = new Float32Array(n); let o = 0;
  for (const m of meshes) {
    const e = m.matrixWorld.elements, s = m._amostras;
    for (let i = 0; i < s.length; i += 3, o += 3) {
      const x = s[i], y = s[i + 1], z = s[i + 2];
      out[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      out[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      out[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  }
  return out;
}

function buildGrid(p) {
  const g = new Map(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    const cx = Math.floor(p[i] / CELL), cy = Math.floor(p[i + 1] / CELL), cz = Math.floor(p[i + 2] / CELL);
    const k = (cx * 4096 + cy) * 4096 + cz;
    let l = g.get(k); if (!l) g.set(k, l = []); l.push(i);
    for (let d = 0; d < 3; d++) { if (p[i + d] < min[d]) min[d] = p[i + d]; if (p[i + d] > max[d]) max[d] = p[i + d]; }
  }
  return { g, p, min, max };
}

// menor distância entre os pontos A e a grade de B, limitada a `reach`
function nearest(A, GB, reach) {
  let best = reach, pair = null;
  const { g, p: B, min, max } = GB;
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    const dx = Math.max(min[0] - x, 0, x - max[0]), dy = Math.max(min[1] - y, 0, y - max[1]), dz = Math.max(min[2] - z, 0, z - max[2]);
    if (Math.hypot(dx, dy, dz) >= best) continue;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
    for (let r = 0; r * CELL <= best; r++) {
      for (let ax = -r; ax <= r; ax++) for (let ay = -r; ay <= r; ay++) for (let az = -r; az <= r; az++) {
        if (Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az)) !== r) continue;
        const l = g.get(((cx + ax) * 4096 + cy + ay) * 4096 + cz + az);
        if (!l) continue;
        for (const j of l) {
          const d = Math.hypot(B[j] - x, B[j + 1] - y, B[j + 2] - z);
          if (d < best) { best = d; pair = [i, j]; }
        }
      }
    }
  }
  return { distancia: best, ponto: pair ? { a: [A[pair[0]], A[pair[0] + 1], A[pair[0] + 2]].map(round4), b: [B[pair[1]], B[pair[1] + 1], B[pair[1] + 2]].map(round4) } : null };
}

/**
 * Prepara a medição de um personagem: devolve `pose(cotas, reach)`, que mede todos os pares ativos na pose
 * atual (`{ rótulo: { distancia, ponto } }`, em metros, limitados a `reach` ou à cota do rótulo).
 * @param {{ group: THREE.Object3D }} character
 */
export function createMeasurer(character) {
  const pairs = PAIRS.filter((x) => GROUPS.has(x.a) && GROUPS.has(x.b));
  const used = [...new Set(pairs.flatMap((x) => [x.a, x.b]))];
  const groups = prepareGroups(character.group, used);
  const active = pairs.filter((x) => groups.get(x.a).length && groups.get(x.b).length);
  return {
    labels: active.map((x) => x.label),
    pose(cotas = {}, reach = 0.4) {
      character.group.updateMatrixWorld(true);
      const pts = new Map(), grids = new Map(), r = {};
      const P = (n) => pts.get(n) || (pts.set(n, worldPoints(groups.get(n))), pts.get(n));
      const G = (n) => grids.get(n) || (grids.set(n, buildGrid(P(n))), grids.get(n));
      for (const x of active) r[x.label] = nearest(P(x.a), G(x.b), cotas[x.label] ?? reach);
      return r;
    },
  };
}

// ---------- perna × saia ----------
const SKIRT_PANEL_BONES = { F: 'SaiaF', T: 'SaiaT', D: 'SaiaD', E: 'SaiaE' };
/**
 * Medidor de quanto a coxa sai do contorno da saia acima da barra (perna × saia). Devolve null se o personagem
 * não tem saia. `pose()` mede a pose atual: a maior distância (m) de um ponto da superfície das pernas para fora
 * da face de fora de um painel, contando só os pontos acima da fileira da barra e dentro da largura do painel
 * (a perna aparecendo por baixo da barra não conta). Negativo = a perna fica toda por dentro.
 * Saia sem painéis (`panels: false`) é medida como uma peça só, presa ao Quadril.
 * @param {{ group: THREE.Object3D }} character
 */
export function createSkirtMeter(character) {
  const root = character.group, info = root.userData && root.userData.skirt;
  if (!info) return null;
  root.updateMatrixWorld(true);
  const legs = [];
  for (const m of meshesOf(root)) {
    const segs = pathOf(m, root).split('/');
    if (has(segs, 'PernaD', 'PernaE')) { if (!m._amostras) m._amostras = sampleGeometry(m.geometry); legs.push(m); }
  }
  const len = info.len, rows = info.rows, first = rows[0][0];
  const rowAt = (y) => rows[Math.floor(y) - first];
  const frames = [];
  for (const k of ['F', 'T', 'D', 'E']) {
    const bone = root.getObjectByName(info.panels ? SKIRT_PANEL_BONES[k] : 'Quadril');
    if (bone) frames.push({ k, bone, pivot: info.panels ? info.pivots[k] : [0, 0, 0] });
  }
  const inv = new THREE.Matrix4();
  return {
    pose() {
      root.updateMatrixWorld(true);
      const P = worldPoints(legs);
      let best = -Infinity, at = null;
      for (const { k, bone, pivot } of frames) {
        const e = inv.copy(bone.matrixWorld).invert().elements;
        for (let i = 0; i < P.length; i += 3) {
          const wx = P[i], wy = P[i + 1], wz = P[i + 2];
          const y = (e[1] * wx + e[5] * wy + e[9] * wz + e[13]) / VOXEL + pivot[1];
          if (y < 2 - len || y >= 1) continue;                      // abaixo da barra ou acima da cintura
          const r = rowAt(y);
          if (!r) continue;
          const x = (e[0] * wx + e[4] * wy + e[8] * wz + e[12]) / VOXEL + pivot[0];
          const z = (e[2] * wx + e[6] * wy + e[10] * wz + e[14]) / VOXEL + pivot[2];
          const [, x0, x1, z0, z1] = r;
          let d;
          if (k === 'F' || k === 'T') { if (x < x0 || x > x1) continue; d = k === 'F' ? z - z1 : z0 - z; }
          else { if (z < z0 || z > z1) continue; d = k === 'D' ? x0 - x : x - x1; }
          if (d > best) { best = d; at = { panel: SKIRT_PANEL_BONES[k], point: [wx, wy, wz].map(round4) }; }
        }
      }
      return { protrusion: best * VOXEL, at };
    },
  };
}

/**
 * Ponto mais baixo (y de mundo, em metros) de todas as malhas do personagem, na pose atual.
 * @param {{ group: THREE.Object3D }} character
 */
export function lowestPoint(character) {
  character.group.updateMatrixWorld(true);
  let ymin = Infinity;
  for (const m of meshesOf(character.group)) {
    const pos = m.geometry.getAttribute('position').array, e = m.matrixWorld.elements;
    for (let i = 0; i < pos.length; i += 3) {
      const y = e[1] * pos[i] + e[5] * pos[i + 1] + e[9] * pos[i + 2] + e[13];
      if (y < ymin) ymin = y;
    }
  }
  return ymin;
}

/** Há NaN/Infinity em alguma posição ou rotação do personagem? */
export function hasNaN(group) {
  let bad = false;
  group.traverse((o) => { for (const v of [...o.position.toArray(), ...o.quaternion.toArray()]) if (!Number.isFinite(v)) bad = true; });
  return bad;
}

/**
 * Toca o clipe nos instantes `times` (segundos) e chama `onFrame(índice, tempo)` com a pose aplicada.
 * Ao final, o personagem volta exatamente à pose em que estava.
 * @param {{ group: THREE.Object3D }} character
 * @param {THREE.AnimationClip} clip
 * @param {number[]} times
 * @param {(frame: number, time: number) => void} onFrame
 */
export function sweepClip(character, clip, times, onFrame) {
  const saved = [];
  character.group.traverse((o) => saved.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
  const mixer = new THREE.AnimationMixer(character.group);
  mixer.clipAction(clip).play();
  try {
    times.forEach((t, f) => { mixer.setTime(t); onFrame(f, t); });
  } finally {
    mixer.stopAllAction(); mixer.uncacheRoot(character.group);
    for (const [o, p, q, s] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
    character.group.updateMatrixWorld(true);
  }
}

/**
 * @typedef {object} ValidationProblem
 * @property {'ground' | 'parts' | 'skirt' | 'nan'} kind `ground`: corpo abaixo do chão; `parts`: duas partes do corpo (ou a arma) que estavam afastadas no repouso agora se tocam; `skirt`: a coxa sai do contorno da saia acima da barra mais que `skirtTolerance`; `nan`: transformação inválida.
 * @property {number} frame Índice do quadro (tempo = frame × step, exceto o último, que é a duração do clipe).
 * @property {number} time Segundos.
 * @property {number} value Metros (altura do ponto mais baixo, distância entre as partes, ou quanto a perna sai da saia); 0 para `nan`.
 * @property {string} [pair] Rótulo do par de partes (ex.: `bracoD×cabeca`, `arma×tronco`).
 */

/**
 * @typedef {object} ValidationResult
 * @property {string} clip Nome do clipe.
 * @property {number} duration Segundos.
 * @property {number} step Passo usado, em segundos.
 * @property {number} frames Quadros medidos.
 * @property {number} minGroundDistance Menor altura (m) do ponto mais baixo do corpo (inclui capa, asas, rabo e arma) em relação ao chão (y = 0) em todo o clipe; negativo = atravessa o chão.
 * @property {number} minGroundFrame Quadro em que isso ocorre.
 * @property {number} finalGroundDistance Altura (m) do ponto mais baixo no último quadro (0 = apoiado no chão).
 * @property {{ distance: number, pair: string, frame: number, time: number } | null} minPartDistance A menor distância (m) entre duas partes do corpo (e a arma, se houver) em todo o clipe, com o par e o quadro; `null` se nenhum par pôde ser medido.
 * @property {Record<string, { distance: number, frame: number, time: number }>} pairs Menor distância (m) de cada par de partes, limitada a `reach`.
 * @property {{ protrusion: number, frame: number, time: number, panel: string | null } | null} skirt Perna × saia: o quanto (m) a perna
 *   mais sai do contorno da saia acima da barra em todo o clipe (negativo = sempre por dentro), com o quadro e o painel; `null` sem saia.
 * @property {ValidationProblem[]} problems Quadros problemáticos (chão, partes, NaN), em ordem de quadro.
 * @property {boolean} ok `problems` está vazio.
 */

/**
 * Valida um clipe num personagem: toca o clipe quadro a quadro e mede a distância ao chão e entre as partes.
 * Não altera o personagem (a pose original é restaurada). Precisão da distância: ~meio voxel (1,25 cm).
 * Um clipe que mexe em ossos que o personagem não tem apenas não os move.
 *
 * @param {{ group: THREE.Object3D }} character personagem de `createCharacter` (com `group`)
 * @param {THREE.AnimationClip} clip
 * @param {object} [options]
 * @param {number} [options.step=1/60] passo da amostragem, em segundos
 * @param {number} [options.groundTolerance=0.025] quanto (m) o corpo pode afundar no chão antes de acusar (padrão: 1 voxel)
 * @param {number} [options.partLimit=0.0025] distância (m) até a qual duas partes contam como "se tocando" (padrão: 1/10 de voxel). Só acusa
 *   pares que estavam afastados (mais de meio voxel) no repouso: partes ligadas (perna×tronco, ombro×tronco) encostam sempre e não são problema
 * @param {number} [options.reach=0.4] distâncias acima disso são registradas como o próprio alcance (m)
 * @param {number} [options.skirtTolerance=0.025] quanto (m) a perna pode sair da saia acima da barra antes de acusar (padrão: 1 voxel)
 * @returns {ValidationResult}
 */
export function validateAnimation(character, clip, { step = 1 / 60, groundTolerance = VOXEL, partLimit = VOXEL / 10, reach = 0.4, skirtTolerance = VOXEL } = {}) {
  if (!(step > 0)) throw new RangeError('validateAnimation: step deve ser maior que 0');
  const duration = clip.duration;
  const times = [];
  for (let i = 0; i * step < duration - 1e-9; i++) times.push(i * step);
  times.push(duration);
  const measurer = createMeasurer(character), skirtMeter = createSkirtMeter(character);
  const pairs = {}, problems = [];
  const rest = measurer.pose({}, reach);          // pares já encostados no repouso (juntas) não são problema
  let minGround = Infinity, minGroundFrame = 0, finalGround = 0, skirt = null;
  sweepClip(character, clip, times, (f, t) => {
    if (hasNaN(character.group)) { problems.push({ kind: 'nan', frame: f, time: t, value: 0 }); return; }
    const y = lowestPoint(character);
    if (y < minGround) { minGround = y; minGroundFrame = f; }
    finalGround = y;
    if (y < -groundTolerance) problems.push({ kind: 'ground', frame: f, time: t, value: round4(y) });
    const cotas = {};
    for (const [rot, v] of Object.entries(pairs)) cotas[rot] = Math.max(partLimit, v.distance);
    const m = measurer.pose(cotas, reach);
    for (const [rot, v] of Object.entries(m)) {
      if (!pairs[rot] || (v.ponto && v.distancia < pairs[rot].distance)) pairs[rot] = { distance: round4(v.distancia), frame: f, time: round4(t) };
      if (v.ponto && v.distancia <= partLimit && rest[rot].distancia > VOXEL / 2) problems.push({ kind: 'parts', frame: f, time: t, value: round4(v.distancia), pair: rot });
    }
    if (skirtMeter) {
      const s = skirtMeter.pose();
      if (!skirt || s.protrusion > skirt.protrusion) skirt = { protrusion: round4(s.protrusion), frame: f, time: round4(t), panel: s.at ? s.at.panel : null };
      if (s.protrusion > skirtTolerance) problems.push({ kind: 'skirt', frame: f, time: t, value: round4(s.protrusion), pair: 'perna×saia' });
    }
  });
  let minPart = null;
  for (const [pair, v] of Object.entries(pairs)) if (!minPart || v.distance < minPart.distance) minPart = { distance: v.distance, pair, frame: v.frame, time: v.time };
  problems.sort((a, b) => a.frame - b.frame);
  return {
    clip: clip.name, duration, step, frames: times.length,
    minGroundDistance: round4(minGround), minGroundFrame, finalGroundDistance: round4(finalGround),
    minPartDistance: minPart, pairs, skirt, problems, ok: problems.length === 0,
  };
}

// ---------- medição de vários clipes (usada por testes/colisao.mjs) ----------
/**
 * Mede todos os pares a 60 quadros/s em cada clipe do personagem (ou só em `clips`).
 * Devolve `{ repouso: { par: min }, clipes: { clipe: { par: { min, quadro, tempo, ponto } } } }` (metros).
 * @param {{ group: THREE.Object3D, clips: Record<string, THREE.AnimationClip> }} p
 * @param {{ clips?: string[], reach?: number, fps?: number }} [options]
 */
export function measureClips(p, { clips, reach = 0.4, fps = 60 } = {}) {
  const measurer = createMeasurer(p);
  const out = { repouso: {}, clipes: {} };
  const rest = measurer.pose({}, reach);
  for (const k of Object.keys(rest)) out.repouso[k] = round4(rest[k].distancia);
  for (const name of clips || Object.keys(p.clips)) {
    const clip = p.clips[name];
    if (!clip) continue;
    const n = Math.floor(clip.duration * fps), res = {};
    const times = Array.from({ length: n + 1 }, (_, f) => Math.min(f / fps, clip.duration - 1e-6));
    sweepClip(p, clip, times, (f, t) => {
      // a cota é o menor valor já visto: só interessa uma pose que o melhore (poda bem mais rápida)
      const cotas = {}; for (const [rot, v] of Object.entries(res)) cotas[rot] = v.min;
      const m = measurer.pose(cotas, reach);
      for (const [rot, v] of Object.entries(m)) if (!res[rot] ? true : (v.ponto && v.distancia < res[rot].min)) res[rot] = { min: round4(v.distancia), quadro: f, tempo: round4(t), ponto: v.ponto };
    });
    out.clipes[name] = res;
  }
  return out;
}
