// animations/gestures.js — base dos gestos em pé (conversa, entrega, uso, trabalho): actions.js e work.js escrevem a
// coreografia; aqui ficam o solucionador de braço e as regras do que está nas mãos.
//
// Um gesto é uma função f(t) → { lead, other, w, body, sway, lunge, stance }:
//  - lead / other: onde fica a mão que conduz e a outra, no sistema do Quadril (o tronco pode inclinar sem levar a
//    mão junto) ou, com `torso: true`, no do Tronco. [x, y, z] em frações do comprimento do braço, a partir do ombro:
//    x para o MEIO do corpo, y para cima, z para a frente. Ausente = braço parado do Idle;
//  - w / wOther: 0 = braço do Idle, 1 = mão no alvo (entrada e saída dos gestos de uma vez só);
//  - body: ângulos do Tronco e da Cabeca, escritos para a mão direita conduzindo;
//  - sway / lunge: o quadril desliza para o lado / para a frente (voxels) com os pés plantados; stance: graus que as
//    pernas ficam abertas (uma à frente da outra).
// Um solucionador exato de dois ossos acha o Braco e o Antebraco no esqueleto real: a mão chega ao mesmo lugar em
// todas as alturas e larguras.
//
// O que está nas mãos manda (heldArms): com uma mão armada, a LIVRE conduz (o gesto é espelhado, se for a esquerda) e
// a outra fica na pose de segurar; com as duas ocupadas, ficam na arma e o gesto é só da cabeça e do tronco.

import * as THREE from 'three';
import { S, D2R } from '../common.js';
import { fistCenter } from '../weapons/registry.js';
import { heldArms } from './weapons.js';

const RATE = 30;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const gestureEuler = new THREE.Euler();
const quat = (r) => new THREE.Quaternion().setFromEuler(gestureEuler.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));
const degrees = (q) => { gestureEuler.setFromQuaternion(q); return [gestureEuler.x / D2R, gestureEuler.y / D2R, gestureEuler.z / D2R]; };

export const easeInOut = (u) => u * u * (3 - 2 * u);
const GESTURE_EASE = { linear: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), inOut: easeInOut };
/** Valor (número ou vetor) no tempo t de uma trilha [[t, valor, ease?], …]; `ease` é a curva que chega à chave. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  let i = 1;
  while (i < keys.length && t > keys[i][0]) i++;
  if (i === keys.length) return keys[i - 1][1];
  const [ta, a] = keys[i - 1], [tb, b, ease] = keys[i], u = (GESTURE_EASE[ease] || easeInOut)((t - ta) / (tb - ta));
  return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * u) : a + (b - a) * u;
}
/** Pulso suave e periódico (f em 0..1) com pico 1 em `center` e largura total `width`. */
export function pulse(f, center, width) {
  const d = Math.abs(((f - center) % 1 + 1.5) % 1 - 0.5) / (width / 2);
  return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d);
}

/** Braço de um lado: solve(alvo no sistema do tronco) → rotações do Braco e do Antebraco. */
function armSolver(root, side) {
  const arm = root.getObjectByName('Braco' + side), fore = root.getObjectByName('Antebraco' + side);
  const shoulder = arm.position.clone().divideScalar(S), elbow = fore.position.clone().divideScalar(S), fist = fistCenter(fore).divideScalar(S);
  const out = side === 'E' ? 1 : -1, len = elbow.length() + fist.length();
  const xAxis = V(1, 0, 0), M = new THREE.Matrix4();
  const reach = (bend) => fist.clone().applyAxisAngle(xAxis, bend).add(elbow);
  const frame = (dir, hinge) => {
    const a = dir.clone().normalize(), b = hinge.clone().addScaledVector(a, -hinge.dot(a)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(a, b, V().crossVectors(a, b)));
  };
  return {
    shoulder, len, out,
    solve(target) {
      const w = target.clone().sub(shoulder);
      const d = Math.min(w.length(), len * 0.985);   // o braço nunca trava esticado
      let lo = -150 * D2R, hi = 0;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (reach(mid).length() > d) hi = mid; else lo = mid; }
      const bend = (lo + hi) / 2;
      // o cotovelo fica atrás do corpo com a mão baixa, e para baixo e para fora com ela à frente ou erguida
      const low = easeInOut(Math.min(1, Math.max(0, 0.2 - w.y / w.length())));
      const across = Math.min(1, Math.max(0, -out * w.x / len) * 2.5);   // mão cruzando para o meio: o cotovelo abre e livra o tronco
      const pole = V(out * (0.5 - 0.15 * low + 0.6 * across), -0.9 + 0.45 * low, -0.25 - 0.75 * low);
      const q = frame(w, V().crossVectors(w, pole)).multiply(frame(reach(bend), xAxis).invert());
      return { arm: q, fore: new THREE.Quaternion().setFromAxisAngle(xAxis, bend) };
    },
  };
}

/**
 * Prepara os gestos de um personagem. Chame dentro de um clipe adiado (`Nome: () => gestureKit(ctx).once(…)`): a pose
 * das mãos armadas só existe depois que todas as fábricas rodaram.
 * @param {import('./base.js').ClipContext} ctx
 */
export function gestureKit(ctx) {
  if (!kits.has(ctx)) kits.set(ctx, createKit(ctx));
  return kits.get(ctx);
}
/** @type {WeakMap<object, ReturnType<typeof createKit>>} */
const kits = new WeakMap();

function createKit(ctx) {
  const { root, m, wings, tail, isFairy, clip } = ctx;
  const held = heldArms(ctx);
  const armed = { D: !!(held && held.hold.D), E: !!(held && held.hold.E) };
  const headOnly = !!held && (held.both || held.bow || (armed.D && armed.E));
  const leadSide = armed.D && !armed.E ? 'E' : 'D', otherSide = leadSide === 'D' ? 'E' : 'D', k = leadSide === 'D' ? 1 : -1;
  const arms = { D: armSolver(root, 'D'), E: armSolver(root, 'E') };
  const L = arms.D.len;
  // frente do tronco (roupa e busto): as mãos passam por fora dela
  let front = 0;
  for (const o of /** @type {any[]} */ (root.getObjectByName('Tronco').children)) if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); front = Math.max(front, o.geometry.boundingBox.max.z / S); }
  const idleArm = (side) => ({ ['Braco' + side]: [0, 0, side === 'D' ? -3 : 3], ['Antebraco' + side]: [-8, 0, 0] });

  function pose(t, phase, g) {
    const body = g.body || {}, p = { Tronco: [0, 0, 0], Cabeca: [0, 0, 0], Capa: [3, 0, 0], ...idleArm('D'), ...idleArm('E'), ...wings(phase, isFairy), ...tail(phase) };
    for (const [n, r] of Object.entries(body)) p[n] = [(p[n] || [0])[0] + r[0], k * (r[1] || 0), k * (r[2] || 0)];
    const add = (n, r) => { p[n] = p[n].map((v, i) => v + r[i]); };
    if (held) for (const [n, r] of Object.entries(held.holdBody)) add(n, r);
    // quadril com os pés plantados: as pernas giram ao contrário
    // (com saia, a abertura é a que cabe nela)
    const room = ctx.stride(45), st = Math.min(g.stance || 0, room * 0.6), most = Math.sin((room - st) * D2R) * m.leg;
    const sx = k * (g.sway || 0), sz = Math.max(-most, Math.min(most, g.lunge || 0)), rx = Math.asin(sz / m.leg) / D2R, rz = -Math.asin(sx / m.leg) / D2R;
    p.PernaD = [rx + st, 0, rz]; p.PernaE = [rx - st, 0, rz];
    const drop = (1 - Math.cos((Math.abs(st) + Math.abs(rx)) * D2R) * Math.cos(rz * D2R)) * m.leg * S;
    if (held) for (const angles of Object.values(held.hold)) for (const [n, r] of Object.entries(angles)) p[n] = r.slice();
    if (!headOnly) {
      const torso = quat(p.Tronco).invert();
      for (const [side, at, weight] of [[leadSide, g.lead, g.w ?? 1], [otherSide, g.other, g.wOther ?? g.w ?? 1]]) {
        if (!at || armed[side] || weight <= 0) continue;
        const a = arms[side], target = V(-a.out * at[0] * a.len, at[1] * a.len, at[2] * a.len).add(a.shoulder);
        // à frente do tronco, a mão e o antebraço passam por fora da roupa (a folga some aos poucos para os lados)
        const inside = easeInOut(Math.min(1, Math.max(0, (m.tw / 2 + 4 - Math.abs(target.x)) / 4)));
        if (target.y < m.torso) target.z += Math.max(0, front + 4.5 - target.z) * inside;
        if (!g.torso) target.applyQuaternion(torso);
        const r = a.solve(target);
        for (const [n, q] of [['Braco' + side, r.arm], ['Antebraco' + side, r.fore]]) p[n] = degrees(weight < 1 ? quat(p[n]).slerp(q, weight) : q);
      }
    }
    return { t, x: sx * S, y: -drop, z: sz * S, p };
  }
  function make(name, dur, fn, loop) {
    const at = (t) => pose(t, t / dur, fn(loop && t >= dur ? 0 : t));   // laço: a última chave é a primeira
    if (held) return held.sample(name, dur, at, loop);
    const n = Math.round(dur * RATE);
    return clip(name, dur, Array.from({ length: n + 1 }, (_, i) => at(i / n * dur)), loop);
  }
  return {
    headOnly, front: front / L,
    /** Clipe de uma vez só: começa e termina no Idle (`f(0)` e `f(dur)` devem ter w = 0 e corpo neutro). */
    once: (name, dur, fn) => make(name, dur, fn, false),
    /** Clipe em laço: f recebe a fração 0..1. */
    loop: (name, dur, fn) => make(name, dur, (t) => fn(t / dur), true),
  };
}
