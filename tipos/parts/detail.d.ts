/** Poucos tons: 5 faixas de altura, com a borda desencontrada por mecha, e 2 brilhos de mecha. */
export function dtMidTone(cfg: any): (lock: any, y: any) => number[];
export function dtShell(H: any, paint: any, cond: any, g?: number): void;
/** Franja em duas camadas: [x0, largura, ponta]. */
export function dtBangs(H: any, paint: any, locks: any, layer?: number): void;
/** Mechas da frente, caindo sobre os ombros (blocos retos nos NPCs, onda no jogador). */
export function dtFrontLocks(H: any, paint: any, end: any, wavy: any): void;
export function dtBow(H: any, c: any, y: any, z: any, big: any): void;
export function dtBounds(V: any): {
    x0: number;
    y0: number;
    z0: number;
    x1: number;
    y1: number;
    z1: number;
};
/** Limites de cada fileira da saia. */
export function dtRows(V: any): Map<any, any>;
/** Pregas verticais (juntam na vertical) e barras. bands: [altura a partir da barra, cor] */
export function dtPleats(V: any, c: any, width: any, bands: any): {
    rows: Map<any, any>;
    y0: number;
};
/** @type {Array<[string, any]>} [encaixe, definição], na ordem dos menus */
export const DETAIL_PARTS: Array<[string, any]>;
export const DT_GOLD: "D9AE3C";
export const DT_WHITE: "EFE9DC";
export const DT_LEATHER: "7A4E28";
export function dtLight(c: any, t: any): number[];
export function dtLock(x: any, z: any): number;
export const DT_BANGS: number[][];
export function DT_COVER(x: any, y: any, z: any): boolean;
