// head.js — cabelos, acessórios de cabeça (orelhas, chifres, barba) e chapéus/capacetes.
// Tudo entra no mesmo modelo de voxels (H); os chapéus cortam o cabelo que ficaria por cima.
// Os desenhos daqui são registrados como peças em parts/builtin.js; a montagem fica em parts.js (hairMesh).
import { color, mix, darken, hash, noise } from 'guigo-voxel-engine';
import { HW, HC, CH, HZ, cellInHead } from './face.js';

// ======================================================================================
// HAIRSTYLES (voxels na cabeça). Também recebe orelhas, chifres, barba e presas.
// ======================================================================================
export function headSdf(x, y, z, hx, hy, hz, r) {
  const p = [x + 0.5, y + 0.5 - HC, z + 0.5];
  const q = [Math.abs(p[0]) - (hx - r), Math.abs(p[1]) - (hy - r), Math.abs(p[2]) - (hz - r)];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r;
}
const NEIGHBORS26 = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) NEIGHBORS26.push([a, b, c]);
export const touchesHead = (x, y, z) => NEIGHBORS26.some(([a, b, c]) => cellInHead(x + a, y + b, z + c));
const nape = (x, y, z) => z <= 0 && y >= 0;   // toda a parte de trás da cabeça

// base2 (opcional): cor das pontas; o cabelo passa para ela na metade de baixo (degradê de duas cores).
export function hairColorFn(base, base2) {
  base = color(base);
  const tips = base2 ? color(base2) : null;
  const dark = darken(base, 0.6), light = mix(base, 'FFFFFF', 0.15), shine = mix(base, 'FFE6C8', 0.42);
  return (x, y, z, strand = 0, tip = false) => {
    const t = Math.min(1, Math.max(0, (y + 16) / 32));
    let c = t < 0.6 ? mix(dark, base, t / 0.6) : mix(base, light, (t - 0.6) / 0.4);
    if ((y === 12 || y === 13) && z >= -2 && hash(x >> 1, strand, 3) > 0.35) c = mix(c, shine, 0.65);
    if (tips && y < 10) c = mix(c, tips, Math.min(1, (10 - y) / 22));
    c = darken(c, 0.93 + 0.12 * hash(x >> 1, z >> 1, strand));
    return tip ? darken(c, 0.85) : c;
  };
}

function hairShell(H, hc, cond, g = 1) {
  for (let x = -8 - g - 1; x < 8 + g + 1; x++) for (let y = -1; y < 17 + g + 1; y++) for (let z = -HZ - g - 1; z < HZ + g + 1; z++) {
    if (cellInHead(x, y, z)) continue;
    if (!(headSdf(x, y, z, 8 + g, 8 + g, 7 + g, 4 + g) <= 0 || touchesHead(x, y, z))) continue;
    if (cond(x, y, z)) H.set(x, y, z, hc(x, y, z));
  }
}
const side = (x) => x <= -9 || x >= 8;
function bangs(H, hc, locks, extra = true) {
  locks.forEach(([x0, w, b], i) => {
    for (let x = x0; x < x0 + w; x++) {
      for (let y = b; y < 17; y++) H.set(x, y, HZ, hc(x, y, HZ, i, y < b + 2));
      if (extra) for (let y = Math.max(b + 2, 13); y < 17; y++) H.set(x, y, HZ + 1, hc(x, y, HZ + 1, i + 3));
    }
  });
}
const BANGS_SHORT = [[-8, 2, 9], [-6, 2, 12], [-4, 2, 13], [-2, 2, 12], [0, 2, 13], [2, 2, 12], [4, 2, 13], [6, 2, 9]];
const BANGS_ANIME = [[-8, 2, 5], [-6, 2, 9], [-4, 2, 11], [-2, 2, 10], [0, 2, 7], [2, 2, 11], [4, 2, 9], [6, 2, 5]];
const BANGS_VOLUMINOUS = [[-8, 2, 3], [-6, 1, 9], [-5, 2, 11], [-3, 2, 10], [-1, 2, 7], [1, 2, 11], [3, 2, 10], [5, 1, 11], [6, 2, 3]];
const BANGS_SIDE = [[-8, 2, 6], [-6, 2, 10], [-4, 2, 12], [-2, 2, 13], [0, 2, 13], [2, 2, 14], [4, 2, 14], [6, 2, 11]];

export const HAIRSTYLES = {
  bald() {},
  short(H, hc) {
    hairShell(H, hc, (x, y, z) => y >= 14 || nape(x, y, z) || (side(x) && y >= 3 && z <= 7));
    bangs(H, hc, BANGS_SHORT);
  },
  spiky(H, hc, cfg) {
    HAIRSTYLES.short(H, hc);
    const sp = [[0, 17, 0, 0, 23, 1], [-4, 17, 1, -7, 22, 3], [4, 17, 1, 7, 22, 3], [-2, 17, -4, -4, 23, -7], [3, 17, -4, 5, 22, -8],
      [0, 15, -7, 0, 18, -13], [-6, 14, -5, -11, 17, -8], [6, 14, -5, 11, 17, -8], [-7, 15, 3, -11, 18, 5], [7, 15, 3, 11, 18, 5], [0, 16, 5, 1, 19, 10]];
    sp.forEach(([a, b, c, d, e, f], i) => H.line(a, b, c, d, e, f, 2, 0.4, (x, y, z) => hc(x, y, z, i)));
  },
  bob(H, hc) {
    hairShell(H, hc, (x, y, z) => y >= 13 || nape(x, y, z) || (side(x) && y >= 1), 1);
    for (const x of [-9, 8]) for (let y = 1; y < 17; y++) for (let z = -6; z < 8; z++) H.set(x, y, z, hc(x, y, z, 1, y < 3));
    bangs(H, hc, [[-8, 2, 2], [-6, 12, 11], [6, 2, 2]]);
  },
  long(H, hc) {
    hairShell(H, hc, (x, y, z) => y >= 13 || z <= 0 || (side(x) && y >= 0));
    for (let x = -9; x < 9; x++) {
      const b = -15 + Math.floor(hash(x, 3) * 5);
      for (let y = b; y < 15; y++) H.set(x, y, -HZ - 2, hc(x, y, -HZ - 2, x, y < b + 2));
      if (hash(x, 9) > 0.5) for (let y = b + 3; y < 13; y++) H.set(x, y, -HZ - 3, hc(x, y, -HZ - 3, x + 1, y < b + 5));
    }
    for (const x of [-9, 8]) { const b = -4 + Math.floor(hash(x) * 3); for (let y = b; y < 2; y++) for (let z = -6; z < 2; z++) H.set(x, y, z, hc(x, y, z, 5, y < b + 2)); }
    for (const s of [-1, 1]) for (let y = -6; y < 12; y++) {
      const off = Math.round(Math.sin(y * 0.35)) * s, w = y > 2 ? 3 : 2;
      for (let k = 0; k < w; k++) { const x = s < 0 ? -9 + off + k : 8 + off - k; for (const z of [HZ, HZ + 1]) if (!cellInHead(x, y, z)) H.set(x, y, z, hc(x, y, z, 7 + s, y < -4)); }
    }
    bangs(H, hc, BANGS_ANIME);
  },
  ponytail(H, hc, cfg) {
    hairShell(H, hc, (x, y, z) => y >= 13 || nape(x, y, z) || (side(x) && y >= 2 && z <= 7));
    bangs(H, hc, BANGS_ANIME);
    const ribbon = color(cfg.topColor2);
    H.box(-2, 10, -HZ - 3, 2, 13, -HZ - 1, (x, y) => y === 10 ? darken(ribbon, 0.75) : ribbon);
    for (let y = -14; y < 12; y++) {
      const zc = -HZ - 4 - Math.round(1.6 * Math.sin((12 - y) / 7)), w = y > 4 ? 2 : y > -6 ? 2 : 1;
      H.box(-w, y, zc - (y > 4 ? 1 : 0), w, y + 1, zc + 1, (x, yy, z) => hc(x, yy + 6, z, 11, yy < -12));
    }
  },
  pigtails(H, hc, cfg) {
    hairShell(H, hc, (x, y, z) => y >= 13 || nape(x, y, z) || (side(x) && y >= 2 && z <= 7));
    bangs(H, hc, BANGS_ANIME);
    const ribbon = color(cfg.topColor2);
    for (const s of [-1, 1]) {
      const xb = s < 0 ? -11 : 9;
      H.box(xb, 10, -2, xb + 2, 13, 1, ribbon);
      for (let y = -12; y < 12; y++) {
        const xc = s * (11 + Math.round(Math.sin((12 - y) / 6) * 1.5)) + (s < 0 ? 0 : -1), w = y > -4 ? 2 : 1;
        H.box(xc - w + 1, y, -3, xc + w, y + 1, w > 1 ? 2 : 0, (x, yy, z) => hc(x, yy + 6, z, 4 + s, yy < -10));
      }
    }
  },
  bun(H, hc, cfg) {
    hairShell(H, hc, (x, y, z) => y >= 13 || nape(x, y, z) || (side(x) && y >= 2 && z <= 7));
    bangs(H, hc, BANGS_SIDE);
    H.ellipsoid(0, 15, -8, 4.6, 4.2, 4.6, (x, y, z) => hc(x, y, z, 6), false, (x, y, z) => (noise(x, y, z, 2, 5) - 0.5) * 0.25);
    H.box(-3, 13, -6, 3, 14, -4, color(cfg.topColor2));
  },
  mohawk(H, hc) {
    hairShell(H, hc, (x, y, z) => Math.abs(x + 0.5) <= 2.5 && y >= 13);
    for (let x = -2; x < 2; x++) for (let z = -8; z < 7; z++) {
      const h = 21 - Math.abs(z + 1) * 0.35 + (hash(x, z) - 0.5);
      for (let y = 16; y < h; y++) H.set(x, y, z, hc(x, y, z, 2, y > h - 2));
    }
  },
  curly(H, hc) {
    H.ellipsoid(0, 10, -1, 12.5, 10.5, 11.5, (x, y, z) => {
      if (cellInHead(x, y, z)) return null;
      if (z >= 5 && y <= 12 && Math.abs(x + 0.5) <= 7.5) return null;
      if (y < 2 && z > -2) return null;
      return hc(x, y, z, (x * 7 + z) & 7);
    }, false, (x, y, z) => (noise(x, y, z, 2.2, 9) - 0.5) * 0.35);
    hairShell(H, hc, (x, y, z) => y >= 13 || nape(x, y, z) || (side(x) && y >= 2));
    bangs(H, hc, [[-8, 2, 8], [-6, 2, 11], [-4, 3, 12], [-1, 2, 11], [1, 3, 12], [4, 2, 11], [6, 2, 8]]);
  },
  // longo, armado e ondulado até o quadril, com mechas laterais que se abrem como orelhas (presas por grampos)
  voluminous(H, hc, cfg) {
    const background = cfg.hairColor2 ? color(cfg.hairColor2) : null;
    // camada de dentro (perto do corpo) e as pontas puxam para a cor das pontas
    const shade = (x, y, z, strand, inner) => {
      const c = hc(x, y, z, strand, false);
      return background && inner > 0 ? mix(c, background, Math.min(0.85, inner)) : c;
    };
    hairShell(H, hc, (x, y, z) => y >= 12 || z <= 0 || (side(x) && y >= 0), 1);
    // massa de trás: arredondada, alarga para baixo e termina em mechas pontudas que viram para fora
    for (let x = -16; x < 16; x++) {
      const ax = Math.abs(x + 0.5), lock = Math.floor((x + 40) / 3), mid = ((x + 40) % 3) === 1;
      const end = -14 - Math.floor(hash(lock, 4) * 5) - (mid ? 2 : 0) - Math.round(2 * Math.cos(ax * 0.25));
      for (let y = end; y < 15; y++) {
        const t = Math.min(1, Math.max(0, (14 - y) / 30)), pe = y - end;
        // largura: estreita na nuca, cheia nos ombros, com ondas e as pontas de baixo abrindo para fora
        const halfWidth = 8.5 + 5 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + 0.9 * Math.sin(y * 0.55) + (pe < 3 ? 1.5 - pe * 0.4 : 0);
        if (ax > halfWidth) continue;
        const edge = Math.sqrt(Math.max(0, 1 - (ax / halfWidth) ** 2));   // perfil redondo (mais fundo no meio)
        const depth = Math.max(1, Math.round((1.5 + 4 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2)) * edge
          + (noise(x, y, 0, 3, 7) - 0.5) * 2.2 - (pe < 2 ? 1 : 0)));
        const zf = y >= 1 ? -HZ - 1 : -4, zt = Math.min(zf, -HZ - 1 - depth);
        for (let z = zt; z <= zf; z++) {
          if (cellInHead(x, y, z)) continue;
          const inner = (z - zt) / Math.max(1, zf - zt) * 0.6 + Math.max(0, t - 0.5) * 0.8 - (z === zt ? 0.3 : 0);
          const c = shade(x, y, z, lock, inner);
          H.set(x, y, z, hash(lock, 9) < 0.3 || pe === 0 ? darken(c, 0.9) : c);
        }
      }
    }
    // mechas da frente, caindo sobre os ombros
    for (const s of [-1, 1]) for (let y = -9; y < 13; y++) {
      const off = Math.round(Math.sin(y * 0.45) * 1.2), w = y > 0 ? 3 : 2 + (y > -6 ? 1 : 0);
      for (let k = 0; k < w; k++) {
        const x = s < 0 ? -9 - k + off : 8 + k - off;
        for (let z = (y < 1 ? 3 : 0); z < HZ + (y > 4 ? 1 : 0); z++) {
          if (cellInHead(x, y, z)) continue;
          H.set(x, y, z, shade(x, y, z, 7 + s + k, (y < -3 ? 0.5 : 0) + (k === w - 1 ? 0.25 : 0)));
        }
      }
    }
    // volume dos lados: enche a cabeça de lado (entre chifre, mecha-orelha e massa de trás), arredondado e fofo
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) for (let y = -3; y < 17; y++) for (let z = -HZ - 4; z < 4; z++) {
      const x = s < 0 ? -9 - k : 8 + k;
      const q = ((k + 0.5) / 5.2) ** 2 + ((y + 0.5 - 7) / 10) ** 2 + ((z + 0.5 + 3) / 7.5) ** 2;
      if (q > 1 + (noise(x, y, z, 2.5, 3) - 0.5) * 0.35 || cellInHead(x, y, z)) continue;
      H.set(x, y, z, shade(x, y, z, 10 + s + (k >> 1), Math.max(0, (6 - y) / 14) + (z < -HZ ? 0.15 : 0)));
    }
    // mechas-orelha: saem dos lados, caem e viram a ponta para cima
    const hairClip = color(cfg.accessoryColor || '3A2A3A');
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, cx = s * (8 + 11 * t), cy = 12 - 7.5 * t + 6 * t ** 4;
        H.ellipsoid(cx, cy, 0.5, 1.9, 3.6 - 1.8 * t, 2.4 - 0.9 * t,
          (x, y, z) => (cellInHead(x, y, z) ? null : shade(x, y, z, 12 + s, y < cy - 1.2 ? 0.6 : 0)));
      }
      const gx = s < 0 ? -15 : 13;
      H.box(gx, 7, 1, gx + 2, 11, 4, (x, y) => (y === 8 ? mix(hairClip, 'FFFFFF', 0.3) : hairClip));
    }
    bangs(H, hc, BANGS_VOLUMINOUS);
  },
  braid(H, hc, cfg) {
    hairShell(H, hc, (x, y, z) => y >= 13 || nape(x, y, z) || (side(x) && y >= 2 && z <= 7));
    bangs(H, hc, BANGS_SIDE);
    for (let y = -17; y < 10; y++) {
      const ph = Math.floor((y + 40) / 2) % 2, xc = ph ? 0 : -1;
      H.box(xc - 1, y, -HZ - 3, xc + 2, y + 1, -HZ - 1, (x, yy, z) => (yy % 2 === 0 ? darken(hc(x, yy + 6, z, 3), 0.82) : hc(x, yy + 6, z, 3)));
    }
    H.box(-2, -18, -HZ - 3, 2, -16, -HZ - 1, color(cfg.topColor2));
    H.ellipsoid(-0.5, -20, -HZ - 2, 2, 2.5, 1.5, (x, y, z) => hc(x, y + 6, z, 9, true));
  },
};

// mecha de outra cor na franja (cfg.streakColor), por cima de qualquer cabelo
export function hairStreak(H, cfg) {
  if (!cfg.streakColor) return;
  const c = color(cfg.streakColor);
  for (const e of H.cells.values()) if (e.z >= HZ && (e.x === 1 || e.x === 2) && e.y >= 9)
    H.set(e.x, e.y, e.z, darken(c, 0.9 + 0.1 * hash(e.x, e.y, 5)));
}

// ---------------- acessórios de cabeça ----------------
// Um desenho por peça (registradas em parts/builtin.js). Os pares (orelhas, chifres) desenham um lado
// por chamada (s = -1 direito, +1 esquerdo), na mesma ordem de antes: lado direito inteiro, depois o esquerdo.
export const HEAD_ACCESSORIES = {
  elfEars(H, cfg, hc, s) {
    const skin = color(cfg.skin);
    for (let k = 0; k < 6; k++) {
      const x = s < 0 ? -9 - k : 8 + k, y0 = 6 + Math.floor(k * 0.6), y1 = 9 + Math.floor(k * 0.9);
      for (let y = y0; y < y1 + (k === 5 ? 1 : 0); y++) for (let z = -2; z < 0; z++)
        H.set(x, y, z, z === -1 && k < 4 && y > y0 && y < y1 - 1 ? mix(skin, 'D07070', 0.3) : skin);
    }
  },
  catEars(H, cfg, hc, s) {
    for (let k = 0; k < 6; k++) {
      const w = 6 - k, cx = s * 5.5 - 0.5;
      for (let x = Math.round(cx - w / 2); x < Math.round(cx - w / 2) + w; x++) for (let z = -2; z < 1; z++) {
        const edge = x === Math.round(cx - w / 2) || x === Math.round(cx - w / 2) + w - 1 || k >= 4;
        H.set(x, 16 + k, z, z === 0 && !edge ? color('F2A7B0') : hc(x, 16 + k, z, 9));
      }
    }
  },
  horns(H, cfg, hc, s) {
    const ca = color(cfg.accessoryColor);
    H.curve([[s * 4.5, 15, 3], [s * 5.5, 18, 3], [s * 6.5, 20.5, 0.5], [s * 6.8, 21.5, -2.5], [s * 6.2, 21.8, -5]], 1.9, 0.5,
      (x, y, z, t) => mix(ca, mix(ca, 'E8D8C0', 0.6), t));
  },
  // chifres curvos (de cabra): sobem, curvam para trás e descem; accessoryColor2 pinta o da esquerda
  curvedHorns(H, cfg, hc, s) {
    const ca = color(cfg.accessoryColor);
    const base = s < 0 ? ca : color(cfg.accessoryColor2 || cfg.accessoryColor), pale = mix(base, 'FFFFFF', 0.28);
    H.curve([[s * 5, 15, 1], [s * 6.2, 18, 0.5], [s * 8.2, 19.4, -1.2], [s * 10.2, 18.8, -2.8], [s * 11.2, 16.8, -3], [s * 11, 14.8, -1.8], [s * 10.2, 13.6, -0.6]],
      2, 0.55, (x, y, z, t) => (Math.floor(t * 14) % 3 === 2 ? pale : mix(base, darken(base, 0.75), t)));
  },
  ramHorns(H, cfg, hc, s) {
    const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 1.7; pts.push([s * (8.5 + i * 0.22), 12 + 4.2 * Math.cos(a), -0.5 - 4.2 * Math.sin(a)]); }
    H.curve([[s * 6, 15, 1], ...pts], 2.2, 0.8, (x, y, z, t) => (Math.floor(t * 18) % 2 ? color('C8B48C') : color('A8946C')));
  },
  beard(H, cfg, hc) {
    for (let x = -8; x < 8; x++) for (let y = -6; y < 9; y++) for (let z = 3; z < HZ + 2; z++) {
      if (cellInHead(x, y, z)) continue;
      const ax = Math.abs(x + 0.5);
      let ok = false;
      if (y >= 2 && y <= 8 && ax >= 6.5 && z >= HZ && z <= HZ) ok = true;                      // costeletas
      if (y === 3 && ax <= 4.5 && z === HZ) ok = true;                                          // bigode
      if (y <= 2 && y >= 0 && ax >= 2.5 && z >= HZ && z <= HZ) ok = true;                       // lados da boca
      if (y < 0 && ax <= 7.5 - (-y) * 0.7 && z >= HZ - 6 && z <= HZ + 1) ok = true;             // barba abaixo do queixo
      if (ok) H.set(x, y, z, hc(x, y + 14, z, 8, y < -4));
    }
  },
};
// presas da boca 'tusks': saem da frente do rosto (voxels no modelo do cabelo)
export function tusksVoxels(H) { for (const x of [-3, 2]) { H.set(x, 2, HZ, [0.95, 0.94, 0.86]); H.set(x, 3, HZ, [0.95, 0.94, 0.86]); } }

// ======================================================================================
// CABEÇA: chapéus e capacetes (entram no mesmo modelo do cabelo e cortam o que ficaria por cima)
// ======================================================================================
export const inBangs = (x, y, z) => (z === HZ || z === HZ + 1) && Math.abs(x + 0.5) <= 7.5 && y < 15;
export function trim(H, yMin, keep) {
  for (const k of [...H.cells.keys()]) { const e = H.cells.get(k); if (e.y >= yMin && !(keep && keep(e.x, e.y, e.z))) H.cells.delete(k); }
}
export const HEADWEAR = {
  none() {},
  wizardHat(H, c1, c2) {
    trim(H, 15, inBangs);
    for (let x = -14; x < 14; x++) for (let z = -14; z < 14; z++) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d <= 13.5) H.set(x, 15, z, d > 12.4 ? darken(c1, 0.75) : c1);
    }
    for (let y = 16; y < 34; y++) {
      const t = (y - 16) / 18, r = 9.6 * (1 - t) + 0.7, cz = -t * t * 8;
      for (let x = -11; x < 11; x++) for (let z = -18; z < 11; z++)
        if (Math.hypot(x + 0.5, z + 0.5 - cz) <= r) H.set(x, y, z, y <= 17 ? c2 : mix(darken(c1, 0.8), c1, t + 0.2));
    }
    for (const [x, y] of [[3, 21], [2, 22], [4, 22], [3, 23], [3, 22]]) H.set(x, y, Math.round(Math.sqrt(Math.max(0, 9.6 * 9.6 * Math.pow(1 - (y - 16) / 18, 2) - 9))) - 1, c2);
  },
  hunterHat(H, c1, c2) {
    trim(H, 14, inBangs);
    for (let y = 14; y < 23; y++) {
      const t = (y - 14) / 8, rx = 9.9 - t * 6, rz = 10.3 - t * 4.5, cz = -t * 4;
      for (let x = -11; x < 11; x++) for (let z = -16; z < 12; z++) {
        const q = ((x + 0.5) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2;
        if (q <= 1) H.set(x, y, z, y === 15 ? darken(c1, 0.75) : mix(darken(c1, 0.85), c1, t));
      }
    }
    for (let x = -8; x < 8; x++) for (let z = 8; z < 12; z++) H.set(x, 14 + (z > 9 ? 1 : 0), z, darken(c1, 0.8));   // aba da frente
    H.line(6, 17, -1, 12, 27, -9, 1.1, 0.4, c2);                                                          // pena
    H.line(6.5, 18, -1.5, 11, 25, -8, 0.6, 0.3, mix(c2, 'FFFFFF', 0.35));
  },
  hood(H, c1) {
    trim(H, 0, inBangs);
    const opening = (x, y, z) => z >= 4 && Math.abs(x + 0.5) <= 7.5 && y >= 1 && y <= 13;
    for (let x = -12; x < 12; x++) for (let y = -2; y < 22; y++) for (let z = -14; z < 11; z++) {
      if (cellInHead(x, y, z) || opening(x, y, z)) continue;
      let ok = headSdf(x, y, z, 10.5, 10, 9.5, 5) <= 0 && y >= 0;
      if (!ok && y >= 13 && z <= -4) { const t = (y - 13) / 7; ok = Math.hypot(x + 0.5, z + 0.5 + 6 + t * 4) <= 5.5 * (1 - t) && t < 1; }   // ponta
      if (!ok && y < 0 && (Math.abs(x + 0.5) >= 6.5 || z <= -5 || z >= 5) && Math.abs(x + 0.5) <= 10.5 && z >= -9 && z <= 7) ok = true;   // gola
      if (!ok) continue;
      const edge = z >= 3 && Math.abs(x + 0.5) <= 8.5 && y <= 14 && y >= 0;
      H.set(x, y, z, edge ? darken(c1, 0.6) : mix(darken(c1, 0.82), c1, (y + 2) / 20));
    }
  },
  helmet(H, c1, c2) {
    trim(H, 2, (x, y, z) => inBangs(x, y, z) && y <= 11 && Math.abs(x + 0.5) <= 6.5);
    for (let x = -11; x < 11; x++) for (let y = 2; y < 20; y++) for (let z = -11; z < 11; z++) {
      if (cellInHead(x, y, z) || headSdf(x, y, z, 10, 9.6, 9.2, 3) > 0) continue;
      const nasal = Math.abs(x + 0.5) < 1 && y >= 5;
      if (z >= 4 && Math.abs(x + 0.5) <= 6.5 && y <= 11 && !nasal) continue;
      const rivet = (y === 4 || y === 13) && (x + z) % 4 === 0;
      H.set(x, y, z, rivet ? mix(c1, 'FFFFFF', 0.45) : y >= 15 ? mix(c1, 'FFFFFF', 0.15) : y <= 3 ? darken(c1, 0.75) : c1);
    }
    for (let z = -9; z < 7; z++) { const h = 3 - Math.abs(z + 1) * 0.2; for (let y = 18; y < 18 + h; y++) for (const x of [-1, 0]) H.set(x, y, z, darken(c2, 0.85 + 0.2 * hash(x, y, z))); }
  },
  vikingHelmet(H, c1, c2) {
    trim(H, 11, inBangs);
    for (let x = -11; x < 11; x++) for (let y = 11; y < 20; y++) for (let z = -11; z < 11; z++) {
      if (cellInHead(x, y, z)) continue;
      if (headSdf(x, y, z, 10, 10, 9.4, 5) > 0) continue;
      H.set(x, y, z, y <= 12 ? c2 : mix(c1, 'FFFFFF', (y - 12) * 0.03));
    }
    H.box(-1, 5, 7, 1, 12, 9, c1);
    for (const s of [-1, 1]) H.curve([[s * 9.5, 13, 0], [s * 12.5, 15, 0], [s * 14.5, 19, -1], [s * 15, 23, -2.5]], 2.2, 0.6, (x, y, z, t) => mix('E9DEC6', 'FFFFFF', t * 0.6));
  },
  crown(H, c1, c2) {
    for (let x = -9; x < 9; x++) for (let z = -8; z < 8; z++) {
      if (!(x === -9 || x === 8 || z === -8 || z === 7)) continue;
      H.set(x, 16, z, darken(c1, 0.8)); H.set(x, 17, z, (x + z) % 4 === 0 ? c2 : c1);
      if ((x + z + 40) % 3 === 0) { H.set(x, 18, z, c1); H.set(x, 19, z, mix(c1, 'FFFFFF', 0.3)); }
    }
  },
  bandana(H, c1) {
    for (let x = -10; x < 10; x++) for (let y = 12; y < 14; y++) for (let z = -10; z < 10; z++) {
      if (cellInHead(x, y, z)) continue;
      if (headSdf(x, y, z, 9, 9, 8, 5) <= 0 || touchesHead(x, y, z) || H.has(x, y, z)) H.set(x, y, z, y === 12 ? darken(c1, 0.85) : c1);
    }
    H.box(-1, 11, -11, 1, 15, -9, darken(c1, 0.8));
    H.box(-2, 5, -11, -1, 11, -10, c1); H.box(1, 6, -11, 2, 11, -10, c1);
  },
};

/**
 * Espaço da cabeça para quem desenha peças no modelo do cabelo (coordenadas locais da cabeça, em voxels:
 * x -8..8, y 0..16 do queixo ao topo, z -7..7 com a frente plana em z = 7; o personagem olha para +z e o
 * lado direito dele é -x).
 */
export const HEAD_SPACE = { HW, HC, CH, HZ, cellInHead, touchesHead, headSdf, inBangs };
