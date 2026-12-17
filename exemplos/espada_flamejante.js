// exemplos/espada_flamejante.js — exemplo de arma personalizada: espada de duas mãos flamejante.
//
// Basta declarar o arquétipo ('sword2H') e desenhar dentro do envelope dele: a arma herda o encaixe
// nas duas mãos, a pegada secundária e todas as animações da espada de duas mãos, sem nenhum ajuste.
//
//   import 'guigo-voxel-character-creator/exemplos/espada_flamejante.js';   // (ou o caminho do arquivo)
//   const cfg = { ...DEFAULT_CONFIG, rightWeapon: 'flamingSword' };
//   const p = equipWeapons(createCharacter(cfg), cfg);
//   const malha = p.weapons.D;                  // userData.chamas: pontos para as partículas do jogo
//
// No jogo: a cada quadro, para cada ponto em malha.userData.chamas.points, emita partículas em
// malha.localToWorld(ponto.clone()); a cor e a intensidade sugeridas também ficam em userData.chamas.

import * as THREE from 'three';
import { Voxels, mix, darken, hash, PIXEL } from 'guigo-voxel-engine';
import { registerWeapon } from '../src/weapons/index.js';

const BRASA = ['FFE07A', 'FFB13B', 'FF6A1F', 'E8381A'];

export const ESPADA_FLAMEJANTE = registerWeapon({
  id: 'flamingSword',
  archetype: 'sword2H',
  name: 'Espada flamejante',
  colors: ['3A3438', 'B5482A'],   // color1 = lâmina (aço escuro), color2 = empunhadura
  build({ color1, color2, seed }) {
    const V = new Voxels();
    // pomo, cabo (até a pegada secundária, y = -4) e guarda em forma de chifres
    V.box(-1, -7, -2, 1, -5, 2, (x, y, z) => (y === -7 && Math.abs(z + 0.5) > 1 ? null : 'E8381A'), true);
    V.box(-1, -5, -1, 1, 2, 1, (x, y) => ((y & 1) ? darken(color2, 0.7) : color2));
    for (const s of [-1, 1]) V.line(0, 2.5, 0, 0, 4.5, s * 3.3, 0.6, 0.5, darken(color1, 0.8));
    V.box(-1, 2, -2, 1, 4, 2, darken(color1, 0.7));
    // lâmina: aço escuro com veios incandescentes (voxels de brilho) e fio em brasa
    for (let y = 4; y < 38; y++) {
      const w = y < 34 ? 2 : y < 36 ? 1 : 1;
      for (let z = -w; z < w; z++) {
        const fio = z === -w || z === w - 1;
        const veio = !fio && hash(y >> 1, z, seed) > 0.55;
        const c = fio ? BRASA[Math.min(3, Math.floor(hash(y, z, 3) * 2))] : veio ? BRASA[2 + (y & 1)] : mix(color1, '000000', 0.1 * hash(y, z));
        V.box(-1, y, z, 1, y + 1, z + 1, c, fio || veio);
      }
    }
    V.box(-1, 38, -1, 1, 39, 0, BRASA[0], true);
    return { voxels: V };
  },
  // pontos extras para o jogo (em voxels, no sistema de encaixe)
  points: { chamaBase: [0, 6, 0], chamaPonta: [0, 37, 0] },
  onCreate(malha) {
    const S = PIXEL;
    const pontos = [];
    for (let y = 6; y <= 36; y += 3) for (const z of [-2, 2]) pontos.push(new THREE.Vector3(0, y * S, z * S));
    malha.userData.chamas = {
      points: pontos,                               // origens das partículas (metros, locais à malha)
      colors: BRASA.slice(),
      intensidade: 1,
      light: { color: 'FF8A3A', intensidade: 1.6, alcance: 2.5, ponto: new THREE.Vector3(0, 22 * S, 0) },
    };
    malha.userData.emissiva = true;
  },
});
