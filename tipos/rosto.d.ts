export function geometriaCabeca(rosto: any, pele: any, assar: any): THREE.BufferGeometry<THREE.NormalBufferAttributes>;
export function montarRosto(cfg: any): Map<any, any>;
export const HW: 8;
export const HC: 8;
export const CH: 3;
export const HZ: 7;
export function naCabeca(X: any, Y: any): boolean;
export function celulaNaCabeca(x: any, y: any, z: any): boolean;
export namespace OLHOS {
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
        export let cilio: boolean;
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
        let cilio_1: boolean;
        export { cilio_1 as cilio };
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
}
export namespace SOBRANCELHAS {
    let fina: number[][];
    let reta: number[][];
    let grossa: number[][];
    let arqueada: number[][];
    let curta: number[][];
    let nenhuma: any[];
}
export namespace BOCAS {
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
}
export namespace EXPRESSOES {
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
        export function sob(c: any): 1 | 0;
    }
    export { triste_1 as triste };
    export namespace raiva {
        export function boca_2(b: any): "presas" | "bravo";
        export { boca_2 as boca };
        let olhos_2: string;
        export { olhos_2 as olhos };
        export function sob_1(c: any): 0 | -1;
        export { sob_1 as sob };
    }
    export namespace rindo {
        export function boca_3(): string;
        export { boca_3 as boca };
        export let trocaOlhos: string;
        export function sob_2(): number;
        export { sob_2 as sob };
    }
    export namespace surpreso {
        export function boca_4(): string;
        export { boca_4 as boca };
        export function sob_3(): number;
        export { sob_3 as sob };
    }
}
import * as THREE from 'three';
