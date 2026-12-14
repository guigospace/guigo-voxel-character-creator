// rosto.js — cabeça (prisma octogonal liso, frente plana) e rosto em pixel art pintado na frente.
import * as THREE from 'three';
import { cor, misturar, escurecer, hash } from 'guigo-voxel-engine';
import { S } from './comum.js';

// ======================================================================================
// CABEÇA — prisma octogonal (frente plana com rosto em pixels, chanfro de 3 nas 4 quinas)
// coordenadas locais: x -8..8, y 0..16 (queixo→topo), z -7..7 (frente = +7)
// ======================================================================================
export const HW = 8, HC = 8, CH = 3, HZ = 7;
export const naCabeca = (X, Y) => Math.abs(X) <= HW && Math.abs(Y - HC) <= HW && Math.abs(X) + Math.abs(Y - HC) <= 2 * HW - CH + 1e-9;
export const celulaNaCabeca = (x, y, z) => z >= -HZ && z < HZ && naCabeca(x + 0.5, y + 0.5);

export function geometriaCabeca(rosto, pele, assar) {
  const P = [], N = [], C = [], I = [];
  const quad = (pts, n, c, f = 1) => {
    const [a, b, d] = pts;
    const cr = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) pts = pts.slice().reverse();
    const base = P.length / 3;
    for (const p of pts) { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(c[0] * f, c[1] * f, c[2] * f); }
    if (pts.length === 4) I.push(base, base + 1, base + 2, base, base + 2, base + 3); else I.push(base, base + 1, base + 2);
  };
  const tom = (y) => y < 2 ? escurecer(pele, 0.93) : pele;
  const nz = (x, y, z) => assar ? 1 + (hash(x, y, z, 11) * 2 - 1) * assar : 1;
  // frente e trás
  for (const lado of [1, -1]) {
    const z = lado * HZ;
    for (let y = 0; y < 16; y++) {
      let x = -8;
      while (x < 8) {
        const cs = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const ins = cs.map(([a, b]) => naCabeca(a, b));
        const n = ins.filter(Boolean).length;
        if (n < 3) { x++; continue; }
        const c = (lado > 0 && rosto.get(x + ',' + y)) || tom(y);
        if (n === 3) { quad(cs.filter((_, i) => ins[i]).map(([a, b]) => [a, b, z]), [0, 0, lado], c, nz(x, y, lado)); x++; continue; }
        let w = 1;
        if (!assar) while (x + w < 8) {
          const c2 = (lado > 0 && rosto.get((x + w) + ',' + y)) || tom(y);
          const ok = [[x + w + 1, y], [x + w + 1, y + 1]].every(([a, b]) => naCabeca(a, b));
          if (c2 !== c || !ok) break; w++;
        }
        quad([[x, y, z], [x + w, y, z], [x + w, y + 1, z], [x, y + 1, z]], [0, 0, lado], c, nz(x, y, lado));
        x += w;
      }
    }
  }
  // laterais, topo, base (inteiros; com 'assar', célula a célula)
  const passo = assar ? 1 : 14;
  for (let z = -HZ; z < HZ; z += passo) {
    const z2 = Math.min(HZ, z + passo);
    for (let y = HC - (HW - CH); y < HC + (HW - CH); y += assar ? 1 : 10) {
      const y2 = assar ? y + 1 : HC + (HW - CH);
      quad([[HW, y, z], [HW, y2, z], [HW, y2, z2], [HW, y, z2]], [1, 0, 0], tom(y), nz(8, y, z));
      quad([[-HW, y, z], [-HW, y2, z], [-HW, y2, z2], [-HW, y, z2]], [-1, 0, 0], tom(y), nz(-9, y, z));
    }
    for (let x = -(HW - CH); x < HW - CH; x += assar ? 1 : 10) {
      const x2 = assar ? x + 1 : HW - CH;
      quad([[x, 16, z], [x2, 16, z], [x2, 16, z2], [x, 16, z2]], [0, 1, 0], pele, nz(x, 16, z));
      quad([[x, 0, z], [x2, 0, z], [x2, 0, z2], [x, 0, z2]], [0, -1, 0], tom(0), nz(x, -1, z));
    }
  }
  // chanfros
  const k = Math.SQRT1_2;
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const n = [sx * k, sy * k, 0];
    const p0 = [sx * HW, HC + sy * (HW - CH)], p1 = [sx * (HW - CH), HC + sy * HW];
    const seg = assar ? CH : 1;
    for (let i = 0; i < seg; i++) {
      const a = [p0[0] + (p1[0] - p0[0]) * i / seg, p0[1] + (p1[1] - p0[1]) * i / seg];
      const b = [p0[0] + (p1[0] - p0[0]) * (i + 1) / seg, p0[1] + (p1[1] - p0[1]) * (i + 1) / seg];
      for (let z = -HZ; z < HZ; z += passo) {
        const z2 = Math.min(HZ, z + passo);
        quad([[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z2], [a[0], a[1], z2]], n, sy < 0 ? tom(0) : pele, nz(Math.round(a[0]), Math.round(a[1]), z));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.addGroup(0, I.length, 0);
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.tamanho = S;
  return g;
}

// ---------------- rosto ----------------
export const OLHOS = {
  //        linhas de cima para baixo; colunas de fora (x=-6) para dentro (x=-3) no olho direito
  neutro:    { y: 7, l: ['LLLL', 'SHDS', 'SDMS'] },
  simples:   { y: 7, l: ['.HD.', '.DD.'] },
  amendoado: { y: 7, l: ['.LLL', 'LSDH', '.SDM'] },
  pontinho:  { y: 6, l: ['..D.', '..D.'] },
  anime:     { y: 8, l: ['LLLL', 'LHDD', 'SDMD', 'SMGM', '.bb.'], cilio: true },
  redondo:   { y: 8, l: ['.LL.', 'LHMD', 'LMGD', 'LDDL', '.LL.'] },
  felino:    { y: 8, l: ['LLLL', 'GGPG', 'MGPG', 'MMPM', '.LL.'], cilio: true },
  feliz:     { y: 7, l: ['.LL.', 'L..L'] },
  sereno:    { y: 7, l: ['LLLL', 'SDMD', 'SMGM', '.bb.'] },
};
// sobrancelhas: [coluna (0 = fora … 3 = dentro), linha acima da base]
export const SOBRANCELHAS = {
  fina: [[1, 0], [2, 0]], reta: [[0, 0], [1, 0], [2, 0], [3, 0]],
  grossa: [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1]],
  arqueada: [[0, 0], [1, 1], [2, 1], [3, 0]], curta: [[2, 0], [3, 0]], nenhuma: [],
};
export const BOCAS = {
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
};
// Como cada expressão altera o rosto
export const EXPRESSOES = {
  neutro:   {},
  feliz:    { boca: (b) => (['presas', 'caninos', 'gato', 'dentes', 'lingua'].includes(b) ? b : 'sorriso'), olhos: 'semBaixo' },
  triste:   { boca: () => 'triste', olhos: 'tristes', sob: (c) => (c >= 2 ? 1 : 0) },
  raiva:    { boca: (b) => (b === 'presas' ? 'presas' : 'bravo'), olhos: 'bravos', sob: (c) => (c >= 2 ? -1 : 0) },
  rindo:    { boca: () => 'risada', trocaOlhos: 'feliz', sob: () => 1 },
  surpreso: { boca: () => 'oh', sob: () => 1 },
};
export function montarRosto(cfg) {
  const r = new Map(), pele = cor(cfg.pele), iris = cor(cfg.corOlhos), cab = cor(cfg.corCabelo);
  const ex = EXPRESSOES[cfg.expressao] || EXPRESSOES.neutro;
  const pal = {
    L: [0.025, 0.012, 0.008], H: [1, 1, 1], S: [0.88, 0.89, 0.92], P: [0.01, 0.01, 0.01],
    D: escurecer(iris, 0.45), M: iris, G: misturar(iris, 'FFFFFF', 0.45), b: escurecer(pele, 0.62),
  };
  const o = OLHOS[ex.trocaOlhos || cfg.olhos] || OLHOS.anime;
  let linhas = o.l.map(l => [...l]);
  if (linhas.length >= 3) {
    if (ex.olhos === 'semBaixo') linhas = linhas.slice(0, -1);
    if (ex.olhos === 'bravos') { linhas[0][2] = '.'; linhas[0][3] = '.'; linhas[1][2] = 'L'; linhas[1][3] = 'L'; }
    if (ex.olhos === 'tristes') { linhas[0][0] = '.'; linhas[0][1] = '.'; linhas[1][0] = 'L'; linhas[1][1] = 'L'; }
  }
  linhas.forEach((linha, i) => linha.forEach((ch, j) => {
    if (ch === '.') return;
    const y = o.y - i;
    r.set((-6 + j) + ',' + y, pal[ch]); r.set((5 - j) + ',' + y, pal[ch]);
  }));
  if (o.cilio && ex.olhos !== 'bravos' && ex.olhos !== 'tristes') for (const x of [-7, 6]) { r.set(x + ',' + o.y, pal.L); r.set(x + ',' + (o.y + 1), pal.L); }
  const sob = escurecer(misturar(cab, [0.05, 0.03, 0.02], 0.4), 0.9);
  const baseSob = o.y >= 8 ? 10 : 9;
  for (const [c, dy] of SOBRANCELHAS[cfg.sobrancelha] || SOBRANCELHAS.fina) {
    const y = baseSob + dy + (ex.sob ? ex.sob(c) : 0);
    r.set((-6 + c) + ',' + y, sob); r.set((5 - c) + ',' + y, sob);
  }
  if (cfg.rubor || cfg.expressao === 'rindo') for (const x of [-6, -5, 4, 5]) r.set(x + ',3', misturar(pele, 'E8737A', 0.45));
  const bc = { m: escurecer(misturar(pele, 'A0403C', 0.6), 0.9), e: [0.12, 0.02, 0.02], l: cor('D9666E'), d: [0.95, 0.95, 0.92] };
  const boca = ex.boca ? ex.boca(cfg.boca) : cfg.boca;
  for (const [x, y, t] of BOCAS[boca] || BOCAS.pequena) r.set(x + ',' + y, bc[t]);
  return r;
}
