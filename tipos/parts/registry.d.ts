/**
 * Confere uma definição de peça para um encaixe. Devolve a lista de erros (vazia = válida).
 * Erros: encaixe inexistente, id/nome/campos obrigatórios ausentes, desenho que falha, voxels fora do
 * espaço permitido do encaixe (SLOT_BOUNDS), pixels fora da área do rosto (FACE_AREAS), campos de
 * receita desconhecidos, id de acessório já usado em outro encaixe de acessório.
 * @param {PartSlot} slot
 * @param {PartDefinition} def
 * @returns {string[]}
 */
export function validatePart(slot: PartSlot, def: PartDefinition): string[];
/**
 * Valida e registra uma peça num encaixe; ela passa a aparecer em OPTIONS (menus do criador), em
 * listParts() e, se `random`, nos sorteios. Uma peça com o mesmo id substitui a anterior. Lança um
 * erro com a lista de problemas se for inválida.
 * @template {PartDefinition} D
 * @param {PartSlot} slot
 * @param {D} def
 * @returns {D}
 */
export function registerPart<D extends PartDefinition>(slot: PartSlot, def: D): D;
/**
 * Tira uma peça do registro. A peça padrão de um encaixe (SLOTS[slot].fallback) não pode ser removida.
 * @param {PartSlot} slot
 * @param {string} id
 * @returns {boolean} true se existia
 */
export function unregisterPart(slot: PartSlot, id: string): boolean;
/**
 * Peças registradas num encaixe, na ordem dos menus.
 * @param {PartSlot} slot
 * @returns {Array<{ id: string, name: string, slot: PartSlot, random: boolean, menu: boolean, tier: 'basic' | 'detailed' | 'player', upgradeOf?: string, theme?: string }>}
 */
export function listParts(slot: PartSlot): Array<{
    id: string;
    name: string;
    slot: PartSlot;
    random: boolean;
    menu: boolean;
    tier: "basic" | "detailed" | "player";
    upgradeOf?: string;
    theme?: string;
}>;
/**
 * Troca as peças não registradas pela padrão do encaixe (com aviso) e tira da lista de acessórios os que
 * não estão registrados (com aviso). Não altera a entrada.
 * @param {object} cfg configuração (formato novo)
 * @param {string[]} [warnings] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object}
 */
export function normalizeParts(cfg: object, warnings?: string[]): object;
/**
 * Peças de acessório escolhidas numa configuração, por encaixe, na ordem de pintura (headAccessory por
 * `layer`, os outros na ordem de registro).
 * @param {object} cfg
 * @param {PartSlot} slot um encaixe de acessório
 * @returns {any[]}
 */
export function chosenAccessories(cfg: object, slot: PartSlot): any[];
export namespace SLOT_BOUNDS {
    namespace hair {
        let min: number[];
        let max: number[];
    }
    namespace headAccessory {
        let min_1: number[];
        export { min_1 as min };
        let max_1: number[];
        export { max_1 as max };
    }
    namespace headwear {
        let min_2: number[];
        export { min_2 as min };
        let max_2: number[];
        export { max_2 as max };
    }
    namespace animalHead {
        let min_3: number[];
        export { min_3 as min };
        let max_3: number[];
        export { max_3 as max };
    }
    namespace glasses {
        let min_4: number[];
        export { min_4 as min };
        let max_4: number[];
        export { max_4 as max };
    }
    namespace earrings {
        let min_5: number[];
        export { min_5 as min };
        let max_5: number[];
        export { max_5 as max };
    }
    namespace wings {
        let min_6: number[];
        export { min_6 as min };
        let max_6: number[];
        export { max_6 as max };
    }
    namespace tail {
        let min_7: number[];
        export { min_7 as min };
        let max_7: number[];
        export { max_7 as max };
    }
    namespace cape {
        let min_8: number[];
        export { min_8 as min };
        let max_8: number[];
        export { max_8 as max };
    }
}
export namespace FACE_AREAS {
    namespace eyes {
        let columns: number;
        let yMin: number;
        let yMax: number;
        let maxRows: number;
    }
    namespace eyebrows {
        let columns_1: number;
        export { columns_1 as columns };
        export let dyMax: number;
    }
    namespace mouth {
        export let xMin: number;
        export let xMax: number;
        let yMin_1: number;
        export { yMin_1 as yMin };
        let yMax_1: number;
        export { yMax_1 as yMax };
        export let types: string;
    }
}
/** Campos aceitos numa receita de roupa (ClothingStyle). */
export const RECIPE_KEYS: Set<string>;
export type PartSlot = import("./store.js").PartSlot;
/**
 * cor como o motor usa (0..1)
 */
export type RGB = [number, number, number];
export type HairColorFn = (x: number, y: number, z: number, strand?: number, tip?: boolean) => RGB;
/**
 * weight: peso entre as opções do encaixe (cabelo, olhos, sobrancelha, boca, chapéu), padrão 1;
 * chance: probabilidade de um acessório aparecer num NPC (padrão 0.15); races: só estas raças de NPC.
 */
export type PartRandom = boolean | {
    weight?: number;
    chance?: number;
    races?: string[];
};
/**
 * Campos comuns a todas as peças.
 */
export type PartBase = {
    /**
     * identificador salvo no JSON (ex.: 'spiralHorns')
     */
    id: string;
    /**
     * texto da interface (em português)
     */
    name: string;
    /**
     * entra nos sorteios (padrão: não)
     */
    random?: PartRandom;
    /**
     * nível de detalhe (padrão 'basic'): 'detailed' = versão para NPCs com
     * `detail: 'detailed'`; 'player' = exclusiva do jogador e de personagens importantes (não pode ter `random`).
     * O jogador pode usar peças de qualquer nível
     */
    tier?: "basic" | "detailed" | "player";
    /**
     * tema da peça (os menus podem agrupar por ele): 'modern' = mundo moderno; 'underwear' = roupas íntimas
     */
    theme?: "modern" | "underwear";
    /**
     * id da peça mais simples (do mesmo encaixe) de que esta é a versão melhor
     */
    upgradeOf?: string;
    /**
     * false = não aparece nos menus (ex.: bocas que só as expressões usam)
     */
    menu?: boolean;
};
/**
 * Espaço da cabeça (coordenadas locais da cabeça, em voxels): x -8..8, y 0..16 (queixo → topo),
 * z -7..7, frente plana (o rosto) em z = 7.
 */
export type HeadSpace = {
    /**
     * meia largura (8)
     */
    HW: number;
    /**
     * centro vertical (8)
     */
    HC: number;
    /**
     * chanfro das quinas (3)
     */
    CH: number;
    /**
     * meia profundidade (7)
     */
    HZ: number;
    /**
     * célula dentro da cabeça (é apagada no fim)
     */
    cellInHead: (x: number, y: number, z: number) => boolean;
    /**
     * célula na vizinhança 26 da cabeça
     */
    touchesHead: (x: number, y: number, z: number) => boolean;
    /**
     *   distância a uma caixa arredondada centrada na cabeça (<= 0 = dentro)
     */
    headSdf: (x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number) => number;
    /**
     * célula da franja (camadas z = 7 e 8)
     */
    inBangs: (x: number, y: number, z: number) => boolean;
};
/**
 * Contexto de desenho no modelo do cabelo (encaixes hair, headAccessory, headwear e mouth.drawHead).
 * Ordem de pintura: cabelo → mecha (streakColor) → acessórios de cabeça (por `layer`) → presas da boca →
 * chapéu (que corta o que estiver por cima com `trim`). No fim, as células dentro da cabeça são apagadas.
 */
export type HeadDrawContext = {
    /**
     * modelo do cabelo (coordenadas locais da cabeça)
     */
    voxels: Voxels;
    /**
     * configuração normalizada do personagem
     */
    cfg: object;
    /**
     * lado, para peças com `paired` (-1 direito = -x, +1 esquerdo)
     */
    side?: -1 | 1;
    /**
     * cor da pele
     */
    skin: RGB;
    /**
     * cor do cabelo num ponto (degradê, brilho e pontas; strand muda a mecha)
     */
    hairColor: HairColorFn;
    /**
     * cor principal: accessoryColor (acessórios), headwearColor1 (chapéus), hairColor (cabelos)
     */
    color1: RGB;
    /**
     * segunda cor: accessoryColor2 (ou a primeira), headwearColor2, hairColor2 (ou a primeira)
     */
    color2: RGB;
    /**
     * medidas e funções da cabeça
     */
    head: HeadSpace;
    /**
     *   apaga o que já está no modelo da altura yMin para cima (menos o que `keep` guardar): chapéus usam para cortar o cabelo
     */
    trim: (yMin: number, keep?: (x: number, y: number, z: number) => boolean) => void;
};
/**
 * Medidas do corpo em voxels (as mesmas de `createCharacter(...).measurements`).
 */
export type BodyMeasurements = {
    leg: number;
    torso: number;
    arm: number;
    tw: number;
    td: number;
    pw: number;
    pd: number;
    bw: number;
    bd: number;
};
/**
 * Contexto de desenho das peças do corpo (wings, tail, cape, bodyAccessory e o `draw` das roupas).
 */
export type BodyDrawContext = {
    /**
     * modelo da parte (coordenadas locais ao osso, ver cada encaixe)
     */
    voxels: Voxels;
    /**
     * configuração normalizada
     */
    cfg: object;
    /**
     * medidas do corpo
     */
    m: BodyMeasurements;
    /**
     * lado (asas, braços e pernas): -1 direito, +1 esquerdo
     */
    side?: -1 | 1;
    /**
     * cor da pele
     */
    skin: RGB;
    /**
     * cor do cabelo (rabos de pelo usam)
     */
    hairColor: HairColorFn;
    /**
     * accessoryColor (nas roupas: topColor1 / bottomColor1 / shoeColor / gloveColor)
     */
    color1: RGB;
    /**
     * accessoryColor2 ou a primeira (nas roupas: topColor2 / bottomColor2 / a mesma)
     */
    color2: RGB;
    /**
     * acessórios escolhidos (para combinar peças)
     */
    accessories: Set<string>;
    /**
     * caixa do tronco
     * (x tx0..tx1, z tz0..tz1, altura tL; origem no quadril)
     */
    torso: {
        tx0: number;
        tx1: number;
        tz0: number;
        tz1: number;
        tL: number;
    };
    /**
     * cor de um campo da receita da roupa (ver ClothingStyle)
     */
    recipeColor: (token: string) => RGB | null;
    /**
     * só nas roupas: qual parte está sendo desenhada
     */
    region?: "torso" | "arm" | "forearm" | "leg" | "skirt";
};
/**
 * Cabelo. Desenha no modelo do cabelo; deve cobrir trás e laterais da cabeça (use `head.touchesHead`,
 * a vizinhança 26) e deixar a franja nas camadas z = 7 e 8.
 */
export type HairPart = PartBase & {
    draw: (ctx: HeadDrawContext) => void;
};
/**
 * ear: onde o brinco se prende na orelha, [x para fora, y, z]
 *   paired: draw é chamado duas vezes, side = -1 e depois +1; layer: ordem de pintura (maior pinta por cima; padrão 0)
 */
export type HeadAccessoryPart = PartBase & {
    draw: (ctx: HeadDrawContext & {
        muzzle?: ((x: number, y: number) => number) | null;
    }) => void;
    paired?: boolean;
    layer?: number;
    fitsMuzzle?: boolean;
    ear?: number[];
};
/**
 * Chapéu / capacete: desenha depois do cabelo e corta o cabelo que ficaria por cima (`trim`).
 */
export type HeadwearPart = PartBase & {
    draw: (ctx: HeadDrawContext) => void;
};
/**
 * Óculos: desenha depois do chapéu, na camada z = 8 (uma à frente do rosto, que é o plano z = 7), com a cor
 * `glassesColor` em color1. Os voxels do chapéu têm prioridade (não são sobrescritos); elmo e capuz escondem os
 * óculos do pacote. Deixe a abertura do olho (x -7..-3 e 2..6, y 4..8) vazada para não esconder a expressão.
 */
export type GlassesPart = PartBase & {
    draw: (ctx: HeadDrawContext) => void;
};
/**
 * Brincos: um lado por chamada (`paired`: side -1 direito, +1 esquerdo), depois dos acessórios de cabeça e do
 * chapéu, com a cor `earringsColor` em color1. A orelha élfica (voxels em x -9..-14, z -2..-1) já está no modelo.
 */
export type EarringsPart = PartBase & {
    draw: (ctx: HeadDrawContext) => void;
    paired?: boolean;
};
/**
 * lash: cílio extra na lateral; blinks: false = olho já fechado (não pisca); browY: linha da sobrancelha;
 * half / closed: estados do piscar prontos (mesmo número de linhas; sem eles, são calculados);
 * variants: linhas para as expressões (feliz = noBottom, com raiva = angry, triste = sad; sem elas, calculadas);
 * palette: cores fixas extras ('X': 'hex')
 */
export type EyesPart = PartBase & {
    y: number;
    rows: string[];
    lash?: boolean;
    blinks?: boolean;
    browY?: number;
    half?: string[];
    closed?: string[];
    variants?: {
        noBottom?: string[];
        angry?: string[];
        sad?: string[];
    };
    palette?: Record<string, string>;
};
/**
 * Sobrancelha: pixels [coluna 0 (fora) … 3 (dentro), linhas acima da base 0..2], espelhados.
 */
export type EyebrowsPart = PartBase & {
    pixels: Array<[number, number]>;
};
/**
 * keep: expressões que não trocam esta boca (ex.: ['happy', 'angry']); upperLip: lábio de cima na fala
 * ('d' = dentes à mostra); drawHead: voxels que saem do rosto (presas), no modelo do cabelo
 */
export type MouthPart = PartBase & {
    pixels: Array<[number, number, string]>;
    keep?: string[];
    upperLip?: "m" | "d";
    drawHead?: (ctx: HeadDrawContext) => void;
};
/**
 * mouth: id da boca a usar; eyes: variação dos olhos; eyesOverride: troca o olho (ex.: 'happy');
 * brow: deslocamento vertical de cada coluna da sobrancelha; lid: 1 = pálpebra meio fechada;
 * flush: rubor forte; blush: liga o rubor; wink: olho esquerdo fechado;
 * marks: pixels a mais [x -8..7, y 0..15, 'hex'] (lágrimas, suor), nunca sobre os olhos
 */
export type ExpressionPart = PartBase & {
    mouth?: (mouthId: string, mouthDef: MouthPart | undefined) => string;
    eyes?: "noBottom" | "angry" | "sad";
    eyesOverride?: string;
    brow?: (column: number) => number;
    lid?: 0 | 1;
    flush?: boolean;
    blush?: boolean;
    wink?: boolean;
    marks?: Array<[number, number, string]>;
};
/**
 * Receita de roupa: campos lidos pelos pintores do tronco, braços e pernas. Tokens de cor: S1/S2 (parte
 * de cima), I1/I2 (parte de baixo), Z (sapatos), L (luvas), C/Cd (couro), M/Md (metal), O (ouro), 'skin',
 * nomes de BASE (white, dark, fur, black, lightGray, stitch) ou hexadecimal; '+' clareia e '-' escurece S1…L.
 * Campos: ver RECIPE_KEYS (ex.: shirt, sleeves 'long'|'short'|'none', sleeve, collar, vest, pauldrons
 * [cor, tamanho, pelo?], breastplate, tabard, emblem, cuff, belt, buckle, pants, pantsLength,
 * skirt [cor, comprimento 0..1, barra?], boots [cor, altura, 'metal'|'fur'?], barefoot, heels, gloves…).
 */
export type ClothingStyle = Record<string, any>;
/**
 * Roupa (top, bottom, shoes, gloves): a receita `style` vai para os pintores do pacote; `draw` (opcional)
 * desenha voxels a mais em cada parte, depois da receita: ctx.region diz qual ('torso': origem no quadril;
 * 'arm' / 'forearm': origem no ombro / cotovelo; 'leg': origem no quadril da perna; 'skirt': a saia, origem no
 * Quadril — só nas roupas com `skirt` na receita). A saia (`skirt` na receita) não fica nas pernas: é uma peça só
 * em sino presa ao Quadril (osso Saia, ver skirt.js), e as pernas dos clipes ficam limitadas ao que cabe nela.
 */
export type ClothingPart = PartBase & {
    style: ClothingStyle;
    draw?: (ctx: BodyDrawContext) => void;
};
/**
 * Asas: par de ossos AsaD / AsaE nas costas (origem no topo das costas, x = side); `draw` é chamado para
 * cada lado (ctx.side), cada um no seu modelo.
 */
export type WingsPart = PartBase & {
    draw: (ctx: BodyDrawContext) => void;
};
/**
 * Rabo: osso Rabo (origem atrás do quadril, y = 3, z = trás do tronco). Só o primeiro rabo escolhido é montado.
 */
export type TailPart = PartBase & {
    draw: (ctx: BodyDrawContext) => void;
};
/**
 * Capa: osso Capa (origem no topo das costas, pendurada para baixo).
 */
export type CapePart = PartBase & {
    draw: (ctx: BodyDrawContext) => void;
};
/**
 * Acessório do corpo (aljava…): voxels no modelo do tronco (origem no quadril).
 */
export type BodyAccessoryPart = PartBase & {
    draw: (ctx: BodyDrawContext) => void;
};
/**
 * colors: cores próprias (furColor, furColor2, furMarkColor, furEarColor, furNoseColor e furHornColor trocam);
 * face: cor de cada célula do rosto (ax 0 = meio … 7 = borda, y 0 = queixo … 15); relief: quanto o focinho sai do
 * plano do rosto (0..9); coat: cor da camada de pelo nos lados, alto e nuca; hideMouth: boca só na fala (bico);
 * draw: orelhas, chifres, juba (no modelo do cabelo, por cima dele)
 */
export type AnimalHeadPart = PartBase & {
    colors: Record<"f" | "l" | "m" | "e" | "n" | "h", string>;
    face?: (ax: number, y: number, x: number) => string;
    relief?: (ax: number, y: number, x: number) => number;
    coat?: (x: number, y: number, z: number) => string;
    hideMouth?: boolean;
    ear?: number[];
    draw?: (ctx: HeadDrawContext & {
        animal: Record<string, RGB>;
    }) => void;
};
export type PartDefinition = HairPart | HeadAccessoryPart | HeadwearPart | GlassesPart | EarringsPart | EyesPart | EyebrowsPart | MouthPart | ExpressionPart | ClothingPart | WingsPart | TailPart | CapePart | BodyAccessoryPart | AnimalHeadPart;
import { getPart } from './store.js';
import { SLOTS } from './store.js';
import { SLOT_IDS } from './store.js';
import { PART_TIERS } from './store.js';
import { partTier } from './store.js';
import { partAtTier } from './store.js';
import { Voxels } from 'guigo-voxel-engine';
export { getPart, SLOTS, SLOT_IDS, PART_TIERS, partTier, partAtTier };
