// parts/extraFace.js — expressões e bocas extras. (Cicatrizes e pinturas ficam em face.js: SCAR_OPTIONS, FACE_PAINT_OPTIONS.)
import { exAdd } from './extraHead.js';

// ---------------- bocas (x -4..3, y 0..3; m lábio, e boca aberta, l língua, d dente) ----------------
const xfRow = (y, x0, codes) => [...codes].map((t, i) => [x0 + i, y, t]).filter(([, , t]) => t !== '.');
const xfMouth = (id, name, rows, extra = {}) => exAdd('mouth', { id, name, pixels: rows.flatMap(([y, x0, codes]) => xfRow(y, x0, codes)), ...extra });
xfMouth('smirk', 'Sorriso de lado', [[1, -2, 'mmm'], [2, 1, 'm']]);
xfMouth('wobbly', 'Tremida', [[1, -3, 'mm..mm'], [2, -3, '..mm..']], { keep: ['happy'] });
xfMouth('grin', 'Sorrisão com dentes', [[2, -3, 'mddddm'], [1, -2, 'mddm'], [0, -1, 'mm']], { keep: ['happy'], upperLip: 'd' });
xfMouth('kiss', 'Biquinho', [[2, -1, 'll'], [1, -1, 'mm']]);
xfMouth('grimace', 'Dentes cerrados', [[2, -3, 'dmddmd'], [1, -3, 'dmddmd']], { keep: ['angry'], upperLip: 'd' });
// só as expressões usam
xfMouth('wail', 'Choro', [[2, -2, 'meem'], [1, -2, 'eeee'], [0, -2, 'elle']], { menu: false });

// ---------------- olhos que só as expressões usam ----------------
exAdd('eyes', { id: 'hearts', name: 'Corações', menu: false, blinks: false, y: 8, palette: { R: 'E0405E', W: 'F7A8B4' }, rows: ['R..R', 'RWRR', 'RRRR', '.RR.'] });
exAdd('eyes', { id: 'dizzy', name: 'Tontos', menu: false, blinks: false, y: 8, rows: ['L..L', '.LL.', '.LL.', 'L..L'] });
exAdd('eyes', { id: 'asleep', name: 'Dormindo', menu: false, blinks: false, y: 6, rows: ['L..L', '.LL.'] });

// ---------------- expressões ----------------
const xfKeep = (id) => (b, d) => (d && d.keep && d.keep.includes('happy') ? b : id);
const XF_TEAR = 'A9D8F5', XF_SWEAT = 'BFE4F7';
const xfSad = (c) => (c >= 2 ? 1 : 0), xfFierce = (c) => (c >= 2 ? -1 : 0);
const xfExpression = (id, name, def) => exAdd('expression', { id, name, ...def });
xfExpression('wink', 'Piscadinha', { mouth: xfKeep('smile'), wink: true, blush: true });
xfExpression('embarrassed', 'Envergonhada', { mouth: () => 'wobbly', eyes: 'sad', brow: xfSad, flush: true });
xfExpression('disgusted', 'Enojada', { mouth: () => 'sad', lid: 1, brow: xfFierce });
xfExpression('smug', 'Convencida', { mouth: () => 'smirk', lid: 1, brow: (c) => (c <= 1 ? 1 : 0) });
xfExpression('crying', 'Chorando', { mouth: () => 'wail', eyesOverride: 'happy', brow: xfSad,
  marks: [-6, -4, 3, 5].flatMap((x) => [5, 4, 3, 2].map((y) => [x, y, XF_TEAR])) });
xfExpression('scared', 'Assustada', { mouth: () => 'grimace', eyesOverride: 'wide', brow: xfSad, marks: [[7, 10, XF_SWEAT], [7, 9, XF_SWEAT], [6, 9, XF_SWEAT]] });
xfExpression('determined', 'Determinada', { mouth: () => 'line', eyes: 'angry', brow: xfFierce });
xfExpression('sleepy', 'Dormindo', { mouth: () => 'small', eyesOverride: 'asleep' });
xfExpression('dazed', 'Tonta', { mouth: () => 'wobbly', eyesOverride: 'dizzy', brow: () => 1 });
xfExpression('inLove', 'Apaixonada', { mouth: xfKeep('open'), eyesOverride: 'hearts', brow: () => 1, flush: true });
