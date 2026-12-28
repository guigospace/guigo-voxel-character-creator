// parts/modern.js — roupas e acessórios do mundo moderno (tema 'modern': o criador os mostra num grupo próprio).
//
// Mesmas regras de extraClothes.js e extraHead.js: pintura sobre a receita e um destaque por peça. O coldre, a cartucheira
// e o colete tático já deixam lugar para as armas de fogo que virão.
import { color, mix, darken, hash } from 'guigo-voxel-engine';
import { trim, headSdf, inBangs } from '../head.js';
import { cellInHead, HZ } from '../face.js';
import { getPart } from './store.js';
import { lensFrame, temple, GLASSES_HIDDEN_BY } from '../facewear.js';
import { dtBounds, dtRows, dtPleats, dtLight } from './detail.js';
import { exAdd } from './extraHead.js';
import { xcCape, xcX, xcBoot, xcRing } from './extraClothes.js';

const mdAdd = (slot, id, name, tier, def) => exAdd(slot, { id, name, tier, theme: 'modern', ...def });
/** Roupa: receita + desenhos por região (V, limites, contexto). */
const mdWear = (slot, id, name, tier, style, draws = {}) => mdAdd(slot, id, name, tier, { style,
  draw(c) { const f = draws[c.region]; if (f && c.voxels.cells.size) f(c.voxels, dtBounds(c.voxels), c, c.torso); } });
const MD_BLACK = '24262C', MD_WHITE = 'F2F1EC', MD_STEEL = 'B9C1CA', MD_GOLD = 'D9AE3C', MD_JEAN = 'C98A3C';
/** Pinta só a frente do tronco: f(a = distância do meio, y, x) → cor ou null. */
const mdFront = (T, t, f) => T.paint((x, y, z) => (z === t.tz1 - 1 && x >= t.tx0 && x < t.tx1 && y >= 0 && y < t.tL ? f(xcX(x), y, x) : null));
/** Gola em volta do pescoço, aberta na frente se open. */
const mdCollar = (T, t, c, h = 2, open = false) => T.box(-4, t.tL - 1, t.tz0 - 1, 4, t.tL + h, t.tz1 + (open ? 0 : 1), (x, y, z) => ((xcX(x) < 2.6 && z >= t.tz0 + 1 && z < t.tz1 - 1) || (open && xcX(x) < 2.6 && z >= t.tz0 + 1) ? null : c));
/** Frente aberta: o que aparece por dentro, com largura w embaixo e w + extra em cima. */
const mdOpen = (T, t, w, extra, inner, lapel) => mdFront(T, t, (a, y) => { const e = w + extra * Math.max(0, (y - t.tL + 7) / 7); return a < e ? inner : lapel && a < e + 1.2 && y > t.tL - 8 ? lapel : null; });
/** Barra do casaco sobre as pernas (sem saia por baixo). */
function mdTails(V, b, { side, cfg }, c, f) {
  if (getPart('bottom', cfg.bottom)?.style?.skirt) return;
  const y0 = Math.round(b.y0 * f), back = xcCape(cfg) ? 0 : 1;
  V.box(b.x0 - (side < 0 ? 1 : 0), y0, b.z0 - back, b.x1 + (side > 0 ? 1 : 0), 0, b.z1 - 1, (x, y, z) => (x >= b.x0 && x < b.x1 && z >= b.z0 ? null : c));
}
const mdSeam = (b, side, x) => (side < 0 ? x === b.x0 : x === b.x1 - 1);   // lado de fora do membro

// ---------------- parte de cima ----------------
mdWear('top', 'hoodie', 'Moletom com capuz', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, cfg }, t) {
    const dk = darken(color1, 0.76);
    mdFront(T, t, (a, y) => (y < 1 ? dk : y >= 2 && y < 6 && a < 4 - (y > 4 ? 1 : 0) ? dk : null));   // bolso canguru
    mdCollar(T, t, dk, 1); T.box(-2, t.tL - 4, t.tz1, 2, t.tL, t.tz1 + 1, (x, y) => (xcX(x) > 1 ? (y === t.tL - 4 ? color(MD_STEEL) : color(MD_WHITE)) : null));   // cordões
    if (!xcCape(cfg)) T.box(-4, t.tL - 5, t.tz0 - 2, 4, t.tL + 1, t.tz0, (x, y, z) => (z < t.tz0 - 1 && (xcX(x) > 3 || y === t.tL - 5) ? null : y === t.tL ? dk : color1));   // capuz caído
  },
  forearm(F, b, { color1 }) { F.paint((x, y) => (y === b.y0 + 3 ? darken(color1, 0.76) : null)); },
});
mdWear('top', 'graphicTee', 'Camiseta estampada', 'detailed', { shirt: 'S1', sleeves: 'short', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const logo = ['...##', '..##.', '.####', '..##.', '.##..', '##...'];   // raio
    mdFront(T, t, (a, y, x) => { if (y === t.tL - 1 && a < 3) return darken(color1, 0.72); const r = logo[t.tL - 4 - y]; return r && r[x + 3] === '#' ? color2 : null; });
  },
});
mdWear('top', 'bikerJacket', 'Jaqueta de couro', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const hi = dtLight(color1, 0.2), zip = color(MD_STEEL);
    mdOpen(T, t, 0.6, 3, color2, hi);
    mdFront(T, t, (a, y, x) => (y < 1 ? darken(color1, 0.6) : y < t.tL - 6 && x === 1 ? zip : y === 5 && x < -2 && x > t.tx0 ? zip : null));   // zíperes
    mdCollar(T, t, hi, 1, true);
  },
  arm(U, b, { color1 }) { U.paint((x, y) => (y === 0 || y === -2 ? darken(color1, 0.7) : null)); },
  forearm(F, b) { F.paint((x, y, z) => (y === b.y0 + 4 && z === b.z1 - 1 ? color(MD_STEEL) : null)); },
});
mdWear('top', 'denimJacket', 'Jaqueta jeans', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const st = color(MD_JEAN), dk = darken(color1, 0.78);
    mdFront(T, t, (a, y) => (y < 2 ? dk : a > 2 && y === t.tL - 5 ? (a > 3 && a < 4 ? color(MD_GOLD) : st) : a > 2 && a < 3 && y < t.tL - 5 ? st : null));
    mdOpen(T, t, 1.2, 1.6, color2, null); mdCollar(T, t, dtLight(color1, 0.14), 1, true);
  },
  forearm(F, b, { color1 }) { F.paint((x, y) => (y === b.y0 + 3 ? darken(color1, 0.7) : null)); },
});
mdWear('top', 'suit', 'Terno e gravata', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const w = color(MD_WHITE);
    mdOpen(T, t, -3.6, 6.6, w, darken(color1, 0.72));
    mdFront(T, t, (a, y, x) => (a < 1 && y > t.tL - 9 && y < t.tL ? (y === t.tL - 1 ? darken(color2, 0.75) : color2) : a < 1 && (y === 3 || y === 5) && x === 0 ? color(MD_BLACK) : y === t.tL - 5 && x > 2 && x < 5 ? w : null));
    mdCollar(T, t, w, 1, true);
  },
  forearm(F, b) { F.paint((x, y) => (y === b.y0 + 3 ? color(MD_WHITE) : null)); },
});
mdWear('top', 'tacticalVest', 'Colete tático', 'player', { shirt: 'S2', sleeves: 'long', sleeve: 'S2' }, {
  torso(T, b, { color1, cfg }, t) {
    const dk = darken(color1, 0.7), hi = dtLight(color1, 0.14), strap = (x) => xcX(x) > 1.5 && xcX(x) < 4;
    T.paint((x, y) => (x >= t.tx0 && x < t.tx1 && ((y >= 2 && y < t.tL - 3) || (y >= t.tL - 3 && y < t.tL && strap(x))) ? color1 : null));
    for (const [z0, z1] of [[t.tz1, t.tz1 + 1], ...(xcCape(cfg) ? [] : [[t.tz0 - 1, t.tz0]])]) T.box(t.tx0 + 1, 2, z0, t.tx1 - 1, t.tL, z1, (x, y) => (y >= t.tL - 3 ? (strap(x) ? dk : null) : y === t.tL - 6 ? dk : color1));
    for (let i = 0; i < 3; i++) T.box(-4 + i * 3, 2, t.tz1 + 1, -2 + i * 3, 6, t.tz1 + 2, (x, y) => (y === 5 ? hi : dk));   // porta-carregadores
    T.box(t.tx1 - 3, t.tL - 4, t.tz1 + 1, t.tx1 - 1, t.tL - 1, t.tz1 + 2, (x, y) => (y === t.tL - 2 && x === t.tx1 - 2 ? color('5FBF7A') : color(MD_BLACK)));   // rádio
  },
});
mdWear('top', 'labCoat', 'Jaleco', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const dk = darken(color1, 0.84);
    mdOpen(T, t, 1.1, 1.8, color2, dk); mdFront(T, t, (a, y, x) => (x > 2 && x < 5 && y >= t.tL - 7 && y < t.tL - 4 ? (y === t.tL - 5 ? (x === 3 ? color('2F6FBF') : color('C0392B')) : dk) : null));   // bolso com canetas
    mdCollar(T, t, dk, 1, true);
  },
  leg(V, b, c) { mdTails(V, b, c, c.color1, 0.55); },
});
mdWear('top', 'trackJacket', 'Agasalho esportivo', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) { mdFront(T, t, (a, y, x) => (y < 1 ? darken(color1, 0.7) : x === 0 ? color(MD_STEEL) : y === t.tL - 5 || y === t.tL - 7 ? color2 : null)); mdCollar(T, t, color2, 1); },
  arm(U, b, { color2, side }) { U.paint((x, y, z) => (mdSeam(b, side, x) && (z === -1 || z === 1) ? color2 : null)); },
  forearm(F, b, { color2, side }) { F.paint((x, y, z) => (y > b.y0 + 3 && mdSeam(b, side, x) && (z === -1 || z === 1) ? color2 : null)); },
});
const mdPlaid = (c1, c2) => { const m = mix(c1, c2, 0.5); return (u, y) => { const v = (u + 60) % 4 === 0, h = (y + 60) % 4 === 0; return v && h ? c2 : v || h ? m : null; }; };
mdWear('top', 'plaidShirt', 'Camisa xadrez', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const p = mdPlaid(color1, color2); T.paint((x, y, z) => (y >= t.tL || y < 0 ? null : z === t.tz1 - 1 && x === 0 ? darken(color1, 0.62) : p(x === t.tx0 || x === t.tx1 - 1 ? z : x, y)));
    mdOpen(T, t, -4, 5.5, color(MD_WHITE), null); mdCollar(T, t, darken(color1, 0.8), 1, true);
  },
  arm(U, b, { color1, color2 }) { const p = mdPlaid(color1, color2); U.paint((x, y, z) => p(x === b.x0 || x === b.x1 - 1 ? z : x, y)); },
  forearm(F, b, { color1, color2 }) { const p = mdPlaid(color1, color2); F.paint((x, y, z) => (y < b.y0 + 3 ? null : p(x === b.x0 || x === b.x1 - 1 ? z : x, y))); },
});
const mdQuilt = (c) => (x, y) => ((y + 60) % 4 === 0 ? darken(c, 0.68) : (y + 60) % 4 === 3 ? dtLight(c, 0.16) : null);
mdWear('top', 'pufferJacket', 'Jaqueta puffer', 'player', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1, color2 }, t) {
    const q = mdQuilt(color1); T.paint((x, y, z) => (y >= t.tL || y < 1 ? null : z === t.tz1 - 1 && x === 0 ? color2 : q(x, y)));
    T.box(t.tx0, 1, t.tz1, t.tx1, t.tL - 1, t.tz1 + 1, (x, y) => ((y + 60) % 4 === 0 ? null : x === 0 ? color2 : q(x, y) || color1)); mdCollar(T, t, color1, 2);
  },
  arm(U, b, { color1 }) { U.paint(mdQuilt(color1)); }, forearm(F, b, { color1 }) { const q = mdQuilt(color1); F.paint((x, y) => (y < b.y0 + 3 ? null : q(x, y))); },
});

// ---------------- parte de baixo ----------------
const mdJean = (V, b, { color1, color2, side, cfg }, cuff = true) => {
  const h = b.y0 + xcBoot(cfg), st = color(MD_JEAN);
  V.paint((x, y, z) => (y < h || y > 0 ? null : cuff && y < h + 2 ? dtLight(color1, 0.38) : mdSeam(b, side, x) && z === 0 ? st : z === b.z0 && y > -6 && y < -1 && x > b.x0 && x < b.x1 - 1 ? (y === -2 ? st : darken(color1, 0.8)) : z >= b.z1 - 2 && y > b.y0 * 0.55 && y < -4 && x > b.x0 && x < b.x1 - 1 ? dtLight(color1, 0.1) : null));
};
mdWear('bottom', 'jeans', 'Calça jeans', 'detailed', { pants: 'I1', belt: 'I2', buckle: 'O' }, { leg: (V, b, c) => mdJean(V, b, c) });
mdWear('bottom', 'rippedJeans', 'Jeans rasgado', 'detailed', { pants: 'I1', belt: 'I2', buckle: 'O' }, { leg(V, b, c) {
  mdJean(V, b, c, false); const k = Math.round(b.y0 * (c.side < 0 ? 0.48 : 0.4)), n = c.side < 0 ? 3 : 2;
  V.paint((x, y, z) => (z >= b.z1 - 2 && y >= k && y < k + n && x > b.x0 && x < b.x1 - 1 ? ((y - k) === 1 ? color(MD_WHITE) : c.skin) : null));
} });
mdWear('bottom', 'cargoPants', 'Calça cargo', 'player', { pants: 'I1', belt: 'I2', buckle: 'M' }, { leg(V, b, { color1, side, cfg }) {
  const y0 = Math.round(b.y0 * 0.55), dk = darken(color1, 0.76), x = side < 0 ? b.x0 - 1 : b.x1, h = b.y0 + xcBoot(cfg);
  V.box(x, y0, -2, x + 1, y0 + 6, 2, (a, y, z) => (y === y0 + 4 || z === -2 ? dk : color1)); V.paint((a, y) => (y === h || y === y0 - 2 ? dk : null));
} });
mdWear('bottom', 'trackPants', 'Calça de moletom', 'detailed', { pants: 'I1', belt: 'I1' }, { leg(V, b, { color1, color2, side, cfg }) { const h = b.y0 + xcBoot(cfg); V.paint((x, y, z) => (y < h ? null : y < h + 2 ? darken(color1, 0.72) : mdSeam(b, side, x) && (z === -1 || z === 1) ? color2 : null)); } });
mdWear('bottom', 'dressPants', 'Calça social', 'detailed', { pants: 'I1', belt: 'black', buckle: 'M' }, { leg(V, b, { color1, cfg }) { const h = b.y0 + xcBoot(cfg), m = (b.x0 + b.x1) >> 1; V.paint((x, y, z) => (y >= h && y < 0 && z === b.z1 - 2 && x === m ? dtLight(color1, 0.2) : y === h ? darken(color1, 0.7) : null)); } });
mdWear('bottom', 'denimShorts', 'Short jeans', 'detailed', { pants: 'I1', pantsLength: 0.36, belt: 'I2', buckle: 'O' }, { leg(V, b, { color1, side }) {
  const y0 = Math.round(b.y0 * 0.36); V.paint((x, y, z) => (y >= y0 && y < y0 + 1 ? color(MD_WHITE) : y > y0 && y < 0 && mdSeam(b, side, x) && z === 0 ? color(MD_JEAN) : y > -5 && y < -1 && z === b.z0 && x > b.x0 && x < b.x1 - 1 ? darken(color1, 0.8) : null));
} });
mdWear('bottom', 'schoolSkirt', 'Saia xadrez pregueada', 'player', { pants: 'skin', skirt: ['I1', 0.3], belt: 'I1' }, { skirt(V, b, { color1, color2 }) {
  const { rows, y0 } = dtPleats(V, color1, 2, []), m = mix(color1, color2, 0.6);
  V.paint((x, y, z) => { const e = rows.get(y), u = (x === e.x0 || x === e.x1 - 1 ? z : x) + 60; return y - y0 === 1 || y - y0 === 4 ? color2 : u % 6 === 0 ? m : null; });
} });
mdWear('bottom', 'camoPants', 'Calça camuflada', 'player', { pants: 'I1', belt: 'black', buckle: 'M' }, { leg(V, b, { color1, color2, side, cfg }) {
  const h = b.y0 + xcBoot(cfg), tones = [color1, darken(color1, 0.7), color2, color1]; V.paint((x, y, z) => (y < h || y > 0 ? null : tones[Math.floor(hash((x + 40) >> 1, (y + 80 + (x & 1)) >> 1, (z + 40) >> 1, side + 5) * 4)]));
} });

// ---------------- sapatos e luvas ----------------
const mdShoe = (id, name, tier, style, f) => mdWear('shoes', id, name, tier, style, { leg(V, b, c) { f(V, b, c, b.y0); } });
/** Cadarço branco na frente, de y0 a y1. */
const mdLaces = (b, x, y, z, y0, y1) => z >= b.z1 - 2 && y >= y0 && y < y1 && (y - y0) % 2 === 0 && x > b.x0 && x < b.x1 - 1;
mdShoe('sneakers', 'Tênis', 'detailed', { boots: ['Z', 4] }, (V, b, { color1, side }, g) => V.paint((x, y, z) => (y === g ? color(MD_WHITE) : y >= g + 4 ? null : z === b.z1 - 1 && y === g + 1 ? color(MD_WHITE) : mdLaces(b, x, y, z, g + 2, g + 4) ? color(MD_WHITE) : mdSeam(b, side, x) && y - g - 1 === ((z + 40) % 3) ? dtLight(color1, 0.6) : null)));
mdShoe('highTops', 'Tênis de cano alto', 'detailed', { boots: ['Z', 7] }, (V, b, { color1, side }, g) => V.paint((x, y, z) => (y === g || (z === b.z1 - 1 && y === g + 1) ? color(MD_WHITE) : y >= g + 7 ? null : mdLaces(b, x, y, z, g + 2, g + 7) ? color(MD_WHITE) : mdSeam(b, side, x) && (y === g + 4 || y === g + 5) && (z === 0 || z === -1) ? color(MD_WHITE) : y === g + 1 ? darken(color1, 0.6) : null)));
mdShoe('combatBoots', 'Coturno', 'player', { boots: ['Z', 11] }, (V, b, { color1 }, g) => {
  V.paint((x, y, z) => (y === g ? darken(color1, 0.35) : y > g + 11 ? null : mdLaces(b, x, y, z, g + 3, g + 10) ? darken(MD_STEEL, 0.85) : y === g + 10 ? darken(color1, 0.6) : null));
  V.box(b.x0, g, b.z1 - 1, b.x1, g + 3, b.z1, (x, y) => (y === g ? darken(color1, 0.35) : dtLight(color1, y === g + 2 ? 0.2 : 0.08)));   // biqueira
});
mdShoe('dressShoes', 'Sapato social', 'detailed', { boots: ['Z', 3] }, (V, b, { color1 }, g) => V.paint((x, y, z) => (y === g ? darken(color1, 0.45) : z === b.z1 - 1 && y === g + 1 && x > b.x0 && x < b.x1 - 1 ? dtLight(color1, 0.35) : null)));
mdShoe('slides', 'Chinelo com meia', 'detailed', { barefoot: true }, (V, b, { color1 }, g) => V.paint((x, y, z) => (y === g ? darken(color1, 0.6) : y < g + 3 && z >= b.z1 - 3 && z < b.z1 - 1 ? color1 : y < g + 8 ? (y === g + 6 ? color1 : color(MD_WHITE)) : null)));
mdWear('gloves', 'tacticalGloves', 'Luvas táticas', 'detailed', { gloves: 'L' }, { forearm(F, b, { color1 }) {
  F.paint((x, y) => (y >= b.y0 && y < b.y0 + 5 ? (y === b.y0 + 4 ? darken(color1, 0.6) : color1) : null)); F.box(b.x0 + 1, b.y0 + 1, b.z1 - 1, b.x1 - 1, b.y0 + 3, b.z1, darken(color1, 0.5));
} });
mdWear('gloves', 'boxingGloves', 'Luvas de boxe', 'player', { gloves: 'L' }, { forearm(F, b, { color1, side }) {
  F.box(b.x0 - (side < 0 ? 1 : 0), b.y0 - 1, b.z0 - 1, b.x1 + (side > 0 ? 1 : 0), b.y0 + 4, b.z1 + 1, (x, y, z) => (z === b.z1 && y === b.y0 + 2 ? darken(color1, 0.7) : y === b.y0 + 3 && z === b.z1 ? dtLight(color1, 0.25) : color1));
  F.paint((x, y) => (y >= b.y0 + 4 && y < b.y0 + 6 ? color(MD_WHITE) : null));
} });
mdWear('gloves', 'wristwatch', 'Relógio de pulso', 'detailed', {}, { forearm(F, b, { color1, side }) { if (side > 0) F.box(b.x0, b.y0 + 3, b.z0, b.x1, b.y0 + 5, b.z1, (x, y, z) => (x === b.x1 - 1 && z > b.z0 && z < b.z1 - 1 ? (y === b.y0 + 4 ? color('8FD8F2') : color(MD_BLACK)) : color1)); } });

// ---------------- chapéus ----------------
const mdHat = (id, name, tier, d) => mdAdd('headwear', id, name, tier, { draw: (c) => d(c.voxels, c.color1, c.color2, c) });
/** Casco arredondado de y0 para cima. c(x, y, z) → cor ou null. */
const mdDome = (H, y0, g, c, top = 10.4) => { for (let x = -12; x < 12; x++) for (let y = y0; y < 21; y++) for (let z = -12; z < 12; z++) if (!cellInHead(x, y, z) && headSdf(x, y, z, 8.6 + g, top, 7.8 + g, 5) <= 0) { const k = typeof c === 'function' ? c(x, y, z) : c; if (k) H.set(x, y, z, k); } };
function mdCap(H, c1, c2, dir) {   // boné; dir 1 = aba na frente, -1 = para trás
  trim(H, 13);
  const dk = darken(c1, 0.82), hole = (x, y, z) => dir < 0 && z > 6 && y < 16 && xcX(x) < 3.5;
  mdDome(H, 13, 1, (x, y, z) => (hole(x, y, z) ? null : y === 13 ? dk : Math.abs(x + 0.5) < 0.6 || (z === 0 && y > 14) ? dk : c1));
  H.box(-1, 18, -1, 1, 20, 1, c2);
  for (let i = 0; i < 6; i++) { const w = i < 3 ? 7 : i < 5 ? 6 : 4, z = dir > 0 ? 9 + i : -11 - i; H.box(-w, i > 3 ? 12 : 13, z, w, i > 3 ? 13 : 14, z + 1, c2); }
  if (dir < 0) H.box(-4, 13, 8, 4, 14, 10, c2);   // regulador na testa
}
mdHat('baseballCap', 'Boné', 'detailed', (H, c1, c2) => { mdCap(H, c1, c2, 1); H.box(-2, 15, 8, 2, 18, 10, (x, y) => ((y === 16) === (xcX(x) > 1) ? color(MD_WHITE) : null)); });
mdHat('backwardsCap', 'Boné para trás', 'detailed', (H, c1, c2) => mdCap(H, c1, c2, -1));
mdHat('bucketHat', 'Chapéu bucket', 'detailed', (H, c1, c2) => {
  trim(H, 13); mdDome(H, 14, 1, (x, y) => (y < 16 ? c2 : c1), 10);
  for (let k = 0; k < 3; k++) for (let x = -14; x < 14; x++) for (let z = -13; z < 13; z++) { const d = Math.max(Math.abs(x + 0.5) - 9, Math.abs(z + 0.5) - 8, (Math.abs(x + 0.5) + Math.abs(z + 0.5) - 14.5) * 0.7); if (d > k - 0.6 && d <= k + 1 && !cellInHead(x, 14 - k, z)) H.set(x, 14 - k, z, k === 2 ? darken(c1, 0.8) : c1); }
});
mdHat('hardHat', 'Capacete de obra', 'detailed', (H, c1, c2) => {
  trim(H, 13); mdDome(H, 14, 1.4, (x, y) => (xcX(x) < 1.6 ? dtLight(c1, 0.2) : c1), 10.8); H.box(-2, 18, -6, 2, 20, 5, dtLight(c1, 0.2));
  for (let x = -12; x < 12; x++) for (let z = -11; z < 13; z++) if (headSdf(x, 12, z, 11.4, 12, z > 0 ? 12 : 10, 6) <= 0 && !cellInHead(x, 13, z)) H.set(x, 13, z, darken(c1, 0.86));
  H.box(-2, 14, 9, 2, 17, 11, (x, y) => (xcX(x) < 1 && y === 15 ? color('FFF2A6') : c2));   // lanterna
});
mdHat('tacticalHelmet', 'Capacete tático', 'player', (H, c1, c2) => {
  const open = (x, y, z) => (z > 0 && y < 13) || (y < 7) || (Math.abs(z) < 4 && y < 9);
  trim(H, 7, (x, y, z) => (y < 13 && z > 0) || (y < 9 && Math.abs(z) < 4));
  mdDome(H, 6, 1.4, (x, y, z) => (open(x, y, z) ? null : y === 13 && z > 0 ? c2 : c1), 10.8);
  for (const s of [-1, 1]) H.box(s < 0 ? -12 : 10, 12, -5, s < 0 ? -10 : 12, 14, 5, darken(c2, 0.7));   // trilhos
  H.box(-2, 14, 9, 2, 18, 11, darken(c2, 0.6)); H.box(-7, 14, 9, 7, 17, 10, (x, y) => (xcX(x) < 2 ? null : y === 16 ? color(MD_BLACK) : color('4A5A68')));   // suporte e óculos de proteção
});
mdHat('policeCap', 'Quepe', 'player', (H, c1, c2) => {
  trim(H, 14); mdDome(H, 14, 1, (x, y) => (y < 17 ? color(MD_BLACK) : null), 12);
  for (let y = 17; y < 21; y++) { const r = y === 20 ? 0 : 1 + (y - 17) * 0.8; for (let x = -13; x < 13; x++) for (let z = -13; z < 13; z++) if (headSdf(x, 12, z, 9.6 + r, 12, 9 + r, 6) <= 0) H.set(x, y, z, y === 17 ? darken(c1, 0.8) : c1); }
  for (let i = 0; i < 4; i++) H.box(-7 + (i >> 1), i > 1 ? 13 : 14, 9 + i, 7 - (i >> 1), i > 1 ? 14 : 15, 10 + i, color(MD_BLACK));
  H.box(-2, 15, 10, 2, 19, 12, (x, y) => (y === 15 && xcX(x) > 1 ? null : xcX(x) < 1 && y === 17 ? c2 : color(MD_GOLD)));   // distintivo
});
mdHat('motoHelmet', 'Capacete de moto', 'player', (H, c1, c2) => {
  const face = (x, y, z) => z >= 4 && y >= 3 && y < 12 && xcX(x) <= 7;
  trim(H, -40, (x, y, z) => (z < -8 && y < 0) || (inBangs(x, y, z) && y < 12 && y > 4 && xcX(x) < 6.6));
  mdDome(H, 0, 2, (x, y, z) => (face(x, y, z) ? null : xcX(x) > 2 && xcX(x) < 4 && y > 11 ? c2 : y < 2 ? darken(c1, 0.7) : c1), 11);
  H.box(-8, 12, 10, 8, 16, 12, (x, y, z) => (z > 10 && (y === 12 || xcX(x) > 7) ? null : y === 15 ? color('5A6A7A') : color(MD_BLACK)));   // viseira levantada
});
mdHat('fedora', 'Fedora', 'detailed', (H, c1, c2) => {
  trim(H, 14);
  for (let x = -14; x < 14; x++) for (let z = -13; z < 14; z++) if (Math.hypot((x + 0.5) / 13, (z + 0.5) / 12.4) <= 1) H.set(x, z > 9 ? 13 : 14, z, darken(c1, 0.86));
  mdDome(H, 15, 1, (x, y) => (y < 17 ? c2 : y > 19 && xcX(x) < 1.6 ? null : c1), 12);
});

// ---------------- óculos ----------------
const mdGlasses = (id, name, tier, d) => mdAdd('glasses', id, name, tier, { draw: (c) => { if (!GLASSES_HIDDEN_BY.has(c.cfg.headwear)) d(c.voxels, c.color1); } });
mdGlasses('aviator', 'Aviador', 'detailed', (H, c) => {
  const rows = ['FFFFFFF', 'FGLLLLF', 'FLLLLLF', 'FLLLLLF', '.FLLLF.', '..FFF..'], lens = mix('2E3A3A', c, 0.2);
  for (const s of [-1, 1]) { lensFrame(H, rows, s, c, lens, c); temple(H, s, c); }
  for (const x of [-1, 0]) { H.set(x, 9, HZ + 1, c); H.set(x, 7, HZ + 1, c); }
});
mdGlasses('techVisor', 'Visor tecnológico', 'player', (H, c) => {
  const glow = color('59E0F2'); for (const s of [-1, 1]) temple(H, s, c);
  H.box(-8, 5, HZ + 1, 8, 10, HZ + 2, (x, y) => (y === 9 || y === 5 ? c : darken(MD_BLACK, 0.8)));
  H.box(-6, 7, HZ + 1, 6, 8, HZ + 2, glow, true);
});

// ---------------- acessórios da cabeça ----------------
const mdHead = (id, name, tier, draw, extra) => mdAdd('headAccessory', id, name, tier, { layer: 3, draw, ...extra });
const mdOwn = (cfg, natural) => color(cfg.accessoryColor2 || natural);
function mdPhones({ voxels: H, color1, cfg, muzzle }, mic) {
  const own = mdOwn(cfg, 'C0392B'); let top = 16; while (top < 20 && H.has(0, top, -1)) top++;
  let k = 0; for (const s of [-1, 1]) for (let y = 4; y < 14; y += 3) while (k < 2 && H.has(s < 0 ? -9 - k : 8 + k, y, 0)) k++;
  const X = 8 + k;
  H.box(-X - 1, top, -2, X + 1, top + 1, 1, color1);
  for (const s of [-1, 1]) {
    const bx = (a0, y0, z0, a1, y1, z1, c) => H.box(s < 0 ? -a1 : a0, y0, z0, s < 0 ? -a0 : a1, y1, z1, c);
    bx(X, 11, -2, X + 1, top + 1, 1, color1); bx(X, 4, -4, X + 2, 11, 3, (x, y, z) => ((y === 4 || y === 10) && (z === -4 || z === 2) ? null : darken(color1, 0.8))); bx(X + 2, 5, -3, X + 3, 10, 2, own);
  }
  if (mic) {   // com focinho, o microfone fica ao lado dele, mais à frente
    let a = 2, d = 0; if (muzzle) { while (a < 5 && muzzle(-1 - a, 1) > 1) a++; d = Math.min(4, Math.round(muzzle(-1, 2) * 0.6)); }
    H.line(-X - 0.5, 4, 2, -a - 4 + 0.5, 2, HZ + 1 + d, 0.6, 0.6, color1); H.box(-a - 4, 1, HZ + 1 + d, -a - 1, 3, HZ + 2 + d, darken(color1, 0.7));
  }
}
mdHead('headphones', 'Fones de ouvido', 'player', (c) => mdPhones(c, false));
mdHead('headset', 'Headset com microfone', 'player', (c) => mdPhones(c, true), { fitsMuzzle: true });
/** Cobre o focinho inteiro, até o nariz, com 1 voxel de pano por fora (e as laterais dos degraus). c(x, y) → cor. */
function mdMuzzle(H, muzzle, c) {
  const on = (x, y) => { const a = x < 0 ? -1 - x : x; return y >= 0 && (y < 4 ? a < 6 && (y > 0 || a < 5) : y < 6 && a < (y === 4 ? 3 : 2) && muzzle(x, y) > 0); };
  for (let x = -6; x < 6; x++) for (let y = 0; y < 6; y++) if (on(x, y)) {
    const d = muzzle(x, y), far = Math.max(d, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (on(x + a, y + b) ? muzzle(x + a, y + b) : 0)));
    for (let z = HZ + d; z <= HZ + far; z++) H.set(x, y, z, c(x, y, on(x, y + 1)));
  }
}
/** Tiras que prendem a máscara pelos lados da cabeça. */
const mdStrap = (H, c, ys) => { for (const s of [-1, 1]) for (const y of ys) for (let z = 0; z < HZ + 1; z++) { let k = 0; while (k < 3 && H.has(s < 0 ? -9 - k : 8 + k, y, z)) k++; if (k < 2) H.set(s < 0 ? -9 - k : 8 + k, y, z, c); } };
mdHead('faceMask', 'Máscara de pano', 'detailed', ({ voxels: H, cfg, muzzle }) => {
  const c = mdOwn(cfg, '3B3F4A');
  if (muzzle) { mdMuzzle(H, muzzle, (x, y, in_) => (in_ ? c : darken(c, 0.8))); mdStrap(H, darken(c, 0.8), [3]); return; }
  H.box(-6, 0, HZ, 6, 4, HZ + 1, (x, y) => (y === 0 && xcX(x) > 5 ? null : y === 3 ? darken(c, 0.8) : c)); H.box(-3, 1, HZ + 1, 3, 4, HZ + 2, c); mdStrap(H, darken(c, 0.8), [3]);
}, { fitsMuzzle: true });
mdHead('gasMask', 'Máscara de gás', 'player', ({ voxels: H, color1, cfg, muzzle }) => {
  const c = color1, f = mdOwn(cfg, '7D8691');
  if (muzzle) {   // moldada ao focinho: respirador na ponta e um filtro de cada lado
    mdMuzzle(H, muzzle, () => c);
    const D = Math.max(...[0, 1, 2, 3].map((y) => muzzle(0, y))), z0 = HZ + 1 + D, zf = HZ + 1 + Math.floor(D / 3); let a = 3; while (a < 5 && muzzle(a, 1) > D / 2) a++;
    H.box(-2, 0, z0, 2, 3, z0 + 2, (x, y) => (y & 1 ? darken(c, 0.7) : f));
    for (const s of [-1, 1]) H.box(s < 0 ? -a - 4 : a, -1, zf, s < 0 ? -a : a + 4, 3, zf + 3, (x, y, z) => (z === zf + 2 ? f : darken(f, 0.7)));
    mdStrap(H, darken(c, 0.7), [3]); return;
  }
  H.box(-6, 0, HZ, 6, 4, HZ + 2, (x, y, z) => (xcX(x) > 5 && (y === 0 || z > HZ) ? null : c)); H.box(-2, 0, HZ + 2, 2, 4, HZ + 4, (x, y) => (y & 1 ? darken(c, 0.7) : f));
  for (const s of [-1, 1]) H.box(s < 0 ? -8 : 4, -1, HZ + 1, s < 0 ? -4 : 8, 3, HZ + 4, (x, y, z) => (z === HZ + 3 ? f : darken(f, 0.7)));   // filtros
  mdStrap(H, darken(c, 0.7), [3]);
}, { fitsMuzzle: true });

// ---------------- acessórios do corpo ----------------
const mdBody = (id, name, tier, draw) => mdAdd('bodyAccessory', id, name, tier, { draw: ({ voxels: T, ...c }) => draw(T, c.torso, c) });
const mdStraps = (T, t, c) => T.paint((x, y, z) => (z === t.tz1 - 1 && y >= 4 && y < t.tL && (x === t.tx0 + 1 || x === t.tx1 - 2) ? c : null));
mdBody('schoolBackpack', 'Mochila escolar', 'detailed', (T, t, { cfg }) => {
  const c = mdOwn(cfg, '2F6FBF'), dk = darken(c, 0.7);
  T.box(-4, 1, t.tz0 - 4, 4, t.tL, t.tz0, (x, y, z) => ((xcX(x) > 3 && (y === t.tL - 1 || z === t.tz0 - 4)) ? null : y === t.tL - 4 ? dk : c));
  T.box(-3, 2, t.tz0 - 6, 3, 7, t.tz0 - 4, (x, y) => (y === 6 ? color(MD_STEEL) : dtLight(c, 0.14))); T.box(-1, t.tL, t.tz0 - 2, 1, t.tL + 1, t.tz0 - 1, dk); mdStraps(T, t, dk);
});
mdBody('tacticalPack', 'Mochila tática', 'player', (T, t, { cfg }) => {
  const c = mdOwn(cfg, '5E6345'), dk = darken(c, 0.72), lo = darken(c, 0.86);
  T.box(-5, 1, t.tz0 - 5, 5, t.tL + 1, t.tz0, (x, y) => (y % 3 === 0 && y < t.tL - 3 ? dk : c));
  for (const s of [-1, 1]) T.box(s < 0 ? -4 : 1, 2, t.tz0 - 7, s < 0 ? -1 : 4, 7, t.tz0 - 5, (x, y) => (y === 6 ? dk : lo));
  T.box(-6, t.tL + 1, t.tz0 - 5, 6, t.tL + 4, t.tz0 - 2, (x) => (xcX(x) > 3 && xcX(x) < 4 ? dk : darken('8A8560', 0.9))); mdStraps(T, t, dk);
});
mdBody('dogTags', 'Plaquetas militares', 'detailed', (T, t) => {
  const s = color(MD_STEEL); T.paint((x, y, z) => (z === t.tz1 - 1 && y < t.tL && ((y === t.tL - 1 && xcX(x) > 1.6 && xcX(x) < 3.5) || (y === t.tL - 2 && xcX(x) > 0.6 && xcX(x) < 2)) ? s : null));
  T.box(-1, t.tL - 5, t.tz1, 1, t.tL - 2, t.tz1 + 1, (x, y) => (y === t.tL - 4 ? darken(s, 0.75) : s));
});
mdBody('badge', 'Crachá', 'detailed', (T, t, { cfg }) => {
  const c = mdOwn(cfg, '2F6FBF'); T.paint((x, y, z) => { const e = (t.tL - 1 - y) * 0.45; return z === t.tz1 - 1 && y < t.tL && y > t.tL - 7 && Math.abs(xcX(x) - (3.5 - e)) < 0.6 ? c : null; });
  T.box(-2, 1, t.tz1, 2, 6, t.tz1 + 1, (x, y) => (y === 5 ? c : y === 4 || y === 3 ? (x === -1 ? color('C98E6B') : color(MD_WHITE)) : y === 2 ? darken(MD_WHITE, 0.6) : color(MD_WHITE)));
});
const mdBelt = (T, t, c, y = 1) => T.paint((x, yy) => (yy === y && x >= t.tx0 && x < t.tx1 ? c : null));
mdBody('holster', 'Coldre na cintura', 'player', (T, t, { cfg }) => {   // vazio: a arma de fogo entra depois
  const c = mdOwn(cfg, '4A3324'), x = t.tx0; mdBelt(T, t, darken(c, 0.7));
  T.box(x, -3, t.tz1, x + 3, 3, t.tz1 + 2, (a, y) => (y === -3 && a === x + 2 ? null : y === 2 ? darken(c, 0.7) : c)); T.set(x + 1, 1, t.tz1 + 2, color(MD_GOLD));
});
mdBody('ammoBelt', 'Cartucheira', 'player', (T, t, { cfg }) => {   // atravessada no peito, com as balas
  const c = mdOwn(cfg, '3A2E28'), g = color(MD_GOLD), at = (y) => Math.round(t.tx1 - 2 - ((y - 1) / (t.tL - 2)) * (t.tx1 - t.tx0 - 3));
  for (let y = 1; y < t.tL; y++) { const x = at(y); T.box(x - 1, y, t.tz1, x + 2, y + 1, t.tz1 + 1, (a) => (y & 1 && a !== x - 1 ? g : c)); T.box(x, y, t.tz0 - 1, x + 2, y + 1, t.tz0, c); T.paint((a, b, z) => (b === y && z === t.tz1 - 1 && a >= x - 1 && a < x + 2 ? (y & 1 && a !== x - 1 ? g : c) : null)); }
});
mdBody('beltBag', 'Pochete', 'detailed', (T, t, { cfg }) => { const c = mdOwn(cfg, 'D9742C'); mdBelt(T, t, darken(c, 0.55), 2); T.box(-3, 0, t.tz1, 3, 4, t.tz1 + 2, (x, y, z) => (xcX(x) > 2 && z > t.tz1 && (y === 0 || y === 3) ? null : y === 2 ? color(MD_STEEL) : c)); });
mdBody('electricGuitar', 'Guitarra nas costas', 'player', (T, t, { cfg }) => {
  const c = mdOwn(cfg, 'C0392B'), z = t.tz0 - 3, w = color(MD_WHITE); mdStraps(T, { ...t, tx1: -99 }, color(MD_BLACK));
  const body = ['..##..##', '.###.###', '.#######', '..#####.', '..#####.', '.######.', '########', '.######.'];
  body.forEach((row, i) => [...row].forEach((ch, j) => { if (ch === '#') T.box(-4 + j, 7 - i, z, -3 + j, 8 - i, z + 2, i > 2 && i < 6 && j > 2 && j < 5 ? w : c); }));
  for (let i = 0; i < t.tL - 3; i++) T.box(0, 5 + i, z - 1, 2, 6 + i, z + 1, i > t.tL - 7 ? c : i % 3 === 0 ? color(MD_STEEL) : color('6B4423'));
});
