// parts/extraClothes.js — roupas extras: 10 partes de cima, 10 de baixo, 10 sapatos e 5 luvas.
//
// Quase tudo é pintura sobre a receita (não pesa e não encosta em nada); só o destaque de cada peça sai do corpo.
// O desenho corre com a parte já montada; no validador o modelo vem vazio e não há nada a fazer.
import { color, mix, darken } from 'guigo-voxel-engine';
import { getPart } from './store.js';
import { dtBounds, dtRows, dtPleats, dtLight } from './detail.js';
import { exAdd } from './extraHead.js';

const xcAdd = (slot, id, name, tier, style, draws = {}) => exAdd(slot, { id, name, tier, style,
  draw(c) { const f = draws[c.region]; if (f && c.voxels.cells.size) f(c, c.voxels, dtBounds(c.voxels), c.torso); } });
const XC_GOLD = 'D9AE3C', XC_LEATHER = '7A4E28', XC_WHITE = 'F1ECE0', XC_WOOD = '9A6A3C', XC_STEEL = 'B9C1CA';
export const xcX = (x) => Math.abs(x + 0.5);
/** Tem capa? As camadas de trás ficam rentes ao corpo, para ela não atravessar. */
export const xcCape = (cfg) => (cfg.accessories || []).some((id) => getPart('cape', id));
/** Anel de 1 voxel em volta do membro (g = folga), de y0 a y1. */
export function xcRing(V, b, y0, y1, c, g = 1, side = 0, back = true) {
  const x0 = b.x0 - (side > 0 ? 0 : g), x1 = b.x1 + (side < 0 ? 0 : g);
  V.box(x0, y0, b.z0 - (back ? g : 0), x1, y1, b.z1 + g, (x, y, z) => (x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1 ? null : typeof c === 'function' ? c(x, y, z) : c));
}
/** Altura do sapato escolhido (a calça não pinta por cima dele). */
export const xcBoot = (cfg) => { const s = getPart('shoes', cfg.shoes)?.style || {}; return s.boots ? s.boots[1] : s.barefoot ? 2 : 0; };

// ---------------- parte de cima ----------------
/** Frente transpassada: a gola em V de duas bandas e o que aparece por dentro. */
const xcWrap = (T, { tz1, tL }, band, inner) => T.paint((x, y, z) => {
  if (z !== tz1 - 1 || y < 4 || y >= tL) return null;
  const e = (y - 4) * (4.2 / (tL - 5)), a = xcX(x);
  return a < e - 1.4 ? inner : a < e ? band : null;
});
xcAdd('top', 'kimono', 'Quimono', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso({ color2, color1, cfg }, T, b, t) {
    xcWrap(T, t, color2, color(XC_WHITE));
    T.paint((x, y) => (x >= t.tx0 && x < t.tx1 && y >= 1 && y < 6 ? (y === 3 ? dtLight(color2, 0.3) : color2) : null));
    if (!xcCape(cfg)) T.box(-3, 1, t.tz0 - 2, 3, 6, t.tz0, (x, y) => (y === 3 ? darken(color1, 0.7) : darken(color2, 0.85)));     // nó da faixa, atrás
  },
  forearm({ color1, color2 }, F, b) {   // manga larga, que cai atrás
    F.box(b.x0 - 1, b.y0 + 2, b.z0 - 2, b.x1 + 1, b.y1 - 2, b.z1 + 1, (x, y, z) => (x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1 ? null : y === b.y0 + 2 ? color2 : color1));
  },
});
xcAdd('top', 'leatherArmor', 'Armadura de couro', 'detailed', { shirt: 'S2', sleeves: 'short', sleeve: 'S2', pauldrons: ['S1', 1] }, {
  torso({ color1 }, T, b, t) {
    const dk = darken(color1, 0.72);
    T.paint((x, y, z) => (x < t.tx0 || x >= t.tx1 || y < 1 || y >= t.tL - 1 ? null : z === t.tz1 - 1 && xcX(x) < 0.6 ? (y & 1 ? color(XC_WHITE) : dk) : y % 4 === 0 ? dk : color1));
  },
});
xcAdd('top', 'chainmail', 'Cota de malha', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso({ color1, color2 }, T, b, t) {
    const dk = darken(color1, 0.76);
    T.paint((x, y, z) => (y >= t.tL ? null : x >= t.tx0 && x < t.tx1 && y >= 1 && y < 3 ? color(XC_LEATHER) : y & 1 ? color1 : dk));
    T.box(-4, t.tL - 1, t.tz0 - 1, 4, t.tL + 2, t.tz1 + 1, (x, y, z) => (xcX(x) < 2 && Math.abs(z + 0.5) < 1.5 ? null : y === t.tL - 1 ? darken(color2, 0.8) : color2));
  },
  arm({ color1 }, U) { U.paint((x, y) => (y & 1 ? null : darken(color1, 0.76))); },
  forearm({ color1 }, F, b) { F.paint((x, y) => (y < b.y0 + 3 || y & 1 ? null : darken(color1, 0.76))); },
});
xcAdd('top', 'waistcoat', 'Camisa com colete', 'detailed', { shirt: 'white', sleeves: 'long', sleeve: 'white', highCollar: 'white' }, {
  torso({ color1, color2 }, T, b, t) {
    T.paint((x, y, z) => {
      if (x < t.tx0 || x >= t.tx1 || y < 1 || y >= t.tL) return null;
      if (z === t.tz1 - 1) { if (y > t.tL - 8 && xcX(x) < (y - (t.tL - 8)) * 0.45) return null; if (xcX(x) < 0.6 && y % 3 === 1) return color(XC_GOLD); }
      return color1;
    });
    T.box(-2, t.tL - 1, t.tz1, 2, t.tL + 1, t.tz1 + 1, (x) => (xcX(x) < 1 ? darken(color2, 0.7) : color2));       // gravata-borboleta
  },
  forearm(c, F, b) { F.paint((x, y) => (y === b.y0 + 3 ? darken(XC_WHITE, 0.8) : null)); },
});
xcAdd('top', 'longCoat', 'Casaco longo', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1', cuff: 'S2' }, {
  torso({ color1, color2 }, T, b, t) {
    const lp = darken(color1, 0.72);
    T.paint((x, y, z) => (z !== t.tz1 - 1 || x < t.tx0 || x >= t.tx1 || y < 1 || y >= t.tL ? null : xcX(x) < 1.6 ? (y < 3 ? color(XC_LEATHER) : color(XC_WHITE)) : xcX(x) < 2.8 && y > 5 ? lp : y % 4 === 1 && xcX(x) > 3 && xcX(x) < 4 ? color(XC_GOLD) : null));
    T.box(-5, t.tL - 1, t.tz0 - 1, 5, t.tL + 2, t.tz1, (x, y, z) => (xcX(x) < 3 && z >= t.tz0 + 1 ? null : z === t.tz1 - 1 || y === t.tL + 1 ? color2 : lp));       // gola levantada
  },
  leg({ color1, color2, cfg, side }, V, b) {   // abas do casaco, presas às pernas (com saia por baixo, ficam só no tronco)
    if (getPart('bottom', cfg.bottom)?.style?.skirt) return;
    const y0 = Math.round(b.y0 * 0.62);
    V.box(b.x0 - (side < 0 ? 1 : 0), y0, b.z0 - 1, b.x1 + (side > 0 ? 1 : 0), 0, b.z1 - 1, (x, y, z) => (x >= b.x0 && x < b.x1 && z >= b.z0 ? null : y === y0 ? color2 : color1));
  },
});
xcAdd('top', 'sailor', 'Marinheiro', 'detailed', { shirt: 'white', sleeves: 'short', sleeve: 'white' }, {
  torso({ color1, color2, cfg }, T, b, t) {
    const line = color(XC_WHITE);
    T.paint((x, y, z) => { if (y >= t.tL || y < t.tL - 6) return null; const a = xcX(x), e = 1 + (y - (t.tL - 6)) * 0.8; if (z === t.tz1 - 1 && x >= t.tx0 && x < t.tx1) return a < e - 1.6 ? null : a < e + 1.4 ? color1 : null; return y >= t.tL - 1 ? color1 : null; });
    if (!xcCape(cfg)) T.box(t.tx0, t.tL - 6, t.tz0 - 1, t.tx1, t.tL, t.tz0, (x, y) => (y === t.tL - 5 ? line : color1));             // gola quadrada, atrás
    T.box(-3, t.tL - 5, t.tz1, 3, t.tL - 2, t.tz1 + 2, (x, y) => (xcX(x) < 1 ? (y === t.tL - 4 ? darken(color2, 0.7) : null) : color2));   // laço
  },
});
xcAdd('top', 'toga', 'Toga', 'detailed', { shirt: 'white', sleeves: 'short', sleeve: 'white' }, {
  torso({ color1, color2 }, T, b, t) {
    const dk = darken(color1, 0.84), w = t.tx1 - t.tx0;
    T.paint((x, y) => {
      if (y >= t.tL || y < 1) return null;
      const d = (x - t.tx0) - (y - 4) * (w / t.tL) * 0.95;                                    // pano na diagonal: do ombro esquerdo à cintura
      return d < 0 ? null : d < 1.2 ? color2 : Math.floor(d / 2) & 1 ? dk : color1;
    });
    T.box(t.tx1 - 3, t.tL - 3, t.tz1, t.tx1 - 1, t.tL - 1, t.tz1 + 1, color(XC_GOLD));       // fivela no ombro
  },
});
xcAdd('top', 'poncho', 'Poncho', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'white' }, {
  torso({ color1, color2, cfg }, T, b, t) {
    const band = (y) => (y === t.tL - 5 || y === t.tL - 7 ? color2 : color1);
    const edge = (x) => Math.max(1, t.tL - 12 + Math.round(xcX(x) * 0.6));                                // ponta em bico na frente e atrás
    for (const [z0, z1] of [xcCape(cfg) ? [t.tz0, t.tz0 + 1] : [t.tz0 - 1, t.tz0], [t.tz1, t.tz1 + 1]]) T.box(t.tx0 - 1, 0, z0, t.tx1 + 1, t.tL, z1, (x, y) => (y < edge(x) ? null : y === edge(x) ? color(XC_WHITE) : band(y)));
    T.paint((x, y) => (y >= t.tL - 6 && y < t.tL ? band(y) : null));
    T.box(-3, t.tL, -2, 3, t.tL + 1, 2, (x, y, z) => (xcX(x) < 2 && Math.abs(z + 0.5) < 1.5 ? null : color2));
  },
  arm({ color1, color2, side }, U, b) { xcRing(U, b, b.y0 + 1, 2, (x, y) => (y === b.y0 + 1 ? color(XC_WHITE) : y === -3 ? color2 : color1), 1, side); U.box(b.x0, 1, b.z0, b.x1, 2, b.z1, color1); },
});
xcAdd('top', 'royalCoat', 'Casaca real', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1', cuff: 'white', highCollar: 'S2' }, {
  torso({ color2, cfg }, T, b, t) {
    const g = color(XC_GOLD), fur = color('FAF7F0');
    T.paint((x, y, z) => {
      if (x < t.tx0 || x >= t.tx1 || y >= t.tL || y < 1) return null;
      if (y < 3) return g;
      const d = Math.abs((x - t.tx0) - (y - 2) * ((t.tx1 - t.tx0) / t.tL));                                                  // faixa real na diagonal
      return d < 1.3 ? color2 : null;
    });
    T.box(b.x0 - 1, t.tL - 3, t.tz0 - (xcCape(cfg) ? 0 : 1), b.x1 + 1, t.tL + 1, t.tz1 + 1, (x, y, z) => (y === t.tL && xcX(x) < 3 && Math.abs(z + 0.5) < 2.5 ? null : z === t.tz1 && xcX(x) < 1.5 ? null : (x + z * 2 + 60) % 5 === 0 && y === t.tL - 2 ? color('2A2428') : fur));   // arminho
    T.box(-1, t.tL - 4, t.tz1, 1, t.tL - 1, t.tz1 + 2, g);
  },
});
xcAdd('top', 'ninja', 'Traje ninja', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso({ color1, color2 }, T, b, t) {
    xcWrap(T, t, darken(color1, 0.6), dtLight(color1, 0.25));
    T.paint((x, y) => (x >= t.tx0 && x < t.tx1 && y >= 1 && y < 4 ? color2 : null));
    T.box(t.tx1 - 3, -3, t.tz1, t.tx1 - 1, 3, t.tz1 + 1, (x, y) => (y === -3 ? darken(color2, 0.75) : color2));
    T.box(-4, t.tL - 1, t.tz0 - 1, 4, t.tL + 2, t.tz1 + 1, (x, y, z) => (xcX(x) < 2 && Math.abs(z + 0.5) < 1.5 ? null : y === t.tL - 1 ? darken(color2, 0.8) : color2));   // lenço
  },
  forearm({ color1 }, F, b) { const d = darken(color1, 0.65); F.paint((x, y) => (y >= b.y0 + 3 && y < b.y1 - 2 && (y - b.y0) % 3 === 0 ? d : null)); },
});

// ---------------- parte de baixo ----------------
xcAdd('bottom', 'hakama', 'Hakama', 'player', { pants: 'I1', belt: 'I2' }, {
  leg({ color1, side, cfg }, V, b) {   // calça larga com pregas: alarga para fora, para a frente e para trás
    const dk = darken(color1, 0.8), y0 = b.y0 + 3, k = (x, y, z) => ((x >= b.x0 && x < b.x1 ? x : z) + 40 >> 1 & 1 ? color1 : dk);
    V.paint((x, y, z) => (y >= y0 ? k(x, y, z) : null)); xcRing(V, { ...b, y0 }, y0, -2, k, 1, side, !xcCape(cfg));
  },
});
xcAdd('bottom', 'leatherPants', 'Calça de couro com joelheiras', 'detailed', { pants: 'I1', belt: 'C', buckle: 'O' }, {
  leg({ color1, color2, side }, V, b) {
    const k = Math.round(b.y0 * 0.45), dk = darken(color1, 0.7);
    V.paint((x, y, z) => (y > b.y0 + 12 && y < 0 && (side < 0 ? x === b.x0 : x === b.x1 - 1) && Math.abs(z + 0.5) < 1 ? dk : null));
    V.box(b.x0, k - 2, b.z1 - 1, b.x1, k + 2, b.z1, (x, y) => (y === k + 1 ? dtLight(color2, 0.2) : y === k - 2 ? darken(color2, 0.7) : color2));
  },
});
xcAdd('bottom', 'puffPants', 'Calção bufante', 'detailed', { pants: 'I1', belt: 'C', buckle: 'O' }, {
  leg({ color1, color2, cfg, side }, V, b) {
    const y0 = Math.round(b.y0 * 0.5), hb = b.y0 + xcBoot(cfg), sock = color(XC_WHITE);
    const k = (x, y, z) => (y === y0 ? darken(color2, 0.75) : (x >= b.x0 && x < b.x1 ? x : z) + 40 >> 1 & 1 ? color1 : color2);
    V.paint((x, y, z) => (y >= y0 ? k(x, y, z) : y >= hb ? sock : null)); xcRing(V, b, y0, -1, k, 1, side, !xcCape(cfg));
  },
});
xcAdd('bottom', 'petalSkirt', 'Saia de pétalas', 'player', { pants: 'I2', skirt: ['I1', 0.34], fullSkirt: true, stockingLength: 0.72 }, {
  skirt({ color1, color2 }, V) {
    const rows = dtRows(V), ys = [...rows.keys()], y0 = Math.min(...ys), dk = darken(color1, 0.78);
    V.paint(() => dk);
    for (const [y, e] of rows) for (let x = e.x0 - 1; x < e.x1 + 1; x++) for (let z = e.z0 - 1; z < e.z1 + 1; z++) {   // pétalas arredondadas por cima
      if (x >= e.x0 && x < e.x1 && z >= e.z0 && z < e.z1) continue;
      const u = ((x < e.x0 || x >= e.x1 ? z : x) + 60) % 5, drop = u === 0 || u === 4 ? 3 : u === 2 ? 0 : 1;
      if (y >= y0 + drop && u !== 4) V.set(x, y, z, y < y0 + drop + 1 ? color2 : color1);
    }
  },
});
xcAdd('bottom', 'tieredSkirt', 'Saia longa em babados', 'player', { pants: 'skin', skirt: ['I1', 0.92, 'I2'], belt: 'I2' }, {
  skirt({ color1, color2 }, V) {
    const rows = dtRows(V), y0 = Math.min(...rows.keys()), n = -y0 + 1, dk = darken(color1, 0.86);
    V.paint((x, y) => (Math.floor(((y - y0) / n) * 3) & 1 ? dk : color1));
    for (const [y, e] of rows) { const h = (y - y0) % Math.ceil(n / 3); if (h > 1 || y > -2) continue;   // três babados
      for (let x = e.x0 - 1; x < e.x1 + 1; x++) for (let z = e.z0 - 1; z < e.z1 + 1; z++) if (x < e.x0 || x >= e.x1 || z < e.z0 || z >= e.z1) V.set(x, y, z, h === 0 ? color2 : dtLight(color2, 0.15)); }
  },
});
xcAdd('bottom', 'kilt', 'Kilt', 'detailed', { pants: 'skin', skirt: ['I1', 0.42], belt: 'C', buckle: 'O' }, {
  skirt({ color1, color2 }, V, b) {
    const rows = dtRows(V), mixd = mix(color1, color2, 0.5);
    V.paint((x, y, z) => { const e = rows.get(y), v = ((x === e.x0 || x === e.x1 - 1 ? z : x) + 60) % 5 === 0, h = (y + 60) % 5 === 0; return v && h ? color2 : v || h ? mixd : color1; });
    const z = rows.get(-3)?.z1 ?? b.z1; V.box(-2, -6, z, 2, -2, z + 1, (x, y) => (y === -3 ? color(XC_GOLD) : color(XC_LEATHER)));
  },
});
xcAdd('bottom', 'sarong', 'Saia transpassada', 'detailed', { pants: 'skin', skirt: ['I1', 0.62], belt: 'I1' }, {
  skirt({ color1, color2 }, V, b) {
    const rows = dtRows(V), len = -b.y0 + 1, dk = darken(color1, 0.84);
    for (const { x, y, z } of [...V.cells.values()]) {
      const e = rows.get(y), u = (x - e.x0) / (e.x1 - e.x0), end = 1 - len * (0.55 + 0.45 * u);          // barra na diagonal
      if (y < end) V.delete(x, y, z); else V.set(x, y, z, y < end + 1.2 ? color2 : ((x === e.x0 || x === e.x1 - 1 ? z : x) + 60) % 6 < 3 ? color1 : dk);
    }
    const e = rows.get(-1) || rows.get(0); V.box(e.x0 - 1, -3, 0, e.x0, 1, 3, color2); V.box(e.x0 - 1, -7, 1, e.x0, -3, 2, darken(color2, 0.8));   // nó na lateral
  },
});
xcAdd('bottom', 'platedSkirt', 'Saiote de placas', 'player', { pants: 'I2', skirt: ['I1', 0.4], belt: 'C', buckle: 'O' }, {
  skirt({ color1, color2 }, V, b) {
    const hi = dtLight(color1, 0.25), dk = darken(color1, 0.6);
    V.paint((x, y, z) => { const h = (y - b.y0) % 4, u = ((x === b.x0 || x === b.x1 - 1 ? z : x) + 60) % 4; return y === b.y0 ? color2 : h === 3 ? hi : h === 0 || u === 0 ? dk : color1; });
  },
});
xcAdd('bottom', 'patchedPants', 'Calça remendada', 'detailed', { pants: 'I1', belt: 'C' }, {
  leg({ color1, color2, side }, V, b) {
    const k = Math.round(b.y0 * (side < 0 ? 0.5 : 0.25)), st = color(XC_WHITE);
    V.paint((x, y, z) => { if (z !== b.z1 - 1 && z !== b.z1 - 2 || y < k - 2 || y > k + 1) return null; const e = y === k - 2 || y === k + 1; return e && x & 1 ? st : color2; });
    V.paint((x, y) => (side > 0 && y > b.y0 + 9 && y < b.y0 + 11 ? darken(color1, 0.7) : null));
  },
});
xcAdd('bottom', 'stripedPants', 'Calça listrada', 'detailed', { pants: 'I1', belt: 'C', buckle: 'O' }, {
  leg({ color2, cfg }, V, b) { const hb = b.y0 + xcBoot(cfg); V.paint((x, y, z) => (y >= hb && ((x === b.x0 || x === b.x1 - 1 ? z : x) + 40) % 2 === 0 && y < 1 ? color2 : null)); },
});

// ---------------- sapatos ----------------
/** Pinta/desenha com yy = altura a partir do chão. */
const xcShoe = (id, name, tier, style, leg) => xcAdd('shoes', id, name, tier, style, { leg(c, V, b) { leg(c, V, b, b.y0); } });
const xcSole = (V, b, y, c, n = 1) => { V.box(b.x0, y, b.z0, b.x1, y + n, b.z1, c); };
xcShoe('sandals', 'Sandálias', 'detailed', { barefoot: true }, ({ color1 }, V, b, y) => {
  xcSole(V, b, y, darken(color1, 0.6));
  V.paint((x, yy, z) => ((yy === y + 3 || yy === y + 6) && z < b.z1 - 1 ? color1 : null)); V.box(b.x0, y + 1, b.z1 - 1, b.x1, y + 2, b.z1, (x) => (x === b.x0 || x === b.x1 - 1 ? null : color1));
});
xcShoe('slippers', 'Sapatilhas com laço', 'detailed', { boots: ['Z', 2] }, ({ color1 }, V, b, y) => { V.box(b.x0, y + 2, b.z1 - 1, b.x1, y + 3, b.z1, (x) => (x === b.x0 + (b.x1 - b.x0 >> 1) ? darken(color1, 0.7) : dtLight(color1, 0.35))); });
xcShoe('laceBoots', 'Botas de amarrar', 'detailed', { boots: ['Z', 10] }, ({ color1 }, V, b, y) => {
  V.paint((x, yy, z) => (yy === y ? darken(color1, 0.45) : z === b.z1 - 2 && yy > y + 2 && yy < y + 8 && x > b.x0 && x < b.x1 - 2 + (b.x1 - b.x0 > 5 ? 0 : 1) && (yy - y) % 2 === 1 ? color(XC_WHITE) : null));
});
xcShoe('pirateBoots', 'Botas de pirata', 'player', { boots: ['Z', 9] }, ({ color1, side }, V, b, y) => {
  V.box(b.x0 - (side < 0 ? 1 : 0), y + 7, b.z0, b.x1 + (side > 0 ? 1 : 0), y + 11, b.z1, (x, yy) => (yy === y + 7 ? darken(color1, 0.6) : dtLight(color1, 0.16)));
  V.box(b.x0 + 1, y + 2, b.z1 - 1, b.x1 - 1, y + 4, b.z1, color(XC_GOLD));
});
xcShoe('geta', 'Tamancos com meia', 'detailed', { barefoot: true }, ({ color1 }, V, b, y) => {
  V.paint((x, yy) => (yy >= y && yy < y + 7 ? color(XC_WHITE) : null)); xcSole(V, b, y, (x, yy, z) => ((z - b.z0) % 3 === 1 ? darken(XC_WOOD, 0.65) : color(XC_WOOD)));
  V.box(b.x0, y + 1, b.z1 - 1, b.x1, y + 2, b.z1, color1);
});
xcShoe('wingedBoots', 'Botas aladas', 'player', { boots: ['Z', 8] }, ({ color1, side: s }, V, b, y) => {
  V.paint((x, yy) => (yy === y + 5 ? color(XC_GOLD) : null));
  const x = s < 0 ? b.x0 - 1 : b.x1;
  for (let k = 0; k < 3; k++) V.box(x, y + 4 + k * 2, b.z0 - 3 + k, x + 1, y + 6 + k * 2, b.z0 + 2, k & 1 ? darken(XC_WHITE, 0.88) : color(XC_WHITE));
});
xcShoe('greaves', 'Grevas', 'player', { boots: ['Z', 10, 'metal'] }, ({ color1 }, V, b, y) => {
  V.paint((x, yy) => (yy >= y && yy < y + 8 ? (yy === y + 7 ? darken(color1, 0.7) : yy === y ? darken(color1, 0.5) : color1) : null));
  V.box(b.x0 + 1, y + 2, b.z1 - 1, b.x1 - 1, y + 10, b.z1, dtLight(color1, 0.25)); V.box(b.x0, y + 10, b.z1 - 1, b.x1, y + 13, b.z1, (x, yy) => (yy === y + 12 ? color(XC_GOLD) : dtLight(color1, 0.12)));
});
xcShoe('pointedShoes', 'Sapatos de bico', 'detailed', { boots: ['Z', 3] }, ({ color1 }, V, b, y) => {
  V.box(b.x0 + 1, y, b.z1, b.x1 - 1, y + 2, b.z1 + 2, (x, yy) => (yy === y ? darken(color1, 0.55) : color1));
  V.box(b.x0 + 1, y + 2, b.z1 + 1, b.x1 - 1, y + 4, b.z1 + 2, color1); V.box(b.x0 + 1, y + 4, b.z1, b.x1 - 1, y + 5, b.z1 + 2, color(XC_GOLD));
});
xcShoe('pawFeet', 'Patas', 'player', { boots: ['Z', 5] }, ({ color1 }, V, b, y) => {
  V.paint((x, yy) => (yy < y + 5 ? color1 : null));
  V.box(b.x0, y, b.z1 - 1, b.x1, y + 3, b.z1 + 1, (x, yy, z) => (z === b.z1 && yy < 2 + y && (x - b.x0) % 2 === 1 ? darken(color1, 0.6) : color1));
});
xcShoe('legWraps', 'Faixas nos pés', 'detailed', { barefoot: true }, ({ color1 }, V, b, y) => { const dk = darken(color1, 0.76); V.paint((x, yy, z) => (yy >= y + 1 && yy < y + 10 && !(z === b.z1 - 1) ? ((yy - y + ((x + z + 40) >> 2)) % 3 === 0 ? dk : color1) : null)); });

// ---------------- luvas ----------------
xcAdd('gloves', 'fingerless', 'Luvas sem dedos', 'detailed', { gloves: 'L' }, { forearm({ color1, skin }, F, b) { F.paint((x, y) => (y === b.y0 ? skin : y < b.y0 + 5 ? (y === b.y0 + 4 ? darken(color1, 0.7) : color1) : null)); } });
xcAdd('gloves', 'clawGloves', 'Garras', 'player', { gloves: 'L', gloveCuff: true }, { forearm({ color1 }, F, b) {
  const y = b.y0, st = color(XC_STEEL), x0 = b.x0 + 1, x1 = b.x1 - 1;
  for (let x = x0; x < x1; x++) if ((x - x0) % 2 === 0 || x1 - x0 < 3) { F.box(x, y - 1, b.z1 - 1, x + 1, y + 2, b.z1, st); F.box(x, y - 2, b.z1 - 1, x + 1, y - 1, b.z1, dtLight(st, 0.5)); }
} });
xcAdd('gloves', 'handWraps', 'Faixas nas mãos', 'detailed', { gloves: 'L' }, { forearm({ color1 }, F, b) { const dk = darken(color1, 0.78); F.paint((x, y, z) => (y < b.y0 + 7 ? ((y - b.y0 + ((x + z + 40) >> 1)) % 3 === 0 ? dk : color1) : null)); } });
xcAdd('gloves', 'spikedGauntlets', 'Manoplas com espinhos', 'player', { gloves: 'L', gloveCuff: true, bigGlove: true }, { forearm({ side: s }, F, b) {
  const x = s < 0 ? b.x0 - 1 : b.x1; for (const z of [b.z0 + 1, b.z1 - 2]) { F.box(x, b.y0 + 4, z, x + 1, b.y0 + 5, z + 1, dtLight(XC_STEEL, 0.4)); }
  F.box(b.x0 + 1, b.y0 + 1, b.z1 - 1, b.x1 - 1, b.y0 + 2, b.z1, color(XC_STEEL));
} });
xcAdd('gloves', 'pawGloves', 'Patinhas', 'player', { gloves: 'L' }, { forearm({ color1, side }, F, b) {
  const y = b.y0, pad = mix(color1, 'F29AA6', 0.75);
  F.box(b.x0 - (side < 0 ? 1 : 0), y - 1, b.z0 - 1, b.x1 + (side > 0 ? 1 : 0), y + 3, b.z1 + 1, (x, yy, z) => (yy === y - 1 && z > b.z0 && z < b.z1 - 1 && x > b.x0 ? pad : z === b.z1 && yy < y + 1 && (x - b.x0) % 2 === 1 ? darken(color1, 0.65) : color1));
} });
