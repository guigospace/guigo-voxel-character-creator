// animacoes/armas.js — animações de uso de cada arquétipo de arma (registrarClipes).
//
// Com arma equipada na configuração (armaD / armaE), substitui Idle, Walk e Run pela pose de segurar
// a arma (as de duas mãos vão de lado, na mão principal; as duas mãos só se juntam na besta, no Aim),
// troca o Attack pela variante do arquétipo e acrescenta
// Block (escudo) e Aim (arco e besta). Sem arma, não devolve nada: os clipes ficam como na base.
//
//  - espada1M: corte diagonal de uma mão          - espada2M: golpe por cima, pela direita
//  - machado2M: golpe pesado de cima, com pausa   - lanca: estocada com avanço
//  - adaga: estocada rápida (dupla)               - arco: puxar e soltar a flecha (Aim: puxar e segurar)
//  - besta: mirar, disparar com coice (Aim: mirar e segurar)
//  - cajado: magia (erguer e apontar a gema)      - varinha: floreio e apontar
//  - escudo: Block (erguer, sem loop: a defesa fica no fim) e, sozinho, um empurrão no Attack
//
// As poses do braço armado são escritas como ALVOS no sistema do tronco: onde fica a mão (em frações
// do comprimento do braço, a partir do ombro: x para a esquerda do personagem, y para cima, z para a
// frente) e para onde aponta a arma (`ponta` = +Y da arma, `fio` = +Z da arma, opcional). Um
// solucionador acha os ângulos de Braco, Antebraco e do pulso (osso Arma{D,E}) para o esqueleto real
// do personagem, então a pose vale para todas as alturas e larguras. A mão que segura a pegada
// secundária (armas de duas mãos; no arco, a mão que puxa a corda) é posta no lugar a cada amostra;
// por isso os clipes de arma são amostrados densamente (AMOSTRAS por segundo).
//
// Convenções (graus, Euler XYZ local): X negativo leva braços e pernas para a frente; o tronco inclina
// para a frente com X positivo; braço direito para fora = Z negativo; Y positivo no tronco gira a frente
// para a esquerda do personagem.

import * as THREE from 'three';
import { S } from '../comum.js';
import { registrarClipes } from './base.js';
import { armasDasMaos, centroDoPunho, quaternionEncaixe } from '../armas/registro.js';

const AMOSTRAS = 30;
// braço (ombro → centro do punho) abaixo disto = corpo de braço curto (as alturas baixas, ex.: anão):
// usa a variante `curto` dos alvos, quando houver. Nesses corpos as duas mãos não se encontram à
// frente do peito, então as armas de duas mãos ficam de lado e a mão secundária pode soltar (livre).
const BRACO_CURTO = 12;
const D2R = Math.PI / 180;

// ---------------------------------------------------------------------------------------
// poses de cada arquétipo (no lado padrão do arquétipo; a adaga na esquerda usa o espelho)
// ---------------------------------------------------------------------------------------
// segurar / correr: alvo do braço armado (+ corpo, opcional) no Idle/Walk e no Run.
// balanco: fração do balanço de braço do andar que continua no braço armado.
// ataque: { dur, chaves }; cada chave tem t, y (quadril, m), p (ângulos dos outros ossos; ausente = 0)
// e D / E (alvo do braço armado). 'segurar' numa chave = repete a pose de segurar.
// Num alvo: meio = x medido do meio do peito (não do ombro); livre = a mão secundária (armas de duas
// mãos) solta da arma; curto = { ... } substitui campos do alvo nos corpos de braço curto (BRACO_CURTO).
// As armas de duas mãos ficam de lado, só na mão principal, no Idle/Walk/Run: com o envelope inteiro,
// não há lugar à frente do peito que as duas mãos alcancem sem a arma tocar tronco, barba ou chapéu.
// As poses foram ajustadas (com testes/colisao_armas.mjs) para o envelope ficar a ≥ 1 voxel do corpo.
const BRACO_LIVRE = { BracoE: [0, 0, 4], AntebracoE: [-12, 0, 0] };
const POSES = {
  espada1M: {
    segurar: { D: { mao: [-0.35, -0.75, 0.42], ponta: [-0.15, 0.3, 1] } },
    correr: { D: { mao: [-0.35, -0.65, 0.35], ponta: [-0.2, 0.2, 1] } },
    balanco: 0.35,
    ataque: { dur: 0.9, chaves: [
      { t: 0, segurar: true, p: { AntebracoE: [-8, 0, 0] } },
      { t: 0.26, p: { Tronco: [-4, -20, 0], Cabeca: [0, 12, 0], BracoE: [-25, 0, 14], AntebracoE: [-35, 0, 0], PernaD: [8, 0, 0], PernaE: [-8, 0, 0] },
        D: { mao: [-0.72, 0.2, 0.3], ponta: [-0.5, 0.75, -0.4], fio: [-0.6, -0.2, 0.4] } },
      { t: 0.36, y: -0.01, p: { Tronco: [2, -6, 0], Cabeca: [0, 4, 0], BracoE: [0, 0, 16], AntebracoE: [-30, 0, 0], PernaD: [-10, 0, 0], PernaE: [4, 0, 0], Capa: [10, 0, 0] },
        D: { mao: [-0.5, -0.42, 0.72], ponta: [-0.75, 0.05, 0.65], fio: [0.65, 0, 0.75] } },
      { t: 0.46, y: -0.02, p: { Tronco: [5, 16, 0], Cabeca: [-5, -8, 0], BracoE: [12, 0, 16], AntebracoE: [-25, 0, 0], PernaD: [-22, 0, 0], PernaE: [12, 0, 0], Capa: [16, 0, 0] },
        D: { mao: [-0.05, -0.46, 0.88], ponta: [0.7, -0.05, 0.7], fio: [0.7, 0, -0.7] } },
      { t: 0.6, y: -0.022, p: { Tronco: [4, 14, 0], Cabeca: [-6, -8, 0], BracoE: [16, 0, 16], AntebracoE: [-25, 0, 0], PernaD: [-22, 0, 0], PernaE: [12, 0, 0], Capa: [12, 0, 0] },
        D: { mao: [-0.15, -0.5, 0.9], ponta: [0.85, -0.2, 0.5], fio: [0.5, 0, -0.85] } },
      { t: 0.76, y: -0.01, p: { Tronco: [2, 6, 0], Cabeca: [-2, -4, 0], AntebracoE: [-15, 0, 0], PernaD: [-8, 0, 0], PernaE: [4, 0, 0] },
        D: { mao: [-0.3, -0.45, 0.85], ponta: [-0.1, 0.15, 1] } },
      { t: 0.9, segurar: true, p: { AntebracoE: [-8, 0, 0] } },
    ] },
  },
  espada2M: {
    segurar: { D: { mao: [-0.5, -0.9, 0.2], ponta: [0, -0.35, -0.93], fio: [0, 1, -0.3], livre: true } },
    correr: { D: { mao: [-0.5, -0.85, 0.25], ponta: [0, -0.3, -0.95], fio: [0, 1, -0.3], livre: true } },
    balanco: 0.15,
    ataque: { dur: 1.2, chaves: [
      { t: 0, segurar: true },
      // ergue a espada pela direita, por trás do ombro (de lado, na mão direita, pelo mesmo motivo do machado)
      { t: 0.22, p: { Tronco: [-4, -6, 0], Cabeca: [0, 6, 0] },
        D: { mao: [-0.997, -0.168, 0.389], ponta: [-0.517, 0.762, 0.867], fio: [-0.009, 0.857, -0.675], livre: true } },
      { t: 0.42, y: 0.006, p: { Tronco: [-8, -10, 0], Cabeca: [-4, 10, 0], PernaD: [8, 0, 0], PernaE: [-8, 0, 0] },
        D: { mao: [-0.635, 0.341, 0.283], ponta: [-0.179, 0.532, -0.833], fio: [-0.079, 0.558, 0.498], livre: true } },
      // golpe para baixo e à frente, com o peso do corpo
      { t: 0.58, y: -0.035, p: { Tronco: [18, 4, 0], Cabeca: [-14, -4, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [20, 0, 0] },
        D: { mao: [-0.535, -0.326, 0.633], ponta: [-0.076, -0.481, 0.957], fio: [0.06, -0.838, -0.656], livre: true } },
      { t: 0.8, y: -0.035, p: { Tronco: [20, 4, 0], Cabeca: [-14, -4, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [16, 0, 0] },
        D: { mao: [-0.425, -0.596, 0.624], ponta: [0.022, -0.716, 0.669], fio: [0.039, -0.67, -0.518], livre: true } },
      { t: 1.2, segurar: true },
    ] },
  },
  machado2M: {
    segurar: { D: { mao: [-0.5, -0.9, 0.2], ponta: [0, -0.35, -0.93], fio: [0, -0.93, 0.35], livre: true } },
    correr: { D: { mao: [-0.5, -0.85, 0.25], ponta: [0, -0.3, -0.95], fio: [0, -0.95, 0.3], livre: true } },
    balanco: 0.15,
    ataque: { dur: 1.4, chaves: [
      { t: 0, segurar: true },
      // ergue o machado pela direita, por trás do ombro, pausa e desce com todo o peso (de lado, na mão
      // direita: à frente do peito a lâmina e o cabo tocariam tronco, barba ou chapéu)
      { t: 0.25, p: { Tronco: [-4, -8, 0], Cabeca: [0, 8, 0] },
        D: { mao: [-0.688, -0.533, 0.738], ponta: [-0.397, 0.653, 0.702], fio: [-0.145, 0.808, -0.647], livre: true } },
      { t: 0.5, y: 0.008, p: { Tronco: [-8, -14, 0], Cabeca: [-4, 12, 0], PernaD: [10, 0, 0], PernaE: [-10, 0, 0] },
        D: { mao: [-0.824, 0.319, 0.398], ponta: [0.04, 0.593, -0.536], fio: [-0.077, 0.877, 0.525], livre: true } },
      { t: 0.62, y: 0.008, p: { Tronco: [-8, -16, 0], Cabeca: [-4, 14, 0], PernaD: [10, 0, 0], PernaE: [-10, 0, 0] },
        D: { mao: [-0.824, 0.319, 0.398], ponta: [0.04, 0.593, -0.536], fio: [-0.077, 0.877, 0.525], livre: true } },
      { t: 0.78, y: -0.05, p: { Tronco: [24, 6, 0], Cabeca: [-18, -4, 0], PernaD: [-30, 0, 0], PernaE: [20, 0, 0], Capa: [24, 0, 0] },
        D: { mao: [-0.795, -0.519, 0.895], ponta: [-0.27, -0.505, 0.663], fio: [-0.214, -0.849, -0.406], livre: true } },
      { t: 1.04, y: -0.05, p: { Tronco: [24, 6, 0], Cabeca: [-18, -4, 0], PernaD: [-30, 0, 0], PernaE: [20, 0, 0], Capa: [18, 0, 0] },
        D: { mao: [-0.795, -0.519, 0.895], ponta: [-0.27, -0.505, 0.663], fio: [-0.214, -0.849, -0.406], livre: true } },
      // volta pela direita, com o machado de cabeça para baixo
      { t: 1.2, p: { Tronco: [6, 0, 0], Cabeca: [-4, 0, 0] },
        D: { mao: [-0.596, -0.724, 0.47], ponta: [-0.201, -0.822, 0.371], fio: [-0.008, 0.269, 1.02], livre: true } },
      { t: 1.4, segurar: true },
    ] },
  },
  lanca: {
    segurar: { D: { mao: [-0.36, -0.68, 0.45], ponta: [0.12, 0.22, 1] } },
    correr: { D: { mao: [-0.48, -0.62, 0.4], ponta: [0.12, 0.35, 1] } },
    balanco: 0.3,
    ataque: { dur: 0.85, chaves: [
      { t: 0, segurar: true, p: { AntebracoE: [-8, 0, 0] } },
      { t: 0.3, y: -0.01, p: { Tronco: [0, -18, 0], Cabeca: [0, 16, 0], BracoE: [-40, 0, 10], AntebracoE: [-40, 0, 0], PernaD: [10, 0, 0], PernaE: [-14, 0, 0] },
        D: { mao: [-0.68, -0.5, -0.05], ponta: [0.05, 0.12, 1] } },
      { t: 0.44, y: -0.035, p: { Tronco: [12, 14, 0], Cabeca: [-10, -12, 0], BracoE: [24, 0, 12], AntebracoE: [-20, 0, 0], PernaD: [-32, 0, 0], PernaE: [18, 0, 0], Capa: [18, 0, 0] },
        D: { mao: [-0.5, -0.39, 0.97], ponta: [0.04, 0.02, 1] } },
      { t: 0.56, y: -0.035, p: { Tronco: [12, 14, 0], Cabeca: [-10, -12, 0], BracoE: [24, 0, 12], AntebracoE: [-20, 0, 0], PernaD: [-32, 0, 0], PernaE: [18, 0, 0], Capa: [14, 0, 0] },
        D: { mao: [-0.5, -0.39, 0.97], ponta: [0.04, 0.02, 1] } },
      { t: 0.85, segurar: true, p: { AntebracoE: [-8, 0, 0] } },
    ] },
  },
  adaga: {
    segurar: { D: { mao: [-0.32, -0.6, 0.55], ponta: [0, 0.38, 0.9] } },
    correr: { D: { mao: [-0.34, -0.62, 0.57], ponta: [0, 0.48, 0.92] } },
    balanco: 0.5,
    ataque: { dur: 0.55, chaves: [
      { t: 0, segurar: true, p: { AntebracoE: [-30, 0, 0] } },
      { t: 0.1, p: { Tronco: [0, -10, 0], Cabeca: [0, 8, 0], AntebracoE: [-40, 0, 0] }, D: { mao: [-0.422, -0.516, 0.216], ponta: [0.122, -0.173, 0.816] } },
      { t: 0.18, y: -0.01, p: { Tronco: [6, 12, 0], Cabeca: [0, -10, 0], BracoE: [10, 0, 10], AntebracoE: [-40, 0, 0], PernaD: [-14, 0, 0], PernaE: [8, 0, 0] },
        D: { mao: [-0.353, -0.378, 0.839], ponta: [-0.083, 0.322, 1.227] } },
      { t: 0.27, p: { Tronco: [0, -8, 0], Cabeca: [0, 6, 0], AntebracoE: [-40, 0, 0] }, D: { mao: [-0.643, -0.209, 0.082], ponta: [0.267, 0.175, 0.985] } },
      { t: 0.35, y: -0.012, p: { Tronco: [8, 14, 0], Cabeca: [0, -12, 0], BracoE: [12, 0, 10], AntebracoE: [-40, 0, 0], PernaD: [-16, 0, 0], PernaE: [8, 0, 0] },
        D: { mao: [-0.476, -0.285, 0.83], ponta: [0.036, -0.125, 1.006] } },
      { t: 0.55, segurar: true, p: { AntebracoE: [-30, 0, 0] } },
    ] },
  },
  varinha: {
    segurar: { D: { mao: [-0.22, -0.74, 0.5], ponta: [0, 0.43, 0.85] } },
    correr: { D: { mao: [-0.34, -0.74, 0.42], ponta: [-0.12, 0.63, 0.72] } },
    balanco: 0.5,
    ataque: { dur: 1.0, chaves: [
      { t: 0, segurar: true },
      { t: 0.14, p: { Tronco: [0, -8, 0], Cabeca: [0, 6, 0] }, D: { mao: [-0.365, -0.315, 0.532], ponta: [-0.415, 0.482, 0.8] } },
      { t: 0.26, p: { Tronco: [0, -4, 0], Cabeca: [0, 3, 0] }, D: { mao: [-0.402, -0.262, 0.909], ponta: [-0.176, 1.144, 0.618] } },
      { t: 0.38, p: { Tronco: [0, 0, 0] }, D: { mao: [-0.385, -0.12, 0.904], ponta: [0.283, 0.643, 0.43] } },
      { t: 0.5, p: { Tronco: [0, -2, 0] }, D: { mao: [-0.634, -0.33, 0.694], ponta: [-0.283, -0.182, 0.789] } },
      { t: 0.6, y: -0.01, p: { Tronco: [4, 10, 0], Cabeca: [0, -8, 0], PernaD: [-12, 0, 0], PernaE: [6, 0, 0] }, D: { mao: [-0.296, -0.554, 0.822], ponta: [0.092, 0.078, 1.228] } },
      { t: 0.76, y: -0.01, p: { Tronco: [4, 10, 0], Cabeca: [0, -8, 0], PernaD: [-12, 0, 0], PernaE: [6, 0, 0] }, D: { mao: [-0.296, -0.554, 0.822], ponta: [0.092, 0.078, 1.228] } },
      { t: 1.0, segurar: true },
    ] },
  },
  cajado: {
    segurar: { D: { mao: [-0.66, -0.55, 0.38], ponta: [-0.12, 0.88, 0.12] } },
    correr: { D: { mao: [-0.64, -0.5, 0.45], ponta: [-0.13, 0.85, 0.5] } },
    balanco: 0.25,
    ataque: { dur: 1.2, chaves: [
      { t: 0, segurar: true },
      { t: 0.35, y: 0.008, p: { Tronco: [-6, -10, 0], Cabeca: [-6, 8, 0], BracoE: [-50, 0, 30], AntebracoE: [-40, 0, 0] },
        D: { mao: [-0.716, 0.236, 0.661], ponta: [-0.033, 1.237, 0.34] } },
      { t: 0.5, y: 0.008, p: { Tronco: [-6, -10, 0], Cabeca: [-6, 8, 0], BracoE: [-55, 0, 32], AntebracoE: [-40, 0, 0] },
        D: { mao: [-0.716, 0.236, 0.661], ponta: [-0.033, 1.237, 0.34] } },
      { t: 0.68, y: -0.025, p: { Tronco: [12, 8, 0], Cabeca: [-8, -6, 0], BracoE: [-30, 0, 30], AntebracoE: [-60, 0, 0], PernaD: [-20, 0, 0], PernaE: [12, 0, 0], Capa: [14, 0, 0] },
        D: { mao: [-0.528, -0.224, 0.812], ponta: [0.045, 0.482, 1.048] } },
      { t: 0.9, y: -0.025, p: { Tronco: [12, 8, 0], Cabeca: [-8, -6, 0], BracoE: [-30, 0, 30], AntebracoE: [-60, 0, 0], PernaD: [-20, 0, 0], PernaE: [12, 0, 0], Capa: [10, 0, 0] },
        D: { mao: [-0.528, -0.224, 0.812], ponta: [0.045, 0.482, 1.048] } },
      { t: 1.2, segurar: true },
    ] },
  },
  besta: {
    segurar: { D: { mao: [-0.6, -0.85, 0.2], ponta: [0, -0.7, 0.7], fio: [-1, 0, 0], livre: true } },
    correr: { D: { mao: [-0.72, -0.8, 0.25], ponta: [0, -0.6, 0.8], fio: [-1, 0, 0], livre: true } },
    mirar: { D: { mao: [-0.45, -0.602, 0.663], ponta: [0.002, -0.06, 0.988], fio: [-0.071, 0.991, 0.012], livre: true }, corpo: { Tronco: [0.389, -2.26, -0.837], Cabeca: [0, 10, 0] } },
    balanco: 0.15,
    ataque: { dur: 1.0, chaves: [
      { t: 0, segurar: true },
      { t: 0.3, mirar: true },
      { t: 0.5, mirar: true },
      { t: 0.55, linear: true, p: { Tronco: [-3, -2, 0], Cabeca: [-4, 10, 0] },
        D: { mao: [-0.459, -0.552, 0.626], ponta: [0.008, 0.248, 0.973], fio: [-0.07, 0.959, -0.251], livre: true } },
      { t: 0.72, mirar: true },
      { t: 1.0, segurar: true },
    ] },
  },
  escudo: {
    segurar: { E: { mao: [0.57, -0.8, 0.15], ponta: [0, 0.3, 1], fio: [1, 0, 0.25] } },
    correr: { E: { mao: [0.57, -0.72, 0.2], ponta: [0, 0.4, 1], fio: [1, 0, 0.3] } },
    defender: { E: { mao: [0.016, -0.031, 0.967], ponta: [0.005, 1.02, 0.01], fio: [0.011, -0.081, 0.97], curto: { mao: [0.643, -0.089, 0.63], ponta: [0.017, 0.986, 0.007], fio: [0.733, -0.018, 0.702] } }, corpo: { Tronco: [0.031, 9.381, -0.157], Cabeca: [0, -8, 0] } },
    balanco: 0.3,
    ataque: { dur: 0.7, chaves: [
      { t: 0, segurar: true, p: { AntebracoD: [-8, 0, 0] } },
      { t: 0.25, p: { Tronco: [0, 20, 0], Cabeca: [0, -16, 0], PernaE: [6, 0, 0], AntebracoD: [-20, 0, 0] }, E: { mao: [0.296, -0.139, 1], ponta: [-0.083, 1.279, 0.522], fio: [0, 0, 1], curto: { mao: [0.65, -0.302, 0.589], ponta: [0.077, 1.011, 0.01], fio: [0.783, -0.068, 0.725] } } },
      { t: 0.38, y: -0.02, p: { Tronco: [8, -14, 0], Cabeca: [0, 10, 0], PernaE: [-24, 0, 0], PernaD: [12, 0, 0], AntebracoD: [-20, 0, 0] }, E: { mao: [-0.194, -0.139, 0.956], ponta: [-0.069, 1.239, -0.03], fio: [0, 0, 1], curto: { mao: [0.691, -0.101, 0.608], ponta: [0.075, 0.987, -0.019], fio: [0.815, -0.052, 0.717] } } },
      { t: 0.48, y: -0.02, p: { Tronco: [8, -14, 0], Cabeca: [0, 10, 0], PernaE: [-24, 0, 0], PernaD: [12, 0, 0], AntebracoD: [-20, 0, 0] }, E: { mao: [-0.194, -0.139, 0.956], ponta: [-0.069, 1.239, -0.03], fio: [0, 0, 1], curto: { mao: [0.691, -0.101, 0.608], ponta: [0.075, 0.987, -0.019], fio: [0.815, -0.052, 0.717] } } },
      { t: 0.7, segurar: true, p: { AntebracoD: [-8, 0, 0] } },
    ] },
  },
  arco: {
    segurar: { E: { mao: [0.47, -0.85, 0.22], ponta: [-0.12, 0.35, 1.06], fio: [0.18, -1.02, 0.18] } },
    correr: { E: { mao: [0.59, -0.8, 0.15], ponta: [0, 0.28, 0.92], fio: [0.3, -1.02, 0.35] } },
    // mirar: tronco de lado (o ombro esquerdo para o alvo), braço esquerdo estendido; a mão direita vai à corda
    mirar: { E: { mao: [0.544, -0.371, 0.919], ponta: [-0.296, 0.797, 0.669], fio: [1.006, -0.216, 0.426], curto: { mao: [0.557, -0.801, 0.779], ponta: [-0.273, -0.138, 0.588], fio: [1.299, -0.085, 0.644] } }, corpo: { Tronco: [-1.258, -58.994, 0.56], Cabeca: [-1.621, 48.607, 2.719] } },
    balanco: 0.3,
  },
};

// ---------------------------------------------------------------------------------------
// utilidades de pose
// ---------------------------------------------------------------------------------------
const suave = (t) => t * t * (3 - 2 * t);
const somar = (a = [0, 0, 0], b = [0, 0, 0], k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const _e = new THREE.Euler();
const qDe = (r, q = new THREE.Quaternion()) => q.setFromEuler(_e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));

/** Interpola chaves { t, x?, y?, z?, corda?, mao?, w?, p } no tempo t (suave; osso ausente = 0). */
function amostrarChaves(chaves, t) {
  let i = 0;
  while (i < chaves.length - 2 && t > chaves[i + 1].t) i++;
  const a = chaves[i], b = chaves[Math.min(i + 1, chaves.length - 1)];
  const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  const k = b.linear ? u : suave(u);
  const p = {};
  for (const n of new Set([...Object.keys(a.p), ...Object.keys(b.p)])) {
    const ra = a.p[n] || [0, 0, 0], rb = b.p[n] || [0, 0, 0];
    p[n] = [ra[0] + (rb[0] - ra[0]) * k, ra[1] + (rb[1] - ra[1]) * k, ra[2] + (rb[2] - ra[2]) * k];
  }
  const L = (c, pad = 0) => (a[c] ?? pad) + ((b[c] ?? pad) - (a[c] ?? pad)) * k;
  const out = { t, x: L('x'), y: L('y'), z: L('z'), p };
  for (const c of ['corda', 'mao', 'w', 'sec']) if (c in a || c in b) out[c] = L(c, c === 'sec' ? 1 : 0);
  return out;
}

const trocaLado = (n) => (/(D|E)$/.test(n) && n !== 'Tronco' ? n.slice(0, -1) + (n.endsWith('D') ? 'E' : 'D') : n);
/** Espelha ângulos (direita ↔ esquerda). */
function espelharP(p) { const out = {}; for (const [n, r] of Object.entries(p)) out[trocaLado(n)] = [r[0], -r[1], -r[2]]; return out; }
const espelharV = (v) => v && [-v[0], v[1], v[2]];
const espelharAlvo = (a) => a && { ...a, mao: espelharV(a.mao), ponta: espelharV(a.ponta), fio: espelharV(a.fio), ...(a.curto ? { curto: espelharAlvo(a.curto) } : {}) };

// ---------------------------------------------------------------------------------------
// cadeia do braço no sistema do tronco (sem mexer na cena)
// ---------------------------------------------------------------------------------------
function cadeia(raiz, lado) {
  const braco = raiz.getObjectByName('Braco' + lado), ante = raiz.getObjectByName('Antebraco' + lado);
  if (!braco || !ante) return null;
  const pB = braco.position.clone().divideScalar(S), pA = ante.position.clone().divideScalar(S), punho = centroDoPunho(ante).divideScalar(S);
  const comp = pA.length() + punho.length();
  const qb = new THREE.Quaternion(), qa = new THREE.Quaternion(), v = new THREE.Vector3();
  return {
    pB, comp, lado,
    // centro do punho (voxels, sistema do tronco) e, se pedido, a rotação do antebraço
    mao(b, a, saida = new THREE.Vector3(), qAnte = null) {
      qDe(b, qb); qDe([a[0], a[1], 0], qa);
      v.copy(punho).applyQuaternion(qa).add(pA).applyQuaternion(qb).add(pB);
      if (qAnte) qAnte.copy(qb).multiply(qa);
      return saida.copy(v);
    },
  };
}

// minimização por coordenadas com passo decrescente
function minimizar(custo, x0, passo0 = 24, min = 0.1) {
  let x = x0.slice(), melhor = custo(x);
  for (let passo = passo0; passo >= min; passo /= 2) {
    let mudou = true, voltas = 0;
    while (mudou && voltas++ < 40) {
      mudou = false;
      for (let k = 0; k < x.length; k++) for (const s of [1, -1]) {
        const y = x.slice(); y[k] += s * passo;
        const c = custo(y);
        if (c < melhor - 1e-10) { melhor = c; x = y; mudou = true; }
      }
    }
  }
  return { x, custo: melhor };
}

// penalidades de limites do braço (sinal: +1 esquerdo, -1 direito; "para fora" = sinal·Z)
function limites(x, sinal) {
  const fora = (v, a, b) => (v < a ? (a - v) ** 2 : v > b ? (v - b) ** 2 : 0);
  let p = fora(x[0], -200, 70) + fora(sinal * x[2], -35, 170) + fora(x[1], -95, 95);
  p += fora(x[3], -150, 0) + fora(x[4], -90, 90);
  return p * 0.02;
}

/**
 * Solucionador do braço armado: acha [braço x,y,z, antebraço x,y, pulso x,y,z] para um alvo
 * { mao, ponta, fio } no sistema do tronco.
 */
function criarSolucionador(raiz, lado, arq) {
  const c = cadeia(raiz, lado);
  if (!c) return null;
  const qEnc = quaternionEncaixe(arq, lado === 'D' ? 'direita' : 'esquerda');
  const sinal = lado === 'E' ? 1 : -1;
  const mao = new THREE.Vector3(), qA = new THREE.Quaternion(), qW = new THREE.Quaternion(), eixo = new THREE.Vector3();
  const alvoP = new THREE.Vector3(), alvoY = new THREE.Vector3(), alvoZ = new THREE.Vector3();
  const cache = new Map();
  const curto = c.comp < BRACO_CURTO;
  return (alvo, chute) => {
    if (alvo.curto) alvo = curto ? { ...alvo, ...alvo.curto, curto: undefined } : { ...alvo, curto: undefined };
    const chave = JSON.stringify(alvo) + '|' + (chute ? chute.map((v) => v.toFixed(0)).join(',') : '');
    if (cache.has(chave)) return cache.get(chave);
    // mao: a partir do ombro; com meio = true, x a partir do meio do peito (armas de duas mãos)
    alvoP.set(...alvo.mao).multiplyScalar(c.comp).add(c.pB);
    if (alvo.meio) alvoP.x -= c.pB.x;
    alvoY.set(...alvo.ponta).normalize();
    const temFio = !!alvo.fio; if (temFio) alvoZ.set(...alvo.fio).normalize();
    const custo = (x) => {
      c.mao([x[0], x[1], x[2]], [x[3], x[4]], mao, qA);
      qA.multiply(qDe([x[5], x[6], x[7]], qW)).multiply(qEnc);
      let r = mao.distanceToSquared(alvoP);
      r += 60 * (1 - eixo.set(0, 1, 0).applyQuaternion(qA).dot(alvoY));
      if (temFio) r += 25 * (1 - eixo.set(0, 0, 1).applyQuaternion(qA).dot(alvoZ));
      r += 0.00015 * (x[5] * x[5] + x[6] * x[6] * 2 + x[7] * x[7] * 2) + 0.00005 * (x[1] * x[1] + x[4] * x[4]);
      r += limites(x, sinal) + 0.02 * ((Math.abs(x[5]) > 110 ? (Math.abs(x[5]) - 110) ** 2 : 0) + (Math.abs(x[6]) > 70 ? (Math.abs(x[6]) - 70) ** 2 : 0) + (Math.abs(x[7]) > 60 ? (Math.abs(x[7]) - 60) ** 2 : 0));
      if (chute) for (let k = 0; k < 8; k++) r += 0.00003 * (x[k] - chute[k]) ** 2;
      return r;
    };
    const sementes = chute ? [chute] : [];
    sementes.push([-30, 0, -sinal * 10, -60, 0, 40, 0, 0], [-90, 0, -sinal * 10, -30, 0, 60, 0, 0], [-140, 0, -sinal * 20, -40, 0, 0, 0, 0], [-60, 0, sinal * 60, -80, 0, 0, 0, 0], [-10, 0, sinal * 10, -90, 0, -40, 0, 0]);
    let melhor = null;
    for (const s of sementes) { const r = minimizar(custo, s, chute && s === chute ? 8 : 24); if (!melhor || r.custo < melhor.custo) melhor = r; }
    const x = melhor.x.map((v) => Math.round(v * 100) / 100);
    const res = { p: { ['Braco' + lado]: [x[0], x[1], x[2]], ['Antebraco' + lado]: [x[3], x[4], 0], ['Arma' + lado]: [x[5], x[6], x[7]] }, x, custo: melhor.custo };
    cache.set(chave, res);
    return res;
  };
}

/**
 * Mão secundária: põe o centro do punho do lado `livre` num ponto da arma presa no lado `fixo`
 * (com o punho alinhado ao cabo, +Y da arma). Trabalha no sistema do tronco.
 */
function criarMaoSecundaria(raiz, fixo, livre, arq) {
  const cf = cadeia(raiz, fixo), cl = cadeia(raiz, livre);
  if (!cf || !cl) return null;
  const qEnc = quaternionEncaixe(arq, fixo === 'D' ? 'direita' : 'esquerda');
  const sinal = livre === 'E' ? 1 : -1;
  const alvo = new THREE.Vector3(), eixoY = new THREE.Vector3(), mao = new THREE.Vector3(), q = new THREE.Quaternion(), qW = new THREE.Quaternion(), e = new THREE.Vector3();
  return (pose, ponto, estado) => {
    const b = pose.p['Braco' + fixo] || [0, 0, 0], a = pose.p['Antebraco' + fixo] || [0, 0, 0], w = pose.p['Arma' + fixo] || [0, 0, 0];
    cf.mao(b, a, alvo, q);
    q.multiply(qDe(w, qW)).multiply(qEnc);
    alvo.add(e.set(...ponto).applyQuaternion(q));
    eixoY.set(0, 1, 0).applyQuaternion(q);
    const custo = (x) => {
      cl.mao([x[0], x[1], x[2]], [x[3], x[4]], mao, q);
      let r = mao.distanceToSquared(alvo) + 4 * (1 - e.set(0, 0, 1).applyQuaternion(q).dot(eixoY));
      r += limites(x, sinal) + 0.00005 * (x[1] * x[1] + x[4] * x[4]);
      return r;
    };
    let r;
    if (estado.x) r = minimizar(custo, estado.x, 8, 0.05);
    else for (const s of [[-60, 0, -sinal * 20, -70, 0], [-30, 0, -sinal * 30, -100, 0], [-100, 0, -sinal * 10, -40, 0]]) { const t = minimizar(custo, s, 32, 0.05); if (!r || t.custo < r.custo) r = t; }
    estado.x = r.x;
    cl.mao([r.x[0], r.x[1], r.x[2]], [r.x[3], r.x[4]], mao);
    estado.erro = Math.max(estado.erro || 0, mao.distanceTo(alvo));
    pose.p['Braco' + livre] = [r.x[0], r.x[1], r.x[2]];
    pose.p['Antebraco' + livre] = [r.x[3], r.x[4], 0];
    return pose;
  };
}

// ---------------------------------------------------------------------------------------
// fábrica de clipes
// ---------------------------------------------------------------------------------------
registrarClipes((ctx) => {
  const { raiz, cfg, clipe, asas, rabo, fada } = ctx;
  const maos = armasDasMaos(cfg, []);
  if (!maos.D && !maos.E) return {};
  const aD = maos.D && maos.D.arquetipo, aE = maos.E && maos.E.arquetipo;
  const duas = aD && aD.maos === 'duas';
  const arco = aE && aE.id === 'arco';
  const temArma = { D: !!raiz.getObjectByName('ArmaD'), E: !!raiz.getObjectByName('ArmaE') };

  // solucionadores de cada mão armada e da mão secundária
  const sol = { D: aD ? criarSolucionador(raiz, 'D', aD) : null, E: aE ? criarSolucionador(raiz, 'E', aE) : null };
  const secundaria = duas ? criarMaoSecundaria(raiz, 'D', 'E', aD) : arco ? criarMaoSecundaria(raiz, 'E', 'D', aE) : null;

  // pose (definição) de um arquétipo para um lado, já espelhada quando a arma está na outra mão
  const padraoDe = (a) => (a.maos === 'esquerda' ? 'E' : 'D');
  const defPose = (a, lado, nome) => {
    const P = POSES[a.id], d = P[nome] || P.segurar;
    if (lado === padraoDe(a)) return d;
    return { [lado]: espelharAlvo(d[padraoDe(a)]), corpo: d.corpo && espelharP(d.corpo) };
  };
  // resolve uma definição { D|E: alvo } → ângulos do braço, do antebraço e do pulso daquele lado
  const resolver = (lado, d, chute) => {
    const s = sol[lado], alvo = d && d[lado];
    if (!s || !alvo) return { p: {}, x: chute };
    const r = s(alvo, chute);
    diag.push({ lado, alvo, custo: r.custo });
    return r;
  };
  const diag = [];

  // corda e flecha do arco
  const cordaSup = raiz.getObjectByName('CordaSup'), cordaInf = raiz.getObjectByName('CordaInf'), flecha = raiz.getObjectByName('Flecha');
  const yNock = flecha ? flecha.position.y / S : 3.5;
  const cD = cadeia(raiz, 'D'), escalaPuxada = cD ? cD.comp / 14.5 : 1;   // 14,5 = braço da altura média
  const curto = cD ? cD.comp < BRACO_CURTO : false;
  // peso da mão secundária para uma definição (0 = solta: alvo.livre, ou alvo.curto.livre num corpo de braço curto)
  const secDe = (d, L) => { const al = d && d[L]; return al && (al.livre || (curto && al.curto && al.curto.livre)) ? 0 : 1; };

  // amostra uma função de pose em [0, dur], com a mão secundária posta a cada amostra
  function amostrar(nome, dur, fn, loop = true) {
    const n = Math.max(2, Math.round(dur * AMOSTRAS));
    const chaves = [], estado = {};
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * dur, pose = fn(t);
      for (const L of ['D', 'E']) if (temArma[L] && !pose.p['Arma' + L]) pose.p['Arma' + L] = [0, 0, 0];
      if (secundaria && duas && (pose.sec ?? 1) > 0) {
        const k = pose.sec ?? 1, solto = { BracoE: pose.p.BracoE || [0, 0, 0], AntebracoE: pose.p.AntebracoE || [0, 0, 0] };
        const erro = estado.erro;
        secundaria(pose, aD.pegadaSecundaria, estado);
        if (k < 0.999) estado.erro = erro;   // o erro só conta com a mão inteira na arma
        if (k < 1) for (const nn of ['BracoE', 'AntebracoE']) pose.p[nn] = solto[nn].map((v, j) => v + (pose.p[nn][j] - v) * k);
      }
      if (secundaria && arco && pose.w > 0) {
        const solto = { BracoD: pose.p.BracoD || [0, 0, 0], AntebracoD: pose.p.AntebracoD || [0, 0, 0] };
        const erro = estado.erro;
        secundaria(pose, [0, yNock, aE.pegadaSecundaria[2] - (pose.mao || 0) * escalaPuxada], estado);
        if (pose.w < 0.999) estado.erro = erro;
        for (const nn of ['BracoD', 'AntebracoD']) pose.p[nn] = solto[nn].map((v, j) => v + (pose.p[nn][j] - v) * pose.w);
      }
      chaves.push(pose);
    }
    const c = clipe(nome, dur, chaves, loop);
    if (arco) faixasDoArco(c, chaves);
    if (estado.erro !== undefined) c.userData.erroMaoSecundaria = estado.erro;
    return c;
  }

  // pose.corda = quanto a corda foi puxada (voxels); pose.flecha = flecha visível
  function faixasDoArco(c, chaves) {
    const tempos = chaves.map((k) => k.t);
    for (const osso of [cordaSup, cordaInf]) {
      if (!osso) continue;
      const yT = osso.position.y / S, zT = osso.position.z / S, L = Math.abs(yT), zc = aE.pegadaSecundaria[2];
      const qs = [], es = [], sup = yT > 0;
      for (const k of chaves) {
        const dy = yNock - yT, dz = zc - (k.corda || 0) * escalaPuxada - zT, n = Math.hypot(dy, dz);
        // a metade em repouso aponta para -Y (a de cima) ou +Y (a de baixo): gira em X até o entalhe e estica em Y
        const ang = sup ? Math.atan2(-dz, -dy) : Math.atan2(dz, dy);
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ang);
        qs.push(q.x, q.y, q.z, q.w); es.push(1, n / L, 1);
      }
      c.tracks.push(new THREE.QuaternionKeyframeTrack(osso.name + '.quaternion', tempos, qs));
      c.tracks.push(new THREE.VectorKeyframeTrack(osso.name + '.scale', tempos, es));
    }
    if (flecha) {
      const y = flecha.position.y, z0 = flecha.position.z / S;
      c.tracks.push(new THREE.VectorKeyframeTrack('Flecha.position', tempos, chaves.flatMap((k) => [0, y, (z0 - (k.corda || 0) * escalaPuxada) * S])));
      c.tracks.push(new THREE.BooleanKeyframeTrack('Flecha.visible', tempos, chaves.map((k) => !!k.flecha)));
    }
  }

  // ---------- poses de segurar ----------
  const lados = [];
  if (aD) lados.push(['D', aD]);
  if (aE) lados.push(['E', aE]);
  const segurar = {}, correr = {}, corpoSeg = {}, corpoCor = {};
  for (const [L, a] of lados) {
    const ds = defPose(a, L, 'segurar'), dc = defPose(a, L, 'correr');
    const rs = resolver(L, ds);
    segurar[L] = rs.p; correr[L] = resolver(L, dc, rs.x).p;
    if (L === 'D' || !aD) { Object.assign(corpoSeg, ds.corpo || {}); Object.assign(corpoCor, dc.corpo || {}); }
  }
  const secSeg = aD ? secDe(defPose(aD, 'D', 'segurar'), 'D') : 1, secCor = aD ? secDe(defPose(aD, 'D', 'correr'), 'D') : 1;
  const bal = { D: aD ? POSES[aD.id].balanco : 1, E: aE ? POSES[aE.id].balanco : 1 };

  // ---------- Idle / Walk / Run: corpo da base + braços segurando ----------
  const comBracos = (p, seg, oscD, oscE) => {
    for (const [L, angulos] of Object.entries(seg)) for (const [n, r] of Object.entries(angulos)) p[n] = n.startsWith('Braco') ? somar(r, [L === 'D' ? oscD : oscE, 0, 0]) : r.slice();
    return p;
  };
  function idle(t) {
    const f = t / 2, ang = f * Math.PI * 2, b = Math.sin(ang), c = (1 - Math.cos(ang)) / 2;
    const p = {
      Tronco: [1.5 * c, 0, 0], Cabeca: [-1.5 * b, 0, 0],
      BracoD: [-2 * b, 0, -3], BracoE: [2 * b, 0, 3], AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0], Capa: [3 + 2 * b, 0, 0],
      ...asas(f, fada), ...rabo(f),
    };
    for (const [n, r] of Object.entries(corpoSeg)) p[n] = somar(p[n], r);
    return { t, y: -0.006 * c, sec: secSeg, p: comBracos(p, segurar, -1.5 * b, 1.5 * b) };
  }
  function passo(dur, perna, braco, ante, sobe, incl, capa, seg, corpo, sec) {
    return (t) => {
      const f = t / dur, ph = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI * 2));
      const p = {
        PernaD: [-perna * ph, 0, 0], PernaE: [perna * ph, 0, 0], BracoD: [braco * ph, 0, -4], BracoE: [-braco * ph, 0, 4],
        AntebracoD: [-ante, 0, 0], AntebracoE: [-ante, 0, 0], Tronco: [incl, 3 * ph, 0], Cabeca: [-incl * 0.5, -3 * ph, 0],
        Capa: [capa + 4 * up, 0, 3 * ph], ...asas(f, fada), ...rabo(f, 1),
      };
      for (const [n, r] of Object.entries(corpo)) p[n] = somar(p[n], r);
      return { t, y: sobe * up, sec, p: comBracos(p, seg, braco * ph * bal.D, -braco * ph * bal.E) };
    };
  }
  const out = {
    Idle: amostrar('Idle', 2, idle),
    Walk: amostrar('Walk', 1, passo(1, 28, 17, 12, 0.02, 0, 14, segurar, corpoSeg, secSeg)),
    Run: amostrar('Run', 0.66, passo(0.66, 45, 40, 70, 0.035, 10, 34, correr, corpoCor, secCor)),
  };

  // ---------- chaves com alvos → chaves com ângulos ----------
  // (a outra mão, se tiver arma própria, continua na pose de segurar)
  function chavesDe(a, lado, lista) {
    const outro = lado === 'D' ? 'E' : 'D';
    const espelho = lado !== padraoDe(a);
    let chute = resolver(lado, defPose(a, lado, 'segurar')).x;
    return lista.map((k0) => {
      const pk = espelho ? espelharP(k0.p || {}) : { ...(k0.p || {}) };
      const k = { ...k0, p: {} };
      let def = k0[padraoDe(a)] ? { [lado]: espelho ? espelharAlvo(k0[padraoDe(a)]) : k0[padraoDe(a)] } : null;
      for (const nome of ['segurar', 'mirar', 'defender']) if (k0[nome]) { def = defPose(a, lado, nome); Object.assign(k.p, def.corpo || {}); }
      Object.assign(k.p, pk);
      if (def) { const r = resolver(lado, def, chute); Object.assign(k.p, r.p); chute = r.x; if (!('sec' in k0)) k.sec = secDe(def, lado); }
      if (segurar[outro]) Object.assign(k.p, segurar[outro]);
      return k;
    });
  }

  // ---------- Attack ----------
  const [ladoAtk, aAtk] = aD ? ['D', aD] : ['E', aE];
  if (aAtk.id === 'arco') {
    out.Attack = amostrar('Attack', 1.3, arcoAtaque(false), false);
    out.Aim = amostrar('Aim', 0.8, arcoAtaque(true), false);
  } else {
    const A = POSES[aAtk.id].ataque;
    const ch = chavesDe(aAtk, ladoAtk, A.chaves);
    if (!aE && ladoAtk === 'D' && !duas) for (const k of ch) for (const [n, r] of Object.entries(BRACO_LIVRE)) if (!k.p[n]) k.p[n] = r.slice();
    out.Attack = amostrar('Attack', A.dur, (t) => amostrarChaves(ch, t), false);
  }
  // ---------- Aim (besta) ----------
  if (aD && aD.id === 'besta') {
    const ch = chavesDe(aD, 'D', [{ t: 0, segurar: true }, { t: 0.45, mirar: true }]);
    out.Aim = amostrar('Aim', 0.45, (t) => amostrarChaves(ch, t), false);
  }
  // ---------- Block (escudo) ----------
  if (aE && aE.id === 'escudo') {
    const ch = chavesDe(aE, 'E', [{ t: 0, segurar: true, p: { AntebracoD: [-8, 0, 0] } }, { t: 0.3, y: -0.012, defender: true, p: { PernaE: [-10, 0, 0], PernaD: [6, 0, 0], AntebracoD: [-20, 0, 0] } }]);
    out.Block = amostrar('Block', 0.3, (t) => amostrarChaves(ch, t), false);
  }

  // arco: preparar, puxar, (segurar), soltar, voltar. somenteMirar = Aim (termina puxado).
  // corda = quanto a corda está puxada; mao = quanto a mão direita está atrás do arco (voxels);
  // w = peso da mão direita na corda (0 = braço solto, 1 = mão no entalhe)
  function arcoAtaque(somenteMirar) {
    const sg = chavesDe(aE, 'E', [{ t: 0, segurar: true }])[0].p;
    const mi = chavesDe(aE, 'E', [{ t: 0, mirar: true }])[0].p;
    const solta = { ...mi, BracoE: somar(mi.BracoE, [-4, 0, 0]), ArmaE: somar(mi.ArmaE, [6, 0, 0]) };
    const livre = { BracoD: [0, 0, -4], AntebracoD: [-15, 0, 0] };
    const k = somenteMirar
      ? [{ t: 0, p: { ...sg, ...livre }, corda: 0, mao: 0, w: 0 }, { t: 0.35, p: mi, corda: 0, mao: 0, w: 1 }, { t: 0.8, p: mi, corda: 16, mao: 16, w: 1 }]
      : [{ t: 0, p: { ...sg, ...livre }, corda: 0, mao: 0, w: 0 }, { t: 0.3, p: mi, corda: 0, mao: 0, w: 1 }, { t: 0.65, p: mi, corda: 16, mao: 16, w: 1 },
         { t: 0.8, p: mi, corda: 16, mao: 16, w: 1 }, { t: 0.83, linear: true, p: solta, corda: 0, mao: 18, w: 1 },
         { t: 1.0, p: mi, corda: 0, mao: 14, w: 1 }, { t: 1.3, p: { ...sg, ...livre }, corda: 0, mao: 0, w: 0 }];
    const tFlecha = k[1].t - 0.06, tSolta = somenteMirar ? Infinity : 0.815;
    return (t) => {
      const pose = amostrarChaves(k, t);
      pose.flecha = t >= tFlecha && t < tSolta;
      return pose;
    };
  }

  // diagnóstico: custo dos alvos (≈ voxels² de erro da mão + desalinhamento da arma)
  for (const c of Object.values(out)) c.userData.alvos = diag;
  return out;
});

/** Poses (alvos) de cada arquétipo, para consulta. */
export { POSES as POSES_ARMAS };
