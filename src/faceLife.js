// faceLife.js — "vida no rosto": piscar automático e boca falando, sem DOM e sem relógio global.
//
//   const vida = createFaceLife(faceMesh, p.config, { skin: cor, bake, seed: 7 });
//   // a cada quadro:  vida.update(dt);
//   vida.say('Bem-vinda, viajante!');   // ou vida.say(2.5) (segundos)
//   vida.stopTalking();  vida.setExpression('happy');  vida.dispose();
//
// Custo por quadro: só contas simples; a malha troca de geometria (já pronta no cache) quando o estado muda.
import { faceGeometries, headGeometry, buildFace } from './face.js';
import { legacyValue } from './legacyConfig.js';

/** Gerador pseudoaleatório determinístico (mulberry32). */
function lifeRng(seed) {
  let a = (Math.floor(Number(seed) || 0) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHAPES_PER_SECOND = 11;
const VOWELS = { a: 'open', e: 'ajar', i: 'ajar', o: 'o', u: 'o' };

/** Converte um texto em formas de boca (uma por vogal; b/m/p fecham os lábios; pontuação faz pausa). */
export function mouthShapesFromText(text) {
  const t = String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const f = [];
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (VOWELS[ch]) {
      // 'ã/õ' perdem o til na normalização e viram a/o: aceitável; ditongos repetidos contam uma vez
      if (f[f.length - 1] !== VOWELS[ch] || !VOWELS[t[i - 1]]) f.push(VOWELS[ch]);
    } else if ('bmp'.includes(ch)) f.push('closed');
    else if (',.;:!?'.includes(ch)) f.push('closed', 'closed');
  }
  return f.length ? f : ['ajar'];
}

/**
 * @typedef {object} FaceLife
 * @property {(dt: number) => boolean} update avança o tempo (segundos); devolve true se a geometria mudou
 * @property {(o: number | string) => number} say duração em segundos ou texto; devolve a duração prevista
 * @property {() => void} stopTalking para a fala (boca fecha)
 * @property {(name: string) => void} setExpression refaz o cache para a nova expressão
 * @property {(cfg: object, options?: { skin?: any }) => void} refresh refaz o cache para um rosto novo (olhos, boca,
 *   pele…: a troca de peças do personagem chama), mantendo o piscar e a fala em curso
 * @property {() => void} dispose libera as geometrias do cache
 * @property {boolean} talking
 * @property {{ blink: number, mouth: string }} state
 */

/**
 * Liga piscar e fala a uma malha de rosto (a malha 'Rosto' do personagem).
 * @param {import('three').Mesh} mesh malha do rosto (troca-se `malha.geometry`)
 * @param {object} cfg configuração normalizada do personagem
 * @param {{ skin: any, bake?: number, seed?: number, prewarm?: boolean, autoBlink?: boolean }} options
 *   prewarm (padrão true): gera as 12 geometrias já na criação; false = sob demanda (primeira vez de cada estado).
 *   autoBlink (padrão true): false desliga o piscar automático.
 * @returns {FaceLife}
 */
export function createFaceLife(mesh, cfg, { skin, bake = 0, seed = 1, prewarm = true, autoBlink = true } = {}) {
  const rnd = lifeRng(seed);
  let c = { ...cfg };
  let cache = faceGeometries(c, skin, bake);
  const useGeometry = () => {
    const g = cache.get(state);
    if (mesh.geometry !== g) { mesh.geometry = g; return true; }
    return false;
  };
  const state = { blink: 0, mouth: 'closed' };

  // geometria inicial: troca a da malha (idêntica ao rosto parado) pela do cache
  const original = mesh.geometry;
  if (prewarm) cache.prepare();
  useGeometry();
  if (original && original !== mesh.geometry) original.dispose();

  // ---- piscar ----
  let tBlink = 2 + rnd() * 4;                // segundos até a próxima piscada
  /** @type {Array<[number, number]>} */ let queue = [];      // [piscar, duração] restantes
  let tQueue = 0;
  const startBlink = () => {
    queue = [[1, 0.04], [2, 0.07], [1, 0.04]];                 // ≈ 0,15 s
    if (rnd() < 0.2) queue.push([0, 0.1], [1, 0.04], [2, 0.07], [1, 0.04]);   // piscada dupla
    tQueue = queue[0][1];
    state.blink = queue[0][0];
  };

  // ---- fala ----
  /** @type {string[]} */ let shapes = [];
  let shapeIndex = 0, tShape = 0, talking = false, tLeft = 0, lastShape = '';
  const interval = () => (1 / SHAPES_PER_SECOND) * (0.85 + rnd() * 0.3);
  const randomShape = () => {
    // aberta e entreaberta mais comuns; fechada entre palavras; nunca repete a anterior
    const table = ['ajar', 'open', 'open', 'o', 'closed', 'ajar'];
    let f; do f = table[Math.floor(rnd() * table.length)]; while (f === lastShape);
    return f;
  };

  const life = {
    update(dt) {
      if (dt > 0.25) dt = 0.25;                // aba em segundo plano: não dispare uma rajada de piscadas
      // piscar
      if (autoBlink || queue.length) {
        if (queue.length) {
          tQueue -= dt;
          while (queue.length && tQueue <= 0) {
            const rest = -tQueue;
            queue.shift();
            if (!queue.length) { state.blink = 0; tBlink = 2 + rnd() * 4; break; }
            state.blink = queue[0][0]; tQueue = queue[0][1] - rest;
          }
        } else if (autoBlink) {
          tBlink -= dt;
          if (tBlink <= 0) startBlink();
        }
      }
      // fala
      if (talking) {
        tShape -= dt; tLeft -= dt;
        if (tLeft <= 0 && !shapes.length) { talking = false; state.mouth = 'closed'; }
        else if (tShape <= 0) {
          tShape += interval(); if (tShape < 0) tShape = 0;
          if (shapes.length) {
            if (shapeIndex >= shapes.length) { talking = false; state.mouth = 'closed'; }
            else { state.mouth = shapes[shapeIndex++]; }
          } else state.mouth = randomShape();
          lastShape = state.mouth;
        }
      }
      return useGeometry();
    },
    say(o) {
      talking = true; tShape = 0; shapeIndex = 0;
      if (typeof o === 'number') { shapes = []; tLeft = Math.max(0, o); return tLeft; }
      shapes = mouthShapesFromText(o); tLeft = shapes.length / SHAPES_PER_SECOND;
      return tLeft;
    },
    stopTalking() { talking = false; shapes = []; state.mouth = 'closed'; useGeometry(); },
    setExpression(name) {
      life.refresh({ ...c, expression: legacyValue('expression', name) });
    },
    refresh(cfg, options = {}) {
      c = { ...cfg };
      if (options.skin) skin = options.skin;
      const old = cache;
      cache = faceGeometries(c, skin, bake);
      if (prewarm) cache.prepare();
      useGeometry();
      old.dispose();
    },
    dispose() {
      mesh.geometry = headGeometry(buildFace(c), skin, bake);   // a malha continua válida (rosto parado)
      cache.dispose();
    },
    get talking() { return talking; },
    get state() { return { ...state }; },
  };
  return life;
}
