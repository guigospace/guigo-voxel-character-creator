// weapons/registry.js — armas do humanoide: campos da configuração (rightWeapon/leftWeapon…), regras de mão (duas
// mãos, arco), os encaixes nomeados do esqueleto humanoide e o encaixe das armas num personagem já criado.
//
// O registro de armas, a validação, a criação da malha e o encaixe genérico vivem no rig (guigo-voxel-rig) e são
// reexportados daqui com os nomes de sempre:
//
//   import { registerWeapon, createWeapon, equipWeapons } from './weapons/index.js';
//   registerWeapon({ id: 'minhaEspada', archetype: 'sword1H', name: 'Minha espada',
//                   build: ({ color1, color2 }) => ({ voxels }) });
//   const p = equipWeapons(createCharacter(cfg), { ...cfg, rightWeapon: 'minhaEspada' });
//
// O humanoide declara quatro encaixes (HUMANOID_SOCKETS): 'maoD' e 'maoE' (tipo 'hand', no centro do punho, filhos
// dos antebraços; o nó de cada um é o osso 'ArmaD' / 'ArmaE'), 'costas' ('back') e 'cintura' ('belt'), estes dois
// ainda sem armas guardadas. As animações de arma giram o nó da mão (o "pulso"); com a rotação zero, a arma segue a
// pose 'hand' do arquétipo. A malha da arma é filha desse nó e leva em userData:
//   { weapon, archetype, side, points: { nome: THREE.Vector3 (metros, local à malha) }, envelope }
// O arco tem ainda a corda ('CordaSup', 'CordaInf') e a flecha ('Flecha'), animadas pelos clipes.

import * as THREE from 'three';
import { weaponDefinition, basicWeapon, mountWeapons } from 'guigo-voxel-rig/weapons';
import { defineSockets } from 'guigo-voxel-rig/sockets';
import { ARCHETYPES } from 'guigo-voxel-rig/archetypes';
import { S } from '../common.js';
import { createClips } from '../animations/base.js';

export {
  registerWeapon, validateWeapon, listWeapons, weaponDefinition, weaponDefinitions, basicWeapon, createWeapon, weaponPoints, mountQuaternion, mountWeapons,
} from 'guigo-voxel-rig/weapons';

/** @typedef {import('guigo-voxel-rig').Archetype} Archetype */
/** @typedef {import('guigo-voxel-rig').WeaponDefinition} WeaponDefinition */
/** @typedef {import('guigo-voxel-rig').WeaponBuildOptions} WeaponBuildOptions */
/** @typedef {[number, number, number]} Vec3 */

// ---------------------------------------------------------------------------------------
// encaixes do humanoide
// ---------------------------------------------------------------------------------------
/**
 * Posição (local ao antebraço, metros) do centro do punho: meio voxel além de userData.hand.
 * É a posição dos encaixes 'maoD' e 'maoE'.
 * @param {THREE.Object3D} forearm
 * @returns {THREE.Vector3}
 */
export function fistCenter(forearm) {
  const m = forearm.userData.hand || [0, 0, 0];
  return new THREE.Vector3(m[0] + 0.5 * S, m[1] + 0.5 * S, m[2] + 0.5 * S);
}

/** Caixa (metros, no sistema do tronco) das malhas próprias do tronco: costas e cintura são medidas nela. */
function torsoBox(torso) {
  const box = new THREE.Box3(), b = new THREE.Box3();
  for (const c of torso.children) {
    const me = /** @type {THREE.Mesh} */ (c);
    if (!me.isMesh || !me.geometry) continue;
    if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
    box.union(b.copy(me.geometry.boundingBox).applyMatrix4(me.matrix));
  }
  return box.isEmpty() ? box.set(new THREE.Vector3(), new THREE.Vector3()) : box;
}
/** Encaixe 'costas': no meio das costas, a 2/3 da altura do tronco, rente à face de trás (voxel inteiro). */
function backPosition(torso) {
  const box = torsoBox(torso), v = (x) => Math.round(x / S) * S;
  return new THREE.Vector3(0, v(box.min.y + (box.max.y - box.min.y) * 2 / 3), v(box.min.z));
}
/** Encaixe 'cintura': no lado esquerdo do quadril, um voxel acima da base do tronco, rente à face do lado (voxel inteiro). */
function beltPosition(torso) {
  const box = torsoBox(torso), v = (x) => Math.round(x / S) * S;
  return new THREE.Vector3(v(box.max.x), v(box.min.y) + S, 0);
}

/**
 * Encaixes nomeados do humanoide. As mãos levam as armas da configuração (rightWeapon / leftWeapon); 'costas' e
 * 'cintura' ainda não têm armas guardadas (servem a `mountWeapons` e ao jogo).
 * @type {readonly import('guigo-voxel-rig').SocketDefinition[]}
 */
export const HUMANOID_SOCKETS = defineSockets([
  { name: 'maoD', type: 'hand', bone: 'AntebracoD', position: fistCenter, side: 'right', node: 'ArmaD' },
  { name: 'maoE', type: 'hand', bone: 'AntebracoE', position: fistCenter, side: 'left', node: 'ArmaE' },
  { name: 'costas', type: 'back', bone: 'Tronco', position: backPosition, side: 'right', node: 'ArmaCostas' },
  { name: 'cintura', type: 'belt', bone: 'Tronco', position: beltPosition, side: 'left', node: 'ArmaCintura' },
]);
/** Encaixe de cada mão da configuração (D = direita, E = esquerda). */
export const HAND_SOCKETS = { D: 'maoD', E: 'maoE' };
const HAND_SOCKET_LIST = HUMANOID_SOCKETS.filter((s) => s.type === 'hand');

// ---------------------------------------------------------------------------------------
// configuração
// ---------------------------------------------------------------------------------------
// ---------------------------------------------------------------------------------------
/** Nomes dos campos de arma da configuração, por mão (D = direita, E = esquerda, como nos ossos ArmaD / ArmaE). */
export const WEAPON_KEYS = {
  D: { weapon: 'rightWeapon', archetype: 'rightArchetype', color1: 'rightWeaponColor1', color2: 'rightWeaponColor2' },
  E: { weapon: 'leftWeapon', archetype: 'leftArchetype', color1: 'leftWeaponColor1', color2: 'leftWeaponColor2' },
};
/** Campos de arma da configuração do personagem e seus valores padrão (sem armas). */
export const WEAPON_DEFAULTS = { rightWeapon: '', leftWeapon: '', rightArchetype: '', leftArchetype: '', rightWeaponColor1: '', rightWeaponColor2: '', leftWeaponColor1: '', leftWeaponColor2: '' };

/**
 * Completa os campos de arma de uma configuração e aplica o fallback: arma personalizada não
 * registrada → a arma básica do mesmo arquétipo (o arquétipo vai salvo em rightArchetype / leftArchetype), com aviso.
 * O arquétipo salvo é atualizado a partir da arma registrada. Não altera a entrada.
 * @param {object} cfg configuração (pode ser antiga, sem campos de arma)
 * @param {string[]} [warnings] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object} cópia de cfg com rightWeapon, leftWeapon, rightArchetype, leftArchetype, rightWeaponColor1/2, leftWeaponColor1/2
 */
export function normalizeWeapons(cfg = {}, warnings) {
  const c = { ...WEAPON_DEFAULTS, ...cfg };
  const warn = (m) => (warnings ? warnings.push(m) : console.warn('[armas] ' + m));
  for (const L of ['D', 'E']) {
    const id = c[WEAPON_KEYS[L].weapon];
    if (!id) { c[WEAPON_KEYS[L].weapon] = ''; c[WEAPON_KEYS[L].archetype] = ''; continue; }
    const def = weaponDefinition(id);
    if (def) { c[WEAPON_KEYS[L].archetype] = def.archetype; continue; }
    const arch = c[WEAPON_KEYS[L].archetype];
    const basic = basicWeapon(arch)?.id;   // a de id igual ao arquétipo, senão a primeira registrada dele
    if (basic) { warn(`arma "${id}" não registrada: usando a básica "${basic}" (${arch})`); c[WEAPON_KEYS[L].weapon] = basic; }
    else { warn(`arma "${id}" não registrada e arquétipo "${arch || '?'}" desconhecido: mão ${L === 'D' ? 'direita' : 'esquerda'} sem arma`); c[WEAPON_KEYS[L].weapon] = ''; c[WEAPON_KEYS[L].archetype] = ''; }
  }
  return c;
}

/**
 * Decide o que vai em cada mão: { D: { def, archetype } | null, E: … }. Arma de duas mãos vai na
 * direita e a outra arma é ignorada; o arco vai na esquerda e também ocupa a direita (que puxa a corda). Uma arma posta na mão errada (ex.: escudo em
 * rightWeapon) passa para a mão permitida se ela estiver livre; senão é ignorada, com aviso.
 * @param {object} cfg
 * @param {string[]} [warnings]
 * @returns {{ D: { def: WeaponDefinition, archetype: Archetype } | null, E: { def: WeaponDefinition, archetype: Archetype } | null }}
 */
export function weaponsInHands(cfg, warnings) {
  const c = normalizeWeapons(cfg, warnings);
  const warn = (m) => (warnings ? warnings.push(m) : console.warn('[armas] ' + m));
  const sideName = { D: 'right', E: 'left' };
  const sideLabel = { D: 'direita', E: 'esquerda' };   // texto dos avisos
  const out = { D: null, E: null };
  const requests = ['D', 'E'].map((L) => { const def = weaponDefinition(c[WEAPON_KEYS[L].weapon]); return def ? { L, def, a: ARCHETYPES[def.archetype] } : null; }).filter(Boolean);
  // arma de duas mãos (e o arco, cuja corda é puxada pela direita) ocupa as duas mãos
  const both = requests.find((p) => p.a.hands === 'both') || requests.find((p) => p.a.id === 'bow');
  if (both) {
    const otherReq = requests.find((p) => p !== both);
    if (otherReq) warn(`${both.def.id} ocupa as duas mãos: ${otherReq.def.id} ignorada`);
    if (both.a.id === 'bow') out.E = { def: both.def, archetype: both.a }; else out.D = { def: both.def, archetype: both.a };
    return out;
  }
  for (const p of requests) {
    let L = p.L;
    if (!p.a.allowedHands.includes(sideName[L])) {
      const otherSide = L === 'D' ? 'E' : 'D';
      if (p.a.allowedHands.includes(sideName[otherSide]) && !requests.some((q) => q.L === otherSide)) { warn(`${p.def.id} vai na mão ${sideLabel[otherSide]}`); L = otherSide; }
      else { warn(`${p.def.id} não pode ir na mão ${sideLabel[L]}: ignorada`); continue; }
    }
    out[L] = { def: p.def, archetype: p.a };
  }
  return out;
}


// ---------------------------------------------------------------------------------------
// encaixe nas mãos
// ---------------------------------------------------------------------------------------
/**
 * Prende as armas da configuração nos encaixes das mãos ('maoD' / 'maoE', sem refazer os clipes). Tira as armas
 * anteriores das mãos (o que estiver em 'costas' ou 'cintura' fica). Use antes de createClips (é o que a montagem do
 * personagem faz).
 * @param {THREE.Object3D} group raiz do personagem
 * @param {object} cfg configuração com rightWeapon/leftWeapon…
 * @param {{ bake?: number, warnings?: string[] }} [options]
 * @returns {{ D: THREE.Mesh | null, E: THREE.Mesh | null }} malhas presas
 */
export function attachWeapons(group, cfg, { bake = 0, warnings } = {}) {
  const c = normalizeWeapons(cfg, warnings);
  const hands = weaponsInHands(c, warnings);
  const items = {};
  for (const L of ['D', 'E']) {
    const it = hands[L];
    items[HAND_SOCKETS[L]] = it ? { id: it.def.id, color1: c[WEAPON_KEYS[L].color1], color2: c[WEAPON_KEYS[L].color2] } : null;
  }
  const r = mountWeapons(group, HAND_SOCKET_LIST, items, { bake, warnings });
  return { D: r[HAND_SOCKETS.D], E: r[HAND_SOCKETS.E] };
}

/**
 * Prende as armas num personagem já criado e refaz os clipes (com as animações de arma).
 * Devolve o mesmo personagem, com `armas` ({ D, E }: malhas) e config atualizada.
 * @template {{ group: THREE.Object3D, measurements: object, config: object, clips: Record<string, THREE.AnimationClip> }} P
 * @param {P} character
 * @param {object} [cfg] campos de arma (padrão: os da própria configuração do personagem)
 * @param {{ bake?: number, warnings?: string[], mixer?: THREE.AnimationMixer }} [options] mixer: num personagem de
 *   createCharacter (que usa character.setPart('weapons', …)), troca as ações dos clipes que mudaram mantendo o tempo
 * @returns {P & { weapons: { D: THREE.Mesh | null, E: THREE.Mesh | null } }}
 */
export function equipWeapons(character, cfg = character.config, options = {}) {
  if (typeof (/** @type {any} */ (character).setPart) === 'function') {   // personagem de createCharacter: troca de peças
    const fields = {};
    for (const L of ['D', 'E']) for (const k of Object.values(WEAPON_KEYS[L])) if (k in cfg) fields[k] = cfg[k];
    /** @type {any} */ (character).setPart('weapons', fields, { warnings: options.warnings, mixer: options.mixer });
    const g = character.group, w = (L) => { const o = g.getObjectByName('Arma' + L); return (o && o.children.find((x) => x.isMesh)) || null; };
    return Object.assign(character, { weapons: { D: w('D'), E: w('E') } });
  }
  const c = normalizeWeapons({ ...character.config, ...cfg }, options.warnings);
  const weapons = attachWeapons(character.group, c, options);
  Object.assign(character.config, c);
  character.clips = createClips(character.group, character.measurements, character.config);
  return Object.assign(character, { weapons });
}
