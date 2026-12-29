// validation.js — medição de colisão e de contato com o chão durante uma animação (humanoide).
//
// É o núcleo que testes/colisao.mjs e testes/acoes.mjs usam; o jogo o usa (via validateAnimation)
// para conferir clipes customizados antes de publicá-los.
//
// A medição (amostragem de superfície a cada meio voxel, grade espacial, varredura do clipe) é do rig
// (guigo-voxel-rig: validateAnimation, measureClips, collisionRules). Aqui ficam as regras do humanoide: os grupos
// de malhas (cabeça, tronco, braços, pernas, capa, arma), os pares medidos e a medida perna × saia.

import * as THREE from 'three';
import {
  collisionRules, boneGroup, meshesOf, pathOf, surfaceSamples, worldPoints,
  createMeasurer as rigCreateMeasurer, validateAnimation as rigValidateAnimation, measureClips as rigMeasureClips,
} from 'guigo-voxel-rig/validation';
import { S } from './common.js';
import { skirtProtrusion } from './skirt.js';

export { meshesOf, pathOf, lowestPoint, hasNaN, sweepClip } from 'guigo-voxel-rig/validation';

const VOXEL = S;
const round4 = (v) => Math.round(v * 10000) / 10000;

// ---------- grupos e pares (extensíveis) ----------
const HUMANOID_RULES = collisionRules();
/** nome → predicado(malha, caminho, segmentos) => boolean. Os testes de armas acrescentam os seus. */
export const GROUPS = HUMANOID_RULES.groups;
/** @type {{ a: string, b: string, label: string }[]} */
export const PAIRS = HUMANOID_RULES.pairs;

/**
 * Define um grupo de malhas do personagem (para medir distâncias entre grupos).
 * @param {string} name
 * @param {import('guigo-voxel-rig').GroupPredicate} predicate
 */
export function registerGroup(name, predicate) { HUMANOID_RULES.registerGroup(name, predicate); }
/**
 * Define um par de grupos cuja distância é medida.
 * @param {string} a
 * @param {string} b
 * @param {string} [label]
 */
export function registerPair(a, b, label) { HUMANOID_RULES.registerPair(a, b, label); }

const has = (segs, ...names) => names.some((n) => segs.includes(n));
const isTorso = (segs) => segs[0] === 'Quadril' && segs[1] === 'Tronco' && !has(segs, 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'Capa', 'AsaD', 'AsaE');
registerGroup('cabeca', boneGroup('Cabeca'));                      // rosto + cabelo/chapéu/chifres/orelhas
registerGroup('tronco', (m, c, s) => isTorso(s));                  // inclui busto e ombros
registerGroup('bracoD', boneGroup('BracoD', 'AntebracoD'));
registerGroup('bracoE', boneGroup('BracoE', 'AntebracoE'));
registerGroup('pernaD', boneGroup('PernaD', 'CanelaD'));
registerGroup('pernaE', boneGroup('PernaE', 'CanelaE'));
registerGroup('capa', boneGroup('Capa'));
registerGroup('arma', boneGroup('ArmaD', 'ArmaE'));                // armas nas mãos (vazio sem armas)
for (const l of ['D', 'E']) {
  registerPair('braco' + l, 'cabeca');
  registerPair('braco' + l, 'tronco');
  registerPair('perna' + l, 'tronco');
}
registerPair('pernaD', 'pernaE');
registerPair('arma', 'cabeca');
registerPair('arma', 'tronco');
registerPair('arma', 'pernaD');
registerPair('arma', 'pernaE');

/**
 * Prepara a medição de um personagem: devolve `pose(cotas, reach)`, que mede todos os pares ativos na pose
 * atual (`{ rótulo: { distancia, ponto } }`, em metros, limitados a `reach` ou à cota do rótulo).
 * @param {{ group: THREE.Object3D }} character
 * @param {Pick<import('guigo-voxel-rig').CollisionRules, 'groups' | 'pairs'>} [rules] padrão: as regras do humanoide (GROUPS, PAIRS)
 */
export function createMeasurer(character, rules = HUMANOID_RULES) { return rigCreateMeasurer(character, rules); }

// ---------- perna × saia ----------
/**
 * Medidor de quanto a perna sai da saia acima da barra (perna × saia). Devolve null se o personagem não tem saia.
 * `pose()` mede a pose atual: a maior distância (m) de um ponto da superfície das pernas para fora da face de fora
 * do sino, contando só os pontos entre a barra e a cintura (a perna aparecendo por baixo da barra não conta).
 * Negativo = a perna fica toda por dentro. Com a saia no colo (skirtLap: agachado ou sentado) só a coxa conta: a canela dobra por fora, debaixo dela.
 * @param {{ group: THREE.Object3D }} character
 */
export function createSkirtMeter(character) {
  const root = character.group, info = root.userData && root.userData.skirt;
  if (!info) return null;
  root.updateMatrixWorld(true);
  const legs = [], thighs = [];
  for (const m of meshesOf(root)) {
    const segs = pathOf(m, root).split('/');
    if (has(segs, 'PernaD', 'PernaE', 'CanelaD', 'CanelaE')) { surfaceSamples(m); legs.push(m); if (!has(segs, 'CanelaD', 'CanelaE')) thighs.push(m); }
  }
  const frame = root.getObjectByName('Saia') || root.getObjectByName('Quadril');
  const inv = new THREE.Matrix4();
  return {
    pose() {
      root.updateMatrixWorld(true);
      const P = worldPoints(Math.abs(frame.quaternion.x) > 1e-4 ? thighs : legs);
      const e = inv.copy(frame.matrixWorld).invert().elements;
      let best = -Infinity, at = null;
      for (let i = 0; i < P.length; i += 3) {
        const wx = P[i], wy = P[i + 1], wz = P[i + 2];
        const x = (e[0] * wx + e[4] * wy + e[8] * wz + e[12]) / VOXEL;
        const y = (e[1] * wx + e[5] * wy + e[9] * wz + e[13]) / VOXEL;
        const z = (e[2] * wx + e[6] * wy + e[10] * wz + e[14]) / VOXEL;
        const d = skirtProtrusion(info.rows, x, y, z);
        if (d !== null && d > best) { best = d; at = { point: [wx, wy, wz].map(round4) }; }
      }
      return { protrusion: best * VOXEL, at };
    },
  };
}

/**
 * @typedef {object} ValidationProblem
 * @property {'ground' | 'parts' | 'skirt' | 'nan'} kind `ground`: corpo abaixo do chão; `parts`: duas partes do corpo (ou a arma) que estavam afastadas no repouso agora se tocam; `skirt`: a coxa sai do contorno da saia acima da barra mais que `skirtTolerance`; `nan`: transformação inválida.
 * @property {number} frame Índice do quadro (tempo = frame × step, exceto o último, que é a duração do clipe).
 * @property {number} time Segundos.
 * @property {number} value Metros (altura do ponto mais baixo, distância entre as partes, ou quanto a perna sai da saia); 0 para `nan`.
 * @property {string} [pair] Rótulo do par de partes (ex.: `bracoD×cabeca`, `arma×tronco`).
 */

/**
 * @typedef {object} ValidationResult
 * @property {string} clip Nome do clipe.
 * @property {number} duration Segundos.
 * @property {number} step Passo usado, em segundos.
 * @property {number} frames Quadros medidos.
 * @property {number} minGroundDistance Menor altura (m) do ponto mais baixo do corpo (inclui capa, asas, rabo e arma) em relação ao chão (y = 0) em todo o clipe; negativo = atravessa o chão.
 * @property {number} minGroundFrame Quadro em que isso ocorre.
 * @property {number} finalGroundDistance Altura (m) do ponto mais baixo no último quadro (0 = apoiado no chão).
 * @property {{ distance: number, pair: string, frame: number, time: number } | null} minPartDistance A menor distância (m) entre duas partes do corpo (e a arma, se houver) em todo o clipe, com o par e o quadro; `null` se nenhum par pôde ser medido.
 * @property {Record<string, { distance: number, frame: number, time: number }>} pairs Menor distância (m) de cada par de partes, limitada a `reach`.
 * @property {{ protrusion: number, frame: number, time: number } | null} skirt Perna × saia: o quanto (m) a perna
 *   mais sai do contorno da saia acima da barra em todo o clipe (negativo = sempre por dentro), com o quadro; `null` sem saia.
 * @property {ValidationProblem[]} problems Quadros problemáticos (chão, partes, NaN), em ordem de quadro.
 * @property {boolean} ok `problems` está vazio.
 */

/** Medida extra do humanoide: perna × saia. */
const skirtMeterFor = (tolerance) => ({
  name: 'skirt', pair: 'perna×saia', valueKey: 'protrusion', tolerance,
  create: (character) => { const m = createSkirtMeter(character); return m && { pose: () => m.pose().protrusion }; },
});

/**
 * Valida um clipe num personagem: toca o clipe quadro a quadro e mede a distância ao chão e entre as partes.
 * Não altera o personagem (a pose original é restaurada). Precisão da distância: ~meio voxel (1,25 cm).
 * Um clipe que mexe em ossos que o personagem não tem apenas não os move.
 *
 * @param {{ group: THREE.Object3D }} character personagem de `createCharacter` (com `group`)
 * @param {THREE.AnimationClip} clip
 * @param {object} [options]
 * @param {number} [options.step=1/60] passo da amostragem, em segundos
 * @param {number} [options.groundTolerance=0.025] quanto (m) o corpo pode afundar no chão antes de acusar (padrão: 1 voxel)
 * @param {number} [options.partLimit=0.0025] distância (m) até a qual duas partes contam como "se tocando" (padrão: 1/10 de voxel). Só acusa
 *   pares que estavam afastados (mais de meio voxel) no repouso: partes ligadas (perna×tronco, ombro×tronco) encostam sempre e não são problema
 * @param {number} [options.reach=0.4] distâncias acima disso são registradas como o próprio alcance (m)
 * @param {number} [options.skirtTolerance=0.025] quanto (m) a perna pode sair da saia acima da barra antes de acusar (padrão: 1 voxel)
 * @returns {ValidationResult}
 */
export function validateAnimation(character, clip, { skirtTolerance = VOXEL, ...options } = {}) {
  return /** @type {any} */ (rigValidateAnimation(character, clip, { ...options, rules: HUMANOID_RULES, meters: [skirtMeterFor(skirtTolerance)] }));
}

// ---------- medição de vários clipes (usada por testes/colisao.mjs) ----------
/**
 * Mede todos os pares a 60 quadros/s em cada clipe do personagem (ou só em `clips`).
 * Devolve `{ repouso: { par: min }, clipes: { clipe: { par: { min, quadro, tempo, ponto } } } }` (metros).
 * @param {{ group: THREE.Object3D, clips: Record<string, THREE.AnimationClip> }} p
 * @param {{ clips?: string[], reach?: number, fps?: number }} [options]
 */
export function measureClips(p, options = {}) { return rigMeasureClips(p, { ...options, rules: HUMANOID_RULES }); }
