// exemplos/animacao_customizada.js — animações do próprio jogo, registradas no pacote.
//
// Um "jogo" registra duas fábricas de clipes:
//  - "meu-jogo/danca": a dança (Dance), para todos os personagens;
//  - "meu-jogo/aceno-alado": o aceno (Wave), só para quem tem asas (when) — as asas batem durante o aceno.
//
//   import './animacao_customizada.js';            // registra (uma vez, antes de criar os personagens)
//   const p = createCharacter({ ...DEFAULT_CONFIG, accessories: ['fairyWings'] });
//   mixer.clipAction(p.clips.Dance).play();         // todos têm Dance
//   p.clips.Wave                                    // só com asas
//
// Num personagem que já existe, use character.addClip(clip) (veja o fim do arquivo).
//
// Convenções de rotação (graus): X negativo leva braços e pernas para a frente; o tronco inclina para
// a frente com X positivo; braço direito para fora = Z negativo. Veja ClipContext em src/animations/base.js.

import * as THREE from 'three';
import { registerClips, validateAnimation } from '../src/index.js';

const TAU = Math.PI * 2;

// ---- Dance: balança o corpo no compasso, 2 s, repete ----
export const DANCE_FACTORY = 'meu-jogo/danca';
registerClips(({ clip, wings, tail, isFairy }) => {
  const keys = [];
  for (let i = 0; i <= 16; i++) {
    const f = i / 16, s = Math.sin(f * TAU), c = Math.cos(f * TAU * 2);
    keys.push({
      t: f * 2,
      y: 0.012 * Math.abs(c) - 0.01,                 // pula de leve no compasso
      x: 0.03 * s,                                   // e balança para os lados
      p: {
        Tronco: [4 + 3 * c, 8 * s, 0], Cabeca: [-2 * c, -10 * s, 0],
        BracoD: [-10 + 8 * s, 0, -6 - 4 * c], BracoE: [-10 - 8 * s, 0, 6 + 4 * c],
        AntebracoD: [-70 - 20 * s, 0, 0], AntebracoE: [-70 + 20 * s, 0, 0],
        PernaD: [-10 * Math.max(0, s), 0, 0], PernaE: [10 * Math.min(0, s), 0, 0],
        Capa: [8 + 4 * c, 0, 6 * s], ...wings(f, isFairy), ...tail(f, 2),
      },
    });
  }
  return { Dance: clip('Dance', 2, keys) };               // repete (padrão)
}, { name: DANCE_FACTORY, priority: 1000 });              // prioridade alta: este nome é do jogo

// ---- Wave: aceno com a mão direita, 1,6 s, toca uma vez; só com asas ----
export const WAVE_FACTORY = 'meu-jogo/aceno-alado';
registerClips(({ clip, wings, tail, isFairy }) => {
  const keys = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const f = i / n, t = f * 1.6;
    const up = Math.min(1, f / 0.2, (1 - f) / 0.2);       // sobe o braço, acena, desce
    const wag = Math.sin(f * TAU * 3) * 18 * up;           // vaivém do antebraço
    keys.push({
      t, p: {
        BracoD: [-15 * up, 0, -(5 + 85 * up)],            // braço direito para fora e para cima (Z negativo)
        AntebracoD: [-10 - 40 * up, 0, wag],
        Cabeca: [0, -8 * up, 0], Tronco: [0, -4 * up, 0],
        ...wings(f, isFairy), ...tail(f, 1),
      },
    });
  }
  return { Wave: clip('Wave', 1.6, keys, false) };         // false = toca uma vez
}, { name: WAVE_FACTORY, priority: 1000, when: (ctx) => ctx.has('AsaD') });

// ---- num personagem já criado (sem fábricas): monte o clipe e use addClip ----
/**
 * Acrescenta a um personagem existente um clipe de reverência (Bow), conferindo antes se ele fica no chão.
 * @param {import('../src/character.js').Character} character
 */
export function addBow(character) {
  const times = [0, 0.5, 1.0, 1.5], bow = [0, 35, 35, 0];                // inclina o tronco (X positivo = para a frente)
  const q = (deg) => new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(deg), 0, 0)).toArray();
  const clip = new THREE.AnimationClip('Bow', 1.5, [new THREE.QuaternionKeyframeTrack('Tronco.quaternion', times, bow.flatMap(q))]);
  clip.userData = { ...clip.userData, loop: false };
  const report = validateAnimation(character, clip, { step: 1 / 30 });
  if (!report.ok) console.warn('Bow tem quadros problemáticos:', report.problems.slice(0, 3));
  return character.addClip(clip);
}
