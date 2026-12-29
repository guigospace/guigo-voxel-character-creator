// parts/animalHeads.js — cabeças de animais (personagens antropomórficos): encaixe `animalHead`.
//
// A cabeça continua sendo a do personagem (olhos, boca, piscar, fala e expressões funcionam): o animal
//  - pinta a pelagem por baixo do rosto (`face(ax, y, x)` → código de cor; ax = 0 no meio … 7 na borda);
//  - levanta o focinho (`relief(ax, y)` → voxels à frente do plano do rosto): nariz e boca ficam na ponta dele;
//  - cobre os lados, o alto e a nuca com uma camada de pelo (`coat(x, y, z)` → código), por baixo do cabelo;
//  - desenha orelhas, chifres e juba (`draw`), por cima do cabelo.
// O corpo inteiro usa a cor da pelagem no lugar da pele.
//
// Cores (cada animal tem as suas; os campos da configuração trocam): f pelagem (furColor), l clara (furColor2),
// m manchas (furMarkColor), e dentro da orelha (furEarColor), n nariz (furNoseColor), h chifres (furHornColor),
// d pelagem escura, w branco.
import { mix, darken, noise } from 'guigo-voxel-engine';
import { cellInHead, HZ } from '../face.js';
import { headSdf } from '../head.js';
import { exAdd } from './extraHead.js';

const amAdd = (id, name, colors, def) => exAdd('animalHead', { id, name, tier: 'player', colors, ...def });

// ---------------- orelhas e enfeites (s = -1 direito, +1 esquerdo) ----------------
const amPair = (f) => { for (const s of [-1, 1]) f(s); };
/** Caixa espelhada: x0..x1 contados do meio para fora. */
const amBox = (H, s, x0, y0, z0, x1, y1, z1, c) => H.box(s < 0 ? -x1 : x0, y0, z0, s < 0 ? -x0 : x1, y1, z1, c);
/** Orelha em triângulo, com o lado de dentro virado para a frente. */
function amTri(H, s, { x = 5.5, y = 15, w = 7, h = 8, z = 0, lean = 0, tip = 0 }, out, inside, tipColor) {
  for (let k = 0; k < h; k++) {
    const r = (w / 2) * (1 - k / h) + 0.3, cx = s * (x + k * lean);
    for (let a = Math.floor(cx - r); a < cx + r; a++) {
      const d = Math.abs(a + 0.5 - cx); if (d > r) continue;
      H.set(a, y + k, z - 2, k >= h - tip ? tipColor : out); H.set(a, y + k, z - 1, k >= h - tip ? tipColor : out);
      if (d > r - 1.2 || k >= h - 2) H.set(a, y + k, z, k >= h - tip ? tipColor : out); else H.set(a, y + k, z - 1, inside);
    }
  }
}
/** Orelha redonda (disco), com o miolo de outra cor. */
function amRound(H, s, { x, y, r, z = -1 }, out, inside) {
  for (let a = Math.floor(s * x - r - 1); a <= s * x + r + 1; a++) for (let b = Math.floor(y - r - 1); b <= y + r + 1; b++) {
    const d = Math.hypot(a + 0.5 - s * x, b + 0.5 - y); if (d > r) continue;
    H.set(a, b, z - 1, out); H.set(a, b, z, d < r - 1.4 ? inside : out); if (d >= r - 1.4) H.set(a, b, z + 1, out);
  }
}
/** Orelha caída, pendurada do alto da cabeça. */
function amFlop(H, s, { y0 = 5, y1 = 15, w = 6, z = -3 }, c, dark) {
  for (let y = y0; y < y1; y++) { const e = y === y0 ? 1 : 0; amBox(H, s, 9, y, z + e, 11, y + 1, z + w - e, y < y0 + 2 ? dark : c); }
  amBox(H, s, 6, y1 - 1, z, 11, y1 + 1, z + w, c);
}
/** Orelha para o lado (vaca, cervo, ovelha). */
function amSide(H, s, { y = 11, len = 6, h = 4, drop = 0 }, out, inside) {
  for (let k = 0; k < len; k++) {
    const hh = Math.max(1, Math.round(h * Math.sin(((k + 1.2) / (len + 0.8)) * Math.PI))), yc = y - Math.round(k * drop);
    amBox(H, s, 8 + k, yc - (hh >> 1), -3, 9 + k, yc - (hh >> 1) + hh, -1, out);
    if (hh > 2) amBox(H, s, 8 + k, yc - (hh >> 1) + 1, -1, 9 + k, yc - (hh >> 1) + hh - 1, 0, inside);
  }
}
/** Cabelo comprido cobrindo a lateral? O enfeite dali não aparece (sobraria só a ponta, solta). */
const amHidden = (H, s, y, z) => H.has(s < 0 ? -10 : 9, y, z) || H.has(s < 0 ? -11 : 10, y, z);
/** Tufos de pelo nas bochechas. */
const amCheeks = (H, s, c, y = 1) => { if (amHidden(H, s, y + 2, 3)) return; amBox(H, s, 8, y, 1, 10, y + 5, 6, c); amBox(H, s, 10, y, 2, 11, y + 3, 5, c); };

// ---------------- focinhos ----------------
/** Focinho em degraus: d = quanto sai no meio; w = meia largura do bloco da frente; top = linha do nariz. */
const amMuzzle = (d, { w = 2, top = 4, bridge = 2 } = {}) => (ax, y) => {
  if (y > top) return ax < (w > 2 ? 2 : 1) + 1 && y <= top + bridge ? Math.max(0, Math.round(d * 0.6) - (y - top - 1) * 2) : 0;
  if (ax < w) return d + (y === top && ax < 1 ? 1 : 0);
  return ax === w ? Math.ceil(d * 0.7) : ax === w + 1 && y < top ? Math.ceil(d * 0.35) : 0;
};
const amNose = (ax, y, top = 4, w = 1) => ax < w && y === top;

amAdd('dog', 'Cachorro', { f: 'C9904F', l: 'F5EAD8', m: '7A4A2A', e: 'A8693C', n: '2B2326', h: 'E8D8B0' }, {
  ear: [9, 3, 0],
  face: (ax, y) => (amNose(ax, y, 4, 2) ? 'n' : (y <= 4 && ax <= 4) || (ax < 1 && y >= 5) || (ax < 2 && y >= 11) ? 'l' : 'f'),
  relief: amMuzzle(4, { w: 3 }),
  draw({ voxels: H, animal: A }) { amPair((s) => amFlop(H, s, { y0: 4, y1: 15 }, A.m, darken(A.m, 0.82))); },
});
amAdd('cat', 'Gato', { f: '8E8F99', l: 'F4F1EC', m: '585963', e: 'F2A7B0', n: 'E58A94', h: 'E8D8B0' }, {
  ear: [8, 17, -1],
  face: (ax, y) => (amNose(ax, y) ? 'n' : y <= 3 && ax <= 3 ? 'l' : y >= 11 && (ax === 0 || ax === 3) ? 'm' : ax >= 7 && (y === 4 || y === 6) ? 'm' : 'f'),
  relief: amMuzzle(2, { bridge: 1 }), coat: (x, y, z) => (((z < -HZ ? x : z) + 40) % 4 === 0 && y >= 5 ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amTri(H, s, { h: 7 }, A.f, A.e); }); },
});
amAdd('mouse', 'Rato', { f: 'B4AEAA', l: 'F0E8E2', m: '8A837E', e: 'F2A7B0', n: 'E58A94', h: 'E8D8B0' }, {
  ear: [10, 10, -1],
  face: (ax, y) => (amNose(ax, y) ? 'n' : y <= 3 && ax <= 4 ? 'l' : 'f'),
  relief: (ax, y) => (y === 4 ? [5, 2][ax] || 0 : y === 5 ? (ax < 1 ? 2 : 0) : y < 4 ? [4, 4, 2, 1][ax] || 0 : 0),
  draw({ voxels: H, animal: A }) { amPair((s) => amRound(H, s, { x: 9.5, y: 16.5, r: 5.4 }, A.f, A.e)); },
});
amAdd('fox', 'Raposa', { f: 'D9742C', l: 'F8F1E6', m: '2E2424', e: 'F4E2D0', n: '231C1E', h: 'E8D8B0' }, {
  ear: [9, 17, -1],
  face: (ax, y) => (amNose(ax, y) ? 'n' : (y <= 3 && ax <= 7) || (y === 4 && ax >= 3) || (y === 5 && ax >= 6) ? 'l' : 'f'),
  relief: (ax, y) => (y === 4 ? [7, 5, 2][ax] || 0 : y === 5 ? [4, 3][ax] || 0 : y === 6 ? [2, 1][ax] || 0 : y < 4 ? [6, 6, 4, 2][ax] || 0 : 0),
  coat: (x, y) => (y <= 3 ? 'l' : 'f'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amTri(H, s, { w: 8, h: 10, tip: 4 }, A.f, A.e, A.m); amCheeks(H, s, A.l, 2); }); },
});
amAdd('dragon', 'Dragão', { f: '3F8F62', l: 'E0D38A', m: '2B6246', e: 'E0D38A', n: '23523A', h: 'EADDB8' }, {
  ear: [10, 5, -3],
  face: (ax, y) => (y === 4 && ax === 2 ? 'n' : y <= 2 && ax <= 4 ? 'l' : ax < 1 && y >= 9 ? 'm' : 'f'),
  relief: (ax, y) => (y <= 3 ? [5, 5, 5, 4, 2][ax] || 0 : y === 4 ? [5, 5, 6, 4][ax] || 0 : y === 5 ? [4, 4, 2][ax] || 0 : y === 6 ? [2, 2][ax] || 0 : y === 7 ? [1][ax] || 0 : 0),
  coat: (x, y) => (y % 4 === 0 ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) {
    amPair((s) => {
      H.curve([[s * 5, 15, 0], [s * 7, 19, -4], [s * 8, 21, -9]], 2, 0.6, (x, y, z, t) => (t > 0.4 ? mix(A.h, 'FFFFFF', 0.3) : A.h));
      if (!amHidden(H, s, 6, -4)) for (let k = 0; k < 4; k++) amBox(H, s, 8 + k, 4 + k, -3 - k, 9 + k, 9 - (k >> 1), -1 - (k >> 1), k === 3 ? A.l : A.m);      // barbatana na lateral
    });
    for (let i = 0; i < 4; i++) H.box(-1, 16, 3 - i * 4, 1, 19 - (i & 1), 5 - i * 4, A.m);
  },
});
amAdd('wolf', 'Lobo', { f: '6C7380', l: 'ECE9E2', m: '3C424D', e: 'C9B8B4', n: '1E1E22', h: 'E8D8B0' }, {
  ear: [8, 17, -1],
  face: (ax, y) => (amNose(ax, y, 4, 2) ? 'n' : y <= 3 || (y === 4 && ax >= 3) || (y >= 10 && y <= 11 && ax >= 2 && ax <= 4) ? 'l' : ax <= 1 && y >= 7 || y >= 13 ? 'm' : 'f'),
  relief: amMuzzle(6), coat: (x, y) => (y <= 3 ? 'l' : y >= 13 ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amTri(H, s, { h: 8, w: 7 }, A.m, A.e); amCheeks(H, s, A.l, 2); if (!amHidden(H, s, 6, 2)) amBox(H, s, 8, 5, 1, 10, 8, 4, A.f); }); },
});
amAdd('rabbit', 'Coelho', { f: 'EADFD2', l: 'FFFFFF', m: 'CDBBA6', e: 'F2B4BC', n: 'E58A94', h: 'E8D8B0' }, {
  ear: [6, 20, -2],
  face: (ax, y) => (amNose(ax, y) ? 'n' : y <= 3 && ax <= 3 ? 'l' : 'f'), relief: amMuzzle(2, { bridge: 1 }),
  draw({ voxels: H, animal: A }) {
    amPair((s) => { for (let y = 15; y < 29; y++) { const w = y > 26 ? 1 : 0; amBox(H, s, 2 + w, y, -3, 6 - w, y + 1, -1, A.f); if (y > 16 && y < 27) amBox(H, s, 3, y, -1, 5, y + 1, 0, A.e); amBox(H, s, 2 + w, y, -1, 3, y + 1, 0, A.f); amBox(H, s, 5, y, -1, 6 - w, y + 1, 0, A.f); } });
  },
});
amAdd('bear', 'Urso', { f: '7A4E30', l: 'D9B88E', m: '5A3822', e: 'D9B88E', n: '2A1E1A', h: 'E8D8B0' }, {
  ear: [11, 15, -1],
  face: (ax, y) => (amNose(ax, y, 4, 2) ? 'n' : y <= 4 && ax <= 3 ? 'l' : 'f'), relief: amMuzzle(3, { w: 3, bridge: 1 }),
  draw({ voxels: H, animal: A }) { amPair((s) => amRound(H, s, { x: 7.5, y: 16.5, r: 3.6 }, A.f, A.e)); },
});
amAdd('panda', 'Panda', { f: 'F4F2EE', l: 'FFFFFF', m: '2A2A30', e: '45454D', n: '2A2A30', h: 'E8D8B0' }, {
  ear: [11, 15, -1],
  face: (ax, y) => (amNose(ax, y, 4, 1) ? 'n' : ((ax - 3.9) / 3.4) ** 2 + ((y - 6.6) / 3.6) ** 2 < 1 && ax >= 2 ? 'm' : y <= 4 && ax <= 3 ? 'l' : 'f'),
  relief: amMuzzle(2, { w: 3, bridge: 0 }),
  draw({ voxels: H, animal: A }) { amPair((s) => amRound(H, s, { x: 7.5, y: 16.5, r: 3.9 }, A.m, A.e)); },
});
amAdd('tiger', 'Tigre', { f: 'E08C32', l: 'FBF4E6', m: '2A1E1A', e: 'FBF4E6', n: 'D98A8A', h: 'E8D8B0' }, {
  ear: [10, 15, -1],
  face: (ax, y) => (amNose(ax, y, 4, 1) ? 'n' : (y >= 10 && y % 2 === 1 && ax <= 13 - y + 2) || (ax >= 6 && (y === 3 || y === 9)) ? 'm' : y <= 4 && ax <= 4 ? 'l' : 'f'),
  relief: amMuzzle(3, { bridge: 1 }), coat: (x, y, z) => ((z < -HZ ? y % 4 === 1 && Math.abs(x + 0.5) > (y % 8 === 1 ? 2 : 0) : (z + 40) % 4 === 0 && y >= 3 && y !== 8) ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amRound(H, s, { x: 7, y: 16.5, r: 3.5 }, A.m, A.e); amCheeks(H, s, A.l, 2); }); },
});
amAdd('lion', 'Leão', { f: 'DDAA58', l: 'F6E8C8', m: '8E4C22', e: 'F6E8C8', n: '5A3226', h: 'E8D8B0' }, {
  ear: [12, 17, 7],
  face: (ax, y) => (amNose(ax, y, 4, 2) ? 'n' : y <= 3 && ax <= 4 ? 'l' : 'f'), relief: amMuzzle(4, { w: 3 }), coat: () => 'm',
  draw({ voxels: H, animal: A }) {
    const dk = darken(A.m, 0.8);
    for (let x = -14; x < 14; x++) for (let y = -1; y < 22; y++) for (let z = -11; z < 7; z++) {   // juba em volta do rosto
      if (cellInHead(x, y, z) || (y < 6 && Math.abs(x + 0.5) > 9) || (y < 1 && (z < 5 || Math.abs(x + 0.5) > 5))) continue;
      const a = Math.floor(((Math.atan2(y - 8, x + 0.5) / Math.PI) * 11) + 40), g = 10 + (a & 1) * 1.1 - (z < -6 ? 1 : 0) - (z > 4 ? 1 : 0);
      if (headSdf(x, y, z, g, g, 10, 6) <= 0) H.set(x, y, z, a & 1 ? A.m : dk);
    }
    amPair((s) => amRound(H, s, { x: 8.5, y: 18.5, r: 3.4, z: 7 }, A.f, A.e));
  },
});
amAdd('cow', 'Vaca', { f: 'F4EFE8', l: 'F2BDB4', m: '2E2828', e: 'F2BDB4', n: 'B8706E', h: 'E6D6AC' }, {
  ear: [10, 7, -2],
  face: (ax, y, x) => (y === 3 && ax === 2 ? 'n' : y <= 4 && ax <= 4 ? 'l' : (x > 1 && y >= 4 && y + x < 19) || (x < -5 && y > 11) ? 'm' : 'f'),
  relief: (ax, y) => (y <= 4 ? [4, 4, 4, 3, 2][ax] || 0 : y <= 6 ? [2, 1][ax] - (y - 5) || 0 : 0), coat: (x, y, z) => ((x > 0 && z > -3) || (x < 0 && z < -5 && y > 6) ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amSide(H, s, { y: 11, drop: 0.3 }, s > 0 ? A.m : A.f, A.e); H.curve([[s * 5, 15, 0], [s * 8, 17, 0], [s * 9, 21, 1]], 1.7, 0.7, A.h); }); },
});
amAdd('pig', 'Porco', { f: 'F2AEAA', l: 'F9CCC8', m: 'D98284', e: 'D98284', n: 'DE8486', h: 'E8D8B0' }, {
  ear: [9, 16, 0],
  face: (ax, y) => (y >= 3 && y <= 5 && ax <= 2 ? (y === 4 && ax === 1 ? 'm' : 'n') : y <= 2 && ax <= 3 ? 'l' : 'f'),
  relief: (ax, y) => (y >= 3 && y <= 5 ? [4, 4, 4][ax] || 0 : y <= 2 ? [2, 2, 1][ax] || 0 : 0),
  draw({ voxels: H, animal: A }) { amPair((s) => { amTri(H, s, { x: 6, w: 7, h: 5, z: 1 }, A.f, A.e); amBox(H, s, 5, 17, 2, 9, 19, 5, A.f); amBox(H, s, 6, 15, 4, 8, 17, 6, A.m); }); },
});
amAdd('deer', 'Cervo', { f: 'B27743', l: 'F4E7D2', m: 'F4E7D2', e: 'F0CDBB', n: '2A1E1A', h: 'A07C52' }, {
  ear: [10, 9, -2],
  face: (ax, y) => (amNose(ax, y, 4, 2) ? 'n' : (y <= 3 && ax <= 3) || (y >= 11 && y <= 13 && (ax === 2 || ax === 5) && y !== 12) ? 'l' : 'f'),
  relief: amMuzzle(4), coat: (x, y, z) => (y > 8 && (x * 3 + y * 5 + z * 7 + 400) % 11 === 0 ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) {
    amPair((s) => { amSide(H, s, { y: 12, len: 7, h: 4, drop: -0.2 }, A.f, A.e); const g = (p, r) => H.curve(p, r, 0.5, A.h);
      g([[s * 3, 15, -1], [s * 5, 20, -2], [s * 10, 24, -3], [s * 11, 29, -3]], 1.2); g([[s * 5, 20, -2], [s * 4, 25, 1]], 0.9); g([[s * 8, 23, -3], [s * 13, 24, -1]], 0.8); });
  },
});
amAdd('horse', 'Cavalo', { f: '8A5A36', l: 'F4EEE4', m: '3A2618', e: 'D9A890', n: '4A3228', h: 'E8D8B0' }, {
  ear: [7, 17, -1],
  face: (ax, y) => (y === 3 && ax === 2 ? 'n' : ax < 1 && y >= 4 ? 'l' : y <= 2 && ax <= 3 ? 'n' : 'f'),
  relief: (ax, y) => (y <= 3 ? [6, 6, 6, 4][ax] || 0 : y === 4 ? [6, 6, 4][ax] || 0 : y === 5 ? [5, 5][ax] || 0 : y === 6 ? [4, 3][ax] || 0 : y === 7 ? [3, 2][ax] || 0 : y === 8 ? [2, 1][ax] || 0 : y === 9 ? [1][ax] || 0 : 0),
  draw({ voxels: H, animal: A }) {
    amPair((s) => amTri(H, s, { x: 5, w: 5, h: 7 }, A.f, A.e));
    const dk = darken(A.m, 0.8);   // crina: do topete à nuca
    for (let z = -10; z < 9; z++) { const k = (z + 40) >> 1 & 1; if (z < 7) H.box(-2, 15, z, 2, 19 + k, z + 1, k ? A.m : dk); if (z < -7) H.box(-2, 1 + k, z, 2, 17, z + 1, k ? A.m : dk); }
    H.box(-3, 12, HZ, 1, 17, HZ + 2, A.m); H.box(-1, 10, HZ, 1, 12, HZ + 1, dk);
  },
});
amAdd('raccoon', 'Guaxinim', { f: '8C8B8E', l: 'F0EDE6', m: '2C2A2F', e: 'F0EDE6', n: '1E1C20', h: 'E8D8B0' }, {
  ear: [11, 15, -1],
  face: (ax, y) => (amNose(ax, y) ? 'n' : ax >= 2 && y >= 4 && y <= 8 + (ax < 5 ? 1 : 0) ? 'm' : y <= 3 || (y >= 9 && y <= 11 && ax >= 2) ? 'l' : ax < 1 && y >= 6 ? 'm' : 'f'),
  relief: amMuzzle(4), coat: (x, y, z) => (y >= 4 && y <= 8 && z > 1 ? 'm' : y <= 3 ? 'l' : 'f'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amRound(H, s, { x: 7.5, y: 16.5, r: 3.9 }, A.e, A.m); amCheeks(H, s, A.l, 2); }); },
});
amAdd('owl', 'Coruja', { f: '8C6A48', l: 'F0E2C6', m: '5A3F28', e: 'F0E2C6', n: 'E3A231', h: 'E8D8B0' }, {
  ear: [9, 17, 3],
  face: (ax, y) => (ax < 1 && y >= 2 && y <= 5 ? 'n' : (ax - 4) ** 2 + (y - 6) ** 2 < 18 ? 'l' : ax < 1 && y > 5 || y <= 1 ? 'm' : (ax + y) % 3 === 0 ? 'm' : 'f'),
  relief: (ax, y) => (ax === 0 ? { 5: 2, 4: 3, 3: 3, 2: 1 }[y] || 0 : ax === 1 ? { 5: 1, 4: 1 }[y] || 0 : 0), hideMouth: true,
  coat: (x, y) => ((y + 40) % 4 < 2 ? 'f' : 'm'),
  draw({ voxels: H, animal: A }) { amPair((s) => { amTri(H, s, { x: 6, w: 6, h: 7, z: 4, lean: 0.35 }, A.m, A.f); }); },
});
amAdd('crocodile', 'Crocodilo', { f: '5F8F4C', l: 'D3D6A4', m: '3E6334', e: 'D3D6A4', n: '2F4A28', h: 'F2EEDC' }, {
  face: (ax, y) => (y === 3 && ax === 1 ? 'n' : y <= 1 && ax <= 4 ? 'l' : ax >= 2 && ax <= 5 && y >= 10 && y <= 11 ? 'm' : 'f'),
  relief: (ax, y) => (y <= 2 ? [8, 8, 8, 7, 3][ax] || 0 : y === 3 ? [8, 9, 8, 6][ax] || 0 : y === 4 ? [4, 4, 3][ax] || 0 : y === 5 ? [2, 2][ax] || 0 : 0),
  coat: (x, y) => (y % 4 === 1 ? 'm' : 'f'),
  draw({ voxels: H, animal: A }) {
    amPair((s) => { for (const z of [8, 10, 12]) amBox(H, s, 4, 1, z, 5, 3, z + 1, A.w); amBox(H, s, 3, 15, 0, 7, 18, 5, A.m); });   // dentes de fora e a crista dos olhos
    for (let i = 0; i < 4; i++) amPair((s) => amBox(H, s, 1, 16, -2 - i * 3, 3, 18, -i * 3, A.m));
  },
});
amAdd('sheep', 'Ovelha', { f: 'E6D3BC', l: 'F3E8DA', m: 'FBF8F2', e: 'F0BDB4', n: 'C48884', h: 'D8C49A' }, {
  ear: [11, 3, -2],
  face: (ax, y) => (amNose(ax, y) ? 'n' : y <= 3 && ax <= 3 ? 'l' : 'f'), relief: amMuzzle(3), coat: () => 'm',
  draw({ voxels: H, animal: A }) {
    amPair((s) => amSide(H, s, { y: 8, len: 7, h: 4, drop: 0.5 }, A.f, A.e));
    const dk = darken(A.m, 0.92);
    H.ellipsoid(0, 12, -2, 11, 8.6, 10, (x, y, z) => (cellInHead(x, y, z) || (z >= 6 && y < 13) || y < 4 || (Math.abs(x + 0.5) > 8 && y < 9 && z > -4) ? null : ((x + 60) >> 2) + ((y + 60) >> 2) + ((z + 60) >> 2) & 1 ? A.m : dk), false,
      (x, y, z) => (noise(x, y, z, 2.8, 6) - 0.5) * 0.22);
    H.box(-7, 13, HZ, 7, 17, HZ + 2, (x, y, z) => ((x === -7 || x === 6) && y === 13 || (z > HZ && (y === 13 || x === -7 || x === 6)) ? null : ((x + 60) >> 2) + ((y + 60) >> 2) & 1 ? A.m : dk));   // topete de lã
  },
});
amAdd('koala', 'Coala', { f: '9AA1AA', l: 'EEEBE7', m: '757C86', e: 'F3E4E2', n: '2C2C33', h: 'E8D8B0' }, {
  ear: [10, 7, -1],
  face: (ax, y) => (ax <= 1 && y >= 3 && y <= 6 ? 'n' : y <= 3 && ax <= 4 ? 'l' : 'f'),
  relief: (ax, y) => (ax <= 1 && y >= 3 && y <= 6 ? 3 : y <= 3 ? [2, 2, 2, 1][ax] || 0 : 0),
  draw({ voxels: H, animal: A }) { amPair((s) => { amRound(H, s, { x: 11, y: 13, r: 5 }, A.f, A.e); }); },
});
