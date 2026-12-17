// exemplos/pecas_personalizadas.js — exemplo de peças personalizadas registradas por um "jogo":
// um chifre em espiral (acessório de cabeça) e um olho novo (olho de gema).
//
//   import 'guigo-voxel-character-creator/exemplos/pecas_personalizadas.js';   // (ou o caminho do arquivo)
//   const cfg = { ...DEFAULT_CONFIG, eyes: 'gemEyes', accessories: ['spiralHorns'] };
//   const p = createCharacter(cfg);
//   p.createFaceLife({ seed: 3 });   // o olho novo pisca (meio fechado e fechado próprios) e muda com a expressão
//
// As peças aparecem sozinhas no criador (grade "Olhos" e "Acessórios"), em OPTIONS, no JSON salvo e,
// como estão marcadas com `random`, nos NPCs (o chifre só em demônios e elfos).

import { mix, darken } from 'guigo-voxel-engine';
import { registerPart } from '../src/parts/registry.js';

/**
 * Chifre em espiral: um saca-rolhas que sai do alto da cabeça, para cima e um pouco para trás.
 * Desenha um lado por chamada (paired: side = -1 direito, +1 esquerdo), no modelo do cabelo, em
 * coordenadas locais da cabeça; como o cabelo, é cortado pelos chapéus.
 */
export const CHIFRE_ESPIRAL = registerPart('headAccessory', {
  id: 'spiralHorns',
  name: 'Chifres em espiral',
  paired: true,
  random: { chance: 0.25, races: ['demon', 'elf'] },
  draw({ voxels, side, color1 }) {
    const claro = mix(color1, 'F2E8D0', 0.7), escuro = darken(color1, 0.55);
    const pts = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, a = t * Math.PI * 4.5, r = 2.4 * (1 - t) + 0.3;
      // eixo: da têmpora (x = ±5, y = 15) até a ponta (x = ±8, y = 24, um pouco para trás)
      const ax = side * (5 + 3 * t), ay = 15 + 9 * t, az = 1 - 4 * t;
      pts.push([ax + side * r * Math.cos(a), ay, az + r * Math.sin(a)]);
    }
    // faixas escuras alternadas ao longo da espiral (dão a leitura do saca-rolhas)
    voxels.curve(pts, 1.6, 0.5, (x, y, z, t) => (Math.floor(t * 14) % 2 === 0 ? escuro : mix(color1, claro, 0.4 + 0.6 * t)));
  },
});

/**
 * Olho de gema: íris facetada com um aro dourado ('R', cor fixa da palette). Traz os estados do piscar
 * prontos (meio fechado e fechado em curva); as variações de expressão (feliz, com raiva, triste) são
 * calculadas a partir de `rows`.
 */
export const OLHO_GEMA = registerPart('eyes', {
  id: 'gemEyes',
  name: 'Olho de gema',
  y: 8,
  rows:   ['LLLL', 'RDDR', 'RMHR', 'RGMR', '.RR.'],
  half:   ['....', '....', 'LLLL', 'RGMR', '.RR.'],
  closed: ['....', '....', '....', 'LRRL', '.LL.'],
  lash: true,
  palette: { R: 'E8C25A' },
  random: { weight: 0.5 },
});
