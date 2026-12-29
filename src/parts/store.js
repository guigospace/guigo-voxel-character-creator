// parts/store.js — armazenamento das peças registradas (sem dependências: face.js, parts.js e options.js
// leem daqui). Quem registra e valida é parts/registry.js; as peças do pacote estão em parts/builtin.js.

/**
 * Encaixes (slots) de peça. Cada encaixe diz em que campo da configuração a peça é escolhida
 * (`key`; os acessórios dividem o campo-lista `accessories`), qual peça vale quando a escolhida
 * não existe (`fallback`) e o que precisa ser remontado quando a peça muda (`rebuilds`: malhas/ossos),
 * para a futura troca de equipamento.
 * @typedef {'hair' | 'headAccessory' | 'headwear' | 'eyes' | 'eyebrows' | 'mouth' | 'expression' |
 *   'glasses' | 'earrings' | 'top' | 'bottom' | 'shoes' | 'gloves' | 'wings' | 'tail' | 'cape' | 'bodyAccessory' | 'animalHead'} PartSlot
 */

/**
 * @typedef {object} SlotInfo
 * @property {string} key campo da configuração
 * @property {boolean} multi true = acessório (vários ao mesmo tempo, na lista cfg.accessories)
 * @property {string} [fallback] peça usada quando a da configuração não está registrada (encaixes simples)
 * @property {string} options nome da lista em OPTIONS
 * @property {string[]} rebuilds malhas/ossos que mudam quando a peça muda (caminho a partir do Quadril)
 * @property {string} label nome do encaixe na interface
 */

/** @type {Record<PartSlot, SlotInfo>} */
export const SLOTS = {
  hair:          { key: 'hair', multi: false, fallback: 'short', options: 'hair', rebuilds: ['Cabeca (cabelo)'], label: 'Cabelo' },
  headAccessory: { key: 'accessories', multi: true, options: 'accessories', rebuilds: ['Cabeca (cabelo)'], label: 'Acessório de cabeça' },
  headwear:      { key: 'headwear', multi: false, fallback: 'none', options: 'headwear', rebuilds: ['Cabeca (cabelo)'], label: 'Chapéu / capacete' },
  glasses:       { key: 'glasses', multi: false, fallback: 'none', options: 'glasses', rebuilds: ['Cabeca (cabelo)'], label: 'Óculos' },
  earrings:      { key: 'earrings', multi: false, fallback: 'none', options: 'earrings', rebuilds: ['Cabeca (cabelo)'], label: 'Brincos' },
  eyes:          { key: 'eyes', multi: false, fallback: 'anime', options: 'eyes', rebuilds: ['Cabeca/Rosto'], label: 'Olhos' },
  eyebrows:      { key: 'brows', multi: false, fallback: 'thin', options: 'brows', rebuilds: ['Cabeca/Rosto'], label: 'Sobrancelhas' },
  mouth:         { key: 'mouth', multi: false, fallback: 'small', options: 'mouths', rebuilds: ['Cabeca/Rosto', 'Cabeca (cabelo)'], label: 'Boca' },
  expression:    { key: 'expression', multi: false, fallback: 'neutral', options: 'expressions', rebuilds: ['Cabeca/Rosto'], label: 'Expressão' },
  top:           { key: 'top', multi: false, fallback: 'tunic', options: 'tops', rebuilds: ['Tronco', 'BracoD', 'BracoE', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE'], label: 'Parte de cima' },
  bottom:        { key: 'bottom', multi: false, fallback: 'pants', options: 'bottoms', rebuilds: ['Tronco', 'PernaD', 'PernaE', 'CanelaD', 'CanelaE', 'Saia'], label: 'Parte de baixo' },
  shoes:         { key: 'shoes', multi: false, fallback: 'boots', options: 'shoes', rebuilds: ['PernaD', 'PernaE', 'CanelaD', 'CanelaE'], label: 'Sapatos' },
  gloves:        { key: 'gloves', multi: false, fallback: 'none', options: 'gloves', rebuilds: ['AntebracoD', 'AntebracoE'], label: 'Luvas' },
  wings:         { key: 'accessories', multi: true, options: 'accessories', rebuilds: ['AsaD', 'AsaE'], label: 'Asas' },
  tail:          { key: 'accessories', multi: true, options: 'accessories', rebuilds: ['Rabo'], label: 'Rabo' },
  cape:          { key: 'accessories', multi: true, options: 'accessories', rebuilds: ['Capa'], label: 'Capa' },
  bodyAccessory: { key: 'accessories', multi: true, options: 'accessories', rebuilds: ['Tronco'], label: 'Acessório do corpo' },
  // cabeça de animal: a pelagem vira a cor do corpo todo
  animalHead:    { key: 'animalHead', multi: false, fallback: 'none', options: 'animalHeads', rebuilds: ['Quadril'], label: 'Cabeça de animal' },
};
export const SLOT_IDS = /** @type {PartSlot[]} */ (Object.keys(SLOTS));

/** @type {Map<string, Map<string, any>>} encaixe → (id → definição) */
const STORE = new Map(SLOT_IDS.map((s) => [s, new Map()]));
const SEQUENCE = new Map();   // 'encaixe:id' → ordem do primeiro registro (a ordem dos menus)
let nextSequence = 0;

/** Guarda a definição (já validada). Sobrescrever mantém a posição no menu. */
export function storePart(slot, def) {
  const k = slot + ':' + def.id;
  if (!SEQUENCE.has(k)) SEQUENCE.set(k, nextSequence++);
  STORE.get(slot).set(def.id, def);
}
/** Tira a definição do armazenamento. */
export function dropPart(slot, id) {
  SEQUENCE.delete(slot + ':' + id);
  return STORE.get(slot).delete(id);
}

/**
 * Definição registrada de uma peça (ou undefined).
 * @param {PartSlot} slot
 * @param {string} id
 */
export function getPart(slot, id) { const m = STORE.get(slot); return m ? m.get(id) : undefined; }

/**
 * Definição da peça escolhida, ou a do `fallback` do encaixe quando ela não está registrada.
 * @param {PartSlot} slot
 * @param {string} id
 */
export function partOrFallback(slot, id) { return getPart(slot, id) || getPart(slot, SLOTS[slot].fallback); }

/**
 * Definições registradas num encaixe, na ordem de registro.
 * @param {PartSlot} slot
 * @returns {any[]}
 */
export function partDefinitions(slot) { const m = STORE.get(slot); return m ? [...m.values()] : []; }

/** Ordem de menu (ordem do primeiro registro, comum a todos os encaixes). */
export const partSequence = (slot, id) => SEQUENCE.get(slot + ':' + id) ?? Infinity;

/** Encaixe de acessório (headAccessory, wings, tail, cape, bodyAccessory) em que um id está registrado. */
export function accessorySlot(id) {
  for (const s of SLOT_IDS) if (SLOTS[s].multi && STORE.get(s).has(id)) return s;
  return undefined;
}

/**
 * Pares [id, nome] de um encaixe para os menus (peças com `menu: false` ficam de fora). Para os
 * acessórios (`accessories`), todos os encaixes de acessório juntos, na ordem de registro.
 * @param {PartSlot | 'accessories'} slot
 * @returns {Array<[string, string]>}
 */
export function partOptions(slot) {
  const slots = slot === 'accessories' ? SLOT_IDS.filter((s) => SLOTS[s].multi) : [slot];
  const list = [];
  for (const s of slots) for (const d of partDefinitions(s)) if (d.menu !== false) list.push([s, d]);
  if (slots.length > 1) list.sort((a, b) => partSequence(a[0], a[1].id) - partSequence(b[0], b[1].id));
  return list.map(([, d]) => [d.id, d.name]);
}

/** Níveis de detalhe das peças, do mais simples ao exclusivo do jogador. */
export const PART_TIERS = ['basic', 'detailed', 'player'];
/**
 * Nível de detalhe de uma peça ('basic' se ela não disser).
 * @param {PartSlot | 'accessories'} slot
 * @param {string} id
 * @returns {'basic' | 'detailed' | 'player'}
 */
export function partTier(slot, id) {
  const d = slot === 'accessories' ? getPart(accessorySlot(id), id) : getPart(slot, id);
  return (d && d.tier) || 'basic';
}
/**
 * A versão de uma peça num nível (a peça com `upgradeOf: id` e esse `tier`), ou a própria se não houver.
 * @param {PartSlot} slot
 * @param {string} id
 * @param {'basic' | 'detailed' | 'player'} tier
 * @returns {string}
 */
export function partAtTier(slot, id, tier) {
  const d = partDefinitions(slot).find((p) => p.upgradeOf === id && (p.tier || 'basic') === tier);
  return d ? d.id : id;
}

/**
 * Peças sorteáveis de um encaixe (`random` verdadeiro), na ordem do menu.
 * @param {PartSlot | 'accessories'} slot
 * @returns {Array<[string, string]>}
 */
export function randomOptions(slot) {
  return partOptions(slot).filter(([id]) => {
    const d = slot === 'accessories' ? getPart(accessorySlot(id), id) : getPart(slot, id);
    return d && !!d.random;
  });
}

// peças do pacote (registradas por parts/builtin.js): os NPCs usam as tabelas por raça para elas e só
// acrescentam as peças sorteáveis de fora do pacote
const PACKAGE_PARTS = new Set();
/** Marca as peças registradas até agora como peças do pacote (chamado no fim de parts/builtin.js). */
export function markPackageParts() { for (const s of SLOT_IDS) for (const id of STORE.get(s).keys()) PACKAGE_PARTS.add(s + ':' + id); }
/** A peça é do pacote (mesmo que um jogo a tenha sobrescrito)? */
export const isPackagePart = (slot, id) => PACKAGE_PARTS.has(slot + ':' + id);

/**
 * Peças sorteáveis registradas por fora do pacote (pelo jogo), com o peso, a chance e as raças.
 * @param {PartSlot} slot
 * @param {string} [race] raça do NPC: peças com `random.races` só entram nessas raças
 * @returns {Array<{ id: string, weight: number, chance: number }>}
 */
export function extraRandomParts(slot, race) {
  const out = [];
  for (const d of partDefinitions(slot)) {
    if (!d.random || isPackagePart(slot, d.id)) continue;
    const r = typeof d.random === 'object' ? d.random : {};
    if (race && Array.isArray(r.races) && !r.races.includes(race)) continue;
    out.push({ id: d.id, weight: r.weight ?? 1, chance: r.chance ?? 0.15 });
  }
  return out;
}
