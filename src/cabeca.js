// cabeca.js — cabelos, acessórios de cabeça (orelhas, chifres, barba) e chapéus/capacetes.
// Tudo entra no mesmo modelo de voxels (H); os chapéus cortam o cabelo que ficaria por cima.
import { cor, misturar, escurecer, hash, ruido } from 'guigo-voxel-engine';
import { HC, HZ, celulaNaCabeca } from './rosto.js';

// ======================================================================================
// CABELOS (voxels na cabeça). Também recebe orelhas, chifres, barba e presas.
// ======================================================================================
export function sdfCab(x, y, z, hx, hy, hz, r) {
  const p = [x + 0.5, y + 0.5 - HC, z + 0.5];
  const q = [Math.abs(p[0]) - (hx - r), Math.abs(p[1]) - (hy - r), Math.abs(p[2]) - (hz - r)];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r;
}
const VIZ26 = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) VIZ26.push([a, b, c]);
export const encosta = (x, y, z) => VIZ26.some(([a, b, c]) => celulaNaCabeca(x + a, y + b, z + c));
const nuca = (x, y, z) => z <= 0 && y >= 0;   // toda a parte de trás da cabeça

// base2 (opcional): cor das pontas; o cabelo passa para ela na metade de baixo (degradê de duas cores).
export function corDeCabelo(base, base2) {
  base = cor(base);
  const pontas = base2 ? cor(base2) : null;
  const esc = escurecer(base, 0.6), cla = misturar(base, 'FFFFFF', 0.15), bri = misturar(base, 'FFE6C8', 0.42);
  return (x, y, z, fio = 0, ponta = false) => {
    const t = Math.min(1, Math.max(0, (y + 16) / 32));
    let c = t < 0.6 ? misturar(esc, base, t / 0.6) : misturar(base, cla, (t - 0.6) / 0.4);
    if ((y === 12 || y === 13) && z >= -2 && hash(x >> 1, fio, 3) > 0.35) c = misturar(c, bri, 0.65);
    if (pontas && y < 10) c = misturar(c, pontas, Math.min(1, (10 - y) / 22));
    c = escurecer(c, 0.93 + 0.12 * hash(x >> 1, z >> 1, fio));
    return ponta ? escurecer(c, 0.85) : c;
  };
}

function cabeloCasca(H, hc, cond, g = 1) {
  for (let x = -8 - g - 1; x < 8 + g + 1; x++) for (let y = -1; y < 17 + g + 1; y++) for (let z = -HZ - g - 1; z < HZ + g + 1; z++) {
    if (celulaNaCabeca(x, y, z)) continue;
    if (!(sdfCab(x, y, z, 8 + g, 8 + g, 7 + g, 4 + g) <= 0 || encosta(x, y, z))) continue;
    if (cond(x, y, z)) H.set(x, y, z, hc(x, y, z));
  }
}
const lado = (x) => x <= -9 || x >= 8;
function franja(H, hc, mechas, extra = true) {
  mechas.forEach(([x0, w, b], i) => {
    for (let x = x0; x < x0 + w; x++) {
      for (let y = b; y < 17; y++) H.set(x, y, HZ, hc(x, y, HZ, i, y < b + 2));
      if (extra) for (let y = Math.max(b + 2, 13); y < 17; y++) H.set(x, y, HZ + 1, hc(x, y, HZ + 1, i + 3));
    }
  });
}
const FRANJA_CURTA = [[-8, 2, 9], [-6, 2, 12], [-4, 2, 13], [-2, 2, 12], [0, 2, 13], [2, 2, 12], [4, 2, 13], [6, 2, 9]];
const FRANJA_ANIME = [[-8, 2, 5], [-6, 2, 9], [-4, 2, 11], [-2, 2, 10], [0, 2, 7], [2, 2, 11], [4, 2, 9], [6, 2, 5]];
const FRANJA_VOLUMOSA = [[-8, 2, 3], [-6, 1, 9], [-5, 2, 11], [-3, 2, 10], [-1, 2, 7], [1, 2, 11], [3, 2, 10], [5, 1, 11], [6, 2, 3]];
const FRANJA_LADO = [[-8, 2, 6], [-6, 2, 10], [-4, 2, 12], [-2, 2, 13], [0, 2, 13], [2, 2, 14], [4, 2, 14], [6, 2, 11]];

export const CABELOS = {
  careca() {},
  curto(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => y >= 14 || nuca(x, y, z) || (lado(x) && y >= 3 && z <= 7));
    franja(H, hc, FRANJA_CURTA);
  },
  espetado(H, hc, cfg) {
    CABELOS.curto(H, hc);
    const sp = [[0, 17, 0, 0, 23, 1], [-4, 17, 1, -7, 22, 3], [4, 17, 1, 7, 22, 3], [-2, 17, -4, -4, 23, -7], [3, 17, -4, 5, 22, -8],
      [0, 15, -7, 0, 18, -13], [-6, 14, -5, -11, 17, -8], [6, 14, -5, 11, 17, -8], [-7, 15, 3, -11, 18, 5], [7, 15, 3, 11, 18, 5], [0, 16, 5, 1, 19, 10]];
    sp.forEach(([a, b, c, d, e, f], i) => H.linha(a, b, c, d, e, f, 2, 0.4, (x, y, z) => hc(x, y, z, i)));
  },
  chanel(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 1), 1);
    for (const x of [-9, 8]) for (let y = 1; y < 17; y++) for (let z = -6; z < 8; z++) H.set(x, y, z, hc(x, y, z, 1, y < 3));
    franja(H, hc, [[-8, 2, 2], [-6, 12, 11], [6, 2, 2]]);
  },
  longo(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || z <= 0 || (lado(x) && y >= 0));
    for (let x = -9; x < 9; x++) {
      const b = -15 + Math.floor(hash(x, 3) * 5);
      for (let y = b; y < 15; y++) H.set(x, y, -HZ - 2, hc(x, y, -HZ - 2, x, y < b + 2));
      if (hash(x, 9) > 0.5) for (let y = b + 3; y < 13; y++) H.set(x, y, -HZ - 3, hc(x, y, -HZ - 3, x + 1, y < b + 5));
    }
    for (const x of [-9, 8]) { const b = -4 + Math.floor(hash(x) * 3); for (let y = b; y < 2; y++) for (let z = -6; z < 2; z++) H.set(x, y, z, hc(x, y, z, 5, y < b + 2)); }
    for (const s of [-1, 1]) for (let y = -6; y < 12; y++) {
      const off = Math.round(Math.sin(y * 0.35)) * s, w = y > 2 ? 3 : 2;
      for (let k = 0; k < w; k++) { const x = s < 0 ? -9 + off + k : 8 + off - k; for (const z of [HZ, HZ + 1]) if (!celulaNaCabeca(x, y, z)) H.set(x, y, z, hc(x, y, z, 7 + s, y < -4)); }
    }
    franja(H, hc, FRANJA_ANIME);
  },
  rabo(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_ANIME);
    const fita = cor(cfg.corSuperior2);
    H.caixa(-2, 10, -HZ - 3, 2, 13, -HZ - 1, (x, y) => y === 10 ? escurecer(fita, 0.75) : fita);
    for (let y = -14; y < 12; y++) {
      const zc = -HZ - 4 - Math.round(1.6 * Math.sin((12 - y) / 7)), w = y > 4 ? 2 : y > -6 ? 2 : 1;
      H.caixa(-w, y, zc - (y > 4 ? 1 : 0), w, y + 1, zc + 1, (x, yy, z) => hc(x, yy + 6, z, 11, yy < -12));
    }
  },
  chiquinhas(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_ANIME);
    const fita = cor(cfg.corSuperior2);
    for (const s of [-1, 1]) {
      const xb = s < 0 ? -11 : 9;
      H.caixa(xb, 10, -2, xb + 2, 13, 1, fita);
      for (let y = -12; y < 12; y++) {
        const xc = s * (11 + Math.round(Math.sin((12 - y) / 6) * 1.5)) + (s < 0 ? 0 : -1), w = y > -4 ? 2 : 1;
        H.caixa(xc - w + 1, y, -3, xc + w, y + 1, w > 1 ? 2 : 0, (x, yy, z) => hc(x, yy + 6, z, 4 + s, yy < -10));
      }
    }
  },
  coque(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_LADO);
    H.elipsoide(0, 15, -8, 4.6, 4.2, 4.6, (x, y, z) => hc(x, y, z, 6), false, (x, y, z) => (ruido(x, y, z, 2, 5) - 0.5) * 0.25);
    H.caixa(-3, 13, -6, 3, 14, -4, cor(cfg.corSuperior2));
  },
  moicano(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => Math.abs(x + 0.5) <= 2.5 && y >= 13);
    for (let x = -2; x < 2; x++) for (let z = -8; z < 7; z++) {
      const h = 21 - Math.abs(z + 1) * 0.35 + (hash(x, z) - 0.5);
      for (let y = 16; y < h; y++) H.set(x, y, z, hc(x, y, z, 2, y > h - 2));
    }
  },
  cacheado(H, hc) {
    H.elipsoide(0, 10, -1, 12.5, 10.5, 11.5, (x, y, z) => {
      if (celulaNaCabeca(x, y, z)) return null;
      if (z >= 5 && y <= 12 && Math.abs(x + 0.5) <= 7.5) return null;
      if (y < 2 && z > -2) return null;
      return hc(x, y, z, (x * 7 + z) & 7);
    }, false, (x, y, z) => (ruido(x, y, z, 2.2, 9) - 0.5) * 0.35);
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2));
    franja(H, hc, [[-8, 2, 8], [-6, 2, 11], [-4, 3, 12], [-1, 2, 11], [1, 3, 12], [4, 2, 11], [6, 2, 8]]);
  },
  // longo, armado e ondulado até o quadril, com mechas laterais que se abrem como orelhas (presas por grampos)
  volumoso(H, hc, cfg) {
    const fundo = cfg.corCabelo2 ? cor(cfg.corCabelo2) : null;
    // camada de dentro (perto do corpo) e as pontas puxam para a cor das pontas
    const tom = (x, y, z, fio, dentro) => {
      const c = hc(x, y, z, fio, false);
      return fundo && dentro > 0 ? misturar(c, fundo, Math.min(0.85, dentro)) : c;
    };
    cabeloCasca(H, hc, (x, y, z) => y >= 12 || z <= 0 || (lado(x) && y >= 0), 1);
    // massa de trás: arredondada, alarga para baixo e termina em mechas pontudas que viram para fora
    for (let x = -16; x < 16; x++) {
      const ax = Math.abs(x + 0.5), mecha = Math.floor((x + 40) / 3), meio = ((x + 40) % 3) === 1;
      const fim = -14 - Math.floor(hash(mecha, 4) * 5) - (meio ? 2 : 0) - Math.round(2 * Math.cos(ax * 0.25));
      for (let y = fim; y < 15; y++) {
        const t = Math.min(1, Math.max(0, (14 - y) / 30)), pe = y - fim;
        // largura: estreita na nuca, cheia nos ombros, com ondas e as pontas de baixo abrindo para fora
        const meia = 8.5 + 5 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + 0.9 * Math.sin(y * 0.55) + (pe < 3 ? 1.5 - pe * 0.4 : 0);
        if (ax > meia) continue;
        const borda = Math.sqrt(Math.max(0, 1 - (ax / meia) ** 2));   // perfil redondo (mais fundo no meio)
        const prof = Math.max(1, Math.round((1.5 + 4 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2)) * borda
          + (ruido(x, y, 0, 3, 7) - 0.5) * 2.2 - (pe < 2 ? 1 : 0)));
        const zf = y >= 1 ? -HZ - 1 : -4, zt = Math.min(zf, -HZ - 1 - prof);
        for (let z = zt; z <= zf; z++) {
          if (celulaNaCabeca(x, y, z)) continue;
          const dentro = (z - zt) / Math.max(1, zf - zt) * 0.6 + Math.max(0, t - 0.5) * 0.8 - (z === zt ? 0.3 : 0);
          const c = tom(x, y, z, mecha, dentro);
          H.set(x, y, z, hash(mecha, 9) < 0.3 || pe === 0 ? escurecer(c, 0.9) : c);
        }
      }
    }
    // mechas da frente, caindo sobre os ombros
    for (const s of [-1, 1]) for (let y = -9; y < 13; y++) {
      const off = Math.round(Math.sin(y * 0.45) * 1.2), w = y > 0 ? 3 : 2 + (y > -6 ? 1 : 0);
      for (let k = 0; k < w; k++) {
        const x = s < 0 ? -9 - k + off : 8 + k - off;
        for (let z = (y < 1 ? 3 : 0); z < HZ + (y > 4 ? 1 : 0); z++) {
          if (celulaNaCabeca(x, y, z)) continue;
          H.set(x, y, z, tom(x, y, z, 7 + s + k, (y < -3 ? 0.5 : 0) + (k === w - 1 ? 0.25 : 0)));
        }
      }
    }
    // volume dos lados: enche a cabeça de lado (entre chifre, mecha-orelha e massa de trás), arredondado e fofo
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) for (let y = -3; y < 17; y++) for (let z = -HZ - 4; z < 4; z++) {
      const x = s < 0 ? -9 - k : 8 + k;
      const q = ((k + 0.5) / 5.2) ** 2 + ((y + 0.5 - 7) / 10) ** 2 + ((z + 0.5 + 3) / 7.5) ** 2;
      if (q > 1 + (ruido(x, y, z, 2.5, 3) - 0.5) * 0.35 || celulaNaCabeca(x, y, z)) continue;
      H.set(x, y, z, tom(x, y, z, 10 + s + (k >> 1), Math.max(0, (6 - y) / 14) + (z < -HZ ? 0.15 : 0)));
    }
    // mechas-orelha: saem dos lados, caem e viram a ponta para cima
    const grampo = cor(cfg.corAcessorio || '3A2A3A');
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, cx = s * (8 + 11 * t), cy = 12 - 7.5 * t + 6 * t ** 4;
        H.elipsoide(cx, cy, 0.5, 1.9, 3.6 - 1.8 * t, 2.4 - 0.9 * t,
          (x, y, z) => (celulaNaCabeca(x, y, z) ? null : tom(x, y, z, 12 + s, y < cy - 1.2 ? 0.6 : 0)));
      }
      const gx = s < 0 ? -15 : 13;
      H.caixa(gx, 7, 1, gx + 2, 11, 4, (x, y) => (y === 8 ? misturar(grampo, 'FFFFFF', 0.3) : grampo));
    }
    franja(H, hc, FRANJA_VOLUMOSA);
  },
  tranca(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_LADO);
    for (let y = -17; y < 10; y++) {
      const ph = Math.floor((y + 40) / 2) % 2, xc = ph ? 0 : -1;
      H.caixa(xc - 1, y, -HZ - 3, xc + 2, y + 1, -HZ - 1, (x, yy, z) => (yy % 2 === 0 ? escurecer(hc(x, yy + 6, z, 3), 0.82) : hc(x, yy + 6, z, 3)));
    }
    H.caixa(-2, -18, -HZ - 3, 2, -16, -HZ - 1, cor(cfg.corSuperior2));
    H.elipsoide(-0.5, -20, -HZ - 2, 2, 2.5, 1.5, (x, y, z) => hc(x, y + 6, z, 9, true));
  },
};

// mecha de outra cor na franja (cfg.corMecha), por cima de qualquer cabelo
export function mechaCabelo(H, cfg) {
  if (!cfg.corMecha) return;
  const c = cor(cfg.corMecha);
  for (const e of H.v.values()) if (e.z >= HZ && (e.x === 1 || e.x === 2) && e.y >= 9)
    H.set(e.x, e.y, e.z, escurecer(c, 0.9 + 0.1 * hash(e.x, e.y, 5)));
}

// ---------------- acessórios de cabeça ----------------
export function acessoriosCabeca(H, cfg, hc) {
  const acc = new Set(cfg.acessorios || []), pele = cor(cfg.pele), ca = cor(cfg.corAcessorio);
  if (acc.has('orelhasElficas')) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = s < 0 ? -9 - k : 8 + k, y0 = 6 + Math.floor(k * 0.6), y1 = 9 + Math.floor(k * 0.9);
    for (let y = y0; y < y1 + (k === 5 ? 1 : 0); y++) for (let z = -2; z < 0; z++)
      H.set(x, y, z, z === -1 && k < 4 && y > y0 && y < y1 - 1 ? misturar(pele, 'D07070', 0.3) : pele);
  }
  if (acc.has('orelhasFelinas')) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const w = 6 - k, cx = s * 5.5 - 0.5;
    for (let x = Math.round(cx - w / 2); x < Math.round(cx - w / 2) + w; x++) for (let z = -2; z < 1; z++) {
      const borda = x === Math.round(cx - w / 2) || x === Math.round(cx - w / 2) + w - 1 || k >= 4;
      H.set(x, 16 + k, z, z === 0 && !borda ? cor('F2A7B0') : hc(x, 16 + k, z, 9));
    }
  }
  if (acc.has('chifres')) for (const s of [-1, 1])
    H.curva([[s * 4.5, 15, 3], [s * 5.5, 18, 3], [s * 6.5, 20.5, 0.5], [s * 6.8, 21.5, -2.5], [s * 6.2, 21.8, -5]], 1.9, 0.5,
      (x, y, z, t) => misturar(ca, misturar(ca, 'E8D8C0', 0.6), t));
  // chifres curvos (de cabra): sobem, curvam para trás e descem; corAcessorio2 pinta o da esquerda
  if (acc.has('chifresCurvos')) for (const s of [-1, 1]) {
    const base = s < 0 ? ca : cor(cfg.corAcessorio2 || cfg.corAcessorio), clara = misturar(base, 'FFFFFF', 0.28);
    H.curva([[s * 5, 15, 1], [s * 6.2, 18, 0.5], [s * 8.2, 19.4, -1.2], [s * 10.2, 18.8, -2.8], [s * 11.2, 16.8, -3], [s * 11, 14.8, -1.8], [s * 10.2, 13.6, -0.6]],
      2, 0.55, (x, y, z, t) => (Math.floor(t * 14) % 3 === 2 ? clara : misturar(base, escurecer(base, 0.75), t)));
  }
  if (acc.has('chifresCarneiro')) for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 1.7; pts.push([s * (8.5 + i * 0.22), 12 + 4.2 * Math.cos(a), -0.5 - 4.2 * Math.sin(a)]); }
    H.curva([[s * 6, 15, 1], ...pts], 2.2, 0.8, (x, y, z, t) => (Math.floor(t * 18) % 2 ? cor('C8B48C') : cor('A8946C')));
  }
  if (acc.has('barba')) {
    for (let x = -8; x < 8; x++) for (let y = -6; y < 9; y++) for (let z = 3; z < HZ + 2; z++) {
      if (celulaNaCabeca(x, y, z)) continue;
      const ax = Math.abs(x + 0.5);
      let ok = false;
      if (y >= 2 && y <= 8 && ax >= 6.5 && z >= HZ && z <= HZ) ok = true;                      // costeletas
      if (y === 3 && ax <= 4.5 && z === HZ) ok = true;                                          // bigode
      if (y <= 2 && y >= 0 && ax >= 2.5 && z >= HZ && z <= HZ) ok = true;                       // lados da boca
      if (y < 0 && ax <= 7.5 - (-y) * 0.7 && z >= HZ - 6 && z <= HZ + 1) ok = true;             // barba abaixo do queixo
      if (ok) H.set(x, y, z, hc(x, y + 14, z, 8, y < -4));
    }
  }
  if (cfg.boca === 'presas') for (const x of [-3, 2]) { H.set(x, 2, HZ, [0.95, 0.94, 0.86]); H.set(x, 3, HZ, [0.95, 0.94, 0.86]); }
}

// ======================================================================================
// CABEÇA: chapéus e capacetes (entram no mesmo modelo do cabelo e cortam o que ficaria por cima)
// ======================================================================================
export const naFranja = (x, y, z) => (z === HZ || z === HZ + 1) && Math.abs(x + 0.5) <= 7.5 && y < 15;
export function cortar(H, yMin, manter) {
  for (const k of [...H.v.keys()]) { const e = H.v.get(k); if (e.y >= yMin && !(manter && manter(e.x, e.y, e.z))) H.v.delete(k); }
}
export const CABECAS = {
  nenhum() {},
  chapeuMago(H, c1, c2) {
    cortar(H, 15, naFranja);
    for (let x = -14; x < 14; x++) for (let z = -14; z < 14; z++) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d <= 13.5) H.set(x, 15, z, d > 12.4 ? escurecer(c1, 0.75) : c1);
    }
    for (let y = 16; y < 34; y++) {
      const t = (y - 16) / 18, r = 9.6 * (1 - t) + 0.7, cz = -t * t * 8;
      for (let x = -11; x < 11; x++) for (let z = -18; z < 11; z++)
        if (Math.hypot(x + 0.5, z + 0.5 - cz) <= r) H.set(x, y, z, y <= 17 ? c2 : misturar(escurecer(c1, 0.8), c1, t + 0.2));
    }
    for (const [x, y] of [[3, 21], [2, 22], [4, 22], [3, 23], [3, 22]]) H.set(x, y, Math.round(Math.sqrt(Math.max(0, 9.6 * 9.6 * Math.pow(1 - (y - 16) / 18, 2) - 9))) - 1, c2);
  },
  chapeuCacador(H, c1, c2) {
    cortar(H, 14, naFranja);
    for (let y = 14; y < 23; y++) {
      const t = (y - 14) / 8, rx = 9.9 - t * 6, rz = 10.3 - t * 4.5, cz = -t * 4;
      for (let x = -11; x < 11; x++) for (let z = -16; z < 12; z++) {
        const q = ((x + 0.5) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2;
        if (q <= 1) H.set(x, y, z, y === 15 ? escurecer(c1, 0.75) : misturar(escurecer(c1, 0.85), c1, t));
      }
    }
    for (let x = -8; x < 8; x++) for (let z = 8; z < 12; z++) H.set(x, 14 + (z > 9 ? 1 : 0), z, escurecer(c1, 0.8));   // aba da frente
    H.linha(6, 17, -1, 12, 27, -9, 1.1, 0.4, c2);                                                          // pena
    H.linha(6.5, 18, -1.5, 11, 25, -8, 0.6, 0.3, misturar(c2, 'FFFFFF', 0.35));
  },
  capuz(H, c1) {
    cortar(H, 0, naFranja);
    const abertura = (x, y, z) => z >= 4 && Math.abs(x + 0.5) <= 7.5 && y >= 1 && y <= 13;
    for (let x = -12; x < 12; x++) for (let y = -2; y < 22; y++) for (let z = -14; z < 11; z++) {
      if (celulaNaCabeca(x, y, z) || abertura(x, y, z)) continue;
      let ok = sdfCab(x, y, z, 10.5, 10, 9.5, 5) <= 0 && y >= 0;
      if (!ok && y >= 13 && z <= -4) { const t = (y - 13) / 7; ok = Math.hypot(x + 0.5, z + 0.5 + 6 + t * 4) <= 5.5 * (1 - t) && t < 1; }   // ponta
      if (!ok && y < 0 && (Math.abs(x + 0.5) >= 6.5 || z <= -5 || z >= 5) && Math.abs(x + 0.5) <= 10.5 && z >= -9 && z <= 7) ok = true;   // gola
      if (!ok) continue;
      const borda = z >= 3 && Math.abs(x + 0.5) <= 8.5 && y <= 14 && y >= 0;
      H.set(x, y, z, borda ? escurecer(c1, 0.6) : misturar(escurecer(c1, 0.82), c1, (y + 2) / 20));
    }
  },
  elmo(H, c1, c2) {
    cortar(H, 2, (x, y, z) => naFranja(x, y, z) && y <= 11 && Math.abs(x + 0.5) <= 6.5);
    for (let x = -11; x < 11; x++) for (let y = 2; y < 20; y++) for (let z = -11; z < 11; z++) {
      if (celulaNaCabeca(x, y, z) || sdfCab(x, y, z, 10, 9.6, 9.2, 3) > 0) continue;
      const nasal = Math.abs(x + 0.5) < 1 && y >= 5;
      if (z >= 4 && Math.abs(x + 0.5) <= 6.5 && y <= 11 && !nasal) continue;
      const rebite = (y === 4 || y === 13) && (x + z) % 4 === 0;
      H.set(x, y, z, rebite ? misturar(c1, 'FFFFFF', 0.45) : y >= 15 ? misturar(c1, 'FFFFFF', 0.15) : y <= 3 ? escurecer(c1, 0.75) : c1);
    }
    for (let z = -9; z < 7; z++) { const h = 3 - Math.abs(z + 1) * 0.2; for (let y = 18; y < 18 + h; y++) for (const x of [-1, 0]) H.set(x, y, z, escurecer(c2, 0.85 + 0.2 * hash(x, y, z))); }
  },
  elmoViking(H, c1, c2) {
    cortar(H, 11, naFranja);
    for (let x = -11; x < 11; x++) for (let y = 11; y < 20; y++) for (let z = -11; z < 11; z++) {
      if (celulaNaCabeca(x, y, z)) continue;
      if (sdfCab(x, y, z, 10, 10, 9.4, 5) > 0) continue;
      H.set(x, y, z, y <= 12 ? c2 : misturar(c1, 'FFFFFF', (y - 12) * 0.03));
    }
    H.caixa(-1, 5, 7, 1, 12, 9, c1);
    for (const s of [-1, 1]) H.curva([[s * 9.5, 13, 0], [s * 12.5, 15, 0], [s * 14.5, 19, -1], [s * 15, 23, -2.5]], 2.2, 0.6, (x, y, z, t) => misturar('E9DEC6', 'FFFFFF', t * 0.6));
  },
  coroa(H, c1, c2) {
    for (let x = -9; x < 9; x++) for (let z = -8; z < 8; z++) {
      if (!(x === -9 || x === 8 || z === -8 || z === 7)) continue;
      H.set(x, 16, z, escurecer(c1, 0.8)); H.set(x, 17, z, (x + z) % 4 === 0 ? c2 : c1);
      if ((x + z + 40) % 3 === 0) { H.set(x, 18, z, c1); H.set(x, 19, z, misturar(c1, 'FFFFFF', 0.3)); }
    }
  },
  bandana(H, c1) {
    for (let x = -10; x < 10; x++) for (let y = 12; y < 14; y++) for (let z = -10; z < 10; z++) {
      if (celulaNaCabeca(x, y, z)) continue;
      if (sdfCab(x, y, z, 9, 9, 8, 5) <= 0 || encosta(x, y, z) || H.tem(x, y, z)) H.set(x, y, z, y === 12 ? escurecer(c1, 0.85) : c1);
    }
    H.caixa(-1, 11, -11, 1, 15, -9, escurecer(c1, 0.8));
    H.caixa(-2, 5, -11, -1, 11, -10, c1); H.caixa(1, 6, -11, 2, 11, -10, c1);
  },
};
