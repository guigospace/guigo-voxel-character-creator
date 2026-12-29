// parts/extraHead.js — peças extras da cabeça: 20 cabelos, 10 chapéus e os acessórios (cabeça, asas, rabos, capas, corpo).
//
// Mesma regra de parts/detail.js: um destaque por região e poucos tons em blocos grandes (o motor junta as faces da
// mesma cor). Nenhuma entra nos sorteios antigos (sem `random`): as sementes já usadas dão o mesmo personagem.
// builtin.js registra a lista EXTRA_PARTS, que extraFace.js, extraClothes.js e animalHeads.js também preenchem.
import { color, mix, darken, hash, noise, insidePolygon } from 'guigo-voxel-engine';
import { touchesHead, headSdf, trim, inBangs } from '../head.js';
import { cellInHead, HZ } from '../face.js';
import { dtMidTone, dtLock, dtShell, dtBangs, dtFrontLocks, dtBow, dtLight, DT_BANGS } from './detail.js';

/** @type {Array<[string, any]>} [encaixe, definição], na ordem dos menus */
export const EXTRA_PARTS = [];
export const exAdd = (slot, def) => { EXTRA_PARTS.push([slot, def]); };
const EX_GOLD = 'D9AE3C', EX_WHITE = 'F4F0E8', EX_LEATHER = '7A4E28';

// ======================================================================================
// CABELOS
// ======================================================================================
const xhSide = (x) => x <= -9 || x >= 8;
/** tier: 'detailed' = leve; 'player' = mais volume. `d` recebe (H, tone, paint, ctx). */
const xhAdd = (id, name, tier, d) => exAdd('hair', { id, name, tier, draw(c) {
  const tone = dtMidTone(c.cfg);
  d(c.voxels, tone, (x, y, z) => tone(dtLock(x, z), y), c);
} });
const xhBangs = (H, tone, locks, layer) => dtBangs(H, (x, y, z, i) => tone(i, y), locks, layer);
/** Couro cabeludo raspado: a cor da pele puxada para a do cabelo. */
const xhStubble = (c) => mix(c.skin, color(c.cfg.hairColor), 0.55);
const XH_SWEPT = [[-8, 2, 11], [-6, 2, 12], [-4, 2, 11], [-2, 2, 10], [0, 2, 9], [2, 2, 8], [4, 2, 7], [6, 2, 5]];
const XH_CAP = (x, y, z) => y >= 13 || (z <= 0 && y >= 1) || (xhSide(x) && y >= 3 && z <= 6);

xhAdd('pixie', 'Curtinho assimétrico', 'detailed', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 13 || (z <= 0 && y >= 3) || (xhSide(x) && y >= 6 && z <= 5));
  xhBangs(H, tone, XH_SWEPT);
  H.box(-3, 17, -5, 1, 19, -1, (x, y) => tone(3, y)); H.box(-4, 18, -7, -1, 20, -4, (x, y) => tone(4, y));      // redemoinho
});
xhAdd('undercut', 'Topete raspado dos lados', 'detailed', (H, tone, p, c) => {
  const st = xhStubble(c);
  dtShell(H, () => st, (x, y, z) => (z <= 0 && y >= 4) || (xhSide(x) && y >= 7 && z <= 5), 0);
  for (let i = 0; i < 5; i++) {   // cinco mechas largas, da testa para trás
    const x0 = -8 + i * 3 + (i > 2 ? 1 : 0), h = [18, 20, 21, 20, 18][i];
    H.box(x0, 13, -6, x0 + 3, h - 1, HZ + 1, (x, y) => tone(i, y)); H.box(x0, 15, 1, x0 + 3, h + 1, HZ + 2, (x, y) => tone(i, y + 3));
  }
});
xhAdd('slickedBack', 'Penteado para trás', 'detailed', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 14 || (z <= 0 && y >= 1) || (xhSide(x) && y >= 6 && z <= 5));
  for (let i = 0; i < 6; i++) { const x0 = -9 + i * 3; H.box(x0, 15 - (i === 0 || i === 5 ? 1 : 0), -6, x0 + 3, 18 + (i & 1), HZ + (i === 0 || i === 5 ? 0 : 1), (x, y) => tone(i, y)); H.box(x0, -1, -11 - (i & 1), x0 + 3, 4, -HZ, (x, y) => tone(i, y - 3)); }
});
xhAdd('bowlCut', 'Cuia', 'detailed', (H, tone, p, c) => {
  const st = xhStubble(c);
  dtShell(H, () => st, (x, y, z) => (z <= 0 && y >= 2) || (xhSide(x) && y >= 4 && z <= 3), 0);
  dtShell(H, p, (x, y, z) => y >= 8 && (z <= 6 || y >= 14));
  H.box(-9, 8, HZ, 9, 17, HZ + 2, (x, y) => tone(Math.floor((x + 40) / 3), y));
});
xhAdd('afro', 'Black power', 'detailed', (H, tone) => {
  H.ellipsoid(0, 12, -1, 13, 11.5, 12, (x, y, z) => {
    if (cellInHead(x, y, z) || (z >= 5 && y <= 12 && Math.abs(x + 0.5) <= 7.5) || (y < 3 && z > -3)) return null;
    return tone((x >> 2) + (z >> 2), y + 2);
  }, false, (x, y, z) => (noise(x, y, z, 3, 9) - 0.5) * 0.16);
});
xhAdd('dreadlocks', 'Dreads', 'player', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  const bead = color(c.cfg.topColor2);
  for (let i = 0; i < 9; i++) {   // atrás
    const x0 = -13 + i * 3, end = -9 - Math.floor(hash(i, 8) * 5) + (i === 0 || i === 8 ? 4 : 0), z = -HZ - 3 - (i & 1);
    H.box(x0, end, z, x0 + 2, i === 0 || i === 8 ? 8 : 13, z + 2, (x, y) => ((y - end) % 5 === 4 ? darken(tone(i, y), 0.8) : tone(i, y)));
    if (i % 3 === 1) H.box(x0, end + 2, z, x0 + 2, end + 4, z + 2, bead);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = 4 - k * 4, x0 = s < 0 ? -11 : 9; H.box(x0, k ? 1 : 0, z, x0 + 2, 14, z + 2, (x, y) => ((y + k) % 5 === 4 ? darken(tone(k, y), 0.8) : tone(k, y))); }
  xhBangs(H, tone, [[-8, 2, 6], [-5, 2, 11], [-2, 2, 12], [1, 2, 11], [4, 2, 12], [6, 2, 6]]);
});
xhAdd('cornrows', 'Tranças nagô', 'detailed', (H, tone, p, c) => {
  const st = xhStubble(c), row = (x) => ((x + 42) % 3 === 0 ? -1 : Math.floor((x + 42) / 3));
  dtShell(H, (x, y, z) => (row(x) < 0 ? st : tone(row(x), y)), (x, y, z) => y >= 14 || (z <= 0 && y >= 1) || (xhSide(x) && y >= 6 && z <= 4), 0);
  for (let i = 0; i < 5; i++) { const x0 = -7 + i * 3; H.box(x0, -8 - (i & 1) * 2, -HZ - 3, x0 + 2, 5, -HZ - 1, (x, y) => (y & 2 ? tone(i, y) : darken(tone(i, y), 0.8))); }
  H.box(-7, 14, HZ, 7, 16, HZ + 1, (x, y) => (row(x) < 0 ? st : tone(row(x), y)));
});
xhAdd('twinBraids', 'Duas tranças', 'detailed', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  for (const s of [-1, 1]) {
    for (let y = -13; y < 6; y++) { const k = Math.floor((y + 40) / 3), o = k & 1, x0 = s < 0 ? -9 + o : 5 + o; H.box(x0, y, -HZ - 5, x0 + 3, y + 1, -HZ - 2, (x, yy) => darken(tone(2 + o, yy), (y + 40) % 3 === 0 ? 0.78 : 1)); }
    const x0 = s < 0 ? -9 : 5; H.box(x0, -15, -HZ - 5, x0 + 4, -13, -HZ - 2, color(c.cfg.topColor2)); H.box(x0 + 1, -18, -HZ - 4, x0 + 3, -15, -HZ - 3, (x, y) => tone(4, y));
  }
  xhBangs(H, tone, [[-8, 2, 5], [-6, 2, 9], [-4, 2, 11], [-2, 2, 13], [0, 2, 13], [2, 2, 11], [4, 2, 9], [6, 2, 5]]);
});
xhAdd('spaceBuns', 'Dois coques', 'detailed', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  for (const s of [-1, 1]) {
    H.ellipsoid(s * 7.5, 18.5, -2, 4.4, 4.2, 4.4, (x, y, z) => tone((y + 40) >> 1, y - 3));
    H.ellipsoid(s * 7, 15.6, -2, 3.6, 1, 3.6, color(c.cfg.topColor2));
  }
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), 1, false);
  xhBangs(H, tone, DT_BANGS);
});
xhAdd('sidePonytail', 'Rabo de lado', 'detailed', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  H.box(9, 9, -7, 12, 13, -3, color(c.cfg.topColor2));
  const seg = [[11, 14, 6, 13, -8, -3], [11, 15, 0, 6, -11, -6], [9, 13, -7, 0, -14, -9], [9, 12, -12, -7, -13, -10]];
  for (const [x0, x1, y0, y1, z0, z1] of seg) H.box(x0, y0, z0, x1, y1, z1, (x, y) => tone(x >> 1, y));
  xhBangs(H, tone, XH_SWEPT);
});
xhAdd('highPonytail', 'Rabo alto longo', 'player', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  H.box(-3, 17, -8, 3, 20, -3, (x, y) => (y === 17 ? darken(color(c.cfg.topColor2), 0.75) : color(c.cfg.topColor2)));
  const lock = (pts, a, b, i) => H.curve(pts, a, b, (x, y) => tone(i + (x >> 1), y));
  lock([[0, 19, -6], [0, 23, -9], [0, 21, -14], [0, 12, -16], [0, 0, -16], [0, -10, -14]], 2.8, 2.6, 3);
  lock([[-2, 10, -16], [-4, 0, -16], [-5, -8, -15], [-7, -13, -16]], 2.2, 0.6, 5);
  lock([[2, 10, -16], [4, 0, -16], [4, -10, -15], [6, -16, -16]], 2.2, 0.6, 8);
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), 0, false);
  xhBangs(H, tone, DT_BANGS);
});
xhAdd('hime', 'Hime (corte reto)', 'player', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 13 || (z <= 0 && y >= 0) || (xhSide(x) && y >= 2 && z <= 6));
  for (let i = 0; i < 7; i++) { const x0 = -10 + i * 3 - (i > 3 ? 1 : 0); H.box(x0, -14, -HZ - 3, x0 + 3, 13, -HZ - 1, (x, y) => tone(i & 1, y)); }
  for (const s of [-1, 1]) { const x0 = s < 0 ? -10 : 8; H.box(x0, 2, 3, x0 + 2, 14, HZ + 2, (x, y) => tone(s + 1, y)); }   // laterais retas na altura do queixo
  H.box(-8, 9, HZ, 8, 17, HZ + 2, (x, y) => tone(Math.floor((x + 40) / 4) & 1, y));
});
xhAdd('wavyBob', 'Chanel ondulado', 'detailed', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 13 || (z <= 0 && y >= 1) || (xhSide(x) && y >= 2 && z <= 6));
  for (const [y0, y1, g] of [[9, 12, 1], [6, 9, 2], [3, 6, 1], [1, 3, 2]]) {   // ondas em degraus, em volta da cabeça
    for (const s of [-1, 1]) H.box(s < 0 ? -9 - g : 8, y0, -8, s < 0 ? -8 : 9 + g, y1, y0 < 3 ? 1 : 6, (x, y, z) => tone(Math.floor((z + 42) / 4), y));
    H.box(-9, y0, -8 - g, 9, y1, -7, (x, y) => tone(Math.floor((x + 42) / 4), y));
  }
  xhBangs(H, tone, [[-8, 2, 5], [-6, 2, 8], [-4, 2, 10], [-2, 3, 12], [1, 3, 13], [4, 2, 11], [6, 2, 6]]);
});
xhAdd('shag', 'Repicado', 'detailed', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 12 || (z <= 0 && y >= 0) || (xhSide(x) && y >= 4 && z <= 5));
  // pontas que saem da cabeça em dois andares
  for (const [y, g, n] of [[8, 2, 0], [1, 2, 1]]) {
    for (let i = 0; i < 6; i++) { const x0 = -9 + i * 3; H.box(x0 + (n ? 1 : 0), y, -9 - g, x0 + 2 + (n ? 1 : 0), y + 4, -8, (x, yy) => tone(i, yy)); H.box(x0 + (n ? 1 : 0), y - 2, -10 - g, x0 + 1 + (n ? 1 : 0), y + 1, -9, (x, yy) => tone(i, yy - 3)); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = -6 + k * 4 + n, b = (a0, a1, y0, y1) => H.box(s < 0 ? -a1 : a0, y0, z, s < 0 ? -a0 : a1, y1, z + 2, (x, yy) => tone(k + 3, yy)); if (n && k === 2) continue; b(9, 9 + g, y + 1, y + 4); b(10, 10 + g, y, y + 2); }
  }
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), 1, false);
  xhBangs(H, tone, DT_BANGS);
});
xhAdd('topknot', 'Coque samurai', 'detailed', (H, tone, p, c) => {
  dtShell(H, p, (x, y, z) => y >= 14 || (z <= 0 && y >= 2) || (xhSide(x) && y >= 7 && z <= 5), 0);
  H.box(-7, 14, HZ, 7, 16, HZ + 1, (x, y) => tone(Math.floor((x + 40) / 3), y));
  H.box(-2, 16, -6, 2, 19, -2, color(c.cfg.topColor2));
  H.ellipsoid(0, 21, -4.5, 3.4, 3, 3.6, (x, y) => tone(y >> 1, y - 4));
});
xhAdd('sideShave', 'Raspado de um lado', 'player', (H, tone, p, c) => {
  const st = xhStubble(c);
  dtShell(H, () => st, (x, y, z) => x <= -4 && ((z <= 0 && y >= 3) || (x <= -9 && y >= 6 && z <= 5) || y >= 14), 0);
  dtShell(H, p, (x, y, z) => x > -5 && (y >= 13 || (z <= 0 && y >= 0) || (x >= 8 && y >= 2 && z <= 6)));
  for (let i = 0; i < 5; i++) { const x0 = -4 + i * 3; H.box(x0, -5 - i, -HZ - 3 - (i & 1), x0 + 3, 13, -HZ - 1, (x, y) => tone(i, y)); }
  for (let y = -3; y < 15; y++) H.box(8, y, y < 1 ? 5 : 2, 11 - (y < 0 ? 1 : 0), y + 1, HZ + 2, (x, yy) => tone(x >> 1, yy));   // mecha comprida caída de um lado
  H.box(-5, 16, -6, 8, 19, HZ + 1, (x, y) => tone(Math.floor((x + 40) / 3), y));
  xhBangs(H, tone, [[-4, 2, 13], [-2, 2, 12], [0, 2, 11], [2, 2, 9], [4, 2, 7], [6, 2, 4]]);
});
xhAdd('drills', 'Cachos em espiral', 'player', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  for (const s of [-1, 1]) {
    for (let y = -6; y < 12; y++) {   // cada cacho é um cone com faixas que giram
      const r = 1.2 + (y + 6) * 0.15, cx = s * 12.5, cz = -6;
      for (let x = Math.floor(cx - 5); x < cx + 5; x++) for (let z = -11; z < 0; z++) {
        const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
        if (Math.hypot(dx, dz) > r) continue;
        const a = Math.floor((Math.atan2(dz, dx) / (2 * Math.PI)) * 6 + y + 60) % 6;
        H.set(x, y, z, a < 2 ? darken(tone(2, y), 0.72) : tone(2, y));
      }
    }
    dtBow2(H, s, color(c.cfg.topColor2));
  }
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), 1, false);
  xhBangs(H, tone, DT_BANGS);
});
/** Laço pequeno, de lado, no alto dos cachos. */
function dtBow2(H, s, c) {
  const x0 = s < 0 ? -13 : 9;
  H.box(x0, 11, -3, x0 + 4, 15, 0, c); H.box(x0 + 1, 12, 0, x0 + 3, 14, 1, dtLight(c, 0.2));
}
xhAdd('flame', 'Em chama', 'player', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 13 || (z <= 0 && y >= 2) || (xhSide(x) && y >= 6 && z <= 5));
  const f = (pts, r, i) => H.curve(pts, r, 0.4, (x, y) => tone(i, 40 - y * 1.6));   // as pontas de cima recebem a cor das pontas
  f([[0, 16, 1], [-1, 22, 0], [1, 28, -3]], 3.4, 0); f([[-5, 15, 1], [-7, 21, 0], [-6, 26, -2]], 3, 1); f([[5, 15, 1], [7, 21, 0], [7, 25, -3]], 3, 2);
  f([[-2, 15, -5], [-3, 21, -8], [-2, 25, -11]], 3, 3); f([[4, 14, -5], [5, 19, -9], [6, 23, -12]], 2.8, 4);
  f([[-8, 11, -2], [-12, 15, -3], [-13, 20, -4]], 2.4, 5); f([[8, 11, -2], [12, 15, -3], [13, 19, -4]], 2.4, 6);
  xhBangs(H, tone, [[-8, 1, 7], [-7, 2, 10], [-5, 2, 12], [-3, 1, 10], [-2, 2, 13], [0, 1, 10], [1, 2, 13], [3, 2, 11], [5, 1, 12], [6, 2, 8]]);
});
xhAdd('crownBraid', 'Trança em coroa', 'detailed', (H, tone, p) => {
  dtShell(H, p, (x, y, z) => y >= 13 || (z <= 0 && y >= 2) || (xhSide(x) && y >= 5 && z <= 5));
  for (let x = -12; x < 12; x++) for (let z = -11; z < 11; z++) {   // anel trançado em volta do alto da cabeça
    const d = Math.max(Math.abs(x + 0.5) - 8, Math.abs(z + 0.5) - 7), u = Math.abs(x + 0.5) > Math.abs(z + 0.5) ? z : x;
    if (d < 0 || d > 2) continue;
    const k = Math.floor((u + 40) / 3) & 1;
    for (let y = 13 + k; y < 16 + k; y++) if (!cellInHead(x, y, z)) H.set(x, y, z, k ? darken(tone(1, y), 0.82) : tone(0, y));
  }
  xhBangs(H, tone, [[-8, 2, 6], [-6, 2, 9], [-4, 2, 11], [4, 2, 11], [6, 2, 7]], 9);
});
xhAdd('messyBun', 'Coque bagunçado', 'detailed', (H, tone, p, c) => {
  dtShell(H, p, XH_CAP);
  H.box(-3, 16, -6, 3, 18, -1, color(c.cfg.topColor2));
  H.ellipsoid(0, 21, -3.5, 5, 4, 5, (x, y, z) => tone((x + 40) >> 2, y - 5), false, (x, y, z) => (noise(x, y, z, 2.5, 4) - 0.5) * 0.35);
  for (const [a, b] of [[[4, 21, -3], [9, 24, -4]], [[-4, 22, -4], [-8, 26, -6]], [[1, 23, -5], [2, 27, -9]]]) H.line(...a, ...b, 1, 0.3, (x, y) => tone(1, y - 4));
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), 1, false);
  xhBangs(H, tone, [[-8, 2, 5], [-6, 2, 10], [-4, 2, 12], [-1, 2, 10], [2, 2, 12], [4, 2, 9], [6, 2, 5]]);
});

// ======================================================================================
// CHAPÉUS (color1 = headwearColor1, color2 = headwearColor2)
// ======================================================================================
const xkAdd = (id, name, tier, d) => exAdd('headwear', { id, name, tier, draw: (c) => d(c.voxels, c.color1, c.color2, c) });
/** Faixa justa em volta da cabeça, de y0 a y1 (tampa o cabelo por baixo do chapéu). */
const xkBand = (H, y0, y1, c) => { for (let x = -11; x < 11; x++) for (let y = y0; y < y1; y++) for (let z = -11; z < 11; z++) if (!cellInHead(x, y, z) && headSdf(x, y, z, 10.2, 11, 9.4, 4) <= 0) H.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); };
/** Disco horizontal: raio, altura e cor (que pode variar com a distância). */
const xkDisc = (H, y, r, c, sz = 1) => { for (let x = -19; x < 19; x++) for (let z = -19; z < 16; z++) { const d = Math.hypot(x + 0.5, (z + 0.5) / sz); if (d <= r) H.set(x, y, z, typeof c === 'function' ? c(d, x, z) : c); } };

xkAdd('strawHat', 'Chapéu de palha', 'detailed', (H, c1, c2) => {
  trim(H, 14, inBangs);
  const st = color('E0BE74'), ring = (d) => (Math.floor(d / 2) & 1 ? st : darken(st, 0.85));
  xkDisc(H, 14, 16, ring);
  for (let y = 15; y < 21; y++) xkDisc(H, y, y < 19 ? 10 : 10.5 - (y - 18) * 2, y < 17 ? c1 : y & 1 ? st : darken(st, 0.88));
  H.box(9, 15, -2, 11, 18, 1, c2); H.box(9, 15, 1, 11, 16, 3, darken(c2, 0.8));   // laço
});
xkAdd('pirateHat', 'Chapéu de pirata', 'player', (H, c1, c2) => {
  trim(H, 14, inBangs);
  xkDisc(H, 14, 11.5, c1);
  for (let y = 15; y < 20; y++) xkDisc(H, y, 9.6 - (y - 15) * 0.6, c1);
  for (let x = -16; x < 16; x++) {   // abas dobradas para cima, na frente e atrás
    const a = Math.abs(x + 0.5), h = Math.round(9 - a * a * 0.028), z = Math.round(10 - a * a * 0.045);
    for (let y = 14; y < 14 + h; y++) for (const s of [1, -1]) { const zz = s > 0 ? z : -1 - z; H.set(x, y, zz, y === 13 + h ? c2 : c1); H.set(x, y, zz - s, y === 13 + h ? c2 : darken(c1, 0.8)); }
  }
  const w = color(EX_WHITE);   // caveira
  H.box(-3, 17, 10, 3, 21, 12, (x, y) => (y === 19 && Math.abs(x + 0.5) > 0.6 && Math.abs(x + 0.5) < 2 ? color('1A1418') : w)); H.box(-2, 16, 10, 2, 17, 12, w);
});
xkAdd('topHat', 'Cartola', 'detailed', (H, c1, c2) => {
  trim(H, 14, inBangs);
  xkDisc(H, 14, 13, (d) => (d > 11.8 ? dtLight(c1, 0.12) : c1), 0.92);
  for (let y = 15; y < 28; y++) xkDisc(H, y, 9.5 + (y > 24 ? 0.8 : 0), y < 18 ? c2 : c1);
});
xkAdd('beret', 'Boina', 'detailed', (H, c1, c2) => {
  trim(H, 14, inBangs);
  xkBand(H, 14, 16, c2);   // a fita segue o contorno arredondado da cabeça
  H.ellipsoid(2, 17, -1, 12.5, 3.2, 11, (x, y) => (y < 15 ? null : y >= 19 ? dtLight(c1, 0.12) : c1));
  H.box(2, 20, -1, 3, 22, 0, darken(c1, 0.7));   // cabinho
});
xkAdd('flowerCrown', 'Coroa de flores', 'player', (H, c1, c2) => {
  const leaf = color('4F8A45');
  const at = [];
  for (let x = -10; x < 10; x++) for (let z = -9; z < 10; z++) { const d = Math.max(Math.abs(x + 0.5) - 9, Math.abs(z + 0.5) - 8); if (d >= 0 && d < 1.1) for (const y of [13, 14]) if (!cellInHead(x, y, z)) H.set(x, y, z, leaf); }
  for (const x of [-7, -2, 3, 7]) at.push([x, 9], [x, -10]);
  for (const z of [-5, 0, 5]) at.push([-10, z], [10, z]);
  at.forEach(([x, z], i) => {
    const c = i & 1 ? c2 : mix(c1, 'FFFFFF', 0.72), y = 14, ax = Math.abs(x) >= 10;
    for (const [u, v] of [[-1, 0], [1, 0], [0, 1], [0, -1], [0, 0]]) for (const k of [0, 1]) H.set(ax ? x + (x < 0 ? -k : k) - (x > 0 ? 1 : 0) : x + u, y + v, ax ? z + u : z + (z < 0 ? -k : k), u || v ? c : color('F2D25A'));
  });
});
xkAdd('jesterHat', 'Chapéu de bobo', 'player', (H, c1, c2) => {
  trim(H, 13);
  for (let x = -10; x < 10; x++) for (let y = 13; y < 19; y++) for (let z = -10; z < 10; z++) if (!cellInHead(x, y, z) && headSdf(x, y, z, 9.6, 10.5, 9, 5) <= 0) H.set(x, y, z, x < 0 ? c1 : c2);
  const horn = (pts, c) => { H.curve(pts, 4, 1.2, c); const [x, y, z] = pts[pts.length - 1]; H.ellipsoid(x, y - 1.5, z, 1.7, 1.7, 1.7, color(EX_GOLD)); };
  horn([[-5, 17, 0], [-10, 23, 0], [-16, 21, 0], [-17, 16, 0]], c1); horn([[5, 17, 0], [10, 23, 0], [15, 21, 0], [16, 16, 0]], c2);
  horn([[0, 18, -3], [0, 25, -7], [0, 23, -14], [0, 18, -16]], darken(c1, 0.8));
});
xkAdd('kabuto', 'Elmo samurai', 'player', (H, c1, c2) => {
  trim(H, 11, inBangs);
  for (let x = -11; x < 11; x++) for (let y = 11; y < 20; y++) for (let z = -11; z < 11; z++) if (!cellInHead(x, y, z) && headSdf(x, y, z, 10, 10.4, 9.4, 5) <= 0) H.set(x, y, z, y <= 12 ? c2 : (x + 42) % 4 === 0 ? darken(c1, 0.75) : c1);
  for (let k = 0; k < 4; k++) for (let x = -13 - (k >> 1); x < 13 + (k >> 1); x++) for (let z = -12 - (k >> 1); z < 4; z++) {   // proteção da nuca, em lâminas
    const o = Math.abs(x + 0.5) > 10 + (k >> 1) || z < -10 - (k >> 1);
    if (o) for (const y of [10 - k * 2, 9 - k * 2]) if (y >= 3 && !cellInHead(x, y, z)) H.set(x, y, z, y & 1 ? darken(c1, 0.7) : c1);
  }
  for (const s of [-1, 1]) H.curve([[s * 1, 14, 10], [s * 5, 17, 10], [s * 8, 22, 9], [s * 7, 27, 8]], 1.3, 0.6, color(EX_GOLD));   // crista em meia-lua
});
xkAdd('turban', 'Turbante', 'detailed', (H, c1, c2) => {
  trim(H, 13, inBangs); xkBand(H, 13, 17, (x, y, z) => (Math.floor((y * 1.5 + x * (z < 0 ? -0.5 : 0.5) + 60) / 3) & 1 ? c1 : darken(c1, 0.84)));
  H.ellipsoid(0, 16, -1, 11.5, 6, 11, (x, y, z) => (y < 13 || cellInHead(x, y, z) ? null : Math.floor((y * 1.5 + x * (z < 0 ? -0.5 : 0.5) + 60) / 3) & 1 ? c1 : darken(c1, 0.84)));
  H.box(-2, 14, 9, 2, 18, 12, (x, y) => (y === 14 || y === 17 ? color(EX_GOLD) : c2));
  H.box(-1, 18, 9, 1, 24, 11, (x, y) => (y > 22 ? c2 : color(EX_WHITE)));
});
xkAdd('chefHat', 'Chapéu de cozinheiro', 'detailed', (H, c1) => {
  const w = color('F7F4EC');
  trim(H, 13, inBangs); xkBand(H, 13, 16, c1);
  for (let y = 16; y < 20; y++) xkDisc(H, y, 9.8, (d, x) => ((x + 42) % 4 < 2 ? w : darken(w, 0.9)));
  for (const [x, z] of [[-6, 0], [6, 0], [0, 5], [0, -6], [0, 0]]) H.ellipsoid(x, 22.5, z, 6.5, 4.2, 6.5, (a, y) => (y < 20 ? null : w));
});
xkAdd('beanie', 'Gorro de lã', 'detailed', (H, c1, c2) => {
  trim(H, 12, inBangs);
  for (let x = -11; x < 11; x++) for (let y = 12; y < 21; y++) for (let z = -11; z < 11; z++) {
    if (cellInHead(x, y, z) || headSdf(x, y, z, y < 15 ? 10.4 : 9.8, 11, y < 15 ? 9.6 : 9, 5) > 0) continue;
    H.set(x, y, z, y < 15 ? ((Math.abs(x + 0.5) > Math.abs(z + 0.5) ? z : x) & 1 ? c2 : darken(c2, 0.86)) : c1);
  }
  H.ellipsoid(0, 21.5, -1, 3, 3, 3, c2);
});

// ======================================================================================
// ACESSÓRIOS
// ======================================================================================
/** Cor própria do acessório (natural), trocada pela segunda cor dos acessórios quando ela é escolhida. */
const xaOwn = (cfg, natural) => color(cfg.accessoryColor2 || natural);
const xaHead = (id, name, tier, d, extra = {}) => exAdd('headAccessory', { id, name, tier, layer: 3, draw: d, ...extra });
/** Encosta a peça por fora do cabelo: a primeira camada livre a partir da lateral da cabeça. */
const xaOut = (H, s, y, z) => { let k = 0; while (k < 5 && H.has(s < 0 ? -9 - k : 8 + k, y, z)) k++; return k; };

xaHead('hairFlower', 'Flor no cabelo', 'detailed', ({ voxels: H, cfg }) => {
  const c = xaOwn(cfg, 'E8688A'), k = xaOut(H, 1, 11, 2), x = 8 + k;
  for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [0, 2], [0, -2], [2, 0], [-2, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) H.set(x, 11 + v, 3 + u, u || v ? c : color('F2D25A'));
  H.set(x + 1, 11, 3, color('F2D25A')); H.box(x, 8, 4, x + 1, 10, 6, color('4F8A45'));
});
xaHead('headBow', 'Laço no cabelo', 'detailed', ({ voxels: H, cfg }) => {
  let y = 16; while (y < 22 && H.has(0, y, -1)) y++;
  dtBow(H, xaOwn(cfg, 'C0392B'), y, -2, false);
});
xaHead('halo', 'Auréola', 'detailed', ({ voxels: H, cfg }) => {
  const c = xaOwn(cfg, 'F7DC7A');
  for (let x = -9; x < 9; x++) for (let z = -10; z < 8; z++) { const d = Math.hypot(x + 0.5, z + 1.5); if (d <= 8 && d >= 6) H.set(x, 23, z, c, true); }
});
xaHead('antennae', 'Antenas', 'detailed', ({ voxels: H, side: s, color1, cfg }) => {
  H.curve([[s * 3, 16, 3], [s * 4, 20, 4], [s * 7, 23, 6]], 0.7, 0.5, color1);
  H.ellipsoid(s * 7.5, 23.5, 6.5, 1.8, 1.8, 1.8, xaOwn(cfg, 'F2D25A'));
}, { paired: true });
xaHead('unicornHorn', 'Chifre de unicórnio', 'detailed', ({ voxels: H, cfg }) => {
  const c = xaOwn(cfg, 'F4E6C0');
  for (let i = 0; i < 12; i++) { const r = 2.1 - i * 0.15, z = 7 + i * 0.15; for (let x = -3; x < 3; x++) for (let k = -3; k < 3; k++) if (Math.hypot(x + 0.5, k + 0.5) <= r) H.set(x, 13 + i, Math.round(z) + k, i % 3 === 0 ? darken(c, 0.8) : c); }
});
xaHead('antlers', 'Galhada', 'player', ({ voxels: H, side: s, cfg }) => {
  const c = xaOwn(cfg, 'A07A4E'), tip = mix(c, 'FFFFFF', 0.4), g = (pts, r) => H.curve(pts, r, 0.5, (x, y, z, t) => (t > 0.6 ? tip : c));
  g([[s * 4, 15, 0], [s * 6, 19, -1], [s * 11, 21, -2], [s * 13, 25, -3]], 1.2); g([[s * 6, 19, -1], [s * 5, 23, 1], [s * 6, 25, 2]], 0.9); g([[s * 10, 21, -2], [s * 14, 21, 0]], 0.8);
}, { paired: true });
xaHead('bunnyEars', 'Orelhas de coelho', 'detailed', ({ voxels: H, side: s, hairColor: hc, cfg }) => {
  const c = hc(0, 13, -4), pink = xaOwn(cfg, 'F2B4BC'), x0 = s < 0 ? -7 : 3;
  H.box(x0, 15, -2, x0 + 4, 25, 0, (x, y, z) => ((y > 23 && (x === x0 || x === x0 + 3)) ? null : z === -1 && y > 16 && y < 24 && x > x0 && x < x0 + 3 ? pink : c));
}, { paired: true, ear: [7, 20, -1] });

// asas (origem no topo das costas)
/** Asa plana recortada por polígonos: [pontos, cor(cx, cy, borda), z]. */
function xaWing(V, s, shapes, glow = false) {
  for (const [poly, paint, z] of shapes) for (let x = 0; x < 23; x++) for (let y = -17; y < 17; y++) {
    const cx = x + 0.5, cy = y + 0.5;
    if (!insidePolygon(cx, cy, poly)) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !insidePolygon(cx + a, cy + b, poly));
    V.set(s < 0 ? -1 - x : x, y, z, paint(x, y, edge), glow);
  }
}
exAdd('wings', { id: 'angelWings', name: 'Asas de anjo', tier: 'player', draw({ voxels: V, side: s, cfg }) {
  const c = xaOwn(cfg, 'F6F3EC'), d = darken(c, 0.84);
  xaWing(V, s, [
    [[[0, -2], [6, 6], [13, 12], [19, 13], [21, 8], [20, 0], [17, -7], [13, -12], [10, -9], [8, -12], [5, -7], [2, -8]], (x, y, e) => (e || Math.floor((x - y * 0.35 + 60) / 3) & 1 ? d : c), -2],
    [[[0, 0], [6, 7], [13, 12], [19, 12], [17, 7], [10, 4], [4, -2]], () => c, -3],
  ]);
} });
exAdd('wings', { id: 'butterflyWings', name: 'Asas de borboleta', tier: 'player', draw({ voxels: V, side: s, color1, cfg }) {
  const c = xaOwn(cfg, 'E88A3A');
  xaWing(V, s, [
    [[[0, 1], [6, 9], [13, 14], [19, 13], [18, 5], [12, 0], [4, -1]], (x, y, e) => (e || x > 16 ? color1 : (x - 13) ** 2 + (y - 8) ** 2 < 6 ? dtLight(c, 0.5) : c), -1],
    [[[1, -1], [8, -1], [14, -4], [15, -10], [11, -14], [6, -10]], (x, y, e) => (e ? color1 : (x - 10) ** 2 + (y + 7) ** 2 < 5 ? dtLight(c, 0.5) : darken(c, 0.88)), -1],
  ]);
} });
exAdd('wings', { id: 'dragonWings', name: 'Asas de dragão', tier: 'player', draw({ voxels: V, side: s, color1, cfg }) {
  const m = xaOwn(cfg, 'A8482E'), X = (x) => (s < 0 ? -x : x);
  xaWing(V, s, [[[[0, 0], [8, 12], [20, 14], [22, 4], [18, -1], [17, -10], [12, -5], [9, -13], [6, -5], [2, -6]], (x) => ((x >> 1) % 4 === 0 ? darken(m, 0.85) : m), -1]]);
  for (const [a, b] of [[[0, 0], [8, 12]], [[8, 12], [20, 14]], [[8, 12], [18, -1]], [[8, 12], [15, -9]], [[8, 11], [8, -11]]]) V.line(X(a[0]), a[1], -1.5, X(b[0]), b[1], -1.5, 1, 0.5, color1);
  V.line(X(8), 12, -1.5, X(8), 16, -1.5, 0.9, 0.4, color(EX_WHITE));
} });

// capas (osso Capa)
exAdd('cape', { id: 'shortCape', name: 'Capa curta', tier: 'detailed', draw({ voxels: V, cfg, torso: { tx0, tx1, tL } }) {
  const c = color(cfg.topColor2), len = Math.round(tL * 0.75), g = color(EX_GOLD);
  V.box(tx0 - 1, -len, -2, tx1 + 1, 1, -1, (x, y) => (y === -len ? g : (x + 40) % 4 < 2 ? c : darken(c, 0.82)));
  V.box(tx0, -1, -2, tx1, 2, 0, darken(c, 0.82));
} });
exAdd('cape', { id: 'tatteredCape', name: 'Capa rasgada', tier: 'detailed', draw({ voxels: V, cfg, m, torso: { tx0, tx1, tL } }) {
  const c = color(cfg.topColor2), len = Math.round((tL + m.leg) * 0.8);
  for (let x = tx0; x < tx1; x++) {
    const lock = (x + 40) >> 1, end = len - Math.floor(hash(lock, 5) * 9), k = lock & 1 ? c : darken(c, 0.8);
    V.box(x, -end, -1, x + 1, 1, 0, (a, y) => (hash(lock, y >> 2, 3) < 0.09 && y < -8 ? null : y < -end + 4 ? darken(k, 0.75) : k));
  }
  V.box(tx0, -2, -2, tx1, 2, 0, darken(c, 0.75));
} });

// acessórios do corpo (modelo do tronco, origem no quadril)
const xaBody = (id, name, tier, draw) => exAdd('bodyAccessory', { id, name, tier, draw });
/** Alça de um ombro ao quadril oposto, na frente e atrás. */
function xaStrap(T, c, { tx0, tx1, tz0, tz1, tL }, front = 1) {
  for (let y = 1; y < tL; y++) { const x = Math.round(tx1 - 2 - ((y - 1) / (tL - 2)) * (tx1 - tx0 - 3)); T.box(x, y, tz0 - 1, x + 2, y + 1, tz0, c); if (front) T.paint((a, b, z) => (b === y && z === tz1 - 1 && a >= x && a < x + 2 ? c : null)); }
}
xaBody('backpack', 'Mochila', 'detailed', ({ voxels: T, cfg, torso: { tx0, tx1, tz0, tz1, tL } }) => {
  const c = xaOwn(cfg, EX_LEATHER), w = Math.min(4, (tx1 - tx0) / 2);
  T.box(-w, 2, tz0 - 5, w, tL - 2, tz0, (x, y) => (y > tL - 6 ? darken(c, 0.8) : c));
  T.box(-1, tL - 7, tz0 - 6, 1, tL - 5, tz0 - 5, color(EX_GOLD)); T.box(-w, tL - 2, tz0 - 4, w, tL + 1, tz0 - 1, (x) => (Math.abs(x + 0.5) > w - 1 ? color('C9B78E') : color('E2D4AE')));
  T.paint((x, y, z) => (z === tz1 - 1 && y >= 4 && y < tL && (x === tx0 + 1 || x === tx1 - 2) ? c : null));
});
xaBody('necklace', 'Colar com pingente', 'detailed', ({ voxels: T, cfg, torso: { tz1, tL } }) => {
  const gem = xaOwn(cfg, '3FA7C8'), g = color(EX_GOLD);
  T.paint((x, y, z) => (z !== tz1 - 1 || y >= tL ? null : (y === tL - 1 && Math.abs(x + 0.5) < 3.5 && Math.abs(x + 0.5) > 1.6) || (y === tL - 2 && Math.abs(x + 0.5) < 2 && Math.abs(x + 0.5) > 0.6) ? g : null));
  T.box(-1, tL - 4, tz1, 1, tL - 2, tz1 + 1, (x, y) => (y === tL - 3 ? dtLight(gem, 0.35) : gem));
});
xaBody('satchel', 'Bolsa a tiracolo', 'detailed', ({ voxels: T, cfg, torso }) => {
  const c = xaOwn(cfg, EX_LEATHER), { tx1, tz0, tz1 } = torso;
  xaStrap(T, darken(c, 0.75), torso);
  T.box(tx1 - 2, -2, tz0 - 1, tx1 + 1, 4, tz1 + 1, (x, y, z) => (T.has(x, y, z) && x < tx1 && z < tz1 && z >= tz0 ? null : y > 1 ? darken(c, 0.82) : c));
  T.box(tx1 + 1, 0, -1, tx1 + 2, 2, 1, color(EX_GOLD));
});
xaBody('lute', 'Alaúde nas costas', 'player', ({ voxels: T, cfg, torso }) => {
  const c = xaOwn(cfg, 'B8743A'), { tz0, tL } = torso;
  xaStrap(T, color(EX_LEATHER), torso);
  T.ellipsoid(1, 5, tz0 - 3, 5, 6, 2.2, (x, y, z) => (z >= tz0 ? null : Math.hypot(x - 0.5, y - 6) < 1.6 && z < tz0 - 4 ? color('2A1A12') : c));
  for (let i = 0; i < tL - 6; i++) { const x = Math.round(-0.5 - i * 0.45); T.box(x, 10 + i, tz0 - 4, x + 2, 11 + i, tz0 - 2, i > tL - 9 ? darken(c, 0.55) : darken(c, 0.72)); }
});
