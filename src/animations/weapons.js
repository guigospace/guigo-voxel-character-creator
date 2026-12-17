// animations/weapons.js — animações de uso de cada arquétipo de arma (registerClips).
//
// Com arma equipada na configuração (rightWeapon / leftWeapon), substitui Idle, Walk e Run pela pose de segurar
// a arma (as de duas mãos vão de lado, na mão principal; as duas mãos só se juntam na besta, no Aim),
// troca o Attack pela variante do arquétipo e acrescenta
// Block (escudo) e Aim (arco e besta). Sem arma, não devolve nada: os clipes ficam como na base.
//
//  - sword1H: corte diagonal de uma mão           - sword2H: golpe por cima, pela direita
//  - axe2H: golpe pesado de cima, com pausa       - spear: estocada com avanço
//  - dagger: estocada rápida (dupla)              - bow: puxar e soltar a flecha (Aim: puxar e segurar)
//  - crossbow: mirar, disparar com coice (Aim: mirar e segurar)
//  - staff: magia (erguer e apontar a gema)       - wand: floreio e apontar
//  - shield: Block (erguer, sem loop: a defesa fica no fim) e, sozinho, um empurrão no Attack
//
// As poses do braço armado são escritas como ALVOS no sistema do tronco: onde fica a mão (em frações
// do comprimento do braço, a partir do ombro: x para a esquerda do personagem, y para cima, z para a
// frente) e para onde aponta a arma (`tip` = +Y da arma, `edge` = +Z da arma, opcional). Um
// solucionador acha os ângulos de Braco, Antebraco e do pulso (osso Arma{D,E}) para o esqueleto real
// do personagem, então a pose vale para todas as alturas e larguras. A mão que segura a pegada
// secundária (armas de duas mãos; no arco, a mão que puxa a corda) é posta no lugar a cada amostra;
// por isso os clipes de arma são amostrados densamente (SAMPLES_PER_SECOND por segundo).
//
// Convenções (graus, Euler XYZ local): X negativo leva braços e pernas para a frente; o tronco inclina
// para a frente com X positivo; braço direito para fora = Z negativo; Y positivo no tronco gira a frente
// para a esquerda do personagem.

import * as THREE from 'three';
import { S } from '../common.js';
import { registerClips } from './base.js';
import { weaponsInHands, fistCenter, mountQuaternion } from '../weapons/registry.js';

const SAMPLES_PER_SECOND = 30;
// braço (ombro → centro do punho) abaixo disto = corpo de braço curto (as alturas baixas, ex.: anão):
// usa a variante `short` dos alvos, quando houver. Nesses corpos as duas mãos não se encontram à
// frente do peito, então as armas de duas mãos ficam de lado e a mão secundária pode soltar (livre).
const SHORT_ARM = 12;
const D2R = Math.PI / 180;

// ---------------------------------------------------------------------------------------
// poses de cada arquétipo (no lado padrão do arquétipo; a adaga na esquerda usa o espelho)
// ---------------------------------------------------------------------------------------
// segurar / correr: alvo do braço armado (+ corpo, opcional) no Idle/Walk e no Run.
// balanco: fração do balanço de braço do andar que continua no braço armado.
// ataque: { dur, chaves }; cada chave tem t, y (quadril, m), p (ângulos dos outros ossos; ausente = 0)
// e D / E (alvo do braço armado). 'segurar' numa chave = repete a pose de segurar.
// Num alvo: meio = x medido do meio do peito (não do ombro); livre = a mão secundária (armas de duas
// mãos) solta da arma; short = { ... } substitui campos do alvo nos corpos de braço curto (SHORT_ARM).
// As armas de duas mãos ficam de lado, só na mão principal, no Idle/Walk/Run: com o envelope inteiro,
// não há lugar à frente do peito que as duas mãos alcancem sem a arma tocar tronco, barba ou chapéu.
// As poses foram ajustadas (com testes/colisao_armas.mjs) para o envelope ficar a ≥ 1 voxel do corpo.
const FREE_ARM = { BracoE: [0, 0, 4], AntebracoE: [-12, 0, 0] };
const POSES = {
  sword1H: {
    hold: { D: { hand: [-0.35, -0.75, 0.42], tip: [-0.15, 0.3, 1] } },
    run: { D: { hand: [-0.35, -0.65, 0.35], tip: [-0.2, 0.2, 1] } },
    swing: 0.35,
    attack: { dur: 0.9, keys: [
      { t: 0, hold: true, p: { AntebracoE: [-8, 0, 0] } },
      { t: 0.26, p: { Tronco: [-4, -20, 0], Cabeca: [0, 12, 0], BracoE: [-25, 0, 14], AntebracoE: [-35, 0, 0], PernaD: [8, 0, 0], PernaE: [-8, 0, 0] },
        D: { hand: [-0.72, 0.2, 0.3], tip: [-0.5, 0.75, -0.4], edge: [-0.6, -0.2, 0.4] } },
      { t: 0.36, y: -0.01, p: { Tronco: [2, -6, 0], Cabeca: [0, 4, 0], BracoE: [0, 0, 16], AntebracoE: [-30, 0, 0], PernaD: [-10, 0, 0], PernaE: [4, 0, 0], Capa: [10, 0, 0] },
        D: { hand: [-0.5, -0.42, 0.72], tip: [-0.75, 0.05, 0.65], edge: [0.65, 0, 0.75] } },
      { t: 0.46, y: -0.02, p: { Tronco: [5, 16, 0], Cabeca: [-5, -8, 0], BracoE: [12, 0, 16], AntebracoE: [-25, 0, 0], PernaD: [-22, 0, 0], PernaE: [12, 0, 0], Capa: [16, 0, 0] },
        D: { hand: [-0.05, -0.46, 0.88], tip: [0.7, -0.05, 0.7], edge: [0.7, 0, -0.7] } },
      { t: 0.6, y: -0.022, p: { Tronco: [4, 14, 0], Cabeca: [-6, -8, 0], BracoE: [16, 0, 16], AntebracoE: [-25, 0, 0], PernaD: [-22, 0, 0], PernaE: [12, 0, 0], Capa: [12, 0, 0] },
        D: { hand: [-0.15, -0.5, 0.9], tip: [0.85, -0.2, 0.5], edge: [0.5, 0, -0.85] } },
      { t: 0.76, y: -0.01, p: { Tronco: [2, 6, 0], Cabeca: [-2, -4, 0], AntebracoE: [-15, 0, 0], PernaD: [-8, 0, 0], PernaE: [4, 0, 0] },
        D: { hand: [-0.3, -0.45, 0.85], tip: [-0.1, 0.15, 1] } },
      { t: 0.9, hold: true, p: { AntebracoE: [-8, 0, 0] } },
    ] },
  },
  sword2H: {
    hold: { D: { hand: [-0.5, -0.9, 0.2], tip: [0, -0.35, -0.93], edge: [0, 1, -0.3], free: true } },
    run: { D: { hand: [-0.5, -0.85, 0.25], tip: [0, -0.3, -0.95], edge: [0, 1, -0.3], free: true } },
    swing: 0.15,
    attack: { dur: 1.2, keys: [
      { t: 0, hold: true },
      // ergue a espada pela direita, por trás do ombro (de lado, na mão direita, pelo mesmo motivo do machado)
      { t: 0.22, p: { Tronco: [-4, -6, 0], Cabeca: [0, 6, 0] },
        D: { hand: [-0.997, -0.168, 0.389], tip: [-0.517, 0.762, 0.867], edge: [-0.009, 0.857, -0.675], free: true } },
      { t: 0.42, y: 0.006, p: { Tronco: [-8, -10, 0], Cabeca: [-4, 10, 0], PernaD: [8, 0, 0], PernaE: [-8, 0, 0] },
        D: { hand: [-0.635, 0.341, 0.283], tip: [-0.179, 0.532, -0.833], edge: [-0.079, 0.558, 0.498], free: true } },
      // golpe para baixo e à frente, com o peso do corpo
      { t: 0.58, y: -0.035, p: { Tronco: [18, 4, 0], Cabeca: [-14, -4, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [20, 0, 0] },
        D: { hand: [-0.535, -0.326, 0.633], tip: [-0.076, -0.481, 0.957], edge: [0.06, -0.838, -0.656], free: true } },
      { t: 0.8, y: -0.035, p: { Tronco: [20, 4, 0], Cabeca: [-14, -4, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [16, 0, 0] },
        D: { hand: [-0.425, -0.596, 0.624], tip: [0.022, -0.716, 0.669], edge: [0.039, -0.67, -0.518], free: true } },
      { t: 1.2, hold: true },
    ] },
  },
  axe2H: {
    hold: { D: { hand: [-0.5, -0.9, 0.2], tip: [0, -0.35, -0.93], edge: [0, -0.93, 0.35], free: true } },
    run: { D: { hand: [-0.5, -0.85, 0.25], tip: [0, -0.3, -0.95], edge: [0, -0.95, 0.3], free: true } },
    swing: 0.15,
    attack: { dur: 1.4, keys: [
      { t: 0, hold: true },
      // ergue o machado pela direita, por trás do ombro, pausa e desce com todo o peso (de lado, na mão
      // direita: à frente do peito a lâmina e o cabo tocariam tronco, barba ou chapéu)
      { t: 0.25, p: { Tronco: [-4, -8, 0], Cabeca: [0, 8, 0] },
        D: { hand: [-0.688, -0.533, 0.738], tip: [-0.397, 0.653, 0.702], edge: [-0.145, 0.808, -0.647], free: true } },
      { t: 0.5, y: 0.008, p: { Tronco: [-8, -14, 0], Cabeca: [-4, 12, 0], PernaD: [10, 0, 0], PernaE: [-10, 0, 0] },
        D: { hand: [-0.824, 0.319, 0.398], tip: [0.04, 0.593, -0.536], edge: [-0.077, 0.877, 0.525], free: true } },
      { t: 0.62, y: 0.008, p: { Tronco: [-8, -16, 0], Cabeca: [-4, 14, 0], PernaD: [10, 0, 0], PernaE: [-10, 0, 0] },
        D: { hand: [-0.824, 0.319, 0.398], tip: [0.04, 0.593, -0.536], edge: [-0.077, 0.877, 0.525], free: true } },
      { t: 0.78, y: -0.05, p: { Tronco: [24, 6, 0], Cabeca: [-18, -4, 0], PernaD: [-30, 0, 0], PernaE: [20, 0, 0], Capa: [24, 0, 0] },
        D: { hand: [-0.795, -0.519, 0.895], tip: [-0.27, -0.505, 0.663], edge: [-0.214, -0.849, -0.406], free: true } },
      { t: 1.04, y: -0.05, p: { Tronco: [24, 6, 0], Cabeca: [-18, -4, 0], PernaD: [-30, 0, 0], PernaE: [20, 0, 0], Capa: [18, 0, 0] },
        D: { hand: [-0.795, -0.519, 0.895], tip: [-0.27, -0.505, 0.663], edge: [-0.214, -0.849, -0.406], free: true } },
      // volta pela direita, com o machado de cabeça para baixo
      { t: 1.2, p: { Tronco: [6, 0, 0], Cabeca: [-4, 0, 0] },
        D: { hand: [-0.596, -0.724, 0.47], tip: [-0.201, -0.822, 0.371], edge: [-0.008, 0.269, 1.02], free: true } },
      { t: 1.4, hold: true },
    ] },
  },
  spear: {
    hold: { D: { hand: [-0.36, -0.68, 0.45], tip: [0.12, 0.22, 1] } },
    run: { D: { hand: [-0.48, -0.62, 0.4], tip: [0.12, 0.35, 1] } },
    swing: 0.3,
    attack: { dur: 0.85, keys: [
      { t: 0, hold: true, p: { AntebracoE: [-8, 0, 0] } },
      { t: 0.3, y: -0.01, p: { Tronco: [0, -18, 0], Cabeca: [0, 16, 0], BracoE: [-40, 0, 10], AntebracoE: [-40, 0, 0], PernaD: [10, 0, 0], PernaE: [-14, 0, 0] },
        D: { hand: [-0.68, -0.5, -0.05], tip: [0.05, 0.12, 1] } },
      { t: 0.44, y: -0.035, p: { Tronco: [12, 14, 0], Cabeca: [-10, -12, 0], BracoE: [24, 0, 12], AntebracoE: [-20, 0, 0], PernaD: [-32, 0, 0], PernaE: [18, 0, 0], Capa: [18, 0, 0] },
        D: { hand: [-0.5, -0.39, 0.97], tip: [0.04, 0.02, 1] } },
      { t: 0.56, y: -0.035, p: { Tronco: [12, 14, 0], Cabeca: [-10, -12, 0], BracoE: [24, 0, 12], AntebracoE: [-20, 0, 0], PernaD: [-32, 0, 0], PernaE: [18, 0, 0], Capa: [14, 0, 0] },
        D: { hand: [-0.5, -0.39, 0.97], tip: [0.04, 0.02, 1] } },
      { t: 0.85, hold: true, p: { AntebracoE: [-8, 0, 0] } },
    ] },
  },
  dagger: {
    hold: { D: { hand: [-0.32, -0.6, 0.55], tip: [0, 0.38, 0.9] } },
    run: { D: { hand: [-0.34, -0.62, 0.57], tip: [0, 0.48, 0.92] } },
    swing: 0.5,
    attack: { dur: 0.55, keys: [
      { t: 0, hold: true, p: { AntebracoE: [-30, 0, 0] } },
      { t: 0.1, p: { Tronco: [0, -10, 0], Cabeca: [0, 8, 0], AntebracoE: [-40, 0, 0] }, D: { hand: [-0.422, -0.516, 0.216], tip: [0.122, -0.173, 0.816] } },
      { t: 0.18, y: -0.01, p: { Tronco: [6, 12, 0], Cabeca: [0, -10, 0], BracoE: [10, 0, 10], AntebracoE: [-40, 0, 0], PernaD: [-14, 0, 0], PernaE: [8, 0, 0] },
        D: { hand: [-0.353, -0.378, 0.839], tip: [-0.083, 0.322, 1.227] } },
      { t: 0.27, p: { Tronco: [0, -8, 0], Cabeca: [0, 6, 0], AntebracoE: [-40, 0, 0] }, D: { hand: [-0.643, -0.209, 0.082], tip: [0.267, 0.175, 0.985] } },
      { t: 0.35, y: -0.012, p: { Tronco: [8, 14, 0], Cabeca: [0, -12, 0], BracoE: [12, 0, 10], AntebracoE: [-40, 0, 0], PernaD: [-16, 0, 0], PernaE: [8, 0, 0] },
        D: { hand: [-0.476, -0.285, 0.83], tip: [0.036, -0.125, 1.006] } },
      { t: 0.55, hold: true, p: { AntebracoE: [-30, 0, 0] } },
    ] },
  },
  wand: {
    hold: { D: { hand: [-0.22, -0.74, 0.5], tip: [0, 0.43, 0.85] } },
    run: { D: { hand: [-0.34, -0.74, 0.42], tip: [-0.12, 0.63, 0.72] } },
    swing: 0.5,
    attack: { dur: 1.0, keys: [
      { t: 0, hold: true },
      { t: 0.14, p: { Tronco: [0, -8, 0], Cabeca: [0, 6, 0] }, D: { hand: [-0.365, -0.315, 0.532], tip: [-0.415, 0.482, 0.8] } },
      { t: 0.26, p: { Tronco: [0, -4, 0], Cabeca: [0, 3, 0] }, D: { hand: [-0.402, -0.262, 0.909], tip: [-0.176, 1.144, 0.618] } },
      { t: 0.38, p: { Tronco: [0, 0, 0] }, D: { hand: [-0.385, -0.12, 0.904], tip: [0.283, 0.643, 0.43] } },
      { t: 0.5, p: { Tronco: [0, -2, 0] }, D: { hand: [-0.634, -0.33, 0.694], tip: [-0.283, -0.182, 0.789] } },
      { t: 0.6, y: -0.01, p: { Tronco: [4, 10, 0], Cabeca: [0, -8, 0], PernaD: [-12, 0, 0], PernaE: [6, 0, 0] }, D: { hand: [-0.296, -0.554, 0.822], tip: [0.092, 0.078, 1.228] } },
      { t: 0.76, y: -0.01, p: { Tronco: [4, 10, 0], Cabeca: [0, -8, 0], PernaD: [-12, 0, 0], PernaE: [6, 0, 0] }, D: { hand: [-0.296, -0.554, 0.822], tip: [0.092, 0.078, 1.228] } },
      { t: 1.0, hold: true },
    ] },
  },
  staff: {
    hold: { D: { hand: [-0.66, -0.55, 0.38], tip: [-0.12, 0.88, 0.12] } },
    run: { D: { hand: [-0.64, -0.5, 0.45], tip: [-0.13, 0.85, 0.5] } },
    swing: 0.25,
    attack: { dur: 1.2, keys: [
      { t: 0, hold: true },
      { t: 0.35, y: 0.008, p: { Tronco: [-6, -10, 0], Cabeca: [-6, 8, 0], BracoE: [-50, 0, 30], AntebracoE: [-40, 0, 0] },
        D: { hand: [-0.716, 0.236, 0.661], tip: [-0.033, 1.237, 0.34] } },
      { t: 0.5, y: 0.008, p: { Tronco: [-6, -10, 0], Cabeca: [-6, 8, 0], BracoE: [-55, 0, 32], AntebracoE: [-40, 0, 0] },
        D: { hand: [-0.716, 0.236, 0.661], tip: [-0.033, 1.237, 0.34] } },
      { t: 0.68, y: -0.025, p: { Tronco: [12, 8, 0], Cabeca: [-8, -6, 0], BracoE: [-30, 0, 30], AntebracoE: [-60, 0, 0], PernaD: [-20, 0, 0], PernaE: [12, 0, 0], Capa: [14, 0, 0] },
        D: { hand: [-0.528, -0.224, 0.812], tip: [0.045, 0.482, 1.048] } },
      { t: 0.9, y: -0.025, p: { Tronco: [12, 8, 0], Cabeca: [-8, -6, 0], BracoE: [-30, 0, 30], AntebracoE: [-60, 0, 0], PernaD: [-20, 0, 0], PernaE: [12, 0, 0], Capa: [10, 0, 0] },
        D: { hand: [-0.528, -0.224, 0.812], tip: [0.045, 0.482, 1.048] } },
      { t: 1.2, hold: true },
    ] },
  },
  crossbow: {
    hold: { D: { hand: [-0.6, -0.85, 0.2], tip: [0, -0.7, 0.7], edge: [-1, 0, 0], free: true } },
    run: { D: { hand: [-0.72, -0.8, 0.25], tip: [0, -0.6, 0.8], edge: [-1, 0, 0], free: true } },
    aim: { D: { hand: [-0.45, -0.602, 0.663], tip: [0.002, -0.06, 0.988], edge: [-0.071, 0.991, 0.012], free: true }, body: { Tronco: [0.389, -2.26, -0.837], Cabeca: [0, 10, 0] } },
    swing: 0.15,
    attack: { dur: 1.0, keys: [
      { t: 0, hold: true },
      { t: 0.3, aim: true },
      { t: 0.5, aim: true },
      { t: 0.55, linear: true, p: { Tronco: [-3, -2, 0], Cabeca: [-4, 10, 0] },
        D: { hand: [-0.459, -0.552, 0.626], tip: [0.008, 0.248, 0.973], edge: [-0.07, 0.959, -0.251], free: true } },
      { t: 0.72, aim: true },
      { t: 1.0, hold: true },
    ] },
  },
  shield: {
    hold: { E: { hand: [0.57, -0.8, 0.15], tip: [0, 0.3, 1], edge: [1, 0, 0.25] } },
    run: { E: { hand: [0.57, -0.72, 0.2], tip: [0, 0.4, 1], edge: [1, 0, 0.3] } },
    block: { E: { hand: [0.016, -0.031, 0.967], tip: [0.005, 1.02, 0.01], edge: [0.011, -0.081, 0.97], short: { hand: [0.643, -0.089, 0.63], tip: [0.017, 0.986, 0.007], edge: [0.733, -0.018, 0.702] } }, body: { Tronco: [0.031, 9.381, -0.157], Cabeca: [0, -8, 0] } },
    swing: 0.3,
    attack: { dur: 0.7, keys: [
      { t: 0, hold: true, p: { AntebracoD: [-8, 0, 0] } },
      { t: 0.25, p: { Tronco: [0, 20, 0], Cabeca: [0, -16, 0], PernaE: [6, 0, 0], AntebracoD: [-20, 0, 0] }, E: { hand: [0.296, -0.139, 1], tip: [-0.083, 1.279, 0.522], edge: [0, 0, 1], short: { hand: [0.65, -0.302, 0.589], tip: [0.077, 1.011, 0.01], edge: [0.783, -0.068, 0.725] } } },
      { t: 0.38, y: -0.02, p: { Tronco: [8, -14, 0], Cabeca: [0, 10, 0], PernaE: [-24, 0, 0], PernaD: [12, 0, 0], AntebracoD: [-20, 0, 0] }, E: { hand: [-0.194, -0.139, 0.956], tip: [-0.069, 1.239, -0.03], edge: [0, 0, 1], short: { hand: [0.691, -0.101, 0.608], tip: [0.075, 0.987, -0.019], edge: [0.815, -0.052, 0.717] } } },
      { t: 0.48, y: -0.02, p: { Tronco: [8, -14, 0], Cabeca: [0, 10, 0], PernaE: [-24, 0, 0], PernaD: [12, 0, 0], AntebracoD: [-20, 0, 0] }, E: { hand: [-0.194, -0.139, 0.956], tip: [-0.069, 1.239, -0.03], edge: [0, 0, 1], short: { hand: [0.691, -0.101, 0.608], tip: [0.075, 0.987, -0.019], edge: [0.815, -0.052, 0.717] } } },
      { t: 0.7, hold: true, p: { AntebracoD: [-8, 0, 0] } },
    ] },
  },
  bow: {
    hold: { E: { hand: [0.47, -0.85, 0.22], tip: [-0.12, 0.35, 1.06], edge: [0.18, -1.02, 0.18] } },
    run: { E: { hand: [0.59, -0.8, 0.15], tip: [0, 0.28, 0.92], edge: [0.3, -1.02, 0.35] } },
    // mirar: tronco de lado (o ombro esquerdo para o alvo), braço esquerdo estendido; a mão direita vai à corda
    aim: { E: { hand: [0.544, -0.371, 0.919], tip: [-0.296, 0.797, 0.669], edge: [1.006, -0.216, 0.426], short: { hand: [0.557, -0.801, 0.779], tip: [-0.273, -0.138, 0.588], edge: [1.299, -0.085, 0.644] } }, body: { Tronco: [-1.258, -58.994, 0.56], Cabeca: [-1.621, 48.607, 2.719] } },
    swing: 0.3,
  },
};

// ---------------------------------------------------------------------------------------
// utilidades de pose
// ---------------------------------------------------------------------------------------
const smooth = (t) => t * t * (3 - 2 * t);
const addVec = (a = [0, 0, 0], b = [0, 0, 0], k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const _e = new THREE.Euler();
const quatFrom = (r, q = new THREE.Quaternion()) => q.setFromEuler(_e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));

/** Interpola chaves { t, x?, y?, z?, bowstring?, hand?, w?, p } no tempo t (suave; osso ausente = 0). */
function sampleKeys(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  const k = b.linear ? u : smooth(u);
  const p = {};
  for (const n of new Set([...Object.keys(a.p), ...Object.keys(b.p)])) {
    const ra = a.p[n] || [0, 0, 0], rb = b.p[n] || [0, 0, 0];
    p[n] = [ra[0] + (rb[0] - ra[0]) * k, ra[1] + (rb[1] - ra[1]) * k, ra[2] + (rb[2] - ra[2]) * k];
  }
  const L = (c, pad = 0) => (a[c] ?? pad) + ((b[c] ?? pad) - (a[c] ?? pad)) * k;
  const out = { t, x: L('x'), y: L('y'), z: L('z'), p };
  for (const c of ['bowstring', 'hand', 'w', 'sec']) if (c in a || c in b) out[c] = L(c, c === 'sec' ? 1 : 0);
  return out;
}

const swapSide = (n) => (/(D|E)$/.test(n) && n !== 'Tronco' ? n.slice(0, -1) + (n.endsWith('D') ? 'E' : 'D') : n);
/** Espelha ângulos (direita ↔ esquerda). */
function mirrorPose(p) { const out = {}; for (const [n, r] of Object.entries(p)) out[swapSide(n)] = [r[0], -r[1], -r[2]]; return out; }
const mirrorVec = (v) => v && [-v[0], v[1], v[2]];
const mirrorTarget = (a) => a && { ...a, hand: mirrorVec(a.hand), tip: mirrorVec(a.tip), edge: mirrorVec(a.edge), ...(a.short ? { short: mirrorTarget(a.short) } : {}) };

// ---------------------------------------------------------------------------------------
// cadeia do braço no sistema do tronco (sem mexer na cena)
// ---------------------------------------------------------------------------------------
function armChain(root, side) {
  const arm = root.getObjectByName('Braco' + side), fore = root.getObjectByName('Antebraco' + side);
  if (!arm || !fore) return null;
  const pB = arm.position.clone().divideScalar(S), pA = fore.position.clone().divideScalar(S), fist = fistCenter(fore).divideScalar(S);
  const len = pA.length() + fist.length();
  const qb = new THREE.Quaternion(), qa = new THREE.Quaternion(), v = new THREE.Vector3();
  return {
    pB, len, side,
    // centro do punho (voxels, sistema do tronco) e, se pedido, a rotação do antebraço
    hand(b, a, output = new THREE.Vector3(), qFore = null) {
      quatFrom(b, qb); quatFrom([a[0], a[1], 0], qa);
      v.copy(fist).applyQuaternion(qa).add(pA).applyQuaternion(qb).add(pB);
      if (qFore) qFore.copy(qb).multiply(qa);
      return output.copy(v);
    },
  };
}

// minimização por coordenadas com passo decrescente
function minimize(cost, x0, step0 = 24, min = 0.1) {
  let x = x0.slice(), best = cost(x);
  for (let step = step0; step >= min; step /= 2) {
    let changed = true, rounds = 0;
    while (changed && rounds++ < 40) {
      changed = false;
      for (let k = 0; k < x.length; k++) for (const s of [1, -1]) {
        const y = x.slice(); y[k] += s * step;
        const c = cost(y);
        if (c < best - 1e-10) { best = c; x = y; changed = true; }
      }
    }
  }
  return { x, cost: best };
}

// penalidades de limites do braço (sinal: +1 esquerdo, -1 direito; "para fora" = sinal·Z)
function limits(x, sign) {
  const outside = (v, a, b) => (v < a ? (a - v) ** 2 : v > b ? (v - b) ** 2 : 0);
  let p = outside(x[0], -200, 70) + outside(sign * x[2], -35, 170) + outside(x[1], -95, 95);
  p += outside(x[3], -150, 0) + outside(x[4], -90, 90);
  return p * 0.02;
}

/**
 * Solucionador do braço armado: acha [braço x,y,z, antebraço x,y, pulso x,y,z] para um alvo
 * { hand, tip, edge } no sistema do tronco.
 */
function createSolver(root, side, arch) {
  const c = armChain(root, side);
  if (!c) return null;
  const qMount = mountQuaternion(arch, side === 'D' ? 'right' : 'left');
  const sign = side === 'E' ? 1 : -1;
  const hand = new THREE.Vector3(), qA = new THREE.Quaternion(), qW = new THREE.Quaternion(), axis = new THREE.Vector3();
  const targetP = new THREE.Vector3(), targetY = new THREE.Vector3(), targetZ = new THREE.Vector3();
  const cache = new Map();
  const isShort = c.len < SHORT_ARM;
  return (target, guess) => {
    if (target.short) target = isShort ? { ...target, ...target.short, short: undefined } : { ...target, short: undefined };
    const key = JSON.stringify(target) + '|' + (guess ? guess.map((v) => v.toFixed(0)).join(',') : '');
    if (cache.has(key)) return cache.get(key);
    // hand: a partir do ombro; com mid = true, x a partir do meio do peito (armas de duas mãos)
    targetP.set(...target.hand).multiplyScalar(c.len).add(c.pB);
    if (target.mid) targetP.x -= c.pB.x;
    targetY.set(...target.tip).normalize();
    const hasEdge = !!target.edge; if (hasEdge) targetZ.set(...target.edge).normalize();
    const cost = (x) => {
      c.hand([x[0], x[1], x[2]], [x[3], x[4]], hand, qA);
      qA.multiply(quatFrom([x[5], x[6], x[7]], qW)).multiply(qMount);
      let r = hand.distanceToSquared(targetP);
      r += 60 * (1 - axis.set(0, 1, 0).applyQuaternion(qA).dot(targetY));
      if (hasEdge) r += 25 * (1 - axis.set(0, 0, 1).applyQuaternion(qA).dot(targetZ));
      r += 0.00015 * (x[5] * x[5] + x[6] * x[6] * 2 + x[7] * x[7] * 2) + 0.00005 * (x[1] * x[1] + x[4] * x[4]);
      r += limits(x, sign) + 0.02 * ((Math.abs(x[5]) > 110 ? (Math.abs(x[5]) - 110) ** 2 : 0) + (Math.abs(x[6]) > 70 ? (Math.abs(x[6]) - 70) ** 2 : 0) + (Math.abs(x[7]) > 60 ? (Math.abs(x[7]) - 60) ** 2 : 0));
      if (guess) for (let k = 0; k < 8; k++) r += 0.00003 * (x[k] - guess[k]) ** 2;
      return r;
    };
    const seeds = guess ? [guess] : [];
    seeds.push([-30, 0, -sign * 10, -60, 0, 40, 0, 0], [-90, 0, -sign * 10, -30, 0, 60, 0, 0], [-140, 0, -sign * 20, -40, 0, 0, 0, 0], [-60, 0, sign * 60, -80, 0, 0, 0, 0], [-10, 0, sign * 10, -90, 0, -40, 0, 0]);
    let best = null;
    for (const s of seeds) { const r = minimize(cost, s, guess && s === guess ? 8 : 24); if (!best || r.cost < best.cost) best = r; }
    const x = best.x.map((v) => Math.round(v * 100) / 100);
    const res = { p: { ['Braco' + side]: [x[0], x[1], x[2]], ['Antebraco' + side]: [x[3], x[4], 0], ['Arma' + side]: [x[5], x[6], x[7]] }, x, cost: best.cost };
    cache.set(key, res);
    return res;
  };
}

/**
 * Mão secundária: põe o centro do punho do lado `free` num ponto da arma presa no lado `fixed`
 * (com o punho alinhado ao cabo, +Y da arma). Trabalha no sistema do tronco.
 */
function createSecondaryHand(root, fixed, free, arch) {
  const cf = armChain(root, fixed), cl = armChain(root, free);
  if (!cf || !cl) return null;
  const qMount = mountQuaternion(arch, fixed === 'D' ? 'right' : 'left');
  const sign = free === 'E' ? 1 : -1;
  const target = new THREE.Vector3(), axisY = new THREE.Vector3(), hand = new THREE.Vector3(), q = new THREE.Quaternion(), qW = new THREE.Quaternion(), e = new THREE.Vector3();
  return (pose, point, state) => {
    const b = pose.p['Braco' + fixed] || [0, 0, 0], a = pose.p['Antebraco' + fixed] || [0, 0, 0], w = pose.p['Arma' + fixed] || [0, 0, 0];
    cf.hand(b, a, target, q);
    q.multiply(quatFrom(w, qW)).multiply(qMount);
    target.add(e.set(...point).applyQuaternion(q));
    axisY.set(0, 1, 0).applyQuaternion(q);
    const cost = (x) => {
      cl.hand([x[0], x[1], x[2]], [x[3], x[4]], hand, q);
      let r = hand.distanceToSquared(target) + 4 * (1 - e.set(0, 0, 1).applyQuaternion(q).dot(axisY));
      r += limits(x, sign) + 0.00005 * (x[1] * x[1] + x[4] * x[4]);
      return r;
    };
    let r;
    if (state.x) r = minimize(cost, state.x, 8, 0.05);
    else for (const s of [[-60, 0, -sign * 20, -70, 0], [-30, 0, -sign * 30, -100, 0], [-100, 0, -sign * 10, -40, 0]]) { const t = minimize(cost, s, 32, 0.05); if (!r || t.cost < r.cost) r = t; }
    state.x = r.x;
    cl.hand([r.x[0], r.x[1], r.x[2]], [r.x[3], r.x[4]], hand);
    state.error = Math.max(state.error || 0, hand.distanceTo(target));
    pose.p['Braco' + free] = [r.x[0], r.x[1], r.x[2]];
    pose.p['Antebraco' + free] = [r.x[3], r.x[4], 0];
    return pose;
  };
}

// ---------------------------------------------------------------------------------------
// fábrica de clipes
// ---------------------------------------------------------------------------------------
registerClips((ctx) => {
  const { root, cfg, clip, wings, tail, isFairy } = ctx;
  const hands = weaponsInHands(cfg, []);
  if (!hands.D && !hands.E) return {};
  const aD = hands.D && hands.D.archetype, aE = hands.E && hands.E.archetype;
  const both = aD && aD.hands === 'both';
  const bow = aE && aE.id === 'bow';
  const hasWeapon = { D: !!root.getObjectByName('ArmaD'), E: !!root.getObjectByName('ArmaE') };

  // solucionadores de cada mão armada e da mão secundária
  const sun = { D: aD ? createSolver(root, 'D', aD) : null, E: aE ? createSolver(root, 'E', aE) : null };
  const secondary = both ? createSecondaryHand(root, 'D', 'E', aD) : bow ? createSecondaryHand(root, 'E', 'D', aE) : null;

  // pose (definição) de um arquétipo para um lado, já espelhada quando a arma está na outra mão
  const defaultSideOf = (a) => (a.hands === 'left' ? 'E' : 'D');
  const poseDef = (a, side, name) => {
    const P = POSES[a.id], d = P[name] || P.hold;
    if (side === defaultSideOf(a)) return d;
    return { [side]: mirrorTarget(d[defaultSideOf(a)]), body: d.body && mirrorPose(d.body) };
  };
  // resolve uma definição { D|E: alvo } → ângulos do braço, do antebraço e do pulso daquele lado
  const resolve = (side, d, guess) => {
    const s = sun[side], target = d && d[side];
    if (!s || !target) return { p: {}, x: guess };
    const r = s(target, guess);
    diag.push({ side, target, cost: r.cost });
    return r;
  };
  const diag = [];

  // corda e flecha do arco
  const bowstringTop = root.getObjectByName('CordaSup'), bowstringBottom = root.getObjectByName('CordaInf'), arrow = root.getObjectByName('Flecha');
  const yNock = arrow ? arrow.position.y / S : 3.5;
  const cD = armChain(root, 'D'), drawScale = cD ? cD.len / 14.5 : 1;   // 14,5 = braço da altura média
  const short = cD ? cD.len < SHORT_ARM : false;
  // peso da mão secundária para uma definição (0 = solta: alvo.free, ou alvo.short.free num corpo de braço curto)
  const secFor = (d, L) => { const al = d && d[L]; return al && (al.free || (short && al.short && al.short.free)) ? 0 : 1; };

  // amostra uma função de pose em [0, dur], com a mão secundária posta a cada amostra
  function sample(name, dur, fn, loop = true) {
    const n = Math.max(2, Math.round(dur * SAMPLES_PER_SECOND));
    const keys = [], state = {};
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * dur, pose = fn(t);
      for (const L of ['D', 'E']) if (hasWeapon[L] && !pose.p['Arma' + L]) pose.p['Arma' + L] = [0, 0, 0];
      if (secondary && both && (pose.sec ?? 1) > 0) {
        const k = pose.sec ?? 1, loose = { BracoE: pose.p.BracoE || [0, 0, 0], AntebracoE: pose.p.AntebracoE || [0, 0, 0] };
        const error = state.error;
        secondary(pose, aD.secondaryGrip, state);
        if (k < 0.999) state.error = error;   // o erro só conta com a mão inteira na arma
        if (k < 1) for (const nn of ['BracoE', 'AntebracoE']) pose.p[nn] = loose[nn].map((v, j) => v + (pose.p[nn][j] - v) * k);
      }
      if (secondary && bow && pose.w > 0) {
        const loose = { BracoD: pose.p.BracoD || [0, 0, 0], AntebracoD: pose.p.AntebracoD || [0, 0, 0] };
        const error = state.error;
        secondary(pose, [0, yNock, aE.secondaryGrip[2] - (pose.hand || 0) * drawScale], state);
        if (pose.w < 0.999) state.error = error;
        for (const nn of ['BracoD', 'AntebracoD']) pose.p[nn] = loose[nn].map((v, j) => v + (pose.p[nn][j] - v) * pose.w);
      }
      keys.push(pose);
    }
    const c = clip(name, dur, keys, loop);
    if (bow) bowTracks(c, keys);
    if (state.error !== undefined) c.userData.secondaryHandError = state.error;
    return c;
  }

  // pose.bowstring = quanto a corda foi puxada (voxels); pose.arrow = flecha visível
  function bowTracks(c, keys) {
    const times = keys.map((k) => k.t);
    for (const bone of [bowstringTop, bowstringBottom]) {
      if (!bone) continue;
      const yT = bone.position.y / S, zT = bone.position.z / S, L = Math.abs(yT), zc = aE.secondaryGrip[2];
      const qs = [], es = [], top = yT > 0;
      for (const k of keys) {
        const dy = yNock - yT, dz = zc - (k.bowstring || 0) * drawScale - zT, n = Math.hypot(dy, dz);
        // a metade em repouso aponta para -Y (a de cima) ou +Y (a de baixo): gira em X até o entalhe e estica em Y
        const ang = top ? Math.atan2(-dz, -dy) : Math.atan2(dz, dy);
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ang);
        qs.push(q.x, q.y, q.z, q.w); es.push(1, n / L, 1);
      }
      c.tracks.push(new THREE.QuaternionKeyframeTrack(bone.name + '.quaternion', times, qs));
      c.tracks.push(new THREE.VectorKeyframeTrack(bone.name + '.scale', times, es));
    }
    if (arrow) {
      const y = arrow.position.y, z0 = arrow.position.z / S;
      c.tracks.push(new THREE.VectorKeyframeTrack('Flecha.position', times, keys.flatMap((k) => [0, y, (z0 - (k.bowstring || 0) * drawScale) * S])));
      c.tracks.push(new THREE.BooleanKeyframeTrack('Flecha.visible', times, keys.map((k) => !!k.arrow)));
    }
  }

  // ---------- poses de segurar ----------
  const sides = [];
  if (aD) sides.push(['D', aD]);
  if (aE) sides.push(['E', aE]);
  const hold = {}, run = {}, holdBody = {}, runBody = {};
  for (const [L, a] of sides) {
    const ds = poseDef(a, L, 'hold'), dc = poseDef(a, L, 'run');
    const rs = resolve(L, ds);
    hold[L] = rs.p; run[L] = resolve(L, dc, rs.x).p;
    if (L === 'D' || !aD) { Object.assign(holdBody, ds.body || {}); Object.assign(runBody, dc.body || {}); }
  }
  const secHold = aD ? secFor(poseDef(aD, 'D', 'hold'), 'D') : 1, secRun = aD ? secFor(poseDef(aD, 'D', 'run'), 'D') : 1;
  const swingScale = { D: aD ? POSES[aD.id].swing : 1, E: aE ? POSES[aE.id].swing : 1 };

  // ---------- Idle / Walk / Run: corpo da base + braços segurando ----------
  const withArms = (p, heldPose, oscD, oscE) => {
    for (const [L, angles] of Object.entries(heldPose)) for (const [n, r] of Object.entries(angles)) p[n] = n.startsWith('Braco') ? addVec(r, [L === 'D' ? oscD : oscE, 0, 0]) : r.slice();
    return p;
  };
  function idle(t) {
    const f = t / 2, ang = f * Math.PI * 2, b = Math.sin(ang), c = (1 - Math.cos(ang)) / 2;
    const p = {
      Tronco: [1.5 * c, 0, 0], Cabeca: [-1.5 * b, 0, 0],
      BracoD: [-2 * b, 0, -3], BracoE: [2 * b, 0, 3], AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0], Capa: [3 + 2 * b, 0, 0],
      ...wings(f, isFairy), ...tail(f),
    };
    for (const [n, r] of Object.entries(holdBody)) p[n] = addVec(p[n], r);
    return { t, y: -0.006 * c, sec: secHold, p: withArms(p, hold, -1.5 * b, 1.5 * b) };
  }
  function step(dur, leg, arm, fore, rise, lean, cape, heldPose, body, sec) {
    return (t) => {
      const f = t / dur, ph = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI * 2));
      const p = {
        PernaD: [-leg * ph, 0, 0], PernaE: [leg * ph, 0, 0], BracoD: [arm * ph, 0, -4], BracoE: [-arm * ph, 0, 4],
        AntebracoD: [-fore, 0, 0], AntebracoE: [-fore, 0, 0], Tronco: [lean, 3 * ph, 0], Cabeca: [-lean * 0.5, -3 * ph, 0],
        Capa: [cape + 4 * up, 0, 3 * ph], ...wings(f, isFairy), ...tail(f, 1),
      };
      for (const [n, r] of Object.entries(body)) p[n] = addVec(p[n], r);
      return { t, y: rise * up, sec, p: withArms(p, heldPose, arm * ph * swingScale.D, -arm * ph * swingScale.E) };
    };
  }
  const out = {
    Idle: sample('Idle', 2, idle),
    Walk: sample('Walk', 1, step(1, 28, 17, 12, 0.02, 0, 14, hold, holdBody, secHold)),
    Run: sample('Run', 0.66, step(0.66, 45, 40, 70, 0.035, 10, 34, run, runBody, secRun)),
  };

  // ---------- chaves com alvos → chaves com ângulos ----------
  // (a outra mão, se tiver arma própria, continua na pose de segurar)
  function keysFor(a, side, list) {
    const other = side === 'D' ? 'E' : 'D';
    const mirror = side !== defaultSideOf(a);
    let guess = resolve(side, poseDef(a, side, 'hold')).x;
    return list.map((k0) => {
      const pk = mirror ? mirrorPose(k0.p || {}) : { ...(k0.p || {}) };
      const k = { ...k0, p: {} };
      let def = k0[defaultSideOf(a)] ? { [side]: mirror ? mirrorTarget(k0[defaultSideOf(a)]) : k0[defaultSideOf(a)] } : null;
      for (const name of ['hold', 'aim', 'block']) if (k0[name]) { def = poseDef(a, side, name); Object.assign(k.p, def.body || {}); }
      Object.assign(k.p, pk);
      if (def) { const r = resolve(side, def, guess); Object.assign(k.p, r.p); guess = r.x; if (!('sec' in k0)) k.sec = secFor(def, side); }
      if (hold[other]) Object.assign(k.p, hold[other]);
      return k;
    });
  }

  // ---------- Attack ----------
  const [attackSide, attackArch] = aD ? ['D', aD] : ['E', aE];
  if (attackArch.id === 'bow') {
    out.Attack = sample('Attack', 1.3, bowAttack(false), false);
    out.Aim = sample('Aim', 0.8, bowAttack(true), false);
  } else {
    const A = POSES[attackArch.id].attack;
    const ch = keysFor(attackArch, attackSide, A.keys);
    if (!aE && attackSide === 'D' && !both) for (const k of ch) for (const [n, r] of Object.entries(FREE_ARM)) if (!k.p[n]) k.p[n] = r.slice();
    out.Attack = sample('Attack', A.dur, (t) => sampleKeys(ch, t), false);
  }
  // ---------- Aim (besta) ----------
  if (aD && aD.id === 'crossbow') {
    const ch = keysFor(aD, 'D', [{ t: 0, hold: true }, { t: 0.45, aim: true }]);
    out.Aim = sample('Aim', 0.45, (t) => sampleKeys(ch, t), false);
  }
  // ---------- Block (escudo) ----------
  if (aE && aE.id === 'shield') {
    const ch = keysFor(aE, 'E', [{ t: 0, hold: true, p: { AntebracoD: [-8, 0, 0] } }, { t: 0.3, y: -0.012, block: true, p: { PernaE: [-10, 0, 0], PernaD: [6, 0, 0], AntebracoD: [-20, 0, 0] } }]);
    out.Block = sample('Block', 0.3, (t) => sampleKeys(ch, t), false);
  }

  // arco: preparar, puxar, (segurar), soltar, voltar. aimOnly = Aim (termina puxado).
  // bowstring = quanto a corda está puxada; hand = quanto a mão direita está atrás do arco (voxels);
  // w = peso da mão direita na corda (0 = braço solto, 1 = mão no entalhe)
  function bowAttack(aimOnly) {
    const sg = keysFor(aE, 'E', [{ t: 0, hold: true }])[0].p;
    const mi = keysFor(aE, 'E', [{ t: 0, aim: true }])[0].p;
    const release = { ...mi, BracoE: addVec(mi.BracoE, [-4, 0, 0]), ArmaE: addVec(mi.ArmaE, [6, 0, 0]) };
    const free = { BracoD: [0, 0, -4], AntebracoD: [-15, 0, 0] };
    const k = aimOnly
      ? [{ t: 0, p: { ...sg, ...free }, bowstring: 0, hand: 0, w: 0 }, { t: 0.35, p: mi, bowstring: 0, hand: 0, w: 1 }, { t: 0.8, p: mi, bowstring: 16, hand: 16, w: 1 }]
      : [{ t: 0, p: { ...sg, ...free }, bowstring: 0, hand: 0, w: 0 }, { t: 0.3, p: mi, bowstring: 0, hand: 0, w: 1 }, { t: 0.65, p: mi, bowstring: 16, hand: 16, w: 1 },
         { t: 0.8, p: mi, bowstring: 16, hand: 16, w: 1 }, { t: 0.83, linear: true, p: release, bowstring: 0, hand: 18, w: 1 },
         { t: 1.0, p: mi, bowstring: 0, hand: 14, w: 1 }, { t: 1.3, p: { ...sg, ...free }, bowstring: 0, hand: 0, w: 0 }];
    const tArrow = k[1].t - 0.06, tRelease = aimOnly ? Infinity : 0.815;
    return (t) => {
      const pose = sampleKeys(k, t);
      pose.arrow = t >= tArrow && t < tRelease;
      return pose;
    };
  }

  // diagnóstico: custo dos alvos (≈ voxels² de erro da mão + desalinhamento da arma)
  for (const c of Object.values(out)) c.userData.targets = diag;
  return out;
}, { name: 'weapons', priority: 100 });

/** Poses (alvos) de cada arquétipo, para consulta. */
export { POSES as WEAPON_POSES };
