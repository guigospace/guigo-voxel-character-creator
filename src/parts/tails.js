// parts/tails.js — caudas (encaixe `tail`, osso Rabo; origem atrás do quadril): uma para cada cabeça de animal, mais as
// dos felinos, raposas e dragões das raças.
//
// Regras do desenho:
//  - saem para trás e para baixo: nada acima de TL_TOP, para não encostar na nuca nem no cabelo curto;
//  - a silhueta diz o animal (penacho, anéis, tufo, saca-rolhas, leque…) e o pelo é feito de tufos de 2 voxels;
//  - com cabeça de animal, usam as cores da pelagem; sem ela, a cor do cabelo (e a das pontas nas manchas), ou a cor
//    natural do bicho nas que não têm pelo.
import { color, mix, darken, hash } from 'guigo-voxel-engine';
import { exAdd } from './extraHead.js';

/** Altura máxima (a nuca do corpo mais baixo fica bem acima disso). */
const TL_TOP = 7;

/** Cores: as da pelagem (cabeça de animal) ou as do cabelo. natural: { código: cor } de quem não
 * tem pelo; own: o código que a segunda cor dos acessórios troca. */
function tlFur({ cfg, animal }, { own, ...natural } = /** @type {any} */ ({})) {
  if (animal) return animal;
  const f = color(natural.f || cfg.hairColor), A = { f, l: mix(f, 'FFFFFF', 0.7), m: cfg.hairColor2 ? color(cfg.hairColor2) : darken(f, 0.48), e: color('E0A0A0'), n: darken(f, 0.4), h: color('E8D8B0'), w: color('F6F2E8') };
  for (const [k, c] of Object.entries(natural)) A[k] = color(c);
  if (cfg.accessoryColor2 && own) A[own] = color(cfg.accessoryColor2);
  return A;
}
/** Ponto da curva suave (Catmull-Rom) que passa pelos pontos. */
function tlAt(pts, t) {
  const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, p = (k) => pts[Math.max(0, Math.min(n, k))];
  return [0, 1, 2].map((a) => { const [p0, p1, p2, p3] = [p(i - 1)[a], p(i)[a], p(i + 1)[a], p(i + 2)[a]];
    return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); });
}
/**
 * Corpo da cauda ao longo da curva. r(t) = raio; fluff = quanto os tufos falham na borda (0 = liso);
 * paint(t, up, side, tuft) → cor; up e side vão de -1 a 1 (de baixo para cima, da direita para a esquerda), tuft de 0 a 1.
 */
function tlBody(V, pts, r, paint, fluff = 0) {
  const best = new Map(), N = 72;
  for (let i = 0; i <= N; i++) {
    const t = i / N, [cx, cy, cz] = tlAt(pts, t), R = Math.max(0.8, r(t));
    for (let x = Math.floor(cx - R); x <= cx + R; x++) for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let z = Math.floor(cz - R); z <= cz + R; z++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy, z + 0.5 - cz) / R, k = x + ',' + y + ',' + z;
      const tuft = hash(x >> 1, y >> 1, (z + 80) >> 1, 7);
      if (d > 1 - fluff * tuft || y >= TL_TOP + 1) continue;
      const b = best.get(k); if (!b || d < b.d) best.set(k, { x, y, z, d, t, up: dy / R, side: dx / R, tuft });
    }
  }
  for (const b of best.values()) V.set(b.x, b.y, b.z, paint(b.t, b.up, b.side, b.tuft));
}
/** Tufo na ponta: gota de pelo com mechas em dois tons. */
function tlTuft(V, [cx, cy, cz], [rx, ry, rz], a, b) {
  for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) {
    const s = (x + 40) >> 1, d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry, (z + 0.5 - cz) / rz);
    if (d <= 1 - 0.3 * hash(s, (z + 80) >> 1, 3)) V.set(x, y, z, s & 1 ? a : b);
  }
}
const tlBell = (t) => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
const tlGround = (m) => -m.leg - 3;
const tlAdd = (id, name, tier, draw) => exAdd('tail', { id, name, tier, draw: ({ voxels: V, ...c }) => draw(V, c) });

/** Desenhos das caudas das raças (registradas em builtin.js, com os ids e os sorteios de sempre). */
export const TAIL_DRAWS = {
  catTail({ voxels: V, ...c }) {   // longa, em S, com anéis perto da ponta
    const A = tlFur(c);
    tlBody(V, [[0, 0, 0], [0, -3, -5], [0, -7, -10], [0, -6, -16], [1, 0, -19], [3, 4, -17]], (t) => 1.9 - t * 0.5, (t, up) => (t > 0.9 || (t > 0.42 && Math.floor(t * 14) % 3 === 0) ? A.m : up < -0.55 ? mix(A.f, A.l, 0.5) : A.f), 0.1);
  },
  foxTail({ voxels: V, ...c }) {   // enorme e fofa, com a ponta clara recortada
    const A = tlFur(c), tip = mix(A.l, 'FFFFFF', 0.4);
    tlBody(V, [[0, 0, 0], [0, -4, -5], [0, -8, -11], [0, -8, -18], [0, -3, -23], [0, 2, -24]], (t) => 1.5 + 3.4 * tlBell(t * 0.93 + 0.02) ** 0.8,
      (t, up, side, tuft) => (t > 0.66 + 0.14 * tuft ? tip : up < -0.6 ? mix(A.f, A.l, 0.45) : up > 0.55 && tuft > 0.5 ? darken(A.f, 0.84) : A.f), 0.3);
  },
  dragonTail({ voxels: V, m, skin, color1: ca, accessories: acc, animal }) {   // grossa, barriga clara em placas, espinhos e ponta de lança
    const base = animal ? animal.f : acc.has('batWings') || acc.has('horns') ? ca : skin, dk = animal ? animal.m : darken(base, 0.62), belly = animal ? animal.l : mix(base, 'F2E2B8', 0.45), g = tlGround(m) + 2;
    const pts = [[0, 0, 0], [0, -5, -5], [0, -12, -9], [0, g + 2.5, -15], [0, g + 0.5, -22], [0, g + 2, -28]];
    tlBody(V, pts, (t) => 3.4 - t * 2.4, (t, up) => (up < -0.45 ? (Math.floor(t * 26) & 1 ? belly : darken(belly, 0.86)) : Math.floor(t * 13) % 4 === 3 ? darken(base, 0.8) : base));
    for (let i = 1; i < 9; i++) { const t = i / 9.5, [, y, z] = tlAt(pts, t), r = 3.4 - t * 2.4, h = Math.round(3 - t * 1.6); V.box(-1, Math.round(y + r * 0.6), Math.round(z), 1, Math.round(y + r * 0.7) + h, Math.round(z) + (t < 0.5 ? 2 : 1), dk); }
    const [, ty, tz] = tlAt(pts, 1);   // lança deitada
    [1, 3, 4, 3, 2, 1].forEach((w, i) => V.box(-w, Math.round(ty), Math.round(tz) - 1 - i, w, Math.round(ty) + 1, Math.round(tz) - i, dk));
  },
};

// ---------------- uma para cada animal ----------------
tlAdd('dogTail', 'Rabo de cachorro (enrolado)', 'player', (V, c) => {
  const A = tlFur(c);
  tlBody(V, [[0, -1, 0], [0, -2, -5], [0, -1, -10], [0, -1, -14], [0, -5, -15], [0, -7, -12], [1, -5, -10]], (t) => 1.5 + 1.5 * tlBell(t * 0.9 + 0.05), (t, up, side, tuft) => (t > 0.62 + 0.12 * tuft || (t < 0.62 && up < -0.55) ? A.l : A.f), 0.28);
});
tlAdd('mouseTail', 'Rabo de rato', 'detailed', (V, c) => {   // fina e anelada, com a gola de pelo na base
  const A = tlFur(c, { e: 'E0A0A0', own: 'e' }), d = darken(A.e, 0.82);
  tlBody(V, [[0, 0, 0], [0, -5, -5], [0, -12, -8], [1, -15, -14], [5, -13, -20], [8, -7, -22], [7, -2, -20]], (t) => 1.6 - t * 0.8, (t) => (Math.floor(t * 26) % 3 === 0 ? d : A.e));
  tlBody(V, [[0, 0, 0], [0, -2, -2.5]], () => 2, () => A.f, 0.25);
});
tlAdd('wolfTail', 'Rabo de lobo', 'player', (V, c) => {   // pesada, caída, dorso escuro e ponta clara
  const A = tlFur(c), k = c.m.leg / 22;
  tlBody(V, [[0, 0, 0], [0, -3, -5], [0, -9 * k, -9], [0, -15 * k, -11], [0, -19 * k, -15]], (t) => 1.6 + 2.5 * tlBell(t * 0.85 + 0.05), (t, up, side, tuft) => (t > 0.78 + 0.1 * tuft ? A.l : up > 0.25 && t < 0.6 + 0.2 * tuft ? A.m : up < -0.6 ? mix(A.f, A.l, 0.5) : A.f), 0.32);
});
tlAdd('bunnyTail', 'Rabo de coelho', 'detailed', (V, c) => {   // pompom: em cima da cor do pelo, embaixo claro
  const A = tlFur(c);
  tlBody(V, [[0, -1, -1], [0, -0.6, -3.5]], (t) => 2.8 + t * 0.7, (t, up, side, tuft) => (up > 0.35 + 0.3 * tuft ? A.f : mix(A.l, 'FFFFFF', 0.5)), 0.22);
});
tlAdd('bearTail', 'Rabo de urso', 'detailed', (V, c) => {   // toco peludo, apontado para baixo
  const A = tlFur(c); tlBody(V, [[0, 0, 0], [0, -1, -3], [0, -3.5, -4.5]], (t) => 2.7 - t * 0.9, (t, up, side, tuft) => (t > 0.7 ? A.m : tuft > 0.72 ? mix(A.f, A.m, 0.6) : A.f), 0.28);
});
tlAdd('pandaTail', 'Rabo de panda', 'detailed', (V, c) => {   // toco largo e achatado
  const A = tlFur(c), sh = darken(A.f, 0.86);
  tlBody(V, [[-1.4, 0, -1], [0, -0.6, -3.2], [1.4, 0, -1]], () => 2.7, (t, up, side, tuft) => (up < -0.3 || tuft > 0.8 ? sh : A.f), 0.2);
});
tlAdd('tigerTail', 'Rabo de tigre', 'player', (V, c) => {   // grossa, listrada até a ponta preta
  const A = tlFur(c);
  tlBody(V, [[0, 0, 0], [0, -4, -5], [0, -10, -9], [0, -13, -15], [0, -9, -21], [0, -3, -22]], () => 2, (t, up) => (t > 0.9 || Math.floor(t * 20) % 3 === 0 ? A.m : up < -0.45 ? A.l : A.f), 0.08);
});
tlAdd('lionTail', 'Rabo de leão', 'player', (V, c) => {   // fina, com o tufo da cor da juba
  const A = tlFur(c), pts = [[0, 0, 0], [0, -4, -5], [0, -10, -9], [0, -12, -15], [0, -7, -20], [0, -2, -20]];
  tlBody(V, pts, () => 1.3, (t, up) => (up < -0.4 ? mix(A.f, A.l, 0.5) : A.f)); tlTuft(V, [0, 1, -20.5], [2.7, 4.4, 2.8], A.m, darken(A.m, 0.78));
});
tlAdd('cowTail', 'Rabo de vaca', 'detailed', (V, c) => {   // corda pendurada com a vassoura na ponta
  const A = tlFur(c), k = c.m.leg / 22;
  tlBody(V, [[0, 0, 0], [0, 0, -4], [0, -5, -6], [0, -12 * k, -7]], (t) => 1.4 - t * 0.4, (t) => (t > 0.45 && t < 0.62 ? A.m : A.f)); tlTuft(V, [0, -15.5 * k, -7], [2.2, 4.6, 2.2], A.m, mix(A.m, A.f, 0.22));
});
tlAdd('pigTail', 'Rabo de porco', 'detailed', (V, c) => {   // saca-rolhas
  const A = tlFur(c, { f: 'F2AEAA', m: 'D98284', own: 'f' });
  const pts = Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI * 4.4; return [Math.sin(a) * 2.6 * Math.min(1, i / 4), -2.5 + (1 - Math.cos(a)) * 1.6, -0.5 - i * 0.5]; });
  tlBody(V, pts, (t) => 1.25 - t * 0.4, (t, up) => (up < -0.2 ? A.m : A.f));
});
tlAdd('deerTail', 'Rabo de cervo', 'detailed', (V, c) => {   // curta, em pé: marrom por fora, branca por baixo
  const A = tlFur(c), w = mix(A.l, 'FFFFFF', 0.5);
  for (let i = 0; i < 9; i++) { const y = i - 6, wd = [1, 2, 3, 3, 3, 3, 2, 2, 1][i], z = -2 - Math.round(i * 0.6); V.box(-wd, y, z - 1, wd, y + 1, z, (x) => (Math.abs(x + 0.5) > wd - 1 && i > 0 ? w : A.f)); V.box(-wd, y, z, wd, y + 1, z + 1, w); }
  V.box(-1, -3, -3, 1, 0, 0, A.f);
});
tlAdd('horseTail', 'Rabo de cavalo (animal)', 'player', (V, c) => {   // crina longa em mechas de comprimentos diferentes
  const A = tlFur(c), k = c.m.leg / 22, dk = darken(A.m, 0.72), hi = mix(A.m, A.f, 0.35);
  for (let i = -2; i <= 2; i++) {
    const end = -19 * k + Math.abs(i) * 2.2 + (i & 1) * 1.5, col = [dk, A.m, hi, A.m, dk][i + 2];
    tlBody(V, [[i * 0.4, 0, 0], [i * 0.8, 1, -4], [i * 1.3, -4, -7.5], [i * 1.5, -11 * k, -8.5], [i * 1.2, end, -7]], (t) => 1.1 + 0.8 * tlBell(t * 0.8 + 0.1), () => col);
  }
  V.box(-2, 0, -4, 2, 3, -2, A.e);   // fita na base
});
tlAdd('raccoonTail', 'Rabo de guaxinim', 'player', (V, c) => {   // fofa, com anéis largos
  const A = tlFur(c);
  tlBody(V, [[0, 0, 0], [0, -4, -5], [0, -10, -9], [0, -12, -16], [0, -8, -21]], (t) => 1.7 + 2 * tlBell(t * 0.85 + 0.08), (t, up, side, tuft) => (t > 0.88 || Math.floor(t * 9 + tuft * 0.25) & 1 ? A.m : mix(A.f, A.l, up < 0 ? 0.55 : 0.2)), 0.26);
});
tlAdd('owlTail', 'Leque de penas', 'player', (V, c) => {   // cinco penas abertas, com faixas e ponta clara
  const A = tlFur(c, { f: '8C6A48', l: 'F0E2C6', m: '5A3F28', own: 'f' });
  for (const i of [-2, 2, -1, 1, 0]) for (let k = 0; k < 14 - Math.abs(i); k++) {
    const x = Math.round(i * (0.9 + k * 0.17)) - 1, y = -Math.round(k * 0.85), z = -2 - Math.round(k * 0.5) + Math.abs(i), n = 13 - Math.abs(i);
    V.box(x, y - 1, z - 1, x + 2, y + 1, z, k >= n - 1 ? A.l : k % 4 === 3 ? A.m : i & 1 ? darken(A.f, 0.86) : A.f);
  }
  V.box(-2, -1, -3, 2, 1, 0, A.m);
});
tlAdd('crocodileTail', 'Rabo de crocodilo', 'player', (V, c) => {   // pesada, no chão, com a crista dupla que vira uma
  const A = tlFur(c, { f: '5F8F4C', l: 'D3D6A4', m: '3E6334', own: 'f' }), g = tlGround(c.m) + 1.6;
  const pts = [[0, 0, 0], [0, -5, -4], [0, -13, -8], [0, g + 2.6, -14], [2, g + 1, -21], [6, g, -27]], r = (t) => 3.8 - t * 2.9;
  tlBody(V, pts, r, (t, up) => (up < -0.4 ? (Math.floor(t * 24) & 1 ? A.l : darken(A.l, 0.88)) : Math.floor(t * 11) % 3 === 0 ? A.m : A.f));
  for (let i = 1; i < 11; i++) { const t = i / 11.5, [x, y, z] = tlAt(pts, t), yy = Math.round(y + r(t) * 0.7); for (const s of t < 0.55 ? [-1.5, 1.5] : [0]) V.box(Math.round(x + s - 0.5), yy, Math.round(z), Math.round(x + s + 0.5), yy + 2, Math.round(z) + 1, A.m); }
});
tlAdd('sheepTail', 'Rabo de ovelha', 'detailed', (V, c) => {   // cachos de lã pendurados
  const A = tlFur(c), wool = c.animal ? A.m : A.l, dk = darken(wool, 0.88);
  for (const [x, y, z, r] of [[0, 0, -2, 2.2], [0.8, -2.5, -4, 2.6], [-0.8, -5, -4.6, 2.7], [0.6, -7.8, -4.4, 2.3], [0, -10, -4, 1.6]]) V.ellipsoid(x, y, z, r, r, r, (a, b, d) => (((a + 40) >> 1) + ((b + 40) >> 1) + ((d + 40) >> 1) & 1 ? wool : dk));
});
tlAdd('koalaTail', 'Rabo de coala', 'detailed', (V, c) => {   // só um tufinho claro
  const A = tlFur(c); tlBody(V, [[0, 0, 0], [0, -0.5, -2.6]], (t) => 2.4 - t * 0.5, (t, up, side, tuft) => (up < 0.1 || tuft > 0.7 ? A.l : A.f), 0.3);
});

/** A cauda de cada cabeça de animal. */
export const ANIMAL_TAILS = {
  dog: 'dogTail', cat: 'catTail', mouse: 'mouseTail', fox: 'foxTail', dragon: 'dragonTail', wolf: 'wolfTail', rabbit: 'bunnyTail', bear: 'bearTail',
  panda: 'pandaTail', tiger: 'tigerTail', lion: 'lionTail', cow: 'cowTail', pig: 'pigTail', deer: 'deerTail', horse: 'horseTail', raccoon: 'raccoonTail',
  owl: 'owlTail', crocodile: 'crocodileTail', sheep: 'sheepTail', koala: 'koalaTail',
};
