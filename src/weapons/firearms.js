// weapons/firearms.js — armas de fogo: pistola, submetralhadora, fuzil, escopeta, sniper, lança-míssil e minigun.
//
// Cada uma é um arquétipo próprio (com as animações de src/animations/firearms.js) e a arma básica dele, de mesmo id.
// Todas ocupam as duas mãos: a direita na empunhadura, a esquerda na `secondaryGrip`. O encaixe é o da besta:
//  - +Y = para onde o cano aponta; +Z = o lado de cima (a mira); +X = a direita do personagem;
//  - a origem é o centro do punho direito; o punho ocupa z de -2 a 2, então a caixa da arma começa em z = 2.
//
// Peças que se mexem (nós filhos da malha da arma, animados pelos clipes, como a corda e a flecha do arco):
//   Ferrolho (pistola: recua no tiro; sniper: abre e fecha depois dele) · Telha (escopeta: a bomba, vai e volta com a mão esquerda) · Canos (minigun: giram)
//   Missil (lança-míssil: some no disparo e volta) · Clarao (todas: o clarão da boca do cano; escondido fora dos tiros)
// Uma arma personalizada desses arquétipos dá as dela em `movingParts` (as que faltarem ficam sem animação):
//
//   registerWeapon({ id: 'minhaEscopeta', archetype: 'shotgun', name: 'Minha escopeta', build: ({ color1 }) => ({ voxels }),
//                    movingParts: ({ color2 }) => ({ Telha: { voxels, at: [0, 9, 1] } }) });   // `at`: origem do nó, em voxels
//
// O projétil é do jogo: `clip.userData.shots` traz o instante de cada tiro (s) e o ponto `fire` da arma, de onde ele sai.

import * as THREE from 'three';
import { Voxels, materials, mix, darken } from 'guigo-voxel-engine';
import { registerArchetype } from 'guigo-voxel-rig/archetypes';
import { registerWeapon } from 'guigo-voxel-rig/weapons';
import { S } from '../common.js';

/** @typedef {[number, number, number]} GunVec3 */
/** @typedef {Record<string, { voxels: Voxels, at: GunVec3 }>} MovingParts nome do nó → voxels (em volta da origem do nó) e a origem dele na arma */
/**
 * Arma de fogo: uma WeaponDefinition com peças que se mexem.
 * @typedef {import('guigo-voxel-rig').WeaponDefinition & { movingParts?: (options: { color1: string, color2: string }) => MovingParts }} FirearmDefinition
 */

/** Ids dos arquétipos de arma de fogo (e das armas básicas deles), na ordem da interface. */
export const FIREARM_IDS = ['pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'rocketLauncher', 'minigun'];
/** Nós animados das armas de fogo. */
export const FIREARM_NODES = ['Ferrolho', 'Telha', 'Canos', 'Missil', 'Clarao'];

const lightGun = (c, t = 0.25) => mix(c, 'FFFFFF', t);

/** Malha de voxels de uma peça, no sistema dela. */
function partMesh(v, bake) {
  const me = new THREE.Mesh(v.geometry({ size: S, origin: 'none', bakeNoise: bake || 0 }), materials(S, bake ? 0 : 0.04));
  me.castShadow = true; me.receiveShadow = true;
  return me;
}
/** Clarão da boca do cano: miolo claro e quatro pontas, `r` voxels de raio. */
function flashVoxels(r) {
  const V = new Voxels(), core = 'FFF3C4', edge = 'FFA63D';
  V.box(-1, 0, -1, 1, r * 2, 1, (x, y) => (y >= r * 2 - 1 ? edge : core), true);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k < r; k++) {
    const x = dx > 0 ? k : dx < 0 ? -k - 1 : -1, z = dz > 0 ? k : dz < 0 ? -k - 1 : -1;
    V.box(x, k, z, x + (dx ? 1 : 2), k + 1 + (k < 2 ? 1 : 0), z + (dz ? 1 : 2), k === r - 1 ? edge : core, true);
  }
  return V;
}
/** `decorate` dos arquétipos de arma de fogo: monta as peças que se mexem e o clarão. */
const gunParts = (flash) => (mesh, { def, points, options }) => {
  const colors = def.colors || ['4A4F57', '2A2A30'];
  const parts = def.movingParts ? def.movingParts({ color1: options.color1 || colors[0], color2: options.color2 || colors[1] }) : {};
  for (const [name, { voxels, at }] of [...Object.entries(parts), ['Clarao', { voxels: flashVoxels(flash), at: points.fire }]]) {
    const g = new THREE.Group(); g.name = name;
    g.position.set(at[0] * S, at[1] * S, at[2] * S);
    g.add(partMesh(voxels, options.bake)); mesh.add(g);
    if (name === 'Clarao') { g.visible = false; g.children[0].castShadow = false; }
  }
};

// ---------------------------------------------------------------------------------------
// arquétipos
// ---------------------------------------------------------------------------------------
const GUN_MOUNT = { x: [-1, 0, 0], y: [0, -1, 0], z: [0, 0, 1] };
const GUN_GRIP = { min: [-1, -2, -1], max: [1, 2, 1] };
const GUN_CLIPS = ['Idle', 'Walk', 'Run', 'Jump', 'Roll', 'DodgeLeft', 'DodgeRight', 'Hit', 'Death', 'PickUp', 'Sit', 'Attack', 'Attack2', 'Attack3', 'Guard', 'Aim', 'CrouchAim', 'CrouchAttack', 'Prone', 'ProneWalk', 'ProneAttack'];
const gunArchetype = (id, name, { secondaryGrip, envelope, fire, flash, automatic = false }) => registerArchetype(/** @type {any} */ ({
  id, name, hands: 'both', allowedHands: ['right'], sockets: { hand: { mount: GUN_MOUNT } }, grip: GUN_GRIP,
  secondaryGrip, envelope, points: { fire }, clips: automatic ? [...GUN_CLIPS, 'Fire', 'CrouchFire', 'ProneFire'] : GUN_CLIPS, decorate: gunParts(flash),
}));
gunArchetype('pistol', 'Pistola', { secondaryGrip: [-1.5, 0, -1.5], envelope: { min: [-3, -6, -6], max: [3, 14, 8] }, fire: [0, 8, 4], flash: 2 });
gunArchetype('smg', 'Submetralhadora', { secondaryGrip: [0, 6, 0], envelope: { min: [-3, -10, -8], max: [3, 18, 9] }, fire: [0, 13, 4], flash: 2, automatic: true });
gunArchetype('rifle', 'Fuzil', { secondaryGrip: [0, 6.5, 1], envelope: { min: [-3, -12, -8], max: [3, 26, 10] }, fire: [0, 20, 3], flash: 3, automatic: true });
gunArchetype('shotgun', 'Escopeta', { secondaryGrip: [0, 7, 1], envelope: { min: [-3, -12, -6], max: [3, 26, 9] }, fire: [0, 20, 4], flash: 4 });
gunArchetype('sniper', 'Sniper', { secondaryGrip: [0, 6.5, 1], envelope: { min: [-4, -12, -6], max: [4, 32, 10] }, fire: [0, 27, 3], flash: 3 });
gunArchetype('rocketLauncher', 'Lança-míssil', { secondaryGrip: [0, 7, 0], envelope: { min: [-5, -18, -5], max: [5, 24, 12] }, fire: [0, 14, 5], flash: 4 });
gunArchetype('minigun', 'Minigun', { secondaryGrip: [0, 6, 6], envelope: { min: [-7, -4, -11], max: [7, 30, 10] }, fire: [0, 23, 0], flash: 3, automatic: true });

// ---------------------------------------------------------------------------------------
// armas básicas: color1 = metal, color2 = empunhadura / coronha / detalhe
// ---------------------------------------------------------------------------------------
const BLACK = '1A1A1F', GLASS = '7FD4E8', BRASS = 'D9A93A';
/** Cilindro ao longo do cano (+Y), oco se `inner` > 0. */
function tube(V, cx, cz, y0, y1, r, c, inner = 0) {
  for (let x = Math.floor(cx - r); x < cx + r; x++) for (let z = Math.floor(cz - r); z < cz + r; z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (d <= r + 0.05 && d > inner) V.box(x, y0, z, x + 1, y1, z + 1, c);
  }
}
/**
 * Desenha o perfil lateral da arma: cada texto é uma camada, de cima (z = `top`) para baixo; cada letra, um voxel de y
 * (o primeiro em `y0`), com a cor de `ink`; ponto = vazio. Largura de x0 a x1.
 */
function profile(V, y0, top, rows, ink, x0 = -1, x1 = 1) {
  rows.forEach((row, k) => [...row].forEach((ch, i) => {
    if (ch !== '.') V.box(x0, y0 + i, top - k, x1, y0 + i + 1, top - k + 1, ink[ch]);
  }));
}
/** Tintas dos perfis: m/L/d/D = metal, claro, escuro, bem escuro; w/W/v = detalhe, claro, escuro; k = preto; g = vidro; b = latão. */
const inks = (color1, color2) => ({
  m: color1, L: lightGun(color1, 0.18), d: darken(color1, 0.68), D: darken(color1, 0.48),
  w: color2, W: lightGun(color2, 0.12), v: darken(color2, 0.74), k: BLACK, g: GLASS, b: BRASS,
});

/** O míssil, ao longo de +Y: corpo claro com faixas, pescoço e ogiva vermelha. `fins` = com as aletas abertas (em voo). */
function missileVoxels(fins = false) {
  const V = new Voxels(), white = 'DDE1E4', grey = '8B929A', red = 'C8402F', deep = '8F2A20', dark = '2E3036';
  tube(V, 0, 0, -9, -8, 1.6, BLACK, 0.8); tube(V, 0, 0, -8, -7, 1.6, dark);                   // bocal
  tube(V, 0, 0, -7, 1, 1.6, (x, y) => (y === -3 ? BRASS : y === -1 || y === -7 ? grey : white));   // corpo
  V.box(-1, 1, -1, 1, 2, 1, dark);                                                             // pescoço
  tube(V, 0, 0, 2, 3, 1.6, deep); tube(V, 0, 0, 3, 5, 2.2, red); tube(V, 0, 0, 5, 7, 1.6, (x, y) => (y === 5 ? white : red));   // ogiva
  V.box(-1, 7, -1, 1, 8, 1, deep); V.box(-1, 8, -1, 1, 9, 1, BLACK);                           // espoleta
  if (fins) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const a = s > 0 ? 2 + k : -3 - k, c = k === 2 ? deep : red, y = -8 - (k >> 1);              // quatro aletas, inclinadas para trás
    V.box(a, y, -1, a + 1, -4 - k, 1, c); V.box(-1, y, a, 1, -4 - k, a + 1, c);
  }
  return V;
}
/**
 * O míssil do lança-míssil em voo, para o jogo usar como projétil: aletas abertas e o nó `Chama` atrás (varie a escala em y
 * dele a cada quadro para tremular). Aponta para +Y; a origem fica na boca do tubo quando posto no ponto `fire` da arma.
 * @param {{ bake?: number }} [options]
 * @returns {THREE.Group}
 */
export function createMissile({ bake = 0 } = {}) {
  const g = new THREE.Group(), flame = new THREE.Group(), F = new Voxels();
  g.name = 'MissilEmVoo'; flame.name = 'Chama'; flame.position.y = -9 * S;
  tube(F, 0, 0, -3, 0, 1.6, 'FFF3C4'); tube(F, 0, 0, -5, -3, 1.6, 'FFC857'); F.box(-1, -8, -1, 1, -5, 1, 'FF8A2B');
  const f = partMesh(F, 0); f.material = new THREE.MeshBasicMaterial({ vertexColors: true }); f.castShadow = f.receiveShadow = false;
  flame.add(f); g.add(partMesh(missileVoxels(true), bake), flame);
  return g;
}

/** @type {FirearmDefinition[]} */
export const FIREARMS = [
  {
    id: 'pistol', archetype: 'pistol', name: 'Pistola', colors: ['5A616B', '2B2B33'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      profile(V, -3, 2, [
        '.dddddddddd',   // armação, com o trilho na frente
        '..wwd..D...',   // gatilho e guarda-mato
        '..wv.DDD...',
        '..vw.......',   // cabo quadriculado
        '..wv.......',
        '.wv........',
        '.kk........',   // pé do carregador
      ], ink);
      V.box(-1, -3, 3, 1, -2, 4, ink.D);   // cão
      return { voxels: V };
    },
    movingParts({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      profile(V, -2, 1, [
        'D.......D.',   // miras
        'LdLdLLLLLL',   // estrias de puxar
        'mdmdmmmmmk',
      ], ink);
      V.box(0, 2, 0, 1, 5, 1, ink.D); V.box(-1, 7, 0, 1, 8, 1, ink.d);   // janela de ejeção (lado direito) e boca
      return { Ferrolho: { voxels: V, at: [0, 0, 4] } };
    },
  },
  {
    id: 'smg', archetype: 'smg', name: 'Submetralhadora', colors: ['4A4F57', '26262C'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      profile(V, -7, 6, [
        '....D..........D....',   // miras
        '....DD.d.d.d.d.D....',   // trilho
        'kddLLLLLLLLLLLwvwdkk',
        'k..mmmmmmmmmmmwwwdkk',
        'k..mdmmmmddmmdwvw...',
        'kdd...ww.dd.ww......',   // haste de baixo da coronha
        'k.....wv.dD.vw......',
        '......vw.dd.wv......',
        '......wv.dD.vv......',
        '......vv.dd.........',
        '.........dD.........',
        '.........dd.........',
        '.........kk.........',
      ], ink);
      V.box(0, 0, 3, 1, 3, 5, ink.D); V.box(0, 0, 3, 1, 1, 4, BRASS);   // janela de ejeção
      V.box(1, 3, 4, 2, 5, 5, ink.k);                                  // alavanca de armar
      return { voxels: V };
    },
  },
  {
    id: 'rifle', archetype: 'rifle', name: 'Fuzil', colors: ['4B5058', '5E6644'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      profile(V, -7, 8, [
        '.......D...................',   // regulagem da luneta
        '.....kkkkkg................',
        '.....kkkkkg.......D........',
        '......dddd..d.d.d.D........',   // trilho e massa de mira
        'kWWWdLLLLLLLWWWWWWWd.......',
        'kwwwdmmmmmmmwvwvwvwddddddkD',
        'kwww.mdmmmdmwwwwwwwddddddkk',
        'kwv...dd.dddvvvvvvv........',
        'kv....dD.dd................',
        'k.....Dd..dD...............',
        '......dD..dd...............',
        '......DD...dD..............',
        '...........dd..............',
        '...........kkk.............',
      ], ink);
      V.box(0, 1, 3, 1, 4, 4, ink.D); V.box(0, 1, 3, 1, 2, 4, BRASS);   // janela de ejeção
      V.box(1, 2, 4, 2, 4, 5, ink.k); V.box(1, 0, 6, 2, 1, 7, ink.D);   // alavanca de armar e regulagem lateral
      V.box(-2, 18, 2, 2, 19, 4, ink.k);                                 // quebra-chama
      return { voxels: V };
    },
  },
  {
    id: 'shotgun', archetype: 'shotgun', name: 'Escopeta', colors: ['565C66', '7A4A28'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = { ...inks(color1, color2), r: 'B23A2E' };
      profile(V, -7, 5, [
        '......D....d.d.d.d.d.d.d.b.',   // fita ventilada e massa de mira
        '.....LLLLLLLLLLLLLLLLLLLLLk',
        '.WWWWmmmmmmmmmmmmmmmmmmmmmk',
        'kwwwwmdmmmdmddddddddddddD..',   // carregador tubular
        'kwvwwvww.dddddddddddddddD..',
        'kwwv..wv...................',
        'kw....vw...................',
        '.....vw....................',
      ], ink);
      V.box(0, 0, 4, 1, 4, 5, ink.D);                                    // janela de ejeção
      for (const y of [-1, 1, 3]) { V.box(1, y, 2, 2, y + 1, 3, BRASS); V.box(1, y, 3, 2, y + 1, 5, ink.r); }   // cartuchos de reserva
      V.box(-2, 14, 1, 2, 15, 4, ink.D);                                 // braçadeira do cano
      return { voxels: V };
    },
    movingParts({ color2 }) {
      const V = new Voxels(), groove = (x, y) => ((y & 1) ? darken(color2, 0.7) : color2);
      V.box(-2, -2, 0, 2, 3, 2, groove); V.box(-1, -2, -1, 1, 3, 0, groove);
      return { Telha: { voxels: V, at: [0, 8, 1] } };
    },
  },
  {
    id: 'sniper', archetype: 'sniper', name: 'Sniper', colors: ['434A52', 'A38B62'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      profile(V, -7, 7, [
        '........DD........................',   // regulagem da luneta
        '....kkkkkkkkkk....................',
        '....kkkkkkkkkk....................',
        '..vvv..D....D.....................',   // apoio do rosto e suportes
        'kWWWWWLLLLLLLLLdLdLdLdLdLdLdLdLd..',   // cano estriado
        'kwwwwwmmmmmmmmwwwwwwddddddddddddd.',
        'kwww..wwwwdwwwwvwvwv..............',   // coronha com o vão do polegar
        'kwv...wv.dd.......................',
        'k.....vw.dd.......................',
        '......wv.kk.......................',
        '......vv..........................',
      ], ink);
      V.box(-2, 6, 5, 2, 10, 8, (x, y) => (y === 9 ? GLASS : y === 6 ? ink.D : BLACK)); V.box(1, 1, 6, 2, 3, 7, ink.D);   // objetiva
      V.box(0, 1, 3, 1, 4, 4, ink.D);                                    // janela de ejeção
      V.box(-2, 25, 2, 2, 27, 4, (x, y) => (y === 25 ? ink.D : BLACK)); V.box(-1, 24, 2, 1, 25, 4, ink.d);   // freio de boca
      for (const x of [-2, 1]) { V.box(x, 11, 1, x + 1, 13, 3, ink.D); V.box(x, 13, 1, x + 1, 19, 2, ink.d); V.box(x, 19, 1, x + 1, 20, 2, BLACK); }   // bipé recolhido
      return { voxels: V };
    },
    movingParts({ color1 }) {
      const V = new Voxels();
      V.box(1, -1, -1, 3, 0, 0, lightGun(color1, 0.3)); V.box(3, -1, -2, 4, 0, 0, BLACK);   // alavanca do ferrolho
      return { Ferrolho: { voxels: V, at: [0, 2, 4] } };
    },
  },
  {
    id: 'rocketLauncher', archetype: 'rocketLauncher', name: 'Lança-míssil', colors: ['59663F', '2E3036'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      profile(V, -1, 1, ['wwd....ww', 'wv.D...wv', 'vwDD...vw', 'wv.....wv', 'vv.......'], ink);   // empunhaduras e gatilho
      tube(V, 0, 5, -13, 3, 3, (x, y) => (y === -9 || y === -4 ? ink.v : color1)); tube(V, 0, 5, 3, 12, 3, (x, y) => (y === 8 ? ink.v : color1), 2.2);   // tubo (oco na frente)
      tube(V, 0, 5, -14, -12, 3.7, color2, 2.2); tube(V, 0, 5, -15, -14, 4.3, ink.v, 3);      // saída de gases, em cone
      tube(V, 0, 5, 12, 14, 3.7, (x, y) => (y === 13 ? ink.v : color2), 2.2);                  // boca
      tube(V, 0, 5, 1, 3, 3, (x, y) => (((x + y) & 1) ? BRASS : BLACK));                       // faixa de aviso
      V.box(-2, -8, 1, 2, -5, 2, ink.v);                                                       // apoio do ombro
      V.box(-1, -11, 8, 1, -10, 10, ink.v); V.box(-1, -6, 8, 1, -5, 10, ink.v); V.box(-1, -11, 9, 1, -5, 10, color2);   // alça
      V.box(-1, 1, 8, 1, 3, 9, ink.v); V.box(-1, -1, 9, 1, 5, 11, (x, y) => (y === 4 ? GLASS : color2)); V.box(-1, 1, 11, 1, 3, 12, ink.v);   // mira
      return { voxels: V };
    },
    movingParts() {
      const V = missileVoxels();
      return { Missil: { voxels: V, at: [0, 13, 5] } };
    },
  },
  {
    id: 'minigun', archetype: 'minigun', name: 'Minigun', colors: ['6B727C', '4F5A38'],
    build({ color1, color2 }) {
      const V = new Voxels(), ink = inks(color1, color2);
      V.box(-1, -1, -3, 1, 1, 3, (x, y, z) => ((z & 1) ? BLACK : '2C2C34')); V.box(-1, -1, 3, 1, 3, 4, ink.d); V.box(-1, -1, -4, 1, 3, -3, ink.d);   // punho de trás
      tube(V, 0, 0, 2, 3, 3.2, ink.D);
      tube(V, 0, 0, 3, 8, 4, (x, y, z) => (y === 3 || y === 7 ? ink.d : z >= 2 ? ink.L : (Math.abs(x + 0.5) > 3 && (z & 1)) ? ink.D : color1));   // motor com aletas
      tube(V, 0, 0, 8, 9, 4.3, ink.D);
      V.box(-1, 3, 4, 1, 4, 6, ink.d); V.box(-1, 8, 4, 1, 9, 6, ink.d); V.box(-1, 3, 5, 1, 9, 7, (x, y) => (y & 1 ? BLACK : '2C2C34'));   // alça de cima
      V.box(-3, 2, -10, 3, 8, -4, (x, y, z) => (z === -5 ? ink.v : z === -10 || y === 2 || y === 7 ? ink.v : color2));   // caixa de munição
      V.box(-3, 4, -8, 3, 6, -7, 'D8C25A');                                                   // marca da caixa
      for (let z = -5; z < 1; z++) { V.box(4, 4, z, 5, 7, z + 1, (x, y) => ((z & 1) ? ink.D : y === 6 ? 'B5552F' : BRASS)); }   // fita de munição
      V.box(3, 4, -6, 5, 7, -5, ink.D);
      return { voxels: V };
    },
    movingParts({ color1 }) {
      const V = new Voxels(), dark = darken(color1, 0.55);
      V.box(-1, 0, -1, 1, 12, 1, dark);
      for (const x of [-3, 1]) for (const z of [-3, 1]) V.box(x, 0, z, x + 2, 14, z + 2, (a, y) => (y === 13 ? BLACK : y === 12 ? dark : (a === x) === (x < 0) ? color1 : lightGun(color1, 0.2)));
      for (const y of [2, 7, 11]) tube(V, 0, 0, y, y + 1, 3.7, dark);
      return { Canos: { voxels: V, at: [0, 9, 0] } };
    },
  },
];
for (const def of FIREARMS) registerWeapon(def);
