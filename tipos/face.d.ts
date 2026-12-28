export function headGeometry(face: any, skin: any, bake: any): THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>;
/** Definição da cabeça de animal escolhida, ou null (cabeça comum). */
export function animalHeadDef(cfg: any): any;
/** Cores de uma cabeça de animal: as da configuração, ou as do animal. */
export function animalColors(cfg: any, def: any): {
    d: number[];
    w: number[];
};
/** A configuração com a pelagem no lugar da pele (a mesma, sem cabeça de animal). */
export function furConfig(cfg: any): any;
/** Normaliza o estado: piscar 0|1|2 (olhos que já são fechados, blinks: false, ignoram) e boca em MOUTH_SHAPES. */
export function normalizeState(cfg: any, state?: {}): {
    blink: number;
    mouth: any;
};
/**
 * Monta o mapa "x,y" → cor do rosto (pixels pintados na frente plana, grade 16×16, rosto em x -8..7).
 * @param {object} cfg configuração normalizada
 * @param {{ blink?: 0|1|2, mouth?: 'closed'|'ajar'|'open'|'o' }} [state] vida do rosto; vazio = rosto parado
 */
export function buildFace(cfg: object, state?: {
    blink?: 0 | 1 | 2;
    mouth?: "closed" | "ajar" | "open" | "o";
}): Map<any, any>;
/**
 * Cache das geometrias da cabeça por estado (piscar × boca) para uma configuração fixa.
 * Trocar `malha.geometry = cache.obter(estado)` não aloca nada depois que a geometria existe.
 * @param {object} cfg configuração normalizada (copiada: mudou a expressão/olhos? crie outro cache)
 * @param {THREE.ColorRepresentation|number[]} skin cor da pele do contexto (o mesmo que geometriaCabeca recebe)
 * @param {number} [bake]
 */
export function faceGeometries(cfg: object, skin: THREE.ColorRepresentation | number[], bake?: number): {
    /** Geometria do estado (criada na primeira vez). */
    get(state?: {}): THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>;
    /** Gera já todas as combinações (piscar × boca) para não haver pausa depois. */
    prepare(): /*elided*/ any;
    /** Quantas geometrias existem agora. */
    readonly size: number;
    /** Libera todas as geometrias (GPU). */
    dispose(): void;
};
export const HW: 8;
export const HC: 8;
export const CH: 3;
export const HZ: 7;
export function inHead(X: any, Y: any): boolean;
export function cellInHead(x: any, y: any, z: any): boolean;
export namespace EYES {
    namespace neutral {
        let y: number;
        let l: string[];
    }
    namespace simple {
        let y_1: number;
        export { y_1 as y };
        let l_1: string[];
        export { l_1 as l };
    }
    namespace almond {
        let y_2: number;
        export { y_2 as y };
        let l_2: string[];
        export { l_2 as l };
    }
    namespace dot {
        let y_3: number;
        export { y_3 as y };
        let l_3: string[];
        export { l_3 as l };
    }
    namespace anime {
        let y_4: number;
        export { y_4 as y };
        let l_4: string[];
        export { l_4 as l };
        export let lash: boolean;
    }
    namespace round {
        let y_5: number;
        export { y_5 as y };
        let l_5: string[];
        export { l_5 as l };
    }
    namespace feline {
        let y_6: number;
        export { y_6 as y };
        let l_6: string[];
        export { l_6 as l };
        let lash_1: boolean;
        export { lash_1 as lash };
    }
    namespace happy {
        let y_7: number;
        export { y_7 as y };
        let l_7: string[];
        export { l_7 as l };
    }
    namespace serene {
        let y_8: number;
        export { y_8 as y };
        let l_8: string[];
        export { l_8 as l };
    }
    namespace cross {
        let y_9: number;
        export { y_9 as y };
        let l_9: string[];
        export { l_9 as l };
        let lash_2: boolean;
        export { lash_2 as lash };
    }
    namespace wide {
        let y_10: number;
        export { y_10 as y };
        let l_10: string[];
        export { l_10 as l };
    }
}
export namespace BROWS {
    let thin: number[][];
    let straight: number[][];
    let thick: number[][];
    let arched: number[][];
    let short: number[][];
    let none: any[];
}
export namespace MOUTHS {
    let small: (string | number)[][];
    let smile: (string | number)[][];
    let open: (string | number)[][];
    let tusks: (string | number)[][];
    let fangs: (string | number)[][];
    let line: (string | number)[][];
    let sad: (string | number)[][];
    let tongue: (string | number)[][];
    let teeth: (string | number)[][];
    let cat: (string | number)[][];
    let laugh: (string | number)[][];
    let snarl: (string | number)[][];
    let oh: (string | number)[][];
    let drool: (string | number)[][];
    let droolSmile: (string | number)[][];
    let droolScream: (string | number)[][];
}
export namespace EXPRESSIONS {
    let neutral_1: {};
    export { neutral_1 as neutral };
    export namespace happy_1 {
        function mouth(b: any, d: any): any;
        let eyes: string;
    }
    export { happy_1 as happy };
    export namespace sad_1 {
        export function mouth_1(): string;
        export { mouth_1 as mouth };
        let eyes_1: string;
        export { eyes_1 as eyes };
        export function brow(c: any): 1 | 0;
    }
    export { sad_1 as sad };
    export namespace angry {
        export function mouth_2(b: any, d: any): any;
        export { mouth_2 as mouth };
        let eyes_2: string;
        export { eyes_2 as eyes };
        export function brow_1(c: any): 0 | -1;
        export { brow_1 as brow };
    }
    export namespace laughing {
        export function mouth_3(): string;
        export { mouth_3 as mouth };
        export let eyesOverride: string;
        export function brow_2(): number;
        export { brow_2 as brow };
        export let blush: boolean;
    }
    export namespace surprised {
        export function mouth_4(): string;
        export { mouth_4 as mouth };
        export function brow_3(): number;
        export { brow_3 as brow };
    }
    export namespace drooling {
        export function mouth_5(): string;
        export { mouth_5 as mouth };
        export function brow_4(): number;
        export { brow_4 as brow };
        export let flush: boolean;
    }
    export namespace sly {
        export function mouth_6(): string;
        export { mouth_6 as mouth };
        export let lid: number;
        export function brow_5(c: any): 0 | -1;
        export { brow_5 as brow };
        let flush_1: boolean;
        export { flush_1 as flush };
    }
    export namespace bored {
        export function mouth_7(): string;
        export { mouth_7 as mouth };
        let lid_1: number;
        export { lid_1 as lid };
    }
    export namespace crazed {
        export function mouth_8(): string;
        export { mouth_8 as mouth };
        let eyesOverride_1: string;
        export { eyesOverride_1 as eyesOverride };
        export function brow_6(): number;
        export { brow_6 as brow };
        let flush_2: boolean;
        export { flush_2 as flush };
    }
}
/** Formas da boca durante a fala (além de 'fechada', que é a boca da config/expressão). */
export const MOUTH_SHAPES: string[];
/** Cicatrizes e pinturas faciais: [id, nome], para os menus. */
export const SCAR_OPTIONS: string[][];
export const FACE_PAINT_OPTIONS: string[][];
export const SCARS: string[];
export const FACE_PAINTS: string[];
export namespace FUR_FIELDS {
    let furColor: string;
    let furColor2: string;
    let furMarkColor: string;
    let furEarColor: string;
    let furNoseColor: string;
    let furHornColor: string;
}
export function animalDepth(def: any): (x: any, y: any) => any;
export function expressionDef(cfg: any): any;
export function eyeStyle(cfg: any): any;
export function eyeDef(cfg: any): any;
import * as THREE from 'three';
