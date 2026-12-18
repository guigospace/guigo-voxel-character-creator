// weapons/registry.js — registro de armas (básicas e personalizadas), validação, criação da malha
// e encaixe nas mãos de um personagem já criado.
//
//   import { registerWeapon, createWeapon, equipWeapons } from './weapons/index.js';
//   registerWeapon({ id: 'minhaEspada', archetype: 'sword1H', name: 'Minha espada',
//                   build: ({ color1, color2 }) => ({ voxels }) });
//   const p = equipWeapons(createCharacter(cfg), { ...cfg, rightWeapon: 'minhaEspada' });
//
// Na mão, a arma fica num osso próprio ('ArmaD' / 'ArmaE', filho do antebraço, no centro do punho).
// As animações de arma giram esse osso (o "pulso"); com a rotação zero, a arma segue o encaixe do
// arquétipo. A malha da arma é filha desse osso e leva em userData:
//   { weapon, archetype, side, points: { nome: THREE.Vector3 (metros, local à malha) }, envelope }
// O arco tem ainda a corda ('CordaSup', 'CordaInf') e a flecha ('Flecha'), animadas pelos clipes.

import * as THREE from 'three';
import { Voxels, materials } from 'guigo-voxel-engine';
import { S } from '../common.js';
import { ARCHETYPES, mountForSide } from './archetypes.js';
import { createClips } from '../animations/base.js';

/** @typedef {import('./archetypes.js').Archetype} Archetype */
/** @typedef {[number, number, number]} Vec3 */

/**
 * @typedef {object} WeaponBuildOptions
 * @property {string} [color1] metal / lâmina / madeira principal (hex sem #); vazio = cor padrão da arma
 * @property {string} [color2] detalhe / empunhadura
 * @property {number} [seed] para variações determinísticas
 * @property {number} [bake] variação de cor gravada nos vértices (para exportar GLB)
 */

/**
 * @typedef {object} WeaponDefinition
 * @property {string} id ex.: 'espadaFlamejante'
 * @property {string} archetype ex.: 'sword2H' (define encaixe, mãos, envelope e animações)
 * @property {string} name texto da interface
 * @property {(options: { color1: string, color2: string, seed: number }) => { voxels: Voxels }} build voxels no sistema de encaixe
 * @property {[string, string]} [colors] cores padrão [cor1, cor2]
 * @property {Record<string, Vec3>} [points] sobrescreve/acrescenta pontos do arquétipo (voxels)
 * @property {(mesh: THREE.Mesh) => void} [onCreate] ex.: userData para efeitos do jogo
 */

const WEAPONS = new Map();
const DEFAULT_COLORS = ['B9C1CA', '6B4423'];

// ---------------------------------------------------------------------------------------
// validação e registro
// ---------------------------------------------------------------------------------------
const insideBox = (p, min, max) => p[0] >= min[0] && p[1] >= min[1] && p[2] >= min[2] && p[0] <= max[0] && p[1] <= max[1] && p[2] <= max[2];

/**
 * Pontos da arma (padrão do arquétipo + os da definição), em voxels.
 * @param {WeaponDefinition} def
 * @returns {Record<string, Vec3>}
 */
export function weaponPoints(def) {
  const a = ARCHETYPES[def.archetype];
  return { ...(a ? a.points : {}), ...(def.points || {}) };
}

/**
 * Confere se uma definição segue o arquétipo. Devolve a lista de erros (vazia = válida).
 * Erros: arquétipo inexistente, construir ausente ou sem voxels, voxels fora do envelope,
 * nenhum voxel na pegada (e na pegada secundária das armas de duas mãos), pontos fora do envelope.
 * @param {WeaponDefinition} def
 * @returns {string[]}
 */
export function validateWeapon(def) {
  const errors = [];
  if (!def || typeof def !== 'object') return ['definição ausente'];
  if (!def.id || typeof def.id !== 'string') errors.push('id ausente');
  if (!def.name) errors.push('nome ausente');
  const a = ARCHETYPES[def.archetype];
  if (!a) { errors.push(`arquétipo inexistente: "${def.archetype}" (use ${Object.keys(ARCHETYPES).join(', ')})`); return errors; }
  if (typeof def.build !== 'function') { errors.push('construir ausente'); return errors; }
  let voxels;
  try { voxels = def.build({ color1: (def.colors || DEFAULT_COLORS)[0], color2: (def.colors || DEFAULT_COLORS)[1], seed: 1 })?.voxels; }
  catch (e) { errors.push('construir falhou: ' + e.message); return errors; }
  if (!voxels || !voxels.cells || !voxels.cells.size) { errors.push('construir não devolveu voxels'); return errors; }
  const { min, max } = a.envelope;
  let outside = 0, example = null, inGrip = false, inSecondary = false;
  const sec = a.hands === 'both' && a.secondaryGrip;
  for (const { x, y, z } of voxels.cells.values()) {
    if (x < min[0] || y < min[1] || z < min[2] || x + 1 > max[0] || y + 1 > max[1] || z + 1 > max[2]) { outside++; example = example || [x, y, z]; }
    if (x >= a.grip.min[0] && x < a.grip.max[0] && y >= a.grip.min[1] && y < a.grip.max[1] && z >= a.grip.min[2] && z < a.grip.max[2]) inGrip = true;
    if (sec && Math.abs(x + 0.5 - sec[0]) <= 1 && Math.abs(y + 0.5 - sec[1]) <= 2 && Math.abs(z + 0.5 - sec[2]) <= 1) inSecondary = true;
  }
  if (outside) errors.push(`${outside} voxel(s) fora do envelope de ${a.id} (min ${min.join(',')} / max ${max.join(',')}), ex.: ${example.join(',')}`);
  if (!inGrip) errors.push(`nenhum voxel na pegada (x ${a.grip.min[0]}..${a.grip.max[0]}, y ${a.grip.min[1]}..${a.grip.max[1]}, z ${a.grip.min[2]}..${a.grip.max[2]})`);
  if (sec && !inSecondary) errors.push(`nenhum voxel na pegada secundária (${sec.join(',')})`);
  for (const [name, p] of Object.entries(weaponPoints(def))) {
    if (!Array.isArray(p) || p.length !== 3 || p.some((v) => !Number.isFinite(v))) errors.push(`ponto "${name}" inválido`);
    else if (!insideBox(p, min, max)) errors.push(`ponto "${name}" (${p.join(',')}) fora do envelope`);
  }
  return errors;
}

/**
 * Valida e registra uma arma; ela passa a aparecer em listWeapons() (e nas opções do criador).
 * Uma arma com o mesmo id substitui a anterior. Lança um erro com a lista de problemas se for inválida.
 * @param {WeaponDefinition} def
 * @returns {WeaponDefinition}
 */
export function registerWeapon(def) {
  const errors = validateWeapon(def);
  if (errors.length) throw new Error(`arma "${def && def.id}" inválida:\n - ` + errors.join('\n - '));
  WEAPONS.set(def.id, def);
  return def;
}

/**
 * Armas registradas (todas ou de um arquétipo), na ordem de registro.
 * @param {string} [archetypeId]
 * @returns {Array<{ id: string, name: string, archetype: string, hands: string }>}
 */
export function listWeapons(archetypeId) {
  return [...WEAPONS.values()].filter((d) => !archetypeId || d.archetype === archetypeId)
    .map((d) => ({ id: d.id, name: d.name, archetype: d.archetype, hands: ARCHETYPES[d.archetype].hands }));
}

/**
 * Definição registrada (ou undefined).
 * @param {string} id
 * @returns {WeaponDefinition | undefined}
 */
export function weaponDefinition(id) { return WEAPONS.get(id); }

// ---------------------------------------------------------------------------------------
// malha da arma
// ---------------------------------------------------------------------------------------
function voxelMesh(v, bake) {
  const g = v.geometry({ size: S, origin: 'none', bakeNoise: bake || 0 });
  const me = new THREE.Mesh(g, materials(S, bake ? 0 : 0.04));
  me.castShadow = true; me.receiveShadow = true;
  return me;
}

// Corda do arco: duas metades, cada uma um osso na ponta do arco (girar + esticar em Y as leva até a
// mão que puxa). A flecha é outro osso, que anda ao longo de -Z (fica escondida fora do Aim/Attack).
function buildStringAndArrow(mesh, def, options) {
  const a = ARCHETYPES.bow, p = weaponPoints(def);
  const top = p.bowstringTop || a.bowstring.bowstringTop, bottom = p.bowstringBottom || a.bowstring.bowstringBottom;
  const stringColor = 'E8E2D0';
  for (const [name, tip, sign] of [['CordaSup', top, -1], ['CordaInf', bottom, 1]]) {
    const len = Math.round(Math.abs(tip[1]));
    const v = new Voxels();
    // a metade vai da ponta (origem) até o meio do arco (y = 0 do arco); 1 voxel de espessura
    for (let i = 0; i < len; i++) v.set(0, sign < 0 ? -1 - i : i, 0, stringColor);
    const g = new THREE.Group(); g.name = name;
    g.position.set(tip[0] * S, tip[1] * S, tip[2] * S);
    const me = voxelMesh(v, options.bake); me.position.set(-0.5 * S, 0, -0.5 * S);
    g.add(me); mesh.add(g);
  }
  // flecha: deitada ao longo de +Z, com o entalhe na origem do osso
  const F = new Voxels(), shaft = '8B5A2B', feather = 'C0392B', tip = '9AA3AD';
  for (let z = 0; z < 22; z++) F.set(0, 0, z, z < 4 ? darkenHex(shaft) : shaft);
  for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) for (let z = 1; z < 4; z++) F.set(x, y, z, feather);
  F.box(-1, -1, 22, 2, 2, 23, tip); F.set(0, 0, 23, tip);
  const fl = new THREE.Group(); fl.name = 'Flecha'; fl.visible = false;
  fl.position.set(0, p.fire[1] * S, top[2] * S);
  const mf = voxelMesh(F, options.bake); mf.position.set(-0.5 * S, -0.5 * S, 0);
  fl.add(mf); mesh.add(fl);
}
const darkenHex = (h) => { const n = parseInt(h, 16); const f = (c) => Math.round(((n >> c) & 255) * 0.7); return ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0'); };

/**
 * Cria a malha de uma arma registrada, sozinha (para mostrar no chão, "pegar item", ou prender numa mão).
 * A malha está no sistema de encaixe (origem no centro da pegada, 1 voxel = 2,5 cm).
 * @param {string} id
 * @param {WeaponBuildOptions} [options]
 * @returns {{ mesh: THREE.Mesh, points: Record<string, THREE.Vector3> }} pontos em metros, locais à malha
 */
export function createWeapon(id, options = {}) {
  const def = WEAPONS.get(id);
  if (!def) throw new Error(`arma não registrada: "${id}"`);
  const a = ARCHETYPES[def.archetype];
  const colors = def.colors || DEFAULT_COLORS;
  const color1 = options.color1 || colors[0], color2 = options.color2 || colors[1];
  const { voxels } = def.build({ color1, color2, seed: options.seed ?? 1 });
  const mesh = voxelMesh(voxels, options.bake);
  mesh.name = 'Arma_' + def.id;
  const points = {};
  for (const [n, p] of Object.entries(weaponPoints(def))) points[n] = new THREE.Vector3(p[0] * S, p[1] * S, p[2] * S);
  mesh.userData = {
    weapon: def.id, archetype: a.id, points,
    envelope: { min: a.envelope.min.map((v) => v * S), max: a.envelope.max.map((v) => v * S) },
  };
  if (a.id === 'bow') buildStringAndArrow(mesh, def, options);
  if (def.onCreate) def.onCreate(mesh);
  return { mesh, points };
}

// ---------------------------------------------------------------------------------------
// configuração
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
    const def = WEAPONS.get(id);
    if (def) { c[WEAPON_KEYS[L].archetype] = def.archetype; continue; }
    const arch = c[WEAPON_KEYS[L].archetype];
    const basic = arch && WEAPONS.get(arch) && WEAPONS.get(arch).archetype === arch ? arch : [...WEAPONS.values()].find((d) => d.archetype === arch)?.id;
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
  const requests = ['D', 'E'].map((L) => { const def = WEAPONS.get(c[WEAPON_KEYS[L].weapon]); return def ? { L, def, a: ARCHETYPES[def.archetype] } : null; }).filter(Boolean);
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
 * Posição (local ao antebraço, metros) do centro do punho: meio voxel além de userData.hand.
 * @param {THREE.Object3D} forearm
 * @returns {THREE.Vector3}
 */
export function fistCenter(forearm) {
  const m = forearm.userData.hand || [0, 0, 0];
  return new THREE.Vector3(m[0] + 0.5 * S, m[1] + 0.5 * S, m[2] + 0.5 * S);
}

/**
 * Rotação fixa da malha da arma dentro do osso ArmaD/ArmaE (eixos do encaixe do arquétipo).
 * @param {Archetype} a
 * @param {'right' | 'left'} side
 * @returns {THREE.Quaternion}
 */
export function mountQuaternion(a, side) {
  const e = mountForSide(a, side);
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...e.x), new THREE.Vector3(...e.y), new THREE.Vector3(...e.z));
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/** @type {WeakMap<THREE.Object3D, { D?: THREE.Object3D, E?: THREE.Object3D }>} ossos de arma guardados, por personagem */
const SPARE_WRISTS = new WeakMap();

/**
 * Prende as armas da configuração nos antebraços (sem refazer os clipes). Tira as armas anteriores.
 * Use antes de criarClipes (é o que a montagem do personagem deve fazer).
 * @param {THREE.Object3D} group raiz do personagem
 * @param {object} cfg configuração com rightWeapon/leftWeapon…
 * @param {{ bake?: number, warnings?: string[] }} [options]
 * @returns {{ D: THREE.Mesh | null, E: THREE.Mesh | null }} malhas presas
 */
export function attachWeapons(group, cfg, { bake = 0, warnings } = {}) {
  const c = normalizeWeapons(cfg, warnings);
  const hands = weaponsInHands(c, warnings);
  const out = { D: null, E: null };
  // o osso ArmaD/ArmaE que sai é guardado e volta como o mesmo objeto: as ações de um AnimationMixer guardam a
  // ligação das trilhas pelo nome, e um osso novo deixaria a ligação antiga presa ao que saiu
  const spare = SPARE_WRISTS.get(group) || {};
  SPARE_WRISTS.set(group, spare);
  for (const L of ['D', 'E']) {
    const old = group.getObjectByName('Arma' + L);
    if (old) {
      old.parent.remove(old);
      old.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      for (const ch of [...old.children]) old.remove(ch);
      spare[L] = old;
    }
    const it = hands[L];
    const fore = group.getObjectByName('Antebraco' + L);
    if (!it || !fore) continue;
    const side = L === 'D' ? 'right' : 'left';
    const { mesh } = createWeapon(it.def.id, { color1: c[WEAPON_KEYS[L].color1], color2: c[WEAPON_KEYS[L].color2], bake });
    const wrist = spare[L] || new THREE.Group(); wrist.name = 'Arma' + L;
    delete spare[L];
    wrist.quaternion.identity(); wrist.scale.set(1, 1, 1);
    wrist.position.copy(fistCenter(fore));
    mesh.quaternion.copy(mountQuaternion(it.archetype, side));
    mesh.userData.side = side;
    wrist.add(mesh); fore.add(wrist);
    out[L] = mesh;
  }
  return out;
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
