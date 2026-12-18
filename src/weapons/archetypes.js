// weapons/archetypes.js — os 10 arquétipos de arma (o "molde" que toda arma de um tipo segue).
//
// Sistema de encaixe de uma arma (em voxels de 2,5 cm, coordenadas inteiras):
//  - origem = centro da GRIP PRINCIPAL (onde a mão fecha). Uma pegada de 2×2 voxels ocupa
//    x ∈ [-1, 1) e z ∈ [-1, 1), com a origem no meio;
//  - +Y ao longo do cabo, rumo à ponta;
//  - +Z = para onde aponta o fio / a frente (no escudo, a face; no arco, a direção da flecha;
//    na besta, o lado de cima, porque o +Y dela já aponta para o alvo). Nas lâminas o plano da lâmina é YZ e X é a
//    espessura: para cortar, o movimento tem de ficar no plano YZ (o pulso é girado para isso nos golpes de duas
//    mãos, animations/weapons.js: o fio do machado, +Z, vai à frente; a espada corta com qualquer um dos dois fios).
//
// Na mão, a origem fica no centro do punho (meio voxel além de userData.hand do antebraço, nos três
// eixos: assim nenhuma face da arma fica no mesmo plano de uma face do braço) e os eixos da arma
// seguem `mount` (eixos da arma escritos no sistema do antebraço do lado indicado em `hands`):
//  - punho fechado (padrão): o cabo atravessa o punho de trás para a frente (+Z do antebraço) e o fio
//    aponta para onde os dedos apontam (-Y do antebraço). Com o braço caído, a lâmina fica para a frente.
//  - escudo: a pegada atravessa o punho, a face fica para fora do braço (+X do antebraço esquerdo).
//  - besta: a coronha segue o antebraço (+Y da arma = -Y do antebraço) e o lado de cima fica na frente.
// Na outra mão, o encaixe é espelhado (X → -X).
//
// O `envelope` é a caixa máxima (min incluso, max excluso) que a arma pode ocupar. As animações do
// arquétipo são testadas (testes/colisao_armas.mjs) com a arma básica desenhada, que deve ficar a
// ≥ 1 voxel de cabeça, cabelo, chapéu, tronco e pernas; o envelope inteiro é medido só como aviso.

/** @typedef {[number, number, number]} Vec3 */

/**
 * @typedef {object} Archetype
 * @property {string} id
 * @property {string} name texto da interface
 * @property {'right' | 'left' | 'both'} hands mão padrão; 'both' = presa na direita, a esquerda segura a secondaryGrip
 * @property {Array<'right' | 'left'>} allowedHands em quais mãos a arma pode ir (arma de duas mãos: só 'right')
 * @property {{ x: Vec3, y: Vec3, z: Vec3 }} mount eixos da arma no sistema do antebraço (do lado de `maos`)
 * @property {{ min: Vec3, max: Vec3 }} grip região (voxels) onde a mão fecha: precisa ter ao menos um voxel
 * @property {Vec3 | null} secondaryGrip onde a outra mão segura (voxels, posição fixa: as poses dependem dela)
 * @property {{ min: Vec3, max: Vec3 }} envelope caixa máxima em voxels (min incluso, max excluso)
 * @property {Record<string, Vec3>} points pontos nomeados padrão (voxels): ponta, laminaInicio, laminaFim, disparo, efeito, centro…
 * @property {string[]} clips clipes que o arquétipo substitui ou acrescenta (veja animations/weapons.js)
 * @property {Record<string, Vec3>} [bowstring] só no arco: pontas da corda (voxels); a corda e a flecha são montadas pelo registro
 */

const FIST = { x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] };
const GRIP = { min: [-1, -2, -1], max: [1, 2, 1] };
const BASIC_CLIPS = ['Idle', 'Walk', 'Run', 'Attack'];

/** @type {Record<string, Archetype>} */
export const ARCHETYPES = {
  sword1H: {
    id: 'sword1H', name: 'Espada de uma mão', hands: 'right', allowedHands: ['right'],
    mount: FIST, grip: GRIP, secondaryGrip: null,
    envelope: { min: [-2, -5, -3], max: [2, 26, 3] },
    points: { tip: [0, 25, 0], bladeStart: [0, 3, 0], bladeEnd: [0, 25, 0] },
    clips: BASIC_CLIPS,
  },
  sword2H: {
    id: 'sword2H', name: 'Espada de duas mãos', hands: 'both', allowedHands: ['right'],
    mount: FIST, grip: GRIP, secondaryGrip: [0, -4, 0],
    envelope: { min: [-1, -7, -4], max: [1, 40, 4] },
    points: { tip: [0, 39, 0], bladeStart: [0, 3, 0], bladeEnd: [0, 39, 0] },
    clips: BASIC_CLIPS,
  },
  shield: {
    id: 'shield', name: 'Escudo', hands: 'left', allowedHands: ['left'],
    mount: { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] }, grip: GRIP, secondaryGrip: null,
    envelope: { min: [-9, -9, -1], max: [9, 9, 7] },
    points: { center: [0, 0, 6] },
    clips: [...BASIC_CLIPS, 'Block'],
  },
  spear: {
    id: 'spear', name: 'Lança', hands: 'right', allowedHands: ['right'],
    mount: FIST, grip: GRIP, secondaryGrip: null,
    envelope: { min: [-2, -14, -3], max: [2, 40, 3] },
    points: { tip: [0, 39, 0], bladeStart: [0, 31, 0], bladeEnd: [0, 39, 0] },
    clips: BASIC_CLIPS,
  },
  axe2H: {
    id: 'axe2H', name: 'Machado de duas mãos', hands: 'both', allowedHands: ['right'],
    mount: FIST, grip: GRIP, secondaryGrip: [0, -4, 0],
    envelope: { min: [-1, -6, -4], max: [1, 24, 9] },
    points: { tip: [0, 23, 0], bladeStart: [0, 14, 8], bladeEnd: [0, 22, 8] },
    clips: BASIC_CLIPS,
  },
  bow: {
    id: 'bow', name: 'Arco', hands: 'left', allowedHands: ['left'],
    mount: FIST, grip: GRIP, secondaryGrip: [0, 0, -5],
    envelope: { min: [-2, -19, -6], max: [2, 19, 3] },
    points: { fire: [0, 3.5, 1], tip: [0, 18, -4] },
    bowstring: { bowstringTop: [0, 17, -5], bowstringBottom: [0, -17, -5] },
    clips: [...BASIC_CLIPS, 'Aim'],
  },
  crossbow: {
    id: 'crossbow', name: 'Besta', hands: 'both', allowedHands: ['right'],
    mount: { x: [-1, 0, 0], y: [0, -1, 0], z: [0, 0, 1] }, grip: GRIP, secondaryGrip: [0, 4, -1],
    envelope: { min: [-6, -2, -3], max: [6, 18, 4] },
    points: { fire: [0, 17, 2] },
    clips: [...BASIC_CLIPS, 'Aim'],
  },
  staff: {
    id: 'staff', name: 'Cajado', hands: 'right', allowedHands: ['right'],
    mount: FIST, grip: GRIP, secondaryGrip: null,
    envelope: { min: [-3, -16, -3], max: [3, 30, 3] },
    points: { effect: [0, 27, 0], tip: [0, 29, 0] },
    clips: BASIC_CLIPS,
  },
  dagger: {
    id: 'dagger', name: 'Adaga', hands: 'right', allowedHands: ['right', 'left'],
    mount: FIST, grip: GRIP, secondaryGrip: null,
    envelope: { min: [-2, -4, -3], max: [2, 14, 3] },
    points: { tip: [0, 13, 0], bladeStart: [0, 3, 0], bladeEnd: [0, 13, 0] },
    clips: BASIC_CLIPS,
  },
  wand: {
    id: 'wand', name: 'Varinha', hands: 'right', allowedHands: ['right'],
    mount: FIST, grip: GRIP, secondaryGrip: null,
    envelope: { min: [-2, -4, -2], max: [2, 16, 2] },
    points: { effect: [0, 15, 0], tip: [0, 15, 0] },
    clips: BASIC_CLIPS,
  },
};

/** Lista dos ids de arquétipo, na ordem da interface. */
export const ARCHETYPE_IDS = Object.keys(ARCHETYPES);

/**
 * Devolve o arquétipo (ou undefined).
 * @param {string} id
 * @returns {Archetype | undefined}
 */
export function archetype(id) { return ARCHETYPES[id]; }

/**
 * Eixos de encaixe para um lado: no lado oposto ao padrão do arquétipo, espelha em X.
 * @param {Archetype} a
 * @param {'right' | 'left'} side
 * @returns {{ x: Vec3, y: Vec3, z: Vec3 }}
 */
export function mountForSide(a, side) {
  const fallback = a.hands === 'left' ? 'left' : 'right';
  const { x, y, z } = a.mount;
  if (side === fallback) return { x, y, z };
  const S = (v) => /** @type {Vec3} */ ([-v[0], v[1], v[2]]);
  const nx = S(x);
  return { x: /** @type {Vec3} */ ([-nx[0], -nx[1], -nx[2]]), y: S(y), z: S(z) };
}
