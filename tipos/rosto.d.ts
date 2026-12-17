export function geometriaCabeca(rosto: any, pele: any, assar: any): THREE.BufferGeometry<THREE.NormalBufferAttributes>;
/** Normaliza o estado: piscar 0|1|2 (olhos que já são fechados ignoram) e boca em FORMAS_BOCA. */
export function normalizarEstado(cfg: any, estado?: {}): {
    piscar: number;
    boca: any;
};
/**
 * Monta o mapa "x,y" → cor do rosto (pixels pintados na frente plana, grade 16×16, rosto em x -8..7).
 * @param {object} cfg configuração normalizada
 * @param {{ piscar?: 0|1|2, boca?: 'fechada'|'entreaberta'|'aberta'|'o' }} [estado] vida do rosto; vazio = rosto parado
 */
export function montarRosto(cfg: object, estado?: {
    piscar?: 0 | 1 | 2;
    boca?: "fechada" | "entreaberta" | "aberta" | "o";
}): Map<any, any>;
/**
 * Cache das geometrias da cabeça por estado (piscar × boca) para uma configuração fixa.
 * Trocar `malha.geometry = cache.obter(estado)` não aloca nada depois que a geometria existe.
 * @param {object} cfg configuração normalizada (copiada: mudou a expressão/olhos? crie outro cache)
 * @param {THREE.ColorRepresentation|number[]} pele cor da pele do contexto (o mesmo que geometriaCabeca recebe)
 * @param {number} [assar]
 */
export function geometriasRosto(cfg: object, pele: THREE.ColorRepresentation | number[], assar?: number): {
    /** Geometria do estado (criada na primeira vez). */
    obter(estado?: {}): THREE.BufferGeometry<THREE.NormalBufferAttributes>;
    /** Gera já todas as combinações (piscar × boca) para não haver pausa depois. */
    preparar(): /*elided*/ any;
    /** Quantas geometrias existem agora. */
    readonly tamanho: number;
    /** Libera todas as geometrias (GPU). */
    dispose(): void;
};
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
    namespace cruz {
        let y_9: number;
        export { y_9 as y };
        let l_9: string[];
        export { l_9 as l };
        let cilio_2: boolean;
        export { cilio_2 as cilio };
    }
    namespace arregalado {
        let y_10: number;
        export { y_10 as y };
        let l_10: string[];
        export { l_10 as l };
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
    let baba: (string | number)[][];
    let sorrisoBaba: (string | number)[][];
    let gritoBaba: (string | number)[][];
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
    export namespace babando {
        export function boca_5(): string;
        export { boca_5 as boca };
        export function sob_4(): number;
        export { sob_4 as sob };
        export let corar: boolean;
    }
    export namespace malicia {
        export function boca_6(): string;
        export { boca_6 as boca };
        export let palpebra: number;
        export function sob_5(c: any): 0 | -1;
        export { sob_5 as sob };
        let corar_1: boolean;
        export { corar_1 as corar };
    }
    export namespace tedio {
        export function boca_7(): string;
        export { boca_7 as boca };
        let palpebra_1: number;
        export { palpebra_1 as palpebra };
    }
    export namespace loucura {
        export function boca_8(): string;
        export { boca_8 as boca };
        let trocaOlhos_1: string;
        export { trocaOlhos_1 as trocaOlhos };
        export function sob_6(): number;
        export { sob_6 as sob };
        let corar_2: boolean;
        export { corar_2 as corar };
    }
}
/** Formas da boca durante a fala (além de 'fechada', que é a boca da config/expressão). */
export const FORMAS_BOCA: string[];
export const CICATRIZES: string[];
export const PINTURAS: string[];
export function estiloOlho(cfg: any): any;
import * as THREE from 'three';
