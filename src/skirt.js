// skirt.js — saias e vestidos: uma peça só, em forma de sino, presa ao Quadril; as pernas se mexem por dentro.
//
// A saia é um osso próprio, `Saia`, filho do Quadril, com origem no próprio Quadril, que só se mexe sentado ou agachado (skirtLap): a
// silhueta fica sempre fechada. Para a perna não aparecer atravessando o sino, os clipes limitam o ângulo das
// pernas ao que cabe dentro dele (como quem anda de vestido dá passos curtos):
//
//  - legLimits(): ao montar o personagem, mede o maior balanço para a frente, para trás e a maior abertura para
//    fora com que a perna (a forma real dela, botas incluídas) fica por dentro da face de fora do sino, com folga
//    de `SKIRT_SETTINGS.margin` voxel, acima da barra (abaixo da barra a perna pode aparecer: é a saia curta);
//  - limitLegs(clip, personagem): corta, chave a chave, as rotações de PernaD/PernaE que passam desse limite
//    (balanço e abertura juntos numa elipse). createClips, character.addClip e loadClipsFromGLB chamam;
//  - Walk e Run já nascem com o passo do tamanho do limite (base.js), e as ações medem o chão com as pernas
//    limitadas (actions.js): com vestido longo, sentar vira quase ajoelhar, e a barra é que encosta no chão.

import * as THREE from 'three';
import { Voxels, darken } from 'guigo-voxel-engine';
import { S } from './common.js';
import { resolve } from './clothing.js';

/** Osso da saia (filho do Quadril, origem no Quadril). Só gira nos clipes agachados e sentados (skirtLap). */
export const SKIRT_BONES = ['Saia'];
const SKIRT_RAD = Math.PI / 180;

/** Ajustes da saia e do limite das pernas. */
export const SKIRT_SETTINGS = {
  /** folga (voxels) entre a perna e a face de fora do sino, no limite (a perna nunca encosta na face de fora) */
  margin: 0.5,
  /** maior ângulo (graus) medido em cada direção: saia muito curta ou aberta não limita mais que isso */
  maxAngle: 120,
  /** passo da busca do limite (graus) */
  step: 0.5,
  /** fecha o vão entre a cintura da saia e o tronco (false = o sino aberto de antes) */
  closedWaist: true,
};

/**
 * Forma da saia em voxels, no espaço do Quadril: uma fileira por altura, da barra (y = 1 - len) à cintura
 * (y = 0), com o retângulo de fora [x0, x1) × [z0, z1) de cada fileira. Abre conforme desce (a rodada abre
 * mais e mais cedo, e a barra vira babado); 1 voxel de folga dos lados das pernas.
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 */
export function skirtShape(ctx) {
  const { R, m, tx0, tx1, tz0, tz1 } = ctx;
  if (!R.skirt) return null;
  const H = m.leg, len = Math.round((H + 3) * R.skirt[1]);
  if (len < 1) return null;
  const XR = Math.min(-m.pw - 3, tx0 - 1), XL = Math.max(m.pw + 3, tx1 + 1);
  const rows = [];
  for (let y = 1 - len; y < 1; y++) {
    const ab = R.fullSkirt ? Math.min(3, Math.round(Math.sqrt((1 - y) / len) * 3.5)) + (y <= 2 - len ? 1 : 0)
      : Math.min(2, Math.floor((1 - y) / Math.max(4, len / 2)));
    rows.push({ y, ab, x0: XR - ab, x1: XL + ab, z0: tz0 - 1 - ab, z1: tz1 + 1 + ab });
  }
  return { len, length: R.skirt[1], full: !!R.fullSkirt, rows };
}

/** Cor de uma célula da saia (coordenadas do Quadril). */
function skirtColorFn(ctx, shape) {
  const { R, cfg } = ctx, { len } = shape;
  const sc = resolve(R.skirt[0], cfg), hem = R.skirt[2] ? resolve(R.skirt[2], cfg) : null;
  const av = R.apron ? resolve(R.apron, cfg) : null;
  return (x, y, z, row) => {
    if (av && z === row.z1 - 1 && Math.abs(x + 0.5) < 4.5 && y > 3 - len) return y === 4 - len ? darken(av, 0.75) : av;
    if (hem && (y === 1 - len || (R.fullSkirt && y === 2 - len && (x + z) % 2 === 0))) return hem;
    return (x + z) % 3 === 0 ? darken(sc, 0.82) : sc;
  };
}

/**
 * Monta a saia: a descrição da parte (como as de parts.js) do osso `Saia`, preso ao Quadril, e as informações
 * que vão em `root.userData.skirt` (comprimento e forma; os limites das pernas entram depois, em legLimits).
 * @param {ReturnType<typeof import('./parts.js').context>} ctx
 * @param {(ctx: any, voxels: Voxels, region: string, side?: number) => void} [draws] desenho extra das roupas
 * @returns {{ part: { name: string, pos: number[], meshes: THREE.Mesh[] }, info: SkirtInfo } | null}
 */
export function skirtParts(ctx, draws) {
  const shape = skirtShape(ctx);
  if (!shape) return null;
  const { meshOf } = ctx, { rows } = shape;
  const colorOf = skirtColorFn(ctx, shape);
  const V = new Voxels();
  rows.forEach((row, i) => {
    const { y, x0, x1, z0, z1 } = row, above = rows[i + 1];
    const th = 1 + Math.max(0, above ? row.ab - above.ab : 0);       // degrau do sino: casca de 2
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      if (x - x0 < th || x1 - 1 - x < th || z - z0 < th || z1 - 1 - z < th) V.set(x, y, z, colorOf(x, y, z, row));
    }
  });
  if (draws) draws(ctx, V, 'skirt');
  // cós: fecha o vão entre a cintura da saia e o tronco (corpo mais estreito que o sino), na cor da borda ao lado
  const w = rows[rows.length - 1], { tx0, tx1, tz0, tz1 } = ctx, waist = resolve(ctx.R.skirt[0], ctx.cfg);
  if (SKIRT_SETTINGS.closedWaist) for (let x = w.x0 + 1; x < w.x1 - 1; x++) for (let z = w.z0 + 1; z < w.z1 - 1; z++) {
    if ((x >= tx0 && x < tx1 && z >= tz0 && z < tz1) || V.has(x, w.y, z)) continue;
    V.set(x, w.y, z, V.get(x < 0 ? w.x0 : w.x1 - 1, w.y, z)?.color || waist);
  }
  /** @type {SkirtInfo} */
  const info = { length: shape.length, len: shape.len, full: shape.full, rows: rows.map((r) => [r.y, r.x0, r.x1, r.z0, r.z1]), limits: null };
  return { part: { name: 'Saia', pos: [0, 0, 0], meshes: [meshOf(V)] }, info };
}

/**
 * @typedef {object} SkirtLimits
 * @property {number} forward maior balanço da perna para a frente (graus)
 * @property {number} back maior balanço para trás (graus)
 * @property {number} open maior abertura para fora (graus)
 */
/**
 * @typedef {object} SkirtInfo
 * @property {number} length comprimento pedido (fração da perna + 3)
 * @property {number} len fileiras
 * @property {boolean} full sino com anágua (babados)
 * @property {number[][]} rows [y, x0, x1, z0, z1] de cada fileira, da barra à cintura (voxels, espaço do Quadril)
 * @property {SkirtLimits | null} limits ângulos das pernas que cabem no sino (legLimits)
 */

/**
 * Quanto um ponto (voxels, espaço do Quadril) sai da face de fora do sino: > 0 fora, < 0 dentro (distância até a
 * face mais próxima). null abaixo da barra ou acima da cintura (aí a perna pode aparecer / está no tronco).
 * @param {number[][]} rows
 */
export function skirtProtrusion(rows, x, y, z) {
  const first = rows[0][0];
  if (y < first || y >= 1) return null;
  const [, x0, x1, z0, z1] = rows[Math.min(rows.length - 1, Math.floor(y) - first)];
  return Math.max(x0 - x, x - x1, z0 - z, z - z1);
}

// ======================================================================================
// Limite das pernas
// ======================================================================================

/** Pontos de amostra de uma malha (cantos da caixa de cada fatia de 1/4 de voxel), no espaço do osso. */
function legSamples(mesh) {
  const pos = mesh.geometry.getAttribute('position'), idx = mesh.geometry.index;
  const slabs = new Map();
  const n = idx ? idx.count : pos.count;
  const v = [0, 0, 0].map(() => new THREE.Vector3());
  for (let i = 0; i < n; i += 3) {
    for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, idx ? idx.getX(i + j) : i + j).multiplyScalar(1 / S);
    const yMin = Math.min(v[0].y, v[1].y, v[2].y), yMax = Math.max(v[0].y, v[1].y, v[2].y);
    const xa = Math.min(v[0].x, v[1].x, v[2].x), xb = Math.max(v[0].x, v[1].x, v[2].x);
    const za = Math.min(v[0].z, v[1].z, v[2].z), zb = Math.max(v[0].z, v[1].z, v[2].z);
    for (let y = Math.floor(yMin * 4); y <= Math.ceil(yMax * 4); y++) {
      if (y / 4 < yMin - 1e-6 || y / 4 > yMax + 1e-6) continue;
      const b = slabs.get(y) || [Infinity, -Infinity, Infinity, -Infinity];
      b[0] = Math.min(b[0], xa); b[1] = Math.max(b[1], xb); b[2] = Math.min(b[2], za); b[3] = Math.max(b[3], zb);
      slabs.set(y, b);
    }
  }
  const out = [];
  for (const [y, [xa, xb, za, zb]] of slabs) for (const x of [xa, xb]) for (const z of [za, zb]) out.push(x, y / 4, z);
  return out;
}

const DOWN = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), EULER = new THREE.Euler();
const vA = new THREE.Vector3(), vB = new THREE.Vector3();

/** Balanço (para a frente +) e abertura (para fora +) de uma perna, em graus, a partir do quaternion. */
export function legAngles(q, side) {
  DOWN.set(0, -1, 0).applyQuaternion(q);
  return { swing: Math.atan2(DOWN.z, -DOWN.y) / SKIRT_RAD, open: Math.asin(Math.max(-1, Math.min(1, side * DOWN.x))) / SKIRT_RAD };
}

/**
 * Mede e guarda em `root.userData.skirt.limits` os ângulos de perna que cabem no sino (graus). Chamado por
 * createCharacter depois de montar pernas e saia; não faz nada sem saia.
 * @param {THREE.Object3D} root grupo do personagem
 * @returns {SkirtLimits | null}
 */
export function legLimits(root) {
  const info = skirtInfo(root);
  if (!info) return null;
  const st = SKIRT_SETTINGS, rows = info.rows;
  const legs = [];
  for (const [name, side] of [['PernaD', -1], ['PernaE', 1]]) {
    const bone = root.getObjectByName(name);
    if (!bone) continue;
    const pts = [];
    bone.traverse((o) => {
      if (!o.isMesh) return;
      const s = legSamples(o), at = new THREE.Vector3();
      for (let b = o; b !== bone; b = b.parent) at.add(b.position);   // a canela, esticada, abaixo da coxa
      for (let i = 0; i < s.length; i += 3) pts.push(s[i] + at.x / S, s[i + 1] + at.y / S, s[i + 2] + at.z / S);
    });
    legs.push({ side, pivot: bone.position.clone().multiplyScalar(1 / S), pts });
  }
  // quanto a perna sai do sino girada em (x, z) graus (Euler XYZ local da perna)
  const worst = (leg, rx, rz) => {
    qA.setFromEuler(EULER.set(rx * SKIRT_RAD, 0, rz * SKIRT_RAD));
    let w = -Infinity;
    for (let i = 0; i < leg.pts.length; i += 3) {
      vA.set(leg.pts[i], leg.pts[i + 1], leg.pts[i + 2]).applyQuaternion(qA).add(leg.pivot);
      const d = skirtProtrusion(rows, vA.x, vA.y, vA.z);
      if (d !== null && d > w) w = d;
    }
    return w;
  };
  const limit = (fn) => {
    let a = 0;
    for (const leg of legs) {
      // se a perna já sai do sino parada (peça personalizada), o limite é não piorar
      const allowed = Math.max(-st.margin, worst(leg, 0, 0));
      let b = 0;
      while (b + st.step <= st.maxAngle && worst(leg, ...fn(b + st.step, leg.side)) <= allowed + 1e-9) b += st.step;
      a = a ? Math.min(a, b) : b;
    }
    return legs.length ? a : st.maxAngle;
  };
  info.limits = {
    forward: limit((b) => [-b, 0]),
    back: limit((b) => [b, 0]),
    open: limit((b, side) => [0, side * b]),
  };
  return info.limits;
}

/**
 * Limita a rotação de uma perna aos ângulos que cabem no sino: balanço e abertura numa elipse (para dentro a perna
 * não é limitada). Muda `q` e diz se mudou.
 * @param {THREE.Quaternion} q rotação local da perna
 * @param {number} side -1 PernaD, +1 PernaE
 * @param {SkirtLimits} lim
 */
export function limitLegQuaternion(q, side, lim) {
  const { swing, open } = legAngles(q, side);
  const sMax = Math.max(1e-3, swing >= 0 ? lim.forward : lim.back), oMax = Math.max(1e-3, lim.open);
  const o = Math.max(0, open);
  const k = Math.hypot(swing / sMax, o / oMax);
  if (k <= 1 + 1e-6) return false;   // folga do arredondamento: limitar de novo não muda nada
  const s2 = swing / k, o2 = open > 0 ? open / k : open;
  // direção nova da perna e o giro mínimo que leva a direção atual até ela (preserva a torção)
  vA.set(0, -1, 0).applyQuaternion(q);
  const r = Math.cos(o2 * SKIRT_RAD);
  vB.set(side * Math.sin(o2 * SKIRT_RAD), -r * Math.cos(s2 * SKIRT_RAD), r * Math.sin(s2 * SKIRT_RAD));
  qB.setFromUnitVectors(vA, vB);
  q.premultiply(qB).normalize();
  return true;
}

/**
 * A saia no colo: sentado ou agachado, o osso Saia acompanha as coxas (`Saia: [-graus, 0, 0]` na pose) e o sino se achata
 * sobre elas, abrindo o quanto uma coxa se afasta da outra, e encurta até o joelho, que tampa a barra. Devolve a escala
 * [x, y, z] do osso para aquela pose; [1, 1, 1] em pé.
 * @param {SkirtInfo} info
 * @param {any} m medidas do corpo (voxels)
 * @param {THREE.Quaternion} lap giro do osso Saia
 * @param {THREE.Quaternion} right giro da PernaD
 * @param {THREE.Quaternion} left giro da PernaE
 * @returns {[number, number, number]}
 */
export function skirtLap(info, m, lap, right, left) {
  const angle = -2 * Math.atan2(lap.x, lap.w) / SKIRT_RAD, u = Math.min(1, Math.max(0, angle / 45));
  if (!u) return [1, 1, 1];
  const [, , x1, , z1] = info.rows[0], legs = [legAngles(right, -1), legAngles(left, 1)], reach = Math.min(m.leg / 2, info.len);
  const apart = Math.max(...legs.map((l) => Math.abs(l.swing - angle))), open = Math.max(0, ...legs.map((l) => l.open));
  const fit = (want, have, least) => 1 + (Math.min(1, Math.max(least, want / have)) - 1) * u;
  return [fit(m.pw + 2.5 + reach * Math.sin(open * SKIRT_RAD), x1, 0.75), fit(m.leg / 2 - 0.5, info.len, 0.3), fit(m.pd / 2 + 1.5 + reach * Math.sin(Math.min(90, apart) * SKIRT_RAD), z1, 0.5)];
}

/** Informações da saia de um personagem (ou null). */
export function skirtInfo(target) {
  const root = target && (target.isObject3D ? target : target.group);
  return (root && root.userData && root.userData.skirt) || null;
}

/**
 * Limita as trilhas PernaD.quaternion / PernaE.quaternion de um clipe aos ângulos que cabem na saia do personagem,
 * chave a chave. Não faz nada sem saia. Muda o clipe (troca as trilhas que mudam por cópias) e o devolve.
 * @param {THREE.AnimationClip} clip
 * @param {{ group: THREE.Object3D } | THREE.Object3D} character personagem (ou o grupo raiz dele)
 * @returns {THREE.AnimationClip}
 */
export function limitLegs(clip, character) {
  const root = character && (character.isObject3D ? character : character.group);
  const info = skirtInfo(root);
  if (!info || !info.limits || !clip) return clip;
  const lap = clip.tracks.find((t) => t.name === 'Saia.quaternion');
  if (lap && Array.from(lap.values).some((v, i) => i % 4 < 3 && Math.abs(v) > 1e-4)) return clip;   // a saia acompanha as pernas: a pose já cabe nela
  clip.tracks = clip.tracks.map((t) => {
    const side = t.name === 'PernaD.quaternion' ? -1 : t.name === 'PernaE.quaternion' ? 1 : 0;
    if (!side) return t;
    let values = null;
    for (let i = 0; i < t.values.length; i += 4) {
      qA.fromArray(t.values, i);
      if (limitLegQuaternion(qA, side, info.limits)) { if (!values) values = Float32Array.from(t.values); qA.toArray(values, i); }
    }
    return values ? new THREE.QuaternionKeyframeTrack(t.name, Array.from(t.times), Array.from(values)) : t;
  });
  return clip;
}
