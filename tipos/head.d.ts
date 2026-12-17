export function headSdf(x: any, y: any, z: any, hx: any, hy: any, hz: any, r: any): number;
export function hairColorFn(base: any, base2: any): (x: any, y: any, z: any, strand?: number, tip?: boolean) => number[];
export function hairStreak(H: any, cfg: any): void;
export function headAccessories(H: any, cfg: any, hc: any): void;
export function trim(H: any, yMin: any, keep: any): void;
export function touchesHead(x: any, y: any, z: any): boolean;
export namespace HAIRSTYLES {
    function careca(): void;
    function curto(H: any, hc: any): void;
    function espetado(H: any, hc: any, cfg: any): void;
    function chanel(H: any, hc: any): void;
    function longo(H: any, hc: any): void;
    function rabo(H: any, hc: any, cfg: any): void;
    function chiquinhas(H: any, hc: any, cfg: any): void;
    function coque(H: any, hc: any, cfg: any): void;
    function moicano(H: any, hc: any): void;
    function cacheado(H: any, hc: any): void;
    function volumoso(H: any, hc: any, cfg: any): void;
    function tranca(H: any, hc: any, cfg: any): void;
}
export function inBangs(x: any, y: any, z: any): boolean;
export namespace HEADWEAR {
    function nenhum(): void;
    function chapeuMago(H: any, c1: any, c2: any): void;
    function chapeuCacador(H: any, c1: any, c2: any): void;
    function capuz(H: any, c1: any): void;
    function elmo(H: any, c1: any, c2: any): void;
    function elmoViking(H: any, c1: any, c2: any): void;
    function coroa(H: any, c1: any, c2: any): void;
    function bandana(H: any, c1: any): void;
}
