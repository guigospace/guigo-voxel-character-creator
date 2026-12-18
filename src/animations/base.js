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
import { limitLegs, skirtInfo } from '../skirt.js';

const CLIP_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
/** Ossos que a fábrica pode animar (existem conforme o personagem: Capa, Asa*, Rabo e Arma* são opcionais). */
const ALL_BONES = [...CLIP_BONES, 'ArmaD', 'ArmaE'];

/**
 * Contexto recebido por toda fábrica de clipes (e pela condição `when`), uma vez por personagem criado.
 *
 * Convenções de rotação (graus, Euler XYZ local de cada osso): X negativo leva braços e pernas para a
 * frente; o tronco inclina para a frente com X positivo; braço direito para fora = Z negativo.
 *
 * @typedef {object} ClipContext
 * @property {THREE.Object3D} root Grupo do personagem (a raiz; os ossos são filhos dele, procure com `root.getObjectByName`).
 * @property {object} m Medidas do corpo em voxels (ex.: `m.leg` = comprimento da perna; 1 voxel = 0,025 m). Mesmo objeto de `character.measurements`.
 * @property {object} cfg Configuração normalizada do personagem (raça, corpo, armas, asas…). Só leitura.
 * @property {(boneName: string) => boolean} has Diz se o osso existe neste personagem (ex.: `has('AsaD')`, `has('Capa')`, `has('ArmaD')`).
 * @property {string[]} bones Nomes dos ossos animáveis que existem neste personagem (Quadril, Tronco, Cabeca, BracoD/E, AntebracoD/E, PernaD/E e, se houver, Capa, AsaD/E, Rabo, ArmaD/E).
 * @property {number} baseY Altura do Quadril em repouso, em metros (`m.leg * 0.025`). A trilha `Quadril.position` do clipe é `baseY + y`.
 * @property {ClipBuilder} clip Monta um `THREE.AnimationClip` a partir de chaves (veja `ClipKey`). Ossos que existem e não aparecem nas chaves ficam em repouso (rotação 0).
 * @property {(t: number, fast?: boolean) => Record<string, number[]>} wings Pose de bater de asas (`AsaD`/`AsaE`) na fase `t` (0..1); `fast` bate rápido (fadas). Inclua com `...wings(f)` em `p`.
 * @property {(t: number, f?: number) => Record<string, number[]>} tail Pose de balanço do rabo na fase `t` (0..1) com frequência `f`. Inclua com `...tail(f)` em `p`.
 * @property {boolean} isFairy Verdadeiro se as asas são de fada (batem rápido).
 * @property {import('../skirt.js').SkirtInfo | null} skirt Saia (comprimento, forma e `limits`), ou null. As pernas de
 *   todos os clipes são limitadas depois ao que cabe na saia (limitLegs): a fábrica pode usar `skirt.limits` para
 *   já nascer com o passo certo, como Walk e Run.
 * @property {(deg: number) => number} stride Balanço de pernas (graus) que cabe na saia: `stride(28)` é 28 sem saia,
 *   ou o menor entre 28 e os limites para a frente e para trás.
 */

/**
 * Chave de animação passada a `ctx.clip`.
 * @typedef {object} ClipKey
 * @property {number} t Tempo da chave em segundos (crescente, de 0 até a duração).
 * @property {number} [x] Deslocamento lateral do Quadril em metros (somado a 0).
 * @property {number} [y] Deslocamento vertical do Quadril em metros (somado a `baseY`; negativo agacha).
 * @property {number} [z] Deslocamento do Quadril para a frente em metros.
 * @property {Record<string, number[]>} p Pose: `{ Osso: [rx, ry, rz] }` em graus (Euler XYZ local). Ossos omitidos voltam a [0, 0, 0] nesta chave.
 * @property {'linear' | 'in' | 'out' | 'inOut'} [ease] Curva do trecho que chega a esta chave (opcional; padrão: linear, como antes). 'in' acelera, 'out' desacelera, 'inOut' as duas; o trecho ganha chaves intermediárias (30 por segundo).
 */

/**
 * `ctx.clip(nome, duração, chaves, repete = true)`: `repete = false` marca um clipe de uma vez só
 * (`clip.userData.loop === false`: o jogo deve usar `LoopOnce` + `clampWhenFinished`).
 * @callback ClipBuilder
 * @param {string} name
 * @param {number} duration segundos
 * @param {ClipKey[]} keys
 * @param {boolean} [loop]
 * @returns {THREE.AnimationClip}
 */

/** @typedef {(ctx: ClipContext) => Record<string, THREE.AnimationClip>} ClipFactory */

/** Curvas de `ClipKey.ease` (u ∈ [0, 1] → [0, 1]). */
const EASINGS = { linear: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), inOut: (u) => u * u * (3 - 2 * u) };
const EASE_RATE = 30;   // quadros intermediários por segundo num trecho suavizado
/**
 * Suavização opcional por chave: o trecho que CHEGA a uma chave com `ease` ('in' | 'out' | 'inOut') ganha chaves
 * intermediárias (EASE_RATE por segundo) com os ângulos (graus, Euler) e o quadril seguindo a curva. Chaves sem
 * `ease` (ou 'linear') ficam como estão: o three.js interpola linearmente entre elas, como antes.
 * @param {ClipKey[]} keys
 * @returns {ClipKey[]}
 */
function easeKeys(keys) {
  const out = [keys[0]];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i], f = EASINGS[b.ease || 'linear'] || EASINGS.linear;
    const n = b.ease && b.ease !== 'linear' ? Math.max(1, Math.ceil((b.t - a.t) * EASE_RATE)) : 1;
    for (let j = 1; j < n; j++) {
      const u = f(j / n), p = {};
      for (const name of new Set([...Object.keys(a.p), ...Object.keys(b.p)])) {
        const ra = a.p[name] || [0, 0, 0], rb = b.p[name] || [0, 0, 0];
        p[name] = ra.map((v, k) => v + (rb[k] - v) * u);
      }
      const L = (c) => (a[c] || 0) + ((b[c] || 0) - (a[c] || 0)) * u;
      out.push({ t: a.t + (b.t - a.t) * j / n, x: L('x'), y: L('y'), z: L('z'), p });
    }
    out.push(b);
  }
  return out;
}

/**
 * @typedef {object} ClipFactoryOptions
 * @property {string} [name] Nome da fábrica (identifica-a em `unregisterClips`/`listClipFactories`; registrar o mesmo nome de novo a substitui). Padrão: `factory-N`.
 * @property {(ctx: ClipContext) => boolean} [when] Condição: a fábrica só vale para o personagem quando devolve verdadeiro (ex.: `ctx.has('AsaD')`). Padrão: sempre.
 * @property {number} [priority] Quem vence quando duas fábricas devolvem o mesmo clipe: a de maior prioridade. Padrão 0. Pacote: base 0, ações 10, armas 100. Empate: vence a registrada por último, com aviso no console.
 */

/**
 * @typedef {object} ClipFactoryInfo
 * @property {string} name
 * @property {number} priority
 * @property {boolean} conditional Tem `when`.
 */

/** @type {{ name: string, factory: ClipFactory, when: ((ctx: ClipContext) => boolean) | null, priority: number, order: number }[]} */
const FACTORIES = [];
let registrationOrder = 0;
const warnedTies = new Set();

/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado (e em `equipWeapons`).
 * Sem opções, comporta-se como antes: vale para todos e o último registrado vence um nome repetido.
 * @param {ClipFactory} factory
 * @param {ClipFactoryOptions} [options]
 */
export function registerClips(factory, { name, when, priority = 0 } = {}) {
  if (typeof factory !== 'function') throw new TypeError('registerClips: a fábrica deve ser uma função');
  const order = registrationOrder++;
  name = name ?? `factory-${order}`;
  const entry = { name, factory, when: when || null, priority, order };
  const i = FACTORIES.findIndex((f) => f.name === name);
  if (i >= 0) FACTORIES.splice(i, 1);          // mesmo nome: substitui (útil em recarga a quente)
  FACTORIES.push(entry);
  FACTORIES.sort((a, b) => a.priority - b.priority || a.order - b.order);
}

/**
 * Remove uma fábrica registrada. Os personagens já criados não mudam (use `character.removeClip`).
 * @param {string} name
 * @returns {boolean} se havia uma fábrica com esse nome
 */
export function unregisterClips(name) {
  const i = FACTORIES.findIndex((f) => f.name === name);
  if (i < 0) return false;
  FACTORIES.splice(i, 1);
  return true;
}

/**
 * Lista as fábricas registradas, da menor para a maior prioridade (a última vence).
 * @returns {ClipFactoryInfo[]}
 */
export function listClipFactories() {
  return FACTORIES.map((f) => ({ name: f.name, priority: f.priority, conditional: !!f.when }));
}

/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} root grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 * @returns {Record<string, THREE.AnimationClip>}
 */
export function createClips(root, m, cfg = {}) {
  const has = (n) => !!root.getObjectByName(n);
  const baseY = m.leg * S;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  // chaves: [{ t, x?, y?, z? (deslocamento do quadril em metros), p: { Osso: [rx, ry, rz] graus } }]
  // loop: false = toca uma vez (o jogo deve usar LoopOnce + clampWhenFinished); fica em clip.userData.loop
  function clip(name, dur, keys, loop = true) {
    if (keys.some((k) => k.ease && k.ease !== 'linear')) keys = easeKeys(keys);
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
    const c = new THREE.AnimationClip(name, dur, tracks);
    c.userData = { loop };
    return c;
  }
  const wings = (t, fast) => { const a = Math.sin(t * Math.PI * 2 * (fast ? 4 : 1.5)) * (fast ? 28 : 18); return { AsaD: [0, -12 - a, 0], AsaE: [0, 12 + a, 0] }; };
  const tail = (t, f = 1) => ({ Rabo: [8 * Math.sin(t * Math.PI * 2 * f) + 5, 15 * Math.sin(t * Math.PI * 2 * f + 1), 0] });
  const isFairy = has('AsaD') && root.getObjectByName('AsaD').children[0]?.geometry.groups.length > 1;
  const bones = ALL_BONES.filter(has);
  const skirt = skirtInfo(root);
  const lim = skirt && skirt.limits;
  const stride = (deg) => (lim ? Math.min(deg, lim.forward, lim.back) : deg);
  const ctx = { root, m, cfg, has, bones, baseY, clip, wings, tail, isFairy, skirt, stride };
  const out = {}, owner = {};
  for (const f of FACTORIES) {
    if (f.when && !f.when(ctx)) continue;
    const made = f.factory(ctx) || {};
    for (const [n, c] of Object.entries(made)) {
      const prev = owner[n];
      if (prev && prev.priority === f.priority && prev.name !== f.name) {
        const key = `${n}|${prev.name}|${f.name}`;
        if (!warnedTies.has(key)) { warnedTies.add(key); console.warn(`[clips] "${n}" registrado por "${prev.name}" e "${f.name}" com a mesma prioridade (${f.priority}); vence "${f.name}", o último. Dê prioridades diferentes.`); }
      }
      out[n] = c; owner[n] = f;
    }
  }
  if (skirt) for (const c of Object.values(out)) limitLegs(c, root);   // pernas dentro da saia
  return out;
}

// ---------------- clipes básicos ----------------
registerClips(({ clip, wings, tail, isFairy, stride }) => {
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
  function step(dur, leg, arm, fore, rise, lean, cape, n = 8) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, ph = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI * 2));
      out.push({ t: f * dur, y: rise * up, p: {
        PernaD: [-leg * ph, 0, 0], PernaE: [leg * ph, 0, 0], BracoD: [arm * ph, 0, -4], BracoE: [-arm * ph, 0, 4],
        AntebracoD: [-fore, 0, 0], AntebracoE: [-fore, 0, 0], Tronco: [lean, 3 * ph, 0], Cabeca: [-lean * 0.5, -3 * ph, 0],
        Capa: [cape + 4 * up, 0, 3 * ph], ...wings(f, isFairy), ...tail(f, 1) } });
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
    // com saia, o passo é o que cabe nela (vestido longo: passo curto)
    // (o sobe e desce do corpo acompanha o tamanho do passo)
    Walk: clip('Walk', 1, step(1, stride(28), 17, 12, 0.02 * stride(28) / 28, 0, 14)),
    Run: clip('Run', 0.66, step(0.66, stride(45), 40, 70, 0.035 * stride(45) / 45, 10, 34)),
    Attack: clip('Attack', 0.92, atk, false),
  };
}, { name: 'base', priority: 0 });
