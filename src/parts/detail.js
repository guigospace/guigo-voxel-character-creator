// parts/detail.js — peças em níveis de detalhe: as versões melhores das peças básicas (cada uma diz de qual em `upgradeOf`).
//
//  - tier 'detailed' (NPC intermediário): forma em camadas, mas com poucos tons em blocos grandes. O motor junta faces
//    vizinhas da mesma cor, então elas pesam menos que as básicas, que variam a cor voxel a voxel. Entram nos NPCs com
//    randomNpc(raça, semente, { detail: 'detailed' });
//  - tier 'player' (jogador e personagens importantes): mais volume e forma. Nunca são sorteadas. O jogador pode usar
//    qualquer peça, inclusive as de NPC: o nível só limita os sorteios.
//
// Regra de desenho: um destaque por região (cabeça, peito, cintura, saia) e o resto liso; nada de detalhe sobre detalhe.
// builtin.js registra a lista DETAIL_PARTS junto com as outras peças do pacote.
import { color, mix, darken, hash } from 'guigo-voxel-engine';
import { headSdf, touchesHead, trim, inBangs } from '../head.js';
import { cellInHead, HZ } from '../face.js';

/** @type {Array<[string, any]>} [encaixe, definição], na ordem dos menus */
export const DETAIL_PARTS = [];
const dtAdd = (slot, def) => { DETAIL_PARTS.push([slot, def]); };

export const DT_GOLD = 'D9AE3C', DT_WHITE = 'EFE9DC', DT_LEATHER = '7A4E28';
export const dtLight = (c, t) => mix(c, 'FFFFFF', t);

// ---------------- cabelo: tons ----------------
/** Poucos tons: 5 faixas de altura, com a borda desencontrada por mecha, e 2 brilhos de mecha. */
export function dtMidTone(cfg) {
  const base = color(cfg.hairColor), tips = cfg.hairColor2 ? color(cfg.hairColor2) : darken(base, 0.62);
  const bands = [dtLight(base, 0.13), base, mix(base, tips, 0.32), mix(base, tips, 0.65), mix(base, tips, 0.92)];
  const tones = [1, 0.9].map((k) => bands.map((c) => darken(c, k)));
  return (lock, y) => {
    const yy = y + Math.floor(hash(lock, 21) * 4), b = yy >= 15 ? 0 : yy >= 6 ? 1 : yy >= -1 ? 2 : yy >= -9 ? 3 : 4;
    return tones[lock & 1][b];
  };
}
export const dtLock = (x, z) => (Math.abs(x + 0.5) > 8 ? 60 + Math.floor((z + 42) / 3) : Math.floor((x + 41) / 3));

export function dtShell(H, paint, cond, g = 1) {
  for (let x = -10 - g; x < 10 + g; x++) for (let y = -1; y < 18 + g; y++) for (let z = -HZ - g - 1; z < HZ + g + 1; z++) {
    if (cellInHead(x, y, z) || !(headSdf(x, y, z, 8 + g, 8 + g, 7 + g, 4 + g) <= 0 || touchesHead(x, y, z))) continue;
    if (cond(x, y, z)) H.set(x, y, z, paint(x, y, z));
  }
}
/** Franja em duas camadas: [x0, largura, ponta]. */
export function dtBangs(H, paint, locks, layer = 3) {
  locks.forEach(([x0, w, b], i) => {
    for (let x = x0; x < x0 + w; x++) {
      for (let y = b; y < 17; y++) H.set(x, y, HZ, paint(x, y, HZ, i));
      for (let y = Math.max(b + layer, 8); y < 17; y++) H.set(x, y, HZ + 1, paint(x, y, HZ + 1, i));
    }
  });
}
export const DT_BANGS = [[-8, 2, 4], [-6, 2, 9], [-4, 2, 11], [-2, 2, 9], [0, 2, 7], [2, 2, 11], [4, 2, 9], [6, 2, 4]];
const DT_BANGS_FINE = [[-8, 1, 2], [-7, 1, 4], [-6, 1, 8], [-5, 2, 11], [-3, 1, 10], [-2, 1, 8], [-1, 1, 6], [0, 1, 8], [1, 2, 11], [3, 1, 10], [4, 1, 9], [5, 1, 10], [6, 1, 4], [7, 1, 2]];

/** Mechas da frente, caindo sobre os ombros (blocos retos nos NPCs, onda no jogador). */
export function dtFrontLocks(H, paint, end, wavy) {
  for (const s of [-1, 1]) for (let y = end; y < 11; y++) {
    const off = wavy ? Math.round(Math.sin(y * 0.45) * 1.2) : y < 0 ? 1 : 0, w = y > 2 ? 3 : y > end + 2 ? 2 : 1;
    for (let k = 0; k < w; k++) for (let z = y < 1 ? 5 : 2; z < HZ + 1; z++) {   // embaixo, à frente do ombro
      const x = s < 0 ? -9 - k + off : 8 + k - off;
      if (!cellInHead(x, y, z)) H.set(x, y, z, paint(x, y, z, 70 + s + (wavy ? k : 0)));
    }
  }
}
export function dtBow(H, c, y, z, big) {
  const d = darken(c, 0.72), l = dtLight(c, 0.15);
  for (const s of [-1, 1]) {
    const b = (x0, x1, y0, y1, z0, z1, k) => H.box(s < 0 ? -x1 : x0, y0, z0, s < 0 ? -x0 : x1, y1, z1, k);
    b(1, big ? 4 : 5, y, y + 3, z, z + 2, d);
    if (big) { b(3, 8, y - 1, y + 5, z, z + 2, c); b(4, 7, y + 3, y + 4, z - 1, z, l); b(1, 3, y - 8, y, z, z + 1, c); b(2, 4, y - 11, y - 8, z, z + 1, d); }
    else b(3, 6, y - 1, y + 4, z, z + 2, c);
  }
  H.box(-1, y, z - 1, 1, y + 3, z + 2, l);
}
export const DT_COVER = (x, y, z) => y >= 12 || (z <= 0 && y >= 0) || ((x <= -9 || x >= 8) && y >= 1);

dtAdd('hair', { id: 'ponytailLayered', name: 'Rabo de cavalo em camadas', tier: 'detailed', upgradeOf: 'ponytail', draw({ voxels: H, cfg }) {
  const tone = dtMidTone(cfg), paint = (x, y, z) => tone(dtLock(x, z), y);
  dtShell(H, paint, DT_COVER);
  // rabo em blocos: sobe, enche e afina; três mechas com pontas em alturas diferentes
  for (const [i, x0, x1, end] of [[0, -4, -1, -9], [1, -1, 1, -14], [2, 1, 4, -11]]) {
    for (const [y0, y1, z0, z1] of [[8, 14, -14, -10], [0, 8, -16, -11], [-6, 0, -15, -11], [end, -6, -14, -12]])
      H.box(x0, y0, z0, x1, y1, z1, (x, y) => tone(i + 3, y));
  }
  dtBow(H, color(cfg.topColor2), 11, -11, false);
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), -1, false);
  dtBangs(H, (x, y, z, i) => tone(i, y), DT_BANGS);
} });

dtAdd('hair', { id: 'longLayered', name: 'Longo em camadas', tier: 'detailed', upgradeOf: 'long', draw({ voxels: H, cfg }) {
  const tone = dtMidTone(cfg), paint = (x, y, z) => tone(dtLock(x, z), y);
  dtShell(H, paint, (x, y, z) => DT_COVER(x, y, z) || ((x <= -9 || x >= 8) && y >= 0 && z <= 3));
  // costas: 8 mechas de 3 voxels, cada uma com fundura e ponta próprias
  for (let i = 0; i < 8; i++) {
    const x0 = -12 + i * 3, edge = i === 0 || i === 7, end = -13 - Math.floor(hash(i, 4) * 5) + (edge ? 5 : 0), d = edge ? 0 : 1 + (i & 1);
    const p = (x, y) => tone(i + 5, y);
    H.box(x0, 1, -HZ - 2 - d, x0 + 3, edge ? 9 : 13, -HZ, p);
    H.box(x0, -8, -HZ - 3 - d, x0 + 3, 1, -HZ + 1, p);
    H.box(x0, end, -HZ - 2 - d, x0 + 3, -8, -HZ, p);
    H.box(x0 + 1, end - 2, -HZ - 2 - d, x0 + 2, end, -HZ - 1, p);
  }
  dtFrontLocks(H, (x, y, z, l) => tone(l, y), -2, false);
  dtBangs(H, (x, y, z, i) => tone(i, y), DT_BANGS);
} });

/** Tons finos do jogador: a cor de cabelo do pacote com sombra por dentro e fios claros. */
function dtHeroPaint(cfg, hc) {
  const tips = cfg.hairColor2 ? color(cfg.hairColor2) : darken(cfg.hairColor, 0.6);
  return (x, y, z, strand = 0, inner = 0) => {
    const c = hc(x, y, z, strand);
    return inner > 0 ? mix(c, tips, Math.min(0.8, inner)) : c;
  };
}
dtAdd('hair', { id: 'ponytailFull', name: 'Rabo de cavalo cheio', tier: 'player', upgradeOf: 'ponytail', draw({ voxels: H, cfg, hairColor }) {
  const paint = dtHeroPaint(cfg, hairColor);
  dtShell(H, (x, y, z) => paint(x, y, z, dtLock(x, z)), DT_COVER);
  // rabo cheio, em arco, com mechas que se abrem nas pontas
  const strand = (pts, r0, r1, id) => H.curve(pts, r0, r1, (x, y, z, t) => paint(x, y, z, id + Math.floor((x + 40) / 2), t * 0.7 - (z < -14 ? 0.2 : 0)));
  strand([[0, 13, -10], [0, 14, -13], [0, 9, -15], [0, 1, -14.5], [0, -5, -13]], 3.4, 3.2, 3);
  strand([[0, 4, -14], [-2, -4, -14], [-4, -8, -13], [-6, -10, -14]], 3.2, 0.6, 5);
  strand([[0, 4, -14], [2, -4, -14], [4, -9, -14], [6, -11, -14]], 3.2, 0.6, 8);
  strand([[0, 0, -14], [0, -7, -15], [0, -11, -15], [1, -13, -16]], 3, 0.6, 11);
  dtBow(H, color(cfg.topColor2), 11, -11, true);
  dtFrontLocks(H, paint, 0, true);
  dtBangs(H, paint, DT_BANGS_FINE, 2);
} });

dtAdd('hair', { id: 'longBraided', name: 'Longo com trança', tier: 'player', upgradeOf: 'long', draw({ voxels: H, cfg, hairColor }) {
  const paint = dtHeroPaint(cfg, hairColor);
  dtShell(H, (x, y, z) => paint(x, y, z, dtLock(x, z)), (x, y, z) => DT_COVER(x, y, z) || ((x <= -9 || x >= 8) && y >= 0 && z <= 4));
  // costas onduladas e cheias; cada mecha termina em ponta, algumas viradas para fora
  for (let x = -15; x < 15; x++) {
    const ax = Math.abs(x + 0.5), lock = Math.floor((x + 40) / 3), centre = (x + 40) % 3 === 1;
    const end = -12 - Math.floor(hash(lock, 14) * 5) - (centre ? 3 : 0) + Math.round(ax * 0.35);
    for (let y = end; y < 14; y++) {
      const t = (14 - y) / 34, half = 8.5 + 5 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2) + 0.8 * Math.sin(y * 0.4);
      if (ax > half) continue;
      const depth = Math.max(1, Math.round((2 + 3.6 * Math.sin(Math.min(1, t * 1.3) * Math.PI / 2)) * Math.sqrt(1 - (Math.min(half, Math.abs(lock * 3 - 38.5)) / half) ** 2) + (lock & 1)));
      const z1 = y >= 1 ? -HZ : -HZ - 2;   // abaixo da nuca, fica atrás do balanço dos braços
      for (let z = -HZ - 1 - Math.max(depth, y >= 1 ? 1 : 2); z < z1; z++) if (!cellInHead(x, y, z)) H.set(x, y, z, paint(x, y, z, lock, z > -HZ - depth ? 0.45 : 0));
    }
  }
  dtBangs(H, paint, DT_BANGS_FINE, 2);
  // destaque do cabelo: uma trança só, de um lado, presa por fita; do outro, uma mecha curta
  const ribbon = color(cfg.topColor2);
  for (let y = -1; y < 9; y++) { const k = (y + 20) % 4; H.box(k < 2 ? 9 : 10, y, 5, k < 2 ? 12 : 13, y + 1, 8, (x, yy, z) => darken(paint(x, yy, z, 6), k === 0 ? 0.75 : 1.04)); }
  H.box(9, -3, 5, 13, -1, 8, ribbon); H.box(10, -4, 6, 12, -3, 8, paint(10, -6, 6, 6));
  for (let y = -1; y < 11; y++) for (let k = 0; k < (y > 2 ? 3 : 2); k++) for (let z = y < 1 ? 5 : 2; z < HZ + 1; z++) if (!cellInHead(-9 - k, y, z)) H.set(-9 - k, y, z, paint(-9 - k, y, z, 69));
} });

// ---------------- roupas: ajudas ----------------
/** Roupa cujo desenho depende do corpo já montado (o validador chama com o modelo vazio: nada a fazer). */
const dtClothing = (slot, def) => dtAdd(slot, { ...def, draw: (c) => { if (c.voxels.cells.size) def.draw(c); } });
export function dtBounds(V) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const { x, y, z } of V.cells.values()) [x, y, z].forEach((v, i) => { b[i] = Math.min(b[i], v); b[i + 3] = Math.max(b[i + 3], v + 1); });
  return { x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] };
}
/** Limites de cada fileira da saia. */
export function dtRows(V) {
  const r = new Map();
  for (const { x, y, z } of V.cells.values()) {
    const e = r.get(y) || r.set(y, { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }).get(y);
    e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x + 1); e.z0 = Math.min(e.z0, z); e.z1 = Math.max(e.z1, z + 1);
  }
  return r;
}
/** Pregas verticais (juntam na vertical) e barras. bands: [altura a partir da barra, cor] */
export function dtPleats(V, c, width, bands) {
  const rows = dtRows(V), y0 = Math.min(...rows.keys()), dk = darken(c, 0.8);
  V.paint((x, y, z) => {
    for (const [h, k] of bands) if (y - y0 === h) return k;
    const e = rows.get(y), side = x === e.x0 || x === e.x1 - 1;
    return (Math.floor(((side ? z : x) + 60) / width) & 1) ? dk : c;
  });
  return { rows, y0 };
}

// ---------------- Aventureira ----------------
dtClothing('top', { id: 'tunicScarf', name: 'Túnica com lenço', tier: 'detailed', upgradeOf: 'tunic',
  style: { shirt: 'S1', vest: 'C', sleeves: 'long', sleeve: 'S1', scarf: 'S2' },
  draw({ voxels: V, region, color1, torso: { tx0, tx1, tz0, tz1, tL } }) {
    if (region !== 'torso') return;
    const lt = color(DT_LEATHER);
    V.paint((x, y, z) => (x >= tx0 && x < tx1 && y >= 3 && y < tL - 1 && z >= tz1 - 1 && Math.abs(x + 0.5) < 2 ? color1 : null));
    V.box(tx1 - 1, 0, tz1 - 3, tx1 + 1, 4, tz1 + 1, (x, y) => (y === 3 ? darken(lt, 0.8) : lt));                 // bolsa na lateral do cinto
  } });
dtClothing('bottom', { id: 'pleatedSkirt', name: 'Saia pregueada', tier: 'detailed', upgradeOf: 'shortSkirt',
  style: { pants: 'I2', skirt: ['I1', 0.3], belt: 'C', buckle: 'O', stockingLength: 0.72 },
  draw({ voxels: V, region, color1 }) { if (region === 'skirt') dtPleats(V, color1, 2, [[0, color(DT_GOLD)]]); } });

dtClothing('top', { id: 'tunicWide', name: 'Túnica com cachecol', tier: 'player', upgradeOf: 'tunic',
  style: { shirt: 'S1', sleeves: 'long', sleeve: 'S1', puffed: true },
  draw({ voxels: V, region, side, color2, torso: { tx0, tx1, tz0, tz1, tL } }) {
    const gold = color(DT_GOLD), lt = color(DT_LEATHER), b = dtBounds(V);
    if (region === 'torso') {
      // cintura: um corpete de couro liso, só com a borda de cima; peito: liso, para o cachecol aparecer
      V.paint((x, y) => (x < tx0 || x >= tx1 || y < 1 || y > 6 ? null : y === 6 ? gold : lt));
      V.box(-5, tL - 1, tz0 - 1, 5, tL + 2, tz1 + 1, (x, y, z) => (Math.abs(x + 0.5) < 2 && Math.abs(z + 0.5) < 1.5 ? null : y === tL - 1 ? darken(color2, 0.8) : color2));
      V.box(-4, tL - 5, tz1 + 2, -1, tL - 1, tz1 + 4, (x, y) => (y === tL - 5 ? darken(color2, 0.7) : color2));
      V.box(tx1 - 1, 0, tz1 - 3, tx1 + 2, 4, tz1 + 1, (x, y) => (y === 3 ? darken(lt, 0.65) : darken(lt, 0.85)));  // bolsa na lateral
    } else if (region === 'arm' && side > 0) {
      V.box(b.x0, -2, b.z0 - 1, b.x1 + 1, 2, b.z1 + 1, (x, y) => (y === -2 ? gold : lt));                        // ombreira de um lado só
    }
  } });
dtClothing('bottom', { id: 'layeredSkirt', name: 'Saia em camadas', tier: 'player', upgradeOf: 'shortSkirt',
  style: { pants: 'I2', skirt: ['I1', 0.36], fullSkirt: true, belt: 'C', stockingLength: 0.72 },
  draw({ voxels: V, region, color1 }) {
    if (region !== 'skirt') return;
    // duas camadas: saia escura por baixo e a saia aberta na frente por cima, com uma barra dourada só
    const { rows, y0 } = dtPleats(V, darken(color1, 0.78), 2, [[0, color(DT_GOLD)]]);
    for (const [y, e] of rows) if (y > y0 + 2) for (let x = e.x0 - 1; x < e.x1 + 1; x++) for (let z = e.z0 - 1; z < e.z1 + 1; z++) {
      const edge = x < e.x0 || x >= e.x1 || z < e.z0 || z >= e.z1;
      if (!edge || (z >= e.z1 && Math.abs(x + 0.5) < 2 + (0 - y) * 0.6) || (z < e.z0 && Math.abs(x + 0.5) < 9)) continue;   // aberta na frente e sob a capa
      V.set(x, y, z, color1);
    }
  } });
dtClothing('shoes', { id: 'cuffedBoots', name: 'Botas de cano dobrado', tier: 'player', upgradeOf: 'boots', style: { boots: ['Z', 11] },
  draw({ voxels: V, region, color1 }) {
    if (region !== 'leg') return;
    const b = dtBounds(V), y = b.y0;
    V.box(b.x0, y + 9, b.z0, b.x1, y + 12, b.z1, (x, yy) => (yy === y + 9 ? darken(color1, 0.65) : dtLight(color1, 0.2)));
  } });
const dtCape = (id, name, hero) => dtAdd('cape', { id, name, tier: hero ? 'player' : 'detailed', upgradeOf: 'cape',
  draw({ voxels: V, cfg, m, torso: { tx0, tx1, tL } }) {
    const len = Math.round((tL + m.leg) * 0.75), c = color(cfg.topColor2), dk = darken(c, 0.78), gold = color(DT_GOLD);
    if (!hero) {
      V.box(tx0 + 1, -len, -1, tx1 - 1, 1, 0, (x, y) => (y <= 1 - len ? gold : (x + 40) % 4 < 2 ? c : dk));
      V.box(tx0 + 2, -1, -2, tx1 - 2, 2, 0, dk);
      return;
    }
    for (let y = -len; y < 1; y++) {
      const w = Math.round((-y / len) * 3);
      for (let x = tx0 - w; x < tx1 + w; x++) {
        const fold = (x + 42) % 4, z = Math.max(-6, -1 - Math.round(Math.max(0, -y - 5) * 0.55) - (fold < 2 && y < -5 ? 1 : 0));
        const k = y < -len + 2 ? gold : fold < 2 ? c : dk;
        V.set(x, y, z, k); if (z < -1) V.set(x, y, z + 1, darken(c, 0.6));
      }
    }
    V.box(tx0, -2, -2, tx1, 2, 0, dk);
  } });
dtCape('pleatedCape', 'Capa pregueada', false); dtCape('wideCape', 'Capa larga', true);

// ---------------- Maga ----------------
dtClothing('top', { id: 'robeBrooch', name: 'Robe com broche', tier: 'detailed', upgradeOf: 'robe',
  style: { shirt: 'S1', collar: 'S2', sleeves: 'long', sleeve: 'S1', cuff: 'S2', wideSleeve: true, mantle: 'S1-' },
  draw({ voxels: V, region, color1, color2, torso: { tx0, tx1, tz1, tL } }) {
    if (region === 'torso') {
      const m = darken(color1, 0.7);
      V.paint((x, y, z) => {
        if (y >= tL - 4 && y < tL) return y === tL - 4 ? color2 : m;                              // murça lisa com barra
        if (y >= 3 && z >= tz1 - 1 && x >= tx0 && x < tx1) return Math.abs(x + 0.5) < 2 ? dtLight(color1, 0.14) : null;
        return null;
      });
      V.box(-1, tL - 3, tz1 + 1, 1, tL - 1, tz1 + 3, color('5FC7D8'));                            // broche
    } else if (region === 'arm') V.paint((x, y) => (y >= -2 ? darken(color1, 0.7) : null));
  } });
dtClothing('bottom', { id: 'panelSkirt', name: 'Saia longa com painel', tier: 'detailed', upgradeOf: 'longSkirt', style: { pants: 'skin', skirt: ['I1', 0.92, 'I2'], belt: 'I2' },
  draw({ voxels: V, region, color1, color2 }) {
    if (region !== 'skirt') return;
    const { rows } = dtPleats(V, color1, 3, [[0, color2]]);
    V.paint((x, y, z) => (z === rows.get(y).z1 - 1 && Math.abs(x + 0.5) < 2 ? dtLight(color1, 0.14) : null));
  } });
function dtHat(H, c1, c2, hero) {
  trim(H, 15, inBangs);
  const R = hero ? 15.5 : 13.5, dk = darken(c1, 0.75);
  for (let x = -17; x < 17; x++) for (let z = -17; z < 16; z++) {
    const d = Math.hypot(x + 0.5, z + 0.5), a = Math.atan2(z + 0.5, x + 0.5);
    if (d > R) continue;
    const y = 15 + (hero && d > 9 ? Math.round(Math.sin(a * 3 + 0.6) * (d - 9) * 0.28) : 0);
    H.set(x, y, z, d > R - 1.3 ? c2 : c1);
    if (hero && d > 9) H.set(x, y - 1, z, darken(c1, 0.6));
  }
  const top = hero ? 35 : 32, tones = [darken(c1, 0.8), darken(c1, 0.9), c1, dtLight(c1, 0.08)];
  for (let y = 16; y < top; y++) {
    const t = (y - 16) / (top - 16), tt = hero ? t : Math.floor(t * 7) / 7, r = 9.6 * (1 - tt) + 0.9;   // NPC: degraus (menos faces)
    const cz = Math.round(-tt * tt * (hero ? 9 : 8)), cx = hero ? Math.round(Math.sin(t * 3) * 2.5) : 0;
    const crease = hero && (y === 23 || y === 28);
    for (let x = -12; x < 12; x++) for (let z = -20; z < 11; z++) {
      if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) > r + (crease ? 0.9 : 0)) continue;
      H.set(x, y, z, y <= 18 ? c2 : crease ? dk : tones[Math.min(3, Math.floor(t * 4))]);
    }
  }
  // fivela na faixa
  if (!hero) H.box(-3, 15, 9, 3, 20, 11, (x, y) => (Math.abs(x + 0.5) < 2 && y > 15 && y < 19 ? dk : dtLight(c2, 0.35)));
  if (hero) {
    // pena longa
    H.curve([[8, 17, 3], [12, 21, 0], [15, 25, -6], [16, 24, -12]], 1.5, 0.5, (x, y, z, t) => mix(DT_WHITE, c2, Math.floor(t * 4) / 5));
  }
}
dtAdd('headwear', { id: 'buckledHat', name: 'Chapéu de mago com fivela', tier: 'detailed', upgradeOf: 'wizardHat', draw: (c) => dtHat(c.voxels, c.color1, c.color2, false) });
dtAdd('headwear', { id: 'featherHat', name: 'Chapéu de mago com pena', tier: 'player', upgradeOf: 'wizardHat', draw: (c) => dtHat(c.voxels, c.color1, c.color2, true) });

dtClothing('top', { id: 'robeOpen', name: 'Robe aberto', tier: 'player', upgradeOf: 'robe',
  style: { shirt: 'S1', collar: 'S2', sleeves: 'long', sleeve: 'S1', highCollar: 'S1-' },
  draw({ voxels: V, region, side, color1, color2, torso: { tx0, tx1, tz0, tz1, tL } }) {
    const b = dtBounds(V), dk = darken(color1, 0.65), gem = color('5FC7D8');
    if (region === 'torso') {
      V.paint((x, y, z) => {
        if (x < tx0 || x >= tx1 || y >= tL || y < 1) return null;
        if (y < 4) return color2;                                                                      // faixa lisa na cintura
        return z >= tz1 - 1 && Math.abs(x + 0.5) < 3 ? color(DT_WHITE) : null;                          // peito claro, continua no painel da saia
      });
      // murça curta, fechada pelo broche (o destaque do peito)
      V.box(b.x0 - 1, tL - 4, tz0 - 1, b.x1 + 1, tL, tz1 + 1, (x, y, z) => (V.has(x, y, z) && z < tz1 && z >= tz0 && x >= b.x0 && x < b.x1 ? null : y === tL - 4 ? color2 : dk));
      V.box(-2, tL - 4, tz1 + 1, 2, tL - 1, tz1 + 3, color2); V.box(-1, tL - 3, tz1 + 3, 1, tL - 2, tz1 + 4, gem);
    } else if (region === 'forearm') {
      // manga em sino: abre em direção à mão e cai atrás
      const top = b.y1, bottom = b.y0 + 2;
      for (let y = bottom; y < top - 2; y++) {
        const g = Math.min(3, 1 + Math.floor((top - 2 - y) / 2.5));
        const [x0, x1, z0, z1] = [b.x0 - Math.min(2, g), b.x1 + Math.min(2, g), b.z0 - Math.min(2, g), b.z1 + Math.min(2, g)];
        for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
          if (!(x === x0 || x === x1 - 1 || z === z0 || z === z1 - 1)) { if (y > bottom && y < bottom + 3 || V.has(x, y, z)) continue; V.set(x, y, z, dk); continue; }
          V.set(x, y, z, y === bottom ? color2 : color1);
        }
      }
    }
  } });
dtClothing('bottom', { id: 'openRobeSkirt', name: 'Saia de robe aberto', tier: 'player', upgradeOf: 'longSkirt', style: { pants: 'skin', skirt: ['I1', 0.9, 'I2'], fullSkirt: true, belt: 'I2' },
  draw({ voxels: V, region, color1, color2 }) {
    if (region !== 'skirt') return;
    const inner = color(DT_WHITE), out = darken(color1, 0.72);
    const { rows, y0 } = dtPleats(V, color1, 2, [[0, color2]]);
    // painel claro liso na frente
    V.paint((x, y, z) => (z === rows.get(y).z1 - 1 && Math.abs(x + 0.5) <= 4 && y > y0 ? inner : null));
    // sobremanto aberto na frente, com borda dourada
    for (const [y, e] of rows) for (let x = e.x0 - 1; x < e.x1 + 1; x++) for (let z = e.z0 - 1; z < e.z1 + 1; z++) {
      if (!(x < e.x0 || x >= e.x1 || z < e.z0 || z >= e.z1)) continue;
      const u = x < e.x0 || x >= e.x1 ? z : x, hem = y0 + 3, gap = 4 + (0 - y) * 0.12, ax = Math.abs(x + 0.5);
      if (y < hem || (z >= e.z1 && ax < gap)) continue;
      V.set(x, y, z, z >= e.z1 && ax < gap + 1 ? color2 : ((u + 60) >> 2) & 1 ? out : darken(color1, 0.85));
    }
  } });
