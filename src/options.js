// options.js — opções do criador, paletas, conjuntos de roupa, raças, padrão, normalize() e medidas do corpo.
// A configuração do personagem é um objeto simples (salve como JSON); normalize() abre configs antigas.

import { WEAPON_DEFAULTS, normalizeWeapons } from './weapons/registry.js';
import { fromLegacy } from './legacyConfig.js';
import { partOptions, randomOptions, extraRandomParts } from './parts/store.js';
import { normalizeParts } from './parts/registry.js';
import { SCAR_OPTIONS, FACE_PAINT_OPTIONS } from './face.js';
import './parts/builtin.js';   // registra as peças do pacote

// ======================================================================================
// OPÇÕES
// ======================================================================================
// As listas de peças (cabelos, olhos, bocas, roupas, chapéus, acessórios…) são lidas do registro de
// peças a cada acesso (parts/registry.js): uma peça registrada por um jogo aparece aqui (e no criador).
export const OPTIONS = {
  /** @returns {Array<[string, string]>} */ get hair() { return partOptions('hair'); },
  /** @returns {Array<[string, string]>} */ get expressions() { return partOptions('expression'); },
  /** @returns {Array<[string, string]>} */ get eyes() { return partOptions('eyes'); },
  /** @returns {Array<[string, string]>} */ get brows() { return partOptions('eyebrows'); },
  /** @returns {Array<[string, string]>} */ get mouths() { return partOptions('mouth'); },
  /** @returns {Array<[string, string]>} */ get tops() { return partOptions('top'); },
  /** @returns {Array<[string, string]>} */ get bottoms() { return partOptions('bottom'); },
  /** @returns {Array<[string, string]>} */ get shoes() { return partOptions('shoes'); },
  /** @returns {Array<[string, string]>} */ get gloves() { return partOptions('gloves'); },
  /** @returns {Array<[string, string]>} */ get headwear() { return partOptions('headwear'); },
  /** @returns {Array<[string, string]>} */ get glasses() { return partOptions('glasses'); },
  /** @returns {Array<[string, string]>} */ get earrings() { return partOptions('earrings'); },
  /** @returns {Array<[string, string]>} acessórios de todos os encaixes (cabeça, asas, rabo, capa, corpo) */
  get accessories() { return partOptions('accessories'); },
  /** @returns {Array<[string, string]>} cabeças de animais */ get animalHeads() { return partOptions('animalHead'); },
  /** @returns {Array<[string, string]>} */ get scars() { return /** @type {any} */ (SCAR_OPTIONS); },
  /** @returns {Array<[string, string]>} */ get facePaints() { return /** @type {any} */ (FACE_PAINT_OPTIONS); },
  outfits: [['adventurer', 'Aventureira'], ['peasant', 'Camponês'], ['knight', 'Cavaleiro'], ['mage', 'Mago'],
    ['rogue', 'Ladino'], ['dress', 'Vestido'], ['barbarian', 'Bárbaro'], ['cleric', 'Clérigo'], ['noble', 'Nobre'], ['hunter', 'Caçador'], ['gothic', 'Gótica'],
    ['adventurerDetailed', 'Aventureira detalhada'], ['mageDetailed', 'Mago detalhado'], ['adventurerPlayer', 'Aventureira completa'], ['magePlayer', 'Mago completo'],
    // mundo moderno
    ['street', 'Urbano'], ['biker', 'Motoqueiro'], ['office', 'Executivo'], ['soldier', 'Soldado'], ['scientist', 'Cientista'], ['student', 'Estudante'], ['athlete', 'Esportista'], ['builder', 'Construção'],
    // roupas íntimas
    ['underwearBasic', 'Íntima básica'], ['underwearSport', 'Íntima esportiva'], ['underwearLace', 'Íntima de renda'], ['nightwear', 'Camisola']],
  heights: [['short', 'Baixa'], ['medium', 'Média'], ['tall', 'Alta']],
  widths: [['narrow', 'Estreita'], ['medium', 'Média'], ['wide', 'Larga']],
  busts: [['small', 'Pequeno'], ['medium', 'Médio'], ['large', 'Grande']],
};

export const PALETTES = {
  skin: ['F6D2BC', 'EDB998', 'C98E6B', '8D5A3E', '5A3A2A', 'F3E6DC', '8FB36A', '5E8C4A', 'C85A54', '7C9CC9', 'B9A6D6', 'A5A9AE'],
  hair: ['B5482A', '2B1E1A', '5A3A22', 'C9A15A', 'EEE0B8', 'E8E8EE', '3B3B4A', 'D84A8A', '4A7BD8', '5FBF7A', '8E44AD', 'D63A2F'],
  eyes: ['4E8F4F', '3F6FB5', '7A5230', 'B58A2A', 'C0392B', '8E44AD', '2BB5B0', '333333'],
  clothes: ['3F7D3A', 'A8282C', '2F4F8F', '6B4423', 'E8E2D0', '2B2B33', '7A3E8E', 'C9A227', 'B9C1CA', '1F6F6A', '8B5A2B', '4A3B33'],
};

// Conjuntos prontos: preenchem todas as partes da roupa de uma vez (P/Q = cores 1 e 2 do conjunto).
// tier / upgradeOf: como nas peças (parts/detail.js): 'detailed' = NPC intermediário, 'player' = exclusivo do jogador.
export const OUTFITS = {
  adventurer: { P: '3F7D3A', Q: 'A8282C', top: ['tunic', 'P', 'Q'], bottom: ['shortSkirt', 'P', '4A3B33'], shoes: ['boots', '8B5A2B'], gloves: ['bracers', '8B5A2B'], headwear: ['none'], cape: true },
  peasant:   { P: '6B8E23', Q: '6B4423', top: ['shirt', 'P', 'Q'], bottom: ['pants', 'Q', 'Q'], shoes: ['shoes', '3A2E28'], gloves: ['none'], headwear: ['none'] },
  knight:  { P: 'B9C1CA', Q: '2F4F8F', top: ['armor', 'P', 'Q'], bottom: ['armor', 'P', '8C9096'], shoes: ['metalBoots', '7D8691'], gloves: ['metal', 'B9C1CA'], headwear: ['helmet', 'B9C1CA', 'A8282C'] },
  mage:       { P: '5B3A8E', Q: 'C9A227', top: ['robe', 'P', 'Q'], bottom: ['longSkirt', 'P', 'Q'], shoes: ['shoes', '3A2E28'], gloves: ['none'], headwear: ['wizardHat', 'P', 'Q'] },
  rogue:     { P: '2B2B33', Q: 'A8282C', top: ['doublet', 'P', 'Q'], bottom: ['pants', '1E1E24', '1E1E24'], shoes: ['tallBoots', '5A3618'], gloves: ['bracers', '8B5A2B'], headwear: ['none'] },
  dress:    { P: 'C0507A', Q: 'EFE9DC', top: ['corset', 'P', 'Q'], bottom: ['longSkirt', 'P', 'Q'], shoes: ['shoes', 'Q'], gloves: ['none'], headwear: ['none'] },
  barbarian:    { P: '6B4423', Q: '8A6A4A', top: ['furs', 'P', 'Q'], bottom: ['loincloth', 'P', 'P'], shoes: ['furBoots', 'Q'], gloves: ['bracers', 'Q'], headwear: ['none'] },
  cleric:    { P: 'EFE9DC', Q: 'C9A227', top: ['tabard', 'P', 'Q'], bottom: ['longSkirt', 'P', 'Q'], shoes: ['shoes', '8B5A2B'], gloves: ['none'], headwear: ['none'] },
  noble:      { P: '7A1A1F', Q: 'C9A227', top: ['noble', 'P', 'Q'], bottom: ['pants', 'Q', 'Q'], shoes: ['tallBoots', '2A2422'], gloves: ['none'], headwear: ['none'] },
  hunter:    { P: '3F6F3A', Q: '6B4A2E', top: ['mantle', 'P', 'Q'], bottom: ['pants', 'Q', 'Q'], shoes: ['boots', '8B5A2B'], gloves: ['bracers', '8B5A2B'], headwear: ['hunterHat', 'P', 'C0392B'], quiver: true },
  gothic:     { P: '47474E', Q: 'B9B9C0', top: ['gothic', 'P', 'Q'], bottom: ['ruffledSkirt', '3E3E45', '56565E'], shoes: ['heels', '222226'], gloves: ['leather', 'ECECEF'], headwear: ['none'], tier: 'player' },
  adventurerDetailed: { P: '3F7D3A', Q: 'A8282C', top: ['tunicScarf', 'P', 'Q'], bottom: ['pleatedSkirt', 'P', '4A3B33'], shoes: ['boots', '8B5A2B'], gloves: ['bracers', '8B5A2B'], headwear: ['none'], cape: 'pleatedCape', tier: 'detailed', upgradeOf: 'adventurer' },
  mageDetailed: { P: '5B3A8E', Q: 'C9A227', top: ['robeBrooch', 'P', 'Q'], bottom: ['panelSkirt', 'P', 'Q'], shoes: ['shoes', '3A2E28'], gloves: ['none'], headwear: ['buckledHat', 'P', 'Q'], tier: 'detailed', upgradeOf: 'mage' },
  adventurerPlayer: { P: '3F7D3A', Q: 'A8282C', top: ['tunicWide', 'P', 'Q'], bottom: ['layeredSkirt', 'P', '4A3B33'], shoes: ['cuffedBoots', '8B5A2B'], gloves: ['bracers', '8B5A2B'], headwear: ['none'], cape: 'wideCape', tier: 'player', upgradeOf: 'adventurer' },
  magePlayer: { P: '5B3A8E', Q: 'C9A227', top: ['robeOpen', 'P', 'Q'], bottom: ['openRobeSkirt', 'P', 'Q'], shoes: ['shoes', '3A2E28'], gloves: ['none'], headwear: ['featherHat', 'P', 'Q'], tier: 'player', upgradeOf: 'mage' },
  // mundo moderno (parts/modern.js)
  street: { P: '3B3F4A', Q: 'E8E2D0', top: ['hoodie', 'P', 'Q'], bottom: ['jeans', '3E5F8A', '2B2B33'], shoes: ['sneakers', 'A8282C'], gloves: ['none'], headwear: ['baseballCap', 'A8282C', '2B2B33'], theme: 'modern' },
  biker: { P: '2B2B33', Q: 'E8E2D0', top: ['bikerJacket', 'P', 'Q'], bottom: ['rippedJeans', '35445A', '1E1E24'], shoes: ['combatBoots', '2A2422'], gloves: ['fingerless', '2B2B33'], headwear: ['none'], theme: 'modern' },
  office: { P: '2F3A52', Q: 'A8282C', top: ['suit', 'P', 'Q'], bottom: ['dressPants', 'P', '1E1E24'], shoes: ['dressShoes', '3A2418'], gloves: ['wristwatch', '6B4423'], headwear: ['none'], theme: 'modern' },
  soldier: { P: '6B7048', Q: '8F8A62', top: ['tacticalVest', 'P', 'Q'], bottom: ['camoPants', '7A7D52', '4A3B33'], shoes: ['combatBoots', '4A3B33'], gloves: ['tacticalGloves', '3A3D34'], headwear: ['tacticalHelmet', 'P', '3A3D34'], theme: 'modern' },
  scientist: { P: 'F2F1EC', Q: '5E8FB5', top: ['labCoat', 'P', 'Q'], bottom: ['dressPants', '4A4F5A', '2B2B33'], shoes: ['dressShoes', '2B2B33'], gloves: ['none'], headwear: ['none'], theme: 'modern' },
  student: { P: '2F4F8F', Q: 'A8282C', top: ['sailor', 'P', 'Q'], bottom: ['schoolSkirt', 'P', 'C0392B'], shoes: ['highTops', '2B2B33'], gloves: ['none'], headwear: ['none'], theme: 'modern' },
  athlete: { P: '1F6F6A', Q: 'F2F1EC', top: ['trackJacket', 'P', 'Q'], bottom: ['trackPants', '2B2B33', 'Q'], shoes: ['sneakers', 'D9742C'], gloves: ['none'], headwear: ['none'], theme: 'modern' },
  builder: { P: 'B5482A', Q: '2B2B33', top: ['plaidShirt', 'P', 'Q'], bottom: ['cargoPants', '8A6E48', '4A3324'], shoes: ['laceBoots', '8B5A2B'], gloves: ['leather', 'C9A15A'], headwear: ['hardHat', 'E8B923', '3A3D44'], theme: 'modern' },
  // roupas íntimas (parts/underwear.js)
  underwearBasic: { P: 'F2F1EC', Q: '3E5F8A', top: ['undershirt', 'P', 'Q'], bottom: ['boxers', 'Q', 'P'], shoes: ['barefoot', 'P'], gloves: ['none'], headwear: ['none'], theme: 'underwear' },
  underwearSport: { P: '3B3F4A', Q: '59A7A0', top: ['sportsBra', 'P', 'Q'], bottom: ['boxers', 'P', 'Q'], shoes: ['barefoot', 'P'], gloves: ['none'], headwear: ['none'], theme: 'underwear' },
  underwearLace: { P: '7A2F45', Q: 'F2D6D9', top: ['laceBra', 'P', 'Q'], bottom: ['lacePanties', 'P', 'Q'], shoes: ['barefoot', 'P'], gloves: ['none'], headwear: ['none'], theme: 'underwear' },
  nightwear: { P: 'B9C7E8', Q: 'F2F1EC', top: ['camisole', 'P', 'Q'], bottom: ['bloomers', 'Q', 'P'], shoes: ['slippers', 'P'], gloves: ['none'], headwear: ['none'], theme: 'underwear' },
};
/**
 * A versão de um conjunto num nível de detalhe, ou o próprio se não houver.
 * @param {string} name
 * @param {'basic' | 'detailed' | 'player'} tier
 * @returns {string}
 */
export const outfitAtTier = (name, tier) => Object.keys(OUTFITS).find((k) => OUTFITS[k].upgradeOf === name && OUTFITS[k].tier === tier) || name;
// Devolve os campos de roupa de um conjunto. P e Q opcionais trocam as duas cores principais.
// _cape: false, true (a capa comum) ou o id da capa do conjunto.
export function outfit(name, P, Q) {
  const c = OUTFITS[name] || OUTFITS.adventurer;
  const tr = (v, def) => v === 'P' ? (P || c.P) : v === 'Q' ? (Q || c.Q) : (v || def);
  return {
    outfit: name,
    top: c.top[0], topColor1: tr(c.top[1]), topColor2: tr(c.top[2], c.Q),
    bottom: c.bottom[0], bottomColor1: tr(c.bottom[1]), bottomColor2: tr(c.bottom[2], c.Q),
    shoes: c.shoes[0], shoeColor: tr(c.shoes[1], '6B4423'),
    gloves: c.gloves[0], gloveColor: tr(c.gloves[1], '8B5A2B'),
    headwear: c.headwear[0], headwearColor1: tr(c.headwear[1], P || c.P), headwearColor2: tr(c.headwear[2], Q || c.Q),
    _cape: typeof c.cape === 'string' ? c.cape : !!c.cape, _quiver: !!c.quiver,
  };
}
const withOutfit = (name, P, Q, extra = {}) => {
  const r = outfit(name, P, Q), acc = new Set(extra.accessories || []);
  if (r._cape) acc.add(r._cape === true ? 'cape' : r._cape); if (r._quiver) acc.add('quiver');
  delete r._cape; delete r._quiver;
  return { ...r, ...extra, accessories: [...acc] };
};

// Óculos e brincos (campos glasses, glassesColor, earrings, earringsColor; ver facewear.js) NÃO ficam no padrão:
// ausentes = 'none' (e as cores padrão de facewear.js), então configs antigas e JSONs salvos continuam idênticos.
export const DEFAULT_CONFIG = {
  name: 'Personagem', height: 'medium', width: 'medium', breasts: true, bust: 'medium', skin: 'F6D2BC',
  hair: 'ponytail', hairColor: 'B5482A', expression: 'neutral', eyes: 'anime', eyeColor: '4E8F4F', brows: 'thin',
  mouth: 'small', blush: true, accessoryColor: '3A2A3A',
  // detalhes de rosto (desligados por padrão)
  freckles: false, scar: 'none', facePaint: 'none', paintColor: 'B53A2E',
  // armas (sem armas por padrão; ver weapons/registry.js)
  ...WEAPON_DEFAULTS,
  ...withOutfit('adventurer'),
};

export const RACES = {
  human:  { name: 'Humano',  config: { height: 'medium', width: 'medium', skin: 'F6D2BC', ...withOutfit('adventurer') } },
  elf:    { name: 'Elfo',    config: { height: 'tall', width: 'narrow', skin: 'F3E6DC', hair: 'long', hairColor: 'EEE0B8', eyes: 'serene', eyeColor: '2BB5B0', brows: 'arched', ...withOutfit('hunter', '3F7D3A', '6B4423', { accessories: ['elfEars'] }) } },
  fairy:    { name: 'Fada',    config: { height: 'short', width: 'narrow', skin: 'F6D2BC', hair: 'pigtails', hairColor: 'D84A8A', eyes: 'round', eyeColor: '8E44AD', expression: 'happy', accessoryColor: 'A8E6FF', ...withOutfit('dress', '7AC7A0', 'E8E2D0', { accessories: ['elfEars', 'fairyWings'] }) } },
  orc:     { name: 'Orc',     config: { height: 'tall', width: 'wide', breasts: false, skin: '6E9A4A', hair: 'mohawk', hairColor: '2B1E1A', eyes: 'neutral', eyeColor: 'C0392B', brows: 'thick', expression: 'angry', mouth: 'tusks', blush: false, ...withOutfit('barbarian', '6B4423', '7A6048') } },
  feline:  { name: 'Felino',  config: { height: 'medium', width: 'narrow', skin: 'F6D2BC', hair: 'short', hairColor: 'E89A3C', eyes: 'feline', eyeColor: 'B58A2A', mouth: 'cat', ...withOutfit('rogue', '2B2B33', 'A8282C', { accessories: ['catEars', 'catTail'] }) } },
  dwarf:    { name: 'Anão',    config: { height: 'short', width: 'wide', breasts: false, skin: 'EDB998', hair: 'short', hairColor: 'B5482A', eyes: 'simple', eyeColor: '7A5230', brows: 'thick', mouth: 'small', blush: true, ...withOutfit('knight', 'B9C1CA', '2F4F8F', { accessories: ['beard'], headwear: 'vikingHelmet', headwearColor1: 'B9C1CA', headwearColor2: 'C9A227' }) } },
  demon: { name: 'Demônio', config: { height: 'medium', width: 'medium', skin: 'C85A54', hair: 'long', hairColor: '2B1E1A', eyes: 'feline', eyeColor: 'C9A227', brows: 'straight', mouth: 'fangs', accessoryColor: '2B1E2A', ...withOutfit('noble', '2B2B33', '7A1A1F', { accessories: ['horns', 'dragonTail', 'batWings'] }) } },
};

/**
 * Completa e normaliza uma configuração. Aceita o formato antigo (chaves e valores em português, até a
 * versão 0.1, e o campo bem antigo "roupa" + corRoupa1/2) e sempre devolve o formato novo.
 * Peça não registrada (cabelo, olhos, chapéu, roupa…) vira a padrão do encaixe e acessório não registrado
 * sai da lista, com aviso; arma personalizada não registrada vira a básica do mesmo arquétipo.
 * @param {object} [cfg]
 * @param {string[]} [warnings] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object}
 */
export function normalize(cfg, warnings) {
  const input = fromLegacy(cfg) || {};
  const c = { ...DEFAULT_CONFIG, ...input };
  if (input.roupa && !input.top) {
    const r = outfit(input.roupa, input.corRoupa1, input.corRoupa2), acc = new Set(c.accessories || []);
    if (r._cape) acc.add(r._cape === true ? 'cape' : r._cape); if (r._quiver) acc.add('quiver');
    delete r._cape; delete r._quiver; Object.assign(c, r); c.accessories = [...acc];
  }
  delete c.roupa; delete c.corRoupa1; delete c.corRoupa2;
  // armas: completa os campos e troca arma personalizada não registrada pela básica do mesmo arquétipo
  return normalizeParts(normalizeWeapons(c, warnings), warnings);
}

export const indexOf = (list, v) => Math.max(0, list.findIndex(o => o[0] === v));

// ======================================================================================
// MEDIDAS DO CORPO (em voxels de 2,5 cm)
// ======================================================================================
export function measurements(cfg) {
  const A = indexOf(OPTIONS.heights, cfg.height), L = indexOf(OPTIONS.widths, cfg.width);
  return {
    leg: [17, 23, 26][A], torso: [13, 16, 19][A], arm: [14, 17, 19][A],
    tw: [8, 10, 12][L], td: [5, 6, 7][L], pw: [3, 4, 5][L], pd: [3, 4, 5][L], bw: [3, 3, 4][L], bd: [3, 4, 4][L],
  };
}

// opções novas que ficam fora dos sorteios (randomConfig, NPCs): sementes já usadas continuam dando o mesmo personagem.
// Nas peças, quem decide é o campo `random` de cada definição (randomOptions); esta lista vale para os conjuntos.
export const EXCLUDED_FROM_RANDOM = new Set(['voluminous', 'cross', 'wide', 'gothic', 'adventurerDetailed', 'mageDetailed', 'adventurerPlayer', 'magePlayer',
  'street', 'biker', 'office', 'soldier', 'scientist', 'student', 'athlete', 'builder',
  'underwearBasic', 'underwearSport', 'underwearLace', 'nightwear']);

// Personagens prontos (configs completas, como um JSON salvo)
export const CHARACTERS = {
  femmeSoule: { name: 'Femme Soule', config: {
    ...DEFAULT_CONFIG, name: 'Femme Soule', height: 'medium', width: 'narrow', breasts: true, bust: 'large', skin: 'FBE9E6',
    hair: 'voluminous', hairColor: 'F8D3DD', hairColor2: 'E47A9C', streakColor: 'C9C9D2',
    expression: 'happy', eyes: 'cross', eyeColor: '2A2A30', eyeColor2: 'E2344F', brows: 'thin', mouth: 'smile', blush: true,
    accessoryColor: '34343A', accessoryColor2: 'A9A9B1',
    ...withOutfit('gothic', undefined, undefined, { accessories: ['curvedHorns', 'demonTail'] }),
  } },
};

// Personagem aleatório (útil para NPCs)
export function randomConfig(seed = Math.random() * 1e9) {
  let s = Math.floor(seed) >>> 0 || 1;
  const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  // sorteia só do catálogo clássico: as opções mais novas não mudam os NPCs das sementes já usadas
  const pick = (l) => { l = l.filter((o) => !EXCLUDED_FROM_RANDOM.has(Array.isArray(o) ? o[0] : o)); return l[Math.floor(r() * l.length)]; };
  const races = Object.values(RACES);
  const base = pick(races).config;
  return { ...DEFAULT_CONFIG, ...base, name: 'NPC', breasts: r() < 0.5, bust: pick(OPTIONS.busts)[0],
    hair: pick(randomOptions('hair'))[0], hairColor: pick(PALETTES.hair), eyes: pick(randomOptions('eyes'))[0], eyeColor: pick(PALETTES.eyes),
    mouth: base.mouth || pick(['small', 'smile', 'line', 'open', ...extraRandomParts('mouth').map((p) => p.id)]), brows: pick(randomOptions('eyebrows'))[0], expression: 'neutral',
    ...withOutfit(pick(OPTIONS.outfits)[0], pick(PALETTES.clothes), pick(PALETTES.clothes), { accessories: (base.accessories || []).filter(a => a !== 'cape' && a !== 'quiver') }) };
}
