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
    Attack: lazy(() => clip('Attack', 0.92, atk, false)),
  };
}, { name: 'base', priority: 0 });
