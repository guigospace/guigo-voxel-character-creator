export function headSdf(x: any, y: any, z: any, hx: any, hy: any, hz: any, r: any): number;
export function hairColorFn(base: any, base2: any): (x: any, y: any, z: any, strand?: number, tip?: boolean) => number[];
export function hairStreak(H: any, cfg: any): void;
export function tusksVoxels(H: any): void;
export function trim(H: any, yMin: any, keep: any): void;
export function touchesHead(x: any, y: any, z: any): boolean;
export namespace HAIRSTYLES {
    function bald(): void;
    function short(H: any, hc: any): void;
    function spiky(H: any, hc: any, cfg: any): void;
    function bob(H: any, hc: any): void;
    function long(H: any, hc: any): void;
    function ponytail(H: any, hc: any, cfg: any): void;
    function pigtails(H: any, hc: any, cfg: any): void;
    function bun(H: any, hc: any, cfg: any): void;
    function mohawk(H: any, hc: any): void;
    function curly(H: any, hc: any): void;
    function voluminous(H: any, hc: any, cfg: any): void;
    function braid(H: any, hc: any, cfg: any): void;
}
export namespace HEAD_ACCESSORIES {
    function elfEars(H: any, cfg: any, hc: any, s: any): void;
    function catEars(H: any, cfg: any, hc: any, s: any): void;
    function horns(H: any, cfg: any, hc: any, s: any): void;
    function curvedHorns(H: any, cfg: any, hc: any, s: any): void;
    function ramHorns(H: any, cfg: any, hc: any, s: any): void;
    function beard(H: any, cfg: any, hc: any): void;
}
export function inBangs(x: any, y: any, z: any): boolean;
export namespace HEADWEAR {
    function none(): void;
    function wizardHat(H: any, c1: any, c2: any): void;
    function hunterHat(H: any, c1: any, c2: any): void;
    function hood(H: any, c1: any): void;
    function helmet(H: any, c1: any, c2: any): void;
    function vikingHelmet(H: any, c1: any, c2: any): void;
    function crown(H: any, c1: any, c2: any): void;
    function bandana(H: any, c1: any): void;
}
export namespace HEAD_SPACE {
    export { HW };
    export { HC };
    export { CH };
    export { HZ };
    export { cellInHead };
    export { touchesHead };
    export { headSdf };
    export { inBangs };
}
import { HW } from './face.js';
import { HC } from './face.js';
import { CH } from './face.js';
import { HZ } from './face.js';
import { cellInHead } from './face.js';
