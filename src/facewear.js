// facewear.js — óculos e brincos (voxels no modelo do cabelo, em coordenadas locais da cabeça).
// Os desenhos são registrados como peças em parts/builtin.js (encaixes `glasses` e `earrings`); a montagem
// fica em parts.js (hairMesh), depois do chapéu: as peças daqui nunca sobrescrevem voxels do chapéu.
//
// ÓCULOS
//  - A armação fica na camada z = 8, uma camada À FRENTE do rosto (o rosto em pixel art é pintado no plano
//    z = 7): nenhum voxel dos óculos toca z = 7, então nenhuma face fica coplanar com o rosto e os olhos
//    pintados (piscar, fala, expressões) continuam intactos atrás da lente.
//  - A lente é vazada (só a moldura de 1 voxel em volta do olho: abertura de 5×5, x -7..-3 / 2..6, y 4..8, que
//    é a área inteira do olho); só os óculos de sol e o tapa-olho cobrem o olho, de propósito.
//  - As hastes seguem pela lateral da cabeça (y = 7) até a frente da orelha. Com cabelo na lateral, a haste
//    passa por fora dele (uma camada acima do cabelo), então não afunda no cabelo.
//  - Elmo e capuz cobrem as laterais do rosto: com eles os óculos NÃO são desenhados (regra GLASSES_HIDDEN_BY).
//    Nos outros chapéus os voxels do chapéu têm prioridade (ex.: a proteção de nariz do elmo viking fica no
//    lugar da ponte).
//
// BRINCOS
//  - Presos à orelha de cada lado (peça `paired`, side -1 direito / +1 esquerdo). Orelha élfica: pendurados
//    sob a borda de baixo da orelha pontuda. Orelha de animal (`ear` na peça): na borda dela, onde ela estiver. Sem orelha desenhada (humano, anão, orc, felino…): o próprio
//    brinco desenha um lóbulo de pele na lateral da cabeça; se o cabelo cobre a lateral, o brinco fica por
//    fora do cabelo (até 3 camadas), visível mesmo com cabelo longo.
import { mix, darken } from 'guigo-voxel-engine';
import { getPart } from './parts/store.js';

/** Chapéus que escondem os óculos (cobrem as laterais do rosto). */
export const GLASSES_HIDDEN_BY = new Set(['helmet', 'hood', 'motoHelmet']);
/** Camada dos óculos: uma à frente do rosto (o rosto é o plano z = 7). */
export const GLASSES_Z = 8;

// ---------------------------------------------------------------------------------------
// óculos: desenho da moldura do olho direito (x -8..-2, y 9..3); o esquerdo é o espelho (x → -1 - x)
// F moldura, L lente escura, G reflexo na lente, P tapa-olho, R borda do tapa-olho
// ---------------------------------------------------------------------------------------
const SHAPES = {
  round:     ['.FFFFF.', 'F.....F', 'F.....F', 'F.....F', 'F.....F', 'F.....F', '.FFFFF.'],
  square:    ['FFFFFFF', 'F.....F', 'F.....F', 'F.....F', 'F.....F', 'F.....F', 'FFFFFFF'],
  halfMoon:  ['FFFFFFF', 'F.....F', 'F.....F', 'F.....F', 'F.....F', '.F...F.', '..FFF..'],
  sun:       ['FFFFFFF', 'FGLLLLF', 'FLLLLLF', 'FLLLLLF', 'FLLLLLF', 'FLLLLLF', '.FFFFF.'],
  eyepatch:  ['.RRRRR.', 'RPPPPPR', 'RPPPPPR', 'RPPPPPR', 'RPPPPPR', 'RPPPPPR', '.RRRRR.'],
};

/** Desenha um lado da armação. side -1 = olho direito (x -8..-2), +1 = esquerdo (espelho). */
export function lensFrame(V, rows, s, frame, lens, rim) {
  rows.forEach((row, i) => {
    const y = 9 - i;
    for (let j = 0; j < 7; j++) {
      const ch = row[j];
      if (ch === '.') continue;
      const xr = -8 + j, x = s < 0 ? xr : -1 - xr;
      const c = ch === 'F' ? (i === 0 ? mix(frame, 'FFFFFF', 0.16) : i === 6 ? darken(frame, 0.85) : frame)
        : ch === 'L' ? lens : ch === 'G' ? mix(lens, 'FFFFFF', 0.4) : ch === 'P' ? frame : rim;
      V.set(x, y, GLASSES_Z, c);
    }
  });
}

/** Haste: da lateral da armação até a frente da orelha (y = 7). Por fora do cabelo, se houver. */
export function temple(V, s, frame, y = 7, z0 = 0) {
  const out = (k) => (s < 0 ? -9 - k : 8 + k);
  const k = V.has(out(0), y, 3) || V.has(out(0), y, 5) ? 1 : 0;
  for (let i = 0; i <= k; i++) V.set(out(i), y, GLASSES_Z, darken(frame, 0.9));
  for (let z = GLASSES_Z - 1; z >= z0; z--) V.set(out(k), y, z, z === z0 ? darken(frame, 0.75) : darken(frame, 0.9));
}

function twoLenses(shape, lensAlpha) {
  return ({ voxels: V, color1: frame }) => {
    const lens = lensAlpha ? darken(mix(frame, '20263A', 0.7), 0.35) : null;
    const rim = darken(frame, 0.75);
    for (const s of [-1, 1]) { lensFrame(V, SHAPES[shape], s, frame, lens, rim); temple(V, s, frame); }
    // ponte entre as lentes
    for (const x of [-1, 0]) V.set(x, shape === 'halfMoon' ? 9 : 7, GLASSES_Z, frame);
  };
}

/** Desenhos dos óculos (receitas em parts/builtin.js). `draw` recebe o HeadDrawContext do encaixe glasses. */
export const GLASSES = {
  round: twoLenses('round', false),
  square: twoLenses('square', false),
  halfMoon: twoLenses('halfMoon', false),
  sun: twoLenses('sun', true),
  // monóculo no olho direito, com um gancho curto e a correntinha pendurada ao lado da cabeça
  monocle({ voxels: V, color1: frame }) {
    lensFrame(V, SHAPES.round, -1, frame, null, darken(frame, 0.75));
    temple(V, -1, frame, 7, 3);   // gancho curto até a lateral da cabeça (senão o anel ficaria solto no ar)
    for (let y = 6, i = 0; y >= 1; y--, i++) V.set(-9, y, GLASSES_Z, i % 2 ? darken(frame, 0.7) : mix(frame, 'FFFFFF', 0.12));
  },
  // tapa-olho no olho esquerdo, com a tira cruzando a testa por cima das sobrancelhas (y = 13)
  eyepatch({ voxels: V, color1: frame }) {
    const rim = darken(frame, 0.7), strap = darken(frame, 0.55);
    lensFrame(V, SHAPES.eyepatch, 1, mix(frame, 'FFFFFF', 0.05), null, rim);
    for (const [x, y] of [[1, 10], [0, 11], [-1, 12]]) V.set(x, y, GLASSES_Z, strap);       // diagonal até o alto da testa
    for (let x = -2; x >= -8; x--) V.set(x, 13, GLASSES_Z, strap);
    for (let y = 8; y <= 13; y++) V.set(8, y, GLASSES_Z, strap);                              // tira do outro lado, na borda do rosto
    for (const s of [-1, 1]) {                                                                  // voltas pelas laterais, por fora do cabelo
      const out = (k) => (s < 0 ? -9 - k : 8 + k), k = V.has(out(0), 13, 3) ? 1 : 0;
      for (let i = s < 0 ? 0 : 1; i <= k; i++) V.set(out(i), 13, GLASSES_Z, strap);
      for (let z = GLASSES_Z - 1; z >= 2; z--) V.set(out(k), 13, z, strap);
    }
  },
};

// ---------------------------------------------------------------------------------------
// brincos
// ---------------------------------------------------------------------------------------
/**
 * Onde o brinco se prende: camada kb (a primeira livre, para fora, a partir da cabeça) e se precisa de lóbulo.
 * Orelha de animal (cabeça de animal ou acessório com `ear`): na borda dela, em [x para fora, y, z]; se um chapéu
 * cortou a orelha, volta para o lado da cabeça.
 */
function earAnchor(V, s, cfg) {
  const elf = (cfg.accessories || []).includes('elfEars');
  for (const d of [getPart('animalHead', cfg.animalHead), ...(elf ? [] : (cfg.accessories || []).map((a) => getPart('headAccessory', a)))]) {
    if (!d || !d.ear) continue;
    const [x0, y, z] = d.ear, at = (k) => (s < 0 ? -1 - x0 - k : x0 + k);
    if (V.has(at(-1), y, z) || V.has(at(0), y + 1, z)) return { out: at, elf: false, kb: 0, bare: false, dy: y - 5, z, animal: true };
  }
  const out = (k) => (s < 0 ? -9 - k : 8 + k);
  let kb = 0;
  if (elf) kb = 1;   // sob a borda de baixo da orelha pontuda (ela tem voxels em k = 0..5, y >= 6)
  else for (let y = 3; y <= 8; y++) { let n = 0; while (n < 3 && V.has(out(n), y, -1)) n++; kb = Math.max(kb, n); }
  return { out, elf, kb, bare: !elf && kb === 0, dy: 0, z: -1, animal: false };
}

function hoopCells(V, { out, kb, dy, z }, c) {
  for (const [k, y] of [[0, 5], [1, 5], [2, 5], [0, 4], [2, 4], [0, 3], [1, 3], [2, 3]])
    V.set(out(kb + k), y + dy, z, y === 5 ? mix(c, 'FFFFFF', 0.2) : y === 3 ? darken(c, 0.8) : c);
}

function earring(kind) {
  return ({ voxels: V, side: s, cfg, skin, color1: c }) => {
    const a = earAnchor(V, s, cfg), { out, elf, kb, bare, dy, z: ez } = a;
    if (bare) for (let y = 6; y <= 8; y++) for (const z of [-2, -1]) V.set(out(0), y, z, y === 7 && z === -1 ? darken(skin, 0.85) : skin);   // lóbulo
    if (kind === 'hoop') hoopCells(V, a, c);
    else if (kind === 'stud') {
      for (const [k, y] of [[0, 5], [1, 5], [0, 4], [1, 4]]) V.set(out(kb + k), y + dy, ez, k === 1 && y === 5 ? mix(c, 'FFFFFF', 0.45) : c);
    } else if (kind === 'drop') {
      for (const y of [5, 4]) V.set(out(kb), y + dy, ez, darken(c, 0.9));
      const gem = mix(c, 'FFFFFF', 0.25);
      for (const [k, y] of [[0, 3], [1, 3], [0, 2], [1, 2]]) V.set(out(kb + k), y + dy, ez, y === 3 && k === 0 ? mix(gem, 'FFFFFF', 0.4) : y === 2 ? darken(gem, 0.75) : gem);
    } else if (kind === 'many') {
      if (elf) {
        // fileira ao longo da borda de baixo da orelha pontuda (a borda sobe 0,6 voxel por camada)
        for (let k = 1; k <= 5; k++) {
          const y0 = 6 + Math.floor(k * 0.6);
          V.set(out(k), y0 - 1, ez, mix(c, 'FFFFFF', k % 2 ? 0.2 : 0));
          if (k % 2) V.set(out(k), y0 - 2, ez, darken(c, 0.85));
        }
      } else {
        hoopCells(V, a, c);
        for (let y = 6; y <= 8; y++) {   // contas na borda
          let k = kb + (bare ? 1 : 0);
          if (a.animal) {   // acompanham o contorno da orelha
            while (k < 6 && V.has(out(k), y + dy, ez)) k++;
            while (k > -4 && !V.has(out(k - 1), y + dy, ez)) k--;
            if (k <= -4) continue;
          }
          V.set(out(k), y + dy, ez, y === 7 ? mix(c, 'FFFFFF', 0.3) : c);
        }
      }
    }
  };
}

/** Desenhos dos brincos (um lado por chamada; peça `paired`). */
export const EARRINGS = { hoop: earring('hoop'), stud: earring('stud'), drop: earring('drop'), many: earring('many') };

/** Cores padrão (campos novos da configuração). */
export const GLASSES_DEFAULT_COLOR = '2B2B33', EARRINGS_DEFAULT_COLOR = 'C9A227';
