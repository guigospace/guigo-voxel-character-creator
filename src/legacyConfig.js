// legacyConfig.js — leitura das configurações antigas (chaves e valores em português, até a versão 0.1).
//
// normalize() passa toda configuração por fromLegacy(): as chaves antigas viram as novas e os valores
// antigos (ids de cabelo, roupa, raça, arma…) viram os ids novos. Valores que já estão no formato novo
// ficam como estão, então converter duas vezes não muda nada. Ids de armas personalizadas não mudam.

/** Chave antiga → chave nova. */
export const LEGACY_KEYS = {
  nome: 'name', altura: 'height', largura: 'width', seios: 'breasts', busto: 'bust', pele: 'skin',
  cabelo: 'hair', corCabelo: 'hairColor', corCabelo2: 'hairColor2', corMecha: 'streakColor',
  expressao: 'expression', olhos: 'eyes', corOlhos: 'eyeColor', corOlhos2: 'eyeColor2',
  sobrancelha: 'brows', boca: 'mouth', rubor: 'blush', corAcessorio: 'accessoryColor',
  corAcessorio2: 'accessoryColor2', sardas: 'freckles', cicatriz: 'scar', pinturaFacial: 'facePaint',
  corPintura: 'paintColor', armaD: 'rightWeapon', armaE: 'leftWeapon', arquetipoD: 'rightArchetype',
  arquetipoE: 'leftArchetype', corArmaD1: 'rightWeaponColor1', corArmaD2: 'rightWeaponColor2',
  corArmaE1: 'leftWeaponColor1', corArmaE2: 'leftWeaponColor2', conjunto: 'outfit', superior: 'top',
  corSuperior1: 'topColor1', corSuperior2: 'topColor2', inferior: 'bottom',
  corInferior1: 'bottomColor1', corInferior2: 'bottomColor2', sapatos: 'shoes',
  corSapatos: 'shoeColor', luvas: 'gloves', corLuvas: 'gloveColor', cabeca: 'headwear',
  corCabeca1: 'headwearColor1', corCabeca2: 'headwearColor2', acessorios: 'accessories',
  raca: 'race', papel: 'role', idade: 'age'
};

/** Por campo novo: valor antigo → valor novo. Os campos de arma usam a tabela 'weapon'. */
export const LEGACY_VALUES = {
  height: {
    baixa: 'short', media: 'medium', alta: 'tall'
  },
  width: {
    estreita: 'narrow', media: 'medium', larga: 'wide'
  },
  bust: {
    pequeno: 'small', medio: 'medium', grande: 'large'
  },
  hair: {
    careca: 'bald', curto: 'short', espetado: 'spiky', chanel: 'bob', longo: 'long', rabo: 'ponytail',
    chiquinhas: 'pigtails', coque: 'bun', moicano: 'mohawk', cacheado: 'curly', tranca: 'braid',
    volumoso: 'voluminous'
  },
  expression: {
    neutro: 'neutral', feliz: 'happy', triste: 'sad', raiva: 'angry', rindo: 'laughing',
    surpreso: 'surprised', babando: 'drooling', malicia: 'sly', tedio: 'bored', loucura: 'crazed'
  },
  eyes: {
    neutro: 'neutral', simples: 'simple', amendoado: 'almond', pontinho: 'dot', anime: 'anime',
    redondo: 'round', felino: 'feline', feliz: 'happy', sereno: 'serene', cruz: 'cross',
    arregalado: 'wide'
  },
  brows: {
    fina: 'thin', reta: 'straight', grossa: 'thick', arqueada: 'arched', curta: 'short',
    nenhuma: 'none'
  },
  mouth: {
    pequena: 'small', sorriso: 'smile', aberta: 'open', presas: 'tusks', caninos: 'fangs',
    linha: 'line', triste: 'sad', lingua: 'tongue', dentes: 'teeth', gato: 'cat'
  },
  top: {
    tunica: 'tunic', camisa: 'shirt', regata: 'tankTop', armadura: 'armor', robe: 'robe',
    gibao: 'doublet', espartilho: 'corset', peles: 'furs', tabardo: 'tabard', nobre: 'noble',
    manto: 'mantle', gotico: 'gothic'
  },
  bottom: {
    calca: 'pants', bermuda: 'shorts', saiaCurta: 'shortSkirt', saiaLonga: 'longSkirt',
    tanga: 'loincloth', armadura: 'armor', babados: 'ruffledSkirt'
  },
  shoes: {
    botas: 'boots', botasAltas: 'tallBoots', sapatos: 'shoes', botasMetal: 'metalBoots',
    botasPelo: 'furBoots', descalco: 'barefoot', salto: 'heels'
  },
  gloves: {
    nenhuma: 'none', couro: 'leather', metal: 'metal', bracadeiras: 'bracers', longas: 'long'
  },
  headwear: {
    nenhum: 'none', chapeuMago: 'wizardHat', chapeuCacador: 'hunterHat', capuz: 'hood', elmo: 'helmet',
    elmoViking: 'vikingHelmet', coroa: 'crown', bandana: 'bandana'
  },
  outfit: {
    aventureira: 'adventurer', campones: 'peasant', cavaleiro: 'knight', mago: 'mage', ladino: 'rogue',
    vestido: 'dress', barbaro: 'barbarian', clerigo: 'cleric', nobre: 'noble', cacador: 'hunter',
    gotica: 'gothic'
  },
  accessories: {
    orelhasElficas: 'elfEars', orelhasFelinas: 'catEars', chifres: 'horns',
    chifresCarneiro: 'ramHorns', asasFada: 'fairyWings', asasMorcego: 'batWings',
    raboFelino: 'catTail', raboRaposa: 'foxTail', raboDragao: 'dragonTail', barba: 'beard',
    capa: 'cape', aljava: 'quiver', chifresCurvos: 'curvedHorns', raboDemonio: 'demonTail'
  },
  scar: {
    nenhuma: 'none', olho: 'eye', bochecha: 'cheek', queixo: 'chin'
  },
  facePaint: {
    nenhuma: 'none', tribal: 'tribal', faixa: 'band', pontos: 'dots', riscas: 'stripes'
  },
  weapon: {
    espada1M: 'sword1H', espada2M: 'sword2H', escudo: 'shield', lanca: 'spear', machado2M: 'axe2H',
    arco: 'bow', besta: 'crossbow', cajado: 'staff', adaga: 'dagger', varinha: 'wand',
    espadaFlamejante: 'flamingSword'
  },
  race: {
    humano: 'human', elfo: 'elf', fada: 'fairy', orc: 'orc', felino: 'feline', anao: 'dwarf',
    demonio: 'demon'
  },
  role: {
    guarda: 'guard', campones: 'peasant', mago: 'mage', mercador: 'merchant', nobre: 'noble',
    ladino: 'rogue', clerigo: 'cleric', cacador: 'hunter', barbaro: 'barbarian'
  },
  age: {
    jovem: 'young', adulto: 'adult', idoso: 'elder'
  },
};
const WEAPON_FIELDS = new Set(['rightWeapon', 'leftWeapon', 'rightArchetype', 'leftArchetype']);
const isOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * Converte um valor antigo de um campo (chave nova) para o valor novo; outros valores voltam iguais.
 * @param {string} field campo no formato novo (ex.: 'hair', 'accessories', 'rightWeapon')
 * @param {any} value
 */
export function legacyValue(field, value) {
  const table = LEGACY_VALUES[WEAPON_FIELDS.has(field) ? 'weapon' : field];
  if (field === 'scar' && value === true) return 'eye';       // cicatriz: true (formato bem antigo) = no olho
  if (!table) return value;
  if (Array.isArray(value)) return value.map((v) => (typeof v === 'string' && isOwn(table, v) ? table[v] : v));
  return typeof value === 'string' && isOwn(table, value) ? table[value] : value;
}

/**
 * Converte uma configuração antiga (chaves e valores em português) para o formato novo. Uma configuração
 * que já está no formato novo volta igual (cópia). Se a chave antiga e a nova estiverem presentes, vale a nova.
 * O campo bem antigo `roupa` (com corRoupa1 / corRoupa2) fica como está, com o id do conjunto já traduzido:
 * normalize() o expande nas partes da roupa.
 * @param {object} cfg
 * @returns {object}
 */
export function fromLegacy(cfg) {
  if (!cfg || typeof cfg !== 'object') return cfg;
  const out = {};
  for (const [k, v] of Object.entries(cfg)) {
    const nk = isOwn(LEGACY_KEYS, k) ? LEGACY_KEYS[k] : k;
    if (nk !== k && isOwn(cfg, nk)) continue;
    out[nk] = k === 'roupa' ? legacyValue('outfit', v) : legacyValue(nk, v);
  }
  return out;
}
