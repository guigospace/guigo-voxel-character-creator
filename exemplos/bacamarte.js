// exemplos/bacamarte.js — exemplo de arma de fogo personalizada: um bacamarte de boca larga.
//
// Basta declarar o arquétipo ('shotgun') e desenhar dentro do envelope dele: a arma herda o encaixe nas duas mãos e todas as
// animações da escopeta (mirar, atirar, a bombada, agachado, deitado...). Medidas: +Y = cano, +Z = cima, +X = direita; a origem
// é o centro do punho direito, que ocupa z de -2 a 2. Precisa haver voxels no punho (origem) e onde a esquerda segura
// (`archetype('shotgun').secondaryGrip`). `movingParts` é opcional: aqui, a Telha que a mão esquerda bombeia.
//
//   import 'guigo-voxel-character-creator/exemplos/bacamarte.js';   // (ou o caminho do arquivo)
//   const p = createCharacter({ ...DEFAULT_CONFIG, rightWeapon: 'blunderbuss' });

import { Voxels, darken } from 'guigo-voxel-engine';
import { registerWeapon } from '../src/weapons/index.js';

export const BACAMARTE = registerWeapon(/** @type {import('../src/weapons/index.js').FirearmDefinition} */ ({
  id: 'blunderbuss',
  archetype: 'shotgun',
  name: 'Bacamarte',
  colors: ['B08D45', '6B3F22'],   // color1 = latão, color2 = madeira
  build({ color1, color2 }) {
    const V = new Voxels(), dark = darken(color2, 0.75);
    V.box(-1, -1, -2, 1, 1, 2, dark);                                              // punho
    V.box(-1, -6, 0, 1, -1, 4, color2); V.box(-1, -7, 0, 1, -6, 4, color1);         // coronha e soleira
    V.box(-1, -1, 2, 1, 14, 3, color2); V.box(-1, 4, 1, 1, 13, 2, dark);            // fuste, até a mão esquerda
    V.box(-1, -1, 3, 1, 16, 5, (x, y) => (y % 5 === 0 ? darken(color1, 0.7) : color1));   // cano com anéis
    V.box(-2, 16, 2, 2, 18, 6, color1); V.box(-3, 18, 1, 3, 20, 7, (x, y) => (y === 19 ? darken(color1, 0.6) : color1));   // boca larga
    V.box(1, 0, 3, 2, 2, 6, '3A3A42');                                             // fecho de pederneira
    return { voxels: V };
  },
  movingParts({ color1 }) {
    const V = new Voxels();
    V.box(-2, -2, -1, 2, 3, 2, (x, y) => ((y & 1) ? darken(color1, 0.7) : color1));
    return { Telha: { voxels: V, at: [0, 8, 1] } };
  },
}));
