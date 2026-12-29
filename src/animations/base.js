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
import { S, D2R, TAU } from '../common.js';
import { limitLegs, limitLegQuaternion, skirtInfo, skirtLap } from '../skirt.js';
import { heldArms } from './held.js';

const CLIP_BONES = ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Saia', 'Capa', 'AsaD', 'AsaE', 'Rabo'];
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

/** Agachado, a capa ou o rabo chegaria ao chão: devolve a função que os ergue para trás só o que falta para o livrarem (null sem eles). */
function looseLift(root, baseY) {
  const e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), B = new THREE.Matrix4(), Z = [0, 0, 0];
  const local = (r, at, out) => out.compose(at, new THREE.Quaternion().setFromEuler(e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R)), one);
  const parts = ['Capa', 'Rabo'].map((name) => {
    const bone = root.getObjectByName(name), pts = new Map(), above = [];
    if (!bone) return null;
    for (const o of bone.children) if (o.isMesh) {
      const pos = o.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) { const v = [pos.getX(i) + o.position.x, pos.getY(i) + o.position.y, pos.getZ(i) + o.position.z]; pts.set(v.join(), v); }
    }
    for (let b = bone.parent; b && b.name !== 'Quadril'; b = b.parent) above.unshift(b);
    return pts.size ? { name, at: bone.position, above, pts: [...pts.values()] } : null;
  }).filter(Boolean);
  return !parts.length ? null : (k) => {
    for (const { name, at, above, pts } of parts) {
      const r = k.p[name] || Z, up = local(k.p.Quadril || Z, new THREE.Vector3(0, baseY + (k.y || 0), 0), new THREE.Matrix4());
      for (const b of above) up.multiply(local(k.p[b.name] || Z, b.position, B));
      const low = (a) => { const m = M.copy(up).multiply(local([a, r[1], r[2]], at, B)).elements; let min = Infinity; for (const [x, y, z] of pts) { const h = m[1] * x + m[5] * y + m[9] * z + m[13]; if (h < min) min = h; } return min; };
      if (low(r[0]) >= -0.01 * S) continue;
      let a = r[0], b = a;
      while (b < r[0] + 80 && low(b) < 0) { a = b; b += 5; }
      for (let i = 0; i < 6; i++) { const c = (a + b) / 2; if (low(c) < 0) a = c; else b = c; }
      k.p = { ...k.p, [name]: [b, r[1], r[2]] };
    }
  };
}
/** Joelho dobrado além de 90°: a dobradiça desliza da frente para trás da perna (metros em Z), e a canela encosta na coxa sem sobrar acima do joelho. */
export const kneeSlide = (m, bend) => -m.pd * S * Math.min(1, Math.max(0, (bend - 90) / 90));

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
  const build = clipBuilder({ has, tracked: CLIP_BONES, rootBone: 'Quadril', rootPosition: [0, baseY, 0] });
  const clearLoose = looseLift(root, baseY);
  const clip = (name, dur, keys, loop) => {
    if (clearLoose) for (const k of keys) if (Math.max(...['CanelaD', 'CanelaE'].map((n) => (k.p[n] ? k.p[n][0] : 0))) > 5) clearLoose(k);
    const c = build(name, dur, keys, loop), info = skirtInfo(root), lap = info && c.tracks.find((t) => t.name === 'Saia.quaternion');
    for (const n of ['CanelaD', 'CanelaE']) if (keys.some((k) => k.p[n] && k.p[n][0] > 90)) {
      const { x, y, z } = root.getObjectByName(n).position, tr = c.tracks.find((t) => t.name === n + '.quaternion'), at = [];
      for (let i = 0; i < tr.values.length; i += 4) at.push(x, y, z + kneeSlide(m, 2 * Math.atan2(tr.values[i], tr.values[i + 3]) / D2R));
      c.tracks.push(new THREE.VectorKeyframeTrack(n + '.position', Array.from(tr.times), at));
    }
    if (!lap || !keys.some((k) => k.p.Saia && k.p.Saia[0])) return c;
    const size = [], [qs, qd, qe] = ['Saia', 'PernaD', 'PernaE'].map((n) => { const t = c.tracks.find((x) => x.name === n + '.quaternion'), q = new THREE.Quaternion(); return (i) => q.fromArray(t.values, i); });
    for (let i = 0; i < lap.values.length; i += 4) size.push(...skirtLap(info, m, qs(i), qd(i), qe(i)));
    c.tracks.push(new THREE.VectorKeyframeTrack('Saia.scale', Array.from(lap.times), size));
    return c;
  };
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
/**
 * Medidor das pernas: `(pD, pE)` (graus, joelho esticado) ou `(pose)` → altura (m) do Quadril acima da de repouso (negativa = desceu) em que a mais
 * baixa das duas toca o chão. Com saia, mede as pernas já limitadas ao que cabe nela (o clipe é limitado igual).
 */
export function legGround(ctx) {
  const lim = ctx.skirt && ctx.skirt.limits, e = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4();
  const legs = [['PernaD', -1], ['PernaE', 1]].map(([name, side]) => {
    const bone = ctx.root.getObjectByName(name), shin = ctx.root.getObjectByName(name.replace('Perna', 'Canela'));
    const points = (b) => {
      const pts = new Map();
      for (const o of b.children) if (o.isMesh) {
        const pos = o.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) { const v = [pos.getX(i) + o.position.x, pos.getY(i) + o.position.y, pos.getZ(i) + o.position.z]; pts.set(v.join(), v); }
      }
      return [...pts.values()];
    };
    return { side, y: bone.position.y, pts: points(bone), knee: shin.position, shin: points(shin) };
  });
  /** Ponto mais baixo de uma perna (0 = direita, 1 = esquerda), em metros a partir do Quadril. */
  const low = (k, r, bend = 0, free = false) => {
    const leg = legs[k]; let min = Infinity;
    q.setFromEuler(e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));
    if (lim && !free) limitLegQuaternion(q, leg.side, lim);
    const m = M.makeRotationFromQuaternion(q).elements, c = Math.cos(bend * D2R), s = Math.sin(bend * D2R), { x: kx, y: ky } = leg.knee, kz = leg.knee.z + kneeSlide(ctx.m, bend);
    for (const [x, y, z] of leg.pts) { const h = leg.y + m[1] * x + m[5] * y + m[9] * z; if (h < min) min = h; }
    for (const [x, y, z] of leg.shin) { const h = leg.y + m[1] * (x + kx) + m[5] * (c * y - s * z + ky) + m[9] * (s * y + c * z + kz); if (h < min) min = h; }
    return min;
  };
  const height = (pD, pE) => {
    const p = Array.isArray(pD) ? { PernaD: pD, PernaE: pE } : pD, free = !!(p.Saia && p.Saia[0]);
    return -Math.min(...['D', 'E'].map((L, k) => low(k, p['Perna' + L] || [0, 0, 0], (p['Canela' + L] || [0])[0], free))) - ctx.baseY;
  };
  return Object.assign(height, { low });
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
    // com a arma de fogo numa mão só, sem o corpo da pose de segurar
    if (!(free && held.gun)) for (const [b, r] of Object.entries(held.holdBody)) p[b] = (p[b] || [0, 0, 0]).map((v, i) => v + r[i]);
    for (const L of Object.keys(held.hold)) {
      const own = arms && arms(L, f, held);
      for (const [b, r] of Object.entries(own || held.hold[L])) p[b] = !own && b.startsWith('Braco') ? [r[0] + shift(L, f, held), r[1], r[2]] : r.slice();
    }
    return { ...k, t, p, ...(free ? { sec: 0 } : {}) };
  }, loop);
}

/** Agachado: inclinação do tronco, da cabeça e a parte dela que a guarda das armas de fogo sobe de volta (graus). */
export const CROUCH = { lean: 24, head: -19, gunShift: -24 * 0.35 };
/**
 * Pernas com joelho: `(feet, down)` → { PernaD, PernaE, CanelaD, CanelaE, Saia? } (graus) que põem os pés onde se pede.
 * feet = [[z, lift], [z, lift]] dos pés direito e esquerdo (voxels: à frente do quadril e fora do chão); down = altura do quadril
 * (voxels). O joelho dobra para a frente. Com saia, ela acompanha as coxas (skirtLap).
 */
export function kneeLegs(ctx) {
  const ground = legGround(ctx), lim = ctx.skirt && ctx.skirt.limits;
  const pose = (feet, down, open = 5) => {
    const p = {};
    ['D', 'E'].forEach((L, k) => {
      const [z, lift] = feet[k], knee = ctx.root.getObjectByName('Canela' + L).position, L1 = -knee.y / S, F = knee.z / S, L2 = ctx.m.leg - L1;
      const l1 = Math.hypot(L1, F), l2 = Math.hypot(L2, F), a1 = Math.atan2(F, L1), a2 = Math.atan2(F, L2), want = down - lift, turn = (k ? 1 : -1) * open;
      let h = want;
      for (let i = 0; i < 5; i++) {   // a sola inclina com a canela: acerta até o ponto mais baixo do pé chegar à altura pedida
        const d = Math.min(l1 + l2 - 0.02, Math.max(Math.abs(l1 - l2) + 0.5, Math.hypot(z, h))), to = Math.atan2(z, h);
        const A = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), K = Math.PI - Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
        p['Perna' + L] = [-(to + A - a1) / D2R, 0, turn]; p['Canela' + L] = [Math.max(0, (K - a1 - a2) / D2R), 0, 0];
        const off = want + ground.low(k, p['Perna' + L], p['Canela' + L][0], true) / S;
        if (Math.abs(off) < 0.03) break;
        h += off;
      }
    });
    return ctx.skirt ? drape(p, lim) : p;
  };
  return { ground, pose };
}
/** Com saia: ela gira com a média das coxas, que não se afastam dela mais do que cabe no sino. */
export function drape(p, lim) {
  const [d, e] = [p.PernaD, p.PernaE], mid = Math.min(0, (d[0] + e[0]) / 2), room = lim ? Math.min(lim.forward, lim.back) : 90, open = lim ? Math.min(lim.open, 90) : 90;
  const keep = (r) => [mid + Math.max(-room, Math.min(room, r[0] - mid)), r[1], Math.max(-open, Math.min(open, r[2]))];
  return { ...p, PernaD: keep(d), PernaE: keep(e), Saia: [mid, 0, 0] };
}
/** Agachado: um pé à frente, plantado, e o outro atrás, com o joelho perto do chão; o quadril desce `drop` da perna. */
export function crouchLegs(ctx, drop = 0.4) {
  const { ground, pose } = kneeLegs(ctx), H = ctx.m.leg, k = H / 12, feet = ctx.skirt ? [[2.5 * k, 0], [-0.5 * k, 0]] : [[4.5 * k, 0], [-2.5 * k, 0]];
  return { ground, legs: pose(feet, H * (1 - drop)) };
}
/** O passo do andar agachado: `(f)` (0..1) → pose das pernas. O pé no chão recua, o outro passa por cima; o quadril segue na mesma altura. */
export function crouchStep(ctx, drop = 0.4) {
  const { pose } = kneeLegs(ctx), H = ctx.m.leg, k = H / 12, A = (ctx.skirt ? 2.6 : 4.4) * k, made = new Map();
  const foot = (g) => { const u = (g % 1) * 2; return u <= 1 ? [A - 2 * A * u + 0.6 * k, 0] : [-A * Math.cos((u - 1) * Math.PI) + 0.6 * k, 1.8 * k * Math.sin((u - 1) * Math.PI)]; };
  return (f) => { const key = Math.round(f * 1e6); if (!made.has(key)) made.set(key, pose([foot(f), foot(f + 0.5)], H * (1 - drop))); return made.get(key); };
}
/** @type {WeakMap<object, () => THREE.AnimationClip>} o Crouch de cada contexto, de onde partem as posturas agachadas */
const CROUCH_CLIP = new WeakMap();

// ---------------- posturas: andar, agachar e andar agachado com uma ação mantida (mirar, defender, guarda) ----------------
const POSE_BONES = new Set(['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'ArmaD', 'ArmaE', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Saia']);
/** A pose de um clipe pronto no instante `t` (padrão: o fim): { x, y, z, p }, como uma chave (y a partir da altura de repouso). */
export function poseOf(ctx, c, t = c.duration) {
  const p = {}, q = new THREE.Quaternion(), e = new THREE.Euler(); let at = [0, ctx.baseY, 0];
  for (const tr of c.tracks) {
    const [bone, kind] = tr.name.split('.');
    if (tr.name === 'Quadril.position') at = Array.from(tr.createInterpolant().evaluate(t));
    if (kind !== 'quaternion' || !POSE_BONES.has(bone)) continue;
    e.setFromQuaternion(q.fromArray(Array.from(tr.createInterpolant().evaluate(t))).normalize());
    // das duas leituras do mesmo giro, a de Z pequeno (a que os solucionadores dos braços usam)
    const r = [e.x / D2R, e.y / D2R, e.z / D2R], wrap = (v) => v - 360 * Math.round(v / 360);
    p[bone] = Math.abs(r[2]) > 90 ? [wrap(r[0] + 180), 180 - r[1] > 180 ? -180 - r[1] : 180 - r[1], wrap(r[2] + 180)] : r;
  }
  return { x: at[0], y: at[1] - ctx.baseY, z: at[2], p };
}
/** Mistura duas poses osso a osso, pelo caminho mais curto (u = 0 → a, 1 → b). */
export function mixPose(a, b, u) {
  if (u <= 0) return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, (a[n] || [0, 0, 0]).slice()]));
  const out = {}, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), e = new THREE.Euler(), Z = [0, 0, 0];
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (u >= 1) { out[n] = (b[n] || Z).slice(); continue; }
    const set = (q, r) => q.setFromEuler(e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));
    set(qa, a[n] || Z); set(qb, b[n] || Z); e.setFromQuaternion(qa.slerp(qb, u));
    out[n] = [e.x / D2R, e.y / D2R, e.z / D2R];
  }
  return out;
}
/** Inclina o tronco `lean` graus para a frente do personagem; a cabeça e os braços seguem apontados para onde estavam. */
function leanPose(p, lean) {
  if (!lean) return p;
  const e = new THREE.Euler(), of = (r = [0, 0, 0]) => new THREE.Quaternion().setFromEuler(e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));
  const back = (q) => { e.setFromQuaternion(q); return [e.x / D2R, e.y / D2R, e.z / D2R]; };
  const T = of(p.Tronco), T2 = of([lean, 0, 0]).multiply(T), undo = T2.clone().invert().multiply(T), out = { ...p, Tronco: back(T2) };
  for (const n of ['Cabeca', 'BracoD', 'BracoE']) out[n] = back(undo.clone().multiply(of(p[n])));
  return out;
}
const easeStance = (u) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
/** Passo curto de quem anda sem desmanchar a postura: `(f)` → pose das pernas. */
export const steadyStep = (ctx) => { const A = ctx.stride(24); return (f) => { const ph = Math.cos(f * TAU); return { PernaD: [-A * ph, 0, -2], PernaE: [A * ph, 0, 2] }; }; };
/** O corpo de quem anda mantendo a pose `p`: as pernas dão o passo e o tronco só balança um pouco (a mira fica firme). */
export function carryStep(ctx, p, legs, ground, f, cape) {
  const { wings, tail, isFairy } = ctx, step = legs(f), up = Math.abs(Math.sin(f * TAU)), T = p.Tronco || [0, 0, 0];
  return { y: ground(step), p: { ...p, CanelaD: [0, 0, 0], CanelaE: [0, 0, 0], Saia: [0, 0, 0], ...step, Tronco: [T[0] + 0.8 * Math.cos(2 * f * TAU), T[1], T[2]], Capa: [cape + 3 * up, 0, 2 * Math.cos(f * TAU)], ...wings(f, isFairy), ...tail(f, 1) } };
}
/** Quanto as posturas agachadas descem (fração da perna). */
export const LOW_STANCE = 0.48;
/**
 * Fábricas das versões de uma ação que termina parada (Aim, Block, Guard): `<nome>Walk` (laço), `Crouch<nome>` (parte do
 * Crouch e fica) e `Crouch<nome>Walk` (laço).
 *  - dur, pose(t): a ação em pé, como função; clipOf(nome): o clipe pronto (dele sai a pose mantida ao andar)
 *  - emit(nome, dur, fn, laço, semente): monta o clipe; lean: inclinação extra agachado; own: `Crouch<nome>` já existe
 *  - lift(chave): quanto a arma entra no chão naquela pose (m); agachado, o corpo desce só até onde ela cabe; steady: o que acompanha a pose mantida (corda, flecha)
 *  - arm(de, até, u): os ângulos do braço armado ao agachar, no lugar da média (armas de fogo)
 */
export function stanceClips(ctx, name, { dur, pose, clipOf, emit, lean = 16, own = false, lift = null, steady = {}, arm = null }) {
  let feet = null, low = null;
  const ground = (...a) => (feet ||= legGround(ctx))(...a), at = (d) => crouchLegs(ctx, d).legs;
  const sink = () => (low ??= !lift || own ? LOW_STANCE : [LOW_STANCE, 0.42, 0.34, 0.26].find((d) => { const p = { ...leanPose(pose(dur).p, lean), ...at(d) }; return !lift({ y: ground(p), p }); }) ?? 0.2);
  const walking = (from, legs, cape) => (n) => {
    const c = clipOf(from), { p } = poseOf(ctx, c), step = legs(), w = emit(n, 1, (t) => ({ t, sec: 0, w: 0, freeHead: true, ...steady, ...carryStep(ctx, p, step, ground, t, cape) }), true, null);
    if (c.userData.secondaryHandError !== undefined) w.userData.secondaryHandError = c.userData.secondaryHandError;
    return w;
  };
  const crouching = () => {
    const from = poseOf(ctx, CROUCH_CLIP.get(ctx)(), 0).p, legs = at(sink());
    const seed = [...(from.BracoE || [0, 0, 0]), ...(from.AntebracoE || [0, 0, 0]).slice(0, 2)];
    return emit('Crouch' + name, dur, (t) => {
      const k = pose(t), u = easeStance(t / Math.min(dur, 0.3)), p = mixPose(from, { ...leanPose(k.p, lean), ...legs }, u);
      if (arm) Object.assign(p, arm(from, leanPose(pose(dur).p, lean), u));
      return { ...k, t, y: ground(p), p };
    }, false, seed);
  };
  const W = name + 'Walk', C = 'Crouch' + name;
  return { [W]: () => walking(name, () => steadyStep(ctx), 10)(W), ...(own ? {} : { [C]: crouching }), [C + 'Walk']: () => walking(C, () => crouchStep(ctx, Math.min(sink(), 0.42)), 2)(C + 'Walk') };
}
registerClips((ctx) => {
  const { m, wings, tail, isFairy } = ctx;
  const LEAN = CROUCH.lean, HEAD = CROUCH.head;
  let measured = null;
  const crouched = () => (measured ??= crouchLegs(ctx));
  CROUCH_CLIP.set(ctx, () => crouch());
  // a guarda sobe de volta uma parte da inclinação do tronco: a arma não aponta para o chão
  // arco e cajado são compridos para baixo da mão: agachado, sobem para não raspar o chão (o cajado segue em pé; no braço curto, `low`)
  const LONG = { bow: { hand: [0.45, -0.3, 0.75], tip: [0.15, 0.8, 0.6], edge: [0.8, 0, 0.5] }, staff: { hand: [-0.66, -0.25, 0.55], low: [-0.66, -0.08, 0.55], tip: [-0.12, 0.88, -0.4] } };
  const longArms = (swing) => { let r = null; return (L, f, held) => {
    const t = LONG[held.hands[L]]; if (!t) return null;
    r ||= held.solve(L, held.short && t.low ? { ...t, hand: t.low } : t); const b = 'Braco' + L;
    return { ...r, [b]: [r[b][0] + swing * Math.cos(f * TAU), r[b][1], r[b][2]] };
  }; };
  const armShift = (swing) => (L, f, held) => (held.gun ? CROUCH.gunShift : -LEAN * 0.7) +   // a arma de fogo já fica logo abaixo do queixo
    (L === 'D' ? 1 : -1) * swing * (held.gun ? 0.2 : 1) * Math.cos(f * TAU);   // com arma de fogo o braço quase não balança: a arma entraria no rosto
  const crouch = () => {
      const { ground, legs } = crouched(), y = ground(legs);
      return moveClip(ctx, 'Crouch', 2, 8, (f) => {
        const b = Math.sin(f * TAU), c = (1 - Math.cos(f * TAU)) / 2;
        return { y, p: { ...legs, Tronco: [LEAN + 1.5 * c, 0, 0], Cabeca: [HEAD - 1.5 * b, 0, 0],
          BracoD: [-44 - 2 * b, 0, -8], BracoE: [-30 + 2 * b, 0, 10], AntebracoD: [-52, 0, 0], AntebracoE: [-58, 0, 0],
          Capa: [-6 + 2 * b, 0, 0], ...wings(f, isFairy), ...tail(f) } };
      }, { shift: armShift(0), arms: longArms(0) });
  };
  return {
    Crouch: crouch,
    CrouchWalk: () => {
      const { ground } = crouched(), legs = crouchStep(ctx);
      return moveClip(ctx, 'CrouchWalk', 1, 24, (f) => {
        const ph = Math.cos(f * TAU), s = Math.sin(f * TAU), up = s * s;
        const step = legs(f);
        return { y: ground(step), p: { ...step, Tronco: [LEAN, 4 * ph, 0], Cabeca: [HEAD, -4 * ph, 0],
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
          if (held.gun) return (up ||= held.solve(L, { hand: [-0.85, -0.35, 0.25], tip: [-0.3, 0.95, -0.1], edge: [-0.2, 0, 1] }));   // ao lado do corpo, cano para cima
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
        arms: (L, f, held) => {   // arma de uma mão (ou de fogo): o braço fica estendido, a ponta na direção do nado
          if ((held.both && !held.gun) || held.hands[L] === 'shield') return null;
          const k = L === 'D' ? 1 : -1;
          ahead ||= {};
          const h = ahead[L] ||= held.solve(L, held.bow ? { hand: [0.85, -0.45, 0.25], tip: [0.15, 1, 0], edge: [1, -0.15, 0.2] } : held.gun ? { hand: [-0.6, 0.7, 0.45], tip: [-0.15, 1, 0.15], edge: [-0.3, -0.1, 1] } : { hand: [-0.35 * k, 0.75, 0.5], tip: [-0.1 * k, 1, 0.15] });
          return { ...h, ['Braco' + L]: [h['Braco' + L][0] + 6 * Math.sin(f * TAU), ...h['Braco' + L].slice(1)] };
        },
        free: !!(held && held.gun),   // a arma de fogo vai estendida na direita e a esquerda nada
      });
    },
  };
}, { name: 'movement', priority: 0 });
