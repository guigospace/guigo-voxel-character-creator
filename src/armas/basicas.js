// armas/basicas.js — as 10 armas básicas, uma por arquétipo (o id da básica é o id do arquétipo).
// Desenhadas em voxels no sistema de encaixe (veja arquetipos.js), cada uma dentro do envelope do
// seu arquétipo. cor1 = metal / lâmina / madeira principal; cor2 = detalhe / empunhadura.

import { Voxels, misturar, escurecer, hash } from 'guigo-voxel-engine';
import { registrarArma } from './registro.js';

const claro = (c, t = 0.35) => misturar(c, 'FFFFFF', t);
const OURO = 'C9A227';

// empunhadura enrolada (faixas alternadas) ao longo de y0..y1, seção 2×2
function cabo(V, y0, y1, c, faixas = true) {
  V.caixa(-1, y0, -1, 1, y1, 1, (x, y) => (faixas && (y & 1) ? escurecer(c, 0.78) : c));
}
// lâmina reta de y0 a y1, largura 2·m (em z), 2 de espessura; fio claro, sulco central escuro
function lamina(V, y0, y1, m, c, sulco = true) {
  V.caixa(-1, y0, -m, 1, y1, m, (x, y, z) => {
    if (z === -m || z === m - 1) return claro(c, 0.38);
    if (sulco && y < y1 - 3 && m > 1 && (z === -1 || z === 0) && x === 0) return escurecer(c, 0.82);
    return c;
  });
}
// ponta afinando: a cada `passo` voxels, a largura cai 1
function ponta(V, y0, m, c, passo = 2) {
  let y = y0;
  for (let w = m; w > 0; w--) { V.caixa(-1, y, -w, 1, y + passo, w, (x, yy, z) => (z === -w || z === w - 1 ? claro(c, 0.38) : c)); y += passo; }
  return y;
}

export const BASICAS = [
  {
    id: 'espada1M', arquetipo: 'espada1M', nome: 'Espada', cores: ['C8CED6', '6B4423'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -4, -2, 1, -2, 2, (x, y, z) => (y === -4 && Math.abs(z + 0.5) > 1 ? null : escurecer(cor1, 0.7)));   // pomo
      cabo(V, -2, 2, cor2);
      V.caixa(-1, 2, -3, 1, 3, 3, (x, y, z) => (Math.abs(z + 0.5) > 2 ? claro(escurecer(cor1, 0.75), 0.2) : escurecer(cor1, 0.75)));   // guarda
      lamina(V, 3, 21, 2, cor1);
      ponta(V, 21, 2, cor1, 2);
      return { voxels: V };
    },
  },
  {
    id: 'espada2M', arquetipo: 'espada2M', nome: 'Montante', cores: ['B9C1CA', '3A2A2A'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -7, -2, 1, -5, 2, (x, y, z) => (y === -7 && Math.abs(z + 0.5) > 1 ? null : OURO));   // pomo
      cabo(V, -5, 2, cor2);
      V.caixa(-1, 2, -4, 1, 4, 4, (x, y, z) => (y === 3 && Math.abs(z + 0.5) < 2.5 ? null : (Math.abs(z + 0.5) > 2.5 ? claro(OURO, 0.2) : OURO)));   // guarda
      V.caixa(-1, 3, -1, 1, 4, 1, OURO);
      V.caixa(-1, 4, -1, 1, 7, 1, escurecer(cor1, 0.85));   // ricasso
      lamina(V, 7, 33, 2, cor1);
      ponta(V, 33, 2, cor1, 3);
      return { voxels: V };
    },
  },
  {
    id: 'escudo', arquetipo: 'escudo', nome: 'Escudo redondo', cores: ['8B5A2B', 'B9C1CA'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      // tábua redonda (face em +Z) com aro e cravos de metal
      for (let x = -9; x < 9; x++) for (let y = -9; y < 9; y++) {
        const r = Math.hypot(x + 0.5, y + 0.5);
        if (r > 8.6) continue;
        const aro = r > 7.3, cravo = !aro && r > 6 && hash(Math.round(Math.atan2(y + 0.5, x + 0.5) * 2.5), 7) > 0.6 && Math.abs(r - 6.6) < 0.5;
        const tabua = escurecer(cor1, ((x + 9) >> 2) & 1 ? 0.86 : 1);
        V.set(x, y, 3, aro ? escurecer(cor2, 0.8) : tabua);
        V.set(x, y, 4, aro ? cor2 : cravo ? claro(cor2, 0.3) : (Math.abs(x + 0.5) < 1 || Math.abs(y + 0.5) < 1) && r < 6 ? escurecer(cor1, 0.7) : tabua);
      }
      V.elipsoide(0, 0, 5, 2.6, 2.6, 1.6, (x, y, z) => (z >= 6 ? claro(cor2, 0.3) : cor2));   // umbo
      for (const k of [...V.v.keys()]) { const e = V.v.get(k); if (e.z >= 7 || e.z < 3) V.v.delete(k); }
      // alça (atravessa o punho) e suportes até a tábua
      V.caixa(-1, -3, -1, 1, 3, 1, (x, y) => (y & 1 ? escurecer('6B4423', 0.8) : '6B4423'));
      V.caixa(-1, -3, 1, 1, -2, 3, escurecer(cor2, 0.7)); V.caixa(-1, 2, 1, 1, 3, 3, escurecer(cor2, 0.7));
      return { voxels: V };
    },
  },
  {
    id: 'lanca', arquetipo: 'lanca', nome: 'Lança', cores: ['9AA3AD', '7A5230'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -14, -1, 1, -12, 1, escurecer(cor1, 0.7));   // ponteira
      V.caixa(-1, -12, -1, 1, 30, 1, (x, y, z) => (y >= -2 && y < 2 ? ((y & 1) ? escurecer(cor2, 0.6) : escurecer(cor2, 0.75)) : escurecer(cor2, 0.95 + 0.1 * hash(x, y >> 2, z))));
      V.caixa(-1, 28, -2, 1, 29, 2, OURO);   // anel
      V.caixa(-1, 30, -1, 1, 32, 1, escurecer(cor1, 0.75));   // alvado
      const perfil = [2, 3, 3, 2, 2, 1, 1, 1];
      perfil.forEach((w, i) => V.caixa(-1, 32 + i, -w, 1, 33 + i, w, (x, y, z) => (z === -w || z === w - 1 ? claro(cor1, 0.4) : cor1)));
      return { voxels: V };
    },
  },
  {
    id: 'machado2M', arquetipo: 'machado2M', nome: 'Machado de guerra', cores: ['A9B0B8', '6B4423'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -6, -1, 1, -5, 1, escurecer(cor1, 0.7));
      V.caixa(-1, -5, -1, 1, 21, 1, (x, y) => (y >= -5 && y < 2 ? ((y & 1) ? escurecer(cor2, 0.6) : escurecer(cor2, 0.75)) : cor2));
      V.caixa(-1, 14, -2, 1, 22, 2, escurecer(cor1, 0.8));   // olho
      V.caixa(-1, 21, -1, 1, 23, 1, escurecer(cor1, 0.7));   // topo
      // lâmina em cunha (abre para a frente, +Z), com fio claro
      for (let z = 2; z < 9; z++) {
        const h = 2.5 + (z - 2) * 0.6;
        for (let y = Math.round(18 - h); y < Math.round(18 + h); y++) V.caixa(-1, y, z, 1, y + 1, z + 1, z >= 7 ? claro(cor1, 0.4) : cor1);
      }
      // esporão atrás
      V.caixa(-1, 16, -4, 1, 20, -2, escurecer(cor1, 0.85)); V.caixa(-1, 17, -4, 1, 19, -3, null);
      for (const k of [...V.v.keys()]) { const e = V.v.get(k); if (e.z === -4 && (e.y < 17 || e.y > 18)) V.v.delete(k); }
      return { voxels: V };
    },
  },
  {
    id: 'arco', arquetipo: 'arco', nome: 'Arco curto', cores: ['8B5A2B', '3A2A1A'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      const pts = [[0, 2, 0], [0, 7, 1], [0, 12, 0.6], [0, 15.5, -1.8], [0, 17.5, -4.6]];
      V.curva(pts, 1.05, 0.55, (x, y, z) => escurecer(cor1, 0.9 + 0.12 * hash(y, z, 3)));
      V.curva(pts.map(([x, y, z]) => [x, -y, z]), 1.05, 0.55, (x, y, z) => escurecer(cor1, 0.9 + 0.12 * hash(y, z, 3)));
      cabo(V, -3, 3, cor2);
      for (const s of [1, -1]) V.caixa(-1, s > 0 ? 16 : -18, -6, 1, s > 0 ? 18 : -16, -4, escurecer(cor2, 0.9));   // pontas (onde a corda prende)
      for (const k of [...V.v.keys()]) { const e = V.v.get(k); if (e.x < -2 || e.x > 1 || e.z < -6 || e.z > 2 || e.y < -19 || e.y > 18) V.v.delete(k); }
      return { voxels: V };
    },
  },
  {
    id: 'besta', arquetipo: 'besta', nome: 'Besta', cores: ['6B4423', '7D8691'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -1, -2, 1, 1, 1, escurecer(cor1, 0.8));                 // empunhadura (vertical, atravessa o punho)
      V.caixa(-1, -2, 1, 1, 15, 3, (x, y) => (y < 0 ? escurecer(cor1, 0.85) : cor1));   // coronha e trilho
      V.caixa(-1, 3, -1, 1, 8, 1, escurecer(cor1, 0.8));                  // pega da frente (pegada secundária)
      V.caixa(-1, -1, -3, 1, 0, -2, cor2);                                // gatilho
      // arco da besta (prod), com as pontas para trás
      for (let x = -6; x < 6; x++) { const ax = Math.abs(x + 0.5), y = 14 - (ax > 3 ? 1 : 0) - (ax > 5 ? 1 : 0); V.caixa(x, y, 1, x + 1, y + 1, 3, ax > 5 ? escurecer(cor2, 0.7) : cor2); }
      // corda: das pontas até a trava
      for (const s of [-1, 1]) V.linha(s * 5.5, 12.5, 2.5, s * 1, 5.5, 2.5, 0.2, 0.2, 'E8E2D0');
      V.caixa(-1, 4, 3, 1, 6, 4, cor2);   // trava
      V.caixa(0, 6, 3, 1, 16, 4, '8B5A2B'); V.set(0, 16, 3, claro(cor2, 0.3)); V.set(0, 17, 3, claro(cor2, 0.3));   // virote
      for (const k of [...V.v.keys()]) { const e = V.v.get(k); if (e.z < -3 || e.z > 3) V.v.delete(k); }
      return { voxels: V };
    },
  },
  {
    id: 'cajado', arquetipo: 'cajado', nome: 'Cajado', cores: ['7A5230', '5FD4E8'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -16, -1, 1, -15, 1, escurecer(cor1, 0.6));
      V.caixa(-1, -15, -1, 1, 24, 1, (x, y, z) => (y >= -2 && y < 2 ? escurecer(cor1, (y & 1) ? 0.6 : 0.72) : escurecer(cor1, 0.9 + 0.15 * hash(x, y >> 1, z, 5))));
      V.caixa(-2, 23, -2, 2, 25, 2, escurecer(cor1, 0.8));   // copa
      for (const [x, z] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) V.caixa(x, 25, z, x + 1, 29, z + 1, (xx, y) => (y === 28 ? escurecer(cor1, 0.7) : escurecer(cor1, 0.85)));   // garras
      V.caixa(-1, 25, -1, 1, 29, 1, (x, y, z) => (y === 25 || y === 28 ? cor2 : claro(cor2, 0.45)), true);   // gema (brilho)
      return { voxels: V };
    },
  },
  {
    id: 'adaga', arquetipo: 'adaga', nome: 'Adaga', cores: ['D0D6DC', '5A3A22'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -3, -1, 1, -2, 1, OURO);
      cabo(V, -2, 2, cor2);
      V.caixa(-1, 2, -3, 1, 3, 3, (x, y, z) => (Math.abs(z + 0.5) > 2 ? claro(OURO, 0.2) : OURO));
      lamina(V, 3, 10, 1, cor1, false);
      V.caixa(-1, 10, -1, 1, 12, 0, claro(cor1, 0.38)); V.caixa(-1, 10, 0, 1, 11, 1, cor1); V.set(0, 12, -1, claro(cor1, 0.38));
      return { voxels: V };
    },
  },
  {
    id: 'varinha', arquetipo: 'varinha', nome: 'Varinha', cores: ['5A3A22', 'E8D06A'],
    construir({ cor1, cor2 }) {
      const V = new Voxels();
      V.caixa(-1, -4, -1, 1, -3, 1, cor2);
      V.caixa(-1, -3, -1, 1, 3, 1, (x, y) => (y === 2 ? cor2 : (y & 1) ? escurecer(cor1, 0.8) : cor1));
      V.caixa(-1, 3, -1, 0, 13, 0, (x, y) => escurecer(cor1, 1.1 - y * 0.02));   // haste fina
      V.caixa(-1, 13, -1, 1, 15, 1, (x, y, z) => (x + y + z) & 1 ? cor2 : claro(cor2, 0.5), true);   // ponta (brilho)
      V.set(-1, 15, -1, claro(cor2, 0.6), true);
      return { voxels: V };
    },
  },
];

for (const def of BASICAS) registrarArma(def);
