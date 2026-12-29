// parts/registry.js — registro de peças personalizadas (cabelos, olhos, bocas, chapéus, roupas, chifres…),
// no mesmo modelo do registro de armas (weapons/registry.js).
//
//   import { registerPart } from 'guigo-voxel-character-creator';
//   registerPart('headAccessory', { id: 'spiralHorns', name: 'Chifres em espiral', paired: true,
//     draw: ({ voxels, side, color1 }) => { voxels.curve([[side * 5, 15, 1], …], 1.8, 0.6, color1); } });
//   createCharacter({ ...cfg, accessories: ['spiralHorns'] });
//
// Todas as peças do pacote passam por aqui (parts/builtin.js); OPTIONS (menus do criador) e os sorteios
// (randomConfig, randomNpc) são derivados do registro. Uma peça registrada com o mesmo id substitui a
// anterior (e fica na mesma posição do menu). normalize() troca a peça não registrada pela padrão do encaixe.
//
// Cada encaixe tem sua interface (typedefs abaixo). As peças de voxels desenham num modelo do motor
// (`Voxels`: set, box, line, curve, ellipsoid…) em coordenadas locais em voxels de 2,5 cm; o personagem
// olha para +Z e o lado direito dele é -X (side = -1 direito, +1 esquerdo).

import { Voxels, color } from 'guigo-voxel-engine';
import { SLOTS, SLOT_IDS, storePart, dropPart, getPart, partDefinitions, accessorySlot, partSequence, PART_TIERS, partTier, partAtTier } from './store.js';
import { HEAD_SPACE, hairColorFn, trim } from '../head.js';

/** @typedef {import('./store.js').PartSlot} PartSlot */
/** @typedef {[number, number, number]} RGB cor como o motor usa (0..1) */
/** @typedef {(x: number, y: number, z: number, strand?: number, tip?: boolean) => RGB} HairColorFn */

/**
 * Peça sorteável: `true` (peso 1) ou os detalhes. Sem isso a peça nunca aparece em randomConfig / randomNpc.
 * @typedef {boolean | { weight?: number, chance?: number, races?: string[] }} PartRandom
 *   weight: peso entre as opções do encaixe (cabelo, olhos, sobrancelha, boca, chapéu), padrão 1;
 *   chance: probabilidade de um acessório aparecer num NPC (padrão 0.15); races: só estas raças de NPC.
 */

/**
 * Campos comuns a todas as peças.
 * @typedef {object} PartBase
 * @property {string} id identificador salvo no JSON (ex.: 'spiralHorns')
 * @property {string} name texto da interface (em português)
 * @property {PartRandom} [random] entra nos sorteios (padrão: não)
 * @property {'basic' | 'detailed' | 'player'} [tier] nível de detalhe (padrão 'basic'): 'detailed' = versão para NPCs com
 *   `detail: 'detailed'`; 'player' = exclusiva do jogador e de personagens importantes (não pode ter `random`).
 *   O jogador pode usar peças de qualquer nível
 * @property {'modern' | 'underwear'} [theme] tema da peça (os menus podem agrupar por ele): 'modern' = mundo moderno; 'underwear' = roupas íntimas
 * @property {string} [upgradeOf] id da peça mais simples (do mesmo encaixe) de que esta é a versão melhor
 * @property {boolean} [menu] false = não aparece nos menus (ex.: bocas que só as expressões usam)
 */

/**
 * Espaço da cabeça (coordenadas locais da cabeça, em voxels): x -8..8, y 0..16 (queixo → topo),
 * z -7..7, frente plana (o rosto) em z = 7.
 * @typedef {object} HeadSpace
 * @property {number} HW meia largura (8)
 * @property {number} HC centro vertical (8)
 * @property {number} CH chanfro das quinas (3)
 * @property {number} HZ meia profundidade (7)
 * @property {(x: number, y: number, z: number) => boolean} cellInHead célula dentro da cabeça (é apagada no fim)
 * @property {(x: number, y: number, z: number) => boolean} touchesHead célula na vizinhança 26 da cabeça
 * @property {(x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number) => number} headSdf
 *   distância a uma caixa arredondada centrada na cabeça (<= 0 = dentro)
 * @property {(x: number, y: number, z: number) => boolean} inBangs célula da franja (camadas z = 7 e 8)
 */

/**
 * Contexto de desenho no modelo do cabelo (encaixes hair, headAccessory, headwear e mouth.drawHead).
 * Ordem de pintura: cabelo → mecha (streakColor) → acessórios de cabeça (por `layer`) → presas da boca →
 * chapéu (que corta o que estiver por cima com `trim`). No fim, as células dentro da cabeça são apagadas.
 * @typedef {object} HeadDrawContext
 * @property {Voxels} voxels modelo do cabelo (coordenadas locais da cabeça)
 * @property {object} cfg configuração normalizada do personagem
 * @property {-1 | 1} [side] lado, para peças com `paired` (-1 direito = -x, +1 esquerdo)
 * @property {RGB} skin cor da pele
 * @property {HairColorFn} hairColor cor do cabelo num ponto (degradê, brilho e pontas; strand muda a mecha)
 * @property {RGB} color1 cor principal: accessoryColor (acessórios), headwearColor1 (chapéus), hairColor (cabelos)
 * @property {RGB} color2 segunda cor: accessoryColor2 (ou a primeira), headwearColor2, hairColor2 (ou a primeira)
 * @property {HeadSpace} head medidas e funções da cabeça
 * @property {(yMin: number, keep?: (x: number, y: number, z: number) => boolean) => void} trim
 *   apaga o que já está no modelo da altura yMin para cima (menos o que `keep` guardar): chapéus usam para cortar o cabelo
 */

/**
 * Medidas do corpo em voxels (as mesmas de `createCharacter(...).measurements`).
 * @typedef {{ leg: number, torso: number, arm: number, tw: number, td: number, pw: number, pd: number, bw: number, bd: number }} BodyMeasurements
 */

/**
 * Contexto de desenho das peças do corpo (wings, tail, cape, bodyAccessory e o `draw` das roupas).
 * @typedef {object} BodyDrawContext
 * @property {Voxels} voxels modelo da parte (coordenadas locais ao osso, ver cada encaixe)
 * @property {object} cfg configuração normalizada
 * @property {BodyMeasurements} m medidas do corpo
 * @property {-1 | 1} [side] lado (asas, braços e pernas): -1 direito, +1 esquerdo
 * @property {RGB} skin cor da pele
 * @property {HairColorFn} hairColor cor do cabelo (rabos de pelo usam)
 * @property {RGB} color1 accessoryColor (nas roupas: topColor1 / bottomColor1 / shoeColor / gloveColor)
 * @property {RGB} color2 accessoryColor2 ou a primeira (nas roupas: topColor2 / bottomColor2 / a mesma)
 * @property {Set<string>} accessories acessórios escolhidos (para combinar peças)
 * @property {{ tx0: number, tx1: number, tz0: number, tz1: number, tL: number }} torso caixa do tronco
 *   (x tx0..tx1, z tz0..tz1, altura tL; origem no quadril)
 * @property {(token: string) => RGB | null} recipeColor cor de um campo da receita da roupa (ver ClothingStyle)
 * @property {'torso' | 'arm' | 'forearm' | 'leg' | 'skirt'} [region] só nas roupas: qual parte está sendo desenhada
 */

/**
 * Cabelo. Desenha no modelo do cabelo; deve cobrir trás e laterais da cabeça (use `head.touchesHead`,
 * a vizinhança 26) e deixar a franja nas camadas z = 7 e 8.
 * @typedef {PartBase & { draw: (ctx: HeadDrawContext) => void }} HairPart
 */
/**
 * Acessório de cabeça (orelhas, chifres, barba…): voxels no modelo do cabelo, em coordenadas locais da
 * cabeça; entram na vizinhança 26 e são cortados pelos chapéus como o cabelo.
 * @typedef {PartBase & { draw: (ctx: HeadDrawContext & { muzzle?: ((x: number, y: number) => number) | null }) => void, paired?: boolean, layer?: number, fitsMuzzle?: boolean, ear?: number[] }} HeadAccessoryPart   ear: onde o brinco se prende na orelha, [x para fora, y, z]
 *   paired: draw é chamado duas vezes, side = -1 e depois +1; layer: ordem de pintura (maior pinta por cima; padrão 0)
 */
/**
 * Chapéu / capacete: desenha depois do cabelo e corta o cabelo que ficaria por cima (`trim`).
 * @typedef {PartBase & { draw: (ctx: HeadDrawContext) => void }} HeadwearPart
 */
/**
 * Óculos: desenha depois do chapéu, na camada z = 8 (uma à frente do rosto, que é o plano z = 7), com a cor
 * `glassesColor` em color1. Os voxels do chapéu têm prioridade (não são sobrescritos); elmo e capuz escondem os
 * óculos do pacote. Deixe a abertura do olho (x -7..-3 e 2..6, y 4..8) vazada para não esconder a expressão.
 * @typedef {PartBase & { draw: (ctx: HeadDrawContext) => void }} GlassesPart
 */
/**
 * Brincos: um lado por chamada (`paired`: side -1 direito, +1 esquerdo), depois dos acessórios de cabeça e do
 * chapéu, com a cor `earringsColor` em color1. A orelha élfica (voxels em x -9..-14, z -2..-1) já está no modelo.
 * @typedef {PartBase & { draw: (ctx: HeadDrawContext) => void, paired?: boolean }} EarringsPart
 */
/**
 * Olhos em pixel art (olho direito, que é espelhado no esquerdo). Cada linha tem 4 caracteres, de fora
 * (x = -6) para dentro (x = -3); a primeira linha fica em `y` e as outras descem. Caracteres:
 * '.' pele, 'L' contorno/cílio, 'H' brilho, 'S' branco do olho, 'P' pupila, 'D' íris escura, 'M' íris,
 * 'G' íris clara, 'b' sombra na pele, ou um código de `palette`. D/M/G usam cfg.eyeColor (e cfg.eyeColor2
 * no olho esquerdo: heterocromia). Área do olho: 4 colunas, y 4..9.
 * @typedef {PartBase & {
 *   y: number, rows: string[], lash?: boolean, blinks?: boolean, browY?: number,
 *   half?: string[], closed?: string[],
 *   variants?: { noBottom?: string[], angry?: string[], sad?: string[] },
 *   palette?: Record<string, string>
 * }} EyesPart
 *   lash: cílio extra na lateral; blinks: false = olho já fechado (não pisca); browY: linha da sobrancelha;
 *   half / closed: estados do piscar prontos (mesmo número de linhas; sem eles, são calculados);
 *   variants: linhas para as expressões (feliz = noBottom, com raiva = angry, triste = sad; sem elas, calculadas);
 *   palette: cores fixas extras ('X': 'hex')
 */
/**
 * Sobrancelha: pixels [coluna 0 (fora) … 3 (dentro), linhas acima da base 0..2], espelhados.
 * @typedef {PartBase & { pixels: Array<[number, number]> }} EyebrowsPart
 */
/**
 * Boca: pixels [x -4..3, y 0..3, tipo] na frente do rosto; tipo 'm' lábio, 'e' boca aberta (escura),
 * 'l' língua, 'd' dente, 'g' baba.
 * @typedef {PartBase & {
 *   pixels: Array<[number, number, string]>, keep?: string[], upperLip?: 'm' | 'd',
 *   drawHead?: (ctx: HeadDrawContext) => void
 * }} MouthPart
 *   keep: expressões que não trocam esta boca (ex.: ['happy', 'angry']); upperLip: lábio de cima na fala
 *   ('d' = dentes à mostra); drawHead: voxels que saem do rosto (presas), no modelo do cabelo
 */
/**
 * Expressão: combinação de boca, olhos e sobrancelha aplicada sobre a configuração.
 * @typedef {PartBase & {
 *   mouth?: (mouthId: string, mouthDef: MouthPart | undefined) => string,
 *   eyes?: 'noBottom' | 'angry' | 'sad', eyesOverride?: string,
 *   brow?: (column: number) => number, lid?: 0 | 1, flush?: boolean, blush?: boolean,
 *   wink?: boolean, marks?: Array<[number, number, string]>
 * }} ExpressionPart
 *   mouth: id da boca a usar; eyes: variação dos olhos; eyesOverride: troca o olho (ex.: 'happy');
 *   brow: deslocamento vertical de cada coluna da sobrancelha; lid: 1 = pálpebra meio fechada;
 *   flush: rubor forte; blush: liga o rubor; wink: olho esquerdo fechado;
 *   marks: pixels a mais [x -8..7, y 0..15, 'hex'] (lágrimas, suor), nunca sobre os olhos
 */
/**
 * Receita de roupa: campos lidos pelos pintores do tronco, braços e pernas. Tokens de cor: S1/S2 (parte
 * de cima), I1/I2 (parte de baixo), Z (sapatos), L (luvas), C/Cd (couro), M/Md (metal), O (ouro), 'skin',
 * nomes de BASE (white, dark, fur, black, lightGray, stitch) ou hexadecimal; '+' clareia e '-' escurece S1…L.
 * Campos: ver RECIPE_KEYS (ex.: shirt, sleeves 'long'|'short'|'none', sleeve, collar, vest, pauldrons
 * [cor, tamanho, pelo?], breastplate, tabard, emblem, cuff, belt, buckle, pants, pantsLength,
 * skirt [cor, comprimento 0..1, barra?], boots [cor, altura, 'metal'|'fur'?], barefoot, heels, gloves…).
 * @typedef {Record<string, any>} ClothingStyle
 */
/**
 * Roupa (top, bottom, shoes, gloves): a receita `style` vai para os pintores do pacote; `draw` (opcional)
 * desenha voxels a mais em cada parte, depois da receita: ctx.region diz qual ('torso': origem no quadril;
 * 'arm' / 'forearm': origem no ombro / cotovelo; 'leg': origem no quadril da perna; 'skirt': a saia, origem no
 * Quadril — só nas roupas com `skirt` na receita). A saia (`skirt` na receita) não fica nas pernas: é uma peça só
 * em sino presa ao Quadril (osso Saia, ver skirt.js), e as pernas dos clipes ficam limitadas ao que cabe nela.
 * @typedef {PartBase & { style: ClothingStyle, draw?: (ctx: BodyDrawContext) => void }} ClothingPart
 */
/**
 * Asas: par de ossos AsaD / AsaE nas costas (origem no topo das costas, x = side); `draw` é chamado para
 * cada lado (ctx.side), cada um no seu modelo.
 * @typedef {PartBase & { draw: (ctx: BodyDrawContext) => void }} WingsPart
 */
/**
 * Rabo: osso Rabo (origem atrás do quadril, y = 3, z = trás do tronco). Só o primeiro rabo escolhido é montado.
 * @typedef {PartBase & { draw: (ctx: BodyDrawContext) => void }} TailPart
 */
/**
 * Capa: osso Capa (origem no topo das costas, pendurada para baixo).
 * @typedef {PartBase & { draw: (ctx: BodyDrawContext) => void }} CapePart
 */
/**
 * Acessório do corpo (aljava…): voxels no modelo do tronco (origem no quadril).
 * @typedef {PartBase & { draw: (ctx: BodyDrawContext) => void }} BodyAccessoryPart
 */
/**
 * Cabeça de animal: o rosto (olhos, boca, expressões, fala) continua sendo o do personagem. Códigos de cor: f pelagem,
 * l clara, m manchas, e dentro da orelha, n nariz, h chifres, d pelagem escura, w branco.
 * @typedef {PartBase & { colors: Record<'f'|'l'|'m'|'e'|'n'|'h', string>,
 *   face?: (ax: number, y: number, x: number) => string, relief?: (ax: number, y: number, x: number) => number,
 *   coat?: (x: number, y: number, z: number) => string, hideMouth?: boolean, ear?: number[],
 *   draw?: (ctx: HeadDrawContext & { animal: Record<string, RGB> }) => void }} AnimalHeadPart
 *   colors: cores próprias (furColor, furColor2, furMarkColor, furEarColor, furNoseColor e furHornColor trocam);
 *   face: cor de cada célula do rosto (ax 0 = meio … 7 = borda, y 0 = queixo … 15); relief: quanto o focinho sai do
 *   plano do rosto (0..9); coat: cor da camada de pelo nos lados, alto e nuca; hideMouth: boca só na fala (bico);
 *   draw: orelhas, chifres, juba (no modelo do cabelo, por cima dele)
 */
/**
 * @typedef {HairPart | HeadAccessoryPart | HeadwearPart | GlassesPart | EarringsPart | EyesPart | EyebrowsPart | MouthPart | ExpressionPart |
 *   ClothingPart | WingsPart | TailPart | CapePart | BodyAccessoryPart | AnimalHeadPart} PartDefinition
 */

// ---------------------------------------------------------------------------------------
// espaço permitido de cada encaixe (voxels, [min, max) por eixo)
// ---------------------------------------------------------------------------------------
/** Caixas permitidas para as peças de voxels (coordenadas locais do modelo de cada encaixe). */
export const SLOT_BOUNDS = {
  hair:          { min: [-24, -28, -22], max: [24, 32, 18] },
  headAccessory: { min: [-16, -8, -14], max: [16, 26, 12] },
  headwear:      { min: [-20, -6, -22], max: [20, 36, 16] },
  animalHead:    { min: [-18, -8, -18], max: [18, 32, 18] },
  glasses:       { min: [-16, -8, -14], max: [16, 26, 12] },
  earrings:      { min: [-18, -8, -14], max: [18, 26, 12] },
  wings:         { min: [-24, -18, -6], max: [24, 18, 6] },
  tail:          { min: [-16, -36, -36], max: [16, 24, 6] },
  cape:          { min: [-14, -44, -6], max: [14, 6, 6] },
};
/** Área do rosto de olhos, sobrancelhas e boca (pixels). */
export const FACE_AREAS = {
  eyes: { columns: 4, yMin: 4, yMax: 9, maxRows: 6 },
  eyebrows: { columns: 4, dyMax: 2 },
  mouth: { xMin: -4, xMax: 3, yMin: 0, yMax: 3, types: 'meldg' },
};
/** Campos aceitos numa receita de roupa (ClothingStyle). */
export const RECIPE_KEYS = new Set([
  'shirt', 'vest', 'collar', 'sleeves', 'sleeve', 'pauldrons', 'breastplate', 'tabard', 'emblem', 'cuff', 'wideSleeve',
  'straps', 'scarf', 'corset', 'puffed', 'chestWrap', 'buttons', 'stripes', 'highCollar', 'mantle', 'blouse', 'sash',
  'cross', 'neckBow', 'bell', 'seams', 'bigCuff', 'neckline',
  'pants', 'belt', 'buckle', 'pantsLength', 'skirt', 'bigBuckle', 'stockingLength', 'shin', 'shinLength', 'legSeam',
  'fullSkirt', 'apron', 'boots', 'barefoot', 'heels', 'gloves', 'gloveCuff', 'bigGlove', 'bracer', 'longGlove',
]);
const EYE_CODES = '.LHSPDMGb';
const EXPRESSION_EYES = ['noBottom', 'angry', 'sad'];
const DRAWN = new Set(['hair', 'headAccessory', 'headwear', 'glasses', 'earrings', 'wings', 'tail', 'cape', 'bodyAccessory']);
const CLOTHING = new Set(['top', 'bottom', 'shoes', 'gloves']);

// configuração e medidas de exemplo para a validação (o menor e o maior corpo: baixa/estreita e alta/larga)
const SAMPLE_CONFIG = {
  skin: 'F6D2BC', hairColor: 'B5482A', eyeColor: '4E8F4F', accessoryColor: '3A2A3A', topColor1: '3F7D3A', topColor2: 'A8282C',
  bottomColor1: '3F7D3A', bottomColor2: '4A3B33', shoeColor: '8B5A2B', gloveColor: '8B5A2B', headwearColor1: '3F7D3A',
  headwearColor2: 'A8282C', mouth: 'small', eyes: 'anime', brows: 'thin', expression: 'neutral', accessories: [], breasts: true,
};
const SAMPLE_BODIES = [
  { leg: 17, torso: 13, arm: 14, tw: 8, td: 5, pw: 3, pd: 3, bw: 3, bd: 3 },
  { leg: 26, torso: 19, arm: 19, tw: 12, td: 7, pw: 5, pd: 5, bw: 4, bd: 4 },
];

// ---------------------------------------------------------------------------------------
// validação
// ---------------------------------------------------------------------------------------
const isFn = (f) => typeof f === 'function';
const isInt = (v) => Number.isInteger(v);

/** Conta os voxels fora da caixa; devolve a mensagem de erro ou null. */
function outside(voxels, box, what) {
  let n = 0, ex = null;
  for (const { x, y, z } of voxels.cells.values()) {
    if (x < box.min[0] || y < box.min[1] || z < box.min[2] || x + 1 > box.max[0] || y + 1 > box.max[1] || z + 1 > box.max[2]) { n++; ex = ex || [x, y, z]; }
  }
  return n ? `${n} voxel(s) fora do espaço ${what} (min ${box.min.join(',')} / max ${box.max.join(',')}), ex.: ${ex.join(',')}` : null;
}

/** Roda um desenho de cabeça num modelo vazio, com o contexto de exemplo. */
function sampleHead(draw, side) {
  const H = new Voxels(), cfg = SAMPLE_CONFIG;
  draw({ voxels: H, cfg, side, skin: color(cfg.skin), hairColor: hairColorFn(cfg.hairColor), color1: color(cfg.accessoryColor),
    color2: color(cfg.accessoryColor), head: HEAD_SPACE, trim: (y, keep) => trim(H, y, keep) });
  return H;
}
/** Roda um desenho do corpo num modelo vazio, para um corpo de exemplo. */
function sampleBody(draw, m, side, region) {
  const V = new Voxels(), cfg = SAMPLE_CONFIG, half = (w) => [-Math.floor(w / 2), -Math.floor(w / 2) + w];
  const [tx0, tx1] = half(m.tw), [tz0, tz1] = half(m.td);
  draw({ voxels: V, cfg, m, side, region, skin: color(cfg.skin), hairColor: hairColorFn(cfg.hairColor), color1: color(cfg.accessoryColor),
    color2: color(cfg.accessoryColor), accessories: new Set(), torso: { tx0, tx1, tz0, tz1, tL: m.torso }, recipeColor: () => color(cfg.topColor1) });
  return { V, tx0, tx1, tz0, tz1 };
}

function checkRows(rows, label, errors, codes) {
  if (!Array.isArray(rows) || !rows.length) { errors.push(`${label}: lista de linhas ausente`); return; }
  rows.forEach((l, i) => {
    if (typeof l !== 'string' || l.length !== FACE_AREAS.eyes.columns) errors.push(`${label}: linha ${i} tem de ter ${FACE_AREAS.eyes.columns} caracteres (tem ${typeof l === 'string' ? l.length : typeof l})`);
    else for (const ch of l) if (!codes.includes(ch)) { errors.push(`${label}: caractere "${ch}" desconhecido na linha ${i} (use ${codes})`); break; }
  });
}

/**
 * Confere uma definição de peça para um encaixe. Devolve a lista de erros (vazia = válida).
 * Erros: encaixe inexistente, id/nome/campos obrigatórios ausentes, desenho que falha, voxels fora do
 * espaço permitido do encaixe (SLOT_BOUNDS), pixels fora da área do rosto (FACE_AREAS), campos de
 * receita desconhecidos, id de acessório já usado em outro encaixe de acessório.
 * @param {PartSlot} slot
 * @param {PartDefinition} def
 * @returns {string[]}
 */
export function validatePart(slot, def) {
  if (!SLOTS[slot]) return [`encaixe inexistente: "${slot}" (use ${SLOT_IDS.join(', ')})`];
  if (!def || typeof def !== 'object') return ['definição ausente'];
  const d = /** @type {any} */ (def), errors = [];
  if (!d.id || typeof d.id !== 'string') errors.push('id ausente');
  if (!d.name || typeof d.name !== 'string') errors.push('nome (name) ausente');
  if (d.random !== undefined && typeof d.random !== 'boolean' && (typeof d.random !== 'object' || d.random === null)) errors.push('random tem de ser true/false ou { weight, chance, races }');
  if (d.tier !== undefined && !PART_TIERS.includes(d.tier)) errors.push(`tier: use ${PART_TIERS.join(', ')}`);
  if (d.tier === 'player' && d.random) errors.push('peça exclusiva do jogador (tier "player") não pode ser sorteável (random)');
  if (d.upgradeOf !== undefined && (typeof d.upgradeOf !== 'string' || d.upgradeOf === d.id)) errors.push('upgradeOf tem de ser o id de outra peça do encaixe');
  if (SLOTS[slot].multi && d.id) {
    const other = accessorySlot(d.id);
    if (other && other !== slot) errors.push(`id "${d.id}" já é um acessório do encaixe ${other} (os acessórios dividem cfg.accessories)`);
  }

  if (DRAWN.has(slot) || (CLOTHING.has(slot) && d.draw !== undefined)) {
    if (!isFn(d.draw)) { errors.push('draw ausente (função de desenho)'); return errors; }
  }
  try {
    if (slot === 'hair' || slot === 'headwear' || slot === 'headAccessory' || slot === 'glasses' || slot === 'earrings') {
      if (slot === 'headAccessory' && d.layer !== undefined && !Number.isFinite(d.layer)) errors.push('layer tem de ser um número');
      for (const side of (slot === 'headAccessory' || slot === 'earrings') && d.paired ? [-1, 1] : [undefined]) {
        const e = outside(sampleHead(d.draw, side), SLOT_BOUNDS[slot], `do encaixe ${slot}${side ? ` (lado ${side})` : ''}`);
        if (e) errors.push(e);
      }
    } else if (slot === 'wings' || slot === 'tail' || slot === 'cape') {
      for (const m of SAMPLE_BODIES) for (const side of slot === 'wings' ? [-1, 1] : [undefined]) {
        const e = outside(sampleBody(d.draw, m, side).V, SLOT_BOUNDS[slot], `do encaixe ${slot} (perna ${m.leg}${side ? `, lado ${side}` : ''})`);
        if (e) { errors.push(e); break; }
      }
    } else if (slot === 'bodyAccessory') {
      for (const m of SAMPLE_BODIES) {
        const { V, tx0, tx1, tz0, tz1 } = sampleBody(d.draw, m);
        const e = outside(V, { min: [tx0 - 8, -4, tz0 - 8], max: [tx1 + 8, m.torso + 10, tz1 + 8] }, `perto do tronco (perna ${m.leg})`);
        if (e) { errors.push(e); break; }
      }
    } else if (CLOTHING.has(slot)) {
      if (!d.style || typeof d.style !== 'object') errors.push('style ausente (receita da roupa; {} se só usar draw)');
      else for (const k of Object.keys(d.style)) if (!RECIPE_KEYS.has(k)) errors.push(`campo de receita desconhecido: "${k}"`);
      if (d.style && d.style.sleeves !== undefined && !['long', 'short', 'none'].includes(d.style.sleeves)) errors.push(`sleeves: use 'long', 'short' ou 'none'`);
      if (isFn(d.draw)) for (const m of SAMPLE_BODIES) for (const [region, side] of [['torso'], ['arm', -1], ['forearm', -1], ['leg', -1], ['skirt']]) {
        const { V, tx0, tx1, tz0, tz1 } = sampleBody(d.draw, m, side, region);
        const box = region === 'torso' ? { min: [tx0 - 6, -4, tz0 - 6], max: [tx1 + 6, m.torso + 6, tz1 + 6] }
          : region === 'leg' ? { min: [tx0 - 6, -m.leg - 2, tz0 - 8], max: [tx1 + 6, 4, tz1 + 8] }
          : region === 'skirt' ? { min: [tx0 - 2 * m.leg, -2 * m.leg - 8, tz0 - 2 * m.leg], max: [tx1 + 2 * m.leg, 8, tz1 + 2 * m.leg] }
          : { min: [-m.bw - 4, -m.arm - 2, -m.bd - 4], max: [m.bw + 4, 4, m.bd + 4] };
        const e = outside(V, box, `da roupa (${region}, perna ${m.leg})`);
        if (e) { errors.push(e); break; }
      }
    } else if (slot === 'eyes') {
      const A = FACE_AREAS.eyes;
      const pal = d.palette || {};
      if (typeof pal !== 'object') errors.push('palette tem de ser um objeto { código: "hex" }');
      for (const [k, v] of Object.entries(pal)) {
        if (k.length !== 1 || EYE_CODES.includes(k)) errors.push(`palette: código "${k}" inválido (1 caractere, fora de ${EYE_CODES})`);
        if (typeof v !== 'string' || !/^#?[0-9a-fA-F]{6}$/.test(v)) errors.push(`palette: cor de "${k}" tem de ser hexadecimal`);
      }
      const codes = EYE_CODES + Object.keys(pal).join('');
      if (!isInt(d.y)) errors.push('y ausente (linha de cima do olho)');
      checkRows(d.rows, 'rows', errors, codes);
      if (Array.isArray(d.rows) && isInt(d.y)) {
        if (d.rows.length > A.maxRows) errors.push(`olho com ${d.rows.length} linhas: o máximo é ${A.maxRows}`);
        if (d.y > A.yMax || d.y - d.rows.length + 1 < A.yMin) errors.push(`olho fora da área (linhas y ${d.y - d.rows.length + 1}..${d.y}; a área vai de ${A.yMin} a ${A.yMax})`);
      }
      for (const k of ['half', 'closed']) if (d[k] !== undefined) {
        checkRows(d[k], k, errors, codes);
        if (Array.isArray(d[k]) && Array.isArray(d.rows) && d[k].length !== d.rows.length) errors.push(`${k}: tem de ter o mesmo número de linhas de rows (${d.rows.length})`);
      }
      if (d.variants !== undefined) for (const [k, rows] of Object.entries(d.variants)) {
        if (!EXPRESSION_EYES.includes(k)) errors.push(`variants: "${k}" desconhecida (use ${EXPRESSION_EYES.join(', ')})`);
        checkRows(rows, 'variants.' + k, errors, codes);
        if (Array.isArray(rows) && Array.isArray(d.rows) && rows.length > d.rows.length) errors.push(`variants.${k}: mais linhas que rows`);
      }
      if (d.browY !== undefined && (!isInt(d.browY) || d.browY < A.yMax || d.browY > 12)) errors.push(`browY tem de ser inteiro entre ${A.yMax} e 12`);
    } else if (slot === 'eyebrows') {
      if (!Array.isArray(d.pixels)) errors.push('pixels ausente (lista de [coluna, linha])');
      else d.pixels.forEach((p, i) => {
        if (!Array.isArray(p) || !isInt(p[0]) || !isInt(p[1]) || p[0] < 0 || p[0] >= FACE_AREAS.eyebrows.columns || p[1] < 0 || p[1] > FACE_AREAS.eyebrows.dyMax)
          errors.push(`pixel ${i} fora da área da sobrancelha (coluna 0..3, linha 0..${FACE_AREAS.eyebrows.dyMax})`);
      });
    } else if (slot === 'mouth') {
      const A = FACE_AREAS.mouth;
      if (!Array.isArray(d.pixels) || !d.pixels.length) errors.push('pixels ausente (lista de [x, y, tipo])');
      else d.pixels.forEach((p, i) => {
        if (!Array.isArray(p) || !isInt(p[0]) || !isInt(p[1]) || p[0] < A.xMin || p[0] > A.xMax || p[1] < A.yMin || p[1] > A.yMax)
          errors.push(`pixel ${i} fora da área da boca (x ${A.xMin}..${A.xMax}, y ${A.yMin}..${A.yMax})`);
        else if (typeof p[2] !== 'string' || p[2].length !== 1 || !A.types.includes(p[2])) errors.push(`pixel ${i}: tipo "${p[2]}" desconhecido (use ${[...A.types].join(', ')})`);
      });
      if (d.keep !== undefined && !Array.isArray(d.keep)) errors.push('keep tem de ser uma lista de expressões');
      if (d.upperLip !== undefined && !['m', 'd'].includes(d.upperLip)) errors.push(`upperLip: use 'm' ou 'd'`);
      if (d.drawHead !== undefined) {
        if (!isFn(d.drawHead)) errors.push('drawHead tem de ser uma função');
        else { const e = outside(sampleHead(d.drawHead), SLOT_BOUNDS.headAccessory, 'do acessório de cabeça (drawHead)'); if (e) errors.push(e); }
      }
    } else if (slot === 'expression') {
      if (d.mouth !== undefined) {
        if (!isFn(d.mouth)) errors.push('mouth tem de ser uma função (id da boca, definição) => id');
        else if (typeof d.mouth('small', getPart('mouth', 'small')) !== 'string') errors.push('mouth tem de devolver o id de uma boca');
      }
      if (d.eyes !== undefined && !EXPRESSION_EYES.includes(d.eyes)) errors.push(`eyes: use ${EXPRESSION_EYES.join(', ')}`);
      if (d.eyesOverride !== undefined && typeof d.eyesOverride !== 'string') errors.push('eyesOverride tem de ser o id de um olho');
      if (d.brow !== undefined && (!isFn(d.brow) || !Number.isFinite(d.brow(0)))) errors.push('brow tem de ser uma função (coluna) => deslocamento');
      if (d.lid !== undefined && d.lid !== 0 && d.lid !== 1) errors.push('lid: use 0 ou 1');
      if (d.marks !== undefined && (!Array.isArray(d.marks) || d.marks.some((p) => !Array.isArray(p) || !isInt(p[0]) || !isInt(p[1]) || p[0] < -8 || p[0] > 7 || p[1] < 0 || p[1] > 15 || !/^[0-9a-fA-F]{6}$/.test(p[2])))) errors.push("marks: lista de [x -8..7, y 0..15, 'hex']");
    } else if (slot === 'animalHead' && d.id !== 'none') {
      for (const k of 'flmenh') if (!d.colors || !/^[0-9a-fA-F]{6}$/.test(d.colors[k])) errors.push(`colors.${k}: cor hexadecimal ausente`);
      if (errors.length) return errors;
      const A = Object.fromEntries([...'flmenhdw'].map((k) => [k, color(d.colors[k] || 'FFFFFF')]));
      for (let y = 0; y < 16; y++) for (let ax = 0; ax < 8; ax++) for (const x of [ax, -1 - ax]) {
        const c = d.face ? d.face(ax, y, x) : 'f', r = d.relief ? d.relief(ax, y, x) || 0 : 0;
        if (!A[c]) errors.push(`face: código "${c}" desconhecido em ${x},${y}`);
        if (!isInt(r) || r < 0 || r > 9) errors.push(`relief: use inteiros de 0 a 9 (${x},${y}: ${r})`);
      }
      if (d.draw) { const e = outside(sampleHead((c) => d.draw({ ...c, animal: A })), SLOT_BOUNDS.animalHead, 'da cabeça de animal'); if (e) errors.push(e); }
    }
  } catch (e) {
    errors.push('desenho falhou: ' + (e && e.message));
  }
  return errors;
}

// ---------------------------------------------------------------------------------------
// registro
// ---------------------------------------------------------------------------------------
/**
 * Valida e registra uma peça num encaixe; ela passa a aparecer em OPTIONS (menus do criador), em
 * listParts() e, se `random`, nos sorteios. Uma peça com o mesmo id substitui a anterior. Lança um
 * erro com a lista de problemas se for inválida.
 * @template {PartDefinition} D
 * @param {PartSlot} slot
 * @param {D} def
 * @returns {D}
 */
export function registerPart(slot, def) {
  const errors = validatePart(slot, def);
  if (errors.length) throw new Error(`peça "${def && /** @type {any} */ (def).id}" (${slot}) inválida:\n - ` + errors.join('\n - '));
  storePart(slot, def);
  return def;
}

/**
 * Tira uma peça do registro. A peça padrão de um encaixe (SLOTS[slot].fallback) não pode ser removida.
 * @param {PartSlot} slot
 * @param {string} id
 * @returns {boolean} true se existia
 */
export function unregisterPart(slot, id) {
  if (!SLOTS[slot]) throw new Error(`encaixe inexistente: "${slot}"`);
  if (SLOTS[slot].fallback === id) throw new Error(`"${id}" é a peça padrão do encaixe ${slot} e não pode ser removida`);
  return dropPart(slot, id);
}

/**
 * Peças registradas num encaixe, na ordem dos menus.
 * @param {PartSlot} slot
 * @returns {Array<{ id: string, name: string, slot: PartSlot, random: boolean, menu: boolean, tier: 'basic' | 'detailed' | 'player', upgradeOf?: string, theme?: string }>}
 */
export function listParts(slot) {
  if (!SLOTS[slot]) throw new Error(`encaixe inexistente: "${slot}"`);
  return partDefinitions(slot).map((d) => ({ id: d.id, name: d.name, slot, random: !!d.random, menu: d.menu !== false,
    tier: d.tier || 'basic', ...(d.upgradeOf ? { upgradeOf: d.upgradeOf } : {}), ...(d.theme ? { theme: d.theme } : {}) }));
}

export { getPart, SLOTS, SLOT_IDS, PART_TIERS, partTier, partAtTier };

/**
 * Troca as peças não registradas pela padrão do encaixe (com aviso) e tira da lista de acessórios os que
 * não estão registrados (com aviso). Não altera a entrada.
 * @param {object} cfg configuração (formato novo)
 * @param {string[]} [warnings] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object}
 */
export function normalizeParts(cfg, warnings) {
  const c = { ...cfg };
  const warn = (m) => (warnings ? warnings.push(m) : console.warn('[peças] ' + m));
  for (const slot of SLOT_IDS) {
    const info = SLOTS[slot];
    if (info.multi || c[info.key] === undefined) continue;
    if (!getPart(slot, c[info.key])) {
      warn(`peça "${c[info.key]}" não registrada no encaixe ${slot} (${info.label}): usando "${info.fallback}"`);
      c[info.key] = info.fallback;
    }
  }
  if (Array.isArray(c.accessories)) {
    const ok = c.accessories.filter((a) => accessorySlot(a));
    if (ok.length !== c.accessories.length) {
      for (const a of c.accessories) if (!accessorySlot(a)) warn(`acessório "${a}" não registrado: ignorado`);
      c.accessories = ok;
    }
  }
  return c;
}

/**
 * Peças de acessório escolhidas numa configuração, por encaixe, na ordem de pintura (headAccessory por
 * `layer`, os outros na ordem de registro).
 * @param {object} cfg
 * @param {PartSlot} slot um encaixe de acessório
 * @returns {any[]}
 */
export function chosenAccessories(cfg, slot) {
  const acc = new Set(cfg.accessories || []);
  const list = partDefinitions(slot).filter((d) => acc.has(d.id));
  if (slot === 'headAccessory') list.sort((a, b) => (a.layer || 0) - (b.layer || 0) || partSequence(slot, a.id) - partSequence(slot, b.id));
  return list;
}
