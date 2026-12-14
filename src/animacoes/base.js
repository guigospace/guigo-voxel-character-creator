// animacoes/base.js — construção de clipes, registro de animações e os clipes básicos
// (mesmos nomes da aventureira: Idle, Walk, Run, Attack).
//
// Convenções de rotação (graus, Euler XYZ local de cada osso):
//  - X negativo leva pernas e braços para a frente; o tronco inclina para a frente com X positivo;
//  - braço direito para fora = Z negativo.
//
// Outros módulos acrescentam clipes com registrarClipes(fabrica): a fábrica recebe o contexto
// (veja criarClipes) e devolve { Nome: AnimationClip, ... }. Um clipe com o mesmo nome substitui o anterior.

import * as THREE from 'three';
import { S } from '../comum.js';

const OSSOS = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
const REGISTRO = [];

/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado.
 * @param {(ctx: object) => Record<string, THREE.AnimationClip>} fabrica
 */
export function registrarClipes(fabrica) { REGISTRO.push(fabrica); }

/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} raiz grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 */
export function criarClipes(raiz, m, cfg = {}) {
  const tem = (n) => !!raiz.getObjectByName(n);
  const baseY = m.perna * S;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  // chaves: [{ t, x?, y?, z? (deslocamento do quadril em metros), p: { Osso: [rx, ry, rz] graus } }]
  // loop: false = toca uma vez (o jogo deve usar LoopOnce + clampWhenFinished); fica em clip.userData.loop
  function clipe(nome, dur, chaves, loop = true) {
    const nos = new Set(); chaves.forEach(k => Object.keys(k.p).forEach(n => nos.add(n)));
    OSSOS.forEach(n => nos.add(n));
    const tracks = [];
    for (const n of nos) {
      if (!tem(n)) continue;
      const t = [], v = [];
      for (const k of chaves) {
        const r = k.p[n] || [0, 0, 0];
        e.set(THREE.MathUtils.degToRad(r[0]), THREE.MathUtils.degToRad(r[1]), THREE.MathUtils.degToRad(r[2]));
        q.setFromEuler(e); t.push(k.t); v.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', t, v));
    }
    tracks.push(new THREE.VectorKeyframeTrack('Quadril.position', chaves.map(k => k.t), chaves.flatMap(k => [k.x || 0, baseY + (k.y || 0), k.z || 0])));
    const c = new THREE.AnimationClip(nome, dur, tracks);
    c.userData = { loop };
    return c;
  }
  const asas = (t, rapido) => { const a = Math.sin(t * Math.PI * 2 * (rapido ? 4 : 1.5)) * (rapido ? 28 : 18); return { AsaD: [0, -12 - a, 0], AsaE: [0, 12 + a, 0] }; };
  const rabo = (t, f = 1) => ({ Rabo: [8 * Math.sin(t * Math.PI * 2 * f) + 5, 15 * Math.sin(t * Math.PI * 2 * f + 1), 0] });
  const fada = tem('AsaD') && raiz.getObjectByName('AsaD').children[0]?.geometry.groups.length > 1;
  const ctx = { raiz, m, cfg, tem, baseY, clipe, asas, rabo, fada };
  const out = {};
  for (const f of REGISTRO) Object.assign(out, f(ctx));
  return out;
}

// ---------------- clipes básicos ----------------
registrarClipes(({ clipe, asas, rabo, fada }) => {
  // Parado
  const idle = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 * 2, b = Math.sin(i / 8 * Math.PI * 2);
    idle.push({ t, y: -0.006 * (1 - Math.cos(i / 8 * Math.PI * 2)) / 2, p: {
      Tronco: [1.5 * (1 - Math.cos(i / 8 * Math.PI * 2)) / 2, 0, 0], Cabeca: [-1.5 * b, 0, 0],
      BracoD: [-2 * b, 0, -3], BracoE: [2 * b, 0, 3], AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0], Capa: [3 + 2 * b, 0, 0],
      ...asas(t / 2, fada), ...rabo(t / 2) } });
  }
  // Andar e correr
  function passo(dur, perna, braco, ante, sobe, incl, capa, n = 8) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, ph = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI * 2));
      out.push({ t: f * dur, y: sobe * up, p: {
        PernaD: [-perna * ph, 0, 0], PernaE: [perna * ph, 0, 0], BracoD: [braco * ph, 0, -4], BracoE: [-braco * ph, 0, 4],
        AntebracoD: [-ante, 0, 0], AntebracoE: [-ante, 0, 0], Tronco: [incl, 3 * ph, 0], Cabeca: [-incl * 0.5, -3 * ph, 0],
        Capa: [capa + 4 * up, 0, 3 * ph], ...asas(f, fada), ...rabo(f, 1) } });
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
    Idle: clipe('Idle', 2, idle),
    Walk: clipe('Walk', 1, passo(1, 28, 17, 12, 0.02, 0, 14)),
    Run: clipe('Run', 0.66, passo(0.66, 45, 40, 70, 0.035, 10, 34)),
    Attack: clipe('Attack', 0.92, atk, false),
  };
});
