/** Guarda a definição (já validada). Sobrescrever mantém a posição no menu. */
export function storePart(slot: any, def: any): void;
/** Tira a definição do armazenamento. */
export function dropPart(slot: any, id: any): boolean;
/**
 * Definição registrada de uma peça (ou undefined).
 * @param {PartSlot} slot
 * @param {string} id
 */
export function getPart(slot: PartSlot, id: string): any;
/**
 * Definição da peça escolhida, ou a do `fallback` do encaixe quando ela não está registrada.
 * @param {PartSlot} slot
 * @param {string} id
 */
export function partOrFallback(slot: PartSlot, id: string): any;
/**
 * Definições registradas num encaixe, na ordem de registro.
 * @param {PartSlot} slot
 * @returns {any[]}
 */
export function partDefinitions(slot: PartSlot): any[];
/** Encaixe de acessório (headAccessory, wings, tail, cape, bodyAccessory) em que um id está registrado. */
export function accessorySlot(id: any): PartSlot;
/**
 * Pares [id, nome] de um encaixe para os menus (peças com `menu: false` ficam de fora). Para os
 * acessórios (`accessories`), todos os encaixes de acessório juntos, na ordem de registro.
 * @param {PartSlot | 'accessories'} slot
 * @returns {Array<[string, string]>}
 */
export function partOptions(slot: PartSlot | "accessories"): Array<[string, string]>;
/**
 * Nível de detalhe de uma peça ('basic' se ela não disser).
 * @param {PartSlot | 'accessories'} slot
 * @param {string} id
 * @returns {'basic' | 'detailed' | 'player'}
 */
export function partTier(slot: PartSlot | "accessories", id: string): "basic" | "detailed" | "player";
/**
 * A versão de uma peça num nível (a peça com `upgradeOf: id` e esse `tier`), ou a própria se não houver.
 * @param {PartSlot} slot
 * @param {string} id
 * @param {'basic' | 'detailed' | 'player'} tier
 * @returns {string}
 */
export function partAtTier(slot: PartSlot, id: string, tier: "basic" | "detailed" | "player"): string;
/**
 * Peças sorteáveis de um encaixe (`random` verdadeiro), na ordem do menu.
 * @param {PartSlot | 'accessories'} slot
 * @returns {Array<[string, string]>}
 */
export function randomOptions(slot: PartSlot | "accessories"): Array<[string, string]>;
/** Marca as peças registradas até agora como peças do pacote (chamado no fim de parts/builtin.js). */
export function markPackageParts(): void;
/**
 * Peças sorteáveis registradas por fora do pacote (pelo jogo), com o peso, a chance e as raças.
 * @param {PartSlot} slot
 * @param {string} [race] raça do NPC: peças com `random.races` só entram nessas raças
 * @returns {Array<{ id: string, weight: number, chance: number }>}
 */
export function extraRandomParts(slot: PartSlot, race?: string): Array<{
    id: string;
    weight: number;
    chance: number;
}>;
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
export const SLOTS: Record<PartSlot, SlotInfo>;
export const SLOT_IDS: PartSlot[];
export function partSequence(slot: any, id: any): any;
/** Níveis de detalhe das peças, do mais simples ao exclusivo do jogador. */
export const PART_TIERS: string[];
export function isPackagePart(slot: any, id: any): boolean;
/**
 * Encaixes (slots) de peça. Cada encaixe diz em que campo da configuração a peça é escolhida
 * (`key`; os acessórios dividem o campo-lista `accessories`), qual peça vale quando a escolhida
 * não existe (`fallback`) e o que precisa ser remontado quando a peça muda (`rebuilds`: malhas/ossos),
 * para a futura troca de equipamento.
 */
export type PartSlot = "hair" | "headAccessory" | "headwear" | "eyes" | "eyebrows" | "mouth" | "expression" | "glasses" | "earrings" | "top" | "bottom" | "shoes" | "gloves" | "wings" | "tail" | "cape" | "bodyAccessory" | "animalHead";
export type SlotInfo = {
    /**
     * campo da configuração
     */
    key: string;
    /**
     * true = acessório (vários ao mesmo tempo, na lista cfg.accessories)
     */
    multi: boolean;
    /**
     * peça usada quando a da configuração não está registrada (encaixes simples)
     */
    fallback?: string;
    /**
     * nome da lista em OPTIONS
     */
    options: string;
    /**
     * malhas/ossos que mudam quando a peça muda (caminho a partir do Quadril)
     */
    rebuilds: string[];
    /**
     * nome do encaixe na interface
     */
    label: string;
};
