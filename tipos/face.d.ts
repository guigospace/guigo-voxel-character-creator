export function headGeometry(face: any, pele: any, bake: any): THREE.BufferGeometry<THREE.NormalBufferAttributes>;
/** Normaliza o estado: piscar 0|1|2 (olhos que já são fechados ignoram) e boca em MOUTH_SHAPES. */
export function normalizeState(cfg: any, state?: {}): {
    blink: number;
    boca: any;
};
/**
 * Monta o mapa "x,y" → cor do rosto (pixels pintados na frente plana, grade 16×16, rosto em x -8..7).
 * @param {object} cfg configuração normalizada
 * @param {{ blink?: 0|1|2, boca?: 'fechada'|'entreaberta'|'aberta'|'o' }} [state] vida do rosto; vazio = rosto parado
 */
export function buildFace(cfg: object, state?: {
    blink?: 0 | 1 | 2;
    boca?: "fechada" | "entreaberta" | "aberta" | "o";
}): Map<any, any>;
/**
 * Cache das geometrias da cabeça por estado (piscar × boca) para uma configuração fixa.
 * Trocar `malha.geometry = cache.obter(estado)` não aloca nada depois que a geometria existe.
 * @param {object} cfg configuração normalizada (copiada: mudou a expressão/olhos? crie outro cache)
 * @param {THREE.ColorRepresentation|number[]} pele cor da pele do contexto (o mesmo que geometriaCabeca recebe)
 * @param {number} [bake]
 */
export function faceGeometries(cfg: object, pele: THREE.ColorRepresentation | number[], bake?: number): {
    /** Geometria do estado (criada na primeira vez). */
    get(state?: {}): THREE.BufferGeometry<THREE.NormalBufferAttributes>;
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
    namespace neutro {
        let y: number;
        let l: string[];
    }
    namespace simples {
        let y_1: number;
        export { y_1 as y };
        let l_1: string[];
        export { l_1 as l };
    }
    namespace amendoado {
        let y_2: number;
        export { y_2 as y };
        let l_2: string[];
        export { l_2 as l };
    }
    namespace pontinho {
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
    namespace redondo {
        let y_5: number;
        export { y_5 as y };
        let l_5: string[];
        export { l_5 as l };
    }
    namespace felino {
        let y_6: number;
        export { y_6 as y };
        let l_6: string[];
        export { l_6 as l };
        let lash_1: boolean;
        export { lash_1 as lash };
    }
    namespace feliz {
        let y_7: number;
        export { y_7 as y };
        let l_7: string[];
        export { l_7 as l };
    }
    namespace sereno {
        let y_8: number;
        export { y_8 as y };
        let l_8: string[];
        export { l_8 as l };
    }
    namespace cruz {
        let y_9: number;
        export { y_9 as y };
        let l_9: string[];
        export { l_9 as l };
        let lash_2: boolean;
        export { lash_2 as lash };
    }
    namespace arregalado {
        let y_10: number;
        export { y_10 as y };
        let l_10: string[];
        export { l_10 as l };
    }
}
export namespace BROWS {
    let fina: number[][];
    let reta: number[][];
    let grossa: number[][];
    let arqueada: number[][];
    let curta: number[][];
    let nenhuma: any[];
}
export namespace MOUTHS {
    let pequena: (string | number)[][];
    let sorriso: (string | number)[][];
    let aberta: (string | number)[][];
    let presas: (string | number)[][];
    let caninos: (string | number)[][];
    let linha: (string | number)[][];
    let triste: (string | number)[][];
    let lingua: (string | number)[][];
    let dentes: (string | number)[][];
    let gato: (string | number)[][];
    let risada: (string | number)[][];
    let bravo: (string | number)[][];
    let oh: (string | number)[][];
    let baba: (string | number)[][];
    let sorrisoBaba: (string | number)[][];
    let gritoBaba: (string | number)[][];
}
export namespace EXPRESSIONS {
    let neutro_1: {};
    export { neutro_1 as neutro };
    export namespace feliz_1 {
        function boca(b: any): any;
        let olhos: string;
    }
    export { feliz_1 as feliz };
    export namespace triste_1 {
        export function boca_1(): string;
        export { boca_1 as boca };
        let olhos_1: string;
        export { olhos_1 as olhos };
        export function brow(c: any): 0 | 1;
    }
    export { triste_1 as triste };
    export namespace raiva {
        export function boca_2(b: any): "presas" | "bravo";
        export { boca_2 as boca };
        let olhos_2: string;
        export { olhos_2 as olhos };
        export function brow_1(c: any): 0 | -1;
        export { brow_1 as brow };
    }
    export namespace rindo {
        export function boca_3(): string;
        export { boca_3 as boca };
        export let eyesOverride: string;
        export function brow_2(): number;
        export { brow_2 as brow };
    }
    export namespace surpreso {
        export function boca_4(): string;
        export { boca_4 as boca };
        export function brow_3(): number;
        export { brow_3 as brow };
    }
    export namespace babando {
        export function boca_5(): string;
        export { boca_5 as boca };
        export function brow_4(): number;
        export { brow_4 as brow };
        export let flush: boolean;
    }
    export namespace malicia {
        export function boca_6(): string;
        export { boca_6 as boca };
        export let lid: number;
        export function brow_5(c: any): 0 | -1;
        export { brow_5 as brow };
        let flush_1: boolean;
        export { flush_1 as flush };
    }
    export namespace tedio {
        export function boca_7(): string;
        export { boca_7 as boca };
        let lid_1: number;
        export { lid_1 as lid };
    }
    export namespace loucura {
        export function boca_8(): string;
        export { boca_8 as boca };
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
export const SCARS: string[];
export const FACE_PAINTS: string[];
export function eyeStyle(cfg: any): any;
import * as THREE from 'three';
