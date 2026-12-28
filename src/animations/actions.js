// animations/actions.js — animações gerais de ação, para todo personagem:
//   Jump (pular), Roll (rolar/esquivar), Hit (levar dano), Death (morrer),
//   PickUp (abaixar e pegar algo do chão) e Sit (sentar). Todas tocam uma vez (loop = false);
//   Death e Sit terminam numa pose que se mantém (use LoopOnce + clampWhenFinished).
//
// As animações ficam no lugar: o jogo move o personagem. O Quadril sobe, desce, gira e se desloca
// só um pouco em Z (tranco, queda).
//
// Como o chão é respeitado nas 3 alturas e com qualquer roupa, cabelo, capa, asas ou rabo:
// a cada chave o esqueleto real do personagem é posto na pose e as malhas são medidas. O Quadril é
// baixado/levantado (y) até o ponto mais baixo do corpo tocar o chão (y = 0). Capa, asas e rabo não
// seguram o corpo no ar: eles é que giram (em X) o mínimo necessário para não atravessar o chão.
// As chaves são calculadas uma vez, na criação do personagem (alguns milissegundos).
//
// Os gestos em pé — Interact (porta, botão, mesa), Talk, TalkBig, Give, Receive, Wave e Nod — ficam no fim do
// arquivo, numa fábrica à parte (gestureClips): não medem o chão nem passam pelas armas de duas mãos (veja gestures.js).
//
// Ligação: em src/index.js, `import './animations/actions.js';` (depois de base.js), ou
// importe-o em qualquer lugar antes de createCharacter(). Exporta a fábrica (actionClips) para as armas de duas mãos.

import * as THREE from 'three';
import { S } from '../common.js';
import { registerClips, moveClip, legGround } from './base.js';
import { limitLegQuaternion } from '../skirt.js';
import { gestureKit, track, pulse } from './gestures.js';

const ACTION_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
const LOOSE_PARTS = ['Capa', 'AsaD', 'AsaE', 'Rabo'];   // partes soltas: giram para não atravessar o chão
const RAD = Math.PI / 180;
const MAX_STEP = 24;   // quanto uma parte solta pode girar (graus) de uma chave para a outra, ao desviar do chão

/**
 * Medidor do esqueleto real: põe o personagem numa pose e mede onde ficam o chão e os pés.
 * Restaura o repouso ao terminar cada medição.
 */
function createMeter(root, m, baseY) {
  const bones = {};
  for (const n of ACTION_BONES) { const o = root.getObjectByName(n); if (o) bones[n] = o; }
  const groups = { body: [] };
  for (const n of LOOSE_PARTS) groups[n] = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    let g = 'body';
    for (let p = o.parent; p && p !== root; p = p.parent) if (LOOSE_PARTS.includes(p.name)) { g = p.name; break; }
    groups[g].push({ mesh: o, pos: o.geometry.getAttribute('position').array });
  });
  const eu = new THREE.Euler();
  const limits = root.userData.skirt && root.userData.skirt.limits;
  const saved = ACTION_BONES.filter((n) => bones[n]).map((n) => [bones[n], bones[n].quaternion.clone(), bones[n].position.clone()]);
  const pe = new THREE.Vector3();

  function apply(p) {
    for (const n in bones) {
      const r = p[n] || [0, 0, 0];
      eu.set(r[0] * RAD, r[1] * RAD, r[2] * RAD);
      bones[n].quaternion.setFromEuler(eu);
    }
    // com saia, as pernas medem o chão já limitadas ao que cabe nela (o clipe é limitado igual depois, em createClips)
    if (limits) for (const [n, side] of [['PernaD', -1], ['PernaE', 1]]) if (bones[n]) limitLegQuaternion(bones[n].quaternion, side, limits);
    bones.Quadril.position.set(0, baseY, 0);
    root.updateMatrixWorld(true);
  }
  function restore() { for (const [o, q, p] of saved) { o.quaternion.copy(q); o.position.copy(p); } root.updateMatrixWorld(true); }
  // y mínimo (e z mínimo/máximo) de um grupo de malhas, no espaço do personagem
  function box(list) {
    let ymin = Infinity, zmin = Infinity, zmax = -Infinity;
    for (const { mesh, pos } of list) {
      const e = mesh.matrixWorld.elements;
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        const wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (wy < ymin) ymin = wy;
        if (wz < zmin) zmin = wz;
        if (wz > zmax) zmax = wz;
      }
    }
    return { ymin, zmin, zmax };
  }
  const feetZ = () => {
    let z = 0, n = 0;
    for (const name of ['PernaD', 'PernaE']) if (bones[name]) { pe.set(0, (-m.leg + 1) * S, 0).applyMatrix4(bones[name].matrixWorld); z += pe.z; n++; }
    return n ? z / n : 0;
  };

  /**
   * Resolve uma chave: devolve { y, z, p } com o Quadril na altura em que o ponto mais baixo do corpo
   * toca o chão (mais `lift`, em metros), e as partes soltas giradas se precisarem.
   * zMode: 0 (sem deslocar), 'pes' (pés plantados: o quadril anda para onde os pés ficam no lugar) ou
   * 'centro' (o corpo fica centrado em z = 0).
   */
  function resolve(pose, { lift = 0, zMode = 0, dz = 0 } = {}, previous = {}) {
    const p = {}; for (const k in pose) p[k] = pose[k].slice();
    apply(p);
    const c = box(groups.body);
    let rise = 0;
    const ground = c.ymin;
    for (const n of LOOSE_PARTS) {
      if (!bones[n] || !groups[n].length) continue;
      const base = p[n] || [0, 0, 0];
      // Escolhe o ângulo mais próximo do pedido que cabe, sem andar mais que MAX_STEP° em relação à chave
      // anterior (movimento contínuo, sem varrer o chão entre duas chaves). Se nenhum cabe, usa o menos
      // ruim e o corpo sobe o que faltar.
      const clearance = (x) => { p[n] = [x, base[1], base[2]]; apply(p); return box(groups[n]).ymin - (ground - 0.35 * S); };
      const ref = previous[n] ?? base[0];
      const cand = [Math.max(ref - MAX_STEP, Math.min(ref + MAX_STEP, base[0]))];
      for (let d = 4; d <= MAX_STEP; d += 4) cand.push(ref + d, ref - d);
      cand.sort((u, v) => Math.abs(u - base[0]) - Math.abs(v - base[0]));
      let x = cand[0], f = -Infinity;
      for (const c of cand) { const g = clearance(c); if (g > f) { f = g; x = c; } if (g >= 0) { x = c; f = g; break; } }
      if (f < 0) rise = Math.max(rise, -f);
      previous[n] = x;
      p[n] = [x, base[1], base[2]];
    }
    apply(p);
    let z = dz;
    if (zMode === 'feet') z += -feetZ();
    else if (zMode === 'center') z += -(c.zmin + c.zmax) / 2;
    restore();
    return { y: -ground + lift + rise, z, p };
  }
  return { resolve };
}

/** @type {WeakMap<object, Record<string, () => THREE.AnimationClip>>} */
const madeFor = new WeakMap();
/**
 * Fábrica das animações de ação (Jump, Roll, Hit, Death, PickUp, Sit). Exportada para as armas de duas mãos
 * (animations/weapons.js), que refazem esses clipes com as duas mãos na arma. O resultado fica guardado por contexto
 * (createClips passa o mesmo ctx a todas as fábricas). Cada clipe é uma função que o cria (uma vez só) ao ser chamada.
 * @type {import('./base.js').ClipFactory}
 */
export const actionClips = (ctx) => {
  if (!madeFor.has(ctx)) madeFor.set(ctx, buildActionClips(ctx));
  return madeFor.get(ctx);
};
function buildActionClips({ root, m, baseY, clip, wings, tail, isFairy }) {
  let made = null;
  const meter = { resolve: (...a) => (made ??= createMeter(root, m, baseY)).resolve(...a) };
  const fore = (a = 8) => ({ AntebracoD: [-a, 0, 0], AntebracoE: [-a, 0, 0] });
  // chave: pose (graus por osso), opções do Quadril: alto (m acima do chão), zMode, dz (m), t (s)
  // `rot` gira o Quadril [x, y, z]. As partes soltas (asas, rabo) recebem o movimento padrão.
  function key(t, p, { lift = 0, zMode = 0, dz = 0, rot = null, phase = t, fast = false, cape = 0, ra = 1 } = {}) {
    const pose = {
      BracoD: [0, 0, -3], BracoE: [0, 0, 3], ...fore(), Capa: [cape, 0, 0],
      ...wings(phase, fast || isFairy), ...tail(phase, ra),
      ...p,
    };
    if (rot) pose.Quadril = rot;
    return { t, pose, lift, zMode, dz };
  }
  // Interpola as especificações em passos de no máximo `dt` s (as chaves intermediárias também são
  // apoiadas no chão, então o corpo não afunda entre duas chaves) e resolve cada uma.
  const lerp = (a, b, f) => a + (b - a) * f;
  function build(specs, dt = 0.025) {
    const list = [];
    specs.forEach((b, i) => {
      if (i) {
        const a = specs[i - 1], n = Math.max(1, Math.ceil((b.t - a.t) / dt));
        for (let k = 1; k < n; k++) {
          const f = k / n, pose = {};
          for (const name of new Set([...Object.keys(a.pose), ...Object.keys(b.pose)])) {
            const ra = a.pose[name] || [0, 0, 0], rb = b.pose[name] || [0, 0, 0];
            pose[name] = [lerp(ra[0], rb[0], f), lerp(ra[1], rb[1], f), lerp(ra[2], rb[2], f)];
          }
          list.push({ t: lerp(a.t, b.t, f), pose, lift: lerp(a.lift, b.lift, f), zMode: b.zMode || a.zMode, dz: lerp(a.dz, b.dz, f) });
        }
      }
      list.push(b);
    });
    const previous = {};
    return list.map((c) => { const r = meter.resolve(c.pose, c, previous); return { t: c.t, y: r.y, z: r.z, p: r.p }; });
  }
  // asas e rabo encolhidos, para as poses que ficam (Death e Sit)
  const still = { AsaD: [0, -6, 0], AsaE: [0, 6, 0], Rabo: [4, 0, 0] };

  // ---------------- Jump: agacha, impulso, voo com as pernas dobradas, aterrissa e amortece ----------------
  const DUR_JUMP = 1.0, T0 = 0.26, T1 = 0.72, JUMP_HEIGHT = 0.32;
  const flight = (t) => { const u = (t - T0) / (T1 - T0); return JUMP_HEIGHT * 4 * u * (1 - u); };
  const jump = [
    key(0, {}),
    key(0.16, { Tronco: [32, 0, 0], Cabeca: [-22, 0, 0], PernaD: [-34, 0, -9], PernaE: [-34, 0, 9],
      BracoD: [30, 0, -12], BracoE: [30, 0, 12], ...fore(25) }, { zMode: 'feet', cape: -2 }),
    key(T0, { Tronco: [8, 0, 0], Cabeca: [-8, 0, 0], PernaD: [-4, 0, -4], PernaE: [8, 0, 4],
      BracoD: [-135, 0, -24], BracoE: [-135, 0, 24], ...fore(18) }, { zMode: 'feet', cape: 6 }),
    key(0.40, { Tronco: [8, 0, 0], PernaD: [-50, 0, -8], PernaE: [-38, 0, 8], Cabeca: [-6, 0, 0],
      BracoD: [-150, 0, -30], BracoE: [-150, 0, 30], ...fore(14) }, { lift: flight(0.40), cape: 42, fast: true }),
    key(0.52, { Tronco: [10, 0, 0], PernaD: [-62, 0, -8], PernaE: [-48, 0, 8], Cabeca: [-4, 0, 0],
      BracoD: [-80, 0, -48], BracoE: [-80, 0, 48], ...fore(30) }, { lift: flight(0.52), cape: 48, fast: true }),
    key(0.62, { Tronco: [10, 0, 0], PernaD: [-30, 0, -7], PernaE: [-18, 0, 7],
      BracoD: [-40, 0, -52], BracoE: [-40, 0, 52], ...fore(20) }, { lift: flight(0.62), cape: 55, fast: true }),
    key(T1, { Tronco: [18, 0, 0], PernaD: [-26, 0, -8], PernaE: [-32, 0, 8], Cabeca: [-10, 0, 0],
      BracoD: [-18, 0, -38], BracoE: [-18, 0, 38], ...fore(14) }, { zMode: 'feet', cape: 22 }),
    key(0.84, { Tronco: [38, 0, 0], Cabeca: [-28, 0, 0], PernaD: [-42, 0, -11], PernaE: [-42, 0, 11],
      BracoD: [12, 0, -22], BracoE: [12, 0, 22], ...fore(24) }, { zMode: 'feet', cape: 4 }),
    key(DUR_JUMP, {}, { phase: 1 }),
  ];

  // ---------------- Roll: cambalhota para a frente (Quadril gira 360° em X) e volta de pé ----------------
  const DUR_ROLL = 0.84;
  const curled = { Tronco: [58, 0, 0], Cabeca: [38, 0, 0], PernaD: [-78, 0, -4], PernaE: [-78, 0, 4],
    BracoD: [-62, 0, -10], BracoE: [-62, 0, 10], ...fore(70) };
  const roll = [
    key(0, {}),
    key(0.10, { Tronco: [40, 0, 0], Cabeca: [-18, 0, 0], PernaD: [-26, 0, -7], PernaE: [-26, 0, 7],
      BracoD: [-48, 0, -14], BracoE: [-48, 0, 14], ...fore(14) }, { zMode: 'feet', cape: 2 }),
  ];
  const STEPS = 12, T_START = 0.20, T_END = 0.62;
  for (let i = 0; i <= STEPS; i++) {
    const f = i / STEPS, t = T_START + (T_END - T_START) * f;
    roll.push(key(t, curled, { rot: [360 * f, 0, 0], zMode: 'center', cape: 10, phase: f, fast: true }));
  }
  roll.push(key(0.72, { Tronco: [30, 0, 0], Cabeca: [-12, 0, 0], PernaD: [-30, 0, -6], PernaE: [-30, 0, 6],
    BracoD: [-20, 0, -26], BracoE: [-20, 0, 26], ...fore(16) }, { rot: [360, 0, 0], zMode: 'feet', cape: 20 }));
  roll.push(key(DUR_ROLL, {}, { rot: [360, 0, 0], phase: 1 }));

  // ---------------- Hit: tranco para trás e volta ----------------
  const DUR_HIT = 0.6;
  const hit = [
    key(0, {}),
    key(0.07, { Tronco: [-18, 0, 4], Cabeca: [-26, 0, -4], PernaD: [-10, 0, -3], PernaE: [14, 0, 3],
      BracoD: [-18, 0, -42], BracoE: [-18, 0, 42], ...fore(34) }, { rot: [-5, 0, 0], dz: -0.04, cape: -4 }),
    key(0.16, { Tronco: [-12, 0, 2], Cabeca: [-14, 0, -2], PernaD: [-8, 0, -4], PernaE: [12, 0, 4],
      BracoD: [-10, 0, -36], BracoE: [-10, 0, 36], ...fore(26) }, { rot: [-3, 0, 0], dz: -0.06, cape: 10 }),
    key(0.32, { Tronco: [8, 0, 0], Cabeca: [4, 0, 0], PernaD: [-6, 0, -3], PernaE: [6, 0, 3],
      BracoD: [-6, 0, -16], BracoE: [-6, 0, 16], ...fore(16) }, { rot: [2, 0, 0], dz: -0.03, cape: 24 }),
    key(DUR_HIT, {}, { phase: 1 }),
  ];

  // ---------------- PickUp: abaixa, estende o braço direito para a frente e para baixo e volta ----------------
  const DUR_PICKUP = 1.1;
  const reach = (b, a) => ({ Tronco: [46, 0, 0], Cabeca: [-36, 0, 0], PernaD: [-32, 0, -9], PernaE: [-32, 0, 9],
    BracoD: [b, 0, -8], BracoE: [26, 0, 14], AntebracoD: [-a, 0, 0], AntebracoE: [-24, 0, 0] });
  const pickUp = [
    key(0, {}),
    key(0.28, reach(-72, 10), { zMode: 'feet', cape: 2 }),
    key(0.46, reach(-88, 6), { zMode: 'feet', cape: 4 }),
    key(0.58, reach(-88, 8), { zMode: 'feet', cape: 4 }),
    key(0.82, { Tronco: [14, 0, 0], Cabeca: [-6, 0, 0], PernaD: [-8, 0, -3], PernaE: [-8, 0, 3],
      BracoD: [-48, 0, -10], BracoE: [8, 0, 8], AntebracoD: [-78, 0, 0], AntebracoE: [-10, 0, 0] }, { zMode: 'feet', cape: 6 }),
    key(DUR_PICKUP, {}, { phase: 1 }),
  ];

  // ---------------- Sit: senta no chão com as pernas para a frente; a pose final se mantém ----------------
  const DUR_SIT = 1.3;
  const sit = [
    key(0, {}),
    key(0.22, { Tronco: [14, 0, 0], PernaD: [-30, 0, -6], PernaE: [-30, 0, 6], Cabeca: [-8, 0, 0],
      BracoD: [-16, 0, -10], BracoE: [-16, 0, 10] }, { zMode: 'feet', cape: 0 }),
    key(0.5, { Tronco: [28, 0, 0], PernaD: [-62, 0, -8], PernaE: [-62, 0, 8], Cabeca: [-18, 0, 0],
      BracoD: [-44, 0, -12], BracoE: [-44, 0, 12], ...fore(16) }, { zMode: 'feet', cape: 8 }),
    key(0.82, { Tronco: [14, 0, 0], PernaD: [-84, 0, -7], PernaE: [-84, 0, 7], Cabeca: [-8, 0, 0],
      BracoD: [18, 0, -16], BracoE: [18, 0, 16], ...fore(10) }, { zMode: 'center', cape: 16 }),
    key(DUR_SIT, { Tronco: [4, 0, 0], PernaD: [-86, 0, -8], PernaE: [-86, 0, 8], Cabeca: [2, 0, 0],
      BracoD: [-28, 0, -13], BracoE: [-28, 0, 13], AntebracoD: [-38, 0, 0], AntebracoE: [-38, 0, 0], ...still }, { zMode: 'center', cape: 20 }),
  ];

  // ---------------- Death: cai e fica no chão (de bruços); a última pose é a final ----------------
  const DUR_DEATH = 1.6;
  const death = [
    key(0, {}),
    key(0.07, { Tronco: [-16, 0, 4], Cabeca: [-26, 0, -4], PernaD: [-8, 0, -3], PernaE: [12, 0, 3],
      BracoD: [-14, 0, -42], BracoE: [-14, 0, 42], ...fore(30) }, { rot: [-4, 0, 0], dz: -0.03, cape: -3 }),
    key(0.30, { Tronco: [8, 0, 0], Cabeca: [-6, 0, 0], PernaD: [34, 0, -5], PernaE: [24, 0, 5],
      BracoD: [10, 0, -14], BracoE: [10, 0, 14], ...fore(14) }, { zMode: 'feet', cape: 6 }),
    key(0.52, { Tronco: [6, 0, 0], Cabeca: [-24, 0, 0], PernaD: [24, 0, -6], PernaE: [18, 0, 6],
      BracoD: [-34, 0, -30], BracoE: [-30, 0, 30], ...fore(20) }, { rot: [34, 0, 0], zMode: 'feet', cape: 14 }),
    key(0.74, { Tronco: [2, 0, 0], Cabeca: [-30, 0, 0], PernaD: [10, 0, -6], PernaE: [6, 0, 6],
      BracoD: [-90, 0, -26], BracoE: [-74, 0, 26], ...fore(16) }, { rot: [72, 0, 0], zMode: 'center', cape: 10 }),
    key(0.92, { Tronco: [0, 0, 0], Cabeca: [-34, 10, 0], PernaD: [4, 0, -6], PernaE: [0, 0, 6],
      BracoD: [-130, 0, -24], BracoE: [-60, 0, 22], ...fore(24) }, { rot: [90, 0, 0], zMode: 'center', cape: 0 }),
    key(1.08, { Tronco: [0, 0, 0], Cabeca: [-14, 40, 0], PernaD: [0, 0, -7], PernaE: [-2, 0, 8],
      BracoD: [-150, 0, -22], BracoE: [-30, 0, 20], ...fore(20), ...still }, { rot: [90, 0, 0], zMode: 'center', cape: 0 }),
    key(DUR_DEATH, { Tronco: [0, 0, 0], Cabeca: [0, 72, 0], PernaD: [0, 0, -8], PernaE: [-3, 0, 9],
      BracoD: [-156, 0, -22], BracoE: [-24, 0, 20], AntebracoD: [-14, 0, 0], AntebracoE: [-12, 0, 0], ...still }, { rot: [90, 0, 0], zMode: 'center', cape: 0 }),
  ];

  const mk = (name, dur, keys, dt) => { let c; return () => (c ??= clip(name, dur, build(keys, dt), false)); };   // criado no primeiro uso
  return {
    Jump: mk('Jump', DUR_JUMP, jump),
    Roll: mk('Roll', DUR_ROLL, roll, 0.008),
    Hit: mk('Hit', DUR_HIT, hit),
    Death: mk('Death', DUR_DEATH, death),
    PickUp: mk('PickUp', DUR_PICKUP, pickUp),
    Sit: mk('Sit', DUR_SIT, sit),
  };
}
registerClips(actionClips, { name: 'actions', priority: 10 });

// ======================================================================================
// gestos em pé: pés parados, quadril na altura de sempre. Coreografia para a mão direita (gestures.js explica as
// coordenadas e o que muda com armas nas mãos).
// ======================================================================================
const TAU = Math.PI * 2;
/** @type {import('./base.js').ClipFactory} */
const gestureClips = (ctx) => ({
  // toca à frente, na altura do peito: recua um nada, estende com o ombro, encosta e recolhe
  Interact: () => gestureKit(ctx).once('Interact', 0.8, (t) => {
    const go = (d) => track(t - d, [[0, 0], [0.08, -0.12], [0.3, 1], [0.44, 1], [0.76, 0]]), a = go(0), h = go(0.03);
    return {
      w: track(t, [[0, 0], [0.16, 1], [0.6, 1], [0.8, 0]]), wOther: 0,
      lead: track(t, [[0, [0.05, -0.85, 0.2]], [0.14, [0.1, -0.45, 0.42]], [0.32, [0.3, -0.14, 0.98], 'out'], [0.38, [0.3, -0.16, 1.02]], [0.46, [0.3, -0.14, 0.97]], [0.64, [0.12, -0.5, 0.5]], [0.8, [0.05, -0.9, 0.15]]]),
      lunge: 0.7 * Math.max(0, a), body: { Tronco: [7 * a, 9 * a, 0], Cabeca: [1 * h, -7 * h, 0], Capa: [3 * a, 0, 0] },
    };
  }),
  // conversa: duas ênfases de cada mão por laço, de tamanhos diferentes; a cabeça responde logo depois
  Talk: () => gestureKit(ctx).loop('Talk', 2.4, (f) => {
    const a = f * TAU, r1 = pulse(f, 0.16, 0.3), r2 = pulse(f, 0.4, 0.22), l1 = pulse(f, 0.64, 0.3), l2 = pulse(f, 0.88, 0.22);
    const beat = pulse(f, 0.2, 0.22) + 0.6 * pulse(f, 0.44, 0.2) + pulse(f, 0.68, 0.22) + 0.6 * pulse(f, 0.92, 0.2);
    const R = r1 + 0.55 * r2, E = l1 + 0.55 * l2;
    return {
      torso: true, lead: [0.24 - 0.26 * R, -0.62 + 0.24 * R, 0.52 + 0.14 * R], other: [0.24 - 0.26 * E, -0.62 + 0.24 * E, 0.52 + 0.14 * E],
      sway: 0.6 * Math.sin(a - 0.2),
      body: { Tronco: [1.5 + 1.2 * beat, 4 * Math.sin(a), 0], Cabeca: [-2 + 4.5 * beat, 6 * Math.sin(a - 0.4), 3 * Math.sin(a + 0.5)] },
    };
  }),
  // discurso: recolhe as mãos, abre os braços para todos, varre a plateia e ergue a direita
  TalkBig: () => gestureKit(ctx).loop('TalkBig', 2.8, (f) => {
    const a = f * TAU, late = (f + 0.96) % 1;
    const lead = [[0, [0.12, -0.36, 0.66]], [0.24, [-0.62, -0.02, 0.56], 'out'], [0.38, [-0.66, -0.06, 0.5]], [0.52, [0, -0.3, 0.7]], [0.68, [-0.42, 0.42, 0.56], 'out'], [0.8, [-0.44, 0.36, 0.6]], [1, [0.12, -0.36, 0.66]]];
    const other = [[0, [0.12, -0.36, 0.66]], [0.24, [-0.62, -0.02, 0.56], 'out'], [0.4, [-0.7, -0.1, 0.46]], [0.68, [-0.4, -0.38, 0.62]], [0.82, [-0.46, -0.32, 0.6]], [1, [0.12, -0.36, 0.66]]];
    const open = track(late, [[0, 0], [0.24, 1], [0.38, 1], [0.54, 0.2], [0.7, 0.9], [0.82, 0.8], [1, 0]]);
    return {
      torso: true, lead: track(f, lead), other: track(late, other), sway: 0.8 * Math.sin(a), stance: 2,
      body: { Tronco: [4 - 8 * open, 8 * Math.sin(a), 0], Cabeca: [4 - 10 * open, 12 * Math.sin(a - 0.35), 0], Capa: [4 * open, 0, 0] },
    };
  }),
  // entrega: traz a coisa ao peito, estende com um passo do corpo, espera e recolhe
  Give: () => gestureKit(ctx).once('Give', 1.2, (t) => {
    const go = (d) => track(t - d, [[0, 0], [0.16, -0.1], [0.44, 1, 'out'], [0.76, 1], [1.12, 0]]), a = go(0), h = go(0.05);
    return {
      w: track(t, [[0, 0], [0.18, 1], [1.0, 1], [1.2, 0]]), wOther: 0,
      lead: track(t, [[0, [0.05, -0.85, 0.2]], [0.2, [0.3, -0.42, 0.5]], [0.46, [0.36, -0.28, 0.94], 'out'], [0.6, [0.36, -0.3, 0.95]], [0.76, [0.36, -0.28, 0.94]], [0.98, [0.16, -0.6, 0.5]], [1.2, [0.05, -0.9, 0.15]]]),
      lunge: 0.8 * Math.max(0, a), body: { Tronco: [6 * a, 6 * a, 0], Cabeca: [track(t, [[0, 0], [0.24, 7], [0.5, 1], [0.64, 7], [0.8, 0], [1.2, 0]]), -5 * h, 0], Capa: [2 * a, 0, 0] },
    };
  }),
  // recebe: as duas mãos em concha à frente, o peso chega (cedem um pouco) e vêm ao peito
  Receive: () => gestureKit(ctx).once('Receive', 1.2, (t) => {
    const hands = track(t, [[0, [0.05, -0.85, 0.2]], [0.32, [0.34, -0.4, 0.86], 'out'], [0.44, [0.34, -0.38, 0.86]], [0.54, [0.34, -0.46, 0.84], 'out'], [0.78, [0.34, -0.3, 0.42]], [0.92, [0.34, -0.32, 0.42]], [1.2, [0.05, -0.9, 0.15]]]);
    const reach = track(t, [[0, 0], [0.34, 1, 'out'], [0.54, 0.9], [0.8, -0.3], [1.15, 0]]);
    return {
      w: track(t, [[0, 0], [0.18, 1], [0.98, 1], [1.2, 0]]), lead: hands, other: hands, lunge: 0.7 * reach,
      body: { Tronco: [6 * reach, 0, 0], Cabeca: [track(t, [[0, 0], [0.36, 6], [0.56, 10], [0.84, 8], [1.02, -2], [1.2, 0]]), 0, 0], Capa: [2 * Math.max(0, reach), 0, 0] },
    };
  }),
  // aceno: ergue o braço por fora da cabeça, dois acenos e baixa
  Wave: () => gestureKit(ctx).once('Wave', 1.4, (t) => {
    const up = track(t, [[0, 0], [0.32, 1], [1.02, 1], [1.34, 0]]), head = track(t - 0.05, [[0, 0], [0.32, 1], [1.02, 1], [1.34, 0]]);
    const out = [-0.78, 0.52, 0.24], inn = [-0.56, 0.68, 0.3];
    return {
      w: track(t, [[0, 0], [0.2, 1], [1.14, 1], [1.4, 0]]), wOther: 0,
      lead: track(t, [[0, [-0.02, -0.85, 0.2]], [0.17, [-0.3, -0.25, 0.62]], [0.36, out], [0.52, inn], [0.68, out], [0.84, inn], [1.0, out], [1.2, [-0.34, -0.3, 0.6]], [1.4, [-0.02, -0.9, 0.15]]]),
      sway: 0.7 * up, body: { Tronco: [-2 * up, 0, -4 * up], Cabeca: [-3 * head, 0, 6 * head] },
    };
  }),
  Nod: () => gestureKit(ctx).once('Nod', 0.8, (t) => ({
    body: {
      Tronco: [track(t, [[0, 0], [0.2, 2.5], [0.36, 1], [0.54, 2], [0.8, 0]]), 0, 0],
      Cabeca: [track(t, [[0, 0], [0.06, -2], [0.2, 15], [0.37, -2], [0.54, 11], [0.8, 0]]), 0, 0],
    },
  })),
});
registerClips(gestureClips, { name: 'gestures', priority: 10 });
// ---------------- JumpAir: só o voo do pulo (adiado) ----------------
// Sem agachar antes e sem sair do lugar: o jogo sobe o personagem e ajusta a velocidade do clipe ao tempo do pulo
// (action.timeScale = clip.duration / tempo no ar). Fica na última pose (pernas prontas para o chão): na aterrissagem,
// misture com o laço seguinte.
registerClips((ctx) => ({
  JumpAir: () => {
    const { wings, tail } = ctx, ground = legGround(ctx);
    // [fração, pose]: impulso, joelhos recolhidos, topo, queda, pernas prontas
    const keys = [
      [0, { PernaD: [14, 0, -2], PernaE: [-8, 0, 2], Tronco: [6, 0, 0], Cabeca: [-6, 0, 0], BracoD: [10, 0, -8], BracoE: [-10, 0, 8], AntebracoD: [-14, 0, 0], AntebracoE: [-14, 0, 0], Capa: [4, 0, 0] }],
      [0.2, { PernaD: [-44, 0, -5], PernaE: [20, 0, 5], Tronco: [10, 5, 0], Cabeca: [-8, -4, 0], BracoD: [34, 0, -22], BracoE: [-62, 0, 18], AntebracoD: [-32, 0, 0], AntebracoE: [-44, 0, 0], Capa: [14, 0, 0] }],
      [0.55, { PernaD: [-52, 0, -6], PernaE: [16, 0, 6], Tronco: [9, 3, 0], Cabeca: [-4, -2, 0], BracoD: [6, 0, -48], BracoE: [-34, 0, 44], AntebracoD: [-24, 0, 0], AntebracoE: [-28, 0, 0], Capa: [32, 0, 0] }],
      [1, { PernaD: [-16, 0, -5], PernaE: [8, 0, 5], Tronco: [5, 0, 0], Cabeca: [5, 0, 0], BracoD: [-16, 0, -38], BracoE: [-16, 0, 38], AntebracoD: [-18, 0, 0], AntebracoE: [-18, 0, 0], Capa: [46, 0, 0] }],
    ];
    return moveClip(ctx, 'JumpAir', 0.8, 24, (f) => {
      const i = Math.max(1, keys.findIndex(([t]) => f <= t + 1e-9)), [ta, a] = keys[i - 1], [tb, b] = keys[i];
      const v = Math.min(1, Math.max(0, (f - ta) / (tb - ta))), u = i === 1 ? 1 - (1 - v) * (1 - v) : v * v * (3 - 2 * v);   // sai do chão já em velocidade
      const p = { ...wings(f, true), ...tail(f) };
      for (const n in a) p[n] = a[n].map((x, k) => x + (b[n][k] - x) * u);
      return { y: Math.max(0, ground(p.PernaD, p.PernaE)), p };
    }, { shift: (L, f) => -8 * Math.sin(Math.min(1, f * 1.6) * Math.PI), loop: false });
  },
}), { name: 'jumpAir', priority: 10 });
