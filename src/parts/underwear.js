// parts/underwear.js — roupas de baixo (tema 'underwear': grupo próprio no criador).
//
// São peças comuns dos encaixes `top` e `bottom`, opacas e simples: pintura sobre a pele e um destaque por peça.
// Nunca entram em sorteios. A peça de baixo só pinta o quadril quando a de cima deixa a barriga à mostra.
import { color, mix, darken } from 'guigo-voxel-engine';
import { getPart } from './store.js';
import { dtBounds, dtLight } from './detail.js';
import { exAdd } from './extraHead.js';
import { xcX, xcCape } from './extraClothes.js';

const uwAdd = (slot, id, name, tier, style, draws) => exAdd(slot, { id, name, tier, theme: 'underwear', style,
  draw(c) { const f = draws[c.region]; if (f && c.voxels.cells.size) f(c.voxels, dtBounds(c.voxels), c, c.torso); } });
const uwBack = (cfg) => (xcCape(cfg) ? 0 : 1);   // com capa, sem folga atrás: a peça não atravessa o pano
const uwIn = (t, x) => x >= t.tx0 && x < t.tx1;   // só o tronco, sem os ombros

// ---------------- parte de cima ----------------
/** Faixa do peito com alças: rows acima do busto, largura das alças e cores. */
const uwBra = (T, t, { top = 0, strap = [2.5, 3.5], paint }) => {
  const y0 = Math.max(3, t.tL - 10), y1 = t.tL - 2 + top;
  T.paint((x, y, z) => {
    if (!uwIn(t, x) || y < y0 || y >= t.tL) return null;
    const a = xcX(x), front = z === t.tz1 - 1;
    if (y < y1) return front || y < y0 + 4 || (a > strap[0] && a <= strap[1]) ? paint(a, y - y0, y1 - 1 - y, front) : null;   // atrás, só a faixa e as alças
    return a > strap[0] && a <= strap[1] ? paint(a, 99, 0, front) : null;
  });
};
const uwBow = (T, y, z, c) => T.box(-2, y, z, 2, y + 1, z + 1, (x) => (xcX(x) < 1 ? darken(c, 0.75) : c));
uwAdd('top', 'bra', 'Sutiã', 'detailed', { shirt: 'skin', sleeves: 'none' }, {
  torso(T, b, { color1 }, t) { const dk = darken(color1, 0.82); uwBra(T, t, { paint: (a, up, down, front) => (up === 0 || (front && a < 1) ? dk : color1) }); },
});
uwAdd('top', 'laceBra', 'Sutiã de renda', 'player', { shirt: 'skin', sleeves: 'none' }, {
  torso(T, b, { color1, color2, cfg }, t) {
    uwBra(T, t, { paint: (a, up, down, front) => (up === 0 || (front && down === 0 && up !== 99) ? (Math.floor(a) & 1 ? color2 : mix(color1, color2, 0.5)) : up === 1 && Math.floor(a) & 1 ? mix(color1, color2, 0.5) : color1) });
    if (!cfg.breasts) uwBow(T, Math.max(3, t.tL - 10), t.tz1, color2);
  },
});
uwAdd('top', 'sportsBra', 'Top esportivo', 'detailed', { shirt: 'skin', sleeves: 'none' }, {
  torso(T, b, { color1, color2 }, t) { uwBra(T, t, { top: 1, strap: [1.5, 4], paint: (a, up) => (up < 2 ? color2 : color1) }); },
});
uwAdd('top', 'undershirt', 'Regata de baixo', 'detailed', { shirt: 'S1', sleeves: 'none' }, {
  torso(T, b, { color1, skin }, t) {   // canelada, com cavas
    T.paint((x, y, z) => { if (!uwIn(t, x) || y >= t.tL) return null; const a = xcX(x); return (y >= t.tL - 2 && a > 4) || (y === t.tL - 1 && a < 2) ? skin : y === 0 ? darken(color1, 0.82) : (x + 40) % 2 && z >= t.tz1 - 1 ? darken(color1, 0.93) : color1; });
  },
});
uwAdd('top', 'camisole', 'Camisola de alcinha', 'player', { shirt: 'S1', sleeves: 'none' }, {
  torso(T, b, { color1, color2, skin }, t) {
    T.paint((x, y) => { if (!uwIn(t, x) || y >= t.tL) return null; const a = xcX(x); return y >= t.tL - 2 ? (a > 2.5 && a < 4 ? color1 : skin) : y === t.tL - 3 ? (Math.floor(a) & 1 ? color2 : mix(color1, color2, 0.5)) : color1; });
  },
  leg(V, b, { color1, color2, side, cfg }) {   // barra solta sobre a coxa, com renda na ponta
    if (getPart('bottom', cfg.bottom)?.style?.skirt) return;
    const y0 = Math.round(b.y0 * 0.32);
    V.box(b.x0 - (side < 0 ? 1 : 0), y0, b.z0 - uwBack(cfg), b.x1 + (side > 0 ? 1 : 0), 0, b.z1, (x, y, z) => (x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1 - 1 ? null : y === y0 ? ((x + z + 80) & 1 ? color2 : mix(color1, color2, 0.5)) : color1));
  },
});
uwAdd('top', 'thermalShirt', 'Camisa térmica', 'detailed', { shirt: 'S1', sleeves: 'long', sleeve: 'S1' }, {
  torso(T, b, { color1 }, t) { T.paint((x, y, z) => (y === t.tL - 1 && xcX(x) < 3 ? darken(color1, 0.8) : z === t.tz1 - 1 && xcX(x) < 1 && y > t.tL - 7 && y < t.tL ? (y & 1 ? dtLight(color1, 0.4) : darken(color1, 0.85)) : null)); },
  forearm(F, b, { color1 }) { F.paint((x, y) => (y === b.y0 + 3 ? darken(color1, 0.8) : null)); },
});

// ---------------- parte de baixo ----------------
/** Quadril: três fileiras do tronco e o fundo entre as pernas. waist = cor do elástico. */
const uwHips = (T, t, cfg, c, waist, low = -2) => {
  if (getPart('top', cfg.top)?.style?.shirt === 'skin') T.paint((x, y) => (uwIn(t, x) && y >= 0 && y < 3 ? (y === 2 ? waist : c) : null));
  T.box(-1, low, t.tz0 + 1, 1, 0, t.tz1 - 1, darken(c, 0.88));
};
/** Peça curta: cobre as fileiras de cima da perna; cut = quanto a cava sobe para o lado de fora. */
const uwBrief = (id, name, tier, rows, cut, hem, waist) => uwAdd('bottom', id, name, tier, { pants: 'skin' }, {
  torso(T, b, c, t) { uwHips(T, t, c.cfg, c.color1, waist(c)); if (id === 'lacePanties' && getPart('top', c.cfg.top)?.style?.shirt === 'skin') uwBow(T, 2, t.tz1, c.color2); },
  leg(V, b, c) { V.paint((x, y) => { const low = -rows + (cut ? Math.floor((c.side < 0 ? b.x1 - 1 - x : x - b.x0) * cut) : 0); return y < low ? null : y === low ? hem(c, x) : c.color1; }); },
});
uwBrief('briefs', 'Cueca slip', 'detailed', 3, 0.4, (c) => c.color2, (c) => c.color2);
uwBrief('panties', 'Calcinha', 'detailed', 3, 0.4, (c) => darken(c.color1, 0.82), (c) => darken(c.color1, 0.82));
uwBrief('lacePanties', 'Calcinha de renda', 'player', 4, 0.4, (c, x) => (x & 1 ? c.color2 : mix(c.color1, c.color2, 0.5)), (c) => mix(c.color1, c.color2, 0.5));
uwAdd('bottom', 'boxers', 'Cueca boxer', 'detailed', { pants: 'I1', pantsLength: 0.34 }, {
  torso(T, b, c, t) { uwHips(T, t, c.cfg, c.color1, c.color2); },
  leg(V, b, { color1 }) { const y0 = Math.ceil(b.y0 * 0.34); V.paint((x, y) => (y < y0 ? null : y === y0 ? darken(color1, 0.75) : color1)); },
});
uwAdd('bottom', 'heartBoxers', 'Samba-canção de corações', 'player', { pants: 'I1', pantsLength: 0.42 }, {
  torso(T, b, c, t) { uwHips(T, t, c.cfg, c.color1, darken(c.color1, 0.85)); },
  leg(V, b, { color1, color2, side, cfg }) {
    const y0 = Math.round(b.y0 * 0.42), heart = ['#.#', '###', '.#.'], hx = Math.floor((b.x0 + b.x1 - 3) / 2), hy = y0 + (side > 0 ? 6 : 4);
    V.box(b.x0 - (side < 0 ? 1 : 0), y0, b.z0 - uwBack(cfg), b.x1 + (side > 0 ? 1 : 0), 0, b.z1, (x, y, z) => (y === y0 ? darken(color1, 0.85)
      : (z === b.z1 - 1 || z === b.z0 - 1) && heart[hy - y] && heart[hy - y][x - hx] === '#' ? color2 : color1));   // soltinha, um coração por perna
  },
});
uwAdd('bottom', 'bloomers', 'Calçola antiga', 'player', { pants: 'skin' }, {
  torso(T, b, c, t) { uwHips(T, t, c.cfg, c.color1, c.color2); },
  leg(V, b, { color1, color2, side, cfg }) {   // bufante, com fita e babado
    const y0 = Math.round(b.y0 * 0.5);
    V.box(b.x0 - (side < 0 ? 1 : 0), y0, b.z0 - uwBack(cfg), b.x1 + (side > 0 ? 1 : 0), 0, b.z1, (x, y, z) => (y === y0 + 1 ? color2 : y === y0 && (x + z + 80) % 2 ? null : (x + z + 80) % 3 === 0 ? darken(color1, 0.9) : color1));
  },
});
uwAdd('bottom', 'longJohns', 'Ceroula', 'detailed', { pants: 'I1' }, {
  torso(T, b, c, t) { uwHips(T, t, c.cfg, c.color1, darken(c.color1, 0.8)); },
  leg(V, b, { color1 }) { V.paint((x, y, z) => (y === b.y0 + 3 || y === b.y0 + 4 ? darken(color1, 0.8) : null)); },
});
uwAdd('bottom', 'tights', 'Meia-calça', 'detailed', { pants: 'I1' }, {
  torso(T, b, c, t) { uwHips(T, t, c.cfg, c.color1, darken(c.color1, 0.7)); },
  leg(V, b, { color1 }) { const m = (b.x0 + b.x1) >> 1; V.paint((x, y, z) => (z >= b.z1 - 2 && x === m && y > b.y0 + 3 ? dtLight(color1, 0.12) : color1)); },
});
