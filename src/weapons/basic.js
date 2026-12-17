// weapons/basic.js — as 10 armas básicas, uma por arquétipo (o id da básica é o id do arquétipo).
// Desenhadas em voxels no sistema de encaixe (veja archetypes.js), cada uma dentro do envelope do
// seu arquétipo. cor1 = metal / lâmina / madeira principal; cor2 = detalhe / empunhadura.

import { Voxels, mix, darken, hash } from 'guigo-voxel-engine';
import { registerWeapon } from './registry.js';

const lighten = (c, t = 0.35) => mix(c, 'FFFFFF', t);
const GOLD = 'C9A227';

// empunhadura enrolada (faixas alternadas) ao longo de y0..y1, seção 2×2
function handle(V, y0, y1, c, bands = true) {
  V.box(-1, y0, -1, 1, y1, 1, (x, y) => (bands && (y & 1) ? darken(c, 0.78) : c));
}
// lâmina reta de y0 a y1, largura 2·m (em z), 2 de espessura; fio claro, sulco central escuro
function blade(V, y0, y1, m, c, fuller = true) {
  V.box(-1, y0, -m, 1, y1, m, (x, y, z) => {
    if (z === -m || z === m - 1) return lighten(c, 0.38);
    if (fuller && y < y1 - 3 && m > 1 && (z === -1 || z === 0) && x === 0) return darken(c, 0.82);
    return c;
  });
}
// ponta afinando: a cada `step` voxels, a largura cai 1
function tip(V, y0, m, c, step = 2) {
  let y = y0;
  for (let w = m; w > 0; w--) { V.box(-1, y, -w, 1, y + step, w, (x, yy, z) => (z === -w || z === w - 1 ? lighten(c, 0.38) : c)); y += step; }
  return y;
}

export const BASIC_WEAPONS = [
  {
    id: 'espada1M', archetype: 'espada1M', nome: 'Espada', cores: ['C8CED6', '6B4423'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -4, -2, 1, -2, 2, (x, y, z) => (y === -4 && Math.abs(z + 0.5) > 1 ? null : darken(color1, 0.7)));   // pomo
      handle(V, -2, 2, color2);
      V.box(-1, 2, -3, 1, 3, 3, (x, y, z) => (Math.abs(z + 0.5) > 2 ? lighten(darken(color1, 0.75), 0.2) : darken(color1, 0.75)));   // guarda
      blade(V, 3, 21, 2, color1);
      tip(V, 21, 2, color1, 2);
      return { voxels: V };
    },
  },
  {
    id: 'espada2M', archetype: 'espada2M', nome: 'Montante', cores: ['B9C1CA', '3A2A2A'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -7, -2, 1, -5, 2, (x, y, z) => (y === -7 && Math.abs(z + 0.5) > 1 ? null : GOLD));   // pomo
      handle(V, -5, 2, color2);
      V.box(-1, 2, -4, 1, 4, 4, (x, y, z) => (y === 3 && Math.abs(z + 0.5) < 2.5 ? null : (Math.abs(z + 0.5) > 2.5 ? lighten(GOLD, 0.2) : GOLD)));   // guarda
      V.box(-1, 3, -1, 1, 4, 1, GOLD);
      V.box(-1, 4, -1, 1, 7, 1, darken(color1, 0.85));   // ricasso
      blade(V, 7, 33, 2, color1);
      tip(V, 33, 2, color1, 3);
      return { voxels: V };
    },
  },
  {
    id: 'escudo', archetype: 'escudo', nome: 'Escudo redondo', cores: ['8B5A2B', 'B9C1CA'],
    build({ color1, color2 }) {
      const V = new Voxels();
      // tábua redonda (face em +Z) com aro e cravos de metal
      for (let x = -9; x < 9; x++) for (let y = -9; y < 9; y++) {
        const r = Math.hypot(x + 0.5, y + 0.5);
        if (r > 8.6) continue;
        const rim = r > 7.3, stud = !rim && r > 6 && hash(Math.round(Math.atan2(y + 0.5, x + 0.5) * 2.5), 7) > 0.6 && Math.abs(r - 6.6) < 0.5;
        const plank = darken(color1, ((x + 9) >> 2) & 1 ? 0.86 : 1);
        V.set(x, y, 3, rim ? darken(color2, 0.8) : plank);
        V.set(x, y, 4, rim ? color2 : stud ? lighten(color2, 0.3) : (Math.abs(x + 0.5) < 1 || Math.abs(y + 0.5) < 1) && r < 6 ? darken(color1, 0.7) : plank);
      }
      V.ellipsoid(0, 0, 5, 2.6, 2.6, 1.6, (x, y, z) => (z >= 6 ? lighten(color2, 0.3) : color2));   // umbo
      for (const k of [...V.cells.keys()]) { const e = V.cells.get(k); if (e.z >= 7 || e.z < 3) V.cells.delete(k); }
      // alça (atravessa o punho) e suportes até a tábua
      V.box(-1, -3, -1, 1, 3, 1, (x, y) => (y & 1 ? darken('6B4423', 0.8) : '6B4423'));
      V.box(-1, -3, 1, 1, -2, 3, darken(color2, 0.7)); V.box(-1, 2, 1, 1, 3, 3, darken(color2, 0.7));
      return { voxels: V };
    },
  },
  {
    id: 'lanca', archetype: 'lanca', nome: 'Lança', cores: ['9AA3AD', '7A5230'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -14, -1, 1, -12, 1, darken(color1, 0.7));   // ponteira
      V.box(-1, -12, -1, 1, 30, 1, (x, y, z) => (y >= -2 && y < 2 ? ((y & 1) ? darken(color2, 0.6) : darken(color2, 0.75)) : darken(color2, 0.95 + 0.1 * hash(x, y >> 2, z))));
      V.box(-1, 28, -2, 1, 29, 2, GOLD);   // anel
      V.box(-1, 30, -1, 1, 32, 1, darken(color1, 0.75));   // alvado
      const profile = [2, 3, 3, 2, 2, 1, 1, 1];
      profile.forEach((w, i) => V.box(-1, 32 + i, -w, 1, 33 + i, w, (x, y, z) => (z === -w || z === w - 1 ? lighten(color1, 0.4) : color1)));
      return { voxels: V };
    },
  },
  {
    id: 'machado2M', archetype: 'machado2M', nome: 'Machado de guerra', cores: ['A9B0B8', '6B4423'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -6, -1, 1, -5, 1, darken(color1, 0.7));
      V.box(-1, -5, -1, 1, 21, 1, (x, y) => (y >= -5 && y < 2 ? ((y & 1) ? darken(color2, 0.6) : darken(color2, 0.75)) : color2));
      V.box(-1, 14, -2, 1, 22, 2, darken(color1, 0.8));   // olho
      V.box(-1, 21, -1, 1, 23, 1, darken(color1, 0.7));   // topo
      // lâmina em cunha (abre para a frente, +Z), com fio claro
      for (let z = 2; z < 9; z++) {
        const h = 2.5 + (z - 2) * 0.6;
        for (let y = Math.round(18 - h); y < Math.round(18 + h); y++) V.box(-1, y, z, 1, y + 1, z + 1, z >= 7 ? lighten(color1, 0.4) : color1);
      }
      // esporão atrás
      V.box(-1, 16, -4, 1, 20, -2, darken(color1, 0.85)); V.box(-1, 17, -4, 1, 19, -3, null);
      for (const k of [...V.cells.keys()]) { const e = V.cells.get(k); if (e.z === -4 && (e.y < 17 || e.y > 18)) V.cells.delete(k); }
      return { voxels: V };
    },
  },
  {
    id: 'arco', archetype: 'arco', nome: 'Arco curto', cores: ['8B5A2B', '3A2A1A'],
    build({ color1, color2 }) {
      const V = new Voxels();
      const pts = [[0, 2, 0], [0, 7, 1], [0, 12, 0.6], [0, 15.5, -1.8], [0, 17.5, -4.6]];
      V.curve(pts, 1.05, 0.55, (x, y, z) => darken(color1, 0.9 + 0.12 * hash(y, z, 3)));
      V.curve(pts.map(([x, y, z]) => [x, -y, z]), 1.05, 0.55, (x, y, z) => darken(color1, 0.9 + 0.12 * hash(y, z, 3)));
      handle(V, -3, 3, color2);
      for (const s of [1, -1]) V.box(-1, s > 0 ? 16 : -18, -6, 1, s > 0 ? 18 : -16, -4, darken(color2, 0.9));   // pontas (onde a corda prende)
      for (const k of [...V.cells.keys()]) { const e = V.cells.get(k); if (e.x < -2 || e.x > 1 || e.z < -6 || e.z > 2 || e.y < -19 || e.y > 18) V.cells.delete(k); }
      return { voxels: V };
    },
  },
  {
    id: 'besta', archetype: 'besta', nome: 'Besta', cores: ['6B4423', '7D8691'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -1, -2, 1, 1, 1, darken(color1, 0.8));                 // empunhadura (vertical, atravessa o punho)
      V.box(-1, -2, 1, 1, 15, 3, (x, y) => (y < 0 ? darken(color1, 0.85) : color1));   // coronha e trilho
      V.box(-1, 3, -1, 1, 8, 1, darken(color1, 0.8));                  // pega da frente (pegada secundária)
      V.box(-1, -1, -3, 1, 0, -2, color2);                                // gatilho
      // arco da besta (prod), com as pontas para trás
      for (let x = -6; x < 6; x++) { const ax = Math.abs(x + 0.5), y = 14 - (ax > 3 ? 1 : 0) - (ax > 5 ? 1 : 0); V.box(x, y, 1, x + 1, y + 1, 3, ax > 5 ? darken(color2, 0.7) : color2); }
      // corda: das pontas até a trava
      for (const s of [-1, 1]) V.line(s * 5.5, 12.5, 2.5, s * 1, 5.5, 2.5, 0.2, 0.2, 'E8E2D0');
      V.box(-1, 4, 3, 1, 6, 4, color2);   // trava
      V.box(0, 6, 3, 1, 16, 4, '8B5A2B'); V.set(0, 16, 3, lighten(color2, 0.3)); V.set(0, 17, 3, lighten(color2, 0.3));   // virote
      for (const k of [...V.cells.keys()]) { const e = V.cells.get(k); if (e.z < -3 || e.z > 3) V.cells.delete(k); }
      return { voxels: V };
    },
  },
  {
    id: 'cajado', archetype: 'cajado', nome: 'Cajado', cores: ['7A5230', '5FD4E8'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -16, -1, 1, -15, 1, darken(color1, 0.6));
      V.box(-1, -15, -1, 1, 24, 1, (x, y, z) => (y >= -2 && y < 2 ? darken(color1, (y & 1) ? 0.6 : 0.72) : darken(color1, 0.9 + 0.15 * hash(x, y >> 1, z, 5))));
      V.box(-2, 23, -2, 2, 25, 2, darken(color1, 0.8));   // copa
      for (const [x, z] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) V.box(x, 25, z, x + 1, 29, z + 1, (xx, y) => (y === 28 ? darken(color1, 0.7) : darken(color1, 0.85)));   // garras
      V.box(-1, 25, -1, 1, 29, 1, (x, y, z) => (y === 25 || y === 28 ? color2 : lighten(color2, 0.45)), true);   // gema (brilho)
      return { voxels: V };
    },
  },
  {
    id: 'adaga', archetype: 'adaga', nome: 'Adaga', cores: ['D0D6DC', '5A3A22'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -3, -1, 1, -2, 1, GOLD);
      handle(V, -2, 2, color2);
      V.box(-1, 2, -3, 1, 3, 3, (x, y, z) => (Math.abs(z + 0.5) > 2 ? lighten(GOLD, 0.2) : GOLD));
      blade(V, 3, 10, 1, color1, false);
      V.box(-1, 10, -1, 1, 12, 0, lighten(color1, 0.38)); V.box(-1, 10, 0, 1, 11, 1, color1); V.set(0, 12, -1, lighten(color1, 0.38));
      return { voxels: V };
    },
  },
  {
    id: 'varinha', archetype: 'varinha', nome: 'Varinha', cores: ['5A3A22', 'E8D06A'],
    build({ color1, color2 }) {
      const V = new Voxels();
      V.box(-1, -4, -1, 1, -3, 1, color2);
      V.box(-1, -3, -1, 1, 3, 1, (x, y) => (y === 2 ? color2 : (y & 1) ? darken(color1, 0.8) : color1));
      V.box(-1, 3, -1, 0, 13, 0, (x, y) => darken(color1, 1.1 - y * 0.02));   // haste fina
      V.box(-1, 13, -1, 1, 15, 1, (x, y, z) => (x + y + z) & 1 ? color2 : lighten(color2, 0.5), true);   // ponta (brilho)
      V.set(-1, 15, -1, lighten(color2, 0.6), true);
      return { voxels: V };
    },
  },
];

for (const def of BASIC_WEAPONS) registerWeapon(def);
