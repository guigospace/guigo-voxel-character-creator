// animations/weapons.js — animações de uso de cada arquétipo de arma (registerClips).
//
// Com arma equipada na configuração (rightWeapon / leftWeapon), substitui Idle, Walk e Run pela pose de segurar
// a arma (as de duas mãos — espada, machado e besta — ficam com as duas mãos na arma em todos os clipes),
// troca o Attack pela variante do arquétipo e acrescenta
// Block (escudo) e Aim (arco e besta). Sem arma, não devolve nada: os clipes ficam como na base.
//
//  - sword1H: corte diagonal de uma mão           - spear: estocada com avanço
//  - sword2H / axe2H: golpe de duas mãos com impacto (antecipação, golpe, contato em clip.userData.impact, segue,
//    pausa, recuperação; o fio vai à frente) e Jump/Roll/Hit/Death/PickUp/Sit com as duas mãos na arma
//  - dagger: estocada rápida (dupla)              - bow: puxar e soltar a flecha (Aim: puxar e segurar)
//  - crossbow: mirar, disparar com coice (Aim: mirar e segurar)
//  - staff: magia (erguer e apontar a gema)       - wand: floreio e apontar
//  - armas de fogo (pistol, smg, rifle, shotgun, rocketLauncher, minigun): mirar e atirar com coice, clarão e peças que
//    se mexem (Aim: mirar e segurar; Fire: rajada contínua das automáticas); poses e tempos em firearms.js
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

import { limitLegs } from '../skirt.js';
import * as THREE from 'three';
import { S, D2R } from '../common.js';
import { lazyClip } from 'guigo-voxel-rig/lazyClips';
import { positionKey } from 'guigo-voxel-rig/cache';
import { registerClips, bodyClipKey, withImpact, legGround, crouchLegs, crouchStep, CROUCH, LOW_STANCE, stanceClips, steadyStep, carryStep, poseOf, mixPose } from './base.js';
import { actionClips, proneClip } from './actions.js';
import { HELD } from './held.js';
import { HW, HC, CH, HZ } from '../face.js';
import { FIREARM_POSES } from './firearms.js';
import { weaponsInHands, fistCenter, mountQuaternion } from '../weapons/registry.js';

const SAMPLES_PER_SECOND = 30;
// braço (ombro → centro do punho) abaixo disto = corpo de braço curto (as alturas baixas, ex.: anão):
// usa a variante `short` dos alvos, quando houver (a pega fica mais à direita e mais baixa: o braço
// esquerdo curto não alcança o meio do peito).
const SHORT_ARM = 12;
const BOW_RELEASE = 0.815;   // a flecha sai da corda (s)
const FLASH_TIME = 0.04;     // clarão de um tiro (s)
const BOLT_TRAVEL = 3;       // curso do ferrolho da sniper (voxels)
const GLIDE_OUT = 2.5;       // quanto a arma de fogo levada numa mão só se afasta do peito ao ir de uma pose a outra (voxels)
const CROUCH_DROP = 2;       // quanto a arma de fogo desce na guarda agachada (voxels)
const REF_PULL = 0.0008;     // quanto a mão esquerda, na arma de fogo, se prende à dobra de referência
const PUMP_TRAVEL = 3;       // curso da telha da escopeta (voxels)
const GUN_STANCE = { PernaE: [-12, 0, 3], PernaD: [12, 0, -3] };   // base do tiro: o pé esquerdo à frente

// ---------------------------------------------------------------------------------------
// poses de cada arquétipo (no lado padrão do arquétipo; a adaga na esquerda usa o espelho)
// ---------------------------------------------------------------------------------------
// segurar / correr: alvo do braço armado (+ corpo, opcional) no Idle/Walk e no Run.
// balanco: fração do balanço de braço do andar que continua no braço armado.
// ataque: { dur, chaves }; cada chave tem t, y (quadril, m), p (ângulos dos outros ossos; ausente = 0)
// e D / E (alvo do braço armado). 'segurar' numa chave = repete a pose de segurar.
// Num alvo: meio = x medido do meio do peito (não do ombro); livre = a mão secundária (armas de duas
// mãos) solta da arma; short = { ... } substitui campos do alvo nos corpos de braço curto (SHORT_ARM).
// As poses são conferidas por testes/colisao_armas.mjs com a arma básica desenhada: até 1 voxel dentro da cabeça, do
// tronco ou do chão em quadros isolados (a regra está em testes/regra_armas.mjs).
const FREE_ARM = { BracoE: [0, 0, 4], AntebracoE: [-12, 0, 0] };
// armas de duas mãos (espada e machado): as duas mãos só se encontram perto do meio do corpo e pouco à
// frente da barriga (braços curtos, ombros largos), então o cabo fica atravessado à frente do corpo, com a
// cabeça da arma para a direita. mid = x a partir do meio do peito.
// o fio (+Z da arma) fica para a frente, para o inimigo
const GUARD_2H = { hand: [-0.22, -0.48, 0.7], mid: true, chin: 7, tip: [-0.92, -0.3, 0.1], edge: [0.1, 0, 1],
  short: { hand: [-0.2, -0.3, 0.78], chin: 3, tip: [-0.98, 0, -0.05], edge: [-0.05, -0.6, 0.8] } };
const GUARD_2H_RUN = { hand: [-0.22, -0.48, 0.7], mid: true, chin: 7, tip: [-0.95, 0.15, 0], edge: [0, 0, 1],
  short: { hand: [-0.2, -0.3, 0.78], chin: 3, tip: [-0.97, 0.15, -0.05], edge: [-0.05, -0.6, 0.8] } };
// golpes de duas mãos com impacto (espada e machado). Fases: antecipação (recua, peso na perna de trás, tronco e
// quadril girados para a direita, a arma vai para trás e para cima, desacelerando: ease 'out'), golpe (muito rápido,
// acelerando: 'in'; o quadril gira, a perna direita vai à frente, o tronco desce), contato (`impact`, em segundos) e
// segue até a ponta ficar na horizontal, à frente ('out'), pausa curta e recuperação até a guarda ('in' e 'out' =
// ease-in-out em duas metades). O contato é com a ponta ~30° acima da horizontal; o arco para na horizontal porque,
// num golpe de cima para baixo, abaixo dela o fio já estaria virado para trás. Na guarda o fio também fica à frente.
//
// A arma percorre um ARCO: a ponta gira de `from` a `to` (direções no sistema do personagem em pé) em torno do eixo
// N = from × to, e a chave diz em que fração do arco está (`a`: 0 = from, 1 = to). Nas chaves do arco o fio (+Z da
// arma) é N × ponta, isto é, aponta para onde a ponta se move no golpe: a lâmina corta de fio em todo o arco (na
// antecipação o arco é percorrido ao contrário e quem vai à frente é o dorso). Entre as chaves, a orientação da arma
// é interpolada por slerp e a posição da mão em linha reta; cada subpasso (≤ 6° de giro) é resolvido a partir do
// anterior, então o braço não troca de solução no meio do caminho (era o salto do machado).
// hand: alvo da mão (frações do braço; mid = x a partir do meio do peito); short = corpos de braço curto.
// y: 'auto' = o quadril desce o que as pernas abertas pedem (os pés ficam no chão), mais dy.
const STRIKE_BODY = {
  // antecipação: peso atrás, tronco e quadril girados para a direita, a cabeça segue olhando para a frente
  windup: { z: -0.015, p: { Quadril: [0, -10, 0], Tronco: [-6, -22, 0], Cabeca: [-2, 28, 0], PernaD: [10, 0, 0], PernaE: [-8, 0, 0], Capa: [-4, 0, 0] }, shortP: { Cabeca: [-12, 28, 0] } },
  // contato: o quadril já girou, a perna direita à frente, o tronco descendo
  contact: { z: 0.02, p: { Quadril: [0, 6, 0], Tronco: [10, 8, 0], Cabeca: [-8, -12, 0], PernaD: [-22, 0, 0], PernaE: [14, 0, 0], Capa: [18, 0, 0] }, shortP: { Cabeca: [-18, -12, 0] } },
  // fim do segue: o corpo todo acompanhou a arma
  follow: { z: 0.025, dy: -0.008, p: { Quadril: [0, 10, 0], Tronco: [16, 14, 0], Cabeca: [-12, -20, 0], PernaD: [-26, 0, 0], PernaE: [16, 0, 0], Capa: [24, 0, 0] }, shortP: { Cabeca: [-22, -20, 0] } },
  back: { z: 0.01, p: { Quadril: [0, 4, 0], Tronco: [6, 4, 0], Cabeca: [-4, -6, 0], PernaD: [-10, 0, 0], PernaE: [6, 0, 0], Capa: [10, 0, 0] }, shortP: { Cabeca: [-14, -6, 0] } },
};
const heavier = (b, k) => ({ ...b, dy: (b.dy || 0) * k, p: Object.fromEntries(Object.entries(b.p).map(([n, r]) => [n, n.startsWith('Perna') || n === 'Tronco' ? [r[0] * k, r[1], r[2]] : r])) });
const STRIKE_HANDS = {
  windup: { hand: [-0.3, -0.05, 0.5], mid: true, chin: 6, short: { hand: [-0.02, -0.28, 0.7], chin: 3 } },
  contact: { hand: [0, -0.2, 0.9], mid: true, chin: 7, short: { hand: [-0.06, -0.3, 0.8], chin: 3 } },
  follow: { hand: [0.05, -0.3, 0.85], mid: true, chin: 7, short: { hand: [0, -0.25, 0.78], chin: 3 } },
  back: { hand: [-0.05, -0.35, 0.75], mid: true, chin: 7, short: { hand: [-0.2, -0.3, 0.78], chin: 3 } },
};
const strikeKey = (t, ease, a, phase, body = STRIKE_BODY[phase]) => ({ t, ease, a, ...STRIKE_HANDS[phase], y: 'auto', ...body });
const STRIKE_SWORD = {
  dur: 0.95, impact: 0.46,
  // por cima da direita, para a frente e um pouco para a esquerda (diagonal), até a ponta ficar na horizontal
  arc: { from: [-0.5, 0.78, -0.38], to: [0.3, 0.25, 0.92], short: { from: [-0.7, 0.68, 0.05], to: [-0.3, 0.2, 0.93] } },
  keys: [
    { t: 0, hold: true },
    strikeKey(0.36, 'out', -0.04, 'windup'),          // antecipação: 0,36 s
    strikeKey(0.46, 'in', 0.75, 'contact'),           // golpe: 0,10 s → contato
    strikeKey(0.58, 'out', 1, 'follow'),              // segue: 0,12 s
    strikeKey(0.63, 'linear', 1, 'follow'),           // pausa: 3 quadros
    strikeKey(0.79, 'in', 0.85, 'back'),              // recuperação: 0,32 s
    { t: 0.95, ease: 'out', hold: true },
  ],
};
const STRIKE_AXE = {
  dur: 1.18, impact: 0.58,
  // mais vertical que a espada: de cima, por trás do ombro direito, até a frente
  arc: { from: [-0.3, 0.85, -0.45], to: [0.22, 0.25, 0.94], short: { from: [-0.65, 0.75, 0.0], to: [-0.2, 0.2, 0.96] } },
  keys: [
    { t: 0, hold: true },
    strikeKey(0.46, 'out', -0.06, 'windup', heavier(STRIKE_BODY.windup, 1.2)),   // antecipação: 0,46 s
    strikeKey(0.58, 'in', 0.75, 'contact', heavier(STRIKE_BODY.contact, 1.2)),    // golpe: 0,12 s → contato
    strikeKey(0.74, 'out', 1, 'follow', heavier(STRIKE_BODY.follow, 1.3)),       // segue: 0,16 s
    strikeKey(0.81, 'linear', 1, 'follow', heavier(STRIKE_BODY.follow, 1.3)),    // pausa: 4 quadros
    strikeKey(0.99, 'in', 0.85, 'back'),                                         // recuperação: 0,37 s
    { t: 1.18, ease: 'out', hold: true },
  ],
};
// Attack2 (sentido contrário ao de Attack) e Attack3 (giro completo do corpo, 1,12 × Attack) das armas de duas mãos.
// `spin`: o Quadril dá uma volta inteira de `from` a `to` segundos (termina em 360° = a pose parada), com um pulinho.
const mirrorBody = (b) => ({ ...b, p: mirrorPose(b.p), shortP: b.shortP && mirrorPose(b.shortP) });
const STRIKE_HANDS_2 = {
  windup: { hand: [-0.05, -0.3, 0.75], mid: true, chin: 7, short: { hand: [-0.13, -0.13, 0.8], chin: 3 } },
  contact: { hand: [-0.07, -0.24, 0.72], mid: true, chin: 7, short: { hand: [-0.27, -0.1, 0.69], chin: 3 } },
  follow: { hand: [-0.06, -0.01, 0.9], mid: true, chin: 7, short: { hand: [-0.22, -0.16, 0.91], chin: 3 } },
};
STRIKE_HANDS_2.back = STRIKE_HANDS_2.follow;
const strike2Key = (t, ease, a, phase, k = 1) => ({ t, ease, a, ...STRIKE_HANDS_2[phase], y: 'auto', ...heavier(mirrorBody(STRIKE_BODY[phase]), k) });
const strikeBack = (dur, impact, k) => ({
  dur, impact,
  // de cima do ombro esquerdo (Attack termina à esquerda) para a direita, até a ponta ficar quase na horizontal
  arc: { from: [-0.12, 0.8, 0.59], to: [-0.87, 0.37, 0.32], short: { from: [0, 0.66, 0.75], to: [-0.99, 0.02, 0.15] } },
  keys: [
    { t: 0, hold: true },
    { ...strike2Key(0.17, 'inOut', 0.88, 'contact', 0.4), hand: [-0.05, -0.42, 0.7] },           // passa pela frente, com a ponta erguida (não pelo chão)
    strike2Key(impact - 0.12, 'out', 0, 'windup', k),
    strike2Key(impact, 'in', 0.6, 'contact', k),
    strike2Key(impact + 0.12, 'out', 1, 'follow', k),
    strike2Key(impact + 0.17, 'linear', 1, 'follow', k),
    { t: dur, ease: 'inOut', hold: true },
  ],
});
// na volta e no contato as mãos vão bem à frente do peito (o cabo, atravessado, não entra no tronco)
const STRIKE_HANDS_3 = {
  windup: { hand: [-0.15, -0.3, 0.85], mid: true, chin: 7, short: { hand: [-0.03, -0.19, 0.89], chin: 3 } },
  contact: { hand: [-0.07, -0.25, 0.95], mid: true, chin: 7, short: { hand: [-0.2, -0.3, 0.98], chin: 3 } },
  follow: { hand: [-0.15, -0.22, 1], mid: true, chin: 7, short: { hand: [-0.06, -0.18, 1], chin: 3 } },
};
const strike3Key = (t, ease, a, phase, body) => ({ ...strikeKey(t, ease, a, phase, body), ...STRIKE_HANDS_3[phase] });
const strikeSpin = (dur, impact, k) => ({
  dur, impact, spin: { from: 0.14, to: impact + 0.06, hop: 0.05 },
  // a arma fica estendida à direita durante a volta e chega à frente no fim dela
  arc: { from: [-0.92, -0.2, -0.33], to: [-0.03, 0.37, 0.93], short: { from: [-0.95, -0.19, -0.23], to: [-0.35, 0.07, 0.93] } },
  keys: [
    { t: 0, hold: true },
    strike3Key(0.24, 'out', 0, 'windup', heavier(STRIKE_BODY.windup, k)),
    strike3Key(impact - 0.14, 'linear', 0.12, 'windup', heavier(STRIKE_BODY.back, k)),
    strike3Key(impact, 'in', 0.75, 'contact', heavier(STRIKE_BODY.contact, k)),
    strike3Key(impact + 0.12, 'out', 1, 'follow', heavier(STRIKE_BODY.follow, k)),
    strike3Key(impact + 0.18, 'linear', 1, 'follow', heavier(STRIKE_BODY.follow, k)),
    { t: dur, ease: 'inOut', hold: true },
  ],
});
// o mesmo alvo com o fio (+Z da arma) invertido, se k = -1 (no curto também)
function flipEdge(a, k) {
  if (k === 1) return a;
  const out = { ...a, edge: a.edge && a.edge.map((v) => -v) };
  if (a.short) out.short = { ...a.short, edge: a.short.edge && a.short.edge.map((v) => -v) };
  return out;
}
// Jump, Roll, Hit, Death, PickUp e Sit com as duas mãos na arma: o braço direito fica na guarda (no sistema do tronco,
// então a arma acompanha o corpo) e a esquerda na pegada. Sentado: a arma de pé ao lado direito, apoiada, até `until`.
const ACTIONS_2H = {
  Roll: { ground: true }, DodgeLeft: { ground: true }, DodgeRight: { ground: true }, Death: { ground: true },   // a arma desce até o chão: o quadril sobe o que faltar
  // deitado: solta a mão esquerda e deixa a arma no chão, à direita, apontada para a frente
  Prone: { ground: true, until: 0.7, release: true, D: { hand: [-0.62, 0.45, 0.2], tip: [-0.1, 1, 0.05], edge: [-1, -0.1, 0] } },
  ProneWalk: { ground: true, always: true, release: true, D: { hand: [-0.62, 0.45, 0.2], tip: [-0.1, 1, 0.05], edge: [-1, -0.1, 0] } },
  Sit: { D: { hand: [-0.22, -0.5, 0.58], mid: true, tip: [-0.6, 0.78, 0.15], edge: [0.05, -0.15, 1], short: { hand: [-0.05, -0.3, 0.78], tip: [-0.75, 0.6, 0.25] } }, until: 0.75 },
};
const EDGE_AXE = { hold: 1 };   // lado do fio do machado na guarda: para a frente, como a espada
const HEAD_UP = { Cabeca: [-10, 0, 0] };   // corpos de braço curto: a barba e o cabelo da frente longe do cabo
const POSES = {
  sword1H: {
    hold: { D: { hand: [-0.35, -0.75, 0.42], tip: [-0.15, 0.3, 1] } },
    run: { D: { hand: [-0.35, -0.65, 0.35], tip: [-0.2, 0.2, 1] } },
    swing: 0.35,
    attack: { dur: 0.9, impact: 0.41, keys: [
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
    attack: STRIKE_SWORD, attack2: strikeBack(0.95, 0.44, 1), attack3: strikeSpin(0.95 * 1.12, 0.58, 1),
    guard: { D: { hand: [-0.05, -0.42, 0.75], mid: true, chin: 7, tip: [-0.75, 0.6, 0.3], edge: [0.3, -0.2, 0.9], short: { hand: [-0.2, -0.3, 0.95], chin: 3, tip: [-0.9, 0.35, 0.2], edge: [0.2, -0.2, 0.9] } } },
    actions: ACTIONS_2H,
  },
  axe2H: {
    // como a espada de duas mãos: o cabo atravessado à frente do corpo, a cabeça do machado à direita
    hold: { D: flipEdge(GUARD_2H, EDGE_AXE.hold), shortBody: HEAD_UP },
    run: { D: flipEdge(GUARD_2H_RUN, EDGE_AXE.hold), shortBody: HEAD_UP },
    swing: 0.05,
    attack: STRIKE_AXE, attack2: strikeBack(1.18, 0.56, 1.2), attack3: strikeSpin(1.18 * 1.12, 0.7, 1.2),
    guard: { D: { hand: [-0.05, -0.42, 0.75], mid: true, chin: 7, tip: [-0.75, 0.6, 0.3], edge: [0.3, -0.2, 0.9], short: { hand: [-0.2, -0.3, 0.95], chin: 3, tip: [-0.9, 0.35, 0.2], edge: [0.2, -0.2, 0.9] } } },
    actions: ACTIONS_2H,
  },
  spear: {
    hold: { D: { hand: [-0.36, -0.68, 0.45], tip: [0.12, 0.22, 1] } },
    run: { D: { hand: [-0.48, -0.62, 0.4], tip: [0.12, 0.35, 1] } },
    swing: 0.3,
    attack: { dur: 0.85, impact: 0.44, keys: [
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
    attack: { dur: 0.55, impact: 0.18, keys: [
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
    attack: { dur: 1.0, impact: 0.6, keys: [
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
    attack: { dur: 1.2, impact: 0.68, keys: [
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
    // deitado, no sistema do chão, como a do arco
    prone: { hand: [0.1, -0.45, 0.5], tip: [0, 0, 1], edge: [0, 1, 0], chest: 34 },
    swing: 0.05,
    attack: { dur: 1.0, impact: 0.52, keys: [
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
    // correndo, o escudo cobre a frente do corpo (perto da pose de Block) e acompanha a passada
    run: { E: { hand: [-0.18, -0.34, 0.88], tip: [0, 1, 0.12], edge: [0.12, -0.05, 0.99], short: { hand: [0.62, -0.25, 0.62], tip: [0, 1, 0.08], edge: [0.72, 0, 0.7] } } },
    block: { E: { hand: [0.016, -0.031, 0.967], tip: [0.005, 1.02, 0.01], edge: [0.011, -0.081, 0.97], short: { hand: [0.643, -0.089, 0.63], tip: [0.017, 0.986, 0.007], edge: [0.733, -0.018, 0.702] } }, body: { Tronco: [0.031, 9.381, -0.157], Cabeca: [0, -8, 0] } },
    swing: 0.3,
    attack: { dur: 0.7, impact: 0.38, keys: [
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
    // deitado: o arco na horizontal, à frente do queixo (hand, tip e edge no sistema do chão; `chest` = quanto o peito sobe)
    prone: { hand: [0.12, -0.1, 0.85], tip: [-1, 0.12, 0], edge: [0, 0, 1], chest: 38 },
    swing: 0.3,
  },
};

// ---------------------------------------------------------------------------------------
// sequência Attack → Attack2 → Attack3 e Guard (um braço, arco e besta; os de duas mãos estão em POSES)
// ---------------------------------------------------------------------------------------
// Attack2 dura o mesmo que Attack e vai no sentido contrário, saindo do lado em que ele termina; Attack3 dura 1,12 ×
// Attack e dá uma volta completa do corpo antes do contato. `impact` = contato (s).
const RIGHT_STEP = { PernaD: [-22, 0, 0], PernaE: [12, 0, 0] }, LEFT_STEP = { PernaD: [12, 0, 0], PernaE: [-20, 0, 0] };
const FEET_TOGETHER = { PernaD: [-6, 0, -3], PernaE: [8, 0, 3] };
const OFF_ARM = (x, z, fore = -30) => ({ BracoE: [x, 0, z], AntebracoE: [fore, 0, 0] });
/** Corte de volta: da esquerda, em baixo, para a direita, em cima (o fio à frente). */
const slashBack = (dur, impact, reach = 1) => ({ dur, impact, keys: [
  { t: 0, hold: true, p: { AntebracoE: [-8, 0, 0] } },
  { t: impact * 0.6, y: -0.012, p: { Tronco: [5, 22, 0], Cabeca: [-4, -14, 0], ...OFF_ARM(10, 14), ...LEFT_STEP, PernaE: [-8, 0, 0], PernaD: [6, 0, 0] },
    D: { hand: [0.02, -0.42, 0.86 * reach], tip: [0.92, 0, 0.4], edge: [-0.4, 0, 0.92] } },
  { t: impact, y: -0.02, p: { Tronco: [4, 0, 0], Cabeca: [-3, 0, 0], ...OFF_ARM(18, 20), ...LEFT_STEP, Capa: [14, 0, 0] },
    D: { hand: [-0.3, -0.3, 0.92 * reach], tip: [0.05, 0.12, 1], edge: [-1, 0, 0.05] } },
  { t: impact * 1.28, y: -0.018, p: { Tronco: [0, -18, 0], Cabeca: [0, 12, 0], ...OFF_ARM(14, 24), ...LEFT_STEP, Capa: [16, 0, 0] },
    D: { hand: [-0.8, -0.02, 0.55], tip: [-0.85, 0.4, 0.35], edge: [-0.35, 0, -0.9] } },
  { t: impact * 1.55, y: -0.012, p: { Tronco: [0, -16, 0], Cabeca: [0, 11, 0], ...OFF_ARM(8, 18), PernaD: [8, 0, 0], PernaE: [-12, 0, 0], Capa: [10, 0, 0] },
    D: { hand: [-0.8, -0.05, 0.5], tip: [-0.8, 0.5, 0.35], edge: [-0.35, 0, -0.9] } },
  { t: dur, hold: true, p: { AntebracoE: [-8, 0, 0] } },
] });
/** Volta completa com a arma estendida à direita, que chega à frente no contato e segue para a esquerda. */
const slashSpin = (dur, impact, reach = 1) => ({ dur, impact, spin: { from: impact * 0.18, to: impact * 1.08, hop: 0.05 }, keys: [
  { t: 0, hold: true, p: { AntebracoE: [-8, 0, 0] } },
  { t: impact * 0.38, p: { Tronco: [3, -20, 0], Cabeca: [0, 14, 0], ...OFF_ARM(-10, 40), ...FEET_TOGETHER, Capa: [20, 0, 0] },
    D: { hand: [-0.85, -0.22, 0.4], tip: [-0.95, 0.1, 0.25], edge: [0.25, 0, 0.95] } },
  { t: impact * 0.76, p: { Tronco: [4, -16, 0], Cabeca: [0, 12, 0], ...OFF_ARM(10, 44), ...FEET_TOGETHER, Capa: [30, 0, 0] },
    D: { hand: [-0.85, -0.22, 0.4], tip: [-0.95, 0.1, 0.25], edge: [0.25, 0, 0.95] } },
  { t: impact, y: -0.02, p: { Tronco: [8, 2, 0], Cabeca: [-6, 0, 0], ...OFF_ARM(22, 26), ...RIGHT_STEP, Capa: [26, 0, 0] },
    D: { hand: [-0.36, -0.32, 0.92 * reach], tip: [-0.1, 0.05, 1], edge: [1, 0, 0.1] } },
  { t: impact * 1.2, y: -0.024, p: { Tronco: [8, 18, 0], Cabeca: [-6, -12, 0], ...OFF_ARM(18, 20), PernaD: [-26, 0, 0], PernaE: [14, 0, 0], Capa: [18, 0, 0] },
    D: { hand: [-0.05, -0.44, 0.88 * reach], tip: [0.8, -0.1, 0.55], edge: [0.55, 0, -0.8] } },
  { t: impact * 1.36, y: -0.022, p: { Tronco: [7, 17, 0], Cabeca: [-6, -12, 0], ...OFF_ARM(16, 18), PernaD: [-24, 0, 0], PernaE: [13, 0, 0], Capa: [12, 0, 0] },
    D: { hand: [-0.08, -0.46, 0.88 * reach], tip: [0.84, -0.12, 0.5], edge: [0.5, 0, -0.84] } },
  { t: dur, hold: true, p: { AntebracoE: [-8, 0, 0] } },
] });
Object.assign(POSES.sword1H, { attack2: slashBack(0.9, 0.38), attack3: slashSpin(0.9 * 1.12, 0.52),
  guard: { D: { hand: [-0.1, -0.3, 0.8], tip: [0.62, 0.78, 0.1], edge: [0.1, 0, 1] }, body: { Tronco: [6, 10, 0], Cabeca: [-4, -9, 0] } } });
Object.assign(POSES.dagger, { attack2: slashBack(0.55, 0.22), attack3: slashSpin(0.55 * 1.12, 0.36),
  guard: { D: { hand: [-0.1, -0.22, 0.75], tip: [0.5, 0.85, 0.15], edge: [0.1, 0, 1] }, body: { Tronco: [8, 8, 0], Cabeca: [-5, -7, 0] } } });
// varinha: risca de volta e, no fim, gira e aponta
Object.assign(POSES.wand, { attack2: slashBack(1.0, 0.44, 0.95), attack3: slashSpin(1.0 * 1.12, 0.6, 0.95),
  guard: { D: { hand: [-0.15, -0.25, 0.78], tip: [0.3, 0.9, 0.3] }, body: { Tronco: [6, 8, 0], Cabeca: [-4, -7, 0] } } });
// lança: varre com a haste para a direita; no fim, gira com a ponta à frente e estoca
Object.assign(POSES.spear, {
  attack2: { dur: 0.85, impact: 0.38, keys: [
    { t: 0, hold: true, p: { AntebracoE: [-8, 0, 0] } },
    { t: 0.22, y: -0.012, p: { Tronco: [4, 24, 0], Cabeca: [-3, -18, 0], ...OFF_ARM(8, 14), PernaD: [6, 0, 0], PernaE: [-10, 0, 0] },
      D: { hand: [-0.3, -0.4, 0.85], tip: [0.55, 0.1, 0.83] } },
    { t: 0.38, y: -0.02, p: { Tronco: [4, 0, 0], Cabeca: [-3, 0, 0], ...OFF_ARM(18, 20), ...LEFT_STEP, Capa: [14, 0, 0] },
      D: { hand: [-0.42, -0.36, 0.9], tip: [0.05, 0.05, 1] } },
    { t: 0.5, y: -0.018, p: { Tronco: [2, -26, 0], Cabeca: [-1, 20, 0], ...OFF_ARM(14, 24), ...LEFT_STEP, Capa: [16, 0, 0] },
      D: { hand: [-0.62, -0.32, 0.72], tip: [-0.4, 0.15, 0.9] } },
    { t: 0.6, y: -0.015, p: { Tronco: [2, -24, 0], Cabeca: [-1, 18, 0], ...OFF_ARM(10, 20), PernaD: [9, 0, 0], PernaE: [-14, 0, 0], Capa: [10, 0, 0] },
      D: { hand: [-0.62, -0.34, 0.7], tip: [-0.36, 0.2, 0.9] } },
    { t: 0.85, hold: true, p: { AntebracoE: [-8, 0, 0] } },
  ] },
  attack3: { dur: 0.85 * 1.12, impact: 0.54, spin: { from: 0.06, to: 0.48, hop: 0.05 }, keys: [
    { t: 0, hold: true, p: { AntebracoE: [-8, 0, 0] } },
    { t: 0.2, p: { Tronco: [2, -18, 0], Cabeca: [0, 16, 0], ...OFF_ARM(-30, 30), ...FEET_TOGETHER, Capa: [20, 0, 0] }, D: { hand: [-0.68, -0.48, 0.1], tip: [0.05, 0.15, 1] } },
    { t: 0.42, p: { Tronco: [2, -20, 0], Cabeca: [0, 16, 0], ...OFF_ARM(-40, 20), ...FEET_TOGETHER, Capa: [30, 0, 0] }, D: { hand: [-0.68, -0.5, -0.02], tip: [0.05, 0.12, 1] } },
    { t: 0.54, y: -0.035, p: { Tronco: [12, 16, 0], Cabeca: [-10, -14, 0], ...OFF_ARM(26, 14, -20), PernaD: [-32, 0, 0], PernaE: [18, 0, 0], Capa: [24, 0, 0] }, D: { hand: [-0.5, -0.36, 0.98], tip: [0.04, 0.03, 1] } },
    { t: 0.68, y: -0.035, p: { Tronco: [12, 16, 0], Cabeca: [-10, -14, 0], ...OFF_ARM(26, 14, -20), PernaD: [-32, 0, 0], PernaE: [18, 0, 0], Capa: [16, 0, 0] }, D: { hand: [-0.5, -0.36, 0.98], tip: [0.04, 0.03, 1] } },
    { t: 0.85 * 1.12, hold: true, p: { AntebracoE: [-8, 0, 0] } },
  ] },
  guard: { D: { hand: [-0.35, -0.35, 0.8], tip: [0.6, 0.75, 0.25] }, body: { Tronco: [6, 8, 0], Cabeca: [-4, -7, 0] } },
});
// cajado: varre com a gema para a direita; no fim, gira e bate de cima para a frente
Object.assign(POSES.staff, {
  attack2: { dur: 1.2, impact: 0.56, keys: [
    { t: 0, hold: true },
    { t: 0.32, y: -0.01, p: { Tronco: [4, 22, 0], Cabeca: [-3, -16, 0], ...OFF_ARM(8, 16), PernaD: [6, 0, 0], PernaE: [-10, 0, 0] }, D: { hand: [-0.35, -0.3, 0.85], tip: [0.6, 0.5, 0.62] } },
    { t: 0.56, y: -0.02, p: { Tronco: [5, -2, 0], Cabeca: [-4, 2, 0], ...OFF_ARM(18, 22), ...LEFT_STEP, Capa: [14, 0, 0] }, D: { hand: [-0.45, -0.3, 0.88], tip: [0, 0.4, 0.92] } },
    { t: 0.72, y: -0.02, p: { Tronco: [3, -26, 0], Cabeca: [-2, 20, 0], ...OFF_ARM(14, 26), ...LEFT_STEP, Capa: [16, 0, 0] }, D: { hand: [-0.68, -0.28, 0.68], tip: [-0.5, 0.5, 0.7] } },
    { t: 0.86, y: -0.016, p: { Tronco: [3, -24, 0], Cabeca: [-2, 18, 0], ...OFF_ARM(10, 22), PernaD: [8, 0, 0], PernaE: [-14, 0, 0], Capa: [10, 0, 0] }, D: { hand: [-0.68, -0.32, 0.66], tip: [-0.45, 0.6, 0.65] } },
    { t: 1.2, hold: true },
  ] },
  attack3: { dur: 1.2 * 1.12, impact: 0.76, spin: { from: 0.1, to: 0.7, hop: 0.06 }, keys: [
    { t: 0, hold: true },
    { t: 0.32, p: { Tronco: [-4, -12, 0], Cabeca: [-2, 10, 0], ...OFF_ARM(-40, 36), ...FEET_TOGETHER, Capa: [22, 0, 0] }, D: { hand: [-0.716, 0.1, 0.66], tip: [-0.2, 1, 0.2] } },
    { t: 0.58, p: { Tronco: [-6, -12, 0], Cabeca: [-4, 10, 0], ...OFF_ARM(-50, 32), ...FEET_TOGETHER, Capa: [30, 0, 0] }, D: { hand: [-0.716, 0.2, 0.62], tip: [-0.1, 1, -0.1] } },
    { t: 0.76, y: -0.03, p: { Tronco: [14, 8, 0], Cabeca: [-10, -6, 0], ...OFF_ARM(10, 26, -40), ...RIGHT_STEP, Capa: [24, 0, 0] }, D: { hand: [-0.5, -0.3, 0.85], tip: [0.04, 0.3, 1] } },
    { t: 0.96, y: -0.03, p: { Tronco: [14, 8, 0], Cabeca: [-10, -6, 0], ...OFF_ARM(10, 24, -40), ...RIGHT_STEP, Capa: [14, 0, 0] }, D: { hand: [-0.5, -0.32, 0.84], tip: [0.04, 0.3, 1] } },
    { t: 1.2 * 1.12, hold: true },
  ] },
  guard: { D: { hand: [-0.4, -0.35, 0.8], tip: [0.5, 0.85, 0.15] }, body: { Tronco: [6, 8, 0], Cabeca: [-4, -7, 0] } },
});
// escudo sozinho: varre para a esquerda com a face do escudo; no fim, gira e empurra. A guarda dele é a pose de Block.
const SHOVE = { hand: [-0.12, -0.14, 0.96], tip: [-0.03, 1.1, 0.02], edge: [0, 0, 1], short: { hand: [0.67, -0.1, 0.61], tip: [0.04, 0.99, 0], edge: [0.77, -0.04, 0.71] } };
Object.assign(POSES.shield, {
  attack2: { dur: 0.7, impact: 0.36, keys: [
    { t: 0, hold: true, p: { AntebracoD: [-8, 0, 0] } },
    { t: 0.2, y: -0.01, p: { Tronco: [4, -22, 0], Cabeca: [-2, 17, 0], AntebracoD: [-30, 0, 0], BracoD: [10, 0, -10], PernaE: [8, 0, 0], PernaD: [-10, 0, 0] }, E: SHOVE },
    { t: 0.36, y: -0.02, p: { Tronco: [5, 12, 0], Cabeca: [-3, -9, 0], AntebracoD: [-30, 0, 0], BracoD: [-16, 0, -14], ...RIGHT_STEP, Capa: [14, 0, 0] }, E: { hand: [0.35, -0.12, 0.9], tip: [0, 1, 0.05], edge: [0.55, 0, 0.83], short: { hand: [0.7, -0.1, 0.6], edge: [0.8, 0, 0.6] } } },
    { t: 0.48, y: -0.02, p: { Tronco: [4, 24, 0], Cabeca: [-2, -18, 0], AntebracoD: [-30, 0, 0], BracoD: [-20, 0, -14], ...RIGHT_STEP, Capa: [12, 0, 0] }, E: { hand: [0.62, -0.12, 0.74], tip: [0, 1, 0.05], edge: [0.85, 0, 0.5] } },
    { t: 0.7, hold: true, p: { AntebracoD: [-8, 0, 0] } },
  ] },
  attack3: { dur: 0.7 * 1.12, impact: 0.46, spin: { from: 0.06, to: 0.44, hop: 0.05, dir: -1 }, keys: [
    { t: 0, hold: true, p: { AntebracoD: [-8, 0, 0] } },
    { t: 0.18, p: { Tronco: [2, 16, 0], Cabeca: [0, -12, 0], AntebracoD: [-40, 0, 0], BracoD: [-6, 0, -28], ...FEET_TOGETHER, Capa: [20, 0, 0] }, E: { hand: [0.62, -0.2, 0.72], tip: [0, 1, 0.05], edge: [0.85, 0, 0.5] } },
    { t: 0.34, p: { Tronco: [2, 20, 0], Cabeca: [0, -15, 0], AntebracoD: [-40, 0, 0], BracoD: [6, 0, -26], ...FEET_TOGETHER, Capa: [28, 0, 0] }, E: { hand: [0.6, -0.2, 0.74], tip: [0, 1, 0.05], edge: [0.8, 0, 0.55] } },
    { t: 0.46, y: -0.025, p: { Tronco: [10, -14, 0], Cabeca: [-6, 10, 0], AntebracoD: [-24, 0, 0], BracoD: [18, 0, -12], PernaE: [-26, 0, 0], PernaD: [14, 0, 0], Capa: [22, 0, 0] }, E: SHOVE },
    { t: 0.56, y: -0.025, p: { Tronco: [10, -14, 0], Cabeca: [-6, 10, 0], AntebracoD: [-24, 0, 0], BracoD: [18, 0, -12], PernaE: [-26, 0, 0], PernaD: [14, 0, 0], Capa: [14, 0, 0] }, E: SHOVE },
    { t: 0.7 * 1.12, hold: true, p: { AntebracoD: [-8, 0, 0] } },
  ] },
});
// arco: Attack2 bate com o arco (da direita para a esquerda); Attack3 gira e dispara (bowAttack)
Object.assign(POSES.bow, {
  attack2: { dur: 1.3, impact: 0.5, keys: [
    { t: 0, hold: true, p: { BracoD: [0, 0, -4], AntebracoD: [-15, 0, 0] } },
    { t: 0.3, y: -0.012, p: { Tronco: [4, -30, 0], Cabeca: [-2, 24, 0], BracoD: [12, 0, -12], AntebracoD: [-30, 0, 0], PernaE: [8, 0, 0], PernaD: [-8, 0, 0] }, E: { hand: [0.3, -0.35, 0.86], tip: [0, 0.72, 0.7], edge: [0.1, -0.7, 0.72] } },
    { t: 0.5, y: -0.02, p: { Tronco: [5, 6, 0], Cabeca: [-3, -4, 0], BracoD: [-14, 0, -16], AntebracoD: [-30, 0, 0], ...RIGHT_STEP, Capa: [14, 0, 0] }, E: { hand: [0.5, -0.3, 0.86], tip: [0.1, 0.65, 0.75], edge: [0.25, -0.7, 0.67] } },
    { t: 0.66, y: -0.02, p: { Tronco: [4, 26, 0], Cabeca: [-2, -20, 0], BracoD: [-20, 0, -16], AntebracoD: [-30, 0, 0], ...RIGHT_STEP, Capa: [14, 0, 0] }, E: { hand: [0.75, -0.3, 0.62], tip: [0.5, 0.65, 0.57], edge: [0.35, -0.7, 0.62] } },
    { t: 0.86, y: -0.014, p: { Tronco: [3, 20, 0], Cabeca: [-2, -15, 0], BracoD: [-12, 0, -10], AntebracoD: [-24, 0, 0], PernaD: [-12, 0, 0], PernaE: [7, 0, 0], Capa: [8, 0, 0] }, E: { hand: [0.7, -0.4, 0.55], tip: [0.4, 0.65, 0.65], edge: [0.3, -0.7, 0.65] } },
    { t: 1.3, hold: true, p: { BracoD: [0, 0, -4], AntebracoD: [-15, 0, 0] } },
  ] },
  guard: { E: { hand: [0.35, -0.25, 0.85], tip: [-0.35, 0.93, 0.1], edge: [0.35, 0, 0.93], short: { hand: [0.7, -0.25, 0.7], tip: [0.15, 1, 0.3] } }, body: { Tronco: [6, -10, 0], Cabeca: [-4, 9, 0], BracoD: [-38, 0, -6], AntebracoD: [-78, 0, 0] } },
});
// besta: Attack2 empurra com a besta, as duas mãos nela; Attack3 gira e dispara
const AIM_X = POSES.crossbow.aim;
Object.assign(POSES.crossbow, {
  attack2: { dur: 1.0, impact: 0.42, keys: [
    { t: 0, hold: true },
    { t: 0.24, y: -0.01, p: { Tronco: [0, -52, 0], Cabeca: [0, 44, 0], PernaD: [10, 0, 0], PernaE: [-8, 0, 0] }, shortP: { Tronco: [0, -72, 0], Cabeca: [-6, 62, 0] }, D: { ...POSES.crossbow.hold.D, tip: [0.75, 0.2, 0.5], edge: [-0.1, 0.95, -0.2], short: { ...POSES.crossbow.hold.D.short, tip: [0.85, 0.1, 0.4], edge: [0, 1, 0] } } },
    { t: 0.42, y: -0.025, p: { Tronco: [10, -18, 0], Cabeca: [-6, 14, 0], ...RIGHT_STEP, Capa: [16, 0, 0] }, shortP: { Tronco: [10, -48, 0], Cabeca: [-12, 42, 0] }, D: { hand: [0.02, -0.3, 0.8], mid: true, tip: [0.75, 0.15, 0.6], edge: [0, 1, 0], short: { hand: [-0.05, -0.25, 0.8], tip: [0.85, 0.1, 0.45], edge: [0, 1, 0] } } },
    { t: 0.56, y: -0.025, p: { Tronco: [10, -16, 0], Cabeca: [-6, 12, 0], ...RIGHT_STEP, Capa: [12, 0, 0] }, shortP: { Tronco: [10, -46, 0], Cabeca: [-12, 40, 0] }, D: { hand: [0.02, -0.3, 0.8], mid: true, tip: [0.75, 0.15, 0.6], edge: [0, 1, 0], short: { hand: [-0.05, -0.25, 0.8], tip: [0.85, 0.1, 0.45], edge: [0, 1, 0] } } },
    { t: 1.0, hold: true },
  ] },
  attack3: { dur: 1.12, impact: 0.66, spin: { from: 0.06, to: 0.54, hop: 0.05 }, keys: [
    { t: 0, hold: true }, { t: 0.36, aim: true, p: FEET_TOGETHER }, { t: 0.64, aim: true, p: { PernaD: [8, 0, 0], PernaE: [-12, 0, 0] } },
    { t: 0.69, linear: true, p: { Tronco: [-3, -45, 0], Cabeca: [-8, 28, 0], PernaD: [8, 0, 0], PernaE: [-12, 0, 0] }, shortP: { Tronco: [-3, -68, 0], Cabeca: [-10, 63, 0] },
      D: { hand: [0.08, -0.32, 0.6], mid: true, tip: [0.68, 0.18, 0.68], edge: [-0.13, 0.98, -0.13], short: { ...AIM_X.D.short, tip: [0.85, 0.18, 0.48], edge: [-0.13, 0.98, -0.1] } } },
    { t: 0.84, aim: true, p: { PernaD: [6, 0, 0], PernaE: [-8, 0, 0] } }, { t: 1.12, hold: true },
  ] },
  guard: { D: { hand: [0.05, -0.36, 0.64], mid: true, tip: [0.7, 0.5, 0.5], edge: [-0.3, 0.85, -0.4], short: { hand: [-0.05, -0.26, 0.76], tip: [0.85, 0.35, 0.4], edge: [-0.3, 0.93, -0.2] } }, body: { Tronco: [4, -42, 0], Cabeca: [-4, 34, 0] }, shortBody: { Tronco: [0, -68, 0], Cabeca: [-6, 60, 0] } },
});

Object.assign(POSES, FIREARM_POSES);

// ---------------------------------------------------------------------------------------
// utilidades de pose
// ---------------------------------------------------------------------------------------
const smooth = (t) => t * t * (3 - 2 * t);
// curvas de suavização dos golpes de duas mãos (u ∈ [0, 1] → [0, 1])
const EASE = { linear: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), inOut: smooth };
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

function swapSide(n) { return /(D|E)$/.test(n) && n !== 'Tronco' ? n.slice(0, -1) + (n.endsWith('D') ? 'E' : 'D') : n; }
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
  // keep = true: só parte da solução anterior (guess), sem as outras sementes: a solução segue contínua
  // de um subpasso para o outro (golpes de duas mãos, resolvidos em passos pequenos)
  return (target, guess, keep = false) => {
    if (target.short) target = isShort ? { ...target, ...target.short, short: undefined } : { ...target, short: undefined };
    const key = JSON.stringify(target) + '|' + (guess ? guess.map((v) => v.toFixed(keep ? 2 : 0)).join(',') : '') + (keep ? '|k' : '');
    if (cache.has(key)) return cache.get(key);
    // hand: a partir do ombro; com mid = true, x a partir do meio do peito (armas de duas mãos)
    // abs: posição da mão já em voxels no sistema do tronco (subpassos dos golpes de duas mãos)
    if (target.abs) targetP.set(...target.abs);
    else {
      targetP.set(...target.hand).multiplyScalar(c.len).add(c.pB);
      if (target.mid) targetP.x -= c.pB.x;
      // chin = k: o centro da mão fica k voxels abaixo do ponto mais baixo da frente da cabeça (barba, franja)
      if (target.chin !== undefined) targetP.y = Math.min(targetP.y, chinY - target.chin);
    }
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
    if (!(keep && guess)) seeds.push([-30, 0, -sign * 10, -60, 0, 40, 0, 0], [-90, 0, -sign * 10, -30, 0, 60, 0, 0], [-140, 0, -sign * 20, -40, 0, 0, 0, 0], [-60, 0, sign * 60, -80, 0, 0, 0, 0], [-10, 0, sign * 10, -90, 0, -40, 0, 0]);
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
 * (com o punho alinhado ao cabo, +Y da arma, ou ao eixo `secondary.axis` da pose do arquétipo). Trabalha no sistema do tronco.
 */
function createSecondaryHand(root, fixed, free, arch) {
  const cf = armChain(root, fixed), cl = armChain(root, free);
  if (!cf || !cl) return null;
  const qMount = mountQuaternion(arch, fixed === 'D' ? 'right' : 'left');
  const sign = free === 'E' ? 1 : -1;
  const through = (POSES[arch.id].secondary && POSES[arch.id].secondary.axis) || [0, 1, 0];   // eixo da arma que atravessa o punho
  const target = new THREE.Vector3(), axisY = new THREE.Vector3(), hand = new THREE.Vector3(), q = new THREE.Quaternion(), qW = new THREE.Quaternion(), e = new THREE.Vector3();
  const reach = (pose, point, state) => {
    const b = pose.p['Braco' + fixed] || [0, 0, 0], a = pose.p['Antebraco' + fixed] || [0, 0, 0], w = pose.p['Arma' + fixed] || [0, 0, 0];
    cf.hand(b, a, target, q);
    q.multiply(quatFrom(w, qW)).multiply(qMount);
    target.add(e.set(...point).applyQuaternion(q));
    axisY.set(...through).applyQuaternion(q);
    const prev = state.ref || (pose.retry && state.x ? state.x.slice() : null), pull = state.ref ? REF_PULL : 0.0005;
    const cost = (x) => {
      cl.hand([x[0], x[1], x[2]], [x[3], x[4]], hand, q);
      let r = hand.distanceToSquared(target) + 4 * (1 - e.set(0, 0, 1).applyQuaternion(q).dot(axisY));
      r += limits(x, sign) + 0.00005 * (x[1] * x[1] + x[4] * x[4]);
      if (prev) for (let k = 0; k < 5; k++) r += pull * (x[k] - prev[k]) ** 2;   // golpes: sem pulo de solução
      return r;
    };
    let r;
    if (state.x) r = minimize(cost, state.x, 8, 0.05);
    // pose.retry (golpes de duas mãos): se a mão ficou longe da pegada, tenta também com passo grande a partir da
    // solução anterior (escapa de um mínimo local sem pular para uma solução distante)
    if (r && pose.retry) {
      cl.hand([r.x[0], r.x[1], r.x[2]], [r.x[3], r.x[4]], hand);
      if (hand.distanceTo(target) > 0.5) for (const st of [16, 32, 64]) { const t2 = minimize(cost, state.x, st, 0.05); if (t2.cost < r.cost) r = t2; }
    }
    if (!r) for (const s of [[-60, 0, -sign * 20, -70, 0], [-30, 0, -sign * 30, -100, 0], [-100, 0, -sign * 10, -40, 0]]) { const t = minimize(cost, s, 32, 0.05); if (!r || t.cost < r.cost) r = t; }
    if (state.ref) for (let i = 0; i < 12; i++) { const t = minimize(cost, r.x, 4, 0.02), gain = r.cost - t.cost; if (gain > 0) r = t; if (gain < 1e-5) break; }
    // armas de fogo: a primeira solução vai até o fundo do vale; senão o cotovelo escorrega quadro a quadro e o laço não emenda
    if (!state.x && POSES[arch.id].fire) for (let i = 0; i < 40; i++) { const t = minimize(cost, r.x, 8, 0.02), gain = r.cost - t.cost; if (gain > 0) r = t; if (gain < 1e-6) break; }
    state.x = r.x;
    cl.hand([r.x[0], r.x[1], r.x[2]], [r.x[3], r.x[4]], hand);
    state.error = Math.max(state.error || 0, hand.distanceTo(target));
    pose.p['Braco' + free] = [r.x[0], r.x[1], r.x[2]];
    pose.p['Antebraco' + free] = [r.x[3], r.x[4], 0];
    return pose;
  };
  return reach;
}

/**
 * Mão secundária das armas de fogo. Com a arma baixa (hold) e com ela no alvo, o cotovelo esquerdo dobra de jeitos
 * diferentes; seguir quadro a quadro uma das dobras deixa a mão longe da pegada na outra pose. Aqui a dobra de cada pose
 * conhecida é achada uma vez e a de qualquer outra parte da média delas, conforme a distância do braço direito a `low` e às
 * de `high`. Só depende da pose: os laços emendam e a volta é igual à ida.
 * Mesma assinatura de createSecondaryHand; state.goal = mais uma pose de `high`, com a dobra dela: { arm, x }.
 */
function createGunHand(reach, low, high, onlyHigh) {
  const BONES = ['BracoD', 'AntebracoD', 'ArmaD'];
  const far = (p, arm) => BONES.reduce((d, n) => d + p[n].reduce((v, a, k) => v + Math.abs(a - arm[n][k]), 0), 0);
  const fold = (arm, x, point) => { const st = { x }; reach({ p: { ...arm } }, point, st); return { arm, x: st.x }; };
  const mid = (a, b, u) => Object.fromEntries(BONES.map((n) => [n, a[n].map((v, k) => v + (b[n][k] - v) * u)]));
  // leva a dobra de uma pose conhecida até `arm`, em passos pequenos (de uma vez, cairia noutra dobra)
  const carry = (from, arm, point) => { let x = from.x; for (let i = 1; i <= 12; i++) x = fold(mid(from.arm, arm, i / 12), x, point).x; return { arm, x }; };
  let made = null;
  const anchors = (point) => {
    if (made) return made;
    const first = fold(high[0], undefined, point);
    return (made = { low: fold(low, undefined, point), high: [first, ...high.slice(1).map((arm) => carry(first, arm, point))] });
  };
  return (pose, point, state) => {
    for (const n of BONES) pose.p[n] ||= [0, 0, 0];
    const A = anchors(point), H = [...A.high, ...(state.goal ? [state.goal] : [])], d = H.map((h) => far(pose.p, h.arm));
    const k = d.map((v) => 1 / (v + 1) ** 3), sum = k.reduce((a, b) => a + b), up = first5((i) => H.reduce((v, h, j) => v + h.x[i] * k[j], 0) / sum);
    const dl = far(pose.p, A.low.arm), w = onlyHigh ? 1 : smooth(dl / (dl + Math.min(...d) + 1e-6));
    const st = { ref: first5((i) => A.low.x[i] + (up[i] - A.low.x[i]) * w) };
    st.x = st.ref.slice();
    reach({ p: pose.p }, point, st);
    state.x = st.x; state.error = Math.max(state.error || 0, st.error);
    return pose;
  };
}
const first5 = (fn) => [0, 1, 2, 3, 4].map(fn);

// ---------------------------------------------------------------------------------------
// fábrica de clipes
// ---------------------------------------------------------------------------------------
/** Algum alvo do arquétipo depende da altura do queixo (barba, franja)? */
const usesChin = (id) => /"chin":/.test(JSON.stringify(POSES[id]));
registerClips((ctx) => {
  const { root, cfg, clip, wings, tail, isFairy } = ctx;
  const hands = weaponsInHands(cfg, []);
  if (!hands.D && !hands.E) return {};
  const aD = hands.D && hands.D.archetype, aE = hands.E && hands.E.archetype;
  const both = aD && aD.hands === 'both';
  const bow = aE && aE.id === 'bow';
  const hasWeapon = { D: !!root.getObjectByName('ArmaD'), E: !!root.getObjectByName('ArmaE') };

  // Tudo o que custa (solucionador, poses de segurar) fica em prepare(), que roda uma vez, no primeiro clipe pedido.
  /** @type {ReturnType<typeof prepare> | null} */ let ready = null;
  const make = (name) => (ready ??= prepare())[name];
  HELD.set(ctx, () => make('held'));

  function prepare() {
  // solucionadores de cada mão armada e da mão secundária
  const chinY = chinHeight(root);
  const sun = { D: aD ? createSolver(root, 'D', aD, chinY) : null, E: aE ? createSolver(root, 'E', aE, chinY) : null };
  let secondary = both ? createSecondaryHand(root, 'D', 'E', aD) : bow ? createSecondaryHand(root, 'E', 'D', aE) : null;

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
    return r;
  };

  // corda e flecha do arco
  const bowstringTop = root.getObjectByName('CordaSup'), bowstringBottom = root.getObjectByName('CordaInf'), arrow = root.getObjectByName('Flecha');
  const yNock = arrow ? arrow.position.y / S : 3.5;
  const cD = armChain(root, 'D'), drawScale = cD ? cD.len / 14.5 : 1;   // 14,5 = braço da altura média
  const short = cD ? cD.len < SHORT_ARM : false;
  // peso da mão secundária para uma definição (0 = solta: alvo.free, ou alvo.short.free num corpo de braço curto)
  // ângulos do corpo de uma definição (shortBody substitui body nos corpos de braço curto)
  const bodyOf = (d) => (short && d.shortBody) || d.body || {};
  const secFor = (d, L) => { const al = d && d[L]; return al && (al.free || (short && al.short && al.short.free)) ? 0 : 1; };

  // pegada secundária; pose.pump = quanto a telha da escopeta está para trás (voxels): a mão vai junto
  const grip2 = (aD && short && POSES[aD.id].secondary && POSES[aD.id].secondary.shortPoint) || (aD && aD.secondaryGrip);
  const gripAt = (pose) => (pose.pump ? [grip2[0], grip2[1] - pose.pump, grip2[2]] : grip2);

  // amostra uma função de pose em [0, dur], com a mão secundária posta a cada amostra
  // `settle` (só nos clipes adiados): num laço, a mão secundária já começa na solução em que termina; num golpe, ela volta à
  // solução do Idle (há mais de um jeito de o cotovelo dobrar até o mesmo ponto)
  function sample(name, dur, fn, loop = true, rate = SAMPLES_PER_SECOND, times = null, settle = false, seed = null) {
    const n = times ? times.length - 1 : Math.max(2, Math.round(dur * rate));
    const keys = [], state = !seed ? {} : seed.goal ? { goal: seed.goal } : { x: seed.slice() };   // seed: a dobra do braço esquerdo de que o clipe parte
    const back = settle && secondary && both && !gun ? settleHand(n, dur, fn, loop, state) : null;
    for (let i = 0; i <= n; i++) {
      const t = times ? times[i] : (i / n) * dur, pose = fn(t);
      for (const L of ['D', 'E']) if (hasWeapon[L] && !pose.p['Arma' + L]) pose.p['Arma' + L] = [0, 0, 0];
      if (secondary && both && (pose.sec ?? 1) > 0) {
        const k = pose.sec ?? 1, loose = { BracoE: pose.p.BracoE || [0, 0, 0], AntebracoE: pose.p.AntebracoE || [0, 0, 0] };
        const error = state.error;
        secondary(pose, gripAt(pose), state);
        if (back) back(i, pose);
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
      if (gun && !pose.freeHead) clearHead(pose);
      if (pose.ground) pose.y += groundLift(pose, weaponMeshes.length ? weaponMeshes : allMeshes);
      keys.push(pose);
    }
    const c = clip(name, dur, keys, loop);
    if (bow) bowTracks(c, keys);
    if (state.error !== undefined) c.userData.secondaryHandError = state.error;
    return c;
  }

  function settleHand(n, dur, fn, loop, state) {
    const names = ['BracoE', 'AntebracoE'], solve = (i, st) => { const pose = fn((i / n) * dur); if ((pose.sec ?? 1) <= 0) return null; secondary(pose, gripAt(pose), st); return names.map((b) => pose.p[b]); };
    if (loop) {   // parte da dobra do Idle e dá três voltas antes, para assentar; o que sobrar na emenda some no último quarto
      const st = {}; secondary({ p: { ...hold.D } }, aD.secondaryGrip, st);
      for (let r = 0; r < 3; r++) for (let i = 0; i <= n; i++) solve(i, st);
      state.x = st.x;
      if (!st.x) return null;
      const probe = { x: st.x }, first = solve(0, probe); let last = null; for (let i = 1; i <= n; i++) last = solve(i, probe);
      return (i, pose) => {
        const u = smooth(Math.max(0, (i / n - 0.75) * 4));
        if (first && last && u > 0) names.forEach((b, j) => { pose.p[b] = pose.p[b].map((v, k) => v + (first[j][k] - last[j][k]) * u); });
      };
    }
    const gap = (a, b) => a && b ? Math.max(...a.flatMap((r, j) => r.map((v, k) => Math.abs(v - b[j][k])))) : Infinity;
    const fw = [], bw = [], sf = {}, sb = {};
    for (let i = 0; i <= n; i++) fw.push(solve(i, sf));
    const rest = solve(0, {});   // a pose do Idle
    if (gap(fw[n], rest) < 3) return null;
    sb.x = rest.flat().slice(0, 5);
    for (let i = n; i >= 0; i--) bw[i] = solve(i, sb);
    // troca de solução onde as duas mais se aproximam, em 1/10 do clipe
    // (e cedo o bastante para a passagem acabar antes do fim)
    const half = Math.max(2, n * 0.05), late = Math.floor(n - half);
    let at = late; for (let i = Math.round(n * 0.1); i <= late; i++) if (gap(fw[i], bw[i]) < gap(fw[at], bw[at])) at = i;
    if (gap(fw[0], bw[0]) < 3) at = -n;
    return (i, pose) => {
      const u = smooth(Math.min(1, Math.max(0, (i - at + half) / (2 * half))));
      if (u > 0 && bw[i]) names.forEach((b, j) => { pose.p[b] = pose.p[b].map((v, k) => v + (bw[i][j][k] - v) * u); });
    };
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
  const hold = {}, holdX = {}, readyArm = {}, run = {}, holdBody = {}, runBody = {};
  for (const [L, a] of sides) {
    const ds = poseDef(a, L, 'hold'), dc = poseDef(a, L, 'run');
    const rs = resolve(L, ds), dr = POSES[a.id].ready ? resolve(L, poseDef(a, L, 'ready')) : rs;   // ready: de onde o solucionador parte
    hold[L] = rs.p; holdX[L] = dr.x; readyArm[L] = dr.p; run[L] = dc === ds ? rs.p : resolve(L, dc, rs.x).p;
    if (L === 'D' || !aD) { Object.assign(holdBody, bodyOf(ds)); Object.assign(runBody, bodyOf(dc)); }
  }
  const secHold = aD ? secFor(poseDef(aD, 'D', 'hold'), 'D') : 1, secRun = aD ? secFor(poseDef(aD, 'D', 'run'), 'D') : 1;
  const grab = secondary;   // a mão direto na pegada, sem poses de referência
  if (gun) secondary = createGunHand(secondary, hold.D, [readyArm.D, ...['aim', 'lowAim', 'guard'].map((n) => resolve('D', poseDef(aD, 'D', n), holdX.D).p)], !secHold);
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
  /** @type {Record<string, any>} */ const out = {
    held: {
      hold, holdBody, both: !!both, remade: !!actionDefs, bow: !!bow, short, gun: !!gun,
      sample: (name, dur, fn, loop) => sample(name, dur, (t) => { const k = fn(t); return k.sec === undefined ? { ...k, sec: secHold } : k; }, loop, SAMPLES_PER_SECOND, null, true),
      hands: { ...(aD ? { D: aD.id } : {}), ...(aE ? { E: aE.id } : {}) },
      solve: (side, target) => resolve(side, { [side]: target }, holdX[side]).p,
    },
    // (armas de fogo: a mão esquerda assenta antes, para o laço emendar)
    Idle: () => sample('Idle', 2, idle, true, SAMPLES_PER_SECOND, null, !!gun),
    Walk: () => sample('Walk', 1, step(1, 28, 17, 12, 0.02, 0, 14, hold, holdBody, secHold), true, SAMPLES_PER_SECOND, null, !!gun),
    Run: () => sample('Run', 0.66, step(0.66, 45, 40, 70, 0.035, 10, 34, run, runBody, secRun), true, SAMPLES_PER_SECOND, null, !!gun),
  };

  // ---------- armas de fogo: levar a arma de uma pose a outra ----------
  // Girar cada junta direto da arma baixa até a mira passaria por poses que a mão esquerda não alcança. Aqui a mão vai em linha
  // reta (a que está numa mão só, um pouco para fora, longe do peito) e a arma gira pelo caminho mais curto, com o braço resolvido em passos a partir das duas pontas.
  const ARM = ['BracoD', 'AntebracoD', 'ArmaD'], glides = new Map();
  const armFar = (a, b) => ARM.reduce((d, n) => d + a[n].reduce((v, x, i) => v + Math.abs(x - b[n][i]), 0), 0);
  /** u (0..1) → ângulos do braço direito entre as poses `a` e `b`. */
  function glide(a, b, out = secHold ? 0 : GLIDE_OUT) {
    const id = (p) => JSON.stringify(ARM.map((n) => p[n])), key = out + id(a) + id(b), back = glides.get(out + id(b) + id(a));
    if (glides.has(key)) return glides.get(key);
    if (back) return (u) => back(1 - u);   // a volta é a ida ao contrário
    const qMount = mountQuaternion(aD, 'right'), qW = new THREE.Quaternion(), flat = (p) => [...p.BracoD, ...p.AntebracoD.slice(0, 2), ...p.ArmaD];
    const end = (p) => { const pos = new THREE.Vector3(), q = new THREE.Quaternion(); cD.hand(p.BracoD, p.AntebracoD, pos, q); return { pos, q: q.multiply(quatFrom(p.ArmaD, qW)).multiply(qMount), x: flat(p) }; };
    const A = end(a), B = end(b), n = Math.max(4, Math.ceil(Math.max(A.q.angleTo(B.q) / (8 * D2R), A.pos.distanceTo(B.pos))));
    const at = (i, x) => {
      const u = i / n, q = A.q.clone().slerp(B.q, u);
      const pos = A.pos.clone().lerp(B.pos, u); const bow = Math.sin(Math.PI * u); pos.z += out * bow; if (short && secHold) pos.y -= bow;   // braço curto: passa mais longe do queixo
      return sun.D({ abs: pos.toArray(), tip: new THREE.Vector3(0, 1, 0).applyQuaternion(q).toArray(), edge: new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() }, x, true).x;
    };
    const fw = [A.x], bw = []; bw[n] = B.x;
    for (let i = 1; i <= n; i++) fw[i] = at(i, fw[i - 1]);
    for (let i = n - 1; i >= 0; i--) bw[i] = at(i, bw[i + 1]);
    // passa de um lado para o outro onde as duas soluções mais se aproximam
    const gap = (i) => Math.max(...fw[i].map((v, k) => Math.abs(v - bw[i][k]))), half = Math.max(1, n * 0.25);
    let cut = Math.round(n / 2); for (let i = Math.ceil(half); i <= n - half; i++) if (gap(i) < gap(cut) - 1) cut = i;
    const xs = fw.map((v, i) => { const w = smooth(Math.min(1, Math.max(0, (i - cut + half) / (2 * half)))); return v.map((x, k) => x + (bw[i][k] - x) * w); });
    const path = (u) => { const g = Math.min(1, Math.max(0, u)) * n, i = Math.min(n - 1, Math.floor(g)), x = xs[i].map((v, k) => v + (xs[i + 1][k] - v) * (g - i)); return { BracoD: x.slice(0, 3), AntebracoD: [x[3], x[4], 0], ArmaD: x.slice(5) }; };
    glides.set(key, path);
    return path;
  }
  /** A mesma pose com a arma mais baixa: na guarda agachada, com o tronco inclinado, ela entraria no rosto. */
  function lowered(p) {
    const pos = new THREE.Vector3(), q = new THREE.Quaternion(), qW = new THREE.Quaternion(), x = [...p.BracoD, ...p.AntebracoD.slice(0, 2), ...p.ArmaD];
    cD.hand(p.BracoD, p.AntebracoD, pos, q); q.multiply(quatFrom(p.ArmaD, qW)).multiply(mountQuaternion(aD, 'right')); pos.y -= CROUCH_DROP;
    return sun.D({ abs: pos.toArray(), tip: new THREE.Vector3(0, 1, 0).applyQuaternion(q).toArray(), edge: new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray() }, x, true).p;
  }
  /** Põe chaves intermediárias onde a arma de fogo vai de uma pose a outra bem diferente. */
  function carried(ch) {
    if (!gun) return ch;
    return ch.flatMap((b, i) => {
      const a = ch[i - 1];
      if (!a || !ARM.every((n) => a.p[n] && b.p[n]) || armFar(a.p, b.p) < 60) return [b];
      const path = glide(a.p, b.p), n = 12;
      return [...Array.from({ length: n - 1 }, (_, j) => { const k = sampleKeys([a, b], a.t + (b.t - a.t) * (j + 1) / n); return { ...k, linear: true, p: { ...k.p, ...path((b.linear ? (v) => v : smooth)((j + 1) / n)) } }; }), { ...b, linear: true }];
    });
  }

  // ---------- chaves com alvos → chaves com ângulos ----------
  // (a outra mão, se tiver arma própria, continua na pose de segurar)
  function keysFor(a, side, list) {
    const other = side === 'D' ? 'E' : 'D';
    const mirror = side !== defaultSideOf(a);
    let guess = resolve(side, poseDef(a, side, POSES[a.id].ready ? 'ready' : 'hold')).x;
    return list.map((k0) => {
      const pk = mirror ? mirrorPose(k0.p || {}) : { ...(k0.p || {}) };
      if (short && k0.shortP) Object.assign(pk, mirror ? mirrorPose(k0.shortP) : k0.shortP);
      const k = { ...k0, p: {} };
      let def = k0[defaultSideOf(a)] ? { [side]: mirror ? mirrorTarget(k0[defaultSideOf(a)]) : k0[defaultSideOf(a)] } : null;
      for (const name of ['hold', 'aim', 'recoil', 'lowAim', 'lowRecoil', 'block', 'guard']) if (k0[name]) { def = poseDef(a, side, name); Object.assign(k.p, bodyOf(def)); }
      Object.assign(k.p, pk);
      // armas de duas mãos: uma chave 'hold' é exatamente a pose do Idle (o golpe parte dela e volta a ela)
      const same = both && k0.hold && side === 'D';
      if (def) { const r = same ? { p: hold.D, x: guess } : resolve(side, def, guess); Object.assign(k.p, r.p); guess = r.x; if (!('sec' in k0)) k.sec = secFor(def, side); }
      if (hold[other]) Object.assign(k.p, hold[other]);
      return k;
    });
  }

  // ---------- golpe de duas mãos com impacto (STRIKE_*: arco, subpassos contínuos, ease por chave) ----------
  function strike(def) {
    const qMount = mountQuaternion(aD, 'right');
    const arc = (short && def.arc.short) || def.arc;
    const F = new THREE.Vector3(...arc.from).normalize(), T = new THREE.Vector3(...arc.to).normalize();
    const N = new THREE.Vector3().crossVectors(F, T).normalize(), total = F.angleTo(T);
    const qW = new THREE.Quaternion(), basis = new THREE.Matrix4();
    // pose de cada chave: posição da mão (voxels, sistema do tronco), orientação da arma, ângulos do corpo
    const legY = (p) => -(1 - Math.cos(Math.min(Math.abs((p.PernaD || [0])[0]), Math.abs((p.PernaE || [0])[0])) * D2R)) * ctx.m.leg * S;
    const frames = def.keys.map((k) => {
      if (k.hold) {
        const x = holdX.D, pos = new THREE.Vector3(), q = new THREE.Quaternion();
        cD.hand([x[0], x[1], x[2]], [x[3], x[4]], pos, q);
        q.multiply(quatFrom([x[5], x[6], x[7]], qW)).multiply(qMount);
        return { k, pos, q, x, body: { ...holdBody }, y: 0, z: 0 };
      }
      const tg = short && k.short ? { ...k, ...k.short } : k;
      const pos = new THREE.Vector3(...tg.hand).multiplyScalar(cD.len).add(cD.pB);
      if (tg.mid) pos.x -= cD.pB.x;
      if (tg.chin !== undefined) pos.y = Math.min(pos.y, chinY - tg.chin);
      const tip = F.clone().applyAxisAngle(N, k.a * total), edge = new THREE.Vector3().crossVectors(N, tip).normalize();
      const body = { ...k.p, ...(short && k.shortP ? k.shortP : {}) };
      // o arco é dado no sistema do personagem em pé (não do tronco): leva para o tronco desta chave, que pode estar
      // girado e inclinado (assim o fio fica para a frente no mundo, mesmo com o tronco curvado no fim do golpe)
      const qBody = quatFrom(body.Quadril || [0, 0, 0], new THREE.Quaternion()).multiply(quatFrom(body.Tronco || [0, 0, 0], qW)).invert();
      const q = qBody.multiply(new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(new THREE.Vector3().crossVectors(tip, edge), tip, edge)));
      return { k, pos, q, body, y: (k.y === 'auto' ? legY(body) : k.y || 0) + (k.dy || 0), z: k.z || 0 };
    });
    // subpassos de cada trecho (≤ 6° de giro da arma e ≤ 0,6 voxel de mão), cada um resolvido a partir do anterior
    let x = holdX.D;
    const segs = [];
    for (let i = 1; i < frames.length; i++) {
      const A = frames[i - 1], B = frames[i];
      const n = Math.max(1, Math.ceil(Math.max(A.q.angleTo(B.q) / (6 * D2R), A.pos.distanceTo(B.pos) / 0.6)));
      const sols = [A.k.hold ? A.x : x];
      for (let j = 1; j <= n; j++) {
        if (j === n && B.k.hold) { sols.push(B.x); continue; }
        const u = j / n, q = A.q.clone().slerp(B.q, u), pos = A.pos.clone().lerp(B.pos, u);
        const tip = new THREE.Vector3(0, 1, 0).applyQuaternion(q), edge = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
        const r = sun.D({ abs: pos.toArray(), tip: tip.toArray(), edge: edge.toArray() }, x, true);
        x = r.x; sols.push(x);
      }
      x = sols[sols.length - 1];
      segs.push({ A, B, n, sols, ease: EASE[B.k.ease || 'inOut'] });
    }
    const lerpV = (a = [0, 0, 0], b = [0, 0, 0], u) => a.map((v, i) => v + (b[i] - v) * u);
    return (t) => {
      let s = segs.find((g) => t <= g.B.k.t) || segs[segs.length - 1];
      const u = s.ease(Math.min(1, Math.max(0, (t - s.A.k.t) / (s.B.k.t - s.A.k.t))));
      const f = u * s.n, j = Math.min(s.n - 1, Math.floor(f)), w = f - j;
      const xa = s.sols[j], xb = s.sols[j + 1], xv = xa.map((v, i) => v + (xb[i] - v) * w);
      const p = {};
      for (const nn of new Set([...Object.keys(s.A.body), ...Object.keys(s.B.body)])) p[nn] = lerpV(s.A.body[nn], s.B.body[nn], u);
      p.BracoD = [xv[0], xv[1], xv[2]]; p.AntebracoD = [xv[3], xv[4], 0]; p.ArmaD = [xv[5], xv[6], xv[7]];
      return { t, y: s.A.y + (s.B.y - s.A.y) * u, z: s.A.z + (s.B.z - s.A.z) * u, sec: 1, retry: true, p };
    };
  }

  // ---------- ações com as duas mãos na arma (espada e machado de duas mãos) ----------
  // Jump, Roll, Hit, Death, PickUp e Sit da fábrica de ações, refeitos com o braço direito na pose de POSES[id].actions
  // (padrão: a guarda, que acompanha o tronco) e a mão esquerda na pegada secundária a cada chave. Nos clipes com
  // `ground`, se a arma descer abaixo do chão (mais de meio voxel; com arma de fogo, qualquer tanto), o quadril sobe o que falta.
  const weaponMesh = hasWeapon.D && root.getObjectByName('ArmaD').children.find((o) => o.isMesh);
  // a arma e as peças que se mexem (menos o clarão, que só aparece no tiro)
  const weaponMeshes = [];
  const collect = (o) => { if (o.name === 'Clarao') return; if (o.isMesh) weaponMeshes.push(o); o.children.forEach(collect); };
  if (weaponMesh) collect(weaponMesh);
  // ---------- armas de fogo: a cabeça se curva só até onde a arma, na frente do peito, deixa ----------
  // As ações e os gestos inclinam a cabeça (falar, trabalhar, rolar) com a arma na pose de segurar. Se o rosto fosse
  // entrar na arma, a inclinação é reduzida até a da pose de segurar, que tem folga.
  let gunPoints = null;
  /** Pontos da superfície da arma, no sistema da arma (metros), a cada voxel. */
  function gunSurface() {
    const seen = new Set(), out = [], v = [0, 1, 2].map(() => new THREE.Vector3()), q = new THREE.Vector3();
    for (const mesh of weaponMeshes) {
      const pos = mesh.geometry.getAttribute('position'), idx = mesh.geometry.index;
      const at = new THREE.Vector3();
      for (let o = mesh; o !== weaponMesh; o = o.parent) at.add(o.position);
      for (let t = 0, m = idx ? idx.count : pos.count; t < m; t += 3) {
        v.forEach((o, k) => o.fromBufferAttribute(pos, idx ? idx.getX(t + k) : t + k).add(at));
        const n = Math.max(1, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / S));
        for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
          q.copy(v[0]).multiplyScalar(i / n).addScaledVector(v[1], j / n).addScaledVector(v[2], (n - i - j) / n);
          const key = `${Math.round(q.x / S * 2)},${Math.round(q.y / S * 2)},${Math.round(q.z / S * 2)}`;
          if (!seen.has(key)) { seen.add(key); out.push(q.clone()); }
        }
      }
    }
    return out;
  }
  function clearHead(pose) {
    const rest = holdBody.Cabeca || [0, 0, 0], now = pose.p.Cabeca || [0, 0, 0], arm = ['BracoD', 'AntebracoD', 'ArmaD'].map((n) => pose.p[n] || [0, 0, 0]);
    // só com a arma na pose de segurar: nas outras (mirar, correr) a cabeça já tem a sua posição
    if (!weaponMesh || arm.some((a, i) => { const h = hold.D[['BracoD', 'AntebracoD', 'ArmaD'][i]] || [0, 0, 0]; return a.some((v, k) => Math.abs(v - h[k]) > 15); })) return;
    if (now.every((v, k) => Math.abs(v - rest[k]) < 0.01)) return;
    const key = arm.join();
    if (!gunPoints || gunPoints.key !== key) {
      const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
      ['BracoD', 'AntebracoD', 'ArmaD'].forEach((n, i) => { const b = boneOf[n] || (boneOf[n] = root.getObjectByName(n)); m.multiply(new THREE.Matrix4().compose(b.position, quatFrom(arm[i], new THREE.Quaternion()), one)); });
      weaponMesh.updateMatrix(); m.multiply(weaponMesh.matrix);
      const local = gunPoints ? gunPoints.local : gunSurface(), neck = root.getObjectByName('Cabeca').position;
      // só os que a cabeça pode alcançar
      gunPoints = { key, local, near: local.map((q) => q.clone().applyMatrix4(m).sub(neck).divideScalar(S)).filter((q) => q.length() < 2 * HW + CH) };
    }
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), MARGIN = 0.15;
    const at = (w) => rest.map((r, k) => r + (now[k] - r) * w);
    const hits = (w) => {
      quatFrom(at(w), q).invert();
      return gunPoints.near.some((g) => {
        v.copy(g).applyQuaternion(q);
        const ax = Math.abs(v.x), ay = Math.abs(v.y - HC);
        return Math.min(HW - ax, HW - ay, HZ - Math.abs(v.z), (2 * HW - CH - ax - ay) * Math.SQRT1_2) > -MARGIN;
      });
    };
    if (!hits(1)) return;
    let lo = 0, hi = 1;
    for (let i = 0; i < 6; i++) { const w = (lo + hi) / 2; if (hits(w)) hi = w; else lo = w; }
    pose.p.Cabeca = at(lo);
  }
  const boneOf = {};
  // todas as armas nas mãos (o arco e o escudo ficam na esquerda)
  const allMeshes = [];
  for (const L of ['D', 'E']) if (hasWeapon[L]) root.getObjectByName('Arma' + L).children.forEach((o) => { if (o.name !== 'Clarao' && o.name !== 'Flecha') o.traverse((c) => { if (c.isMesh && c.name !== 'Clarao') allMeshes.push(c); }); });
  function groundLift(pose, meshes = weaponMeshes) {
    if (!meshes.length) return 0;
    const saved = [];
    for (const [n, r] of Object.entries(pose.p)) {
      const b = boneOf[n] || (boneOf[n] = root.getObjectByName(n));
      if (!b) continue;
      saved.push([b, b.quaternion.clone()]); quatFrom(r, b.quaternion);
    }
    const hip = root.getObjectByName('Quadril'), hp = hip.position.clone();
    hip.position.set(pose.x || 0, ctx.baseY + (pose.y || 0), pose.z || 0);
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert().elements;
    let min = Infinity;
    for (const mesh of meshes) for (let i = 0, pos = mesh.geometry.getAttribute('position'), e = mesh.matrixWorld.elements; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      const ly = inv[1] * wx + inv[5] * wy + inv[9] * wz + inv[13];
      if (ly < min) min = ly;
    }
    for (const [b, q] of saved) b.quaternion.copy(q);
    hip.position.copy(hp); root.updateMatrixWorld(true);
    const slack = gun ? 0 : 0.5 * S;
    return min < -slack ? -min - slack : 0;
  }
  if (actionDefs) {
    const made = actionClips(ctx);
    const e = new THREE.Euler(), q = new THREE.Quaternion();
    const remake = (name, c, own = null) => {   // own: { D, body } da pose final, no lugar de actionDefs
      const posTrack = c.tracks.find((tr) => tr.name === 'Quadril.position');
      const times = Array.from(posTrack.times);
      const rot = c.tracks.filter((tr) => tr.name.endsWith('.quaternion')).map((tr) => [tr.name.split('.')[0], tr]);
      // braço direito: a guarda, ou indo da guarda até um alvo próprio (Sit) conforme `w(u)`, u = t / duração
      const def = own || actionDefs[name === 'SitChair' ? 'Sit' : name] || {};
      const goal = own ? own.arm : def.D ? resolve('D', { D: def.D }, holdX.D).p : null;
      const index = new Map(times.map((tt, i) => [tt, i]));
      const loop = c.userData.loop !== false;
      const remade = sample(name, c.duration, (t) => {
        const i = index.get(t), p = {};
        for (const [n, tr] of rot) { q.fromArray(tr.values, i * 4); e.setFromQuaternion(q); p[n] = [e.x / D2R, e.y / D2R, e.z / D2R]; }
        const w = def.always ? 1 : goal ? smooth(Math.min(1, t / c.duration / (def.until || 1))) : 0;
        const path = gun && own && !def.always ? glide(hold.D, goal, gun.proneOut ?? 2)(w) : null;
        for (const [n, r] of Object.entries(hold.D)) p[n] = path ? path[n] : goal ? r.map((v, k) => v + (goal[n][k] - v) * w) : r.slice();
        if (def.sway) for (const [n, r] of Object.entries(def.sway)) p[n] = addVec(p[n], r, Math.sin(t / c.duration * Math.PI * 2));   // rastejando: a arma vai e volta
        for (const [n, r] of Object.entries(def.body || {})) p[n] = addVec(p[n], r, w);
        if (gun) for (const [n, r] of Object.entries(holdBody)) p[n] = addVec(p[n], r, own || def.release ? 1 - w : 1);   // o corpo da pose de segurar
        return { t, x: posTrack.values[i * 3], y: posTrack.values[i * 3 + 1] - ctx.baseY, z: posTrack.values[i * 3 + 2], sec: def.release ? secHold * (1 - smooth(Math.min(1, w * 2))) : own ? secHold + (1 - secHold) * w : secHold, retry: true, ground: !!def.ground || /^(Jump|Hit|PickUp|Sit)/.test(name), freeHead: !!(own || def.release), p };
      }, loop, SAMPLES_PER_SECOND, times, loop, def.seed || null);
      if (c.userData.seat) remade.userData.seat = c.userData.seat;
      if (c.userData.airborne) Object.assign(remade.userData, { side: c.userData.side, airborne: c.userData.airborne });
      return remade;
    };
    for (const name of Object.keys(made)) out[name] = () => remake(name, made[name]());
    if (gun) Object.assign(out, proneClips(remake));
  }

  // ---------- armas de fogo: deitar e atirar deitado ----------
  function proneClips(remake) {
    const spec = (short && gun.prone[1]) || gun.prone[0];
    const euler = (q) => { const e = new THREE.Euler().setFromQuaternion(q); return [e.x / D2R, e.y / D2R, e.z / D2R]; };
    // o corpo deitado: o quadril vira de bruços apontando `turn` graus para a direita, o peito sobe `chest` e a cabeça olha para a frente
    const hip = [90, 0, spec.turn], chest = [-spec.chest, 0, 0];
    const body = quatFrom(hip, new THREE.Quaternion()).multiply(quatFrom(chest, new THREE.Quaternion())), back = body.clone().invert();
    const local = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(back);
    // alvo da mão direita: do sistema do chão para o do tronco; up = cano para cima (graus)
    const reach = ([x, y, z], up = 0) => {
      const s = root.getObjectByName('BracoD').position.y / S, a = up * D2R, h = local(x, y, z).multiplyScalar(cD.len);
      return { D: { abs: [h.x, h.y + s, h.z], tip: local(0, Math.sin(a), Math.cos(a)).toArray(), edge: local(0, Math.cos(a), -Math.sin(a)).toArray() } };
    };
    let made = null;
    const lying = () => {
      if (made) return made;
      const right = resolve('D', reach(spec.hand), holdX.D), k = { p: { ...right.p }, retry: true }, st = {};
      if (!spec.free) grab(k, grip2, st);
      const look = euler(back.clone().multiply(quatFrom([-6, 0, 0], new THREE.Quaternion())));
      return (made = { x: right.x, arm: right.p, seed: st.x, error: st.error, final: { Quadril: hip, Tronco: chest, Cabeca: look, ...k.p, ArmaD: undefined } });
    };
    // a pose deitada como fica no fim do Prone: ponto de partida e de chegada dos tiros
    let settled = null;
    const down = () => {
      const { arm, final, seed } = lying(), { ArmaD, ...bones } = final;
      return remake('Prone', proneClip(ctx, bones), { arm, ground: true, release: !!spec.free, until: 0.5, seed: seed && { goal: { arm, x: seed } } });
    };
    const rest = () => {
      if (settled) return settled;
      const c = down(), hipBone = c.tracks.find((t) => t.name === 'Quadril.position'), n = hipBone.times.length - 1, p = {}, q = new THREE.Quaternion();
      for (const t of c.tracks) if (t.name.endsWith('.quaternion')) p[t.name.split('.')[0]] = euler(q.fromArray(t.values, t.values.length - 4));
      const [x, y, z] = hipBone.values.slice(n * 3);
      return (settled = { p, x, y: y - ctx.baseY, z });
    };
    // rastejar: o corpo reto na direção em que anda, a arma ao lado da
    // cabeça apontada para a frente, indo e vindo com o braço direito; a mão esquerda solta a arma e puxa o corpo
    const crawl = () => {
      const way = (short && gun.crawl[1]) || gun.crawl[0], tilt = quatFrom([90 - way.chest, 0, 0], new THREE.Quaternion()).invert();
      const at = (z, up) => {
        const s = root.getObjectByName('BracoD').position.y / S, a = up * D2R, to = (...v) => new THREE.Vector3(...v).applyQuaternion(tilt);
        const h = to(way.hand[0], way.hand[1], way.hand[2] + z).multiplyScalar(cD.len);
        return { D: { abs: [h.x, h.y + s, h.z], tip: to(0, Math.sin(a), Math.cos(a)).toArray(), edge: to(0, Math.cos(a), -Math.sin(a)).toArray() } };
      };
      const { p: arm, x } = resolve('D', at(0, 0), holdX.D), { ArmaD, ...held } = arm;
      const look = euler(tilt.clone().multiply(quatFrom([-6, 0, 0], new THREE.Quaternion())));
      const bones = { Quadril: [90, 0, 0], Tronco: [-way.chest, 0, 0], Cabeca: look, ...held };
      const ahead = resolve('D', at(0.14, 1), x).p, sway = Object.fromEntries(Object.keys(arm).map((n) => [n, ahead[n].map((v, i) => v - arm[n][i])]));
      const far = Object.values(sway).some((r) => r.some((v) => Math.abs(v) > 40));   // outra solução do braço: fica parado
      return remake('ProneWalk', proneClip(ctx, bones, true), { arm, sway: far ? null : sway, always: true, ground: true, release: true });
    };
    const shootLying = (name, f, loop) => () => {
      const { arm, x, seed } = lying(), base = rest(), { back: b, up } = gun.kick;
      const hit = resolve('D', reach([spec.hand[0], spec.hand[1], spec.hand[2] - b * 0.6], up * 0.6), x).p;
      const kick = Object.fromEntries(Object.keys(hit).map((n) => [n, hit[n].map((v, i) => v - arm[n][i])]));
      return gunClip(name, f, { loop, still: { ...base, kick, seed: spec.free ? null : { goal: { arm, x: seed } }, sec: spec.free ? 0 : 1 } });
    };
    // já mirando: sem o tempo de levantar e baixar a arma
    const quick = quickFire();
    return {
      Prone: down,
      ProneWalk: crawl,
      ProneAttack: shootLying('ProneAttack', quick, false),
      ...(gun.auto ? { ProneFire: shootLying('ProneFire', autoFire(), true) } : {}),
    };
  }

  // ---------- deitado com arma de uma mão ou arco: a arma fica deitada, apontada para a frente ----------
  if (!both && laid.length) {
    const flat = new THREE.Matrix4(), chain = new THREE.Quaternion(), part = new THREE.Quaternion(), e = new THREE.Euler();
    const mounts = laid.map(([L, a]) => [L, mountQuaternion(a, L === 'D' ? 'right' : 'left').clone().invert()]);
    const wrist = (last) => (pose) => Object.fromEntries(mounts.map(([L, mount]) => {
      const side = L === 'D' ? -1 : 1, tip = new THREE.Vector3(-0.18 * side, 0.03, 1).normalize(), out3 = new THREE.Vector3(side, 0, 0);
      const cross = new THREE.Vector3().crossVectors(tip, out3).normalize(), edge = new THREE.Vector3().crossVectors(cross, tip);
      chain.identity();
      for (const n of ['Quadril', 'Tronco', 'Braco' + L, 'Antebraco' + L]) chain.multiply(quatFrom(pose[n] || [0, 0, 0], part));
      const q = chain.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(flat.makeBasis(cross, tip, edge))).multiply(mount);
      e.setFromQuaternion(q);
      const before = last[L] || [0, 0, 0], r = [e.x, e.y, e.z].map((v, i) => { const d = v / D2R; return d - 360 * Math.round((d - before[i]) / 360); });
      return ['Arma' + L, (last[L] = r)];
    }));
    out.Prone = () => proneClip(ctx, {}, false, wrist({}));
    out.ProneWalk = () => proneClip(ctx, {}, true, wrist({}));
  }

  // ---------- Attack ----------
  if (POSES[attackArch.id].attack && POSES[attackArch.id].attack.arc && attackSide === 'D' && both) {
    const A = POSES[attackArch.id].attack;
    out.Attack = () => { const c = sample('Attack', A.dur, strike(A), false, 2 * SAMPLES_PER_SECOND); c.userData.impact = A.impact; return c; };
  } else if (attackArch.id === 'bow') {
    out.Attack = () => withImpact(sample('Attack', 1.3, bowAttack(false), false), BOW_RELEASE);
    out.Aim = () => sample('Aim', 0.8, bowAttack(true), false);
  } else out.Attack = () => {
    const A = POSES[attackArch.id].attack;
    const ch = keysFor(attackArch, attackSide, A.keys);
    if (!aE && attackSide === 'D' && !both) for (const k of ch) for (const [n, r] of Object.entries(FREE_ARM)) if (!k.p[n]) k.p[n] = r.slice();
    // o golpe de duas mãos é rápido: amostrado com o dobro de quadros (a mão esquerda não escapa da pegada entre eles)
    return withImpact(sample('Attack', A.dur, (t) => sampleKeys(ch, t), false, both && attackArch.id !== 'crossbow' ? 2 * SAMPLES_PER_SECOND : SAMPLES_PER_SECOND), A.impact);
  };
  // ---------- Aim (besta) ----------
  if (gun) {
    const aimClip = (name, low) => () => {
      const ch = carried([low ? crouchStart() : keysFor(aD, 'D', [{ t: 0, hold: true }])[0], { ...keysFor(aD, 'D', [low ? { t: 0, lowAim: true, p: crouchStance(LOW_STANCE) } : { t: 0, aim: true, p: GUN_STANCE }])[0], t: 0.4 }]);
      return sample(name, 0.4, grounded((t) => sampleKeys(ch, t)), false);
    };
    out.Attack = () => gunClip('Attack', gun.fire);
    out.Aim = aimClip('Aim', false);
    out.CrouchAim = aimClip('CrouchAim', true);
    out.CrouchAttack = () => gunClip('CrouchAttack', gun.fire, { low: true });
    if (gun.auto) {
      out.Fire = () => gunClip('Fire', autoFire(), { loop: true });
      out.CrouchFire = () => gunClip('CrouchFire', autoFire(), { loop: true, low: true });
    }
  }
  const crossbowAim = () => { const ch = keysFor(aD, 'D', [{ t: 0, hold: true }, { t: 0.45, aim: true }]); return (t) => sampleKeys(ch, t); };
  if (aD && aD.id === 'crossbow') out.Aim = () => sample('Aim', 0.45, crossbowAim(), false);
  // ---------- Block (escudo) ----------
  const blockPose = () => {
    const ch = keysFor(aE, 'E', [{ t: 0, hold: true, p: { AntebracoD: [-8, 0, 0] } }, { t: 0.3, y: -0.012, block: true, p: { PernaE: [-10, 0, 0], PernaD: [6, 0, 0], AntebracoD: [-20, 0, 0] } }]);
    return (t) => sampleKeys(ch, t);
  };
  if (aE && aE.id === 'shield') out.Block = () => sample('Block', 0.3, blockPose(), false);

  // ---------- Attack2, Attack3 e Guard (adiados: só são criados quando usados) ----------
  // Attack2 e Attack3 saem de POSES[arquétipo].attack2 / attack3; o arco e a besta batem com a própria arma no Attack2 e giram e disparam
  // no Attack3. Guard: a arma (ou os braços) à frente; com escudo, é a pose de Block.
  const spinning = (fn, spin) => {
    if (!spin) return fn;
    const sign = attackSide === defaultSideOf(attackArch) ? 1 : -1;   // arma na outra mão: o giro também é espelhado
    return (t) => {
      const k = fn(t), u = Math.min(1, Math.max(0, (t - spin.from) / (spin.to - spin.from))), a = smooth(u) * 360 * (spin.dir || 1) * sign;
      const h = k.p.Quadril || [0, 0, 0];
      k.p.Quadril = [h[0], h[1] + a, h[2]]; k.y = (k.y || 0) + (spin.hop || 0) * Math.sin(Math.PI * u);
      return k;
    };
  };
  // pés no chão: o quadril fica na altura que as pernas da pose pedem
  let feet = null;
  const grounded = (fn) => { feet ||= legGround(ctx); const z = [0, 0, 0]; return (t) => { const k = fn(t); k.y = feet({ PernaD: z, PernaE: z, ...k.p }); return k; }; };
  // o golpe termina exatamente na pose de segurar (o solucionador pode achar outra dobra do braço para o mesmo alvo)
  const homeKey = (ch) => { const k = ch[ch.length - 1]; for (const r of Object.values(hold)) Object.assign(k.p, r); return ch; };
  const strikeClip = (name, A) => () => {
    let fn;
    if (A.arc) fn = strike(A);
    else {
      const ch = homeKey(keysFor(attackArch, attackSide, A.keys));
      if (!aE && attackSide === 'D' && !both) for (const k of ch) for (const [n, r] of Object.entries(FREE_ARM)) if (!k.p[n]) k.p[n] = r.slice();
      fn = (t) => sampleKeys(ch, t);
    }
    return withImpact(sample(name, A.dur, spinning(grounded(fn), A.spin), false, 2 * SAMPLES_PER_SECOND, null, true), A.impact);
  };
  const combo = POSES[attackArch.id];
  if (combo.attack2) out.Attack2 = strikeClip('Attack2', combo.attack2);
  if (combo.attack3) out.Attack3 = strikeClip('Attack3', combo.attack3);
  if (gun) out.Attack3 = () => {   // a volta termina antes do primeiro tiro; o resto do Attack vem atrasado
    const f = gun.fire, late = Math.max(0.05, 0.48 - f.shots[0]), by = (v) => v && v.map((t) => t + late), dur = f.dur * 1.12;
    return gunClip('Attack3', { ...f, dur, raise: f.raise + late * 0.5, shots: by(f.shots), pump: by(f.pump), bolt: by(f.bolt), reload: by(f.reload), spin: by(f.spin), lower: Math.min(f.lower + late, dur - 0.22) }, { turn: { from: 0.04, to: f.shots[0] + late - 0.03, hop: 0.05 } });
  };
  if (bow) out.Attack3 = () => withImpact(sample('Attack3', 1.3 * 1.12, spinning(bowAttack(false, 1.12), { from: 0.05, to: 0.6, hop: 0.05 }), false), BOW_RELEASE * 1.12);
  const guardPose = () => {
    const [side, a, name] = aE && aE.id === 'shield' ? ['E', aE, 'block'] : [attackSide, attackArch, 'guard'];
    const free = side === 'D' ? 'E' : 'D', legs = { PernaE: [-14, 0, 2], PernaD: [12, 0, -2], Capa: [4, 0, 0] };
    const loose = hold[free] || both || bow ? {} : { ['Braco' + free]: [-38, 0, free === 'D' ? -6 : 6], ['Antebraco' + free]: [-78, 0, 0] };
    const pose = { y: -0.014, [name]: true, p: { ...legs, ...loose } };
    const ch = keysFor(a, side, [{ t: 0, hold: true, p: hold[free] || both ? {} : { ['Antebraco' + free]: [-8, 0, 0] } }, { t: 0.3, ...pose }, { t: 0.5, ...pose }]), keys = carried(ch);
    return grounded((t) => sampleKeys(keys, t));
  };
  out.Guard = () => sample('Guard', 0.5, guardPose(), false);

  // ---------- mirar, defender e preparar: andando, agachado e andando agachado ----------
  const ends = {}, clipOf = (name) => (ends[name] ??= out[name]());   // clipes prontos, de onde sai a pose mantida
  const stance = (name, dur, source, extra = {}) => {
    let fn = null;
    Object.assign(out, stanceClips(ctx, name, {
      dur, clipOf, lift: (k) => groundLift(k, allMeshes), arm: gun ? (a, b, u) => glide(a, secHold ? lowered(b) : b)(u) : null, ...extra,
      pose: (t) => (fn ??= source())(t),
      emit: (n, d, f, loop, seed) => sample(n, d, f, loop, SAMPLES_PER_SECOND, null, false, seed),
    }));
  };
  const drawn = () => ({ bowstring: (short && POSES.bow.shortDraw) || POSES.bow.draw, arrow: true });   // a corda puxada, com a flecha
  if (bow) stance('Aim', 0.8, () => bowAttack(true), { steady: drawn() });
  else if (aD && aD.id === 'crossbow') stance('Aim', 0.45, crossbowAim);
  else if (gun) stance('Aim', 0.4, null, { own: true });
  if (aE && aE.id === 'shield') stance('Block', 0.3, blockPose);
  stance('Guard', 0.5, guardPose);
  if (gun) {   // atirar sem parar de andar
    out.AttackWalk = walkingShot('AttackWalk', false, false);
    out.CrouchAttackWalk = walkingShot('CrouchAttackWalk', true, false);
    if (gun.auto) { out.FireWalk = walkingShot('FireWalk', false, true); out.CrouchFireWalk = walkingShot('CrouchFireWalk', true, true); }
  }
  // já mirando: os tempos do tiro sem levantar nem baixar a arma
  function quickFire() {
    const f = gun.fire, cut = f.spin ? 0.05 : f.shots[0] - 0.08, by = (v) => v && v.map((t) => Math.max(0, t - cut));
    return { ...f, dur: f.lower - cut + 0.15, shots: by(f.shots), pump: by(f.pump), bolt: by(f.bolt), reload: by(f.reload), spin: by(f.spin) };
  }
  // parte da pose de mira e termina nela, com um número inteiro de passos de 1 s: emenda no AimWalk (ou no CrouchAimWalk)
  function walkingShot(name, low, loop) {
    return () => {
      const { p } = poseOf(ctx, clipOf(low ? 'CrouchAim' : 'Aim')), legs = low ? crouchStep(ctx) : steadyStep(ctx), seed = [...p.BracoE, ...p.AntebracoE.slice(0, 2)];
      feet ||= legGround(ctx);
      let spec = quickFire();
      if (loop) { const a = autoFire(), n = Math.round(1 / a.dur); spec = { ...a, dur: a.dur * n, cycles: n, shots: Array.from({ length: n }, (_, i) => a.shots.map((s) => s + i * a.dur)).flat() }; } else spec.dur = Math.ceil(spec.dur - 0.05);
      const steps = Math.max(1, Math.round(spec.dur));
      return gunClip(name, spec, { loop, low, still: { p, x: 0, y: 0, z: 0, seed, sec: 1, move: (k, t) => Object.assign(k, carryStep(ctx, k.p, legs, feet, (t / spec.dur * steps) % 1, low ? 2 : 10)) } });
    };
  }

  // ---------- arco e besta: mirar deitado, parado e rastejando ----------
  // De bruços, o corpo reto para o alvo e o peito erguido; o arco vai deitado, à frente do queixo. O corpo vem do Prone e do
  // ProneWalk (só as pernas empurram) e os braços ficam na arma.
  if (POSES[attackArch.id].prone && !gun) {
    const L = bow ? 'E' : 'D', def = (short && POSES[attackArch.id].prone.short) || POSES[attackArch.id].prone, D = bow ? drawn().bowstring : 0;
    let flat = null;
    const lying = () => {
      if (flat) return flat;
      const tilt = quatFrom([90 - def.chest, 0, 0], new THREE.Quaternion()).invert(), to = (v) => new THREE.Vector3(...v).applyQuaternion(tilt), s = root.getObjectByName('BracoD').position.y / S;
      const h = to(def.hand).multiplyScalar(cD.len), arm = resolve(L, { [L]: { abs: [h.x, h.y + s, h.z], tip: to(def.tip).toArray(), edge: to(def.edge).toArray() } }, holdX[L]).p;
      const k = { p: { ...arm }, retry: true }, e = new THREE.Euler().setFromQuaternion(tilt.clone().multiply(quatFrom([-6, 0, 0], new THREE.Quaternion())));
      secondary(k, bow ? [0, yNock, aE.secondaryGrip[2] - D * drawScale] : grip2, {});
      const { ['Arma' + L]: wrist, ...bones } = { ...k.p, Quadril: [90, 0, 0], Tronco: [-def.chest, 0, 0], Cabeca: [e.x / D2R, e.y / D2R, e.z / D2R] };
      return (flat = { wrist: { ['Arma' + L]: wrist }, bones });
    };
    const steady = bow ? drawn() : {};
    out.ProneAim = () => {
      const { wrist, bones } = lying(), a = poseOf(ctx, limitLegs(out.Prone ? out.Prone() : actionClips(ctx).Prone(), root)), b = poseOf(ctx, proneClip(ctx, bones)), end = { ...b.p, ...wrist };
      return sample('ProneAim', bow ? 0.8 : 0.45, (t) => {
        const u = smooth(Math.min(1, t / 0.35)), d = bow ? smooth(Math.min(1, Math.max(0, (t - 0.38) / 0.42))) : 0;
        return { t, x: 0, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, p: mixPose(a.p, end, u), sec: u, w: u, bowstring: D * d, hand: D * d, arrow: bow && t > 0.3, retry: true, ground: true };
      }, false);
    };
    out.ProneAimWalk = () => {
      const { wrist, bones } = lying(), src = proneClip(ctx, bones, true), done = clipOf('ProneAim'), held = poseOf(ctx, done).p, arms = {};
      for (const n of ['BracoD', 'BracoE', 'AntebracoD', 'AntebracoE']) arms[n] = held[n];
      const c = sample('ProneAimWalk', src.duration, (t) => { const k = poseOf(ctx, src, t); return { ...k, t, sec: 0, w: 0, ...steady, ground: true, p: { ...k.p, ...arms, ...wrist } }; }, true);
      if (done.userData.secondaryHandError !== undefined) c.userData.secondaryHandError = done.userData.secondaryHandError;
      return c;
    };
  }

  // ---------- armas de fogo ----------
  // Mirar, atirar (o coice de cada tiro é somado à mira e some em `settle` segundos) e voltar à pose de segurar.
  function autoFire() { return { ...gun.auto, dur: gun.auto.period, settle: gun.fire.settle, spin: gun.fire.spin }; }
  // agachado: as pernas do Crouch; o tronco sobe para mirar
  // ao mirar, mais baixo que no Crouch: com o tronco mais de pé, é a altura que mostra que está agachado
  const legsLow = {};
  function crouchStance(drop = 0.4) { return { ...(legsLow[drop] ??= crouchLegs(ctx, drop)).legs, Capa: [2, 0, 0] }; }
  /** A pose em que o Crouch começa: os clipes agachados partem dela e voltam a ela. */
  function crouchStart() {
    const p = { ...crouchStance(), Tronco: [CROUCH.lean, 0, 0], Cabeca: [CROUCH.head, 0, 0], Capa: [-6, 0, 0] };
    for (const [n, r] of Object.entries(holdBody)) p[n] = addVec(p[n], r);
    for (const [n, r] of Object.entries(hold.D)) p[n] = n === 'BracoD' ? [r[0] + CROUCH.gunShift, r[1], r[2]] : r.slice();
    return { t: 0, sec: secHold, p };
  }
  // spec: os tempos de `fire` / `auto` (firearms.js); loop: rajada contínua, sem subir nem baixar a arma; turn: giro do corpo antes do tiro;
  // low: agachado; still: a pose deitada, que só o coice mexe
  function gunClip(name, spec, { loop = false, turn = null, low = false, still = null } = {}) {
    const { dur, shots, settle } = spec, rate = 2 * SAMPLES_PER_SECOND, legs = low ? crouchStance(LOW_STANCE) : GUN_STANCE, [aiming, recoiling] = low ? ['lowAim', 'lowRecoil'] : ['aim', 'recoil'];
    const aim = keysFor(aD, 'D', [{ t: 0, [aiming]: true, p: legs }])[0];
    const kicked = keysFor(aD, 'D', [{ t: 0, [aiming]: true, p: legs }, { t: 1, [recoiling]: true, p: legs }])[1].p;
    const kick = still && still.kick ? still.kick : Object.fromEntries(Object.keys(kicked).map((n) => [n, kicked[n].map((v, i) => v - (aim.p[n] || [0, 0, 0])[i])]));
    const ends = low ? crouchStart() : null;
    const ch = loop ? [aim, { ...aim, t: dur }] : ends ? carried([ends, { ...aim, t: spec.raise }, { ...aim, t: spec.lower }, { ...ends, t: dur }]) : carried(homeKey(keysFor(aD, 'D', [
      { t: 0, hold: true }, { t: spec.raise, aim: true, p: GUN_STANCE }, { t: spec.lower, aim: true, p: GUN_STANCE }, { t: dur, hold: true }])));
    const since = (t, s) => (loop ? (((t - s) % dur) + dur) % dur : t - s);   // tempo desde o tiro
    const pulseOf = (u, len, up = 0.03) => (u < 0 || u > len ? 0 : u < up ? u / up : 1 - smooth((u - up) / (len - up)));
    const strongest = (t, len) => Math.max(0, ...shots.map((s) => pulseOf(since(t, s), len)));
    // canos: aceleram, giram a SPIN graus/s e param num múltiplo de 90° (a figura de quatro canos se repete)
    const SPIN = 1000, sp = spec.spin;
    const raw = (t) => { const a = Math.min(1, Math.max(0, (t - sp[0]) / (sp[1] - sp[0]))), z = Math.min(1, Math.max(0, (t - sp[2]) / (dur - sp[2]))); return SPIN * ((sp[1] - sp[0]) * a * a / 2 + Math.max(0, Math.min(t, sp[2]) - sp[1]) + (dur - sp[2]) * (z - z * z / 2)); };
    const turned = !sp ? null : loop ? (t) => 360 * (spec.cycles || 1) * t / dur : (t) => raw(t) * Math.ceil(raw(dur) / 90) * 90 / raw(dur);
    const there = (t, [a, b]) => { const u = (t - a) / (b - a); return u <= 0 || u >= 1 ? 0 : u < 0.45 ? smooth(u / 0.45) : u < 0.55 ? 1 : 1 - smooth((u - 0.55) / 0.45); };
    const fn = (t) => {
      const k = still ? { t, x: still.x, y: still.y, z: still.z, sec: still.sec, freeHead: true, p: Object.fromEntries(Object.entries(still.p).map(([n, v]) => [n, v.slice()])) } : sampleKeys(ch, t), r = strongest(t, settle);
      if (r > 0) for (const [n, d] of Object.entries(kick)) k.p[n] = addVec(k.p[n], d, r);
      if (spec.pump) k.pump = PUMP_TRAVEL * there(t, spec.pump);
      if (gun.fire.slide) k.slide = gun.fire.slide * strongest(t, 0.12);
      if (spec.bolt) k.slide = BOLT_TRAVEL * there(t, spec.bolt);
      if (turned) k.turned = turned(t);
      if (still && still.move) still.move(k, t);
      return k;
    };
    const c = still ? sample(name, dur, fn, loop, rate, null, loop, still.seed) : sample(name, dur, spinning(grounded(fn), turn), loop, rate, null, true);
    gunTracks(c, fn, spec, Math.round(dur * rate), loop);
    c.userData.shots = shots.slice();
    return loop ? c : withImpact(c, shots[0]);
  }
  /** Trilhas das peças que se mexem (weapons/firearms.js): as que a arma não tem ficam de fora. */
  function gunTracks(c, fn, { dur, shots, reload }, n, loop) {
    const node = (name) => weaponMesh && weaponMesh.children.find((o) => o.name === name);
    const times = Array.from({ length: n + 1 }, (_, i) => (i / n) * dur), poses = times.map(fn);
    const back = (o, d) => [o.position.x, o.position.y - d * S, o.position.z];
    const slide = node('Ferrolho'), pump = node('Telha'), barrels = node('Canos'), missile = node('Missil'), flash = node('Clarao');
    if (slide && poses.some((k) => k.slide)) c.tracks.push(new THREE.VectorKeyframeTrack('Ferrolho.position', times, poses.flatMap((k) => back(slide, k.slide))));
    if (pump && poses.some((k) => k.pump)) c.tracks.push(new THREE.VectorKeyframeTrack('Telha.position', times, poses.flatMap((k) => back(pump, k.pump))));
    if (barrels && poses.some((k) => k.turned)) {
      const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      c.tracks.push(new THREE.QuaternionKeyframeTrack('Canos.quaternion', times, poses.flatMap((k) => q.setFromAxisAngle(up, k.turned * D2R).toArray())));
    }
    if (missile && reload) {   // some no tiro; o novo sai de dentro do tubo
      const [a, b] = reload;
      c.tracks.push(new THREE.BooleanKeyframeTrack('Missil.visible', [0, shots[0], a], [true, false, true]));
      c.tracks.push(new THREE.VectorKeyframeTrack('Missil.position', times, times.flatMap((t) => back(missile, t < shots[0] || t >= b ? 0 : 10 * (1 - smooth(Math.max(0, (t - a) / (b - a))))))));
    }
    if (flash) {   // aceso por FLASH_TIME a cada tiro, com o tamanho variando
      const at = [], on = [], size = [];
      if (loop ? shots[0] > 0 : true) { at.push(0); on.push(false); size.push(1, 1, 1); }
      shots.forEach((s, i) => { const k = [1, 0.75, 1.15, 0.85][i % 4]; at.push(s, s + FLASH_TIME); on.push(true, false); size.push(k, k, k, k, k, k); });
      c.tracks.push(new THREE.BooleanKeyframeTrack('Clarao.visible', at, on));
      c.tracks.push(new THREE.VectorKeyframeTrack('Clarao.scale', at, size, THREE.InterpolateDiscrete));
    }
  }

  // arco: preparar, puxar, (segurar), soltar, voltar. aimOnly = Aim (termina puxado).
  // bowstring = quanto a corda está puxada; hand = quanto a mão direita está atrás do arco (voxels);
  // w = peso da mão direita na corda (0 = braço solto, 1 = mão no entalhe)
  // slow: estica o tempo (Attack3 = 1,12 × Attack)
  function bowAttack(aimOnly, slow = 1) {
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
    const tArrow = k.find((x) => x.p === mi).t - 0.06, tRelease = aimOnly ? Infinity : BOW_RELEASE;
    return (time) => {
      const t = time / slow, pose = sampleKeys(k, t);
      pose.t = time;
      pose.arrow = t >= tArrow && t < tRelease;
      return pose;
    };
  }

  return out;
  }

  // nomes dos clipes desta combinação, na ordem de sempre; cada um só é criado quando alguém o lê
  const [attackSide, attackArch] = aD ? ['D', aD] : ['E', aE];
  const laid = /** @type {[string, any][]} */ ([['D', aD], ['E', aE]]).filter(([, a]) => a && a.id !== 'shield');
  const actionDefs = both && POSES[aD.id].actions, gun = aD && POSES[aD.id].fire ? POSES[aD.id] : null;
  const actions = actionDefs ? [...Object.keys(actionClips(ctx)), ...(gun ? ['ProneAttack', ...(gun.auto ? ['ProneFire'] : [])] : [])] : both || !laid.length ? [] : ['Prone', 'ProneWalk'];   // medem o chão com o corpo todo: sem chave de conteúdo
  /** @type {string[]} */ const feetOnGround = [];
  const names = ['Idle', 'Walk', 'Run', ...actions, 'Attack'];
  if (bow || (aD && aD.id === 'crossbow')) names.push('Aim');
  if (gun) { feetOnGround.push('Attack', 'Aim', 'CrouchAim', 'CrouchAttack'); if (gun.auto) feetOnGround.push('Fire', 'CrouchFire'); }
  if (aE && aE.id === 'shield') names.push('Block');
  const stances = (n) => [n + 'Walk', ...(gun && n === 'Aim' ? [] : ['Crouch' + n]), 'Crouch' + n + 'Walk'];
  const combo = POSES[attackArch.id];
  if (combo.attack2) feetOnGround.push('Attack2');
  if (combo.attack3 || bow || gun) feetOnGround.push('Attack3');
  feetOnGround.push('Guard');
  if (names.includes('Aim') || gun) feetOnGround.push(...stances('Aim'));
  if (names.includes('Block')) feetOnGround.push(...stances('Block'));
  feetOnGround.push(...stances('Guard'));
  if (gun) feetOnGround.push('AttackWalk', 'CrouchAttackWalk', ...(gun.auto ? ['FireWalk', 'CrouchFireWalk'] : []));
  if (combo.prone && !gun) { actions.push('ProneAim', 'ProneAimWalk'); names.push('ProneAim', 'ProneAimWalk'); }
  names.push(...feetOnGround);
  // os clipes de arma leem do corpo as medidas, os ossos, a saia, as armas e, nos alvos com `chin`, a altura do queixo
  let chinKey = null;
  const key = () => (chinKey ??= bodyClipKey(ctx) + '|' + ([aD, aE].some((a) => a && usesChin(a.id)) ? chinHeight(root) : ''));
  // estes apoiam os pés no chão: leem também a forma das pernas (botas, calças)
  const legShape = () => ['PernaD', 'CanelaD', 'PernaE', 'CanelaE'].flatMap((n) => root.getObjectByName(n).children.filter((o) => o.isMesh).map((o) => o.geometry.userData.shapeKey || positionKey(o.geometry))).join();
  const feetKey = () => key() + '|' + legShape();
  return Object.fromEntries(names.map((n) => [n, actions.includes(n) ? () => make(n)() : lazyClip(() => make(n)(), feetOnGround.includes(n) ? feetKey : key)]));
}, { name: 'weapons', priority: 100 });

// ---------- mãos vazias: soco de volta, giro e guarda dos braços ----------
registerClips((ctx) => {
  const { clip, wings, tail, isFairy } = ctx, Z = [0, 0, 0];
  let feet = null;
  const ground = (p) => (feet ||= legGround(ctx))(p);   // pés no chão
  const loose = (f) => ({ ...wings(f, isFairy), ...tail(f) }), REST = { BracoD: [0, 0, -3], BracoE: [0, 0, 3], AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0], Capa: [3, 0, 0] };
  const make = (name, dur, keys) => { const n = Math.round(dur * 40), ks = keys.map((k) => ({ ...k, p: { ...REST, ...k.p } })); return clip(name, dur, Array.from({ length: n + 1 }, (_, i) => { const k = sampleKeys(ks, i / n * dur); return { ...k, y: ground(k.p), p: { ...loose(i / n), ...k.p } }; }), false); };
  const GUARD = { BracoD: [-52, 0, 8], BracoE: [-62, 0, -8], AntebracoD: [-88, 0, 0], AntebracoE: [-80, 0, 0], Tronco: [9, 8, 0], Cabeca: [-6, -7, 0], PernaD: [12, 0, -2], PernaE: [-14, 0, 2], Capa: [2, 0, 0] };
  const guard = () => make('Guard', 0.5, [{ t: 0, p: {} }, { t: 0.28, y: -0.014, ease: 'out', p: GUARD }, { t: 0.5, y: -0.014, p: GUARD }]);
  let guarding = null;
  const low = stanceClips(ctx, 'Guard', {
    dur: 0.3, clipOf: (n) => (n === 'Guard' ? guard() : low[n]()),
    pose: () => { const { p } = (guarding ??= poseOf(ctx, guard())); return { p: { ...p, Capa: [2, 0, 0], ...loose(0) } }; },
    emit: (name, dur, fn, loop) => { const n = Math.round(dur * 40); return clip(name, dur, Array.from({ length: n + 1 }, (_, i) => fn(i / n * dur)), loop); },
  });
  return {
    ...low,
    // soco de esquerda: o corpo gira para o outro lado
    Attack2: () => withImpact(make('Attack2', 0.92, [
      { t: 0, p: {} },
      { t: 0.24, y: -0.01, ease: 'out', p: { BracoE: [38, 0, 22], AntebracoE: [-95, 0, 0], BracoD: [-34, 0, -8], AntebracoD: [-70, 0, 0], Tronco: [2, 24, 0], Cabeca: [0, -18, 0], PernaE: [10, 0, 0], PernaD: [-10, 0, 0], Capa: [6, 0, 0] } },
      { t: 0.36, y: -0.022, ease: 'in', p: { BracoE: [-86, 0, -6], AntebracoE: [-6, 0, 0], BracoD: [16, 0, -12], AntebracoD: [-80, 0, 0], Tronco: [10, -26, 0], Cabeca: [-6, 20, 0], PernaE: [-22, 0, 0], PernaD: [14, 0, 0], Capa: [18, 0, 0] } },
      { t: 0.5, y: -0.022, p: { BracoE: [-82, 0, -8], AntebracoE: [-10, 0, 0], BracoD: [18, 0, -12], AntebracoD: [-78, 0, 0], Tronco: [10, -28, 0], Cabeca: [-6, 21, 0], PernaE: [-22, 0, 0], PernaD: [14, 0, 0], Capa: [14, 0, 0] } },
      { t: 0.92, ease: 'inOut', p: {} },
    ]), 0.36),
    // giro completo e soco de direita estendido, no fim da volta
    Attack3: () => {
      const spin = (t) => { const u = Math.min(1, Math.max(0, (t - 0.1) / 0.44)); return { h: [0, 360 * smooth(u), 0], y: 0.05 * Math.sin(Math.PI * u) }; };
      const keys = [
        { t: 0, p: { ...REST } },
        { t: 0.2, p: { BracoD: [-20, 0, -62], AntebracoD: [-50, 0, 0], BracoE: [-30, 0, 40], AntebracoE: [-70, 0, 0], Tronco: [4, -20, 0], Cabeca: [0, 14, 0], ...FEET_TOGETHER, Capa: [22, 0, 0] } },
        { t: 0.4, p: { BracoD: [-10, 0, -82], AntebracoD: [-24, 0, 0], BracoE: [-20, 0, 40], AntebracoE: [-80, 0, 0], Tronco: [4, -22, 0], Cabeca: [0, 15, 0], ...FEET_TOGETHER, Capa: [32, 0, 0] } },
        { t: 0.52, y: -0.025, p: { BracoD: [-92, 0, -4], AntebracoD: [-4, 0, 0], BracoE: [24, 0, 18], AntebracoE: [-80, 0, 0], Tronco: [12, 24, 0], Cabeca: [-8, -18, 0], PernaD: [-28, 0, 0], PernaE: [16, 0, 0], Capa: [26, 0, 0] } },
        { t: 0.68, y: -0.025, p: { BracoD: [-86, 0, -2], AntebracoD: [-8, 0, 0], BracoE: [22, 0, 18], AntebracoE: [-76, 0, 0], Tronco: [12, 26, 0], Cabeca: [-8, -19, 0], PernaD: [-28, 0, 0], PernaE: [16, 0, 0], Capa: [16, 0, 0] } },
        { t: 0.92 * 1.12, p: { ...REST } },
      ];
      const dur = 0.92 * 1.12, n = 62;
      return withImpact(clip('Attack3', dur, Array.from({ length: n + 1 }, (_, i) => {
        const k = sampleKeys(keys, i / n * dur), s = spin(k.t);
        return { ...k, y: ground(k.p) + s.y, p: { ...loose(i / n), ...k.p, Quadril: s.h } };
      }), false), 0.52);
    },
    Guard: guard,
  };
}, { name: 'unarmed', priority: 10, when: ({ cfg }) => { const h = weaponsInHands(cfg, []); return !h.D && !h.E; } });

export { heldArms } from './held.js';
/** Poses (alvos) de cada arquétipo, para consulta. */
export { POSES as WEAPON_POSES };
