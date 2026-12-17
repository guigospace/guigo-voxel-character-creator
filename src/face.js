// face.js — cabeça (prisma octogonal liso, frente plana) e rosto em pixel art pintado na frente.
import * as THREE from 'three';
import { color, mix, darken, hash } from 'guigo-voxel-engine';
import { S } from './common.js';

// ======================================================================================
// CABEÇA — prisma octogonal (frente plana com rosto em pixels, chanfro de 3 nas 4 quinas)
// coordenadas locais: x -8..8, y 0..16 (queixo→topo), z -7..7 (frente = +7)
// ======================================================================================
export const HW = 8, HC = 8, CH = 3, HZ = 7;
export const inHead = (X, Y) => Math.abs(X) <= HW && Math.abs(Y - HC) <= HW && Math.abs(X) + Math.abs(Y - HC) <= 2 * HW - CH + 1e-9;
export const cellInHead = (x, y, z) => z >= -HZ && z < HZ && inHead(x + 0.5, y + 0.5);

export function headGeometry(face, pele, bake) {
  const P = [], N = [], C = [], I = [];
  const quad = (pts, n, c, f = 1) => {
    const [a, b, d] = pts;
    const cr = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) pts = pts.slice().reverse();
    const base = P.length / 3;
    for (const p of pts) { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(c[0] * f, c[1] * f, c[2] * f); }
    if (pts.length === 4) I.push(base, base + 1, base + 2, base, base + 2, base + 3); else I.push(base, base + 1, base + 2);
  };
  const shade = (y) => y < 2 ? darken(pele, 0.93) : pele;
  const nz = (x, y, z) => bake ? 1 + (hash(x, y, z, 11) * 2 - 1) * bake : 1;
  // frente e trás
  for (const side of [1, -1]) {
    const z = side * HZ;
    for (let y = 0; y < 16; y++) {
      let x = -8;
      while (x < 8) {
        const cs = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const inside = cs.map(([a, b]) => inHead(a, b));
        const n = inside.filter(Boolean).length;
        if (n < 3) { x++; continue; }
        const c = (side > 0 && face.get(x + ',' + y)) || shade(y);
        if (n === 3) { quad(cs.filter((_, i) => inside[i]).map(([a, b]) => [a, b, z]), [0, 0, side], c, nz(x, y, side)); x++; continue; }
        let w = 1;
        if (!bake) while (x + w < 8) {
          const c2 = (side > 0 && face.get((x + w) + ',' + y)) || shade(y);
          const ok = [[x + w + 1, y], [x + w + 1, y + 1]].every(([a, b]) => inHead(a, b));
          if (c2 !== c || !ok) break; w++;
        }
        quad([[x, y, z], [x + w, y, z], [x + w, y + 1, z], [x, y + 1, z]], [0, 0, side], c, nz(x, y, side));
        x += w;
      }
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
      quad([[x, 16, z], [x2, 16, z], [x2, 16, z2], [x, 16, z2]], [0, 1, 0], pele, nz(x, 16, z));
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
        quad([[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z2], [a[0], a[1], z2]], n, sy < 0 ? shade(0) : pele, nz(Math.round(a[0]), Math.round(a[1]), z));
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
export const EYES = {
  //        linhas de cima para baixo; colunas de fora (x=-6) para dentro (x=-3) no olho direito
  neutro:    { y: 7, l: ['LLLL', 'SHDS', 'SDMS'] },
  simples:   { y: 7, l: ['.HD.', '.DD.'] },
  amendoado: { y: 7, l: ['.LLL', 'LSDH', '.SDM'] },
  pontinho:  { y: 6, l: ['..D.', '..D.'] },
  anime:     { y: 8, l: ['LLLL', 'LHDD', 'SDMD', 'SMGM', '.bb.'], lash: true },
  redondo:   { y: 8, l: ['.LL.', 'LHMD', 'LMGD', 'LDDL', '.LL.'] },
  felino:    { y: 8, l: ['LLLL', 'GGPG', 'MGPG', 'MMPM', '.LL.'], lash: true },
  feliz:     { y: 7, l: ['.LL.', 'L..L'] },
  sereno:    { y: 7, l: ['LLLL', 'SDMD', 'SMGM', '.bb.'] },
  cruz:      { y: 8, l: ['LLLL', 'DMHD', 'MHHH', 'DMHD', '.DD.'], lash: true },
  arregalado: { y: 8, l: ['LLLL', 'SSSS', 'SSMS', 'SSSS', '.LL.'] },
};
// sobrancelhas: [coluna (0 = fora … 3 = dentro), linha acima da base]
export const BROWS = {
  fina: [[1, 0], [2, 0]], reta: [[0, 0], [1, 0], [2, 0], [3, 0]],
  grossa: [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1]],
  arqueada: [[0, 0], [1, 1], [2, 1], [3, 0]], curta: [[2, 0], [3, 0]], nenhuma: [],
};
export const MOUTHS = {
  pequena: [[-1, 1, 'm'], [0, 1, 'm']],
  sorriso: [[-1, 1, 'm'], [0, 1, 'm'], [-2, 2, 'm'], [1, 2, 'm']],
  aberta:  [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'l'], [0, 1, 'l']],
  presas:  [[-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm'], [-2, 2, 'd'], [1, 2, 'd']],
  caninos: [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-2, 1, 'd'], [1, 1, 'd']],
  linha:   [[-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm']],
  triste:  [[-1, 2, 'm'], [0, 2, 'm'], [-2, 1, 'm'], [1, 1, 'm']],
  lingua:  [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-1, 1, 'l'], [0, 1, 'l']],
  dentes:  [[-2, 2, 'd'], [-1, 2, 'd'], [0, 2, 'd'], [1, 2, 'd'], [-1, 1, 'e'], [0, 1, 'e']],
  gato:    [[-3, 2, 'm'], [-2, 1, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 1, 'm'], [2, 2, 'm']],
  // usadas pelas expressões
  risada:  [[-2, 2, 'e'], [-1, 2, 'e'], [0, 2, 'e'], [1, 2, 'e'], [-2, 1, 'e'], [-1, 1, 'l'], [0, 1, 'l'], [1, 1, 'e'], [-1, 0, 'e'], [0, 0, 'e']],
  bravo:   [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-2, 1, 'd'], [-1, 1, 'd'], [0, 1, 'd'], [1, 1, 'd']],
  oh:      [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'e'], [0, 1, 'e']],
  // 'g' = gosma escura dentro da boca, escorrendo pelo queixo
  baba:    [[-2, 3, 'm'], [-1, 3, 'm'], [0, 3, 'm'], [1, 3, 'm'], [-2, 2, 'g'], [-1, 2, 'g'], [0, 2, 'g'], [1, 2, 'g'], [-1, 1, 'g'], [0, 1, 'g'], [-1, 0, 'g']],
  sorrisoBaba: [[-3, 2, 'm'], [-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm'], [2, 2, 'm'], [-2, 0, 'g'], [1, 0, 'g']],
  gritoBaba: [[-3, 3, 'm'], [-2, 3, 'm'], [-1, 3, 'm'], [0, 3, 'm'], [1, 3, 'm'], [2, 3, 'm'], [-3, 2, 'g'], [-2, 2, 'g'], [-1, 2, 'g'], [0, 2, 'g'], [1, 2, 'g'], [2, 2, 'g'],
    [-2, 1, 'g'], [-1, 1, 'g'], [0, 1, 'g'], [1, 1, 'g'], [-2, 0, 'g'], [1, 0, 'g']],
};
// Como cada expressão altera o rosto
export const EXPRESSIONS = {
  neutro:   {},
  feliz:    { boca: (b) => (['presas', 'caninos', 'gato', 'dentes', 'lingua'].includes(b) ? b : 'sorriso'), olhos: 'semBaixo' },
  triste:   { boca: () => 'triste', olhos: 'tristes', brow: (c) => (c >= 2 ? 1 : 0) },
  raiva:    { boca: (b) => (b === 'presas' ? 'presas' : 'bravo'), olhos: 'bravos', brow: (c) => (c >= 2 ? -1 : 0) },
  rindo:    { boca: () => 'risada', eyesOverride: 'feliz', brow: () => 1 },
  surpreso: { boca: () => 'oh', brow: () => 1 },
  // palpebra: quanto o olho fica fechado parado (1 = meio fechado); corar: rubor forte
  babando:  { boca: () => 'baba', brow: () => 1, flush: true },
  malicia:  { boca: () => 'sorrisoBaba', lid: 1, brow: (c) => (c >= 2 ? -1 : 0), flush: true },
  tedio:    { boca: () => 'pequena', lid: 1 },
  loucura:  { boca: () => 'gritoBaba', eyesOverride: 'arregalado', brow: () => 1, flush: true },
};
// ---------------- vida no rosto: piscar, fala e detalhes ----------------
/** Formas da boca durante a fala (além de 'fechada', que é a boca da config/expressão). */
export const MOUTH_SHAPES = ['fechada', 'entreaberta', 'aberta', 'o'];
const SPEECH = {
  // [x, y, tipo]; 'S' = lábio superior (vira dente em bocas de dentes)
  entreaberta: [[-1, 2, 'S'], [0, 2, 'S'], [-1, 1, 'e'], [0, 1, 'e']],
  aberta:      [[-1, 2, 'S'], [0, 2, 'S'], [-1, 1, 'e'], [0, 1, 'e'], [-1, 0, 'l'], [0, 0, 'l']],
  o:           [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'e'], [0, 1, 'e'], [-1, 0, 'm'], [0, 0, 'm']],
};
export const SCARS = ['nenhuma', 'olho', 'bochecha', 'queixo'];
export const FACE_PAINTS = ['nenhuma', 'tribal', 'faixa', 'pontos', 'riscas'];

/** Nome do estilo de olho efetivo (a expressão 'rindo' troca os olhos). */
export const eyeStyle = (cfg) => ((EXPRESSIONS[cfg.expressao] || EXPRESSIONS.neutro).eyesOverride || cfg.olhos);
/** Normaliza o estado: piscar 0|1|2 (olhos que já são fechados ignoram) e boca em MOUTH_SHAPES. */
export function normalizeState(cfg, state = {}) {
  let blink = Math.max(0, Math.min(2, Math.round(Number(state.blink) || 0)));
  if (eyeStyle(cfg) === 'feliz') blink = 0;
  const boca = MOUTH_SHAPES.includes(state.boca) ? state.boca : 'fechada';
  return { blink, boca };
}

// Aplica a pálpebra às linhas do olho. Devolve [{ i, linha }] (i = deslocamento abaixo do topo) e o i do "topo" visível.
function lid(rows, blink) {
  const n = rows.length;
  const all = rows.map((linha, i) => ({ i, linha }));
  if (!blink) return { rows: all, top: 0 };
  if (blink === 1) {                       // meio fechado: some a metade de cima e a primeira linha restante vira cílio
    const cut = n >= 3 ? Math.floor(n / 2) : n - 1;
    const rows = all.slice(cut).map((r) => ({ i: r.i, linha: r.linha.slice() }));
    if (n >= 3) rows[0].linha = rows[0].linha.map((ch) => (ch === '.' ? '.' : 'L'));
    return { rows, top: cut };
  }
  // fechado: uma linha de cílios na altura do "chão" do olho
  let a = 99, b = -1;
  for (const l of rows) l.forEach((ch, j) => { if (ch !== '.') { a = Math.min(a, j); b = Math.max(b, j); } });
  if (b - a < 2) { a = Math.max(0, a - 1); b = Math.min(3, b + 1); }
  const i = n >= 3 ? n - 2 : n - 1;
  const linha = Array.from({ length: 4 }, (_, j) => (j >= a && j <= b ? 'L' : '.'));
  return { rows: [{ i, linha }], top: i };
}

/**
 * Monta o mapa "x,y" → cor do rosto (pixels pintados na frente plana, grade 16×16, rosto em x -8..7).
 * @param {object} cfg configuração normalizada
 * @param {{ blink?: 0|1|2, boca?: 'fechada'|'entreaberta'|'aberta'|'o' }} [state] vida do rosto; vazio = rosto parado
 */
export function buildFace(cfg, state = {}) {
  const { blink, boca: mouthShape } = normalizeState(cfg, state);
  const r = new Map(), pele = color(cfg.pele), iris = color(cfg.corOlhos), hairCol = color(cfg.corCabelo);
  const ex = EXPRESSIONS[cfg.expressao] || EXPRESSIONS.neutro;
  const palette = (c) => ({
    L: [0.025, 0.012, 0.008], H: [1, 1, 1], S: [0.88, 0.89, 0.92], P: [0.01, 0.01, 0.01],
    D: darken(c, 0.45), M: c, G: mix(c, 'FFFFFF', 0.45), b: darken(pele, 0.62),
  });
  // corOlhos2 (opcional): heterocromia, pinta o olho esquerdo (x >= 0)
  const pal = palette(iris), palL = cfg.corOlhos2 ? palette(color(cfg.corOlhos2)) : pal;
  const o = EYES[ex.eyesOverride || cfg.olhos] || EYES.anime;
  let rows = o.l.map(l => [...l]);
  if (rows.length >= 3) {
    if (ex.olhos === 'semBaixo') rows = rows.slice(0, -1);
    if (ex.olhos === 'bravos') { rows[0][2] = '.'; rows[0][3] = '.'; rows[1][2] = 'L'; rows[1][3] = 'L'; }
    if (ex.olhos === 'tristes') { rows[0][0] = '.'; rows[0][1] = '.'; rows[1][0] = 'L'; rows[1][1] = 'L'; }
  }
  const olhos = new Set();                   // células ocupadas pelos olhos (detalhes não pintam por cima)
  const lids = lid(rows, Math.max(blink, ex.lid || 0));
  for (const { i, linha } of lids.rows) linha.forEach((ch, j) => {
    if (ch === '.') return;
    const y = o.y - i;
    r.set((-6 + j) + ',' + y, pal[ch]); r.set((5 - j) + ',' + y, palL[ch]);
    olhos.add((-6 + j) + ',' + y); olhos.add((5 - j) + ',' + y);
  });
  if (o.lash && ex.olhos !== 'bravos' && ex.olhos !== 'tristes') {
    const yc = o.y - lids.top;
    for (const x of [-7, 6]) { r.set(x + ',' + yc, pal.L); r.set(x + ',' + (yc + 1), pal.L); olhos.add(x + ',' + yc); olhos.add(x + ',' + (yc + 1)); }
  }
  const brow = darken(mix(hairCol, [0.05, 0.03, 0.02], 0.4), 0.9);
  const browBase = o.y >= 8 ? 10 : 9;
  for (const [c, dy] of BROWS[cfg.sobrancelha] || BROWS.fina) {
    const y = browBase + dy + (ex.brow ? ex.brow(c) : 0);
    r.set((-6 + c) + ',' + y, brow); r.set((5 - c) + ',' + y, brow);
  }
  // sardas (sob o rubor): pontinhos nas bochechas, levemente assimétricos
  const free = (x, y) => !olhos.has(x + ',' + y);
  const dab = (list, c) => { for (const [x, y] of list) if (free(x, y)) r.set(x + ',' + y, c); };
  if (cfg.sardas) dab([[-7, 3], [-6, 4], [-4, 3], [-5, 2], [-3, 4], [6, 3], [4, 4], [3, 3], [5, 2], [2, 2]], mix(pele, '8A4B2A', 0.5));
  if (cfg.rubor || cfg.expressao === 'rindo') for (const x of [-6, -5, 4, 5]) r.set(x + ',3', mix(pele, 'E8737A', 0.45));
  if (ex.flush) dab([[-7, 3], [-6, 3], [-5, 3], [-4, 3], [3, 3], [4, 3], [5, 3], [6, 3], [-6, 2], [-5, 2], [4, 2], [5, 2]], mix(pele, 'E8606A', 0.62));
  // pintura facial (sobre as bochechas, nunca sobre os olhos)
  const paint = color(cfg.corPintura || 'B53A2E');
  const n = rows.length, bottom = o.y - n + 1;
  const mirror = (l) => l.flatMap(([x, y]) => [[x, y], [-1 - x, y]]);
  switch (cfg.pinturaFacial) {
    case 'tribal': dab(mirror([[-7, 4], [-6, 4], [-5, 4], [-7, 2], [-6, 2], [-5, 2]]), paint); break;
    case 'faixa': {
      const m = o.y - Math.floor((n - 1) / 2);
      for (const y of [m + 1, m, m - 1]) for (let x = -8; x < 8; x++) if (free(x, y)) r.set(x + ',' + y, paint);
      break;
    }
    case 'pontos': dab(mirror([[-7, 4], [-6, 2], [-4, 2]]).concat([[-1, 12], [0, 12]]), paint); break;
    case 'riscas': dab(mirror([[-6, bottom - 1], [-6, bottom - 2], [-6, bottom - 3], [-4, bottom - 1], [-4, bottom - 2]]).filter(([, y]) => y >= 1), paint); break;
  }
  // cicatriz
  const scarKind = cfg.cicatriz === true ? 'olho' : cfg.cicatriz;
  const scarColor = darken(mix(pele, 'B03A3A', 0.55), 0.9);
  if (scarKind === 'olho') for (const [x, y] of [[4, o.y + 1], [4, o.y], [3, o.y - 1], [3, o.y - 2], [2, o.y - 3]]) r.set(x + ',' + y, scarColor);
  else if (scarKind === 'bochecha') dab([[-7, 4], [-6, 3], [-5, 2], [-4, 1]], scarColor);
  else if (scarKind === 'queixo') dab([[3, 2], [3, 1], [3, 0]], scarColor);
  // boca (por último: nunca é coberta por detalhes)
  const bc = { m: darken(mix(pele, 'A0403C', 0.6), 0.9), e: [0.12, 0.02, 0.02], l: color('D9666E'), d: [0.95, 0.95, 0.92], g: [0.05, 0.035, 0.05] };
  const mouthName = ex.boca ? ex.boca(cfg.boca) : cfg.boca;
  const base = MOUTHS[mouthName] || MOUTHS.pequena;
  if (mouthShape === 'fechada') { for (const [x, y, t] of base) r.set(x + ',' + y, bc[t]); }
  else {
    // mantém os cantos/presas da boca atual (fora das 2 colunas centrais) e abre o meio
    for (const [x, y, t] of base) if (x < -1 || x > 0) r.set(x + ',' + y, bc[t]);
    const upperLip = ['dentes', 'risada'].includes(mouthName) ? 'd' : 'm';
    for (const [x, y, t] of SPEECH[mouthShape]) r.set(x + ',' + y, bc[t === 'S' ? upperLip : t]);
  }
  return r;
}

/**
 * Cache das geometrias da cabeça por estado (piscar × boca) para uma configuração fixa.
 * Trocar `malha.geometry = cache.obter(estado)` não aloca nada depois que a geometria existe.
 * @param {object} cfg configuração normalizada (copiada: mudou a expressão/olhos? crie outro cache)
 * @param {THREE.ColorRepresentation|number[]} pele cor da pele do contexto (o mesmo que geometriaCabeca recebe)
 * @param {number} [bake]
 */
export function faceGeometries(cfg, pele, bake = 0) {
  const c = { ...cfg };
  /** @type {Map<string, THREE.BufferGeometry>} */
  const map = new Map();
  const cache = {
    /** Geometria do estado (criada na primeira vez). */
    get(state = {}) {
      const e = normalizeState(c, state), k = e.blink + '|' + e.boca;
      let g = map.get(k);
      if (!g) { g = headGeometry(buildFace(c, e), pele, bake); map.set(k, g); }
      return g;
    },
    /** Gera já todas as combinações (piscar × boca) para não haver pausa depois. */
    prepare() { for (const blink of [0, 1, 2]) for (const boca of MOUTH_SHAPES) cache.get({ blink, boca }); return cache; },
    /** Quantas geometrias existem agora. */
    get size() { return map.size; },
    /** Libera todas as geometrias (GPU). */
    dispose() { for (const g of map.values()) g.dispose(); map.clear(); },
  };
  return cache;
}
