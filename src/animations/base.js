// animations/base.js — registro das animações do humanoide e os clipes básicos
// (mesmos nomes da aventureira: Idle, Walk, Run, Attack).
//
// A construção de clipes (chaves, suavização) e o registro de fábricas (nome, condição, prioridade) vêm do rig
// (guigo-voxel-rig: clipBuilder, createClipRegistry); aqui fica o que é do esqueleto humanoide: os ossos, o
// contexto que as fábricas recebem (asas, rabo, saia) e o limite das pernas na saia.
//
// Convenções de rotação (graus, Euler XYZ local de cada osso):
//  - X negativo leva pernas e braços para a frente; o tronco inclina para a frente com X positivo;
//  - braço direito para fora = Z negativo.
//
// Outros módulos acrescentam clipes com registerClips(fabrica): a fábrica recebe o contexto
// (veja createClips) e devolve { Nome: AnimationClip, ... }. Um clipe com o mesmo nome substitui o anterior.

import * as THREE from 'three';
import { clipBuilder, createClipRegistry } from 'guigo-voxel-rig/animations';
import { lazyClip } from 'guigo-voxel-rig/lazyClips';
import { S } from '../common.js';
import { limitLegs, limitLegQuaternion, skirtInfo } from '../skirt.js';
import { heldArms } from './held.js';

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
 * Chave de animação passada a `ctx.clip` (no humanoide, o osso raiz é o Quadril).
 * @typedef {import('guigo-voxel-rig').ClipKey} ClipKey
 */

/**
 * `ctx.clip(nome, duração, chaves, repete = true)`: `repete = false` marca um clipe de uma vez só
 * (`clip.userData.loop === false`: o jogo deve usar `LoopOnce` + `clampWhenFinished`).
 * @typedef {import('guigo-voxel-rig').ClipBuilder} ClipBuilder
 */

/**
 * Fábrica de clipes. Devolva uma função no lugar do clipe (`Nome: () => clip(…)`) para ele só ser criado no primeiro uso.
 * @typedef {(ctx: ClipContext) => Record<string, THREE.AnimationClip | import('guigo-voxel-rig').LazyClip>} ClipFactory
 */

/**
 * @typedef {object} ClipFactoryOptions
 * @property {string} [name] Nome da fábrica (identifica-a em `unregisterClips`/`listClipFactories`; registrar o mesmo nome de novo a substitui). Padrão: `factory-N`.
 * @property {(ctx: ClipContext) => boolean} [when] Condição: a fábrica só vale para o personagem quando devolve verdadeiro (ex.: `ctx.has('AsaD')`). Padrão: sempre.
 * @property {number} [priority] Quem vence quando duas fábricas devolvem o mesmo clipe: a de maior prioridade. Padrão 0. Pacote: base 0, ações 10, armas 100. Empate: vence a registrada por último, com aviso no console.
 */

/** @typedef {import('guigo-voxel-rig').ClipFactoryInfo} ClipFactoryInfo */

/**
 * Contexto das fábricas humanoides (uma vez por personagem criado).
 * @param {THREE.Object3D} root
 * @param {object} m
 * @param {object} cfg
 * @returns {ClipContext}
 */
function humanoidClipContext(root, m, cfg) {
  const has = (n) => !!root.getObjectByName(n);
  const baseY = m.leg * S;
  // chaves: [{ t, x?, y?, z? (deslocamento do quadril em metros), p: { Osso: [rx, ry, rz] graus } }]
  // loop: false = toca uma vez (o jogo deve usar LoopOnce + clampWhenFinished); fica em clip.userData.loop
  const clip = clipBuilder({ has, tracked: CLIP_BONES, rootBone: 'Quadril', rootPosition: [0, baseY, 0] });
  const wings = (t, fast) => { const a = Math.sin(t * Math.PI * 2 * (fast ? 4 : 1.5)) * (fast ? 28 : 18); return { AsaD: [0, -12 - a, 0], AsaE: [0, 12 + a, 0] }; };
  const tail = (t, f = 1) => ({ Rabo: [8 * Math.sin(t * Math.PI * 2 * f) + 5, 15 * Math.sin(t * Math.PI * 2 * f + 1), 0] });
  const isFairy = has('AsaD') && /** @type {any} */ (root.getObjectByName('AsaD').children[0])?.geometry.groups.length > 1;
  const bones = ALL_BONES.filter(has);
  const skirt = skirtInfo(root);
  const lim = skirt && skirt.limits;
  const stride = (deg) => (lim ? Math.min(deg, lim.forward, lim.back) : deg);
  return { root, m, cfg, has, bones, baseY, clip, wings, tail, isFairy, skirt, stride };
}

/** Registro das fábricas de clipes do humanoide. */
const HUMANOID_CLIPS = createClipRegistry({
  context: humanoidClipContext,
  finish: (out, ctx) => { if (ctx.skirt) for (const c of Object.values(out)) limitLegs(c, ctx.root); },   // pernas dentro da saia
});

/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado (e em `equipWeapons`).
 * Sem opções, comporta-se como antes: vale para todos e o último registrado vence um nome repetido.
 * @param {ClipFactory} factory
 * @param {ClipFactoryOptions} [options]
 */
export function registerClips(factory, options) { HUMANOID_CLIPS.register(factory, options); }

/**
 * Remove uma fábrica registrada. Os personagens já criados não mudam (use `character.removeClip`).
 * @param {string} name
 * @returns {boolean} se havia uma fábrica com esse nome
 */
export function unregisterClips(name) { return HUMANOID_CLIPS.unregister(name); }

/**
 * Lista as fábricas registradas, da menor para a maior prioridade (a última vence).
 * @returns {ClipFactoryInfo[]}
 */
export function listClipFactories() { return HUMANOID_CLIPS.list(); }

/** Muda a cada registerClips / unregisterClips (entra na chave dos clipes no cache). */
export function clipsVersion() { return HUMANOID_CLIPS.version; }

/**
 * Chave de conteúdo dos clipes que NÃO medem o contorno do corpo, para `lazyClip(() => clip(…), () => bodyClipKey(ctx))`:
 * corpos com as mesmas medidas, ossos, asas, saia e armas dividem o clipe, seja qual for o cabelo ou a roupa. Um clipe
 * que lê mais que isto do personagem não pode usá-la (ou acrescenta o que lê: `bodyClipKey(ctx) + …`).
 * @param {ClipContext} ctx
 * @returns {string}
 */
export function bodyClipKey(ctx) {
  let k = BODY_KEYS.get(ctx);
  if (!k) {
    const { root, m, cfg, bones, isFairy, skirt } = ctx;
    const weapon = (w) => { const o = root.getObjectByName(w); const out = []; o?.traverse((x) => out.push(x.name, ...x.position.toArray(), ...x.quaternion.toArray(), ...x.scale.toArray())); return out; };
    k = JSON.stringify([m, bones, isFairy, skirt && [skirt.length, skirt.limits],
      bones.map((n) => root.getObjectByName(n)).map((o) => [...o.position.toArray(), o.userData.hand]),
      ['rightWeapon', 'leftWeapon', 'rightArchetype', 'leftArchetype'].map((f) => cfg[f] ?? null), weapon('ArmaD'), weapon('ArmaE')]);
    BODY_KEYS.set(ctx, k);
  }
  return k;
}
/** @type {WeakMap<object, string>} */
const BODY_KEYS = new WeakMap();

/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} root grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 * @returns {Record<string, THREE.AnimationClip>}
 */
export function createClips(root, m, cfg = {}) { return HUMANOID_CLIPS.create(root, m, cfg); }

// ---------------- clipes básicos ----------------
/** Marca o instante do contato (segundos) em `clip.userData.impact`. */
export const withImpact = (c, t) => { c.userData.impact = t; return c; };
registerClips((ctx) => {
  const { clip, wings, tail, isFairy, stride } = ctx;
  const lazy = (make) => lazyClip(make, () => bodyClipKey(ctx));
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
    Idle: lazy(() => clip('Idle', 2, idle)),
    // com saia, o passo é o que cabe nela (vestido longo: passo curto)
    // (o sobe e desce do corpo acompanha o tamanho do passo)
    Walk: lazy(() => clip('Walk', 1, step(1, stride(28), 17, 12, 0.02 * stride(28) / 28, 0, 14))),
    Run: lazy(() => clip('Run', 0.66, step(0.66, stride(45), 40, 70, 0.035 * stride(45) / 45, 10, 34))),
    Attack: lazy(() => withImpact(clip('Attack', 0.92, atk, false), 0.4)),
  };
}, { name: 'base', priority: 0 });

// ---------------- movimento: Crouch, CrouchWalk, Climb, Swim (adiados: só são criados quando usados) ----------------
const D2R = Math.PI / 180, TAU = Math.PI * 2;
/**
 * Medidor das pernas: `(pD, pE)` (graus) → altura (m) do Quadril acima da de repouso (negativa = desceu) em que a mais
 * baixa das duas toca o chão. Com saia, mede as pernas já limitadas ao que cabe nela (o clipe é limitado igual).
 */
export function legGround(ctx) {
  const lim = ctx.skirt && ctx.skirt.limits, e = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4();
  const legs = [['PernaD', -1], ['PernaE', 1]].map(([name, side]) => {
    const bone = ctx.root.getObjectByName(name), pts = new Map();
    bone.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) { const v = [pos.getX(i) + o.position.x, pos.getY(i) + o.position.y, pos.getZ(i) + o.position.z]; pts.set(v.join(), v); }
    });
    return { side, y: bone.position.y, pts: [...pts.values()] };
  });
  return (...angles) => {
    let min = Infinity;
    legs.forEach((leg, k) => {
      const r = angles[k];
      q.setFromEuler(e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));
      if (lim) limitLegQuaternion(q, leg.side, lim);
      const m = M.makeRotationFromQuaternion(q).elements;
      for (const [x, y, z] of leg.pts) { const h = leg.y + m[1] * x + m[5] * y + m[9] * z; if (h < min) min = h; }
    });
    return -min - ctx.baseY;
  };
}
/**
 * Clipe amostrado que respeita o que está nas mãos: `fn(f)` (f = 0..1) devolve a chave { x, y, z, p } de mãos vazias, e
 * `arms(lado, f, mãos)` os ângulos do braço armado (padrão: a pose de segurar com `shift(lado, f)` graus somados ao X).
 */
export function moveClip(ctx, name, dur, n, fn, { shift = () => 0, arms = null, loop = true, free = false } = {}) {
  const held = heldArms(ctx);
  if (!held) return ctx.clip(name, dur, Array.from({ length: n + 1 }, (_, i) => ({ t: i / n * dur, ...fn(i / n) })), loop);
  return held.sample(name, dur, (t) => {
    const f = t / dur, k = fn(f), p = { ...k.p };
    for (const [b, r] of Object.entries(held.holdBody)) p[b] = (p[b] || [0, 0, 0]).map((v, i) => v + r[i]);
    for (const L of Object.keys(held.hold)) {
      const own = arms && arms(L, f, held);
      for (const [b, r] of Object.entries(own || held.hold[L])) p[b] = !own && b.startsWith('Braco') ? [r[0] + shift(L, f), r[1], r[2]] : r.slice();
    }
    return { ...k, t, p, ...(free ? { sec: 0 } : {}) };
  }, loop);
}

registerClips((ctx) => {
  const { m, wings, tail, isFairy } = ctx;
  const LEAN = 34, HEAD = -28;
  let measured = null;
  // agachado: pernas abertas à frente e atrás (o osso da perna não tem joelho) até o quadril descer 30% da perna
  const crouched = () => {
    if (measured) return measured;
    const ground = legGround(ctx), want = -0.3 * m.leg * S;
    let a = 30; while (a < 66 && ground([-a, 0, -4], [a, 0, 4]) > want) a += 0.5;
    return (measured = { ground, a });
  };
  // a guarda sobe de volta uma parte da inclinação do tronco: a arma não aponta para o chão
  // arco e cajado são compridos para baixo da mão: agachado, sobem para não raspar o chão (o cajado segue em pé)
  const LONG = { bow: { hand: [0.45, -0.3, 0.75], tip: [0.15, 0.8, 0.6], edge: [0.8, 0, 0.5] }, staff: { hand: [-0.66, -0.25, 0.55], tip: [-0.12, 0.88, -0.4] } };
  const longArms = (swing) => { let r = null; return (L, f, held) => {
    const t = LONG[held.hands[L]]; if (!t) return null;
    r ||= held.solve(L, t); const b = 'Braco' + L;
    return { ...r, [b]: [r[b][0] + swing * Math.cos(f * TAU), r[b][1], r[b][2]] };
  }; };
  const armShift = (swing) => (L, f) => -LEAN * 0.7 + (L === 'D' ? 1 : -1) * swing * Math.cos(f * TAU);
  return {
    Crouch: () => {
      const { ground, a } = crouched(), D = [-a, 0, -4], E = [a, 0, 4], y = ground(D, E);
      return moveClip(ctx, 'Crouch', 2, 8, (f) => {
        const b = Math.sin(f * TAU), c = (1 - Math.cos(f * TAU)) / 2;
        return { y, p: { PernaD: D, PernaE: E, Tronco: [LEAN + 1.5 * c, 0, 0], Cabeca: [HEAD - 1.5 * b, 0, 0],
          BracoD: [-44 - 2 * b, 0, -8], BracoE: [-30 + 2 * b, 0, 10], AntebracoD: [-52, 0, 0], AntebracoE: [-58, 0, 0],
          Capa: [-6 + 2 * b, 0, 0], ...wings(f, isFairy), ...tail(f) } };
      }, { shift: armShift(0), arms: longArms(0) });
    },
    CrouchWalk: () => {
      const { ground, a } = crouched(), A = a * 0.88, OPEN = ctx.skirt ? 14 : 24, MORE = ctx.skirt ? 0 : 7;
      return moveClip(ctx, 'CrouchWalk', 1, 24, (f) => {
        const ph = Math.cos(f * TAU), s = Math.sin(f * TAU), up = s * s;
        // no meio do passo as pernas passam abertas para os lados (o corpo segue baixo); a que vai à frente, um pouco mais
        const D = [-A * ph, 0, -4 - OPEN * up - (s < 0 ? MORE * up : 0)], E = [A * ph, 0, 4 + OPEN * up + (s > 0 ? MORE * up : 0)];
        return { y: ground(D, E), p: { PernaD: D, PernaE: E, Tronco: [LEAN, 4 * ph, 0], Cabeca: [HEAD, -4 * ph, 0],
          BracoD: [-37 + 14 * ph, 0, -8], BracoE: [-37 - 14 * ph, 0, 8], AntebracoD: [-55, 0, 0], AntebracoE: [-55, 0, 0],
          Capa: [-2 + 4 * up, 0, 3 * ph], ...wings(f, isFairy), ...tail(f, 1) } };
      }, { shift: armShift(5), arms: longArms(3) });
    },
    Climb: () => {
      // corpo de frente para a parede (+Z); a mão e o pé de lados opostos sobem juntos
      let up = null;
      const lift = Math.max(0, legGround(ctx)([-6, 0, -14], [-54, 0, 6])) + 0.02;   // os pés não passam do chão no começo da escalada
      return moveClip(ctx, 'Climb', 1.05, 16, (f) => {
        const s = Math.sin(f * TAU), D = [-30 + 24 * s, 0, -10], E = [-30 - 24 * s, 0, 10];
        return { y: lift + 0.02 * Math.cos(f * TAU * 2), p: { Quadril: [0, 5 * s, 4 * s], Tronco: [3, -6 * s, -3 * s], Cabeca: [-20, 2 * s, 0],
          BracoD: [-134 - 24 * s, 0, -20], BracoE: [-134 + 24 * s, 0, 20], AntebracoD: [-30 + 24 * s, 0, 0], AntebracoE: [-30 - 24 * s, 0, 0],
          PernaD: D, PernaE: E, Capa: [10, 0, 2 * s], ...wings(f, false), ...tail(f) } };
      }, {
        free: true,   // arma de duas mãos: a direita a leva, a esquerda fica livre para a parede
        arms: (L, f, held) => {
          if (held.hands[L] === 'shield') return null;
          const k = L === 'D' ? 1 : -1;
          up ||= {};
          up[L] ||= [[0.3, 0.8], [0.72, 0.5]].map(([y, z]) => held.solve(L, { hand: [-0.25 * k, y, z], tip: [-0.75 * k, 0.5, -0.45] }));
          const u = (1 + k * Math.sin(f * TAU)) / 2, [lo, hi] = up[L];
          return Object.fromEntries(Object.keys(lo).map((b) => [b, lo[b].map((v, i) => v + (hi[b][i] - v) * u)]));
        },
      });
    },
    Swim: () => {
      let ahead = null; const held = heldArms(ctx), y = held && held.both ? 0.05 : 0;   // a arma de duas mãos vai por baixo do corpo
      return moveClip(ctx, 'Swim', 1.3, 24, (f) => {
        const s = Math.sin(f * TAU);
        // crawl: cada braço dá a volta inteira (puxa por baixo, volta por cima da água), meio ciclo depois do outro
        const arm = (g, side) => { const over = Math.max(0, Math.sin((g - 0.5) * TAU)); return { b: [-180 + 360 * g, 0, side * (10 + 22 * over)], a: [-8 - 40 * over, 0, 0] }; };
        const D = arm(f, -1), E = arm((f + 0.5) % 1, 1);
        return { y, p: { Quadril: [68, 0, 6 * s], Tronco: [0, 10 * s, 0], Cabeca: [-52, -4 * s, 0], BracoD: D.b, BracoE: E.b, AntebracoD: D.a, AntebracoE: E.a,
          PernaD: [16 * Math.sin(f * TAU * 2), 0, -3], PernaE: [-16 * Math.sin(f * TAU * 2), 0, 3], Capa: [-4 + 3 * s, 0, 0], ...wings(f, false), ...tail(f) } };
      }, {
        arms: (L, f, held) => {   // arma de uma mão: o braço fica estendido, a ponta na direção do nado
          if (held.both || held.hands[L] === 'shield') return null;
          const k = L === 'D' ? 1 : -1;
          ahead ||= {};
          const h = ahead[L] ||= held.solve(L, held.bow ? { hand: [0.85, -0.45, 0.25], tip: [0.15, 1, 0], edge: [1, -0.15, 0.2] } : { hand: [-0.35 * k, 0.75, 0.5], tip: [-0.1 * k, 1, 0.15] });
          return { ...h, ['Braco' + L]: [h['Braco' + L][0] + 6 * Math.sin(f * TAU), ...h['Braco' + L].slice(1)] };
        },
      });
    },
  };
}, { name: 'movement', priority: 0 });
