// face.js — cabeça (prisma octogonal liso, frente plana) e rosto em pixel art pintado na frente.
import * as THREE from 'three';
import { color, mix, darken, hash } from 'guigo-voxel-engine';
import { S } from './common.js';
import { partOrFallback, getPart } from './parts/store.js';

// ======================================================================================
// CABEÇA — prisma octogonal (frente plana com rosto em pixels, chanfro de 3 nas 4 quinas)
// coordenadas locais: x -8..8, y 0..16 (queixo→topo), z -7..7 (frente = +7)
// ======================================================================================
export const HW = 8, HC = 8, CH = 3, HZ = 7;
export const inHead = (X, Y) => Math.abs(X) <= HW && Math.abs(Y - HC) <= HW && Math.abs(X) + Math.abs(Y - HC) <= 2 * HW - CH + 1e-9;
export const cellInHead = (x, y, z) => z >= -HZ && z < HZ && inHead(x + 0.5, y + 0.5);

export function headGeometry(face, skin, bake) {
  const P = [], N = [], C = [], I = [];
  const quad = (pts, n, c, f = 1) => {
    const [a, b, d] = pts;
    const cr = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) pts = pts.slice().reverse();
    const base = P.length / 3;
    for (const p of pts) { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(c[0] * f, c[1] * f, c[2] * f); }
    if (pts.length === 4) I.push(base, base + 1, base + 2, base, base + 2, base + 3); else I.push(base, base + 1, base + 2);
  };
  // cabeça de animal (buildFace): a cor da pelagem no lugar da pele e o focinho em relevo na frente
  const relief = /** @type {any} */ (face).relief;
  if (relief) skin = relief.skin;
  const shade = (y) => y < 2 ? darken(skin, 0.93) : skin;
  const nz = (x, y, z) => bake ? 1 + (hash(x, y, z, 11) * 2 - 1) * bake : 1;
  // frente e trás
  for (const side of [1, -1]) {
    for (let y = 0; y < 16; y++) {
      let x = -8;
      while (x < 8) {
        const cs = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const inside = cs.map(([a, b]) => inHead(a, b));
        const n = inside.filter(Boolean).length;
        if (n < 3) { x++; continue; }
        const c = (side > 0 && face.get(x + ',' + y)) || shade(y);
        const lift = relief && side > 0 ? relief.depth(x, y) : 0, z = side * (HZ + lift);
        if (n === 3) { quad(cs.filter((_, i) => inside[i]).map(([a, b]) => [a, b, z]), [0, 0, side], c, nz(x, y, side)); x++; continue; }
        let w = 1;
        if (!bake) while (x + w < 8) {
          const c2 = (side > 0 && face.get((x + w) + ',' + y)) || shade(y);
          const ok = [[x + w + 1, y], [x + w + 1, y + 1]].every(([a, b]) => inHead(a, b));
          if (c2 !== c || !ok || (relief && side > 0 && relief.depth(x + w, y) !== lift)) break; w++;
        }
        quad([[x, y, z], [x + w, y, z], [x + w, y + 1, z], [x, y + 1, z]], [0, 0, side], c, nz(x, y, side));
        x += w;
      }
    }
  }
  // paredes do focinho: onde uma célula está à frente da vizinha
  if (relief) for (let y = 0; y < 16; y++) for (let x = -8; x < 8; x++) {
    const d = relief.depth(x, y);
    if (!d) continue;
    const c = relief.color(x, y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const e = relief.depth(x + dx, y + dy);
      if (e >= d) continue;
      const a = dx > 0 ? x + 1 : x, b = dy > 0 ? y + 1 : y, z1 = HZ + e, z2 = HZ + d;
      quad(dx ? [[a, y, z1], [a, y + 1, z1], [a, y + 1, z2], [a, y, z2]] : [[x, b, z1], [x + 1, b, z1], [x + 1, b, z2], [x, b, z2]], [dx, dy, 0], c, nz(x, y, d));
    }
  }
  // laterais, topo, base (inteiros; com 'bake', célula a célula)
  const step = bake ? 1 : 14;
  for (let z = -HZ; z < HZ; z += step) {
    const z2 = Math.min(HZ, z + step);
    for (let y = HC - (HW - CH); y < HC + (HW - CH); y += bake ? 1 : 10) {
      const y2 = bake ? y + 1 : HC + (HW - CH);
      quad([[HW, y, z], [HW, y2, z], [HW, y2, z2], [HW, y, z2]], [1, 0, 0], shade(y), nz(8, y, z));
      quad([[-HW, y, z], [-HW, y2, z], [-HW, y2, z2], [-HW, y, z2]], [-1, 0, 0], shade(y), nz(-9, y, z));
    }
    for (let x = -(HW - CH); x < HW - CH; x += bake ? 1 : 10) {
      const x2 = bake ? x + 1 : HW - CH;
      quad([[x, 16, z], [x2, 16, z], [x2, 16, z2], [x, 16, z2]], [0, 1, 0], skin, nz(x, 16, z));
      quad([[x, 0, z], [x2, 0, z], [x2, 0, z2], [x, 0, z2]], [0, -1, 0], shade(0), nz(x, -1, z));
    }
  }
  // chanfros
  const k = Math.SQRT1_2;
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const n = [sx * k, sy * k, 0];
    const p0 = [sx * HW, HC + sy * (HW - CH)], p1 = [sx * (HW - CH), HC + sy * HW];
    const heldPose = bake ? CH : 1;
    for (let i = 0; i < heldPose; i++) {
      const a = [p0[0] + (p1[0] - p0[0]) * i / heldPose, p0[1] + (p1[1] - p0[1]) * i / heldPose];
      const b = [p0[0] + (p1[0] - p0[0]) * (i + 1) / heldPose, p0[1] + (p1[1] - p0[1]) * (i + 1) / heldPose];
      for (let z = -HZ; z < HZ; z += step) {
        const z2 = Math.min(HZ, z + step);
        quad([[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z2], [a[0], a[1], z2]], n, sy < 0 ? shade(0) : skin, nz(Math.round(a[0]), Math.round(a[1]), z));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.addGroup(0, I.length, 0);
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.size = S;
  return g;
}

// ---------------- rosto ----------------
// Tabelas das peças do pacote: viram peças registradas em parts/builtin.js (olhos, sobrancelhas, bocas,
// expressões). O rosto é montado a partir do registro (getPart), não destas tabelas.
export const EYES = {
  //        linhas de cima para baixo; colunas de fora (x=-6) para dentro (x=-3) no olho direito
  neutral:    { y: 7, l: ['LLLL', 'SHDS', 'SDMS'] },
  simple:   { y: 7, l: ['.HD.', '.DD.'] },
  almond: { y: 7, l: ['.LLL', 'LSDH', '.SDM'] },
  dot:  { y: 6, l: ['..D.', '..D.'] },
  anime:     { y: 8, l: ['LLLL', 'LHDD', 'SDMD', 'SMGM', '.bb.'], lash: true },
  round:   { y: 8, l: ['.LL.', 'LHMD', 'LMGD', 'LDDL', '.LL.'] },
  feline:    { y: 8, l: ['LLLL', 'GGPG', 'MGPG', 'MMPM', '.LL.'], lash: true },
  happy:     { y: 7, l: ['.LL.', 'L..L'] },
  serene:    { y: 7, l: ['LLLL', 'SDMD', 'SMGM', '.bb.'] },
  cross:      { y: 8, l: ['LLLL', 'DMHD', 'MHHH', 'DMHD', '.DD.'], lash: true },
  wide: { y: 8, l: ['LLLL', 'SSSS', 'SSMS', 'SSSS', '.LL.'] },
};
// sobrancelhas: [coluna (0 = fora … 3 = dentro), linha acima da base]
export const BROWS = {
  thin: [[1, 0], [2, 0]], straight: [[0, 0], [1, 0], [2, 0], [3, 0]],
  thick: [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1]],
  arched: [[0, 0], [1, 1], [2, 1], [3, 0]], short: [[2, 0], [3, 0]], none: [],
};
export const MOUTHS = {
  small: [[-1, 1, 'm'], [0, 1, 'm']],
  smile: [[-1, 1, 'm'], [0, 1, 'm'], [-2, 2, 'm'], [1, 2, 'm']],
  open:  [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'l'], [0, 1, 'l']],
  tusks:  [[-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm'], [-2, 2, 'd'], [1, 2, 'd']],
  fangs: [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-2, 1, 'd'], [1, 1, 'd']],
  line:   [[-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm']],
  sad:  [[-1, 2, 'm'], [0, 2, 'm'], [-2, 1, 'm'], [1, 1, 'm']],
  tongue:  [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-1, 1, 'l'], [0, 1, 'l']],
  teeth:  [[-2, 2, 'd'], [-1, 2, 'd'], [0, 2, 'd'], [1, 2, 'd'], [-1, 1, 'e'], [0, 1, 'e']],
  cat:    [[-3, 2, 'm'], [-2, 1, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 1, 'm'], [2, 2, 'm']],
  // usadas pelas expressões
  laugh:  [[-2, 2, 'e'], [-1, 2, 'e'], [0, 2, 'e'], [1, 2, 'e'], [-2, 1, 'e'], [-1, 1, 'l'], [0, 1, 'l'], [1, 1, 'e'], [-1, 0, 'e'], [0, 0, 'e']],
  snarl:   [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-2, 1, 'd'], [-1, 1, 'd'], [0, 1, 'd'], [1, 1, 'd']],
  oh:      [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'e'], [0, 1, 'e']],
  // 'g' = gosma escura dentro da boca, escorrendo pelo queixo
  drool:    [[-2, 3, 'm'], [-1, 3, 'm'], [0, 3, 'm'], [1, 3, 'm'], [-2, 2, 'g'], [-1, 2, 'g'], [0, 2, 'g'], [1, 2, 'g'], [-1, 1, 'g'], [0, 1, 'g'], [-1, 0, 'g']],
  droolSmile: [[-3, 2, 'm'], [-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm'], [2, 2, 'm'], [-2, 0, 'g'], [1, 0, 'g']],
  droolScream: [[-3, 3, 'm'], [-2, 3, 'm'], [-1, 3, 'm'], [0, 3, 'm'], [1, 3, 'm'], [2, 3, 'm'], [-3, 2, 'g'], [-2, 2, 'g'], [-1, 2, 'g'], [0, 2, 'g'], [1, 2, 'g'], [2, 2, 'g'],
    [-2, 1, 'g'], [-1, 1, 'g'], [0, 1, 'g'], [1, 1, 'g'], [-2, 0, 'g'], [1, 0, 'g']],
};
// Como cada expressão altera o rosto
export const EXPRESSIONS = {
  neutral:   {},
  // mouth(id, definição): bocas com keep: ['happy'] (presas, caninos, gato, dentes, língua) ficam como estão
  happy:    { mouth: (b, d) => (d && d.keep && d.keep.includes('happy') ? b : 'smile'), eyes: 'noBottom' },
  sad:   { mouth: () => 'sad', eyes: 'sad', brow: (c) => (c >= 2 ? 1 : 0) },
  angry:    { mouth: (b, d) => (d && d.keep && d.keep.includes('angry') ? b : 'snarl'), eyes: 'angry', brow: (c) => (c >= 2 ? -1 : 0) },
  laughing:    { mouth: () => 'laugh', eyesOverride: 'happy', brow: () => 1, blush: true },
  surprised: { mouth: () => 'oh', brow: () => 1 },
  // palpebra: quanto o olho fica fechado parado (1 = meio fechado); corar: rubor forte
  drooling:  { mouth: () => 'drool', brow: () => 1, flush: true },
  sly:  { mouth: () => 'droolSmile', lid: 1, brow: (c) => (c >= 2 ? -1 : 0), flush: true },
  bored:    { mouth: () => 'small', lid: 1 },
  crazed:  { mouth: () => 'droolScream', eyesOverride: 'wide', brow: () => 1, flush: true },
};
// ---------------- vida no rosto: piscar, fala e detalhes ----------------
/** Formas da boca durante a fala (além de 'fechada', que é a boca da config/expressão). */
export const MOUTH_SHAPES = ['closed', 'ajar', 'open', 'o'];
const SPEECH = {
  // [x, y, tipo]; 'S' = lábio superior (vira dente em bocas de dentes)
  ajar: [[-1, 2, 'S'], [0, 2, 'S'], [-1, 1, 'e'], [0, 1, 'e']],
  open:      [[-1, 2, 'S'], [0, 2, 'S'], [-1, 1, 'e'], [0, 1, 'e'], [-1, 0, 'l'], [0, 0, 'l']],
  o:           [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'e'], [0, 1, 'e'], [-1, 0, 'm'], [0, 0, 'm']],
};
/** Cicatrizes e pinturas faciais: [id, nome], para os menus. */
export const SCAR_OPTIONS = [['none', 'Nenhuma'], ['eye', 'No olho'], ['cheek', 'Bochecha'], ['chin', 'Queixo'],
  ['cross', 'Em X'], ['nose', 'Sobre o nariz'], ['brow', 'Na sobrancelha'], ['claw', 'Garras'], ['burn', 'Queimadura']];
export const FACE_PAINT_OPTIONS = [['none', 'Nenhuma'], ['tribal', 'Tribal'], ['band', 'Faixa'], ['dots', 'Pontos'], ['stripes', 'Riscas'],
  ['whiskers', 'Bigodes de gato'], ['star', 'Estrela'], ['half', 'Meio rosto'], ['skull', 'Caveira'], ['harlequin', 'Arlequim']];
export const SCARS = SCAR_OPTIONS.map(([id]) => id);
export const FACE_PAINTS = FACE_PAINT_OPTIONS.map(([id]) => id);

// ---------------- cabeça de animal (encaixe animalHead, parts/animalHeads.js) ----------------
/** Campos de cor da pelagem → código usado nos desenhos. Vazio ou ausente = a cor do próprio animal. */
export const FUR_FIELDS = { furColor: 'f', furColor2: 'l', furMarkColor: 'm', furEarColor: 'e', furNoseColor: 'n', furHornColor: 'h' };
/** Definição da cabeça de animal escolhida, ou null (cabeça comum). */
export function animalHeadDef(cfg) {
  const d = cfg.animalHead && cfg.animalHead !== 'none' ? getPart('animalHead', cfg.animalHead) : null;
  return d && d.id !== 'none' ? d : null;
}
/** Cores de uma cabeça de animal: as da configuração, ou as do animal. */
export function animalColors(cfg, def) {
  const A = {};
  for (const [field, k] of Object.entries(FUR_FIELDS)) A[k] = color(cfg[field] || def.colors[k]);
  A.d = darken(A.f, 0.7); A.w = color('F6F2E8');
  return A;
}
/** A configuração com a pelagem no lugar da pele (a mesma, sem cabeça de animal). */
export function furConfig(cfg) {
  const def = animalHeadDef(cfg);
  return def ? { ...cfg, skin: cfg.furColor || def.colors.f } : cfg;
}
const furAx = (x) => (x < 0 ? -1 - x : x);   // 0 no meio … 7 na borda
/** Quantos voxels o focinho sai do plano do rosto em cada célula. */
export const animalDepth = (def) => (x, y) => (def.relief && x >= -8 && x < 8 && y >= 0 && y < 16 ? def.relief(furAx(x), y, x) || 0 : 0);

/** Definição da expressão da configuração (a padrão, 'neutral', se não estiver registrada). */
export const expressionDef = (cfg) => partOrFallback('expression', cfg.expression) || {};
/** Nome do estilo de olho efetivo (a expressão 'rindo' troca os olhos). */
export const eyeStyle = (cfg) => (expressionDef(cfg).eyesOverride || cfg.eyes);
/** Definição do olho efetivo (o padrão do encaixe, 'anime', se não estiver registrado). */
export const eyeDef = (cfg) => partOrFallback('eyes', eyeStyle(cfg));
/** Normaliza o estado: piscar 0|1|2 (olhos que já são fechados, blinks: false, ignoram) e boca em MOUTH_SHAPES. */
export function normalizeState(cfg, state = {}) {
  let blink = Math.max(0, Math.min(2, Math.round(Number(state.blink) || 0)));
  if (eyeDef(cfg).blinks === false) blink = 0;
  const mouth = MOUTH_SHAPES.includes(state.mouth) ? state.mouth : 'closed';
  return { blink, mouth };
}

// Aplica a pálpebra às linhas do olho. Devolve [{ i, row }] (i = deslocamento abaixo do topo) e o i do "topo" visível.
// O olho pode trazer os estados prontos (half = meio fechado, closed = fechado), com o mesmo número de linhas.
function lid(rows, blink, def) {
  const ready = blink === 1 ? def && def.half : blink === 2 ? def && def.closed : null;
  if (ready) {
    const list = ready.map((l, i) => ({ i, row: [...l] })).filter((r) => r.row.some((ch) => ch !== '.'));
    return { rows: list, top: list.length ? list[0].i : 0 };
  }
  const n = rows.length;
  const all = rows.map((row, i) => ({ i, row }));
  if (!blink) return { rows: all, top: 0 };
  if (blink === 1) {                       // meio fechado: some a metade de cima e a primeira row restante vira cílio
    const cut = n >= 3 ? Math.floor(n / 2) : n - 1;
    const rows = all.slice(cut).map((r) => ({ i: r.i, row: r.row.slice() }));
    if (n >= 3) rows[0].row = rows[0].row.map((ch) => (ch === '.' ? '.' : 'L'));
    return { rows, top: cut };
  }
  // fechado: uma row de cílios na altura do "chão" do olho
  let a = 99, b = -1;
  for (const l of rows) l.forEach((ch, j) => { if (ch !== '.') { a = Math.min(a, j); b = Math.max(b, j); } });
  if (b - a < 2) { a = Math.max(0, a - 1); b = Math.min(3, b + 1); }
  const i = n >= 3 ? n - 2 : n - 1;
  const row = Array.from({ length: 4 }, (_, j) => (j >= a && j <= b ? 'L' : '.'));
  return { rows: [{ i, row }], top: i };
}

/**
 * Monta o mapa "x,y" → cor do rosto (pixels pintados na frente plana, grade 16×16, rosto em x -8..7).
 * @param {object} cfg configuração normalizada
 * @param {{ blink?: 0|1|2, mouth?: 'closed'|'ajar'|'open'|'o' }} [state] vida do rosto; vazio = rosto parado
 */
export function buildFace(cfg, state = {}) {
  const { blink, mouth: mouthShape } = normalizeState(cfg, state);
  const animal = animalHeadDef(cfg);
  if (animal) cfg = furConfig(cfg);
  const r = new Map(), skin = color(cfg.skin), iris = color(cfg.eyeColor), hairCol = color(cfg.hairColor);
  if (animal) {   // pelagem por baixo do rosto e o focinho
    const A = animalColors(cfg, animal), code = (x, y) => animal.face(furAx(x), y, x) || 'f';
    for (let y = 0; y < 16; y++) for (let x = -8; x < 8; x++) { const c = code(x, y); if (c !== 'f') r.set(x + ',' + y, A[c]); }
    /** @type {any} */ (r).relief = { key: animal.id, skin, depth: animalDepth(animal), color: (x, y) => A[code(x, y)] };
  }
  const ex = expressionDef(cfg);
  const o = eyeDef(cfg);
  const extra = {};
  for (const [k, v] of Object.entries(o.palette || {})) extra[k] = color(v);
  const palette = (c) => ({
    L: [0.025, 0.012, 0.008], H: [1, 1, 1], S: [0.88, 0.89, 0.92], P: [0.01, 0.01, 0.01],
    D: darken(c, 0.45), M: c, G: mix(c, 'FFFFFF', 0.45), b: darken(skin, 0.62), ...extra,
  });
  // eyeColor2 (opcional): heterocromia, pinta o olho esquerdo (x >= 0)
  const pal = palette(iris), palL = cfg.eyeColor2 ? palette(color(cfg.eyeColor2)) : pal;
  let rows = o.rows.map(l => [...l]);
  const variant = ex.eyes && o.variants && o.variants[ex.eyes];
  if (variant) rows = variant.map((l) => [...l]);
  else if (rows.length >= 3) {
    if (ex.eyes === 'noBottom') rows = rows.slice(0, -1);
    if (ex.eyes === 'angry') { rows[0][2] = '.'; rows[0][3] = '.'; rows[1][2] = 'L'; rows[1][3] = 'L'; }
    if (ex.eyes === 'sad') { rows[0][0] = '.'; rows[0][1] = '.'; rows[1][0] = 'L'; rows[1][1] = 'L'; }
  }
  const eyes = new Set();                   // células ocupadas pelos olhos (detalhes não pintam por cima)
  const lids = lid(rows, Math.max(blink, ex.lid || 0), o);
  for (const { i, row } of lids.rows) row.forEach((ch, j) => {
    if (ch === '.') return;
    const y = o.y - i;
    r.set((-6 + j) + ',' + y, pal[ch]); if (!ex.wink) r.set((5 - j) + ',' + y, palL[ch]);
    eyes.add((-6 + j) + ',' + y); eyes.add((5 - j) + ',' + y);
  });
  if (ex.wink) for (const { i, row } of lid(rows, 2, o).rows) row.forEach((ch, j) => { if (ch !== '.') r.set((5 - j) + ',' + (o.y - i), palL[ch]); });   // olho esquerdo fechado
  const muzzle = animal && /** @type {any} */ (r).relief;
  if (muzzle) for (const k of eyes) { const [x, y] = k.split(',').map(Number); if (muzzle.depth(x, y)) r.set(k, muzzle.color(x, y)); }   // o focinho fica na frente do canto do olho
  if (o.lash && ex.eyes !== 'angry' && ex.eyes !== 'sad') {
    const yc = o.y - lids.top;
    for (const x of ex.wink ? [-7] : [-7, 6]) { r.set(x + ',' + yc, pal.L); r.set(x + ',' + (yc + 1), pal.L); eyes.add(x + ',' + yc); eyes.add(x + ',' + (yc + 1)); }
  }
  const brow = darken(mix(hairCol, [0.05, 0.03, 0.02], 0.4), 0.9);
  const browBase = o.browY ?? (o.y >= 8 ? 10 : 9);
  for (const [c, dy] of partOrFallback('eyebrows', cfg.brows).pixels) {
    const y = browBase + dy + (ex.brow ? ex.brow(c) : 0);
    r.set((-6 + c) + ',' + y, brow); r.set((5 - c) + ',' + y, brow);
  }
  // sardas (sob o rubor): pontinhos nas bochechas, levemente assimétricos
  const free = (x, y) => !eyes.has(x + ',' + y);
  const dab = (list, c) => { for (const [x, y] of list) if (free(x, y)) r.set(x + ',' + y, c); };
  if (cfg.freckles) dab([[-7, 3], [-6, 4], [-4, 3], [-5, 2], [-3, 4], [6, 3], [4, 4], [3, 3], [5, 2], [2, 2]], mix(skin, '8A4B2A', 0.5));
  if (cfg.blush || ex.blush) for (const x of [-6, -5, 4, 5]) r.set(x + ',3', mix(skin, 'E8737A', 0.45));
  if (ex.flush) dab([[-7, 3], [-6, 3], [-5, 3], [-4, 3], [3, 3], [4, 3], [5, 3], [6, 3], [-6, 2], [-5, 2], [4, 2], [5, 2]], mix(skin, 'E8606A', 0.62));
  // pintura facial (sobre as bochechas, nunca sobre os olhos)
  const paint = color(cfg.paintColor || 'B53A2E');
  const n = rows.length, bottom = o.y - n + 1;
  const mirror = (l) => l.flatMap(([x, y]) => [[x, y], [-1 - x, y]]);
  switch (cfg.facePaint) {
    case 'tribal': dab(mirror([[-7, 4], [-6, 4], [-5, 4], [-7, 2], [-6, 2], [-5, 2]]), paint); break;
    case 'band': {
      const m = o.y - Math.floor((n - 1) / 2);
      for (const y of [m + 1, m, m - 1]) for (let x = -8; x < 8; x++) if (free(x, y)) r.set(x + ',' + y, paint);
      break;
    }
    case 'dots': dab(mirror([[-7, 4], [-6, 2], [-4, 2]]).concat([[-1, 12], [0, 12]]), paint); break;
    case 'stripes': dab(mirror([[-6, bottom - 1], [-6, bottom - 2], [-6, bottom - 3], [-4, bottom - 1], [-4, bottom - 2]]).filter(([, y]) => y >= 1), paint); break;
    case 'whiskers': dab(mirror([[-8, 4], [-7, 3], [-6, 3], [-8, 1], [-7, 1], [-6, 1]]).concat([[-1, 4], [0, 4]]), paint); break;
    case 'star': dab([[5, 4], [4, 3], [5, 3], [6, 3], [5, 2], [4, 1], [6, 1]], paint); break;
    case 'half': for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) if (free(x, y)) r.set(x + ',' + y, paint); break;
    case 'harlequin': dab(mirror([[-5, bottom - 1], [-4, bottom - 1], [-5, bottom - 2], [-4, bottom - 2], [-5, bottom - 3], [-5, o.y + 3], [-4, o.y + 3], [-5, o.y + 4], [-4, o.y + 4], [-5, o.y + 5]]).filter(([, y]) => y >= 0), paint); break;
    case 'skull': {   // rosto todo pintado, órbitas escuras, nariz e dentes
      const dark = darken(paint, 0.12);
      for (let y = 0; y < 16; y++) for (let x = -8; x < 8; x++) if (free(x, y)) {
        const ax = x < 0 ? -1 - x : x, socket = ((ax - 3.5) / 3.6) ** 2 + ((y - (o.y - 1.5)) / 3.4) ** 2 < 1;
        r.set(x + ',' + y, socket || (ax === 0 && (y === 3 || y === 4)) || (y <= 1 && ax >= 2 && ax <= 5 && ax % 2 === 1) ? dark : paint);
      }
      break;
    }
  }
  // cicatriz
  const scarKind = cfg.scar === true ? 'eye' : cfg.scar;
  const scarColor = darken(mix(skin, 'B03A3A', 0.55), 0.9);
  if (scarKind === 'eye') for (const [x, y] of [[4, o.y + 1], [4, o.y], [3, o.y - 1], [3, o.y - 2], [2, o.y - 3]]) r.set(x + ',' + y, scarColor);
  else if (scarKind === 'cheek') dab([[-7, 4], [-6, 3], [-5, 2], [-4, 1]], scarColor);
  else if (scarKind === 'chin') dab([[3, 2], [3, 1], [3, 0]], scarColor);
  else if (scarKind === 'cross') dab([[-7, 4], [-5, 4], [-6, 3], [-7, 2], [-5, 2]], scarColor);
  else if (scarKind === 'nose') dab([[-4, 4], [-3, 4], [-2, 4], [-1, 4], [0, 4], [1, 4], [2, 4], [3, 4], [-2, 5], [1, 3]], scarColor);
  else if (scarKind === 'brow') dab([[-6, o.y + 5], [-6, o.y + 4], [-5, o.y + 3], [-5, o.y + 2], [-4, o.y + 1]], scarColor);
  else if (scarKind === 'claw') dab([[3, 3], [3, 2], [4, 1], [5, 3], [5, 2], [6, 1], [7, 3], [7, 2]], scarColor);
  else if (scarKind === 'burn') { const b = mix(skin, '8A3428', 0.62), b2 = mix(b, skin, 0.4);
    for (let y = 1; y < 11; y++) for (let x = 3; x < 8; x++) if (free(x, y) && x + (hash(x, y, 4) - 0.5) * 2.4 > 4.4 + Math.abs(y - 5) * 0.35) r.set(x + ',' + y, hash(x, y, 8) > 0.6 ? b2 : b); }
  // lágrimas, suor… da expressão
  if (ex.marks) for (const [x, y, c] of ex.marks) if (free(x, y)) r.set(x + ',' + y, color(c));
  // boca (por último: nunca é coberta por detalhes)
  const bc = { m: darken(mix(skin, 'A0403C', 0.6), 0.9), e: [0.12, 0.02, 0.02], l: color('D9666E'), d: [0.95, 0.95, 0.92], g: [0.05, 0.035, 0.05] };
  const mouthName = ex.mouth ? ex.mouth(cfg.mouth, getPart('mouth', cfg.mouth)) : cfg.mouth;
  const mouthDef = getPart('mouth', mouthName);
  const base = (mouthDef || partOrFallback('mouth', mouthName)).pixels;
  if (mouthShape === 'closed') { if (!(animal && animal.hideMouth)) for (const [x, y, t] of base) r.set(x + ',' + y, bc[t]); }
  else {
    // mantém os cantos/presas da boca atual (fora das 2 colunas centrais) e abre o meio
    for (const [x, y, t] of base) if (x < -1 || x > 0) r.set(x + ',' + y, bc[t]);
    const upperLip = (mouthDef && mouthDef.upperLip) || 'm';   // 'd' = dentes à mostra (dentes, risada)
    for (const [x, y, t] of SPEECH[mouthShape]) r.set(x + ',' + y, bc[t === 'S' ? upperLip : t]);
  }
  return r;
}

/**
 * Cache das geometrias da cabeça por estado (piscar × boca) para uma configuração fixa.
 * Trocar `malha.geometry = cache.obter(estado)` não aloca nada depois que a geometria existe.
 * @param {object} cfg configuração normalizada (copiada: mudou a expressão/olhos? crie outro cache)
 * @param {THREE.ColorRepresentation|number[]} skin cor da pele do contexto (o mesmo que geometriaCabeca recebe)
 * @param {number} [bake]
 */
export function faceGeometries(cfg, skin, bake = 0) {
  const c = { ...cfg };
  /** @type {Map<string, THREE.BufferGeometry>} */
  const map = new Map();
  const cache = {
    /** Geometria do estado (criada na primeira vez). */
    get(state = {}) {
      const e = normalizeState(c, state), k = e.blink + '|' + e.mouth;
      let g = map.get(k);
      if (!g) { g = headGeometry(buildFace(c, e), skin, bake); map.set(k, g); }
      return g;
    },
    /** Gera já todas as combinações (piscar × boca) para não haver pausa depois. */
    prepare() { for (const blink of [0, 1, 2]) for (const mouth of MOUTH_SHAPES) cache.get({ blink, mouth }); return cache; },
    /** Quantas geometrias existem agora. */
    get size() { return map.size; },
    /** Libera todas as geometrias (GPU). */
    dispose() { for (const g of map.values()) g.dispose(); map.clear(); },
  };
  return cache;
}
