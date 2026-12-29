// animations/firearms.js — poses e tempos das armas de fogo (weapons.js as junta a POSES e monta os clipes).
//
// As duas mãos ficam na arma em todos os clipes. Os alvos seguem as convenções de weapons.js: posição da mão direita
// (frações do braço; mid = x a partir do meio do peito), `tip` = para onde aponta o cano, `edge` = o lado de cima da arma.
// Como nas da besta, o tronco gira para a direita e a arma aponta para a esquerda do tronco, isto é, para a frente:
// assim a mão esquerda alcança a pega da frente.
//
//  - aim: a pose de tiro; recoil: o fim do coice (a diferença até `aim` é somada a cada tiro e some aos poucos);
//  - hold: a pose de segurar (Idle, Walk, Run, gestos e ações), como a das armas brancas: corpo reto para a frente e a arma
//    baixa. Alvos no formato de weapons.js, no sistema do tronco; `free` = só a direita segura e a esquerda fica solta;
//  - ready: a arma quase no alvo, com o tronco já de lado. Não aparece: é de onde o solucionador parte para achar as poses
//    de mira, de guarda e deitada (senão ele acharia outra dobra do braço, que a mão esquerda não alcança);
//  - fire: tempos do Attack (s): `raise` arma no alvo, `shots` instante de cada tiro, `lower` começa a baixar, `dur` fim;
//    `settle` = quanto o coice demora a passar; `slide` = recuo do ferrolho (voxels); `pump` = [começo, fim] da bombada;
//    `bolt` = [abre, fecha] do ferrolho da sniper;
//    `spin` = [começa a girar, velocidade cheia, começa a parar] dos canos; `reload` = [começo, fim] do míssil novo saindo;
//  - auto: { period, shots } do clipe Fire (rajada contínua, em laço), nas automáticas;
//  - prone: a pose deitada. A mão direita em frações do braço a partir do meio dos ombros, no sistema do chão: x = lado
//    (negativo = direita), y = altura, z = para a frente; `turn` = quanto o corpo deitado aponta para a direita da mira
//    (0 = reto, como em todas as do pacote); `chest` = quanto o peito sobe do chão;
//    `free` = a esquerda larga a arma e apoia no chão. Um par [padrão, corpos de braço curto], como as outras poses;
//  - proneOut: quanto a arma se afasta do peito ao deitar (voxels, padrão 2); nas compridas, menos, para a esquerda alcançar;
//  - crawl: a mão direita e o peito ao rastejar (o corpo vai sempre reto e a esquerda solta); sem ela, vale CRAWL;
//  - secondary: a mão esquerda. `axis` = direção da arma (no sistema dela) que atravessa o punho, como o cabo de uma
//    espada: [0, 1, 0] = segura por baixo do guarda-mão; [0, 0, 1] = segura uma pega vertical. Padrão [0, 1, 0].
//    shortPoint = onde ela segura nos corpos de braço curto, que não alcançam a `secondaryGrip` do arquétipo.

/** Direção "para a frente" no sistema do tronco girado `yaw` graus (e `up` graus acima da horizontal). */
const ahead = (yaw, up = 0) => { const a = -yaw * Math.PI / 180, e = up * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
/** O lado de cima da arma quando o cano aponta para ahead(yaw, up). */
const above = (yaw, up = 0) => { const a = -yaw * Math.PI / 180, e = up * Math.PI / 180; return [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)]; };
const gunBody = (yaw, head = 0.84, lean = 0) => ({ Tronco: [lean, yaw, 0], Cabeca: lean > 12 ? level(lean, yaw, yaw * (1 - head)) : [-lean * 0.7, -yaw * head, 0] });
/** Ângulos da cabeça que a deixam reta (só virada `turn`) com o tronco muito inclinado: aí não basta desfazer cada eixo. */
function level(lean, yaw, turn) {
  // R = Ry(turn - yaw) com Rx(-lean) no meio: Ry(-yaw) · Rx(-lean) · Ry(turn), em ângulos XYZ
  const r = Math.PI / 180, [cy, sy, cx, sx, ct, st] = [Math.cos(-yaw * r), Math.sin(-yaw * r), Math.cos(-lean * r), Math.sin(-lean * r), Math.cos(turn * r), Math.sin(turn * r)];
  const m11 = cy * ct - sy * cx * st, m12 = sy * sx, m13 = cy * st + sy * cx * ct, m23 = -sx * ct, m33 = -sy * st + cy * cx * ct;
  return [Math.atan2(-m23, m33) / r, Math.asin(Math.max(-1, Math.min(1, m13))) / r, Math.atan2(-m12, m11) / r];
}

/**
 * Pose com o tronco girado `yaw` e o cano `up` graus acima da horizontal; `short` = o mesmo para os braços curtos.
 * @param {{ hand: number[], yaw: number, up?: number, lean?: number }} a
 * @param {{ hand: number[], yaw: number, up?: number, lean?: number }} [short]
 */
const gunPose = (a, short) => {
  const D = { hand: a.hand, mid: true, tip: ahead(a.yaw, a.up), edge: above(a.yaw, a.up) };
  if (!short) return { D, body: gunBody(a.yaw, 0.84, a.lean) };
  return { D: { ...D, short: { hand: short.hand, tip: ahead(short.yaw, short.up), edge: above(short.yaw, short.up) } }, body: gunBody(a.yaw, 0.84, a.lean), shortBody: gunBody(short.yaw, 0.9, short.lean) };
};
const moved = (a, d) => ({ ...a, hand: a.hand.map((v, i) => v + (d.hand ? d.hand[i] : 0)), yaw: a.yaw + (d.yaw || 0), up: (a.up || 0) + (d.up || 0), lean: (a.lean || 0) + (d.lean || 0) });
/** O coice: a arma recua ao longo do cano `back` (frações do braço), sobe `up` graus e o tronco vai para trás. */
const recoilOf = (a, { back, up, lean }) => { const f = ahead(a.yaw, a.up || 0); return moved(a, { hand: f.map((v) => -v * back), up, lean: -lean }); };

// Attack2 bate com a arma: ela fica na pose de segurar em relação ao tronco e é o corpo que a leva, da direita para a frente
const bash = (dur, impact) => ({ dur, impact, keys: [
  { t: 0, hold: true },
  { t: impact * 0.55, hold: true, p: { Tronco: [-3, -72, 0], Cabeca: [0, 58, 0], PernaD: [12, 0, 0], PernaE: [-10, 0, 0] }, shortP: { Tronco: [-2, -84, 0], Cabeca: [0, 70, 0] } },
  { t: impact, hold: true, p: { Tronco: [12, -4, 0], Cabeca: [-8, 4, 0], PernaD: [-24, 0, 0], PernaE: [14, 0, 0], Capa: [16, 0, 0] }, shortP: { Tronco: [10, -30, 0], Cabeca: [-8, 26, 0] } },
  { t: impact * 1.3, hold: true, p: { Tronco: [13, 4, 0], Cabeca: [-9, -2, 0], PernaD: [-24, 0, 0], PernaE: [14, 0, 0], Capa: [12, 0, 0] }, shortP: { Tronco: [11, -24, 0], Cabeca: [-9, 21, 0] } },
  { t: dur, hold: true },
] });

// agachado para atirar: o tronco se inclina para a frente e o cano sobe o mesmo tanto (continua apontado para a frente)
const CROUCH_LEAN = 16;
const crouched = (a) => a && moved(a, { up: CROUCH_LEAN, lean: CROUCH_LEAN });

const PRONE = [{ hand: [-0.3, -0.12, 0.62], turn: 24, chest: 24 }, { hand: [-0.3, -0.12, 0.62], turn: 26, chest: 24 }];

// rastejando: corpo reto, a arma na mão direita ao lado da cabeça (mão medida como em `prone`; a minigun vai mais alta, pela caixa)
const CRAWL = [{ hand: [-1, -0.5, 0.5], chest: 26 }, { hand: [-1.15, -0.5, 0.5], chest: 26 }];

/** Monta a entrada de POSES de uma arma de fogo. */
const gun = ({ hold, ready, aim, guard, kick, sit, dead, prone = PRONE, crawl = CRAWL, ...rest }) => {
  const [h, hs] = ready, [a, as] = aim, [g, gs] = guard;
  return {
    hold, ready: gunPose(h, hs), aim: gunPose(a, as), guard: gunPose(g, gs),
    recoil: gunPose(recoilOf(a, kick), as && recoilOf(as, kick)), prone, crawl, kick,
    lowAim: gunPose(crouched(a), crouched(as)), lowRecoil: gunPose(crouched(recoilOf(a, kick)), as && crouched(recoilOf(as, kick))),
    swing: 0.05, attack2: bash(rest.fire.dur, Math.min(0.42, rest.fire.dur * 0.45)),
    actions: {
      Roll: { ground: true },
      // cai: a esquerda solta e a arma vai deitada para o lado direito, no chão
      Death: { ground: true, until: 0.5, release: true, D: dead || { hand: [-0.62, 0.45, 0.2], tip: [-0.1, 1, 0.05], edge: [-1, -0.1, 0] } },
      Sit: sit ? { D: sit, until: 0.75 } : {},
    },
    ...rest,
  };
};

/** @type {Record<string, any>} */
export const FIREARM_POSES = {
  // braços estendidos à frente do rosto, as duas mãos juntas na empunhadura
  pistol: gun({
    ready: [{ hand: [0.03, -0.53, 0.64], yaw: 0, up: -38 }, { hand: [-0.09, 0.06, 1.14], yaw: 0, up: -14 }],
    hold: { D: { hand: [-0.35, -0.77, 0.4], tip: [-0.05, -0.6, 1], edge: [0, 1, 0.6], free: true } }, swing: 0.35,
    aim: [{ hand: [-0.05, 0.09, 0.86], yaw: 0, lean: 4 }, { hand: [-0.16, -0.26, 1.01], yaw: 0, lean: 4 }],
    guard: [{ hand: [0.01, -0.13, 0.68], yaw: 0, up: 35 }, { hand: [0.06, -0.28, 1.02], yaw: 0, up: 20 }],
    prone: [{ hand: [0.09, -0.3, 0.6], turn: 0, chest: 31 }, { hand: [-0.11, -0.62, 0.8], turn: 0, chest: 41 }],
    kick: { back: 0.03, up: 12, lean: 4 },
    fire: { dur: 0.8, raise: 0.2, shots: [0.26], lower: 0.52, settle: 0.22, slide: 2 },
    secondary: { axis: [0, 0, 1], shortPoint: [-3, -2, -1.5] },
  }),
  smg: gun({
    ready: [{ hand: [0.05, -0.28, 0.7], yaw: -55, up: -25 }, { hand: [-0.17, -0.17, 0.75], yaw: -70, up: -20 }],
    hold: { D: { hand: [-0.18, -0.49, 0.62], mid: true, tip: [0.96, -0.21, 0.2], edge: [0.19, 0.98, 0.1], short: { hand: [-0.29, -0.4, 0.77], tip: [1, 0.09, 0.01], edge: [-0.09, 0.99, 0.06] } } },
    aim: [{ hand: [0.15, -0.12, 0.76], yaw: -63, lean: 3 }, { hand: [-0.07, -0.16, 0.76], yaw: -66, lean: 3 }],
    guard: [{ hand: [-0.05, -0.3, 0.8], yaw: -63, up: 35 }, { hand: [-0.3, -0.43, 0.8], yaw: -73, up: 28 }],
    prone: [{ hand: [0.35, -0.87, 0.52], turn: 0, chest: 32 }, { hand: [-1.15, -0.5, 0.5], turn: 0, chest: 26, free: true }],
    proneOut: 1,
    kick: { back: 0.06, up: 5, lean: 2 },
    fire: { dur: 0.95, raise: 0.2, shots: [0.24, 0.32, 0.4, 0.48, 0.56], lower: 0.7, settle: 0.12 },
    auto: { period: 0.32, shots: [0, 0.08, 0.16, 0.24] },
    secondary: { axis: [0, 0, 1] },
  }),
  rifle: gun({
    ready: [{ hand: [0.14, -0.29, 0.74], yaw: -55, up: -22 }, { hand: [-0.18, -0.26, 0.84], yaw: -75, up: -17 }],
    hold: { D: { hand: [-0.33, -0.46, 0.61], mid: true, tip: [0.96, -0.14, 0.25], edge: [0.15, 0.99, -0.04], short: { hand: [-0.35, -0.43, 0.78], tip: [1, 0, 0], edge: [0, 1, 0.1] } } },
    aim: [{ hand: [0.09, -0.25, 0.85], yaw: -62, lean: 4 }, { hand: [0, -0.36, 1.01], yaw: -71, lean: 4 }],
    guard: [{ hand: [0.03, -0.19, 0.85], yaw: -70, up: 35 }, { hand: [-0.01, -0.55, 1.17], yaw: -71, up: 28 }],
    prone: [{ hand: [0.2, -0.74, 0.42], turn: 0, chest: 30 }, { hand: [-1.15, -0.5, 0.5], turn: 0, chest: 26, free: true }],
    proneOut: 1,
    kick: { back: 0.08, up: 5, lean: 3 },
    fire: { dur: 1.0, raise: 0.24, shots: [0.3, 0.4, 0.5], lower: 0.7, settle: 0.16 },
    auto: { period: 0.4, shots: [0, 0.1, 0.2, 0.3] },
  }),
  // um tiro forte e a bombada: a mão esquerda leva a telha para trás e para a frente
  shotgun: gun({
    ready: [{ hand: [0.33, -0.18, 0.81], yaw: -63, up: -22 }, { hand: [-0.09, -0.11, 0.73], yaw: -67, up: -17 }],
    hold: { D: { hand: [-0.31, -0.49, 0.64], mid: true, tip: [0.97, -0.16, 0.2], edge: [0.19, 0.97, -0.14], short: { hand: [-0.35, -0.37, 0.77], tip: [1, 0, 0], edge: [0, 1, 0.1] } } },
    aim: [{ hand: [0.39, -0.14, 0.96], yaw: -63, lean: 5 }, { hand: [-0.03, -0.25, 0.91], yaw: -71, lean: 5 }],
    guard: [{ hand: [0.09, -0.18, 0.79], yaw: -70, up: 35 }, { hand: [-0.29, -0.47, 0.85], yaw: -76, up: 28 }],
    prone: [{ hand: [0.33, -0.95, 0.25], turn: 0, chest: 30 }, { hand: [-1.15, -0.5, 0.5], turn: 0, chest: 26, free: true }],
    proneOut: 1,
    kick: { back: 0.18, up: 15, lean: 9 },
    fire: { dur: 1.3, raise: 0.26, shots: [0.34], lower: 1.0, settle: 0.3, pump: [0.62, 0.92] },
  }),
  // luneta à frente do rosto; depois do tiro, o ferrolho abre e fecha
  sniper: gun({
    ready: [{ hand: [0.14, -0.27, 0.7], yaw: -65, up: -13 }, { hand: [-0.09, -0.2, 0.86], yaw: -73, up: -4 }],
    hold: { D: { hand: [-0.35, -0.53, 0.63], mid: true, tip: [0.98, -0.17, 0.13], edge: [0.19, 0.97, -0.14], short: { hand: [-0.35, -0.44, 0.79], tip: [1, 0, 0], edge: [0, 1, 0.1] } } },
    aim: [{ hand: [0.08, -0.25, 0.8], yaw: -65, lean: 4 }, { hand: [-0.11, -0.57, 1.01], yaw: -76, lean: 4 }],
    guard: [{ hand: [-0.12, -0.51, 0.8], yaw: -60, up: 35 }, { hand: [-0.28, -0.34, 0.91], yaw: -55, up: 12 }],
    prone: [{ hand: [0.19, -0.94, 0.26], turn: 0, chest: 31 }, { hand: [-1.15, -0.5, 0.5], turn: 0, chest: 26, free: true }],
    proneOut: 1,
    kick: { back: 0.12, up: 7, lean: 7 },
    fire: { dur: 1.5, raise: 0.34, shots: [0.5], lower: 1.2, settle: 0.4, bolt: [0.78, 1.08] },
  }),
  // tubo ao lado da cabeça, por cima do ombro direito
  rocketLauncher: gun({
    ready: [{ hand: [-0.31, -0.34, 0.71], yaw: -73, up: 12 }, { hand: [-0.42, -0.46, 0.88], yaw: -87, up: 4 }],
    hold: { D: { hand: [-0.4, -0.12, 0.5], tip: [0, 0.12, 1], edge: [0, 1, -0.12], free: true, short: { hand: [-0.52, -0.12, 0.5] } } },
    aim: [{ hand: [-0.16, -0.41, 0.78], yaw: -83 }, { hand: [-0.42, -0.48, 0.93], yaw: -79 }],
    guard: [{ hand: [-0.3, -0.25, 0.99], yaw: -90, up: 26 }, { hand: [-0.45, -0.43, 0.89], yaw: -82, up: 8 }],
    prone: [{ hand: [-0.94, 0.21, 0.46], turn: 0, chest: 26, free: true }, { hand: [-1.19, 0.37, 0.46], turn: 0, chest: 26, free: true }],
    kick: { back: 0.1, up: 7, lean: 9 },
    fire: { dur: 1.6, raise: 0.36, shots: [0.56], lower: 1.1, settle: 0.42, reload: [1.0, 1.4] },
    secondary: { axis: [0, 0, 1], shortPoint: [-1.5, 6, 0] },
  }),
  // no quadril: a direita no punho de trás, a esquerda na alça de cima
  minigun: gun({
    ready: [{ hand: [-0.2, -0.76, 0.54], yaw: -56, up: -10 }, { hand: [-0.08, -0.15, 0.94], yaw: -52, up: -3 }],
    hold: { D: { hand: [-0.33, -0.82, 0.55], mid: true, tip: [0.68, 0, 0.73], edge: [0.29, 0.92, -0.27], short: { hand: [-0.35, -0.45, 0.82], tip: [0.79, -0.28, 0.55], edge: [0.23, 0.96, 0.16] } } },
    aim: [{ hand: [-0.31, -0.86, 0.53], yaw: -53, lean: -3 }, { hand: [-0.15, -0.3, 1.1], yaw: -58, lean: -2 }],
    guard: [{ hand: [-0.27, -0.69, 0.62], yaw: -60, up: 16 }, { hand: [-0.22, -0.29, 0.96], yaw: -58, up: 12 }],
    dead: { hand: [-0.85, 0.3, 0.25], tip: [-0.95, 0.25, 0], edge: [-0.25, -0.95, 0] },
    prone: [{ hand: [0.13, -0.26, 0.43], turn: 0, chest: 34 }, { hand: [0.2, -0.31, 0.5], turn: 0, chest: 43 }],
    crawl: [{ hand: [-1, -0.14, 0.5], chest: 26 }, { hand: [-1.15, -0.26, 0.5], chest: 26 }],
    kick: { back: 0.05, up: 2, lean: 3 },
    fire: { dur: 1.9, raise: 0.24, shots: Array.from({ length: 14 }, (_, i) => +(0.5 + i * 0.06).toFixed(2)), lower: 1.5, settle: 0.1, spin: [0.1, 0.5, 1.32] },
    secondary: { axis: [0, 1, 0], shortPoint: [-3, 4, 4] },
    auto: { period: 0.36, shots: [0, 0.06, 0.12, 0.18, 0.24, 0.3] },
  }),
};
