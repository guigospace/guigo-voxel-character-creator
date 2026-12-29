// animations/actions.js — animações gerais de ação, para todo personagem:
//   Jump (pular), Roll (rolar/esquivar), Hit (levar dano), Death (morrer),
//   DodgeLeft / DodgeRight (esquivar com um pulo para o lado, sem rolar),
//   Prone (deitar de bruços, apoiado nos cotovelos), ProneWalk (rastejar, em laço), PickUp (abaixar e pegar algo do chão) Sit (sentar no chão) e SitChair (sentar numa cadeira). As outras tocam uma vez (loop = false);
//   Death, Prone, Sit e SitChair terminam numa pose que se mantém (use LoopOnce + clampWhenFinished).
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
import { S, TAU } from '../common.js';
import { registerClips, moveClip, legGround, drape, kneeSlide } from './base.js';
import { limitLegQuaternion, skirtLap } from '../skirt.js';
import { gestureKit, track, pulse } from './gestures.js';
import { heldArms } from './held.js';
import { HW, HC, HZ } from '../face.js';

const ACTION_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Saia', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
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
  // nós das armas: só giram se a pose os trouxer (Prone com arma de uma mão); aí o corpo se centra em z sem contar a arma
  const arms = {}, unarmed = [];
  for (const n of ['ArmaD', 'ArmaE']) { const o = root.getObjectByName(n); if (o) arms[n] = o; }
  const inArm = (o) => { for (let p = o; p && p !== root; p = p.parent) if (arms[p.name] === p) return true; return false; };
  const groups = { body: [] };
  for (const n of LOOSE_PARTS) groups[n] = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    let g = 'body';
    for (let p = o.parent; p && p !== root; p = p.parent) if (LOOSE_PARTS.includes(p.name)) { g = p.name; break; }
    groups[g].push({ mesh: o, pos: o.geometry.getAttribute('position').array });
    for (const n in arms) if (g === 'body') for (let p = o; p && p !== root; p = p.parent) if (p === arms[n]) (groups[n] ??= []).push(groups.body[groups.body.length - 1]);
    if (g === 'body' && !inArm(o)) unarmed.push(groups.body[groups.body.length - 1]);
  });
  const eu = new THREE.Euler();
  const skirt = root.userData.skirt, limits = skirt && skirt.limits;
  const saved = ACTION_BONES.filter((n) => bones[n]).map((n) => [bones[n], bones[n].quaternion.clone(), bones[n].position.clone()]);
  for (const o of Object.values(arms)) saved.push([o, o.quaternion.clone(), o.position.clone()]);
  const pe = new THREE.Vector3(), hinges = ['CanelaD', 'CanelaE'].filter((n) => bones[n]).map((n) => /** @type {[string, number]} */ ([n, bones[n].position.z]));

  function apply(p) {
    for (const n in arms) if (p[n]) arms[n].quaternion.setFromEuler(eu.set(p[n][0] * RAD, p[n][1] * RAD, p[n][2] * RAD));
    for (const n in bones) {
      const r = p[n] || [0, 0, 0];
      eu.set(r[0] * RAD, r[1] * RAD, r[2] * RAD);
      bones[n].quaternion.setFromEuler(eu);
    }
    // com saia, as pernas medem o chão já limitadas ao que cabe nela (o clipe é limitado igual depois, em createClips)
    // (sentado, a saia é que acompanha as pernas)
    const lap = p.Saia ? p.Saia[0] : 0;
    if (bones.Saia) bones.Saia.scale.set(...skirtLap(skirt, m, bones.Saia.quaternion, bones.PernaD.quaternion, bones.PernaE.quaternion));
    if (limits && !lap) for (const [n, side] of [['PernaD', -1], ['PernaE', 1]]) if (bones[n]) limitLegQuaternion(bones[n].quaternion, side, limits);
    for (const [n, z] of hinges) bones[n].position.z = z + kneeSlide(m, p[n] ? p[n][0] : 0);
    bones.Quadril.position.set(0, baseY, 0);
    root.updateMatrixWorld(true);
  }
  function restore() { for (const [o, q, p] of saved) { o.quaternion.copy(q); o.position.copy(p); } if (bones.Saia) bones.Saia.scale.set(1, 1, 1); root.updateMatrixWorld(true); }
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
  // quanto a arma entra no rosto (m), pelos vértices dela; negativo = fora, até 1 voxel
  const inv = new THREE.Matrix4();
  function inFace(list) {
    let most = -S;
    inv.copy(bones.Cabeca.matrixWorld).invert();
    for (const { mesh, pos } of list) {
      const M = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      for (let i = 0; i < pos.length; i += 3) { pe.fromArray(pos, i).applyMatrix4(M); most = Math.max(most, Math.min(HW * S - Math.abs(pe.x), HW * S - Math.abs(pe.y - HC * S), HZ * S - Math.abs(pe.z))); }
    }
    return most;
  }
  const feetZ = () => {
    let z = 0, n = 0;
    for (const name of ['CanelaD', 'CanelaE']) if (bones[name]) { pe.set(0, -m.leg * S + S - bones[name].position.y, -bones[name].position.z).applyMatrix4(bones[name].matrixWorld); z += pe.z; n++; }
    return n ? z / n : 0;
  };

  /**
   * Resolve uma chave: devolve { y, z, p } com o Quadril na altura em que o ponto mais baixo do corpo
   * toca o chão (mais `lift`, em metros), e as partes soltas giradas se precisarem.
   * zMode: 0 (sem deslocar), 'pes' (pés plantados: o quadril anda para onde os pés ficam no lugar) ou
   * 'centro' (o corpo fica centrado em z = 0). bare: a arma não conta (quem a gira mede o chão dela depois).
   * wrist: a arma não ergue o corpo; o punho gira até ela livrar o chão.
   */
  function resolve(pose, { lift = 0, zMode = 0, dz = 0, bare = false, wrist = false } = {}, previous = {}) {
    const p = {}; for (const k in pose) p[k] = pose[k].slice();
    apply(p);
    const c = box(bare || wrist ? unarmed : groups.body), span = wrist || p.ArmaD || p.ArmaE ? box(unarmed) : c;
    let rise = 0;
    const ground = c.ymin;
    for (const n of wrist ? [...LOOSE_PARTS, 'ArmaD', 'ArmaE'] : LOOSE_PARTS) {
      if (!(bones[n] || arms[n]) || !groups[n] || !groups[n].length) continue;
      const base = p[n] || [0, 0, 0];
      // Escolhe o ângulo mais próximo do pedido que cabe, sem andar mais que MAX_STEP° em relação à chave
      // anterior (movimento contínuo, sem varrer o chão entre duas chaves). Se nenhum cabe, usa o menos
      // ruim e o corpo sobe o que faltar.
      const clearance = (x) => { p[n] = [x, base[1], base[2]]; apply(p); const g = box(groups[n]).ymin - (ground + (arms[n] ? 0.1 : -0.35) * S); return arms[n] ? Math.min(g, -inFace(groups[n])) : g; };
      const ref = previous[n] ?? base[0];
      const cand = [Math.max(ref - MAX_STEP, Math.min(ref + MAX_STEP, base[0]))];
      for (let d = 4; d <= MAX_STEP; d += 4) cand.push(ref + d, ref - d);
      cand.sort((u, v) => Math.abs(u - base[0]) - Math.abs(v - base[0]));
      let x = cand[0], f = -Infinity;
      for (const c of cand) { const g = clearance(c); if (g > f) { f = g; x = c; } if (g >= 0) { x = c; f = g; break; } }
      if (f < 0 && !arms[n]) rise = Math.max(rise, -f);
      previous[n] = x;
      p[n] = [x, base[1], base[2]];
    }
    apply(p);
    let z = dz;
    if (zMode === 'feet') z += -feetZ();
    else if (zMode === 'center') z += -(span.zmin + span.zmax) / 2;
    restore();
    return { y: -ground + lift + rise, z, p };
  }
  return { resolve };
}

/** @type {WeakMap<object, Record<string, () => THREE.AnimationClip>>} */
const madeFor = new WeakMap();
/**
 * Fábrica das animações de ação (Jump, Roll, DodgeLeft, DodgeRight, Hit, Death, PickUp, Sit, SitChair, Prone, ProneWalk). Exportada para as armas de duas mãos
 * (animations/weapons.js), que refazem esses clipes com as duas mãos na arma. O resultado fica guardado por contexto
 * (createClips passa o mesmo ctx a todas as fábricas). Cada clipe é uma função que o cria (uma vez só) ao ser chamada.
 * @type {import('./base.js').ClipFactory}
 */
export const actionClips = (ctx) => {
  if (!madeFor.has(ctx)) madeFor.set(ctx, buildActionClips(ctx));
  return madeFor.get(ctx);
};
/** Prone (ou ProneWalk, com `walk`) com outra pose final, para as armas de fogo: `final` = ângulos (graus) dos ossos que mudam;
 * `wrist(pose)` = ângulos dos nós das armas em cada chave (deita a arma no chão). */
export const proneClip = (ctx, final, walk = false, wrist = null) => proneFor.get(actionClips(ctx))(final, walk, wrist);
/** @type {WeakMap<object, (final: Record<string, number[]>, walk: boolean, wrist: ((pose: Record<string, number[]>) => Record<string, number[]>) | null) => THREE.AnimationClip>} */
const proneFor = new WeakMap();
function buildActionClips(ctx) {
  const { root, m, baseY, clip, wings, tail, isFairy, skirt } = ctx;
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
          list.push({ t: lerp(a.t, b.t, f), pose, lift: lerp(a.lift, b.lift, f), zMode: b.zMode || a.zMode, dz: lerp(a.dz, b.dz, f), bare: b.bare, wrist: b.wrist });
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

  // ---------------- DodgeLeft / DodgeRight: esquiva com um pulo baixo e rápido para o lado, sem rolar ----------------
  // Carrega na perna de fora, empurra o chão com ela, voa inclinado com as pernas abertas e freia na perna de dentro.
  // Escrita para a esquerda; a direita é o espelho. O jogo desloca o personagem enquanto os pés estão no ar:
  // clip.userData.airborne = [saída, chegada] (s) e clip.userData.side = 1 (esquerda, +X) ou -1 (direita).
  const DUR_DODGE = 0.6, D0 = 0.12, D1 = 0.38, DODGE_HEIGHT = 0.17;
  const leap = (t) => { const u = (t - D0) / (D1 - D0); return DODGE_HEIGHT * 4 * u * (1 - u); };
  const dodge = [
    [0, {}, {}],
    // agacha virado para o lado do pulo, o peso na perna direita
    [0.08, { Tronco: [24, 0, -8], Cabeca: [-16, 8, 4], PernaD: [-20, 0, -14], PernaE: [-24, 0, 16],
      BracoD: [14, 0, -26], BracoE: [-22, 0, 20], ...fore(38) }, { rot: [0, 0, 5], zMode: 'feet', cape: 0 }],
    // empurra: a perna direita esticada fica para trás, a esquerda já abre para onde vai
    [D0, { Tronco: [14, 0, -12], Cabeca: [-10, 10, 8], PernaD: [4, 0, -20], PernaE: [-22, 0, 25],
      BracoD: [6, 0, -46], BracoE: [-34, 0, 44], ...fore(30) }, { rot: [0, 0, -10], cape: 6 }],
    // no ar: o corpo todo inclinado para o lado, as pernas abertas em tesoura
    [0.22, { Tronco: [12, 0, -10], Cabeca: [-10, 10, 12], PernaD: [10, 0, -22], PernaE: [-24, 0, 24],
      BracoD: [-8, 0, -72], BracoE: [-30, 0, 58], ...fore(26) }, { rot: [0, 0, -13], lift: leap(0.22), cape: 22, fast: true }],
    // desce: o tronco começa a voltar e a perna esquerda procura o chão
    [0.31, { Tronco: [14, 0, 2], Cabeca: [-10, 6, 4], PernaD: [8, 0, -14], PernaE: [-18, 0, 22],
      BracoD: [-14, 0, -58], BracoE: [-24, 0, 52], ...fore(26) }, { rot: [0, 0, -2], lift: leap(0.31), cape: 30, fast: true }],
    [D1, { Tronco: [18, 0, 8], Cabeca: [-12, 2, -2], PernaD: [2, 0, -10], PernaE: [-18, 0, 24],
      BracoD: [-6, 0, -40], BracoE: [-20, 0, 42], ...fore(30) }, { rot: [0, 0, 6], cape: 16 }],
    // freia: agacha sobre a perna esquerda, o tronco contra o movimento
    [0.45, { Tronco: [28, 0, 8], Cabeca: [-20, 0, -4], PernaD: [-20, 0, -12], PernaE: [-28, 0, 20],
      BracoD: [10, 0, -26], BracoE: [-8, 0, 30], ...fore(34) }, { rot: [0, 0, 4], zMode: 'feet', cape: 2 }],
    [DUR_DODGE, {}, { phase: 1 }],
  ];
  const swapped = (n) => (/^(Braco|Antebraco|Perna)[DE]$/.test(n) ? n.slice(0, -1) + (n.endsWith('D') ? 'E' : 'D') : n);
  const flipped = (r) => [r[0], -r[1], -r[2]];
  // com saia, as pernas abrem para o lado quase sem ir à frente: na diagonal elas sairiam das saias mais curtas e justas
  if (skirt) for (const [, p] of dodge) for (const n of ['PernaD', 'PernaE']) if (p[n]) p[n] = [p[n][0] * 0.35, p[n][1], p[n][2] * 0.8];
  const dodgeKeys = (side) => dodge.map(([t, p, o]) => key(t, side > 0 ? p : Object.fromEntries(Object.entries(p).map(([n, r]) => [swapped(n), flipped(r)])),
    side > 0 || !o.rot ? o : { ...o, rot: flipped(o.rot) }));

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

  // ---------------- Sit: senta no chão; SitChair: senta numa cadeira. A pose final se mantém ----------------
  /** Coxa e canela (graus) que apontam para as direções dadas (sistema do Quadril: +X esquerda, +Z frente). */
  const legTo = (L, thigh, shin) => {
    const d1 = new THREE.Vector3(...thigh).normalize(), d2 = new THREE.Vector3(...shin).normalize(), bend = d1.angleTo(d2);
    const Z = d2.clone().addScaledVector(d1, -Math.cos(bend)).normalize().negate(), Y = d1.clone().negate(), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z));
    return { ['Perna' + L]: [e.x / RAD, e.y / RAD, e.z / RAD], ['Canela' + L]: [bend / RAD, 0, 0] };
  };
  const bent = (a, b, open = 5) => ({ PernaD: [-a, 0, -open], PernaE: [-a, 0, open], CanelaD: [b, 0, 0], CanelaE: [b, 0, 0] });
  const lapped = (p) => (skirt && p.PernaD ? drape(p, skirt.limits) : p);
  /** Braços com as mãos apoiadas em (y, z) voxels a partir do Quadril, abertos `open` graus, com o tronco inclinado `lean`. */
  const handsOn = (y, z, open, lean = 0) => {
    const u = Math.round(m.arm * 0.42), f = m.arm - 3 - u, a = lean * RAD, Y = y * Math.cos(a) + z * Math.sin(a) - (m.torso - 2), Z = z * Math.cos(a) - y * Math.sin(a);   // no sistema do tronco
    const d = Math.min(u + f - 0.05, Math.max(Math.abs(u - f) + 0.05, Math.hypot(Y, Z))), at = Math.atan2(Z, -Y) / RAD;
    const A = Math.acos((u * u + d * d - f * f) / (2 * u * d)) / RAD, B = 180 - Math.acos((u * u + f * f - d * d) / (2 * u * f)) / RAD;
    return { BracoD: [-(at - A), 0, -open], BracoE: [-(at - A), 0, open], AntebracoD: [-B, 0, 0], AntebracoE: [-B, 0, 0] };
  };
  const onThighs = m.pd / 2 + 1.5, knees = m.leg * 0.36;
  // de pernas cruzadas; de saia, sobre os calcanhares
  const crossed = skirt ? bent(82, 158, 4) : { ...legTo('D', [-0.74, -0.06, 0.67], [0.97, -0.08, 0.02]), ...legTo('E', [0.74, -0.06, 0.67], [-0.95, -0.02, 0.3]) };
  const DUR_SIT = 1.3;
  const sit = [
    key(0, {}),
    key(0.24, lapped({ Tronco: [20, 0, 0], ...bent(44, 70), Cabeca: [-12, 0, 0],
      BracoD: [-14, 0, -12], BracoE: [-14, 0, 12], ...fore(18) }), { zMode: 'feet', cape: 0 }),
    key(0.54, lapped({ Tronco: [32, 0, 0], ...bent(92, 126), Cabeca: [-22, 0, 0],
      BracoD: [-40, 0, -16], BracoE: [-40, 0, 16], ...fore(24) }), { zMode: 'feet', cape: 8 }),
    key(0.84, lapped({ Tronco: [12, 0, 0], ...crossed, Cabeca: [-6, 0, 0],
      BracoD: [6, 0, -26], BracoE: [6, 0, 26], ...fore(12) }), { zMode: 'center', cape: 16 }),
    key(1.06, lapped({ Tronco: [-3, 0, 0], ...crossed, Cabeca: [4, 0, 0],
      BracoD: [-26, 0, -20], BracoE: [-26, 0, 20], ...fore(30), ...still }), { zMode: 'center', cape: 20 }),
    key(DUR_SIT, lapped({ Tronco: [3, 0, 0], ...crossed, Cabeca: [1, 0, 0],
      ...handsOn(onThighs, knees, skirt ? 5 : 20, 3), ...still }), { zMode: 'center', cape: 20 }),
  ];
  // os pés ficam no lugar e o quadril vai para trás, até o assento
  const DUR_CHAIR = 1.1;
  const sitChair = [
    key(0, {}),
    key(0.26, lapped({ Tronco: [22, 0, 0], ...bent(26, 34, 4), Cabeca: [-12, 0, 0],
      BracoD: [10, 0, -10], BracoE: [10, 0, 10], ...fore(18) }), { zMode: 'feet', cape: 0 }),
    key(0.7, lapped({ Tronco: [30, 0, 0], ...bent(78, 80, 4), Cabeca: [-20, 0, 0],
      BracoD: [-22, 0, -10], BracoE: [-22, 0, 10], ...fore(22) }), { zMode: 'feet', cape: 10 }),
    key(0.88, lapped({ Tronco: [6, 0, 0], ...bent(89, 89, 4), Cabeca: [-2, 0, 0],
      BracoD: [-30, 0, -10], BracoE: [-30, 0, 10], ...fore(20), ...still }), { zMode: 'feet', cape: 14 }),
    key(DUR_CHAIR, lapped({ Tronco: [1, 0, 0], ...bent(89, 89, 4), Cabeca: [1, 0, 0],
      ...handsOn(onThighs, knees, 5, 1), ...still }), { zMode: 'feet', cape: 14 }),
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

  // ---------------- Prone: deita de bruços; a pose final se mantém (para levantar, toque o clipe ao contrário) ----------------
  // `final` (weapons.js) troca a pose deitada: corpo virado e braços na arma de fogo.
  const DUR_PRONE = 0.9;
  // (o rabo deita para trás, sobre as pernas: com o quadril na horizontal, a folga dele iria até a cabeça)
  const lying = { Quadril: [90, 0, 0], Tronco: [-20, 0, 0], Cabeca: [-54, 0, 0], PernaD: [0, 0, -9], PernaE: [0, 0, 9],
    BracoD: [-112, 0, -6], BracoE: [-112, 0, 6], AntebracoD: [-46, 0, 0], AntebracoE: [-46, 0, 0], ...still, Rabo: [-60, 0, 0] };
  const prone = (final = {}) => {
    const { Quadril, ...end } = { ...lying, ...final }, part = (f) => Quadril.map((v) => v * f);
    const look = (own, f) => (final.Cabeca ? own.map((v, i) => v + (final.Cabeca[i] - v) * f) : own);   // com arma de fogo, a cabeça se ergue antes de a arma chegar
    return [
      key(0, {}),
      key(0.2, { Tronco: [36, 0, 0], Cabeca: [-24, 0, 0], PernaD: [-44, 0, -8], PernaE: [-30, 0, 8],
        BracoD: [-46, 0, -10], BracoE: [-46, 0, 10], ...fore(24) }, { zMode: 'feet', cape: 0 }),
      key(0.42, { Tronco: [22, 0, 0], Cabeca: look([-40, 0, 0], 0.7), PernaD: [-14, 0, -8], PernaE: [2, 0, 8],
        BracoD: [-96, 0, -12], BracoE: [-96, 0, 12], ...fore(26) }, { rot: part(0.55), zMode: 'center', cape: 4 }),
      key(0.64, { Tronco: [-10, 0, 0], Cabeca: look([-50, 0, 0], 1), PernaD: [2, 0, -9], PernaE: [4, 0, 9],
        BracoD: [-114, 0, -8], BracoE: [-114, 0, 8], ...fore(42) }, { rot: part(0.96), zMode: 'center', cape: 0 }),
      key(DUR_PRONE, end, { rot: Quadril, zMode: 'center', cape: 0 }),
    ];
  };

  // ---------------- ProneWalk: rasteja a partir da pose final do Prone (f = 0 é essa pose) ----------------
  // O braço de um lado avança junto com a perna do outro, que se abre e depois empurra; o quadril serpenteia.
  const DUR_CRAWL = 1.2, CRAWL_STEPS = 24;
  const crawl = (final = {}) => {
    const calm = final.BracoD ? 0.55 : 1;   // com a arma nas mãos o corpo serpenteia menos
    const { Quadril, ...end } = { ...lying, ...final }, plus = (r, d) => r.map((v, i) => v + d[i]);
    return Array.from({ length: CRAWL_STEPS + 1 }, (_, i) => {
      const f = i / CRAWL_STEPS, s = Math.sin(f * Math.PI * 2), c = Math.cos(f * Math.PI * 2), d = s > 0 ? s * s : 0, e = s < 0 ? s * s : 0;
      // a mão que avança sai um pouco do chão, esticando o antebraço
      const armD = final.BracoD ? [0, 0, 0] : [-24 * s, 0, -5 * d], armE = final.BracoE ? [0, 0, 0] : [24 * s, 0, 5 * e];
      const foreD = final.BracoD ? 0 : 16 * s - 8 * Math.max(0, c) * d, foreE = final.BracoE ? 0 : -16 * s - 8 * Math.max(0, -c) * e;
      return key(f * DUR_CRAWL, { ...end, PernaD: plus(end.PernaD, [-5 * e, 0, -26 * e]), PernaE: plus(end.PernaE, [-5 * d, 0, 26 * d]),
        BracoD: plus(end.BracoD, armD), BracoE: plus(end.BracoE, armE), AntebracoD: plus(end.AntebracoD, [foreD, 0, 0]), AntebracoE: plus(end.AntebracoE, [foreE, 0, 0]),
        Tronco: plus(end.Tronco, [0, 0, -5 * s * calm]), Cabeca: plus(end.Cabeca, [0, 3 * s, 0]) }, { rot: plus(Quadril, [0, 2 * s * calm, 8 * s * calm]), zMode: 'center', cape: 0, phase: f });
    });
  };

  // as partes soltas desviam do chão a partir da chave anterior: no laço, o que sobrar na emenda some no último quarto
  const buildLoop = (specs) => {
    const list = build(specs), n = list.length - 1, first = list[0].p, last = { ...list[n].p };
    for (const name of LOOSE_PARTS) if (first[name] && last[name]) for (let i = Math.ceil(n * 0.75); i <= n; i++) {
      const u = (i / n - 0.75) * 4; list[i].p[name] = list[i].p[name].map((v, k) => v + (first[name][k] - last[name][k]) * u);
    }
    return list;
  };

  // criado no primeiro uso. Em pé ou sentando, a arma não ergue o corpo: a de duas mãos que weapons.js põe depois tem o
  // chão medido lá; com as outras, sentando, o punho as desvia do chão (o arco, comprido, vai deitado)
  const UPRIGHT = ['Jump', 'Hit', 'PickUp', 'Sit', 'SitChair'], SEATED = ['Sit', 'SitChair'];
  const mk = (name, dur, keys, dt) => { let c; return () => {
    if (!c) {
      const held = UPRIGHT.includes(name) ? heldArms(ctx) : null, both = !!(held && held.remade), wrist = !both && !!held && SEATED.includes(name);
      c = clip(name, dur, build(both || wrist ? keys.map((k) => ({ ...k, bare: both, wrist, pose: held.bow && wrist ? { ...k.pose, ArmaE: [0, 0, -110 * Math.min(1, k.t / 0.5)] } : k.pose })) : keys, dt), false);
    }
    return c;
  }; };
  const mkDodge = (name, side) => { const make = mk(name, DUR_DODGE, dodgeKeys(side), 0.02); return () => { const c = make(); c.userData.side = side; c.userData.airborne = [D0, D1]; return c; }; };
  const clips = {
    Jump: mk('Jump', DUR_JUMP, jump),
    Roll: mk('Roll', DUR_ROLL, roll, 0.008),
    DodgeLeft: mkDodge('DodgeLeft', 1),
    DodgeRight: mkDodge('DodgeRight', -1),
    Hit: mk('Hit', DUR_HIT, hit),
    Death: mk('Death', DUR_DEATH, death),
    PickUp: mk('PickUp', DUR_PICKUP, pickUp),
    Sit: mk('Sit', DUR_SIT, sit),
    // userData.seat: onde fica o assento, em metros, a partir da posição do personagem: altura, distância do quadril para trás
    // e até onde a borda da frente chega sem encostar nas canelas (edge, também para trás)
    SitChair: () => {
      const c = mk('SitChair', DUR_CHAIR, sitChair)(), at = c.tracks.find((t) => t.name === 'Quadril.position').values, n = at.length;
      c.userData.seat = { height: at[n - 2] - Math.floor(m.pd / 2) * S, back: -at[n - 1], edge: (Math.floor(m.pd / 2) + 1.5) * S };
      return c;
    },
    Prone: mk('Prone', DUR_PRONE, prone()),
    ProneWalk: () => clip('ProneWalk', DUR_CRAWL, buildLoop(crawl()), true),
  };
  proneFor.set(clips, (final, walk, wrist) => {
    const keys = walk ? crawl(final) : prone(final);
    if (wrist) for (const k of keys) if (walk || k.t > 0) Object.assign(k.pose, wrist(k.pose));
    if (!wrist) for (const k of keys) k.bare = true;   // arma de fogo: o ângulo dela só entra depois, e aí ela mede o próprio chão
    return walk ? clip('ProneWalk', DUR_CRAWL, buildLoop(keys), true) : clip('Prone', DUR_PRONE, build(keys), false);
  });
  return clips;
}
registerClips(actionClips, { name: 'actions', priority: 10 });

// ======================================================================================
// gestos em pé: pés parados, quadril na altura de sempre. Coreografia para a mão direita (gestures.js explica as
// coordenadas e o que muda com armas nas mãos).
// ======================================================================================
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
    }, { shift: (L, f, held) => (held.gun ? 0 : -8) * Math.sin(Math.min(1, f * 1.6) * Math.PI), loop: false });
  },
}), { name: 'jumpAir', priority: 10 });
