// npc.js — NPCs aleatórios coerentes com a raça e o papel, determinísticos pela semente.
//
//   import { randomNpc, crowd } from './npc.js';
//   const cfg = randomNpc('orc', 42, { role: 'guard' });   // mesma semente → mesma configuração
//   const p = createCharacter(cfg);
//   const gente = crowd(50, 7, { races: ['human', 'dwarf'], roles: ['peasant', 'merchant'] });
//
// A configuração devolvida é completa (DEFAULT_CONFIG + raça + papel) e aceita por createCharacter().
// Além dos campos do criador ela traz `race`, `role` e `age` (informativos; o criador os ignora).

import { OPTIONS, PALETTES, DEFAULT_CONFIG, RACES, OUTFITS, outfit, outfitAtTier, EXCLUDED_FROM_RANDOM } from './options.js';
import { legacyValue } from './legacyConfig.js';
import { extraRandomParts, randomOptions, partAtTier, SLOTS, accessorySlot } from './parts/store.js';

// ======================================================================================
// Sorteio determinístico
// ======================================================================================
/** Gera o sorteador a partir de uma semente (número ou texto). */
function seededPicker(seed) {
  let h = 2166136261 >>> 0;
  const txt = String(seed);
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  let s = (h ^ 0x9e3779b9) >>> 0 || 1;
  const next = () => {   // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 4; i++) next();   // aquece (sementes pequenas e vizinhas)
  const pick = (list) => list[Math.floor(next() * list.length)];
  /** Escolha com pesos: lista de [valor, peso]. */
  const weighted = (list) => {
    let total = 0; for (const [, p] of list) total += p;
    let x = next() * total;
    for (const [v, p] of list) { x -= p; if (x < 0) return v; }
    return list[list.length - 1][0];
  };
  return { r: next, pick, weighted, chance: (p) => next() < p };
}

const stripAccents = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// ======================================================================================
// Tabelas por raça
// (listas de [valor, peso] quando o peso importa; listas simples são uniformes)
// ======================================================================================
const GRAY_HAIR = ['E8E8EE', 'D2D2DA', 'B8B8C4', '9A9AA6'];
const HAIR_NATURAL = [['2B1E1A', 5], ['5A3A22', 5], ['B5482A', 2], ['C9A15A', 3], ['EEE0B8', 1.5], ['3B3B4A', 1]];
const HAIR_FANTASY = ['D84A8A', '4A7BD8', '5FBF7A', '8E44AD', 'D63A2F'];
// cabelos do pacote marcados como sorteáveis (random); os de jogos entram em randomNpc() (extraRandomParts)
const ALL_HAIRSTYLES = randomOptions('hair').map((c) => c[0]).filter((c) => !EXCLUDED_FROM_RANDOM.has(c));

/**
 * @typedef {object} RaceTable
 * @property {Array} skin tons de pele [cor, peso]
 * @property {Array} height [valor, peso]
 * @property {Array} width [valor, peso]
 * @property {number} breasts chance de seios (corpo feminino)
 * @property {Array} hair [estilo, peso] masculino e feminino
 * @property {Array} hairColor [cor, peso]
 * @property {Array} eyes estilos de olho [estilo, peso]
 * @property {Array} eyeColor
 * @property {Array} brows
 * @property {Array} mouths [estilo, peso]
 * @property {string[]} fixed acessórios sempre presentes
 * @property {Array} optional acessórios com chance [nome, chance]
 * @property {string[]} headwearOk chapéus que combinam com a anatomia (chifres e orelhas de gato não cabem sob chapéus)
 * @property {string[]} accessoryColor
 * @property {Array} ages [idade, peso]
 * @property {Array} roles [papel, peso] papéis mais comuns da raça
 * @property {number} blush chance de rubor
 * @property {Array} expressions [expressão, peso]
 */
/** @type {Record<string, RaceTable>} */
const RACE_TABLES = {
  human: {
    skin: [['F6D2BC', 3], ['EDB998', 3], ['C98E6B', 3], ['8D5A3E', 2.5], ['5A3A2A', 2], ['F3E6DC', 1.5]],
    height: [['short', 2], ['medium', 6], ['tall', 2]], width: [['narrow', 2.5], ['medium', 5], ['wide', 2.5]],
    breasts: 0.5, hair: [...ALL_HAIRSTYLES.filter((c) => c !== 'mohawk').map((c) => [c, 1]), ['mohawk', 0.3]],
    hairColor: [...HAIR_NATURAL, ...HAIR_FANTASY.map((c) => [c, 0.12])],
    eyes: [['anime', 2], ['simple', 2], ['almond', 2], ['round', 1], ['serene', 1], ['dot', 1], ['neutral', 1]],
    eyeColor: ['4E8F4F', '3F6FB5', '7A5230', '7A5230', 'B58A2A', '333333', '333333'],
    brows: [['thin', 3], ['straight', 3], ['thick', 2], ['arched', 2], ['short', 1]],
    mouths: [['small', 4], ['smile', 3], ['line', 2], ['open', 1]],
    fixed: [], optional: [['beard', 0.28]],
    headwearOk: ['none', 'wizardHat', 'hunterHat', 'hood', 'helmet', 'vikingHelmet', 'crown', 'bandana'],
    accessoryColor: ['3A2A3A'], ages: [['young', 3], ['adult', 5], ['elder', 2]], blush: 0.6,
    roles: [['peasant', 4], ['merchant', 3], ['guard', 3], ['noble', 1.5], ['mage', 1], ['rogue', 1.5], ['cleric', 1.5], ['hunter', 1.5], ['barbarian', 0.6]],
    expressions: [['neutral', 7], ['happy', 1.5], ['sad', 0.5], ['angry', 0.5], ['surprised', 0.5]],
  },
  elf: {
    skin: [['F3E6DC', 4], ['F6D2BC', 3], ['EDB998', 2], ['C98E6B', 1], ['B9A6D6', 0.3]],
    height: [['medium', 3], ['tall', 7]], width: [['narrow', 7], ['medium', 3]],
    breasts: 0.5, hair: [['long', 4], ['braid', 2], ['ponytail', 2], ['bun', 1.5], ['bob', 1], ['short', 1.5], ['curly', 0.3], ['spiky', 0.3]],
    hairColor: [['EEE0B8', 4], ['C9A15A', 3], ['E8E8EE', 2], ['2B1E1A', 2], ['5A3A22', 2], ['B5482A', 1], ['5FBF7A', 0.3], ['4A7BD8', 0.3]],
    eyes: [['serene', 4], ['almond', 3], ['anime', 1.5], ['simple', 1]],
    eyeColor: ['2BB5B0', '4E8F4F', '3F6FB5', 'B58A2A', '8E44AD', '4E8F4F'],
    brows: [['arched', 4], ['thin', 3], ['straight', 1]],
    mouths: [['small', 4], ['line', 2], ['smile', 2]],
    fixed: ['elfEars'], optional: [],
    headwearOk: ['none', 'wizardHat', 'hunterHat', 'hood', 'crown', 'bandana', 'helmet'],
    accessoryColor: ['3A2A3A'], ages: [['young', 5], ['adult', 4], ['elder', 0.6]], blush: 0.35,
    roles: [['hunter', 4], ['mage', 3], ['noble', 2], ['cleric', 2], ['rogue', 1.5], ['guard', 1.5], ['merchant', 1], ['peasant', 1]],
    expressions: [['neutral', 8], ['happy', 1], ['sad', 0.4], ['angry', 0.3]],
  },
  fairy: {
    skin: [['F6D2BC', 3], ['F3E6DC', 3], ['EDB998', 1.5], ['B9A6D6', 1.5], ['7C9CC9', 1], ['8FB36A', 0.8], ['C98E6B', 0.8]],
    height: [['short', 9], ['medium', 1]], width: [['narrow', 8], ['medium', 2]],
    breasts: 0.6, hair: [['pigtails', 3], ['ponytail', 2], ['bob', 2], ['bun', 2], ['short', 2], ['long', 2], ['curly', 1.5], ['spiky', 1]],
    hairColor: [['D84A8A', 3], ['4A7BD8', 2], ['5FBF7A', 2], ['8E44AD', 2], ['EEE0B8', 2], ['C9A15A', 1.5], ['E8E8EE', 1], ['D63A2F', 0.8]],
    eyes: [['round', 4], ['anime', 4], ['serene', 1], ['happy', 1.5]],
    eyeColor: ['8E44AD', '2BB5B0', '3F6FB5', '4E8F4F', 'D84A8A'],
    brows: [['thin', 4], ['arched', 2], ['short', 2]],
    mouths: [['smile', 4], ['small', 4], ['open', 1]],
    fixed: ['elfEars', 'fairyWings'], optional: [],
    headwearOk: ['none', 'bandana', 'wizardHat', 'crown'],
    accessoryColor: ['A8E6FF', 'FFB6E1', 'C9F5A8', 'FFE8A0', 'D8C2FF'], ages: [['young', 6], ['adult', 4]], blush: 0.85,
    roles: [['mage', 3], ['merchant', 2], ['noble', 1.5], ['cleric', 2], ['rogue', 1.5], ['hunter', 1.5], ['peasant', 2]],
    expressions: [['happy', 4], ['neutral', 5], ['surprised', 1], ['laughing', 1]],
  },
  orc: {
    skin: [['6E9A4A', 4], ['5E8C4A', 3], ['8FB36A', 1.5], ['4F7A3C', 2], ['7B8F55', 1.5], ['A5A9AE', 1]],
    height: [['tall', 6], ['medium', 3.5], ['short', 0.5]], width: [['wide', 7], ['medium', 3]],
    breasts: 0.15, hair: [['mohawk', 3], ['bald', 3], ['short', 2], ['spiky', 2], ['braid', 1.5], ['long', 1.5], ['ponytail', 1.5], ['curly', 0.5]],
    hairColor: [['2B1E1A', 5], ['3B3B4A', 2], ['5A3A22', 2], ['B5482A', 1], ['E8E8EE', 0.7], ['D63A2F', 0.5]],
    eyes: [['neutral', 4], ['simple', 3], ['dot', 2], ['feline', 1]],
    eyeColor: ['C0392B', 'B58A2A', '333333', '4E8F4F', 'C0392B', '7A5230'],
    brows: [['thick', 6], ['straight', 3], ['short', 1]],
    mouths: [['tusks', 6], ['fangs', 2], ['line', 1], ['open', 1]],
    fixed: [], optional: [],
    headwearOk: ['none', 'helmet', 'vikingHelmet', 'bandana', 'hood'],
    accessoryColor: ['3A2A3A'], ages: [['young', 4], ['adult', 5], ['elder', 1.5]], blush: 0.0,
    roles: [['barbarian', 5], ['guard', 3], ['peasant', 2], ['merchant', 1], ['caçador', 1.5], ['rogue', 1], ['cleric', 0.5]],
    expressions: [['neutral', 5], ['angry', 4], ['laughing', 0.7], ['happy', 0.4]],
  },
  feline: {
    skin: [['F6D2BC', 3], ['EDB998', 3], ['C98E6B', 3], ['8D5A3E', 2], ['F3E6DC', 1.5], ['A5A9AE', 0.8]],
    height: [['short', 2], ['medium', 6], ['tall', 2]], width: [['narrow', 6], ['medium', 4]],
    breasts: 0.5, hair: [['short', 4], ['spiky', 2], ['bob', 2], ['ponytail', 2], ['long', 1.5], ['curly', 1.5], ['pigtails', 1], ['bun', 0.5]],
    hairColor: [['E89A3C', 4], ['2B1E1A', 3], ['E8E8EE', 2], ['5A3A22', 2], ['C9A15A', 2], ['8C8C94', 2], ['B5482A', 1]],
    eyes: [['feline', 6], ['almond', 2], ['round', 1.5], ['anime', 1]],
    eyeColor: ['B58A2A', '4E8F4F', '2BB5B0', '3F6FB5', 'B58A2A'],
    brows: [['thin', 3], ['straight', 2], ['short', 2], ['arched', 1]],
    mouths: [['cat', 5], ['small', 2], ['fangs', 1.5], ['smile', 1.5]],
    fixed: ['catEars', 'catTail'], optional: [],
    headwearOk: ['none', 'bandana'],
    accessoryColor: ['3A2A3A'], ages: [['young', 5], ['adult', 4], ['elder', 1]], blush: 0.5,
    roles: [['rogue', 4], ['merchant', 2.5], ['hunter', 2.5], ['peasant', 1.5], ['guard', 1], ['mage', 1], ['noble', 0.8], ['cleric', 0.6]],
    expressions: [['neutral', 6], ['happy', 2], ['surprised', 0.7], ['angry', 0.4]],
  },
  dwarf: {
    skin: [['EDB998', 4], ['C98E6B', 3], ['F6D2BC', 3], ['8D5A3E', 1.5], ['F3E6DC', 1], ['5A3A2A', 0.6]],
    height: [['short', 10]], width: [['wide', 7], ['medium', 3]],
    breasts: 0.3, hair: [['short', 3], ['braid', 3], ['long', 2], ['spiky', 2], ['ponytail', 1.5], ['bald', 1.5], ['curly', 1.5], ['bun', 0.5]],
    hairColor: [['B5482A', 4], ['5A3A22', 4], ['2B1E1A', 3], ['C9A15A', 2], ['D63A2F', 1], ['E8E8EE', 0.8]],
    eyes: [['simple', 4], ['neutral', 3], ['dot', 2], ['round', 1]],
    eyeColor: ['7A5230', '3F6FB5', '4E8F4F', '333333', '7A5230'],
    brows: [['thick', 7], ['straight', 2]],
    mouths: [['small', 3], ['line', 3], ['smile', 2], ['open', 1]],
    fixed: [], optional: [],   // a barba é decidida pelo gênero (ver gerar)
    headwearOk: ['none', 'helmet', 'vikingHelmet', 'bandana', 'hood', 'hunterHat'],
    accessoryColor: ['3A2A3A'], ages: [['young', 3], ['adult', 5], ['elder', 2.5]], blush: 0.7,
    roles: [['guard', 4], ['merchant', 3], ['peasant', 3], ['barbarian', 1.5], ['cleric', 1], ['hunter', 1], ['noble', 0.8], ['mage', 0.5]],
    expressions: [['neutral', 6], ['happy', 2], ['angry', 1], ['laughing', 1]],
  },
  demon: {
    skin: [['C85A54', 4], ['B5463F', 2.5], ['8B3A3A', 2], ['7A2E4A', 1], ['5A3A2A', 1], ['A5A9AE', 0.8], ['B9A6D6', 0.6]],
    height: [['medium', 5], ['tall', 5]], width: [['medium', 5], ['narrow', 2.5], ['wide', 2.5]],
    breasts: 0.5, hair: [['long', 3], ['short', 2], ['spiky', 2.5], ['mohawk', 1], ['braid', 1.5], ['bob', 1.5], ['ponytail', 1.5], ['bald', 1]],
    hairColor: [['2B1E1A', 4], ['E8E8EE', 2.5], ['D63A2F', 2], ['8E44AD', 1.5], ['3B3B4A', 2], ['EEE0B8', 0.7]],
    eyes: [['feline', 5], ['almond', 2], ['neutral', 2], ['serene', 1]],
    eyeColor: ['C9A227', 'C0392B', '8E44AD', '2BB5B0', 'C9A227'],
    brows: [['straight', 3], ['arched', 3], ['thick', 2], ['thin', 1]],
    mouths: [['fangs', 4], ['tusks', 2], ['smile', 2], ['line', 1.5]],
    fixed: [], optional: [['dragonTail', 0.7], ['batWings', 0.45]],   // os chifres são sorteados abaixo
    headwearOk: ['none', 'bandana'],
    accessoryColor: ['2B1E2A', '5A3A2A', 'E8E2D0', '7A1A1F', '3B3B4A'], ages: [['young', 3], ['adult', 5], ['elder', 1.5]], blush: 0.05,
    roles: [['noble', 3], ['rogue', 2.5], ['mage', 2.5], ['guard', 1.5], ['merchant', 2], ['barbarian', 1.5], ['cleric', 0.5]],
    expressions: [['neutral', 6], ['angry', 2], ['laughing', 1.5], ['happy', 0.5]],
  },
};

/** Raça: aceita os ids novos e os antigos em português (com ou sem acento). */
function raceKey(race) {
  return legacyValue('race', stripAccents(race));
}

// ======================================================================================
// Papéis: escolhem o conjunto de roupa, as cores e os complementos
// ======================================================================================
/**
 * @typedef {object} RoleTable
 * @property {Array} outfits [conjunto, peso]; 'vestido' só vale para corpos com seios
 * @property {string[][]} colors pares [P, Q] para o conjunto
 * @property {Array} headwear [chapéu, peso]
 * @property {Array} accessories [acessório, chance]
 * @property {string[]} [hair] estilos preferidos (se vazio, o da raça)
 * @property {string} [gloves]
 */
/** @type {Record<string, RoleTable>} */
const ROLES = {
  guard: {
    outfits: [['knight', 1]],
    colors: [['B9C1CA', '2F4F8F'], ['B9C1CA', 'A8282C'], ['8C9096', '1F6F6A'], ['7D8691', 'C9A227'], ['B9C1CA', '3F6F3A']],
    headwear: [['helmet', 6], ['none', 4]], accessories: [['cape', 0.2]], hair: ['short', 'bald', 'spiky', 'ponytail', 'bob'],
  },
  peasant: {
    outfits: [['peasant', 5], ['dress', 2]],
    colors: [['6B8E23', '6B4423'], ['8A6A4A', '4A3B33'], ['B08A5A', '6B4423'], ['7A8F5A', '5A3A22'], ['A8805A', '4A3B33'], ['9A6B4A', '3A2E28'], ['8C8C6A', '6B4423']],
    headwear: [['none', 7], ['bandana', 3]], accessories: [],
  },
  mage: {
    outfits: [['mage', 1]],
    colors: [['5B3A8E', 'C9A227'], ['2F4F8F', 'E8E2D0'], ['7A1A1F', 'C9A227'], ['1F6F6A', 'C9A227'], ['2B2B33', '7A3E8E'], ['3B3B6A', 'B9C1CA']],
    headwear: [['wizardHat', 7], ['hood', 1.5], ['none', 1.5]], accessories: [['beard', 0.35]],
  },
  merchant: {
    outfits: [['adventurer', 3], ['peasant', 1.5], ['noble', 0.6], ['dress', 1.5]],
    colors: [['C9A227', '6B4423'], ['1F6F6A', 'C9A227'], ['A8282C', 'E8E2D0'], ['7A3E8E', 'C9A227'], ['2F4F8F', 'C9A227'], ['B8641F', '4A3B33']],
    headwear: [['none', 5], ['bandana', 3], ['hunterHat', 2]], accessories: [],
  },
  noble: {
    outfits: [['noble', 3], ['dress', 2.5]],
    colors: [['7A1A1F', 'C9A227'], ['2F4F8F', 'C9A227'], ['5B3A8E', 'E8E2D0'], ['1F6F6A', 'C9A227'], ['2B2B33', 'C9A227'], ['C0507A', 'EFE9DC']],
    headwear: [['none', 8], ['crown', 2]], accessories: [],
  },
  rogue: {
    outfits: [['rogue', 1]],
    colors: [['2B2B33', 'A8282C'], ['3B3B4A', '2F4F8F'], ['4A3B33', 'C9A227'], ['1E1E24', '1F6F6A'], ['3A2E28', '7A3E8E']],
    headwear: [['hood', 4.5], ['bandana', 1.5], ['none', 4]], accessories: [['cape', 0.35]],
  },
  cleric: {
    outfits: [['cleric', 1]],
    colors: [['EFE9DC', 'C9A227'], ['EFE9DC', '2F4F8F'], ['E8E2D0', 'A8282C'], ['B9C1CA', 'C9A227'], ['EFE9DC', '3F6F3A']],
    headwear: [['none', 8.5], ['hood', 1.5]], accessories: [],
  },
  hunter: {
    outfits: [['hunter', 1]],
    colors: [['3F6F3A', '6B4A2E'], ['5A6B3A', '4A3B33'], ['6B4A2E', '3F6F3A'], ['4A5A3A', '8B5A2B'], ['5E5A3A', '7A3E2E']],
    headwear: [['hunterHat', 5], ['hood', 2], ['none', 3]], accessories: [],
  },
  barbarian: {
    outfits: [['barbarian', 1]],
    colors: [['6B4423', '8A6A4A'], ['5A3A22', 'A5A9AE'], ['8A6A4A', '4A3B33'], ['4A3B33', 'C85A54'], ['7A5A3A', '3A2E28']],
    headwear: [['none', 7], ['vikingHelmet', 3]], accessories: [],
  },
};
export const NPC_ROLES = Object.keys(ROLES);
export const NPC_RACES = Object.keys(RACE_TABLES);

/** Papel: aceita os ids novos e os antigos em português (com ou sem acento; 'camponesa' = 'campones'). */
function roleKey(role) {
  const k = stripAccents(role);
  return legacyValue('role', k === 'camponesa' ? 'campones' : k);
}

// ======================================================================================
// Geração
// ======================================================================================
const NPC_NAMES = {
  human: [['Al', 'Be', 'Ca', 'Da', 'El', 'Fi', 'Ga', 'Ha', 'Jo', 'Ly', 'Ma', 'Ni', 'Ro', 'Sa', 'Te', 'Vi'], ['ra', 'len', 'mir', 'do', 'ric', 'na', 'ton', 'ria', 'bert', 'sa', 'dre', 'lia'], ['n', 'a', 'o', 'is', 'e', 'th', 'y']],
  elf: [['Ae', 'Eli', 'Fae', 'Gal', 'Ily', 'Lor', 'Nae', 'Sil', 'Thra', 'Vael'], ['ri', 'ndor', 'la', 'ven', 'thi', 'seth', 'nor'], ['el', 'iel', 'wen', 'ar', 'ion', 'ae']],
  fairy: [['Bri', 'Cli', 'Fli', 'Lu', 'Mi', 'Pip', 'Tin', 'Wi', 'Zi'], ['ni', 'bel', 'ki', 'ra', 'ddy', 'lly'], ['a', 'y', 'ie', 'ette', 'i']],
  orc: [['Gru', 'Mog', 'Ur', 'Zug', 'Bol', 'Thok', 'Dro', 'Krag'], ['k', 'gash', 'zog', 'mak', 'th'], ['', 'a', 'ul', 'uk', 'ar']],
  feline: [['Mi', 'Ra', 'Su', 'Ta', 'Ki', 'Nya', 'Za', 'Mau'], ['sha', 'ri', 'ni', 'ka', 'mi', 'zu'], ['', 'a', 'ra', 'ni', 'li']],
  dwarf: [['Bor', 'Dur', 'Gim', 'Thor', 'Bal', 'Dwa', 'Kaz', 'Nor'], ['in', 'gar', 'dak', 'ri', 'li', 'bur'], ['', 'a', 'in', 'ak', 'li', 'dra']],
  demon: [['Az', 'Bal', 'Mal', 'Vor', 'Zar', 'Lil', 'Mor', 'Xal'], ['ra', 'za', 'gor', 'thi', 'ka', 'mon'], ['', 'th', 'ax', 'ia', 'eth', 'ok']],
};
function generateName(s, race) {
  const [a, b, c] = NPC_NAMES[race] || NPC_NAMES.human;
  return s.pick(a) + s.pick(b) + s.pick(c);
}

/** Aplica uma preferência sem deixar a lista vazia. */
const prefer = (list, ok) => { const f = list.filter(([v]) => ok.includes(v)); return f.length ? f : list; };

// ======================================================================================
// Óculos e brincos: sorteados à parte (sorteador próprio, derivado da semente), para que o resto do NPC
// continue idêntico ao de antes. Os pesos dependem da raça, do papel e da idade.
// ======================================================================================
const GLASSES_BY_ROLE = { mage: 0.22, cleric: 0.1, merchant: 0.1, noble: 0.09, hunter: 0.03, rogue: 0.06, guard: 0.02, peasant: 0.03, barbarian: 0.0 };
const GLASSES_BY_RACE = { human: 1, elf: 0.8, fairy: 0.6, orc: 0.3, feline: 0.7, dwarf: 1.1, demon: 0.7 };
const EARRINGS_BY_RACE = { human: 0.14, elf: 0.3, fairy: 0.35, orc: 0.3, feline: 0.2, dwarf: 0.2, demon: 0.25 };
const EARRINGS_BY_ROLE = { rogue: 1.8, noble: 1.5, barbarian: 1.5, merchant: 1.2, guard: 0.5, cleric: 0.6, peasant: 0.7, mage: 1, hunter: 0.9 };
/** Escolhe óculos, brincos e as cores deles para o NPC (campos novos; padrão 'none'). */
function faceWear(seed, { race, role, age, female, accessoryColor, headwear }) {
  const s = seededPicker(`${seed}:oculos-brincos`);
  const out = {};
  // óculos: elmo e capuz os escondem (nem sorteia); os de sol e o tapa-olho são para ladinos, guardas, bárbaros e orcs
  const glassesChance = (GLASSES_BY_ROLE[role] ?? 0.05) * (GLASSES_BY_RACE[race] ?? 1) * (age === 'elder' ? 2 : age === 'young' ? 0.7 : 1);
  const hides = headwear === 'helmet' || headwear === 'hood';
  const rough = ['rogue', 'guard', 'barbarian'].includes(role) || race === 'orc';
  const pickGlasses = s.weighted(rough
    ? [['eyepatch', 3], ['sun', 2], ['monocle', 0.4], ['round', 0.6], ['square', 0.6]]
    : role === 'mage' || age === 'elder' ? [['round', 3], ['halfMoon', 3], ['monocle', 1.5], ['square', 1], ['sun', 0.2]]
      : role === 'noble' || role === 'merchant' ? [['monocle', 2], ['halfMoon', 2], ['round', 2], ['square', 1.5], ['sun', 0.6]]
        : [['round', 2], ['square', 2], ['halfMoon', 1.5], ['sun', 1], ['monocle', 0.5], ['eyepatch', 0.4]]);
  if (s.chance(glassesChance) && !hides && (OPTIONS.glasses.some(([id]) => id === pickGlasses))) {
    out.glasses = pickGlasses;
    out.glassesColor = s.pick(pickGlasses === 'eyepatch' || pickGlasses === 'sun' ? ['2B2B33', '1E1E24', '3A2A3A', '4A3B33'] : ['2B2B33', '3A2A3A', '6B4423', 'C9A227', 'B9C1CA', '7A1A1F']);
  }
  // brincos: mais em elfos, fadas e orcs (argolas), ladinos, nobres e bárbaros; fileira de argolas só em orelha pontuda
  const earringChance = (EARRINGS_BY_RACE[race] ?? 0.15) * (EARRINGS_BY_ROLE[role] ?? 1) * (female ? 1.4 : 1) * (age === 'elder' ? 0.6 : 1) * 0.6;
  const pointy = race === 'elf' || race === 'fairy';
  const pickEarrings = s.weighted(pointy ? [['hoop', 2], ['stud', 2], ['drop', 3], ['many', 3]]
    : race === 'orc' || role === 'barbarian' ? [['hoop', 5], ['stud', 2], ['drop', 1]]
      : female ? [['hoop', 3], ['stud', 3], ['drop', 3]] : [['stud', 4], ['hoop', 3], ['drop', 1]]);
  if (s.chance(earringChance)) {
    out.earrings = pickEarrings;
    const gold = ['C9A227', 'C9A227', 'B9C1CA', 'B87333', 'EFE9DC'];
    out.earringsColor = race === 'fairy' ? accessoryColor : s.pick(gold);
  }
  return out;
}

/**
 * Gera uma configuração de NPC coerente com a raça (e o papel). Mesma raça + semente + opções → mesma configuração.
 * @param {string} [race] 'human' | 'elf' | 'fairy' | 'orc' | 'feline' | 'dwarf' | 'demon' (se omitida, é sorteada; os ids antigos em português também valem)
 * @param {number | string} [seed] semente do sorteio (se omitida, aleatória)
 * @param {{ role?: string, age?: 'young' | 'adult' | 'elder', gender?: 'female' | 'male', expression?: string, faceWear?: boolean, detail?: 'basic' | 'detailed' }} [options]
 *   role: 'guard' | 'peasant' | 'mage' | 'merchant' | 'noble' | 'rogue' | 'cleric' | 'hunter' | 'barbarian' (os ids antigos também valem);
 *   age e gender forçam o valor (gender 'female' = corpo com seios); expression força a expressão inicial;
 *   detail: 'detailed' troca as peças que têm versão intermediária (parts/detail.js) por ela e dá às vezes pontas ou mecha
 *   de outra cor ao cabelo; o resto do NPC é o mesmo da semente (padrão 'basic'). Peças exclusivas do jogador nunca saem;
 *   faceWear: true acrescenta, de vez em quando e de forma coerente com a raça, o papel e a idade, óculos e brincos
 *   (campos glasses/earrings e cores). Desligado por padrão: as sementes já usadas continuam dando o mesmo NPC.
 * @returns {Record<string, any>} configuração completa, aceita por createCharacter()
 */
export function randomNpc(race, seed = Math.floor(Math.random() * 4294967296), options = {}) {
  const s = seededPicker(`${seed}`);
  const k = race ? raceKey(race) : s.pick(NPC_RACES);
  const T = RACE_TABLES[k];
  if (!T) throw new Error(`randomNpc: raça desconhecida "${race}" (use ${NPC_RACES.join(', ')})`);

  // papel (sempre sorteia, para a sequência não depender de ter sido informado)
  const drawnRole = s.weighted(T.roles.map(([p, w]) => [roleKey(p), w]));
  let role = drawnRole;
  if (options.role) {
    role = roleKey(options.role);
    if (!ROLES[role]) throw new Error(`randomNpc: papel desconhecido "${options.role}" (use ${NPC_ROLES.join(', ')})`);
  }
  const P = ROLES[role];

  // corpo
  const female = options.gender ? options.gender === 'female' || options.gender === 'feminino' : s.chance(T.breasts);
  const age = options.age ? legacyValue('age', options.age) : s.weighted(T.ages);
  const old = age === 'elder', young = age === 'young';
  const height = s.weighted(T.height), width = s.weighted(T.width);
  const skin = s.weighted(T.skin);

  // cabelo: o papel pode preferir estilos curtos (elmo, guarda); mulheres ganham estilos mais compridos
  // peças sorteáveis registradas pelo jogo (random) entram nas listas da raça com o peso delas
  const extra = (slot) => extraRandomParts(slot, k).map((p) => [p.id, p.weight]);
  let hairChoices = [...T.hair, ...extra('hair')];
  if (P.hair) hairChoices = prefer(hairChoices, P.hair);
  if (female) hairChoices = hairChoices.filter(([c]) => c !== 'mohawk' || T === RACE_TABLES.orc).map(([c, w]) => [c, ['long', 'braid', 'ponytail', 'bun', 'pigtails', 'bob'].includes(c) ? w * 1.6 : c === 'bald' ? w * 0.2 : w]);
  else hairChoices = hairChoices.map(([c, w]) => [c, ['pigtails', 'bun'].includes(c) ? w * 0.2 : w]);
  let hair = s.weighted(hairChoices);
  let hairColor = s.weighted(T.hairColor);
  if (old) {   // cabelos brancos, às vezes só grisalhos; idosos ficam carecas mais vezes
    hairColor = s.pick(GRAY_HAIR);
    if (s.chance(0.3) && T.hair.some(([c]) => c === 'bald' || c === 'short')) hair = s.chance(0.5) ? 'bald' : 'short';
  } else if (!young && s.chance(0.1)) hairColor = s.pick(GRAY_HAIR);   // fios prateados precoces

  // chapéu (respeita a anatomia: chifres e orelhas de gato não cabem sob chapéus)
  const extraHeadwear = extra('headwear');
  let headwear = s.weighted([...P.headwear, ...extraHeadwear]);
  if (!T.headwearOk.includes(headwear) && !extraHeadwear.some(([id]) => id === headwear)) headwear = T.headwearOk.includes('bandana') && headwear !== 'none' && s.chance(0.4) ? 'bandana' : 'none';

  // conjunto e cores
  const outfitId = s.weighted(P.outfits.filter(([c]) => c !== 'dress' || female));
  const [cP, cQ] = s.pick(P.colors);
  const outfitFields = outfit(outfitId, cP, cQ);
  const acc = new Set(T.fixed);
  if (outfitFields._cape) acc.add(outfitFields._cape === true ? 'cape' : outfitFields._cape);
  if (outfitFields._quiver) acc.add('quiver');
  delete outfitFields._cape; delete outfitFields._quiver;
  for (const [a, p] of T.optional) if (s.chance(p)) acc.add(a);
  for (const [a, p] of P.accessories) if (s.chance(p)) acc.add(a);
  if (k === 'demon') acc.add(s.chance(0.3) ? 'ramHorns' : 'horns');
  for (const slot of ['headAccessory', 'wings', 'tail']) for (const p of extraRandomParts(slot, k)) if (s.chance(p.chance)) acc.add(p.id);

  // barba: anões homens quase sempre; humanos/demônios/orcs às vezes (mais em idosos); nunca em mulheres, fadas e felinos
  const beardOk = !female && k !== 'fairy' && k !== 'feline';
  const beardChance = k === 'dwarf' ? 0.9 : k === 'elf' ? 0 : k === 'orc' ? (old ? 0.4 : 0.05) : old ? 0.4 : young ? 0.1 : 0.22;
  if (beardOk && s.chance(beardChance)) acc.add('beard');
  if (!beardOk) acc.delete('beard');

  // rosto
  const smiles = ['smile', 'small', 'open'];
  let mouth = s.weighted([...T.mouths, ...extra('mouth')]);
  let brows = s.weighted([...T.brows, ...extra('eyebrows')]);
  let expression = s.weighted(T.expressions);
  if (old) { if (['open', 'smile'].includes(mouth) && s.chance(0.5)) mouth = s.pick(['line', 'small']); if (T.brows.some(([c]) => c === 'thick') && s.chance(0.5)) brows = 'thick'; }
  if (young && smiles.includes(mouth) && s.chance(0.3)) expression = 'happy';
  if (options.expression) expression = legacyValue('expression', options.expression);
  const eyes = s.weighted([...T.eyes, ...extra('eyes')]), eyeColor = s.pick(T.eyeColor);
  const blush = !old && s.chance(T.blush);
  const accessoryColor = s.pick(T.accessoryColor);
  const bust = s.pick(OPTIONS.busts)[0];

  // alturas: papéis de guarda tendem a ser mais altos; mercador/mago idosos mais baixos (sutil)
  let alt = height;
  if (role === 'guard' && alt === 'short' && k !== 'dwarf' && k !== 'fairy' && s.chance(0.6)) alt = 'medium';

  const npc = {
    ...DEFAULT_CONFIG,
    name: generateName(s, k), race: k, role, age,
    height: alt, width, breasts: female, bust, skin,
    hair, hairColor, expression, eyes, eyeColor, brows, mouth, blush, accessoryColor,
    ...outfitFields,
    headwear, headwearColor1: outfitFields.headwearColor1, headwearColor2: outfitFields.headwearColor2,
    accessories: [...acc],
    ...(options.faceWear ? faceWear(seed, { race: k, role, age, female, accessoryColor, headwear }) : {}),
  };
  if (options.detail !== undefined && !['basic', 'detailed'].includes(options.detail)) throw new Error(`randomNpc: detail desconhecido "${options.detail}" (use basic ou detailed)`);
  return options.detail === 'detailed' ? detailedNpc(npc, seed) : npc;
}

const mixHex = (a, b, t) => [0, 2, 4].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
/**
 * O mesmo NPC com as peças de nível 'detailed'. Usa um sorteio próprio: nada do NPC básico da semente muda.
 * @param {Record<string, any>} npc
 * @param {number | string} seed
 */
function detailedNpc(npc, seed) {
  const s = seededPicker(`${seed}:detalhe`), c = { ...npc };
  // o conjunto só troca as peças que ele define; o chapéu sorteado e as cores ficam
  const set = OUTFITS[outfitAtTier(npc.outfit, 'detailed')];
  if (set.tier === 'detailed') { c.outfit = outfitAtTier(npc.outfit, 'detailed'); for (const k of ['top', 'bottom', 'shoes', 'gloves']) c[k] = set[k][0]; }
  for (const slot of ['hair', 'headwear']) c[SLOTS[slot].key] = partAtTier(slot, c[SLOTS[slot].key], 'detailed');
  c.accessories = npc.accessories.map((a) => partAtTier(accessorySlot(a), a, 'detailed'));
  const tips = s.chance(0.45), streak = s.chance(0.08);
  if (c.hair !== npc.hair) {   // só os cabelos em camadas mostram bem o degradê
    if (tips) c.hairColor2 = mixHex(npc.hairColor, 'E8A860', 0.4);
    if (streak && npc.age === 'young') c.streakColor = mixHex(npc.hairColor, 'F4EAD8', 0.55);
  }
  return c;
}

/**
 * Gera uma multidão variada (mesma semente → mesma multidão).
 * @param {number} n quantidade
 * @param {number | string} [seed]
 * @param {{ races?: string[], roles?: string[], raceWeights?: Record<string, number>, faceWear?: boolean, detail?: 'basic' | 'detailed' }} [options]
 *   races: raças permitidas (padrão: todas; humanos entram com peso maior); roles: papéis permitidos (padrão: o mais comum de cada raça);
 *   detail: 'detailed' usa as peças intermediárias (ver randomNpc).
 * @returns {Record<string, any>[]} lista de configurações
 */
export function crowd(n, seed = Math.floor(Math.random() * 4294967296), { races, roles, raceWeights, faceWear, detail } = {}) {
  const s = seededPicker(`multidao:${seed}`);
  const list = (races && races.length ? races : NPC_RACES).map(raceKey);
  for (const r of list) if (!RACE_TABLES[r]) throw new Error(`crowd: raça desconhecida "${r}"`);
  const weights = list.map((r) => [r, raceWeights?.[r] ?? (r === 'human' ? 3 : 1)]);
  const out = [];
  for (let i = 0; i < n; i++) {
    const race = s.weighted(weights);
    const sub = Math.floor(s.r() * 4294967296);
    out.push(randomNpc(race, sub, { role: roles && roles.length ? s.pick(roles) : undefined, faceWear, detail }));
  }
  return out;
}
