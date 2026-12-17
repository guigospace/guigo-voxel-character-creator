// animations/base.js — construção de clipes, registro de animações e os clipes básicos
// (mesmos nomes da aventureira: Idle, Walk, Run, Attack).
//
// Convenções de rotação (graus, Euler XYZ local de cada osso):
//  - X negativo leva pernas e braços para a frente; o tronco inclina para a frente com X positivo;
//  - braço direito para fora = Z negativo.
//
// Outros módulos acrescentam clipes com registerClips(fabrica): a fábrica recebe o contexto
// (veja createClips) e devolve { Nome: AnimationClip, ... }. Um clipe com o mesmo nome substitui o anterior.

import * as THREE from 'three';
import { S } from '../common.js';

const CLIP_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
const FACTORIES = [];

/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado.
 * @param {(ctx: object) => Record<string, THREE.AnimationClip>} factory
 */
export function registerClips(factory) { FACTORIES.push(factory); }

/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} root grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 */
export function createClips(root, m, cfg = {}) {
  const has = (n) => !!root.getObjectByName(n);
  const baseY = m.leg * S;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  // chaves: [{ t, x?, y?, z? (deslocamento do quadril em metros), p: { Osso: [rx, ry, rz] graus } }]
  // loop: false = toca uma vez (o jogo deve usar LoopOnce + clampWhenFinished); fica em clip.userData.loop
  function clip(nome, dur, keys, loop = true) {
    const nodes = new Set(); keys.forEach(k => Object.keys(k.p).forEach(n => nodes.add(n)));
    CLIP_BONES.forEach(n => nodes.add(n));
    const tracks = [];
    for (const n of nodes) {
      if (!has(n)) continue;
      const t = [], v = [];
      for (const k of keys) {
        const r = k.p[n] || [0, 0, 0];
        e.set(THREE.MathUtils.degToRad(r[0]), THREE.MathUtils.degToRad(r[1]), THREE.MathUtils.degToRad(r[2]));
        q.setFromEuler(e); t.push(k.t); v.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', t, v));
    }
    tracks.push(new THREE.VectorKeyframeTrack('Quadril.position', keys.map(k => k.t), keys.flatMap(k => [k.x || 0, baseY + (k.y || 0), k.z || 0])));
    const c = new THREE.AnimationClip(nome, dur, tracks);
    c.userData = { loop };
    return c;
  }
  const wings = (t, fast) => { const a = Math.sin(t * Math.PI * 2 * (fast ? 4 : 1.5)) * (fast ? 28 : 18); return { AsaD: [0, -12 - a, 0], AsaE: [0, 12 + a, 0] }; };
  const tail = (t, f = 1) => ({ Rabo: [8 * Math.sin(t * Math.PI * 2 * f) + 5, 15 * Math.sin(t * Math.PI * 2 * f + 1), 0] });
  const isFairy = has('AsaD') && root.getObjectByName('AsaD').children[0]?.geometry.groups.length > 1;
  const ctx = { root, m, cfg, has, baseY, clip, wings, tail, isFairy };
  const out = {};
  for (const f of FACTORIES) Object.assign(out, f(ctx));
  return out;
}

// ---------------- clipes básicos ----------------
registerClips(({ clip, wings, tail, isFairy }) => {
  // Parado
  const idle = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 * 2, b = Math.sin(i / 8 * Math.PI * 2);
    idle.push({ t, y: -0.006 * (1 - Math.cos(i / 8 * Math.PI * 2)) / 2, p: {
      Tronco: [1.5 * (1 - Math.cos(i / 8 * Math.PI * 2)) / 2, 0, 0], Cabeca: [-1.5 * b, 0, 0],
      BracoD: [-2 * b, 0, -3], BracoE: [2 * b, 0, 3], AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0], Capa: [3 + 2 * b, 0, 0],
      ...wings(t / 2, isFairy), ...tail(t / 2) } });
  }
  // Andar e correr
  function step(dur, leg, arm, fore, rise, lean, capa, n = 8) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, ph = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI * 2));
      out.push({ t: f * dur, y: rise * up, p: {
        PernaD: [-leg * ph, 0, 0], PernaE: [leg * ph, 0, 0], BracoD: [arm * ph, 0, -4], BracoE: [-arm * ph, 0, 4],
        AntebracoD: [-fore, 0, 0], AntebracoE: [-fore, 0, 0], Tronco: [lean, 3 * ph, 0], Cabeca: [-lean * 0.5, -3 * ph, 0],
        Capa: [capa + 4 * up, 0, 3 * ph], ...wings(f, isFairy), ...tail(f, 1) } });
    }
    return out;
  }
  // Atacar
  const atk = [
    { t: 0, p: { AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0] } },
    { t: 0.25, p: { BracoD: [-140, 0, -35], AntebracoD: [-15, 0, 0], AntebracoE: [-20, 0, 0], Tronco: [-4, 14, 0], Cabeca: [0, -8, 0], Capa: [6, 0, 0] } },
    { t: 0.42, y: -0.02, p: { BracoD: [-45, 0, 0], AntebracoD: [-5, 0, 0], AntebracoE: [-20, 0, 0], Tronco: [8, -14, 0], PernaD: [-18, 0, 0], PernaE: [10, 0, 0], Capa: [16, 0, 0] } },
    { t: 0.58, y: -0.015, p: { BracoD: [-35, 0, 0], AntebracoD: [-10, 0, 0], AntebracoE: [-15, 0, 0], Tronco: [6, -10, 0], PernaD: [-15, 0, 0], PernaE: [8, 0, 0], Capa: [12, 0, 0] } },
    { t: 0.92, p: { AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0] } },
  ];
  return {
    Idle: clip('Idle', 2, idle),
    Walk: clip('Walk', 1, step(1, 28, 17, 12, 0.02, 0, 14)),
    Run: clip('Run', 0.66, step(0.66, 45, 40, 70, 0.035, 10, 34)),
    Attack: clip('Attack', 0.92, atk, false),
  };
});
