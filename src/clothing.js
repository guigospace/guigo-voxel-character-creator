// clothing.js — definições das partes de roupa e resolução dos tokens de cor.
import { color, mix, darken } from 'guigo-voxel-engine';

// ======================================================================================
// ROUPAS EM PARTES — parte de cima, parte de baixo, sapatos, luvas (a cabeça fica em HEADWEAR)
// Tokens de cor: S1/S2 = parte de cima, I1/I2 = parte de baixo, Z = sapatos, L = luvas,
// C = couro, M = metal, O = ouro, 'skin' (a cor da pele), ou um hexadecimal.
// ======================================================================================
export const BASE = { C: '8B5A2B', Cd: '5A3618', M: 'B9C1CA', Md: '7D8691', O: 'E8B931', dark: '3A2E28', white: 'EFE9DC', fur: '8A6A4A',
  black: '1E1E22', lightGray: 'B4B4BA', stitch: 'D8D8DE' };
export const TOPS = {
  tunic:     { shirt: 'S1', vest: 'C', collar: 'white', sleeves: 'long', sleeve: 'S1', pauldrons: ['M', 1] },
  shirt:     { shirt: 'S1', sleeves: 'short', sleeve: 'S1', collar: 'S1+' },
  tankTop:     { shirt: 'S1', sleeves: 'none', neckline: true },
  armor:   { shirt: 'S1', breastplate: true, tabard: 'S2', emblem: 'O', sleeves: 'long', sleeve: 'S1', pauldrons: ['S1', 2] },
  robe:       { shirt: 'S1', collar: 'S2', sleeves: 'long', sleeve: 'S1', cuff: 'S2', wideSleeve: true },
  doublet:      { shirt: 'S1', straps: 'S2', sleeves: 'long', sleeve: 'S1', scarf: 'S2' },
  corset: { shirt: 'S1', corset: 'S2', sleeves: 'short', sleeve: 'S1', puffed: true },
  furs:      { shirt: 'skin', chestWrap: 'S1', sleeves: 'none', pauldrons: ['S2', 2, true] },
  tabard:    { shirt: 'S1', tabard: 'S2', emblem: 'O', sleeves: 'long', sleeve: 'S1' },
  noble:      { shirt: 'S1', buttons: 'O', sleeves: 'long', sleeve: 'S1', stripes: 'S2', highCollar: 'white' },
  mantle:      { shirt: 'S1', mantle: 'S2', sleeves: 'long', sleeve: 'S1' },
  // vestido de maid gótico: blusa clara no peito, cinta preta com cruz, laço com sino, punhos largos costurados
  gothic:     { shirt: 'S1', blouse: 'S2', sash: 'black', cross: 'stitch', neckBow: 'black', bell: 'lightGray', highCollar: 'S1',
                seams: 'stitch', sleeves: 'long', sleeve: 'S1', puffed: true, cuff: 'S1', bigCuff: true },
};
export const BOTTOMS = {
  pants:     { pants: 'I1', belt: 'C', buckle: 'O' },
  shorts:   { pants: 'I1', pantsLength: 0.5, belt: 'C', buckle: 'O' },
  shortSkirt: { pants: 'I2', skirt: ['I1', 0.3], belt: 'C', buckle: 'O' },
  longSkirt: { pants: 'skin', skirt: ['I1', 0.92, 'I2'], belt: 'I2' },
  loincloth:     { pants: 'skin', skirt: ['I1', 0.35], belt: 'C', buckle: 'O', bigBuckle: true },
  armor:  { pants: 'I1', skirt: ['I2', 0.25], belt: 'C', buckle: 'O' },
  // saia rodada com babados e avental; meias 7/8 costuradas (I2) e canelas claras
  ruffledSkirt:   { pants: 'I2', stockingLength: 0.5, shin: 'lightGray', shinLength: 0.3, legSeam: 'stitch',
               skirt: ['I1', 0.42, 'I1-'], fullSkirt: true, apron: 'I1-' },
};
export const SHOES = {
  boots: { boots: ['Z', 9] }, tallBoots: { boots: ['Z', 12] }, shoes: { boots: ['Z', 3] },
  metalBoots: { boots: ['Z', 8, 'metal'] }, furBoots: { boots: ['Z', 8, 'fur'] }, barefoot: { barefoot: true },
  heels: { boots: ['Z', 2], heels: true },
};
export const GLOVES = {
  none: {}, leather: { gloves: 'L', gloveCuff: true }, metal: { gloves: 'L', gloveCuff: true, bigGlove: true },
  bracers: { bracer: 'L' }, long: { gloves: 'L', longGlove: true },
};
export function resolve(name, cfg) {
  if (!name) return null;
  const map = { S1: cfg.topColor1, S2: cfg.topColor2, I1: cfg.bottomColor1, I2: cfg.bottomColor2, Z: cfg.shoeColor, L: cfg.gloveColor };
  const base = name.replace(/[+-]$/, '');
  if (map[base]) {
    if (name.endsWith('+')) return mix(map[base], 'FFFFFF', 0.25);
    if (name.endsWith('-')) return darken(map[base], 0.7);
    return color(map[base]);
  }
  if (name === 'skin') return color(cfg.skin);
  return color(BASE[name] || name);
}
