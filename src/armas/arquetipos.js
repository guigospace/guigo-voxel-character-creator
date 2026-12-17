// armas/arquetipos.js — os 10 arquétipos de arma (o "molde" que toda arma de um tipo segue).
//
// Sistema de encaixe de uma arma (em voxels de 2,5 cm, coordenadas inteiras):
//  - origem = centro da PEGADA PRINCIPAL (onde a mão fecha). Uma pegada de 2×2 voxels ocupa
//    x ∈ [-1, 1) e z ∈ [-1, 1), com a origem no meio;
//  - +Y ao longo do cabo, rumo à ponta;
//  - +Z = para onde aponta o fio / a frente (no escudo, a face; no arco, a direção da flecha;
//    na besta, o lado de cima, porque o +Y dela já aponta para o alvo).
//
// Na mão, a origem fica no centro do punho (meio voxel além de userData.mao do antebraço, nos três
// eixos: assim nenhuma face da arma fica no mesmo plano de uma face do braço) e os eixos da arma
// seguem `encaixe` (eixos da arma escritos no sistema do antebraço do lado indicado em `maos`):
//  - punho fechado (padrão): o cabo atravessa o punho de trás para a frente (+Z do antebraço) e o fio
//    aponta para onde os dedos apontam (-Y do antebraço). Com o braço caído, a lâmina fica para a frente.
//  - escudo: a pegada atravessa o punho, a face fica para fora do braço (+X do antebraço esquerdo).
//  - besta: a coronha segue o antebraço (+Y da arma = -Y do antebraço) e o lado de cima fica na frente.
// Na outra mão, o encaixe é espelhado (X → -X).
//
// O `envelope` é a caixa máxima (min incluso, max excluso) que a arma pode ocupar. As animações do
// arquétipo são testadas com o envelope inteiro (testes/colisao_armas.mjs): qualquer arma que caiba
// nele não atravessa cabeça, cabelo, chapéu, tronco nem pernas em nenhum quadro.

/** @typedef {[number, number, number]} Vec3 */

/**
 * @typedef {object} Arquetipo
 * @property {string} id
 * @property {string} nome texto da interface
 * @property {'direita' | 'esquerda' | 'duas'} maos mão padrão; 'duas' = presa na direita, a esquerda segura a pegadaSecundaria
 * @property {Array<'direita' | 'esquerda'>} maosPermitidas em quais mãos a arma pode ir (arma de duas mãos: só 'direita')
 * @property {{ x: Vec3, y: Vec3, z: Vec3 }} encaixe eixos da arma no sistema do antebraço (do lado de `maos`)
 * @property {{ min: Vec3, max: Vec3 }} pegada região (voxels) onde a mão fecha: precisa ter ao menos um voxel
 * @property {Vec3 | null} pegadaSecundaria onde a outra mão segura (voxels, posição fixa: as poses dependem dela)
 * @property {{ min: Vec3, max: Vec3 }} envelope caixa máxima em voxels (min incluso, max excluso)
 * @property {Record<string, Vec3>} pontos pontos nomeados padrão (voxels): ponta, laminaInicio, laminaFim, disparo, efeito, centro…
 * @property {string[]} clipes clipes que o arquétipo substitui ou acrescenta (veja animacoes/armas.js)
 * @property {Record<string, Vec3>} [corda] só no arco: pontas da corda (voxels); a corda e a flecha são montadas pelo registro
 */

const PUNHO = { x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] };
const PEGADA = { min: [-1, -2, -1], max: [1, 2, 1] };
const BASICOS = ['Idle', 'Walk', 'Run', 'Attack'];

/** @type {Record<string, Arquetipo>} */
export const ARQUETIPOS = {
  espada1M: {
    id: 'espada1M', nome: 'Espada de uma mão', maos: 'direita', maosPermitidas: ['direita'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: null,
    envelope: { min: [-2, -5, -3], max: [2, 26, 3] },
    pontos: { ponta: [0, 25, 0], laminaInicio: [0, 3, 0], laminaFim: [0, 25, 0] },
    clipes: BASICOS,
  },
  espada2M: {
    id: 'espada2M', nome: 'Espada de duas mãos', maos: 'duas', maosPermitidas: ['direita'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: [0, -4, 0],
    envelope: { min: [-1, -7, -4], max: [1, 40, 4] },
    pontos: { ponta: [0, 39, 0], laminaInicio: [0, 3, 0], laminaFim: [0, 39, 0] },
    clipes: BASICOS,
  },
  escudo: {
    id: 'escudo', nome: 'Escudo', maos: 'esquerda', maosPermitidas: ['esquerda'],
    encaixe: { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] }, pegada: PEGADA, pegadaSecundaria: null,
    envelope: { min: [-9, -9, -1], max: [9, 9, 7] },
    pontos: { centro: [0, 0, 6] },
    clipes: [...BASICOS, 'Block'],
  },
  lanca: {
    id: 'lanca', nome: 'Lança', maos: 'direita', maosPermitidas: ['direita'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: null,
    envelope: { min: [-2, -14, -3], max: [2, 40, 3] },
    pontos: { ponta: [0, 39, 0], laminaInicio: [0, 31, 0], laminaFim: [0, 39, 0] },
    clipes: BASICOS,
  },
  machado2M: {
    id: 'machado2M', nome: 'Machado de duas mãos', maos: 'duas', maosPermitidas: ['direita'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: [0, -4, 0],
    envelope: { min: [-1, -6, -4], max: [1, 24, 9] },
    pontos: { ponta: [0, 23, 0], laminaInicio: [0, 14, 8], laminaFim: [0, 22, 8] },
    clipes: BASICOS,
  },
  arco: {
    id: 'arco', nome: 'Arco', maos: 'esquerda', maosPermitidas: ['esquerda'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: [0, 0, -5],
    envelope: { min: [-2, -19, -6], max: [2, 19, 3] },
    pontos: { disparo: [0, 3.5, 1], ponta: [0, 18, -4] },
    corda: { cordaSup: [0, 17, -5], cordaInf: [0, -17, -5] },
    clipes: [...BASICOS, 'Aim'],
  },
  besta: {
    id: 'besta', nome: 'Besta', maos: 'duas', maosPermitidas: ['direita'],
    encaixe: { x: [-1, 0, 0], y: [0, -1, 0], z: [0, 0, 1] }, pegada: PEGADA, pegadaSecundaria: [0, 5, -1],
    envelope: { min: [-6, -2, -3], max: [6, 18, 4] },
    pontos: { disparo: [0, 17, 2] },
    clipes: [...BASICOS, 'Aim'],
  },
  cajado: {
    id: 'cajado', nome: 'Cajado', maos: 'direita', maosPermitidas: ['direita'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: null,
    envelope: { min: [-3, -16, -3], max: [3, 30, 3] },
    pontos: { efeito: [0, 27, 0], ponta: [0, 29, 0] },
    clipes: BASICOS,
  },
  adaga: {
    id: 'adaga', nome: 'Adaga', maos: 'direita', maosPermitidas: ['direita', 'esquerda'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: null,
    envelope: { min: [-2, -4, -3], max: [2, 14, 3] },
    pontos: { ponta: [0, 13, 0], laminaInicio: [0, 3, 0], laminaFim: [0, 13, 0] },
    clipes: BASICOS,
  },
  varinha: {
    id: 'varinha', nome: 'Varinha', maos: 'direita', maosPermitidas: ['direita'],
    encaixe: PUNHO, pegada: PEGADA, pegadaSecundaria: null,
    envelope: { min: [-2, -4, -2], max: [2, 16, 2] },
    pontos: { efeito: [0, 15, 0], ponta: [0, 15, 0] },
    clipes: BASICOS,
  },
};

/** Lista dos ids de arquétipo, na ordem da interface. */
export const IDS_ARQUETIPOS = Object.keys(ARQUETIPOS);

/**
 * Devolve o arquétipo (ou undefined).
 * @param {string} id
 * @returns {Arquetipo | undefined}
 */
export function arquetipo(id) { return ARQUETIPOS[id]; }

/**
 * Eixos de encaixe para um lado: no lado oposto ao padrão do arquétipo, espelha em X.
 * @param {Arquetipo} a
 * @param {'direita' | 'esquerda'} lado
 * @returns {{ x: Vec3, y: Vec3, z: Vec3 }}
 */
export function encaixeDoLado(a, lado) {
  const padrao = a.maos === 'esquerda' ? 'esquerda' : 'direita';
  const { x, y, z } = a.encaixe;
  if (lado === padrao) return { x, y, z };
  const S = (v) => /** @type {Vec3} */ ([-v[0], v[1], v[2]]);
  const nx = S(x);
  return { x: /** @type {Vec3} */ ([-nx[0], -nx[1], -nx[2]]), y: S(y), z: S(z) };
}
