// options.js — opções do criador, paletas, conjuntos de roupa, raças, padrão, normalize() e medidas do corpo.
// A configuração do personagem é um objeto simples (salve como JSON); normalize() abre configs antigas.

import { WEAPON_DEFAULTS, normalizeWeapons } from './weapons/registry.js';
import { fromLegacy } from './legacyConfig.js';

// ======================================================================================
// OPÇÕES
// ======================================================================================
export const OPTIONS = {
  hair: [['bald', 'Careca'], ['short', 'Curto'], ['spiky', 'Espetado'], ['bob', 'Chanel'], ['long', 'Longo liso'],
    ['ponytail', 'Rabo de cavalo'], ['pigtails', 'Maria-chiquinha'], ['bun', 'Coque'], ['mohawk', 'Moicano'],
    ['curly', 'Cacheado volumoso'], ['braid', 'Trança longa'], ['voluminous', 'Longo armado']],
  expressions: [['neutral', 'Neutro'], ['happy', 'Feliz'], ['sad', 'Triste'], ['angry', 'Com raiva'], ['laughing', 'Rindo'], ['surprised', 'Surpreso'],
    ['drooling', 'Babando'], ['sly', 'Maliciosa'], ['bored', 'Entediada'], ['crazed', 'Descontrolada']],
  eyes: [['neutral', 'Neutro'], ['simple', 'Simples'], ['almond', 'Amendoado'], ['dot', 'Pontinho'],
    ['anime', 'Anime'], ['round', 'Redondo'], ['feline', 'Felino'], ['happy', 'Fechados'], ['serene', 'Sereno'],
    ['cross', 'Cruz'], ['wide', 'Arregalado']],
  brows: [['thin', 'Fina'], ['straight', 'Reta'], ['thick', 'Grossa'], ['arched', 'Arqueada'], ['short', 'Curta'], ['none', 'Nenhuma']],
  mouths: [['small', 'Pequena'], ['smile', 'Sorriso'], ['open', 'Aberta'], ['tusks', 'Presas'], ['fangs', 'Caninos'],
    ['line', 'Linha'], ['sad', 'Triste'], ['tongue', 'Língua'], ['teeth', 'Dentes'], ['cat', 'Gato :3']],
  tops: [['tunic', 'Túnica com colete'], ['shirt', 'Camisa'], ['tankTop', 'Regata'], ['armor', 'Armadura'], ['robe', 'Robe'],
    ['doublet', 'Gibão'], ['corset', 'Espartilho'], ['furs', 'Peles'], ['tabard', 'Tabardo'], ['noble', 'Nobre'], ['mantle', 'Manto'], ['gothic', 'Gótico (maid)']],
  bottoms: [['pants', 'Calça'], ['shorts', 'Bermuda'], ['shortSkirt', 'Saia curta'], ['longSkirt', 'Saia longa'], ['loincloth', 'Tanga'], ['armor', 'Armadura'], ['ruffledSkirt', 'Saia com babados']],
  shoes: [['boots', 'Botas'], ['tallBoots', 'Botas altas'], ['shoes', 'Sapatos'], ['metalBoots', 'Botas de metal'], ['furBoots', 'Botas de pelo'], ['barefoot', 'Descalço'], ['heels', 'Salto']],
  gloves: [['none', 'Nenhuma'], ['leather', 'Luvas'], ['metal', 'Manoplas'], ['bracers', 'Braçadeiras'], ['long', 'Luvas longas']],
  headwear: [['none', 'Nenhum'], ['wizardHat', 'Chapéu de mago'], ['hunterHat', 'Chapéu de caçador'], ['hood', 'Capuz'],
    ['helmet', 'Elmo'], ['vikingHelmet', 'Elmo viking'], ['crown', 'Coroa'], ['bandana', 'Bandana']],
  outfits: [['adventurer', 'Aventureira'], ['peasant', 'Camponês'], ['knight', 'Cavaleiro'], ['mage', 'Mago'],
    ['rogue', 'Ladino'], ['dress', 'Vestido'], ['barbarian', 'Bárbaro'], ['cleric', 'Clérigo'], ['noble', 'Nobre'], ['hunter', 'Caçador'], ['gothic', 'Gótica']],
  heights: [['short', 'Baixa'], ['medium', 'Média'], ['tall', 'Alta']],
  widths: [['narrow', 'Estreita'], ['medium', 'Média'], ['wide', 'Larga']],
  busts: [['small', 'Pequeno'], ['medium', 'Médio'], ['large', 'Grande']],
  accessories: [['elfEars', 'Orelhas élficas'], ['catEars', 'Orelhas felinas'], ['horns', 'Chifres'],
    ['ramHorns', 'Chifres de carneiro'], ['fairyWings', 'Asas de fada'], ['batWings', 'Asas de morcego'],
    ['catTail', 'Rabo felino'], ['foxTail', 'Rabo de raposa'], ['dragonTail', 'Rabo de dragão'], ['beard', 'Barba'],
    ['cape', 'Capa'], ['quiver', 'Aljava'], ['curvedHorns', 'Chifres curvos'], ['demonTail', 'Rabo demoníaco']],
};

export const PALETTES = {
  skin: ['F6D2BC', 'EDB998', 'C98E6B', '8D5A3E', '5A3A2A', 'F3E6DC', '8FB36A', '5E8C4A', 'C85A54', '7C9CC9', 'B9A6D6', 'A5A9AE'],
  hair: ['B5482A', '2B1E1A', '5A3A22', 'C9A15A', 'EEE0B8', 'E8E8EE', '3B3B4A', 'D84A8A', '4A7BD8', '5FBF7A', '8E44AD', 'D63A2F'],
  eyes: ['4E8F4F', '3F6FB5', '7A5230', 'B58A2A', 'C0392B', '8E44AD', '2BB5B0', '333333'],
  clothes: ['3F7D3A', 'A8282C', '2F4F8F', '6B4423', 'E8E2D0', '2B2B33', '7A3E8E', 'C9A227', 'B9C1CA', '1F6F6A', '8B5A2B', '4A3B33'],
};

// Conjuntos prontos: preenchem todas as partes da roupa de uma vez (P/Q = cores 1 e 2 do conjunto)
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
  gothic:     { P: '47474E', Q: 'B9B9C0', top: ['gothic', 'P', 'Q'], bottom: ['ruffledSkirt', '3E3E45', '56565E'], shoes: ['heels', '222226'], gloves: ['leather', 'ECECEF'], headwear: ['none'] },
};
// Devolve os campos de roupa de um conjunto. P e Q opcionais trocam as duas cores principais.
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
    _cape: !!c.cape, _quiver: !!c.quiver,
  };
}
const withOutfit = (name, P, Q, extra = {}) => {
  const r = outfit(name, P, Q), acc = new Set(extra.accessories || []);
  if (r._cape) acc.add('cape'); if (r._quiver) acc.add('quiver');
  delete r._cape; delete r._quiver;
  return { ...r, ...extra, accessories: [...acc] };
};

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
 * @param {object} [cfg]
 * @returns {object}
 */
export function normalize(cfg) {
  const input = fromLegacy(cfg) || {};
  const c = { ...DEFAULT_CONFIG, ...input };
  if (input.roupa && !input.top) {
    const r = outfit(input.roupa, input.corRoupa1, input.corRoupa2), acc = new Set(c.accessories || []);
    if (r._cape) acc.add('cape'); if (r._quiver) acc.add('quiver');
    delete r._cape; delete r._quiver; Object.assign(c, r); c.accessories = [...acc];
  }
  delete c.roupa; delete c.corRoupa1; delete c.corRoupa2;
  // armas: completa os campos e troca arma personalizada não registrada pela básica do mesmo arquétipo
  return normalizeWeapons(c);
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

// opções novas que ficam fora dos sorteios (randomConfig, NPCs): sementes já usadas continuam dando o mesmo personagem
export const EXCLUDED_FROM_RANDOM = new Set(['voluminous', 'cross', 'wide', 'gothic']);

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
    hair: pick(OPTIONS.hair)[0], hairColor: pick(PALETTES.hair), eyes: pick(OPTIONS.eyes)[0], eyeColor: pick(PALETTES.eyes),
    mouth: base.mouth || pick(['small', 'smile', 'line', 'open']), brows: pick(OPTIONS.brows)[0], expression: 'neutral',
    ...withOutfit(pick(OPTIONS.outfits)[0], pick(PALETTES.clothes), pick(PALETTES.clothes), { accessories: (base.accessories || []).filter(a => a !== 'cape' && a !== 'quiver') }) };
}
