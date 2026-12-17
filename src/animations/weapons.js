// animations/weapons.js — animações de uso de cada arquétipo de arma (registerClips).
//
// Com arma equipada na configuração (rightWeapon / leftWeapon), substitui Idle, Walk e Run pela pose de segurar
// a arma (as de duas mãos — espada, machado e besta — ficam com as duas mãos na arma em todos os clipes),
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
// usa a variante `short` dos alvos, quando houver (a pega fica mais à direita e mais baixa: o braço
// esquerdo curto não alcança o meio do peito).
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
// As poses foram ajustadas (com testes/colisao_armas.mjs) para a arma básica desenhada ficar a ≥ 1 voxel
// do corpo; o envelope inteiro é só aviso (uma arma maior pode encostar em alguns quadros).
const FREE_ARM = { BracoE: [0, 0, 4], AntebracoE: [-12, 0, 0] };
// armas de duas mãos (espada e machado): as duas mãos só se encontram perto do meio do corpo e pouco à
// frente da barriga (braços curtos, ombros largos), então o cabo fica atravessado à frente do corpo, com a
// cabeça da arma para a direita. mid = x a partir do meio do peito.
const GUARD_2H = { hand: [-0.22, -0.48, 0.7], mid: true, chin: 7, tip: [-0.92, -0.3, 0.1], edge: [-0.3, 0.92, 0],
  short: { hand: [-0.2, -0.3, 0.78], chin: 3, tip: [-0.98, 0, -0.05], edge: [0, -1, 0] } };
const GUARD_2H_RUN = { hand: [-0.22, -0.48, 0.7], mid: true, chin: 7, tip: [-0.95, 0.15, 0], edge: [0.15, 0.95, 0],
  short: { hand: [-0.2, -0.3, 0.78], chin: 3, tip: [-0.97, 0.15, -0.05], edge: [-0.15, -0.97, 0] } };
// golpe de duas mãos (as mãos ficam a no máximo ~0,93 do braço a partir do ombro: mais longe, o solucionador
// não alcança e a mão recua para o corpo): erguer, em cima (as mãos à frente do peito, a lâmina erguida pela
// direita), no meio do corte e embaixo (as mãos à frente da barriga, a lâmina deitada para a esquerda, a ponta
// acima do chão); a volta refaz o caminho. A face da lâmina fica sempre de frente (o fio no plano do corpo, a guarda e
// o pomo sem pontas para trás) e o fio segue o corte. Nos corpos de braço curto o cabo fica sempre à direita
// do meio, quase deitado (com a ponta para a frente, o pomo bateria na barriga; para a esquerda, a mão
// esquerda não alcança): o corte desce pela direita.
const SWING_2H = {
  lift: { hand: [-0.1, -0.45, 0.72], mid: true, chin: 6, tip: [-0.85, 0.45, 0.2], edge: [0.47, 0.88, 0],
    short: { chin: 3, hand: [-0.2, -0.3, 0.78], tip: [-0.99, 0.1, -0.05], edge: [-0.1, -0.99, 0] } },
  up: { hand: [-0.1, -0.15, 0.75], mid: true, chin: 6, tip: [-0.8, 0.55, 0.25], edge: [0.55, 0.8, 0],
    short: { chin: 3, hand: [-0.2, -0.3, 0.78], tip: [-0.95, 0.3, -0.05], edge: [-0.3, -0.95, 0] } },
  // por cima: a lâmina passa na vertical, inclinada para a frente (longe do rosto; o pomo longe do peito)
  over: { hand: [-0.05, -0.25, 0.78], mid: true, chin: 6, tip: [0, 0.94, 0.35], edge: [1, 0, 0],
    short: { chin: 3, hand: [-0.2, -0.3, 0.78], tip: [-0.97, 0.1, 0], edge: [-0.1, -0.97, 0] } },
  mid: { hand: [-0.05, -0.35, 0.72], mid: true, chin: 7, tip: [0.75, -0.4, 0.25], edge: [-0.47, -0.88, 0],
    short: { chin: 3, hand: [-0.2, -0.3, 0.78], tip: [-0.97, -0.15, 0.05], edge: [0.15, -0.97, 0] } },
  down: { hand: [-0.05, -0.4, 0.68], mid: true, tip: [0.85, -0.5, 0.05], edge: [-0.5, -0.85, 0],
    short: { chin: 3, hand: [-0.2, -0.3, 0.78], tip: [-0.95, -0.28, 0.05], edge: [0.28, -0.95, 0] } },
};
// alvo intermediário entre dois alvos (u ∈ [0, 1]): mão em linha reta, direções interpoladas; serve para pôr
// chaves no meio de um movimento longo (o solucionador parte da chave anterior e não troca de solução no caminho)
function mixTarget(a, b, u) {
  const L = (x, y) => x && y && x.map((v, i) => v + (y[i] - v) * u);
  const out = { ...a, hand: L(a.hand, b.hand), tip: L(a.tip, b.tip) };
  if (a.edge && b.edge) out.edge = L(a.edge, b.edge); else delete out.edge;
  if (a.short || b.short) out.short = mixTarget({ ...a, ...(a.short || {}), short: undefined }, { ...b, ...(b.short || {}), short: undefined }, u);
  return out;
}
// o mesmo alvo com o fio (+Z da arma) invertido, se k = -1 (no curto também)
function flipEdge(a, k) {
  if (k === 1) return a;
  const out = { ...a, edge: a.edge && a.edge.map((v) => -v) };
  if (a.short) out.short = { ...a.short, edge: a.short.edge && a.short.edge.map((v) => -v) };
  return out;
}
const EDGE_AXE = { hold: -1, swing: -1 };   // lado do fio do machado (a lâmina sai 9 voxels para o lado do fio)
const HEAD_UP = { Cabeca: [-10, 0, 0] };   // corpos de braço curto: a barba e o cabelo da frente longe do cabo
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
    // guarda baixa com as duas mãos: o cabo atravessado à frente da barriga (a direita junto da guarda, a
    // esquerda na pegada secundária) e a lâmina para a direita e para baixo, à vista de frente. Nos corpos de
    // braço curto o cabo fica mais baixo e na horizontal, e a cabeça um pouco erguida (a barba e o cabelo
    // da frente descem até perto das mãos)
    hold: { D: GUARD_2H, shortBody: HEAD_UP },
    run: { D: GUARD_2H_RUN, shortBody: HEAD_UP },
    swing: 0.05,
    attack: { dur: 1.2, keys: [
      { t: 0, hold: true },
      // ergue a espada pela direita, à frente do peito (as mãos não passam por cima da cabeça)
      { t: 0.14, p: { Tronco: [-2, -8, 0], Cabeca: [0, 6, 0] }, shortP: { Cabeca: [-10, 6, 0] }, D: SWING_2H.lift },
      { t: 0.3, p: { Tronco: [-4, -16, 0], Cabeca: [0, 12, 0], PernaD: [6, 0, 0], PernaE: [-6, 0, 0] }, shortP: { Cabeca: [-10, 12, 0] }, D: SWING_2H.up },
      { t: 0.42, y: 0.006, p: { Tronco: [-6, -20, 0], Cabeca: [-2, 14, 0], PernaD: [8, 0, 0], PernaE: [-8, 0, 0] }, shortP: { Cabeca: [-12, 14, 0] }, D: SWING_2H.up },
      // corte em diagonal, de cima à direita para baixo à esquerda, com o peso do corpo
      { t: 0.49, y: -0.01, p: { Tronco: [2, -9, 0], Cabeca: [-5, 6, 0], PernaD: [-6, 0, 0], PernaE: [2, 0, 0] }, shortP: { Cabeca: [-15, 6, 0] }, D: SWING_2H.over },
      { t: 0.56, y: -0.025, p: { Tronco: [10, 2, 0], Cabeca: [-8, -2, 0], PernaD: [-20, 0, 0], PernaE: [12, 0, 0], Capa: [16, 0, 0] }, shortP: { Cabeca: [-18, -2, 0] }, D: SWING_2H.mid },
      { t: 0.7, y: -0.035, p: { Tronco: [14, 12, 0], Cabeca: [-10, -10, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [20, 0, 0] }, shortP: { Cabeca: [-20, -10, 0] }, D: SWING_2H.down },
      { t: 0.86, y: -0.035, p: { Tronco: [14, 12, 0], Cabeca: [-10, -10, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [14, 0, 0] }, shortP: { Cabeca: [-20, -10, 0] }, D: SWING_2H.down },
      // a volta: a lâmina sobe pelo mesmo caminho até à direita e desce para a guarda (cruzar pela frente
      // ou por baixo poria o pomo na barriga ou a ponta no chão)
      { t: 0.98, y: -0.02, p: { Tronco: [6, 4, 0], Cabeca: [-4, -2, 0], PernaD: [-12, 0, 0], PernaE: [7, 0, 0] }, shortP: { Cabeca: [-14, -2, 0] }, D: SWING_2H.mid },
      { t: 1.08, y: -0.005, p: { Tronco: [-1, -6, 0], Cabeca: [0, 5, 0], PernaD: [-4, 0, 0], PernaE: [2, 0, 0] }, shortP: { Cabeca: [-10, 5, 0] }, D: SWING_2H.lift },
      { t: 1.2, hold: true },
    ] },
  },
  axe2H: {
    // como a espada de duas mãos: o cabo atravessado à frente do corpo, a cabeça do machado à direita
    hold: { D: flipEdge(GUARD_2H, EDGE_AXE.hold), shortBody: HEAD_UP },
    run: { D: flipEdge(GUARD_2H_RUN, EDGE_AXE.hold), shortBody: HEAD_UP },
    swing: 0.05,
    attack: { dur: 1.4, keys: [
      { t: 0, hold: true },
      // ergue o machado pela direita, pausa e desce com todo o peso, em diagonal para a esquerda
      { t: 0.16, p: { Tronco: [-2, -8, 0], Cabeca: [0, 6, 0] }, shortP: { Cabeca: [-10, 6, 0] }, D: flipEdge(SWING_2H.lift, EDGE_AXE.swing) },
      { t: 0.36, p: { Tronco: [-4, -16, 0], Cabeca: [0, 12, 0], PernaD: [8, 0, 0], PernaE: [-8, 0, 0] }, shortP: { Cabeca: [-10, 12, 0] }, D: flipEdge(SWING_2H.up, EDGE_AXE.swing) },
      { t: 0.56, y: 0.008, p: { Tronco: [-6, -20, 0], Cabeca: [-2, 14, 0], PernaD: [10, 0, 0], PernaE: [-10, 0, 0] }, shortP: { Cabeca: [-12, 14, 0] }, D: flipEdge(SWING_2H.up, EDGE_AXE.swing) },
      { t: 0.62, y: -0.01, p: { Tronco: [3, -9, 0], Cabeca: [-4, 6, 0], PernaD: [-7, 0, 0], PernaE: [2, 0, 0] }, shortP: { Cabeca: [-14, 6, 0] }, D: flipEdge(SWING_2H.over, EDGE_AXE.swing) },
      { t: 0.68, y: -0.03, p: { Tronco: [12, 2, 0], Cabeca: [-9, -2, 0], PernaD: [-24, 0, 0], PernaE: [14, 0, 0], Capa: [18, 0, 0] }, shortP: { Cabeca: [-19, -2, 0] }, D: flipEdge(SWING_2H.mid, EDGE_AXE.swing) },
      { t: 0.8, y: -0.05, p: { Tronco: [18, 12, 0], Cabeca: [-12, -10, 0], PernaD: [-30, 0, 0], PernaE: [20, 0, 0], Capa: [24, 0, 0] }, shortP: { Cabeca: [-22, -10, 0] }, D: flipEdge(SWING_2H.down, EDGE_AXE.swing) },
      { t: 1.04, y: -0.05, p: { Tronco: [18, 12, 0], Cabeca: [-12, -10, 0], PernaD: [-30, 0, 0], PernaE: [20, 0, 0], Capa: [18, 0, 0] }, shortP: { Cabeca: [-22, -10, 0] }, D: flipEdge(SWING_2H.down, EDGE_AXE.swing) },
      { t: 1.16, y: -0.03, p: { Tronco: [8, 4, 0], Cabeca: [-5, -2, 0], PernaD: [-14, 0, 0], PernaE: [8, 0, 0] }, shortP: { Cabeca: [-15, -2, 0] }, D: flipEdge(SWING_2H.mid, EDGE_AXE.swing) },
      { t: 1.28, y: -0.005, p: { Tronco: [-1, -6, 0], Cabeca: [0, 5, 0], PernaD: [-4, 0, 0], PernaE: [2, 0, 0] }, shortP: { Cabeca: [-10, 5, 0] }, D: flipEdge(SWING_2H.lift, EDGE_AXE.swing) },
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
    // as duas mãos na besta o tempo todo: a direita na empunhadura, a esquerda na pega da frente. Com os braços
    // curtos, a esquerda só alcança a pega com a besta à frente do peito e o tronco de lado (o ombro esquerdo
    // para o alvo): o tronco gira para a direita e a besta aponta para a esquerda do tronco, isto é, para a frente.
    hold: { D: { hand: [0.08, -0.42, 0.6], mid: true, tip: [0.62, -0.42, 0.62], edge: [0.3, 0.9, 0.3], short: { hand: [-0.05, -0.3, 0.76], tip: [0.8, -0.4, 0.45], edge: [0.35, 0.9, 0.2] } }, body: { Tronco: [0, -38, 0], Cabeca: [0, 32, 0] }, shortBody: { Tronco: [0, -68, 0], Cabeca: [-6, 60, 0] } },
    run: { D: { hand: [0.08, -0.42, 0.6], mid: true, tip: [0.55, -0.6, 0.55], edge: [0.4, 0.8, 0.4], short: { hand: [-0.05, -0.3, 0.76], tip: [0.75, -0.5, 0.42], edge: [0.45, 0.85, 0.2] } }, body: { Tronco: [0, -30, 0], Cabeca: [0, 26, 0] }, shortBody: { Tronco: [0, -63, 0], Cabeca: [-6, 56, 0] } },
    aim: { D: { hand: [0.08, -0.34, 0.62], mid: true, tip: [0.7, 0, 0.7], edge: [0, 1, 0], short: { hand: [-0.05, -0.2, 0.76], tip: [0.87, 0, 0.5], edge: [0, 1, 0] } }, body: { Tronco: [0, -45, 0], Cabeca: [-4, 28, 0] }, shortBody: { Tronco: [0, -68, 0], Cabeca: [-6, 63, 0] } },
    swing: 0.05,
    attack: { dur: 1.0, keys: [
      { t: 0, hold: true },
      { t: 0.3, aim: true },
      { t: 0.5, aim: true },
      // disparo: o coice levanta a besta
      { t: 0.55, linear: true, p: { Tronco: [-3, -45, 0], Cabeca: [-8, 28, 0] },
        D: { hand: [0.08, -0.32, 0.6], mid: true, tip: [0.68, 0.18, 0.68], edge: [-0.13, 0.98, -0.13] } },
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
    // carregado ao lado do corpo, na mão esquerda, inclinado para a frente
    hold: { E: { hand: [0.3, -0.85, 0.1], tip: [0, 0.45, 0.89], edge: [0, -0.89, 0.45] } },
    run: { E: { hand: [0.3, -0.82, 0.15], tip: [0, 0.35, 0.94], edge: [0, -0.94, 0.35] } },
    // mirar: tronco de lado (o ombro esquerdo para o alvo), braço esquerdo estendido com o arco na vertical;
    // a mão direita puxa a corda até à frente do rosto
    aim: { E: { hand: [0.7, -0.25, 0.55], tip: [0, 1, 0], edge: [0.79, 0, 0.62], short: { hand: [0.65, -0.65, 0.45], tip: [0.3, 0.95, 0] } }, body: { Tronco: [0, -70, 0], Cabeca: [0, 60, 0] } },
    lift: { hand: [0.62, -0.45, 0.55], tip: [0.2, 0.75, 0.6], edge: [0.5, -0.6, 0.6] },
    // a meio caminho entre erguer e mirar, o arco passa bem para fora (a ponta de baixo longe da perna esquerda)
    pass: { hand: [0.85, -0.3, 0.5], tip: [-0.05, 0.85, 0.5], edge: [0.6, -0.4, 0.7] },
    draw: 2, shortDraw: 1,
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
 * Altura (voxels, sistema do tronco, na pose de repouso) do ponto mais baixo da frente da cabeça: o queixo, ou
 * a barba e a franja quando descem mais. Só conta o que fica à frente do tronco (o cabelo de trás não atrapalha).
 */
function chinHeight(root) {
  const head = root.getObjectByName('Cabeca'), trunk = root.getObjectByName('Tronco');
  if (!head || !trunk) return Infinity;
  root.updateMatrixWorld(true);
  const inv = trunk.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  let min = Infinity;
  head.traverse((o) => {
    if (!o.isMesh || !o.geometry.getAttribute('position')) return;
    const pos = o.geometry.getAttribute('position');
    M.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); if (v.z > 3 * S && v.y < min) min = v.y; }
  });
  return min / S;
}

/**
 * Solucionador do braço armado: acha [braço x,y,z, antebraço x,y, pulso x,y,z] para um alvo
 * { hand, tip, edge } no sistema do tronco.
 */
function createSolver(root, side, arch, chinY = Infinity) {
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
    // chin = k: o centro da mão fica k voxels abaixo do ponto mais baixo da frente da cabeça (barba, franja)
    if (target.chin !== undefined) targetP.y = Math.min(targetP.y, chinY - target.chin);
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
  const chinY = chinHeight(root);
  const sun = { D: aD ? createSolver(root, 'D', aD, chinY) : null, E: aE ? createSolver(root, 'E', aE, chinY) : null };
  const secondary = both ? createSecondaryHand(root, 'D', 'E', aD) : bow ? createSecondaryHand(root, 'E', 'D', aE) : null;

  // pose (definição) de um arquétipo para um lado, já espelhada quando a arma está na outra mão
  const defaultSideOf = (a) => (a.hands === 'left' ? 'E' : 'D');
  const poseDef = (a, side, name) => {
    const P = POSES[a.id], d = P[name] || P.hold;
    if (side === defaultSideOf(a)) return d;
    return { [side]: mirrorTarget(d[defaultSideOf(a)]), body: d.body && mirrorPose(d.body), shortBody: d.shortBody && mirrorPose(d.shortBody) };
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
  // ângulos do corpo de uma definição (shortBody substitui body nos corpos de braço curto)
  const bodyOf = (d) => (short && d.shortBody) || d.body || {};
  const secFor = (d, L) => { const al = d && d[L]; return al && (al.free || (short && al.short && al.short.free)) ? 0 : 1; };

  // amostra uma função de pose em [0, dur], com a mão secundária posta a cada amostra
  function sample(name, dur, fn, loop = true, rate = SAMPLES_PER_SECOND) {
    const n = Math.max(2, Math.round(dur * rate));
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
    if (L === 'D' || !aD) { Object.assign(holdBody, bodyOf(ds)); Object.assign(runBody, bodyOf(dc)); }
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
      if (short && k0.shortP) Object.assign(pk, mirror ? mirrorPose(k0.shortP) : k0.shortP);
      const k = { ...k0, p: {} };
      let def = k0[defaultSideOf(a)] ? { [side]: mirror ? mirrorTarget(k0[defaultSideOf(a)]) : k0[defaultSideOf(a)] } : null;
      for (const name of ['hold', 'aim', 'block']) if (k0[name]) { def = poseDef(a, side, name); Object.assign(k.p, bodyOf(def)); }
      Object.assign(k.p, pk);
      // armas de duas mãos: uma chave 'hold' é exatamente a pose do Idle (o golpe parte dela e volta a ela)
      const same = both && k0.hold && side === 'D';
      if (def) { const r = same ? { p: hold.D, x: guess } : resolve(side, def, guess); Object.assign(k.p, r.p); guess = r.x; if (!('sec' in k0)) k.sec = secFor(def, side); }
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
    // o golpe de duas mãos é rápido: amostrado com o dobro de quadros (a mão esquerda não escapa da pegada entre eles)
    out.Attack = sample('Attack', A.dur, (t) => sampleKeys(ch, t), false, both && attackArch.id !== 'crossbow' ? 2 * SAMPLES_PER_SECOND : SAMPLES_PER_SECOND);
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
    // passagem: o arco sobe à frente do corpo antes de virar para o alvo (a ponta de baixo não raspa a perna)
    const up = keysFor(aE, 'E', [{ t: 0, E: POSES.bow.lift, p: { Tronco: [0, -35, 0], Cabeca: [0, 30, 0] } }])[0].p;
    const pass = keysFor(aE, 'E', [{ t: 0, E: POSES.bow.pass, p: { Tronco: [0, -25, 0], Cabeca: [0, 20, 0] } }])[0].p;
    const release = { ...mi, BracoE: addVec(mi.BracoE, [-4, 0, 0]), ArmaE: addVec(mi.ArmaE, [6, 0, 0]) };
    const free = { BracoD: [0, 0, -4], AntebracoD: [-15, 0, 0] };
    const D = (short && POSES.bow.shortDraw) || POSES.bow.draw;   // quanto a corda é puxada (voxels)
    const k = aimOnly
      ? [{ t: 0, p: { ...sg, ...free }, bowstring: 0, hand: 0, w: 0 }, { t: 0.17, p: up, bowstring: 0, hand: 0, w: 0.5 }, { t: 0.26, p: pass, bowstring: 0, hand: 0, w: 0.75 }, { t: 0.35, p: mi, bowstring: 0, hand: 0, w: 1 }, { t: 0.8, p: mi, bowstring: D, hand: D, w: 1 }]
      : [{ t: 0, p: { ...sg, ...free }, bowstring: 0, hand: 0, w: 0 }, { t: 0.15, p: up, bowstring: 0, hand: 0, w: 0.5 }, { t: 0.23, p: pass, bowstring: 0, hand: 0, w: 0.75 }, { t: 0.3, p: mi, bowstring: 0, hand: 0, w: 1 }, { t: 0.65, p: mi, bowstring: D, hand: D, w: 1 },
         { t: 0.8, p: mi, bowstring: D, hand: D, w: 1 }, { t: 0.83, linear: true, p: release, bowstring: 0, hand: D + 2, w: 1 },
         { t: 1.0, p: mi, bowstring: 0, hand: Math.max(0, D - 2), w: 1 }, { t: 1.07, p: pass, bowstring: 0, hand: 0, w: 0.75 }, { t: 1.15, p: up, bowstring: 0, hand: 0, w: 0.5 }, { t: 1.3, p: { ...sg, ...free }, bowstring: 0, hand: 0, w: 0 }];
    const tArrow = k.find((x) => x.p === mi).t - 0.06, tRelease = aimOnly ? Infinity : 0.815;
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
