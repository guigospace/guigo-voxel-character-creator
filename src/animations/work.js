// animations/work.js — trabalho em pé, com as mãos na altura de uma bancada (todos em laço):
//   WorkHammer (bater), WorkHands (peça miúda), WorkStir (mexer), WorkSaw (serrar) e WorkPull (puxar corda).
//
// Só o movimento: a ferramenta e a bancada são do jogo. A coreografia é escrita para a mão direita; com uma arma na
// mão, quem trabalha é a livre, e com as duas ocupadas só a cabeça e o tronco se mexem (veja gestures.js).
// WorkHammer traz o instante da batida em `clip.userData.impact` (segundos), para o som e a faísca.

import { TAU } from '../common.js';
import { registerClips } from './base.js';
import { gestureKit, track, pulse } from './gestures.js';

const BENCH = -0.6;   // altura da bancada: frações do braço abaixo do ombro (pouco acima da cintura)
const HIT = 0.6;      // WorkHammer: fração do laço em que a mão bate

registerClips((ctx) => ({
  WorkHammer: () => {
    const c = gestureKit(ctx).loop('WorkHammer', 1.0, (f) => {
      // sobe desacelerando, pesa no alto, desce acelerando, bate, quica um pouco e recomeça
      const arm = [[0, [0.3, -0.2, 0.7]], [0.34, [-0.42, 0.32, 0.44], 'out'], [0.43, [-0.44, 0.36, 0.4]], [HIT, [0.32, -0.44, 0.78], 'in'], [0.7, [0.34, -0.35, 0.74], 'out'], [0.8, [0.34, -0.38, 0.74]], [1, [0.3, -0.2, 0.7]]];
      const lift = track(f, [[0, 0.3], [0.4, 1], [HIT, 0, 'in'], [0.8, 0], [1, 0.3]]), jolt = pulse(f, HIT + 0.04, 0.16);
      return {
        lead: track(f, arm), other: [0.28, BENCH - 0.02 * jolt, 0.72], stance: 5, lunge: 0.5 - 0.7 * lift,
        body: { Tronco: [10 - 9 * lift + 2 * jolt, 7 - 16 * lift, 0], Cabeca: [8 + 2 * lift - 4 * jolt, -7 + 14 * lift, 0], Capa: [4 * jolt, 0, 0] },
      };
    });
    c.userData.impact = HIT * c.duration;
    return c;
  },
  WorkHands: () => gestureKit(ctx).loop('WorkHands', 1.6, (f) => {
    // a direita torce e encaixa em voltas curtas; a esquerda gira a peça mais devagar; um aperto no fim de cada volta
    const a = f * TAU, press = pulse(f, 0.72, 0.3);
    return {
      lead: [0.28 + 0.05 * Math.sin(2 * a), BENCH + 0.16 + 0.05 * Math.cos(2 * a) - 0.05 * press, 0.62 + 0.04 * Math.cos(2 * a)],
      other: [0.26 + 0.03 * Math.sin(a), BENCH + 0.12 + 0.04 * Math.sin(a + 1), 0.6 - 0.03 * Math.cos(a)],
      stance: 2, sway: 0.25 * Math.sin(a),
      body: { Tronco: [7 + 2 * press, 2 * Math.sin(a), 0], Cabeca: [15 + 3 * press, 3 * Math.sin(a - 0.6), 5 * Math.sin(a - 0.9)] },
    };
  }),
  WorkStir: () => gestureKit(ctx).loop('WorkStir', 1.8, (f) => {
    const a = f * TAU, x = Math.cos(a), z = Math.sin(a);
    return {
      lead: [0.16 + 0.3 * x, BENCH + 0.22 + 0.03 * Math.sin(a + 0.5), 0.7 + 0.2 * z], other: [0.18, BENCH + 0.08, 0.62],
      stance: 3, sway: 0.5 * Math.cos(a - 0.5), lunge: 0.3 + 0.4 * Math.sin(a - 0.4),
      body: { Tronco: [7 + 3 * Math.sin(a - 0.3), 5 * Math.cos(a - 0.3), 0], Cabeca: [11 - 1.5 * Math.sin(a - 0.9), -3 * Math.cos(a - 0.9), 3 * Math.cos(a - 1)] },
    };
  }),
  WorkSaw: () => gestureKit(ctx).loop('WorkSaw', 1.2, (f) => {
    // empurra (corta) em 45% do laço e recolhe mais devagar; o ombro e o peso do corpo vão com o braço
    const go = track(f, [[0, 0], [0.45, 1], [1, 0]]), body = track((f + 0.95) % 1, [[0, 0], [0.45, 1], [1, 0]]);
    return {
      lead: [0.12, BENCH + 0.2 - 0.12 * go, 0.2 + 0.66 * go], other: [0.2, BENCH + 0.02, 0.7], stance: 7, lunge: -0.6 + 1.6 * body,
      body: { Tronco: [5 + 8 * body, -12 + 22 * body, 0], Cabeca: [9 - 5 * body, 10 - 18 * body, 0], Capa: [5 * body, 0, 0] },
    };
  }),
  WorkPull: () => gestureKit(ctx).loop('WorkPull', 1.6, (f) => {
    // cada mão puxa por mais de meio laço (as duas se cruzam na corda) e volta por cima para agarrar adiante
    const hand = (u) => {
      u %= 1;
      const near = track(u, [[0, 0], [0.56, 1], [1, 0]]), over = u > 0.56 ? Math.sin((u - 0.56) / 0.44 * Math.PI) : 0;
      return [0.2 - 0.04 * over, -0.02 - 0.42 * near + 0.16 * over, 0.88 - 0.46 * near];
    };
    const a = f * TAU, heave = Math.cos(2 * (a - 1.7));
    return {
      lead: hand(f), other: hand(f + 0.5), stance: 8, lunge: -0.7 - 0.7 * heave, sway: 0.4 * Math.sin(a),
      body: { Tronco: [2 - 5 * heave, -11 * Math.sin(a + 0.9), 0], Cabeca: [1 + 3 * heave, 9 * Math.sin(a + 0.7), 0] },
    };
  }),
}), { name: 'work', priority: 10 });
